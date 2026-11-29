import warnings; warnings.filterwarnings('ignore')
import yfinance as yf
import pandas as pd

def fetch_ohlcv(symbol='BTC-USD', period='1y', interval='1d'):
    df = yf.download(symbol, period=period, interval=interval, progress=False)
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df = df.dropna().copy()
    if df.empty:
        raise ValueError(f'No data for {symbol}')
    return df

def latest_snapshot(symbol='BTC-USD'):
    d1 = fetch_ohlcv(symbol, period='2y', interval='1d')
    h1 = fetch_ohlcv(symbol, period='60d', interval='1h')
    last = float(d1['Close'].iloc[-1])
    prev = float(d1['Close'].iloc[-2])
    change_pct = (last - prev) / prev * 100
    return {'symbol': symbol, 'last': last, 'prev': prev, 'change_pct': change_pct, 'd1': d1, 'h1': h1}
