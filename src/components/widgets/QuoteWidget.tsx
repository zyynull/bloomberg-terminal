import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { fetchQuote } from "../../services/dataService";
import { useAppStore } from "../../store/useAppStore";
import type { QuoteData } from "../../types";

interface QuoteWidgetProps {
  symbol: string;
}

/**
 * 行情卡片组件
 * 展示单只股票的实时价格、涨跌幅等关键指标
 */
export default function QuoteWidget({ symbol }: QuoteWidgetProps) {
  // 初始值直接取 store 缓存，避免「先空后闪」
  const [quote, setQuote] = useState<QuoteData | null>(
    () => useAppStore.getState().quotes[symbol] ?? null
  );
  const [loading, setLoading] = useState(() => quote === null);
  const [error, setError] = useState<string | null>(null);
  const storeSetQuote = useAppStore((s) => s.setQuote);

  useEffect(() => {
    let disposed = false;
    let inFlight = false;

    async function load() {
      // 上一轮还没返回时跳过，避免请求堆积
      if (inFlight) return;
      inFlight = true;

      try {
        const data = await fetchQuote(symbol);
        if (disposed) return;
        setQuote(data);
        storeSetQuote(symbol, data);
        setError(null);
      } catch (err) {
        if (disposed) return;
        // 请求失败时回退到 store 中该 symbol 的缓存。
        // 注意：这里用 getState() 读取，不能把它放进 effect 依赖，
        // 否则 setQuote 写入 store 会再次触发 effect，形成无限刷新循环。
        const cached = useAppStore.getState().quotes[symbol];
        if (cached) setQuote(cached);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        inFlight = false;
        if (!disposed) setLoading(false);
      }
    }

    load();
    const interval = setInterval(load, 30000); // 每30秒刷新

    return () => {
      disposed = true;
      clearInterval(interval);
    };
  }, [symbol, storeSetQuote]);

  if (loading && !quote) {
    return <div className="text-terminal-muted text-sm">加载中...</div>;
  }

  if (!quote) {
    return (
      <div className="text-xs text-terminal-muted leading-relaxed">
        {error ? `加载失败：${error}` : "暂无数据"}
      </div>
    );
  }

  const isUp = quote.change >= 0;

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-lg font-bold">{quote.symbol}</span>
          <span className="text-xs text-terminal-muted">{quote.name}</span>
        </div>
        <div className="text-3xl font-bold mb-1">{quote.price.toFixed(2)}</div>
        <div className={`flex items-center gap-1 text-sm ${isUp ? "text-terminal-up" : "text-terminal-down"}`}>
          {isUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          <span>
            {isUp ? "+" : ""}
            {quote.change.toFixed(2)} ({isUp ? "+" : ""}
            {quote.changePercent.toFixed(2)}%)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-terminal-muted">
        <div>开盘: {quote.open.toFixed(2)}</div>
        <div>昨收: {quote.prevClose.toFixed(2)}</div>
        <div>最高: {quote.high.toFixed(2)}</div>
        <div>最低: {quote.low.toFixed(2)}</div>
        <div className="col-span-2">成交量: {(quote.volume / 10000).toFixed(2)}万</div>
      </div>
    </div>
  );
}
