// Thin WebKit host. No Accessibility, Apple Events, window titles or screen capture.
import AppKit
import WebKit

private let html = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? "").standardizedFileURL.resolvingSymlinksInPath()
private let smoke = CommandLine.arguments.dropFirst(2).contains("--smoke-test")
private let plugin = CommandLine.arguments.dropFirst(2).contains("--plugin")

// Calculate in display points. A drag is an adjustment relative to this anchor.
// Compact windows can lose a sidebar without changing their screen coordinates.
private func composerAnchor(_ frame: CGRect, top: CGFloat, scale: CGFloat, sidePanel: Bool) -> NSPoint {
    let left: CGFloat = frame.width > 920 ? 260 : 0
    let right: CGFloat = sidePanel && frame.width > 1080 ? min(420, frame.width * 0.28) : 0
    let column = max(0, frame.width - left - right)
    let trailing = frame.maxX - right - max(18, (column - 760) / 2)
    return NSPoint(x: max(frame.minX + 4, trailing - 96 * scale),
                   y: top - frame.maxY + min(142, max(68, frame.height - 48 * scale - 16)))
}

private func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("Busy Codex: \(message)\n".utf8))
    exit(1)
}

// Defer clicks until release so dragging the companion never triggers a greeting.
private final class Panel: NSPanel {
    weak var host: Host?
    private var down: NSEvent?
    private var origin = NSPoint.zero
    private var start = NSPoint.zero
    private var dragging = false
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
        if !host.settings {
            switch event.type {
            case .leftMouseDown:
                down = event
                origin = frame.origin
                start = NSEvent.mouseLocation
                return
            case .leftMouseDragged where down != nil:
                let dx = NSEvent.mouseLocation.x - start.x
                let dy = NSEvent.mouseLocation.y - start.y
                if dragging || hypot(dx, dy) >= 3 {
                    dragging = true
                    host.move(to: NSPoint(x: origin.x + dx, y: origin.y + dy))
                }
                return
            case .leftMouseUp:
                defer { down = nil; dragging = false }
                if dragging { host.savePosition(); return }
                if let down { super.sendEvent(down) }
            default: break
            }
        }
        super.sendEvent(event)
    }
    var held: Bool { down != nil }
}

private final class Host: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    let panel = Panel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                      backing: .buffered, defer: false)
    private let prefs = UserDefaults(suiteName: "io.github.busy-codex.desktop")!
    private var status: NSStatusItem?
    private var view: WKWebView!
    private var scale: CGFloat = 2
    private var width: CGFloat = 96
    private var hit: CGRect?
    private var follow = true
    private var pinnedThread = false
    private var sidePanel = false
    private var foregroundOnly = false
    private var anchor: NSPoint?
    // Helpers appear to the left of the lead. Store the solo origin so it stays
    // stationary as the scene grows or shrinks, unless a screen edge gets in the way.
    private var helpersWidth: CGFloat { (width - 96) * scale }
    private var position = NSPoint.zero
    private var offset = NSPoint.zero
    private(set) var settings = false
    private var loaded = false
    private var latest: [String: Any]?
    private var ticks = 0

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard html.pathExtension == "html", FileManager.default.isReadableFile(atPath: html.path)
            else { fail("expected a readable HTML file as the first argument") }
        let config = WKWebViewConfiguration()
        if smoke { config.websiteDataStore = .nonPersistent() }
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
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        let desktop = (NSScreen.main ?? NSScreen.screens[0]).visibleFrame
        position = NSPoint(x: desktop.maxX - 220, y: desktop.minY + 60)
        if let saved = prefs.string(forKey: "position") { position = NSPointFromString(saved) }
        if let saved = prefs.string(forKey: "offset") { offset = NSPointFromString(saved) }
        follow = !prefs.bool(forKey: "pinned")
        sidePanel = prefs.bool(forKey: "sidePanel")
        foregroundOnly = prefs.bool(forKey: "foregroundOnly")
        if [1, 2, 3, 4].contains(prefs.integer(forKey: "scale")) {
            scale = CGFloat(prefs.integer(forKey: "scale"))
        }
        layout()
        var page = URLComponents(url: html, resolvingAgainstBaseURL: false)!
        page.queryItems = [URLQueryItem(name: "native", value: "1")]
        view.loadFileURL(page.url!, allowingReadAccessTo: html.deletingLastPathComponent())
        if smoke {
            DispatchQueue.main.asyncAfter(deadline: .now() + 12) { fail("WebKit smoke test timed out") }
            return
        }
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.image = NSImage(systemSymbolName: "terminal", accessibilityDescription: "Busy Codex")
        item.button?.toolTip = "Busy Codex"
        item.menu = makeMenu()
        status = item
        panel.orderFrontRegardless()
        updateAnchor()
        let timer = Timer(timeInterval: 0.05, target: self, selector: #selector(refresh), userInfo: nil, repeats: true)
        timer.tolerance = 0.01
        RunLoop.main.add(timer, forMode: .common)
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
        let line = ready ? #"{"ready":true,"helpers":\#(count)}"# : #"{"helpers":\#(count)}"#
        FileHandle.standardOutput.write(Data((line + "\n").utf8))
    }

    private func receive(_ doing: [String: Any]) {
        latest = doing
        guard loaded else { return }
        view.callAsyncJavaScript("window.updateDoing(doing)", arguments: ["doing": doing],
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
        let frame = CGRect(x: 50, y: 40, width: 1500, height: 900)
        let solo = composerAnchor(frame, top: 1200, scale: 2, sidePanel: false)
        let split = composerAnchor(frame, top: 1200, scale: 2, sidePanel: true)
        let moved = composerAnchor(frame.offsetBy(dx: -100, dy: 24), top: 1200, scale: 2, sidePanel: false)
        guard split.x < solo.x, split.y == solo.y,
              moved.x == solo.x - 100, moved.y == solo.y - 24 else { fail("window following geometry") }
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
        let url = action.request.url
        return url?.isFileURL == true && url?.standardizedFileURL.path == html.path ? .allow : .cancel
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String: Any] else { return }
        if let bounds = data["hit"] as? [Double], bounds.count == 4 {
            hit = CGRect(x: bounds[0], y: bounds[1], width: bounds[2], height: bounds[3])
        }
        if let value = data["width"] as? Double, value != width, (96...286).contains(value) {
            width = value
            if !settings { layout() }
            reportWidth()
        }
        if !smoke {
            if let value = data["settings"] as? Bool { setSettings(value) }
            if let value = data["prefs"] as? String, value.utf8.count < 1_000_000 {
                prefs.set(value, forKey: "busy-codex")
            }
            if data["quit"] as? Bool == true { NSApp.terminate(nil) }
        }
    }

    // Work in AppKit points. Quartz measures y down from the primary screen's top edge.
    private func updateAnchor() {
        var next: NSPoint?
        let front = NSWorkspace.shared.frontmostApplication
        let isCodex = front?.bundleIdentifier == "com.openai.codex" || front?.localizedName == "Codex"
        if !settings && foregroundOnly && !isCodex {
            if panel.isVisible { panel.orderOut(nil) }
            return
        }
        if !panel.isVisible { panel.orderFrontRegardless() }
        if follow, isCodex, let app = front,
           let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements],
                                                   kCGNullWindowID) as? [[String: Any]] {
            for window in windows {
                guard window[kCGWindowOwnerPID as String] as? pid_t == app.processIdentifier,
                      window[kCGWindowLayer as String] as? Int == 0,
                      let raw = window[kCGWindowBounds as String] as? NSDictionary,
                      let frame = CGRect(dictionaryRepresentation: raw),
                      frame.width > 380, frame.height > 240 else { continue }
                // The composer is not exposed as a public anchor. Drag to fine-tune its offset.
                next = composerAnchor(frame, top: NSScreen.screens[0].frame.maxY,
                                      scale: scale, sidePanel: sidePanel)
                break
            }
        }
        if let next {
            anchor = next
            let destination = NSPoint(x: next.x + offset.x, y: next.y + offset.y)
            if position != destination { position = destination; layout() }
        }
    }

    @objc private func refresh() {
        guard !settings && !panel.held else { return }
        ticks += 1
        if ticks % 5 == 0 { updateAnchor() }
        if let hit {
            let point = panel.mouseLocationOutsideOfEventStream
            let local = NSPoint(x: point.x / scale, y: 48 - point.y / scale)
            let ignore = !hit.insetBy(dx: -4, dy: -4).contains(local)
            if panel.ignoresMouseEvents != ignore { panel.ignoresMouseEvents = ignore }
        }
    }
    private func layout() {
        let screen = NSScreen.screens.first { $0.frame.contains(position) } ?? NSScreen.main ?? NSScreen.screens[0]
        let bounds = screen.visibleFrame
        let size = settings ? NSSize(width: min(660, bounds.width), height: min(540, bounds.height))
                            : NSSize(width: width * scale, height: 48 * scale)
        var point = settings ? NSPoint(x: bounds.midX - size.width / 2, y: bounds.midY - size.height / 2)
                             : NSPoint(x: position.x - helpersWidth, y: position.y)
        point.x = max(bounds.minX, min(point.x, bounds.maxX - size.width))
        point.y = max(bounds.minY, min(point.y, bounds.maxY - size.height))
        panel.setFrame(NSRect(origin: point, size: size).integral, display: true)
    }
    func move(to point: NSPoint) {
        position = NSPoint(x: point.x + helpersWidth, y: point.y)
        layout()
        position = NSPoint(x: panel.frame.minX + helpersWidth, y: panel.frame.minY)
    }
    func savePosition() {
        if follow, let anchor {
            offset = NSPoint(x: position.x - anchor.x, y: position.y - anchor.y)
            prefs.set(NSStringFromPoint(offset), forKey: "offset")
        }
        prefs.set(NSStringFromPoint(position), forKey: "position")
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
        add("跟随 Codex 窗口", #selector(toggleFollow), checked: follow)
        add("为右侧栏留出空间", #selector(toggleSidePanel), checked: sidePanel)
        add("仅在 Codex 位于前台时显示", #selector(toggleForeground), checked: foregroundOnly)
        add("重置位置", #selector(resetPosition))
        menu.addItem(.separator())
        for factor in 1...4 {
            add("大小 \(factor)×", #selector(resize(_:)), checked: scale == CGFloat(factor), tag: factor)
        }
        menu.addItem(.separator())
        add("退出 Busy Codex", #selector(quit))
        return menu
    }
    @objc private func quit() { NSApp.terminate(nil) }
    @objc private func toggleThread() {
        pinnedThread.toggle()
        let message = pinnedThread ? "{\"pin\":true}" : "{\"pin\":false}"
        FileHandle.standardOutput.write(Data((message + "\n").utf8))
        status?.menu = makeMenu()
    }
    @objc private func toggleSidePanel() {
        sidePanel.toggle()
        prefs.set(sidePanel, forKey: "sidePanel")
        if !follow { follow = true; prefs.set(false, forKey: "pinned") }
        updateAnchor()
        status?.menu = makeMenu()
    }
    @objc private func toggleForeground() {
        foregroundOnly.toggle()
        prefs.set(foregroundOnly, forKey: "foregroundOnly")
        updateAnchor()
        status?.menu = makeMenu()
    }
    @objc private func resize(_ item: NSMenuItem) {
        scale = CGFloat(item.tag)
        prefs.set(item.tag, forKey: "scale")
        layout()
        status?.menu = makeMenu()
    }
    @objc private func toggleFollow() {
        follow.toggle()
        anchor = nil
        prefs.set(!follow, forKey: "pinned")
        if follow { updateAnchor() } else { savePosition() }
        status?.menu = makeMenu()
    }
    @objc private func resetPosition() {
        offset = .zero
        prefs.removeObject(forKey: "offset")
        let desktop = (NSScreen.main ?? NSScreen.screens[0]).visibleFrame
        position = NSPoint(x: desktop.maxX - 96 * scale - 28, y: desktop.minY + 60)
        anchor = nil
        updateAnchor()
        layout()
        savePosition()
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

let app = NSApplication.shared
private let host = Host()
app.setActivationPolicy(.accessory)
app.delegate = host
app.run()
