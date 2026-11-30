# 如何发布 Troy

状态：生效　　最后更新：2026-11-29

适用于：发布新版本的维护者。前置条件：仓库写权限；已完成下面的一次性设置。

## 持续集成

代码提交至 main 或发起 PR 时，[CI](../../.github/workflows/ci.yml) 在 macOS 和 Windows 上运行与本地相同的 `make setup`、
`make check`（文档检查、版本号一致性、Prettier、ESLint、Vitest、前端构建、rustfmt、Rust 测试与 Clippy），再编译桌面宿主。
Windows runner 缺少 GNU Make 时由 Chocolatey 补装，文档检查使用 `python`（Makefile 变量 `PYTHON`）。PR 标题按
gitmoji 规范检查。Dependabot 每月检查 npm、Cargo 依赖与 GitHub Actions。

## 一次性设置：自动更新签名

把更新签名私钥添加为仓库 Secret `TAURI_SIGNING_PRIVATE_KEY`（有密码再加
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`），对应公钥已写在 `src-tauri/tauri.conf.json`。这是 Tauri 对更新包的签名，
与 Apple / Windows 代码签名无关。

请备份私钥：丢失后，已安装的应用将无法校验之后的更新。

## 发布步骤

1. 统一修改版本号（所有声明版本的文件会一起更新）：

   ```sh
   npm run version:set -- 2.1.2
   ```

2. 在 `CHANGELOG.md` 中把 `Unreleased` 改为 `[2.1.2] - YYYY-MM-DD`。
3. 提交 `🔖 Release v2.1.2` 并合并到 main。
4. 触发发布：推送标签 `git tag v2.1.2 && git push origin v2.1.2`；或在
   [Release](https://github.com/Pixeldooooog/Troy/actions/workflows/release.yml) 选择 **Run workflow**，分支选
   **main**，填写标签 `v2.1.2`。

## 流水线做什么

在两个平台重新运行测试，构建 macOS 通用 DMG 和 Windows x64 安装包，验证架构、DMG 挂载及「应用程序」拖放入口、
Windows 静默安装及两个平台的应用启动。两端成功后生成 SHA-256 清单和含更新包签名的 `latest.json` 清单，
发布 GitHub Release，并回读公开附件校验。

- 手动运行旧标签会从该标签的提交重新构建并校验已有下载；新标签在打包成功后创建。
- 重试同一标签会保留已公开的附件。
- Mac 包采用 ad hoc 签名，Windows 安装包未经代码签名。

## 验证

- Release 页面同时有 DMG、EXE、`SHA256SUMS.txt` 与 `latest.json`。
- 已安装的旧版本在「设置 → 关于 → 检查更新」中能看到新版本。
