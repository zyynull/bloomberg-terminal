/**
 * 全局类型定义
 */

/** 导航视图类型 */
export type ViewType = "dashboard" | "news" | "calculator";

/** 行情数据类型 */
export interface QuoteData {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  prevClose: number;
  timestamp: number;
}

/** 新闻条目类型 */
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  category?: string;
}

/** 图表数据点 */
export interface ChartDataPoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** 仪表盘组件类型 */
export type WidgetType = "quote" | "chart" | "news-mini" | "watchlist";

/** 仪表盘布局项 */
export interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  widgetType: WidgetType;
  config?: Record<string, unknown>;
}
