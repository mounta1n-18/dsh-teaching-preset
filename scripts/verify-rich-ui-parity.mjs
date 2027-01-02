import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'packages/rich-ui-next/package.json'), 'utf8'));
assert.equal(pkg.name, 'dsh-rich-ui-next');
assert.equal(pkg.version, '1.5.4');
const host = await import(pathToFileURL(path.join(root, 'packages/rich-ui-next/lib/host/index.js')).href);
for (const name of ['apply', 'buildValidateTool', 'parseRichSpec', 'buildConfigSchema']) assert.equal(typeof host[name], 'function', 'missing host export ' + name);
const validator = host.buildValidateTool();
assert.equal(validator.name, 'rich_ui_validate');
const help = await validator.execute({ helpFor: 'layout' }, {});
assert.equal(help.valid, true);
assert.match(help.help, /diagram/);
const demoPath = path.join(root, 'docs/demos/restrained-signal-map.rich-ui.json');
const demoText = fs.readFileSync(demoPath, 'utf8');
const demo = JSON.parse(demoText);
assert.ok(!JSON.stringify(demo).includes('"type":"svg"'), 'demo must not contain self-drawn SVG nodes');
const validated = await validator.execute({ document: demoText }, {});
assert.deepEqual({ valid: validated.valid, errors: validated.errors }, { valid: true, errors: undefined });
assert.ok(validated.nodes >= 5 && validated.entities === 0);
const bad = await validator.execute({ document: '{"version":1,"nodes":[{"type":"unknown"}]}' }, {});
assert.equal(bad.valid, false);
assert.ok(Array.isArray(bad.errors) && bad.errors.length > 0);
const nakedMath = await validator.execute({ document: JSON.stringify({ version: 1, title: '裸公式', nodes: [{ type: 'text', content: 'H(e^{jω})=Σ_{n=0}^{N−1}h(n)e^{−jωn}' }] }) }, {});
assert.equal(nakedMath.valid, false, 'validator must reject undelimited pseudo-LaTeX in display text');
assert.match(nakedMath.error, /裸公式/);
const wrappedMath = await validator.execute({ document: JSON.stringify({ version: 1, title: '公式', nodes: [{ type: 'text', content: '$H(e^{j\\omega})=\\Sigma_{n=0}^{N-1}h(n)e^{-j\\omega n}$' }] }) }, {});
assert.equal(wrappedMath.valid, true, 'validator must accept properly delimited math');
// v0.6.0: web_image_search returns same-origin proxy URLs; only the exact proxy shape is allowed in addition to http(s).
assert.equal(typeof host.isRichImageProxyUrl, 'function', 'host must export the rich image proxy URL predicate');
const proxyId = '0123456789abcdef0123456789abcdef';
const proxyUrl = '/dsh-rich-content/image?id=' + proxyId;
const imageDoc = (src) => JSON.stringify({ version: 1, nodes: [{ type: 'image', src, alt: '答题图' }] });
const proxyValid = await validator.execute({ document: imageDoc(proxyUrl) }, {});
assert.equal(proxyValid.valid, true, 'validator must accept the /dsh-rich-content/image proxy URL: ' + proxyValid.error);
for (const badUrl of [
  '/dsh-rich-content/image?id=../x',
  '/dsh-rich-content/image?id=' + '0123456789abcdef',
  '/dsh-rich-content/image?id=' + 'g'.repeat(32),
  '/dsh-rich-content/image?id=' + proxyId + '&x=1',
  '/dsh-rich-content/other?id=' + proxyId,
  '/other.png',
  '//example.com/a.png',
  'ftp://example.com/a.png',
  'https://user:pass@example.com/a.png',
]) {
  const rejected = await validator.execute({ document: imageDoc(badUrl) }, {});
  assert.equal(rejected.valid, false, 'validator must reject non-whitelisted URL: ' + badUrl);
}
assert.equal(host.isRichImageProxyUrl(proxyUrl), true);
assert.equal(host.isRichImageProxyUrl('/dsh-rich-content/image?id=../x'), false);
// Cordis throws on reading a service that was not injected. apply() used to touch ctx.tools
// before inject(['tools']) resolved, aborting before the validator or fence prompt registered.
let registeredValidator = null;
let promptSections = 0;
let capturedPrompt = null;
const strictRoot = {
  systemPrompt: { section(spec) { promptSections += 1; capturedPrompt = spec; return () => {}; } },
  effect(fn) { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
  on() { return () => {}; },
  inject(deps, callback) {
    if (!deps.includes('tools')) return;
    const scoped = {
      tools: { register(tool) { registeredValidator = tool; return () => { if (registeredValidator === tool) registeredValidator = null; }; }, get(name) { return registeredValidator?.name === name ? registeredValidator : undefined; } },
      effect(fn) { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
    };
    callback(scoped);
  },
  get tools() { throw new Error('cannot get property "tools" without inject'); },
};
const disposeHost = host.apply(strictRoot, {});
assert.equal(registeredValidator?.name, 'rich_ui_validate', 'validator must register after tools is injected');
assert.equal(typeof registeredValidator.execute, 'function');
assert.ok(promptSections > 0, 'fence prompt section must register alongside validator');
if (typeof disposeHost === 'function') disposeHost();
const promptText = capturedPrompt && typeof capturedPrompt.text === 'function' ? capturedPrompt.text({}) : '';
assert.ok(promptText.includes('Default to DSH\'s built-in Rich UI'), 'default rich-ui prompt must make rich-ui the primary response surface');
assert.ok(promptText.includes('in every preset'), 'default rich-ui policy must apply in every preset');
assert.ok(promptText.includes('lone callout appended at the end'), 'plain Markdown plus a lone callout must be explicitly rejected');
assert.ok(promptText.includes('Composition contract for substantive answers'), 'rich-ui prompt must define the composition contract');
assert.ok(!promptText.includes('Always keep replies scannable: lead with a conclusion, split sections with headings/`---`, use tables'), 'must not steer substantive reports into GFM tables');
assert.ok(!promptText.includes('whenever it makes a substantive answer clearer'), 'old optional-proactive wording should be replaced by mandatory default wording');
assert.ok(promptText.includes('built-in DSH'), 'rich-ui must present itself as native DSH capability');
assert.ok(!promptText.includes('Stop after two failed validations'), 'discouraging fallback prose must be removed');
assert.ok(capturedPrompt.order <= 5200, 'rich-ui section should sit near native prompt sections, not at the tail');
let factory = null;
const headChildren = [];
const styleFactory = () => ({ textContent: '', setAttribute() {}, append() {}, remove() {}, querySelector() { return null; } });
const body = { querySelectorAll() { return []; }, querySelector() { return null; }, contains() { return false; }, append() {}, appendChild() {}, removeChild() {}, addEventListener() {}, removeEventListener() {} };
const document = { head: { querySelector() { return null; }, append(el) { headChildren.push(el); } }, body, documentElement: body, querySelector() { return null; }, querySelectorAll() { return []; }, createElement: styleFactory, addEventListener() {}, removeEventListener() {} };
class FakeMutationObserver { observe() {} disconnect() {} }
const sandbox = { console, setTimeout, clearTimeout, queueMicrotask, URL, URLSearchParams, TextEncoder, TextDecoder, AbortController, document, MutationObserver: FakeMutationObserver, requestAnimationFrame: (fn) => setTimeout(fn, 0), navigator: { language: 'zh-CN' }, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, window: { __ModuleLoader__: { load(config) { factory = config.factory; } }, addEventListener() {}, removeEventListener() {}, location: { href: 'http://localhost/' } } };
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, 'packages/rich-ui-next/lib/host/client.js'), 'utf8'), sandbox, { filename: 'rich-ui-next/client.js' });
assert.equal(typeof factory, 'function');
const required = [];
const stub = new Proxy(function () {}, { get(_target, prop) { if (prop === '__esModule') return false; if (prop === 'then') return undefined; if (prop === Symbol.toPrimitive) return () => ''; return stub; }, apply() { return stub; }, construct() { return {}; } });
const richUi = factory((specifier) => { required.push(specifier); return stub; });
assert.ok(required.every((s) => s === 'react' || s.startsWith('react-dom') || s.startsWith('react/') || s === '@deepseek-ai/dsh-client-ui-primitives/client'), 'unexpected runtime dependency: ' + required.join(', '));
assert.ok(required.includes('@deepseek-ai/dsh-client-ui-primitives/client'), 'rich-ui must reuse DSH built-in MarkdownText for math rendering');
const ruTest = richUi.__test;
assert.equal(typeof ruTest?.amAutoMathText, 'function', 'rich-ui must expose its auto-math helper for tests');
const autoMath = ruTest.amAutoMathText('配对后 **e^{−jω(N−1)/2} 对所有项是同一个因子**，以及 H(π)=Σ(−1)ⁿh(n)');
assert.ok(autoMath.includes('**$e^{-j\\omega(N-1)/2}$ 对所有项是同一个因子**'), 'naked Unicode math inside bold must be wrapped: ' + autoMath);
assert.ok(autoMath.includes('$H(\\pi)=\\Sigma(-1)^{n}h(n)$'), 'naked Unicode math in plain text must be converted: ' + autoMath);
assert.equal(ruTest.amAutoMathText('merge state_key 字段'), 'merge state_key 字段');
assert.equal(ruTest.amAutoMathText('速度 v = d/t 很重要'), '速度 $v = d/t$ 很重要');
assert.equal(ruTest.amMathTex('\\begin{aligned}a&=b\\\\Omega&=c\\end{aligned}'), '\\begin{aligned}a&=b\\\\Omega&=c\\end{aligned}');
assert.equal(typeof ruTest.isRichImageProxyUrl, 'function', 'rich-ui client must expose the same proxy URL predicate');
assert.equal(ruTest.isRichImageProxyUrl(proxyUrl), true, 'client must accept the exact proxy URL');
for (const badUrl of ['/dsh-rich-content/image?id=../x', '/other.png', 'https://user:pass@example.com/a.png', 'ftp://example.com/a.png']) assert.equal(ruTest.isRichImageProxyUrl(badUrl), false, 'client proxy predicate must reject ' + badUrl);
const richUiClientSource = fs.readFileSync(path.join(root, 'packages/rich-ui-next/lib/host/client.js'), 'utf8');
assert.ok(richUiClientSource.includes('function isRichImageProxyUrl(t)') && richUiClientSource.includes('if(isRichImageProxyUrl(t))return;'), 'client URL validation must short-circuit only for the proxy predicate');
for (const marker of ['RuMarkdownText', 'ru-th-label",children:s.jsx(Re,{text:String(N.label??"")})', 'ru-callout-title",children:s.jsx(Re,{text:String(p.title??"")})', 's.jsx(Re,{text:String(w.text??"")})']) assert.ok(richUiClientSource.includes(marker), 'rich-ui raw text must render through Markdown/math: ' + marker);
for (const name of ['apply', 'inject', 'installDomRenderer', 'parseFence', 'parseFenceResult']) assert.ok(name in richUi, 'missing client export ' + name);
const parsed = richUi.parseFence(demoText);
assert.ok(parsed && parsed.version === 1 && Array.isArray(parsed.nodes), 'parseFence should parse the demo');
const fenceRegistrations = [];
const requestedSlots = [];
const slots = {
  inject(name, callback) { requestedSlots.push(name); callback(); return () => {}; },
  register(spec, component) { fenceRegistrations.push({ spec, component }); return () => {}; }
};
const ctx = {
  slots,
  inject(deps, callback) {
    if (deps.includes('slots')) return callback({ get: (k) => k === 'slots' ? slots : undefined }) ?? (() => {});
    if (deps.includes('sidebarRight')) return callback({ get: () => undefined }) ?? (() => {});
    return () => {};
  }
};
const dispose = richUi.apply(ctx);
assert.ok(requestedSlots.includes('conversation.chat.markdown.fence'), 'early fence slot was not injected');
const fence = fenceRegistrations.find((r) => r.spec && r.spec.key === 'rich-ui');
assert.ok(fence, 'rich-ui fence was not registered');
assert.equal(fence.spec.name, 'conversation.chat.markdown.fence');
assert.equal(typeof fence.component, 'function');
if (typeof dispose === 'function') dispose();
console.log('RICH_UI_PARITY_OK', JSON.stringify({ version: pkg.version, demoTitle: validated.title, demoNodes: validated.nodes, demoSampleValid: true, earlyFenceRegistered: true, exportsChecked: 9 }));
