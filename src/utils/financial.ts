/**
 * 金融计算工具函数
 * 提供期权定价、债券收益率、风险估算等核心计算逻辑
 */

/**
 * 标准正态分布累积分布函数
 * @param x 输入值
 * @returns 累积概率
 */
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);

  const t = 1 / (1 + p * absX);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);

  return 0.5 * (1 + sign * y);
}

/**
 * 标准正态分布概率密度函数
 * @param x 输入值
 * @returns 概率密度
 */
function normalPDF(x: number): number {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
}

/**
 * Black-Scholes 期权定价模型
 * @param S 标的资产价格
 * @param K 行权价
 * @param T 到期时间（年）
 * @param r 无风险利率
 * @param sigma 波动率
 * @returns 期权价格与希腊值
 */
export function calculateBS(S: number, K: number, T: number, r: number, sigma: number) {
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  const Nd1 = normalCDF(d1);
  const Nd2 = normalCDF(d2);
  const NNegD1 = normalCDF(-d1);
  const NNegD2 = normalCDF(-d2);

  const call = S * Nd1 - K * Math.exp(-r * T) * Nd2;
  const put = K * Math.exp(-r * T) * NNegD2 - S * NNegD1;

  // 希腊值
  const delta = Nd1;
  const gamma = normalPDF(d1) / (S * sigma * Math.sqrt(T));
  const theta = -(S * normalPDF(d1) * sigma) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * Nd2;
  const vega = S * normalPDF(d1) * Math.sqrt(T);
  const rho = K * T * Math.exp(-r * T) * Nd2;

  return {
    call,
    put,
    delta,
    gamma,
    theta,
    vega,
    rho,
  };
}

/**
 * 计算债券到期收益率 (YTM)
 * 使用牛顿迭代法求解
 * @param faceValue 面值
 * @param couponRate 票面利率
 * @param marketPrice 市场价格
 * @param yearsToMaturity 到期年限
 * @param frequency 每年付息次数
 * @returns YTM、久期、修正久期、凸性
 */
export function calculateBond(
  faceValue: number,
  couponRate: number,
  marketPrice: number,
  yearsToMaturity: number,
  frequency: number = 2
) {
  const coupon = (faceValue * couponRate) / frequency;
  const periods = yearsToMaturity * frequency;

  // 牛顿迭代法求 YTM
  let ytm = couponRate; // 初始猜测
  const tolerance = 1e-10;
  const maxIterations = 100;

  for (let i = 0; i < maxIterations; i++) {
    let price = 0;
    let derivative = 0;

    for (let t = 1; t <= periods; t++) {
      const discount = Math.pow(1 + ytm / frequency, t);
      price += coupon / discount;
      derivative -= (t * coupon) / (discount * (1 + ytm / frequency));
    }

    price += faceValue / Math.pow(1 + ytm / frequency, periods);
    derivative -=
      (periods * faceValue) /
      (Math.pow(1 + ytm / frequency, periods) * (1 + ytm / frequency));

    const diff = price - marketPrice;
    if (Math.abs(diff) < tolerance) break;

    ytm = ytm - diff / derivative;
  }

  // 计算麦考利久期
  let duration = 0;
  let weightedTime = 0;

  for (let t = 1; t <= periods; t++) {
    const pv = coupon / Math.pow(1 + ytm / frequency, t);
    weightedTime += (t / frequency) * pv;
  }
  weightedTime += (yearsToMaturity * faceValue) / Math.pow(1 + ytm / frequency, periods);
  duration = weightedTime / marketPrice;

  // 修正久期
  const modifiedDuration = duration / (1 + ytm / frequency);

  // 凸性
  let convexity = 0;
  for (let t = 1; t <= periods; t++) {
    const pv = coupon / Math.pow(1 + ytm / frequency, t);
    convexity += (t / frequency) * (t / frequency + 1) * pv;
  }
  convexity +=
    yearsToMaturity *
    (yearsToMaturity + 1 / frequency) *
    (faceValue / Math.pow(1 + ytm / frequency, periods));
  convexity = convexity / (marketPrice * Math.pow(1 + ytm / frequency, 2));

  return {
    ytm,
    duration,
    modifiedDuration,
    convexity,
  };
}

/**
 * VaR (风险价值) 计算
 * 使用参数法（方差-协方差法）
 * @param portfolioValue 组合价值
 * @param meanReturn 平均日收益率
 * @param stdDev 日收益率标准差
 * @param confidenceLevel 置信水平
 * @param holdingDays 持有天数
 * @returns VaR 数值
 */
export function calculateVaR(
  portfolioValue: number,
  meanReturn: number,
  stdDev: number,
  confidenceLevel: number,
  holdingDays: number
) {
  // 标准正态分布分位数（近似）
  const zScores: Record<number, number> = {
    0.9: 1.282,
    0.95: 1.645,
    0.99: 2.326,
  };

  const z = zScores[confidenceLevel] || 1.645;

  // 日 VaR（绝对）
  const varDailyAbs = portfolioValue * z * stdDev;

  // 日 VaR（相对均值）
  const varDailyRel = portfolioValue * (z * stdDev - meanReturn);

  // 持有期 VaR
  const varPeriod = varDailyAbs * Math.sqrt(holdingDays);

  return {
    varDailyAbs: Math.max(0, varDailyAbs),
    varDailyRel: Math.max(0, varDailyRel),
    varPeriod: Math.max(0, varPeriod),
  };
}
