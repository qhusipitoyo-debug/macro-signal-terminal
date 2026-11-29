import os, json, datetime, requests
from .indicators import compute_features
from .sentiment import normalize_sentiment

def _llm_reasoning(prompt):
    key = os.getenv('OPENROUTER_API_KEY')
    if not key:
        return None
    try:
        r = requests.post(
            os.getenv('OPENROUTER_BASE_URL', 'https://openrouter.ai/api/v1') + '/chat/completions',
            headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'},
            json={
                'model': os.getenv('OPENROUTER_MODEL', 'nvidia/nemotron-3-super-120b-a12b:free'),
                'messages': [{'role': 'user', 'content': prompt}],
                'temperature': 0.2,
            }, timeout=60)
        r.raise_for_status()
        return r.json()['choices'][0]['message']['content']
    except Exception as e:
        return f'LLM_ERROR: {e}'

def analyze(snap, fng):
    f = compute_features(snap)
    sent = normalize_sentiment(fng['score'])
    htf_score = f['htf']['score']
    rsi14 = f['rsi14']
    macd_hist = f['macd_hist']
    mom = f['momentum_20d_pct']
    price = snap['last']
    atr14 = f['atr14']

    # composite score -1..1
    trend_s = htf_score
    sent_s = sent * 0.6  # sentiment matters but not alone
    macd_s = 0.2 if macd_hist > 0 else -0.2 if macd_hist < 0 else 0
    rsi_s = -0.2 if rsi14 > 70 else 0.2 if rsi14 < 30 else 0
    mom_s = max(-1, min(1, mom / 10)) * 0.2
    composite = max(-1, min(1, trend_s * 0.45 + sent_s + macd_s + rsi_s + mom_s))

    if composite >= 0.20:
        bias = 'BUY'
    elif composite <= -0.20:
        bias = 'SELL'
    else:
        bias = 'WAIT'

    confidence = int(min(95, max(20, 50 + abs(composite) * 45)))
    if bias == 'WAIT':
        confidence = int(min(confidence, 60))

    # ATR-based levels
    if bias == 'BUY':
        entry = round(price - atr14 * 0.5, 2)
        sl = round(entry - atr14 * 1.8, 2)
        tp1 = round(entry + (entry - sl) * 1.5, 2)
        tp2 = round(entry + (entry - sl) * 3.0, 2)
    elif bias == 'SELL':
        entry = round(price + atr14 * 0.5, 2)
        sl = round(entry + atr14 * 1.8, 2)
        tp1 = round(entry - (sl - entry) * 1.5, 2)
        tp2 = round(entry - (sl - entry) * 3.0, 2)
    else:
        entry = round(price, 2); sl = None; tp1 = None; tp2 = None

    reasons = []
    reasons.append(f"HTF {f['htf']['trend']} (score {htf_score:+.2f}, MA20={f['htf']['ma20']:.2f}, MA50={f['htf']['ma50']:.2f})")
    reasons.append(f"Sentimen {fng['classification']} ({fng['score']}/100)")
    reasons.append(f"RSI14={rsi14:.1f}, MACD hist={macd_hist:.4f}, momentum 20D={mom:.2f}%")
    reasons.append(f"Composite={composite:+.2f} => {bias}")
    if bias == 'WAIT':
        reasons.append("Sinyal tidak tegas; tunggu konfluensi lebih kuat.")

    invalid = 'Tutup/invalid jika harga menembus SL atau HTF berbalik arah.'
    sig = {
        'symbol': snap['symbol'], 'timestamp': datetime.datetime.utcnow().isoformat() + 'Z',
        'price': round(price, 2), 'change_pct_24h': round(snap['change_pct'], 2),
        'bias': bias, 'confidence': confidence, 'composite': round(composite, 3),
        'entry': entry, 'sl': sl, 'tp1': tp1, 'tp2': tp2, 'rrr': '1:3.0' if bias != 'WAIT' else None,
        'sentiment': fng, 'features': {
            'htf': f['htf']['trend'], 'htf_score': htf_score, 'rsi14': round(rsi14,2),
            'macd_hist': round(macd_hist,6), 'momentum_20d_pct': round(mom,2), 'atr14': round(atr14,4)
        },
        'reasoning': reasons, 'invalid_if': invalid
    }

    prompt = f"Analyze this market snapshot and respond with short risk-aware commentary.\n{json.dumps(sig, indent=2)}"
    llm = _llm_reasoning(prompt)
    sig['llm_commentary'] = llm
    return sig
