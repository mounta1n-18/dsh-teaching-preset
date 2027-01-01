import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const node = process.execPath;
function assert(cond, msg) { if (!cond) throw new Error('ASSERT: ' + msg); }
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', ...opts });
  if (r.status !== 0) throw new Error((cmd + ' ' + args.join(' ')) + ' failed: ' + (r.stderr || r.stdout));
  return r;
}
if (process.env.DSH_TEACHING_VERIFY_CHILD === '1') {
  const home = os.homedir();
  assert(path.resolve(home) === path.resolve(process.env.USERPROFILE || process.env.HOME || ''), 'isolated home not active: ' + home);
  const teach = await import('../packages/teaching/index.js');
  const prompt = teach.makePrompt(teach.readConfig());
  assert(prompt.includes('初次使用时必读'), 'uninitialized prompt must include init guide');
  assert(prompt.includes('发初次小测'), 'mastery loop prompt missing');
  assert(prompt.includes('studyMinutes'), 'timer split prompt missing');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const saved = teach.saveFormAttachments([{ questionIndex: 0, question: 'q1', name: 'tiny.png', mime: 'image/png', dataUrl: 'data:image/png;base64,' + png }]);
  assert(Array.isArray(saved) && saved.length === 1, 'attachment save failed');
  assert(fs.existsSync(saved[0].path), 'saved attachment missing on disk');
  assert(path.resolve(saved[0].path).toLowerCase().startsWith(path.resolve(home).toLowerCase()), 'attachment escaped isolated home');
  const rich = await import('../packages/rich-content/index.js');
  assert(rich.PLUGIN_VERSION === '0.3.0', 'rich version mismatch');
  const ui = await import('../packages/rich-ui-next/lib/host/index.js');
  const spec = ui.parseRichSpec({ version: 1, nodes: [{ type: 'text', content: 'hello' }] });
  assert(spec && spec.nodes && spec.nodes.length === 1, 'rich-ui parse failed');
  console.log('CHILD_HOST_OK promptChars=' + prompt.length + ' attachment=' + saved[0].bytes + 'B');
  process.exit(0);
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert(pkg.name === 'dsh-teaching-preset', 'package name');
assert(pkg.version === '0.3.0', 'package version');
assert(pkg.private === false, 'package must not be private');
assert(pkg.license === 'SEE LICENSE IN LICENSE', 'license field');
assert(pkg.engines && pkg.engines.dsh === '>=0.4.0-rc.1 <0.4.2-0', 'engines.dsh');
for (const rel of ['README.md', 'INSTALL.md', 'LICENSE', 'icon.svg', 'cordis.patch.yml', 'index.js', 'agent.js', 'client.js']) assert(fs.existsSync(path.join(root, rel)), 'missing root file ' + rel);
for (const target of Object.values(pkg.exports)) if (typeof target === 'string' && !target.includes('*')) assert(fs.existsSync(path.join(root, target)), 'missing export target ' + target);
for (const lang of ['zh', 'en']) assert(fs.existsSync(path.join(root, 'locale', lang + '.json')), 'missing locale ' + lang);
const jsFiles = ['index.js', 'agent.js', 'client.js', 'packages/teaching/index.js', 'packages/teaching/agent.js', 'packages/teaching/client.js', 'packages/rich-content/index.js', 'packages/rich-content/client.js', 'packages/rich-ui-next/lib/host/index.js', 'packages/rich-ui-next/lib/host/client.js'];
for (const rel of jsFiles) run(node, ['--check', rel]);
const teach = await import('../packages/teaching/index.js');
assert(typeof teach.apply === 'function', 'teaching apply missing');
assert(Array.isArray(teach.TOOL_DEFS) && teach.TOOL_DEFS.some(t => t.name === 'teach_timer_control'), 'teach_timer_control missing');
const agent = await import('../packages/teaching/agent.js');
assert(JSON.stringify(agent.inject) === JSON.stringify(['tools', 'systemPrompt']), 'teaching agent inject must include tools/systemPrompt');
const rich = await import('../packages/rich-content/index.js');
assert(rich.PLUGIN_NAME === 'dsh-teaching-preset/rich-content', 'rich name');
assert(rich.PLUGIN_VERSION === '0.3.0', 'rich version');
for (const lang of ['pills', 'ptable', 'otable', 'hero', 'callout', 'knowledge', 'svg', 'img', 'gallery']) assert(rich.FENCE_LANGS.includes(lang), 'rich fence missing ' + lang);
const ui = await import('../packages/rich-ui-next/lib/host/index.js');
assert(typeof ui.apply === 'function' && typeof ui.parseRichSpec === 'function', 'rich-ui host exports');
const spec = ui.parseRichSpec({ version: 1, nodes: [{ type: 'text', content: 'hello' }] });
assert(spec.nodes[0].content === 'hello', 'rich-ui parse failed');
let captured = null;
vm.runInNewContext(fs.readFileSync(path.join(root, 'client.js'), 'utf8'), { window: { __ModuleLoader__: { load(c) { captured = c; } } } });
assert(captured && captured.id === 'dsh-teaching-preset' && typeof captured.factory === 'function', 'root client module id/factory');
const clientSrc = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
assert(clientSrc.includes('raw.sendToAgent === false || raw.localOnly === true'), 'quiz default dual-mode marker missing');
assert(clientSrc.includes('本地自动判分：'), 'quiz grade summary marker missing');
assert(clientSrc.includes('老师已收到'), 'quiz delivery status missing');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-teaching-verify-'));
try {
  const env = { ...process.env, DSH_TEACHING_VERIFY_CHILD: '1', USERPROFILE: tmp, HOME: tmp, APPDATA: path.join(tmp, 'AppData', 'Roaming'), LOCALAPPDATA: path.join(tmp, 'AppData', 'Local') };
  const r = run(node, [fileURLToPath(import.meta.url)], { env });
  console.log((r.stdout || '').trim());
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('VERIFY_V030_OK files=' + jsFiles.length + ' version=' + pkg.version);
