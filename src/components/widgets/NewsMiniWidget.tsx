import { useEffect, useState } from "react";
import { fetchNews } from "../../services/dataService";
import { useAppStore } from "../../store/useAppStore";
import type { NewsItem } from "../../types";

/**
 * 迷你新闻组件
 * 在仪表盘展示最新新闻标题列表
 */
export default function NewsMiniWidget() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const storeSetNews = useAppStore((s) => s.setNews);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const data = await fetchNews();
        if (mounted) {
          setNews(data);
          storeSetNews(data);
        }
      } catch (err) {
        console.error("新闻加载失败:", err);
      }
    }

    load();
  }, [storeSetNews]);

  return (
    <div className="flex flex-col h-full overflow-auto">
      {news.map((item) => (
        <div
          key={item.id}
          className="py-2 border-b border-terminal-border cursor-pointer hover:bg-terminal-border transition-colors"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-terminal-accent">{item.category}</span>
            <span className="text-xs text-terminal-muted">{item.source}</span>
          </div>
          <div className="text-sm text-terminal-text line-clamp-1">{item.title}</div>
        </div>
      ))}
    </div>
  );
}
