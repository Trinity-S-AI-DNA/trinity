// Trinity UI Kit — DSH plugin (release 1.0.1, 2026-12-10).
//
// Everything-is-a-plugin: this module registers the UI Kit catalog as first-class
// tools a DSH agent can call in-session. The catalog itself is authored in .t27
// (specs/t27f/ui_kit_agent.t27 in the trinity repo), compiled through the real
// t27 WASM compiler, and shipped here as catalog.ts — the plugin renders no
// UI of its own and invents no component.
//
// NO harness-package imports: tools register as plain objects (the tools service
// validates the same schema it validates for defineTool), so the plugin loads on
// any harness checkout, built or source, without a workspace install.
// Tools:
//   ui_kit_catalog  — the component registry (filter by wave or kind)
//   ui_kit_laws     — the eleven laws of the group
//   ui_kit_page     — where to SEE the kit live (t27.ai /uikit, story ids)
import type { Context } from '@deepseek-ai/cordis'
import { catalog, type KitComponent } from './catalog.ts'

export const name = 'trinity-ui-kit'

const components = catalog.components as KitComponent[]
const pages = {
  prod: 'https://t27.ai/uikit',
  local: 'http://127.0.0.1:5173/#/uikit',
  hud: 'https://t27.ai/#/queen?tab=uikit',
}

interface ToolSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
  output: { schema: { type: string }; render: (args: unknown, value: string) => Array<{ type: string; text: string }> }
  execute: (args: any) => Promise<string>
}
const text = (_a: unknown, v: string) => [{ type: 'text', text: v }]

export const inject = ['tools']

export function apply(ctx: Context) {
  const tools: ToolSpec[] = [
    {
      name: 'ui_kit_catalog',
      description: 'Trinity UI Kit: the agent-behavior component registry (41 components, .t27-authored, WASM-verified). Filter by wave (0=core,1=review-one,2=review-two) or kind.',
      parameters: {
        type: 'object',
        properties: {
          wave: { type: 'number', description: '0 | 1 | 2' },
          kind: { type: 'string', description: 'atom | molecule | composition' },
        },
      },
      output: { schema: { type: 'string' }, render: text },
      async execute(args: { wave?: number; kind?: string }) {
        let rows = components
        if (args?.wave !== undefined) rows = rows.filter((c) => c.wave === args.wave)
        if (args?.kind) rows = rows.filter((c) => c.kind === args.kind)
        return rows.map((c) => `${c.id} · w${c.wave} · ${c.kind} · states[${c.states.join('|')}] · actions[${c.actions.join(' ')}] · from ${c.from}`).join('\n')
      },
    },
    {
      name: 'ui_kit_laws',
      description: 'Trinity UI Kit: the eleven laws every agent-behavior surface must hold.',
      parameters: { type: 'object', properties: {} },
      output: { schema: { type: 'string' }, render: text },
      async execute() {
        return catalog.laws.map((l) => `- ${l}`).join('\n')
      },
    },
    {
      name: 'ui_kit_page',
      description: 'Trinity UI Kit: where to see it live. Optionally a story id (e.g. agent-checkpoint, all-agent, agent-registry, all).',
      parameters: {
        type: 'object',
        properties: {
          story: { type: 'string', description: 'story id from ui_kit_catalog, or all-<group> / all' },
        },
      },
      output: { schema: { type: 'string' }, render: text },
      async execute(args: { story?: string }) {
        const s = args?.story ? `?story=${encodeURIComponent(args.story)}` : '?story=all'
        return `UI Kit live pages:\n- production: ${pages.prod}${s}\n- HUD library: ${pages.hud}\n- dev: ${pages.local}${s}\nCatalog: ${components.length} components · schema v${catalog.schemaVersion}`
      },
    },
  ]
  for (const t of tools) ctx.tools.register(t)
  console.log(`[trinity-ui-kit] loaded: ${components.length} components, ${catalog.laws.length} laws`)
}
