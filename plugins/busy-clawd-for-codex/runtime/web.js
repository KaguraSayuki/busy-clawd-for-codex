"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all3) => {
    for (var name in all3)
      __defProp(target, name, { get: all3[name], enumerable: true });
  };

  // src/encounters.ts
  var duration = { dispatch: 1.72, peek: 4, nuzzle: 4, depart: 2.22, rescue: 1.86 };
  var sample = { dispatch: 0.79, peek: 2.21, nuzzle: 1.74, depart: 0.64, rescue: 1.14 };
  var final = (e) => e.kind !== "peek" && e.kind !== "dispatch";
  var Encounters = class {
    seen = 0;
    round;
    queue = [];
    current;
    start = 0;
    clear() {
      this.queue = [];
      this.current = void 0;
    }
    update(d, enabled2) {
      const incoming = d.encounters?.filter((e) => e.id > this.seen) ?? [];
      if (incoming.length) this.seen = incoming.at(-1).id;
      if (d.round !== this.round) {
        this.clear();
        this.round = d.round;
      }
      if (!enabled2 || d.question || d.timer || ["lost", "spent", "pause", "stuck", "compact"].includes(d.act)) {
        this.clear();
        return;
      }
      const valid = (e) => final(e) || !d.nap && (e.guest === void 0 || d.guests?.some((v) => v.id === e.guest));
      if (this.current && !valid(this.current)) this.current = void 0;
      this.queue = this.queue.filter(valid);
      for (const event of incoming) {
        if (!valid(event)) continue;
        if (final(event)) {
          if (this.current && !final(this.current)) this.current = void 0;
          this.queue = this.queue.filter(final);
        } else if (event.kind === "peek") {
          if (this.current && final(this.current) || this.queue.some(final)) continue;
          this.queue = [];
          if (this.current?.kind === "dispatch") this.current = void 0;
        } else if (this.queue.length || this.current) continue;
        this.queue = [...this.queue.slice(-2), event];
      }
    }
    frame(step3, still, busy) {
      if (this.current && step3 - this.start >= duration[this.current.kind] * 30) this.current = void 0;
      if (busy) {
        if (this.current && !final(this.current)) this.current = void 0;
        return;
      }
      if (!this.current) {
        this.current = this.queue.shift();
        this.start = step3;
      }
      const e = this.current;
      if (e) return { ...e, time: still ? sample[e.kind] : (step3 - this.start) / 30 };
    }
  };

  // src/reactions.ts
  var FPS = 30;
  var LENGTH = 4 * FPS;
  var Reactions = class {
    seen = 0;
    turn;
    pressing = false;
    current;
    since = 0;
    queue = [];
    clear() {
      this.current = void 0;
      this.queue = [];
    }
    update(state, step3) {
      const events = state.reactions?.filter((e) => e.id > this.seen) ?? [];
      if (events.length) this.seen = events.at(-1).id;
      if (state.computer !== this.turn) {
        this.clear();
        this.pressing = false;
        this.turn = state.computer;
      }
      const compact = state.act === "compact";
      const wasPressing = this.pressing;
      this.pressing = compact;
      if (["idle", "done", "pause", "lost", "spent", "sleep", "stuck"].includes(state.act) || state.question) {
        this.clear();
        return;
      }
      if (compact && state.isCompacted || events.some((e) => e.kind === "summary")) {
        if (!wasPressing || this.current?.kind === "fold" || events.some((e) => e.kind === "summary")) {
          const phase = this.current?.kind === "fold" ? (step3 - this.since) % (5 * FPS) : 0;
          this.since = step3 - (phase < 4 * FPS ? Math.min(phase, 66) : 0);
          this.current = { kind: "summary", mini: false };
          this.queue = [];
        }
        return;
      }
      if (compact) {
        if (this.current?.kind !== "fold") {
          this.current = { kind: "fold", mini: false };
          this.since = step3;
          this.queue = [];
        }
        return;
      }
      if (this.current?.kind === "fold") this.clear();
      for (const event of events) {
        if (!this.current) {
          this.current = event;
          this.since = step3;
        } else {
          this.queue = [...this.queue.slice(-1), event];
        }
      }
    }
    frame(step3, still) {
      if (!this.current) return;
      if (this.current.kind !== "fold" && step3 - this.since >= LENGTH) {
        this.current = this.queue.shift();
        this.since = step3;
        if (!this.current) return;
      }
      const { kind, mini: mini2 } = this.current;
      const pose = { fold: 1.03, summary: 2.95, oops: 1.05, shield: 1.68, fixed: 1.8 };
      return { kind, mini: mini2, time: still ? pose[kind] : (step3 - this.since) / FPS };
    }
  };

  // src/gestures.ts
  function scene(name, duration3, pose, when) {
    return { name, duration: duration3, pose, when };
  }
  var desk = {
    bell: scene("\u7B49\u4F60\u62CD\u677F", 2.2, 0.75, "\u53D1\u6765\u9009\u62E9\u9898\u6216\u9700\u8981\u4F60\u8865\u5145\u4FE1\u606F"),
    book: scene("\u7FFB\u4E66\u901F\u8BFB", 2.6, 1.15, "\u8BFB\u53D6\u6587\u4EF6"),
    lens: scene("\u5927\u4FA6\u63A2", 2.85, 1.56, "\u5728\u672C\u5730\u641C\u7D22\u5185\u5BB9"),
    drawer: scene("\u6587\u4EF6\u67DC", 2.45, 1.2, "\u5217\u51FA\u76EE\u5F55"),
    photo: scene("\u9274\u8D4F\u5BB6", 3.2, 2.34, "\u67E5\u770B\u56FE\u7247"),
    globe: scene("\u62E8\u52A8\u5730\u7403", 3.2, 1.4, "\u641C\u7D22\u6216\u6D4F\u89C8\u7F51\u9875"),
    cursor: scene("\u9F20\u6807\u62D4\u6CB3", 3.4, 1.78, "\u4F7F\u7528\u684C\u9762\u6216\u6D4F\u89C8\u5668\u64CD\u4F5C\u5DE5\u5177"),
    tailor: scene("\u4EE3\u7801\u88C1\u7F1D", 3, 1.57, "\u7F16\u8F91\u6587\u4EF6\u6216\u5E94\u7528\u8865\u4E01"),
    note: scene("\u8FDB\u5EA6\u4FBF\u7B7E", 1.9, 1.05, "\u4E2D\u9014\u6C47\u62A5\u8FDB\u5C55"),
    bind: scene("\u88C5\u8BA2\u62A5\u544A", 2.15, 1.48, "\u6700\u7EC8\u7B54\u590D"),
    mcp: scene("MCP \u63A5\u7EBF\u5458", 2.1, 1.25, "\u8C03\u7528\u6CA1\u6709\u4E13\u5C5E\u52A8\u4F5C\u7684 MCP \u5DE5\u5177"),
    toaster: scene("\u7EC8\u7AEF\u70E4\u9762\u5305\u673A", 2.45, 1.13, "\u540E\u53F0\u547D\u4EE4\u5F00\u59CB\u6216\u6574\u6279\u6210\u529F"),
    repair: scene("\u7F51\u7EDC\u7EF4\u4FEE\u5DE5", 2.65, 1.45, "\u56DE\u590D\u6D41\u51FA\u9519\u540E\u5C1D\u8BD5\u6062\u590D"),
    stack: scene("\u4E0A\u4E0B\u6587\u7EB8\u5806", 3.6, 2.14, "\u4F30\u7B97\u4E0A\u4E0B\u6587\u5360\u7528\u8FBE\u5230 50%\u300175% \u6216 90%"),
    deal: scene("\u5206\u53D1\u4EFB\u52A1", 2.6, 1.36, "\u77ED\u65F6\u95F4\u5185\u591A\u53EA\u52A9\u624B\u52A0\u5165"),
    handin: scene("\u4EA4\u4F5C\u4E1A", 2.45, 1.23, "\u52A9\u624B\u660E\u786E\u5B8C\u6210"),
    nest: scene("\u5957\u5A03\u529E\u516C", 2.75, 1.66, "\u52A9\u624B\u4E5F\u6709\u4E86\u52A9\u624B"),
    inbox: scene("\u6536\u4EF6\u7BB1\u7206\u6EE1", 2.55, 1.52, "\u77ED\u65F6\u95F4\u5185\u6536\u5230\u591A\u5C01\u4EE3\u7406\u6765\u4FE1"),
    watch: scene("\u7B49\u5C0F\u52A9\u624B", 2.65, 1.15, "\u660E\u786E\u8C03\u7528\u7B49\u5F85\u5B50\u4EE3\u7406\u7684\u5DE5\u5177"),
    fire: scene("\u6551\u706B\u961F\u957F", 2.75, 1.29, "\u52A9\u624B\u6267\u884C\u5931\u8D25"),
    run: scene("\u83AB\u6BD4\u4E4C\u65AF\u8DD1\u6B65\u673A", 4.4, 2.1, "Persistent \u957F\u65F6\u95F4\u601D\u8003\u4E14\u5F00\u542F\u5149\u73AF"),
    pillow: scene("\u4EE5\u73AF\u4E3A\u6795", 3.5, 1.86, "Persistent \u5B9A\u65F6\u4F11\u7720\u4E14\u5F00\u542F\u5149\u73AF"),
    sand: scene("\u65F6\u95F4\u8FC7\u5F97\u597D\u6162", 3.6, 1.8, "Persistent \u5B9A\u65F6\u7B49\u5F85\u81F3\u5C11\u4E00\u5206\u949F"),
    alarm: scene("\u8D77\u5E8A\u56F0\u96BE\u6237", 2.45, 1.2, "\u5B9A\u65F6\u4F11\u7720\u5230\u70B9\u6216\u6536\u5230\u8BA1\u65F6\u7ED3\u679C"),
    fan: scene("\u6C38\u52A8\u673A\u8FC7\u70ED", 3.35, 1.73, "Persistent \u6301\u7EED\u5DE5\u4F5C\u65F6\u7684\u8DA3\u5473\u52A8\u4F5C"),
    candy: scene("\u6458\u7EA2\u70B9", 0.8, 0.47, "\u6536\u5230\u540C\u4E00\u8F6E\u56DE\u590D\u7684\u5DF2\u8BFB\u56DE\u6267")
  };
  var gestures = {
    ...desk,
    blueprint: scene("\u7ED8\u5236\u84DD\u56FE", 7.2, 2.62, "\u5728\u539F\u751F\u8BA1\u5212\u6A21\u5F0F\u4E2D\u6784\u601D"),
    scroll: scene("\u9012\u4EA4\u84DD\u56FE", 2.6, 2.08, "\u6B63\u5F0F\u63D0\u4EA4\u672C\u8F6E\u65B9\u6848")
  };
  var actions = Object.keys(desk);
  var gestureChoices = {
    id: "desk",
    title: "Clawd \u7684\u684C\u8FB9\u52A8\u4F5C",
    when: "",
    mayBeNone: true,
    turns: actions.map((id) => {
      const variant = id === "note" ? gestures.blueprint : id === "bind" ? gestures.scroll : void 0;
      return { id, name: gestures[id].name + (variant ? " / " + variant.name : "") };
    })
  };
  var enabled = (choices, id) => {
    const key3 = id === "blueprint" ? "note" : id === "scroll" ? "bind" : id;
    return choices["desk/" + key3] ?? choices["desk/*"] ?? true;
  };
  var FPS2 = 30;
  var clipFrames = (id) => Math.ceil(gestures[id].duration * FPS2);
  var Gestures = class {
    last;
    current;
    next;
    quiet = 0;
    turn = 0;
    added = [];
    letters = [];
    seenMail = 0;
    sleeping = 0;
    lastFan = 0;
    lastRun = 0;
    pile = false;
    waitStart = 0;
    cable;
    drawn = 0;
    penDown;
    seenDelivery = -1;
    delivery;
    binding(step3, choices) {
      const clip = this.current;
      return !!clip && (clip.kind === "bind" || clip.kind === "scroll") && step3 - clip.start < clipFrames(clip.kind) && enabled(choices, clip.kind);
    }
    liftPen(step3) {
      if (this.penDown === void 0) return;
      this.drawn += Math.max(0, step3 - this.penDown);
      this.penDown = void 0;
    }
    clear() {
      this.current = this.next = void 0;
      this.cable = void 0;
      this.penDown = void 0;
      if (this.delivery === "pending") this.delivery = void 0;
      this.added = [];
      this.letters = [];
      this.pile = false;
    }
    read(step3) {
      this.clear();
      this.current = { kind: "candy", start: step3 };
    }
    update(d, step3, choices, followWork = false) {
      let prev = this.last;
      this.last = d;
      if (!prev || prev.computer !== d.computer || prev.round !== d.round) {
        this.clear();
        this.drawn = 0;
        this.delivery = void 0;
        this.turn = this.quiet = this.lastFan = this.lastRun = step3;
        this.seenMail = 0;
        prev = void 0;
      }
      const play = (kind, extra = {}, force = false) => {
        if (!enabled(choices, kind)) return;
        const clip = { kind, start: step3, ...extra };
        if (force || !this.current || step3 - this.current.start >= clipFrames(this.current.kind)) {
          this.current = clip;
          this.next = void 0;
        } else if (this.current.kind !== kind) this.next = clip;
      };
      if (d.act !== prev?.act || d.mcp?.id !== prev?.mcp?.id) this.quiet = step3;
      if (d.act === "sleep" && (prev?.act !== "sleep" || prev.timer?.from !== d.timer?.from)) this.sleeping = step3;
      if (d.waiting && !prev?.waiting) this.waitStart = step3;
      const thinking = d.act === "think" || d.act === "ponder";
      const free = !d.question && !d.waiting && d.shell !== "running" && d.mcp?.state !== "running";
      const canOffer = free && (d.act === "done" || d.act === "reply" || thinking || d.act === "team" && d.helpers.length > 0);
      if (d.planDelivered !== void 0 && d.planDelivered > this.seenDelivery) {
        this.seenDelivery = d.planDelivered;
        if (!this.delivery && d.plan !== false && (canOffer || d.plan && d.round !== void 0))
          this.delivery = "pending";
      }
      if (this.delivery === "pending" && canOffer) {
        this.delivery = "shown";
        const draftAt = this.penDown === void 0 ? void 0 : this.drawn / FPS2 % gestures.blueprint.duration;
        this.clear();
        play("scroll", { draftAt });
        return;
      }
      if (!thinking || !free || !d.plan) this.liftPen(step3);
      if (this.current?.kind === "scroll") {
        if (canOffer && step3 - this.current.start < clipFrames("scroll")) return;
        this.clear();
      }
      if ((followWork || d.plan) && prev) {
        const stale = (clip) => !!clip && (clip.kind === prev.focus && d.focus !== prev.focus || clip.kind === "bell" && !d.question || clip.kind === "toaster" && !clip.phase && d.shell !== "running");
        if (stale(this.current)) this.current = void 0;
        if (stale(this.next)) this.next = void 0;
      }
      if (d.act === "compact") {
        if (!d.isCompacted && prev?.act === "compact" && this.current?.phase === "fall") return;
        this.clear();
        if (!d.isCompacted && prev?.stack && prev.act !== "compact") play("stack", { count: prev.stack, phase: "fall" });
        return;
      }
      if (d.act === "done") {
        if (prev?.act !== "done" && this.current?.kind !== "bind") {
          this.clear();
          if (d.focus === "bind" && !this.delivery) play("bind");
        }
        return;
      }
      if (["pause", "lost", "idle", "spent", "sleep"].includes(d.act)) {
        if (this.current?.kind !== "candy" || d.act !== "idle") this.clear();
        return;
      }
      if (d.question && !prev?.question) {
        this.clear();
        play("bell");
        return;
      }
      if (d.act === "stuck") {
        this.cable = void 0;
        if (prev?.act !== "stuck") play("repair", {}, true);
        return;
      }
      if (this.current?.phase === "fall") this.clear();
      const link = d.mcp;
      if (!link || d.question || !enabled(choices, "mcp")) this.cable = void 0;
      else if (link.state === "running") {
        if (!this.cable || this.cable.resultAt !== void 0) this.cable = { start: step3 };
      } else if (link.id !== prev?.mcp?.id) {
        const contact2 = Math.ceil(0.85 * FPS2);
        const start = this.cable && prev?.mcp?.state === "running" ? this.cable.start : step3 - contact2;
        if (prev?.mcp?.state !== link.state || this.cable?.resultAt === void 0 || step3 - this.cable.resultAt > 1.6 * FPS2)
          this.cable = { start, resultAt: Math.max(step3, start + contact2) };
      }
      if (this.cable && link?.id !== prev?.mcp?.id && this.current && ["fan", "run", "stack", "note"].includes(this.current.kind)) {
        this.current = this.next = void 0;
      }
      if (prev?.act === "sleep" && d.persistent && (d.wake !== prev.wake || prev.timer && Date.now() >= prev.timer.until)) play("alarm", {}, true);
      if (prev && d.recovered && d.recovered !== prev.recovered) play("repair", { phase: "fixed" }, true);
      if (d.shell === "running" && prev?.shell !== "running") play("toaster");
      if (prev?.shell === "running" && d.shell === "completed") play("toaster", { phase: "ready" }, true);
      if (d.shell === "failed" || d.shell === "stopped") {
        if (this.current?.kind === "toaster") this.clear();
        else if (this.next?.kind === "toaster") this.next = void 0;
      }
      if (prev) {
        if (d.cut?.some((c) => c.how === "failed" && prev.helpers.includes(c.id))) play("fire", {}, true);
        else if (d.finished?.some((id) => prev.helpers.includes(id))) play("handin");
        if (d.tiny?.some((c) => !prev.tiny?.some((p2) => p2.id === c.id))) play("nest");
      }
      this.added = this.added.filter((s) => step3 - s < 2 * FPS2);
      this.letters = this.letters.filter((s) => step3 - s < 2 * FPS2);
      for (const id of d.helpers) if (!prev?.helpers.includes(id)) this.added.push(step3);
      if (this.added.length >= 2 && d.helpers.length >= 2) {
        play("deal", { count: Math.min(5, this.added.length) });
        this.added = [];
      }
      for (const m of d.mail ?? []) {
        if (m.id > this.seenMail && m.way === "in") this.letters.push(step3);
        this.seenMail = Math.max(m.id, this.seenMail);
      }
      if (this.letters.length >= 2) {
        play("inbox", { count: Math.min(4, this.letters.length) }, true);
        this.letters = [];
      }
      if (d.stack !== prev?.stack) this.pile = !!d.stack;
      if (d.focus && d.focus !== prev?.focus && !d.question && !(this.delivery && d.focus === "bind"))
        play(d.focus, {}, d.focus === "bind");
    }
    frame(step3, still, choices, halo, now = Date.now()) {
      const d = this.last;
      if (!d) return;
      this.liftPen(step3);
      let clip = this.current;
      const thinking = d.act === "think" || d.act === "ponder";
      const drafting = thinking && d.plan && !this.delivery && enabled(choices, "blueprint");
      const interrupt = clip && (!halo && clip.kind === "run" || drafting && ["run", "fan", "stack"].includes(clip.kind) && clip.phase !== "fall");
      if (clip && (interrupt || step3 - clip.start >= clipFrames(clip.kind) || !enabled(choices, clip.kind))) {
        clip = this.current = this.next && step3 - this.next.start < 4 * FPS2 && enabled(choices, this.next.kind) ? { ...this.next, start: step3 } : void 0;
        this.next = void 0;
      }
      const pose = (kind, age, extra = {}) => {
        if (!enabled(choices, kind)) return;
        return { kind, time: still ? gestures[kind].pose : age / FPS2 % gestures[kind].duration, ...extra };
      };
      if (clip) {
        if (clip.phase === "fall" && step3 - clip.start >= 15) return;
        const { kind, start, ...extra } = clip;
        return pose(kind, step3 - start, extra);
      }
      if (d.act === "sleep" && d.timer && d.persistent) {
        const ms = d.timer.until - d.timer.from;
        const progress = still ? 0.5 : Math.max(0, Math.min(1, (now - d.timer.from) / ms));
        const age = step3 - this.sleeping;
        if (ms >= 6e4 && enabled(choices, "sand") && (age > 90 || !halo || !enabled(choices, "pillow")))
          return pose("sand", age, { progress });
        if (halo && enabled(choices, "pillow")) return pose("pillow", age, still ? {} : { time: age / FPS2 });
        return;
      }
      if (this.cable && d.mcp && !d.question && enabled(choices, "mcp")) {
        const { start, resultAt } = this.cable;
        const arrived = resultAt !== void 0 && (step3 >= resultAt || still);
        if (arrived && step3 - resultAt >= clipFrames("mcp")) this.cable = void 0;
        else return {
          kind: "mcp",
          link: arrived ? d.mcp.state : "running",
          count: d.mcp.count,
          time: still ? d.mcp.state === "failed" ? 0.6 : gestures.mcp.pose : (step3 - (arrived ? resultAt : start)) / FPS2
        };
      }
      if (d.question || !["think", "ponder", "command", "team"].includes(d.act)) return;
      if (d.waiting) return pose("watch", step3 - this.waitStart);
      if (d.shell === "running") return;
      if (drafting && d.mcp?.state !== "running") {
        if (!still) this.penDown = step3;
        return pose("blueprint", this.drawn);
      }
      if (!still && d.persistent) {
        if (halo && thinking && step3 - this.quiet >= 12 * FPS2 && step3 - this.lastRun >= 12 * FPS2 && enabled(choices, "run")) {
          this.lastRun = step3 + 40 * FPS2;
          this.current = { kind: "run", start: step3 };
          return pose("run", 0);
        }
        if (step3 - this.turn >= 45 * FPS2 && step3 - this.lastFan >= 45 * FPS2 && enabled(choices, "fan")) {
          this.lastFan = step3 + 35 * FPS2;
          this.current = { kind: "fan", start: step3 };
          return pose("fan", 0);
        }
      }
      if (d.stack && this.pile && enabled(choices, "stack")) {
        this.pile = false;
        this.current = { kind: "stack", count: d.stack, start: step3 };
        return pose("stack", 0, { count: d.stack });
      }
    }
  };

  // src/cloud.ts
  var cloud_exports = {};
  __export(cloud_exports, {
    ARRIVE: () => ARRIVE,
    CHEER: () => CHEER,
    COMPUTER: () => COMPUTER,
    CREWS: () => CREWS,
    FRAMES_PER_TICK: () => FRAMES_PER_TICK,
    IDLE: () => IDLE,
    LETTER: () => LETTER,
    MESSAGE: () => MESSAGE,
    NOBODY: () => NOBODY,
    SILLY: () => SILLY,
    SPENT: () => SPENT,
    WARDROBE: () => WARDROBE,
    begin: () => begin,
    betweenOf: () => betweenOf,
    chosenFrom: () => chosenFrom,
    deliver: () => deliver,
    dropOf: () => dropOf,
    everyoneFrom: () => everyoneFrom,
    favouritesFrom: () => favouritesFrom,
    frame: () => frame,
    greet: () => greet,
    hear: () => hear,
    idleOf: () => idleOf,
    isSameEveryone: () => isSameEveryone,
    isTicked: () => isTicked,
    move: () => move,
    nextArrival: () => nextArrival,
    paint: () => paint,
    pick: () => pick2,
    pickPlace: () => pickPlace,
    press: () => press,
    step: () => step,
    stepped: () => stepped,
    stillOf: () => stillOf,
    stillTimeOf: () => stillTimeOf,
    tick: () => tick2,
    tickedOf: () => tickedOf,
    timeOf: () => timeOf,
    timetableFrom: () => timetableFrom,
    toggle: () => tick,
    typing: () => typing,
    wearsAt: () => wearsAt
  });

  // src/art/pixels.ts
  var PER_COLUMN = 16 / 3;
  var PER_ROW = 12;
  var WIDTH = 96;
  var HELPER_WIDTH = 38;
  var INSET = 2;
  var MOST_HELPERS = 5;
  var HEIGHT = 48;
  var CLAY = "#819fff";
  var TERMINAL_BADGE = "#4155ff";
  var HAND = "#4964f5";
  var INK = "#081a43";
  var PAPER = "#f6faff";
  var LINE = "#95abc9";
  var GREEN = "#169f91";
  var MINT = "#5de3c2";
  var GOLD = "#ffc453";
  var RED = "#ed5369";
  var BLUE = "#69ceff";
  var PALE = "#d2e4fa";
  var GRAY = "#6883aa";
  var LEFT = 12;
  var paint = {
    parts: [],
    origin: LEFT,
    drop: 0,
    isBlinking: false,
    into: 1,
    lean: 0,
    shrug: 0,
    raised: [0, 0],
    dip: 0,
    turned: 0,
    head: [0, 0],
    isCoarse: false,
    isCoarsest: false,
    wider: 0
  };
  var isBack = () => Math.abs(paint.turned) > 12;
  var clicked = {};
  var half = (n) => Math.round(n * 2) / 2;
  var lay = (x, y, width2, h, color) => {
    const left = x + half(paint.origin);
    const from = y + half(paint.drop);
    const top = Math.max(0, from);
    const height = Math.min(HEIGHT, from + h) - top;
    if (width2 > 0 && height > 0) paint.parts.push([left, top, width2, height, color]);
  };
  var fitted = (left, top, right, bottom) => {
    const { fit } = paint;
    if (fit === void 0) return { left, top, right, bottom };
    const [x, y] = fit;
    return { left: x + half(left / 2), top: y + half(top / 2), right: x + half(right / 2), bottom: y + half(bottom / 2) };
  };
  var put = (x, y, w, h, color) => {
    const { window: window2, fit } = paint;
    if (window2 === void 0 && fit === void 0) return lay(x, y, w, h, color);
    const { left, top, right, bottom } = fitted(x, y, x + w, y + h);
    if (window2 === void 0) return lay(left, top, right - left, bottom - top, color);
    const from = Math.max(left, window2.left);
    const high = Math.max(top, window2.top);
    lay(from, high, Math.min(right, window2.right) - from, Math.min(bottom, window2.bottom) - high, color);
  };
  var within = (x, y, x2, y2, draw3) => {
    const { window: outer } = paint;
    const { left, top, right, bottom } = fitted(x, y, x2, y2);
    paint.window = outer === void 0 ? { left, top, right, bottom } : { left: Math.max(left, outer.left), top: Math.max(top, outer.top), right: Math.min(right, outer.right), bottom: Math.min(bottom, outer.bottom) };
    if (paint.window.left < paint.window.right && paint.window.top < paint.window.bottom) draw3();
    paint.window = outer;
  };
  var r = (x, y, w, h, color) => put(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
  var drawnBy = (draw3) => {
    const { parts, origin, drop, window: window2, fit } = paint;
    Object.assign(paint, { parts: [], origin: 0, drop: 0, window: void 0, fit: void 0 });
    draw3();
    const drawn2 = paint.parts;
    Object.assign(paint, { parts, origin, drop, window: window2, fit });
    return drawn2;
  };
  var widened = (q3) => q3 < 8 ? q3 : q3 > 16 ? q3 + paint.wider : q3 + Math.round(paint.wider / 2);
  var cutFor = (x, draw3) => {
    if (paint.wider === 0) return draw3();
    drawnBy(draw3).forEach(([left, y, w, h, color]) => put(x + widened(left - x), y, widened(left + w - x) - widened(left - x), h, color));
  };
  var thin = () => paint.fit === void 0 ? 0.5 : 1;
  var edge = (x, y, w, h) => {
    if (paint.isCoarse) return;
    const by = thin();
    if (fitted(x, y, x, y).top + half(paint.drop) < HEIGHT) put(x - by, y - by, w + by * 2, h + by * 2, LINE);
  };
  var onMini = (x, y, draw3) => {
    const { fit, turned } = paint;
    Object.assign(paint, { fit: [x, y], turned: 0 });
    draw3();
    Object.assign(paint, { fit, turned });
  };
  var times = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i);
  };
  var ease = (t, from, to) => {
    const p2 = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return (1 - Math.cos(p2 * Math.PI)) / 2;
  };
  var pick = (list3, i) => list3[i % list3.length] ?? list3[0];
  var miniEyes = () => paint.isCoarse ? [3, 9] : [4, 11];
  var dressed = {};
  var SKY = "#acaeff";
  var GLEAM = "#d4d8ff";
  var BASE = "#343fca";
  var WHITE = "#ffffff";
  var promptMark = (x, y, scale = 1) => {
    for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]) {
      put(x + dx * scale, y + dy * scale, 2 * scale, scale, WHITE);
    }
    put(x + 5 * scale, y + 4 * scale, 4 * scale, scale, WHITE);
  };
  var cloud = (x, y, w, h, lean = 0, badge3 = true) => {
    const bottom = y + h;
    const flat = paint.isCoarse;
    const side = Math.round(lean / 2);
    const wide = w - 24;
    const frost = flat ? CLAY : GLEAM;
    const lilac3 = flat ? CLAY : SKY;
    const edge4 = flat ? CLAY : "#607ff9";
    if (!flat && !dressed.hat && h >= 14) {
      r(x + 6 + lean, y - 2, 6 + wide, 1, frost);
      r(x + 4 + lean, y - 1, 10 + wide, 2, lilac3);
      r(x + 5 + lean, y - 1, 3, 1, frost);
      r(x + 15 + wide, y - 1, 4, 1, frost);
      r(x + 14 + wide, y, 7, 2, lilac3);
    } else r(x + 4 + side, y, w - 8 - side, 1, frost);
    r(x + 3 + side, y + 1, w - 6 - side, 3, lilac3);
    r(x + 2, y + 3, w - 4, 1, lilac3);
    r(x + 4 + side, y + 3, w - 8 - side, 1, CLAY);
    r(x + 1, y + 4, w - 2, h - 6, CLAY);
    r(x, y + 6, w, h - 10, CLAY);
    r(x + 1, bottom - 4, w - 2, 2, edge4);
    r(x + 3, bottom - 3, w - 6, 2, edge4);
    r(x + 3, bottom - 2, w - 6, 2, flat ? CLAY : HAND);
    if (flat) return;
    r(x + 2, y + 3, 2, 1, frost);
    r(x + 1, y + 4, 2, 1, lilac3);
    r(x, y + 6, 1, Math.min(3, h - 8), lilac3);
    r(x + w - 1, y + 6, 1, h - 10, edge4);
    r(x + w - 2, bottom - 6, 1, 3, edge4);
    r(x + 2, bottom - 3, 3, 1, HAND);
    r(x + w - 5, bottom - 3, 3, 1, HAND);
    if (badge3 && h >= 13 && !isBack() && paint.lid === void 0 && !dressed.isCovered) {
      const at5 = x + 12 + paint.turned;
      const pin = h >= 20 ? bottom - 2 : bottom;
      within(x + 2, y, x + w - 2, bottom, () => {
        r(at5 - 5, pin - 6, 10, 6, "#3d52df");
        r(at5 - 6, pin - 5, 12, 4, "#3d52df");
        for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]) {
          put(at5 - 4 + dx, pin - 5.5 + dy, 1.5, 1, WHITE);
        }
        put(at5 + 0.5, pin - 2, 3.5, 1.5, WHITE);
      });
    }
  };
  var body = (x, y, h = 16, badge3 = true) => {
    const dip = Math.round(paint.dip);
    paint.head = [Math.round(x + paint.lean), Math.round(y + dip)];
    const high = Math.round(h - dip);
    cloud(...paint.head, 24, high, 0, badge3);
    dressed.body?.(...paint.head, high);
  };
  var stub = (x, y, isRight = false) => {
    const up = paint.shrug + paint.raised[isRight ? 1 : 0];
    const left = Math.round(x + paint.lean);
    const top = Math.round(y - up);
    r(left, top, 5, 4, CLAY);
    const { length } = paint.parts;
    if (!paint.isCoarse) {
      r(left, top + 3, 5, 1, HAND);
      r(left + (isRight ? 1 : 0), top, 4, 1, SKY);
      r(left + (isRight ? 5 : -1), top + 1, 1, 2, CLAY);
    }
    dressed.arm?.(left, top, isRight);
    dressed.sleeve = paint.parts.length - length;
  };
  var foot = (x, y, high) => {
    r(x, y, 4, high, HAND);
    if (high < 2 || paint.isCoarse) return;
    r(x - 1, y + high - 2, 6, 2, BASE);
    r(x - 1, y + high - 2, 6, 1, HAND);
  };
  var legs = (x, y) => [4, 16].forEach((q3) => foot(x + q3, y - 1, 5));
  var miniCloud = (x, y, h) => {
    r(x + 3, y, 6, 1, paint.isCoarse ? CLAY : SKY);
    r(x + 1, y + 1, 10, 1, CLAY);
    r(x, y + 2, 12, h - 3, CLAY);
    r(x + 1, y + h - 1, 10, 1, HAND);
    if (!paint.isCoarse && h >= 8) {
      r(x + 2, y + h - 2, 8, 1, HAND);
      promptMark(x + 4, y + h - 3.5, 0.5);
    }
  };
  var hand = (x, y) => r(x, y - paint.shrug, 4, 4, HAND);
  var keys = (x, y, n, gap3) => times(n, (i) => r(x + i * gap3, y, gap3 > 3 ? 2 : 1, 1, GRAY));
  var REACH = { open: [0, 2], shut: [1, 3], happy: [2, 4], peek: [1, 3], stir: [1, 3] };
  var inView = (left, y, look, gap3) => {
    const { view } = dressed;
    if (view === void 0) return [left, y, gap3];
    const [x, top] = paint.head;
    const [before, after] = REACH[look];
    const [from, to] = [x + widened(view[0]) + before, x + widened(view[1]) - after];
    const wide = Math.min(gap3, to - from);
    return [Math.max(from, Math.min(to - wide, left)), Math.max(top + (view[3] ?? 0), Math.min(y, top + view[2] - 4)), wide];
  };
  var eyes = (ahead, high, look, apart = 12) => {
    if (clicked.him?.(ahead, high, apart) === true) return;
    dressed.face?.(...inView(ahead, high, "open", apart));
    const [left, y, gap3] = inView(ahead, high, look === "open" && paint.isBlinking ? "shut" : look, apart);
    [left, left + gap3].forEach((x, i) => {
      if (look === "open" && !paint.isBlinking || look === "peek" && i === 1) {
        if (paint.isCoarse || dressed.face || paint.turned !== 0 || paint.wider !== 0) return r(x, y, 2, 4, INK);
        const eye = Math.min(paint.head[0] + 19, Math.max(
          paint.head[0] + 2,
          Math.round(x + (gap3 > 12 ? 1 - 2 * i : 0) - i)
        ));
        const top = Math.max(paint.head[1] + 3, Math.round(y));
        r(eye, top + 1, 3, 3, INK);
        put(eye + 0.5, top, 2, 5, INK);
        put(eye + 0.5, top + 0.5, 1, 1, WHITE);
        if (!dressed.view && !dressed.face && top <= paint.head[1] + 5) {
          put(eye + (i ? 1.5 : -1.5), top + 5, 3, 1, "#ffc0d8");
        }
        return;
      }
      if (look === "stir" && i === 1) return r(x, y + 2, 2, 2, INK);
      if (look !== "happy") return r(x - 1, y + 2, 4, 1, INK);
      const smile = dressed.face || paint.isCoarse ? x : Math.max(paint.head[0] + 4, Math.min(paint.head[0] + 18, x));
      r(smile - 2, y + 2, 2, 2, INK);
      r(smile - 1, y + 1, 4, 2, INK);
      r(smile + 2, y + 2, 2, 2, INK);
    });
  };

  // src/art/repertoire.ts
  var keyOf = (kind, turn) => `${kind.id}/${turn.id}`;
  var restOf = (kind) => `${kind.id}/*`;
  var comes = (turn) => turn.isExtra !== true;
  var isOnElse = (kind, turn, chosen) => chosen[restOf(kind)] ?? comes(turn);
  var isTicked = (kind, turn, chosen) => chosen[keyOf(kind, turn)] ?? isOnElse(kind, turn, chosen);
  var firstOf = (turns) => turns.find(comes) ?? turns[0];
  var tickedOf = (kind, chosen) => {
    const ticked = kind.turns.filter((turn) => isTicked(kind, turn, chosen));
    return ticked.length > 0 || kind.mayBeNone === true ? ticked : kind.turns.filter((turn) => turn === firstOf(kind.turns));
  };
  var asItCame = (kind, chosen) => Object.fromEntries(Object.entries(chosen).filter(([key3]) => !key3.startsWith(`${kind.id}/`)));
  var tick = (kind, turn, chosen) => {
    const isOn2 = !isTicked(kind, turn, chosen);
    if (!isOn2 && kind.mayBeNone !== true && tickedOf(kind, chosen).length === 1) return chosen;
    const { [keyOf(kind, turn)]: _, ...others } = chosen;
    const next2 = isOn2 === isOnElse(kind, turn, chosen) ? others : { ...others, [keyOf(kind, turn)]: isOn2 };
    return kind.turns.every((one) => isTicked(kind, one, next2) === comes(one)) ? asItCame(kind, next2) : next2;
  };
  var pick2 = (kind, chosen, last2, can = () => true, random = Math.random) => {
    const able = kind.turns.filter(can);
    const ticked = able.filter((turn) => isTicked(kind, turn, chosen));
    if (ticked.length === 0) return kind.mayBeNone === true ? void 0 : firstOf(able);
    const others = ticked.filter(({ id }) => id !== last2);
    const from = others.length > 0 ? others : ticked;
    if (from.length === 1) return from[0];
    const alike = (list3, share) => list3.filter((one) => (one.share ?? 1) === share).length;
    const chances = from.map(({ share = 1 }) => share * alike(ticked, share) / alike(from, share));
    let at5 = random() * chances.reduce((sum, chance) => sum + chance, 0);
    return from.find((_, i) => (at5 -= chances[i] ?? 0) < 0) ?? from[from.length - 1];
  };
  var pickPlace = (kind, ...rest) => {
    const turn = pick2(kind, ...rest);
    return turn && kind.turns.indexOf(turn);
  };
  var chosenFrom = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? Object.fromEntries(Object.entries(kept).filter((one) => typeof one[1] === "boolean").slice(0, 500)) : {};

  // src/art/costumes.ts
  var INKS = {
    r: RED,
    R: "#9c2430",
    a: "#f58a2c",
    A: "#d96a1c",
    o: GOLD,
    O: "#d9982b",
    Y: "#f9d74c",
    h: "#efd291",
    t: "#cfa468",
    T: "#8f5d3b",
    d: "#6b4430",
    g: GREEN,
    G: "#62b96c",
    m: MINT,
    q: "#2f9c9c",
    b: BLUE,
    u: "#3f70b8",
    n: "#3f4c6b",
    N: "#56658a",
    v: "#8763c4",
    V: "#6a48a3",
    c: "#ee8fb4",
    C: "#c9527f",
    k: "#4d5162",
    K: "#6d7286",
    i: INK,
    w: PAPER,
    W: PAPER,
    p: PALE,
    l: LINE,
    y: GRAY,
    L: "#c3dc35",
    e: "#e8505a",
    f: "#45b4e0",
    x: CLAY
  };
  var ink = (letter4) => INKS[letter4] ?? INK;
  var picture = (...rows2) => {
    const pieces = [];
    rows2.forEach((row2, y) => {
      for (const run2 of row2.matchAll(/([^.])\1*/g)) {
        const [{ length: w }, letter4 = "i"] = run2;
        const above = pieces.find((one) => one.x === run2.index && one.w === w && one.letter === letter4 && one.y + one.h === y);
        if (above === void 0) pieces.push({ x: run2.index, y, w, h: 1, letter: letter4 });
        else above.h += 1;
      }
    });
    return (left, top) => {
      const x = Math.round(left);
      const y = Math.round(top);
      pieces.forEach((one) => one.letter === "w" && edge(x + one.x, y + one.y, one.w, one.h));
      pieces.forEach((one) => put(x + one.x, y + one.y, one.w, one.h, ink(one.letter)));
    };
  };
  var small = (rows2) => {
    const draw3 = picture(...rows2);
    return (x, y) => draw3(x + Math.floor((10 - (rows2[0]?.length ?? 0)) / 2), y + Math.floor((7 - rows2.length) / 2));
  };
  var isRows = (back) => Array.isArray(back);
  var hat = (name, left, low, rows2, icon, { back, ...fit } = {}) => {
    const front = picture(...rows2);
    const behind3 = back === void 0 ? front : picture(...isRows(back) ? back : rows2.map((row2) => [...row2].map((letter4) => back[letter4] ?? letter4).join("")));
    return {
      name,
      icon: small(icon),
      ...fit,
      draw: (x, y, away) => within(
        x - 20,
        -100,
        x + 44,
        y + 1 + Math.round((low - 1) * Math.max(0, 1 - away * 3)),
        () => (isBack() ? behind3 : front)(x + left, y + low - rows2.length + Math.round(rows2.length * away))
      )
    };
  };
  var nightcapOn = (x, y) => {
    if (paint.isCoarse) {
      r(x + 2, y - 10, 12, 2, BLUE);
      r(x, y - 8, 18, 2, BLUE);
      r(x - 2, y - 6, 24, 4, BLUE);
      r(x - 4, y - 6, 4, 8, BLUE);
      r(x - 6, y + 2, 4, 4, PAPER);
      return r(x - 2, y - 2, 28, 6, PAPER);
    }
    r(x, y - 5, 22, 3, BLUE);
    r(x - 1, y - 8, 19, 3, BLUE);
    r(x + 1, y - 10, 12, 2, BLUE);
    r(x - 4, y - 6, 4, 7, BLUE);
    edge(x - 6, Math.round(y) + 1, 5, 5);
    r(x - 6, y + 1, 5, 5, PAPER);
    r(x - 1, y - 2, 26, 3, PAPER);
  };
  var NUMBERS = [
    ".ooo. ..oo. oooo. oooo. oo.oo ooooo .ooo. ooooo .ooo. .ooo.",
    "oo.oo .ooo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "oo.oo ..oo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "OO.OO ..OO. .OOO. .OOO. OOOOO OOOO. OOOO. ..OO. .OOO. .OOOO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO ..OO. OO.OO ...OO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO .OO.. OO.OO ...OO",
    ".OOO. .OOOO OOOOO OOOO. ...OO OOOO. .OOO. .OO.. .OOO. .OOO."
  ];
  var SMALL_NUMBERS = [
    ".OO. .OO. OOO. OOO. O..O OOOO .OO. OOOO .OO. .OO.",
    "O..O ..O. ...O ...O O..O O... O... ...O O..O O..O",
    "O..O ..O. .OO. .OO. OOOO OOO. OOO. ..O. .OO. .OOO",
    "O..O ..O. O... ...O ...O ...O O..O .O.. O..O ...O",
    ".OO. .OOO OOOO OOO. ...O OOO. .OO. .O.. .OO. .OO."
  ];
  var spell = (numbers2, text) => {
    const wide = (numbers2[0] ?? "").indexOf(" ");
    return numbers2.map((row2) => [...text].map((number) => row2.slice(Number(number) * (wide + 1)).slice(0, wide)).join("."));
  };
  var yearFor = (now) => now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
  var yearBand = (year) => [...[...spell(NUMBERS, String(year)), "..k.....k.....k.....k..", "..k.....k.....k.....k.."].map((row2) => `${row2}.`), "k".repeat(24)];
  var smallYearBand = (year) => [...spell(SMALL_NUMBERS, String(year).slice(-2)).map((row2) => `..${row2}...`), ".kkkkkkkkkkkk."];
  var YEAR = yearFor(/* @__PURE__ */ new Date());
  var COARSE_NUMBERS = [
    "ooo .o. oo. ooo o.o ooo o.. ooo ooo ooo",
    "o.o oo. ..o .oo o.o oo. ooo ..o ooo o.o",
    "o.o .o. .o. ..o ooo ..o o.o .o. o.o ooo",
    "ooo ooo ooo ooo ..o oo. ooo .o. ooo ..o"
  ];
  var COARSE_YEAR = picture(...spell(COARSE_NUMBERS, String(YEAR).slice(-2)).flatMap((row2) => Array(2).fill([...row2].map((dot3) => dot3.repeat(2)).join(""))));
  var coarseYear = (x, y) => {
    const top = 8 * Math.round((y - 4) / 8) - 8;
    r(x, top, 24, y - top, ink("k"));
    if (paint.isCoarsest) [4, 14].forEach((q3) => r(x + q3, top, 6, 4, GOLD));
    else COARSE_YEAR(x + 5, top);
  };
  var withCoarse = (one, coarse) => ({ ...one, draw: orCoarse(one.draw, coarse) });
  var orCoarse = (draw3, coarse) => (...at5) => (paint.isCoarse ? coarse : draw3)(...at5);
  var HATS = {
    chef: hat(
      "Chef\u2019s hat",
      4,
      1,
      [
        "....wwwwwwww....",
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        "..wwwwwwwwwwww..",
        "...wwlwwwwlww...",
        "...wwlwwwwlww...",
        "...pppppppppp...",
        "...pppppppppp..."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "..yyyyyy.."]
    ),
    hard: hat(
      "Hard hat",
      2,
      1,
      [
        ".......YYYYYY.......",
        "....YYYOYYYYOYYY....",
        "...YYYYOYYYYOYYYY...",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "OOOOOOOOOOOOOOOOOOOO",
        "OOOOOOOOOOOOOOOOOOOO"
      ],
      ["...YYYY...", ".YYOYYOYY.", ".YYOYYOYY.", "YYYOYYOYYY", "OOOOOOOOOO"]
    ),
    cowboy: hat(
      "Cowboy hat",
      1,
      1,
      [
        "......TTT....TTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "TT....hhhhhhhhhh....TT",
        "TTT...TTTTTTTTTT...TTT",
        ".TTTTTTTTTTTTTTTTTTTT.",
        "...TTTTTTTTTTTTTTTT..."
      ],
      ["...TTTT...", "...TTTT...", "...hhhh...", "T..TTTT..T", "TTTTTTTTTT", ".TTTTTTTT."]
    ),
    wizard: hat(
      "Wizard\u2019s hat",
      2,
      1,
      [
        "............vvvv....",
        "..........vvvv......",
        ".........vvvvv......",
        "........vvvvvvv.....",
        "........vvvvovv.....",
        ".......vvvvooovv....",
        ".......vvvvvovvv....",
        "......vvvvvvvvvvv...",
        "......ooooooooooo...",
        "vvvvvvvvvvvvvvvvvvvv",
        ".vvvvvvvvvvvvvvvvvv."
      ],
      ["......vv..", "....vvv...", "....vvvv..", "...vvovv..", "...vvvvvv.", "...oooooo.", "vvvvvvvvvv"]
    ),
    space: hat(
      "Space helmet",
      -3,
      10,
      [
        ".......wwwwwwwwwwwwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "..wwwwwwwwwwwwwwwwwwwwwwwwww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww..",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww.."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwyyyyyyww", "wyxxxxxxyw", "wyxxxxxxyw", "wwyyyyyyww"],
      {
        view: [2, 22, 9, 1],
        isSealed: true,
        back: [
          ".......wwwwwwwwwwwwwwww.......",
          ".....wwwwwwwwwwwwwwwwwwww.....",
          "....wwwwwwwwwwwwwwwwwwwwww....",
          "...wwwwwwwwwwwwwwwwwwwwwwww...",
          ...Array(4).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww.."),
          ...Array(4).fill("rrwwwwwwwwwwwwwwwwwwwwwwwwwwrr"),
          ...Array(3).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww..")
        ]
      }
    ),
    crown: hat(
      "Crown",
      5,
      1,
      ["oo....oo....oo", "oo...oooo...oo", "ooo.oooooo.ooo", "oooooooooooooo", "oorroobboorroo", "oorroobboorroo", "OOOOOOOOOOOOOO"],
      ["o...oo...o", "oo.oooo.oo", "oooooooooo", "orrobborro", "oooooooooo", "OOOOOOOOOO"]
    ),
    graduate: hat(
      "Graduation cap",
      1,
      1,
      [
        ".........KKKK.........",
        ".....KKKKKKKKKKKK.....",
        ".KKKKKKKKKooooooooooK.",
        ".....KKKKKKKKKKKK..o..",
        "......kkkkkkkkkk...o..",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo."
      ],
      ["....KK....", ".KKKKKKKK.", "KKKKooooKo", ".KKKKKKKKo", "..kkkkkk.o", "..kkkkkk.o"]
    ),
    headband: hat(
      "Headband",
      0,
      7,
      [
        "..............................",
        "rrrrrrrrrrrrrrrrrrrrrrrr......",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRR...",
        "........................RRRRR.",
        ".........................rrrRR",
        "..........................rrr.",
        "...........................rr."
      ],
      ["rrrrrrr...", "rrrrrrrRR.", ".......RRR", "........rr", ".........r"],
      { view: [0, 24, Infinity, 3] }
    ),
    antennae: hat(
      "Antennae",
      4,
      1,
      [
        "ooo..........ooo",
        "ooo..........ooo",
        "ooo..........ooo",
        "..k..........k..",
        "..kk........kk..",
        "...k........k...",
        "...kk......kk...",
        ".kkkkkkkkkkkkkk."
      ],
      ["oo......oo", "oo......oo", ".k......k.", ".kk....kk.", "..k....k..", "..kkkkkk.."]
    ),
    bow: hat(
      "Big bow",
      4,
      1,
      [
        "rrr..........rrr",
        "rrrrr......rrrrr",
        "rrrrrrRRRRrrrrrr",
        "rRRrrrRRRRrrrRRr",
        "rrrrrrRRRRrrrrrr",
        "rrrrr......rrrrr",
        "rrr..rr..rr..rrr",
        "....rrr..rrr...."
      ],
      ["rr......rr", "rrrr..rrrr", "rrrrRRrrrr", "rrrrRRrrrr", "rrrr..rrrr", "rr.r..r.rr"]
    ),
    top: hat(
      "Top hat",
      4,
      1,
      [
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...rrrrrrrrrr...",
        "...rrrrrrrrrr...",
        "kkkkkkkkkkkkkkkk",
        "kkkkkkkkkkkkkkkk"
      ],
      ["..kkkkkk..", "..kkkkkk..", "..kkkkkk..", "..rrrrrr..", "..kkkkkk..", "kkkkkkkkkk"]
    ),
    bowler: hat(
      "Bowler hat",
      3,
      1,
      [
        "......dddddd......",
        "....dddddddddd....",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...TTTTTTTTTTTT...",
        "dd.dddddddddddd.dd",
        ".dddddddddddddddd."
      ],
      ["...dddd...", "..dddddd..", ".dddddddd.", ".TTTTTTTT.", "dddddddddd"]
    ),
    straw: hat(
      "Straw hat",
      -1,
      1,
      [
        "........hhhhhhhhhh........",
        ".......hhhhhhhhhhhh.......",
        ".......hhhhhhhhhhhh.......",
        ".......rrrrrrrrrrrr.......",
        ".......rrrrrrrrrrrr.......",
        "hhhhhhhhhhhhhhhhhhhhhhhhhh",
        ".tttttttttttttttttttttttt."
      ],
      ["...hhhh...", "..hhhhhh..", "..rrrrrr..", "hhhhhhhhhh", ".tttttttt."]
    ),
    frog: hat(
      "Frog hood",
      -1,
      10,
      [
        "..GGGGGG..........GGGGGG..",
        ".GGwwwwGG........GGwwwwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGGGGGGGGGGGGGGGGGGGGGGG.",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        ...Array(9).fill("GG......................GG")
      ],
      ["GGGG..GGGG", "GWWG..GWWG", "GWiG..GiWG", "GGGGGGGGGG", "GGGGGGGGGG", "GG......GG"],
      {
        view: [1, 23, Infinity],
        back: ["..GGGGGG..........GGGGGG..", ...Array(3).fill(".GGGGGGGG........GGGGGGGG."), ".GGGGGGGGGGGGGGGGGGGGGGGG.", ...Array(11).fill("GGGGGGGGGGGGGGGGGGGGGGGGGG")]
      }
    ),
    duck: hat(
      "Rubber duck",
      6,
      1,
      [
        "...YYYY.......",
        "..YYYYYY......",
        "..YiYYYY......",
        "aaYYYYYY......",
        "aaYYYYYY....Y.",
        "...YYYYYYYYYY.",
        "..YYYYYYYYYYY.",
        "..YYYOOOYYYYY.",
        "..YYYYYYYYYY..",
        "...YYYYYYYY..."
      ],
      ["..YYY.....", ".YiYY.....", "aaYYY...Y.", "..YYYYYYY.", ".YYYOOYYY.", ".YYYYYYYY.", "..YYYYYY.."]
    ),
    beret: hat(
      "Beret",
      2,
      1,
      [
        "........RR..........",
        "....rrrrrrrrrr......",
        "..rrrrrrrrrrrrrr....",
        "rrrrrrrrrrrrrrrrrr..",
        "rrrrrrrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrrrrrr.",
        "....RRRRRRRRRRRRR..."
      ],
      ["....RR....", "..rrrrrr..", "rrrrrrrrr.", "rrrrrrrrrr", ".rrrrrrrrr", "..RRRRRR.."]
    ),
    pumpkin: hat(
      "Pumpkin",
      3,
      1,
      [
        ".........gg.......",
        "........gg........",
        "....aaaaaaaaaa....",
        "..aaaaaaaaaaaaaa..",
        ".aaakkaaaaaakkaaa.",
        ".aakkkkaaaakkkkaa.",
        ".aaaaaaaaaaaaaaaa.",
        ".aakakkakkakkakaa.",
        "..aakkkkkkkkkkaa..",
        "...aaaaaaaaaaaa..."
      ],
      [".....gg...", "..aaaaaa..", ".akkaakka.", "aaaaaaaaaa", "aakkkkkkaa", ".aaaaaaaa."],
      { back: { k: "a" } }
    ),
    antlers: hat(
      "Reindeer antlers",
      1,
      1,
      [
        ".TT...TT......TT...TT.",
        ".TT...TT......TT...TT.",
        ".TT..TTT......TTT..TT.",
        ".TTTTTT........TTTTTT.",
        "..TTTT..........TTTT..",
        "....TT..........TT....",
        "....TTT........TTT....",
        "...rrrrrrrrrrrrrrrr..."
      ],
      ["T..T..T..T", "TT.T..T.TT", ".TTT..TTT.", "..TT..TT..", "..T....T..", ".rrrrrrrr."]
    ),
    tree: hat(
      "Christmas tree",
      6,
      1,
      [
        ".....oo.....",
        "....oooo....",
        ".....gg.....",
        "....gggg....",
        "...grrggg...",
        "...grrggg...",
        "....gggg....",
        "..gggggoog..",
        "..rrgggoogg.",
        ".grrggggggg.",
        "gggggggggggg"
      ],
      ["....oo....", "....gg....", "...grgg...", "....gg....", "..ggggog..", "...gggg...", ".grgggggg."]
    ),
    beanie: hat(
      "Beanie",
      4,
      1,
      [
        ".......ww.......",
        "......wwww......",
        "......wwww......",
        "...mmmmmmmmmm...",
        "..mmmmmmmmmmmm..",
        ".mmmmmmmmmmmmmm.",
        ".mmmmmmmmmmmmmm.",
        "gggggggggggggggg",
        "gggggggggggggggg"
      ],
      ["....ww....", "....ww....", "..mmmmmm..", ".mmmmmmmm.", ".mmmmmmmm.", ".gggggggg."]
    ),
    cap: hat(
      "Cap",
      2,
      1,
      [
        "........uu..........",
        ".....uuuuuuuu.......",
        "...uuuuuuuuuuuu.....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuuuuuu....",
        "..uuuuuurrrrrrrrrrr.",
        ".........rrrrrrrrrrr"
      ],
      ["...uuuu...", ".uuuuuu...", "uuuuuuuu..", "uuuuuuuu..", "uuuurrrrrr"],
      { back: { W: "u" } }
    ),
    flower: hat(
      "Flower",
      13,
      1,
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG", ".GGG.GGG."],
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG"]
    ),
    sprout: hat(
      "Sprout",
      6,
      1,
      [".GGG....GGG.", "GGGGG..GGGGG", ".GGGGggGGGG.", "...GGggGG...", ".....gg.....", ".....gg.....", ".....gg....."],
      [".GG....GG.", "GGGG..GGGG", ".GGGggGGG.", "....gg....", "....gg....", "....gg...."]
    ),
    bulb: hat(
      "Bright idea",
      7,
      1,
      ["...YYYY...", ".YYYYYYYY.", ".YwYYYYYY.", "YYwYYYYYYY", "YYYOYYOYYY", ".YYYOOYYY.", "..YYOOYY..", "...yyyy...", "...llll...", "...yyyy..."],
      ["..YYYY..", ".YWYYYY.", ".YWYYYY.", ".YYOOYY.", "..YYYY..", "...yy...", "...kk..."]
    ),
    mushroom: hat(
      "Mushroom",
      -2,
      1,
      [
        "........rrrrrrrrrrrr........",
        ".....rrrrrwwwwrrrrrrrrr.....",
        "...rrrrrrwwwwwwrrrrwwrrrr...",
        "..rrwwrrrwwwwwwrrrwwwwrrrr..",
        ".rrwwwwrrrwwwwrrrrwwwwrrrrr.",
        ".rrwwwwrrrrrrrrrrrrwwrrwwrr.",
        "rrrrwwrrrrrrrrrrrrrrrrrwwrrr",
        "rrrrrrrrrrrrrrrrrrrrrrrrrrrr",
        ".hhhhhhhhhhhhhhhhhhhhhhhhhh."
      ],
      ["...rrrr...", ".rrWWrrrr.", "rrrWWrrWWr", "rWWrrrrWWr", "rrrrrrrrrr", ".hhhhhhhh."]
    ),
    pirate: hat(
      "Pirate hat",
      1,
      1,
      [
        ".......kkkkkkkk.......",
        "....kkkkkkkkkkkkkk....",
        "...kkkkkwwwwwwkkkkk...",
        "..kkkkkkwkwwkwkkkkkk..",
        ".kkkkkkkwwwwwwkkkkkkk.",
        "kkkkkkkkkwwwwkkkkkkkkk",
        "kkkkkkkkkkkkkkkkkkkkkk",
        "oooooooooooooooooooooo"
      ],
      ["...kkkk...", ".kkWWWWkk.", "kkkWiiWkkk", "kkkkWWkkkk", "kkkkkkkkkk", "oooooooooo"],
      { back: { w: "k" } }
    ),
    viking: hat(
      "Viking helmet",
      -1,
      1,
      [
        "ww......................ww",
        "ww........yyooyy........ww",
        "www.....yyyyooyyyy.....www",
        "wwww...yyyyyooyyyyy...wwww",
        ".wwwwwyyyyyyooyyyyyywwwww.",
        "..wwwwyyyyyyooyyyyyywwww..",
        "......yyyyyyooyyyyyy......",
        ".....oooooooooooooooo.....",
        ".....oooooooooooooooo....."
      ],
      ["w........w", "w..yooy..w", "wwyyooyyww", ".wyyooyyw.", "..yyooyy..", ".oooooooo."]
    ),
    party: hat(
      "Party hat",
      7,
      1,
      ["....bb....", "....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..cccccc..", ".oooooooo.", ".cccccccc.", "cccccccccc"],
      ["....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..oooooo..", ".cccccccc."]
    ),
    propeller: hat(
      "Propeller cap",
      4,
      1,
      [
        "rrrrrrr..rrrrrrr",
        "rrrrrrrkkrrrrrrr",
        ".......kk.......",
        "....bbooooGG....",
        "...bbbooooGGG...",
        "..bbbbooooGGGG..",
        "..bbbbooooGGGG..",
        ".rrrrrrrrrrrrrr."
      ],
      ["rrrr..rrrr", "....kk....", "...booG...", "..bbooGG..", ".bbbooGGG.", ".rrrrrrrr."]
    ),
    headphones: hat(
      "Headphones",
      -3,
      8,
      [
        "......kkkkkkkkkkkkkkkkkk......",
        "....kkkkkkkkkkkkkkkkkkkkkk....",
        "...kkk..................kkk...",
        "..kk......................kk..",
        "..kk......................kk..",
        "..kk......................kk..",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr"
      ],
      ["..kkkkkk..", ".kk....kk.", ".k......k.", "rr......rr", "rr......rr", "rr......rr"],
      { view: [1, 23, Infinity] }
    ),
    halo: hat(
      "Halo",
      4,
      -2,
      ["...oooooooooo...", ".ooo........ooo.", ".ooo........ooo.", "...oooooooooo..."],
      [".oooooooo.", "oo......oo", "oo......oo", ".oooooooo."]
    ),
    bunny: hat(
      "Bunny ears",
      3,
      1,
      [
        "..www.............",
        ".wwwww............",
        ".wcccw....wwwwww..",
        ".wcccw...wwwwwwww.",
        ".wcccw...wcccwwww.",
        ".wcccw...wcccw.ww.",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wwwww...wwwww...."
      ],
      [".www..www.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".www..www."],
      { back: { c: "w" } }
    ),
    cat: hat(
      "Cat ears",
      1,
      1,
      [
        "...k..............k...",
        "..kkk............kkk..",
        "..kck............kck..",
        ".kkckk..........kkckk.",
        ".kccck..........kccck.",
        "kkccckk........kkccckk",
        "kkkkkkkkkkkkkkkkkkkkkk"
      ],
      [".k......k.", "kkk....kkk", "kck....kck", "kck....kck", "kkkkkkkkkk"],
      { back: { c: "k" } }
    ),
    egg: hat(
      "Fried egg",
      1,
      3,
      [
        ".......oooooo.........",
        "......oowooooo........",
        "....wwoooooooowww.....",
        "..wwwwwwwwwwwwwwwwww..",
        "wwwwwwwwwwwwwwwwwwwwww",
        ".wwwwwwwwwwwwwwwwwwww.",
        ".www..wwww.....www....",
        ".......ww............."
      ],
      ["....oo....", "...oooo...", ".wwoooowww", "wwwwwwwwww", ".wwwwwwww.", "..ww..ww.."],
      { view: [0, 24, Infinity, 3] }
    ),
    books: hat(
      "Stack of books",
      3,
      1,
      [
        "....rrrrrrrrrrrr..",
        "....rwwwwwwwwwww..",
        "....rrrrrrrrrrrr..",
        ".uuuuuuuuuuuuuu...",
        ".wwwwwwwwwwwwwu...",
        ".uuuuuuuuuuuuuu...",
        "gggggggggggggggggg",
        "gwwwwwwwwwwwwwwwww",
        "gggggggggggggggggg"
      ],
      ["..rrrrrrr.", "..rwwwwww.", ".uuuuuuuu.", ".wwwwwwwu.", "gggggggggg", "gwwwwwwwww", "gggggggggg"]
    ),
    cone: hat(
      "Traffic cone",
      4,
      1,
      [
        ".......aa.......",
        "......aaaa......",
        "......aaaa......",
        "......wwww......",
        ".....wwwwww.....",
        ".....aaaaaa.....",
        "....aaaaaaaa....",
        "....wwwwwwww....",
        "...aaaaaaaaaa...",
        "..aaaaaaaaaaaa..",
        "AAAAAAAAAAAAAAAA"
      ],
      ["....aa....", "....ww....", "...wwww...", "...aaaa...", "..wwwwww..", "..aaaaaa..", ".AAAAAAAA."]
    ),
    umbrella: hat(
      "Umbrella hat",
      -2,
      1,
      [
        "..........rwwrrwwr..........",
        ".......rrrwwwrrwwwrrr.......",
        ".....rrrrwwwwrrwwwwrrrr.....",
        "...rrrrrwwwwrrrrwwwwrrrrr...",
        "..rrrrrrwwwwrrrrwwwwrrrrrr..",
        "..rr..rr.ww.rrrr.ww.rr..rr..",
        ".............KK.............",
        ".............KK.............",
        "..........KKKKKKKK.........."
      ],
      ["...rwwr...", ".rrwwwwrr.", "rrwwrrwwrr", "rrwwrrwwrr", "....KK....", "....KK...."]
    ),
    sailor: hat(
      "Sailor\u2019s cap",
      4,
      1,
      [
        ".......rr.......",
        "......rrrr......",
        ".wwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwww",
        ".nnnnnnnnnnnnnn.",
        ".nnnnnnnnnnnnnn."
      ],
      ["....rr....", "....rr....", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".nnnnnnnn."]
    ),
    headscarf: hat(
      "Headscarf",
      0,
      2,
      [
        "....rrrrrrrrrrrrrrrr.........",
        "..rrrrrrrrrrrrrrrrrrrr.......",
        ".rrrwwrrrrwwrrrrwwrrrrr..RRR.",
        ".rrrwwrrrrwwrrrrwwrrrrr.RRRR.",
        "rrrrrrrrrrrrrrrrrrrrrrrrRR...",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRRR.",
        ".........................RRRR"
      ],
      ["..rrrrr...", ".rrrrrrr..", "rrWrrWrrRR", "rrrrrrrrR.", "rrrrrrrrRR"]
    ),
    nurse: hat(
      "Nurse\u2019s cap",
      4,
      1,
      [
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwrrwwrrwwww.",
        ".wwwwrrrrrrwwww.",
        ".wwwwwrrrrwwwww.",
        ".wwwwwwrrwwwwww.",
        "..wwwwwwwwwwww.."
      ],
      [".wwwwwwww.", "wwwrwwrwww", "wwwrrrrwww", "wwwwrrwwww", ".wwwwwwww."],
      { back: { r: "w" } }
    ),
    mirror: hat(
      "Doctor\u2019s mirror",
      0,
      4,
      [
        "........pppppppp........",
        ".......pppppppppp.......",
        ".......pppyyyyppp.......",
        ".......pppyWWyppp.......",
        "kkkkkkkpppyWWypppkkkkkkk",
        "kkkkkkkpppyyyypppkkkkkkk",
        ".......pppppppppp......."
      ],
      ["...wwww...", "..wwwwww..", "..wwyyww..", "kkwwyywwkk", "..wwwwww..", "...wwww..."],
      { view: [0, 24, Infinity, 4], back: [...Array(4).fill(".".repeat(24)), ...Array(2).fill("k".repeat(24)), ".".repeat(24)] }
    ),
    jester: hat(
      "Jester\u2019s hat",
      -3,
      3,
      [
        "......vvvvvv....LLLLLL......",
        "....vvvvvvvvv..LLLLLLLLL....",
        "..vvvvvvvvvvv..LLLLLLLLLLL..",
        ".vvvv..vvvvvvvLLLLLLL..LLLL.",
        ".vvv...vvvvvvvLLLLLLL...LLL.",
        ".vvv...oooooooooooooo...LLL.",
        "oooo....................oooo",
        "oooo....................oooo"
      ].map((row2) => `.${row2}.`),
      ["..vvvLLL..", ".vvvvLLLL.", "vv.vvLL.LL", "v..vvLL..L", "o..oooo..o"],
      { view: [2, 22, Infinity] }
    ),
    elf: hat(
      "Elf\u2019s hat",
      4,
      1,
      [
        "...........oo...",
        "........GG.oo...",
        "......GGGGGG....",
        ".....GGGGGGG....",
        "....GGGGGGGG....",
        "...GGGGGGGGGG...",
        "..GGGGGGGGGGGG..",
        ".rrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrr."
      ],
      ["......oo", "...GG.oo", "..GGGG..", "..GGGGG.", ".GGGGGG.", "rrrrrrrr"]
    ),
    sheep: hat(
      "Sheep\u2019s wool",
      -3,
      4,
      [
        ".......wwwwww....wwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "kkkkwwwwwwwwwwwwwwwwwwwwwwkkkk",
        "kkkk.wwww..wwwwwwww..wwww.kkkk",
        ".kk........................kk."
      ],
      ["..ww..ww..", ".wwwwwwww.", ".wwwwwwww.", "kwwwwwwwwk", "k.xixxix.k", "..xixxix.."],
      { view: [0, 24, Infinity, 4] }
    ),
    cow: hat(
      "Cow\u2019s horns",
      -3,
      5,
      [
        "....hh..................hh....",
        "....hhh................hhh....",
        ".....hhh..............hhh.....",
        "......hhhhkkkkkkkkkkhhhh......",
        ".......kkkkkkkkkkkkkkkk.......",
        "kkkk....kkkkkkkkkkkkkk....kkkk",
        "kkkkk....................kkkkk",
        ".kkk......................kkk."
      ],
      ["h........h", "hh......hh", ".hhkkkkhh.", "k..kkkk..k", "kk.xxxx.kk"],
      { view: [2, 22, Infinity, 3] }
    ),
    pig: hat(
      "Pig\u2019s ears",
      0,
      2,
      [
        ".cccc..............cccc.",
        "cccccc............cccccc",
        "cCCCccc..........cccCCCc",
        "ccCCcccc........ccccCCcc",
        ".cCCccccccccccccccccCCc.",
        ".ccccc............ccccc."
      ],
      ["cc......cc", "ccc....ccc", "cCcccccCcc", ".cxxxxxxc."],
      { back: { C: "c" } }
    ),
    hen: hat(
      "Hen\u2019s comb",
      6,
      1,
      [
        ".....rr.....",
        ".rr.rrrr.rr.",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        ".rrrrrrrrrr."
      ],
      ["...rr...", "r.rrrr.r", "rrrrrrrr", "rrrrrrrr", ".rrrrrr."]
    ),
    shell: hat(
      "Eggshell",
      2,
      3,
      [
        "......wwwwwwww......",
        "....wwwwwwwwwwww....",
        "..wwwwwwwwwwwwwwww..",
        ".wwwwwwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "www..wwww..wwww..www",
        ".w....ww....ww....w."
      ],
      ["...wwww...", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", "w.ww..ww.w"],
      { view: [0, 24, Infinity, 4] }
    ),
    ball: hat(
      "Football",
      6,
      1,
      [
        "...wwwwww...",
        "..wwwkkwww..",
        ".wwwkkkkwww.",
        "wwwwkkkkwwww",
        "wkwwwkkwwwkw",
        "wkkwwwwwwkkw",
        "wkkwwwwwwkkw",
        ".wwwwkkwwww.",
        "..wwkkkkww..",
        "...wkkkkw..."
      ],
      ["..wwww..", ".wwkkww.", "wwwkkwww", "kwwwwwwk", ".wwkkww.", "..wkkw.."]
    ),
    clapper: hat(
      "Clapperboard",
      3,
      1,
      [
        "............WWkkWW",
        ".......kkWWkkWWk..",
        "..kWWkkWWkkWWk....",
        ".kkWWkkWWk........",
        ".WWkkWWkkWWkkWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWWWkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWkkkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk."
      ],
      ["......kWWk", "..kWWkkWW.", "kWWkkW....", "kkWWkkWWkk", "kkkkkkkkkk", "kWWWWkWWWk", "kkkkkkkkkk"]
    ),
    year: withCoarse(hat("New Year headband", 0, 1, yearBand(YEAR), smallYearBand(YEAR).map((row2) => row2.slice(2, 11)), { back: yearBand(YEAR).map((row2) => [...row2].reverse().join("")) }), coarseYear),
    clock: hat(
      "Alarm clock",
      6,
      1,
      [
        ".rr......rr.",
        "rr.oooooo.rr",
        "..oWWWkWWo..",
        ".oWWkWkWWWo.",
        ".oWWWkkWWWo.",
        ".oWWWWkWWWo.",
        ".oWWWWWWWWo.",
        "..oWWWWWWo..",
        "...oooooo...",
        "..o......o.."
      ],
      ["rr......rr", "r.oooooo.r", ".oWkWkWWo.", ".oWWkkWWo.", ".oWWWWWWo.", "..oooooo..", ".o......o."],
      { back: { W: "o", k: "o" } }
    ),
    nightcap: { name: "Nightcap", icon: small(["..bbbbb...", ".bbbbbbbb.", "bbbbbbbbb.", "bWWWWWWWWW", "WW........", "WW........"]), draw: nightcapOn },
    curlers: hat(
      "Hair curlers",
      1,
      1,
      [
        ".......cccccccc.......",
        ".......CcCcCcCc.......",
        ".......cccccccc.......",
        ".cccccc.cccccc.cccccc.",
        "cCcCcCc.CcCcCc.CcCcCcc",
        "cCcCcCc.CcCcCc.CcCcCcc",
        ".cccccc.cccccc.cccccc."
      ],
      ["..cccccc..", "..CcCcCc..", "..cccccc..", "cccc..cccc", "CcCc..CcCc", "cccc..cccc"]
    ),
    sleepMask: hat(
      "Sleep mask",
      0,
      3,
      [
        "...vvvvvvv....vvvvvvv...",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "VVvvWvvvWvvvvvvWvvvWvvVV",
        "VVvvvWWWvvvvvvvvWWWvvvVV",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "...vvvvvvv....vvvvvvv..."
      ],
      [".vvv..vvv.", "vvvvvvvvvv", "vWvWvvWvWv", "vvWvvvvWvv", ".vvv..vvv."],
      { view: [0, 24, Infinity, 4] }
    )
  };
  var COLLAR = 10;
  var clothes = (name, icon, letter4, front, arm) => ({
    name,
    icon: small(icon),
    ...arm && { arm },
    body: (x, y, h) => within(x, y + COLLAR, x + 24, y + h, () => {
      if (letter4 === "w") r(x, y + COLLAR, 24, 20, LINE);
      if (letter4 === "w") put(x + thin(), y + COLLAR, 24 - 2 * thin(), h - COLLAR - thin(), PAPER);
      else if (letter4 !== "") r(x, y + COLLAR, 24, 20, ink(letter4));
      front(x + paint.turned, y + COLLAR, y + h);
    })
  });
  var allRound = (at5, spots, draw3) => [-24, 0, 24].forEach((by) => spots.forEach(([x, down], i) => draw3(at5 + by + x, down, i)));
  var sleeve = (letter4, cuff = letter4) => (x, y, isRight) => {
    const from = isRight ? x : x + 2;
    if (letter4 === "w") r(from, y, 3, 4, LINE);
    put(from, letter4 === "w" ? y + thin() : y, 3, letter4 === "w" ? 4 - 2 * thin() : 4, ink(letter4));
    if (cuff !== letter4) r(x + 2, y, 1, 4, ink(cuff));
  };
  var vee = (at5, top, wide, rows2, letter4, lapel = "") => times(rows2, (i) => {
    const [x, w] = [at5 + 12 - wide / 2 + i, wide - i * 2];
    if (lapel !== "") r(x - 2, top + i, w + 4, 1, ink(lapel));
    if (w > 0) r(x, top + i, w, 1, ink(letter4));
  });
  var flare = (x, y, h, color, trim = color) => within(
    x - 3,
    y + COLLAR + 2,
    x + 27,
    y + h + 2,
    () => times(3, (i) => {
      ;
      [x - 1 - i, x + 22 + i].forEach((left) => {
        r(left, y + 12 + i * 2, 3, 20, color);
        r(left, y + h + 1, 3, 1, trim);
      });
    })
  );
  var BOW = picture("rrr..rrr", "rrrRRrrr", "rrr..rrr");
  var STRINGS = picture("WW.WW", ".WWW.", "WW.WW");
  var TEN = picture("W.WWW", "W.W.W", "W.W.W", "W.WWW");
  var STAR = picture("..o..", "ooooo", ".ooo.", ".o.o.");
  var MOON = picture(".YY", "YY.", "YY.", ".YY");
  var EARS = picture(".TTTT..............TTTT.", "TThhTT............TThhTT", "TThhTT............TThhTT", "TTTTTT............TTTTTT");
  var SPIKES = picture("..o......oo......o..", ".ooo....oooo....ooo.", "ooooo..oooooo..ooooo");
  var around = (x, y, h, out, draw3) => within(x - out, y + COLLAR, x + 24 + out, y + h + 1, () => draw3(y + h));
  var GHOST = picture(".......wwwwwwwwwwwwww.......", "....wwwwwwwwwwwwwwwwwwww....", "..wwwwwwwwwwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwwwwwwwwwww.", ...Array(6).fill(".wwwwwwwwwwwwwwwwwwwwwwwwww."));
  var HOOD = [3, 21, 9, 3];
  var hooded = (x, y, h, letter4, belly) => {
    r(x + 3, y - 1, 18, 1, ink(letter4));
    r(x, y, 24, isBack() ? h : 3, ink(letter4));
    const aside = paint.fit === void 0 ? 0 : 1;
    r(x, y + 3, 3 + aside, h - 3, ink(letter4));
    r(x + 21 + aside, y + 3, 3 - aside, h - 3, ink(letter4));
    r(x, y + COLLAR - 1, 24, h - COLLAR + 1, ink(letter4));
    within(x, y, x + 24, y + h, () => {
      r(x + 6 + paint.turned, y + COLLAR + 1, 12, 20, ink(belly));
      r(x + 4 + paint.turned, y + COLLAR + 2, 16, 20, ink(belly));
    });
  };
  var CLOTHES = {
    chef: clothes(
      "Chef\u2019s jacket",
      ["wwwppppwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r(at5 + 6, top, 12, 1, PALE);
        times(4, (i) => {
          r(at5 + 8, top + 2 + i * 2, 1, 1, ink("k"));
          r(at5 + 15, top + 2 + i * 2, 1, 1, ink("k"));
        });
        put(at5 + 17.5, top + 1, 0.5, 16, LINE);
      },
      sleeve("w")
    ),
    hivis: clothes("Hi-vis vest", ["LyLxxxxLyL", "LyLLkkLLyL", "yyyyyyyyyy", "yyyyyyyyyy", "LyLLkkLLyL", "LyLLkkLLyL"], "", (at5, top) => {
      r(at5 - 24, top, 72, 20, ink("L"));
      [4, 18].forEach((x) => r(at5 + x, top, 2, 20, GRAY));
      r(at5 - 24, top + 3, 72, 2, GRAY);
      r(at5 + 8, top, 8, 1, CLAY);
      r(at5 + 11.5, top + 1, 1, 20, ink("k"));
    }),
    sheriff: clothes(
      "Sheriff",
      ["TTTxxxxTTT", "TTThhhhToT", "TTThhhhooo", "TTThhhhToT", "TTThhhhTTT", "TTThhhhTTT"],
      "T",
      (at5, top) => {
        r(at5 + 8, top, 8, 20, ink("h"));
        r(at5 + 10, top, 4, 1, CLAY);
        r(at5 + 7, top, 1, 20, ink("d"));
        r(at5 + 16, top, 1, 20, ink("d"));
        STAR(at5 + 18, top + 1);
      },
      sleeve("h")
    ),
    wizard: clothes(
      "Wizard\u2019s robe",
      ["vvoxxxxovv", "vvvoxxovvv", "vYvvoovvvv", "vvvvoovvYv", "vvYvoovvvv", "vvvvoovvvv"],
      "v",
      (at5, top) => {
        vee(at5, top, 8, 3, "x", "o");
        r(at5 + 11, top + 4, 2, 14, GOLD);
        allRound(at5, [[3, 2], [19, 3], [6, 5]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
      },
      sleeve("v", "o")
    ),
    space: clothes(
      "Space suit",
      ["yyyyyyyyyy", "wwwwwwwwww", "wyyyyyyyyw", "wyryoybbyw", "wyyyyyyyyw", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r(at5 - 24, top, 72, 1, GRAY);
        r(at5 + 6, top + 2, 12, 4, GRAY);
        r(at5 + 7, top + 3, 2, 2, RED);
        r(at5 + 10, top + 3, 2, 2, GOLD);
        r(at5 + 13, top + 3, 4, 2, BLUE);
      },
      sleeve("w", "b")
    ),
    robe: {
      name: "Royal robe",
      icon: small([".wkwwwwkw.", ".wwkwwkww.", ".rrroorrr.", "rrrroorrrr", "rrrroorrrr", "wwwwwwwwww"]),
      arm: sleeve("r", "w"),
      body: (x, y, h) => {
        const at5 = x + paint.turned;
        flare(x, y, h, RED, PAPER);
        within(x, y + COLLAR, x + 24, y + h, () => {
          r(x, y + 10, 24, 20, RED);
          r(at5 + 11, y + 12, 2, 20, GOLD);
        });
        r(x, y + 10, 24, 2, PAPER);
        [2, 7, 16, 21].forEach((spot, i) => within(x, y, x + 24, y + 30, () => r(at5 + spot, y + 10 + i % 2, 1, 1, ink("k"))));
      }
    },
    gown: clothes(
      "Graduation gown",
      ["kkokxxkokk", "kkookkookk", "kkookkookk", "kkookkookk", "kkookkookk", "kkkkkkkkkk"],
      "k",
      (at5, top) => {
        vee(at5, top, 6, 3, "x");
        times(6, (i) => {
          r(at5 + 5 + Math.min(i, 3), top + i, 3, 1, GOLD);
          r(at5 + 16 - Math.min(i, 3), top + i, 3, 1, GOLD);
        });
        r(at5 + 8, top + 6, 3, 10, GOLD);
        r(at5 + 13, top + 6, 3, 10, GOLD);
      },
      sleeve("k")
    ),
    karate: clothes(
      "Karate suit",
      ["wwlxxxxlww", "wwwlxxlwww", "wwwwllwwww", "kkkkkkkkkk", "wwwkwwkwww", "wwwkwwkwww"],
      "w",
      (at5, top) => {
        vee(at5, top, 6, 3, "x", "l");
        r(at5 - 24, top + 3, 72, 2, ink("k"));
        r(at5 + 9, top + 5, 2, 3, ink("k"));
        r(at5 + 13, top + 5, 2, 3, ink("k"));
      },
      sleeve("w")
    ),
    bee: clothes(
      "Bee",
      ["oooooooooo", "oooooooooo", "dddddddddd", "dddddddddd", "oooooooooo", "oooooooooo", "dddddddddd"],
      "o",
      (at5, top) => times(4, (i) => r(at5 - 24, top + 1 + i * 4, 72, 2, ink("d")))
    ),
    gift: {
      name: "Present",
      icon: small(["mmmmrrmmmm", "mmmmrrmmmm", "rrrrrrrrrr", "rrrrrrrrrr", "mmmmrrmmmm", "mmmmrrmmmm"]),
      body: (x, y, h) => around(x, y, h, 1, (hem) => {
        r(x - 1, y + 10, 26, hem - y - 9, MINT);
        r(x + 10, y + 10, 4, 20, RED);
        r(x - 1, y + 13, 26, 2, RED);
      })
    },
    tuxedo: clothes(
      "Tuxedo",
      ["kkrrWWrrkk", "kkrrRRrrkk", "kkrrWWrrkk", "kkKWWWWKkk", "kkKWiiWKkk", "kkKWWWWKkk"],
      "k",
      (at5, top) => {
        r(at5 + 7, top, 10, 20, ink("K"));
        r(at5 + 8, top, 8, 20, PAPER);
        if (dressed.isTied !== true) BOW(at5 + 8, top);
        [4, 6, 8].forEach((down) => r(at5 + 11.5, top + down, 1, 1, INK));
      },
      sleeve("k", "w")
    ),
    waistcoat: clothes(
      "Waistcoat and tie",
      ["TdWWggWWdT", "TTdWggWdTT", "TTTdggdTTT", "TTTTggTTTT", "TTTTooTTTT", "TTTTTTTTTT"],
      "T",
      (at5, top) => {
        vee(at5, top, 8, 4, "W", "d");
        if (dressed.isTied !== true) {
          r(at5 + 11, top, 2, 5, GREEN);
          r(at5 + 10, top + 5, 4, 1, GREEN);
        }
        ;
        [7, 9].forEach((down) => r(at5 + 11, top + down, 2, 1, GOLD));
        [3, 17].forEach((x) => r(at5 + x, top + 4, 4, 1, ink("d")));
      },
      sleeve("w")
    ),
    hawaii: clothes(
      "Holiday shirt",
      ["qWqxxxxqqq", "WWWqxxqqoq", "qWqqqqqooo", "qqqoqqqqoq", "qqoooqqWqq", "qqqoqqWWWq", "qqqqqqqWqq"],
      "q",
      (at5, top) => {
        vee(at5, top, 8, 3, "x");
        allRound(at5, [[2, 1], [19, 0], [15, 3], [6, 4], [21, 5], [12, 7]], (x, down, i) => {
          const color = i % 2 === 0 ? PAPER : GOLD;
          r(x, top + down, 3, 1, color);
          r(x + 1, top + down - 1, 1, 3, color);
        });
      },
      sleeve("q")
    ),
    raincoat: clothes(
      "Raincoat",
      ["YOOxxxxOOY", "YYOOOOOOYY", "YYYYOOYYYY", "YYYYOOYYYY", "YOOYOOYOOY", "YYYYOOYYYY"],
      "Y",
      (at5, top) => {
        r(at5 + 4, top, 16, 2, ink("O"));
        r(at5 + 9, top, 6, 1, CLAY);
        r(at5 + 11, top + 2, 2, 14, ink("O"));
        r(at5 + 2, top + 5, 6, 1, ink("O"));
        r(at5 + 16, top + 5, 6, 1, ink("O"));
      },
      sleeve("Y", "O")
    ),
    bathrobe: clothes(
      "Bathrobe",
      ["bbWxxxxWbb", "bbbWxxWbbb", "bbbbWWbbbb", "WWWWWWWWWW", "bbbbWWbbbb", "bbbbbWbbbb"],
      "b",
      (at5, top) => {
        vee(at5, top, 6, 4, "x", "w");
        r(at5 - 24, top + 4, 72, 1, PAPER);
        r(at5 + 10, top + 4, 4, 2, PAPER);
        r(at5 + 13, top + 5, 1, 3, PAPER);
      },
      sleeve("b", "w")
    ),
    breton: clothes(
      "Striped jumper",
      ["wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww"],
      "w",
      (at5, top) => times(5, (i) => r(at5 - 24, top + 1 + i * 2, 72, 1, ink("n"))),
      (x, y, isRight) => {
        sleeve("w")?.(x, y, isRight);
        r(isRight ? x : x + 2, y + 1, 3, 1, ink("n"));
        r(isRight ? x : x + 2, y + 3, 3, 1, ink("n"));
      }
    ),
    skeleton: clothes(
      "Skeleton",
      ["kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kkWWWWWWkk"],
      "k",
      (at5, top) => {
        r(at5 + 11, top, 2, 20, PAPER);
        [16, 14, 10].forEach((w, i) => r(at5 + 12 - w / 2, top + 1 + i * 2, w, 1, PAPER));
        r(at5 + 7, top + 8, 10, 2, PAPER);
      },
      (x, y, isRight) => {
        sleeve("k")?.(x, y, isRight);
        r(isRight ? x : x + 2, y + 1.5, 3, 1, PAPER);
      }
    ),
    christmas: clothes(
      "Christmas jumper",
      ["rrrrrrrrrr", "WWrrrWWrrr", "rrWWWrrWWW", "rrrrrrrrrr", "gggggggggg", "rWWrrrWWrr"],
      "r",
      (at5, top) => {
        times(12, (i) => r(at5 - 24 + i * 6, top + 2, 3, 1, PAPER));
        times(12, (i) => r(at5 - 21 + i * 6, top + 3, 3, 1, PAPER));
        r(at5 - 24, top + 5, 72, 2, GREEN);
        times(12, (i) => r(at5 - 23 + i * 6, top + 8, 2, 1, PAPER));
      },
      sleeve("r", "g")
    ),
    santa: clothes(
      "Santa suit",
      ["rrWWWWWWrr", "rrrrWWrrrr", "kkkooookkk", "kkkooookkk", "rrrrWWrrrr", "rrrrWWrrrr"],
      "r",
      (at5, top) => {
        r(at5 + 10, top, 4, 20, PAPER);
        r(at5 + 6, top, 12, 1, PAPER);
        r(at5 - 24, top + 3, 72, 2, ink("k"));
        r(at5 + 9, top + 3, 6, 2, GOLD);
      },
      sleeve("r", "w")
    ),
    glitter: clothes(
      "Glitter jacket",
      ["OYkWWWWkOO", "OOkrRRrkYO", "OOkWWWWkOO", "YOkWkkWkOY", "OOkWWWWkOO", "OYkWkkWkYO"],
      "O",
      (at5, top) => {
        allRound(at5, [[2, 1], [5, 3], [1, 5], [4, 7], [19, 0], [22, 2], [18, 4], [21, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
        r(at5 + 7, top, 10, 20, ink("k"));
        r(at5 + 8, top, 8, 20, PAPER);
        if (dressed.isTied !== true) BOW(at5 + 8, top);
        [4, 6, 8].forEach((down) => r(at5 + 11.5, top + down, 1, 1, INK));
      },
      sleeve("O", "k")
    ),
    hoodie: clothes(
      "Hoodie",
      ["vVVxxxxVVv", "vvVWVVWVvv", "vvvWvvWvvv", "vvvvvvvvvv", "vvVVVVVVvv", "vVVVVVVVVv"],
      "v",
      (at5, top) => {
        r(at5 + 4, top, 16, 2, ink("V"));
        r(at5 + 8, top, 8, 1, CLAY);
        r(at5 + 9, top + 1, 1, 3, PAPER);
        r(at5 + 14, top + 1, 1, 3, PAPER);
        r(at5 + 6, top + 5, 12, 9, ink("V"));
      },
      sleeve("v")
    ),
    varsity: clothes(
      "Varsity jacket",
      ["rrrWWWWrrr", "rrrrWWrooo", "rrrrWWrorr", "rrrrWWrorr", "rrrrWWrooo", "rrrrWWrrrr"],
      "r",
      (at5, top) => {
        r(at5 + 6, top, 12, 1, PAPER);
        r(at5 + 11, top + 1, 2, 20, PAPER);
        picture("oooo", "oo..", "oo..", "oooo")(at5 + 16, top + 2);
      },
      sleeve("w", "r")
    ),
    heart: clothes(
      "Heart T-shirt",
      ["wwwxxxxwww", "wwrrwwrrww", "wwrrrrrrww", "wwrrrrrrww", "wwwrrrrwww", "wwwwrrwwww", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r(at5 + 8, top, 8, 1, CLAY);
        picture(".rr.rr.", "rrrrrrr", ".rrrrr.", "..rrr..", "...r...")(at5 + 8.5, top + 1);
      },
      sleeve("w")
    ),
    strawberry: clothes("Strawberry", ["GGGGGGGGGG", "rGGrGGrGGr", "rrrrrrrrrr", "rYrrrYrrYr", "rrrYrrrYrr", "rrrrrrrrrr", "rrYrrrYrrr"], "r", (at5, top) => {
      r(at5 - 24, top, 72, 1, ink("G"));
      times(12, (i) => r(at5 - 24 + i * 6, top + 1, 4, 1, ink("G")));
      times(12, (i) => r(at5 - 23 + i * 6, top + 2, 2, 1, ink("G")));
      allRound(at5, [[4, 4], [10, 3], [16, 4], [21, 3], [7, 6], [13, 6], [19, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
    }),
    lab: clothes(
      "Lab coat",
      ["wwqqqqqqww", "wwwqqqqwww", "wwwwqqwwww", "wwwwlwwrww", "wwwwlwpppw", "wwwwlwwwww"],
      "w",
      (at5, top, hem) => {
        vee(at5, top, 8, 4, "q", "l");
        vee(at5, top, 8, 4, "q");
        times(4, (i) => r(at5 + 6 + i, top + i, 1, 1, PALE));
        put(at5 + 11.5, top + 4, 1, hem - top - 4, LINE);
        r(at5 + 17, top + 3, 4, 2, PALE);
        r(at5 + 18, top + 2, 1, 2, RED);
      },
      sleeve("w")
    ),
    scrubs: clothes(
      "Scrubs",
      ["mmgxxxxgmm", "mmmgxxgmmm", "mmmmggmmmm", "mmmmmmmmmm", "mmmmmmgggm", "mmmmmmmmmm"],
      "m",
      (at5, top) => {
        vee(at5, top, 8, 4, "x", "g");
        r(at5 + 17, top + 3, 4, 4, GREEN);
        r(at5 + 17, top + 4, 4, 3, MINT);
      },
      sleeve("m")
    ),
    dungarees: clothes("Dungarees", [".uu....uu.", ".uo....ou.", ".uuuuuuuu.", ".uubbbbuu.", "uuubbbbuuu", "uuuuuuuuuu", "uuuuuuuuuu"], "", (at5, top, hem) => {
      const x = at5 - paint.turned;
      r(x + 4, top, 3, 4, ink("u"));
      r(x + 17, top, 3, 4, ink("u"));
      r(at5 + 4, top + 2, 16, 14, ink("u"));
      r(x, Math.min(top + 4, hem - 1), 24, 14, ink("u"));
      r(at5 + 5, top + 2, 1, 1, GOLD);
      r(at5 + 18, top + 2, 1, 1, GOLD);
      r(at5 + 9, top + 3, 6, 3, ink("b"));
    }),
    apron: clothes("Striped apron", [".u......u.", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu"], "", (at5, top, hem) => {
      r(at5 + 6, top, 1, 3, PAPER);
      r(at5 + 17, top, 1, 3, PAPER);
      const x = at5 - paint.turned;
      r(x, Math.min(top + 4, hem - 1), 24, 1, PAPER);
      if (isBack()) STRINGS(x + 9.5, top + 3);
      times(7, (i) => r(at5 + 5 + i * 2, top + 1, 2, 20, i % 2 === 0 ? ink("u") : PAPER));
    }),
    football: clothes(
      "Football shirt",
      ["uuWxxxxWuu", "uuuuuuuuuu", "uuWuWWWuuu", "uuWuWuWuuu", "uuWuWuWuuu", "uuWuWWWuuu", "uuuuuuuuuu"],
      "u",
      (at5, top) => {
        r(at5 + 7, top, 10, 1, PAPER);
        r(at5 + 9, top, 6, 1, CLAY);
        TEN(at5 + 9, top + 2);
      },
      sleeve("u", "w")
    ),
    hero: {
      name: "Superhero",
      icon: small([".rrrrrrrr.", "rrbbbbbbrr", "rrbboobbrr", "rrboooobrr", "rrboooobrr", "rrbobbobrr", "rrbbbbbbrr"]),
      arm: sleeve("b"),
      body: (x, y, h) => {
        flare(x, y, h, RED);
        within(x, y + COLLAR, x + 24, y + h, () => {
          r(x, y + 10, 24, 20, RED);
          if (isBack()) return;
          r(x + 2, y + 11, 20, 20, BLUE);
          STAR(x + paint.turned + 9.5, y + 12);
        });
      }
    },
    pyjamas: clothes(
      "Pyjamas",
      ["bWbWxxWbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb"],
      "b",
      (at5, top) => {
        times(24, (i) => put(at5 - 24 + i * 3, top, 1, 20, ink("p")));
        vee(at5, top, 6, 2, "x", "w");
        r(at5 + 11, top + 3, 2, 1, PAPER);
        r(at5 + 11, top + 5, 2, 1, PAPER);
      },
      sleeve("b", "w")
    ),
    night: clothes(
      "Moon and stars pyjamas",
      ["nnxxxxxxnn", "nYYnnnnnYn", "nYnnwwnnnn", "nYYnnnnYYn", "nnnnwwnnYn", "nYnnnnnYYn"],
      "n",
      (at5, top) => {
        vee(at5, top, 8, 2, "x", "N");
        [3, 5].forEach((down) => r(at5 + 11, top + down, 2, 1, PAPER));
        MOON(at5 + 4, top + 2);
        allRound(at5, [[1, 0], [2, 7], [16, 1], [21, 2], [17, 5], [20, 7], [9, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
      },
      sleeve("n", "N")
    ),
    bear: {
      name: "Bear onesie",
      icon: small(["TT......TT", "TTTTTTTTTT", "TTxxxxxxTT", "TTxixxixTT", "TTxxxxxxTT", "TTThhhhTTT", "TThhhhhhTT"]),
      arm: sleeve("T"),
      view: HOOD,
      body: (x, y, h) => {
        EARS(x, y - 4);
        hooded(x, y, h, "T", "h");
      }
    },
    dino: {
      name: "Dinosaur onesie",
      icon: small(["..o.oo.o..", "GGGGGGGGGG", "GGxxxxxxGG", "GGxixxixGG", "GGxxxxxxGG", "GGGLLLLGGG", "GGLLLLLLGG"]),
      arm: sleeve("G"),
      view: HOOD,
      body: (x, y, h) => {
        SPIKES(x + 2, y - 4);
        hooded(x, y, h, "G", "L");
      }
    },
    melon: clothes("Watermelon", ["rrrrrrrrrr", "rirrrirrir", "rrrrrrrrrr", "rrrirrrirr", "rrrrrrrrrr", "WWWWWWWWWW", "gggggggggg"], "r", (at5, top, hem) => {
      allRound(at5, [[3, 1], [9, 2], [15, 1], [20, 2], [6, 4], [12, 5], [18, 4]], (x, down) => r(x, top + down, 1, 1, INK));
      r(at5 - 24, hem - 2, 72, 1, PAPER);
      r(at5 - 24, hem - 1, 72, 1, GREEN);
    }),
    box: {
      name: "Cardboard box",
      icon: small(["hhhhhhhhhh", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt"]),
      body: (x, y, h) => around(x, y, h, 2, (hem) => {
        r(x - 2, y + 10, 28, hem - y - 9, ink("t"));
        r(x - 2, y + 10, 28, 1, ink("h"));
        r(x + 10, y + 10, 4, 20, ink("h"));
      })
    },
    ring: {
      name: "Rubber ring",
      icon: small(["..rrwwrr..", ".rrrwwrrr.", "rr......rr", "ww......ww", "rr......rr", ".rrrwwrrr.", "..rrwwrr.."]),
      view: [0, 24, 11],
      body: (x, y) => {
        const top = Math.min(y + 12, (paint.lid ?? Infinity) - 2);
        times(5, (i) => {
          const left = x - 3 + i * 6;
          if (i % 2 === 1) edge(left, top, 6, 5);
          r(left, top, 6, 5, i % 2 === 0 ? RED : PAPER);
        });
      }
    },
    snowman: {
      name: "Snowman",
      icon: small([".wwwwwwww.", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", ".wwwwwwww."]),
      arm: sleeve("w"),
      body: (x, y, h) => {
        const at5 = x + paint.turned;
        r(x - 1, y + 11, 26, h - 11, LINE);
        r(x, y + 10, 24, h - 10, LINE);
        put(x + thin(), y + 10, 24 - 2 * thin(), h - 10 - thin(), PAPER);
        put(x - 1 + thin(), y + 11 + thin(), 26 - 2 * thin(), h - 12 - thin() * 2, PAPER);
        within(x, y + 10, x + 24, y + h, () => [1, 4, 7].forEach((down) => r(at5 + 11, y + 10 + down, 2, 2, ink("k"))));
      }
    },
    ghost: {
      name: "Ghost",
      icon: small(["..wwwwww..", ".wwwwwwww.", ".wwiwwiww.", ".wwiwwiww.", ".wwwwwwww.", ".wwwwwwww.", ".w.ww.ww.."]),
      view: [0, 24, Infinity],
      body: (x, y, h) => {
        GHOST(x - 2, y - 3);
        const hem = y + h;
        edge(x - 1, y + 10, 26, h - 9);
        r(x - 1, y + 5, 26, h - 4, PAPER);
        [0, 9, 18].forEach((from) => {
          edge(x - 1 + from, hem, 7, 3);
          r(x - 1 + from, hem - 1, 7, 4, PAPER);
        });
      }
    },
    penguin: {
      name: "Penguin",
      icon: small([".kkkkkkkk.", "kkxxkkxxkk", "kkxixxixkk", "kkkxxxxkkk", "kkwwwwwwkk", "kwwwwwwwwk", "kwwwwwwwwk"]),
      arm: sleeve("k"),
      view: HOOD,
      body: (x, y, h) => hooded(x, y, h, "k", "w")
    },
    duckling: {
      name: "Duck suit",
      icon: small(["....YY....", ".YYYYYYYY.", "YYxxxxxxYY", "YYxixxixYY", "YYxxaaxxYY", "YYYYYYYYYY", "OYYYYYYYYO"]),
      arm: sleeve("Y", "O"),
      view: HOOD,
      body: (x, y, h) => hooded(x, y, h, "Y", "h")
    },
    cow: clothes("Cow", ["wwwwwwwwkk", "wkkwwwwwkk", "kkkkwwwwww", "wkkwwwkkww", "wwwwwkkkkw", "wwwwwwkkww"], "w", (at5, top) => {
      allRound(at5, [[0, 0]], (x) => {
        r(x + 1, top + 1, 6, 4, ink("k"));
        r(x + 2, top, 4, 6, ink("k"));
        r(x + 13, top + 3, 7, 3, ink("k"));
        r(x + 14, top + 2, 4, 5, ink("k"));
        r(x + 20, top, 4, 2, ink("k"));
      });
    }, sleeve("w")),
    fleece: {
      name: "Fleece",
      icon: small([".www..www.", "wwwwwwwwww", "wwlwwwwlww", "wwwwlwwwww", "wwwwwwwlww", "wwwwwwwwww", ".www..www."]),
      body: (x, y, h) => around(x, y, h, 3, (hem) => {
        const tall = hem - y - 10;
        const puffs = [
          [-2, 0, 28, tall - 2],
          [-3, 2, 30, tall - 5],
          [0, 2, 6, tall - 2],
          [9, 2, 6, tall - 2],
          [18, 2, 6, tall - 2]
        ];
        puffs.forEach(([left, top, w, high]) => edge(x + left, y + 10 + top, w, high));
        puffs.forEach(([left, top, w, high]) => put(x + left, y + 10 + top, w, high, PAPER));
        [[3, 2], [15, 1], [9, 4], [20, 4]].forEach(([left = 0, top = 0]) => r(x + left + paint.turned, y + 10 + top, 3, 1, LINE));
      })
    }
  };
  var NECK = { view: [0, 24, 9], isTied: true };
  var onFront = (x, draw3) => {
    if (isBack()) return;
    if (paint.turned === 0) draw3(x);
    else within(x, -100, x + 24, 100, () => draw3(x + paint.turned));
  };
  var RING = ["..####..", ".#....#.", "#......#", "#......#", "#......#", "#......#", ".#....#.", "..####.."];
  var ringOf = (letter4, glass = ".") => picture(
    ...RING.map((row2, j) => row2.replace(new RegExp("(?<=#)\\.+(?=#)", "g"), (inside) => j === 0 || j === 7 ? inside : glass.repeat(inside.length)).replaceAll("#", letter4))
  );
  var GOLD_RING = ringOf("o");
  var PLAIN_RING = ringOf("k");
  var GLASS_RING = ringOf("o", "p");
  var SPECS = ringOf("k", "w");
  var nose = (left, gap3) => Math.round(left) + gap3 / 2 + 1;
  var MOUSTACHE = picture("..ddd..ddd..", ".dddddddddd.", "dddddddddddd", "ddd..dd..ddd");
  var NOSE = picture(".rr.", "rrrr", "rrrr", ".rr.");
  var HEART = picture(".ccc..ccc.", "cccccccccc", "cccccccccc", "cccccccccc", ".cccccccc.", "..cccccc..", "...cccc...", "....cc....");
  var BOW_TIE = picture("uuu......uuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuu......uuu");
  var MEDAL = picture("uuu....uuu", ".uuu..uuu.", "..uuuuuu..", "..oooooo..", ".ooOOOOoo.", ".oOoooOoo.", ".ooOOOOoo.", "..oooooo..");
  var BADGE = picture("gg......gg", ".gg....gg.", "..gggggg..", "wwwwwwwwww", "wuuwllllww", "wuuwwwwwww", "wuuwlllwww", "wwwwwwwwww");
  var KNOT = picture("....rrrr....", "...rrRRrr...", "..rrrRRrrr..", ".rrrr..rrrr.", ".rrr....rrr.", "..r......r..");
  var TIE = picture(".uuuu.", ".uuuu.", "..uu..", ".uuuu.", ".bbbb.", "uuuuuu", "bbbbbb", "uuuuuu", ".uuuu.", "..uu..");
  var BELL = picture(".oo.", "oooo", "oiio", ".oo.");
  var BEARD = picture(
    "ww....................ww",
    "ww......wwwwwwww......ww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    ".wwwwwwwwwwwwwwwwwwwwww.",
    "..wwwwwwwwwwwwwwwwwwww..",
    "....wwwwwwwwwwwwwwww....",
    "......wwwwwwwwwwww......",
    ".........wwwwww........."
  );
  var PENCIL = picture("ccpYYYYYYYhk", "ccpYYYYYYYhk");
  var PATCH = picture("iiiiiiii", "iiiiiiii", "iiiiiiii", "iiiiiiii", ".iiiiii.", "..iiii..");
  var BIRD = picture(".bbb...", "bibbb..", "aabbbb.", ".bwbbbb", ".wwbbbb", "..wbb.b");
  var STETHOSCOPE = picture("kk..........kk", "kk..........kk", ".kk........kk.", "..kk......kk..", "...kkkkkkkk...", "......kk......", "......kk......", ".....pppp.....", ".....pppp.....");
  var SNOUT = picture("..cccccc..", ".cccccccc.", "ccCCccCCcc", "ccCCccCCcc", ".cccccccc.", "..cccccc..");
  var BEAK = picture("...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.");
  var HORN = picture("..........uu.", ".........u..u", "ooWWuuWWuu..u", "ooWWuuWWuu.u.");
  var TEDDY = picture(".TT..TT.", ".TTTTTT.", ".TiTTiT.", ".ThiihT.", "..TTTT..", ".TThhTT.", "TTThhTTT", ".TTTTTT.", ".TT..TT.");
  var SPARKLER = picture("...a...", ".a.o.a.", "..oYo..", "aoYWYoa", "..oYo..", ".a.o.a.", "...a...", "...y...", "...y...", "...y...");
  var COARSE_TEDDY = picture("TT..TT", "TT..TT", "TTTTTT", "TTTTTT", "TThhTT", "TThhTT", "TTTTTT", "TTTTTT");
  var coarseSparkler = (x, y) => {
    const thick = paint.isCoarsest ? 4 : 2;
    r(x + 2, y - thick * 3, 2, thick * 3, GOLD);
    r(x, y - thick * 2, 6, thick, GOLD);
  };
  var pair = (across, up, ...rows2) => {
    const [left, right] = [picture(...rows2), picture(...rows2.map((row2) => [...row2].reverse().join("")))];
    return (x, y) => {
      left(x - across, y + up);
      right(x + 24, y + up);
    };
  };
  var WINGS = pair(9, 1, ".www.....", "wwwww....", "wwwwwww..", ".wwwwwwww", ".wwwwwwww", "...wwwwww", "....wwwww");
  var BAT_WINGS = pair(9, 1, "v........", "vv.....vv", "vvvv.vvvv", "vvvvvvvvv", ".vvvvvvvv", ".vv.vv.vv", ".v...v..v");
  var ACCESSORIES = {
    monocleChain: {
      name: "Monocle on a chain",
      icon: small(["..oooo....", ".o....o...", ".o....o...", ".o....o...", "..ooooo...", "......o...", ".......o.."]),
      face: (left, y, gap3) => {
        const x = left + gap3;
        times(4, (i) => r(x + 4, y + 6 + i * 1.5, 1, 1, GOLD));
        GOLD_RING(x - 3, y - 2);
      }
    },
    monoclePlain: {
      name: "Plain monocle",
      icon: small(["..kkkk..", ".k....k.", "k......k", "k......k", "k......k", ".k....k.", "..kkkk.."]),
      face: (left, y, gap3) => PLAIN_RING(left + gap3 - 3, y - 2)
    },
    monocleGlass: {
      name: "Monocle with glass",
      icon: small(["..oooo..", ".obbWbo.", "obbbWbbo", "obbbbbbo", "obbbbbbo", ".obbbbo.", "..oooo.."]),
      face: (left, y, gap3) => {
        GLASS_RING(left + gap3 - 3, y - 2);
        r(left + gap3 + 2, y - 1, 1, 2, PAPER);
      }
    },
    glasses: {
      name: "Round glasses",
      icon: small([".kk....kk.", "kWWk..kWWk", "kWWkkkkWWk", "kWWk..kWWk", ".kk....kk."]),
      face: (left, y, gap3) => {
        r(left + 4, y + 1, gap3 - 6, 1, ink("k"));
        SPECS(left - 3, y - 2);
        SPECS(left + gap3 - 3, y - 2);
      }
    },
    shades: {
      name: "Sunglasses",
      icon: small(["kkkkkkkkkk", "kKkk..kKkk", "kkkk..kkkk", ".kk....kk."]),
      face: (left, y, gap3) => {
        r(left - 4, y - 1, gap3 + 10, 1, ink("k"));
        [left, left + gap3].forEach((x) => {
          r(x - 3, y - 1, 8, 5, ink("k"));
          r(x - 2, y + 4, 6, 1, ink("k"));
          r(x - 2, y, 1, 2, ink("K"));
        });
      }
    },
    cinema: {
      name: "3D glasses",
      icon: small(["wwwwwwwwww", "weewwwwffw", "weew..wffw", "weew..wffw", "wwww..wwww"]),
      face: (left, y, gap3) => {
        r(left - 4, y - 2, gap3 + 10, 3, PAPER);
        [left, left + gap3].forEach((x, i) => {
          r(x - 4, y - 2, 10, 8, PAPER);
          r(x - 3, y - 1, 8, 6, i === 0 ? ink("e") : ink("f"));
        });
      }
    },
    hearts: {
      name: "Heart glasses",
      icon: small(["cc.cccc.cc", "cccccccccc", "cccccccccc", ".ccc..ccc.", "..c....c.."]),
      face: (left, y, gap3) => {
        r(left + 4, y, gap3 - 6, 1, ink("c"));
        HEART(left - 4, y - 2);
        HEART(left + gap3 - 4, y - 2);
      }
    },
    patch: {
      name: "Eyepatch",
      icon: small(["........ii", "......ii..", "iiiiii....", "iiiiii....", "iiiiii....", ".iiii....."]),
      body: (x, y) => times(6, (i) => r(x + i * 4, y + 6 - i, 4, 1, INK)),
      face: (left, y) => PATCH(left - 3, y - 1)
    },
    mask: {
      name: "Hero mask",
      icon: small(["rr......rr", "rrrrrrrrrr", "rrirrrrirr", "rrirrrrirr", ".rrr..rrr."]),
      face: (left, y, gap3) => {
        r(left - 3, y - 1, gap3 + 8, 4, RED);
        [left, left + gap3].forEach((x) => r(x - 3, y - 1, 8, 6, RED));
        r(left - 4, y - 2, 4, 3, RED);
        r(left + gap3 + 2, y - 2, 4, 3, RED);
      }
    },
    snorkel: {
      name: "Snorkel",
      icon: small([".........a", "kkkkkkk..a", "kbbbbbk..a", "kbbbbbk..a", "kbbbbbk..a", "kkkkkkk..a", "......aaaa"]),
      face: (left, y, gap3) => {
        r(left + gap3 + 7, y - 9, 2, 16, ink("a"));
        r(left + gap3 + 3, y + 6, 6, 2, ink("a"));
        r(left - 4, y - 2, gap3 + 10, 8, ink("k"));
        r(left - 3, y - 1, gap3 + 8, 6, ink("b"));
      }
    },
    moustache: {
      name: "Moustache",
      icon: small([".ddd..ddd.", "dddddddddd", "dddddddddd", "dd..dd..dd"]),
      isOnMouth: true,
      face: (left, y, gap3) => MOUSTACHE(nose(left, gap3) - 6, y + 4)
    },
    beard: {
      name: "White beard",
      icon: small(["w........w", "w..wwww..w", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "....ww...."]),
      view: [2, 22, 8],
      mouth: 14,
      body: (x, y) => onFront(x, (at5) => BEARD(at5, y + 6))
    },
    redNose: {
      name: "Red nose",
      icon: small([".rrrr.", "rccrrr", "rcrrrr", "rrrrrr", "rrrrrr", ".rrrr."]),
      isOnMouth: true,
      face: (left, y, gap3) => {
        NOSE(nose(left, gap3) - 2, y + 3);
        put(nose(left, gap3) - 1, y + 4, 1, 1, ink("c"));
      }
    },
    cheeks: {
      name: "Rosy cheeks",
      icon: small(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "cccxxxxccc", "cccxxxxccc", "xxxxxxxxxx"]),
      face: (left, y, gap3) => [left - 3, left + gap3 + 1].forEach((x) => r(x, y + 5, 4, 2, ink("c")))
    },
    whiskers: {
      name: "Whiskers",
      icon: small(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "iiixccxiii", "xxxxxxxxxx", "iiixxxxiii", "xxxxxxxxxx"]),
      isOnMouth: true,
      face: (left, y, gap3) => {
        const at5 = nose(left, gap3);
        r(at5 - 1.5, y + 4, 3, 2, ink("c"));
        [5, 7].forEach((down, i) => {
          r(left - 3 - i, y + down, 5, 1, INK);
          r(left + gap3 + i, y + down, 5, 1, INK);
        });
      }
    },
    surgical: {
      name: "Face mask",
      icon: small(["W.bbbbbb.W", ".WbbbbbbW.", "..bWWWWb..", "..bbbbbb..", "..bWWWWb..", ".WbbbbbbW.", "W.bbbbbb.W"]),
      view: [0, 24, 8],
      isSealed: true,
      body: (x, y) => {
        r(x, y + 8, 24, 1, PAPER);
        r(x, y + 12, 24, 1, PAPER);
      },
      face: (left, y, gap3) => {
        const at5 = nose(left, gap3);
        r(at5 - 7, y + 4.5, 14, 6, ink("b"));
        put(at5 - 5, y + 6.5, 10, 0.5, PAPER);
        put(at5 - 5, y + 8.5, 10, 0.5, PAPER);
      }
    },
    pencil: {
      name: "Pencil behind his ear",
      icon: small(["cclYYYYYhk", "cclYYYYYhk", "cclYYYYYhk"]),
      view: [0, 24, Infinity, 3],
      over: (x, y) => PENCIL(x + 16, y + 1)
    },
    scarf: {
      name: "Scarf",
      icon: small(["rrhhrrhhrr", "rrhhrrhhrr", "rrhhrrhhrr", ".....rrr..", ".....hhh..", ".....rrr..", ".....hhh.."]),
      ...NECK,
      body: (x, y) => {
        onFront(x, (at5) => times(3, (i) => r(at5 + 15, y + 12 + i * 2, 5, 2, i % 2 === 0 ? RED : ink("h"))));
        times(5, (i) => r(x - 1 + i * 6, y + 9, i === 4 ? 2 : 6, 3, i % 2 === 0 ? RED : ink("h")));
      }
    },
    bowTie: {
      name: "Bow tie",
      icon: small(["uu......uu", "uuuunnuuuu", "uuuunnuuuu", "uuuunnuuuu", "uu......uu"]),
      ...NECK,
      body: (x, y) => onFront(x, (at5) => BOW_TIE(at5 + 6, y + 9))
    },
    tie: { name: "Tie", icon: small([".uuuu.", "..uu..", ".bbbb.", ".uuuu.", ".bbbb.", ".uuuu.", "..uu.."]), ...NECK, body: (x, y) => onFront(x, (at5) => TIE(at5 + 9, y + 9)) },
    bandana: {
      name: "Neckerchief",
      icon: small(["rrrrrrrrrr", "rrrrrrrrrr", "...rRRr...", "..rrRRrr..", ".rrr..rrr.", ".rr....rr."]),
      ...NECK,
      body: (x, y) => {
        r(x, y + 9, 24, 2, RED);
        onFront(x, (at5) => KNOT(at5 + 6, y + 10));
      }
    },
    medal: {
      name: "Gold medal",
      icon: small([".uu....uu.", "..uu..uu..", "...uoou...", "..oOOOOo..", "..oOooOo..", "..oOOOOo..", "...oooo..."]),
      ...NECK,
      body: (x, y) => onFront(x, (at5) => MEDAL(at5 + 7, y + 9))
    },
    badge: {
      name: "Work badge",
      icon: small([".gg....gg.", "..gg..gg..", ".wwwwwwww.", ".wuuwllww.", ".wuuwwwww.", ".wuuwllww.", ".wwwwwwww."]),
      ...NECK,
      body: (x, y) => onFront(x, (at5) => BADGE(at5 + 7, y + 9))
    },
    bell: {
      name: "Collar with a bell",
      icon: small(["rrrrrrrrrr", "rrrrrrrrrr", "...oooo...", "..oooooo..", "..ooiioo..", "...oooo..."]),
      ...NECK,
      body: (x, y) => {
        r(x, y + 9, 24, 2, RED);
        onFront(x, (at5) => BELL(at5 + 10, y + 10));
      }
    },
    bird: {
      name: "Little bird",
      icon: small(["..bbb...", ".bibbb..", "aabbbbb.", ".bWbbbbb", ".WWbbbbb", "..WWbb.b", "...a.a.."]),
      view: [2, 24, Infinity],
      over: (x, _, floor) => BIRD(x - 5, floor - 6)
    },
    wings: { name: "Angel wings", icon: small(["w........w", "www....www", "wwww..wwww", ".www..www.", "..ww..ww.."]), body: WINGS },
    bat: { name: "Bat wings", icon: small(["v........v", "vvv.vv.vvv", "vvvvvvvvvv", ".vvvvvvvv.", ".v.vvvv.v.", "....vv...."]), body: BAT_WINGS },
    stethoscope: {
      name: "Stethoscope",
      icon: small(["k........k", "kk......kk", ".kk....kk.", "..kkkkkk..", "....kk....", "....pppp..", "....pppp.."]),
      view: [0, 24, 9],
      body: (x, y) => onFront(x, (at5) => STETHOSCOPE(at5 + 5, y + 9))
    },
    snout: {
      name: "Pig\u2019s snout",
      icon: small([".cccccccc.", "cccccccccc", "ccCCccCCcc", "ccCCccCCcc", "cccccccccc", ".cccccccc."]),
      isOnMouth: true,
      face: (left, y, gap3) => SNOUT(nose(left, gap3) - 5, y + 3)
    },
    beak: {
      name: "Beak",
      icon: small(["...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.", "...AAAA..."]),
      isOnMouth: true,
      face: (left, y, gap3) => BEAK(nose(left, gap3) - 5, y + 3)
    },
    horn: {
      name: "Party horn",
      icon: small([".......uu.", "......u..u", "ooWWuuW..u", "ooWWuuW.u."]),
      isOnMouth: true,
      // By his right eye, so that it never goes further past his side.
      face: (left, y, gap3) => HORN(left + gap3 - 7, y + 3)
    },
    teddy: {
      name: "Teddy",
      icon: small(["TT....TT", "TTTTTTTT", "TTiTTiTT", "TThiihTT", ".TTTTTT.", "TTThhTTT", "TTThhTTT"]),
      view: [2, 24, Infinity],
      over: orCoarse((x, _, floor) => TEDDY(x - 6, floor - 9), (x, _, floor) => COARSE_TEDDY(x - 6, floor - 8))
    },
    sparkler: {
      name: "Sparkler",
      icon: small(["...a...", ".a.Y.a.", "..YWY..", "aYWWWYa", "..YWY..", ".a.y.a.", "...y..."]),
      view: [2, 24, Infinity],
      over: orCoarse((x, _, floor) => SPARKLER(x - 6, floor - 10), (x, _, floor) => coarseSparkler(x - 6, floor - 4))
    }
  };
  var REDS = ["robe", "gift", "christmas", "santa", "varsity", "strawberry", "melon", "hero"];
  var YELLOWS = ["bee", "raincoat", "duckling"];
  var BLUES = ["dungarees", "apron", "football"];
  var DARKS = ["suit", "gown", "tuxedo", "skeleton", "penguin", "night"];
  var [DARK_RED, DARK_BLUE, DARK_GOLD] = ["#7a1a26", "#26344f", "#8f5d3b"];
  var LINED = {
    bandana: [[DARK_RED, REDS]],
    bell: [[DARK_RED, REDS]],
    scarf: [[DARK_RED, REDS]],
    mask: [[DARK_RED, [], ["headband", "headscarf"]]],
    medal: [[DARK_GOLD, YELLOWS], [DARK_BLUE, BLUES]],
    bowTie: [[DARK_BLUE, BLUES]],
    tie: [[DARK_BLUE, BLUES]],
    shades: [[INK, ["penguin"]]],
    cinema: [[LINE, ["ghost"], ["space", "egg", "shell", "sheep"]]],
    stethoscope: [[PALE, DARKS]],
    monocleChain: [[DARK_GOLD, ["duckling"]]],
    monocleGlass: [[DARK_GOLD, ["duckling"]]]
  };
  var lineAround = (accessory = "", clothes5 = "", hat5 = "") => (Object.hasOwn(LINED, accessory) ? LINED[accessory] : void 0)?.find(([, on, under = []]) => on.includes(clothes5) || under.includes(hat5))?.[0];
  var lined = (draw3, color) => {
    if (color === void 0) return draw3();
    const pieces = drawnBy(draw3);
    const by = thin();
    pieces.forEach(([x, y, w, h]) => put(x - by, y - by, w + by * 2, h + by * 2, color));
    pieces.forEach(([x, y, w, h, its]) => put(x, y, w, h, its));
  };

  // src/art/wardrobe.ts
  var JACKET = "#3f4c6b";
  var LAPEL = "#56658a";
  var KNOT2 = "#9c2430";
  var COLLAR2 = 10;
  var suit = (x, y, h) => within(x, y + COLLAR2, x + 24, y + h, () => {
    const top = y + COLLAR2;
    r(x, top, 24, 20, JACKET);
    const at5 = x + paint.turned;
    times(3, (i) => {
      r(at5 + 8 + i, top + i * 2, 8 - i * 2, 2, PAPER);
      r(at5 + 7 + i, top + i * 2, 1, 2, LAPEL);
      r(at5 + 16 - i, top + i * 2, 1, 2, LAPEL);
    });
    if (dressed.isTied === true) return;
    r(at5 + 11, top, 2, 5, RED);
    r(at5 + 11, top + 2, 2, 1, KNOT2);
    r(at5 + 10, top + 5, 4, 2, RED);
  });
  var sleeve2 = (x, y, isRight) => r(isRight ? x + 1 : x + 2, y, 2, 4, JACKET);
  var FUR = "#d8ded8";
  var santa = (x, y) => {
    if (paint.isCoarse) {
      r(x + 14, y - 8, 10, 4, RED);
      r(x + 18, y - 12, 4, 4, RED);
      r(x + 22, y - 12, 4, 4, FUR);
      return r(x + 12, y - 4, 14, 4, FUR);
    }
    edge(x + 11, y - 1, 13, 2);
    r(x + 13, y - 4, 9, 3, RED);
    r(x + 15, y - 6, 7, 2, RED);
    r(x + 18, y - 8, 5, 2, RED);
    edge(x + 22, y - 8, 3, 3);
    r(x + 22, y - 8, 3, 3, PAPER);
    r(x + 11, y - 1, 13, 2, PAPER);
  };
  var piecesOf = (hat5) => drawnBy(() => hat5(0, HEIGHT / 2)).map(([x, y, w, h, color]) => [x, y - HEIGHT / 2, w, h, color]);
  var reach = (pieces, from = Number.NEGATIVE_INFINITY, to = Number.POSITIVE_INFINITY) => Math.max(0, ...pieces.filter(([x, , w]) => x < to && x + w > from).map(([, y]) => Math.floor(-y)));
  var LEAST = 4;
  var FOREHEAD = 2;
  var squash = (x, y, pieces, room) => {
    const top = Math.max(...pieces.map(([, at5]) => -at5));
    const hangs = Math.max(0, ...pieces.filter(([left, , w]) => left < 21 && left + w > 3).map(([, at5, , h]) => Math.floor(at5 + h)));
    const low = 1 + Math.max(0, Math.min(FOREHEAD, FOREHEAD + 1 - hangs, LEAST - 1 - room));
    const to = (at5) => half(at5 >= 1 ? at5 + low - 1 : low - (1 - at5) * (room + low) / (top + 1));
    pieces.forEach(([left, at5, w, h, color]) => put(x + left, y + to(at5), w, Math.max(0.5, to(at5 + h) - to(at5)), color));
  };
  var WARDROBE = {
    hat: { santa: { name: "Santa hat", draw: santa }, ...Object.fromEntries(Object.entries(HATS).map(([key3, { draw: draw3, ...rest }]) => [key3, { ...rest, draw: (x, y) => draw3(x, y, 0) }])) },
    clothes: { suit: { name: "Suit", body: suit, arm: sleeve2 }, ...CLOTHES },
    accessory: ACCESSORIES
  };
  var SLOTS = ["hat", "clothes", "accessory"];
  var THERE_IS = { hat: Object.keys(WARDROBE.hat), clothes: Object.keys(WARDROBE.clothes), accessory: Object.keys(WARDROBE.accessory) };
  var NOTHING = {};
  var lookFrom = (kept) => {
    const names = Object(kept);
    const worn3 = SLOTS.flatMap((slot2) => typeof names[slot2] === "string" && Object.hasOwn(WARDROBE[slot2], names[slot2]) ? [{ [slot2]: names[slot2] }] : []);
    return worn3.length === 0 ? NOTHING : Object.assign({}, ...worn3);
  };
  var everyoneFrom = (kept) => {
    const { him: him6, minis } = Object(kept);
    const [a, b, c, d, e] = Array.isArray(minis) ? minis : [];
    return { him: lookFrom(him6 ?? (minis === void 0 ? kept : void 0)), minis: [lookFrom(a), lookFrom(b), lookFrom(c), lookFrom(d), lookFrom(e)] };
  };
  var NOBODY = { him: NOTHING, minis: [NOTHING, NOTHING, NOTHING, NOTHING, NOTHING] };
  var isSameLook = (one, other3) => one === other3 || SLOTS.every((slot2) => one[slot2] === other3[slot2]);
  var isSameEveryone = (one, other3) => isSameLook(one.him, other3.him) && one.minis.every((look, i) => isSameLook(look, other3.minis[i] ?? NOTHING));
  var MOST_FAVOURITES = 24;
  var favouritesFrom = (kept) => (Array.isArray(kept) ? kept : []).map(everyoneFrom).filter((one, i, all3) => !isSameEveryone(one, NOBODY) && all3.findIndex((other3) => isSameEveryone(one, other3)) === i).slice(0, MOST_FAVOURITES);
  var find = (shelf, name) => name !== void 0 && Object.hasOwn(shelf, name) ? shelf[name] : void 0;
  var once = (work) => {
    const [fine, coarse] = [/* @__PURE__ */ new WeakMap(), /* @__PURE__ */ new WeakMap()];
    return (of3) => {
      const known3 = paint.isCoarse ? coarse : fine;
      const was = known3.get(of3) ?? work(of3);
      known3.set(of3, was);
      return was;
    };
  };
  var COLLARED = [0, 24, COLLAR2];
  var between = (views) => views.reduce((one, other3) => one === void 0 || other3 === void 0 ? one ?? other3 : [Math.max(one[0], other3[0]), Math.min(one[1], other3[1]), Math.min(one[2], other3[2]), Math.max(one[3] ?? 0, other3[3] ?? 0)], void 0);
  var APART = 14;
  var spanOf = once((face2) => {
    const pieces = piecesOf((x, y) => face2(x, y, APART));
    return [Math.min(...pieces.map(([x]) => x)), Math.min(6, Math.max(...pieces.map(([x, , w]) => x + w)) - APART)];
  });
  var beardOf = once((face2) => Math.max(...piecesOf((x, y) => face2(x, y, APART)).map(([, y, , h]) => y + h)));
  var staysOn = (face2, left, gap3) => {
    if (paint.turned !== 0) return left;
    const [before, after] = spanOf(face2);
    const side = paint.head[0];
    return Math.max(side - before, Math.min(side + 24 + paint.wider - gap3 - after, left));
  };
  var hatOf = once(({ draw: draw3 }) => piecesOf(draw3));
  var hoodOf = once((garment) => piecesOf((x, y) => garment.body(x, y, 16)).filter(([, y]) => y < 0));
  var fitOf = (hasHat) => once((look) => {
    const { clothes: clothes5 = "", accessory = "", hat: under = "" } = look;
    const garment = find(WARDROBE.clothes, look.clothes);
    const extra = find(WARDROBE.accessory, look.accessory);
    const hat5 = hasHat ? find(WARDROBE.hat, look.hat) : void 0;
    const line3 = lineAround(accessory, clothes5, hat5 && under);
    const view = between([garment && (garment.view ?? COLLARED), extra?.view, hat5?.view]);
    const reaches4 = extra?.mouth ?? view?.[2];
    const mouth = reaches4 === Infinity ? void 0 : reaches4;
    const its = hat5 === void 0 ? [] : hatOf(hat5);
    const all3 = [...its, ...garment === void 0 ? [] : hoodOf(garment)];
    return {
      garment,
      extra,
      hat: hat5,
      line: line3,
      view,
      mouth,
      // Up above a collar there is no room for his mouth under what is on his face, nor in his beard under the rim of a helmet, so that stays shut.
      isCovered: extra?.isSealed === true || mouth !== void 0 && (extra?.isOnMouth === true || mouth > (hat5?.view?.[2] ?? Infinity)),
      isSealed: extra?.isSealed === true || hat5?.isSealed === true,
      its,
      tall: reach(its),
      low: Math.max(0, ...its.map(([, y, , h]) => y + h)),
      top: all3.length === 0 ? void 0 : { tall: reach(all3), over: (from, to) => reach(all3, from, to), isOnEars: its.some(([x, y, , h]) => x < 0 && y + h > 3) }
    };
  });
  var [hatted, hatless] = [fitOf(true), fitOf(false)];
  var sleeves = [];
  var shoulders;
  var dress = (look = NOTHING, cap3 = 0) => {
    for (const key3 in dressed) delete dressed[key3];
    sleeves = [];
    shoulders = void 0;
    if (isSameLook(look, NOTHING)) return;
    const hasNightcap = look.hat === "nightcap";
    const gone = hasNightcap ? 0 : Math.min(1, cap3 / 0.8);
    const { garment, extra, hat: hat5, line: line3, view, mouth, isCovered, isSealed, its, tall, low, top } = (gone < 1 ? hatted : hatless)(look);
    Object.assign(dressed, { isCovered, isSealed, isTied: extra?.isTied === true, hasNightcap, ...view && { view }, ...mouth !== void 0 && { mouth } });
    let floor;
    dressed.arm = (x, y, isRight) => {
      const { length } = paint.parts;
      if (!isRight) floor = y;
      garment?.arm?.(x, y, isRight);
      if (paint.parts.length > length) sleeves.push([length, paint.parts.length - length]);
    };
    dressed.hang = (x, y, isRight) => drawnBy(() => garment?.arm?.(20, 20, isRight)).forEach(([left, top2, w, h, color]) => put(x + half((top2 - 20) * 1.25), y + (isRight ? left - 21 : 24 - left - w), half(h * 1.25), w, color));
    const { face: face2, over } = extra ?? {};
    if (face2 !== void 0) {
      dressed.beard = beardOf(face2);
      dressed.face = (left, y, gap3) => {
        const apart = Number.isInteger(gap3) ? gap3 : Math.round(left + gap3) - Math.round(left);
        lined(() => face2(staysOn(face2, Math.round(left), apart), Math.round(y), apart), line3);
      };
    }
    if (over !== void 0) dressed.over = () => over(paint.head[0], paint.head[1], floor ?? paint.head[1] + 8);
    const draw3 = (x, y) => {
      if (hat5 === void 0) return;
      const room = y + half(paint.drop);
      if (gone > 0) {
        within(x - 12, y - HEIGHT, x + 36, y, () => hat5.draw(x, y + Math.round(tall * gone)));
        within(x - 12, y, x + 36, y + Math.round(low * (1 - gone)), () => hat5.draw(x, y));
      } else if (room < tall) squash(x, y, its, room);
      else hat5.draw(x, y);
    };
    if (top !== void 0) dressed.hat = { x: 0, y: 0, draw: draw3, ...top };
    dressed.body = (x, y, h) => {
      const left = x + half(paint.origin);
      shoulders = [y + COLLAR2 + half(paint.drop), left, left + 24 + paint.wider];
      if (paint.lid !== void 0) floor = paint.lid;
      if (garment !== void 0) cutFor(x, () => garment.body(x, y, h));
      if (extra?.body !== void 0) cutFor(x, () => lined(() => extra.body?.(x, y, h), line3));
      const on = x + Math.round(paint.wider / 2);
      if (dressed.hat !== void 0) Object.assign(dressed.hat, { x: on, y });
      draw3(on, y);
      dressed.over?.();
    };
  };
  var sew = () => {
    if (shoulders === void 0) return;
    const [high, left, right] = shoulders;
    for (const [at5, count] of sleeves.reverse()) {
      const [x, y, w, h, color] = paint.parts[at5] ?? [0, HEIGHT, 0, 0, CLAY];
      const from = Math.max(x < left ? x : right, 0);
      const wide = (x < left ? left : x + w) - from;
      const long = Math.min(HEIGHT, high) - (y + h);
      if (long <= 0 || wide <= 0) continue;
      const more = [[from, y + h, wide, long, color]];
      const white = paint.parts.slice(at5, at5 + count).find((part) => part[4] === PAPER);
      if (color === LINE && white !== void 0) more.push([from + (x < left ? 0.5 : 0), y + h - 0.5, wide - 0.5, long + 0.5, PAPER]);
      const [stripe, next2] = paint.parts.slice(at5, at5 + count).filter((part) => part[2] === w && part[3] === 1);
      if (stripe !== void 0 && next2 !== void 0) {
        const apart = next2[1] - stripe[1];
        for (let row2 = next2[1] + apart; row2 < y + h + long; row2 += apart) if (row2 >= y + h) more.push([from, row2, wide, 1, stripe[4]]);
      }
      paint.parts.splice(at5 + count, 0, ...more);
    }
    sleeves = [];
  };

  // src/art/arrivals.ts
  var arc = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var along = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  var tallest = () => dressed.hat?.tall ?? 0;
  var hidden = () => 20 + tallest();
  var him = ({ down = 0, squash: squash3 = 0, arms = 0, wave: wave5 = 0, look = "open", ex = 0, ey = 0 } = {}) => {
    paint.drop += down;
    legs(12, 44);
    stub(8, 36 - arms + squash3);
    stub(35, 36 - arms - wave5 + squash3, true);
    body(12, 28 + squash3, 16 - squash3);
    eyes(16 + ex, 32 + squash3 + ey, look, 14);
    paint.drop -= down;
  };
  var popsUp = (t) => ({ down: hidden() * (1 - ease(t, 0, 7)) - 4 * arc(t, 5, 13), squash: 3 * arc(t, 12, 18) });
  var PEEKING = 11;
  var climbsUp = (t) => {
    const grip = 3 * ease(t, 0, 4) * (1 - along(t, 33, 36));
    if (t >= 9) {
      const hop = 3 * arc(t, 34, 43);
      const down = t < 32 ? hidden() - (hidden() - PEEKING) * ease(t, 9, 14) : PEEKING * (1 - ease(t, 32, 39)) - hop;
      const squash3 = 3 * arc(t, 42, 49) + 1.5 * arc(t, 28, 33);
      const [ex, look] = [t >= 16 && t < 22 ? -3 : t >= 24 && t < 30 ? 3 : 0, t >= 22 && t < 24 ? "shut" : "open"];
      if (t > 33) him({ down, squash: squash3, arms: hop, ex, look });
      else {
        paint.drop += down;
        body(12, 28 + squash3, 16 - squash3);
        eyes(16 + ex, 32 + squash3, look, 14);
        paint.drop -= down;
      }
    }
    if (grip > 0) [6, 37].forEach((x) => r(x, 48 - grip, 5, 3, HAND));
  };
  var dropsIn = (t) => {
    him({ down: t < 9 ? -50 * (1 - along(t, 0, 9) ** 2) : -5 * arc(t, 14, 22), squash: 6 * arc(t, 8, 15) + 2.5 * arc(t, 21, 27), arms: t < 9 ? 5 : 0, look: t >= 9 && t < 15 ? "shut" : "open" });
    const late2 = t - 9;
    if (late2 < 0 || late2 > 7) return;
    for (const side of [-1, 1]) {
      r(24 + side * (17 + late2 * 1.3) - 1, 46 - late2 * 0.35, late2 < 3 ? 2 : 1, late2 < 3 ? 2 : 1, LINE);
      r(24 + side * (14 + late2 * 0.7) - 1, 44 - late2 * 0.7, 1, 1, LINE);
    }
  };
  var switchesOn = (t) => {
    if (t < 8) {
      const wide = 2 + 30 * ease(t, 2, 7);
      return r(24 - wide / 2, 36, wide, 1, PAPER);
    }
    const open = ease(t, 8, 14);
    const [top, low] = [36 - (8 + tallest()) * open, 37 + 11 * open];
    within(-12, top, 84, low, () => him({ look: t < 21 || t >= 25 && t < 27 ? "shut" : "open" }));
    if (open < 1) [top, low - 1].forEach((y) => r(8, y, 32, 1, PAPER));
  };
  var comesInALift = (t) => {
    const up = ease(t, 0, 12) * (1 - ease(t, 44, 56));
    const [low, open] = [44 * (1 - up), ease(t, 18, 27)];
    const lift3 = (draw3) => {
      paint.drop += low;
      draw3();
      paint.drop -= low;
    };
    lift3(() => {
      r(2, 4, 44, 44, GRAY);
      r(5, 9, 38, 39, INK);
      r(20, paint.isCoarse ? 4 : 5, 8, paint.isCoarse ? 5 : 2, t < 13 ? RED : GREEN);
    });
    const door = Math.round(19 * (1 - open));
    if (door === 0) him({ look: t >= 29 && t < 31 ? "shut" : "open", arms: 4 * arc(t, 32, 42) });
    else within(5 + door, -20, 43 - door, 60, () => him());
    if (door > 0) {
      lift3(() => {
        r(5, 9, door, 39, PALE);
        r(43 - door, 9, door, 39, PALE);
        if (door > 2) [4 + door, 43 - door].forEach((x) => r(x, 9, 1, 39, LINE));
      });
    }
  };
  var popsUpAndWaves = (t) => {
    const up = ease(t, 13, 17) * (1 - ease(t, 34, 38));
    him({ ...popsUp(t), wave: up * (9 + 1.5 * Math.sin((t - 15) * 0.9)), look: up > 0.5 ? "happy" : "open" });
  };
  var springsUp = (t) => {
    const x = paint.isCoarse && t >= 33.75 ? 0 : (hidden() + 1) * Math.exp(-t / 12) * Math.cos(Math.PI * t / 7.5);
    const up = x < 0 ? Math.min(11, -x) : 0;
    if (up > 1) for (let y = 0; y < up + 1; y += 2) r(19 + y / 2 % 2 * 2, 47 - y, 8, 1, y % 4 === 0 ? GRAY : LINE);
    him({ down: t <= 7 && x > 0 ? x : -up, squash: t > 7 && x > 0 ? Math.min(6, x) : 0, arms: Math.min(6, up * 0.8), look: up > 5 ? "happy" : "open" });
  };
  var sprouts = (t) => {
    const down = hidden() * (1 - ease(t, 22, 31)) - 3 * arc(t, 28, 38);
    const squash3 = 2.5 * arc(t, 37, 43);
    const small3 = 1 - ease(t, 47, 53);
    if (t > 21) him({ down, squash: squash3, ey: t > 38 && t < 47 ? -2 : 0, look: t > 45 && t < 48 ? "shut" : "open" });
    const foot2 = t > 21 ? Math.min(48, 28 + squash3 - tallest() + down) : 48;
    const tall = 7 * ease(t, 0, 7) * small3;
    if (tall < 1) return;
    const sway = t > 12 && t < 23 ? Math.round(Math.sin(t * 0.9) * 1.2) : 0;
    r(23, foot2 - tall, 2, tall, GREEN);
    const wide = Math.round(5 * ease(t, 6, 12) * small3);
    if (wide < 1) return;
    r(23 - wide + sway, foot2 - tall - 1, wide, 2, MINT);
    r(25 + sway, foot2 - tall - 2, wide, 2, GREEN);
    if (wide > 3 && !paint.isCoarse) {
      r(22 - wide + sway, foot2 - tall - 2, 2, 2, MINT);
      r(24 + wide + sway, foot2 - tall - 3, 2, 2, GREEN);
    }
  };
  var SLABS = [[44, 48], [40, 44], [36, 40], [32, 36], [-20, 32]];
  var buildsUp = (t) => {
    if (t >= 27) return him({ squash: 2 * arc(t, 31, 37), look: t < 31 ? "shut" : "open" });
    SLABS.forEach(([top, low], i) => {
      const near3 = along(t, i * 5, i * 5 + 4);
      if (near3 === 0) return;
      const off = Math.round(-8 * (1 - near3 * near3));
      paint.drop += off;
      within(-12, top, 84, low, () => him({ look: "shut" }));
      paint.drop -= off;
    });
  };
  var BOX = { side: "#c49a66", lid: "#a5784a", print: "#8f6a41" };
  var isDelivered = (t) => {
    const up = 18 * ease(t, 0, 7) * (1 - ease(t, 42, 51));
    const rim2 = 48 - up;
    if (t >= 22) {
      const down = Math.round(hidden() * (1 - ease(t, 22, 29)) - 9 * ease(t, 26, 30) * (1 - ease(t, 42, 50)));
      const how = { down, squash: 2 * arc(t, 29, 35) + 2 * arc(t, 49, 55), look: t < 40 ? "happy" : "open" };
      if (up === 0) him(how);
      else {
        within(-12, -40, 84, Math.round(rim2) - down, () => him(how));
        dress();
      }
    }
    if (up === 0) return;
    const shake = t > 9 && t < 20 ? Math.round(Math.sin(t * 1.7) * 1.4) : 0;
    if (t >= 21) [3, 38].forEach((x) => r(x, rim2 - 1, 7, 2, BOX.lid));
    else r(9 + shake, rim2 - 1, 30, 1, BOX.lid);
    r(10 + shake, rim2, 28, up, BOX.side);
    r(10 + shake, rim2, 28, 2, BOX.lid);
    r(22 + shake, rim2, 4, 7, PAPER);
    r(14 + shake, rim2 + 11, 5, 1, BOX.print);
    r(14 + shake, rim2 + 13, 3, 1, BOX.print);
  };
  var LONG = 0.4;
  var ARRIVE = {
    id: "arrive",
    title: "Turning up",
    when: "When a session starts, or is switched on again",
    mayBeNone: true,
    without: "He is simply there.",
    turns: [
      { id: "climb", name: "Climbs up", lasts: 51, draw: climbsUp },
      { id: "drop", name: "Drops in", lasts: 29, still: 11, draw: dropsIn },
      { id: "switch", name: "Switches on", lasts: 30, still: 11, draw: switchesOn },
      { id: "lift", name: "Comes up in a lift", lasts: 58, still: 24, share: LONG, draw: comesInALift },
      { id: "wave", name: "Pops up and waves", lasts: 40, still: 23, draw: popsUpAndWaves },
      { id: "spring", name: "Springs up", lasts: 44, still: 8, draw: springsUp },
      { id: "sprout", name: "Sprouts", lasts: 55, still: 34, share: LONG, draw: sprouts },
      { id: "build", name: "Builds up", lasts: 39, still: 17, draw: buildsUp },
      { id: "parcel", name: "Is delivered", lasts: 57, still: 32, share: LONG, draw: isDelivered }
    ]
  };
  var ARRIVALS = ARRIVE.turns;
  var nextArrival = (last2, chosen = {}) => pickPlace(ARRIVE, chosen, typeof last2 === "number" ? ARRIVALS[last2]?.id : String(last2));
  var arrive = (which, t) => ARRIVALS[which]?.draw(t);

  // src/art/idles.ts
  var OWN = 20;
  var PINK = "#ee8fb4";
  var during = (t, from, to, soft3 = 4) => ease(t, from, from + soft3) - ease(t, to - soft3, to);
  var wave = (t, period) => Math.sin(t / period * Math.PI * 2);
  var isIn = (t, from, to) => t >= from && t < to;
  var him2 = ({ look = "open", ex = 0, ey = 0, left = 0, right = 0, squash: squash3 = 0, lean = 0, dx = 0, feet = [0, 0, 0, 0], slid = [0, 0, 0, 0], shoe, flat = 0, mouth } = {}) => {
    const { into: into2 } = paint;
    const at5 = (dx + lean) * into2;
    const give = Math.round(squash3 * into2);
    [4, 16].forEach((q3, side) => {
      const i = side * 3;
      const x = 12 + dx * into2 + q3 + Math.round((slid[i] ?? 0) * into2);
      const up = Math.round((feet[i] ?? 0) * into2);
      foot(x, 43, 5 - up);
      shoe?.(x, up);
    });
    const lies2 = flat * into2;
    const to = (stands, down) => stands + (down - stands) * lies2;
    const top = Math.round(to(28 + give, 40));
    if (lies2 > 0.5) [41, 45].forEach((y) => r(36 + at5, y, (lies2 - 0.5) * 12, 2, CLAY));
    if (!lies2) {
      if (left * into2 > 3) r(11 + at5, 39 - left * into2 + give, 2, left * into2 - 2, HAND);
      if (right * into2 > 3) r(35 + at5, 39 - right * into2 + give, 2, right * into2 - 2, HAND);
    }
    stub(8 + at5, to(36 - left * into2 + give, 44));
    stub(to(35, 29) + at5, to(36 - right * into2 + give, 44), true);
    body(12 + at5, top, Math.round(to(44, 48)) - top, !mouth?.[0]);
    if (mouth !== void 0 && dressed.isCovered !== true) {
      const [size, y] = mouth;
      r(24 - size / 2, dressed.mouth === void 0 ? y : 28 + give + dressed.mouth - size, size, size, INK);
    }
    if (look !== "none") eyes(16 + at5 + ex * into2, top + 4 - Math.round(2 * lies2) + ey * into2, into2 < 0.5 ? "open" : look, 14);
  };
  var thing = (draw3, away = 24) => {
    const { drop } = paint;
    paint.drop += away * (1 - paint.into);
    draw3();
    paint.drop = drop;
  };
  var mug = (x, y, t) => {
    times(2, (i) => {
      const u = (t + i * 8) % 16;
      if (u < 13 && y < 44) r(x + 1 + i * 2, y - 2 - u / 4, 1, 1, LINE);
    });
    const [left, top] = [Math.round(x), Math.round(y)];
    edge(left, top, 5, 5);
    edge(left + 5, top + 1, 1, 3);
    r(x, y, 5, 5, PAPER);
    r(x, y + 2, 5, 1, RED);
    r(x + 5, y + 1, 1, 3, PAPER);
  };
  var note = (x, y, isWhole3) => {
    r(x, y + 4, 3, 2, LINE);
    if (!isWhole3) return;
    r(x + 2, y, 1, 5, LINE);
    r(x + 3, y, 2, 1, LINE);
  };
  var turnedFace = (x, left, y, gap3) => {
    const { turned } = paint;
    within(x, 0, x + 24, 48, () => dressed.face?.(left + turned, y, gap3));
    const [from, to] = dressed.view ?? [0, 24];
    [left, left + gap3].forEach((eye) => {
      const at5 = eye + turned;
      if (at5 >= x + Math.max(1, from) && at5 <= x - 2 + Math.min(23, to)) r(at5, y, 2, 4, INK);
    });
  };
  var turning = (slide, pose = {}) => {
    const dx = Math.round((pose.dx ?? 0) * paint.into);
    const high = 32 + Math.round((pose.squash ?? 0) * paint.into);
    paint.turned = Math.round(slide);
    him2({ ...pose, look: "none" });
    turnedFace(12 + dx, 16 + dx, high, 14);
    paint.turned = 0;
  };
  var walking = (t, isWalking) => {
    const up = (side) => isWalking && Math.floor(t / 2) % 2 === side ? 2 : 0;
    return [up(0), up(1), up(0), up(1)];
  };
  var [SETS_OFF, IS_BACK] = [12, 85];
  var GLIDES = 0.78;
  var crossings = (free) => free > 0 ? 2 : 6;
  var crossing = (t, free) => {
    const all3 = Math.max(0, Math.min(IS_BACK - SETS_OFF, t - SETS_OFF)) / (IS_BACK - SETS_OFF) * crossings(free);
    const n = Math.min(crossings(free) - 1, Math.floor(all3));
    return [n, all3 - n];
  };
  var moonwalkAt = (t, free) => {
    const [n, p2] = crossing(t, free);
    const gone = ease(p2, 0, GLIDES);
    return -(free > 0 ? Math.min(140, 12 + free) : 7) * (n % 2 === 0 ? gone : 1 - gone);
  };
  var twinkle = (x, y, isBig) => {
    r(x, y, 1, 1, PAPER);
    if (!isBig) return;
    r(x - 2, y, 2, 1, GOLD);
    r(x + 1, y, 2, 1, GOLD);
    r(x, y - 2, 1, 2, GOLD);
    r(x, y + 1, 1, 2, GOLD);
  };
  var FELT = "#4a4a52";
  var fedora = (x, y) => {
    r(x + 5, y - 7, 6, 1, FELT);
    r(x + 13, y - 7, 6, 1, FELT);
    r(x + 4, y - 6, 16, 5, FELT);
    r(x + 11, y - 6, 2, 1, INK);
    r(x + 4, y - 3, 16, 2, INK);
    r(x - 2, y - 1, 28, 2, FELT);
    put(x - 2, y - 1, 6, 0.5, GRAY);
    put(x + 20, y - 1, 6, 0.5, GRAY);
  };
  var moonwalk = (t, free) => {
    const dx = moonwalkAt(t, free);
    const [n, p2] = crossing(t, free);
    const isOff = isIn(t, SETS_OFF, IS_BACK);
    const isGliding = isOff && p2 < GLIDES;
    const faces = n % 2 === 0 ? 1 : -1;
    const has = during(t, 2, 108, 5) * paint.into;
    const steps2 = Math.abs(dx) / (free > 0 ? 9 : 3);
    const slides = Math.floor(steps2) % 2;
    const by = steps2 % 1 < 0.5 ? 1 : -1;
    const foot2 = (side) => isGliding ? faces * (side === slides ? by : -by) : 0;
    const onToe = (side) => isGliding && side !== slides ? 1 : 0;
    const pose = during(t, IS_BACK, 110, 6);
    const right = 9 * pose;
    const squash3 = -2 * pose;
    const lean = isGliding ? faces * during(p2, 0, GLIDES, 0.12) : 0;
    const it = {
      dx,
      lean,
      right,
      squash: squash3,
      ex: isGliding ? 3 * faces : 0,
      ey: isIn(t, 3, 11) ? 3 : 0,
      look: pose > 0.35 ? "happy" : "open",
      feet: pose > 0.6 ? [1, 1, 1, 1] : [onToe(0), onToe(1), onToe(0), onToe(1)],
      slid: [foot2(0), foot2(1), foot2(0), foot2(1)],
      shoe: (x2, up) => {
        const high2 = Math.round(3 * has);
        if (high2 === 0) return;
        const toe = faces > 0 ? x2 : x2 - 1;
        if (high2 === 3) r(x2, 45 - up, 4, 1, PAPER);
        r(x2, 48 - Math.min(2, high2) - up, 4, 2, GRAY);
        r(toe, 47, 5, 1, INK);
        if (high2 === 3) r(faces > 0 ? x2 + 4 : x2 - 1, 46, 1, 1, PALE);
      }
    };
    const high = 30 * Math.max(0, 1 - (t - 1) / 10, (t - 96) / 10);
    const gone = Math.acos(2 * paint.into - 1) / Math.PI;
    const isBehind = gone > 0 && high <= 10;
    const wear2 = () => {
      if (dressed.hat !== void 0 || high >= 30) return;
      fedora(12 + Math.round((dx + lean) * paint.into), 28 + Math.round(squash3 * paint.into - high + (isBehind ? high + 9 : high - 30) * gone));
    };
    if (isBehind) wear2();
    const spin = isOff && free > 0 && p2 >= GLIDES ? (p2 - GLIDES) / (1 - GLIDES) : 0;
    if (spin > 0) turning((spin < 0.5 ? spin * 48 : (spin - 1) * 48) * faces * paint.into, it);
    else him2(it);
    if (!isBehind) wear2();
    const wide = Math.round(4 * has);
    if (wide === 0) return;
    const { into: into2 } = paint;
    const x = 41 - wide + Math.round((dx + lean) * into2);
    const y = 36 - Math.round(right * into2) + Math.round(squash3 * into2);
    edge(x, y - 1, wide, 5);
    r(x, y - 1, wide, 5, PAPER);
    if (wide < 4) return;
    const glint2 = Math.floor(t / 2);
    r(x + pick([0, 2, 1, 3], glint2), y + pick([0, 2, 3, 1], glint2), 1, 1, BLUE);
    r(x + pick([3, 1, 2, 0], glint2), y + pick([2, 0, 1, 3], glint2), 1, 1, GOLD);
    if (into2 === 1 && (isIn(t, 8, 11) || isIn(t, 92, 96))) twinkle(x + 3, y - 3, isIn(t, 9, 10) || isIn(t, 93, 95));
  };
  var [TRIPS, LANDS, GETS_UP, GOES_HOME] = [23, 32, 43, 80];
  var tripsFrom = (free) => free > 0 ? 2 : 15;
  var tripAt = (t, free) => {
    const from = tripsFrom(free);
    const far = free > 0 ? Math.min(70, 1 + free) : 4;
    const lurch = (free > 0 ? 8 : 5) * (1 - (1 - Math.max(0, Math.min(1, (t - TRIPS) / 7))) ** 2);
    const walked = 1 - (1 - Math.min(1, Math.max(0, t - from) / (TRIPS - from))) ** 1.2;
    return -(far * walked + lurch) * (1 - ease(t, GOES_HOME, 107));
  };
  var flatAt = (t) => {
    const fall = Math.max(0, Math.min(1, (t - LANDS + 4) / 4)) ** 2;
    const bounce = isIn(t, LANDS, LANDS + 3) ? 0.2 * Math.sin((t - LANDS) / 3 * Math.PI) : 0;
    return (fall - bounce) * (1 - ease(t, GETS_UP, GETS_UP + 7));
  };
  var trip = (t, free) => {
    const dx = tripAt(t, free);
    const isStumbling = isIn(t, TRIPS, LANDS - 2);
    const over = ease(t, TRIPS - 1, TRIPS + 3) - ease(t, LANDS - 3, LANDS);
    const flail = isStumbling ? 3 * wave(t, 2.5) * over : 0;
    const ex = isIn(t, 1, TRIPS) ? -3 : isIn(t, 54, 60) ? -3 : isIn(t, 61, 67) ? 3 : isIn(t, 69, 75) ? 3 : isIn(t, GOES_HOME - 1, 107) ? 3 : 0;
    if (t >= GOES_HOME) {
      ;
      [80, 91].forEach((from, i) => {
        const u = t - from;
        if (u > 0 && u < 14 && paint.into > 0.5) note(41 + dx * paint.into + i * 2 + wave(u, 9), 29 - u * 0.7, u > 1.5 && u < 12.5 && paint.into === 1);
      });
    }
    him2({
      dx,
      ex,
      ey: isStumbling ? 2 : isIn(t, 69, 75) ? 3 : isIn(t, 81, 105) ? -1 : 0,
      // He lies there for a moment before he opens his eyes.
      look: isIn(t, LANDS - 1, GETS_UP - 4) || isIn(t, 60, 61) || isIn(t, 67, 69) ? "shut" : isIn(t, 75, 79) ? "happy" : "open",
      lean: -3 * over,
      squash: 4 * over - 2 * during(t, 49, 55, 2),
      left: 9 * over + flail,
      right: 9 * over - flail,
      slid: [0, 0, 0, isStumbling ? -1 : 0],
      feet: isStumbling ? [0, 0, 3 - Math.floor(t) % 2 * 2, 3] : walking(t, isIn(t, tripsFrom(free), TRIPS) || isIn(t, 81, 106)),
      flat: flatAt(t)
    });
    if (isIn(t, LANDS, LANDS + 6) && paint.into === 1) {
      const u = (t - LANDS) / 6;
      const size = u > 0.6 ? 1 : 2;
      [[-1, 5, 3], [-1, 9, 7], [1, 5, 4], [1, 9, 8]].forEach(([side, out, up]) => r(24 + dx + side * (19 + out * u * 0.4) - (side < 0 ? size : 0), 45 - up * Math.sin(u * 2.4), size, size, LINE));
    }
  };
  var IDLES = [
    { id: "around", name: "Looks around", lasts: 36, still: 8, draw: (t) => him2({ ex: isIn(t, 3, 13) ? -3 : isIn(t, 17, 30) ? 3 : 0, look: isIn(t, 14, 16) ? "shut" : "open" }) },
    { id: "box", name: "Looks at the message box", lasts: 30, draw: (t) => him2({ ey: 3 * during(t, 2, 26), look: isIn(t, 13, 15) ? "shut" : "open" }) },
    {
      id: "yawn",
      name: "Yawns",
      lasts: 34,
      draw: (t) => {
        const open = during(t, 4, 26, 7);
        him2({ look: open > 0.25 ? "shut" : "open", squash: -1.6 * open, left: 2 * open, right: 2 * open, mouth: [Math.round(open * paint.into * 5), 37 - open * 1.5] });
      }
    },
    {
      id: "stretch",
      name: "Stretches",
      lasts: 36,
      draw: (t) => {
        const up = during(t, 3, 30, 8);
        him2({ look: up > 0.4 ? "shut" : "open", squash: -2.6 * up, left: 9 * up, right: 9 * up, lean: isIn(t, 13, 21) ? wave(t - 13, 8) : 0 });
      }
    },
    { id: "tap", name: "Taps his foot", lasts: 40, still: 18, draw: (t) => him2({ feet: [0, 0, 0, isIn(t, 4, 36) && Math.floor(t / 2) % 2 === 1 ? 2 : 0], ex: isIn(t, 12, 28) ? 2 : 0 }) },
    { id: "sway", name: "Sways", lasts: 48, still: 18, draw: (t) => him2({ lean: 2 * wave(t, 24), look: isIn(t, 6, 42) ? "shut" : "open" }) },
    {
      id: "hum",
      name: "Hums a tune",
      lasts: 56,
      still: 24,
      draw: (t) => {
        him2({ look: isIn(t, 5, 50) ? "shut" : "open", squash: isIn(t, 4, 50) ? Math.max(0, wave(t, 6)) : 0 });
        [6, 20, 34].forEach((from, i) => {
          const u = t - from;
          if (u > 0 && u < 20 && paint.into > 0.5) note(41 + i * 3 + wave(u, 12), 30 - u * 0.65, u > 1.5 && u < 18.5 && paint.into === 1);
        });
      }
    },
    { id: "wave", name: "Waves", lasts: 30, still: 16, draw: (t) => him2({ look: isIn(t, 4, 26) ? "happy" : "open", right: 7 * during(t, 2, 27) + (isIn(t, 6, 23) ? 2 * wave(t, 5) : 0) }) },
    {
      id: "coffee",
      name: "Has a coffee",
      lasts: 80,
      draw: (t) => {
        const has = during(t, 0, 78, 5);
        const sip = during(t, 18, 34, 6) + during(t, 50, 64, 6);
        him2({ look: sip > 0.7 ? "shut" : "open", right: sip - has });
        const x = 38 - sip * 14;
        const y = 48 - has * 13 - sip;
        thing(() => {
          mug(x, y, t);
          hand(x + 5, y + 1);
        });
      }
    },
    {
      id: "book",
      name: "Reads a little book",
      lasts: 100,
      draw: (t) => {
        const y = 49 - 9 * during(t, 0, 98, 6);
        him2({ ey: isIn(t, 2, 96) ? 1 : 0, ex: isIn(t, 2, 96) ? Math.round(wave(t, 26) * 2) : 0 });
        thing(() => {
          r(15, y - 1, 18, 9, RED);
          r(16, y - 1, 7.6, 8, PAPER);
          r(25, y - 1, 8, 8, PAPER);
          times(3, (i) => {
            r(17, y + 1 + i * 2, 5, 1, LINE);
            r(26, y + 1 + i * 2, pick([5, 4, 5], i), 1, LINE);
          });
          [34, 68].forEach((from) => {
            const u = ease(t, from, from + 7);
            if (u > 0 && u < 1) r(24 + Math.min(0, 8 - u * 16), y - 2, Math.abs(8 - u * 16), 9, PALE);
          });
          hand(12, y + 2);
          hand(32, y + 2);
        });
      }
    },
    {
      id: "butterfly",
      name: "Meets a butterfly",
      lasts: 100,
      draw: (t) => {
        const come = ease(t, 0, 34);
        const go = ease(t, 66, 98);
        const flutter = 2 * (1 - during(t, 30, 70));
        const tall = dressed.hat?.over(9, 14) ?? 0;
        const x = 66 - come * 43 - go * 26 + wave(t, 13) * flutter;
        const y = -7 + come * (31 - tall) - go * (33 - tall) + wave(t, 9) * flutter;
        const isResting = come >= 1 && go <= 0 && paint.into === 1;
        him2({ ex: isIn(t, 1, 97) && x > 34 ? 3 : 0, ey: isIn(t, 1, 97) ? -2 : 0, look: isIn(t, 46, 60) ? "happy" : "open" });
        const wing = Math.floor((t + 9 * (1 - paint.into)) / (isResting ? 6 : 1.5)) % 2 === 0 ? 2 : 1;
        thing(() => {
          r(x - wing, y, wing, 3, BLUE);
          r(x + 1, y, wing, 3, BLUE);
          r(x, y, 1, 4, PALE);
        }, -30);
      }
    },
    {
      id: "sit",
      name: "Sits down for a bit",
      lasts: 96,
      draw: (t) => {
        const down = Math.round(4 * during(t, 2, 92, 7) * paint.into);
        if (down === 0) return him2();
        legs(12, 44);
        stub(8, 35 + down);
        stub(35, 35 + down, true);
        body(12, Math.min(31, 28 + down), down === 4 ? 17 : 16);
        if (down === 4) {
          r(14, 46, 5, 2, HAND);
          r(29, 46, 5, 2, HAND);
        }
        eyes(16 + (isIn(t, 30, 50) ? -2 : isIn(t, 58, 74) ? 2 : 0) * paint.into, Math.min(35, 32 + down), "open", 14);
      }
    },
    {
      id: "stroll",
      name: "Goes for a little stroll",
      lasts: 84,
      still: 16,
      draw: (t) => {
        const dx = -12 * ease(t, 2, 28) + 12 * ease(t, 48, 74);
        const isWalking = isIn(t, 3, 27) || isIn(t, 49, 73);
        const step3 = paint.into < 1 && dx !== 0 ? Math.floor(paint.into * 8) % 2 : isWalking ? Math.floor(t / 2) % 2 : -1;
        const up = (side) => step3 === side ? 2 : 0;
        him2({ dx, ex: isIn(t, 1, 30) ? -3 : isIn(t, 46, 75) ? 3 : 0, feet: [up(0), up(1), up(0), up(1)] });
      }
    },
    {
      id: "sneeze",
      name: "Sneezes",
      lasts: 40,
      still: 21,
      draw: (t) => {
        const breath = ease(t, 3, 17) - ease(t, 17.5, 18.5);
        const burst2 = ease(t, 17.5, 18.5) - ease(t, 19, 23);
        him2({ look: isIn(t, 7, 23) || isIn(t, 28, 30) ? "shut" : "open", squash: -1.6 * breath + 3 * burst2, lean: -2 * breath + 2 * burst2 });
        if (isIn(t, 18, 27) && paint.into > 0.5 && dressed.isSealed !== true) times(4, (i) => r(40 + (t - 18) * (1 + i * 0.35), 36 + (i - 1.5) * (t - 17) * 0.4, 1, 1, PALE));
      }
    },
    {
      id: "balance",
      name: "Balances on one side",
      lasts: 56,
      draw: (t) => {
        const up = during(t, 3, 52, 6);
        him2({ feet: [3 * up, 3 * up, 0, 0], lean: 2 * up + during(t, 9, 46) * wave(t - 11, 11), left: 3 * up + up * wave(t, 11), right: 3 * up - up * wave(t, 11), ey: up > 0.5 ? 1 : 0 });
      }
    },
    {
      id: "ball",
      name: "Bounces a ball",
      lasts: 72,
      still: 39,
      draw: (t) => {
        const p2 = t % 9 / 9;
        const has = during(t, 0, 72, 4);
        const y = 45 - 13 * 4 * p2 * (1 - p2) * has;
        const isAt = isIn(t, 1, 71);
        him2({ ex: isAt ? 3 : 0, ey: isAt && y > 38 ? 2 : 0, right: (isIn(p2, 0.3, 0.7) ? 1 : -2) * has });
        thing(() => {
          const at5 = 3.5 * (1 - during(t, 0, 72, 2));
          r(42 + 14 * (1 - has), y + at5, 3, 3, RED);
          r(42 + 14 * (1 - has), y + at5, 1, 1, PINK);
        });
      }
    },
    {
      id: "sprout",
      name: "Watches a sprout grow",
      lasts: 110,
      still: 75,
      draw: (t) => {
        const tall = Math.round(9 * ease(t, 6, 60) * (1 - ease(t, 98, 109)) * paint.into);
        const isAt = isIn(t, 2, 108);
        const isGlad = isIn(t, 66, 90);
        him2({ ex: isGlad ? 2 : isAt ? 3 : 0, ey: isIn(t, 10, 60) ? 2 : isAt ? 1 : 0, look: isGlad ? "happy" : "open" });
        r(46, 48 - tall, 1, tall, GREEN);
        if (tall > 3) r(47, 48 - tall + 2, 2, 1, GREEN);
        if (tall > 5) r(44, 48 - tall + 4, 2, 1, GREEN);
        if (tall > 7) {
          r(45, 47 - tall, 3, 3, GOLD);
          r(46, 48 - tall, 1, 1, HAND);
        }
      }
    },
    {
      id: "music",
      name: "Listens to music",
      lasts: 84,
      draw: (t) => {
        const on = during(t, 0, 83, 8) * paint.into;
        const nod = isIn(t, 9, 74) ? Math.max(0, wave(t - 9, 7)) * 1.4 : 0;
        const y = 27 + Math.round(nod * paint.into) + 23 * (1 - on);
        const headphones2 = () => {
          r(12, y - 1, 24, 2, GRAY);
          r(10, y, 2, 4, GRAY);
          r(36, y, 2, 4, GRAY);
          r(9, y + 3, 4, 6, PALE);
          r(35, y + 3, 4, 6, PALE);
        };
        const { hat: hat5 } = dressed;
        const has = hat5?.isOnEars !== true;
        if (has && on < 1) headphones2();
        him2({ look: isIn(t, 7, 77) ? "shut" : "open", squash: nod, feet: [0, 0, 0, nod > 0.7 ? 1 : 0] });
        if (!has || on < 1) return;
        headphones2();
        hat5?.draw(hat5.x, hat5.y);
        dressed.over?.();
      }
    },
    {
      id: "leaf",
      name: "Catches a leaf on his head",
      lasts: 84,
      draw: (t) => {
        const fall = Math.min(1, t / 36);
        const slip3 = Math.max(ease(t, 58, 72), 1 - paint.into);
        const isDown = fall >= 1;
        const tall = dressed.hat?.over(11, 15) ?? 0;
        const side = dressed.hat === void 0 ? 1 : -1;
        him2({ ey: isIn(t, 1, 34) ? -2 : 0, ex: t < 34 ? Math.round(wave(t, 18) * 2) : isIn(t, 58, 80) ? 3 * side : 0, lean: isIn(t, 52, 60) ? wave(t, 4) : 0, look: isIn(t, 37, 40) ? "shut" : "open" });
        const x = 23 + slip3 * (side > 0 ? 18 : -20) + (isDown ? 0 : wave(t, 18) * 6 * (1 - slip3));
        const high = -3 + fall * (29 - tall);
        const y = high + slip3 * slip3 * (46 - high) + 4 * Math.max(ease(t, 74, 82), ease(slip3, 0.9, 1) * (paint.into < 1 ? 1 : 0));
        r(x, y, 4, 2, GOLD);
        r(x + 1, y - 1, 2, 1, GOLD);
      }
    },
    {
      id: "peek",
      name: "Hides, then peeks",
      lasts: 60,
      still: 36,
      draw: (t) => {
        const tall = dressed.hat?.tall ?? 0;
        const under = ((19 + tall) * during(t, 2, 56, 6) - (9 + tall) * during(t, 14, 46, 6)) * paint.into;
        paint.drop += under;
        him2({ ex: isIn(t, 18, 28) ? -3 : isIn(t, 31, 42) ? 3 : 0, look: isIn(t, 28, 31) ? "shut" : "open" });
        paint.drop -= under;
      }
    },
    {
      id: "scratch",
      name: "Scratches his head",
      lasts: 36,
      draw: (t) => him2({ right: 9 * during(t, 2, 32) + (isIn(t, 7, 27) ? 1.5 * wave(t, 3) : 0), ex: isIn(t, 5, 28) ? 2 : 0, ey: isIn(t, 5, 28) ? -2 : 0 })
    },
    {
      id: "turn",
      name: "Turns round",
      lasts: 60,
      draw: (t) => {
        const slide = (t < 8 ? ease(t, 2, 8) * 7 : t > 46 ? -7 * (1 - ease(t, 46, 53)) : 24) * paint.into;
        turning(slide, { lean: isIn(t, 14, 40) ? wave(t, 13) : 0 });
      }
    },
    {
      id: "bubble",
      name: "Blows a bubble",
      lasts: 60,
      still: 40,
      draw: (t) => {
        const size = Math.round((1 + 8 * ease(t, 8, 40)) * paint.into);
        const isPopped = t >= 42;
        const mouth = dressed.mouth === void 0 ? 40 : 26 + dressed.mouth;
        him2({ ey: isIn(t, 14, 42) ? 1 : 0, look: isIn(t, 42, 46) || isIn(t, 50, 52) ? "shut" : "open" });
        if (dressed.isSealed === true) return;
        if (isIn(t, 7, 42)) {
          r(24 - size / 2, mouth - size / 2, size, size, PINK);
          if (size > 4) r(24 - size / 2 + 1, mouth - size / 2 + 1, 1, 1, PAPER);
        } else if (isPopped && t < 47) times(4, (i) => r(23 + pick([-1, 1, -1, 1], i) * (t - 38), mouth - 1 + pick([-1, -1, 1, 1], i) * (t - 39) * 0.7, 1, 1, PINK));
      }
    },
    {
      id: "sweep",
      name: "Sweeps up",
      lasts: 80,
      draw: (t) => {
        const has = during(t, 0, 78, 6);
        const sweep3 = isIn(t, 10, 70) ? wave(t, 10) * 3 : 0;
        const y = 48 - 21 * has;
        const isAt = isIn(t, 2, 76);
        him2({ ex: isAt ? 3 : 0, ey: isAt ? 2 : 0, right: has });
        thing(() => {
          r(42 + sweep3 * 0.4, y, 1, 16, HAND);
          r(40 + sweep3, y + 16, 6, 2, GRAY);
          r(39 + sweep3, y + 18, 8, 3, GOLD);
          hand(39 + sweep3 * 0.3, y + 8);
        });
        if (isIn(t, 10, 66) && paint.into > 0.5) times(3, (i) => r(50 + i * 3 + (t + i * 5) % 10 * 0.6, 46 - (t + i * 3) % 10 * 0.3, 1, 1, LINE));
      }
    },
    { id: "moonwalk", name: "Moonwalks", lasts: 110, still: 94, draw: moonwalk, at: moonwalkAt },
    { id: "trip", name: "Trips over nothing", lasts: 110, still: 34, draw: trip, at: tripAt }
  ];
  var IDLE = { id: "idle", title: "Waiting for you", when: "Now and then, while there is nothing to do", mayBeNone: true, without: "He just stands there.", turns: IDLES };

  // src/art/minis.ts
  var COLLAR3 = 5;
  var hat2 = (low, ...rows2) => {
    const draw3 = picture(...rows2);
    return (x, top) => draw3(x - 1, top + low - rows2.length);
  };
  var clothes2 = (...rows2) => {
    const draw3 = picture(...rows2);
    return (x, top) => draw3(x, top + COLLAR3);
  };
  var SMALL_HATS = {
    santa: hat2(1, ".......rrr....", ".....rrrrrr...", "....rrrrr.ww..", "....rrrrr.ww..", "..wwwwwwwwww.."),
    year: hat2(1, ...smallYearBand(YEAR)),
    // The bobble has to stay closer to it than his.
    nightcap: hat2(2, "...bbbbbb.....", "..bbbbbbbbb...", ".bbbbbbbbbbb..", "bbbbbbbbbbbb..", "bbWWWWWWWWWWWW", "ww............", "ww............"),
    clock: hat2(1, "...rr....rr...", "....oooooo....", "...oWWkkWWo...", "...oWWWkWWo...", "....oooooo....")
  };
  var SUIT = clothes2("nnnWWWWWWnnn", "nnnnWrrWnnnn", "nnnnnrrnnnnn", "nnnnnrrnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var OPEN_SUIT = clothes2("nnnWWWWWWnnn", "nnnnWWWWnnnn", "nnnnnWWnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var SMALL_SLEEVES = { suit: sleeve("n") };
  var SMALL_CLOTHES = {
    suit: (x, top) => (dressed.isTied === true ? OPEN_SUIT : SUIT)(x, top),
    hivis: clothes2("LLyLxxxxLyLL", "LLyLLLLLLyLL", "yyyyyyyyyyyy", "LLyLLLLLLyLL", "LLyLLLLLLyLL", "LLyLLLLLLyLL"),
    sheriff: clothes2("TTThhhhTToTT", "TTThhhhToooT", "TTThhhhToToT", "TTThhhhTTTTT", "TTThhhhTTTTT", "TTThhhhTTTTT"),
    hawaii: clothes2("qqqqxxxxqqqq", "qWqqqqqqqoqq", "qqqqoqqqqqqq", "qqqqqqqWqqqq", "qqqqqqqqqqqq", "qqWqqqqqqoqq"),
    breton: clothes2("WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn"),
    christmas: clothes2("rrrrrrrrrrrr", "WrWrWrWrWrWr", "rrrrrrrrrrrr", "gggggggggggg", "rrrrrrrrrrrr", "rrrrrrrrrrrr"),
    football: clothes2("uuuuxxxxuuuu", "uuuWuWWWuuuu", "uuuWuWuWuuuu", "uuuWuWWWuuuu", "uuuuuuuuuuuu", "uuuuuuuuuuuu"),
    pyjamas: clothes2(...Array(6).fill("bpbpbppbpbpb"))
  };
  var COARSE_HATS = {
    year: (x, top) => {
      ;
      [0, 8].forEach((q3) => r(x + q3, top - 11, 4, 6, GOLD));
      r(x, top - 5, 12, 6, "#4d5162");
    },
    nightcap: (x, top) => {
      r(x + 2, top - 9, 8, 4, BLUE);
      r(x, top - 5, 12, 4, BLUE);
      r(x - 2, top - 5, 2, 8, BLUE);
      r(x - 2, top + 3, 2, 4, PAPER);
      r(x, top - 1, 12, 4, PAPER);
    },
    clock: (x, top) => {
      r(x, top - 5, 12, 6, GOLD);
      r(x + 4, top - 5, 4, 6, PAPER);
      [0, 8].forEach((q3) => r(x + q3, top - 9, 4, 4, RED));
    }
  };
  var wings = (...rows2) => {
    const [left, right] = [picture(...rows2), picture(...rows2.map((row2) => [...row2].reverse().join("")))];
    return (x, top) => onMini(x, top, () => {
      left(-(rows2[0]?.length ?? 0), 0);
      right(24, 0);
    });
  };
  var nose2 = (...rows2) => {
    const draw3 = picture(...rows2);
    return (eye, y) => draw3(eye + 4 - (rows2[0]?.length ?? 0) / 2, y + 1);
  };
  var SMALL_ACCESSORIES = {
    wings: { body: wings("ww...", "wwww.", "wwwww", ".wwww", ".wwww", "..www") },
    bat: { body: wings("v.....", "vv..vv", "vvvvvv", "vvvvvv", "vvvvvv", "v.vv.v", "..v..v") },
    redNose: { face: nose2("rr", "rr") }
  };
  var HEAD = 24;
  var gistOf = (draw3) => {
    const pieces = drawnBy(() => onMini(0, HEAD, draw3));
    const areas = /* @__PURE__ */ new Map();
    pieces.forEach(([, , w, h, color2]) => areas.set(color2, (areas.get(color2) ?? 0) + w * h));
    const [color = PAPER, other3 = color] = [...areas].sort(([, a], [, b]) => b - a).map(([one]) => one);
    return { color, other: other3, isHood: pieces.some(([, y]) => y < HEAD) };
  };
  var find2 = (list3, key3) => key3 !== void 0 && Object.hasOwn(list3, key3) ? list3[key3] : void 0;
  var worn = (look = {}) => {
    const [hatOf6, smallHat] = [find2(HATS, look.hat), find2(SMALL_HATS, look.hat)];
    const [clothesOf2, smallClothes] = [find2(CLOTHES, look.clothes), find2(SMALL_CLOTHES, look.clothes)];
    const [thing3, smallThing] = [find2(ACCESSORIES, look.accessory), find2(SMALL_ACCESSORIES, look.accessory)];
    if ([hatOf6, smallHat, clothesOf2, smallClothes, thing3, smallThing].every((one) => one === void 0)) return void 0;
    const arm = clothesOf2?.arm ?? find2(SMALL_SLEEVES, look.clothes);
    const line3 = lineAround(look.accessory, look.clothes, look.hat);
    return {
      arm: (x, y, isRight) => onMini(isRight ? x - 0.5 : x - 1, y, () => arm?.(0, 0, isRight)),
      side: (x, from, shoulder, isRight) => {
        if (arm === void 0 || from >= shoulder) return;
        const [, , , , color = LINE] = drawnBy(() => arm(0, 0, isRight)).findLast(([, , w, h]) => w === 3 && h >= 3) ?? [];
        const long = shoulder - from;
        put(x, from, 1, long, color === PAPER ? LINE : color);
        if (color === PAPER) put(isRight ? x : x + 0.5, from - 0.5, 0.5, long + 0.5, PAPER);
      },
      body: (x, top, hem) => {
        const tall = (hem - top) * 2;
        if (paint.isCoarse) {
          const gist = clothesOf2 === void 0 && smallClothes === void 0 ? void 0 : gistOf(() => smallClothes === void 0 ? clothesOf2?.body(0, 0, 18) : smallClothes(0, 0));
          if (gist?.isHood === true) {
            r(x, top - 3, 12, 5, gist.color);
            [0, 8].forEach((q3) => r(x + q3, top - 5, 4, 2, gist.color));
          }
          if (gist !== void 0) r(x + 4, top + COLLAR3, 4, 48 - top - COLLAR3, gist.isHood ? gist.other : gist.color);
          smallThing?.body?.(x, top);
          const coarseHat = find2(COARSE_HATS, look.hat) ?? smallHat;
          if (coarseHat !== void 0) coarseHat(x, top);
          else onMini(x, top, () => hatOf6?.draw(0, 0, 0));
          return;
        }
        const { isTied = false } = dressed;
        dressed.isTied = thing3?.isTied === true;
        if (smallClothes !== void 0) within(x, top, x + 12, hem, () => smallClothes(x, top));
        else onMini(x, top, () => clothesOf2?.body(0, 0, tall));
        dressed.isTied = isTied;
        if (smallThing !== void 0) smallThing.body?.(x, top);
        else onMini(x, top, () => lined(() => thing3?.body?.(0, 0, tall), line3));
        if (smallHat !== void 0) smallHat(x, top);
        else onMini(x, top, () => hatOf6?.draw(0, 0, 0));
        onMini(x, top, () => thing3?.over?.(0, 0, 8));
      },
      face: (eye, y) => {
        if (paint.isCoarse) return;
        if (smallThing !== void 0) smallThing.face?.(eye, y);
        else onMini(eye, y, () => lined(() => thing3?.face?.(0, 0, 14), line3));
      }
    };
  };
  var miniLegs = (x, stride = 0) => {
    if (paint.isCoarse) [1, 9].forEach((q3, i) => r(x + q3, 45, 4, stride === i + 1 ? 1 : 3, CLAY));
    else [2, 9].forEach((q3, i) => r(x + q3, 45, 3, stride === i + 1 ? 2 : 3, CLAY));
  };
  var ownHat = (x, top, color) => {
    r(x + 4, top - 4, 4, 2, color);
    if (paint.isCoarse) r(x, top - 2, 12, 4, color);
    else r(x + 2, top - 2, 8, 2, color);
  };

  // src/art/spent.ts
  var SPENT = {
    id: "spent",
    title: "Out of usage",
    when: "While your account has no usage left",
    turns: [
      // Each has a moment at which nothing moves, for its picture in the window.
      { id: "slump", name: "Asleep on his keyboard", still: 62 },
      { id: "nightcap", name: "Nightcap and cocoa", still: 20 },
      { id: "bar", name: "At the bar", isExtra: true, still: 116, isInApp: true }
    ]
  };
  var GLYPHS = {
    0: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    1: [".##.", "###.", ".##.", ".##.", ".##.", ".##.", "####"],
    2: [".##.", "#..#", "...#", "..#.", ".#..", "#...", "####"],
    3: ["###.", "...#", "...#", ".##.", "...#", "...#", "###."],
    4: ["#..#", "#..#", "#..#", "####", "...#", "...#", "...#"],
    5: ["####", "#...", "###.", "...#", "...#", "#..#", ".##."],
    6: [".##.", "#...", "#...", "###.", "#..#", "#..#", ".##."],
    7: ["####", "...#", "...#", "..#.", "..#.", ".#..", ".#.."],
    8: [".##.", "#..#", "#..#", ".##.", "#..#", "#..#", ".##."],
    9: [".##.", "#..#", "#..#", ".###", "...#", "...#", ".##."],
    ":": [".", ".", ".", "#", ".", "#", "."],
    A: [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    D: ["###.", "#..#", "#..#", "#..#", "#..#", "#..#", "###."],
    E: ["####", "#...", "#...", "###.", "#...", "#...", "####"],
    F: ["####", "#...", "#...", "###.", "#...", "#...", "#..."],
    H: ["#..#", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    N: ["#..#", "##.#", "##.#", "#.##", "#.##", "#..#", "#..#"],
    O: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    R: ["###.", "#..#", "#..#", "###.", "#.#.", "#..#", "#..#"],
    S: [".###", "#...", "#...", ".##.", "...#", "...#", "###."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#..#", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"]
  };
  var piecesOf2 = (rows2) => {
    const [wide, high] = [rows2[0]?.length ?? 0, rows2.length];
    const all3 = [];
    times(high, (y) => times(wide, (x) => times(high - y, (h) => times(wide - x, (w) => {
      if (rows2.slice(y, y + h + 1).every((row2) => !row2.slice(x, x + w + 1).includes("."))) all3.push([x, y, w + 1, h + 1]);
    }))));
    const left = new Set(rows2.flatMap((row2, y) => [...row2.matchAll(/#/g)].map(({ index }) => y * wide + index)));
    const its = ([x, y, w, h]) => [...left].filter((dot3) => dot3 % wide >= x && dot3 % wide < x + w && dot3 >= y * wide && dot3 < (y + h) * wide);
    const pieces = [];
    while (left.size > 0) {
      const best = all3.reduce((one, other3) => its(other3).length > its(one).length ? other3 : one);
      its(best).forEach((dot3) => left.delete(dot3));
      pieces.push(best);
    }
    return pieces;
  };
  var known = /* @__PURE__ */ new Map();
  var glyphOf = (letter4) => {
    const rows2 = GLYPHS[letter4] ?? [];
    const one = known.get(letter4) ?? { wide: rows2[0]?.length ?? 0, pieces: piecesOf2(rows2) };
    known.set(letter4, one);
    return one;
  };
  var TIME_WIDE = 21;
  var timeAt = (x, y, text, color) => {
    const glyphs = [...text].map(glyphOf);
    let left = x + Math.floor((TIME_WIDE - glyphs.reduce((sum, { wide }) => sum + wide + 1, -1)) / 2);
    glyphs.forEach(({ wide, pieces }) => {
      pieces.forEach(([a, b, w, h]) => put(left + a, y + b, w, h, color));
      left += wide + 1;
    });
  };
  var isTwelve = () => {
    try {
      return new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 === true;
    } catch {
      return false;
    }
  };
  var DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  var HOUR = 36e5;
  var untilText = (until, now, isTwelve3) => {
    const when = new Date(until);
    const left = until - now;
    if (left > 6 * 24 * HOUR) return `${Math.ceil(left / (24 * HOUR))}D`;
    if (left > 20 * HOUR) return DAYS[when.getDay()] ?? "";
    const hour = isTwelve3 ? when.getHours() % 12 || 12 : when.getHours();
    return `${hour}:${String(when.getMinutes()).padStart(2, "0")}`;
  };
  var CLOCK = { wide: 25, tall: 12 };
  var RINGS = 8;
  var RINGS_EVERY = 13;
  var QUIET = RINGS_EVERY + RINGS;
  var isRinging = (rung) => rung !== void 0 && rung < QUIET && rung % RINGS_EVERY < RINGS;
  var DIM = "#3a4742";
  var clock = ({ text, gone, up, rung }, x = 58) => {
    const { wide, tall } = CLOCK;
    const high = Math.round(tall * up);
    if (high <= 0) return;
    const rings2 = isRinging(rung);
    const beat = Math.floor((rung ?? 0) * 1.5) % 2;
    const [left, top] = [x + (rings2 ? beat / 2 : 0), 48 - high];
    const long = Math.round(TIME_WIDE * gone);
    if (paint.isCoarse) {
      r(x + 2, top - 4, 4, 4, LINE);
      r(x + 18, top - 4, 4, 4, LINE);
      r(x, top, 24, tall, PALE);
      r(x + 2, top + 4, 20, 4, INK);
      return r(x + 2, top + 4, Math.max(2, 20 * gone & ~1), 4, GOLD);
    }
    ;
    [4, wide - 8].forEach((q3, i) => put(left + q3, top - 1 - (rings2 && beat === i ? 0.5 : 0), 4, 1.5, GRAY));
    put(left, top, wide, tall, GRAY);
    put(left + 1, top + 1, wide - 2, tall - 2, INK);
    timeAt(left + 2, top + 2, text, PALE);
    put(left + 2, top + 10, TIME_WIDE, 1, DIM);
    if (long > 0) put(left + 2, top + 10, long, 1, GOLD);
    if (!rings2) return;
    const u = (rung ?? 0) % RINGS_EVERY / RINGS;
    [2, 5, wide - 6, wide - 3].forEach((q3, i) => put(x + q3 + half(i % 2 === 0 ? -u : u), top - 4 - half(2 * u), 1, 2, LINE));
  };

  // src/art/bar.ts
  var WOOD = "#8f5d3b";
  var LIGHT_WOOD = "#cfa468";
  var BAR = 40;
  var BAR_WIDE = 71;
  var lowered = (down, draw3) => {
    const { drop } = paint;
    paint.drop += down;
    draw3();
    paint.drop = drop;
  };
  var popUp = (p2) => 1 + 2.4 * (p2 - 1) ** 3 + 1.4 * (p2 - 1) ** 2;
  var ALL_THERE = 24;
  var LEAVES_BAR = 34;
  var LEAVES_IN = 44;
  var TOASTED = 25;
  var upBy = ({ t, rung = 0, leaving = 0 }, from, goes = LEAVES_BAR) => t < from ? 0 : popUp(Math.min(1, (t - from) / 5)) * (1 - ease(rung, goes, goes + 6)) * (1 - ease(leaving, 0, 0.7));
  var cocktail = (drink, wide) => (x, y) => {
    const deep = (wide - 1) / 2;
    times(deep, (j) => {
      r(x - deep + j, y - deep - 3 + j, wide - j * 2, 1, PALE);
      r(x - deep + j + 1, y - deep - 3 + j, wide - j * 2 - 2, 1, drink);
    });
    r(x, y - 3, 1, 2, PALE);
    r(x - 1, y - 1, 3, 1, PALE);
  };
  var umbrella = (x, y, color) => {
    put(x + 2, y - 9, 0.5, 3, WOOD);
    r(x, y - 9, 5, 1, color);
    r(x + 1, y - 10, 3, 1, color);
  };
  var beer = (x, y) => {
    edge(x - 2, y - 6, 4, 2);
    r(x + 2, y - 4, 1, 3, LINE);
    r(x - 2, y - 4, 4, 4, GOLD);
    r(x - 2, y - 6, 4, 2, PAPER);
  };
  var guest = ({ x, look, hat: hat5, ex, isShut: isShut3, isHappy, lift: lift3 }) => {
    const on = worn(look);
    const top = 33;
    const hem = top + 9;
    [2, 9].forEach((q3) => r(x + q3, hem - 1, 3, 3, CLAY));
    [[0, 0, 0], [12, 13, lift3]].forEach(([dx, sleeve5, up]) => {
      r(x + dx, top + 4 - up, 2, 2, CLAY);
      on?.arm(x + sleeve5, top + 4 - Math.round(up), dx > 0);
      on?.side(x + sleeve5, top + 6 - Math.round(up), top + 5, dx > 0);
    });
    miniCloud(x + 1, top, hem - top);
    if (on === void 0) ownHat(x + 1, top, hat5);
    else on.body(x + 1, top, hem);
    on?.face(x + 3 + ex, top + 2);
    [3, 10].forEach((q3) => {
      const eye = x + q3 + ex;
      if (isHappy) [-1, 0, 1].forEach((dx) => r(eye + dx, top + 2 + Math.abs(dx), 1, 1, INK));
      else if (isShut3) r(eye - (ex > 0 ? 1 : 0), top + 3, 2, 1, INK);
      else r(eye, top + 2, 1, 2, INK);
    });
  };
  var ROUND = 240;
  var SIPS = [[8, 22], [32, 44], [54, 66]];
  var SIPS_END = 72;
  var inRound = (t) => t < ALL_THERE ? -1 : (t - ALL_THERE) % ROUND;
  var isAtDrinks = (t) => t < ALL_THERE || inRound(t) < SIPS_END;
  var STILL_BAR = ALL_THERE + SIPS_END + 20;
  var atTheBar = (moment, [first, second], shown) => {
    const { t, rung = 0, leaving = 0 } = moment;
    const p2 = inRound(t);
    const w = 1 - ease(leaving, 0, 1);
    const sip = (i) => during(p2, SIPS[i]?.[0] ?? 0, SIPS[i]?.[1] ?? 1) * w * (1 - ease(rung, 0, 5));
    const cheers = during(rung, 6, 24, 4) * w;
    const [his2, its, other3] = [sip(0), sip(1), sip(2)];
    const isHappy = cheers > 0.3;
    paint.into = w;
    him2({ look: his2 > 0.6 ? "shut" : isHappy ? "happy" : "open", ex: isIn(p2, 34, 46) ? -2 : isIn(p2, 56, 68) ? 2 : 0, right: Math.max(his2, 4 * cheers) });
    paint.into = 1;
    [[-9, first, GOLD, its, 10], [43, second, GREEN, other3, 14]].forEach(([x, look, hat5, sips, from], i) => {
      const up2 = upBy(moment, from, LEAVES_BAR + 2 + i * 2);
      if (up2 <= 0) return;
      lowered(26 * (1 - up2), () => {
        r(x + 1, 44, 12, 4, LIGHT_WOOD);
        r(x + 1, 45, 12, 1, WOOD);
        guest({ x, look, hat: hat5, lift: Math.max(sips, 3 * cheers), isShut: sips > 0.6 || isIn(p2, 20 + i * 27, 22 + i * 27), isHappy, ex: isIn(p2, 10, 30) ? i === 0 ? 1 : -1 : 0 });
      });
    });
    const up = upBy(moment, 2);
    if (up <= 0) return;
    lowered(26 * (1 - up), () => {
      r(-12, BAR, BAR_WIDE, 1, LIGHT_WOOD);
      r(-12, BAR + 1, BAR_WIDE, 2, WOOD);
      [-10, 55].forEach((x) => r(x, BAR + 3, 2, 5, WOOD));
      const glass = (draw3, rests, mouth, sips, high) => draw3(Math.round(rests + (mouth - rests) * sips), Math.round(BAR - high * sips - 4 * cheers));
      glass((x, y) => {
        cocktail("#ee8fb4", 9)(x, y);
        umbrella(x, y, MINT);
        hand(x - 2, y - 3);
      }, 39, 25, his2, 1);
      glass((x, y) => {
        beer(x, y);
        r(x + 1, y - 3, 2, 2, HAND);
      }, 5, -1, its, 0);
      glass((x, y) => {
        cocktail(BLUE, 5)(x, y);
        r(x + 1, y - 2, 2, 2, HAND);
      }, 56, 50, other3, 0);
    });
    if (shown !== void 0) board(shown, rung);
  };
  var board = ({ text, gone, up }, rung) => {
    const high = Math.min(up, 1 - ease(rung, LEAVES_BAR, LEAVES_BAR + 6));
    if (high <= 0) return;
    lowered(20 * (1 - high), () => {
      ;
      [61, 80].forEach((x) => r(x, 45, 2, 3, WOOD));
      r(59, 33, 25, 13, WOOD);
      r(60, 34, 23, 11, INK);
      timeAt(61, 35, text, PAPER);
      r(61, 43, TIME_WIDE, 1, DIM);
      if (gone > 0) r(61, 43, TIME_WIDE * gone, 1, GOLD);
    });
  };

  // src/art/cases.ts
  var BLACK = "#0c1930";
  var TERM_GREEN = "#60e5dd";
  var TERM_GRAY = "#94add5";
  var DIM2 = "#2f4468";
  var sign = (x, y, rows2, color) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/#+/g)) put(x + run2.index, y + j, run2[0].length, 1, color);
  });
  var CROSS = ["##..##", ".####.", "..##..", ".####.", "##..##"];
  var TICK = [".......##", "......##.", "##...##..", ".##.##...", "..###....", "...#....."];
  var FAN = [[0, 2.4], [5, 7.4], [9.6, 12], [14.2, 16.6]].map(([near3, far]) => {
    const runs = [];
    for (let y = -17; y <= 2; y++) {
      let from;
      for (let x = -14; x <= 14; x++) {
        const [a, b] = [x + 0.5, y + 0.5];
        const d = Math.hypot(a, b);
        const isOn2 = d >= near3 && d < far && (near3 === 0 || Math.abs(a) <= -b + 0.5);
        if (isOn2) from ??= x;
        else if (from !== void 0) {
          runs.push([from, y, x - from]);
          from = void 0;
        }
      }
    }
    return runs;
  });
  var TRY = 35;
  var GOES_OUT = 18;
  var THROUGH = 1e6;
  var FULL = 12;
  var levelAt = (t) => {
    if (t >= THROUGH) return Math.min(4, 2 + Math.floor((t - THROUGH) / 3));
    const p2 = t % TRY;
    return p2 < 3 ? 1 : p2 < 9 ? 2 : p2 < GOES_OUT ? 3 : 1;
  };
  var signal = (x, y, w, h, t) => {
    r(x, y, w, h, INK);
    const [cx, cy] = [x + w / 2, y + Math.round(h / 2) + 7];
    FAN.forEach((runs, i) => runs.forEach(([a, b, c]) => r(cx + a, cy + b, c, 1, i < levelAt(t) ? BLUE : DIM2)));
    if (t < THROUGH) [[0, 0], [4, 0], [2, 2], [0, 4], [4, 4]].forEach(([a = 0, b = 0]) => r(cx + 7 + a, cy - 3 + b, 2, 2, RED));
  };
  var signalRest = (t) => t >= THROUGH ? THROUGH + FULL : Math.max(t, t - t % TRY + GOES_OUT);
  var LEANS = [18, 30];
  var SHRUGS = [53, 62];
  var isPeering = (t) => isIn(t % (4 * TRY), ...LEANS);
  var isAsking = (t) => isIn(t % (4 * TRY), ...SHRUGS);
  var trying = (t, screen2, leaving) => ({
    lean: 2 * during(t % (4 * TRY), ...LEANS, 3) * (1 - leaving),
    shrug: 4 * during(t % (4 * TRY), ...SHRUGS, 2) * (1 - leaving),
    ex: isAsking(t) ? -1 : screen2 >= THROUGH ? 0 : 2,
    look: screen2 >= THROUGH + 8 ? "happy" : "open"
  });
  var SHAKES = 45;
  var STOPS_SHAKING = 8;
  var EACH_WAY = 19;
  var shakeAt = (t) => -Math.sin(t / EACH_WAY * Math.PI * 2) * ease(t, 0, 5) * (1 - 0.35 * ease(t, 10, 26)) * (1 - ease(t, SHAKES - 13, SHAKES));
  var shaking = (turned, isAtDesk) => paint.isCoarse ? { lean: 0, ex: Math.round(isAtDesk ? 4 * Math.min(0, turned) : 2 * turned) } : { lean: 1.2 * turned, ex: Math.round(2.6 * turned - (isAtDesk ? 1.2 * Math.abs(turned) : 0)) };
  var goesOff = (x, y, w, h, u) => {
    if (u >= 1) return r(x, y, w, h, INK);
    const shut = Math.round((h / 2 - 1) * Math.min(1, u * 1.4));
    r(x, y, w, shut, INK);
    r(x, y + h - shut, w, shut, INK);
    if (u <= 0.7) return;
    r(x, y + h / 2 - 1, w, 2, INK);
    r(x + w / 2 - 24 * (1 - u), y + h / 2 - 1, 48 * (1 - u), 1, PALE);
  };
  var nightcap = (y, on) => {
    if (on <= 0 || dressed.hasNightcap === true) return;
    nightcapOn(12, y - Math.round(34 * (1 - ease(on, 0, 1))));
    dressed.over?.();
  };
  var NIGHT = 240;
  var SIPS2 = [40, 54];
  var NODS = [120, 136, 141, 143];
  var WIDE_AWAKE = 150;
  var isStirring = (t) => isIn(t % NIGHT, ...SIPS2) || isIn(t % NIGHT, NODS[0], NODS[3]);
  var goodnight = (t, comes3, cocoa, leaving, isWoken = false) => {
    const cap3 = dressed.hasNightcap === true ? 1 : comes3;
    const p2 = t % NIGHT;
    const has = ease(cocoa, 0, 1);
    const sip = during(p2, ...SIPS2, 5) * (1 - leaving);
    const nod = (ease(p2, NODS[0], NODS[1]) - ease(p2, NODS[2], NODS[3])) * (1 - leaving);
    const isSettling = leaving === 0 && cocoa > 0 && cocoa < 0.5;
    const squash3 = (isSettling ? 1 : 0) + 2.4 * nod;
    const isAwake = isWoken || cap3 < 1 || cocoa < 0.5 || leaving > 0 || isIn(p2, NODS[3] - 1, WIDE_AWAKE);
    const isShut3 = sip > 0.7 || nod > 0.6;
    him2({ squash: squash3, right: sip - has, look: isShut3 ? "shut" : isAwake ? "open" : "none", ey: cap3 < 1 ? -2 * (1 - ease(cap3, 0, 1)) : 0 });
    const y = 28 + Math.round(squash3);
    if (!isShut3 && !isAwake && clicked.him?.(16, y + 4, 14) !== true) {
      dressed.face?.(16, y + 4, 14);
      [16, 30].forEach((x) => paint.isBlinking ? r(x - 1, y + 6, 4, 1, INK) : r(x, y + 6, 2, 2, INK));
    }
    nightcap(y, cap3);
    if (has <= 0) return;
    const [a, b] = [38 - sip * 14, 48 - has * 13 - sip + nod];
    mug(a, b, t);
    hand(a + 5, b + 1);
  };
  var isGesturing = (scene3, t) => scene3 === "stuck" ? isPeering(t) || isAsking(t) : scene3 === "spent" && isStirring(t);
  var GIVES_OUT = 21.5;
  var NOTICED = [5, 20];
  var gaveOut = (u, hasFailed, hat5, isBlinking, worn3) => {
    const nudge = isIn(u, 5.5, 7) || isIn(u, 8.5, 10) ? 1 : 0;
    const shrug = during(u, 11.5, 18, 2);
    const isReaching = isIn(u, 4, 11);
    const top = 37 + Math.round(u < 1.5 ? -1 : -shrug);
    const lid = Math.round(13 - 12 * ease(u, 17.5, 21));
    if (paint.isCoarse) {
      r(17 + nudge, 45 - lid, 16, lid + 3, lid === 13 && hasFailed ? RED : GRAY);
      if (lid > 3) r(19 + nudge, 47 - lid, 12, lid - 3, BLACK);
      if (lid === 13 && hasFailed && !paint.isCoarsest) [[22, 36], [26, 36], [24, 38], [22, 40], [26, 40]].forEach(([x = 0, y = 0]) => r(x + 1 + nudge, y, 2, 2, RED));
    } else {
      r(17 + nudge, 45 - lid, 16, lid, GRAY);
      if (lid > 2) r(18 + nudge, 46 - lid, 14, lid - 2, BLACK);
      if (lid === 13 && hasFailed) sign(22 + nudge, 36, CROSS, RED);
      r(14 + nudge, 45, 20, 2, PALE);
      r(14 + nudge, 47, 20, 1, GRAY);
    }
    if (hasFailed) [1, 4].forEach((from, i) => {
      const v = (u - from) / 9;
      const size = v > 0.6 ? 1 : 2;
      if (v > 0 && v < 1) r(27 + i * 2 + Math.sin(v * 5) * 1.5, 30 - v * 9, size, size, LINE);
    });
    miniLegs(nudge);
    [
      [0, top + 4 - 3 * shrug],
      [12, top + 4 - (isReaching ? 3 : 3 * shrug)]
    ].forEach(([x = 0, y = 0]) => {
      r(x + nudge, y, 2, 2, CLAY);
      worn3?.arm((x > 0 ? 13 : 0) + nudge, Math.round(y), x > 0);
      worn3?.side((x > 0 ? 13 : 0) + nudge, Math.round(y) + 2, top + 5, x > 0);
    });
    miniCloud(1 + nudge, top, 46 - top);
    if (worn3 === void 0) ownHat(1 + nudge, top, hat5);
    worn3?.body(1 + nudge, top, 46);
    if (u < 11) {
      const [x, y] = isReaching ? [14, 38] : [13, 41];
      r(x + nudge, y, 2, 2, HAND);
      worn3?.arm(x + nudge, y, true);
    }
    const ex = u < 11 ? 1 : 0;
    worn3?.face(3 + ex + nudge, top + 2);
    miniEyes().map((q3) => paint.isCoarse ? q3 - ex : q3 - 1).forEach((q3) => shrug > 0.5 || isBlinking ? r(q3 + ex - (ex > 0 ? 1 : 0) + nudge, top + 3, 2, 1, INK) : r(q3 + ex + nudge, top + 2, 1, 2, INK));
  };
  var callDrops = (x, y, w, h, hasFailed) => {
    r(x, y, w, h, BLACK);
    if (hasFailed) sign(x + Math.floor(w / 2) - 3, y + Math.floor(h / 2) - 3, CROSS, RED);
  };
  var showsEnd = (how) => how === "stopped" ? 6 : 11;
  var leftOn = ({ t, drop, over, how }) => {
    const { drop: his2, isCoarse } = paint;
    paint.drop = drop;
    r(63, 23, 21, 17, GRAY);
    r(64, 24, 19, isCoarse ? 14 : 15, BLACK);
    r(71, 40, 5, 5, GRAY);
    r(67, 45, 13, 3, PALE);
    if (over === void 0 && isCoarse) {
      r(66, 26, 2, 2, TERM_GREEN);
      r(70, 26, 8, 2, PAPER);
      const last2 = Math.floor(t / 13);
      times(2, (j) => {
        const long = pick([12, 7, 10, 14, 6, 11, 8], last2 + j);
        r(66, 30 + j * 4, j === 1 ? Math.min(long, t % 13 * 1.6) : long, 2, (last2 + j) % 4 === 0 ? GOLD : TERM_GRAY);
      });
    } else if (over === void 0) {
      r(66, 26, 1, 1, TERM_GREEN);
      r(67, 27, 1, 1, TERM_GREEN);
      r(66, 28, 1, 1, TERM_GREEN);
      r(69, 27, 4, 1, PAPER);
      r(74, 27, 6, 1, PAPER);
      const last2 = Math.floor(t / 13);
      times(3, (j) => {
        const long = pick([12, 7, 10, 14, 6, 11, 8], last2 + j);
        const typed = j === 2 ? Math.min(long, t % 13 * 1.6) : long;
        r(66, 30 + j * 3, typed, 1, (last2 + j) % 4 === 0 ? GOLD : TERM_GRAY);
        if (j === 2) r(67 + typed, 29 + j * 3, 1, 2, TERM_GREEN);
      });
    } else if (how === "completed") sign(69, 29, TICK.map((row2) => row2.slice(0, Math.ceil(over * 4))), TERM_GREEN);
    else if (how === "failed") sign(70, 29, CROSS, RED);
    paint.drop = his2;
  };
  var mix = (a, b, p2) => a + (b - a) * p2;
  var half2 = (n) => Math.round(n * 2) / 2;
  var bump = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var soft = (x, y, w, h, color) => put(half2(x), half2(y), half2(x + w) - half2(x), half2(y + h) - half2(y), color);
  var through = (v, from, to) => {
    const i = Math.max(1, from.findIndex((at5, j) => j === from.length - 1 || j > 0 && v <= at5));
    const [a = 0, b = 1, c = 0, d = 1] = [from[i - 1], from[i], to[i - 1], to[i]];
    return mix(c, d, (v - a) / (b - a));
  };
  var bend = (draw3, cuts, toX, toY) => drawnBy(draw3).forEach(([x, y, w, h, color]) => {
    const edges = [x, ...w > 7 ? cuts.filter((at5) => at5 > x + 0.01 && at5 < x + w - 0.01) : [], x + w];
    let last2;
    const lay3 = () => {
      if (last2 !== void 0) put(last2[0], last2[1], last2[2] - last2[0], last2[3] - last2[1], color);
    };
    edges.slice(1).forEach((to, i) => {
      const from = edges[i] ?? to;
      const middle = (from + to) / 2;
      const left = half2(toX(from));
      const right = Math.max(left + 0.5, half2(toX(to)));
      const top = half2(toY(y, middle));
      const bottom = Math.max(top + 0.5, half2(toY(y + h, middle)));
      if (last2 !== void 0 && last2[1] === top && last2[3] === bottom) last2[2] = right;
      else {
        lay3();
        last2 = [left, top, right, bottom];
      }
    });
    lay3();
  });
  var LID = { left: 4, top: 0, wide: 40, tall: 19 };
  var SCREEN = { left: 6, top: 2, wide: 36, tall: 15 };
  var LAPTOP_HEIGHT = 26;
  var HOLLOW = 1.5;
  var seatOn = (flat) => mix(24, 37, flat);
  var softLaptop = (flat, dent, drop, page6) => {
    const most = Math.max(0, Math.min(1, flat));
    const seat = seatOn(flat) + drop;
    const wide = mix(20, 26, flat);
    const base3 = mix(23, 28, flat);
    const low = 48 - mix(5, 4, most) + drop;
    soft(24 - base3, low, base3 * 2, 3, PALE);
    soft(24 - base3, 48 + drop - mix(2, 1.5, most), base3 * 2, 4, GRAY);
    times(11, (i) => soft(24 + (i - 5) * (base3 - 3) / 5 - 1, low + 1, 2, 1, GRAY));
    const was = [4, 6, 42, 44];
    const is = [24 - wide, 26 - wide, 22 + wide, 24 + wide];
    const toX = (x) => through(x, was, is);
    const cuts = [wide - 1, 17, 15, 13, -13, -15, -17, 1 - wide].map((a) => through(24 - a, is, was));
    const riseAt = (x) => {
      const a = Math.abs(toX(x) - 24);
      return a < 13 ? 0 : a < 15 ? 0.3 : a < 17 ? 0.7 : 1;
    };
    const edge4 = mix(2, 1.5, most);
    const toY = (y, top) => through(y, [0, 2, 17, 19], [top, top + edge4, low - edge4, low]);
    bend(() => {
      r(LID.left, LID.top, LID.wide, LID.tall, GRAY);
      r(SCREEN.left, SCREEN.top, SCREEN.wide, SCREEN.tall, BLACK);
    }, cuts, toX, (y, x) => toY(y, seat - dent * riseAt(x) + (Math.abs(toX(x) - 24) > wide - 1 ? 1 : 0)));
    const give = dent * ease(flat, 0.05, 0.6);
    bend(page6, cuts, toX, (y, x) => toY(y, Math.max(seat, seatOn(0) + drop) - give * riseAt(x)));
  };
  var perched = (top, sit, air, look, ex, ey, arms, give) => {
    const { drop } = paint;
    paint.drop = drop + top - 48 - air;
    if (sit < 1) him2({ look, ex, ey, left: arms, right: arms, squash: give });
    else {
      const down = Math.round(sit) + give;
      stub(8, 36 + down - arms);
      stub(35, 36 + down - arms, true);
      body(12, 28 + down, 20 - down);
      r(14, 47, 5, 2, HAND);
      r(29, 47, 5, 2, HAND);
      eyes(16 + ex, 32 + down + ey, look, 14);
    }
    paint.drop = drop;
  };
  var ROUND2 = 45;
  var LANDS2 = 10;
  var SPRINGS = [15, 21];
  var SLIDES = [23, 35];
  var RESTS = 36;
  var sitsStill = (p2) => p2 >= RESTS;
  var canLookUp = (p2) => p2 >= SLIDES[0] + 1 && p2 <= RESTS - 1;
  var canGetOff = (p2) => p2 < 1.5 || p2 >= LANDS2 && p2 <= SPRINGS[0] || p2 >= SPRINGS[1];
  var LAST_PRESS = SLIDES[0];
  var belt = (draw3, dx) => drawnBy(draw3).forEach(([x, y, w, h, color]) => {
    const left = Math.max(SCREEN.left, x + half2(dx));
    const right = Math.min(SCREEN.left + SCREEN.wide, x + half2(dx) + w);
    if (right > left) put(left, y, right - left, h, color);
  });
  var batches = ({ n, p: p2, isLast }, line3) => {
    const [from, room] = [SCREEN.left + 2, SCREEN.wide - 4];
    const middle = SCREEN.top + SCREEN.tall / 2;
    const across = SCREEN.wide + 4;
    const batch = (which, pressed2) => () => times(4, (j) => drawnBy(() => line3(which, j, from, room)).forEach(([x, y, w, h, color]) => put(x, mix(SCREEN.top + 1 + j * 3.5 + y, middle, 0.92 * pressed2), w, h, color)));
    if (p2 < LANDS2) return belt(batch(n, ease(p2, 8.5, 10.5)), 0);
    const gone = isLast === true ? 0 : ease(p2, ...SLIDES);
    const settled3 = ease(p2, ...SPRINGS);
    const [long, thick] = [mix(room, 14, settled3), mix(6, 2, settled3)];
    belt(() => put(half2(from + (room - long) / 2), middle - thick / 2, half2(long), thick, CLAY), -across * gone);
    if (gone > 0) belt(batch(n + 1, 0), across * (1 - gone));
  };
  var compacting = (press3, line3, isCalled) => {
    const { p: p2, up, sat, isLast = false, isGlad = false, isLeaving = false } = press3;
    const isOn2 = up >= 1 && !isLeaving;
    const u = (p2 - 1.5) / 7;
    const arc9 = isOn2 && u > 0 && u < 1 ? 22 * u * (1 - u) : 0;
    const air = Math.max(0, arc9 - 3);
    const free = Math.min(1, air / 2);
    const settling = isLeaving ? 0 : 0.12 * bump(up, 0.6, 1) + 0.1 * bump(sat, 0, 1);
    const [upFrom, upTo] = SPRINGS;
    const flat = settling + (ease(p2, 7.5, 10.5) + 0.06 * bump(p2, 10, 13)) * (1 - ease(p2, upFrom, upTo)) - 0.06 * bump(p2, upTo - 1.5, upTo + 4) - 0.04 * free;
    const drop = LAPTOP_HEIGHT * (1 - ease(up, 0, 1));
    if (up > 0) softLaptop(flat, mix(HOLLOW, 4, Math.max(0, Math.min(1, flat))) * (1 - free), drop, () => batches(press3, line3));
    const isBreath = isOn2 && !isLast && (isIn(p2, 24, 27.5) || isIn(p2, 31, 34.5));
    const isSmiling = isGlad && isLast && p2 > upFrom + 1;
    const [ex, ey] = isCalled ? [-3, 0] : !isLeaving && !isOn2 ? [0, 3] : isLeaving || isLast ? [0, 0] : [isIn(p2, 25, 30.5) ? -3 : 0, isIn(p2, 18, RESTS) ? 2 : 0];
    const arms = arc9 > 2 || !isLeaving && isIn(up, 0.3, 1) ? 2 : 0;
    const give = isBreath || isOn2 && sat >= 1 && p2 < 1.5 && p2 > 0 ? 1 : 0;
    perched(Math.min(48, seatOn(flat) + drop), 3 * ease(sat, 0, 1) - Math.min(3, arc9), air, isSmiling ? "happy" : isOn2 && isIn(p2, 7.5, upFrom + 1) ? "shut" : "open", ex, ey, arms, give);
  };

  // src/art/mail.ts
  var isIn2 = (t, from, to) => t >= from && t < to;
  var mix2 = (from, to, p2) => from + (to - from) * p2;
  var during2 = (t, from, to, soft3) => ease(t, from, from + soft3) - ease(t, to - soft3, to);
  var isNodding = (t, from) => isIn2(t, from, from + 1.3) || isIn2(t, from + 2.6, from + 3.9);
  var WALL = "#223759";
  var half3 = (n) => Math.round(n * 2) / 2;
  var picture2 = (x, y, rows2, inks3) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/([^.])\1*/g)) put(half3(x) + run2.index, half3(y) + j, run2[0].length, 1, inks3[run2[1] ?? ""] ?? INK);
  });
  var LEVEL = ["........##", ".....####.", "..#######.", "########..", "..lllllll.", ".....llll.", "........ll"];
  var CLIMB = ["##........", ".####.....", ".l######..", "..l#######", "..ll####..", "..llll....", "...ll.....", "...ll.....", "....l....."];
  var DIVE = ["....#.....", "...##.....", "...##.....", "..####....", "..####ll..", "..##llllll", ".###llll..", ".####.....", "##........"];
  var plane = (x, y, rows2) => {
    rows2.forEach((row2, j) => {
      for (const run2 of row2.matchAll(/[^.]+/g)) edge(half3(x) + run2.index, half3(y) + j, run2[0].length, 1);
    });
    picture2(x, y, rows2, { "#": PAPER, l: LINE });
  };
  var LETS_GO = 4;
  var fliesFor = (place) => 7.5 + place * 1.2;
  var landsAt = ({ flies }) => LETS_GO + flies;
  var opensAt = (one) => landsAt(one) + (one.isDiving ? 2 : 1.5);
  var thrownFrom = ({ stub: [x, y] }, isRight) => [x + (isRight ? 8 : 0) - 9, y - 5];
  var flying = (one, place, room) => {
    const { t, from, isDiving, fallen: fallen2 = 0 } = one;
    const his2 = room * HELPER_WIDTH + LEFT;
    const start = [his2 + from[0], from[1]];
    const its = (room - 1 - place) * HELPER_WIDTH;
    const end = isDiving ? [its + INSET + 12, 50] : [its + INSET + 19, 25];
    const down = HEIGHT * fallen2 ** 2;
    if (t < LETS_GO) return plane(start[0] + ease(t, 2.6, 3.4), mix2(HEIGHT, start[1], ease(t, 0, 2.6)) + down, LEVEL);
    if (t >= landsAt(one)) return isDiving ? void 0 : plane(end[0], end[1] + down, LEVEL);
    const far = start[0] - end[0];
    const bend3 = Math.min(far / 2, 26);
    const drop = isDiving ? 24 : bend3;
    const spot = (p2) => {
      const gone = p2 * far;
      const lift3 = 15 * ease(gone, 0, bend3) * ease(far - gone, 0, drop);
      return [start[0] - gone + (1 - ease(p2, 0, 0.1)), start[1] + (end[1] - start[1]) * (far > 60 ? ease(gone, far - drop, far) : p2) - lift3];
    };
    const s = (t - LETS_GO) / one.flies;
    const [x, y] = spot(s);
    const slope = (spot(Math.min(1, s + 0.06))[1] - y) / (0.06 * far);
    plane(x, Math.max(0.5, y) + down, fallen2 > 0 || slope > 0.7 ? DIVE : slope < -0.7 ? CLIMB : LEVEL);
  };
  var READS = { page: 13, face: 14, nod: 6 };
  var READING_STILL = 5;
  var PUTS_AWAY = 9.5;
  var isHolding = ({ how, t }) => how === "page" && isIn2(t, 0, 12);
  var attends = ({ how, t }) => ({
    ey: how !== "page" ? 0 : t < 1 ? -1 : isIn2(t, 2, 7) ? 1 : 0,
    isNodding: how === "page" ? isIn2(t, 7, 8.2) || isIn2(t, 9.4, 10.6) : isNodding(t, how === "face" ? 6 : 1)
  });
  var holdsAt = ({ t }) => 41 - 3 * ease(t, 0, 1) * (1 - ease(t, PUTS_AWAY, 12));
  var heldPage = ({ t }) => {
    const open = ease(t, 0, 2);
    const high = Math.round(4 + 7 * open);
    const x = half3(19 - 5 * open);
    const y = half3(27 + 2 * open + 18 * ease(t, PUTS_AWAY, 12));
    edge(x, y, 10, high);
    put(x, y, 10, high, PAPER);
    if (open > 0.6) times(3, (i) => put(x + 2, y + 2 + i * 2.5, i === 2 ? 4 : 6, 1, LINE));
  };
  var hisFace = (x, y, { t }, frame3) => {
    const top = y + Math.round(11 * ease(t, 12, READS.face));
    within(x, top, x + 14, y + Math.round(11 * ease(t, 0, 1.5)), () => {
      r(x, y, 14, 11, WALL);
      const slide = Math.round(12 * (1 - ease(t, 0.5, 2.5)));
      if (paint.isCoarse) {
        r(x, y, 14, 11, frame3);
        r(x + 1 + slide, y + 3, 12 - slide, 8, CLAY);
        return [3, 9].forEach((q3) => r(x + q3 + slide, y + 7, 2, 2, frame3));
      }
      miniCloud(x + 1 + slide, y + 4, 8);
      r(x + 4 + slide, y + 6, 1, 2, INK);
      r(x + 9 + slide, y + 6, 1, 2, INK);
    });
  };
  var ARRIVES = 11.5;
  var TYPED = 9;
  var PUSHED = 10.5;
  var POPS = 17;
  var TAKEN = 15;
  var SENT = 16.5;
  var GOT = 21.5;
  var isLetter = ({ way }) => LETTER.turns.some(({ id }) => id === way);
  var messageOf = ({ way }) => MESSAGE.turns.find(({ id }) => id === way);
  var isThrown = (show3) => messageOf(show3)?.flies === true;
  var changesHands = ({ isGetting }) => isGetting ? POPS : PUSHED;
  var opens = ({ isGetting }) => isGetting ? GOT : SENT;
  var LEAST_READ = 10;
  var isReading = (show3) => isLetter(show3) && show3.age === opens(show3) && show3.away === void 0;
  var GOES = 5;
  var GONE = 7.7;
  var TUCKS = 3.4;
  var TUCKED = 7;
  var THINKS = 55;
  var THOUGHT = 2;
  var COMES = 4.2;
  var lastsFor = (show3) => messageOf(show3)?.lasts ?? opens(show3) + GONE;
  var stillAt = (show3) => messageOf(show3)?.holds ?? (show3.isGetting ? GOT : LETTER.turns.find(({ id }) => id === show3.way)?.holds ?? 0);
  var holdsWork = (show3) => isThrown(show3) ? 1 - ease(show3.t, lastsFor(show3) - 2, lastsFor(show3)) : show3.isOver === true ? show3.over : 1;
  var placeAt = (place, isRight) => isRight ? { ...place, middle: place.middle + 8, side: [37, place.side[1]] } : place;
  var OUT_OF_SIGHT = HEIGHT;
  var REAL = { "#": PAPER, "-": LINE, l: CLAY };
  var SEEN = { "#": "#a6bddb", "-": "#526e97", l: HAND };
  var LETTERS = [
    ["#########", "#-#####-#", "##-lll-##", "###lll###", "#########", "---------"],
    ["###########", "#-#######-#", "##-#####-##", "###-lll-###", "####lll####", "###########", "-----------"],
    ["#############", "#-#########-#", "##-#######-##", "###-#####-###", "####-lll-####", "#####lll#####", "#############", "-------------"],
    ["###############", "#-###########-#", "##-#########-##", "###--#####--###", "#####-lll-#####", "######lll######", "######lll######", "###############", "---------------"]
  ];
  var NOTE = ["##########", "#------###", "##########", "#----##ll#", "#######ll#", "----------"];
  var letter = (x, y) => {
    edge(half3(x), half3(y), 15, 9);
    picture2(x, y, LETTERS[3], REAL);
  };
  var behind = ([x, y, w, h], draw3) => within(x, y, x + w, y + h, draw3);
  var letterAt = (cx, cy, near3, [x, y, w, h]) => {
    const rows2 = LETTERS[near3 < 0.2 ? 0 : near3 < 0.5 ? 1 : near3 < 0.8 ? 2 : 3] ?? LETTERS[3];
    const [wide, high] = [rows2[0]?.length ?? 0, rows2.length];
    const [left, top] = [half3(cx - wide / 2), half3(cy - high / 2)];
    if (near3 >= 0.8) return letter(left, top);
    within(-LEFT, 0, x - 2, HEIGHT, () => {
      edge(left, top, wide, high);
      picture2(left, top, rows2, REAL);
    });
    within(x - 2, 0, x + w, y + h, () => picture2(left, top, rows2, SEEN));
  };
  var page = (x, y, wide, high) => {
    const [left, top, across, tall] = [half3(x), half3(y), Math.round(wide), Math.round(high)];
    edge(left, top, across, tall);
    put(left, top, across, tall, PAPER);
    put(left, top + tall - 1, across, 1, LINE);
    times(Math.floor((tall - 4) / 3), (i) => put(left + 2, top + 2 + i * 3, across - (i % 2 === 0 ? 6 : 8), 1, LINE));
    if (tall > 9) put(left + across - 6, top + tall - 5, 3, 3, CLAY);
  };
  var SMALL = { wide: 16, body: 11, high: 14 };
  var other = ([gx, gy, , gh], { x, down = 0, ex = 0, ey = 0, look = "open", step: step3 = -1, wave: wave5 = 0, busy = 0 }) => {
    const left = Math.round(gx + x);
    const top = Math.round(gy + gh - SMALL.high + down);
    [2, 11].forEach((q3, i) => r(left + q3, top + SMALL.body, 3, 3 - (step3 === i ? 1 : 0), HAND));
    if (busy < 1) r(left - 3, top + 5, 3, 3, CLAY);
    if (busy < 2) r(left + SMALL.wide, top + 5 - wave5, 3, 3, CLAY);
    r(left + 5, top, 6, 1, CLAY);
    r(left + 2, top + 1, 12, 1, CLAY);
    r(left, top + 2, SMALL.wide, SMALL.body - 3, CLAY);
    r(left + 2, top + SMALL.body - 1, 12, 1, HAND);
    if (!paint.isCoarse) promptMark(left + 6, top + 7, 0.5);
    [3, 12].forEach((q3) => {
      const at5 = left + q3 + ex;
      if (look === "open") return r(at5, top + 3 + ey, 1, 3, INK);
      if (look === "shut") return r(at5 - 1, top + 4, 3, 1, INK);
      r(at5 - 1, top + 4, 1, 1, INK);
      r(at5, top + 3, 1, 1, INK);
      r(at5 + 1, top + 4, 1, 1, INK);
    });
  };
  var stepping = (u, ...walks) => walks.some(([from, to]) => isIn2(u, from, to)) ? Math.floor(u / 1.2) % 2 : -1;
  var reads = ([gx, gy, , gh], x, down, open) => {
    const top = gy + gh - 7 + down;
    const left = Math.round(gx + x) + 3;
    const fold2 = Math.round(top + NOTE.length * (1 - open));
    within(gx, 0, WIDTH, fold2, () => picture2(left, top, LETTERS[0], SEEN));
    within(gx, fold2, WIDTH, HEIGHT, () => picture2(left, top, NOTE, SEEN));
    [1, 13].forEach((q3) => r(gx + x + q3, top + 1, 2, 2, HAND));
  };
  var middleOf = ([, , w]) => Math.round((w - SMALL.wide) / 2) + 1;
  var asideOf = ([, , w]) => w - SMALL.wide - 5;
  var heldBy = ([gx, gy, , gh], x, down) => [gx + x - 4, gy + gh - 7 + down];
  var ALONG = 12;
  var BACK = 1.2;
  var LOOKS_UP = 11;
  var following = (read, wide, lines) => {
    const page6 = ALONG * lines;
    const p2 = read % (5 * page6 + 2 * LOOKS_UP);
    const looks = (from) => during2(p2, from, from + LOOKS_UP, BACK);
    const up = looks(2 * page6) + looks(5 * page6 + LOOKS_UP);
    const q3 = p2 < 2 * page6 ? p2 : Math.min(5 * page6, Math.max(2 * page6, p2 - LOOKS_UP));
    const line3 = Math.floor(q3 / ALONG) % lines;
    const back = ease(q3 % ALONG, ALONG - BACK, ALONG);
    return { along: Math.min(wide, Math.floor(q3 % ALONG / (ALONG - BACK) * (wide + 1))) * (1 - back), down: mix2(line3, (line3 + 1) % lines, back), up };
  };
  var BLINKS = [16, 40, 43, 96, 122, 166];
  var isShut = (read) => BLINKS.some((at5) => isIn2(read % 187, at5, at5 + 2));
  var waiting = (read) => {
    const p2 = read % 187;
    return { ex: -1, ey: isIn2(p2, 64, 78) || isIn2(p2, 140, 150) ? 1 : 0, look: isShut(read) ? "shut" : "open", step: stepping(p2, [108, 112.8]) };
  };
  var studying = (read, g) => {
    const { along: along4, down, up } = following(read, 2, 2);
    const stays = 1 - ease(g, 0, 1);
    return { ex: mix2(along4 - 1, -2, up) * stays, ey: down * (1 - up) * stays, look: g > 0 ? "happy" : isShut(read) ? "shut" : "open", busy: 2 };
  };
  var watching = (u, from, g) => ({
    // A smile is wider than an open eye, and there is just room for it this far to the side.
    ex: 2 * ease(u, from, from + 1) - ease(g, 0, 0.6) - ease(g, GOES, GONE),
    ey: 0,
    isAside: false,
    look: isIn2(g, 0.6, GONE) ? "happy" : void 0,
    lift: 0
  });
  var says = (g) => ({ ex: -1, look: "happy", wave: (3 + Math.sin(g * 1.8)) * during2(g, 0, GOES + 1, 1) });
  var hops = (g) => 2 * Math.sin(Math.min(1, g / 3) * Math.PI);
  var thoughtOf = (read, g, away) => ({
    t: Math.max(0, read - THINKS),
    size: Math.max(0, Math.min(1, (read - THINKS) / THOUGHT, 1 - g / THOUGHT, 1 - away / 0.4))
  });
  var towards = (rest, [x, y], p2) => {
    const from = rest ?? [x, OUT_OF_SIGHT];
    return p2 <= 0 ? rest === void 0 ? OUT_OF_SIGHT : 0 : [mix2(from[0], x, p2), mix2(from[1], y, p2)];
  };
  var lowOf = (one) => typeof one === "number" ? one : OUT_OF_SIGHT;
  var goesAway = (away) => ({
    drops: OUT_OF_SIGHT * Math.min(1, away / 0.55) ** 2,
    leaves: ease(away, 0, 0.6),
    slackens: 1 - ease(away, 0, 0.45),
    returns: ease(away, 0.5, 1)
  });
  var letsGo = (one, away) => {
    const { drops, returns } = goesAway(away);
    if (away === 0) return one;
    if (typeof one === "number") return one * (1 - returns);
    return drops < OUT_OF_SIGHT ? [one[0], one[1] + drops] : OUT_OF_SIGHT * (1 - returns);
  };
  var rounded = (i, tall) => Math.sqrt(Math.max(0, 1 - ((i + 0.5) / (tall / 2) - 1) ** 2));
  var TALL = 17;
  var bulge = ([x], y, far) => times(TALL, (i) => {
    const e = Math.round(far * rounded(i, TALL));
    if (e < 1) return;
    r(x - 2 - e, y - TALL / 2 + i, 2, 1, GRAY);
    r(x - e, y - TALL / 2 + i, e, 1, WALL);
  });
  var GIVES = "#48658f";
  var SHINES = "#b0c9ed";
  var pocket = ([x], y, far) => times(TALL, (i) => {
    const e = Math.round(far * rounded(i, TALL));
    if (e < 1) return;
    const top = y - TALL / 2 + i;
    r(x - 2, top, e + 1, 1, GIVES);
    r(x - 1 + e, top, 2, 1, GRAY);
    if (i < TALL / 2 && e > 2) r(x - 2 + e, top, 1, 1, SHINES);
  });
  var wobble = (since) => since < 0 || since > 4.5 ? 0 : 4 * Math.abs(Math.cos(since * 1.5)) * (1 - since / 4.5);
  var popping = (u, from, g) => {
    const p2 = Math.max(0, Math.min(1, (u - from) / 3)) - 1;
    return 16 * (ease(g, GOES, GONE) - (2.4 * p2 ** 3 + 1.4 * p2 ** 2));
  };
  var pushesIn = ({ u, g, read, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway(away);
    const push = ease(u, 6, PUSHED);
    const down = popping(u, 0.2, g) + 16 * leaves - hops(g);
    const x = asideOf(glass);
    const cy = side[1] + 4.5;
    const rises = (HEIGHT - side[1]) * (1 - ease(u, 3.2, 5.6));
    const cx = mix2(side[0], gx - 6, push) + 7.5;
    const holding = [Math.min(side[0] - 1, cx - 9.5), side[1] + 3 + rises];
    const right = u < 3.2 ? OUT_OF_SIGHT * ease(u, 1.4, 3.2) : u < PUSHED - 1 ? holding : towards(hands[1], holding, 1 - ease(u, PUSHED - 1, PUSHED + 1.5));
    return {
      ...watching(u, 5, g),
      thought: thoughtOf(read, g, away),
      low: [0, lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, { x, down, ...u < TAKEN ? { ex: -1, look: isIn2(u, 2.6, 5.6) ? "happy" : "open", busy: u > PUSHED + 2 ? 1 : 0 } : studying(read, g) });
        if (u >= TAKEN) reads(glass, x, down, ease(u, TAKEN, SENT));
      },
      front: () => {
        if (isIn2(u, 3.2, PUSHED)) {
          pocket(glass, cy, Math.max(0, cx + 9.5 - gx) * ease(u, 5.5, 8) * slackens);
          letterAt(cx, cy + rises + drops, 1, glass);
        } else if (u >= PUSHED) {
          bulge(glass, cy, wobble(u - PUSHED) * slackens);
          const takes = ease(u, PUSHED + 0.5, PUSHED + 3);
          const brings = ease(u, PUSHED + 3, TAKEN);
          const [hx, hy] = heldBy(glass, x, down);
          if (u < TAKEN) behind(glass, () => letterAt(mix2(mix2(gx + 5, hx, takes), gx + x + 7.5, brings), mix2(cy, hy, takes) + 3 * brings + 30 * leaves, 0.75 * (1 - takes), glass));
        }
        holds(letsGo(right, away));
      }
    };
  };
  var holds = (one) => {
    if (typeof one !== "number") hand(one[0], one[1]);
  };
  var tucked = (g) => (HEIGHT + 4) * ease(g, TUCKS, TUCKED);
  var comesUp = (g) => OUT_OF_SIGHT * (1 - ease(g, TUCKED, TUCKED + 2));
  var comesThrough = ({ u, read, g, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway(away);
    const down = popping(u, 6, g) + 16 * leaves - hops(g);
    const tries = 4 * during2(u, 11.6, 13, 0.7);
    const push = ease(u, 13, POPS);
    const x = mix2(asideOf(glass), 11, ease(u, 10.6, 11.8)) - 5 * push + (middleOf(glass) - 4) * ease(u, POPS + 0.5, POPS + 3);
    const cy = side[1] + 4.5;
    const [hx, hy] = heldBy(glass, x, down);
    const hop = ease(u, POPS, POPS + 1.8);
    const at5 = mix2(gx - 9, side[0], hop);
    const { along: along4, down: line3, up } = following(read, 2, 3);
    const y = side[1] - 3 * Math.sin(hop * Math.PI) + 2 * up + tucked(g);
    const right = g < TUCKED ? towards(hands[1], [at5 - 2, y + 3], ease(u, POPS - 2.5, POPS)) : comesUp(g);
    const starts = ease(u, POPS + 3, GOT) * (1 - ease(g, 0, 1));
    return {
      ex: (ease(u, 8.6, 9.4) + ease(u, 11.2, 12)) * (1 - ease(g, GOES, GONE)) - (2 - along4) * (1 - up) * starts,
      ey: line3 * (1 - up) * starts,
      isAside: false,
      look: isIn2(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf(read, g, away),
      low: [0, lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down,
          ...u < GOT ? { ex: -1, look: isIn2(u, 8.8, 10.8) ? "happy" : "open", step: stepping(u, [10.6, 11.8], [13.5, 16.5], [POPS + 0.5, POPS + 3]) } : g === 0 ? waiting(read) : says(g)
        });
      },
      front: () => {
        if (u < POPS) {
          const cx = hx - tries * 0.5 - 7 * push;
          const mid = mix2(hy, cy, ease(u, 10.8, 12));
          const near3 = 0.75 * push;
          const from = cx - (near3 < 0.2 ? 4.5 : near3 < 0.5 ? 5.5 : 6.5);
          bulge(glass, cy, Math.max(tries * 0.7, push > 0 ? gx - from + 2 : 0) * slackens);
          within(gx - 40, gy, gx + gw, gy + gh, () => letterAt(cx + (push > 0 ? 24 * leaves : 0), mid + 24 * leaves, near3, [gx - 40, gy, gw + 40, gh]));
          behind(glass, () => r(cx + 3 * near3 + 3, mid + 24 * leaves, 3, 2, HAND));
        } else {
          bulge(glass, cy, wobble(u - POPS) * 1.5 * slackens);
          const open = ease(u, POPS + 2, POPS + 4);
          if (open === 0) letter(at5, y + drops);
          else if (g < TUCKED) page(at5, y - 3 * open + drops, 15, 9 + 6 * open);
        }
        holds(letsGo(right, away));
      }
    };
  };
  var lapOf = ({ middle, eyes: high }) => [middle - 8, high + 5];
  var reach2 = ([gx, , gw], x, at5, y) => within(-LEFT, 0, gx + gw, HEIGHT, () => {
    r(at5, y, Math.max(0, gx + x - at5), 3, CLAY);
    r(at5, y, 3, 3, HAND);
  });
  var frontOf = ({ glass, pass }) => Math.max(2, pass[0] + 17 - glass[0]);
  var walking2 = (glass, u, from, g) => mix2(glass[2] + (g === 0 ? 10 : 4), middleOf(glass), ease(u, from, from + 3.4) - ease(g, GOES, GONE + 0.5));
  var isTaken = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway(away);
    const near3 = ease(u, 5.6, 8) - ease(u, PUSHED + 0.5, PUSHED + 4);
    const x = walking2(glass, u, 0, g) + (frontOf(place) - middleOf(glass)) * near3 + (gw + 12) * leaves;
    const isReaching = isIn2(u, 7.4, PUSHED + 2.6);
    const [lx, ly] = lapOf(place);
    const offer = ease(u, 5.5, 8);
    const at5 = mix2(lx, pass[0], offer);
    const y = mix2(ly, pass[1], offer) + (HEIGHT - ly) * (1 - ease(u, 3.4, 5.4));
    const stub3 = Math.min(gy + gh - 6, pass[1] + 1);
    const fetches = OUT_OF_SIGHT * ease(u, 1.6, 3.4);
    const left = u < 3.4 ? fetches : towards(hands[0], [at5 - 2, y + 3], 1 - ease(u, PUSHED, PUSHED + 2.5));
    const right = u < 3.4 ? fetches : towards(hands[1], [Math.min(at5, lx + 2) + 13, y + 3], 1 - ease(u, 6, 8.4));
    return {
      ...watching(u, 5.4, g),
      ey: isIn2(u, 3.6, 5.4) ? 1 : 0,
      thought: thoughtOf(read, g, away),
      low: [lowOf(letsGo(left, away)), lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down: -hops(g),
          ...u < TAKEN ? { ex: away === 0 ? -1 : 0, look: isIn2(u, 3.4, 5.6) ? "happy" : "open", busy: isReaching || u > PUSHED + 2 ? 1 : 0 } : studying(read, g),
          step: away > 0 ? Math.floor(away * 6) % 2 : g > 0 ? stepping(g, [GOES, GONE]) : stepping(u, [0, 3.2], [5.6, 8], [PUSHED + 0.5, PUSHED + 4])
        });
        if (u >= TAKEN) reads(glass, x, -hops(g), ease(u, TAKEN, SENT));
      },
      front: () => {
        if (isIn2(u, 3.4, PUSHED)) letter(at5, y + drops);
        if (isIn2(u, 7.4, PUSHED)) reach2(glass, x, mix2(gx + x - 3, pass[0] + 13, ease(u, 7.4, 9) * (1 - leaves)), stub3);
        if (isIn2(u, PUSHED, TAKEN)) {
          const back = ease(u, PUSHED, PUSHED + 3);
          const [hx, hy] = heldBy(glass, x, 0);
          const brings = ease(u, PUSHED + 3, TAKEN);
          const cx = mix2(mix2(pass[0] + 7.5, hx, Math.max(back, leaves)), gx + x + 7.5, brings);
          letterAt(cx, mix2(pass[1] + 4.5, hy, back) + 3 * brings, 1 - Math.max(back, leaves), glass);
          if (isReaching) reach2(glass, x, Math.min(cx + mix2(5.5, 2.5, back), gx + x - 3), mix2(stub3, gy + gh - 9, back));
        }
        holds(letsGo(left, away));
        holds(letsGo(right, away));
      }
    };
  };
  var leansOut = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway(away);
    const near3 = ease(u, 11, 13.6) - ease(u, POPS + 1.5, POPS + 4);
    const x = walking2(glass, u, 5.4, g) + (frontOf(place) - middleOf(glass)) * near3 + (gw + 12) * leaves;
    const out = ease(u, 12.6, 15.8);
    const isReaching = isIn2(u, 12.6, POPS + 2);
    const [lx, ly] = lapOf(place);
    const open = ease(u, POPS + 2.5, POPS + 4.5);
    const at5 = mix2(pass[0], lx, ease(u, POPS + 0.4, POPS + 2)) - open;
    const { along: along4, down: line3, up } = following(read, 3, 2);
    const y = mix2(pass[1], ly, ease(u, POPS, POPS + 1)) + up + tucked(g);
    const wide = 15 + 2 * open;
    const takes = ease(u, POPS - 2.5, POPS);
    const [left, right] = g >= TUCKED ? [comesUp(g), comesUp(g)] : [towards(hands[0], [at5 - 2, y + 2], takes), towards(hands[1], [at5 + wide - 2, y + 2], takes)];
    const stub3 = Math.min(gy + gh - 6, pass[1] + 1);
    const starts = ease(u, POPS + 0.5, POPS + 1.5) * (1 - up) * (1 - ease(g, 0, 1));
    return {
      ex: mix2((ease(u, 8, 9) + ease(u, 11.2, 12)) * (1 - ease(g, GOES, GONE)), along4 - 2, starts),
      ey: line3 * starts,
      isAside: false,
      look: isIn2(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf(read, g, away),
      low: [lowOf(letsGo(left, away)), lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down: -hops(g),
          ...u < GOT ? { ex: away > 0 ? 0 : -1, look: isIn2(u, 8.8, 11) ? "happy" : "open", busy: isReaching ? 1 : 0, step: stepping(u, [5.4, 8.6], [11, 13.6], [POPS + 1.5, POPS + 4]) } : g === 0 ? waiting(read) : { ...says(g), step: stepping(g, [GOES, GONE]) },
          ...away > 0 && { step: Math.floor(away * 6) % 2 }
        });
      },
      front: () => {
        const [hx, hy] = heldBy(glass, x, 0);
        if (u < POPS) {
          const cx = mix2(hx, pass[0] + 7.5, out * (1 - leaves));
          letterAt(cx, mix2(hy, pass[1] + 4.5, out), out * (1 - leaves), glass);
          if (isReaching) reach2(glass, x, Math.min(gx + x - 3, cx + mix2(3.5, 5.5, out)), mix2(gy + gh - 9, stub3, out));
          else behind(glass, () => r(cx + 3, hy, 3, 2, HAND));
        } else {
          const back = Math.max(ease(u, POPS, POPS + 2), leaves);
          if (isReaching) reach2(glass, x, mix2(pass[0] + 13, gx + x - 3, back), mix2(stub3, gy + gh - 9, back));
          if (open === 0) letter(at5, y + drops);
          else if (g < TUCKED) page(at5, y + drops, wide, 9 + 2 * open);
        }
        holds(letsGo(left, away));
        holds(letsGo(right, away));
      }
    };
  };
  var portrait = (x, floor, { color, worn: worn3 }, isShut3) => {
    miniCloud(x - 6, floor - 8, 8);
    if (worn3 === void 0) ownHat(x - 6, floor - 8, color);
    worn3?.body(x - 6, floor - 8, floor);
    worn3?.face(x - 4, floor - 6);
    [x - 4, x + 3].forEach((q3) => r(q3, floor - (isShut3 ? 5 : 6), 1, isShut3 ? 1 : 2, INK));
  };
  var calls = ({ to = 0, was, isSeen }, u, away, { glass }, known3) => {
    const { leaves } = goesAway(away);
    return {
      ex: 0,
      ey: 0,
      isAside: isSeen === true && u > TYPED + 1 && away === 0,
      lift: 0,
      low: [0, 0],
      screen: () => {
        const [x, y, w, h] = glass;
        r(x, y, w, h, WALL);
        const comes3 = was === void 0 ? ease(u, 0, 2) : ease(u, 1, 2.5);
        if (was !== void 0 && comes3 === 0) portrait(x + 9, y + h - 1 + 14 * ease(u, 0, 1), known3(was), false);
        else portrait(x + 9, y + h - 1 + 14 * Math.max(1 - comes3, leaves), known3(to), isSeen !== true && isNodding(u, ARRIVES - 0.5));
        const go = Math.max(ease(u, TYPED, ARRIVES), leaves);
        const left = x + 13 - go * 13;
        const wide = Math.round((w - 15) * (1 - go) * comes3);
        if (wide < 2) return;
        r(left + 1, y + 2, wide, 8, PAPER);
        r(left + 1, y + 10, 2, 2, PAPER);
        r(left + 3, y + 4, Math.min(wide - 4, u * 2), 2, CLAY);
        r(left + 3, y + 7, Math.min(wide - 7, Math.max(0, u - 5) * 2.4), 1, LINE);
      }
    };
  };
  var throws = (_, t, away) => ({ ex: 0, ey: 0, isAside: isIn2(t, 1, 9) && away === 0, lift: 5 * during2(t, 0.5, 7, 2.5) * (1 - ease(away, 0, 1)), low: [0, 0] });
  var MESSAGE = {
    id: "message",
    title: "Messaging a subagent",
    when: "When Codex writes to one of its own agents",
    turns: [
      { id: "plane", name: "A paper plane", flies: true, still: 7, lasts: 9, next: 7, holds: 0, pose: throws },
      { id: "call", name: "A call", still: 12, lasts: 15, next: 12.5, holds: 8, pose: calls }
    ]
  };
  var LETTER = {
    id: "letter",
    title: "Letters between sessions",
    when: "When Codex writes to another session, or hears from one",
    turns: [
      { id: "jelly", name: "Pushed through the screen", still: 9, holds: 5.6, gives: pushesIn, gets: comesThrough },
      { id: "walk", name: "Handed over", still: 9.5, holds: 5.4, gives: isTaken, gets: leansOut }
    ]
  };
  var stage = (show3, at5, isRight, known3) => {
    const { way, isGetting, t, away = 0 } = show3;
    const place = placeAt(at5, isRight);
    const message = messageOf(show3);
    if (message !== void 0) return message.pose(show3, t, away, place, known3);
    const { gives, gets } = LETTER.turns.find(({ id }) => id === way) ?? { gives: pushesIn, gets: comesThrough };
    return (isGetting ? gets : gives)({ u: Math.min(t, opens(show3)), read: show3.line ?? 0, g: Math.max(0, t - opens(show3)), away }, place);
  };

  // src/art/nap.ts
  var mix3 = (from, to, p2) => from + (to - from) * p2;
  var at = (from, to, p2) => Math.round(mix3(from, to, p2));
  var bump2 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var REPEATS = 3;
  var WAITS = 5;
  var MOST_ON_PAGE = 30;
  var TURNS = 3.5;
  var FILLS = (MOST_ON_PAGE - 1) / REPEATS;
  var FIRST_FILLS = WAITS + FILLS;
  var SPELLS = [[2, 130], [3, 180], [2, 110], [3, 150]];
  var typesFor = (pages) => TURNS + FIRST_FILLS + (pages - 1) * (TURNS + FILLS);
  var ALL_SPELLS = SPELLS.reduce((sum, [pages, rests]) => sum + typesFor(pages) + rests, 0);
  var typedAt = (t) => {
    if (t < 0) return { letters: 0, turned: 1, isBusy: false };
    let p2 = (t + TURNS) % ALL_SPELLS;
    for (const [pages, rests] of SPELLS) {
      const types = typesFor(pages);
      if (p2 >= types + rests) {
        p2 -= types + rests;
        continue;
      }
      if (p2 >= types) return { letters: MOST_ON_PAGE, turned: 1, isBusy: false };
      const isFirst = p2 < TURNS + FIRST_FILLS;
      const u = isFirst ? p2 : (p2 - TURNS - FIRST_FILLS) % (TURNS + FILLS);
      if (u < TURNS) return { letters: 0, turned: u / TURNS, isBusy: true };
      const since = u - TURNS - (isFirst ? WAITS : 0);
      return { letters: since < 0 ? 1 : 1 + Math.floor(since * REPEATS + 1e-3), turned: 1, isBusy: true };
    }
    return { letters: MOST_ON_PAGE, turned: 1, isBusy: false };
  };
  var isTyping = (t) => typedAt(t).isBusy;
  var BEFORE_KEY = -25;
  var FULL_PAGE = typesFor(SPELLS[0][0]) - TURNS + 1;
  var PITCH = 5;
  var letters = (x, y, across, many) => {
    const lines = Math.ceil(many / across);
    const inLine = (j) => Math.min(across, many - j * across);
    const deep = (i) => Math.ceil((many - i) / across) * PITCH - 1;
    times(Math.min(across, many), (i) => put(x + i * PITCH + 1, y, 1, deep(i), INK));
    times(lines, (j) => {
      const top = y + j * PITCH;
      put(x, top - (j === 0 ? -1 : 2), across * PITCH - 1, j === 0 ? 1 : 4, PAPER);
      if (j > 0) put(x, top - 2, inLine(j - 1) * PITCH - 1, 1, INK);
      put(x, top, inLine(j) * PITCH - 1, 1, INK);
      if (j === lines - 1) put(x, top + 3, inLine(j) * PITCH - 1, 1, INK);
    });
    times(Math.min(across, many) - 1, (i) => put(x + i * PITCH + 4, y, 1, deep(i + 1), PAPER));
    times(many, (i) => put(x + i % across * PITCH + 2, y + Math.floor(i / across) * PITCH + 1, 1, 1, INK));
  };
  var COARSE = ["####", "..#.", ".#..", "####"];
  var coarseLetters = (x, y, many) => {
    if (paint.isCoarsest) return times(Math.ceil(many / 10), (j) => r(x, y + j * 8, Math.min(28, (many - j * 10) * 3), 4, INK));
    times(Math.ceil(many / 5), (i) => COARSE.forEach((row2, j) => r(x + i % 3 * 10 + row2.indexOf("#") * 2, y + Math.floor(i / 3) * 10 + j * 2, (row2.lastIndexOf("#") - row2.indexOf("#") + 1) * 2, 2, INK)));
  };
  var zeds = (x, y, w, h, t) => {
    const { letters: many, turned } = typedAt(t);
    const [across, down] = [Math.floor((w - 2) / PITCH), Math.floor((h - 2) / PITCH)];
    const most = across * down;
    r(x, y, w, h, PAPER);
    if (paint.isCoarse) return coarseLetters(x + 2, y + (paint.isCoarsest ? 4 : 2), turned < 1 ? 0 : many);
    const gone = Math.round((h + 2) * ease(turned, 0, 1));
    within(x, y, x + w, y + h, () => {
      if (turned < 1) {
        within(x, 0, x + w, y + h - gone, () => letters(x + 2, y + 2 - gone, across, most));
        r(x, y + h - gone, w, 2, PALE);
      }
      const top = turned < 1 ? y + h + 2 - gone : y;
      const typed = Math.min(most, many);
      if (typed > 0) letters(x + 2, top + 2, across, typed);
      if (typed < most && (t >= 0 || Math.floor((t - BEFORE_KEY) / 5) % 2 === 0)) r(x + 2 + typed % across * PITCH, top + 2 + Math.floor(typed / across) * PITCH, 1, 4, INK);
    });
  };
  var [NODS2, JERKS, IS_AWAKE, BREATHES, DROPS, HITS, SETTLES] = [6, 12, 13.6, 20, 21.4, 24.2, 26.3];
  var LIES = 28;
  var CLOCK_COMES = 30;
  var BREATH = 34;
  var STILL_ASLEEP = LIES + BREATH;
  var [LIFTS, IS_UP, DROPS_KEY, LOOKS, LOOKED] = [QUIET + 1, QUIET + 9, QUIET + 14, QUIET + 18, QUIET + 32];
  var CLEARS = QUIET + 26;
  var WAKES = QUIET + 34;
  var WAKES_ON_BOX = QUIET + 20;
  var LOOKS_AGAIN = QUIET + 18;
  var downAt = (t) => {
    if (t < NODS2) return 0;
    if (t < JERKS) return 0.22 * ease(t, NODS2, JERKS);
    if (t < IS_AWAKE) return 0.22 * (1 - ease(t, JERKS, IS_AWAKE));
    if (t < DROPS) return -0.06 * bump2(t, BREATHES, DROPS);
    if (t < HITS) return ((t - DROPS) / (HITS - DROPS)) ** 2;
    return 1 + 0.12 * bump2(t, HITS, SETTLES);
  };
  var isShutAt = (t) => isIn(t, 9, JERKS) || t >= DROPS;
  var stillDown = ({ rung = 0, leaving = 0 }) => (1 - ease(rung, LIFTS, IS_UP)) * (1 - ease(leaving, 0, 1));
  var FLOPS = 0.7;
  var leftArm = (p2, [x], up, down) => stub(x - at(4, 5, p2), at(up, down, Math.max(0, p2)));
  var rightArm = (p2, [x, , w], up, down) => stub(x + w - at(1, 0, p2), at(up, down, Math.max(0, p2)), true);
  var reaches = (p2, [x, , w], up, down, far, high) => {
    const y = at(up, down, p2);
    stub(x + w - 1, y, true);
    if (Math.round(2 * p2) > 0) stub(x + w - 1 + Math.round(2 * p2), y, true);
    if (p2 < FLOPS) hand(x + w + at(far, 5, p2), at(high, down, p2));
    else if (!paint.isCoarse) r(x + w + at(far, 5, p2), y, 4, 3, HAND);
  };
  var legsTo = ([x, y, , h], ground) => {
    const long = ground - y - h + 1;
    if (long > 1) [4, 16].forEach((q3) => foot(x + q3, y + h - 1, long));
  };
  var ON_LAPTOP = {
    up: [12, 27, 24, 17],
    down: [17, 30, 27, 14],
    face: [7, 12],
    line: 41,
    clock: -12,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p2, box5) => {
      legsTo(box5, 48);
      leftArm(p2, box5, 35, 41);
      reaches(p2, box5, 35, 38, 3, 35);
    }
  };
  var onGiant = (isRight) => ({
    up: [isRight ? 14 : 6, 20, 24, 16],
    down: [isRight ? 11 : 5, 26, 27, 14],
    face: [7, 12],
    line: 40,
    clock: 58,
    behind: (p2, box5) => {
      legsTo(box5, 40);
      leftArm(p2, box5, 28, 36);
      rightArm(p2, box5, 28, 36);
    }
  });
  var ON_BIG = {
    up: [12, 23, 24, 20],
    down: [14, 28, 28, 14],
    face: [7, 12],
    line: 42,
    clock: 58,
    perch: 40,
    behind: (p2, box5) => {
      if (p2 >= FLOPS) return;
      leftArm(p2, box5, 32, 39);
      rightArm(p2, box5, 32, 39);
    },
    over: (p2, [x, , w]) => {
      if (p2 < FLOPS) return [x - 4, x + w].forEach((q3) => hand(q3, at(36, 39, p2)));
      const y = paint.isCoarse ? 38 : 40;
      within(0, 0, 60, y + 3, () => [0, 2].forEach((q3) => {
        stub(x - 5 + q3, y);
        stub(x + w - 2 + q3, y, true);
      }));
    }
  };
  var ON_SMALL = {
    up: [10, 28, 24, 18],
    down: [17, 33, 27, 14],
    face: [7, 12],
    line: 44,
    clock: 58,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p2, box5) => {
      if (!paint.isCoarse) [2, 17].forEach((q3) => r(box5[0] + q3 - 4 * Math.max(0, p2), 46, 5, 2, HAND));
      leftArm(p2, box5, 36, 44);
      reaches(p2, box5, 36, 41, 2, 37);
    }
  };
  var LID2 = 32;
  var OVER_LID = {
    up: [10, 20, 24, 14],
    down: [11, 21, 27, 14],
    face: [5, 12],
    line: 30,
    clock: 54,
    floor: LID2,
    lid: LID2,
    behind: (p2) => {
      const gone = 6 * Math.max(0, Math.min(1, (p2 - 0.25) / (FLOPS - 0.25)));
      hand(2 + gone, 41);
      hand(38 - gone, 41);
    },
    over: (p2, [x, , w]) => {
      if (p2 < FLOPS) return;
      const long = Math.round(6 * Math.min(1, p2));
      [x + 1, x + w - 6].forEach((q3, i) => {
        r(q3, LID2, 5, long, CLAY);
        within(q3, LID2, q3 + 5, LID2 + long, () => dressed.hang?.(q3, LID2, i === 1));
      });
    }
  };
  var BOX2 = {
    up: [12, 28, 24, 16],
    down: [11, 34, 27, 14],
    face: [4, 14],
    line: 48,
    clock: 58,
    behind: (p2, box5) => {
      legsTo(box5, 48);
      leftArm(p2, box5, 36, 44);
      rightArm(p2, box5, 36, 44);
    }
  };
  var lying = ([x, y, w, h], lean) => {
    paint.wider = w - 24;
    cloud(x, y, w, h, lean, w === 24);
    paint.head = [x, y];
    dressed.body?.(x, y, h);
  };
  var stuckKey = (x, y, rung, floor) => {
    const u = Math.max(0, rung - DROPS_KEY);
    if (rung < LIFTS + 2 || paint.isCoarse) return;
    within(0, 0, 60, floor, () => {
      r(x, y + 1.6 * u * u, 4, 3, PALE);
      r(x + 1, y + 1 + 1.6 * u * u, 2, 1, GRAY);
    });
  };
  var sleeps = ({ up, down, face: [across, gap3], line: line3, floor = line3, side = 0, lean = 0, lid, perch, behind: behind3, over }, around3, moment, hasKey) => {
    const { t, rung, leaving = 0 } = moment;
    const isWaking3 = rung !== void 0;
    const p2 = downAt(t) * stillDown(moment);
    const q3 = Math.max(0, downAt(t - 0.7) * stillDown({ ...moment, rung: Math.max(0, (rung ?? 0) - 0.7) }));
    const breath = t > LIES && !isWaking3 && leaving === 0 ? Math.round((1 - Math.cos((t - LIES) / BREATH * Math.PI * 2)) / 2) : 0;
    const [x, y, w, h] = [0, 1, 2, 3].map((i) => at(up[i] ?? 0, down[i] ?? 0, p2));
    const him6 = (from2, to2) => within(from2, -HEIGHT, to2, lid ?? HEIGHT, () => lying([x, y - breath, w, h + breath], p2 > FLOPS ? lean : 0));
    him6(Math.max(x + w, around3.edge), 2 * WIDTH);
    around3.behind();
    behind3(p2, [x, y, w, h]);
    paint.lid = p2 >= FLOPS ? perch ?? lid : lid;
    him6(-WIDTH, around3.edge);
    delete paint.lid;
    paint.head = [x, y];
    const isAwake = (rung ?? 0) >= IS_UP - 2;
    const look = leaving > 0.6 ? "open" : isAwake ? isIn(rung ?? 0, LOOKS + 5, LOOKS + 7) ? "shut" : "open" : isShutAt(t) ? "shut" : "open";
    const rests = Math.max(down[1] + 1, line3 - Math.max(5, dressed.beard ?? 0));
    const [from, to] = [up[1] + 4, hasKey && paint.isCoarse ? Math.min(35, rests) : rests];
    const eye = x + Math.floor((w - 24) / 2) + at(across, gap3 === 12 ? 7 : across + 1, q3) + Math.round((paint.isCoarse ? Math.min(1, side) : side) * q3) + (hasKey && isIn(rung ?? 0, LOOKS, LOOKED) ? 2 : 0);
    eyes(eye, at(from, to, q3), look, gap3);
    if (hasKey && isWaking3 && leaving === 0) stuckKey(eye + gap3 - 3, at(from, to, q3) + 5, rung, floor);
    paint.wider = 0;
    around3.front();
    over?.(p2, [x, y, w, h]);
  };
  var napping = (bed, desk2, glass, screen2, moment, shown) => {
    const behind3 = () => {
      desk2.behind(screen2);
      if (shown !== void 0) clock(shown, bed.clock);
    };
    sleeps(bed, { behind: behind3, front: desk2.keys, edge: glass - 2 }, moment, true);
  };
  var flopped = (moment) => sleeps(BOX2, { behind: () => void 0, front: () => void 0, edge: WIDTH }, moment, false);

  // src/art/thoughts.ts
  var mix4 = (from, to, p2) => from + (to - from) * p2;
  var wave2 = (t, period) => Math.sin(t / period * Math.PI * 2);
  var arc2 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var risesFrom = (x) => {
    const { hat: hat5 } = dressed;
    let at5 = x + 22;
    while (hat5 !== void 0 && (hat5.over(at5 - hat5.x - 1, at5 - hat5.x + 3) > 2 || hat5.over(at5 - hat5.x + 1, at5 - hat5.x + 6) > 5)) at5 -= 1;
    return at5;
  };
  var trail = (x, y, size, color) => {
    const from = risesFrom(x);
    if (size > 0.3) r(from + 2, y - 8, 3, 3, color);
    if (size > 0 && !paint.isCoarse) r(from, y - 4, 2, 2, color);
  };
  var DOTS = [1, 2, 3, 2];
  var dot = (x, y, i) => r(x + 11 + i * 5, y - 16, 3, 3, INK);
  var bubble = (x, y, size, dots2, color = PALE) => {
    const top = y - 20;
    if (size > 0.45) {
      const across = Math.round(12 * ease(size, 0, 1)) * 2;
      const tall = Math.round(10 * ease(size, 0, 1));
      const left = x + 6 + Math.round((24 - across) * 0.6);
      r(left, top + 11 - tall, across, tall - 2, color);
      r(left + 2, top + 10 - tall, across - 4, tall, color);
    }
    trail(x, y, size, color);
    if (size >= 1) dots2();
  };
  var thought = (x, y, t, size) => bubble(x, y, size, () => times(pick(DOTS, Math.floor(t / 8)), (i) => dot(x, y, i)));
  var BONKS = [8, 21, 34];
  var bonks = {
    id: "bonk",
    name: "Bonks his forehead on the desk",
    lasts: 48,
    still: 35,
    isAtDesk: true,
    words: /^(Smooshing|Kneading|Crunching|Hashing|Befuddling|Puzzling|Flummoxing|Honking)$/i,
    pose: (t) => {
      const down = BONKS.reduce((sum, at5) => sum + ease(t, at5 - 5, at5) - ease(t, at5 + 3, at5 + 8) - 0.18 * arc2(t, at5, at5 + 2.5), 0);
      return { dip: 7 * down, ey: 1.5 * down, look: down > 0.5 ? "shut" : "open" };
    },
    // Every bonk knocks another dot into place.
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      if (into2 < 0.5) return thought(x, y, plain2, size);
      const many = BONKS.filter((at5) => t >= at5).length;
      const hop = BONKS.reduce((sum, at5) => sum + arc2(t, at5, at5 + 4), 0);
      bubble(x, y, size, () => times(Math.max(1, many), (i) => r(x + 11 + i * 5, y - 16 - (i === many - 1 ? hop * 2 : 0), 3, 3, INK)));
    }
  };
  var TURNS2 = [[4, 30], [34, 60]];
  var turnedBy = (t) => TURNS2.reduce((sum, [from, to]) => sum + ease(t, from, to), 0);
  var spins = {
    id: "spin",
    name: "Spins slowly round",
    lasts: 64,
    still: 14,
    words: /^(Flibbertigibbeting|Spinning|Swirling|Whirring|Whirlpooling|Orbiting|Twisting|Whisking|Topsy-turvying|Churning)$/i,
    pose: (t) => {
      const p2 = turnedBy(t) % 1;
      const step3 = p2 > 0.03 && p2 < 0.97 ? Math.floor(t / 3) % 2 : -1;
      return { turned: p2 < 0.5 ? p2 * 48 : (p2 - 1) * 48, ex: 0, ey: 0, feet: [step3 === 0 ? 1 : 0, step3 === 1 ? 1 : 0], offKeys: during(t, 0, 64) };
    },
    // His dots go round with him.
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      if (into2 < 0.5) return thought(x, y, plain2, size);
      const gone = turnedBy(t) * 18;
      bubble(x, y, size, () => within(x + 8, y - 20, x + 28, y - 10, () => times(4, (i) => r(x + 5 + (i * 6 + gone + 6) % 24, y - 16, 3, 3, INK))));
    }
  };
  var [FLIES, NEXT_ONE] = [9, 6];
  var juggles = {
    id: "juggle",
    name: "Juggles his three dots",
    lasts: 78,
    still: 34,
    words: /^(Juggling|Prestidigitating|Razzle-dazzling|Razzmatazzing|Orchestrating|Choreographing|Tomfoolering|Shenaniganing)$/i,
    pose: (t) => {
      const has = during(t, 2, 76, 5);
      const throws3 = (side) => 3 * has + 1.5 * has * wave2(t + side * FLIES - 3, FLIES * 2);
      return { arms: [throws3(0), throws3(1)], ex: 2.4 * has * wave2(t, FLIES * 2), ey: -1, offKeys: during(t, 0, 78) };
    },
    draw: (t, { x, y, size, into: into2 }) => {
      const has = during(t, 0, 78, 7) * into2;
      bubble(x, y, size * (1 - has), () => times(3, (i) => dot(x, y, i)));
      if (has === 0) return;
      const [side, top] = paint.head;
      times(3, (i) => {
        const round2 = (t + i * NEXT_ONE) / FLIES;
        const u = round2 % 1;
        const isBack3 = Math.floor(round2) % 2 === 1;
        const across = isBack3 ? 1 - u : u;
        const big = 3 * size;
        const [a, b] = [mix4(x + 11 + i * 5, side - 4 + across * 29, has), mix4(y - 16, top + 5 - 88 * u * (1 - u), has)];
        if (paint.isCoarse) r(2 * Math.round(a / 2), 2 * Math.round(b / 2), 4 * size, 4 * size, PALE);
        else r(a, b, big, big, PALE);
      });
    }
  };
  var THREAD = [
    [16, -11, 5, true],
    [16, -6, 8],
    [24, -6, 5, true],
    [18, -1, 7],
    [11, 0, 7],
    [4, 1, 7],
    [-2, 2, 6],
    [-3, 2, 6, true],
    [-3, 8, 8],
    [5, 9, 7],
    [12, 10, 7],
    [19, 11, 8],
    [26, 9, 2, true],
    [19, 9, 7],
    [12, 10, 7],
    [5, 11, 7],
    [-3, 12, 8],
    [-3, 13, 2, true],
    [-2, 14, 8],
    [6, 13, 7]
  ];
  var isLeftward = (i) => i >= 3 && i <= 6 || i >= 13 && i <= 16;
  var THICK_THREAD = [[16, -12, 6, true], [16, -6, 8], [24, -6, 8, true], [0, 0, 26], [-2, 0, 12, true], [-2, 10, 28]];
  var longOf = (thread) => thread.reduce((sum, [, , long]) => sum + long, 0);
  var tangles = {
    id: "tangle",
    name: "Gets tangled in his thought",
    lasts: 74,
    words: /^(Noodling|Bamboozling|Canoodling|Discombobulating|Unravell?ing|Reticulating|Wrangling|Finagling|Fiddle-faddling|Slithering)$/i,
    pose: (t) => ({ lean: 1.4 * during(t, 26, 50, 3) * wave2(t - 26, 8), ex: isIn(t, 4, 12) ? 3 : isIn(t, 12, 20) ? -3 : 2 * during(t, 24, 52, 3) * wave2(t - 26, 8), ey: isIn(t, 4, 24) ? 1 : 0, look: isIn(t, 30, 33) || isIn(t, 46, 50) ? "shut" : "open" }),
    draw: (t, { x, y, size, front, into: into2, plain: plain2 }) => {
      const out = (ease(t, 3, 26) - ease(t, 52, 70)) * into2;
      if (out === 0) return thought(x, y, plain2, size);
      bubble(x, y, size, () => times(Math.round(3 * (1 - Math.min(1, out * 1.6))), (i) => dot(x, y, i)));
      const [side, top] = paint.head;
      const [thread, thick] = paint.isCoarse ? [THICK_THREAD, 2] : [THREAD, 1];
      let left = longOf(thread) * out * size;
      within(-20, 0, 100, top + front, () => thread.forEach(([a, b, long, isDown], i) => {
        const some = Math.min(long, left);
        left -= long;
        if (some <= 0) return;
        if (isDown === true) r(side + a, top + b, thick, some, PALE);
        else r(side + a + ((paint.isCoarse ? i === 3 : isLeftward(i)) ? long - some : 0), top + b, some, thick, PALE);
      }));
    }
  };
  var PUFFS = [[4, 12], [15, 23], [26, 34]];
  var POPS2 = 42;
  var blows = {
    id: "blow",
    name: "Blows it up until it pops",
    lasts: 66,
    still: 24,
    words: /^(Percolating|Fermenting|Leavening|Proofing|Billowing|Bloviating|Pontificating|Incubating|Hullaballooing)$/i,
    pose: (t) => ({ dip: PUFFS.reduce((sum, [from, to]) => sum - 1.4 * arc2(t, from - 3, from + 1) + 1.6 * arc2(t, from, to), 0) + 2 * arc2(t, POPS2, POPS2 + 6), ex: 1, ey: isIn(t, 2, POPS2) ? -1 : 0, look: isIn(t, POPS2, POPS2 + 4) ? "shut" : "open" }),
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      if (t >= POPS2) {
        const late2 = t - POPS2;
        if (late2 < 7 && into2 > 0.5) {
          ;
          [[-20, -4], [-13, -9], [-2, -11], [10, -9], [18, -3], [-9, 4], [9, 5]].forEach(([dx, dy]) => {
            const [far, big] = [0.75 + 0.05 * late2, late2 < 3 ? 3 : late2 < 5 ? 2 : 1];
            r(x + 18 + dx * far, Math.max(0, y - 11 + dy * far + late2 * 0.4), big, big, PALE);
          });
        }
        return thought(x, y, plain2, size * mix4(1, ease(t, POPS2 + 7, POPS2 + 17), into2));
      }
      const full = PUFFS.reduce((sum, [from, to]) => sum + ease(t, from, to), 0) / 3 * into2 * size;
      if (full === 0) return thought(x, y, plain2, size);
      const there = ease(size, 0, 1);
      const quivers = t > PUFFS[2][1] ? 0.6 * wave2(t, 3) * into2 : 0;
      const across = 2 * Math.round(12 * there + 9 * full + quivers);
      const [top, low] = [Math.max(0, y - 10 - Math.round(10 * there + 5 * full)), y - 10 + Math.round(7 * full - quivers)];
      const left = x + 6 + Math.round(14.4 * (1 - there) - 9 * full - quivers);
      if (full < 0.6) trail(x, y, size, PALE);
      if (across < 7) return;
      r(left, top + 3, across, low - top - 6, PALE);
      r(left + 1, top + 1, across - 2, low - top - 2, PALE);
      r(left + 3, top, across - 6, low - top, PALE);
      const middle = Math.round((top + low) / 2) - 1;
      if (size >= 1) times(3, (i) => r(x + 16.5 + (i - 1) * (5 + 2 * full), middle, 3, 3, INK));
    }
  };
  var DROPS2 = [[9, 0], [25, 3], [15, 5], [5, 7], [21, 9], [29, 2], [11, 6]];
  var FALLS = 11;
  var SOAKS = [14, 58];
  var rains = {
    id: "rain",
    name: "Gets rained on",
    lasts: 80,
    still: 45,
    words: /^(Marinating|Drizzling|Precipitating|Misting|Infusing|Stewing|Simmering|Brewing|Thundering|Nebulizing)$/i,
    pose: (t) => ({ ex: isIn(t, 8, 20) ? 1 : 0, ey: isIn(t, 8, 20) ? -2 : isIn(t, 20, 60) ? 1 : 0, look: isIn(t, 22, 60) ? "shut" : "open", dip: 1.5 * during(t, 20, 62, 4), lean: 1.6 * during(t, 63, 74, 3) * wave2(t - 63, 4) }),
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      const dark2 = during(t, 2, 76, 12) * into2;
      if (dark2 === 0) return thought(x, y, plain2, size);
      const cloud2 = (color, dots2) => {
        const hump = Math.min(y - 20, Math.round(3 * dark2));
        if (size >= 1 && hump > 0) r(x + 12, y - 20 - hump, 9, hump, color);
        bubble(x, y, size, () => times(dots2, (i) => dot(x, y, i)), color);
      };
      cloud2(PALE, Math.round(3 * (1 - Math.min(1, dark2 * 2))));
      within(x - LEFT, y - Math.round(24 * dark2), x + 36, y, () => cloud2(GRAY, 0));
      const now = t + FALLS * (1 - into2);
      const [side, top] = paint.head;
      DROPS2.forEach(([dx, after]) => {
        const u = (now - SOAKS[0] - after) % FALLS;
        const began = now - u;
        if (now < SOAKS[0] + after || began > Math.min(t, SOAKS[1])) return;
        const at5 = x + dx;
        const isOnHim = at5 > side - 2 && at5 < side + 25;
        const ground = isOnHim ? top - (dressed.hat?.over(at5 - side, at5 - side + 1) ?? 0) : top + 16;
        const fallen2 = y - 10 + 34 * (u / FALLS) ** 1.6;
        if (paint.isCoarse && fallen2 < y - 4) return;
        if (fallen2 + 3 <= ground) r(at5, fallen2, 1, 3, BLUE);
        else if (isOnHim && fallen2 < ground + 3) [-1, 1].forEach((way) => r(at5 + way, ground - 1, 1, 1, BLUE));
      });
    }
  };
  var SILLIES = [bonks, spins, juggles, tangles, blows, rains];
  var SILLY = { id: "silly", title: "Lost in thought", when: "Now and then, in a long think", mayBeNone: true, without: "He only thinks.", turns: SILLIES };
  var SOMETIMES = 1 / 6;

  // src/art/tiny.ts
  var SEATS = 2;
  var EDGE = 32;
  var SEAT = [18, 26];
  var TINY_HEIGHT = 9;
  var TINY_SHRUGS = 6;
  var TINY_HOPS = 7;
  var tinyAt = ({ id, age, seat, drop = 0, leaving, cut, isBlinking }, color) => {
    if (seat === void 0 || drop >= TINY_HEIGHT) return;
    const t = age + id * 7;
    const isBusy = leaving === void 0;
    const isCut3 = cut !== void 0 && leaving !== void 0;
    const hop = leaving === void 0 || isCut3 || leaving >= TINY_HOPS ? 0 : 3 * Math.sin(leaving / TINY_HOPS * Math.PI);
    const x = SEAT[seat] ?? SEAT[0];
    const top = EDGE - 5 - Math.round(hop * 2) / 2 + Math.round(drop * 2) / 2 + (isBusy && t % 31 < 22 && Math.floor(t / 2) % 2 === 1 ? 0.5 : 0);
    within(x - 1, 0, x + 7, EDGE, () => {
      put(x + 2, top - 2, 2, 1, color);
      put(x + 1, top - 1, 4, 1, color);
      put(x + 1, top, 4, 1, CLAY);
      put(x, top + 1, 6, 3, CLAY);
      put(x + 0.5, top + 4, 5, 1, HAND);
      const arm = top + (isCut3 ? 1 : 2.5);
      put(x - 0.5, arm, 0.5, 1, CLAY);
      put(x + 6, arm, 0.5, 1, CLAY);
      [1, 4].forEach((q3) => isBlinking === true || !isBusy ? put(x + q3 - 0.5, top + 2, 1.5, 0.5, INK) : put(x + q3, top + 1.5, 1, 1.5, INK));
    });
    if (drop > 0) return;
    const swings2 = isBusy ? Math.floor(t / 9) % 3 : 0;
    times(2, (i) => put(x + 1 + i * 3, Math.min(top + 5, EDGE), 1, 1.5 - (swings2 === i + 1 ? 0.5 : 0), CLAY));
  };

  // src/art/scenes.ts
  var rowsIn = (h) => Math.floor((h - 1) / 4);
  var BLACK2 = "#0c1930";
  var TERM_GREEN2 = "#60e5dd";
  var TERM_GRAY2 = "#94add5";
  var COMMANDS = [[3, 4, 6], [4, 2, 7], [3, 3, 3, 5], [5, 8]];
  var OUTPUT = [[4, 7, 3, 6], [2, 5, 9, 4], [6, 3, 5], [3, 8, 2, 7], [5, 4, 4, 8], [2, 11, 3], [7, 5, 6]];
  var words = (x, y, room, lengths, first, rest) => {
    let at5 = 0;
    lengths.forEach((length, i) => {
      if (at5 < room) r(x + at5, y, Math.min(length, room - at5), 2, i === 0 ? first : rest);
      at5 += length + 1;
    });
    return x + Math.max(0, Math.min(at5, room));
  };
  var prompt = (x, y) => {
    if (paint.isCoarse) return r(x, y, 2, 2, TERM_GREEN2);
    r(x, y - 1, 1, 1, TERM_GREEN2);
    r(x + 1, y, 1, 1, TERM_GREEN2);
    r(x, y + 1, 1, 1, TERM_GREEN2);
  };
  var batchLine = (n, line3, x, room) => {
    if (line3 > 0) return void words(x, 0, room, pick(OUTPUT, n * 3 + line3), line3 === 3 ? TERM_GREEN2 : (n + line3) % 3 === 0 ? GOLD : TERM_GRAY2, TERM_GRAY2);
    prompt(x, 1);
    words(x + 4, 0, room - 4, pick(COMMANDS, n), PAPER, PAPER);
  };
  var HATS2 = [GOLD, GREEN, BLUE, RED, "#ee8fb4", MINT, "#a89af0", PALE];
  var hatOf2 = (id) => pick(HATS2, id);
  var knownBy = ({ helpers }, id) => ({ color: hatOf2(id), worn: worn(helpers.find((one) => one.id === id)?.wears) });
  var isCut = ({ cut, leaving = -1, reads: reads3 }) => cut !== void 0 && leaving >= 0 && reads3 === void 0;
  var isLit = (t) => t % 10 < 6;
  var page2 = (x, y, w, rows2, first, short, line3) => within(x, y + 1, x + w, y + 1 + rows2 * 4, () => times(rows2 + 1, (j) => {
    const i = first - Math.ceil(short / 4) + j;
    line3(i, y + 2 + (i - first) * 4 + short);
  }));
  var sweep = (x, y, w, by, before, after) => {
    const edge4 = x + Math.round(w * Math.max(0, Math.min(1, by)));
    within(x, y, edge4, y + 4, after);
    within(edge4, y, x + w, y + 4, before);
  };
  var SCREENS = {
    /** A terminal: a command is typed at the prompt, then its output prints line by line. */
    command(x, y, w, h, t, _, pause) {
      r(x, y, w, h, BLACK2);
      const rows2 = rowsIn(h);
      const p2 = t % 60;
      const isTyping2 = p2 < 32;
      const last2 = Math.floor(t / 60) * 5 + (isTyping2 ? 1 : 1 + Math.min(4, Math.floor((p2 - 32) / 4))) + 40;
      times(rows2, (j) => {
        const i = last2 - rows2 + j;
        const top = y + 2 + j * 4;
        const room = w - 4;
        if (i % 5 !== 0) return words(x + 2, top, room, pick(OUTPUT, i), i % 5 === 4 ? TERM_GREEN2 : i % 3 === 0 ? GOLD : TERM_GRAY2, TERM_GRAY2);
        const isNow = i === last2 - 1;
        const typed = isNow && isTyping2 ? Math.floor(p2 * 0.75) : room - 4;
        prompt(x + 2, top);
        const end = words(x + 6, top, Math.min(room - 7, typed), pick(COMMANDS, i / 5), PAPER, PAPER);
        if (isNow && (pause === void 0 ? p2 < 26 || p2 % 6 < 3 : isLit(pause))) r(typed > 0 ? end + 1 : end, top - 1, 2, 3, TERM_GREEN2);
      });
    },
    /** A page filling with lines of writing. */
    reply(x, y, w, h, t, _, pause) {
      r(x, y, w, h, PAPER);
      const rows2 = rowsIn(h);
      const p2 = t % 12;
      const last2 = Math.floor(t / 12) + 1 + rows2 * 5;
      times(rows2, (j) => {
        const i = last2 - rows2 + j;
        const isNow = j === rows2 - 1;
        const length = pick([0.5, 1, 0.9, 1, 0.6], i) * (w - 5);
        const typed = isNow ? Math.min(length, (p2 + 1) * length / 9) : length;
        r(x + 2, y + 2 + j * 4, typed, 2, i % 5 === 0 ? CLAY : LINE);
        if (isNow && (pause === void 0 || isLit(pause))) r(x + 3 + typed, y + 2 + j * 4, 1, 2, INK);
      });
    },
    /** An editor: one line is struck out and a new one typed in its place, then the next, on down an endless file. */
    code(x, y, w, h, t, _, pause) {
      r(x, y, w, h, "#162747");
      const rows2 = rowsIn(h);
      const edits = Math.max(1, rows2 - 2);
      const round2 = Math.floor(t / 56);
      const p2 = t % 56;
      const first = round2 - round2 % edits;
      const short = round2 > 0 && round2 === first ? Math.round(edits * 4 * Math.max(0, 1 - p2 / 5)) : 0;
      page2(x, y, w, rows2, first, short, (i, top) => {
        const indent = pick([0, 3, 3, 6, 6, 3, 0, 3], i);
        const length = (w - 5 - indent) * pick([0.6, 0.8, 0.5, 0.75, 0.9, 0.6, 0.4, 0.8], i);
        const plain2 = (long) => {
          r(x + 2 + indent, top, long * 0.35, 2, pick([BLUE, GOLD, MINT], i));
          r(x + 3 + indent + long * 0.35, top, long * 0.6, 2, PALE);
        };
        const marked = (long, back, ink4) => {
          r(x + 1, top - 1, w - 2, 4, back);
          r(x + 2 + indent, top, long, 2, ink4);
        };
        const change3 = (by, before, after) => sweep(x + 1, top - 1, w - 2, by, before, after);
        const rewritten = () => plain2((length * 1.1 - 1) / 0.95);
        const struck = () => marked(length * Math.min(1, (23 - p2) / 7), "#5a2a2e", "#e0676f");
        const typed = Math.max(0, Math.min(length * 1.1, (p2 - 23) * 1.2));
        if (i > round2 + 1 || i < 1) return plain2(length);
        if (i <= round2) return rewritten();
        if (p2 < 23) return change3((p2 - 4) / 3, () => plain2(length), struck);
        change3(p2 < 50 ? (p2 - 22) / 3 : (55 - p2) / 3, p2 < 50 ? struck : rewritten, () => marked(typed, "#1f4a3a", MINT));
        if (pause === void 0 ? p2 < 46 : isLit(pause)) r(x + 3 + indent + typed, top, 1, 2, PAPER);
      });
    },
    /** A page being read, one highlighted line at a time. From its last line it scrolls on, until that line is the first. */
    read(x, y, w, h, t) {
      r(x, y, w, h, PAPER);
      const rows2 = rowsIn(h);
      const most = Math.max(1, rows2 - 1);
      const now = Math.floor(t / 7);
      const first = now - now % most;
      const short = now > 0 && now === first ? Math.round(most * 4 * (1 - t % 7 / 6)) : 0;
      page2(x, y, w, rows2, first, short, (i, top) => {
        if (i === now) r(x + 1, top - 1, w - 2, 4, GOLD);
        if (i !== now || !paint.isCoarse) r(x + 2, top, pick([0.9, 1, 0.7, 0.95, 0.5, 1, 0.8], i) * (w - 5), 2, i === now ? INK : LINE);
      });
    },
    /** A browser: an address bar, then a page that loads, and scrolls on to more that loads. */
    web(x, y, w, h, t) {
      const p2 = t % 60;
      const round2 = Math.floor(t / 60);
      const rows2 = rowsIn(h - 14);
      const tall = h - 5;
      const short = round2 > 0 ? Math.round(tall * Math.max(0, 1 - p2 / 9)) : 0;
      const part = (top, n, loaded) => {
        within(x, top, x + w, top + 6 + (n > 0 ? 7 : Math.max(0, Math.min(7, (loaded - 8) * 2.4))), () => {
          r(x + 2, top + 6, w - 4, 7, BLUE);
          r(x + 4, top + 9, 6, 4, GREEN);
          r(x + w - 8, top + 7, 3, 3, GOLD);
        });
        times(rows2, (j) => {
          if (loaded > 14 + j * 5) r(x + 2, top + 15 + j * 4, pick([1, 0.8, 0.95, 0.6], j + n) * (w - 5), 2, LINE);
        });
      };
      r(x, y, w, h, PAPER);
      within(x, y + 5, x + w, y + h, () => {
        if (short > 0) part(y + short - tall, round2 - 1, 60);
        part(y + short, round2, p2);
      });
      r(x, y, w, 4, PALE);
      r(x + 2, y + 1, w - 4, 2, PAPER);
      if (p2 < 30) r(x, y + 4, w * p2 / 30, 1, CLAY);
    },
    /** A bar for every agent, those that aren't beside him too. In a very narrow window, a call with up to two instead. */
    team(x, y, w, h, t, crew) {
      const { helpers, room, most: allowed = MOST_HELPERS } = crew;
      if (helpers.length === 0) return blank(x, y, w, h, t);
      r(x, y, w, h, INK);
      if (room > 0 || allowed < MOST_HELPERS) {
        const agents = everyAgent(crew);
        const easily = Math.floor((h - 1) / 4);
        const most = agents.length > 3 * easily && !paint.isCoarse ? Math.floor(h / 4) : easily;
        const across = Math.min(3, Math.ceil(agents.length / most));
        const down = Math.min(most, Math.ceil(agents.length / across));
        const gap3 = Math.max(4, Math.min(8, Math.floor((h - 1) / down)));
        const thick = gap3 > 5 ? 3 : 2;
        const wide = Math.floor((w - 3) / across);
        const first = y + Math.floor((h - down * gap3 + gap3 - thick) / 2);
        return agents.slice(0, across * down).forEach((helper, i) => {
          const left = x + 2 + Math.floor(i / down) * wide;
          const top = first + i % down * gap3;
          const from = across === 1 ? 5 : across === 2 ? 3 : 0;
          const long = wide - from - 1;
          const soFar = Math.min(0.92, 1 - 1 / (1 + helper.age / 300));
          const filled = helper.cut === void 0 ? soFar + (1 - soFar) * ease(helper.leaving ?? 0, 0, 5) : soFar;
          const ink4 = isCut(helper) ? GRAY : hatOf2(helper.id);
          if (from > 0) r(left, top, from - 2 + (across === 2 ? 1 : 0), thick, ink4);
          r(left + from, top, long, thick, "#2f4468");
          r(left + from, top, Math.max(1, filled * long), thick, ink4);
        });
      }
      const calls3 = helpers.slice(0, 2);
      const tile2 = Math.floor((w - 1 - calls3.length) / calls3.length);
      calls3.forEach((helper, i) => {
        const { id, isBlinking } = helper;
        const left = x + 1 + i * (tile2 + 1);
        if (isCut(helper)) return callDrops(left, y + 1, tile2, h - 2, helper.cut === "failed");
        const middle = left + Math.floor(tile2 / 2);
        const p2 = t + i * 13;
        const tap = p2 % 26 < 19 ? Math.floor(p2 / 2) % 2 : -1;
        const top = y + Math.floor(h / 2) - 4 + (tap === 1 ? 1 : 0);
        const desk2 = y + Math.floor(h / 2) + 2;
        const { color, worn: on } = knownBy(crew, id);
        r(left, y + 1, tile2, h - 2, "#223759");
        miniCloud(middle - 6, top, desk2 + 5 - top);
        if (on === void 0) ownHat(middle - 6, top, color);
        within(left, y + 1, left + tile2, desk2 + 5, () => on?.body(middle - 6, top, desk2 + 5));
        on?.face(middle - 4, top + 2);
        if (isBlinking === true) {
          r(middle - 4, top + 3, 2, 1, INK);
          r(middle + 2, top + 3, 2, 1, INK);
        } else {
          r(middle - 4, top + 2, 1, 2, INK);
          r(middle + 3, top + 2, 1, 2, INK);
        }
        r(middle - 5, desk2, 10, 5, PALE);
        r(middle - 1, desk2 + 2, 2, 1, CLAY);
        r(middle - 7, desk2 + 5, 14, 1, GRAY);
        r(middle - 7, desk2 + (tap === 0 ? 3 : 2), 2, 2, HAND);
        r(middle + 5, desk2 + (tap === 1 ? 3 : 2), 2, 2, HAND);
      });
    },
    stuck: signal
  };
  var RESTS2 = {
    command: (t) => Math.ceil(t / 60) * 60,
    reply: (t) => Math.max(t, t - t % 12 + 8),
    code: (t) => Math.max(t, t - t % 56 + 46) + (t % 56 > 52 ? 102 - t % 56 : 0),
    read: (t) => t - t % 7 + 6,
    web: (t) => Math.max(t, t - t % 60 + 30),
    team: (t) => t,
    stuck: signalRest
  };
  var restOf2 = ({ act, t }) => act === "zeds" ? t : RESTS2[act](t);
  var blank = (x, y, w, h, t) => {
    r(x, y, w, h, BLACK2);
    prompt(x + 2, y + 2);
    if (t % 10 < 5) r(x + 6, y + 1, 2, 3, TERM_GREEN2);
  };
  var tapOf = ({ hands, beat, isPressing }) => {
    if (hands === "still") return isPressing === true ? 1 : -1;
    if (hands === "try") return beat % TRY < 3 ? 1 : -1;
    if (hands === "scroll") return beat % 14 < 2 ? 1 : -1;
    return beat % 30 < 24 ? Math.floor(beat / 2) % 2 : -1;
  };
  var HOPS = { type: [48, 60], scroll: [16, 64], try: [16, TRY] };
  var isFromRight = (beat) => Math.floor(beat / 8) % 2 === 1;
  var handsFor = (scene3) => scene3 === "command" || scene3 === "reply" || scene3 === "code" ? "type" : scene3 === "stuck" ? "try" : "scroll";
  var handsRest = (scene3, computer3, beat) => {
    const hands = handsFor(scene3);
    if (computer3 !== HOPPER && hands === "try") return beat % TRY < 3 ? void 0 : 0;
    if (computer3 !== HOPPER) return hands === "type" ? beat % 30 < 24 && beat % 2 === 1 ? void 0 : 0 : beat % 14 === 1 ? void 0 : 0;
    const [lasts, again] = HOPS[hands];
    const p2 = beat % again;
    if (p2 >= lasts) return 0;
    if (p2 % 8 > 0 && p2 % 8 < 6) return void 0;
    return isFromRight(p2 + 2) ? 8 : 0;
  };
  var watch = (left, y, pose) => {
    const [across, down] = [left + paint.lean + (pose.aside ? -3 : pose.ex ?? 0), y + Math.round(paint.dip) + (pose.ey ?? 0) - (pose.isThinking === true ? 1 : 0)];
    if (paint.turned === 0) eyes(across, down, pose.look ?? "open");
    else turnedFace(paint.head[0], Math.round(across), Math.round(down), 12);
  };
  var monitor = (screen2) => {
    if (paint.isCoarse) r(60, 33, 8, 12, GRAY);
    else r(61, 33, 6, 12, GRAY);
    r(46, 4, 36, 30, GRAY);
    screen2(48, 6, 32, 26);
    r(53, 44, 22, 4, PALE);
  };
  var computer = (about, draw3) => ({ ...about, draw: (pose) => draw3(pose, about.desk) });
  var COMPUTER_LIST = [
    // Right up against it, one stub on the keys.
    computer(
      {
        id: "laptop",
        name: "Laptop",
        head: 27,
        front: 16,
        place: { glass: [48, 14, 32, 25], middle: 24, eyes: 31, stub: [8, 35], side: [37, 25], pass: [31, 35], hands: [void 0, [39, 35]] },
        desk: {
          behind: (screen2) => {
            r(46, 12, 36, 30, GRAY);
            screen2(48, 14, 32, 25);
          },
          keys: () => {
            r(40, 41, 44, 4, PALE);
            r(40, 45, 44, 3, GRAY);
            keys(43, 42, 10, 4);
          }
        },
        bed: () => ON_LAPTOP
      },
      (pose, desk2) => {
        const down = tapOf(pose) === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        desk2.behind(pose.screen);
        desk2.keys();
        legs(12, 44);
        stub(8, 35 + down - lift3);
        stub(35, 35 + down, true);
        body(12, 27 + down, 17 - down);
        hand(39, (down ? 38 : 35) + (low?.[1] ?? 0));
        watch(19, 31 + down, pose);
      }
    ),
    // Too small to reach, so he hops from key to key.
    computer(
      {
        id: "giant",
        name: "Giant keyboard",
        head: 20,
        front: 16,
        place: { glass: [46, 8, 34, 28], middle: 18, eyes: 24, stub: [2, 28], side: [33, 21], pass: [29, 29], hands: [void 0, void 0] },
        desk: {
          // The screen stands on a foot of its own, clear of the keyboard.
          behind: (screen2) => {
            r(44, 6, 38, 34, GRAY);
            screen2(46, 8, 34, 28);
            r(60, 40, 6, 5, GRAY);
            r(53, 45, 20, 3, PALE);
          },
          keys: () => {
            r(2, 40, 39, 4, PALE);
            r(2, 44, 39, 4, GRAY);
            keys(5, 41, 9, 4);
          }
        },
        bed: onGiant
      },
      (pose, desk2) => {
        const [lasts, again] = pose.hands === "still" ? [0, Infinity] : HOPS[pose.hands];
        const beat = pose.beat % again;
        const isHopping = beat < lasts;
        const u = isHopping ? beat % 8 / 8 : 0;
        const isLeft = isFromRight(beat) && (isHopping || pose.hands === "still");
        const height = u < 0.75 ? Math.round(Math.sin(u / 0.75 * Math.PI) * 5) : 0;
        const across = 8 * Math.min(1, u / 0.75);
        const x = isLeft ? 14 - across : 6 + across;
        const lift3 = height > 0 ? 2 : 0;
        desk2.behind(pose.screen);
        desk2.keys();
        if (u >= 0.75) r((isLeft ? 6 : 14) + 2, 40, 20, 2, GOLD);
        legs(x, 36 - height);
        stub(x - 4, 28 - height - lift3 - (pose.lift ?? 0));
        stub(x + 23, 28 - height - lift3, true);
        body(x, 20 - height);
        watch(x + 7, 24 - height, pose);
      }
    ),
    // Behind it, both stubs going, glancing across at the monitor.
    computer(
      {
        id: "big",
        name: "Big keyboard",
        head: 23,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 24, eyes: 27, stub: [8, 32], side: [37, 20], pass: [35, 22], hands: [[8, 36], [36, 36]] },
        desk: {
          behind: monitor,
          keys: () => {
            r(4, 42, 40, 4, PALE);
            r(4, 46, 40, 2, GRAY);
            keys(7, 43, 9, 4);
          }
        },
        bed: () => ON_BIG
      },
      (pose, desk2) => {
        const tap = tapOf(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        desk2.behind(pose.screen);
        stub(8, 32 + down - lift3);
        stub(35, 32 + down, true);
        body(12, 23 + down, 20);
        watch(19, 27 + down, pose);
        desk2.keys();
        hand(8 - lift3 / 3, (tap === 0 ? 39 : 36) - lift3 * 2 + (low?.[0] ?? 0));
        hand(36, (tap === 1 ? 39 : 36) + (low?.[1] ?? 0));
      }
    ),
    // Sitting on the floor with just his toes out, the keyboard pulled in close.
    computer(
      {
        id: "small",
        name: "Small keyboard",
        head: 28,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 22, eyes: 32, stub: [6, 36], side: [36, 21], pass: [34, 22], hands: [void 0, [36, 37]] },
        desk: {
          behind: monitor,
          keys: () => {
            r(34, 44, 16, 4, PALE);
            keys(36, 45, 5, 3);
          }
        },
        bed: () => ON_SMALL
      },
      (pose, desk2) => {
        const down = tapOf(pose) === 1 ? 1 : 0;
        desk2.behind(pose.screen);
        stub(6, 36 + down - (pose.lift ?? 0));
        stub(33, 36 + down, true);
        body(10, 28 + down, 18 - down);
        r(12, 46, 5, 2, HAND);
        r(27, 46, 5, 2, HAND);
        watch(17, 32 + down, pose);
        desk2.keys();
        hand(36, (down ? 40 : 37) + (pose.low?.[1] ?? 0));
      }
    ),
    // Facing out behind it, his work in a window beside him.
    computer(
      {
        id: "behind",
        name: "Behind the laptop",
        head: 20,
        front: 12,
        place: { glass: [44, 6, 36, 24], middle: 22, eyes: 24, stub: [3, 28], side: [35, 18], pass: [31, 20], hands: [[2, 41], [38, 41]] },
        desk: {
          behind: (screen2) => {
            r(42, 2, 40, 30, GRAY);
            r(42, 2, 40, 4, PALE);
            r(44, 3, 2, 2, RED);
            r(47, 3, 2, 2, GOLD);
            r(50, 3, 2, 2, GREEN);
            screen2(44, 6, 36, 24);
          },
          keys: () => {
            r(6, 32, 32, 14, PALE);
            if (paint.isCoarse) r(20, 32, 8, 8, TERMINAL_BADGE);
            else {
              r(17, 35, 10, 8, HAND);
              r(16, 36, 12, 6, HAND);
              promptMark(17.5, 36.5);
            }
            r(2, 45, 40, 3, GRAY);
          }
        },
        bed: () => OVER_LID
      },
      (pose, desk2) => {
        const tap = tapOf(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        const look = pose.hands === "still" || pose.hands === "try" ? 0 : pick([0, 1, 1, 0], Math.floor(pose.t / 9));
        desk2.behind(pose.screen);
        paint.lid = 32;
        body(10, 20 + down, 14);
        delete paint.lid;
        watch(15 + look, 24 + down, pose);
        desk2.keys();
        hand(2 + lift3 * 0.8, (tap === 0 ? 38 : 41) - lift3 * 2.6 + (low?.[0] ?? 0));
        hand(38, (tap === 1 ? 38 : 41) + (low?.[1] ?? 0));
      }
    )
  ];
  var COMPUTER = { id: "computer", title: "At the computer", when: "One for each answer, until it is done", turns: COMPUTER_LIST };
  var COMPUTERS = COMPUTER_LIST.length;
  var computerAt = (place) => pick(COMPUTER_LIST, place);
  var HOPPER = COMPUTER_LIST.findIndex(({ id }) => id === "giant");
  var JUMP = 13;
  var SPARKS = [3, 11];
  var jumpAt = (t, high) => {
    const arc9 = (from, to) => t <= from || t >= to ? 0 : (t - from) / (to - from);
    const hop = (p2) => 4 * p2 * (1 - p2);
    const give = (p2) => Math.sin(p2 * Math.PI);
    return {
      up: high * (hop(arc9(1.5, 7)) + 0.5 * hop(arc9(8, 11.7))),
      squash: high * (0.22 * give(arc9(0, 1.5)) + 0.22 * give(arc9(7, 8)) + 0.15 * give(arc9(11.7, JUMP)))
    };
  };
  var stand = (look, glance = 0, arms = 0, squash3 = 0) => {
    legs(12, 44);
    stub(8, 36 - arms + squash3);
    stub(35, 36 - arms + squash3, true);
    body(12, 28 + squash3, 16 - squash3);
    eyes(16 + glance, 32 + squash3, look, 14);
  };
  var smiles = (t, arms = 0, squash3 = 0) => stand(t < 23 ? "happy" : "open", 0, arms, squash3);
  var hopsTwice = (t) => {
    const { up, squash: squash3 } = jumpAt(t, 7);
    if (t >= SPARKS[0] && t < SPARKS[1]) {
      const u = (t - SPARKS[0]) / (SPARKS[1] - SPARKS[0]);
      const spread = 1 - (1 - u) ** 2;
      const sparks = [[-20, -8, GOLD], [-11, -15, GREEN], [0, -18, PALE], [11, -15, RED], [20, -8, GOLD]];
      sparks.forEach(([dx, dy, color]) => r(23 + dx * spread, 28 + dy * spread, u > 0.7 ? 1 : 2, u > 0.7 ? 1 : 2, color));
    }
    paint.drop -= up;
    smiles(t, Math.min(4, up), Math.round(squash3));
  };
  var CHEER = {
    id: "done",
    title: "Finished",
    when: "Once an answer is done",
    mayBeNone: true,
    without: "He only smiles.",
    turns: [{ id: "hops", name: "Hops twice", lasts: JUMP, still: 6, draw: hopsTwice }]
  };
  var letterZ = (x, y, isBig, first, last2) => {
    const rows2 = isBig ? ["####", "..#.", ".#..", "####"] : ["###", ".#.", "###"];
    rows2.forEach((row2, j) => {
      if (j < first || j > last2) return;
      const from = row2.indexOf("#");
      r(x + from * 2, y + j * 2, (row2.lastIndexOf("#") - from + 1) * 2, 2, LINE);
    });
  };
  var littleScreen = (x, y, kind, t, frame3) => {
    const back = kind === 0 ? BLACK2 : kind === 1 ? PAPER : "#162747";
    const last2 = Math.floor(t / 14);
    const lines = (many, line3) => times(many, (j) => {
      const i = last2 + j;
      const indent = kind === 0 && i % 3 === 0 ? 2 : kind === 2 ? pick([0, 2, 2, 4, 2], i) : 0;
      const whole3 = Math.min(12 - indent, pick([9, 6, 11, 4, 8, 10, 5], i));
      line3(i, j, indent, j === many - 1 ? Math.min(whole3, t % 14 * 1.1) : whole3);
    });
    if (paint.isCoarse) {
      r(x + 1, y + 1, 12, 10, back);
      return paint.isCoarsest ? void 0 : lines(2, (_, j, indent, long) => r(x + 2 + indent, y + 3 + j * 4, Math.min(long, 9 - indent), 2, frame3));
    }
    r(x, y, 14, 11, back);
    lines(4, (i, j, indent, long) => {
      const color = kind === 0 ? TERM_GREEN2 : kind === 1 ? i % 4 === 0 ? CLAY : LINE : pick([BLUE, PALE, GOLD, MINT, PALE], i);
      if (kind === 0 && i % 3 === 0) r(x + 1, y + 1 + j * 2.5, 1, 1, GOLD);
      r(x + 1 + indent, y + 1 + j * 2.5, long, 1, color);
    });
  };
  var helperAt = (left, helper, { color, worn: on }, tiny) => {
    const { id, age, cut, drop: down = 0, stride = 0, isBlinking, reads: reads3 } = helper;
    const leaving = cut === void 0 && reads3 === void 0 ? helper.leaving : void 0;
    const { ey, isNodding: isNodding3 } = reads3 === void 0 ? { ey: 0, isNodding: false } : attends(reads3);
    const holds3 = reads3 !== void 0 && isHolding(reads3);
    paint.origin = left + INSET - (paint.isCoarse ? 1 : 0);
    paint.drop = down;
    const sitting = () => paint.isCoarse ? void 0 : tiny.forEach((one) => tinyAt(one, hatOf2(one.id)));
    if (isCut(helper)) {
      gaveOut(helper.leaving ?? 0, cut === "failed", color, isBlinking === true, on);
      return sitting();
    }
    const t = age + id * 13;
    const isDone = leaving !== void 0;
    const isDown = !isDone && reads3 === void 0 && t % 26 < 19 && Math.floor(t / 2) % 2 === 1;
    const { up, squash: squash3 } = jumpAt(leaving ?? 0, 4);
    const give = Math.round(squash3);
    const top = 37 + ((isDown || isNodding3) && !paint.isCoarse ? 1 : 0) + give;
    const frame3 = on === void 0 ? GRAY : color;
    r(17, 32, 16, paint.isCoarse ? 16 : 13, frame3);
    littleScreen(18, 33, id % 3, t, frame3);
    sitting();
    if (reads3?.how === "face") hisFace(18, 33, reads3, frame3);
    if (holds3) heldPage(reads3);
    if (!paint.isCoarse) {
      r(14, 45, 20, 2, PALE);
      r(14, 47, 20, 1, GRAY);
    }
    if (isDone && leaving >= SPARKS[0] && leaving < SPARKS[1] - 1) {
      const u = (leaving - SPARKS[0]) / (SPARKS[1] - 1 - SPARKS[0]);
      const spread = 1 - (1 - u) ** 2;
      const size = u > 0.6 ? 0.5 : 1;
      [[-6, -4], [0, -7], [6, -4]].forEach(([dx, dy]) => put(7 + Math.round(dx * spread * 2) / 2, 30 + Math.round(dy * spread * 2) / 2, size, size, GOLD));
    }
    paint.drop = down - up;
    miniLegs(0, stride);
    const pieces = (draw3) => {
      const { length } = paint.parts;
      draw3();
      return paint.parts.slice(length).map((_, i) => length + i);
    };
    const [leftAt, rightAt] = [top + (isDone ? 2 : 4), top + (isDone || holds3 ? 2 : 4)];
    r(0, leftAt, 2, 2, CLAY);
    on?.arm(0, leftAt, false);
    const arm = pieces(() => {
      r(12, rightAt, 2, 2, CLAY);
      on?.arm(13, rightAt, true);
    });
    on?.side(0, leftAt + 2, top + 5, false);
    on?.side(13, rightAt + 2, top + 5, true);
    miniCloud(1, top, 46 - top);
    if (on === void 0) ownHat(1, top, color);
    else on.body(1, top, 46);
    const grip = Math.round(isDown ? 43 : holds3 ? holdsAt(reads3) : 41);
    const hold2 = pieces(() => {
      if (isDone) return;
      r(13, grip, 2, 2, HAND);
      on?.arm(13, grip, true);
    });
    Object.assign(clicked, { arm: [...arm, ...hold2], sew: (by) => on?.side(13, rightAt + 2 - by, top + 5, true), face: on?.face });
    if (clicked.mini?.(id) === true) return;
    on?.face(4, top + 2 + (isDone || isNodding3 ? 0 : ey));
    miniEyes().forEach((q3) => {
      if (isDone && !paint.isCoarse) {
        r(q3 - 1, top + 3, 1, 1, INK);
        r(q3, top + 2, 1, 1, INK);
        r(q3 + 1, top + 3, 1, 1, INK);
      } else if (isBlinking === true || isNodding3) r(q3 - 1, top + 3, 2, 1, INK);
      else r(q3, top + 2 + ey, 1, 2, INK);
    });
  };
  var isScreenAct = (scene3) => Object.hasOwn(SCREENS, scene3);
  var everyAgent = ({ helpers, tiny = [] }) => {
    const others = tiny.filter((one) => !helpers.some(({ id }) => id === one.id));
    return [...helpers.flatMap((helper) => [helper, ...others.filter(({ of: of3 }) => of3 === helper.id)]), ...others.filter(({ of: of3 }) => !helpers.some(({ id }) => id === of3))];
  };
  var ALONE = { helpers: [], room: 0 };
  var WAKES_AT = 9;
  var frame = (scene3, t, computer3, shown, crew = ALONE, down = 0, idle2, isBlinking = false, between3 = {}) => {
    paint.isBlinking = isBlinking;
    paint.parts = [];
    const { helpers, room } = crew;
    const { cover, aloft = 1, isResting = false, leaving = 0, off = 0, cap: cap3 = 1, cocoa = 1, show: show3, planes = [], rung, guests = [{}, {}] } = between3;
    const his2 = room * HELPER_WIDTH;
    const isBeside = ({ place, isHidden }) => place <= room - 1 && isHidden !== true;
    helpers.filter(isBeside).forEach((helper) => helperAt(his2 - (helper.place + 1) * HELPER_WIDTH, helper, knownBy(crew, helper.id), (crew.tiny ?? []).filter(({ of: of3 }) => of3 === helper.id)));
    paint.origin = his2 + LEFT;
    paint.drop = down;
    dress(between3.outfit, between3.cap);
    const resting = (x, y, w, h, what) => what === void 0 ? blank(x, y, w, h, t) : what.act === "zeds" ? zeds(x, y, w, h, what.t) : SCREENS[what.act](x, y, w, h, restOf2(what), crew, t);
    const covering = (now) => (x, y, w, h) => {
      if (cover === void 0) now(x, y, w, h);
      else {
        const edge4 = y + Math.round(h * cover.by);
        within(x, edge4, x + w, y + h, () => resting(x, y, w, h, cover.from));
        within(x, y, x + w, edge4, () => now(x, y, w, h));
      }
      if (show3 !== void 0 && staged?.screen !== void 0) {
        const edge4 = y + Math.round(h * (show3.isOver === true ? 1 - show3.over : show3.over));
        within(x, show3.isOver === true ? edge4 : y, x + w, show3.isOver === true ? y + h : edge4, staged.screen);
      }
      if (off > 0) goesOff(x, y, w, h, off);
    };
    const hisBeat = show3?.keys ?? between3.beat;
    const staged = show3 && stage(show3, computerAt(computer3).place, computer3 === HOPPER && isFromRight(hisBeat ?? 0), (id) => knownBy(crew, id));
    const attending = ({ ex, ey, isAside: aside, look, lift: lift3, low }) => ({ ex, ey, aside, look, lift: lift3, low, hands: show3?.keys === void 0 ? "still" : "type" });
    const isCalled = helpers.some((helper) => isCut(helper) && isBeside(helper) && isIn(helper.leaving ?? 0, ...NOTICED));
    const thoughtAt = (beat, at5, size) => thought(computer3 === HOPPER && isFromRight(beat) ? 8 : 0, computerAt(computer3).head, at5, size);
    const silly = between3.silly && SILLIES[between3.silly.which];
    const { t: into2 = 0, into: still = 1 } = between3.silly ?? {};
    const daft = (ex, ey) => {
      const { dip = 0, lean = 0, turned = 0, arms = [0, 0], feet = [0, 0], offKeys = 0, ex: x = ex, ey: y = ey, look = "open" } = silly?.pose(into2) ?? {};
      const back = (from, to) => from + (to - from) * still;
      return { dip: dip * still, lean: lean * still, turned: turned * still, arms: [arms[0] * still, arms[1] * still], feet, offKeys: offKeys * still, ex: back(ex, x), ey: back(ey, y), look: still < 0.5 ? "open" : look };
    };
    const no2 = between3.shake === void 0 ? void 0 : shaking(between3.shake, scene3 !== "idle");
    const refusing = no2 && { aside: false, ex: no2.ex };
    paint.lean = no2?.lean ?? 0;
    if (scene3 === "think" || scene3 === "pause" || scene3 === "lost") {
      const beat = hisBeat ?? 0;
      const { dip, lean, turned, arms, offKeys, ex, ey, look } = daft(0, 0);
      if (silly !== void 0) Object.assign(paint, { dip, lean, turned: Math.round(turned), raised: arms });
      computerAt(computer3).draw({
        t,
        beat,
        hands: "still",
        // He sits turned a little toward his screen, so any further and an eye would be off his face.
        ...silly !== void 0 && { ex: Math.min(2, ex), ey, look, low: [14 * offKeys, 14 * offKeys] },
        aside: isCalled,
        isPressing: off > 0 && off < 0.4,
        isThinking: scene3 === "think",
        screen: covering((x, y, w, h) => resting(x, y, w, h, shown)),
        ...refusing,
        ...staged && attending(staged)
      });
      Object.assign(paint, { dip: 0, turned: 0, raised: [0, 0] });
      if (silly !== void 0) silly.draw(into2, { x: computer3 === HOPPER && isFromRight(beat) ? 8 : 0, y: computerAt(computer3).head, size: aloft, front: computerAt(computer3).front, into: still, plain: t });
      else if (scene3 === "think") thoughtAt(beat, t, aloft);
    } else if (isScreenAct(scene3)) {
      const tries = scene3 === "stuck" ? trying(t, shown?.t ?? t, leaving) : void 0;
      paint.lean += tries?.lean ?? 0;
      paint.shrug = tries?.shrug ?? 0;
      computerAt(computer3).draw({
        t,
        beat: hisBeat ?? t,
        hands: isResting ? "still" : handsFor(scene3),
        isPressing: off > 0 && off < 0.4,
        ex: tries?.ex,
        look: tries?.look,
        aside: isCalled || scene3 === "team" && helpers.some(isBeside) && t % 70 > 44,
        screen: covering((x, y, w, h) => SCREENS[scene3](x, y, w, h, shown?.t ?? t, crew)),
        ...refusing,
        ...staged && attending(staged)
      });
      paint.shrug = 0;
    } else if (scene3 === "ponder") {
      const looks = t % 60 < 34 ? 2 : -1;
      if (silly === void 0) {
        him2({ ex: looks, ey: -1 });
        thought(0, 28, t, aloft);
      } else {
        const { dip, lean, turned, arms, feet, ex, ey, look } = daft(looks, -1);
        const pose = { squash: dip, lean, left: arms[0], right: arms[1], ex, ey, look, feet: [feet[0], feet[1], feet[0], feet[1]] };
        if (Math.round(turned) === 0) him2(pose);
        else turning(turned, pose);
        silly.draw(into2, { x: 0, y: 28, size: aloft, front: 16, into: still, plain: t });
      }
    } else if (scene3 === "done") {
      ;
      (CHEER.turns[between3.cheer ?? 0]?.draw ?? smiles)(t);
    } else if (scene3 === "sleep") {
      const breath = t % 30 < 15 ? 0 : 1;
      legs(12, 44);
      stub(8, 36);
      stub(35, 36, true);
      body(12, 28 + breath, 16 - breath);
      eyes(16, 32 + breath, (rung ?? 0) > WAKES_AT ? "open" : "shut", 14);
      nightcap(28 + breath, between3.cap ?? 0);
      [0, 20, 40].forEach((offset) => {
        const u = (t + offset) % 60;
        const rows2 = u < 18 ? 3 : 4;
        if (u < 46 && u <= t) letterZ(42 + u * 0.46, 20 - u * 0.42, u >= 18, rows2 - Math.min(46 - u, Math.ceil(rows2 * aloft)), u);
      });
    } else if (scene3 === "spent") goodnight(t, cap3, cocoa, leaving, (rung ?? 0) > WAKES_AT);
    else if (scene3 === "nap") {
      const page6 = shown?.act === "zeds" ? shown.t : FULL_PAGE;
      const { bed, desk: desk2, place } = computerAt(computer3);
      napping(bed(isFromRight(hisBeat ?? 0)), desk2, place.glass[0], covering((x, y, w, h) => zeds(x, y, w, h, page6)), { t, rung, leaving }, between3.clock);
    } else if (scene3 === "flop") flopped({ t, rung, leaving });
    else if (scene3 === "bar") atTheBar({ t, rung, leaving }, guests, between3.clock);
    else if (between3.arriving !== void 0) arrive(between3.arriving.which, between3.arriving.t);
    else if (scene3 === "compact") compacting(between3.press ?? { n: Math.floor(t / ROUND2), p: t % ROUND2, up: 1, sat: 1 }, batchLine, isCalled);
    else {
      const passing = idle2 === void 0 ? void 0 : IDLES[idle2.which];
      const { over, how } = between3.leftOn ?? {};
      const isGlad = over !== void 0 && over > 5 && how === "completed";
      if (passing === void 0 || idle2 === void 0) stand(isGlad ? "happy" : "open", no2 !== void 0 ? no2.ex + no2.lean : isCalled ? -3 : isGlad ? 1 : over !== void 0 ? 3 : 0);
      else {
        paint.into = idle2.into ?? 1;
        passing.draw(idle2.t, Math.min(idle2.free ?? 0, his2));
        paint.into = 1;
      }
    }
    paint.lean = 0;
    if (staged?.thought !== void 0) thoughtAt(hisBeat ?? 0, staged.thought.t, staged.thought.size);
    sew();
    if (between3.leftOn !== void 0) leftOn(between3.leftOn);
    if (between3.clock !== void 0 && (scene3 === "flop" || scene3 === "spent" || scene3 === "sleep")) clock(between3.clock);
    staged?.front?.();
    if (planes.length > 0) {
      paint.origin = paint.drop = 0;
      within(0, 0, his2 + WIDTH, HEIGHT, () => planes.forEach((plane3) => flying(plane3, plane3.place ?? helpers.find(({ id }) => id === plane3.to)?.place ?? 0, room)));
    }
    return paint.parts;
  };

  // src/art/motion.ts
  var FRAME_MS = 33;
  var FRAMES_PER_TICK = 3;
  var LEAST_THINKING = 8;
  var LEAST_WORKING = 15;
  var LEAST_DONE = 12;
  var DONE_FOR = 28;
  var LINGER = 10;
  var PAUSE_FOR = 300;
  var ASLEEP_AFTER = 3e3;
  var FIRST_IDLE = 40;
  var IDLE_GAP = 400;
  var FIRST_SILLY = 40;
  var SILLY_GAP = 200;
  var REMEMBERS = 12;
  var RISE = 13;
  var DUCK = 8;
  var WALK = 21;
  var FINISH = 15;
  var PUT_AWAY = 12;
  var ALOFT = 6;
  var COVER = 6;
  var HELPER_HEIGHT = 16;
  var DRESSED_HEIGHT = 28;
  var APART2 = 4;
  var TINY_RISE = 10;
  var SLOWLY = 0.55;
  var STAGGER = 2;
  var GETS_THROUGH = 24;
  var GOES_OFF = 15;
  var DON = 18;
  var DOFF = 14;
  var CLOCK_UP = 15;
  var CLOCK_GOES = 1.5;
  var TERMINAL_HEIGHT = 26;
  var LEAVES_ON = 7;
  var IS_NEWS = 100;
  var COMES_UP = 26;
  var SINKS = 30;
  var SINKS_FAST = 16;
  var SITS_DOWN = 9;
  var FROM_DESK = 39;
  var HURRIES = 1.5;
  var WINDING_DOWN = LINGER + Math.round((DUCK + RISE) / FRAMES_PER_TICK) + DONE_FOR;
  var BLINK = 2;
  var BLINK_GAP = [30, 70];
  var DOUBLE_GAP = 2;
  var DOUBLES = 0.2;
  var gap = () => BLINK_GAP[0] + Math.floor(Math.random() * (BLINK_GAP[1] - BLINK_GAP[0] + 1));
  var lids = () => ({ shut: 0, next: gap(), isSecond: false });
  var blink = (eyes3) => {
    if (eyes3.shut > 0) {
      eyes3.shut -= 1;
      return;
    }
    eyes3.next -= 1;
    if (eyes3.next > 0) return;
    const isDouble = !eyes3.isSecond && Math.random() < DOUBLES;
    Object.assign(eyes3, { shut: BLINK, next: isDouble ? DOUBLE_GAP : gap(), isSecond: isDouble });
  };
  var LOOKS2 = 5;
  var nextLook = (stays, leaves = [], had) => {
    const many = Array.from({ length: LOOKS2 }, (_, look) => [...stays, ...stays, ...leaves].filter((one) => one === look).length);
    const fewest = Math.min(...many);
    return had !== void 0 && many[had] === fewest ? had : many.indexOf(fewest);
  };
  var newMini = ({ doing, helpers, tiny, wants: wants2 }, id) => {
    const place = helpers.length;
    const look = doing.looks?.find((one) => one.id === id)?.look ?? nextLook(helpers.filter(({ leaving }) => leaving === void 0).map(({ look: look2 }) => look2), helpers.filter(({ leaving }) => leaving !== void 0).map(({ look: look2 }) => look2));
    return { id, age: tiny.find((one) => one.id === id)?.age ?? 0, place, from: place, to: place, risen: 0, walked: WALK, ducked: 0, isHidden: true, lids: lids(), look, wears: wants2.minis[look] ?? NOTHING };
  };
  var newSmall = ({ id, of: of3 }) => ({ id, of: of3, age: 0, risen: 0, ducked: 0, drop: TINY_HEIGHT, lids: lids() });
  var popUp2 = (p2) => 1 + 2.4 * (p2 - 1) ** 3 + 1.4 * (p2 - 1) ** 2;
  var duck = (p2) => p2 * p2;
  var downAt2 = (frames) => frames < DUCK ? duck(frames / DUCK) : 1 - popUp2((frames - DUCK) / RISE);
  var stroll = (p2) => (1 - Math.cos(p2 * Math.PI)) / 2;
  var cheersFor = ({ cheer }) => CHEER.turns[cheer ?? -1]?.lasts ?? 0;
  var leastFor = (scene3) => {
    if (scene3 === "think" || scene3 === "ponder") return LEAST_THINKING;
    if (scene3 === "done") return LEAST_DONE;
    return isScreenAct(scene3) ? LEAST_WORKING : 0;
  };
  var hasThought = (scene3) => scene3 === "think" || scene3 === "ponder";
  var hasAloft = (scene3) => hasThought(scene3) || scene3 === "sleep";
  var fullAloft = (scene3) => hasAloft(scene3) ? ALOFT : 0;
  var seatOf = (scene3, computer3) => scene3 === "think" || scene3 === "pause" || scene3 === "lost" || scene3 === "nap" || isScreenAct(scene3) ? computer3 : -1;
  var sceneOf = ({ act, spent }) => {
    if (act !== "spent" || spent === void 0) return act;
    if (spent.how === "slump") return spent.isAtDesk ? "nap" : "flop";
    return spent.how === "bar" ? "bar" : "spent";
  };
  var isSpent = (scene3) => scene3 === "spent" || scene3 === "nap" || scene3 === "flop" || scene3 === "bar";
  var isOutOfUsage = ({ scene: scene3, cap: cap3 }) => isSpent(scene3) || scene3 === "sleep" && cap3 > 0;
  var isNapping = ({ scene: scene3 }) => scene3 === "nap" || scene3 === "flop";
  var isSameSeat = (live2) => seatOf(live2.scene, live2.computer) === seatOf(live2.wanted, live2.doing.computer);
  var STRETCHES = IDLES.findIndex(({ name }) => name === "Stretches");
  var isDressing = (live2) => live2.isChanging === true && live2.wanted === live2.scene && isSameSeat(live2);
  var isAway = ({ idle: idle2 }) => idle2 !== void 0 && idle2.away === void 0 && (IDLES[idle2.which]?.at?.(idle2.t, idle2.free ?? 0) ?? 0) < -OWN;
  var needsTheirPlace = ({ idle: idle2 }) => {
    const { at: at5, lasts } = IDLES[idle2?.which ?? -1] ?? { lasts: 0 };
    if (idle2 === void 0 || idle2.away !== void 0 || at5 === void 0) return false;
    return Array.from({ length: Math.max(0, lasts - idle2.t) }, (_, i) => at5(idle2.t + i, idle2.free ?? 0)).some((dx) => dx < -OWN);
  };
  var isOnFeet = (live2) => seatOf(live2.scene, 0) === -1 && (live2.swap === void 0 || live2.swap >= DUCK || isDressing(live2) || isSameSeat(live2) && isAway(live2));
  var isShowingEnd = ({ leftOn: leftOn3, scene: scene3, wanted }) => leftOn3?.over !== void 0 && leftOn3.over < showsEnd(leftOn3.how) && seatOf(scene3, 0) === -1 && seatOf(wanted, 0) !== -1;
  var isHeld = (live2) => live2.since + live2.mailed < leastFor(live2.scene) || live2.isMinding === true || live2.lingered > 0 && live2.lingered < LINGER || isShowingEnd(live2) || isShaking(live2) || live2.off !== void 0 && !isSpent(live2.wanted);
  var isThrough = ({ scene: scene3, wanted }) => scene3 === "stuck" && wanted !== "stuck" && (wanted === "think" || isScreenAct(wanted));
  var isShaking = ({ shake }) => shake !== void 0 && shake.t > 0;
  var isUnhurried = ({ wanted }) => wanted === "idle" || isSpent(wanted) || wanted === "pause" || wanted === "lost";
  var isOffLaptop = (live2) => {
    const { press: press3, wanted } = live2;
    if (press3 === void 0 || press3.up < 1) return press3 === void 0 || seatOf(wanted, 0) !== -1 || press3.up === 0 && press3.sat === 0;
    return seatOf(wanted, 0) !== -1 && (isUnhurried(live2) ? press3.isLast === true && press3.p >= LAST_PRESS : canGetOff(press3.p));
  };
  var isSeated = ({ scene: scene3, swap, finishing, press: press3 }) => scene3 === "compact" && swap === void 0 && finishing === void 0 && press3 !== void 0 && press3.up === 1 && press3.sat === 1;
  var hasMoment = (live2) => isSeated(live2) && canLookUp(live2.press?.p ?? 0);
  var isFinished = (live2) => {
    if (live2.cover !== void 0 || live2.idle !== void 0 || live2.silly !== void 0 || live2.cocoa > 0 || (live2.cap > 0 || live2.clock > 0) && live2.wanted !== "sleep") return false;
    if (live2.scene === "nap" || live2.scene === "flop" || live2.scene === "bar") return live2.rung !== void 0 && live2.rung >= wakesIn(live2) ? true : (live2.finishing ?? 0) >= PUT_AWAY;
    if (hasAloft(live2.scene)) return live2.aloft === 0;
    if (live2.scene === "done") return live2.since >= cheersFor(live2);
    return !isScreenAct(live2.scene) || live2.isResting === true && (live2.shown === void 0 || restOf2(live2.shown) === live2.shown.t);
  };
  var show = (live2, shown) => {
    live2.cover = { from: live2.shown, for: 0 };
    if (shown === void 0) delete live2.shown;
    else live2.shown = shown;
  };
  var recall = (live2) => {
    const { task } = live2.doing;
    if (live2.shown?.act !== (task ?? void 0)) show(live2, task === null ? void 0 : { act: task, t: 100 });
    if (live2.shown !== void 0) live2.shown.t = restOf2(live2.shown);
  };
  var guestsOf = ({ minis: [first, second] }) => [first, second];
  var change = (live2) => {
    live2.guests = guestsOf(live2.wants);
    const wasOut = isOutOfUsage(live2);
    const isWoken = live2.rung !== void 0 && live2.wanted === "idle" && live2.scene !== "bar";
    const took = live2.scene === "compact" ? 0 : Math.round((live2.finishing ?? 0) / FRAMES_PER_TICK);
    live2.untilIdle = Math.max(0, FIRST_IDLE - (live2.scene === "done" ? WINDING_DOWN : took));
    live2.beat = live2.computer === live2.doing.computer ? handsRest(live2.scene, live2.computer, live2.beat) ?? 0 : 0;
    live2.scene = live2.wanted;
    live2.computer = live2.doing.computer;
    live2.since = live2.scene === "pause" || live2.scene === "lost" || live2.scene === "idle" ? took : 0;
    live2.aloft = live2.mailed = 0;
    live2.untilSilly = Math.max(0, FIRST_SILLY - took);
    delete live2.idle;
    delete live2.silly;
    delete live2.finishing;
    delete live2.isResting;
    delete live2.cover;
    delete live2.off;
    delete live2.rung;
    delete live2.isAgain;
    if (!wasOut || !isOutOfUsage(live2)) live2.clock = 0;
    if (isWoken) live2.idle = { which: STRETCHES, t: 0, free: 0 };
    if (live2.scene === "nap") show(live2, { act: "zeds", t: BEFORE_KEY });
    if (live2.scene === "done") live2.cheer = pickPlace(CHEER, live2.chosen, CHEER.turns[live2.cheer ?? -1]?.id);
    if (isScreenAct(live2.scene) && live2.shown?.act !== live2.scene) show(live2, { act: live2.scene, t: 0 });
    if (live2.scene === "lost" && live2.shown?.act !== "stuck") show(live2, { act: "stuck", t: 0 });
    if (live2.scene === "compact") live2.press = { n: (live2.press?.n ?? -1) + 1, ...live2.swap === void 0 ? { p: 0, up: 0, sat: 0 } : { p: FROM_DESK, up: 1, sat: 1 } };
    if (live2.scene === "stuck" && live2.shown !== void 0) live2.shown.t = live2.beat;
    if (live2.scene === "think" || live2.scene === "pause") recall(live2);
    if (live2.swap !== void 0 || seatOf(live2.scene, 0) === -1) delete live2.cover;
  };
  var freeSeat = ({ tiny }, of3) => Array.from({ length: SEATS }, (_, seat) => seat).find((seat) => !tiny.some((one) => one.of === of3 && one.seat === seat));
  var lastOf = ({ turns }, many) => turns[(many + turns.length - 1) % turns.length]?.id ?? "";
  var begin = (doing, everyone = NOBODY, arrives, most = MOST_HELPERS, chosen = {}, now = doing.spent?.from ?? 0) => {
    const wanted = doing.act === "done" ? "idle" : sceneOf(doing);
    const isArriving = arrives !== void 0 && ARRIVALS[arrives] !== void 0;
    const scene3 = isArriving ? "idle" : wanted;
    const seen = doing.mail?.at(-1)?.id ?? 0;
    const post2 = { waiting: [], seen, last: { message: lastOf(MESSAGE, seen), letter: lastOf(LETTER, seen) } };
    const live2 = { doing, wanted: scene3, scene: scene3, since: 0, part: 0, beat: 0, aloft: 0, cap: 0, cocoa: 0, now, isTwelve: isTwelve(), clock: 0, lingered: 0, computer: doing.computer, helpers: [], tiny: [], most, chosen, lids: lids(), outfit: everyone.him, guests: guestsOf(everyone), wants: everyone, post: post2, refusals: doing.refusals ?? 0, mailed: 0, planes: [], untilSilly: FIRST_SILLY, untilIdle: FIRST_IDLE, lately: [] };
    change(live2);
    live2.wanted = wanted;
    if (isArriving) live2.arriving = { which: arrives, t: 0, held: 0 };
    delete live2.cover;
    live2.aloft = fullAloft(scene3);
    if (doing.spent !== void 0) live2.alarm = doing.spent;
    if (scene3 === "spent") live2.cap = live2.cocoa = 1;
    if (isSpent(scene3)) settle(live2);
    if (live2.press !== void 0) live2.press.up = live2.press.sat = 1;
    if (doing.shell === "running" && isOnFeet(live2) && scene3 !== "bar") live2.leftOn = { risen: RISE, ducked: 0, age: 0, how: doing.shell };
    doing.helpers.forEach((id, i) => live2.helpers.push({ ...newMini(live2, id), ...i < most && { risen: RISE, isHidden: false } }));
    doing.tiny?.forEach((one) => {
      const seat = freeSeat(live2, one.of);
      const isShown = live2.helpers.some(({ id, isHidden }) => id === one.of && isHidden === false);
      live2.tiny.push({ ...newSmall(one), ...isShown && seat !== void 0 && { seat, risen: TINY_RISE, drop: 0 } });
    });
    return live2;
  };
  var settle = (live2) => {
    if (isNapping(live2)) live2.since = STILL_ASLEEP;
    if (live2.scene === "bar") live2.since = STILL_BAR;
    if (live2.scene === "nap") live2.shown = { act: "zeds", t: FULL_PAGE };
    live2.clock = hasAlarm(live2) ? CLOCK_UP : 0;
  };
  var hasAlarm = ({ alarm: alarm3 }) => alarm3?.until !== void 0;
  var setClock = (live2, spent) => {
    const { alarm: alarm3, clock: clock3, now } = live2;
    if (live2.isAgain === true || JSON.stringify(spent) === JSON.stringify(alarm3)) return;
    if (clock3 >= CLOCK_UP && isOutOfUsage(live2) && alarm3?.until !== void 0 && now >= alarm3.until && spent.until !== alarm3.until) Object.assign(live2, { rung: 0, isAgain: true });
    else live2.alarm = spent;
  };
  var hear = (live2, doing) => {
    const next2 = sceneOf(doing);
    if (sceneOf(live2.doing) !== next2) live2.wanted = next2;
    if (doing.spent !== void 0) setClock(live2, doing.spent);
    if ((doing.refusals ?? 0) > live2.refusals) live2.shake = { age: 0, t: 0 };
    live2.refusals = doing.refusals ?? 0;
    const wasRunning = live2.doing.shell === "running";
    live2.doing = doing;
    let behind3 = 0;
    live2.helpers.forEach((helper) => {
      if (doing.helpers.includes(helper.id)) {
        if (helper.ducked > 0) return;
        delete helper.leaving;
        delete helper.cut;
      } else if (helper.leaving === void 0) {
        const how = doing.cut?.find(({ id }) => id === helper.id)?.how;
        helper.leaving = how === void 0 ? 0 : -STAGGER * behind3++;
        if (how !== void 0) helper.cut = how;
      }
    });
    if (live2.leftOn !== void 0 && live2.leftOn.ducked === 0) {
      const { leftOn: leftOn3 } = live2;
      leftOn3.how = doing.shell ?? "stopped";
      if (leftOn3.how === "running") delete leftOn3.over;
      else leftOn3.over ??= 0;
    } else if (wasRunning && (doing.shell === "completed" || doing.shell === "failed")) live2.ended = { how: doing.shell, age: 0 };
    if (doing.shell === "running") delete live2.ended;
    doing.helpers.forEach((id) => {
      if (!live2.helpers.some((helper) => helper.id === id)) live2.helpers.push(newMini(live2, id));
    });
  };
  var wake = (live2) => {
    live2.wanted = live2.cap > 0 ? "spent" : "idle";
    change(live2);
    live2.untilIdle = IDLE_GAP;
  };
  var passTime = (live2, isWatched, room) => {
    if (live2.idle !== void 0) {
      if (live2.idle.away !== void 0) return;
      live2.idle.t += 1;
      if (live2.idle.t < (IDLES[live2.idle.which]?.lasts ?? 0)) return;
      delete live2.idle;
      live2.untilIdle = IDLE_GAP;
    } else if (live2.untilIdle > 0) live2.untilIdle -= 1;
    else if (isWatched) {
      const { lately, chosen } = live2;
      const which = pickPlace(IDLE, chosen, void 0, (one) => !lately.includes(IDLES.indexOf(one))) ?? pickPlace(IDLE, chosen, IDLES[lately[0] ?? -1]?.id);
      if (which === void 0) return;
      live2.idle = { which, t: 0, free: live2.helpers.length === 0 ? room * HELPER_WIDTH : 0 };
      live2.lately = [which, ...lately].slice(0, Math.min(REMEMBERS, Math.floor(tickedOf(IDLE, chosen).length / 2)));
    }
  };
  var beSilly = (live2, isWatched) => {
    const { silly, doing, scene: scene3, wanted, untilSilly } = live2;
    if (silly !== void 0) {
      if (silly.away !== void 0) return;
      silly.t += 1;
      if (silly.t < (SILLIES[silly.which]?.lasts ?? 0)) return;
      delete live2.silly;
      live2.untilSilly = SILLY_GAP;
      return;
    }
    const one = SILLIES[doing.silly ?? -1];
    if (one === void 0 || !isTicked(SILLY, one, live2.chosen) || !hasThought(scene3) || wanted !== scene3 || !isSameSeat(live2) || one.isAtDesk === true && scene3 === "ponder") return;
    if (live2.finishing !== void 0 || live2.stop !== void 0 || live2.show !== void 0 || live2.isChanging === true) return;
    if (untilSilly > 0) live2.untilSilly -= 1;
    else if (isWatched) live2.silly = { which: doing.silly ?? 0, t: 0 };
  };
  var isHoldingStill = ({ isLookingUp: isLookingUp3, isChanging, shake }) => isLookingUp3 === true || isChanging === true || shake !== void 0;
  var moveHands = (live2, isWorking) => {
    if (isWorking && live2.isResting !== true) live2.beat += 1;
    const rest = live2.finishing === void 0 && live2.stop === void 0 && !isHoldingStill(live2) ? void 0 : handsRest(live2.scene, live2.computer, live2.beat);
    if (rest === void 0 || live2.isResting === true) return;
    live2.beat = rest;
    live2.isResting = true;
  };
  var wakesIn = ({ scene: scene3 }) => scene3 === "nap" ? WAKES : scene3 === "flop" ? WAKES_ON_BOX : scene3 === "bar" ? LEAVES_IN : QUIET + 2;
  var looksFor = (live2) => isNapping(live2) ? LOOKS_AGAIN : live2.scene === "bar" ? TOASTED : QUIET + 2;
  var isWaking = (live2) => {
    if (!isOutOfUsage(live2) || live2.swap !== void 0 || live2.finishing !== void 0) return false;
    if (live2.rung !== void 0 && live2.wanted === live2.scene) live2.isAgain = true;
    if (live2.isAgain === true) return live2.wanted === live2.scene || live2.wanted === "sleep";
    if (live2.wanted !== "idle") return false;
    if (live2.rung === void 0) {
      const isDeep = isNapping(live2) ? live2.since >= LIES : live2.scene === "bar" ? live2.since >= CLOCK_COMES : true;
      if (live2.clock >= CLOCK_UP) live2.rung = 0;
      else if (isDeep && live2.scene !== "spent" && live2.scene !== "sleep") live2.rung = live2.scene === "bar" ? 0 : QUIET;
    }
    return live2.rung !== void 0 && live2.rung < wakesIn(live2);
  };
  var moveOn = (live2) => {
    if (live2.stop !== void 0) return;
    if (isWaking(live2)) return;
    if (live2.wanted === live2.scene && isSameSeat(live2)) {
      delete live2.finishing;
      if (!isHoldingStill(live2)) delete live2.isResting;
      if (live2.scene === "stuck" && live2.shown !== void 0 && live2.shown.t >= THROUGH) live2.shown.t = live2.beat;
      if (live2.scene === "think" && live2.cover === void 0) recall(live2);
      return;
    }
    if (isAway(live2)) {
      if (!isHeld(live2)) live2.swap = 0;
      else passTime(live2, false, 0);
      return;
    }
    const early = isScreenAct(live2.scene) ? FINISH : hasAloft(live2.scene) ? ALOFT : 0;
    if (live2.finishing === void 0) {
      if (live2.since + live2.mailed < leastFor(live2.scene) - early / FRAMES_PER_TICK) return;
      live2.finishing = 0;
      if (isThrough(live2) && live2.shown !== void 0) live2.shown.t = THROUGH;
      if (live2.idle !== void 0 && live2.idle.away === void 0) Object.assign(live2.idle, { t: live2.idle.t + 1, away: 0 });
      moveHands(live2, false);
    }
    if (isHeld(live2) || (live2.scene === "compact" ? !isOffLaptop(live2) : isThrough(live2) ? live2.finishing < GETS_THROUGH : live2.finishing < FINISH && !isFinished(live2))) return;
    if (isSameSeat(live2)) change(live2);
    else if (isSpent(live2.wanted) && seatOf(live2.scene, 0) !== -1 && live2.scene !== "nap" && (live2.off ?? 0) < GOES_OFF) live2.off ??= 0;
    else live2.swap = 0;
  };
  var isExpecting = ({ post: post2, planes, show: show3 }, id) => post2.waiting.some(({ mail }) => mail.to === id) || planes.some(({ to, fallen: fallen2 }) => to === id && fallen2 === void 0) || show3?.to === id && show3.isSent !== true && show3.away === void 0;
  var isWithMessage = ({ awaits, reads: reads3 }) => awaits === true || reads3 !== void 0;
  var tick2 = (live2, isWatched = true, room = 0) => {
    live2.helpers.forEach((helper) => {
      if ((helper.cut === void 0 || (helper.leaving ?? 0) < 0) && !isWithMessage(helper)) helper.age += 1;
      blink(helper.lids);
      helper.isBlinking = helper.lids.shut > 0;
    });
    live2.tiny.forEach((one) => {
      if (one.leaving === void 0) one.age += 1;
      blink(one.lids);
      one.isBlinking = one.lids.shut > 0;
    });
    blink(live2.lids);
    if (live2.leftOn !== void 0) live2.leftOn.age += 1;
    else if (live2.ended !== void 0 && ++live2.ended.age > IS_NEWS) delete live2.ended;
    if (live2.swap !== void 0 || live2.arriving !== void 0) return;
    if (live2.show === void 0) live2.since += 1;
    else live2.mailed += 1;
    live2.part = 0;
    live2.isTicked = true;
    const isWorking = isScreenAct(live2.scene);
    if (isWorking && live2.finishing === void 0 && live2.stop === void 0 && live2.shown !== void 0) live2.shown.t += 1;
    moveHands(live2, isWorking && live2.show === void 0);
    beSilly(live2, isWatched);
    if (live2.scene === "done" && live2.wanted === "done" && live2.since >= Math.max(DONE_FOR, cheersFor(live2))) live2.wanted = "idle";
    if ((live2.scene === "pause" || live2.scene === "lost") && live2.wanted === live2.scene && live2.since >= PAUSE_FOR) live2.wanted = "idle";
    if (live2.scene === "spent" && live2.wanted === "spent" && live2.since >= ASLEEP_AFTER) live2.wanted = "sleep";
    if (live2.scene === "idle" && live2.wanted === "idle") {
      passTime(live2, isWatched, room);
      if (live2.since >= ASLEEP_AFTER && live2.idle === void 0) live2.wanted = "sleep";
    }
    const isLingering = live2.wanted === "done" && seatOf(live2.scene, live2.computer) !== -1;
    live2.lingered = isLingering ? live2.lingered + 1 : 0;
    moveOn(live2);
  };
  var finish = (live2) => {
    if (live2.idle?.away !== void 0) {
      live2.idle.away += 1;
      if (live2.idle.away >= PUT_AWAY) {
        delete live2.idle;
        live2.untilIdle = IDLE_GAP;
      }
    }
    const so = live2.finishing ?? live2.stop;
    if (live2.silly !== void 0 && (so !== void 0 || live2.isChanging === true)) live2.silly.away ??= 0;
    if (live2.silly?.away !== void 0 && ++live2.silly.away >= PUT_AWAY) {
      delete live2.silly;
      live2.untilSilly = SILLY_GAP;
    }
    if (so === void 0) return;
    const left = FINISH - so;
    if (live2.finishing === void 0) live2.stop = so + 1;
    else live2.finishing += 1;
    if (left <= 0 || !isScreenAct(live2.scene) || live2.shown === void 0) return;
    const togo = restOf2(live2.shown) - live2.shown.t;
    if (togo > 0) live2.shown.t += Math.ceil(togo / left);
  };
  var passOver = (live2) => {
    const isThere = hasAloft(live2.scene) && live2.finishing === void 0 && live2.stop === void 0 && (live2.swap === void 0 || live2.swap > DUCK + RISE - ALOFT);
    live2.aloft = Math.max(0, Math.min(ALOFT, live2.aloft + (isThere ? 1 : -1)));
    if (live2.cover !== void 0 && ++live2.cover.for >= COVER) delete live2.cover;
  };
  var knockOff = (live2, isStill) => {
    if (live2.off !== void 0 && isSpent(live2.wanted)) live2.off = Math.min(GOES_OFF, live2.off + 1);
    else if (live2.off !== void 0 && --live2.off <= 0) delete live2.off;
    const isKept = (scene3) => live2.scene === scene3 && (live2.wanted === scene3 || live2.wanted === "sleep" || live2.rung !== void 0 && live2.finishing === void 0);
    const towards3 = (at5, isWanted) => isStill ? Number(isWanted) : Math.max(0, Math.min(1, at5 + (isWanted ? 1 / DON : -1 / DOFF)));
    const hasCap = (live2.swap === void 0 || isDressing(live2)) && (isKept("spent") || live2.cap > 0 && isKept("sleep"));
    live2.cap = towards3(live2.cap, hasCap);
    live2.cocoa = towards3(live2.cocoa, hasCap && live2.cap === 1 && live2.isLookingUp !== true && live2.scene === "spent" && live2.wanted === "spent");
  };
  var clockComes = ({ scene: scene3, cocoa }) => scene3 === "spent" && cocoa < 1 ? Infinity : scene3 === "bar" ? CLOCK_COMES - 8 : isSpent(scene3) ? CLOCK_COMES : 0;
  var keepTime = (live2, isStill) => {
    const isOn2 = isOutOfUsage(live2) && (live2.wanted === live2.scene || live2.wanted === "sleep" || live2.wanted === "idle" && live2.finishing === void 0);
    if (isStill) {
      if (live2.rung !== void 0 && live2.wanted === "idle") live2.finishing ??= 0;
      delete live2.rung;
      delete live2.isAgain;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      live2.clock = isOn2 && hasAlarm(live2) ? CLOCK_UP : 0;
      return;
    }
    const isInHisWay = live2.scene === "nap" && computerAt(live2.computer).bed(false).clock < 0 && (live2.rung ?? 0) >= QUIET;
    const isUp = isOn2 && !isInHisWay && hasAlarm(live2) && (live2.clock > 0 || live2.since >= clockComes(live2));
    if (live2.swap === void 0 || isDressing(live2)) live2.clock = Math.max(0, Math.min(CLOCK_UP, live2.clock + (isUp ? 1 : -CLOCK_GOES)));
    if (live2.scene === "nap" && live2.swap === void 0 && live2.finishing === void 0 && live2.rung === void 0 && live2.shown?.act === "zeds" && (live2.shown.t < 0 || live2.since >= -BEFORE_KEY)) live2.shown.t += 1 / FRAMES_PER_TICK;
    if (live2.rung === void 0 || live2.finishing !== void 0 || live2.swap !== void 0) return;
    const was = live2.rung;
    live2.rung += 1 / FRAMES_PER_TICK;
    if (live2.isAgain !== true) {
      if (live2.scene === "nap" && was < CLEARS && live2.rung >= CLEARS) show(live2, { act: "zeds", t: BEFORE_KEY });
    } else if (live2.rung >= looksFor(live2)) {
      if (isNapping(live2)) live2.since = 0;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      delete live2.rung;
      delete live2.isAgain;
    }
  };
  var near = (at5, to, frames) => at5 < to ? Math.min(to, at5 + 1 / frames) : Math.max(to, at5 - 1 / frames);
  var pressOn = (live2, isStill) => {
    const { press: press3, scene: scene3, swap, wanted, doing } = live2;
    if (press3 === void 0 || scene3 !== "compact" || swap !== void 0) return;
    if (isStill) return void Object.assign(press3, { p: 0, up: 1, sat: 1 });
    const isGoing = wanted !== "compact";
    const isHurried = isGoing && !isUnhurried(live2);
    press3.isGlad = doing.isCompacted === true;
    if (!isGoing) press3.isLast = false;
    else if (!isHurried && press3.isLast !== true && press3.up === 1) {
      if (sitsStill(press3.p)) Object.assign(press3, { n: press3.n + 1, p: 0 });
      press3.isLast = press3.p < LAST_PRESS;
    }
    const isPressed = press3.isLast === true && press3.p >= LAST_PRESS;
    press3.isLeaving = isGoing && seatOf(wanted, 0) === -1 && (press3.up < 1 || press3.sat < 1 || (isHurried ? canGetOff(press3.p) : isPressed));
    if (press3.isLeaving) {
      press3.up = near(press3.up, 0, isHurried ? SINKS_FAST : SINKS);
      if (press3.up < 0.4) press3.sat = near(press3.sat, 0, SITS_DOWN);
      if (press3.isLast !== true && press3.p > LAST_PRESS) press3.p = Math.min(ROUND2 - 1, press3.p + 1 / FRAMES_PER_TICK);
    } else {
      press3.up = near(press3.up, 1, COMES_UP);
      if (press3.up > 0.9) press3.sat = near(press3.sat, 1, SITS_DOWN);
      if (press3.up < 1 || press3.sat < 1 || isPressed) return;
      press3.p += (isHurried ? HURRIES : 1) / FRAMES_PER_TICK;
    }
    if (press3.p >= ROUND2) Object.assign(press3, { n: press3.n + 1, p: press3.p - ROUND2 });
  };
  var leaveOn = (live2, isStill) => {
    const { leftOn: leftOn3, ended, doing, scene: scene3, since, swap } = live2;
    if (leftOn3 === void 0) {
      const isWanted = doing.shell === "running" || ended !== void 0;
      if (isWanted && isOnFeet(live2) && swap === void 0 && scene3 !== "ponder" && scene3 !== "compact" && scene3 !== "bar" && since >= LEAVES_ON) live2.leftOn = { risen: isStill ? RISE : 0, ducked: 0, age: 0, how: "running" };
      return;
    }
    if (leftOn3.risen < RISE) leftOn3.risen += 1;
    else if (ended !== void 0 && leftOn3.ducked === 0) {
      Object.assign(leftOn3, { how: ended.how, over: leftOn3.over ?? 0 });
      delete live2.ended;
    }
    if (leftOn3.over !== void 0) leftOn3.over += 1 / FRAMES_PER_TICK;
    if (leftOn3.ducked > 0 || !isOnFeet(live2) || scene3 === "bar" || (leftOn3.over ?? 0) >= showsEnd(leftOn3.how)) leftOn3.ducked += 1;
    if (leftOn3.ducked >= DUCK || isStill && leftOn3.ducked > 0) delete live2.leftOn;
  };
  var TOO_LATE = 30;
  var shakeHead = (live2, isStill) => {
    const { shake, wanted, scene: scene3 } = live2;
    if (shake === void 0) return;
    const isOn2 = wanted === "pause" || wanted === "idle" || wanted === "team";
    shake.age += 1;
    if (shake.t === 0) {
      if (!isOn2 || isStill || shake.age > TOO_LATE * FRAMES_PER_TICK) return void delete live2.shake;
      const isBusy = scene3 !== wanted || !isSameSeat(live2) || live2.swap !== void 0 || live2.show !== void 0 || live2.stop !== void 0 || live2.isLookingUp === true;
      if (isBusy || isScreenAct(scene3) && live2.isResting !== true) return;
    } else if (wanted !== scene3 && shake.t < SHAKES - STOPS_SHAKING) shake.stops ??= 0;
    shake.t += 1;
    if (shake.stops !== void 0) shake.stops += 1;
    if (isStill || shake.t >= SHAKES || (shake.stops ?? 0) >= STOPS_SHAKING) delete live2.shake;
  };
  var isDressed = ({ outfit, wants: wants2, scene: scene3, guests: [first, second] }) => isSameLook(outfit, wants2.him) && (scene3 !== "bar" || isSameLook(first, wants2.minis[0]) && isSameLook(second, wants2.minis[1]));
  var getDressed = (live2) => {
    if (isDressed(live2)) return void delete live2.isChanging;
    live2.isChanging = true;
    const { scene: scene3, finishing, stop, show: show3, isResting } = live2;
    const isWithLetter = show3 !== void 0 && isReading(show3);
    if (finishing !== void 0 || !isWithLetter && (show3 !== void 0 || stop !== void 0) || isJumping(live2) || isShaking(live2) || live2.silly !== void 0) return;
    if (isWithLetter || (scene3 === "compact" ? hasMoment(live2) : !isScreenAct(scene3) || isResting === true)) live2.swap = 0;
  };
  var goOn = (live2) => {
    delete live2.finishing;
    delete live2.isResting;
    if (live2.idle !== void 0) {
      delete live2.idle;
      live2.untilIdle = IDLE_GAP;
    }
    if (live2.scene === "stuck" && live2.shown !== void 0) {
      live2.shown.t = live2.beat;
      live2.since = Math.ceil(live2.since / TRY) * TRY + live2.beat % TRY;
    }
  };
  var leavesIn = ({ cut }) => cut === void 0 ? JUMP : GIVES_OUT;
  var dressMini = (live2, helper, isStill) => {
    const wants2 = live2.wants.minis[helper.look] ?? NOTHING;
    if (isStill || helper.risen === 0) {
      helper.wears = wants2;
      delete helper.changing;
      return;
    }
    if (helper.changing === void 0 && isSameLook(helper.wears, wants2)) return;
    const isBusy = isWithMessage(helper) || isExpecting(live2, helper.id);
    if (helper.changing === void 0) {
      if (helper.risen < RISE || helper.ducked > 0 || helper.leaving !== void 0 || isBusy) return;
      helper.changing = 0;
    }
    helper.changing += 1;
    if (helper.changing === DUCK) {
      helper.wears = wants2;
      if (helper.leaving !== void 0 && !isBusy) Object.assign(helper, { leaving: leavesIn(helper), ducked: DUCK });
    }
    if (helper.changing >= DUCK + RISE) delete helper.changing;
  };
  var besideHim = ({ most }, room) => Math.min(room, most);
  var isSentOff = ({ helpers, most }, helper, i) => {
    if (helper.leaving !== void 0 || isWithMessage(helper)) return false;
    if (helper.ducked > 0) return true;
    const next2 = helpers[i + 1];
    const isNextFirst = next2 !== void 0 && next2.risen > 0 && next2.ducked < APART2 && next2.leaving === void 0 && !isWithMessage(next2);
    return i >= most && helper.risen >= RISE && helper.changing === void 0 && !isNextFirst;
  };
  var moveTiny = (live2, isStill) => {
    const { doing, helpers } = live2;
    const miniOf = (of3) => helpers.find(({ id }) => id === of3);
    live2.tiny = live2.tiny.filter((one) => {
      const mini2 = miniOf(one.of);
      const isDown = mini2 === void 0 || mini2.risen === 0;
      if (isDown) Object.assign(one, { seat: void 0, risen: 0 });
      const isAtWork2 = doing.tiny?.some(({ id, of: of3 }) => id === one.id && of3 === one.of) === true;
      if (one.leaving === void 0 && (!isAtWork2 || mini2?.leaving !== void 0)) {
        const how = doing.cut?.find(({ id }) => id === one.id)?.how;
        Object.assign(one, { leaving: 0, ...how !== void 0 && { cut: how } });
      } else if (one.leaving !== void 0) one.leaving += 1 / FRAMES_PER_TICK;
      one.isSwept = one.leaving !== void 0 && (mini2?.leaving !== void 0 || doing.helpers.includes(one.id) || one.isSwept === true);
      if (one.leaving === void 0) return true;
      const isOff = one.isSwept || one.leaving >= (one.cut === void 0 ? TINY_HOPS : TINY_SHRUGS);
      if (one.seat === void 0 || isStill) return !isOff;
      if (isOff) one.ducked += 1;
      return one.ducked < DUCK;
    });
    doing.tiny?.forEach((one) => {
      if (miniOf(one.of)?.leaving === void 0 && !live2.tiny.some(({ id }) => id === one.id)) live2.tiny.push(newSmall(one));
    });
    for (const one of live2.tiny) {
      const mini2 = miniOf(one.of);
      const isCalm = mini2 !== void 0 && mini2.risen >= RISE && mini2.ducked === 0 && mini2.changing === void 0 && mini2.isHidden === false;
      const isNext = !live2.tiny.some(({ of: of3, risen }) => of3 === one.of && risen > 0 && risen < APART2);
      if (one.seat === void 0 && isCalm && (isNext || isStill) && one.leaving === void 0) one.seat = freeSeat(live2, one.of);
      if (one.seat === void 0) continue;
      one.risen = isStill ? TINY_RISE : Math.min(TINY_RISE, one.risen + 1);
      one.drop = Math.max(TINY_HEIGHT * (1 - popUp2(one.risen / TINY_RISE)), 0) + TINY_HEIGHT * duck(one.ducked / DUCK);
    }
  };
  var move = (live2, room, isStill) => {
    if (live2.swap === void 0 && live2.arriving === void 0) live2.part += live2.isTicked === true ? 0 : 1 / FRAMES_PER_TICK;
    live2.isTicked = false;
    live2.helpers.forEach((helper) => {
      if (helper.leaving !== void 0 && !isWithMessage(helper)) helper.leaving += 1 / FRAMES_PER_TICK;
    });
    if (isStill) {
      if (live2.swap !== void 0 && !isDressing(live2) || live2.finishing !== void 0 && !isHeld(live2)) change(live2);
      delete live2.swap;
      delete live2.arriving;
      delete live2.cover;
      delete live2.isChanging;
      delete live2.silly;
      live2.outfit = live2.wants.him;
      live2.guests = guestsOf(live2.wants);
      live2.aloft = fullAloft(live2.scene);
    } else {
      if (live2.arriving !== void 0) {
        live2.arriving.t += 1;
        if (live2.arriving.t >= (ARRIVALS[live2.arriving.which]?.lasts ?? 0)) delete live2.arriving;
      } else if (live2.swap !== void 0) {
        live2.swap += 1;
        if (live2.swap === DUCK) {
          if (isDressing(live2)) goOn(live2);
          else {
            change(live2);
            delete live2.isChanging;
          }
          live2.outfit = live2.wants.him;
          live2.guests = guestsOf(live2.wants);
        }
        if (live2.swap >= DUCK + RISE) {
          delete live2.swap;
          delete live2.isChanging;
        }
      } else {
        finish(live2);
        if (live2.swap === void 0) getDressed(live2);
      }
      passOver(live2);
    }
    shakeHead(live2, isStill);
    knockOff(live2, isStill);
    keepTime(live2, isStill);
    leaveOn(live2, isStill);
    pressOn(live2, isStill);
    live2.helpers = live2.helpers.filter((helper) => (helper.leaving ?? 0) < leavesIn(helper) || helper.risen > 0 && helper.ducked < DUCK && !isStill);
    live2.helpers.forEach((helper, i) => {
      const before = live2.helpers[i - 1];
      if (helper.place > room - 1) helper.risen = 0;
      dressMini(live2, helper, isStill);
      const isWelcome = i < besideHim(live2, room);
      if (isStill) Object.assign(helper, { place: i, from: i, to: i, walked: WALK, risen: isWelcome ? RISE : 0, ...helper.leaving === void 0 && { ducked: 0 } });
      else if (helper.risen === 0) {
        Object.assign(helper, { place: i, from: i, to: i });
        if (isWelcome && !needsTheirPlace(live2) && (helper.leaving === void 0 || helper.reads !== void 0) && helper.awaits !== true && (before === void 0 || before.place <= i - 1 && before.risen >= APART2)) helper.risen = 1;
      } else {
        if (helper.risen < RISE) helper.risen += 1;
        if (helper.to !== i) Object.assign(helper, { from: helper.place, to: i, walked: 0 });
        if (helper.walked < WALK) {
          helper.walked += 1;
          helper.place = helper.walked === WALK ? i : helper.from + (i - helper.from) * stroll(helper.walked / WALK);
        }
        if ((helper.leaving ?? 0) >= leavesIn(helper)) helper.ducked += helper.cut === void 0 ? 1 : SLOWLY;
        else if (isSentOff(live2, helper, i)) helper.ducked += 1;
        if (helper.ducked >= DUCK && helper.leaving === void 0) Object.assign(helper, { risen: 0, ducked: 0 });
      }
      helper.isHidden = helper.risen === 0;
      if ((helper.drop ?? 0) === 0 || helper.risen <= 1 || helper.changing === DUCK) helper.isTall = !isSameLook(helper.wears, NOTHING) || live2.tiny.some(({ of: of3, seat }) => of3 === helper.id && seat !== void 0);
      const height = helper.isTall === true ? DRESSED_HEIGHT : HELPER_HEIGHT;
      helper.drop = height * (helper.ducked > 0 ? duck(Math.min(1, helper.ducked / DUCK)) : helper.changing !== void 0 ? downAt2(helper.changing) : 1 - popUp2(helper.risen / RISE));
      helper.stride = helper.walked < WALK ? 1 + Math.floor(helper.walked / 3) % 2 : 0;
    });
    moveTiny(live2, isStill);
  };
  var isJumping = (live2) => live2.scene === "done" && live2.cheer !== void 0 && live2.since <= cheersFor(live2);
  var isStirring2 = (live2) => {
    const { scene: scene3, since, clock: clock3, rung, shown } = live2;
    if (!isOutOfUsage(live2)) return false;
    if (rung !== void 0 || clock3 > 0 && clock3 < CLOCK_UP) return true;
    if (scene3 === "bar") return isAtDrinks(since);
    return isNapping(live2) && (since < CLOCK_COMES || scene3 === "nap" && shown?.act === "zeds" && isTyping(shown.t));
  };
  var idleOf = ({ idle: idle2, part }) => idle2 && (idle2.away === void 0 ? { which: idle2.which, t: idle2.t + part, free: idle2.free ?? 0 } : { which: idle2.which, t: idle2.t, free: idle2.free ?? 0, into: 1 - stroll(idle2.away / PUT_AWAY) });
  var sillyOf = ({ silly, part }) => silly && { which: silly.which, t: silly.t + (silly.away === void 0 ? part : 0), into: 1 - stroll((silly.away ?? 0) / PUT_AWAY) };
  var timeOf = (live2) => live2.since + (isJumping(live2) || isGesturing(live2.scene, live2.since) || isSpent(live2.scene) && isStirring2(live2) ? live2.part : 0);
  var stillTimeOf = ({ scene: scene3 }) => scene3 === "nap" || scene3 === "flop" ? STILL_ASLEEP : scene3 === "bar" ? STILL_BAR : 18;
  var terminalOf = ({ leftOn: leftOn3 }) => leftOn3 && { t: leftOn3.age, over: leftOn3.over, how: leftOn3.how, drop: TERMINAL_HEIGHT * (leftOn3.ducked > 0 ? duck(leftOn3.ducked / DUCK) : 1 - popUp2(leftOn3.risen / RISE)) };
  var clockOf = ({ alarm: alarm3, clock: clock3, now, isTwelve: isTwelve3, rung, finishing }) => {
    if (alarm3?.until === void 0 || clock3 <= 0) return void 0;
    const { from, until } = alarm3;
    return { text: untilText(until, now, isTwelve3 && alarm3.isTwelve === true), gone: Math.max(0, Math.min(1, (now - from) / Math.max(1, until - from))), up: popUp2(clock3 / CLOCK_UP), rung: finishing === void 0 ? rung : void 0 };
  };
  var betweenOf = (live2) => {
    const { beat, isResting, cover, aloft, finishing, stop = 0, show: show3, planes, off = 0, cap: cap3, cocoa, shake } = live2;
    return {
      beat,
      isResting: isResting === true,
      cover: cover && { from: cover.from, by: cover.for / COVER },
      aloft: aloft / ALOFT,
      leaving: show3 === void 0 ? Math.min(1, (finishing ?? stop) / PUT_AWAY) : holdsWork(show3),
      off: off / GOES_OFF,
      cap: cap3,
      cocoa,
      leftOn: terminalOf(live2),
      press: live2.press,
      show: show3,
      planes,
      silly: sillyOf(live2),
      shake: shake && shake.t > 0 ? shakeAt(shake.t) * (1 - (shake.stops ?? 0) / STOPS_SHAKING) : void 0,
      outfit: live2.outfit,
      arriving: live2.arriving,
      cheer: live2.cheer ?? -1,
      clock: clockOf(live2),
      rung: live2.rung,
      guests: live2.guests
    };
  };
  var stillOf = (live2) => {
    const { cap: cap3, cocoa, leftOn: leftOn3, show: show3, outfit, clock: clock3, guests } = betweenOf(live2);
    return { beat: 0, isResting: true, show: show3, cap: cap3, cocoa, outfit, clock: clock3, guests, cheer: -1, press: { n: 0, p: 0, up: 1, sat: 1 }, leftOn: leftOn3 && { ...leftOn3, t: 18, ...leftOn3.over !== void 0 && { over: 5 } } };
  };
  var dropOf = ({ swap }) => swap === void 0 ? 0 : HEIGHT * downAt2(swap);

  // src/art/clicks.ts
  var LONGEST_WAIT = 15;
  var TURN = 3;
  var SMILE = 30;
  var PEEK = 36;
  var LID3 = 3;
  var WAVE = 48;
  var RAISE = 9;
  var SWING = 15;
  var WAKING = 12;
  var LET_GO = 3;
  var all = /* @__PURE__ */ new WeakMap();
  var of = (live2) => {
    const clicks = all.get(live2) ?? { him: { rested: 0 }, minis: /* @__PURE__ */ new Map() };
    all.set(live2, clicks);
    return clicks;
  };
  var poseAt = (idle2) => {
    const pose = { pieces: [] };
    clicked.him = (left, y) => {
      if (y + 4 + paint.drop <= HEIGHT) pose.eyes = `${left} ${y}`;
      return false;
    };
    pose.pieces = frame("idle", 0, 0, void 0, { helpers: [], room: MOST_HELPERS }, 0, idle2).filter(([, , , , color]) => color === CLAY || color === HAND);
    delete clicked.him;
    return pose;
  };
  var soon = (now, isIt) => Array.from({ length: LONGEST_WAIT + 1 }, (_, i) => now + i / FRAMES_PER_TICK).find(isIt);
  var restInIdle = ({ which, free = 0 }, now) => {
    const pose = (t) => poseAt({ which, t, free });
    let from = now;
    while (pose(from).eyes === void 0 || pose(from + LONGEST_WAIT / FRAMES_PER_TICK).eyes === void 0) {
      from += 1;
      if (from >= (IDLES[which]?.lasts ?? 0)) return Number.POSITIVE_INFINITY;
    }
    const standing = JSON.stringify(poseAt());
    return soon(from, (t) => JSON.stringify(pose(t)) === standing) ?? from;
  };
  var restOfMini = (id, now) => {
    const top = (age) => frame("idle", 0, 0, void 0, { helpers: [{ id, age, place: 0 }], room: 1 }).find(isMiniBody)?.[1] ?? 0;
    const highest = Math.min(...Array.from({ length: LONGEST_WAIT }, (_, i) => top(now + i / FRAMES_PER_TICK)));
    return soon(now, (age) => top(age) === highest) ?? now;
  };
  var greetHim = (live2, parts, his2) => {
    const { him: him6 } = of(live2);
    if (him6.hello !== void 0 || live2.arriving !== void 0 || live2.swap !== void 0 || live2.finishing !== void 0 || live2.rung !== void 0 || live2.shake !== void 0 || live2.scene === "done") return;
    const isAsleep = live2.scene === "sleep";
    if (isAsleep && live2.wanted !== "sleep") return;
    if (isAsleep) wake(live2);
    const { scene: scene3, computer: computer3, idle: idle2 } = live2;
    const now = timeOf(live2);
    if (isNapping(live2)) {
      if (live2.since >= LIES) him6.hello = { age: 0, frames: 0, lasts: PEEK, isWaving: false, isPeeking: true, at: now, scene: scene3, computer: computer3 };
      return;
    }
    const isStanding = (scene3 === "idle" || scene3 === "ponder" || isAsleep) && idle2 === void 0;
    if (isScreenAct(scene3) || isAsleep) live2.isLookingUp = true;
    if (live2.silly !== void 0) live2.silly.away ??= 0;
    live2.untilSilly = Math.max(live2.untilSilly, WAVE);
    const at5 = idle2 === void 0 ? now : restInIdle(idle2, idle2.t + live2.part);
    him6.hello = { age: 0, lasts: isStanding ? WAVE : SMILE, isWaving: isStanding, at: at5, scene: scene3, computer: computer3, idle: idle2 };
    if (isAsleep) him6.hello.zs = parts.filter(([x, , , , color]) => x >= his2 + LEFT + 42 && color === LINE).sort(([, a], [, b]) => a - b);
  };
  var greetMini = (live2, helper) => {
    const { minis } = of(live2);
    const mini2 = minis.get(helper.id) ?? { rested: 0 };
    if (mini2.hello !== void 0 || helper.leaving !== void 0 || helper.reads !== void 0 || (helper.drop ?? 0) !== 0) return;
    const at5 = restOfMini(helper.id, helper.age - mini2.rested);
    minis.set(helper.id, { ...mini2, hello: { age: 0, lasts: WAVE, isWaving: true, at: at5, isStopping: true } });
  };
  var press = (live2, room, event, draw3, open = () => void 0) => {
    if (event.type !== "down" || event.button !== "left" && event.button !== "right") return;
    const parts = draw3();
    const x = (event.fine?.x ?? event.x + 0.5) * PER_COLUMN;
    const y = (event.fine?.y ?? event.y + 0.5) * PER_ROW;
    if (!parts.some(([left, top, w, h]) => x >= left && x < left + w && y >= top && y < top + h)) return;
    const his2 = isAway(live2) ? 0 : room * HELPER_WIDTH;
    if (event.button === "right") return x >= his2 ? open() : void 0;
    if (x >= his2) return greetHim(live2, parts, his2);
    const helper = live2.helpers.find(({ place, isHidden }) => isHidden !== true && x >= his2 - (place + 1) * HELPER_WIDTH);
    if (helper !== void 0) greetMini(live2, helper);
  };
  var ease2 = (p2) => (1 - Math.cos(Math.max(0, Math.min(1, p2)) * Math.PI)) / 2;
  var fading = (since) => Math.max(0, 1 - since / LET_GO);
  var armOf = ({ frames = -1, lasts, isWaving, letGo }) => {
    if (letGo !== void 0) return letGo.arm * fading(letGo.since);
    if (!isWaving || frames < 0) return 0;
    const swing = frames < RAISE ? 0 : Math.sin((frames - RAISE) / SWING * Math.PI * 2);
    return ease2(frames / RAISE) * ease2((lasts - frames) / RAISE) * (7 + 2 * swing);
  };
  var turnOf = ({ frames = -1, lasts, letGo }) => {
    if (letGo?.isAll === true) return letGo.turn * fading(letGo.since);
    return Math.max(0, Math.min(1, frames / TURN, (lasts - 1 - frames) / TURN));
  };
  var isPaused = ({ isStopping, frames, letGo }) => isStopping === true && frames !== void 0 && letGo?.isAll !== true;
  var advance = (one, now, isReady, mustGo3, isStill) => {
    const { hello } = one;
    if (hello === void 0) return;
    hello.age += 1;
    if (hello.letGo !== void 0) hello.letGo.since += 1;
    const isOver = hello.letGo?.isAll === true ? hello.letGo.since >= LET_GO : (hello.frames ?? 0) + 1 >= (isStill ? SMILE : hello.lasts);
    if (isOver || mustGo3 && hello.letGo?.isAll !== true) {
      if (isPaused(hello)) one.rested = now - hello.at;
      if (isOver || hello.frames === void 0) delete one.hello;
      else hello.letGo = { arm: armOf(hello), turn: turnOf(hello), since: 1, isAll: true };
    } else if (hello.frames !== void 0) hello.frames += 1;
    else if (isReady || isStill) hello.frames = hello.zs === void 0 ? 0 : -WAKING;
  };
  var step = (live2, isStill) => {
    const { him: him6, minis } = of(live2);
    const { hello } = him6;
    if (hello !== void 0) {
      const { scene: scene3, computer: computer3, idle: idle2, at: at5, age } = hello;
      if (live2.idle !== void 0 && live2.idle !== idle2) {
        const { frames = 0 } = hello;
        Object.assign(hello, { idle: live2.idle, at: 0, isWaving: false, lasts: Math.max(SMILE, frames + TURN), letGo: { arm: armOf(hello), turn: 1, since: 0, isAll: false } });
      }
      const own = idle2 === void 0 ? timeOf(live2) : live2.idle === void 0 ? Number.POSITIVE_INFINITY : live2.idle.t + live2.part;
      const isReady = own >= at5 && live2.silly === void 0 && live2.stop === void 0 && (!isScreenAct(scene3 ?? "idle") || live2.isResting === true) && (scene3 !== "compact" || hasMoment(live2)) && (live2.lids.shut === 0 || age >= LONGEST_WAIT);
      const isOff = live2.finishing !== void 0 || live2.swap !== void 0 || hello.isPeeking === true && live2.rung !== void 0 || live2.scene !== scene3 || live2.computer !== computer3;
      advance(him6, timeOf(live2), isReady, isOff, isStill);
      if (him6.hello === void 0 || isOff) delete live2.isLookingUp;
    }
    minis.forEach((mini2, id) => {
      const helper = live2.helpers.find((one) => one.id === id);
      if (helper === void 0) return void minis.delete(id);
      const isCalm = helper.isBlinking !== true && (helper.stride ?? 0) === 0;
      const isReady = helper.age - mini2.rested >= (mini2.hello?.at ?? 0) && (isCalm || (mini2.hello?.age ?? 0) >= LONGEST_WAIT);
      advance(mini2, helper.age, isReady, helper.leaving !== void 0 || helper.reads !== void 0 || helper.changing !== void 0 || helper.ducked > 0, isStill);
    });
  };
  var isLookingUp = (live2) => of(live2).him.hello?.frames !== void 0;
  var isGreeting = (live2) => {
    const { him: him6, minis } = of(live2);
    return him6.hello !== void 0 || [...minis.values()].some(({ hello }) => hello !== void 0);
  };
  var typing = (live2) => live2.helpers.map((helper) => {
    const { hello, rested } = of(live2).minis.get(helper.id) ?? { rested: 0 };
    return { ...helper, age: hello !== void 0 && isPaused(hello) ? hello.at : helper.age - rested };
  });
  var half4 = (n) => Math.round(n * 2) / 2;
  var isMiniBody = ([, , w, , color]) => w === 12 && color === CLAY;
  var lift = (w, h, color, by) => {
    const at5 = paint.parts.findLastIndex((part) => part[2] === w && part[3] === h && part[4] === color);
    if (at5 === -1) return;
    const [x, y] = paint.parts[at5];
    if (by > 3 && w === 5) paint.parts.push([x, y + 3 - by, 2, by - 2, HAND]);
    const has = 1 + (w === 5 ? dressed.sleeve ?? 0 : 0);
    paint.parts.slice(at5, at5 + has).forEach(([x2, y2, ...rest], i) => paint.parts[at5 + i] = [x2, y2 - by, ...rest]);
  };
  var drawHim = (hello, isStill, left, y, gap3) => {
    const { frames = -1, letGo, zs = [], age } = hello;
    if (hello.isPeeking === true) {
      if (letGo !== void 0) return false;
      eyes(left, y, isStill || frames >= LID3 && frames < PEEK - LID3 ? "peek" : "stir", gap3);
      return true;
    }
    if (isStill) {
      if (frames >= 0) eyes(left, y, "happy", gap3);
      return frames >= 0;
    }
    lift(5, 4, CLAY, Math.round(armOf(hello)));
    paint.parts.push(...zs.slice(age));
    const turn = turnOf(hello);
    if (turn === 0) return false;
    const to = { left: paint.head[0] + 4, y: paint.head[1] + 4, gap: 14 };
    const isThere = turn === 1 || left === to.left && y === to.y;
    const mix15 = (from, end) => from + (end - from) * turn;
    eyes(mix15(left, to.left), mix15(y, to.y), isThere && letGo?.isAll !== true ? "happy" : "open", mix15(gap3, to.gap));
    return true;
  };
  var drawMini = (hello, isStill) => {
    const { frames = -1, letGo } = hello;
    const top = (paint.parts.findLast(isMiniBody)?.[1] ?? 2) - paint.drop - 2;
    const turn = isStill ? 0 : turnOf(hello);
    const smile = (by2) => miniEyes().forEach((eye) => {
      if (paint.isCoarse) return put(eye, top + 2, 1, 2, INK);
      const q3 = eye - by2;
      put(q3 - 1, top + 3, 1, 1, INK);
      put(q3, top + 2, 1, 1, INK);
      put(q3 + 1, top + 3, 1, 1, INK);
    });
    if (isStill && frames >= 0) {
      clicked.face?.(4, top + 2);
      smile(0);
    }
    if (isStill) return frames >= 0;
    const by = half4(armOf(hello) / 2);
    clicked.arm?.forEach((at5) => {
      const piece = paint.parts[at5];
      if (piece !== void 0) paint.parts[at5] = [piece[0], piece[1] - by, piece[2], piece[3], piece[4]];
    });
    clicked.sew?.(by);
    if (turn === 0 || letGo?.isAll === true) return false;
    clicked.face?.(half4(4 - turn), top + 2);
    if (turn === 1) smile(1);
    else miniEyes().forEach((q3) => put(half4(q3 - turn), top + 2, 1, 2, INK));
    return true;
  };
  var greet = (live2, isStill) => {
    const { him: him6, minis } = of(live2);
    delete clicked.him;
    delete clicked.mini;
    if (!isGreeting(live2)) return;
    const { hello } = him6;
    const his2 = (left, y, gap3) => {
      if (hello === void 0) return false;
      delete clicked.him;
      const isDrawn = drawHim(hello, isStill, left, y, gap3);
      clicked.him = his2;
      return isDrawn;
    };
    clicked.him = his2;
    clicked.mini = (id) => {
      const mini2 = minis.get(id)?.hello;
      return mini2 !== void 0 && drawMini(mini2, isStill);
    };
  };

  // src/art/post.ts
  var FRAME = 1 / FRAMES_PER_TICK;
  var STALE = 60;
  var LATE = 8;
  var AWAY = 14;
  var FALL = 9;
  var GLIDE = 0.12;
  var STILL = 20;
  var setMoment = (show3, isStill) => {
    show3.t = isStill ? stillAt(show3) : show3.age;
    if (show3.read !== void 0) show3.line = isStill ? 0 : show3.read;
  };
  var mustGo = (live2) => seatOf(live2.wanted, 0) === -1 || live2.wanted === "nap" || !isSameSeat(live2) || live2.wanted === "pause" || live2.wanted === "lost";
  var isForSession = (mail) => mail.to === void 0;
  var helperOf = (live2, id) => live2.helpers.find((helper) => helper.id === id);
  var canSee = (live2, room, id) => {
    const at5 = live2.helpers.findIndex((helper) => helper.id === id);
    return at5 >= 0 && at5 < besideHim(live2, room);
  };
  var arrive2 = (live2, room, id, how, t = 0) => {
    const helper = helperOf(live2, id);
    if (helper === void 0 || !canSee(live2, room, id)) return;
    helper.reads ??= { how, age: 0, t };
    if (helper.leaving !== void 0 && helper.ducked === 0) helper.leaving = 0;
    delete helper.awaits;
  };
  var takeIn = (live2) => {
    const { post: post2, doing, show: show3 } = live2;
    for (const mail of doing.mail ?? []) {
      if (mail.id <= post2.seen) continue;
      post2.seen = mail.id;
      const isPlaying = mail.to === void 0 ? post2.waiting.some((one) => isForSession(one.mail)) || show3 !== void 0 && isLetter(show3) : isExpecting(live2, mail.to) || helperOf(live2, mail.to)?.reads !== void 0;
      if (isPlaying) continue;
      post2.waiting.push({ mail, age: 0 });
      if (isForSession(mail)) post2.letter = { act: live2.wanted, isBehind: false };
    }
  };
  var follow = ({ post: { letter: letter4 }, wanted }) => {
    if (letter4 === void 0 || letter4.act === wanted) return;
    letter4.act = wanted;
    letter4.isBehind ||= wanted !== "think";
  };
  var isAtLetter = ({ post: post2, wanted }, { isGetting }) => post2.letter?.isBehind !== true && post2.waiting.length === 0 && (wanted === "think" || !isGetting && wanted === "reply");
  var gather = (live2) => {
    const { post: post2, planes, show: show3, helpers, doing } = live2;
    for (const id of [...post2.waiting.map(({ mail }) => mail.to), ...planes.map(({ to }) => to), show3?.to]) {
      if (id === void 0 || !isExpecting(live2, id)) continue;
      const helper = helperOf(live2, id);
      if (helper === void 0) helpers.push({ ...newMini(live2, id), awaits: true, ...!doing.helpers.includes(id) && { leaving: 0 } });
      else if (helper.risen === 0 && helper.reads === void 0) helper.awaits = true;
    }
    live2.helpers = helpers.filter((helper) => {
      if (helper.awaits !== true || isExpecting(live2, helper.id)) return true;
      delete helper.awaits;
      return helper.leaving === void 0;
    });
  };
  var readOn = ({ helpers }, isStill) => helpers.forEach((helper) => {
    const { reads: reads3 } = helper;
    if (reads3 === void 0) return;
    reads3.age += FRAME;
    reads3.t = isStill ? READING_STILL : reads3.age;
    if (reads3.age >= (isStill ? STILL : READS[reads3.how])) delete helper.reads;
  });
  var flyOn = (live2, room) => {
    live2.planes = live2.planes.filter((plane3) => {
      plane3.t += FRAME;
      const at5 = helperOf(live2, plane3.to)?.place ?? plane3.place ?? 0;
      plane3.place = plane3.place === void 0 ? at5 : plane3.place + Math.max(-GLIDE, Math.min(GLIDE, at5 - plane3.place));
      if (plane3.fallen === void 0 && !canSee(live2, room, plane3.to)) plane3.fallen = 0;
      if (plane3.fallen !== void 0) return (plane3.fallen += 1 / FALL) < 1;
      if (!plane3.isDiving && plane3.t >= landsAt(plane3) - 1.5) {
        arrive2(live2, room, plane3.to, "page");
        const reads3 = helperOf(live2, plane3.to)?.reads;
        if (reads3?.how === "page" && reads3.age === 0) reads3.age = reads3.t = plane3.t - opensAt(plane3);
      }
      if (plane3.t < opensAt(plane3)) return true;
      arrive2(live2, room, plane3.to, "page");
      return false;
    });
  };
  var throwOne = (live2, show3, to) => {
    const { computer: computer3, beat } = live2;
    const helper = helperOf(live2, to);
    live2.post.waiting.shift();
    show3.age = 0;
    live2.planes.push({ to, t: 0, flies: fliesFor(helper?.place ?? 0), from: thrownFrom(computerAt(computer3).place, computer3 === HOPPER && isFromRight(beat)), isDiving: helper?.awaits === true || (helper?.ducked ?? 0) > 0 });
  };
  var callOne = (live2, room, show3, to) => {
    live2.post.waiting.shift();
    Object.assign(show3, { age: 0, t: 0, to, isSeen: canSee(live2, room, to), isSent: false, keys: live2.beat });
  };
  var beginShow = (live2, room, isStill, isComingUp) => {
    const { waiting: waiting3, last: last2 } = live2.post;
    const mail = waiting3[0]?.mail;
    if (mail === void 0) return;
    const isGetting = mail.way === "in";
    const age = isGetting ? COMES - (isComingUp ? 0 : 0.4) : isForSession(mail) ? -1.5 : 0;
    const show3 = { way: "", isGetting, age, t: age, over: isStill || isComingUp ? 1 : 0 };
    live2.show = show3;
    live2.stop = FINISH;
    if (mail.to === void 0) {
      last2.letter = show3.way = pick2(LETTER, live2.chosen, last2.letter)?.id ?? "";
      setMoment(show3, isStill);
      waiting3.shift();
      return;
    }
    last2.message = show3.way = pick2(MESSAGE, live2.chosen, last2.message, (one) => one.flies !== true || canSee(live2, room, mail.to))?.id ?? "";
    const isPlane = isThrown(show3);
    setMoment(show3, isStill);
    if (isStill) {
      waiting3.shift();
      Object.assign(show3, { to: mail.to, isSeen: canSee(live2, room, mail.to), isSent: true });
      arrive2(live2, room, mail.to, isPlane ? "page" : "face", READING_STILL);
    } else if (isPlane) throwOne(live2, show3, mail.to);
    else callOne(live2, room, show3, mail.to);
  };
  var endShow = (live2) => {
    delete live2.show;
    delete live2.stop;
  };
  var type = (live2, show3, by) => {
    if (show3.keys === void 0) return;
    show3.keys += by;
    if (show3.keys < live2.beat + 8) return;
    delete show3.keys;
    if (live2.computer === HOPPER) live2.beat = handsRest("reply", HOPPER, live2.beat + 8) ?? live2.beat;
  };
  var bringBack = (live2) => {
    if (live2.wanted === live2.scene || !isSameSeat(live2) || isThrough(live2)) return;
    change(live2);
    delete live2.cover;
  };
  var goOn2 = (live2, show3) => {
    const { age, read = 0 } = show3;
    if (!isLetter(show3) || age > opens(show3)) show3.age += FRAME;
    else if (age < opens(show3)) show3.age = Math.min(opens(show3), age + FRAME);
    else if (read < LEAST_READ || isAtLetter(live2, show3)) show3.read = read + FRAME;
    else show3.age += FRAME;
  };
  var playOn = (live2, room, show3, isStill) => {
    if (!isStill && isLetter(show3) && live2.post.letter?.isBehind === true && show3.age < changesHands(show3)) show3.away ??= 0;
    if (show3.away === void 0) goOn2(live2, show3);
    setMoment(show3, isStill);
    if (isStill) {
      const lasted = show3.age + (show3.read ?? 0) - (show3.isGetting ? COMES : 0);
      if (isLetter(show3)) show3.over = 1;
      if (show3.away !== void 0 || (isLetter(show3) ? lasted >= LEAST_READ && !isAtLetter(live2, show3) : lasted >= STILL)) endShow(live2);
      return;
    }
    if (show3.away !== void 0) {
      show3.away += 1 / AWAY;
      type(live2, show3, 2 * FRAME);
      const isBack3 = show3.away > 0.5;
      if (isBack3 && show3.isOver !== true && !mustGo(live2)) bringBack(live2);
      show3.isOver = isBack3;
      show3.over = show3.isOver ? 2 - 2 * show3.away : Math.min(1, show3.over + 1 / COVER);
      return show3.away >= 1 ? endShow(live2) : void 0;
    }
    const next2 = live2.post.waiting[0]?.mail.to;
    const isSoon = show3.age >= (messageOf(show3)?.next ?? 0);
    if (isThrown(show3)) {
      if (isSoon && next2 !== void 0 && canSee(live2, room, next2)) throwOne(live2, show3, next2);
      else if (show3.age >= lastsFor(show3)) endShow(live2);
      return;
    }
    if (show3.isOver === true) {
      show3.over -= 1 / COVER;
      return show3.over <= 0.01 ? endShow(live2) : void 0;
    }
    show3.over = Math.min(1, show3.over + 1 / COVER);
    if (!isLetter(show3)) {
      type(live2, show3, FRAME);
      if (show3.isSent !== true && show3.age >= ARRIVES) {
        show3.isSent = true;
        arrive2(live2, room, show3.to, "face");
      }
      if (isSoon && next2 !== void 0) {
        Object.assign(show3, { was: show3.to });
        return callOne(live2, room, show3, next2);
      }
    }
    if (show3.age < lastsFor(show3)) return;
    show3.isOver = true;
    bringBack(live2);
  };
  var cutShort = (live2) => {
    const { post: post2, show: show3, planes, wanted, lingered } = live2;
    const isDone = wanted === "done";
    const spare = LATE + (isDone ? Math.max(0, LINGER - lingered) : 0);
    if (show3 !== void 0 && show3.isOver !== true) {
      const lasts = isDone && !isLetter(show3) && !isThrown(show3) && show3.isSeen === true && show3.isSent !== true ? ARRIVES + READS.face : lastsFor(show3) + (isThrown(show3) ? 0 : COVER * FRAME);
      const isOpen = isLetter(show3) && show3.age >= opens(show3);
      const toRead = isLetter(show3) && show3.age <= opens(show3) ? Math.max(0, LEAST_READ - (show3.read ?? 0)) : 0;
      if (lasts - show3.age + toRead > spare && !(isDone && isOpen)) show3.away ??= 0;
    }
    planes.forEach((plane3) => {
      if (!isDone || opensAt(plane3) + READS.page - plane3.t > spare) plane3.fallen ??= 0;
    });
    post2.goingTo = wanted;
  };
  var deliver = (live2, room, isStill) => {
    const { post: post2 } = live2;
    takeIn(live2);
    follow(live2);
    gather(live2);
    const isGoing = mustGo(live2);
    if (!isGoing) delete post2.goingTo;
    else if (post2.goingTo !== live2.wanted) cutShort(live2);
    const willSit = live2.wanted === "think" || isScreenAct(live2.wanted);
    post2.waiting = post2.waiting.filter((one) => {
      one.age += FRAME;
      if (isForSession(one.mail) && post2.letter?.isBehind === true) return false;
      if (one.age <= STALE && (willSit || one.mail.way === "in")) return true;
      arrive2(live2, room, one.mail.to, "nod");
      return false;
    });
    if (isStill && isGoing && live2.show !== void 0) endShow(live2);
    if (isStill) live2.planes = [];
    readOn(live2, isStill);
    flyOn(live2, room);
    if (live2.show !== void 0) playOn(live2, room, live2.show, isStill);
    else if (post2.waiting.length === 0) delete live2.stop;
    else if (live2.swap === DUCK && seatOf(live2.scene, 0) !== -1 && live2.scene !== "nap" && post2.waiting[0]?.mail.way === "in") beginShow(live2, room, isStill, true);
    else if (live2.swap !== void 0 || live2.finishing !== void 0 || isGoing || seatOf(live2.scene, 0) === -1 || live2.scene === "nap" || live2.off !== void 0 || isLookingUp(live2)) delete live2.stop;
    else {
      if (live2.stop === void 0) {
        live2.stop = 0;
        moveHands(live2, false);
      }
      if (isStill || live2.stop >= FINISH || isFinished(live2)) beginShow(live2, room, isStill, false);
    }
    live2.isMinding = live2.wanted === "done" && (live2.planes.length > 0 || live2.helpers.some(({ reads: reads3 }) => reads3 !== void 0));
  };

  // src/art/crews.ts
  var CREWS = {
    gentlemen: {
      name: "Gentlemen",
      him: { hat: "top", clothes: "suit", accessory: "monocleGlass" },
      minis: [
        { hat: "bowler", clothes: "suit", accessory: "moustache" },
        { hat: "top", clothes: "waistcoat" },
        { hat: "bowler", clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "straw", clothes: "waistcoat", accessory: "moustache" },
        { hat: "top", clothes: "tuxedo" }
      ]
    },
    pirates: {
      name: "Pirates",
      him: { hat: "pirate", clothes: "breton", accessory: "patch" },
      minis: [
        { hat: "sailor", clothes: "breton" },
        { hat: "headscarf", clothes: "breton", accessory: "patch" },
        { hat: "sailor", clothes: "breton", accessory: "bandana" },
        { hat: "headscarf", clothes: "dungarees", accessory: "bird" },
        { hat: "sailor", clothes: "breton", accessory: "moustache" }
      ]
    },
    hospital: {
      name: "Dr Codex",
      him: { hat: "mirror", clothes: "lab", accessory: "stethoscope" },
      minis: [
        { hat: "nurse", clothes: "scrubs" },
        { clothes: "scrubs", accessory: "surgical" },
        { hat: "nurse", clothes: "scrubs", accessory: "glasses" },
        { clothes: "lab", accessory: "badge" },
        { hat: "nurse", clothes: "scrubs", accessory: "surgical" }
      ]
    },
    kitchen: {
      name: "Kitchen",
      him: { hat: "chef", clothes: "chef", accessory: "moustache" },
      minis: [
        { hat: "chef", clothes: "apron" },
        { hat: "egg", clothes: "chef" },
        { hat: "chef", clothes: "chef", accessory: "bandana" },
        { clothes: "tuxedo", accessory: "moustache" },
        { hat: "mushroom", clothes: "apron" }
      ]
    },
    site: {
      name: "Building site",
      him: { hat: "hard", clothes: "hivis", accessory: "pencil" },
      minis: [
        { hat: "hard", clothes: "dungarees" },
        { hat: "cone", clothes: "hivis" },
        { hat: "hard", clothes: "hivis", accessory: "shades" },
        { hat: "cap", clothes: "dungarees" },
        { hat: "hard", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    court: {
      name: "Royal court",
      him: { hat: "crown", clothes: "robe", accessory: "monocleChain" },
      minis: [
        { hat: "jester", accessory: "bell" },
        { hat: "bow", clothes: "robe" },
        { clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "crown", accessory: "medal" },
        { hat: "beret", clothes: "waistcoat" }
      ]
    },
    wizards: {
      name: "Wizard school",
      him: { hat: "wizard", clothes: "wizard", accessory: "beard" },
      minis: [
        { hat: "wizard", clothes: "wizard" },
        { hat: "frog" },
        { hat: "wizard", clothes: "hoodie", accessory: "bird" },
        { hat: "cat", accessory: "whiskers" },
        { hat: "books", clothes: "wizard" }
      ]
    },
    workshop: {
      name: "Santa\u2019s workshop",
      him: { hat: "santa", clothes: "santa", accessory: "beard" },
      minis: [
        { hat: "elf", clothes: "christmas" },
        { hat: "antlers", accessory: "redNose" },
        { hat: "elf", clothes: "dungarees" },
        { hat: "bow", clothes: "gift" },
        { hat: "elf", clothes: "christmas", accessory: "glasses" }
      ]
    },
    space: {
      name: "Space mission",
      him: { hat: "space", clothes: "space", accessory: "medal" },
      minis: [
        { hat: "space", clothes: "space" },
        { hat: "antennae", clothes: "scrubs" },
        { hat: "headphones", clothes: "space" },
        { hat: "space", clothes: "space", accessory: "badge" },
        { hat: "headphones", clothes: "waistcoat", accessory: "glasses" }
      ]
    },
    sheriff: {
      name: "Wild West",
      him: { hat: "cowboy", clothes: "sheriff", accessory: "bandana" },
      minis: [
        { hat: "cowboy", clothes: "dungarees" },
        { hat: "cow", clothes: "cow" },
        { hat: "cowboy", clothes: "waistcoat", accessory: "moustache" },
        { hat: "cowboy", accessory: "bandana" },
        { hat: "straw", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    bees: {
      name: "Beehive",
      him: { hat: "crown", clothes: "bee", accessory: "wings" },
      minis: [
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "hard", clothes: "bee", accessory: "wings" },
        { hat: "flower" },
        { hat: "antennae", clothes: "bee", accessory: "glasses" },
        { hat: "bow", clothes: "bee", accessory: "wings" }
      ]
    },
    farm: {
      name: "Farm",
      him: { hat: "straw", clothes: "dungarees", accessory: "bandana" },
      minis: [
        { hat: "cow", clothes: "cow" },
        { hat: "pig", accessory: "snout" },
        { hat: "sheep", clothes: "fleece" },
        { hat: "hen", clothes: "fleece", accessory: "beak" },
        { hat: "cat", accessory: "whiskers" }
      ]
    },
    ducks: {
      name: "Mother duck",
      him: { hat: "headscarf", clothes: "duckling", accessory: "beak" },
      minis: [
        { clothes: "duckling", accessory: "beak" },
        { hat: "shell", clothes: "duckling", accessory: "beak" },
        { hat: "bow", clothes: "duckling", accessory: "beak" },
        { hat: "propeller", clothes: "duckling", accessory: "beak" },
        { hat: "flower", clothes: "duckling", accessory: "beak" }
      ]
    },
    halloween: {
      name: "Halloween",
      him: { hat: "pumpkin", clothes: "skeleton", accessory: "bat" },
      minis: [
        { clothes: "ghost" },
        { hat: "wizard", clothes: "gown" },
        { hat: "cat", clothes: "skeleton", accessory: "whiskers" },
        { hat: "pumpkin", accessory: "bat" },
        { hat: "bow", clothes: "ghost" }
      ]
    },
    newYear: {
      name: "New Year",
      him: { hat: "year", clothes: "glitter", accessory: "sparkler" },
      minis: [
        { hat: "party", accessory: "horn" },
        { hat: "clock", clothes: "tuxedo" },
        { hat: "top", clothes: "glitter", accessory: "sparkler" },
        { hat: "year", clothes: "waistcoat", accessory: "bowTie" },
        { hat: "bow", clothes: "glitter", accessory: "hearts" }
      ]
    },
    snow: {
      name: "Snowman and penguins",
      him: { hat: "top", clothes: "snowman", accessory: "scarf" },
      minis: [
        { clothes: "penguin", accessory: "beak" },
        { hat: "beanie", clothes: "penguin", accessory: "beak" },
        { hat: "headphones", clothes: "penguin", accessory: "beak" },
        { clothes: "penguin", accessory: "scarf" },
        { hat: "bow", clothes: "penguin", accessory: "beak" }
      ]
    },
    lab: {
      name: "Laboratory",
      him: { hat: "bulb", clothes: "lab", accessory: "glasses" },
      minis: [
        { clothes: "lab", accessory: "glasses" },
        { hat: "graduate", clothes: "lab" },
        { clothes: "lab", accessory: "snorkel" },
        { hat: "sprout", clothes: "lab" },
        { clothes: "lab", accessory: "moustache" }
      ]
    },
    football: {
      name: "Football team",
      him: { hat: "cap", clothes: "varsity", accessory: "moustache" },
      minis: [
        { hat: "headband", clothes: "football" },
        { hat: "ball", clothes: "football" },
        { clothes: "football" },
        { hat: "cap", clothes: "raincoat" },
        { hat: "beanie", clothes: "football" }
      ]
    },
    garden: {
      name: "Garden",
      him: { hat: "straw", clothes: "apron", accessory: "bird" },
      minis: [
        { hat: "flower", accessory: "cheeks" },
        { hat: "sprout", clothes: "strawberry" },
        { hat: "mushroom" },
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "sprout", clothes: "box" }
      ]
    },
    film: {
      name: "Film crew",
      him: { hat: "beret", clothes: "breton", accessory: "shades" },
      minis: [
        { hat: "clapper", clothes: "hoodie" },
        { hat: "headphones", clothes: "hoodie", accessory: "badge" },
        { clothes: "tuxedo", accessory: "shades" },
        { hat: "bow", accessory: "hearts" },
        { hat: "cap", accessory: "cinema" }
      ]
    },
    classic: {
      name: "Classic",
      him: {},
      minis: [
        { hat: "headphones" },
        { hat: "sprout" },
        { hat: "wizard" },
        { hat: "crown" },
        { hat: "space" }
      ]
    },
    sleepover: {
      name: "Sleepover",
      him: { hat: "nightcap", clothes: "pyjamas", accessory: "cheeks" },
      minis: [
        { hat: "curlers", clothes: "bathrobe" },
        { clothes: "bear" },
        { hat: "sleepMask", clothes: "pyjamas" },
        { clothes: "dino", accessory: "teddy" },
        { hat: "nightcap", clothes: "night" }
      ]
    }
  };

  // src/art/schedule.ts
  var A_DAY = 864e5;
  var MIDNIGHT = 24 * 60;
  var dayOf = (year, month, date) => Date.UTC(year, month - 1, date) / A_DAY;
  var dateOf = (day) => {
    const at5 = new Date(day * A_DAY);
    return { year: at5.getUTCFullYear(), month: at5.getUTCMonth() + 1, date: at5.getUTCDate() };
  };
  var weekdayOf = (day) => ((day + 4) % 7 + 7) % 7;
  var HERE = {
    at: (ms) => {
      const at5 = new Date(ms);
      return { day: dayOf(at5.getFullYear(), at5.getMonth() + 1, at5.getDate()), minutes: at5.getHours() * 60 + at5.getMinutes() };
    },
    ms: (day, minutes) => {
      const { year, month, date } = dateOf(day);
      return new Date(year, month - 1, date, 0, minutes).getTime();
    }
  };
  var momentOf = (zone, day, minutes) => {
    const ms = zone.ms(day, minutes);
    const past = (at5) => {
      const wall = zone.at(at5);
      return (wall.day - day) * MIDNIGHT + wall.minutes - minutes;
    };
    let [before, after] = [-Math.max(0, past(ms)), 0];
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2);
      if (past(ms + middle * 6e4) < 0) before = middle;
      else after = middle;
    }
    return ms + after * 6e4;
  };
  var DAY_END = 48;
  var EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
  var daysIn = (month) => month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31;
  var yearly = (year, [month, date]) => Math.min(dayOf(year, month, date), dayOf(year, month + 1, 1) - 1);
  var isAllDay = ({ from, to }) => from === 0 && to === DAY_END;
  var datesFrom = (year, [first, last2]) => {
    const isOver = first[0] > last2[0] || first[0] === last2[0] && first[1] > last2[1];
    return [yearly(year, first), yearly(year + (isOver ? 1 : 0), last2)];
  };
  var isDay = ({ days, dates }, day) => {
    if (dates === void 0) return days.includes(weekdayOf(day));
    const { year } = dateOf(day);
    return [year - 1, year].some((one) => {
      const [first, last2] = datesFrom(one, dates);
      return first <= day && day <= last2;
    });
  };
  var isLong = (when) => when.dates !== void 0 && isAllDay(when);
  var spanOf2 = (entry, day, zone) => ({
    entry,
    day,
    from: momentOf(zone, day, entry.from * 30),
    to: momentOf(zone, day + (entry.to <= entry.from ? 1 : 0), entry.to * 30)
  });
  var longSpanOf = (entry, year, dates, zone) => {
    const [first, last2] = datesFrom(year, dates);
    return { entry, day: first, from: momentOf(zone, first, 0), to: momentOf(zone, last2, MIDNIGHT) };
  };
  var spanAt = (entry, now, zone) => {
    if (!entry.isOn) return void 0;
    const { day } = zone.at(now);
    const { dates } = entry;
    const spans = dates !== void 0 && isLong(entry) ? [0, 1].map((ago) => longSpanOf(entry, dateOf(day).year - ago, dates, zone)) : [day, day - 1].filter((one) => isDay(entry, one)).map((one) => spanOf2(entry, one, zone));
    return spans.find(({ from, to }) => from <= now && now < to);
  };
  var skipOf = ({ entry, day }, now, zone = HERE) => ({ id: entry.id, day: isLong(entry) ? zone.at(now).day : day });
  var isSkipped = ({ skipped }, span, now, zone) => {
    const { id, day } = skipOf(span, now, zone);
    return skipped.some((one) => one.id === id && one.day === day);
  };
  var onNow = (table, now, zone) => {
    const all3 = table.entries.flatMap((entry) => spanAt(entry, now, zone) ?? []);
    return [...all3.filter(({ entry }) => entry.dates !== void 0), ...all3.filter(({ entry }) => entry.dates === void 0)];
  };
  var wearsAt = (table, now, zone = HERE) => {
    const all3 = onNow(table, now, zone);
    const { byHand } = table;
    const over = byHand && all3.find(({ entry, day }) => entry.id === byHand.id && day === byHand.day);
    if (byHand !== void 0 && over !== void 0) return { span: over, everyone: byHand.everyone, isByHand: true, waiting: [], skipped: [] };
    const skipped = all3.filter((span2) => isSkipped(table, span2, now, zone));
    const [span, ...waiting3] = all3.filter((one) => !skipped.includes(one));
    return { ...span !== void 0 && { span, everyone: span.entry.everyone }, isByHand: false, waiting: waiting3, skipped };
  };
  var MOST_ENTRIES = 12;
  var objectFrom = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? kept : {};
  var listFrom = (kept) => Array.isArray(kept) ? kept : [];
  var idIn = (kept) => objectFrom(kept).id;
  var stepped = (kept, step3) => {
    const before = objectFrom(kept);
    const entries = listFrom(before.entries);
    const skipped = listFrom(before.skipped);
    const { byHand, ...rest } = before;
    const without2 = (id, isNow = false) => ({ ...rest, ...byHand !== void 0 && !isNow && idIn(byHand) !== id && { byHand }, skipped: skipped.filter((one) => idIn(one) !== id) });
    const isThis = (id) => (one) => idIn(one) === id;
    if (step3.is === "put") {
      const { entry } = step3;
      const isNew = !entries.some(isThis(entry.id));
      return { ...without2(entry.id, step3.isNow), entries: isNew ? [entry, ...entries] : entries.map((one) => isThis(entry.id)(one) ? entry : one) };
    }
    if (step3.is === "gone") return { ...without2(step3.id), entries: entries.filter((one) => !isThis(step3.id)(one)) };
    if (step3.is === "first") return { ...before, entries: [...entries.filter(isThis(step3.id)), ...entries.filter((one) => !isThis(step3.id)(one))] };
    if (step3.is === "switched") return { ...without2(step3.id, step3.isNow), entries: entries.map((one) => isThis(step3.id)(one) ? { ...objectFrom(one), isOn: step3.isOn } : one) };
    if (step3.is === "dressed") return { ...before, byHand: step3.byHand };
    if (step3.is === "undressed") return { ...rest };
    if (step3.is === "skipped") return { ...before, skipped: [...skipped.filter((one) => !isThis(step3.skip.id)(one)), step3.skip] };
    if (step3.is === "unskipped") return { ...before, skipped: skipped.filter((one) => !isThis(step3.skip.id)(one)) };
    return before;
  };
  var isWhole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
  var dateFrom = (kept) => {
    const [month, date] = listFrom(kept);
    return isWhole(month, 1, 12) && isWhole(date, 1, daysIn(month)) ? [month, date] : void 0;
  };
  var entryFrom = (kept) => {
    const { id, isOn: isOn2, everyone, crew, from, to, days, dates } = objectFrom(kept);
    const [first, last2] = listFrom(dates).map(dateFrom);
    if (typeof id !== "string" || id === "" || id.length > 40 || !isWhole(from, 0, DAY_END - 1) || !isWhole(to, 1, DAY_END)) return [];
    const weekdays = EVERY_DAY.filter((day) => listFrom(days).includes(day));
    if (dates !== void 0 ? first === void 0 || last2 === void 0 : weekdays.length === 0) return [];
    const team = typeof crew === "string" && Object.hasOwn(CREWS, crew) ? CREWS[crew] : void 0;
    return [
      {
        id,
        isOn: isOn2 !== false,
        everyone: everyoneFrom(team ?? everyone),
        ...team !== void 0 && { crew },
        from,
        to,
        days: weekdays,
        ...first !== void 0 && last2 !== void 0 && { dates: [first, last2] }
      }
    ];
  };
  var skipFrom = (kept) => {
    const { id, day } = objectFrom(kept);
    return typeof id === "string" && Number.isInteger(day) ? [{ id, day }] : [];
  };
  var timetableFrom = (kept) => {
    const { entries, byHand, skipped } = objectFrom(kept);
    const [hand3] = skipFrom(byHand);
    return {
      entries: listFrom(entries).flatMap(entryFrom).filter(({ id }, i, all3) => all3.findIndex((other3) => other3.id === id) === i).slice(0, MOST_ENTRIES * 2),
      ...hand3 !== void 0 && { byHand: { ...hand3, everyone: everyoneFrom(objectFrom(byHand).everyone) } },
      skipped: listFrom(skipped).flatMap(skipFrom)
    };
  };
  var DAYS2 = { every: EVERY_DAY, week: [1, 2, 3, 4, 5], weekend: [0, 6] };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var WEEK = [1, 2, 3, 4, 5, 6, 0];
  var two = (n) => String(n).padStart(2, "0");
  var clockOf2 = (half8) => `${two(Math.floor(half8 / 2) % 24)}:${half8 % 2 === 0 ? "00" : "30"}`;
  var timeOf2 = (half8) => half8 % DAY_END === 0 ? "midnight" : clockOf2(half8);
  var hoursOf = (when) => isAllDay(when) ? "all day" : `${timeOf2(when.from)} to ${timeOf2(when.to)}`;
  var dateText = ([month, date]) => `${date} ${MONTHS[month - 1]}`;
  var isSet = (days, ...set) => days.length === set.length && set.every((day) => days.includes(day));
  var weekText = (days) => {
    if (days.length === 7) return "Every day";
    if (isSet(days, 1, 2, 3, 4, 5)) return "Weekdays";
    if (isSet(days, 0, 6)) return "Weekends";
    const week = WEEK.filter((day) => days.includes(day));
    return week.length === 1 ? `${WEEKDAYS[week[0] ?? 0]}s` : week.map((day) => WEEKDAYS[day]?.slice(0, 3)).join(", ");
  };
  var whenText = (when) => {
    const { days, dates } = when;
    if (dates === void 0) return `${weekText(days)}, ${hoursOf(when)}`;
    const [first, last2] = [dateText(dates[0]), dateText(dates[1])];
    return `${first === last2 ? first : `${first} to ${last2}`}${isAllDay(when) ? "" : `, ${hoursOf(when)}`}`;
  };

  // src/engine.ts
  var idle = { act: "idle", task: null, computer: 0, helpers: [], born: 0 };
  var labels = {
    idle: "Standing by",
    sleep: "Waiting for a timer",
    ponder: "Thinking",
    think: "Thinking",
    pause: "Paused",
    lost: "Disconnected",
    spent: "Usage limit",
    compact: "Compacting",
    done: "Finished",
    command: "Running a command",
    code: "Editing",
    read: "Reading",
    web: "Browsing",
    reply: "Writing",
    team: "Coordinating",
    stuck: "Retrying"
  };
  var demoScenes = ["ponder", "command", "read", "code", "web", "team", "reply", "compact", "done", "idle"];
  function demoAt(i) {
    const act = demoScenes[i % demoScenes.length];
    const task = ["command", "read", "code", "web", "reply"].includes(act) ? act : null;
    const helpers = act === "team" ? [1, 2, 3] : [];
    return {
      ...idle,
      act,
      task,
      helpers,
      born: helpers.length,
      computer: (Math.floor(i / demoScenes.length) + 1) % 5,
      ...helpers.length && { tiny: [{ id: 4, of: 2 }], mail: [{ id: i + 1, way: "out", to: 3 }] }
    };
  }
  var Engine = class {
    constructor(everyone = NOBODY, choices = {}, arrive5 = true, art2 = cloud_exports) {
      this.art = art2;
      const { begin: begin3, nextArrival: nextArrival3 } = art2;
      this.live = begin3(idle, everyone, arrive5 ? nextArrival3(void 0, choices) : void 0, 5, choices, Date.now());
    }
    art;
    live;
    encounters = new Encounters();
    reactions = new Reactions();
    gestures = new Gestures();
    steps = 0;
    limit = 5;
    separateCrew = false;
    visitors = true;
    still = false;
    silly;
    spent;
    afterShell;
    update(doing) {
      if (this.art !== cloud_exports) {
        this.encounters.update(doing, this.visitors && this.limit > 0);
        this.reactions.update(doing, this.steps);
        this.gestures.update(this.separateCrew ? { ...doing, finished: void 0, cut: void 0 } : doing, this.steps, this.live.chosen);
      }
      const { COMPUTER: COMPUTER3, SILLY: SILLY3, SPENT: SPENT3, hear: hear3, tickedOf: tickedOf3, pickPlace: pickPlace3, pick: pick5 } = this.art;
      const { chosen, doing: previous } = this.live;
      this.afterShell = void 0;
      const terminal2 = doing.shell === "running" || this.live.ended || this.live.leftOn || doing.shell && previous.shell === "running";
      if (doing.act === "think" && terminal2 && !doing.helpers.length && !this.live.show && !this.live.post.waiting.length && !doing.mail?.some((m) => m.id > this.live.post.seen)) {
        if (doing.shell !== "running") this.afterShell = doing;
        doing = { ...doing, act: "idle" };
      }
      const allowed = tickedOf3(COMPUTER3, chosen);
      const computer3 = COMPUTER3.turns.indexOf(allowed[doing.computer % allowed.length] ?? allowed[0]);
      if (previous.act !== doing.act || this.silly === void 0) {
        this.silly = pickPlace3(SILLY3, chosen, void 0, (one) => !one.isAtDesk || doing.act !== "ponder");
      }
      if (doing.spent && !previous.spent) this.spent = pick5(SPENT3, chosen, this.spent)?.id;
      hear3(this.live, { ...doing, computer: computer3, silly: this.silly, spent: doing.spent && { ...doing.spent, how: this.spent ?? doing.spent.how } });
    }
    get resting() {
      const { scene: scene3, doing, leftOn: leftOn3, ended } = this.live;
      if (scene3 !== "idle" && scene3 !== "sleep") return;
      if (doing.act === "sleep") return "sleep";
      return leftOn3 || ended || doing.shell === "running" ? "terminal" : scene3;
    }
    get room() {
      if (this.separateCrew) return 0;
      const helpers = this.live.helpers;
      let places = helpers.length;
      for (const helper of helpers) {
        if (!helper.isHidden) places = Math.max(places, Math.ceil(helper.place) + 1);
      }
      return Math.min(this.limit, places);
    }
    get width() {
      return WIDTH + this.room * HELPER_WIDTH;
    }
    advance() {
      const { FRAMES_PER_TICK: FRAMES_PER_TICK3, tick: tick6, deliver: deliver3, move: move3, step: step3 } = this.art;
      const { live: live2, still } = this;
      live2.most = this.separateCrew ? 0 : this.limit;
      live2.now = Date.now();
      if (++this.steps % FRAMES_PER_TICK3 === 0) tick6(live2, !still, this.room);
      deliver3(live2, this.room, still);
      move3(live2, this.room, still);
      step3(live2, still);
      if (live2.scene === "done" && live2.wanted === "done" && this.gestures.binding(this.steps, live2.chosen)) {
        live2.since = live2.part = 0;
      }
      if (this.afterShell && !live2.leftOn && !live2.ended) this.update(this.afterShell);
      if (live2.doing.act === "sleep" && live2.wanted === "idle" && !live2.isLookingUp) live2.wanted = "sleep";
    }
    draw(terminal2, separate = false, planted = false) {
      const { paint: paint3, greet: greet3, frame: frame3, stillTimeOf: stillTimeOf3, timeOf: timeOf4, typing: typing3, dropOf: dropOf3, idleOf: idleOf3, stillOf: stillOf3, betweenOf: betweenOf3 } = this.art;
      paint3.isCoarse = !!terminal2;
      paint3.isCoarsest = terminal2 === "quarters";
      const { live: live2, still } = this;
      greet3(live2, still);
      const shown = still && live2.shown ? { ...live2.shown, t: 18 } : live2.shown;
      let helpers = still ? live2.helpers.map((h) => ({ ...h, age: 60, isBlinking: false })) : typing3(live2);
      if (separate) helpers = helpers.map((h) => Number.isInteger(h.place) ? h : { ...h, place: Math.round(h.place) });
      return frame3(
        live2.scene,
        still ? stillTimeOf3(live2) : timeOf4(live2),
        live2.computer,
        shown,
        { helpers, room: this.room, most: this.separateCrew ? 0 : this.limit, tiny: live2.tiny },
        // The desktop tween replaces the duck behind the composer on seat
        // changes. Wardrobe swaps and the terminal keep the original drop.
        planted && !live2.isChanging ? 0 : dropOf3(live2),
        still ? void 0 : idleOf3(live2),
        !still && live2.lids.shut > 0,
        still ? stillOf3(live2) : betweenOf3(live2)
      );
    }
    click(x, y, separate = false) {
      this.art.press(this.live, this.room, { type: "down", button: "left", x: 0, y: 0, fine: { x: x / PER_COLUMN, y: y / PER_ROW } }, () => this.draw(void 0, separate));
    }
  };

  // vendor/busy-clawd/hooks/pixels.ts
  var thoughtPieces = /* @__PURE__ */ new WeakMap();
  var joints = /* @__PURE__ */ new WeakMap();
  function markJoint(from, joint) {
    for (let i = from; i < paint2.parts.length; i++) joints.set(paint2.parts[i], joint);
  }
  var PER_COLUMN2 = 16 / 3;
  var PER_ROW2 = 12;
  var WIDTH2 = 96;
  var HELPER_WIDTH2 = 38;
  var INSET2 = 2;
  var MOST_HELPERS2 = 5;
  var HEIGHT2 = 48;
  var CLAY2 = "#d97757";
  var HAND2 = "#bf5f3e";
  var INK2 = "#1f1e1d";
  var PAPER2 = "#f4f1ea";
  var LINE3 = "#9aa8a0";
  var GREEN2 = "#2f8560";
  var MINT2 = "#8fd0b1";
  var GOLD2 = "#f2bd4b";
  var RED2 = "#c8323c";
  var BLUE2 = "#6aabf1";
  var PALE3 = "#c9d6ce";
  var GRAY2 = "#7f958a";
  var LEFT2 = 12;
  var paint2 = {
    parts: [],
    origin: LEFT2,
    drop: 0,
    isBlinking: false,
    into: 1,
    lean: 0,
    toMinis: -3,
    shrug: 0,
    raised: [0, 0],
    dip: 0,
    turned: 0,
    head: [0, 0],
    moved: [0, 0],
    arms: [[0, 0], [0, 0]],
    isCoarse: false,
    isCoarsest: false,
    wider: 0
  };
  var isBack2 = () => Math.abs(paint2.turned) > 12;
  var clicked2 = {};
  var half5 = (n) => Math.round(n * 2) / 2;
  var lay2 = (x, y, width2, h, color) => {
    const left = x + half5(paint2.origin);
    const from = y + half5(paint2.drop);
    const top = Math.max(0, from);
    const height = Math.min(HEIGHT2, from + h) - top;
    if (width2 > 0 && height > 0) paint2.parts.push([left, top, width2, height, color]);
  };
  var fitted2 = (left, top, right, bottom) => {
    const { fit } = paint2;
    if (fit === void 0) return { left, top, right, bottom };
    const [x, y] = fit;
    return { left: x + half5(left / 2), top: y + half5(top / 2), right: x + half5(right / 2), bottom: y + half5(bottom / 2) };
  };
  var put2 = (x, y, w, h, color) => {
    const { window: window2, fit } = paint2;
    if (window2 === void 0 && fit === void 0) return lay2(x, y, w, h, color);
    const { left, top, right, bottom } = fitted2(x, y, x + w, y + h);
    if (window2 === void 0) return lay2(left, top, right - left, bottom - top, color);
    const from = Math.max(left, window2.left);
    const high = Math.max(top, window2.top);
    lay2(from, high, Math.min(right, window2.right) - from, Math.min(bottom, window2.bottom) - high, color);
  };
  var within2 = (x, y, x2, y2, draw3) => {
    const { window: outer } = paint2;
    const { left, top, right, bottom } = fitted2(x, y, x2, y2);
    paint2.window = outer === void 0 ? { left, top, right, bottom } : { left: Math.max(left, outer.left), top: Math.max(top, outer.top), right: Math.min(right, outer.right), bottom: Math.min(bottom, outer.bottom) };
    if (paint2.window.left < paint2.window.right && paint2.window.top < paint2.window.bottom) draw3();
    paint2.window = outer;
  };
  var r2 = (x, y, w, h, color) => put2(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
  var MOST_PARTS = 750;
  var drawnBy2 = (draw3) => {
    const { parts, origin, drop, window: window2, fit } = paint2;
    Object.assign(paint2, { parts: [], origin: 0, drop: 0, window: void 0, fit: void 0 });
    draw3();
    const drawn2 = paint2.parts;
    Object.assign(paint2, { parts, origin, drop, window: window2, fit });
    return drawn2;
  };
  var widened2 = (q3) => q3 < 8 ? q3 : q3 > 16 ? q3 + paint2.wider : q3 + Math.round(paint2.wider / 2);
  var cutFor2 = (x, draw3) => {
    if (paint2.wider === 0) return draw3();
    drawnBy2(draw3).forEach(([left, y, w, h, color]) => put2(x + widened2(left - x), y, widened2(left + w - x) - widened2(left - x), h, color));
  };
  var thin2 = () => paint2.fit === void 0 ? 0.5 : 1;
  var edge2 = (x, y, w, h) => {
    if (paint2.isCoarse) return;
    const by = thin2();
    if (fitted2(x, y, x, y).top + half5(paint2.drop) < HEIGHT2) put2(x - by, y - by, w + by * 2, h + by * 2, LINE3);
  };
  var onMini2 = (x, y, draw3) => {
    const { fit, turned } = paint2;
    Object.assign(paint2, { fit: [x, y], turned: 0 });
    draw3();
    Object.assign(paint2, { fit, turned });
  };
  var times2 = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i);
  };
  var ease3 = (t, from, to) => {
    const p2 = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return (1 - Math.cos(p2 * Math.PI)) / 2;
  };
  var pick3 = (list3, i) => list3[i % list3.length] ?? list3[0];
  var stamp = (x, y, rows2, inks3) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/([^.])\1*/g)) put2(x + run2.index / 2, y + j / 2, run2[0].length / 2, 0.5, inks3[run2[1] ?? ""] ?? INK2);
  });
  var miniEyes2 = () => paint2.isCoarse ? [3, 9] : [4, 11];
  var dressed3 = {};
  var OFF_BY = 0.5;
  var STEP = 4;
  var toStep = (n) => STEP * Math.round(n / STEP);
  var wornHigh = () => dressed3.cap ?? (paint2.isCoarse ? 0 : void 0);
  var settled = (x, y, tall = wornHigh()) => {
    if (tall === void 0) return [Math.round(x), Math.round(y)];
    const drop = half5(paint2.drop);
    return [toStep(x), Math.max(tall, toStep(y + drop)) - drop];
  };
  var dotted = (x, y, rows2, inks3) => {
    const drop = half5(paint2.drop);
    const [left, top] = [2 * Math.round(x / 2), toStep(y + drop) - drop];
    rows2.forEach((row2, j) => {
      for (const { 0: some, index } of row2.matchAll(/([^.])\1*/g)) put2(left + index * 2, top + j * STEP, some.length * 2, STEP, inks3[some[0] ?? ""] ?? INK2);
    });
  };
  var beside = (x) => wornHigh() === void 0 ? x : toStep(x);
  var body2 = (x, y, h = 16) => {
    const first = paint2.parts.length;
    const dip = Math.round(paint2.dip);
    const [left, top] = settled(x + paint2.lean, y + dip);
    const isSmooth = wornHigh() === void 0;
    if (isSmooth) r2(x + paint2.lean, y + dip, 24, h - dip, CLAY2);
    else put2(left, top, 24, y + h - top, CLAY2);
    paint2.head = [left, top];
    paint2.moved = isSmooth ? [0, 0] : [left - x - paint2.lean, top - y - dip];
    dressed3.body?.(left, top, Math.round(isSmooth ? h - dip : y + h - top));
    markJoint(first, "body");
  };
  var stub2 = (x, y, isRight = false) => {
    const up = paint2.shrug + paint2.raised[isRight ? 1 : 0];
    const left = isRight ? beside(x + 1 + paint2.lean) - 1 : beside(x + paint2.lean);
    const first = paint2.parts.length;
    r2(left, y - up, 5, 4, CLAY2);
    const at5 = [Math.round(left), Math.round(y - up)];
    paint2.arms = isRight ? [paint2.arms[0], at5] : [at5, paint2.arms[1]];
    if (dressed3.arm !== void 0) {
      const { length } = paint2.parts;
      dressed3.arm(at5[0], at5[1], isRight);
      dressed3.sleeve = paint2.parts.length - length;
    }
    markJoint(first, isRight ? "right" : "left");
  };
  var legs2 = (x, y) => {
    const first = paint2.parts.length;
    [2, 6, 16, 20].forEach((q3) => r2(beside(x) + q3, y - 1, 2, 5, CLAY2));
    markJoint(first, "feet");
  };
  var hand2 = (x, y) => r2(x, y - paint2.shrug, 4, 4, HAND2);
  var keys2 = (x, y, n, gap3) => times2(n, (i) => r2(x + i * gap3, y, gap3 > 3 ? 2 : 1, 1, GRAY2));
  var REACH2 = { open: [0, 2], shut: [1, 3], happy: [2, 4], peek: [1, 3], stir: [1, 3] };
  var inView2 = (left, y, look, gap3) => {
    const { view } = dressed3;
    if (view === void 0) return [left, y, gap3];
    const [x, top] = paint2.head;
    const [before, after] = REACH2[look];
    const [from, to] = [x + widened2(view[0]) + before, x + widened2(view[1]) - after];
    const wide = Math.min(gap3, to - from);
    return [Math.max(from, Math.min(to - wide, left)), Math.max(top + (view[3] ?? 0), Math.min(y, top + view[2] - 4)), wide];
  };
  var eyes2 = (toLeft, up, look, apart = 12) => {
    const [along4, down] = paint2.moved;
    const [ahead, high] = wornHigh() === void 0 ? [toLeft, up] : [toLeft + along4, paint2.head[1] + Math.max(STEP, toStep(up + down - paint2.head[1]))];
    if (clicked2.him?.(ahead, high, apart) === true) return;
    const first = paint2.parts.length;
    dressed3.face?.(...inView2(ahead, high, "open", apart));
    const [left, y, gap3] = inView2(ahead, high, look === "open" && paint2.isBlinking ? "shut" : look, apart);
    [left, left + gap3].forEach((x, i) => {
      if (look === "open" && !paint2.isBlinking || look === "peek" && i === 1) return r2(x, y, 2, 4, INK2);
      if (look === "stir" && i === 1) return r2(x, y + 2, 2, 2, INK2);
      if (look !== "happy") return r2(x - 1, y + (wornHigh() === void 0 ? 2 : 1), 4, 1, INK2);
      r2(x - 2, y + 2, 2, 2, INK2);
      r2(x, y, 2, 2, INK2);
      r2(x + 2, y + 2, 2, 2, INK2);
    });
    markJoint(first, "eyes");
  };

  // src/halo.ts
  var violet = "#bd97ed";
  var asleep = "#a5a5a5";
  var loop = [
    "...####..........####...",
    "..######........######..",
    ".##...####....####...##.",
    "##......###...##......##",
    "##........###.........##",
    "##.........###........##",
    "##......##...###......##",
    ".##...####....####...##.",
    "..######........######..",
    "...####..........####..."
  ];
  var ribbon = loop.flatMap((row2, y) => Array.from(row2.matchAll(/#+/g), (m) => ({ x: m.index - 12, y: y - 10, w: m[0].length })));
  var costume = /* @__PURE__ */ new WeakSet();
  var FRAMES = 60;
  function haloFrame(steps2, still, sleeping = false) {
    return still ? 0 : Math.floor(steps2 / (sleeping ? 3 : 2)) % FRAMES;
  }
  function haloLayer(parts, start, top) {
    const body3 = parts.findLast(([x, , w, , color]) => x >= start && w === 24 && color === CLAY2);
    if (!body3) return;
    const anchored = costume.has(body3);
    const center = body3[0] + 12;
    let above = body3[1], thoughtHeight = 18;
    for (const part of parts) {
      if (anchored && !costume.has(part)) continue;
      const [x, y, w] = part;
      const thought3 = thoughtPieces.get(part);
      if (thought3) thoughtHeight = Math.max(thoughtHeight, thought3.head - 2 - y);
      else if (x < center + 12 && x + w > center - 12) above = Math.min(above, y);
    }
    const size = Math.min(1, (above - top) / 26);
    if (size < 0.5) return;
    const ceiling = above - 16 * size;
    const bubbleSize = Math.min(1, (ceiling - top) / thoughtHeight);
    return {
      project(part) {
        const thought3 = thoughtPieces.get(part);
        if (!thought3) return part;
        const [x, y, w, h, c] = part;
        const { head, moving } = thought3;
        const lift3 = (row2) => moving ? Math.min(1, Math.max(0, (head - row2) / 10)) : 1;
        const projectY = (row2) => row2 + (ceiling + (row2 - head + 2) * bubbleSize - row2) * lift3(row2);
        const ratio = 1 + (bubbleSize - 1) * lift3(y);
        const py = projectY(y);
        const height = moving && w === 1 && h > 3 ? projectY(y + h) - py : h * ratio;
        return [center + (x - center) * ratio, py, w * ratio, height, c];
      },
      draw(frame3, sleeping, paint3) {
        const bottom = above - (4 + 0.5 * Math.sin(frame3 * 2 * Math.PI / FRAMES)) * size;
        for (const { x, y, w } of ribbon) {
          paint3([center + x * size, bottom + y * size, w * size, size, sleeping ? asleep : violet]);
        }
      }
    };
  }

  // src/stage.ts
  function main(picture6, desk2) {
    const base3 = picture6.room * HELPER_WIDTH;
    if (picture6.span !== void 0) return { desk: desk2, helper: 0, start: base3 + 8, units: picture6.span };
    if (picture6.resting) return { desk: desk2, helper: 0, start: base3 + 8, units: picture6.resting === "idle" ? 48 : WIDTH - 8 };
    let first = WIDTH, last2 = 0;
    for (const [x, , w] of picture6.parts) {
      if (x + w <= base3) continue;
      first = Math.min(first, x - base3);
      last2 = Math.max(last2, x + w - base3);
    }
    const left = first >= 8 ? 8 : 0;
    const right = last2 <= 56 ? 56 : last2 <= 68 ? 68 : WIDTH;
    return { desk: desk2, helper: 0, start: base3 + left, units: right - left };
  }
  var total = (slots) => slots.reduce((n, s) => n + s.units, 0);
  function split(mains, minis, lane, zoom) {
    const widths = /* @__PURE__ */ new Map([[mains[0].units, [0]]]);
    for (let i = 1; i < mains.length; i++) {
      for (const [width2, indices] of [...widths]) {
        const sum = width2 + mains[i].units;
        if (!widths.has(sum)) widths.set(sum, [...indices, i]);
      }
    }
    const full = total(mains) + total(minis);
    let best = -1, cost = Infinity, right = [], count = 0;
    for (const [width2, indices] of widths) {
      for (let n = 0; n <= minis.length; n++) {
        const used = width2 + n * HELPER_WIDTH;
        const scale = Math.min(zoom, lane / Math.max(used, full - used));
        const imbalance = Math.abs(minis.length - 2 * n) * HELPER_WIDTH + Math.abs(mains.length - 2 * indices.length) * WIDTH + Math.abs(full - 2 * used) / full;
        if (scale > best || scale === best && imbalance < cost) {
          best = scale;
          cost = imbalance;
          right = indices;
          count = n;
        }
      }
    }
    const chosen = new Set(right);
    const order = [...minis].sort((a, b) => Number(chosen.has(b.desk)) - Number(chosen.has(a.desk)));
    return {
      right: [...mains.filter((s) => chosen.has(s.desk)), ...order.slice(0, count)],
      left: [...mains.filter((s) => !chosen.has(s.desk)), ...order.slice(count)]
    };
  }
  function arrange(pictures, { width: width2, height, gap: gap3, zoom }, previous) {
    const mains = pictures.map(main);
    const managed = pictures.some((p2) => p2.team);
    const minis = pictures.flatMap(({ room, team }, desk2) => Array.from({ length: team?.slots.length ?? room }, (_, i) => ({
      desk: desk2,
      helper: i + 1,
      start: (room - i - 1) * HELPER_WIDTH,
      units: team?.widths?.[i] ?? HELPER_WIDTH
    })));
    const cap3 = Math.min(zoom, height / HEIGHT);
    const lane = gap3 ? (width2 - gap3) / 2 : width2;
    const target = mains.map((s) => pictures[s.desk].span === void 0 ? s : { ...s, units: pictures[s.desk].resting === "idle" ? 48 : WIDTH - 8 });
    const splitRow = gap3 > 0 && (gap3 > 80 || (total(target) + total(minis)) * cap3 > lane || !!previous?.places.some((s) => s.side === "left"));
    let left = [], right = [...mains, ...minis];
    if (managed) {
      left = [];
      right = [];
      for (const m of mains) {
        const team = pictures[m.desk].team;
        const row2 = team.side === "right" ? right : left;
        row2.push(m, ...minis.filter((s) => s.desk === m.desk && s.helper <= team.near));
      }
      for (const s of [...minis].reverse()) {
        const team = pictures[s.desk].team;
        if (s.helper > team.near) (team.side === "right" ? left : right).push(s);
      }
    } else if (splitRow && mains.length) {
      const plan2 = split(target, minis, lane, cap3);
      if (previous) {
        const rows2 = { left: [], right: [] };
        const slots = [...target, ...minis];
        for (const s of previous.places) {
          const next2 = slots.find((a) => a.desk === s.desk && a.helper === s.helper);
          if (next2) rows2[s.side].push(next2);
        }
        const fit = (l, r3) => Math.min(cap3, lane / Math.max(total(l), total(r3)));
        if (rows2.left.length + rows2.right.length === slots.length && fit(rows2.left, rows2.right) >= fit(plan2.left, plan2.right)) {
          plan2.left = rows2.left;
          plan2.right = rows2.right;
        }
      }
      const actual = (s) => s.helper ? s : mains[s.desk];
      left = plan2.left.map(actual);
      right = plan2.right.map(actual);
    }
    const scale = Math.min(cap3, lane / Math.max(1, total(left), total(right)));
    const places = [];
    const inset = Math.min(22, width2 * 0.045);
    let end = width2 - Math.min(inset, Math.max(0, lane - total(right) * scale));
    let remaining = total(right.filter((s) => s.helper));
    for (const s of right) {
      if (splitRow && s.helper && (!managed || pictures[s.desk].team.side === "left")) {
        end = width2 - lane + remaining * scale;
      }
      if (s.helper) remaining -= s.units;
      end -= s.units * scale;
      places.push({ ...s, x: end, side: "right" });
    }
    let x = Math.max(0, lane - total(left) * scale);
    if (left[0]?.helper === 0) x = Math.min(inset, x);
    remaining = total(left.filter((s) => s.helper));
    for (const s of left) {
      if (s.helper && (!managed || pictures[s.desk].team.side === "right")) {
        x = lane - remaining * scale;
      }
      if (s.helper) remaining -= s.units;
      places.push({ ...s, x, side: "left" });
      x += s.units * scale;
    }
    if (pictures.some((p2) => p2.resting === "idle")) {
      const ordered = [...places].sort((a, b) => a.x - b.x);
      for (const [i, seat] of ordered.entries()) {
        if (seat.helper || pictures[seat.desk].resting !== "idle") continue;
        const prev = ordered[i - 1], next2 = ordered[i + 1];
        const minX = prev?.side === seat.side ? prev.x + prev.units * scale : seat.side === "right" ? width2 - lane : 0;
        const maxX = next2?.side === seat.side ? next2.x : seat.side === "left" ? lane : width2;
        const extra = Math.max(0, Math.min(8, (seat.x - minX) / scale));
        seat.x -= extra * scale;
        seat.start -= extra;
        seat.units = Math.min(WIDTH - 8 + extra, (maxX - seat.x) / scale);
      }
    }
    return { places, scale, y: height - HEIGHT * scale };
  }
  function compose(pictures, viewport2, layout2 = arrange(pictures, viewport2)) {
    const { scale, y } = layout2;
    const parts = [];
    const hits = [];
    let halos = 0;
    for (const slot2 of layout2.places) {
      const { start, units, x, desk: desk2, helper, drop = 0 } = slot2;
      const picture6 = pictures[desk2];
      let l = Infinity, t = Infinity, r3 = -Infinity, b = -Infinity;
      if (!helper && picture6.drawnHalo) halos++;
      const layer = !helper && picture6.haloFrame !== void 0 ? haloLayer(picture6.parts, start, -y / scale) : void 0;
      const paint3 = ([left, top, w, h, color], interactive = true) => {
        const a = Math.max(start, left), z = Math.min(start + units, left + w);
        if (z <= a) return;
        const px = x + (a - start) * scale, py = y + top * scale + drop;
        const pw = (z - a) * scale, ph = Math.min(h * scale, viewport2.height - py);
        if (ph <= 0) return;
        parts.push([px, py, pw, ph, color]);
        if (!interactive) return;
        l = Math.min(l, px);
        t = Math.min(t, py);
        r3 = Math.max(r3, px + pw);
        b = Math.max(b, py + ph);
      };
      if (picture6.reaction && layer && picture6.haloFrame !== void 0) {
        layer.draw(picture6.haloFrame, !!picture6.sleeping, (p2) => paint3(p2, false));
        halos++;
      }
      const mini2 = helper ? picture6.team?.slots[helper - 1] : void 0;
      if (mini2) {
        const origin = (picture6.room - helper) * HELPER_WIDTH;
        for (const [px, py, w, h, c] of mini2) paint3([origin + px, py, w, h, c]);
      } else for (const part of picture6.parts) {
        const projected = layer?.project(part) ?? part;
        paint3(projected, projected === part && (!picture6.reaction || !!helper));
      }
      if (!helper && picture6.team?.monitor) {
        for (const [px, py, w, h, c] of picture6.team.monitor) paint3([picture6.room * HELPER_WIDTH + px, py, w, h, c]);
      }
      if (!helper && picture6.reaction) {
        const origin = picture6.room * HELPER_WIDTH + 36;
        l = Math.max(x, x + (origin - start - 16) * scale);
        r3 = Math.min(x + units * scale, x + (origin - start + 16) * scale);
        t = y + 24 * scale + drop;
        b = y + HEIGHT * scale;
      }
      if (!helper && picture6.unread) {
        const dot3 = picture6.room * HELPER_WIDTH + (picture6.haloFrame === void 0 ? 48 : 50);
        paint3([dot3 + 1, 18, 4, 6, "#ff4d52"]);
        paint3([dot3, 19, 6, 4, "#ff4d52"]);
        paint3([dot3 + 1, 19, 2, 1, "#ffaaa1"]);
      }
      if (r3 > l && b > t) hits.push([l, t, r3 - l, b - t]);
      if (!picture6.reaction && layer && picture6.haloFrame !== void 0) {
        layer.draw(picture6.haloFrame, !!picture6.sleeping, (p2) => paint3(p2, false));
        halos++;
      }
    }
    return { parts, hits, layout: layout2, halos };
  }
  function locate(layout2, x, y) {
    const slot2 = layout2.places.find((s) => x >= s.x && x < s.x + s.units * layout2.scale);
    if (!slot2 || y < layout2.y + (slot2.drop ?? 0) || y >= layout2.y + HEIGHT * layout2.scale) return;
    const local = (x - slot2.x) / layout2.scale;
    const unit3 = slot2.helper && slot2.units > HELPER_WIDTH ? HELPER_WIDTH / slot2.units : 1;
    return { desk: slot2.desk, x: slot2.start + local * unit3, y: (y - layout2.y - (slot2.drop ?? 0)) / layout2.scale };
  }

  // vendor/busy-clawd/hooks/repertoire.ts
  var fits = (isInTerminal = false) => ({ isInApp }) => !isInTerminal || isInApp !== true;
  var keyOf2 = (kind, turn) => `${kind.id}/${turn.id}`;
  var restOf3 = (kind) => `${kind.id}/*`;
  var comes2 = (turn) => turn.isExtra !== true;
  var isOnElse2 = (kind, turn, chosen) => chosen[restOf3(kind)] ?? comes2(turn);
  var isTicked2 = (kind, turn, chosen) => chosen[keyOf2(kind, turn)] ?? isOnElse2(kind, turn, chosen);
  var firstOf2 = (turns) => turns.find(comes2) ?? turns[0];
  var tickedOf2 = (kind, chosen) => {
    const ticked = kind.turns.filter((turn) => turn.isGone !== true && isTicked2(kind, turn, chosen));
    return ticked.length > 0 || kind.mayBeNone === true ? ticked : kind.turns.filter((turn) => turn === firstOf2(kind.turns));
  };
  var asItCame2 = (kind, chosen) => Object.fromEntries(Object.entries(chosen).filter(([key3]) => !key3.startsWith(`${kind.id}/`)));
  var tick3 = (kind, turn, chosen) => {
    const isOn2 = !isTicked2(kind, turn, chosen);
    if (!isOn2 && kind.mayBeNone !== true && tickedOf2(kind, chosen).length === 1) return chosen;
    const { [keyOf2(kind, turn)]: _, ...others } = chosen;
    const next2 = isOn2 === isOnElse2(kind, turn, chosen) ? others : { ...others, [keyOf2(kind, turn)]: isOn2 };
    return kind.turns.every((one) => isTicked2(kind, one, next2) === comes2(one)) ? asItCame2(kind, next2) : next2;
  };
  var pick4 = (kind, chosen, last2, can = () => true, random = Math.random) => {
    const able = kind.turns.filter((turn) => turn.isGone !== true && can(turn));
    const ticked = able.filter((turn) => isTicked2(kind, turn, chosen));
    if (ticked.length === 0) return kind.mayBeNone === true ? void 0 : firstOf2(able);
    const others = ticked.filter(({ id }) => id !== last2);
    const from = others.length > 0 ? others : ticked;
    if (from.length === 1) return from[0];
    const alike = (list3, share) => list3.filter((one) => (one.share ?? 1) === share).length;
    const chances = from.map(({ share = 1 }) => share * alike(ticked, share) / alike(from, share));
    let at5 = random() * chances.reduce((sum, chance) => sum + chance, 0);
    return from.find((_, i) => (at5 -= chances[i] ?? 0) < 0) ?? from[from.length - 1];
  };
  var pickPlace2 = (kind, ...rest) => {
    const turn = pick4(kind, ...rest);
    return turn && kind.turns.indexOf(turn);
  };
  var chosenFrom2 = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? Object.fromEntries(Object.entries(kept).filter((one) => typeof one[1] === "boolean").slice(0, 500)) : {};

  // vendor/busy-clawd/hooks/caps.ts
  var INKS2 = { r: "#C8323C", w: "#D8DED8", o: "#F2BD4B", v: "#8A5FD0", k: "#5A5D70" };
  var isCap = (color) => color !== void 0 && /[A-F]/.test(color);
  var ACROSS = 2;
  var his = (letter4) => INKS2[letter4] ?? "";
  var spelled = (head, rows2, inkOf2) => {
    const pieces = rows2.flatMap((row2, j) => [...row2.matchAll(/([^.])\1*/g)].map(({ 0: run2, index }) => [head / 2 - row2.length + index * ACROSS, (j - rows2.length) * STEP, run2.length * ACROSS, inkOf2(run2.charAt(0))]));
    return (x, y) => pieces.forEach(([left, top, wide, ink4]) => put2(x + left, y + top, wide, STEP, ink4));
  };
  var without = ([x, y, w, h, color], [left, top, right, low]) => {
    if (x >= right || x + w <= left || y >= low || y + h <= top) return [[x, y, w, h, color]];
    if (color.length > 7) return [];
    const [from, to] = [Math.max(y, top), Math.min(y + h, low)];
    const all3 = [[x, y, w, from - y, color], [x, to, w, y + h - to, color], [x, from, left - x, to - from, color], [right, from, x + w - right, to - from, color]];
    return all3.filter(([, , wide, high]) => wide > 0 && high > 0);
  };
  var pictured = (draw3) => {
    const { length } = paint2.parts;
    draw3();
    paint2.parts.forEach((part, i) => {
      if (i >= length && isCap(part[4])) paint2.parts[i] = [part[0], part[1], part[2], part[3], part[4].toLowerCase()];
    });
  };
  var [LONGEST, LITTLE] = [24, 144];
  var makingWay = (parts) => {
    const worn3 = parts.filter(([, , , , color]) => isCap(color));
    if (worn3.length === 0) return [...parts];
    const space = worn3.map(([x, y, w, h]) => [x - ACROSS, y, x + w + ACROSS, y + h]);
    const isPassing = ([, , w, h, color]) => Math.max(w, h) <= LONGEST && w * h <= LITTLE && color !== CLAY2 && (color !== HAND2 || w !== h);
    return [...parts.filter(([, , , , color]) => !isCap(color)).flatMap((part) => isPassing(part) ? space.reduce((left, one) => left.flatMap((piece) => without(piece, one)), [part]) : [part]), ...worn3];
  };
  var cap = (name, rows2, minis, inkOf2 = his) => ({
    name,
    tall: rows2.length * STEP,
    his: rows2,
    draw: spelled(24, rows2, inkOf2),
    ...minis !== void 0 && { minis, onMini: spelled(12, minis, inkOf2) }
  });
  var CAPS = {
    santa: cap(
      "Santa hat",
      [
        ".........rrww.",
        //
        ".......rrrrrr.",
        ".......wwwwwww"
      ],
      [
        "..rrww",
        //
        "wwwwww"
      ]
    ),
    wizard: cap(
      "Wizard\u2019s hat",
      [
        "........vv......",
        //
        "......vvvv......",
        "....oooooooo....",
        "vvvvvvvvvvvvvvvv"
      ],
      [
        "..vv..",
        //
        "..oo..",
        "vvvvvv"
      ]
    ),
    top: cap(
      "Top hat",
      [
        "....kkkkkkkk....",
        //
        "....kkkkkkkk....",
        "....rrrrrrrr....",
        "kkkkkkkkkkkkkkkk"
      ],
      [
        "..kk..",
        //
        "..rr..",
        "kkkkkk"
      ]
    ),
    crown: cap(
      "Crown",
      [
        "..oo.oo.oo..",
        //
        "..oooooooo.."
      ],
      [
        "o.oo.o",
        //
        "oooooo"
      ]
    )
  };

  // vendor/busy-clawd/hooks/costumes.ts
  var INKS3 = {
    r: RED2,
    R: "#9c2430",
    a: "#f58a2c",
    A: "#d96a1c",
    o: GOLD2,
    O: "#d9982b",
    Y: "#f9d74c",
    h: "#efd291",
    t: "#cfa468",
    T: "#8f5d3b",
    d: "#6b4430",
    g: GREEN2,
    G: "#62b96c",
    m: MINT2,
    q: "#2f9c9c",
    b: BLUE2,
    u: "#3f70b8",
    n: "#3f4c6b",
    N: "#56658a",
    v: "#8763c4",
    V: "#6a48a3",
    c: "#ee8fb4",
    C: "#c9527f",
    k: "#4d5162",
    K: "#6d7286",
    i: INK2,
    w: PAPER2,
    W: PAPER2,
    p: PALE3,
    l: LINE3,
    y: GRAY2,
    L: "#c3dc35",
    e: "#e8505a",
    f: "#45b4e0",
    x: CLAY2
  };
  var ink2 = (letter4) => INKS3[letter4] ?? INK2;
  var inkOf = (letter4, colors = {}) => Object.hasOwn(colors, letter4) ? colors[letter4] : Object.hasOwn(INKS3, letter4) ? INKS3[letter4] : void 0;
  var picture3 = (...rows2) => pictureIn(rows2, ink2);
  var piecesIn = (rows2) => {
    const pieces = [];
    rows2.forEach((row2, y) => {
      for (const run2 of row2.matchAll(/([^.])\1*/g)) {
        const [{ length: w }, letter4 = "i"] = run2;
        const above = pieces.find((one) => one.x === run2.index && one.w === w && one.letter === letter4 && one.y + one.h === y);
        if (above === void 0) pieces.push({ x: run2.index, y, w, h: 1, letter: letter4 });
        else above.h += 1;
      }
    });
    return pieces;
  };
  var pictureIn = (rows2, ink4) => {
    const pieces = piecesIn(rows2);
    return (left, top) => {
      const x = Math.round(left);
      const y = Math.round(top);
      pieces.forEach((one) => one.letter === "w" && ink4("w") === PAPER2 && edge2(x + one.x, y + one.y, one.w, one.h));
      pieces.forEach((one) => put2(x + one.x, y + one.y, one.w, one.h, ink4(one.letter)));
    };
  };
  var small2 = (rows2, color = ink2) => {
    const draw3 = pictureIn(rows2, color);
    return (x, y) => draw3(x + Math.floor((10 - (rows2[0]?.length ?? 0)) / 2), y + Math.floor((7 - rows2.length) / 2));
  };
  var isRows2 = (back) => Array.isArray(back);
  var hat3 = (name, left, low, rows2, icon, { back, ...fit } = {}) => {
    const front = picture3(...rows2);
    const behind3 = back === void 0 ? front : picture3(...isRows2(back) ? back : rows2.map((row2) => [...row2].map((letter4) => back[letter4] ?? letter4).join("")));
    return {
      name,
      icon: small2(icon),
      ...fit,
      draw: (x, y, away) => within2(
        x - 20,
        -100,
        x + 44,
        y + 1 + Math.round((low - 1) * Math.max(0, 1 - away * 3)),
        () => (isBack2() ? behind3 : front)(x + left, y + low - rows2.length + Math.round(rows2.length * away))
      )
    };
  };
  var nightcapOn2 = (x, y) => {
    if (paint2.isCoarse) {
      r2(x + 2, y - 10, 12, 2, BLUE2);
      r2(x, y - 8, 18, 2, BLUE2);
      r2(x - 2, y - 6, 24, 4, BLUE2);
      r2(x - 4, y - 6, 4, 8, BLUE2);
      r2(x - 6, y + 2, 4, 4, PAPER2);
      return r2(x - 2, y - 2, 28, 6, PAPER2);
    }
    r2(x, y - 5, 22, 3, BLUE2);
    r2(x - 1, y - 8, 19, 3, BLUE2);
    r2(x + 1, y - 10, 12, 2, BLUE2);
    r2(x - 4, y - 6, 4, 7, BLUE2);
    edge2(x - 6, Math.round(y) + 1, 5, 5);
    r2(x - 6, y + 1, 5, 5, PAPER2);
    r2(x - 1, y - 2, 26, 3, PAPER2);
  };
  var NUMBERS2 = [
    ".ooo. ..oo. oooo. oooo. oo.oo ooooo .ooo. ooooo .ooo. .ooo.",
    "oo.oo .ooo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "oo.oo ..oo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "OO.OO ..OO. .OOO. .OOO. OOOOO OOOO. OOOO. ..OO. .OOO. .OOOO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO ..OO. OO.OO ...OO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO .OO.. OO.OO ...OO",
    ".OOO. .OOOO OOOOO OOOO. ...OO OOOO. .OOO. .OO.. .OOO. .OOO."
  ];
  var SMALL_NUMBERS2 = [
    ".OO. .OO. OOO. OOO. O..O OOOO .OO. OOOO .OO. .OO.",
    "O..O ..O. ...O ...O O..O O... O... ...O O..O O..O",
    "O..O ..O. .OO. .OO. OOOO OOO. OOO. ..O. .OO. .OOO",
    "O..O ..O. O... ...O ...O ...O O..O .O.. O..O ...O",
    ".OO. .OOO OOOO OOO. ...O OOO. .OO. .O.. .OO. .OO."
  ];
  var spell2 = (numbers2, text) => {
    const wide = (numbers2[0] ?? "").indexOf(" ");
    return numbers2.map((row2) => [...text].map((number) => row2.slice(Number(number) * (wide + 1)).slice(0, wide)).join("."));
  };
  var yearFor2 = (now) => now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
  var yearBand2 = (year) => [...[...spell2(NUMBERS2, String(year)), "..k.....k.....k.....k..", "..k.....k.....k.....k.."].map((row2) => `${row2}.`), "k".repeat(24)];
  var smallYearBand2 = (year) => [...spell2(SMALL_NUMBERS2, String(year).slice(-2)).map((row2) => `..${row2}...`), ".kkkkkkkkkkkk."];
  var YEAR2 = yearFor2(/* @__PURE__ */ new Date());
  var HATS3 = {
    chef: hat3(
      "Chef\u2019s hat",
      4,
      1,
      [
        "....wwwwwwww....",
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        "..wwwwwwwwwwww..",
        "...wwlwwwwlww...",
        "...wwlwwwwlww...",
        "...pppppppppp...",
        "...pppppppppp..."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "..yyyyyy.."]
    ),
    hard: hat3(
      "Hard hat",
      2,
      1,
      [
        ".......YYYYYY.......",
        "....YYYOYYYYOYYY....",
        "...YYYYOYYYYOYYYY...",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "OOOOOOOOOOOOOOOOOOOO",
        "OOOOOOOOOOOOOOOOOOOO"
      ],
      ["...YYYY...", ".YYOYYOYY.", ".YYOYYOYY.", "YYYOYYOYYY", "OOOOOOOOOO"]
    ),
    cowboy: hat3(
      "Cowboy hat",
      1,
      1,
      [
        "......TTT....TTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "TT....hhhhhhhhhh....TT",
        "TTT...TTTTTTTTTT...TTT",
        ".TTTTTTTTTTTTTTTTTTTT.",
        "...TTTTTTTTTTTTTTTT..."
      ],
      ["...TTTT...", "...TTTT...", "...hhhh...", "T..TTTT..T", "TTTTTTTTTT", ".TTTTTTTT."]
    ),
    wizard: hat3(
      "Wizard\u2019s hat",
      2,
      1,
      [
        "............vvvv....",
        "..........vvvv......",
        ".........vvvvv......",
        "........vvvvvvv.....",
        "........vvvvovv.....",
        ".......vvvvooovv....",
        ".......vvvvvovvv....",
        "......vvvvvvvvvvv...",
        "......ooooooooooo...",
        "vvvvvvvvvvvvvvvvvvvv",
        ".vvvvvvvvvvvvvvvvvv."
      ],
      ["......vv..", "....vvv...", "....vvvv..", "...vvovv..", "...vvvvvv.", "...oooooo.", "vvvvvvvvvv"]
    ),
    space: hat3(
      "Space helmet",
      -3,
      10,
      [
        ".......wwwwwwwwwwwwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "..wwwwwwwwwwwwwwwwwwwwwwwwww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww..",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww.."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwyyyyyyww", "wyxxxxxxyw", "wyxxxxxxyw", "wwyyyyyyww"],
      {
        view: [2, 22, 9, 1],
        isSealed: true,
        back: [
          ".......wwwwwwwwwwwwwwww.......",
          ".....wwwwwwwwwwwwwwwwwwww.....",
          "....wwwwwwwwwwwwwwwwwwwwww....",
          "...wwwwwwwwwwwwwwwwwwwwwwww...",
          ...Array(4).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww.."),
          ...Array(4).fill("rrwwwwwwwwwwwwwwwwwwwwwwwwwwrr"),
          ...Array(3).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww..")
        ]
      }
    ),
    crown: hat3(
      "Crown",
      5,
      1,
      ["oo....oo....oo", "oo...oooo...oo", "ooo.oooooo.ooo", "oooooooooooooo", "oorroobboorroo", "oorroobboorroo", "OOOOOOOOOOOOOO"],
      ["o...oo...o", "oo.oooo.oo", "oooooooooo", "orrobborro", "oooooooooo", "OOOOOOOOOO"]
    ),
    graduate: hat3(
      "Graduation cap",
      1,
      1,
      [
        ".........KKKK.........",
        ".....KKKKKKKKKKKK.....",
        ".KKKKKKKKKooooooooooK.",
        ".....KKKKKKKKKKKK..o..",
        "......kkkkkkkkkk...o..",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo."
      ],
      ["....KK....", ".KKKKKKKK.", "KKKKooooKo", ".KKKKKKKKo", "..kkkkkk.o", "..kkkkkk.o"]
    ),
    headband: hat3(
      "Headband",
      0,
      7,
      [
        "..............................",
        "rrrrrrrrrrrrrrrrrrrrrrrr......",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRR...",
        "........................RRRRR.",
        ".........................rrrRR",
        "..........................rrr.",
        "...........................rr."
      ],
      ["rrrrrrr...", "rrrrrrrRR.", ".......RRR", "........rr", ".........r"],
      { view: [0, 24, Infinity, 3] }
    ),
    antennae: hat3(
      "Antennae",
      4,
      1,
      [
        "ooo..........ooo",
        "ooo..........ooo",
        "ooo..........ooo",
        "..k..........k..",
        "..kk........kk..",
        "...k........k...",
        "...kk......kk...",
        ".kkkkkkkkkkkkkk."
      ],
      ["oo......oo", "oo......oo", ".k......k.", ".kk....kk.", "..k....k..", "..kkkkkk.."]
    ),
    bow: hat3(
      "Big bow",
      4,
      1,
      [
        "rrr..........rrr",
        "rrrrr......rrrrr",
        "rrrrrrRRRRrrrrrr",
        "rRRrrrRRRRrrrRRr",
        "rrrrrrRRRRrrrrrr",
        "rrrrr......rrrrr",
        "rrr..rr..rr..rrr",
        "....rrr..rrr...."
      ],
      ["rr......rr", "rrrr..rrrr", "rrrrRRrrrr", "rrrrRRrrrr", "rrrr..rrrr", "rr.r..r.rr"]
    ),
    top: hat3(
      "Top hat",
      4,
      1,
      [
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...rrrrrrrrrr...",
        "...rrrrrrrrrr...",
        "kkkkkkkkkkkkkkkk",
        "kkkkkkkkkkkkkkkk"
      ],
      ["..kkkkkk..", "..kkkkkk..", "..kkkkkk..", "..rrrrrr..", "..kkkkkk..", "kkkkkkkkkk"]
    ),
    bowler: hat3(
      "Bowler hat",
      3,
      1,
      [
        "......dddddd......",
        "....dddddddddd....",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...TTTTTTTTTTTT...",
        "dd.dddddddddddd.dd",
        ".dddddddddddddddd."
      ],
      ["...dddd...", "..dddddd..", ".dddddddd.", ".TTTTTTTT.", "dddddddddd"]
    ),
    straw: hat3(
      "Straw hat",
      -1,
      1,
      [
        "........hhhhhhhhhh........",
        ".......hhhhhhhhhhhh.......",
        ".......hhhhhhhhhhhh.......",
        ".......rrrrrrrrrrrr.......",
        ".......rrrrrrrrrrrr.......",
        "hhhhhhhhhhhhhhhhhhhhhhhhhh",
        ".tttttttttttttttttttttttt."
      ],
      ["...hhhh...", "..hhhhhh..", "..rrrrrr..", "hhhhhhhhhh", ".tttttttt."]
    ),
    frog: hat3(
      "Frog hood",
      -1,
      10,
      [
        "..GGGGGG..........GGGGGG..",
        ".GGwwwwGG........GGwwwwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGGGGGGGGGGGGGGGGGGGGGGG.",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        ...Array(9).fill("GG......................GG")
      ],
      ["GGGG..GGGG", "GWWG..GWWG", "GWiG..GiWG", "GGGGGGGGGG", "GGGGGGGGGG", "GG......GG"],
      {
        view: [1, 23, Infinity],
        back: ["..GGGGGG..........GGGGGG..", ...Array(3).fill(".GGGGGGGG........GGGGGGGG."), ".GGGGGGGGGGGGGGGGGGGGGGGG.", ...Array(11).fill("GGGGGGGGGGGGGGGGGGGGGGGGGG")]
      }
    ),
    duck: hat3(
      "Rubber duck",
      6,
      1,
      [
        "...YYYY.......",
        "..YYYYYY......",
        "..YiYYYY......",
        "aaYYYYYY......",
        "aaYYYYYY....Y.",
        "...YYYYYYYYYY.",
        "..YYYYYYYYYYY.",
        "..YYYOOOYYYYY.",
        "..YYYYYYYYYY..",
        "...YYYYYYYY..."
      ],
      ["..YYY.....", ".YiYY.....", "aaYYY...Y.", "..YYYYYYY.", ".YYYOOYYY.", ".YYYYYYYY.", "..YYYYYY.."]
    ),
    beret: hat3(
      "Beret",
      2,
      1,
      [
        "........RR..........",
        "....rrrrrrrrrr......",
        "..rrrrrrrrrrrrrr....",
        "rrrrrrrrrrrrrrrrrr..",
        "rrrrrrrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrrrrrr.",
        "....RRRRRRRRRRRRR..."
      ],
      ["....RR....", "..rrrrrr..", "rrrrrrrrr.", "rrrrrrrrrr", ".rrrrrrrrr", "..RRRRRR.."]
    ),
    pumpkin: hat3(
      "Pumpkin",
      3,
      1,
      [
        ".........gg.......",
        "........gg........",
        "....aaaaaaaaaa....",
        "..aaaaaaaaaaaaaa..",
        ".aaakkaaaaaakkaaa.",
        ".aakkkkaaaakkkkaa.",
        ".aaaaaaaaaaaaaaaa.",
        ".aakakkakkakkakaa.",
        "..aakkkkkkkkkkaa..",
        "...aaaaaaaaaaaa..."
      ],
      [".....gg...", "..aaaaaa..", ".akkaakka.", "aaaaaaaaaa", "aakkkkkkaa", ".aaaaaaaa."],
      { back: { k: "a" } }
    ),
    antlers: hat3(
      "Reindeer antlers",
      1,
      1,
      [
        ".TT...TT......TT...TT.",
        ".TT...TT......TT...TT.",
        ".TT..TTT......TTT..TT.",
        ".TTTTTT........TTTTTT.",
        "..TTTT..........TTTT..",
        "....TT..........TT....",
        "....TTT........TTT....",
        "...rrrrrrrrrrrrrrrr..."
      ],
      ["T..T..T..T", "TT.T..T.TT", ".TTT..TTT.", "..TT..TT..", "..T....T..", ".rrrrrrrr."]
    ),
    tree: hat3(
      "Christmas tree",
      6,
      1,
      [
        ".....oo.....",
        "....oooo....",
        ".....gg.....",
        "....gggg....",
        "...grrggg...",
        "...grrggg...",
        "....gggg....",
        "..gggggoog..",
        "..rrgggoogg.",
        ".grrggggggg.",
        "gggggggggggg"
      ],
      ["....oo....", "....gg....", "...grgg...", "....gg....", "..ggggog..", "...gggg...", ".grgggggg."]
    ),
    beanie: hat3(
      "Beanie",
      4,
      1,
      [
        ".......ww.......",
        "......wwww......",
        "......wwww......",
        "...mmmmmmmmmm...",
        "..mmmmmmmmmmmm..",
        ".mmmmmmmmmmmmmm.",
        ".mmmmmmmmmmmmmm.",
        "gggggggggggggggg",
        "gggggggggggggggg"
      ],
      ["....ww....", "....ww....", "..mmmmmm..", ".mmmmmmmm.", ".mmmmmmmm.", ".gggggggg."]
    ),
    cap: hat3(
      "Cap",
      2,
      1,
      [
        "........uu..........",
        ".....uuuuuuuu.......",
        "...uuuuuuuuuuuu.....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuuuuuu....",
        "..uuuuuurrrrrrrrrrr.",
        ".........rrrrrrrrrrr"
      ],
      ["...uuuu...", ".uuuuuu...", "uuuuuuuu..", "uuuuuuuu..", "uuuurrrrrr"],
      { back: { W: "u" } }
    ),
    flower: hat3(
      "Flower",
      13,
      1,
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG", ".GGG.GGG."],
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG"]
    ),
    sprout: hat3(
      "Sprout",
      6,
      1,
      [".GGG....GGG.", "GGGGG..GGGGG", ".GGGGggGGGG.", "...GGggGG...", ".....gg.....", ".....gg.....", ".....gg....."],
      [".GG....GG.", "GGGG..GGGG", ".GGGggGGG.", "....gg....", "....gg....", "....gg...."]
    ),
    bulb: hat3(
      "Bright idea",
      7,
      1,
      ["...YYYY...", ".YYYYYYYY.", ".YwYYYYYY.", "YYwYYYYYYY", "YYYOYYOYYY", ".YYYOOYYY.", "..YYOOYY..", "...yyyy...", "...llll...", "...yyyy..."],
      ["..YYYY..", ".YWYYYY.", ".YWYYYY.", ".YYOOYY.", "..YYYY..", "...yy...", "...kk..."]
    ),
    mushroom: hat3(
      "Mushroom",
      -2,
      1,
      [
        "........rrrrrrrrrrrr........",
        ".....rrrrrwwwwrrrrrrrrr.....",
        "...rrrrrrwwwwwwrrrrwwrrrr...",
        "..rrwwrrrwwwwwwrrrwwwwrrrr..",
        ".rrwwwwrrrwwwwrrrrwwwwrrrrr.",
        ".rrwwwwrrrrrrrrrrrrwwrrwwrr.",
        "rrrrwwrrrrrrrrrrrrrrrrrwwrrr",
        "rrrrrrrrrrrrrrrrrrrrrrrrrrrr",
        ".hhhhhhhhhhhhhhhhhhhhhhhhhh."
      ],
      ["...rrrr...", ".rrWWrrrr.", "rrrWWrrWWr", "rWWrrrrWWr", "rrrrrrrrrr", ".hhhhhhhh."]
    ),
    pirate: hat3(
      "Pirate hat",
      1,
      1,
      [
        ".......kkkkkkkk.......",
        "....kkkkkkkkkkkkkk....",
        "...kkkkkwwwwwwkkkkk...",
        "..kkkkkkwkwwkwkkkkkk..",
        ".kkkkkkkwwwwwwkkkkkkk.",
        "kkkkkkkkkwwwwkkkkkkkkk",
        "kkkkkkkkkkkkkkkkkkkkkk",
        "oooooooooooooooooooooo"
      ],
      ["...kkkk...", ".kkWWWWkk.", "kkkWiiWkkk", "kkkkWWkkkk", "kkkkkkkkkk", "oooooooooo"],
      { back: { w: "k" } }
    ),
    viking: hat3(
      "Viking helmet",
      -1,
      1,
      [
        "ww......................ww",
        "ww........yyooyy........ww",
        "www.....yyyyooyyyy.....www",
        "wwww...yyyyyooyyyyy...wwww",
        ".wwwwwyyyyyyooyyyyyywwwww.",
        "..wwwwyyyyyyooyyyyyywwww..",
        "......yyyyyyooyyyyyy......",
        ".....oooooooooooooooo.....",
        ".....oooooooooooooooo....."
      ],
      ["w........w", "w..yooy..w", "wwyyooyyww", ".wyyooyyw.", "..yyooyy..", ".oooooooo."]
    ),
    party: hat3(
      "Party hat",
      7,
      1,
      ["....bb....", "....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..cccccc..", ".oooooooo.", ".cccccccc.", "cccccccccc"],
      ["....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..oooooo..", ".cccccccc."]
    ),
    propeller: hat3(
      "Propeller cap",
      4,
      1,
      [
        "rrrrrrr..rrrrrrr",
        "rrrrrrrkkrrrrrrr",
        ".......kk.......",
        "....bbooooGG....",
        "...bbbooooGGG...",
        "..bbbbooooGGGG..",
        "..bbbbooooGGGG..",
        ".rrrrrrrrrrrrrr."
      ],
      ["rrrr..rrrr", "....kk....", "...booG...", "..bbooGG..", ".bbbooGGG.", ".rrrrrrrr."]
    ),
    headphones: hat3(
      "Headphones",
      -3,
      8,
      [
        "......kkkkkkkkkkkkkkkkkk......",
        "....kkkkkkkkkkkkkkkkkkkkkk....",
        "...kkk..................kkk...",
        "..kk......................kk..",
        "..kk......................kk..",
        "..kk......................kk..",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr"
      ],
      ["..kkkkkk..", ".kk....kk.", ".k......k.", "rr......rr", "rr......rr", "rr......rr"],
      { view: [1, 23, Infinity] }
    ),
    halo: hat3(
      "Halo",
      4,
      -2,
      ["...oooooooooo...", ".ooo........ooo.", ".ooo........ooo.", "...oooooooooo..."],
      [".oooooooo.", "oo......oo", "oo......oo", ".oooooooo."]
    ),
    bunny: hat3(
      "Bunny ears",
      3,
      1,
      [
        "..www.............",
        ".wwwww............",
        ".wcccw....wwwwww..",
        ".wcccw...wwwwwwww.",
        ".wcccw...wcccwwww.",
        ".wcccw...wcccw.ww.",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wwwww...wwwww...."
      ],
      [".www..www.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".www..www."],
      { back: { c: "w" } }
    ),
    cat: hat3(
      "Cat ears",
      1,
      1,
      [
        "...k..............k...",
        "..kkk............kkk..",
        "..kck............kck..",
        ".kkckk..........kkckk.",
        ".kccck..........kccck.",
        "kkccckk........kkccckk",
        "kkkkkkkkkkkkkkkkkkkkkk"
      ],
      [".k......k.", "kkk....kkk", "kck....kck", "kck....kck", "kkkkkkkkkk"],
      { back: { c: "k" } }
    ),
    egg: hat3(
      "Fried egg",
      1,
      3,
      [
        ".......oooooo.........",
        "......oowooooo........",
        "....wwoooooooowww.....",
        "..wwwwwwwwwwwwwwwwww..",
        "wwwwwwwwwwwwwwwwwwwwww",
        ".wwwwwwwwwwwwwwwwwwww.",
        ".www..wwww.....www....",
        ".......ww............."
      ],
      ["....oo....", "...oooo...", ".wwoooowww", "wwwwwwwwww", ".wwwwwwww.", "..ww..ww.."],
      { view: [0, 24, Infinity, 3] }
    ),
    books: hat3(
      "Stack of books",
      3,
      1,
      [
        "....rrrrrrrrrrrr..",
        "....rwwwwwwwwwww..",
        "....rrrrrrrrrrrr..",
        ".uuuuuuuuuuuuuu...",
        ".wwwwwwwwwwwwwu...",
        ".uuuuuuuuuuuuuu...",
        "gggggggggggggggggg",
        "gwwwwwwwwwwwwwwwww",
        "gggggggggggggggggg"
      ],
      ["..rrrrrrr.", "..rwwwwww.", ".uuuuuuuu.", ".wwwwwwwu.", "gggggggggg", "gwwwwwwwww", "gggggggggg"]
    ),
    cone: hat3(
      "Traffic cone",
      4,
      1,
      [
        ".......aa.......",
        "......aaaa......",
        "......aaaa......",
        "......wwww......",
        ".....wwwwww.....",
        ".....aaaaaa.....",
        "....aaaaaaaa....",
        "....wwwwwwww....",
        "...aaaaaaaaaa...",
        "..aaaaaaaaaaaa..",
        "AAAAAAAAAAAAAAAA"
      ],
      ["....aa....", "....ww....", "...wwww...", "...aaaa...", "..wwwwww..", "..aaaaaa..", ".AAAAAAAA."]
    ),
    umbrella: hat3(
      "Umbrella hat",
      -2,
      1,
      [
        "..........rwwrrwwr..........",
        ".......rrrwwwrrwwwrrr.......",
        ".....rrrrwwwwrrwwwwrrrr.....",
        "...rrrrrwwwwrrrrwwwwrrrrr...",
        "..rrrrrrwwwwrrrrwwwwrrrrrr..",
        "..rr..rr.ww.rrrr.ww.rr..rr..",
        ".............KK.............",
        ".............KK.............",
        "..........KKKKKKKK.........."
      ],
      ["...rwwr...", ".rrwwwwrr.", "rrwwrrwwrr", "rrwwrrwwrr", "....KK....", "....KK...."]
    ),
    sailor: hat3(
      "Sailor\u2019s cap",
      4,
      1,
      [
        ".......rr.......",
        "......rrrr......",
        ".wwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwww",
        ".nnnnnnnnnnnnnn.",
        ".nnnnnnnnnnnnnn."
      ],
      ["....rr....", "....rr....", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".nnnnnnnn."]
    ),
    headscarf: hat3(
      "Headscarf",
      0,
      2,
      [
        "....rrrrrrrrrrrrrrrr.........",
        "..rrrrrrrrrrrrrrrrrrrr.......",
        ".rrrwwrrrrwwrrrrwwrrrrr..RRR.",
        ".rrrwwrrrrwwrrrrwwrrrrr.RRRR.",
        "rrrrrrrrrrrrrrrrrrrrrrrrRR...",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRRR.",
        ".........................RRRR"
      ],
      ["..rrrrr...", ".rrrrrrr..", "rrWrrWrrRR", "rrrrrrrrR.", "rrrrrrrrRR"]
    ),
    nurse: hat3(
      "Nurse\u2019s cap",
      4,
      1,
      [
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwrrwwrrwwww.",
        ".wwwwrrrrrrwwww.",
        ".wwwwwrrrrwwwww.",
        ".wwwwwwrrwwwwww.",
        "..wwwwwwwwwwww.."
      ],
      [".wwwwwwww.", "wwwrwwrwww", "wwwrrrrwww", "wwwwrrwwww", ".wwwwwwww."],
      { back: { r: "w" } }
    ),
    mirror: hat3(
      "Doctor\u2019s mirror",
      0,
      4,
      [
        "........pppppppp........",
        ".......pppppppppp.......",
        ".......pppyyyyppp.......",
        ".......pppyWWyppp.......",
        "kkkkkkkpppyWWypppkkkkkkk",
        "kkkkkkkpppyyyypppkkkkkkk",
        ".......pppppppppp......."
      ],
      ["...wwww...", "..wwwwww..", "..wwyyww..", "kkwwyywwkk", "..wwwwww..", "...wwww..."],
      { view: [0, 24, Infinity, 4], back: [...Array(4).fill(".".repeat(24)), ...Array(2).fill("k".repeat(24)), ".".repeat(24)] }
    ),
    jester: hat3(
      "Jester\u2019s hat",
      -3,
      3,
      [
        "......vvvvvv....LLLLLL......",
        "....vvvvvvvvv..LLLLLLLLL....",
        "..vvvvvvvvvvv..LLLLLLLLLLL..",
        ".vvvv..vvvvvvvLLLLLLL..LLLL.",
        ".vvv...vvvvvvvLLLLLLL...LLL.",
        ".vvv...oooooooooooooo...LLL.",
        "oooo....................oooo",
        "oooo....................oooo"
      ].map((row2) => `.${row2}.`),
      ["..vvvLLL..", ".vvvvLLLL.", "vv.vvLL.LL", "v..vvLL..L", "o..oooo..o"],
      { view: [2, 22, Infinity] }
    ),
    elf: hat3(
      "Elf\u2019s hat",
      4,
      1,
      [
        "...........oo...",
        "........GG.oo...",
        "......GGGGGG....",
        ".....GGGGGGG....",
        "....GGGGGGGG....",
        "...GGGGGGGGGG...",
        "..GGGGGGGGGGGG..",
        ".rrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrr."
      ],
      ["......oo", "...GG.oo", "..GGGG..", "..GGGGG.", ".GGGGGG.", "rrrrrrrr"]
    ),
    sheep: hat3(
      "Sheep\u2019s wool",
      -3,
      4,
      [
        ".......wwwwww....wwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "kkkkwwwwwwwwwwwwwwwwwwwwwwkkkk",
        "kkkk.wwww..wwwwwwww..wwww.kkkk",
        ".kk........................kk."
      ],
      ["..ww..ww..", ".wwwwwwww.", ".wwwwwwww.", "kwwwwwwwwk", "k.xixxix.k", "..xixxix.."],
      { view: [0, 24, Infinity, 4] }
    ),
    cow: hat3(
      "Cow\u2019s horns",
      -3,
      5,
      [
        "....hh..................hh....",
        "....hhh................hhh....",
        ".....hhh..............hhh.....",
        "......hhhhkkkkkkkkkkhhhh......",
        ".......kkkkkkkkkkkkkkkk.......",
        "kkkk....kkkkkkkkkkkkkk....kkkk",
        "kkkkk....................kkkkk",
        ".kkk......................kkk."
      ],
      ["h........h", "hh......hh", ".hhkkkkhh.", "k..kkkk..k", "kk.xxxx.kk"],
      { view: [2, 22, Infinity, 3] }
    ),
    pig: hat3(
      "Pig\u2019s ears",
      0,
      2,
      [
        ".cccc..............cccc.",
        "cccccc............cccccc",
        "cCCCccc..........cccCCCc",
        "ccCCcccc........ccccCCcc",
        ".cCCccccccccccccccccCCc.",
        ".ccccc............ccccc."
      ],
      ["cc......cc", "ccc....ccc", "cCcccccCcc", ".cxxxxxxc."],
      { back: { C: "c" } }
    ),
    hen: hat3(
      "Hen\u2019s comb",
      6,
      1,
      [
        ".....rr.....",
        ".rr.rrrr.rr.",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        ".rrrrrrrrrr."
      ],
      ["...rr...", "r.rrrr.r", "rrrrrrrr", "rrrrrrrr", ".rrrrrr."]
    ),
    shell: hat3(
      "Eggshell",
      2,
      3,
      [
        "......wwwwwwww......",
        "....wwwwwwwwwwww....",
        "..wwwwwwwwwwwwwwww..",
        ".wwwwwwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "www..wwww..wwww..www",
        ".w....ww....ww....w."
      ],
      ["...wwww...", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", "w.ww..ww.w"],
      { view: [0, 24, Infinity, 4] }
    ),
    ball: hat3(
      "Football",
      6,
      1,
      [
        "...wwwwww...",
        "..wwwkkwww..",
        ".wwwkkkkwww.",
        "wwwwkkkkwwww",
        "wkwwwkkwwwkw",
        "wkkwwwwwwkkw",
        "wkkwwwwwwkkw",
        ".wwwwkkwwww.",
        "..wwkkkkww..",
        "...wkkkkw..."
      ],
      ["..wwww..", ".wwkkww.", "wwwkkwww", "kwwwwwwk", ".wwkkww.", "..wkkw.."]
    ),
    clapper: hat3(
      "Clapperboard",
      3,
      1,
      [
        "............WWkkWW",
        ".......kkWWkkWWk..",
        "..kWWkkWWkkWWk....",
        ".kkWWkkWWk........",
        ".WWkkWWkkWWkkWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWWWkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWkkkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk."
      ],
      ["......kWWk", "..kWWkkWW.", "kWWkkW....", "kkWWkkWWkk", "kkkkkkkkkk", "kWWWWkWWWk", "kkkkkkkkkk"]
    ),
    year: hat3("New Year headband", 0, 1, yearBand2(YEAR2), smallYearBand2(YEAR2).map((row2) => row2.slice(2, 11)), { back: yearBand2(YEAR2).map((row2) => [...row2].reverse().join("")) }),
    clock: hat3(
      "Alarm clock",
      6,
      1,
      [
        ".rr......rr.",
        "rr.oooooo.rr",
        "..oWWWkWWo..",
        ".oWWkWkWWWo.",
        ".oWWWkkWWWo.",
        ".oWWWWkWWWo.",
        ".oWWWWWWWWo.",
        "..oWWWWWWo..",
        "...oooooo...",
        "..o......o.."
      ],
      ["rr......rr", "r.oooooo.r", ".oWkWkWWo.", ".oWWkkWWo.", ".oWWWWWWo.", "..oooooo..", ".o......o."],
      { back: { W: "o", k: "o" } }
    ),
    nightcap: { name: "Nightcap", icon: small2(["..bbbbb...", ".bbbbbbbb.", "bbbbbbbbb.", "bWWWWWWWWW", "WW........", "WW........"]), draw: nightcapOn2 },
    curlers: hat3(
      "Hair curlers",
      1,
      1,
      [
        ".......cccccccc.......",
        ".......CcCcCcCc.......",
        ".......cccccccc.......",
        ".cccccc.cccccc.cccccc.",
        "cCcCcCc.CcCcCc.CcCcCcc",
        "cCcCcCc.CcCcCc.CcCcCcc",
        ".cccccc.cccccc.cccccc."
      ],
      ["..cccccc..", "..CcCcCc..", "..cccccc..", "cccc..cccc", "CcCc..CcCc", "cccc..cccc"]
    ),
    sleepMask: hat3(
      "Sleep mask",
      0,
      3,
      [
        "...vvvvvvv....vvvvvvv...",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "VVvvWvvvWvvvvvvWvvvWvvVV",
        "VVvvvWWWvvvvvvvvWWWvvvVV",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "...vvvvvvv....vvvvvvv..."
      ],
      [".vvv..vvv.", "vvvvvvvvvv", "vWvWvvWvWv", "vvWvvvvWvv", ".vvv..vvv."],
      { view: [0, 24, Infinity, 4] }
    ),
    helmet: hat3(
      "Builder\u2019s helmet",
      -1,
      1,
      [
        "...........YYYY...........",
        ".......YYYOYYYYOYYY.......",
        ".....YYYYYOYYYYOYYYYY.....",
        "....YYYYYYOYYYYOYYYYYY....",
        "....YYYYYYOYYYYOYYYYYY....",
        "....YYYYYYOYYYYOYYYYYY....",
        "....YYYYYYYYYYYYYYYYYY....",
        "..YYYYYYYYYYYYYYYYYYYYYY..",
        "..OOOOOOOOOOOOOOOOOOOOOO.."
      ],
      ["....YY....", "..YOYYOY..", ".YYOYYOYY.", ".YYOYYOYY.", "YYYYYYYYYY", "OOOOOOOOOO"]
    ),
    foreman: hat3(
      "Foreman\u2019s helmet",
      -1,
      1,
      [
        "...........wwww...........",
        ".......wwwlwwwwlwww.......",
        ".....wwwwwlwwwwlwwwww.....",
        "....wwwwwwlwwwwlwwwwww....",
        "....wwwwwwlwwwwlwwwwww....",
        "....wwwwwwlwwwwlwwwwww....",
        "....wwwwwwwwwwwwwwwwww....",
        "..wwwwwwwwwwwwwwwwwwwwww..",
        "..yyyyyyyyyyyyyyyyyyyyyy.."
      ],
      ["....ww....", "..wlwwlw..", ".wwlwwlww.", ".wwlwwlww.", "wwwwwwwwww", "yyyyyyyyyy"]
    ),
    welder: hat3(
      "Welding mask",
      0,
      12,
      [
        ".........YYYYYY.........",
        ".....YYYYYYYYYYYYYY.....",
        "...YYYYYYYYYYYYYYYYYY...",
        "...YYYYYYYYYYYYYYYYYY...",
        "..YYYYYYYYYYYYYYYYYYYY..",
        ".OOOOOOOOOOOOOOOOOOOOOO.",
        ...Array(2).fill("kkkkkkkkkkkkkkkkkkkkkkkk"),
        ...Array(7).fill("kkGGGGGGGGGGGGGGGGGGGGkk"),
        "kkkkkkkkkkkkkkkkkkkkkkkk",
        ".kkkkkkkkkkkkkkkkkkkkkk.",
        "...kkkkkkkkkkkkkkkkkk..."
      ],
      ["..YYYYYY..", ".YYYYYYYY.", "OOOOOOOOOO", "kkkkkkkkkk", "kGGGGGGGGk", "kGGGGGGGGk", ".kkkkkkkk."],
      {
        view: [2, 22, 9, 2],
        isSealed: true,
        // Only the strap goes round the back of his head.
        back: [
          ".........YYYYYY.........",
          ".....YYYYYYYYYYYYYY.....",
          "...YYYYYYYYYYYYYYYYYY...",
          "...YYYYYYYYYYYYYYYYYY...",
          "..YYYYYYYYYYYYYYYYYYYY..",
          ".OOOOOOOOOOOOOOOOOOOOOO.",
          ...Array(4).fill(".".repeat(24)),
          ...Array(2).fill("k".repeat(24)),
          ...Array(6).fill(".".repeat(24))
        ]
      }
    )
  };
  var COLLAR4 = 10;
  var clothes3 = (name, icon, letter4, front, arm) => ({
    name,
    icon: small2(icon),
    ...arm && { arm },
    body: (x, y, h) => within2(x, y + COLLAR4, x + 24, y + h, () => {
      if (letter4 === "w") r2(x, y + COLLAR4, 24, 20, LINE3);
      if (letter4 === "w") put2(x + thin2(), y + COLLAR4, 24 - 2 * thin2(), h - COLLAR4 - thin2(), PAPER2);
      else if (letter4 !== "") r2(x, y + COLLAR4, 24, 20, ink2(letter4));
      front(x + paint2.turned, y + COLLAR4, y + h);
    })
  });
  var allRound2 = (at5, spots, draw3) => [-24, 0, 24].forEach((by) => spots.forEach(([x, down], i) => draw3(at5 + by + x, down, i)));
  var sleeve3 = (letter4, cuff = letter4, color = ink2(letter4)) => (x, y, isRight) => {
    const from = isRight ? x : x + 2;
    if (letter4 === "w") r2(from, y, 3, 4, LINE3);
    put2(from, letter4 === "w" ? y + thin2() : y, 3, letter4 === "w" ? 4 - 2 * thin2() : 4, color);
    if (cuff !== letter4) r2(x + 2, y, 1, 4, ink2(cuff));
  };
  var vee2 = (at5, top, wide, rows2, letter4, lapel = "") => times2(rows2, (i) => {
    const [x, w] = [at5 + 12 - wide / 2 + i, wide - i * 2];
    if (lapel !== "") r2(x - 2, top + i, w + 4, 1, ink2(lapel));
    if (w > 0) r2(x, top + i, w, 1, ink2(letter4));
  });
  var flare2 = (x, y, h, color, trim = color) => within2(
    x - 3,
    y + COLLAR4 + 2,
    x + 27,
    y + h + 2,
    () => times2(3, (i) => {
      ;
      [x - 1 - i, x + 22 + i].forEach((left) => {
        r2(left, y + 12 + i * 2, 3, 20, color);
        r2(left, y + h + 1, 3, 1, trim);
      });
    })
  );
  var BOW2 = picture3("rrr..rrr", "rrrRRrrr", "rrr..rrr");
  var STRINGS2 = picture3("WW.WW", ".WWW.", "WW.WW");
  var TEN2 = picture3("W.WWW", "W.W.W", "W.W.W", "W.WWW");
  var STAR2 = picture3("..o..", "ooooo", ".ooo.", ".o.o.");
  var MOON2 = picture3(".YY", "YY.", "YY.", ".YY");
  var EARS2 = picture3(".TTTT..............TTTT.", "TThhTT............TThhTT", "TThhTT............TThhTT", "TTTTTT............TTTTTT");
  var SPIKES2 = picture3("..o......oo......o..", ".ooo....oooo....ooo.", "ooooo..oooooo..ooooo");
  var checked = (...rows2) => picture3(...rows2, ...Array(12).fill("u".repeat(24)));
  var CHECKED = checked("aarruuu..........uuurraa", "aarruuurra....arruuurraa", "rraauouuuuuuuuuuuuouaarr", "rraauuuubbbbbbbbuuuuaarr", "uuuuuuuubbbbbbbbuuuuuuuu");
  var CHECKED_BACK = checked("aarruuurraarraarruuurraa", "aarruuurraarraarruuurraa", "rraauuuuuuuuuuuuuuuuaarr", "rraauuuuuuuuuuuuuuuuaarr");
  var APRON_STRINGS = picture3("........dd....dd........", "dddddddddddddddddddddddd", "........ddd..ddd........");
  var around2 = (x, y, h, out, draw3) => within2(x - out, y + COLLAR4, x + 24 + out, y + h + 1, () => draw3(y + h));
  var GHOST2 = picture3(".......wwwwwwwwwwwwww.......", "....wwwwwwwwwwwwwwwwwwww....", "..wwwwwwwwwwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwwwwwwwwwww.", ...Array(6).fill(".wwwwwwwwwwwwwwwwwwwwwwwwww."));
  var HOOD2 = [3, 21, 9, 3];
  var hooded2 = (x, y, h, letter4, belly) => {
    r2(x + 3, y - 1, 18, 1, ink2(letter4));
    r2(x, y, 24, isBack2() ? h : 3, ink2(letter4));
    const aside = paint2.fit === void 0 ? 0 : 1;
    r2(x, y + 3, 3 + aside, h - 3, ink2(letter4));
    r2(x + 21 + aside, y + 3, 3 - aside, h - 3, ink2(letter4));
    r2(x, y + COLLAR4 - 1, 24, h - COLLAR4 + 1, ink2(letter4));
    within2(x, y, x + 24, y + h, () => {
      r2(x + 6 + paint2.turned, y + COLLAR4 + 1, 12, 20, ink2(belly));
      r2(x + 4 + paint2.turned, y + COLLAR4 + 2, 16, 20, ink2(belly));
    });
  };
  var SUITS = {
    business: { name: "Business suit", jacket: "#434755", lapel: "#646a7c", tie: RED2 },
    navySuit: { name: "Navy suit", jacket: "#36476f", lapel: "#546894", tie: "#d9a943" },
    greySuit: { name: "Grey suit", jacket: "#6c717d", lapel: "#9196a1", tie: "#2f5597" },
    brownSuit: { name: "Brown suit", jacket: "#6a4b38", lapel: "#8d6950", tie: "#2f8560" },
    greenSuit: { name: "Green suit", jacket: "#33594a", lapel: "#537d6b", tie: "#9c2430" },
    burgundySuit: { name: "Burgundy suit", jacket: "#653442", lapel: "#87515f", tie: "#8fa3c4" }
  };
  var inksOf = ({ jacket, lapel, tie }, isTied = false) => {
    const inks3 = { j: jacket, l: lapel, t: isTied ? PAPER2 : tie, W: PAPER2 };
    return (letter4) => inks3[letter4] ?? jacket;
  };
  var SUIT2 = [
    "jjjjjllWWWttttWWWlljjjjj",
    "jjjjlllWWWWttWWWWllljjjj",
    "jjjjllllWWWttWWWlllljjjj",
    "jjjjjjlllWttttWllljjjjjj",
    "jjjjjjjllWttttWlljjjjjjj",
    "jjjjjjjjllttttlljjjjjjjj",
    "jjjjjjjjjllttlljjjjjjjjj",
    "jjjjjjjjjjlllljjjjjjjjjj",
    "jjjjjjjjjjjlljjjjjjjjjjj"
  ];
  var suitOf = (suit3) => {
    const [tied, open] = [pictureIn(SUIT2, inksOf(suit3)), pictureIn(SUIT2, inksOf(suit3, true))];
    return {
      name: suit3.name,
      icon: small2(["jlWWttWWlj", "jllWttWllj", "jjlWttWljj", "jjllttlljj", "jjjlttljjj", "jjjjlljjjj", "jjjjjjjjjj"], inksOf(suit3)),
      arm: sleeve3("j", "p", suit3.jacket),
      body: (x, y, h) => within2(x, y + COLLAR4, x + 24, y + h, () => {
        r2(x, y + COLLAR4, 24, 20, suit3.jacket);
        const at5 = x + paint2.turned;
        if (paint2.turned !== 0)
          [at5 - 24, at5 + 24].forEach((behind3) => {
            r2(behind3 + 7, y + COLLAR4, 10, 1, suit3.lapel);
            put2(behind3 + 11.5, y + COLLAR4 + 3, 1, 20, suit3.lapel);
          });
        (dressed3.isTied === true ? open : tied)(at5, y + COLLAR4);
      })
    };
  };
  var CLOTHES2 = {
    ...Object.fromEntries(Object.entries(SUITS).map(([id, suit3]) => [id, suitOf(suit3)])),
    chef: clothes3(
      "Chef\u2019s jacket",
      ["wwwppppwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r2(at5 + 6, top, 12, 1, PALE3);
        times2(4, (i) => {
          r2(at5 + 8, top + 2 + i * 2, 1, 1, ink2("k"));
          r2(at5 + 15, top + 2 + i * 2, 1, 1, ink2("k"));
        });
        put2(at5 + 17.5, top + 1, 0.5, 16, LINE3);
      },
      sleeve3("w")
    ),
    hivis: clothes3("Hi-vis vest", ["LyLxxxxLyL", "LyLLkkLLyL", "yyyyyyyyyy", "yyyyyyyyyy", "LyLLkkLLyL", "LyLLkkLLyL"], "", (at5, top) => {
      r2(at5 - 24, top, 72, 20, ink2("L"));
      [4, 18].forEach((x) => r2(at5 + x, top, 2, 20, GRAY2));
      r2(at5 - 24, top + 3, 72, 2, GRAY2);
      r2(at5 + 8, top, 8, 1, CLAY2);
      r2(at5 + 11.5, top + 1, 1, 20, ink2("k"));
    }),
    sheriff: clothes3(
      "Sheriff",
      ["TTTxxxxTTT", "TTThhhhToT", "TTThhhhooo", "TTThhhhToT", "TTThhhhTTT", "TTThhhhTTT"],
      "T",
      (at5, top) => {
        r2(at5 + 8, top, 8, 20, ink2("h"));
        r2(at5 + 10, top, 4, 1, CLAY2);
        r2(at5 + 7, top, 1, 20, ink2("d"));
        r2(at5 + 16, top, 1, 20, ink2("d"));
        STAR2(at5 + 18, top + 1);
      },
      sleeve3("h")
    ),
    wizard: clothes3(
      "Wizard\u2019s robe",
      ["vvoxxxxovv", "vvvoxxovvv", "vYvvoovvvv", "vvvvoovvYv", "vvYvoovvvv", "vvvvoovvvv"],
      "v",
      (at5, top) => {
        vee2(at5, top, 8, 3, "x", "o");
        r2(at5 + 11, top + 4, 2, 14, GOLD2);
        allRound2(at5, [[3, 2], [19, 3], [6, 5]], (x, down) => r2(x, top + down, 1, 1, ink2("Y")));
      },
      sleeve3("v", "o")
    ),
    space: clothes3(
      "Space suit",
      ["yyyyyyyyyy", "wwwwwwwwww", "wyyyyyyyyw", "wyryoybbyw", "wyyyyyyyyw", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r2(at5 - 24, top, 72, 1, GRAY2);
        r2(at5 + 6, top + 2, 12, 4, GRAY2);
        r2(at5 + 7, top + 3, 2, 2, RED2);
        r2(at5 + 10, top + 3, 2, 2, GOLD2);
        r2(at5 + 13, top + 3, 4, 2, BLUE2);
      },
      sleeve3("w", "b")
    ),
    robe: {
      name: "Royal robe",
      icon: small2([".wkwwwwkw.", ".wwkwwkww.", ".rrroorrr.", "rrrroorrrr", "rrrroorrrr", "wwwwwwwwww"]),
      arm: sleeve3("r", "w"),
      body: (x, y, h) => {
        const at5 = x + paint2.turned;
        flare2(x, y, h, RED2, PAPER2);
        within2(x, y + COLLAR4, x + 24, y + h, () => {
          r2(x, y + 10, 24, 20, RED2);
          r2(at5 + 11, y + 12, 2, 20, GOLD2);
        });
        r2(x, y + 10, 24, 2, PAPER2);
        [2, 7, 16, 21].forEach((spot, i) => within2(x, y, x + 24, y + 30, () => r2(at5 + spot, y + 10 + i % 2, 1, 1, ink2("k"))));
      }
    },
    gown: clothes3(
      "Graduation gown",
      ["kkokxxkokk", "kkookkookk", "kkookkookk", "kkookkookk", "kkookkookk", "kkkkkkkkkk"],
      "k",
      (at5, top) => {
        vee2(at5, top, 6, 3, "x");
        times2(6, (i) => {
          r2(at5 + 5 + Math.min(i, 3), top + i, 3, 1, GOLD2);
          r2(at5 + 16 - Math.min(i, 3), top + i, 3, 1, GOLD2);
        });
        r2(at5 + 8, top + 6, 3, 10, GOLD2);
        r2(at5 + 13, top + 6, 3, 10, GOLD2);
      },
      sleeve3("k")
    ),
    karate: clothes3(
      "Karate suit",
      ["wwlxxxxlww", "wwwlxxlwww", "wwwwllwwww", "kkkkkkkkkk", "wwwkwwkwww", "wwwkwwkwww"],
      "w",
      (at5, top) => {
        vee2(at5, top, 6, 3, "x", "l");
        r2(at5 - 24, top + 3, 72, 2, ink2("k"));
        r2(at5 + 9, top + 5, 2, 3, ink2("k"));
        r2(at5 + 13, top + 5, 2, 3, ink2("k"));
      },
      sleeve3("w")
    ),
    bee: clothes3(
      "Bee",
      ["oooooooooo", "oooooooooo", "dddddddddd", "dddddddddd", "oooooooooo", "oooooooooo", "dddddddddd"],
      "o",
      (at5, top) => times2(4, (i) => r2(at5 - 24, top + 1 + i * 4, 72, 2, ink2("d")))
    ),
    gift: {
      name: "Present",
      icon: small2(["mmmmrrmmmm", "mmmmrrmmmm", "rrrrrrrrrr", "rrrrrrrrrr", "mmmmrrmmmm", "mmmmrrmmmm"]),
      body: (x, y, h) => around2(x, y, h, 1, (hem) => {
        r2(x - 1, y + 10, 26, hem - y - 9, MINT2);
        r2(x + 10, y + 10, 4, 20, RED2);
        r2(x - 1, y + 13, 26, 2, RED2);
      })
    },
    tuxedo: clothes3(
      "Tuxedo",
      ["kkrrWWrrkk", "kkrrRRrrkk", "kkrrWWrrkk", "kkKWWWWKkk", "kkKWiiWKkk", "kkKWWWWKkk"],
      "k",
      (at5, top) => {
        r2(at5 + 7, top, 10, 20, ink2("K"));
        r2(at5 + 8, top, 8, 20, PAPER2);
        if (dressed3.isTied !== true) BOW2(at5 + 8, top);
        [4, 6, 8].forEach((down) => r2(at5 + 11.5, top + down, 1, 1, INK2));
      },
      sleeve3("k", "w")
    ),
    waistcoat: clothes3(
      "Waistcoat and tie",
      ["TdWWggWWdT", "TTdWggWdTT", "TTTdggdTTT", "TTTTggTTTT", "TTTTooTTTT", "TTTTTTTTTT"],
      "T",
      (at5, top) => {
        vee2(at5, top, 8, 4, "W", "d");
        if (dressed3.isTied !== true) {
          r2(at5 + 11, top, 2, 5, GREEN2);
          r2(at5 + 10, top + 5, 4, 1, GREEN2);
        }
        ;
        [7, 9].forEach((down) => r2(at5 + 11, top + down, 2, 1, GOLD2));
        [3, 17].forEach((x) => r2(at5 + x, top + 4, 4, 1, ink2("d")));
      },
      sleeve3("w")
    ),
    hawaii: clothes3(
      "Holiday shirt",
      ["qWqxxxxqqq", "WWWqxxqqoq", "qWqqqqqooo", "qqqoqqqqoq", "qqoooqqWqq", "qqqoqqWWWq", "qqqqqqqWqq"],
      "q",
      (at5, top) => {
        vee2(at5, top, 8, 3, "x");
        allRound2(at5, [[2, 1], [19, 0], [15, 3], [6, 4], [21, 5], [12, 7]], (x, down, i) => {
          const color = i % 2 === 0 ? PAPER2 : GOLD2;
          r2(x, top + down, 3, 1, color);
          r2(x + 1, top + down - 1, 1, 3, color);
        });
      },
      sleeve3("q")
    ),
    raincoat: clothes3(
      "Raincoat",
      ["YOOxxxxOOY", "YYOOOOOOYY", "YYYYOOYYYY", "YYYYOOYYYY", "YOOYOOYOOY", "YYYYOOYYYY"],
      "Y",
      (at5, top) => {
        r2(at5 + 4, top, 16, 2, ink2("O"));
        r2(at5 + 9, top, 6, 1, CLAY2);
        r2(at5 + 11, top + 2, 2, 14, ink2("O"));
        r2(at5 + 2, top + 5, 6, 1, ink2("O"));
        r2(at5 + 16, top + 5, 6, 1, ink2("O"));
      },
      sleeve3("Y", "O")
    ),
    bathrobe: clothes3(
      "Bathrobe",
      ["bbWxxxxWbb", "bbbWxxWbbb", "bbbbWWbbbb", "WWWWWWWWWW", "bbbbWWbbbb", "bbbbbWbbbb"],
      "b",
      (at5, top) => {
        vee2(at5, top, 6, 4, "x", "w");
        r2(at5 - 24, top + 4, 72, 1, PAPER2);
        r2(at5 + 10, top + 4, 4, 2, PAPER2);
        r2(at5 + 13, top + 5, 1, 3, PAPER2);
      },
      sleeve3("b", "w")
    ),
    breton: clothes3(
      "Striped jumper",
      ["wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww"],
      "w",
      (at5, top) => times2(5, (i) => r2(at5 - 24, top + 1 + i * 2, 72, 1, ink2("n"))),
      (x, y, isRight) => {
        sleeve3("w")?.(x, y, isRight);
        r2(isRight ? x : x + 2, y + 1, 3, 1, ink2("n"));
        r2(isRight ? x : x + 2, y + 3, 3, 1, ink2("n"));
      }
    ),
    skeleton: clothes3(
      "Skeleton",
      ["kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kkWWWWWWkk"],
      "k",
      (at5, top) => {
        r2(at5 + 11, top, 2, 20, PAPER2);
        [16, 14, 10].forEach((w, i) => r2(at5 + 12 - w / 2, top + 1 + i * 2, w, 1, PAPER2));
        r2(at5 + 7, top + 8, 10, 2, PAPER2);
      },
      (x, y, isRight) => {
        sleeve3("k")?.(x, y, isRight);
        r2(isRight ? x : x + 2, y + 1.5, 3, 1, PAPER2);
      }
    ),
    christmas: clothes3(
      "Christmas jumper",
      ["rrrrrrrrrr", "WWrrrWWrrr", "rrWWWrrWWW", "rrrrrrrrrr", "gggggggggg", "rWWrrrWWrr"],
      "r",
      (at5, top) => {
        times2(12, (i) => r2(at5 - 24 + i * 6, top + 2, 3, 1, PAPER2));
        times2(12, (i) => r2(at5 - 21 + i * 6, top + 3, 3, 1, PAPER2));
        r2(at5 - 24, top + 5, 72, 2, GREEN2);
        times2(12, (i) => r2(at5 - 23 + i * 6, top + 8, 2, 1, PAPER2));
      },
      sleeve3("r", "g")
    ),
    santa: clothes3(
      "Santa suit",
      ["rrWWWWWWrr", "rrrrWWrrrr", "kkkooookkk", "kkkooookkk", "rrrrWWrrrr", "rrrrWWrrrr"],
      "r",
      (at5, top) => {
        r2(at5 + 10, top, 4, 20, PAPER2);
        r2(at5 + 6, top, 12, 1, PAPER2);
        r2(at5 - 24, top + 3, 72, 2, ink2("k"));
        r2(at5 + 9, top + 3, 6, 2, GOLD2);
      },
      sleeve3("r", "w")
    ),
    glitter: clothes3(
      "Glitter jacket",
      ["OYkWWWWkOO", "OOkrRRrkYO", "OOkWWWWkOO", "YOkWkkWkOY", "OOkWWWWkOO", "OYkWkkWkYO"],
      "O",
      (at5, top) => {
        allRound2(at5, [[2, 1], [5, 3], [1, 5], [4, 7], [19, 0], [22, 2], [18, 4], [21, 6]], (x, down) => r2(x, top + down, 1, 1, ink2("Y")));
        r2(at5 + 7, top, 10, 20, ink2("k"));
        r2(at5 + 8, top, 8, 20, PAPER2);
        if (dressed3.isTied !== true) BOW2(at5 + 8, top);
        [4, 6, 8].forEach((down) => r2(at5 + 11.5, top + down, 1, 1, INK2));
      },
      sleeve3("O", "k")
    ),
    hoodie: clothes3(
      "Hoodie",
      ["vVVxxxxVVv", "vvVWVVWVvv", "vvvWvvWvvv", "vvvvvvvvvv", "vvVVVVVVvv", "vVVVVVVVVv"],
      "v",
      (at5, top) => {
        r2(at5 + 4, top, 16, 2, ink2("V"));
        r2(at5 + 8, top, 8, 1, CLAY2);
        r2(at5 + 9, top + 1, 1, 3, PAPER2);
        r2(at5 + 14, top + 1, 1, 3, PAPER2);
        r2(at5 + 6, top + 5, 12, 9, ink2("V"));
      },
      sleeve3("v")
    ),
    varsity: clothes3(
      "Varsity jacket",
      ["rrrWWWWrrr", "rrrrWWrooo", "rrrrWWrorr", "rrrrWWrorr", "rrrrWWrooo", "rrrrWWrrrr"],
      "r",
      (at5, top) => {
        r2(at5 + 6, top, 12, 1, PAPER2);
        r2(at5 + 11, top + 1, 2, 20, PAPER2);
        picture3("oooo", "oo..", "oo..", "oooo")(at5 + 16, top + 2);
      },
      sleeve3("w", "r")
    ),
    heart: clothes3(
      "Heart T-shirt",
      ["wwwxxxxwww", "wwrrwwrrww", "wwrrrrrrww", "wwrrrrrrww", "wwwrrrrwww", "wwwwrrwwww", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r2(at5 + 8, top, 8, 1, CLAY2);
        picture3(".rr.rr.", "rrrrrrr", ".rrrrr.", "..rrr..", "...r...")(at5 + 8.5, top + 1);
      },
      sleeve3("w")
    ),
    strawberry: clothes3("Strawberry", ["GGGGGGGGGG", "rGGrGGrGGr", "rrrrrrrrrr", "rYrrrYrrYr", "rrrYrrrYrr", "rrrrrrrrrr", "rrYrrrYrrr"], "r", (at5, top) => {
      r2(at5 - 24, top, 72, 1, ink2("G"));
      times2(12, (i) => r2(at5 - 24 + i * 6, top + 1, 4, 1, ink2("G")));
      times2(12, (i) => r2(at5 - 23 + i * 6, top + 2, 2, 1, ink2("G")));
      allRound2(at5, [[4, 4], [10, 3], [16, 4], [21, 3], [7, 6], [13, 6], [19, 6]], (x, down) => r2(x, top + down, 1, 1, ink2("Y")));
    }),
    lab: clothes3(
      "Lab coat",
      ["wwqqqqqqww", "wwwqqqqwww", "wwwwqqwwww", "wwwwlwwrww", "wwwwlwpppw", "wwwwlwwwww"],
      "w",
      (at5, top, hem) => {
        vee2(at5, top, 8, 4, "q", "l");
        vee2(at5, top, 8, 4, "q");
        times2(4, (i) => r2(at5 + 6 + i, top + i, 1, 1, PALE3));
        put2(at5 + 11.5, top + 4, 1, hem - top - 4, LINE3);
        r2(at5 + 17, top + 3, 4, 2, PALE3);
        r2(at5 + 18, top + 2, 1, 2, RED2);
      },
      sleeve3("w")
    ),
    scrubs: clothes3(
      "Scrubs",
      ["mmgxxxxgmm", "mmmgxxgmmm", "mmmmggmmmm", "mmmmmmmmmm", "mmmmmmgggm", "mmmmmmmmmm"],
      "m",
      (at5, top) => {
        vee2(at5, top, 8, 4, "x", "g");
        r2(at5 + 17, top + 3, 4, 4, GREEN2);
        r2(at5 + 17, top + 4, 4, 3, MINT2);
      },
      sleeve3("m")
    ),
    dungarees: clothes3("Dungarees", [".uu....uu.", ".uo....ou.", ".uuuuuuuu.", ".uubbbbuu.", "uuubbbbuuu", "uuuuuuuuuu", "uuuuuuuuuu"], "", (at5, top, hem) => {
      const x = at5 - paint2.turned;
      r2(x + 4, top, 3, 4, ink2("u"));
      r2(x + 17, top, 3, 4, ink2("u"));
      r2(at5 + 4, top + 2, 16, 14, ink2("u"));
      r2(x, Math.min(top + 4, hem - 1), 24, 14, ink2("u"));
      r2(at5 + 5, top + 2, 1, 1, GOLD2);
      r2(at5 + 18, top + 2, 1, 1, GOLD2);
      r2(at5 + 9, top + 3, 6, 3, ink2("b"));
    }),
    apron: clothes3("Striped apron", [".u......u.", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu"], "", (at5, top, hem) => {
      r2(at5 + 6, top, 1, 3, PAPER2);
      r2(at5 + 17, top, 1, 3, PAPER2);
      const x = at5 - paint2.turned;
      r2(x, Math.min(top + 4, hem - 1), 24, 1, PAPER2);
      if (isBack2()) STRINGS2(x + 9.5, top + 3);
      times2(7, (i) => r2(at5 + 5 + i * 2, top + 1, 2, 20, i % 2 === 0 ? ink2("u") : PAPER2));
    }),
    football: clothes3(
      "Football shirt",
      ["uuWxxxxWuu", "uuuuuuuuuu", "uuWuWWWuuu", "uuWuWuWuuu", "uuWuWuWuuu", "uuWuWWWuuu", "uuuuuuuuuu"],
      "u",
      (at5, top) => {
        r2(at5 + 7, top, 10, 1, PAPER2);
        r2(at5 + 9, top, 6, 1, CLAY2);
        TEN2(at5 + 9, top + 2);
      },
      sleeve3("u", "w")
    ),
    hero: {
      name: "Superhero",
      icon: small2([".rrrrrrrr.", "rrbbbbbbrr", "rrbboobbrr", "rrboooobrr", "rrboooobrr", "rrbobbobrr", "rrbbbbbbrr"]),
      arm: sleeve3("b"),
      body: (x, y, h) => {
        flare2(x, y, h, RED2);
        within2(x, y + COLLAR4, x + 24, y + h, () => {
          r2(x, y + 10, 24, 20, RED2);
          if (isBack2()) return;
          r2(x + 2, y + 11, 20, 20, BLUE2);
          STAR2(x + paint2.turned + 9.5, y + 12);
        });
      }
    },
    pyjamas: clothes3(
      "Pyjamas",
      ["bWbWxxWbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb"],
      "b",
      (at5, top) => {
        times2(24, (i) => put2(at5 - 24 + i * 3, top, 1, 20, ink2("p")));
        vee2(at5, top, 6, 2, "x", "w");
        r2(at5 + 11, top + 3, 2, 1, PAPER2);
        r2(at5 + 11, top + 5, 2, 1, PAPER2);
      },
      sleeve3("b", "w")
    ),
    night: clothes3(
      "Moon and stars pyjamas",
      ["nnxxxxxxnn", "nYYnnnnnYn", "nYnnwwnnnn", "nYYnnnnYYn", "nnnnwwnnYn", "nYnnnnnYYn"],
      "n",
      (at5, top) => {
        vee2(at5, top, 8, 2, "x", "N");
        [3, 5].forEach((down) => r2(at5 + 11, top + down, 2, 1, PAPER2));
        MOON2(at5 + 4, top + 2);
        allRound2(at5, [[1, 0], [2, 7], [16, 1], [21, 2], [17, 5], [20, 7], [9, 6]], (x, down) => r2(x, top + down, 1, 1, ink2("Y")));
      },
      sleeve3("n", "N")
    ),
    bear: {
      name: "Bear onesie",
      icon: small2(["TT......TT", "TTTTTTTTTT", "TTxxxxxxTT", "TTxixxixTT", "TTxxxxxxTT", "TTThhhhTTT", "TThhhhhhTT"]),
      arm: sleeve3("T"),
      view: HOOD2,
      body: (x, y, h) => {
        EARS2(x, y - 4);
        hooded2(x, y, h, "T", "h");
      }
    },
    dino: {
      name: "Dinosaur onesie",
      icon: small2(["..o.oo.o..", "GGGGGGGGGG", "GGxxxxxxGG", "GGxixxixGG", "GGxxxxxxGG", "GGGLLLLGGG", "GGLLLLLLGG"]),
      arm: sleeve3("G"),
      view: HOOD2,
      body: (x, y, h) => {
        SPIKES2(x + 2, y - 4);
        hooded2(x, y, h, "G", "L");
      }
    },
    melon: clothes3("Watermelon", ["rrrrrrrrrr", "rirrrirrir", "rrrrrrrrrr", "rrrirrrirr", "rrrrrrrrrr", "WWWWWWWWWW", "gggggggggg"], "r", (at5, top, hem) => {
      allRound2(at5, [[3, 1], [9, 2], [15, 1], [20, 2], [6, 4], [12, 5], [18, 4]], (x, down) => r2(x, top + down, 1, 1, INK2));
      r2(at5 - 24, hem - 2, 72, 1, PAPER2);
      r2(at5 - 24, hem - 1, 72, 1, GREEN2);
    }),
    box: {
      name: "Cardboard box",
      icon: small2(["hhhhhhhhhh", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt"]),
      body: (x, y, h) => around2(x, y, h, 2, (hem) => {
        r2(x - 2, y + 10, 28, hem - y - 9, ink2("t"));
        r2(x - 2, y + 10, 28, 1, ink2("h"));
        r2(x + 10, y + 10, 4, 20, ink2("h"));
      })
    },
    ring: {
      name: "Rubber ring",
      icon: small2(["..rrwwrr..", ".rrrwwrrr.", "rr......rr", "ww......ww", "rr......rr", ".rrrwwrrr.", "..rrwwrr.."]),
      view: [0, 24, 11],
      body: (x, y) => {
        const top = Math.min(y + 12, (paint2.lid ?? Infinity) - 2);
        times2(5, (i) => {
          const left = x - 3 + i * 6;
          if (i % 2 === 1) edge2(left, top, 6, 5);
          r2(left, top, 6, 5, i % 2 === 0 ? RED2 : PAPER2);
        });
      }
    },
    snowman: {
      name: "Snowman",
      icon: small2([".wwwwwwww.", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", ".wwwwwwww."]),
      arm: sleeve3("w"),
      body: (x, y, h) => {
        const at5 = x + paint2.turned;
        r2(x - 1, y + 11, 26, h - 11, LINE3);
        r2(x, y + 10, 24, h - 10, LINE3);
        put2(x + thin2(), y + 10, 24 - 2 * thin2(), h - 10 - thin2(), PAPER2);
        put2(x - 1 + thin2(), y + 11 + thin2(), 26 - 2 * thin2(), h - 12 - thin2() * 2, PAPER2);
        within2(x, y + 10, x + 24, y + h, () => [1, 4, 7].forEach((down) => r2(at5 + 11, y + 10 + down, 2, 2, ink2("k"))));
      }
    },
    ghost: {
      name: "Ghost",
      icon: small2(["..wwwwww..", ".wwwwwwww.", ".wwiwwiww.", ".wwiwwiww.", ".wwwwwwww.", ".wwwwwwww.", ".w.ww.ww.."]),
      view: [0, 24, Infinity],
      body: (x, y, h) => {
        GHOST2(x - 2, y - 3);
        const hem = y + h;
        edge2(x - 1, y + 10, 26, h - 9);
        r2(x - 1, y + 5, 26, h - 4, PAPER2);
        [0, 9, 18].forEach((from) => {
          edge2(x - 1 + from, hem, 7, 3);
          r2(x - 1 + from, hem - 1, 7, 4, PAPER2);
        });
      }
    },
    penguin: {
      name: "Penguin",
      icon: small2([".kkkkkkkk.", "kkxxkkxxkk", "kkxixxixkk", "kkkxxxxkkk", "kkwwwwwwkk", "kwwwwwwwwk", "kwwwwwwwwk"]),
      arm: sleeve3("k"),
      view: HOOD2,
      body: (x, y, h) => hooded2(x, y, h, "k", "w")
    },
    duckling: {
      name: "Duck suit",
      icon: small2(["....YY....", ".YYYYYYYY.", "YYxxxxxxYY", "YYxixxixYY", "YYxxaaxxYY", "YYYYYYYYYY", "OYYYYYYYYO"]),
      arm: sleeve3("Y", "O"),
      view: HOOD2,
      body: (x, y, h) => hooded2(x, y, h, "Y", "h")
    },
    cow: clothes3("Cow", ["wwwwwwwwkk", "wkkwwwwwkk", "kkkkwwwwww", "wkkwwwkkww", "wwwwwkkkkw", "wwwwwwkkww"], "w", (at5, top) => {
      allRound2(at5, [[0, 0]], (x) => {
        r2(x + 1, top + 1, 6, 4, ink2("k"));
        r2(x + 2, top, 4, 6, ink2("k"));
        r2(x + 13, top + 3, 7, 3, ink2("k"));
        r2(x + 14, top + 2, 4, 5, ink2("k"));
        r2(x + 20, top, 4, 2, ink2("k"));
      });
    }, sleeve3("w")),
    fleece: {
      name: "Fleece",
      icon: small2([".www..www.", "wwwwwwwwww", "wwlwwwwlww", "wwwwlwwwww", "wwwwwwwlww", "wwwwwwwwww", ".www..www."]),
      body: (x, y, h) => around2(x, y, h, 3, (hem) => {
        const tall = hem - y - 10;
        const puffs = [
          [-2, 0, 28, tall - 2],
          [-3, 2, 30, tall - 5],
          [0, 2, 6, tall - 2],
          [9, 2, 6, tall - 2],
          [18, 2, 6, tall - 2]
        ];
        puffs.forEach(([left, top, w, high]) => edge2(x + left, y + 10 + top, w, high));
        puffs.forEach(([left, top, w, high]) => put2(x + left, y + 10 + top, w, high, PAPER2));
        [[3, 2], [15, 1], [9, 4], [20, 4]].forEach(([left = 0, top = 0]) => r2(x + left + paint2.turned, y + 10 + top, 3, 1, LINE3));
      })
    },
    builder: {
      name: "Builder\u2019s dungarees",
      icon: small2(["ruuxxxxuur", "auuxxxxuua", "ruuuuuuuur", "auobbbboua", "uuubbbbuuu", "uuuuuuuuuu", "uuuuuuuuuu"]),
      view: [0, 24, COLLAR4 - 1],
      arm: (x, y, isRight) => {
        const from = isRight ? x : x + 2;
        r2(from, y, 3, 4, RED2);
        r2(isRight ? from : from + 1, y, 2, 2, ink2("a"));
        r2(isRight ? from + 2 : from, y + 2, 1, 2, ink2("a"));
      },
      body: (x, y, h) => within2(x, y + COLLAR4 - 1, x + 24, y + h, () => {
        if (paint2.turned !== 0) CHECKED_BACK(x, y + COLLAR4 - 1);
        if (!isBack2()) CHECKED(x + paint2.turned, y + COLLAR4 - 1);
      })
    },
    toolBelt: clothes3(
      "Check shirt and tool belt",
      ["rrRrrrrRrr", "RRRRRRRRRR", "rrRrrrrRrr", "ddddoodddd", "dttdoodttd", "rttrrrrttr"],
      "r",
      (at5, top) => {
        times2(12, (i) => r2(at5 - 24 + i * 6, top, 2, 3, ink2("R")));
        r2(at5 - 24, top + 1, 72, 1, ink2("R"));
        r2(at5 - 24, top + 3, 72, 2, ink2("d"));
        r2(at5 + 10, top + 3, 4, 2, GOLD2);
        [2, 17].forEach((x) => r2(at5 + x, top + 3, 5, 5, ink2("t")));
      },
      sleeve3("r")
    ),
    foreman: clothes3(
      "Foreman\u2019s vest and tie",
      ["LLWWuuWWLL", "LLWWuuWWLL", "ppWWuuWWpp", "ppWWuuWWpp", "LLWuuuuWLL", "LLWuuuuWLL"],
      "",
      (at5, top) => {
        r2(at5 - 24, top, 72, 20, ink2("L"));
        r2(at5 - 24, top + 3, 72, 2, PALE3);
        r2(at5 + 7, top, 10, 20, PAPER2);
        if (dressed3.isTied === true) return;
        r2(at5 + 11, top, 2, 5, ink2("u"));
        r2(at5 + 10, top + 4, 4, 2, ink2("u"));
      },
      sleeve3("w")
    ),
    painter: clothes3(
      "Painter\u2019s overalls",
      ["wwwxxxxwww", "wbbwwwwooo", "bbbbwwwwow", "wwwwwccwww", "wwwwwccwww", "wwwwwwwwww"],
      "w",
      (at5, top) => {
        r2(at5 + 8, top, 8, 1, CLAY2);
        r2(at5 + 3, top + 2, 4, 2, BLUE2);
        r2(at5 + 4, top + 1, 2, 1, BLUE2);
        r2(at5 + 12, top + 3, 3, 2, ink2("c"));
        r2(at5 + 18, top + 1, 4, 2, GOLD2);
        r2(at5 + 19, top + 3, 2, 1, GOLD2);
      },
      sleeve3("w")
    ),
    welder: clothes3(
      "Leather apron",
      ["wdwxxxxwdw", "wdwwwwwwdw", "wTTTTTTTTw", "wTTddddTTw", "wTTddddTTw", "wTTTTTTTTw"],
      "w",
      (at5, top) => {
        ;
        [5, 17].forEach((x) => r2(at5 + x, top, 2, 3, ink2("d")));
        r2(at5 + 9, top, 6, 1, CLAY2);
        r2(at5 + 4, top + 2, 16, 20, ink2("T"));
        r2(at5 + 9, top + 3, 6, 2, ink2("d"));
        if (isBack2()) APRON_STRINGS(at5 - paint2.turned, top + 2);
      },
      sleeve3("w")
    )
  };
  var NECK2 = { view: [0, 24, 9], isTied: true };
  var onFront2 = (x, draw3) => {
    if (isBack2()) return;
    if (paint2.turned === 0) draw3(x);
    else within2(x, -100, x + 24, 100, () => draw3(x + paint2.turned));
  };
  var RING2 = ["..####..", ".#....#.", "#......#", "#......#", "#......#", "#......#", ".#....#.", "..####.."];
  var ringOf2 = (letter4, glass = ".") => picture3(
    ...RING2.map((row2, j) => row2.replace(new RegExp("(?<=#)\\.+(?=#)", "g"), (inside) => j === 0 || j === 7 ? inside : glass.repeat(inside.length)).replaceAll("#", letter4))
  );
  var GOLD_RING2 = ringOf2("o");
  var PLAIN_RING2 = ringOf2("k");
  var GLASS_RING2 = ringOf2("o", "p");
  var SPECS2 = ringOf2("k", "w");
  var nose3 = (left, gap3) => Math.round(left) + gap3 / 2 + 1;
  var MOUSTACHE2 = picture3("..ddd..ddd..", ".dddddddddd.", "dddddddddddd", "ddd..dd..ddd");
  var NOSE2 = picture3(".rr.", "rrrr", "rrrr", ".rr.");
  var HEART2 = picture3(".ccc..ccc.", "cccccccccc", "cccccccccc", "cccccccccc", ".cccccccc.", "..cccccc..", "...cccc...", "....cc....");
  var BOW_TIE2 = picture3("uuu......uuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuu......uuu");
  var MEDAL2 = picture3("uuu....uuu", ".uuu..uuu.", "..uuuuuu..", "..oooooo..", ".ooOOOOoo.", ".oOoooOoo.", ".ooOOOOoo.", "..oooooo..");
  var BADGE2 = picture3("gg......gg", ".gg....gg.", "..gggggg..", "wwwwwwwwww", "wuuwllllww", "wuuwwwwwww", "wuuwlllwww", "wwwwwwwwww");
  var KNOT3 = picture3("....rrrr....", "...rrRRrr...", "..rrrRRrrr..", ".rrrr..rrrr.", ".rrr....rrr.", "..r......r..");
  var TIE2 = picture3(".uuuu.", ".uuuu.", "..uu..", ".uuuu.", ".bbbb.", "uuuuuu", "bbbbbb", "uuuuuu", ".uuuu.", "..uu..");
  var BELL2 = picture3(".oo.", "oooo", "oiio", ".oo.");
  var BEARD2 = picture3(
    "ww....................ww",
    "ww......wwwwwwww......ww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    ".wwwwwwwwwwwwwwwwwwwwww.",
    "..wwwwwwwwwwwwwwwwwwww..",
    "....wwwwwwwwwwwwwwww....",
    "......wwwwwwwwwwww......",
    ".........wwwwww........."
  );
  var PENCIL2 = picture3("ccpYYYYYYYhk", "ccpYYYYYYYhk");
  var PATCH2 = picture3("iiiiiiii", "iiiiiiii", "iiiiiiii", "iiiiiiii", ".iiiiii.", "..iiii..");
  var BIRD2 = picture3(".bbb...", "bibbb..", "aabbbb.", ".bwbbbb", ".wwbbbb", "..wbb.b");
  var STETHOSCOPE2 = picture3("kk..........kk", "kk..........kk", ".kk........kk.", "..kk......kk..", "...kkkkkkkk...", "......kk......", "......kk......", ".....pppp.....", ".....pppp.....");
  var SNOUT2 = picture3("..cccccc..", ".cccccccc.", "ccCCccCCcc", "ccCCccCCcc", ".cccccccc.", "..cccccc..");
  var BEAK2 = picture3("...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.");
  var HORN2 = picture3("..........uu.", ".........u..u", "ooWWuuWWuu..u", "ooWWuuWWuu.u.");
  var TEDDY2 = picture3(".TT..TT.", ".TTTTTT.", ".TiTTiT.", ".ThiihT.", "..TTTT..", ".TThhTT.", "TTThhTTT", ".TTTTTT.", ".TT..TT.");
  var SPARKLER2 = picture3("...a...", ".a.o.a.", "..oYo..", "aoYWYoa", "..oYo..", ".a.o.a.", "...a...", "...y...", "...y...", "...y...");
  var pair2 = (across, up, ...rows2) => {
    const [left, right] = [picture3(...rows2), picture3(...rows2.map((row2) => [...row2].reverse().join("")))];
    return (x, y) => {
      left(x - across, y + up);
      right(x + 24, y + up);
    };
  };
  var WINGS2 = pair2(9, 1, ".www.....", "wwwww....", "wwwwwww..", ".wwwwwwww", ".wwwwwwww", "...wwwwww", "....wwwww");
  var BAT_WINGS2 = pair2(9, 1, "v........", "vv.....vv", "vvvv.vvvv", "vvvvvvvvv", ".vvvvvvvv", ".vv.vv.vv", ".v...v..v");
  var tool = (name, icon, ...rows2) => {
    const draw3 = picture3(...rows2);
    return { name, icon: small2(icon), view: [2, 24, Infinity], isHeld: true, over: (x, _, floor) => draw3(x - 6, floor - rows2.length) };
  };
  var ACCESSORIES2 = {
    monocleChain: {
      name: "Monocle on a chain",
      icon: small2(["..oooo....", ".o....o...", ".o....o...", ".o....o...", "..ooooo...", "......o...", ".......o.."]),
      face: (left, y, gap3) => {
        const x = left + gap3;
        times2(4, (i) => r2(x + 4, y + 6 + i * 1.5, 1, 1, GOLD2));
        GOLD_RING2(x - 3, y - 2);
      }
    },
    monoclePlain: {
      name: "Plain monocle",
      icon: small2(["..kkkk..", ".k....k.", "k......k", "k......k", "k......k", ".k....k.", "..kkkk.."]),
      face: (left, y, gap3) => PLAIN_RING2(left + gap3 - 3, y - 2)
    },
    monocleGlass: {
      name: "Monocle with glass",
      icon: small2(["..oooo..", ".obbWbo.", "obbbWbbo", "obbbbbbo", "obbbbbbo", ".obbbbo.", "..oooo.."]),
      face: (left, y, gap3) => {
        GLASS_RING2(left + gap3 - 3, y - 2);
        r2(left + gap3 + 2, y - 1, 1, 2, PAPER2);
      }
    },
    glasses: {
      name: "Round glasses",
      icon: small2([".kk....kk.", "kWWk..kWWk", "kWWkkkkWWk", "kWWk..kWWk", ".kk....kk."]),
      face: (left, y, gap3) => {
        r2(left + 4, y + 1, gap3 - 6, 1, ink2("k"));
        SPECS2(left - 3, y - 2);
        SPECS2(left + gap3 - 3, y - 2);
      }
    },
    shades: {
      name: "Sunglasses",
      icon: small2(["kkkkkkkkkk", "kKkk..kKkk", "kkkk..kkkk", ".kk....kk."]),
      face: (left, y, gap3) => {
        r2(left - 4, y - 1, gap3 + 10, 1, ink2("k"));
        [left, left + gap3].forEach((x) => {
          r2(x - 3, y - 1, 8, 5, ink2("k"));
          r2(x - 2, y + 4, 6, 1, ink2("k"));
          r2(x - 2, y, 1, 2, ink2("K"));
        });
      }
    },
    cinema: {
      name: "3D glasses",
      icon: small2(["wwwwwwwwww", "weewwwwffw", "weew..wffw", "weew..wffw", "wwww..wwww"]),
      face: (left, y, gap3) => {
        r2(left - 4, y - 2, gap3 + 10, 3, PAPER2);
        [left, left + gap3].forEach((x, i) => {
          r2(x - 4, y - 2, 10, 8, PAPER2);
          r2(x - 3, y - 1, 8, 6, i === 0 ? ink2("e") : ink2("f"));
        });
      }
    },
    hearts: {
      name: "Heart glasses",
      icon: small2(["cc.cccc.cc", "cccccccccc", "cccccccccc", ".ccc..ccc.", "..c....c.."]),
      face: (left, y, gap3) => {
        r2(left + 4, y, gap3 - 6, 1, ink2("c"));
        HEART2(left - 4, y - 2);
        HEART2(left + gap3 - 4, y - 2);
      }
    },
    patch: {
      name: "Eyepatch",
      icon: small2(["........ii", "......ii..", "iiiiii....", "iiiiii....", "iiiiii....", ".iiii....."]),
      body: (x, y) => times2(6, (i) => r2(x + i * 4, y + 6 - i, 4, 1, INK2)),
      face: (left, y) => PATCH2(left - 3, y - 1)
    },
    mask: {
      name: "Hero mask",
      icon: small2(["rr......rr", "rrrrrrrrrr", "rrirrrrirr", "rrirrrrirr", ".rrr..rrr."]),
      face: (left, y, gap3) => {
        r2(left - 3, y - 1, gap3 + 8, 4, RED2);
        [left, left + gap3].forEach((x) => r2(x - 3, y - 1, 8, 6, RED2));
        r2(left - 4, y - 2, 4, 3, RED2);
        r2(left + gap3 + 2, y - 2, 4, 3, RED2);
      }
    },
    snorkel: {
      name: "Snorkel",
      icon: small2([".........a", "kkkkkkk..a", "kbbbbbk..a", "kbbbbbk..a", "kbbbbbk..a", "kkkkkkk..a", "......aaaa"]),
      face: (left, y, gap3) => {
        r2(left + gap3 + 7, y - 9, 2, 16, ink2("a"));
        r2(left + gap3 + 3, y + 6, 6, 2, ink2("a"));
        r2(left - 4, y - 2, gap3 + 10, 8, ink2("k"));
        r2(left - 3, y - 1, gap3 + 8, 6, ink2("b"));
      }
    },
    moustache: {
      name: "Moustache",
      icon: small2([".ddd..ddd.", "dddddddddd", "dddddddddd", "dd..dd..dd"]),
      isOnMouth: true,
      face: (left, y, gap3) => MOUSTACHE2(nose3(left, gap3) - 6, y + 4)
    },
    beard: {
      name: "White beard",
      icon: small2(["w........w", "w..wwww..w", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "....ww...."]),
      view: [2, 22, 8],
      mouth: 14,
      body: (x, y) => onFront2(x, (at5) => BEARD2(at5, y + 6))
    },
    redNose: {
      name: "Red nose",
      icon: small2([".rrrr.", "rccrrr", "rcrrrr", "rrrrrr", "rrrrrr", ".rrrr."]),
      isOnMouth: true,
      face: (left, y, gap3) => {
        NOSE2(nose3(left, gap3) - 2, y + 3);
        put2(nose3(left, gap3) - 1, y + 4, 1, 1, ink2("c"));
      }
    },
    cheeks: {
      name: "Rosy cheeks",
      icon: small2(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "cccxxxxccc", "cccxxxxccc", "xxxxxxxxxx"]),
      face: (left, y, gap3) => [left - 3, left + gap3 + 1].forEach((x) => r2(x, y + 5, 4, 2, ink2("c")))
    },
    whiskers: {
      name: "Whiskers",
      icon: small2(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "iiixccxiii", "xxxxxxxxxx", "iiixxxxiii", "xxxxxxxxxx"]),
      isOnMouth: true,
      face: (left, y, gap3) => {
        const at5 = nose3(left, gap3);
        r2(at5 - 1.5, y + 4, 3, 2, ink2("c"));
        [5, 7].forEach((down, i) => {
          r2(left - 3 - i, y + down, 5, 1, INK2);
          r2(left + gap3 + i, y + down, 5, 1, INK2);
        });
      }
    },
    surgical: {
      name: "Face mask",
      icon: small2(["W.bbbbbb.W", ".WbbbbbbW.", "..bWWWWb..", "..bbbbbb..", "..bWWWWb..", ".WbbbbbbW.", "W.bbbbbb.W"]),
      view: [0, 24, 8],
      isSealed: true,
      body: (x, y) => {
        r2(x, y + 8, 24, 1, PAPER2);
        r2(x, y + 12, 24, 1, PAPER2);
      },
      face: (left, y, gap3) => {
        const at5 = nose3(left, gap3);
        r2(at5 - 7, y + 4.5, 14, 6, ink2("b"));
        put2(at5 - 5, y + 6.5, 10, 0.5, PAPER2);
        put2(at5 - 5, y + 8.5, 10, 0.5, PAPER2);
      }
    },
    pencil: {
      name: "Pencil behind his ear",
      icon: small2(["cclYYYYYhk", "cclYYYYYhk", "cclYYYYYhk"]),
      view: [0, 24, Infinity, 3],
      over: (x, y) => PENCIL2(x + 16, y + 1)
    },
    scarf: {
      name: "Scarf",
      icon: small2(["rrhhrrhhrr", "rrhhrrhhrr", "rrhhrrhhrr", ".....rrr..", ".....hhh..", ".....rrr..", ".....hhh.."]),
      ...NECK2,
      body: (x, y) => {
        onFront2(x, (at5) => times2(3, (i) => r2(at5 + 15, y + 12 + i * 2, 5, 2, i % 2 === 0 ? RED2 : ink2("h"))));
        times2(5, (i) => r2(x - 1 + i * 6, y + 9, i === 4 ? 2 : 6, 3, i % 2 === 0 ? RED2 : ink2("h")));
      }
    },
    bowTie: {
      name: "Bow tie",
      icon: small2(["uu......uu", "uuuunnuuuu", "uuuunnuuuu", "uuuunnuuuu", "uu......uu"]),
      ...NECK2,
      body: (x, y) => onFront2(x, (at5) => BOW_TIE2(at5 + 6, y + 9))
    },
    tie: { name: "Tie", icon: small2([".uuuu.", "..uu..", ".bbbb.", ".uuuu.", ".bbbb.", ".uuuu.", "..uu.."]), ...NECK2, body: (x, y) => onFront2(x, (at5) => TIE2(at5 + 9, y + 9)) },
    bandana: {
      name: "Neckerchief",
      icon: small2(["rrrrrrrrrr", "rrrrrrrrrr", "...rRRr...", "..rrRRrr..", ".rrr..rrr.", ".rr....rr."]),
      ...NECK2,
      body: (x, y) => {
        r2(x, y + 9, 24, 2, RED2);
        onFront2(x, (at5) => KNOT3(at5 + 6, y + 10));
      }
    },
    medal: {
      name: "Gold medal",
      icon: small2([".uu....uu.", "..uu..uu..", "...uoou...", "..oOOOOo..", "..oOooOo..", "..oOOOOo..", "...oooo..."]),
      ...NECK2,
      body: (x, y) => onFront2(x, (at5) => MEDAL2(at5 + 7, y + 9))
    },
    badge: {
      name: "Work badge",
      icon: small2([".gg....gg.", "..gg..gg..", ".wwwwwwww.", ".wuuwllww.", ".wuuwwwww.", ".wuuwllww.", ".wwwwwwww."]),
      ...NECK2,
      body: (x, y) => onFront2(x, (at5) => BADGE2(at5 + 7, y + 9))
    },
    bell: {
      name: "Collar with a bell",
      icon: small2(["rrrrrrrrrr", "rrrrrrrrrr", "...oooo...", "..oooooo..", "..ooiioo..", "...oooo..."]),
      ...NECK2,
      body: (x, y) => {
        r2(x, y + 9, 24, 2, RED2);
        onFront2(x, (at5) => BELL2(at5 + 10, y + 10));
      }
    },
    bird: {
      name: "Little bird",
      icon: small2(["..bbb...", ".bibbb..", "aabbbbb.", ".bWbbbbb", ".WWbbbbb", "..WWbb.b", "...a.a.."]),
      view: [2, 24, Infinity],
      over: (x, _, floor) => BIRD2(x - 5, floor - 6)
    },
    wings: { name: "Angel wings", icon: small2(["w........w", "www....www", "wwww..wwww", ".www..www.", "..ww..ww.."]), body: WINGS2 },
    bat: { name: "Bat wings", icon: small2(["v........v", "vvv.vv.vvv", "vvvvvvvvvv", ".vvvvvvvv.", ".v.vvvv.v.", "....vv...."]), body: BAT_WINGS2 },
    stethoscope: {
      name: "Stethoscope",
      icon: small2(["k........k", "kk......kk", ".kk....kk.", "..kkkkkk..", "....kk....", "....pppp..", "....pppp.."]),
      view: [0, 24, 9],
      body: (x, y) => onFront2(x, (at5) => STETHOSCOPE2(at5 + 5, y + 9))
    },
    snout: {
      name: "Pig\u2019s snout",
      icon: small2([".cccccccc.", "cccccccccc", "ccCCccCCcc", "ccCCccCCcc", "cccccccccc", ".cccccccc."]),
      isOnMouth: true,
      face: (left, y, gap3) => SNOUT2(nose3(left, gap3) - 5, y + 3)
    },
    beak: {
      name: "Beak",
      icon: small2(["...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.", "...AAAA..."]),
      isOnMouth: true,
      face: (left, y, gap3) => BEAK2(nose3(left, gap3) - 5, y + 3)
    },
    horn: {
      name: "Party horn",
      icon: small2([".......uu.", "......u..u", "ooWWuuW..u", "ooWWuuW.u."]),
      isOnMouth: true,
      // By his right eye, so that it never goes further past his side.
      face: (left, y, gap3) => HORN2(left + gap3 - 7, y + 3)
    },
    teddy: {
      name: "Teddy",
      icon: small2(["TT....TT", "TTTTTTTT", "TTiTTiTT", "TThiihTT", ".TTTTTT.", "TTThhTTT", "TTThhTTT"]),
      view: [2, 24, Infinity],
      isHeld: true,
      over: (x, _, floor) => TEDDY2(x - 6, floor - 9)
    },
    sparkler: {
      name: "Sparkler",
      icon: small2(["...a...", ".a.Y.a.", "..YWY..", "aYWWWYa", "..YWY..", ".a.y.a.", "...y..."]),
      view: [2, 24, Infinity],
      isHeld: true,
      over: (x, _, floor) => SPARKLER2(x - 6, floor - 10)
    },
    hammer: tool("Builder\u2019s hammer", [".yyyyyyy", "yyyyyyyy", "y..tt...", "...tt...", "...tt...", "...tt..."], ".yyyyyyy", "yyyyyyyy", "yyyyyyyy", "y..tt...", ...Array(6).fill("...tt...")),
    wrench: tool("Wrench", ["ll..ll", "ll..ll", "llllll", "..rr..", "..rr..", "..rr..", "..rr.."], ".ll..ll.", "ll....ll", "ll....ll", "llllllll", ".llllll.", ...Array(7).fill("...rr...")),
    roller: tool("Paint roller", ["cccccccc", "CCCCCCCC", ".......k", "...kkkkk", "...kk...", "..rrrr..", "..rrrr.."], ...Array(3).fill("cccccccc"), "CCCCCCCC", ".......k", "...kkkkk", "...kk...", "...kk...", ...Array(3).fill("..rrrr..")),
    clipboard: tool("Clipboard", ["..yyyy..", "TTyyyyTT", "TWWWWWWT", "TGGWlllT", "TWWWWWWT", "TGGWlllT", "TTTTTTTT"], "..yyyy..", "TTyyyyTT", "TWWWWWWT", "TGGWlllT", "TWWWWWWT", "TGGWlllT", "TWWWWWWT", "TGGWlllT", "TWWWWWWT", "TTTTTTTT"),
    torch: tool("Welding torch", ["...a...", ".a.o.a.", "..oYo..", "aoYWYoa", "..oYo..", "...l...", "..KKK.."], "...a....", ".a.o.a..", "..oYo...", "aoYWYoa.", "..oYo...", ".a.o.a..", "...a....", "...ll...", "...ll...", "..KKKK..", "..KKKK..")
  };
  var REDS2 = ["robe", "gift", "christmas", "santa", "varsity", "strawberry", "melon", "hero", "toolBelt"];
  var YELLOWS2 = ["bee", "raincoat", "duckling"];
  var BLUES2 = ["dungarees", "apron", "football", "builder"];
  var DARKS2 = ["suit", "gown", "tuxedo", "skeleton", "penguin", "night", ...Object.keys(SUITS)];
  var [DARK_RED2, DARK_BLUE2, DARK_GOLD2] = ["#7a1a26", "#26344f", "#8f5d3b"];
  var LINED2 = {
    bandana: [[DARK_RED2, REDS2]],
    bell: [[DARK_RED2, REDS2]],
    scarf: [[DARK_RED2, REDS2]],
    mask: [[DARK_RED2, [], ["headband", "headscarf"]]],
    medal: [[DARK_GOLD2, YELLOWS2], [DARK_BLUE2, BLUES2]],
    bowTie: [[DARK_BLUE2, BLUES2]],
    tie: [[DARK_BLUE2, BLUES2]],
    shades: [[INK2, ["penguin"]]],
    cinema: [[LINE3, ["ghost"], ["space", "egg", "shell", "sheep"]]],
    stethoscope: [[PALE3, DARKS2]],
    monocleChain: [[DARK_GOLD2, ["duckling"]]],
    monocleGlass: [[DARK_GOLD2, ["duckling"]]]
  };
  var lineAround2 = (accessory = "", clothes5 = "", hat5 = "") => (Object.hasOwn(LINED2, accessory) ? LINED2[accessory] : void 0)?.find(([, on, under = []]) => on.includes(clothes5) || under.includes(hat5))?.[0];
  var lined2 = (draw3, color) => {
    if (color === void 0) return draw3();
    const pieces = drawnBy2(draw3);
    const by = thin2();
    pieces.forEach(([x, y, w, h]) => put2(x - by, y - by, w + by * 2, h + by * 2, color));
    pieces.forEach(([x, y, w, h, its]) => put2(x, y, w, h, its));
  };

  // vendor/busy-clawd/hooks/json.ts
  var Wrong = class extends Error {
  };
  var DEEPEST = 12;
  var ESCAPED = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "	" };
  var RESERVED = ["__proto__", "constructor", "prototype"];
  var readJson = (text) => {
    let at5 = text.startsWith("\uFEFF") ? 1 : 0;
    const wrong = (says3, where = at5) => {
      throw new Wrong(`line ${text.slice(0, where).split("\n").length}: ${says3}`);
    };
    const skip = () => {
      for (; ; ) {
        while (/\s/.test(text[at5] ?? "x")) at5 += 1;
        if (!text.startsWith("//", at5)) return text[at5];
        while (at5 < text.length && text[at5] !== "\n") at5 += 1;
      }
    };
    const string = () => {
      const from = at5;
      let all4 = "";
      for (at5 += 1; text[at5] !== '"'; at5 += 1) {
        const one = text[at5];
        if (one === void 0 || one === "\n") return wrong('the " at the end of a text is missing', from);
        if (one !== "\\") all4 += one;
        else if (text[at5 + 1] === "u" && /^[\da-f]{4}$/i.test(text.slice(at5 + 2, at5 + 6))) {
          all4 += String.fromCharCode(parseInt(text.slice(at5 + 2, at5 + 6), 16));
          at5 += 5;
        } else {
          at5 += 1;
          all4 += ESCAPED[text[at5] ?? ""] ?? wrong("a \\ in a text has to be written \\\\");
        }
      }
      at5 += 1;
      return all4;
    };
    const list3 = (end, one) => {
      const from = at5;
      at5 += 1;
      for (let next2 = skip(); next2 !== end; next2 = skip()) {
        if (next2 === void 0) return wrong(`the ${end} that belongs to this is missing`, from);
        one();
        const after = skip();
        if (after === ",") at5 += 1;
        else if (after !== end) wrong(after === void 0 ? `the ${end} at the end is missing` : "there is a comma missing before this");
      }
      at5 += 1;
    };
    const value = (deep) => {
      const next2 = skip();
      if (deep > DEEPEST) return wrong("this goes too deep");
      if (next2 === '"') return string();
      if (next2 === "[") {
        const all4 = [];
        list3("]", () => all4.push(value(deep + 1)));
        return all4;
      }
      if (next2 === "{") {
        const all4 = /* @__PURE__ */ new Map();
        list3("}", () => {
          const from = at5;
          if (text[at5] !== '"') wrong('a name in " " is expected here');
          const key3 = string();
          if (RESERVED.includes(key3) || all4.has(key3)) wrong(all4.has(key3) ? `\u201C${plain(key3)}\u201D is there twice` : "nothing can have this name", from);
          if (skip() !== ":") wrong(`there is a : missing after \u201C${plain(key3)}\u201D`);
          at5 += 1;
          all4.set(key3, value(deep + 1));
        });
        return Object.fromEntries(all4);
      }
      const [word = ""] = /^[\w+.-]+/.exec(text.slice(at5, at5 + 40)) ?? [];
      if (word === "true" || word === "false" || word === "null") {
        at5 += word.length;
        return word === "null" ? null : word === "true";
      }
      if (!/^-?\d+(\.\d+)?$/.test(word)) return wrong(next2 === void 0 ? "something is missing at the end" : 'this is neither a text in " ", a number, nor a list');
      at5 += word.length;
      return Number(word);
    };
    const all3 = value(0);
    if (skip() !== void 0) wrong("there is something after the end");
    return all3;
  };
  var plain = (text, most = 30) => {
    const line3 = [...text.replace(/[\p{C}\p{Z}\s]+/gu, " ").trim()];
    return line3.length > most ? `${line3.slice(0, most - 1).join("")}\u2026` : line3.join("");
  };

  // vendor/busy-clawd/hooks/format.ts
  var isOwn = (id) => /^own:(?:[\p{L}\p{N} _-]{1,60}\/)?[\p{L}\p{N} _-]{1,60}$/u.test(id);
  var DOT = { desktop: [1, 1], cli: [2, 4] };
  var PLACES = ["eyes", "nose", "neck", "hand", "back"];
  var WHENS = ["waiting", "finished"];
  var COMES2 = ["below", "above", "grows"];
  var PACES = ["smooth", "even", "faster", "slower"];
  var LOOKS3 = ["open", "shut", "happy"];
  var POSE = { lean: [-3, 3], dip: [-3, 4], walk: [-12, 12], mouth: [0, 5] };
  var MOST_TEXT = 2e4;
  var [MOST_PIECES, MOST_IN_THINGS] = [90, 150];
  var [MOST_THINGS, MOST_STEPS] = [8, 200];
  var MOST_SAID = 4;
  var [HAT_LEFT, HAT_RIGHT, HAT_HIGH] = [6, 30, 10];
  var [WIDE, WIDEST, COLLAR5] = [24, 30, 10];
  var LASTS = { waiting: 110, finished: 30 };
  var HOME = { waiting: 6, finished: 4 };
  var [FROM_LEFT, TO_RIGHT] = [-24, 50];
  var no = (where, says3) => {
    throw new Wrong(where === "" ? says3 : `${where} ${says3}`);
  };
  var list = (all3) => all3.join(", ");
  var fieldsOf = (where, value, known3) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return no(where, "has to be something in { }");
    const other3 = Object.keys(value).find((key3) => !known3.includes(key3));
    if (other3 !== void 0) no(where === "" ? "" : `${where}:`, `there is no \u201C${plain(other3)}\u201D${known3.length === 0 ? "" : `, only ${list(known3)}`}`);
    return value;
  };
  var numberIn = (where, value, [from, to]) => typeof value === "number" && value >= from && value <= to ? value : no(where, `has to be a number from ${from} to ${to}`);
  var numbers = (where, value, limits, words3) => Array.isArray(value) && value.length === limits.length ? limits.map((limit, i) => numberIn(where, value[i], limit)) : no(where, `has to be ${words3}`);
  var whole = (where, value, limits) => Math.round(numberIn(where, value, limits));
  var oneOf = (where, value, all3) => all3.find((one) => one === value) ?? no(where, `has to be one of ${list(all3)}`);
  var isYes = (where, value) => typeof value === "boolean" ? value : no(where, "has to be true or false");
  var together = (tasks) => {
    const wrong = [];
    const made = tasks.flatMap((task) => {
      try {
        return [task()];
      } catch (error) {
        if (!(error instanceof Wrong)) throw error;
        wrong.push(error.message);
        return [];
      }
    });
    if (wrong.length > 0) no("", [...wrong.slice(0, MOST_SAID), ...wrong.length > MOST_SAID ? [`and ${wrong.length - MOST_SAID} more like that`] : []].join(". "));
    return made;
  };
  var given = (fields, key3, make) => fields[key3] === void 0 ? {} : { [key3]: make(fields[key3]) };
  var nameOf = (value) => {
    const name = typeof value === "string" ? plain(value) : "";
    return name === "" ? no("", 'it needs a name, such as "name": "Beekeeper"') : name;
  };
  var colorsOf = (value = {}) => Object.fromEntries(
    Object.entries(fieldsOf("colors", value, Object.keys(Object(value)))).map(([letter4, color]) => {
      if (!/^[a-z\d]$/i.test(letter4)) no("colors:", `\u201C${plain(letter4)}\u201D has to be one letter or digit`);
      if (typeof color !== "string" || !/^#[\da-f]{6}$/i.test(color)) no(`colors: ${letter4}`, 'has to be a color such as "#f2bd4b"');
      return [letter4, String(color).toLowerCase()];
    })
  );
  var rowsOf = (where, value, colors, [least, most], highest) => {
    if (!Array.isArray(value) || value.length === 0) return no(where, 'has to be a list of rows, such as ["..rr..", ".rrrr."]');
    const rows2 = value.map((row2, i) => typeof row2 === "string" ? row2 : no(`${where}, row ${i + 1}`, 'has to be a text in " "'));
    const [{ length: wide } = ""] = rows2;
    if (rows2.length > highest) no(where, `has ${rows2.length} rows, and ${highest} is the most there is room for`);
    const lengths = rows2.map(({ length }) => length);
    const usual = [...lengths].sort((one, other3) => lengths.filter((n) => n === other3).length - lengths.filter((n) => n === one).length)[0];
    const odd = lengths.flatMap((length, i) => length === usual ? [] : [`row ${i + 1} has ${length} letters`]);
    if (odd.length > 0) no(`${where}:`, `${list(odd)}, and ${rows2.length === 2 ? "the other" : "the others have"} ${usual}`);
    rows2.forEach((row2, i) => {
      const other3 = [...row2].find((letter4) => letter4 !== "." && inkOf(letter4, colors) === void 0);
      if (other3 !== void 0) no(`${where}, row ${i + 1}`, `has a \u201C${plain(other3)}\u201D in it, and there is no color for that`);
    });
    if (wide < least || wide > most) no(where, `is ${wide} wide, and it has to be ${least === most ? least : `${least} to ${most}`}`);
    if (rows2.every((row2) => /^\.*$/.test(row2))) no(where, "has nothing in it");
    const { length: pieces } = piecesIn(rows2);
    if (pieces > MOST_PIECES) no(where, `is too fine: it comes to ${pieces} pieces, and ${MOST_PIECES} is the most. Use fewer colors and larger areas`);
    return rows2;
  };
  var backOf = (where, value, colors, front) => {
    const [{ length: wide } = ""] = front;
    const back = rowsOf(where, value, colors, [wide, wide], front.length);
    return back.length === front.length ? back : no(where, `has ${back.length} rows and the front has ${front.length}`);
  };
  var inPixels = (rows2, surface) => {
    const [across, down] = DOT[surface];
    return across === 1 && down === 1 ? rows2 : rows2.flatMap((row2) => Array(down).fill([...row2].map((letter4) => letter4.repeat(across)).join("")));
  };
  var eyesOf = (where, value) => {
    const [from = 0, to = 0, top = 0, low = 0] = numbers(where, value, [[0, WIDE - 1], [0, WIDE - 1], [0, 15], [0, 15]], "four numbers: the first and the last column his eyes may be in, and the first and the last row, such as [2, 21, 3, 8]").map(Math.round);
    if (to - from < 13 || low - top < 3) no(where, "leaves them no room: they need 14 columns and 4 rows");
    return [from, to, top, low];
  };
  var hatOf3 = (value, colors) => {
    const fields = fieldsOf("hat", value, ["picture", "back", "down", "eyes"]);
    const down = whole("hat: down", fields.down ?? 1, [-3, 16]);
    const picture6 = rowsOf("hat", fields.picture ?? null, colors, [2, HAT_LEFT + HAT_RIGHT], HAT_HIGH + 16);
    if (picture6.length - down > HAT_HIGH) no("hat", `stands ${picture6.length - down} rows above his head, and ${HAT_HIGH} is the most there is room for. Take rows out, or have more of them come down over his head with "down"`);
    return { picture: picture6, down, ...given(fields, "back", (back) => backOf("hat: back", back, colors, picture6)), ...given(fields, "eyes", (eyes3) => eyesOf("hat: eyes", eyes3)) };
  };
  var CAP = { hat: [16, 4], mini: [6, 3] };
  var capOf = (where, value, colors) => {
    const [wide, high] = CAP[where];
    const picture6 = rowsOf(where, fieldsOf(where, value, ["picture"]).picture ?? null, colors, [2, wide], high);
    if ((picture6[0]?.length ?? 0) % 2 === 1) no(where, `is ${picture6[0]?.length} wide. That has to be an even number, or it isn\u2019t in the middle of the head`);
    return picture6;
  };
  var clothesOf = (value, colors) => {
    const fields = fieldsOf("clothes", value, ["picture", "back", "up", "sleeves", "eyes"]);
    const up = whole("clothes: up", fields.up ?? 0, [0, COLLAR5 + 6]);
    const picture6 = rowsOf("clothes", fields.picture ?? null, colors, [WIDE, WIDEST], up + COLLAR5);
    if ((picture6[0]?.length ?? 0) % 2 === 1) no("clothes", `are ${picture6[0]?.length} wide. That has to be an even number, or they aren\u2019t in the middle of him`);
    return {
      picture: picture6,
      up,
      ...given(fields, "back", (back) => backOf("clothes: back", back, colors, picture6)),
      ...given(fields, "eyes", (eyes3) => eyesOf("clothes: eyes", eyes3)),
      ...given(fields, "sleeves", (letter4) => typeof letter4 === "string" && (letter4 === "" || inkOf(letter4, colors) !== void 0) ? letter4 : no("clothes: sleeves", 'has to be one letter with a color, or "" for none'))
    };
  };
  var ROOM = { eyes: [30, 16], nose: [20, 12], neck: [30, 14], hand: [10, 16], back: [9, 14] };
  var accessoryOf = (value, colors) => {
    const fields = fieldsOf("accessory", value, ["on", "picture", "down"]);
    const on = oneOf("accessory: on", fields.on ?? null, PLACES);
    const [wide, high] = ROOM[on];
    return { on, picture: rowsOf("accessory", fields.picture ?? null, colors, [1, wide], high), down: whole("accessory: down", fields.down ?? 0, [-8, 8]) };
  };
  var cliCostumeOf = (all3) => {
    const { clothes: clothes5, accessory } = Object(all3);
    if (clothes5 !== void 0 || accessory !== void 0) no("", `in a terminal there are only hats, and no ${clothes5 === void 0 ? "accessories" : "clothes"}. For the app and VS Code this file goes into costumes-desktop`);
    const fields = fieldsOf("", all3, ["name", "colors", "hat", "mini"]);
    const [name, colors] = [nameOf(fields.name), colorsOf(fields.colors)];
    if (fields.hat === void 0) return no("", "there is nothing to wear in it: it needs a hat");
    return { name, colors, cap: { his: capOf("hat", fields.hat, colors), ...given(fields, "mini", (mini2) => capOf("mini", mini2, colors)) } };
  };
  var costumeOf = (all3) => {
    const fields = fieldsOf("", all3, ["name", "colors", "hat", "clothes", "accessory"]);
    const name = nameOf(fields.name);
    const colors = colorsOf(fields.colors);
    const parts = Object.assign({}, ...together([() => given(fields, "hat", (hat5) => hatOf3(hat5, colors)), () => given(fields, "clothes", (clothes5) => clothesOf(clothes5, colors)), () => given(fields, "accessory", (one) => accessoryOf(one, colors))]));
    return Object.keys(parts).length === 0 ? no("", "there is nothing to wear in it: it needs a hat, clothes or an accessory") : { name, colors, ...parts };
  };
  var MINIS = 5;
  var SLOTS2 = ["hat", "clothes", "accessory"];
  var memberOf = (where, value) => {
    if (typeof value === "string") return plain(value, 60);
    if (typeof value !== "object" || value === null) return no(where, 'has to be the name of a costume file, such as "beekeeper", or something such as { "hat": "Top hat", "clothes": "Suit" }');
    const fields = fieldsOf(where, value, SLOTS2);
    return Object.assign({}, ...SLOTS2.map((slot2) => given(fields, slot2, (name) => typeof name === "string" ? plain(name, 60) : no(`${where}: ${slot2}`, 'has to be a name in " "'))));
  };
  var teamOf = (all3) => {
    const fields = fieldsOf("", all3, ["name", "team"]);
    const { him: him6, minis } = fieldsOf("team", fields.team, ["him", "minis"]);
    if (!Array.isArray(minis) || minis.length === 0 || minis.length > MINIS) return no("team: minis", `has to be a list of one to ${MINIS}`);
    return { name: nameOf(fields.name), him: memberOf("team: him", him6), minis: together(minis.map((mini2, i) => () => memberOf(`team: mini ${i + 1}`, mini2))) };
  };
  var thingOf = (name, value, colors, surface) => {
    const where = `things: ${name}`;
    const fields = fieldsOf(where, value, ["picture", "comes", "behind", "onHead"]);
    return {
      picture: inPixels(rowsOf(where, fields.picture ?? null, colors, [1, 40 / DOT[surface][0]], 36 / DOT[surface][1]), surface),
      comes: oneOf(`${where}: comes`, fields.comes ?? "below", COMES2),
      isBehind: isYes(`${where}: behind`, fields.behind ?? false),
      isOnHead: isYes(`${where}: onHead`, fields.onHead ?? false)
    };
  };
  var spotOf = (where, value, { picture: picture6 }) => {
    if (value === "away") return value;
    if (!Array.isArray(value) || value.length < 2 || value.length > 3) return no(where, 'has to be "away", or where it goes, such as [30, 0]');
    const [x = null, y = null, flies = 0] = value;
    return [numberIn(`${where}: the first number`, x, [FROM_LEFT, TO_RIGHT - (picture6[0]?.length ?? 0)]), numberIn(`${where}: the second number`, y, [0, HEIGHT2]), numberIn(`${where}: the third number`, flies, [0, 40])];
  };
  var PAIR = [-2, 9];
  var stepOf = (where, value, things) => {
    const fields = fieldsOf(where, value, ["takes", "pace", "look", "eyes", "arms", "feet", "jump", ...Object.keys(POSE), "move"]);
    const moves = Object.entries(fieldsOf(`${where}: move`, fields.move ?? {}, Object.keys(things)));
    const pose = Object.keys(POSE).map((key3) => given(fields, key3, (one) => numberIn(`${where}: ${key3}`, one, POSE[key3])));
    return Object.assign(
      {
        takes: numberIn(`${where}: takes`, fields.takes ?? null, [1, LASTS.waiting]),
        pace: oneOf(`${where}: pace`, fields.pace ?? "smooth", PACES),
        jump: numberIn(`${where}: jump`, fields.jump ?? 0, [0, 12]),
        move: Object.fromEntries(moves.map(([name, spot]) => [name, spotOf(`${where}: ${name}`, spot, things[name])])),
        ...given(fields, "look", (look) => oneOf(`${where}: look`, look, LOOKS3)),
        ...given(fields, "eyes", (eyes3) => numbers(`${where}: eyes`, eyes3, [[-3, 3], [-3, 3]], "two numbers, such as [3, 0] to look to the right")),
        ...given(fields, "arms", (arms) => numbers(`${where}: arms`, arms, [PAIR, PAIR], "two numbers, such as [0, 9] for his right arm up")),
        ...given(fields, "feet", (feet) => numbers(`${where}: feet`, feet, Array(4).fill([0, 3]), "four numbers, one for each foot"))
      },
      ...pose
    );
  };
  var stepsOf = (where, value, things, isInside = false) => {
    if (!Array.isArray(value) || value.length === 0) return no(`${where}s`, 'has to be a list of steps, such as [{ "takes": 5, "arms": [0, 9] }]');
    return together(value.map((one, i) => () => {
      const here = `${where} ${i + 1}`;
      if (Object(one).repeat === void 0) return [stepOf(here, one, things)];
      if (isInside) no(here, "is a repeat in a repeat");
      const fields = fieldsOf(here, one, ["repeat", "steps"]);
      const again = stepsOf(`${here}, step`, fields.steps, things, true);
      return Array.from({ length: whole(`${here}: repeat`, fields.repeat ?? null, [1, 50]) }, () => again).flat();
    })).flat();
  };
  var actOf = (surface) => (all3) => {
    const fields = fieldsOf("", all3, ["name", "when", "colors", "things", "steps"]);
    const name = nameOf(fields.name);
    const when = oneOf("when", fields.when ?? null, WHENS);
    const colors = colorsOf(fields.colors);
    const named = Object.entries(fieldsOf("things", fields.things ?? {}, Object.keys(Object(fields.things))));
    if (named.length > MOST_THINGS) no("things", `are ${named.length}, and ${MOST_THINGS} is the most`);
    const things = Object.fromEntries(together(named.map(([key3, thing3]) => () => [plain(key3), thingOf(plain(key3), thing3, colors, surface)])));
    const pieces = Object.values(things).reduce((sum, { picture: picture6 }) => sum + piecesIn(picture6).length, 0);
    if (pieces > MOST_IN_THINGS) no("things", `are too fine together: they come to ${pieces} pieces, and ${MOST_IN_THINGS} is the most`);
    const steps2 = stepsOf("step", fields.steps, things);
    if (steps2.length > MOST_STEPS) no("steps", `are ${steps2.length} with all that is repeated, and ${MOST_STEPS} is the most`);
    const took = steps2.reduce((sum, { takes }) => sum + takes, 0) + HOME[when];
    if (took > LASTS[when]) no("steps", `take ${took} tenths of a second with his way back, and ${LASTS[when]} is the most for "${when}"`);
    return { name, when, colors, things, steps: steps2 };
  };
  var found = (make) => (text) => {
    try {
      if (text.length > MOST_TEXT) no("", `it is too long: ${text.length} characters, and ${MOST_TEXT} is the most`);
      return { is: make(readJson(text)) };
    } catch (error) {
      return { wrong: error instanceof Wrong ? error.message : "nobody can make sense of it" };
    }
  };
  var costumeFrom = found(costumeOf);
  var wearableOf = (make) => found((all3) => Object.hasOwn(Object(all3), "team") ? teamOf(all3) : make(all3));
  var [wearables, acts] = [{ desktop: wearableOf(costumeOf), cli: wearableOf(cliCostumeOf) }, { desktop: found(actOf("desktop")), cli: found(actOf("cli")) }];

  // vendor/busy-clawd/hooks/held.ts
  var FALLS2 = 4.5;
  var LANDS3 = 0.62;
  var [TIPS, HOPS2] = [1.25, 2];
  var FLOOR = 48;
  var BESIDE_HIM = 6;
  var tipping = (pieces, u, [x, y], at5) => {
    const tall = Math.max(0, ...pieces.map(([, top]) => -top));
    const under = Math.min(0, ...pieces.map(([left]) => left));
    const end = Math.max(at5, tall - LEFT2);
    if (u >= LANDS3) {
      const hop = HOPS2 * Math.sin((u - LANDS3) / (1 - LANDS3) * Math.PI);
      return pieces.forEach(([left, top, w, h, color]) => put2(end + top, FLOOR - Math.round(hop) + under - left - w, h, w, color));
    }
    const p2 = u / LANDS3;
    const [across, down] = [x + (end - x) * p2, y + (FLOOR - y) * p2 ** 2];
    const [sin2, cos2] = paint2.isCoarse ? [0, 1] : [Math.sin(TIPS * p2), Math.cos(TIPS * p2)];
    const rows2 = pieces.flatMap(
      ([left, top, w, h, color]) => Array.from({ length: h }, (_, i) => [Math.round(across + left + (top + i) * sin2), Math.round(down + (top + i + 1) * cos2) - 1, w, 1, color])
    );
    const hidden3 = Math.max(0, -LEFT2 - Math.min(...rows2.map(([left]) => left)));
    rows2.forEach(([left, top, w, h, color]) => put2(left + hidden3, top, w, h, color));
  };
  var lettingGo = (u, at5, draw3, from, isBehind = false) => {
    const falls = dressed3.falls;
    if (u <= 0 || falls === void 0) return draw3();
    const fall = () => falls(Math.min(1, u), at5, from);
    if (isBehind) fall();
    paint2.isLetGo = true;
    draw3();
    if (!isBehind) fall();
  };
  var hasNote = () => paint2.isCoarse && dressed3.hold !== void 0 && paint2.isLetGo !== true;
  var HIS_HAND = [10, 36];

  // vendor/busy-clawd/hooks/wardrobe.ts
  var JACKET2 = "#3f4c6b";
  var LAPEL2 = "#56658a";
  var KNOT4 = "#9c2430";
  var COLLAR6 = 10;
  var suit2 = (x, y, h) => within2(x, y + COLLAR6, x + 24, y + h, () => {
    const top = y + COLLAR6;
    r2(x, top, 24, 20, JACKET2);
    const at5 = x + paint2.turned;
    times2(3, (i) => {
      r2(at5 + 8 + i, top + i * 2, 8 - i * 2, 2, PAPER2);
      r2(at5 + 7 + i, top + i * 2, 1, 2, LAPEL2);
      r2(at5 + 16 - i, top + i * 2, 1, 2, LAPEL2);
    });
    if (dressed3.isTied === true) return;
    r2(at5 + 11, top, 2, 5, RED2);
    r2(at5 + 11, top + 2, 2, 1, KNOT4);
    r2(at5 + 10, top + 5, 4, 2, RED2);
  });
  var sleeve4 = (x, y, isRight) => r2(isRight ? x + 1 : x + 2, y, 2, 4, JACKET2);
  var santa2 = (x, y) => {
    edge2(x + 11, y - 1, 13, 2);
    r2(x + 13, y - 4, 9, 3, RED2);
    r2(x + 15, y - 6, 7, 2, RED2);
    r2(x + 18, y - 8, 5, 2, RED2);
    edge2(x + 22, y - 8, 3, 3);
    r2(x + 22, y - 8, 3, 3, PAPER2);
    r2(x + 11, y - 1, 13, 2, PAPER2);
  };
  var piecesOf3 = (hat5) => drawnBy2(() => hat5(0, HEIGHT2 / 2)).map(([x, y, w, h, color]) => [x, y - HEIGHT2 / 2, w, h, color]);
  var reach3 = (pieces, from = Number.NEGATIVE_INFINITY, to = Number.POSITIVE_INFINITY) => Math.max(0, ...pieces.filter(([x, , w]) => x < to && x + w > from).map(([, y]) => Math.floor(-y)));
  var LEAST2 = 4;
  var FOREHEAD2 = 2;
  var squash2 = (x, y, pieces, room) => {
    const top = Math.max(...pieces.map(([, at5]) => -at5));
    const hangs = Math.max(0, ...pieces.filter(([left, , w]) => left < 21 && left + w > 3).map(([, at5, , h]) => Math.floor(at5 + h)));
    const low = 1 + Math.max(0, Math.min(FOREHEAD2, FOREHEAD2 + 1 - hangs, LEAST2 - 1 - room));
    const to = (at5) => half5(at5 >= 1 ? at5 + low - 1 : low - (1 - at5) * (room + low) / (top + 1));
    pieces.forEach(([left, at5, w, h, color]) => put2(x + left, y + to(at5), w, Math.max(0.5, to(at5 + h) - to(at5)), color));
  };
  var WARDROBE2 = {
    hat: { santa: { name: "Santa hat", draw: santa2 }, ...Object.fromEntries(Object.entries(HATS3).map(([key3, { draw: draw3, ...rest }]) => [key3, { ...rest, draw: (x, y) => draw3(x, y, 0) }])) },
    clothes: { suit: { name: "Suit", body: suit2, arm: sleeve4 }, ...CLOTHES2 },
    accessory: ACCESSORIES2
  };
  var SLOTS3 = ["hat", "clothes", "accessory"];
  var THERE_IS2 = { hat: Object.keys(WARDROBE2.hat), clothes: Object.keys(WARDROBE2.clothes), accessory: Object.keys(WARDROBE2.accessory) };
  var NOTHING2 = {};
  var lookFrom2 = (kept) => {
    const names = Object(kept);
    const worn3 = SLOTS3.flatMap((slot2) => typeof names[slot2] === "string" && (Object.hasOwn(WARDROBE2[slot2], names[slot2]) || isOwn(names[slot2])) ? [{ [slot2]: names[slot2] }] : []);
    return worn3.length === 0 ? NOTHING2 : Object.assign({}, ...worn3);
  };
  var everyoneFrom2 = (kept) => {
    const { him: him6, minis } = Object(kept);
    const [a, b, c, d, e] = Array.isArray(minis) ? minis : [];
    return { him: lookFrom2(him6 ?? (minis === void 0 ? kept : void 0)), minis: [lookFrom2(a), lookFrom2(b), lookFrom2(c), lookFrom2(d), lookFrom2(e)] };
  };
  var NOBODY2 = { him: NOTHING2, minis: [NOTHING2, NOTHING2, NOTHING2, NOTHING2, NOTHING2] };
  var isSameLook2 = (one, other3) => one === other3 || SLOTS3.every((slot2) => one[slot2] === other3[slot2]);
  var isSameEveryone2 = (one, other3) => isSameLook2(one.him, other3.him) && one.minis.every((look, i) => isSameLook2(look, other3.minis[i] ?? NOTHING2));
  var MOST_FAVOURITES2 = 24;
  var favouritesFrom2 = (kept) => (Array.isArray(kept) ? kept : []).map(everyoneFrom2).filter((one, i, all3) => !isSameEveryone2(one, NOBODY2) && all3.findIndex((other3) => isSameEveryone2(one, other3)) === i).slice(0, MOST_FAVOURITES2);
  var find3 = (shelf, name) => name !== void 0 && Object.hasOwn(shelf, name) ? shelf[name] : void 0;
  var fitted3 = 0;
  var once2 = (work) => {
    let [fine, coarse] = [/* @__PURE__ */ new WeakMap(), /* @__PURE__ */ new WeakMap()];
    let made = 0;
    return (of3) => {
      if (made !== fitted3) [fine, coarse, made] = [/* @__PURE__ */ new WeakMap(), /* @__PURE__ */ new WeakMap(), fitted3];
      const known3 = paint2.isCoarse ? coarse : fine;
      const was = known3.get(of3) ?? work(of3);
      known3.set(of3, was);
      return was;
    };
  };
  var COLLARED2 = [0, 24, COLLAR6];
  var isAtCollar = (view = COLLARED2) => view[2] >= COLLAR6 - 2 && view[2] <= COLLAR6;
  var between2 = (views) => views.reduce((one, other3) => one === void 0 || other3 === void 0 ? one ?? other3 : [Math.max(one[0], other3[0]), Math.min(one[1], other3[1]), Math.min(one[2], other3[2]), Math.max(one[3] ?? 0, other3[3] ?? 0)], void 0);
  var APART3 = 14;
  var spanOf3 = once2((face2) => {
    const pieces = piecesOf3((x, y) => face2(x, y, APART3));
    return [Math.min(...pieces.map(([x]) => x)), Math.min(6, Math.max(...pieces.map(([x, , w]) => x + w)) - APART3)];
  });
  var beardOf2 = once2((face2) => Math.max(...piecesOf3((x, y) => face2(x, y, APART3)).map(([, y, , h]) => y + h)));
  var staysOn2 = (face2, left, gap3) => {
    if (paint2.turned !== 0) return left;
    const [before, after] = spanOf3(face2);
    const side = paint2.head[0];
    return Math.max(side - before, Math.min(side + 24 + paint2.wider - gap3 - after, left));
  };
  var piecesHeld = once2((extra) => piecesOf3((x, y) => extra.over?.(x + 2, y, y)));
  var hatOf4 = once2(({ draw: draw3 }) => piecesOf3(draw3));
  var hoodOf2 = once2((garment) => piecesOf3((x, y) => garment.body(x, y, 16)).filter(([, y]) => y < 0));
  var fitOf2 = (hasHat) => once2((look) => {
    const { clothes: clothes5 = "", accessory = "", hat: under = "" } = look;
    const garment = paint2.isCoarse ? void 0 : find3(WARDROBE2.clothes, look.clothes);
    const extra = paint2.isCoarse ? void 0 : find3(WARDROBE2.accessory, look.accessory);
    const hat5 = !hasHat ? void 0 : find3(paint2.isCoarse ? CAPS : WARDROBE2.hat, look.hat);
    const line3 = lineAround2(accessory, clothes5, hat5 && under);
    const view = between2([garment && (garment.view ?? COLLARED2), extra?.view, hat5?.view]);
    const reaches4 = extra?.mouth ?? view?.[2];
    const mouth = reaches4 === Infinity ? void 0 : reaches4;
    const its = hat5 === void 0 ? [] : hatOf4(hat5);
    const all3 = [...its, ...garment === void 0 ? [] : hoodOf2(garment)];
    const holds3 = extra?.over === void 0 ? [] : piecesOf3((x, y) => extra.over?.(x, y, y + 8));
    return {
      garment,
      extra,
      hat: hat5,
      line: line3,
      view,
      mouth,
      // Up above a collar there is no room for his mouth under what is on his face, nor in his beard under the rim of a helmet, so that stays shut.
      isCovered: extra?.isSealed === true || mouth !== void 0 && (extra?.isOnMouth === true || mouth > (hat5?.view?.[2] ?? Infinity)),
      isSealed: extra?.isSealed === true || hat5?.isSealed === true,
      its,
      held: reach3(holds3) > 0 ? (from, to) => reach3(holds3, from, to) : void 0,
      tall: reach3(its),
      low: Math.max(0, ...its.map(([, y, , h]) => y + h)),
      top: all3.length === 0 ? void 0 : { tall: reach3(all3), over: (from, to) => reach3(all3, from, to), isOnEars: hat5?.isSealed === true || its.some(([x, y, , h]) => x < 0 && y + h > 3) }
    };
  });
  var [hatted2, hatless2] = [fitOf2(true), fitOf2(false)];
  var sleeves2 = [];
  var shoulders2;
  var dress2 = (look = NOTHING2, cap3 = 0) => {
    for (const key3 in dressed3) delete dressed3[key3];
    paint2.isLetGo = false;
    sleeves2 = [];
    shoulders2 = void 0;
    if (isSameLook2(look, NOTHING2)) return;
    const hasNightcap = look.hat === "nightcap";
    const gone = hasNightcap ? 0 : Math.min(1, cap3 / 0.8);
    const { garment, extra, hat: hat5, line: line3, view, mouth, isCovered, isSealed, its, held, tall, low, top } = (gone < 1 ? hatted2 : hatless2)(look);
    Object.assign(dressed3, { isCovered, isSealed, isTied: extra?.isTied === true, hasNightcap, ...view && { view }, ...mouth !== void 0 && { mouth }, ...held && { held }, ...paint2.isCoarse && look.hat !== void 0 && Object.hasOwn(CAPS, look.hat) && { isTakenOff: true, ...cap3 < OFF_BY && { cap: CAPS[look.hat]?.tall } } });
    let floor;
    dressed3.arm = (x, y, isRight) => {
      const { length } = paint2.parts;
      if (!isRight) floor = y;
      garment?.arm?.(x, y, isRight);
      if (paint2.parts.length > length) sleeves2.push([length, paint2.parts.length - length]);
    };
    dressed3.hang = (x, y, isRight) => drawnBy2(() => garment?.arm?.(20, 20, isRight)).forEach(([left, top2, w, h, color]) => put2(x + half5((top2 - 20) * 1.25), y + (isRight ? left - 21 : 24 - left - w), half5(h * 1.25), w, color));
    const { face: face2, over } = extra ?? {};
    if (face2 !== void 0) {
      dressed3.beard = beardOf2(face2);
      dressed3.face = (left, y, gap3) => {
        const apart = Number.isInteger(gap3) ? gap3 : Math.round(left + gap3) - Math.round(left);
        lined2(() => face2(staysOn2(face2, Math.round(left), apart), Math.round(y), apart), line3);
      };
    }
    if (over !== void 0 && extra?.isHeld !== true) dressed3.over = () => over(paint2.head[0], paint2.head[1], floor ?? paint2.head[1] + 8);
    if (over !== void 0 && extra?.isHeld === true) {
      const arm = () => [paint2.head[0] - 2, floor ?? paint2.head[1] + 8];
      dressed3.over = () => {
        if (paint2.isAside !== true && paint2.isLetGo !== true) over(arm()[0] + 2, paint2.head[1], arm()[1]);
      };
      dressed3.hold = (x, y) => {
        if (paint2.isLetGo !== true) over(x + 4, paint2.head[1], y - paint2.shrug);
      };
      dressed3.falls = (u, at5, from = arm()) => tipping(piecesHeld(extra), u, from, at5);
    }
    const draw3 = (x, y) => {
      if (hat5 === void 0 || hat5.tall !== void 0 && dressed3.cap === void 0) return;
      if (dressed3.cap !== void 0) {
        const [left, high] = settled(x, y);
        if (high < y) put2(left, high, 24, y - high, CLAY2);
        return hat5.draw(left, high - STEP * Math.round(ease3(cap3, 0, OFF_BY) * (high + half5(paint2.drop)) / STEP));
      }
      const room = y + half5(paint2.drop);
      if (gone > 0) {
        within2(x - 12, y - HEIGHT2, x + 36, y, () => hat5.draw(x, y + Math.round(tall * gone)));
        within2(x - 12, y, x + 36, y + Math.round(low * (1 - gone)), () => hat5.draw(x, y));
      } else if (room < tall) squash2(x, y, its, room);
      else hat5.draw(x, y);
    };
    if (top !== void 0) dressed3.hat = { x: 0, y: 0, draw: draw3, ...top };
    dressed3.body = (x, y, h) => {
      const left = x + half5(paint2.origin);
      shoulders2 = [y + COLLAR6 + half5(paint2.drop), left, left + 24 + paint2.wider];
      if (paint2.lid !== void 0) floor = paint2.lid;
      const under = (begins, draw4) => {
        if (paint2.sunk === void 0 || begins === void 0 || !isAtCollar(begins)) return draw4(y, h);
        const [collar, down] = paint2.sunk;
        const slips = collar - y - COLLAR6;
        within2(-WIDTH2, collar - Math.round((COLLAR6 - begins[2]) * (1 - down)), 2 * WIDTH2, HEIGHT2, () => draw4(y + slips + Math.round((COLLAR6 - begins[2]) * down), h - slips));
      };
      if (garment !== void 0) cutFor2(x, () => under(garment.view ?? COLLARED2, (at5, high) => garment.body(x, at5, high)));
      if (extra?.body !== void 0) cutFor2(x, () => under(extra.view, (at5, high) => lined2(() => extra.body?.(x, at5, high), line3)));
      const on = x + Math.round(paint2.wider / 2);
      if (dressed3.hat !== void 0) Object.assign(dressed3.hat, { x: on, y });
      draw3(on, y);
      dressed3.over?.();
    };
  };
  var sew2 = () => {
    if (shoulders2 === void 0) return;
    const [high, left, right] = shoulders2;
    for (const [at5, count] of sleeves2.reverse()) {
      const [x, y, w, h, color] = paint2.parts[at5] ?? [0, HEIGHT2, 0, 0, CLAY2];
      const from = Math.max(x < left ? x : right, 0);
      const wide = (x < left ? left : x + w) - from;
      const long = Math.min(HEIGHT2, high) - (y + h);
      if (long <= 0 || wide <= 0) continue;
      const more = [[from, y + h, wide, long, color]];
      const white = paint2.parts.slice(at5, at5 + count).find((part) => part[4] === PAPER2);
      if (color === LINE3 && white !== void 0) more.push([from + (x < left ? 0.5 : 0), y + h - 0.5, wide - 0.5, long + 0.5, PAPER2]);
      const [stripe, next2] = paint2.parts.slice(at5, at5 + count).filter((part) => part[2] === w && part[3] === 1);
      if (stripe !== void 0 && next2 !== void 0 && next2[1] > stripe[1]) {
        const apart = next2[1] - stripe[1];
        for (let row2 = next2[1] + apart; row2 < y + h + long; row2 += apart) if (row2 >= y + h) more.push([from, row2, wide, 1, stripe[4]]);
      }
      paint2.parts.splice(at5 + count, 0, ...more);
    }
    sleeves2 = [];
  };

  // vendor/busy-clawd/hooks/arrivals.ts
  var arc3 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var along2 = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  var tallest2 = () => dressed3.hat?.tall ?? 0;
  var hidden2 = () => 20 + tallest2();
  var him3 = ({ down = 0, squash: squash3 = 0, arms = 0, wave: wave5 = 0, look = "open", ex = 0, ey = 0 } = {}) => {
    paint2.drop += down;
    legs2(12, 44);
    stub2(8, 36 - arms + squash3);
    stub2(35, 36 - arms - wave5 + squash3, true);
    body2(12, 28 + squash3, 16 - squash3);
    eyes2(16 + ex, 32 + squash3 + ey, look, 14);
    paint2.drop -= down;
  };
  var popsUp2 = (t) => ({ down: hidden2() * (1 - ease3(t, 0, 7)) - 4 * arc3(t, 5, 13), squash: 3 * arc3(t, 12, 18) });
  var PEEKING2 = 11;
  var climbsUp2 = (t) => {
    const grip = 3 * ease3(t, 0, 4) * (1 - along2(t, 33, 36));
    if (t >= 9) {
      const hop = 3 * arc3(t, 34, 43);
      const down = t < 32 ? hidden2() - (hidden2() - PEEKING2) * ease3(t, 9, 14) : PEEKING2 * (1 - ease3(t, 32, 39)) - hop;
      const squash3 = 3 * arc3(t, 42, 49) + 1.5 * arc3(t, 28, 33);
      const [ex, look] = [t >= 16 && t < 22 ? -3 : t >= 24 && t < 30 ? 3 : 0, t >= 22 && t < 24 ? "shut" : "open"];
      if (t > 33) him3({ down, squash: squash3, arms: hop, ex, look });
      else {
        paint2.drop += down;
        body2(12, 28 + squash3, 16 - squash3);
        eyes2(16 + ex, 32 + squash3, look, 14);
        paint2.drop -= down;
      }
    }
    if (grip > 0) [6, 37].forEach((x) => r2(x, 48 - grip, 5, 3, HAND2));
  };
  var dropsIn2 = (t) => {
    him3({ down: t < 9 ? -50 * (1 - along2(t, 0, 9) ** 2) : -5 * arc3(t, 14, 22), squash: 6 * arc3(t, 8, 15) + 2.5 * arc3(t, 21, 27), arms: t < 9 ? 5 : 0, look: t >= 9 && t < 15 ? "shut" : "open" });
    const late2 = t - 9;
    if (late2 < 0 || late2 > 7) return;
    for (const side of [-1, 1]) {
      r2(24 + side * (17 + late2 * 1.3) - 1, 46 - late2 * 0.35, late2 < 3 ? 2 : 1, late2 < 3 ? 2 : 1, LINE3);
      r2(24 + side * (14 + late2 * 0.7) - 1, 44 - late2 * 0.7, 1, 1, LINE3);
    }
  };
  var switchesOn2 = (t) => {
    if (t < 8) {
      const wide = 2 + 30 * ease3(t, 2, 7);
      return r2(24 - wide / 2, 36, wide, 1, PAPER2);
    }
    const open = ease3(t, 8, 14);
    const [top, low] = [36 - (8 + tallest2()) * open, 37 + 11 * open];
    within2(-12, top, 84, low, () => him3({ look: t < 21 || t >= 25 && t < 27 ? "shut" : "open" }));
    if (open < 1) [top, low - 1].forEach((y) => r2(8, y, 32, 1, PAPER2));
  };
  var comesInALift2 = (t) => {
    const up = ease3(t, 0, 12) * (1 - ease3(t, 44, 56));
    const [low, open] = [44 * (1 - up), ease3(t, 18, 27)];
    const lift3 = (draw3) => {
      paint2.drop += low;
      draw3();
      paint2.drop -= low;
    };
    lift3(() => {
      r2(2, 4, 44, 44, GRAY2);
      r2(5, 9, 38, 39, INK2);
      r2(20, paint2.isCoarse ? 4 : 5, 8, paint2.isCoarse ? 5 : 2, t < 13 ? RED2 : GREEN2);
    });
    const door = Math.round(19 * (1 - open));
    if (door === 0) him3({ look: t >= 29 && t < 31 ? "shut" : "open", arms: 4 * arc3(t, 32, 42) });
    else within2(5 + door, -20, 43 - door, 60, () => him3());
    if (door > 0) {
      lift3(() => {
        r2(5, 9, door, 39, PALE3);
        r2(43 - door, 9, door, 39, PALE3);
        if (door > 2) [4 + door, 43 - door].forEach((x) => r2(x, 9, 1, 39, LINE3));
      });
    }
  };
  var popsUpAndWaves2 = (t) => {
    const up = ease3(t, 13, 17) * (1 - ease3(t, 34, 38));
    him3({ ...popsUp2(t), wave: up * (9 + 1.5 * Math.sin((t - 15) * 0.9)), look: up > 0.5 ? "happy" : "open" });
  };
  var springsUp2 = (t) => {
    const x = paint2.isCoarse && t >= 33.75 ? 0 : (hidden2() + 1) * Math.exp(-t / 12) * Math.cos(Math.PI * t / 7.5);
    const up = x < 0 ? Math.min(11, -x) : 0;
    if (up > 1) for (let y = 0; y < up + 1; y += 2) r2(19 + y / 2 % 2 * 2, 47 - y, 8, 1, y % 4 === 0 ? GRAY2 : LINE3);
    him3({ down: t <= 7 && x > 0 ? x : -up, squash: t > 7 && x > 0 ? Math.min(6, x) : 0, arms: Math.min(6, up * 0.8), look: up > 5 ? "happy" : "open" });
  };
  var sprouts2 = (t) => {
    const down = hidden2() * (1 - ease3(t, 22, 31)) - 3 * arc3(t, 28, 38);
    const squash3 = 2.5 * arc3(t, 37, 43);
    const small3 = 1 - ease3(t, 47, 53);
    if (t > 21) him3({ down, squash: squash3, ey: t > 38 && t < 47 ? -2 : 0, look: t > 45 && t < 48 ? "shut" : "open" });
    const foot2 = t > 21 ? Math.min(48, 28 + squash3 - tallest2() + down) : 48;
    const tall = 7 * ease3(t, 0, 7) * small3;
    if (tall < 1) return;
    const sway = t > 12 && t < 23 ? Math.round(Math.sin(t * 0.9) * 1.2) : 0;
    r2(23, foot2 - tall, 2, tall, GREEN2);
    const wide = Math.round(5 * ease3(t, 6, 12) * small3);
    if (wide < 1) return;
    r2(23 - wide + sway, foot2 - tall - 1, wide, 2, MINT2);
    r2(25 + sway, foot2 - tall - 2, wide, 2, GREEN2);
    if (wide > 3 && !paint2.isCoarse) {
      r2(22 - wide + sway, foot2 - tall - 2, 2, 2, MINT2);
      r2(24 + wide + sway, foot2 - tall - 3, 2, 2, GREEN2);
    }
  };
  var SLABS2 = [[44, 48], [40, 44], [36, 40], [32, 36], [-20, 32]];
  var buildsUp2 = (t) => {
    if (t >= 27) return him3({ squash: paint2.isCoarse ? 0 : 2 * arc3(t, 31, 37), look: t < 31 ? "shut" : "open" });
    SLABS2.forEach(([top, low], i) => {
      const near3 = along2(t, i * 5, i * 5 + 4);
      if (near3 === 0) return;
      const off = Math.round(-8 * (1 - near3 * near3));
      paint2.drop += off;
      within2(-12, top, 84, low, () => him3({ look: "shut" }));
      paint2.drop -= off;
    });
  };
  var BOX3 = { side: "#c49a66", lid: "#a5784a", print: "#8f6a41" };
  var isDelivered2 = (t) => {
    const up = 18 * ease3(t, 0, 7) * (1 - ease3(t, 42, 51));
    const rim2 = 48 - up;
    if (t >= 22) {
      const down = Math.round(hidden2() * (1 - ease3(t, 22, 29)) - 9 * ease3(t, 26, 30) * (1 - ease3(t, 42, 50)));
      const how = { down, squash: 2 * arc3(t, 29, 35) + 2 * arc3(t, 49, 55), look: t < 40 ? "happy" : "open" };
      if (up === 0) him3(how);
      else {
        within2(-12, -40, 84, Math.round(rim2) - down, () => him3(how));
        dress2();
      }
    }
    if (up === 0) return;
    const shake = t > 9 && t < 20 ? Math.round(Math.sin(t * 1.7) * 1.4) : 0;
    if (t >= 21) [3, 38].forEach((x) => r2(x, rim2 - 1, 7, 2, BOX3.lid));
    else r2(9 + shake, rim2 - 1, 30, 1, BOX3.lid);
    r2(10 + shake, rim2, 28, up, BOX3.side);
    r2(10 + shake, rim2, 28, 2, BOX3.lid);
    r2(22 + shake, rim2, 4, 7, PAPER2);
    r2(14 + shake, rim2 + 11, 5, 1, BOX3.print);
    r2(14 + shake, rim2 + 13, 3, 1, BOX3.print);
  };
  var LONG2 = 0.4;
  var ARRIVE2 = {
    id: "arrive",
    title: "Turning up",
    when: "When a session starts, or is switched on again",
    mayBeNone: true,
    without: "He is simply there.",
    turns: [
      { id: "climb", name: "Climbs up", lasts: 51, draw: climbsUp2 },
      { id: "drop", name: "Drops in", lasts: 29, still: 11, draw: dropsIn2 },
      { id: "switch", name: "Switches on", lasts: 30, still: 11, draw: switchesOn2 },
      { id: "lift", name: "Comes up in a lift", lasts: 58, still: 24, share: LONG2, draw: comesInALift2 },
      { id: "wave", name: "Pops up and waves", lasts: 40, still: 23, draw: popsUpAndWaves2 },
      { id: "spring", name: "Springs up", lasts: 44, still: 8, draw: springsUp2 },
      { id: "sprout", name: "Sprouts", lasts: 55, still: 34, share: LONG2, draw: sprouts2 },
      { id: "build", name: "Builds up", lasts: 39, still: 17, draw: buildsUp2 },
      { id: "parcel", name: "Is delivered", lasts: 57, still: 32, share: LONG2, draw: isDelivered2 }
    ]
  };
  var ARRIVALS2 = ARRIVE2.turns;
  var nextArrival2 = (last2, chosen = {}) => pickPlace2(ARRIVE2, chosen, typeof last2 === "number" ? ARRIVALS2[last2]?.id : String(last2));
  var arrive3 = (which, t) => ARRIVALS2[which]?.draw(t);

  // vendor/busy-clawd/hooks/idles.ts
  var OWN2 = 20;
  var PINK2 = "#ee8fb4";
  var during3 = (t, from, to, soft3 = 4) => ease3(t, from, from + soft3) - ease3(t, to - soft3, to);
  var wave3 = (t, period) => Math.sin(t / period * Math.PI * 2);
  var isIn3 = (t, from, to) => t >= from && t < to;
  var him4 = ({ look = "open", ex = 0, ey = 0, left = 0, right = 0, squash: squash3 = 0, lean = 0, dx = 0, feet = [0, 0, 0, 0], slid = [0, 0, 0, 0], shoe, flat = 0, mouth } = {}) => {
    const { into: into2 } = paint2;
    const at5 = (dx + lean) * into2;
    const give = Math.round(squash3 * into2);
    const first = paint2.parts.length;
    [2, 6, 16, 20].forEach((q3, i) => {
      const x = 12 + dx * into2 + q3 + Math.round((slid[i] ?? 0) * into2);
      const up = Math.round((feet[i] ?? 0) * into2);
      if (paint2.isCoarse) return up < 2 ? r2(12 + at5 + q3, 43, 2, 5, CLAY2) : void 0;
      r2(x, 43, 2, 5 - up, CLAY2);
      shoe?.(x, up);
    });
    markJoint(first, "feet");
    const lies2 = flat * into2;
    const to = (stands, down) => stands + (down - stands) * lies2;
    const top = Math.round(to(28 + give, 40));
    if (lies2 > 0.5) [41, 45].forEach((y) => r2(36 + at5, y, (lies2 - 0.5) * 12, 2, CLAY2));
    stub2(8 + at5, to(36 - left * into2 + give, 44));
    stub2(to(35, 29) + at5, to(36 - right * into2 + give, 44), true);
    body2(12 + at5, top, Math.round(to(44, 48)) - top);
    if (mouth !== void 0 && dressed3.isCovered !== true) {
      const [size, y] = mouth;
      r2(24 - size / 2, dressed3.mouth === void 0 ? y : 28 + give + dressed3.mouth - size, size, size, INK2);
    }
    if (look !== "none" && !(paint2.isCoarse && lies2 > 0.5 && look === "shut")) eyes2(16 + at5 + (paint2.isCoarse ? Math.max(-2, Math.min(2, ex)) : ex) * into2, top + 4 - Math.round(2 * lies2) + ey * into2, into2 < 0.5 ? "open" : look, 14);
  };
  var thing2 = (draw3, away = 24) => {
    const { drop } = paint2;
    paint2.drop += away * (1 - paint2.into);
    draw3();
    paint2.drop = drop;
  };
  var [HELD, SIPS_BY] = [38, 14];
  var COCOA = "#6b4431";
  var [SPINE, STICK] = ["#3f7fc4", "#a8703f"];
  var GROWS = [[".g."], [".g.", ".g."], [".g.", "ggg"], [".y.", ".g.", "ggg"], [".y.", "yyy", ".g.", "ggg"], ["y.y", "yyy", ".g.", "ggg"]];
  var bigMug = (x, y) => {
    const sip = (HELD - x) / SIPS_BY;
    const inks3 = { c: COCOA, p: PALE3, n: GRAY2 };
    if (sip < 0.15) return dotted(40, y - 3, ["cccc.", "ppppn", "pppp."], inks3);
    if (sip < 0.6) return dotted(STEP * Math.round((38 - 20 * sip) / STEP), 40, ["cccc", "pppp"], inks3);
    dotted(20, 36, [sip < 0.85 ? "cccc" : "pppp", "pppp"], inks3);
  };
  var landsOn = (from, to) => {
    const tall = dressed3.hat?.over(from, to) ?? 0;
    return dressed3.cap === void 0 || tall === 0 ? tall : tall + STEP;
  };
  var mug2 = (x, y, t) => {
    if (paint2.isCoarse) return bigMug(x, y);
    times2(2, (i) => {
      const u = (t + i * 8) % 16;
      if (u < 13 && y < 44) r2(x + 1 + i * 2, y - 2 - u / 4, 1, 1, LINE3);
    });
    const [left, top] = [Math.round(x), Math.round(y)];
    edge2(left, top, 5, 5);
    edge2(left + 5, top + 1, 1, 3);
    r2(x, y, 5, 5, PAPER2);
    r2(x, y + 2, 5, 1, RED2);
    r2(x + 5, y + 1, 1, 3, PAPER2);
    hand2(x + 5, y + 1);
  };
  var note2 = (x, y, isWhole3) => {
    r2(x, y + 4, 3, 2, LINE3);
    if (!isWhole3) return;
    r2(x + 2, y, 1, 5, LINE3);
    r2(x + 3, y, 2, 1, LINE3);
  };
  var [SHELL, CUSHION] = ["#3d8bfd", "#1f4e9e"];
  var TUNE = [".####", ".#..#", "##.##"];
  var DRIFTS = 24;
  var drifts = (u) => {
    if (u <= 0 || u >= DRIFTS || paint2.into < 1) return;
    const [left, top] = [48 + 2 * Math.round(u / 5 + wave3(u, 12)), 24 - STEP * Math.round(6 * u / DRIFTS)];
    const rows2 = Math.min(u, DRIFTS - u) < 1.5 ? 2 : TUNE.length;
    TUNE.forEach((row2, j) => {
      if (j >= TUNE.length - rows2) for (const run2 of row2.matchAll(/#+/g)) r2(left + run2.index * 2, top + j * STEP, run2[0].length * 2, STEP, SHELL);
    });
  };
  var headphones = (x, y, up, closes) => {
    const top = y + STEP + STEP * Math.round((HEIGHT2 - y - STEP) * (1 - up) / STEP);
    [[x - 4, x - 8], [x + 24, x + 28]].forEach(([inner, outer]) => {
      r2(inner, top, 4, 3 * STEP, CUSHION);
      r2(outer, top, 4, 3 * STEP, SHELL);
    });
    if (closes <= 0) return;
    if (dressed3.hat !== void 0) return [x, x + 20].forEach((q3) => r2(q3, y, 4, STEP, SHELL));
    const long = 2 + 4 * Math.round(3 * Math.min(1, closes));
    [x - 4, x + 24].forEach((q3) => r2(q3, y, 4, STEP, SHELL));
    r2(x - 2, y - STEP, long, STEP, SHELL);
    r2(x + 26 - long, y - STEP, long, STEP, SHELL);
  };
  var listens = (t) => {
    const on = during3(t, 2.5, 80.5, 6) * paint2.into;
    const nods2 = isIn3(t, 9, 73) && paint2.into === 1 && wave3(t - 9, 7) > 0.2;
    const down = nods2 ? STEP : 0;
    lettingGo(during3(t, 0, 84, 4) * paint2.into, BESIDE_HIM, () => {
      him4({ look: "none", squash: down });
      if (isIn3(t, 8, 75)) eyes2(17, 32 + down, "shut", 12);
      else eyes2(16, 32 + down, "open", 14);
    });
    const [x, y] = paint2.head;
    headphones(x, y, Math.min(1, on / 0.8), (on - 0.8) / 0.2);
    [10, 29, 48].forEach((from) => drifts(t - from));
  };
  var turnedFace2 = (x, left, y, gap3) => {
    const { turned } = paint2;
    within2(x, 0, x + 24, 48, () => dressed3.face?.(left + turned, y, gap3));
    const [from, to] = dressed3.view ?? [0, 24];
    [left, left + gap3].forEach((eye) => {
      const at5 = eye + turned;
      if (at5 >= x + Math.max(1, from) && at5 <= x - 2 + Math.min(23, to)) r2(at5, y, 2, 4, INK2);
    });
  };
  var turning2 = (slide, pose = {}) => {
    const dx = Math.round((pose.dx ?? 0) * paint2.into);
    const high = 32 + Math.round((pose.squash ?? 0) * paint2.into);
    paint2.turned = Math.round(slide);
    him4({ ...pose, look: "none" });
    turnedFace2(12 + dx, 16 + dx, high, 14);
    paint2.turned = 0;
  };
  var roomFor = (free) => free > 0 && hasNote() ? Math.max(1, free - OWN2) : free;
  var walking3 = (t, isWalking) => {
    const up = (side) => isWalking && Math.floor(t / 2) % 2 === side ? 2 : 0;
    return [up(0), up(1), up(0), up(1)];
  };
  var [SETS_OFF2, IS_BACK2] = [12, 85];
  var GLIDES2 = 0.78;
  var crossings2 = (free) => free > 0 ? 2 : 6;
  var crossing2 = (t, free) => {
    const all3 = Math.max(0, Math.min(IS_BACK2 - SETS_OFF2, t - SETS_OFF2)) / (IS_BACK2 - SETS_OFF2) * crossings2(free);
    const n = Math.min(crossings2(free) - 1, Math.floor(all3));
    return [n, all3 - n];
  };
  var moonwalkAt2 = (t, free) => {
    const [n, p2] = crossing2(t, free);
    const gone = ease3(p2, 0, GLIDES2);
    return -(free > 0 ? Math.min(140, 12 + free) : 7) * (n % 2 === 0 ? gone : 1 - gone);
  };
  var twinkle2 = (x, y, isBig) => {
    r2(x, y, 1, 1, PAPER2);
    if (!isBig) return;
    r2(x - 2, y, 2, 1, GOLD2);
    r2(x + 1, y, 2, 1, GOLD2);
    r2(x, y - 2, 1, 2, GOLD2);
    r2(x, y + 1, 1, 2, GOLD2);
  };
  var [FELT2, BAND] = ["#4a4a52", "#34343c"];
  var COARSE_FEDORA = ["...ffffffff...", "...wwwwwwww...", "ffffffffffffff"];
  var fedora2 = (x, y) => {
    if (paint2.isCoarse) return dotted(STEP * Math.round(x / STEP) - 2, y - STEP * COARSE_FEDORA.length, COARSE_FEDORA, { f: "#6d6d78", w: PAPER2 });
    r2(x + 5, y - 7, 6, 1, FELT2);
    r2(x + 13, y - 7, 6, 1, FELT2);
    r2(x + 4, y - 6, 16, 5, FELT2);
    r2(x + 11, y - 6, 2, 1, BAND);
    r2(x + 4, y - 3, 16, 2, BAND);
    r2(x - 2, y - 1, 28, 2, FELT2);
    put2(x - 2, y - 1, 6, 0.5, GRAY2);
    put2(x + 20, y - 1, 6, 0.5, GRAY2);
  };
  var moonwalk2 = (t, there) => {
    const free = roomFor(there);
    const dx = moonwalkAt2(t, free);
    const [n, p2] = crossing2(t, free);
    const isOff = isIn3(t, SETS_OFF2, IS_BACK2);
    const isGliding = isOff && p2 < GLIDES2;
    const faces = n % 2 === 0 ? 1 : -1;
    const has = during3(t, 2, 108, 5) * paint2.into;
    const steps2 = Math.abs(dx) / (free > 0 ? 9 : 3);
    const slides = Math.floor(steps2) % 2;
    const by = steps2 % 1 < 0.5 ? 1 : -1;
    const foot2 = (side) => isGliding ? faces * (side === slides ? by : -by) : 0;
    const onToe = (side) => isGliding && side !== slides ? 1 : 0;
    const pose = during3(t, IS_BACK2, 110, 6);
    const right = 9 * pose;
    const squash3 = -2 * pose;
    const lean = isGliding ? faces * during3(p2, 0, GLIDES2, 0.12) : 0;
    const it = {
      dx,
      lean,
      right,
      squash: squash3,
      ex: isGliding ? 3 * faces : 0,
      ey: isIn3(t, 3, 11) ? 3 : 0,
      look: pose > 0.35 ? "happy" : "open",
      feet: pose > 0.6 ? [1, 1, 1, 1] : [0, 1, 0, 1].map((side) => onToe(side) * (paint2.isCoarse ? 2 : 1)),
      slid: [foot2(0), foot2(1), foot2(0), foot2(1)],
      shoe: (x2, up) => {
        const high2 = Math.round(3 * has);
        if (high2 === 0) return;
        const toe = faces > 0 ? x2 : x2 - 1;
        if (high2 === 3) r2(x2, 45 - up, 2, 1, PAPER2);
        r2(x2, 48 - Math.min(2, high2) - up, 2, 2, GRAY2);
        r2(toe, 47, 3, 1, INK2);
        if (high2 === 3) r2(faces > 0 ? x2 + 2 : x2 - 1, 46, 1, 1, PALE3);
      }
    };
    const high = 30 * Math.max(0, 1 - (t - 1) / 10, (t - 96) / 10);
    const gone = Math.acos(2 * paint2.into - 1) / Math.PI;
    const isBehind = gone > 0 && high <= 10;
    const wear2 = () => {
      if (dressed3.hat !== void 0 || high >= 30) return;
      const over = (dx + lean) * paint2.into;
      fedora2(12 + (paint2.isCoarse ? over : Math.round(over)), 28 + Math.round(squash3 * paint2.into - high + (isBehind ? high + 9 : high - 30) * gone));
    };
    if (isBehind) wear2();
    const spin = isOff && free > 0 && p2 >= GLIDES2 ? (p2 - GLIDES2) / (1 - GLIDES2) : 0;
    if (spin > 0) turning2((spin < 0.5 ? spin * 48 : (spin - 1) * 48) * faces * paint2.into, it);
    else him4(it);
    if (!isBehind) wear2();
    const wide = Math.round(4 * has);
    if (wide === 0) return;
    if (paint2.isCoarse) return dotted(paint2.arms[1][0] + 1, paint2.arms[1][1], ["ww"], { w: PAPER2 });
    const { into: into2 } = paint2;
    const x = 41 - wide + Math.round((dx + lean) * into2);
    const y = 36 - Math.round(right * into2) + Math.round(squash3 * into2);
    edge2(x, y - 1, wide, 5);
    r2(x, y - 1, wide, 5, PAPER2);
    if (wide < 4) return;
    const glint2 = Math.floor(t / 2);
    r2(x + pick3([0, 2, 1, 3], glint2), y + pick3([0, 2, 3, 1], glint2), 1, 1, BLUE2);
    r2(x + pick3([3, 1, 2, 0], glint2), y + pick3([2, 0, 1, 3], glint2), 1, 1, GOLD2);
    if (into2 === 1 && (isIn3(t, 8, 11) || isIn3(t, 92, 96))) twinkle2(x + 3, y - 3, isIn3(t, 9, 10) || isIn3(t, 93, 95));
  };
  var [TRIPS2, LANDS4, GETS_UP2, GOES_HOME2] = [23, 32, 43, 80];
  var tripsFrom2 = (free) => free > 0 ? 2 : 15;
  var tripAt2 = (t, free) => {
    const from = tripsFrom2(free);
    const far = free > 0 ? Math.min(70, 1 + free) : 4;
    const lurch = (free > 0 ? 8 : 5) * (1 - (1 - Math.max(0, Math.min(1, (t - TRIPS2) / 7))) ** 2);
    const walked = 1 - (1 - Math.min(1, Math.max(0, t - from) / (TRIPS2 - from))) ** 1.2;
    return -(far * walked + lurch) * (1 - ease3(t, GOES_HOME2, 107));
  };
  var flatAt2 = (t) => {
    const fall = Math.max(0, Math.min(1, (t - LANDS4 + 4) / 4)) ** 2;
    const bounce = isIn3(t, LANDS4, LANDS4 + 3) ? 0.2 * Math.sin((t - LANDS4) / 3 * Math.PI) : 0;
    return (fall - bounce) * (1 - ease3(t, GETS_UP2, GETS_UP2 + 7));
  };
  var trip2 = (t, there) => {
    const free = roomFor(there);
    const dx = tripAt2(t, free);
    const isStumbling = isIn3(t, TRIPS2, LANDS4 - 2);
    const over = ease3(t, TRIPS2 - 1, TRIPS2 + 3) - ease3(t, LANDS4 - 3, LANDS4);
    const flail = isStumbling ? 3 * wave3(t, 2.5) * over : 0;
    const ex = isIn3(t, 1, TRIPS2) ? -3 : isIn3(t, 54, 60) ? -3 : isIn3(t, 61, 67) ? 3 : isIn3(t, 69, 75) ? 3 : isIn3(t, GOES_HOME2 - 1, 107) ? 3 : 0;
    if (t >= GOES_HOME2) {
      ;
      [80, 91].forEach((from, i) => {
        const u = t - from;
        if (u > 0 && u < 14 && paint2.into > 0.5) note2(41 + dx * paint2.into + i * 2 + wave3(u, 9), 29 - u * 0.7, u > 1.5 && u < 12.5 && paint2.into === 1);
      });
    }
    const gone = Math.min((t - (hasNote() ? TRIPS2 : LANDS4 - 2)) / FALLS2, 1 - ease3(t, GETS_UP2 + 2, GETS_UP2 + 7));
    lettingGo(gone * paint2.into, 10 + dx * paint2.into, () => him4({
      dx,
      ex,
      ey: isStumbling ? paint2.isCoarse ? 0 : 2 : isIn3(t, 69, 75) ? 3 : isIn3(t, 81, 105) ? -1 : 0,
      // He lies there for a moment before he opens his eyes.
      look: isIn3(t, LANDS4 - 1, GETS_UP2 - 4) || isIn3(t, 60, 61) || isIn3(t, 67, 69) ? "shut" : isIn3(t, 75, 79) ? "happy" : "open",
      lean: -3 * over,
      squash: 4 * over - 2 * during3(t, 49, 55, 2),
      left: 9 * over + flail,
      right: 9 * over - flail,
      slid: [0, 0, 0, isStumbling ? -1 : 0],
      feet: isStumbling ? [0, 0, 3 - Math.floor(t) % 2 * 2, 3] : walking3(t, isIn3(t, tripsFrom2(free), TRIPS2) || isIn3(t, 81, 106)),
      flat: flatAt2(t)
    }));
    if (isIn3(t, LANDS4, LANDS4 + 6) && paint2.into === 1) {
      const u = (t - LANDS4) / 6;
      const size = u > 0.6 ? 1 : 2;
      [[-1, 5, 3], [-1, 9, 7], [1, 5, 4], [1, 9, 8]].forEach(([side, out, up]) => r2(24 + dx + side * (19 + out * u * 0.4) - (side < 0 ? size : 0), 45 - up * Math.sin(u * 2.4), size, size, LINE3));
    }
  };
  var IDLES2 = [
    { id: "around", name: "Looks around", lasts: 36, still: 8, draw: (t) => him4({ ex: isIn3(t, 3, 13) ? -3 : isIn3(t, 17, 30) ? 3 : 0, look: isIn3(t, 14, 16) ? "shut" : "open" }) },
    { id: "box", name: "Looks at the message box", lasts: 30, draw: (t) => him4({ ey: 3 * during3(t, 2, 26), look: isIn3(t, 13, 15) ? "shut" : "open" }) },
    {
      id: "yawn",
      name: "Yawns",
      isInApp: true,
      lasts: 34,
      draw: (t) => {
        const open = during3(t, 4, 26, 7);
        him4({ look: open > 0.25 ? "shut" : "open", squash: -1.6 * open, left: 2 * open, right: 2 * open, mouth: [Math.round(open * paint2.into * 5), 37 - open * 1.5] });
      }
    },
    {
      id: "stretch",
      name: "Stretches",
      isInApp: true,
      lasts: 36,
      draw: (t) => {
        const up = during3(t, 3, 30, 8);
        him4({ look: up > 0.4 ? "shut" : "open", squash: -2.6 * up, left: 9 * up, right: 9 * up, lean: isIn3(t, 13, 21) ? wave3(t - 13, 8) : 0 });
      }
    },
    { id: "tap", name: "Taps his foot", lasts: 40, still: 18, draw: (t) => him4({ feet: [0, 0, 0, isIn3(t, 4, 36) && Math.floor(t / 2) % 2 === 1 ? 2 : 0], ex: isIn3(t, 12, 28) ? 2 : 0 }) },
    { id: "sway", name: "Sways", isInApp: true, lasts: 48, still: 18, draw: (t) => him4({ lean: 2 * wave3(t, 24), look: isIn3(t, 6, 42) ? "shut" : "open" }) },
    {
      id: "hum",
      name: "Hums a tune",
      isInApp: true,
      lasts: 56,
      still: 24,
      draw: (t) => {
        him4({ look: isIn3(t, 5, 50) ? "shut" : "open", squash: isIn3(t, 4, 50) ? Math.max(0, wave3(t, 6)) : 0 });
        [6, 20, 34].forEach((from, i) => {
          const u = t - from;
          if (u > 0 && u < 20 && paint2.into > 0.5) note2(41 + i * 3 + wave3(u, 12), 30 - u * 0.65, u > 1.5 && u < 18.5 && paint2.into === 1);
        });
      }
    },
    { id: "wave", name: "Waves", lasts: 30, still: 16, draw: (t) => him4({ look: isIn3(t, 4, 26) ? "happy" : "open", right: 7 * during3(t, 2, 27) + (isIn3(t, 6, 23) ? 2 * wave3(t, 5) : 0) }) },
    {
      id: "coffee",
      name: "Has a coffee",
      lasts: 80,
      draw: (t) => {
        const has = during3(t, 0, 78, 5);
        const sip = during3(t, 18, 34, 6) + during3(t, 50, 64, 6);
        him4({ look: sip > 0.7 ? "shut" : "open", right: sip - has });
        const x = HELD - sip * SIPS_BY;
        const y = 48 - has * 13 - sip;
        thing2(() => {
          mug2(x, y, t);
        });
      }
    },
    {
      id: "book",
      name: "Reads a little book",
      lasts: 100,
      draw: (t) => {
        const y = 49 - 9 * during3(t, 0, 98, 6);
        lettingGo(during3(t, 0, 98, 6) * paint2.into, BESIDE_HIM, () => him4({ ey: isIn3(t, 2, 96) && !paint2.isCoarse ? 1 : 0, ex: isIn3(t, 2, 96) ? Math.round(wave3(t, 26) * 2) : 0 }));
        if (paint2.isCoarse) {
          return thing2(() => {
            dotted(12, y, ["hhbbbssbbbhh", "..bbbssbbb.."], { b: BLUE2, s: SPINE, h: HAND2 });
            [34, 68].forEach((from) => {
              const u = (t - from) / 6;
              if (u > 0 && u < 1) dotted(24 - 4 * Math.min(1, 1.4 * u), y - STEP, ["pp"], { p: PALE3 });
            });
          });
        }
        thing2(() => {
          r2(15, y - 1, 18, 9, RED2);
          r2(16, y - 1, 7.6, 8, PAPER2);
          r2(25, y - 1, 8, 8, PAPER2);
          times2(3, (i) => {
            r2(17, y + 1 + i * 2, 5, 1, LINE3);
            r2(26, y + 1 + i * 2, pick3([5, 4, 5], i), 1, LINE3);
          });
          [34, 68].forEach((from) => {
            const u = ease3(t, from, from + 7);
            if (u > 0 && u < 1) r2(24 + Math.min(0, 8 - u * 16), y - 2, Math.abs(8 - u * 16), 9, PALE3);
          });
          hand2(12, y + 2);
          hand2(32, y + 2);
        });
      }
    },
    {
      id: "butterfly",
      name: "Meets a butterfly",
      lasts: 100,
      draw: (t) => {
        const come = ease3(t, 0, 34);
        const go = ease3(t, 66, 98);
        const flutter = 2 * (1 - during3(t, 30, 70));
        const tall = landsOn(9, 14);
        const x = 66 - come * 43 - go * 26 + wave3(t, 13) * flutter;
        const y = -7 + come * (31 - tall) - go * (33 - tall) + wave3(t, 9) * flutter;
        const isResting = come >= 1 && go <= 0 && paint2.into === 1;
        him4({ ex: isIn3(t, 1, 97) && x > 34 ? 3 : 0, ey: isIn3(t, 1, 97) ? -2 : 0, look: isIn3(t, 46, 60) ? "happy" : "open" });
        const wing = Math.floor((t + 9 * (1 - paint2.into)) / (isResting ? 6 : 1.5)) % 2 === 0 ? 2 : 1;
        if (paint2.isCoarse) {
          const isThere = come > 0.97 && go < 0.03;
          return thing2(() => isThere ? dotted(20, 20 - tall, [wing === 2 ? "b..b" : ".bb.", "bbbb"], { b: BLUE2 }) : dotted(x - 4, y, wing === 2 ? ["bb.bb", ".b.b."] : [".b.b.", "bb.bb"], { b: BLUE2 }), -30);
        }
        thing2(() => {
          r2(x - wing, y, wing, 3, BLUE2);
          r2(x + 1, y, wing, 3, BLUE2);
          r2(x, y, 1, 4, PALE3);
        }, -30);
      }
    },
    {
      id: "sit",
      name: "Sits down for a bit",
      lasts: 96,
      draw: (t) => {
        const down = Math.round(4 * during3(t, 2, 92, 7) * paint2.into);
        if (down === 0) return him4();
        legs2(12, 44);
        stub2(8, 35 + down);
        stub2(35, 35 + down, true);
        body2(12, Math.min(31, 28 + down), down === 4 ? 17 : 16);
        if (down === 4) {
          r2(14, 46, 5, 2, HAND2);
          r2(29, 46, 5, 2, HAND2);
        }
        eyes2(16 + (isIn3(t, 30, 50) ? -2 : isIn3(t, 58, 74) ? 2 : 0) * paint2.into, Math.min(35, 32 + down), "open", 14);
      }
    },
    {
      id: "stroll",
      name: "Goes for a little stroll",
      lasts: 84,
      still: 16,
      draw: (t) => {
        const way = hasNote() ? -1 : 1;
        const dx = way * (-12 * ease3(t, 2, 28) + 12 * ease3(t, 48, 74));
        const isWalking = isIn3(t, 3, 27) || isIn3(t, 49, 73);
        const step3 = paint2.into < 1 && dx !== 0 ? Math.floor(paint2.into * 8) % 2 : isWalking ? Math.floor(t / 2) % 2 : -1;
        const up = (side) => step3 === side ? 2 : 0;
        him4({ dx, ex: way * (isIn3(t, 1, 30) ? -3 : isIn3(t, 46, 75) ? 3 : 0), feet: [up(0), up(1), up(0), up(1)] });
      }
    },
    {
      id: "sneeze",
      name: "Sneezes",
      isInApp: true,
      lasts: 40,
      still: 21,
      draw: (t) => {
        const breath = ease3(t, 3, 17) - ease3(t, 17.5, 18.5);
        const burst2 = ease3(t, 17.5, 18.5) - ease3(t, 19, 23);
        him4({ look: isIn3(t, 7, 23) || isIn3(t, 28, 30) ? "shut" : "open", squash: -1.6 * breath + 3 * burst2, lean: -2 * breath + 2 * burst2 });
        if (isIn3(t, 18, 27) && paint2.into > 0.5 && dressed3.isSealed !== true) times2(4, (i) => r2(40 + (t - 18) * (1 + i * 0.35), 36 + (i - 1.5) * (t - 17) * 0.4, 1, 1, PALE3));
      }
    },
    {
      id: "balance",
      name: "Balances on one side",
      isInApp: true,
      lasts: 56,
      draw: (t) => {
        const up = during3(t, 3, 52, 6);
        him4({ feet: [3 * up, 3 * up, 0, 0], lean: 2 * up + during3(t, 9, 46) * wave3(t - 11, 11), left: 3 * up + up * wave3(t, 11), right: 3 * up - up * wave3(t, 11), ey: up > 0.5 ? 1 : 0 });
      }
    },
    {
      id: "ball",
      name: "Bounces a ball",
      lasts: 72,
      still: 39,
      draw: (t) => {
        const p2 = t % 9 / 9;
        const has = during3(t, 0, 72, 4);
        const y = 45 - 13 * 4 * p2 * (1 - p2) * has;
        const isAt = isIn3(t, 1, 71);
        him4({ ex: isAt ? 3 : 0, ey: isAt && y > 38 ? 2 : 0, right: (isIn3(p2, 0.3, 0.7) ? 1 : -2) * has });
        if (paint2.isCoarse) return thing2(() => dotted(44 + 14 * (1 - has), 36 - (45 - y) * 1.25 + 14 * (1 - during3(t, 0, 72, 2)), [".rrrr.", "rrkrrr", ".rrrr."], { r: RED2, k: PINK2 }));
        thing2(() => {
          const at5 = 3.5 * (1 - during3(t, 0, 72, 2));
          r2(42 + 14 * (1 - has), y + at5, 3, 3, RED2);
          r2(42 + 14 * (1 - has), y + at5, 1, 1, PINK2);
        });
      }
    },
    {
      id: "sprout",
      name: "Watches a sprout grow",
      lasts: 110,
      still: 75,
      draw: (t) => {
        const tall = Math.round(9 * ease3(t, 6, 60) * (1 - ease3(t, 98, 109)) * paint2.into);
        const isAt = isIn3(t, 2, 108);
        const isGlad = isIn3(t, 66, 90);
        him4({ ex: isGlad ? 2 : isAt ? 3 : 0, ey: isIn3(t, 10, 60) ? 2 : isAt ? 1 : 0, look: isGlad ? "happy" : "open" });
        if (paint2.isCoarse) {
          const grown = GROWS[Math.min(GROWS.length, Math.ceil(tall * GROWS.length / 9)) - 1];
          return grown && dotted(48, 48 - STEP * grown.length, grown, { g: GREEN2, y: GOLD2 });
        }
        r2(46, 48 - tall, 1, tall, GREEN2);
        if (tall > 3) r2(47, 48 - tall + 2, 2, 1, GREEN2);
        if (tall > 5) r2(44, 48 - tall + 4, 2, 1, GREEN2);
        if (tall > 7) {
          r2(45, 47 - tall, 3, 3, GOLD2);
          r2(46, 48 - tall, 1, 1, HAND2);
        }
      }
    },
    {
      id: "music",
      name: "Listens to music",
      lasts: 84,
      draw: (t) => {
        if (paint2.isCoarse) return listens(t);
        const on = during3(t, 0, 83, 8) * paint2.into;
        const nod = isIn3(t, 9, 74) ? Math.max(0, wave3(t - 9, 7)) * 1.4 : 0;
        const y = 27 + Math.round(nod * paint2.into) + 23 * (1 - on);
        const headphones2 = () => {
          r2(12, y - 1, 24, 2, GRAY2);
          r2(10, y, 2, 4, GRAY2);
          r2(36, y, 2, 4, GRAY2);
          r2(9, y + 3, 4, 6, PALE3);
          r2(35, y + 3, 4, 6, PALE3);
        };
        const { hat: hat5 } = dressed3;
        const has = hat5?.isOnEars !== true;
        if (has && on < 1) headphones2();
        him4({ look: isIn3(t, 7, 77) ? "shut" : "open", squash: nod, feet: [0, 0, 0, nod > 0.7 ? 1 : 0] });
        if (!has || on < 1) return;
        headphones2();
        hat5?.draw(hat5.x, hat5.y);
        dressed3.over?.();
      }
    },
    {
      id: "leaf",
      name: "Catches a leaf on his head",
      lasts: 84,
      draw: (t) => {
        const fall = Math.min(1, t / 36);
        const slip3 = Math.max(ease3(t, 58, 72), 1 - paint2.into);
        const isDown = fall >= 1;
        const tall = landsOn(11, 15);
        const side = dressed3.hat === void 0 ? 1 : -1;
        him4({ ey: isIn3(t, 1, 34) ? -2 : 0, ex: t < 34 ? Math.round(wave3(t, 18) * 2) : isIn3(t, 58, 80) ? 3 * side : 0, lean: isIn3(t, 52, 60) ? wave3(t, 4) : 0, look: isIn3(t, 37, 40) ? "shut" : "open" });
        const x = 23 + slip3 * (side > 0 ? 18 : -20) + (isDown ? 0 : wave3(t, 18) * 6 * (1 - slip3));
        if (paint2.isCoarse) {
          const [along4, down] = [Math.min(1, slip3 / 0.4), Math.max(0, (slip3 - 0.4) / 0.6)];
          const leaf = isDown && along4 < 1 ? ["..gg", "gggg"] : wave3(t, 18) > 0 || slip3 > 0.7 ? [".gg", "gg."] : ["gg.", ".gg"];
          const lies2 = 20 - tall;
          return dotted(isDown ? STEP * Math.round(5 + 6 * along4) : x - 3, isDown ? lies2 + (40 - lies2) * down ** 2 + 12 * ease3(t, 76, 83) : -8 + fall * (lies2 + 8), leaf, { g: GREEN2 });
        }
        const high = -3 + fall * (29 - tall);
        const y = high + slip3 * slip3 * (46 - high) + 4 * Math.max(ease3(t, 74, 82), ease3(slip3, 0.9, 1) * (paint2.into < 1 ? 1 : 0));
        r2(x, y, 4, 2, GOLD2);
        r2(x + 1, y - 1, 2, 1, GOLD2);
      }
    },
    {
      id: "peek",
      name: "Hides, then peeks",
      lasts: 60,
      still: 36,
      draw: (t) => {
        const tall = dressed3.hat?.tall ?? 0;
        const seen = paint2.isCoarse ? 13 : 9;
        const under = ((19 + tall) * during3(t, 2, 56, 6) - (seen + tall) * during3(t, 14, 46, 6)) * paint2.into;
        paint2.drop += under;
        him4({ ex: isIn3(t, 18, 28) ? -3 : isIn3(t, 31, 42) ? 3 : 0, look: isIn3(t, 28, 31) ? "shut" : "open" });
        paint2.drop -= under;
      }
    },
    {
      id: "scratch",
      name: "Scratches his head",
      lasts: 36,
      draw: (t) => him4({ right: 9 * during3(t, 2, 32) + (isIn3(t, 7, 27) ? paint2.isCoarse ? 2 * Math.sign(wave3(t, 6)) - 2 : 1.5 * wave3(t, 3) : 0), ex: isIn3(t, 5, 28) ? 2 : 0, ey: isIn3(t, 5, 28) ? -2 : 0 })
    },
    {
      id: "turn",
      name: "Turns round",
      lasts: 60,
      draw: (t) => {
        const back = paint2.isCoarse ? 22 : 46;
        const slide = (t < 8 ? ease3(t, 2, 8) * 7 : t > back ? -7 * (1 - ease3(t, back, back + 7)) : 24) * paint2.into;
        turning2(slide, { lean: isIn3(t, 14, 40) ? wave3(t, 13) : 0 });
      }
    },
    {
      id: "bubble",
      name: "Blows a bubble",
      isInApp: true,
      lasts: 60,
      still: 40,
      draw: (t) => {
        const size = Math.round((1 + 8 * ease3(t, 8, 40)) * paint2.into);
        const isPopped = t >= 42;
        const mouth = dressed3.mouth === void 0 ? 40 : 26 + dressed3.mouth;
        him4({ ey: isIn3(t, 14, 42) ? 1 : 0, look: isIn3(t, 42, 46) || isIn3(t, 50, 52) ? "shut" : "open" });
        if (dressed3.isSealed === true) return;
        if (isIn3(t, 7, 42)) {
          r2(24 - size / 2, mouth - size / 2, size, size, PINK2);
          if (size > 4) r2(24 - size / 2 + 1, mouth - size / 2 + 1, 1, 1, PAPER2);
        } else if (isPopped && t < 47) times2(4, (i) => r2(23 + pick3([-1, 1, -1, 1], i) * (t - 38), mouth - 1 + pick3([-1, -1, 1, 1], i) * (t - 39) * 0.7, 1, 1, PINK2));
      }
    },
    {
      id: "sweep",
      name: "Sweeps up",
      lasts: 80,
      draw: (t) => {
        const has = during3(t, 0, 78, 6);
        const sweep3 = isIn3(t, 10, 70) ? wave3(t, 10) * 3 : 0;
        const y = 48 - 21 * has;
        const isAt = isIn3(t, 2, 76);
        him4({ ex: isAt ? 3 : 0, ey: isAt ? 2 : 0, right: has });
        if (paint2.isCoarse) thing2(() => {
          const stick2 = 2 * Math.round(23 + sweep3 / 2);
          dotted(stick2 - 2, y - 3, [".s.", ".s.", ".s.", ".s.", "yyy", "yyy"], { s: STICK, y: GOLD2 });
          r2(40, y + 9, stick2 - 40, 4, HAND2);
        });
        else thing2(() => {
          r2(42 + sweep3 * 0.4, y, 1, 16, HAND2);
          r2(40 + sweep3, y + 16, 6, 2, GRAY2);
          r2(39 + sweep3, y + 18, 8, 3, GOLD2);
          hand2(39 + sweep3 * 0.3, y + 8);
        });
        if (isIn3(t, 10, 66) && paint2.into > 0.5) times2(3, (i) => r2(50 + i * 3 + (t + i * 5) % 10 * 0.6, 46 - (t + i * 3) % 10 * 0.3, 1, 1, LINE3));
      }
    },
    { id: "moonwalk", name: "Moonwalks", lasts: 110, still: 94, draw: moonwalk2, at: moonwalkAt2 },
    { id: "trip", name: "Trips over nothing", lasts: 110, still: 34, draw: trip2, at: tripAt2 },
    {
      id: "shiver",
      name: "Shivers",
      isInApp: true,
      lasts: 44,
      still: 16,
      draw: (t) => {
        const cold = during3(t, 3, 40, 5);
        him4({ lean: 1.5 * wave3(t, 2.5) * cold, squash: 1.6 * cold, left: 3 * cold, right: 3 * cold, look: isIn3(t, 6, 36) ? "shut" : "open" });
      }
    }
  ];
  var IDLE2 = { id: "idle", title: "Waiting for you", when: "Now and then, while there is nothing to do", mayBeNone: true, without: "He just stands there.", turns: IDLES2 };

  // vendor/busy-clawd/hooks/minis.ts
  var COLLAR7 = 5;
  var hat4 = (low, ...rows2) => {
    const draw3 = picture3(...rows2);
    return (x, top) => draw3(x - 1, top + low - rows2.length);
  };
  var clothes4 = (...rows2) => {
    const draw3 = picture3(...rows2);
    return (x, top) => draw3(x, top + COLLAR7);
  };
  var SMALL_HATS2 = {
    santa: hat4(1, ".......rrr....", ".....rrrrrr...", "....rrrrr.ww..", "....rrrrr.ww..", "..wwwwwwwwww.."),
    year: hat4(1, ...smallYearBand2(YEAR2)),
    // The bobble has to stay closer to it than his.
    nightcap: hat4(2, "...bbbbbb.....", "..bbbbbbbbb...", ".bbbbbbbbbbb..", "bbbbbbbbbbbb..", "bbWWWWWWWWWWWW", "ww............", "ww............"),
    clock: hat4(1, "...rr....rr...", "....oooooo....", "...oWWkkWWo...", "...oWWWkWWo...", "....oooooo....")
  };
  var SUIT3 = clothes4("nnnWWWWWWnnn", "nnnnWrrWnnnn", "nnnnnrrnnnnn", "nnnnnrrnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var OPEN_SUIT2 = clothes4("nnnWWWWWWnnn", "nnnnWWWWnnnn", "nnnnnWWnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var SMALL_SLEEVES2 = { suit: sleeve3("n") };
  var officeSuit = (suit3) => {
    const rows2 = ["jjlWWttWWljj", "jjllWttWlljj", "jjjlWttWljjj", "jjjjlttljjjj", "jjjjjlljjjjj", "jjjjjjjjjjjj"];
    const [tied, open] = [pictureIn(rows2, inksOf(suit3)), pictureIn(rows2, inksOf(suit3, true))];
    return (x, top) => (dressed3.isTied === true ? open : tied)(x, top + COLLAR7);
  };
  var SMALL_CLOTHES2 = {
    suit: (x, top) => (dressed3.isTied === true ? OPEN_SUIT2 : SUIT3)(x, top),
    ...Object.fromEntries(Object.entries(SUITS).map(([id, suit3]) => [id, officeSuit(suit3)])),
    hivis: clothes4("LLyLxxxxLyLL", "LLyLLLLLLyLL", "yyyyyyyyyyyy", "LLyLLLLLLyLL", "LLyLLLLLLyLL", "LLyLLLLLLyLL"),
    sheriff: clothes4("TTThhhhTToTT", "TTThhhhToooT", "TTThhhhToToT", "TTThhhhTTTTT", "TTThhhhTTTTT", "TTThhhhTTTTT"),
    hawaii: clothes4("qqqqxxxxqqqq", "qWqqqqqqqoqq", "qqqqoqqqqqqq", "qqqqqqqWqqqq", "qqqqqqqqqqqq", "qqWqqqqqqoqq"),
    breton: clothes4("WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn"),
    christmas: clothes4("rrrrrrrrrrrr", "WrWrWrWrWrWr", "rrrrrrrrrrrr", "gggggggggggg", "rrrrrrrrrrrr", "rrrrrrrrrrrr"),
    football: clothes4("uuuuxxxxuuuu", "uuuWuWWWuuuu", "uuuWuWuWuuuu", "uuuWuWWWuuuu", "uuuuuuuuuuuu", "uuuuuuuuuuuu"),
    pyjamas: clothes4(...Array(6).fill("bpbpbppbpbpb"))
  };
  var wings2 = (...rows2) => {
    const [left, right] = [picture3(...rows2), picture3(...rows2.map((row2) => [...row2].reverse().join("")))];
    return (x, top) => onMini2(x, top, () => {
      left(-(rows2[0]?.length ?? 0), 0);
      right(24, 0);
    });
  };
  var nose4 = (...rows2) => {
    const draw3 = picture3(...rows2);
    return (eye, y) => draw3(eye + 4 - (rows2[0]?.length ?? 0) / 2, y + 1);
  };
  var SMALL_ACCESSORIES2 = {
    wings: { body: wings2("ww...", "wwww.", "wwwww", ".wwww", ".wwww", "..www") },
    bat: { body: wings2("v.....", "vv..vv", "vvvvvv", "vvvvvv", "vvvvvv", "v.vv.v", "..v..v") },
    redNose: { face: nose4("rr", "rr") }
  };
  var find4 = (list3, key3) => key3 !== void 0 && Object.hasOwn(list3, key3) ? list3[key3] : void 0;
  var coarselyWorn = ({ hat: hat5 }) => {
    const { minis = [], onMini: onMini3 } = find4(CAPS, hat5) ?? {};
    return onMini3 && {
      arm: () => void 0,
      side: () => void 0,
      body: (x, top) => {
        const [, high] = settled(x, top, minis.length * STEP);
        r2(x, high, 12, Math.max(0, top - high), CLAY2);
        onMini3(x, high);
      },
      face: () => void 0
    };
  };
  var worn2 = (look = {}) => {
    if (paint2.isCoarse) return coarselyWorn(look);
    const [hatOf6, smallHat] = [find4(HATS3, look.hat), find4(SMALL_HATS2, look.hat)];
    const [clothesOf2, smallClothes] = [find4(CLOTHES2, look.clothes), find4(SMALL_CLOTHES2, look.clothes)];
    const [thing3, smallThing] = [find4(ACCESSORIES2, look.accessory), find4(SMALL_ACCESSORIES2, look.accessory)];
    if ([hatOf6, smallHat, clothesOf2, smallClothes, thing3, smallThing].every((one) => one === void 0)) return void 0;
    const arm = clothesOf2?.arm ?? find4(SMALL_SLEEVES2, look.clothes);
    const line3 = lineAround2(look.accessory, look.clothes, look.hat);
    return {
      arm: (x, y, isRight) => onMini2(isRight ? x - 0.5 : x - 1, y, () => arm?.(0, 0, isRight)),
      side: (x, from, shoulder, isRight) => {
        if (arm === void 0 || from >= shoulder) return;
        const [, , , , color = LINE3] = drawnBy2(() => arm(0, 0, isRight)).findLast(([, , w, h]) => w === 3 && h >= 3) ?? [];
        const long = shoulder - from;
        put2(x, from, 1, long, color === PAPER2 ? LINE3 : color);
        if (color === PAPER2) put2(isRight ? x : x + 0.5, from - 0.5, 0.5, long + 0.5, PAPER2);
      },
      body: (x, top, hem) => {
        const tall = (hem - top) * 2;
        const { isTied = false } = dressed3;
        dressed3.isTied = thing3?.isTied === true;
        if (smallClothes !== void 0) within2(x, top, x + 12, hem, () => smallClothes(x, top));
        else onMini2(x, top, () => clothesOf2?.body(0, 0, tall));
        dressed3.isTied = isTied;
        if (smallThing !== void 0) smallThing.body?.(x, top);
        else onMini2(x, top, () => lined2(() => thing3?.body?.(0, 0, tall), line3));
        if (smallHat !== void 0) smallHat(x, top);
        else onMini2(x, top, () => hatOf6?.draw(0, 0, 0));
        onMini2(x, top, () => thing3?.over?.(0, 0, 8));
      },
      face: (eye, y) => {
        if (smallThing !== void 0) smallThing.face?.(eye, y);
        else onMini2(eye, y, () => lined2(() => thing3?.face?.(0, 0, 14), line3));
      }
    };
  };
  var miniLegs2 = (x, stride = 0) => {
    if (paint2.isCoarse) [1, 9].forEach((q3, i) => stride === i + 1 ? void 0 : r2(x + q3, 44, 4, 4, CLAY2));
    else [2, 4, 9, 11].forEach((q3, i) => r2(x + q3, 45, 1, 3 - (stride > 0 && i % 2 === stride - 1 ? 1 : 0), CLAY2));
  };
  var ownHat2 = (x, top, color) => {
    if (paint2.isCoarse) {
      const [, high] = settled(x, top, 0);
      put2(x + 4, high - 2 * STEP, 4, STEP, color.toUpperCase());
      r2(x, high, 12, top - high, CLAY2);
      return put2(x, high - STEP, 12, STEP, color.toUpperCase());
    }
    r2(x + 4, top - 4, 4, 2, color);
    r2(x + 2, top - 2, 8, 2, color);
  };
  var MINI_TOP = 32;
  var [SCREEN2, SCREEN_WIDE, OPEN] = [17, 16, 4];
  var KEYS = 44;
  var coarseLaptop = (frame3, back, on, open = OPEN) => {
    r2(SCREEN2 - 4, KEYS, SCREEN_WIDE + 4, STEP, PALE3);
    r2(SCREEN2, KEYS - open * STEP, SCREEN_WIDE, open * STEP, frame3);
    if (open < 3) return;
    const [x, y, w, h] = [SCREEN2 + 2, KEYS - (open - 1) * STEP, SCREEN_WIDE - 4, (open - 2) * STEP];
    r2(x, y, w, h, back);
    on?.(x, y, w, h);
  };
  var coarseMini = (top, color, on, areUp = false, stride = 0) => {
    miniLegs2(0, stride);
    r2(1, top, 12, KEYS - top, CLAY2);
    if (areUp) [-1, 13].forEach((x) => r2(x, top, 2, STEP, CLAY2));
    if (on === void 0) ownHat2(1, top, color);
    else on.body(1, top, KEYS);
  };
  var coarseHand = (up) => r2(13, KEYS - STEP * (1 + up), 4, STEP, HAND2);
  var coarseEyes = (top, look, up = 0) => {
    const y = top + STEP * (1 - up);
    if (look === "shut") return [3, 9].forEach((q3) => r2(q3 - 1, y + 2, 2, 1, INK2));
    if (look === "open" || !paint2.isCoarsest) return [3, 9].forEach((q3) => r2(q3, y, 2, 4, INK2));
    [3, 11].forEach((q3) => {
      r2(q3 - 1, y + 1, 1, 1, INK2);
      r2(q3, y, 1, 1, INK2);
      r2(q3 + 1, y + 1, 1, 1, INK2);
    });
  };

  // vendor/busy-clawd/hooks/spent.ts
  var SPENT2 = {
    id: "spent",
    title: "Out of usage",
    when: "While your account has no usage left",
    turns: [
      { id: "slump", name: "Asleep on his keyboard" },
      { id: "nightcap", name: "Nightcap and cocoa", isInApp: true },
      { id: "bar", name: "At the bar", isExtra: true, isInApp: true }
    ]
  };
  var GLYPHS2 = {
    0: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    1: [".##.", "###.", ".##.", ".##.", ".##.", ".##.", "####"],
    2: [".##.", "#..#", "...#", "..#.", ".#..", "#...", "####"],
    3: ["###.", "...#", "...#", ".##.", "...#", "...#", "###."],
    4: ["#..#", "#..#", "#..#", "####", "...#", "...#", "...#"],
    5: ["####", "#...", "###.", "...#", "...#", "#..#", ".##."],
    6: [".##.", "#...", "#...", "###.", "#..#", "#..#", ".##."],
    7: ["####", "...#", "...#", "..#.", "..#.", ".#..", ".#.."],
    8: [".##.", "#..#", "#..#", ".##.", "#..#", "#..#", ".##."],
    9: [".##.", "#..#", "#..#", ".###", "...#", "...#", ".##."],
    ":": [".", ".", ".", "#", ".", "#", "."],
    A: [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    D: ["###.", "#..#", "#..#", "#..#", "#..#", "#..#", "###."],
    E: ["####", "#...", "#...", "###.", "#...", "#...", "####"],
    F: ["####", "#...", "#...", "###.", "#...", "#...", "#..."],
    H: ["#..#", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    N: ["#..#", "##.#", "##.#", "#.##", "#.##", "#..#", "#..#"],
    O: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    R: ["###.", "#..#", "#..#", "###.", "#.#.", "#..#", "#..#"],
    S: [".###", "#...", "#...", ".##.", "...#", "...#", "###."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#..#", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"]
  };
  var piecesOf4 = (rows2) => {
    const [wide, high] = [rows2[0]?.length ?? 0, rows2.length];
    const all3 = [];
    times2(high, (y) => times2(wide, (x) => times2(high - y, (h) => times2(wide - x, (w) => {
      if (rows2.slice(y, y + h + 1).every((row2) => !row2.slice(x, x + w + 1).includes("."))) all3.push([x, y, w + 1, h + 1]);
    }))));
    const left = new Set(rows2.flatMap((row2, y) => [...row2.matchAll(/#/g)].map(({ index }) => y * wide + index)));
    const its = ([x, y, w, h]) => [...left].filter((dot3) => dot3 % wide >= x && dot3 % wide < x + w && dot3 >= y * wide && dot3 < (y + h) * wide);
    const pieces = [];
    while (left.size > 0) {
      const best = all3.reduce((one, other3) => its(other3).length > its(one).length ? other3 : one);
      its(best).forEach((dot3) => left.delete(dot3));
      pieces.push(best);
    }
    return pieces;
  };
  var known2 = /* @__PURE__ */ new Map();
  var glyphOf2 = (letter4) => {
    const rows2 = GLYPHS2[letter4] ?? [];
    const one = known2.get(letter4) ?? { wide: rows2[0]?.length ?? 0, pieces: piecesOf4(rows2) };
    known2.set(letter4, one);
    return one;
  };
  var TIME_WIDE2 = 21;
  var timeAt2 = (x, y, text, color) => {
    const glyphs = [...text].map(glyphOf2);
    let left = x + Math.floor((TIME_WIDE2 - glyphs.reduce((sum, { wide }) => sum + wide + 1, -1)) / 2);
    glyphs.forEach(({ wide, pieces }) => {
      pieces.forEach(([a, b, w, h]) => put2(left + a, y + b, w, h, color));
      left += wide + 1;
    });
  };
  var isTwelve2 = () => {
    try {
      return new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 === true;
    } catch {
      return false;
    }
  };
  var DAYS3 = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  var HOUR2 = 36e5;
  var untilText2 = (until, now, isTwelve3) => {
    const when = new Date(until);
    const left = until - now;
    if (left > 6 * 24 * HOUR2) return `${Math.ceil(left / (24 * HOUR2))}D`;
    if (left > 20 * HOUR2) return DAYS3[when.getDay()] ?? "";
    const hour = isTwelve3 ? when.getHours() % 12 || 12 : when.getHours();
    return `${hour}:${String(when.getMinutes()).padStart(2, "0")}`;
  };
  var CLOCK2 = { wide: 25, tall: 12 };
  var RINGS2 = 8;
  var RINGS_EVERY2 = 13;
  var QUIET2 = RINGS_EVERY2 + RINGS2;
  var isRinging2 = (rung) => rung !== void 0 && rung < QUIET2 && rung % RINGS_EVERY2 < RINGS2;
  var DIM3 = "#3a4742";
  var HOURGLASS = [
    ["kkkkkk", "gggggg", ".gggg.", "..gg..", ".pppp.", "pppppp", "kkkkkk"],
    ["kkkkkk", "gggggg", ".gggg.", "..gg..", ".pppp.", "ppggpp", "kkkkkk"],
    ["kkkkkk", "pppppp", ".pggp.", "..gg..", ".pppp.", "gggggg", "kkkkkk"],
    ["kkkkkk", "pppppp", ".pggp.", "..gg..", ".gggg.", "gggggg", "kkkkkk"],
    ["kkkkkk", "pppppp", ".pppp.", "..pp..", ".gggg.", "gggggg", "kkkkkk"]
  ];
  var GLASS = { k: GRAY2, p: PALE3, g: GOLD2 };
  var hourglass = (gone, up, x) => {
    const rows2 = HOURGLASS[Math.floor(gone * (HOURGLASS.length - 1))] ?? HOURGLASS[0];
    const top = 48 - rows2.length * 4 + 8 * Math.round(4 * (1 - up));
    rows2.forEach((row2, j) => {
      for (const run2 of row2.matchAll(/([^.])\1*/g)) put2(x + run2.index * 2, top + j * 4, run2[0].length * 2, 4, GLASS[run2[1] ?? ""] ?? PALE3);
    });
  };
  var clock2 = ({ text, gone, up, rung }, x = paint2.isCoarse ? -12 : 58) => {
    if (paint2.isCoarse) return hourglass(gone, up, x);
    const { wide, tall } = CLOCK2;
    const high = Math.round(tall * up);
    if (high <= 0) return;
    const rings2 = isRinging2(rung);
    const beat = Math.floor((rung ?? 0) * 1.5) % 2;
    const [left, top] = [x + (rings2 ? beat / 2 : 0), 48 - high];
    const long = Math.round(TIME_WIDE2 * gone);
    [4, wide - 8].forEach((q3, i) => put2(left + q3, top - 1 - (rings2 && beat === i ? 0.5 : 0), 4, 1.5, GRAY2));
    put2(left, top, wide, tall, GRAY2);
    put2(left + 1, top + 1, wide - 2, tall - 2, INK2);
    timeAt2(left + 2, top + 2, text, PALE3);
    put2(left + 2, top + 10, TIME_WIDE2, 1, DIM3);
    if (long > 0) put2(left + 2, top + 10, long, 1, GOLD2);
    if (!rings2) return;
    const u = (rung ?? 0) % RINGS_EVERY2 / RINGS2;
    [2, 5, wide - 6, wide - 3].forEach((q3, i) => put2(x + q3 + half5(i % 2 === 0 ? -u : u), top - 4 - half5(2 * u), 1, 2, LINE3));
  };

  // vendor/busy-clawd/hooks/bar.ts
  var WOOD2 = "#8f5d3b";
  var LIGHT_WOOD2 = "#cfa468";
  var BAR2 = 40;
  var BAR_WIDE2 = 71;
  var UNDER_BAR = 30;
  var lowered2 = (down, draw3) => {
    const { drop } = paint2;
    paint2.drop += down;
    draw3();
    paint2.drop = drop;
  };
  var popUp3 = (p2) => 1 + 2.4 * (p2 - 1) ** 3 + 1.4 * (p2 - 1) ** 2;
  var ALL_THERE2 = 24;
  var LEAVES_BAR2 = 34;
  var LEAVES_IN2 = 44;
  var TOASTED2 = 25;
  var upBy2 = ({ t, rung = 0, leaving = 0 }, from, goes = LEAVES_BAR2) => t < from ? 0 : popUp3(Math.min(1, (t - from) / 5)) * (1 - ease3(rung, goes, goes + 6)) * (1 - ease3(leaving, 0, 0.7));
  var cocktail2 = (drink, wide) => (x, y) => {
    const deep = (wide - 1) / 2;
    times2(deep, (j) => {
      r2(x - deep + j, y - deep - 3 + j, wide - j * 2, 1, PALE3);
      r2(x - deep + j + 1, y - deep - 3 + j, wide - j * 2 - 2, 1, drink);
    });
    r2(x, y - 3, 1, 2, PALE3);
    r2(x - 1, y - 1, 3, 1, PALE3);
  };
  var umbrella2 = (x, y, color) => {
    put2(x + 2, y - 9, 0.5, 3, WOOD2);
    r2(x, y - 9, 5, 1, color);
    r2(x + 1, y - 10, 3, 1, color);
  };
  var beer2 = (x, y) => {
    edge2(x - 2, y - 6, 4, 2);
    r2(x + 2, y - 4, 1, 3, LINE3);
    r2(x - 2, y - 4, 4, 4, GOLD2);
    r2(x - 2, y - 6, 4, 2, PAPER2);
  };
  var guest2 = ({ x, look, hat: hat5, ex, isShut: isShut3, isHappy, lift: lift3 }) => {
    const on = worn2(look);
    const top = 33;
    const hem = top + 9;
    [2, 4, 9, 11].forEach((q3) => r2(x + q3, hem - 1, 1, 3, CLAY2));
    [[0, 0, 0], [12, 13, lift3]].forEach(([dx, sleeve5, up]) => {
      r2(x + dx, top + 4 - up, 2, 2, CLAY2);
      on?.arm(x + sleeve5, top + 4 - Math.round(up), dx > 0);
      on?.side(x + sleeve5, top + 6 - Math.round(up), top + 5, dx > 0);
    });
    r2(x + 1, top, 12, hem - top, CLAY2);
    if (on === void 0) ownHat2(x + 1, top, hat5);
    else on.body(x + 1, top, hem);
    on?.face(x + 3 + ex, top + 2);
    [3, 10].forEach((q3) => {
      const eye = x + q3 + ex;
      if (isHappy) [-1, 0, 1].forEach((dx) => r2(eye + dx, top + 2 + Math.abs(dx), 1, 1, INK2));
      else if (isShut3) r2(eye - (ex > 0 ? 1 : 0), top + 3, 2, 1, INK2);
      else r2(eye, top + 2, 1, 2, INK2);
    });
  };
  var ROUND3 = 240;
  var SIPS3 = [[8, 22], [32, 44], [54, 66]];
  var SIPS_END2 = 72;
  var inRound2 = (t) => t < ALL_THERE2 ? -1 : (t - ALL_THERE2) % ROUND3;
  var isAtDrinks2 = (t) => t < ALL_THERE2 || inRound2(t) < SIPS_END2;
  var STILL_BAR2 = ALL_THERE2 + SIPS_END2 + 20;
  var atTheBar2 = (moment, [first, second], shown) => {
    const { t, rung = 0, leaving = 0 } = moment;
    const p2 = inRound2(t);
    const w = 1 - ease3(leaving, 0, 1);
    const sip = (i) => during3(p2, SIPS3[i]?.[0] ?? 0, SIPS3[i]?.[1] ?? 1) * w * (1 - ease3(rung, 0, 5));
    const cheers = during3(rung, 6, 24, 4) * w;
    const [his2, its, other3] = [sip(0), sip(1), sip(2)];
    const isHappy = cheers > 0.3;
    paint2.into = w;
    lettingGo(w * Math.min(1, t / FALLS2), UNDER_BAR, () => him4({ look: his2 > 0.6 ? "shut" : isHappy ? "happy" : "open", ex: isIn3(p2, 34, 46) ? -2 : isIn3(p2, 56, 68) ? 2 : 0, right: Math.max(his2, 4 * cheers) }), HIS_HAND, true);
    paint2.into = 1;
    [[-9, first, GOLD2, its, 10], [43, second, GREEN2, other3, 14]].forEach(([x, look, hat5, sips, from], i) => {
      const up2 = upBy2(moment, from, LEAVES_BAR2 + 2 + i * 2);
      if (up2 <= 0) return;
      lowered2(26 * (1 - up2), () => {
        r2(x + 1, 44, 12, 4, LIGHT_WOOD2);
        r2(x + 1, 45, 12, 1, WOOD2);
        guest2({ x, look, hat: hat5, lift: Math.max(sips, 3 * cheers), isShut: sips > 0.6 || isIn3(p2, 20 + i * 27, 22 + i * 27), isHappy, ex: isIn3(p2, 10, 30) ? i === 0 ? 1 : -1 : 0 });
      });
    });
    const up = upBy2(moment, 2);
    if (up <= 0) return;
    lowered2(26 * (1 - up), () => {
      r2(-12, BAR2, BAR_WIDE2, 1, LIGHT_WOOD2);
      r2(-12, BAR2 + 1, BAR_WIDE2, 2, WOOD2);
      [-10, 55].forEach((x) => r2(x, BAR2 + 3, 2, 5, WOOD2));
      const glass = (draw3, rests, mouth, sips, high) => draw3(Math.round(rests + (mouth - rests) * sips), Math.round(BAR2 - high * sips - 4 * cheers));
      glass((x, y) => {
        cocktail2("#ee8fb4", 9)(x, y);
        umbrella2(x, y, MINT2);
        hand2(x - 2, y - 3);
      }, 39, 25, his2, 1);
      glass((x, y) => {
        beer2(x, y);
        r2(x + 1, y - 3, 2, 2, HAND2);
      }, 5, -1, its, 0);
      glass((x, y) => {
        cocktail2(BLUE2, 5)(x, y);
        r2(x + 1, y - 2, 2, 2, HAND2);
      }, 56, 50, other3, 0);
    });
    if (shown !== void 0) board2(shown, rung);
  };
  var board2 = ({ text, gone, up }, rung) => {
    const high = Math.min(up, 1 - ease3(rung, LEAVES_BAR2, LEAVES_BAR2 + 6));
    if (high <= 0) return;
    lowered2(20 * (1 - high), () => {
      ;
      [61, 80].forEach((x) => r2(x, 45, 2, 3, WOOD2));
      r2(59, 33, 25, 13, WOOD2);
      r2(60, 34, 23, 11, INK2);
      timeAt2(61, 35, text, PAPER2);
      r2(61, 43, TIME_WIDE2, 1, DIM3);
      if (gone > 0) r2(61, 43, TIME_WIDE2 * gone, 1, GOLD2);
    });
  };

  // vendor/busy-clawd/hooks/cells.ts
  var ACROSS2 = 4;
  var DOWN = 8;
  var ROWS = HEIGHT2 / DOWN;
  var OLDER = {
    0: 32,
    1: 118440,
    2: 118443,
    3: 129922,
    5: 9624,
    10: 9629,
    15: 9600,
    20: 130022,
    40: 130023,
    63: 129925,
    64: 118435,
    80: 9622,
    85: 9612,
    90: 9630,
    95: 9627,
    128: 118432,
    160: 9623,
    165: 9626,
    170: 9616,
    175: 9628,
    192: 9602,
    240: 9604,
    245: 9625,
    250: 9631,
    252: 9606,
    255: 9608
  };
  var ALL = Array.from({ length: 256 }, (_, mask) => mask);
  var NEWER = 118016;
  var newer = ALL.filter((mask) => OLDER[mask] === void 0);
  var BLOCKS = ALL.map((mask) => String.fromCodePoint(OLDER[mask] ?? NEWER + newer.indexOf(mask)));
  var SCARCE = { 1: 5, 2: 10, 20: 21, 40: 42, 64: 80, 128: 160 };
  var scarce = new Map(Object.keys(SCARCE).map((mask) => [BLOCKS[Number(mask)] ?? "", Number(mask)]));
  var signed = (color, sign3) => color + sign3;
  var [LINE_IN, LINE_LOW, LINE_LEFT, LINE_RIGHT, SMILE2] = ["\u2501", "\u2582", "\u2578", "\u257A", "^"];
  var SIGNS = {
    [LINE_IN]: [[0, 3, 4, 2]],
    [LINE_LEFT]: [[0, 3, 2, 2]],
    [LINE_RIGHT]: [[2, 3, 2, 2]],
    [SMILE2]: [[1.5, 1, 1, 1], [0.5, 2, 1, 1], [2.5, 2, 1, 1]],
    "\u2500": [[0, 3.5, 4, 1]],
    "\u2502": [[1.5, 0, 1, 8]],
    "\u256D": [[2.5, 3.5, 1.5, 1], [1.5, 4.5, 1, 3.5]],
    "\u256E": [[0, 3.5, 1.5, 1], [1.5, 4.5, 1, 3.5]],
    z: [[0.5, 3, 3, 1], [2, 4, 1, 1], [1, 5, 1, 1], [0.5, 6, 3, 1]],
    Z: [[0.5, 1, 3, 1], [2.5, 2, 1, 1], [2, 3, 1, 1], [1, 4, 1, 1], [0.5, 5, 1, 1], [0.5, 6, 3, 1]]
  };

  // vendor/busy-clawd/hooks/cases.ts
  var BLACK3 = "#0c0c0c";
  var TERM_GREEN3 = "#5fd38a";
  var TERM_GRAY3 = "#8b9691";
  var DIM4 = "#3a4742";
  var sign2 = (x, y, rows2, color) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/#+/g)) put2(x + run2.index, y + j, run2[0].length, 1, color);
  });
  var CROSS2 = ["##..##", ".####.", "..##..", ".####.", "##..##"];
  var TICK2 = [".......##", "......##.", "##...##..", ".##.##...", "..###....", "...#....."];
  var FAN2 = [[0, 2.4], [5, 7.4], [9.6, 12], [14.2, 16.6]].map(([near3, far]) => {
    const runs = [];
    for (let y = -17; y <= 2; y++) {
      let from;
      for (let x = -14; x <= 14; x++) {
        const [a, b] = [x + 0.5, y + 0.5];
        const d = Math.hypot(a, b);
        const isOn2 = d >= near3 && d < far && (near3 === 0 || Math.abs(a) <= -b + 0.5);
        if (isOn2) from ??= x;
        else if (from !== void 0) {
          runs.push([from, y, x - from]);
          from = void 0;
        }
      }
    }
    return runs;
  });
  var TRY2 = 35;
  var GOES_OUT2 = 18;
  var THROUGH2 = 1e6;
  var FULL2 = 12;
  var levelAt2 = (t) => {
    if (t >= THROUGH2) return Math.min(4, 2 + Math.floor((t - THROUGH2) / 3));
    const p2 = t % TRY2;
    return p2 < 3 ? 1 : p2 < 9 ? 2 : p2 < GOES_OUT2 ? 3 : 1;
  };
  var ARCS = ["\u256D\u2500\u2500\u2500\u256E", "\u256D\u2500\u256E"];
  var BIG_CROSS = ["##..##", ".####.", "..##..", ".####.", "##..##"];
  var OUT = "#5d6f66";
  var lineLevelAt = (t) => {
    const level = levelAt2(t);
    return t >= THROUGH2 ? Math.min(3, level) : t % TRY2 >= GOES_OUT2 ? 0 : level;
  };
  var lineSignal = (x, y, w, h, t) => {
    const [left, top] = [Math.ceil(x / ACROSS2) * ACROSS2, Math.ceil(y / DOWN) * DOWN];
    const ink4 = (part) => part < lineLevelAt(t) ? BLUE2 : OUT;
    const under = Math.ceil((y + h) / DOWN) * DOWN - y - h;
    r2(x, y, w, h + (under <= 2 ? under : 0), INK2);
    ARCS.forEach((arc9, i) => [...arc9].forEach((one, j) => put2(left + (i + j) * ACROSS2, top + i * DOWN, ACROSS2, DOWN, signed(ink4(2 - i), one))));
    r2(left + 8, top + 2 * DOWN, 4, 4, ink4(0));
    if (t >= THROUGH2) return;
    BIG_CROSS.forEach((row2, j) => {
      for (const run2 of row2.matchAll(/#+/g)) r2(left + 20 + run2.index * 2, top + 4 + j * 4, run2[0].length * 2, 4, RED2);
    });
  };
  var signal2 = (x, y, w, h, t) => {
    if (paint2.isCoarse) return lineSignal(x, y, w, h, t);
    r2(x, y, w, h, INK2);
    const [cx, cy] = [x + w / 2, y + Math.round(h / 2) + 7];
    FAN2.forEach((runs, i) => runs.forEach(([a, b, c]) => r2(cx + a, cy + b, c, 1, i < levelAt2(t) ? BLUE2 : DIM4)));
    if (t < THROUGH2) [[0, 0], [4, 0], [2, 2], [0, 4], [4, 4]].forEach(([a = 0, b = 0]) => r2(cx + 7 + a, cy - 3 + b, 2, 2, RED2));
  };
  var signalRest2 = (t) => t >= THROUGH2 ? THROUGH2 + FULL2 : Math.max(t, t - t % TRY2 + GOES_OUT2);
  var LEANS2 = [18, 30];
  var SHRUGS2 = [53, 62];
  var isPeering2 = (t) => isIn3(t % (4 * TRY2), ...LEANS2);
  var isAsking2 = (t) => isIn3(t % (4 * TRY2), ...SHRUGS2);
  var trying2 = (t, screen2, leaving) => ({
    // In a terminal he would lean by a whole character, and leave his hands or his feet behind.
    lean: paint2.isCoarse ? 0 : 2 * during3(t % (4 * TRY2), ...LEANS2, 3) * (1 - leaving),
    shrug: 4 * during3(t % (4 * TRY2), ...SHRUGS2, 2) * (1 - leaving),
    ex: isAsking2(t) ? -1 : screen2 >= THROUGH2 ? 0 : 2,
    look: screen2 >= THROUGH2 + 8 ? "happy" : "open"
  });
  var [THUD, GIVES2] = [2.2, 2.4];
  var STANDS = 9;
  var [GLINTS, AGAIN, GLINT] = [30, 600, 7];
  var glintAt = (t) => (t - GLINTS) % AGAIN;
  var isShieldMoving = (t) => t < STANDS || t >= GLINTS && glintAt(t) <= GLINT;
  var SHIELD_IS_UP = 10;
  var [STEEL, SHINE] = ["#5b7487", "#7b93a5"];
  var widthAt = (down) => down < 0.42 ? 1 : 1 - ((down - 0.42) / 0.58) ** 2.3;
  var plate = (cx, top, wide, high, color, cut) => {
    let last2;
    const lay3 = (y) => last2 && put2(last2[0], last2[2], last2[1] - last2[0], y - last2[2], color);
    for (let y = 0; y <= high; y += 0.5) {
      const side = y < high ? half5(wide / 2 * widthAt((y + 0.25) / high)) : 0;
      const [from, to] = cut === void 0 ? [cx - side, cx + side] : [Math.max(cx - side, cut(y)[0]), Math.min(cx + side, cut(y)[1])];
      if (last2 !== void 0 && last2[0] === from && last2[1] === to) continue;
      lay3(top + y);
      last2 = from < to ? [from, to, top + y] : void 0;
    }
  };
  var [ROWS2, COARSEST_ROWS] = [[0, 0, 0, 0, 0, 0, 2, 2, 4, 6, 8, 10], [0, 0, 0, 2, 6, 10]];
  var SHADED = "#3c536a";
  var coarseEmblem = (cx, y, h) => {
    const [left, top] = [Math.round((cx - 12 + paint2.origin) / 4) * 4 - paint2.origin, Math.ceil(y / DOWN) * DOWN];
    const [rows2, tall] = paint2.isCoarsest ? [COARSEST_ROWS, 4] : [ROWS2, 2];
    const fit = rows2.slice(Math.max(0, rows2.length - Math.round((y + h - top) / tall)));
    fit.forEach((by, i) => {
      r2(left + by, top + i * tall, 12 - by, tall, STEEL);
      r2(left + 12, top + i * tall, 12 - by, tall, SHADED);
    });
  };
  var emblem = (cx, top, high, glint2) => {
    const wide = 2 * Math.round(high * 0.55);
    plate(cx, top, wide, high, PALE3);
    plate(cx, top + 2, wide - 4, high - 4.5, STEEL);
    if (glint2 === void 0) return;
    const at5 = cx - wide + 2 * wide * (glint2 / GLINT);
    plate(cx, top + 2, wide - 4, high - 4.5, SHINE, (y) => [half5(at5 - y / 2), half5(at5 - y / 2) + 3.5]);
  };
  var shield = (x, y, w, h, t, leaving, behind3) => {
    const there = Math.min(1, t / THUD) ** 2 * (1 - leaving ** 2);
    if (there < 1) behind3();
    const step3 = paint2.isCoarse ? DOWN : 1;
    const up = Math.round(h * (1 - there) / step3) * step3;
    const low = up === 0 ? y + h : Math.round((y + h - up) / step3) * step3;
    const gives = t > THUD && t < THUD + GIVES2 ? Math.sin((t - THUD) / GIVES2 * Math.PI) : 0;
    within2(x, y, x + w, low, () => {
      r2(x, y, w, h, INK2);
      if (paint2.isCoarse) coarseEmblem(x + w / 2, y - up, h);
      else emblem(x + w / 2, y + 1 - up - half5(gives), h - 2, t >= GLINTS && glintAt(t) <= GLINT ? glintAt(t) : void 0);
    });
  };
  var facing = (t, leaving) => {
    const start = ease3(t, THUD - 0.4, THUD + 0.8) - ease3(t, THUD + 2, THUD + 4.8);
    const isLooking = t >= THUD + 1.6 && leaving < 0.5;
    return { lean: -1.4 * start, shrug: 3 * start, ex: isLooking ? 2 : 0, ey: isLooking ? -1 : 0, look: isIn3(t, THUD, THUD + 1.4) ? "shut" : "open" };
  };
  var goesOff2 = (x, y, w, h, u) => {
    if (u >= 1) return r2(x, y, w, h, INK2);
    const shut = Math.round((h / 2 - 1) * Math.min(1, u * 1.4));
    r2(x, y, w, shut, INK2);
    r2(x, y + h - shut, w, shut, INK2);
    if (u <= 0.7) return;
    r2(x, y + h / 2 - 1, w, 2, INK2);
    r2(x + w / 2 - 24 * (1 - u), y + h / 2 - 1, 48 * (1 - u), 1, PALE3);
  };
  var nightcap2 = (y, on) => {
    const from = dressed3.isTakenOff === true ? OFF_BY : 0;
    if (on <= from || dressed3.hasNightcap === true) return;
    nightcapOn2(12, y - Math.round(34 * (1 - ease3(on, from, 1))));
    dressed3.over?.();
  };
  var NIGHT2 = 240;
  var SIPS4 = [40, 54];
  var NODS3 = [120, 136, 141, 143];
  var WIDE_AWAKE2 = 150;
  var isStirring3 = (t) => isIn3(t % NIGHT2, ...SIPS4) || isIn3(t % NIGHT2, NODS3[0], NODS3[3]);
  var goodnight2 = (t, comes3, cocoa, leaving, isWoken = false) => {
    const cap3 = dressed3.hasNightcap === true ? 1 : comes3;
    const p2 = t % NIGHT2;
    const has = ease3(cocoa, 0, 1);
    const sip = during3(p2, ...SIPS4, 5) * (1 - leaving);
    const nod = (ease3(p2, NODS3[0], NODS3[1]) - ease3(p2, NODS3[2], NODS3[3])) * (1 - leaving);
    const isSettling = leaving === 0 && cocoa > 0 && cocoa < 0.5;
    const squash3 = (isSettling ? 1 : 0) + 2.4 * nod;
    const isAwake = isWoken || cap3 < 1 || cocoa < 0.5 || leaving > 0 || isIn3(p2, NODS3[3] - 1, WIDE_AWAKE2);
    const isShut3 = sip > 0.7 || nod > 0.6;
    lettingGo(has, BESIDE_HIM, () => him4({ squash: squash3, right: sip - has, look: isShut3 ? "shut" : isAwake ? "open" : "none", ey: cap3 < 1 ? -2 * (1 - ease3(cap3, 0, 1)) : 0 }));
    const y = 28 + Math.round(squash3);
    if (!isShut3 && !isAwake && clicked2.him?.(16, y + 4, 14) !== true) {
      dressed3.face?.(16, y + 4, 14);
      [16, 30].forEach((x) => paint2.isBlinking ? r2(x - 1, y + 6, 4, 1, INK2) : r2(x, y + 6, 2, 2, INK2));
    }
    nightcap2(y, cap3);
    if (has <= 0) return;
    const [a, b] = [HELD - sip * SIPS_BY, 48 - has * 13 - sip + nod];
    mug2(a, b, t);
  };
  var isGesturing2 = (scene3, t) => scene3 === "stuck" ? isPeering2(t) || isAsking2(t) : scene3 === "shielded" ? isShieldMoving(t) : scene3 === "spent" && isStirring3(t);
  var GIVES_OUT2 = 21.5;
  var NOTICED2 = [5, 20];
  var gaveOut2 = (u, hasFailed, hat5, isBlinking, worn3) => {
    const nudge = isIn3(u, 5.5, 7) || isIn3(u, 8.5, 10) ? 1 : 0;
    const shrug = during3(u, 11.5, 18, 2);
    const isReaching = isIn3(u, 4, 11);
    const top = 37 + Math.round(u < 1.5 ? -1 : -shrug);
    const lid = Math.round(13 - 12 * ease3(u, 17.5, 21));
    r2(17 + nudge, 45 - lid, 16, lid, GRAY2);
    if (lid > 2) r2(18 + nudge, 46 - lid, 14, lid - 2, BLACK3);
    if (lid === 13 && hasFailed) sign2(22 + nudge, 36, CROSS2, RED2);
    r2(14 + nudge, 45, 20, 2, PALE3);
    r2(14 + nudge, 47, 20, 1, GRAY2);
    if (hasFailed) [1, 4].forEach((from, i) => {
      const v = (u - from) / 9;
      const size = v > 0.6 ? 1 : 2;
      if (v > 0 && v < 1) r2(27 + i * 2 + Math.sin(v * 5) * 1.5, 30 - v * 9, size, size, LINE3);
    });
    miniLegs2(nudge);
    [
      [0, top + 4 - 3 * shrug],
      [12, top + 4 - (isReaching ? 3 : 3 * shrug)]
    ].forEach(([x = 0, y = 0]) => {
      r2(x + nudge, y, 2, 2, CLAY2);
      worn3?.arm((x > 0 ? 13 : 0) + nudge, Math.round(y), x > 0);
      worn3?.side((x > 0 ? 13 : 0) + nudge, Math.round(y) + 2, top + 5, x > 0);
    });
    r2(1 + nudge, top, 12, 46 - top, CLAY2);
    if (worn3 === void 0) ownHat2(1 + nudge, top, hat5);
    worn3?.body(1 + nudge, top, 46);
    if (u < 11) {
      const [x, y] = isReaching ? [14, 38] : [13, 41];
      r2(x + nudge, y, 2, 2, HAND2);
      worn3?.arm(x + nudge, y, true);
    }
    const ex = u < 11 ? 1 : 0;
    worn3?.face(3 + ex + nudge, top + 2);
    miniEyes2().map((q3) => q3 - 1).forEach((q3) => shrug > 0.5 || isBlinking ? r2(q3 + ex - (ex > 0 ? 1 : 0) + nudge, top + 3, 2, 1, INK2) : r2(q3 + ex + nudge, top + 2, 1, 2, INK2));
  };
  var coarselyGaveOut = (u, hasFailed, hat5, frame3, isBlinking, worn3) => {
    const isShrugging = isIn3(u, 12, 17);
    coarseLaptop(frame3, hasFailed ? RED2 : BLACK3, void 0, 1 + Math.round(3 * (1 - ease3(u, 17.5, 21))));
    coarseMini(MINI_TOP, hat5, worn3, isShrugging);
    if (!isShrugging) coarseHand(isIn3(u, 5.5, 7) || isIn3(u, 8.5, 10) || u >= 17 ? 0 : 1);
    coarseEyes(MINI_TOP, isShrugging || isBlinking ? "shut" : "open");
  };
  var callDrops2 = (x, y, w, h, hasFailed) => {
    r2(x, y, w, h, BLACK3);
    if (hasFailed) sign2(x + Math.floor(w / 2) - 3, y + Math.floor(h / 2) - 3, CROSS2, RED2);
  };
  var showsEnd2 = (how) => how === "stopped" ? 6 : 11;
  var leftOn2 = (one) => {
    const { drop: his2 } = paint2;
    paint2.drop = paint2.isCoarse ? Math.round(one.drop / DOWN) * DOWN : one.drop;
    if (one.what === "watch") (paint2.isCoarse ? coarseMonitor : monitor2)(one);
    else littleTerminal(one);
    paint2.drop = his2;
  };
  var COARSE_TICK = ["....gg", "g..gg.", ".ggg.."];
  var COARSE_CROSS = ["rr..rr", "..rr..", "rr..rr"];
  var outcome = (x, y, over, how) => {
    if (paint2.isCoarse) return how === "stopped" ? void 0 : dotted(68, 24, how === "completed" ? COARSE_TICK.map((row2) => row2.slice(0, 2 * Math.ceil(over * 3))) : COARSE_CROSS, { g: TERM_GREEN3, r: RED2 });
    if (how === "completed") sign2(x, y, TICK2.map((row2) => row2.slice(0, Math.ceil(over * 4))), TERM_GREEN3);
    else if (how === "failed") sign2(x + 1, y, CROSS2, RED2);
  };
  var littleTerminal = ({ t, over, how }) => {
    const { isCoarse } = paint2;
    if (isCoarse) {
      r2(62, 20, 22, 24, GRAY2);
      r2(64, 24, 18, 16, BLACK3);
      r2(64, 44, 16, 4, PALE3);
    } else {
      r2(63, 23, 21, 17, GRAY2);
      r2(64, 24, 19, 15, BLACK3);
      r2(71, 40, 5, 5, GRAY2);
      r2(67, 45, 13, 3, PALE3);
    }
    if (over === void 0 && isCoarse) {
      r2(66, 26, 2, 2, TERM_GREEN3);
      r2(70, 26, 8, 2, PAPER2);
      const last2 = Math.floor(t / 13);
      times2(2, (j) => {
        const long = pick3([12, 7, 10, 14, 6, 11, 8], last2 + j);
        r2(66, 30 + j * 6, j === 1 ? Math.min(long, t % 13 * 1.6) : long, 2, (last2 + j) % 4 === 0 ? GOLD2 : TERM_GRAY3);
      });
    } else if (over === void 0) {
      r2(66, 26, 1, 1, TERM_GREEN3);
      r2(67, 27, 1, 1, TERM_GREEN3);
      r2(66, 28, 1, 1, TERM_GREEN3);
      r2(69, 27, 4, 1, PAPER2);
      r2(74, 27, 6, 1, PAPER2);
      const last2 = Math.floor(t / 13);
      times2(3, (j) => {
        const long = pick3([12, 7, 10, 14, 6, 11, 8], last2 + j);
        const typed = j === 2 ? Math.min(long, t % 13 * 1.6) : long;
        r2(66, 30 + j * 3, typed, 1, (last2 + j) % 4 === 0 ? GOLD2 : TERM_GRAY3);
        if (j === 2) r2(67 + typed, 29 + j * 3, 1, 2, TERM_GREEN3);
      });
    } else outcome(69, 29, over, how);
  };
  var DOT2 = 1.5;
  var [SCREEN_BLUE, LAPTOP_BLUE] = ["#1d2a33", "#22333a"];
  var dots = (x, up, w, h, color) => put2(55.5 + x * DOT2, 38.5 - up * DOT2, w * DOT2, h * DOT2, color);
  var TYPES = [8, 32];
  var [NEXT, NEXT_LATER] = [240, 900];
  var lineAt = (t) => t < 10 * NEXT ? { line: Math.floor(t / NEXT), p: t % NEXT } : { line: 10 + Math.floor((t - 10 * NEXT) / NEXT_LATER), p: (t - 10 * NEXT) % NEXT_LATER };
  var isShutAt2 = (p2) => isIn3(p2, TYPES[1] + 3, TYPES[1] + 5) || isIn3(p2, 130, 132);
  var HOPS3 = 5.5;
  var hopAt = (u) => isIn3(u, 0.6, 1.4) || isIn3(u, 3.2, 4.2) ? 1 : isIn3(u, 1.4, 3.2) ? 2 : 0;
  var monitor2 = ({ t, over, how, news }) => {
    put2(54, 20, 30, 21, GRAY2);
    put2(55, 21, 28, 19, SCREEN_BLUE);
    put2(66, 41, 6, 4, GRAY2);
    put2(64, 45, 10, 3, PALE3);
    if (over !== void 0 && how === "stopped") return;
    put2(81, 40, 1, 1, RED2);
    const { line: line3, p: p2 } = lineAt(t);
    const isTyping2 = over === void 0 && news === void 0 && isIn3(p2, ...TYPES);
    const isGlad = news !== void 0 || over !== void 0 && how === "completed";
    const isSad = over !== void 0 && !isGlad;
    const up = isSad ? -1 : hopAt(news ?? (isGlad ? (over ?? 0) - 1 : 0));
    [1, 3, 6, 8].forEach((x) => dots(x, Math.max(1, 2 + up), 1, isSad ? 1 : 2, CLAY2));
    dots(1, 7 + up, 8, 5, CLAY2);
    dots(0, (isGlad ? 6 : 5) + up, 1, 1, CLAY2);
    dots(9, isGlad ? 6 + up : isTyping2 && Math.floor(p2 / 2) % 2 === 0 ? 5 : 4 + up, 1, 1, isGlad ? CLAY2 : HAND2);
    const isShut3 = isSad || !isGlad && isShutAt2(p2);
    (isGlad ? [2, 6] : [3, 7]).forEach((x) => dots(x, (isShut3 ? 5 : 6) + up, 1, isShut3 ? 1 : 2, INK2));
    if (over !== void 0) return outcome(72, 28, over, how);
    dots(11, 1, 7, 1, PALE3);
    dots(12, 6, 6, 5, GRAY2);
    dots(13, 5, 4, 3, LAPTOP_BLUE);
    times2(2, (j) => {
      const long = pick3([3, 2, 4, 2, 3, 4, 1], line3 + j);
      dots(13, 5 - j * 2, j === 0 ? long : Math.max(0, Math.min(long, Math.floor((p2 - TYPES[0]) / 5))), 1, (line3 + j) % 3 === 0 ? GOLD2 : TERM_GREEN3);
    });
  };
  var [SMALL_TICK, SMALL_CROSS] = [["..#", "#.#", ".#."], ["#.#", ".#.", "#.#"]];
  var coarseMonitor = ({ t, over, how, news }) => {
    r2(52, 16, 32, 28, GRAY2);
    r2(54, 20, 28, 20, BLACK3);
    r2(62, 44, 12, 4, PALE3);
    if (over !== void 0 && how === "stopped") return;
    const { p: p2 } = lineAt(t);
    const isGlad = news !== void 0 || over !== void 0 && how === "completed";
    const isTyping2 = over === void 0 && isIn3(p2, ...TYPES) && Math.floor(p2 / 3) % 2 === 0;
    r2(58, 24, 12, 12, CLAY2);
    [60, 66].forEach((x) => r2(x, 28, 2, 4, BLACK3));
    [58, 62, 64, 68].forEach((x) => r2(x, 36, 2, 4, CLAY2));
    r2(56, isGlad ? 28 : 32, 2, 4, CLAY2);
    r2(70, isGlad || isTyping2 ? 28 : 32, 2, 4, CLAY2);
    if (over === void 0) {
      r2(76, 28, 4, 8, GRAY2);
      return r2(74, 36, 6, 4, PALE3);
    }
    ;
    (isGlad ? SMALL_TICK : SMALL_CROSS).forEach((row2, j) => [...row2].forEach((dot3, i) => dot3 === "#" && r2(74 + i * 2, 24 + j * 4, 2, 4, isGlad ? TERM_GREEN3 : RED2)));
  };
  var mix5 = (a, b, p2) => a + (b - a) * p2;
  var bump3 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var soft2 = (x, y, w, h, color) => put2(half5(x), half5(y), half5(x + w) - half5(x), half5(y + h) - half5(y), color);
  var through2 = (v, from, to) => {
    const i = Math.max(1, from.findIndex((at5, j) => j === from.length - 1 || j > 0 && v <= at5));
    const [a = 0, b = 1, c = 0, d = 1] = [from[i - 1], from[i], to[i - 1], to[i]];
    return mix5(c, d, (v - a) / (b - a));
  };
  var bend2 = (draw3, cuts, toX, toY) => drawnBy2(draw3).forEach(([x, y, w, h, color]) => {
    const edges = [x, ...w > 7 ? cuts.filter((at5) => at5 > x + 0.01 && at5 < x + w - 0.01) : [], x + w];
    let last2;
    const lay3 = () => {
      if (last2 !== void 0) put2(last2[0], last2[1], last2[2] - last2[0], last2[3] - last2[1], color);
    };
    edges.slice(1).forEach((to, i) => {
      const from = edges[i] ?? to;
      const middle = (from + to) / 2;
      const left = half5(toX(from));
      const right = Math.max(left + 0.5, half5(toX(to)));
      const top = half5(toY(y, middle));
      const bottom = Math.max(top + 0.5, half5(toY(y + h, middle)));
      if (last2 !== void 0 && last2[1] === top && last2[3] === bottom) last2[2] = right;
      else {
        lay3();
        last2 = [left, top, right, bottom];
      }
    });
    lay3();
  });
  var LID4 = { left: 4, top: 0, wide: 40, tall: 19 };
  var SCREEN3 = { left: 6, top: 2, wide: 36, tall: 15 };
  var LAPTOP_HEIGHT2 = 26;
  var HOLLOW2 = 1.5;
  var seatOn2 = (flat) => mix5(24, 37, flat);
  var softLaptop2 = (flat, dent, drop, page6) => {
    const most = Math.max(0, Math.min(1, flat));
    const seat = seatOn2(flat) + drop;
    const wide = mix5(20, 26, flat);
    const base3 = mix5(23, 28, flat);
    const low = 48 - mix5(5, 4, most) + drop;
    soft2(24 - base3, low, base3 * 2, 3, PALE3);
    soft2(24 - base3, 48 + drop - mix5(2, 1.5, most), base3 * 2, 4, GRAY2);
    times2(11, (i) => soft2(24 + (i - 5) * (base3 - 3) / 5 - 1, low + 1, 2, 1, GRAY2));
    const was = [4, 6, 42, 44];
    const is = [24 - wide, 26 - wide, 22 + wide, 24 + wide];
    const toX = (x) => through2(x, was, is);
    const cuts = [wide - 1, 17, 15, 13, -13, -15, -17, 1 - wide].map((a) => through2(24 - a, is, was));
    const riseAt = (x) => {
      const a = Math.abs(toX(x) - 24);
      return a < 13 ? 0 : a < 15 ? 0.3 : a < 17 ? 0.7 : 1;
    };
    const edge4 = mix5(2, 1.5, most);
    const toY = (y, top) => through2(y, [0, 2, 17, 19], [top, top + edge4, low - edge4, low]);
    bend2(() => {
      r2(LID4.left, LID4.top, LID4.wide, LID4.tall, GRAY2);
      r2(SCREEN3.left, SCREEN3.top, SCREEN3.wide, SCREEN3.tall, BLACK3);
    }, cuts, toX, (y, x) => toY(y, seat - dent * riseAt(x) + (Math.abs(toX(x) - 24) > wide - 1 ? 1 : 0)));
    const give = dent * ease3(flat, 0.05, 0.6);
    bend2(page6, cuts, toX, (y, x) => toY(y, Math.max(seat, seatOn2(0) + drop) - give * riseAt(x)));
  };
  var perched2 = (top, sit, air, look, ex, ey, arms, give) => {
    const { drop } = paint2;
    paint2.drop = drop + top - 48 - air;
    if (sit < 1) him4({ look, ex, ey, left: arms, right: arms, squash: give });
    else {
      const down = Math.round(sit) + give;
      stub2(8, 36 + down - arms);
      stub2(35, 36 + down - arms, true);
      body2(12, 28 + down, 20 - down);
      r2(14, 47, 5, 2, HAND2);
      r2(29, 47, 5, 2, HAND2);
      eyes2(16 + ex, 32 + down + ey, look, 14);
    }
    paint2.drop = drop;
  };
  var ROUND4 = 45;
  var LANDS5 = 10;
  var SPRINGS2 = [15, 21];
  var SLIDES2 = [23, 35];
  var RESTS3 = 36;
  var sitsStill2 = (p2) => p2 >= RESTS3;
  var canLookUp2 = (p2) => p2 >= SLIDES2[0] + 1 && p2 <= RESTS3 - 1;
  var canGetOff2 = (p2) => p2 < 1.5 || p2 >= LANDS5 && p2 <= SPRINGS2[0] || p2 >= SPRINGS2[1];
  var LAST_PRESS2 = SLIDES2[0];
  var belt2 = (draw3, dx) => drawnBy2(draw3).forEach(([x, y, w, h, color]) => {
    const left = Math.max(SCREEN3.left, x + half5(dx));
    const right = Math.min(SCREEN3.left + SCREEN3.wide, x + half5(dx) + w);
    if (right > left) put2(left, y, right - left, h, color);
  });
  var batches2 = ({ n, p: p2, isLast }, line3) => {
    const [from, room] = [SCREEN3.left + 2, SCREEN3.wide - 4];
    const middle = SCREEN3.top + SCREEN3.tall / 2;
    const across = SCREEN3.wide + 4;
    const batch = (which, pressed2) => () => times2(4, (j) => drawnBy2(() => line3(which, j, from, room)).forEach(([x, y, w, h, color]) => put2(x, mix5(SCREEN3.top + 1 + j * 3.5 + y, middle, 0.92 * pressed2), w, h, color)));
    if (p2 < LANDS5) return belt2(batch(n, ease3(p2, 8.5, 10.5)), 0);
    const gone = isLast === true ? 0 : ease3(p2, ...SLIDES2);
    const settled3 = ease3(p2, ...SPRINGS2);
    const [long, thick] = [mix5(room, 14, settled3), mix5(6, 2, settled3)];
    belt2(() => put2(half5(from + (room - long) / 2), middle - thick / 2, half5(long), thick, CLAY2), -across * gone);
    if (gone > 0) belt2(batch(n + 1, 0), across * (1 - gone));
  };
  var compacting2 = (press3, line3, isCalled) => {
    if (paint2.isCoarse) return shoving(press3, isCalled);
    const { p: p2, up, sat, isLast = false, isGlad = false, isLeaving = false } = press3;
    const isOn2 = up >= 1 && !isLeaving;
    const u = (p2 - 1.5) / 7;
    const arc9 = isOn2 && u > 0 && u < 1 ? 22 * u * (1 - u) : 0;
    const air = Math.max(0, arc9 - 3);
    const free = Math.min(1, air / 2);
    const settling = isLeaving ? 0 : 0.12 * bump3(up, 0.6, 1) + 0.1 * bump3(sat, 0, 1);
    const [upFrom, upTo] = SPRINGS2;
    const flat = settling + (ease3(p2, 7.5, 10.5) + 0.06 * bump3(p2, 10, 13)) * (1 - ease3(p2, upFrom, upTo)) - 0.06 * bump3(p2, upTo - 1.5, upTo + 4) - 0.04 * free;
    const drop = LAPTOP_HEIGHT2 * (1 - ease3(up, 0, 1));
    if (up > 0) softLaptop2(flat, mix5(HOLLOW2, 4, Math.max(0, Math.min(1, flat))) * (1 - free), drop, () => batches2(press3, line3));
    const isBreath = isOn2 && !isLast && (isIn3(p2, 24, 27.5) || isIn3(p2, 31, 34.5));
    const isSmiling = isGlad && isLast && p2 > upFrom + 1;
    const [ex, ey] = isCalled ? [paint2.toMinis, 0] : !isLeaving && !isOn2 ? [0, 3] : isLeaving || isLast ? [0, 0] : [isIn3(p2, 25, 30.5) ? -3 : 0, isIn3(p2, 18, RESTS3) ? 2 : 0];
    const arms = arc9 > 2 || !isLeaving && isIn3(up, 0.3, 1) ? 2 : 0;
    const give = isBreath || isOn2 && sat >= 1 && p2 < 1.5 && p2 > 0 ? 1 : 0;
    perched2(Math.min(48, seatOn2(flat) + drop), 3 * ease3(sat, 0, 1) - Math.min(3, arc9), air, isSmiling ? "happy" : isOn2 && isIn3(p2, 7.5, upFrom + 1) ? "shut" : "open", ex, ey, arms, give);
  };
  var WOOD3 = "#8a5a3c";
  var [BOARD, HOME2] = [80, 12];
  var [WHOLE, KEYS2, STRIP, GAP] = [32, 4, 8, 2];
  var REACH3 = 32;
  var [ONCE, TWICE] = [[2, 3.5, 5, 8], [13, 15.1, 16.6, 21]];
  var [FIRST, BOUNCE, SECOND, ROW] = [16, 4, 8, 24];
  var ROW_GIVES = [18.6, 20.6];
  var [WALKS, COMES3] = [[23.5, 31], [30, 35.7]];
  var STILL_SHOVE = { n: 1, p: 6 };
  var INKS4 = [[TERM_GREEN3, GOLD2], [BLUE2, TERM_GREEN3], [GOLD2, BLUE2]];
  var inksOf2 = (n) => INKS4[(n + INKS4.length) % INKS4.length] ?? INKS4[0];
  var stripsBefore = (n) => 1 + n % INKS4.length;
  var sideOf = (n) => BOARD - STRIP * stripsBefore(n);
  var standsAt = (n) => sideOf(n) - WHOLE + KEYS2 - REACH3;
  var toStep2 = (v) => STEP * Math.round(v / STEP);
  var late = () => Math.round(half5(paint2.drop) / STEP) % 2 === 0 ? 0 : STEP;
  var laptop = (right, wide, n) => {
    const [left, room, by] = [right - wide + KEYS2, wide - KEYS2 - 2 * STEP, late()];
    const [first, last2] = inksOf2(n);
    r2(left, 12, wide - KEYS2, 28 + by, GRAY2);
    r2(left + 2, 16, wide - KEYS2 - 4, 24 + by, BLACK3);
    [[first, PAPER2, 0.8], [TERM_GRAY3, TERM_GRAY3, 0.6], [last2, TERM_GRAY3, 1]].forEach(([word, rest, long], j) => {
      r2(left + STEP, 16 + j * 8, Math.max(STEP, toStep2(long * room)), 4, rest);
      r2(left + STEP, 16 + j * 8, STEP, 4, word);
    });
    r2(left - KEYS2, 40 + by, wide, 4, PALE3);
    r2(left - KEYS2, 44 + by, wide, 4, GRAY2);
  };
  var strip = (left, n, gap3 = GAP) => {
    const [x, wide, by] = [left + gap3, STRIP - gap3, late()];
    const [first, last2] = inksOf2(n);
    r2(x, 12, wide, 28 + by, GRAY2);
    r2(x, 16 + by, wide, 8, first);
    r2(x, 32 + by, wide, 8, last2);
    r2(x, 40 + by, wide, 8, PALE3);
  };
  var shoving = ({ n, p: p2, up, sat, isLast = false, isGlad = false, isLeaving = false }, isCalled) => {
    const isLeaning = isIn3(p2, ONCE[1], ONCE[3]) || isIn3(p2, TWICE[1], TWICE[3]);
    const drawsBack = isIn3(p2, ONCE[0], ONCE[1]) || isIn3(p2, TWICE[0], TWICE[1]);
    const isNext = p2 >= WALKS[0];
    const now = isNext ? n + 1 : n;
    const shoved = toStep2(FIRST * ease3(p2, ONCE[1], ONCE[2]) - BOUNCE * ease3(p2, ONCE[3] - 0.3, ONCE[3] + 0.3) + SECOND * ease3(p2, TWICE[1], TWICE[2]));
    const further = stripsBefore(n) === INKS4.length ? toStep2(ROW * ease3(p2, ...ROW_GIVES)) : 0;
    const walked = Math.max(0, Math.min(1, (p2 - WALKS[0]) / (WALKS[1] - WALKS[0])));
    const at5 = mix5(standsAt(n) + shoved + further - (drawsBack ? STEP : 0), standsAt(n + 1), walked);
    const x = toStep2(mix5(at5, HOME2, at5 > HOME2 ? ease3(1 - up, 0, 0.9) : ease3(1 - up, 0.6, 1)));
    const { drop } = paint2;
    if (up > 0) {
      paint2.drop = drop + toStep2(36 * (1 - ease3(up, standsAt(now) < HOME2 ? 0.4 : 0, 1)));
      r2(BOARD, 12, 4, 36, WOOD3);
      const last2 = isNext ? 0 : sideOf(n) - STRIP + further;
      times2(stripsBefore(now), (i) => BOARD - STRIP * (i + 1) > last2 && strip(BOARD - STRIP * (i + 1), now - stripsBefore(now) + i));
      if (isNext) {
        paint2.drop += toStep2(36 * (1 - ease3(p2, ...COMES3)));
        laptop(sideOf(now), WHOLE, now);
      } else if (shoved < WHOLE - KEYS2 - STRIP) laptop(sideOf(n), WHOLE - shoved, n);
      else strip(last2, n, isLeaning ? 0 : GAP);
      paint2.drop = drop;
    }
    const isWaiting = !isLeaving && (up < 1 || isIn3(p2, ...COMES3));
    const isWalking = up < 1 ? x !== HOME2 : isIn3(p2, ...WALKS);
    const look = isGlad && isLast && p2 >= TWICE[3] ? "happy" : isLeaning && up === 1 ? "shut" : "open";
    const ex = look !== "open" || paint2.isBlinking ? 0 : isCalled ? paint2.toMinis : isWaiting ? 2 : isWalking ? isLeaving && x < HOME2 ? 3 : -3 : isLeaving ? 0 : 2;
    const isStriding = isWalking && x / STEP % 2 !== 0;
    him4({
      dx: x - HOME2,
      look,
      ex,
      ey: isWaiting && !isCalled ? 2 : 0,
      slid: isStriding ? [-2, 2, -2, 2] : look === "shut" ? [-2, -2, -2, -2] : [0, 0, 0, 0]
    });
    if (up === 1 && sat > 0.5 && !isIn3(p2, WALKS[0], COMES3[1])) hand2(x + REACH3 - STEP, 36);
  };

  // vendor/busy-clawd/hooks/mail.ts
  var isIn4 = (t, from, to) => t >= from && t < to;
  var mix6 = (from, to, p2) => from + (to - from) * p2;
  var during4 = (t, from, to, soft3) => ease3(t, from, from + soft3) - ease3(t, to - soft3, to);
  var isNodding2 = (t, from) => isIn4(t, from, from + 1.3) || isIn4(t, from + 2.6, from + 3.9);
  var WALL2 = "#33443c";
  var half6 = (n) => Math.round(n * 2) / 2;
  var picture4 = (x, y, rows2, inks3) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/([^.])\1*/g)) put2(half6(x) + run2.index, half6(y) + j, run2[0].length, 1, inks3[run2[1] ?? ""] ?? INK2);
  });
  var LEVEL2 = ["........##", ".....####.", "..#######.", "########..", "..lllllll.", ".....llll.", "........ll"];
  var CLIMB2 = ["##........", ".####.....", ".l######..", "..l#######", "..ll####..", "..llll....", "...ll.....", "...ll.....", "....l....."];
  var DIVE2 = ["....#.....", "...##.....", "...##.....", "..####....", "..####ll..", "..##llllll", ".###llll..", ".####.....", "##........"];
  var plane2 = (x, y, shape, isMirrored = false) => {
    const rows2 = isMirrored ? shape.map((row2) => [...row2].reverse().join("")) : shape;
    rows2.forEach((row2, j) => {
      for (const run2 of row2.matchAll(/[^.]+/g)) edge2(half6(x) + run2.index, half6(y) + j, run2[0].length, 1);
    });
    picture4(x, y, rows2, { "#": PAPER2, l: LINE3 });
  };
  var SHEET = "#e6eae4";
  var COARSE_PLANE = ["......##", "########", "..llllll", "......ll"];
  var coarsePlane = (x, y, isMirrored) => COARSE_PLANE.forEach((row2, j) => {
    for (const run2 of (isMirrored ? [...row2].reverse().join("") : row2).matchAll(/([^.])\1*/g)) put2(x + run2.index * 2, y + j * STEP, run2[0].length * 2, STEP, run2[1] === "l" ? LINE3 : SHEET);
  });
  var [WIDER, HIGHER] = [6, 9];
  var LETS_GO2 = 4;
  var fliesFor2 = (place) => 7.5 + place * 1.2;
  var landsAt2 = ({ flies }) => LETS_GO2 + flies;
  var opensAt2 = (one) => landsAt2(one) + (one.isDiving ? 2 : 1.5);
  var thrownFrom2 = ({ stub: [x, y] }, isRight) => [x + (isRight ? 8 : 0) - 9, y - 5];
  var BESIDE_IT = WIDTH2 - 13;
  var flying2 = (one, place, room, isOnRight = false) => {
    const { t, from, isDiving, fallen: fallen2 = 0 } = one;
    const { isCoarse } = paint2;
    const his2 = room * HELPER_WIDTH2 + LEFT2;
    const start = [isOnRight ? BESIDE_IT : his2 + from[0], isCoarse && isOnRight ? HIGHER + STEP : from[1]];
    const its = isOnRight ? WIDTH2 + place * HELPER_WIDTH2 : (room - 1 - place) * HELPER_WIDTH2;
    const way = isOnRight ? 1 : -1;
    const end = isDiving ? [its + INSET2 + 12, 50] : isCoarse ? [its + INSET2 + 16 + (isOnRight ? 0 : WIDER), 12 + HIGHER] : [its + INSET2 + 19, 25];
    const down = HEIGHT2 * fallen2 ** 2;
    const grid2 = isOnRight ? 0 : room * HELPER_WIDTH2;
    const fly = (x2, y2, shape) => isCoarse ? coarsePlane(grid2 + 4 * Math.round((x2 - (isOnRight ? 0 : WIDER) - grid2) / 4), STEP * Math.round((y2 - HIGHER) / STEP), isOnRight) : plane2(x2, y2, shape, isOnRight);
    if (t < LETS_GO2) return fly(start[0] - way * ease3(t, 2.6, 3.4), mix6(HEIGHT2 + (isCoarse ? HIGHER : 0), start[1], ease3(t, 0, 2.6)) + down, LEVEL2);
    if (t >= landsAt2(one)) return isDiving ? void 0 : fly(end[0], end[1] + down, LEVEL2);
    const far = way * (end[0] - start[0]);
    const bend3 = Math.min(far / 2, 26);
    const drop = isDiving ? 24 : bend3;
    const past = isCoarse && isOnRight && !isDiving ? 0.85 : 1;
    const spot = (p2) => {
      const gone = Math.min(1, p2 / past) * far;
      const lift3 = (isCoarse ? 24 : 15) * ease3(gone, 0, bend3) * (past < 1 ? 1 - ease3(p2, past, 1) : ease3(far - gone, 0, drop));
      return [start[0] + way * (gone - (1 - ease3(p2, 0, 0.1))), start[1] + (end[1] - start[1]) * (far > 60 ? ease3(gone, far - drop, far) : p2) - lift3];
    };
    const s = (t - LETS_GO2) / one.flies;
    const [x, y] = spot(s);
    const slope = (spot(Math.min(1, s + 0.06))[1] - y) / (0.06 * far);
    fly(x, Math.max(isCoarse ? HIGHER : 0.5, y) + down, fallen2 > 0 || slope > 0.7 ? DIVE2 : slope < -0.7 ? CLIMB2 : LEVEL2);
  };
  var READS2 = { page: 13, face: 14, nod: 6 };
  var READING_STILL2 = 5;
  var PUTS_AWAY2 = 9.5;
  var isHolding2 = ({ how, t }) => how === "page" && isIn4(t, 0, 12);
  var attends2 = ({ how, t }) => ({
    ey: how !== "page" ? 0 : t < 1 ? -1 : isIn4(t, 2, 7) ? 1 : 0,
    isNodding: how === "page" ? isIn4(t, 7, 8.2) || isIn4(t, 9.4, 10.6) : isNodding2(t, how === "face" ? 6 : 1)
  });
  var holdsAt2 = ({ t }) => 41 - 3 * ease3(t, 0, 1) * (1 - ease3(t, PUTS_AWAY2, 12));
  var heldPage2 = ({ t }) => {
    const open = ease3(t, 0, 2);
    const high = Math.round(4 + 7 * open);
    const x = half6(19 - 5 * open);
    const y = half6(27 + 2 * open + 18 * ease3(t, PUTS_AWAY2, 12));
    edge2(x, y, 10, high);
    put2(x, y, 10, high, PAPER2);
    if (open > 0.6) times2(3, (i) => put2(x + 2, y + 2 + i * 2.5, i === 2 ? 4 : 6, 1, LINE3));
  };
  var coarsePage = ({ t }) => {
    const [x, wide] = [17, 12];
    const [top, high] = t < 0.7 || paint2.drop > 0 ? [16, 3] : t < 1.4 ? [16, 4] : [20, 5];
    const away = t < PUTS_AWAY2 ? 0 : STEP * (1 + 2 * Math.floor((t - PUTS_AWAY2) / 0.7));
    within2(x, 0, x + wide, HEIGHT2 - STEP, () => {
      r2(x, top + away, wide, high * STEP, SHEET);
      [1, 3].filter((i) => i < high - 1).forEach((i) => r2(x + 2, top + away + i * STEP, i === 1 ? 8 : 6, paint2.isCoarsest ? STEP : 2, LINE3));
    });
  };
  var coarseFace = (x, y, w, h, { t }) => {
    const reaches4 = (from, to) => y + STEP * Math.round(h / STEP * ease3(t, from, to));
    within2(x, reaches4(12, READS2.face), x + w, reaches4(0, 1.5), () => {
      r2(x, y, w, h, CLAY2);
      [2, 8].forEach((q3) => r2(x + q3, y + STEP, 2, 4, INK2));
    });
  };
  var hisFace2 = (x, y, { t }) => {
    const top = y + Math.round(11 * ease3(t, 12, READS2.face));
    within2(x, top, x + 14, y + Math.round(11 * ease3(t, 0, 1.5)), () => {
      r2(x, y, 14, 11, WALL2);
      const slide = Math.round(12 * (1 - ease3(t, 0.5, 2.5)));
      r2(x + 2 + slide, y + 4, 10, 7, CLAY2);
      r2(x + 4 + slide, y + 6, 1, 2, INK2);
      r2(x + 9 + slide, y + 6, 1, 2, INK2);
    });
  };
  var ARRIVES2 = 11.5;
  var TYPED2 = 9;
  var PUSHED2 = 10.5;
  var POPS3 = 17;
  var TAKEN2 = 15;
  var SENT2 = 16.5;
  var GOT2 = 21.5;
  var isLetter2 = ({ way }) => LETTER2.turns.some(({ id }) => id === way);
  var messageOf2 = ({ way }) => MESSAGE2.turns.find(({ id }) => id === way);
  var isThrown2 = (show3) => messageOf2(show3)?.flies === true;
  var changesHands2 = ({ isGetting }) => isGetting ? POPS3 : PUSHED2;
  var opens2 = ({ isGetting }) => isGetting ? GOT2 : SENT2;
  var LEAST_READ2 = 10;
  var isReading2 = (show3) => isLetter2(show3) && show3.age === opens2(show3) && show3.away === void 0;
  var GOES2 = 5;
  var GONE2 = 7.7;
  var TUCKS2 = 3.4;
  var TUCKED2 = 7;
  var THINKS2 = 55;
  var THOUGHT2 = 2;
  var COMES4 = 4.2;
  var lastsFor2 = (show3) => messageOf2(show3)?.lasts ?? opens2(show3) + GONE2;
  var stillAt2 = (show3) => messageOf2(show3)?.holds ?? (show3.isGetting ? GOT2 : LETTER2.turns.find(({ id }) => id === show3.way)?.holds ?? 0);
  var holdsWork2 = (show3) => isThrown2(show3) ? 1 - ease3(show3.t, lastsFor2(show3) - 2, lastsFor2(show3)) : show3.isOver === true ? show3.over : 1;
  var placeAt2 = (place, isRight) => isRight ? { ...place, middle: place.middle + 8, side: [37, place.side[1]] } : place;
  var OUT_OF_SIGHT2 = HEIGHT2;
  var REAL2 = { "#": PAPER2, "-": LINE3, l: CLAY2 };
  var SEEN2 = { "#": "#a3b8ad", "-": "#5d766a", l: HAND2 };
  var LETTERS2 = [
    ["#########", "#-#####-#", "##-lll-##", "###lll###", "#########", "---------"],
    ["###########", "#-#######-#", "##-#####-##", "###-lll-###", "####lll####", "###########", "-----------"],
    ["#############", "#-#########-#", "##-#######-##", "###-#####-###", "####-lll-####", "#####lll#####", "#############", "-------------"],
    ["###############", "#-###########-#", "##-#########-##", "###--#####--###", "#####-lll-#####", "######lll######", "######lll######", "###############", "---------------"]
  ];
  var NOTE2 = ["##########", "#------###", "##########", "#----##ll#", "#######ll#", "----------"];
  var letter2 = (x, y) => {
    edge2(half6(x), half6(y), 15, 9);
    picture4(x, y, LETTERS2[3], REAL2);
  };
  var behind2 = ([x, y, w, h], draw3) => within2(x, y, x + w, y + h, draw3);
  var letterAt2 = (cx, cy, near3, [x, y, w, h]) => {
    const rows2 = LETTERS2[near3 < 0.2 ? 0 : near3 < 0.5 ? 1 : near3 < 0.8 ? 2 : 3] ?? LETTERS2[3];
    const [wide, high] = [rows2[0]?.length ?? 0, rows2.length];
    const [left, top] = [half6(cx - wide / 2), half6(cy - high / 2)];
    if (near3 >= 0.8) return letter2(left, top);
    within2(-LEFT2, 0, x - 2, HEIGHT2, () => {
      edge2(left, top, wide, high);
      picture4(left, top, rows2, REAL2);
    });
    within2(x - 2, 0, x + w, y + h, () => picture4(left, top, rows2, SEEN2));
  };
  var page3 = (x, y, wide, high) => {
    const [left, top, across, tall] = [half6(x), half6(y), Math.round(wide), Math.round(high)];
    edge2(left, top, across, tall);
    put2(left, top, across, tall, PAPER2);
    put2(left, top + tall - 1, across, 1, LINE3);
    times2(Math.floor((tall - 4) / 3), (i) => put2(left + 2, top + 2 + i * 3, across - (i % 2 === 0 ? 6 : 8), 1, LINE3));
    if (tall > 9) put2(left + across - 6, top + tall - 5, 3, 3, CLAY2);
  };
  var SMALL2 = { wide: 16, body: 11, high: 14 };
  var other2 = ([gx, gy, , gh], { x, down = 0, ex = 0, ey = 0, look = "open", step: step3 = -1, wave: wave5 = 0, busy = 0 }) => {
    const left = Math.round(gx + x);
    const top = Math.round(gy + gh - SMALL2.high + down);
    [1, 4, 10, 13].forEach((q3, i) => r2(left + q3, top + SMALL2.body, 2, 3 - (step3 === i % 2 ? 1 : 0), CLAY2));
    if (busy < 1) r2(left - 3, top + 5, 3, 3, CLAY2);
    if (busy < 2) r2(left + SMALL2.wide, top + 5 - wave5, 3, 3, CLAY2);
    r2(left, top, SMALL2.wide, SMALL2.body, CLAY2);
    [3, 12].forEach((q3) => {
      const at5 = left + q3 + ex;
      if (look === "open") return r2(at5, top + 3 + ey, 1, 3, INK2);
      if (look === "shut") return r2(at5 - 1, top + 4, 3, 1, INK2);
      r2(at5 - 1, top + 4, 1, 1, INK2);
      r2(at5, top + 3, 1, 1, INK2);
      r2(at5 + 1, top + 4, 1, 1, INK2);
    });
  };
  var stepping2 = (u, ...walks) => walks.some(([from, to]) => isIn4(u, from, to)) ? Math.floor(u / 1.2) % 2 : -1;
  var reads2 = ([gx, gy, , gh], x, down, open) => {
    const top = gy + gh - 7 + down;
    const left = Math.round(gx + x) + 3;
    const fold2 = Math.round(top + NOTE2.length * (1 - open));
    within2(gx, 0, WIDTH2, fold2, () => picture4(left, top, LETTERS2[0], SEEN2));
    within2(gx, fold2, WIDTH2, HEIGHT2, () => picture4(left, top, NOTE2, SEEN2));
    [1, 13].forEach((q3) => r2(gx + x + q3, top + 1, 2, 2, HAND2));
  };
  var middleOf2 = ([, , w]) => Math.round((w - SMALL2.wide) / 2) + 1;
  var asideOf2 = ([, , w]) => w - SMALL2.wide - 5;
  var heldBy2 = ([gx, gy, , gh], x, down) => [gx + x - 4, gy + gh - 7 + down];
  var ALONG2 = 12;
  var BACK2 = 1.2;
  var LOOKS_UP2 = 11;
  var following2 = (read, wide, lines) => {
    const page6 = ALONG2 * lines;
    const p2 = read % (5 * page6 + 2 * LOOKS_UP2);
    const looks = (from) => during4(p2, from, from + LOOKS_UP2, BACK2);
    const up = looks(2 * page6) + looks(5 * page6 + LOOKS_UP2);
    const q3 = p2 < 2 * page6 ? p2 : Math.min(5 * page6, Math.max(2 * page6, p2 - LOOKS_UP2));
    const line3 = Math.floor(q3 / ALONG2) % lines;
    const back = ease3(q3 % ALONG2, ALONG2 - BACK2, ALONG2);
    return { along: Math.min(wide, Math.floor(q3 % ALONG2 / (ALONG2 - BACK2) * (wide + 1))) * (1 - back), down: mix6(line3, (line3 + 1) % lines, back), up };
  };
  var BLINKS2 = [16, 40, 43, 96, 122, 166];
  var isShut2 = (read) => BLINKS2.some((at5) => isIn4(read % 187, at5, at5 + 2));
  var waiting2 = (read) => {
    const p2 = read % 187;
    return { ex: -1, ey: isIn4(p2, 64, 78) || isIn4(p2, 140, 150) ? 1 : 0, look: isShut2(read) ? "shut" : "open", step: stepping2(p2, [108, 112.8]) };
  };
  var studying2 = (read, g) => {
    const { along: along4, down, up } = following2(read, 2, 2);
    const stays = 1 - ease3(g, 0, 1);
    return { ex: mix6(along4 - 1, -2, up) * stays, ey: down * (1 - up) * stays, look: g > 0 ? "happy" : isShut2(read) ? "shut" : "open", busy: 2 };
  };
  var watching2 = (u, from, g) => ({
    // A smile is wider than an open eye, and there is just room for it this far to the side.
    ex: 2 * ease3(u, from, from + 1) - ease3(g, 0, 0.6) - ease3(g, GOES2, GONE2),
    ey: 0,
    isAside: false,
    look: isIn4(g, 0.6, GONE2) ? "happy" : void 0,
    lift: 0
  });
  var says2 = (g) => ({ ex: -1, look: "happy", wave: (3 + Math.sin(g * 1.8)) * during4(g, 0, GOES2 + 1, 1) });
  var hops2 = (g) => 2 * Math.sin(Math.min(1, g / 3) * Math.PI);
  var thoughtOf2 = (read, g, away) => ({
    t: Math.max(0, read - THINKS2),
    size: Math.max(0, Math.min(1, (read - THINKS2) / THOUGHT2, 1 - g / THOUGHT2, 1 - away / 0.4))
  });
  var towards2 = (rest, [x, y], p2) => {
    const from = rest ?? [x, OUT_OF_SIGHT2];
    return p2 <= 0 ? rest === void 0 ? OUT_OF_SIGHT2 : 0 : [mix6(from[0], x, p2), mix6(from[1], y, p2)];
  };
  var lowOf2 = (one) => typeof one === "number" ? one : OUT_OF_SIGHT2;
  var goesAway2 = (away) => ({
    drops: OUT_OF_SIGHT2 * Math.min(1, away / 0.55) ** 2,
    leaves: ease3(away, 0, 0.6),
    slackens: 1 - ease3(away, 0, 0.45),
    returns: ease3(away, 0.5, 1)
  });
  var letsGo2 = (one, away) => {
    const { drops, returns } = goesAway2(away);
    if (away === 0) return one;
    if (typeof one === "number") return one * (1 - returns);
    return drops < OUT_OF_SIGHT2 ? [one[0], one[1] + drops] : OUT_OF_SIGHT2 * (1 - returns);
  };
  var rounded2 = (i, tall) => Math.sqrt(Math.max(0, 1 - ((i + 0.5) / (tall / 2) - 1) ** 2));
  var TALL2 = 17;
  var bulge2 = ([x], y, far) => times2(TALL2, (i) => {
    const e = Math.round(far * rounded2(i, TALL2));
    if (e < 1) return;
    r2(x - 2 - e, y - TALL2 / 2 + i, 2, 1, GRAY2);
    r2(x - e, y - TALL2 / 2 + i, e, 1, WALL2);
  });
  var GIVES3 = "#50685c";
  var SHINES2 = "#a9beb3";
  var pocket2 = ([x], y, far) => times2(TALL2, (i) => {
    const e = Math.round(far * rounded2(i, TALL2));
    if (e < 1) return;
    const top = y - TALL2 / 2 + i;
    r2(x - 2, top, e + 1, 1, GIVES3);
    r2(x - 1 + e, top, 2, 1, GRAY2);
    if (i < TALL2 / 2 && e > 2) r2(x - 2 + e, top, 1, 1, SHINES2);
  });
  var wobble2 = (since) => since < 0 || since > 4.5 ? 0 : 4 * Math.abs(Math.cos(since * 1.5)) * (1 - since / 4.5);
  var popping2 = (u, from, g) => {
    const p2 = Math.max(0, Math.min(1, (u - from) / 3)) - 1;
    return 16 * (ease3(g, GOES2, GONE2) - (2.4 * p2 ** 3 + 1.4 * p2 ** 2));
  };
  var pushesIn2 = ({ u, g, read, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway2(away);
    const push = ease3(u, 6, PUSHED2);
    const down = popping2(u, 0.2, g) + 16 * leaves - hops2(g);
    const x = asideOf2(glass);
    const cy = side[1] + 4.5;
    const rises = (HEIGHT2 - side[1]) * (1 - ease3(u, 3.2, 5.6));
    const cx = mix6(side[0], gx - 6, push) + 7.5;
    const holding = [Math.min(side[0] - 1, cx - 9.5), side[1] + 3 + rises];
    const right = u < 3.2 ? OUT_OF_SIGHT2 * ease3(u, 1.4, 3.2) : u < PUSHED2 - 1 ? holding : towards2(hands[1], holding, 1 - ease3(u, PUSHED2 - 1, PUSHED2 + 1.5));
    return {
      ...watching2(u, 5, g),
      thought: thoughtOf2(read, g, away),
      low: [0, lowOf2(letsGo2(right, away))],
      screen: () => {
        r2(gx, gy, gw, gh, WALL2);
        other2(glass, { x, down, ...u < TAKEN2 ? { ex: -1, look: isIn4(u, 2.6, 5.6) ? "happy" : "open", busy: u > PUSHED2 + 2 ? 1 : 0 } : studying2(read, g) });
        if (u >= TAKEN2) reads2(glass, x, down, ease3(u, TAKEN2, SENT2));
      },
      front: () => {
        if (isIn4(u, 3.2, PUSHED2)) {
          pocket2(glass, cy, Math.max(0, cx + 9.5 - gx) * ease3(u, 5.5, 8) * slackens);
          letterAt2(cx, cy + rises + drops, 1, glass);
        } else if (u >= PUSHED2) {
          bulge2(glass, cy, wobble2(u - PUSHED2) * slackens);
          const takes = ease3(u, PUSHED2 + 0.5, PUSHED2 + 3);
          const brings = ease3(u, PUSHED2 + 3, TAKEN2);
          const [hx, hy] = heldBy2(glass, x, down);
          if (u < TAKEN2) behind2(glass, () => letterAt2(mix6(mix6(gx + 5, hx, takes), gx + x + 7.5, brings), mix6(cy, hy, takes) + 3 * brings + 30 * leaves, 0.75 * (1 - takes), glass));
        }
        holds2(letsGo2(right, away));
      }
    };
  };
  var holds2 = (one) => {
    if (typeof one !== "number") hand2(one[0], one[1]);
  };
  var tucked2 = (g) => (HEIGHT2 + 4) * ease3(g, TUCKS2, TUCKED2);
  var comesUp2 = (g) => OUT_OF_SIGHT2 * (1 - ease3(g, TUCKED2, TUCKED2 + 2));
  var comesThrough2 = ({ u, read, g, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway2(away);
    const down = popping2(u, 6, g) + 16 * leaves - hops2(g);
    const tries = 4 * during4(u, 11.6, 13, 0.7);
    const push = ease3(u, 13, POPS3);
    const x = mix6(asideOf2(glass), 11, ease3(u, 10.6, 11.8)) - 5 * push + (middleOf2(glass) - 4) * ease3(u, POPS3 + 0.5, POPS3 + 3);
    const cy = side[1] + 4.5;
    const [hx, hy] = heldBy2(glass, x, down);
    const hop = ease3(u, POPS3, POPS3 + 1.8);
    const at5 = mix6(gx - 9, side[0], hop);
    const { along: along4, down: line3, up } = following2(read, 2, 3);
    const y = side[1] - 3 * Math.sin(hop * Math.PI) + 2 * up + tucked2(g);
    const right = g < TUCKED2 ? towards2(hands[1], [at5 - 2, y + 3], ease3(u, POPS3 - 2.5, POPS3)) : comesUp2(g);
    const starts = ease3(u, POPS3 + 3, GOT2) * (1 - ease3(g, 0, 1));
    return {
      ex: (ease3(u, 8.6, 9.4) + ease3(u, 11.2, 12)) * (1 - ease3(g, GOES2, GONE2)) - (2 - along4) * (1 - up) * starts,
      ey: line3 * (1 - up) * starts,
      isAside: false,
      look: isIn4(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf2(read, g, away),
      low: [0, lowOf2(letsGo2(right, away))],
      screen: () => {
        r2(gx, gy, gw, gh, WALL2);
        other2(glass, {
          x,
          down,
          ...u < GOT2 ? { ex: -1, look: isIn4(u, 8.8, 10.8) ? "happy" : "open", step: stepping2(u, [10.6, 11.8], [13.5, 16.5], [POPS3 + 0.5, POPS3 + 3]) } : g === 0 ? waiting2(read) : says2(g)
        });
      },
      front: () => {
        if (u < POPS3) {
          const cx = hx - tries * 0.5 - 7 * push;
          const mid = mix6(hy, cy, ease3(u, 10.8, 12));
          const near3 = 0.75 * push;
          const from = cx - (near3 < 0.2 ? 4.5 : near3 < 0.5 ? 5.5 : 6.5);
          bulge2(glass, cy, Math.max(tries * 0.7, push > 0 ? gx - from + 2 : 0) * slackens);
          within2(gx - 40, gy, gx + gw, gy + gh, () => letterAt2(cx + (push > 0 ? 24 * leaves : 0), mid + 24 * leaves, near3, [gx - 40, gy, gw + 40, gh]));
          behind2(glass, () => r2(cx + 3 * near3 + 3, mid + 24 * leaves, 3, 2, HAND2));
        } else {
          bulge2(glass, cy, wobble2(u - POPS3) * 1.5 * slackens);
          const open = ease3(u, POPS3 + 2, POPS3 + 4);
          if (open === 0) letter2(at5, y + drops);
          else if (g < TUCKED2) page3(at5, y - 3 * open + drops, 15, 9 + 6 * open);
        }
        holds2(letsGo2(right, away));
      }
    };
  };
  var lapOf2 = ({ middle, eyes: high }) => [middle - 8, high + 5];
  var reach4 = ([gx, , gw], x, at5, y) => within2(-LEFT2, 0, gx + gw, HEIGHT2, () => {
    r2(at5, y, Math.max(0, gx + x - at5), 3, CLAY2);
    r2(at5, y, 3, 3, HAND2);
  });
  var frontOf2 = ({ glass, pass }) => Math.max(2, pass[0] + 17 - glass[0]);
  var walking4 = (glass, u, from, g) => mix6(glass[2] + (g === 0 ? 10 : 4), middleOf2(glass), ease3(u, from, from + 3.4) - ease3(g, GOES2, GONE2 + 0.5));
  var isTaken2 = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway2(away);
    const near3 = ease3(u, 5.6, 8) - ease3(u, PUSHED2 + 0.5, PUSHED2 + 4);
    const x = walking4(glass, u, 0, g) + (frontOf2(place) - middleOf2(glass)) * near3 + (gw + 12) * leaves;
    const isReaching = isIn4(u, 7.4, PUSHED2 + 2.6);
    const [lx, ly] = lapOf2(place);
    const offer = ease3(u, 5.5, 8);
    const at5 = mix6(lx, pass[0], offer);
    const y = mix6(ly, pass[1], offer) + (HEIGHT2 - ly) * (1 - ease3(u, 3.4, 5.4));
    const stub3 = Math.min(gy + gh - 6, pass[1] + 1);
    const fetches = OUT_OF_SIGHT2 * ease3(u, 1.6, 3.4);
    const left = u < 3.4 ? fetches : towards2(hands[0], [at5 - 2, y + 3], 1 - ease3(u, PUSHED2, PUSHED2 + 2.5));
    const right = u < 3.4 ? fetches : towards2(hands[1], [Math.min(at5, lx + 2) + 13, y + 3], 1 - ease3(u, 6, 8.4));
    const both = (ease3(u, 0, 3.4) - ease3(u, PUSHED2 + 1, PUSHED2 + 4)) * (1 - goesAway2(away).returns);
    return {
      ...watching2(u, 5.4, g),
      ey: isIn4(u, 3.6, 5.4) ? 1 : 0,
      thought: thoughtOf2(read, g, away),
      low: [lowOf2(letsGo2(left, away)), lowOf2(letsGo2(right, away))],
      both,
      screen: () => {
        r2(gx, gy, gw, gh, WALL2);
        other2(glass, {
          x,
          down: -hops2(g),
          ...u < TAKEN2 ? { ex: away === 0 ? -1 : 0, look: isIn4(u, 3.4, 5.6) ? "happy" : "open", busy: isReaching || u > PUSHED2 + 2 ? 1 : 0 } : studying2(read, g),
          step: away > 0 ? Math.floor(away * 6) % 2 : g > 0 ? stepping2(g, [GOES2, GONE2]) : stepping2(u, [0, 3.2], [5.6, 8], [PUSHED2 + 0.5, PUSHED2 + 4])
        });
        if (u >= TAKEN2) reads2(glass, x, -hops2(g), ease3(u, TAKEN2, SENT2));
      },
      front: () => {
        if (isIn4(u, 3.4, PUSHED2)) letter2(at5, y + drops);
        if (isIn4(u, 7.4, PUSHED2)) reach4(glass, x, mix6(gx + x - 3, pass[0] + 13, ease3(u, 7.4, 9) * (1 - leaves)), stub3);
        if (isIn4(u, PUSHED2, TAKEN2)) {
          const back = ease3(u, PUSHED2, PUSHED2 + 3);
          const [hx, hy] = heldBy2(glass, x, 0);
          const brings = ease3(u, PUSHED2 + 3, TAKEN2);
          const cx = mix6(mix6(pass[0] + 7.5, hx, Math.max(back, leaves)), gx + x + 7.5, brings);
          letterAt2(cx, mix6(pass[1] + 4.5, hy, back) + 3 * brings, 1 - Math.max(back, leaves), glass);
          if (isReaching) reach4(glass, x, Math.min(cx + mix6(5.5, 2.5, back), gx + x - 3), mix6(stub3, gy + gh - 9, back));
        }
        holds2(letsGo2(left, away));
        holds2(letsGo2(right, away));
      }
    };
  };
  var leansOut2 = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway2(away);
    const near3 = ease3(u, 11, 13.6) - ease3(u, POPS3 + 1.5, POPS3 + 4);
    const x = walking4(glass, u, 5.4, g) + (frontOf2(place) - middleOf2(glass)) * near3 + (gw + 12) * leaves;
    const out = ease3(u, 12.6, 15.8);
    const isReaching = isIn4(u, 12.6, POPS3 + 2);
    const [lx, ly] = lapOf2(place);
    const open = ease3(u, POPS3 + 2.5, POPS3 + 4.5);
    const at5 = mix6(pass[0], lx, ease3(u, POPS3 + 0.4, POPS3 + 2)) - open;
    const { along: along4, down: line3, up } = following2(read, 3, 2);
    const y = mix6(pass[1], ly, ease3(u, POPS3, POPS3 + 1)) + up + tucked2(g);
    const wide = 15 + 2 * open;
    const takes = ease3(u, POPS3 - 2.5, POPS3);
    const [left, right] = g >= TUCKED2 ? [comesUp2(g), comesUp2(g)] : [towards2(hands[0], [at5 - 2, y + 2], takes), towards2(hands[1], [at5 + wide - 2, y + 2], takes)];
    const both = (ease3(u, POPS3 - 4, POPS3 - 0.6) - ease3(g, TUCKED2, TUCKED2 + 3)) * (1 - goesAway2(away).returns);
    const stub3 = Math.min(gy + gh - 6, pass[1] + 1);
    const starts = ease3(u, POPS3 + 0.5, POPS3 + 1.5) * (1 - up) * (1 - ease3(g, 0, 1));
    return {
      ex: mix6((ease3(u, 8, 9) + ease3(u, 11.2, 12)) * (1 - ease3(g, GOES2, GONE2)), along4 - 2, starts),
      ey: line3 * starts,
      isAside: false,
      look: isIn4(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf2(read, g, away),
      low: [lowOf2(letsGo2(left, away)), lowOf2(letsGo2(right, away))],
      both,
      screen: () => {
        r2(gx, gy, gw, gh, WALL2);
        other2(glass, {
          x,
          down: -hops2(g),
          ...u < GOT2 ? { ex: away > 0 ? 0 : -1, look: isIn4(u, 8.8, 11) ? "happy" : "open", busy: isReaching ? 1 : 0, step: stepping2(u, [5.4, 8.6], [11, 13.6], [POPS3 + 1.5, POPS3 + 4]) } : g === 0 ? waiting2(read) : { ...says2(g), step: stepping2(g, [GOES2, GONE2]) },
          ...away > 0 && { step: Math.floor(away * 6) % 2 }
        });
      },
      front: () => {
        const [hx, hy] = heldBy2(glass, x, 0);
        if (u < POPS3) {
          const cx = mix6(hx, pass[0] + 7.5, out * (1 - leaves));
          letterAt2(cx, mix6(hy, pass[1] + 4.5, out), out * (1 - leaves), glass);
          if (isReaching) reach4(glass, x, Math.min(gx + x - 3, cx + mix6(3.5, 5.5, out)), mix6(gy + gh - 9, stub3, out));
          else behind2(glass, () => r2(cx + 3, hy, 3, 2, HAND2));
        } else {
          const back = Math.max(ease3(u, POPS3, POPS3 + 2), leaves);
          if (isReaching) reach4(glass, x, mix6(pass[0] + 13, gx + x - 3, back), mix6(stub3, gy + gh - 9, back));
          if (open === 0) letter2(at5, y + drops);
          else if (g < TUCKED2) page3(at5, y + drops, wide, 9 + 2 * open);
        }
        holds2(letsGo2(left, away));
        holds2(letsGo2(right, away));
      }
    };
  };
  var portrait2 = (x, floor, { color, worn: worn3 }, isShut3) => {
    r2(x - 6, floor - 8, 12, 8, CLAY2);
    pictured(() => worn3 === void 0 ? ownHat2(x - 6, floor - 8, color) : worn3.body(x - 6, floor - 8, floor));
    worn3?.face(x - 4, floor - 6);
    [x - 4, x + 3].forEach((q3) => r2(q3, floor - (isShut3 ? 5 : 6), 1, isShut3 ? 1 : 2, INK2));
  };
  var calls2 = ({ to = 0, was, isSeen }, u, away, { glass }, known3) => {
    const { leaves } = goesAway2(away);
    return {
      ex: 0,
      ey: 0,
      isAside: isSeen === true && u > TYPED2 + 1 && away === 0,
      lift: 0,
      low: [0, 0],
      screen: () => {
        const [x, y, w, h] = glass;
        r2(x, y, w, h, WALL2);
        const comes3 = was === void 0 ? ease3(u, 0, 2) : ease3(u, 1, 2.5);
        if (was !== void 0 && comes3 === 0) portrait2(x + 9, y + h - 1 + 14 * ease3(u, 0, 1), known3(was), false);
        else portrait2(x + 9, y + h - 1 + 14 * Math.max(1 - comes3, leaves), known3(to), isSeen !== true && isNodding2(u, ARRIVES2 - 0.5));
        const go = Math.max(ease3(u, TYPED2, ARRIVES2), leaves);
        const left = x + 13 - go * 13;
        const wide = Math.round((w - 15) * (1 - go) * comes3);
        if (wide < 2) return;
        r2(left + 1, y + 2, wide, 8, PAPER2);
        r2(left + 1, y + 10, 2, 2, PAPER2);
        r2(left + 3, y + 4, Math.min(wide - 4, u * 2), 2, CLAY2);
        r2(left + 3, y + 7, Math.min(wide - 7, Math.max(0, u - 5) * 2.4), 1, LINE3);
      }
    };
  };
  var throws2 = (_, t, away) => ({ ex: 0, ey: 0, isAside: isIn4(t, 1, 9) && away === 0, lift: 5 * during4(t, 0.5, 7, 2.5) * (1 - ease3(away, 0, 1)), low: [0, 0] });
  var MESSAGE2 = {
    id: "message",
    title: "Messaging a subagent",
    when: "When Claude writes to one of its own agents",
    turns: [
      { id: "plane", name: "A paper plane", flies: true, still: 7, lasts: 9, next: 7, holds: 0, pose: throws2 },
      { id: "call", name: "A call", still: 12, lasts: 15, next: 12.5, holds: 8, pose: calls2 }
    ]
  };
  var LETTER2 = {
    id: "letter",
    title: "Letters between sessions",
    when: "When Claude writes to another session, or hears from one",
    turns: [
      { id: "jelly", name: "Pushed through the screen", still: 9, holds: 5.6, gives: pushesIn2, gets: comesThrough2 },
      { id: "walk", name: "Handed over", still: 9.5, holds: 5.4, gives: isTaken2, gets: leansOut2 }
    ]
  };
  var VISITOR = [".cccccc.", ".ckcckc.", "cccccccc"];
  var WAVING = [".cccccc.", ".ckcckcc", "ccccccc."];
  var HAS_PAGE = "ccwwwwcc";
  var [LEGS, GOES_ON, PAGE_ENDS] = ["..c..c..", ".cccccc.", "..wllw.."];
  var ENVELOPE = ["wllllw", "wwrrww"];
  var OPENED = ["wwwwww", "wllllw", "wwwwww", "wlllww"];
  var INKS5 = { c: CLAY2, k: INK2, w: PAPER2, l: LINE3, r: RED2 };
  var steps = (n) => STEP * Math.round(n / STEP);
  var whole2 = (n) => 2 * STEP * Math.round(n / (2 * STEP));
  var handsOver = ({ u, read, g, away }, { glass, side, eyes: face2 }, isGetting) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway2(away);
    const down = steps(popping2(u, isGetting ? 6 : 0.2, g) + 16 * leaves);
    const x = STEP * Math.floor((gx + gw - 16) / STEP);
    const top = whole2(gy + gh - 14) + down;
    const [near3, high] = [STEP * Math.floor((gx - 14) / STEP), whole2(Math.max(side[1], face2 - 1))];
    const [far, low] = [x - 12, top + 2 * STEP];
    const p2 = isGetting ? 1 - ease3(u, 12, POPS3) : ease3(u, 6.5, PUSHED2);
    const rises = isGetting ? 0 : (HEIGHT2 - high) * (1 - ease3(u, 2.5, 5));
    const isOpen = isGetting && u >= POPS3 + 2;
    const fetches = isGetting ? g < TUCKED2 ? OUT_OF_SIGHT2 * ease3(u, POPS3 - 2.5, POPS3) : comesUp2(g) : OUT_OF_SIGHT2 * (ease3(u, 1.4, 3.2) - ease3(u, PUSHED2, PUSHED2 + 1.5));
    return {
      ...watching2(u, 5, g),
      // What he was given is right beside his face, so he looks straight ahead over it, and smiles once it is gone.
      ...isGetting && { ex: 2 * during4(u, 8.6, 13.5, 1), look: isIn4(g, TUCKS2 + 2, GONE2) ? "happy" : void 0 },
      thought: thoughtOf2(read, g, away),
      low: [0, lowOf2(letsGo2(fetches, away))],
      screen: () => {
        r2(gx, gy, gw, gh, WALL2);
        const hasPage = !isGetting && u >= TAKEN2 && g === 0;
        const upper = g > 0 && g < GOES2 + 1 && Math.floor(g * 0.8) % 2 === 0 ? WAVING : VISITOR;
        const hasLegs = (gy + gh) % (2 * STEP) === 0;
        const seen = [upper[0], upper[1], hasPage ? HAS_PAGE : upper[2], !hasLegs ? GOES_ON : hasPage ? PAGE_ENDS : LEGS];
        dotted(x, top, g === 0 && read > 0 && isShut2(read) ? seen.map((row2) => row2.replaceAll("k", "c")) : seen, INKS5);
      },
      front: () => {
        if (!isGetting && (u < 2.5 || u >= TAKEN2)) return;
        const [at5, y] = [mix6(near3, far, p2), whole2(mix6(high, low, p2) + rises + drops + tucked2(g) * (isGetting ? 1 : 0))];
        const draw3 = () => dotted(STEP * Math.round(at5 / STEP), y, isOpen ? OPENED : ENVELOPE, INKS5);
        if (p2 === 1) return behind2(glass, draw3);
        draw3();
        if (p2 < 0.3) r2(near3 - STEP, y + STEP, STEP, STEP, HAND2);
      }
    };
  };
  var stage2 = (show3, at5, isRight, known3) => {
    const { way, isGetting, t, away = 0 } = show3;
    const place = placeAt2(at5, isRight);
    const message = messageOf2(show3);
    if (message !== void 0) return message.pose(show3, t, away, place, known3);
    if (paint2.isCoarse) return handsOver({ u: Math.min(t, opens2(show3)), read: show3.line ?? 0, g: Math.max(0, t - opens2(show3)), away }, place, isGetting);
    const { gives, gets } = LETTER2.turns.find(({ id }) => id === way) ?? { gives: pushesIn2, gets: comesThrough2 };
    return (isGetting ? gets : gives)({ u: Math.min(t, opens2(show3)), read: show3.line ?? 0, g: Math.max(0, t - opens2(show3)), away }, place);
  };

  // vendor/busy-clawd/hooks/nap.ts
  var mix7 = (from, to, p2) => from + (to - from) * p2;
  var at2 = (from, to, p2) => Math.round(mix7(from, to, p2));
  var bump4 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var REPEATS2 = 3;
  var WAITS2 = 5;
  var TURNS3 = 3.5;
  var [REPEATS_THERE, TURNS_THERE] = [1, 5];
  var typedAt2 = (t, most, isInTerminal) => {
    if (t < WAITS2) return { letters: t < 0 ? 0 : 1, turned: 1 };
    const [repeats, turns] = isInTerminal ? [REPEATS_THERE, TURNS_THERE] : [REPEATS2, TURNS3];
    const fills = most / repeats;
    const p2 = (t - WAITS2) % (fills + turns);
    return p2 < fills ? { letters: Math.min(most, 1 + Math.floor(p2 * repeats + 1e-3)), turned: 1 } : { letters: 0, turned: (p2 - fills) / turns };
  };
  var BEFORE_KEY2 = -25;
  var STILL_PAGE2 = 8;
  var PITCH2 = 5;
  var roomOn = (w, h, isInTerminal) => isInTerminal ? [Math.floor(w / ACROSS2) - 2, Math.floor(h / DOWN)] : [Math.floor((w - 2) / PITCH2), Math.floor((h - 2) / PITCH2)];
  var isWritten = (t, [, , w, h], isInTerminal = false) => {
    const [across, down] = roomOn(w, h, isInTerminal);
    return typedAt2(t, across * down, isInTerminal).letters >= across;
  };
  var letters2 = (x, y, across, many) => {
    const lines = Math.ceil(many / across);
    const inLine = (j) => Math.min(across, many - j * across);
    const deep = (i) => Math.ceil((many - i) / across) * PITCH2 - 1;
    times2(Math.min(across, many), (i) => put2(x + i * PITCH2 + 1, y, 1, deep(i), INK2));
    times2(lines, (j) => {
      const top = y + j * PITCH2;
      put2(x, top - (j === 0 ? -1 : 2), across * PITCH2 - 1, j === 0 ? 1 : 4, PAPER2);
      if (j > 0) put2(x, top - 2, inLine(j - 1) * PITCH2 - 1, 1, INK2);
      put2(x, top, inLine(j) * PITCH2 - 1, 1, INK2);
      if (j === lines - 1) put2(x, top + 3, inLine(j) * PITCH2 - 1, 1, INK2);
    });
    times2(Math.min(across, many) - 1, (i) => put2(x + i * PITCH2 + 4, y, 1, deep(i + 1), PAPER2));
    times2(many, (i) => put2(x + i % across * PITCH2 + 2, y + Math.floor(i / across) * PITCH2 + 1, 1, 1, INK2));
  };
  var realLetters = (x, y, across, down, { letters: typed, turned }, isWaiting) => {
    const [left, top] = [(Math.ceil(x / ACROSS2) + 1) * ACROSS2, Math.ceil(y / DOWN) * DOWN];
    const type3 = (i, row2, sign3) => put2(left + i % across * ACROSS2, top + row2 * DOWN, ACROSS2, DOWN, signed(INK2, sign3));
    const gone = turned < 1 ? Math.floor(turned * (down + 1)) : 0;
    times2(turned < 1 ? across * down : typed, (i) => {
      const row2 = Math.floor(i / across) - gone;
      if (row2 >= 0) type3(i, row2, "z");
    });
    if (turned === 1 && typed < across * down && !isWaiting) type3(typed, Math.floor(typed / across), "\u2502");
  };
  var zeds2 = (x, y, w, h, t) => {
    const [across, down] = roomOn(w, h, paint2.isCoarse);
    const most = across * down;
    const page6 = typedAt2(t, most, paint2.isCoarse);
    const { letters: typed, turned } = page6;
    const isWaiting = t < 0 && Math.floor((t - BEFORE_KEY2) / 5) % 2 === 1;
    r2(x, y, w, h, PAPER2);
    if (paint2.isCoarse) return realLetters(x, y, across, down, page6, isWaiting);
    const gone = Math.round((h + 2) * ease3(turned, 0, 1));
    within2(x, y, x + w, y + h, () => {
      if (turned < 1) {
        within2(x, 0, x + w, y + h - gone, () => letters2(x + 2, y + 2 - gone, across, most));
        r2(x, y + h - gone, w, 2, PALE3);
      }
      const top = turned < 1 ? y + h + 2 - gone : y;
      if (typed > 0) letters2(x + 2, top + 2, across, typed);
      if (typed < most && !isWaiting) r2(x + 2 + typed % across * PITCH2, top + 2 + Math.floor(typed / across) * PITCH2, 1, 4, INK2);
    });
  };
  var [NODS4, JERKS2, IS_AWAKE2, BREATHES2, DROPS3, HITS2, SETTLES2] = [6, 12, 13.6, 20, 21.4, 24.2, 26.3];
  var LIES2 = 28;
  var CLOCK_COMES2 = 30;
  var BREATH2 = 34;
  var STILL_ASLEEP2 = LIES2 + BREATH2;
  var [LIFTS2, IS_UP2, DROPS_KEY2, LOOKS4, LOOKED2] = [QUIET2 + 1, QUIET2 + 9, QUIET2 + 14, QUIET2 + 18, QUIET2 + 32];
  var CLEARS2 = QUIET2 + 26;
  var WAKES2 = QUIET2 + 34;
  var WAKES_ON_BOX2 = QUIET2 + 20;
  var LOOKS_AGAIN2 = QUIET2 + 18;
  var downAt3 = (t) => {
    const nod = paint2.isCoarse ? 0.5 : 0.22;
    if (t < NODS4) return 0;
    if (t < JERKS2) return nod * ease3(t, NODS4, JERKS2);
    if (t < IS_AWAKE2) return nod * (1 - ease3(t, JERKS2, IS_AWAKE2));
    if (t < DROPS3) return -0.06 * bump4(t, BREATHES2, DROPS3);
    if (t < HITS2) return ((t - DROPS3) / (HITS2 - DROPS3)) ** 2;
    return 1 + 0.12 * bump4(t, HITS2, SETTLES2);
  };
  var isShutAt3 = (t) => isIn3(t, 9, JERKS2) || t >= DROPS3;
  var stillDown2 = ({ rung = 0, leaving = 0 }) => (1 - ease3(rung, LIFTS2, IS_UP2)) * (1 - ease3(leaving, 0, 1));
  var HEAD2 = 11;
  var COLLAR8 = 10;
  var lies = (x, ground, w) => [x, ground - HEAD2, w, HEAD2];
  var FLOPS2 = 0.7;
  var leftArm2 = (p2, [x], up, down) => stub2(x - at2(4, 5, p2), at2(up, down, Math.max(0, p2)));
  var rightArm2 = (p2, [x, , w], up, down) => stub2(x + w - at2(1, 0, p2), at2(up, down, Math.max(0, p2)), true);
  var reaches2 = (p2, [x, , w], up, down, far, high) => {
    const y = at2(up, down, p2);
    stub2(x + w - 1, y, true);
    if (Math.round(2 * p2) > 0) stub2(x + w - 1 + Math.round(2 * p2), y, true);
    if (p2 < FLOPS2) hand2(x + w + at2(far, 5, p2), at2(high, down, p2));
    else r2(x + w + at2(far, 5, p2), y, 4, 3, HAND2);
  };
  var legsTo2 = ([x, y, , h], ground) => {
    const long = ground - y - h + 1;
    if (long > 1) [2, 6, 16, 20].forEach((q3) => r2(x + q3, y + h - 1, 2, long, CLAY2));
  };
  var ON_LAPTOP2 = {
    up: [12, 27, 24, 17],
    down: lies(17, 44, 27),
    face: [7, 12],
    line: 41,
    clock: -12,
    drops: 30,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p2, box5) => {
      legsTo2(box5, 48);
      leftArm2(p2, box5, 35, 41);
      reaches2(p2, box5, 35, 38, 3, 35);
    }
  };
  var onGiant2 = (isRight) => ({
    up: [isRight ? 14 : 6, 20, 24, 16],
    down: lies(isRight ? 11 : 5, 40, 27),
    face: [7, 12],
    line: 40,
    clock: 58,
    drops: 2,
    behind: (p2, box5) => {
      legsTo2(box5, 40);
      leftArm2(p2, box5, 28, 36);
      rightArm2(p2, box5, 28, 36);
    }
  });
  var ON_BIG2 = {
    up: [12, 23, 24, 20],
    down: lies(14, 42, 28),
    face: [7, 12],
    line: 42,
    clock: 58,
    drops: 3,
    perch: 40,
    behind: (p2, box5) => {
      if (p2 >= FLOPS2) return;
      leftArm2(p2, box5, 32, 39);
      rightArm2(p2, box5, 32, 39);
    },
    over: (p2, [x, , w]) => {
      if (p2 < FLOPS2) return [x - 4, x + w].forEach((q3) => hand2(q3, at2(36, 39, p2)));
      within2(0, 0, 60, 43, () => [0, 2].forEach((q3) => {
        stub2(x - 5 + q3, 40);
        stub2(x + w - 2 + q3, 40, true);
      }));
    }
  };
  var BIG_IN_TERMINAL = {
    up: [12, 23, 24, 20],
    down: [12, 32, 24, 12],
    face: [7, 12, 5],
    line: 42,
    clock: 58,
    drops: 3,
    behind: (p2) => {
      if (p2 >= FLOPS2) return;
      stub2(8, 32);
      stub2(35, 32, true);
    },
    over: (p2) => [8, 36].forEach((x) => hand2(x, p2 < FLOPS2 ? 36 : 40))
  };
  var onBig = () => paint2.isCoarse ? BIG_IN_TERMINAL : ON_BIG2;
  var ON_SMALL2 = {
    up: [10, 28, 24, 18],
    down: lies(17, 47, 27),
    face: [7, 12],
    line: 44,
    clock: 58,
    drops: 11,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p2, box5) => {
      ;
      [2, 17].forEach((q3) => r2(box5[0] + q3 - 4 * Math.max(0, p2), 46, 5, 2, HAND2));
      leftArm2(p2, box5, 36, 44);
      reaches2(p2, box5, 36, 41, 2, 37);
    }
  };
  var LID5 = 32;
  var BESIDE = [2, 41];
  var OVER_LID2 = {
    up: [10, 20, 24, 14],
    down: lies(11, 35, 27),
    face: [5, 12],
    line: 30,
    clock: 54,
    drops: 1,
    floor: LID5,
    lid: LID5,
    behind: (p2) => {
      const gone = 6 * Math.max(0, Math.min(1, (p2 - 0.25) / (FLOPS2 - 0.25)));
      hand2(2 + gone, 41);
      hand2(38 - gone, 41);
    },
    over: (p2, [x, , w]) => {
      if (p2 <= 0.25) {
        dressed3.hold?.(...BESIDE);
        hand2(...BESIDE);
      }
      if (p2 < FLOPS2) return;
      const long = Math.round(6 * Math.min(1, p2));
      [x + 1, x + w - 6].forEach((q3, i) => {
        r2(q3, LID5, 5, long, CLAY2);
        within2(q3, LID5, q3 + 5, LID5 + long, () => dressed3.hang?.(q3, LID5, i === 1));
      });
    }
  };
  var BOX4 = {
    up: [12, 28, 24, 16],
    down: lies(11, 48, 27),
    face: [4, 14],
    line: 48,
    clock: 58,
    drops: 5,
    behind: (p2, box5) => {
      legsTo2(box5, 48);
      leftArm2(p2, box5, 36, 44);
      rightArm2(p2, box5, 36, 44);
    }
  };
  var lying2 = ([x, y, w, h], lean, p2) => {
    const [all3, down] = [h - COLLAR8, Math.max(0, Math.min(1, p2))];
    Object.assign(paint2, { wider: w - 24, sunk: [y + h - Math.max(1, Math.round(all3 + (1 - all3) * down)), down] });
    if (lean > 0) {
      r2(x + lean, y, w - lean, 2, CLAY2);
      r2(x + lean / 2, y + 2, w - lean / 2, 3, CLAY2);
      r2(x, y + 5, w, h - 5, CLAY2);
    } else r2(x, y, w, h, CLAY2);
    paint2.head = [x, y];
    dressed3.body?.(x, y, h);
    paint2.sunk = void 0;
  };
  var stuckKey2 = (x, y, rung, floor) => {
    const u = Math.max(0, rung - DROPS_KEY2);
    if (rung < LIFTS2 + 2 || paint2.isCoarse) return;
    within2(0, 0, 60, floor, () => {
      r2(x, y + 1.6 * u * u, 4, 3, PALE3);
      r2(x + 1, y + 1 + 1.6 * u * u, 2, 1, GRAY2);
    });
  };
  var sleeps2 = ({ up, down, face: [across, gap3, asleep2 = gap3 === 12 ? 7 : across + 1], line: line3, floor = line3, side = 0, lean = 0, lid, perch, drops, behind: behind3, over }, around3, moment, hasKey) => {
    const { t, rung, leaving = 0 } = moment;
    const isWaking3 = rung !== void 0;
    const p2 = downAt3(t) * stillDown2(moment);
    const letGo = Math.min((t - DROPS3) / FALLS2, (p2 - 0.15) / 0.5);
    paint2.isLetGo = letGo > 0;
    const q3 = Math.max(0, downAt3(t - 0.7) * stillDown2({ ...moment, rung: Math.max(0, (rung ?? 0) - 0.7) }));
    const breath = t > LIES2 && !isWaking3 && leaving === 0 ? Math.round((1 - Math.cos((t - LIES2) / BREATH2 * Math.PI * 2)) / 2) : 0;
    const [x, y, w, h] = [0, 1, 2, 3].map((i) => at2(up[i] ?? 0, down[i] ?? 0, p2));
    const top = paint2.isCoarse ? settled(x, y)[1] : y - breath;
    const him6 = (from2, to2) => within2(from2, -HEIGHT2, to2, lid ?? HEIGHT2, () => lying2([x, top, w, h + y - top], p2 > FLOPS2 ? lean : 0, p2));
    him6(Math.max(x + w, around3.edge), 2 * WIDTH2);
    around3.behind();
    behind3(p2, [x, y, w, h]);
    Object.assign(paint2, { lid: p2 >= FLOPS2 ? perch ?? lid : lid, isAside: lid !== void 0 });
    him6(-WIDTH2, around3.edge);
    Object.assign(paint2, { lid: void 0, isAside: false });
    Object.assign(paint2, { head: [x, paint2.isCoarse ? top : y], moved: [0, 0] });
    const isAwake = (rung ?? 0) >= IS_UP2 - 2;
    const look = leaving > 0.6 ? "open" : isAwake ? isIn3(rung ?? 0, LOOKS4 + 5, LOOKS4 + 7) ? "shut" : "open" : isShutAt3(t) ? "shut" : "open";
    const rests = Math.max(down[1] + 1, line3 - Math.max(5, dressed3.beard ?? 0));
    const [from, to] = [up[1] + 4, hasKey && paint2.isCoarse ? Math.min(36, rests) : rests];
    const high = Math.max(paint2.isCoarse ? top + STEP : 0, at2(from, to, q3));
    const slips = paint2.isCoarse && look === "shut" && !isAwake ? 1 : q3;
    const eye = x + Math.floor((w - 24) / 2) + at2(across, asleep2, slips) + Math.round(side * q3) + (hasKey && isIn3(rung ?? 0, LOOKS4, LOOKED2) ? 2 : 0);
    eyes2(eye, high, look, gap3);
    if (hasKey && isWaking3 && leaving === 0) stuckKey2(eye + gap3 - 3, high + 5, rung, floor);
    paint2.wider = 0;
    around3.front();
    over?.(p2, [x, y, w, h]);
    if (letGo > 0) dressed3.falls?.(Math.min(1, letGo), drops, lid === void 0 ? void 0 : [BESIDE[0] + 2, BESIDE[1]]);
  };
  var napping2 = (bed, desk2, glass, screen2, moment, shown) => {
    const behind3 = () => {
      desk2.behind(screen2);
      if (shown !== void 0) clock2(shown, paint2.isCoarse ? void 0 : bed.clock);
    };
    sleeps2(bed, { behind: behind3, front: desk2.keys, edge: glass - 2 }, moment, true);
  };
  var flopped2 = (moment) => sleeps2(BOX4, { behind: () => void 0, front: () => void 0, edge: WIDTH2 }, moment, false);

  // vendor/busy-clawd/hooks/thoughts.ts
  var mix8 = (from, to, p2) => from + (to - from) * p2;
  var wave4 = (t, period) => Math.sin(t / period * Math.PI * 2);
  var arc4 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var markThought = (start, y, moving = false) => {
    const layer = { head: y + half5(paint2.drop), moving };
    for (let i = start; i < paint2.parts.length; i++) {
      const part = paint2.parts[i];
      if (!thoughtPieces.has(part)) thoughtPieces.set(part, layer);
    }
  };
  var risesFrom2 = (x) => {
    const { hat: hat5, held } = dressed3;
    const [left] = paint2.head;
    const over = (from, to) => Math.max(hat5?.over(from - hat5.x, to - hat5.x) ?? 0, held?.(from - left, to - left) ?? 0);
    let at5 = x + 22;
    while (over(at5 - 1, at5 + 3) > 2 || over(at5 + 1, at5 + 6) > 5) at5 -= 1;
    return at5;
  };
  var trail2 = (x, y, size, color, gone = 0) => {
    const from = risesFrom2(x);
    const at5 = (left, top, big) => r2(mix8(left, x + 17, gone), mix8(top, y - 16, gone), big, big, color);
    if (size > 0.3) at5(from + 2, y - 8, 3);
    if (size > 0 && !paint2.isCoarse) at5(from, y - 4, 2);
  };
  var DOTS2 = [1, 2, 3, 2];
  var dotsAt = (t) => pick3(DOTS2, Math.floor(t / 8));
  var dot2 = (x, y, i) => r2(x + 11 + i * 5, y - 16, 3, 3, INK2);
  var loop2 = (x, y, t) => times2(dotsAt(t), (i) => dot2(x, y, i));
  var gathered = (t, plain2) => Math.min(3, dotsAt(plain2 - Math.floor(t)) + Math.floor(t / 3));
  var FLATTER = 2;
  var bubble2 = (x, y, size, dots2, color = PALE3, gone = 0, flat = 0) => {
    const start = paint2.parts.length;
    const top = y - 20;
    if (size > 0.45) {
      const across = Math.round(12 * ease3(size, 0, 1)) * 2;
      const tall = Math.round(10 * ease3(size, 0, 1));
      const less = Math.round(FLATTER * flat);
      const left = x + 6 + Math.round((24 - across) * 0.6);
      r2(left, top + 11 - tall, across, tall - 2 - less, color);
      r2(left + 2, top + 10 - tall, across - 4, tall - less, color);
    }
    trail2(x, y, size, color, gone);
    if (size >= 1) dots2();
    markThought(start, y);
  };
  var [WHOLE2, SMALL3, PUFF] = [["pppppppppp", "pppppppppp", "pppppppppp", ".....pp..."], ["", "..pppppp..", "..pppppp..", ".....pp..."], ["", "", "", ".....pp..."]];
  var DOT3 = 2;
  var [COLUMN, ROW2] = [STEP, 2 * STEP];
  var [WIDE2, BODY, TALL3] = [10 * DOT3, 3 * STEP, 4 * STEP];
  var dotAt = (i) => DOT3 + i * 3 * DOT3;
  var toStep3 = (n) => STEP * Math.round(n / STEP);
  var onScreen = (draw3) => {
    const { drop } = paint2;
    paint2.drop = ROW2 * Math.round(drop / ROW2);
    draw3();
    paint2.drop = drop;
  };
  var spelled2 = (left, top, size, many) => onScreen(() => {
    if (size <= 0) return;
    (size > 0.6 ? WHOLE2 : size > 0.3 ? SMALL3 : PUFF).forEach((row2, j) => {
      const from = row2.indexOf("p");
      if (from >= 0) put2(left + from * DOT3, top + j * STEP, (row2.lastIndexOf("p") + 1 - from) * DOT3, STEP, PALE3);
    });
    if (size >= 1) times2(many, (i) => put2(left + dotAt(i), top + STEP, 2 * DOT3, STEP, INK2));
  });
  var isFree = (left, top, head) => {
    const { hat: hat5 } = dressed3;
    return hat5 === void 0 || hat5.over(left - DOT3 - hat5.x, left + WIDE2 + DOT3 - hat5.x) < head - top - BODY;
  };
  var rowsFor = (head) => {
    const low = ROW2 * Math.max(0, Math.floor((head - TALL3 - STEP) / ROW2));
    return [low, Math.max(0, low - ROW2)];
  };
  var FROM_APP = 8;
  var besideHat = (x, side, y) => {
    if (!paint2.isCoarse) return 0;
    const [left, head] = [toStep3(side) - WIDE2, toStep3(y)];
    const isBeside = rowsFor(head).some((top) => isFree(left, top, head));
    return x + FROM_APP - Math.max(-LEFT2, isBeside ? left : left - COLUMN);
  };
  var hangsAt = (x, y) => {
    const [left, head] = [x + FROM_APP, toStep3(y)];
    const [low, high] = rowsFor(head);
    return [left, isFree(left, low, head) ? low : high];
  };
  var thought2 = (x, y, t, size) => paint2.isCoarse ? spelled2(...hangsAt(x, y), size, dotsAt(t)) : bubble2(x, y, size, () => loop2(x, y, t));
  var staysFor = (i, plain2, into2) => i < dotsAt(plain2) ? 1 : Math.min(1, 2 * into2);
  var BONKS2 = [8, 21, 34];
  var bonks2 = {
    id: "bonk",
    name: "Bonks his forehead on the desk",
    isInApp: true,
    lasts: 48,
    still: 35,
    isAtDesk: true,
    words: /^(Smooshing|Kneading|Crunching|Hashing|Befuddling|Puzzling|Flummoxing|Honking)$/i,
    pose: (t) => {
      const down = BONKS2.reduce((sum, at5) => sum + ease3(t, at5 - 5, at5) - ease3(t, at5 + 3, at5 + 8) - 0.18 * arc4(t, at5, at5 + 2.5), 0);
      return { dip: 7 * down, ey: 1.5 * down, look: down > 0.5 ? "shut" : "open" };
    },
    // Every bonk knocks another dot into place.
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      if (into2 < 0.5) return thought2(x, y, plain2, size);
      const many = BONKS2.filter((at5) => t >= at5).length;
      const hop = BONKS2.reduce((sum, at5) => sum + arc4(t, at5, at5 + 4), 0);
      bubble2(x, y, size, () => times2(Math.max(1, many), (i) => r2(x + 11 + i * 5, y - 16 - (i === many - 1 ? hop * 2 : 0), 3, 3, INK2)));
    }
  };
  var TURNS4 = [[4, 30], [34, 60]];
  var turnedBy2 = (t) => TURNS4.reduce((sum, [from, to]) => sum + ease3(t, from, to), 0);
  var spins2 = {
    id: "spin",
    name: "Spins slowly round",
    isInApp: true,
    lasts: 64,
    still: 14,
    words: /^(Flibbertigibbeting|Spinning|Swirling|Whirring|Whirlpooling|Orbiting|Twisting|Whisking|Topsy-turvying|Churning)$/i,
    pose: (t) => {
      const p2 = turnedBy2(t) % 1;
      const step3 = p2 > 0.03 && p2 < 0.97 ? Math.floor(t / 3) % 2 : -1;
      return { turned: p2 < 0.5 ? p2 * 48 : (p2 - 1) * 48, ex: 0, ey: 0, feet: [step3 === 0 ? 1 : 0, step3 === 1 ? 1 : 0], offKeys: during3(t, 0, 64) };
    },
    // His dots go round with him.
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      if (into2 < 0.5) return thought2(x, y, plain2, size);
      const gone = turnedBy2(t) * 18;
      bubble2(x, y, size, () => within2(x + 8, y - 20, x + 28, y - 10, () => times2(4, (i) => r2(x + 5 + (i * 6 + gone + 6) % 24, y - 16, 3, 3, INK2))));
    }
  };
  var BEAT = 4;
  var [FIRST2, THROWS, SLIPS] = [16, 12, 6];
  var throwAt = (nth) => FIRST2 + nth * BEAT;
  var ALL_BACK = throwAt(THROWS + 2) + SLIPS;
  var handOf = (nth) => nth % 2 === 0 ? 0 : 1;
  var whereIs = (i, t) => {
    const nth = pick3([0, 2, 1], i);
    const [caught, last2] = [throwAt(nth) - BEAT, throwAt(THROWS + nth)];
    if (t < caught - SLIPS || t >= last2 + SLIPS) return { from: "bubble", to: "bubble", p: 0 };
    if (t < caught) return { from: "bubble", to: handOf(nth), p: 1 - (caught - t) / SLIPS };
    if (t >= last2) return { from: handOf(THROWS + nth), to: "bubble", p: (t - last2) / SLIPS };
    const now = nth + 3 * Math.floor((t - caught) / (3 * BEAT));
    const [from, since] = [handOf(now), t - throwAt(now)];
    return since < 0 ? { from, to: from, p: 0 } : { from, to: from === 0 ? 1 : 0, p: since / (2 * BEAT) };
  };
  var [LETS_GO3, WAITS3, GIVES4] = [4.8, 2.4, 0.4];
  var swings = (hand3, t) => {
    const [first, last2] = [throwAt(hand3), throwAt(THROWS + 2 - hand3)];
    if (t < first - BEAT) return WAITS3 * ease3(t, 2, 8);
    if (t >= last2) return LETS_GO3 * (1 - ease3(t, last2 + 1, last2 + 8));
    const p2 = (t - first + 2 * BEAT) % (2 * BEAT);
    if (p2 < BEAT) return mix8(LETS_GO3, WAITS3, ease3(p2, 0, BEAT - 1));
    return p2 < BEAT + 1.5 ? mix8(WAITS3, GIVES4, ease3(p2, BEAT, BEAT + 1.5)) : mix8(GIVES4, LETS_GO3, ease3(p2, BEAT + 1.5, 2 * BEAT));
  };
  var ARCH = { first: 16, beat: 5, rounds: 3, flies: 12.5, lands: 0.6, passes: 0.6, slips: 3 };
  var ROUND5 = 3 * ARCH.beat;
  var throwOf = (nth) => ARCH.first + nth * ARCH.beat;
  var leavesAt = (nth) => throwOf(nth) - ARCH.slips - 1;
  var backAt = (nth) => throwOf(nth) + ARCH.rounds * ROUND5;
  var ALL_THERE3 = backAt(2) + ARCH.slips;
  var FAR = 4;
  var wayOf = (nth, t) => {
    if (t < leavesAt(nth) || t >= backAt(nth) + ARCH.slips) return 0;
    if (t < throwOf(nth)) return Math.min(1, (t - leavesAt(nth)) / ARCH.slips);
    if (t >= backAt(nth)) return 1 - (t - backAt(nth)) / ARCH.slips;
    const u = (t - throwOf(nth)) % ROUND5;
    if (u < ARCH.flies + ARCH.lands) return 1 + (FAR - 1) * Math.min(1, u / ARCH.flies);
    return u < ARCH.flies + ARCH.lands + ARCH.passes ? void 0 : 1;
  };
  var lifts = (hand3, t) => {
    const [since, many, before, after] = hand3 === 0 ? [t - ARCH.first, 3 * ARCH.rounds + 2, 0.6, 1.2] : [t - ARCH.first - ARCH.flies, 3 * ARCH.rounds - 1, 1.2, 0.7];
    const u = since - ARCH.beat * Math.max(0, Math.min(many, Math.round(since / ARCH.beat)));
    return u > -before && u < after ? STEP : 0;
  };
  var looksAlong = (t) => {
    const way = wayOf(0, t) ?? 1;
    return way < 1 ? -2 * way : mix8(-2, 2, (way - 1) / (FAR - 1));
  };
  var juggled = (t, { x, y, size, front, into: into2, plain: plain2, until = Infinity }) => {
    const [side] = paint2.head;
    const head = toStep3(y);
    if (front < 16) {
      const hang = head + 2 * STEP + toStep3(2 * STEP * (1 - during3(t, 0, ALL_THERE3 + 6, 5) * into2));
      within2(side - LEFT2, 0, side, head + front, () => stub2(side - 4, hang - lifts(0, t) * into2));
      within2(side + 24, 0, side + 24 + LEFT2, head + front, () => stub2(side + 23, hang - lifts(1, t) * into2, true));
    }
    const { arms, drop } = paint2;
    const stays = Math.min(into2, size);
    const [near3, low] = hangsAt(x, y);
    const aside = (ease3(t, leavesAt(0) - 3, leavesAt(0) - 1) - ease3(t, ALL_THERE3 + 1, ALL_THERE3 + 3)) * ease3(stays, 0, 0.2);
    const [left, top] = [near3 + DOT3 * Math.round(aside * (Math.max(-LEFT2, near3 - COLUMN) - near3) / DOT3), low - STEP * Math.round(aside * low / STEP)];
    const from = COLUMN * Math.floor(arms[0][0] / COLUMN) - COLUMN;
    const beyond = COLUMN * Math.ceil((arms[1][0] + 5) / COLUMN);
    const isNarrow = beyond + COLUMN > until;
    const [to, starts, ends] = [isNarrow ? beyond - COLUMN : beyond, head + STEP, isNarrow ? head : head + STEP];
    const peak = Math.max(0, Math.min(head - 20, head - (dressed3.hat?.tall ?? 0) - 2 * STEP));
    const topOver = (one, other3) => head - (dressed3.hat?.over(one - dressed3.hat.x, other3 - dressed3.hat.x) ?? 0);
    const isBehind = (column, row2) => row2 < head && row2 + STEP > topOver(column - DOT3, column + 3 * DOT3);
    const ball = (atX, atY) => {
      const [column, row2] = [DOT3 * Math.round(atX / DOT3), STEP * Math.round(atY / STEP)];
      const isUnder = row2 === head && head % ROW2 > 0 && topOver(column, column + DOT3) < head !== topOver(column + DOT3, column + 2 * DOT3) < head;
      if (isBehind(column, row2) || isUnder) return;
      const hat5 = topOver(COLUMN * Math.floor(column / COLUMN), COLUMN * Math.ceil((column + 2 * DOT3) / COLUMN));
      const above = ROW2 * Math.floor(hat5 / ROW2);
      const isIn7 = hat5 < head && row2 < head && row2 + STEP > above;
      if (isIn7 && above === 0) put2(COLUMN * Math.round(column / COLUMN), -half5(drop), 2 * DOT3, STEP, BLUE2);
      else put2(column, (isIn7 ? above - STEP : row2) - half5(drop), 2 * DOT3, STEP, BLUE2);
    };
    const over = (p2) => {
      if (isNarrow && p2 >= 1) return;
      const isUp = p2 < 0.5;
      const base3 = isUp ? starts : ends;
      let row2 = STEP * Math.round((base3 - (1 - Math.abs(2 * p2 - 1) ** 3) * (base3 - peak)) / STEP);
      let column = DOT3 * Math.round(((from + to) / 2 - (to - from) / 2 * Math.cos(p2 * Math.PI)) / DOT3);
      const first = row2 < TALL3 ? left + WIDE2 + DOT3 : from - DOT3;
      const last2 = Math.min(to + DOT3, COLUMN * Math.floor(until / COLUMN) - COLUMN);
      column = Math.max(first, column);
      while (isBehind(column, row2) && (isUp ? column > first : column < last2)) column += isUp ? -DOT3 : DOT3;
      if (row2 >= TALL3 && row2 < TALL3 + STEP && column < left + 8 * DOT3) row2 = TALL3 + STEP;
      ball(column, row2);
    };
    let home = 0;
    times2(3, (nth) => {
      const now = wayOf(nth, t);
      if (now === void 0) return;
      const way = now - (1 - stays) * (FAR + 1);
      if (way <= (now > 1 && stays < 1 ? 1.6 : 0)) return void (home += 1);
      if (way > 1) return over((way - 1) / (FAR - 1));
      ball(mix8(Math.min(from, left + dotAt(t < backAt(nth) ? 2 - nth : nth)), from, way), mix8(top + TALL3 + STEP, arms[0][1], way ** 1.6));
    });
    const many = t < leavesAt(0) ? gathered(t, plain2) : t >= ALL_THERE3 ? Math.max(dotsAt(plain2), 3 - Math.floor((t - ALL_THERE3) / 3)) : home;
    spelled2(left, top, size, stays < 0.1 ? dotsAt(plain2) : many);
  };
  var juggles2 = {
    id: "juggle",
    name: "Juggles his three dots",
    lasts: ALL_BACK + 8,
    still: 36,
    takesBoth: (t) => during3(t, 0, ALL_BACK + 6, 5),
    words: /^(Juggling|Prestidigitating|Razzle-dazzling|Razzmatazzing|Orchestrating|Choreographing|Tomfoolering|Shenaniganing)$/i,
    pose: (t) => {
      if (paint2.isCoarse) return { arms: [lifts(0, t), lifts(1, t)], ex: looksAlong(t), ey: 0, offKeys: during3(t, 0, ALL_BACK + 8, 5) };
      const { from, to, p: p2 } = whereIs(0, t);
      const at5 = (place) => place === "bubble" ? 0 : place === 0 ? -2.4 : 2.4;
      return { arms: [swings(0, t), swings(1, t)], ex: mix8(at5(from), at5(to), ease3(p2, 0, 1)), ey: from === to && from !== "bubble" ? 0 : -1, offKeys: during3(t, 0, ALL_BACK + 8, 5) };
    },
    draw: (t, spot) => {
      if (paint2.isCoarse) return juggled(t, spot);
      const { x, y, size, front, into: into2, plain: plain2 } = spot;
      const [side, top] = paint2.head;
      const busy = during3(t, 0, ALL_BACK + 6, 5) * into2;
      if (front < 16) {
        const hang = top + 8 + 5 * (1 - busy);
        within2(side - LEFT2, 0, side, top + front, () => stub2(side - 4, hang - swings(0, t) * into2));
        within2(side + 24, 0, side + 24 + LEFT2, top + front, () => stub2(side + 23, hang - swings(1, t) * into2, true));
      }
      const { arms } = paint2;
      const flat = (ease3(t, FIRST2 - 1, FIRST2 + 3) - ease3(t, throwAt(THROWS) - 3, throwAt(THROWS) + 1)) * into2;
      bubble2(x, y, size, () => void 0, PALE3, busy, flat);
      const there = ease3(size, 0, 1);
      const home = (i) => [x + 18 + 2.4 * (1 - there) + (i - 1) * 5 * there - 2, y - 11 - 5 * there];
      const tall = 3;
      const over = (hand3, up) => Math.round(arms[hand3][1] + swings(hand3, t) * into2) - up - tall;
      const beside3 = (hand3) => arms[hand3][0] + 2 * hand3;
      const place = (i) => {
        const { from, to, p: p2 } = whereIs(i, t);
        const [homeX, homeY] = home(i);
        if (from === "bubble") {
          if (to === "bubble") return [homeX, homeY];
          const [begins, ends2, falls] = to === 1 ? [0.1, 0.85, 1.6] : [0.5, 0.95, 1.2];
          return [mix8(homeX, beside3(to), ease3(p2, begins, ends2)), mix8(homeY, over(to, WAITS3), p2 ** falls)];
        }
        if (to === "bubble") return [mix8(beside3(from), homeX, ease3(p2, 0.1, 0.7)), mix8(over(from, LETS_GO3), homeY, 1 - (1 - p2) ** 2)];
        if (from === to) return [beside3(from), arms[from][1] - tall];
        const [highest, steep] = from === 0 ? [top - 10, 4] : [top - 4.5, 2];
        const [starts, ends] = [over(from, LETS_GO3), over(to, WAITS3)];
        return [mix8(beside3(from), beside3(to), ease3(p2, 0, 1)), mix8(starts, ends, p2) - (mix8(starts, ends, 0.5) - highest) * (1 - Math.abs(2 * p2 - 1) ** steep)];
      };
      const many = t < ALL_BACK ? gathered(t, plain2) : Math.max(dotsAt(plain2), 3 - Math.floor((t - ALL_BACK) / 3));
      times2(many, (i) => {
        const [a, b] = place(i);
        const [homeX, homeY] = home(i);
        const big = half5(3 * there * staysFor(i, plain2, into2));
        const [left, high] = [mix8(homeX, a, into2 * there), mix8(homeY, b, into2 * there)];
        const low = y - 10 - Math.round(FLATTER * flat);
        put2(half5(left), half5(high), big, big, LINE3);
        within2(x + 6, 0, x + 30, low, () => put2(half5(left), half5(high), big, big, INK2));
      });
    }
  };
  var THREAD2 = [
    [16, -11, 5, true],
    [16, -6, 8],
    [24, -6, 5, true],
    [18, -1, 7],
    [11, 0, 7],
    [4, 1, 7],
    [-2, 2, 6],
    [-3, 2, 6, true],
    [-3, 8, 8],
    [5, 9, 7],
    [12, 10, 7],
    [19, 11, 8],
    [26, 9, 2, true],
    [19, 9, 7],
    [12, 10, 7],
    [5, 11, 7],
    [-3, 12, 8],
    [-3, 13, 2, true],
    [-2, 14, 8],
    [6, 13, 7]
  ];
  var isLeftward2 = (i) => i >= 3 && i <= 6 || i >= 13 && i <= 16;
  var THICK_THREAD2 = [[16, -12, 6, true], [16, -6, 8], [24, -6, 8, true], [0, 0, 26], [-2, 0, 12, true], [-2, 10, 28]];
  var THREAD_BESIDE = [[-8, -12, 12, true], [-8, 0, 34], [24, 0, 12, true], [-2, 10, 28]];
  var longOf2 = (thread) => thread.reduce((sum, [, , long]) => sum + long, 0);
  var tangles2 = {
    id: "tangle",
    name: "Gets tangled in his thought",
    isInApp: true,
    lasts: 74,
    words: /^(Noodling|Bamboozling|Canoodling|Discombobulating|Unravell?ing|Reticulating|Wrangling|Finagling|Fiddle-faddling|Slithering)$/i,
    pose: (t) => ({ lean: 1.4 * during3(t, 26, 50, 3) * wave4(t - 26, 8), ex: isIn3(t, 4, 12) ? 3 : isIn3(t, 12, 20) ? -3 : 2 * during3(t, 24, 52, 3) * wave4(t - 26, 8), ey: isIn3(t, 4, 24) ? 1 : 0, look: isIn3(t, 30, 33) || isIn3(t, 46, 50) ? "shut" : "open" }),
    draw: (t, { x, y, size, front, into: into2, plain: plain2 }) => {
      const out = (ease3(t, 3, 26) - ease3(t, 52, 70)) * into2;
      thought2(x, y, plain2, size);
      if (out === 0) return;
      const [side, top] = paint2.head;
      const [thread, thick] = !paint2.isCoarse ? [THREAD2, 1] : [dressed3.cap === void 0 ? THICK_THREAD2 : THREAD_BESIDE, 2];
      let left = longOf2(thread) * out * size;
      within2(-20, 0, 100, top + front, () => thread.forEach(([a, b, long, isDown], i) => {
        const some = Math.min(long, left);
        left -= long;
        if (some <= 0) return;
        if (isDown === true) r2(side + a, top + b, thick, some, PALE3);
        else r2(side + a + ((paint2.isCoarse ? i === 3 : isLeftward2(i)) ? long - some : 0), top + b, some, thick, PALE3);
      }));
    }
  };
  var PUFFS2 = [[8, 16], [19, 27], [30, 38]];
  var POPS4 = 46;
  var fullAt = (t) => PUFFS2.reduce((sum, [from, to]) => sum + ease3(t, from, to), 0) / 3;
  var CRAM = [
    [-1, 0, 0],
    [0, 0, 0],
    [1, 0, 0],
    [-2, 0, 0.05],
    [2, 0, 0.09],
    [0, -1, 0.19],
    [0, 1, 0.205],
    [-1, -1, 0.22],
    [1, 1, 0.235],
    [1, -1, 0.25],
    [-1, 1, 0.265],
    [-2, 1, 0.38],
    [2, -1, 0.41],
    [-2, -1, 0.45],
    [2, 1, 0.49],
    [3, 0, 0.54],
    [-3, 0, 0.58],
    [3, 1, 0.69],
    [-3, -1, 0.71],
    [3, -1, 0.73],
    [-3, 1, 0.75],
    [-4, 0, 0.83],
    [4, 0, 0.85],
    [4, -1, 0.87],
    [-4, 1, 0.89],
    [4, 1, 0.91],
    [-4, -1, 0.93]
  ];
  var CRAM_BESIDE = CRAM.filter(([column]) => Math.abs(column) < 3).map(([column, row2], i, { length }) => [column, row2, i < 3 ? 0 : 0.05 + 0.88 * (i - 3) / (length - 4)]);
  var crams = () => dressed3.cap === void 0 ? CRAM : CRAM_BESIDE;
  var inCharacter = (x, y) => [4 * Math.round(x / 4), 4 * Math.round(y / 4)];
  var grownAt = (i, full) => i < 3 ? 1 : Math.max(0, Math.min(1, (full - (crams()[i]?.[2] ?? 1)) / 0.06));
  var reaches3 = (y, full, there, quivers = 0) => {
    const more = Math.min(1, 1.8 * full);
    const top = Math.max(0, y - 10 - Math.round(10 * there + 4 * more));
    return [top, Math.min(y - (dressed3.cap === void 0 ? 3 : 2 * STEP), Math.max(y - 10, top + Math.round(10 * there + 8 * more))) - quivers];
  };
  var blows2 = {
    id: "blow",
    name: "Blows it up until it pops",
    isInApp: true,
    lasts: POPS4 + 24,
    still: 28,
    words: /^(Percolating|Fermenting|Leavening|Proofing|Billowing|Bloviating|Pontificating|Incubating|Hullaballooing)$/i,
    pose: (t) => ({ dip: PUFFS2.reduce((sum, [from, to]) => sum - 1.4 * arc4(t, from - 3, from + 1) + 1.6 * arc4(t, from, to), 0) + 2 * arc4(t, POPS4, POPS4 + 6), ex: 1, ey: isIn3(t, 2, POPS4) ? -1 : 0, look: isIn3(t, POPS4, POPS4 + 4) ? "shut" : "open" }),
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      const late2 = t - POPS4;
      const full = fullAt(t) * (late2 < 0 ? into2 * size : 1);
      const there = ease3(size, 0, 1);
      const quivers = late2 < 0 && t > PUFFS2[2][1] ? 0.6 * Math.max(0, wave4(t, 3)) * into2 : 0;
      const wider = dressed3.cap === void 0 ? 9 * full + quivers : 0;
      const across = 2 * Math.round(12 * there + wider);
      const [top, low] = reaches3(y, full, there, Math.round(quivers));
      const left = x + 6 + Math.round(14.4 * (1 - there) - wider);
      const blown = fullAt(t);
      const some = Math.min(1, blown * 6) * into2;
      const [highest, lowest] = reaches3(y, blown, 1);
      const [middle, center] = [x + 16 + some / 2, mix8(y - 16, (highest + lowest - 3) / 2, some)];
      const at5 = (column, row2) => [middle + column * mix8(5, 4.5, Math.min(1, blown * 1.5) * into2), center + row2 * 4.5];
      if (late2 >= 0) {
        const [side, head] = paint2.head;
        const big = half5(3 * (1 - ease3(late2, 5, 12)) * into2 * size);
        crams().forEach(([column, row2], i) => {
          const [a, b] = at5(column, row2);
          const [over, down] = [half5(a + column * 1.1 * ease3(late2, -2, 8)), half5(Math.max(0, b + row2 * 0.6 * late2 - (0.9 + i * 5 % 7 * 0.12) * late2 + 0.3 * late2 ** 2))];
          const isOnHim = over > side - 3 && over < side + 24;
          const ground = isOnHim ? head - (dressed3.hat?.over(over - side, over - side + 3) ?? 0) : y + 28;
          if (!paint2.isCoarse) return within2(-LEFT2, 0, x + 42, ground, () => put2(over, down, big, big, LINE3));
          const [left2, line3] = inCharacter(over, down);
          if (big > 1 && left2 < x + 36 && line3 + 8 <= ground) put2(left2, line3, 2, paint2.isCoarsest ? 4 : 2, LINE3);
        });
        return thought2(x, y, plain2, size * mix8(1, ease3(late2, 10, 20), into2));
      }
      trail2(x, y, size, PALE3, ease3(full, 0.4, 0.7));
      if (across < 7) return;
      r2(left, top + 1 + Math.round(2 * some), across, low - top - 2 - 2 * Math.round(2 * some), PALE3);
      r2(left + 1, top + 1, across - 2, low - top - 2, PALE3);
      r2(left + 2 + Math.round(some), top, across - 4 - 2 * Math.round(some), low - top, PALE3);
      within2(left, top, left + across, low, () => crams().forEach(([column, row2], i) => {
        const [a, b] = at5(column, row2);
        if (paint2.isCoarse && full >= CRAM[3][2]) {
          const [first, line3] = inCharacter(x + 16, center);
          if (i < 3 || grownAt(i, full) > 0.5) put2(first + column * 4 + (paint2.isCoarsest && row2 !== 0 ? 2 : 0), line3 + row2 * 4, 2, paint2.isCoarsest ? 4 : 2, INK2);
          return;
        }
        const grown = i < 3 ? i < gathered(t, plain2) ? staysFor(i, plain2, into2) : 0 : grownAt(i, full);
        const big = half5(3 * grown);
        put2(half5(a + (3 - big) / 2), half5(b + (3 - big) / 2), big, big, INK2);
      }));
    }
  };
  var DROPS4 = [[9, 0], [25, 3], [15, 5], [5, 7], [21, 9], [29, 2], [11, 6]];
  var FALLS3 = 11;
  var SOAKS2 = [14, 58];
  var rains2 = {
    id: "rain",
    name: "Gets rained on",
    isInApp: true,
    lasts: 80,
    still: 45,
    words: /^(Marinating|Drizzling|Precipitating|Misting|Infusing|Stewing|Simmering|Brewing|Thundering|Nebulizing)$/i,
    pose: (t) => ({ ex: isIn3(t, 8, 20) ? 1 : 0, ey: isIn3(t, 8, 20) ? -2 : isIn3(t, 20, 60) ? 1 : 0, look: isIn3(t, 22, 60) ? "shut" : "open", dip: 1.5 * during3(t, 20, 62, 4), lean: 1.6 * during3(t, 63, 74, 3) * wave4(t - 63, 4) }),
    draw: (t, { x, y, size, into: into2, plain: plain2 }) => {
      const dark2 = during3(t, 2, 76, 12) * into2;
      if (dark2 === 0) return thought2(x, y, plain2, size);
      const cloud2 = (color) => {
        const hump = Math.min(y - 20, Math.round(3 * dark2));
        if (size >= 1 && hump > 0) r2(x + 12, y - 20 - hump, 9, hump, color);
        bubble2(x, y, size, () => loop2(x, y, plain2), color);
      };
      cloud2(PALE3);
      within2(x - LEFT2, y - Math.round(24 * dark2), x + 36, y, () => cloud2(GRAY2));
      const now = t + FALLS3 * (1 - into2);
      const [side, top] = paint2.head;
      DROPS4.forEach(([dx, after]) => {
        const u = (now - SOAKS2[0] - after) % FALLS3;
        const began = now - u;
        if (now < SOAKS2[0] + after || began > Math.min(t, SOAKS2[1])) return;
        const isBlown = dressed3.cap !== void 0;
        const at5 = x + dx + (isBlown ? 18 * (u / FALLS3) : 0);
        const isOnHim = !isBlown && at5 > side - 2 && at5 < side + 25;
        const ground = isOnHim ? top - (dressed3.hat?.over(at5 - side, at5 - side + 1) ?? 0) : top + 16;
        const fallen2 = y - 10 + 34 * (u / FALLS3) ** 1.6;
        if (paint2.isCoarse && fallen2 < y - 4) return;
        if (fallen2 + 3 <= ground) r2(at5, fallen2, 1, 3, BLUE2);
        else if (isOnHim && fallen2 < ground + 3) [-1, 1].forEach((way) => r2(at5 + way, ground - 1, 1, 1, BLUE2));
      });
    }
  };
  var withThought = (one) => ({
    ...one,
    draw(t, spot) {
      const start = paint2.parts.length;
      one.draw(t, spot);
      markThought(start, spot.y, one !== blows2 || t >= POPS4);
    }
  });
  var SILLIES2 = [bonks2, spins2, juggles2, tangles2, blows2, rains2].map(withThought);
  var SILLY2 = { id: "silly", title: "Lost in thought", when: "Now and then, in a long think", mayBeNone: true, without: "He only thinks.", turns: SILLIES2 };

  // vendor/busy-clawd/hooks/tiny.ts
  var SEATS2 = 2;
  var EDGE2 = 32;
  var SEAT2 = [18, 26];
  var TINY_HEIGHT2 = 9;
  var TINY_SHRUGS2 = 6;
  var TINY_HOPS2 = 7;
  var tinyAt2 = ({ id, age, seat, drop = 0, leaving, cut, isBlinking }, color) => {
    if (seat === void 0 || drop >= TINY_HEIGHT2) return;
    const t = age + id * 7;
    const isBusy = leaving === void 0;
    const isCut3 = cut !== void 0 && leaving !== void 0;
    const hop = leaving === void 0 || isCut3 || leaving >= TINY_HOPS2 ? 0 : 3 * Math.sin(leaving / TINY_HOPS2 * Math.PI);
    const x = SEAT2[seat] ?? SEAT2[0];
    const top = EDGE2 - 5 - Math.round(hop * 2) / 2 + Math.round(drop * 2) / 2 + (isBusy && t % 31 < 22 && Math.floor(t / 2) % 2 === 1 ? 0.5 : 0);
    within2(x - 1, 0, x + 7, EDGE2, () => {
      put2(x + 2, top - 2, 2, 1, color);
      put2(x + 1, top - 1, 4, 1, color);
      put2(x, top, 6, 5, CLAY2);
      const arm = top + (isCut3 ? 1 : 2.5);
      put2(x - 0.5, arm, 0.5, 1, CLAY2);
      put2(x + 6, arm, 0.5, 1, CLAY2);
      [1, 4].forEach((q3) => isBlinking === true || !isBusy ? put2(x + q3 - 0.5, top + 2, 1.5, 0.5, INK2) : put2(x + q3, top + 1.5, 1, 1.5, INK2));
    });
    if (drop > 0) return;
    const swings2 = isBusy ? Math.floor(t / 9) % 3 : 0;
    times2(2, (i) => put2(x + 1 + i * 3, Math.min(top + 5, EDGE2), 1, 1.5 - (swings2 === i + 1 ? 0.5 : 0), CLAY2));
  };

  // vendor/busy-clawd/hooks/swarm.ts
  var TAU = Math.PI * 2;
  var mix9 = (from, to, p2) => from + (to - from) * p2;
  var clamp = (n) => Math.max(0, Math.min(1, n));
  var dice = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  var EXACT = 10;
  var manyFor = (done, most) => done <= EXACT ? done : EXACT + (most - EXACT) * (1 - Math.exp(-(done - EXACT) / 60));
  var OPENS = 6;
  var ROLLS = 3;
  var [RUSHES, GREENS, ENDS] = [21, 33, 60];
  var LONG_AGO = -1e3;
  var FRAME2 = 1 / 3;
  var FRESH = { t: 0, shown: 0, was: 0, since: LONG_AGO, many: 0, born: [], taken: [], open: 0 };
  var settled2 = (swarm, done) => ({
    ...swarm,
    shown: done,
    was: done,
    since: swarm.t + LONG_AGO,
    many: done,
    born: Array.from({ length: Math.min(EXACT, done) }, (_, i) => swarm.born[i] ?? swarm.t + LONG_AGO),
    taken: Array.from({ length: Math.min(EXACT, Math.max(0, done - EXACT)) }, (_, i) => swarm.taken[i] ?? swarm.t + LONG_AGO),
    open: OPENS
  });
  var counts = (swarm, done) => {
    const { t, shown, since, born, taken } = swarm;
    if (done === shown || t - since < ROLLS) return swarm;
    const isMore = (had, all3) => had < Math.min(EXACT, all3);
    return {
      ...swarm,
      shown: done,
      was: shown,
      since: t,
      born: [...born, ...isMore(born.length, done) ? Array.from({ length: Math.min(EXACT, done) - born.length }, (_, i) => t + i * 1.2) : []],
      taken: [...taken, ...isMore(taken.length, done - EXACT) ? Array.from({ length: Math.min(EXACT, done - EXACT) - taken.length }, (_, i) => t + i * 1.5) : []]
    };
  };
  var swarmOn = (was, news, isSeen, isStill) => {
    if (news === void 0) return void 0;
    const isNew = was?.run !== news.run;
    if (isNew && news.over !== void 0) return void 0;
    const swarm = was === void 0 || isNew ? { ...FRESH, run: news.run, way: news.way } : was;
    if (!isSeen) return news.over !== void 0 ? void 0 : settled2(swarm, news.done);
    if (isStill) {
      const over2 = news.over === void 0 ? void 0 : Math.max(GREENS, swarm.over ?? 0) + 1;
      const { over: _, ...there } = settled2(swarm, news.done);
      return over2 === void 0 ? there : news.over === "stopped" || over2 > ENDS ? void 0 : { ...there, over: over2 };
    }
    const now = counts({ ...swarm, t: swarm.t + FRAME2, many: swarm.many + (news.done - swarm.many) * 0.12 }, news.done);
    const { over = 0, open, ...rest } = now;
    const ended = news.over === "done" ? over + 1 : Math.max(0, over - 1);
    const isLeaving = news.over === "stopped" || ended > ENDS;
    const isOpen = isLeaving ? open - 1 : Math.min(OPENS, open + 1);
    return isOpen < 0 ? void 0 : { ...rest, open: isOpen, ...ended > 0 && { over: ended } };
  };
  var isEnding = (swarm, news) => swarm !== void 0 && news?.run === swarm.run && news.over === "done" && (swarm.over ?? 0) < ENDS;
  var BIG = 1.5;
  var HIGH = 7 * BIG;
  var wideOf = (n) => (String(n).length * 5 - 1) * sizeFor(n);
  var sizeFor = (n) => n >= 1e4 ? 1 : BIG;
  var digits = (cx, y, now, was, rolled, color) => {
    const size = sizeFor(now);
    const is = String(now);
    const old = String(was).padStart(is.length, " ");
    const from = half5(cx - wideOf(now) / 2);
    const glyph = (letter4, x, dy, edge4, ink4) => drawnBy2(() => timeAt2(0, 0, letter4, ink4)).forEach(([a, b, w, h]) => put2(x + (a - Math.floor((TIME_WIDE2 - 4) / 2)) * size - edge4, y + b * size + dy - edge4, w * size + 2 * edge4, h * size + 2 * edge4, ink4));
    within2(from - 1, y - 0.5, from + wideOf(now) + 1, y + HIGH + 0.5, () => [...is].forEach((letter4, i) => {
      const x = from + i * 5 * size;
      const before = old[i] ?? " ";
      const isSame = before === letter4 || rolled >= 1;
      const dy = isSame ? 0 : half5((1 - ease3(rolled, 0, 1)) * (HIGH + 2));
      for (const [edge4, ink4] of [[0.5, INK2], [0, color]]) {
        glyph(letter4, x, dy, edge4, ink4);
        if (!isSame && before !== " ") glyph(before, x, dy - HIGH - 2, edge4, ink4);
      }
    }));
  };
  var COARSE2 = [
    ["###", "#.#", "#.#", "#.#", "###"],
    [".#.", "##.", ".#.", ".#.", "###"],
    ["###", "..#", "###", "#..", "###"],
    ["###", "..#", ".##", "..#", "###"],
    ["#.#", "#.#", "###", "..#", "..#"],
    ["###", "#..", "###", "..#", "###"],
    ["###", "#..", "###", "#.#", "###"],
    ["###", "..#", "..#", ".#.", ".#."],
    ["###", "#.#", "###", "#.#", "###"],
    ["###", "#.#", "###", "..#", "###"]
  ];
  var coarseNumber = (x, y, w, h, n, color) => {
    const [across, down] = [2, 4];
    const letters3 = [...String(n)];
    const left = x + 2 * Math.round((w - (letters3.length * 4 - 1) * across) / 4);
    const top = 4 * Math.round((y + (h - 5 * down) / 2) / 4);
    letters3.forEach((letter4, i) => COARSE2[Number(letter4)]?.forEach((row2, j) => [...row2].forEach((dot3, k) => dot3 === "#" && r2(left + (i * 4 + k) * across, top + j * down, across, down, color))));
  };
  var SHADES = ["#1f3d31", "#2f6b52", "#4fae84", "#9df0c8"];
  var amongBy = ({ taken, t }, i) => {
    const from = taken[i];
    return i >= EXACT ? 1 : from === void 0 ? 0 : ease3(t, from, from + 16);
  };
  var sizeOf = ({ many }, i) => i < EXACT ? 1 : clamp(many - i);
  var seenAt = (swarm, i, { x, y, z, size = 1 }) => {
    const from = swarm.born[i];
    if (i >= EXACT) return { x, y, z, size };
    if (from === void 0 || swarm.t < from) return { x, y, z, size: 0 };
    const [far, among] = [1 + 1.1 * (1 - ease3(swarm.t, from, from + 9)), amongBy(swarm, i)];
    return { x: x * far, y: y * far, z: mix9(1, z, among), size: mix9(1, size, among) };
  };
  var LONG3 = 5.6;
  var placeOf = (i) => i < EXACT ? i / EXACT * LONG3 : i * 0.618034 % 1 * LONG3;
  var wrapped = (s) => ((s + Math.PI) % TAU + TAU) % TAU - Math.PI;
  var [FLOWS, TURNS5] = [0.13, 0.021];
  var TURNS_OFF = 13.6;
  var roundIt = ({ swarm, wide }, i, s, x, y) => {
    const isFront = Math.cos(s) > 0;
    const togo = wrapped(isFront ? s : s - Math.PI);
    const side = Math.sin((swarm.t - togo / FLOWS) * TURNS5) >= 0 ? 1 : -1;
    const clears = ease3(TURNS_OFF - Math.abs(x), 0, TURNS_OFF - Math.min(wide + 1.2, 12)) * (isFront ? 1 : 1 - amongBy(swarm, i));
    const high = HIGH / 2 + 1.2 + (i < EXACT ? 0.6 : 3.4) * dice(i + 9);
    const own = side * y;
    return [mix9(y, side * 0.5 * (own + high + Math.sqrt((own - high) ** 2 + 1.5)), clears), clears];
  };
  var ribbon2 = (flight, i) => {
    const { t } = flight.swarm;
    const s = t * FLOWS - placeOf(i);
    const broad = i < EXACT ? 1.2 : 5;
    const [side, up] = [(dice(i) - 0.5) * broad, (dice(i + 50) - 0.5) * broad];
    const slow = t * TURNS5;
    const x = 13.8 * Math.sin(s);
    const [y, clears] = roundIt(flight, i, s, x, 10 * Math.sin(2 * s + slow) * (0.75 + 0.25 * Math.sin(slow * 1.7)));
    return [
      seenAt(flight.swarm, i, {
        x: x + side * Math.cos(t * 0.17 + i),
        y: y + up * Math.sin(t * 0.19 + i * 2) * (1 - clears),
        z: Math.cos(s + 0.6 * Math.sin(slow)),
        size: sizeOf(flight, i)
      })
    ];
  };
  var [RING3, TWIST] = [0.4, 7.5];
  var vortexAt = (flight, i, ago) => {
    const { swarm } = flight;
    const t = swarm.t - ago;
    const isEarly = i < EXACT;
    const pulled = isEarly ? Math.max(0, t - (swarm.taken[i] ?? Infinity)) : t;
    const gone = isEarly ? pulled - 8 * (1 - Math.exp(-pulled / 8)) : t;
    const f = ((gone * (0.012 + 6e-3 * dice(i)) + (isEarly ? RING3 : dice(i + 20))) % 1 + 1) % 1;
    const turn = (isEarly ? i * 2.39996 + 0.1 * (t - gone) - TWIST * RING3 ** 1.5 : dice(i + 40) * TAU) + TWIST * f ** 1.5 + 0.03 * gone;
    const far = mix9(21, 3, f ** 0.85) + (isEarly ? 1.1 * Math.sin(t * 0.07 + i * 2) * Math.exp(-gone / 10) : 0);
    return seenAt(swarm, i, { x: Math.cos(turn) * far, y: Math.sin(turn) * far * 0.74, z: Math.sin(turn) * 0.8 - 1.3 * clamp(f * 2 - 0.9), size: sizeOf(flight, i) * clamp(f * 8) * clamp((1 - f) * 7) });
  };
  var vortex = (flight, i) => (amongBy(flight.swarm, i) < 0.6 ? [0] : i < 60 ? [0, 0.8, 1.6] : [0, 0.9]).map((ago) => vortexAt(flight, i, ago));
  var SWARM = {
    id: "swarm",
    title: "A swarm of agents",
    when: "While a workflow has more than five of them",
    turns: [
      { id: "ribbon", name: "A ribbon round the number", isInApp: true, most: 230, fly: ribbon2 },
      { id: "vortex", name: "A vortex round the number", isInApp: true, most: 170, fly: vortex }
    ]
  };
  var wayAt = (way) => pick3(SWARM.turns, way);
  var halfWide = ({ shown, was, since, t }) => mix9(wideOf(was), wideOf(shown), ease3(t, since, since + 8)) / 2;
  var RESERVED2 = 170;
  var swarming = (x, y, w, h, swarm) => {
    const { t, shown, was, since, over = 0 } = swarm;
    const { most, fly } = wayAt(swarm.way);
    const [cx, cy] = [x + w / 2, y + h / 2];
    const rush = ease3(over, 0, RUSHES);
    const flight = { swarm, many: manyFor(swarm.many, most), wide: halfWide(swarm) };
    const [wide, high] = [wideOf(shown) / 2 + 0.5, HIGH / 2 + 0.5];
    const dot3 = ({ x: a, y: b, z, size = 1 }, dim) => {
      const big = size * (z > 0.35 ? 1 : 0.5);
      if (size <= 0.2) return;
      const [left, top] = [cx + a * w * (1 - rush) / 32, cy + b * h * (1 - rush) / 26];
      const long = Math.max(0.5, half5(big));
      put2(half5(left - big / 2), half5(top - big / 2), long, long, SHADES[Math.round(clamp((z + 1) / 2 - dim) * 3)] ?? SHADES[0]);
    };
    const isOver = ({ x: a, y: b }) => Math.abs(a) < wide && Math.abs(b) < high;
    const every = rush > 0.97 ? [] : Array.from({ length: Math.ceil(Math.max(EXACT, flight.many)) }, (_, i) => fly(flight, i));
    let spare = MOST_PARTS - RESERVED2 - paint2.parts.length - every.length;
    const all3 = every.map((its) => (spare -= its.length - 1) >= 0 ? its : its.slice(0, 1));
    const draw3 = (isFront) => all3.forEach((its, i) => [...its].reverse().forEach((one, j) => {
      if (one.z > 0 === isFront && !(isFront && isOver(one) && i % 4 !== 0 && amongBy(swarm, i) >= 0.5)) dot3(one, (its.length - 1 - j) * 0.22);
    }));
    r2(x, y, w, h, INK2);
    const green = ease3(over, RUSHES - 3, GREENS);
    if (green > 0) r2(x, y, w, Math.round(h * green), GREEN2);
    draw3(false);
    digits(cx, cy - HIGH / 2 - 0.25, shown, was, (t - since) / ROLLS, PAPER2);
    draw3(true);
  };
  var swarmScreen = (x, y, w, h, swarm, bars) => {
    const { open, shown, over = 0 } = swarm;
    if (open < OPENS) bars();
    within2(x, y, x + w, y + Math.round(h * open / OPENS), () => {
      if (!paint2.isCoarse) return swarming(x, y, w, h, swarm);
      r2(x, y, w, h, over > RUSHES ? GREEN2 : INK2);
      coarseNumber(x, y, w, h, shown, PAPER2);
    });
  };

  // vendor/busy-clawd/hooks/trials.ts
  var TRIALS = [
    { id: "pile", name: "A pile grows as the conversation fills up", isExtra: true, isInApp: true },
    { id: "page", name: "Your page comes up if you write while he works", isExtra: true },
    { id: "mishap", name: "A red line if a command fails", isExtra: true },
    { id: "lock", name: "A padlock if you are signed out", isExtra: true },
    { id: "plan", name: "A blueprint while Claude plans", isExtra: true }
  ];
  var TRIAL = { id: "trial", title: "Experimental", when: "Being tried out, and off unless ticked", isEach: true, mayBeNone: true, without: "He is just as he always was.", turns: TRIALS };
  var isTrying = (id, chosen, isInTerminal = false) => TRIAL.turns.some((turn) => turn.id === id && fits(isInTerminal)(turn) && isTicked2(TRIAL, turn, chosen));
  var isIn5 = (t, from, to) => t >= from && t < to;
  var arc5 = (t, from, to) => isIn5(t, from, to) ? Math.sin((t - from) / (to - from) * Math.PI) : 0;
  var [SIDE, WIDE3] = [-11, 11];
  var PAGE = 2;
  var PAGES = 12;
  var ASKEW = [0, 0.5, -0.5, 0.5, 1, 0, -0.5, 0, 0.5, -0.5, 1, 0];
  var stack = (high, give) => {
    if (high < 0.5) return;
    const top = 48 - half5(high);
    times2(Math.ceil((48 - top) / PAGE), (i) => {
      const y = Math.max(top, 46 - i * PAGE);
      const [x, w] = [SIDE + (ASKEW[i % ASKEW.length] ?? 0) - give, WIDE3 + give * 2];
      const from = Math.max(-12, x - 0.5);
      put2(from, y - 0.5, x + w + 0.5 - from, 48 - i * PAGE - y + 0.5, LINE3);
      if (i % 5 === 3) put2(x + w, y, 1.5, 1, i % 2 === 0 ? CLAY2 : GOLD2);
      put2(x, y, w, 48 - i * PAGE - y - 0.5, PAPER2);
    });
    put2(SIDE, 48, WIDE3, 4, PAPER2);
  };
  var fallen = (high, p2) => {
    const y = half5(-3 + (49.5 - high) * p2 ** 2);
    put2(SIDE - 0.5, y - 0.5, WIDE3 + 1, 2.5, LINE3);
    put2(SIDE, y, WIDE3, 1.5, PAPER2);
  };
  var [SLIPS2, LIES_DOWN] = [15, 12];
  var isFull = (high) => high >= PAGES * PAGE;
  var sheet = (x, y, h) => {
    const [top, high] = [half5(y), half5(h)];
    if (high <= 0) return;
    if (paint2.isCoarse) {
      const from = Math.round((top - 2) / 8) * 8;
      r2(x - 1, high < 8 ? top : from, 12, high < 8 ? high : 24, PALE3);
      if (high > 7) r2(x + 1, from + 4, 8, paint2.isCoarsest ? 4 : 2, CLAY2);
      return;
    }
    put2(x - 0.5, top - 0.5, WIDE3 + 1, high + 1, LINE3);
    put2(x, top, WIDE3, high, PAPER2);
    if (high > 5) put2(x + 2, top + 2, 5, 2, CLAY2);
    [7, 7, 4].forEach((long, i) => high > 7 + i * 2 && put2(x + 2, top + 5.5 + i * 2.5, long, 1, LINE3));
  };
  var slip = ({ t, onto = 0 }) => {
    const stays = onto > 0 && !isFull(onto);
    const lies2 = stays ? ease3(t, LIES_DOWN, SLIPS2) : 0;
    const high = 14 + (PAGE - 14) * lies2;
    const { drop } = paint2;
    paint2.drop += (16 + onto) * (1 - ease3(t, 0, 4)) - 1.5 * arc5(t, 2.5, 5) + (stays ? 0 : (16 + onto) * Math.max(0, (t - LIES_DOWN) / (SLIPS2 - LIES_DOWN)) ** 2);
    sheet(SIDE, 48 - onto - high, high + (lies2 > 0 ? 0 : 6));
    paint2.drop = drop;
  };
  var nods = (t) => {
    const isDown = isIn5(t, 7.5, 9.3);
    return isIn5(t, 1.5, 13) ? { ex: -3, ey: isIn5(t, 4, 11) ? 1 : 0, look: isDown ? "shut" : "open", dip: isDown ? 1 : 0, arms: 0 } : void 0;
  };
  var beside2 = ({ pile, page: page6 }) => {
    const { drop } = paint2;
    paint2.drop = 0;
    if (page6 !== void 0) slip(page6);
    if (pile !== void 0 && !paint2.isCoarse) {
      paint2.drop = pile.drop;
      if (pile.falls !== void 0) fallen(pile.high, pile.falls);
      stack(pile.high, pile.give);
    }
    paint2.drop = drop;
  };
  var WINCES = 13;
  var redLine = (x, top, w, by) => within2(x, top - 1, x + Math.round(w * by), top + 3, () => {
    r2(x, top - 1, w, 4, RED2);
    if (!paint2.isCoarse) [[2, 5], [8, 9], [18, 4]].forEach(([q3 = 0, long = 0]) => r2(x + q3, top, long, 2, "#f3c4bf"));
  });
  var winces = (t) => isIn5(t, 1, 4.5) ? { ex: 1, ey: 0, look: "shut", dip: isIn5(t, 1, 3.5) ? 2 : 1, arms: 1 } : isIn5(t, 4.5, WINCES) ? { ex: 2, ey: 0, look: "open", dip: 0, arms: 0 } : void 0;
  var [TRIES, SHRUGS3] = [[12, 18], [23, 32]];
  var [OPENS2, STAYS_OPEN] = [1e3, 9];
  var STILL_LOCK = 50;
  var isLockMoving = (t) => t < SHRUGS3[1] + 1 || t >= OPENS2 && t < OPENS2 + STAYS_OPEN;
  var lock = (left, top, up, isOpen) => {
    put2(left + 3, top - 7 - up, 10, 2, PALE3);
    put2(left + 2, top - 6 - up, 3, 7 + up, PALE3);
    put2(left + 11, top - 6 - up, 3, isOpen ? 4 : 7, PALE3);
    put2(left, top, 16, 12, isOpen ? MINT2 : GOLD2);
    put2(left + 7, top + 3, 2, 6, INK2);
  };
  var coarseLock = (left, top, isOpen) => {
    r2(left + 2, top - 8, 12, 4, PALE3);
    r2(left + 2, top - 4, 4, 4, PALE3);
    if (!isOpen) r2(left + 10, top - 4, 4, 4, PALE3);
    r2(left, top, 16, 12, isOpen ? MINT2 : GOLD2);
    r2(left + 6, top + 4, 4, 4, INK2);
  };
  var padlock = (x, y, w, h, t) => {
    const isOpen = t >= OPENS2;
    r2(x, y, w, h, INK2);
    if (paint2.isCoarse) return coarseLock(Math.round((x + w / 2 - 8) / 4) * 4, Math.round((y + h / 2 - 2) / 4) * 4, isOpen);
    const rattles = isIn5(t, ...TRIES) ? [0, 1, 0, -1][Math.floor(t * 1.5) % 4] ?? 0 : 0;
    const u = Math.min(1, (t - OPENS2) / 3);
    lock(x + Math.round(w / 2) - 8 + rattles, y + Math.round(h / 2) - 2, isOpen ? Math.round(3 * (1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2)) : 0, isOpen);
  };
  var isTryingKey = (t) => isIn5(t, TRIES[0] - 1, TRIES[0] + 2);
  var atLock = (t) => {
    const shrug = ease3(t, SHRUGS3[0], SHRUGS3[0] + 2) - ease3(t, SHRUGS3[1] - 2, SHRUGS3[1]);
    return { ex: t >= OPENS2 + 2 || isIn5(t, ...SHRUGS3) ? 0 : 2, ey: 0, look: t >= OPENS2 + 2 ? "happy" : "open", dip: isTryingKey(t) ? 1 : 0, arms: Math.round(4 * shrug) };
  };
  var [BLUEPRINT, GRID, WHITE2] = ["#2a5b93", "#3a6ca5", "#e4edf6"];
  var HOUSE = [[2, 16, 20, 16], [3, 16, 3, 8], [19, 16, 19, 8], [0, 9, 11, 0], [22, 9, 11, 0], [9, 16, 9, 11], [9, 11, 13, 11], [13, 11, 13, 16]];
  var [EVERY, SHEET2, TURNS6] = [24, 400, 5];
  var STILL_PLAN = 300;
  var stroke = (x, y, [a, b, c, d], long) => {
    const all3 = Math.max(Math.abs(c - a), Math.abs(d - b));
    const n = Math.floor(Math.min(all3, long));
    if (n <= 0) return;
    if (b === d) return r2(x + Math.min(a, a + Math.sign(c - a) * n), y + b, n, 1, WHITE2);
    if (a === c) return r2(x + a, y + Math.min(b, b + Math.sign(d - b) * n), 1, n, WHITE2);
    times2(n, (j) => r2(x + a + (c - a) * j / all3, y + b + (d - b) * (j + 0.5) / all3, 1.5, 1.5, WHITE2));
  };
  var COARSE_HOUSE = ["....ww....", "..wwwwww..", "wwwwwwwwww", ".www..www.", ".www..www."];
  var blueprint = (x, y, w, h, t) => {
    const u = t % SHEET2;
    const edge4 = u < SHEET2 - TURNS6 ? 0 : Math.round(h * (u - SHEET2 + TURNS6 + 1) / (TURNS6 + 1));
    r2(x, y, w, h, BLUEPRINT);
    if (!paint2.isCoarse) {
      times2(Math.ceil(w / 6) - 1, (i) => r2(x + i * 6 + 4, y, 1, h, GRID));
      times2(Math.ceil(h / 6) - 1, (i) => r2(x, y + i * 6 + 5, w, 1, GRID));
    }
    if (paint2.isCoarse) {
      const built = Math.min(COARSE_HOUSE.length, Math.floor((u + EVERY) / (1.6 * EVERY)));
      const top = 4 * Math.round((y + (h - 20) / 2) / 4);
      return within2(x, y + edge4, x + w, y + h, () => dotted(4 * Math.round((x + (w - 20) / 2) / 4), top + 4 * (COARSE_HOUSE.length - built), COARSE_HOUSE.slice(COARSE_HOUSE.length - built), { w: WHITE2 }));
    }
    within2(x, y + edge4, x + w, y + h, () => HOUSE.forEach((line3, i) => stroke(x + Math.round((w - 23) / 2), y + Math.round((h - 17) / 2), line3, u - i * EVERY - 4)));
  };

  // vendor/busy-clawd/hooks/note.ts
  var LINES = "#94701c";
  var UNDER = "#fbe3a6";
  var SIZE = 8;
  var HELD2 = 10;
  var [LOOKS_UP3, TAKES, READS3, BACK3, STUCK] = [3, 9, 12, 22, 25];
  var NOTE_LASTS = 27.5;
  var [WAKES_HIM, TAKES_IT] = [LOOKS_UP3, TAKES];
  var FLAP = 5;
  var offBy = ({ t = 0, into: into2, stays }) => ease3(t, TAKES, READS3) * (stays ? 1 - ease3(t, BACK3, STUCK) : 1) * (stays ? into2 : 1);
  var downBy = ({ t = 0, into: into2, stays }) => stays ? 0 : (HEIGHT2 - 24) * (1 - (1 - ease3(t, BACK3, STUCK)) * into2);
  var attendsTo = (note4, eye = 4) => {
    if (note4?.t === void 0 || !note4.isFree || note4.t < LOOKS_UP3) return void 0;
    if (paint2.isCoarse) return looksOver(note4, note4.t, eye);
    const { t, into: into2, stays } = note4;
    const isReading3 = isIn3(t, READS3 - 1, BACK3) && into2 === 1;
    const along4 = (t - READS3) % 5 / 5;
    const slaps = stays && isIn3(t, STUCK - 0.6, NOTE_LASTS - 0.8);
    return { ex: isReading3 ? Math.round(-1 + 3 * Math.max(0, along4)) : 0, ey: isReading3 ? 2 : isIn3(t, TAKES, READS3) ? 1 : 0, look: slaps ? "shut" : "open", squash: slaps ? 1.6 : 0, isSquinting: t < TAKES + 1, hands: offBy(note4) };
  };
  var standsWith = ({ ex, ey, look, squash: squash3, isSquinting, lift: lift3 = 0 }) => {
    him4({ ex, ey, squash: squash3, left: lift3, look: isSquinting ? "none" : look });
    if (isSquinting) eyes2(18, paint2.head[1] + 2, "open", 11);
  };
  var paper = (x, y, high, curls) => {
    if (high <= 0) return;
    put2(x, y, SIZE, high, GOLD2);
    if (high > 3) put2(x + 1.5, y + 2, 5, 1, LINES);
    if (high > 5) put2(x + 1.5, y + 4, 3, 1, LINES);
    if (curls) put2(x, y + high, SIZE, 1, UNDER);
  };
  var stick = (note4, at5) => {
    if (paint2.isCoarse) return holdOn(note4, attendsTo(note4)?.lift ?? 0);
    if (offBy(note4) > 0) return;
    const { body: body3, face: face2 } = dressed3;
    let again = () => void 0;
    const wear2 = (x, y) => {
      const { t, flaps, on } = note4;
      const up = t === void 0 || t >= TAKES + 1 ? 0 : Math.max(0, Math.sin(flaps / FLAP * Math.PI * 2));
      const high = half5(SIZE * Math.min(1, on) - 4 * up);
      const left = x + at5 + Math.round(paint2.wider / 2);
      within2(x, y - HEIGHT2, x + 24 + paint2.wider, y + HEIGHT2, () => paper(left + paint2.turned, y - 1, high, up > 0.3));
    };
    dressed3.body = (x, y, h) => {
      body3?.(x, y, h);
      wear2(x, y);
      again = () => wear2(x, y);
    };
    if (face2 === void 0) return;
    dressed3.face = (left, y, gap3) => {
      face2(left, y, gap3);
      again();
    };
  };
  var holdNote = (note4, at5) => {
    const off = offBy(note4);
    if (off <= 0 || paint2.isCoarse) return;
    const [x, top] = paint2.head;
    const [a, b] = [x + at5, half5(top - 1 + (HELD2 + 1) * off + downBy(note4))];
    paper(a, b, SIZE, false);
    [a - 3, a + SIZE - 1].forEach((q3) => r2(q3, b + 3, 4, 4, HAND2));
  };
  var YELLOW = "#f6d145";
  var WRITING = "#b8902f";
  var [ACROSS3, ROWS3] = [4, 4];
  var WIDE4 = 3 * ACROSS3;
  var GRIPS = 2;
  var muchOf = ({ on, t = 0, into: into2, stays }) => Math.min(1, on) * (stays || t < TAKES ? 1 : (1 - ease3(t, STUCK - 0.5, NOTE_LASTS - 0.5)) * into2);
  var looksOver = (note4, t, eye) => ({
    ex: note4.into > 0.5 && t < STUCK ? 2 - eye : 0,
    ey: 0,
    look: isIn3(t, 16.5, 17.5) ? "shut" : "open",
    squash: 0,
    isSquinting: false,
    hands: 0,
    lift: STEP * ease3(t, TAKES, READS3) * (1 - ease3(t, BACK3, STUCK)) * note4.into
  });
  var flapOf = ({ t, flaps }) => t === void 0 || t >= TAKES + 1 ? 0 : Math.round(Math.sin(flaps / FLAP * Math.PI * 2));
  var stepAt = (y) => STEP * Math.round((y + half5(paint2.drop)) / STEP) - half5(paint2.drop);
  var besideArm = (x) => Math.max(-half5(paint2.origin), ACROSS3 * (Math.ceil(x / ACROSS3) - 1) - WIDE4);
  var inHand = (note4, x, y, end) => {
    const rows2 = Math.round(ROWS3 * muchOf(note4));
    const [left, row2] = [besideArm(x), stepAt(y)];
    if (rows2 > 0) r2(left + WIDE4, row2, end - left - WIDE4, STEP, CLAY2);
    if (rows2 < ROWS3) return r2(left, row2 - (rows2 > 1 ? STEP : 0), WIDE4, rows2 * STEP, YELLOW);
    const [top, flap] = [row2 - 2 * STEP, flapOf(note4)];
    r2(left, top - flap * STEP, ACROSS3, ROWS3 * STEP, YELLOW);
    r2(left + ACROSS3, top, WIDE4 - ACROSS3, ROWS3 * STEP, YELLOW);
    if (flap === 0) r2(left + 2, top + STEP, 6, STEP, WRITING);
    else r2(left + ACROSS3, top + STEP, ACROSS3, STEP, WRITING);
    r2(left + WIDE4 - GRIPS, row2, GRIPS, STEP, CLAY2);
  };
  var flutters = (note4, u, at5, [x, y]) => {
    if (muchOf(note4) < 0.5) return;
    const [from, to] = [besideArm(x), Math.max(-half5(paint2.origin), ACROSS3 * Math.floor(at5 / ACROSS3) - WIDE4)];
    const thick = STEP * (u < 0.12 ? ROWS3 : u < 0.3 ? 2 : 1);
    const low = y + 2 * STEP;
    const top = stepAt(Math.min(HEIGHT2, low + (HEIGHT2 - low) * Math.min(1, u / 0.9) ** 2)) - thick;
    const sways = isIn3(u, 0.3, 0.9) ? 4 * Math.sin((u - 0.3) / 0.6 * Math.PI) : 0;
    const left = Math.max(-half5(paint2.origin), ACROSS3 * Math.round((from + (to - from) * u + sways) / ACROSS3));
    const flap = u < 1 ? 0 : flapOf(note4);
    if (flap === 0) return r2(left, top, WIDE4, thick, YELLOW);
    r2(left + (flap > 0 ? ACROSS3 : 0), top, WIDE4 - ACROSS3, thick, YELLOW);
    r2(left + (flap > 0 ? 0 : WIDE4 - ACROSS3), top - STEP, ACROSS3, thick, YELLOW);
  };
  var holdOn = (note4, lift3) => {
    const { body: body3 } = dressed3;
    const overLid = () => [paint2.head[0] - 4, paint2.head[1] + 2 * STEP];
    if (muchOf(note4) >= 0.5 / ROWS3) {
      dressed3.hold = () => {
        const [x, y] = overLid();
        if (paint2.isLetGo !== true) inHand(note4, x, y - lift3 - paint2.shrug, paint2.head[0]);
      };
    }
    dressed3.falls = (u, at5, from) => flutters(note4, u, at5, from === void 0 ? paint2.arms[0] : overLid());
    dressed3.body = (x, y, h) => {
      body3?.(x, y, h);
      if (paint2.isLetGo === true || paint2.isAside === true) return;
      const { lies: lies2 = 0 } = note4;
      const [arm, high] = paint2.arms[0];
      if (lies2 > 0) flutters(note4, lies2, BESIDE_HIM, [arm, high]);
      else inHand(note4, arm, high, arm);
    };
  };

  // vendor/busy-clawd/hooks/phone.ts
  var [WIDE5, TALL4] = [12, 23];
  var SCREEN4 = "#2d4a63";
  var [LEFT_AT, TOP] = [-9, HEIGHT2 - TALL4];
  var HEAD3 = 28;
  var [IS_UP3, STILLS, HOPS_OUT, SINKS2] = [3.5, 6.5, 7.5, 13];
  var LANDS6 = 14;
  var PHONE_LASTS = 18;
  var mix10 = (a, b, p2) => a + (b - a) * p2;
  var popUp4 = (p2) => p2 <= 0 ? 0 : p2 >= 1 ? 1 : 1 + 2.4 * (p2 - 1) ** 3 + 1.4 * (p2 - 1) ** 2;
  var looksAt = (t) => ({ ex: Math.round(mix10(-3, 1, ease3(t, HOPS_OUT, LANDS6))), ey: Math.max(paint2.isCoarse ? -1 : -3, -Math.round(3 * ease3(t, HOPS_OUT - 1, HOPS_OUT + 2))) });
  var IS_HIGH = 10.5;
  var SINKS_THERE = [8.5, 14.5];
  var hopsUp = (t) => {
    const x = -besideHat(0, 12, HEAD3);
    if (t >= IS_HIGH) return thought2(x, HEAD3, 0, mix10(0.4, 0.9, (t - IS_HIGH) / (LANDS6 - IS_HIGH)));
    const p2 = ease3(t, HOPS_OUT, IS_HIGH);
    const [left, top] = [mix10(LEFT_AT + 3, x + 14, p2), mix10(TOP + 7, HEAD3 - 4 * STEP, p2)];
    const by = top > TOP - STEP ? DOWN : STEP;
    r2(2 * Math.round(left / 2), by * Math.round(top / by), 2 * ACROSS2, DOWN, PALE3);
  };
  var phone = (t, gone) => {
    const { drop } = paint2;
    const isBuzzing = t >= IS_UP3 && t < STILLS;
    const down = Math.max(TALL4 * (1 - popUp4(t / IS_UP3)) + TALL4 * (paint2.isCoarse ? ease3(t, ...SINKS_THERE) : ease3(t, SINKS2, PHONE_LASTS)), 0) + HEIGHT2 * gone;
    if (paint2.isCoarse) {
      paint2.drop += DOWN * Math.round(down / DOWN);
      r2(LEFT_AT + 1, 24, 12, 24, GRAY2);
      r2(LEFT_AT + 3, 28, 8, 16, SCREEN4);
    } else {
      const x = LEFT_AT + (isBuzzing ? Math.floor(t * 1.5) % 2 === 0 ? -0.5 : 0.5 : 0);
      paint2.drop += down;
      put2(x + 1, TOP, WIDE5 - 2, TALL4, GRAY2);
      put2(x, TOP + 1, WIDE5, TALL4 - 2, GRAY2);
      put2(x + 1.5, TOP + 2, WIDE5 - 3, TALL4 - 4, SCREEN4);
      [TOP + 3, TOP + TALL4 - 4].forEach((y) => put2(x + 4.5, y, 3, 1, GRAY2));
      if (isBuzzing) [3, 15].forEach((dy) => r2(LEFT_AT + WIDE5 + 2 + Math.floor(t * 1.5 % 2), TOP + dy, 1, 4, LINE3));
    }
    if (t >= 5 && t < LANDS6 && paint2.isCoarse) {
      if (t >= HOPS_OUT) paint2.drop = drop + DOWN * Math.round(HEIGHT2 * gone / DOWN);
      hopsUp(t);
    } else if (t >= 5 && t < LANDS6) {
      const p2 = ease3(t, HOPS_OUT, LANDS6);
      const grows = popUp4((t - 5) / 2);
      const [w, h] = [mix10(8 * grows, 24, p2), mix10(6 * grows, 10, p2)];
      const [cx, cy] = [mix10(LEFT_AT + WIDE5 / 2, 18, p2), mix10(TOP + 11, 13, p2) - 9 * Math.sin(p2 * Math.PI)];
      const [left, top, corner] = [half5(cx - w / 2), half5(Math.max(0.5, cy - h / 2)), Math.round(mix10(1, 2, p2))];
      if (p2 > 0) paint2.drop = drop + HEIGHT2 * gone;
      put2(left, top + 1, half5(w), half5(h) - 2, PALE3);
      put2(left + corner, top, half5(w) - corner * 2, half5(h), PALE3);
      if (p2 > 0.8) thought2(0, HEAD3, 0, 2 * (p2 - 0.8));
    }
    paint2.drop = drop;
  };

  // vendor/busy-clawd/hooks/mouse.ts
  var DESKTOP = "#3f70b8";
  var mix11 = (a, b, p2) => a + (b - a) * p2;
  var clamp2 = (n, from, to) => Math.max(from, Math.min(to, n));
  var isIn6 = (t, from, to) => t >= from && t < to;
  var along3 = (t, from, to) => clamp2((t - from) / (to - from), 0, 1);
  var into = (t, from, to) => along3(t, from, to) ** 2;
  var arc6 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var popUp5 = (p2) => p2 <= 0 ? 0 : 1 + 2.4 * (Math.min(1, p2) - 1) ** 3 + 1.4 * (Math.min(1, p2) - 1) ** 2;
  var picture5 = (x, y, rows2) => rows2.forEach((row2, j) => {
    for (const run2 of row2.matchAll(/([^.])\1*/g)) put2(Math.round(x) + run2.index, Math.round(y) + j, run2[0].length, 1, run2[1] === "i" ? INK2 : PAPER2);
  });
  var SMALL4 = ["w......", "ww.....", "wiw....", "wiiw...", "wiiiw..", "wiiiiw.", "wiiwwww", "wwiw...", "w.www.."];
  var LARGE = ["ww......", "wiw.....", "wiiw....", "wiiiw...", "wiiiiw..", "wiiiiiw.", "wiiiiiiw", "wiiiiwww", "wiiwiiw.", "wiw.wiiw", "ww..wwww"];
  var HUGE = [
    "ww..........",
    "wiw.........",
    "wiiw........",
    "wiiiw.......",
    "wiiiiw......",
    "wiiiiiw.....",
    "wiiiiiiw....",
    "wiiiiiiiw...",
    "wiiiiiiiiw..",
    "wiiiiiiiiiw.",
    "wiiiiiiwwwww",
    "wiiiwiiw....",
    "wiiwwiiiw...",
    "wiw..wiiw...",
    "ww...wiiiw..",
    "w.....www..."
  ];
  var through3 = (t, stops) => {
    const next2 = stops.findIndex(([at5]) => t < at5);
    const i = next2 === -1 ? stops.length - 1 : Math.max(1, next2);
    const [[from, a, b], [to, c, d]] = [stops[i - 1] ?? [0, 0, 0], stops[i] ?? [0, 0, 0]];
    const p2 = ease3(t, from, to);
    return [mix11(a, c, p2), mix11(b, d, p2) - (to - from > 5 ? 2 * Math.sin(p2 * Math.PI) : 0)];
  };
  var TICK3 = ["......w", ".....ww", "w...ww.", "ww.ww..", ".www...", "..w...."];
  var [OPENS3, FIELD, TYPES2, TYPED3, PRESSES, SHUTS, AGAIN2] = [11, 23, 27, 44, 53, 56, 62];
  var ICONS = [GOLD2, MINT2];
  var isTypingAt = (way, t) => way === 0 && isIn6(t % AGAIN2, TYPES2, TYPED3);
  var POINTER = ["kkk", "kk.", "k.k"];
  var coarseDesktop = (x, y, w, h, t) => {
    const [n, p2, dot3] = [Math.floor(t / AGAIN2) % ICONS.length, t % AGAIN2, paint2.isCoarsest ? 4 : 2];
    const icon = y + 2 + n * 8;
    const [left, top, wide, tall] = [x + 12, y + 2, w - 14, h - 8];
    const isOpen = isIn6(p2, OPENS3 + 2, SHUTS + 2);
    r2(x, y, w, h, DESKTOP);
    ICONS.forEach((color, i) => r2(x + 2, y + 2 + i * 8, 6, 4, color));
    if (isOpen) {
      r2(left, top, wide, tall, PAPER2);
      r2(left + 2, top + 4, Math.max(2, Math.round((wide - 6) * along3(p2, TYPES2, TYPED3))), dot3, isIn6(p2, FIELD, SHUTS + 2) ? CLAY2 : LINE3);
      r2(left + wide - 8, top + tall - 6, 6, 4, p2 > PRESSES - 1 ? INK2 : GREEN2);
    }
    const rest = [x + w - 12, y + h - 10];
    const field = [left + 4, top + 4 + dot3 * 2];
    const press3 = [left + wide - 6, top + tall - 2];
    const [a, b] = through3(p2, [[0, ...rest], [8, x + 8, icon + 4], [15, x + 8, icon + 4], [FIELD, ...field], [TYPED3, ...field], [PRESSES - 2, ...press3], [SHUTS, ...press3], [AGAIN2, ...rest]]);
    within2(x, y, x + w, y + h, () => dotted(4 * Math.round(a / 4), b, POINTER, { k: INK2 }));
  };
  var desktop = (x, y, w, h, t) => {
    if (paint2.isCoarse) return coarseDesktop(x, y, w, h, t);
    const [n, p2] = [Math.floor(t / AGAIN2) % ICONS.length, t % AGAIN2];
    r2(x, y, w, h, DESKTOP);
    r2(x, y + h - 3, w, 3, "#26343c");
    times2(3, (i) => r2(x + 2 + i * 4, y + h - 2, 2, 1, pick3([PALE3, GOLD2, MINT2], i)));
    const icon = (i) => [x + 2, y + 2 + i * 7];
    ICONS.forEach((color, i) => {
      const [a, b] = icon(i);
      if (i === n && isIn6(p2, OPENS3 - 2, SHUTS + 3)) r2(a - 1, b - 1, 7, 7, "#85a9de");
      r2(a, b, 5, 5, color);
    });
    const open = popUp5(along3(p2, OPENS3, OPENS3 + 4)) * (1 - into(p2, SHUTS, SHUTS + 4));
    const [ix, iy] = icon(n);
    const [wide, tall] = [w - 12, h - 8];
    if (open > 0.1) {
      const [a, b, c, d] = [mix11(ix, x + 10, open), mix11(iy, y + 2, open), mix11(5, wide, open), mix11(5, tall, open)];
      r2(a, b, c, d, PAPER2);
      r2(a, b, c, Math.min(3, d), PALE3);
      if (open >= 1) {
        r2(a + c - 3, b + 1, 1, 1, CLAY2);
        r2(a + 2, b + 5, c - 4, 4, isIn6(p2, FIELD + 1, PRESSES) ? INK2 : LINE3);
        r2(a + 3, b + 6, c - 6, 2, PAPER2);
        const long = Math.round((c - 8) * along3(p2, TYPES2, TYPED3));
        if (long > 0) r2(a + 3, b + 6, long, 2, CLAY2);
        if (isIn6(p2, FIELD + 1, PRESSES) && (isIn6(p2, TYPES2, TYPED3) || p2 % 6 < 3)) r2(a + 4 + long, b + 6, 1, 2, INK2);
        r2(a + c - 10, b + d - 6, 8, 4, p2 > PRESSES - 1 ? "#1d5a40" : GREEN2);
      }
    }
    const rest = [x + w - 12, y + h - 13];
    const [fx, fy, bx, by] = [x + 23, y + 8, x + w - 9, y + tall - 3];
    const [px, py] = through3(p2, [[0, ...rest], [8, ix + 2, iy + 2], [15, ix + 2, iy + 2], [FIELD, fx, fy], [TYPED3, fx, fy], [PRESSES - 2, bx, by], [SHUTS, bx, by], [AGAIN2, ...rest]]);
    const click = Math.round(arc6(p2, 8.5, OPENS3) + arc6(p2, FIELD, FIELD + 2.4) + arc6(p2, PRESSES - 1.5, PRESSES + 1));
    within2(x, y, x + w, y + h, () => picture5(px + click, py + click, SMALL4));
  };
  var CLICKS = [8, 21, 34, 47];
  var [COMES_IN, NEXT_FOUR] = [51, 62];
  var clickAt = (t) => CLICKS.reduce((sum, at5) => sum + arc6(t % NEXT_FOUR, at5 - 1, at5 + 1.5), 0);
  var tileAt = ([x, y, w, h], i) => {
    const [wide, tall] = [(w - 6) / 2, (h - 6) / 2];
    return [x + 2 + i % 2 * (wide + 2), y + 2 + Math.floor(i / 2) * (tall + 2), wide, tall];
  };
  var aimAt = (glass, t) => {
    const aims = CLICKS.map((at5, i) => {
      const [a2, b2, wide, tall] = tileAt(glass, i);
      return [at5, a2 + wide / 2, b2 + tall / 2 - 2];
    });
    const [, a = 0, b = 0] = aims[0] ?? [];
    return through3(t % NEXT_FOUR, [[0, a + 6, b + 9], ...aims.flatMap(([at5, x, y]) => [[at5 - 1, x, y], [at5 + 3, x, y]]), [NEXT_FOUR, a + 6, b + 9]]);
  };
  var tiles = (x, y, w, h, t) => {
    const p2 = t % NEXT_FOUR;
    const goes = (w + 2) * ease3(p2, COMES_IN, NEXT_FOUR - 1);
    r2(x, y, w, h, DESKTOP);
    within2(x, y, x + w, y + h, () => {
      ;
      [0, 1].forEach((next2) => times2(4, (i) => {
        const [a, b, wide, tall] = tileAt([x, y, w, h], i);
        const clicked3 = CLICKS[i] ?? 0;
        const [isDone, dips] = [next2 === 0 && p2 >= clicked3 + 1, next2 === 0 ? arc6(p2, clicked3 - 0.5, clicked3 + 2.5) : 0];
        const left = Math.round(a - goes + next2 * (w + 2));
        r2(left + dips, b + dips, wide - 2 * dips, tall - 2 * dips, isDone ? GREEN2 : PAPER2);
        if (isDone) return picture5(left + Math.floor((wide - 7) / 2), b + Math.floor((tall - 6) / 2), TICK3);
        r2(left + 2, b + 3, wide - 5, 1, LINE3);
        r2(left + 2, b + 6, wide - 8, 1, LINE3);
      }));
      const [px, py] = aimAt([x, y, w, h], t);
      const click = Math.round(clickAt(t));
      picture5(px + click, py + click, LARGE);
    });
  };
  var [POKES, MOVES_ON, NEXT_BOX] = [6, 9, 14];
  var ROW3 = 8;
  var boxAt = ([, y, , h]) => y + (h === 26 ? 12 : 8);
  var list2 = (x, y, w, h, t) => {
    const gone = Math.floor(t / NEXT_BOX) + ease3(t % NEXT_BOX, MOVES_ON, NEXT_BOX - 1);
    const isPoked = t % NEXT_BOX >= POKES;
    r2(x, y, w, h, PAPER2);
    within2(x, y, x + w, y + h, () => times2(7, (j) => {
      const i = Math.floor(gone) - 2 + j;
      const top = boxAt([x, y, w, h]) + Math.round((i - gone) * ROW3);
      const now = Math.floor(t / NEXT_BOX);
      const isDone = i < now || i === now && isPoked;
      const dips = i === now && isIn6(t % NEXT_BOX, POKES, POKES + 2) ? 1 : 0;
      r2(x + 2 + dips, top + dips, 7 - 2 * dips, 6 - 2 * dips, isDone ? GREEN2 : LINE3);
      if (!isDone) r2(x + 3, top + 1, 5, 4, PAPER2);
      else if (dips === 0) picture5(x + 2, top + 1, [".....w", "w...ww", "ww.ww.", ".www.."]);
      if (top + 5 < y + h) r2(x + 13, top + 2, pick3([15, 11, 16, 13, 9], i + 5), 2, isDone ? PALE3 : GRAY2);
    }));
  };
  var pokeAt = (t) => {
    const p2 = t % NEXT_BOX;
    return 4 * (into(p2, POKES - 1.5, POKES) - ease3(p2, POKES + 1.5, POKES + 4)) - 1.5 * arc6(p2, POKES - 5, POKES - 0.5);
  };
  var MOUSE = {
    id: "mouse",
    title: "Mouse and keyboard",
    when: "While Claude uses your computer",
    turns: [
      { id: "desktop", name: "A small desktop", still: 46, screen: desktop, round: AGAIN2, calm: [0, 16, 26, 45] },
      { id: "hand", name: "With the mouse in his hand", isInApp: true, still: 25, screen: tiles, round: NEXT_FOUR, calm: [0, 11, 24, 37] },
      { id: "pointer", name: "With the pointer in his hand", isInApp: true, still: 7.5, screen: list2, round: NEXT_BOX, calm: [0] }
    ]
  };
  var wayAt2 = (way = 0) => pick3(MOUSE.turns, way);
  var mouseScreen = (x, y, w, h, t, way) => wayAt2(way).screen(x, y, w, h, t);
  var mouseRest = (t, way) => {
    const { round: round2, calm } = wayAt2(way);
    const began = Math.floor(t / round2) * round2;
    return began + (calm.find((at5) => began + at5 >= t) ?? round2);
  };
  var seatFor = (way) => way === void 0 || way % MOUSE.turns.length === 0 ? void 0 : way;
  var MAT = "#33443c";
  var mouse = (x, down, low, at5 = 1) => {
    r2(x, 42 + down, 9, 4 - down, PALE3);
    r2(x - 1, 43 + down, 11, 3 - down, PALE3);
    r2(x + 6, 42 + down, 1, 2, GRAY2);
    hand2(x + at5, 38 + down + low);
  };
  var isOnLeft = (way, computer3) => seatFor(way) === 1 && computer3 === 0;
  var withMouse = ({ computer: computer3, glass, behind: behind3, desk: desk2, low, watch: watch4 }, t) => {
    const [px, py] = aimAt(glass, t);
    const [mx, my] = [Math.round(((px - glass[0]) / glass[2] - 0.4) * 5), Math.max(0, Math.round(((py - glass[1]) / glass[3] - 0.4) * 2))];
    const down = Math.round(clickAt(t));
    behind3();
    if (computer3 === 0) {
      desk2.keys();
      r2(-9, 46, 20, 2, MAT);
      legs2(12, 44);
      stub2(8, 37);
      stub2(35, 35, true);
      body2(12, 27, 17);
      hand2(39, 35 + low[1]);
      watch4(19, 31);
      mouse(clamp2(mx, -1, 1), down, low[0], 5);
    } else if (computer3 === 1) {
      const x = 1 + mx;
      r2(x + 3, 40, 26, 2, PALE3);
      r2(x + 1, 42, 28, 2, PALE3);
      r2(x, 44, 29, 2, PALE3);
      r2(x + 33, 38 + down, 4, 4, GRAY2);
      r2(x + 30, 40 + down, 7, 2 - down, PALE3);
      r2(x + 30, 41 + down, 9, 3 - down, PALE3);
      r2(x + 30, 44, 10, 2, PALE3);
      r2(x, 46, 40, 2, GRAY2);
      r2(x + 40, 45, 53 - x - 40, 1, GRAY2);
      legs2(6 + mx, 36);
      stub2(2 + mx, 28 - my);
      stub2(29 + mx, 28 - my, true);
      body2(6 + mx, 20 + down, 16 - down);
      watch4(13 + mx, 24 + down);
    } else if (computer3 === 2) {
      stub2(8, 32);
      stub2(35, 34 + my, true);
      body2(12, 23, 20);
      watch4(19, 27);
      r2(0, 42, 27, 4, PALE3);
      r2(0, 46, 27, 2, GRAY2);
      keys2(3, 43, 6, 4);
      r2(30, 46, 19, 2, MAT);
      hand2(8, 36 + low[0]);
      mouse(35 + mx, down, low[1]);
    } else if (computer3 === 3) {
      r2(33, 46, 18, 2, MAT);
      stub2(6, 36);
      stub2(33, 35 + my, true);
      body2(10, 28, 18);
      r2(12, 46, 5, 2, HAND2);
      r2(27, 46, 5, 2, HAND2);
      watch4(17, 32);
      mouse(36 + mx, down, low[1]);
    } else {
      Object.assign(paint2, { lid: 32, isAside: true });
      body2(10, 20, 14);
      Object.assign(paint2, { lid: void 0, isAside: false });
      watch4(15, 24);
      desk2.keys();
      r2(36, 46, 20, 2, MAT);
      dressed3.hold?.(2, 41 + low[0]);
      hand2(2, 41 + low[0]);
      mouse(38 + mx, down, low[1]);
    }
  };
  var AT_SCREEN = [[27, 17, 0], [20, 16, 0], [23, 20, 4], [28, 18, 0], [20, 14, 3]];
  var movedTo = (way, computer3, glass) => seatFor(way) === 2 ? glass[0] - 27 - ([12, 6, 12, 10, 10][computer3] ?? 12) : 0;
  var withPointer = ({ computer: computer3, glass, behind: behind3, desk: desk2, low, watch: watch4 }, t) => {
    const [y, h, along4] = AT_SCREEN[computer3] ?? AT_SCREEN[0];
    const [tipX, tipY] = [glass[0] + 3, boxAt(glass) + 6 - Math.round(pokeAt(t))];
    const x = tipX - 30;
    const down = 3 * low[1];
    const holds3 = Math.min(tipY + 11, 44);
    const keyboard = () => {
      const { origin } = paint2;
      paint2.origin += along4;
      desk2.keys();
      paint2.origin = origin;
    };
    behind3();
    if (computer3 === 0 || computer3 === 1) keyboard();
    if (computer3 === 0) legs2(x, 44);
    if (computer3 === 1) legs2(x, 36);
    stub2(x - 4, y + 9);
    stub2(x + 23, Math.min(holds3, y + h - 5), true);
    if (computer3 === 4) Object.assign(paint2, { lid: 32, isAside: true });
    body2(x, y, h);
    if (computer3 === 4) Object.assign(paint2, { lid: void 0, isAside: false });
    if (computer3 === 3) [2, 17].forEach((q3) => r2(x + q3, 46, 5, 2, HAND2));
    watch4(x + 7, y + 4);
    if (computer3 === 2 || computer3 === 4) keyboard();
    if (computer3 === 4) dressed3.hold?.(5, 41 + low[0]);
    if (computer3 === 2 || computer3 === 4) hand2(computer3 === 2 ? x - 4 : 5, (computer3 === 2 ? 36 : 41) + low[0]);
    picture5(tipX, tipY + down, HUGE);
    hand2(tipX - 3, holds3 + down);
  };
  var atMouse = (way, seated, t) => (seatFor(way) === 2 ? withPointer : withMouse)(seated, t);

  // vendor/busy-clawd/hooks/scenes.ts
  var rowsIn2 = (h) => Math.floor((h - 1) / 4);
  var BLACK4 = "#0c0c0c";
  var TERM_GREEN4 = "#5fd38a";
  var TERM_GRAY4 = "#8b9691";
  var COMMANDS2 = [[3, 4, 6], [4, 2, 7], [3, 3, 3, 5], [5, 8]];
  var OUTPUT2 = [[4, 7, 3, 6], [2, 5, 9, 4], [6, 3, 5], [3, 8, 2, 7], [5, 4, 4, 8], [2, 11, 3], [7, 5, 6]];
  var words2 = (x, y, room, lengths, first, rest) => {
    let at5 = 0;
    lengths.forEach((length, i) => {
      if (at5 < room) r2(x + at5, y, Math.min(length, room - at5), 2, i === 0 ? first : rest);
      at5 += length + 1;
    });
    return x + Math.max(0, Math.min(at5, room));
  };
  var prompt2 = (x, y) => {
    if (paint2.isCoarse) return r2(x, y, 2, 2, TERM_GREEN4);
    r2(x, y - 1, 1, 1, TERM_GREEN4);
    r2(x + 1, y, 1, 1, TERM_GREEN4);
    r2(x, y + 1, 1, 1, TERM_GREEN4);
  };
  var batchLine2 = (n, line3, x, room) => {
    if (line3 > 0) return void words2(x, 0, room, pick3(OUTPUT2, n * 3 + line3), line3 === 3 ? TERM_GREEN4 : (n + line3) % 3 === 0 ? GOLD2 : TERM_GRAY4, TERM_GRAY4);
    prompt2(x, 1);
    words2(x + 4, 0, room - 4, pick3(COMMANDS2, n), PAPER2, PAPER2);
  };
  var HATS4 = [GOLD2, GREEN2, BLUE2, RED2, "#ee8fb4", MINT2, "#a89af0", PALE3];
  var hatOf5 = (id) => pick3(HATS4, id);
  var knownBy2 = ({ helpers }, id) => ({ color: hatOf5(id), worn: worn2(helpers.find((one) => one.id === id)?.wears) });
  var isCut2 = ({ cut, leaving = -1, reads: reads3 }) => cut !== void 0 && leaving >= 0 && reads3 === void 0;
  var isLit2 = (t) => t % 10 < 6;
  var page4 = (x, y, w, rows2, first, short, line3) => within2(x, y + 1, x + w, y + 1 + rows2 * 4, () => times2(rows2 + 1, (j) => {
    const i = first - Math.ceil(short / 4) + j;
    line3(i, y + 2 + (i - first) * 4 + short);
  }));
  var sweep2 = (x, y, w, by, before, after) => {
    const edge4 = x + Math.round(w * Math.max(0, Math.min(1, by)));
    within2(x, y, edge4, y + 4, after);
    within2(edge4, y, x + w, y + 4, before);
  };
  var LAST_LINE = 44;
  var SCREENS2 = {
    /** A terminal: a command is typed at the prompt, then its output prints line by line. */
    command(x, y, w, h, t, _, pause, __, red4) {
      r2(x, y, w, h, BLACK4);
      const rows2 = rowsIn2(h);
      const p2 = t % 60;
      const isTyping2 = p2 < 32;
      const last2 = Math.floor(t / 60) * 5 + (isTyping2 ? 1 : 1 + Math.min(4, Math.floor((p2 - 32) / 4))) + 40;
      times2(rows2, (j) => {
        const i = last2 - rows2 + j;
        const top = y + 2 + j * 4;
        const room = w - 4;
        if (i % 5 !== 0) return words2(x + 2, top, room, pick3(OUTPUT2, i), i % 5 === 4 ? TERM_GREEN4 : i % 3 === 0 ? GOLD2 : TERM_GRAY4, TERM_GRAY4);
        const isNow = i === last2 - 1;
        const typed = isNow && isTyping2 ? Math.floor(p2 * 0.75) : room - 4;
        prompt2(x + 2, top);
        const end = words2(x + 6, top, Math.min(room - 7, typed), pick3(COMMANDS2, i / 5), PAPER2, PAPER2);
        if (isNow && (pause === void 0 ? p2 < 26 || p2 % 6 < 3 : isLit2(pause))) r2(typed > 0 ? end + 1 : end, top - 1, 2, 3, TERM_GREEN4);
      });
      red4?.rounds.forEach((round2, i) => {
        const j = rows2 - last2 + round2 * 5 + LAST_LINE;
        if (j >= 0 && j < rows2) redLine(x, y + 2 + j * 4, w, i === red4.rounds.length - 1 ? red4.by : 1);
      });
    },
    /** A page filling with lines of writing. */
    reply(x, y, w, h, t, _, pause) {
      r2(x, y, w, h, PAPER2);
      const rows2 = rowsIn2(h);
      const p2 = t % 12;
      const last2 = Math.floor(t / 12) + 1 + rows2 * 5;
      times2(rows2, (j) => {
        const i = last2 - rows2 + j;
        const isNow = j === rows2 - 1;
        const length = pick3([0.5, 1, 0.9, 1, 0.6], i) * (w - 5);
        const typed = isNow ? Math.min(length, (p2 + 1) * length / 9) : length;
        r2(x + 2, y + 2 + j * 4, typed, 2, i % 5 === 0 ? CLAY2 : LINE3);
        if (isNow && (pause === void 0 || isLit2(pause))) r2(x + 3 + typed, y + 2 + j * 4, 1, 2, INK2);
      });
    },
    /** An editor: one line is struck out and a new one typed in its place, then the next, on down an endless file. */
    code(x, y, w, h, t, _, pause) {
      r2(x, y, w, h, "#26343c");
      const rows2 = rowsIn2(h);
      const edits = Math.max(1, rows2 - 2);
      const round2 = Math.floor(t / 56);
      const p2 = t % 56;
      const first = round2 - round2 % edits;
      const short = round2 > 0 && round2 === first ? Math.round(edits * 4 * Math.max(0, 1 - p2 / 5)) : 0;
      page4(x, y, w, rows2, first, short, (i, top) => {
        const indent = pick3([0, 3, 3, 6, 6, 3, 0, 3], i);
        const length = (w - 5 - indent) * pick3([0.6, 0.8, 0.5, 0.75, 0.9, 0.6, 0.4, 0.8], i);
        const plain2 = (long) => {
          r2(x + 2 + indent, top, long * 0.35, 2, pick3([BLUE2, GOLD2, MINT2], i));
          r2(x + 3 + indent + long * 0.35, top, long * 0.6, 2, PALE3);
        };
        const marked = (long, back, ink4) => {
          r2(x + 1, top - 1, w - 2, 4, back);
          r2(x + 2 + indent, top, long, 2, ink4);
        };
        const change3 = (by, before, after) => sweep2(x + 1, top - 1, w - 2, by, before, after);
        const rewritten = () => plain2((length * 1.1 - 1) / 0.95);
        const struck = () => marked(length * Math.min(1, (23 - p2) / 7), "#5a2a2e", "#e0676f");
        const typed = Math.max(0, Math.min(length * 1.1, (p2 - 23) * 1.2));
        if (i > round2 + 1 || i < 1) return plain2(length);
        if (i <= round2) return rewritten();
        if (p2 < 23) return change3((p2 - 4) / 3, () => plain2(length), struck);
        change3(p2 < 50 ? (p2 - 22) / 3 : (55 - p2) / 3, p2 < 50 ? struck : rewritten, () => marked(typed, "#1f4a3a", MINT2));
        if (pause === void 0 ? p2 < 46 : isLit2(pause)) r2(x + 3 + indent + typed, top, 1, 2, PAPER2);
      });
    },
    /** A page being read, one highlighted line at a time. From its last line it scrolls on, until that line is the first. */
    read(x, y, w, h, t) {
      r2(x, y, w, h, PAPER2);
      const rows2 = rowsIn2(h);
      const most = Math.max(1, rows2 - 1);
      const now = Math.floor(t / 7);
      const first = now - now % most;
      const short = now > 0 && now === first ? Math.round(most * 4 * (1 - t % 7 / 6)) : 0;
      page4(x, y, w, rows2, first, short, (i, top) => {
        if (i === now) r2(x + 1, top - 1, w - 2, 4, GOLD2);
        if (i !== now || !paint2.isCoarse) r2(x + 2, top, pick3([0.9, 1, 0.7, 0.95, 0.5, 1, 0.8], i) * (w - 5), 2, i === now ? INK2 : LINE3);
      });
    },
    /** A browser: an address bar, then a page that loads, and scrolls on to more that loads. */
    web(x, y, w, h, t) {
      const p2 = t % 60;
      const round2 = Math.floor(t / 60);
      const rows2 = rowsIn2(h - 14);
      const tall = h - 5;
      const short = round2 > 0 ? Math.round(tall * Math.max(0, 1 - p2 / 9)) : 0;
      const part = (top, n, loaded) => {
        within2(x, top, x + w, top + 6 + (n > 0 ? 7 : Math.max(0, Math.min(7, (loaded - 8) * 2.4))), () => {
          r2(x + 2, top + 6, w - 4, 7, BLUE2);
          r2(x + 4, top + 9, 6, 4, GREEN2);
          r2(x + w - 8, top + 7, 3, 3, GOLD2);
        });
        times2(rows2, (j) => {
          if (loaded > 14 + j * 5) r2(x + 2, top + 15 + j * 4, pick3([1, 0.8, 0.95, 0.6], j + n) * (w - 5), 2, LINE3);
        });
      };
      r2(x, y, w, h, PAPER2);
      within2(x, y + 5, x + w, y + h, () => {
        if (short > 0) part(y + short - tall, round2 - 1, 60);
        part(y + short, round2, p2);
      });
      r2(x, y, w, 4, PALE3);
      r2(x + 2, y + 1, w - 4, 2, PAPER2);
      if (p2 < 30) r2(x, y + 4, w * p2 / 30, 1, CLAY2);
    },
    /** A bar for every agent, those that aren't beside him too. In a very narrow window, a call with up to two instead. And of a large workflow how many are done. */
    team(x, y, w, h, t, crew) {
      const { helpers, room, most: allowed = MOST_HELPERS2, swarm } = crew;
      if (swarm !== void 0) return swarmScreen(x, y, w, h, swarm, () => SCREENS2.team(x, y, w, h, t, { ...crew, swarm: void 0 }));
      if (helpers.length === 0) return blank2(x, y, w, h, t);
      r2(x, y, w, h, INK2);
      if (room > 0 || allowed < MOST_HELPERS2) {
        const agents = everyAgent2(crew);
        const easily = Math.floor((h - 1) / 4);
        const most = agents.length > 3 * easily && !paint2.isCoarse ? Math.floor(h / 4) : easily;
        const across = Math.min(3, Math.ceil(agents.length / most));
        const down = Math.min(most, Math.ceil(agents.length / across));
        const gap3 = Math.max(4, Math.min(8, Math.floor((h - 1) / down)));
        const thick = gap3 > 5 ? 3 : 2;
        const wide = Math.floor((w - 3) / across);
        const first = y + Math.floor((h - down * gap3 + gap3 - thick) / 2);
        return agents.slice(0, across * down).forEach((helper, i) => {
          const left = x + 2 + Math.floor(i / down) * wide;
          const top = first + i % down * gap3;
          const from = across === 1 ? 5 : across === 2 ? 3 : 0;
          const long = wide - from - 1;
          const soFar = Math.min(0.92, 1 - 1 / (1 + helper.age / 300));
          const filled = helper.cut === void 0 ? soFar + (1 - soFar) * ease3(helper.leaving ?? 0, 0, 5) : soFar;
          const ink4 = isCut2(helper) ? GRAY2 : hatOf5(helper.id);
          if (from > 0) r2(left, top, from - 2 + (across === 2 ? 1 : 0), thick, ink4);
          r2(left + from, top, long, thick, "#3a4742");
          r2(left + from, top, Math.max(1, filled * long), thick, ink4);
        });
      }
      const calls3 = helpers.slice(0, 2);
      const tile2 = Math.floor((w - 1 - calls3.length) / calls3.length);
      calls3.forEach((helper, i) => {
        const { id, isBlinking } = helper;
        const left = x + 1 + i * (tile2 + 1);
        if (isCut2(helper)) return callDrops2(left, y + 1, tile2, h - 2, helper.cut === "failed");
        const middle = left + Math.floor(tile2 / 2);
        const p2 = t + i * 13;
        const tap = p2 % 26 < 19 ? Math.floor(p2 / 2) % 2 : -1;
        const top = y + Math.floor(h / 2) - 4 + (tap === 1 ? 1 : 0);
        const desk2 = y + Math.floor(h / 2) + 2;
        const { color, worn: on } = knownBy2(crew, id);
        r2(left, y + 1, tile2, h - 2, "#33443c");
        r2(middle - 6, top, 12, desk2 + 5 - top, CLAY2);
        if (on === void 0) ownHat2(middle - 6, top, color);
        within2(left, y + 1, left + tile2, desk2 + 5, () => on?.body(middle - 6, top, desk2 + 5));
        on?.face(middle - 4, top + 2);
        if (isBlinking === true) {
          r2(middle - 4, top + 3, 2, 1, INK2);
          r2(middle + 2, top + 3, 2, 1, INK2);
        } else {
          r2(middle - 4, top + 2, 1, 2, INK2);
          r2(middle + 3, top + 2, 1, 2, INK2);
        }
        r2(middle - 5, desk2, 10, 5, PALE3);
        r2(middle - 1, desk2 + 2, 2, 1, CLAY2);
        r2(middle - 7, desk2 + 5, 14, 1, GRAY2);
        r2(middle - 7, desk2 + (tap === 0 ? 3 : 2), 2, 2, HAND2);
        r2(middle + 5, desk2 + (tap === 1 ? 3 : 2), 2, 2, HAND2);
      });
    },
    stuck: signal2,
    /** The desktop of this computer, or what he has in his hand for it, whichever way it is this time. */
    mouse: (x, y, w, h, t, _, __, way) => mouseScreen(x, y, w, h, t, way)
  };
  var RESTS4 = {
    command: (t) => Math.ceil(t / 60) * 60,
    reply: (t) => Math.max(t, t - t % 12 + 8),
    code: (t) => Math.max(t, t - t % 56 + 46) + (t % 56 > 52 ? 102 - t % 56 : 0),
    read: (t) => t - t % 7 + 6,
    web: (t) => Math.max(t, t - t % 60 + 30),
    team: (t) => t,
    stuck: signalRest2,
    mouse: mouseRest
  };
  var restOf4 = ({ act, t, way }) => act === "shield" || act === "zeds" || act === "plan" || act === "lock" ? t : RESTS4[act](t, way);
  var roundAt = (t, isAtRest) => Math.floor(t / 60) - (isAtRest && t > 0 && t % 60 === 0 ? 1 : 0);
  var printedAt = (round2) => round2 * 60 + 48;
  var blank2 = (x, y, w, h, t) => {
    r2(x, y, w, h, BLACK4);
    prompt2(x + 2, y + 2);
    if (t % 10 < 5) r2(x + 6, y + 1, 2, 3, TERM_GREEN4);
  };
  var tapOf2 = ({ hands, beat, isPressing }) => {
    if (hands === "still") return isPressing === true ? 1 : -1;
    if (hands === "try") return beat % TRY2 < 3 ? 1 : -1;
    if (hands === "scroll") return beat % 14 < 2 ? 1 : -1;
    return beat % 30 < 24 ? Math.floor(beat / 2) % 2 : -1;
  };
  var HOPS4 = { type: [48, 60], scroll: [16, 64], try: [16, TRY2] };
  var isFromRight2 = (beat) => Math.floor(beat / 8) % 2 === 1;
  var handsFor2 = (scene3) => scene3 === "command" || scene3 === "reply" || scene3 === "code" ? "type" : scene3 === "stuck" ? "try" : "scroll";
  var handsRest2 = (scene3, computer3, beat) => {
    const hands = handsFor2(scene3);
    if (computer3 !== HOPPER2 && hands === "try") return beat % TRY2 < 3 ? void 0 : 0;
    if (computer3 !== HOPPER2) return hands === "type" ? beat % 30 < 24 && beat % 2 === 1 ? void 0 : 0 : beat % 14 === 1 ? void 0 : 0;
    const [lasts, again] = HOPS4[hands];
    const p2 = beat % again;
    if (p2 >= lasts) return 0;
    if (p2 % 8 > 0 && p2 % 8 < 6) return void 0;
    return isFromRight2(p2 + 2) ? 8 : 0;
  };
  var watch2 = (left, y, pose) => {
    const [across, down] = [left + paint2.lean + (pose.aside ? Math.min(2, paint2.toMinis) : pose.ex ?? 0), y + Math.round(paint2.dip) + (pose.ey ?? 0) - (pose.isThinking === true ? 1 : 0)];
    if (paint2.turned === 0) eyes2(across, down, pose.look ?? "open");
    else turnedFace2(paint2.head[0], Math.round(across), Math.round(down), 12);
  };
  var monitor3 = (screen2) => {
    if (paint2.isCoarse) r2(60, 33, 8, 12, GRAY2);
    else r2(61, 33, 6, 12, GRAY2);
    r2(46, 4, 36, 30, GRAY2);
    screen2(48, 6, 32, 26);
    r2(53, 44, 22, 4, PALE3);
  };
  var SPARK = [
    "..#...#..",
    "...#.#...",
    "#..#.#.#.",
    ".######..",
    "...######",
    "######...",
    "..#.#.#..",
    ".#..#..#.",
    "....#...."
  ];
  var computer2 = (about, draw3) => ({ ...about, draw: (pose) => draw3(pose, about.desk) });
  var COMPUTER_LIST2 = [
    // Right up against it, one stub on the keys.
    computer2(
      {
        id: "laptop",
        name: "Laptop",
        head: 27,
        front: 16,
        place: { glass: [48, 14, 32, 25], middle: 24, eyes: 31, stub: [8, 35], side: [37, 25], pass: [31, 35], hands: [void 0, [39, 35]] },
        desk: {
          behind: (screen2) => {
            r2(46, 12, 36, 30, GRAY2);
            screen2(48, 14, 32, 25);
          },
          keys: () => {
            r2(40, 41, 44, 4, PALE3);
            r2(40, 45, 44, 3, GRAY2);
            keys2(43, 42, 10, 4);
          }
        },
        bed: () => ON_LAPTOP2
      },
      (pose, desk2) => {
        const down = tapOf2(pose) === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        desk2.behind(pose.screen);
        desk2.keys();
        legs2(12, 44);
        stub2(8, 35 + down - lift3);
        stub2(35, 35 + down, true);
        body2(12, 27 + down, 17 - down);
        hand2(39, (down ? 38 : 35) + (low?.[1] ?? 0));
        watch2(19, 31 + down, pose);
      }
    ),
    // Too small to reach, so he hops from key to key.
    computer2(
      {
        id: "giant",
        name: "Giant keyboard",
        head: 20,
        front: 16,
        place: { glass: [46, 8, 34, 28], middle: 18, eyes: 24, stub: [2, 28], side: [33, 21], pass: [29, 29], hands: [void 0, void 0] },
        desk: {
          // The screen stands on a foot of its own, clear of the keyboard.
          behind: (screen2) => {
            r2(44, 6, 38, 34, GRAY2);
            screen2(46, 8, 34, 28);
            r2(60, 40, 6, 5, GRAY2);
            r2(53, 45, 20, 3, PALE3);
          },
          keys: () => {
            r2(2, 40, 39, 4, PALE3);
            r2(2, 44, 39, 4, GRAY2);
            keys2(5, 41, 9, 4);
          }
        },
        bed: onGiant2
      },
      (pose, desk2) => {
        const [lasts, again] = pose.hands === "still" ? [0, Infinity] : HOPS4[pose.hands];
        const beat = pose.beat % again;
        const isHopping = beat < lasts;
        const u = isHopping ? beat % 8 / 8 : 0;
        const isLeft = isFromRight2(beat) && (isHopping || pose.hands === "still");
        const height = u < 0.75 ? Math.round(Math.sin(u / 0.75 * Math.PI) * 5) : 0;
        const across = 8 * Math.min(1, u / 0.75);
        const x = isLeft ? 14 - across : 6 + across;
        const lift3 = height > 0 ? 2 : 0;
        desk2.behind(pose.screen);
        desk2.keys();
        if (u >= 0.75) r2((isLeft ? 6 : 14) + 2, 40, 20, 2, GOLD2);
        legs2(x, 36 - height);
        stub2(x - 4, 28 - height - lift3 - (pose.lift ?? 0));
        stub2(x + 23, 28 - height - lift3, true);
        body2(x, 20 - height);
        watch2(x + 7, 24 - height, pose);
      }
    ),
    // Behind it, both stubs going, glancing across at the monitor.
    computer2(
      {
        id: "big",
        name: "Big keyboard",
        head: 23,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 24, eyes: 27, stub: [8, 32], side: [37, 20], pass: [35, 22], hands: [[8, 36], [36, 36]] },
        desk: {
          behind: monitor3,
          keys: () => {
            if (paint2.isCoarse) return times2(10, (i) => r2(4 + i * 4, 44, 4, 4, i % 2 === 0 ? PALE3 : GRAY2));
            r2(4, 42, 40, 4, PALE3);
            r2(4, 46, 40, 2, GRAY2);
            keys2(7, 43, 9, 4);
          }
        },
        bed: onBig
      },
      (pose, desk2) => {
        const tap = tapOf2(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        desk2.behind(pose.screen);
        stub2(8, 32 + down - lift3);
        stub2(35, 32 + down, true);
        body2(12, 23 + down, 20);
        watch2(19, 27 + down, pose);
        desk2.keys();
        if (!hasNote()) hand2(8 - lift3 / 3, (tap === 0 ? 39 : 36) - lift3 * 2 + (low?.[0] ?? 0));
        hand2(36, (tap === 1 ? 39 : 36) + (low?.[1] ?? 0));
      }
    ),
    // Sitting on the floor with just his toes out, the keyboard pulled in close.
    computer2(
      {
        id: "small",
        name: "Small keyboard",
        head: 28,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 22, eyes: 32, stub: [6, 36], side: [36, 21], pass: [34, 22], hands: [void 0, [36, 37]] },
        desk: {
          behind: monitor3,
          keys: () => {
            r2(34, 44, 16, 4, PALE3);
            keys2(36, 45, 5, 3);
          }
        },
        bed: () => ON_SMALL2
      },
      (pose, desk2) => {
        const down = tapOf2(pose) === 1 ? 1 : 0;
        desk2.behind(pose.screen);
        stub2(6, 36 + down - (pose.lift ?? 0));
        stub2(33, 36 + down, true);
        body2(10, 28 + down, 18 - down);
        r2(12, 46, 5, 2, HAND2);
        r2(27, 46, 5, 2, HAND2);
        watch2(17, 32 + down, pose);
        desk2.keys();
        hand2(36, (down ? 40 : 37) + (pose.low?.[1] ?? 0));
      }
    ),
    // Facing out behind it, his work in a window beside him.
    computer2(
      {
        id: "behind",
        name: "Behind the laptop",
        head: 20,
        front: 12,
        place: { glass: [44, 6, 36, 24], middle: 22, eyes: 24, stub: [3, 28], side: [35, 18], pass: [31, 20], hands: [[2, 41], [38, 41]] },
        desk: {
          behind: (screen2) => {
            r2(42, 2, 40, 30, GRAY2);
            r2(42, 2, 40, 4, PALE3);
            r2(44, 3, 2, 2, RED2);
            r2(47, 3, 2, 2, GOLD2);
            r2(50, 3, 2, 2, GREEN2);
            screen2(44, 6, 36, 24);
          },
          keys: () => {
            r2(6, 32, 32, 14, PALE3);
            if (paint2.isCoarse) r2(20, 36, 4, 4, CLAY2);
            else {
              put2(20, 36, 4.5, 5.5, CLAY2);
              put2(19.5, 36.5, 5.5, 4.5, CLAY2);
              stamp(20, 36.5, SPARK, { "#": PAPER2 });
            }
            r2(2, 45, 40, 3, GRAY2);
          }
        },
        bed: () => OVER_LID2
      },
      (pose, desk2) => {
        const tap = tapOf2(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift3 = 0, low } = pose;
        const look = pose.hands === "still" || pose.hands === "try" ? 0 : pick3([0, 1, 1, 0], Math.floor(pose.t / 9));
        desk2.behind(pose.screen);
        Object.assign(paint2, { lid: 32, isAside: true });
        body2(10, 20 + down, 14);
        Object.assign(paint2, { lid: void 0, isAside: false });
        watch2(15 + look, 24 + down, pose);
        desk2.keys();
        const [x, y] = [2 + lift3 * 0.8, (tap === 0 && dressed3.hold === void 0 ? 38 : 41) - lift3 * 2.6 + (low?.[0] ?? 0)];
        dressed3.hold?.(x, y);
        if (!hasNote()) hand2(x, y);
        hand2(38, (tap === 1 ? 38 : 41) + (low?.[1] ?? 0));
      }
    )
  ];
  var COMPUTER2 = { id: "computer", title: "At the computer", when: "One for each answer, until it is done", turns: COMPUTER_LIST2 };
  var COMPUTERS2 = COMPUTER_LIST2.length;
  var computerAt2 = (place) => pick3(COMPUTER_LIST2, place);
  var HOPPER2 = COMPUTER_LIST2.findIndex(({ id }) => id === "giant");
  var SLEEPS_AT = COMPUTER_LIST2.findIndex(({ id }) => id === "big");
  var JUMP2 = 13;
  var SPARKS2 = [3, 11];
  var jumpAt2 = (t, high) => {
    const arc9 = (from, to) => t <= from || t >= to ? 0 : (t - from) / (to - from);
    const hop = (p2) => 4 * p2 * (1 - p2);
    const give = (p2) => Math.sin(p2 * Math.PI);
    return {
      up: high * (hop(arc9(1.5, 7)) + 0.5 * hop(arc9(8, 11.7))),
      squash: high * (0.22 * give(arc9(0, 1.5)) + 0.22 * give(arc9(7, 8)) + 0.15 * give(arc9(11.7, JUMP2)))
    };
  };
  var stand2 = (look, glance = 0, arms = 0, squash3 = 0) => {
    legs2(12, 44);
    stub2(8, 36 - arms + squash3);
    stub2(35, 36 - arms + squash3, true);
    body2(12, 28 + squash3, 16 - squash3);
    eyes2(16 + glance, 32 + squash3, look, 14);
  };
  var STANDS_UP = 10;
  var movedAt = ({ computer: computer3, mouse: mouse2, beat }) => mouse2 !== void 0 ? movedTo(mouse2, computer3, computerAt2(computer3).place.glass) : computer3 === HOPPER2 && isFromRight2(beat) ? 8 : 0;
  var shifted = (x, y, draw3) => {
    const { origin, drop } = paint2;
    Object.assign(paint2, { origin: origin + x, drop: drop + y });
    draw3();
    Object.assign(paint2, { origin, drop });
  };
  var standsUp = ({ down, desk: left }, t, screen2) => {
    const togo = 1 - ease3(t, 0, STANDS_UP);
    const under = down * (1 - t / STANDS_UP) ** 2;
    if (left === void 0) return shifted(0, under, () => stand2("open"));
    const { head, place, desk: desk2 } = computerAt2(left.computer);
    const sinks = (HEIGHT2 - down) * (t / STANDS_UP) ** 2;
    const isBehind = left.computer > HOPPER2;
    shifted(0, down + sinks, () => {
      desk2.behind(screen2(left.shown));
      if (!isBehind) desk2.keys();
    });
    shifted((place.middle - 24 + movedAt(left)) * togo, Math.min(0, head - 28 + sinks) + under, () => stand2("open", 3 * togo));
    if (isBehind) shifted(0, down + sinks, desk2.keys);
  };
  var smiles2 = (t, arms = 0, squash3 = 0) => stand2(t < 23 ? "happy" : "open", 0, arms, squash3);
  var hopsTwice2 = (t) => {
    const { up, squash: squash3 } = jumpAt2(t, 7);
    if (t >= SPARKS2[0] && t < SPARKS2[1]) {
      const u = (t - SPARKS2[0]) / (SPARKS2[1] - SPARKS2[0]);
      const spread = 1 - (1 - u) ** 2;
      const sparks = [[-20, -8, GOLD2], [-11, -15, GREEN2], [0, -18, PALE3], [11, -15, RED2], [20, -8, GOLD2]];
      sparks.forEach(([dx, dy, color]) => r2(23 + dx * spread, 28 + dy * spread, u > 0.7 ? 1 : 2, u > 0.7 ? 1 : 2, color));
    }
    paint2.drop -= up;
    smiles2(t, Math.min(4, up), Math.round(squash3));
  };
  var CHEER2 = {
    id: "done",
    title: "Finished",
    when: "Once an answer is done",
    mayBeNone: true,
    without: "He only smiles.",
    turns: [{ id: "hops", name: "Hops twice", lasts: JUMP2, still: 6, draw: hopsTwice2 }]
  };
  var letterZ2 = (x, y, isBig, first, last2) => {
    if (paint2.isCoarse) return first <= Math.min(last2, isBig ? 3 : 2) ? put2(x, y, 4, 8, signed(LINE3, isBig ? "Z" : "z")) : void 0;
    const rows2 = isBig ? ["####", "..#.", ".#..", "####"] : ["###", ".#.", "###"];
    rows2.forEach((row2, j) => {
      if (j < first || j > last2) return;
      const from = row2.indexOf("#");
      r2(x + from * 2, y + j * 2, (row2.lastIndexOf("#") - from + 1) * 2, 2, LINE3);
    });
  };
  var littleScreen2 = (x, y, kind, t) => {
    const back = kind === 0 ? BLACK4 : kind === 1 ? PAPER2 : "#26343c";
    const last2 = Math.floor(t / 14);
    const lines = (many, line3) => times2(many, (j) => {
      const i = last2 + j;
      const indent = kind === 0 && i % 3 === 0 ? 2 : kind === 2 ? pick3([0, 2, 2, 4, 2], i) : 0;
      const whole3 = Math.min(12 - indent, pick3([9, 6, 11, 4, 8, 10, 5], i));
      line3(i, j, indent, j === many - 1 ? Math.min(whole3, t % 14 * 1.1) : whole3);
    });
    r2(x, y, 14, 11, back);
    lines(4, (i, j, indent, long) => {
      const color = kind === 0 ? TERM_GREEN4 : kind === 1 ? i % 4 === 0 ? CLAY2 : LINE3 : pick3([BLUE2, PALE3, GOLD2, MINT2, PALE3], i);
      if (kind === 0 && i % 3 === 0) r2(x + 1, y + 1 + j * 2.5, 1, 1, GOLD2);
      r2(x + 1 + indent, y + 1 + j * 2.5, long, 1, color);
    });
  };
  var coarseHelper = (helper, { color, worn: on }) => {
    const { id, age, cut, drop: down = 0, stride = 0, isBlinking = false, reads: reads3 } = helper;
    const toStep4 = (n) => STEP * Math.round(n / STEP);
    const under = toStep4(Math.max(0, down));
    paint2.drop = under;
    const frame3 = on === void 0 ? GRAY2 : color;
    if (isCut2(helper)) return coarselyGaveOut(helper.leaving ?? 0, cut === "failed", color, frame3, isBlinking, on);
    const leaving = cut === void 0 && reads3 === void 0 ? helper.leaving : void 0;
    const { ey, isNodding: isNodding3 } = reads3 === void 0 ? { ey: 0, isNodding: false } : attends2(reads3);
    const isDone = leaving !== void 0;
    const t = age + id * 13;
    const isUp = reads3 === void 0 && (t % 26 >= 19 || Math.floor(t / 2) % 2 === 0);
    const holds3 = reads3 !== void 0 && isHolding2(reads3);
    coarseLaptop(frame3, holds3 ? "#3a4742" : PAPER2, reads3?.how === "face" ? (x, y, w, h) => coarseFace(x, y, w, h, reads3) : void 0);
    if (isDone && leaving >= SPARKS2[0] && leaving < SPARKS2[1] - 1) {
      const u = (leaving - SPARKS2[0]) / (SPARKS2[1] - 1 - SPARKS2[0]);
      const spread = 1 - (1 - u) ** 2;
      [[-1, -4, 20, 12], [7, 7, 6, 1], [13, 17, 20, 12]].forEach(([x, x2, y, y2]) => r2(1 + 2 * Math.round((x + (x2 - x) * spread - 1) / 2), toStep4(y + (y2 - y) * spread), 2, STEP, GOLD2));
    }
    paint2.drop = under - toStep4(jumpAt2(leaving ?? 0, 2 * STEP).up);
    const top = MINI_TOP + (isNodding3 ? STEP : 0);
    coarseMini(top, color, on, isDone, stride);
    const { length } = paint2.parts;
    if (!isDone) coarseHand(isUp ? 1 : 0);
    Object.assign(clicked2, { arm: isDone ? [] : [length], sew: void 0, face: void 0 });
    if (holds3) coarsePage(reads3);
    if (clicked2.mini?.(id) === true) return;
    coarseEyes(top, isDone ? "happy" : isBlinking && !isNodding3 ? "shut" : "open", ey < 0 && under === 0 ? 1 : 0);
  };
  var helperAt2 = (left, his2, helper, known3, tiny) => {
    paint2.origin = paint2.isCoarse ? his2 + 4 * Math.round((left + INSET2 - his2) / 4) - 1 : left + INSET2;
    if (paint2.isCoarse) return coarseHelper(helper, known3);
    const { color, worn: on } = known3;
    const { id, age, cut, drop: down = 0, stride = 0, isBlinking, reads: reads3 } = helper;
    const leaving = cut === void 0 && reads3 === void 0 ? helper.leaving : void 0;
    const { ey, isNodding: isNodding3 } = reads3 === void 0 ? { ey: 0, isNodding: false } : attends2(reads3);
    const holds3 = reads3 !== void 0 && isHolding2(reads3);
    paint2.drop = down;
    const sitting = () => tiny.forEach((one) => tinyAt2(one, hatOf5(one.id)));
    if (isCut2(helper)) {
      gaveOut2(helper.leaving ?? 0, cut === "failed", color, isBlinking === true, on);
      return sitting();
    }
    const t = age + id * 13;
    const isDone = leaving !== void 0;
    const isDown = !isDone && reads3 === void 0 && t % 26 < 19 && Math.floor(t / 2) % 2 === 1;
    const { up, squash: squash3 } = jumpAt2(leaving ?? 0, 4);
    const give = Math.round(squash3);
    const top = 37 + (isDown || isNodding3 ? 1 : 0) + give;
    r2(17, 32, 16, 13, on === void 0 ? GRAY2 : color);
    littleScreen2(18, 33, id % 3, t);
    sitting();
    if (reads3?.how === "face") hisFace2(18, 33, reads3);
    if (holds3) heldPage2(reads3);
    r2(14, 45, 20, 2, PALE3);
    r2(14, 47, 20, 1, GRAY2);
    if (isDone && leaving >= SPARKS2[0] && leaving < SPARKS2[1] - 1) {
      const u = (leaving - SPARKS2[0]) / (SPARKS2[1] - 1 - SPARKS2[0]);
      const spread = 1 - (1 - u) ** 2;
      const size = u > 0.6 ? 0.5 : 1;
      [[-6, -4], [0, -7], [6, -4]].forEach(([dx, dy]) => put2(7 + Math.round(dx * spread * 2) / 2, 30 + Math.round(dy * spread * 2) / 2, size, size, GOLD2));
    }
    paint2.drop = down - up;
    miniLegs2(0, stride);
    const pieces = (draw3) => {
      const { length } = paint2.parts;
      draw3();
      return paint2.parts.slice(length).map((_, i) => length + i);
    };
    const [leftAt, rightAt] = [top + (isDone ? 2 : 4), top + (isDone || holds3 ? 2 : 4)];
    r2(0, leftAt, 2, 2, CLAY2);
    on?.arm(0, leftAt, false);
    const arm = pieces(() => {
      r2(12, rightAt, 2, 2, CLAY2);
      on?.arm(13, rightAt, true);
    });
    on?.side(0, leftAt + 2, top + 5, false);
    on?.side(13, rightAt + 2, top + 5, true);
    r2(1, top, 12, 46 - top, CLAY2);
    if (on === void 0) ownHat2(1, top, color);
    else on.body(1, top, 46);
    const grip = Math.round(isDown ? 43 : holds3 ? holdsAt2(reads3) : 41);
    const hold2 = pieces(() => {
      if (isDone) return;
      r2(13, grip, 2, 2, HAND2);
      on?.arm(13, grip, true);
    });
    Object.assign(clicked2, { arm: [...arm, ...hold2], sew: (by) => on?.side(13, rightAt + 2 - by, top + 5, true), face: on?.face });
    if (clicked2.mini?.(id) === true) return;
    on?.face(4, top + 2 + (isDone || isNodding3 ? 0 : ey));
    miniEyes2().forEach((q3) => {
      if (isDone) {
        r2(q3 - 1, top + 3, 1, 1, INK2);
        r2(q3, top + 2, 1, 1, INK2);
        r2(q3 + 1, top + 3, 1, 1, INK2);
      } else if (isBlinking === true || isNodding3) r2(q3 - 1, top + 3, 2, 1, INK2);
      else r2(q3, top + 2 + ey, 1, 2, INK2);
    });
  };
  var isSitting = (scene3) => scene3 === "think" || scene3 === "pause" || scene3 === "lost" || scene3 === "shielded";
  var isAtComputer = (scene3) => isSitting(scene3) || scene3 === "nap" || isScreenAct2(scene3);
  var isScreenAct2 = (scene3) => Object.hasOwn(SCREENS2, scene3);
  var everyAgent2 = ({ helpers, tiny = [] }) => {
    const others = tiny.filter((one) => !helpers.some(({ id }) => id === one.id));
    return [...helpers.flatMap((helper) => [helper, ...others.filter(({ of: of3 }) => of3 === helper.id)]), ...others.filter(({ of: of3 }) => !helpers.some(({ id }) => id === of3))];
  };
  var ALONE2 = { helpers: [], room: 0 };
  var WAKES_AT2 = 9;
  var NODS_OFF = 2;
  var letGoAsleep = (t, aloft) => Math.max(0, Math.min(1, (t - NODS_OFF) / FALLS2, aloft));
  var foldedAway = (scene3, t, { arriving, phone: rings2, press: press3, planes = [], leaving = 0, cap: cap3 = 0 }, isOnRight) => {
    if (planes.length > 0 && !isOnRight) return Math.max(...planes.map((one) => during3(one.t, 0, 9, 1.2)));
    if (arriving !== void 0 && arriving.up === void 0) return 1;
    if (rings2 !== void 0) return during3(rings2.t, 0, PHONE_LASTS, 2) * (1 - rings2.gone);
    if (scene3 === "compact") return ease3(press3?.up ?? 1, 0, 0.3);
    return scene3 === "nap" || scene3 === "flop" || scene3 === "spent" || scene3 === "sleep" && cap3 > 0 ? ease3(t, 2, 5) * (1 - leaving) : 0;
  };
  var frame2 = (scene3, t, computer3, shown, crew = ALONE2, down = 0, idle2, isBlinking = false, between3 = {}) => {
    paint2.isBlinking = isBlinking;
    paint2.parts = [];
    const { helpers, room, isOnRight = false } = crew;
    const { cover, aloft = 1, isResting = false, leaving = 0, off = 0, cap: cap3 = 1, cocoa = 1, show: show3, planes = [], rung, guests = [{}, {}] } = between3;
    const his2 = isOnRight ? 0 : room * HELPER_WIDTH2;
    paint2.toMinis = isOnRight ? 3 : -3;
    const isBeside = ({ place: place2, isHidden }) => place2 <= room - 1 && isHidden !== true;
    helpers.filter(isBeside).forEach((helper) => helperAt2(isOnRight ? WIDTH2 + helper.place * HELPER_WIDTH2 : his2 - (helper.place + 1) * HELPER_WIDTH2, his2, helper, knownBy2(crew, helper.id), (crew.tiny ?? []).filter(({ of: of3 }) => of3 === helper.id)));
    paint2.origin = his2 + LEFT2;
    if (between3.trying !== void 0) beside2(between3.trying);
    paint2.drop = down;
    dress2(between3.outfit, between3.cap);
    const note4 = paint2.isCoarse && between3.note !== void 0 ? { ...between3.note, on: between3.note.on * (1 - foldedAway(scene3, t, between3, isOnRight)) } : between3.note;
    const [notes, noteAt] = [attendsTo(note4, !isAtComputer(scene3) ? 4 : computerAt2(computer3).front < 16 ? 5 : 7), isAtComputer(scene3) ? 10 : 8];
    if (note4 !== void 0) stick(note4, noteAt);
    const resting = (x, y, w, h, what) => what === void 0 ? blank2(x, y, w, h, t) : what.act === "shield" ? shield(x, y, w, h, scene3 === "shielded" ? t : SHIELD_IS_UP, leaving, () => resting(x, y, w, h, what.before)) : what.act === "zeds" ? zeds2(x, y, w, h, what.t) : what.act === "plan" ? blueprint(x, y, w, h, what.t) : what.act === "lock" ? padlock(x, y, w, h, what.t) : SCREENS2[what.act](x, y, w, h, restOf4(what), crew, t, what.way, what.red);
    const covering = (now) => (x, y, w, h) => {
      if (cover === void 0) now(x, y, w, h);
      else {
        const edge4 = y + Math.round(h * cover.by);
        within2(x, edge4, x + w, y + h, () => resting(x, y, w, h, cover.from));
        within2(x, y, x + w, edge4, () => now(x, y, w, h));
      }
      if (show3 !== void 0 && staged?.screen !== void 0) {
        const edge4 = y + Math.round(h * (show3.isOver === true ? 1 - show3.over : show3.over));
        within2(x, show3.isOver === true ? edge4 : y, x + w, show3.isOver === true ? y + h : edge4, staged.screen);
      }
      if (off > 0) goesOff2(x, y, w, h, off);
    };
    const hisBeat = show3?.keys ?? between3.beat;
    const staged = show3 && stage2(show3, computerAt2(computer3).place, computer3 === HOPPER2 && isFromRight2(hisBeat ?? 0), (id) => knownBy2(crew, id));
    const attending = ({ ex, ey, isAside: aside, look, lift: lift3, low }) => ({ ex, ey, aside, look, lift: lift3, low, hands: show3?.keys === void 0 ? "still" : "type" });
    const isCalled = helpers.some((helper) => isCut2(helper) && isBeside(helper) && isIn3(helper.leaving ?? 0, ...NOTICED2));
    const { place, desk: desk2 } = computerAt2(computer3);
    const sits = (pose) => {
      if (between3.mouse === void 0) return computerAt2(computer3).draw(pose);
      const { screen: screen2, low = [0, 0] } = pose;
      atMouse(between3.mouse, { computer: computer3, glass: place.glass, behind: () => desk2.behind(screen2), desk: desk2, low, watch: (left, y) => watch2(left, y, pose) }, shown === void 0 ? 0 : isScreenAct2(scene3) ? shown.t : restOf4(shown));
    };
    const moved = (beat) => movedAt({ computer: computer3, mouse: between3.mouse, beat });
    const hangs = (beat) => moved(beat) - besideHat(moved(beat), moved(beat) + place.middle - 12, computerAt2(computer3).head);
    const thoughtAt = (beat, at5, size) => thought2(hangs(beat), computerAt2(computer3).head, at5, size);
    const silly = between3.silly && SILLIES2[between3.silly.which];
    const { t: into2 = 0, into: still = 1 } = between3.silly ?? {};
    const free = (silly?.takesBoth?.(into2) ?? 0) * still;
    const letsGo3 = Math.max(free, staged?.both ?? 0);
    const { lid: hisLid, drops, clock: clockAt } = computerAt2(computer3).bed(isFromRight2(hisBeat ?? 0));
    const sitsWithout = (draw3) => lettingGo(letsGo3, clockAt < 0 ? BESIDE_HIM : drops, draw3, hisLid === void 0 ? void 0 : [4, 41]);
    const daft = (ex, ey) => {
      const { dip = 0, lean = 0, turned = 0, arms = [0, 0], feet = [0, 0], offKeys = 0, ex: x = ex, ey: y = ey, look = "open" } = silly?.pose(into2) ?? {};
      const back = (from, to) => from + (to - from) * still;
      return { dip: dip * still, lean: lean * still, turned: turned * still, arms: [arms[0] * still, arms[1] * still], feet, offKeys: offKeys * still, ex: back(ex, x), ey: back(ey, y), look: still < 0.5 ? "open" : look };
    };
    paint2.lean = 0;
    const isNews = between3.leftOn?.news !== void 0;
    const locked = shown?.act === "lock" ? shown.t : void 0;
    const minds2 = notes !== void 0 ? void 0 : locked !== void 0 && (scene3 === "lost" || scene3 === "think") ? atLock(locked) : between3.trying?.minds;
    const minding = minds2 && { aside: false, ex: minds2.ex, ey: minds2.ey, look: minds2.look };
    const heeds = (draw3) => {
      if (minds2 === void 0) return draw3();
      const { dip, raised } = paint2;
      Object.assign(paint2, { dip: dip + minds2.dip, raised: [raised[0] + minds2.arms, raised[1] + minds2.arms] });
      draw3();
      Object.assign(paint2, { dip, raised });
    };
    if (notes !== void 0 && !isAtComputer(scene3)) standsWith(notes);
    else if (isSitting(scene3)) {
      const beat = hisBeat ?? 0;
      const stares = scene3 === "shielded" ? facing(t, leaving) : void 0;
      const { dip, lean, turned, arms, offKeys, ex, ey, look } = daft(0, 0);
      if (silly !== void 0) Object.assign(paint2, { dip, lean, turned: Math.round(turned), raised: arms });
      if (stares !== void 0) Object.assign(paint2, { lean: stares.lean, shrug: stares.shrug });
      const isPressing = locked !== void 0 && scene3 === "lost" && isTryingKey(locked);
      sitsWithout(() => heeds(() => sits({
        t,
        beat,
        hands: "still",
        // He sits turned a little toward his screen, so any further and an eye would be off his face.
        ...silly !== void 0 && { ex: Math.min(2, ex), ey, look, low: [14 * offKeys, 14 * offKeys] },
        aside: isCalled,
        isPressing: isPressing || off > 0 && off < 0.4,
        isThinking: scene3 === "think",
        screen: covering((x, y, w, h) => resting(x, y, w, h, shown)),
        ...stares && { ex: stares.ex, ey: stares.ey, look: stares.look },
        ...notes && { ex: notes.isSquinting ? 1 : notes.ex, ey: notes.isSquinting ? -2 : notes.ey, look: notes.look, low: [14 * notes.hands, 14 * notes.hands], lift: notes.lift ?? 0 },
        ...minding,
        ...staged && attending(staged)
      })));
      Object.assign(paint2, { dip: 0, turned: 0, raised: [0, 0], shrug: 0 });
      if (silly !== void 0) silly.draw(into2, { x: hangs(beat), y: computerAt2(computer3).head, size: aloft, front: computerAt2(computer3).front, into: still, plain: t, until: place.glass[0] - 2 });
      else if (scene3 === "think") thoughtAt(beat, t, aloft);
    } else if (isScreenAct2(scene3)) {
      const tries = scene3 === "stuck" ? trying2(t, shown?.t ?? t, leaving) : void 0;
      paint2.lean += tries?.lean ?? 0;
      paint2.shrug = tries?.shrug ?? 0;
      const isTyping2 = scene3 === "mouse" && computer3 !== HOPPER2 && isTypingAt(shown?.way ?? 0, shown?.t ?? 0);
      sitsWithout(() => heeds(() => sits({
        t,
        beat: isTyping2 ? shown?.t ?? 0 : hisBeat ?? t,
        hands: isResting ? "still" : isTyping2 ? "type" : handsFor2(scene3),
        isPressing: off > 0 && off < 0.4,
        ex: tries?.ex,
        look: tries?.look,
        aside: isCalled || scene3 === "team" && helpers.some(isBeside) && t % 70 > 44,
        screen: covering((x, y, w, h) => shown?.act === "plan" ? blueprint(x, y, w, h, shown.t) : SCREENS2[scene3](x, y, w, h, shown?.t ?? t, crew, void 0, shown?.way, shown?.red)),
        ...minding,
        ...staged && attending(staged)
      })));
      paint2.shrug = 0;
    } else if (scene3 === "ponder") {
      const looks = t % 60 < 34 ? 2 : -1;
      if (silly === void 0) {
        him4(between3.phone !== void 0 ? looksAt(between3.phone.t) : minds2 === void 0 ? { ex: looks, ey: -1 } : { ex: minds2.ex, ey: minds2.ey, look: minds2.look, squash: minds2.dip, left: minds2.arms, right: minds2.arms });
        thought2(-besideHat(0, 12, 28), 28, t, aloft);
      } else {
        const { dip, lean, turned, arms, feet, ex, ey, look } = daft(looks, -1);
        const pose = { squash: dip, lean, left: arms[0], right: arms[1], ex, ey, look, feet: [feet[0], feet[1], feet[0], feet[1]] };
        lettingGo(free, BESIDE_HIM, () => Math.round(turned) === 0 ? him4(pose) : turning2(turned, pose));
        silly.draw(into2, { x: -besideHat(0, 12, 28), y: 28, size: aloft, front: 16, into: still, plain: t });
      }
    } else if (scene3 === "done") {
      ;
      (CHEER2.turns[between3.cheer ?? 0]?.draw ?? smiles2)(t);
    } else if (scene3 === "sleep") {
      const breath = t % 30 < 15 ? 0 : 1;
      lettingGo(letGoAsleep(t, aloft), BESIDE_HIM, () => {
        legs2(12, 44);
        stub2(8, 36);
        stub2(35, 36, true);
        body2(12, 28 + breath, 16 - breath);
        eyes2(isNews ? 19 : 16, 32 + breath, isNews || (rung ?? 0) > WAKES_AT2 ? "open" : "shut", 14);
        nightcap2(28 + breath, between3.cap ?? 0);
      });
      [0, 20, 40].forEach((offset) => {
        const u = (t + offset) % 60;
        const rows2 = u < 18 ? 3 : 4;
        if (u < 46 && u <= t) letterZ2(42 + u * 0.46, 20 - u * 0.42, u >= 18, rows2 - Math.min(46 - u, Math.ceil(rows2 * aloft)), u);
      });
    } else if (scene3 === "spent") goodnight2(t, cap3, cocoa, leaving, (rung ?? 0) > WAKES_AT2);
    else if (scene3 === "nap") {
      const page6 = shown?.act === "zeds" ? shown.t : STILL_PAGE2;
      const { bed, desk: desk3, place: place2 } = computerAt2(computer3);
      napping2(bed(isFromRight2(hisBeat ?? 0)), desk3, place2.glass[0], covering((x, y, w, h) => zeds2(x, y, w, h, page6)), { t, rung, leaving }, between3.clock);
    } else if (scene3 === "flop") flopped2({ t, rung, leaving });
    else if (scene3 === "bar") atTheBar2({ t, rung, leaving }, guests, between3.clock);
    else if (between3.arriving?.up !== void 0) {
      standsUp(between3.arriving.up, between3.arriving.t, (left) => (x, y, w, h) => left === void 0 || left.act === "zeds" || left.act === "plan" || left.act === "lock" || left.act === "shield" ? resting(x, y, w, h, left) : SCREENS2[left.act](x, y, w, h, left.t, crew, void 0, left.way, left.red));
    } else if (between3.arriving !== void 0) arrive3(between3.arriving.which, between3.arriving.t);
    else if (scene3 === "compact") compacting2(between3.press ?? { n: Math.floor(t / ROUND4), p: t % ROUND4, up: 1, sat: 1 }, batchLine2, isCalled);
    else {
      const passing = idle2 === void 0 ? void 0 : IDLES2[idle2.which];
      const { over, how } = between3.leftOn ?? {};
      const isGlad = over !== void 0 && over > 5 && how === "completed";
      if (passing === void 0 || idle2 === void 0) stand2(isGlad ? "happy" : "open", isCalled ? paint2.toMinis : isGlad ? 1 : over !== void 0 || isNews ? 3 : 0);
      else {
        paint2.into = idle2.into ?? 1;
        passing.draw(idle2.t, Math.min(idle2.free ?? 0, his2));
        paint2.into = 1;
      }
    }
    paint2.lean = 0;
    if (staged?.thought !== void 0) thoughtAt(hisBeat ?? 0, staged.thought.t, staged.thought.size);
    sew2();
    if (note4 !== void 0) holdNote(note4, noteAt);
    if (between3.leftOn !== void 0) leftOn2(between3.leftOn);
    if (between3.phone !== void 0) phone(between3.phone.t, between3.phone.gone);
    if (between3.clock !== void 0 && (scene3 === "flop" || scene3 === "spent" || scene3 === "sleep")) clock2(between3.clock);
    staged?.front?.();
    if (planes.length > 0) {
      paint2.origin = paint2.drop = 0;
      within2(0, 0, room * HELPER_WIDTH2 + WIDTH2, HEIGHT2, () => planes.forEach((plane3) => flying2(plane3, plane3.place ?? helpers.find(({ id }) => id === plane3.to)?.place ?? 0, room, isOnRight)));
    }
    if (paint2.isCoarse && between3.arriving === void 0) paint2.parts = makingWay(paint2.parts);
    return paint2.parts;
  };

  // src/gesture-art/props.ts
  function him5(pose) {
    const start = paint2.parts.length;
    him4(pose);
    let head = false;
    for (let i = start; i < paint2.parts.length; i++) {
      const part = paint2.parts[i];
      if (part[2] === 24 && part[4] === CLAY2) head = true;
      if (head) costume.add(part);
    }
  }
  var ink3 = "#14272b";
  var pine = "#395953";
  var mint = "#73dbb1";
  var cream = "#fff3c9";
  var rust = "#be6541";
  var red = "#f4645f";
  var blue = "#70b8f6";
  var sky = "#a7def4";
  var plum = "#795693";
  var lilac = "#d9bbff";
  var teal = "#237764";
  var { PI, sin, cos, round, abs } = Math;
  var unit = (n) => Math.min(1, Math.max(0, n));
  var p = (t, a, b) => unit((t - a) / (b - a));
  var bump5 = (t, a, b) => sin(PI * p(t, a, b));
  var hold = (t, a, b, c, d) => ease3(t, a, b) * (1 - ease3(t, c, d));
  var arc7 = (u) => 4 * u * (1 - u);
  var mix12 = (x, y, u) => x + (y - x) * u;
  function box(x, y, w, h, c) {
    const l = half5(x), top = half5(y);
    put2(l, top, half5(x + w) - l, half5(y + h) - top, c);
  }
  function panel(x, y, w, h, c, r3 = 1) {
    box(x + r3, y, w - 2 * r3, h, c);
    box(x, y + r3, w, h - 2 * r3, c);
  }
  function line(x, y, u, v, c, w = 1.5) {
    const n = Math.max(1, Math.ceil(Math.max(abs(u - x), abs(v - y))));
    for (let i = 0; i <= n; i++) box(mix12(x, u, i / n) - w / 2, mix12(y, v, i / n) - w / 2, w, w, c);
  }
  function disc(x, y, r3, c) {
    for (let i = -r3; i < r3; i++) {
      const a = Math.sqrt(r3 * r3 - (i + 0.5) ** 2);
      box(x - a, y + i, 2 * a, 1, c);
    }
  }
  function glint(x, y, v, c = GOLD2) {
    if (v < 0.12) return;
    box(x - 3 * v, y - 0.5, 6 * v, 1, c);
    box(x - 0.5, y - 3 * v, 1, 6 * v, c);
    if (v > 0.74) box(x - 1, y - 1, 2, 2, cream);
  }
  function burst(x, y, u, c = GOLD2) {
    if (u <= 0 || u >= 1) return;
    for (let i = 0; i < 7; i++) {
      const a = i * 2 * PI / 7 + 0.6, l = 4 + 10 * (1 - (1 - u) ** 3);
      glint(x + l * cos(a), y + l * sin(a) + 6 * u * u, sin(PI * u) * (i % 2 ? 0.6 : 1), i % 2 ? cream : c);
    }
  }
  function sprite(x, y, rows2, colors, angle = 0, k = 1) {
    const a = cos(angle), b = sin(angle), w = rows2[0].length, h = rows2.length;
    const rx = Math.ceil((abs(a) * w + abs(b) * h) * k / 2), ry = Math.ceil((abs(b) * w + abs(a) * h) * k / 2);
    for (let j = -ry; j < ry; j++) {
      let run2 = "", start = -rx;
      for (let i = -rx; i <= rx; i++) {
        const v = Math.floor((a * (j + 0.5) - b * (i + 0.5)) / k + h / 2);
        const u = Math.floor((b * (j + 0.5) + a * (i + 0.5)) / k + w / 2);
        const key3 = i === rx ? "" : rows2[v]?.[u] ?? "";
        if (key3 === run2) continue;
        if (colors[run2]) box(x + start, y + j, i - start, 1, colors[run2]);
        run2 = key3;
        start = i;
      }
    }
  }
  function screen(x = 44, y = 10, w = 34, h = 28, face2 = ink3) {
    box(x + w / 2 - 3, y + h, 6, 48 - y - h, GRAY2);
    box(x + w / 2 - 10, 45, 20, 3, PALE3);
    box(x, y, w, h, GRAY2);
    box(x + 2, y + 2, w - 4, h - 5, face2);
    box(x + w - 6, y + h - 2, 3, 1, mint);
  }
  function rows(x, y, n, w, accent = blue) {
    for (let i = 0; i < n; i++) {
      const end = w - 3 * i % 7;
      box(x, y + 3 * i, end, 1.5, i % 3 === 0 ? accent : GRAY2);
    }
  }
  function card(x, y, w = 15, h = 12, accent = teal) {
    box(x, y, w, h, PALE3);
    box(x, y, w - 1, h - 1, PAPER2);
    rows(x + 2, y + 2, Math.max(1, Math.floor((h - 3) / 3)), w - 4, accent);
  }
  function letter3(x, y, c) {
    box(x, y, 15, 10, c);
    box(x + 1, y + 1, 13, 8, PAPER2);
    line(x + 1, y + 1, x + 7, y + 5, c, 1.5);
    line(x + 7, y + 5, x + 14, y + 1, c, 1.5);
    box(x + 6, y + 4, 3, 3, c);
  }
  function mini(x, y, hat5 = GOLD2, blink3 = false, stride = 0) {
    box(x - 6, y - 9, 12, 8, CLAY2);
    box(x - 8, y - 5, 16, 2, CLAY2);
    for (let i = 0; i < 4; i++) box(x + [-5, -3, 2, 4][i], y - 1, 1, 3 - (i % 2 ? Math.max(0, stride) : Math.max(0, -stride)), CLAY2);
    for (const dx of [-4, 3]) box(x + dx, y - 6, blink3 ? 2 : 1, blink3 ? 1 : 2, INK2);
    box(x - 5, y - 10, 10, 1.5, hat5);
    box(x - 3, y - 12.5, 6, 3, hat5);
  }
  function loop3(x, y, w = 1, h = 1, c = violet) {
    for (const bit of ribbon) box(x + bit.x * w, y + (bit.y + 5) * h, bit.w * w, h, c);
  }
  function zed(x, y, k = 1) {
    for (let i = 0; i < 5; i++) box(x + (4 - i) * k, y + i * k, k, k, GRAY2);
    box(x, y, 5 * k, k, PALE3);
    box(x, y + 4 * k, 5 * k, k, PALE3);
  }

  // src/guest-art.ts
  var accents = {
    agy: "#8edab6",
    claude: "#ffac75",
    codex: "#87e5cb",
    dsh: "#659fff",
    opencode: "#e1d8ca",
    grok: "#bdc5d2",
    gemini: "#cda3ff",
    copilot: "#f1a5ce",
    cursor: "#f2cf76",
    agent: "#9fcad9"
  };
  var PI2 = Math.PI;
  var q = half5;
  var mix13 = (a, b, p2) => a + (b - a) * p2;
  var bump6 = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(PI2 * (t - a) / (b - a));
  var win = (t, a, b, c, d) => ease3(t, a, b) * (1 - ease3(t, c, d));
  var slate = "#435361";
  var darkSlate = "#26313b";
  var lightSlate = "#7c909e";
  var screenBg = "#11161d";
  var mint2 = "#60db9d";
  var sun = "#ffc75d";
  var glow = "#ffedaa";
  var coral = "#e67356";
  var sky2 = "#72cfee";
  function box2(x, y, w, h, color) {
    let a = q(x), b = q(y), z = q(x + w), last2 = Math.min(48, q(y + h));
    if (paint2.window) {
      a = Math.max(a, paint2.window.left);
      b = Math.max(b, paint2.window.top);
      z = Math.min(z, paint2.window.right);
      last2 = Math.min(last2, paint2.window.bottom);
    }
    if (z > a && last2 > b) paint2.parts.push([a, b, z - a, last2 - b, color]);
  }
  function sparkle(x, y, v, color) {
    if (v < 0.16) return;
    const n = q(3 * v);
    box2(x - n, y - 0.5, n * 2, 1, color);
    box2(x - 0.5, y - n, 1, n * 2, color);
    if (v > 0.65) box2(x - 1, y - 1, 2, 2, glow);
  }
  var HEART_SM = [".#.#.", "#####", "#####", ".###.", "..#.."];
  var HEART_LG = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  function pixelHeart(cx, cy, big, color, shine) {
    const rows2 = big ? HEART_LG : HEART_SM;
    const x0 = q(cx - rows2[0].length / 2);
    const y0 = q(cy - rows2.length / 2);
    for (let j = 0; j < rows2.length; j++) {
      const row2 = rows2[j];
      for (let i = 0; i < row2.length; i++) {
        if (row2[i] === "#") box2(x0 + i, y0 + j, 1, 1, color);
      }
    }
    box2(x0 + 1, y0 + 1, 1, 1, shine);
  }
  function miniAllyClawd(x, y, lean, happy, blush2, armLift) {
    const bx = q(x + lean);
    const by = q(y);
    box2(bx + 1.5, by + 10, 1.5, 3, CLAY2);
    box2(bx + 4, by + 10, 1.5, 3, CLAY2);
    box2(bx + 9.5, by + 10, 1.5, 3, CLAY2);
    box2(bx + 12, by + 10, 1.5, 3, CLAY2);
    box2(bx - 2, by + 4.5 - armLift, 2.5, 2, HAND2);
    box2(bx + 14.5, by + 4.5 - armLift, 2.5, 2, HAND2);
    box2(bx, by, 15, 10, CLAY2);
    if (happy) {
      box2(bx + 2.5, by + 3.5, 1, 1, INK2);
      box2(bx + 3.5, by + 2.5, 1.5, 1, INK2);
      box2(bx + 5, by + 3.5, 1, 1, INK2);
      box2(bx + 8.5, by + 3.5, 1, 1, INK2);
      box2(bx + 9.5, by + 2.5, 1.5, 1, INK2);
      box2(bx + 11, by + 3.5, 1, 1, INK2);
    } else {
      box2(bx + 3, by + 3, 2, 2.5, INK2);
      box2(bx + 9, by + 3, 2, 2.5, INK2);
    }
    if (blush2) {
      box2(bx + 1, by + 5.5, 2, 1.5, "#ff8fab");
      box2(bx + 11.5, by + 5.5, 2, 1.5, "#ff8fab");
    }
  }
  function drawNuzzle(t, ink4) {
    const arrive5 = ease3(t, 0.06, 0.82);
    const depart = ease3(t, 2.82, 3.68);
    const cuddled = win(t, 0.78, 1, 2.55, 2.82);
    const sway = cuddled * Math.sin((t - 0.85) * 9);
    const hopIn = t < 0.85 ? Math.max(0, Math.sin(arrive5 * Math.PI * 2)) * 5 : 0;
    const hopTogether = bump6(t, 2.55, 2.9) * 3.5;
    const hopOut = t > 2.82 && t < 3.7 ? Math.max(0, Math.sin(depart * Math.PI * 2)) * 5.5 : 0;
    const mainLean = Math.round(cuddled * (2 + 0.6 * sway));
    const happy = t >= 0.75 && t <= 3.55;
    const mainHop = Math.round(hopTogether);
    paint2.drop = -mainHop;
    paint2.isBlinking = t > 3.65 && t < 3.8;
    him5({
      look: happy ? "happy" : "open",
      ex: 2,
      ey: cuddled > 0.2 ? 0 : -1,
      lean: mainLean,
      squash: Math.round(1.5 * bump6(t, 0.78, 1.05)),
      left: hopTogether > 0.4 ? 4 : cuddled > 0.4 ? 1 : 0,
      right: hopTogether > 0.4 ? 5 : cuddled > 0.4 ? 2 : 0
    });
    if (cuddled > 0.35) {
      box2(15 + mainLean, 36.5 - mainHop, 2.5, 1.5, "#ff8fab");
      box2(31 + mainLean, 36.5 - mainHop, 2.5, 1.5, "#ff8fab");
    }
    paint2.drop = 0;
    if (t < 3.72) {
      const miniX = t < 2.82 ? mix13(84, 39.5, arrive5) : mix13(39.5, 84, depart);
      const miniY = 35 - hopIn - hopTogether - hopOut;
      const miniLean = -cuddled * (2.2 - 0.6 * sway);
      const armLift = hopTogether > 0.4 ? 2.5 : cuddled > 0.4 ? 1 : 0;
      within2(0, 0, 82, 48, () => {
        miniAllyClawd(miniX, miniY, miniLean, happy, cuddled > 0.35, armLift);
        badge(miniX + miniLean, miniY, ink4);
      });
    }
    const hearts = [
      [0.95, 1.35, 39, false, "#ff5c8a"],
      [1.35, 1.45, 33, true, "#ff4d7d"],
      [1.78, 1.35, 45, false, "#ff8fab"],
      [2.45, 1.15, 38, true, "#ff5c8a"]
    ];
    for (const [start, span, hx, big, col] of hearts) {
      const p2 = (t - start) / span;
      if (p2 <= 0 || p2 >= 1) continue;
      const y = mix13(24, 6, ease3(p2, 0, 1));
      const drift = Math.sin(p2 * Math.PI * 2) * 2;
      within2(6, 2, 80, 46, () => {
        pixelHeart(hx + 7 + drift, y, big, col, "#fff0f5");
      });
    }
    if (t > 1 && t < 3.3) {
      sparkle(27, 15, bump6(t, 1.05, 1.85), sun);
      sparkle(51, 13, bump6(t, 1.5, 2.3), glow);
      sparkle(42, 9, bump6(t, 2.35, 3.15), sun);
    }
  }
  function drawPeek(t, ink4, ally) {
    const leanIn = win(t, 0.08, 0.72, 2.5, 2.88);
    const noticed = win(t, 1.92, 2.08, 2.55, 2.82);
    const caughtHop = bump6(t, 2.45, 2.78) * 3.5;
    const innocent = win(t, 2.75, 2.95, 3.55, 3.85);
    const scan = leanIn > 0.5 ? Math.sin((t - 0.7) * 6) : 0;
    r2(66, 40, 6, 4, slate);
    r2(63, 44, 12, 4, darkSlate);
    r2(59, 23, 21, 17, darkSlate);
    r2(60, 24, 19, 15, screenBg);
    const scroll2 = Math.floor(t * 4) % 4;
    within2(61, 25, 78, 38, () => {
      box2(62, 26 + scroll2 * 0.5, 9, 1.5, mint2);
      box2(62, 29.5 - scroll2 * 0.5, 13, 1.5, sky2);
      box2(62, 33 + scroll2 % 2 * 0.5, 10, 1.5, lightSlate);
      if (Math.floor(t * 6) % 2 === 0) box2(73, 33, 2, 2, sun);
    });
    const typingBob = noticed > 0.3 ? 0 : Math.floor(t * 10) % 2;
    const allyX = 44;
    const allyY = 35;
    const allyLean = noticed > 0.3 ? -1 : 1;
    if (ally) within2(0, 0, 82, 48, () => {
      const bx = q(allyX + allyLean);
      const by = q(allyY);
      box2(bx + 1.5, by + 10, 1.5, 3, CLAY2);
      box2(bx + 4, by + 10, 1.5, 3, CLAY2);
      box2(bx + 9.5, by + 10, 1.5, 3, CLAY2);
      box2(bx + 12, by + 10, 1.5, 3, CLAY2);
      box2(bx - 2, by + 4.5, 2.5, 2, HAND2);
      box2(bx + 14.5, by + 4.5 - typingBob, 2.5, 2, HAND2);
      box2(bx, by, 15, 10, CLAY2);
      badge(bx, by, ink4);
      const eyeShift = noticed > 0.3 ? -1 : 1.5;
      box2(bx + 3 + eyeShift, by + 3, 2, 2.5, INK2);
      box2(bx + 9 + eyeShift, by + 3, 2, 2.5, INK2);
    });
    if (leanIn > 0.55 && noticed < 0.25) {
      const qy = 14 + Math.round(Math.sin(t * 6));
      within2(6, 4, 80, 44, () => {
        box2(40, qy, 4, 1.5, sun);
        box2(43, qy + 1.5, 1.5, 2, sun);
        box2(41.5, qy + 3.5, 2, 1.5, sun);
        box2(41.5, qy + 6, 1.5, 1.5, glow);
      });
    }
    if (noticed > 0.25) {
      const ey = 21 - Math.round(noticed * 2);
      within2(6, 4, 80, 44, () => {
        box2(51, ey, 2, 5, coral);
        box2(51, ey + 6.5, 2, 2, sun);
      });
    }
    if (innocent > 0.2) {
      const ny = mix13(22, 12, ease3(t, 2.75, 3.6));
      within2(0, 4, 80, 44, () => {
        box2(3, ny + 4, 3, 2, sky2);
        box2(5, ny, 1.5, 5, sky2);
        box2(6.5, ny, 3, 1.5, glow);
      });
    }
    const mainLean = Math.round(leanIn * 4);
    paint2.drop = -Math.round(caughtHop);
    paint2.isBlinking = t > 3.68 && t < 3.82;
    him5({
      look: innocent > 0.3 ? "happy" : "open",
      ex: innocent > 0.2 ? -2 : 2,
      ey: leanIn > 0.4 ? Math.round(scan * 0.8) : 0,
      lean: mainLean,
      squash: Math.round(1.5 * bump6(t, 2.38, 2.58)),
      left: caughtHop > 0.5 ? 3 : 0,
      right: caughtHop > 0.5 ? 4 : leanIn > 0.4 ? 2 : 0
    });
    paint2.drop = 0;
  }
  function badge(x, y, color) {
    box2(x + 10, y - 1, 4, 2, color);
    box2(x + 11, y - 2, 2, 1, color);
  }
  function dispatch(t, ink4) {
    const send = ease3(t, 0.22, 1.25), lift3 = bump6(t, 0.08, 0.63);
    const catchIt = bump6(t, 1.13, 1.48);
    him5({ ex: 2, ey: send < 0.7 ? -1 : 0, lean: q(2 * lift3), right: q(5 * lift3), squash: q(2 * catchIt) });
    const x = 37 + send * 28, y = 34 - 16 * Math.sin(send * PI2) + send * 3;
    box2(59, 42, 17, 5, slate);
    box2(59, 40, 17, 2, ink4);
    within2(33, 4, 81, 42, () => {
      const top = y + ease3(t, 1.29, 1.62) * 11;
      box2(x, top, 10, 8, "#ffefd0");
      box2(x, top, 10, 2, ink4);
      box2(x + 2, top + 3, 6, 1, slate);
      box2(x + 2, top + 5, 4, 1, slate);
      if (send > 0.05 && send < 0.92) box2(x - 5, top + 4, 3, 1, ink4);
    });
    sparkle(68, 34, catchIt, sun);
  }
  function leave(t, ink4) {
    const wave5 = Math.max(0, Math.sin(t * PI2 * 4)) * win(t, 0, 0.18, 1.21, 1.44);
    const go = ease3(t, 1.04, 2.06), hop = Math.abs(Math.sin(go * 2 * PI2));
    him5({ look: "open", ex: 2, right: q(4 * wave5), lean: q(1.5 * wave5) });
    within2(36, 4, 82, 48, () => {
      const x = 48 + 36 * go, y = 35 - hop * 4;
      miniAllyClawd(x, y, 0, false, false, wave5 * 2.4);
      badge(x, y, ink4);
      if (go > 0.05 && go < 0.93) {
        box2(x - 6, 44, 2, 1, slate);
        box2(x - 10, 46, 3, 1, lightSlate);
      }
    });
  }
  function rescue(t, ink4) {
    const arrive5 = ease3(t, 0, 0.66), pat = bump6(t, 0.74, 1.28);
    const x = 80 - 22 * arrive5, y = 35 - 3 * Math.sin(arrive5 * PI2);
    const douse = ease3(t, 0.8, 1.5);
    him5({ ex: 2, ey: 1, lean: 1, right: q(2 * pat), squash: q(1.5 * pat) });
    box2(40, 36, 14, 11, darkSlate);
    box2(41, 37, 12, 8, screenBg);
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.25 + i / 3) % 1;
      const w = q(3 * (1 - u) * (1 - douse));
      box2(45 + Math.sin(u * 7 + i) * 2, 34 - u * 13, w, w, lightSlate);
    }
    within2(39, 6, 82, 48, () => {
      miniAllyClawd(x, y, -pat, false, false, pat * 2);
      badge(x - pat, y, ink4);
      const px = x - 8 - 4 * pat, py = y + 4 - 3 * pat;
      box2(px + 2, py - 1, 5, 2, slate);
      box2(px, py, 9, 7, "#fff4dd");
      box2(px + 2, py + 3, 5, 1, coral);
      box2(px + 4, py + 1, 1, 5, coral);
      if (t > 0.94) {
        box2(44, 40, 6, 1, ink4);
        box2(46.5, 38, 1, 5, ink4);
      }
    });
  }
  function drawEncounter(kind, t, provider) {
    const ink4 = provider ? accents[provider] : sky2;
    switch (kind) {
      case "peek":
        return drawPeek(t, ink4, !!provider);
      case "nuzzle":
        return drawNuzzle(t, ink4);
      case "dispatch":
        return dispatch(t, ink4);
      case "depart":
        return leave(t, ink4);
      case "rescue":
        return rescue(t, ink4);
    }
  }

  // src/command-art.ts
  var PI3 = Math.PI;
  var mix14 = (a, b, p2) => a + (b - a) * p2;
  var red2 = "#f65b53";
  var crimson = "#9e303c";
  var blush = "#ffadaa";
  var lemon = "#ffcc69";
  var ivory = "#fff0bc";
  var moss = "#527269";
  var sage = "#91a79c";
  var haze = "#b6c8bd";
  var aqua = "#60db9d";
  var emerald = "#238455";
  var sea = "#72cfee";
  var graphite = "#0e1012";
  var spr = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(PI3 * (t - a) / (b - a));
  var arc8 = (u) => 4 * u * (1 - u);
  var unit2 = (v) => Math.max(0, Math.min(1, v));
  var at3 = (t, a, b) => unit2((t - a) / (b - a));
  var windowOf = (t, a, b, c, d) => ease3(t, a, b) * (1 - ease3(t, c, d));
  var easeOut = (v) => 1 - (1 - v) ** 3;
  var xr = half5;
  function box3(x, y, w, h, c) {
    const a = xr(x), b = xr(y), z = xr(x + w), last2 = Math.min(48, xr(y + h));
    if (z > a && last2 > b) paint2.parts.push([a, b, z - a, last2 - b, c]);
  }
  function twinkle3(x, y, p2, c) {
    if (p2 < 0.15) return;
    const l = xr(3 * p2);
    box3(x - l, y - 0.5, 2 * l, 1, c);
    box3(x - 0.5, y - l, 1, 2 * l, c);
    if (p2 > 0.78) box3(x - 1, y - 1, 2, 2, ivory);
  }
  function pixelLine(x, y, u, v, weight, ink4) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))));
    for (let i = 0; i <= n; i++) box3(mix14(x, u, i / n) - weight / 2, mix14(y, v, i / n) - weight / 2, weight, weight, ink4);
  }
  function tick4(x, y, scale, progress = 1, c = aqua) {
    const k = scale, w = Math.max(1, 2.5 * k);
    const a = unit2(progress * 3), b = unit2((progress - 1 / 3) * 1.5);
    pixelLine(x - 6 * k, y, x + (-6 + 4 * a) * k, y + 4 * k * a, w, c);
    if (b > 0) pixelLine(x - 2 * k, y + 4 * k, x + (-2 + 8 * b) * k, y + (4 - 9 * b) * k, w, c);
  }
  function starTrail(x, y, t, lot, speed = 1) {
    for (let j = 0; j < lot; j++) {
      const u = (t - 0.025 * (j % 3)) / ((0.34 + 0.06 * (j % 4)) * speed);
      if (u <= 0 || u >= 1) continue;
      const a = j * 2 * PI3 / lot - 0.4;
      const l = 3 + (8 + j % 4 * 1.4) * easeOut(u);
      const X = x + l * Math.cos(a), Y = y + l * Math.sin(a) + 6 * u * u - 1;
      if (X < 37 && Y > 22 || Y > 45) continue;
      if (j % 3 === 1) twinkle3(X, Y, Math.sin(u * PI3), j % 2 ? lemon : ivory);
      else {
        const w = xr(2.25 * (1 - u));
        if (w > 0) box3(X - w / 2, Y - w / 2, w, w, j % 2 ? red2 : lemon);
      }
    }
  }
  function line2(x, y, words3, color, limit = 30) {
    for (let w of words3) {
      if (limit <= 0) break;
      box3(x, y, Math.min(w, limit), 2, color);
      x += w + 1;
      limit -= w + 1;
    }
  }
  function terminal(x, y, w, h, t, scene3) {
    const success = scene3 === "fixed";
    const show3 = t >= (success ? 0.64 : flash) && t < 3.58;
    const reveal = success ? windowOf(t, 0.61, 0.76, 3.31, 3.6) : 1 - ease3(t, 3.31, 3.6);
    const shine = spr(t, 0.66, 0.96);
    const step3 = Math.floor(t * 8);
    r2(x, y, w, h, graphite);
    const cursor2 = (v2) => {
      r2(x + 2, v2, 1, 1, aqua);
      r2(x + 3, v2 + 1, 1, 1, aqua);
      r2(x + 2, v2 + 2, 1, 1, aqua);
    };
    const top = y + 2;
    cursor2(top);
    line2(x + 6, top, [5, 7, 3, 4], PAPER2);
    line2(x + 2, top + 4, [3, 9, 4, 6], sage);
    line2(x + 2, top + 8, [5, 5, 2, 8], success ? "#b25353" : GOLD2);
    line2(x + 2, top + 12, [8, 4, 7, 2], moss);
    cursor2(top + 16);
    line2(x + 6, top + 16, [4, 9, 5], PAPER2, Math.min(20, 5 + 3 * step3));
    if (t < (success ? 0.6 : flash) && step3 % 3 !== 2) r2(x + 6 + Math.min(21, 6 + 3 * step3), top + 15, 2, 3, aqua);
    if (t > (success ? 0.59 : flash)) line2(x + 2, top + 20, success ? [6, 8, 4] : [3, 12, 6], success ? aqua : red2, 26 * ease3(t, 0.59, 0.83));
    if (!show3) return;
    const edges = Math.round(reveal * 11);
    if (edges) box3(x, y + h / 2 - edges, w, edges * 2, success ? "#132820" : "#311d23");
    if (reveal < 0.12) return;
    const c = x + 16, v = y + 13;
    for (const side of [-1, 1]) {
      const l = c + side * 12;
      box3(l - 1, v - 5, 2, 10, success ? "#22684d" : "#7b313d");
      box3(l - (side > 0 ? 2 : 0), v - 6, 2, 1, success ? emerald : crimson);
      box3(l - (side > 0 ? 2 : 0), v + 5, 2, 1, success ? emerald : crimson);
    }
    if (success) {
      tick4(c, v, reveal * (0.87 + 0.26 * shine), ease3(t, 0.64, 0.87), aqua);
    } else if (t > 1.17) {
      const unfold = unit2((t - 1.17) / 0.3);
      line2(c - 8, v - 3, [3, 5, 4], haze, 16 * unfold);
      line2(c - 8, v + 1, [5, 7], red2, 16 * unfold);
      if (unfold >= 1 && t < 3.2) box3(c - 8, v + 5, 3, 1, blush);
    }
  }
  function prop(t, scene3, mini2) {
    if (mini2) {
      leftOn2({
        what: "command",
        t: t * 10,
        drop: 0,
        how: scene3 === "fixed" ? "completed" : "running",
        over: scene3 === "fixed" && t >= 0.72 ? (t - 0.72) * 10 : void 0
      });
      if (scene3 !== "fixed" && t >= flash) {
        r2(64, 24, 19, 15, "#311d23");
        if (t >= 1.16) {
          line2(66, 28, [5, 8], haze, 15);
          line2(66, 32, [7, 5], red2, 15);
        }
      }
      return;
    }
    const desk2 = computerAt2(2).desk;
    desk2.behind((x, y, w, h) => terminal(x, y, w, h, t, scene3));
    desk2.keys();
    if (t < (scene3 === "fixed" ? 0.6 : flash)) {
      box3(Math.floor(t * 10) % 2 ? 7 : 36, 42, 5, 2, lemon);
    }
    if (t >= (scene3 === "fixed" ? 0.65 : flash)) box3(77, 32, 2, 1, scene3 === "fixed" ? aqua : red2);
  }
  function alarm(cx, head, t, persistent) {
    const dt = t - 1.37;
    const p2 = windowOf(dt, 0, 0.1, 0.88, 1.02);
    if (p2 < 0.15 || dt > 0.36 && dt < 0.48) return;
    const x = cx, y = Math.max(-15.5, head - (persistent ? 18 : 3) - 10 * p2 - 1.5 * spr(dt, 0, 0.24));
    box3(x - 1.5, y, 3, 6 * p2, lemon);
    box3(x - 1.5, y, 1, 3 * p2, ivory);
    box3(x - 1.5, y + 8 * p2, 3, 2 * p2, lemon);
    if (dt < 0.32) {
      const b = dt * 10;
      box3(x - 6 - b, y + 2 - b / 2, 2, 2, lemon);
      box3(x + 4 + b, y + 2 - b / 2, 2, 2, lemon);
    }
  }
  function sweat(x, y, t) {
    if (t < 0 || t >= 0.82) return;
    const k = windowOf(t, 0, 0.16, 0.61, 0.8);
    const top = y + t * t * 8;
    box3(x + 1, top, 1, 5 * k, sea);
    box3(x, top + 2 * k, 3, 4 * k, sea);
    box3(x + 1, top + 3 * k, 1, 2 * k, "#d6f6ff");
  }
  function dizzy(x, y) {
    for (const dx of [-6, 6]) {
      for (let i = -2; i <= 2; i++) {
        box3(x + dx + i - 1, y + i - 1, 2, 2, INK2);
        box3(x + dx + i - 1, y - i - 1, 2, 2, INK2);
      }
    }
  }
  function cap2(x, y) {
    box3(x - 13, y + 2, 26, 10, "#55695f");
    box3(x - 12, y + 1, 24, 9, PALE3);
    box3(x - 11, y, 22, 8, PAPER2);
    box3(x - 10, y + 1, 20, 1, "#fffefa");
    const letters3 = ["11101110111", "10001000100", "11101110100", "10000010100", "11101110111"];
    for (const [j, row2] of letters3.entries()) {
      for (const [i, bit] of [...row2].entries()) if (bit === "1") box3(x - 8 + 1.5 * i, y + 1.5 + j, 1.5, 1, graphite);
    }
  }
  var flash = 1;
  var release = 1.12;
  var contact = 1.64;
  var squashEnd = 1.72;
  var leave2 = 1.82;
  var floorAt = 2.34;
  function hit(t) {
    if (t < contact) return 0;
    if (t < squashEnd) return 1 - (1 - at3(t, contact, squashEnd)) ** 2;
    if (t <= leave2) return 1;
    if (t < 1.98) return 1 - easeOut(at3(t, leave2, 1.98));
    return 0;
  }
  function path(t, mini2, shield2) {
    const sx = mini2 ? 73 : 64, sy = mini2 ? 31 : 19;
    const xt = shield2 ? 29 : 25, yt = (mini2 ? 28 : 22) - (shield2 ? 11 : 0);
    const size = mini2 ? 3.3 : 6.5;
    const x1 = sx, y1 = sy;
    const R = mini2 ? 7.8 : 9;
    if (t < flash) return;
    if (t < release) return { x: sx, y: sy, r: size, scale: 1, a: 0 };
    if (t < contact) {
      const u2 = at3(t, release, contact);
      const x = mix14(x1, xt, u2);
      const y = mix14(y1, yt - (R * 0.72 + 2.8), u2) - arc8(u2) * (shield2 ? mini2 ? 16 : 11.5 : mini2 ? 21 : 18);
      const r3 = mix14(size, R, easeOut(u2)) + 1.3 * arc8(u2);
      return { x, y, r: r3, a: -PI3 * u2, scale: 1 + 0.1 * ease3(u2, 0.68, 1) };
    }
    if (t <= leave2) {
      const flat = hit(t);
      const r3 = R + flat * 0.5;
      const scale = 1.1 - 0.34 * flat;
      return { x: xt, y: yt + (shield2 ? 6 : 10) * flat - (r3 * 0.71 + 2.3) * scale, r: r3, a: -PI3, scale };
    }
    if (t >= floorAt) {
      if (shield2 || t >= 2.69) return;
      const u2 = at3(t, floorAt, 2.69);
      return { x: 3 - u2 * 3, y: (mini2 ? 45 : 39) - arc8(u2) * 5 + 3 * u2 * u2, r: 3.5 * (1 - ease3(u2, 0.4, 1)), a: -PI3 * 2 - PI3 * 0.5 * u2, scale: 1 - 0.24 * spr(u2, 0, 0.32) };
    }
    const u = at3(t, leave2, floorAt);
    const endY = shield2 ? sy : mini2 ? 45 : 39;
    const endX = shield2 ? sx : 3;
    const kick = (R + 0.5) * 0.71 + 1.4;
    return {
      x: mix14(xt, endX, shield2 ? u : 1 - Math.pow(1 - u, 1.38)),
      y: mix14(yt + (shield2 ? 6 : 10) - 0.76 * kick, endY, u) - arc8(u) * (shield2 ? 14 : 24.5) - 3.4 * spr(u, 0, 0.46),
      r: mix14(R + 0.5, shield2 ? 2 : 3.5, ease3(u, 0.02, 0.92)),
      a: -PI3 + (shield2 ? 1 : -1) * PI3 * u,
      scale: mix14(0.76, 1, ease3(u, 0, 0.21))
    };
  }
  function token(s) {
    if (!s || s.r < 0.42) return;
    const { x, y, r: r3, a, scale } = s;
    const ca = Math.cos(a + PI3 / 4), sa = Math.sin(a + PI3 / 4);
    const extent = Math.ceil(r3 * 1.3 + 1);
    const width2 = Math.max(0.6, r3 * 0.245);
    const step3 = r3 < 5 ? 0.5 : 1;
    const cx = half5(x), cy = half5(y);
    for (let row2 = -extent; row2 < extent; row2 += step3) {
      const dy = (row2 + step3 / 2) / scale;
      let from;
      for (let col = -extent; col <= extent; col += step3) {
        const dx = col + step3 / 2;
        const u = Math.abs(dx * ca + dy * sa), v = Math.abs(-dx * sa + dy * ca);
        const filled = Math.min(u, v) <= width2 && Math.max(u, v) <= r3;
        if (filled && from === void 0) from = col;
        else if (!filled && from !== void 0) {
          box3(cx + from, cy + row2, col - from, step3, red2);
          from = void 0;
        }
      }
    }
  }
  function headTop(first, head) {
    let top = head;
    for (let i = first; i < paint2.parts.length; i++) {
      const [x, y, w] = paint2.parts[i];
      if (x < 36 && x + w > 12) top = Math.min(top, y);
    }
    return top;
  }
  function flatRing(x, head, t, shield2 = false, crash = false) {
    const press3 = crash ? windowOf(t, 1.48, 1.63, 1.84, 2.05) : 0;
    const spring = crash ? spr(t, 1.92, 2.22) : 0;
    const centre = half5(x + (shield2 ? -1 : 1) * 2 * spring);
    const h = half5(10 - 8 * press3), bottom = half5(head - 4 + 3.5 * press3 - 2 * spring);
    if (h < 4) {
      box3(centre - 10, bottom - h, 20, h, violet);
      return;
    }
    for (const { x: x2, y, w } of ribbon) box3(centre + x2, bottom + y * h / 10, w, h / 10, violet);
  }
  function streaks(t, mini2, shield2) {
    const u = at3(t, release, contact);
    if (u <= 0 || u >= 1) return;
    const P = path(t, mini2, shield2), Q = path(t - 0.058, mini2, shield2);
    for (let i = 0; i < 3; i++) {
      const j = i - 1, xx = mix14(4, 1, u), yy = mix14(-1, 3, u);
      const k = spr(u, 0.02, 1);
      const shift = j * 4;
      const x = Q.x + xx + shift, y = Q.y + yy - shift * 0.2;
      if (k > 0.28) pixelLine(P.x + shift, P.y + 2, x, y, i === 1 ? 2 : 1, i === 1 ? red2 : lemon);
    }
    const emit = t - release;
    if (emit > 0.02 && emit < 0.26) {
      const X = mini2 ? 73 : 64, Y = mini2 ? 31 : 19;
      const z = at3(emit, 0.02, 0.26);
      for (let i = 0; i < 6; i++) {
        const a = 0.13 + i * 0.8;
        const d = (mini2 ? 4 : 6) + 3 * z;
        pixelLine(
          X + Math.cos(a) * d,
          Y + Math.sin(a) * d,
          X + Math.cos(a) * (d + 4 * (1 - z)),
          Y + Math.sin(a) * (d + 4 * (1 - z)),
          1,
          i % 2 ? red2 : lemon
        );
      }
    }
  }
  function slamFX(t, mini2, shield2, front = false) {
    const floor = mini2 ? 48 : 42;
    const cx = shield2 ? 29 : 25, cy = floor - (shield2 ? 23 : 12);
    if (t < contact || t > 2.28) return;
    const delta = t - contact;
    if (front) {
      for (const side of [-1, 1]) {
        const u = at3(delta, 0.04, 0.5);
        const l = 24 + side * (13 + 8 * easeOut(u));
        if (u > 0 && u < 1) {
          const a = (1 - u) * 2.8;
          box3(l - 1.5 * a, floor - a, 3 * a, a, PALE3);
          box3(l - a, floor - 1.55 * a, 1.8 * a, 0.9 * a, PAPER2);
          box3(l + side * 3, floor - 2.6 * a, 1.4, 1.4, PALE3);
        }
      }
      return;
    }
    const speed = easeOut(at3(delta, 0.01, 0.34));
    if (delta < 0.26) for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = 0.04 + i * 0.45;
        const d = 5 + speed * 8;
        const length = (i === 1 ? 13 : 10) * (1 - 0.62 * speed);
        const x = cx + side * Math.cos(a) * d, y = cy - Math.sin(a) * d;
        pixelLine(x, y, x + side * Math.cos(a) * length, y - Math.sin(a) * length, (i === 1 ? 3 : 2) * (1 - ease3(delta, 0.15, 0.26)), i === 1 ? ivory : lemon);
      }
    }
    for (let i = 0; i < 10; i++) {
      const u = at3(delta, 0.04 + i % 2 * 0.035, 0.42 + 0.045 * (i % 5));
      if (!u || u >= 1) continue;
      const a = -0.4 + i % 5 * 0.38, side = i % 2 ? -1 : 1;
      const d = 10 + (7 + i % 3 * 2) * easeOut(u);
      const xx = cx + side * Math.cos(a) * d, yy = cy - Math.sin(a) * d - 5 * arc8(u) + 9 * u * u;
      if (xx < 1 || yy > floor - 2) continue;
      if (i % 3 === 0) twinkle3(xx, yy, Math.sin(PI3 * u), lemon);
      else box3(xx - 0.8, yy - 1, Math.max(0.5, 2 - 2 * u), Math.max(0.5, 2.5 - 2 * u), i % 2 ? ivory : lemon);
    }
  }
  function reactToMiss(t, persistent, mini2, shield2) {
    const ground = mini2 ? 48 : 42, H = ground - 20;
    const press3 = hit(t), spring = spr(t, leave2 + 0.015, 2.1), settle3 = spr(t, 2.1, 2.26);
    const alarmed = t > 1.87 && t < 2.82;
    const jolt = alarmed && t > 2.07 ? Math.round(Math.sin((t - 2.07) * PI3 * 13) * unit2((2.72 - t) / 0.43)) : 0;
    const shelter = shield2 ? windowOf(t, 1.06, 1.36, 2.51, 2.86) : 0;
    const push = shield2 ? 6 : 10;
    const delta = Math.round(push * press3 - 3 * spring + 1.5 * settle3);
    const cx = 24 + jolt, top = H + delta;
    const claws = alarmed ? windowOf(t, 1.87, 1.98, 2.15, 2.4) * 6 : 0;
    const keys3 = !mini2 && t < flash ? Math.floor(t * 10) % 2 : -1;
    const pre = t > 1.11 && t < 1.63;
    const looking = t > 1.94 && t < 2.67;
    const peeking = shield2 ? t > 2.2 && t < 3.22 : t > 2.97 && t < 3.4;
    const eyesClosed = t > 0.69 && t < 0.77 || t > 1.575 && t < 1.87 || (shield2 ? t > 1.24 && t <= 2.2 : t >= 2.82 && t <= 2.97);
    const look = eyesClosed ? "shut" : peeking ? "peek" : alarmed ? "none" : "open";
    const lookX = pre ? Math.round(mix14(2, 0, at3(t, 1.19, 1.55))) : shield2 && looking ? 0 : 2;
    const lookY = pre ? -2 : 0;
    slamFX(t, mini2, shield2);
    const first = paint2.parts.length;
    paint2.drop = ground - 48;
    const squish = delta;
    const both = shelter * 9 + claws * (1 - shelter) + Math.max(0, squish - 7);
    him4({ look: "none", lean: jolt, squash: squish, left: both + (keys3 === 0 ? -2 : 0), right: both + (keys3 === 1 ? -2 : 0) });
    paint2.drop = 0;
    const crown = headTop(first, top);
    if (press3) {
      const extra = Math.round(3 * press3);
      box3(cx - 12 - extra, top, 24 + 2 * extra, ground - top - 4 + Math.round(press3 * 2), CLAY2);
      box3(cx - 16 - extra, top + Math.min(6, 4 * press3 + 3), 4 + extra, 3, CLAY2);
      box3(cx + 12, top + Math.min(6, 4 * press3 + 3), 4 + extra, 3, CLAY2);
    }
    if (!shield2 && alarmed) dizzy(cx, top + 6);
    else {
      const normal = look === "none" ? "shut" : look;
      const eyeY = top + 4 - 3 * press3 + lookY;
      eyes2(cx - 8 + (press3 ? 0 : lookX), eyeY, normal, 14);
    }
    const y = mix14(ground - 12, top - 13, shelter);
    if (shelter > 0.01) {
      const grip = y + mix14(1, 9, shelter);
      for (const x of [cx - 15, cx + 12]) {
        box3(x, Math.min(grip, top + 6), 3, Math.abs(grip - (top + 6)) + 1, CLAY2);
        box3(x - 0.5, grip, 4, 3, HAND2);
      }
      cap2(cx, y + 9 * (1 - Math.min(1, shelter * 3)));
      if (!mini2 && shelter < 0.28) computerAt2(2).desk.keys();
    }
    if (persistent) flatRing(cx, shield2 ? Math.min(y, crown) : crown, t, shield2, true);
    if (!shield2) alarm(cx, crown, t - 0.66, persistent);
    sweat(cx - 15, top - 1, t - (shield2 ? 2.31 : 2.765));
    streaks(t, mini2, shield2);
    const tokenStart = paint2.parts.length;
    const trajectory = path(t, mini2, shield2);
    token(trajectory);
    if (trajectory && t >= 1.5 && t <= 2.06) {
      const underside = Math.max(...paint2.parts.slice(tokenStart).map((p2) => p2[1] + p2[3]));
      const gap3 = (shield2 ? y : crown) - underside;
      const lift3 = t >= contact && t <= leave2 ? gap3 : Math.min(gap3, 0);
      if (lift3 !== 0) for (let j = tokenStart; j < paint2.parts.length; j++) {
        const [x, v, w, h, c] = paint2.parts[j];
        paint2.parts[j] = [x, v + half5(lift3), w, h, c];
      }
    }
    slamFX(t, mini2, shield2, true);
    if (!shield2 && t > 2.32 && t < 2.57) {
      const u = at3(t, 2.32, 2.57);
      box3(6 + 4 * u, ground - 3 + u, 3 * (1 - u), 1, lemon);
      box3(-0.5 - 2 * u, ground - 3 - 4 * u, 1, 2 * (1 - u), ivory);
    }
    if (shield2 && t > 2.31 && t < 2.72) starTrail(mini2 ? 71 : 64, mini2 ? 31 : 19, t - 2.31, 6, 0.7);
  }
  function celebrate(t, persistent, mini2) {
    const fg = mini2 ? 0 : 6;
    const keys3 = !mini2 && t < 0.59 ? Math.floor(t * 10) % 2 : -1;
    const squash3 = Math.round(2 * spr(t, 1, 1.25) + 2 * spr(t, 1.69, 1.94));
    const up = Math.round(6 * spr(t, 1.25, 1.69) + 2 * spr(t, 2.05, 2.35));
    const clap = windowOf(t, 1.13, 1.3, 2.36, 2.69) * 6;
    const happy = t > 1.2 && t < 2.62;
    const blink3 = t > 0.72 && t < 0.82 || t > 2.65 && t < 2.78;
    const top = 28 - fg + squash3 - up;
    const first = paint2.parts.length;
    paint2.drop = -fg - up;
    him4({
      look: happy ? "happy" : blink3 ? "shut" : "open",
      squash: squash3,
      ex: happy ? 0 : 2,
      left: keys3 === 0 ? -2 : clap,
      right: keys3 === 1 ? -2 : clap
    });
    paint2.drop = 0;
    if (persistent) flatRing(24, headTop(first, top), t);
    if (t > 0.89 && t < 1.3) {
      const p2 = at3(t, 0.89, 1.3);
      for (let i = 2; i >= 0; i--) {
        const u = Math.max(0, p2 - i * 0.095);
        const X = mix14(mini2 ? 73 : 64, 37, u), Y = mix14(mini2 ? 31 : 19, top + 3, u) - 11 * arc8(u);
        if (i) box3(X - 1, Y - 1, 2, 2, i === 2 ? emerald : aqua);
        else twinkle3(X, Y, 1.4, lemon);
      }
    }
    for (let k = 0; k < 14; k++) {
      const u = at3(t, 1.24 + k % 4 * 0.035, 1.95 + k % 4 * 0.125);
      if (u === 0 || u === 1) continue;
      const side = k % 2 === 0 ? 1 : -1;
      const xx = 24 + side * (11 + (5 + k % 5 * 1.3) * easeOut(u));
      const yy = 22 + 5 * (k % 3) - arc8(u) * (13 + k % 4 * 3) + u * u * 9 + (mini2 ? 6 : 0);
      const color = [lemon, aqua, "#cda8ff", ivory][k % 4];
      if (k % 3 === 1) twinkle3(xx, yy, Math.sin(u * PI3) * 0.87, color);
      else box3(xx - 1, yy - 1, Math.max(0.5, 2 - u), Math.max(0.5, 3 - 2 * u), color);
    }
    for (let j = 0; j < 4; j++) {
      const k = t - 1.46 - j * 0.16;
      if (k > 0 && k < 0.55) twinkle3([40, 8, 35, 11][j], top - 3 - 8 * k, Math.sin(k * PI3 / 0.55), j % 2 ? lemon : aqua);
    }
    if (t > 1.65 && t < 1.96) {
      const u = at3(t, 1.65, 1.96);
      for (const side of [-1, 1]) box3(22 + side * (11 + 5 * u), 40 - fg + 6 - 2 * u, 5 * (1 - u), 2 * (1 - u), PALE3);
    }
  }
  function drawCommand(t, scene3, persistent, mini2) {
    prop(t, scene3, mini2);
    if (scene3 === "fixed") celebrate(t, persistent, mini2);
    else reactToMiss(t, persistent, mini2, scene3 === "shield");
  }

  // src/press-art.ts
  var face = "#b8d8c6";
  var mint3 = "#80d5b4";
  var light = "#e2f1dd";
  var edge3 = "#72968a";
  var base = "#55776e";
  var dark = "#294641";
  var well = "#172d2f";
  var page5 = "#fff8e6";
  var shade = "#dfdaca";
  var fold = "#adafa5";
  var ruled = "#899a91";
  var teal2 = "#478274";
  var purple = "#ad87e9";
  var lilac2 = "#dfc5ff";
  var iris = "#78549c";
  var sun2 = "#ffc75d";
  var glow2 = "#ffedaa";
  var ember = "#cf7842";
  var red3 = "#e67356";
  var q2 = half5;
  function box4(x, y, w, h, ink4) {
    put2(q2(x), q2(y), q2(x + w) - q2(x), q2(y + h) - q2(y), ink4);
  }
  function bump7(t, a, b) {
    return t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a));
  }
  function sparkle2(x, y, v, ink4) {
    if (v < 0.15) return;
    const n = q2(3 * v);
    box4(x - n, y - 0.5, n * 2, 1, ink4);
    box4(x - 0.5, y - n, 1, n * 2, ink4);
    if (v > 0.65) box4(x - 1, y - 1, 2, 2, glow2);
  }
  function bolt(x, y) {
    r2(x, y, 2, 2, base);
    r2(x, y, 1, 1, light);
  }
  function paper2(flat, rise, bound = 0) {
    const h = 31 - 25 * flat;
    const left = 47, right = 72, y0 = 36 - h;
    const accent = iris;
    const inks3 = [accent, ruled, red3, ruled, teal2, ruled];
    const lineEnds = [13, 16, 11, 14, 15, 9];
    const pleat = q2(flat * 3 * (1 - bound));
    const row2 = h / 6;
    const through4 = rise * 31;
    within2(41, 0, 77, 36, () => {
      for (let i = 0; i < 6; i++) {
        const y = y0 + i * row2 + through4;
        const odd = i % 2 !== 0;
        const shift = odd ? pleat : -pleat;
        const l = left + shift, w = right - left;
        const ink4 = odd ? "#fbf4e3" : page5;
        if (i > 0 && pleat > 0) box4(left, y - 0.5, w, 1, shade);
        box4(l, y, w, row2, ink4);
        box4(l + w - 1, y, 1, row2, shade);
        if (flat > 0.05) {
          box4(l + 1, y + row2 - Math.min(1, row2 / 2), w - 1, Math.min(1, row2 / 2), flat > 0.53 ? fold : shade);
          if (odd) {
            box4(l - 2 * pleat, y, 2 * pleat, row2 * 0.5, fold);
            box4(l + 1, y, w - 2, row2 * 0.28, shade);
          } else if (i > 0) box4(l + w, y, 2 * pleat, row2 * 0.5, fold);
        }
        if (row2 >= 1.95) {
          const high = q2(Math.min(2, row2 * 0.38));
          const yy = q2(y + row2 * 0.36);
          const n = lineEnds[i];
          box4(l + 3, yy, n, high, inks3[i]);
          if (i === 0 || i === 2 || i === 5) box4(l + n + 4.5, yy, i === 5 ? 6 : 4, high, shade);
        }
      }
    });
  }
  function machine(head, press3, t, lights) {
    r2(74, 3, 5, 34, base);
    r2(74, 3, 2, 34, face);
    r2(76, 3, 1, 33, edge3);
    r2(73, 2, 7, 4, edge3);
    r2(74, 1, 5, 2, face);
    for (let i = 0; i < 7; i++) r2(76, 7 + i * 4, 2, 2, dark);
    const y = q2(head);
    box4(43, y - 4, 36, 4, edge3);
    box4(43, y - 4, 33, 2, face);
    box4(44, y - 4, 28, 1, light);
    box4(45, y - 1, 28, 1, base);
    box4(73, y - 4, 7, 6, base);
    box4(73, y - 4, 5, 5, face);
    box4(75, y - 2, 2, 2, dark);
    box4(46, y - 2, 26, 2, press3 > 0.8 ? sun2 : "#ebaa54");
    r2(42, 37, 38, 9, base);
    r2(44, 36, 34, 12, base);
    r2(43, 36, 36, 10, edge3);
    r2(43, 36, 34, 8, face);
    r2(42, 36, 36, 2, light);
    r2(45, 36, 29, 2, well);
    r2(42, 44, 37, 2, base);
    r2(45, 46, 5, 2, dark);
    r2(72, 46, 5, 2, dark);
    r2(52, 39, 14, 4, dark);
    for (let i = 0; i < 3; i++) r2(54 + 4 * i, 40, 2, 2, lights === 2 ? mint3 : lights === 1 ? sun2 : Math.floor(t * 4.8) % 3 === i ? lilac2 : base);
    r2(70, 40, 4, 2, base);
    bolt(75, 40);
  }
  function lever(x, y) {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const px = x + (46 - x) * u, py = y + (41 - y) * u;
      box4(px - 1, py - 1, 2, 3, dark);
      box4(px - 1, py - 1, 2, 1.5, PALE3);
    }
    r2(44, 39, 5, 5, base);
    r2(45, 40, 3, 3, dark);
    r2(45, 40, 2, 2, light);
    box4(x - 3, y - 2, 6, 4, ember);
    box4(x - 2, y - 3, 4, 6, ember);
    box4(x - 2, y - 2, 4, 4, sun2);
    box4(x - 1, y - 2, 2, 1, glow2);
  }
  function booklet(t, finish3) {
    const open = ease3(t, 1.51, 2.23);
    const tuck = ease3(t, 3.56, 4.06);
    const w = q2(24 - 7 * open), h = q2(6 + 12 * open);
    const x = q2(59.5 - w / 2), y = q2(36 - h - open * 3 - 2 * bump7(t, 1.77, 2.37) - bump7(t, 2.63, 3.48) + tuck * 23);
    const seal = ease3(t, 1.25, 1.51);
    within2(x, 0, x + q2(w * seal), 36, () => {
      box4(x, y, w, h, iris);
      box4(x, y, w - 1, h - 1, purple);
      box4(x + 2, y + 1, w - 3, h - 3, shade);
      box4(x + 2, y + 1, w - 4, h - 4, page5);
      box4(x + 1, y + 1, 1, h - 2, lilac2);
      if (open > 0.4) {
        box4(x + w - 6, y, 3, 5, red3);
        box4(x + w - 5, y + 4, 1, 1, page5);
      }
      if (open > 0.64) {
        const checked2 = finish3 ? ease3(t, 2.31, 2.57) : 0;
        const mid = q2(y + 7.5);
        if (checked2 < 1) {
          box4(x + 4, mid - 2, 5 * ease3(t, 1.93, 2.06), 1.5, iris);
          box4(x + 4, mid + 1, 8 * ease3(t, 2.01, 2.13), 1.5, ruled);
          box4(x + 4, mid + 4, 6 * ease3(t, 2.08, 2.22), 1.5, ruled);
        }
        if (checked2 > 0) {
          box4(x + 3, mid - 3, w - 6, 10, page5);
          for (let i = 0; i < 7 * checked2; i++) {
            box4(x + 4 + 1.25 * i, mid + 1 + (i < 2 ? i : 4 - i) * 1.25, 2, 2, GREEN2);
          }
        }
      }
    });
    if (t > 2.05) {
      const a = finish3 ? 2.31 : 2.06;
      sparkle2(46, 17, bump7(t, a, a + 0.44), sun2);
      sparkle2(71, 11, bump7(t, a + 0.11, a + 0.64), finish3 ? mint3 : lilac2);
      sparkle2(71, 27, bump7(t, a + 0.32, a + 0.7), glow2);
    }
  }
  function drawPress(time, finish3) {
    const t = time % 5;
    const drive = ease3(t, 0.55, 1.14);
    const lift3 = ease3(t, 1.47, 2.14);
    const flat = drive * (1 - lift3);
    const ready = bump7(t, 0.07, 0.68);
    const shove = ease3(t, 0.48, 1.01) * (1 - ease3(t, 1.37, 1.94));
    const glance = ease3(t, 2.07, 2.59) * (1 - ease3(t, 3.23, 3.81));
    const brace = 2 * bump7(t, 0.86, 1.42);
    const handleY = q2(30 + 11 * shove - 1.5 * ready);
    const handleX = q2(42 - 1.3 * bump7(t, 0.49, 0.97) - 1 * bump7(t, 1.4, 1.95));
    const done = finish3 && t >= 2.55 && t < 3.6;
    if (t < 1.51) paper2(drive, 0, ease3(t, 1.18, 1.49));
    if (t >= 4.06) paper2(0, 1 - ease3(t, 4.06, 4.84));
    machine(5 + 25 * flat, flat, time, done ? 2 : flat > 0.75 ? 1 : 0);
    if (t >= 1.25 && t < 4.06) booklet(t, finish3);
    if (t >= 1 && t <= 1.55) {
      const p2 = ease3(t, 1.01, 1.55);
      sparkle2(45 - 4 * p2, 32 - 4 * p2, Math.sin(Math.PI * p2), sun2);
      sparkle2(79 + 3 * p2, 30 - 5 * p2, Math.sin(Math.PI * p2) * 0.85, glow2);
    }
    lever(handleX, handleY);
    const give = Math.round(2 * shove + brace - ready);
    const jump = done ? Math.round(3 * bump7(t, 2.56, 3.03)) : 0;
    paint2.drop = -jump;
    paint2.isBlinking = t > 3.74 && t < 3.88;
    him4({
      look: done ? "happy" : t > 0.84 && t < 1.48 ? "shut" : "open",
      ex: done ? 0 : 2,
      ey: Math.round(-1 + 3 * shove + glance),
      lean: Math.round(shove - ready * 0.7),
      squash: give,
      left: Math.round(4 * shove + ready + 3 * glance + (done ? 3 : 0)),
      right: Math.round(36 + give - handleY + 2 - jump)
    });
    paint2.drop = 0;
  }

  // src/gesture-art/reading.ts
  var reading_exports = {};
  __export(reading_exports, {
    book: () => book,
    cursor: () => cursor,
    drawer: () => drawer,
    globe: () => globe,
    lens: () => lens,
    photo: () => photo
  });
  function book(t) {
    const phase = t * 1.7 % 1, lift3 = 7 * (1 - hold(t, 0, 0.32, 2.24, 2.6)), turn = ease3(phase, 0.1, 0.82);
    const x = 52, y = 33 + lift3 * 0.5;
    him5({ ex: 2, ey: round(phase * 2) - 1, lean: 1, left: round(2 * turn), right: 5, look: phase > 0.93 ? "shut" : "open" });
    box(x - 19, y + 3, 38, 13, plum);
    box(x - 17, y + 2, 34, 16, violet);
    for (const offset of [-17, 1]) {
      box(x + offset, y, 16, 16, PALE3);
      box(x + offset, y, 16, 14, PAPER2);
      rows(x + offset + 2, y + 2, 4, 11, offset < 0 ? teal : rust);
    }
    box(x - 1, y + 1, 2, 18, plum);
    const edge4 = 16 * cos(turn * PI);
    for (let i = 0; i < 16; i++) {
      const a = x + edge4 * i / 16, b = x + edge4 * (i + 1) / 16;
      const top = y - 10 * sin(PI * turn) * sin(i * PI / 30);
      box(Math.min(a, b), top, abs(a - b) + 0.5, 14, i === 15 ? PALE3 : cream);
      if (i > 1 && i < 13) for (let j = 0; j < 3; j++) box(Math.min(a, b), top + 3 + 3 * j, abs(a - b) + 0.5, 1.5, j === 0 ? teal : GRAY2);
    }
    box(x + 9, y + 12, 3, 6, rust);
  }
  function lens(t) {
    const inspect = hold(t, 0.74, 1.36, 1.91, 2.58);
    const scan = sin(6 * t);
    const up = round((5 + 2 * scan) * (1 - ease3(inspect, 0, 0.34)) - 4 * sin(PI * inspect));
    const give = round(bump5(t, 1.19, 1.62));
    const hx = 39, hy = 38 - up + give;
    const angle = mix12(0.64 + 0.22 * scan, 2.68, inspect);
    const x = hx + 13.5 * cos(angle), y = hy - 13.5 * sin(angle);
    screen(42, 9, 35, 30);
    rows(46, 13, 7, 23, mint);
    box(47, 24, 20, 3, teal);
    box(50, 25, 12, 1, GOLD2);
    him5({ ex: round(2 - 4 * inspect), ey: -1, right: up, left: round(2 * inspect), squash: give });
    line(hx, hy, x, y, pine, 3);
    box(hx - 1, hy - 1, 2, 2, GOLD2);
    disc(x, y, 9, pine);
    disc(x, y, 7, sky);
    if (inspect > 0.8) {
      disc(x, y, 6, CLAY2);
      const blink3 = hold(t, 1.56, 1.62, 1.69, 1.76);
      box(x - 2 - blink3, y - 4 + 3 * blink3, 4 + 2 * blink3, 8 - 6 * blink3, INK2);
    } else {
      disc(x, y, 6, ink3);
      box(x - 4, y - 3, 8, 2, mint);
      box(x - 4, y + 1, 6, 2, GOLD2);
    }
    box(x - 5, y - 4, 1.5, 3, PAPER2);
    box(x - 4, y - 5, 3, 1.5, PAPER2);
    glint(x + 6, y - 6, bump5(t, 1.27, 1.9), PAPER2);
  }
  function drawer(t) {
    const slide = hold(t, 0, 0.48, 1.86, 2.34);
    const x = 48 - 10 * slide;
    panel(49, 13, 27, 35, pine);
    box(50, 13, 24, 33, GRAY2);
    for (let j = 0; j < 3; j++) {
      box(51, 15 + j * 10, 22, 9, PALE3);
      box(58, 18 + j * 10, 9, 2, pine);
    }
    box(x + 20, 31, 4 + 10 * slide, 12, pine);
    box(x + 1, 26, 19 + 10 * slide, 15, ink3);
    for (let j = 2; j >= 0; j--) {
      const h = 15 * hold(t, 0.32 + 0.1 * j, 0.68 + 0.1 * j, 1.51 + 0.09 * j, 1.86 + 0.09 * j) + 5 * bump5(t, 0.48 + 0.1 * j, 0.9 + 0.1 * j);
      const px = x + 3 * j + 3 * h * (j - 1) / 15, py = 33 - h - 3 * j;
      const color = [GOLD2, mint, lilac][j];
      box(px, py, 17, 39 - py, color);
      box(px + 1, py - 2, 7, 3, color);
      box(px + 2, py + 2, 12, 3, PAPER2);
    }
    box(x, 34, 22, 12, GRAY2);
    box(x, 34, 22, 10, PALE3);
    box(x + 5, 37, 10, 3, pine);
    him5({ ex: 2, ey: round(2 - 4 * slide), lean: round(2 - 3 * slide), look: t > 0.6 && t < 0.71 ? "shut" : "open", squash: round(2 * bump5(t, 1.82, 2.27)) });
    box(x - 1, 36, 6, 4, pine);
  }
  var photoRows = [
    "wwwwwwwwwwwwwwwwwwww",
    "wbbbbbbbbbbbbbbbbbbw",
    "wbbbbbbbbbbbbyyybbbw",
    "wbbbbbbbbbbbbyyybbbw",
    "wbbbbbwwbbbbbbybbbbw",
    "wbbbbwwwwbbbbbbbbbbw",
    "wbbbaaaaaabbbbggbbbw",
    "wbbaaaaaaaabbggggbbw",
    "wbaaaaaaaaaaggggggbw",
    "waaaaaaaaggggggggggw",
    "waaaaagggggggggggggw",
    "wggggggggggggggggggw",
    "wggggggggggggggggggw",
    "wwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwww"
  ];
  function photo(t) {
    const spin = p(t, 1.22, 1.92), settle3 = bump5(t, 1.92, 2.16);
    const x = 53 + 7 * arc7(spin) + 7 * (1 - hold(t, 0, 0.4, 2.76, 3.2)), y = 27 - 11 * arc7(spin) + 2 * settle3 + 9 * (1 - hold(t, 0, 0.38, 2.73, 3.2));
    const angle = PI * (1 - spin) + 0.09 * sin(t * 8) * (1 - ease3(t, 0.85, 1.2)) - 0.1 * settle3;
    him5({
      ex: 2,
      ey: round(-2 * arc7(spin)),
      lean: round(2 * bump5(t, 0.25, 1.1)),
      look: t > 0.74 && t < 1.18 ? "peek" : t > 2.07 ? "happy" : "open",
      right: round(4 + 3 * arc7(spin)),
      squash: round(2 * settle3)
    });
    sprite(x, y, photoRows, { w: PAPER2, b: sky, g: teal, a: pine, y: GOLD2 }, angle, 1.42);
    glint(x + 13, y - 11, bump5(t, 2.01, 2.64), cream);
  }
  function globe(t) {
    const swat = bump5(t, 0.21, 0.83), spin = p(t, 0.4, 2.95), rotation = 1.15 + PI * 2.2 * (1 - (1 - spin) ** 2);
    const x = 56, y = 24;
    box(x - 2, y, 4, 26, GRAY2);
    box(x - 12, 45, 24, 3, PALE3);
    line(x - 10, y + 15, x + 10, y - 15, PALE3, 3);
    disc(x, y, 15, pine);
    disc(x, y, 13, blue);
    for (let i = -6; i <= 6; i++) {
      const latitude = i / 6.5, r3 = Math.sqrt(1 - latitude ** 2);
      for (let j = -6; j <= 6; j++) {
        if (abs(j / 6.5) >= r3) continue;
        const lon = Math.asin(j / (6.5 * r3)) + rotation;
        const land = cos(lon * 3 + latitude * 2) + 0.55 * sin(lon * 5 - latitude * 5) + 0.6 * cos(latitude * 8 + lon);
        if (land > 0.48 || abs(i) === 6) box(x + 2 * j - 1, y + 2 * i - 1, 2, 2, abs(i) === 6 ? PAPER2 : land > 1 ? mint : teal);
      }
    }
    box(x - 9, y - 6, 2, 5, sky);
    box(x - 7, y - 8, 4, 2, sky);
    him5({ ex: 2, ey: -2, lean: round(3 * swat), squash: round(2 * swat), right: round(10 * swat), left: round(4 * swat) });
    for (let i = 0; i < 3; i++) box(74, 16 + i * 4, 7 * bump5(t, 0.39 + i * 0.07, 2.4), 1.5, sky);
  }
  var arrow = [
    "k.......",
    "kk......",
    "kwk.....",
    "kwwk....",
    "kwwwk...",
    "kwwwwk..",
    "kwwwwwk.",
    "kwwwkkkk",
    "kwkwk...",
    "kk.kwk..",
    "k..kkk.."
  ];
  var leftArrow = arrow.map((row2) => [...row2].reverse().join(""));
  function cursor(t) {
    const heave = hold(t, 0.24, 0.56, 0.67, 0.94), slip3 = hold(t, 0.67, 0.94, 1.02, 1.32);
    const pull = hold(t, 1.02, 1.32, 1.41, 1.71), skid = hold(t, 1.41, 1.71, 1.96, 2.23);
    const win2 = ease3(t, 1.96, 2.23), bounce = bump5(t, 2.23, 2.49);
    const tug = -0.61 * heave + 0.6 * slip3 - 0.52 * pull + skid - win2 + 0.18 * bounce;
    const fly = p(t, 2.04, 2.79), relax = ease3(t, 2.74, 3.34);
    const grip = hold(t, 0.05, 0.2, 2.44, 2.66);
    const shift = round(5 * tug * (1 - relax)), lean = round(2 * tug * (1 - relax));
    const press3 = round(grip + bounce);
    const x = 60 + shift, y = 17 - round(3 * bounce);
    screen(41, 4, 39, 34);
    box(44, 7, 33, 3, pine);
    box(45, 8, 2, 1, red);
    box(48, 8, 2, 1, GOLD2);
    box(51, 8, 2, 1, mint);
    box(60, 12, 1, 3, pine);
    box(60, 29, 1, 4, pine);
    box(x - 6, y, 5, 3, GOLD2);
    box(x - 6, y + 2, 12, 8, GOLD2);
    box(x - 5, y + 3, 10, 3, PAPER2);
    box(x - 6, y + 5, 12, 5, rust);
    box(x - 6, y + 4, 12, 5, GOLD2);
    box(x - 5, y + 4, 10, 1, cream);
    sprite(x - 8, y + 8, leftArrow, { w: PAPER2, k: INK2 }, 0);
    const r3 = mix12(x + 9, 71, ease3(fly, 0, 0.76) * (1 - relax));
    sprite(r3, 25 - 10 * arc7(fly) + 3 * fly * (1 - relax), arrow, { w: blue, k: INK2 }, PI * 2 * fly);
    if (skid > 0.8) {
      for (let i = 0; i < 2; i++) box(51, 18 + 4 * i, 5, 1.5, sky);
    }
    glint(62, 17, bump5(t, 2.07, 2.58), PAPER2);
    glint(66, 23, bump5(t, 2.2, 2.68), GOLD2);
    box(29, 45, 25, 3, pine);
    const mouse2 = 36 + shift;
    panel(mouse2, 39 + press3, 11, 6 - press3, PALE3);
    box(mouse2 + 1, 39 + press3, 8, 2, PAPER2);
    box(mouse2 + 7, 39 + press3, 2, 2, press3 ? GOLD2 : GRAY2);
    const step3 = round(2 * sin(t * 24) * skid);
    him5({
      dx: shift - lean,
      lean,
      squash: press3,
      ex: 2,
      ey: -1,
      slid: [-step3, step3, -step3, step3],
      left: round(3 * heave + 4 * pull + 8 * skid + 5 * bounce),
      look: t > 1.85 && t < 2.28 ? "shut" : t > 2.43 && t < 3.17 ? "happy" : "open"
    });
    if (skid > 0.2) {
      box(9 + shift, 26 + 5 * skid, 2, 3, sky);
      for (let i = 0; i < 2; i++) box(4 + 4 * i, 41 + i * 3, 4 * skid, 1.5, PALE3);
    }
  }

  // src/gesture-art/work.ts
  var work_exports = {};
  __export(work_exports, {
    bell: () => bell,
    bind: () => bind,
    candy: () => candy,
    note: () => note3,
    repair: () => repair,
    stack: () => stack2,
    tailor: () => tailor,
    toaster: () => toaster
  });
  function bell(t) {
    const tap = hold(t, 0.07, 0.25, 0.31, 0.48);
    const u = p(t, 0.29, 0.88), catchIt = bump5(t, 0.88, 1.12);
    const x = 50 + 3 * u + 2 * sin(t * 33) * bump5(t, 0.86, 1.35), y = 43 - 13 * arc7(u) + 2 * catchIt;
    him5({
      right: round(t < 0.35 ? 10 - 2 * tap : 6 * arc7(u)),
      lean: round(4 * tap + 3 * catchIt),
      left: round(6 * arc7(u)),
      ex: t < 1.24 ? 2 : 0,
      ey: round(-arc7(u)),
      squash: round(3 * tap + 2 * catchIt),
      look: t > 0.25 && t < 0.38 ? "shut" : "open"
    });
    panel(39, 44, 30, 4, pine);
    box(41, 44, 26, 1.5, PALE3);
    box(x - 2, y - 15 + 4 * tap, 4, 7, rust);
    box(x - 7, y - 16 + 4 * tap, 11, 3, GOLD2);
    panel(x - 7, y - 10, 14, 9, GOLD2, 2);
    box(x - 10, y - 7, 20, 6, GOLD2);
    box(x - 8, y - 7, 2, 4, cream);
    box(x - 6, y - 9, 5, 2, cream);
    box(x - 11, y - 2, 22, 2, rust);
    box(x - 12, y, 24, 2, GOLD2);
    for (const side of [-1, 1]) {
      const f = bump5(t, 0.31, 0.95);
      for (let j = 0; j < 2; j++) if (f > 0.12) line(x + side * (10 + j * 4), y - 12, x + side * (10 + j * 4 + 3 * f), y - 12 - 4 * f, GOLD2);
    }
    glint(x + 8, y - 11, bump5(t, 1.09, 1.65), cream);
  }
  function tailor(t) {
    const cut = hold(t, 0.48, 0.65, 0.72, 0.89), glue = hold(t, 1.58, 1.77, 2.01, 2.23);
    const fly = p(t, 0.65, 1.45), feed = ease3(t, 0.83, 1.74);
    screen(51, 5, 28, 31);
    rows(55, 9, 5, 18, mint);
    box(53, 24, 24, 5, pine);
    box(55, 25, 20, 2, INK2);
    box(50, 26, 23, 5, PAPER2);
    box(53, 27, 15, 2, GRAY2);
    if (fly < 1) {
      const dx = 14 * fly, dy = 23 * fly - 9 * arc7(fly);
      for (let j = 0; j < 8; j++) {
        const v = dy + fly * 5 * sin(j * 0.62 + t * 7);
        box(34 + j * 2 + dx, 26 + v, 2, 5, red);
        if (j > 0 && j < 5) box(34 + j * 2 + dx, 28 + v, 2, 1, PAPER2);
      }
    }
    if (feed > 0) {
      box(50 - 14 * feed, 26, 14 * feed, 5, mint);
      box(50 - 11 * feed, 28, 9 * feed, 1, teal);
    }
    const down = Math.max(cut, glue);
    box(44, 32, 10, 3, pine);
    box(49, 19, 3, 14, GRAY2);
    box(46, 19 + 7 * down, 5, 6, PALE3);
    box(47, 24 + 7 * down, 4, 1, PAPER2);
    box(39, 23 + 7 * down, 9, 4, GOLD2);
    box(39, 23 + 7 * down, 9, 1, cream);
    him5({
      ex: 2,
      ey: -2,
      right: round(9 - 2 * down),
      left: round(3 * glue),
      lean: round(2 * down),
      squash: round(2 * cut + glue),
      look: cut > 0.9 ? "shut" : glue > 0.9 ? "happy" : "open"
    });
    for (let j = 0; j < 3 * ease3(t, 1.78, 2.3); j++) box(48, 26 + j * 2, 4, 1, teal);
    burst(51, 27, p(t, 0.63, 1.05), red);
    glint(50, 23, bump5(t, 1.86, 2.55), mint);
  }
  function note3(t) {
    const pull = ease3(t, 0.04, 0.68), give = ease3(t, 0.78, 1.33), gone = p(t, 1.43, 1.86);
    const x = 55 - 16 * pull + 2 * give + 20 * gone, y = 29 - 10 * pull + 6 * give + 28 * gone - 8 * arc7(gone);
    screen();
    rows(48, 15, 6, 20, mint);
    him5({ ex: 2, right: round(8 * pull - 6 * give), left: round(4 * give), ey: -1, lean: round(2 * bump5(t, 0.6, 1.22)), look: t > 0.99 && t < 1.35 ? "happy" : "open" });
    box(x, y, 15, 14, GOLD2);
    box(x, y, 15, 3, cream);
    box(x + 3, y + 5, 9, 1.5, rust);
    box(x + 3, y + 8, 6, 1.5, rust);
    box(x + 11, y + 11, 4, 3, cream);
    glint(x + 16, y, bump5(t, 1.03, 1.53), GOLD2);
  }
  function bind(t) {
    const align = ease3(t, 0, 0.56), clip = hold(t, 0.61, 0.78, 0.86, 1.02), give = ease3(t, 0.98, 1.54);
    const x = 40 + 1 * give, y = 24 + 10 * (1 - align) + 2 * clip - 3 * give;
    for (let i = 3; i >= 0; i--) {
      const scatter = (1 - align) * [-5, 6, -1, 9][i];
      card(x + scatter, y + 2 * i, 24, 19, i ? GRAY2 : teal);
    }
    box(x + 19, y, 3, 6, violet);
    if (t > 0.79) {
      box(x + 1, y + 1, 5, 2, pine);
      box(x + 2, y + 1, 3, 1, GRAY2);
    }
    him5({
      ex: round(2 - 2 * give),
      ey: -1,
      right: round(10 - 2 * clip - 6 * give),
      left: round(4 * give),
      lean: round(2 * clip),
      squash: round(3 * clip),
      look: clip > 0.9 ? "shut" : give > 0.8 ? "happy" : "open"
    });
    if (t < 1.12) {
      const h = hold(t, 0.17, 0.43, 0.87, 1.12);
      box(39, 28, 10 * h, 2, pine);
      box(47, 23, 2 * h, 7, GRAY2);
      box(39, 21 + 4 * clip, 10 * h, 4, teal);
      box(40, 21 + 4 * clip, 8 * h, 1, mint);
    }
    burst(46, 27, p(t, 0.77, 1.18));
    glint(x + 23, y + 2, bump5(t, 1.28, 1.88), mint);
  }
  var toast = [
    "..cccccccccc..",
    ".cwwwwwwwwwwc.",
    "cwwwwwwwwwwwwc",
    "cwwwwwwwwwwwwc",
    "cwwwwwwwwwgwwc",
    ".cwwwwwwwggwc.",
    ".cwwwwwwggwwc.",
    ".cwggwwggwwwc.",
    ".cwwggggwwwwc.",
    ".cwwwggwwwwwc.",
    ".cwwwwwwwwwwc.",
    ".cwwwwwwwwwwc.",
    "..cccccccccc.."
  ];
  function toaster(t, ready) {
    const lever2 = ready ? 1 - ease3(t, 0.12, 0.26) : ease3(t, 0.29, 0.65), u = ready ? p(t, 0.14, 1.07) : 0;
    const spring = ready ? bump5(t, 0.13, 0.43) : bump5(t, 0.48, 0.78);
    const eat = ready ? hold(t, 1.1, 1.48, 1.64, 1.9) : 0;
    const x = 61 + round(spring * sin(42 * t));
    if (!ready) {
      const y = 14 + 20 * ease3(t, 0, 0.63);
      card(51, y, 19, 13, teal);
      box(54, y + 2, 3, 2, ink3);
      box(59, y + 2, 6, 2, teal);
    }
    box(x - 11, 44, 4, 4, pine);
    box(x + 7, 44, 4, 4, pine);
    panel(x - 14, 27, 28, 18, teal, 2);
    panel(x - 14, 27, 26, 16, mint, 2);
    box(x - 11, 27, 21, 2, ink3);
    box(x - 10, 31, 17, 9, ink3);
    line(x - 8, 33, x - 6, 35, mint, 1.5);
    line(x - 6, 35, x - 8, 37, mint, 1.5);
    if (t < 1 || round(t * 6) % 2 === 0) box(x - 4, 36, 6, 1.5, PAPER2);
    box(x + 9, 32, 2, 6, ready ? PAPER2 : GOLD2);
    box(x - 16, 29, 2, 12, pine);
    box(x - 20, 29 + 8 * lever2, 7, 3, red);
    const tx = mix12(61, 43, u) - 7 * eat, ty = 25 + 5 * u - 17 * arc7(u) + 9 * eat;
    him5({
      ex: 2,
      ey: round(-2 * arc7(u)),
      lean: ready ? 0 : 2,
      right: round(7 - 6 * lever2),
      left: round(4 * arc7(u)),
      squash: round(2 * spring + 2 * bump5(t, 1.04, 1.3)),
      look: eat > 0.7 ? "happy" : "open"
    });
    if (ready) {
      sprite(tx, ty, toast, { c: rust, w: cream, g: teal }, 2 * PI * u, 1.13);
      burst(60, 26, p(t, 0.14, 0.62));
      glint(42, 20, bump5(t, 1.01, 1.47), mint);
    }
  }
  function repair(t, fixed) {
    const pull = hold(t, 0.15, 0.72, 1.71, 1.97), plug2 = bump5(t, 1.87, 2.12);
    const x = 57 - 11 * pull, y = 33 - 4 * pull;
    screen(50, 6, 29, 32);
    for (let i = 0; i < 4; i++) {
      const signal4 = fixed ? t > i * 0.09 : i < 2 && Math.floor(t * 4) % 2 === 0;
      box(55 + 5 * i, 24 - i * 4, 3, 3 + i * 4, signal4 ? fixed ? mint : GOLD2 : pine);
    }
    box(53, 30, 12, 5, INK2);
    box(55, 31, 8, 2, teal);
    for (let i = 0; i < 22; i++) {
      const q3 = i / 21;
      box(mix12(69, x - 6, q3), mix12(38, y, q3) + 9 * arc7(q3), 2.5, 2.5, GRAY2);
    }
    him5({
      ex: 2,
      ey: -2,
      lean: round(2 * plug2),
      right: round(4 + 4 * pull),
      left: round(4 * plug2),
      look: fixed && t > 1 ? "happy" : pull > 0.9 ? "peek" : "open",
      mouth: t > 0.85 && t < 1.42 ? [2, 38] : void 0
    });
    box(x - 7, y - 3, 8, 6, blue);
    box(x, y - 2, 4, 4, PAPER2);
    for (let j = 0; j < 2; j++) box(x + 2, y - 2 + j * 3, 3, 1, GOLD2);
    for (let j = 0; j < 3; j++) {
      const v = p(t, 0.91 + j * 0.12, 1.32 + j * 0.12);
      if (v > 0 && v < 1) box(32 + 12 * v, 37 - 11 * v + j * 1.5, 4 * sin(v * PI), 1, sky);
    }
    if (fixed) burst(57, 31, p(t, 1.94, 2.5), mint);
  }
  function stack2(t, n, fall) {
    const topple = fall ? ease3(t, 0, 0.49) : 0;
    const rock = n === 3 ? sin(t * 4) * hold(t, 0.25, 0.57, 2.59, 3.21) : 0;
    const rescue2 = bump5(t, 1.24, 2.23);
    screen(46, 10, 30, 30);
    rows(49, 14, 6, 21, sky);
    const pages = [0, 3, 7, 11][n] ?? 3;
    for (let j = 0; j < pages; j++) {
      const v = j / pages;
      const x = 48 - 8 * v * rock - 6 * rescue2 * v + sin(7 * j) * 1.5 - 5 * topple;
      const y = 45 - 3.4 * j * (1 - topple);
      box(x, y, 26, 3, j % 2 ? GRAY2 : PALE3);
      box(x, y, 25, 1.5, PAPER2);
      box(x + 17, y, 4, 1.5, [GOLD2, red, mint][j % 3]);
    }
    him5({
      right: round(6 * rescue2),
      ex: 2,
      ey: round(-2 * n / 3),
      left: round(2 + sin(t * 18) * 2),
      lean: round(rescue2 * 2),
      look: fall ? "shut" : rock > 0.89 ? "peek" : "open"
    });
    box(6, 44, 34, 4, PALE3);
    box(6, 47, 34, 1, GRAY2);
    for (let i = 0; i < 7; i++) box(8 + i * 4, 45, 2, 1, pine);
    if (n === 3) glint(44, 14, bump5(t, 1.21, 1.64), GOLD2);
  }
  function candy(t, halo) {
    const take = ease3(t, 0.06, 0.23), bite = ease3(t, 0.26, 0.47), chew = bump5(t, 0.47, 0.76);
    const home = halo ? 41 : 39;
    const x = mix12(home, 25, bite), y = mix12(21 + 9 * take, 38, bite) - 3 * bump5(t, 0.23, 0.46);
    him5({
      ex: round(2 - 2 * bite),
      ey: round(-2 + 2 * bite),
      right: round(7 * take * (1 - bite)),
      left: round(3 * chew),
      look: chew > 0.3 ? "happy" : "open",
      mouth: t > 0.38 && t < 0.5 ? [4, 37] : void 0,
      squash: round(chew * 2)
    });
    if (t < 0.5) {
      panel(x - 3, y - 3, 6, 6, "#ff4d52");
      box(x - 2, y - 2, 2, 1, "#ffaaa1");
    } else {
      box(33, 37, 3 + round(3 * chew), 5, CLAY2);
      box(31, 37 + chew, 3, 2, "#ffa383");
      glint(40, 30, chew, cream);
    }
  }

  // src/gesture-art/crew.ts
  var crew_exports = {};
  __export(crew_exports, {
    catchCard: () => catchCard,
    deal: () => deal,
    fire: () => fire,
    handin: () => handin,
    inbox: () => inbox,
    nest: () => nest,
    watch: () => watch3
  });
  var inks = [blue, GOLD2, mint, violet, red];
  var slip2 = ["pppppppppppp", "pcccccccpppp", "pppppppppppp", "pgggggggggpp", "pppppppppppp", "pgggggpppppp", "pppppppppppp", "pppppppppppp"];
  function deal(t, n) {
    const delay = 1.47 / n;
    const passed = Math.min(n, Math.floor(t / delay));
    const swing = passed < n ? bump5(t - passed * delay, 0, delay) : 0;
    him5({ ex: -2, ey: -1, left: round(6 * swing), right: 4, lean: round(-2 * swing), look: passed === n ? "happy" : "open" });
    for (let i = 0; i < n; i++) {
      const u = p(t, i * delay, i * delay + 0.62);
      if (u >= 1) continue;
      const x = mix12(45 + i, -10, u), y = 31 + i * 2 - 17 * arc7(u);
      sprite(x, y, slip2, { p: PAPER2, g: GRAY2, c: inks[i] }, u * PI);
    }
    for (let j = 0; j < n; j++) {
      const x = 47 + 6 * j;
      box(x, 44, 5, 4, inks[j]);
      box(x + 1, 42, 3, 2, inks[j]);
      if (t > j * delay + 0.6) glint(x + 2, 39, bump5(t, j * delay + 0.6, j * delay + 1.17), inks[j]);
    }
  }
  function catchCard(t, n, i) {
    if (i >= n) return;
    const start = i * 1.47 / n + 0.51;
    if (t < start || t > start + 0.86) return;
    const u = p(t, start, start + 0.47), v = p(t, start + 0.6, start + 0.86);
    sprite(mix12(44, 14, u), 19 - 6 * arc7(u) + 17 * v, slip2, { p: PAPER2, g: GRAY2, c: inks[i] }, PI * u, 0.85);
    glint(10, 13, bump5(t, start + 0.37, start + 0.85), cream);
  }
  function handin(t) {
    const run2 = hold(t, 0, 0.78, 1.54, 2.4);
    const step3 = sin(t * 25) * (1 - hold(t, 0.61, 0.85, 1.48, 1.66));
    const x = 76 - 12 * run2, drop = p(t, 0.72, 1.38);
    const c = mix12(x - 10, 42, drop), y = 30 - 11 * arc7(drop) + 4 * drop;
    him5({ ex: 2, ey: -1, right: round(5 * arc7(drop)), look: t > 1.23 ? "happy" : "open", squash: round(2 * bump5(t, 1.4, 1.66)) });
    box(38, 39, 18, 8, pine);
    box(39, 39, 16, 5, GRAY2);
    mini(x, 46 - abs(step3), blue, drop > 0.8, step3);
    card(c - 5, y, 12, 11, teal);
    box(37, 42, 20, 6, teal);
    box(39, 42, 16, 1.5, mint);
    box(44, 44, 6, 2, PALE3);
    burst(47, 34, p(t, 1.27, 1.82), mint);
  }
  function nest(t) {
    const hop = ease3(t, 0.3, 1.3), bounce = bump5(t, 1.25, 1.55);
    him5({ ex: 2, ey: round(-2 * hop), right: round(5 * hop), look: t > 1.64 ? "happy" : "open" });
    mini(49, 45 - 2 * bump5(t, 0.68, 1.44), blue, t > 1.2 && t < 1.51);
    const x = 70 - 7 * hop, y = 38 - 10 * hop - 9 * arc7(hop) + bounce;
    box(x - 3, y - 5, 6, 4, CLAY2);
    box(x - 4, y - 3, 8, 1, CLAY2);
    box(x - 2, y - 5, 1, 2, INK2);
    box(x + 1, y - 5, 1, 2, INK2);
    box(x - 2, y - 6, 4, 1, GOLD2);
    box(x - 1, y - 7, 2, 1, GOLD2);
    box(56, 28, 20, 17, PALE3);
    box(58, 30, 16, 13, ink3);
    for (let i = 0; i < 3; i++) box(60, 33 + i * 3, 5 + (round(6 * t) + i) % 7, 1.5, i === 1 ? mint : GRAY2);
    box(48, 45, 30, 3, GRAY2);
    if (hop > 0.85) {
      box(x - 2, y - 1, 1, 2, CLAY2);
      box(x + 1, y - 1 + round(sin(10 * t)), 1, 2, CLAY2);
    }
    glint(71, 20, bump5(t, 1.2, 1.94), cream);
  }
  function inbox(t, n) {
    const caught = hold(t, 1.05, 1.38, 1.83, 2.18);
    const flutter = sin(t * 21) * hold(t, 0.05, 0.28, 1.3, 1.65);
    screen(49, 9, 30, 32);
    for (let i = 0; i < 3; i++) box(53, 13 + 6 * i, 18 - i * 3, 3, i === 0 ? mint : GRAY2);
    him5({
      ex: 2,
      ey: -1,
      left: round(5 + 4 * flutter),
      right: round(6 - 4 * flutter),
      squash: round(3 * caught),
      look: caught > 0.1 ? "shut" : "open"
    });
    for (let i = 0; i < n; i++) {
      const last2 = i === n - 1;
      const start = 0.85 * i / (n - 1);
      const u = p(t, start, start + 0.56), v = last2 ? ease3(t, 1.84, 2.36) : 0;
      const x = mix12(56, last2 ? 17 : 36 + 4 * i, u) - 7 * v;
      const y = mix12(19, last2 ? 31 : 36 - 4 * i, u) - 11 * arc7(u) + 20 * v;
      if (t >= start) letter3(x, y, inks[i]);
    }
    burst(26, 29, p(t, 1.34, 1.79), GOLD2);
  }
  function watch3(t) {
    const glance = hold(t, 0.28, 0.79, 1.77, 2.17);
    const x = 49 - 4 * glance, y = 35 - 8 * glance;
    him5({
      ex: round(-2 + 4 * glance),
      ey: round(1 - glance),
      right: round(7 * glance),
      left: round(3 * abs(sin(t * 5))),
      look: t > 0.93 && t < 1.12 ? "peek" : "open"
    });
    box(x - 4, y - 12, 8, 24, rust);
    disc(x, y, 9, GOLD2);
    disc(x, y, 7, cream);
    for (let i = 0; i < 4; i++) box(x - 1 + 5 * cos(i * PI / 2), y - 1 + 5 * sin(i * PI / 2), 2, 2, rust);
    line(x, y, x + 3, y - 3, pine, 1.5);
    const a = round(t * 4) * PI / 6;
    line(x, y, x + 5 * sin(a), y - 5 * cos(a), ink3, 1.5);
    box(x - 1, y - 1, 2, 2, red);
    for (let i = 0; i < 3; i++) box(60 + i * 5, 13, 3, 3, t > 0.36 * i + 0.5 ? PALE3 : pine);
  }
  function fire(t) {
    const jet = hold(t, 0.55, 0.87, 1.6, 1.83), shake = sin(t * 46) * bump5(t, 1.78, 2.38);
    const x = 65 + round(2 * shake);
    mini(x, 43, red, jet > 0.2);
    box(55, 44, 23, 4, GRAY2);
    box(67, 32, 12, 12, pine);
    box(68, 33, 10, 10, ink3);
    line(70, 35, 75, 40, red, 1.5);
    line(75, 35, 70, 40, red, 1.5);
    if (t < 1.03) for (let i = 0; i < 4; i++) {
      const u = (t + 0.25 * i) % 1;
      panel(69 + 3 * sin(6 * u), 28 - 18 * u, 4 + 4 * u, 5 + 3 * u, GRAY2);
    }
    him5({ ex: 2, ey: -1, lean: round(-2 * jet), left: round(6 * jet), right: 3, look: jet > 0.8 ? "shut" : "open" });
    panel(38, 28, 11, 19, rust, 2);
    panel(38, 28, 9, 18, red, 2);
    box(39, 34, 8, 6, PAPER2);
    box(42, 35, 2, 4, red);
    box(41, 36, 4, 2, red);
    box(41, 24, 4, 5, GRAY2);
    box(39, 23, 9, 2, GOLD2);
    line(45, 26, 52, 28, pine, 3);
    box(50, 26, 4, 5, PALE3);
    if (jet > 0) for (let j = 0; j < 13; j++) {
      const q3 = (t * 2.4 + j / 13) % 1;
      const yy = 29 + q3 * (sin(j * 5) * 6 + 5);
      panel(53 + 17 * q3 * jet, yy, 3 + q3 * 3, 2 + q3 * 3, j % 3 ? PAPER2 : sky);
    }
    const foam = hold(t, 0.84, 1.28, 1.87, 2.36);
    if (foam > 0) for (let j = 0; j < 11; j++) {
      const v = 1 - foam;
      panel(x - 9 + j % 4 * 4 + sin(j * 7) * v * 12, 26 + Math.floor(j / 4) * 5 + v * v * 19, 6, 6, j % 3 ? PAPER2 : sky);
    }
    if (foam > 0.78) for (const i of [-4, 3]) box(x + i, 36, 2, 1, INK2);
  }

  // src/gesture-art/timers.ts
  var timers_exports = {};
  __export(timers_exports, {
    alarm: () => alarm2,
    fan: () => fan,
    pillow: () => pillow,
    run: () => run,
    sand: () => sand
  });
  function snore(t, x, y) {
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.48 + i * 0.5) % 1;
      zed(x + 16 * u, y - 17 * u, 0.6 + 0.8 * u);
    }
  }
  function run(t) {
    const active2 = hold(t, 0.08, 0.71, 3.46, 4.18);
    const stride = hold(t, 0.63, 0.97, 2.75, 3.1);
    const cycle = t * 21;
    const y = mix12(18, 43, active2);
    const a = sin(cycle) * stride, b = cos(cycle) * stride;
    if (active2 > 0.4) loop3(24, y, 1 + 0.6 * active2, 1 - 0.16 * active2);
    him5({
      feet: [1 + 2 * b, 1 - 2 * b, 1 + 2 * b, 1 - 2 * b].map((v) => round((v + 2) * stride)),
      slid: [round(3 * a), round(-3 * a), round(3 * a), round(-3 * a)],
      lean: round(2 * stride),
      left: round(7 - 6 * active2 + 5 * stride + 4 * b),
      right: round(7 - 6 * active2 + 5 * stride - 4 * b),
      ex: t > 2.99 && t < 3.62 ? -2 : 2,
      ey: t > 2.96 ? -1 : 0,
      squash: round(-2 * stride + abs(a)),
      look: t > 2.77 && t < 3.03 ? "shut" : "open"
    });
    if (active2 <= 0.4) loop3(24, y, 1 + 0.6 * active2, 1 - 0.16 * active2);
    if (stride > 0) {
      const angle = t * 7;
      box(23 + 17 * cos(angle), 42 + 3 * sin(2 * angle), 3, 2, cream);
      for (let i = 0; i < 3; i++) box(1 + 4 * sin(t * 20 + i), 31 + i * 4, 5 * stride, 1.5, PALE3);
      box(36, 25 + 6 * (t * 2 % 1), 2, 3, sky);
    }
    if (t > 2.98 && t < 3.54) for (let i = 0; i < 3; i++) box(43 + i * 5, 18, 3, 3, PALE3);
  }
  function pillow(t) {
    const lie = ease3(t, 0.13, 1.24);
    const y = mix12(18, 42, ease3(t, 0.04, 1.22));
    him5({
      look: t < 0.33 ? "stir" : "shut",
      left: round(6 * (1 - lie)),
      right: round(6 * (1 - lie)),
      flat: lie * 0.25,
      squash: round(lie + sin(t * 4))
    });
    loop3(mix12(24, 23, lie), y + 1.5 * lie, 1 + lie * 0.3, 1 - 0.28 * lie, asleep);
    if (t > 1.02) snore(t - 1, 43, 29);
  }
  function sand(t, progress) {
    const x = 61;
    him5({ look: "shut", squash: round(3 + sin(t * 3)), right: 1 });
    snore(t, 35, 24);
    box(x - 11, 13, 2, 33, rust);
    box(x + 9, 13, 2, 33, rust);
    panel(x - 13, 11, 26, 4, GOLD2);
    panel(x - 13, 44, 26, 4, GOLD2);
    const level = 12 * Math.sqrt(1 - progress);
    for (let j = 0; j < 14; j++) {
      const r3 = 1 + Math.floor(j * 7 / 14);
      const up = 29 - j, down = 30 + j;
      for (const y of [up, down]) {
        box(x - r3 - 1, y, r3 * 2 + 2, 1, pine);
        box(x - r3, y, r3 * 2, 1, ink3);
        box(x - r3 - 1, y, 1, 1, sky);
      }
      if (j < level) box(x - r3, up, 2 * r3, 1, GOLD2);
      if (j >= level && j < 12) box(x - r3, down, 2 * r3, 1, GOLD2);
    }
    box(x - 8, 15, 16, 1, sky);
    box(x - 8, 43, 16, 1, PALE3);
    if (progress < 1) for (let j = 0; j < 3; j++) {
      const y = 30 + (j / 3 + t * 1.6) % 1 * 12;
      box(x - 0.5, y, 1, 1, cream);
    }
    glint(x + 9, 14, bump5(t, 0.18, 0.87), PAPER2);
  }
  function alarm2(t) {
    const off = ease3(t, 0.92, 1.04);
    const shake = sin(t * 52) * (1 - off);
    const swat = hold(t, 0.68, 0.99, 1.1, 1.52), wake3 = ease3(t, 1.1, 1.66);
    const x = 53 + round(2 * shake), y = 34 + round(2 * swat);
    for (const s of [-1, 1]) {
      line(x + s * 5, y + 7, x + s * 8, 46, GRAY2, 3);
      panel(x + s * 8 - 5, y - 14 + round(s * shake * 3), 10, 7, red, 2);
    }
    disc(x, y, 11, rust);
    disc(x, y, 9, cream);
    line(x, y, x - 3, y - 3, ink3, 1.5);
    line(x, y, x + 4, y - 5, ink3, 1.5);
    box(x - 1, y - 1, 2, 2, red);
    box(x - 2, y - 15, 4, 4, GRAY2);
    box(x - 4, y - 17 + 3 * swat, 8, 3, GOLD2);
    box(x - 15 + 3 * swat, y - 4, 6, 5, GOLD2);
    if (!off) for (let i = 0; i < 2; i++) line(x + 14 + 3 * i, 21 + shake, x + 15 + 3 * i, 27 + shake, GOLD2);
    him5({
      look: wake3 > 0.85 ? "open" : wake3 > 0.2 ? "peek" : "shut",
      ey: -1,
      ex: 2,
      squash: round(3 * (1 - wake3) + 2 * swat),
      lean: round(3 * swat),
      right: round(6 + 2 * swat + 3 * sin(t * 14) * (1 - off)),
      left: round(5 * swat)
    });
    burst(57, 19, p(t, 1, 1.47), sky);
    box(5, 45, 35, 3, GRAY2);
    for (let j = 0; j < 8; j++) box(6 + 4 * j, 45, 3, 1, PALE3);
    const u = p(t, 0.83, 1.57);
    if (t < 1.98) zed(6 + 5 * arc7(u), 18 + 21 * u * u - 4 * bump5(t, 1.57, 1.81), 1);
    glint(9, 42, bump5(t, 1.67, 2.14), GOLD2);
  }
  function fan(t) {
    const speed = hold(t, 0.14, 0.72, 2.83, 3.32);
    const x = 59, y = 26;
    box(x - 3, 24, 6, 24, teal);
    panel(x - 13, 44, 26, 4, mint);
    disc(x, y, 15, teal);
    disc(x, y, 13, ink3);
    for (let j = 0; j < 4; j++) {
      const a = t * 10 + j * PI / 2;
      for (let k = 3; k <= 10; k++) {
        const b = a + 0.045 * k;
        panel(x + cos(b) * k - 2, y + sin(b) * k - 2, k > 6 ? 5 : 4, k > 6 ? 5 : 4, mint);
      }
    }
    disc(x, y, 3, PALE3);
    for (let i = 0; i < 4; i++) {
      const q3 = (i / 4 + t * 1.73) % 1;
      box(43 - 18 * q3, y - 8 + i * 4, 8 * speed * sin(PI * q3), 1.5, sky);
    }
    him5({
      ex: 1,
      ey: -1,
      lean: round(-2 * speed),
      look: speed > 0.86 ? "happy" : "open",
      right: round(2 + 2 * sin(t * 18)),
      left: round(2 - 2 * sin(t * 18))
    });
    box(5, 44, 35, 4, PALE3);
    box(5, 47, 35, 1, GRAY2);
    for (let i = 0; i < 8; i++) box(7 + i * 4, 45, 2, 1, i === round(t * 15) % 8 ? blue : GRAY2);
  }

  // src/gesture-art/cable.ts
  var plug = [
    "...bbbbb......",
    "..bwwwwbbpppp.",
    "ggbsssssbgppyy",
    "ggbsssssbgpppp",
    "ggbsssssbgggyy",
    "..bbbbbbbgggg.",
    "...ggg........"
  ];
  var inks2 = { b: blue, w: PAPER2, s: sky, g: pine, p: PALE3, y: GOLD2 };
  var label = [
    "x...x.xxxx.xxx.",
    "xx.xx.x....x..x",
    "x.x.x.x....xxx.",
    "x...x.x....x...",
    "x...x.xxxx.x..."
  ];
  var pulse = "#49dfec";
  var signal3 = "#6ff394";
  var fault = "#ff575e";
  function cable(t, state, count) {
    const active2 = state === "running", failed = state === "failed", won = state === "completed";
    const ports = Math.min(4, Math.max(1, count));
    const slide = active2 ? ease3(t, 0.31, 0.68) : 1;
    const click = active2 ? bump5(t, 0.58, 0.85) : 0;
    const fire2 = failed ? p(t, 0.32, 0.57) : 0;
    const bounce = failed ? p(t, 0.57, 0.97) : 0;
    const tap = failed ? bump5(t, 0.97, 1.18) : 0;
    const recoil = failed ? hold(t, 0.46, 0.62, 0.7, 1.12) : 0;
    const land = failed ? bump5(t, 1.06, 1.28) : 0;
    const receive = won ? ease3(t, 0.32, 0.94) : 0;
    const hop = won ? bump5(t, 0.96, 1.36) : 0;
    const smile = won ? hold(t, 0.88, 1, 1.55, 1.76) : 0;
    const lit = !active2 && t >= 0.32;
    const lamp = lit ? failed ? fault : signal3 : pulse;
    screen(51, 6, 28, 26);
    box(50, 32, 30, 14, pine);
    box(51, 32, 28, 12, GRAY2);
    box(52, 34, 25, 9, ink3);
    box(50, 32, 5, 7, ink3);
    box(51, 33, 3, 5, pine);
    box(54, 9, 22, 2, pine);
    for (let j = 0; j < 3; j++) box(55 + j * 3, 9, 1.5, 1.5, [red, GOLD2, mint][j]);
    if (!lit) {
      for (let row2 = 0; row2 < 5; row2++)
        for (let col = 0; col < 15; col++) if (label[row2][col] === "x") box(54 + col * 1.5, 14 + row2 * 1.5, 1.5, 1.5, sky);
      for (let j = 0; j < 5; j++) box(56 + 4 * j, 24, 3, 2, slide === 1 && (t * 2 - j * 0.13) % 1 < 0.36 ? pulse : pine);
    } else if (won) {
      const a = ease3(t, 0.32, 0.49), b = ease3(t, 0.46, 0.72);
      line(57, 19, 57 + 5 * a, 19 + 5 * a, signal3, 3);
      if (b > 0) line(62, 24, 62 + 10 * b, 24 - 10 * b, signal3, 3);
      glint(72, 14, bump5(t, 0.67, 1.1), cream);
    } else {
      for (const x2 of [56, 69]) {
        const dx = (x2 < 65 ? -1 : 1) * round(2 * bump5(t, 0.32, 0.63));
        box(x2 + dx, 17, 5, 6, fault);
        box(x2 + (x2 < 65 ? -2 : 5) + dx, 19, 2, 2, red);
      }
      box(64, 13, 2, 7, cream);
      box(64, 22, 2, 2, GOLD2);
    }
    for (let j = 0; j < 4; j++) {
      const x2 = 56 + 5 * j;
      const on = j < ports && slide === 1;
      const bright = lit || sin(t * 10 - j * 2) > 0.03;
      box(x2, 36, 4, 2, !on ? pine : bright ? lamp : teal);
      box(x2, 40, 4, 1.5, on ? PALE3 : pine);
    }
    const push = active2 ? hold(t, 0.22, 0.6, 0.71, 0.92) : 0;
    const skid = round(-3 * recoil);
    const lift3 = round(3 * recoil);
    const glance = failed ? ease3(t, 1.26, 1.47) - ease3(t, 1.76, 1.93) : 0;
    const crab = () => him5({
      ex: round(2 - 3 * glance),
      ey: round(-2 * fire2 * (1 - bounce) + 2 * land - hop + 1.5 * glance),
      look: recoil > 0.34 ? "shut" : smile > 0.4 ? "happy" : failed && t > 1.28 ? "peek" : "open",
      dx: skid,
      lean: round(3 * push - 3 * recoil + land + hop),
      right: round(3 + 2 * push + 7 * recoil + 5 * hop - 3 * bounce),
      left: round(2 * push + 6 * recoil + 6 * hop),
      squash: round(click + 3 * recoil + 2 * land - 2 * hop),
      feet: [lift3, 0, 0, lift3]
    });
    const x = 41.5 + 5.5 * slide - 11 * fire2 + 7 * bounce + 1.5 * tap;
    const y = 37 - 2 * slide - 4 * bump5(active2 ? t : 1, 0.15, 0.59) - 5 * arc7(fire2) - 5 * fire2 + 14 * bounce - 8 * arc7(bounce) - 3 * tap;
    const angle = -0.18 * (1 - slide) - 0.62 * fire2 + 0.77 * bounce - 0.33 * tap;
    const tailX = x - 2.5 * cos(angle) - 2 * sin(angle), tailY = y - 2.5 * sin(angle) + 2 * cos(angle);
    const point = (q3) => {
      const bend3 = 1 - q3;
      return [bend3 * bend3 * 37 + 2 * bend3 * q3 * (tailX + 1.5) + q3 * q3 * tailX, bend3 * bend3 * 46 + 2 * bend3 * q3 * 46 + q3 * q3 * tailY];
    };
    for (let i = 0; i <= 24; i++) {
      const [cx, cy] = point(i / 24);
      box(cx - 1, cy - 1, 2.5, 2.5, i < 24 ? teal : pine);
    }
    box(34, 43, 5, 5, pine);
    box(34, 44, 4, 3, receive === 1 ? signal3 : PALE3);
    if (active2 && slide === 1 || won && receive > 0 && receive < 1) {
      const q3 = active2 ? 0.5 - 0.5 * cos((t - 0.68) * PI * 2.4) : 1 - receive;
      const [cx, cy] = point(q3);
      box(cx - 2, cy - 2, 4, 4, lamp);
      box(cx - 1, cy - 1, 2, 2, PAPER2);
    }
    crab();
    sprite(x, y, plug, inks2, angle);
    if (active2) glint(51, 31, click, cream);
    if (won) glint(35, 44, bump5(t, 0.83, 1.31), mint);
    if (failed) {
      const flash2 = bump5(t, 0.32, 0.6);
      for (let i = -1; i <= 1; i++) {
        const ox = 46 - 3 * flash2;
        if (flash2 > 0.02) line(ox, 35 + 4 * i, ox - 4 * flash2, 35 + i * (4 + 4 * flash2), i ? fault : GOLD2, 1.5);
      }
      glint(37, 27, bump5(t, 0.48, 0.77), GOLD2);
      glint(48, 45, tap * 0.72, cream);
    }
  }

  // src/gesture-art/blueprint.ts
  var navy = "#14335b";
  var paper3 = "#1f5494";
  var grid = "#326aa7";
  var rim = "#76b3e2";
  var chalk = "#e1f9ff";
  function roll(x, y, r3, turn) {
    panel(x, y - r3, 37, 2 * r3, navy);
    box(x + 1, y - r3 + 1, 33, 2 * r3 - 2, rim);
    box(x + 1, y - r3 + 1, 32, r3, sky);
    box(x + 2, y - r3 + 1, 31, 1, chalk);
    box(x + 2, y + r3 - 2, 31, 1, grid);
    panel(x + 31, y - r3, 6, 2 * r3, navy);
    panel(x + 32, y - r3 + 1, 4, 2 * r3 - 2, chalk);
    box(x + 33, y - 1, 2, 2, grid);
    box(x + 34, y - 1 + round(sin(turn * 2 * PI)), 2, 1, grid);
  }
  function stroke2(x, y, u, v, c) {
    if (x === u || y === v)
      box(Math.min(x, u) - 0.75, Math.min(y, v) - 0.75, Math.abs(x - u) + 1.5, Math.abs(y - v) + 1.5, c);
    else line(x, y, u, v, c);
  }
  function sheet2(t, from, to, top, bottom) {
    const feed = ease3(t, 2.82, 3.54), dy = -15 * feed;
    let x = from, y = 21;
    within2(41, top, 76, bottom, () => {
      box(41, top, 35, bottom - top, navy);
      box(42, top, 33, bottom - top, paper3);
      for (let u = 46; u < 72; u += 5) box(u, top, 1, bottom - top, grid);
      for (let v = 10 + dy; v < bottom; v += 5) box(42, v, 33, 1, grid);
      for (let i = 0; i < 18; i++) box(72, 10 + dy + i * 3, i % 5 === 0 ? 3 : 1, 1, rim);
      box(43, top, 1, bottom - top, grid);
      const trace = (a, b, u, v, c = chalk) => stroke2(a, b + dy, u, v + dy, c);
      trace(from, 9, from, 13, mint);
      for (const side of [-1, 1]) {
        trace(from, 13, from + 2 * side, 11, mint);
        trace(from - 4, 18 + 3 * side, from + 4, 18 + 3 * side);
        trace(from + 4 * side, 15, from + 4 * side, 21);
      }
      box(from - 2, 17 + dy, 4, 2, rim);
      let start = 0;
      const draw3 = (end, u, v, c = chalk) => {
        if (t >= start) {
          const q3 = ease3(t, start, end), a = mix12(x, u, q3), b = mix12(y, v, q3);
          if (c) trace(x, y, a, b, c);
          x = a;
          y = b;
        }
        start = end;
      };
      draw3(0.24, from, 24, mint);
      draw3(0.71, to, 24, mint);
      draw3(1, to, 28, mint);
      draw3(1.16, to - 2, 26, mint);
      draw3(1.29, to, 28, "");
      draw3(1.45, to + 2, 26, mint);
      draw3(1.63, to, 30, "");
      draw3(1.83, to + 4, 30);
      draw3(2.08, to + 4, 36);
      draw3(2.4, to - 4, 36);
      draw3(2.61, to - 4, 30);
      draw3(2.78, to, 30);
      if (t >= 2.78) box(to - 2, 32 + dy, 4, 2, rim);
    });
    const lift3 = bump5(t, 2.78, 3.56);
    return { x: x - 5 * lift3, y: y + dy + 6 * feed - 4 * lift3 };
  }
  function blueprint2(t, release2 = 0) {
    const left = t < 3.6;
    const at5 = t % 3.6, beat = mix12(at5, Math.max(at5, 2.8), release2);
    const feed = ease3(beat, 2.82, 3.54);
    const tip = sheet2(beat, left ? 51 : 61, left ? 61 : 51, 9, 44);
    roll(40, 9, 3, feed);
    roll(40, 44, 3, -feed);
    const lift3 = bump5(beat, 2.78, 3.56);
    const reach5 = round(mix12((tip.x - 51) / 2.5, 2, release2)), dip = round((tip.y - 28) / 6 * (1 - release2));
    const lean = Math.min(2, Math.max(-2, reach5));
    him5({
      lean,
      dx: reach5 - lean,
      squash: dip,
      ex: 2,
      ey: round(mix12((tip.y - 31) / 6, -2, release2)),
      right: Math.min(10, round(mix12(1 + (36 - tip.y) * 0.53 + lift3, 3, release2))),
      left: round(mix12(1 + 4 * lift3, 2, release2)),
      look: beat > 3.06 && beat < 3.19 && release2 < 0.5 ? "shut" : "open"
    });
    const [ax, ay] = paint2.arms[1];
    const x = ax + 3, y = ay + 2 + 16 * ease3(release2, 0.48, 1);
    const length = Math.hypot(tip.x - x, tip.y - ay - 2);
    const angle = mix12(Math.atan2(tip.y - ay - 2, tip.x - x), PI / 2, release2);
    const dx = length * cos(angle), dy = length * sin(angle);
    const band = (a, b, w, c) => line(x + dx * a, y + dy * a, x + dx * b, y + dy * b, c, w);
    band(0, 1, 3, ink3);
    band(0, 1 - 3 / length, 2, GOLD2);
    band(0, 2 / length, 2, rust);
    band(1 - 3 / length, 1, 1.5, cream);
    box(x + dx - 1, y + dy - 1, 2, 2, chalk);
    if (!release2) glint(tip.x, tip.y, bump5(beat, 2.73, 3.03), cream);
  }
  function scroll(t, draftAt) {
    if (draftAt !== void 0 && t < 0.4) return blueprint2(draftAt, ease3(t, 0, 0.4));
    const wind = ease3(t, 0.4, 1.16), wrap = ease3(t, 1.08, 1.48);
    const tuck = bump5(t, 1.15, 1.69), offer = ease3(t, 1.51, 2.04);
    const lean = round(2 - 2 * tuck + 2 * offer), dip = round(2 * tuck - offer);
    const x = 38 + lean, y = 35 + 2 * tuck - 7 * offer;
    const top = mix12(9, y, wind), bottom = mix12(44, y, wind);
    if (wind < 1) {
      const at5 = draftAt ?? 0;
      sheet2(Math.max(at5 % 3.6, 2.8), at5 < 3.6 ? 51 : 61, at5 < 3.6 ? 61 : 51, top, bottom);
      roll(x, bottom, 3, -wind);
    }
    roll(x, top, 3 + 2 * wind, wind * 2);
    if (wrap > 0) {
      const mid = x + 18;
      for (const side of [-1, 1]) {
        const tail = 5 * wrap + 2 * tuck;
        line(mid, y + 2, mid + side * 4 * wrap, y + 2 + tail, rust, 3);
        line(mid, y + 2, mid + side * 4 * wrap, y + 2 + tail, GOLD2, 1.5);
      }
      box(mid - 3, y - 5, 6, 10 * wrap, rust);
      box(mid - 2, y - 5, 4, 9 * wrap, GOLD2);
      if (wrap > 0.65) {
        panel(mid - 4, y - 3, 8, 8, rust, 2);
        panel(mid - 4, y - 4, 8, 8, red, 2);
        box(mid - 2, y - 1, 4, 2, cream);
        box(mid - 1, y - 2, 2, 4, cream);
      }
    }
    him5({
      lean: Math.min(lean, 2),
      dx: Math.max(0, lean - 2),
      squash: dip,
      ex: round(2 - 2 * offer),
      ey: round(-2 * (1 - wind)),
      right: round(38 + dip - y),
      left: round(2 + 4 * offer),
      look: tuck > 0.8 ? "shut" : offer > 0.79 ? "happy" : "open"
    });
    glint(x + 18, y - 4, bump5(t, 1.36, 1.76), PAPER2);
    glint(x + 31, y - 7, bump5(t, 1.83, 2.39), GOLD2);
    glint(x + 24, y - 10, bump5(t, 2, 2.49), sky);
  }

  // src/gesture-art/index.ts
  function draw({ kind, time: t, count, phase, progress, link, draftAt }, halo) {
    switch (kind) {
      case "book":
      case "lens":
      case "drawer":
      case "photo":
      case "globe":
      case "cursor":
        return reading_exports[kind](t);
      case "bell":
      case "tailor":
      case "note":
      case "bind":
        return work_exports[kind](t);
      case "blueprint":
        return blueprint2(t);
      case "scroll":
        return scroll(t, draftAt);
      case "mcp":
        return cable(t, link ?? "running", count ?? 1);
      case "toaster":
        return toaster(t, phase === "ready");
      case "repair":
        return repair(t, phase === "fixed");
      case "stack":
        return stack2(t, count ?? 3, phase === "fall");
      case "candy":
        return candy(t, halo);
      case "handin":
      case "nest":
      case "watch":
      case "fire":
        return crew_exports[kind](t);
      case "deal":
        return deal(t, count ?? 3);
      case "inbox":
        return inbox(t, count ?? 3);
      case "alarm":
      case "fan":
      case "run":
      case "pillow":
        return timers_exports[kind](t);
      case "sand":
        return sand(t, progress ?? 0.5);
    }
  }
  function gesturePicture(engine2, clip, show3, parts = []) {
    const { room, live: live2, steps: steps2, still } = engine2;
    const base3 = room * HELPER_WIDTH2;
    const pieces = parts.filter(([x, , w]) => x + w <= base3);
    const before = { ...paint2 };
    const ringInUse = clip.kind === "run" || clip.kind === "pillow";
    const sleeping = clip.kind === "pillow" || clip.kind === "sand";
    try {
      Object.assign(paint2, {
        parts: [],
        origin: 0,
        drop: 0,
        into: 1,
        isBlinking: false,
        fit: void 0,
        window: void 0,
        wider: 0,
        turned: 0,
        lean: 0,
        dip: 0,
        shrug: 0,
        raised: [0, 0],
        isCoarse: false,
        isCoarsest: false,
        sunk: void 0,
        isAside: false
      });
      if (clip.kind === "deal") {
        for (let i = 0; i < room; i++) {
          paint2.origin = (room - i - 1) * HELPER_WIDTH2;
          within2(0, 0, HELPER_WIDTH2, 48, () => catchCard(clip.time, clip.count ?? 3, i));
        }
      }
      paint2.origin = base3 + LEFT2;
      dress2(live2.outfit);
      within2(-4, 0, 84, 48, () => {
        draw(clip, show3);
        sew2();
      });
      pieces.push(...paint2.parts);
    } finally {
      Object.assign(paint2, before);
    }
    const pose = clip.kind === "scroll" && clip.draftAt !== void 0 ? "blueprint" : clip.kind;
    return {
      parts: pieces,
      room,
      pose,
      reaction: true,
      resting: clip.kind === "candy" ? "idle" : "terminal",
      drawnHalo: ringInUse,
      sleeping,
      haloFrame: show3 && !ringInUse ? haloFrame(steps2, still, sleeping) : void 0
    };
  }

  // src/desktop-art.ts
  function clawdPicture(engine2, unread = false, halo = true, planted = false) {
    const { live: live2, room, steps: steps2, still } = engine2;
    const parts = engine2.draw(void 0, true, planted);
    const sleeping = live2.doing.act === "sleep";
    const show3 = halo && live2.doing.persistent === true;
    const ring = show3 ? haloFrame(steps2, still, sleeping) : void 0;
    const hold2 = live2.scene === "compact" && live2.doing.isCompacted;
    const clip = engine2.reactions.frame(steps2, still) ?? (hold2 ? { kind: "summary", mini: false, time: 3.48 } : void 0);
    const gesture = engine2.gestures.frame(steps2, still, live2.chosen, show3);
    const encounter = engine2.encounters.frame(steps2, still, !!clip || live2.isLookingUp || !!live2.doing.question);
    if (!encounter && gesture && !live2.isLookingUp && (!clip || gesture.phase === "fall" && clip.kind === "fold") && (show3 || gesture.kind !== "run" && gesture.kind !== "pillow") && (engine2.limit || !["deal", "fire", "handin", "nest"].includes(gesture.kind))) {
      return { ...gesturePicture(engine2, gesture, show3, parts), unread };
    }
    if (!clip && !encounter || live2.isLookingUp) {
      const pose = isAtComputer(live2.scene) ? "desk/" + live2.computer : engine2.resting ?? live2.scene;
      return { parts, room, pose, unread, sleeping, resting: engine2.resting, haloFrame: ring };
    }
    const base3 = room * HELPER_WIDTH2;
    const pieces = parts.filter(([x, , w]) => x + w <= base3);
    const command = !!clip && clip.kind !== "fold" && clip.kind !== "summary";
    const before = { ...paint2 };
    try {
      Object.assign(paint2, { parts: [], origin: 0, drop: 0, into: 1, isBlinking: false, fit: void 0, window: void 0 });
      dress2(live2.outfit);
      if (encounter) drawEncounter(encounter.kind, encounter.time, encounter.provider);
      else if (clip) {
        if (clip.kind === "fold" || clip.kind === "summary") drawPress(clip.time, clip.kind === "summary");
        else drawCommand(clip.time, clip.kind, show3, clip.mini);
      }
      sew2();
      for (const part of paint2.parts) {
        const [x, y, w, h, color] = part;
        const shifted2 = [base3 + LEFT2 + x, y, w, h, color];
        const joint = joints.get(part);
        if (joint) joints.set(shifted2, joint);
        if (costume.has(part)) costume.add(shifted2);
        pieces.push(shifted2);
      }
    } finally {
      Object.assign(paint2, before);
    }
    return {
      parts: pieces,
      room,
      unread,
      visiting: encounter?.kind === "peek" ? encounter.guest : void 0,
      pose: encounter?.kind ?? (command ? clip.kind : "press"),
      resting: "terminal",
      reaction: true,
      drawnHalo: command && show3,
      haloFrame: command ? void 0 : ring
    };
  }

  // src/desktop-motion.ts
  var ease4 = (u) => u * u * (3 - 2 * u);
  var at4 = (a, b, t) => half5(a + (b - a) * t);
  var base2 = (p2) => p2.room * HELPER_WIDTH2;
  function layers(p2) {
    const out = { body: [], eyes: [], left: [], right: [], feet: [], back: [], front: [], ring: [] };
    for (const part of p2.parts) {
      const [x, , w, , ink4] = part;
      if (x + w <= base2(p2)) continue;
      const role = joints.get(part);
      if (role) out[role].push(part);
      else if (p2.drawnHalo && (ink4 === violet || ink4 === asleep)) out.ring.push(part);
      else (out.body.length ? out.front : out.back).push(part);
    }
    return out;
  }
  function join(old, next2, t) {
    const a = layers(old), b = layers(next2);
    const start = a.body[0], end = b.body[0];
    if (!start || !end || start[2] !== 24 || end[2] !== 24) return next2;
    const origin = base2(next2), shift = origin - base2(old);
    const parts = next2.parts.filter(([x2, , w]) => x2 + w <= origin);
    const x = at4(start[0] + shift, end[0], t), y = at4(start[1], end[1], t);
    const bottom = at4(start[1] + start[3], end[1] + end[3], t);
    const first = t < 0.5;
    const near3 = first ? a : b, head = first ? start : end;
    function add2(role, p2) {
      if (p2[2] <= 0 || p2[3] <= 0) return;
      joints.set(p2, role);
      if (role === "body") costume.add(p2);
      parts.push(p2);
    }
    const display = (s, offset) => s.back.find(([x2, , w, h, c]) => x2 - offset >= 50 && c === GRAY2 && w >= 26 && h >= 24 && h < HEIGHT2);
    const left = display(a, base2(old)), right = display(b, origin);
    const monitor5 = left && right ? {
      x: at4(left[0] + shift, right[0], t),
      y: at4(left[1], right[1], t),
      w: at4(left[2], right[2], t),
      h: at4(left[3], right[3], t)
    } : void 0;
    const line3 = half5(HEIGHT2 * (1 - t));
    function props(group) {
      for (const side of [a, b]) {
        const leaving = side === a;
        const screen2 = leaving ? left : right;
        const offset = leaving ? shift : 0;
        const drop = leaving ? Math.min(1, t * 1.6) : next2.pose === "candy" ? 0 : Math.min(1, (1 - t) * 1.6);
        for (const p2 of side[group]) {
          const [px, py, w, h, ink4] = p2;
          if (group === "back" && monitor5 && screen2 && px >= screen2[0] && px + w <= screen2[0] + screen2[2]) {
            const [sx, sy, sw, sh] = screen2;
            const mapX = (n) => half5(monitor5.x + (n - sx) * monitor5.w / sw);
            const mapY = (n) => n <= sy + sh ? half5(monitor5.y + (n - sy) * monitor5.h / sh) : at4(monitor5.y + monitor5.h, HEIGHT2, (n - sy - sh) / (HEIGHT2 - sy - sh));
            const top2 = Math.max(mapY(py), leaving ? 0 : line3);
            const low = Math.min(mapY(py + h), leaving ? line3 : HEIGHT2);
            if (low > top2 && mapX(px + w) > mapX(px)) parts.push([mapX(px), top2, mapX(px + w) - mapX(px), low - top2, ink4]);
            continue;
          }
          const thought3 = thoughtPieces.get(p2);
          if (thought3) {
            const k = leaving ? 1 - t : t;
            const head2 = y + thought3.head - side.body[0][1];
            const placed = [x + 12 + (px - side.body[0][0] - 12) * k, head2 + (py - thought3.head) * k, w * k, h * k, ink4];
            thoughtPieces.set(placed, { ...thought3, head: head2 });
            parts.push(placed);
            continue;
          }
          const top = py + half5(HEIGHT2 * drop);
          if (top < HEIGHT2) parts.push([px + offset, top, w, Math.min(h, HEIGHT2 - top), ink4]);
        }
      }
    }
    props("back");
    for (let i = 0; i < Math.max(a.feet.length, b.feet.length); i++) {
      const l = a.feet[i], r3 = b.feet[i], f = l ?? r3;
      const fx = at4(l ? l[0] + shift : start[0] + shift + r3[0] - end[0], r3 ? r3[0] : end[0] + l[0] - start[0], t);
      const top = at4(l?.[1] ?? start[1] + start[3] - 1, r3?.[1] ?? end[1] + end[3] - 1, t);
      add2("feet", [fx, top, f[2], Math.min(HEIGHT2 - top, at4(l?.[3] ?? 0, r3?.[3] ?? 0, t)), f[4]]);
    }
    for (const side of ["left", "right"]) {
      const l = a[side][0], r3 = b[side][0];
      if (!l && !r3) continue;
      const limb = l && r3 ? near3[side] : l ? a[side] : b[side];
      const [px, py] = limb[0];
      const tucked3 = side === "left" ? 0 : 19;
      const dx = x + at4(l ? l[0] - start[0] : tucked3, r3 ? r3[0] - end[0] : tucked3, t) - px;
      const dy = y + at4(l ? l[1] - start[1] : 8, r3 ? r3[1] - end[1] : 8, t) - py;
      for (const [u, v, w, h, ink4] of limb) add2(side, [u + dx, v + dy, w, h, ink4]);
    }
    add2("body", [x, y, 24, bottom - y, CLAY2]);
    for (const [u, v, w, h, ink4] of near3.body.slice(1)) {
      add2("body", [x + u - head[0], y + v - head[1], w, h, ink4]);
    }
    for (const [i, [u, v, w, h, ink4]] of near3.eyes.entries()) {
      const l = a.eyes[i], r3 = b.eyes[i];
      if (a.eyes.length === b.eyes.length && l[2] === r3[2] && l[3] === r3[3]) {
        add2("eyes", [x + at4(l[0] - start[0], r3[0] - end[0], t), y + at4(l[1] - start[1], r3[1] - end[1], t), w, h, ink4]);
      } else add2("eyes", [x + u - head[0], y + v - head[1], w, h, ink4]);
    }
    props("front");
    const carrying = !!(a.ring.length || b.ring.length) && (next2.drawnHalo || next2.haloFrame !== void 0);
    if (carrying) {
      const ring = (layer) => {
        const h = layer.body[0];
        if (!layer.ring.length) return [h[0] + 12, h[1] - 4, 1, 1];
        const left2 = Math.min(...layer.ring.map((p2) => p2[0])), right2 = Math.max(...layer.ring.map((p2) => p2[0] + p2[2]));
        const top = Math.min(...layer.ring.map((p2) => p2[1])), bottom2 = Math.max(...layer.ring.map((p2) => p2[1] + p2[3]));
        return [(left2 + right2) / 2, bottom2, (right2 - left2) / 24, (bottom2 - top) / 10];
      };
      const l = ring(a), r3 = ring(b);
      const cx = at4(l[0] + shift, r3[0], t), cy = at4(l[1], r3[1], t);
      const sx = l[2] + (r3[2] - l[2]) * t, sy = l[3] + (r3[3] - l[3]) * t;
      for (const bit of ribbon) parts.push([cx + bit.x * sx, cy + bit.y * sy, bit.w * sx, sy, next2.sleeping ? asleep : violet]);
    }
    return { ...next2, parts, reaction: true, drawnHalo: carrying, haloFrame: carrying ? void 0 : next2.haloFrame };
  }
  var DeskMotion = class {
    shown;
    change;
    last = -1;
    frame(raw2, step3, instant = false) {
      const compact = raw2.resting === "idle" || raw2.pose === "done" || raw2.pose === "ponder";
      const span = compact ? 48 : WIDTH2 - 8;
      const next2 = { ...raw2, span, resting: compact ? "idle" : raw2.resting };
      const old = this.shown;
      if (instant || !old || step3 !== this.last + 1) {
        this.change = void 0;
      } else if (old.pose !== next2.pose) {
        const length = next2.pose === "candy" && old.pose === "idle" ? 1 : old.span === span ? 10 : 16;
        this.change = { from: old, start: step3 - 1, length };
      }
      this.last = step3;
      const change3 = this.change;
      if (!change3 || step3 - change3.start >= change3.length) {
        this.change = void 0;
        return this.shown = next2;
      }
      const t = ease4((step3 - change3.start) / change3.length);
      const frame3 = join(change3.from, next2, t);
      return this.shown = { ...frame3, span: at4(change3.from.span, span, t) };
    }
  };

  // src/row-motion.ts
  var blend = (a, b, t) => a + (b - a) * t;
  var ease5 = (u) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  var RowMotion = class {
    cast = [];
    target;
    shown;
    move;
    get moving() {
      return !!this.move;
    }
    frame(pictures, keys3, viewport2, instant = false) {
      const same = keys3.length === this.cast.length && keys3.every((key3, i) => key3 === this.cast[i].key && pictures[i].room === this.cast[i].room);
      const prev = this.target;
      const plan2 = arrange(pictures, viewport2, same && !instant ? prev : void 0);
      const changed = !same || plan2.places.length !== prev?.places.length || plan2.places.some((s, i) => {
        const old = prev?.places[i];
        return !old || old.side !== s.side || old.desk !== s.desk || old.helper !== s.helper;
      });
      const shown = this.shown;
      if (instant || !shown) this.move = void 0;
      else if (changed) {
        const from = plan2.places.map((s) => {
          const i = this.cast.findIndex((actor) => actor.key === keys3[s.desk]);
          const place = shown.places.find((p2) => p2.desk === i && p2.helper === s.helper);
          if (!place) return;
          return { place, relocate: place.side !== s.side, offset: (pictures[s.desk].room - this.cast[i].room) * HELPER_WIDTH };
        });
        let wait2 = 0, distance = 0;
        for (const [i, s] of plan2.places.entries()) {
          const a = from[i];
          if (!a) continue;
          if (!a.relocate && from.some((b, j) => b && !b.relocate && j < i && b.place.side === s.side && (a.place.x - b.place.x) * (s.x - plan2.places[j].x) < 0)) a.relocate = true;
          if (a.relocate) wait2 = 6;
          else distance = Math.max(distance, Math.abs(a.place.x - s.x));
        }
        const stationary = from.some((a) => a && !a.relocate);
        const slide2 = !stationary || distance < 0.01 && shown.scale === plan2.scale ? 0 : Math.max(10, Math.min(20, Math.ceil(distance / 8)));
        this.move = (wait2 || slide2) && from.some(Boolean) ? { from, scale: shown.scale, frame: 0, wait: wait2, slide: slide2 } : void 0;
      }
      this.cast = keys3.map((key3, i) => ({ key: key3, room: pictures[i].room }));
      this.target = plan2;
      const move3 = this.move;
      if (!move3) return this.shown = plan2;
      const frame3 = ++move3.frame;
      const { wait, slide } = move3;
      if (frame3 >= 2 * wait + slide) {
        this.move = void 0;
        return this.shown = plan2;
      }
      const t = slide ? ease5((frame3 - wait) / slide) : Number(frame3 >= wait);
      const scale = blend(move3.scale, plan2.scale, t);
      const height = viewport2.height;
      const places = plan2.places.flatMap((s, i) => {
        const old = move3.from[i], p2 = old?.place;
        if (!old || !p2) {
          const neighbors = move3.from.filter((o) => !!o && o.place.side === s.side);
          if (!neighbors.length && move3.scale === plan2.scale) return [s];
          if (t === 0) return [];
          let edge4 = s.side === "right" && viewport2.gap ? (viewport2.width + viewport2.gap) / 2 : 0;
          for (const [j, o] of move3.from.entries()) {
            if (!o || o.relocate || o.place.side !== s.side) continue;
            if (plan2.places[j].x < s.x) edge4 = Math.max(edge4, o.place.x + o.place.units * move3.scale);
          }
          const units = s.units * plan2.scale * t / scale;
          return [{ ...s, x: blend(edge4, s.x, t), units, start: s.start + (s.units - units) / 2, drop: height * (1 - t) }];
        }
        if (old.relocate) {
          if (frame3 < wait) return [{
            ...p2,
            desk: s.desk,
            start: p2.start + old.offset,
            drop: blend(p2.drop ?? 0, height, ease5(frame3 / wait))
          }];
          if (frame3 <= wait + slide) return [];
          return [{ ...s, drop: height * (1 - ease5((frame3 - wait - slide) / wait)) }];
        }
        return [{
          ...s,
          x: blend(p2.x, s.x, t),
          start: blend((p2.start + old.offset) * move3.scale, s.start * plan2.scale, t) / scale,
          units: blend(p2.units * move3.scale, s.units * plan2.scale, t) / scale,
          drop: (p2.drop ?? 0) * (1 - t)
        }];
      });
      return this.shown = { places, scale, y: height - HEIGHT * scale };
    }
  };

  // src/guest-desk.ts
  var GUEST_WIDTH = (WIDTH - 8) * 5 / 8;
  var GuestDesk = class {
    actor;
    motion = new DeskMotion();
    last;
    step = -1;
    drawing;
    away = false;
    look;
    wave() {
      this.actor?.click(35, 36, true);
    }
    draw(m, owner, look, away) {
      const ink4 = accents[m.guest];
      const outfit = { ...owner.live.wants, him: look };
      if (!this.actor) this.actor = new Engine(outfit, owner.live.chosen, false, owner.art);
      const guest3 = this.actor;
      guest3.live.chosen = owner.live.chosen;
      guest3.live.wants = outfit;
      guest3.still = owner.still;
      guest3.limit = 0;
      const update = m.act !== this.last?.act || this.look !== look;
      if (update) {
        this.look = look;
        this.last = m;
        guest3.update({ ...idle, act: m.act, task: m.task, computer: m.computer });
      }
      if (this.step === owner.steps && this.drawing && !update && this.away === away) return this.drawing;
      this.step = owner.steps;
      this.away = away;
      guest3.advance();
      const picture6 = this.motion.frame(clawdPicture(guest3, false, false, true), guest3.steps, guest3.still);
      const body3 = [], tools = [];
      const k = 5 / 8;
      if (away) {
        tools.push(
          [30, 26, 20, 16, "#83978e"],
          [32, 28, 16, 12, "#162026"],
          [38, 42, 4, 4, "#83978e"],
          [34, 46, 12, 2, "#cedad4"],
          [34, 30, 9, 1.5, ink4],
          [34, 34, 5, 1.5, ink4]
        );
      } else {
        for (const [x, y, w, h, c] of picture6.parts) {
          const a = Math.max(8, x), b = Math.min(WIDTH, x + w);
          if (b > a) body3.push([(a - 8) * k, HEIGHT + (y - HEIGHT) * k, (b - a) * k, h * k, c]);
        }
      }
      const bezel = body3.find(([x, , w, h, c]) => x > 23 && w >= 16 && h >= 14 && c === GRAY2);
      if (bezel) {
        const [x, y, w] = bezel;
        tools.push([x + w - 8, y - 1.75, 6, 2.5, ink4], [x + w - 6, y - 3, 2, 1.5, ink4]);
      }
      return this.drawing = { body: body3, tools };
    }
  };

  // src/team-layout.ts
  function planTeams(pictures, demand, view) {
    const lane = view.gap ? (view.width - view.gap) / 2 : view.width;
    const zoom = Math.min(view.zoom, view.height / HEIGHT);
    const widths = pictures.map((p2, i) => demand[i] || p2.resting !== "idle" ? WIDTH - 8 : 48);
    const total2 = widths.reduce((a, b) => a + b, 0);
    let right = total2;
    let owners = new Set(widths.map((_, i) => i));
    if (view.gap && widths.length > 1 && (view.gap > 80 || (total2 + demand.reduce((a, b) => a + b, 0) * HELPER_WIDTH) * zoom > lane)) {
      const sums = /* @__PURE__ */ new Map([[widths[0], [0]]]);
      for (let i = 1; i < widths.length; i++) {
        for (const [w, list3] of [...sums]) {
          const sum = w + widths[i];
          if (!sums.has(sum)) sums.set(sum, [...list3, i]);
        }
      }
      for (const [w, list3] of sums) if (Math.abs(total2 - 2 * w) < Math.abs(total2 - 2 * right)) {
        owners = new Set(list3);
        right = w;
      }
    }
    const scale = Math.min(zoom, lane / Math.max(1, right, total2 - right));
    const free = (w) => scale > 0 ? Math.max(0, Math.floor((lane / scale - w + 1e-6) / HELPER_WIDTH)) : 0;
    const space = { right: free(right), left: view.gap ? free(total2 - right) : 0 };
    const teams2 = widths.map((_, i) => ({ side: owners.has(i) ? "right" : "left", near: 0, away: 0 }));
    for (const key3 of ["near", "away"]) {
      let placed;
      do {
        placed = false;
        for (const [i, team] of teams2.entries()) {
          if (team.near + team.away >= demand[i]) continue;
          const side = key3 === "near" ? team.side : team.side === "left" ? "right" : "left";
          if (space[side] > 0) {
            space[side]--;
            team[key3]++;
            placed = true;
          }
        }
      } while (placed);
    }
    return teams2;
  }

  // src/team-monitor.ts
  var numerals = ["75557", "26227", "71747", "71717", "55711", "74717", "74757", "71111", "75757", "75717", "02720"];
  function badge2(out, right, y, count) {
    const text = "+" + Math.min(count, 999);
    let x = right - 4 * text.length;
    out.push([x - 1, y - 1, text.length * 4 + 1, 7, ink3]);
    for (const ch of text) {
      const rows2 = numerals[ch === "+" ? 10 : Number(ch)];
      for (let row2 = 0; row2 < 5; row2++) for (let col = 0; col < 3; col++) {
        if (Number(rows2[row2]) & 4 >> col) out.push([x + col, y + row2, 1, 1, mint]);
      }
      x += 4;
    }
  }
  function monitor4(picture6, shown, waiting3, headroom) {
    if (!shown && !waiting3) return;
    const base3 = picture6.room * HELPER_WIDTH;
    const bezel = picture6.parts.find(([x2, , w2, h2, c]) => x2 - base3 >= 50 && c === GRAY2 && w2 >= 26 && h2 >= 24);
    const glass = bezel && picture6.parts.find(([x2, y2, w2, h2, c]) => x2 > bezel[0] && x2 + w2 < bezel[0] + bezel[2] && y2 > bezel[1] && w2 >= 22 && h2 >= 18 && c !== GRAY2);
    const out = [];
    let x = 65, y = 2, w = 28, h = 20;
    if (glass) {
      x = glass[0] - base3;
      y = glass[1];
      w = glass[2];
      h = glass[3];
    } else if (shown) {
      if (picture6.resting === "idle" || picture6.pose === "done" || picture6.pose === "ponder") {
        x = 57;
        y = 9;
        w = 35;
        h = 28;
        out.push([72, 38, 5, 8, GRAY2], [65, 46, 19, 2, PALE3]);
      } else {
        y = Math.max(1 - headroom, -15);
        h = 18;
      }
      out.push([x - 1, y - 1, w + 2, h + 3, GRAY2]);
    }
    if (shown) {
      out.push([x, y, w, h, ink3]);
      const k = Math.min(w / 38, (h - 1) / 27);
      for (const [a, b, u, v, c] of shown) {
        const top = y + h - (48 - b) * k;
        const clipped = Math.max(y, top);
        const bottom = Math.min(y + h, top + v * k);
        if (bottom > clipped) out.push([x + (w - 38 * k) / 2 + a * k, clipped, u * k, bottom - clipped, c]);
      }
    }
    if (waiting3) badge2(out, x + w - 1, y + 1, waiting3);
    return out;
  }

  // src/rotation.ts
  var INTERVAL = 6e3;
  function roster(d) {
    if (d.crew) return d.crew;
    const entry = (id, state) => ({
      id,
      round: 0,
      state,
      at: 0,
      act: "think",
      task: null,
      computer: 0,
      helpers: [],
      born: 0
    });
    return [
      ...d.helpers.map((id) => entry(id, "active")),
      ...(d.finished ?? []).map((id) => entry(id, "finished")),
      ...(d.cut ?? []).map(({ id, how }) => entry(id, how))
    ];
  }
  var key = (m) => m.id + "/" + m.round;
  var active = (p2) => p2.member.state === "active" && !p2.closed;
  var duration2 = (kind) => gestures[kind].duration * 1e3 + 300;
  var Rotation = class {
    members = /* @__PURE__ */ new Map();
    ended = /* @__PURE__ */ new Map();
    queue = [];
    slots = [];
    due;
    cursor = 0;
    get count() {
      return new Set([...this.members.values()].map((p2) => p2.member.id)).size;
    }
    get visible() {
      return this.slots;
    }
    get pending() {
      return Math.max(0, this.count - this.slots.length);
    }
    get hasResults() {
      return [...this.members.values()].some((p2) => p2.outcome);
    }
    update(d, choices, receive = () => {
    }, hidden3 = false) {
      const visitors = (d.guests ?? []).map(({ id, provider, act }) => ({
        id,
        guest: provider,
        state: "active",
        act,
        task: act === "ponder" || act === "think" ? null : act,
        computer: id % 5,
        helpers: [],
        born: 0,
        at: 0,
        round: id
      }));
      const incoming = [...visitors, ...roster(d)];
      const present = new Set(incoming.map(key));
      for (const [k, p2] of this.members) {
        if (!present.has(k)) {
          if (!p2.outcome || hidden3) this.members.delete(k);
          else p2.closed = true;
        }
      }
      for (const m of incoming) {
        const k = key(m);
        let p2 = this.members.get(k);
        const finish3 = m.state !== "active";
        if (m.round <= (this.ended.get(m.id) ?? -1) && !p2) continue;
        if (finish3) this.ended.set(m.id, m.round);
        if (m.state === "stopped" || hidden3 && finish3) {
          this.members.delete(k);
          continue;
        }
        if (p2 && p2.member.state !== "active") continue;
        if (!p2) {
          const look = m.guest ? Math.max(0, visitors.indexOf(m)) % 5 : d.looks?.find((a) => a.id === m.id)?.look ?? (m.id + 4) % 5;
          p2 = { member: m, look };
          this.members.set(k, p2);
          this.queue.push(p2);
        }
        p2.member = m;
        p2.closed = finish3;
        if (m.state === "failed") p2.outcome = "fire";
        else if (m.planDelivered !== void 0 && !p2.offered && enabled(choices, "scroll")) {
          if (hidden3) p2.offered = true;
          else p2.outcome = "scroll";
        } else if (finish3 && !p2.outcome && !p2.offered) p2.outcome = "handin";
        if (p2.outcome && !enabled(choices, p2.outcome)) p2.outcome = void 0;
        if (finish3 && !p2.outcome) this.members.delete(k);
        else receive(p2);
      }
      while (this.ended.size > 128) this.ended.delete(this.ended.keys().next().value);
      this.queue = this.queue.filter((p2) => this.has(p2));
      if (!this.members.size) {
        this.slots = [];
        this.due = void 0;
        this.cursor = 0;
      }
    }
    has(p2) {
      return this.members.get(key(p2.member)) === p2;
    }
    take() {
      const shown = new Set(this.slots.filter((p2) => this.has(p2)).map((p2) => p2.member.id));
      let first;
      for (const p2 of this.queue) {
        if (shown.has(p2.member.id)) continue;
        if (!first || p2.outcome && (!first.outcome || p2.member.at < first.member.at)) first = p2;
      }
      if (first) this.queue.splice(this.queue.indexOf(first), 1);
      return first;
    }
    frame(capacity, now) {
      for (const p2 of this.slots) {
        if (!this.has(p2) || !p2.outcome || p2.start === void 0 || now - p2.start < duration2(p2.outcome)) continue;
        if (p2.outcome === "scroll") p2.offered = true;
        p2.outcome = p2.start = void 0;
        if (!active(p2)) this.members.delete(key(p2.member));
      }
      for (let i = this.slots.length - 1; i >= 0; i--) {
        if (this.has(this.slots[i])) continue;
        const next2 = i < capacity ? this.take() : void 0;
        if (next2) this.slots[i] = next2;
        else {
          const last2 = this.slots.pop();
          if (i < this.slots.length) this.slots[i] = last2;
        }
      }
      while (this.slots.length > capacity) {
        const i = this.slots.findLastIndex((p2) => !p2.outcome);
        const [leaving] = this.slots.splice(i, 1);
        leaving.start = void 0;
        this.queue.unshift(leaving);
      }
      while (this.slots.length < capacity && this.queue.length) {
        const next2 = this.take();
        if (!next2) break;
        this.slots.push(next2);
      }
      if (!capacity || !this.queue.length) this.due = void 0;
      else if (this.due === void 0) this.due = now + INTERVAL;
      else if (now >= this.due) {
        for (let n = 0; n < this.slots.length; n++) {
          const i = (this.cursor + n) % this.slots.length;
          const old = this.slots[i];
          if (old.outcome) continue;
          const next2 = this.take();
          if (!next2) break;
          this.slots[i] = next2;
          this.queue.push(old);
          this.cursor = (i + 1) % this.slots.length;
          this.due = now + INTERVAL;
          break;
        }
      }
      for (const p2 of this.slots) if (p2.outcome) p2.start ??= now;
      return this.visible;
    }
  };
  function resultFrame(p2, now, still) {
    const kind = p2.outcome;
    if (!kind || p2.start === void 0) return;
    return { kind, time: still ? gestures[kind].pose : Math.max(0, (now - p2.start - 200) / 1e3) };
  }

  // src/mini-props.ts
  function loop4(x, y, color) {
    sprite(x, y, [".###....###.", "#..##..#...#", "#....##....#", "#...#..##..#", ".###....###."], { "#": color });
  }
  function check(x, y) {
    line(x - 3, y, x - 1, y + 2, mint, 1.5);
    line(x - 1, y + 2, x + 3, y - 3, mint, 1.5);
  }
  function paper4(x, y, c = blue) {
    box(x, y, 10, 11, PAPER2);
    box(x + 1, y + 2, 6, 1.5, c);
    box(x + 1, y + 5, 8, 1, GRAY2);
    box(x + 1, y + 8, 5, 1, GRAY2);
  }
  function laptop2(t) {
    box(19, 32, 16, 13, GRAY2);
    box(20, 33, 14, 11, ink3);
    for (let i = 0; i < 3; i++) {
      const n = (i + Math.floor(t * 2)) % 3;
      box(21, 35 + 3 * i, 6 + 2 * n, 1.5, [mint, PALE3, GOLD2][n]);
    }
    box(16, 45, 20, 2, PALE3);
    box(16, 47, 20, 1, GRAY2);
  }
  function blueprint3(t, roll2) {
    const u = roll2 ? p(t, 0.18, 1.65) : 0;
    const w = 19 - round(14 * u), x = roll2 ? 17 + round(6 * u) - 6 * p(t, 1.68, 2.56) : 17;
    const y = roll2 ? 30 - 4 * bump5(t, 1.5, 2.55) : 30;
    box(x, y, w, 16, sky);
    box(x + 1, y + 1, w - 2, 14, "#225783");
    for (let i = 3; i < w - 1; i += 4) box(x + i, y + 1, 0.5, 14, "#3679a6");
    for (let i = 4; i < 15; i += 4) box(x + 1, y + i, w - 2, 0.5, "#3679a6");
    if (!roll2 || !u) {
      const d = roll2 ? 1 : p(t, 0.1, 5.4);
      const square = (a, b) => {
        box(a, b, 5, 5, PAPER2);
        box(a + 1, b + 1, 3, 3, blue);
      };
      if (d > 0.02) square(19, 32);
      box(24, 34, 6 * p(d, 0.14, 0.33), 1, cream);
      box(29, 34, 1, 5 * p(d, 0.33, 0.48), cream);
      if (d > 0.48) {
        line(27, 37, 29, 39, cream, 1);
        line(31, 37, 29, 39, cream, 1);
      }
      if (d > 0.55) square(27, 39);
      if (d > 0.68) box(20, 41, 6 * p(d, 0.68, 0.87), 1, mint);
      if (!roll2) {
        const a = 19 + round(10 * bump5(d, 0.04, 0.85)), b = 32 + round(10 * d);
        line(a, b, a + 3, b - 5, GOLD2, 2);
        box(a - 1, b, 2, 1.5, PAPER2);
      }
    }
    box(x + w - 2, y - 1, 3, 18, PALE3);
    box(x + w - 1, y, 1, 16, PAPER2);
    if (u > 0.7) box(x - 1, y + 6, w + 2, 3, GOLD2);
    if (roll2) glint(x + 8, y, bump5(t, 1.52, 2.52));
  }
  function prop2(f, accent) {
    const t = f.time, beat = round(sin(t * 7)), bob = round(2 * sin(t * 4));
    switch (f.kind) {
      case "terminal":
      case "quiet":
      case "wave":
        return laptop2(f.kind === "quiet" ? 0 : t);
      case "book": {
        const turn = t * 1.7 % 1;
        box(17, 34, 19, 12, teal);
        for (const x of [18, 27]) {
          box(x, 32, 8, 12, PAPER2);
          for (let i = 0; i < 3; i++) box(x + 1, 34 + i * 3, 6 - i, 1, i === 0 ? accent : GRAY2);
        }
        const w = round(7 * cos(turn * PI));
        box(26 + Math.min(0, w), 32 - 3 * arc7(turn), abs(w) + 1, 12, PALE3);
        box(26, 33, 1, 12, GRAY2);
        return;
      }
      case "lens": {
        paper4(24, 35);
        const x = 25 + round(2 * sin(t * 3)), y = 34 + bob;
        line(x - 3, y + 4, x - 6, y + 7, rust, 2);
        disc(x, y, 6, GOLD2);
        disc(x, y, 5, ink3);
        box(x - 3, y, 6, 1.5, mint);
        box(x - 2, y - 3, 3, 1, PAPER2);
        return;
      }
      case "drawer": {
        box(22, 29, 13, 19, GRAY2);
        for (let i = 0; i < 3; i++) {
          const dx = round(5 * bump5(t, i * 0.68, i * 0.68 + 1));
          box(23 - dx, 30 + i * 6, 11 + dx, 5, pine);
          box(23 - dx, 30 + i * 6, 11, 5, dx ? GOLD2 : PALE3);
          box(27 - dx, 32 + i * 6, 4, 1, ink3);
        }
        return;
      }
      case "photo":
        line(25, 37, 21, 47, rust, 2);
        line(28, 37, 32, 47, rust, 2);
        box(18, 29 + bob, 18, 14, PAPER2);
        box(20, 31 + bob, 14, 10, sky);
        box(29, 32 + bob, 3, 3, GOLD2);
        for (let i = 0; i < 12; i++) {
          const h = 6 - Math.min(abs(4 - i), abs(9 - i) + 2);
          box(21 + i, 41 + bob - h, 1, h, teal);
        }
        return glint(19, 28 + bob, bump5(t, 0.62, 1.64));
      case "globe": {
        box(25, 40, 2, 6, GRAY2);
        box(20, 46, 13, 2, PALE3);
        disc(26, 35, 8, blue);
        for (let j = -5; j <= 5; j++) {
          const x = round(4 * sin(3 * t + j * 0.19));
          box(25 + x, 35 + j, abs(j) < 3 ? 3 : 2, 1, teal);
        }
        box(19, 35, 14, 1, sky);
        box(22, 30, 3, 1, PAPER2);
        return;
      }
      case "cursor": {
        laptop2(t);
        const x = 26 - round(6 * bump5(t, 0, 2.55)) + beat;
        sprite(x, 34 - bob, ["#.......", "##......", "#w#.....", "#ww#....", "#www#...", "#wwww#..", "#wwwwww#", "#ww####.", "#w#w#...", "##.#w#..", "....##.."], { "#": INK2, w: PAPER2 });
        return;
      }
      case "tailor": {
        const u = t % 1;
        box(18, 32, 16, 13, teal);
        box(20, 34, 12, 9, mint);
        for (let i = 0; i < 4; i++) box(19 + i * 4, 38, 2, 1.5, ink3);
        const x = 19 + 13 * u;
        line(x, 39, x + 2, 32 - 3 * arc7(u), PAPER2, 1.5);
        return glint(x, 38, bump5(u, 0.45, 1), GOLD2);
      }
      case "bell": {
        const y = 34 + bob;
        box(24, y - 3, 4, 3, rust);
        panel(21, y, 10, 9, GOLD2, 2);
        box(19, y + 8, 14, 2, GOLD2);
        box(25 + beat, y + 10, 3, 2, rust);
        box(23, y + 2, 2, 3, cream);
        for (const s of [-1, 1]) box(25 + s * 8, y + 2 + beat, 2, 1.5, PAPER2);
        return;
      }
      case "note":
      case "bind": {
        const u = p(t, 0.1, 1.5);
        const x = f.kind === "bind" ? 22 : 19 + 3 * u;
        const y = 35 - 4 * arc7(u);
        if (f.kind === "bind") {
          box(20, 35, 15, 13, teal);
          box(21, 33, 13, 13, PALE3);
        }
        paper4(x, y, f.kind === "bind" ? mint : GOLD2);
        if (f.kind === "bind") box(21, y, 2, 12, rust);
        else box(x + 3, y - 1, 4, 2, GOLD2);
        return glint(x + 10, y, bump5(t, 1.1, 1.88));
      }
      case "blueprint":
      case "scroll":
        return blueprint3(t, f.kind === "scroll");
      case "mcp": {
        const failed = f.link === "failed", connected = f.link === "running";
        const n = Math.min(f.count ?? 1, 4), color = failed ? red : connected ? GOLD2 : mint;
        box(27, 29, 9, 18, GRAY2);
        box(28, 30, 7, 16, ink3);
        for (let i = 0; i < n; i++) {
          box(29, 31 + 4 * i, 3, 2, color);
          box(33, 31 + 4 * i, 1, 2, PALE3);
        }
        const x = connected ? 18 + 8 * p(t, 0, 0.85) : 26 - 6 * p(t, 0, 0.83);
        const y = 32 + (failed ? 5 * bump5(t, 0.1, 1.46) : 0);
        line(16, 42, 19, 44, sky);
        line(19, 44, x, y + 1, sky);
        box(x - 2, y - 2, 5, 5, color);
        box(x + 3, y - 1, 2, 3, PALE3);
        if (connected) box(20, 42 - 8 * (t % 1), 2, 2, PAPER2);
        else if (!failed) check(21, 25);
        return;
      }
      case "toaster": {
        const y = 35 - (f.phase === "ready" ? 9 : 4) * bump5(t, 0.1, 2.1);
        panel(22, y, 10, 9, GOLD2);
        box(24, y + 1, 6, 6, cream);
        panel(18, 36, 17, 12, GRAY2);
        box(19, 37, 15, 9, ink3);
        box(21, 39, 3, 2, mint);
        box(25, 43, 6, 1.5, PALE3);
        return;
      }
      case "repair":
        box(17, 39, 5, 4, teal);
        box(30, 39, 6, 4, teal);
        box(21, 38, 4, 6, PALE3);
        box(27, 38, 4, 6, PALE3);
        if (f.phase === "fixed") {
          box(24, 39, 4, 3, mint);
          check(27, 29);
        } else {
          line(21 + beat, 36, 28, 28, GRAY2, 3);
          box(26, 26, 2, 4, PALE3);
          box(30, 28, 2, 4, PALE3);
          glint(26, 40, 0.7 + 0.3 * beat);
        }
        return;
      case "stack": {
        const n = (f.count ?? 1) * 2;
        for (let i = 0; i < n; i++) {
          const v = f.phase === "fall" ? p(t, 0, 0.48) : 0;
          const y = 45 - 3 * i * (1 - v) - 2 * bump5(t, i * 0.26, i * 0.26 + 0.43);
          box(18 + i % 2, y, 15, 3, GRAY2);
          box(19 + i % 2, y, 14, 2, i % 2 ? PAPER2 : cream);
        }
        return;
      }
      case "deal":
      case "inbox": {
        const n = Math.min(f.count ?? 2, 4);
        for (let i = 0; i < n; i++) {
          const u = p(t, 0.32 * i, 0.32 * i + 1.21);
          const x = f.kind === "deal" ? mix12(14, 21, u) : mix12(22, 16, u);
          letter3(x, 31 + i * 2 - 9 * arc7(u), [blue, mint, GOLD2, accent][i]);
        }
        return;
      }
      case "handin": {
        const u = p(t, 0.3, 1.39);
        box(21, 40, 15, 8, pine);
        paper4(16 + 8 * u, 33 - 10 * arc7(u) + 4 * u, accent);
        box(20, 42, 16, 6, teal);
        box(24, 44, 7, 1.5, mint);
        if (t > 1.28) check(28, 29);
        return;
      }
      case "nest":
        laptop2(t);
        return passenger(26, 31 - 6 * bump5(t, 0.14, 1.48), accent);
      case "watch": {
        box(24, 26, 5, 22, rust);
        disc(26, 36, 8, GOLD2);
        disc(26, 36, 6, cream);
        line(26, 36, 23, 34, pine);
        line(26, 36, 26 + 5 * sin(t * 5), 36 - 5 * cos(t * 5), INK2);
        box(25, 35, 2, 2, red);
        return;
      }
      case "fire": {
        const u = p(t, 0.45, 2.12);
        laptop2(0);
        for (let i = 0; i < 4; i++) {
          const h = (10 + abs(sin(t * 9 + i)) * 7) * (1 - u);
          box(21 + i * 3, 41 - h, 3, h, red);
          box(22 + i * 3, 41 - h * 0.6, 2, h * 0.6, GOLD2);
        }
        box(16, 38, 5, 9, red);
        box(17, 36, 3, 2, GRAY2);
        if (u > 0 && u < 1) for (let i = 0; i < 6; i++) {
          const v = (t * 2 + i / 6) % 1;
          box(19 + 13 * v, 36 - 7 * arc7(v) + 4 * v, 2, 2, i % 2 ? sky : PAPER2);
        }
        return;
      }
      case "run":
        loop4(26, 36 + beat, violet);
        box(16, 45, 20, 3, pine);
        for (let i = 0; i < 4; i++) box(17 + 5 * i + beat, 46, 2, 1, mint);
        return;
      case "fan": {
        box(25, 34, 3, 12, GRAY2);
        box(21, 46, 11, 2, PALE3);
        for (let i = 0; i < 3; i++) {
          const a = 2 * PI * i / 3 + t * 8;
          disc(26 + 5 * cos(a), 34 + 5 * sin(a), 3, sky);
        }
        disc(26, 34, 2, teal);
        box(16, 34 + beat, 4, 1, PALE3);
        return;
      }
      case "pillow":
      case "nap":
        if (f.kind === "pillow") loop4(23, 44, asleep);
        sprite(24 + bob, 30 - beat, ["#####", "...#.", "..#..", ".#...", "#####"], { "#": PALE3 });
        return;
      case "sand": {
        const n = round(5 * (f.progress ?? 0.5));
        box(20, 29, 14, 2, PALE3);
        box(20, 46, 14, 2, PALE3);
        for (const i of [-1, 1]) {
          line(27 + i * 5, 31, 27, 38, sky, 1);
          line(27, 38, 27 + i * 5, 46, sky, 1);
        }
        box(24, 32, 6, 5 - n, GOLD2);
        box(23, 46 - n, 8, n, GOLD2);
        box(27, 38 + 2 * beat, 1, 2, GOLD2);
        return;
      }
      case "alarm":
        disc(26 + bob, 38, 8, red);
        disc(26 + bob, 38, 6, cream);
        line(26 + bob, 38, 26 + bob, 34, INK2);
        line(26 + bob, 38, 29 + bob, 39, INK2);
        for (const i of [-1, 1]) box(24 + i * 6 + bob, 28 + i * beat, 5, 3, GOLD2);
        return;
      case "fold":
      case "summary": {
        const u = f.kind === "fold" ? t % 2 / 2 : p(t, 0, 2.3);
        const n = round(9 * (1 - u));
        for (let i = 0; i < 3; i++) {
          box(19 + i % 2, 43 - i * (2 + n * 0.52), 15, 3 + n * 0.5, i % 2 ? PALE3 : PAPER2);
          box(21, 44 - i * (2 + n * 0.52), 8, 1, GRAY2);
        }
        box(17, 46, 19, 2, teal);
        box(18, 34 - n, 17, 4, teal);
        box(22, 30 - n, 9, 4, PALE3);
        if (f.kind === "summary" && u === 1) check(26, 25);
        return;
      }
      case "fixed":
        laptop2(t);
        return check(27, 27 + bob);
      case "oops":
      case "shield": {
        laptop2(0);
        const shield2 = f.kind === "shield", u = p(t, 0.08, 1.18), bounce = p(t, 1.18, 2.35);
        const x = 30 - 17 * u + (shield2 ? 17 : 7) * bounce;
        const y = 34 - 15 * arc7(u) - (shield2 ? 12 : 5) * arc7(bounce) + 6 * bounce;
        if (shield2) {
          box(12, 33, 7, 5, PALE3);
          box(13, 34, 5, 2, ink3);
        }
        if (t < 2.5) sprite(x, y, ["xx.....xx", "xxx...xxx", ".xxx.xxx.", "..xxxxx..", "...xxx...", "..xxxxx..", ".xxx.xxx.", "xxx...xxx", "xx.....xx"], { x: red }, (u * 1.35 + bounce * 0.76) * 2 * PI);
        return;
      }
    }
  }
  function passenger(x, y, c) {
    box(x - 3, y - 5, 6, 4, CLAY2);
    box(x - 4, y - 3, 8, 1, CLAY2);
    for (const i of [-2, 1]) {
      box(x + i, y - 4, 1, 1, INK2);
      box(x + i, y - 1, 1, 1, CLAY2);
    }
    box(x - 2, y - 6, 4, 1, c);
    box(x - 1, y - 7, 2, 1, c);
  }

  // src/mini-art.ts
  var hats = [GOLD2, GREEN2, BLUE2, RED2, "#ee8fb4", MINT2, "#a89af0", PALE3];
  var hatColor = (id) => hats[id % hats.length];
  function drawMini2(actor, frame3) {
    const old = { ...paint2 };
    const color = hatColor(actor.id);
    const { kind, time: t } = frame3;
    const tap = actor.still ? 0 : round(sin(t * 13 + actor.id));
    const doze = actor.sleep && kind !== "wave";
    const giving = kind === "handin" || kind === "scroll";
    const running = kind === "run";
    const blink3 = !actor.still && (t + actor.id * 0.24) % 3.4 < 0.12;
    const wave5 = kind === "wave";
    const top = doze ? 39 : 37 + (tap > 0 && !giving && !wave5 ? 1 : 0);
    const tools = [];
    const body3 = [];
    try {
      Object.assign(paint2, {
        parts: tools,
        origin: 0,
        drop: 0,
        into: 1,
        window: void 0,
        fit: void 0,
        isCoarse: false,
        isCoarsest: false,
        wider: 0,
        turned: 0,
        lean: 0,
        dip: 0,
        shrug: 0,
        isAside: false
      });
      within2(0, 0, 38, 48, () => {
        prop2(frame3, actor.nested !== void 0 && kind === "nest" ? hatColor(actor.nested) : color);
        if (actor.nested !== void 0 && kind === "terminal") passenger(26, 32, hatColor(actor.nested));
      });
      paint2.parts = body3;
      within2(0, 0, 38, 48, () => {
        const on = worn2(actor.look);
        miniLegs2(2, running ? tap + 1 : 0);
        const raised = wave5 ? 5 + tap : giving || kind === "alarm" ? 3 : 0;
        const left = top + 4 - raised, right = top + (doze ? 4 : 3) - tap;
        box(1, left, 3, 2, CLAY2);
        if (raised > 1) box(2, left + 1, 2, raised, CLAY2);
        box(14, right, 3, 2, CLAY2);
        on?.arm(2, left, false);
        on?.arm(15, right, true);
        on?.side(2, left + 2, top + 5, false);
        on?.side(15, right + 2, top + 5, true);
        box(3, top, 12, 46 - top, CLAY2);
        if (on) on.body(3, top, 46);
        else ownHat2(3, top, color);
        on?.face(6, top + 2);
        for (const x of [6, 13]) {
          if (blink3 || doze || kind === "oops" && abs(t - 1.18) < 0.18) box(x - 1, top + 3, 2, 1, INK2);
          else if (wave5 || giving && t > 1.3) {
            box(x - 1, top + 3, 3, 1, INK2);
            box(x, top + 2, 1, 1, INK2);
          } else box(x, top + 2, 1, 2, INK2);
        }
        if (actor.leader !== void 0) box(4, 44, 3, 1.5, hatColor(actor.leader));
        if (actor.halo && !running && kind !== "pillow") {
          const high = Math.min(top - 3, ...body3.map((a) => a[1]));
          loop4(9, high - 4 - (actor.still ? 0 : round(0.65 * sin(t * 3))), actor.sleep ? asleep : violet);
        }
      });
    } finally {
      Object.assign(paint2, old);
    }
    return { body: body3, tools };
  }
  var ease6 = (t) => t * t * (3 - 2 * t);
  function lower(parts, distance) {
    if (distance <= 0) return parts;
    const dy = round(32 * ease6(Math.min(1, distance)));
    const out = [];
    for (const [x, y, w, h, c] of parts) {
      if (y + dy < 48) out.push([x, y + dy, w, Math.min(h, 48 - y - dy), c]);
    }
    return out;
  }
  var MiniMotion = class {
    last;
    from;
    frame(key3, kind, art2, step3, instant) {
      const old = this.last;
      if (instant || !old) this.from = void 0;
      else if (old.key !== key3 || old.kind !== kind) this.from = { art: old.art, step: step3, swap: old.key !== key3 };
      let shown = art2;
      if (this.from) {
        const { art: prev, step: start, swap } = this.from;
        const u = (step3 - start) / (swap ? 6 : 4);
        if (u >= 2) this.from = void 0;
        else {
          const near3 = u < 1 ? prev : art2;
          const drop = u < 1 ? u : 2 - u;
          shown = { body: swap ? lower(near3.body, drop) : art2.body, tools: lower(near3.tools, drop) };
        }
      }
      this.last = { key: key3, kind, art: shown };
      return [...shown.body, ...shown.tools];
    }
  };

  // src/crew.ts
  var Assistant = class {
    gestures = new Gestures();
    reactions = new Reactions();
    waved = -Infinity;
    lastStep = -Infinity;
    start = 0;
    last;
    wave(step3) {
      this.waved = step3;
    }
    update(m, step3, choices, hidden3) {
      if (!this.last || m.act !== this.last.act || m.focus !== this.last.focus) this.start = step3;
      const own = {
        ...m,
        planDelivered: void 0,
        tiny: m.helpers.map((id) => ({ id, of: m.id }))
      };
      this.gestures.update(own, step3, choices, true);
      this.reactions.update(m, step3);
      this.last = m;
      if (hidden3) this.forget();
    }
    forget() {
      this.gestures.clear();
      if (this.last?.act !== "compact") this.reactions.clear();
      this.waved = -Infinity;
    }
    frame(p2, step3, now, still, choices, halo) {
      if (this.lastStep >= 0 && step3 - this.lastStep > 1) this.forget();
      this.lastStep = step3;
      const m = p2.member;
      const outcome2 = resultFrame(p2, now, still);
      if (outcome2 && enabled(choices, outcome2.kind)) return outcome2;
      if (!still && step3 - this.waved < 36) return { kind: "wave", time: (step3 - this.waved) / 30 };
      const reaction = this.reactions.frame(step3, still);
      const gesture = this.gestures.frame(step3, still, choices, halo, now);
      if (reaction && !(gesture?.phase === "fall" && reaction.kind === "fold")) return reaction;
      if (gesture && gesture.kind !== "candy" && !(p2.offered && (gesture.kind === "bind" || gesture.kind === "blueprint")))
        return { ...gesture, kind: gesture.kind };
      const t = (step3 - this.start) / 30;
      const loop5 = (kind) => still ? gestures[kind].pose : t % gestures[kind].duration;
      if (m.question && enabled(choices, "bell")) return { kind: "bell", time: loop5("bell") };
      if (m.act === "sleep") return { kind: "nap", time: still ? 0 : t };
      if (m.mcp?.state === "running" && enabled(choices, "mcp")) {
        return { kind: "mcp", time: still ? 1.1 : t, link: "running", count: m.mcp.count };
      }
      if (m.focus && enabled(choices, m.focus) && m.focus !== "bind" && m.focus !== "note") {
        return { kind: m.focus, time: loop5(m.focus) };
      }
      if (m.act === "stuck" && enabled(choices, "repair")) return { kind: "repair", time: loop5("repair") };
      const quiet = ["pause", "spent", "lost", "idle"].includes(m.act);
      return { kind: quiet ? "quiet" : "terminal", time: still ? 0 : t + m.id * 0.41 };
    }
  };
  var Crew = class {
    rotation = new Rotation();
    desks = /* @__PURE__ */ new WeakMap();
    order = [];
    players = /* @__PURE__ */ new WeakMap();
    motions = [];
    inScreen = false;
    wasVisible = /* @__PURE__ */ new Set();
    started = false;
    hidden = false;
    update(d, step3, choices, hidden3 = false) {
      this.hidden = hidden3;
      this.rotation.update(d, choices, (p2) => {
        if (p2.member.guest) return;
        let player = this.players.get(p2);
        if (!player) this.players.set(p2, player = new Assistant());
        player.update(p2.member, step3, choices, hidden3 || this.started && !this.wasVisible.has(p2));
      }, hidden3);
      if (!this.rotation.count) {
        this.motions = [];
        this.inScreen = this.started = false;
        this.wasVisible.clear();
      }
    }
    wave(index, step3) {
      const p2 = this.order[index];
      if (p2?.member.guest) this.desks.get(p2)?.wave();
      else if (p2) this.players.get(p2)?.wave(step3);
    }
    paint(picture6, allocation, engine2, now, halo, headroom) {
      const count = allocation.near + allocation.away;
      this.inScreen = count === 0 && this.rotation.count > 0;
      const list3 = [...this.rotation.frame(this.inScreen ? 1 : count, now)];
      list3.sort((a, b) => Number(!!b.member.guest) - Number(!!a.member.guest));
      this.order = list3;
      this.started = true;
      this.wasVisible = new Set(list3);
      this.motions.length = list3.length;
      const widths = [];
      const slots = list3.map((p2, i) => {
        const m = p2.member;
        const motion2 = this.motions[i] ??= new MiniMotion();
        if (m.guest) {
          let desk2 = this.desks.get(p2);
          if (!desk2) this.desks.set(p2, desk2 = new GuestDesk());
          const away = picture6.visiting === m.id;
          const art3 = desk2.draw(m, engine2, engine2.live.wants.minis[p2.look] ?? {}, away);
          const raw2 = motion2.frame(p2, away ? "away" : "guest", art3, engine2.steps, engine2.still || this.hidden);
          widths.push(this.inScreen ? HELPER_WIDTH : GUEST_WIDTH);
          return this.inScreen ? resizeGuest(raw2, HELPER_WIDTH) : raw2;
        }
        widths.push(HELPER_WIDTH);
        const show3 = halo && !!m.persistent;
        const player = this.players.get(p2);
        const frame3 = player.frame(p2, engine2.steps, now, engine2.still, engine2.live.chosen, show3);
        const art2 = drawMini2({
          id: m.id,
          look: engine2.live.wants.minis[p2.look] ?? {},
          halo: show3,
          sleep: m.act === "sleep",
          nested: m.helpers[0],
          leader: m.of,
          still: engine2.still
        }, frame3);
        return motion2.frame(p2, frame3.kind, art2, engine2.steps, engine2.still || this.hidden);
      });
      const glass = monitor4(picture6, this.inScreen ? slots[0] : void 0, this.rotation.pending, headroom);
      this.hidden = false;
      return { ...picture6, team: { ...allocation, slots: this.inScreen ? [] : slots, widths: this.inScreen ? [] : widths, monitor: glass } };
    }
    get onScreen() {
      return this.inScreen;
    }
  };
  function resizeGuest(parts, width2) {
    const k = width2 / GUEST_WIDTH;
    return parts.map(([x, y, w, h, c]) => [x * k, HEIGHT + (y - HEIGHT) * k, w * k, h * k, c]);
  }
  var teams = /* @__PURE__ */ new WeakMap();
  function teamOf2(actor) {
    let crew = teams.get(actor);
    if (!crew) teams.set(actor, crew = new Crew());
    return crew;
  }
  function withTeams(pictures, engines, view, limit, halo, now = Date.now()) {
    const crews = engines.map(teamOf2);
    const demand = crews.map((c) => Math.min(c.rotation.count, limit));
    if (!demand.some(Boolean)) return pictures;
    const reserved = pictures.map((p2, i) => demand[i] ? { ...p2, span: WIDTH - 8 } : p2);
    const seats2 = planTeams(reserved, demand, view);
    const headroom = Math.max(0, view.height / view.zoom - HEIGHT);
    const output = reserved.map((p2, i) => crews[i].paint(p2, seats2[i], engines[i], now, halo, headroom));
    const lane = view.gap ? (view.width - view.gap) / 2 : view.width;
    for (const side of ["left", "right"]) {
      let used = 0;
      const guests = [];
      for (const p2 of output) {
        const team = p2.team;
        if (team.side === side) used += p2.span ?? (p2.resting === "idle" ? 48 : WIDTH - 8);
        for (const [i, w] of team.widths.entries()) {
          if (i < team.near !== (team.side === side)) continue;
          used += HELPER_WIDTH;
          if (w > HELPER_WIDTH) guests.push({ team, i });
        }
      }
      if (!guests.length) continue;
      const spare = Math.max(0, lane / Math.min(view.zoom, view.height / HEIGHT) - used);
      const width2 = Math.min(GUEST_WIDTH, HELPER_WIDTH + spare / guests.length);
      if (width2 < GUEST_WIDTH) for (const { team, i } of guests) {
        team.widths[i] = width2;
        team.slots[i] = resizeGuest(team.slots[i], width2);
      }
    }
    return output;
  }
  function drawn(p2) {
    return p2.team ? p2.team.slots.length + Number(!p2.team.slots.length && !!p2.team.monitor) : p2.room;
  }

  // src/zh.ts
  var zh = {
    "Wardrobe": "\u8863\u67DC",
    "Crews": "\u56E2\u961F",
    "Favorites": "\u6536\u85CF",
    "Schedule": "\u5B9A\u65F6\u6362\u88C5",
    "Motion": "\u52A8\u4F5C",
    "Preferences": "\u8BBE\u7F6E",
    "Done": "\u5B8C\u6210",
    "Animated Codex companion": "Codex \u52A8\u753B\u4F19\u4F34",
    "Standing by": "\u7B49\u4F60\u56DE\u6765",
    "Waiting for a timer": "\u5B9A\u65F6\u7B49\u5F85\u4E2D\uFF0C\u6B63\u5728\u6253\u76F9",
    "Thinking": "\u6B63\u5728\u601D\u8003",
    "Paused": "\u5DF2\u6682\u505C",
    "Disconnected": "\u8FDE\u63A5\u4E2D\u65AD",
    "Usage limit": "\u5DF2\u8FBE\u7528\u91CF\u4E0A\u9650",
    "Compacting": "\u6B63\u5728\u538B\u7F29\u4E0A\u4E0B\u6587",
    "Finished": "\u4EFB\u52A1\u5B8C\u6210",
    "Running a command": "\u6B63\u5728\u8FD0\u884C\u547D\u4EE4",
    "Editing": "\u6B63\u5728\u4FEE\u6539\u6587\u4EF6",
    "Reading": "\u6B63\u5728\u9605\u8BFB",
    "Browsing": "\u6B63\u5728\u6D4F\u89C8\u7F51\u9875",
    "Writing": "\u6B63\u5728\u5199\u56DE\u590D",
    "Coordinating": "\u6B63\u5728\u534F\u8C03\u5B50\u4EE3\u7406",
    "Retrying": "\u6B63\u5728\u91CD\u8BD5",
    "Dress": "\u9009\u62E9\u6210\u5458",
    "Hats": "\u5E3D\u5B50",
    "Clothes": "\u8863\u670D",
    "Extras": "\u914D\u9970",
    "\u2605 Saved": "\u2605 \u5DF2\u6536\u85CF",
    "\u2606 Save crew": "\u2606 \u6536\u85CF\u56E2\u961F",
    "None": "\u65E0",
    "Original": "\u539F\u59CB\u88C5\u626E",
    "Save a crew in Wardrobe to keep its six outfits here.": "\u5728\u8863\u67DC\u4E2D\u6536\u85CF\u56E2\u961F\uFF0C\u5C31\u80FD\u628A\u516D\u4F4D\u6210\u5458\u7684\u88C5\u626E\u4E00\u8D77\u4FDD\u5B58\u5230\u8FD9\u91CC\u3002",
    "Choose a look for Codex and all five agents.": "\u4E3A Codex \u548C\u4E94\u4F4D\u5C0F\u52A9\u624B\u9009\u62E9\u4E00\u5957\u88C5\u626E\u3002",
    "Remove selected crew": "\u79FB\u9664\u5F53\u524D\u6536\u85CF",
    "Schedule the current outfits in local time. The first matching schedule wins.": "\u6309\u672C\u5730\u65F6\u95F4\u81EA\u52A8\u6362\u4E0A\u5F53\u524D\u88C5\u626E\u3002\u65F6\u6BB5\u91CD\u53E0\u65F6\u4F18\u5148\u4F7F\u7528\u6392\u5728\u524D\u9762\u7684\u65B9\u6848\u3002",
    "Days": "\u65E5\u671F",
    "Every day": "\u6BCF\u5929",
    "Weekdays": "\u5DE5\u4F5C\u65E5",
    "Weekends": "\u5468\u672B",
    "From": "\u5F00\u59CB",
    "To": "\u7ED3\u675F",
    "to": "\u81F3",
    "Add schedule": "\u6DFB\u52A0\u65F6\u6BB5",
    "On": "\u542F\u7528",
    "Off": "\u505C\u7528",
    "Move to top": "\u7F6E\u9876",
    "Remove": "\u79FB\u9664",
    "Animation": "\u52A8\u753B",
    "System motion": "\u8DDF\u968F\u7CFB\u7EDF",
    "Always animate": "\u59CB\u7EC8\u64AD\u653E",
    "Hold still": "\u9759\u6B62",
    "Agent limit": "\u5C0F\u52A9\u624B\u4E0A\u9650",
    "Fit available space": "\u6309\u53EF\u7528\u5BBD\u5EA6\u81EA\u52A8\u5B89\u6392",
    "Hide agents": "\u9690\u85CF\u5C0F\u52A9\u624B",
    "Reset motion": "\u91CD\u7F6E\u52A8\u4F5C",
    "Turning up": "\u51FA\u573A\u65B9\u5F0F",
    "At the computer": "\u4F7F\u7528\u7535\u8111",
    "Lost in thought": "\u601D\u8003\u65F6\u7684\u5C0F\u52A8\u4F5C",
    "Waiting for you": "\u7B49\u5F85\u65F6\u7684\u5C0F\u52A8\u4F5C",
    "Messaging a subagent": "\u8054\u7CFB\u5B50\u4EE3\u7406",
    "Letters between sessions": "\u4F1A\u8BDD\u4E4B\u95F4\u4F20\u4FE1",
    "Out of usage": "\u7528\u91CF\u8017\u5C3D",
    "Character": "\u89D2\u8272",
    "Builder\u2019s helmet": "\u5DE5\u4EBA\u5B89\u5168\u5E3D",
    "Foreman\u2019s helmet": "\u5DE5\u5934\u5B89\u5168\u5E3D",
    "Welding mask": "\u710A\u63A5\u9762\u7F69",
    "Business suit": "\u5546\u52A1\u897F\u88C5",
    "Navy suit": "\u85CF\u9752\u897F\u88C5",
    "Grey suit": "\u7070\u8272\u897F\u88C5",
    "Brown suit": "\u68D5\u8272\u897F\u88C5",
    "Green suit": "\u7EFF\u8272\u897F\u88C5",
    "Burgundy suit": "\u9152\u7EA2\u897F\u88C5",
    "Builder\u2019s dungarees": "\u5DE5\u88C5\u80CC\u5E26\u88E4",
    "Check shirt and tool belt": "\u683C\u5B50\u886C\u8863\u4E0E\u5DE5\u5177\u8170\u5E26",
    "Foreman\u2019s vest and tie": "\u5DE5\u5934\u9A6C\u7532\u4E0E\u9886\u5E26",
    "Painter\u2019s overalls": "\u6CB9\u6F06\u5DE5\u8FDE\u4F53\u670D",
    "Leather apron": "\u76AE\u56F4\u88D9",
    "Builder\u2019s hammer": "\u94C1\u9524",
    "Wrench": "\u6273\u624B",
    "Paint roller": "\u6EDA\u7B52\u5237",
    "Clipboard": "\u5199\u5B57\u677F",
    "Welding torch": "\u710A\u67AA",
    "Gentleclawds": "\u7EC5\u58EB Clawd",
    "Clawd the Builder": "\u5EFA\u7B51\u5C0F\u961F",
    "Serious Business": "\u5546\u52A1\u7CBE\u82F1",
    "Dr Clawd": "Clawd \u533B\u751F",
    "Let Him Cook": "\u53A8\u623F\u5C0F\u961F",
    "Shiver Me Tokens": "\u6D77\u76D7\u5C0F\u961F",
    "God Save the Clawd": "\u7687\u5BB6\u536B\u961F",
    "Builders (old)": "\u5EFA\u7B51\u5C0F\u961F\uFF08\u65E7\u7248\uFF09",
    "Shivers": "\u6253\u5BD2\u6218",
    "Blue cloud": "\u7ECF\u5178\u84DD\u4E91",
    "Peach cloud": "\u665A\u971E\u6A59\u4E91",
    "Agent 1": "\u52A9\u624B 1",
    "1 agent": "1 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 2": "\u52A9\u624B 2",
    "2 agents": "2 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 3": "\u52A9\u624B 3",
    "3 agents": "3 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 4": "\u52A9\u624B 4",
    "4 agents": "4 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 5": "\u52A9\u624B 5",
    "5 agents": "5 \u4F4D\u5C0F\u52A9\u624B",
    "Santa hat": "\u5723\u8BDE\u5E3D",
    "Chef\u2019s hat": "\u53A8\u5E08\u5E3D",
    "Hard hat": "\u5B89\u5168\u5E3D",
    "Cowboy hat": "\u725B\u4ED4\u5E3D",
    "Wizard\u2019s hat": "\u5DEB\u5E08\u5E3D",
    "Space helmet": "\u592A\u7A7A\u5934\u76D4",
    "Crown": "\u738B\u51A0",
    "Graduation cap": "\u5B66\u58EB\u5E3D",
    "Headband": "\u53D1\u5E26",
    "Antennae": "\u89E6\u89D2",
    "Big bow": "\u5927\u8774\u8776\u7ED3",
    "Top hat": "\u9AD8\u9876\u793C\u5E3D",
    "Bowler hat": "\u5706\u9876\u793C\u5E3D",
    "Straw hat": "\u8349\u5E3D",
    "Frog hood": "\u9752\u86D9\u5934\u5957",
    "Rubber duck": "\u5C0F\u9EC4\u9E2D",
    "Beret": "\u8D1D\u96F7\u5E3D",
    "Pumpkin": "\u5357\u74DC",
    "Reindeer antlers": "\u9A6F\u9E7F\u89D2",
    "Christmas tree": "\u5723\u8BDE\u6811",
    "Beanie": "\u6BDB\u7EBF\u5E3D",
    "Cap": "\u9E2D\u820C\u5E3D",
    "Flower": "\u5C0F\u82B1",
    "Sprout": "\u5AE9\u82BD",
    "Bright idea": "\u7075\u611F\u706F\u6CE1",
    "Mushroom": "\u8611\u83C7",
    "Pirate hat": "\u6D77\u76D7\u5E3D",
    "Viking helmet": "\u7EF4\u4EAC\u5934\u76D4",
    "Party hat": "\u6D3E\u5BF9\u5E3D",
    "Propeller cap": "\u87BA\u65CB\u6868\u5E3D",
    "Headphones": "\u8033\u673A",
    "Halo": "\u5149\u73AF",
    "Bunny ears": "\u5154\u8033",
    "Cat ears": "\u732B\u8033",
    "Fried egg": "\u714E\u86CB",
    "Stack of books": "\u4E00\u645E\u4E66",
    "Traffic cone": "\u8DEF\u9525",
    "Umbrella hat": "\u96E8\u4F1E\u5E3D",
    "Sailor\u2019s cap": "\u6C34\u624B\u5E3D",
    "Headscarf": "\u5934\u5DFE",
    "Nurse\u2019s cap": "\u62A4\u58EB\u5E3D",
    "Doctor\u2019s mirror": "\u533B\u751F\u989D\u955C",
    "Jester\u2019s hat": "\u5C0F\u4E11\u5E3D",
    "Elf\u2019s hat": "\u7CBE\u7075\u5E3D",
    "Sheep\u2019s wool": "\u7F8A\u6BDB\u5377",
    "Cow\u2019s horns": "\u725B\u89D2",
    "Pig\u2019s ears": "\u732A\u8033",
    "Hen\u2019s comb": "\u9E21\u51A0",
    "Eggshell": "\u86CB\u58F3",
    "Football": "\u8DB3\u7403",
    "Clapperboard": "\u573A\u8BB0\u677F",
    "New Year headband": "\u65B0\u5E74\u5934\u5E26",
    "Alarm clock": "\u95F9\u949F",
    "Nightcap": "\u7761\u5E3D",
    "Hair curlers": "\u5377\u53D1\u7B52",
    "Sleep mask": "\u7761\u7720\u773C\u7F69",
    "Suit": "\u897F\u88C5",
    "Chef\u2019s jacket": "\u53A8\u5E08\u670D",
    "Hi-vis vest": "\u53CD\u5149\u80CC\u5FC3",
    "Sheriff": "\u8B66\u957F\u5236\u670D",
    "Wizard\u2019s robe": "\u5DEB\u5E08\u957F\u888D",
    "Space suit": "\u822A\u5929\u670D",
    "Royal robe": "\u738B\u5BA4\u957F\u888D",
    "Graduation gown": "\u5B66\u4F4D\u670D",
    "Karate suit": "\u7A7A\u624B\u9053\u670D",
    "Bee": "\u871C\u8702\u88C5",
    "Present": "\u793C\u7269\u76D2",
    "Tuxedo": "\u71D5\u5C3E\u670D",
    "Waistcoat and tie": "\u9A6C\u7532\u9886\u5E26",
    "Holiday shirt": "\u5EA6\u5047\u886C\u886B",
    "Raincoat": "\u96E8\u8863",
    "Bathrobe": "\u6D74\u888D",
    "Striped jumper": "\u6761\u7EB9\u6BDB\u8863",
    "Skeleton": "\u9AB7\u9AC5\u88C5",
    "Christmas jumper": "\u5723\u8BDE\u6BDB\u8863",
    "Santa suit": "\u5723\u8BDE\u8001\u4EBA\u88C5",
    "Glitter jacket": "\u4EAE\u7247\u5916\u5957",
    "Hoodie": "\u8FDE\u5E3D\u886B",
    "Varsity jacket": "\u68D2\u7403\u5939\u514B",
    "Heart T-shirt": "\u7231\u5FC3\u77ED\u8896",
    "Strawberry": "\u8349\u8393\u88C5",
    "Lab coat": "\u5B9E\u9A8C\u670D",
    "Scrubs": "\u624B\u672F\u670D",
    "Dungarees": "\u80CC\u5E26\u88E4",
    "Striped apron": "\u6761\u7EB9\u56F4\u88D9",
    "Football shirt": "\u8DB3\u7403\u886B",
    "Superhero": "\u8D85\u7EA7\u82F1\u96C4\u88C5",
    "Pyjamas": "\u7761\u8863",
    "Moon and stars pyjamas": "\u6708\u4EAE\u661F\u661F\u7761\u8863",
    "Bear onesie": "\u5C0F\u718A\u8FDE\u4F53\u670D",
    "Dinosaur onesie": "\u6050\u9F99\u8FDE\u4F53\u670D",
    "Watermelon": "\u897F\u74DC\u88C5",
    "Cardboard box": "\u7EB8\u7BB1",
    "Rubber ring": "\u6E38\u6CF3\u5708",
    "Snowman": "\u96EA\u4EBA\u88C5",
    "Ghost": "\u5E7D\u7075\u88C5",
    "Penguin": "\u4F01\u9E45\u88C5",
    "Duck suit": "\u9E2D\u5B50\u88C5",
    "Cow": "\u5976\u725B\u88C5",
    "Fleece": "\u7F8A\u7F94\u7ED2",
    "Monocle on a chain": "\u94FE\u5F0F\u5355\u7247\u955C",
    "Plain monocle": "\u5355\u7247\u955C\u6846",
    "Monocle with glass": "\u5355\u7247\u773C\u955C",
    "Round glasses": "\u5706\u6846\u773C\u955C",
    "Sunglasses": "\u58A8\u955C",
    "3D glasses": "\u7ACB\u4F53\u773C\u955C",
    "Heart glasses": "\u7231\u5FC3\u773C\u955C",
    "Eyepatch": "\u72EC\u773C\u773C\u7F69",
    "Hero mask": "\u82F1\u96C4\u9762\u7F69",
    "Snorkel": "\u547C\u5438\u7BA1",
    "Moustache": "\u5C0F\u80E1\u5B50",
    "White beard": "\u767D\u80E1\u5B50",
    "Red nose": "\u7EA2\u9F3B\u5B50",
    "Rosy cheeks": "\u816E\u7EA2",
    "Whiskers": "\u732B\u987B",
    "Face mask": "\u53E3\u7F69",
    "Pencil behind his ear": "\u8033\u540E\u94C5\u7B14",
    "Scarf": "\u56F4\u5DFE",
    "Bow tie": "\u9886\u7ED3",
    "Tie": "\u9886\u5E26",
    "Neckerchief": "\u65B9\u5DFE",
    "Gold medal": "\u91D1\u724C",
    "Work badge": "\u5DE5\u724C",
    "Collar with a bell": "\u94C3\u94DB\u9879\u5708",
    "Little bird": "\u5C0F\u9E1F",
    "Angel wings": "\u5929\u4F7F\u7FC5\u8180",
    "Bat wings": "\u8759\u8760\u7FC5\u8180",
    "Stethoscope": "\u542C\u8BCA\u5668",
    "Pig\u2019s snout": "\u732A\u9F3B\u5B50",
    "Beak": "\u9E1F\u5599",
    "Party horn": "\u6D3E\u5BF9\u5587\u53ED",
    "Teddy": "\u6CF0\u8FEA\u718A",
    "Sparkler": "\u4ED9\u5973\u68D2",
    "Gentlemen": "\u7EC5\u58EB\u56E2",
    "Pirates": "\u6D77\u76D7\u56E2",
    "Dr Codex": "\u533B\u7597\u5C0F\u961F",
    "Kitchen": "\u53A8\u623F",
    "Building site": "\u5EFA\u7B51\u5DE5\u5730",
    "Royal court": "\u738B\u5BA4",
    "Wizard school": "\u9B54\u6CD5\u5B66\u6821",
    "Santa\u2019s workshop": "\u5723\u8BDE\u5DE5\u574A",
    "Space mission": "\u592A\u7A7A\u63A2\u7D22",
    "Wild West": "\u897F\u90E8\u725B\u4ED4",
    "Beehive": "\u8702\u5DE2",
    "Farm": "\u519C\u573A",
    "Mother duck": "\u9E2D\u5988\u5988",
    "Halloween": "\u4E07\u5723\u8282",
    "New Year": "\u65B0\u5E74",
    "Snowman and penguins": "\u96EA\u4EBA\u548C\u4F01\u9E45",
    "Laboratory": "\u5B9E\u9A8C\u5BA4",
    "Football team": "\u8DB3\u7403\u961F",
    "Garden": "\u82B1\u56ED",
    "Film crew": "\u7535\u5F71\u5267\u7EC4",
    "Classic": "\u7ECF\u5178",
    "Sleepover": "\u7761\u8863\u6D3E\u5BF9",
    "Looks around": "\u4E1C\u5F20\u897F\u671B",
    "Looks at the message box": "\u770B\u5411\u8F93\u5165\u6846",
    "Yawns": "\u6253\u54C8\u6B20",
    "Stretches": "\u4F38\u61D2\u8170",
    "Taps his foot": "\u811A\u5C16\u6253\u62CD\u5B50",
    "Sways": "\u5DE6\u53F3\u6447\u6446",
    "Hums a tune": "\u54FC\u5C0F\u66F2",
    "Waves": "\u6325\u624B",
    "Has a coffee": "\u559D\u5496\u5561",
    "Reads a little book": "\u770B\u5C0F\u4E66",
    "Meets a butterfly": "\u9047\u89C1\u8774\u8776",
    "Sits down for a bit": "\u5750\u4E00\u4F1A\u513F",
    "Goes for a little stroll": "\u6563\u6B65",
    "Sneezes": "\u6253\u55B7\u568F",
    "Balances on one side": "\u5355\u811A\u7AD9\u7ACB",
    "Bounces a ball": "\u62CD\u7403",
    "Watches a sprout grow": "\u770B\u5AE9\u82BD\u957F\u5927",
    "Listens to music": "\u542C\u97F3\u4E50",
    "Catches a leaf on his head": "\u5934\u9876\u843D\u53F6",
    "Hides, then peeks": "\u8EB2\u8D77\u6765\u518D\u63A2\u5934",
    "Scratches his head": "\u6320\u5934",
    "Turns round": "\u8F6C\u4E2A\u8EAB",
    "Blows a bubble": "\u5439\u6CE1\u6CE1",
    "Sweeps up": "\u626B\u5730",
    "Moonwalks": "\u592A\u7A7A\u6B65",
    "Trips over nothing": "\u5E73\u5730\u7ECA\u4E00\u8DE4",
    "Laptop": "\u7B14\u8BB0\u672C\u7535\u8111",
    "Giant keyboard": "\u5DE8\u578B\u952E\u76D8",
    "Big keyboard": "\u5927\u952E\u76D8",
    "Small keyboard": "\u5C0F\u952E\u76D8",
    "Behind the laptop": "\u8EB2\u5728\u7535\u8111\u540E\u9762",
    "Hops twice": "\u8FDE\u8DF3\u4E24\u4E0B",
    "Climbs up": "\u722C\u4E0A\u6765",
    "Drops in": "\u4ECE\u5929\u800C\u964D",
    "Switches on": "\u5F00\u673A",
    "Comes up in a lift": "\u5750\u7535\u68AF",
    "Pops up and waves": "\u63A2\u5934\u6325\u624B",
    "Springs up": "\u5F39\u4E0A\u6765",
    "Sprouts": "\u53D1\u82BD",
    "Builds up": "\u62FC\u8D77\u6765",
    "Is delivered": "\u5FEB\u9012\u9001\u8FBE",
    "Bonks his forehead on the desk": "\u8111\u95E8\u78D5\u684C\u5B50",
    "Spins slowly round": "\u6162\u60A0\u60A0\u8F6C\u5708",
    "Juggles his three dots": "\u629B\u63A5\u4E09\u4E2A\u70B9",
    "Gets tangled in his thought": "\u88AB\u601D\u7EEA\u7F20\u4F4F",
    "Blows it up until it pops": "\u5439\u7834\u6C14\u6CE1",
    "Gets rained on": "\u5934\u9876\u4E0B\u96E8",
    "A paper plane": "\u7EB8\u98DE\u673A",
    "A call": "\u6253\u7535\u8BDD",
    "Pushed through the screen": "\u7A7F\u8FC7\u5C4F\u5E55",
    "Handed over": "\u4EB2\u624B\u9012\u4FE1",
    "Asleep on his keyboard": "\u8DB4\u5728\u952E\u76D8\u4E0A\u7761\u89C9",
    "Nightcap and cocoa": "\u7761\u5E3D\u4E0E\u70ED\u53EF\u53EF",
    "At the bar": "\u5750\u5728\u5427\u53F0\u65C1"
  };
  function chinese(value) {
    if (Object.hasOwn(zh, value)) return zh[value];
    return value.replace(/^Crew (\d+)$/, "\u56E2\u961F $1").replace(/^Every day,? /, "\u6BCF\u5929 ").replace(/^Weekdays,? /, "\u5DE5\u4F5C\u65E5 ").replace(/^Weekends,? /, "\u5468\u672B ").replace(/midnight/g, "00:00").replace("all day", "\u5168\u5929").replace(" to ", " \u81F3 ");
  }

  // src/clawd.ts
  var clawd_exports = {};
  __export(clawd_exports, {
    ARRIVE: () => ARRIVE2,
    CHEER: () => CHEER2,
    COMPUTER: () => COMPUTER2,
    CREWS: () => CREWS2,
    FRAMES_PER_TICK: () => FRAMES_PER_TICK2,
    IDLE: () => IDLE2,
    LETTER: () => LETTER2,
    MESSAGE: () => MESSAGE2,
    NOBODY: () => NOBODY2,
    SILLY: () => SILLY2,
    SPENT: () => SPENT2,
    WARDROBE: () => WARDROBE2,
    begin: () => begin2,
    betweenOf: () => betweenOf2,
    chosenFrom: () => chosenFrom2,
    deliver: () => deliver2,
    dropOf: () => dropOf2,
    everyoneFrom: () => everyoneFrom2,
    favouritesFrom: () => favouritesFrom2,
    frame: () => frame2,
    greet: () => greet2,
    hear: () => hear2,
    idleOf: () => idleOf2,
    isSameEveryone: () => isSameEveryone2,
    isTicked: () => isTicked2,
    move: () => move2,
    nextArrival: () => nextArrival2,
    paint: () => paint2,
    pick: () => pick4,
    pickPlace: () => pickPlace2,
    press: () => press2,
    step: () => step2,
    stepped: () => stepped2,
    stillOf: () => stillOf2,
    stillTimeOf: () => stillTimeOf2,
    tick: () => tick5,
    tickedOf: () => tickedOf2,
    timeOf: () => timeOf3,
    timetableFrom: () => timetableFrom2,
    toggle: () => tick3,
    typing: () => typing2,
    wearsAt: () => wearsAt2
  });

  // vendor/busy-clawd/hooks/dials.ts
  var DIALS = {
    // Only in the app. A terminal has its characters in one size.
    size: {
      group: "looks",
      title: "His size",
      comes: 100,
      steps: [
        [75, "75%"],
        [100, "100%"],
        [125, "125%"],
        [150, "150%"]
      ],
      less: "Makes him smaller",
      more: "Makes him larger"
    },
    idle: {
      group: "often",
      title: "Idles come",
      comes: 60,
      steps: [
        [20, "every 20 seconds"],
        [30, "every 30 seconds"],
        [40, "every 40 seconds"],
        [60, "every minute"],
        [90, "every 1\xBD minutes"],
        [120, "every 2 minutes"],
        [180, "every 3 minutes"],
        [300, "every 5 minutes"],
        [600, "every 10 minutes"],
        ["never", "never"]
      ],
      less: "Idles come more often",
      more: "Idles come less often"
    },
    first: {
      group: "often",
      title: "The first after an answer comes",
      comes: 4,
      steps: [
        [4, "after 4 seconds"],
        [10, "after 10 seconds"],
        [20, "after 20 seconds"],
        [30, "after 30 seconds"],
        ["same", "like the others"]
      ],
      less: "The first idle after an answer comes sooner",
      more: "The first idle after an answer comes later"
    },
    silly: {
      group: "often",
      title: "Gets silly in a long think",
      comes: 6,
      steps: [
        ["never", "never"],
        [20, "1 time in 20"],
        [10, "1 time in 10"],
        [6, "1 time in 6"],
        [3, "1 time in 3"],
        [2, "1 time in 2"],
        [1, "every time"]
      ],
      less: "Gets silly in a long think less often",
      more: "Gets silly in a long think more often"
    },
    cheer: {
      group: "often",
      title: "Celebrates answers",
      comes: 0,
      steps: [
        [0, "of any length"],
        [30, "over 30 seconds"],
        [60, "over 1 minute"],
        [300, "over 5 minutes"]
      ],
      less: "Celebrates shorter answers too",
      more: "Celebrates only longer answers"
    },
    sleep: {
      group: "long",
      title: "Falls asleep",
      comes: 300,
      steps: [
        [60, "after 1 minute"],
        [120, "after 2 minutes"],
        [180, "after 3 minutes"],
        [300, "after 5 minutes"],
        [600, "after 10 minutes"],
        [900, "after 15 minutes"],
        [1800, "after 30 minutes"],
        [3600, "after 1 hour"],
        ["never", "never"]
      ],
      less: "Falls asleep sooner",
      more: "Falls asleep later"
    },
    pause: {
      group: "long",
      title: "Stays at his desk if you stop Claude",
      comes: 30,
      steps: [
        [5, "for 5 seconds"],
        [10, "for 10 seconds"],
        [30, "for 30 seconds"],
        [60, "for 1 minute"],
        [120, "for 2 minutes"],
        [300, "for 5 minutes"]
      ],
      less: "Leaves his desk sooner if you stop Claude",
      more: "Stays at his desk longer if you stop Claude"
    },
    screen: {
      group: "long",
      title: "Each screen stays up for at least",
      comes: 1.5,
      steps: [
        [1.5, "1.5 seconds"],
        [3, "3 seconds"],
        [5, "5 seconds"]
      ],
      less: "Screens may change sooner",
      more: "Each screen stays up longer"
    }
  };
  var DIAL_IDS = Object.keys(DIALS);
  var setTo = (id, dials) => dials[id] ?? DIALS[id].comes;
  var tenthsOf = (id, dials) => {
    const is = setTo(id, dials);
    return typeof is === "number" ? is * 10 : Infinity;
  };
  var idlesIn = (isFirst, dials) => tenthsOf(isFirst && setTo("idle", dials) !== "never" && setTo("first", dials) !== "same" ? "first" : "idle", dials);

  // vendor/busy-clawd/hooks/trying.ts
  var FRAME3 = 1 / 3;
  var isOn = (live2, id) => isTrying(id, live2.chosen, live2.isInTerminal);
  var [RISES, SINKS3, FALLS4, RESTS5] = [13, 10, 14, 9];
  var [LANDS7, GIVES5, FLAT] = [[7.5, 10.5], [9, 14], 2.5];
  var pressed = (high) => Math.min(high, Math.max(FLAT, high * 0.55));
  var wants = (live2) => isOn(live2, "pile") ? (live2.doing.pile ?? 0) * PAGE : 0;
  var THROUGH_IT = ["stroll", "moonwalk", "trip"];
  var isInWay = (live2, { id }) => THROUGH_IT.includes(id) && (live2.trials.pile.high > 0 || wants(live2) > 0);
  var isSitting2 = ({ scene: scene3, swap, press: press3 }) => scene3 === "compact" && swap === void 0 && press3 !== void 0 && press3.up === 1 && press3.isLeaving !== true;
  var isPlaceTaken = ({ scene: scene3, computer: computer3, mouse: mouse2, phone: phone2 }) => scene3 === "bar" || scene3 === "nap" && computerAt2(computer3).bed(false).clock < 0 || phone2 !== void 0 && phone2.t > 0 || mouse2 !== void 0 && seatOf2(scene3, 0) !== -1 && isOnLeft(mouse2, computer3);
  var movePile = (live2, isStill, walksThrough) => {
    const { pile } = live2.trials;
    const high = wants(live2);
    if (pile.high === 0 && high === 0) return;
    if (high < pile.told) pile.isLess = true;
    pile.told = high;
    const isAway3 = isPlaceTaken(live2);
    if (isStill) return void Object.assign(pile, { high, risen: isAway3 ? 0 : RISES, ducked: 0, isLess: false, falls: void 0, rests: 0, from: void 0, give: 0 });
    pile.give = 0;
    if (live2.trials.minds?.what === "page") return;
    if (isSitting2(live2) && pile.risen === RISES) {
      const p2 = live2.press?.p ?? 0;
      if (p2 < LANDS7[0]) pile.from = pile.high;
      else if (pile.from !== void 0) pile.high = pile.from + (pressed(pile.from) - pile.from) * ease3(p2, ...LANDS7);
      if (p2 > GIVES5[0] && p2 < GIVES5[1]) pile.give = Math.sin((p2 - GIVES5[0]) / (GIVES5[1] - GIVES5[0]) * Math.PI);
      return;
    }
    delete pile.from;
    if (pile.isLess || isAway3) {
      if (pile.risen > 0) pile.ducked += 1;
      if (pile.ducked < SINKS3 && pile.risen > 0) return;
      Object.assign(pile, { high, risen: 0, ducked: 0, isLess: false });
      delete pile.falls;
    } else if (pile.risen < RISES) pile.risen += 1;
    else if (pile.falls !== void 0) {
      pile.falls += 1 / FALLS4;
      if (pile.falls < 1) return;
      pile.high = Math.min(high, pile.high + PAGE);
      pile.rests = RESTS5;
      delete pile.falls;
    } else if (pile.rests > 0) pile.rests -= 1;
    else if (pile.high < high && !walksThrough && live2.arriving === void 0 && live2.scene !== "compact") pile.falls = 0;
  };
  var pileOf = ({ trials: { pile } }) => {
    const { high, risen, ducked, give, falls } = pile;
    if (high === 0 && falls === void 0 || risen === 0) return void 0;
    const [up, down] = [risen / RISES - 1, ducked / SINKS3];
    return { high: high - give, drop: (high + 2) * (ducked > 0 ? down * down : -(2.4 * up ** 3 + 1.4 * up ** 2)), give: give / 2, falls };
  };
  var [LATE2, STILL2] = [90, 60];
  var STANDS2 = 6;
  var LASTS2 = { mishap: WINCES, page: SLIPS2 };
  var MINUTE = 1800;
  var countsOf = ({ written = 0, mishaps = 0 }) => ({ mishap: mishaps, page: written });
  var hearTrials = (live2) => {
    const { trials, doing } = live2;
    const counts2 = countsOf(doing);
    for (const what of Object.keys(counts2)) {
      if (counts2[what] <= trials.seen[what] || !isOn(live2, what)) continue;
      if (what === "mishap") trials.failed = 0;
      if (what !== "mishap" || trials.calm >= MINUTE) trials.due[what] ??= 0;
    }
    trials.seen = counts2;
    if (doing.isPlanning !== true) trials.plan = 0;
  };
  var REDDENS = 6;
  var redden = (live2, isStill) => {
    const { trials, shown, scene: scene3 } = live2;
    const red4 = shown?.red;
    if (red4 !== void 0 && red4.by < 1 && shown !== void 0 && shown.t >= printedAt(red4.rounds.at(-1) ?? 0)) red4.by = Math.min(1, red4.by + 1 / REDDENS);
    if (isStill && scene3 === "command") delete shown?.red;
    if (trials.failed === void 0) return;
    trials.failed += 1;
    if (trials.failed > LATE2) return void delete trials.failed;
    if (shown?.act !== "command" || isStill && scene3 === "command") return;
    const round2 = roundAt(shown.t, scene3 !== "command" || live2.finishing !== void 0 || live2.isResting === true);
    shown.red = { rounds: [...(red4?.rounds ?? []).filter((one) => one !== round2).slice(-1), round2], by: 0 };
    delete trials.failed;
  };
  var hasSeen = ({ trials, shown }) => shown?.act === "plan" || trials.failed === void 0 && (shown?.red === void 0 || shown.red.by > 0);
  var isFree2 = (live2) => {
    const { scene: scene3, swap, arriving, show: show3, stop, isLookingUp: isLookingUp3, isChanging, phone: phone2 } = live2;
    return (scene3 === "ponder" || scene3 === "think" || isScreenAct2(scene3)) && swap === void 0 && arriving === void 0 && show3 === void 0 && stop === void 0 && isLookingUp3 !== true && isChanging !== true && phone2 === void 0 && !isAtNote(live2);
  };
  var notice = (live2, isStill) => {
    const { trials } = live2;
    const { due, minds: minds2, pile } = trials;
    if (minds2 !== void 0) {
      minds2.t += FRAME3;
      if (minds2.t < (isStill ? STILL2 * FRAME3 : LASTS2[minds2.what])) return;
      if (minds2.onto !== void 0 && !isFull(minds2.onto)) pile.high += PAGE;
      return void delete trials.minds;
    }
    for (const what2 of isAtNote(live2) ? [] : Object.keys(due)) {
      due[what2] = (due[what2] ?? 0) + 1;
      if ((due[what2] ?? 0) > LATE2 || !isOn(live2, what2) || isStill && what2 === "mishap") delete due[what2];
    }
    const what = due.mishap !== void 0 ? "mishap" : due.page !== void 0 ? "page" : void 0;
    if (what === void 0 || !isFree2(live2) || what === "mishap" && !hasSeen(live2)) return;
    if (what === "page" && pile.high > 0 && pile.risen < RISES && !isPlaceTaken(live2)) return;
    if (live2.silly !== void 0) return void (live2.silly.away ??= 0);
    const isOnto = what === "page" && pile.high > 0 && pile.risen === RISES;
    trials.minds = { what, t: 0, ...isOnto && { onto: pile.high } };
    if (what === "mishap") trials.calm = 0;
    delete due[what];
  };
  var isNoticing = ({ trials }) => trials.minds !== void 0;
  var isTaken3 = (live2) => isNoticing(live2) || isAtLock(live2) && isLockMoving(live2.shown?.t ?? 0);
  var stillPage = (act) => act === "lock" ? STILL_LOCK : act === "plan" ? STILL_PLAN : 18;
  var locks = (live2, show3) => {
    if (live2.shown?.act !== "lock" || live2.shown.t >= OPENS2) show3(live2, { act: "lock", t: 0 });
    else live2.shown.t = Math.min(live2.shown.t, AGAIN3);
  };
  var AGAIN3 = 8;
  var isAtLock = ({ scene: scene3, shown }) => shown?.act === "lock" && (scene3 === "lost" || scene3 === "think" || scene3 === "pause");
  var keepsLock = (live2) => isAtLock(live2) && (live2.doing.isLocked === true || (live2.shown?.t ?? 0) < OPENS2 + STAYS_OPEN);
  var isOpening = (live2) => isAtLock(live2) && live2.shown !== void 0 && live2.shown.t >= OPENS2 && isLockMoving(live2.shown.t);
  var PLANS = ["read", "code", "think", "pause"];
  var isPlanning = (live2) => live2.doing.isPlanning === true && isOn(live2, "plan") && PLANS.includes(live2.scene) && live2.mouse === void 0;
  var pageFor = (live2) => isPlanning(live2) ? { act: "plan", t: live2.trials.plan } : isScreenAct2(live2.scene) ? { act: live2.scene, t: 0 } : void 0;
  var movePlan = ({ doing, trials, shown, scene: scene3, swap, finishing, stop }) => {
    if (shown?.act !== "plan" || doing.isPlanning !== true) return;
    if (scene3 === "think" && swap === void 0 && finishing === void 0 && stop === void 0) shown.t += FRAME3;
    trials.plan = shown.t;
  };
  var moveLock = (live2, isStill) => {
    const { doing, shown, swap } = live2;
    if (shown?.act !== "lock" || swap !== void 0) return;
    if (!isAtLock(live2)) return void delete live2.shown;
    if (doing.isLocked !== true && shown.t < OPENS2) shown.t = isStill ? OPENS2 + STAYS_OPEN : OPENS2;
    else if (isLockMoving(shown.t)) shown.t += FRAME3;
  };
  var untried = () => ({ pile: { high: 0, told: 0, risen: RISES, ducked: 0, isLess: false, rests: 0, give: 0 }, seen: { mishap: 0, page: 0 }, due: {}, calm: MINUTE, plan: 0 });
  var beginTrials = (live2) => {
    const { trials, doing, arriving } = live2;
    const high = arriving === void 0 ? wants(live2) : 0;
    Object.assign(trials.pile, { high, told: high, risen: isPlaceTaken(live2) ? 0 : RISES });
    trials.seen = countsOf(doing);
  };
  var tryOn = (live2, isStill, walksThrough) => {
    live2.trials.calm += 1;
    redden(live2, isStill);
    moveLock(live2, isStill);
    movePlan(live2);
    notice(live2, isStill);
    movePile(live2, isStill, walksThrough);
  };
  var tryingOf = (live2, isStill = false) => {
    const pile = pileOf(live2);
    const { minds: minds2 } = live2.trials;
    if (minds2 === void 0 || isStill && minds2.what === "mishap") return pile && { pile };
    if (minds2.what === "mishap") return { pile, minds: winces(minds2.t) };
    const page6 = { t: isStill ? STANDS2 : minds2.t, onto: minds2.onto };
    return { pile, page: page6, minds: isStill ? void 0 : nods(minds2.t) };
  };

  // vendor/busy-clawd/hooks/motion.ts
  var FRAMES_PER_TICK2 = 3;
  var LEAST_THINKING2 = 8;
  var LEAST_WORKING2 = tenthsOf("screen", {});
  var LEAST_DONE2 = 12;
  var DONE_FOR2 = 28;
  var LINGER2 = 10;
  var FIRST_SILLY2 = 40;
  var SILLY_GAP2 = 200;
  var REMEMBERS2 = 12;
  var RISE2 = 13;
  var DUCK2 = 8;
  var WALK2 = 21;
  var FINISH2 = 15;
  var PUT_AWAY2 = 12;
  var ALOFT2 = 6;
  var COVER2 = 6;
  var HELPER_HEIGHT2 = 16;
  var DRESSED_HEIGHT2 = 28;
  var APART4 = 4;
  var TINY_RISE2 = 10;
  var SLOWLY2 = 0.55;
  var STAGGER2 = 2;
  var GETS_THROUGH2 = 24;
  var GOES_OFF2 = 15;
  var DON2 = 18;
  var DOFF2 = 14;
  var CLOCK_UP2 = 15;
  var CLOCK_GOES2 = 1.5;
  var LEFT_ON_HEIGHT = { command: 26, watch: 32 };
  var LEAVES_ON2 = 7;
  var IS_NEWS2 = 100;
  var COMES_UP2 = 26;
  var SINKS4 = 30;
  var SINKS_FAST2 = 16;
  var SITS_DOWN2 = 9;
  var FROM_DESK2 = 39;
  var HURRIES2 = 1.5;
  var WINDING_DOWN2 = LINGER2 + Math.round((DUCK2 + RISE2) / FRAMES_PER_TICK2) + DONE_FOR2;
  var BLINK2 = 2;
  var BLINK_GAP2 = [30, 70];
  var DOUBLE_GAP2 = 2;
  var DOUBLES2 = 0.2;
  var gap2 = () => BLINK_GAP2[0] + Math.floor(Math.random() * (BLINK_GAP2[1] - BLINK_GAP2[0] + 1));
  var lids2 = () => ({ shut: 0, next: gap2(), isSecond: false });
  var blink2 = (eyes3) => {
    if (eyes3.shut > 0) {
      eyes3.shut -= 1;
      return;
    }
    eyes3.next -= 1;
    if (eyes3.next > 0) return;
    const isDouble = !eyes3.isSecond && Math.random() < DOUBLES2;
    Object.assign(eyes3, { shut: BLINK2, next: isDouble ? DOUBLE_GAP2 : gap2(), isSecond: isDouble });
  };
  var LOOKS5 = 5;
  var nextLook2 = (stays, leaves = [], had) => {
    const many = Array.from({ length: LOOKS5 }, (_, look) => [...stays, ...stays, ...leaves].filter((one) => one === look).length);
    const fewest = Math.min(...many);
    return had !== void 0 && many[had] === fewest ? had : many.indexOf(fewest);
  };
  var newMini2 = ({ doing, helpers, tiny, wants: wants2 }, id) => {
    const place = helpers.length;
    const look = doing.looks?.find((one) => one.id === id)?.look ?? nextLook2(helpers.filter(({ leaving }) => leaving === void 0).map(({ look: look2 }) => look2), helpers.filter(({ leaving }) => leaving !== void 0).map(({ look: look2 }) => look2));
    return { id, age: tiny.find((one) => one.id === id)?.age ?? 0, place, from: place, to: place, risen: 0, walked: WALK2, ducked: 0, isHidden: true, lids: lids2(), look, wears: wants2.minis[look] ?? NOTHING2 };
  };
  var newSmall2 = ({ id, of: of3 }) => ({ id, of: of3, age: 0, risen: 0, ducked: 0, drop: TINY_HEIGHT2, lids: lids2() });
  var popUp6 = (p2) => 1 + 2.4 * (p2 - 1) ** 3 + 1.4 * (p2 - 1) ** 2;
  var duck2 = (p2) => p2 * p2;
  var downAt4 = (frames) => frames < DUCK2 ? duck2(frames / DUCK2) : 1 - popUp6((frames - DUCK2) / RISE2);
  var stroll2 = (p2) => (1 - Math.cos(p2 * Math.PI)) / 2;
  var cheersFor2 = ({ cheer }) => CHEER2.turns[cheer ?? -1]?.lasts ?? 0;
  var leastFor2 = (scene3) => {
    if (scene3 === "think" || scene3 === "ponder") return LEAST_THINKING2;
    if (scene3 === "done") return LEAST_DONE2;
    return isScreenAct2(scene3) ? LEAST_WORKING2 : 0;
  };
  var hasThought2 = (scene3) => scene3 === "think" || scene3 === "ponder";
  var hasAloft2 = (scene3) => hasThought2(scene3) || scene3 === "sleep";
  var fullAloft2 = (scene3) => hasAloft2(scene3) ? ALOFT2 : 0;
  var seatOf2 = (scene3, computer3) => isAtComputer(scene3) ? computer3 : -1;
  var sceneOf2 = ({ act, spent }) => {
    if (act !== "spent" || spent === void 0) return act;
    if (spent.how === "slump") return spent.isAtDesk ? "nap" : "flop";
    return spent.how === "bar" ? "bar" : "spent";
  };
  var isSpent2 = (scene3) => scene3 === "spent" || scene3 === "nap" || scene3 === "flop" || scene3 === "bar";
  var isOutOfUsage2 = ({ scene: scene3, cap: cap3 }) => isSpent2(scene3) || scene3 === "sleep" && cap3 > 0;
  var isNapping2 = ({ scene: scene3 }) => scene3 === "nap" || scene3 === "flop";
  var isAtPost = (live2) => (live2.post.waiting.length > 0 || live2.show !== void 0 || live2.planes.length > 0) && !isAtNote(live2);
  var nextMouse = (live2) => {
    const { wanted, doing, computer: computer3, mouse: mouse2 } = live2;
    if (isAtPost(live2)) return void 0;
    if (wanted === "mouse") return seatFor(doing.mouse);
    return isSitting(wanted) && doing.task === "mouse" && doing.computer === computer3 ? mouse2 : void 0;
  };
  var isSameSeat2 = (live2) => seatOf2(live2.scene, live2.computer) === seatOf2(live2.wanted, live2.doing.computer) && live2.mouse === nextMouse(live2);
  var STRETCHES2 = IDLES2.findIndex(({ name }) => name === "Stretches");
  var isDressing2 = (live2) => live2.isChanging === true && live2.wanted === live2.scene && isSameSeat2(live2);
  var isAway2 = ({ idle: idle2 }) => idle2 !== void 0 && idle2.away === void 0 && (IDLES2[idle2.which]?.at?.(idle2.t, idle2.free ?? 0) ?? 0) < -OWN2;
  var needsTheirPlace2 = ({ idle: idle2 }) => {
    const { at: at5, lasts } = IDLES2[idle2?.which ?? -1] ?? { lasts: 0 };
    if (idle2 === void 0 || idle2.away !== void 0 || at5 === void 0) return false;
    return Array.from({ length: Math.max(0, lasts - idle2.t) }, (_, i) => at5(idle2.t + i, idle2.free ?? 0)).some((dx) => dx < -OWN2);
  };
  var isOnFeet2 = (live2) => seatOf2(live2.scene, 0) === -1 && (live2.swap === void 0 || live2.swap >= DUCK2 || isDressing2(live2) || isSameSeat2(live2) && isAway2(live2));
  var isShowing = ({ leftOn: leftOn3, scene: scene3, wanted }) => leftOn3 !== void 0 && (leftOn3.news !== void 0 || leftOn3.over !== void 0 && leftOn3.over < showsEnd2(leftOn3.how)) && seatOf2(scene3, 0) === -1 && seatOf2(wanted, 0) !== -1;
  var isFreeForNote = (live2) => {
    const { scene: scene3, wanted, idle: idle2, silly, show: show3, stop, swap, off, cap: cap3, arriving } = live2;
    if (isScreenAct2(wanted) || wanted === "compact" || isSpent2(wanted)) return false;
    const isCalm = scene3 === "idle" || scene3 === "ponder" || scene3 === "sleep" && cap3 === 0 || scene3 === "think" || scene3 === "pause" || scene3 === "lost" || scene3 === "done" && !isJumping2(live2);
    return isCalm && idle2 === void 0 && silly === void 0 && show3 === void 0 && stop === void 0 && swap === void 0 && off === void 0 && arriving?.up === void 0 && !isTaken3(live2);
  };
  var isAtNote = (live2) => live2.note?.t !== void 0 && (live2.note.t >= TAKES_IT || isFreeForNote(live2));
  var isReadingNote = (live2) => isAtNote(live2) && seatOf2(live2.scene, 0) === -1 && !isAway2(live2) && (live2.wanted === "think" || live2.wanted === "pause" || live2.wanted === "lost");
  var isUpAtOnce = ({ doing, wanted, scene: scene3 }) => doing.isToldNo === true && wanted === "idle" && !isSpent2(scene3);
  var isAtWork = (scene3) => scene3 === "think" || isScreenAct2(scene3);
  var steadyFor = ({ dials, steady }) => dials.screen === void 0 ? 0 : tenthsOf("screen", dials) - steady;
  var leftHere = (live2) => {
    const { mouse: mouse2, scene: scene3, wanted, since, mailed } = live2;
    if (mouse2 !== void 0 && isAtPost(live2) || scene3 === "mouse" && wanted === "mouse" || isUpAtOnce(live2)) return 0;
    return Math.max(leastFor2(scene3) - since - mailed, isAtWork(scene3) && isAtWork(wanted) ? steadyFor(live2) : 0);
  };
  var isHeld2 = (live2) => leftHere(live2) > 0 || live2.isMinding === true || isAtEnd(live2) || live2.lingered > 0 && live2.lingered < LINGER2 || isShowing(live2) || isReadingNote(live2) || live2.off !== void 0 && !isSpent2(live2.wanted) || isNoticing(live2) && !isSameSeat2(live2) || isOpening(live2);
  var isAtTeam = ({ scene: scene3, swap, show: show3, arriving }) => scene3 === "team" && swap === void 0 && show3 === void 0 && arriving === void 0;
  var isAtEnd = (live2) => isAtTeam(live2) && isEnding(live2.swarm, live2.doing.swarm);
  var isThrough2 = ({ scene: scene3, wanted }) => scene3 === "stuck" && wanted !== "stuck" && (wanted === "think" || isScreenAct2(wanted));
  var isUnhurried2 = ({ wanted }) => wanted === "idle" || isSpent2(wanted) || wanted === "pause" || wanted === "lost";
  var isOffLaptop2 = (live2) => {
    const { press: press3, wanted } = live2;
    if (press3 === void 0 || press3.up < 1) return press3 === void 0 || seatOf2(wanted, 0) !== -1 || press3.up === 0 && press3.sat === 0;
    return seatOf2(wanted, 0) !== -1 && (isUnhurried2(live2) ? press3.isLast === true && press3.p >= LAST_PRESS2 : canGetOff2(press3.p));
  };
  var isSeated2 = ({ scene: scene3, swap, finishing, press: press3 }) => scene3 === "compact" && swap === void 0 && finishing === void 0 && press3 !== void 0 && press3.up === 1 && press3.sat === 1;
  var hasMoment2 = (live2) => isSeated2(live2) && canLookUp2(live2.press?.p ?? 0);
  var isFinished2 = (live2) => {
    if (live2.cover !== void 0 || live2.idle !== void 0 || live2.silly !== void 0 || live2.cocoa > 0 || (live2.cap > 0 || live2.clock > 0) && live2.wanted !== "sleep") return false;
    if (live2.scene === "nap" || live2.scene === "flop" || live2.scene === "bar") return live2.rung !== void 0 && live2.rung >= wakesIn2(live2) ? true : (live2.finishing ?? 0) >= PUT_AWAY2;
    if ((live2.note?.t ?? 0) >= TAKES_IT && seatOf2(live2.scene, 0) !== -1) return false;
    if (hasAloft2(live2.scene)) return live2.aloft === 0;
    if (live2.scene === "done") return live2.since >= cheersFor2(live2);
    if (live2.scene === "shielded") return (live2.finishing ?? 0) >= PUT_AWAY2;
    return !isScreenAct2(live2.scene) || live2.isResting === true && (live2.shown === void 0 || restOf4(live2.shown) === live2.shown.t || isUpAtOnce(live2));
  };
  var show2 = (live2, shown) => {
    live2.cover = { from: live2.shown, for: 0 };
    live2.steady = 0;
    if (shown === void 0) delete live2.shown;
    else live2.shown = shown;
  };
  var wayOf2 = ({ doing }, act) => act === "mouse" ? { way: doing.mouse ?? 0 } : {};
  var isOtherWay = (live2, act) => act === "mouse" && live2.shown?.way !== (live2.doing.mouse ?? 0);
  var turnTo = (live2) => {
    const page6 = pageFor(live2);
    if (page6 !== void 0 && (live2.shown?.act !== page6.act || isOtherWay(live2, page6.act))) show2(live2, { ...page6, ...wayOf2(live2, page6.act) });
  };
  var recall2 = (live2) => {
    if (keepsLock(live2)) return;
    if (isPlanning(live2)) return turnTo(live2);
    const { task } = live2.doing;
    if (live2.shown?.act !== (task ?? void 0) || isOtherWay(live2, task)) show2(live2, task === null ? void 0 : { act: task, t: 100, ...wayOf2(live2, task) });
    if (live2.shown !== void 0) live2.shown.t = restOf4(live2.shown);
  };
  var waitForIdle = (live2, isFirst, waited = 0) => {
    Object.assign(live2, { isFirst, waited, untilIdle: Math.max(0, idlesIn(isFirst, live2.dials) - waited) });
  };
  var isSleepy = ({ since, upSince, dials }) => since - upSince >= tenthsOf("sleep", dials);
  var guestsOf2 = ({ minis: [first, second] }) => [first, second];
  var change2 = (live2) => {
    live2.guests = guestsOf2(live2.wants);
    const wasOut = isOutOfUsage2(live2);
    const isWoken = live2.rung !== void 0 && live2.wanted === "idle" && live2.scene !== "bar";
    const took = live2.scene === "compact" ? 0 : Math.round((live2.finishing ?? 0) / FRAMES_PER_TICK2);
    waitForIdle(live2, true, live2.scene === "done" ? WINDING_DOWN2 : took);
    const mouse2 = nextMouse(live2);
    live2.beat = live2.computer === live2.doing.computer && live2.mouse === mouse2 ? handsRest2(live2.scene, live2.computer, live2.beat) ?? 0 : 0;
    live2.mouse = mouse2;
    if (live2.shown?.act === "shield") live2.shown = live2.shown.before;
    live2.scene = live2.wanted;
    live2.computer = live2.doing.computer;
    live2.since = live2.scene === "pause" || live2.scene === "lost" || live2.scene === "idle" ? took : 0;
    live2.aloft = live2.mailed = live2.steady = live2.upSince = 0;
    live2.untilSilly = Math.max(0, FIRST_SILLY2 - took);
    delete live2.idle;
    delete live2.silly;
    delete live2.finishing;
    delete live2.isResting;
    delete live2.cover;
    delete live2.off;
    delete live2.rung;
    delete live2.isAgain;
    if (!wasOut || !isOutOfUsage2(live2)) live2.clock = 0;
    if (isWoken) live2.idle = { which: STRETCHES2, t: 0, free: 0 };
    if (live2.scene === "nap") show2(live2, { act: "zeds", t: BEFORE_KEY2 });
    if (live2.scene === "done") live2.cheer = live2.doing.isQuick === true ? void 0 : pickPlace2(CHEER2, live2.chosen, CHEER2.turns[live2.cheer ?? -1]?.id);
    if (isScreenAct2(live2.scene)) turnTo(live2);
    if (live2.scene === "lost" && live2.doing.isLocked === true) locks(live2, show2);
    else if (live2.scene === "lost" && live2.shown?.act !== "stuck") show2(live2, { act: "stuck", t: 0 });
    if (live2.scene === "compact") live2.press = { n: (live2.press?.n ?? -1) + 1, ...live2.swap === void 0 ? { p: 0, up: 0, sat: 0 } : { p: FROM_DESK2, up: 1, sat: 1 } };
    if (live2.scene === "stuck" && live2.shown !== void 0) live2.shown.t = live2.beat;
    if (live2.scene === "think" || live2.scene === "pause") recall2(live2);
    if (live2.scene === "shielded") {
      if (live2.swap !== void 0 || live2.shown === void 0) recall2(live2);
      live2.shown = { act: "shield", t: 0, before: live2.shown };
      delete live2.cover;
    }
    if (live2.swap !== void 0 || seatOf2(live2.scene, 0) === -1) delete live2.cover;
  };
  var getUp = (live2) => {
    const { scene: scene3, computer: computer3, mouse: mouse2, beat, shown } = live2;
    const up = { down: dropOf2(live2), ...seatOf2(scene3, 0) !== -1 && { desk: { computer: computer3, mouse: mouse2, beat, shown } } };
    delete live2.swap;
    change2(live2);
    live2.arriving = { which: -1, t: 0, held: 0, up };
  };
  var freeSeat2 = ({ tiny }, of3) => Array.from({ length: SEATS2 }, (_, seat) => seat).find((seat) => !tiny.some((one) => one.of === of3 && one.seat === seat));
  var lastOf2 = ({ turns }, many) => turns[(many + turns.length - 1) % turns.length]?.id ?? "";
  var begin2 = (doing, everyone = NOBODY2, arrives, most = MOST_HELPERS2, chosen = {}, now = doing.spent?.from ?? 0, dials = {}) => {
    const wanted = doing.act === "done" ? "idle" : sceneOf2(doing);
    const isArriving = arrives !== void 0 && ARRIVALS2[arrives] !== void 0;
    const scene3 = isArriving ? "idle" : wanted;
    const seen = doing.mail?.at(-1)?.id ?? 0;
    const post2 = { waiting: [], seen, last: { message: lastOf2(MESSAGE2, seen), letter: lastOf2(LETTER2, seen) } };
    const live2 = { doing, wanted: scene3, scene: scene3, since: 0, part: 0, beat: 0, aloft: 0, cap: 0, cocoa: 0, now, isTwelve: isTwelve2(), clock: 0, lingered: 0, computer: doing.computer, helpers: [], tiny: [], most, chosen, dials, steady: 0, lids: lids2(), outfit: everyone.him, guests: guestsOf2(everyone), wants: everyone, post: post2, news: doing.news ?? 0, calls: doing.calls ?? 0, pings: doing.pings ?? 0, ...doing.note === true && { note: { on: STICKS, flaps: 0, away: 0 } }, mailed: 0, planes: [], untilSilly: FIRST_SILLY2, untilIdle: 0, isFirst: true, waited: 0, upSince: 0, lately: [], trials: untried() };
    change2(live2);
    live2.wanted = wanted;
    if (isArriving) live2.arriving = { which: arrives, t: 0, held: 0 };
    delete live2.cover;
    beginTrials(live2);
    if (live2.shown?.act === "lock") live2.shown.t = stillPage("lock");
    live2.aloft = fullAloft2(scene3);
    if (doing.spent !== void 0) live2.alarm = doing.spent;
    if (scene3 === "spent") live2.cap = live2.cocoa = 1;
    if (isSpent2(scene3)) settle2(live2);
    if (scene3 === "shielded") live2.since = SHIELD_IS_UP;
    if (live2.press !== void 0) live2.press.up = live2.press.sat = 1;
    const what = leftRunning(doing);
    if (what !== void 0 && isOnFeet2(live2) && scene3 !== "bar") live2.leftOn = { what, risen: RISE2, ducked: 0, age: 0, how: "running" };
    doing.helpers.forEach((id, i) => live2.helpers.push({ ...newMini2(live2, id), ...i < most && { risen: RISE2, isHidden: false } }));
    doing.tiny?.forEach((one) => {
      const seat = freeSeat2(live2, one.of);
      const isShown = live2.helpers.some(({ id, isHidden }) => id === one.of && isHidden === false);
      live2.tiny.push({ ...newSmall2(one), ...isShown && seat !== void 0 && { seat, risen: TINY_RISE2, drop: 0 } });
    });
    return live2;
  };
  var settle2 = (live2) => {
    if (isNapping2(live2)) live2.since = STILL_ASLEEP2;
    if (live2.scene === "bar") live2.since = STILL_BAR2;
    if (live2.scene === "nap") live2.shown = { act: "zeds", t: STILL_PAGE2 };
    live2.clock = hasAlarm2(live2) ? CLOCK_UP2 : 0;
  };
  var hasAlarm2 = ({ alarm: alarm3 }) => alarm3?.until !== void 0;
  var setClock2 = (live2, spent) => {
    const { alarm: alarm3, clock: clock3, now } = live2;
    if (live2.isAgain === true || JSON.stringify(spent) === JSON.stringify(alarm3)) return;
    if (clock3 >= CLOCK_UP2 && isOutOfUsage2(live2) && alarm3?.until !== void 0 && now >= alarm3.until && spent.until !== alarm3.until) Object.assign(live2, { rung: 0, isAgain: true });
    else live2.alarm = spent;
  };
  var LEFT_ON = ["watch", "command"];
  var goingOf = (doing, what) => what === "watch" ? doing.watch : doing.shell;
  var leftRunning = (doing) => LEFT_ON.find((what) => goingOf(doing, what) === "running");
  var hearLeftOn = (live2, was, doing, what) => {
    const { leftOn: leftOn3 } = live2;
    const how = goingOf(doing, what);
    if (leftOn3?.what === what && leftOn3.ducked === 0) {
      leftOn3.how = how ?? "stopped";
      if (leftOn3.how === "running") delete leftOn3.over;
      else leftOn3.over ??= 0;
    } else if (goingOf(was, what) === "running" && (how === "completed" || how === "failed") && doing.watch !== "running") live2.ended = { what, how, age: 0 };
    if (how === "running" && (what === "watch" || live2.ended?.what === what)) delete live2.ended;
  };
  var hear2 = (live2, doing) => {
    const next2 = sceneOf2(doing);
    if (sceneOf2(live2.doing) !== next2) live2.wanted = next2;
    if (doing.spent !== void 0) setClock2(live2, doing.spent);
    const was = live2.doing;
    live2.doing = doing;
    let behind3 = 0;
    live2.helpers.forEach((helper) => {
      if (doing.helpers.includes(helper.id)) {
        if (helper.ducked > 0) return;
        delete helper.leaving;
        delete helper.cut;
      } else if (helper.leaving === void 0) {
        const how = doing.cut?.find(({ id }) => id === helper.id)?.how;
        helper.leaving = how === void 0 ? 0 : -STAGGER2 * behind3++;
        if (how !== void 0) helper.cut = how;
      }
    });
    hearLeftOn(live2, was, doing, "command");
    hearLeftOn(live2, was, doing, "watch");
    if ((doing.news ?? 0) > live2.news && live2.leftOn?.what === "watch" && live2.leftOn.risen >= RISE2 && live2.leftOn.over === void 0) live2.leftOn.news ??= 0;
    live2.news = doing.news ?? 0;
    if ((doing.calls ?? 0) > live2.calls && live2.note !== void 0) Object.assign(live2.note, { t: 0, flaps: 0, away: 0 });
    live2.calls = doing.calls ?? 0;
    if ((doing.pings ?? 0) > live2.pings) live2.phone = { t: 0, waits: 0, ducked: 0 };
    live2.pings = doing.pings ?? 0;
    hearTrials(live2);
    doing.helpers.forEach((id) => {
      if (!live2.helpers.some((helper) => helper.id === id)) live2.helpers.push(newMini2(live2, id));
    });
    if (isUpAtOnce(live2) && live2.swap !== void 0 && live2.isChanging !== true) getUp(live2);
  };
  var wake2 = (live2) => {
    live2.wanted = live2.cap > 0 ? "spent" : "idle";
    change2(live2);
    waitForIdle(live2, false);
  };
  var passTime2 = (live2, isWatched, room) => {
    if (live2.idle !== void 0) {
      if (live2.idle.away !== void 0) return;
      live2.idle.t += 1;
      if (live2.idle.t < (IDLES2[live2.idle.which]?.lasts ?? 0)) return;
      delete live2.idle;
      waitForIdle(live2, false);
    } else if (live2.untilIdle > 0) {
      live2.untilIdle -= 1;
      live2.waited += 1;
    } else if (isWatched) {
      const { lately, chosen } = live2;
      const can = (one) => !isInWay(live2, one) && fits(live2.isInTerminal)(one);
      const which = pickPlace2(IDLE2, chosen, void 0, (one) => !lately.includes(IDLES2.indexOf(one)) && can(one)) ?? pickPlace2(IDLE2, chosen, IDLES2[lately[0] ?? -1]?.id, can);
      if (which === void 0) return;
      live2.idle = { which, t: 0, free: live2.helpers.length === 0 ? room * HELPER_WIDTH2 : 0 };
      live2.lately = [which, ...lately].slice(0, Math.min(REMEMBERS2, Math.floor(tickedOf2(IDLE2, chosen).length / 2)));
    }
  };
  var beSilly2 = (live2, isWatched) => {
    const { silly, doing, scene: scene3, wanted, untilSilly } = live2;
    if (silly !== void 0) {
      if (silly.away !== void 0) return;
      silly.t += 1;
      if (silly.t < (SILLIES2[silly.which]?.lasts ?? 0)) return;
      delete live2.silly;
      live2.untilSilly = SILLY_GAP2;
      return;
    }
    const one = SILLIES2[doing.silly ?? -1];
    if (one === void 0 || !fits(live2.isInTerminal)(one) || live2.dials.silly === "never" || !isTicked2(SILLY2, one, live2.chosen) || !hasThought2(scene3) || wanted !== scene3 || !isSameSeat2(live2) || one.isAtDesk === true && scene3 === "ponder") return;
    if (live2.finishing !== void 0 || live2.stop !== void 0 || live2.show !== void 0 || live2.isChanging === true || isNoticing(live2)) return;
    if (untilSilly > 0) live2.untilSilly -= 1;
    else if (isWatched) live2.silly = { which: doing.silly ?? 0, t: 0 };
  };
  var isHoldingStill2 = ({ isLookingUp: isLookingUp3, isChanging }) => isLookingUp3 === true || isChanging === true;
  var moveHands2 = (live2, isWorking) => {
    if (isWorking && live2.isResting !== true) live2.beat += 1;
    const rest = live2.finishing === void 0 && live2.stop === void 0 && !isHoldingStill2(live2) ? void 0 : handsRest2(live2.scene, live2.computer, live2.beat);
    if (rest === void 0 || live2.isResting === true) return;
    live2.beat = rest;
    live2.isResting = true;
  };
  var wakesIn2 = ({ scene: scene3 }) => scene3 === "nap" ? WAKES2 : scene3 === "flop" ? WAKES_ON_BOX2 : scene3 === "bar" ? LEAVES_IN2 : QUIET2 + 2;
  var looksFor2 = (live2) => isNapping2(live2) ? LOOKS_AGAIN2 : live2.scene === "bar" ? TOASTED2 : QUIET2 + 2;
  var isWaking2 = (live2) => {
    if (!isOutOfUsage2(live2) || live2.swap !== void 0 || live2.finishing !== void 0) return false;
    if (live2.rung !== void 0 && live2.wanted === live2.scene) live2.isAgain = true;
    if (live2.isAgain === true) return live2.wanted === live2.scene || live2.wanted === "sleep";
    if (live2.wanted !== "idle") return false;
    if (live2.rung === void 0) {
      const isDeep = isNapping2(live2) ? live2.since >= LIES2 : live2.scene === "bar" ? live2.since >= CLOCK_COMES2 : true;
      if (live2.clock >= CLOCK_UP2) live2.rung = 0;
      else if (isDeep && live2.scene !== "spent" && live2.scene !== "sleep") live2.rung = live2.scene === "bar" ? 0 : QUIET2;
    }
    return live2.rung !== void 0 && live2.rung < wakesIn2(live2);
  };
  var moveOn2 = (live2) => {
    if (live2.stop !== void 0) return;
    if (isWaking2(live2)) return;
    if (live2.wanted === live2.scene && isSameSeat2(live2)) {
      delete live2.finishing;
      if (!isHoldingStill2(live2)) delete live2.isResting;
      if (live2.scene === "stuck" && live2.shown !== void 0 && live2.shown.t >= THROUGH2) live2.shown.t = live2.beat;
      if (live2.cover !== void 0 || steadyFor(live2) > 0) return;
      if (live2.scene === "think") recall2(live2);
      else if (isScreenAct2(live2.scene)) turnTo(live2);
      return;
    }
    if (isAway2(live2)) {
      if (!isHeld2(live2)) live2.swap = 0;
      else passTime2(live2, false, 0);
      return;
    }
    const early = isScreenAct2(live2.scene) ? FINISH2 : hasAloft2(live2.scene) ? ALOFT2 : 0;
    if (live2.finishing === void 0) {
      if (leftHere(live2) > early / FRAMES_PER_TICK2) return;
      live2.finishing = 0;
      if (isThrough2(live2) && live2.shown !== void 0) live2.shown.t = THROUGH2;
      if (live2.idle !== void 0 && live2.idle.away === void 0) Object.assign(live2.idle, { t: live2.idle.t + 1, away: 0 });
      moveHands2(live2, false);
    }
    if (isHeld2(live2) || (live2.scene === "compact" ? !isOffLaptop2(live2) : isThrough2(live2) ? live2.finishing < GETS_THROUGH2 : live2.finishing < FINISH2 && !isFinished2(live2))) return;
    if (isSameSeat2(live2)) change2(live2);
    else if (isUpAtOnce(live2)) getUp(live2);
    else if (isSpent2(live2.wanted) && seatOf2(live2.scene, 0) !== -1 && live2.scene !== "nap" && (live2.off ?? 0) < GOES_OFF2) live2.off ??= 0;
    else live2.swap = 0;
  };
  var isExpecting2 = ({ post: post2, planes, show: show3 }, id) => post2.waiting.some(({ mail }) => mail.to === id) || planes.some(({ to, fallen: fallen2 }) => to === id && fallen2 === void 0) || show3?.to === id && show3.isSent !== true && show3.away === void 0;
  var isWithMessage2 = ({ awaits, reads: reads3 }) => awaits === true || reads3 !== void 0;
  var tick5 = (live2, isWatched = true, room = 0) => {
    live2.helpers.forEach((helper) => {
      if ((helper.cut === void 0 || (helper.leaving ?? 0) < 0) && !isWithMessage2(helper)) helper.age += 1;
      blink2(helper.lids);
      helper.isBlinking = helper.lids.shut > 0;
    });
    live2.tiny.forEach((one) => {
      if (one.leaving === void 0) one.age += 1;
      blink2(one.lids);
      one.isBlinking = one.lids.shut > 0;
    });
    blink2(live2.lids);
    if (live2.leftOn !== void 0) live2.leftOn.age += 1;
    else if (live2.ended !== void 0 && ++live2.ended.age > IS_NEWS2) delete live2.ended;
    if (live2.swap !== void 0 || live2.arriving !== void 0) return;
    if (live2.show === void 0) live2.since += 1;
    else live2.mailed += 1;
    live2.steady += 1;
    live2.part = 0;
    live2.isTicked = true;
    const isWorking = isScreenAct2(live2.scene);
    if (live2.mouse !== void 0) live2.beat = -1;
    if (isWorking && live2.finishing === void 0 && live2.stop === void 0 && live2.shown !== void 0) live2.shown.t += 1;
    moveHands2(live2, isWorking && live2.show === void 0);
    beSilly2(live2, isWatched);
    if (live2.scene === "done" && live2.wanted === "done" && live2.since >= Math.max(DONE_FOR2, cheersFor2(live2))) live2.wanted = "idle";
    if ((live2.scene === "pause" || live2.scene === "lost") && live2.wanted === live2.scene && live2.since >= tenthsOf("pause", live2.dials)) live2.wanted = "idle";
    if (live2.scene === "spent" && live2.wanted === "spent" && isSleepy(live2)) live2.wanted = "sleep";
    if (live2.scene === "idle" && live2.wanted === "idle") {
      passTime2(live2, isWatched, room);
      if (isSleepy(live2) && live2.idle === void 0) live2.wanted = "sleep";
    }
    const isLingering = live2.wanted === "done" && seatOf2(live2.scene, live2.computer) !== -1;
    live2.lingered = isLingering ? live2.lingered + 1 : 0;
    moveOn2(live2);
  };
  var finish2 = (live2) => {
    if (live2.idle?.away !== void 0) {
      live2.idle.away += 1;
      if (live2.idle.away >= PUT_AWAY2) {
        delete live2.idle;
        waitForIdle(live2, false);
      }
    }
    const so = live2.finishing ?? live2.stop;
    if (live2.silly !== void 0 && (so !== void 0 || live2.isChanging === true)) live2.silly.away ??= 0;
    if (live2.silly?.away !== void 0 && ++live2.silly.away >= PUT_AWAY2) {
      delete live2.silly;
      live2.untilSilly = SILLY_GAP2;
    }
    if (so === void 0) return;
    const left = FINISH2 - so;
    if (live2.finishing === void 0) live2.stop = so + 1;
    else live2.finishing += 1;
    if (left <= 0 || !isScreenAct2(live2.scene) || live2.shown === void 0) return;
    const togo = restOf4(live2.shown) - live2.shown.t;
    if (togo > 0) live2.shown.t += Math.ceil(togo / left);
  };
  var passOver2 = (live2) => {
    const isThere = hasAloft2(live2.scene) && !isAtNote(live2) && (live2.phone === void 0 || live2.phone.t >= LANDS6) && live2.finishing === void 0 && live2.stop === void 0 && (live2.swap === void 0 || live2.swap > DUCK2 + RISE2 - ALOFT2);
    live2.aloft = Math.max(0, Math.min(ALOFT2, live2.aloft + (isThere ? 1 : -1)));
    if (live2.cover !== void 0 && ++live2.cover.for >= COVER2) delete live2.cover;
  };
  var knockOff2 = (live2, isStill) => {
    if (live2.off !== void 0 && isSpent2(live2.wanted)) live2.off = Math.min(GOES_OFF2, live2.off + 1);
    else if (live2.off !== void 0 && --live2.off <= 0) delete live2.off;
    const isKept = (scene3) => live2.scene === scene3 && (live2.wanted === scene3 || live2.wanted === "sleep" || live2.rung !== void 0 && live2.finishing === void 0);
    const towards3 = (at5, isWanted) => isStill ? Number(isWanted) : Math.max(0, Math.min(1, at5 + (isWanted ? 1 / DON2 : -1 / DOFF2)));
    const hasCap = (live2.swap === void 0 || isDressing2(live2)) && (isKept("spent") || live2.cap > 0 && isKept("sleep"));
    live2.cap = towards3(live2.cap, hasCap);
    live2.cocoa = towards3(live2.cocoa, hasCap && live2.cap === 1 && live2.isLookingUp !== true && live2.scene === "spent" && live2.wanted === "spent");
  };
  var clockComes2 = ({ scene: scene3, cocoa }) => scene3 === "spent" && cocoa < 1 ? Infinity : scene3 === "bar" ? CLOCK_COMES2 - 8 : isSpent2(scene3) ? CLOCK_COMES2 : 0;
  var keepTime2 = (live2, isStill) => {
    const isOn2 = isOutOfUsage2(live2) && (live2.wanted === live2.scene || live2.wanted === "sleep" || live2.wanted === "idle" && live2.finishing === void 0);
    if (isStill) {
      if (live2.rung !== void 0 && live2.wanted === "idle") live2.finishing ??= 0;
      delete live2.rung;
      delete live2.isAgain;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      live2.clock = isOn2 && hasAlarm2(live2) ? CLOCK_UP2 : 0;
      return;
    }
    const isInHisWay = live2.scene === "nap" && computerAt2(live2.computer).bed(false).clock < 0 && (live2.rung ?? 0) >= QUIET2;
    const isUp = isOn2 && !isInHisWay && hasAlarm2(live2) && (live2.clock > 0 || live2.since >= clockComes2(live2));
    if (live2.swap === void 0 || isDressing2(live2)) live2.clock = Math.max(0, Math.min(CLOCK_UP2, live2.clock + (isUp ? 1 : -CLOCK_GOES2)));
    const isAtKey = live2.rung === void 0 || live2.rung < CLEARS2 && live2.shown?.act === "zeds" && !isWritten(live2.shown.t, computerAt2(live2.computer).place.glass, live2.isInTerminal);
    if (live2.scene === "nap" && live2.swap === void 0 && live2.finishing === void 0 && isAtKey && live2.shown?.act === "zeds" && (live2.shown.t < 0 || live2.since >= -BEFORE_KEY2)) {
      live2.shown.t = Math.round(live2.shown.t * FRAMES_PER_TICK2 + 1) / FRAMES_PER_TICK2;
    }
    if (live2.rung === void 0 || live2.finishing !== void 0 || live2.swap !== void 0) return;
    const was = live2.rung;
    live2.rung += 1 / FRAMES_PER_TICK2;
    if (live2.isAgain !== true) {
      if (live2.scene === "nap" && was < CLEARS2 && live2.rung >= CLEARS2) show2(live2, { act: "zeds", t: BEFORE_KEY2 });
    } else if (live2.rung >= looksFor2(live2)) {
      if (isNapping2(live2)) live2.since = 0;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      delete live2.rung;
      delete live2.isAgain;
    }
  };
  var near2 = (at5, to, frames) => at5 < to ? Math.min(to, at5 + 1 / frames) : Math.max(to, at5 - 1 / frames);
  var pressOn2 = (live2, isStill) => {
    const { press: press3, scene: scene3, swap, wanted, doing } = live2;
    if (press3 === void 0 || scene3 !== "compact" || swap !== void 0) return;
    if (isStill) return void Object.assign(press3, { p: 0, up: 1, sat: 1 });
    const isGoing = wanted !== "compact";
    const isHurried = isGoing && !isUnhurried2(live2);
    press3.isGlad = doing.isCompacted === true;
    if (!isGoing) press3.isLast = false;
    else if (!isHurried && press3.isLast !== true && press3.up === 1) {
      if (sitsStill2(press3.p)) Object.assign(press3, { n: press3.n + 1, p: 0 });
      press3.isLast = press3.p < LAST_PRESS2;
    }
    const isPressed = press3.isLast === true && press3.p >= LAST_PRESS2;
    press3.isLeaving = isGoing && seatOf2(wanted, 0) === -1 && (press3.up < 1 || press3.sat < 1 || (isHurried ? canGetOff2(press3.p) : isPressed));
    if (press3.isLeaving) {
      press3.up = near2(press3.up, 0, isHurried ? SINKS_FAST2 : SINKS4);
      if (press3.up < 0.4) press3.sat = near2(press3.sat, 0, SITS_DOWN2);
      if (press3.isLast !== true && press3.p > LAST_PRESS2) press3.p = Math.min(ROUND4 - 1, press3.p + 1 / FRAMES_PER_TICK2);
    } else {
      press3.up = near2(press3.up, 1, COMES_UP2);
      if (press3.up > 0.9) press3.sat = near2(press3.sat, 1, SITS_DOWN2);
      if (press3.up < 1 || press3.sat < 1 || isPressed) return;
      press3.p += (isHurried ? HURRIES2 : 1) / FRAMES_PER_TICK2;
    }
    if (press3.p >= ROUND4) Object.assign(press3, { n: press3.n + 1, p: press3.p - ROUND4 });
  };
  var leaveOn2 = (live2, isStill) => {
    const { leftOn: leftOn3, ended, doing, scene: scene3, since, swap } = live2;
    const what = ended?.what ?? leftRunning(doing);
    if (leftOn3 === void 0) {
      if (what !== void 0 && isOnFeet2(live2) && swap === void 0 && scene3 !== "ponder" && scene3 !== "compact" && scene3 !== "bar" && since >= LEAVES_ON2) live2.leftOn = { what, risen: isStill ? RISE2 : 0, ducked: 0, age: 0, how: "running" };
      return;
    }
    if (leftOn3.risen < RISE2) leftOn3.risen += 1;
    else if (ended !== void 0 && ended.what === leftOn3.what && leftOn3.ducked === 0) {
      Object.assign(leftOn3, { how: ended.how, over: leftOn3.over ?? 0 });
      delete live2.ended;
    }
    if (leftOn3.over !== void 0) leftOn3.over += 1 / FRAMES_PER_TICK2;
    if (leftOn3.news !== void 0) leftOn3.news += 1 / FRAMES_PER_TICK2;
    if (isStill || leftOn3.over !== void 0 || (leftOn3.news ?? 0) >= HOPS3) delete leftOn3.news;
    const isTaken4 = leftOn3.over === void 0 && what !== void 0 && what !== leftOn3.what;
    if (leftOn3.ducked > 0 || !isOnFeet2(live2) || scene3 === "bar" || isTaken4 || (leftOn3.over ?? 0) >= showsEnd2(leftOn3.how)) leftOn3.ducked += 1;
    if (leftOn3.ducked >= DUCK2 || isStill && leftOn3.ducked > 0) delete live2.leftOn;
  };
  var picksUp = ({ scene: scene3, since, aloft, arriving, swap = 0 }, note4, isStill) => {
    note4.lies = scene3 === "sleep" ? letGoAsleep(since, aloft / ALOFT2) : isStill || swap >= DUCK2 ? 0 : Math.max(0, (note4.lies ?? 0) - 1 / (FALLS2 * FRAMES_PER_TICK2));
    if (arriving !== void 0 && arriving.up === void 0) note4.on = 0;
  };
  var STICKS = 8;
  var FLAPS_FOR = 25;
  var minds = (live2, isStill) => {
    const isOn2 = live2.doing.note === true;
    if (live2.note === void 0) {
      if (isOn2) live2.note = { on: isStill ? STICKS : 0, flaps: 0, away: 0 };
      return;
    }
    const { note: note4 } = live2;
    if (live2.isInTerminal === true) picksUp(live2, note4, isStill);
    if (note4.t === void 0) {
      note4.on = isStill ? isOn2 ? STICKS : 0 : Math.max(0, Math.min(STICKS, note4.on + (isOn2 ? 1 : -1)));
      if (!isOn2 && note4.on === 0) delete live2.note;
      return;
    }
    note4.on = STICKS;
    const [isFree3, isHeld3] = [isFreeForNote(live2), note4.t >= TAKES_IT];
    const ends = () => {
      if (isHeld3 && !isOn2) delete live2.note;
      else delete note4.t;
    };
    note4.flaps += 1 / FRAMES_PER_TICK2;
    if (live2.silly !== void 0) live2.silly.away ??= 0;
    if (isStill || isHeld3 && live2.swap === DUCK2) return ends();
    if (isHeld3 && live2.swap === void 0 && (!isFree3 || live2.finishing !== void 0 && !isReadingNote(live2))) {
      note4.away += 1;
      return note4.away >= ALOFT2 ? ends() : void 0;
    }
    if (isFree3 || live2.swap === void 0 && note4.t < TAKES_IT - 1) {
      note4.t += 1 / FRAMES_PER_TICK2;
      live2.untilIdle = Math.max(live2.untilIdle, LEAST_WORKING2);
      live2.untilSilly = Math.max(live2.untilSilly, LEAST_WORKING2);
      if (live2.scene === "sleep" && note4.t >= WAKES_HIM) {
        Object.assign(live2, { scene: "idle", since: 0, upSince: 0, aloft: 0 });
        if (live2.wanted === "sleep") live2.wanted = "idle";
      }
    } else if (note4.flaps > FLAPS_FOR) return ends();
    if (note4.t >= NOTE_LASTS) ends();
  };
  var GETS_UP_IN = 45;
  var rings = (live2, isStill) => {
    const { phone: phone2, wanted, scene: scene3, swap } = live2;
    if (phone2 === void 0) return;
    const isPondering = wanted === "ponder" || wanted === "idle" || wanted === "sleep";
    if (phone2.t === 0 && isPondering && (!isOnFeet2(live2) || isAway2(live2) || scene3 === "compact" || isSpent2(scene3)) && phone2.waits < GETS_UP_IN) return void (phone2.waits += 1);
    if (isStill || phone2.t === 0 && (!isPondering || phone2.waits >= GETS_UP_IN) || phone2.t >= PHONE_LASTS || phone2.ducked >= DUCK2) return void delete live2.phone;
    if (!isPondering || swap !== void 0 && swap < DUCK2) phone2.ducked += 1;
    else {
      const was = phone2.t;
      phone2.t += 1 / FRAMES_PER_TICK2;
      if (was < LANDS6 && phone2.t >= LANDS6 && scene3 === "ponder") live2.aloft = ALOFT2;
    }
  };
  var noteOf = (live2) => live2.note && { on: live2.note.on / STICKS, t: live2.note.t, flaps: live2.note.flaps, isFree: isAtNote(live2), into: 1 - stroll2(live2.note.away / ALOFT2), stays: live2.doing.note === true, ...live2.note.lies !== void 0 && { lies: live2.note.lies } };
  var isDressed2 = ({ outfit, wants: wants2, scene: scene3, guests: [first, second] }) => isSameLook2(outfit, wants2.him) && (scene3 !== "bar" || isSameLook2(first, wants2.minis[0]) && isSameLook2(second, wants2.minis[1]));
  var getDressed2 = (live2) => {
    if (isDressed2(live2)) return void delete live2.isChanging;
    live2.isChanging = true;
    const { scene: scene3, finishing, stop, show: show3, isResting } = live2;
    const isWithLetter = show3 !== void 0 && isReading2(show3);
    if (finishing !== void 0 || !isWithLetter && (show3 !== void 0 || stop !== void 0) || isJumping2(live2) || isNoticing(live2) || live2.silly !== void 0) return;
    if (isWithLetter || (scene3 === "compact" ? hasMoment2(live2) : !isScreenAct2(scene3) || isResting === true)) live2.swap = 0;
  };
  var goOn3 = (live2) => {
    delete live2.finishing;
    delete live2.isResting;
    if (live2.idle !== void 0) {
      delete live2.idle;
      waitForIdle(live2, false);
    }
    if (live2.scene === "stuck" && live2.shown !== void 0) {
      live2.shown.t = live2.beat;
      live2.since = Math.ceil(live2.since / TRY2) * TRY2 + live2.beat % TRY2;
    }
  };
  var leavesIn2 = ({ cut }) => cut === void 0 ? JUMP2 : GIVES_OUT2;
  var dressMini2 = (live2, helper, isStill) => {
    const wants2 = live2.wants.minis[helper.look] ?? NOTHING2;
    if (isStill || helper.risen === 0) {
      helper.wears = wants2;
      delete helper.changing;
      return;
    }
    if (helper.changing === void 0 && isSameLook2(helper.wears, wants2)) return;
    const isBusy = isWithMessage2(helper) || isExpecting2(live2, helper.id);
    if (helper.changing === void 0) {
      if (helper.risen < RISE2 || helper.ducked > 0 || helper.leaving !== void 0 || isBusy) return;
      helper.changing = 0;
    }
    helper.changing += 1;
    if (helper.changing === DUCK2) {
      helper.wears = wants2;
      if (helper.leaving !== void 0 && !isBusy) Object.assign(helper, { leaving: leavesIn2(helper), ducked: DUCK2 });
    }
    if (helper.changing >= DUCK2 + RISE2) delete helper.changing;
  };
  var besideHim2 = ({ most }, room) => Math.min(room, most);
  var isSentOff2 = ({ most }, inLine, i) => {
    const [helper, next2] = [inLine[i], inLine[i + 1]];
    if (helper === void 0 || helper.leaving !== void 0 || isWithMessage2(helper)) return false;
    if (helper.ducked > 0) return true;
    const isNextFirst = next2 !== void 0 && next2.risen > 0 && next2.ducked < APART4 && next2.leaving === void 0 && !isWithMessage2(next2);
    return i >= most && helper.risen >= RISE2 && helper.changing === void 0 && !isNextFirst;
  };
  var moveTiny2 = (live2, isStill) => {
    const { doing, helpers } = live2;
    const miniOf = (of3) => helpers.find(({ id }) => id === of3);
    live2.tiny = live2.tiny.filter((one) => {
      const mini2 = miniOf(one.of);
      const isDown = mini2 === void 0 || mini2.risen === 0;
      if (isDown) Object.assign(one, { seat: void 0, risen: 0 });
      const isAtWork2 = doing.tiny?.some(({ id, of: of3 }) => id === one.id && of3 === one.of) === true;
      if (one.leaving === void 0 && (!isAtWork2 || mini2?.leaving !== void 0)) {
        const how = doing.cut?.find(({ id }) => id === one.id)?.how;
        Object.assign(one, { leaving: 0, ...how !== void 0 && { cut: how } });
      } else if (one.leaving !== void 0) one.leaving += 1 / FRAMES_PER_TICK2;
      one.isSwept = one.leaving !== void 0 && (mini2?.leaving !== void 0 || doing.helpers.includes(one.id) || one.isSwept === true);
      if (one.leaving === void 0) return true;
      const isOff = one.isSwept || one.leaving >= (one.cut === void 0 ? TINY_HOPS2 : TINY_SHRUGS2);
      if (one.seat === void 0 || isStill) return !isOff;
      if (isOff) one.ducked += 1;
      return one.ducked < DUCK2;
    });
    doing.tiny?.forEach((one) => {
      if (miniOf(one.of)?.leaving === void 0 && !live2.tiny.some(({ id }) => id === one.id)) live2.tiny.push(newSmall2(one));
    });
    for (const one of live2.tiny) {
      const mini2 = miniOf(one.of);
      const isCalm = mini2 !== void 0 && mini2.risen >= RISE2 && mini2.ducked === 0 && mini2.changing === void 0 && mini2.isHidden === false;
      const isNext = !live2.tiny.some(({ of: of3, risen }) => of3 === one.of && risen > 0 && risen < APART4);
      if (one.seat === void 0 && isCalm && (isNext || isStill) && one.leaving === void 0) one.seat = freeSeat2(live2, one.of);
      if (one.seat === void 0) continue;
      one.risen = isStill ? TINY_RISE2 : Math.min(TINY_RISE2, one.risen + 1);
      one.drop = Math.max(TINY_HEIGHT2 * (1 - popUp6(one.risen / TINY_RISE2)), 0) + TINY_HEIGHT2 * duck2(one.ducked / DUCK2);
    }
  };
  var isPassedOver = (helper) => helper.risen === 0 && helper.leaving !== void 0 && !isWithMessage2(helper);
  var move2 = (live2, room, isStill) => {
    if (live2.swap === void 0 && live2.arriving === void 0) live2.part += live2.isTicked === true ? 0 : 1 / FRAMES_PER_TICK2;
    live2.isTicked = false;
    live2.helpers.forEach((helper) => {
      if (helper.leaving !== void 0 && !isWithMessage2(helper)) helper.leaving += 1 / FRAMES_PER_TICK2;
    });
    if (isStill) {
      if (live2.swap !== void 0 && !isDressing2(live2) || live2.finishing !== void 0 && !isHeld2(live2)) change2(live2);
      delete live2.swap;
      delete live2.arriving;
      delete live2.cover;
      delete live2.isChanging;
      delete live2.silly;
      live2.outfit = live2.wants.him;
      live2.guests = guestsOf2(live2.wants);
      live2.aloft = fullAloft2(live2.scene);
    } else {
      if (live2.arriving !== void 0) {
        live2.arriving.t += 1;
        if (live2.arriving.t >= (live2.arriving.up === void 0 ? ARRIVALS2[live2.arriving.which]?.lasts ?? 0 : STANDS_UP)) delete live2.arriving;
      } else if (live2.swap !== void 0) {
        live2.swap += 1;
        if (live2.swap === DUCK2) {
          if (isDressing2(live2)) goOn3(live2);
          else {
            change2(live2);
            delete live2.isChanging;
          }
          live2.outfit = live2.wants.him;
          live2.guests = guestsOf2(live2.wants);
        }
        if (live2.swap >= DUCK2 + RISE2) {
          delete live2.swap;
          delete live2.isChanging;
        }
      } else {
        finish2(live2);
        if (live2.swap === void 0) getDressed2(live2);
      }
      passOver2(live2);
    }
    live2.swarm = swarmOn(live2.swarm, live2.doing.swarm, isAtTeam(live2), isStill);
    knockOff2(live2, isStill);
    keepTime2(live2, isStill);
    leaveOn2(live2, isStill);
    pressOn2(live2, isStill);
    minds(live2, isStill);
    rings(live2, isStill);
    tryOn(live2, isStill, live2.idle !== void 0 && THROUGH_IT.includes(IDLES2[live2.idle.which]?.id ?? ""));
    live2.helpers = live2.helpers.filter((helper) => (helper.leaving ?? 0) < leavesIn2(helper) || helper.risen > 0 && helper.ducked < DUCK2 && !isStill);
    const inLine = live2.helpers.filter((helper) => !isPassedOver(helper));
    live2.helpers.forEach((helper) => {
      const i = inLine.indexOf(helper);
      if (i === -1) return;
      const before = inLine[i - 1];
      if (helper.place > room - 1) helper.risen = 0;
      dressMini2(live2, helper, isStill);
      const isWelcome = i < besideHim2(live2, room);
      if (isStill) Object.assign(helper, { place: i, from: i, to: i, walked: WALK2, risen: isWelcome ? RISE2 : 0, ...helper.leaving === void 0 && { ducked: 0 } });
      else if (helper.risen === 0) {
        Object.assign(helper, { place: i, from: i, to: i });
        if (isWelcome && !needsTheirPlace2(live2) && (helper.leaving === void 0 || helper.reads !== void 0) && helper.awaits !== true && (before === void 0 || before.place <= i - 1 && before.risen >= APART4)) helper.risen = 1;
      } else {
        if (helper.risen < RISE2) helper.risen += 1;
        if (helper.to !== i) Object.assign(helper, { from: helper.place, to: i, walked: 0 });
        if (helper.walked < WALK2) {
          helper.walked += 1;
          helper.place = helper.walked === WALK2 ? i : helper.from + (i - helper.from) * stroll2(helper.walked / WALK2);
        }
        if ((helper.leaving ?? 0) >= leavesIn2(helper)) helper.ducked += helper.cut === void 0 ? 1 : SLOWLY2;
        else if (isSentOff2(live2, inLine, i)) helper.ducked += 1;
        if (helper.ducked >= DUCK2 && helper.leaving === void 0) Object.assign(helper, { risen: 0, ducked: 0 });
      }
      helper.isHidden = helper.risen === 0;
      if ((helper.drop ?? 0) === 0 || helper.risen <= 1 || helper.changing === DUCK2) helper.isTall = live2.isInTerminal === true || !isSameLook2(helper.wears, NOTHING2) || live2.tiny.some(({ of: of3, seat }) => of3 === helper.id && seat !== void 0);
      const height = helper.isTall === true ? DRESSED_HEIGHT2 : HELPER_HEIGHT2;
      helper.drop = height * (helper.ducked > 0 ? duck2(Math.min(1, helper.ducked / DUCK2)) : helper.changing !== void 0 ? downAt4(helper.changing) : 1 - popUp6(helper.risen / RISE2));
      helper.stride = helper.walked < WALK2 ? 1 + Math.floor(helper.walked / 3) % 2 : 0;
    });
    moveTiny2(live2, isStill);
  };
  var isJumping2 = (live2) => live2.scene === "done" && live2.cheer !== void 0 && live2.since <= cheersFor2(live2);
  var isStirring4 = (live2) => {
    const { scene: scene3, since, clock: clock3, rung } = live2;
    if (!isOutOfUsage2(live2)) return false;
    if (rung !== void 0 || clock3 > 0 && clock3 < CLOCK_UP2) return true;
    if (scene3 === "bar") return isAtDrinks2(since);
    return scene3 === "nap" || isNapping2(live2) && since < CLOCK_COMES2;
  };
  var idleOf2 = ({ idle: idle2, part }) => idle2 && (idle2.away === void 0 ? { which: idle2.which, t: idle2.t + part, free: idle2.free ?? 0 } : { which: idle2.which, t: idle2.t, free: idle2.free ?? 0, into: 1 - stroll2(idle2.away / PUT_AWAY2) });
  var sillyOf2 = ({ silly, part }) => silly && { which: silly.which, t: silly.t + (silly.away === void 0 ? part : 0), into: 1 - stroll2((silly.away ?? 0) / PUT_AWAY2) };
  var timeOf3 = (live2) => live2.since + (isJumping2(live2) || isGesturing2(live2.scene, live2.since) || isSpent2(live2.scene) && isStirring4(live2) ? live2.part : 0);
  var stillTimeOf2 = ({ scene: scene3 }) => scene3 === "nap" || scene3 === "flop" ? STILL_ASLEEP2 : scene3 === "bar" ? STILL_BAR2 : 18;
  var leftOnOf = ({ leftOn: leftOn3 }) => leftOn3 && { what: leftOn3.what, t: leftOn3.age, over: leftOn3.over, how: leftOn3.how, news: leftOn3.news, drop: LEFT_ON_HEIGHT[leftOn3.what] * (leftOn3.ducked > 0 ? duck2(leftOn3.ducked / DUCK2) : 1 - popUp6(leftOn3.risen / RISE2)) };
  var clockOf3 = ({ alarm: alarm3, clock: clock3, now, isTwelve: isTwelve3, rung, finishing }) => {
    if (alarm3?.until === void 0 || clock3 <= 0) return void 0;
    const { from, until } = alarm3;
    return { text: untilText2(until, now, isTwelve3 && alarm3.isTwelve === true), gone: Math.max(0, Math.min(1, (now - from) / Math.max(1, until - from))), up: popUp6(clock3 / CLOCK_UP2), rung: finishing === void 0 ? rung : void 0 };
  };
  var betweenOf2 = (live2) => {
    const { beat, isResting, cover, aloft, finishing, stop = 0, show: show3, planes, off = 0, cap: cap3, cocoa } = live2;
    return {
      beat,
      isResting: isResting === true,
      cover: cover && { from: cover.from, by: cover.for / COVER2 },
      aloft: aloft / ALOFT2,
      leaving: show3 === void 0 ? Math.min(1, (finishing ?? stop) / PUT_AWAY2) : holdsWork2(show3),
      off: off / GOES_OFF2,
      cap: cap3,
      cocoa,
      leftOn: leftOnOf(live2),
      press: live2.press,
      show: show3,
      planes,
      silly: sillyOf2(live2),
      outfit: live2.outfit,
      arriving: live2.arriving,
      cheer: live2.cheer ?? -1,
      clock: clockOf3(live2),
      rung: live2.rung,
      guests: live2.guests,
      note: noteOf(live2),
      mouse: live2.mouse,
      phone: live2.phone && live2.phone.t > 0 ? { t: live2.phone.t, gone: duck2(live2.phone.ducked / DUCK2) } : void 0,
      trying: tryingOf(live2)
    };
  };
  var stillOf2 = (live2) => {
    const { cap: cap3, cocoa, leftOn: leftOn3, show: show3, outfit, clock: clock3, guests, note: note4, mouse: mouse2 } = betweenOf2(live2);
    return { beat: 0, isResting: true, show: show3, cap: cap3, cocoa, outfit, clock: clock3, guests, note: note4, mouse: mouse2, trying: tryingOf(live2, true), cheer: -1, press: { ...live2.isInTerminal === true ? STILL_SHOVE : { n: 0, p: 0 }, up: 1, sat: 1 }, leftOn: leftOn3 && { ...leftOn3, t: 18, ...leftOn3.over !== void 0 && { over: 5 } } };
  };
  var dropOf2 = ({ swap, isInTerminal }) => {
    const down = swap === void 0 ? 0 : HEIGHT2 * downAt4(swap);
    return isInTerminal === true ? Math.max(0, down) : down;
  };

  // vendor/busy-clawd/hooks/clicks.ts
  var LONGEST_WAIT2 = 15;
  var TURN2 = 3;
  var SMILE3 = 30;
  var PEEK2 = 36;
  var LID6 = 3;
  var WAVE2 = 48;
  var RAISE2 = 9;
  var SWING2 = 15;
  var WAKING2 = 12;
  var LET_GO2 = 3;
  var all2 = /* @__PURE__ */ new WeakMap();
  var of2 = (live2) => {
    const clicks = all2.get(live2) ?? { him: { rested: 0 }, minis: /* @__PURE__ */ new Map() };
    all2.set(live2, clicks);
    return clicks;
  };
  var poseAt2 = (idle2) => {
    const pose = { pieces: [] };
    clicked2.him = (left, y) => {
      if (y + 4 + paint2.drop <= HEIGHT2) pose.eyes = `${left} ${y}`;
      return false;
    };
    pose.pieces = frame2("idle", 0, 0, void 0, { helpers: [], room: MOST_HELPERS2 }, 0, idle2).filter(([, , , , color]) => color === CLAY2 || color === HAND2);
    delete clicked2.him;
    return pose;
  };
  var soon2 = (now, isIt) => Array.from({ length: LONGEST_WAIT2 + 1 }, (_, i) => now + i / FRAMES_PER_TICK2).find(isIt);
  var restInIdle2 = ({ which, free = 0 }, now) => {
    const pose = (t) => poseAt2({ which, t, free });
    let from = now;
    while (pose(from).eyes === void 0 || pose(from + LONGEST_WAIT2 / FRAMES_PER_TICK2).eyes === void 0) {
      from += 1;
      if (from >= (IDLES2[which]?.lasts ?? 0)) return Number.POSITIVE_INFINITY;
    }
    const standing = JSON.stringify(poseAt2());
    return soon2(from, (t) => JSON.stringify(pose(t)) === standing) ?? from;
  };
  var restOfMini2 = (id, now) => {
    const top = (age) => frame2("idle", 0, 0, void 0, { helpers: [{ id, age, place: 0 }], room: 1 }).find(isMiniBody2)?.[1] ?? 0;
    const highest = Math.min(...Array.from({ length: LONGEST_WAIT2 }, (_, i) => top(now + i / FRAMES_PER_TICK2)));
    return soon2(now, (age) => top(age) === highest) ?? now;
  };
  var greetHim2 = (live2, parts, his2) => {
    const { him: him6 } = of2(live2);
    if (him6.hello !== void 0 || live2.arriving !== void 0 || live2.swap !== void 0 || live2.finishing !== void 0 || live2.rung !== void 0 || live2.scene === "done" || isAtNote(live2) || isNoticing(live2)) return;
    const isAsleep = live2.scene === "sleep";
    if (isAsleep && live2.wanted !== "sleep") return;
    if (isAsleep) wake2(live2);
    const { scene: scene3, computer: computer3, idle: idle2 } = live2;
    const now = timeOf3(live2);
    if (isNapping2(live2)) {
      if (live2.since >= LIES2) him6.hello = { age: 0, frames: 0, lasts: PEEK2, isWaving: false, isPeeking: true, at: now, scene: scene3, computer: computer3 };
      return;
    }
    const isStanding = (scene3 === "idle" || scene3 === "ponder" || isAsleep) && idle2 === void 0;
    if (isScreenAct2(scene3) || isAsleep) live2.isLookingUp = true;
    if (live2.silly !== void 0) live2.silly.away ??= 0;
    live2.untilSilly = Math.max(live2.untilSilly, WAVE2);
    const at5 = idle2 === void 0 ? now : restInIdle2(idle2, idle2.t + live2.part);
    him6.hello = { age: 0, lasts: isStanding ? WAVE2 : SMILE3, isWaving: isStanding, at: at5, scene: scene3, computer: computer3, idle: idle2 };
    if (isAsleep) him6.hello.zs = parts.filter(([x, , , , color]) => x >= his2 + LEFT2 + 42 && x < his2 + WIDTH2 && color === LINE3).sort(([, a], [, b]) => a - b);
  };
  var greetMini2 = (live2, helper) => {
    const { minis } = of2(live2);
    const mini2 = minis.get(helper.id) ?? { rested: 0 };
    if (mini2.hello !== void 0 || helper.leaving !== void 0 || helper.reads !== void 0 || (helper.drop ?? 0) !== 0) return;
    const at5 = restOfMini2(helper.id, helper.age - mini2.rested);
    minis.set(helper.id, { ...mini2, hello: { age: 0, lasts: WAVE2, isWaving: true, at: at5, isStopping: true } });
  };
  var press2 = (live2, room, event, draw3, open = () => void 0, isOnRight = false) => {
    if (event.type !== "down" || event.button !== "left" && event.button !== "right") return;
    const parts = draw3();
    const x = (event.fine?.x ?? event.x + 0.5) * PER_COLUMN2;
    const y = (event.fine?.y ?? event.y + 0.5) * PER_ROW2;
    if (!parts.some(([left, top, w, h]) => x >= left && x < left + w && y >= top && y < top + h)) return;
    const his2 = isOnRight || isAway2(live2) ? 0 : room * HELPER_WIDTH2;
    const isHis = x >= his2 && x < his2 + (isOnRight ? WIDTH2 : Number.POSITIVE_INFINITY);
    if (event.button === "right") return isHis ? open() : void 0;
    if (isHis) return greetHim2(live2, parts, his2);
    const helper = live2.helpers.find(({ place, isHidden }) => isHidden !== true && (isOnRight ? x < WIDTH2 + (place + 1) * HELPER_WIDTH2 : x >= his2 - (place + 1) * HELPER_WIDTH2));
    if (helper !== void 0) greetMini2(live2, helper);
  };
  var ease7 = (p2) => (1 - Math.cos(Math.max(0, Math.min(1, p2)) * Math.PI)) / 2;
  var fading2 = (since) => Math.max(0, 1 - since / LET_GO2);
  var armOf2 = ({ frames = -1, lasts, isWaving, letGo }) => {
    if (letGo !== void 0) return letGo.arm * fading2(letGo.since);
    if (!isWaving || frames < 0) return 0;
    const swing = frames < RAISE2 ? 0 : Math.sin((frames - RAISE2) / SWING2 * Math.PI * 2);
    return ease7(frames / RAISE2) * ease7((lasts - frames) / RAISE2) * (7 + 2 * swing);
  };
  var turnOf2 = ({ frames = -1, lasts, letGo }) => {
    if (letGo?.isAll === true) return letGo.turn * fading2(letGo.since);
    return Math.max(0, Math.min(1, frames / TURN2, (lasts - 1 - frames) / TURN2));
  };
  var isPaused2 = ({ isStopping, frames, letGo }) => isStopping === true && frames !== void 0 && letGo?.isAll !== true;
  var advance2 = (one, now, isReady, mustGo3, isStill) => {
    const { hello } = one;
    if (hello === void 0) return;
    hello.age += 1;
    if (hello.letGo !== void 0) hello.letGo.since += 1;
    const isOver = hello.letGo?.isAll === true ? hello.letGo.since >= LET_GO2 : (hello.frames ?? 0) + 1 >= (isStill ? SMILE3 : hello.lasts);
    if (isOver || mustGo3 && hello.letGo?.isAll !== true) {
      if (isPaused2(hello)) one.rested = now - hello.at;
      if (isOver || hello.frames === void 0) delete one.hello;
      else hello.letGo = { arm: armOf2(hello), turn: turnOf2(hello), since: 1, isAll: true };
    } else if (hello.frames !== void 0) hello.frames += 1;
    else if (isReady || isStill) hello.frames = hello.zs === void 0 ? 0 : -WAKING2;
  };
  var step2 = (live2, isStill) => {
    const { him: him6, minis } = of2(live2);
    const { hello } = him6;
    if (hello !== void 0) {
      const { scene: scene3, computer: computer3, idle: idle2, at: at5, age } = hello;
      if (live2.idle !== void 0 && live2.idle !== idle2) {
        const { frames = 0 } = hello;
        Object.assign(hello, { idle: live2.idle, at: 0, isWaving: false, lasts: Math.max(SMILE3, frames + TURN2), letGo: { arm: armOf2(hello), turn: 1, since: 0, isAll: false } });
      }
      const own = idle2 === void 0 ? timeOf3(live2) : live2.idle === void 0 ? Number.POSITIVE_INFINITY : live2.idle.t + live2.part;
      const isReady = own >= at5 && live2.silly === void 0 && live2.stop === void 0 && (!isScreenAct2(scene3 ?? "idle") || live2.isResting === true) && (scene3 !== "compact" || hasMoment2(live2)) && (live2.lids.shut === 0 || age >= LONGEST_WAIT2);
      const isOff = live2.finishing !== void 0 || live2.swap !== void 0 || hello.isPeeking === true && live2.rung !== void 0 || live2.scene !== scene3 || live2.computer !== computer3;
      advance2(him6, timeOf3(live2), isReady, isOff, isStill);
      if (him6.hello === void 0 || isOff) delete live2.isLookingUp;
    }
    minis.forEach((mini2, id) => {
      const helper = live2.helpers.find((one) => one.id === id);
      if (helper === void 0) return void minis.delete(id);
      const isCalm = helper.isBlinking !== true && (helper.stride ?? 0) === 0;
      const isReady = helper.age - mini2.rested >= (mini2.hello?.at ?? 0) && (isCalm || (mini2.hello?.age ?? 0) >= LONGEST_WAIT2);
      advance2(mini2, helper.age, isReady, helper.leaving !== void 0 || helper.reads !== void 0 || helper.changing !== void 0 || helper.ducked > 0, isStill);
    });
  };
  var isLookingUp2 = (live2) => of2(live2).him.hello?.frames !== void 0;
  var isGreeting2 = (live2) => {
    const { him: him6, minis } = of2(live2);
    return him6.hello !== void 0 || [...minis.values()].some(({ hello }) => hello !== void 0);
  };
  var typing2 = (live2) => live2.helpers.map((helper) => {
    const { hello, rested } = of2(live2).minis.get(helper.id) ?? { rested: 0 };
    return { ...helper, age: hello !== void 0 && isPaused2(hello) ? hello.at : helper.age - rested };
  });
  var half7 = (n) => Math.round(n * 2) / 2;
  var isMiniBody2 = ([, , w, , color]) => w === 12 && color === CLAY2;
  var lift2 = (w, h, color, by) => {
    const at5 = paint2.parts.findLastIndex((part) => part[2] === w && part[3] === h && part[4] === color);
    if (at5 === -1) return;
    const has = 1 + (w === 5 ? dressed3.sleeve ?? 0 : 0);
    paint2.parts.slice(at5, at5 + has).forEach(([x, y, ...rest], i) => paint2.parts[at5 + i] = [x, y - by, ...rest]);
  };
  var drawHim2 = (hello, isStill, left, y, gap3) => {
    const { frames = -1, letGo, zs = [], age } = hello;
    if (hello.isPeeking === true) {
      if (letGo !== void 0) return false;
      eyes2(left, y, isStill || paint2.isCoarse || frames >= LID6 && frames < PEEK2 - LID6 ? "peek" : "stir", gap3);
      return true;
    }
    if (isStill) {
      if (frames >= 0) eyes2(left, y, "happy", gap3);
      return frames >= 0;
    }
    lift2(5, 4, CLAY2, Math.round(armOf2(hello)));
    paint2.parts.push(...zs.slice(age));
    const body3 = paint2.parts.findLast(([, , w, , color]) => w === 24 && color === CLAY2);
    const turn = turnOf2(hello);
    if (body3 === void 0 || turn === 0) return false;
    const to = { left: body3[0] - paint2.origin + 4, y: Math.round(body3[1] - paint2.drop) + 4, gap: 14 };
    const isThere = turn === 1 || left === to.left && y === to.y;
    const mix15 = (from, end) => from + (end - from) * turn;
    eyes2(mix15(left, to.left), mix15(y, to.y), isThere && letGo?.isAll !== true ? "happy" : "open", mix15(gap3, to.gap));
    return true;
  };
  var drawMini3 = (hello, isStill) => {
    const { frames = -1, letGo } = hello;
    const top = (paint2.parts.findLast(isMiniBody2)?.[1] ?? 0) - paint2.drop;
    const turn = isStill ? 0 : turnOf2(hello);
    const smile = (by2) => miniEyes2().forEach((eye) => {
      const q3 = eye - by2;
      put2(q3 - 1, top + 3, 1, 1, INK2);
      put2(q3, top + 2, 1, 1, INK2);
      put2(q3 + 1, top + 3, 1, 1, INK2);
    });
    if (isStill && frames >= 0 && paint2.isCoarse) coarseEyes(MINI_TOP, "happy");
    else if (isStill && frames >= 0) {
      clicked2.face?.(4, top + 2);
      smile(0);
    }
    if (isStill) return frames >= 0;
    const by = paint2.isCoarse ? STEP * Math.round(armOf2(hello) / 4.5) : half7(armOf2(hello) / 2);
    clicked2.arm?.forEach((at5) => {
      const piece = paint2.parts[at5];
      if (piece !== void 0) paint2.parts[at5] = [piece[0], paint2.isCoarse ? Math.min(piece[1], HEIGHT2 - 2 * STEP - by) : piece[1] - by, piece[2], piece[3], piece[4]];
    });
    clicked2.sew?.(by);
    if (turn === 0 || letGo?.isAll === true) return false;
    if (paint2.isCoarse) {
      coarseEyes(MINI_TOP, turn === 1 ? "happy" : "open");
      return true;
    }
    clicked2.face?.(half7(4 - turn), top + 2);
    if (turn === 1) smile(1);
    else miniEyes2().forEach((q3) => put2(half7(q3 - turn), top + 2, 1, 2, INK2));
    return true;
  };
  var greet2 = (live2, isStill) => {
    const { him: him6, minis } = of2(live2);
    delete clicked2.him;
    delete clicked2.mini;
    if (!isGreeting2(live2)) return;
    const { hello } = him6;
    const his2 = (left, y, gap3) => {
      if (hello === void 0) return false;
      delete clicked2.him;
      const isDrawn = drawHim2(hello, isStill, left, y, gap3);
      clicked2.him = his2;
      return isDrawn;
    };
    clicked2.him = his2;
    clicked2.mini = (id) => {
      const mini2 = minis.get(id)?.hello;
      return mini2 !== void 0 && drawMini3(mini2, isStill);
    };
  };

  // vendor/busy-clawd/hooks/post.ts
  var FRAME4 = 1 / FRAMES_PER_TICK2;
  var STALE2 = 60;
  var LATE3 = 8;
  var AWAY2 = 14;
  var FALL2 = 9;
  var GLIDE2 = 0.12;
  var STILL3 = 20;
  var setMoment2 = (show3, isStill) => {
    show3.t = isStill ? stillAt2(show3) : show3.age;
    if (show3.read !== void 0) show3.line = isStill ? 0 : show3.read;
  };
  var mustGo2 = (live2) => seatOf2(live2.wanted, 0) === -1 || live2.wanted === "nap" || !isSameSeat2(live2) || isSitting(live2.wanted) && live2.wanted !== "think";
  var isForSession2 = (mail) => mail.to === void 0;
  var helperOf2 = (live2, id) => live2.helpers.find((helper) => helper.id === id);
  var canSee2 = (live2, room, id) => {
    const at5 = live2.helpers.findIndex((helper) => helper.id === id);
    return at5 >= 0 && at5 < besideHim2(live2, room);
  };
  var arrive4 = (live2, room, id, how, t = 0) => {
    const helper = helperOf2(live2, id);
    if (helper === void 0 || !canSee2(live2, room, id)) return;
    helper.reads ??= { how, age: 0, t };
    if (helper.leaving !== void 0 && helper.ducked === 0) helper.leaving = 0;
    delete helper.awaits;
  };
  var takeIn2 = (live2) => {
    const { post: post2, doing, show: show3 } = live2;
    for (const mail of doing.mail ?? []) {
      if (mail.id <= post2.seen) continue;
      post2.seen = mail.id;
      const isPlaying = mail.to === void 0 ? post2.waiting.some((one) => isForSession2(one.mail)) || show3 !== void 0 && isLetter2(show3) : isExpecting2(live2, mail.to) || helperOf2(live2, mail.to)?.reads !== void 0;
      if (isPlaying) continue;
      post2.waiting.push({ mail, age: 0 });
      if (isForSession2(mail)) post2.letter = { act: live2.wanted, isBehind: false };
    }
  };
  var follow2 = ({ post: { letter: letter4 }, wanted }) => {
    if (letter4 === void 0 || letter4.act === wanted) return;
    letter4.act = wanted;
    letter4.isBehind ||= wanted !== "think";
  };
  var isAtLetter2 = ({ post: post2, wanted }, { isGetting }) => post2.letter?.isBehind !== true && post2.waiting.length === 0 && (wanted === "think" || !isGetting && wanted === "reply");
  var gather2 = (live2) => {
    const { post: post2, planes, show: show3, helpers, doing } = live2;
    for (const id of [...post2.waiting.map(({ mail }) => mail.to), ...planes.map(({ to }) => to), show3?.to]) {
      if (id === void 0 || !isExpecting2(live2, id)) continue;
      const helper = helperOf2(live2, id);
      if (helper === void 0) helpers.push({ ...newMini2(live2, id), awaits: true, ...!doing.helpers.includes(id) && { leaving: 0 } });
      else if (helper.risen === 0 && helper.reads === void 0) helper.awaits = true;
    }
    live2.helpers = helpers.filter((helper) => {
      if (helper.awaits !== true || isExpecting2(live2, helper.id)) return true;
      delete helper.awaits;
      return helper.leaving === void 0;
    });
  };
  var readOn2 = ({ helpers }, isStill) => helpers.forEach((helper) => {
    const { reads: reads3 } = helper;
    if (reads3 === void 0) return;
    reads3.age += FRAME4;
    reads3.t = isStill ? READING_STILL2 : reads3.age;
    if (reads3.age >= (isStill ? STILL3 : READS2[reads3.how])) delete helper.reads;
  });
  var flyOn2 = (live2, room) => {
    live2.planes = live2.planes.filter((plane3) => {
      plane3.t += FRAME4;
      const at5 = helperOf2(live2, plane3.to)?.place ?? plane3.place ?? 0;
      plane3.place = plane3.place === void 0 ? at5 : plane3.place + Math.max(-GLIDE2, Math.min(GLIDE2, at5 - plane3.place));
      if (plane3.fallen === void 0 && !canSee2(live2, room, plane3.to)) plane3.fallen = 0;
      if (plane3.fallen !== void 0) return (plane3.fallen += 1 / FALL2) < 1;
      if (!plane3.isDiving && plane3.t >= landsAt2(plane3) - 1.5) {
        arrive4(live2, room, plane3.to, "page");
        const reads3 = helperOf2(live2, plane3.to)?.reads;
        if (reads3?.how === "page" && reads3.age === 0) reads3.age = reads3.t = plane3.t - opensAt2(plane3);
      }
      if (plane3.t < opensAt2(plane3)) return true;
      arrive4(live2, room, plane3.to, "page");
      return false;
    });
  };
  var throwOne2 = (live2, show3, to) => {
    const { computer: computer3, beat } = live2;
    const helper = helperOf2(live2, to);
    live2.post.waiting.shift();
    show3.age = 0;
    live2.planes.push({ to, t: 0, flies: fliesFor2(helper?.place ?? 0), from: thrownFrom2(computerAt2(computer3).place, computer3 === HOPPER2 && isFromRight2(beat)), isDiving: helper?.awaits === true || (helper?.ducked ?? 0) > 0 });
  };
  var callOne2 = (live2, room, show3, to) => {
    live2.post.waiting.shift();
    Object.assign(show3, { age: 0, t: 0, to, isSeen: canSee2(live2, room, to), isSent: false, keys: live2.beat });
  };
  var beginShow2 = (live2, room, isStill, isComingUp) => {
    const { waiting: waiting3, last: last2 } = live2.post;
    const mail = waiting3[0]?.mail;
    if (mail === void 0) return;
    const isGetting = mail.way === "in";
    const age = isGetting ? COMES4 - (isComingUp ? 0 : 0.4) : isForSession2(mail) ? -1.5 : 0;
    const show3 = { way: "", isGetting, age, t: age, over: isStill || isComingUp ? 1 : 0 };
    live2.show = show3;
    live2.stop = FINISH2;
    if (mail.to === void 0) {
      last2.letter = show3.way = pick4(LETTER2, live2.chosen, last2.letter)?.id ?? "";
      setMoment2(show3, isStill);
      waiting3.shift();
      return;
    }
    last2.message = show3.way = pick4(MESSAGE2, live2.chosen, last2.message, (one) => one.flies !== true || canSee2(live2, room, mail.to))?.id ?? "";
    const isPlane = isThrown2(show3);
    setMoment2(show3, isStill);
    if (isStill) {
      waiting3.shift();
      Object.assign(show3, { to: mail.to, isSeen: canSee2(live2, room, mail.to), isSent: true });
      arrive4(live2, room, mail.to, isPlane ? "page" : "face", READING_STILL2);
    } else if (isPlane) throwOne2(live2, show3, mail.to);
    else callOne2(live2, room, show3, mail.to);
  };
  var endShow2 = (live2) => {
    delete live2.show;
    delete live2.stop;
  };
  var type2 = (live2, show3, by) => {
    if (show3.keys === void 0) return;
    show3.keys += by;
    if (show3.keys < live2.beat + 8) return;
    delete show3.keys;
    if (live2.computer === HOPPER2) live2.beat = handsRest2("reply", HOPPER2, live2.beat + 8) ?? live2.beat;
  };
  var bringBack2 = (live2) => {
    if (live2.wanted === live2.scene || !isSameSeat2(live2) || isThrough2(live2)) return;
    change2(live2);
    delete live2.cover;
  };
  var goOn4 = (live2, show3) => {
    const { age, read = 0 } = show3;
    if (!isLetter2(show3) || age > opens2(show3)) show3.age += FRAME4;
    else if (age < opens2(show3)) show3.age = Math.min(opens2(show3), age + FRAME4);
    else if (read < LEAST_READ2 || isAtLetter2(live2, show3)) show3.read = read + FRAME4;
    else show3.age += FRAME4;
  };
  var playOn2 = (live2, room, show3, isStill) => {
    if (!isStill && isLetter2(show3) && live2.post.letter?.isBehind === true && show3.age < changesHands2(show3)) show3.away ??= 0;
    if (show3.away === void 0) goOn4(live2, show3);
    setMoment2(show3, isStill);
    if (isStill) {
      const lasted = show3.age + (show3.read ?? 0) - (show3.isGetting ? COMES4 : 0);
      if (isLetter2(show3)) show3.over = 1;
      if (show3.away !== void 0 || (isLetter2(show3) ? lasted >= LEAST_READ2 && !isAtLetter2(live2, show3) : lasted >= STILL3)) endShow2(live2);
      return;
    }
    if (show3.away !== void 0) {
      show3.away += 1 / AWAY2;
      type2(live2, show3, 2 * FRAME4);
      const isBack3 = show3.away > 0.5;
      if (isBack3 && show3.isOver !== true && !mustGo2(live2)) bringBack2(live2);
      show3.isOver = isBack3;
      show3.over = show3.isOver ? 2 - 2 * show3.away : Math.min(1, show3.over + 1 / COVER2);
      return show3.away >= 1 ? endShow2(live2) : void 0;
    }
    const next2 = live2.post.waiting[0]?.mail.to;
    const isSoon = show3.age >= (messageOf2(show3)?.next ?? 0);
    if (isThrown2(show3)) {
      if (isSoon && next2 !== void 0 && canSee2(live2, room, next2)) throwOne2(live2, show3, next2);
      else if (show3.age >= lastsFor2(show3)) endShow2(live2);
      return;
    }
    if (show3.isOver === true) {
      show3.over -= 1 / COVER2;
      return show3.over <= 0.01 ? endShow2(live2) : void 0;
    }
    show3.over = Math.min(1, show3.over + 1 / COVER2);
    if (!isLetter2(show3)) {
      type2(live2, show3, FRAME4);
      if (show3.isSent !== true && show3.age >= ARRIVES2) {
        show3.isSent = true;
        arrive4(live2, room, show3.to, "face");
      }
      if (isSoon && next2 !== void 0) {
        Object.assign(show3, { was: show3.to });
        return callOne2(live2, room, show3, next2);
      }
    }
    if (show3.age < lastsFor2(show3)) return;
    show3.isOver = true;
    bringBack2(live2);
  };
  var cutShort2 = (live2) => {
    const { post: post2, show: show3, planes, wanted, lingered } = live2;
    const isDone = wanted === "done";
    const spare = LATE3 + (isDone ? Math.max(0, LINGER2 - lingered) : 0);
    if (show3 !== void 0 && show3.isOver !== true) {
      const lasts = isDone && !isLetter2(show3) && !isThrown2(show3) && show3.isSeen === true && show3.isSent !== true ? ARRIVES2 + READS2.face : lastsFor2(show3) + (isThrown2(show3) ? 0 : COVER2 * FRAME4);
      const isOpen = isLetter2(show3) && show3.age >= opens2(show3);
      const toRead = isLetter2(show3) && show3.age <= opens2(show3) ? Math.max(0, LEAST_READ2 - (show3.read ?? 0)) : 0;
      if (lasts - show3.age + toRead > spare && !(isDone && isOpen)) show3.away ??= 0;
    }
    planes.forEach((plane3) => {
      if (!isDone || opensAt2(plane3) + READS2.page - plane3.t > spare) plane3.fallen ??= 0;
    });
    post2.goingTo = wanted;
  };
  var deliver2 = (live2, room, isStill) => {
    const { post: post2 } = live2;
    takeIn2(live2);
    follow2(live2);
    gather2(live2);
    const isGoing = mustGo2(live2);
    if (!isGoing) delete post2.goingTo;
    else if (post2.goingTo !== live2.wanted) cutShort2(live2);
    const willSit = live2.wanted === "think" || isScreenAct2(live2.wanted);
    post2.waiting = post2.waiting.filter((one) => {
      one.age += FRAME4;
      if (isForSession2(one.mail) && post2.letter?.isBehind === true) return false;
      if (one.age <= STALE2 && (willSit || one.mail.way === "in")) return true;
      arrive4(live2, room, one.mail.to, "nod");
      return false;
    });
    if (isStill && isGoing && live2.show !== void 0) endShow2(live2);
    if (isStill) live2.planes = [];
    readOn2(live2, isStill);
    flyOn2(live2, room);
    if (live2.show !== void 0) playOn2(live2, room, live2.show, isStill);
    else if (post2.waiting.length === 0) delete live2.stop;
    else if (live2.swap === DUCK2 && seatOf2(live2.scene, 0) !== -1 && live2.scene !== "nap" && post2.waiting[0]?.mail.way === "in") beginShow2(live2, room, isStill, true);
    else if (live2.swap !== void 0 || live2.finishing !== void 0 || isGoing || seatOf2(live2.scene, 0) === -1 || live2.scene === "nap" || live2.off !== void 0 || isLookingUp2(live2) || isAtNote(live2) || isNoticing(live2)) delete live2.stop;
    else {
      if (live2.stop === void 0) {
        live2.stop = 0;
        moveHands2(live2, false);
      }
      if (isStill || live2.stop >= FINISH2 || isFinished2(live2)) beginShow2(live2, room, isStill, false);
    }
    live2.isMinding = live2.wanted === "done" && (live2.planes.length > 0 || live2.helpers.some(({ reads: reads3 }) => reads3 !== void 0));
  };

  // vendor/busy-clawd/hooks/crews.ts
  var CREWS2 = {
    gentlemen: {
      name: "Gentleclawds",
      also: "gentlemen",
      him: { hat: "top", clothes: "suit", accessory: "monocleGlass" },
      minis: [
        { hat: "bowler", clothes: "suit", accessory: "moustache" },
        { hat: "top", clothes: "waistcoat" },
        { hat: "bowler", clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "straw", clothes: "waistcoat", accessory: "moustache" },
        { hat: "top", clothes: "tuxedo" }
      ]
    },
    builders: {
      name: "Clawd the Builder",
      also: "building site construction workers",
      him: { hat: "helmet", clothes: "builder", accessory: "hammer" },
      minis: [
        { hat: "helmet", clothes: "toolBelt", accessory: "hammer" },
        { hat: "helmet", clothes: "dungarees", accessory: "wrench" },
        { hat: "foreman", clothes: "foreman", accessory: "clipboard" },
        { hat: "helmet", clothes: "painter", accessory: "roller" },
        { hat: "welder", clothes: "welder", accessory: "torch" }
      ]
    },
    business: {
      name: "Serious Business",
      also: "suits office",
      him: { clothes: "business" },
      minis: [{ clothes: "navySuit" }, { clothes: "greySuit" }, { clothes: "brownSuit" }, { clothes: "greenSuit" }, { clothes: "burgundySuit" }]
    },
    hospital: {
      name: "Dr Clawd",
      also: "doctor nurses hospital",
      him: { hat: "mirror", clothes: "lab", accessory: "stethoscope" },
      minis: [
        { hat: "nurse", clothes: "scrubs" },
        { clothes: "scrubs", accessory: "surgical" },
        { hat: "nurse", clothes: "scrubs", accessory: "glasses" },
        { clothes: "lab", accessory: "badge" },
        { hat: "nurse", clothes: "scrubs", accessory: "surgical" }
      ]
    },
    kitchen: {
      name: "Let Him Cook",
      also: "kitchen chefs",
      him: { hat: "chef", clothes: "chef", accessory: "moustache" },
      minis: [
        { hat: "chef", clothes: "apron" },
        { hat: "egg", clothes: "chef" },
        { hat: "chef", clothes: "chef", accessory: "bandana" },
        { clothes: "tuxedo", accessory: "moustache" },
        { hat: "mushroom", clothes: "apron" }
      ]
    },
    pirates: {
      name: "Shiver Me Tokens",
      also: "pirates",
      him: { hat: "pirate", clothes: "breton", accessory: "patch" },
      minis: [
        { hat: "sailor", clothes: "breton" },
        { hat: "headscarf", clothes: "breton", accessory: "patch" },
        { hat: "sailor", clothes: "breton", accessory: "bandana" },
        { hat: "headscarf", clothes: "dungarees", accessory: "bird" },
        { hat: "sailor", clothes: "breton", accessory: "moustache" }
      ]
    },
    court: {
      name: "God Save the Clawd",
      also: "royal court king queen",
      him: { hat: "crown", clothes: "robe", accessory: "monocleChain" },
      minis: [
        { hat: "jester", accessory: "bell" },
        { hat: "bow", clothes: "robe" },
        { clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "crown", accessory: "medal" },
        { hat: "beret", clothes: "waistcoat" }
      ]
    },
    site: {
      name: "Builders (old)",
      him: { hat: "hard", clothes: "hivis", accessory: "pencil" },
      minis: [
        { hat: "hard", clothes: "dungarees" },
        { hat: "cone", clothes: "hivis" },
        { hat: "hard", clothes: "hivis", accessory: "shades" },
        { hat: "cap", clothes: "dungarees" },
        { hat: "hard", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    wizards: {
      name: "Wizard school",
      him: { hat: "wizard", clothes: "wizard", accessory: "beard" },
      minis: [
        { hat: "wizard", clothes: "wizard" },
        { hat: "frog" },
        { hat: "wizard", clothes: "hoodie", accessory: "bird" },
        { hat: "cat", accessory: "whiskers" },
        { hat: "books", clothes: "wizard" }
      ]
    },
    workshop: {
      name: "Santa\u2019s workshop",
      him: { hat: "santa", clothes: "santa", accessory: "beard" },
      minis: [
        { hat: "elf", clothes: "christmas" },
        { hat: "antlers", accessory: "redNose" },
        { hat: "elf", clothes: "dungarees" },
        { hat: "bow", clothes: "gift" },
        { hat: "elf", clothes: "christmas", accessory: "glasses" }
      ]
    },
    space: {
      name: "Space mission",
      him: { hat: "space", clothes: "space", accessory: "medal" },
      minis: [
        { hat: "space", clothes: "space" },
        { hat: "antennae", clothes: "scrubs" },
        { hat: "headphones", clothes: "space" },
        { hat: "space", clothes: "space", accessory: "badge" },
        { hat: "headphones", clothes: "waistcoat", accessory: "glasses" }
      ]
    },
    sheriff: {
      name: "Wild West",
      him: { hat: "cowboy", clothes: "sheriff", accessory: "bandana" },
      minis: [
        { hat: "cowboy", clothes: "dungarees" },
        { hat: "cow", clothes: "cow" },
        { hat: "cowboy", clothes: "waistcoat", accessory: "moustache" },
        { hat: "cowboy", accessory: "bandana" },
        { hat: "straw", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    bees: {
      name: "Beehive",
      him: { hat: "crown", clothes: "bee", accessory: "wings" },
      minis: [
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "hard", clothes: "bee", accessory: "wings" },
        { hat: "flower" },
        { hat: "antennae", clothes: "bee", accessory: "glasses" },
        { hat: "bow", clothes: "bee", accessory: "wings" }
      ]
    },
    farm: {
      name: "Farm",
      him: { hat: "straw", clothes: "dungarees", accessory: "bandana" },
      minis: [
        { hat: "cow", clothes: "cow" },
        { hat: "pig", accessory: "snout" },
        { hat: "sheep", clothes: "fleece" },
        { hat: "hen", clothes: "fleece", accessory: "beak" },
        { hat: "cat", accessory: "whiskers" }
      ]
    },
    ducks: {
      name: "Mother duck",
      him: { hat: "headscarf", clothes: "duckling", accessory: "beak" },
      minis: [
        { clothes: "duckling", accessory: "beak" },
        { hat: "shell", clothes: "duckling", accessory: "beak" },
        { hat: "bow", clothes: "duckling", accessory: "beak" },
        { hat: "propeller", clothes: "duckling", accessory: "beak" },
        { hat: "flower", clothes: "duckling", accessory: "beak" }
      ]
    },
    halloween: {
      name: "Halloween",
      him: { hat: "pumpkin", clothes: "skeleton", accessory: "bat" },
      minis: [
        { clothes: "ghost" },
        { hat: "wizard", clothes: "gown" },
        { hat: "cat", clothes: "skeleton", accessory: "whiskers" },
        { hat: "pumpkin", accessory: "bat" },
        { hat: "bow", clothes: "ghost" }
      ]
    },
    newYear: {
      name: "New Year",
      him: { hat: "year", clothes: "glitter", accessory: "sparkler" },
      minis: [
        { hat: "party", accessory: "horn" },
        { hat: "clock", clothes: "tuxedo" },
        { hat: "top", clothes: "glitter", accessory: "sparkler" },
        { hat: "year", clothes: "waistcoat", accessory: "bowTie" },
        { hat: "bow", clothes: "glitter", accessory: "hearts" }
      ]
    },
    snow: {
      name: "Snowman and penguins",
      him: { hat: "top", clothes: "snowman", accessory: "scarf" },
      minis: [
        { clothes: "penguin", accessory: "beak" },
        { hat: "beanie", clothes: "penguin", accessory: "beak" },
        { hat: "headphones", clothes: "penguin", accessory: "beak" },
        { clothes: "penguin", accessory: "scarf" },
        { hat: "bow", clothes: "penguin", accessory: "beak" }
      ]
    },
    lab: {
      name: "Laboratory",
      him: { hat: "bulb", clothes: "lab", accessory: "glasses" },
      minis: [
        { clothes: "lab", accessory: "glasses" },
        { hat: "graduate", clothes: "lab" },
        { clothes: "lab", accessory: "snorkel" },
        { hat: "sprout", clothes: "lab" },
        { clothes: "lab", accessory: "moustache" }
      ]
    },
    football: {
      name: "Football team",
      him: { hat: "cap", clothes: "varsity", accessory: "moustache" },
      minis: [
        { hat: "headband", clothes: "football" },
        { hat: "ball", clothes: "football" },
        { clothes: "football" },
        { hat: "cap", clothes: "raincoat" },
        { hat: "beanie", clothes: "football" }
      ]
    },
    garden: {
      name: "Garden",
      him: { hat: "straw", clothes: "apron", accessory: "bird" },
      minis: [
        { hat: "flower", accessory: "cheeks" },
        { hat: "sprout", clothes: "strawberry" },
        { hat: "mushroom" },
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "sprout", clothes: "box" }
      ]
    },
    film: {
      name: "Film crew",
      him: { hat: "beret", clothes: "breton", accessory: "shades" },
      minis: [
        { hat: "clapper", clothes: "hoodie" },
        { hat: "headphones", clothes: "hoodie", accessory: "badge" },
        { clothes: "tuxedo", accessory: "shades" },
        { hat: "bow", accessory: "hearts" },
        { hat: "cap", accessory: "cinema" }
      ]
    },
    sleepover: {
      name: "Sleepover",
      him: { hat: "nightcap", clothes: "pyjamas", accessory: "cheeks" },
      minis: [
        { hat: "curlers", clothes: "bathrobe" },
        { clothes: "bear" },
        { hat: "sleepMask", clothes: "pyjamas" },
        { clothes: "dino", accessory: "teddy" },
        { hat: "nightcap", clothes: "night" }
      ]
    }
  };

  // vendor/busy-clawd/hooks/schedule.ts
  var A_DAY2 = 864e5;
  var MIDNIGHT2 = 24 * 60;
  var dayOf2 = (year, month, date) => Date.UTC(year, month - 1, date) / A_DAY2;
  var dateOf2 = (day) => {
    const at5 = new Date(day * A_DAY2);
    return { year: at5.getUTCFullYear(), month: at5.getUTCMonth() + 1, date: at5.getUTCDate() };
  };
  var weekdayOf2 = (day) => ((day + 4) % 7 + 7) % 7;
  var HERE2 = {
    at: (ms) => {
      const at5 = new Date(ms);
      return { day: dayOf2(at5.getFullYear(), at5.getMonth() + 1, at5.getDate()), minutes: at5.getHours() * 60 + at5.getMinutes() };
    },
    ms: (day, minutes) => {
      const { year, month, date } = dateOf2(day);
      return new Date(year, month - 1, date, 0, minutes).getTime();
    }
  };
  var momentOf2 = (zone, day, minutes) => {
    const ms = zone.ms(day, minutes);
    const past = (at5) => {
      const wall = zone.at(at5);
      return (wall.day - day) * MIDNIGHT2 + wall.minutes - minutes;
    };
    let [before, after] = [-Math.max(0, past(ms)), 0];
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2);
      if (past(ms + middle * 6e4) < 0) before = middle;
      else after = middle;
    }
    return ms + after * 6e4;
  };
  var DAY_END2 = 48;
  var EVERY_DAY2 = [0, 1, 2, 3, 4, 5, 6];
  var daysIn2 = (month) => month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31;
  var yearly2 = (year, [month, date]) => Math.min(dayOf2(year, month, date), dayOf2(year, month + 1, 1) - 1);
  var isAllDay2 = ({ from, to }) => from === 0 && to === DAY_END2;
  var datesFrom2 = (year, [first, last2]) => {
    const isOver = first[0] > last2[0] || first[0] === last2[0] && first[1] > last2[1];
    return [yearly2(year, first), yearly2(year + (isOver ? 1 : 0), last2)];
  };
  var isDay2 = ({ days, dates }, day) => {
    if (dates === void 0) return days.includes(weekdayOf2(day));
    const { year } = dateOf2(day);
    return [year - 1, year].some((one) => {
      const [first, last2] = datesFrom2(one, dates);
      return first <= day && day <= last2;
    });
  };
  var isLong2 = (when) => when.dates !== void 0 && isAllDay2(when);
  var spanOf4 = (entry, day, zone) => ({
    entry,
    day,
    from: momentOf2(zone, day, entry.from * 30),
    to: momentOf2(zone, day + (entry.to <= entry.from ? 1 : 0), entry.to * 30)
  });
  var longSpanOf2 = (entry, year, dates, zone) => {
    const [first, last2] = datesFrom2(year, dates);
    return { entry, day: first, from: momentOf2(zone, first, 0), to: momentOf2(zone, last2, MIDNIGHT2) };
  };
  var spanAt2 = (entry, now, zone) => {
    if (!entry.isOn) return void 0;
    const { day } = zone.at(now);
    const { dates } = entry;
    const spans = dates !== void 0 && isLong2(entry) ? [0, 1].map((ago) => longSpanOf2(entry, dateOf2(day).year - ago, dates, zone)) : [day, day - 1].filter((one) => isDay2(entry, one)).map((one) => spanOf4(entry, one, zone));
    return spans.find(({ from, to }) => from <= now && now < to);
  };
  var skipOf2 = ({ entry, day }, now, zone = HERE2) => ({ id: entry.id, day: isLong2(entry) ? zone.at(now).day : day });
  var isSkipped2 = ({ skipped }, span, now, zone) => {
    const { id, day } = skipOf2(span, now, zone);
    return skipped.some((one) => one.id === id && one.day === day);
  };
  var onNow2 = (table, now, zone) => {
    const all3 = table.entries.flatMap((entry) => spanAt2(entry, now, zone) ?? []);
    return [...all3.filter(({ entry }) => entry.dates !== void 0), ...all3.filter(({ entry }) => entry.dates === void 0)];
  };
  var wearsAt2 = (table, now, zone = HERE2) => {
    const all3 = onNow2(table, now, zone);
    const { byHand } = table;
    const over = byHand && all3.find(({ entry, day }) => entry.id === byHand.id && day === byHand.day);
    if (byHand !== void 0 && over !== void 0) return { span: over, everyone: byHand.everyone, isByHand: true, waiting: [], skipped: [] };
    const skipped = all3.filter((span2) => isSkipped2(table, span2, now, zone));
    const [span, ...waiting3] = all3.filter((one) => !skipped.includes(one));
    return { ...span !== void 0 && { span, everyone: span.entry.everyone }, isByHand: false, waiting: waiting3, skipped };
  };
  var MOST_ENTRIES2 = 12;
  var objectFrom2 = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? kept : {};
  var listFrom2 = (kept) => Array.isArray(kept) ? kept : [];
  var idIn2 = (kept) => objectFrom2(kept).id;
  var stepped2 = (kept, step3) => {
    const before = objectFrom2(kept);
    const entries = listFrom2(before.entries);
    const skipped = listFrom2(before.skipped);
    const { byHand, ...rest } = before;
    const without2 = (id, isNow = false) => ({ ...rest, ...byHand !== void 0 && !isNow && idIn2(byHand) !== id && { byHand }, skipped: skipped.filter((one) => idIn2(one) !== id) });
    const isThis = (id) => (one) => idIn2(one) === id;
    if (step3.is === "put") {
      const { entry } = step3;
      const isNew = !entries.some(isThis(entry.id));
      return { ...without2(entry.id, step3.isNow), entries: isNew ? [entry, ...entries] : entries.map((one) => isThis(entry.id)(one) ? entry : one) };
    }
    if (step3.is === "gone") return { ...without2(step3.id), entries: entries.filter((one) => !isThis(step3.id)(one)) };
    if (step3.is === "first") return { ...before, entries: [...entries.filter(isThis(step3.id)), ...entries.filter((one) => !isThis(step3.id)(one))] };
    if (step3.is === "switched") return { ...without2(step3.id, step3.isNow), entries: entries.map((one) => isThis(step3.id)(one) ? { ...objectFrom2(one), isOn: step3.isOn } : one) };
    if (step3.is === "dressed") return { ...before, byHand: step3.byHand };
    if (step3.is === "undressed") return { ...rest };
    if (step3.is === "skipped") return { ...before, skipped: [...skipped.filter((one) => !isThis(step3.skip.id)(one)), step3.skip] };
    if (step3.is === "unskipped") return { ...before, skipped: skipped.filter((one) => !isThis(step3.skip.id)(one)) };
    return before;
  };
  var isWhole2 = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
  var dateFrom2 = (kept) => {
    const [month, date] = listFrom2(kept);
    return isWhole2(month, 1, 12) && isWhole2(date, 1, daysIn2(month)) ? [month, date] : void 0;
  };
  var entryFrom2 = (kept) => {
    const { id, isOn: isOn2, everyone, crew, from, to, days, dates } = objectFrom2(kept);
    const [first, last2] = listFrom2(dates).map(dateFrom2);
    if (typeof id !== "string" || id === "" || id.length > 40 || !isWhole2(from, 0, DAY_END2 - 1) || !isWhole2(to, 1, DAY_END2)) return [];
    const weekdays = EVERY_DAY2.filter((day) => listFrom2(days).includes(day));
    if (dates !== void 0 ? first === void 0 || last2 === void 0 : weekdays.length === 0) return [];
    const team = typeof crew === "string" && Object.hasOwn(CREWS2, crew) ? CREWS2[crew] : void 0;
    return [
      {
        id,
        isOn: isOn2 !== false,
        everyone: everyoneFrom2(team ?? everyone),
        ...(team !== void 0 || typeof crew === "string" && isOwn(crew)) && { crew },
        from,
        to,
        days: weekdays,
        ...first !== void 0 && last2 !== void 0 && { dates: [first, last2] }
      }
    ];
  };
  var skipFrom2 = (kept) => {
    const { id, day } = objectFrom2(kept);
    return typeof id === "string" && Number.isInteger(day) ? [{ id, day }] : [];
  };
  var timetableFrom2 = (kept) => {
    const { entries, byHand, skipped } = objectFrom2(kept);
    const [hand3] = skipFrom2(byHand);
    return {
      entries: listFrom2(entries).flatMap(entryFrom2).filter(({ id }, i, all3) => all3.findIndex((other3) => other3.id === id) === i).slice(0, MOST_ENTRIES2 * 2),
      ...hand3 !== void 0 && { byHand: { ...hand3, everyone: everyoneFrom2(objectFrom2(byHand).everyone) } },
      skipped: listFrom2(skipped).flatMap(skipFrom2)
    };
  };

  // src/web.ts
  var get = (id) => document.getElementById(id);
  var canvas = get("actor");
  var native = !!window.webkit?.messageHandlers?.busy;
  var localise = (value) => native ? chinese(value) : value;
  if (native) {
    document.documentElement.lang = "zh-CN";
    get("close").textContent = "\u5B8C\u6210";
    get("status").textContent = chinese(labels.idle);
    get("actor").setAttribute("aria-label", "Codex \u52A8\u753B\u4F19\u4F34");
    document.querySelector("nav").setAttribute("aria-label", "\u8BBE\u7F6E");
  }
  var live = document.body.hasAttribute("data-live") && location.hostname === "127.0.0.1";
  var post = (value) => window.webkit?.messageHandlers.busy.postMessage(value);
  var key2 = "busy-clawd-for-codex";
  function readPrefs() {
    try {
      return JSON.parse(window.busyPrefs ?? localStorage.getItem(key2) ?? "{}") ?? {};
    } catch {
      return {};
    }
  }
  var raw = readPrefs();
  var clawd = clawd_exports;
  var characters = ["Clawd", "Blue cloud", "Peach cloud"];
  var initial = native ? ["cloud", "peach"].includes(raw.character) ? raw.character : "clawd" : "cloud";
  var art = initial === "clawd" ? clawd : cloud_exports;
  var prefs = {
    character: initial,
    everyone: art.everyoneFrom(raw.everyone ?? (native ? art.NOBODY : CREWS.classic)),
    stars: art.favouritesFrom(raw.stars),
    limit: Number.isInteger(raw.limit) && raw.limit >= 0 && raw.limit <= 5 ? raw.limit : 5,
    autoFit: raw.autoFit ?? (raw.limit === void 0 || raw.limit === 5),
    parallel: raw.parallel !== false,
    halo: raw.halo !== false,
    visitors: raw.visitors !== false,
    choices: art.chosenFrom(raw.choices),
    table: art.timetableFrom(raw.table),
    motion: ["always", "still"].includes(raw.motion) ? raw.motion : "system"
  };
  var current = () => art.wearsAt(prefs.table, Date.now()).everyone ?? prefs.everyone;
  var engine = new Engine(current(), prefs.choices, native || live, art);
  var seats = /* @__PURE__ */ new Map();
  var motion = /* @__PURE__ */ new WeakMap();
  var actors = [{ engine, unread: false }];
  var viewport = { width: 736, height: 128, gap: 192, zoom: 2 };
  var layout;
  var rowMotion = new RowMotion();
  var latest;
  function changeCharacter(i) {
    prefs.character = i === 0 ? "clawd" : i === 1 ? "cloud" : "peach";
    const next2 = i === 0 ? clawd : cloud_exports;
    if (art !== next2) {
      art = next2;
      engine = new Engine(current(), prefs.choices, false, art);
      seats.clear();
      actors = [{ engine, unread: false }];
      if (latest) sync(latest);
    }
    last = "";
    bounds = "";
    save();
    render();
    panel2(true);
  }
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function configure(actor) {
    actor.live.wants = current();
    actor.live.chosen = prefs.choices;
    actor.limit = prefs.limit;
    actor.visitors = prefs.visitors;
    actor.separateCrew = native && art === clawd;
    actor.still = prefs.motion === "still" || prefs.motion === "system" && reduced.matches;
  }
  function apply() {
    for (const { engine: engine2 } of actors) configure(engine2);
  }
  reduced.addEventListener("change", apply);
  apply();
  setInterval(apply, 15e3);
  function save() {
    apply();
    const json = JSON.stringify(prefs);
    try {
      localStorage.setItem(key2, json);
    } catch {
    }
    post({ prefs: json });
  }
  var sunset = {
    "#d4d8ff": "#ffe0ba",
    "#acaeff": "#ffbb8c",
    "#819fff": "#fa9867",
    "#607ff9": "#ef764b",
    "#4964f5": "#d65940",
    "#343fca": "#932d32",
    "#3d52df": "#a3372e",
    "#4155ff": "#a83a35"
  };
  function draw2(c, parts, width2, height, dx = 0, dy = 0, scale = 4) {
    if (c.width !== width2 * scale || c.height !== height * scale) {
      c.width = width2 * scale;
      c.height = height * scale;
    }
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    for (const [x, y, w, h, color] of parts) {
      ctx.fillStyle = prefs.character === "peach" ? sunset[color] ?? color : color;
      const left = Math.round((x + dx) * scale), top = Math.round((y + dy) * scale);
      ctx.fillRect(left, top, Math.round((x + dx + w) * scale) - left, Math.round((y + dy + h) * scale) - top);
    }
  }
  var last = "";
  var bounds = "";
  var width = 0;
  function render(instant = false) {
    if (native) {
      if (actors.some((a) => a.until || a.finishing)) actors = actors.filter((a) => (!a.until || a.until > Date.now()) && (!a.finishing || prefs.limit && teamOf2(a.engine).rotation.hasResults));
      const engines = actors.map((a) => a.engine);
      const frames = actors.map(({ engine: engine2, unread }) => {
        engine2.advance();
        if (art === clawd) {
          let desk2 = motion.get(engine2);
          if (!desk2) motion.set(engine2, desk2 = new DeskMotion());
          const picture6 = clawdPicture(engine2, unread, prefs.halo, true);
          return desk2.frame(picture6, engine2.steps, instant || engine2.still || !!engine2.live.arriving || !!engine2.live.isChanging);
        }
        return { parts: engine2.draw(void 0, true), room: engine2.room, unread };
      });
      const pictures = art === clawd ? withTeams(frames, engines, viewport, prefs.autoFit ? Infinity : prefs.limit, prefs.halo) : frames;
      const hash2 = JSON.stringify(pictures);
      if (last === hash2 && !rowMotion.moving) return;
      last = hash2;
      layout = rowMotion.frame(
        pictures,
        engines,
        viewport,
        instant || art !== clawd || actors.some((a) => a.engine.still)
      );
      const scene3 = compose(pictures, viewport, layout);
      draw2(canvas, scene3.parts, viewport.width, viewport.height, 0, 0, 2);
      const info = { hits: scene3.hits, helpers: pictures.reduce((n, p2) => n + drawn(p2), 0), mains: actors.length, halos: scene3.halos };
      const signature = JSON.stringify(info);
      if (bounds !== signature) {
        bounds = signature;
        post(info);
      }
      return;
    }
    engine.advance();
    const extra = art === clawd ? 16 : 0;
    const parts = extra ? clawdPicture(engine, false, prefs.halo).parts : engine.draw();
    const hash = JSON.stringify(parts);
    if (last === hash && width === engine.width) return;
    last = hash;
    draw2(canvas, parts, engine.width, HEIGHT + extra, 0, extra);
    width = engine.width;
  }
  window.resizeCrew = (size) => {
    viewport = size;
    rowMotion = new RowMotion();
    layout = void 0;
    last = bounds = "";
    render();
  };
  function sync(d, hidden3 = false) {
    const { desks, readSeats, ...single } = d;
    const old = actors;
    const group = native && prefs.parallel && desks?.length ? desks : [{ ...single, seat: 0, unread: false }];
    const next2 = /* @__PURE__ */ new Map();
    actors = group.map((state) => {
      const actor = seats.get(state.seat) ?? (next2.size === 0 && (seats.size === 0 || seats.has(0) || state.seat === 0) ? engine : new Engine(current(), prefs.choices, false, art));
      next2.set(state.seat, actor);
      configure(actor);
      if (actor.separateCrew) teamOf2(actor).update(prefs.visitors ? state : { ...state, guests: void 0 }, actor.steps, prefs.choices, hidden3 || !prefs.limit);
      actor.update(state);
      if (native && hidden3) {
        actor.gestures.clear();
        actor.encounters.clear();
        if (state.act !== "compact") actor.reactions.clear();
        const expected = actor.separateCrew ? 0 : Math.min(actor.limit, state.helpers.length);
        for (let i = 0; i < 150 && actor.room !== expected; i++) actor.advance();
      }
      return { engine: actor, unread: state.unread === true };
    });
    engine = actors[0].engine;
    if (native && art === clawd && prefs.parallel && !hidden3 && prefs.limit) {
      for (const [index, a] of old.entries()) {
        const crew = teamOf2(a.engine);
        if (!crew.rotation.hasResults || actors.some((b) => b.engine === a.engine)) continue;
        if (!a.finishing) {
          crew.update(idle, a.engine.steps, prefs.choices);
          a.engine.update(idle);
        }
        actors.splice(index, 0, { engine: a.engine, unread: false, finishing: true });
      }
    }
    if (native && art === clawd && prefs.parallel && !hidden3 && enabled(prefs.choices, "candy")) {
      const now = Date.now();
      const exits = new Set(readSeats?.map((seat) => seats.get(seat)));
      for (const [index, a] of old.entries()) {
        if (a.engine.still) continue;
        const occupied = actors.find((b) => b.engine === a.engine);
        if (a.unread && exits.has(a.engine)) {
          const eater = occupied?.engine ?? (next2.has(0) ? engine : a.engine);
          eater.gestures.read(eater.steps);
          if (!occupied && !next2.has(0)) actors.splice(index, 0, { engine: eater, unread: false, until: now + gestures.candy.duration * 1e3 });
        } else if (a.until && a.until > now && !occupied && !next2.has(0)) actors.splice(index, 0, a);
      }
    }
    seats = next2;
    if (native) render(hidden3);
  }
  window.updateDoing = (d, hidden3 = false) => {
    latest = d;
    sync(d, hidden3);
    get("status").textContent = localise(labels[d.act]);
    canvas.setAttribute("aria-label", localise(labels[d.act]) + (native ? "\uFF0C\u70B9\u6309\u6325\u624B\u3002" : ". Click to wave."));
  };
  window.setParallel = (value) => {
    prefs.parallel = value;
    save();
    post({ parallel: value });
    if (latest) sync(latest);
    if (!document.body.classList.contains("floating")) panel2(true);
  };
  if (native) post({ parallel: prefs.parallel });
  window.showSettings = (open) => {
    document.body.classList.toggle("floating", !open && native);
    if (open) panel2();
    post({ settings: open });
  };
  document.body.classList.toggle("native", native);
  document.body.classList.toggle("floating", native);
  get("close").hidden = !native;
  get("close").onclick = () => window.showSettings(false);
  get("mode").textContent = native ? "\u8BBE\u7F6E" : live ? "Live" : "Preview";
  get("next").hidden = native || live;
  canvas.onclick = (e) => {
    const r3 = canvas.getBoundingClientRect();
    if (native && layout) {
      const ratio = Math.min(r3.width / viewport.width, r3.height / viewport.height);
      const at5 = locate(
        layout,
        (e.clientX - r3.left - r3.width / 2) / ratio + viewport.width / 2,
        (e.clientY - r3.bottom) / ratio + viewport.height
      );
      if (at5) {
        const actor = actors[at5.desk].engine;
        const crew = actor.separateCrew && prefs.limit ? teamOf2(actor) : void 0;
        if (crew && at5.x < 0) crew.wave(Math.ceil(-at5.x / HELPER_WIDTH) - 1, actor.steps);
        else if (crew?.onScreen && at5.x >= 54) crew.wave(0, actor.steps);
        else actor.click(at5.x, at5.y, true);
      }
      return;
    }
    const scale = Math.min(r3.width / engine.width, r3.height / (HEIGHT + (art === clawd ? 16 : 0)));
    engine.click((e.clientX - r3.left - r3.width / 2) / scale + engine.width / 2, (e.clientY - r3.bottom) / scale + HEIGHT);
  };
  canvas.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      const [x, y, w, h] = engine.draw().filter(([x2]) => x2 >= engine.width - 96).sort((a, b) => b[2] * b[3] - a[2] * a[3])[0] ?? [0, 0, 0, 0];
      engine.click(x + w / 2, y + h / 2);
    }
  };
  var scene2 = 1;
  var timer;
  function next() {
    clearTimeout(timer);
    const d = demoAt(scene2++);
    window.updateDoing(d);
    timer = window.setTimeout(next, d.act === "team" ? 6600 : 3900);
  }
  async function follow3() {
    let previous = "", failures = 0;
    while (failures < 4) {
      try {
        const response = await fetch("./state", { cache: "no-store", signal: AbortSignal.timeout(4500) });
        if (!response.ok) throw Error("Disconnected");
        const frame3 = await response.text();
        if (frame3 !== previous) window.updateDoing(JSON.parse(frame3));
        previous = frame3;
        failures = 0;
      } catch {
        failures++;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    get("mode").textContent = "Offline";
    window.updateDoing({ act: "lost", task: null, computer: 0, helpers: [], born: 0 });
  }
  if (live) void follow3();
  else if (!native) {
    get("next").onclick = next;
    next();
  }
  render();
  setInterval(render, FRAME_MS);
  var tabs = ["Wardrobe", "Crews", "Favorites", "Schedule", "Motion"];
  var tab = tabs[0];
  var who = 0;
  var slot = "hat";
  var parent = get("panel");
  function add(to, tag, text = "", cls = "") {
    const el = document.createElement(tag);
    el.textContent = localise(text);
    el.className = cls;
    to.append(el);
    return el;
  }
  var row = () => add(parent, "div", "", "row");
  function button(to, text, click, active2) {
    const b = add(to, "button", text);
    if (active2 !== void 0) b.setAttribute("aria-pressed", String(active2));
    b.onclick = click;
    return b;
  }
  function select(to, name, options, value, change3) {
    const s = add(to, "select");
    s.setAttribute("aria-label", localise(name));
    options.forEach((label2) => add(s, "option", label2));
    s.selectedIndex = value;
    s.onchange = () => change3?.(s.selectedIndex);
    return s;
  }
  function plan(step3) {
    prefs.table = art.timetableFrom(art.stepped(prefs.table, step3));
    save();
    panel2();
  }
  function wear(everyone) {
    prefs.everyone = art.everyoneFrom(everyone);
    const active2 = art.wearsAt(prefs.table, Date.now()).span;
    if (active2) plan({ is: "dressed", byHand: { id: active2.entry.id, day: active2.day, everyone: prefs.everyone } });
    else {
      save();
      panel2(true);
    }
  }
  function tile(to, title, look, click, active2) {
    const b = button(to, "", click, active2);
    b.className = "tile";
    const c = add(b, "canvas");
    draw2(c, art.frame("idle", 0, 0, void 0, void 0, 0, void 0, false, { outfit: look }), 54, 36, -9, -12);
    add(b, "span", title);
  }
  function panel2(keep = false) {
    const {
      CREWS: CREWS3,
      NOBODY: NOBODY3,
      WARDROBE: WARDROBE3,
      everyoneFrom: everyoneFrom3,
      favouritesFrom: favouritesFrom3,
      isSameEveryone: isSameEveryone3,
      ARRIVE: ARRIVE3,
      COMPUTER: COMPUTER3,
      CHEER: CHEER3,
      SILLY: SILLY3,
      IDLE: IDLE3,
      MESSAGE: MESSAGE3,
      LETTER: LETTER3,
      SPENT: SPENT3,
      isTicked: isTicked3,
      toggle
    } = art;
    const scroll2 = parent.scrollTop;
    const nav = document.querySelector("nav");
    nav.replaceChildren();
    for (const t of tabs) button(nav, t, () => {
      tab = t;
      panel2();
    }, t === tab);
    parent.replaceChildren();
    const all3 = current();
    if (tab === "Wardrobe") {
      const top = row();
      select(top, "Dress", [art === clawd ? "Clawd" : "Codex", ...Array.from({ length: 5 }, (_, i) => "Agent " + (i + 1))], who, (i) => {
        who = i;
        panel2();
      });
      if (native) select(top, "Character", characters, prefs.character === "clawd" ? 0 : prefs.character === "cloud" ? 1 : 2, changeCharacter);
      const look = who === 0 ? all3.him : all3.minis[who - 1];
      for (const s of ["hat", "clothes", "accessory"]) button(top, { hat: "Hats", clothes: "Clothes", accessory: "Extras" }[s], () => {
        slot = s;
        panel2();
      }, s === slot);
      const saved = prefs.stars.some((star) => isSameEveryone3(star, all3));
      button(top, saved ? "\u2605 Saved" : "\u2606 Save crew", () => {
        prefs.stars = saved ? prefs.stars.filter((star) => !isSameEveryone3(star, all3)) : favouritesFrom3([all3, ...prefs.stars]);
        save();
        panel2(true);
      }, saved).disabled = isSameEveryone3(all3, NOBODY3);
      const grid2 = add(parent, "div", "", "grid");
      for (const id of ["", ...Object.keys(WARDROBE3[slot])]) {
        const next2 = { ...look, [slot]: id || void 0 };
        tile(grid2, id ? WARDROBE3[slot][id].name : "None", next2, () => {
          const team = everyoneFrom3(all3);
          if (who) Object.assign(team.minis, { [who - 1]: next2 });
          else team.him = next2;
          wear(team);
        }, (look[slot] ?? "") === id);
      }
    } else if (tab === "Crews" || tab === "Favorites") {
      const fav = tab === "Favorites";
      add(parent, "p", fav ? "Save a crew in Wardrobe to keep its six outfits here." : art === clawd ? "\u4E3A Clawd \u9009\u4E00\u5957\u88C5\u626E\uFF0C\u518D\u7ED9\u5C0F\u52A9\u624B\u642D\u914D\u4E94\u5957\u53EF\u91CD\u590D\u4F7F\u7528\u7684\u9020\u578B\u3002" : "Choose a look for Codex and all five agents.");
      const grid2 = add(parent, "div", "", "grid");
      const teams2 = fav ? prefs.stars.map((s, i) => ({ ...s, name: "Crew " + (i + 1) })) : [{ ...NOBODY3, name: "Original" }, ...Object.values(CREWS3)];
      for (const team of teams2) tile(grid2, team.name, team.him, () => wear(team), isSameEveryone3(team, all3));
      if (fav && prefs.stars.some((s) => isSameEveryone3(s, all3))) button(parent, "Remove selected crew", () => {
        prefs.stars = prefs.stars.filter((s) => !isSameEveryone3(s, all3));
        save();
        panel2();
      });
    } else if (tab === "Schedule") {
      add(parent, "p", "Schedule the current outfits in local time. The first matching schedule wins.");
      const top = row(), days = select(top, "Days", ["Every day", "Weekdays", "Weekends"], 0);
      const hours = Array.from({ length: 49 }, (_, i) => clockOf2(i));
      const start = select(top, "From", hours.slice(0, -1), 18);
      add(top, "span", "to");
      const end = select(top, "To", hours.slice(1), 33);
      button(top, "Add schedule", () => plan({ is: "put", isNow: true, entry: { id: crypto.randomUUID(), from: start.selectedIndex, to: end.selectedIndex + 1, days: Object.values(DAYS2)[days.selectedIndex], everyone: all3, isOn: true } })).disabled = prefs.table.entries.length >= MOST_ENTRIES;
      for (const entry of prefs.table.entries) {
        const line3 = row();
        const c = add(line3, "canvas");
        draw2(c, art.frame("idle", 0, 0, void 0, void 0, 0, void 0, false, { outfit: entry.everyone.him }), 54, 36, -9, -12);
        c.className = "thumb";
        add(line3, "span", whenText(entry));
        button(line3, entry.isOn ? "On" : "Off", () => plan({ is: "switched", id: entry.id, isOn: !entry.isOn }), entry.isOn);
        button(line3, "\u2191", () => plan({ is: "first", id: entry.id })).title = localise("Move to top");
        button(line3, "Remove", () => plan({ is: "gone", id: entry.id }));
      }
    } else {
      const top = row();
      const modes = ["system", "always", "still"];
      select(top, "Animation", ["System motion", "Always animate", "Hold still"], modes.indexOf(prefs.motion), (i) => {
        prefs.motion = modes[i];
        save();
      });
      const limits = ["Hide agents", "1 agent", "2 agents", "3 agents", "4 agents", "5 agents"];
      if (native && art === clawd) limits.push("Fit available space");
      select(top, "Agent limit", limits, limits.length > 6 && prefs.autoFit ? 6 : prefs.limit, (i) => {
        prefs.autoFit = i === 6;
        prefs.limit = Math.min(i, 5);
        save();
      });
      button(top, "Reset motion", () => {
        prefs.choices = {};
        prefs.limit = 5;
        prefs.autoFit = true;
        prefs.motion = "system";
        save();
        panel2();
      });
      if (native) {
        const label2 = add(parent, "label"), toggleParallel = add(label2, "input");
        toggleParallel.id = "parallel";
        toggleParallel.type = "checkbox";
        toggleParallel.checked = prefs.parallel;
        toggleParallel.onchange = () => window.setParallel(toggleParallel.checked);
        add(label2, "span", "\u6BCF\u4E2A\u5E76\u884C\u5BF9\u8BDD\u4E00\u53EA\u4E3B Clawd");
        add(parent, "p", "\u672A\u8BFB\u65F6\u4FDD\u7559\u5E26\u7EA2\u70B9\u7684\u4E3B\u89D2\u3002\u5168\u90E8\u8BFB\u5B8C\u540E\u7559\u4E00\u53EA\u5F85\u673A\u3002\u9501\u5B9A\u5F53\u524D\u4F1A\u8BDD\u65F6\u53EA\u663E\u793A\u8BE5\u5BF9\u8BDD\u3002");
        const haloLabel = add(parent, "label"), toggleHalo = add(haloLabel, "input");
        toggleHalo.id = "halo";
        toggleHalo.type = "checkbox";
        toggleHalo.checked = prefs.halo;
        toggleHalo.onchange = () => {
          prefs.halo = toggleHalo.checked;
          save();
          render();
        };
        add(haloLabel, "span", "\u4E3A Persistent \u4E3B\u89D2\u548C\u5C0F\u52A9\u624B\u663E\u793A\u83AB\u6BD4\u4E4C\u65AF\u5149\u73AF");
        if (art === clawd) {
          const label3 = add(parent, "label"), box5 = add(label3, "input");
          box5.id = "visitors";
          box5.type = "checkbox";
          box5.checked = prefs.visitors;
          box5.onchange = () => {
            prefs.visitors = box5.checked;
            save();
            if (latest) sync(latest);
          };
          add(label3, "span", "\u663E\u793A\u5916\u63F4\u5C0F\u684C\u548C\u4EFB\u52A1\u4EA4\u63A5\u52A8\u4F5C");
        }
      }
      for (const kind of [
        ARRIVE3,
        COMPUTER3,
        CHEER3,
        SILLY3,
        IDLE3,
        MESSAGE3,
        LETTER3,
        SPENT3,
        ...art === clawd ? [gestureChoices] : []
      ]) {
        const fold2 = add(parent, "details");
        add(fold2, "summary", kind.title);
        const list3 = add(fold2, "div", "", "choices");
        for (const turn of kind.turns) {
          const label2 = add(list3, "label"), check2 = add(label2, "input");
          check2.type = "checkbox";
          check2.checked = isTicked3(kind, turn, prefs.choices);
          add(label2, "span", turn.name);
          check2.onchange = () => {
            prefs.choices = toggle(kind, turn, prefs.choices);
            check2.checked = isTicked3(kind, turn, prefs.choices);
            save();
          };
        }
      }
    }
    parent.scrollTop = keep ? scroll2 : 0;
  }
  if (!native) panel2();
})();
