# Troy 开发指南

本文件给 AI 编码智能体与开发者使用，只写本仓库特有的规则。通用工程规范见 Pixeldooooog `standards/`；
两者冲突时以本文件为准，用户在对话中的明确指示优先于本文件。

## 项目概览

Troy 是本地金价看盘桌面应用：跟踪五家银行黄金账户、上金所 Au99.99 与国际现货金，常驻 macOS 菜单栏 /
Windows 托盘，持仓、提醒与采样历史只保存在本机。类型：`app`。当前版本 2.1.x，已对外发布，用户数据需要向后兼容。

## 目录结构

```text
src/                 React + TypeScript 主窗口（pages、components、hooks、lib、i18n、store、styles、mocks）
src-tauri/           Tauri 2 宿主：命令、托盘、通知、窗口生命周期、数据迁移、自动更新
crates/troy-core/    Rust 核心：feeds（数据源）、market（品种与换算）、monitor（采集与阈值）、storage（SQLite）
scripts/version.mjs  统一设置 / 检查所有文件中的版本号
docs/                文档，入口 docs/README.md
```

## 常用命令

```sh
make setup                        # 安装锁定的依赖并启用提交钩子
make dev                          # 浏览器模拟行情（127.0.0.1:1431）
make app                          # 桌面版 Troy Dev，真实数据源（127.0.0.1:1430）
make check                        # 提交前必须通过
npx vitest run src/lib/tape.test.ts   # 运行单个前端测试
cargo test --locked -p troy-core      # 只跑 Rust 核心测试
```

## 架构边界

- 采集、存储、阈值与提醒只在 Rust 进程中运行（`troy-core` + `src-tauri`）。窗口隐藏、重开、刷新不得影响它们。
- 前端只通过 `src/lib/api.ts` 的 Tauri 命令取快照、查历史、改设置；**前端不直接访问数据源或 SQLite**。
- `troy-core` 不依赖 Tauri，必须能脱离桌面独立运行与测试。
- 平台差异（菜单栏、托盘、通知）只在 `src-tauri` 中实现；核心与主窗口两端共享。
- 浏览器模式依赖 `src/mocks/`：新增 Tauri 命令时同步补 mock，否则 `make dev` 会坏。

## 开发流程

1. 先读 [docs/architecture.md](docs/architecture.md)。
2. 改变报价链路、存储格式、阈值语义或平台行为时，同一提交更新 `docs/architecture.md`。
3. 新增文案同时修改 `src/i18n/zh.ts` 与 `src/i18n/en.ts`。
4. 用户可感知的变化写入 `CHANGELOG.md` 的 `Unreleased`。

## 编码约定

- 前端：ESLint + Prettier（`npm run format`）；Rust：`cargo fmt`、`clippy -D warnings`。
- 金额与价格保留数据源的原始单位与精度，换算只在展示层或 `market.rs` 中进行；不在多处重复换算。
- 每个数据源独立失败、独立退避（最长 300 秒），一个源的失败不得影响其他源。
- 图表只绘制本机实际采集到的报价，不插值、不补造休眠时段的数据。

## 测试要求

- 数据源解析、单位换算、阈值触发/回升重置、迁移必须有离线测试（`crates/troy-core/tests/`，使用脱敏夹具）。
- 前端计算逻辑（`src/lib/`）配 Vitest 测试。
- 在线行情只做手动冒烟，不进入自动测试，避免第三方服务波动阻断 CI。

## 兼容性

Troy 已有安装用户，与发布前仓库不同：

- 数据库与配置的格式变更必须提供迁移，并在事务内完成、可重试、不重复导入；保留旧数据供回退。
- 不得更改应用标识 `com.pixeldooooog.troy` 与更新签名公钥。

## 提交与发布

- 提交格式：`<gitmoji> [scope: ]<Summary>`，见 standards/06-git.md。
- scope：`ui`、`core`、`feeds`、`storage`、`desktop`、`release`。
- 发布流程见 [docs/guides/release.md](docs/guides/release.md)；发布产物只由云端流水线构建。

## 禁止事项

- 不提交 `target/`、`dist/`、`.vite/`、`src-tauri/gen/`、本地数据库。
- 不在仓库中保存或输出 `TAURI_SIGNING_PRIVATE_KEY`。
- 未经用户要求不 push、不打 tag、不触发发布。
