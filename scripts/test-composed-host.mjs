import { apply, inject } from '../index.js';
const sections = [], tools = [], routes = []; let disposed = 0;
const ctx = {
  systemPrompt: { getSectionOrder: () => 9900, section(s) { sections.push(s); return () => { disposed++; }; } },
  tools: { register(t) { tools.push(t); return () => { disposed++; }; } },
  webServer: { register(r) { routes.push(r.path); return () => { disposed++; }; } },
  on() { return () => {}; },
  effect(fn) { const d = fn(); return d; },
  inject(deps, fn) { if (deps.every((d) => d in ctx)) fn(ctx); },
};
apply(ctx);
const section = sections.find((s) => s.name === 'rich-ui:fence');
if (!section) throw new Error('rich-ui prompt section not registered');
if (!tools.find((t) => t.name === 'rich_ui_validate')) throw new Error('rich_ui_validate tool not registered');
if (!routes.includes('/dsh-teaching/health')) throw new Error('teaching routes not registered');
const text = section.text({});
if (!text.includes('```rich-ui')) throw new Error('prompt does not mention rich-ui fence');
console.log('COMPOSED_HOST_OK', JSON.stringify({ inject, sections: sections.map((s) => s.name), tools: tools.map((t) => t.name), routes }));