import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rich-content-e2e-'));
process.env.TEMP = tmp; process.env.TMP = tmp; process.env.TMPDIR = tmp;
const hostPath = path.join(root, 'packages', 'rich-content', 'index.js');
const rich = await import(pathToFileURL(hostPath).href + '?t=' + Date.now());
const results = [];
let pass = 0, fail = 0;
async function test(name, fn) {
  try { await fn(); pass++; results.push({ name, ok: true }); console.log('PASS ' + name); }
  catch (e) { fail++; results.push({ name, ok: false, error: String(e && e.stack || e) }); console.log('FAIL ' + name + ' :: ' + String(e && e.message || e)); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
function eq(a, b, msg) { if (a !== b) throw new Error((msg || 'not equal') + ': ' + JSON.stringify(a) + ' !== ' + JSON.stringify(b)); }
function includes(s, sub, msg) { if (!String(s).includes(sub)) throw new Error((msg || 'missing substring') + ': ' + sub); }
function notIncludes(s, sub, msg) { if (String(s).includes(sub)) throw new Error((msg || 'unexpected substring') + ': ' + sub); }
async function rejects(p, re, msg) {
  let err = null; try { await p; } catch (e) { err = e; }
  assert(err, msg || 'expected rejection'); if (re && !re.test(String(err.message || err))) throw new Error('wrong error: ' + err.message);
  return err;
}
const xmlAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const PNG = new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1,2,3]);
const JPG = new Uint8Array([0xff,0xd8,0xff,0xe0,0,1,2]);
function res(body, opt) { opt = opt || {}; const status = opt.status || 200; const headers = Object.assign({}, opt.headers || {}); return new Response(body == null ? null : body, { status, headers }); }
function png(body) { return res(body || PNG, { headers: { 'content-type': 'image/png' } }); }

// ---------------- Host side ----------------
await test('host constants and guide', () => {
  eq(rich.PLUGIN_NAME, 'dsh-teaching-preset/rich-content');
eq(rich.PLUGIN_VERSION, '0.4.3');
  eq(rich.FENCE_LANGS.join(','), 'pills,ptable,otable,hero,callout,knowledge,svg,img,gallery');
  for (const lang of rich.FENCE_LANGS) includes(rich.GUIDE, lang);
  includes(rich.GUIDE, 'web_image_search');
  includes(rich.GUIDE, '8 色');
  includes(rich.GUIDE, '默认汇报规则（必须遵守）');
  includes(rich.GUIDE, '不能停在');
  includes(rich.GUIDE, '至少组合 2 类互补组件');
  includes(rich.GUIDE, '不再以 GFM 表格');
  assert(!rich.GUIDE.includes('不必为普通表格套卡片'), 'must not tell the model plain GFM tables are fine by default');
  assert(!rich.GUIDE.includes('新回答优先原生 GFM'), 'must not prefer native GFM over rich tables');
});
await test('decodeHtml named/decimal/hex/invalid', () => {
  eq(rich.decodeHtml('a&amp;b&lt;c&gt;d&quot;e&#39;f&nbsp;g &#65; &#x4e2d;'), 'a&b<c>d"e\'f g A 中');
  eq(rich.decodeHtml('&#x110000;'), '&#x110000;');
  eq(rich.decodeHtml('&#0;'), '\u0000');
  eq(rich.decodeHtml(null), '');
});
await test('cleanUrl and isHttp', () => {
  eq(rich.cleanUrl('  //img.test/a.jpg  '), 'https://img.test/a.jpg');
  eq(rich.cleanUrl('https:\\/\\/img.test\\/a.jpg?x=1\\u0026y=2'), 'https://img.test/a.jpg?x=1&y=2');
  eq(rich.cleanUrl('https://img.test/a.jpg?a=1&amp;b=2'), 'https://img.test/a.jpg?a=1&b=2');
  assert(rich.isHttp('http://x')); assert(rich.isHttp('HTTPS://x')); assert(!rich.isHttp('ftp://x')); assert(!rich.isHttp('javascript:alert(1)')); assert(!rich.isHttp(null));
});
await test('parseBingHtml m-attribute JSON, dedupe, count clamp', () => {
  const o1 = { murl: 'https://img.test/1.jpg', turl: '//thumb.test/1.jpg', t: 'Alpha &amp; Beta', purl: 'https://page.test/1' };
  const o2 = { murl: 'https://img.test/2.png', t: 'Second', purl: 'http://page.test/2' };
  const html = '<a class="iusc" m="' + xmlAttr(JSON.stringify(o1)) + '"></a><a class="iusc" m="' + xmlAttr(JSON.stringify(o2)) + '"></a>' +
    '<a class="iusc" m="' + xmlAttr(JSON.stringify({ murl: o1.murl, t: 'dup' })) + '"></a><a m="broken"></a><a m="' + xmlAttr(JSON.stringify({ murl: 'ftp://bad' })) + '"></a>';
  const all = rich.parseBingHtml(html, 10);
  eq(all.length, 2); eq(all[0].url, o1.murl); eq(all[0].thumbnail, 'https://thumb.test/1.jpg'); eq(all[0].source, 'https://page.test/1');
  eq(rich.parseBingHtml('<a m="' + xmlAttr(JSON.stringify(o2)) + '"></a>', 0).length, 1);
  eq(rich.parseBingHtml('<a m="' + xmlAttr(JSON.stringify(o1)) + '"></a>', 'abc').length, 1);
});
await test('parseBingHtml regex fallback without m attribute', () => {
  const html = '<script>var x = {"murl":"https:\\/\\/img.test\\/a.jpg","turl":"https:\\/\\/t.test\\/a.jpg","t":"Fall &amp; Back","purl":"https:\\/\\/p.test\\/a"};</script>' +
    '<script>var y = {"murl":"https://img.test/b.jpg","t":"B"};</script>';
  const out = rich.parseBingHtml(html, 5);
  eq(out.length, 2); eq(out[0].url, 'https://img.test/a.jpg'); eq(out[0].title, 'Fall & Back'); eq(out[0].source, 'https://p.test/a');
  eq(out[0].thumbnail, 'https://t.test/a.jpg');
  const trunc = rich.parseBingHtml('{ "murl":"https://img.test/c.jpg","t":"Cut', 5);
  assert(trunc.length <= 1);
});
await test('searchBing fake fetch URL/headers/parse and errors', async () => {
  let seen = null;
  const html = '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://img.test/b.jpg', t: 'B' })) + '"></a>';
  const f = async (u, init) => { seen = { u: String(u), init }; return res(html); };
  const out = await rich.searchBing('fast fourier', 3, f);
  eq(out.length, 1); includes(seen.u, 'https://www.bing.com/images/async?q=fast%20fourier'); includes(seen.u, 'count=3'); includes(seen.u, 'adlt=strict');
  includes(seen.init.headers['user-agent'], 'Mozilla'); eq(seen.init.headers.accept, 'text/html,application/xhtml+xml');
  assert(seen.init.signal);
  await rejects(rich.searchBing('x', 3, async () => res('no', { status: 503 })), /bing status 503/);
});
await test('searchCommons sort/limit/title and errors', async () => {
  let seenUrl = '';
  const body = { query: { pages: { a: { index: 3, title: 'File:Third.jpg', imageinfo: [{ thumburl: 'https://upload.test/3.jpg', url: 'https://upload.test/3-full.jpg', descriptionurl: 'https://commons.test/3' }] }, b: { index: 1, title: 'File:First.png', imageinfo: [{ url: 'https://upload.test/1.png' }] }, c: { index: 2, title: 'File:Bad', imageinfo: [{ url: 'ftp://bad' }] } } } };
  const out = await rich.searchCommons('fft', 2, async (u) => { seenUrl = String(u); return Response.json(body); });
  includes(seenUrl, 'gsrlimit=2'); includes(seenUrl, 'gsrnamespace=6'); includes(seenUrl, 'iiurlwidth=1200');
  eq(out.length, 2); eq(out[0].title, 'First.png'); eq(out[0].url, 'https://upload.test/1.png'); eq(out[0].thumbnail, '');
  eq(out[1].title, 'Third.jpg'); eq(out[1].url, 'https://upload.test/3.jpg'); eq(out[1].source, 'https://commons.test/3');
  await rejects(rich.searchCommons('x', 2, async () => res('x', { status: 500 })), /commons status 500/);
});
await test('searchImages Bing result, Commons fallback, both fail', async () => {
  const bingHtml = '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://img.test/z.jpg', t: 'Z' })) + '"></a>';
  let commonCalls = 0;
  let out = await rich.searchImages('q', 2, async (u) => String(u).includes('bing.com') ? res(bingHtml) : (commonCalls++, Response.json({ query: { pages: {} } })));
  eq(out.engine, 'bing'); eq(out.images.length, 1); eq(commonCalls, 0);
  const commons = { query: { pages: { a: { index: 1, title: 'File:Ok.png', imageinfo: [{ url: 'https://upload.test/ok.png' }] } } } };
  out = await rich.searchImages('q', 2, async (u) => String(u).includes('bing.com') ? res('bad', { status: 500 }) : Response.json(commons));
  eq(out.engine, 'wikimedia'); eq(out.images[0].url, 'https://upload.test/ok.png');
  await rejects(rich.searchImages('q', 2, async (u) => String(u).includes('bing.com') ? res('x', { status: 500 }) : res('x', { status: 500 })), /没有结果.*bing: bing status 500.*commons: commons status 500/);
});

let cachedId = '';
let cachedProxy = '';
await test('SSRF validation blocks private hosts/schemes, allows public literal IP', async () => {
  let calls = 0;
  const never = async () => { calls++; return png(); };
  for (const u of ['http://127.0.0.1/a.png', 'http://10.0.0.1/a.png', 'http://192.168.1.1/a.png', 'http://169.254.169.254/a.png', 'http://172.16.0.1/a.png', 'http://100.64.0.1/a.png', 'http://224.0.0.1/a.png', 'http://localhost/a.png', 'http://x.local/a.png', 'http://[::1]/a.png', 'http://[fd00::1]/a.png', 'http://[fe80::1]/a.png', 'http://[::ffff:127.0.0.1]/a.png']) {
    await rejects(rich.proxyFetchImage(u, never), /invalid url|private host blocked|only http/, 'must reject ' + u);
  }
  for (const u of ['ftp://93.184.216.34/a.png', 'javascript:alert(1)', 'not a url']) await rejects(rich.proxyFetchImage(u, never), /invalid url|only http/, 'must reject scheme ' + u);
  eq(calls, 0, 'private targets must fail before fetch');
  const got = await rich.proxyFetchImage('https://93.184.216.34/files/a.png', async () => png());
  eq(got.mime, 'image/png'); assert(Buffer.isBuffer(got.buffer));
});
await test('image fetch: redirect validation, loop, content-type, sniffing, size, errors', async () => {
  let n = 0;
  await rejects(rich.proxyFetchImage('https://93.184.216.34/r.png', async () => { n++; return res(null, { status: 302, headers: { location: 'http://127.0.0.1/x' } }); }), /private host blocked/);
  eq(n, 1);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/r.png', async () => res(null, { status: 302, headers: { location: 'https://93.184.216.34/r.png' } })), /too many redirects/);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/r.png', async () => res(null, { status: 302 })), /redirect without location/);
  let good = await rich.proxyFetchImage('https://93.184.216.34/a', async (u) => String(u).endsWith('/final.png') ? png() : res(null, { status: 301, headers: { location: '/final.png' } }));
  eq(good.mime, 'image/png');
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res('<svg/>', { headers: { 'content-type': 'image/svg+xml' } })), /unsupported image\/svg\+xml/);
  good = await rich.proxyFetchImage('https://93.184.216.34/a', async () => res(JPG, { headers: { 'content-type': 'application/octet-stream' } }));
  eq(good.mime, 'image/jpeg', 'sniff JPEG');
  good = await rich.proxyFetchImage('https://93.184.216.34/a', async () => res(PNG, { headers: { 'content-type': 'application/octet-stream' } }));
  eq(good.mime, 'image/png', 'sniff PNG');
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res('<html>no</html>', { headers: { 'content-type': 'text/html' } })), /not an image/);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res('<html>no</html>', { headers: { 'content-type': 'application/octet-stream' } })), /not an image/);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res(new Uint8Array(0), { headers: { 'content-type': 'image/png' } })), /empty image/);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res(PNG, { headers: { 'content-type': 'image/png', 'content-length': String(16 * 1024 * 1024) } })), /image too large/);
  await rejects(rich.proxyFetchImage('https://93.184.216.34/a', async () => res('x', { status: 404 })), /image status 404/);
  good = await rich.proxyFetchImage('https://93.184.216.34/a', async () => res(new Uint8Array([1, 2]), { headers: { 'content-type': 'image/avif' } }));
  eq(good.mime, 'image/avif');
});
await test('cacheImage/getCachedImage: referer, cache hit, disk loss refetch, invalid id', async () => {
  let calls = 0, seenInit = null;
  const f = async (u, init) => { calls++; seenInit = init; return png(); };
  const r1 = await rich.cacheImage('https://93.184.216.34/cache.png', { title: 'Cache', source: 'https://93.184.216.34/page.html' }, f);
  cachedId = r1.id; cachedProxy = r1.proxyUrl;
  eq(r1.mime, 'image/png'); eq(r1.bytes, PNG.length); eq(calls, 1);
  assert(/^[a-f0-9]{32}$/.test(r1.id)); eq(r1.proxyUrl, '/dsh-rich-content/image?id=' + r1.id);
  eq(seenInit.headers.referer, 'https://93.184.216.34/page.html');
  const r2 = await rich.cacheImage('https://93.184.216.34/cache.png', {}, f);
  eq(r2.id, r1.id); eq(calls, 1, 'cache should avoid second fetch');
  const got = await rich.getCachedImage(r1.id, f); assert(got && Buffer.isBuffer(got.buffer) && got.buffer.length === PNG.length); eq(got.mime, 'image/png');
  eq(await rich.getCachedImage('not-an-id', f), null); eq(await rich.getCachedImage('0'.repeat(32), f), null);
  fs.unlinkSync(path.join(tmp, 'dsh-rich-content-image-cache-v1', r1.id + '.bin'));
  const got2 = await rich.getCachedImage(r1.id, f); assert(got2 && got2.buffer.length === PNG.length); eq(calls, 2, 'missing bin should refetch');
  await rejects(rich.cacheImage('ftp://x/a.png', {}, f), /invalid image url/);
  await new Promise((r) => setTimeout(r, 150));
  const indexFile = path.join(tmp, 'dsh-rich-content-image-cache-v1', 'index.json'); assert(fs.existsSync(indexFile));
  const idx = JSON.parse(fs.readFileSync(indexFile, 'utf8')); assert(Array.isArray(idx.items) && idx.items.some((x) => x.id === r1.id));
});
await test('searchDisplayableImages: verified cache, broken original -> thumbnail, proxies', async () => {
  const bingHtml = '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://93.184.216.34/broken.jpg', turl: 'https://93.184.216.34/thumb.png', t: 'Broken orig', purl: 'https://93.184.216.34/p1' })) + '"></a>' +
    '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://93.184.216.34/good.jpg', t: 'Good', purl: 'https://93.184.216.34/p2' })) + '"></a>';
  const calls = [];
  const f = async (u, init) => {
    u = String(u); calls.push({ u, method: init && init.method, headers: init && init.headers });
    if (u.includes('bing.com')) return res(bingHtml);
    if (u.includes('broken.jpg')) return res('nope', { status: 404 });
    if (u.includes('thumb.png')) return png();
    if (u.includes('good.jpg')) return res(JPG, { headers: { 'content-type': 'image/jpeg' } });
    return res('unexpected', { status: 500 });
  };
  const out = await rich.searchDisplayableImages('topic', 5, f);
  eq(out.engine, 'bing'); eq(out.images.length, 2);
  eq(out.images[0].original, 'https://93.184.216.34/broken.jpg'); eq(out.images[0].title, 'Broken orig'); eq(out.images[0].mime, 'image/png');
  includes(out.images[0].url, '/dsh-rich-content/image?id='); eq(out.images[0].url, out.images[0].thumbnail); eq(out.images[0].url, out.images[0].url);
  eq(out.images[1].original, 'https://93.184.216.34/good.jpg'); eq(out.images[1].mime, 'image/jpeg');
  assert(calls.some((c) => c.u.includes('broken.jpg') && c.headers.referer === 'https://93.184.216.34/p1'), 'referer should be source page');
  assert(calls.some((c) => c.u.includes('thumb.png')));
});
await test('searchDisplayableImages: Bing all broken -> Wikimedia fallback; all broken -> descriptive error', async () => {
  const bingHtml = '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://93.184.216.34/dead-bing.jpg', t: 'dead' })) + '"></a>';
  const commons = { query: { pages: { a: { index: 1, title: 'File:Commons good.png', imageinfo: [{ url: 'https://93.184.216.34/commons-good.png', thumburl: 'https://93.184.216.34/commons-thumb.png', descriptionurl: 'https://commons.test/a' }] } } } };
  const f = async (u) => {
    u = String(u);
    if (u.includes('bing.com')) return res(bingHtml);
    if (u.includes('commons.wikimedia.org')) return Response.json(commons);
    if (u.includes('commons-thumb.png')) return png();
    return res('x', { status: 404 });
  };
  const out = await rich.searchDisplayableImages('topic', 3, f);
  eq(out.engine, 'wikimedia'); eq(out.images.length, 1); eq(out.images[0].original, 'https://93.184.216.34/commons-thumb.png'); includes(out.images[0].url, '/dsh-rich-content/image?id=');
  const deadCommons = { query: { pages: { a: { index: 1, title: 'File:Dead.png', imageinfo: [{ url: 'https://93.184.216.34/commons-dead2.png', thumburl: 'https://93.184.216.34/commons-dead-thumb2.png' }] } } } };
  const bad = async (u) => String(u).includes('bing.com') ? res(bingHtml) : (String(u).includes('commons.wikimedia.org') ? Response.json(deadCommons) : res('x', { status: 404 }));
  await rejects(rich.searchDisplayableImages('topic', 2, bad), /没有可显示的图片.*image status 404/);
});
await test('apply: systemPrompt, tool definition/render/execute, routes and HTTP semantics', async () => {
  let guide = null, tool = null; const routes = new Map();
  const ctx = {
    systemPrompt: { section(s) { guide = s; return () => {}; } },
    effect(fn) { return fn(); },
    inject(deps, cb) {
      if (deps.includes('tools')) cb({ effect(fn) { return fn(); }, tools: { register(t) { tool = t; return () => {}; } } });
      if (deps.includes('webServer')) cb({ effect(fn) { return fn(); }, webServer: { register(r) { routes.set(r.path, r); return () => {}; } } });
    },
  };
  rich.apply(ctx);
  assert(guide && guide.name === 'rich-content:guide' && guide.order === 5200 && guide.text === rich.GUIDE);
  assert(tool && tool.name === 'web_image_search');
  eq(tool.parameters.required.join(','), 'query'); eq(tool.parameters.additionalProperties, false);
  includes(tool.description, '同源'); includes(tool.description, '无需用户明确要求');
  const rr = tool.output.render({}, { query: 'q', images: [{ title: 'T', url: '/img', source: 'https://s' }, { url: '/img2' }] });
  eq(rr[0].type, 'text'); includes(rr[0].text, '搜索「q」得到 2 张图'); includes(rr[0].text, 'T'); includes(rr[0].text, 'source: https://s');
  const rr0 = tool.output.render({}, { query: 'none', images: [] }); includes(rr0[0].text, '没有结果');
  await rejects(tool.execute({ query: '   ' }), /query 不能为空/);
  // fake global fetch for execute (uses default fetch)
  const origFetch = globalThis.fetch;
  const bingHtml = '<a m="' + xmlAttr(JSON.stringify({ murl: 'https://93.184.216.34/tool.png', t: 'Tool', purl: 'https://93.184.216.34/toolpage' })) + '"></a>';
  const f = async (u) => String(u).includes('bing.com') ? res(bingHtml) : ((String(u).includes('tool.png') || String(u).includes('proxy.png')) ? png() : res('x', { status: 404 }));
  globalThis.fetch = f;
  try {
    const out = await tool.execute({ query: 'tool topic', count: 2 });
    eq(out.query, 'tool topic'); eq(out.engine, 'bing'); eq(out.images.length, 1); includes(out.images[0].url, '/dsh-rich-content/image?id=');
    // HTTP routes
    eq(routes.size, 2);
    const health = routes.get('/dsh-rich-content/health');
    function mkRes() { return { statusCode: 0, headers: {}, body: undefined, writableEnded: false, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b; this.writableEnded = true; } }; }
    let rs = mkRes(); await health.handler({ method: 'GET', url: '/dsh-rich-content/health' }, rs);
    eq(rs.statusCode, 200); const hj = JSON.parse(rs.body); eq(hj.ok, true); eq(hj.name, rich.PLUGIN_NAME); eq(hj.tool, 'web_image_search'); eq(hj.fences.length, 9);
    const img = routes.get('/dsh-rich-content/image');
    rs = mkRes(); await img.handler({ method: 'GET', url: '/dsh-rich-content/image?id=' + cachedId }, rs);
    eq(rs.statusCode, 200); eq(rs.headers['content-type'], 'image/png'); eq(Number(rs.headers['content-length']), PNG.length); assert(Buffer.isBuffer(rs.body)); eq(rs.headers['x-content-type-options'], 'nosniff'); eq(rs.headers['cross-origin-resource-policy'], 'same-origin');
    rs = mkRes(); await img.handler({ method: 'HEAD', url: '/dsh-rich-content/image?id=' + cachedId }, rs);
    eq(rs.statusCode, 200); eq(rs.body, undefined); eq(Number(rs.headers['content-length']), PNG.length);
    rs = mkRes(); await img.handler({ method: 'POST', url: '/dsh-rich-content/image?id=' + cachedId }, rs);
    eq(rs.statusCode, 405); eq(rs.headers.allow, 'GET, HEAD');
    rs = mkRes(); await img.handler({ method: 'GET', url: '/dsh-rich-content/image?id=deadbeef' }, rs);
    eq(rs.statusCode, 404); includes(rs.body, 'image not available');
    rs = mkRes(); await img.handler({ method: 'GET', url: '/dsh-rich-content/image?url=' + encodeURIComponent('https://93.184.216.34/proxy.png') }, rs);
    eq(rs.statusCode, 200); eq(rs.headers['content-type'], 'image/png');
    rs = mkRes(); await img.handler({ method: 'GET', url: '/dsh-rich-content/image?url=' + encodeURIComponent('http://127.0.0.1/private.png') }, rs);
    eq(rs.statusCode, 404); assert(!String(rs.body).includes('127.0.0.1'), 'error body must not leak details');
    rs = mkRes(); await img.handler({ method: 'GET', url: '/dsh-rich-content/image' }, rs); eq(rs.statusCode, 404);
  } finally { globalThis.fetch = origFetch; }
});

// ---------------- Live network (optional) ----------------
if (process.env.RICH_LIVE === '1') {
  await test('LIVE searchImages real Bing/Wikimedia', async () => {
    const out = await rich.searchImages('Fast Fourier transform', 3);
    assert(out.images.length >= 1, 'no live search results');
    console.log('  live searchImages engine=' + out.engine + ' count=' + out.images.length + ' first=' + out.images[0].url.slice(0, 120));
  });
  await test('LIVE searchDisplayableImages real verified/cached images', async () => {
    const out = await rich.searchDisplayableImages('Fast Fourier transform diagram', 2);
    assert(out.images.length >= 1, 'no displayable live images');
    for (const im of out.images) { assert(im.url.startsWith('/dsh-rich-content/image?id='), 'not proxied'); assert(typeof im.mime === 'string' && im.mime.startsWith('image/')); }
    console.log('  live displayable engine=' + out.engine + ' count=' + out.images.length + ' mimes=' + out.images.map((x) => x.mime).join(','));
  });
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log('RICH_HOST_SUMMARY pass=' + pass + ' fail=' + fail);
if (fail) process.exitCode = 1;
