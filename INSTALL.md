# 安装 install

## 支持环境

- DeepSeek Harness：`>=0.4.0-rc.1 <0.4.2-0`（官方 0.4.0-rc.1 / 0.4.0-rc.2 / 0.4.1-alpha.*）。
- 系统：Windows / macOS / Linux；Host 为原生 ESM，零第三方 npm 依赖，无需单独安装依赖。

## 安装步骤（必须按顺序）

### 方式 A：从 GitHub 安装

1. 克隆或下载本仓库：`git clone https://github.com/mounta1n-18/dsh-teaching-preset.git`（或 Release 源码包）。
2. 在 DSH 的插件管理页面选择“从本地/路径安装插件”，指向本仓库根目录；或者命令行执行：
   ```powershell
   dsh plugin --profile desktop add link:<本仓库绝对路径>
   ```
3. **安装或更新完成后，先完全退出 DSH 再重新打开（必须真正重启，不能只刷新页面）。**
4. 重启后新建会话，在输入框上方的预设下拉框选择「学习模式」。

### 方式 B：从 npm 安装

 1. 确保已发布 `dsh-teaching-preset@0.4.2` 到 npm（维护者执行 `npm publish --access public`，见 README 发布流程）。
2. 命令行执行：
   ```powershell
   dsh plugin --profile desktop add dsh-teaching-preset
   ```
   或在 DSH 插件页的添加插件输入框中输入包名 `dsh-teaching-preset`。
3. **完全退出并重启 DSH**，再新建会话并选择「学习模式」。

## 验证是否加载

- 新会话预设下拉框能找到「学习模式」。
- 登录 DSH 后在浏览器访问 `http://127.0.0.1:<当前端口>/dsh-teaching/health` 返回 `{"ok":true,...}`；`/dsh-rich-content/health` 返回 `{"ok":true,"name":"dsh-teaching-preset/rich-content","version":"0.4.2",...}`。
- 新学习会话中模型应能输出彩色药丸、知识卡片并发送 `quiz` 表单。

## 升级与卸载

- 升级同样需要重启 DSH；学习数据位于 `~/DSH-Learning` 默认目录或你指定的独立目录，更新/卸载不会删除。
- 运行时配置在 `~/.dsh/teaching-preset/`。
