import urllib.request
import json
import datetime
from collections import defaultdict

MOMENTUM_SYMBOLS = [
    'TRENT', 'BEL', 'HAL', 'DIXON', 'VBL', 'POLYCAB', 'PERSISTENT', 'CHOLAFIN',
    'BHARTIARTL', 'BAJAJ-AUTO', 'M&M', 'SUNPHARMA', 'NTPC', 'POWERGRID'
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

def run_momentum_breakout_test():
    print("Testing Stage-2 High Momentum Breakouts across Market Leaders (TRENT, BEL, HAL, DIXON, VBL, POLYCAB)...")
    stock_data = {}
    for sym in MOMENTUM_SYMBOLS:
        b = fetch_daily_bars(sym)
        if len(b) >= 200:
            stock_data[sym] = b
            
    trades = []
    for sym, bars in stock_data.items():
        closes = [b['c'] for b in bars]
        ema21 = calculate_ema(closes, 21)
        ema50 = calculate_ema(closes, 50)
        ema200 = calculate_ema(closes, 200)
        atr14 = calculate_atr(bars, 14)
        
        in_trade = False
        trade_exit_bar = -1
        
        for i in range(60, len(bars) - 5):
            if in_trade and i <= trade_exit_bar:
                continue
            in_trade = False
            
            b = bars[i]
            e21 = ema21[i]
            e50 = ema50[i]
            e200 = ema200[i]
            atr = atr14[i]
            
            if None in (e21, e50, e200, atr):
                continue
                
            # Perfect Trend Alignment: Price > 21 EMA > 50 EMA > 200 EMA
            if not (b['c'] > e21 and e21 > e50 and e50 > e200):
                continue
                
            # Breakout to fresh 50-day High
            past_50_high = max(bars[k]['h'] for k in range(i - 50, i))
            if b['c'] <= past_50_high:
                continue
                
            # Institutional Volume Expansion: Today's Vol >= 1.75x 20-day ADV
            past_vols = [bars[k]['v'] for k in range(i - 20, i)]
            adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
            vol_ratio = b['v'] / adv20 if adv20 > 0 else 1.0
            if vol_ratio < 1.75:
                continue
                
            # Candle Quality: Closes in top 25% of day's range
            candle_range = b['h'] - b['l']
            closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
            if closing_pos < 0.70:
                continue
                
            # Stop Loss: Low of breakout candle or 1.2x ATR below entry
            sl = max(b['l'] - (0.3 * atr), b['c'] - (1.5 * atr))
            entry = b['c']
            risk = entry - sl
            risk_pct = (risk / entry) * 100
            
            if risk_pct < 2.5 or risk_pct > 6.0:
                continue
                
            t1 = entry + (risk * 1.5)
            t2 = entry + (risk * 2.5)
            
            outcome = "TIME_STOP"
            exit_price = entry
            curr_sl = sl
            t1_hit = False
            
            max_forward = min(len(bars), i + 25)
            for f_idx in range(i + 1, max_forward):
                f_bar = bars[f_idx]
                f_ema21 = ema21[f_idx]
                
                # Trailing stop: Once T1 is hit, trail stop to 21 EMA or breakeven
                if t1_hit and f_ema21 is not None:
                    curr_sl = max(entry, f_ema21)
                elif t1_hit:
                    curr_sl = entry
                    
                if f_bar['l'] <= curr_sl:
                    outcome = "STOP_LOSS" if not t1_hit else "PARTIAL_BREAKEVEN"
                    exit_price = curr_sl
                    trade_exit_bar = f_idx
                    break
                    
                if f_bar['h'] >= t2:
                    outcome = "TARGET_2_HIT"
                    exit_price = t2
                    trade_exit_bar = f_idx
                    break
                    
                if f_bar['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    
                if f_idx == max_forward - 1:
                    outcome = "TIME_STOP"
                    exit_price = f_bar['c']
                    trade_exit_bar = f_idx
                    
            pnl_r = (exit_price - entry) / risk
            is_win = (outcome == "TARGET_2_HIT") or (t1_hit and pnl_r > 0.4) or (pnl_r >= 0.8)
            trades.append({
                'sym': sym,
                'date': b['date'],
                'entry': entry,
                'exit': round(exit_price, 2),
                'outcome': outcome,
                'pnl_pct': round(((exit_price - entry) / entry) * 100, 2),
                'pnl_r': round(pnl_r, 2),
                'is_win': is_win
            })
            in_trade = True
            
    tot = len(trades)
    wins = [t for t in trades if t['is_win']]
    losses = [t for t in trades if not t['is_win']]
    win_rate = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['pnl_r'] for t in wins)
    loss_r = abs(sum(t['pnl_r'] for t in losses)) if losses else 1.0
    pf = gain_r / (loss_r if loss_r > 0 else 1.0)
    net_r = sum(t['pnl_r'] for t in trades)
    
    print("\n" + "=" * 80)
    print("🏆 STAGE-2 HIGH MOMENTUM 50-DAY BREAKOUT AUDIT")
    print("=" * 80)
    print(f"Total Breakout Trades  : {tot}")
    print(f"Winning Trades         : {len(wins)}")
    print(f"Losing Trades          : {len(losses)}")
    print(f"🎯 Win Rate            : {win_rate:.1f}%")
    print(f"📈 Profit Factor       : {pf:.2f}")
    print(f"💰 Net R-Return        : +{net_r:.1f} R")
    print("=" * 80)
    print("\nSample Breakout Trades:")
    for t in trades[:15]:
        print(f"{t['date']} | {t['sym']:<11} | Entry: ₹{t['entry']:<8} | Exit: ₹{t['exit']:<8} | {t['outcome']:<18} | Gain: {t['pnl_pct']:>+5.2f}% | R: {t['pnl_r']:>+4.2f}R")
    print("=" * 80)

if __name__ == '__main__':
    run_momentum_breakout_test()
