# Changelog

## 0.4.3 — 2027-01-02

### Fixed
- 所有题型的作答区统一为随内容增宽的窄输入框，支持直接输入、拖拽、粘贴或选择图片，替换原来的虚线图片占位框。
- 选择题补充文字、填空题文字和作答图片均随表单提交进入同一条用户消息；图片经 DSH `attachments.admitPromptContent` 转为正式图像内容块，模型可直接看见。
- 本地判分、解析和静默回传保持不变；新增表单提交路由回归测试，覆盖带图、仅文字与附件服务调用次数。

## 0.4.2 — 2027-01-02

### Changed
- 全局富内容默认规则升级：`rich-content`、`rich-ui` 与教学预设统一要求实质回答以富组件为主呈现。禁止「普通 Markdown / GFM 表格 + 末尾单个 callout」式汇报；多个维度时至少组合两类互补组件。
- 移除“普通表格不必套卡片”“正文优先原生 Markdown”“按需使用”等宽松或互相矛盾的措辞；复杂对比、图表、流程、数据报告与交互优先 `rich-ui`，教学围栏与快捷围栏保留为补充。
- 新增默认提示词与教学提示词回归断言，确保富内容规则在所有预设下生效。

## 0.4.1 — 2027-01-02

### Fixed
- DSH 0.4.1-alpha.2 合并 bundle 预设插件时按 profile 目录解析 `./agent.js`，导致 npm 安装的「学习模式」加载失败（`teaching-agent (./agent.js): never started`）。根 `cordis.patch.yml` 的 rich-content / teaching-preset / teaching-agent 入口现全部改用稳定包导出名 `dsh-teaching-preset/rich-content`、`dsh-teaching-preset`、`dsh-teaching-preset/agent`。
- 自检新增根补丁相对路径禁令与包导出目标存在性断言。

## 0.4.0 — 2027-01-02

### Added
- 倒计时“归零后继续计时（超时）”复选框；到点后继续累计并在计时器角落、专注模式实时显示已超时多久。
- 计时器公开字段 `overtime`、`expired`、`overtimeMs`；`teach_timer_control` 支持 `overtime:true` 与 `set_overtime`，模型可读取超时时间。

### Changed
- `rich-ui`、`rich-content` 提示词改为 DSH 原生内部能力口吻，默认鼓励主动使用；移除强制逐块校验与失败退回纯文本的劝退内容，校验改为大块/陌生字段按需调用。
- 首次进入专注模式默认居中；布局偏好改用新的 v3 持久化键。

### Fixed
- 暂停后继续倒计时不再清零超时计时（开启超时时）；关闭超时时若已到期则立即结束并保留超时读数。
- `rich_ui_validate` 在真实 Cordis 注入 tools 后注册（0.3.1 之后的修复一并纳入本版）。

## 0.3.1
- 表格单元格六档强调、rich-ui 早期注册与校验工具注入、作答图片移除按钮居中、单选可取消。
