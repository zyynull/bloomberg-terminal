import { LayoutDashboard, Newspaper, Calculator, Wifi, WifiOff } from "lucide-react";
import { useAppStore } from "../store/useAppStore";
import type { ViewType } from "../types";

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

const navItems: Array<{ key: ViewType; label: string; icon: React.ReactNode }> = [
  { key: "dashboard", label: "仪表盘", icon: <LayoutDashboard size={18} /> },
  { key: "news", label: "资讯", icon: <Newspaper size={18} /> },
  { key: "calculator", label: "计算器", icon: <Calculator size={18} /> },
];

/**
 * 全局布局组件
 * 包含顶部命令栏、左侧导航栏、主内容区和底部状态栏
 */
export default function Layout({ children, currentView, onViewChange }: LayoutProps) {
  const isOnline = useAppStore((s) => s.isOnline);

  return (
    <div className="flex h-screen w-screen bg-terminal-bg text-terminal-text overflow-hidden">
      {/* 左侧导航栏 */}
      <aside className="w-14 flex-shrink-0 bg-terminal-panel border-r border-terminal-border flex flex-col items-center py-4 gap-2">
        <div className="w-8 h-8 bg-terminal-accent rounded flex items-center justify-center mb-4">
          <span className="text-white font-bold text-xs">BT</span>
        </div>
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => onViewChange(item.key)}
            className={`w-10 h-10 rounded flex items-center justify-center transition-colors ${
              currentView === item.key
                ? "bg-terminal-accent text-white"
                : "text-terminal-muted hover:text-terminal-text hover:bg-terminal-border"
            }`}
            title={item.label}
          >
            {item.icon}
          </button>
        ))}
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部命令栏 */}
        <header className="h-12 bg-terminal-panel border-b border-terminal-border flex items-center px-4 gap-4">
          <SearchBar />
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-xs text-terminal-muted">
            {isOnline ? (
              <>
                <Wifi size={14} className="text-terminal-up" />
                <span>在线</span>
              </>
            ) : (
              <>
                <WifiOff size={14} className="text-terminal-down" />
                <span>离线</span>
              </>
            )}
          </div>
        </header>

        {/* 内容区域 */}
        <main className="flex-1 overflow-auto p-4">{children}</main>

        {/* 底部状态栏 */}
        <footer className="h-6 bg-terminal-panel border-t border-terminal-border flex items-center px-4 text-xs text-terminal-muted">
          <span>Bloomberg Terminal 平替 v0.1.0</span>
          <div className="flex-1" />
          <span>{new Date().toLocaleString("zh-CN")}</span>
        </footer>
      </div>
    </div>
  );
}

/**
 * 顶部搜索栏组件
 */
function SearchBar() {
  return (
    <div className="relative">
      <input
        type="text"
        placeholder="搜索股票代码..."
        className="w-64 h-8 bg-terminal-bg border border-terminal-border rounded px-3 text-sm text-terminal-text placeholder-terminal-muted focus:outline-none focus:border-terminal-accent"
      />
    </div>
  );
}
