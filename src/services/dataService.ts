import axios from "axios";
import { invoke } from "@tauri-apps/api/core";
import type { QuoteData, ChartDataPoint, NewsItem } from "../types";

/**
 * 数据服务层
 *
 * 行情 / K 线统一走 Rust 侧（src-tauri/src/market.rs）暴露的 Tauri command：
 * WebView 直接请求 Yahoo 会被 CORS 拦截，因此真正的网络请求由 Rust 发起。
 * 只有纯浏览器调试（npm run dev，非 Tauri 容器）时才回退到 axios。
 */

const YAHOO_API_BASE = "https://query1.finance.yahoo.com/v8/finance/chart";

/** 是否运行在 Tauri 容器中 */
function runningInTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** 把 invoke 抛出的字符串错误规整成 Error，方便上层统一处理 */
function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return JSON.stringify(error);
}

/** Rust 侧返回的原始 K 线点（time 为秒级时间戳） */
interface RawChartPoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * 获取股票实时行情
 * @param symbol 股票代码，如 AAPL
 * @returns 行情数据
 */
export async function fetchQuote(symbol: string): Promise<QuoteData> {
  if (runningInTauri()) {
    try {
      return await invoke<QuoteData>("fetch_quote", { symbol });
    } catch (error) {
      throw new Error(toMessage(error));
    }
  }

  return fetchQuoteInBrowser(symbol);
}

/**
 * 获取股票历史 K 线数据
 * @param symbol 股票代码
 * @param range 时间范围：1d, 5d, 1mo, 3mo, 6mo, 1y, 5y
 * @param interval 时间间隔：1m, 2m, 5m, 15m, 30m, 60m, 1d, 1wk, 1mo
 * @returns K 线数据数组
 */
export async function fetchChartData(
  symbol: string,
  range: string = "1mo",
  interval: string = "1d"
): Promise<ChartDataPoint[]> {
  if (runningInTauri()) {
    try {
      const points = await invoke<RawChartPoint[]>("fetch_chart", {
        symbol,
        range,
        interval,
      });

      return points.map((point) => ({
        // 图表按日线展示，时间统一截断到日期（后续支持分钟线时改用秒级时间戳）
        time: new Date(point.time * 1000).toISOString().split("T")[0],
        open: point.open,
        high: point.high,
        low: point.low,
        close: point.close,
        volume: point.volume,
      }));
    } catch (error) {
      throw new Error(toMessage(error));
    }
  }

  return fetchChartDataInBrowser(symbol, range, interval);
}

/**
 * 浏览器环境下的行情请求（无 CORS 代理时会被拦截，仅用于本地调试 UI）
 */
async function fetchQuoteInBrowser(symbol: string): Promise<QuoteData> {
  const url = `${YAHOO_API_BASE}/${symbol}?interval=1d&range=1d`;
  const response = await axios.get(url);
  const result = response.data.chart.result[0];
  const meta = result.meta;
  const quote = result.indicators.quote[0];
  const lastIdx = quote.close.length - 1;

  return {
    symbol: meta.symbol,
    name: meta.shortName || meta.symbol,
    price: meta.regularMarketPrice ?? quote.close[lastIdx] ?? 0,
    change: meta.regularMarketChange ?? 0,
    changePercent: meta.regularMarketChangePercent ?? 0,
    volume: meta.regularMarketVolume ?? 0,
    high: meta.regularMarketDayHigh ?? 0,
    low: meta.regularMarketDayLow ?? 0,
    open: meta.regularMarketOpen ?? 0,
    prevClose: meta.previousClose ?? 0,
    timestamp: Date.now(),
  };
}

/**
 * 浏览器环境下的 K 线请求（仅用于本地调试 UI）
 */
async function fetchChartDataInBrowser(
  symbol: string,
  range: string,
  interval: string
): Promise<ChartDataPoint[]> {
  const url = `${YAHOO_API_BASE}/${symbol}?interval=${interval}&range=${range}`;
  const response = await axios.get(url);
  const result = response.data.chart.result[0];
  const timestamps: number[] = result.timestamp ?? [];
  const quote = result.indicators.quote[0];

  return timestamps.flatMap((time, idx) => {
    const close = quote.close?.[idx];
    if (close === null || close === undefined) return [];

    return [
      {
        time: new Date(time * 1000).toISOString().split("T")[0],
        open: quote.open?.[idx] ?? 0,
        high: quote.high?.[idx] ?? 0,
        low: quote.low?.[idx] ?? 0,
        close,
        volume: quote.volume?.[idx] ?? 0,
      },
    ];
  });
}

/**
 * 获取财经新闻（模拟数据，实际可接入 RSS 或 NewsAPI）
 * @returns 新闻列表
 */
export async function fetchNews(): Promise<NewsItem[]> {
  // 模拟新闻数据，实际项目中可替换为真实 API
  return [
    {
      id: "1",
      title: "美联储维持利率不变，市场反应积极",
      summary: "美联储在最新利率决议中维持基准利率不变，符合市场预期。鲍威尔表示通胀正在稳步回落。",
      source: "财联社",
      url: "#",
      publishedAt: new Date().toISOString(),
      category: "宏观",
    },
    {
      id: "2",
      title: "英伟达财报超预期，盘后大涨 8%",
      summary: "英伟达发布最新季度财报，营收和利润均超市场预期，数据中心业务增长强劲。",
      source: "华尔街见闻",
      url: "#",
      publishedAt: new Date(Date.now() - 3600000).toISOString(),
      category: "个股",
    },
    {
      id: "3",
      title: "A股三大指数集体收涨，北向资金净流入超百亿",
      summary: "今日A股市场表现强势，科技板块领涨，市场情绪明显改善。",
      source: "东方财富",
      url: "#",
      publishedAt: new Date(Date.now() - 7200000).toISOString(),
      category: "市场",
    },
  ];
}

/**
 * 搜索股票代码
 * @param query 搜索关键词
 * @returns 匹配的股票列表
 */
export async function searchSymbols(query: string): Promise<Array<{ symbol: string; name: string }>> {
  if (!query || query.length < 2) return [];
  
  // 模拟搜索结果，实际可接入 Yahoo Finance search API
  const mockSymbols = [
    { symbol: "AAPL", name: "Apple Inc." },
    { symbol: "MSFT", name: "Microsoft Corporation" },
    { symbol: "GOOGL", name: "Alphabet Inc." },
    { symbol: "AMZN", name: "Amazon.com Inc." },
    { symbol: "TSLA", name: "Tesla Inc." },
    { symbol: "NVDA", name: "NVIDIA Corporation" },
    { symbol: "META", name: "Meta Platforms Inc." },
    { symbol: "BABA", name: "Alibaba Group" },
    { symbol: "TCEHY", name: "Tencent Holdings" },
    { symbol: "600519.SS", name: "贵州茅台" },
  ];

  return mockSymbols.filter(
    (s) =>
      s.symbol.toLowerCase().includes(query.toLowerCase()) ||
      s.name.toLowerCase().includes(query.toLowerCase())
  );
}
