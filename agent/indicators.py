import numpy as np
import pandas as pd

def sma(s, n): return s.rolling(n).mean()
def ema(s, n): return s.ewm(span=n, adjust=False).mean()

def rsi(close, n=14):
    delta = close.diff()
    up = delta.clip(lower=0).rolling(n).mean()
    down = -delta.clip(upper=0).rolling(n).mean()
    rs = up / down.replace(0, np.nan)
    return 100 - (100 / (1 + rs))

def macd(close, fast=12, slow=26, signal=9):
    m = ema(close, fast) - ema(close, slow)
    sig = ema(m, signal)
    return m, sig, m - sig

def atr(df, n=14):
    h, l, c = df['High'], df['Low'], df['Close']
    prev_c = c.shift(1)
    tr = pd.concat([h-l, (h-prev_c).abs(), (l-prev_c).abs()], axis=1).max(axis=1)
    return tr.rolling(n).mean()

def htf_trend(df, last=None):
    close = df['Close']
    px = float(last if last is not None else close.iloc[-1])
    ma20 = float(sma(close, 20).iloc[-1])
    ma50 = float(sma(close, 50).iloc[-1])
    ma200 = float(sma(close, 200).iloc[-1]) if len(close) >= 200 else ma50
    score = 0
    if px > ma20: score += 1
    if ma20 > ma50: score += 1
    if ma50 > ma200: score += 1
    if px > ma50: score += 1
    if px < ma20: score -= 1
    if ma20 < ma50: score -= 1
    if ma50 < ma200: score -= 1
    if px < ma50: score -= 1
    # normalize to -1..1
    score = max(-1, min(1, score / 4))
    trend = 'BULLISH' if score >= 0.25 else 'BEARISH' if score <= -0.25 else 'NEUTRAL'
    return {'trend': trend, 'score': score, 'ma20': ma20, 'ma50': ma50, 'ma200': ma200, 'price': px}

def compute_features(snap):
    d1, h1 = snap['d1'], snap['h1']
    close = d1['Close']
    r = rsi(close).iloc[-1]
    m, sig, hist = macd(close)
    atr14 = atr(d1).iloc[-1]
    htf = htf_trend(d1, snap['last'])
    h1_close = h1['Close']
    h1_ma20 = float(sma(h1_close, 20).iloc[-1])
    h1_ma50 = float(sma(h1_close, 50).iloc[-1]) if len(h1_close) >= 50 else h1_ma20
    mom = (snap['last'] / float(close.iloc[-20]) - 1) * 100 if len(close) >= 20 else 0
    return {
        'rsi14': float(r) if pd.notna(r) else 50.0,
        'macd': float(m.iloc[-1]), 'macd_signal': float(sig.iloc[-1]), 'macd_hist': float(hist.iloc[-1]),
        'atr14': float(atr14) if pd.notna(atr14) else snap['last'] * 0.02,
        'htf': htf,
        'h1_ma20': h1_ma20, 'h1_ma50': h1_ma50,
        'momentum_20d_pct': float(mom),
    }
