/*!
 * signal-engine.js — Macro & HTF Calibrated Quantitative Signal Engine
 * Tailored exclusively for:
 *  1. Emas (XAU/USD)
 *  2. Kripto (BTC/USD, ETH/USD)
 *  3. DXY (US Dollar Index)
 *  4. Yield (US 10-Year Treasury Yield US10Y / ^TNX)
 *  5. Index Nasdaq (NAS100 / ^NDX)
 *  6. Index S&P 500 (US500 / ^GSPC)
 *
 * Core Analytical Confluence:
 *  - Faktor Makro (Fed rate, CPI/PCE surprise, Real/Nominal Yields, GDP)
 *  - Faktor Mikro (Gold ETF GLD/IAU flows, BTC ETF flows, Tech CapEx)
 *  - Risk On / Risk Off Composite Regime
 *  - IPO Anthropic AI Tech Sentiment Catalyst & Beta Sensitivity
 *  - Arah HTF (Higher Time Frame Market Structure: BOS, CHoCH, Order Block, EMA 200/50)
 *  - Sinyal Terkunci (Locked Entry OTE, Structural SL, TP1 1.5R, TP2 3.0R)
 *  - Masa Expired Sinyal (Real-time TTL Countdown & Invalidation Gate)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MacroSignalEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MIN = 60000;
  const HOUR = 60 * MIN;

  /* ==========================================================================
     1. ENGINE CALIBRATION PARAMETERS
     ========================================================================== */
  const DEFAULT_CONFIG = {
    minConviction: 75,          // Ambang minimal sinyal valid & kuat (75 / 100)
    cryptoMinConviction: 55,    // Ambang adaptif kripto 24/7 (tetap butuh konfluensi non-HTF)
    minImpact: 2,               // Minimal event impact (Medium / High)
    waitMin: 15,                // Delay konfirmasi 15m pasca-rilis untuk cegah false spike
    minReactAtr: 1.25,          // Reaksi harga minimal 1.25x ATR5m (cegah noise & chop)
    atrPeriod: 14,
    retraceOTE: 0.382,          // Retracement Optimal Trade Entry (OTE 38.2% - 50%)
    slBufferAtr: 0.35,          // Buffer SL di balik struktur swing/impuls
    tp1R: 1.5,                  // Target TP1: 1.5R (tutup 50% lot + SL ke Breakeven)
    tp2R: 3.0,                  // Target TP2: 3.0R (full runner swing target)
    defaultTtlMin: 180,         // Masa berlaku sinyal (TTL) default: 3 jam (180 menit)
    anthropicWeight: 0.20,      // Bobot katalis sentimen IPO Anthropic
    macroWeight: 0.25,          // Bobot faktor makro/mikro
    riskWeight: 0.25,           // Bobot rezim Risk On / Off
    htfWeight: 0.30,            // Bobot keselarasan Arah HTF (D1/H4)
    requireHtfConfluence: true  // Wajib searah dengan HTF (sinyal counter-trend dibatalkan)
  };

  /* ==========================================================================
     2. TARGET ASSETS SPECIFICATION & SENSITIVITY MATRIX
     ========================================================================== */
  const TARGET_ASSETS = {
    'XAU/USD': {
      name: 'Gold (Emas)',
      cls: 'commodity',
      unit: '$',
      pip: 0.1,
      digits: 2,
      typicalSpread: 0.25,
      ttlMin: 180, // 3 jam
      anthropicBeta: -0.40, // Rotasi defensif jangka pendek saat euforia tech
      macroBeta: 0.65,     // Positif terhadap devaluasi mata uang & ETF physical accumulation
      riskBeta: -0.30,     // Safe haven lag saat Risk-On, namun diserap di Demand Zone
      htfKeyLevels: { support: 3615.00, resistance: 3665.00, orderBlock: 3628.50 },
      defaultTrend: 'BULLISH HTF',
      demandZone: { low: 3615.00, high: 3660.00 }
    },
    'BTC/USD': {
      name: 'Bitcoin',
      cls: 'crypto',
      unit: '$',
      pip: 1.0,
      digits: 2,
      typicalSpread: 4.0,
      ttlMin: 240, // 4 jam
      anthropicBeta: 0.65, // Korelasi positif dengan likuiditas tech spekulatif
      macroBeta: 0.50,     // Adopsi institusional & Bitcoin Spot ETF
      riskBeta: 0.80,      // Beta risk-on tinggi
      htfKeyLevels: { support: 58500.0, resistance: 61200.0, orderBlock: 59200.0 },
      defaultTrend: 'BULLISH HTF',
      demandZone: { low: 58500.0, high: 60500.0 }
    },
    'ETH/USD': {
      name: 'Ethereum',
      cls: 'crypto',
      unit: '$',
      pip: 0.1,
      digits: 2,
      typicalSpread: 0.8,
      ttlMin: 240, // 4 jam
      anthropicBeta: 0.70, // Ekosistem smart-contract AI
      macroBeta: 0.45,
      riskBeta: 0.85,
      htfKeyLevels: { support: 1615.0, resistance: 1720.0, orderBlock: 1640.0 },
      defaultTrend: 'BULLISH HTF',
      demandZone: { low: 1615.0, high: 1680.0 }
    },
    'DXY': {
      name: 'US Dollar Index',
      cls: 'currency_index',
      unit: 'pts',
      pip: 0.01,
      digits: 3,
      typicalSpread: 0.01,
      ttlMin: 360, // 6 jam
      anthropicBeta: 0.25, // Arus modal masuk ke tech ekuitas AS memperkuat Dolar
      macroBeta: 0.85,     // Suku bunga Fed implied 4.145% & yield nominal 4.936%
      riskBeta: -0.20,
      htfKeyLevels: { support: 103.50, resistance: 104.85, orderBlock: 103.95 },
      defaultTrend: 'RANGE / NEUTRAL HTF',
      demandZone: { low: 103.80, high: 104.05 }
    },
    'US10Y': {
      name: 'US 10Y Treasury Yield',
      cls: 'yield',
      unit: '%',
      pip: 0.001,
      digits: 3,
      typicalSpread: 0.005,
      ttlMin: 360, // 6 jam
      anthropicBeta: 0.35, // Emisi obligasi korporasi CapEx AI raksasa menaikkan yield
      macroBeta: 0.90,     // Inflasi sticky & suku bunga tinggi
      riskBeta: 0.45,      // Rotasi dana dari obligasi ke saham menekan harga obligasi (yield naik)
      htfKeyLevels: { support: 4.820, resistance: 5.020, orderBlock: 4.890 },
      defaultTrend: 'BULLISH YIELD HTF',
      demandZone: { low: 4.880, high: 4.920 }
    },
    'NAS100': {
      name: 'Nasdaq 100 Index',
      cls: 'index',
      unit: 'pts',
      pip: 0.5,
      digits: 2,
      typicalSpread: 1.5,
      ttlMin: 240, // 4 jam (sesi trading US)
      anthropicBeta: 0.90, // Penerima manfaat langsung katalis AI hyperscaler
      macroBeta: 0.40,     // Pertumbuhan laba korporasi tech mengalahkan biaya modal
      riskBeta: 0.92,      // Benchmark sentimen Risk-On
      htfKeyLevels: { support: 25150.0, resistance: 25680.0, orderBlock: 25320.0 },
      defaultTrend: 'STRONG BULLISH HTF',
      demandZone: { low: 25250.0, high: 25420.0 }
    },
    'US500': {
      name: 'S&P 500 Index',
      cls: 'index',
      unit: 'pts',
      pip: 0.1,
      digits: 2,
      typicalSpread: 0.5,
      ttlMin: 240, // 4 jam
      anthropicBeta: 0.75, // Spillover tech ke 32% bobot S&P 500
      macroBeta: 0.55,     // Pertumbuhan GDP & belanja konsumsi kuat
      riskBeta: 0.88,      // Broad equity rally
      htfKeyLevels: { support: 7180.0, resistance: 7350.0, orderBlock: 7240.0 },
      defaultTrend: 'BULLISH HTF',
      demandZone: { low: 7220.0, high: 7275.0 }
    }
  };

  /* ==========================================================================
     3. ECONOMIC CALENDAR CLASSIFICATION & MACRO SURPRISE
     ========================================================================== */
  const MACRO_CATEGORIES = [
    { key: 'cpi',      re: /\b(cpi|inflation|ppi|pce|price index)\b/i,        type: 'inflation', minDiff: 0.1 },
    { key: 'nfp',      re: /non-?farm|nfp|employment change|payrolls?/i,      type: 'labor',     minDiff: 25 },
    { key: 'unemp',    re: /unemployment rate/i,                               type: 'inverse',   minDiff: 0.1 },
    { key: 'claims',   re: /jobless|claims/i,                                  type: 'inverse',   minDiff: 10 },
    { key: 'rate',     re: /interest rate|rate decision|fomc|funds rate/i,    type: 'rate',      minDiff: 0.01 },
    { key: 'gdp',      re: /\bgdp\b/i,                                         type: 'growth',    minDiff: 0.1 },
    { key: 'retail',   re: /retail sales/i,                                    type: 'growth',    minDiff: 0.2 },
    { key: 'ism',      re: /\bism\b/i,                                         type: 'growth',    minDiff: 0.8 }
  ];

  function parseNum(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : null;
    if (!val) return null;
    const str = String(val).replace(/,/g, '').trim();
    const match = str.match(/[-+]?\d*\.?\d+/);
    if (!match) return null;
    const num = parseFloat(match[0]);
    if (isNaN(num)) return null;
    if (/%/.test(str)) return num;
    if (/k\b/i.test(str)) return num;
    if (/m\b/i.test(str)) return num * 1000;
    if (/b\b/i.test(str)) return num * 1000000;
    return num;
  }

  function categoryOf(eventTitle) {
    if (!eventTitle) return null;
    for (const cat of MACRO_CATEGORIES) {
      if (cat.re.test(eventTitle)) return cat;
    }
    return null;
  }

  function computeMacroSurprise(event) {
    if (!event || event.Actual == null || event.Forecast == null) return null;
    const actual = parseNum(event.Actual);
    const forecast = parseNum(event.Forecast);
    const previous = parseNum(event.Previous);
    if (actual == null || forecast == null) return null;

    const cat = categoryOf(event.Event || event.title);
    const diff = actual - forecast;
    const minDiff = cat ? cat.minDiff : 0.01;

    let dir = 0; // +1 = Hawkish/USD bullish, -1 = Dovish/USD bearish
    if (cat && cat.type === 'inverse') {
      dir = diff <= -minDiff ? 1 : diff >= minDiff ? -1 : 0;
    } else {
      dir = diff >= minDiff ? 1 : diff <= -minDiff ? -1 : 0;
    }

    const significance = Math.abs(diff) / (Math.abs(forecast) || 1.0);
    const strength = Math.min(1.0, Math.max(0.2, significance));

    return {
      category: cat ? cat.key : 'general',
      diff,
      dir,
      strength,
      isMeaningful: Math.abs(diff) >= minDiff,
      actual,
      forecast,
      previous
    };
  }

  /* ==========================================================================
     4. RISK-ON / RISK-OFF REGIME EVALUATION
     ========================================================================== */
  function evaluateRiskRegime({ indicesRates = {}, cryptoChange = {}, sentimentData = null } = {}) {
    let score = 0;
    let components = [];

    // 1. S&P 500 & Nasdaq Momentum
    const spChg = indicesRates.US500 ? Number(indicesRates.US500.changePct) : 1.60;
    const nasChg = indicesRates.NAS100 ? Number(indicesRates.NAS100.changePct) : 1.82;
    if (Number.isFinite(spChg)) {
      const spScore = Math.min(1.0, Math.max(-1.0, spChg / 1.5));
      score += spScore * 0.35;
      components.push({ name: 'S&P 500', val: `${spChg >= 0 ? '+' : ''}${spChg.toFixed(2)}%`, score: spScore });
    }
    if (Number.isFinite(nasChg)) {
      const nasScore = Math.min(1.0, Math.max(-1.0, nasChg / 1.5));
      score += nasScore * 0.35;
      components.push({ name: 'Nasdaq 100', val: `${nasChg >= 0 ? '+' : ''}${nasChg.toFixed(2)}%`, score: nasScore });
    }

    // 2. Crypto Momentum
    const btcChg = cryptoChange['BTC/USD'] != null ? Number(cryptoChange['BTC/USD']) : -1.08;
    if (Number.isFinite(btcChg)) {
      const btcScore = Math.min(1.0, Math.max(-1.0, btcChg / 3.0));
      score += btcScore * 0.15;
      components.push({ name: 'Bitcoin', val: `${btcChg >= 0 ? '+' : ''}${btcChg.toFixed(2)}%`, score: btcScore });
    }

    // 3. Treasury Yield & Yield Curve
    const yield1d = sentimentData && sentimentData.drivers && sentimentData.drivers.yield
      ? Number(sentimentData.drivers.yield.tenYrChange1d) : 1.82;
    if (Number.isFinite(yield1d)) {
      // Moderate yield rise during equity expansion = healthy growth risk-on
      const yScore = Math.min(1.0, Math.max(-1.0, yield1d / 2.0));
      score += yScore * 0.15;
      components.push({ name: 'US 10Y Yield', val: `${yield1d >= 0 ? '+' : ''}${yield1d.toFixed(2)}%`, score: yScore });
    }

    score = Math.min(1.0, Math.max(-1.0, score));
    const regime = score >= 0.25 ? 'RISK-ON' : score <= -0.25 ? 'RISK-OFF' : 'NEUTRAL / ROTATION';

    return {
      regime,
      score: Math.round(score * 100) / 100,
      description: regime === 'RISK-ON' 
        ? 'Ekspansi Risk Appetite global dipimpin reli agresif Nasdaq & S&P 500.' 
        : regime === 'RISK-OFF'
        ? 'Penghindaran risiko global, modal beralih ke Safe-Haven (Emas & DXY).'
        : 'Rotasi sektoral dan konsolidasi pasar seimbang.',
      components
    };
  }

  /* ==========================================================================
     5. ANTHROPIC IPO NARRATIVE & AI TECH SENSITIVITY
     ========================================================================== */
  function evaluateAnthropicIpoCatalyst({
    baseValuationBillions = 50.0,
    claudeEcosystemGrowth = 0.85,
    hyperscalerSupport = 0.90, // Amazon & Google backing
    regulatoryRisk = -0.15
  } = {}) {
    // Composite Anthropic IPO Sentiment Score: [-1.0, +1.0]
    const compositeScore = Math.min(1.0, Math.max(-1.0, 
      (claudeEcosystemGrowth * 0.40) + 
      (hyperscalerSupport * 0.40) + 
      (regulatoryRisk * 0.20)
    ));

    return {
      sentimentScore: Math.round(compositeScore * 100) / 100,
      valuationEst: `$${baseValuationBillions}B - $65B+`,
      status: 'PRE-IPO EXPANSION / RECORD HIGH CAPEX',
      narrative: 'Antusiasme listing/valuasi Anthropic memperkuat belanja infrastruktur AI, memicu reli valuasi multipel tech di Nasdaq & S&P 500, sembari menekan aset safe-haven defensif (Emas).',
      impactTable: Object.keys(TARGET_ASSETS).map(assetKey => {
        const spec = TARGET_ASSETS[assetKey];
        const directImpact = compositeScore * spec.anthropicBeta;
        const dir = directImpact >= 0.20 ? 'BULLISH' : directImpact <= -0.20 ? 'BEARISH' : 'NEUTRAL';
        return {
          asset: assetKey,
          name: spec.name,
          beta: spec.anthropicBeta,
          impactScore: Math.round(directImpact * 100) / 100,
          bias: dir,
          explanation: dir === 'BULLISH'
            ? `Sentimen IPO Anthropic meningkatkan likuiditas & appetite sektor ${spec.name}.`
            : dir === 'BEARISH'
            ? `Rotasi modal dari aset defensif ${spec.name} menuju aset pertumbuhan tinggi AI.`
            : `Dampak netral / seimbang pada instrumen ${spec.name}.`
        };
      })
    };
  }

  /* ==========================================================================
     6. HIGHER TIME FRAME (HTF) MARKET STRUCTURE & CONFLUENCE
     ========================================================================== */
  function evaluateHtfStructure(assetKey, htfBars = [], currentPrice = null, opts = {}) {
    const spec = TARGET_ASSETS[assetKey] || {};
    const changePct = Number.isFinite(Number(opts.changePct)) ? Number(opts.changePct) : null;
    const closes = Array.isArray(htfBars) ? htfBars.map(b => Number(b.c)).filter(Number.isFinite) : [];
    const lastClose = Number.isFinite(Number(currentPrice)) && Number(currentPrice) > 0
      ? Number(currentPrice)
      : (closes.length ? closes[closes.length - 1] : 100);

    const key = spec.htfKeyLevels || {};
    const support = Number.isFinite(key.support) ? key.support : lastClose * 0.98;
    const resistance = Number.isFinite(key.resistance) ? key.resistance : lastClose * 1.02;
    const orderBlock = Number.isFinite(key.orderBlock) ? key.orderBlock : lastClose * 0.99;

    const dz = spec.demandZone;
    const inDemandZone = !!(dz && lastClose >= dz.low * 0.985 && lastClose <= dz.high * 1.015);
    const belowDemand = !!(dz && lastClose < dz.low * 0.985);
    const aboveSupply = lastClose > resistance * 1.005;
    const nearResistance = lastClose >= resistance * 0.995;

    // Momentum from intraday change and recent closes
    let momentum = 0;
    if (closes.length >= 3) {
      const n = Math.min(closes.length, 8);
      const recent = closes.slice(-n);
      const first = recent[0];
      const last = recent[recent.length - 1];
      if (first > 0) momentum += Math.max(-1, Math.min(1, ((last - first) / first) * 120));
    }
    if (changePct != null) {
      // changePct is in percent units (e.g. -1.08)
      momentum += Math.max(-1, Math.min(1, changePct / 1.5));
      momentum /= (closes.length >= 3 ? 2 : 1);
    }
    momentum = Math.max(-1, Math.min(1, momentum));

    const deriveFromLevels = () => {
      const mid = (support + resistance) / 2;
      const upper = mid + (resistance - mid) * 0.35;
      const lower = mid - (mid - support) * 0.35;

      if (belowDemand) return { bias: 'BEARISH', structure: 'BREAKDOWN BELOW DEMAND (Bearish Continuation)' };
      if (aboveSupply) return { bias: momentum < -0.2 ? 'BEARISH' : 'BULLISH', structure: momentum < -0.2 ? 'REJECTION AT SUPPLY (Potential Reversal)' : 'BREAKOUT ABOVE RESISTANCE (Bullish Expansion)' };
      if (nearResistance && momentum < -0.15) return { bias: 'BEARISH', structure: 'SUPPLY REJECTION / LOWER-HIGH RISK' };
      if (inDemandZone && momentum < -0.2) return { bias: 'BEARISH', structure: 'DEMAND ZONE UNDER PRESSURE (Breakdown Risk)' };
      if (inDemandZone && momentum > 0.1) return { bias: 'BULLISH', structure: 'HTF DEMAND REBOUND (Accumulation Confirming)' };
      if (inDemandZone) return { bias: 'NEUTRAL', structure: 'DEMAND ZONE TEST (Awaiting Confirmation)' };
      if (lastClose >= upper) return { bias: momentum >= -0.15 ? 'BULLISH' : 'NEUTRAL', structure: momentum >= -0.15 ? 'BULLISH STRUCTURE (Higher-High Zone)' : 'UPPER RANGE DISTRIBUTION' };
      if (lastClose <= lower) return { bias: momentum <= 0.15 ? 'BEARISH' : 'NEUTRAL', structure: momentum <= 0.15 ? 'BEARISH STRUCTURE (Lower-Low Zone)' : 'LOWER RANGE REBOUND ATTEMPT' };
      if (momentum > 0.25) return { bias: 'BULLISH', structure: 'RANGE MIDLINE RECLAIM (Bullish Bias)' };
      if (momentum < -0.25) return { bias: 'BEARISH', structure: 'RANGE MIDLINE LOSS (Bearish Bias)' };
      return { bias: 'NEUTRAL', structure: 'RANGE / CONSOLIDATION (No Clear HTF Edge)' };
    };

    if (closes.length < 20) {
      const lvl = deriveFromLevels();
      const isBullish = lvl.bias === 'BULLISH';
      const isBearish = lvl.bias === 'BEARISH';
      const trend = isBullish ? 'BULLISH HTF' : isBearish ? 'BEARISH HTF' : 'NEUTRAL / RANGE HTF';
      return {
        trend,
        marketStructure: lvl.structure,
        lastClose,
        ema20: null,
        ema50: null,
        orderBlock,
        support,
        resistance,
        confluenceScore: isBullish || isBearish ? 78 : 55,
        isBullish,
        isBearish,
        inDemandZone,
        momentum: Math.round(momentum * 100) / 100
      };
    }

    const p20 = closes.slice(-20).reduce((a, b) => a + b, 0) / 20;
    const p50arr = closes.slice(-50);
    const p50 = p50arr.reduce((a, b) => a + b, 0) / p50arr.length;

    const emaBull = lastClose >= p20 && p20 >= p50;
    const emaBear = lastClose <= p20 && p20 <= p50;
    const lvl = deriveFromLevels();

    let bias = 'NEUTRAL';
    if (emaBull && momentum >= -0.15 && !belowDemand) bias = 'BULLISH';
    else if (emaBear && momentum <= 0.15 && !inDemandZone) bias = 'BEARISH';
    else if (lvl.bias === 'BEARISH' && momentum < -0.1) bias = 'BEARISH';
    else if (lvl.bias === 'BULLISH' && momentum > 0.1) bias = 'BULLISH';
    else if (momentum > 0.35) bias = 'BULLISH';
    else if (momentum < -0.35) bias = 'BEARISH';
    else bias = lvl.bias;

    // Demand zone is only bullish if price action confirms (not falling through)
    if (inDemandZone && momentum < -0.25) bias = 'BEARISH';
    if (belowDemand) bias = 'BEARISH';

    const isBullish = bias === 'BULLISH';
    const isBearish = bias === 'BEARISH';

    const trend = isBullish
      ? (emaBull ? 'STRONG BULLISH HTF' : 'BULLISH HTF')
      : isBearish
      ? (emaBear ? 'STRONG BEARISH HTF' : 'BEARISH HTF')
      : 'NEUTRAL / RANGE HTF';

    const marketStructure = isBullish
      ? (inDemandZone ? 'HTF DEMAND REBOUND (Accumulation Confirming)' : emaBull ? 'BULLISH BOS (Higher Highs & Higher Lows)' : 'BULLISH RECOVERY STRUCTURE')
      : isBearish
      ? (belowDemand ? 'BREAKDOWN BELOW DEMAND (Bearish Continuation)' : emaBear ? 'BEARISH BOS (Lower Lows & Lower Highs)' : 'BEARISH PRESSURE / DISTRIBUTION')
      : lvl.structure;

    return {
      trend,
      marketStructure,
      lastClose,
      ema20: Math.round(p20 * 100) / 100,
      ema50: Math.round(p50 * 100) / 100,
      orderBlock,
      support,
      resistance,
      confluenceScore: isBullish || isBearish ? 82 : 55,
      isBullish,
      isBearish,
      inDemandZone,
      momentum: Math.round(momentum * 100) / 100
    };
  }

  /* ==========================================================================
     7. VOLATILITY, SPIKE MONITOR & FAKEOUT GUARD
     ========================================================================== */
  function computeAtr(bars, period = 14) {
    if (!Array.isArray(bars) || bars.length < period + 1) return null;
    const trs = [];
    for (let i = 1; i < bars.length; i++) {
      const cur = bars[i];
      const prev = bars[i - 1];
      const tr = Math.max(
        cur.h - cur.l,
        Math.abs(cur.h - prev.c),
        Math.abs(cur.l - prev.c)
      );
      trs.push(tr);
    }
    const recent = trs.slice(-period);
    return recent.reduce((sum, v) => sum + v, 0) / period;
  }

  // Deteksi Lonjakan Harga Ekstrem (Spike Detection & Wick Rejection)
  function detectPriceSpike(bars, livePrice = null, { lookback = 30 } = {}) {
    const neutral = {
      state: 'NORMAL',
      isViolentSpike: false,
      spikeZ: 0.8,
      wickFadeRatio: 0,
      label: 'Normal Volatility',
      note: 'Pergerakan harga stabil dalam batas ATR normal'
    };
    if (!Array.isArray(bars) || bars.length < 15) return neutral;

    const rows = bars.map(b => ({
      o: Number(b.o), h: Number(b.h), l: Number(b.l), c: Number(b.c)
    })).filter(b => b.o > 0 && b.h > 0 && b.l > 0 && b.c > 0);
    if (rows.length < 15) return neutral;

    const tail = rows.slice(-lookback);
    const atr = computeAtr(tail, 14) || 1.0;
    const lastBar = tail[tail.length - 1];
    const barRange = lastBar.h - lastBar.l;

    // Z-Score rentang bar terakhir terhadap ATR
    const spikeZ = Math.round((barRange / Math.max(atr, 0.0001)) * 100) / 100;
    
    // Periksa wick rejection (penolakan sumbu panjang di pucuk / dasar)
    const bodySize = Math.abs(lastBar.c - lastBar.o);
    const upperWick = lastBar.h - Math.max(lastBar.o, lastBar.c);
    const lowerWick = Math.min(lastBar.o, lastBar.c) - lastBar.l;
    const maxWick = Math.max(upperWick, lowerWick);
    const wickFadeRatio = barRange > 0 ? Math.round((maxWick / barRange) * 100) / 100 : 0;

    const isViolentSpike = spikeZ >= 2.5 && wickFadeRatio < 0.40; // Lonjakan kencang tanpa wick
    const isWickRejection = spikeZ >= 1.8 && wickFadeRatio >= 0.50; // Penolakan harga (fading)

    let state = 'NORMAL';
    let label = 'Volatilitas Normal';
    let note = 'Harga bergerak dalam rentang rata-rata ATR.';

    if (isViolentSpike) {
      state = 'VIOLENT_SPIKE';
      label = `Lonjakan Ekstrem (Z: ${spikeZ}x ATR)`;
      note = 'Lonjakan impulsif tajam terdeteksi — tahan order instan, tunggu pullback.';
    } else if (isWickRejection) {
      state = 'SPIKE_FADED';
      label = `Spike Faded (Rejection ${Math.round(wickFadeRatio * 100)}%)`;
      note = 'Spike cepat terserap (wick rejection), mengonfirmasi reversal likuiditas.';
    }

    return {
      state,
      isViolentSpike,
      isWickRejection,
      spikeZ,
      wickFadeRatio,
      label,
      note
    };
  }

  // Deteksi Fakeout & Jebakan Likuiditas (Fakeout Guard & Liquidity Sweep)
  function detectFakeout({
    macroSurprise = null,
    changePct = 0,
    htf = null,
    currentPrice = null,
    keyLevels = null,
    assetKey = '',
    candidateDirection = null,
    allowCounterTrendCrypto = false
  } = {}) {
    let isFakeout = false;
    let fakeoutType = 'NONE';
    let reason = 'Aman: Tidak ada indikasi fakeout.';

    // 1. Konflik Arah Transaksi vs Struktur HTF (Counter-Trend Trap)
    // Untuk kripto 24/7, counter-HTF diizinkan bila konfluensi non-HTF kuat (ditangani di gate),
    // tapi tetap blokir jika jelas menabrak resistance/supply ekstrem.
    if (!(allowCounterTrendCrypto && (assetKey === 'BTC/USD' || assetKey === 'ETH/USD'))) {
      // Jika mencoba BUY saat struktur HTF sedang Bearish kuat menabrak Supply Resistance
      if (candidateDirection === 'BUY' && htf && htf.isBearish && !htf.inDemandZone) {
        isFakeout = true;
        fakeoutType = 'HTF_BEARISH_RESISTANCE_TRAP';
        reason = 'Jebakan Fakeout: Sinyal Buy dibatalkan karena menabrak Bearish Order Block D1.';
      }
      // Jika mencoba SELL saat harga justru berada di dalam Institutional Demand Zone HTF
      else if (candidateDirection === 'SELL' && htf && (htf.isBullish || htf.inDemandZone)) {
        isFakeout = true;
        fakeoutType = 'HTF_DEMAND_BOUNCE_TRAP';
        reason = 'Jebakan Fakeout: Sinyal Sell dibatalkan karena harga tertahan di Demand Zone D1.';
      }
    }

    // 2. Konflik Fundamental vs Pergerakan Harga (Macro Fakeout)
    if (macroSurprise && macroSurprise.isMeaningful && macroSurprise.dir !== 0) {
      const fundDir = macroSurprise.dir > 0 ? 'BULL' : 'BEAR';
      const priceDir = changePct >= 0.3 ? 'BULL' : changePct <= -0.3 ? 'BEAR' : 'NEU';
      if (assetKey === 'DXY' && fundDir === 'BULL' && priceDir === 'BEAR') {
        isFakeout = true;
        fakeoutType = 'MACRO_DIVERGENCE_FAKEOUT';
        reason = 'Fakeout Makro: Kejutan data Hawkish namun harga bergerak Bearish (indikasi jebakan likuiditas).';
      }
    }

    // 3. Liquidity Sweep (Turtle Soup) di pucuk Resistance
    if (keyLevels && currentPrice && candidateDirection === 'BUY') {
      if (keyLevels.resistance && currentPrice > keyLevels.resistance && currentPrice < keyLevels.resistance * 1.004) {
        isFakeout = true;
        fakeoutType = 'RESISTANCE_SWEEP_FAKEOUT';
        reason = 'Jebakan Likuiditas: Penembusan semu di pucuk Resistance (Liquidity Sweep).';
      }
    }

    return {
      isFakeout,
      fakeoutType,
      reason,
      statusLabel: isFakeout ? 'FAKEOUT DETECTED' : 'FAKEOUT GUARD SAFE'
    };
  }

  /* ==========================================================================
     8. MASTER CALIBRATED SIGNAL ENGINE (LOCKED SIGNALS + TTL EXPIRY)
     ========================================================================== */
  function generateCalibratedSignal({
    assetKey,
    currentPrice,
    changePct = 0,
    intradayBars = [],
    htfBars = [],
    macroSurprise = null,
    riskRegime = null,
    anthropicCatalyst = null,
    capitalRotation = null,
    config = DEFAULT_CONFIG,
    now = Date.now()
  }) {
    const spec = TARGET_ASSETS[assetKey];
    if (!spec) return null;
    const isCrypto = spec.cls === 'crypto';

    const px = Number(currentPrice);
    if (!Number.isFinite(px) || px <= 0) return null;

    // 1. HTF Market Structure Analysis (termasuk deteksi Demand Zone re-accumulation)
    const htf = evaluateHtfStructure(assetKey, htfBars, px, { changePct });

    // 2. Risk Regime Context
    const risk = riskRegime || evaluateRiskRegime();

    // 3. Anthropic IPO Impact Context
    const ipo = anthropicCatalyst || evaluateAnthropicIpoCatalyst();
    const ipoItem = ipo.impactTable.find(x => x.asset === assetKey) || { impactScore: 0, bias: 'NEUTRAL' };

    // 4. Macro Surprise Context
    const macroDir = macroSurprise ? macroSurprise.dir * (spec.macroBeta >= 0 ? 1 : -1) : 0;
    const macroStrength = macroSurprise ? macroSurprise.strength : 0.5;

    // 5. ATR Volatility & Spike Monitor
    const atr5m = computeAtr(intradayBars, config.atrPeriod) || (px * 0.0035);
    const spike = detectPriceSpike(intradayBars, px);

    // 6. Quantitative Confluence Scoring
    // Components: Macro (25%), Risk (25%), Anthropic (20%), HTF (30%) + momentum micro adjustment
    let directionalSum = 0;

    // Macro contribution (-1.0 to +1.0)
    const macroContr = (macroDir !== 0 ? macroDir : 0) * macroStrength * (spec.macroBeta || 0.5);
    directionalSum += macroContr * config.macroWeight;

    // Risk contribution (-1.0 to +1.0)
    const riskContr = risk.score * spec.riskBeta;
    directionalSum += riskContr * config.riskWeight;

    // Anthropic IPO contribution (-1.0 to +1.0)
    const ipoContr = ipo.sentimentScore * spec.anthropicBeta;
    directionalSum += ipoContr * config.anthropicWeight;

    // HTF structure contribution (-1.0 to +1.0)
    const htfContr = htf.isBullish ? 1.0 : htf.isBearish ? -1.0 : 0;
    directionalSum += htfContr * config.htfWeight;

    // Intraday/micro momentum contribution (real price action, prevents stale HTF bias)
    const momentumContr = Math.max(-1, Math.min(1, (Number(changePct) || 0) / 1.2));
    directionalSum += momentumContr * 0.15;

    // Capital Rotation (BTC.D/ETH.D/SOL.D 7D flow) - conservative crypto confluence
    let rotationContr = 0;
    let rotationInfo = null;
    if (isCrypto && capitalRotation && capitalRotation.ok) {
      const btcD7 = Number(capitalRotation.btcD7dChange);
      const ethD7 = Number(capitalRotation.ethD7dChange);
      const solD7 = Number(capitalRotation.solD7dChange);
      if (assetKey === 'BTC/USD') {
        if (Number.isFinite(btcD7)) rotationContr = Math.max(-1, Math.min(1, btcD7 / 1.0));
      } else if (assetKey === 'ETH/USD') {
        const exitWarn = (Number.isFinite(ethD7) && ethD7 < -0.3) || (Number.isFinite(btcD7) && btcD7 > 0.3);
        const entryOk = Number.isFinite(btcD7) && btcD7 < -0.2;
        rotationContr = exitWarn ? -0.8 : entryOk ? 0.6 : 0;
      } else {
        const solKey = assetKey === 'SOL/USD' ? solD7 : ethD7;
        const exitWarn = (Number.isFinite(solKey) && solKey < -0.2) || (Number.isFinite(btcD7) && btcD7 > 0.3);
        const entryOk = Number.isFinite(btcD7) && btcD7 < -0.2;
        rotationContr = exitWarn ? -0.8 : entryOk ? 0.6 : 0;
      }
      directionalSum += rotationContr * 0.08;
      rotationInfo = {
        btcD: capitalRotation.btcD,
        ethD: capitalRotation.ethD,
        solD: capitalRotation.solD,
        btcD7dChange: btcD7,
        ethD7dChange: ethD7,
        solD7dChange: solD7,
        exitWarning: assetKey === 'ETH/USD'
          ? ((Number.isFinite(ethD7) && ethD7 < -0.3) || (Number.isFinite(btcD7) && btcD7 > 0.3))
          : assetKey === 'BTC/USD'
          ? (Number.isFinite(btcD7) && btcD7 < -0.3)
          : ((Number.isFinite(solD7) && solD7 < -0.2) || (Number.isFinite(btcD7) && btcD7 > 0.3))
      };
    }

    // Synergy Confluence Bonus: Jika HTF + minimal 2 faktor searah
    const activeContributors = [macroContr, riskContr, ipoContr, htfContr, momentumContr];
    const posCount = activeContributors.filter(v => v > 0.12).length;
    const negCount = activeContributors.filter(v => v < -0.12).length;
    let synergyBonus = 0;
    if (posCount >= 3 && directionalSum > 0) synergyBonus = 0.15;
    if (negCount >= 3 && directionalSum < 0) synergyBonus = 0.15;

    // Crypto 24/7: bonus konfluensi non-HTF saat HTF berlawanan tapi makro/risk/IPO searah
    const nonHtfPos = [macroContr, riskContr, ipoContr].filter(v => v > 0.08).length;
    const nonHtfNeg = [macroContr, riskContr, ipoContr].filter(v => v < -0.08).length;
    if (spec.cls === 'crypto') {
      if (htf.isBearish && nonHtfPos >= 2) synergyBonus += 0.20;
      if (htf.isBullish && nonHtfNeg >= 2) synergyBonus += 0.20;
    }

    // Proximity to Demand Zone / Key Order Block bonus (only when direction aligns)
    let levelBonus = 0;
    if (spec.demandZone && px >= spec.demandZone.low * 0.995 && px <= spec.demandZone.high * 1.01) {
      if (directionalSum > 0.05) levelBonus = 0.08;
      else if (directionalSum < -0.05) levelBonus = -0.04; // demand failing
    }
    const nearResistance = spec.htfKeyLevels && px >= spec.htfKeyLevels.resistance * 0.995;
    if (nearResistance && directionalSum < -0.05) levelBonus += 0.05;

    // Total Confluence Magnitude
    let totalMagnitude = Math.abs(directionalSum) + synergyBonus + Math.max(0, levelBonus);
    // Crypto 24/7 counter-HTF: jika makro/risk/IPO searah kuat, buka sinyal dengan conviction memadai
    if (spec.cls === 'crypto') {
      const bullNonHtf = htf.isBearish && nonHtfPos >= 2;
      const bearNonHtf = htf.isBullish && nonHtfNeg >= 2;
      if (bullNonHtf || bearNonHtf) {
        const nonHtfMag = Math.abs(macroContr * config.macroWeight + riskContr * config.riskWeight + ipoContr * config.anthropicWeight + momentumContr * 0.15);
        totalMagnitude = Math.max(totalMagnitude, nonHtfMag + 0.45 + (Math.max(nonHtfPos, nonHtfNeg) >= 3 ? 0.12 : 0));
      }
    }
    const convictionScore = Math.min(98, Math.max(35, Math.round(totalMagnitude * 100)));

    // Determine Candidate Direction - must align with real directional pressure
    const nonHtfBull = [macroContr, riskContr, ipoContr, momentumContr].filter(v => v > 0.08).length;
    const nonHtfBear = [macroContr, riskContr, ipoContr, momentumContr].filter(v => v < -0.08).length;

    let isCandidateBuy = directionalSum >= 0.10 && !htf.isBearish;
    let isCandidateSell = directionalSum <= -0.10 && !htf.isBullish;

    // Crypto 24/7: izinkan setup counter-HTF hanya bila konfluensi non-HTF kuat
    if (isCrypto) {
      if (!isCandidateBuy && htf.isBearish && directionalSum >= -0.12 && nonHtfBull >= 2) isCandidateBuy = true;
      if (!isCandidateSell && htf.isBullish && directionalSum <= 0.12 && nonHtfBear >= 2) isCandidateSell = true;
      // Jika konfluensi non-HTF kuat berlawanan dengan HTF, prioritaskan arah non-HTF
      if (isCandidateBuy && isCandidateSell) {
        if (nonHtfBull > nonHtfBear) isCandidateSell = false;
        else if (nonHtfBear > nonHtfBull) isCandidateBuy = false;
      } else if (htf.isBearish && isCandidateSell && nonHtfBull >= 2 && nonHtfBull > nonHtfBear) {
        // Hindari SELL yang bertabrakan dengan demand zone saat makro/risk/IPO bullish
        isCandidateSell = false;
        isCandidateBuy = true;
      } else if (htf.isBullish && isCandidateBuy && nonHtfNeg >= 2 && nonHtfNeg > nonHtfPos) {
        isCandidateBuy = false;
        isCandidateSell = true;
      }
    }
    const candidateDir = isCandidateBuy ? 'BUY' : isCandidateSell ? 'SELL' : null;

    // Deteksi Fakeout dengan Arah Kandidat
    const counterTrendCrypto =
      isCrypto && (
        (candidateDir === 'BUY' && htf.isBearish) ||
        (candidateDir === 'SELL' && htf.isBullish)
      );
    const fakeout = detectFakeout({
      macroSurprise,
      changePct,
      htf,
      currentPrice: px,
      keyLevels: spec.htfKeyLevels,
      assetKey,
      candidateDirection: candidateDir,
      allowCounterTrendCrypto: counterTrendCrypto
    });

    // 7. FILTERS & QUALITY GATES (Menyaring agar HANYA muncul sinyal yang valid & kuat)
    let isSignalLocked = false;
    let signalDirection = null; // 'BUY' | 'SELL' | 'WAITING'
    let filterReason = null;
    const minConviction = isCrypto ? (config.cryptoMinConviction || config.minConviction) : config.minConviction;
    const counterTrendLocked =
      isCrypto && (
        (isCandidateBuy && htf.isBearish) ||
        (isCandidateSell && htf.isBullish)
      );

    // Gate 1: Conviction Threshold Gate
    if (convictionScore < minConviction) {
      filterReason = `Conviction ${convictionScore}% di bawah batas ambang terkalibrasi (${minConviction}%). Menunggu konfirmasi data lebih kuat.`;
    }
    // Gate 2: Spike Guard (Mencegah terjebak di spike liar yang belum retrace)
    else if (spike.isViolentSpike) {
      filterReason = `Filter Spike Aktif: Terdeteksi lonjakan harga impulsif abnormal (Z: ${spike.spikeZ}x ATR). Tahan order, hindari slippage.`;
    }
    // Gate 3: Fakeout Guard (Mencegah jebakan likuiditas dan konflik makro/HTF)
    else if (fakeout.isFakeout) {
      filterReason = `Filter Fakeout Aktif: ${fakeout.reason}`;
    }
    // Gate 4: HTF Alignment Gate (crypto 24/7 boleh counter-HTF jika konfluensi non-HTF kuat)
    else if (config.requireHtfConfluence) {
      if (isCandidateBuy && htf.isBearish && !isCrypto) {
        filterReason = `Konflik Struktur: Sinyal Buy dibatalkan karena bertentangan dengan Arah HTF Bearish.`;
      } else if (isCandidateSell && htf.isBullish && !isCrypto) {
        filterReason = `Konflik Struktur: Sinyal Sell dibatalkan karena bertentangan dengan Arah HTF Bullish.`;
      } else if (isCandidateBuy || isCandidateSell) {
        isSignalLocked = true;
        signalDirection = isCandidateBuy ? 'BUY' : 'SELL';
      }
    } else if (isCandidateBuy || isCandidateSell) {
      isSignalLocked = true;
      signalDirection = isCandidateBuy ? 'BUY' : 'SELL';
    }

    // 8. EXACT LOCKED LEVELS CALCULATION (Entry OTE, Structural SL, TP1, TP2, RRR)
    let levels = null;
    let expiration = null;

    if (isSignalLocked && signalDirection) {
      const spread = spec.typicalSpread;
      const riskDistance = atr5m * 1.5; // Jarak risiko terkalibrasi dari volatilitas

      if (signalDirection === 'BUY') {
        // Optimal Trade Entry di pullback retrace OTE 38.2%
        const entryPrice = Math.round((px - (atr5m * config.retraceOTE)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const stopLoss = Math.round((entryPrice - riskDistance - (atr5m * config.slBufferAtr)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const riskAmount = entryPrice - stopLoss;
        const tp1Price = Math.round((entryPrice + (riskAmount * config.tp1R)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const tp2Price = Math.round((entryPrice + (riskAmount * config.tp2R)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const rrr = `1:${config.tp2R.toFixed(1)}`;

        levels = {
          entry: entryPrice,
          sl: stopLoss,
          tp1: tp1Price,
          tp2: tp2Price,
          riskPips: Math.round(riskAmount / spec.pip),
          rewardPips: Math.round((tp2Price - entryPrice) / spec.pip),
          rrr,
          orderType: 'LIMIT BUY (PULLBACK OTE)'
        };
      } else {
        // Sell Short at OTE retest
        const entryPrice = Math.round((px + (atr5m * config.retraceOTE)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const stopLoss = Math.round((entryPrice + riskDistance + (atr5m * config.slBufferAtr)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const riskAmount = stopLoss - entryPrice;
        const tp1Price = Math.round((entryPrice - (riskAmount * config.tp1R)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const tp2Price = Math.round((entryPrice - (riskAmount * config.tp2R)) * Math.pow(10, spec.digits)) / Math.pow(10, spec.digits);
        const rrr = `1:${config.tp2R.toFixed(1)}`;

        levels = {
          entry: entryPrice,
          sl: stopLoss,
          tp1: tp1Price,
          tp2: tp2Price,
          riskPips: Math.round(riskAmount / spec.pip),
          rewardPips: Math.round((entryPrice - tp2Price) / spec.pip),
          rrr,
          orderType: 'LIMIT SELL (PULLBACK OTE)'
        };
      }

      // 9. SIGNAL EXPIRY (Masa Expired Sinyal / TTL)
      const ttlMs = (spec.ttlMin || config.defaultTtlMin) * MIN;
      const createdAt = now;
      const expiresAt = now + ttlMs;

      expiration = {
        createdAt,
        expiresAt,
        ttlMinutes: spec.ttlMin || config.defaultTtlMin,
        expiresAtFormatted: new Date(expiresAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
        isExpired: now >= expiresAt
      };
    }

    // 10. Confluence Checklist for Transparency & Verification
    const confluenceChecklist = [
      {
        factor: 'Arah HTF (Daily / 4-Hour)',
        status: htf.trend,
        passed: isCandidateBuy ? htf.isBullish : isCandidateSell ? htf.isBearish : false,
        note: `Struktur Market: ${htf.marketStructure} di atas Order Block ${htf.orderBlock}`
      },
      {
        factor: 'Filter Jebakan (Anti-Fakeout)',
        status: fakeout.isFakeout ? 'FAKEOUT' : 'TERPROTEKSI',
        passed: !fakeout.isFakeout,
        note: fakeout.reason
      },
      {
        factor: 'Filter Lonjakan (Anti-Spike)',
        status: spike.state === 'NORMAL' ? `AMAN (Z: ${spike.spikeZ}x)` : spike.label,
        passed: !spike.isViolentSpike,
        note: spike.note
      },
      {
        factor: 'Faktor Makro / Implied Rate',
        status: macroContr > 0 ? 'BULLISH' : macroContr < 0 ? 'BEARISH' : 'NEUTRAL',
        passed: isCandidateBuy ? macroContr >= 0 : isCandidateSell ? macroContr <= 0 : true,
        note: `Fed Implied Rate & Kejutan Rilis CPI/PCE (Kontribusi: ${(macroContr * 100).toFixed(0)}%)`
      },
      {
        factor: 'Rezim Sentimen Risk On/Off',
        status: risk.regime,
        passed: isCandidateBuy ? riskContr >= 0 : isCandidateSell ? riskContr <= 0 : true,
        note: `Skor Risk Appetite Global: ${risk.score > 0 ? '+' : ''}${risk.score} (${risk.regime})`
      },
      {
        factor: 'Katalis IPO Anthropic & AI Tech',
        status: ipoItem.bias,
        passed: isCandidateBuy ? ipoContr >= 0 : isCandidateSell ? ipoContr <= 0 : true,
        note: `Sensitivitas Beta Anthropic (${spec.anthropicBeta}): ${ipoItem.bias}`
      }
    ];

    if (isCrypto && rotationInfo) {
      const rotPass = isCandidateBuy ? rotationContr >= -0.1 : isCandidateSell ? rotationContr <= 0.1 : !rotationInfo.exitWarning;
      const rotStatus = rotationInfo.exitWarning ? 'ROTATION EXIT WARNING' : (rotationContr > 0.1 ? 'ALTS INFLOW' : rotationContr < -0.1 ? 'BTC DEFENSIVE' : 'NEUTRAL');
      const fmt = v => (Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${v.toFixed(2)}%` : 'n/a');
      confluenceChecklist.push({
        factor: 'Capital Rotation (BTC.D 7D)',
        status: rotStatus,
        passed: rotPass,
        note: `BTC.D ${Number.isFinite(rotationInfo.btcD)?rotationInfo.btcD.toFixed(2)+'%':'n/a'} (${fmt(rotationInfo.btcD7dChange)} 7D), ETH.D ${Number.isFinite(rotationInfo.ethD)?rotationInfo.ethD.toFixed(2)+'%':'n/a'} (${fmt(rotationInfo.ethD7dChange)}), SOL.D ${Number.isFinite(rotationInfo.solD)?rotationInfo.solD.toFixed(2)+'%':'n/a'} (${fmt(rotationInfo.solD7dChange)})`
      });
    }

    return {
      assetKey,
      assetName: spec.name,
      currentPrice: px,
      changePct,
      signalStatus: isSignalLocked ? (signalDirection === 'BUY' ? 'LOCKED_BUY' : 'LOCKED_SELL') : 'WAITING_FOR_SETUP',
      signalDirection: isSignalLocked ? signalDirection : 'WAITING',
      isLocked: isSignalLocked,
      convictionScore,
      convictionLabel: convictionScore >= 90 ? 'ULTRA HIGH CONVICTION' : convictionScore >= 75 ? 'STRONG VALID SIGNAL' : 'MODERATE / FILTERED',
      filterReason,
      levels,
      expiration,
      htf,
      spikeGuard: spike,
      fakeoutGuard: fakeout,
      riskRegime: risk,
      anthropicImpact: ipoItem,
      capitalRotation: rotationInfo,
      confluenceChecklist,
      executionRule: 'Order Limit OTE aktif hingga waktu expired. Jika terkena TP1 (1.5R), otomatis tutup 50% posisi dan trailing SL ke Breakeven (BE).'
    };
  }

  /* ==========================================================================
     9. BROKER FEED & CMC MARKETS <-> FBS SPREAD/OFFSET ENGINE
     ========================================================================== */
  const BROKER_PROFILES = {
    fbs_standard: {
      id: 'fbs_standard',
      label: 'FBS Standard (MT4/MT5 · Acuan CMC)',
      shortLabel: 'FBS STD',
      spreadKey: 'fbsSpread'
    },
    cmc_markets: {
      id: 'cmc_markets',
      label: 'CMC Markets (CFD Reference)',
      shortLabel: 'CMC MKT',
      spreadKey: 'cmcSpread'
    },
    fbs_pro: {
      id: 'fbs_pro',
      label: 'FBS Pro / ECN (Raw Spread)',
      shortLabel: 'FBS PRO',
      spreadKey: 'fbsProSpread'
    }
  };

  const BROKER_PAIR_SPECS = {
    'XAU/USD': { cmcSymbol: 'XAU/USD', fbsSymbol: 'XAUUSD', cmcSpread: 0.25, fbsSpread: 0.45, fbsProSpread: 0.20, defaultOffset: 0.00 },
    'BTC/USD': { cmcSymbol: 'BTC/USD', fbsSymbol: 'BTCUSD', cmcSpread: 15.00, fbsSpread: 19.70, fbsProSpread: 12.00, defaultOffset: 0.00 },
    'ETH/USD': { cmcSymbol: 'ETH/USD', fbsSymbol: 'ETHUSD', cmcSpread: 1.20, fbsSpread: 2.00, fbsProSpread: 1.00, defaultOffset: 0.00 },
    'DXY':     { cmcSymbol: 'USDX',    fbsSymbol: 'DXY',    cmcSpread: 0.020, fbsSpread: 0.035, fbsProSpread: 0.015, defaultOffset: 0.000 },
    'US10Y':   { cmcSymbol: 'US10Y',   fbsSymbol: 'US10Y',  cmcSpread: 0.005, fbsSpread: 0.008, fbsProSpread: 0.004, defaultOffset: 0.000 },
    'NAS100':  { cmcSymbol: 'US NDAQ 100', fbsSymbol: 'US100', cmcSpread: 1.20, fbsSpread: 2.10, fbsProSpread: 1.10, defaultOffset: 0.00 },
    'US500':   { cmcSymbol: 'US SPX 500',  fbsSymbol: 'US500', cmcSpread: 0.40, fbsSpread: 0.60, fbsProSpread: 0.35, defaultOffset: 0.00 }
  };

  function getBrokerQuote(assetKey, rawMidPrice, brokerId = 'fbs_standard', customOffsets = {}) {
    const spec = TARGET_ASSETS[assetKey] || { digits: 2 };
    const bSpec = BROKER_PAIR_SPECS[assetKey] || {
      cmcSymbol: assetKey,
      fbsSymbol: assetKey,
      cmcSpread: spec.typicalSpread || 0.2,
      fbsSpread: spec.typicalSpread || 0.4,
      fbsProSpread: spec.typicalSpread || 0.2,
      defaultOffset: 0
    };
    const profile = BROKER_PROFILES[brokerId] || BROKER_PROFILES.fbs_standard;
    const digits = spec.digits || 2;
    const factor = Math.pow(10, digits);
    const round = v => Math.round(v * factor) / factor;

    const cmcMid = round(rawMidPrice);
    const cmcSpread = bSpec.cmcSpread;
    const cmcBid = round(cmcMid - cmcSpread / 2);
    const cmcAsk = round(cmcMid + cmcSpread / 2);

    const customOffset = Number.isFinite(Number(customOffsets && customOffsets[assetKey]))
      ? Number(customOffsets[assetKey])
      : bSpec.defaultOffset;
    // CMC Markets mode uses 0 offset from CMC mid; FBS modes apply the CMC->FBS offset
    const activeOffset = brokerId === 'cmc_markets' ? 0 : customOffset;

    const activeSpread = bSpec[profile.spreadKey] || bSpec.fbsSpread;
    const brokerMid = round(cmcMid + activeOffset);
    const bid = round(brokerMid - activeSpread / 2);
    const ask = round(brokerMid + activeSpread / 2);
    const spreadDiffFromCmc = round(activeSpread - cmcSpread);

    return {
      assetKey,
      brokerId: profile.id,
      brokerLabel: profile.shortLabel,
      symbol: brokerId === 'cmc_markets' ? bSpec.cmcSymbol : bSpec.fbsSymbol,
      cmcSymbol: bSpec.cmcSymbol,
      fbsSymbol: bSpec.fbsSymbol,
      cmcMid,
      cmcBid,
      cmcAsk,
      cmcSpread,
      offset: round(activeOffset),
      brokerMid,
      bid,
      ask,
      spread: activeSpread,
      spreadDiffFromCmc
    };
  }

  /* ==========================================================================
     10. PUBLIC EXPORTS
     ========================================================================== */
  return {
    CONFIG: DEFAULT_CONFIG,
    TARGET_ASSETS,
    MACRO_CATEGORIES,
    BROKER_PROFILES,
    BROKER_PAIR_SPECS,
    getBrokerQuote,
    parseNum,
    categoryOf,
    computeMacroSurprise,
    evaluateRiskRegime,
    evaluateAnthropicIpoCatalyst,
    evaluateHtfStructure,
    computeAtr,
    detectPriceSpike,
    detectFakeout,
    generateCalibratedSignal
  };
});
