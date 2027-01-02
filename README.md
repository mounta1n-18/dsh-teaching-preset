# dsh-teaching-preset（教学与富内容一体插件）

DeepSeek Harness（DSH）的统一插件包：把原来的 `dsh-teaching-preset`（学习模式）与 `dsh-rich-content`（富内容呈现与搜图）合并为一个对外插件 `dsh-teaching-preset`，并融合了上游 `dsh-rich-ui-next` 的声明式富 UI 能力。安装一次即可获得教学预设、富内容围栏、图片搜索与 `rich-ui` 全套功能。

- 当前版本：**0.5.0**
- DSH 兼容范围：`>=0.4.0-rc.1 <0.4.2-0`（含 `0.4.0-rc.1`、`0.4.0-rc.2`、`0.4.1-alpha.*`，不含 `0.4.2` 及以上）
- 主仓库：<https://github.com/mounta1n-18/dsh-teaching-preset>
- 原富内容仓库已并入本包二级目录，保留只读说明：<https://github.com/mounta1n-18/dsh-rich-content>
- 许可：LICENSE 为 MITNC-1.0（MIT + NO CLAUDE）；`packages/rich-ui-next` 保留上游作者版权与许可文件。

### 0.4.3 修复
- 全部题型的作答输入统一为窄输入框：随输入行数增宽、满行可读，支持直接打字、拖入或粘贴图片，不再显示突兀的虚线图片占位框。
- 选择题、填空题、自选组合等题型的补充文字与作答图片都会随表单提交一起发送；图片通过 DSH 附件服务转为真正的图像内容块，模型可以直接看见图片，不再只收到本地路径。
- 本地判分与解析保持不变；无图提交不经过附件服务，文字答案照常送达。

### 0.5.0 更新
- 选填题支持一键「收起 / 展开」：多题长表单可折叠，收起后保留标题、题数、状态与展开按钮。
- 修复向表单作答区拖入图片后卡在 DSH 宿主「文件或图片拖动到此处即可添加」遮罩的问题：表单边界接管拖拽并主动复位宿主拖拽层，图片仍只进入当前题目，不会误加到聊天输入框。
- 专注模式首次进入固定默认居中：布局偏好升级到 v4 持久化键，旧版本残留的居右偏好不再影响新安装。
- 教学规程加入第一性原理推演：每轮理论讲解前先在后台写清原始问题、旧方法为何不足、为何必须发展该理论或概念，再逐级追问「为什么」推出定义、假设、公式与结论，之后才用直觉与例子讲解。
- 取消错题本：保留本地判分、答案解析与错题数量提示，不再写入本地错题记录，并移除主观题旁的错题收集按钮。

### 0.4.2 更新
- 富内容汇报改为全局默认硬规则：在所有预设中，实质回答的主内容必须由富组件承载，禁止退回「普通 Markdown 正文 + GFM 表格 + 末尾一个 callout」；有多个维度时至少组合两类互补组件。
- 同步收紧 `rich-content`、`rich-ui` 与教学预设提示词：移除“普通表格不必套卡片”“正文优先原生 Markdown”等相互矛盾的宽松措辞；复杂对比、图表、流程与交互优先使用 `rich-ui`，旧围栏保留为快捷补充。

### 0.4.1 修复
- 修复在 npm 安装后的 DSH 0.4.1-alpha.2 上「学习模式」显示加载失败、日志为 `teaching-agent (./agent.js): never started` 的问题。
- 根 `cordis.patch.yml` 的 rich-content、teaching-preset、teaching-agent 三个入口全部改用稳定包导出名（`dsh-teaching-preset/rich-content`、`dsh-teaching-preset`、`dsh-teaching-preset/agent`），不再使用会被 DSH 按 profile 目录解析的 `./` 相对路径。
- 自检新增回归断言：禁止根补丁出现相对插件入口，并校验三个导出目标文件存在。

### 0.4.0 更新
- 番茄钟倒计时支持“归零后继续计时（超时）”：到点不自动暂停，在计时器角落与专注模式中实时显示 `已超时 +HH:MM:SS`；暂停保留超时，`teach_timer_read` 与计时状态文本向模型返回 `overtime / expired / overtimeMs`，`teach_timer_control` 可用 `overtime:true` 或 `set_overtime` 开关。
- 修复首次进入专注模式默认居右：现在首次默认居中，布局偏好改用新的 v3 持久化键。
- `rich-ui` 与 `rich-content` 提示词改以 DSH 原生富 UI 内部能力呈现，默认鼓励在讲解、总结、报告、对比、计划与互动控件中主动使用；去掉“逐块强制校验、失败两次就退回纯文本”等劝退与冗余说明，保留大块/陌生字段按需调用 `rich_ui_validate`。

### 0.3.1 修复
- 表格单元格里用反引号包住的六档强调标记（如 `` `**加粗**` ``）现在会渲染成真实的加粗/加大/减淡/减小样式。
- `rich-ui` 的声明式围栏改为在客户端加载早期注册，且单个子模块 apply 失败不再拖累其它模块，仪表盘/计算器/实体卡片恢复正常渲染。
- 作答图片右上角的移除按钮居中对齐；单选题再次点击已选项可取消作答。
- 表单提交统一走官方 `createUserMessage` 等价的冻结用户消息并通过 `agent.followup` 静默入队，返回消息 id 与持久化状态。

## 安装与升级

详见 [INSTALL.md](INSTALL.md)。装完或升级后必须**完全退出并重启 DSH**，再新建会话，在预设下拉框中选择「学习模式」。只刷新页面不算重启。

支持两种安装来源：
1. **GitHub**：克隆/下载本仓库，在 DSH 插件管理中安装本目录；或 `dsh plugin --profile desktop add link:<本目录绝对路径>`。
2. **npm**：在可联网的机器上执行 `dsh plugin --profile desktop add dsh-teaching-preset`，或在 DSH 插件页输入包名 `dsh-teaching-preset` 安装。（需包已发布到 npm；发布命令见文末）

## 一级目录与三个二级模块

`dsh-teaching-preset` 是唯一对外包；内部代码与包体完全拆开，三者互不 `import`，由根 `cordis.patch.yml` 分别装载：

| 二级目录 | 内部名 | 职责 | 能否独立工作 |
| --- | --- | --- | --- |
| `packages/teaching/` | `dsh-teaching-preset` | 学习模式预设 `teaching`、`teach_*` 工具、学科目录/记忆/公告、学习计时器、随堂 `quiz` 表单、知识卡/导图/图谱/时间表/自绘 SVG | 是；不依赖富内容模块即可教学 |
| `packages/rich-content/` | `dsh-teaching-preset/rich-content` | 原生 Markdown 六档强调/无框表格指南、`pills`/`hero`/`callout`/`otable`/`ptable`/`knowledge`/`svg`/`img`/`gallery` 围栏、`web_image_search` 与同源图片代理缓存 | 是；**任何预设（含 standard/ptc）都加载**，不依赖学习模式 |
| `packages/rich-ui-next/` | `dsh-teaching-preset/rich-ui` | 融合上游 `dsh-rich-ui-next@1.5.4`：`rich-ui` 围栏声明式富 UI（指标卡、图表、可排序表格、时间线、清单、实体面板、局部计算与表达式）与校验工具 `rich_ui_validate` | 是；随根包全局加载，不依赖学习模式 |

根目录的 `client.js` 由 `scripts/build-client.mjs` 从三个模块的 client 构建而来，不要手改；改二级目录源码后执行 `npm run build`。

### 迁移与独立开发

- 原 `dsh-rich-content` 仓库不再单独发布 v0.3.0；它的后续开发在本仓库 `packages/rich-content/` 进行，仍保持不 `import` 教学模块，可以独立拆出为单独包。
- 原教学仓库（本仓库历史）根目录文件已 `git mv` 到 `packages/teaching/`；嵌套 `package.json` 仅用于独立开发/测试，不是另一个需要安装的 bundle。
- 三个模块的 Host 路由前缀互不冲突：`/dsh-teaching/*`、`/dsh-rich-content/*`、rich-ui 内部路由。

## 教学模块：学习模式

### 初始化与学习目录

- 未初始化时提示词尾部会注入一次 `初次使用时必读.md`，初始化完成后不再注入，也不鼓励后续模型读取。流程：开场展示字体/卡片/导图 → 一张固定 `quiz` 表单收集学校、专业、年级、第一个学科、教材、考试时间、难度、重要性与备注（**只能**用内置 quiz，不拆成原生逐题提问）→ 后台静默把表单交还模型 → `teach_init`（可省略 `root`，默认 `~/DSH-Learning`，拒绝落在插件源码内）→ 两节番茄钟小树教学 → 第一门学科的教材目录核实、历年题检索、分钟级时间表与章节勾选。
- 学习根目录：`学习主文档.md`（简洁画像与索引）、`subjects.json`（代码可读学科目录）、`<学期>/<学科>/memory.md`（单科记忆）、`_inbox/`（跨学科公告，文件名如 `del-26-12-29-23-59.md`，过期自动清理）、`_timer/`（计时状态与历史）、`_work/`（临时文档与表单上传图片）。
- 运行时配置与独立计时：`~/.dsh/teaching-preset/config.json`、`~/.dsh/teaching-preset/standalone-timer/`。卸载/更新插件不会删除学习数据。

### 随堂表单 `quiz`（两种模式 + 多图作答）

支持 `single` / `multiple` / `combo`（末项可自填）/ `boolean` / `fill` / `text` 题型；固定答案题预填 `answer`、`explanation`、`steps`、`source`，界面即时本地判分并展示解析；错题只做即时数量提示，不写入错题本。多题表单可一键收起/展开。题目可以留空，`questions` 可以为空数组并直接提交。

**每道题都可以拖入或点击选择多张图片作答**（最多 12 张/表单，客户端逐题最多 8 张；支持 PNG/JPEG/WebP/GIF/BMP，单张原图上限 8MB，大图自动压缩）。拖入后立即显示缩略图网格，可逐张移除；提交时按题上传到本机，老师模型会在回传文本中收到每张图的保存路径，可直接读取批改。

**两种提交模式：**
- **默认（不写参数或 `sendToAgent: true`）**：提交瞬间既在本地判分并展开答案解析，又**在后台静默**把作答文本、每题本地判定（正确/错误/主观待批改）、自动判分数、主观题数与图片绝对路径交给当前老师模型并唤醒它继续批改讲解。不会在会话里显示重复的用户气泡。
- **纯本地模式（必须显式写 `"sendToAgent": false`，或 `"localOnly": true`）**：只做客户端本地自动判分与解析展示，完全不向宿主回传、不唤醒模型。

```quiz
{"title":"随堂小测","questions":[{"id":"q1","type":"single","question":"阶码全 1、尾数全 0 表示什么？","options":["零","无穷","NaN","普通数"],"answer":"B","explanation":"E 全 1、F=0 为无穷。"}]}
```

```quiz
{"title":"纯本地默写（不回传）","sendToAgent":false,"questions":[{"id":"d1","type":"fill","question":"$\\frac{d}{dt}\\sin t = ?$","answer":["\\cos t","cos t"],"explanation":"$\\cos t$"}]}
```

### 计时器与专注模式

- 右侧「计时器」药丸展开 iOS 风格卡片：正计时/倒计时、时/分/秒三列滚轮、自定义圆角学科下拉、可选「不计入 AI 工作用时」、开始/暂停/重置。
- 专注模式首次进入固定默认居中（v4 新键，不继承旧版居右偏好），位置（左/中/右）跨会话持久化；树苗只在运行时生长，暂停冻结，结束时苹果掉落提醒休息。
- 倒计时可选“归零后继续计时（超时）”：到点不自动暂停，在计时器角落和专注模式实时显示已超时多久；模型可通过 `teach_timer_read` 读取 `overtimeMs`，判断学生额外花费的时间并提醒休息。
- 模型工具 `teach_timer_control` 可排定 `schedule_start`，支持 `studyMinutes` 与 `questionMinutes` 拆分学习与做题时间（后端相加为总倒计时）；倒计时在**当轮模型回答结束时**启动。`teach_timer_read` 读取状态、超时字段与近 24 小时历史；`teach_timer_control` 的 `overtime:true` 或 `set_overtime` 可开/关归零后继续计时。系统约每 3 轮自动附上计时状态。计时工具仅 `teaching` 预设可用。

### 其它教学围栏

`kcard` 知识卡、`mindmap` 思维导图、`kgraph` 知识图谱、`timetable` 时间表、`tsvg` 自绘 SVG（含药丸）；全部支持 LaTeX。模型工具：`teach_init`、`teach_profile_update`、`teach_subjects`、`teach_memory`、`teach_notice`、`teach_timer_read`、`teach_timer_control`、`teach_status`。

## 富内容模块（所有预设可用）

- 正文优先原生 Markdown：六档强调（`**加粗**`、`### 加大`、`~~减淡~~`、`*减小*`、`## 加粗&加大`、`# 加粗&更大`）与无框 GFM 表格；彩色只作点睛，`pills` 仅作小号注释（8 色：blue/cyan/green/amber/red/purple/pink/gray）。
- 围栏：`pills`、`hero`、`callout`、`ptable`、`otable`、`knowledge`、`svg`、`img`、`gallery`。全部支持 LaTeX（内嵌 DSH 自带 MarkdownText/KaTeX）。
- `web_image_search` 工具：模型自主搜图；宿主端校验公网 DNS、下载并缓存图片，改用同源 `/dsh-rich-content/image?id=...` 地址返回，避免防盗链/过期导致裂图；客户端直链失败也会自动走代理。

## Rich UI 模块（融合 `dsh-rich-ui-next`）

- 模型可在回答中输出 `rich-ui` 围栏 JSON，渲染指标卡、图表（柱状/折线/面积/环形/散点等）、可排序筛选表格、手风琴、时间线、清单、标签页、局部计算器与表达式、右侧实体面板等；默认提示词鼓励主动使用，校验工具 `rich_ui_validate` 可在输出前按需检查 JSON 并给出路径诊断。
- 上游 `dsh-rich-ui-next@1.5.4` 的发布编译产物（`lib/host/`）、提示词、locale、配置补丁与许可保留在 `packages/rich-ui-next/`，并由根 `index.js` 组合应用；不包含上游 TypeScript 源码与测试。
- 上游提示词/参考资料位于 `packages/rich-ui-next/prompt-rich-ui/`。
- 功能核对、自动化证据与需重启后复测项见 [`docs/RICH-UI-PARITY.md`](docs/RICH-UI-PARITY.md)；克制线条综合演示在 [`docs/demos/restrained-signal-map.rich-ui.json`](docs/demos/restrained-signal-map.rich-ui.json)。

## 开发与自检

```powershell
npm run build   # 合并三份 client 到根 client.js
npm test        # 语法、导出、清单、quiz 双模式源码检查、隔离 Host 测试
npm pack --dry-run
```

## 发布流程（维护者）

1. 确认 `npm whoami` 已登录（当前环境可能返回 E401，需要先 `npm login`）。
2. `npm test` 通过后 `npm publish --access public` 发布 `dsh-teaching-preset@0.5.0` 到 npm（若开启 2FA，按提示输入一次性密码或使用带 OTP 的发布方式）。
3. GitHub：`git add -A && git commit`，创建 annotated tag `v0.4.2` 并推送 `main` 与 tag，创建 Release。
4. 发布后核对 npm 页面与 GitHub Release 一致。
