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

    // The editor is only one row of the composer. While typing, its hit target
    // can become a text run, a thumbnail, or a toolbar button. Keep the actual
    // outer group, including the region above the editor reserved for files.
    static func validBox(_ r: CGRect, in w: CGRect) -> Bool {
        (4...48).contains(w.maxY - r.maxY) && r.minY >= w.minY + 35
            && (34...max(150, w.height * 0.72)).contains(r.height)
            && r.width >= 180 && r.width < w.width - 8
            && r.midX < w.minX + w.width * 0.73 && w.insetBy(dx: -2, dy: -2).contains(r)
    }

    static func editor(_ nodes: [Control], in w: CGRect) -> CGRect? {
        nodes.first {
            let t = $0.rect
            return $0.isEditor && t.minY >= w.minY + 35 && t.maxY <= w.maxY
                && w.maxY - t.maxY <= 155 && t.width < w.width && t.height >= 8
                && t.midX < w.minX + w.width * 0.73 && w.insetBy(dx: -2, dy: -2).contains(t)
        }?.rect
    }

    // Persistent can wrap the real composer in an equally wide group with a
    // spare status/queue row. Both groups end at the same bottom edge.
    private static let statusRow: CGFloat = 32
    private static func isInnerBox(_ child: CGRect, of outer: CGRect) -> Bool {
        child.height >= 42 && abs(child.maxY - outer.maxY) <= 2
            && abs(child.minX - outer.minX) <= 3 && abs(child.maxX - outer.maxX) <= 3
            && abs(child.minY - outer.minY - statusRow) <= 2
    }

    static func containerIndex(_ nodes: [Control], in w: CGRect, previous: CGRect?) -> Int? {
        let text = editor(nodes, in: w)
        var best: (index: Int, score: CGFloat)?
        for (index, node) in nodes.enumerated() where node.isContainer {
            let r = node.rect
            guard validBox(r, in: w) else { continue }
            let sameColumn = previous.map { abs($0.minX - r.minX) <= 6 && abs($0.maxX - r.maxX) <= 6 } ?? false
            let aligned = abs(w.maxY - r.maxY - 16) <= 3
            let containsEditor = text.map {
                r.insetBy(dx: -2, dy: -2).contains($0) && r.maxY - $0.maxY <= 120
            } ?? false
            // Only count controls in this ancestor chain near the add/send ends
            // of the bottom toolbar. A random button in a side panel is not enough.
            let hasEndButton = nodes.prefix(index).contains { child in
                let b = child.rect
                return child.isButton && (12...60).contains(b.height) && (10...72).contains(b.width)
                    && (10...38).contains(r.maxY - b.midY)
                    && (8...42).contains(min(b.midX - r.minX, r.maxX - b.midX))
            }
            guard containsEditor || (aligned && (hasEndButton || sameColumn)) else { continue }
            // A thumbnail is part of the input. A spare row above an already
            // complete, bottom-aligned input is not. Never cache that wrapper.
            if nodes.prefix(index).contains(where: { child in
                child.isContainer && isInnerBox(child.rect, of: r)
                    && (text.map { child.rect.insetBy(dx: -2, dy: -2).contains($0) } ?? true)
            }) { continue }
            var score = abs(w.maxY - r.maxY - 16) * 6 + max(0, 44 - r.height) * 2
            score += abs(r.width - (previous?.width ?? 736)) * 0.03
            score -= min(r.height, 900) / 1000
            if sameColumn { score -= 1 }
            if best == nil || score < best!.score { best = (index, score) }
        }
        return best?.index
    }

    // If AX flattened the inner box or a cached group gained a status row,
    // require corroborating geometry before trimming. In particular a normal
    // 98 pt composer and a multiline editor do not get a global offset.
    static func visibleBox(_ r: CGRect, evidence: [Control]) -> CGRect {
        guard r.height >= 42 + statusRow else { return r }
        for item in evidence {
            let c = item.rect
            if item.isContainer && isInnerBox(c, of: r) { return c }
            let inset = c.minX - r.minX
            let preview = item.isThumbnail && (6...20).contains(inset)
                && abs(c.minY - r.minY - inset - statusRow) <= 3
            let edit = item.isEditor && (6...22).contains(inset) && c.maxY <= r.maxY
                && abs(c.minY - r.minY - 15 - statusRow) <= 3
            // The centered progress pill straddles the top of the wrapper,
            // ending 8 pt above the actual rounded rectangle.
            let pill = (item.isButton || item.isContainer) && abs(c.midX - r.midX) < 12
                && c.width < r.width * 0.65 && (26...40).contains(c.height)
                && c.minY < r.minY && abs(c.maxY + 8 - r.minY - statusRow) <= 2
            if preview || edit || pill {
                return CGRect(x: r.minX, y: r.minY + statusRow, width: r.width, height: r.height - statusRow)
            }
        }
        return r
    }

    static func input(_ nodes: [Control], in w: CGRect, previous: CGRect? = nil) -> CGRect? {
        if let index = containerIndex(nodes, in: w, previous: previous) { return nodes[index].rect }
        // Some web views flatten all unnamed groups. Keep the measured column
        // when a short composition run replaces the normal full-width editor.
        guard let t = editor(nodes, in: w), w.maxY - t.maxY >= 12 else { return nil }
        let stacked = w.maxY - t.maxY > 48 || t.height > 32
        let top = t.minY - (stacked ? 15 : max(0, (44 - t.height) / 2))
        let minY = min(top, w.maxY - (stacked ? 114 : 60))
        let x: CGFloat, right: CGFloat
        if let old = previous, t.minX >= old.minX - 2, t.maxX <= old.maxX + 2,
           abs(t.minX - old.minX) < 68 {
            x = old.minX
            right = old.maxX
        } else {
            guard t.width >= 110 else { return nil }
            x = max(w.minX + 8, t.minX - (stacked ? 12 : 40))
            right = min(w.maxX - 8, t.maxX + (stacked ? 12 : 112))
        }
        let box = CGRect(x: x, y: minY, width: right - x, height: w.maxY - 16 - minY)
        return validBox(box, in: w) ? box : nil
    }

    // Some Chromium trees expose only the edit row and a separate image. A
    // thumbnail in the file strip starts at the left inset and ends just above
    // the editor. Ignore images elsewhere in the transcript or right pane.
    func includingPreview(_ nodes: [Control], in w: CGRect) -> Composer {
        guard let preview = nodes.first(where: {
            let r = $0.rect
            return $0.isThumbnail
                && (6...20).contains(r.minX - box.minX)
                && (-12...12).contains(r.maxY - box.minY)
        })?.rect else { return self }
        let top = preview.minY - (preview.minX - box.minX)
        let outer = CGRect(x: box.minX, y: top, width: box.width, height: box.maxY - top)
        return Self.validBox(outer, in: w) ? Composer(box: outer) : self
    }

    // A flattened toolbar still exposes two buttons with known offsets. Only
    // reuse a row if both ends of that exact column are present and aligned.
    func matchesToolbar(_ nodes: [Control]) -> Bool {
        let buttons = nodes.filter { $0.isButton && (12...60).contains($0.rect.height)
            && (10...72).contains($0.rect.width) && abs($0.rect.midY - (box.maxY - 22)) < 5 }
        return buttons.contains { abs($0.rect.midX - (box.minX + 22)) < 5 }
            && buttons.contains { abs($0.rect.midX - (box.maxX - 22)) < 5 }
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
            } else if item.isContainer, abs(r.midX - box.midX) < 16,
                      abs(r.width - box.width) < 36, (22..<54).contains(r.height),
                      nodes.contains(where: { $0.isButton && $0.rect.midX > box.midX + 40
                          && r.contains(CGPoint(x: $0.rect.midX, y: $0.rect.midY)) }) {
                // A visible queued item has actions on the right. An empty
                // slot of the same dimensions must not lift the companion.
                if r.minY < (result.trailingControl?.minY ?? box.minY) { result.trailingControl = r }
            } else if item.isButton && r.width <= box.width * 0.48 && r.width >= 14 && r.height >= 12 &&
                        r.height <= 48 && r.midX > box.midX + 40 && r.maxX <= box.maxX + 2 &&
                        r.minY < (result.trailingControl?.minY ?? box.minY) {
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
    var isButton: Bool { role == "AXButton" || role == "AXMenuButton" || role == "AXPopUpButton" }
    var isThumbnail: Bool {
        (role == "AXImage" || isButton || isContainer)
            && (62...180).contains(rect.height) && abs(rect.width - rect.height) <= 8
    }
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
    // A 300 pt summary pane is not the 50% preview split. The two screenshot
    // fixtures share an unchanged footer, even with the 130 pt file strip.
    let plain = CGRect(x: 640.5, y: 1176, width: 736, height: 98)
    let attached = CGRect(x: 640.5, y: 1046, width: 736, height: 228)
    let short = Control(role: "AXTextArea", rect: CGRect(x: 652.5, y: 1191, width: 32, height: 22))
    let glyph = Control(role: "AXStaticText", rect: short.rect)
    let send = Control(role: "AXButton", rect: CGRect(x: 1340.5, y: 1238, width: 28, height: 28))
    let plus = Control(role: "AXButton", rect: CGRect(x: 648.5, y: 1238, width: 28, height: 28))
    let image = Control(role: "AXImage", rect: CGRect(x: 652.5, y: 1058, width: 122, height: 122))
    let row = Control(role: "AXGroup", rect: plain)
    let stack = Control(role: "AXGroup", rect: attached)
    let reserved = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 1144, width: 736, height: 130))
    let reservedWithImage = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 1014, width: 736, height: 260))
    let pill = Control(role: "AXButton", rect: CGRect(x: 942.5, y: 1134, width: 132, height: 34))
    let queued = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 1140, width: 736, height: 32))
    let remove = Control(role: "AXButton", rect: CGRect(x: 1342.5, y: 1144, width: 24, height: 24))
    let main = Control(role: "AXGroup", rect: CGRect(x: 260, y: 44, width: 1496, height: 1246))
    let side = Control(role: "AXGroup", rect: CGRect(x: 1770, y: 1160, width: 262, height: 114))
    precondition(Composer.input([short, row], in: w) == plain)
    precondition(Composer.input([short], in: w, previous: plain) == plain)
    precondition(Composer.input([short, row, stack, main], in: w, previous: plain) == attached)
    precondition(Composer.input([send, row, stack, main], in: w) == attached)
    precondition(Composer.input([plus, stack, main], in: w, previous: plain) == attached)
    precondition(Composer.input([glyph, stack], in: w, previous: plain) == attached)
    precondition(Composer.input([image, stack], in: w, previous: plain) == attached)
    precondition(Composer.input([glyph], in: w, previous: plain) == nil)
    precondition(Composer.input([side], in: w, previous: plain) == nil)
    precondition(Composer.input([send, row], in: w, previous: attached) == plain)
    // A live status/queue wrapper added 32 pt of blank space to both observed
    // Persistent layouts. Plain chat and the otherwise identical Ultra layout
    // already had correct edges. Check cold and cached measurements separately.
    for (inner, wrapper) in [(row, reserved), (stack, reservedWithImage)] {
        precondition(Composer.input([short, inner, wrapper], in: w) == inner.rect)
        precondition(Composer.input([send, inner, wrapper], in: w) == inner.rect)
        precondition(Composer.input([inner, wrapper], in: w, previous: wrapper.rect) == inner.rect)
        precondition(Composer.visibleBox(wrapper.rect, evidence: [inner]) == inner.rect)
        precondition(Composer.visibleBox(inner.rect, evidence: [short, image, pill]) == inner.rect)
        precondition(Composer.visibleBox(wrapper.rect, evidence: []) == wrapper.rect)
    }
    precondition(Composer.visibleBox(one.box, evidence: [inline]) == one.box)
    precondition(Composer.visibleBox(reserved.rect, evidence: [pill]) == plain)
    precondition(Composer.visibleBox(reserved.rect, evidence: [short]) == plain)
    precondition(Composer.visibleBox(reservedWithImage.rect, evidence: [image]) == attached)
    precondition(Composer.input([send, row, stack, reservedWithImage], in: w) == attached)
    let noQueue = Composer(box: plain).withOverlays([queued, pill], in: w)
    let queue = Composer(box: plain).withOverlays([remove, queued, pill], in: w)
    precondition(noQueue == Composer(box: plain))
    precondition(queue.trailingControl == queued.rect)
    precondition(queue.layout(window: w, top: 1290, units: 96, zoom: 2)?.frame.minY == 150)
    precondition(noQueue.layout(window: w, top: 1290, units: 96, zoom: 2)?.frame.minY == 114)
    precondition(Composer(box: plain).includingPreview([image], in: w).box == attached)
    precondition(Composer(box: plain).matchesToolbar([plus, send]))
    precondition(!Composer(box: plain).matchesToolbar([plus, footer]))
    precondition(!two.matchesToolbar([plus, send]))
    precondition(Composer(box: attached).includingPreview([image], in: w).box == attached)
    precondition(Composer(box: plain).withOverlays([glyph, image, send], in: w).edge == plain)
    // Text-only, text + attachment, multiple rows of files, then remove all.
    for delta in [0, 22, 130, 152, 260, 326, 0] {
        let rect = CGRect(x: plain.minX, y: plain.minY - CGFloat(delta),
                          width: plain.width, height: plain.height + CGFloat(delta))
        let outer = Control(role: "AXGroup", rect: rect)
        precondition(Composer.input([short, outer], in: w, previous: plain) == rect)
        let scene = Composer(box: rect).layout(window: w, top: 1290, units: 96, zoom: 2)!
        precondition(scene.frame.minY == 1290 - rect.minY)
        precondition(abs(scene.frame.maxX - (plain.maxX - 22)) <= 0.5)
    }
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

// Confined to the probe queue for the life of one foreground Codex window.
// Keep references to the controls themselves, never their contents. The only
// requested attributes describe focus, hierarchy, role and screen geometry.
final class ComposerProbe {
    private let app: AXUIElement
    private let pid: pid_t
    private var container: AXUIElement?
    private var editor: AXUIElement?
    private var lastRow: CGRect?
    private var until: TimeInterval = 0
    private var inBudget: Bool { ProcessInfo.processInfo.systemUptime < until }
    private typealias Hit = (element: AXUIElement, control: Control)

    init(pid: pid_t) {
        self.pid = pid
        app = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(app, 0.035)
    }

    private func asElement(_ value: AnyObject?) -> AXUIElement? {
        guard let value, CFGetTypeID(value) == AXUIElementGetTypeID() else { return nil }
        let element = value as! AXUIElement
        var owner: pid_t = 0
        guard AXUIElementGetPid(element, &owner) == .success, owner == pid else { return nil }
        return element
    }

    private func focused() -> AXUIElement? {
        var value: CFTypeRef?
        guard inBudget, AXUIElementCopyAttributeValue(app, kAXFocusedUIElementAttribute as CFString, &value) == .success
        else { return nil }
        return asElement(value)
    }

    private func hit(_ p: CGPoint) -> AXUIElement? {
        var item: AXUIElement?
        guard inBudget, AXUIElementCopyElementAtPosition(app, Float(p.x), Float(p.y), &item) == .success
        else { return nil }
        return asElement(item)
    }

    private static let keys = [kAXRoleAttribute, kAXPositionAttribute, kAXSizeAttribute, kAXParentAttribute]
    private func attributes(_ item: AXUIElement) -> [AnyObject]? {
        // Get a consistent position/size pair during relayout. Some controls
        // support individual attributes but decline a multiple-value request.
        var raw: CFArray?
        let status = AXUIElementCopyMultipleAttributeValues(item, Self.keys as CFArray, [], &raw)
        if status == .success, let fields = raw as? [AnyObject], fields.count == Self.keys.count {
            return fields
        }
        guard status != .cannotComplete, status != .apiDisabled, status != .invalidUIElement else { return nil }
        var fields: [AnyObject] = []
        for key in Self.keys {
            guard inBudget else { return nil }
            var value: CFTypeRef?
            _ = AXUIElementCopyAttributeValue(item, key as CFString, &value)
            fields.append(value ?? NSNull())
        }
        return fields
    }

    private func chain(from start: AXUIElement?, limit: Int = 14) -> [Hit] {
        var current = start
        var nodes: [Hit] = []
        for _ in 0..<limit {
            guard let item = current, inBudget else { break }
            AXUIElementSetMessagingTimeout(item, 0.025)
            guard let attrs = attributes(item),
                  let role = attrs[0] as? String,
                  !["AXApplication", "AXWindow", "AXWebArea"].contains(role) else { break }
            var origin = CGPoint.zero, size = CGSize.zero
            if CFGetTypeID(attrs[1]) == AXValueGetTypeID(), CFGetTypeID(attrs[2]) == AXValueGetTypeID(),
               AXValueGetType(attrs[1] as! AXValue) == .cgPoint, AXValueGetType(attrs[2] as! AXValue) == .cgSize,
               AXValueGetValue(attrs[1] as! AXValue, .cgPoint, &origin),
               AXValueGetValue(attrs[2] as! AXValue, .cgSize, &size),
               origin.x.isFinite, origin.y.isFinite, size.width.isFinite, size.height.isFinite,
               size.width > 0, size.height > 0 {
                nodes.append((item, Control(role: role, rect: CGRect(origin: origin, size: size))))
            }
            current = asElement(attrs[3])
        }
        return nodes
    }

    func measure(window w: CGRect, previous: CGRect?, split: Bool) -> Composer? {
        until = ProcessInfo.processInfo.systemUptime + 0.14
        var body: CGRect?
        var fallback: CGRect?
        var buttons: [Control] = []
        func inspect(_ hits: [Hit]) {
            let nodes = hits.map(\.control)
            buttons.append(contentsOf: nodes.filter(\.isButton))
            if let t = Composer.editor(nodes, in: w) {
                editor = hits.first { $0.control.isEditor && $0.control.rect == t }?.element
            }
            if let index = Composer.containerIndex(nodes, in: w, previous: previous) {
                container = hits[index].element
                body = nodes[index].rect
            } else if fallback == nil {
                fallback = Composer.input(nodes, in: w, previous: previous)
            }
        }

        // A hit test at the previous text position can now hit an attachment,
        // a glyph or blank padding. Query the known group first, even if the
        // editor is no longer the focused or topmost element.
        if let old = container {
            let hits = chain(from: old, limit: 4)
            if let first = hits.first, CFEqual(first.element, old), first.control.isContainer,
               Composer.validBox(first.control.rect, in: w) {
                inspect(hits)
                if body == nil { body = first.control.rect }
            } else { container = nil }
        }
        if body == nil, let known = editor { inspect(chain(from: known)) }
        if body == nil, let focus = focused() { inspect(chain(from: focus)) }

        var points: [CGPoint] = []
        func add(_ x: CGFloat, _ y: CGFloat) {
            let p = CGPoint(x: x, y: y)
            if w.contains(p), !points.contains(where: { abs($0.x - x) < 12 && abs($0.y - y) < 8 }) {
                points.append(p)
            }
        }
        if body == nil {
            if let box = fallback ?? previous {
                // The stop button becomes send when a draft is nonempty. Both
                // it and the add button keep the same centers in the toolbar.
                add(box.maxX - 22, w.maxY - 38)
                add(box.minX + 22, w.maxY - 38)
                add(box.midX, box.minY + 23)
            }
            let full = Composer.estimate(in: w, sidePanel: false, question: false).box
            let half = Composer.estimate(in: w, sidePanel: true, question: false).box
            for r in split ? [half, full] : [full, half] {
                add(r.midX - 30, w.maxY - 90)
                add(r.midX - 30, w.maxY - 38)
                add(r.maxX - 22, w.maxY - 38)
            }
            add(w.minX + w.width * 0.32, w.maxY - 88)
            add(w.midX, w.maxY - 136)
            for point in points {
                guard inBudget, body == nil else { break }
                inspect(chain(from: hit(point)))
                if fallback != nil && point.y < w.maxY - 60 { break }
            }
        }
        func sample(_ p: CGPoint, limit: Int = 9) -> [Control] {
            guard inBudget, w.contains(p) else { return [] }
            return chain(from: hit(p), limit: limit).map(\.control)
        }
        // Do not abandon a newly visible preview just because neither the
        // old editor nor its group could be hit on this particular frame.
        // Normalize only a freshly measured group. Never trim the same cached
        // row a second time, or move a box inferred from the editor alone.
        if let raw = body, raw.height >= 74 {
            let center = sample(CGPoint(x: raw.midX, y: raw.minY + 6), limit: 5)
            var visible = Composer.visibleBox(raw, evidence: center)
            if visible == raw {
                let inside = sample(CGPoint(x: raw.minX + 65, y: raw.minY + 56), limit: 6)
                visible = Composer.visibleBox(raw, evidence: inside)
            }
            body = visible
        }
        let live = body ?? fallback
        guard let box = live ?? lastRow ?? previous, Composer.validBox(box, in: w) else { return nil }
        if live != nil { lastRow = box }
        var result = Composer(box: box)
        // In a flattened tree a preview sits above the text row, even if the
        // editor's frame did not move. Check this before looking for the card.
        let left = sample(CGPoint(x: box.minX + 65, y: box.minY - 32))
        result = result.includingPreview(left, in: w)
        if live == nil && result.box == box {
            // A footer alone cannot tell us whether the editor got taller.
            // Only infer removal of a separately measured thumbnail here.
            guard let previous, previous.minY < box.minY, !left.isEmpty,
                  result.matchesToolbar(buttons) else { return nil }
        }
        var overlays = result.box == box ? left :
            sample(CGPoint(x: result.box.minX + 65, y: result.box.minY - 32))
        overlays += sample(CGPoint(x: result.box.maxX - 22, y: result.box.minY - 18))
        overlays += sample(CGPoint(x: result.box.maxX - min(80, box.width / 4), y: result.box.minY - 12))
        return result.withOverlays(overlays, in: w)
    }
}
