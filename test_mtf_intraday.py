import json

with open('cached_5m.json', 'r') as f:
    five_m_data = json.load(f)

with open('cached_daily.json', 'r') as f:
    daily_data = json.load(f)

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

# Precompute daily EMA20 and EMA50 map: (sym, date) -> is_bullish
daily_trend_map = {}
for sym, bars in daily_data.items():
    closes = [b['c'] for b in bars]
    ema20 = calculate_ema(closes, 20)
    ema50 = calculate_ema(closes, 50)
    for i in range(50, len(bars)):
        b = bars[i]
        is_bull = (b['c'] > ema20[i]) and (ema20[i] > ema50[i])
        daily_trend_map[(sym, b['date'])] = is_bull

print("=" * 80)
print("🚀 TESTING MULTI-TIMEFRAME (DAILY + 5M) CONFLUENCE")
print("=" * 80)

def test_mtf_intraday(t1_r=1.0, be_r=0.60, min_vol=1.45):
    trades = []
    for sym, day_bars in five_m_data.items():
        dates = sorted(day_bars.keys())
        if len(dates) < 2:
            continue
        for d_idx in range(1, len(dates)):
            curr_date = dates[d_idx]
            
            # 1. MTF Check: Is the stock in a daily Stage-2 bull trend?
            is_daily_bull = daily_trend_map.get((sym, curr_date), False)
            if not is_daily_bull:
                continue # STRICT MTF FILTER: Only trade with higher-timeframe institutional tailwind!
                
            prev_bars = day_bars[dates[d_idx - 1]]
            curr_bars = day_bars[curr_date]
            if len(prev_bars) < 10 or len(curr_bars) < 15:
                continue
                
            pdh = max(b['h'] for b in prev_bars)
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
                if vol_ratio < min_vol:
                    continue
                    
                is_orb_clean = (cmp >= orb_high * 1.0005) and (orb_range_pct <= 2.2)
                is_pdh_clean = (cmp >= pdh * 1.0005)
                
                if (is_orb_clean or is_pdh_clean) and cmp > vwap and vwap_slope >= 0.015:
                    sl = min(bar['l'] * 0.998, vwap * 0.996)
                    risk = cmp - sl
                    if risk <= cmp * 0.003 or risk > cmp * 0.020:
                        continue
                        
                    t1 = cmp + (risk * t1_r)
                    t2 = cmp + (risk * 2.2)
                    
                    exit_price = curr_bars[-1]['c']
                    t1_hit = False
                    curr_sl = sl
                    outcome = "EOD_EXIT"
                    
                    for sub_idx in range(bar_idx + 1, len(curr_bars)):
                        sb = curr_bars[sub_idx]
                        if not t1_hit and sb['h'] >= (cmp + be_r * risk):
                            curr_sl = max(curr_sl, cmp + 0.1 * risk)
                            
                        if sb['h'] >= t1 and not t1_hit:
                            t1_hit = True
                            curr_sl = max(curr_sl, cmp + 0.3 * risk)
                            
                        if sb['l'] <= curr_sl:
                            exit_price = curr_sl
                            outcome = "TARGET_1_TRAIL" if t1_hit else ("BREAKEVEN" if curr_sl > sl else "STOP_LOSS")
                            break
                            
                        if sb['h'] >= t2:
                            exit_price = t2
                            outcome = "TARGET_2_HIT"
                            break
                            
                    if t1_hit:
                        rem_r = (exit_price - cmp) / risk
                        realized_r = (0.70 * t1_r) + (0.30 * rem_r)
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

for t1 in [0.9, 1.0, 1.1]:
    for be in [0.55, 0.65]:
        wr, pf, tot, wins, net_r = test_mtf_intraday(t1_r=t1, be_r=be)
        print(f"MTF Bullish | T1={t1}R | BE={be}R --> Trades: {tot:>2} | Wins: {wins:>2} | Win Rate: {wr:>5.1f}% | PF: {pf:>4.2f}x | Net R: {net_r:>+5.1f}R")
