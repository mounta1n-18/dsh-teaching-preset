# Rich UI 融合核对（`dsh-rich-ui-next@1.5.4`）

> 更新：2027-01-02。本文区分“本机自动化已验证”和“需重启 DSH 后真机会话复测”。

## 1. 交付内容

- **vendored 上游产物**：`packages/rich-ui-next/`。`package.json` 声明 `dsh-rich-ui-next@1.5.4`；包含上游编译后的 `lib/host/index.js`、`lib/host/client.js`，以及提示词 `prompt-rich-ui/`、中文/英文 locale、`cordis.patch.yml`、图标、README 和 LICENSE。**不包含上游 TypeScript 源码和测试套件**，因此不声称“源码与测试完整保留”。
- **本地融合入口**：根 `index.js` 同时应用教学预设与 `applyRichUi(ctx, {})`；根 `cordis.patch.yml` 负责教学预设与自带内容渲染模块的挂载关系。
- **校验工具**：`rich_ui_validate`。模型可在输出 `rich-ui` 围栏之前校验 RichSpec；非法 JSON / schema 会返回错误路径。
- **系统提示词**：`prompt-rich-ui/prompt.md` 与 `references/schema.md` 保留在包内，供模型生成合法 RichSpec 时参考。
- **克制线条综合演示**：`docs/demos/restrained-signal-map.rich-ui.json`，标题“一张图看懂：从 Z 变换到 FFT”。

## 2. 功能核对表

| 能力 | 上游 1.5.4 提供的形态 | 本插件融合方式 | 本机证据级别 |
|---|---|---|---|
| RichSpec v1 文档 | `{version:1, title?, nodes[], entities?, initialState?}`，支持表达式、条件节点和嵌套布局 | 不裁剪，直接使用上游编译产物 | 自动：demo 经真实 host validator 通过 |
| 基础富内容 | text / stack / row / grid / card / carousel / meta / icon / stat / progress / status / callout / divider / code / image / video / audio 等 | 通过 `rich-ui` 围栏渲染 | 自动：client 导出与 parser；真机待重启 |
| 表格与图表 | table（排序/筛选等）、chart（柱/线/面积/环/散点，图例、数据导出相关能力由上游 1.4 提供） | 不删减上游 client 功能 | 自动：compiled client 加载与导出；交互待真机 |
| 图形结构 | diagram（1–12 步有序流程，可带 detail/tone/depth）、layers、timeline | 演示使用 `diagram` + `table`，不依赖自绘 SVG | 自动：demo 含 diagram 且无 `type: "svg"` |
| 可交互控件 | radio、checkbox、segmented、input（select/slider/switch）、computed、conditional、tabs、accordion、checklist | 原样保留；表单另由教学插件的 `quiz` 围栏承担 | 自动：client 导出；交互待真机 |
| 动作系统 | set / toggle / reset / open-entity / close-entity / copy / open-url / send-message | 上游 evaluator 原样保留 | 自动：host 导出；会话内动作待真机 |
| 实体卡片与右侧详情 | entity-list / entity-ref / 右侧详情 slot | 上游 sidebarRight slot 注册逻辑保留 | 自动：导出检查；待真机确认 slot 注入 |
| 局部计算器 / 表达式 | computed 节点与表达式求值 | 上游保留 | 自动：host validator 可接受；真机待重启 |
| 围栏注册与流式渲染 | `conversation.chat.markdown.fence`，spec.key=`rich-ui`；围栏流式节流、锚点隔离、样式引用计数 | 根 client 统一注册；由 `verify-rich-ui-parity.mjs` 用最小 DOM/React stub 实际执行上游 client 的 `apply` 断言早期注册 | 自动：earlyFenceRegistered=true；真机渲染待重启 |
| 配置与远端桥接 | `buildConfigSchema`；1.5.4 修复 `remote.settings` 严格 Proxy 注入报错，1.5.3 安全读取服务引用并订阅 remote 服务 | 使用 1.5.4 编译产物，不再自行复刻桥接逻辑 | 自动：host 导出；真机设置页待重启 |
| 校验工具 | `buildValidateTool()` 生成 `rich_ui_validate`，支持 `{document}` 与 `{helpFor}` | 根插件应用时注册；本机工具列表在旧运行进程里未加载 | 自动：host 导出 + demo/非法样例；工具暴露待重启 |
| 教学提示词融合 | 上游 prompt 资源 | 教学预设要求模型在合适场景优先用富内容围栏，而不是自绘色块 SVG | 自动：宿主提示词组合测试通过（见 `verify-v030.mjs` / composed host） |

## 3. 综合演示

文件：`docs/demos/restrained-signal-map.rich-ui.json`。

- 风格：白底、细线、克制色块；不使用自绘 SVG 堆色块。
- 内容顺序：引导文字 → 元信息 → 5 步 `diagram`（Z 变换 → 单位圆取值 → DTFT → 周期采样 → DFT）→ 分隔线 → 对照表 → 提示 callout。
- 验证结果：`rich_ui_validate` 通过，`nodes = 6`，`entities = 0`；脚本额外断言整份 demo 不含 `"type":"svg"`。

真机会话复测时，把该 JSON 原样放进 `rich-ui` 围栏即可（或让模型通过 `rich_ui_validate` 校验后输出）。

## 4. 自动化验证与命令

```powershell
# 专项：产物版本、导出、真实 validator、demo、早期 fence 注册
npm run test:rich-ui
# 全量本地检查：v0.3.0 回归 + rich-ui 专项
npm test
```

`test:rich-ui` 的实测输出（2027-01-02）：

```text
RICH_UI_PARITY_OK {"version":"1.5.4","demoTitle":"一张图看懂：从 Z 变换到 FFT","demoNodes":6,"demoSampleValid":true,"earlyFenceRegistered":true,"exportsChecked":9}
```

脚本还断言：非法 RichSpec 返回 `valid:false`；上游 client 加载时的运行时 require 仅限 React / React DOM 相关宿主依赖；并新增 strict Cordis 注入回归测试（未注入 `tools` 时读取 `ctx.tools` 必须抛错），断言 validator 与 fence prompt 都能在 `inject(['tools'])` 后完成注册且返回可释放的 disposer。

## 5. 真机验证记录与仍待复测项

已实测（2027-01-02，重启后的运行进程，通过 DSH SDK 与 `plugin_manager`）：

1. 初次重启后 `rich_ui_validate` 仍缺失。用临时诊断日志定位到真实 Cordis 在 `inject(['tools'])` 之前读取 `ctx.tools` 会抛出 `cannot get property "tools" without inject`，中断了整个 vendored host `apply`，连带丢失 validator 注册和 `rich-ui:fence` prompt。
2. 修复 vendored `packages/rich-ui-next/lib/host/index.js`：`syncTool` 先判 `hasTool`，把 `owner.tools` 访问移入 try；去掉 `inject` 之前的提前 `syncTool()` 调用；仅由 scoped effect 完成注册。
3. 通过 `plugin_manager({action:"set_plugin",target:"include:teaching-preset",enabled:true})` 热重载（返回 `application:"applied"`）；重载后 1–2 秒工具列表刷新，真实 SDK 调 `rich_ui_validate({helpFor:"layout"})` 返回 `valid:true`。
4. 用真实 SDK 提交 `docs/demos/restrained-signal-map.rich-ui.json`，返回 `{"valid":true,"title":"一张图看懂：从 Z 变换到 FFT","nodes":6,"entities":0}`；最终代码 `npm test` 全过，修复后诊断日志不再产生新告警。

以下项目仍需在真实会话里操作验收，**不能仅凭静态检查报告为已通过**：

1. 在真实会话中输出 `rich-ui` 围栏，确认：不显示原始 JSON、流式输出不闪退/不丢内容、多围栏锚点互不干扰。
2. 实际交互：表格排序筛选、图表切换/导出、控件 set/reset、表达式计算、右栏实体详情、`send-message` / `open-url` 动作。
3. 设置页加载不报 `remote.settings` 或 `remote:settings` 注入错误。
4. 复测既有四项反馈：表格单元格内六档强调、作答图片缩略图删除叉居中、`rich-ui` 原始 JSON 泄露、单选再次点击取消并确保表单回传。

## 6. 已知限制

- 上游源码与完整上游测试不在本仓库内；本仓库的测试只覆盖 vendored 编译产物的导出、注册、解析与示例校验，不等价于上游全部 290 项单测。
- `rich-ui` 是可选增强围栏；普通回答仍优先原生 Markdown，不能强制每段都套 RichSpec。
- 本地 link 安装改动源码后，用 `plugin_manager` 热重载并等 1–2 秒让工具列表刷新即可，不需要重启；若仍缺失，先确认 bundle 根 `index.js` 加载最新版本以及根 client 合并产物已重建（`npm run build`）。
