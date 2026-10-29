import { create } from "zustand";
import type { LayoutItem, QuoteData, NewsItem } from "../types";

/**
 * 应用全局状态管理
 * 使用 Zustand 实现轻量级状态管理
 */
interface AppState {
  // 网络状态
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;

  // 当前选中股票
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;

  // 行情数据缓存
  quotes: Record<string, QuoteData>;
  setQuote: (symbol: string, data: QuoteData) => void;

  // 新闻数据
  news: NewsItem[];
  setNews: (news: NewsItem[]) => void;

  // 仪表盘布局
  layout: LayoutItem[];
  setLayout: (layout: LayoutItem[]) => void;

  // 自选股列表
  watchlist: string[];
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
}

const defaultLayout: LayoutItem[] = [
  { i: "quote-1", x: 0, y: 0, w: 4, h: 4, widgetType: "quote", config: { symbol: "AAPL" } },
  { i: "chart-1", x: 4, y: 0, w: 8, h: 6, widgetType: "chart", config: { symbol: "AAPL" } },
  { i: "watchlist-1", x: 0, y: 4, w: 4, h: 6, widgetType: "watchlist" },
  { i: "news-1", x: 4, y: 6, w: 8, h: 4, widgetType: "news-mini" },
];

export const useAppStore = create<AppState>((set) => ({
  isOnline: navigator.onLine,
  setIsOnline: (online) => set({ isOnline: online }),

  selectedSymbol: "AAPL",
  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),

  quotes: {},
  setQuote: (symbol, data) =>
    set((state) => ({
      quotes: { ...state.quotes, [symbol]: data },
    })),

  news: [],
  setNews: (news) => set({ news }),

  layout: defaultLayout,
  setLayout: (layout) => set({ layout }),

  watchlist: ["AAPL", "MSFT", "GOOGL", "TSLA"],
  addToWatchlist: (symbol) =>
    set((state) => ({
      watchlist: state.watchlist.includes(symbol)
        ? state.watchlist
        : [...state.watchlist, symbol],
    })),
  removeFromWatchlist: (symbol) =>
    set((state) => ({
      watchlist: state.watchlist.filter((s) => s !== symbol),
    })),
}));
