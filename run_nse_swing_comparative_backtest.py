import urllib.request
import json
import datetime
from collections import defaultdict
import math

SYMBOLS = [
    'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY', 'BHARTIARTL', 'ITC', 'LT', 'SBIN', 'HINDUNILVR',
    'BAJFINANCE', 'KOTAKBANK', 'MARUTI', 'TITAN', 'AXISBANK', 'SUNPHARMA', 'NTPC', 'POWERGRID', 'TMCV', 'ULTRACEMCO',
    'M&M', 'TATASTEEL', 'COALINDIA', 'HAL', 'BEL', 'BAJAJ-AUTO', 'CHOLAFIN', 'HDFCLIFE', 'DIVISLAB', 'TRENT',
    'VBL', 'POLYCAB', 'DIXON', 'PERSISTENT', 'APOLLOHOSP'
]

def fetch_daily_bars(sym):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}.NS?interval=1d&range=2y"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode())
            res = data['chart']['result'][0]
            q = res['indicators']['quote'][0]
            ts = res.get('timestamp', [])
            opens = q.get('open', [])
            highs = q.get('high', [])
            lows = q.get('low', [])
            closes = q.get('close', [])
            volumes = q.get('volume', [])
            
            bars = []
            for k in range(len(ts)):
                if opens[k] is not None and closes[k] is not None and highs[k] is not None and lows[k] is not None:
                    dt = datetime.datetime.fromtimestamp(ts[k], datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
                    bars.append({
                        'date': dt.strftime('%Y-%m-%d'),
                        't': ts[k],
                        'o': round(opens[k], 2),
                        'h': round(highs[k], 2),
                        'l': round(lows[k], 2),
                        'c': round(closes[k], 2),
                        'v': volumes[k] or 0
                    })
            return bars
    except Exception as e:
        return []

def calculate_ema(prices, period):
    if len(prices) < period:
        return [None] * len(prices)
    ema = [None] * len(prices)
    sma = sum(prices[:period]) / period
    ema[period - 1] = sma
    multiplier = 2.0 / (period + 1.0)
    for i in range(period, len(prices)):
        ema[i] = (prices[i] - ema[i - 1]) * multiplier + ema[i - 1]
    return ema

def calculate_rsi(prices, period=14):
    if len(prices) <= period:
        return [None] * len(prices)
    rsi = [None] * len(prices)
    gains = []
    losses = []
    for i in range(1, len(prices)):
        change = prices[i] - prices[i - 1]
        gains.append(max(0.0, change))
        losses.append(max(0.0, -change))
    
    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period
    rsi[period] = 100.0 if avg_loss == 0 else 100.0 - (100.0 / (1.0 + (avg_gain / avg_loss)))
        
    for i in range(period + 1, len(prices)):
        idx = i - 1
        avg_gain = (avg_gain * (period - 1) + gains[idx]) / period
        avg_loss = (avg_loss * (period - 1) + losses[idx]) / period
        rsi[i] = 100.0 if avg_loss == 0 else 100.0 - (100.0 / (1.0 + (avg_gain / avg_loss)))
    return rsi

def calculate_atr(bars, period=14):
    if len(bars) <= period:
        return [None] * len(bars)
    trs = [bars[0]['h'] - bars[0]['l']]
    for i in range(1, len(bars)):
        tr = max(
            bars[i]['h'] - bars[i]['l'],
            abs(bars[i]['h'] - bars[i - 1]['c']),
            abs(bars[i]['l'] - bars[i - 1]['c'])
        )
        trs.append(tr)
    atr = [None] * len(bars)
    atr[period - 1] = sum(trs[:period]) / period
    for i in range(period, len(bars)):
        atr[i] = (atr[i - 1] * (period - 1) + trs[i]) / period
    return atr

def run_comparative_swing():
    print("Fetching 2-Year daily data for 35 benchmark NSE symbols...")
    stock_data = {}
    for sym in SYMBOLS:
        b = fetch_daily_bars(sym)
        if len(b) >= 220:
            stock_data[sym] = b
            
    print(f"Loaded {len(stock_data)} valid stocks. Running 3 institutional swing modes...\n")
    
    modes = [
        {
            "name": "Mode 1: Tight Noise Stop (Raw Pullback)",
            "atr_buffer": 0.4,
            "min_vol_expansion": 1.0,
            "require_vcp": False,
            "trail_ema": False,
            "risk_cap": 7.0
        },
        {
            "name": "Mode 2: Structural Swing Low Stop (1.0x ATR + VCP Drying Volume)",
            "atr_buffer": 1.0,
            "min_vol_expansion": 1.3,
            "require_vcp": True,
            "trail_ema": False,
            "risk_cap": 6.0
        },
        {
            "name": "Mode 3: Elite Institutional (Relative Strength + 21-EMA Trailing + VCP)",
            "atr_buffer": 1.1,
            "min_vol_expansion": 1.4,
            "require_vcp": True,
            "trail_ema": True,
            "risk_cap": 5.5
        }
    ]
    
    for mode in modes:
        all_trades = []
        for sym, bars in stock_data.items():
            closes = [b['c'] for b in bars]
            ema21 = calculate_ema(closes, 21)
            ema50 = calculate_ema(closes, 50)
            ema200 = calculate_ema(closes, 200)
            rsi14 = calculate_rsi(closes, 14)
            atr14 = calculate_atr(bars, 14)
            
            in_trade = False
            trade_exit_bar = -1
            
            for i in range(200, len(bars) - 5):
                if in_trade and i <= trade_exit_bar:
                    continue
                in_trade = False
                
                b = bars[i]
                prev_b = bars[i - 1]
                e21 = ema21[i]
                e50 = ema50[i]
                e200 = ema200[i]
                rsi = rsi14[i]
                atr = atr14[i]
                
                if None in (e21, e50, e200, rsi, atr):
                    continue
                    
                # Primary Trend Qualification: Price > 200 EMA & 21 EMA > 50 EMA & Price > 50 EMA
                if not (b['c'] > e200 and e21 > e50 and b['c'] > e50):
                    continue
                    
                # 3-Month Momentum / Relative Strength check
                return_60d = ((b['c'] - bars[i - 60]['c']) / bars[i - 60]['c']) * 100
                if mode["trail_ema"] and return_60d < 6.0:
                    continue # Filter out lagging stocks with weak relative strength!
                    
                past_vols = [bars[k]['v'] for k in range(i - 20, i)]
                adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
                vol_ratio = b['v'] / adv20 if adv20 > 0 else 1.0
                
                # VCP check: Did volume dry up on the pullback days prior to today?
                if mode["require_vcp"]:
                    pullback_vols = [bars[k]['v'] for k in range(i - 3, i)]
                    avg_pullback_vol = sum(pullback_vols) / 3.0
                    if avg_pullback_vol > adv20 * 1.15:
                        continue # Skip if heavy distribution on pullback
                        
                if vol_ratio < mode["min_vol_expansion"]:
                    continue
                    
                candle_range = b['h'] - b['l']
                closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
                is_bullish_close = b['c'] > b['o'] and closing_pos >= 0.60
                
                if not is_bullish_close:
                    continue
                    
                # 21-EMA Pullback Reversal Setup
                tested_21 = (b['l'] <= e21 * 1.012) and (b['c'] >= e21 * 0.998)
                if not tested_21 or not (48 <= rsi <= 66):
                    continue
                    
                # Stop Loss: Below structural swing low of past 3 bars minus ATR buffer
                swing_low_3d = min(bars[k]['l'] for k in range(i - 2, i + 1))
                sl = swing_low_3d - (mode["atr_buffer"] * atr)
                entry = b['c']
                risk = entry - sl
                risk_pct = (risk / entry) * 100
                
                if risk_pct < 2.0 or risk_pct > mode["risk_cap"]:
                    continue
                    
                t1 = entry + (risk * 1.5)
                t2 = entry + (risk * 2.5)
                
                outcome = "TIME_STOP"
                exit_price = entry
                exit_date = b['date']
                curr_sl = sl
                t1_hit = False
                
                max_forward = min(len(bars), i + 25)
                for f_idx in range(i + 1, max_forward):
                    f_bar = bars[f_idx]
                    f_ema21 = ema21[f_idx]
                    
                    # Trailing Stop: If T1 is hit, trail stop to breakeven or 21 EMA
                    if mode["trail_ema"] and t1_hit and f_ema21 is not None:
                        curr_sl = max(entry, f_ema21 * 0.995)
                    elif t1_hit:
                        curr_sl = entry
                        
                    if f_bar['l'] <= curr_sl:
                        outcome = "STOP_LOSS" if not t1_hit else "PARTIAL_BREAKEVEN"
                        exit_price = curr_sl
                        exit_date = f_bar['date']
                        trade_exit_bar = f_idx
                        break
                        
                    if f_bar['h'] >= t2:
                        outcome = "TARGET_2_HIT"
                        exit_price = t2
                        exit_date = f_bar['date']
                        trade_exit_bar = f_idx
                        break
                        
                    if f_bar['h'] >= t1 and not t1_hit:
                        t1_hit = True
                        
                    if f_idx == max_forward - 1:
                        outcome = "TIME_STOP"
                        exit_price = f_bar['c']
                        exit_date = f_bar['date']
                        trade_exit_bar = f_idx
                        
                pnl_r = (exit_price - entry) / risk
                is_win = (outcome == "TARGET_2_HIT") or (t1_hit and pnl_r > 0.3) or (pnl_r >= 0.8)
                
                all_trades.append({
                    'sym': sym,
                    'date': b['date'],
                    'entry': entry,
                    'exit': exit_price,
                    'pnl_r': pnl_r,
                    'is_win': is_win,
                    'outcome': outcome
                })
                in_trade = True
                
        tot = len(all_trades)
        wins = [t for t in all_trades if t['is_win']]
        losses = [t for t in all_trades if not t['is_win']]
        win_rate = (len(wins) / tot * 100) if tot > 0 else 0
        gain_r = sum(t['pnl_r'] for t in wins)
        loss_r = abs(sum(t['pnl_r'] for t in losses)) if losses else 1.0
        pf = gain_r / (loss_r if loss_r > 0 else 1.0)
        net_r = sum(t['pnl_r'] for t in all_trades)
        
        print("=" * 80)
        print(f"📊 {mode['name']}")
        print(f"Total Trades: {tot} | Wins: {len(wins)} | Losses: {len(losses)}")
        print(f"🎯 Win Rate: {win_rate:.1f}% | Profit Factor: {pf:.2f} | Net Profit: +{net_r:.1f} R")
        print("=" * 80)

if __name__ == '__main__':
    run_comparative_swing()
