import json

with open('cached_5m.json', 'r') as f:
    five_m_data = json.load(f)

print("=" * 80)
print("🔬 TESTING SETUP-SPECIFIC WIN RATES IN INTRADAY")
print("=" * 80)

# 1. VWAP Pullback Rebound (Institutional Anchor)
# 2. Narrow CPR Trend Breakout
# 3. 15M ORB Breakout

results_by_setup = {}

for target_setup in ['VWAP_BOUNCE', 'NARROW_CPR_TREND', 'ORB_BREAK']:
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
            is_narrow_cpr = (cpr_width <= 0.28)
            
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
                
            open_day = curr_bars[0]['o']
            
            for bar_idx in range(4, min(len(curr_bars) - 2, 40)): # 09:35 to 12:30
                bar = curr_bars[bar_idx]
                t_num = bar['time_num']
                if 1130 <= t_num <= 1300: # Skip lunch chop
                    continue
                    
                cmp = bar['c']
                vwap = vwap_series[bar_idx]
                past_vwap = vwap_series[max(0, bar_idx - 3)]
                vwap_slope = ((vwap - past_vwap) / past_vwap) * 100 if past_vwap > 0 else 0
                
                day_change_pct = ((cmp - open_day) / open_day) * 100 if open_day > 0 else 0
                if day_change_pct < 0.30: # Strong stock only
                    continue
                    
                prev_vols = [b['v'] for b in curr_bars[max(0, bar_idx - 15):bar_idx]]
                avg_vol = sum(prev_vols) / len(prev_vols) if prev_vols else 1
                vol_ratio = bar['v'] / avg_vol if avg_vol > 0 else 1.0
                
                candle_range = bar['h'] - bar['l']
                upper_wick = bar['h'] - max(bar['c'], bar['o'])
                upper_wick_pct = (upper_wick / candle_range) * 100 if candle_range > 0 else 0
                closing_pos = (bar['c'] - bar['l']) / candle_range if candle_range > 0 else 0.5
                
                matched = False
                sl = 0
                
                if target_setup == 'VWAP_BOUNCE':
                    # Tested VWAP within 0.25%, closed firmly above VWAP, positive candle
                    tested_vwap = (bar['l'] <= vwap * 1.002) and (bar['c'] >= vwap * 1.001)
                    bullish_candle = (bar['c'] > bar['o']) and (closing_pos >= 0.65) and (upper_wick_pct <= 25.0)
                    if tested_vwap and bullish_candle and vwap_slope >= 0.015 and vol_ratio >= 1.25:
                        matched = True
                        sl = min(bar['l'] * 0.997, vwap * 0.995)
                        
                elif target_setup == 'NARROW_CPR_TREND':
                    if is_narrow_cpr and cmp > cpr_top and cmp > vwap and vwap_slope >= 0.02 and (bar['c'] > bar['o']) and closing_pos >= 0.70 and vol_ratio >= 1.35:
                        matched = True
                        sl = max(cpr_top * 0.994, vwap * 0.994)
                        
                elif target_setup == 'ORB_BREAK':
                    if (cmp >= orb_high * 1.001) and (cmp > vwap) and (orb_range_pct <= 2.2) and (bar['c'] > bar['o']) and closing_pos >= 0.72 and vol_ratio >= 1.50 and vwap_slope >= 0.02:
                        matched = True
                        sl = max(vwap, orb_high - (orb_range * 0.50))
                        
                if matched:
                    risk = cmp - sl
                    if risk <= cmp * 0.0025 or risk > cmp * 0.018:
                        continue
                        
                    t1 = cmp + (risk * 1.2)
                    t2 = cmp + (risk * 2.0)
                    
                    exit_price = curr_bars[-1]['c']
                    t1_hit = False
                    curr_sl = sl
                    outcome = "EOD_EXIT"
                    
                    for sub_idx in range(bar_idx + 1, len(curr_bars)):
                        sb = curr_bars[sub_idx]
                        if not t1_hit and sb['h'] >= (cmp + 0.8 * risk):
                            curr_sl = max(curr_sl, cmp + 0.1 * risk) # Breakeven profit lock
                            
                        if sb['h'] >= t1 and not t1_hit:
                            t1_hit = True
                            curr_sl = max(curr_sl, cmp + 0.25 * risk)
                            
                        if sb['l'] <= curr_sl:
                            exit_price = curr_sl
                            outcome = "TARGET_1_LOCK" if t1_hit else ("BREAKEVEN" if curr_sl > sl else "STOP_LOSS")
                            break
                            
                        if sb['h'] >= t2:
                            exit_price = t2
                            outcome = "TARGET_2_HIT"
                            break
                            
                    if t1_hit:
                        rem_r = (exit_price - cmp) / risk
                        realized_r = (0.60 * 1.2) + (0.40 * rem_r)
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
    print(f"[{target_setup:<18}] Total: {tot:>2} | Wins: {len(wins):>2} | Win Rate: {wr:>5.1f}% | Profit Factor: {pf:>4.2f}x | Net R: {sum(t['realized_r'] for t in trades):>+5.1f}R")
