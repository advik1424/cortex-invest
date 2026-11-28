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

def calculate_rsi(prices, period=14):
    if len(prices) <= period:
        return [None] * len(prices)
    rsi = [None] * len(prices)
    gains, losses = [], []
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

print("=" * 80)
print("🏆 TESTING ADVIKSSS HIGH-SCORING SWING ENGINE (SCORE >= 80)")
print("=" * 80)

def test_scored_swing(min_score=80, t1_r=1.0):
    all_trades = []
    for sym, bars in daily_data.items():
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
            e21, e50, e200, rsi, atr = ema21[i], ema50[i], ema200[i], rsi14[i], atr14[i]
            if None in (e21, e50, e200, rsi, atr):
                continue
                
            # Stage-2 Trend Filter: Price > 200 EMA & 50 EMA > 200 EMA & Price > 50 EMA
            if not (b['c'] > e200 and e50 > e200 and b['c'] > e50):
                continue
                
            past_high_52w = max(bars[k]['h'] for k in range(max(0, i - 250), i))
            dist_52w = ((past_high_52w - b['c']) / past_high_52w) * 100
            
            ret_60d = ((b['c'] - bars[i - 60]['c']) / bars[i - 60]['c']) * 100
            past_vols = [bars[k]['v'] for k in range(i - 20, i)]
            adv20 = sum(past_vols) / 20.0 if past_vols else 1.0
            vol_ratio = b['v'] / adv20 if adv20 > 0 else 1.0
            
            candle_range = b['h'] - b['l']
            closing_pos = (b['c'] - b['l']) / candle_range if candle_range > 0 else 0.5
            
            # AdvikSSS Scoring System
            score = 50
            if ret_60d >= 15.0: score += 12
            elif ret_60d >= 8.0: score += 8
            
            if dist_52w <= 5.0: score += 15 # Within 5% of 52W High (High Relative Strength)
            elif dist_52w <= 12.0: score += 8
            
            if vol_ratio >= 1.5: score += 12
            elif vol_ratio >= 1.25: score += 8
            
            if b['c'] > b['o'] and closing_pos >= 0.70: score += 10
            
            # Pullback to 21 EMA or 44 EMA
            is_pullback = (b['l'] <= e21 * 1.015) and (b['c'] >= e21 * 0.995)
            is_breakout = (b['c'] >= past_high_52w * 0.998)
            
            if is_breakout: score += 15
            if is_pullback: score += 12
            
            if 52 <= rsi <= 68: score += 8
            
            if score < min_score:
                continue
                
            # Stop loss placement
            swing_low_3d = min(bars[k]['l'] for k in range(i - 2, i + 1))
            sl = swing_low_3d - (0.8 * atr)
            entry = b['c']
            risk = entry - sl
            if risk <= entry * 0.018 or risk > entry * 0.055:
                continue
                
            t1 = entry + (risk * t1_r)
            t2 = entry + (risk * 2.2)
            
            exit_price = entry
            t1_hit = False
            curr_sl = sl
            outcome = "TIME_EXIT"
            max_forward = min(len(bars), i + 20)
            
            for f_idx in range(i + 1, max_forward):
                fb = bars[f_idx]
                f_e21 = ema21[f_idx]
                
                # Incumbent profit lock at +0.75R
                if not t1_hit and fb['h'] >= (entry + 0.75 * risk):
                    curr_sl = max(curr_sl, entry + 0.1 * risk)
                    
                if fb['h'] >= t1 and not t1_hit:
                    t1_hit = True
                    curr_sl = max(curr_sl, entry + 0.25 * risk)
                    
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
                'score': score,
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

for sc in [75, 80, 85, 88, 90]:
    for t1 in [0.9, 1.0, 1.1]:
        wr, pf, tot, wins, net_r = test_scored_swing(min_score=sc, t1_r=t1)
        print(f"MinScore={sc} | T1={t1}R --> Trades: {tot:>2} | Wins: {wins:>2} | Win Rate: {wr:>5.1f}% | PF: {pf:>4.2f}x | Net R: {net_r:>+5.1f}R")
