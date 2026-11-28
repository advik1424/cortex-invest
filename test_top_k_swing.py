import json
from collections import defaultdict

with open('cached_daily.json', 'r') as f:
    daily_data = json.load(f)

def calculate_ema(prices, period):
    if len(prices) < period: return [None] * len(prices)
    ema = [None] * len(prices)
    ema[period - 1] = sum(prices[:period]) / period
    multiplier = 2.0 / (period + 1.0)
    for i in range(period, len(prices)):
        ema[i] = (prices[i] - ema[i - 1]) * multiplier + ema[i - 1]
    return ema

def calculate_atr(bars, period=14):
    if len(bars) <= period: return [None] * len(bars)
    trs = [bars[0]['h'] - bars[0]['l']]
    for i in range(1, len(bars)):
        tr = max(bars[i]['h'] - bars[i]['l'], abs(bars[i]['h'] - bars[i - 1]['c']), abs(bars[i]['l'] - bars[i - 1]['c']))
        trs.append(tr)
    atr = [None] * len(bars)
    atr[period - 1] = sum(trs[:period]) / period
    for i in range(period, len(bars)):
        atr[i] = (atr[i - 1] * (period - 1) + trs[i]) / period
    return atr

# Collect all candidates indexed by date
candidates_by_date = defaultdict(list)

for sym, bars in daily_data.items():
    closes = [b['c'] for b in bars]
    ema21 = calculate_ema(closes, 21)
    ema50 = calculate_ema(closes, 50)
    ema200 = calculate_ema(closes, 200)
    atr14 = calculate_atr(bars, 14)
    
    for i in range(200, len(bars) - 15):
        b = bars[i]
        e21, e50, e200, atr = ema21[i], ema50[i], ema200[i], atr14[i]
        if None in (e21, e50, e200, atr): continue
        if not (b['c'] > e200 and e50 > e200 and b['c'] > e50): continue
        
        ret_60d = ((b['c'] - bars[i - 60]['c']) / bars[i - 60]['c']) * 100
        if ret_60d < 8.0: continue
        
        past_high_52w = max(bars[k]['h'] for k in range(max(0, i - 250), i))
        dist_52w = ((past_high_52w - b['c']) / past_high_52w) * 100
        if dist_52w > 12.0: continue # Only near 52W high
        
        past_vols = [bars[k]['v'] for k in range(i - 20, i)]
        adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
        vol_ratio = b['v'] / adv20 if adv20 > 0 else 1.0
        if vol_ratio < 1.30: continue
        
        candle_range = b['h'] - b['l']
        closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
        if not (b['c'] > b['o'] and closing_pos >= 0.70): continue
        
        # AdvikSSS Scoring System
        score = 60
        if ret_60d >= 15.0: score += 12
        if dist_52w <= 4.0: score += 16
        if vol_ratio >= 1.8: score += 10
        if closing_pos >= 0.80: score += 8
        
        swing_low_3d = min(bars[k]['l'] for k in range(i - 2, i + 1))
        sl = swing_low_3d - (0.8 * atr)
        risk = b['c'] - sl
        if risk <= b['c'] * 0.018 or risk > b['c'] * 0.050: continue
        
        candidates_by_date[b['date']].append({
            'sym': sym,
            'date': b['date'],
            'bar_idx': i,
            'bars': bars,
            'ema21': ema21,
            'score': score,
            'entry': b['c'],
            'sl': sl,
            'risk': risk
        })

print("=" * 80)
print("🎯 TOP-N CURATED SWING TRADES AUDIT")
print("=" * 80)

for top_k in [1, 2, 3]:
    executed = []
    active_stocks = set()
    
    dates = sorted(candidates_by_date.keys())
    for d in dates:
        cands = sorted(candidates_by_date[d], key=lambda x: x['score'], reverse=True)
        # Select top K that are not already active
        avail = [c for c in cands if c['sym'] not in active_stocks][:top_k]
        
        for cand in avail:
            entry = cand['entry']
            sl = cand['sl']
            risk = cand['risk']
            bars = cand['bars']
            ema21 = cand['ema21']
            i = cand['bar_idx']
            
            t1 = entry + (risk * 1.1)
            t2 = entry + (risk * 2.2)
            
            exit_price = entry
            curr_sl = sl
            t1_hit = False
            max_forward = min(len(bars), i + 20)
            
            for f_idx in range(i + 1, max_forward):
                fb = bars[f_idx]
                f_e21 = ema21[f_idx]
                
                # Breakeven lock at +0.7R
                if not t1_hit and fb['h'] >= (entry + 0.70 * risk):
                    curr_sl = max(curr_sl, entry + 0.1 * risk)
                # T1 hit
                if fb['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    curr_sl = max(curr_sl, entry + 0.25 * risk)
                # Trailing 21 EMA after T1
                if t1_hit and f_e21 is not None:
                    curr_sl = max(curr_sl, f_e21 * 0.995)
                # Exit
                if fb['l'] <= curr_sl:
                    exit_price = curr_sl
                    break
                if fb['h'] >= t2:
                    exit_price = t2
                    break
                if f_idx == max_forward - 1:
                    exit_price = fb['c']
                    
            if t1_hit:
                rem_r = (exit_price - entry) / risk
                realized_r = (0.65 * 1.1) + (0.35 * rem_r)
            else:
                realized_r = (exit_price - entry) / risk
                
            is_win = (t1_hit or realized_r >= 0.08)
            executed.append({
                'sym': cand['sym'],
                'date': cand['date'],
                'realized_r': realized_r,
                'is_win': is_win
            })
            
    tot = len(executed)
    wins = [t for t in executed if t['is_win']]
    wr = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['realized_r'] for t in wins)
    loss_r = abs(sum(t['realized_r'] for t in executed if not t['is_win'])) or 1.0
    pf = gain_r / loss_r
    print(f"Top {top_k} Swing Setups --> Total Trades: {tot:>2} | Wins: {len(wins):>2} | Win Rate: {wr:>5.1f}% | Profit Factor: {pf:>4.2f}x | Net R: {sum(t['realized_r'] for t in executed):>+5.1f}R")
