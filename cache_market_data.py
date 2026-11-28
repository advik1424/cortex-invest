import urllib.request
import json
import datetime
from collections import defaultdict

SYMBOLS = [
    'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY', 'BHARTIARTL', 'ITC', 'LT', 'SBIN', 'HINDUNILVR',
    'BAJFINANCE', 'KOTAKBANK', 'MARUTI', 'TITAN', 'AXISBANK', 'SUNPHARMA', 'NTPC', 'POWERGRID', 'ULTRACEMCO',
    'M&M', 'TATASTEEL', 'COALINDIA', 'HAL', 'BEL', 'BAJAJ-AUTO', 'CHOLAFIN', 'HDFCLIFE', 'DIVISLAB', 'TRENT',
    'VBL', 'POLYCAB', 'DIXON', 'PERSISTENT', 'APOLLOHOSP', 'BSE'
]

def fetch_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            return json.loads(resp.read().decode())
    except Exception:
        return None

print("Caching daily and 5m market data...")
daily_data = {}
for sym in SYMBOLS:
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}.NS?interval=1d&range=2y"
    d = fetch_json(url)
    if d and d.get('chart', {}).get('result'):
        res = d['chart']['result'][0]
        q = res['indicators']['quote'][0]
        ts = res.get('timestamp', [])
        opens, highs, lows, closes, volumes = q.get('open', []), q.get('high', []), q.get('low', []), q.get('close', []), q.get('volume', [])
        bars = []
        for k in range(len(ts)):
            if None not in (opens[k], highs[k], lows[k], closes[k]):
                dt = datetime.datetime.fromtimestamp(ts[k], datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
                bars.append({
                    'date': dt.strftime('%Y-%m-%d'),
                    't': ts[k],
                    'o': round(opens[k], 2), 'h': round(highs[k], 2),
                    'l': round(lows[k], 2), 'c': round(closes[k], 2),
                    'v': volumes[k] or 0
                })
        if len(bars) >= 200:
            daily_data[sym] = bars

with open('cached_daily.json', 'w') as f:
    json.dump(daily_data, f)
print(f"Cached {len(daily_data)} stocks daily data.")

five_m_data = {}
for sym in SYMBOLS:
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}.NS?interval=5m&range=5d"
    d = fetch_json(url)
    if d and d.get('chart', {}).get('result'):
        res = d['chart']['result'][0]
        q = res['indicators']['quote'][0]
        ts = res.get('timestamp', [])
        opens, highs, lows, closes, volumes = q.get('open', []), q.get('high', []), q.get('low', []), q.get('close', []), q.get('volume', [])
        day_bars = defaultdict(list)
        for k in range(len(ts)):
            if None not in (opens[k], highs[k], lows[k], closes[k]):
                dt = datetime.datetime.fromtimestamp(ts[k], datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
                date_str = dt.strftime('%Y-%m-%d')
                time_str = dt.strftime('%H:%M')
                day_bars[date_str].append({
                    't': ts[k], 'date': date_str, 'time': time_str,
                    'time_num': int(time_str.replace(':', '')),
                    'o': round(opens[k], 2), 'h': round(highs[k], 2),
                    'l': round(lows[k], 2), 'c': round(closes[k], 2),
                    'v': volumes[k] or 0
                })
        if day_bars:
            five_m_data[sym] = dict(day_bars)

with open('cached_5m.json', 'w') as f:
    json.dump(five_m_data, f)
print(f"Cached {len(five_m_data)} stocks 5m data.")
