import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientSrc = fs.readFileSync(path.join(root, 'packages', 'rich-content', 'client.js'), 'utf8');
const results = []; let pass = 0, fail = 0;
async function test(name, fn) {
  try { await fn(); pass++; results.push({ name, ok: true }); console.log('PASS ' + name); }
  catch (e) { fail++; results.push({ name, ok: false, error: String(e && e.stack || e) }); console.log('FAIL ' + name + ' :: ' + String(e && e.message || e)); if (process.env.RICH_DEBUG) console.log(e.stack); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
function eq(a, b, m) { if (a !== b) throw new Error((m || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); }
function includes(s, sub, m) { if (!String(s).includes(sub)) throw new Error((m || 'missing substring') + ': ' + sub); }
function notIncludes(s, sub, m) { if (String(s).includes(sub)) throw new Error((m || 'unexpected substring') + ': ' + sub); }

// --- Minimal fake DOM for sanitizeSvg ---
function parseAttrs(s) { const out = []; const re = /([A-Za-z_:][\w:.-]*)\s*=\s*"([^"]*)"/g; let m; while ((m = re.exec(s))) out.push({ name: m[1], value: m[2] }); return out; }
class FakeElement {
  constructor(tag, attrs) { this.nodeName = tag; this.tagName = tag; this.attributes = attrs || []; this.children = []; this.parent = null; this._text = ''; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  removeAttribute(n) { this.attributes = this.attributes.filter((a) => a.name.toLowerCase() !== n.toLowerCase()); }
  setAttribute(n, v) { const a = this.attributes.find((x) => x.name.toLowerCase() === n.toLowerCase()); if (a) a.value = String(v); else this.attributes.push({ name: n, value: String(v) }); }
  getAttribute(n) { const a = this.attributes.find((x) => x.name.toLowerCase() === n.toLowerCase()); return a ? a.value : null; }
}
function parseXml(raw) {
  const doc = { documentElement: null }; const stack = [];
  const re = /<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)([^>]*?)(\/?)>|([^<]+)/g; let m;
  while ((m = re.exec(raw))) {
    if (m[1]) { if (stack.length) stack.pop(); }
    else if (m2ok(m)) {
      const el = new FakeElement(m[2], parseAttrs(m[3] || ''));
      if (stack.length) { el.parent = stack[stack.length - 1]; stack[stack.length - 1].children.push(el); }
      else if (!doc.documentElement) doc.documentElement = el;
      if (m[4] !== '/') stack.push(el);
    } else if (m[5] !== undefined && stack.length) stack[stack.length - 1]._text += m[5];
  }
  return doc;
}
function m2ok(m) { return !!m[2]; }
function serializeXml(el) {
  if (!el) return '';
  let s = '<' + el.tagName;
  for (const a of el.attributes) s += ' ' + a.name + '="' + String(a.value).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"';
  s += '>';
  for (const c of el.children) s += serializeXml(c);
  s += el._text + '</' + el.tagName + '>';
  return s;
}
class FakeDOMParser { parseFromString(raw) { return parseXml(String(raw)); } }
class FakeXMLSerializer { serializeToString(el) { return serializeXml(el); } }

let moduleConfig = null;
let moInstances = [];
const proseRoots = [];
const styleTags = [];
const fakeDoc = {
  head: { appendChild(tag) { tag.parentNode = fakeDoc.head; styleTags.push(tag); }, removeChild(tag) { const i = styleTags.indexOf(tag); if (i >= 0) styleTags.splice(i, 1); tag.parentNode = null; } },
  body: {}, documentElement: {},
  getElementById(id) { return styleTags.find((x) => x.id === id) || null; },
  createElement(tag) { return { tag, id: '', dataset: {}, textContent: '', parentNode: null }; },
  querySelectorAll(sel) { if (sel === '[data-chat-flow-key] [class*="_markdown"]') return proseRoots; return []; },
};
class FakeMO { constructor(cb) { this.cb = cb; this.disconnected = false; moInstances.push(this); } observe() {} disconnect() { this.disconnected = true; } }
const ctx = {
  window: { __ModuleLoader__: { load(c) { moduleConfig = c; } }, __DSH_RICH_CONTENT__: null },
  document: fakeDoc, console, DOMParser: FakeDOMParser, XMLSerializer: FakeXMLSerializer,
  MutationObserver: FakeMO, requestAnimationFrame(cb) { cb(); return 1; }, cancelAnimationFrame() {},
};
vm.runInNewContext(clientSrc, ctx);

const fakeReact = {
  createElement(type, props, ...children) { const p = Object.assign({}, props || {}); if (children.length === 1) p.children = children[0]; else if (children.length > 1) p.children = children; return { type, props: p }; },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}]; },
  useMemo(fn) { return fn(); },
  useEffect() {},
};
function FakeMarkdown(props) { return { kind: 'md', text: props.text, variant: props.variant, labels: props.labels }; }
const client = moduleConfig.factory((id) => id === 'react' ? fakeReact : { MarkdownText: FakeMarkdown });
const T = client.__test;

function expand(node, depth = 0) {
  if (depth > 200) throw new Error('render recursion too deep');
  if (node == null || typeof node === 'boolean') return null;
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map((n) => expand(n, depth + 1)).filter((x) => x !== null);
  if (typeof node.type === 'function') return expand(node.type(node.props || {}), depth + 1);
  if (typeof node.type === 'string') return { tag: node.type, props: node.props || {}, children: expand(node.props && node.props.children !== undefined ? node.props.children : [], depth + 1) };
  return node;
}
function renderFence(lang, code, extra) { return expand(T.renderFence(lang, Object.assign({ code, streaming: false }, extra || {}))); }
function findAll(tree, pred, out = []) {
  if (!tree) return out;
  if (Array.isArray(tree)) { for (const n of tree) findAll(n, pred, out); return out; }
  if (typeof tree !== 'object') return out;
  if (pred(tree)) out.push(tree);
  if (tree.kind === 'md') return out;
  const ch = tree.children;
  for (const c of (Array.isArray(ch) ? ch : (ch == null ? [] : [ch]))) findAll(c, pred, out);
  return out;
}
function byClass(tree, cls) { return findAll(tree, (n) => n.tag && typeof n.props.className === 'string' && n.props.className.split(/\s+/).includes(cls)); }
function allText(tree) {
  if (tree == null) return [];
  if (typeof tree === 'string') return [tree];
  if (Array.isArray(tree)) return tree.flatMap(allText);
  if (tree.kind === 'md') return [tree.text];
  const ch = tree.children;
  return (Array.isArray(ch) ? ch : (ch == null ? [] : [ch])).flatMap(allText);
}
function textOf(tree) { return allText(tree).join(''); }

await test('module metadata, apply registers 9 fences/style/observer, cleanup', () => {
  eq(moduleConfig.id, '@dsh-teaching-preset/rich-content');
  const registers = []; const cleanups = [];
  const ctx2 = { effect(fn) { cleanups.push(fn()); }, slots: { inject(name, fn) { return fn(); }, register(def, Comp) { registers.push({ def, Comp }); return () => {}; } } };
  client.apply(ctx2);
  eq(registers.length, 9);
  for (const lang of T.LANGS) {
    const r = registers.find((x) => x.def.key === lang); assert(r, 'missing fence ' + lang);
    eq(r.def.name, 'conversation.chat.markdown.fence'); eq(r.def.id, 'rich-content:' + lang); eq(r.def.order, 120);
    eq(r.Comp.displayName, 'RichContentFence_' + lang);
    const host = expand(fakeReact.createElement(r.Comp, { code: 'a', streaming: false }));
    eq(host.tag, 'div'); includes(host.props.className, 'drc-scope'); includes(host.props.className, 'drc-enter');
  }
  eq(styleTags.length, 1); eq(styleTags[0].id, 'dsh-rich-content-style'); includes(styleTags[0].textContent, '.drc-pill'); includes(styleTags[0].textContent, '.drc-prose');
  eq(moInstances.length, 1); assert(!moInstances[0].disconnected);
eq(ctx.window.__DSH_RICH_CONTENT__.version, '0.6.0'); eq(ctx.window.__DSH_RICH_CONTENT__.fences.length, 9); eq(ctx.window.__DSH_RICH_CONTENT__.tones.length, 8);
  for (const c of cleanups) if (typeof c === 'function') c();
  eq(styleTags.length, 0); assert(moInstances[0].disconnected, 'observer should disconnect on cleanup');
});
await test('CSS design: 8 tones light+dark, pill smaller, 6 emphasis rules, reduced motion', () => {
  // style was cleaned up; re-apply to capture CSS
  const saved = []; const c2 = { effect(fn) { fn(); }, slots: { inject(n, f) { return f(); }, register() { return () => {}; } } };
  client.apply(c2);
  const css = styleTags[0].textContent;
  for (const tone of ['blue', 'cyan', 'green', 'amber', 'red', 'purple', 'pink', 'gray']) { includes(css, '.drc-tone-' + tone + ' {'); includes(css, 'body[data-ds-dark-theme] .drc-tone-' + tone + ' {'); }
  includes(css, '.drc-pill { display: inline-flex;'); includes(css, 'font-size: 0.68em'); includes(css, '.drc-pill-sm'); includes(css, 'border-radius: 999px');
  for (const cls of ['drc-emph', 'drc-emph-bold', 'drc-emph-dim', 'drc-emph-small', 'drc-emph-h3', 'drc-emph-h2', 'drc-emph-h1']) includes(css, '.' + cls);
  includes(css, '@media (prefers-reduced-motion: reduce)'); includes(css, 'var(--dsw-alias-label-primary'); includes(css, '@keyframes drc-pop');
  includes(css, '.drc-prose.drc-prose strong'); includes(css, '.drc-prose.drc-prose table');
  styleTags.length = 0;
});
await test('tones, aliases, invalid fallback, pickTone cycle', () => {
  eq(T.TONE_NAMES.join(','), 'blue,cyan,green,amber,red,purple,pink,gray');
  eq(T.toneKey('teal', 'blue'), 'cyan'); eq(T.toneKey('orange'), 'amber'); eq(T.toneKey('yellow'), 'amber'); eq(T.toneKey('BLUE'), 'blue');
  eq(T.toneKey('nonsense', 'red'), 'red'); eq(T.toneKey('nonsense', 'bad'), 'blue'); eq(T.toneKey('', ''), 'blue');
  eq(T.pickTone(0), 'blue'); eq(T.pickTone(7), 'gray'); eq(T.pickTone(8), 'blue'); eq(T.pickTone(-1), 'gray');
});
await test('parseItems: JSON array/items/pills + line forms + empty', () => {
  eq(T.parseItems('[]').length, 0);
  eq(T.parseItems('').length, 0);
  let a = T.parseItems(JSON.stringify([{ text: 'A', tone: 'green' }, 'B', 7, null]));
  eq(a.length, 4); eq(a[0].tone, 'green'); eq(a[1].text, 'B'); eq(a[2].text, '7'); eq(a[3].text, 'null');
  eq(T.parseItems(JSON.stringify({ items: [{ text: 'I' }] }))[0].text, 'I');
  eq(T.parseItems(JSON.stringify({ pills: ['P'] }))[0].text, 'P');
  a = T.parseItems('- [red] 重点\norange: 提示\n[unknown] 普通\n* teal: 青色\nblue：全角冒号');
  eq(a.length, 5); eq(a[0].text, '重点'); eq(a[0].tone, 'red'); eq(a[1].tone, 'orange'); eq(a[2].text, '[unknown] 普通'); eq(a[2].tone, 'green');
  eq(a[3].tone, 'teal'); eq(a[4].text, '全角冒号'); eq(a[4].tone, 'blue');
});
await test('normalizeTable: Markdown pipe, JSON headers/rows/caption, JSON 2D, object cells', () => {
  let t = T.normalizeTable('| A | B |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |');
  eq(t.headers.join(','), 'A,B'); eq(t.rows.length, 2); eq(t.rows[1].join(','), '3,4');
  t = T.normalizeTable(JSON.stringify({ headers: ['H1', 'H2'], rows: [['x', { text: 'y', tone: 'blue' }]], caption: 'cap' }));
  eq(t.headers[0], 'H1'); eq(t.rows[0][1].text, 'y'); eq(t.caption, 'cap');
  t = T.normalizeTable(JSON.stringify([['a', 'b'], [1, 2]])); eq(t.headers, null); eq(t.rows.length, 2); eq(t.rows[1][1], 2);
  t = T.normalizeTable(JSON.stringify({ rows: ['solo'] })); eq(t.rows[0][0], 'solo');
  assert(T.safeParse('{bad') === null); eq(T.safeParse(' {\"a\":1} ').a, 1);
});
await test('prepareMathMarkdown explicit and auto-detected math', () => {
  eq(T.prepareMathMarkdown('inline $a+b$ end'), 'inline $a+b$ end');
  eq(T.prepareMathMarkdown('x \\(a^2\\) y'), 'x $a^2$ y');
  eq(T.prepareMathMarkdown('\\[a^2\\]'), '\n$$\na^2\n$$\n');
  eq(T.prepareMathMarkdown('$$a+b$$'), '\n$$\na+b\n$$\n');
  let s = T.prepareMathMarkdown('速度 v = d/t 很重要'); includes(s, '$v = d/t$'); includes(s, '速度 ');
  s = T.prepareMathMarkdown('公式 x^{2}+y_1 明显'); includes(s, '$x^{2}+y_1$');
  eq(T.prepareMathMarkdown('https://example.com/a?x=1'), 'https://example.com/a?x=1');
  eq(T.prepareMathMarkdown('普通中文，没有公式'), '普通中文，没有公式');
  s = T.prepareMathMarkdown('A $x$ and $y$'); eq(s, 'A $x$ and $y$');
  // explicit math present: plain non-math segments pass through untouched
  eq(T.prepareMathMarkdown('v=d/t 与 $F=ma$'), '$v=d/t$ 与 $F=ma$');
  // over-escaped TeX commands are normalised; genuine row breaks and spacing survive
  eq(T.amMathTex('|\\\\Omega|<\\\\Omega_s/2'), '|\\Omega|<\\Omega_s/2');
  eq(T.amMathTex('a \\\\ b'), 'a \\\\ b');
  eq(T.amMathTex('a \\\\ b \\\\\\\\frac{1}{2}'), 'a \\\\ b \\frac{1}{2}');
  eq(T.amMathTex('\\begin{aligned}a&=b\\\\Omega&=c\\end{aligned}'), '\\begin{aligned}a&=b\\\\Omega&=c\\end{aligned}');
  eq(T.prepareMathMarkdown('$|\\\\Omega|<\\\\Omega_s/2$'), '$|\\Omega|<\\Omega_s/2$');
  // 真实失败片段：模型在 JSON 文本里写无定界符的 Unicode 假 LaTeX。
  s = T.prepareMathMarkdown('全篇只用 **H(e^{jω})=Σ_{n=0}^{N−1}h(n)e^{−jωn}** 配对');
  includes(s, '**$H(e^{j\\omega})=\\Sigma_{n=0}^{N-1}h(n)e^{-j\\omega n}$**');
  s = T.prepareMathMarkdown('第 n 项 = h(n)e^{−jωn}+h(N−1−n)e^{−jω(N−1−n)} = 2h(n)e^{−jω(N−1)/2}cos(ω((N−1)/2−n))');
  includes(s, '\\cos (\\omega((N-1)/2-n))');
  s = T.prepareMathMarkdown('H(π)=Σ(−1)ⁿh(n) 与 ω=π');
  includes(s, '$H(\\pi)=\\Sigma(-1)^{n}h(n)$');
  eq(T.prepareMathMarkdown('merge state_key 字段'), 'merge state_key 字段');
  eq(T.prepareMathMarkdown('The value of x = 1 + 2 is good.'), 'The value of x = 1 + 2 is good.');
  T.repairEscapedTex();
});
await test('render pills: 8 colors, aliases, explicit tones, math inside', () => {
  const tree = renderFence('pills', '- blue: 蓝\ncyan: 青\ngreen: 绿\norange: 橙\nred: 红\npurple: 紫\npink: 粉\ngray: 灰\nteal: 青2');
  const pills = byClass(tree, 'drc-pill'); eq(pills.length, 9);
  const tones = pills.map((p) => p.props.className.split(' ').find((c) => c.startsWith('drc-tone-')));
  eq(tones.slice(0, 8).join(','), 'drc-tone-blue,drc-tone-cyan,drc-tone-green,drc-tone-amber,drc-tone-red,drc-tone-purple,drc-tone-pink,drc-tone-gray');
  eq(tones[8], 'drc-tone-cyan');
  eq(textOf(pills[0]), '蓝');
  const empty = renderFence('pills', '  \n');
  assert(empty.props && empty.props.className === 'drc-empty');
  const mathTree = renderFence('pills', '[green] x^2 结果');
  const md = findAll(mathTree, (n) => n.kind === 'md'); eq(md.length, 1); includes(md[0].text, '$x^2$ 结果');
});
await test('render ptable/otable: table rows, headers, caption, object cells, math', () => {
  const data = { headers: ['概念', '理解', '程度'], rows: [[{ text: 'W_N^k', tone: 'blue' }, { text: 'e^{-j2πk/N}', tone: 'green' }, { text: '基础', tone: 'amber' }], ['普通', 'x^2 说明', '**重点**']], caption: '表注 $a$' };
  for (const lang of ['ptable', 'otable']) {
    const tree = renderFence(lang, JSON.stringify(data));
    const tbl = byClass(tree, 'drc-table'); eq(tbl.length, 1); eq(tbl[0].tag, 'table');
    const th = findAll(tree, (n) => n.tag === 'th'); eq(th.length, 3); eq(textOf(th[0]), '概念');
    const td = findAll(tree, (n) => n.tag === 'td'); eq(td.length, 6); eq(textOf(td[0]), '$W_N^k$'); notIncludes(textOf(tree), '"tone"'); notIncludes(textOf(tree), 'drc-table-card');
    const cap = byClass(tree, 'drc-table-caption'); eq(cap.length, 1); includes(textOf(cap[0]), '$a$');
    const mdTexts = findAll(tree, (n) => n.kind === 'md').map((n) => n.text).join('|'); includes(mdTexts, '$x^2$ 说明');
  }
  const md = renderFence('otable', '| A | B |\n| --- | --- |\n| 1 | 2 |');
  eq(byClass(md, 'drc-table').length, 1); eq(findAll(md, (n) => n.tag === 'td').length, 2);
  const empty = renderFence('otable', 'nothing'); assert(empty.props.className === 'drc-empty');
});
await test('render hero: JSON fields, pills, plain-text shorthand, empty', () => {
  const tree = renderFence('hero', JSON.stringify({ eyebrow: '直觉', title: '大标题 $x$', subtitle: '副标题', points: ['要点一', { text: '要点二', tone: 'purple' }] }));
  eq(byClass(tree, 'drc-hero').length, 1); includes(textOf(byClass(tree, 'drc-hero-eyebrow')[0]), '直觉'); includes(textOf(byClass(tree, 'drc-hero-title')[0]), '大标题');
  eq(byClass(tree, 'drc-pill').length, 2); includes(textOf(byClass(tree, 'drc-pill')[1]), '要点二');
  const plain = renderFence('hero', '# 标题行\n- 要点A\n要点B');
  eq(textOf(byClass(plain, 'drc-hero-title')[0]), '标题行'); eq(byClass(plain, 'drc-pill').length, 2);
  const empty = renderFence('hero', ''); eq(empty.props.className, 'drc-empty');
  const alt = renderFence('hero', JSON.stringify({ heading: 'H', body: 'B', highlights: [{ label: 'L', tone: 'red' }] }));
  eq(textOf(byClass(alt, 'drc-hero-title')[0]), 'H'); includes(textOf(byClass(alt, 'drc-hero-sub')[0]), 'B'); includes(textOf(alt), 'L');
});
await test('render callout: JSON, bullets, tone fallback, markdown shorthand, empty', () => {
  const tree = renderFence('callout', JSON.stringify({ tone: 'red', title: '易错', body: '别忘 $z$', bullets: ['一', { text: '二' }] }));
  const box = byClass(tree, 'drc-callout')[0]; includes(box.props.className, 'drc-tone-red'); eq(textOf(byClass(tree, 'drc-callout-title')[0]), '易错'); includes(textOf(byClass(tree, 'drc-callout-body')[0]), '$z$'); eq(findAll(tree, (n) => n.tag === 'li').length, 2);
  const bad = renderFence('callout', JSON.stringify({ tone: 'neon', body: 'x' })); includes(byClass(bad, 'drc-callout')[0].props.className, 'drc-tone-amber');
  const plain = renderFence('callout', '## 考点\n第一行\n- 列表一\n第二行');
  eq(textOf(byClass(plain, 'drc-callout-title')[0]), '考点'); includes(textOf(byClass(plain, 'drc-callout-body')[0]), '第一行'); includes(textOf(byClass(plain, 'drc-callout-body')[0]), '第二行'); eq(findAll(plain, (n) => n.tag === 'li').length, 1);
  const empty = renderFence('callout', '   '); eq(empty.props.className, 'drc-empty');
});
await test('render knowledge: cards, tones, sections/formula/pills/footer, array, single, markdown', () => {
  const data = { title: '知识卡组', cards: [
    { eyebrow: 'E', title: '卡一', subtitle: 'S', tone: 'blue', body: '正文 $a$', formula: 'x^2', bullets: ['b1'], sections: [{ title: '小节', body: '段落', bullets: ['sb'] }, '字符串小节'], pills: ['P1', { text: 'P2', tone: 'red' }], footer: '注' },
    { title: '卡二' }, '卡三',
  ] };
  const tree = renderFence('knowledge', JSON.stringify(data));
  eq(textOf(byClass(tree, 'drc-knowledge-title')[0]), '知识卡组');
  const cards = byClass(tree, 'drc-kcard'); eq(cards.length, 3);
  includes(cards[0].props.className, 'drc-tone-blue'); includes(cards[1].props.className, 'drc-tone-cyan'); includes(cards[2].props.className, 'drc-tone-green');
  eq(textOf(byClass(tree, 'drc-kcard-eyebrow')[0]), 'E'); eq(textOf(byClass(tree, 'drc-kcard-sub')[0]), 'S'); includes(textOf(byClass(tree, 'drc-kcard-body')[0]), '$a$');
  assert(byClass(tree, 'drc-formula').length >= 1); eq(textOf(byClass(tree, 'drc-formula')[0]), '$x^2$');
  eq(byClass(tree, 'drc-section').length, 4); eq(textOf(byClass(tree, 'drc-section-title')[0]), '小节'); eq(byClass(tree, 'drc-section-list').length, 2);
  eq(byClass(tree, 'drc-pill').length, 2); eq(textOf(byClass(tree, 'drc-kcard-foot')[0]), '注');
  const arr = renderFence('knowledge', JSON.stringify([{ title: 'A' }, { title: 'B' }])); eq(byClass(arr, 'drc-kcard').length, 2);
  const single = renderFence('knowledge', JSON.stringify({ title: '单卡', body: '内容' })); eq(byClass(single, 'drc-kcard').length, 1);
  const md = renderFence('knowledge', '# 根标题\n## 小节\n正文'); includes(textOf(md), '根标题'); includes(textOf(md), '正文'); eq(byClass(md, 'drc-kcard').length, 1);
  const empty = renderFence('knowledge', '[]'); eq(empty.props.className, 'drc-empty');
});
await test('render svg: JSON/raw, title/caption/pills, sanitizer strips active content, errors', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><script>alert(1)</script><style>.x{fill:red}</style><foreignObject><div>x</div></foreignObject><animate attributeName="x"/><rect onclick="evil()" href="javascript:alert(2)" xlink:href="https://ok.example/a" style="fill:red;behavior:url(x)" fill="blue"/><a href="vbscript:bad"><text>ok</text></a></svg>';
  const tree = renderFence('svg', JSON.stringify({ svg, title: '示意图', caption: '图注', pills: ['标签', { text: '标签2', tone: 'green' }] }));
  const body = byClass(tree, 'drc-svg-body')[0]; assert(body, 'svg body'); const html = body.props.dangerouslySetInnerHTML && body.props.dangerouslySetInnerHTML.__html;
  assert(html, 'sanitized html expected');
  for (const bad of ['<script', '<style', 'foreignobject', 'animate', 'onclick', 'javascript:', 'vbscript:', 'behavior:']) notIncludes(html.toLowerCase(), bad);
  includes(html, 'xlink:href="https://ok.example/a"'); includes(html, 'fill="blue"'); includes(html, 'ok');
  includes(html, 'width:100%;height:auto;max-width:100%;display:block');
  eq(byClass(tree, 'drc-pill').length, 2); includes(textOf(byClass(tree, 'drc-gallery-title')[0]), '示意图'); includes(textOf(byClass(tree, 'drc-table-caption')[0]), '图注');
  const raw = renderFence('svg', '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'); const rawHtml = byClass(raw, 'drc-svg-body')[0].props.dangerouslySetInnerHTML.__html; includes(rawHtml, '<circle'); includes(rawHtml, 'viewBox'); assert(!byClass(raw, 'drc-pill').length);
  const badRoot = renderFence('svg', '<div>no</div>'); eq(badRoot.props.className, 'drc-error'); includes(textOf(badRoot), '根元素必须是');
  const missing = renderFence('svg', JSON.stringify({ title: 'no svg' })); eq(missing.props.className, 'drc-error'); includes(textOf(missing), '需要');
});
await test('img/gallery parsing: JSON, JSON string, Markdown, bare URL, local proxy, invalid schemes', () => {
  const md = renderFence('img', JSON.stringify({ url: 'https://img.test/a.png', alt: 'A图', caption: '说明 $x$', source: 'https://src.test/page' }));
  eq(byClass(md, 'drc-figure').length, 1); const img = findAll(md, (n) => n.tag === 'img')[0]; eq(img.props.src, 'https://img.test/a.png'); eq(img.props.alt, 'A图'); eq(img.props.loading, 'lazy'); eq(img.props.referrerPolicy, 'no-referrer');
  includes(textOf(byClass(md, 'drc-figure-cap')[0]), '$x$'); eq(byClass(md, 'drc-link')[0].props.href, 'https://src.test/page');
  const md2 = renderFence('img', '![alt](https://img.test/md.jpg)'); eq(findAll(md2, (n) => n.tag === 'img')[0].props.src, 'https://img.test/md.jpg');
  const bare = renderFence('img', 'see https://img.test/bare.jpg here'); eq(findAll(bare, (n) => n.tag === 'img')[0].props.src, 'https://img.test/bare.jpg');
  const jsonStr = renderFence('img', JSON.stringify('https://img.test/s.jpg')); eq(findAll(jsonStr, (n) => n.tag === 'img')[0].props.src, 'https://img.test/s.jpg');
  const proxy = renderFence('img', '/dsh-rich-content/image?id=abc'); eq(byClass(proxy, 'drc-figure').length, 1); eq(findAll(proxy, (n) => n.tag === 'img')[0].props.src, '/dsh-rich-content/image?id=abc');
  assert(T.isSameOriginImageProxy('/dsh-rich-content/image?url=https%3A%2F%2Fx')); assert(!T.isSameOriginImageProxy('/other')); eq(T.proxyImageUrl('https://x/a b'), '/dsh-rich-content/image?url=https%3A%2F%2Fx%2Fa%20b');
  for (const code of [JSON.stringify({ url: 'javascript:alert(1)' }), JSON.stringify({ url: '//img.test/x.png' }), JSON.stringify({ url: '/local/file.png' }), '']) {
    const t = renderFence('img', code);
    if (code === '') eq(t.props.className, 'drc-error'); else includes(textOf(t), '图片地址无效');
  }
  const g = renderFence('gallery', JSON.stringify({ title: '组图', images: [{ url: 'https://img.test/1.png', caption: '一' }, 'https://img.test/2.png'] }));
  eq(byClass(g, 'drc-gallery').length, 1); eq(findAll(g, (n) => n.tag === 'img').length, 2); eq(textOf(byClass(g, 'drc-gallery-title')[0]), '组图');
  const g2 = renderFence('gallery', JSON.stringify(['https://img.test/3.png'])); eq(findAll(g2, (n) => n.tag === 'img').length, 1);
  const g3 = renderFence('gallery', 'https://img.test/a.png https://img.test/b.png'); eq(findAll(g3, (n) => n.tag === 'img').length, 2);
  const gEmpty = renderFence('gallery', '[]'); eq(gEmpty.props.className, 'drc-error');
});
await test('streaming pending all langs; unknown fence null; parseImageItem fields', () => {
  for (const lang of T.LANGS) {
    const t = expand(T.renderFence(lang, { code: 'x', streaming: true }));
    assert(t && t.props && t.props.className === 'drc-pending', 'pending expected for ' + lang); includes(textOf(t), lang);
  }
  eq(T.renderFence('unknown', { code: 'x', streaming: false }), null);
  const it = T.parseImageItem({ src: 'https://x/a.png', original: 'https://o/a.png', title: 'T', page: 'https://p/a', alt: 'A', caption: 'C' });
  eq(it.url, 'https://x/a.png'); eq(it.original, 'https://o/a.png'); eq(it.alt, 'A'); eq(it.caption, 'C'); eq(it.source, 'https://p/a');
  eq(T.parseImageItem(' https://x/a.png ').url, 'https://x/a.png'); eq(T.parseImageItem(null), null); eq(T.parseImageItem(3), null);
});
await test('enhanceTableEmphasis: 6 tiers, plain cells untouched, idempotent, scoped cells skipped', () => {
  function cell(raw, cls) { const set = new Set(cls || []); return { textContent: raw, closest(sel) { return sel === '.drc-scope' && set.has('drc-scope') ? {} : null; }, classList: { contains(c) { return set.has(c); }, add(...cs) { cs.forEach((c) => set.add(c)); } } }; }
  const samples = ['**加粗**', '~~减淡~~', '*减小*', '### 加大', '## 加粗加大', '# 加粗更大'];
  const cells = samples.concat(['普通代码', '**a** b', '', '**bold**']).map((x) => cell(x));
  const scopeCell = cell('**do not touch**', ['drc-scope']);
  const root = { querySelectorAll(sel) { eq(sel, 'td code, th code'); return cells.concat([scopeCell]); } };
  T.enhanceTableEmphasis(root);
  const expected = ['drc-emph-bold', 'drc-emph-dim', 'drc-emph-small', 'drc-emph-h3', 'drc-emph-h2', 'drc-emph-h1'];
  const labels = ['加粗', '减淡', '减小', '加大', '加粗加大', '加粗更大'];
  for (let i = 0; i < 6; i++) { assert(cells[i].classList.contains('drc-emph') && cells[i].classList.contains(expected[i]), 'tier ' + i); eq(cells[i].textContent, labels[i]); }
  eq(cells[6].textContent, '普通代码'); assert(!cells[6].classList.contains('drc-emph'));
  eq(cells[7].textContent, '**a** b'); eq(scopeCell.textContent, '**do not touch**'); assert(!scopeCell.classList.contains('drc-emph'));
  const before = cells[0].textContent; T.enhanceTableEmphasis(root); eq(cells[0].textContent, before);
});
await test('markProse: tags prose roots, skips scope/pre/compact, runs enhancer', () => {
  function mk(cls) { const set = new Set(cls || []); return { closest() { return null; }, getAttribute() { return null; }, classList: { contains(c) { return set.has(c); }, add(c) { set.add(c); } }, querySelectorAll() { return []; }, _set: set }; }
  const a = mk([]), b = mk(['drc-prose']), compact = { closest() { return null; }, getAttribute(k) { return k === 'data-markdown-variant' ? 'compact' : null; }, classList: { contains() { return false; }, add() { throw new Error('must not tag compact'); } } };
  proseRoots.length = 0; proseRoots.push(a, b, compact);
  T.markProse();
  assert(a._set.has('drc-prose')); assert(b._set.has('drc-prose'));
  proseRoots.length = 0;
});

console.log('RICH_CLIENT_SUMMARY pass=' + pass + ' fail=' + fail);
if (fail) process.exitCode = 1;
