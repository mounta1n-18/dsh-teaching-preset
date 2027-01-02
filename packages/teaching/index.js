import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const name = 'teaching-preset';
// 共享核心。teach_* 工具与教学提示词在 agent.js（学习预设专属 scope）注册。
export const inject = [];

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const INIT_GUIDE_FILE = path.join(MODULE_DIR, '初次使用时必读.md');
const MAIN_DOC_FILE = '学习主文档.md';
const CONFIG_DIR = path.join(os.homedir(), '.dsh', 'teaching-preset');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');
const STANDALONE_TIMER_ROOT = path.join(CONFIG_DIR, 'standalone-timer');
// 学习数据独立于插件源码，默认落在用户主目录下；旧版本安装可继续通过 config.root 指向已有目录。
const DEFAULT_LEARNING_ROOT = path.join(os.homedir(), 'DSH-Learning');
const DEFAULT_PROFILE = { grade: '', major: '', school: '', level: '', crossNeeds: '' };
const TIMER_VISIBILITY = ['always', 'teaching', 'off'];
const DEFAULT_SETTINGS = { timerVisibility: 'teaching', activeSubjectId: null };

function normalizeSettings(raw) {
  const out = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  if (!TIMER_VISIBILITY.includes(out.timerVisibility)) out.timerVisibility = DEFAULT_SETTINGS.timerVisibility;
  out.activeSubjectId = typeof out.activeSubjectId === 'string' && out.activeSubjectId ? out.activeSubjectId : null;
  return out;
}
function stripBom(text) { return String(text || '').replace(/^\uFEFF/, ''); }

function readConfig() {
  try {
    const raw = JSON.parse(stripBom(fs.readFileSync(CONFIG_FILE, 'utf8')));
    if (!raw || typeof raw !== 'object') return { root: null, initializedAt: null, profile: { ...DEFAULT_PROFILE }, settings: { ...DEFAULT_SETTINGS } };
    const root = typeof raw.root === 'string' && raw.root ? raw.root : null;
    return { root, initializedAt: raw.initializedAt || null, profile: { ...DEFAULT_PROFILE, ...(raw.profile || {}) }, settings: normalizeSettings(raw.settings) };
  } catch {
    return { root: null, initializedAt: null, profile: { ...DEFAULT_PROFILE }, settings: { ...DEFAULT_SETTINGS } };
  }
}

function writeConfig(next) {
  const cur = readConfig();
  const patch = next && typeof next === 'object' ? next : {};
  const out = {
    root: patch.root !== undefined ? patch.root : cur.root,
    initializedAt: patch.initializedAt !== undefined ? patch.initializedAt : (cur.initializedAt || null),
    profile: { ...DEFAULT_PROFILE, ...(cur.profile || {}), ...(patch.profile || {}) },
    settings: normalizeSettings({ ...(cur.settings || {}), ...(patch.settings || {}) }),
  };
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(out, null, 2), 'utf8');
  return out;
}

function isInitialized() {
  const cfg = readConfig();
  return Boolean(cfg.root && !isInsidePluginDir(cfg.root) && fs.existsSync(cfg.root) && fs.existsSync(path.join(cfg.root, 'subjects.json')));
}

function safeMkdir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function readJson(file, fallback) {
  try { return JSON.parse(stripBom(fs.readFileSync(file, 'utf8'))); } catch { return fallback; }
}
function writeJson(file, value) {
  safeMkdir(path.dirname(file));
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}
function isoNow() { return new Date().toISOString(); }
function cleanText(value, max = 4000) {
  return String(value == null ? '' : value).replace(/\r\n/g, '\n').slice(0, max);
}

function mainDoc(cfg) {
  const p = cfg.profile || DEFAULT_PROFILE;
  const cross = Array.isArray(p.crossNeeds) ? p.crossNeeds.filter(Boolean).join('；') : (p.crossNeeds || '无');
  return [
    '# 学习主文档',
    '',
    '> 由学习模式插件维护；保持简洁，只写跨学科共享的长期信息。',
    '',
    '## 学生画像',
    '- 学校：' + (p.school || '待确认'),
    '- 专业：' + (p.major || '待确认'),
    '- 年级：' + (p.grade || '待确认'),
    '- 成绩/自评水平：' + (p.level || '待确认'),
    '- 跨学科要求：' + (cross || '无'),
    '',
    '## 目录索引',
    '- 学科目录（代码可读）：subjects.json',
    '- 跨学科公告箱：_inbox/（文件名 del-YY-MM-DD-HH-MM.md，过期自动清理）',
    '- 学习计时与历史：_timer/（state.json / history.jsonl / busy.json）',
    '- 工作文档：_work/',
    '- 各学科：<学期>/<学科>/memory.md',
    '',
    '## 维护约定',
    '- 每个学科一份记忆，记录学科情况、学习进度与备注；不要把全部细节堆进本文件。',
    '- 跨学科即时公告写到 _inbox/，写明截止时间；过期后由发现它的 agent 调用 teach_notice 清理。',
    '- 学习目录与计时器由学习模式插件提供工具与界面，agent 通过 teach_* 工具读写。',
    ''
  ].join('\n');
}

function subjectsFile(root) { return path.join(root, 'subjects.json'); }
function readCatalog(root) {
  const data = readJson(subjectsFile(root), null);
  if (!data || !Array.isArray(data.subjects)) return { version: 1, updatedAt: isoNow(), subjects: [] };
  return data;
}
function writeCatalog(root, catalog) {
  catalog.version = 1;
  catalog.updatedAt = isoNow();
  writeJson(subjectsFile(root), catalog);
}
function sanitizePart(value) {
  return String(value == null ? '' : value).trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.+$/g, '').slice(0, 80) || '未命名';
}
function subjectIdOf(name, term) {
  let h = 2166136261;
  const s = String(term) + '|' + String(name);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'subj-' + (h >>> 0).toString(36);
}
function normalizeTextbook(input) {
  if (!input) return null;
  if (typeof input === 'string') return { title: cleanText(input, 200), author: '', edition: '', publisher: '', year: '', tocUrl: '', cover: '', verified: false };
  if (typeof input !== 'object') return null;
  const out = {
    title: cleanText(input.title || input.name, 200), author: cleanText(input.author, 160), edition: cleanText(input.edition || input.version, 100),
    publisher: cleanText(input.publisher, 120), year: cleanText(input.year, 20), tocUrl: cleanText(input.tocUrl || input.source || input.url, 500), cover: cleanText(input.cover || input.coverUrl || input.coverImage, 500), verified: Boolean(input.verified),
  };
  if (!out.title && !out.author) return null;
  return out;
}
function positiveMinutes(value, max) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(1, Math.round(n))) : 0;
}
function normalizeTimetable(input) {
  let arr = input;
  if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch { arr = String(arr).split(/\n+/); } }
  if (!Array.isArray(arr)) return [];
  return arr.map((it, i) => {
    if (typeof it === 'string') return { id: 'p' + (i + 1), date: '', chapter: '', title: cleanText(it, 200), target: '', minutes: 0, quizMinutes: 0, advancedQuizMinutes: 0, done: false, doneAt: '' };
    if (!it || typeof it !== 'object') return null;
    return {
      id: cleanText(it.id || ('p' + (i + 1)), 40), date: cleanText(it.date || it.day || it.range, 60), chapter: cleanText(it.chapter || '', 80),
      title: cleanText(it.title || it.topic || it.content || '', 200), target: cleanText(it.target || it.goal || it.task || '', 240),
      minutes: positiveMinutes(it.minutes ?? it.durationMinutes ?? it.estimatedMinutes, 600),
      quizMinutes: positiveMinutes(it.quizMinutes ?? it.quizDurationMinutes ?? it.testMinutes, 180),
      advancedQuizMinutes: positiveMinutes(it.advancedQuizMinutes ?? it.advancedQuizDurationMinutes ?? it.examQuizMinutes, 180),
      done: Boolean(it.done), doneAt: it.doneAt ? cleanText(it.doneAt, 40) : '',
    };
  }).filter(Boolean).slice(0, 200);
}
function normalizeExamPapers(input) {
  let arr = input;
  if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch { arr = String(arr).split(/\n+/); } }
  if (!Array.isArray(arr)) return [];
  return arr.map((it, i) => {
    if (typeof it === 'string') return { id: 'paper' + (i + 1), title: cleanText(it, 200), school: '', course: '', year: '', source: '', url: '', verified: false, notes: '' };
    if (!it || typeof it !== 'object') return null;
    return {
      id: cleanText(it.id || ('paper' + (i + 1)), 40), title: cleanText(it.title || it.name, 200), school: cleanText(it.school, 120),
      course: cleanText(it.course || it.subject, 120), year: cleanText(it.year || it.term, 40), source: cleanText(it.source || it.publisher, 160),
      url: cleanText(it.url || it.link, 500), verified: Boolean(it.verified), notes: cleanText(it.notes, 300),
    };
  }).filter(Boolean).slice(0, 100);
}
function timetableChapter(it) {
  return String((it && (it.chapter || it.title)) || '').trim();
}
function timetableIdentity(it) {
  return (String((it && it.chapter) || '').trim() + '\u0000' + String((it && it.title) || '').trim()).replace(/^\u0000|\u0000$/g, '');
}
function preserveTimetableDone(previous, next) {
  const doneAtByKey = new Map();
  for (const it of Array.isArray(previous) ? previous : []) if (it && it.done) doneAtByKey.set(timetableIdentity(it), it.doneAt || '');
  for (const it of next) {
    const key = timetableIdentity(it);
    if (key && doneAtByKey.has(key)) { it.done = true; if (!it.doneAt) it.doneAt = doneAtByKey.get(key) || ''; }
  }
  return next;
}
function subjectProgress(subject) {
  const timetable = Array.isArray(subject.timetable) ? subject.timetable : [];
  const planned = new Map();
  for (const it of timetable) {
    if (!it) continue;
    const chapter = timetableChapter(it);
    if (!chapter) continue;
    const group = planned.get(chapter) || { total: 0, done: 0 };
    group.total += 1;
    if (it.done) group.done += 1;
    planned.set(chapter, group);
  }
  const doneFromPlan = Array.from(planned.entries()).filter(([, g]) => g.total > 0 && g.done === g.total).map(([chapter]) => chapter);
  const completed = Array.from(new Set([...(Array.isArray(subject.completedChapters) ? subject.completedChapters : []), ...doneFromPlan].map((x) => String(x).trim()).filter(Boolean)));
  const declaredTotal = Number.isFinite(Number(subject.totalChapters)) && Number(subject.totalChapters) > 0 ? Math.floor(Number(subject.totalChapters)) : 0;
  const externalCompleted = completed.filter((chapter) => !planned.has(chapter)).length;
  const total = Math.max(declaredTotal, planned.size + externalCompleted);
  const percent = total > 0 ? Math.min(100, Math.round((completed.length / total) * 100)) : 0;
  const nextItem = timetable.find((it) => it && !it.done) || null;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = timetable.filter((it) => it && !it.done && it.date && /^\d{4}-\d{2}-\d{2}/.test(it.date) && it.date.slice(0, 10) < today);
  const remaining = timetable.filter((it) => it && !it.done);
  const sumMin = (key) => remaining.reduce((n, it) => n + (Number(it[key]) > 0 ? Number(it[key]) : 0), 0);
  const quizMinutes = sumMin('quizMinutes');
  const advancedQuizMinutes = sumMin('advancedQuizMinutes');
  return {
    total, completedCount: completed.length, completedChapters: completed, percent,
    currentChapter: subject.currentChapter || (nextItem && (nextItem.chapter || nextItem.title)) || '',
    nextItem, overdueCount: overdue.length, remainingCount: remaining.length,
    remainingMinutes: sumMin('minutes'), quizMinutes, advancedQuizMinutes, totalQuizMinutes: quizMinutes + advancedQuizMinutes,
    missingTimeCount: remaining.filter((it) => !(Number(it.minutes) > 0) || !(Number(it.quizMinutes) > 0) || !(Number(it.advancedQuizMinutes) > 0)).length,
  };
}
function workloadSummary(catalog) {
  const subjects = (catalog && Array.isArray(catalog.subjects) ? catalog.subjects : []).map((s) => {
    const p = subjectProgress(s);
    return { id: s.id, name: s.name, term: s.term || '', examDate: s.examDate || '', importance: s.importance || '', difficulty: s.difficulty || '', remainingCount: p.remainingCount, remainingMinutes: p.remainingMinutes, quizMinutes: p.quizMinutes, advancedQuizMinutes: p.advancedQuizMinutes, totalQuizMinutes: p.totalQuizMinutes, missingTimeCount: p.missingTimeCount, overdueCount: p.overdueCount, nextItem: p.nextItem };
  });
  const overdueTotal = subjects.reduce((n, x) => n + x.overdueCount, 0);
  const backloggedSubjects = subjects.filter((x) => x.overdueCount > 0).length;
  const totalRemainingMinutes = subjects.reduce((n, x) => n + x.remainingMinutes + x.totalQuizMinutes, 0);
  const overloaded = backloggedSubjects >= 2 || overdueTotal >= 4;
  return { subjects, backloggedSubjects, overdueTotal, totalRemainingMinutes, overloaded, suggestedCaps: overloaded ? { minutes: 20, quizMinutes: 5, advancedQuizMinutes: 10, minMinutes: 2 } : null };
}
function syncSubjectMemory(root, subject) {
  const file = path.join(root, subject.memory);
  safeMkdir(path.dirname(file));
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ('# 学科记忆：' + subject.name + '\n');
  const tb = subject.textbook;
  const papers = Array.isArray(subject.examPapers) ? subject.examPapers : [];
  const p = subjectProgress(subject);
  const plan = Array.isArray(subject.timetable) ? subject.timetable : [];
  const lines = [
    '## 学习时间表与进度',
    '<!-- teaching-progress:start -->',
    '- 教材：' + (tb && tb.title ? ('《' + tb.title + '》' + (tb.author ? (' · ' + tb.author) : '') + (tb.edition ? (' · ' + tb.edition) : '') + (tb.tocUrl ? (' · ' + tb.tocUrl) : '')) : '待确认'),
    '- 历年题：' + (papers.length ? (papers.length + ' 份参考（' + papers.map((x) => [x.school, x.title].filter(Boolean).join(' · ')).filter(Boolean).slice(0, 4).join('；') + '）') : '待补充'),
    '- 进度：' + (p.currentChapter || '未开始') + '（已完成 ' + p.completedCount + '/' + (p.total || '?') + '，' + p.percent + '%）' + (p.completedChapters.length ? ('；已完成章节：' + p.completedChapters.join('、')) : ''),
    '',
  ];
  if (plan.length) {
    lines.push('| 日期 | 章节 | 学习内容 | 目标 | 学习(min) | 初测倒计时(min) | 进阶小考倒计时(min) | 状态 |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const it of plan) lines.push('| ' + [it.date || '-', it.chapter || '-', it.title || '-', it.target || '-', it.minutes ? String(it.minutes) : '-', it.quizMinutes ? String(it.quizMinutes) : '-', it.advancedQuizMinutes ? String(it.advancedQuizMinutes) : '-', it.done ? '已完成' : '待完成'].join(' | ') + ' |');
  } else lines.push('- 学习时间表：待根据教材目录制定');
  lines.push('<!-- teaching-progress:end -->');
  const block = lines.join('\n');
  if (text.includes('<!-- teaching-progress:start -->') && text.includes('<!-- teaching-progress:end -->')) {
    text = text.replace(/## 学习时间表与进度[\s\S]*?<!-- teaching-progress:start -->[\s\S]*?<!-- teaching-progress:end -->/, block);
  } else text = text.trimEnd() + '\n\n' + block + '\n';
  fs.writeFileSync(file, text, 'utf8');
}
function activeSubject(cfg, catalog) {
  const list = catalog && Array.isArray(catalog.subjects) ? catalog.subjects : [];
  const wanted = cfg && cfg.settings ? cfg.settings.activeSubjectId : null;
  return (wanted && list.find((s) => s.id === wanted)) || list[list.length - 1] || null;
}
function studyProgressText() {
  try {
    const cfg = readConfig();
    if (!isInitialized()) return '';
    const catalog = readCatalog(cfg.root);
    const subject = activeSubject(cfg, catalog);
    if (!subject) return '';
    const p = subjectProgress(subject);
    const tb = subject.textbook;
    const papers = Array.isArray(subject.examPapers) ? subject.examPapers : [];
    const plan = Array.isArray(subject.timetable) ? subject.timetable : [];
    const upcoming = plan.filter((it) => it && !it.done).slice(0, 6);
    const workload = workloadSummary(catalog);
    const m = (v) => (Number(v) > 0 ? v + 'm' : '未定');
    const d = new Date();
    const today = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    const planLine = (it) => (it.date ? it.date + ' ' : '') + (it.chapter ? '[' + it.chapter + '] ' : '') + (it.title || '') + '｜学' + m(it.minutes) + ' 初测' + m(it.quizMinutes) + ' 进阶' + m(it.advancedQuizMinutes) + (it.date && /^\d{4}-\d{2}-\d{2}/.test(it.date) && it.date.slice(0, 10) < today ? ' [逾期]' : '');
    const others = workload.subjects.filter((s) => s.id !== subject.id).slice(0, 8).map((s) => s.name + '（' + (s.term || '未分学期') + '，考试' + (s.examDate || '待确认') + '，未完成' + s.remainingCount + '项/学' + s.remainingMinutes + 'm/题' + s.totalQuizMinutes + 'm' + (s.overdueCount ? '/逾期' + s.overdueCount + '项' : '') + '）').join('；');
    return [
      '【学习进度·系统自动附上，不是用户的新指令】',
      '日期：' + today + '｜当前学科：' + subject.name + '（' + subject.term + '）｜考试 ' + (subject.examDate || '待确认') + '｜难度 ' + (subject.difficulty || '待确认') + '｜重要性 ' + (subject.importance || '待确认'),
      '教材：' + (tb && tb.title ? '《' + tb.title + '》 ' + [tb.author, tb.edition].filter(Boolean).join(' ') : '未确认') + '｜历年题：' + papers.length + ' 份',
      '进度：' + (p.currentChapter || '未开始') + '｜已完成 ' + p.completedCount + '/' + (p.total || '?') + '（' + p.percent + '%）｜本学科未完成 ' + p.remainingCount + ' 项：学习 ' + p.remainingMinutes + 'm，初测 ' + p.quizMinutes + 'm，进阶 ' + p.advancedQuizMinutes + 'm' + (p.missingTimeCount ? '｜缺时长 ' + p.missingTimeCount + ' 项' : '') + (p.overdueCount ? '｜逾期 ' + p.overdueCount + ' 项' : ''),
      '接下来的节点：' + (upcoming.length ? upcoming.map(planLine).join('；') : '未排时间表'),
      '其它学科：' + (others || '无') + '｜全目录未完成总时长 ' + workload.totalRemainingMinutes + 'm，逾期 ' + workload.overdueTotal + ' 项',
      workload.overloaded ? '积压：过多（逾期学科 ' + workload.backloggedSubjects + ' 门，逾期任务 ' + workload.overdueTotal + ' 项）→ 按规则先压缩并写回。' : '积压：正常。',
    ].join('\n');
  } catch { return ''; }
}
function insideRoot(root, target) {
  const rel = path.relative(path.resolve(root), path.resolve(target));
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}
function isInsidePluginDir(target) {
  const rel = path.relative(path.resolve(MODULE_DIR), path.resolve(target));
  return rel === '' || (rel && !rel.startsWith('..') && !path.isAbsolute(rel));
}
function initWorkspace(args) {
  const input = args && typeof args.root === 'string' ? args.root.trim() : '';
  const root = input ? path.resolve(input) : DEFAULT_LEARNING_ROOT;
  // 学习数据永不能写进插件源码（README、subjects.json、计时记录都会随包泄露）。
  if (isInsidePluginDir(root)) throw new Error('学习目录不能位于插件源码目录内；请省略 root 使用默认目录，或换一个独立目录');
  safeMkdir(root);
  for (const dir of ['_inbox', '_timer', '_work']) safeMkdir(path.join(root, dir));
  const cfg = readConfig();
  const next = { root, initializedAt: cfg.initializedAt || isoNow(), profile: { ...DEFAULT_PROFILE, ...(cfg.profile || {}) } };
  for (const key of Object.keys(DEFAULT_PROFILE)) {
    if (args[key] !== undefined) next.profile[key] = Array.isArray(args[key]) ? args[key].join('；') : cleanText(args[key], 1000);
  }
  writeConfig(next);
  if (!fs.existsSync(subjectsFile(root))) writeCatalog(root, { version: 1, updatedAt: isoNow(), subjects: [] });
  const docPath = path.join(root, MAIN_DOC_FILE);
  fs.writeFileSync(docPath, mainDoc(next), 'utf8');
  migrateStandaloneTimer(root);
  return { ok: true, initialized: true, root, profile: next.profile, readme: docPath, catalog: path.join(root, 'subjects.json') };
}

function migrateStandaloneTimer(root) {
  try {
  if (path.resolve(root) === path.resolve(STANDALONE_TIMER_ROOT)) return;
    const src = timerPaths(STANDALONE_TIMER_ROOT);
    const dst = timerPaths(root);
    let moved = false;
    for (const key of ['state', 'history', 'busy']) {
      if (fs.existsSync(src[key]) && !fs.existsSync(dst[key])) {
        safeMkdir(dst.dir);
        fs.copyFileSync(src[key], dst[key]);
        moved = true;
      }
    }
    if (moved) fs.rmSync(STANDALONE_TIMER_ROOT, { recursive: true, force: true });
  } catch {}
}

function subjectAction(args) {
  const cfg = readConfig();
  if (!cfg.root) throw new Error('学习目录尚未初始化，请先调用 teach_init');
  const root = cfg.root;
  const catalog = readCatalog(root);
  const action = args.action || 'list';
  if (action === 'list') {
    return { ok: true, root, updatedAt: catalog.updatedAt, subjects: catalog.subjects };
  }
  if (action === 'add') {
    const name = cleanText(args.name, 80).trim();
    const term = cleanText(args.term, 40).trim() || '未分学期';
    if (!name) throw new Error('缺少学科名称 name');
    const existing = catalog.subjects.find((s) => s.name === name && s.term === term);
    if (existing) return { ok: true, duplicate: true, subject: existing, subjects: catalog.subjects };
    const folder = path.join(sanitizePart(term), sanitizePart(name));
    const memoryRel = path.join(folder, 'memory.md').replace(/\\/g, '/');
    const id = subjectIdOf(name, term);
    const now = isoNow();
    const subject = { id, name, term, folder: folder.replace(/\\/g, '/'), memory: memoryRel, importance: cleanText(args.importance, 100), difficulty: cleanText(args.difficulty, 100), examDate: cleanText(args.examDate, 60), notes: cleanText(args.notes, 500), textbook: normalizeTextbook(args.textbook), examPapers: normalizeExamPapers(args.examPapers), timetable: normalizeTimetable(args.timetable), totalChapters: Number.isFinite(Number(args.totalChapters)) ? Math.max(0, Math.floor(Number(args.totalChapters))) : 0, completedChapters: Array.isArray(args.completedChapters) ? args.completedChapters.map((x) => cleanText(x, 80)).filter(Boolean) : [], currentChapter: cleanText(args.currentChapter, 120), createdAt: now, updatedAt: now };
    const memDir = path.join(root, folder);
    safeMkdir(memDir);
    const memFile = path.join(root, memoryRel);
    if (!fs.existsSync(memFile)) {
      fs.writeFileSync(memFile, ['# 学科记忆：' + name, '', '- 学期：' + term, '- 重要度：' + (subject.importance || '待确认'), '- 主观难度：' + (subject.difficulty || '待确认'), '- 考试时间：' + (subject.examDate || '待确认'), '', '## 学科情况', '', '## 学习进度', '', '## 备注', ''].join('\n'), 'utf8');
    }
    subject.progress = subjectProgress(subject);
    syncSubjectMemory(root, subject);
    catalog.subjects.push(subject);
    writeCatalog(root, catalog);
    writeConfig({ settings: { activeSubjectId: id } });
    return { ok: true, subject, subjects: catalog.subjects };
  }
  if (action === 'update') {
    const subject = catalog.subjects.find((s) => s.id === args.id || s.id === args.subjectId || s.name === args.name || s.name === args.subjectId);
    if (!subject) throw new Error('未找到学科：' + (args.id || args.subjectId || args.name || ''));
    for (const key of ['name', 'term', 'importance', 'difficulty', 'examDate', 'notes', 'currentChapter']) {
      if (args[key] !== undefined) subject[key] = cleanText(args[key], key === 'notes' ? 1000 : (key === 'currentChapter' ? 120 : 100));
    }
    if (args.textbook !== undefined) subject.textbook = normalizeTextbook(args.textbook);
    if (args.examPapers !== undefined) subject.examPapers = normalizeExamPapers(args.examPapers);
    if (args.timetable !== undefined) subject.timetable = preserveTimetableDone(subject.timetable, normalizeTimetable(args.timetable));
    if (args.totalChapters !== undefined) subject.totalChapters = Number.isFinite(Number(args.totalChapters)) ? Math.max(0, Math.floor(Number(args.totalChapters))) : subject.totalChapters;
    if (Array.isArray(args.completedChapters)) subject.completedChapters = args.completedChapters.map((x) => cleanText(x, 80)).filter(Boolean);
    subject.updatedAt = isoNow();
    subject.progress = subjectProgress(subject);
    syncSubjectMemory(root, subject);
    writeCatalog(root, catalog);
    return { ok: true, subject, progress: subject.progress, subjects: catalog.subjects };
  }
  if (action === 'focus') {
    const subject = catalog.subjects.find((s) => s.id === args.id || s.id === args.subjectId || s.name === args.id || s.name === args.subjectId || s.name === args.name);
    if (!subject) throw new Error('未找到学科：' + (args.id || args.subjectId || args.name || ''));
    writeConfig({ settings: { activeSubjectId: subject.id } });
    return { ok: true, active: subject, subject, progress: subjectProgress(subject) };
  }
  if (action === 'remove') {
    const index = catalog.subjects.findIndex((s) => s.id === args.id || s.id === args.subjectId || s.name === args.name || s.name === args.subjectId);
    if (index < 0) throw new Error('未找到学科：' + (args.id || args.subjectId || args.name || ''));
    const removed = catalog.subjects.splice(index, 1)[0];
    writeCatalog(root, catalog);
    return { ok: true, removed, note: '已从目录移除，磁盘上的学科文件夹保留未删', subjects: catalog.subjects };
  }
  throw new Error('未知 action：' + action);
}

function memoryAction(args) {
  const cfg = readConfig();
  if (!cfg.root) throw new Error('学习目录尚未初始化');
  const catalog = readCatalog(cfg.root);
  const subject = catalog.subjects.find((s) => s.id === args.subjectId || s.name === args.subjectId || s.name === args.name);
  if (!subject) throw new Error('未找到学科：' + (args.subjectId || args.name || '') + '，请先 teach_subjects list');
  const file = path.join(cfg.root, subject.memory);
  if (!insideRoot(cfg.root, file)) throw new Error('非法的学科记忆路径');
  if (cfg.settings.activeSubjectId !== subject.id) writeConfig({ settings: { activeSubjectId: subject.id } });
  const action = args.action || 'read';
  if (action === 'read') {
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    return { ok: true, subject: { id: subject.id, name: subject.name, term: subject.term }, file, text };
  }
  if (action === 'write') {
    safeMkdir(path.dirname(file));
    fs.writeFileSync(file, cleanText(args.text, 60000), 'utf8');
  } else if (action === 'append') {
    const text = cleanText(args.text, 20000);
    if (!text.trim()) throw new Error('append 需要非空 text');
    const stamp = new Date().toLocaleString('zh-CN', { hour12: false });
    safeMkdir(path.dirname(file));
    fs.appendFileSync(file, '\n### ' + stamp + '\n\n' + text.trim() + '\n', 'utf8');
  } else throw new Error('未知 action：' + action);
  subject.updatedAt = isoNow();
  writeCatalog(cfg.root, catalog);
  return { ok: true, subject: { id: subject.id, name: subject.name, term: subject.term }, file, text: fs.readFileSync(file, 'utf8') };
}

function pad2(n) { return String(n).padStart(2, '0'); }
function noticeName(expiry) {
  return 'del-' + pad2(expiry.getFullYear() % 100) + '-' + pad2(expiry.getMonth() + 1) + '-' + pad2(expiry.getDate()) + '-' + pad2(expiry.getHours()) + '-' + pad2(expiry.getMinutes()) + '.md';
}
function parseNoticeExpiry(name) {
  const m = /^del-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})(?:-\d+)?\.md$/.exec(name);
  if (!m) return null;
  return new Date(2000 + Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), 59, 999);
}
function noticeAction(args) {
  const cfg = readConfig();
  if (!cfg.root) throw new Error('学习目录尚未初始化');
  const dir = path.join(cfg.root, '_inbox');
  safeMkdir(dir);
  const action = args.action || 'list';
  const files = fs.readdirSync(dir).filter((f) => /^del-/.test(f) && f.endsWith('.md'));
  const now = Date.now();
  const removed = [];
  const active = [];
  for (const file of files) {
    const expiry = parseNoticeExpiry(file);
    const full = path.join(dir, file);
    if (expiry && expiry.getTime() <= now) { try { fs.unlinkSync(full); removed.push(file); } catch {} continue; }
    if (action === 'list' || action === 'clean') {
      let content = '';
      try { content = fs.readFileSync(full, 'utf8'); } catch {}
      active.push({ file, expiresAt: expiry ? expiry.toISOString() : null, content });
    }
  }
  if (action === 'clean' || action === 'list') return { ok: true, removed, notices: active };
  if (action === 'post') {
    const message = cleanText(args.message, 6000).trim();
    if (!message) throw new Error('post 需要 message');
    let expiry = args.expiresAt ? new Date(args.expiresAt) : null;
    if (!expiry || Number.isNaN(expiry.getTime())) {
      const ttl = Number.isFinite(Number(args.ttlHours)) ? Number(args.ttlHours) : 24;
      expiry = new Date(Date.now() + Math.max(0.05, ttl) * 3600000);
    }
    if (expiry.getTime() <= Date.now()) throw new Error('过期时间必须晚于当前时间');
    let file = noticeName(expiry);
    let n = 2;
    while (fs.existsSync(path.join(dir, file))) { file = noticeName(expiry).replace(/\.md$/, '-' + n + '.md'); n += 1; }
    const header = ['---', 'from: ' + (args.from || 'teacher'), 'to: ' + (args.to || 'all'), 'expires: ' + expiry.toISOString(), 'created: ' + isoNow(), '---', '', message, ''].join('\n');
    fs.writeFileSync(path.join(dir, file), header, 'utf8');
    return { ok: true, file, expiresAt: expiry.toISOString(), removed, notices: active };
  }
  throw new Error('未知 action：' + action);
}

function timerPaths(root) {
  return { dir: path.join(root, '_timer'), state: path.join(root, '_timer', 'state.json'), history: path.join(root, '_timer', 'history.jsonl'), busy: path.join(root, '_timer', 'busy.json') };
}
function timerRoot() {
  const cfg = readConfig();
  if (cfg.root && fs.existsSync(path.join(cfg.root, 'subjects.json'))) return cfg.root;
  return STANDALONE_TIMER_ROOT;
}
function timerSubjectName(root, subjectId) {
  if (!subjectId) return '';
  const catalog = readCatalog(root);
  const s = catalog.subjects.find((x) => x.id === subjectId);
  return s ? s.name : '';
}
function defaultTimer() {
  return { mode: 'stopwatch', status: 'idle', targetMs: 25 * 60000, elapsedMs: 0, recordedMs: 0, startedAt: null, subjectId: null, subjectName: '', excludeAgent: false, overtime: false, pendingAutoStart: null, lastAutoStartToken: null, lastAutoStartAt: null };
}
function readBusy(root, now) {
  const paths = timerPaths(root);
  const data = readJson(paths.busy, { intervals: [] });
  let intervals = Array.isArray(data.intervals) ? data.intervals : [];
  intervals = intervals.filter((b) => b && Number.isFinite(b.start) && now - b.start < 16 * 86400000);
  return intervals;
}
function mergeIntervals(intervals) {
  const clean = [];
  for (const b of Array.isArray(intervals) ? intervals : []) {
    if (b && Number.isFinite(b.start) && Number.isFinite(b.end) && b.end > b.start) clean.push({ start: b.start, end: b.end });
  }
  clean.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged = [];
  for (const b of clean) {
    const last = merged[merged.length - 1];
    if (last && b.start <= last.end) { if (b.end > last.end) last.end = b.end; }
    else merged.push(b);
  }
  return merged;
}
function overlapMs(start, end, intervals) {
  let total = 0;
  for (const b of mergeIntervals(intervals)) {
    const s = Math.max(start, b.start);
    const e = Math.min(end, b.end);
    if (e > s) total += e - s;
  }
  return total;
}
function computeElapsed(state, now, busy) {
  let elapsed = Number(state.elapsedMs) || 0;
  if (state.status === 'running' && state.startedAt) {
    let delta = Math.max(0, now - state.startedAt);
    if (state.excludeAgent) delta -= overlapMs(state.startedAt, now, busy);
    elapsed += Math.max(0, delta);
  }
  return Math.max(0, Math.round(elapsed));
}
function appendHistory(root, state, start, end, durationMs) {
  if (!(durationMs > 0)) return;
  const paths = timerPaths(root);
  safeMkdir(paths.dir);
  const entry = { id: start + '-' + Math.random().toString(36).slice(2, 8), subjectId: state.subjectId || null, subjectName: state.subjectName || timerSubjectName(root, state.subjectId), mode: state.mode, start, end, durationMs: Math.round(durationMs) };
  fs.appendFileSync(paths.history, JSON.stringify(entry) + '\n', 'utf8');
}
function finalizeTimer(root, state, now, busy, reason) {
  if (state.status !== 'running' || !state.startedAt) return state;
  const total = computeElapsed(state, now, busy);
  const recorded = Number(state.recordedMs) || 0;
  const delta = total - recorded;
  appendHistory(root, state, state.startedAt, now, delta);
  state.elapsedMs = total;
  state.recordedMs = total;
  state.startedAt = null;
  state.status = 'paused';
  state.lastReason = reason || 'paused';
  return state;
}
function readTimer(root) {
  const paths = timerPaths(root);
  const raw = readJson(paths.state, null);
  return { ...defaultTimer(), ...(raw && typeof raw === 'object' ? raw : {}) };
}
function writeTimer(root, state) {
  const paths = timerPaths(root);
  safeMkdir(paths.dir);
  writeJson(paths.state, state);
}
function publicTimer(root, state, now, busy) {
  const elapsedMs = computeElapsed(state, now, busy);
  const remainingMs = state.mode === 'countdown' ? Math.max(0, (Number(state.targetMs) || 0) - elapsedMs) : null;
  const overtimeMs = state.mode === 'countdown' ? Math.max(0, elapsedMs - (Number(state.targetMs) || 0)) : 0;
  const running = state.status === 'running';
  const busyNow = Boolean(state.excludeAgent && running && Array.isArray(busy) && busy.some((b) => b && Number.isFinite(b.start) && Number.isFinite(b.end) && b.start <= now && b.end >= now));
  let activeBusyStart = null;
  const busySpans = [];
  if (running && state.excludeAgent && Array.isArray(busy)) {
    for (const b of busy) {
      if (!b || !Number.isFinite(b.start) || !Number.isFinite(b.end)) continue;
      if (b.start <= now && b.end >= now) { if (activeBusyStart == null || b.start > activeBusyStart) activeBusyStart = b.start; }
      else if (b.end > state.startedAt) busySpans.push({ start: b.start, end: b.end });
    }
  }
  const pending = state.pendingAutoStart && state.pendingAutoStart.token ? state.pendingAutoStart : null;
  return { mode: state.mode, status: state.status, targetMs: state.targetMs, baseElapsedMs: Math.max(0, Number(state.elapsedMs) || 0), elapsedMs, remainingMs, overtime: Boolean(state.overtime), expired: state.mode === 'countdown' && elapsedMs >= (Number(state.targetMs) || 0), overtimeMs, startedAt: state.startedAt, subjectId: state.subjectId || null, subjectName: state.subjectName || timerSubjectName(root, state.subjectId), excludeAgent: Boolean(state.excludeAgent), busyNow, activeBusyStart, busySpans, pendingStart: Boolean(pending), pendingToken: pending ? pending.token : null, pendingAt: pending ? (pending.at || null) : null, pendingBreakdown: pending && pending.breakdown ? pending.breakdown : null, lastAutoStartToken: state.lastAutoStartToken || null, lastAutoStartAt: state.lastAutoStartAt || null, now };
}
function timerMutation(root, body, getBusy) {
  const now = Date.now();
  const busy = getBusy(now);
  const state = readTimer(root);
  const action = body.action;
  if (action === 'config') {
    const wasExclude = Boolean(state.excludeAgent);
    const nextExclude = body.excludeAgent === undefined ? wasExclude : Boolean(body.excludeAgent);
    const wasOvertime = Boolean(state.overtime);
    const nextOvertime = body.overtime === undefined ? wasOvertime : Boolean(body.overtime);
    const nextMode = body.mode === 'countdown' || body.mode === 'stopwatch' ? body.mode : state.mode;
    const nextTarget = Number.isFinite(Number(body.targetMs)) ? Math.max(0, Math.round(Number(body.targetMs))) : state.targetMs;
    const nextSubject = body.subjectId !== undefined ? (body.subjectId || null) : state.subjectId;
    const structural = nextMode !== state.mode || nextTarget !== state.targetMs || nextSubject !== state.subjectId;
    if (structural) {
      finalizeTimer(root, state, now, busy, 'config');
      state.mode = nextMode; state.targetMs = nextTarget; state.subjectId = nextSubject; state.subjectName = timerSubjectName(root, nextSubject);
      state.elapsedMs = 0; state.recordedMs = 0; state.startedAt = null; state.status = 'idle'; state.pendingAutoStart = null;
    }
    if (nextOvertime !== Boolean(state.overtime)) {
      state.overtime = nextOvertime;
      if (!nextOvertime && state.status === 'running' && state.mode === 'countdown') {
        const elapsed = computeElapsed(state, now, busy);
        if (elapsed >= (Number(state.targetMs) || 0)) finalizeTimer(root, state, now, busy, 'overtime-disabled');
      }
    }
    if (nextExclude !== wasExclude) {
      if (state.status === 'running') {
        const total = computeElapsed(state, now, busy);
        finalizeTimer(root, state, now, busy, 'exclude-toggle');
        state.excludeAgent = nextExclude;
        state.startedAt = now;
        state.status = 'running';
        state.elapsedMs = total;
        state.recordedMs = total;
      } else state.excludeAgent = nextExclude;
    }
    writeTimer(root, state);
    return publicTimer(root, state, now, getBusy(now));
  }
  if (action === 'start') {
    if (state.status === 'running') return publicTimer(root, state, now, busy);
    if (state.pendingAutoStart && state.pendingAutoStart.token) { state.lastAutoStartToken = state.pendingAutoStart.token; state.lastAutoStartAt = now; }
    state.pendingAutoStart = null;
    if (state.mode === 'countdown' && !(state.elapsedMs < state.targetMs) && !state.overtime) {
      state.elapsedMs = 0; state.recordedMs = 0;
    }
    state.status = 'running';
    state.startedAt = now;
    state.recordedMs = Number(state.recordedMs) || 0;
    if (!state.recordedMs) state.recordedMs = Number(state.elapsedMs) || 0;
    writeTimer(root, state);
    return publicTimer(root, state, now, getBusy(now));
  }
  if (action === 'pause' || action === 'stop') {
    finalizeTimer(root, state, now, busy, 'user');
    state.pendingAutoStart = null;
    writeTimer(root, state);
    return publicTimer(root, state, now, getBusy(now));
  }
  if (action === 'reset') {
    finalizeTimer(root, state, now, busy, 'reset');
    state.elapsedMs = 0; state.recordedMs = 0; state.startedAt = null; state.status = 'idle'; state.pendingAutoStart = null;
    writeTimer(root, state);
    return publicTimer(root, state, now, getBusy(now));
  }
  throw new Error('未知计时器操作：' + action);
}

// 模型设定的倒计时先进入 pending，等本轮回答真正停止（agent/turn-stopping）时才启动。
function scheduleAutoStart(root, opts) {
  const o = opts || {};
  let target = Number(o.targetMs);
  if (!Number.isFinite(target) || target <= 0) {
    const minutes = Number(o.minutes);
    const seconds = Number(o.seconds);
    if (Number.isFinite(minutes) && minutes > 0) target = minutes * 60000 + (Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0);
    else if (Number.isFinite(seconds) && seconds > 0) target = seconds * 1000;
  }
  if (!Number.isFinite(target) || target <= 0) throw new Error('需要大于 0 的 durationMs、minutes 或 seconds');
  target = Math.round(Math.max(1000, Math.min(24 * 3600000, target)));
  const now = Date.now();
  const busy = getBusy(now);
  const state = readTimer(root);
  finalizeTimer(root, state, now, busy, 'reschedule');
  const rawSubject = o.subjectId !== undefined ? (o.subjectId || null) : (state.subjectId || null);
  const catalog = rawSubject ? readCatalog(root) : { subjects: [] };
  const subject = rawSubject ? catalog.subjects.find((x) => x.id === rawSubject || x.name === rawSubject) : null;
  if (rawSubject && !subject) throw new Error('未找到学科：' + rawSubject + '，请先 teach_subjects list');
  const subjectId = subject ? subject.id : null;
  const subjectName = subject ? subject.name : '';
  state.mode = 'countdown'; state.targetMs = target; state.status = 'idle'; state.elapsedMs = 0; state.recordedMs = 0; state.startedAt = null;
  state.subjectId = subjectId; state.subjectName = subjectName;
  if (o.excludeAgent !== undefined) state.excludeAgent = Boolean(o.excludeAgent);
  if (o.overtime !== undefined) state.overtime = Boolean(o.overtime);
  let token = now;
  if (state.lastAutoStartToken === token) token += 1;
  state.lastAutoStartAt = null;
  const breakdown = o.breakdown && typeof o.breakdown === 'object'
    ? { studyMinutes: Number(o.breakdown.studyMinutes) || 0, questionMinutes: Number(o.breakdown.questionMinutes) || 0, totalMinutes: Number(o.breakdown.totalMinutes) || 0 }
    : null;
  state.pendingAutoStart = { token, at: now, agentId: o.agentId || null, minutes: Math.round(target / 6000) / 10, ...(breakdown ? { breakdown } : {}) };
  writeTimer(root, state);
  return state;
}
function flushPendingStart(root, opts) {
  const o = opts || {};
  const state = readTimer(root);
  const pending = state.pendingAutoStart;
  if (!pending || !pending.token) return null;
  if (o.token !== undefined && o.token !== pending.token) return null;
  if (pending.agentId && o.agentId && pending.agentId !== o.agentId) return null;
  const now = Date.now();
  const busy = getBusy(now);
  finalizeTimer(root, state, now, busy, 'auto-start');
  if (state.status !== 'running') {
    state.mode = 'countdown';
    if (!(state.elapsedMs < state.targetMs) && !state.overtime) { state.elapsedMs = 0; state.recordedMs = 0; }
    state.status = 'running'; state.startedAt = now; state.recordedMs = Number(state.elapsedMs) || 0;
  }
  state.pendingAutoStart = null; state.lastAutoStartToken = pending.token; state.lastAutoStartAt = now;
  writeTimer(root, state);
  return state;
}
function clearPendingAutoStart(root, agentId) {
  const state = readTimer(root);
  const pending = state.pendingAutoStart;
  if (!pending) return null;
  if (agentId && pending.agentId && pending.agentId !== agentId) return null;
  state.pendingAutoStart = null;
  writeTimer(root, state);
  return state;
}
function timerRead(root, days, getBusy, limit = 200) {
  const rawDays = Number(days);
  const d = Math.max(1, Math.min(30, Number.isFinite(rawDays) && rawDays > 0 ? rawDays : 1));
  const now = Date.now();
  const busy = getBusy(now);
  const state = readTimer(root);
  const cutoff = now - d * 86400000;
  const entries = [];
  const paths = timerPaths(root);
  if (fs.existsSync(paths.history)) {
    const lines = fs.readFileSync(paths.history, 'utf8').split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      try { const e = JSON.parse(line); if (e && e.end >= cutoff) entries.push(e); } catch {}
    }
  }
  if (state.status === 'running' && state.startedAt) {
    const start = Math.max(state.startedAt, cutoff);
    const dur = computeElapsed(state, now, busy) - (Number(state.recordedMs) || 0);
    if (dur > 0) entries.push({ id: 'live', subjectId: state.subjectId || null, subjectName: state.subjectName || timerSubjectName(root, state.subjectId), mode: state.mode, start, end: now, durationMs: Math.round(dur), live: true });
  }
  entries.sort((a, b) => a.start - b.start);
  const totals = {};
  for (const e of entries) {
    const key = e.subjectName || '未指定学科';
    totals[key] = (totals[key] || 0) + (Number(e.durationMs) || 0);
  }
  return { ok: true, days: d, since: new Date(cutoff).toISOString(), now, timer: publicTimer(root, state, now, busy), totals, entries: entries.slice(-limit) };
}

function formatDuration(ms) {
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return (h ? h + 'h ' : '') + pad2(m) + 'm ' + pad2(s) + 's';
}

function toolText(value) {
  if (typeof value === 'string') return value;
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}
function fmtHMS(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
}
function timerStatusText(root) {
  const now = Date.now();
  const t = publicTimer(root, readTimer(root), now, getBusy(now));
  const subject = t.subjectName || '不指定学科';
  if (t.pendingStart) return '倒计时 ' + fmtHMS(t.targetMs) + '（' + subject + '）已排定，等待本轮回答结束后自动开始，尚未计时';
  if (t.mode === 'countdown' && t.overtimeMs > 0) {
    const phase = t.status === 'running' ? '运行中' : (t.status === 'paused' ? '已暂停' : '空闲');
    return '倒计时' + phase + '（' + subject + '），已超时 ' + fmtHMS(t.overtimeMs) + '（计划 ' + fmtHMS(t.targetMs) + '，已计时 ' + fmtHMS(t.elapsedMs) + '）' + (t.overtime ? '，归零后继续计时已开启' : '');
  }
  if (t.status === 'running') {
    if (t.mode === 'countdown') return '倒计时运行中（' + subject + '），剩余 ' + fmtHMS(t.remainingMs);
    return '正计时运行中（' + subject + '），已用时 ' + fmtHMS(t.elapsedMs);
  }
  const label = t.mode === 'countdown' ? ('倒计时 ' + fmtHMS(t.targetMs)) : '正计时';
  const stateText = t.status === 'paused' ? ('已暂停，已计时 ' + fmtHMS(t.elapsedMs)) : (t.status === 'idle' ? ('空闲，已计时 ' + fmtHMS(t.elapsedMs)) : t.status);
  return label + '（' + subject + '）' + stateText;
}
function timerReminderText() {
  let status = '计时器暂不可用';
  try { status = timerStatusText(timerRoot()); } catch {}
  return '【计时状态·系统自动附上】' + status + '。需要详情时用 teach_timer_read 查近 24 小时记录。';
}
function timerControlAction(args, exec) {
  const a = args || {};
  const action = a.action || 'status';
  const root = timerRoot();
  const agentId = exec && exec.agent && exec.agent.id ? exec.agent.id : null;
  const now = Date.now();
  if (action === 'schedule_start' || action === 'start') {
    const hasStudy = Object.prototype.hasOwnProperty.call(a, 'studyMinutes') && a.studyMinutes !== undefined;
    const hasQuestion = Object.prototype.hasOwnProperty.call(a, 'questionMinutes') && a.questionMinutes !== undefined;
    let plan = null;
    if (hasStudy || hasQuestion) {
      if (!hasStudy || !hasQuestion) throw new Error('拆分学习与做题时间时，必须同时提供 studyMinutes 与 questionMinutes');
      if (a.minutes !== undefined || a.seconds !== undefined || a.durationMs !== undefined) throw new Error('已提供 studyMinutes 与 questionMinutes 时，不要同时传 minutes/seconds/durationMs');
      if (typeof a.studyMinutes !== 'number' || typeof a.questionMinutes !== 'number' || !Number.isFinite(a.studyMinutes) || !Number.isFinite(a.questionMinutes) || a.studyMinutes < 0 || a.questionMinutes < 0) {
        throw new Error('studyMinutes 与 questionMinutes 必须是大于等于 0 的数字');
      }
      const totalMinutes = a.studyMinutes + a.questionMinutes;
      if (!(totalMinutes > 0)) throw new Error('studyMinutes 与 questionMinutes 不能同时为 0');
      plan = { studyMinutes: a.studyMinutes, questionMinutes: a.questionMinutes, totalMinutes };
    }
    const state = scheduleAutoStart(root, {
      minutes: plan ? plan.totalMinutes : a.minutes,
      seconds: plan ? undefined : a.seconds,
      targetMs: plan ? undefined : a.durationMs,
      subjectId: a.subjectId,
      excludeAgent: a.excludeAgent,
      overtime: a.overtime,
      agentId,
      breakdown: plan,
    });
    const t = publicTimer(root, state, Date.now(), getBusy(Date.now()));
    return { ok: true, action: 'scheduled', scheduled: true, startsWhen: '本轮助手回答结束的那一瞬间', ...(plan ? { breakdown: plan } : {}), note: '计时尚未开始：先在回答中说明将开始多久的倒计时；本轮回答停止时系统会自动启动计时并播放启动动画。', timer: t, statusText: timerStatusText(root) };
  }
  if (action === 'set_overtime') { if (a.overtime === undefined) throw new Error('set_overtime 需要 overtime: true/false'); timerMutation(root, { action: 'config', overtime: Boolean(a.overtime) }, getBusy); return { ok: true, action, timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) }; }
  if (action === 'pause') { timerMutation(root, { action: 'pause' }, getBusy); return { ok: true, action, timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) }; }
  if (action === 'resume') { timerMutation(root, { action: 'start' }, getBusy); return { ok: true, action, timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) }; }
  if (action === 'reset') { timerMutation(root, { action: 'reset' }, getBusy); return { ok: true, action, timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) }; }
  if (action === 'cancel_start') { clearPendingAutoStart(root, agentId); return { ok: true, action, timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) }; }
  if (action === 'status') return { ok: true, action, initialized: isInitialized(), timer: publicTimer(root, readTimer(root), now, getBusy(now)), statusText: timerStatusText(root) };
  throw new Error('未知计时器控制操作：' + action);
}

const TOOL_DEFS = [
  {
    name: 'teach_init',
    description: '首次使用初始化：建立学习根目录、学习主文档.md、subjects.json 与 _inbox/_timer/_work，并写入学情画像。root 可省略，默认 ~/DSH-Learning；学习目录不得位于插件源码内。仅首次使用或更换目录时调用。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      root: { type: 'string', description: '可选：学习根目录绝对路径；省略则用用户主目录下的 DSH-Learning' },
      school: { type: 'string' }, major: { type: 'string' }, grade: { type: 'string' }, level: { type: 'string', description: '成绩水平/自评基础' },
      crossNeeds: { type: 'string', description: '来自用户的跨学科要求，分号分隔' }
    } },
    execute: async (args) => initWorkspace(args),
  },
  {
    name: 'teach_profile_update',
    description: '更新学习主文档中的学生画像（学校/专业/年级/成绩水平/跨学科要求），自动重写简洁的 学习主文档.md。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      school: { type: 'string' }, major: { type: 'string' }, grade: { type: 'string' }, level: { type: 'string' }, crossNeeds: { type: 'string' }
    } },
    execute: async (args) => {
      const cfg = readConfig();
      if (!cfg.root) throw new Error('学习目录尚未初始化');
      const next = { ...cfg, profile: { ...DEFAULT_PROFILE, ...(cfg.profile || {}) } };
      for (const key of Object.keys(DEFAULT_PROFILE)) {
        if (args[key] !== undefined) next.profile[key] = Array.isArray(args[key]) ? args[key].join('；') : cleanText(args[key], 1000);
      }
      writeConfig(next);
      fs.writeFileSync(path.join(cfg.root, MAIN_DOC_FILE), mainDoc(next), 'utf8');
      return { ok: true, root: cfg.root, profile: next.profile };
    },
  },
  {
    name: 'teach_subjects',
    description: '读读写一级目录的学科目录（subjects.json）与单科分钟级学习计划：list 查看全部学科与路径；add/update 维护学科信息，并可用 textbook{title,author,edition,publisher,year,tocUrl,cover,verified} 保存已核实教材（cover 为教材封面图 URL）、examPapers[{title,school,course,year,source,url,verified,notes}] 保存历年题/模拟卷参考来源（优先本校，其次外校）、timetable[{date,chapter,title,target,minutes,quizMinutes,advancedQuizMinutes,done}] 保存分钟级学习计划（minutes=该知识点学习/讲解分钟数，简单章节典型15–20、复杂章节30–60；quizMinutes=初次概念小测倒计时分钟数；advancedQuizMinutes=正式考试难度小考的倒计时分钟数；更新整个 timetable 时必须保留已有时长字段）、totalChapters/completedChapters/currentChapter 保存章节进度（同步写入 memory.md 的结构化进度块）；focus 切换当前学科，让每轮系统进度提醒指向它；remove 移出目录但保留文件夹。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      action: { type: 'string', enum: ['list', 'add', 'update', 'remove', 'focus'] },
      id: { type: 'string' }, subjectId: { type: 'string', description: '学科 id 或名称（update/focus/remove 可用，等同 id）' }, name: { type: 'string' }, term: { type: 'string' },
      importance: { type: 'string' }, difficulty: { type: 'string' }, examDate: { type: 'string' }, notes: { type: 'string' },
      textbook: { type: 'object', description: '确切教材信息：title/author/edition/publisher/year/tocUrl/cover/verified（cover 为核实过的封面图 URL；核实到目录才把 verified 设 true）', properties: { title: { type: 'string' }, author: { type: 'string' }, edition: { type: 'string' }, publisher: { type: 'string' }, year: { type: 'string' }, tocUrl: { type: 'string' }, cover: { type: 'string' }, verified: { type: 'boolean' } } },
      examPapers: { type: 'array', description: '历年题/模拟卷参考来源列表；优先本校同课程，其次外校同类课程；只保存核实过来源的条目', items: { type: 'object', properties: { title: { type: 'string' }, school: { type: 'string' }, course: { type: 'string' }, year: { type: 'string' }, source: { type: 'string' }, url: { type: 'string' }, verified: { type: 'boolean' }, notes: { type: 'string' } } } },
      timetable: { type: 'array', description: '分钟级学习计划：每个知识点一行，必须给出学习/讲解分钟数、初次概念小测倒计时分钟数、正式难度小考倒计时分钟数；按考试日期排期并跨学科统筹', items: { type: 'object', properties: { date: { type: 'string' }, chapter: { type: 'string' }, title: { type: 'string' }, target: { type: 'string' }, minutes: { type: 'number', minimum: 1, maximum: 600, description: '学习/讲解分钟数：简单章节典型 15–20 分钟，复杂章节典型 30–60 分钟' }, quizMinutes: { type: 'number', minimum: 1, maximum: 180, description: '初次概念小测的倒计时分钟数（通常 3–8 分钟）' }, advancedQuizMinutes: { type: 'number', minimum: 1, maximum: 180, description: '正式考试难度小考的倒计时分钟数（通常 10–25 分钟，按题量与难度调整）' }, done: { type: 'boolean' } } } },
      totalChapters: { type: 'number', description: '教材总章节数（或总学习节点数）' },
      completedChapters: { type: 'array', items: { type: 'string' }, description: '已完成的章节/节点列表' },
      currentChapter: { type: 'string', description: '当前应该学到的章节/节点（进度条当前位置）' }
    }, required: ['action'] },
    execute: async (args) => subjectAction(args),
  },
  {
    name: 'teach_memory',
    description: '读写单学科的结构化记忆文件 memory.md：read 读取；write 整篇覆盖；append 追加带时间戳的新段落。用于保存学习进度、学科情况和备注。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      subjectId: { type: 'string', description: '学科 id 或学科名称' }, action: { type: 'string', enum: ['read', 'write', 'append'] },
      text: { type: 'string' }
    }, required: ['subjectId', 'action'] },
    execute: async (args) => memoryAction(args),
  },
  {
    name: 'teach_notice',
    description: '跨学科公告：post 写一则带过期时间的公告到 _inbox/del-YY-MM-DD-HH-MM.md；list 列出未过期公告并自动清理过期项；clean 仅清理过期项。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      action: { type: 'string', enum: ['post', 'list', 'clean'] }, message: { type: 'string' }, to: { type: 'string' },
      from: { type: 'string' }, expiresAt: { type: 'string', description: 'ISO 时间；也可用 ttlHours' }, ttlHours: { type: 'number' }
    }, required: ['action'] },
    execute: async (args) => noticeAction(args),
  },
  {
    name: 'teach_timer_read',
    description: '读取实时学习计时器状态与学习历史（默认只返回最近 24 小时；可用 days 调大）。返回当前倒计时/正计时、剩余时间、超时状态（overtime 是否允许归零后继续、expired 是否到期、overtimeMs 超出计划时长的毫秒数）、当前科目、按学科汇总用时与逐条记录（开始时间、学科、时长），可用于跨对话提醒换科目、催促进度或提示休息。若 overtimeMs>0，向学生指出已超出原计划多久。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      days: { type: 'number', description: '查看最近几天，默认 1（最近 24 小时），范围 1-30' }, detail: { type: 'boolean', description: '是否返回逐条明细，默认 true' }
    } },
    execute: async (args, exec) => {
      const root = timerRoot();
      const out = timerRead(root, args.days, getBusy);
      const entries = args.detail === false ? [] : out.entries.map((e) => ({ ...e, startText: new Date(e.start).toLocaleString('zh-CN', { hour12: false }), durationText: formatDuration(e.durationMs) }));
      return { ...out, initialized: isInitialized(), statusText: timerStatusText(root), totalsText: Object.entries(out.totals).map(([k, v]) => k + '：' + formatDuration(v)).join('；') || '近 ' + out.days + ' 天暂无学习记录', entries };
    },
  },
  {
    name: 'teach_timer_control',
    description: '控制学习计时器（仅学习模式可用）。schedule_start/start：为学生设定专注时长并开启倒计时——不会在工具调用瞬间开始，而是在本轮助手回答结束的瞬间自动启动（界面先播放滚轮排定动画，启动时再播放启动动画）。教学计时必须用 studyMinutes（学习/阅读讲解分钟数）与 questionMinutes（做题分钟数）分别给出，后端相加得到倒计时总时长；两者必须同时提供、各自≥0且不同时为0，且不要与 minutes/seconds 同用。初始化演示等旧用法仍可用 minutes 或 seconds。可选 subjectId（来自 teach_subjects），excludeAgent 选择是否不计入 AI 工作用时；overtime:true 表示倒计时归零后继续累计超时，不自动暂停。学习模式下应按时间表的 minutes/quizMinutes/advancedQuizMinutes 主动调用，不要等学生要求。pause 暂停；resume 继续；reset 重置并取消排定；cancel_start 仅取消等待中的自动开始；set_overtime 仅开/关归零后继续计时（配合 overtime:true/false）；status 查看当前计时器状态。',
    parameters: { type: 'object', additionalProperties: false, properties: {
      action: { type: 'string', enum: ['schedule_start', 'start', 'pause', 'resume', 'reset', 'cancel_start', 'set_overtime', 'status'], description: '操作类型；开启专注倒计时用 schedule_start 或 start' },
      studyMinutes: { type: 'number', minimum: 0, description: '学习/阅读讲解分钟数；教学计时必须与 questionMinutes 同时提供，后端相加为总倒计时' },
      questionMinutes: { type: 'number', minimum: 0, description: '做题/测验分钟数；教学计时必须与 studyMinutes 同时提供，后端相加为总倒计时' },
      minutes: { type: 'number', description: '旧式总分钟数（仅兼容初始化演示；教学计时请改用 studyMinutes + questionMinutes）' },
      seconds: { type: 'number', description: '旧式额外秒数（初始化演示等）' },
      subjectId: { type: 'string', description: '学科 id 或名称；省略则沿用当前学科' },
      excludeAgent: { type: 'boolean', description: '是否不计入 AI 思考工作用时' },
      overtime: { type: 'boolean', description: '是否开启超时计时：倒计时归零后继续累计并显示超时；schedule_start/start/set_overtime 可用' }
    }, required: ['action'] },
    execute: async (args, exec) => timerControlAction(args, exec),
  },
  {
    name: 'teach_status',
    description: '查看学习模式工作区状态：是否已初始化、根目录、学生画像、学科数量、当前计时器。',
    parameters: { type: 'object', additionalProperties: false, properties: {} },
    execute: async () => {
      const cfg = readConfig();
      const init = isInitialized();
      const catalog = init ? readCatalog(cfg.root) : { subjects: [] };
      const tRoot = timerRoot();
      const now = Date.now();
      const timer = publicTimer(tRoot, readTimer(tRoot), now, getBusy(now));
      const active = activeSubject(cfg, catalog);
      return { initialized: init, root: cfg.root, timerRoot: tRoot, profile: cfg.profile, settings: cfg.settings, subjectCount: catalog.subjects.length, activeSubject: active ? { id: active.id, name: active.name, term: active.term, progress: subjectProgress(active), textbook: active.textbook || null, timetable: active.timetable || [] } : null, timer };
    },
  }
];

function makePrompt(cfg) {
  const bt = String.fromCharCode(96);
  const base = [
    '## 教学与呈现',
    '- 美式教学：先直觉、图景与结构，再小步推演；一次只推进一个小目标，鼓励式反馈，语言跟随用户。',
    '- 第一性原理推演（每轮理论讲解前先在后台完成，不把思考草稿展示出来）：先写清“我们面对什么原始问题、旧认识或旧工具为什么不够、所以为什么必须发展出这个理论或发明这个概念/方法”；再围绕这个起点不断逐级追问“为什么”，一层层推出定义、假设、公式、结论与边界，最后才用直觉、类比和例子讲解并练习。不要凭空抛出公式或先给结论再补理由；要让每个新概念都能从上一问自然长出来。',
    '- 呈现遵循全局富内容规则：实质教学回答以富内容组件为主，不退回「普通 Markdown 表格 + 末尾一个提示」；有结论、证据、行动等多个维度时组合至少 2 类互补组件，主对比/数据/流程优先 rich-ui 的 table/chart/diagram/timeline/stat。',
    '- 公式按教材排版：简单符号、短式留在句内用 $...$；含分式、求和/积分、矩阵、长等式链或一行放不下的公式，一律用 $$...$$ 独立成段（前后留空行），一个推导步骤一个显示块；多行推导用 aligned/gathered 环境分行。不要把整串推导或中文解释塞进行内公式，也不要让一条长公式硬折行；中文说明写在数学环境外。',
    '- 彩色只作克制点睛。教学自有围栏：' + bt + 'kcard' + bt + ' 知识卡、' + bt + 'mindmap' + bt + ' 思维导图（JSON 树，根 title 只显示一次）、' + bt + 'kgraph' + bt + ' 知识图谱、' + bt + 'timetable' + bt + ' 学习时间表（{columns,rows} 或 {days,items}）、' + bt + 'tsvg' + bt + ' 自绘 SVG（完整 SVG 或 JSON {svg,title,caption,pills}，内置小号彩色药丸）。它们与全局 rich-ui 及内置快捷围栏 pills/hero/callout/knowledge/svg/img/gallery 互补；正文仍可用 **加粗**、### 加大、~~减淡~~、*减小*、## 加粗&加大 做行内强调，但不用普通 GFM 表格替代主报告。',
    '- 选填题用 ' + bt + 'quiz' + bt + '（JSON：{title,questions:[{id,type,question,options,answer,explanation,steps,source,customLabel}],intro?,sendToAgent?}）。type：single/multiple/combo/boolean/fill/text；固定答案题预填 answer/explanation/steps；题目可留空，questions 可为空数组；每道题都可拖入/选择多张图片作答，缩略图保留在表单中并随提交保存。题干、选项、答案、解析、步骤的数学公式必须用 LaTeX 的 $...$ 或 $$...$$（JSON 内反斜杠双写）；不写 pitfalls。默认 sendToAgent 为 true：界面仍即时本地判分并展示答案与解析，同时在提交瞬间把作答、对错判定、解析摘要与图片路径后台静默回传给你，用于针对错因讲解、批改主观题并唤醒下一轮；初始化、章节勾选同样默认回传。只有明确不需要你看到结果（纯本地自动批改与解析）才显式写 "sendToAgent": false。回传不在会话显示用户气泡摘要。',
    '- 配图先调用 web_image_search（若可用）或 web_search/web_fetch 核实，再用 DSH 内置的 ' + bt + 'rich-ui' + bt + ' image / image-group（或 ' + bt + 'img' + bt + ' / ' + bt + 'gallery' + bt + ' 围栏）带说明与来源展示，不用裸 Markdown 图片作为主呈现；不得编造 URL，找不到合适图片就用 tsvg 自绘。',
    '',
    '## 教学规程',
    '1. 新学科：用 quiz 问学科、主观难度、考试时间、重要性，提醒学生可补充历年题；没有就检索本校同课程优先、外校同类其次，核实后写入 examPapers，找不到如实说明。用 web_search/web_fetch 以“书名+作者+版本+目录”核实教材与目录，找到可信版本并展示核实过的封面（存 textbook.cover）；未知信息不编造，必要时请学生提供。随后 teach_subjects add/update 保存 textbook、总章节与分钟级 timetable，再发章节勾选 quiz（sendToAgent:true）；无可靠目录不排课。',
    '2. 时间表：每个节点写 date/chapter/title/target/minutes/quizMinutes/advancedQuizMinutes；minutes 是该知识点的学习/讲解时间，简单章节典型 15–20 分钟，复杂章节典型 30–60 分钟；初次小测 quizMinutes 通常 3–8 分钟，正式难度小考 advancedQuizMinutes 通常 10–25 分钟（按题量、难度与重要性调整）。按难度/篇幅/重要性/考期调整，并给其它学科和休息留时间。若系统判定积压过多（≥2门有逾期或逾期≥4项），先把未完成项压缩到学习≤20、初测≤5、进阶≤10分钟且各≥2分钟（压缩20%–40%，优先保高重要性/临考学科），用 teach_subjects update 写回并用 timetable 展示原因。',
    '3. 每轮按进度与时间表只推进一个小目标；完成后 teach_subjects update 更新 timetable 的 done 与 currentChapter，并用 teach_memory 记进展/卡点。同一知识点连续教学一般不超过5轮，学生主动追问或加练除外；但初测→小考→订正复测的强制闭环不受5轮限制，必须走完。',
    '4. 强制闭环（不得跳过）：讲解概念后立刻发初次小测（2–4 道基础单选/判断题，确保了解概念；默认回传，界面本地判分含解析，你收到判定后针对性讲错因）。只有初次小测全对才进入正式考试难度小考；若全对，下一轮你的唯一首要任务就是发小考，绝不能直接开下一节或只用口头总结带过。小考必须：①覆盖该章节/知识点的全部知识点（每个知识点至少1题）；②题型齐全，包含选择题、填空题，以及至少1道计算/解答/证明题（用 text 提供参考答案与分步解析，界面自评，你收到作答复核）；③题量与难度达到正式考试/历年真题水平，优先参考已保存的 examPapers 的题型与风格，不得只把初测题换数字、不得只考单一知识点；④quiz 本地判分并给出答案、解析、步骤、来源；默认提交瞬间回传结果以唤醒你批改，纯本地练习才显式设 sendToAgent:false。学生小考全部通过（客观题全对、解答题对照参考答案自评通过）后才把该节点标 done；未通过先指出错因、订正并用同范围变式题复测，直到通过。任何情况下都不得省略小考或用“下次再考”跳过。',
    '5. 跨学科事项用 teach_notice；接手先 list（过期由工具清理）。所有学习数据只通过 teach_* 读写，不手改 subjects.json；对学生少讲技术文件、路径与后台细节。',
    '6. 计时器（仅本预设可用）：无需初始化即可用。开始讲解/发初测/发小考时，在同一轮主动调用 teach_timer_control({action:"schedule_start", studyMinutes:学习讲解分钟数, questionMinutes:做题分钟数, subjectId:当前学科})：必须分别给出 studyMinutes（学习/阅读讲解）与 questionMinutes（做题），后端相加得到总倒计时；不要把总分钟塞进 minutes。学习阶段通常 questionMinutes=0（若含随堂即时练习，则把练习计入 questionMinutes 并相应减少 studyMinutes）；初测/小考阶段按 quizMinutes/advancedQuizMinutes 的总时长拆分阅读解析与做题时间，两数之和等于该阶段计划分钟数。它在回答结束后自动开始，调用后简短告知学生。teach_timer_read 可查实时状态与近24小时记录（每段开始时间、学科、时长）；返回字段 overtime 表示是否允许归零后继续、expired 表示是否已到点、overtimeMs 是超出计划时长的毫秒数。若学生在归零后还继续学习（overtimeMs>0），主动指出已超时多久并给出休息或调整建议。需要时可传 overtime:true 让该次倒计时归零后继续累计，或用 set_overtime 只切换当前计时器；该开关关闭时到点自动暂停。teach_timer_control 也支持 pause/resume/reset/cancel_start/status。系统约每3轮附上计时状态，适合时提醒换科目、推进度或休息。'
  ].join('\n');
  const tools = [
    '',
    '## 工具与按需恢复',
    '- 可直接用文件读写、搜索与 shell 工具完成初始化、记账、写工作文档、运行校验脚本；需要制作 Word/Excel/PPT/PDF 时，先用 skill 加载 office（文档三件套会随技能就绪），再用文档工具生成与校验交付物。',
    '- 其它技能先看目录，需要时用 skill 读取说明再动手；不要一次加载无关技能。',
    '- 需要当前未列出的完整能力（如计划模式、CUA、插件管理或官方完整工具链）时，调用 subagent(agent_preset:"ptc"，或 "standard") 委派一个自包含子任务，子智能体使用完整预设，结果会回到本会话；不要让学生手动切换预设。普通学习任务不必委派。',
  ].join('\n');
  if (!isInitialized()) {
    let guide = '';
    try { guide = stripBom(fs.readFileSync(INIT_GUIDE_FILE, 'utf8')).trim(); } catch { guide = ''; }
    return base + tools + (guide ? '\n\n' + guide : '\n\n### 尚未初始化\n先用 quiz(sendToAgent:true) 收集学校、专业、年级、第一个学科与考试等信息，再调用 teach_init（root 可省略，默认 ~/DSH-Learning）。');
  }
  return base + tools + '\n\n### 学习目录（已初始化）\n根目录：' + cfg.root + '\n用 teach_* 读写学习数据；不要重复初始化或读取初始化说明。';
}

const busySince = new Map();
let busyHook = null;
function normalizeStatus(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload;
  return String(payload.status || payload.state || payload.phase || (payload.agent && payload.agent.status) || '');
}
function busyAgentKey(payload) {
  if (!payload || typeof payload !== 'object') return 'default';
  const id = payload.agentId != null ? payload.agentId : payload.agent && payload.agent.id != null ? payload.agent.id : payload.sessionId != null ? payload.sessionId : payload.id;
  return id != null && String(id) ? String(id) : 'default';
}
function persistBusy(root, from, to) {
  if (!root || !(to > from)) return;
  const paths = timerPaths(root);
  safeMkdir(paths.dir);
  const data = readJson(paths.busy, { intervals: [] });
  const kept = (Array.isArray(data.intervals) ? data.intervals : []).filter((b) => b && Number.isFinite(b.end) && to - b.end < 16 * 86400000);
  const intervals = mergeIntervals([...kept, { start: from, end: to }]);
  writeJson(paths.busy, { intervals: intervals.slice(-2000) });
}
function getBusy(now) {
  const root = timerRoot();
  const intervals = readBusy(root, now);
  for (const since of busySince.values()) if (since != null && now > since) intervals.push({ start: since, end: now });
  return mergeIntervals(intervals);
}

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(value));
}
const FORM_IMAGE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp' };
const MAX_FORM_IMAGES = 12;
const MAX_FORM_IMAGE_BYTES = 8 * 1024 * 1024;
function formUploadRoot() {
  const cfg = readConfig();
  return isInitialized() ? path.join(cfg.root, '_work', 'form-uploads') : path.join(CONFIG_DIR, 'form-uploads');
}
function imageMagicOk(buf, mime) {
  if (buf.length < 8) return false;
  if (mime === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (mime === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === 'image/gif') return buf.subarray(0, 4).toString('ascii') === 'GIF8';
  if (mime === 'image/webp') return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  if (mime === 'image/bmp') return buf[0] === 0x42 && buf[1] === 0x4d;
  return false;
}
/*** Decode and persist quiz answer images under the learning work directory. */
function saveFormAttachments(attachments) {
  if (!Array.isArray(attachments) || !attachments.length) return [];
  if (attachments.length > MAX_FORM_IMAGES) throw new Error('最多上传 ' + MAX_FORM_IMAGES + ' 张作答图片');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(formUploadRoot(), stamp + '-' + randomUUID().slice(0, 8));
  const saved = [];
  try {
    for (let i = 0; i < attachments.length; i += 1) {
      const item = attachments[i] && typeof attachments[i] === 'object' ? attachments[i] : {};
      const m = String(item.dataUrl || '').match(/^data:(image\/(?:png|jpeg|jpg|webp|gif|bmp));base64,([A-Za-z0-9+/=\s]+)$/);
      if (!m) throw new Error('图片 ' + (i + 1) + ' 格式不受支持（仅 PNG / JPEG / WebP / GIF / BMP）');
      const mime = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
      const buf = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
      if (!buf.length || buf.length > MAX_FORM_IMAGE_BYTES) throw new Error('图片 ' + (i + 1) + ' 大小超限');
      if (!imageMagicOk(buf, mime)) throw new Error('图片 ' + (i + 1) + ' 内容与格式不符');
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, String(i + 1).padStart(2, '0') + '-' + randomUUID().slice(0, 8) + '.' + FORM_IMAGE_EXT[mime]);
      fs.writeFileSync(file, buf);
      const qi = Number.isFinite(Number(item.questionIndex)) ? Math.max(1, Math.trunc(Number(item.questionIndex))) : null;
      saved.push({ questionIndex: qi, question: String(item.question || '').slice(0, 300), name: String(item.name || ('image-' + (i + 1))).slice(0, 120), mime, bytes: buf.length, path: file });
    }
    return saved;
  } catch (err) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    throw err;
  }
}
function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (chunk) => { size += chunk.length; if (size > limit) { reject(new Error('body too large')); req.destroy(); } else chunks.push(chunk); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (err) { reject(new Error('invalid JSON')); } });
    req.on('error', reject);
  });
}
function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  return value;
}
// Same contract as @deepseek-ai/dsh-llm createUserMessage(input): fresh id, role=user, deeply immutable.
// Kept local so this plugin stays runnable in plain Node without the host package on its import path.
function makeUserMessage(input) {
  const body = input && typeof input === 'object' ? input : {};
  return deepFreeze(structuredClone({ ...body, id: randomUUID(), role: 'user' }));
}

export function apply(ctx) {
  ctx.effect(() => {
    const off = ctx.on('agent/status', (payload) => {
      const status = normalizeStatus(payload).toLowerCase();
      const key = busyAgentKey(payload);
      if (status === 'running' || status === 'busy' || status === 'thinking') {
        if (!busySince.has(key)) busySince.set(key, Date.now());
        if (!busyHook) {
          busyHook = setInterval(() => {
            const root = timerRoot();
            const now = Date.now();
            let changed = false;
            for (const [id, since] of busySince) if (now - since > 15 * 60000) { persistBusy(root, since, now); busySince.set(id, now); changed = true; }
            if (changed) writeJson(timerPaths(root).busy, { intervals: getBusy(now).slice(-2000) });
          }, 60000);
          if (busyHook.unref) busyHook.unref();
        }
      } else if (status === 'idle' || status === 'error' || status === 'stopped' || status === 'aborted') {
        const since = busySince.get(key);
        if (since != null) persistBusy(timerRoot(), since, Date.now());
        busySince.delete(key);
        if (!busySince.size && busyHook) { clearInterval(busyHook); busyHook = null; }
      }
    });
    return () => {
      if (typeof off === 'function') off();
      if (busyHook) { clearInterval(busyHook); busyHook = null; }
      if (busySince.size) {
        const root = timerRoot();
        const now = Date.now();
        for (const since of busySince.values()) persistBusy(root, since, now);
        busySince.clear();
      }
    };
  }, 'teaching: busy tracker');
  ctx.inject(['webServer'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact', path: '/dsh-teaching/state',
    handler: (_req, res) => {
      const cfg = readConfig();
      const init = isInitialized();
      const now = Date.now();
      const catalog = init ? readCatalog(cfg.root) : { subjects: [] };
      const tRoot = timerRoot();
      const timer = publicTimer(tRoot, readTimer(tRoot), now, getBusy(now));
      sendJson(res, 200, { ok: true, initialized: init, root: cfg.root, timerRoot: tRoot, profile: cfg.profile, settings: cfg.settings, subjects: catalog.subjects, timer, now });
    },
  }), 'teaching: state route'));
  ctx.inject(['webServer'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact', path: '/dsh-teaching/timer',
    handler: async (req, res) => {
      try {
        if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'POST only' }); return; }
        const body = await readBody(req);
        if (!isInitialized() && body && Object.prototype.hasOwnProperty.call(body, 'subjectId')) body.subjectId = null;
        const timer = timerMutation(timerRoot(), body, getBusy);
        sendJson(res, 200, { ok: true, timer, now: Date.now() });
      } catch (err) { sendJson(res, 400, { ok: false, error: String(err && err.message ? err.message : err) }); }
    },
  }), 'teaching: timer route'));
  ctx.inject(['webServer'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact', path: '/dsh-teaching/settings',
    handler: async (req, res) => {
      try {
        if (req.method === 'GET') { sendJson(res, 200, { ok: true, settings: readConfig().settings }); return; }
        if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'GET or POST only' }); return; }
        const body = await readBody(req);
        if (!body || !TIMER_VISIBILITY.includes(body.timerVisibility)) { sendJson(res, 400, { ok: false, error: 'timerVisibility must be always | teaching | off' }); return; }
        const saved = writeConfig({ settings: { timerVisibility: body.timerVisibility } });
        sendJson(res, 200, { ok: true, settings: saved.settings });
      } catch (err) { sendJson(res, 400, { ok: false, error: String(err && err.message ? err.message : err) }); }
    },
  }), 'teaching: settings route'));
  ctx.inject(['webServer', 'agents', 'attachments'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact', path: '/dsh-teaching/form-submit',
    handler: async (req, res) => {
      try {
        if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'POST only' }); return; }
        const body = await readBody(req, 40 * 1024 * 1024);
        const sessionId = String((body && body.sessionId) || '');
        const text = String((body && body.text) || '').trim();
        const attachments = Array.isArray(body && body.attachments) ? body.attachments : [];
        if (!sessionId || (!text && !attachments.length)) { sendJson(res, 400, { ok: false, error: 'sessionId and text or attachments required' }); return; }
        const agents = scope.agents || ctx.agents;
        const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : null;
        if (!agent) { sendJson(res, 404, { ok: false, error: 'session is not active' }); return; }
        if (typeof agent.followup !== 'function') { sendJson(res, 500, { ok: false, error: 'active agent cannot receive messages' }); return; }
        const saved = saveFormAttachments(attachments);
        let finalText = text || '【表单作答】';
        if (saved.length) {
          finalText += '\n\n【作答图片】共 ' + saved.length + ' 张，已内嵌在本条消息中：\n' + saved.map((a, i) => '- 图片 ' + (i + 1) + (a.questionIndex ? '（第 ' + a.questionIndex + ' 题）' : '') + '：' + (a.name || ('image-' + (i + 1)))).join('\n');
        }
        const content = [{ type: 'text', text: finalText }];
        if (saved.length) {
          const store = scope.attachments || ctx.attachments;
          if (!store || typeof store.admitPromptContent !== 'function') throw new Error('图片附件服务不可用，无法把作答图片交给模型');
          const encoded = attachments.map((item, i) => {
            const m = String((item && item.dataUrl) || '').match(/^data:[^;]+;base64,(.*)$/s);
            if (!m) throw new Error('图片 ' + (i + 1) + ' 编码无效');
            return { type: 'image', mediaType: saved[i].mime, data: m[1], name: saved[i].name };
          });
          const admitted = await store.admitPromptContent(encoded);
          for (const part of admitted) if (part && part.type === 'image' && part.attachment) content.push({ type: 'image', attachment: part.attachment });
        }
        const msg = makeUserMessage({ content, source: { kind: 'teaching-form', form: 'notice', summary: '表单作答（后台静默）' } });
        agent.followup(msg);
        // Flush when the session service is reachable so the UI's 已送达 reflects a durable queue entry.
        let persisted = true;
        try {
          const sessions = scope.sessions || (typeof scope.get === 'function' ? scope.get('sessions') : null) || ctx.sessions;
          if (sessions && typeof sessions.flush === 'function' && agent.session) persisted = Boolean(await sessions.flush(agent.session));
        } catch (flushErr) { persisted = false; }
        sendJson(res, 200, { ok: true, delivered: true, persisted, messageId: msg.id, attachments: saved });
      } catch (err) { sendJson(res, 400, { ok: false, error: String(err && err.message ? err.message : err) }); }
    },
  }), 'teaching: form submit route'));
  ctx.inject(['webServer'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact', path: '/dsh-teaching/health',
    handler: (_req, res) => { const cfg = readConfig(); sendJson(res, 200, { ok: true, initialized: isInitialized(), settings: cfg.settings, timerRoot: timerRoot() }); },
  }), 'teaching: health route'));
}

export {
  CONFIG_DIR, CONFIG_FILE, STANDALONE_TIMER_ROOT, DEFAULT_LEARNING_ROOT, DEFAULT_PROFILE, DEFAULT_SETTINGS,
  readConfig, writeConfig, isInitialized, mainDoc, readCatalog, timerSubjectName,
  timerPaths, timerRoot, readTimer, writeTimer, publicTimer, timerMutation, timerRead,
  scheduleAutoStart, flushPendingStart, clearPendingAutoStart, formatDuration, fmtHMS,
  timerStatusText, timerReminderText, timerControlAction, toolText, TOOL_DEFS, makePrompt,
  getBusy, normalizeStatus, persistBusy, readBusy,
  normalizeTextbook, normalizeExamPapers, normalizeTimetable, subjectProgress, workloadSummary, syncSubjectMemory, activeSubject, studyProgressText,
  formUploadRoot, saveFormAttachments, makeUserMessage, MAX_FORM_IMAGES, MAX_FORM_IMAGE_BYTES,
};
