// Generated from specs/t27f/ui_kit_agent.t27 through the t27 WASM compiler
// (apps/website/scripts/agent-kit-from-spec.mjs --json). DO NOT EDIT BY HAND.
export interface KitComponent { id: string; wave: number; kind: string; states: string[]; actions: string[]; from: string }
export interface KitCatalog { kind: string; schemaVersion: number; laws: string[]; components: KitComponent[] }

export const catalog: KitCatalog = {
  kind: "kit_agent_catalog",
  schemaVersion: 1,
  laws: ["SSOT", "MINIMAL", "SHIMMER", "BEAM_PHASE", "REDUCED_MOTION", "ATTRIBUTION", "CHECKPOINT", "CONTEXT_HONEST", "LEDGER", "PERMISSION_SCOPE", "FROZEN"],
  components: [
  {
    "id": "agent_state_dot",
    "wave": 0,
    "kind": "atom",
    "states": [
      "done",
      "warning",
      "ongoing",
      "error",
      "idle"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_pill",
    "wave": 0,
    "kind": "atom",
    "states": [
      "active"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_tag",
    "wave": 0,
    "kind": "atom",
    "states": [
      "neutral",
      "metal",
      "warn",
      "error"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_glyph",
    "wave": 0,
    "kind": "atom",
    "states": [
      "preparing",
      "start",
      "result"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_shimmer",
    "wave": 0,
    "kind": "atom",
    "states": [
      "running",
      "settled"
    ],
    "actions": [],
    "from": "wensity-law"
  },
  {
    "id": "agent_status",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "running",
      "settled"
    ],
    "actions": [],
    "from": "hermes"
  },
  {
    "id": "agent_tool_call",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "preparing",
      "start",
      "result"
    ],
    "actions": [
      "expand",
      "collapse"
    ],
    "from": "dsh"
  },
  {
    "id": "agent_tool_tree",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "preparing",
      "start",
      "result"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_terminal",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "exit0",
      "exitN"
    ],
    "actions": [
      "expand",
      "collapse"
    ],
    "from": "assistant-ui"
  },
  {
    "id": "agent_perm_mode",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "manual",
      "acceptEdits",
      "plan",
      "auto"
    ],
    "actions": [],
    "from": "claude-code"
  },
  {
    "id": "agent_plan",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "done",
      "ongoing",
      "idle"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_subagent",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "ongoing",
      "done",
      "error"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_session",
    "wave": 0,
    "kind": "molecule",
    "states": [
      "unread",
      "read",
      "failed"
    ],
    "actions": [],
    "from": "dsh"
  },
  {
    "id": "agent_scene",
    "wave": 0,
    "kind": "composition",
    "states": [
      "running"
    ],
    "actions": [],
    "from": "trinity"
  },
  {
    "id": "agent_checkpoint",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "current",
      "past",
      "abandoned"
    ],
    "actions": [
      "restore",
      "fork",
      "replay"
    ],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_rewind_graph",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "live",
      "abandoned"
    ],
    "actions": [
      "rewind"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_context_meter",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "open",
      "compact"
    ],
    "actions": [
      "compact"
    ],
    "from": "ai-patterns"
  },
  {
    "id": "agent_diff_hunk",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "open",
      "kept",
      "undone",
      "applied"
    ],
    "actions": [
      "keep",
      "undo",
      "apply"
    ],
    "from": "ai-patterns"
  },
  {
    "id": "agent_review_queue",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "pending",
      "resolved"
    ],
    "actions": [
      "approve",
      "edit",
      "reject",
      "skip"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_queue",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "queued",
      "sending"
    ],
    "actions": [],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_citation",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "closed",
      "open"
    ],
    "actions": [
      "open",
      "quote"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_ledger",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "held",
      "undone"
    ],
    "actions": [
      "undo"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_permission_request",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "pending",
      "granted_once",
      "granted_hour",
      "granted_always",
      "revoked"
    ],
    "actions": [
      "grant",
      "revoke"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_approval_card",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "pending",
      "allowed",
      "rejected"
    ],
    "actions": [
      "allow",
      "reject",
      "always"
    ],
    "from": "dsh+review"
  },
  {
    "id": "agent_run_controls",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "running",
      "stopped"
    ],
    "actions": [
      "stop",
      "resume",
      "retry",
      "steer",
      "queue"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_decision_card",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "open",
      "answered"
    ],
    "actions": [
      "answer"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_thinking_loader",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "thinking"
    ],
    "actions": [],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_activity_log",
    "wave": 1,
    "kind": "molecule",
    "states": [
      "live",
      "settled"
    ],
    "actions": [],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_usage",
    "wave": 2,
    "kind": "molecule",
    "states": [],
    "actions": [
      "compact"
    ],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_context_compaction",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "open",
      "compacted"
    ],
    "actions": [
      "compact",
      "unfold"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_trace_waterfall",
    "wave": 2,
    "kind": "molecule",
    "states": [],
    "actions": [],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_test_results",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "pass",
      "fail"
    ],
    "actions": [
      "stack"
    ],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_commit",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "signed",
      "unsigned"
    ],
    "actions": [],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_inbox",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "ongoing",
      "done",
      "warning",
      "error"
    ],
    "actions": [],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_running_now",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "running"
    ],
    "actions": [],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_recap",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "needs_you",
      "failed",
      "done"
    ],
    "actions": [
      "review"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_memory_panel",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "held",
      "forgotten",
      "paused"
    ],
    "actions": [
      "edit",
      "pause",
      "forget"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_autonomy_dial",
    "wave": 2,
    "kind": "molecule",
    "states": [
      "self",
      "ask"
    ],
    "actions": [
      "act",
      "ask"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_steering",
    "wave": 2,
    "kind": "molecule",
    "states": [],
    "actions": [
      "apply",
      "interrupt"
    ],
    "from": "affectui-pattern"
  },
  {
    "id": "agent_sources",
    "wave": 2,
    "kind": "molecule",
    "states": [],
    "actions": [],
    "from": "smithers-pattern"
  },
  {
    "id": "agent_activity_timeline",
    "wave": 2,
    "kind": "molecule",
    "states": [],
    "actions": [],
    "from": "smithers-pattern"
  }
],
}
