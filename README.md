# Bloomberg Terminal 平替

> 基于 **Tauri 2 + React 18** 的桌面端金融终端原型：实时行情、K 线图、自选股、资讯与金融计算器。

一个轻量的 Bloomberg Terminal 替代品：用 Web 技术做界面，用 Rust 做系统壳与行情数据层，打包成 Windows / macOS / Linux 原生桌面应用。

## 功能

### 仪表盘
- **可拖拽 / 缩放网格布局**（`react-grid-layout`）
- **行情卡片**：价格、涨跌额/涨跌幅、开/高/低/昨收、成交量，30 秒自动刷新；请求失败时回退本地缓存
- **K 线图**：蜡烛图 / 折线图，支持 1 日、5 日、1 月、3 月、6 月、1 年（`lightweight-charts` v5）
- **自选股**：添加 / 删除股票代码，展示最新价与涨跌幅
- **迷你新闻**：展示最新资讯标题

### 资讯
- 按分类（宏观 / 个股 / 市场）筛选、展开摘要、跳转源站

### 计算器
- **期权定价**：Black-Scholes 模型，输出 Call / Put 价格及 Delta、Gamma、Theta、Vega、Rho
- **债券**：牛顿迭代求 YTM，以及麦考利久期、修正久期、凸性
- **风险**：参数法（方差-协方差）VaR，支持 90% / 95% / 99% 置信度与多日持有期

## 技术栈

| 层次 | 选型 |
| --- | --- |
| 桌面容器 | Tauri 2（WebView2 / WKWebView / WebKitGTK） |
| 前端 | React 18、TypeScript 5.6、Vite 6 |
| 样式 | Tailwind CSS 4（自定义终端主题色） |
| 状态 | Zustand 5 |
| 图表 | lightweight-charts 5 |
| 布局 | react-grid-layout 1.5 |
| 图标 | lucide-react |
| 数据层 | Rust + reqwest（Yahoo Finance） |

## 架构

```
React 组件
   │  invoke("fetch_quote" / "fetch_chart")
   ▼
src-tauri/src/market.rs（reqwest：UA / 超时 / 代码校验 / 错误映射）
   │
   ▼
Yahoo Finance Chart API
```

- 行情与 K 线由 **Rust 侧**发起请求，再通过 Tauri IPC 返回前端。
- 之所以不放前端直接请求：WebView 直接访问 Yahoo 会被 **CORS** 拦截，且 Rust 侧可以统一处理 UA、超时、参数校验与错误信息。
- `npm run dev` 纯浏览器调试时回退为 axios（无代理时行情接口会被 CORS 拦截，仅用于调试 UI）。

## 目录结构

```
.
├─ src/
│  ├─ components/
│  │  ├─ Layout.tsx          导航 / 顶栏 / 状态栏
│  │  ├─ Dashboard.tsx       可拖拽仪表盘
│  │  ├─ NewsPanel.tsx       资讯页
│  │  ├─ CalculatorPanel.tsx 三个计算器
│  │  └─ widgets/            Quote / Chart / Watchlist / NewsMini 卡片
│  ├─ services/dataService.ts 行情、K 线、新闻、搜索
│  ├─ store/useAppStore.ts    Zustand 全局状态
│  ├─ utils/financial.ts      Black-Scholes / 债券 / VaR
│  ├─ types.ts                共享类型
│  └─ styles.css              Tailwind 主题
├─ src-tauri/
│  ├─ src/market.rs           行情数据层（reqwest）
│  ├─ src/lib.rs              Tauri 入口与命令注册
│  ├─ capabilities/default.json  Tauri 2 权限清单
│  ├─ Cargo.toml
│  └─ tauri.conf.json
├─ index.html
├─ package.json
└─ vite.config.ts
```

## 快速开始

### 环境要求

- Node.js 18+ 与 npm
- Rust stable（stable toolchain）
- Tauri 2 的系统依赖：
  - **Windows**：Microsoft Edge WebView2 + MSVC 构建工具
  - **macOS**：Xcode Command Line Tools
  - **Linux**：`webkit2gtk-4.1`、`libssl-dev` 等（详见 Tauri 官方文档）

### 安装与运行

```bash
npm install

# 启动桌面应用（推荐）
npm run tauri dev

# 仅启动前端开发服务器（http://localhost:1420）
npm run dev
```

### 打包

```bash
npm run tauri build
```

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 前端开发服务器 |
| `npm run build` | `tsc` 类型检查 + Vite 生产构建 |
| `npm run preview` | 预览构建产物 |
| `npm run tauri dev` | 启动 Tauri 桌面开发模式 |
| `npm run tauri build` | 构建桌面安装包 |

## Tauri 权限

`src-tauri/capabilities/default.json` 为窗口 `main` 授予：

- `core:default` —— 核心 API 默认权限
- `opener:default` —— 用系统默认程序打开外部链接

## 数据接口

Rust 侧暴露两个 Tauri 命令（见 `src-tauri/src/market.rs`）：

| 命令 | 参数 | 返回 |
| --- | --- | --- |
| `fetch_quote` | `{ symbol }` | `QuoteData`：价格、涨跌、开高低收、成交量等 |
| `fetch_chart` | `{ symbol, range, interval }` | `ChartPoint[]`：时间戳 + OHLCV |

- `symbol`：`AAPL`、`600519.SS`、`0700.HK` 等 Yahoo Finance 代码
- `range`：`1d` / `5d` / `1mo` / `3mo` / `6mo` / `1y` / `5y`
- `interval`：`1m` / `2m` / `5m` / `15m` / `30m` / `60m` / `1d` / `1wk` / `1mo`
- 数据来源为 Yahoo Finance 公开接口，**仅供学习与个人研究使用**，不构成投资建议

## 已知限制 / Roadmap

- [ ] 顶部搜索框与 `selectedSymbol` 尚未接入业务逻辑
- [ ] 日内 K 线：`fetchChartData` 暂按日线截断时间，`interval` 未随 `range` 自动匹配
- [ ] 新闻与代码搜索目前为模拟数据
- [ ] 无本地缓存与请求限流，高频刷新可能触发 Yahoo 429
- [ ] 仪表盘布局与自选股未持久化
- [ ] 债券凸性、VaR 口径等金融公式待校正，并补充单元测试
- [ ] 缺少应用截图等展示素材

## 许可证

本项目采用 **MIT + NO CLAUDE License (MITNC-1.0)**，全文见 [LICENSE](LICENSE)。

该协议以 MIT 为基础，但明确排除 **Anthropic, PBC** 及其关联方使用本项目（包括模型训练、评估、抓取等用途）。它属于 **Source-Available** 协议，并非 OSI 认证的开源协议；SPDX 标识为 `LicenseRef-MITNC-1.0`。

协议模板来源：[the-shop/mitnc](https://github.com/the-shop/mitnc)（v1.0）。

> 以上为协议要点说明，不构成法律意见。
