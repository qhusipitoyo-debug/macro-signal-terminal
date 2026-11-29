import requests

def fetch_fear_greed():
    """Alternative.me Fear & Greed Index (free, no key). 0=fear,100=greed."""
    try:
        r = requests.get('https://api.alternative.me/fng/', params={'limit': 1, 'format': 'json'}, timeout=15)
        r.raise_for_status()
        d = r.json()['data'][0]
        return {'score': int(d['value']), 'classification': d['value_classification'], 'timestamp': d['timestamp'], 'source': 'alternative.me'}
    except Exception as e:
        return {'score': 50, 'classification': 'Neutral', 'timestamp': None, 'source': 'fallback', 'error': str(e)}

def normalize_sentiment(fng_score):
    # -1 extreme fear, +1 extreme greed
    return (fng_score - 50) / 50
