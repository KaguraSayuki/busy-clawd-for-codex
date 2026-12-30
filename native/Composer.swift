import AppKit
import ApplicationServices

// All measurements are screen points in Quartz coordinates, including negative
// origins on secondary displays. Convert to AppKit exactly once at the end.
struct Composer: Equatable {
    var box: CGRect
    var card: CGRect? = nil
    var trailingControl: CGRect? = nil
    var edge: CGRect { card ?? box }

    static func estimate(in window: CGRect, sidePanel: Bool, question: Bool, stacked: Bool = false) -> Composer {
        let left: CGFloat = window.width > 920 ? 260 : 0
        let right: CGFloat = sidePanel && window.width > 900 ? (window.width - left) / 2 + 24 : 0
        let column = window.width - left - right
        let width = min(736, max(1, column - 36))
        let x = window.minX + left + (column - width) / 2
        // 44pt single-line control, 16pt bottom inset. The inline question
        // card has its own upper edge, 8pt above the composer at its bottom.
        let height: CGFloat = (stacked || sidePanel) && !question ? 98 : 44
        let box = CGRect(x: x, y: window.maxY - 16 - height, width: width, height: height)
        let card = question && window.height > 310
            ? CGRect(x: x, y: box.minY - 161, width: width, height: 153) : nil
        return Composer(box: box, card: card)
    }

    // An editable child can be very short even when the input holds attachments
    // or a footer. Prefer its closest full-width container, excluding the thread.
    static func input(_ nodes: [Control], in window: CGRect) -> CGRect? {
        guard let editor = nodes.first(where: { $0.isEditor && $0.rect.width >= 56 }) else { return nil }
        let text = editor.rect
        guard text.minY >= window.minY + 35, text.maxY <= window.maxY,
              window.maxY - text.maxY <= 135, text.width < window.width,
              window.insetBy(dx: -2, dy: -2).contains(text) else { return nil }
        let candidates = nodes.filter { node in
            let r = node.rect
            return node.isContainer && (4...54).contains(window.maxY - r.maxY)
                && (34...max(150, window.height * 0.65)).contains(r.height)
                && r.width >= max(180, text.width + 8) && r.width <= text.width + 345
                && r.width < window.width - 8 && r.minY <= text.minY && r.maxY >= text.maxY
                && text.minY - r.minY <= 165 && r.maxY - text.maxY <= 100
                && window.insetBy(dx: -2, dy: -2).contains(r)
        }
        if let box = candidates.min(by: { cost($0.rect, window) < cost($1.rect, window) }) {
            return box.rect
        }
        // Chromium sometimes flattens all unnamed groups. These insets are
        // only used if we can identify an actual editor close to the bottom.
        guard text.width >= 110, window.maxY - text.maxY >= 12 else { return nil }
        let stacked = window.maxY - text.maxY > 48 || text.height > 32
        let minY = text.minY - (stacked ? 15 : max(0, (44 - text.height) / 2))
        let x = max(window.minX + 8, text.minX - (stacked ? 16 : 40))
        let maxX = min(window.maxX - 8, text.maxX + (stacked ? 16 : 112))
        return CGRect(x: x, y: minY, width: maxX - x, height: window.maxY - 16 - minY)
    }

    private static func cost(_ rect: CGRect, _ window: CGRect) -> CGFloat {
        // A baseline-matched group is more reliable than a scroll viewport.
        abs(window.maxY - rect.maxY - 16) * 5 + max(0, 44 - rect.height) * 2 + rect.height / 200
    }

    func withOverlays(_ nodes: [Control], in window: CGRect) -> Composer {
        var result = self
        for item in nodes {
            let r = item.rect
            guard r.minY >= window.minY + 30, r.minY < box.minY,
                  abs(r.maxY - box.minY) <= 18 else { continue }
            if item.isContainer, abs(r.midX - box.midX) < 30, abs(r.width - box.width) < 60,
               r.height >= 54, r.height < window.height * 0.66,
               r.height > (result.card?.height ?? 0) {
                result.card = r
            } else if r.width <= box.width * 0.48 && r.width >= 14 && r.height >= 12 &&
                        r.height <= 48 && r.maxX > box.midX + 40 && r.maxX <= box.maxX + 2 {
                result.trailingControl = r
            }
        }
        return result
    }

    struct Layout {
        var frame: CGRect
        var scale: CGFloat
    }
    // Reserve the middle for the running-time pill. No part of the scene,
    // including helpers or transparent hit areas, can leave the host window.
    func layout(window: CGRect, top: CGFloat, units: CGFloat, zoom: CGFloat,
                transparentTail: CGFloat = 0) -> Layout? {
        let r = edge.intersection(window)
        let baseline = card == nil ? min(r.minY, trailingControl?.minY ?? r.minY) : r.minY
        let space = baseline - window.minY - 6
        guard !r.isNull, r.width >= 140, space >= 30, units >= 96 else { return nil }
        let margin = min(22, r.width * 0.045)
        let centerGap = min(96, r.width * 0.19)
        let lane = r.width / 2 - centerGap - margin
        let tail = max(0, min(40, transparentTail))
        let baseScale = min(zoom, space / 48, (r.width - margin) / units,
                            max(lane, min(96, r.width - margin * 2)) / (units - tail))
        // Keep pixel grid uniform in the browser even when we shrink a crew.
        let scale = floor(baseScale * 16) / 16
        guard scale >= 0.25 else { return nil }
        let w = ceil(units * scale), h = ceil(48 * scale)
        // Use the artwork's right edge. The idle pose has no monitor and
        // otherwise leaves a 40-pixel hole where the monitor would have been.
        let x = min(window.maxX - w, max(r.minX, r.maxX - margin - w + tail * scale)).rounded()
        let y = (top - baseline).rounded()
        return Layout(frame: CGRect(x: x, y: y, width: w, height: h), scale: scale)
    }
}

struct Control {
    let role: String
    let rect: CGRect
    var isEditor: Bool { role == "AXTextArea" || role == "AXTextField" || role == "AXComboBox" }
    var isContainer: Bool { ["AXGroup", "AXForm", "AXScrollArea", "AXSection", "AXLayoutArea"].contains(role) }
}

func verifyGeometry() {
    let w = CGRect(x: 0, y: 0, width: 2056, height: 1290)
    let one = Composer.estimate(in: w, sidePanel: false, question: false)
    let two = Composer.estimate(in: w, sidePanel: true, question: false)
    let ask = Composer.estimate(in: w, sidePanel: false, question: true)
    precondition(one.box == CGRect(x: 790, y: 1230, width: 736, height: 44))
    precondition(two.box == CGRect(x: 329, y: 1176, width: 736, height: 98))
    precondition(ask.edge.minY == 1069 && ask.edge.maxX == 1526)
    let inline = Control(role: "AXTextArea", rect: CGRect(x: 830, y: 1242, width: 580, height: 20))
    let expanded = Control(role: "AXTextArea", rect: CGRect(x: 341, y: 1191, width: 710, height: 40))
    precondition(Composer.input([inline, Control(role: "AXGroup", rect: one.box)], in: w) == one.box)
    precondition(Composer.input([expanded, Control(role: "AXGroup", rect: two.box)], in: w) == two.box)
    let search = Control(role: "AXTextField", rect: CGRect(x: 1308, y: 345, width: 580, height: 50))
    precondition(Composer.input([search], in: w) == nil)
    let card = one.withOverlays([Control(role: "AXGroup", rect: ask.edge)], in: w)
    precondition(card.edge == ask.edge)
    let footer = Control(role: "AXButton", rect: CGRect(x: 826, y: 1240, width: 156, height: 25))
    precondition(two.withOverlays([footer], in: w) == two)
    let badge = Control(role: "AXButton", rect: CGRect(x: 1352, y: 1210, width: 126, height: 20))
    let raised = one.withOverlays([badge], in: w)
    for form in [one, two, card, raised] {
        for helpers in 0...5 {
            for zoom in 1...4 {
                let units = CGFloat(96 + helpers * 38)
                let pose = form.layout(window: w, top: 1290, units: units, zoom: CGFloat(zoom))!
                precondition(w.contains(pose.frame))
                precondition(pose.frame.maxX == form.edge.maxX - 22)
                precondition(pose.frame.minY == 1290 - (form == raised ? 1210 : form.edge.minY))
                precondition(pose.frame.minX >= form.edge.midX + 95)
            }
        }
    }
    let normal = one.layout(window: w, top: 1290, units: 96, zoom: 2)!
    let idle = one.layout(window: w, top: 1290, units: 96, zoom: 2, transparentTail: 40)!
    precondition(normal.frame.maxX == idle.frame.maxX - 80 && normal.frame.minY == idle.frame.minY)
    let moved = w.offsetBy(dx: -2056, dy: 65)
    let shifted = Composer.estimate(in: moved, sidePanel: false, question: false)
    precondition(shifted.layout(window: moved, top: 1290, units: 96, zoom: 2)?.frame ==
                 normal.frame.offsetBy(dx: -2056, dy: -65))
    let narrow = CGRect(x: 0, y: 0, width: 410, height: 320)
    let compact = Composer.estimate(in: narrow, sidePanel: false, question: true)
    precondition(narrow.contains(compact.layout(window: narrow, top: 320, units: 286, zoom: 4)!.frame))
}

// Only role, parent, position and size are queried. Never touch text, values,
// selection, labels or actions. Target the frontmost Codex PID, never system-wide.
final class ComposerProbe {
    private let app: AXUIElement
    private let until = ProcessInfo.processInfo.systemUptime + 0.14
    private var inBudget: Bool { ProcessInfo.processInfo.systemUptime < until }
    init(pid: pid_t) {
        app = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(app, 0.035)
    }
    private func read(_ item: AXUIElement, _ key: String) -> CFTypeRef? {
        var result: CFTypeRef?
        guard inBudget, AXUIElementCopyAttributeValue(item, key as CFString, &result) == .success else { return nil }
        return result
    }
    private func rect(_ item: AXUIElement) -> CGRect? {
        var origin = CGPoint.zero, size = CGSize.zero
        guard let p = read(item, kAXPositionAttribute), CFGetTypeID(p) == AXValueGetTypeID(),
              let s = read(item, kAXSizeAttribute), CFGetTypeID(s) == AXValueGetTypeID(),
              AXValueGetValue(p as! AXValue, .cgPoint, &origin),
              AXValueGetValue(s as! AXValue, .cgSize, &size),
              origin.x.isFinite, origin.y.isFinite, size.width.isFinite, size.height.isFinite,
              size.width > 0, size.height > 0 else { return nil }
        return CGRect(origin: origin, size: size)
    }
    private func controls(_ x: CGFloat, _ y: CGFloat) -> [Control] {
        var current: AXUIElement?
        guard inBudget, AXUIElementCopyElementAtPosition(app, Float(x), Float(y), &current) == .success
            else { return [] }
        var chain: [Control] = []
        for _ in 0..<14 {
            guard let item = current, inBudget else { break }
            AXUIElementSetMessagingTimeout(item, 0.025)
            guard let role = read(item, kAXRoleAttribute) as? String,
                  !["AXApplication", "AXWindow", "AXWebArea"].contains(role) else { break }
            if let r = rect(item) { chain.append(Control(role: role, rect: r)) }
            guard let parent = read(item, kAXParentAttribute), CFGetTypeID(parent) == AXUIElementGetTypeID()
                else { break }
            current = (parent as! AXUIElement)
        }
        return chain
    }
    func measure(window w: CGRect, previous: CGRect?, split: Bool) -> Composer? {
        // Search the input area in both a full-width thread and a split thread.
        // A document/search field in the right pane must never win over the
        // composer. The second row covers the taller Persistent/Plan/Goal layout.
        let full = Composer.estimate(in: w, sidePanel: false, question: false).box
        let half = Composer.estimate(in: w, sidePanel: true, question: false).box
        var probes: [CGPoint] = []
        func add(_ x: CGFloat, _ y: CGFloat) {
            if !probes.contains(where: { abs($0.x - x) < 16 && abs($0.y - y) < 8 }) {
                probes.append(CGPoint(x: x, y: y))
            }
        }
        if let old = previous { add(old.midX, old.minY + 23) }
        for r in split ? [half, full] : [full, half] {
            add(r.midX - 30, w.maxY - 38)
            add(r.midX - 30, w.maxY - 90)
        }
        add(w.minX + w.width * 0.32, w.maxY - 88)
        add(w.midX, w.maxY - 136)
        var best: CGRect?
        for point in probes where inBudget {
            let nodes = controls(point.x, point.y)
            if let box = Composer.input(nodes, in: w), box.midX < w.minX + w.width * 0.73 {
                best = box
                break
            }
        }
        guard let box = best else { return nil }
        // An inline question/approval card or a protruding mode badge is part
        // of the input stack. Bottom-toolbar chips never shift this baseline.
        var above = controls(box.maxX - min(80, box.width / 4), box.minY - 12)
        above += controls(box.minX + min(90, box.width / 4), box.minY - 32)
        return Composer(box: box).withOverlays(above, in: w)
    }
}
