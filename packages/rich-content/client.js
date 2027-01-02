window.__ModuleLoader__.load({
  id: '@dsh-teaching-preset/rich-content',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const useState = React.useState;
    const useMemo = React.useMemo;
    const useEffect = React.useEffect;
    const { MarkdownText } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const MD_LABELS = { code: { copyLabel: '复制', copiedLabel: '已复制' }, footnotes: '脚注' };

    const CSS = [
      "/* dsh-rich-content：所有视觉落在 .drc-scope 内；基础色只用 DSH 主题 token，亮/暗自动适配。 */",
      ".drc-scope, .drc-scope *::before, .drc-scope *::after { box-sizing: border-box; }",
      ".drc-scope {",
      "  --drc-text: var(--dsw-alias-label-primary, #0f1115);",
      "  --drc-text-2: var(--dsw-alias-label-secondary, #61666b);",
      "  --drc-line: var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));",
      "  --drc-line-strong: var(--dsw-alias-border-l3, rgba(0, 0, 0, 0.16));",
      "  --drc-surface: var(--dsw-alias-bg-layer-1, #ffffff);",
      "  --drc-surface-2: var(--dsw-alias-bg-layer-2, #f9fafb);",
      "  --drc-code-bg: var(--dsw-alias-markdown-code-block, #f9fafb);",
      "  --drc-link: var(--dsw-alias-link, #4176e6);",
      "  --drc-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));",
      "  --drc-shadow: var(--dsw-elevation-soft, 0 8px 24px rgba(15, 23, 42, 0.08));",
      "  --drc-radius: var(--dsw-radius-lg, 16px);",
      "  --drc-radius-sm: var(--dsw-radius-md, 12px);",
      "  --drc-mono: var(--dsh-font-family-code, var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));",
      "  color: var(--drc-text);",
      "  font-family: inherit;",
      "  font-size: inherit;",
      "  line-height: 1.65;",
      "  text-align: left;",
      "  overflow-wrap: anywhere;",
      "  margin: 12px 0;",
      "}",
      ".drc-scope .drc-strong { font-weight: 800; color: var(--drc-text); }",
      "",
      "/* 语义色：亮色为不透明浅底 + 深字；暗色为同色系浅字 + 透明底（在 layer-1 上对比度均 ≥ 6）。 */",
      ".drc-tone-blue { --tone-fg: #1d4ed8; --tone-bg: #dbeafe; --tone-bg-hover: #bfdbfe; --tone-fg-hover: #1e3a8a; --tone-soft: rgba(59, 130, 246, 0.10); --tone-border: rgba(59, 130, 246, 0.32); --tone-border-strong: rgba(29, 78, 216, 0.60); --tone-shadow: rgba(37, 99, 235, 0.22); }",
      ".drc-tone-green { --tone-fg: #15803d; --tone-bg: #dcfce7; --tone-bg-hover: #bbf7d0; --tone-fg-hover: #14532d; --tone-soft: rgba(34, 197, 94, 0.10); --tone-border: rgba(34, 197, 94, 0.34); --tone-border-strong: rgba(21, 128, 61, 0.60); --tone-shadow: rgba(22, 163, 74, 0.22); }",
      ".drc-tone-orange { --tone-fg: #c2410c; --tone-bg: #ffedd5; --tone-bg-hover: #fed7aa; --tone-fg-hover: #9a3412; --tone-soft: rgba(249, 115, 22, 0.10); --tone-border: rgba(249, 115, 22, 0.34); --tone-border-strong: rgba(194, 65, 12, 0.60); --tone-shadow: rgba(234, 88, 12, 0.22); }",
      ".drc-tone-red { --tone-fg: #b91c1c; --tone-bg: #fee2e2; --tone-bg-hover: #fecaca; --tone-fg-hover: #7f1d1d; --tone-soft: rgba(239, 68, 68, 0.10); --tone-border: rgba(239, 68, 68, 0.34); --tone-border-strong: rgba(185, 28, 28, 0.60); --tone-shadow: rgba(220, 38, 38, 0.22); }",
      ".drc-tone-purple { --tone-fg: #6d28d9; --tone-bg: #ede9fe; --tone-bg-hover: #ddd6fe; --tone-fg-hover: #4c1d95; --tone-soft: rgba(139, 92, 246, 0.10); --tone-border: rgba(139, 92, 246, 0.34); --tone-border-strong: rgba(109, 40, 217, 0.60); --tone-shadow: rgba(124, 58, 237, 0.22); }",
      ".drc-tone-teal { --tone-fg: #0f766e; --tone-bg: #ccfbf1; --tone-bg-hover: #99f6e4; --tone-fg-hover: #134e4a; --tone-soft: rgba(20, 184, 166, 0.10); --tone-border: rgba(20, 184, 166, 0.34); --tone-border-strong: rgba(15, 118, 110, 0.60); --tone-shadow: rgba(13, 148, 136, 0.22); }",
      ".drc-tone-yellow { --tone-fg: #a16207; --tone-bg: #fef9c3; --tone-bg-hover: #fef08a; --tone-fg-hover: #713f12; --tone-soft: rgba(234, 179, 8, 0.14); --tone-border: rgba(234, 179, 8, 0.38); --tone-border-strong: rgba(161, 98, 7, 0.62); --tone-shadow: rgba(202, 138, 4, 0.24); }",
      ".drc-tone-cyan { --tone-fg: #0e7490; --tone-bg: #cffafe; --tone-bg-hover: #a5f3fc; --tone-fg-hover: #155e75; --tone-soft: rgba(6, 182, 212, 0.10); --tone-border: rgba(6, 182, 212, 0.32); --tone-border-strong: rgba(14, 116, 144, 0.58); --tone-shadow: rgba(8, 145, 178, 0.22); }",
      ".drc-tone-amber { --tone-fg: #b45309; --tone-bg: #fef3c7; --tone-bg-hover: #fde68a; --tone-fg-hover: #78350f; --tone-soft: rgba(245, 158, 11, 0.12); --tone-border: rgba(245, 158, 11, 0.34); --tone-border-strong: rgba(180, 83, 9, 0.58); --tone-shadow: rgba(217, 119, 6, 0.22); }",
      ".drc-tone-pink { --tone-fg: #be185d; --tone-bg: #fce7f3; --tone-bg-hover: #fbcfe8; --tone-fg-hover: #831843; --tone-soft: rgba(236, 72, 153, 0.10); --tone-border: rgba(236, 72, 153, 0.34); --tone-border-strong: rgba(190, 24, 93, 0.60); --tone-shadow: rgba(219, 39, 119, 0.22); }",
      ".drc-tone-gray { --tone-fg: #374151; --tone-bg: #f3f4f6; --tone-bg-hover: #e5e7eb; --tone-fg-hover: #1f2937; --tone-soft: rgba(107, 114, 128, 0.10); --tone-border: rgba(107, 114, 128, 0.30); --tone-border-strong: rgba(55, 65, 81, 0.55); --tone-shadow: rgba(75, 85, 99, 0.20); }",
      "body[data-ds-dark-theme] .drc-tone-blue { --tone-fg: #bfdbfe; --tone-bg: #1d355f; --tone-bg-hover: #274777; --tone-fg-hover: #dbeafe; --tone-soft: rgba(59, 130, 246, 0.16); --tone-border: rgba(96, 165, 250, 0.58); --tone-border-strong: rgba(147, 197, 253, 0.86); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-green { --tone-fg: #86efac; --tone-bg: #163f2b; --tone-bg-hover: #1d533a; --tone-fg-hover: #bbf7d0; --tone-soft: rgba(34, 197, 94, 0.14); --tone-border: rgba(74, 222, 128, 0.52); --tone-border-strong: rgba(134, 239, 172, 0.82); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-orange { --tone-fg: #fdba74; --tone-bg: #4a2b14; --tone-bg-hover: #613a1c; --tone-fg-hover: #fed7aa; --tone-soft: rgba(249, 115, 22, 0.16); --tone-border: rgba(251, 146, 60, 0.56); --tone-border-strong: rgba(253, 186, 116, 0.84); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-red { --tone-fg: #fca5a5; --tone-bg: #4a2024; --tone-bg-hover: #632a30; --tone-fg-hover: #fecaca; --tone-soft: rgba(239, 68, 68, 0.16); --tone-border: rgba(248, 113, 113, 0.56); --tone-border-strong: rgba(252, 165, 165, 0.84); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-purple { --tone-fg: #d8ccff; --tone-bg: #322552; --tone-bg-hover: #43336b; --tone-fg-hover: #ede9fe; --tone-soft: rgba(139, 92, 246, 0.18); --tone-border: rgba(167, 139, 250, 0.58); --tone-border-strong: rgba(196, 181, 253, 0.86); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-teal { --tone-fg: #99f6e4; --tone-bg: #11413d; --tone-bg-hover: #185650; --tone-fg-hover: #ccfbf1; --tone-soft: rgba(20, 184, 166, 0.15); --tone-border: rgba(45, 212, 191, 0.54); --tone-border-strong: rgba(94, 234, 212, 0.82); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-yellow { --tone-fg: #fde68a; --tone-bg: #42360f; --tone-bg-hover: #584818; --tone-fg-hover: #fef08a; --tone-soft: rgba(234, 179, 8, 0.16); --tone-border: rgba(250, 204, 21, 0.56); --tone-border-strong: rgba(253, 224, 71, 0.84); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-cyan { --tone-fg: #a5f3fc; --tone-bg: #0f3d4a; --tone-bg-hover: #155264; --tone-fg-hover: #cffafe; --tone-soft: rgba(6, 182, 212, 0.15); --tone-border: rgba(34, 211, 238, 0.54); --tone-border-strong: rgba(103, 232, 249, 0.82); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-amber { --tone-fg: #fcd34d; --tone-bg: #47320f; --tone-bg-hover: #5f4417; --tone-fg-hover: #fde68a; --tone-soft: rgba(245, 158, 11, 0.16); --tone-border: rgba(251, 191, 36, 0.56); --tone-border-strong: rgba(252, 211, 77, 0.84); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-pink { --tone-fg: #f9a8d4; --tone-bg: #4a2039; --tone-bg-hover: #642b4d; --tone-fg-hover: #fbcfe8; --tone-soft: rgba(236, 72, 153, 0.15); --tone-border: rgba(244, 114, 182, 0.54); --tone-border-strong: rgba(249, 168, 212, 0.82); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "body[data-ds-dark-theme] .drc-tone-gray { --tone-fg: #e5e7eb; --tone-bg: #2d333d; --tone-bg-hover: #3d4552; --tone-fg-hover: #f3f4f6; --tone-soft: rgba(156, 163, 175, 0.14); --tone-border: rgba(156, 163, 175, 0.50); --tone-border-strong: rgba(209, 213, 219, 0.80); --tone-shadow: rgba(0, 0, 0, 0.38); }",
      "",
      "/* 入场与等待动画 */",
      "@keyframes drc-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }",
      "@keyframes drc-breathe { 0%, 100% { opacity: 0.35; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.1); } }",
      "@keyframes drc-pop { from { opacity: 0; transform: translateY(8px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }",
      ".drc-enter > * { animation: drc-rise 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both; }",
      ".drc-knowledge-grid > .drc-kcard { animation: drc-pop 0.36s cubic-bezier(0.2, 0.8, 0.2, 1) both; }",
      ".drc-knowledge-grid > .drc-kcard:nth-child(2) { animation-delay: 55ms; }",
      ".drc-knowledge-grid > .drc-kcard:nth-child(3) { animation-delay: 110ms; }",
      ".drc-knowledge-grid > .drc-kcard:nth-child(4) { animation-delay: 165ms; }",
      ".drc-knowledge-grid > .drc-kcard:nth-child(5) { animation-delay: 220ms; }",
      "",
      "/* 药丸 */",
      ".drc-pills { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }",
      ".drc-pill { display: inline-flex; align-items: center; gap: 3px; max-width: 100%; padding: 1px 6px; border-radius: 999px; border: 1px solid var(--tone-border); background: var(--tone-bg); color: var(--tone-fg); font-family: inherit; font-size: 0.68em; font-weight: 600; line-height: 1.45; white-space: pre-wrap; cursor: default; user-select: none; transition: transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease; }",
      ".drc-pill:hover { transform: translateY(-1px); background: var(--tone-bg-hover); color: var(--tone-fg-hover); border-color: var(--tone-border-strong); }",
      ".drc-pill:active { transform: translateY(0) scale(0.97); transition-duration: 0.06s; }",
      ".drc-pill-sm { padding: 0 5px; font-size: 0.64em; }",
      ".drc-pill-lg { padding: 2px 7px; font-size: 0.72em; }",
      ".drc-pill-bold { font-weight: 680; }",
      "",
      "/* 圆角卡片表格：hover 上浮 + 行悬停 */",
      ".drc-table-card { display: none; }",
      ".drc-table-scroll { overflow-x: auto; }",
      ".drc-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 0.96em; line-height: 1.6; color: var(--drc-text); margin: 4px 0; }",
      ".drc-table th { padding: 10px 14px; text-align: left; font-size: 0.92em; font-weight: 680; color: inherit; background: color-mix(in srgb, var(--drc-text) 5%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--drc-text) 10%, transparent); }",
      ".drc-table th:first-child { border-top-left-radius: 10px; }",
      ".drc-table th:last-child { border-top-right-radius: 10px; }",
      ".drc-table td { padding: 10px 14px; vertical-align: top; border-bottom: 1px solid color-mix(in srgb, var(--drc-text) 8%, transparent); transition: background-color 0.18s ease; }",
      ".drc-table tbody tr:last-child td { border-bottom: 0; }",
      ".drc-table tbody tr:hover td { background: var(--drc-hover); }",
      ".drc-table-caption { margin-top: 6px; font-size: 0.86em; line-height: 1.55; color: var(--drc-text-2); }",
      "",
      "/* hero */",
      ".drc-hero { position: relative; overflow: hidden; padding: 22px 24px; border: 1px solid var(--drc-line); border-radius: calc(var(--drc-radius) + 2px); background: var(--drc-surface); transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.24s ease, border-color 0.24s ease; }",
      ".drc-hero::after { content: \"\"; position: absolute; top: -80px; right: -70px; width: 220px; height: 220px; border-radius: 50%; display: none; }",
      ".drc-hero:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--drc-link) 36%, var(--drc-line)); box-shadow: var(--drc-shadow); }",
      ".drc-hero > * { position: relative; z-index: 1; }",
      ".drc-hero-eyebrow { margin-bottom: 6px; font-size: 0.78em; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; color: var(--drc-link); }",
      ".drc-hero-title { margin: 0 0 8px; font-size: clamp(1.45em, 2.4vw, 1.85em); font-weight: 850; line-height: 1.3; letter-spacing: -0.01em; color: var(--drc-text); }",
      ".drc-hero-sub { font-size: 1.02em; line-height: 1.7; font-weight: 500; color: var(--drc-text-2); }",
      ".drc-hero .drc-pills { margin-top: 13px; }",
      "",
      "/* callout */",
      ".drc-callout { padding: 14px 17px 15px; border: 1px solid var(--tone-border); border-left: 4px solid var(--tone-fg); border-radius: var(--drc-radius); background: var(--drc-surface); transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.22s ease, border-color 0.22s ease; }",
      ".drc-callout:hover { transform: translateY(-2px); border-color: var(--tone-border-strong); border-left-color: var(--tone-fg); box-shadow: 0 10px 24px -14px var(--tone-shadow); }",
      ".drc-callout-title { margin-bottom: 4px; font-size: 1.02em; font-weight: 780; line-height: 1.45; color: var(--tone-fg); }",
      ".drc-callout-body { font-size: 0.98em; line-height: 1.75; color: var(--drc-text); white-space: pre-wrap; }",
      ".drc-callout-list { margin: 6px 0 0; padding-left: 1.3em; font-size: 0.98em; line-height: 1.75; color: var(--drc-text); }",
      ".drc-callout-list li { margin: 2px 0; }",
      ".drc-callout-list li::marker { color: var(--tone-fg); font-weight: 700; }",
      "",
      "/* knowledge 卡片 */",
      ".drc-knowledge-title { margin-bottom: 10px; font-size: 1.12em; font-weight: 820; line-height: 1.4; color: var(--drc-text); }",
      ".drc-knowledge-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; align-items: stretch; }",
      ".drc-kcard { position: relative; display: flex; flex-direction: column; overflow: hidden; padding: 16px 18px; border: 1px solid var(--tone-border); border-radius: var(--drc-radius); background: var(--tone-bg); color: var(--drc-text); cursor: pointer; transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.24s ease, border-color 0.24s ease, background 0.24s ease; }",
      ".drc-kcard::before { content: \"\"; position: absolute; inset: 0 0 auto 0; height: 3px; display: none; }",
      ".drc-kcard:hover { transform: translateY(-3px); border-color: var(--tone-border-strong); box-shadow: 0 12px 24px -16px var(--tone-shadow); background: var(--tone-bg-hover); }",
      ".drc-kcard:hover::before { opacity: 1; }",
      ".drc-kcard-eyebrow { margin-bottom: 3px; font-size: 0.74em; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; color: var(--tone-fg); }",
      ".drc-kcard-title { font-size: 1.16em; font-weight: 820; line-height: 1.35; color: var(--drc-text); transition: color 0.2s ease; }",
      ".drc-kcard:hover .drc-kcard-title { color: var(--tone-fg); }",
      ".drc-kcard-sub { margin-top: 3px; font-size: 0.875em; font-weight: 600; line-height: 1.55; color: var(--drc-text-2); }",
      ".drc-kcard-body { margin-top: 8px; font-size: 0.96em; line-height: 1.7; color: var(--drc-text); white-space: pre-wrap; }",
      ".drc-kcard .drc-pills { margin-top: 9px; }",
      ".drc-kcard-foot { margin-top: auto; padding-top: 8px; font-size: 0.84em; line-height: 1.6; color: var(--drc-text-2); }",
      ".drc-kcard-foot::before { content: \"\"; display: block; height: 1px; margin-bottom: 8px; background: var(--tone-border); }",
      ".drc-section { margin-top: 11px; }",
      ".drc-section-title { margin-bottom: 3px; font-size: 0.89em; font-weight: 780; letter-spacing: 0.01em; line-height: 1.5; color: var(--tone-fg); }",
      ".drc-section-body { font-size: 0.95em; line-height: 1.7; color: var(--drc-text); white-space: pre-wrap; }",
      ".drc-section-list { margin: 4px 0 0; padding-left: 1.25em; font-size: 0.95em; line-height: 1.7; color: var(--drc-text); }",
      ".drc-section-list li { margin: 2px 0; }",
      ".drc-section-list li::marker { color: var(--tone-fg); }",
      ".drc-formula { margin: 7px 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; }",
      ".drc-md { display: inline; }",
      ".drc-md > div { display: inline; font: inherit; color: inherit; line-height: inherit; }",
      ".drc-md > div > p { display: inline; margin: 0; }",
      ".drc-md-block { display: block; min-width: 0; }",
      ".drc-md-block > div { display: block; font: inherit; color: inherit; line-height: inherit; }",
      ".drc-md-block > div > :first-child { margin-top: 0 !important; }",
      ".drc-md-block > div > :last-child { margin-bottom: 0 !important; }",
      ".drc-md .katex { font-size: 1.04em; }",
      ".drc-md .katex-display { display: block; margin: 6px 0; overflow-x: auto; overflow-y: hidden; }",
      "/* rich-ui 行内公式：宿主 MarkdownText 会包一层块级 div/p，压回行内避免每个公式独占一行。 */",
      ".ru-math:not(.ru-math-display) { display: inline; }",
      ".ru-math:not(.ru-math-display) > div { display: inline; font: inherit; color: inherit; line-height: inherit; }",
      ".ru-math:not(.ru-math-display) > div > p { display: inline; margin: 0; }",
      "",
      "/* 自绘 SVG：固定浅色画布，深色线条在亮/暗主题下都清晰 */",
      ".drc-svg-card { padding: 12px; border: 1px solid var(--drc-line); border-radius: var(--drc-radius); background: #ffffff; overflow: hidden; transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.24s ease, border-color 0.24s ease; }",
      ".drc-svg-card:hover { transform: translateY(-2px); border-color: var(--drc-line-strong); box-shadow: var(--drc-shadow); }",
      ".drc-svg-body svg { display: block; width: 100%; height: auto; max-width: 100%; }",
      "",
      "/* 图片与图廊 */",
      ".drc-figure { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--drc-line); border-radius: var(--drc-radius); background: var(--drc-surface); break-inside: avoid; transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.24s ease, border-color 0.24s ease; }",
      ".drc-figure:hover { transform: translateY(-3px); border-color: var(--drc-line-strong); box-shadow: var(--drc-shadow); }",
      ".drc-figure-media { display: block; overflow: hidden; background: var(--drc-surface-2); line-height: 0; cursor: pointer; }",
      ".drc-figure-media img { display: block; width: 100%; height: auto; object-fit: contain; background: var(--drc-surface-2); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1); }",
      ".drc-figure:hover .drc-figure-media img { transform: scale(1.025); }",
      ".drc-figure-fail { display: flex; align-items: center; justify-content: center; min-height: 126px; padding: 24px 16px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ec1313) 7%, var(--drc-surface)); color: var(--drc-link); font-size: 0.92em; line-height: 1.6; text-align: center; cursor: pointer; transition: background-color 0.18s ease, color 0.18s ease; }",
      ".drc-figure-fail:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ec1313) 12%, var(--drc-surface)); color: var(--dsw-alias-state-error-primary, #ec1313); }",
      ".drc-figure-cap { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; padding: 9px 14px; border-top: 1px solid var(--drc-line); background: var(--drc-surface); font-size: 0.875em; line-height: 1.55; color: var(--drc-text-2); }",
      ".drc-figure-cap-text { flex: 1 1 120px; min-width: 0; }",
      ".drc-link { color: var(--drc-link); text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px; cursor: pointer; border-radius: 4px; transition: color 0.16s ease, text-decoration-color 0.16s ease; }",
      ".drc-link:hover { text-decoration-color: currentColor; }",
      ".drc-link:focus-visible { outline: 2px solid var(--drc-link); outline-offset: 2px; }",
      ".drc-gallery-title { margin-bottom: 9px; font-size: 1.06em; font-weight: 800; line-height: 1.45; color: var(--drc-text); }",
      ".drc-gallery-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 11px; }",
      "",
      "/* 空态 / 解析错误 / 生成中 */",
      ".drc-empty { padding: 12px 15px; border: 1px dashed var(--drc-line-strong); border-radius: var(--drc-radius-sm); color: var(--drc-text-2); font-size: 0.92em; line-height: 1.6; }",
      ".drc-error { padding: 12px 15px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #ec1313) 42%, transparent); border-radius: var(--drc-radius-sm); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ec1313) 8%, var(--drc-surface)); color: var(--drc-text); font-size: 0.92em; }",
      ".drc-error-title { margin-bottom: 6px; font-weight: 750; line-height: 1.5; color: var(--dsw-alias-state-error-primary, #ec1313); }",
      ".drc-error pre { margin: 0; padding: 0; max-height: 180px; overflow: auto; white-space: pre-wrap; border: 0; background: transparent; color: var(--drc-text-2); font-family: var(--drc-mono); font-size: 0.9em; }",
      ".drc-pending { display: inline-flex; align-items: center; gap: 8px; padding: 10px 14px; border: 1px dashed var(--drc-line-strong); border-radius: var(--drc-radius-sm); color: var(--drc-text-2); font-size: 0.92em; }",
      ".drc-pending-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--drc-link); animation: drc-breathe 1.25s ease-in-out infinite; }",
      "",
      "/* 原生 Markdown 正文内嵌增强：不产生任何包裹卡片，文字/表格天然融入回答本体 */",
      ".drc-prose { color: inherit; }",
      ".drc-prose.drc-prose strong { font-weight: 800; color: inherit; }",
      ".drc-prose.drc-prose b { font-weight: 800; color: inherit; }",
      ".drc-prose.drc-prose h1 { margin: 0.95em 0 0.42em; font-size: 1.78em; font-weight: 820; line-height: 1.28; letter-spacing: -0.02em; color: inherit; }",
      ".drc-prose.drc-prose h2 { margin: 0.95em 0 0.38em; font-size: 1.42em; font-weight: 800; line-height: 1.32; letter-spacing: -0.015em; color: inherit; }",
      ".drc-prose.drc-prose h3 { margin: 0.85em 0 0.3em; font-size: 1.2em; font-weight: 700; line-height: 1.42; color: inherit; }",
      ".drc-prose.drc-prose h4 { margin: 0.75em 0 0.28em; font-size: 1.05em; font-weight: 680; line-height: 1.5; color: inherit; }",
      ".drc-prose.drc-prose h5, .drc-prose.drc-prose h6 { margin: 0.7em 0 0.25em; font-size: 0.95em; font-weight: 620; line-height: 1.5; color: inherit; }",
      ".drc-prose.drc-prose em { font-size: 0.88em; font-style: italic; color: inherit; }",
      ".drc-prose.drc-prose del { color: var(--dsw-alias-label-secondary, var(--drc-text-2)); text-decoration: none; opacity: 0.82; }",
      ".drc-prose code.drc-emph, .drc-prose td code.drc-emph, .drc-prose th code.drc-emph { padding: 0; border: 0; border-radius: 0; background: transparent; color: inherit; font-family: inherit; font-size: 1em; line-height: inherit; white-space: pre-wrap; }",
      ".drc-prose code.drc-emph-bold { font-weight: 800; }",
      ".drc-prose code.drc-emph-dim { color: var(--dsw-alias-label-secondary, var(--drc-text-2)); opacity: 0.78; }",
      ".drc-prose code.drc-emph-small { font-size: 0.82em; font-style: italic; }",
      ".drc-prose code.drc-emph-h3 { font-size: 1.12em; font-weight: 700; }",
      ".drc-prose code.drc-emph-h2 { font-size: 1.24em; font-weight: 800; }",
      ".drc-prose code.drc-emph-h1 { font-size: 1.36em; font-weight: 860; }",
      ".drc-prose.drc-prose table { display: table; width: 100%; margin: 0.9em 0; border: 0; border-collapse: separate; border-spacing: 0; border-radius: 10px; overflow: hidden; font-size: 0.96em; line-height: 1.6; color: inherit; background: transparent; }",
      ".drc-prose.drc-prose thead { background: color-mix(in srgb, currentColor 5%, transparent); }",
      ".drc-prose.drc-prose th { padding: 10px 14px; text-align: left; font-size: 0.92em; font-weight: 700; color: inherit; background: transparent; border: 0; border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent); }",
      ".drc-prose.drc-prose td { padding: 10px 14px; vertical-align: top; color: inherit; background: transparent; border: 0; border-bottom: 1px solid color-mix(in srgb, currentColor 8%, transparent); }",
      ".drc-prose.drc-prose tbody tr:last-child td { border-bottom: 0; }",
      ".drc-prose.drc-prose tbody tr:hover td { background: color-mix(in srgb, currentColor 3.5%, transparent); }",
      ".drc-prose.drc-prose td:first-child { font-weight: 600; }",
      ".drc-prose.drc-prose blockquote { margin: 0.9em 0; padding: 0.05em 1em; border-left: 3px solid color-mix(in srgb, currentColor 18%, transparent); color: var(--dsw-alias-label-secondary, var(--drc-text-2)); }",
      ".drc-prose.drc-prose hr { margin: 1.35em 0; border: 0; border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent); }",
      "",
      "@media (prefers-reduced-motion: reduce) {",
      "  .drc-scope, .drc-scope * { animation: none !important; transition: none !important; }",
      "  .drc-scope *:hover { transform: none !important; }",
      "  .drc-scope .drc-figure:hover .drc-figure-media img { transform: none !important; }",
      "}",
    ].join('\n');


    const STYLE_ID = 'dsh-rich-content-style';
    const TONE_NAMES = ['blue', 'cyan', 'green', 'amber', 'red', 'purple', 'pink', 'gray'];
    const TONE_ALIASES = { teal: 'cyan', orange: 'amber', yellow: 'amber' };
    const TONE_ALL = TONE_NAMES.concat(Object.keys(TONE_ALIASES));

    function toneKey(name, fallback) {
      const raw = String(name || '').toLowerCase();
      const key = TONE_ALIASES[raw] || raw;
      if (TONE_NAMES.indexOf(key) !== -1) return key;
      const fbRaw = String(fallback || 'blue').toLowerCase();
      return TONE_NAMES.indexOf(fbRaw) !== -1 ? fbRaw : 'blue';
    }
    function pickTone(i) {
      const n = TONE_NAMES.length;
      return TONE_NAMES[((i % n) + n) % n];
    }

    // ---------- LaTeX：复用 DSH 原生 MarkdownText（内嵌 KaTeX，不重复打包字体/样式） ----------
    function splitMathSegments(input) {
      const text = String(input == null ? '' : input);
      const segs = []; let buf = ''; let i = 0;
      const flush = () => { if (buf) { segs.push({ type: 'text', value: buf }); buf = ''; } };
      while (i < text.length) {
        const two = text.slice(i, i + 2);
        if (two === '$$' || two === '\\[' || two === '\\(') {
          const display = two === '$$' || two === '\\[';
          const close = two === '$$' ? '$$' : (two === '\\[' ? '\\]' : '\\)');
          const end = text.indexOf(close, i + 2);
          if (end > i + 2) { flush(); segs.push({ type: 'math', value: text.slice(i + 2, end), display }); i = end + close.length; continue; }
        }
        if (text[i] === '$' && text[i + 1] !== '$') {
          let j = i + 1; let found = -1;
          while (j < text.length) { if (text[j] === '\\') { j += 2; continue; } if (text[j] === '$') { found = j; break; } j++; }
          if (found > i + 1) { flush(); segs.push({ type: 'math', value: text.slice(i + 1, found), display: false }); i = found + 1; continue; }
        }
        buf += text[i++];
      }
      flush();
      return segs;
    }
    const CJK_SPLIT = /([\u2E80-\u9FFF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF]+)/;
    const CJK_ONLY = /^[\u2E80-\u9FFF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF]+$/;
    function autoMathRuns(text) {
      const out = [];
      for (const part of String(text || '').split(CJK_SPLIT)) {
        if (!part) continue;
        if (CJK_ONLY.test(part)) { out.push(part); continue; }
        const lead = (part.match(/^\s+/) || [''])[0];
        const trail = (part.match(/\s+$/) || [''])[0];
        const core = part.slice(lead.length, part.length - trail.length);
        const signal = /\\[a-zA-Z]+/.test(core) || /\^\{|\^[A-Za-z0-9(]|_[A-Za-z0-9{]/.test(core) || (core.includes('=') && /[A-Za-z0-9|]/.test(core));
        const protect = /https?:\/\/|`/.test(core);
        if (core && !protect && core.length <= 800 && signal) {
          if (lead) out.push(lead);
          out.push({ math: core });
          if (trail) out.push(trail);
        } else out.push(part);
      }
      return out;
    }
    // 模型偶尔把 TeX 命令多转义一层（`\\Omega` 而不是 `\Omega`），KaTeX 会把 `\\` 当换行。
    // 只把紧贴多字母命令名的连续反斜杠收成一个；`\\` 后跟空格、换行或单个字母（矩阵换行）不动。
    function normalizeTexEscapes(input) {
      return String(input == null ? '' : input).replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\');
    }
    // 裸公式兜底：模型偶尔在文本里直接写 Unicode 假 LaTeX（如 e^{jω}、ω=π、Σ_{n=0}^{N−1}）而没有 $...$。
    // 这里只包装“明显是公式”的连续片段，已有的 $...$/$$...$$/代码/链接原样保护；Unicode 符号转成 TeX。
const AM_GREEK = { 'α':'\\alpha', 'β':'\\beta', 'γ':'\\gamma', 'δ':'\\delta', 'ε':'\\varepsilon', 'ζ':'\\zeta', 'η':'\\eta', 'θ':'\\theta', 'ι':'\\iota', 'κ':'\\kappa', 'λ':'\\lambda', 'μ':'\\mu', 'ν':'\\nu', 'ξ':'\\xi', 'π':'\\pi', 'ρ':'\\rho', 'σ':'\\sigma', 'ς':'\\varsigma', 'τ':'\\tau', 'υ':'\\upsilon', 'φ':'\\varphi', 'χ':'\\chi', 'ψ':'\\psi', 'ω':'\\omega', 'Γ':'\\Gamma', 'Δ':'\\Delta', 'Θ':'\\Theta', 'Λ':'\\Lambda', 'Ξ':'\\Xi', 'Π':'\\Pi', 'Σ':'\\Sigma', 'Υ':'\\Upsilon', 'Φ':'\\Phi', 'Ψ':'\\Psi', 'Ω':'\\Omega', 'ϕ':'\\phi', 'ϵ':'\\epsilon' };
const AM_SYMBOL = { '−':'-', '–':'-', '×':'\\times', '÷':'\\div', '·':'\\cdot', '⋅':'\\cdot', '±':'\\pm', '∓':'\\mp', '≤':'\\le', '≥':'\\ge', '≠':'\\ne', '≈':'\\approx', '≡':'\\equiv', '∼':'\\sim', '∝':'\\propto', '→':'\\to', '←':'\\leftarrow', '↔':'\\leftrightarrow', '⇒':'\\Rightarrow', '⇔':'\\Leftrightarrow', '∞':'\\infty', '∑':'\\sum', '∏':'\\prod', '∫':'\\int', '∂':'\\partial', '∇':'\\nabla', '√':'\\surd', '∈':'\\in', '∉':'\\notin', '⊂':'\\subset', '⊃':'\\supset', '⊆':'\\subseteq', '⊇':'\\supseteq', '∪':'\\cup', '∩':'\\cap', '∅':'\\emptyset', '∀':'\\forall', '∃':'\\exists', '∠':'\\angle', '⊥':'\\perp', '∥':'\\parallel', '⊕':'\\oplus', '⊗':'\\otimes', '∴':'\\therefore', '∵':'\\because', '°':'^{\\circ}', '′':"'", '″':"''", '…':'\\dots', '⋯':'\\cdots', 'ℝ':'\\mathbb{R}', 'ℂ':'\\mathbb{C}', 'ℕ':'\\mathbb{N}', 'ℤ':'\\mathbb{Z}', 'ℚ':'\\mathbb{Q}', 'ℓ':'\\ell', 'ℏ':'\\hbar', 'ℯ':'e', 'ℊ':'g', 'ℴ':'o' };
const AM_SUP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-','⁼':'=','⁽':'(','⁾':')','ⁿ':'n','ⁱ':'i','ᵀ':'T','ᵏ':'k','ˣ':'x','ʸ':'y','ᵃ':'a','ᵇ':'b','ᶜ':'c','ᵈ':'d','ᵉ':'e','ᶠ':'f','ᵍ':'g','ʰ':'h','ʲ':'j','ˡ':'l','ᵐ':'m','ᵒ':'o','ᵖ':'p','ʳ':'r','ˢ':'s','ᵗ':'t','ᵘ':'u','ᵛ':'v','ʷ':'w','ᶻ':'z' };
const AM_SUB = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-','₌':'=','₍':'(','₎':')','ₙ':'n','ᵢ':'i','ₖ':'k','ₓ':'x','ₐ':'a','ₑ':'e','ₒ':'o','ₕ':'h','ⱼ':'j','ₗ':'l','ₘ':'m','ₚ':'p','ᵣ':'r','ₛ':'s','ₜ':'t','ᵤ':'u','ᵥ':'v' };
const AM_FUNCS = new Set(['cos','sin','tan','sec','csc','cot','arcsin','arccos','arctan','sinh','cosh','tanh','log','ln','lg','exp','lim','max','min','sup','inf','sinc','rect','sgn','sign','fft','ifft','fft2','abs','arg','det','mod','gcd','lcm']);
const AM_STOP = new Set(['and','or','the','is','are','was','were','be','been','of','to','in','on','at','by','for','with','from','as','into','onto','than','then','that','this','these','those','it','its','we','you','they','he','she','i','can','could','may','might','will','would','shall','should','must','do','does','did','not','no','yes','but','if','else','when','where','while','which','who','what','how','why','so','such','via','use','used','using','see','let','get','set','has','have','had','also','only','just','all','any','each','both','more','most','some','many','much','very','here','there']);
function amUnicodeToTex(input) {
  const s = String(input == null ? '' : input); let out = ''; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') { out += ch; i++; if (i < s.length) { out += s[i]; i++; } continue; }
    if (AM_SUP[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUP[s[i]] !== undefined) { t += AM_SUP[s[i]]; i++; } out += '^{' + t + '}'; continue; }
    if (AM_SUB[ch] !== undefined) { let t = ''; while (i < s.length && AM_SUB[s[i]] !== undefined) { t += AM_SUB[s[i]]; i++; } out += '_{' + t + '}'; continue; }
    if (AM_GREEK[ch] !== undefined) { out += AM_GREEK[ch]; if (/[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (AM_SYMBOL[ch] !== undefined) { const sym = AM_SYMBOL[ch]; out += sym; if (/\\[A-Za-z]+$/.test(sym) && /[A-Za-z0-9]/.test(s[i + 1] || '')) out += ' '; i++; continue; }
    if (ch === '%' || ch === '#') { out += '\\' + ch; i++; continue; }
    out += ch; i++;
  }
  return out;
}
function amNormalizeEscapes(input) { return String(input == null ? '' : input).replace(/\\{2,}(?=[A-Za-z]{2,})/g, '\\'); }
const AM_OPNAMES = { arcsin:'\\arcsin', arccos:'\\arccos', arctan:'\\arctan', sinh:'\\sinh', cosh:'\\cosh', tanh:'\\tanh', sinc:'\\operatorname{sinc}', rect:'\\operatorname{rect}', sign:'\\operatorname{sign}', sin:'\\sin', cos:'\\cos', tan:'\\tan', sec:'\\sec', csc:'\\csc', cot:'\\cot', log:'\\log', ln:'\\ln', lg:'\\lg', exp:'\\exp', lim:'\\lim', max:'\\max', min:'\\min', sgn:'\\operatorname{sgn}' };
function amMathTex(src) {
  let t = amNormalizeEscapes(amUnicodeToTex(src));
  t = t.replace(/>=/g, '\\ge ').replace(/<=/g, '\\le ').replace(/!=/g, '\\ne ').replace(/->/g, '\\to ').replace(/=>/g, '\\Rightarrow ');
  t = t.replace(/(?<![A-Za-z\\])(arcsin|arccos|arctan|sinh|cosh|tanh|sinc|rect|sign|sin|cos|tan|sec|csc|cot|log|ln|lg|exp|lim|max|min|sgn)(?=[0-9A-Za-z(])/g, (m) => AM_OPNAMES[m] + ' ');
  return t;
}
function amBalanced(s) {
  let p = 0, b = 0, c = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]; if (ch === '\\') { i++; continue; }
    if (ch === '(') p++; else if (ch === ')') p--;
    else if (ch === '[') b++; else if (ch === ']') b--;
    else if (ch === '{') c++; else if (ch === '}') c--;
    if (p < 0 || b < 0 || c < 0) return false;
  }
  return p === 0 && b === 0 && c === 0;
}
function amAccept(core) {
  if (!core || core.length > 600) return null;
  if (/https?:\/\/|www\.|`/.test(core)) return null;
  if (/^[A-Za-z]:[\\\/]/.test(core)) return null;
  if (!amBalanced(core)) return null;
  if (/[=+\-−*\/·×÷±∓^_<>\\,;:]$/.test(core)) return null;
  if (/^[*\/×÷^_]/.test(core)) return null;
  const visible = core.replace(/\\[A-Za-z]+/g, ' ');
  const words = visible.match(/[A-Za-z]{2,}/g) || [];
  let prose = 0;
  for (const w of words) { const lw = w.toLowerCase(); if (AM_STOP.has(lw)) return null; if (!AM_FUNCS.has(lw)) prose++; }
  if (prose >= 2) return null;
  const hasRel = /[=<>≤≥≠≈≡→←↔⇒⇔∈∉⊂⊃⊆⊇∝]/.test(core);
  const hasScript = /\^\{|_\{/.test(core);
  const hasBareScript = /[\^_][A-Za-z0-9]/.test(core);
  const hasCaret = /\^[A-Za-z0-9(]/.test(core);
  const hasUniScript = /[\u2070-\u209F]/.test(core);
  const hasGreek = /[\u0370-\u03FF]/.test(core);
  const hasCmd = /\\[A-Za-z]{2,}/.test(core);
  const hasOp = /[+\-−*\/·×÷±∓]/.test(core);
  const hasCall = /[A-Za-z][A-Za-z0-9']*\s*\(/.test(core);
  const hasFunc = /\b(?:cos|sin|tan|sec|csc|cot|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|lg|exp|lim|max|min|sup|inf|sinc|rect|sgn|sign|fft|ifft)\b/.test(core);
  const signal = hasCmd || hasScript || hasCaret || hasUniScript || (hasBareScript && (hasRel || hasGreek || hasOp)) || (hasGreek && (hasRel || hasOp || hasCall || core.length <= 24)) || (hasFunc && hasOp) || (hasRel && (hasOp || hasCall || hasFunc || hasGreek || core.length <= 48));
  if (!signal) return null;
  return amMathTex(core);
}
const AM_RUN = /[A-Za-z0-9 \t+\-−=^_()[\]{}<>|.,:;!?~'%\\\/·×÷±∓≤≥≠≈≡→←↔⇒⇔∞∑∏∫∂∇√∈∉⊂⊃⊆⊇∪∩∅∀∃∠⊥∥⊕⊗∴∵°′″…\u0370-\u03FF\u2070-\u209F]+/g;
const AM_PROTECT = /(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\.|[^$\n\\])+?)(?<!\\)\$|`[^`\n]+`|!?\[[^\]\n]*\]\([^)\s]+\)|\[\[[A-Za-z_][A-Za-z0-9_-]{0,63}\]\]/g;
function amScanGap(gap) {
  let out = ''; let last = 0; let m; AM_RUN.lastIndex = 0;
  while ((m = AM_RUN.exec(gap))) {
    let a = m.index; let b = a + m[0].length;
    while (a < b && /[ \t]/.test(gap[a])) a++;
    while (b > a && /[ \t.,;:!?]/.test(gap[b - 1])) b--;
    while (a < b && /[,;:]/.test(gap[a])) a++;
    const tex = amAccept(gap.slice(a, b));
    if (tex) { out += gap.slice(last, a) + '$' + tex + '$'; last = b; }
  }
  return out + gap.slice(last);
}
function amAutoMathText(input) {
  const text = String(input == null ? '' : input);
  if (!text) return text;
  let out = ''; let last = 0; let m; AM_PROTECT.lastIndex = 0;
  while ((m = AM_PROTECT.exec(text))) {
    if (m.index > last) out += amScanGap(text.slice(last, m.index));
    let repl;
    if (m[1] !== undefined) repl = '$$' + amMathTex(m[1]) + '$$';
    else if (m[2] !== undefined) repl = '\\[' + amMathTex(m[2]) + '\\]';
    else if (m[3] !== undefined) repl = '\\(' + amMathTex(m[3]) + '\\)';
    else if (m[4] !== undefined) repl = '$' + amMathTex(m[4]) + '$';
    else repl = m[0];
    out += repl; last = m.index + m[0].length;
    if (m[0].length === 0) AM_PROTECT.lastIndex++;
  }
  if (last < text.length) out += amScanGap(text.slice(last));
  return out;
}
    function prepareMathMarkdown(input) {
      const text = String(input == null ? '' : input);
      const segs = splitMathSegments(text);
      return segs.map((s) => {
        if (s.type !== 'math') return amAutoMathText(s.value);
        const tex = amMathTex(s.value);
        return s.display ? '\n$$\n' + tex + '\n$$\n' : '$' + tex + '$';
      }).join('');
    }
    function MathText(props) {
      const raw = String(props.text == null ? '' : props.text);
      if (!raw) return null;
      const block = props.block === true || props.inline === false;
      return h('span', { className: 'drc-md' + (block ? ' drc-md-block' : '') },
        h(MarkdownText, { text: prepareMathMarkdown(raw), labels: MD_LABELS, variant: block ? 'body' : 'compact' })
      );
    }

    function safeParse(code) {
      const s = String(code == null ? '' : code).trim();
      if (!s) return null;
      try { return JSON.parse(s); } catch (e) { return null; }
    }

    function mdTable(text) {
      const lines = String(text || '').split(/\r?\n/).map((x) => x.trim()).filter((x) => x.includes('|'));
      const rows = [];
      for (const line of lines) {
        if (/^\|?\s*:?-{2,}/.test(line)) continue;
        let s = line;
        if (s.startsWith('|')) s = s.slice(1);
        if (s.endsWith('|')) s = s.slice(0, -1);
        rows.push(s.split('|').map((c) => c.trim()));
      }
      if (!rows.length) return { headers: null, rows: [] };
      return { headers: rows[0], rows: rows.slice(1) };
    }
    function normalizeTable(code) {
      const parsed = safeParse(code);
      if (Array.isArray(parsed)) return { headers: null, rows: parsed.map((r) => Array.isArray(r) ? r : [r]) };
      if (parsed && typeof parsed === 'object') {
        return {
          headers: Array.isArray(parsed.headers) ? parsed.headers : null,
          rows: Array.isArray(parsed.rows) ? parsed.rows.map((r) => Array.isArray(r) ? r : [r]) : [],
          caption: parsed.caption || '',
        };
      }
      return mdTable(code);
    }

    function parseItems(code) {
      const parsed = safeParse(code);
      let arr = null;
      if (Array.isArray(parsed)) arr = parsed;
      else if (parsed && Array.isArray(parsed.items)) arr = parsed.items;
      else if (parsed && Array.isArray(parsed.pills)) arr = parsed.pills;
      if (arr) return arr.map((it) => typeof it === 'string' ? { text: it } : (it && typeof it === 'object' ? it : { text: String(it) }));
      return String(code || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map((line, i) => {
        let s = line.replace(/^[-*•]\s*/, '');
        let tone = null;
        const m1 = /^\[([a-zA-Z]+)\]\s*(.*)$/.exec(s);
        if (m1 && TONE_ALL.indexOf(m1[1].toLowerCase()) !== -1) { tone = m1[1].toLowerCase(); s = m1[2]; }
        else {
          const m2 = /^([a-zA-Z]+)\s*[:：]\s*(.*)$/.exec(s);
          if (m2 && TONE_ALL.indexOf(m2[1].toLowerCase()) !== -1) { tone = m2[1].toLowerCase(); s = m2[2]; }
        }
        return { text: s, tone: tone || pickTone(i) };
      });
    }

    function Pill(props) {
      const cls = ['drc-pill', 'drc-tone-' + toneKey(props.tone, 'blue')];
      if (props.small) cls.push('drc-pill-sm');
      if (props.large) cls.push('drc-pill-lg');
      if (props.bold) cls.push('drc-pill-bold');
      const c = props.children;
      const inner = (typeof c === 'string' || typeof c === 'number') ? h(MathText, { text: String(c) }) : c;
      return h('span', { className: cls.join(' ') }, inner);
    }

    function PillsBlock(props) {
      const items = useMemo(() => parseItems(props.code), [props.code]);
      if (!items.length) return h(Empty, { text: '没有可显示的药丸标签' });
      return h('div', { className: 'drc-pills' }, items.map((it, i) => h(Pill, { key: i, tone: it.tone || pickTone(i) }, it.text || it.label || '')));
    }

    function renderInline(text, block) {
      const raw = String(text == null ? '' : text);
      if (!raw) return null;
      return h(MathText, { text: raw, block: block === true });
    }

    function TableBlock(props) {
      const data = useMemo(() => normalizeTable(props.code), [props.code]);
      if (!data.rows.length && !data.headers) return h(Empty, { text: '空表格：请用 Markdown 管道表格或 JSON rows' });
      return h('div', { className: 'drc-table-embed' },
        h('div', { className: 'drc-table-scroll' },
          h('table', { className: 'drc-table' },
            data.headers ? h('thead', null, h('tr', null, data.headers.map((cell, ci) => h('th', { key: ci },
              renderInline(typeof cell === 'string' ? cell : String(cell && cell.text != null ? cell.text : '')))))) : null,
            h('tbody', null, data.rows.map((row, ri) => h('tr', { key: ri },
              row.map((cell, ci) => {
                const obj = cell && typeof cell === 'object' ? cell : null;
                const raw = obj ? (obj.text != null ? obj.text : (obj.label != null ? obj.label : '')) : cell;
                return h('td', { key: ci }, renderInline(String(raw == null ? '' : raw)));
              })
            )))
          )
        ),
        data.caption ? h('div', { className: 'drc-table-caption' }, renderInline(data.caption)) : null
      );
    }

    function HeroBlock(props) {
      const parsed = useMemo(() => {
        const p = safeParse(props.code);
        return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
      }, [props.code]);
      let eyebrow = '', title = '', subtitle = '', points = [];
      if (parsed) {
        eyebrow = parsed.eyebrow || '';
        title = parsed.title || parsed.heading || '';
        subtitle = parsed.subtitle || parsed.body || '';
        const pts = parsed.points || parsed.highlights || parsed.pills || [];
        points = Array.isArray(pts) ? pts : [];
      } else {
        const lines = String(props.code || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        if (lines.length) title = lines[0].replace(/^#+\s*/, '');
        points = lines.slice(1).map((x) => x.replace(/^[-*•]\s*/, ''));
      }
      if (!title && !subtitle && !points.length) return h(Empty, { text: '空的 hero 块' });
      return h('div', { className: 'drc-hero' },
        eyebrow ? h('div', { className: 'drc-hero-eyebrow' }, renderInline(eyebrow)) : null,
        title ? h('div', { className: 'drc-hero-title' }, renderInline(title)) : null,
        subtitle ? h('div', { className: 'drc-hero-sub' }, renderInline(subtitle)) : null,
        points.length ? h('div', { className: 'drc-pills' }, points.map((p, i) => {
          const o = typeof p === 'string' ? { text: p } : (p || {});
          return h(Pill, { key: i, small: true, tone: o.tone || pickTone(i) }, o.text || o.label || '');
        })) : null
      );
    }

    function CalloutBlock(props) {
      let tone = 'amber', title = '', body = '', bullets = [];
      const parsed = safeParse(props.code);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        tone = parsed.tone || tone;
        title = parsed.title || '';
        body = parsed.body || parsed.text || '';
        bullets = Array.isArray(parsed.bullets || parsed.points) ? (parsed.bullets || parsed.points) : [];
      } else {
        const lines = String(props.code || '').split(/\r?\n/);
        const rest = [];
        for (const line of lines) {
          const s = line.trim();
          if (!s) continue;
          if (s.startsWith('#')) {
            const heading = s.replace(/^#+\s*/, '');
            if (!title) title = heading; else rest.push(heading);
          } else if (/^[-*•]\s+/.test(s)) {
            bullets.push(s.replace(/^[-*•]\s+/, ''));
          } else {
            rest.push(s);
          }
        }
        body = rest.join('\n');
      }
      if (!title && !body && !bullets.length) return h(Empty, { text: '空的 callout 块' });
      return h('div', { className: 'drc-callout drc-tone-' + toneKey(tone, 'amber') },
        title ? h('div', { className: 'drc-callout-title' }, renderInline(title)) : null,
        body ? h('div', { className: 'drc-callout-body' }, renderInline(body, true)) : null,
        bullets.length ? h('ul', { className: 'drc-callout-list' }, bullets.map((b, i) => h('li', { key: i },
          renderInline(typeof b === 'string' ? b : (b && b.text ? b.text : ''))))) : null
      );
    }

    function CardSection(props) {
      const s = props.section || {};
      if (typeof s === 'string') return h('div', { className: 'drc-section' }, h('div', { className: 'drc-section-body' }, renderInline(s, true)));
      const tone = toneKey(s.tone || props.tone, 'blue');
      return h('div', { className: 'drc-section drc-tone-' + tone },
        s.title ? h('div', { className: 'drc-section-title' }, renderInline(s.title)) : null,
        s.formula ? h('div', { className: 'drc-formula' }, h(MathText, { text: String(s.formula), block: true })) : null,
        s.body || s.text ? h('div', { className: 'drc-section-body' }, renderInline(s.body || s.text, true)) : null,
        Array.isArray(s.bullets) ? h('ul', { className: 'drc-section-list' }, s.bullets.map((b, i) => h('li', { key: i },
          renderInline(typeof b === 'string' ? b : (b && b.text ? b.text : ''))))) : null,
        Array.isArray(s.pills) ? h('div', { className: 'drc-pills' }, s.pills.map((p, i) => {
          const o = typeof p === 'string' ? { text: p } : (p || {});
          return h(Pill, { key: i, small: true, tone: o.tone || pickTone(i) }, o.text || '');
        })) : null
      );
    }

    function KnowledgeBlock(props) {
      const parsed = useMemo(() => safeParse(props.code), [props.code]);
      let rootTitle = '', cards = [];
      if (Array.isArray(parsed)) cards = parsed;
      else if (parsed && typeof parsed === 'object') {
        rootTitle = parsed.title || parsed.heading || '';
        if (Array.isArray(parsed.cards)) cards = parsed.cards;
        else if (Array.isArray(parsed.items)) cards = parsed.items;
        else if (parsed.sections || parsed.body || parsed.bullets) cards = [parsed];
      }
      if (!cards.length && !rootTitle) {
        if (parsed !== null) return h(Empty, { text: '空的 knowledge 块' });
        const text = String(props.code || '');
        const m = /^\s*#\s+(.+)$/m.exec(text);
        rootTitle = m ? m[1] : '';
        if (text.trim()) cards = [{ title: rootTitle || '知识卡片', body: text.replace(/^\s*#\s+.+$/m, '').trim() }];
        if (rootTitle && cards.length === 1 && cards[0].title === rootTitle) rootTitle = '';
      }
      if (!cards.length) return h(Empty, { text: '空的 knowledge 块' });
      return h('div', { className: 'drc-knowledge' },
        rootTitle ? h('div', { className: 'drc-knowledge-title' }, renderInline(rootTitle)) : null,
        h('div', { className: 'drc-knowledge-grid' }, cards.map((card, ci) => {
          const c = typeof card === 'string' ? { title: card } : (card || {});
          const tone = toneKey(c.tone, pickTone(ci));
          const sections = Array.isArray(c.sections) ? c.sections : [];
          const foot = c.footer || c.hint;
          return h('div', { key: ci, className: 'drc-kcard drc-tone-' + tone },
            c.eyebrow ? h('div', { className: 'drc-kcard-eyebrow' }, renderInline(c.eyebrow)) : null,
            c.title ? h('div', { className: 'drc-kcard-title' }, renderInline(c.title)) : null,
            c.subtitle ? h('div', { className: 'drc-kcard-sub' }, renderInline(c.subtitle)) : null,
            c.body || c.text ? h('div', { className: 'drc-kcard-body' }, renderInline(c.body || c.text, true)) : null,
            c.formula ? h(CardSection, { section: { formula: c.formula, tone: c.tone }, tone: c.tone }) : null,
            Array.isArray(c.bullets) ? h(CardSection, { section: { bullets: c.bullets, tone: c.tone }, tone: c.tone }) : null,
            sections.map((s, i) => h(CardSection, { key: i, section: s, tone: c.tone })),
            Array.isArray(c.pills) ? h('div', { className: 'drc-pills' }, c.pills.map((p, i) => {
              const o = typeof p === 'string' ? { text: p } : (p || {});
              return h(Pill, { key: i, small: true, tone: o.tone || pickTone(i) }, o.text || '');
            })) : null,
            foot ? h('div', { className: 'drc-kcard-foot' }, renderInline(foot)) : null
          );
        }))
      );
    }

    function sanitizeSvg(raw) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(String(raw || '').trim(), 'image/svg+xml');
      if (!doc || !doc.documentElement) throw new Error('SVG 解析失败');
      const svg = doc.documentElement;
      if (String(svg.nodeName).toLowerCase() !== 'svg') throw new Error('根元素必须是 <svg>');
      const bad = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'animate', 'animatemotion', 'animatetransform', 'set', 'handler', 'listener', 'meta', 'link', 'base']);
      const walk = (el) => {
        for (const child of Array.from(el.children)) {
          const tag = String(child.tagName).toLowerCase();
          if (bad.has(tag) || tag === 'style') { child.remove(); continue; }
          walk(child);
        }
        if (el.attributes) {
          for (const attr of Array.from(el.attributes)) {
            const name = String(attr.name).toLowerCase();
            const val = String(attr.value || '');
            if (name.startsWith('on')) { el.removeAttribute(attr.name); continue; }
            if (name === 'href' || name === 'xlink:href' || name === 'src') {
              if (/^\s*(javascript:|vbscript:|data:text\/html)/i.test(val)) el.removeAttribute(attr.name);
              continue;
            }
            if (name === 'style' && /(expression|javascript:|@import|behavior)/i.test(val)) el.removeAttribute(attr.name);
          }
        }
      };
      walk(svg);
      svg.setAttribute('style', 'width:100%;height:auto;max-width:100%;display:block');
      return new XMLSerializer().serializeToString(svg);
    }

    function SvgBlock(props) {
      const meta = useMemo(() => {
        const text = String(props.code || '').trim();
        if (text.startsWith('{')) {
          const p = safeParse(text);
          if (!p || typeof p !== 'object' || Array.isArray(p) || !(p.svg || p.markup)) return { error: 'svg 的 JSON 写法需要 {svg, title, caption, pills} 且含 svg 字段' };
          return { source: String(p.svg || p.markup), title: p.title || '', caption: p.caption || '', pills: Array.isArray(p.pills) ? p.pills : [] };
        }
        return { source: text, title: '', caption: '', pills: [] };
      }, [props.code]);
      const result = useMemo(() => {
        if (meta.error) return { error: meta.error };
        try { return { html: sanitizeSvg(meta.source) }; } catch (e) { return { error: e && e.message ? e.message : String(e) }; }
      }, [meta]);
      if (result.error) return h(ParseError, { message: result.error, code: props.code });
      const hasHead = meta.title || meta.pills.length;
      return h('div', { className: 'drc-svg-card' },
        hasHead ? h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '8px' } },
          meta.title ? h('div', { className: 'drc-gallery-title', style: { marginBottom: 0, marginRight: 'auto' } }, renderInline(meta.title)) : null,
          meta.pills.length ? h('div', { className: 'drc-pills' }, meta.pills.map((p, i) => {
            const o = typeof p === 'string' ? { text: p } : (p || {});
            return h(Pill, { key: i, small: true, tone: o.tone || pickTone(i) }, o.text || o.label || '');
          })) : null
        ) : null,
        h('div', { className: 'drc-svg-body', dangerouslySetInnerHTML: { __html: result.html } }),
        meta.caption ? h('div', { className: 'drc-table-caption', style: { textAlign: 'center', marginTop: '8px' } }, renderInline(meta.caption)) : null
      );
    }

    function parseImageItem(v) {
      if (!v) return null;
      if (typeof v === 'string') return { url: v.trim() };
      if (typeof v === 'object') {
        return {
          url: String(v.url || v.src || '').trim(),
          original: String(v.original || '').trim(),
          alt: String(v.alt || v.title || ''),
          caption: String(v.caption || v.title || ''),
          source: String(v.source || v.page || v.credit || '').trim(),
        };
      }
      return null;
    }

    function isSameOriginImageProxy(u) {
      return /^\/dsh-rich-content\/image\?(?:id|url)=/.test(u || '');
    }
    function proxyImageUrl(u) {
      return '/dsh-rich-content/image?url=' + encodeURIComponent(u);
    }

    function ImageFigure(props) {
      const item = props.item;
      const url = item && item.url ? item.url : '';
      const isProxy = isSameOriginImageProxy(url);
      const isValidUrl = /^https?:\/\//i.test(url) || isProxy;
      const failedState = useState(0);
      const failed = failedState[0]; // 0 直连/正常；1 直连失败改走同源代理重试；2 放弃
      const setFailed = failedState[1];
      useEffect(() => { setFailed(0); }, [url]);
      if (!item || !isValidUrl) {
        return h('div', { className: 'drc-empty' }, '图片地址无效（仅支持 http/https）：' + (item && item.url ? item.url : '（缺 url）'));
      }
      const src = failed >= 2 ? '' : (failed === 1 ? proxyImageUrl(url) : url);
      const href = isProxy ? (item.original || item.source || url) : url;
      const media = failed >= 2
        ? h('div', { className: 'drc-figure-fail' }, '图片加载失败：' + (item.alt || item.caption || '原图不可访问'))
        : h('a', { className: 'drc-figure-media', href, target: '_blank', rel: 'noreferrer noopener', title: '查看原图' },
            h('img', {
              src,
              alt: item.alt || item.caption || '图片',
              loading: 'lazy',
              referrerPolicy: 'no-referrer',
              onError: () => setFailed((n) => (isProxy ? 2 : Math.min(2, n + 1))),
              style: { maxHeight: props.maxHeight || 460 },
            })
          );
      return h('figure', { className: 'drc-figure' },
        media,
        (item.caption || item.source) ? h('figcaption', { className: 'drc-figure-cap' },
          item.caption ? h('span', { className: 'drc-figure-cap-text' }, renderInline(item.caption)) : null,
          item.source ? h('a', { className: 'drc-link', href: item.source, target: '_blank', rel: 'noreferrer noopener' }, '来源 ↗') : null
        ) : null
      );
    }

    function ImgBlock(props) {
      const item = useMemo(() => {
        const p = safeParse(props.code);
        if (p && typeof p === 'object' && !Array.isArray(p)) return parseImageItem(p);
        if (p && typeof p === 'string') return { url: p.trim() };
        const md = /!\[[^\]]*\]\(((?:https?:\/\/|\/dsh-rich-content\/image\?)[^)\s]+)\)/.exec(String(props.code || ''));
        if (md) return { url: md[1] };
        const bare = /(https?:\/\/[^\s]+)/.exec(String(props.code || ''));
        if (bare) return { url: bare[1] };
        const proxy = String(props.code || '').trim();
        if (/^\/dsh-rich-content\/image\?/.test(proxy)) return { url: proxy };
        return null;
      }, [props.code]);
      if (!item) return h(ParseError, { message: 'img 块需要 JSON {url, alt, caption, source} 或图片 URL', code: props.code });
      return h(ImageFigure, { item });
    }

    function GalleryBlock(props) {
      const data = useMemo(() => {
        const p = safeParse(props.code);
        if (Array.isArray(p)) return { images: p.map(parseImageItem).filter(Boolean) };
        if (p && typeof p === 'object') {
          const list = Array.isArray(p.images) ? p.images : (Array.isArray(p.items) ? p.items : []);
          return { title: p.title, images: list.map(parseImageItem).filter(Boolean) };
        }
        const urls = String(props.code || '').match(/https?:\/\/[^\s)]+/g) || [];
        return { images: urls.map((u) => ({ url: u })) };
      }, [props.code]);
      if (!data.images.length) return h(ParseError, { message: 'gallery 块需要 JSON {title, images:[{url,caption}]}', code: props.code });
      return h('div', { className: 'drc-gallery' },
        data.title ? h('div', { className: 'drc-gallery-title' }, renderInline(data.title)) : null,
        h('div', { className: 'drc-gallery-grid' }, data.images.map((it, i) => h(ImageFigure, { key: i, item: it, maxHeight: 280 })))
      );
    }

    function Empty(props) {
      return h('div', { className: 'drc-empty' }, props.text || '空内容');
    }
    function ParseError(props) {
      return h('div', { className: 'drc-error' },
        h('div', { className: 'drc-error-title' }, '富内容块格式有误：' + (props.message || '无法解析')),
        h('pre', null, String(props.code || '').slice(0, 3000))
      );
    }
    function Pending(props) {
      return h('div', { className: 'drc-pending' },
        h('span', { className: 'drc-pending-dot' }),
        '正在生成 ' + (props.lang || '富内容') + ' 块…'
      );
    }

    function renderFence(lang, props) {
      if (props.streaming) return h(Pending, { lang });
      switch (lang) {
        case 'pills': return h(PillsBlock, props);
        case 'ptable': return h(TableBlock, Object.assign({}, props, { pills: true }));
        case 'otable': return h(TableBlock, Object.assign({}, props, { pills: false }));
        case 'hero': return h(HeroBlock, props);
        case 'callout': return h(CalloutBlock, props);
        case 'knowledge': return h(KnowledgeBlock, props);
        case 'svg': return h(SvgBlock, props);
        case 'img': return h(ImgBlock, props);
        case 'gallery': return h(GalleryBlock, props);
        default: return null;
      }
    }

    const LANGS = ['pills', 'ptable', 'otable', 'hero', 'callout', 'knowledge', 'svg', 'img', 'gallery'];

    // 给会话流里已有的助手 Markdown 正文根节点打标，纯 CSS 内嵌放大标题/表格等；不改变 DOM 结构、不包卡片。
    // 表格里的写法示例（如 `**文字**`）渲染为真实效果：仅处理单元格内恰好是六档标记的代码片段。
    function enhanceTableEmphasis(root) {
      let codes;
      try { codes = root.querySelectorAll('td code, th code'); } catch (e) { return; }
      for (const el of codes) {
        if (!el || el.classList.contains('drc-emph')) continue;
        if (el.closest('.drc-scope')) continue;
        const raw = String(el.textContent || '').trim();
        let cls = ''; let label = '';
        let m;
        if ((m = /^\*\*([^*]+)\*\*$/.exec(raw)) || (m = /^__([^_]+)__$/.exec(raw))) { cls = 'drc-emph-bold'; label = m[1]; }
        else if ((m = /^~~([^~]+)~~$/.exec(raw))) { cls = 'drc-emph-dim'; label = m[1]; }
        else if ((m = /^\*([^*]+)\*$/.exec(raw))) { cls = 'drc-emph-small'; label = m[1]; }
        else if ((m = /^###\s+(.+)$/.exec(raw))) { cls = 'drc-emph-h3'; label = m[1]; }
        else if ((m = /^##\s+(.+)$/.exec(raw))) { cls = 'drc-emph-h2'; label = m[1]; }
        else if ((m = /^#\s+(.+)$/.exec(raw))) { cls = 'drc-emph-h1'; label = m[1]; }
        if (!cls || !label.trim()) continue;
        try {
          el.classList.add('drc-emph', cls);
          el.textContent = label.trim();
        } catch (e) {}
      }
    }
    function markProse() {
      if (typeof document === 'undefined') return;
      let roots;
      try { roots = document.querySelectorAll('[data-chat-flow-key] [class*="_markdown"]'); } catch (e) { return; }
      for (const el of roots) {
        if (!el) continue;
        if (el.closest('.drc-scope') || el.closest('pre')) continue;
        if (el.getAttribute('data-markdown-variant') === 'compact') continue;
        if (!el.classList.contains('drc-prose')) el.classList.add('drc-prose');
        enhanceTableEmphasis(el);
      }
    }

    // 纯宿主 Markdown 没有文本预处理钩子：对渲染后的 KaTeX 做定点修复。从 MathML 的 TeX
    // annotation 读出源码，归一后在离屏 React 根里用宿主 MarkdownText 重新排版，再换回节点。
    let texPreview = null;
    function renderRepairedTex(tex, display) {
      if (!texPreview) {
        const ReactDOMClient = require('react-dom/client');
        const ReactDOM = require('react-dom');
        const box = document.createElement('div');
        box.setAttribute('aria-hidden', 'true');
        box.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;visibility:hidden;pointer-events:none;';
        document.body.appendChild(box);
        texPreview = { box, root: ReactDOMClient.createRoot(box), flushSync: ReactDOM.flushSync };
      }
      const md = display ? '$$\n' + tex + '\n$$' : '$' + tex + '$';
      texPreview.flushSync(() => { texPreview.root.render(h(MarkdownText, { text: md, labels: MD_LABELS, variant: display ? 'body' : 'compact' })); });
      const rootEl = texPreview.box.firstElementChild;
      if (!rootEl) return null;
      const node = rootEl.querySelector(display ? '.katex-display' : '.katex');
      return node ? node.cloneNode(true) : null;
    }
    function repairEscapedTex() {
      if (typeof document === 'undefined' || !document.querySelectorAll) return;
      let anns;
      try { anns = document.querySelectorAll('.katex-mathml annotation[encoding="application/x-tex"]'); } catch (e) { return; }
      for (const ann of anns) {
        const katexEl = ann.closest ? ann.closest('.katex') : null;
        if (!katexEl) continue;
        const displayWrap = katexEl.closest('.katex-display');
        const host = displayWrap || katexEl;
        if (host.getAttribute('data-drc-tex-repaired') === '1') continue;
        const tex = ann.textContent || '';
        if (!/\\{2,}[A-Za-z]{2,}/.test(tex)) continue;
        const fixed = normalizeTexEscapes(tex);
        if (fixed === tex) continue;
        let fresh = null;
        try { fresh = renderRepairedTex(fixed, Boolean(displayWrap)); } catch (e) { fresh = null; }
        if (fresh && host.parentNode) {
          fresh.setAttribute('data-drc-tex-repaired', '1');
          host.parentNode.replaceChild(fresh, host);
        }
      }
    }

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return () => {};
          const existing = document.getElementById(STYLE_ID);
          if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
          const tag = document.createElement('style');
          tag.id = STYLE_ID;
      tag.dataset.plugin = 'dsh-teaching-preset';
          tag.textContent = CSS;
          document.head.appendChild(tag);
          return () => { if (tag.parentNode) tag.parentNode.removeChild(tag); };
        }, 'rich-content: styles');
        ctx.effect(() => {
          if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
          let raf = 0;
          const tick = () => { raf = 0; markProse(); repairEscapedTex(); };
          const schedule = () => { if (!raf) raf = requestAnimationFrame(tick); };
          tick();
          const observer = new MutationObserver(schedule);
          observer.observe(document.body || document.documentElement, { childList: true, characterData: true, attributes: true, attributeFilter: ['class'], subtree: true });
          return () => { observer.disconnect(); if (raf) cancelAnimationFrame(raf); };
        }, 'rich-content: native prose');
      }
      for (const lang of LANGS) {
        const id = 'rich-content:' + lang;
        const Component = (props) => h('div', { className: 'drc-scope' + (props.streaming ? '' : ' drc-enter') }, renderFence(lang, props));
        Component.displayName = 'RichContentFence_' + lang;
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({ name: 'conversation.chat.markdown.fence', key: lang, id, order: 120 }, Component));
      }
  try { window.__DSH_RICH_CONTENT__ = { version: '0.5.4', fences: LANGS, tones: TONE_NAMES }; } catch (e) {}
    }

    return { inject: ['slots'], apply, __test: {
      enhanceTableEmphasis, markProse, prepareMathMarkdown, splitMathSegments, autoMathRuns, normalizeTexEscapes, repairEscapedTex, amAutoMathText, amUnicodeToTex, amMathTex,
      safeParse, normalizeTable, parseItems, parseImageItem, isSameOriginImageProxy, proxyImageUrl,
      sanitizeSvg, toneKey, pickTone, renderFence, TONE_NAMES, TONE_ALIASES, LANGS,
    } };
  },
});
