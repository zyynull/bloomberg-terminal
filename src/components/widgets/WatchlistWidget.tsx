import { useAppStore } from "../../store/useAppStore";
import { X, Plus } from "lucide-react";
import { useState } from "react";

/**
 * 自选股列表组件
 * 展示用户关注的股票列表，支持添加和删除
 */
export default function WatchlistWidget() {
  const watchlist = useAppStore((s) => s.watchlist);
  const quotes = useAppStore((s) => s.quotes);
  const addToWatchlist = useAppStore((s) => s.addToWatchlist);
  const removeFromWatchlist = useAppStore((s) => s.removeFromWatchlist);
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol);
  const [newSymbol, setNewSymbol] = useState("");

  const handleAdd = () => {
    if (newSymbol.trim()) {
      addToWatchlist(newSymbol.trim().toUpperCase());
      setNewSymbol("");
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 添加自选股 */}
      <div className="flex gap-1 mb-3">
        <input
          type="text"
          value={newSymbol}
          onChange={(e) => setNewSymbol(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="添加股票代码"
          className="flex-1 h-7 bg-terminal-bg border border-terminal-border rounded px-2 text-xs text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-terminal-accent"
        />
        <button
          onClick={handleAdd}
          className="h-7 w-7 bg-terminal-accent rounded flex items-center justify-center text-white"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* 股票列表 */}
      <div className="flex-1 overflow-auto">
        {watchlist.map((symbol) => {
          const quote = quotes[symbol];
          const isUp = quote ? quote.change >= 0 : true;

          return (
            <div
              key={symbol}
              onClick={() => setSelectedSymbol(symbol)}
              className="flex items-center justify-between py-2 px-1 border-b border-terminal-border cursor-pointer hover:bg-terminal-border transition-colors"
            >
              <div className="flex flex-col">
                <span className="text-sm font-bold">{symbol}</span>
                <span className="text-xs text-terminal-muted">
                  {quote ? quote.name : "--"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm">{quote ? quote.price.toFixed(2) : "--"}</div>
                  <div className={`text-xs ${isUp ? "text-terminal-up" : "text-terminal-down"}`}>
                    {quote
                      ? `${isUp ? "+" : ""}${quote.changePercent.toFixed(2)}%`
                      : "--"}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromWatchlist(symbol);
                  }}
                  className="text-terminal-muted hover:text-terminal-down"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
