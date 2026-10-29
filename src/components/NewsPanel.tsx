import { useEffect, useState } from "react";
import { fetchNews } from "../services/dataService";
import { useAppStore } from "../store/useAppStore";
import { ExternalLink } from "lucide-react";
import type { NewsItem } from "../types";

/**
 * 新闻面板组件
 * 展示完整的新闻列表，支持分类筛选和详情查看
 */
export default function NewsPanel() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [filter, setFilter] = useState<string>("全部");
  const storeNews = useAppStore((s) => s.news);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchNews();
        setNews(data);
      } catch (err) {
        // 如果 API 失败，使用缓存数据
        setNews(storeNews);
      }
    }
    load();
  }, [storeNews]);

  const categories = ["全部", ...Array.from(new Set(news.map((n) => n.category).filter(Boolean)))];

  const filteredNews = filter === "全部" ? news : news.filter((n) => n.category === filter);

  return (
    <div className="flex flex-col h-full">
      {/* 分类筛选 */}
      <div className="flex gap-2 mb-4">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat || "全部")}
            className={`px-3 py-1 text-xs rounded ${
              filter === cat ? "bg-terminal-accent text-white" : "text-terminal-muted hover:text-terminal-text"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 新闻列表 */}
      <div className="flex-1 overflow-auto space-y-3">
        {filteredNews.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

/**
 * 单条新闻卡片
 */
function NewsCard({ item }: { item: NewsItem }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="bg-terminal-panel border border-terminal-border rounded p-4 cursor-pointer hover:border-terminal-accent transition-colors"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-terminal-accent">{item.category}</span>
            <span className="text-xs text-terminal-muted">{item.source}</span>
            <span className="text-xs text-terminal-muted">
              {new Date(item.publishedAt).toLocaleString("zh-CN")}
            </span>
          </div>
          <h3 className="text-sm font-bold text-terminal-text mb-1">{item.title}</h3>
          {expanded && (
            <p className="text-sm text-terminal-muted mt-2 leading-relaxed">{item.summary}</p>
          )}
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-terminal-muted hover:text-terminal-accent"
        >
          <ExternalLink size={16} />
        </a>
      </div>
    </div>
  );
}
