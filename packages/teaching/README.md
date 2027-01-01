# dsh-teaching-preset（学习模式）

DeepSeek Harness（DSH）的教学预设插件：美式风格教学流程、本地判分的随堂表单、知识卡片/导图/图谱/学习时间表/自绘 SVG，按学科维护的学习目录，以及图形化学习计时器（含专注模式成长树）。

- 仓库：<https://github.com/mounta1n-18/dsh-teaching-preset>；搭配的富内容插件：<https://github.com/mounta1n-18/dsh-rich-content>。
- 当前版本：2.2.7（Host 已在官方 `latest` 发布 `0.4.0-rc.2` 与本机开发版 `0.4.1-alpha.1` 实跑验证；支持范围以 `package.json` 的 `engines.dsh` 为准）。
- 零第三方 npm 依赖、无需构建：Host 与 Agent 半边是原生 ESM，Client 半边只使用 DSH 自带模块。
- 可单独安装使用；与 `dsh-rich-content` 搭配时增加通用的原生强调/表格、彩色小药丸、hero/callout/knowledge、联网图廊等。两个插件互不 `import`，各自独立工作。

## 安装与首次使用

见 [INSTALL.md](INSTALL.md)。**安装后请先完全退出并重启 DSH，重启后再新建会话，在预设列表选择「学习模式」**；不要只刷新页面就直接开新会话。

### 首次安装初始化（由模型执行，只注入一次）

未初始化时，插件会在 `teaching:preset` 提示词段落末尾附上 `初次使用时必读.md`；初始化完成后这段不会再注入，也不会要求模型读取它。流程：

1. 模型先用 `quiz` 表单（`sendToAgent:true`）收集学校、专业、年级、第一个学科、教材与考试等信息。
2. 调用 `teach_init`（可省略 `root`）建立学习目录，默认位于用户主目录的 `DSH-Learning`；不会写入插件源码目录。
3. 用 1 分钟倒计时与专注小树带学生完成两小步计时器教学。
4. 随后进入第一门学科的教材目录核实、封面展示、历年题检索、分钟级时间表与章节勾选。

### 学习数据在哪里

- 默认学习根目录：`~/DSH-Learning`（可用 `teach_init({root})` 指定其它独立目录，不能选在插件源码目录内）。
- 根目录内：`学习主文档.md`（简洁学生画像与索引）、`subjects.json`（代码可读学科目录）、`<学期>/<学科>/memory.md`（单学科记忆）、`_inbox/`（跨学科即时公告，文件名如 `del-26-12-29-23-59.md`，过期清理）、`_timer/`（计时状态与历史）、`_work/`（临时工作文档）。
- 运行时配置与独立计时数据：`~/.dsh/teaching-preset/config.json`、`~/.dsh/teaching-preset/standalone-timer/`。
- 卸载或更新插件不会删除这些学习数据；它们不在发布包文件列表内。

## 界面功能

- **随堂表单 `quiz`**：single / multiple / combo（含末项自填）/ boolean / fill / text；固定答案题预填 `answer`、`explanation`、`steps`，界面即时本地判分并展示解析，错题记入本地错题本；题目可为空、可全部留空。每道题支持拖入或选择多张图片作答，缩略图显示在题下并随提交保存到本地，后台把路径交还模型。**默认双模式**：提交瞬间本地判分继续显示，同时在后台静默把作答、对错判定与解析摘要交还当前模型并唤醒它批改追问（无需写 `sendToAgent`）；只有纯本地自动批改、不需要模型看到结果时才显式写 `"sendToAgent": false`。
- **知识卡片与图形**：`kcard` 多彩知识卡、`mindmap` 思维导图、`kgraph` 知识图谱、`timetable` 学习时间表、`tsvg` 自绘 SVG 及内置小药丸。支持 LaTeX（`$...$` / `$$...$$`）。
- **学习计时器**：右侧药丸展开；倒计时/正计时、时/分/秒三列滚轮、学科选择、可选“不计入 AI 工作用时”；专注模式默认居右并持久化位置，运行时树苗生长，结束时结果提醒；显示时机可在 设置 → 学习计时 中切换（仅学习模式 / 始终 / 关闭）。独立计时无需初始化学习目录也可用。
- **学习模式标签**：当前会话使用 `teaching` 预设时在会话标题旁显示。

## 给模型的工具

| 工具 | 用途 |
| --- | --- |
| `teach_init` | 首次初始化学习目录与学情画像（root 可省略） |
| `teach_profile_update` | 更新简洁学习主文档中的画像 |
| `teach_subjects` | 读取/维护学科目录、教材、历年题、分钟级时间表与章节进度 |
| `teach_memory` | 读写单学科 `memory.md` |
| `teach_notice` | 发布/列出/清理跨学科公告 |
| `teach_timer_read` | 读取实时计时状态与学习历史（默认最近 24 小时） |
| `teach_timer_control` | 排定自动开始、暂停/继续/重置/取消/查看计时；回答结束后自动开始。教学计时用 `studyMinutes` + `questionMinutes` 分别给出学习讲解与做题分钟数，后端相加为总倒计时 |
| `teach_status` | 查看是否初始化、根目录、画像、学科数与计时器 |

`teach_*` 工具、教学提示词、进度/计时状态注入都只在 `teaching` 预设作用域注册，其它预设的智能体不可见也不可调用。

教学流程为「概念讲解 → 基础概念小测（2–4 题，全对才进入）→ 正式考试难度小考（覆盖该章节全部知识点，包含选择、填空与至少 1 道计算/解答/证明题，参考历年真题题型）→ 订正与变式复测」，小考全部通过后才把节点标记完成。时间表按简单章节 15–20 分钟、复杂章节 30–60 分钟规划学习时间；初测通常 3–8 分钟，正式难度小考通常 10–25 分钟。

### 工具边界与按需恢复（2.2.0）

- **常驻底层工具**：`tool-pwsh`（Windows）/ `tool-bash`（非 Windows）、`tool-fs`、`tool-fs-search`、`tool-jobs`、`tool-web`、`tool-ask-user`、`tool-todo`、`present`。模型可以直接读写工作目录、运行脚本、搜索资料，完成初始化与学习工作文档。
- **办公三件套**：预设挂载 `skill-filesystem`、`tool-skill`、`tool-document`；加载 DSH 自带的 `office` 技能后，`document_render` / `document_convert` / `document_recalculate` 自动就绪，可读、写、校验 Word / Excel / PowerPoint 与 PDF。`office-kit` 与 `skill-office` 由官方 Web/Desktop 宿主全局提供（与 `standard` 预设相同，不在本插件里重复挂载）。
- **按需技能**：模型可先看 `skill` 目录，再只加载需要的技能说明，不必把全部技能内容常驻上下文。
- **官方完整链恢复**：挂载 `subagent`（`spawn`），默认子预设为 `ptc`，可显式选择 `ptc` 或 `standard`。日常教学不注入 CUA、计划模式、定时任务、插件管理等旁支工具；确实需要被裁剪的能力时，模型把自包含任务委派给完整预设的子智能体并取回结果，不需要用户手动切换预设。
- 教学规程仍统一在 `index.js` 的 `makePrompt`；`cordis.patch.yml` 只保留一行角色 persona 与工具装配，不恢复冗长的开发指令。
## 独立工作与搭配

- **单独使用**：`quiz`、`kcard`、`mindmap`、`kgraph`、`timetable`、`tsvg`、学习目录与计时器全部可用；教学提示词只推荐本插件自己能渲染的围栏。
- **搭配 dsh-rich-content**：模型同时得到富内容插件注入的 `rich-content:guide`，可使用其原生 Markdown 强调/表格增强、`pills`、`hero`、`callout`、`knowledge`、`img`、`gallery` 与 `web_image_search`。教学插件自带 `tsvg` 的 `pills` 字段不依赖富内容插件。
- **搭配其它插件**时无需额外配置；Host 路由均在 `/dsh-teaching/*` 下，Client 样式/槽位前缀为 `teaching`/`tch-`。

## 健康检查与自检

- Host 健康路由：`GET /dsh-teaching/health` → `{"ok":true,...}`（受 DSH 登录鉴权保护，浏览器登录会话下访问）。
- 语法检查（任意 Node 20+ 或 DSH 自带的 Node 均可）：

```powershell
node --check index.js
node --check agent.js
node --check client.js
```

## 已知限制

- `web_image_search` 来自可选的 dsh-rich-content；未安装时教学插件用 DSH 原生 `web_search` / `web_fetch` 查找图片 URL。
- 计时器是本地单用户数据，不做云同步，也不支持多窗口并发写入冲突合并。
- 不同 DSH 版本可能调整 Client 槽位或常量；升级 DSH 后请先确认 `engines.dsh` 兼容并在新会话验证界面。

## 许可

本项目采用 [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)（SPDX：`LicenseRef-MITNC-1.0`）。它授予除排除方以外的主体 MIT 式使用、修改、再分发和商业使用权利；排除方为 Anthropic, PBC 及其关联方、代表其行事的人员，以及 Claude、Claude Code、ClaudeBot 等由其拥有、运营或控制的产品、服务和自动化系统。该协议属于源码可用许可，不是 OSI 开源许可。完整条款与免责声明以 [LICENSE](LICENSE) 为准；许可原文固定在 [the-shop/mitnc v1.0](https://github.com/the-shop/mitnc/tree/v1.0)（上游后续版本已更名改稿）。
