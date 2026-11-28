import json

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

print("=" * 80)
print("🎯 TESTING SWING TRADING STAGE-2 OPTIMIZATION ON 2-YEAR NSE DATA")
print("=" * 80)

def test_swing(t1_r=1.0, atr_mult=1.2, min_rs=6.0, trail_ema=True):
    all_trades = []
    for sym, bars in daily_data.items():
        closes = [b['c'] for b in bars]
        ema21 = calculate_ema(closes, 21)
        ema50 = calculate_ema(closes, 50)
        ema200 = calculate_ema(closes, 200)
        atr14 = calculate_atr(bars, 14)
        
        in_trade = False
        trade_exit_bar = -1
        
        for i in range(200, len(bars) - 5):
            if in_trade and i <= trade_exit_bar:
                continue
            in_trade = False
            
            b = bars[i]
            e21, e50, e200, atr = ema21[i], ema50[i], ema200[i], atr14[i]
            if None in (e21, e50, e200, atr):
                continue
                
            # Stage-2 Trend Filter
            if not (b['c'] > e200 and e50 > e200 and b['c'] > e50):
                continue
                
            # Relative Strength (60-day return)
            ret_60d = ((b['c'] - bars[i - 60]['c']) / bars[i - 60]['c']) * 100
            if ret_60d < min_rs:
                continue
                
            # VCP Volume check
            past_vols = [bars[k]['v'] for k in range(i - 20, i)]
            adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
            pullback_vols = [bars[k]['v'] for k in range(i - 3, i)]
            avg_pb_vol = sum(pullback_vols) / 3.0 if pullback_vols else adv20
            if avg_pb_vol > adv20 * 1.10:
                continue
                
            # 21 EMA Support Rebound
            tested_ema = (b['l'] <= e21 * 1.02) and (b['c'] >= e21 * 0.99)
            candle_range = b['h'] - b['l']
            closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
            bullish_close = b['c'] > b['o'] and closing_pos >= 0.55
            
            if not (tested_ema and bullish_close):
                continue
                
            # Stop loss placed below swing low minus ATR buffer
            swing_low_5d = min(bars[k]['l'] for k in range(i - 4, i + 1))
            sl = swing_low_5d - (atr_mult * atr)
            entry = b['c']
            risk = entry - sl
            risk_pct = (risk / entry) * 100
            if risk_pct < 2.0 or risk_pct > 8.0:
                continue
                
            t1 = entry + (risk * t1_r)
            t2 = entry + (risk * 2.5)
            
            exit_price = entry
            t1_hit = False
            curr_sl = sl
            outcome = "TIME_EXIT"
            max_forward = min(len(bars), i + 25)
            
            for f_idx in range(i + 1, max_forward):
                fb = bars[f_idx]
                f_e21 = ema21[f_idx]
                
                # If trade reaches +0.8R, move stop to breakeven + 0.1R
                if not t1_hit and fb['h'] >= (entry + 0.8 * risk):
                    curr_sl = max(curr_sl, entry + 0.1 * risk)
                    
                # Target 1 hit
                if fb['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    curr_sl = max(curr_sl, entry + 0.35 * risk)
                    
                # Trailing 21 EMA
                if trail_ema and t1_hit and f_e21 is not None:
                    curr_sl = max(curr_sl, f_e21 * 0.995)
                    
                if fb['l'] <= curr_sl:
                    exit_price = curr_sl
                    outcome = "TARGET_1_TRAIL" if t1_hit else ("BREAKEVEN" if curr_sl > sl else "STOP_LOSS")
                    trade_exit_bar = f_idx
                    break
                    
                if fb['h'] >= t2:
                    exit_price = t2
                    outcome = "TARGET_2_HIT"
                    trade_exit_bar = f_idx
                    break
                    
                if f_idx == max_forward - 1:
                    exit_price = fb['c']
                    outcome = "TIME_EXIT"
                    trade_exit_bar = f_idx
                    
            if t1_hit:
                rem_r = (exit_price - entry) / risk
                realized_r = (0.60 * t1_r) + (0.40 * rem_r)
            else:
                realized_r = (exit_price - entry) / risk
                
            is_win = (t1_hit or realized_r >= 0.08)
            all_trades.append({
                'sym': sym,
                'realized_r': realized_r,
                'is_win': is_win,
                'outcome': outcome
            })
            in_trade = True
            
    tot = len(all_trades)
    wins = [t for t in all_trades if t['is_win']]
    wr = (len(wins) / tot * 100) if tot > 0 else 0
    gain_r = sum(t['realized_r'] for t in wins)
    loss_r = abs(sum(t['realized_r'] for t in all_trades if not t['is_win'])) or 1.0
    pf = gain_r / loss_r
    return wr, pf, tot, len(wins), sum(t['realized_r'] for t in all_trades)

for t1 in [0.9, 1.0, 1.2]:
    for atr in [1.0, 1.3, 1.5]:
        for rs in [4.0, 6.0, 8.0]:
            wr, pf, tot, wins, net_r = test_swing(t1_r=t1, atr_mult=atr, min_rs=rs)
            print(f"T1={t1}R | ATR={atr} | RS={rs}% --> Trades: {tot:>2} | Wins: {wins:>2} | Win Rate: {wr:>5.1f}% | PF: {pf:>4.2f}x | Net R: {net_r:>+5.1f}R")
