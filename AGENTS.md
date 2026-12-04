# Troy 开发指南

本文件给 AI 编码智能体与开发者使用，只写本仓库特有的规则。通用工程规范见 Pixeldooooog `standards/`
（智能体开发见 `standards/08-agents.md`）；仓库约定在统一规范的基础上补充 Troy 的实现与兼容性要求。
用户在对话中的明确指示优先于本文件。

## 项目概览

Troy 是本地金价看盘桌面应用：跟踪五家银行黄金账户、上金所 Au99.99 与国际现货金，常驻 macOS 菜单栏 /
Windows 托盘，持仓、提醒与采样历史只保存在本机。类型：`app`。当前版本 2.1.x，已对外发布，用户数据需要向后兼容。

## 目录结构

```text
src/                 React + TypeScript 主窗口与菜单栏面板（pages、panel、components、hooks、lib、i18n、store、styles、mocks）
src-tauri/           Tauri 2 宿主：命令、托盘、通知、窗口生命周期、数据迁移、自动更新
crates/troy-core/    Rust 核心：feeds（数据源）、market（品种与换算）、monitor（采集与阈值）、storage（SQLite）
scripts/             version.mjs（统一版本号）、check-docs（文档检查）
docs/                文档，入口 docs/README.md
.agents/skills/      智能体技能（.claude/skills 链接到这里）
```

## 常用命令

```sh
make setup                        # 安装锁定的依赖并启用提交钩子
make dev                          # 浏览器模拟行情（127.0.0.1:1431）
make app                          # 桌面版 Troy Dev，真实数据源（127.0.0.1:1430）；首次会完整编译 Rust
make test                         # 运行前端与 Rust 测试
make check                        # 提交前必须通过（含 scripts/check-docs）
npx vitest run src/lib/tape.test.ts   # 运行单个前端测试
cargo test --locked -p troy-core      # 只跑 Rust 核心测试
```

## 架构边界

1. 采集、存储、阈值与提醒只在 Rust 进程中运行（`troy-core` + `src-tauri`）。窗口隐藏、重开、刷新不得影响它们。
2. 前端只通过 `src/lib/api.ts` 的 Tauri 命令取快照、查历史、改设置；**前端绝不直接访问数据源或 SQLite**。
3. `troy-core` **不依赖 Tauri**，必须能脱离桌面独立运行与测试。
4. 平台差异（菜单栏、托盘、通知）只在 `src-tauri` 中实现；核心与主窗口两端共享。
5. 浏览器模式依赖 `src/mocks/`：新增 Tauri 命令时同步补 mock，否则 `make dev` 会坏。

## 工作流

按改动规模选流程（standards/08-agents.md §8.4）：

- 微小 / 小改动：先写失败测试 → 修复 → `make check` → 同步文档 → 提交。
- 新功能、跨模块改动、改存储格式或数据源、超过 1 小时：先在 `docs/plans/<topic>.md` 建 plan（模板见 standards），
  按“需求 → 设计 → 门禁 → 任务 → 逐阶段实施”执行；每次停下前更新 plan 的“进度”节。
- 开始前先读 [docs/architecture.md](docs/architecture.md) 与 [docs/README.md](docs/README.md) 中的活跃计划。

## 文档同步

文档与代码同一提交更新，描述代码当前的真实状态（standards/03-documentation.md §3.5）：

| 代码变化                                             | 更新                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 保本计算的输入、费率、舍入或失败状态                 | [计算器规格](docs/specs/bank-calculator.md)                                                                  |
| 分时历史窗口、缺报与曲线选择                         | [分时图规格](docs/specs/intraday-charts.md)                                                                  |
| 报价链路、数据源、品种、存储格式、阈值语义、平台行为 | `docs/architecture.md`                                                                                       |
| 命令、目录、调试方式、本地数据位置                   | 本文件 + `docs/guides/development.md`                                                                        |
| CI、签名、发布流程                                   | `docs/guides/release.md`                                                                                     |
| 用户可感知的功能、界面、行为                         | `CHANGELOG.md` `Unreleased`；影响功能表、品种表、用法、FAQ 或截图时，`README.md` 与 `README.zh-CN.md` 一起改 |
| 新增、移动、归档文档                                 | `docs/README.md` 索引                                                                                        |

阶段完成 = 代码 + 测试 + 文档。文档没同步的阶段不算完成；只完成一部分时，文档如实写出已实现与未实现的部分。

## 技能路由

技能在 `.agents/skills/<name>/SKILL.md`。遇到下列情况必须使用：

| 情况                             | 必须使用         |
| -------------------------------- | ---------------- |
| 修改了代码、配置或命令，准备提交 | `docs-sync`      |
| plan 中一个阶段的任务全部完成    | `phase-closeout` |

## 编码约定

- 前端：ESLint + Prettier（`npm run format`）；Rust：`cargo fmt`、`clippy -D warnings`。
- 新增文案同时修改 `src/i18n/zh.ts` 与 `src/i18n/en.ts`（只改一个会让另一种语言显示 key）。
- 金额与价格保留数据源的原始单位与精度，换算只在展示层或 `market.rs` 中进行；不在多处重复换算。
- 每个数据源独立失败、独立退避（最长 300 秒），一个源的失败不得影响其他源。
- 上金所分时图使用交易所分钟数据，其余品种使用本机采样，不插值、不补造休眠时段的数据。

## 测试要求

- 数据源解析、单位换算、阈值触发/回升重置、迁移必须有离线测试（`crates/troy-core/tests/`，使用脱敏夹具）。
- 前端计算逻辑（`src/lib/`）配 Vitest 测试。
- 在线行情只做手动冒烟，不进入自动测试，避免第三方服务波动阻断 CI。
- **不得为了通过检查而删除、跳过或放宽测试。**

## 兼容性

Troy 已有安装用户，与发布前仓库不同：

- 数据库与配置的格式变更必须提供迁移，并在事务内完成、可重试、不重复导入；保留旧数据供回退。
- **不得更改应用标识 `com.pixeldooooog.troy` 与更新签名公钥**（改了已安装用户将无法升级）。

## 授权边界

- **直接做**：读代码、改工作区文件、运行 make 目标与测试、用户授权后在当前分支本地提交。
  提交格式 `<gitmoji> [scope: ]<Summary>`；scope：`ui`、`core`、`feeds`、`storage`、`desktop`、`release`。
- **先问**：新增依赖；改数据库 schema 或迁移；改 Tauri 权限（`src-tauri/capabilities/`）；改 CI 与发布配置。
- **绝不**：未经当前对话明确要求就 push、打 tag、触发发布（发布只由云端流水线构建，见
  [docs/guides/release.md](docs/guides/release.md)）；在仓库中保存或输出 `TAURI_SIGNING_PRIVATE_KEY`；提交 `target/`、`dist/`、
  `.vite/`、`src-tauri/gen/` 或本地数据库。

## 完成与汇报

状态：完成 / 部分完成 / 需要决定 / 受阻（定义见 standards/08-agents.md §8.3.6）。每次交付按以下格式汇报：

```markdown
**状态**：
**改了什么**：
**验证**：（运行的检查、结果；fixture / 集成 / 真实验收）
**文档**：（更新了哪些；未更新的为什么不需要）
**未完成 / 风险**：
```

## 经验

<!-- 被纠正过、以后不能再犯的具体经验。每条：可执行的规则 + 例子。超过 15 条时整理。 -->
