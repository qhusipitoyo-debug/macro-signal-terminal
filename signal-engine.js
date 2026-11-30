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
    minConviction: 80,          // Ambang minimal sinyal valid & kuat (75 / 100) — dinaikkan dari 75 ke 80 per perbaikan win rate OOS (35%)
    cryptoMinConviction: 55,    // Ambang adaptif kripto 24/7 (tetap butuh konfluensi non-HTF)
    minImpact: 2,               // Minimal event impact (Medium / High)
    waitMin: 15,                // Delay konfirmasi 15m pasca-rilis untuk cegah false spike
    minReactAtr: 1.25,          // Reaksi harga minimal 1.25x ATR5m (cegah noise & chop)
    atrPeriod: 14,
    retraceOTE: 0.70,           // Retracement Optimal Trade Entry (OTE 62%-79%, sweet spot 70.5%)
    slBufferAtr: 0.35,          // Buffer SL di balik struktur swing/impuls
    tp1R: 1.5,                  // Target TP1: 1.5R (tutup 50% lot + SL ke Breakeven)
    tp2R: 3.0,                  // Target TP2: 3.0R (full runner swing target)
    defaultTtlMin: 180,         // Masa berlaku sinyal (TTL) default: 3 jam (180 menit)
    alignThreshold: 0.25,       // Ambang konvergensi HTF + Komposit (naik dari ±0.20 ke ±0.25 untuk selektivitas entry lebih tinggi)
    anthropicWeight: 0.05,      // Bobot katalis sentimen IPO Anthropic (dikecilkan dari 20% -> 5% per validasi: event tunggal belum terverifikasi)
    anthropicMaxWeight: 0.05,   // Cap maksimal bobot IPO katalis (peringatan: katalis tunggal, bukan faktor berulang)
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
      defaultTrend: 'BEARISH HTF',
      demandZone: { low: 58500.0, high: 59200.0 }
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
      htfKeyLevels: { support: 1620.0, resistance: 1720.0, orderBlock: 1640.0 },
      defaultTrend: 'BEARISH HTF',
      demandZone: { low: 1620.0, high: 1650.0 }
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
     4. RISK-ON / RISK-OFF REGIME EVALUATION (SESSION-AWARE)
     ========================================================================== */
  function evaluateRiskRegime({ indicesRates = {}, cryptoChange = {}, sentimentData = null, isTraditionalMarketOpen = true, capitalRotation = null } = {}) {
    let tradScore = 0;
    let tradComponents = [];

    // 1. S&P 500 & Nasdaq Momentum (Traditional Equities)
    const spChg = indicesRates.US500 ? Number(indicesRates.US500.changePct) : 0;
    const nasChg = indicesRates.NAS100 ? Number(indicesRates.NAS100.changePct) : 0;
    if (Number.isFinite(spChg)) {
      const spScore = Math.min(1.0, Math.max(-1.0, spChg / 1.5));
      tradScore += spScore * 0.40;
      tradComponents.push({ name: 'S&P 500', val: `${spChg >= 0 ? '+' : ''}${spChg.toFixed(2)}%`, score: spScore, stale: !isTraditionalMarketOpen });
    }
    if (Number.isFinite(nasChg)) {
      const nasScore = Math.min(1.0, Math.max(-1.0, nasChg / 1.5));
      tradScore += nasScore * 0.40;
      tradComponents.push({ name: 'Nasdaq 100', val: `${nasChg >= 0 ? '+' : ''}${nasChg.toFixed(2)}%`, score: nasScore, stale: !isTraditionalMarketOpen });
    }

    // 2. Treasury Yield
    const yield1d = sentimentData && sentimentData.drivers && sentimentData.drivers.yield
      ? Number(sentimentData.drivers.yield.tenYrChange1d) : 0;
    if (Number.isFinite(yield1d)) {
      const yScore = Math.min(1.0, Math.max(-1.0, yield1d / 2.0));
      tradScore += yScore * 0.20;
      tradComponents.push({ name: 'US 10Y Yield', val: `${yield1d >= 0 ? '+' : ''}${yield1d.toFixed(2)}%`, score: yScore, stale: !isTraditionalMarketOpen });
    }
    tradScore = Math.min(1.0, Math.max(-1.0, tradScore));

    // 3. Live Crypto Drivers (24/7 — active even on weekends)
    const btcChg = cryptoChange['BTC/USD'] != null ? Number(cryptoChange['BTC/USD']) : 0;
    const ethChg = cryptoChange['ETH/USD'] != null ? Number(cryptoChange['ETH/USD']) : 0;
    const btcMomScore = Number.isFinite(btcChg) ? Math.min(1.0, Math.max(-1.0, btcChg / 3.0)) : 0;
    const ethMomScore = Number.isFinite(ethChg) ? Math.min(1.0, Math.max(-1.0, ethChg / 4.0)) : 0;
    const fearGreed = sentimentData && sentimentData.crypto && Number.isFinite(Number(sentimentData.crypto.score))
      ? Number(sentimentData.crypto.score) : 50;
    // Map Fear & Greed [0..100] -> [-1..+1] (12 Extreme Fear -> -0.76)
    const fgScore = Math.min(1.0, Math.max(-1.0, (fearGreed - 50) / 50));

    let rotScore = 0;
    if (capitalRotation && capitalRotation.ok) {
      const btcD7 = Number(capitalRotation.btcD7dChange);
      if (Number.isFinite(btcD7)) rotScore = Math.min(1.0, Math.max(-1.0, -btcD7 / 1.5));
    }

    const cryptoLiveScore = Math.min(1.0, Math.max(-1.0,
      (btcMomScore * 0.35) + (ethMomScore * 0.25) + (fgScore * 0.30) + (rotScore * 0.10)
    ));
    const cryptoRegimeLabel = cryptoLiveScore >= 0.20 ? 'RISK-ON (CRYPTO)' : cryptoLiveScore <= -0.20 ? 'RISK-OFF (CRYPTO)' : 'NEUTRAL / CAUTIOUS';

    // Active Regime: on weekends, live regime shifts to Crypto 24/7 drivers; traditional score is marked stale
    const activeScore = isTraditionalMarketOpen
      ? Math.min(1.0, Math.max(-1.0, tradScore * 0.80 + cryptoLiveScore * 0.20))
      : cryptoLiveScore;

    const regime = activeScore >= 0.25 ? 'RISK-ON' : activeScore <= -0.25 ? 'RISK-OFF' : 'NEUTRAL / ROTATION';

    return {
      regime,
      score: Math.round(activeScore * 100) / 100,
      isTraditionalMarketOpen,
      traditionalCloseScore: Math.round(tradScore * 100) / 100,
      cryptoLiveScore: Math.round(cryptoLiveScore * 100) / 100,
      cryptoRegimeLabel,
      fearGreedScore: fearGreed,
      description: isTraditionalMarketOpen
        ? (regime === 'RISK-ON'
          ? 'Ekspansi Risk Appetite global dipimpin reli Nasdaq & S&P 500.'
          : regime === 'RISK-OFF'
          ? 'Penghindaran risiko global, modal beralih ke Safe-Haven.'
          : 'Rotasi sektoral dan konsolidasi pasar seimbang.')
        : `Pasar tradisional tutup (akhir pekan). Rezim aktif memakai data live Kripto 24/7 (Fear & Greed: ${fearGreed}, BTC ${btcChg >= 0 ? '+' : ''}${btcChg.toFixed(2)}%, ETH ${ethChg >= 0 ? '+' : ''}${ethChg.toFixed(2)}%). Penutupan Jumat Saham (+${nasChg.toFixed(2)}% NAS100) ditandai STALE.`,
      components: [
        ...tradComponents,
        { name: 'BTC Live 24/7', val: `${btcChg >= 0 ? '+' : ''}${btcChg.toFixed(2)}%`, score: btcMomScore, stale: false },
        { name: 'ETH Live 24/7', val: `${ethChg >= 0 ? '+' : ''}${ethChg.toFixed(2)}%`, score: ethMomScore, stale: false },
        { name: 'Crypto Fear/Greed', val: `${fearGreed}/100`, score: fgScore, stale: false }
      ]
    };
  }

  /* ==========================================================================
     5. ROLLING 14D BETA & ANTHROPIC IPO NARRATIVE
     ========================================================================== */
  function computeRollingBetaAndCorr(assetBars = [], benchmarkBars = [], window = 14) {
    if (!Array.isArray(assetBars) || !Array.isArray(benchmarkBars) || assetBars.length < window + 2 || benchmarkBars.length < window + 2) {
      return { corr: null, beta: null, isDecoupled: false };
    }
    const mapBench = new Map();
    for (let i = 1; i < benchmarkBars.length; i++) {
      const prev = Number(benchmarkBars[i - 1].c);
      const cur = Number(benchmarkBars[i].c);
      const key = benchmarkBars[i].t || benchmarkBars[i].k;
      if (key != null && prev > 0 && cur > 0) mapBench.set(String(key), (cur - prev) / prev);
    }
    const pairs = [];
    for (let i = 1; i < assetBars.length; i++) {
      const prev = Number(assetBars[i - 1].c);
      const cur = Number(assetBars[i].c);
      const key = assetBars[i].t || assetBars[i].k;
      if (key != null && prev > 0 && cur > 0 && mapBench.has(String(key))) {
        pairs.push({ a: (cur - prev) / prev, b: mapBench.get(String(key)) });
      }
    }
    const recent = pairs.slice(-window);
    if (recent.length < 7) return { corr: null, beta: null, isDecoupled: false };

    const meanA = recent.reduce((s, x) => s + x.a, 0) / recent.length;
    const meanB = recent.reduce((s, x) => s + x.b, 0) / recent.length;
    let cov = 0, varA = 0, varB = 0;
    for (const x of recent) {
      const da = x.a - meanA;
      const db = x.b - meanB;
      cov += da * db;
      varA += da * da;
      varB += db * db;
    }
    if (varA <= 0 || varB <= 0) return { corr: 0, beta: 0, isDecoupled: true };
    const corr = cov / Math.sqrt(varA * varB);
    const beta = cov / varB;
    return {
      corr: Math.round(corr * 100) / 100,
      beta: Math.round(beta * 100) / 100,
      isDecoupled: corr < 0.25
    };
  }

  function evaluateAnthropicIpoCatalyst({
    baseValuationBillions = 50.0,
    claudeEcosystemGrowth = 0.85,
    hyperscalerSupport = 0.90,
    regulatoryRisk = -0.15,
    htfPairs = null,
    cryptoChange = {},
    nasChangePct = 1.82
  } = {}) {
    const compositeScore = Math.min(1.0, Math.max(-1.0,
      (claudeEcosystemGrowth * 0.40) +
      (hyperscalerSupport * 0.40) +
      (regulatoryRisk * 0.20)
    ));

    const nasBars = htfPairs && htfPairs.NAS100 ? htfPairs.NAS100.bars : [];

    return {
      sentimentScore: Math.round(compositeScore * 100) / 100,
      valuationEst: `$${baseValuationBillions}B - $65B+`,
      status: 'PRE-IPO EXPANSION / RECORD HIGH CAPEX',
      narrative: 'Katalis IPO Anthropic mendukung valuasi AI/Tech (NAS100 & US500) dan menekan aset defensif (Emas). Untuk kripto (BTC/ETH), beta dihitung dinamis dari korelasi 14-hari terhadap NAS100 dan otomatis diturunkan saat decoupled.',
      impactTable: Object.keys(TARGET_ASSETS).map(assetKey => {
        const spec = TARGET_ASSETS[assetKey];
        let effectiveBeta = spec.anthropicBeta;
        let corr14d = null;
        let decoupled = false;

        if (spec.cls === 'crypto') {
          const cBars = htfPairs && htfPairs[assetKey] ? htfPairs[assetKey].bars : [];
          const roll = computeRollingBetaAndCorr(cBars, nasBars, 14);
          corr14d = roll.corr;
          const cChg = cryptoChange[assetKey] != null ? Number(cryptoChange[assetKey]) : null;
          const intradayDivergence = Number.isFinite(cChg) && Number.isFinite(nasChangePct) &&
            Math.sign(cChg) !== Math.sign(nasChangePct) && Math.abs(cChg - nasChangePct) >= 1.0;

          if (roll.isDecoupled || intradayDivergence) {
            decoupled = true;
            effectiveBeta = roll.corr != null && roll.corr > 0 ? Math.min(0.10, Math.round(roll.corr * 0.20 * 100) / 100) : 0.0;
          } else if (roll.beta != null) {
            effectiveBeta = Math.max(0, Math.min(spec.anthropicBeta, roll.beta));
          }
        }

        const directImpact = compositeScore * effectiveBeta;
        const dir = directImpact >= 0.20 ? 'BULLISH' : directImpact <= -0.20 ? 'BEARISH' : 'NEUTRAL';
        return {
          asset: assetKey,
          name: spec.name,
          beta: Math.round(effectiveBeta * 100) / 100,
          staticBeta: spec.anthropicBeta,
          corr14d,
          decoupled,
          impactScore: Math.round(directImpact * 100) / 100,
          bias: dir,
          explanation: decoupled
            ? `DECOUPLED dari Nasdaq (Corr 14D: ${corr14d != null ? corr14d : 'n/a'}). Beta AI diturunkan ke ${effectiveBeta.toFixed(2)} agar tidak menggelembungkan sentimen.`
            : dir === 'BULLISH'
            ? `Sentimen IPO Anthropic meningkatkan likuiditas & appetite sektor ${spec.name}.`
            : dir === 'BEARISH'
            ? `Rotasi modal dari aset defensif ${spec.name} menuju aset pertumbuhan tinggi AI.`
            : `Dampak netral / seimbang pada instrumen ${spec.name}.`
        };
      })
    };
  }

  /* ==========================================================================
     6. HIGHER TIME FRAME (HTF) NUMERIC MULTI-TIMEFRAME STRUCTURE
     ========================================================================== */
  function aggregateH1Bars(intradayBars = [], bucketMinutes = 60) {
    if (!Array.isArray(intradayBars) || intradayBars.length === 0) return [];
    let step = bucketMinutes;
    if (intradayBars.length >= 2) {
      const k0 = Number(intradayBars[0].k);
      const k1 = Number(intradayBars[1].k);
      const diff = k1 - k0;
      if (diff >= 10 && diff <= 20) step = 4;        // 15m klines -> 4 bars = 1H
      else if (diff >= 800000 && diff <= 1000000) step = 4; // 15m ms timestamps
      else if (diff >= 3000000 && diff <= 4000000) step = 1; // already 1H ms timestamps
      else if (diff >= 50 && diff <= 70) step = 1;   // already 1H minute keys
    }
    const buckets = [];
    for (let i = 0; i < intradayBars.length; i += step) {
      const slice = intradayBars.slice(i, i + step);
      if (!slice.length) continue;
      const o = Number(slice[0].o);
      const c = Number(slice[slice.length - 1].c);
      const h = Math.max(...slice.map(b => Number(b.h)));
      const l = Math.min(...slice.map(b => Number(b.l)));
      if (Number.isFinite(o) && Number.isFinite(c) && Number.isFinite(h) && Number.isFinite(l)) {
        buckets.push({ o, h, l, c });
      }
    }
    return buckets;
  }

  function scoreSingleTimeframe(bars, livePrice = null) {
    if (!Array.isArray(bars) || bars.length < 3) return 0;
    const closes = bars.map(b => Number(b.c)).filter(Number.isFinite);
    const highs = bars.map(b => Number(b.h)).filter(Number.isFinite);
    const lows = bars.map(b => Number(b.l)).filter(Number.isFinite);
    if (closes.length < 3) return 0;

    const px = Number.isFinite(livePrice) && livePrice > 0 ? livePrice : closes[closes.length - 1];
    const ema20Arr = closes.slice(-20);
    const ema50Arr = closes.slice(-50);
    const ema20 = ema20Arr.reduce((a, b) => a + b, 0) / ema20Arr.length;
    const ema50 = ema50Arr.reduce((a, b) => a + b, 0) / ema50Arr.length;

    let tfScore = 0;
    // 1. EMA Alignment & Price Position [-0.6, +0.6]
    if (px > ema20 && ema20 > ema50) tfScore += 0.55;
    else if (px < ema20 && ema20 < ema50) tfScore -= 0.55;
    else if (px > ema20) tfScore += 0.25;
    else if (px < ema20) tfScore -= 0.25;

    // 2. BOS / CHoCH vs recent swing high/low [-0.45, +0.45]
    const swingLookback = Math.min(20, highs.length - 1);
    const prevHighs = highs.slice(-swingLookback - 1, -1);
    const prevLows = lows.slice(-swingLookback - 1, -1);
    if (prevHighs.length && prevLows.length) {
      const swingHigh = Math.max(...prevHighs);
      const swingLow = Math.min(...prevLows);
      const mid = (swingHigh + swingLow) / 2;
      if (px > swingHigh) tfScore += 0.45;
      else if (px < swingLow) tfScore -= 0.45;
      else if (swingHigh > swingLow) {
        const pos = ((px - mid) / ((swingHigh - swingLow) / 2)); // [-1, 1]
        tfScore += pos * 0.25;
      }
    }

    return Math.max(-1.0, Math.min(1.0, Math.round(tfScore * 100) / 100));
  }

  function evaluateHtfStructure(assetKey, htfBars = [], currentPrice = null, opts = {}) {
    const spec = TARGET_ASSETS[assetKey] || {};
    const changePct = Number.isFinite(Number(opts.changePct)) ? Number(opts.changePct) : 0;
    const intradayBars = Array.isArray(opts.intradayBars) ? opts.intradayBars : [];
    const closes = Array.isArray(htfBars) ? htfBars.map(b => Number(b.c)).filter(Number.isFinite) : [];
    const lastClose = Number.isFinite(Number(currentPrice)) && Number(currentPrice) > 0
      ? Number(currentPrice)
      : (closes.length ? closes[closes.length - 1] : 100);

    const key = spec.htfKeyLevels || {};
    let support = Number.isFinite(key.support) ? key.support : lastClose * 0.98;
    let resistance = Number.isFinite(key.resistance) ? key.resistance : lastClose * 1.02;
    let orderBlock = Number.isFinite(key.orderBlock) ? key.orderBlock : lastClose * 0.99;
    let dz = spec.demandZone;

    // Adapt structural zones from live HTF OHLC bars if live price drifted > 5% from baseline levels
    if (Array.isArray(htfBars) && htfBars.length >= 14) {
      const recent20 = htfBars.slice(-20);
      const swLow = Math.min(...recent20.map(b => Number(b.l)).filter(Number.isFinite));
      const swHigh = Math.max(...recent20.map(b => Number(b.h)).filter(Number.isFinite));
      const driftedFromStatic = !dz || lastClose > dz.high * 1.05 || lastClose < dz.low * 0.95;
      if (Number.isFinite(swLow) && Number.isFinite(swHigh) && swHigh > swLow && driftedFromStatic) {
        const digits = spec.digits != null ? spec.digits : 2;
        const roundZ = v => Math.round(v * Math.pow(10, digits)) / Math.pow(10, digits);
        support = roundZ(swLow);
        resistance = roundZ(swHigh);
        orderBlock = roundZ(swLow + (swHigh - swLow) * 0.22);
        dz = { low: support, high: orderBlock };
      }
    }

    // 1. Strict Zone Check (NO false "Defense" label if price hasn't reached the zone!)
    const inDemandZone = !!(dz && lastClose >= dz.low && lastClose <= dz.high);
    const aboveDemandZone = !!(dz && lastClose > dz.high);
    const belowDemand = !!(dz && lastClose < dz.low);

    // 2. Per-Timeframe Scores [-1.0, +1.0]: Daily 50%, H4 30%, H1 20%
    const dailyScore = scoreSingleTimeframe(htfBars, lastClose);
    const h4ProxyBars = htfBars.slice(-10);
    const h4Trend = scoreSingleTimeframe(h4ProxyBars, lastClose);
    const intMom = Math.max(-1, Math.min(1, changePct / 1.5));
    const h4Score = Math.max(-1, Math.min(1, Math.round((h4Trend * 0.65 + intMom * 0.35) * 100) / 100));

    const h1AggBars = aggregateH1Bars(intradayBars, 60);
    const h1Raw = h1AggBars.length >= 3 ? scoreSingleTimeframe(h1AggBars, lastClose) : intMom;
    const h1Score = Math.max(-1, Math.min(1, Math.round((h1Raw * 0.70 + intMom * 0.30) * 100) / 100));

    // Weighted Multi-Timeframe HTF Score
    const htfScore = Math.max(-1.0, Math.min(1.0, Math.round((dailyScore * 0.50 + h4Score * 0.30 + h1Score * 0.20) * 100) / 100));

    // Explicit Threshold: |htfScore| < 0.20 => NEUTRAL (Akumulasi / Konsolidasi), NOT a directional signal!
    const HTF_DIR_THRESHOLD = 0.20;
    const htfSign = htfScore >= HTF_DIR_THRESHOLD ? 1 : htfScore <= -HTF_DIR_THRESHOLD ? -1 : 0;
    const isBullish = htfSign === 1;
    const isBearish = htfSign === -1;

    const ema20 = closes.length >= 20 ? closes.slice(-20).reduce((a, b) => a + b, 0) / 20 : null;
    const ema50 = closes.length >= 50 ? closes.slice(-50).reduce((a, b) => a + b, 0) / 50 : null;

    let zoneStatus = 'MID-RANGE';
    if (belowDemand) zoneStatus = 'BELOW DEMAND (Breakdown)';
    else if (inDemandZone) zoneStatus = intMom > 0.05 ? 'DEMAND ZONE DEFENSE (Bounce)' : 'TESTING DEMAND (Tekanan Turun)';
    else if (aboveDemandZone && dz) {
      const distPct = ((lastClose - dz.high) / dz.high) * 100;
      zoneStatus = intMom < -0.15
        ? `DI ATAS ZONA DEMAND (+${distPct.toFixed(1)}%, Menuju Zona)`
        : `DI ATAS ZONA DEMAND (+${distPct.toFixed(1)}%)`;
    } else if (lastClose >= resistance * 0.995) {
      zoneStatus = 'NEAR RESISTANCE / ATH TEST';
    }

    const trend = isBullish
      ? (htfScore >= 0.55 ? 'STRONG BULLISH' : 'BULLISH')
      : isBearish
      ? (htfScore <= -0.55 ? 'STRONG BEARISH' : 'BEARISH')
      : 'NEUTRAL (AKUMULASI)';

    const marketStructure = isBullish
      ? `Bullish Multi-TF (${htfScore >= 0 ? '+' : ''}${htfScore.toFixed(2)}) · ${zoneStatus}`
      : isBearish
      ? `Bearish Multi-TF (${htfScore.toFixed(2)}) · ${zoneStatus}`
      : `Fase Akumulasi / Netral (${htfScore >= 0 ? '+' : ''}${htfScore.toFixed(2)}) · ${zoneStatus}`;

    return {
      trend,
      htfScore,
      htfSign,
      tfBreakdown: { daily: dailyScore, h4: h4Score, h1: h1Score },
      marketStructure,
      zoneStatus,
      lastClose,
      ema20: ema20 != null ? Math.round(ema20 * 100) / 100 : null,
      ema50: ema50 != null ? Math.round(ema50 * 100) / 100 : null,
      orderBlock,
      support,
      resistance,
      confluenceScore: Math.round(50 + Math.abs(htfScore) * 45),
      isBullish,
      isBearish,
      inDemandZone,
      momentum: Math.round(intMom * 100) / 100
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
      // Jika mencoba SELL saat harga berada di Demand Zone DAN sudah muncul pantulan aktif (momentum positif / HTF bullish)
      else if (candidateDirection === 'SELL' && htf && (htf.isBullish || (htf.inDemandZone && (htf.momentum || 0) > 0.05))) {
        isFakeout = true;
        fakeoutType = 'HTF_DEMAND_BOUNCE_TRAP';
        reason = 'Jebakan Fakeout: Sinyal Sell dibatalkan karena terlihat pantulan aktif di Demand Zone D1.';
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


  // News impact matrix: per-category, per-asset impact for macroSurprise.dir = +1 (hawkish/stronger USD-positive)
  // dir=-1 uses opposite sign. Values are clamped contribution units.
  const NEWS_IMPACT_MATRIX = {
    cpi:      { 'XAU/USD': -0.75, 'BTC/USD': -0.55, 'ETH/USD': -0.60, 'DXY': 0.85, 'US10Y': 0.80, 'NAS100': -0.55, 'US500': -0.45 },
    ppi:      { 'XAU/USD': -0.65, 'BTC/USD': -0.45, 'ETH/USD': -0.50, 'DXY': 0.75, 'US10Y': 0.70, 'NAS100': -0.45, 'US500': -0.35 },
    pce:      { 'XAU/USD': -0.75, 'BTC/USD': -0.55, 'ETH/USD': -0.60, 'DXY': 0.85, 'US10Y': 0.80, 'NAS100': -0.55, 'US500': -0.45 },
    nfp:      { 'XAU/USD': -0.60, 'BTC/USD': -0.40, 'ETH/USD': -0.45, 'DXY': 0.80, 'US10Y': 0.75, 'NAS100': -0.30, 'US500': -0.20 },
    unemp:    { 'XAU/USD': -0.55, 'BTC/USD': -0.35, 'ETH/USD': -0.40, 'DXY': 0.70, 'US10Y': 0.65, 'NAS100': -0.25, 'US500': -0.20 },
    claims:   { 'XAU/USD': -0.45, 'BTC/USD': -0.30, 'ETH/USD': -0.35, 'DXY': 0.60, 'US10Y': 0.55, 'NAS100': -0.20, 'US500': -0.15 },
    rate:     { 'XAU/USD': -0.85, 'BTC/USD': -0.70, 'ETH/USD': -0.75, 'DXY': 0.95, 'US10Y': 0.90, 'NAS100': -0.70, 'US500': -0.60 },
    gdp:      { 'XAU/USD': -0.35, 'BTC/USD': -0.15, 'ETH/USD': -0.20, 'DXY': 0.55, 'US10Y': 0.45, 'NAS100': 0.15,  'US500': 0.20 },
    retail:   { 'XAU/USD': -0.35, 'BTC/USD': -0.20, 'ETH/USD': -0.25, 'DXY': 0.55, 'US10Y': 0.45, 'NAS100': -0.10, 'US500': -0.05 },
    ism:      { 'XAU/USD': -0.40, 'BTC/USD': -0.20, 'ETH/USD': -0.25, 'DXY': 0.60, 'US10Y': 0.50, 'NAS100': -0.10, 'US500': -0.05 },
    general:  { 'XAU/USD': -0.30, 'BTC/USD': -0.25, 'ETH/USD': -0.30, 'DXY': 0.50, 'US10Y': 0.45, 'NAS100': -0.20, 'US500': -0.15 }
  };

  function getNewsImpactForAsset(assetKey, macroSurprise) {
    if (!macroSurprise || !macroSurprise.isMeaningful || !macroSurprise.dir) return { impact: 0, category: macroSurprise?.category || 'general' };
    const cat = macroSurprise.category || 'general';
    const m = NEWS_IMPACT_MATRIX[cat] || NEWS_IMPACT_MATRIX.general;
    const base = Number(m[assetKey] ?? m.general ?? 0);
    const strength = Math.max(0.2, Math.min(1.0, Number(macroSurprise.strength) || 0.5));
    return { impact: Math.max(-1, Math.min(1, base * macroSurprise.dir * strength)), category: cat, base, strength };
  }

  /* ==========================================================================
     8. MASTER CALIBRATED SIGNAL ENGINE (LOCKED SIGNALS + TTL EXPIRY)
     ========================================================================== */

  // Resolve terminal state of a locked signal against live price:
  // OPEN -> (TP1_HIT | TP2_HIT | SL_HIT) and EXPIRED (TTL) are terminal resolutions.
  // Once resolved, the stale lock must be released so a NEW signal & entry can be generated.
  function evaluateLockedOutcome({ levels, direction, currentPrice, isExpired } = {}) {
    const outcome = {
      status: 'NO_TRADE',
      hitLevel: null,
      hitPrice: null,
      direction: direction || null,
      levels: null,
      note: 'Sinyal belum terkunci / tidak valid.'
    };
    if (!levels || !direction) return outcome;

    const entry = Number(levels.entry);
    const sl = Number(levels.sl);
    const tp1 = Number(levels.tp1);
    const tp2 = Number(levels.tp2);
    const hasLevels = [entry, sl, tp1, tp2].every(v => Number.isFinite(v));
    if (!hasLevels) return outcome;

    const base = {
      status: 'OPEN',
      hitLevel: null,
      hitPrice: null,
      direction,
      levels: { entry, sl, tp1, tp2 },
      note: 'Setup masih valid — menunggu eksekusi / tercapai target.'
    };

    if (isExpired) {
      return { ...base, status: 'EXPIRED', hitLevel: null, hitPrice: null, note: 'Masa berlaku (TTL) kadaluarsa sebelum entry dieksekusi.' };
    }

    const px = Number(currentPrice);
    let status = 'OPEN';
    let hitLevel = null;
    let hitPrice = null;
    let note = base.note;

    if (direction === 'BUY') {
      if (px <= sl) { status = 'SL_HIT'; hitLevel = 'SL'; hitPrice = px; note = 'Stop Loss (SL) ditembus — sinyal dibatalkan.'; }
      else if (px >= tp2) { status = 'TP2_HIT'; hitLevel = 'TP2'; hitPrice = px; note = `Take Profit 2 (TP2 @ ${tp2}) tercapai — full runner selesai.`; }
      else if (px >= tp1) { status = 'TP1_HIT'; hitLevel = 'TP1'; hitPrice = px; note = `Take Profit 1 (TP1 @ ${tp1}) tercapai — 50% posisi ditutup + SL ke Breakeven.`; }
    } else if (direction === 'SELL') {
      if (px >= sl) { status = 'SL_HIT'; hitLevel = 'SL'; hitPrice = px; note = 'Stop Loss (SL) ditembus — sinyal dibatalkan.'; }
      else if (px <= tp2) { status = 'TP2_HIT'; hitLevel = 'TP2'; hitPrice = px; note = `Take Profit 2 (TP2 @ ${tp2}) tercapai — full runner selesai.`; }
      else if (px <= tp1) { status = 'TP1_HIT'; hitLevel = 'TP1'; hitPrice = px; note = `Take Profit 1 (TP1 @ ${tp1}) tercapai — 50% posisi ditutup + SL ke Breakeven.`; }
    }

    return { status, hitLevel, hitPrice, direction, levels: { entry, sl, tp1, tp2 }, note };
  }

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
    sentimentData = null,
    config = DEFAULT_CONFIG,
    now = Date.now()
  }) {
    const spec = TARGET_ASSETS[assetKey];
    if (!spec) return null;
    const isCrypto = spec.cls === 'crypto';

    const px = Number(currentPrice);
    if (!Number.isFinite(px) || px <= 0) return null;

    // 1. Numeric Multi-Timeframe HTF Structure (Daily 50% / H4 30% / H1 20%)
    const htf = evaluateHtfStructure(assetKey, htfBars, px, { changePct, intradayBars });

    // 2. Session-Aware Risk Regime
    const risk = riskRegime || evaluateRiskRegime({ sentimentData, capitalRotation });
    const isTradOpen = risk.isTraditionalMarketOpen !== false;

    // 3. Dynamic-Beta Anthropic IPO Impact
    const ipo = anthropicCatalyst || evaluateAnthropicIpoCatalyst({ cryptoChange: { [assetKey]: changePct } });
    const ipoItem = ipo.impactTable.find(x => x.asset === assetKey) || { impactScore: 0, bias: 'NEUTRAL', beta: spec.anthropicBeta, decoupled: false };
    const effectiveIpoBeta = Number.isFinite(ipoItem.beta) ? ipoItem.beta : spec.anthropicBeta;

    // 4. Macro & Fundamental Score per Asset [-1.0, +1.0]
    // Combines news impact matrix, Real Yield, DXY Z-score, CPI surprise, ETF/Crypto flows
    let macroScore = 0;
    const newsImpact = getNewsImpactForAsset(assetKey, macroSurprise);
    if (newsImpact.impact !== 0) {
      macroScore += newsImpact.impact * 0.60; // calibrated weight for direct news impact
    }
    if (sentimentData && sentimentData.drivers) {
      const dr = sentimentData.drivers;
      const dxyZ = dr.dxy && Number.isFinite(Number(dr.dxy.z)) ? Number(dr.dxy.z) : 0;
      const realZ = dr.yield && Number.isFinite(Number(dr.yield.zReal)) ? Number(dr.yield.zReal) : 0;
      const fedZ = dr.fed && Number.isFinite(Number(dr.fed.z)) ? Number(dr.fed.z) : 0;
      const etf1d = dr.flows && Number.isFinite(Number(dr.flows.etfChange1d)) ? Number(dr.flows.etfChange1d) : 0;

      if (assetKey === 'XAU/USD') {
        // Real yield & DXY strong -> bearish headwind; physical ETF inflow -> bullish support
        const headwind = -(dxyZ * 0.25 + realZ * 0.30 + fedZ * 0.20);
        const etfBoost = Math.max(-0.4, Math.min(0.4, etf1d / 5.0));
        macroScore += Math.max(-0.9, Math.min(0.9, headwind + etfBoost));
      } else if (isCrypto) {
        // Hawkish macro/real yield pressures speculative liquidity; weekend shifts weight to crypto-native Fear/Greed
        const macroDrag = -(dxyZ * 0.15 + realZ * 0.20 + fedZ * 0.15);
        const fg = sentimentData.crypto && Number.isFinite(Number(sentimentData.crypto.score))
          ? (Number(sentimentData.crypto.score) - 50) / 50 : 0;
        macroScore += isTradOpen ? (macroDrag * 0.6 + fg * 0.4) : (macroDrag * 0.25 + fg * 0.75);
      } else if (assetKey === 'DXY') {
        macroScore += Math.max(-0.9, Math.min(0.9, (dxyZ * 0.4 + fedZ * 0.3 + realZ * 0.2)));
      } else if (assetKey === 'US10Y') {
        macroScore += Math.max(-0.9, Math.min(0.9, (realZ * 0.4 + fedZ * 0.4)));
      } else {
        // Equities (NAS100 / US500): high real yield is mild drag, growth/tech offsets
        macroScore += Math.max(-0.5, Math.min(0.5, -realZ * 0.25));
      }
    }
    macroScore = Math.max(-1.0, Math.min(1.0, Math.round(macroScore * 100) / 100));

    // 5. ATR Volatility & Spike Monitor
    const atr5m = computeAtr(intradayBars, config.atrPeriod) || (px * 0.0035);
    const spike = detectPriceSpike(intradayBars, px);

    // 6. Capital Rotation (Crypto 24/7)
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
      }
      rotationInfo = {
        btcD: capitalRotation.btcD,
        ethD: capitalRotation.ethD,
        solD: capitalRotation.solD,
        btcD7dChange: btcD7,
        ethD7dChange: ethD7,
        solD7dChange: solD7,
        exitWarning: assetKey === 'ETH/USD'
          ? ((Number.isFinite(ethD7) && ethD7 < -0.3) || (Number.isFinite(btcD7) && btcD7 > 0.3))
          : (Number.isFinite(btcD7) && btcD7 < -0.3)
      };
    }

    // 7. UNIFIED COMPOSITE SCORE PER ASSET [-1.0, +1.0]
    // Weekend Crypto Regime Shift: when traditional markets are closed, reduce traditional macro/IPO weight and elevate live crypto drivers
    const wHtf = isCrypto && !isTradOpen ? 0.38 : config.htfWeight;
    const wMacro = isCrypto && !isTradOpen ? 0.22 : config.macroWeight;
    const wRisk = isCrypto && !isTradOpen ? 0.28 : config.riskWeight;
    const ipoWeight = Math.min(Number(config.anthropicWeight) || 0, Number(config.anthropicMaxWeight) || 0.05);
    const wIpo = isCrypto && !isTradOpen ? Math.min(0.12, ipoWeight) : ipoWeight;
    const wSum = wHtf + wMacro + wRisk + wIpo || 1;

    const htfContr = htf.htfScore; // numeric [-1, +1]
    const riskInput = isCrypto && !isTradOpen ? risk.cryptoLiveScore : risk.score;
    const riskContr = Math.max(-1, Math.min(1, riskInput * (isCrypto && !isTradOpen ? 1.0 : spec.riskBeta)));
    const ipoContr = Math.max(-1, Math.min(1, ipo.sentimentScore * effectiveIpoBeta));
    const macroContr = macroScore;
    const momentumContr = Math.max(-1, Math.min(1, (Number(changePct) || 0) / 1.5));

    const compositeRaw = (
      (htfContr * (wHtf / wSum)) +
      (macroContr * (wMacro / wSum)) +
      (riskContr * (wRisk / wSum)) +
      (ipoContr * (wIpo / wSum)) +
      (momentumContr * 0.10) +
      (rotationContr * 0.08)
    );
    const compositeScore = Math.max(-1.0, Math.min(1.0, Math.round(compositeRaw * 100) / 100));

    // Explicit Alignment Thresholds
    const ALIGN_THRESHOLD = Number(config && config.alignThreshold) > 0 ? Number(config.alignThreshold) : 0.20;
    const htfSign = htf.htfSign; // +1, 0, -1
    const compositeSign = compositeScore >= ALIGN_THRESHOLD ? 1 : compositeScore <= -ALIGN_THRESHOLD ? -1 : 0;
    const isAligned = htfSign !== 0 && compositeSign !== 0 && htfSign === compositeSign;

    // Conviction Score [0..98]: calibrated on aligned magnitude & cross-factor agreement (unaligned strictly <= 72%)
    const alignedStrength = isAligned
      ? (Math.abs(htfScoreSafe(htf.htfScore)) * 0.45 + Math.abs(compositeScore) * 0.55)
      : Math.abs(compositeScore) * 0.50;
    const extraConfluence = isAligned
      ? (((compositeSign * macroContr > 0.08) ? 3 : 0) + ((compositeSign * riskContr > 0.08) ? 3 : 0))
      : 0;
    let convictionScore = isAligned
      ? Math.min(98, Math.max(60, Math.round(62 + Math.min(1.0, alignedStrength / 0.65) * 30 + extraConfluence)))
      : Math.min(72, Math.max(25, Math.round(35 + Math.abs(compositeScore) * 45)));

    const candidateDir = compositeSign === 1 ? 'BUY' : compositeSign === -1 ? 'SELL' : null;
    const isCandidateBuy = candidateDir === 'BUY';
    const isCandidateSell = candidateDir === 'SELL';

    const fakeout = detectFakeout({
      macroSurprise,
      changePct,
      htf,
      currentPrice: px,
      keyLevels: { support: htf.support, resistance: htf.resistance, orderBlock: htf.orderBlock },
      assetKey,
      candidateDirection: candidateDir,
      allowCounterTrendCrypto: false
    });

    // 8. EXPLICIT QUALITY & ALIGNMENT GATES -> WAIT / NO TRADE when unaligned
    let isSignalLocked = false;
    let macroConflict = false;
    let signalDirection = null;
    let filterReason = null;

    if (htfSign === 0) {
      filterReason = `WAIT / NO TRADE: Struktur HTF netral / fase akumulasi (Skor HTF: ${htf.htfScore >= 0 ? '+' : ''}${htf.htfScore.toFixed(2)}, batas ±0.20).`;
    } else if (compositeSign === 0) {
      filterReason = `WAIT / NO TRADE: Skor Komposit Multi-Faktor masih netral (${compositeScore >= 0 ? '+' : ''}${compositeScore.toFixed(2)}, batas ±0.20). Faktor saling tarik-menarik.`;
    } else if (htfSign !== compositeSign) {
      const htfLbl = htfSign > 0 ? 'BULLISH' : 'BEARISH';
      const compLbl = compositeSign > 0 ? 'BULLISH' : 'BEARISH';
      filterReason = `WAIT / NO TRADE: Konflik Arah — HTF ${htfLbl} (${htf.htfScore >= 0 ? '+' : ''}${htf.htfScore.toFixed(2)}) bertentangan dengan Skor Komposit ${compLbl} (${compositeScore >= 0 ? '+' : ''}${compositeScore.toFixed(2)}).`;
    } else if (convictionScore < config.minConviction) {
      filterReason = `WAIT / NO TRADE: Conviction ${convictionScore}% di bawah ambang minimal (${config.minConviction}%).${macroConflict ? ' Konflik makro/HTF terdeteksi -> konflik dimitigasi (conviction dikurangi). Cek ulang faktor makro.' : ''}`;
    } else if (spike.isViolentSpike) {
      filterReason = `WAIT / NO TRADE (Filter Spike): Lonjakan impulsif abnormal (Z: ${spike.spikeZ}x ATR).`;
    } else if (fakeout.isFakeout) {
      filterReason = `WAIT / NO TRADE (Filter Fakeout): ${fakeout.reason}`;
    } else {
      isSignalLocked = true;
      signalDirection = candidateDir;
    }

    // Macro Conflict Resolution: HTF/Momentum aligned tapi faktor makro bertentangan kuat
    // -> kurangi conviction (jangan langsung blokir; biarkan gate menilai ulang ambang).
    if (isSignalLocked && signalDirection && Number.isFinite(macroContr)) {
      const macroOpposes = (signalDirection === 'BUY' && macroContr <= -0.30) || (signalDirection === 'SELL' && macroContr >= 0.30);
      if (macroOpposes) {
        macroConflict = true;
        convictionScore = Math.round(convictionScore * 0.75);
      }
    }

    function htfScoreSafe(v) { return Number.isFinite(v) ? v : 0; }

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

    // 9b. OUTCOME RESOLUTION (OPEN / TP1_HIT / TP2_HIT / SL_HIT / EXPIRED) — wujudkan
    // sinyal baru setelah lock lama sudah tercapai TP1/TP2, SL ditembus, atau TTL terlewat.
    let outcome = {
      status: 'NO_TRADE',
      hitLevel: null,
      hitPrice: null,
      direction: signalDirection || null,
      levels: null,
      note: 'Sinyal belum terkunci / tidak valid.'
    };
    if (isSignalLocked && signalDirection && levels) {
      outcome = evaluateLockedOutcome({
        levels,
        direction: signalDirection,
        currentPrice: px,
        isExpired: expiration ? expiration.isExpired : false
      });
    }

    // 10. Confluence Checklist for Transparency & Verification
    const confluenceChecklist = [
      {
        factor: 'Skor HTF (D1 50% / H4 30% / H1 20%)',
        status: `${htf.htfScore >= 0 ? '+' : ''}${htf.htfScore.toFixed(2)} ${htf.trend}`,
        passed: htfSign !== 0 && (isAligned || htfSign === compositeSign),
        note: `D1: ${htf.tfBreakdown.daily >= 0 ? '+' : ''}${htf.tfBreakdown.daily.toFixed(2)} | H4: ${htf.tfBreakdown.h4 >= 0 ? '+' : ''}${htf.tfBreakdown.h4.toFixed(2)} | H1: ${htf.tfBreakdown.h1 >= 0 ? '+' : ''}${htf.tfBreakdown.h1.toFixed(2)} · ${htf.zoneStatus}`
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
        factor: 'Faktor Makro / Yield / ETF / News',
        status: `${macroContr >= 0 ? '+' : ''}${macroContr.toFixed(2)} (${macroContr > 0.1 ? 'BULL' : macroContr < -0.1 ? 'BEAR' : 'NETRAL'})`,
        passed: isAligned ? (isCandidateBuy ? macroContr >= -0.05 : macroContr <= 0.05) : Math.abs(macroContr) >= 0.1,
        note: `Skor Makro: ${macroContr >= 0 ? '+' : ''}${macroContr.toFixed(2)} · News ${newsImpact.category} impact ${newsImpact.impact >= 0 ? '+' : ''}${newsImpact.impact.toFixed(2)}`
      },
      {
        factor: isCrypto && !isTradOpen ? 'Rezim Kripto Live 24/7' : 'Rezim Risk On/Off',
        status: isCrypto && !isTradOpen ? `${risk.cryptoRegimeLabel} (${riskInput >= 0 ? '+' : ''}${riskInput.toFixed(2)})` : `${risk.regime} (${riskInput >= 0 ? '+' : ''}${riskInput.toFixed(2)})`,
        passed: isAligned ? (isCandidateBuy ? riskContr >= -0.05 : riskContr <= 0.05) : true,
        note: isCrypto && !isTradOpen ? `Akhir pekan: memakai data live kripto & Fear/Greed (${risk.fearGreedScore}/100), bukan penutupan Jumat saham.` : risk.description
      },
      {
        factor: 'Katalis IPO Anthropic (Beta Dinamis)',
        status: ipoItem.decoupled ? `DECOUPLED (β=${effectiveIpoBeta.toFixed(2)})` : `${ipoItem.bias} (β=${effectiveIpoBeta.toFixed(2)})`,
        passed: !ipoItem.decoupled && (isAligned ? (isCandidateBuy ? ipoContr >= -0.05 : ipoContr <= 0.05) : true),
        note: ipoItem.explanation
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
        note: `BTC.D ${Number.isFinite(rotationInfo.btcD)?rotationInfo.btcD.toFixed(2)+'%':'n/a'} (${fmt(rotationInfo.btcD7dChange)} 7D), ETH.D ${Number.isFinite(rotationInfo.ethD)?rotationInfo.ethD.toFixed(2)+'%':'n/a'} (${fmt(rotationInfo.ethD7dChange)})`
      });
    }

    return {
      assetKey,
      assetName: spec.name,
      currentPrice: px,
      changePct,
      signalStatus: isSignalLocked ? (signalDirection === 'BUY' ? 'LOCKED_BUY' : 'LOCKED_SELL') : 'WAIT_NO_TRADE',
      signalDirection: isSignalLocked ? signalDirection : 'WAIT / NO TRADE',
      isLocked: isSignalLocked,
      compositeScore,
      compositeSign,
      htfSign,
      isAligned,
      compositeBreakdown: {
        htf: Math.round(htfContr * 100) / 100,
        macro: Math.round(macroContr * 100) / 100,
        risk: Math.round(riskContr * 100) / 100,
        ipo: Math.round(ipoContr * 100) / 100,
        momentum: Math.round(momentumContr * 100) / 100,
        weekendCryptoMode: isCrypto && !isTradOpen
      },
      convictionScore,
      convictionLabel: !isSignalLocked ? 'WAIT / NO TRADE' : convictionScore >= 90 ? 'ULTRA HIGH CONVICTION' : 'STRONG VALID SIGNAL',
      filterReason,
      levels,
      expiration,
      htf,
      spikeGuard: spike,
      fakeoutGuard: fakeout,
      riskRegime: risk,
      anthropicImpact: ipoItem,
      newsImpact,
      capitalRotation: rotationInfo,
      confluenceChecklist,
      executionRule: 'Aturan Ketat: Sinyal hanya terkunci jika Skor HTF & Skor Komposit searah dan keduanya melewati ±0.20.',
      outcome,
      outcomeStatus: outcome ? outcome.status : 'NO_TRADE',
      outcomeHitLevel: outcome ? outcome.hitLevel : null,
      outcomeNote: outcome ? outcome.note : null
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
    computeRollingBetaAndCorr,
    evaluateAnthropicIpoCatalyst,
    evaluateHtfStructure,
    computeAtr,
    detectPriceSpike,
    detectFakeout,
    getNewsImpactForAsset,
    evaluateLockedOutcome,
    generateCalibratedSignal
  };
});
