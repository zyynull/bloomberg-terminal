//! 行情数据层
//!
//! 在 Rust 侧访问 Yahoo Finance。放在 Rust 而不是前端的原因：
//! 1. WebView 里直接 fetch 会被 CORS 拦截（Yahoo 不返回 Access-Control-Allow-Origin）；
//! 2. 可以统一设置 User-Agent、超时、限流，并在后续接入本地缓存 / 数据库 / 密钥。
//!
//! 前端通过 `invoke("fetch_quote", { symbol })`、`invoke("fetch_chart", ...)` 调用。

use std::collections::HashSet;
use std::sync::OnceLock;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Serialize;
use serde_json::Value;

/// Yahoo Finance chart 接口（quote 也复用该接口的 meta 字段）
const CHART_API: &str = "https://query1.finance.yahoo.com/v8/finance/chart";

/// 单次请求总超时
const REQUEST_TIMEOUT: Duration = Duration::from_secs(15);
/// 建连超时，避免网络不通时长时间挂起
const CONNECT_TIMEOUT: Duration = Duration::from_secs(8);

/// Yahoo 对无 UA 的请求经常直接返回 401/429，这里伪装成常见浏览器
const USER_AGENT: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) \
     AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const ALLOWED_RANGES: [&str; 7] = ["1d", "5d", "1mo", "3mo", "6mo", "1y", "5y"];
const ALLOWED_INTERVALS: [&str; 9] = ["1m", "2m", "5m", "15m", "30m", "60m", "1d", "1wk", "1mo"];

/// 实时行情（字段名与前端 `QuoteData` 一一对应）
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuoteData {
    pub symbol: String,
    pub name: String,
    pub price: f64,
    pub change: f64,
    pub change_percent: f64,
    pub volume: f64,
    pub high: f64,
    pub low: f64,
    pub open: f64,
    pub prev_close: f64,
    /// 毫秒级时间戳（与前端 `Date.now()` 对齐）
    pub timestamp: i64,
}

/// 单个 K 线点；`time` 为秒级时间戳，由前端格式化为图表所需的日期
#[derive(Debug, Clone, Serialize)]
pub struct ChartPoint {
    pub time: i64,
    pub open: f64,
    pub high: f64,
    pub low: f64,
    pub close: f64,
    pub volume: f64,
}

fn http_client() -> Result<&'static reqwest::Client, String> {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();

    if let Some(client) = CLIENT.get() {
        return Ok(client);
    }

    let client = reqwest::Client::builder()
        .timeout(REQUEST_TIMEOUT)
        .connect_timeout(CONNECT_TIMEOUT)
        .user_agent(USER_AGENT)
        .build()
        .map_err(|e| format!("初始化 HTTP 客户端失败: {e}"))?;

    Ok(CLIENT.get_or_init(|| client))
}

/// 校验并规范化股票代码，避免把任意字符串拼进 URL
fn normalize_symbol(raw: &str) -> Result<String, String> {
    let symbol = raw.trim().to_ascii_uppercase();

    if symbol.is_empty() {
        return Err("股票代码不能为空".to_string());
    }
    if symbol.len() > 20 {
        return Err(format!("股票代码过长: {symbol}"));
    }

    let allowed = symbol
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '^' | '='));
    if !allowed {
        return Err(format!("非法的股票代码: {raw}"));
    }

    Ok(symbol)
}

/// 请求 Yahoo chart 接口并返回解析后的 JSON
async fn request_chart(symbol: &str, range: &str, interval: &str) -> Result<Value, String> {
    if !ALLOWED_RANGES.contains(&range) {
        return Err(format!("不支持的时间范围: {range}"));
    }
    if !ALLOWED_INTERVALS.contains(&interval) {
        return Err(format!("不支持的时间间隔: {interval}"));
    }

    let url = format!("{CHART_API}/{symbol}?interval={interval}&range={range}");

    let response = http_client()?
        .get(&url)
        .header("accept", "application/json")
        .send()
        .await
        .map_err(|e| format!("请求 Yahoo Finance 失败: {e}"))?;

    let status = response.status();
    let body = response
        .text()
        .await
        .map_err(|e| format!("读取响应失败: {e}"))?;

    if !status.is_success() {
        return Err(match status.as_u16() {
            401 | 403 => format!(
                "Yahoo 拒绝访问（HTTP {}），接口可能要求 cookie/crumb 或代理",
                status.as_u16()
            ),
            404 => format!("找不到股票代码 {symbol}"),
            429 => "请求过于频繁（HTTP 429），请稍后重试".to_string(),
            code => format!("Yahoo 返回异常状态码 {code}"),
        });
    }

    let json: Value = serde_json::from_str(&body).map_err(|e| format!("解析 JSON 失败: {e}"))?;

    // Yahoo 在业务错误时返回 200 + chart.error
    if let Some(error) = json.pointer("/chart/error").filter(|v| !v.is_null()) {
        let description = error
            .get("description")
            .and_then(Value::as_str)
            .unwrap_or("未知错误");
        return Err(format!("Yahoo 接口错误: {description}"));
    }

    Ok(json)
}

fn chart_result(json: &Value) -> Result<&Value, String> {
    json.pointer("/chart/result/0")
        .filter(|v| !v.is_null())
        .ok_or_else(|| "Yahoo 未返回行情数据".to_string())
}

/// 读取对象里的数值字段（缺失 / null 时返回 None）
fn num_at(value: &Value, key: &str) -> Option<f64> {
    value.get(key).and_then(Value::as_f64)
}

/// 读取 `indicators.quote[0].<key>` 中最后一个非 null 值
fn last_quote_value(result: &Value, key: &str) -> Option<f64> {
    result
        .pointer(&format!("/indicators/quote/0/{key}"))
        .and_then(Value::as_array)
        .and_then(|values| values.iter().rev().find_map(Value::as_f64))
}

fn now_millis() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or_default()
}

/// 获取实时行情
#[tauri::command]
pub async fn fetch_quote(symbol: String) -> Result<QuoteData, String> {
    let symbol = normalize_symbol(&symbol)?;
    let json = request_chart(&symbol, "1d", "1d").await?;
    let result = chart_result(&json)?;
    let meta = result
        .get("meta")
        .ok_or_else(|| "Yahoo 响应缺少 meta 字段".to_string())?;

    let price = num_at(meta, "regularMarketPrice")
        .or_else(|| last_quote_value(result, "close"))
        .unwrap_or(0.0);

    let prev_close = num_at(meta, "chartPreviousClose")
        .or_else(|| num_at(meta, "previousClose"))
        .unwrap_or(0.0);

    // 盘前 / 收盘后 meta 可能缺字段，用价格差回退
    let change = num_at(meta, "regularMarketChange").unwrap_or_else(|| {
        if prev_close > 0.0 {
            price - prev_close
        } else {
            0.0
        }
    });

    let change_percent = num_at(meta, "regularMarketChangePercent").unwrap_or_else(|| {
        if prev_close > 0.0 {
            change / prev_close * 100.0
        } else {
            0.0
        }
    });

    let name = meta
        .get("shortName")
        .and_then(Value::as_str)
        .or_else(|| meta.get("longName").and_then(Value::as_str))
        .unwrap_or(&symbol)
        .to_string();

    let volume = num_at(meta, "regularMarketVolume")
        .or_else(|| last_quote_value(result, "volume"))
        .unwrap_or(0.0);
    let high = num_at(meta, "regularMarketDayHigh")
        .or_else(|| last_quote_value(result, "high"))
        .unwrap_or(0.0);
    let low = num_at(meta, "regularMarketDayLow")
        .or_else(|| last_quote_value(result, "low"))
        .unwrap_or(0.0);
    let open = num_at(meta, "regularMarketOpen")
        .or_else(|| last_quote_value(result, "open"))
        .unwrap_or(0.0);

    Ok(QuoteData {
        symbol: meta
            .get("symbol")
            .and_then(Value::as_str)
            .unwrap_or(&symbol)
            .to_string(),
        name,
        price,
        change,
        change_percent,
        volume,
        high,
        low,
        open,
        prev_close,
        timestamp: now_millis(),
    })
}

/// 获取历史 K 线数据
#[tauri::command]
pub async fn fetch_chart(
    symbol: String,
    range: String,
    interval: String,
) -> Result<Vec<ChartPoint>, String> {
    let symbol = normalize_symbol(&symbol)?;
    let json = request_chart(&symbol, &range, &interval).await?;
    let result = chart_result(&json)?;

    let timestamps = result
        .get("timestamp")
        .and_then(Value::as_array)
        .ok_or_else(|| "Yahoo 响应缺少 timestamp".to_string())?;

    let quote = result
        .pointer("/indicators/quote/0")
        .ok_or_else(|| "Yahoo 响应缺少 quote 数据".to_string())?;

    let series = |key: &str| quote.get(key).and_then(Value::as_array);
    let (opens, highs, lows, closes, volumes) = (
        series("open"),
        series("high"),
        series("low"),
        series("close"),
        series("volume"),
    );

    let value_at = |values: Option<&Vec<Value>>, index: usize| -> Option<f64> {
        values
            .and_then(|v| v.get(index))
            .and_then(Value::as_f64)
    };

    let mut points = Vec::with_capacity(timestamps.len());
    let mut seen = HashSet::with_capacity(timestamps.len());

    for (index, timestamp) in timestamps.iter().enumerate() {
        // 停牌 / 数据缺失的 K 线直接跳过，避免给图表塞 null 或重复时间
        let (Some(time), Some(open), Some(high), Some(low), Some(close)) = (
            timestamp.as_i64(),
            value_at(opens, index),
            value_at(highs, index),
            value_at(lows, index),
            value_at(closes, index),
        ) else {
            continue;
        };

        if !seen.insert(time) {
            continue;
        }

        points.push(ChartPoint {
            time,
            open,
            high,
            low,
            close,
            volume: value_at(volumes, index).unwrap_or(0.0),
        });
    }

    Ok(points)
}
