import urllib.request
import json
import datetime
from collections import defaultdict

SYMBOLS = [
    'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY', 'BHARTIARTL', 'ITC', 'LT', 'SBIN', 'HINDUNILVR',
    'BAJFINANCE', 'KOTAKBANK', 'MARUTI', 'AXISBANK', 'SUNPHARMA', 'NTPC', 'POWERGRID', 'TATAMOTORS', 'ULTRACEMCO',
    'M&M', 'TATASTEEL', 'COALINDIA', 'HAL', 'BEL', 'BAJAJ-AUTO', 'TITAN', 'CHOLAFIN', 'HDFCLIFE', 'DIVISLAB', 'TRENT'
]

def fetch_5m_data(sym):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}.NS?interval=5m&range=5d"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode())
            res = data['chart']['result'][0]
            q = res['indicators']['quote'][0]
            ts = res.get('timestamp', [])
            opens = q.get('open', [])
            highs = q.get('high', [])
            lows = q.get('low', [])
            closes = q.get('close', [])
            volumes = q.get('volume', [])
            
            day_bars = defaultdict(list)
            for k in range(len(ts)):
                if opens[k] is not None and closes[k] is not None and highs[k] is not None and lows[k] is not None:
                    dt = datetime.datetime.fromtimestamp(ts[k], datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
                    date_str = dt.strftime('%Y-%m-%d')
                    time_str = dt.strftime('%H:%M')
                    day_bars[date_str].append({
                        't': ts[k],
                        'dt': dt,
                        'time': time_str,
                        'time_num': int(time_str.replace(':', '')),
                        'o': round(opens[k], 2),
                        'h': round(highs[k], 2),
                        'l': round(lows[k], 2),
                        'c': round(closes[k], 2),
                        'v': volumes[k] or 0
                    })
            return day_bars
    except Exception as e:
        return {}

def run_comparative_backtest():
    all_data = {}
    print("Fetching 5-day 5m tick data from NSE...")
    for sym in SYMBOLS:
        d = fetch_5m_data(sym)
        if d:
            all_data[sym] = d
            
    modes = [
        {"name": "Standard Setup (Baseline)", "min_score": 65, "strict_vol": 1.35, "only_trend": False, "skip_chop": False},
        {"name": "Institutional Filter (Chop Avoidance + Vol >= 1.5x)", "min_score": 75, "strict_vol": 1.5, "only_trend": True, "skip_chop": True},
        {"name": "Sniper A+ Elite (Narrow CPR + ORB + Vol >= 1.8x)", "min_score": 82, "strict_vol": 1.8, "only_trend": True, "skip_chop": True}
    ]
    
    for mode in modes:
        trades = []
        for sym, day_bars in all_data.items():
            dates = sorted(day_bars.keys())
            if len(dates) < 2:
                continue
            for d_idx in range(1, len(dates)):
                prev_date = dates[d_idx - 1]
                curr_date = dates[d_idx]
                prev_bars = day_bars[prev_date]
                curr_bars = day_bars[curr_date]
                if len(prev_bars) < 10 or len(curr_bars) < 10:
                    continue
                    
                pdh = max(b['h'] for b in prev_bars)
                pdl = min(b['l'] for b in prev_bars)
                pdc = prev_bars[-1]['c']
                pivot_p = (pdh + pdl + pdc) / 3.0
                pivot_bc = (pdh + pdl) / 2.0
                pivot_tc = (pivot_p - pivot_bc) + pivot_p
                cpr_top = max(pivot_tc, pivot_bc)
                cpr_bottom = min(pivot_tc, pivot_bc)
                cpr_width_pct = ((cpr_top - cpr_bottom) / pivot_p) * 100 if pivot_p > 0 else 0
                is_narrow_cpr = (cpr_width_pct <= 0.30)
                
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
                    
                for bar_idx in range(3, min(len(curr_bars) - 2, 66)):
                    bar = curr_bars[bar_idx]
                    t_num = bar['time_num']
                    
                    if mode["skip_chop"] and (1130 <= t_num <= 1300):
                        continue # Skip midday chop!
                        
                    cmp = bar['c']
                    vwap = vwap_series[bar_idx]
                    past_vwap = vwap_series[max(0, bar_idx - 3)]
                    vwap_slope = ((vwap - past_vwap) / past_vwap) * 100 if past_vwap > 0 else 0
                    dist_vwap_pct = ((cmp - vwap) / vwap) * 100 if vwap > 0 else 0
                    
                    open_day = curr_bars[0]['o']
                    day_change_pct = ((cmp - open_day) / open_day) * 100 if open_day > 0 else 0
                    
                    if mode["only_trend"] and day_change_pct < 0.25:
                        continue # Only trade stocks showing positive intraday leadership
                        
                    candle_range = bar['h'] - bar['l']
                    upper_wick = bar['h'] - max(bar['c'], bar['o'])
                    upper_wick_pct = (upper_wick / candle_range) * 100 if candle_range > 0 else 0
                    closing_range_pct = ((bar['c'] - bar['l']) / candle_range) * 100 if candle_range > 0 else 100
                    is_bull_trap = (upper_wick_pct > 30.0 or closing_range_pct < 68.0)
                    if is_bull_trap:
                        continue
                        
                    prev_vols = [b['v'] for b in curr_bars[:bar_idx]]
                    avg_vol = sum(prev_vols) / len(prev_vols) if prev_vols else 1
                    vol_ratio = bar['v'] / avg_vol if avg_vol > 0 else 1.0
                    
                    if vol_ratio < mode["strict_vol"]:
                        continue
                        
                    is_orb_break = (cmp >= orb_high * 0.999) and (cmp >= vwap) and (vwap_slope >= 0.02) and (dist_vwap_pct <= 2.0) and (orb_range_pct <= 2.8)
                    is_pdh_break = (cmp >= pdh * 0.999) and (cmp > vwap) and (vwap_slope >= 0.02) and (dist_vwap_pct <= 2.0)
                    tested_vwap = (bar['l'] <= vwap * 1.0035) and (cmp > vwap) and (bar['c'] > bar['o']) and (vwap_slope >= 0.02)
                    is_vwap_bounce = (day_change_pct >= 0.4) and tested_vwap and (cmp >= vwap * 1.001)
                    is_narrow_cpr_break = is_narrow_cpr and (cmp > cpr_top) and (cmp > vwap)
                    
                    if is_orb_break or is_pdh_break or is_vwap_bounce or is_narrow_cpr_break:
                        score = 65
                        if is_narrow_cpr_break: score += 15
                        if is_orb_break: score += 12
                        if vol_ratio >= 2.0: score += 10
                        if closing_range_pct >= 75: score += 8
                        
                        if score < mode["min_score"]:
                            continue
                            
                        sl = orb_high - (orb_range * 0.50)
                        if is_narrow_cpr_break: sl = max(cpr_top * 0.994, vwap * 0.994)
                        elif is_pdh_break: sl = max(vwap, pdh * 0.992)
                        elif is_vwap_bounce: sl = vwap * 0.994
                        
                        risk = cmp - sl
                        if risk <= cmp * 0.002 or risk > cmp * 0.025:
                            continue
                            
                        t1 = cmp + (risk * 1.5)
                        t2 = cmp + (risk * 2.5)
                        
                        outcome = "EOD_EXIT"
                        exit_price = curr_bars[-1]['c']
                        for sub_idx in range(bar_idx + 1, len(curr_bars)):
                            sb = curr_bars[sub_idx]
                            if sb['l'] <= sl:
                                outcome = "STOP_LOSS"
                                exit_price = sl
                                break
                            if sb['h'] >= t2:
                                outcome = "TARGET_2_HIT"
                                exit_price = t2
                                break
                            if sb['h'] >= t1:
                                outcome = "TARGET_1_HIT"
                                exit_price = t1
                                sl = cmp # Trailing stop to breakeven
                                
                        pnl_r = (exit_price - cmp) / risk
                        is_win = (outcome in ['TARGET_1_HIT', 'TARGET_2_HIT']) or (pnl_r > 0.2)
                        trades.append({
                            'sym': sym,
                            'date': curr_date,
                            'time': bar['time'],
                            'score': score,
                            'pnl_r': pnl_r,
                            'outcome': outcome,
                            'is_win': is_win
                        })
                        break # 1 trade per stock per day
                        
        tot = len(trades)
        wins = [t for t in trades if t['is_win']]
        losses = [t for t in trades if not t['is_win']]
        win_rate = (len(wins) / tot * 100) if tot > 0 else 0
        r_gain = sum(t['pnl_r'] for t in wins)
        r_loss = abs(sum(t['pnl_r'] for t in losses)) if losses else 1.0
        pf = r_gain / (r_loss if r_loss > 0 else 1.0)
        net_r = sum(t['pnl_r'] for t in trades)
        
        print("\n" + "="*70)
        print(f"📊 MODE: {mode['name']}")
        print(f"Total Trades: {tot} | Wins: {len(wins)} | Losses: {len(losses)}")
        print(f"🎯 Win Rate: {win_rate:.1f}% | Profit Factor: {pf:.2f} | Net Profit: +{net_r:.1f} R")
        print("="*70)

if __name__ == '__main__':
    run_comparative_backtest()
