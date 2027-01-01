import AppKit
import ApplicationServices

// All measurements are screen points in Quartz coordinates, including negative
// origins on secondary displays. Convert to AppKit exactly once at the end.
struct Composer: Equatable {
    // Keep the original 48px scene bottom aligned, with transparent headroom
    // for the thought bubble above the halo and hat.
    static let canvasHeight: CGFloat = 48 + 16
    var box: CGRect
    var card: CGRect? = nil
    var trailingControl: CGRect? = nil
    var centerGap: CGFloat? = nil
    var edge: CGRect { card ?? box }

    static func estimate(in window: CGRect, sidePanel: Bool, question: Bool, stacked: Bool = false,
                         acquiring: Bool = false) -> Composer {
        let left: CGFloat = window.width > 920 ? 260 : 0
        let right: CGFloat = sidePanel && window.width > 900 ? (window.width - left) / 2 + 24 : 0
        let column = window.width - left - right
        let width = min(736, max(1, column - 36))
        let x = window.minX + left + (column - width) / 2
        // 44pt single-line control, 16pt bottom inset. The inline question
        // card has its own upper edge, 8pt above the composer at its bottom.
        let height: CGFloat = (acquiring || stacked || sidePanel) && !question ? 98 : 44
        let box = CGRect(x: x, y: window.maxY - 16 - height, width: width, height: height)
        let card = question && window.height > 310
            ? CGRect(x: x, y: box.minY - 161, width: width, height: 153) : nil
        return Composer(box: box, card: card)
    }

    // A Space change can expose the 44 pt footer before the editor returns.
    // Accept a taller row only from an editor in this column with the same
    // bottom edge. A text field in the transcript or preview is not evidence.
    static func rowAboveFooter(_ row: CGRect, evidence: [Control], in window: CGRect) -> CGRect? {
        guard row.height <= 50, let field = editor(evidence, in: window),
              field.maxY <= row.minY + 8, field.minX >= row.minX - 2, field.maxX <= row.maxX + 2,
              let box = input(evidence, in: window, previous: row), box.height >= 74,
              abs(box.minX - row.minX) <= 6, abs(box.maxX - row.maxX) <= 6,
              abs(box.maxY - row.maxY) <= 3 else { return nil }
        return box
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
    // In the stacked desktop layout a preview advances the editor by
    // 122 pt of image and 8 pt of spacing. Use the offset to the actual
    // editor, never the height of the outer container by itself.
    private static let previewStride: CGFloat = 130
    // The column can also have a second wrapper with 16 pt of padding
    // on each side. It shares the status wrapper's top and bottom edges.
    private static func padded(_ child: CGRect, in outer: CGRect) -> Bool {
        let left = child.minX - outer.minX, right = outer.maxX - child.maxX
        return abs(left - 16) <= 2 && abs(right - 16) <= 2 && abs(left - right) <= 2
    }

    static func isInnerBox(_ child: CGRect, of outer: CGRect, question: Bool = false) -> Bool {
        let header = child.minY - outer.minY
        // A 32 pt queue can have a separate 4–8 pt gutter. A question
        // host also wraps the input, but its card is measured separately.
        return child.height >= 42 && abs(child.maxY - outer.maxY) <= 2
            && ((abs(child.minX - outer.minX) <= 3 && abs(child.maxX - outer.maxX) <= 3)
                || padded(child, in: outer))
            && ((statusRow - 2...statusRow + 8).contains(header) || (question && header >= 54))
    }

    static func isContentLayer(_ child: CGRect, of outer: CGRect, question: Bool = false) -> Bool {
        isInnerBox(child, of: outer, question: question)
            || (child.height >= 42 && abs(child.minY - outer.minY) <= 2
                && abs(child.maxY - outer.maxY) <= 2 && padded(child, in: outer))
    }

    static func containerIndex(_ nodes: [Control], in w: CGRect, previous: CGRect?,
                               question: Bool = false) -> Int? {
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
            let insidePrevious = previous.map { isContentLayer(r, of: $0) } ?? false
            guard containsEditor || (aligned && (hasEndButton || sameColumn || insidePrevious)) else { continue }
            // A thumbnail is part of the input. A spare row above an already
            // complete, bottom-aligned input is not. Never cache that wrapper.
            if nodes.prefix(index).contains(where: { child in
                child.isContainer && isContentLayer(child.rect, of: r, question: question)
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
    static func visibleBox(_ r: CGRect, evidence: [Control], previous: CGRect? = nil) -> CGRect {
        guard r.height >= 42 + statusRow else { return r }
        if let inner = evidence.first(where: { ($0.isContainer || $0.isEditor) && isInnerBox($0.rect, of: r) }) {
            return inner.rect
        }
        var trim = false
        for item in evidence {
            let c = item.rect
            let inset = c.minX - r.minX
            if (6...22).contains(inset), r.insetBy(dx: -2, dy: -2).contains(c) {
                // Chromium may expose only the thumbnail's inner text child.
                let tile = item.isThumbnail || (item.role == "AXStaticText" &&
                    abs(c.width - 122) <= 3 && abs(c.height - 122) <= 3 && abs(inset - 12) <= 2)
                if tile || item.isEditor {
                    var extra = c.minY - r.minY - (tile ? inset : 15)
                    if item.isEditor && extra >= previewStride - 3 {
                        extra -= (extra / previewStride).rounded() * previewStride
                    }
                    if abs(extra) <= 3 { return r }
                    if abs(extra - statusRow) <= 3 { trim = true }
                }
            }
            // The centered progress pill straddles the top of the wrapper,
            // ending 8 pt above the actual rounded rectangle.
            if abs(c.midX - r.midX) <= 24 && c.width < r.width * 0.65 {
                if (item.isButton || item.isContainer) && (26...40).contains(c.height)
                    && c.minY < r.minY && abs(c.maxY + 8 - r.minY - statusRow) <= 2 { trim = true }
                // A flattened pill label is weaker evidence. Require a matching
                // editor/preview layout as well as its vertical center.
                if item.role == "AXStaticText", (12...24).contains(c.height), c.width >= 36,
                   abs(c.midY - r.minY - 7) <= 2,
                   abs(r.height - 130) <= 2 || abs(r.height - 260) <= 2 { trim = true }
            }
        }
        if trim {
            return CGRect(x: r.minX, y: r.minY + statusRow, width: r.width, height: r.height - statusRow)
        }
        if let previous, isInnerBox(previous, of: r) { return previous }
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

    // One leaf-to-root hit path at a time. The transcript scrolls *behind*
    // these points. Its code blocks, tools and buttons can have the exact
    // same width and gap as a card or queue in the composer.
    func withOverlays(_ nodes: [Control], in window: CGRect,
                      question: Bool = false, linked: Bool = false) -> Composer {
        var result = self
        for (index, item) in nodes.enumerated() {
            let r = item.rect
            let gap = box.minY - r.maxY
            guard r.minY >= window.minY + 30, (-2...18).contains(gap) else { continue }
            let aligned = abs(r.minX - box.minX) <= 16 && abs(r.maxX - box.maxX) <= 16
            if item.isContainer && aligned && r.height >= 54 {
                // Only a pending question can promote a large rectangle.
                // Prefer the aligned edge closest to the normal 8 pt gap.
                guard question, r.height < window.height * 0.66,
                      linked || abs(gap - 8) <= 2 else { continue }
                if let card = result.card, abs(box.minY - card.maxY - 8) <= abs(gap - 8) { continue }
                result.card = r
                continue
            }
            guard r.minY < (result.trailingControl?.minY ?? box.minY) else { continue }
            // An action must be a child of this row, not a different hit
            // whose center happens to overlap it. A lone icon is insufficient.
            if item.isContainer && aligned && (22..<54).contains(r.height),
               linked || (gap <= 8 && !nodes.dropFirst(index + 1).contains { parent in
                   parent.role == "AXScrollArea" || (parent.isContainer && parent.rect.height >= 54 &&
                       parent.rect.maxY < box.maxY - 18)
               }),
               nodes.prefix(index).contains(where: { child in
                   let b = child.rect
                   return child.isButton && (12...44).contains(b.height) && (12...96).contains(b.width)
                       && (6...100).contains(r.maxX - b.midX) && abs(b.midY - r.midY) <= 6
                       && r.insetBy(dx: -2, dy: -2).contains(b)
               }) {
                result.trailingControl = r
            } else if linked && item.isButton && r.width >= 70 && r.width <= box.width * 0.48
                        && (12...48).contains(r.height) && r.midX > box.midX + 40 && r.maxX <= box.maxX + 2 {
                result.trailingControl = r
            }
        }
        return result
    }

    // The 32 pt return button is centered 40 pt above the editor. The old
    // 25 pt probe landed one point from its rim. Probe well inside both
    // that button and the 34 pt timer centered 25 pt above the editor.
    var centerProbe: CGPoint { CGPoint(x: box.midX, y: box.minY - 32) }

    // The middle control can grow with the elapsed time. Don't change the
    // vertical anchor on this hit path, which also intersects the transcript.
    func protectedWidth(_ nodes: [Control], wrapped: Bool) -> CGFloat? {
        var width: CGFloat = 0
        for item in nodes {
            let r = item.rect, d = abs(r.midX - box.midX)
            guard item.isButton || item.isContainer, d <= 12, (22...48).contains(r.height),
                  (20...max(260, box.width * 0.55)).contains(r.width),
                  (2...28).contains(box.minY - r.maxY) else { continue }
            // The compact button can have a much wider transcript group
            // in the same hit path. The button itself owns this gap.
            if item.isButton && (24...42).contains(r.width) && abs(r.width - r.height) <= 4
                && abs(box.minY - r.midY - 40) <= 5 {
                return (r.width + d * 2 + 16).rounded(.up)
            }
            width = max(width, r.width + d * 2 + 16)
        }
        if width > 0 { return width.rounded(.up) }
        // When only the label or the status wrapper was exposed, leave
        // room for a full-size pill. Unknown is different from free space.
        if wrapped || nodes.isEmpty || nodes.contains(where: {
            $0.role == "AXStaticText" && abs($0.rect.midX - box.midX) <= 24 &&
                abs(box.minY - $0.rect.midY - 25) <= 4 && $0.rect.width < 230
        }) { return nil }
        return 0
    }

    struct Layout {
        var frame: CGRect
        var gap: CGFloat
    }
    // The renderer packs whole desks and helpers inside this transparent
    // strip. Its width no longer depends on the previous animation frame.
    func layout(window: CGRect, top: CGFloat, zoom: CGFloat) -> Layout? {
        let r = edge.intersection(window)
        let baseline = card == nil ? min(r.minY, trailingControl?.minY ?? r.minY) : r.minY
        let space = baseline - window.minY - 6
        guard !r.isNull, r.width >= 140, space >= 30 else { return nil }
        let w = floor(r.width), h = floor(min(zoom * Self.canvasHeight, space))
        let gap = card == nil ? min(w - 16, centerGap ?? min(192, w - 64)) : 0
        return Layout(frame: CGRect(x: r.minX.rounded(), y: (top - baseline).rounded(),
                                    width: w, height: h), gap: gap)
    }
}

// AX may briefly return the transcript below a floating button. Protect a
// newly visible control immediately, but require three clear samples to close
// its gap. A time-out isn't a clear sample. Never carry it into another box.
struct CenterGapTracker {
    private var anchor: CGRect?
    private var gap: CGFloat?
    private var clearSamples = 0

    mutating func measure(_ form: Composer, _ nodes: [Control], wrapped: Bool) -> CGFloat? {
        if anchor != form.box {
            anchor = form.box
            gap = nil
            clearSamples = 0
        }
        guard let width = form.protectedWidth(nodes, wrapped: wrapped) else {
            clearSamples = 0
            // A new status wrapper may expose only its label. Leave room
            // for the timer even if the preceding chat had a bare editor.
            if wrapped && !nodes.isEmpty && gap == 0 { gap = nil }
            return gap
        }
        if width == 0 && (gap ?? 0) > 0 && clearSamples < 2 {
            clearSamples += 1
        } else {
            gap = width
            clearSamples = 0
        }
        return gap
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

// Regression from a Retina window with the summary pane open. A stale
// 768 pt AX column used to win on every read, putting the baseline at
// pixel 1662 instead of 1726 and probing above the Persistent timer.
private func verifyPaddedComposer() {
    let w = CGRect(x: 0, y: 0, width: 1645, height: 977)
    let field = Control(role: "AXTextArea", rect: CGRect(x: 447, y: 877, width: 712, height: 40))
    let button = Control(role: "AXButton", rect: CGRect(x: 1135, y: 925, width: 28, height: 28))
    let timer = Control(role: "AXGroup", rect: CGRect(x: 720.5, y: 821, width: 164.5, height: 34))
    for extra: CGFloat in [0, 22, 130, 152] {
        let row = Control(role: "AXGroup", rect: CGRect(x: 435, y: 863 - extra, width: 736, height: 98 + extra))
        let bar = Control(role: "AXGroup", rect: CGRect(x: 435, y: 831 - extra, width: 736, height: 32))
        let host = Control(role: "AXGroup", rect: row.rect.union(bar.rect))
        let wide = Control(role: "AXGroup", rect: host.rect.insetBy(dx: -16, dy: 0))
        precondition(Composer.isContentLayer(host.rect, of: wide.rect))
        precondition(Composer.isContentLayer(row.rect, of: host.rect))
        precondition(!Composer.isContentLayer(bar.rect, of: host.rect))
        precondition(!Composer.isContentLayer(row.rect.offsetBy(dx: -10, dy: 0), of: wide.rect))
        precondition(Composer.visibleBox(wide.rect, evidence: [row]) == row.rect)
        for path in [[field, row, host, wide], [button, row, wide], [row, host, wide]] {
            precondition(Composer.input(path, in: w, previous: wide.rect) == row.rect)
        }
        precondition(Composer.input([field, row, host, wide], in: w) == row.rect)
        let form = Composer(box: row.rect).withOverlays([bar, host, wide], in: w, linked: true)
        for zoom: CGFloat in [1, 1.5, 2, 3, 4] {
            let layout = form.layout(window: w, top: w.height, zoom: zoom)!
            precondition(2 * (w.height - layout.frame.minY) == 1726 - 2 * extra)
        }
        if extra == 0 {
            precondition(timer.rect.contains(form.centerProbe))
            precondition(form.protectedWidth([timer, bar, host, wide], wrapped: true) == 181)
            let action = Control(role: "AXButton", rect: CGRect(x: 1137, y: 835, width: 24, height: 24))
            let queue = form.withOverlays([action, bar, host, wide], in: w, linked: true)
            precondition(queue.trailingControl == bar.rect)
            precondition(queue.layout(window: w, top: w.height, zoom: 1.5)?.frame.minY == 146)
            // A real 130 pt editor can also sit inside padded margins.
            let multi = Control(role: "AXTextArea", rect: CGRect(x: 447, y: 846, width: 712, height: 62))
            precondition(Composer.input([multi, host, wide], in: w, previous: wide.rect) == host.rect)
            precondition(Composer.visibleBox(host.rect, evidence: [multi], previous: row.rect) == host.rect)
        }
    }
}

func verifyGeometry() {
    verifyPaddedComposer()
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
    // Full-screen, 2056 x 1290. The chat returns a toolbar before its editor.
    let stacked = Composer.estimate(in: w, sidePanel: false, question: false, stacked: true)
    let returning = Composer.estimate(in: w, sidePanel: false, question: false, stacked: false, acquiring: true)
    precondition(returning == stacked)
    precondition(Composer.estimate(in: w, sidePanel: false, question: true, acquiring: true) == ask)
    precondition(stacked.box.minY == 1176 && one.box.minY - stacked.box.minY == 54)
    let field = Control(role: "AXTextArea", rect: CGRect(x: 802, y: 1191, width: 712, height: 32))
    precondition(Composer.rowAboveFooter(one.box, evidence: [field], in: w) == stacked.box)
    precondition(Composer.rowAboveFooter(one.box, evidence: [field, Control(role: "AXGroup", rect: stacked.box)], in: w) == stacked.box)
    precondition(Composer.rowAboveFooter(one.box, evidence: [inline], in: w) == nil)
    precondition(Composer.rowAboveFooter(one.box, evidence: [expanded], in: w) == nil)
    precondition(Composer.rowAboveFooter(one.box, evidence: [], in: w) == nil)
    let search = Control(role: "AXTextField", rect: CGRect(x: 1308, y: 345, width: 580, height: 50))
    precondition(Composer.input([search], in: w) == nil)
    let card = one.withOverlays([Control(role: "AXGroup", rect: ask.edge)], in: w, question: true)
    precondition(card.edge == ask.edge)
    let footer = Control(role: "AXButton", rect: CGRect(x: 826, y: 1240, width: 156, height: 25))
    precondition(two.withOverlays([footer], in: w) == two)
    let badge = Control(role: "AXButton", rect: CGRect(x: 1352, y: 1210, width: 126, height: 20))
    let raised = one.withOverlays([badge], in: w, linked: true)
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
    precondition(Composer.visibleBox(reservedWithImage.rect, evidence: [short]) == attached)
    precondition(Composer.visibleBox(reservedWithImage.rect, evidence: [], previous: attached) == attached)
    let multiline = Control(role: "AXTextArea", rect: CGRect(x: 652.5, y: 1159, width: 712, height: 56))
    precondition(Composer.visibleBox(reserved.rect, evidence: [multiline], previous: plain) == reserved.rect)
    precondition(Composer.input([send, row, stack, reservedWithImage], in: w) == attached)
    let base = Composer(box: plain)
    let noQueue = base.withOverlays([queued], in: w).withOverlays([pill], in: w)
    let queue = base.withOverlays([remove, queued], in: w)
    precondition(noQueue == Composer(box: plain))
    precondition(queue.trailingControl == queued.rect)
    precondition(queue.layout(window: w, top: 1290, zoom: 2)?.frame.minY == 150)
    precondition(noQueue.layout(window: w, top: 1290, zoom: 2)?.frame.minY == 114)
    precondition(base.protectedWidth([pill, reserved], wrapped: true) == 148)
    precondition(base.protectedWidth([reserved], wrapped: true) == nil)
    precondition(base.protectedWidth([main], wrapped: false) == 0)
    precondition(base.layout(window: w, top: 1290, zoom: 1.5)?.gap == 192)
    let timer = Control(role: "AXGroup", rect: CGRect(x: 926.5, y: 1134, width: 164, height: 34))
    precondition(base.protectedWidth([timer], wrapped: false) == 180)
    let arrow = Control(role: "AXButton", rect: CGRect(x: plain.midX - 16, y: plain.minY - 56, width: 32, height: 32))
    precondition(arrow.rect.insetBy(dx: 6, dy: 6).contains(base.centerProbe))
    precondition(timer.rect.insetBy(dx: 6, dy: 6).contains(base.centerProbe))
    let behind = Control(role: "AXGroup", rect: arrow.rect.insetBy(dx: -70, dy: 0))
    precondition(base.protectedWidth([arrow, behind], wrapped: false) == 48)
    var tracker = CenterGapTracker()
    precondition(tracker.measure(base, [main], wrapped: false) == 0)
    precondition(tracker.measure(base, [], wrapped: false) == 0)
    for path in [[arrow, main], [main], [arrow], [], [main], [main], [arrow]] {
        precondition(tracker.measure(base, path, wrapped: false) == 48)
    }
    precondition(tracker.measure(base, [reserved], wrapped: true) == 48)
    precondition(tracker.measure(base, [timer], wrapped: true) == 180)
    precondition(tracker.measure(base, [reserved], wrapped: true) == 180)
    for width in [180, 180, 0] {
        precondition(tracker.measure(base, [main], wrapped: false) == CGFloat(width))
    }
    precondition(tracker.measure(base, [reserved], wrapped: true) == nil)
    precondition(tracker.measure(base, [arrow], wrapped: false) == 48)
    precondition(tracker.measure(Composer(box: attached), [main], wrapped: false) == 0)
    // Screenshot regressions: scrolling a Bash block or expanded command
    // used to move the feet up 112 or 234 pt. A separate right-side icon
    // beside an empty queue could independently introduce a 32 pt shift.
    let bash = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 1064, width: 736, height: 101))
    let tools = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 942, width: 736, height: 223))
    precondition(base.withOverlays([remove, bash, tools], in: w) == base)
    precondition(base.withOverlays([remove, queued, tools], in: w) == base)
    precondition(base.withOverlays([remove], in: w).withOverlays([queued], in: w) == base)
    let shiftedIcon = Control(role: "AXButton", rect: remove.rect.offsetBy(dx: 0, dy: -130))
    precondition(Composer(box: attached).withOverlays([shiftedIcon], in: w).trailingControl == nil)
    for bottom in 1156...1196 {
        let group = Control(role: "AXGroup", rect: bash.rect.offsetBy(dx: 0, dy: CGFloat(bottom) - bash.rect.maxY))
        precondition(base.withOverlays([group], in: w) == base)
    }
    let question = Control(role: "AXGroup", rect: CGRect(x: 640.5, y: 950, width: 736, height: 218))
    let host = Control(role: "AXGroup", rect: question.rect.union(plain))
    precondition(Composer.containerIndex([short, row, host], in: w, previous: nil, question: true) == 1)
    precondition(base.withOverlays([question], in: w, question: true).edge == question.rect)
    precondition(base.withOverlays([question], in: w) == base)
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
        let scene = Composer(box: rect).layout(window: w, top: 1290, zoom: 2)!
        precondition(scene.frame.minY == 1290 - rect.minY)
        precondition(abs(scene.frame.maxX - plain.maxX) <= 0.5)
    }
    for form in [one, two, card, raised] {
        for zoom: CGFloat in [1, 1.5, 2, 3, 4] {
            let pose = form.layout(window: w, top: 1290, zoom: zoom)!
            precondition(w.contains(pose.frame))
            precondition(pose.frame.maxX == form.edge.maxX)
            precondition(pose.frame.minY == 1290 - (form == raised ? 1210 : form.edge.minY))
            precondition(pose.frame.height == zoom * 64)
            precondition(pose.gap == (form.card == nil ? 192 : 0))
        }
    }
    let normal = one.layout(window: w, top: 1290, zoom: 2)!
    let moved = w.offsetBy(dx: -2056, dy: 65)
    let shifted = Composer.estimate(in: moved, sidePanel: false, question: false)
    precondition(shifted.layout(window: moved, top: 1290, zoom: 2)?.frame ==
                 normal.frame.offsetBy(dx: -2056, dy: -65))
    let narrow = CGRect(x: 0, y: 0, width: 410, height: 320)
    let compact = Composer.estimate(in: narrow, sidePanel: false, question: true)
    precondition(narrow.contains(compact.layout(window: narrow, top: 320, zoom: 4)!.frame))
}

// Confined to the probe queue for the life of one foreground Codex window.
// Keep references to the controls themselves, never their contents. The only
// requested attributes describe focus, hierarchy, role and screen geometry.
final class ComposerProbe {
    private var lastRaw: CGRect?
    private let app: AXUIElement
    private let pid: pid_t
    private var container: AXUIElement?
    private var editor: AXUIElement?
    private var lastRow: CGRect?
    private var centerGap = CenterGapTracker()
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

    // A cached AX element only gives us its ancestors. On a relayout the
    // element can become the padded parent instead of the input. Look at
    // just the first few direct children, never the transcript or AX values.
    private func contentChild(of owner: AXUIElement, frame: CGRect, in window: CGRect) -> Hit? {
        guard inBudget else { return nil }
        var raw: CFArray?
        guard AXUIElementCopyAttributeValues(owner, kAXChildrenAttribute as CFString, 0, 4, &raw) == .success,
              let children = raw as? [AnyObject] else { return nil }
        for child in children {
            guard inBudget, let element = asElement(child),
                  let hit = chain(from: element, limit: 1).first else { continue }
            // A direct editor at the top confirms the real input, including
            // a multiline field that happens to be as tall as a wrapper.
            let control = hit.control
            if control.isEditor && (0...24).contains(control.rect.minY - frame.minY) { return nil }
            if control.isContainer && Composer.validBox(control.rect, in: window)
                && Composer.isContentLayer(control.rect, of: frame) { return hit }
        }
        return nil
    }

    func measure(window w: CGRect, previous: CGRect?, split: Bool, question: Bool = false) -> Composer? {
        until = ProcessInfo.processInfo.systemUptime + 0.14
        let cached = container
        var bodyPath: [Hit] = []
        var body: CGRect?
        var fallback: CGRect?
        var buttons: [Control] = []
        func inspect(_ hits: [Hit]) {
            let nodes = hits.map(\.control)
            buttons.append(contentsOf: nodes.filter(\.isButton))
            if let t = Composer.editor(nodes, in: w) {
                editor = hits.first { $0.control.isEditor && $0.control.rect == t }?.element
            }
            if let index = Composer.containerIndex(nodes, in: w, previous: previous, question: question) {
                container = hits[index].element
                body = nodes[index].rect
                bodyPath = hits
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
                if body == nil {
                    body = first.control.rect
                    bodyPath = hits
                }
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
        func sample(_ p: CGPoint, limit: Int = 9) -> [Hit] {
            guard inBudget, w.contains(p) else { return [] }
            return chain(from: hit(p), limit: limit)
        }
        // The inner control wins even when a stale previous width would
        // otherwise keep selecting the 768 pt parent. At most two steps:
        // padded column -> status wrapper -> visible input. If this is
        // already the visible child, the hot path needs no extra AX calls.
        if let raw = body, raw.height >= 74, !bodyPath.contains(where: {
            let control = $0.control
            return (control.isContainer && Composer.isInnerBox(raw, of: control.rect))
                || (control.isEditor && (0...24).contains(control.rect.minY - raw.minY))
        }) {
            for _ in 0..<2 {
                guard let owner = container, let frame = body,
                      let child = contentChild(of: owner, frame: frame, in: w) else { break }
                bodyPath.insert(child, at: 0)
                container = child.element
                body = child.control.rect
                if Composer.isInnerBox(child.control.rect, of: frame) { break }
            }
        }
        // A plausible cached toolbar can stay alive after a Space switch.
        // Re-hit the text row even when the toolbar still passes validBox.
        if !question, let row = body ?? fallback, row.height <= 50 {
            let path = sample(CGPoint(x: row.midX - 30, y: row.maxY - 74))
            let nodes = path.map(\.control)
            if let expanded = Composer.rowAboveFooter(row, evidence: nodes, in: w) {
                container = nil
                inspect(path)
                body = expanded
                bodyPath = path
            } else if previous?.height != row.height {
                // Do not lock onto a bare footer returned mid-transition.
                // A genuine inline composer has its editor inside that row.
                let inline = bodyPath + sample(CGPoint(x: row.midX - 30, y: row.midY))
                guard let field = Composer.editor(inline.map(\.control), in: w),
                      row.insetBy(dx: -2, dy: -2).contains(field) else {
                    container = nil
                    editor = nil
                    return nil
                }
            }
        }
        // Preserve the original evidence: hit testing can change between the
        // first lookup and a later sample, particularly while composing text.
        let rawBody = body
        if let raw = body, raw.height >= 74 {
            var evidence = bodyPath
            var visible = Composer.visibleBox(raw, evidence: evidence.map(\.control))
            func consider(_ path: [Hit]) {
                guard !path.isEmpty else { return }
                evidence.append(contentsOf: path)
                visible = Composer.visibleBox(raw, evidence: evidence.map(\.control))
            }
            let same = cached.flatMap { a in container.map { CFEqual(a, $0) } } == true
            // Starting at a cached parent only returns its ancestors. Follow
            // the known editor down into this very same column when needed.
            if same, visible == raw, let owner = container, raw.height >= 120 {
                func readEditor(_ source: AXUIElement?) -> Bool {
                    let path = chain(from: source)
                    guard path.contains(where: { CFEqual($0.element, owner) }),
                          let field = path.first(where: { $0.control.isEditor }) else { return false }
                    editor = field.element
                    consider(path)
                    return true
                }
                if !readEditor(editor) { _ = readEditor(focused()) }
            }
            if visible == raw { consider(sample(CGPoint(x: raw.midX, y: raw.minY + 6), limit: 6)) }
            if visible == raw {
                let offset: CGFloat = raw.height > 180 ? 65 : 20
                consider(sample(CGPoint(x: raw.minX + offset, y: raw.minY + 56)))
            }
            if let inner = evidence.first(where: {
                $0.control.isContainer && Composer.isInnerBox($0.control.rect, of: raw)
            }) {
                container = inner.element
            } else if visible == raw {
                // Keep a verified correction on a missed sample. When only
                // the toolbar survives a relayout, also keep its last corner
                // if the *only* change is a status row above the same column.
                // Real content at the new top takes precedence over either.
                let prior = same && raw == lastRaw ? lastRow :
                    (same || bodyPath.contains { $0.control.isButton } ? previous : nil)
                if let prior, Composer.isInnerBox(prior, of: raw) {
                    visible = Composer.visibleBox(raw, evidence: evidence.map(\.control), previous: prior)
                }
            }
            body = visible
        }
        let live = body ?? fallback
        guard let box = live ?? lastRow ?? previous, Composer.validBox(box, in: w) else { return nil }
        if live != nil { lastRow = box; lastRaw = rawBody }
        var result = Composer(box: box)
        // In a flattened tree a preview sits above the text row, even if the
        // editor's frame did not move. Check this before looking for the card.
        let left = sample(CGPoint(x: box.minX + 65, y: box.minY - 32))
        result = result.includingPreview(left.map(\.control), in: w)
        if live == nil && result.box == box {
            // A footer alone cannot tell us whether the editor got taller.
            // Only infer removal of a separately measured thumbnail here.
            guard let previous, previous.minY < box.minY, !left.isEmpty,
                  result.matchesToolbar(buttons) else { return nil }
        }
        // A compact ancestor shared with the editor is strong evidence of
        // attachment. The window, main column or transcript do not qualify.
        let anchor = result.box
        let owners = bodyPath.filter {
            let r = $0.control.rect
            return $0.control.isContainer && $0.control.role != "AXScrollArea"
                && abs(r.minX - anchor.minX) <= 24 && abs(r.maxX - anchor.maxX) <= 24
                && abs(r.maxY - anchor.maxY) <= 18 && r.minY < anchor.minY
                && anchor.minY - r.minY <= (question ? 420 : 96)
        }
        func overlay(_ path: [Hit]) {
            let linked = path.contains { item in owners.contains { CFEqual(item.element, $0.element) } }
            result = result.withOverlays(path.map(\.control), in: w, question: question, linked: linked)
        }
        overlay(anchor == box ? left : sample(CGPoint(x: anchor.minX + 65, y: anchor.minY - 32)))
        overlay(sample(CGPoint(x: anchor.maxX - 22, y: anchor.minY - 18)))
        overlay(sample(CGPoint(x: anchor.maxX - min(80, anchor.width / 4), y: anchor.minY - 12)))
        if result.card == nil {
            let center = sample(result.centerProbe, limit: 6)
            let wrapped = owners.contains { Composer.isInnerBox(anchor, of: $0.control.rect) }
            result.centerGap = centerGap.measure(result, center.map(\.control), wrapped: wrapped)
        } else {
            centerGap = CenterGapTracker()
        }
        return result
    }
}
