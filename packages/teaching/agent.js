/**
 * 学习模式的 Agent 侧策略（仅挂载在 preset-teaching 作用域）。
 * 本预设自带 teach_*、底层文件/命令、技能、文档、子智能体、web 与 compaction，无需运行时 deny 补丁。
 * 1) 用空 section 遮掉宿主开发上下文；
 * 2) 注册 teach_* 工具与教学提示词；
 * 3) 每轮附简短学习进度，每 3 轮附计时状态；本轮回答停止时自动启动排定的倒计时。
 */
import { randomUUID } from 'node:crypto';
import {
  makePrompt, TOOL_DEFS, readConfig, toolText, timerRoot, flushPendingStart,
  clearPendingAutoStart, timerReminderText, normalizeStatus, studyProgressText,
} from './index.js';

// Cordis 依赖声明：apply() 里用到 ctx.tools 与 ctx.systemPrompt，必须显式注入。
export const inject = ['tools', 'systemPrompt'];

function timerNoticeMessage() {
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: timerReminderText() }],
    source: { kind: 'teaching-timer', form: 'notice', summary: '学习计时器状态（每 3 轮自动附上）' },
  };
}
function progressNoticeMessage() {
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: studyProgressText() }],
    source: { kind: 'teaching-progress', form: 'notice', summary: '学科进度与学习时间表（自动附上）' },
  };
}

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({ name: 'teaching:preset', order: 3000, text: () => makePrompt(readConfig()) }), 'teaching: prompt');

  for (const def of TOOL_DEFS) {
    ctx.effect(() => ctx.tools.register({
      name: def.name, description: def.description, parameters: def.parameters,
      output: { schema: { type: 'object' }, render(_args, value) { return [{ type: 'text', text: toolText(value) }]; } },
      execute: def.execute,
    }), 'teaching: tool ' + def.name);
  }

  ctx.effect(() => {
    const source = ctx.systemPrompt.section({ name: 'harness:source', order: 10000, text: '' });
    const web = ctx.systemPrompt.section({ name: 'app:web-surface', order: 10100, text: '' });
    return () => { web(); source(); };
  }, 'teaching: hide harness dev context');

  ctx.effect(() => ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next();
    if (!decision || decision.kind !== 'enter') return decision;
    const turn = Number(payload && payload.turn);
    const step = Number(payload && payload.step);
    if (step !== 1 || !Number.isFinite(turn) || turn <= 0) return decision;
    const messages = Array.isArray(decision.messages) ? [...decision.messages] : [];
    try {
      if (!messages.some((m) => m && m.source && m.source.kind === 'teaching-progress')) {
        const pm = progressNoticeMessage();
        if (pm.content[0].text) messages.push(pm);
      }
    } catch {}
    if (turn % 3 === 0) {
      try {
        if (!messages.some((m) => m && m.source && m.source.kind === 'teaching-timer')) messages.push(timerNoticeMessage());
      } catch {}
    }
    return { ...decision, messages };
  }), 'teaching: progress every turn and timer status every 3 turns');

  ctx.effect(() => ctx.on('agent/turn-stopping', (payload) => {
    try {
      const agentId = payload && payload.agent && payload.agent.id ? payload.agent.id : undefined;
      flushPendingStart(timerRoot(), { agentId });
    } catch {}
  }), 'teaching: flush pending timer at answer end');

  ctx.effect(() => ctx.on('agent/status', (payload) => {
    const status = normalizeStatus(payload).toLowerCase();
    if (status !== 'idle' && status !== 'error' && status !== 'stopped' && status !== 'aborted') return;
    try {
      const agentId = payload && payload.agent && payload.agent.id ? payload.agent.id : undefined;
      clearPendingAutoStart(timerRoot(), agentId);
    } catch {}
  }), 'teaching: drop pending timer on abort');
}
