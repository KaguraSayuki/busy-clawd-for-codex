import AppKit
import WebKit
import ApplicationServices

private let args = CommandLine.arguments
private let plugin = args.count >= 3 && args[1] == "--plugin-bridge"
private let smoke = !plugin && args.dropFirst(2).contains("--smoke-test")
private let isolated = smoke || (plugin && args.dropFirst(3).contains("--test"))
private let targetID = "com.openai.codex"
private let html = plugin ? Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("index.html")
    : URL(fileURLWithPath: args.dropFirst().first ?? "").standardizedFileURL.resolvingSymlinksInPath()

// macOS 27.3 split assistive apps from general app control. A global check
// does not tell us whether this specific target has been allowed.
private func accessOptions(prompt: Bool) -> [String: Any] {
    var query: [String: Any] = [:]
    if #available(macOS 27.3, *) {
        query[kAXTrustedCheckOptionTargetBundleIdentifier as String] = targetID
    }
    if prompt { query[kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String] = true }
    return query
}

// LaunchServices starts the independently permissioned accessory app. Connect
// only to our worker's temporary owner-only directory. Never open a TCP port.
private func connectWorker(_ name: String) {
    guard name.range(of: #"^/private/tmp/busy-codex\.[a-zA-Z0-9]{6}/crew$"#, options: .regularExpression) != nil
        else { fail("invalid worker channel") }
    let dir = (name as NSString).deletingLastPathComponent
    var st = stat()
    guard lstat(dir, &st) == 0, st.st_uid == getuid(), st.st_mode & S_IFMT == S_IFDIR,
          st.st_mode & 0o077 == 0 else { fail("expected a private channel") }
    var addr = sockaddr_un()
    addr.sun_family = sa_family_t(AF_UNIX)
    addr.sun_len = UInt8(MemoryLayout<sockaddr_un>.size)
    let len = socklen_t(addr.sun_len)
    withUnsafeMutableBytes(of: &addr.sun_path) { bytes in bytes.copyBytes(from: name.utf8) }
    let fd = socket(AF_UNIX, SOCK_STREAM, 0)
    let ok = withUnsafePointer(to: &addr) {
        $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { Darwin.connect(fd, $0, len) }
    }
    guard fd >= 0, ok == 0, dup2(fd, STDIN_FILENO) >= 0, dup2(fd, STDOUT_FILENO) >= 0
        else { fail("worker unavailable") }
    if fd > STDERR_FILENO { close(fd) }
}

private func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("Busy Codex: \(message)\n".utf8))
    exit(1)
}

// The overlay stays attached to its host. Clicks still greet the companion.
private final class Panel: NSPanel {
    weak var host: Host?
    override var canBecomeKey: Bool { host?.settings == true }
    override func sendEvent(_ event: NSEvent) {
        guard let host else { return super.sendEvent(event) }
        if event.type == .keyDown && host.settings && event.keyCode == 53 {
            host.toggleSettings()
            return
        }
        if event.type == .rightMouseDown ||
            (event.type == .leftMouseDown && event.modifierFlags.contains(.control)) {
            NSMenu.popUpContextMenu(host.makeMenu(), with: event, for: contentView!)
            return
        }
        super.sendEvent(event)
    }
}

private final class Host: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    let panel = Panel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                      backing: .buffered, defer: false)
    private let prefs: UserDefaults = {
        let id = "io.github.busy-codex.desktop"
        if Bundle.main.bundleIdentifier == id { return .standard }
        return UserDefaults(suiteName: id) ?? .standard
    }()
    private var status: NSStatusItem?
    private var view: WKWebView!
    private var scale: CGFloat = 2
    private var width: CGFloat = 96
    private var hit: CGRect?
    private var pinnedThread = false
    private var sidePanel = false
    private var stacked = false
    private var precise = true
    private var trusted = false
    private var question = false
    private var factor: CGFloat = 2
    private var tail: CGFloat = 0
    private var placement = "hidden"
    private var window: Target?
    private var measured: Composer?
    private var lastSuccess: TimeInterval = 0
    private var searchStarted: TimeInterval = 0
    private let probeQueue = DispatchQueue(label: "io.github.busy-codex.composer", qos: .userInitiated)
    private var probe: ComposerProbe?
    private var probing = false
    private var epoch = 0
    private var resumeAfter: TimeInterval = 0
    private struct Target: Equatable {
        let pid: pid_t
        let id: CGWindowID
        let frame: CGRect
    }
    private(set) var settings = false
    private var loaded = false
    private var latest: [String: Any]?
    private var ticks = 0

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard html.pathExtension == "html", FileManager.default.isReadableFile(atPath: html.path)
            else { fail("expected a readable HTML file as the first argument") }
        let config = WKWebViewConfiguration()
        if isolated { config.websiteDataStore = .nonPersistent() }
        let bridge = config.userContentController
        bridge.add(self, name: "busy")
        if let saved = prefs.string(forKey: "busy-codex"),
           let data = try? JSONEncoder().encode(saved) {
            bridge.addUserScript(WKUserScript(
                source: "window.busyPrefs = \(String(decoding: data, as: UTF8.self));",
                injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        view = WKWebView(frame: .zero, configuration: config)
        // WKWebView draws an opaque page even when HTML's background is transparent.
        if ["_setDrawsBackground:", "setDrawsBackground:"].contains(where: { view.responds(to: NSSelectorFromString($0)) }) {
            view.setValue(false, forKey: "drawsBackground")
        }
        view.underPageBackgroundColor = .clear
        view.navigationDelegate = self
        panel.host = self
        panel.contentView = view
        panel.level = .floating
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.collectionBehavior = [.moveToActiveSpace, .fullScreenAuxiliary, .ignoresCycle, .transient]
        sidePanel = prefs.bool(forKey: "sidePanel")
        stacked = prefs.bool(forKey: "stacked")
        precise = plugin && !isolated && !prefs.bool(forKey: "disablePrecise")
        if (1...4).contains(prefs.integer(forKey: "scale")) {
            scale = CGFloat(prefs.integer(forKey: "scale"))
        }
        panel.setContentSize(NSSize(width: width * scale, height: 48 * scale))
        var page = URLComponents(url: html, resolvingAgainstBaseURL: false)!
        page.queryItems = [URLQueryItem(name: "native", value: "1")]
        view.loadFileURL(page.url!, allowingReadAccessTo: html.deletingLastPathComponent())
        if smoke {
            DispatchQueue.main.asyncAfter(deadline: .now() + 12) { fail("WebKit smoke test timed out") }
            return
        }
        if !isolated {
            let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
            item.button?.image = NSImage(systemSymbolName: "terminal", accessibilityDescription: "Busy Codex")
            item.button?.toolTip = "Busy Codex"
            item.menu = makeMenu()
            status = item
            let center = NSWorkspace.shared.notificationCenter
            for name in [NSWorkspace.didActivateApplicationNotification, NSWorkspace.didHideApplicationNotification,
                         NSWorkspace.didTerminateApplicationNotification, NSWorkspace.activeSpaceDidChangeNotification,
                         NSWorkspace.screensDidSleepNotification, NSWorkspace.sessionDidResignActiveNotification] {
                center.addObserver(self, selector: #selector(workspaceChanged(_:)), name: name, object: nil)
            }
            updateAnchor()
            let timer = Timer(timeInterval: 0.05, target: self, selector: #selector(refresh), userInfo: nil, repeats: true)
            timer.tolerance = 0.008
            RunLoop.main.add(timer, forMode: .common)
        }
        DispatchQueue.global(qos: .utility).async {
            while let line = readLine() {
                DispatchQueue.main.async {
                    guard let object = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any]
                        else { return }
                    self.receive(object)
                }
            }
            DispatchQueue.main.async { NSApp.terminate(nil) }
        }
    }

    // Report the rendered canvas width, including agents playing their exit animation.
    // No session information or settings travel back over the plugin's stdout pipe.
    private func reportWidth(ready: Bool = false) {
        guard plugin && loaded else { return }
        let count = Int((width - 96) / 38)
        let line = #"{"ready":\#(ready),"helpers":\#(count),"placement":"\#(placement)"}"#
        FileHandle.standardOutput.write(Data((line + "\n").utf8))
    }

    private func receive(_ doing: [String: Any]) {
        latest = doing
        let pending = doing["question"] as? Bool == true
        if question != pending {
            question = pending
            // A probe started before the reply must not restore the old card.
            epoch += 1
            measured?.card = nil
            if !isolated { updateAnchor() }
        }
        guard loaded else { return }
        view.callAsyncJavaScript("window.updateDoing(doing, hidden)",
                                 arguments: ["doing": doing, "hidden": !panel.isVisible],
                                 in: nil, in: .page, completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("""
            typeof window.updateDoing === 'function' && typeof window.showSettings === 'function'
                && document.body.classList.contains('floating') && !!document.querySelector('#actor')
            """) { [weak self] result, error in
                guard let self else { return }
                guard result as? Bool == true else { fail(error?.localizedDescription ?? "native UI failed to load") }
                self.loaded = true
                self.reportWidth(ready: true)
                if let latest = self.latest { self.receive(latest) }
                if smoke { self.smokeTest() }
            }
    }
    private func smokeTest() {
        verifyGeometry()
        if #available(macOS 27.3, *) {
            let key = kAXTrustedCheckOptionTargetBundleIdentifier as String
            let query = accessOptions(prompt: false)
            guard query.count == 1, query[key] as? String == "com.openai.codex",
                  accessOptions(prompt: true)[key] as? String == "com.openai.codex" else { fail("targeted access") }
        }
        guard !panel.collectionBehavior.contains(.canJoinAllSpaces), !panel.isVisible,
              panel.collectionBehavior.contains(.fullScreenAuxiliary) else { fail("Space isolation") }
        // Exercise the bridge without opening a window or changing the user's choices.
        receive(["act": "command", "task": "command", "computer": 0, "helpers": [], "born": 0])
        view.evaluateJavaScript("""
            (() => {
                if (location.search !== '?native=1' || !document.body.classList.contains('floating')) return false;
                if (document.getElementById('status').textContent !== '正在运行命令') return false;
                window.showSettings(true);
                const ok = !document.body.classList.contains('floating') &&
                    document.querySelectorAll('#panel canvas').length > 1;
                document.getElementById('close').click();
                return ok && document.body.classList.contains('floating');
            })()
            """) { result, error in
            guard result as? Bool == true else { fail(error?.localizedDescription ?? "native UI failed") }
            if !plugin { print("Busy Codex WebKit smoke test passed") }
            exit(0)
        }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) { fail(error.localizedDescription) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!,
                 withError error: Error) { fail(error.localizedDescription) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loaded = false
        setSettings(false)
        webView.reload()
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        // LaunchServices can use /private/var while WebKit reports /var.
        // Compare canonical URLs on both sides, retaining the one-file policy.
        guard let url = action.request.url, url.isFileURL else { return .cancel }
        let actual = url.resolvingSymlinksInPath().standardizedFileURL.path
        let expected = html.resolvingSymlinksInPath().standardizedFileURL.path
        return actual == expected ? .allow : .cancel
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String: Any] else { return }
        if let bounds = data["hit"] as? [Double], bounds.count == 4 {
            let bounds = CGRect(x: bounds[0], y: bounds[1], width: bounds[2], height: bounds[3])
            hit = bounds
            // Snap to a stable extent for poses without the computer.
            let blank = width - bounds.maxX
            let nextTail: CGFloat = blank >= 40 ? 40 : (blank >= 28 ? 28 : 0)
            if nextTail != tail { tail = nextTail; if !settings { layout() } }
        }
        if let value = data["width"] as? Double, value != width, (96...286).contains(value) {
            width = value
            if !settings { layout() }
            reportWidth()
        }
        if !isolated {
            if let value = data["settings"] as? Bool { setSettings(value) }
            if let value = data["prefs"] as? String, value.utf8.count < 1_000_000 {
                prefs.set(value, forKey: "busy-codex")
            }
            if data["quit"] as? Bool == true { quit() }
        }
    }

    private var now: TimeInterval { ProcessInfo.processInfo.systemUptime }

    private func setPlacement(_ value: String) {
        guard placement != value else { return }
        placement = value
        reportWidth()
        status?.menu = makeMenu()
    }

    private func hide() {
        if panel.isVisible { panel.orderOut(nil) }
        if window != nil { epoch += 1 }
        window = nil
        probe = nil
        measured = nil
        if settings {
            settings = false
            panel.hasShadow = false
            view.evaluateJavaScript("window.showSettings(false)")
        }
        setPlacement("hidden")
    }

    @objc private func workspaceChanged(_ event: Notification) {
        let space = event.name == NSWorkspace.activeSpaceDidChangeNotification
        if space || event.name == NSWorkspace.screensDidSleepNotification ||
            event.name == NSWorkspace.sessionDidResignActiveNotification {
            hide()
            // Never carry the previous overlay into a Space transition.
            resumeAfter = now + 0.25
        } else {
            updateAnchor()
        }
    }

    private func currentTarget() -> Target? {
        guard !isolated, now > resumeAfter,
              let app = NSWorkspace.shared.frontmostApplication, app.bundleIdentifier == targetID,
              !app.isHidden, !app.isTerminated, let screen = NSScreen.screens.first,
              let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements],
                                                       kCGNullWindowID) as? [[String: Any]] else { return nil }
        for item in windows {
            guard item[kCGWindowOwnerPID as String] as? pid_t == app.processIdentifier,
                  item[kCGWindowLayer as String] as? Int == 0,
                  let id = item[kCGWindowNumber as String] as? CGWindowID,
                  (item[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1 > 0.01,
                  let raw = item[kCGWindowBounds as String] as? NSDictionary,
                  let frame = CGRect(dictionaryRepresentation: raw), frame.width > 380, frame.height > 240
                else { continue }
            let appKit = CGRect(x: frame.minX, y: screen.frame.maxY - frame.maxY,
                                width: frame.width, height: frame.height)
            guard NSScreen.screens.contains(where: { $0.frame.intersects(appKit) }) else { continue }
            return Target(pid: app.processIdentifier, id: id, frame: frame)
        }
        return nil
    }

    private func updateAnchor() {
        guard let target = currentTarget() else { hide(); return }
        if precise && !probing {
            let allowed = AXIsProcessTrustedWithOptions(accessOptions(prompt: false) as CFDictionary)
            if allowed != trusted {
                trusted = allowed
                epoch += 1
                probe = nil
                searchStarted = now
                measured = nil
                status?.menu = makeMenu()
            }
        }
        if window != target {
            let old = window
            epoch += 1
            window = target
            if let old, old.id == target.id, old.pid == target.pid, old.frame.size == target.frame.size,
               let previous = measured {
                let dx = target.frame.minX - old.frame.minX, dy = target.frame.minY - old.frame.minY
                measured = Composer(box: previous.box.offsetBy(dx: dx, dy: dy),
                                    card: previous.card?.offsetBy(dx: dx, dy: dy),
                                    trailingControl: previous.trailingControl?.offsetBy(dx: dx, dy: dy))
            } else {
                measured = nil
                searchStarted = now
                if old?.id != target.id || old?.pid != target.pid { probe = nil }
            }
        }
        // A missed AX sample says nothing about the width of a split pane.
        // Hold the measured corner until this same window yields a new frame.
        layout()
        guard !settings, trusted, precise, !probing else { return }
        if probe == nil { probe = ComposerProbe(pid: target.pid) }
        guard let probe else { return }
        let generation = epoch, previous = measured?.box, split = sidePanel, pending = question
        probing = true
        probeQueue.async { [weak self] in
            let result = probe.measure(window: target.frame, previous: previous, split: split, question: pending)
            DispatchQueue.main.async { [weak self] in
                guard let self else { return }
                self.probing = false
                guard self.epoch == generation, self.window == target, !self.settings, self.precise,
                      NSWorkspace.shared.frontmostApplication?.processIdentifier == target.pid else { return }
                if let result {
                    self.lastSuccess = self.now
                    if self.measured != result || self.placement != "measured" {
                        self.measured = result
                        self.layout()
                    }
                }
            }
        }
    }

    @objc private func refresh() {
        ticks += 1
        if ticks % 2 == 0 { updateAnchor() }
        guard !settings, panel.isVisible, let hit else { return }
        let point = panel.mouseLocationOutsideOfEventStream
        let local = NSPoint(x: point.x / factor, y: 48 - point.y / factor)
        let ignore = !hit.insetBy(dx: -2, dy: -2).contains(local)
        if panel.ignoresMouseEvents != ignore { panel.ignoresMouseEvents = ignore }
    }

    private func layout() {
        guard let target = window, let screen = NSScreen.screens.first, !isolated,
              NSWorkspace.shared.frontmostApplication?.processIdentifier == target.pid else {
            if !isolated { hide() }
            return
        }
        let w = target.frame, top = screen.frame.maxY
        let rect: CGRect
        let mode: String
        if settings {
            let size = CGSize(width: min(660, w.width - 12), height: min(540, w.height - 12))
            rect = CGRect(x: w.midX - size.width / 2, y: top - w.midY - size.height / 2,
                          width: size.width, height: size.height).integral
            mode = "settings"
        } else {
            // Give the first targeted probe time to complete before showing
            // an approximate frame in a different pane on a Space change.
            if precise && trusted && measured == nil && now - searchStarted < 0.30 {
                if panel.isVisible { panel.orderOut(nil) }
                setPlacement("hidden")
                return
            }
            var composer = measured ?? Composer.estimate(in: w, sidePanel: sidePanel, question: question, stacked: stacked)
            if question && composer.card == nil && w.height > 310 {
                let box = composer.box
                composer.card = CGRect(x: box.minX, y: box.minY - 161, width: box.width, height: 153)
            }
            guard let aligned = composer.layout(window: w, top: top, units: width,
                                                zoom: scale, transparentTail: tail) else { hide(); return }
            rect = aligned.frame
            factor = aligned.scale
            if measured != nil {
                mode = now - lastSuccess > 0.65 ? "holding" : "measured"
            } else {
                mode = precise && !trusted ? "permission" : "estimated"
            }
        }
        // Do not clamp to a different display or the Dock's visibleFrame.
        guard NSScreen.screens.contains(where: { $0.frame.intersects(rect) }) else { hide(); return }
        if panel.frame != rect { panel.setFrame(rect, display: true) }
        if !panel.isVisible || !panel.isOnActiveSpace { panel.orderFrontRegardless() }
        setPlacement(mode)
    }

    func makeMenu() -> NSMenu {
        let menu = NSMenu()
        func add(_ title: String, _ action: Selector, checked: Bool = false, tag: Int = 0) {
            let item = menu.addItem(withTitle: title, action: action, keyEquivalent: "")
            item.target = self
            item.tag = tag
            item.state = checked ? .on : .off
        }
        add(settings ? "关闭设置" : "设置…", #selector(toggleSettings))
        if plugin { add("锁定当前会话", #selector(toggleThread), checked: pinnedThread) }
        menu.addItem(.separator())
        let state: String
        switch placement {
        case "measured": state = "实时贴靠"
        case "holding": state = "保持上次实测位置"
        case "hidden": state = "已隐藏"
        case "permission": state = "等待授权"
        default: state = precise ? "未找到输入框" : "按窗口估算"
        }
        menu.addItem(withTitle: "对话框右上角 · " + state, action: nil, keyEquivalent: "")
        if plugin {
            add("实时跟随输入框", #selector(togglePrecision), checked: precise)
            if precise && !trusted {
                if #available(macOS 27.3, *) {
                    add("仅请求 ChatGPT 定位权限…", #selector(requestAccess))
                    menu.addItem(withTitle: "Privacy & Security → System & App Protection Override",
                                 action: nil, keyEquivalent: "")
                    add("在访达中显示 Busy Codex", #selector(revealApp))
                } else {
                    add("授权辅助功能…", #selector(requestAccess))
                }
            }
        }
        add("估算布局 · 右侧分栏", #selector(toggleSidePanel), checked: sidePanel)
        add("估算布局 · 双排输入框", #selector(toggleStack), checked: stacked)
        menu.addItem(.separator())
        for factor in 1...4 {
            add("大小 \(factor)×", #selector(resize(_:)), checked: scale == CGFloat(factor), tag: factor)
        }
        menu.addItem(.separator())
        add("退出 Busy Codex", #selector(quit))
        return menu
    }
    @objc private func quit() {
        if plugin { FileHandle.standardOutput.write(Data("{\"quit\":true}\n".utf8)) }
        NSApp.terminate(nil)
    }
    @objc private func toggleThread() {
        pinnedThread.toggle()
        let message = pinnedThread ? "{\"pin\":true}" : "{\"pin\":false}"
        FileHandle.standardOutput.write(Data((message + "\n").utf8))
        status?.menu = makeMenu()
    }
    @objc private func toggleSidePanel() {
        sidePanel.toggle()
        prefs.set(sidePanel, forKey: "sidePanel")
        updateAnchor()
        status?.menu = makeMenu()
    }
    @objc private func toggleStack() {
        stacked.toggle()
        prefs.set(stacked, forKey: "stacked")
        updateAnchor()
        status?.menu = makeMenu()
    }
    @objc private func togglePrecision() {
        precise.toggle()
        epoch += 1
        probe = nil
        searchStarted = now
        measured = nil
        prefs.set(!precise, forKey: "disablePrecise")
        updateAnchor()
        status?.menu = makeMenu()
    }
    @objc private func requestAccess() {
        guard plugin, precise, !isolated else { return }
        _ = AXIsProcessTrustedWithOptions(accessOptions(prompt: true) as CFDictionary)
    }
    @objc private func revealApp() {
        NSWorkspace.shared.activateFileViewerSelecting([Bundle.main.bundleURL])
    }
    @objc private func resize(_ item: NSMenuItem) {
        scale = CGFloat(item.tag)
        prefs.set(item.tag, forKey: "scale")
        layout()
        status?.menu = makeMenu()
    }
    @objc func toggleSettings() {
        setSettings(!settings)
        view.evaluateJavaScript("window.showSettings(\(settings))")
    }
    private func setSettings(_ value: Bool) {
        guard value != settings else { return }
        settings = value
        panel.ignoresMouseEvents = false
        panel.hasShadow = settings
        layout()
        if settings { panel.makeKeyAndOrderFront(nil) } else { panel.resignKey() }
        status?.menu = makeMenu()
    }
}

@main
private enum Main {
    static func main() {
        if plugin { connectWorker(args[2]) }
        let app = NSApplication.shared
        let host = Host()
        app.setActivationPolicy(.accessory)
        app.delegate = host
        withExtendedLifetime(host) { app.run() }
    }
}
