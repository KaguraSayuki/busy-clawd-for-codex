// src/windows.ts
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
function windowsExe(dir) {
  return join(dir, "node_modules", "electron", "dist", "electron.exe");
}
function windowsHost(dir, html, demo, acknowledge, closed) {
  if (!existsSync(windowsExe(dir))) throw Error("Run npm run setup:windows first.");
  const child = spawn(windowsExe(dir), [dir, html, ...demo ? ["--demo"] : []], {
    stdio: ["ignore", "inherit", "inherit", "ipc"],
    windowsHide: true
  });
  let latest, ready = false;
  const send = (state) => {
    latest = state;
    if (ready && child.connected) child.send(state);
  };
  const timeout = setTimeout(() => {
    console.error("Windows overlay startup timed out");
    child.kill();
  }, 3e4);
  child.on("message", (message) => {
    if (!message || typeof message !== "object") return;
    if (message.ready) {
      clearTimeout(timeout);
      ready = true;
      if (latest) send(latest);
    }
    acknowledge(message);
  });
  child.on("error", (error) => {
    console.error(error.message);
    child.kill();
  });
  child.once("close", (code) => {
    clearTimeout(timeout);
    closed(code ?? 1);
  });
  return send;
}

// src/plugin.ts
import { spawn as spawn2 } from "node:child_process";
import { existsSync as existsSync2, mkdirSync, mkdtempSync, readFileSync as readFileSync2, renameSync, rmdirSync, statSync, unlinkSync as unlinkSync2, writeFileSync as writeFileSync3 } from "node:fs";
import { createServer as createServer2 } from "node:net";
import { homedir as homedir2 } from "node:os";
import { dirname, join as join6, resolve as resolve2 } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

// src/events.ts
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join as join2, resolve, toNamespacedPath } from "node:path";

// src/command-results.ts
import { createHash } from "node:crypto";
function outcome(item) {
  const status2 = typeof item.status === "string" ? item.status.toLowerCase() : "";
  if (/cancel|abort|stop|interrupt|declin|denied|reject/.test(status2)) return "stopped";
  if (/fail|error/.test(status2) || typeof item.exit_code === "number" && item.exit_code !== 0) return "failed";
  if (item.exit_code === 0 || status2 === "completed" || status2 === "succeeded") return "completed";
  return "stopped";
}
function fingerprint({ cwd, command }) {
  if (!(typeof command === "string" && command.length || Array.isArray(command) && command.length && command.every((x) => typeof x === "string"))) return;
  return createHash("sha256").update(JSON.stringify([cwd, command])).digest("hex");
}
var CommandResults = class {
  misses = /* @__PURE__ */ new Set();
  lastFailure = -Infinity;
  batch;
  finish(item, result, at, mini, last) {
    const key2 = result === "failed" || result === "completed" && this.misses.size ? fingerprint(item) : void 0;
    let kind;
    if (result === "failed") {
      kind = at - this.lastFailure <= 3e4 || key2 && this.misses.has(key2) ? "shield" : "oops";
      this.lastFailure = at;
      if (key2) {
        if (this.misses.size === 16) this.misses.delete(this.misses.values().next().value);
        this.misses.add(key2);
      }
    } else if (result === "completed") {
      this.lastFailure = -Infinity;
      if (key2 && this.misses.delete(key2)) kind = "fixed";
    }
    if (!mini) return kind;
    if (result === "failed" || !this.batch) this.batch = kind;
    if (!last) return;
    const batch = this.batch;
    this.resetBatch();
    return batch;
  }
  resetBatch() {
    this.batch = void 0;
  }
};

// src/mcp.ts
var object = (v) => v && typeof v === "object" ? v : {};
var MAX_CALLS = 128;
var PORTS = 4;
var RESULT_MS = 3200;
function outcome2(item) {
  const status2 = typeof item.status === "string" ? item.status.toLowerCase() : "";
  if (/cancel|abort|stop|interrupt|declin|denied|reject|timeout|timed_out/.test(status2)) return "unknown";
  const result = object(item.result), inner = object(result.Ok ?? result.ok);
  if (status2 === "failed" || status2 === "error" || item.error != null || result.Err != null || result.err != null || [item, result, inner].some((o) => o.isError === true || o.is_error === true)) return "failed";
  if (status2 === "completed" || status2 === "succeeded" || result.Ok != null || result.ok != null) return "completed";
  return "unknown";
}
function elapsed(item) {
  const d = object(item.duration);
  const { secs, nanos } = d;
  if (typeof secs === "number" && Number.isSafeInteger(secs) && secs >= 0 && typeof nanos === "number" && Number.isInteger(nanos) && nanos >= 0 && nanos < 1e9)
    return secs * 1e3 + nanos / 1e6;
  const ms = item.duration_ms ?? item.durationMs;
  return typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? ms : 0;
}
var McpCalls = class {
  live = /* @__PURE__ */ new Map();
  closed = /* @__PURE__ */ new Set();
  assigned = /* @__PURE__ */ new Map();
  history = [];
  result;
  peak = 0;
  pulse;
  until = 0;
  get pending() {
    return this.live.size > 0;
  }
  // Some end records carry just a call ID. Remember only the resolved
  // action, so a cursor/read/etc. echo cannot become an unrelated cable.
  action(id, act, focus) {
    if (!focus) return this.assigned.get(id);
    const action = { act, focus };
    if (id) {
      this.output(id);
      if (this.assigned.size >= MAX_CALLS) this.assigned.delete(this.assigned.keys().next().value);
      this.assigned.set(id, action);
    }
    return action;
  }
  begin(id, at, next) {
    if (!id || this.live.has(id) || this.closed.has(id) || this.live.size >= MAX_CALLS) return false;
    if (!this.pending) {
      this.result = void 0;
      this.peak = 0;
    }
    this.live.set(id, at);
    this.peak = Math.max(this.peak, Math.min(this.live.size, PORTS));
    this.pulse = { id: next(), state: "running", count: Math.min(this.live.size, PORTS) };
    return true;
  }
  // An untyped function output can end a wait, but cannot certify success.
  output(id) {
    if (!this.live.delete(id)) return;
    if (this.result !== "failed") this.result = "unknown";
    if (!this.pending) this.pulse = void 0;
    else if (this.pulse) this.pulse = { ...this.pulse, count: Math.min(this.live.size, PORTS) };
  }
  end(id, item, at, next) {
    if (id && this.closed.has(id)) return false;
    if (id) {
      if (this.closed.size === MAX_CALLS) this.closed.delete(this.closed.values().next().value);
      this.closed.add(id);
    }
    const start = this.live.get(id) ?? at - elapsed(item);
    const result = outcome2(item);
    const tracked = this.live.delete(id);
    let count = tracked ? this.peak : 1;
    let combined = tracked ? this.result : void 0;
    const span = { start, end: at, result };
    if (start < at - 1) {
      const overlap = this.history.filter((s) => s.end > start + 1 && s.start < at - 1);
      overlap.push(span);
      for (const point of overlap) {
        const t = Math.max(start, point.start);
        const n = overlap.filter((s) => s.start <= t && s.end > t + 1).length;
        count = Math.max(count, Math.min(PORTS, n));
        if (point.result === "failed") combined = "failed";
        else if (point.result === "unknown" && combined !== "failed") combined = "unknown";
      }
      this.history = [...this.history.slice(-31), span];
    }
    if (result === "failed" || combined === "failed") combined = "failed";
    else if (result === "unknown" || combined === "unknown") combined = "unknown";
    else combined = "completed";
    if (this.pending) {
      this.peak = Math.max(this.peak, count);
      if (this.result !== "failed" && (combined !== "completed" || !this.result)) this.result = combined;
      this.pulse = { id: next(), state: "running", count: Math.min(this.live.size, PORTS) };
    } else {
      this.until = at + RESULT_MS;
      this.pulse = combined === "unknown" ? void 0 : { id: next(), state: combined, count };
    }
    return true;
  }
  expire(now, limit, cold) {
    for (const [id, at] of this.live) if (now - at >= limit) this.output(id);
    if (!this.pending && (cold || now >= this.until)) this.pulse = void 0;
  }
  get signal() {
    return this.pulse;
  }
};

// src/events.ts
var POLL = 350;
var STALE = 10 * 6e4;
var MAX_SLEEP = 12 * 60 * 6e4;
var SLEEP_TAIL = 64 * 1024;
var TAIL = 512 * 1024;
var MAX_ACTIVE = 48;
var SPAWN_GRACE = 3e4;
var HELPER_FRESH = 12e4;
var RESULT_MS2 = 2500;
var FINISH_MS = 4400;
var SHELL_RESULT_MS = 5500;
var fields = (value) => value && typeof value === "object" ? value : {};
var str = (value) => typeof value === "string" ? value : "";
var parse = (line) => {
  try {
    return fields(JSON.parse(line));
  } catch {
    return {};
  }
};
function planMode(p) {
  const mode2 = p.collaboration_mode ?? p.collaborationMode;
  const kind = str(p.collaboration_mode_kind ?? p.collaborationModeKind ?? fields(mode2).mode ?? fields(mode2).kind ?? mode2).toLowerCase();
  return kind ? kind === "plan" : void 0;
}
function tool(name, namespace) {
  if (/cua_repl/.test(str(namespace)) || /web[_.]+(search|run|fetch)|browser|image_query|literature_search|cua_repl/.test(name)) return "web";
  if (name === "send_message_to_user_async") return "reply";
  if (/agent|send_message|send_input/.test(name)) return "team";
  if (/apply_patch|edit_file|write_file|create_file|FileChange/.test(name)) return "code";
  if (/read|search|list_|get_|find_|view_|grep|glob|ImageView/.test(name)) return "read";
  return "command";
}
function focusFor(name, namespace) {
  if (/cua_repl/.test(str(namespace)) || /cua_repl|browser/.test(name)) return "cursor";
  if (/web[_.]+(search|run|fetch)|image_query|literature_search/.test(name)) return "globe";
  if (/apply_patch|edit_file|write_file|create_file|FileChange/.test(name)) return "tailor";
  if (/view_image|ImageView/.test(name)) return "photo";
  if (/list_(files|dir)|glob/.test(name)) return "drawer";
  if (/search|grep|find_files/.test(name)) return "lens";
  if (/read_file/.test(name)) return "book";
  if (name === "send_message_to_user_async") return "note";
}
var phaseOf = (phase) => phase === "commentary" ? "note" : phase === "final_answer" ? "bind" : void 0;
var waitingTool = (name) => /^(?:.*__)?wait_agent(s)?$/.test(name);
function subagentNotice(p) {
  const kinds = fields(p.internal_chat_message_metadata_passthrough).content_item_kinds;
  return Array.isArray(kinds) && kinds.includes("multi_agent.subagent_notification");
}
function yieldedJobs(output) {
  const jobs = [];
  const parts = Array.isArray(output) ? output.slice(-16) : [output];
  for (const part of parts) {
    const text = typeof part === "string" ? part : fields(part).type === "input_text" ? str(fields(part).text) : "";
    if (!text || text.length > 16384 || !text.trimStart().startsWith("{")) continue;
    const result = parse(text);
    const id = result.session_id ?? result.session;
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) continue;
    if (Object.keys(result).length === 1 || result.session_id && typeof result.wall_time_seconds === "number" && typeof result.output === "string") {
      jobs.push(String(id));
    }
  }
  return jobs;
}
function statusName(value) {
  const tag = fields(value).status ?? value;
  return (str(tag) || Object.keys(fields(tag))[0] || "").toLowerCase().replace(/[_-]/g, "");
}
function agentState(status2) {
  if (/^(started|spawned|running|pendinginit|resumed|inprogress)$/.test(status2)) return "active";
  if (/^(completed|finished|succeeded)$/.test(status2)) return "finished";
  if (/^(failed|errored|error)$/.test(status2)) return "failed";
  if (/^(shutdown|aborted|abort|closed|stopped|cancelled|canceled|interrupted)$/.test(status2)) return "stopped";
}
function reportAgent(agents, id, value, at, resume = false) {
  const status2 = statusName(value);
  const state = agentState(status2);
  if (!id || !state) return;
  const old = agents.get(id);
  if (old && old.at > at) return;
  if (old && old.state !== "active" && (old.state === state || state === "stopped")) return;
  if (!old && agents.size >= 64) agents.delete(agents.keys().next().value ?? "");
  const start = state === "active" && (old?.state !== "active" || resume || status2 === "resumed");
  const restarted = start ? !!old || resume || status2 === "resumed" : old?.restarted;
  agents.set(id, { state, at, started: start ? at : old?.started, restarted });
}
function clockSleep(p, at, now) {
  if (p.type !== "function_call" || p.namespace !== "clock" || p.name !== "sleep") return;
  const id = str(p.call_id);
  const duration = parse(str(p.arguments)).duration_ms;
  if (id && typeof duration === "number" && Number.isInteger(duration) && duration >= 5e3 && duration <= MAX_SLEEP && at + duration > now) {
    return { id, from: at, until: at + duration };
  }
}
function react(t, kind, mini, at, now, nextEvent) {
  if (now - at >= SHELL_RESULT_MS) return;
  t.reactions = [...t.reactions?.slice(-2) ?? [], { id: nextEvent(), kind, mini, at }];
}
function compact(t, done, at, now, nextEvent) {
  if (t.compactAt && (at < t.compactAt || t.compacted && at - t.compactAt < 1500)) return;
  t.compactAt = at;
  t.compacted = done;
  delete t.mcp;
  delete t.focus;
  if (done) delete t.stack;
  t.latest = Math.max(t.latest, at);
  t.activity = at;
  t.active = true;
  t.act = "compact";
  t.until = at + (done ? 3e3 : STALE);
  delete t.sleep;
  if (done) react(t, "summary", false, at, now, nextEvent);
}
function bindTurn(t, turn) {
  if (t.turnID && t.turnID !== turn) t.retiredTurns = [t.turnID, ...t.retiredTurns?.slice(0, 15) ?? []];
  t.turnID = turn;
  delete t.turnHint;
}
function consume(t, record, now, nextEvent, nextRound) {
  const p = fields(record.payload);
  const kind = str(p.type);
  const message = record.type === "event_msg";
  const item = message && (kind === "item_started" || kind === "item_completed") ? fields(p.item) : void 0;
  const turn = str(p.turn_id) || str(item?.turn_id);
  if (turn && t.retiredTurns?.includes(turn)) return;
  if (item?.turn_id && item.turn_id !== turn) return;
  const user = message && (kind === "user_message" || item?.type === "UserMessage");
  const implicit = user && (!t.active && !!t.activity || !!t.turnHint && !!turn && turn !== t.turnID);
  const starts = implicit || message && (kind === "task_started" || kind === "turn_started");
  const completes = message && (kind === "task_complete" || kind === "turn_complete");
  if (!starts && turn && t.turnID && turn !== t.turnID) {
    if (!completes || !t.active || t.turnHint !== "submitted" || t.plan || t.delivery) return;
  }
  const stamp = Date.parse(str(record.timestamp));
  const time = Number.isFinite(stamp) ? Math.min(stamp, now) : t.mtime;
  const sleep = record.type === "response_item" && Number.isFinite(stamp) && stamp <= now ? clockSleep(p, time, now) : void 0;
  const woke = t.sleep && record.type === "response_item" && kind === "function_call_output" && p.call_id === t.sleep.id;
  if (t.sleep && (woke || record.type === "response_item" && ["function_call", "custom_tool_call", "message", "reasoning"].includes(kind) || record.type === "event_msg" && [
    "task_started",
    "turn_started",
    "user_message",
    "task_complete",
    "turn_complete",
    "turn_aborted",
    "task_aborted",
    "turn_failed",
    "task_failed",
    "error",
    "agent_message",
    "agent_reasoning"
  ].includes(kind))) delete t.sleep;
  if (starts && now - time > STALE) {
    bindTurn(t, turn);
    delete t.persistent;
    t.plan = implicit ? void 0 : planMode(p);
    return;
  }
  if (record.type === "turn_context") {
    if (!t.turnID && turn) {
      t.turnID = turn;
      t.turnHint = "context";
    }
    if (typeof p.effort === "string") t.persistent = p.effort === "persistent";
    if (!t.turn || t.active) t.plan = planMode(p) ?? t.plan;
    return;
  }
  if (now - time > STALE && !sleep) return;
  if (woke) {
    t.activity = time;
    if (now - time < 2e3) t.wake = nextEvent();
  }
  if (!starts && message && turn) bindTurn(t, turn);
  if (user && !turn && t.turnHint) t.turnHint = "submitted";
  t.latest = Math.max(t.latest, time);
  const clearCalls = () => {
    t.openCalls.clear();
    delete t.mcp;
    delete t.waits;
    delete t.retrying;
    delete t.recovered;
    delete t.wake;
    delete t.question;
    delete t.foreground;
    delete t.jobs;
    delete t.closedJobs;
    delete t.results;
    delete t.reactions;
    delete t.compactAt;
    delete t.shell;
    delete t.shellUntil;
  };
  const show = (act, duration = 0) => {
    delete t.sleep;
    t.activity = time;
    if (act !== "done" || t.focus !== "bind") delete t.focus;
    t.act = act;
    t.until = duration ? time + duration : 0;
    t.active = !["idle", "pause", "done", "lost", "spent"].includes(act);
    if (!t.active) {
      clearCalls();
      delete t.plan;
      if (act !== "done" || !t.parent && t.delivery?.shown) delete t.delivery;
    }
    if (t.active) {
      delete t.cut;
      delete t.spent;
    }
  };
  if (sleep) {
    show("think");
    t.sleep = sleep;
    delete t.mcp;
    return;
  }
  const work = (act, finished = false, focus) => {
    if (act !== "team") t.task = act;
    show(act, finished ? 1800 : 0);
    if (focus) t.focus = focus;
    if (t.retrying) {
      delete t.retrying;
      if (now - time < 2e3) t.recovered = nextEvent();
    }
  };
  const useTool = (name, namespace, done = false) => work(tool(name, namespace), done, focusFor(name, namespace));
  const mcp = (id, name, server, done = false, item2 = {}) => {
    if (done && id) t.openCalls.delete(id);
    if (done && (!t.active && t.act !== "idle" || t.act === "compact" && !t.compacted)) return;
    const calls = t.mcp ??= new McpCalls();
    const act = tool(name, server);
    const assigned = calls.action(id, act, focusFor(name, server));
    if (assigned) return work(assigned.act, done, assigned.focus);
    if (done ? calls.end(id, item2, time, nextEvent) : !id || calls.begin(id, time, nextEvent)) work(act, done);
  };
  const wait = (id, done) => {
    if (!id) return;
    if (done) t.waits?.delete(id);
    else if ((t.waits?.size ?? 0) < 64) (t.waits ??= /* @__PURE__ */ new Set()).add(id);
  };
  const reasoning = () => {
    if (t.until > time && (t.act === "compact" || t.act === t.task)) return;
    show(t.task ? "think" : "ponder");
  };
  const finishCommand = (item2) => {
    const pid = typeof item2.process_id === "number" ? String(item2.process_id) : str(item2.process_id);
    const call = str(item2.id) || str(item2.call_id);
    const handle = /^\d{1,16}$/.test(pid) ? pid : call ? "call:" + call : "";
    if (!t.active && t.act !== "idle") return true;
    if (handle) {
      t.closedJobs ??= /* @__PURE__ */ new Map();
      if ((t.closedJobs.get(handle) ?? 0) > time) return true;
      if (t.closedJobs.size >= 64) t.closedJobs.delete(t.closedJobs.keys().next().value);
      t.closedJobs.set(handle, time + SHELL_RESULT_MS);
    }
    const mini = !!t.jobs?.delete(pid);
    const result = outcome(item2);
    t.results ??= new CommandResults();
    const kind2 = t.results.finish(item2, result, time, mini, !t.jobs?.size);
    if (!mini) {
      delete t.foreground;
      if (kind2) react(t, kind2, false, time, now, nextEvent);
      return false;
    }
    t.activity = time;
    if (result === "failed" || !t.shell || t.shell === "completed") t.shell = result;
    if (!t.jobs?.size) {
      delete t.jobs;
      t.shellUntil = time + SHELL_RESULT_MS;
      if (kind2 && (kind2 !== "fixed" || t.shell === "completed")) react(t, kind2, true, time, now, nextEvent);
    }
    return true;
  };
  const agent = (id, status2, resume = false) => reportAgent(t.agents, id, status2, time, resume);
  const send = (way, target) => {
    if (now - time < 2500) t.mail = [...t.mail.slice(-3), { id: nextEvent(), way, ...target && { target } }];
  };
  if (record.type === "compacted" || kind === "compaction" || kind === "context_compacted") {
    compact(t, true, time, now, nextEvent);
    return;
  }
  if (record.type === "response_item") {
    switch (kind) {
      case "message":
        if (p.role === "assistant") work("reply", false, phaseOf(p.phase));
        else if (p.role === "user") {
          if (subagentNotice(p)) {
            if (t.active) {
              send("in");
              if (t.act === "ponder") show("think");
            }
            break;
          }
          if (t.question && Array.isArray(p.content) && p.content.some((part) => str(fields(part).text).startsWith("<send_user_message_question_reply>"))) delete t.question;
          if (!t.active) show("ponder");
        }
        break;
      case "reasoning":
        reasoning();
        break;
      case "agent_message":
        send("in");
        break;
      case "web_search_call":
        work("web", true, "globe");
        break;
      case "function_call":
      case "custom_tool_call": {
        const id = str(p.call_id);
        const name = str(p.name);
        if (id && t.openCalls.size < 128) t.openCalls.set(id, ["exec", "wait", "exec_command", "write_stdin"].includes(name));
        if (str(p.namespace).startsWith("mcp__") || name.startsWith("mcp__")) {
          mcp(id, name, p.namespace);
          break;
        }
        if (name === "request_user_input_async") t.question = "async";
        else if (name === "request_user_input" && id) t.question = id;
        const nested = name === "exec" ? /\btools\.([\w]+)/.exec(str(p.input))?.[1] : void 0;
        if (waitingTool(nested ?? name)) wait(id, false);
        useTool(nested ?? name, p.namespace);
        break;
      }
      case "function_call_output":
      case "custom_tool_call_output": {
        const id = str(p.call_id);
        wait(id, true);
        t.mcp?.output(id);
        if (t.question && t.question !== "async" && t.question === id) delete t.question;
        const exec = t.openCalls.get(id);
        if (t.openCalls.delete(id) && t.active) t.activity = time;
        if (exec && t.active) {
          const jobs = yieldedJobs(p.output).filter((job) => (t.closedJobs?.get(job) ?? 0) <= time);
          if (jobs.length) {
            if (!t.jobs) {
              t.jobs = /* @__PURE__ */ new Map();
              t.results?.resetBatch();
              delete t.shell;
              delete t.shellUntil;
            }
            for (const job of jobs) if (t.jobs.size < 64 || t.jobs.has(job)) t.jobs.set(job, time);
            delete t.foreground;
            if (t.act === "command" && !t.openCalls.size) show("think");
          }
        }
        if (t.active && t.act !== "compact") t.until = time + 1800;
        break;
      }
    }
    return;
  }
  if (record.type !== "event_msg") return;
  if (implicit) t.prompted = time;
  switch (implicit ? "task_started" : kind) {
    case "task_started":
    case "turn_started":
      if (t.turn && turn && turn === t.turnID) {
        if (t.active && !implicit) {
          bindTurn(t, turn);
          t.plan = planMode(p) ?? t.plan;
        }
        break;
      }
      if (implicit || t.turn || t.turnID && turn !== t.turnID) {
        t.round = nextRound();
        delete t.persistent;
        delete t.plan;
      }
      t.plan = implicit ? void 0 : planMode(p) ?? t.plan;
      delete t.delivery;
      t.turn = time;
      bindTurn(t, turn);
      t.task = null;
      delete t.stack;
      t.computer = (t.computer + 1) % 5;
      t.mail = [];
      clearCalls();
      for (const [id, agent2] of t.agents) {
        if (agent2.state === "active") t.agents.delete(id);
        else delete agent2.state;
      }
      delete t.compacted;
      show("ponder");
      break;
    case "user_message":
      delete t.question;
      t.prompted = time;
      show("ponder");
      break;
    case "agent_message":
      work("reply", false, phaseOf(p.phase));
      break;
    case "agent_reasoning":
      reasoning();
      break;
    case "task_complete":
    case "turn_complete": {
      if (t.spent || t.cut || t.act === "done") break;
      const state = p.status == null ? "finished" : agentState(statusName(p.status));
      if (state === "failed" || state === "stopped") {
        t.cut = state;
        show(state === "failed" ? "lost" : "pause", 15e3);
      } else if (state === "finished") show("done", FINISH_MS);
      else show("idle");
      break;
    }
    case "task_aborted":
    case "turn_aborted":
      t.cut = "stopped";
      show("pause", 15e3);
      break;
    case "stream_error":
      t.retrying = true;
      show("stuck", 15e3);
      break;
    case "task_failed":
    case "turn_failed":
    case "error": {
      const error = p.codex_error_info;
      if (/usage_limit|rate_limit|usageLimit|rateLimit/.test(str(error) || Object.keys(fields(error))[0] || "")) {
        t.spent = { how: "slump", from: time, isAtDesk: !!t.task };
        show("spent", STALE);
      } else {
        t.cut = "failed";
        show("lost", 15e3);
      }
      break;
    }
    case "token_count": {
      const info = fields(p.info);
      const used = fields(info.last_token_usage).total_tokens, window = info.model_context_window;
      if (typeof used === "number" && Number.isSafeInteger(used) && used >= 0 && typeof window === "number" && Number.isSafeInteger(window) && window > 0) {
        const ratio = used / window;
        t.stack = ratio >= 0.9 ? 3 : ratio >= 0.75 ? 2 : ratio >= 0.5 ? 1 : void 0;
      }
      const limits = fields(p.rate_limits);
      const until = Math.max(...[limits.primary, limits.secondary].map(fields).filter((w) => w.used_percent === 100 && typeof w.resets_at === "number").map((w) => Number(w.resets_at) * 1e3));
      if (until > now && Number.isFinite(until)) {
        t.spent = { how: "slump", from: time, until, isAtDesk: !!t.task };
        show("spent", until - time);
      }
      break;
    }
    case "exec_command_begin":
      t.foreground = true;
      work("command");
      break;
    case "exec_command_end":
      if (!finishCommand(p)) work("command", true);
      break;
    case "patch_apply_begin":
      work("code", false, "tailor");
      break;
    case "patch_apply_end":
      work("code", true, "tailor");
      break;
    case "web_search_begin":
      work("web", false, "globe");
      break;
    case "web_search_end":
      work("web", true, "globe");
      break;
    case "mcp_tool_call_begin":
    case "mcp_tool_call_end": {
      const invocation = fields(p.invocation);
      mcp(str(p.call_id) || str(p.id), str(invocation.tool ?? p.tool), invocation.server ?? p.server, kind === "mcp_tool_call_end", p);
      break;
    }
    case "collab_agent_spawn_end":
      agent(str(p.new_agent_id), p.status ?? "started");
      break;
    case "collab_resume_end":
      agent(str(p.receiver_thread_id), p.status ?? "resumed", true);
      break;
    case "collab_close_end":
      agent(str(p.receiver_thread_id), "closed");
      break;
    case "collab_waiting_begin":
      wait(str(p.call_id) || "collab", false);
      work("team");
      break;
    case "collab_waiting_end":
      wait(str(p.call_id) || "collab", true);
      for (const [id, status2] of Object.entries(fields(p.statuses))) agent(id, status2);
      break;
    case "item_started":
    case "item_completed": {
      const item2 = fields(p.item);
      const done = kind === "item_completed";
      if (str(item2.type).toLowerCase() === "plan") {
        if (done && t.plan !== false && !t.delivery && (t.active || !t.turn && t.act === "idle")) {
          t.plan = true;
          t.delivery = { id: nextEvent(), at: time };
          work("reply", true);
        }
        break;
      }
      switch (item2.type) {
        case "UserMessage":
          delete t.question;
          t.prompted = time;
          show("ponder");
          break;
        case "Reasoning":
          if (t.active) reasoning();
          break;
        case "Extension":
          if (str(item2.kind).startsWith("web.")) work("web", done, "globe");
          break;
        case "CollabAgentToolCall": {
          const tool2 = str(item2.tool).replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
          if (waitingTool(tool2) || tool2 === "wait") wait(str(item2.call_id) || str(item2.id) || "collab", done);
          const states = fields(item2.agents_states ?? item2.agentsStates);
          const receivers = new Set(Object.keys(states));
          const ids = item2.receiver_thread_ids ?? item2.receiverThreadIds;
          if (Array.isArray(ids)) {
            for (const value of ids) if (str(value)) receivers.add(str(value));
          }
          const targets = item2.receiver_agents ?? item2.receiverAgents;
          if (Array.isArray(targets)) {
            for (const entry of targets) {
              const id = str(fields(entry).thread_id ?? fields(entry).threadId);
              if (id) receivers.add(id);
            }
          }
          const ok = done && (!item2.status || ["completed", "succeeded"].includes(statusName(item2.status)));
          for (const id of receivers) {
            const status2 = states[id];
            if (ok && tool2 === "close_agent") agent(id, "closed");
            else if (status2) agent(id, status2, ok && tool2 === "resume_agent");
            else if (ok && (tool2 === "spawn_agent" || tool2 === "resume_agent")) agent(id, "started", tool2 === "resume_agent");
            if (ok && (tool2 === "send_input" || tool2 === "send_message")) send("out", id);
          }
          if (t.active) work("team", done);
          break;
        }
        case "SubAgentActivity": {
          const id = str(item2.agent_thread_id ?? item2.agentThreadId);
          const status2 = statusName(item2.kind ?? item2.status);
          if (status2 === "interacted") send("out", id);
          else agent(id, status2);
          if (t.active || t.agents.get(id)?.state === "active") work("team", true);
          break;
        }
        case "CommandExecution": {
          const parts = Array.isArray(item2.parsed_cmd) ? item2.parsed_cmd : [];
          const read = parts.length > 0 && parts.every((c) => ["read", "search", "list_files"].includes(str(fields(c).type)));
          if (!done || item2.status === "in_progress" || item2.status === "inProgress") {
            t.foreground = true;
          } else if (finishCommand(item2)) break;
          const focus = parts.some((c) => fields(c).type === "search") ? "lens" : parts.some((c) => fields(c).type === "list_files") ? "drawer" : "book";
          work(read ? "read" : "command", done, read ? focus : void 0);
          break;
        }
        case "WebSearch":
          work("web", done, "globe");
          break;
        case "FileChange":
          work("code", done, "tailor");
          break;
        case "ImageView":
          work("read", done, "photo");
          break;
        case "McpToolCall":
          mcp(
            str(item2.id) || str(item2.call_id),
            str(item2.tool),
            item2.server,
            done && item2.status !== "in_progress" && item2.status !== "inProgress",
            item2
          );
          break;
        case "ContextCompaction":
          compact(t, done, time, now, nextEvent);
          break;
        case "AgentMessage":
          work("reply", false, phaseOf(item2.phase));
          break;
      }
      break;
    }
  }
}
function workingDirectory(path) {
  const absolute = resolve(path);
  return process.platform === "win32" ? toNamespacedPath(absolute).toLowerCase() : absolute;
}
function rolloutTime(stat) {
  return process.platform === "win32" && stat.mtimeMs >= stat.birthtimeMs ? Math.max(stat.mtimeMs, stat.ctimeMs) : stat.mtimeMs;
}
function discover(dir, since, depth = 0, out = []) {
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join2(dir, entry.name);
      if (entry.isDirectory() && depth < 3 && /^\d{2,4}$/.test(entry.name)) discover(path, since, depth + 1, out);
      if (!entry.isFile() || !entry.name.endsWith(".jsonl")) continue;
      const stat = lstatSync(path, { throwIfNoEntry: false });
      if (stat && rolloutTime(stat) >= since) out.push([path, rolloutTime(stat)]);
    }
  } catch {
  }
  return out;
}
function pending(t) {
  return t.active && (!!t.sleep || !!t.mcp?.pending || t.openCalls.size > 0 || !!t.foreground || !!t.jobs);
}
function fresh(t, now, limit) {
  if (t.sleep) return t.active && now < t.sleep.until;
  return t.active && now - t.activity <= (pending(t) ? limit : HELPER_FRESH);
}
function update(path, previous, now, nextEvent, nextRound, limit) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info?.isFile()) return;
  const old = now - rolloutTime(info) > STALE;
  const recover = !previous && old;
  if (old && previous && !(previous.inode === info.ino && pending(previous) && fresh(previous, now, limit))) return;
  if (previous && previous.size === info.size && previous.inode === info.ino && previous.mtime === info.mtimeMs) return previous;
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | constants.O_NONBLOCK);
  try {
    const { size, mtimeMs: mtime, ino: inode } = fstatSync(fd);
    const chunk = (offset2, limit2 = TAIL) => {
      const buf2 = Buffer.allocUnsafe(Math.min(limit2, size - offset2));
      return buf2.subarray(0, readSync(fd, buf2, 0, buf2.length, offset2));
    };
    const tail = recover ? chunk(Math.max(0, size - SLEEP_TAIL)) : void 0;
    if (tail && !tail.includes('"sleep"')) return;
    let t = previous;
    if (!t || t.inode !== inode || size <= t.size) {
      let first = chunk(0, 32 * 1024);
      if (!first.includes(10) && first.length < size) first = chunk(0);
      const end = first.indexOf(10);
      if (end < 0) return;
      const meta = parse(first.toString("utf8", 0, end));
      if (meta.type !== "session_meta") return;
      const m = fields(meta.payload);
      const source = fields(m.source).subagent;
      const spawn3 = fields(fields(source).thread_spawn);
      if (m.thread_source === "guardian_review" || source && !spawn3.parent_thread_id) return;
      const parent = str(spawn3.parent_thread_id) || str(m.parent_thread_id);
      const id = str(m.id) || str(m.session_id);
      if (!id) return;
      t = {
        id,
        parent,
        nested: Number(spawn3.depth) > 1,
        round: nextRound(),
        turn: 0,
        activity: 0,
        cwd: str(m.cwd),
        offset: end + 1,
        size,
        inode,
        mtime,
        latest: 0,
        active: false,
        act: "idle",
        task: null,
        computer: 0,
        until: 0,
        openCalls: /* @__PURE__ */ new Map(),
        agents: /* @__PURE__ */ new Map(),
        mail: []
      };
    }
    t.mtime = mtime;
    t.size = size;
    const start = size - (tail?.length ?? TAIL);
    const offset = Math.max(t.offset, start);
    const buf = tail ? tail.subarray(offset - start) : chunk(offset);
    let pos = offset > t.offset ? buf.indexOf(10) + 1 : 0;
    for (let end; (end = buf.indexOf(10, pos)) !== -1; pos = end + 1) {
      consume(t, parse(buf.toString("utf8", pos, end)), now, nextEvent, nextRound);
      t.offset = offset + end + 1;
    }
    if (recover && !t.sleep) return;
    return t;
  } finally {
    closeSync(fd);
  }
}
function crew(root, children, reports, now, limit) {
  const agents = new Map(reports);
  for (const [id, agent] of agents) {
    if (agent.state === "active" && now - agent.at > SPAWN_GRACE) agents.delete(id);
  }
  let lastWork = 0;
  for (const child of children) {
    const priorTurn = root.act === "done" ? child.activity <= root.activity : child.activity < root.turn;
    const terminal = child.act === "done" ? "finished" : child.cut;
    const recentResult = terminal && child.activity >= root.turn && now - child.activity < RESULT_MS2;
    if (!child.activity || priorTurn && !pending(child) && !recentResult) continue;
    const event = reports?.get(child.id);
    if (event?.started && event.started > child.activity && (terminal || event.restarted)) continue;
    const echo = terminal && (event?.state === "stopped" || event?.state === terminal);
    if (event && event.state !== "active" && event.at >= child.activity && !echo) {
      agents.set(child.id, { ...event, source: child });
      continue;
    }
    const active = fresh(child, now, limit);
    agents.set(child.id, { state: active ? "active" : terminal, at: child.activity, source: child, started: event?.started });
    if (active) lastWork = Math.max(lastWork, child.activity);
  }
  const live = root.active || (root.act === "idle" || root.act === "done") && !!lastWork;
  const rank = !live ? 0 : lastWork ? 3 : [...agents.values()].some((agent) => agent.state === "active") ? 2 : 1;
  return { root, agents, rank, latest: Math.max(root.latest, lastWork) };
}
function inferredRoot(id, cwd, active) {
  return {
    id,
    cwd,
    latest: 0,
    mtime: 0,
    turn: 0,
    activity: 0,
    mail: [],
    active,
    act: active ? "team" : "idle",
    until: 0,
    task: null,
    computer: 0
  };
}
function select(all, options, now, current, limit) {
  const children = /* @__PURE__ */ new Map();
  const roots = [];
  const parents = new Map(all.map((t) => [t.id, t.parent]));
  const known = new Set(parents.keys());
  const reports = /* @__PURE__ */ new Map();
  for (const t of all) {
    for (const [id, agent] of t.agents) {
      const owner2 = parents.get(id) ?? t.id;
      if (!owner2 || owner2 === id) continue;
      known.add(id);
      let group2 = reports.get(owner2);
      if (!group2) reports.set(owner2, group2 = /* @__PURE__ */ new Map());
      const old = group2.get(id);
      if (!old || agent.at > old.at || agent.at === old.at && old.state === "active") group2.set(id, agent);
    }
    if (options.session ? t.id === options.session : !t.parent) roots.push(t);
    if (!t.parent) continue;
    const group = children.get(t.parent) ?? [];
    group.push(t);
    children.set(t.parent, group);
  }
  for (const [id, group] of children) {
    if (known.has(id) || options.session && options.session !== id) continue;
    const live = group.find((c) => !c.nested && fresh(c, now, limit));
    const child = live ?? group.find((c) => !c.nested && (c.act === "done" || c.cut) && now - c.activity < RESULT_MS2);
    if (child) roots.push(inferredRoot(id, child.cwd, !!live));
  }
  const teamFor = (root) => crew(root, children.get(root.id) ?? [], reports.get(root.id), now, limit);
  const ranked = roots.filter((t) => !options.cwd || t.cwd && workingDirectory(t.cwd) === workingDirectory(options.cwd)).map(teamFor).sort((a, b) => Number(b.rank > 0) - Number(a.rank > 0) || // A new user request should outrank background updates from another crew.
  (a.rank > 0 ? (b.root.prompted ?? 0) - (a.root.prompted ?? 0) : 0) || b.rank - a.rank || // Keep a live crew together while two parents and their helpers alternate writes.
  (a.rank === 3 ? Number(b.root.id === current) - Number(a.root.id === current) : 0) || b.latest - a.latest || b.root.mtime - a.root.mtime);
  return { ranked, children, teamFor };
}
var idle = () => ({ act: "idle", task: null, computer: 0, helpers: [], born: 0 });
function watch(options, emit) {
  const dir = join2(options.home || process.env.CODEX_HOME || join2(homedir(), ".codex"), "sessions");
  const limit = Math.max(HELPER_FRESH, Math.min(60 * 6e4, options.pendingMs ?? HELPER_FRESH));
  let pinned = "";
  const tracks = /* @__PURE__ */ new Map();
  const ids = /* @__PURE__ */ new Map();
  const seats = /* @__PURE__ */ new Map();
  const unreadAt = /* @__PURE__ */ new Map();
  let nextSeat = 0;
  let born = 0, sequence = 0, lastScan = 0, previous = "", current = "";
  const nextEvent = () => ++sequence;
  let roundSequence = 0;
  const nextRound = () => ++roundSequence;
  const identity = (key2) => {
    let local = ids.get(key2);
    if (!local) {
      if (ids.size >= 512) ids.delete(ids.keys().next().value ?? "");
      ids.set(key2, local = { id: ++born });
    }
    return local;
  };
  const number = (key2) => identity(key2).id;
  const memberRound = (key2, agent) => {
    const local = identity(key2);
    const source = agent.source?.round;
    if (!local.round || source && local.source && local.source !== source || agent.state === "active" && local.ended || !source && agent.started && (local.started || local.ended) && agent.started !== local.started) {
      local.round = nextRound();
      local.source = void 0;
    }
    if (source) local.source = source;
    if (agent.started) local.started = agent.started;
    local.ended = agent.state !== "active";
    return local.round;
  };
  const poll = () => {
    const now = Date.now();
    const scan = now - lastScan >= 1750;
    const lookback = !lastScan && options.persistent ? MAX_SLEEP : STALE;
    let paths = [...tracks.keys()];
    if (scan) {
      lastScan = now;
      const sleeping = paths.filter((path) => {
        const t = tracks.get(path);
        return t.sleep && fresh(t, now, limit);
      });
      const recent = discover(dir, now - lookback).sort((a, b) => b[1] - a[1]).slice(0, MAX_ACTIVE);
      paths = [.../* @__PURE__ */ new Set([...sleeping, ...recent.map(([path]) => path)])].slice(0, MAX_ACTIVE);
      for (const [path, track] of tracks) {
        if (paths.includes(path)) continue;
        if (paths.length < MAX_ACTIVE && pending(track) && fresh(track, now, limit)) paths.push(path);
        else tracks.delete(path);
      }
    }
    const signal = options.compaction?.(now);
    const persistent = (id, root, turn = root?.turnID) => root?.persistent ?? options.persistent?.(id, turn || String(root?.turn ?? 0), now);
    for (const path of paths) {
      try {
        const t = update(path, tracks.get(path), now, nextEvent, nextRound, limit);
        if (!t) {
          tracks.delete(path);
          continue;
        }
        t.mcp?.expire(now, limit, !previous);
        if (t.delivery && !previous) t.delivery.at = 0;
        if (t.reactions) {
          if (!previous) delete t.reactions;
          else t.reactions = t.reactions.filter((event) => now - event.at < SHELL_RESULT_MS);
        }
        if (signal && t.turnID) {
          const mark = signal(t.id, t.turnID);
          if (mark && t.active && mark.at >= t.turn) compact(t, mark.phase === "post", mark.at, now, nextEvent);
        }
        if (t.closedJobs) {
          for (const [id, until] of t.closedJobs) if (now >= until) t.closedJobs.delete(id);
          if (!t.closedJobs.size) delete t.closedJobs;
        }
        if (t.jobs) {
          for (const [id, since] of t.jobs) if (now - since > limit) {
            t.jobs.delete(id);
            if (t.shell !== "failed") t.shell = "stopped";
          }
          if (!t.jobs.size) {
            delete t.jobs;
            delete t.shell;
          }
        }
        if (t.shellUntil && now >= t.shellUntil) {
          delete t.shell;
          delete t.shellUntil;
        }
        if (t.sleep && !persistent(t.id, t)) {
          if (now - t.latest > STALE) {
            tracks.delete(path);
            continue;
          }
          delete t.sleep;
        }
        tracks.set(path, t);
      } catch {
        tracks.delete(path);
      }
    }
    const all = [...tracks.values()].filter((t) => now - t.latest <= STALE || pending(t) && fresh(t, now, limit));
    pinned = options.pinCurrent?.() ? pinned || current : "";
    const { ranked, children, teamFor } = select(all, options, now, current, limit);
    const selected = pinned ? ranked.find((c) => c.root.id === pinned) : ranked[0];
    current = selected?.root.id ?? "";
    const snapshot = ({ root, rank }, links) => {
      let act = root.act;
      if (root.until && now >= root.until) act = root.active ? "think" : "idle";
      if (!previous && act === "done") {
        root.until = now;
        act = "idle";
      }
      if (!previous) root.mail = [];
      if (links.helpers.length && !root.plan && (act === "think" || act === "ponder" || act === "idle" || act === "done")) act = "team";
      const notes = root.mail.map(({ id, way, target }) => ({ id, way, ...target && { to: number(target) } }));
      const isPersistent = (rank || act !== "idle") && persistent(root.id, root);
      if (isPersistent && root.sleep && now < root.sleep.until) act = "sleep";
      const delivery = root.delivery;
      const delivered = delivery && now - delivery.at < RESULT_MS2 && (root.active || !delivery.shown);
      if (delivered) delivery.shown = true;
      return {
        act,
        task: act === "idle" || act === "sleep" ? null : root.task,
        computer: root.computer,
        born,
        ...root.round && { round: root.round },
        ...root.active && root.plan && { plan: true },
        ...delivered && { planDelivered: delivery.id },
        ...isPersistent && { persistent: true },
        ...act === "sleep" && root.sleep && { timer: { from: root.sleep.from, until: root.sleep.until } },
        ...isPersistent && root.wake && { wake: root.wake },
        ...root.recovered && { recovered: root.recovered },
        ...root.waits?.size && { waiting: true },
        ...root.active && root.mcp?.signal && { mcp: root.mcp.signal },
        ...root.focus && act === root.act && { focus: root.focus },
        ...root.stack && root.active && { stack: root.stack },
        ...links,
        mail: notes,
        isCompacted: root.compacted,
        ...root.reactions?.length && { reactions: root.reactions.map(({ id, kind, mini }) => ({ id, kind, mini })) },
        shell: root.jobs ? "running" : root.shell,
        spent: act === "spent" ? root.spent : void 0,
        ...root.question && { question: true }
      };
    };
    const activity = (team) => {
      const members = [];
      const seen = /* @__PURE__ */ new Set([team.root.id]);
      const collect = (group, of) => {
        const helpers = [], finished = [];
        const tiny = [];
        const cut = [];
        for (const [key3, agent] of group.agents) {
          if (seen.has(key3)) continue;
          const state = agent.state;
          if (!state || (state === "active" ? group.rank < 2 : now - agent.at >= RESULT_MS2)) continue;
          seen.add(key3);
          const id = number(key3), round = memberRound(key3, agent);
          if (state === "active") helpers.push(id);
          else if (state === "finished") finished.push(id);
          else cut.push({ id, how: state });
          const child = agent.source ?? (children.has(key3) ? inferredRoot(key3, group.root.cwd, state === "active") : void 0);
          const sub = child && teamFor(child);
          const links = sub ? collect(sub, id) : { helpers: [] };
          let own;
          if (state === "active") {
            for (const nested of links.helpers) tiny.push({ id: nested, of: id });
            own = sub ? snapshot(sub, links) : { ...idle(), act: "ponder", born };
          } else {
            const delivery = state === "finished" && child?.delivery;
            own = {
              ...links,
              task: null,
              computer: child?.computer ?? 0,
              born,
              act: state === "finished" ? "done" : state === "failed" ? "lost" : "pause",
              ...child?.persistent && { persistent: true },
              ...state === "finished" && child?.act === "done" && child.focus === "bind" && { focus: "bind" },
              ...delivery && delivery.at && { planDelivered: delivery.id }
            };
          }
          members.push({ ...own, id, round, ...of !== void 0 && { of }, state, at: agent.at });
        }
        return { helpers: helpers.sort((a, b) => a - b), ...finished.length && { finished }, cut, tiny };
      };
      const main = snapshot(team, collect(team));
      if (members.length) main.crew = members.sort((a, b) => a.id - b.id);
      return main;
    };
    const doing = selected ? activity(selected) : idle();
    if (options.parallel?.()) {
      const receipts = options.receipts?.(now);
      const desks = /* @__PURE__ */ new Map();
      const add = (id, state, unread, fromWork) => {
        const seat = seats.get(id)?.seat ?? ++nextSeat;
        seats.set(id, { seat, fromWork });
        desks.set(id, { ...state, seat, ...unread && { unread: true } });
      };
      for (const group of ranked) {
        const { root, rank } = group;
        const receipt = receipts?.get(root.id);
        const ending = !root.active && seats.get(root.id)?.fromWork && (root.until > now && now - root.activity < (root.act === "spent" ? 12e3 : FINISH_MS) || [...group.agents.values()].some((a) => a.state && a.state !== "active" && now - a.at < RESULT_MS2));
        if (rank || ending) {
          add(root.id, group === selected ? doing : activity(group), !rank && !!receipt?.unread, true);
        }
      }
      for (const [id, receipt] of receipts ?? []) {
        if (!receipt.unread || desks.has(id) || options.session && id !== options.session) continue;
        if (options.cwd && !ranked.some((c) => c.root.id === id)) continue;
        const root = ranked.find((c) => c.root.id === id)?.root;
        add(id, { ...idle(), ...persistent(id, root, receipt.published) && { persistent: true } }, true, false);
      }
      const readSeats = [];
      if (!pinned && receipts) for (const [id, published] of unreadAt) {
        const receipt = receipts.get(id), seat = seats.get(id)?.seat;
        const desk = desks.get(id);
        if (seat && receipt?.unread === false && receipt.published === published && (!desk || desk.act === "done" || desk.act === "idle")) readSeats.push(seat);
      }
      if (readSeats.length) doing.readSeats = readSeats;
      unreadAt.clear();
      if (!pinned && receipts) for (const [id, desk] of desks) {
        const receipt = receipts.get(id);
        if (desk.unread && receipt?.unread) unreadAt.set(id, receipt.published);
      }
      for (const id of seats.keys()) if (!desks.has(id)) seats.delete(id);
      if (!pinned) doing.desks = [...desks.values()].sort((a, b) => a.seat - b.seat);
      else if (desks.has(pinned)) doing.desks = [desks.get(pinned)];
      if (!doing.desks?.length) delete doing.persistent;
    } else unreadAt.clear();
    const key2 = JSON.stringify(doing);
    if (previous !== key2) {
      previous = key2;
      emit(doing);
    }
  };
  poll();
  const timer = setInterval(poll, POLL);
  return () => clearInterval(timer);
}

// src/compaction.ts
import { createHash as createHash2 } from "node:crypto";
import { readdirSync as readdirSync2, unlinkSync, writeFileSync } from "node:fs";
import { join as join3 } from "node:path";
var key = (session, turn) => createHash2("sha256").update(JSON.stringify([session, turn])).digest("hex");
function markCompact(data2, mode2, input, now = Date.now()) {
  try {
    const { hook_event_name, session_id, turn_id, trigger } = JSON.parse(input);
    if (typeof session_id !== "string" || !session_id || typeof turn_id !== "string" || !turn_id || !["manual", "auto"].includes(trigger) || !["PreCompact", "PostCompact"].includes(hook_event_name) || hook_event_name.toLowerCase() !== mode2) return;
    const phase = mode2 === "precompact" ? "pre" : "post";
    writeFileSync(
      join3(data2, "compact-" + key(session_id, turn_id) + "-" + now + "-" + phase),
      "",
      { flag: "wx", mode: 384 }
    );
  } catch {
  }
}
function compactReader(data2) {
  const pending2 = /* @__PURE__ */ new Map();
  return (now) => {
    for (const [id, signal] of pending2) if (now - signal.at > 15e3) pending2.delete(id);
    try {
      for (const name of readdirSync2(data2)) {
        const match = /^compact-([a-f0-9]{64})-(\d{13})-(pre|post)$/.exec(name);
        if (!match) continue;
        try {
          unlinkSync(join3(data2, name));
        } catch {
          continue;
        }
        const [, id, stamp, phase] = match;
        const at = Number(stamp), prior = pending2.get(id);
        if (now - at > 15e3 || at > now + 1e3 || prior && (prior.at > at || prior.at === at && prior.phase === "post")) continue;
        if (!prior && pending2.size >= 64) pending2.delete(pending2.keys().next().value);
        pending2.set(id, { at, phase });
      }
    } catch {
    }
    return (session, turn) => {
      if (!pending2.size || !turn) return;
      const id = key(session, turn);
      const signal = pending2.get(id);
      pending2.delete(id);
      return signal;
    };
  };
}

// src/receipts.ts
import { lstatSync as lstatSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { join as join4 } from "node:path";
function openState(file2) {
  const sqlite = process.getBuiltinModule?.("node:sqlite");
  if (sqlite && lstatSync2(file2, { throwIfNoEntry: false })?.isFile()) {
    return new sqlite.DatabaseSync(file2, { readOnly: true });
  }
}
function persistentReader(home2) {
  const file2 = join4(home2, "state_5.sqlite");
  const cache = /* @__PURE__ */ new Map();
  return (id, turn, now) => {
    const old = cache.get(id);
    if (old?.turn === turn && now < old.next) return old.persistent;
    let db;
    let persistent = old?.turn === turn && old.persistent;
    try {
      db = openState(file2);
      if (db) {
        const row = db.prepare("SELECT reasoning_effort FROM threads WHERE id = ? AND archived = 0 AND thread_source = 'user'").get(id);
        persistent = row?.reasoning_effort === "persistent";
      }
    } catch {
    } finally {
      db?.close();
    }
    if (cache.size >= 128 && !old) cache.delete(cache.keys().next().value);
    cache.set(id, { turn, next: now + 15e3, persistent });
    return persistent;
  };
}
function receiptReader(home2, data2) {
  const file2 = join4(home2, "state_5.sqlite");
  const marker = join4(data2, "parallel-since");
  let since = 0, next = 0;
  let snapshot;
  return (now) => {
    if (now < next) return snapshot;
    next = now + 700;
    let db;
    try {
      if (!since) {
        if (!lstatSync2(marker, { throwIfNoEntry: false })) writeFileSync2(marker, "", { flag: "wx", mode: 384 });
        since = lstatSync2(marker).mtimeMs;
      }
      db = openState(file2);
      if (!db) return snapshot;
      const rows = db.prepare(`
        SELECT r.thread_id, COALESCE(r.last_published_turn,r.first_unread_turn) AS published,
               r.first_unread_turn IS NOT NULL AS unread
        FROM thread_read_receipts AS r JOIN threads AS t ON t.id = r.thread_id
        WHERE t.archived = 0 AND t.thread_source = 'user'
          AND t.updated_at_ms >= ?
          AND (r.first_unread_turn IS NOT NULL OR t.updated_at_ms >= ?)
      `).all(since, now - 6e4);
      const current = /* @__PURE__ */ new Map();
      for (const row of rows) {
        if (typeof row.thread_id === "string" && typeof row.published === "string") {
          current.set(row.thread_id, { published: row.published, unread: row.unread === 1 });
        }
      }
      if (snapshot) {
        const receipt = db.prepare(`
          SELECT r.last_published_turn AS published FROM thread_read_receipts AS r
          JOIN threads AS t ON t.id=r.thread_id
          WHERE r.thread_id=? AND r.first_unread_turn IS NULL
            AND t.archived=0 AND t.thread_source='user'`);
        for (const [id, old] of snapshot) if (old.unread && !current.has(id)) {
          const row = receipt.get(id);
          if (row?.published === old.published) current.set(id, { published: old.published, unread: false });
        }
      }
      snapshot = current;
    } catch {
      next = now + 2e3;
    } finally {
      db?.close();
    }
    return snapshot;
  };
}

// src/live-view.ts
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join as join5 } from "node:path";
import { randomUUID } from "node:crypto";
function serveCrew(runtime2, frame, onOpen, onClose) {
  const prefix = "/" + randomUUID() + "/";
  const files = /* @__PURE__ */ new Map([
    ["index.html", "text/html"],
    ["style.css", "text/css"],
    ["web.js", "text/javascript"],
    ["mark.svg", "image/svg+xml"]
  ]);
  let host = "", lastSeen = Date.now();
  const server = createServer((req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    const name = req.url?.startsWith(prefix) ? req.url.slice(prefix.length) : "";
    if (req.method !== "GET" || req.headers.host !== host || !(files.has(name) || name === "state")) {
      res.writeHead(404).end();
      return;
    }
    if (name === "state") {
      lastSeen = Date.now();
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(frame()));
      return;
    }
    try {
      const file2 = readFileSync(join5(runtime2, name), "utf8");
      res.writeHead(200, { "Content-Type": files.get(name) + "; charset=utf-8" });
      res.end(name === "index.html" ? file2.replace("connect-src 'none'", "connect-src 'self'").replace("<body>", "<body data-live>") : file2);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.on("error", onClose);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    if (!address || typeof address === "string") return onClose();
    host = "127.0.0.1:" + address.port;
    onOpen("http://" + host + prefix + "index.html");
  });
  const timer = setInterval(() => {
    if (Date.now() - lastSeen > 125e3) onClose();
  }, 5e3);
  server.on("close", () => clearInterval(timer));
  return server;
}

// src/plugin.ts
var file = fileURLToPath(import.meta.url);
var runtime = dirname(file);
var home = resolve2(process.env.CODEX_HOME || join6(homedir2(), ".codex"));
var data = resolve2(process.env.PLUGIN_DATA || join6(home, "busy-clawd-for-codex"));
var lock = join6(data, "crew.pid");
var status = join6(data, "crew.json");
var paused = join6(data, "paused");
var mode = process.argv.at(-1);
var os = process.platform;
function remove(path) {
  try {
    unlinkSync2(path);
  } catch {
  }
}
function owner() {
  try {
    return Number(readFileSync2(lock, "utf8"));
  } catch {
    return 0;
  }
}
function running() {
  const pid = owner();
  if (!Number.isSafeInteger(pid) || pid < 1) {
    return Date.now() - (statSync(lock, { throwIfNoEntry: false })?.mtimeMs ?? 0) < 1e4;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code !== "ESRCH";
  }
}
async function compact2() {
  if (process.env.SSH_CONNECTION || existsSync2(paused) || !running()) {
    process.stdin.resume();
    return;
  }
  let input = "";
  for await (const block of process.stdin.setEncoding("utf8")) {
    if (input.length <= 64 * 1024) input += block;
  }
  if (input.length <= 64 * 1024 && mode) markCompact(data, mode, input);
}
function launch() {
  if (mode !== "session" && mode !== "prompt") return;
  process.stdin.resume();
  if (process.env.SSH_CONNECTION || os === "linux" && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) return;
  if (os !== "darwin" && os !== "linux" && os !== "win32") return;
  if (mode === "session") remove(paused);
  if (existsSync2(paused) || running()) return;
  const child = spawn2(process.execPath, [file, "worker"], {
    cwd: runtime,
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  child.unref();
}
function worker() {
  mkdirSync(data, { recursive: true, mode: 448 });
  if (existsSync2(paused) || running()) return;
  const stale = owner();
  if (existsSync2(lock) && !running() && owner() === stale) remove(lock);
  try {
    writeFileSync3(lock, String(process.pid), { flag: "wx", mode: 384 });
  } catch (err) {
    if (err.code === "EEXIST") return;
    throw err;
  }
  process.on("exit", () => {
    if (owner() === process.pid) {
      remove(status);
      remove(lock);
    }
  });
  const exit = () => process.exit(0);
  process.on("SIGINT", exit);
  process.on("SIGTERM", exit);
  const quit = () => {
    if (owner() === process.pid) writeFileSync3(paused, "", { mode: 384 });
    exit();
  };
  let state = { act: "idle", task: null, computer: 0, helpers: [], born: 0 };
  let display = "starting", drawn = 0, mains = 0, halos = 0, latest = Date.now(), previous = "";
  let placement;
  let send = (_doing) => {
  };
  const report = () => {
    if (owner() !== process.pid) exit();
    const active = (d) => d.crew?.filter((m) => m.state === "active").length ?? d.helpers.length;
    const agents = state.desks?.reduce((n, d) => n + active(d), 0) ?? active(state);
    const unread = state.desks?.filter((d) => d.unread).length ?? 0;
    const sleeping = state.desks?.filter((d) => d.act === "sleep").length ?? Number(state.act === "sleep");
    const json = JSON.stringify({ pid: process.pid, display, act: state.act, agents, drawn, mains, halos, sleeping, unread, placement });
    if (previous === json) return;
    previous = json;
    const temp = status + ".tmp";
    writeFileSync3(temp, json, { mode: 384 });
    renameSync(temp, status);
  };
  setInterval(() => {
    if (!existsSync2(file) || owner() !== process.pid || !state.desks?.length && state.act !== "sleep" && Date.now() - latest > 30 * 6e4) exit();
  }, 5e3);
  let pinned = false, parallel = false;
  const windows = join6(runtime, "windows");
  const overlay = (os === "darwin" || os === "win32" && existsSync2(windowsExe(windows))) && process.env.BUSY_CLAWD_FOR_CODEX_DISPLAY !== "browser";
  watch({
    home,
    compaction: compactReader(data),
    pinCurrent: () => pinned,
    pendingMs: 30 * 6e4,
    persistent: overlay ? persistentReader(home) : void 0,
    parallel: () => parallel,
    receipts: receiptReader(home, data)
  }, (d) => {
    state = d;
    latest = Date.now();
    report();
    send(d);
  });
  function browser() {
    display = "browser";
    send = () => {
    };
    report();
    serveCrew(runtime, () => state, (url) => {
      const [cmd, ...args] = os === "win32" ? [join6(process.env.SystemRoot || "C:\\Windows", "System32", "rundll32.exe"), "url.dll,FileProtocolHandler", url] : os === "darwin" ? ["/usr/bin/open", "-g", url] : ["xdg-open", url];
      const opener = spawn2(cmd, args, { stdio: "ignore", windowsHide: true });
      opener.on("error", exit);
      opener.on("exit", (code) => {
        if (code) exit();
      });
    }, quit);
  }
  if (!overlay) return browser();
  function acknowledge(ack) {
    if (!ack || typeof ack !== "object") return;
    if (ack.quit === true) quit();
    if (typeof ack.pin === "boolean") pinned = ack.pin;
    if (typeof ack.parallel === "boolean") parallel = ack.parallel;
    if (ack.ready) {
      display = "overlay";
    }
    if (Number.isInteger(ack.helpers)) drawn = ack.helpers;
    if (Number.isInteger(ack.mains)) mains = ack.mains;
    if (Number.isInteger(ack.halos)) halos = ack.halos;
    if (["hidden", "permission", "estimated", "measured", "holding", "settings"].includes(ack.placement)) placement = ack.placement;
    report();
  }
  if (os === "win32") {
    send = windowsHost(windows, join6(runtime, "index.html"), false, acknowledge, exit);
    send(state);
    return;
  }
  const channel = mkdtempSync("/private/tmp/busy-clawd-for-codex.");
  const address = join6(channel, "crew");
  const cleanup = () => {
    remove(address);
    try {
      rmdirSync(channel);
    } catch {
    }
  };
  process.on("exit", cleanup);
  let connected = false;
  const server = createServer2((socket) => {
    if (connected) return socket.destroy();
    connected = true;
    server.close();
    cleanup();
    process.off("exit", cleanup);
    socket.on("error", exit);
    socket.on("close", exit);
    createInterface({ input: socket }).on("line", (line) => {
      let ack;
      try {
        ack = JSON.parse(line);
      } catch {
        return;
      }
      if (ack?.ready) clearTimeout(timeout);
      acknowledge(ack);
    });
    send = (d) => {
      if (socket.writable) socket.write(JSON.stringify(d) + "\n");
    };
    send(state);
  });
  const timeout = setTimeout(exit, 15e3);
  server.on("error", exit);
  server.listen(address, () => {
    const args = ["-g", "-n", join6(runtime, "Busy Clawd for Codex.app"), "--args", "--plugin-bridge", address];
    if (process.env.BUSY_CLAWD_FOR_CODEX_TEST === "1") args.push("--test");
    const launcher = spawn2("/usr/bin/open", args, { stdio: "ignore" });
    launcher.on("error", exit);
    launcher.on("exit", (code) => {
      if (code && !connected) exit();
    });
  });
}
if (mode === "worker") worker();
else if (mode === "precompact" || mode === "postcompact") void compact2().catch(() => {
});
else launch();
