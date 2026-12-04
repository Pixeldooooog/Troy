# 如何在本地开发与调试 Troy

状态：生效　　最后更新：2026-11-29

适用于：修改 Troy 界面、Rust 核心或桌面宿主的开发者。

## 环境要求

- Node.js 22 LTS（22.13 或更高小版本）与 npm。
- 文档检查需要 Python 3，桌面模式还需要稳定版 Rust。
- macOS：Xcode Command Line Tools。
- Windows：MSVC C++ Build Tools、Windows SDK 和 WebView2。可在装有 GNU Make 的 Git Bash 中运行 make 命令，也可在 PowerShell 直接启动桌面调试。

## 命令

在仓库根目录运行。首次运行会根据锁文件安装前端依赖，`make app` 首次还会编译 Rust。

| 命令         | 用途                                                                                   |
| ------------ | -------------------------------------------------------------------------------------- |
| `make setup` | 安装锁定的前端依赖，启用提交钩子                                                       |
| `make dev`   | 在浏览器打开模拟行情界面，适合调整布局、深浅色与交互。只需要 Node.js、npm 和 Make      |
| `make app`   | 启动使用真实数据源的 Troy Dev。前端支持热更新，Rust 改动会重新编译，原生日志在终端输出 |
| `make check` | 运行文档检查，检查版本一致性和格式，运行 ESLint、Vitest、前端构建、Rust 测试和 Clippy  |
| `make test`  | 只运行前端与 Rust 测试                                                                 |
| `make build` | 构建前端与桌面宿主（发布产物由云端流水线构建，见[发布指南](release.md)）               |
| `make clean` | 删除前端构建输出与 Rust 编译缓存                                                       |
| `make help`  | 查看所有命令                                                                           |

不使用 Make 时，等价的桌面调试命令：

```sh
npm ci
npm run tauri -- dev --config src-tauri/tauri.dev.conf.json
```

仅检查文档时，在根目录运行 `python3 scripts/check-docs`。它检查目录、状态、索引和相对链接。

## 调试环境

Troy Dev 使用独立的应用标识和数据目录，可与日常使用的 Troy 同时运行。桌面开发服务使用
`127.0.0.1:1430`，浏览器模拟服务使用 `127.0.0.1:1431`。在开发窗口右键选择「检查元素」可以查看界面，
终端按 `Ctrl+C` 停止调试。菜单栏面板在浏览器模式下用 `http://127.0.0.1:1431/?panel` 预览，把窗口调到 340×548 即为实际尺寸；
桌面版左键点菜单栏 / 托盘图标打开，右键仍是原生菜单。

README 截图来自浏览器模拟：地址加 `?lang=en&theme=dark&demo` 可切换语言、外观并填入示例持仓。总览按 1280×900、1.5 倍缩放截取（1920×1350），
面板放进 340×548 的 iframe 按 2 倍截取（Chrome 无头模式的窗口最窄约 500 像素），再转为 WebP 存入 `assets/`。

## 本地数据

数据库位于各自应用数据目录的 `v2/quotes.sqlite3`。正式版首次启动会接续 2.0.x 数据库，macOS 也会导入
1.x 数据。开发版的设置与持仓保存在独立的 SQLite 数据库中。设置 `TROY_DATA_DIR` 可以指定临时数据库目录。

单独验证报价、汇率换算、提醒与迁移：

```sh
cargo test --locked -p troy-core
```

## 磁盘占用

Rust 增量编译缓存（`target/`）会增长到十几 GB。长期不开发时运行 `make clean` 释放空间，下次 `make app` 会完整重新编译。
