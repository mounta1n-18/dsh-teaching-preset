import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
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
  assert(prompt.includes('overtimeMs') && prompt.includes('set_overtime'), 'overtime guidance missing from prompt');
  assert(prompt.includes('第一性原理推演') && prompt.includes('原始问题') && prompt.includes('不断逐级追问'), 'first-principles teaching rule missing from prompt');
assert(prompt.includes('全局富内容规则'), 'teaching prompt must defer to the global rich reporting rule');
assert(!prompt.includes('正文优先原生 Markdown'), 'teaching prompt must not steer substantive answers to plain Markdown first');
  // Overtime: a countdown past its target keeps accumulating and is readable by the model.
  const timerRootTest = path.join(home, 'timer-overtime-test');
  const tnow = Date.now();
  teach.writeTimer(timerRootTest, { mode: 'countdown', status: 'running', targetMs: 60000, elapsedMs: 0, recordedMs: 0, startedAt: tnow - 125000, subjectId: null, subjectName: '', excludeAgent: false, overtime: true, pendingAutoStart: null });
  let pub = teach.publicTimer(timerRootTest, teach.readTimer(timerRootTest), Date.now(), []);
  assert(pub.overtime === true && pub.expired === true && pub.remainingMs === 0, 'overtime flags wrong');
  assert(pub.overtimeMs >= 64000 && pub.overtimeMs <= 68000, 'overtimeMs wrong: ' + pub.overtimeMs);
  let st = teach.timerStatusText(timerRootTest);
  assert(st.includes('已超时') && st.includes('00:01:0'), 'timer status text should expose overtime: ' + st);
  pub = teach.timerMutation(timerRootTest, { action: 'pause' }, () => [], () => {});
  assert(pub.status === 'paused' && pub.overtimeMs >= 64000, 'pause must preserve overtime');
  pub = teach.timerMutation(timerRootTest, { action: 'start' }, () => [], () => {});
  assert(pub.status === 'running' && pub.elapsedMs >= 124000, 'resume must continue overtime instead of resetting');
  pub = teach.timerMutation(timerRootTest, { action: 'config', overtime: false }, () => [], () => {});
  assert(pub.status === 'paused' && pub.overtime === false && pub.overtimeMs >= 64000, 'disabling overtime while expired must stop and keep overtime');
  pub = teach.timerMutation(timerRootTest, { action: 'start' }, () => [], () => {});
  assert(pub.status === 'running' && pub.elapsedMs < 5000, 'starting expired countdown with overtime off must reset');
  teach.scheduleAutoStart(timerRootTest, { minutes: 1, overtime: true });
  assert(teach.readTimer(timerRootTest).overtime === true && teach.readTimer(timerRootTest).pendingAutoStart, 'scheduled countdown must carry overtime flag');
  // v0.6.0 behavior: overlapping AI busy intervals are unioned, never double-counted.
  const nowT = 100000;
  const runningTimer = { mode: 'stopwatch', status: 'running', elapsedMs: 0, startedAt: nowT - 20000, excludeAgent: true };
  pub = teach.publicTimer(timerRootTest, runningTimer, nowT, [{ start: nowT - 10000, end: nowT - 5000 }, { start: nowT - 8000, end: nowT - 3000 }]);
  assert(pub.elapsedMs === 13000, 'overlapping busy intervals must be unioned before subtracting: ' + pub.elapsedMs);
  const busyOverlapRoot = path.join(home, 'busy-overlap-test');
  teach.persistBusy(busyOverlapRoot, 0, 10000);
  teach.persistBusy(busyOverlapRoot, 5000, 15000);
  const busyMerged = teach.readBusy(busyOverlapRoot, 15000);
  assert(busyMerged.length === 1 && busyMerged[0].start === 0 && busyMerged[0].end === 15000, 'persistBusy must merge overlapping stored intervals: ' + JSON.stringify(busyMerged));
  // v0.6.0 behavior: progress has one deduplicated chapter basis and keeps done across timetable rewrites.
  const pp = teach.subjectProgress({ totalChapters: 5, completedChapters: ['C', 'B'], timetable: [
    { chapter: 'A', title: 'a1', minutes: 10, done: true }, { chapter: 'A', title: 'a2', minutes: 20, done: false }, { chapter: 'B', title: 'b1', minutes: 30, done: true },
  ] });
  assert(pp.completedCount === 2 && pp.total === 5 && pp.remainingCount === 1 && pp.percent === 40 && pp.remainingMinutes === 20, 'subjectProgress chapter/row basis mismatch: ' + JSON.stringify(pp));
  const ppNoDeclared = teach.subjectProgress({ totalChapters: 0, completedChapters: ['C', 'B'], timetable: [
    { chapter: 'A', title: 'a1', done: false }, { chapter: 'A', title: 'a2', done: false }, { chapter: 'B', title: 'b1', done: false },
  ] });
  assert(ppNoDeclared.completedCount === 2 && ppNoDeclared.total === 3 && ppNoDeclared.percent === 67, 'external completed chapter must not mask total progress: ' + JSON.stringify(ppNoDeclared));
  const learnDir = path.join(home, 'learn-behavior');
  fs.mkdirSync(learnDir, { recursive: true });
  teach.writeConfig({ root: learnDir });
  const subjectTool = teach.TOOL_DEFS.find((t) => t.name === 'teach_subjects');
  const addedSubject = await subjectTool.execute({ action: 'add', name: '信号与系统', timetable: [
    { chapter: 'A', title: 'a1', done: true, doneAt: '2027-01-01T00:00:00.000Z' },
    { chapter: 'A', title: 'a2' },
    { chapter: 'B', title: 'b1', done: true, doneAt: '2027-01-02T00:00:00.000Z' },
  ], completedChapters: ['C'], totalChapters: 5 });
  const rewritten = await subjectTool.execute({ action: 'update', id: addedSubject.subject.id, timetable: [
    { id: 'new-1', chapter: 'A', title: 'a2' },
    { id: 'new-2', chapter: 'B', title: 'b1' },
    { id: 'new-3', chapter: 'B2', title: 'b1' },
  ] });
  const tt = rewritten.subject.timetable;
  assert(tt.length === 3 && tt[0].done === false, 'rewritten unfinished row must stay unfinished');
  assert(tt[1].done === true && tt[1].doneAt === '2027-01-02T00:00:00.000Z', 'rewriting timetable must keep done/doneAt for the same chapter+title: ' + JSON.stringify(tt[1]));
  assert(tt[2].done === false && tt[2].doneAt === '', 'done must not leak to a same-title row in another chapter');
  assert(rewritten.progress.completedCount === 2 && rewritten.progress.total === 5 && rewritten.progress.remainingCount === 2 && rewritten.progress.percent === 40, 'rewritten progress mismatch: ' + JSON.stringify(rewritten.progress));
  let tooMany = false; try { teach.saveFormAttachments(new Array(13).fill({ dataUrl: 'data:image/png;base64,AAAA' })); } catch (err) { tooMany = /最多上传 12 张/.test(String(err && err.message)); }
  assert(tooMany, 'server must reject more than 12 images per whole form');
  const clientNow = fs.readFileSync(path.join(root, 'packages/teaching/client.js'), 'utf8');
  assert(!clientNow.includes("getItem('dsh-teaching:timer-dock:v3')") && clientNow.includes("getItem('dsh-teaching:timer-dock:v4')") && clientNow.includes(": 'center'; } catch { return 'center'; }"), 'focus dock default must be center with fresh persistence key');
  assert(clientNow.includes('归零后继续计时（超时）') && clientNow.includes('tch-overtime-badge'), 'overtime UI missing');
  assert(!/wrongbook|WRONG_KEY|addWrong|加入错题|已收录错题本/.test(clientNow), 'wrongbook must be removed from teaching client');
  assert(clientNow.includes('const expandCardProps = collapsed ?') && clientNow.includes("'aria-expanded': 'false'") && clientNow.includes("role: 'button', tabIndex: 0") && clientNow.includes("e.key === 'Enter' || e.key === ' '") && clientNow.includes('collapseButton'), 'quiz collapsed card must expand by click/keyboard without an expand button');
  assert(clientNow.includes('function amAutoMathText') && clientNow.includes('function amNormalizeEscapes') && !clientNow.includes('function autoMathRuns') && !clientNow.includes('CJK_SPLIT'), 'teaching client must use the shared bare-math helpers');
  assert(clientNow.includes('resetHostDrag') && clientNow.includes("new Event('dragend')") && clientNow.includes("e.stopPropagation(); resetHostDrag()"), 'quiz drop must reset the host drag overlay');
  const uiClientNow = fs.readFileSync(path.join(root, 'packages/rich-ui-next/lib/host/client.js'), 'utf8');
  assert(uiClientNow.includes('RuMarkdownText') && uiClientNow.includes('case"math"') && uiClientNow.includes('s.jsx(Re,{text:String(w.text'), 'rich-ui math rendering missing in table/text renderer');
  assert(clientNow.includes('quizAutoCollapseTurn') && clientNow.includes('QuizTurnTail') && clientNow.includes("'conversation.chat.turnTail'"), 'quiz auto-collapse on finished turns missing');
  assert(clientNow.includes('data-tch-quiz-card') && clientNow.includes('const collapseFooter = collapsed ? null :') && clientNow.includes("onClick: toggleCollapsed }, '收起')") && !clientNow.includes('展开'), 'collapsed quiz card must not render an expand button');
  assert(clientNow.includes("const isTeaching = activePreset === 'teaching';") && clientNow.includes("const mustRelease = !isTeaching || vis === 'off';"), 'timer dock avoidance must be scoped to teaching preset');
  assert(clientNow.includes("const mustRelease = !isTeaching || vis === 'off';") && clientNow.includes('releaseShell(frameRef.current)') && clientNow.includes('const releaseShell = (frame) =>') && clientNow.includes("const activeSessionId = typeof useSessions === 'function'"), 'timer dock must release the last styled frame when the overlay is unmounted or the session changes');
  assert(clientNow.includes('if (!visible) return null;') && clientNow.includes('if (last) releaseShell(last);') && clientNow.includes('cancelShellRelease()'), 'invisible timer must release dock through the animated shell path');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const saved = teach.saveFormAttachments([{ questionIndex: 0, question: 'q1', name: 'tiny.png', mime: 'image/png', dataUrl: 'data:image/png;base64,' + png }]);
  assert(Array.isArray(saved) && saved.length === 1, 'attachment save failed');
  assert(fs.existsSync(saved[0].path), 'saved attachment missing on disk');
  assert(path.resolve(saved[0].path).toLowerCase().startsWith(path.resolve(home).toLowerCase()), 'attachment escaped isolated home');
  // Form submit must deliver answer text AND real image blocks to the active agent,
  // whether the learner picked an option, filled blanks, or simply attached a photo.
  const routes = new Map();
  const delivered = [];
  const admittedCalls = [];
  const fakeAgent = { session: { id: 'sess-test' }, followup(msg) { delivered.push(msg); } };
  const statusHandlers = [];
  const cleanups = [];
  const scope = {
    effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup); return cleanup; },
    on(event, handler) { if (event === 'agent/status') statusHandlers.push(handler); return () => {}; },
    webServer: { register(route) { routes.set(route.path, route); return () => {}; } },
    agents: { get(id) { return id === 'sess-test' ? fakeAgent : null; } },
    sessions: { async flush() { return true; } },
    attachments: {
      async admitPromptContent(parts) {
        admittedCalls.push(parts);
        return parts.map((part, i) => ({ type: 'image', attachment: { id: 'att-' + i, mediaType: part.mediaType, name: part.name } }));
      },
    },
  };
  teach.apply({
    ...scope,
    effect(fn) { return fn(); },
    inject(_deps, fn) { fn(scope); },
  });
  // Concurrent/interleaved agents: each agent owns its own open interval.
  const realNow = Date.now;
  let fakeNow = 1000000;
  Date.now = () => fakeNow;
  const emitStatus = (payload) => { for (const handler of statusHandlers) handler(payload); };
  assert(statusHandlers.length > 0, 'agent/status handler was not registered');
  try {
    fs.rmSync(teach.timerPaths(teach.timerRoot()).busy, { force: true });
    emitStatus({ agentId: 'agent-a', status: 'running' });
    fakeNow = 2000000; emitStatus({ agentId: 'agent-b', status: 'running' });
    fakeNow = 3000000; emitStatus({ agentId: 'agent-a', status: 'idle' });
    fakeNow = 4000000;
    let busyNow = teach.getBusy(fakeNow);
    assert(busyNow.length === 1 && busyNow[0].start === 1000000 && busyNow[0].end === 4000000, 'agent A finishing must not close agent B interval: ' + JSON.stringify(busyNow));
    fakeNow = 5000000; emitStatus({ agentId: 'agent-b', status: 'idle' });
    busyNow = teach.getBusy(fakeNow);
    assert(busyNow.length === 1 && busyNow[0].start === 1000000 && busyNow[0].end === 5000000, 'both agent intervals must be persisted and merged: ' + JSON.stringify(busyNow));
    assert(teach.readBusy(teach.timerRoot(), fakeNow).length === 1, 'persisted busy file must not contain duplicate spans');
  } finally {
    Date.now = realNow;
    for (const cleanup of cleanups) { try { cleanup(); } catch {} }
  }
  const submitRoute = routes.get('/dsh-teaching/form-submit');
  assert(submitRoute && typeof submitRoute.handler === 'function', 'form-submit route not registered');
  async function postAnswer(payload) {
    const res = {
      statusCode: 0, headers: {}, body: '',
      setHeader(k, v) { this.headers[k] = v; },
      end(s) { this.body = s; },
    };
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = 'POST';
    req.headers = { 'content-type': 'application/json' };
    await submitRoute.handler(req, res);
    return { statusCode: res.statusCode, json: JSON.parse(res.body) };
  }
  const withImage = await postAnswer({
    sessionId: 'sess-test',
    text: '【表单作答】\n1. 选择题\n作答：选 B\n补充作答：因为条件收敛\n本题附有作答图片 1 张（请查看本条消息内嵌图片）。',
    attachments: [{ questionIndex: 1, question: 'q1', name: 'tiny.png', mime: 'image/png', dataUrl: 'data:image/png;base64,' + png }],
  });
  assert(withImage.statusCode === 200 && withImage.json.ok === true && withImage.json.delivered === true && withImage.json.persisted === true, 'form-submit with image failed: ' + withImage.json.error);
  assert(withImage.json.attachments && withImage.json.attachments.length === 1, 'form-submit saved attachment count');
  assert(admittedCalls.length === 1 && admittedCalls[0].length === 1, 'image bytes must be admitted through attachment store');
  assert(admittedCalls[0][0].type === 'image' && admittedCalls[0][0].mediaType === 'image/png' && admittedCalls[0][0].data === png && admittedCalls[0][0].name === 'tiny.png', 'admitted image payload mismatch');
  assert(delivered.length === 1 && delivered[0].role === 'user' && delivered[0].source.kind === 'teaching-form', 'form-submit did not deliver user message');
  assert(delivered[0].content[0].type === 'text' && delivered[0].content[0].text.includes('补充作答：因为条件收敛') && delivered[0].content[0].text.includes('已内嵌在本条消息中'), 'delivered text missing answer context');
  assert(delivered[0].content[1] && delivered[0].content[1].type === 'image' && delivered[0].content[1].attachment.id === 'att-0', 'delivered message missing image block');
  const textOnly = await postAnswer({ sessionId: 'sess-test', text: '【表单作答】\n1. 填空题\n作答：x(n)' });
  assert(textOnly.statusCode === 200 && textOnly.json.ok === true && textOnly.json.attachments.length === 0, 'text-only form-submit failed');
  assert(admittedCalls.length === 1, 'text-only submit must not call attachment store');
  assert(delivered.length === 2 && delivered[1].content.length === 1 && delivered[1].content[0].type === 'text' && delivered[1].content[0].text.includes('作答：x(n)'), 'text-only answer not delivered');
  const rich = await import('../packages/rich-content/index.js');
  assert(rich.PLUGIN_VERSION === '0.6.0', 'rich version mismatch');
  const ui = await import('../packages/rich-ui-next/lib/host/index.js');
  const spec = ui.parseRichSpec({ version: 1, nodes: [{ type: 'text', content: 'hello' }] });
  assert(spec && spec.nodes && spec.nodes.length === 1, 'rich-ui parse failed');
  console.log('CHILD_HOST_OK promptChars=' + prompt.length + ' attachment=' + saved[0].bytes + 'B');
  process.exit(0);
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert(pkg.name === 'dsh-teaching-preset', 'package name');
assert(pkg.version === '0.6.0', 'package version');
// DSH 0.4.1+ resolves preset plugins relative to the profile directory when bundle
// patches are merged. Every entry in the root patch must therefore be a stable
// package export, never a ./ relative path.
const rootPatch = fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8');
assert(!/^\s+name:\s*['\"]?\.\.?\//m.test(rootPatch), 'root cordis.patch.yml must not use relative plugin entry paths');
for (const entry of ['dsh-teaching-preset/rich-content', 'dsh-teaching-preset', 'dsh-teaching-preset/agent']) {
  assert(rootPatch.includes('name: ' + entry) || rootPatch.includes("name: '" + entry + "'"), 'root patch missing package export entry ' + entry);
}
assert(pkg.exports['./agent'] === './agent.js' && fs.existsSync(path.join(root, pkg.exports['./agent'])), 'agent export target missing');
assert(pkg.exports['./rich-content'] === './packages/rich-content/index.js' && fs.existsSync(path.join(root, pkg.exports['./rich-content'])), 'rich-content export target missing');
assert(pkg.exports['.'] === './index.js' && fs.existsSync(path.join(root, pkg.exports['.'])), 'root export target missing');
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
const um1 = teach.makeUserMessage({ content: [{ type: 'text', text: '【表单作答】测试' }], source: { kind: 'teaching-form', form: 'notice', summary: '表单作答（后台静默）' } });
const um2 = teach.makeUserMessage({ content: [{ type: 'text', text: 'x' }] });
assert(um1.role === 'user' && um1.source.kind === 'teaching-form' && um1.content[0].text.includes('测试'), 'makeUserMessage shape');
assert(typeof um1.id === 'string' && um1.id.length > 8 && um1.id !== um2.id, 'makeUserMessage fresh id');
assert(Object.isFrozen(um1) && Object.isFrozen(um1.content) && Object.isFrozen(um1.content[0]) && Object.isFrozen(um1.source), 'makeUserMessage deep frozen');
let frozenThrew = false; try { um1.source.kind = 'changed'; } catch (e) { frozenThrew = true; } assert(frozenThrew, 'frozen nested source must reject mutation');
assert(Array.isArray(teach.TOOL_DEFS) && teach.TOOL_DEFS.some(t => t.name === 'teach_timer_control'), 'teach_timer_control missing');
const agent = await import('../packages/teaching/agent.js');
assert(JSON.stringify(agent.inject) === JSON.stringify(['tools', 'systemPrompt']), 'teaching agent inject must include tools/systemPrompt');
const rich = await import('../packages/rich-content/index.js');
assert(rich.PLUGIN_NAME === 'dsh-teaching-preset/rich-content', 'rich name');
assert(rich.PLUGIN_VERSION === '0.6.0', 'rich version');
for (const lang of ['pills', 'ptable', 'otable', 'hero', 'callout', 'knowledge', 'svg', 'img', 'gallery']) assert(rich.FENCE_LANGS.includes(lang), 'rich fence missing ' + lang);
const ui = await import('../packages/rich-ui-next/lib/host/index.js');
assert(typeof ui.apply === 'function' && typeof ui.parseRichSpec === 'function', 'rich-ui host exports');
const spec = ui.parseRichSpec({ version: 1, nodes: [{ type: 'text', content: 'hello' }] });
assert(spec.nodes[0].content === 'hello', 'rich-ui parse failed');
let captured = null;
vm.runInNewContext(fs.readFileSync(path.join(root, 'client.js'), 'utf8'), { window: { __ModuleLoader__: { load(c) { captured = c; } } } });
assert(captured && captured.id === 'dsh-teaching-preset' && typeof captured.factory === 'function', 'root client module id/factory');
const clientSrc = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
assert(clientSrc.includes('k=Jd(t,t.slots'), 'rich-ui early fence registration missing from built bundle');
assert(clientSrc.includes('client module apply failed'), 'per-module apply isolation missing from built bundle');
let richClientConfig = null;
vm.runInNewContext(fs.readFileSync(path.join(root, 'packages/rich-content/client.js'), 'utf8'), { window: { __ModuleLoader__: { load(c) { richClientConfig = c; } } } });
const fakeReact = { createElement() { return null; }, useState() {}, useMemo() {}, useEffect() {} };
const richClient = richClientConfig.factory((id) => id === 'react' ? fakeReact : { MarkdownText() { return null; } });
function fakeEl(raw) { const set = new Set(); return { textContent: raw, closest(sel) { return null; }, classList: { contains(c) { return set.has(c); }, add(...cs) { for (const c of cs) set.add(c); } } }; }
const samples = ['**加粗**', '~~减淡~~', '*减小*', '### 加大', '## 加粗加大', '# 加粗更大'];
const expected = ['drc-emph-bold', 'drc-emph-dim', 'drc-emph-small', 'drc-emph-h3', 'drc-emph-h2', 'drc-emph-h1'];
const cells = samples.map(fakeEl); const plainCell = fakeEl('普通代码'); cells.push(plainCell);
const fakeRoot = { querySelectorAll(sel) { assert(sel === 'td code, th code', 'enhancer queries table cells'); return cells; } };
richClient.__test.enhanceTableEmphasis(fakeRoot);
for (let i = 0; i < samples.length; i++) {
  assert(cells[i].classList.contains('drc-emph') && cells[i].classList.contains(expected[i]), 'table emphasis class ' + samples[i]);
  assert(!cells[i].textContent.includes('*') && !cells[i].textContent.includes('~') && !cells[i].textContent.includes('#'), 'table emphasis strips markup ' + samples[i]);
}
assert(plainCell.textContent === '普通代码' && !plainCell.classList.contains('drc-emph'), 'plain code cell untouched');
const beforeText = cells[0].textContent; richClient.__test.enhanceTableEmphasis(fakeRoot); assert(cells[0].textContent === beforeText && cells.length === samples.length + 1, 'enhancer is idempotent');
assert(clientSrc.includes('raw.sendToAgent === false || raw.localOnly === true'), 'quiz default dual-mode marker missing');
assert(clientSrc.includes('本地自动判分：'), 'quiz grade summary marker missing');
assert(clientSrc.includes('老师已收到'), 'quiz delivery status missing');
assert(clientSrc.includes('tch-compose') && clientSrc.includes('AnswerComposer'), 'unified answer composer missing from built bundle');
assert(!clientSrc.includes('tch-drop-head') && !clientSrc.includes('tch-drop-add'), 'old dashed drop box should be removed from built bundle');
assert(clientSrc.includes('补充作答：') && clientSrc.includes('请查看本条消息内嵌图片'), 'supplementary text/image answer markers missing from built bundle');
assert(!/wrongbook|WRONG_KEY|addWrong|加入错题|已收录错题本/.test(clientSrc), 'wrongbook must be removed from built bundle');
assert(clientSrc.includes('expandCardProps') && clientSrc.includes("'aria-expanded': 'false'") && clientSrc.includes("const collapseFooter = collapsed ? null :") && clientSrc.includes('resetHostDrag') && clientSrc.includes("new Event('dragend')"), 'quiz collapse or host drag-reset missing from built bundle');
assert(!clientSrc.includes("getItem('dsh-teaching:timer-dock:v3')") && clientSrc.includes("getItem('dsh-teaching:timer-dock:v4')"), 'built bundle must use fresh v4 dock preference');
assert(clientSrc.includes('RuMarkdownText') && clientSrc.includes('case"math"') && clientSrc.includes('s.jsx(Re,{text:String(w.text'), 'built bundle missing rich-ui math rendering');
assert(clientSrc.includes('amAutoMathText') && clientSrc.includes('exports.__test={amAutoMathText'), 'built bundle missing rich-ui auto-math helper');
assert(!clientSrc.includes('function autoMathRuns') && !clientSrc.includes('CJK_SPLIT'), 'built bundle must drop the old teaching-only math parser');
assert(clientSrc.includes('case"bold":return s.jsx("strong",{children:s.jsx(Re,{text:c.value,entities:r,onEntity:n})},a);'), 'built bundle missing recursion for math inside bold');
assert(clientSrc.includes('quizAutoCollapseTurn') && clientSrc.includes('QuizTurnTail') && clientSrc.includes('conversation.chat.turnTail') && clientSrc.includes('data-tch-quiz-card'), 'built bundle missing quiz turn auto-collapse');
assert(clientSrc.includes("const isTeaching = activePreset === 'teaching';") && clientSrc.includes("const mustRelease = !isTeaching || vis === 'off';"), 'built bundle missing teaching-scoped timer dock avoidance');
assert(clientSrc.includes("const mustRelease = !isTeaching || vis === 'off';") && clientSrc.includes('releaseShell(frame)') && clientSrc.includes('cancelShellRelease()') && clientSrc.includes('data-tch-shell'), 'built bundle missing delayed timer dock release');
assert(clientSrc.includes('contain:layout paint style') && !clientSrc.includes('backdrop-filter:blur(30px)'), 'built bundle must drop the full-screen focus blur');
assert(fs.readFileSync(path.join(root, 'packages/rich-content/client.js'), 'utf8').includes('.ru-math:not(.ru-math-display) > div { display: inline;'), 'rich-content must inline rich-ui math wrappers');
const promptNow = fs.readFileSync(path.join(root, 'packages/rich-ui-next/prompt-rich-ui/prompt.md'), 'utf8');
assert(promptNow.includes('Math layout (textbook style)') && promptNow.includes('aligned/gathered'), 'rich-ui prompt must require textbook math layout');
assert(fs.readFileSync(path.join(root, 'packages/rich-content/index.js'), 'utf8').includes('公式排版按教材') && fs.readFileSync(path.join(root, 'packages/teaching/index.js'), 'utf8').includes('公式按教材排版'), 'teaching prompts must require textbook math layout');
const richContentNow = fs.readFileSync(path.join(root, 'packages/rich-content/client.js'), 'utf8');
assert(richContentNow.includes('.ru-math-display { display: block; max-width: 100%; margin: 10px 0; overflow-x: auto; overflow-y: hidden; }') && richContentNow.includes('.ru-math-display .katex-display { margin: 0; }'), 'rich-content must give display math its own block space');
const mathHelperOf = (s) => { const a = s.indexOf('const AM_GREEK ='); const b = s.indexOf('function MathText(props) {', a); return a >= 0 && b > a ? s.slice(a, b).replace(/\r\n/g, '\n') : ''; };
const teachingClientNow = fs.readFileSync(path.join(root, 'packages/teaching/client.js'), 'utf8');
assert(mathHelperOf(richContentNow) && mathHelperOf(teachingClientNow) === mathHelperOf(richContentNow), 'teaching and rich-content bare-math helpers must stay identical');
const richContentHostNow = fs.readFileSync(path.join(root, 'packages/rich-content/index.js'), 'utf8');
assert(teachingClientNow.includes('function quizContentHash(questions)') && teachingClientNow.includes('function quizStoreKey(sessionId, title, questions, instanceKey)') && teachingClientNow.includes("'dsh-teaching:quiz:v3:'") && teachingClientNow.includes('data-chat-flow-key') && !teachingClientNow.includes("'dsh-teaching:quiz:v1:'"), 'quiz storage key must include a content hash');
assert(teachingClientNow.includes('function imageRoomFor(images, reservations, qid)') && teachingClientNow.includes('重试发送') && teachingClientNow.includes('发送中…') && teachingClientNow.includes('整个表单最多上传 ') && teachingClientNow.includes('sendingRef'), 'answer form must enforce the whole-form image cap and allow retrying a failed send');
assert(teachingClientNow.includes('__test: { quizStoreKey, quizContentHash, stableTextHash, imageRoomFor, MAX_Q_IMAGES, MAX_FORM_IMAGES }'), 'teaching client must expose its pure helpers for behavior tests');
const serverImageCap = Number((fs.readFileSync(path.join(root, 'packages/teaching/index.js'), 'utf8').match(/MAX_FORM_IMAGES = (\d+)/) || [])[1]);
assert(Number((teachingClientNow.match(/const MAX_FORM_IMAGES = (\d+);/) || [])[1]) === 12 && serverImageCap === 12, 'client and server whole-form image caps must both be 12');
assert(!richContentHostNow.includes('export async function searchImages'), 'unused searchImages export must be removed');
const pkgNow = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert(['test-rich-content-client.mjs', 'test-rich-content-host.mjs', 'test-composed-host.mjs'].every((f) => pkgNow.scripts.test.includes(f)), 'npm test must run the previously orphaned rich-content and composed host tests');
const readmeNow = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
assert(readmeNow.includes('### 0.6.0 修复') && !/### 0\.[0-5]\.\d+/.test(readmeNow) && !readmeNow.includes('v0.4.2`') && !readmeNow.includes('v0.5.5`'), 'README must keep only the latest 0.6.0 update section');
const changelogNow = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
assert(changelogNow.includes('## 0.6.0') && changelogNow.includes('## 0.5.5') && changelogNow.includes('## 0.5.4') && changelogNow.includes('## 0.5.3') && changelogNow.includes('## 0.5.2') && changelogNow.includes('## 0.5.1') && changelogNow.includes('## 0.5.0'), 'CHANGELOG must retain history and add 0.6.0');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-teaching-verify-'));
try {
  const env = { ...process.env, DSH_TEACHING_VERIFY_CHILD: '1', USERPROFILE: tmp, HOME: tmp, APPDATA: path.join(tmp, 'AppData', 'Roaming'), LOCALAPPDATA: path.join(tmp, 'AppData', 'Local') };
  const r = run(node, [fileURLToPath(import.meta.url)], { env });
  console.log((r.stdout || '').trim());
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('VERIFY_V030_OK files=' + jsFiles.length + ' version=' + pkg.version);
