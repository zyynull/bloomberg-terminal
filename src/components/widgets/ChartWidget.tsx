import { useEffect, useRef, useState } from "react";
import { createChart, type IChartApi, CandlestickSeries, LineSeries } from "lightweight-charts";
import { fetchChartData } from "../../services/dataService";
import type { ChartDataPoint } from "../../types";

interface ChartWidgetProps {
  symbol: string;
}

type ChartType = "candle" | "line";
type TimeRange = "1d" | "5d" | "1mo" | "3mo" | "6mo" | "1y";

/**
 * 图表组件
 * 使用 lightweight-charts v5 绘制 K 线图和折线图
 */
export default function ChartWidget({ symbol }: ChartWidgetProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [chartType, setChartType] = useState<ChartType>("candle");
  const [timeRange, setTimeRange] = useState<TimeRange>("1mo");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        const chartData = await fetchChartData(symbol, timeRange);
        if (mounted) setData(chartData);
      } catch (err) {
        console.error("图表数据加载失败:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
  }, [symbol, timeRange]);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    // 清理旧图表
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: "#111111" },
        textColor: "#666666",
      },
      grid: {
        vertLines: { color: "#1a1a1a" },
        horzLines: { color: "#1a1a1a" },
      },
      rightPriceScale: {
        borderColor: "#1a1a1a",
      },
      timeScale: {
        borderColor: "#1a1a1a",
        timeVisible: true,
      },
      crosshair: {
        mode: 1,
        vertLine: { color: "#ff6b35", width: 1, style: 2 },
        horzLine: { color: "#ff6b35", width: 1, style: 2 },
      },
    });

    chartRef.current = chart;

    if (chartType === "candle") {
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#00c853",
        downColor: "#ff1744",
        borderUpColor: "#00c853",
        borderDownColor: "#ff1744",
        wickUpColor: "#00c853",
        wickDownColor: "#ff1744",
      });

      const candleData = data.map((d) => ({
        time: d.time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      }));

      candleSeries.setData(candleData);
    } else {
      const lineSeries = chart.addSeries(LineSeries, {
        color: "#ff6b35",
        lineWidth: 2,
      });

      const lineData = data.map((d) => ({
        time: d.time,
        value: d.close,
      }));

      lineSeries.setData(lineData);
    }

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [data, chartType]);

  const timeRanges: Array<{ key: TimeRange; label: string }> = [
    { key: "1d", label: "1日" },
    { key: "5d", label: "5日" },
    { key: "1mo", label: "1月" },
    { key: "3mo", label: "3月" },
    { key: "6mo", label: "6月" },
    { key: "1y", label: "1年" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2">
        <div className="flex bg-terminal-bg rounded overflow-hidden">
          <button
            onClick={() => setChartType("candle")}
            className={`px-2 py-1 text-xs ${chartType === "candle" ? "bg-terminal-accent text-white" : "text-terminal-muted"}`}
          >
            K线
          </button>
          <button
            onClick={() => setChartType("line")}
            className={`px-2 py-1 text-xs ${chartType === "line" ? "bg-terminal-accent text-white" : "text-terminal-muted"}`}
          >
            折线
          </button>
        </div>
        <div className="flex gap-1">
          {timeRanges.map((range) => (
            <button
              key={range.key}
              onClick={() => setTimeRange(range.key)}
              className={`px-2 py-1 text-xs rounded ${
                timeRange === range.key ? "bg-terminal-accent text-white" : "text-terminal-muted hover:text-terminal-text"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* 图表容器 */}
      <div className="flex-1 relative">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center text-terminal-muted text-sm">
            加载图表数据...
          </div>
        ) : (
          <div ref={chartContainerRef} className="w-full h-full" />
        )}
      </div>
    </div>
  );
}
