import { useEffect } from "react";
import { Responsive, WidthProvider } from "react-grid-layout";
import { useAppStore } from "../store/useAppStore";
import QuoteWidget from "./widgets/QuoteWidget";
import ChartWidget from "./widgets/ChartWidget";
import WatchlistWidget from "./widgets/WatchlistWidget";
import NewsMiniWidget from "./widgets/NewsMiniWidget";
import type { LayoutItem } from "../types";
import "react-grid-layout/css/styles.css";
import "react-grid-layout/css/styles.css";

const ResponsiveGridLayout = WidthProvider(Responsive);

/**
 * 仪表盘组件
 * 使用 react-grid-layout 实现可拖拽、可调整大小的模块化布局
 */
export default function Dashboard() {
  const layout = useAppStore((s) => s.layout);
  const setLayout = useAppStore((s) => s.setLayout);
  const setIsOnline = useAppStore((s) => s.setIsOnline);

  // 监听网络状态
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setIsOnline]);

  const handleLayoutChange = (currentLayout: Array<{ i: string; x: number; y: number; w: number; h: number }>) => {
    const newLayout = currentLayout.map((item) => {
      const existing = layout.find((l) => l.i === item.i);
      return {
        ...item,
        widgetType: existing?.widgetType || "quote",
        config: existing?.config,
      };
    });
    setLayout(newLayout as LayoutItem[]);
  };

  const renderWidget = (item: LayoutItem) => {
    switch (item.widgetType) {
      case "quote":
        return <QuoteWidget symbol={(item.config?.symbol as string) || "AAPL"} />;
      case "chart":
        return <ChartWidget symbol={(item.config?.symbol as string) || "AAPL"} />;
      case "watchlist":
        return <WatchlistWidget />;
      case "news-mini":
        return <NewsMiniWidget />;
      default:
        return null;
    }
  };

  return (
    <ResponsiveGridLayout
      className="layout"
      layouts={{ lg: layout }}
      breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
      cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
      rowHeight={60}
      onLayoutChange={handleLayoutChange}
      draggableHandle=".widget-header"
    >
      {layout.map((item) => (
        <div
          key={item.i}
          className="bg-terminal-panel border border-terminal-border rounded overflow-hidden flex flex-col"
        >
          <div className="widget-header h-8 bg-terminal-border flex items-center px-3 cursor-move select-none">
            <span className="text-xs text-terminal-muted uppercase">{item.widgetType}</span>
          </div>
          <div className="flex-1 overflow-auto p-2">{renderWidget(item)}</div>
        </div>
      ))}
    </ResponsiveGridLayout>
  );
}
