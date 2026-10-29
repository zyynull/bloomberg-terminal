import { useState } from "react";
import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import NewsPanel from "./components/NewsPanel";
import CalculatorPanel from "./components/CalculatorPanel";
import type { ViewType } from "./types";

/**
 * 应用根组件
 * 管理全局视图状态，根据当前选中的导航项渲染不同面板
 */
function App() {
  const [currentView, setCurrentView] = useState<ViewType>("dashboard");

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      {currentView === "dashboard" && <Dashboard />}
      {currentView === "news" && <NewsPanel />}
      {currentView === "calculator" && <CalculatorPanel />}
    </Layout>
  );
}

export default App;
