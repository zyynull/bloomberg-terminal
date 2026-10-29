import { useState } from "react";
import { calculateBS, calculateBond, calculateVaR } from "../utils/financial";

/**
 * 计算器面板组件
 * 包含期权定价、债券收益率、投资组合风险等金融计算工具
 */

type CalculatorType = "option" | "bond" | "var";

export default function CalculatorPanel() {
  const [activeCalc, setActiveCalc] = useState<CalculatorType>("option");

  return (
    <div className="flex flex-col h-full">
      {/* 计算器选择器 */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveCalc("option")}
          className={`px-4 py-2 text-sm rounded ${
            activeCalc === "option" ? "bg-terminal-accent text-white" : "bg-terminal-panel text-terminal-muted hover:text-terminal-text"
          }`}
        >
          期权定价
        </button>
        <button
          onClick={() => setActiveCalc("bond")}
          className={`px-4 py-2 text-sm rounded ${
            activeCalc === "bond" ? "bg-terminal-accent text-white" : "bg-terminal-panel text-terminal-muted hover:text-terminal-text"
          }`}
        >
          债券收益率
        </button>
        <button
          onClick={() => setActiveCalc("var")}
          className={`px-4 py-2 text-sm rounded ${
            activeCalc === "var" ? "bg-terminal-accent text-white" : "bg-terminal-panel text-terminal-muted hover:text-terminal-text"
          }`}
        >
          VaR 风险估算
        </button>
      </div>

      {/* 计算器内容 */}
      <div className="flex-1">
        {activeCalc === "option" && <OptionCalculator />}
        {activeCalc === "bond" && <BondCalculator />}
        {activeCalc === "var" && <VaRCalculator />}
      </div>
    </div>
  );
}

/**
 * Black-Scholes 期权定价计算器
 */
function OptionCalculator() {
  const [inputs, setInputs] = useState({
    S: 100,    // 标的资产价格
    K: 100,    // 行权价
    T: 1,      // 到期时间（年）
    r: 0.05,   // 无风险利率
    sigma: 0.2, // 波动率
  });
  const [result, setResult] = useState<ReturnType<typeof calculateBS> | null>(null);

  const handleCalculate = () => {
    setResult(calculateBS(inputs.S, inputs.K, inputs.T, inputs.r, inputs.sigma));
  };

  return (
    <div className="bg-terminal-panel border border-terminal-border rounded p-6 max-w-2xl">
      <h3 className="text-lg font-bold mb-4">Black-Scholes 期权定价</h3>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs text-terminal-muted mb-1">标的资产价格 (S)</label>
          <input
            type="number"
            value={inputs.S}
            onChange={(e) => setInputs({ ...inputs, S: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">行权价 (K)</label>
          <input
            type="number"
            value={inputs.K}
            onChange={(e) => setInputs({ ...inputs, K: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">到期时间 (T) 年</label>
          <input
            type="number"
            step="0.1"
            value={inputs.T}
            onChange={(e) => setInputs({ ...inputs, T: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">无风险利率 (r)</label>
          <input
            type="number"
            step="0.01"
            value={inputs.r}
            onChange={(e) => setInputs({ ...inputs, r: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-xs text-terminal-muted mb-1">波动率 (σ)</label>
          <input
            type="number"
            step="0.01"
            value={inputs.sigma}
            onChange={(e) => setInputs({ ...inputs, sigma: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
      </div>

      <button
        onClick={handleCalculate}
        className="w-full h-10 bg-terminal-accent text-white rounded font-bold hover:opacity-90 transition-opacity mb-6"
      >
        计算
      </button>

      {result && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Call 价格</div>
            <div className="text-xl font-bold text-terminal-up">${result.call.toFixed(2)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Put 价格</div>
            <div className="text-xl font-bold text-terminal-down">${result.put.toFixed(2)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Delta (Call)</div>
            <div className="text-lg font-bold">{result.delta.toFixed(4)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Gamma</div>
            <div className="text-lg font-bold">{result.gamma.toFixed(4)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Theta (Call)</div>
            <div className="text-lg font-bold">{result.theta.toFixed(4)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">Vega</div>
            <div className="text-lg font-bold">{result.vega.toFixed(4)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 债券收益率计算器
 */
function BondCalculator() {
  const [inputs, setInputs] = useState({
    faceValue: 1000,    // 面值
    couponRate: 0.05,   // 票面利率
    marketPrice: 950,   // 市场价格
    yearsToMaturity: 5, // 到期年限
    frequency: 2,       // 付息频率（每年）
  });
  const [result, setResult] = useState<ReturnType<typeof calculateBond> | null>(null);

  const handleCalculate = () => {
    setResult(calculateBond(inputs.faceValue, inputs.couponRate, inputs.marketPrice, inputs.yearsToMaturity, inputs.frequency));
  };

  return (
    <div className="bg-terminal-panel border border-terminal-border rounded p-6 max-w-2xl">
      <h3 className="text-lg font-bold mb-4">债券收益率计算</h3>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs text-terminal-muted mb-1">面值</label>
          <input
            type="number"
            value={inputs.faceValue}
            onChange={(e) => setInputs({ ...inputs, faceValue: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">票面利率</label>
          <input
            type="number"
            step="0.001"
            value={inputs.couponRate}
            onChange={(e) => setInputs({ ...inputs, couponRate: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">市场价格</label>
          <input
            type="number"
            value={inputs.marketPrice}
            onChange={(e) => setInputs({ ...inputs, marketPrice: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">到期年限</label>
          <input
            type="number"
            value={inputs.yearsToMaturity}
            onChange={(e) => setInputs({ ...inputs, yearsToMaturity: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
      </div>

      <button
        onClick={handleCalculate}
        className="w-full h-10 bg-terminal-accent text-white rounded font-bold hover:opacity-90 transition-opacity mb-6"
      >
        计算
      </button>

      {result && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">到期收益率 (YTM)</div>
            <div className="text-xl font-bold text-terminal-accent">{(result.ytm * 100).toFixed(2)}%</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">久期</div>
            <div className="text-xl font-bold">{result.duration.toFixed(4)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">修正久期</div>
            <div className="text-lg font-bold">{result.modifiedDuration.toFixed(4)}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">凸性</div>
            <div className="text-lg font-bold">{result.convexity.toFixed(4)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * VaR 风险估算器
 */
function VaRCalculator() {
  const [inputs, setInputs] = useState({
    portfolioValue: 1000000, // 组合价值
    meanReturn: 0.10,       // 平均日收益率
    stdDev: 0.02,           // 日收益率标准差
    confidenceLevel: 0.95,  // 置信水平
    holdingDays: 1,         // 持有天数
  });
  const [result, setResult] = useState<ReturnType<typeof calculateVaR> | null>(null);

  const handleCalculate = () => {
    setResult(calculateVaR(inputs.portfolioValue, inputs.meanReturn, inputs.stdDev, inputs.confidenceLevel, inputs.holdingDays));
  };

  return (
    <div className="bg-terminal-panel border border-terminal-border rounded p-6 max-w-2xl">
      <h3 className="text-lg font-bold mb-4">VaR 风险估算</h3>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs text-terminal-muted mb-1">组合价值</label>
          <input
            type="number"
            value={inputs.portfolioValue}
            onChange={(e) => setInputs({ ...inputs, portfolioValue: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">日均收益率</label>
          <input
            type="number"
            step="0.001"
            value={inputs.meanReturn}
            onChange={(e) => setInputs({ ...inputs, meanReturn: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">日收益率标准差</label>
          <input
            type="number"
            step="0.001"
            value={inputs.stdDev}
            onChange={(e) => setInputs({ ...inputs, stdDev: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
        <div>
          <label className="block text-xs text-terminal-muted mb-1">置信水平</label>
          <select
            value={inputs.confidenceLevel}
            onChange={(e) => setInputs({ ...inputs, confidenceLevel: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          >
            <option value={0.9}>90%</option>
            <option value={0.95}>95%</option>
            <option value={0.99}>99%</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className="block text-xs text-terminal-muted mb-1">持有天数</label>
          <input
            type="number"
            value={inputs.holdingDays}
            onChange={(e) => setInputs({ ...inputs, holdingDays: +e.target.value })}
            className="w-full h-9 bg-terminal-bg border border-terminal-border rounded px-3 text-sm focus:outline-none focus:border-terminal-accent"
          />
        </div>
      </div>

      <button
        onClick={handleCalculate}
        className="w-full h-10 bg-terminal-accent text-white rounded font-bold hover:opacity-90 transition-opacity mb-6"
      >
        计算
      </button>

      {result && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">日 VaR (绝对)</div>
            <div className="text-xl font-bold text-terminal-down">-${result.varDailyAbs.toLocaleString()}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">日 VaR (相对)</div>
            <div className="text-xl font-bold text-terminal-down">-${result.varDailyRel.toLocaleString()}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">{inputs.holdingDays}日 VaR</div>
            <div className="text-xl font-bold text-terminal-down">-${result.varPeriod.toLocaleString()}</div>
          </div>
          <div className="bg-terminal-bg rounded p-3">
            <div className="text-xs text-terminal-muted">最大损失</div>
            <div className="text-xl font-bold">{((1 - inputs.confidenceLevel) * 100).toFixed(1)}%概率下</div>
          </div>
        </div>
      )}
    </div>
  );
}
