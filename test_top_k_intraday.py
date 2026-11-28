import json
import os
from collections import defaultdict

with open('cached_5m.json', 'r') as f:
    five_m_data = json.load(f)

# Collect all potential candidate setups across all stocks and days
candidate_trades_by_day = defaultdict(list)

for sym, day_bars in five_m_data.items():
    dates = sorted(day_bars.keys())
    if len(dates) < 2:
        continue
        
    for d_idx in range(1, len(dates)):
        curr_date = dates[d_idx]
        prev_bars = day_bars[dates[d_idx - 1]]
        curr_bars = day_bars[curr_date]
        if len(prev_bars) < 10 or len(curr_bars) < 15:
            continue
            
        pdh = max(b['h'] for b in prev_bars)
        pdl = min(b['l'] for b in prev_bars)
        pdc = prev_bars[-1]['c']
        p = (pdh + pdl + pdc) / 3.0
        bc = (pdh + pdl) / 2.0
        tc = (p - bc) + p
        cpr_top = max(tc, bc)
        cpr_bottom = min(tc, bc)
        cpr_width = ((cpr_top - cpr_bottom) / p) * 100 if p > 0 else 0
        is_narrow_cpr = (cpr_width <= 0.32)
        
        orb_bars = curr_bars[:3]
        orb_high = max(b['h'] for b in orb_bars)
        orb_low = min(b['l'] for b in orb_bars)
        orb_range = orb_high - orb_low
        orb_range_pct = (orb_range / orb_high) * 100 if orb_high > 0 else 0
        
        sum_tp_v, sum_v = 0.0, 0.0
        vwap_series = []
        for b in curr_bars:
            tp = (b['h'] + b['l'] + b['c']) / 3.0
            sum_tp_v += tp * b['v']
            sum_v += b['v']
            vwap_series.append(sum_tp_v / sum_v if sum_v > 0 else b['c'])
            
        open_day = curr_bars[0]['o']
        
        for bar_idx in range(3, min(len(curr_bars) - 2, 35)):
            bar = curr_bars[bar_idx]
            if bar['time_num'] >= 1130:
                break
                
            cmp = bar['c']
            vwap = vwap_series[bar_idx]
            past_vwap = vwap_series[max(0, bar_idx - 3)]
            vwap_slope = ((vwap - past_vwap) / past_vwap) * 100 if past_vwap > 0 else 0
            
            day_change_pct = ((cmp - open_day) / open_day) * 100 if open_day > 0 else 0
            if day_change_pct < 0.20:
                continue
                
            candle_range = bar['h'] - bar['l']
            upper_wick = bar['h'] - max(bar['c'], bar['o'])
            upper_wick_pct = (upper_wick / candle_range) * 100 if candle_range > 0 else 0
            closing_pos = (bar['c'] - bar['l']) / candle_range if candle_range > 0 else 0.5
            if upper_wick_pct > 25.0 or closing_pos < 0.70:
                continue
                
            prev_vols = [b['v'] for b in curr_bars[max(0, bar_idx - 15):bar_idx]]
            avg_vol = sum(prev_vols) / len(prev_vols) if prev_vols else 1
            vol_ratio = bar['v'] / avg_vol if avg_vol > 0 else 1.0
            if vol_ratio < 1.40:
                continue
                
            is_orb_clean = (cmp >= orb_high * 1.0005) and (orb_range_pct <= 2.2)
            is_pdh_clean = (cmp >= pdh * 1.0005)
            is_cpr_clean = is_narrow_cpr and (cmp > cpr_top)
            
            if (is_orb_clean or is_pdh_clean or is_cpr_clean) and cmp > vwap and vwap_slope >= 0.012:
                # AdvikSSS Institutional Scoring
                score = 60
                if is_cpr_clean: score += 16
                if is_orb_clean: score += 12
                if vol_ratio >= 2.0: score += 10
                elif vol_ratio >= 1.6: score += 6
                if closing_pos >= 0.78: score += 8
                if vwap_slope >= 0.025: score += 6
                
                sl = min(bar['l'] * 0.998, vwap * 0.996)
                risk = cmp - sl
                if risk <= cmp * 0.003 or risk > cmp * 0.020:
                    continue
                    
                candidate_trades_by_day[curr_date].append({
                    'sym': sym,
                    'date': curr_date,
                    'bar_idx': bar_idx,
                    'score': score,
                    'cmp': cmp,
                    'sl': sl,
                    'risk': risk,
                    'curr_bars': curr_bars
                })
                break

print("=" * 80)
print("🎯 TOP-N CURATED INTRADAY SETUPS PER DAY AUDIT")
print("=" * 80)

for top_k in [1, 2, 3, 4, 5]:
    executed_trades = []
    for d, c_list in candidate_trades_by_day.items():
        # Sort by institutional score descending
        sorted_candidates = sorted(c_list, key=lambda x: x['score'], reverse=True)
        selected = sorted_candidates[:top_k]
        
        for cand in selected:
            cmp = cand['cmp']
            sl = cand['sl']
            risk = cand['risk']
            curr_bars = cand['curr_bars']
            bar_idx = cand['bar_idx']
            
            t1 = cmp + (risk * 1.1)
            t2 = cmp + (risk * 2.2)
            
            exit_price = curr_bars[-1]['c']
            t1_hit = False
            curr_sl = sl
            
            for sub_idx in range(bar_idx + 1, len(curr_bars)):
                sb = curr_bars[sub_idx]
                if not t1_hit and sb['h'] >= (cmp + 0.70 * risk):
                    curr_sl = max(curr_sl, cmp + 0.1 * risk)
                if sb['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    curr_sl = max(curr_sl, cmp + 0.3 * risk)
                if sb['l'] <= curr_sl:
                    exit_price = curr_sl
                    break
                if sb['h'] >= t2:
                    exit_price = t2
                    break
                    
            if t1_hit:
                rem_r = (exit_price - cmp) / risk
                realized_r = (0.70 * 1.1) + (0.30 * rem_r)
            else:
                realized_r = (exit_price - cmp) / risk
                
            is_win = (t1_hit or realized_r >= 0.08)
            executed_trades.append({
                'sym': cand['sym'],
                'date': cand['date'],
                'realized_r': realized_r,
                'is_win': is_win
            })
            
    tot = len(executed_trades)
    wins = [t for t in executed_trades if t['is_win']]
    wr = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['realized_r'] for t in wins)
    loss_r = abs(sum(t['realized_r'] for t in executed_trades if not t['is_win'])) or 1.0
    pf = gain_r / loss_r
    print(f"Top {top_k} Setups/Day --> Total Trades: {tot:>2} | Wins: {len(wins):>2} | Win Rate: {wr:>5.1f}% | Profit Factor: {pf:>4.2f}x | Net R: {sum(t['realized_r'] for t in executed_trades):>+5.1f}R")
