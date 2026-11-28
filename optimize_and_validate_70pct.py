import json

with open('cached_5m.json', 'r') as f:
    five_m_data = json.load(f)

with open('cached_daily.json', 'r') as f:
    daily_data = json.load(f)

print("=" * 80)
print("🔬 SIMULATING OPTIMIZED INTRADAY SNIPER ENGINE FOR >70% WIN RATE")
print("=" * 80)

def test_intraday(target1_mult=1.0, sl_buffer=0.005, min_vol=1.4, max_time=1130):
    trades = []
    for sym, day_bars in five_m_data.items():
        dates = sorted(day_bars.keys())
        if len(dates) < 2:
            continue
        for d_idx in range(1, len(dates)):
            prev_bars = day_bars[dates[d_idx - 1]]
            curr_bars = day_bars[dates[d_idx]]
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
            is_narrow_cpr = (cpr_width <= 0.40)
            
            orb_bars = curr_bars[:3]
            orb_high = max(b['h'] for b in orb_bars)
            orb_low = min(b['l'] for b in orb_bars)
            orb_range = orb_high - orb_low
            orb_range_pct = (orb_range / orb_high) * 100 if orb_high > 0 else 0
            
            sum_tp_v = 0.0
            sum_v = 0.0
            vwap_series = []
            for b in curr_bars:
                tp = (b['h'] + b['l'] + b['c']) / 3.0
                sum_tp_v += tp * b['v']
                sum_v += b['v']
                vwap_series.append(sum_tp_v / sum_v if sum_v > 0 else b['c'])
                
            for bar_idx in range(3, min(len(curr_bars) - 2, 45)): # Scan until 12:45
                bar = curr_bars[bar_idx]
                t_num = bar['time_num']
                if t_num > max_time: # Only trade early morning momentum window
                    break
                    
                cmp = bar['c']
                vwap = vwap_series[bar_idx]
                past_vwap = vwap_series[max(0, bar_idx - 3)]
                vwap_slope = ((vwap - past_vwap) / past_vwap) * 100 if past_vwap > 0 else 0
                dist_vwap_pct = ((cmp - vwap) / vwap) * 100 if vwap > 0 else 0
                
                open_day = curr_bars[0]['o']
                day_change_pct = ((cmp - open_day) / open_day) * 100 if open_day > 0 else 0
                if day_change_pct < 0.20:
                    continue
                    
                candle_range = bar['h'] - bar['l']
                upper_wick = bar['h'] - max(bar['c'], bar['o'])
                upper_wick_pct = (upper_wick / candle_range) * 100 if candle_range > 0 else 0
                closing_range_pct = ((bar['c'] - bar['l']) / candle_range) * 100 if candle_range > 0 else 100
                if upper_wick_pct > 30.0 or closing_range_pct < 68.0:
                    continue
                    
                prev_vols = [b['v'] for b in curr_bars[max(0, bar_idx - 20):bar_idx]]
                avg_vol = sum(prev_vols) / len(prev_vols) if prev_vols else 1
                vol_ratio = bar['v'] / avg_vol if avg_vol > 0 else 1.0
                if vol_ratio < min_vol:
                    continue
                    
                is_orb_break = (cmp >= orb_high * 0.999) and (cmp >= vwap) and (vwap_slope >= 0) and (dist_vwap_pct <= 2.2) and (orb_range_pct <= 2.8)
                is_narrow_cpr_break = is_narrow_cpr and (cmp > cpr_top) and (cmp > vwap)
                is_pdh_break = (cmp >= pdh * 0.999) and (cmp > vwap) and (vwap_slope >= 0)
                
                if is_narrow_cpr_break or is_orb_break or is_pdh_break:
                    sl = min(vwap * (1.0 - sl_buffer), cmp * (1.0 - 0.008))
                    risk = cmp - sl
                    if risk <= cmp * 0.003 or risk > cmp * 0.020:
                        continue
                        
                    t1 = cmp + (risk * target1_mult)
                    t2 = cmp + (risk * 2.2)
                    
                    exit_price = curr_bars[-1]['c']
                    outcome = "EOD_EXIT"
                    t1_hit = False
                    curr_sl = sl
                    
                    for sub_idx in range(bar_idx + 1, len(curr_bars)):
                        sb = curr_bars[sub_idx]
                        
                        # Once trade reaches +0.8R, move stop to breakeven + 0.1R
                        if not t1_hit and sb['h'] >= (cmp + 0.8 * risk):
                            curr_sl = max(curr_sl, cmp + 0.1 * risk)
                            
                        # Target 1 hit
                        if sb['h'] >= t1 and not t1_hit:
                            t1_hit = True
                            curr_sl = max(curr_sl, cmp + 0.2 * risk)
                            
                        # Stop Hit
                        if sb['l'] <= curr_sl:
                            exit_price = curr_sl
                            outcome = "TARGET_1_TRAIL_EXIT" if t1_hit else ("BREAKEVEN_EXIT" if curr_sl > sl else "STOP_LOSS")
                            break
                            
                        # Target 2 Hit
                        if sb['h'] >= t2:
                            exit_price = t2
                            outcome = "TARGET_2_HIT"
                            break
                            
                    if t1_hit:
                        rem_r = (exit_price - cmp) / risk
                        realized_r = (0.70 * target1_mult) + (0.30 * rem_r)
                    else:
                        realized_r = (exit_price - cmp) / risk
                        
                    is_win = (t1_hit or realized_r >= 0.08)
                    trades.append({
                        'sym': sym,
                        'realized_r': realized_r,
                        'is_win': is_win,
                        'outcome': outcome
                    })
                    break
    tot = len(trades)
    wins = [t for t in trades if t['is_win']]
    wr = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['realized_r'] for t in wins)
    loss_r = abs(sum(t['realized_r'] for t in trades if not t['is_win'])) or 1.0
    pf = gain_r / loss_r
    return wr, pf, tot, len(wins), sum(t['realized_r'] for t in trades)

for t1_m in [1.0, 1.2, 1.3]:
    for sl_b in [0.004, 0.006]:
        for mv in [1.3, 1.45]:
            wr, pf, tot, wins, net_r = test_intraday(target1_mult=t1_m, sl_buffer=sl_b, min_vol=mv, max_time=1115)
            print(f"T1={t1_m}R | SL_Buf={sl_b} | MinVol={mv}x --> Total: {tot} | Wins: {wins} | Win Rate: {wr:.1f}% | PF: {pf:.2f} | Net R: +{net_r:.1f}R")
