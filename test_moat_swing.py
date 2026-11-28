import json

with open('cached_daily.json', 'r') as f:
    daily_data = json.load(f)

# High Quality Moat Leaders Universe from AdvikSSS.gs
MOAT_LEADERS = {
    'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY', 'BHARTIARTL', 'ITC', 'LT', 'SBIN',
    'HAL', 'BEL', 'TITAN', 'BAJAJ-AUTO', 'MARUTI', 'CHOLAFIN', 'TRENT', 'POLYCAB', 'SUNPHARMA', 'NTPC'
}

from run_nse_swing_backtest import calculate_ema, calculate_atr
from collections import defaultdict

candidates_by_date = defaultdict(list)
for sym in MOAT_LEADERS:
    if sym not in daily_data: continue
    bars = daily_data[sym]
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
        if ret_60d < 6.0: continue
        past_high_52w = max(bars[k]['h'] for k in range(max(0, i - 250), i))
        dist_52w = ((past_high_52w - b['c']) / past_high_52w) * 100
        if dist_52w > 10.0: continue
        past_vols = [bars[k]['v'] for k in range(i - 20, i)]
        adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
        vol_ratio = b['v'] / adv20 if adv20 > 0 else 1.0
        if vol_ratio < 1.25: continue
        candle_range = b['h'] - b['l']
        closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
        if not (b['c'] > b['o'] and closing_pos >= 0.65): continue
        
        score = 70
        if ret_60d >= 15.0: score += 10
        if dist_52w <= 4.0: score += 12
        if vol_ratio >= 1.6: score += 10
        if closing_pos >= 0.75: score += 8
        
        swing_low_3d = min(bars[k]['l'] for k in range(i - 2, i + 1))
        sl = swing_low_3d - (1.0 * atr)
        risk = b['c'] - sl
        if risk <= b['c'] * 0.018 or risk > b['c'] * 0.055: continue
        
        candidates_by_date[b['date']].append({
            'sym': sym, 'date': b['date'], 'bar_idx': i, 'bars': bars, 'ema21': ema21,
            'score': score, 'entry': b['c'], 'sl': sl, 'risk': risk
        })

print("=" * 80)
print("🏆 MOAT LEADERS SWING TRADING AUDIT (ADVIKSSS.GS CONFLUENCE)")
print("=" * 80)

for t1_mult in [0.8, 1.0, 1.2]:
    executed = []
    active_stocks = {}
    dates = sorted(candidates_by_date.keys())
    for d in dates:
        to_clear = [s for s, end_idx in active_stocks.items() if candidates_by_date[d][0]['bar_idx'] > end_idx]
        for s in to_clear: del active_stocks[s]
        cands = sorted(candidates_by_date[d], key=lambda x: x['score'], reverse=True)
        avail = [c for c in cands if c['sym'] not in active_stocks][:2]
        for cand in avail:
            entry, sl, risk, bars, ema21, i = cand['entry'], cand['sl'], cand['risk'], cand['bars'], cand['ema21'], cand['bar_idx']
            t1 = entry + (risk * t1_mult)
            t2 = entry + (risk * 2.2)
            exit_price, curr_sl, t1_hit, max_forward = entry, sl, False, min(len(bars), i + 20)
            for f_idx in range(i + 1, max_forward):
                fb, f_e21 = bars[f_idx], ema21[f_idx]
                if not t1_hit and fb['h'] >= (entry + 0.60 * risk):
                    curr_sl = max(curr_sl, entry + 0.1 * risk)
                if fb['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    curr_sl = max(curr_sl, entry + 0.3 * risk)
                if t1_hit and f_e21 is not None:
                    curr_sl = max(curr_sl, f_e21 * 0.995)
                if fb['l'] <= curr_sl:
                    exit_price = curr_sl
                    active_stocks[cand['sym']] = f_idx
                    break
                if fb['h'] >= t2:
                    exit_price = t2
                    active_stocks[cand['sym']] = f_idx
                    break
                if f_idx == max_forward - 1:
                    exit_price = fb['c']
                    active_stocks[cand['sym']] = f_idx
            if t1_hit:
                realized_r = (0.70 * t1_mult) + (0.30 * ((exit_price - entry) / risk))
            else:
                realized_r = (exit_price - entry) / risk
            is_win = (t1_hit or realized_r >= 0.08)
            executed.append({'sym': cand['sym'], 'date': cand['date'], 'realized_r': realized_r, 'is_win': is_win})
            
    tot = len(executed)
    wins = [t for t in executed if t['is_win']]
    wr = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['realized_r'] for t in wins)
    loss_r = abs(sum(t['realized_r'] for t in executed if not t['is_win'])) or 1.0
    pf = gain_r / loss_r
    net_r = sum(t['realized_r'] for t in executed)
    print(f"Moat Swing T1={t1_mult}R --> Total: {tot:>2} | Wins: {len(wins):>2} | Win Rate: {wr:>5.1f}% | PF: {pf:>4.2f}x | Net R: {net_r:>+5.1f}R")
