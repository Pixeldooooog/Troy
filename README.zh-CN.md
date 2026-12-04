<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/troy-banner-dark.webp">
    <img src="assets/troy-banner-light.webp" width="100%" alt="Troy">
  </picture>
</p>

<h3 align="center">跟踪银行积存金、上海金和国际现货金。</h3>

<p align="center">
  <a href="https://github.com/Pixeldooooog/Troy/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Pixeldooooog/Troy?style=flat-square&color=8A6A1F"></a>
  <a href="https://github.com/Pixeldooooog/Troy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Pixeldooooog/Troy/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-365854?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b><br>
  <a href="#install">安装</a> ·
  <a href="#features">看盘</a> ·
  <a href="#markets">数据源</a> ·
  <a href="#usage">使用</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="#development">开发</a>
</p>

---

Troy 以金衡盎司命名。把常看的银行买入价固定到 Mac 菜单栏，在总览对比五家银行的报价、上金所 Au99.99 和国际现货金。Windows 通过系统托盘查看行情。持仓、价格提醒和采样历史保存在本机。

<a id="install"></a>

## 安装

从 [GitHub Releases](https://github.com/Pixeldooooog/Troy/releases/latest) 下载最新版本。

| 平台                               | 安装包                              | 说明                               |
| :--------------------------------- | :---------------------------------- | :--------------------------------- |
| macOS 14+（Apple Silicon / Intel） | `Troy-vX.Y.Z-macOS-universal.dmg`   | 打开 DMG，把 Troy 拖进「应用程序」 |
| Windows 11 x64                     | `Troy-vX.Y.Z-Windows-x64-setup.exe` | 运行安装程序                       |

> [!NOTE]
> Mac 包使用 ad hoc 签名，未经 Apple 公证，首次打开需要在「系统设置 → 隐私与安全性」中允许。Windows 安装包未做代码签名，SmartScreen 可能会提示。每个版本都附带 `SHA256SUMS.txt` 用于校验。

在 **设置 → 关于** 中点 **检查更新** 可立即查询最新正式版。开启自动检查后，Troy 会缓存成功查询的结果 24 小时。发现新版时可先阅读说明，再选择下载或安装并重启。

<a id="features"></a>

## 看盘

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/overview-zh-dark.webp">
  <img width="100%" src="assets/overview-zh-light.webp" alt="Troy 总览，含银行行徽、侧栏迷你走势图、持仓盈亏和多品种走势对比">
</picture>

<sub>Troy 2.2.0 · 模拟行情与持仓 · 图中时间为北京时间</sub>

| 在哪里         | 可以看到什么                                                                                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **持仓卡片**   | 当前买入价、赎回价和价差。把鼠标移到小折线上看该分钟的末笔采样，点卡片右上角可固定品种。填写持有克数和成本后，还能看到参考市值与盈亏。                                        |
| **走势对比**   | 在图上移动鼠标，或选中图表后按左右方向键，查看同一分钟各品种的原价与单位。纵轴可切换区间涨跌幅（%）、元/克或美元/盎司。点图例可显隐对应曲线。                                 |
| **品种详情**   | 切换分时、1 分或 5 分钟 K、日 K、周 K、月 K。报价与采集时间分开显示。在图上滚动或双指缩放时间轴，放大后拖动平移，双击还原。未缩放时在图上横滑，按当前侧栏顺序切换品种。       |
| **买入价排行** | 在可比较的时间窗内，将人民币积存金按买入价排序，显示与最低报价的差额。                                                                                                        |
| **到价提醒**   | 每个品种可设一个目标价。拖动图上的提醒线可调价，也可点价格标签直接输入，按回车保存。触及或低于目标时提醒一次，重新高于目标后恢复监测。关窗后可从菜单栏或托盘打开 Troy。       |
| **设置**       | 左下角齿轮可切换语言、外观、涨跌颜色、登录时启动和自动检查更新。发现 GitHub 正式版时，Troy 会提示你打开对应版本的下载页。有匹配的签名更新包时，也可以在设置中选择安装并重启。 |

**2.2 新增。** 从侧栏打开计算器，输入买入金额并核对渠道费率，即可估算全部或部分卖出的保本价。分时图展示北京时间 09:10 至 22:30 的行情。左键点菜单栏或托盘图标可打开行情面板，查看全部报价与分时小图并一键固定；菜单栏标题用箭头显示当日涨跌，右键菜单按你的涨跌颜色标出各品种方向。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/panel-zh-dark.webp">
  <img width="300" src="assets/panel-zh-light.webp" alt="Troy 菜单栏面板：固定的工行价格、各品种价格涨跌与分时小图，以及打开与退出按钮">
</picture>

<a id="markets"></a>

## 数据源

| 品种                   | 单位      | 报价                     | 轮询 |
| :--------------------- | :-------- | :----------------------- | ---: |
| 工商银行积存金         | 元/克     | 主动积存价，另显示赎回价 |  5 s |
| 招商银行黄金账户       | 元/克     | 客户买入价，另显示赎回价 |  5 s |
| 建设银行积存金         | 元/克     | 官网主动积存价与赎回价   |  5 s |
| 民生积存金（京东金融） | 元/克     | 接口参考价，无赎回价     |  5 s |
| 浙商积存金（京东金融） | 元/克     | 接口参考价，无赎回价     |  5 s |
| 上海黄金交易所 Au99.99 | 元/克     | 官方延时行情             | 30 s |
| 国际现货黄金 XAU/USD   | 美元/盎司 | 实时代理报价             | 10 s |
| 美元兑人民币           | —         | 仅用于单位换算           | 60 s |

**报价时间与采集时间。** 表中是默认查询间隔。在设置中可单独选择一家银行，按 3、5 或 10 秒追踪。某个来源请求失败时，只有该来源会延长间隔，成功后恢复。上金所的公开行情表提供交易日，分时图采用交易所分钟数据里的时刻。[上金所延时行情](https://www.sge.com.cn/sjzx/yshqbg)

**对比单位。** 人民币价格轴用当前可用的美元兑人民币参考汇率和金衡盎司克数折算国际金，图下列出所用汇率。美元轴显示国际现货原价。选 % 可以对比各品种相对窗口内首笔报价的涨跌幅。

<a id="usage"></a>

## 使用

1. 点 **总览** 标题旁的抽屉图标管理积存金，也可打开 **设置 → 持仓**。克数和成本价可以不填，填了就能看到盈亏。
2. 在 **总览** 查看持仓、走势对比、市场基准和买入价排行。点击任意卡片或行情可进入该品种的详情页。侧栏收起时，顶部会显示滚动行情。
3. 在详情页可以把品种 **固定到菜单栏或托盘**，也可以设置 **到价提醒**。

| 快捷键                    | 作用           |
| :------------------------ | :------------- |
| <kbd>⌘</kbd> <kbd>1</kbd> | 回到总览       |
| <kbd>⌘</kbd> <kbd>\</kbd> | 收起或展开侧栏 |
| <kbd>⌘</kbd> <kbd>,</kbd> | 打开设置       |

Windows 上用 <kbd>Ctrl</kbd> 代替 <kbd>⌘</kbd>。

在 macOS 上，关闭窗口、按 <kbd>⌘</kbd> <kbd>Q</kbd> 或在 Dock 里选择退出，都只会隐藏窗口和 Dock 图标，采集继续进行。从菜单栏选择 **打开 Troy** 可以恢复窗口，选择 **退出 Troy** 才会结束进程。

<a id="faq"></a>

## FAQ

<details>
<summary><b>「日涨跌」是怎么算的？</b></summary>

数据源公布了昨收价时（国际金价、美元兑人民币）就用官方昨收价；否则对比本机记录的北京时间上一日最后一笔报价。鼠标悬停在涨跌上会显示用的是哪一种。前一天电脑没运行、又没有官方昨收价时，会显示「—」。

</details>

<details>
<summary><b>持仓市值为什么用赎回价？</b></summary>

赎回价才是你现在卖出能拿到的价格，所以用它算市值更接近实际。没有赎回价的品种（比如京东渠道的两款）会改用买入价。

</details>

<details>
<summary><b>我的持仓数据存在哪里？</b></summary>

持仓和偏好保存在本机的 `quotes.sqlite3`，行情采样和提醒目标也写入同一数据库。

</details>

<details>
<summary><b>为什么有些时段图表是空白的？</b></summary>

上金所分时图采用交易所发布的分钟数据，其他品种使用本机采样。缺少分钟数据的时段会留白。

</details>

<details>
<summary><b>原来的 Swift 版本在哪里？</b></summary>

Troy 1.x 是 macOS 原生 SwiftUI 应用，源码保存在 `v1.*` 标签中。Troy 2 支持 macOS 和 Windows，在 Mac 上首次启动时会导入旧版数据。

</details>

<details>
<summary><b>从 2.0.x 升级，哪些会保留？</b></summary>

从 2.1 起应用标识改为 `com.pixeldooooog.troy`（原为 `local.goldmonitor.desktop`）。首次启动时会复制旧数据库，行情历史、到价提醒和固定品种都会保留，旧文件原样留着。2.0.x 窗口里设置的语言、主题和持仓存在网页存储中，需要重新设置一次。macOS 会重新请求通知权限。

</details>

<a id="development"></a>

## 开发

```sh
make setup   # 安装锁定的依赖并启用提交钩子
make dev     # 浏览器里用模拟行情调界面
make app     # 启动使用真实数据源的桌面版 Troy Dev
make check   # 文档、版本号、格式、ESLint、Vitest、构建、Rust 测试与 Clippy
```

- [开发指南](docs/guides/development.md)：环境要求、调试、本地数据
- [架构总览](docs/architecture.md)：采集、存储与提醒如何在同一个 Rust 进程中运行
- [发布指南](docs/guides/release.md)：CI、更新签名与发布流水线
- [文档索引](docs/README.md)
- [AGENTS.md](AGENTS.md)：贡献者与 AI 编码智能体的开发约定

## 许可证

[MIT](LICENSE) © Pixeldooooog
