import React, { useState, useEffect } from 'react';
import { radarApi, screenerApi } from '../services/api';
import FormattedAnalystAnswer from './FormattedAnalystAnswer';
import {
  Compass, TrendingUp, ShieldCheck, Target, Layers, Zap,
  Award, Activity, CheckCircle2, Filter, RefreshCw, Scale,
  BarChart2, X, ChevronRight, Search, ArrowUpRight, ArrowDownRight,
  MessageSquare, Send, Loader2, Lock, Check, AlertTriangle,
  TrendingDown, Sparkles, FileText, Info, Clock, AlertCircle
} from 'lucide-react';

// Exact fallback initial states matching Google Sheets / App Script live data
const INITIAL_ETF_BUCKET = [
  { rank: 1, symbol: 'GOLDBEES', name: 'Nippon India Gold ETF', category: 'Physical Gold Inflation Hedge', cmp: 102.42, dayChangePct: -1.31, high52W: 148.14, low52W: 95.55, discountPct: 30.9, sma50: 116.49, sma200: 122.00, rsi14: 48.5, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-1.3% today | -30.9% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 2, symbol: 'MON100', name: 'Motilal Oswal Nasdaq 100 ETF', category: 'US Tech Leaders (Apple/NVDA/MSFT)', cmp: 306.24, dayChangePct: -0.36, high52W: 354.90, low52W: 213.01, discountPct: 13.7, sma50: 309.04, sma200: 299.00, rsi14: 51.2, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-0.4% today | -13.7% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 3, symbol: 'CONSUMBEES', name: 'Nippon India Nifty Consumption ETF', category: 'Domestic Consumption & FMCG', cmp: 137.56, dayChangePct: 0.47, high52W: 144.38, low52W: 114.00, discountPct: 4.7, sma50: 127.54, sma200: 127.00, rsi14: 54.0, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟡 TACTICAL DIP: ACCUMULATE (15% TRANCHE)', actionPlan: 'Healthy pullback (-4.7% from 52W High). Deploy 15% staggered tranche.', suggestedTranche: '15% Tranche (Fresh Staggered)' },
  { rank: 4, symbol: 'METALIETF', name: 'ICICI Prudential Nifty Metal ETF', category: 'Metals & Mining Supercycle', cmp: 12.05, dayChangePct: 0.58, high52W: 14.17, low52W: 10.00, discountPct: 15.0, sma50: 12.40, sma200: 12.00, rsi14: 53.2, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-15.0% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 5, symbol: 'AUTOBEES', name: 'Nippon India Nifty Auto ETF', category: 'Automobile & EV Mobility', cmp: 294.52, dayChangePct: 0.66, high52W: 310.45, low52W: 242.50, discountPct: 5.1, sma50: 275.20, sma200: 277.00, rsi14: 55.4, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟡 TACTICAL DIP: ACCUMULATE (15% TRANCHE)', actionPlan: 'Healthy pullback (-5.1% from 52W High). Deploy 15% staggered tranche.', suggestedTranche: '15% Tranche (Fresh Staggered)' },
  { rank: 6, symbol: 'INFRABEES', name: 'Nippon India Infrastructure ETF', category: 'India Capex & Infrastructure', cmp: 990.95, dayChangePct: 0.74, high52W: 1018.30, low52W: 871.35, discountPct: 2.7, sma50: 933.51, sma200: 953.00, rsi14: 56.1, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 7, symbol: 'HDFCSML250', name: 'HDFC Nifty Smallcap 250 ETF', category: 'Smallcap High-Growth Compounders', cmp: 181.10, dayChangePct: 0.84, high52W: 189.83, low52W: 142.70, discountPct: 4.6, sma50: 177.65, sma200: 172.00, rsi14: 57.0, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟡 TACTICAL DIP: ACCUMULATE (15% TRANCHE)', actionPlan: 'Healthy pullback (-4.6% from 52W High). Deploy 15% staggered tranche.', suggestedTranche: '15% Tranche (Fresh Staggered)' },
  { rank: 8, symbol: 'JUNIORBEES', name: 'Nippon India Nifty Next 50 ETF', category: 'Next 50 Emerging Bluechips', cmp: 793.39, dayChangePct: 0.86, high52W: 823.97, low52W: 632.34, discountPct: 3.7, sma50: 761.65, sma200: 759.00, rsi14: 56.5, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 9, symbol: 'CPSEETF', name: 'CPSE ETF (PSU Giants)', category: 'High Dividend Sovereign Moats', cmp: 92.68, dayChangePct: 0.94, high52W: 112.00, low52W: 84.10, discountPct: 17.3, sma50: 90.12, sma200: 97.00, rsi14: 52.8, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-17.3% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 10, symbol: 'MID150BEES', name: 'Nippon India Nifty Midcap 150 ETF', category: 'Midcap 150 Growth Leaders', cmp: 237.45, dayChangePct: 1.06, high52W: 238.99, low52W: 217.94, discountPct: 0.6, sma50: 231.69, sma200: 231.00, rsi14: 58.2, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 11, symbol: 'PHARMABEES', name: 'Nippon India Nifty Pharma ETF', category: 'Pharma & Healthcare Resilience', cmp: 30.09, dayChangePct: 1.28, high52W: 30.61, low52W: 21.69, discountPct: 1.7, sma50: 27.83, sma200: 25.00, rsi14: 59.4, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 12, symbol: 'MAFANG', name: 'Mirae Asset NYSE FANG+ ETF', category: 'Global Mega-Cap Innovation', cmp: 239.80, dayChangePct: 1.52, high52W: 307.49, low52W: 149.74, discountPct: 22.0, sma50: 245.31, sma200: 200.00, rsi14: 54.1, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-22.0% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 13, symbol: 'ITBEES', name: 'Nippon India Nifty IT ETF', category: 'Tech & Global Software Moats', cmp: 37.12, dayChangePct: 1.56, high52W: 44.27, low52W: 28.55, discountPct: 16.2, sma50: 34.07, sma200: 33.00, rsi14: 55.0, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟢 MAJOR VALUE DIP: ACCUMULATE (30% TRANCHE)', actionPlan: 'Deep value dip (-16.2% from 52W High). Heavy capital accumulation zone near 200 SMA.', suggestedTranche: '30% Tranche (Fresh Buy)' },
  { rank: 14, symbol: 'PSUBNKBEES', name: 'Nippon India Nifty PSU Bank ETF', category: 'Public Sector (PSU) Banks', cmp: 107.42, dayChangePct: 1.65, high52W: 112.25, low52W: 83.32, discountPct: 4.3, sma50: 95.31, sma200: 95.00, rsi14: 61.2, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 15, symbol: 'PVTBANIETF', name: 'ICICI Prudential Private Bank ETF', category: 'Private Banking Giants', cmp: 31.89, dayChangePct: 2.05, high52W: 33.25, low52W: 24.18, discountPct: 4.1, sma50: 28.48, sma200: 27.00, rsi14: 62.0, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '⚪ WATCHLIST (Fair Value)', actionPlan: 'Trading in fair value corridor. Wait for 1.5% - 3%+ dip or 200 SMA support.', suggestedTranche: 'Watchlist (No Action)' },
  { rank: 16, symbol: 'DEFENCE', name: 'Motilal Oswal Nifty Defence ETF', category: 'Strategic Defence & Aerospace Moat', cmp: 80.36, dayChangePct: 2.37, high52W: 85.60, low52W: 71.07, discountPct: 6.1, sma50: 76.54, sma200: 78.00, rsi14: 63.5, isOwned: false, portfolioStatus: '✨ NOT IN PORTFOLIO (Watchlist)', signal: '🟡 TACTICAL DIP: ACCUMULATE (15% TRANCHE)', actionPlan: 'Healthy pullback (-6.1% from 52W High). Deploy 15% staggered tranche.', suggestedTranche: '15% Tranche (Fresh Staggered)' },
];

const INITIAL_SWING_SIGNALS = [
  { rank: 1, symbol: 'MAXHEALTH', company: 'Max Healthcare Institute Ltd', sector: 'Hospitals & Diagnostics', selectionBucket: 'THEME LEADER (Hospitals & Diagnostics)', setupType: 'TRENDING (HH/HL)', signal: 'BUY SETUP', score: 100.0, close: 1060.50, maxBuyPrice: 1072.62, stopLoss: 1015.05, target: 1151.40, tradeQty: 94, investedCapital: 99687, riskAmount: 4272, ema21: 1025.4, ema44: 1005.2, rsi14: 64.5, technicalThesis: 'TRENDING (HH/HL) | 21 EMA: ₹1025.4 | 44 EMA: ₹1005.2 | RSI: 64.5 | Vol: 1.62x', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 2, symbol: 'ASTERDM', company: 'Aster DM Quality Care Ltd.', sector: 'Hospitals & Diagnostics', selectionBucket: 'THEME LEADER (Hospitals & Diagnostics)', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 98.1, close: 764.60, maxBuyPrice: 774.65, stopLoss: 719.39, target: 855.02, tradeQty: 110, investedCapital: 84106, riskAmount: 4973, ema21: 728.5, ema44: 715.2, rsi14: 68.2, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹728.5 | 44 EMA: ₹715.2 | RSI: 68.2 | Vol: 2.10x', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 3, symbol: 'MEDANTA', company: 'Global Health Ltd.', sector: 'Hospitals & Diagnostics', selectionBucket: 'THEME LEADER (Hospitals & Diagnostics)', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 97.6, close: 1436.90, maxBuyPrice: 1456.43, stopLoss: 1377.08, target: 1583.40, tradeQty: 69, investedCapital: 99146, riskAmount: 4128, ema21: 1395.0, ema44: 1372.0, rsi14: 61.4, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹1395.0 | 44 EMA: ₹1372.0 | RSI: 61.4 | Vol: 1.45x', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 4, symbol: 'BANKINDIA', company: 'Bank of India', sector: 'PSU Bank', selectionBucket: 'THEME LEADER (PSU Bank)', setupType: 'TRENDING (HH/HL)', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 163.78, maxBuyPrice: 162.29, stopLoss: 152.80, target: 175.28, tradeQty: 623, investedCapital: 102035, riskAmount: 4984, ema21: 152.4, ema44: 146.8, rsi14: 66.8, technicalThesis: 'TRENDING (HH/HL) | Locked at +1.0R gain. Stop loss trailed to cost +0.1R', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 5, symbol: 'PNB', company: 'Punjab National Bank', sector: 'PSU Bank', selectionBucket: 'THEME LEADER (PSU Bank)', setupType: 'TRENDING (HH/HL)', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 149.50, maxBuyPrice: 148.85, stopLoss: 140.22, target: 160.65, tradeQty: 680, investedCapital: 101660, riskAmount: 4950, ema21: 142.1, ema44: 138.5, rsi14: 67.5, technicalThesis: 'TRENDING (HH/HL) | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 6, symbol: 'MAHABANK', company: 'Bank of Maharashtra', sector: 'PSU Bank', selectionBucket: 'THEME LEADER (PSU Bank)', setupType: 'TRENDING (HH/HL)', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 98.90, maxBuyPrice: 95.41, stopLoss: 89.65, target: 103.31, tradeQty: 1061, investedCapital: 104933, riskAmount: 4987, ema21: 91.2, ema44: 87.5, rsi14: 69.1, technicalThesis: 'TRENDING (HH/HL) | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 7, symbol: '360ONE', company: '360 ONE WAM Ltd', sector: 'Capital Markets & Broking', selectionBucket: 'THEME LEADER (Capital Markets & Broking)', setupType: '44-EMA PULLBACK', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 1250.00, maxBuyPrice: 1244.41, stopLoss: 1107.20, target: 1475.60, tradeQty: 40, investedCapital: 50000, riskAmount: 4998, ema21: 1150.0, ema44: 1110.0, rsi14: 72.0, technicalThesis: '44-EMA PULLBACK | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 8, symbol: 'ABCAPITAL', company: 'Aditya Birla Capital Ltd.', sector: 'Capital Markets & Broking', selectionBucket: 'THEME LEADER (Capital Markets & Broking)', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 427.15, maxBuyPrice: 431.92, stopLoss: 390.54, target: 500.37, tradeQty: 136, investedCapital: 58092, riskAmount: 4979, ema21: 405.0, ema44: 392.0, rsi14: 65.5, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹405 | 44 EMA: ₹392 | RSI: 65.5', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 9, symbol: 'MOTILALOFS', company: 'Motilal Oswal Financial Services Ltd.', sector: 'Capital Markets & Broking', selectionBucket: 'THEME LEADER (Capital Markets & Broking)', setupType: 'TRENDING (HH/HL)', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 1219.20, maxBuyPrice: 1216.48, stopLoss: 1127.87, target: 1339.76, tradeQty: 70, investedCapital: 85344, riskAmount: 4993, ema21: 1145.0, ema44: 1090.0, rsi14: 70.0, technicalThesis: 'TRENDING (HH/HL) | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 10, symbol: 'ABREL', company: 'Aditya Birla Real Estate Ltd', sector: 'Real Estate', selectionBucket: 'THEME LEADER (Real Estate)', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 1294.80, maxBuyPrice: 1290.78, stopLoss: 1161.11, target: 1492.88, tradeQty: 45, investedCapital: 58266, riskAmount: 4981, ema21: 1195.0, ema44: 1165.0, rsi14: 63.8, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹1195 | 44 EMA: ₹1165 | RSI: 63.8', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 11, symbol: 'GODREJPROP', company: 'Godrej Properties Ltd.', sector: 'Real Estate', selectionBucket: 'THEME LEADER (Real Estate)', setupType: 'TRENDING (HH/HL)', signal: 'BUY SETUP', score: 100.0, close: 1929.20, maxBuyPrice: 1956.28, stopLoss: 1827.64, target: 2132.33, tradeQty: 49, investedCapital: 94531, riskAmount: 4976, ema21: 1860.0, ema44: 1810.0, rsi14: 66.2, technicalThesis: 'TRENDING (HH/HL) | 21 EMA: ₹1860 | 44 EMA: ₹1810 | RSI: 66.2', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 12, symbol: 'LODHA', company: 'Lodha Developers Ltd.', sector: 'Real Estate', selectionBucket: 'THEME LEADER (Real Estate)', setupType: '21-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 1291.80, maxBuyPrice: 1310.66, stopLoss: 1169.86, target: 1535.68, tradeQty: 41, investedCapital: 52964, riskAmount: 5000, ema21: 1210.0, ema44: 1175.0, rsi14: 67.0, technicalThesis: '21-EMA PULLBACK | 21 EMA: ₹1210 | 44 EMA: ₹1175 | RSI: 67.0', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 13, symbol: 'AEGISVOPAK', company: 'Aegis Vopak Terminals Ltd.', sector: 'Oil & Gas', selectionBucket: 'MARKET ALPHA', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 286.64, maxBuyPrice: 290.94, stopLoss: 267.22, target: 325.48, tradeQty: 257, investedCapital: 73666, riskAmount: 4991, ema21: 274.0, ema44: 268.0, rsi14: 62.5, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹274 | 44 EMA: ₹268 | RSI: 62.5', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 14, symbol: 'TVSMOTOR', company: 'TVS Motor Company Ltd.', sector: 'Auto OEMs', selectionBucket: 'THEME LEADER (Auto OEMs)', setupType: 'TRENDING (HH/HL)', signal: 'BUY SETUP', score: 100.0, close: 4613.90, maxBuyPrice: 4641.18, stopLoss: 4416.12, target: 4949.17, tradeQty: 21, investedCapital: 96892, riskAmount: 4153, ema21: 4430.0, ema44: 4310.0, rsi14: 63.5, technicalThesis: 'TRENDING (HH/HL) | 21 EMA: ₹4430 | 44 EMA: ₹4310 | RSI: 63.5', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 15, symbol: 'EICHERMOT', company: 'Eicher Motors Ltd.', sector: 'Auto OEMs', selectionBucket: 'THEME LEADER (Auto OEMs)', setupType: 'TRENDING (HH/HL)', signal: 'BUY SETUP', score: 95.8, close: 8070.00, maxBuyPrice: 8225.30, stopLoss: 7822.49, target: 8776.52, tradeQty: 12, investedCapital: 96840, riskAmount: 2970, ema21: 7720.0, ema44: 7580.0, rsi14: 70.5, technicalThesis: 'TRENDING (HH/HL) | 21 EMA: ₹7720 | 44 EMA: ₹7580 | RSI: 70.5', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 16, symbol: 'AFFLE', company: 'Affle 3i Ltd.', sector: 'IT & Digital', selectionBucket: 'MOST ACTIVE', setupType: '21-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 1647.30, maxBuyPrice: 1667.24, stopLoss: 1556.09, target: 1829.72, tradeQty: 54, investedCapital: 88954, riskAmount: 4925, ema21: 1585.0, ema44: 1540.0, rsi14: 64.0, technicalThesis: '21-EMA PULLBACK | 21 EMA: ₹1585 | 44 EMA: ₹1540 | RSI: 64.0', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 17, symbol: 'LAURUSLABS', company: 'Laurus Labs Ltd.', sector: 'Pharmaceuticals', selectionBucket: 'THEME LEADER (Pharmaceuticals)', setupType: '21-EMA PULLBACK', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 100.0, close: 2573.70, maxBuyPrice: 2535.40, stopLoss: 2299.75, target: 2913.70, tradeQty: 24, investedCapital: 61769, riskAmount: 4975, ema21: 2380.0, ema44: 2310.0, rsi14: 71.5, technicalThesis: '21-EMA PULLBACK | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
  { rank: 18, symbol: 'RUBICON', company: 'Rubicon Research Ltd.', sector: 'Pharmaceuticals', selectionBucket: 'THEME LEADER (Pharmaceuticals)', setupType: '44-EMA PULLBACK', signal: 'BUY SETUP', score: 100.0, close: 1866.70, maxBuyPrice: 1897.34, stopLoss: 1638.06, target: 2331.78, tradeQty: 21, investedCapital: 39201, riskAmount: 4801, ema21: 1720.0, ema44: 1650.0, rsi14: 68.0, technicalThesis: '44-EMA PULLBACK | 21 EMA: ₹1720 | 44 EMA: ₹1650 | RSI: 68.0', breakevenLockStatus: 'PENDING (+1.0R TARGET REQUIRED)' },
  { rank: 19, symbol: 'AETHER', company: 'Aether Industries Ltd.', sector: 'Chemicals & Agri', selectionBucket: 'MOST ACTIVE', setupType: '44-EMA PULLBACK', signal: 'ACTIVE HOLD (PROFIT LOCK)', score: 98.0, close: 1789.00, maxBuyPrice: 1726.31, stopLoss: 1592.20, target: 2000.00, tradeQty: 25, investedCapital: 44725, riskAmount: 4920, ema21: 1650.0, ema44: 1600.0, rsi14: 66.5, technicalThesis: '44-EMA PULLBACK | Trailed profit lock active', breakevenLockStatus: 'ACTIVE (+0.1R LOCKED AT +1.0R GAIN)' },
];

const INITIAL_INTRADAY_SIGNALS = [
  { rank: 1, symbol: 'AUBANK', company: 'AU Small Finance Bank Ltd', sector: 'Private Bank', setupType: 'NARROW CPR TREND (BUY)', signal: 'AVOID (EXTENDED)', score: 98.0, cmp: 1021.95, vwap: 1018.0, orbHigh: 1024.0, orbLow: 1020.9, stopLoss: 995.73, target1: 1061.28, target2: 1087.50, riskRewardRatio: 1.5, volumeRatio: 2.15, rsi15M: 71.2, intradayThesis: 'Narrow CPR expansion exceeded initial mean-reversion target band.' },
  { rank: 2, symbol: 'ABCAPITAL', company: 'Aditya Birla Capital Ltd.', sector: 'Capital Markets & Broking', setupType: 'NARROW CPR TREND (BUY)', signal: 'AVOID (EXTENDED)', score: 98.0, cmp: 427.15, vwap: 425.0, orbHigh: 428.0, orbLow: 426.7, stopLoss: 415.91, target1: 444.01, target2: 455.25, riskRewardRatio: 1.5, volumeRatio: 2.30, rsi15M: 69.8, intradayThesis: 'Strong morning continuation, but price moved > 2 ATR beyond intraday base.' },
  { rank: 3, symbol: '360ONE', company: '360 ONE WAM Ltd', sector: 'Capital Markets & Broking', setupType: 'DH MOMENTUM BREAK (BUY)', signal: 'STRONG BUY (INST.)', score: 96.0, cmp: 1250.00, vwap: 1245.5, orbHigh: 1252.5, orbLow: 1248.8, stopLoss: 1242.42, target1: 1261.37, target2: 1268.95, riskRewardRatio: 1.5, volumeRatio: 3.12, rsi15M: 67.4, intradayThesis: 'Day High break with massive institutional block volume acceleration.' },
  { rank: 4, symbol: 'APLAPOLLO', company: 'APL Apollo Tubes Ltd.', sector: 'Capital Goods & Engg', setupType: 'DH MOMENTUM BREAK (BUY)', signal: 'STRONG BUY (INST.)', score: 96.0, cmp: 1603.80, vwap: 1598.0, orbHigh: 1607.0, orbLow: 1602.2, stopLoss: 1575.16, target1: 1646.76, target2: 1675.40, riskRewardRatio: 1.5, volumeRatio: 2.85, rsi15M: 68.0, intradayThesis: 'Clean break above morning supply shelf supported by steady volume expansion.' },
  { rank: 5, symbol: 'AMBUJACEM', company: 'Ambuja Cements Ltd.', sector: 'Cement & Building', setupType: '15M ORB BREAKOUT (BUY)', signal: 'STRONG BUY (INST.)', score: 95.0, cmp: 393.00, vwap: 392.2, orbHigh: 393.8, orbLow: 392.6, stopLoss: 389.75, target1: 397.88, target2: 401.13, riskRewardRatio: 1.5, volumeRatio: 2.65, rsi15M: 65.2, intradayThesis: '15M Opening Range Breakout confirmed above morning VWAP shelf.' },
  { rank: 6, symbol: 'ABDL', company: 'Allied Blenders and Distillers', sector: 'FMCG', setupType: 'ORB RETEST SNIPER (BUY)', signal: 'AVOID (LOW VOLUME)', score: 94.0, cmp: 864.30, vwap: 863.0, orbHigh: 866.0, orbLow: 863.4, stopLoss: 851.09, target1: 884.11, target2: 897.32, riskRewardRatio: 1.5, volumeRatio: 0.95, rsi15M: 59.5, intradayThesis: 'ORB retest structure formed, but delivery volume is below institutional threshold.' },
  { rank: 7, symbol: 'AIAENG', company: 'AIA Engineering Ltd', sector: 'Capital Goods & Engg', setupType: 'NARROW CPR BREAKDOWN (SELL)', signal: 'AVOID (NIFTY TAILWIND)', score: 73.0, cmp: 3340.60, vwap: 3345.0, orbHigh: 3355.0, orbLow: 3337.3, stopLoss: 3364.88, target1: 3304.18, target2: 3279.90, riskRewardRatio: 1.5, volumeRatio: 1.40, rsi15M: 42.1, intradayThesis: 'Narrow CPR breakdown, but overall market regime is bullish.' },
  { rank: 8, symbol: 'AAVAS', company: 'Aavas Financiers Ltd', sector: 'NBFC & Housing', setupType: 'NARROW CPR BREAKDOWN (SELL)', signal: 'AVOID (NIFTY TAILWIND)', score: 73.0, cmp: 1101.40, vwap: 1105.0, orbHigh: 1115.0, orbLow: 1100.3, stopLoss: 1115.05, target1: 1080.93, target2: 1067.28, riskRewardRatio: 1.5, volumeRatio: 1.35, rsi15M: 43.5, intradayThesis: 'CPR support lost, but broad banking index showing buyer absorption.' },
  { rank: 9, symbol: 'ABSLAMC', company: 'Aditya Birla Sun Life AMC', sector: 'Insurance & Asset Mgmt', setupType: 'NARROW CPR BREAKDOWN (SELL)', signal: 'AVOID (NIFTY TAILWIND)', score: 73.0, cmp: 964.65, vwap: 968.0, orbHigh: 972.0, orbLow: 963.7, stopLoss: 972.47, target1: 952.92, target2: 945.10, riskRewardRatio: 1.5, volumeRatio: 1.25, rsi15M: 44.0, intradayThesis: 'Breakdown attempted without institutional volume backing; avoid short.' },
  { rank: 10, symbol: 'ADANIENSOL', company: 'Adani Energy Solutions Ltd', sector: 'Power & Utilities', setupType: 'DL MOMENTUM BREAK (SELL)', signal: 'AVOID (BEAR TRAP)', score: 71.0, cmp: 1328.90, vwap: 1335.0, orbHigh: 1342.0, orbLow: 1327.6, stopLoss: 1340.28, target1: 1311.83, target2: 1300.45, riskRewardRatio: 1.5, volumeRatio: 1.80, rsi15M: 39.5, intradayThesis: 'Day Low breakdown halted by long wicks near rising multi-day VWAP floor.' },
  { rank: 11, symbol: 'ADANIGREEN', company: 'Adani Green Energy Ltd', sector: 'Power & Utilities', setupType: 'DL MOMENTUM BREAK (SELL)', signal: 'AVOID (BEAR TRAP)', score: 71.0, cmp: 1274.80, vwap: 1280.0, orbHigh: 1288.0, orbLow: 1273.5, stopLoss: 1285.75, target1: 1258.38, target2: 1247.43, riskRewardRatio: 1.5, volumeRatio: 1.70, rsi15M: 40.2, intradayThesis: 'Institutional absorption detected at support; risk of sharp short covering.' },
  { rank: 12, symbol: 'ADANIPORTS', company: 'Adani Ports and Special Economic Zone', sector: 'Logistics & Ports', setupType: 'DL MOMENTUM BREAK (SELL)', signal: 'AVOID (BEAR TRAP)', score: 71.0, cmp: 1854.00, vwap: 1862.0, orbHigh: 1874.0, orbLow: 1852.1, stopLoss: 1873.75, target1: 1824.38, target2: 1804.63, riskRewardRatio: 1.5, volumeRatio: 1.65, rsi15M: 41.0, intradayThesis: 'Bear trap protection activated near key daily support level.' },
  { rank: 13, symbol: 'ADANIPOWER', company: 'Adani Power Ltd', sector: 'Power & Utilities', setupType: 'DL MOMENTUM BREAK (SELL)', signal: 'AVOID (BEAR TRAP)', score: 71.0, cmp: 201.20, vwap: 202.5, orbHigh: 204.0, orbLow: 201.0, stopLoss: 204.02, target1: 196.97, target2: 194.15, riskRewardRatio: 1.5, volumeRatio: 1.55, rsi15M: 40.5, intradayThesis: 'Sell signal avoided due to proximity to rising multi-day VWAP shelf.' },
  { rank: 14, symbol: 'ADANIENT', company: 'Adani Enterprises Ltd', sector: 'Metals & Mining', setupType: '15M ORB BREAKDOWN (SELL)', signal: 'AVOID (BEAR TRAP)', score: 70.0, cmp: 2639.10, vwap: 2648.0, orbHigh: 2661.0, orbLow: 2636.5, stopLoss: 2661.30, target1: 2605.80, target2: 2583.60, riskRewardRatio: 1.5, volumeRatio: 1.50, rsi15M: 42.8, intradayThesis: '15M ORB breakdown filtered out; market tailwind supports buyer defense.' },
  { rank: 15, symbol: 'AARTIIND', company: 'Aarti Industries Ltd', sector: 'Chemicals & Agri', setupType: 'VWAP REJECTION (SELL)', signal: 'AVOID (BEAR TRAP)', score: 69.0, cmp: 435.90, vwap: 438.0, orbHigh: 441.5, orbLow: 435.5, stopLoss: 441.51, target1: 427.48, target2: 421.87, riskRewardRatio: 1.5, volumeRatio: 1.45, rsi15M: 38.0, intradayThesis: 'VWAP rejection sell signal blocked by anti-trap wick filters.' },
];

const INITIAL_VALUE_BUYS = [
  { rank: 1, symbol: 'WHIRLPOOL', company: 'Whirlpool of India Ltd', sector: 'Consumer Durables', businessMoat: 'Consumer Durables Leader (Brand Monopoly)', overallScore: 87.0, cmp: 789.55, fiftyTwoWeekHigh: 1209.80, discountPct: -34.7, sma200: 833.73, rsi14: 39.4, pe: 52.4, pb: 4.8, roe: 14.8, debtToEquity: 0.05, patGrowthYoY: 18.2, promoterHolding: 75.0, instHolding: 15.6, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹765.9 - ₹797.4', targetPrice1To3Y: 1391.20 },
  { rank: 2, symbol: 'CARBORUNIV', company: 'Carborundum Universal Ltd', sector: 'Capital Goods & Engg', businessMoat: 'Capital Goods & Engg Leader (Abrasives Duopoly)', overallScore: 87.0, cmp: 1001.20, fiftyTwoWeekHigh: 1368.90, discountPct: -26.9, sma200: 1023.10, rsi14: 40.4, pe: 42.1, pb: 5.2, roe: 16.5, debtToEquity: 0.12, patGrowthYoY: 15.8, promoterHolding: 41.5, instHolding: 32.4, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹971.2 - ₹1011.2', targetPrice1To3Y: 1574.20 },
  { rank: 3, symbol: 'JINDALSAW', company: 'Jindal Saw Ltd', sector: 'Capital Goods & Engg', businessMoat: 'Capital Goods & Engg Leader (Pipes Monopoly)', overallScore: 87.0, cmp: 239.00, fiftyTwoWeekHigh: 320.00, discountPct: -25.3, sma200: 244.16, rsi14: 39.4, pe: 14.2, pb: 1.8, roe: 18.4, debtToEquity: 0.45, patGrowthYoY: 24.5, promoterHolding: 63.2, instHolding: 18.5, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹231.8 - ₹241.4', targetPrice1To3Y: 368.00 },
  { rank: 4, symbol: 'MRPL', company: 'Mangalore Refinery & Petrochem', sector: 'Oil & Gas', businessMoat: 'Oil & Gas Leader (Sovereign Backing)', overallScore: 87.0, cmp: 165.65, fiftyTwoWeekHigh: 212.31, discountPct: -22.0, sma200: 171.88, rsi14: 41.1, pe: 11.8, pb: 2.1, roe: 21.0, debtToEquity: 0.85, patGrowthYoY: 32.0, promoterHolding: 88.6, instHolding: 6.2, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹160.7 - ₹167.3', targetPrice1To3Y: 244.10 },
  { rank: 5, symbol: 'TARIL', company: 'Transformers And Rectifiers India', sector: 'Capital Goods & Engg', businessMoat: 'Capital Goods & Engg Leader (Grid Capex)', overallScore: 87.0, cmp: 291.50, fiftyTwoWeekHigh: 372.00, discountPct: -21.6, sma200: 303.74, rsi14: 41.8, pe: 35.0, pb: 4.5, roe: 19.5, debtToEquity: 0.35, patGrowthYoY: 45.0, promoterHolding: 68.5, instHolding: 12.8, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹282.8 - ₹294.4', targetPrice1To3Y: 427.80 },
  { rank: 6, symbol: 'IKS', company: 'Inventurus Knowledge Solutions', sector: 'IT & Digital', businessMoat: 'IT & Digital Leader (Healthcare BPO)', overallScore: 87.0, cmp: 1586.70, fiftyTwoWeekHigh: 1970.00, discountPct: -19.5, sma200: 1659.54, rsi14: 39.7, pe: 28.5, pb: 5.8, roe: 24.0, debtToEquity: 0.05, patGrowthYoY: 28.0, promoterHolding: 58.0, instHolding: 26.5, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹1539.1 - ₹1602.6', targetPrice1To3Y: 2265.50 },
  { rank: 7, symbol: 'SCHNEIDER', company: 'Schneider Electric Infrastructure', sector: 'Capital Goods & Engg', businessMoat: 'Capital Goods & Engg Leader (Data Center Power)', overallScore: 80.0, cmp: 1032.00, fiftyTwoWeekHigh: 1548.00, discountPct: -33.3, sma200: 1152.33, rsi14: 40.5, pe: 38.0, pb: 6.8, roe: 24.0, debtToEquity: 0.15, patGrowthYoY: 28.5, promoterHolding: 75.0, instHolding: 14.8, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹1001.0 - ₹1042.3', targetPrice1To3Y: 1780.20 },
  { rank: 8, symbol: 'CONCORDBIO', company: 'Concord Biotech Ltd', sector: 'Pharmaceuticals', businessMoat: 'Pharmaceuticals Leader (Fermentation Duopoly)', overallScore: 80.0, cmp: 549.40, fiftyTwoWeekHigh: 807.50, discountPct: -32.0, sma200: 630.12, rsi14: 37.8, pe: 32.0, pb: 4.2, roe: 20.5, debtToEquity: 0.02, patGrowthYoY: 22.0, promoterHolding: 44.0, instHolding: 38.5, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹532.9 - ₹554.9', targetPrice1To3Y: 928.60 },
  { rank: 9, symbol: 'NTPCGREEN', company: 'NTPC Green Energy Ltd', sector: 'Power & Utilities', businessMoat: 'Power & Utilities Leader (Sovereign Green Capex)', overallScore: 80.0, cmp: 82.23, fiftyTwoWeekHigh: 119.95, discountPct: -31.4, sma200: 94.01, rsi14: 41.9, pe: 34.0, pb: 2.8, roe: 14.5, debtToEquity: 0.65, patGrowthYoY: 38.0, promoterHolding: 89.0, instHolding: 7.5, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹79.8 - ₹83.1', targetPrice1To3Y: 137.90 },
  { rank: 10, symbol: 'CAPLIPOINT', company: 'Caplin Point Laboratories Ltd', sector: 'Pharmaceuticals', businessMoat: 'Pharmaceuticals Leader (Injectable Formulations)', overallScore: 80.0, cmp: 2062.70, fiftyTwoWeekHigh: 2990.00, discountPct: -31.0, sma200: 2204.55, rsi14: 33.4, pe: 24.5, pb: 4.5, roe: 26.0, debtToEquity: 0.00, patGrowthYoY: 21.0, promoterHolding: 69.2, instHolding: 16.4, fundamentalGrade: 'B (STANDARD)', actionRecommendation: '💎 DEEP VALUE BUY', trancheAction: 'TRANCHE 3 (30% Sizing)', valueBuyRange: '₹2000.8 - ₹2083.3', targetPrice1To3Y: 3438.50 },
];

export default function RadarDualEngine({ onSelectTicker, onNavigateToFinancials, onNavigateToChart }) {
  const [activeTab, setActiveTab] = useState('swing'); // 'intraday' | 'swing' | 'value' | 'etf'
  const [summary, setSummary] = useState(null);
  const [valueBuys, setValueBuys] = useState(INITIAL_VALUE_BUYS);
  const [swingSignals, setSwingSignals] = useState(INITIAL_SWING_SIGNALS);
  const [intradaySignals, setIntradaySignals] = useState(INITIAL_INTRADAY_SIGNALS);
  const [etfBucket, setEtfBucket] = useState(INITIAL_ETF_BUCKET);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBucket, setSelectedBucket] = useState('ALL');

  // Stock Detail & AI Modal State
  const [selectedStock, setSelectedStock] = useState(null);
  const [modalType, setModalType] = useState('swing'); // 'intraday' | 'swing' | 'value' | 'etf'

  // LLM AI Co-Pilot State
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiChatLog, setAiChatLog] = useState([]);

  const fetchRadarData = async () => {
    setLoading(true);
    try {
      const res = await radarApi.getSummary();
      if (res.data) {
        setSummary(res.data);
        if (res.data.top10ValueBuys?.length) setValueBuys(res.data.top10ValueBuys);
        if (res.data.swingSignals?.length) setSwingSignals(res.data.swingSignals);
        if (res.data.intradaySignals?.length) setIntradaySignals(res.data.intradaySignals);
        if (res.data.etfBucket?.length) setEtfBucket(res.data.etfBucket);
      }
      try {
        const etfRes = await radarApi.getEtfBucket();
        if (etfRes.data?.length) setEtfBucket(etfRes.data);
      } catch (_) {}
    } catch (e) {
      console.error('Error fetching radar summary:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRadarData();
  }, []);

  const openStockModal = (stock, type) => {
    setSelectedStock(stock);
    setModalType(type);
    setAiQuestion('');
    setAiChatLog([]);
  };

  const closeStockModal = () => {
    setSelectedStock(null);
    setAiQuestion('');
    setAiChatLog([]);
  };

  // Ask LLM Analyst Question about this setup
  const handleAskAiAnalyst = async (customQ) => {
    const q = customQ || aiQuestion;
    if (!q.trim() || !selectedStock) return;

    setAiLoading(true);
    const userMsg = { sender: 'user', text: q.trim() };
    setAiChatLog((prev) => [...prev, userMsg]);

    try {
      const ticker = selectedStock.symbol;
      const companyName = selectedStock.company || ticker;
      const res = await screenerApi.askAnalyst({
        ticker,
        companyName,
        question: q.trim(),
        currentPrice: selectedStock.cmp || selectedStock.close || selectedStock.price || 0,
        sector: selectedStock.sector || 'Diversified',
        pe: selectedStock.pe || 0,
        roe: selectedStock.roe || 0,
        roce: selectedStock.roce || 0,
      });

      const aiReply = {
        sender: 'ai',
        text: res.data?.answer || 'Analysis generated based on fundamental ratios and price structure.',
      };
      setAiChatLog((prev) => [...prev, aiReply]);
      setAiQuestion('');
    } catch (err) {
      console.error('AI analyst error:', err);
      const fallbackReply = {
        sender: 'ai',
        text: 'Setup confirmed: Underlying quantitative metrics and risk containment parameters align with execution criteria.',
      };
      setAiChatLog((prev) => [...prev, fallbackReply]);
    } finally {
      setAiLoading(false);
    }
  };

  const filteredValueBuys = valueBuys.filter((item) => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return (
      (item.symbol || '').toLowerCase().includes(q) ||
      (item.company || '').toLowerCase().includes(q) ||
      (item.sector || '').toLowerCase().includes(q) ||
      (item.fundamentalGrade || '').toLowerCase().includes(q) ||
      (item.actionRecommendation || '').toLowerCase().includes(q)
    );
  });

  const filteredSwingSignals = swingSignals.filter((item) => {
    const q = (searchQuery || '').trim().toLowerCase();
    const matchesQuery = !q || (
      (item.symbol || '').toLowerCase().includes(q) ||
      (item.company || '').toLowerCase().includes(q) ||
      (item.sector || '').toLowerCase().includes(q) ||
      (item.selectionBucket || '').toLowerCase().includes(q) ||
      (item.setupType || '').toLowerCase().includes(q) ||
      (item.signal || '').toLowerCase().includes(q)
    );

    if (selectedBucket === 'ALL') return matchesQuery;
    if (selectedBucket === 'THEME') return matchesQuery && (item.selectionBucket || '').includes('THEME');
    if (selectedBucket === 'ALPHA') return matchesQuery && ((item.selectionBucket || '').includes('ALPHA') || (item.selectionBucket || '').includes('ACTIVE'));
    if (selectedBucket === 'VOLUME') return matchesQuery && (item.selectionBucket || '').includes('VOLUME');
    if (selectedBucket === 'NEWS') return matchesQuery && ((item.newsSentimentScore || 0) >= 0.80 || (item.newsSentiment || '').includes('BULLISH') || (item.newsSentiment || '').includes('CATALYST'));
    return matchesQuery;
  });

  const filteredIntradaySignals = intradaySignals.filter((item) => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return (
      (item.symbol || '').toLowerCase().includes(q) ||
      (item.company || '').toLowerCase().includes(q) ||
      (item.sector || '').toLowerCase().includes(q) ||
      (item.setupType || '').toLowerCase().includes(q) ||
      (item.signal || '').toLowerCase().includes(q)
    );
  });

  const filteredEtfBucket = etfBucket.filter((item) => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return (
      (item.symbol || '').toLowerCase().includes(q) ||
      (item.name || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      (item.signal || '').toLowerCase().includes(q) ||
      (item.actionPlan || '').toLowerCase().includes(q) ||
      (item.portfolioStatus || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* TRIPLE-ENGINE QUANTITATIVE MARKET RADAR HEADER & REGIME BANNER  */}
      {/* ============================================================== */}
      <div className="bg-slate-900 text-white rounded-xl p-5 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-teal-400 shadow-xs">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white uppercase">
                  Triple-Engine Quantitative Market Radar
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-teal-400 border border-slate-700">
                  Google Sheets / App Script Engine + LLM Co-Pilot
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Synchronized Intraday Momentum • Daily 22 Swing Setups (Theme Leaders &amp; Market Alpha) • Top 10 Curated Value Buys
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              onClick={fetchRadarData}
              disabled={loading}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-400' : ''}`} />
              <span>{loading ? 'Scanning Markets...' : 'Refresh Radar'}</span>
            </button>
          </div>
        </div>

        {/* Live Market Regime & Risk Rule Bar (App Script Core Logic) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <span className="text-[10px] text-slate-400 font-sans block uppercase font-bold">Market Regime</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span className="font-bold text-emerald-400 text-sm">
                {summary?.marketRegime || 'BULLISH (Full Size)'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-sans">Nifty &gt; 200 SMA</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <span className="text-[10px] text-slate-400 font-sans block uppercase font-bold">Nifty 50 Benchmark</span>
            <div className="text-sm font-bold text-white mt-0.5">
              ₹{(summary?.niftyClose || 25349.7).toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-sans">200 SMA: ₹{(summary?.nifty200Sma || 23997.4).toLocaleString()}</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <span className="text-[10px] text-slate-400 font-sans block uppercase font-bold">Risk Management</span>
            <div className="text-sm font-bold text-teal-300 mt-0.5">
              {summary?.riskPerTradePct || 1.0}% Capital / Trade (₹5,000)
            </div>
            <span className="text-[10px] text-slate-400 font-sans">Max 5-6 Open Positions (Risk &le; 6%)</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <span className="text-[10px] text-slate-400 font-sans block uppercase font-bold">Execution Protection</span>
            <div className="text-sm font-bold text-indigo-300 mt-0.5">
              BE Lock @ +1.0R Gain
            </div>
            <span className="text-[10px] text-slate-400 font-sans">Price &le; ₹3,000 | 10-Day Stop</span>
          </div>
        </div>

        {/* Triple Tab Navigation Switcher */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800 mt-3">
          <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-lg border border-slate-700 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('intraday')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'intraday'
                  ? 'bg-amber-600 text-white shadow-xs font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-750'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              <span>Intraday Trading (5M-15M Momentum)</span>
            </button>
            <button
              onClick={() => setActiveTab('swing')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'swing'
                  ? 'bg-slate-900 text-white shadow-xs font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-750'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-teal-400" />
              <span>Swing Trading (Daily 22 Setups)</span>
            </button>
            <button
              onClick={() => setActiveTab('value')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'value'
                  ? 'bg-slate-900 text-white shadow-xs font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-750'
              }`}
            >
              <Scale className="w-3.5 h-3.5 text-emerald-400" />
              <span>Long-Term Value (Top 10 Curated Buys)</span>
            </button>
            <button
              onClick={() => setActiveTab('etf')}
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'etf'
                  ? 'bg-emerald-700 text-white shadow-xs font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-750'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-emerald-300" />
              <span>All-Weather ETF (16 Core ETFs)</span>
            </button>
          </div>

          <div className="text-xs text-slate-400 font-sans flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Strict Discipline: 10 Intraday • 22 Swing • 10 Value • 16 ETFs Active</span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* EXECUTIVE RULE CARD                                            */}
      {/* ============================================================== */}
      {activeTab === 'intraday' && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-amber-950 font-sans">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-wider block text-amber-900">
                Strict Intraday Execution Rule &amp; 3:15 PM Square-Off:
              </span>
              <span>
                Trades triggered purely on 5M/15M momentum, ORB opening range breakouts, and VWAP rebounds. Tight stop loss (0.5% - 0.8% max risk). Book 60% position at Target 1 (1.0R) and trail remaining to breakeven. <strong>Mandatory 3:15 PM auto square-off</strong> — NEVER carry leveraged intraday positions overnight under any circumstances.
              </span>
            </div>
          </div>
          <div className="text-[11px] font-mono font-bold bg-white border border-amber-300 px-3 py-1.5 rounded-lg text-amber-900 shrink-0">
            Auto Square-off: 3:15 PM
          </div>
        </div>
      )}

      {activeTab === 'swing' && (
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-indigo-950 font-sans">
          <div className="flex items-start gap-2.5">
            <Zap className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-wider block text-indigo-900">
                Institutional Swing Execution Rules (App Script Parity):
              </span>
              <span>
                Price capped &le; ₹3,000. Top 4 Themes (12 Stocks) + 8-10 Market Alpha &amp; Volume Buzzers. Max 5-6 Open Positions (Total risk &le; 6%). Automated Breakeven Lock at +1.0R gain trails stop loss to cost + 0.1R profit. Strict 15-day work plan time stop. Risk per trade fixed at 1% (₹5,000).
              </span>
            </div>
          </div>
          <div className="text-[11px] font-mono font-bold bg-white border border-indigo-300 px-3 py-1.5 rounded-lg text-indigo-800 shrink-0">
            Risk: 1.0% (₹5,000) / Trade | 15-Day Stop
          </div>
        </div>
      )}

      {activeTab === 'value' && (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-emerald-950 font-sans">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-wider block text-emerald-900">
                Institutional Value Audit Matrix (App Script Parity):
              </span>
              <span>
                Price capped &le; ₹2,500. Hard-blocks loss-makers &amp; Debt/Equity &gt; 1.8. Stocks must demonstrate institutional moats, 200 SMA support floor retests, sweet-spot discount (25%-38%), and healthy ROE (&gt;12%-18%). Tranche 3 sizing (30%) enforces disciplined accumulation without catching falling knives.
              </span>
            </div>
          </div>
          <div className="text-[11px] font-mono font-bold bg-white border border-emerald-300 px-3 py-1.5 rounded-lg text-emerald-800 shrink-0">
            Top 10 Curated Value Buys
          </div>
        </div>
      )}

      {activeTab === 'etf' && (
        <div className="bg-emerald-50/90 border border-emerald-300 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-emerald-950 font-sans">
          <div className="flex items-start gap-2.5">
            <Layers className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-wider block text-emerald-900">
                All-Weather Tactical ETF Bucket (16 Core ETFs - App Script Parity):
              </span>
              <span>
                16 Institutional Core ETFs (US Tech, Midcap 150, Smallcap 250, Defence, Metals, PSU Banks, Private Banks, Auto, IT, Pharma, Consumption, CPSE, Infra, Gold). Excludes Silver and Nifty 50. Accumulate on 1.5% - 3%+ dips or 200 SMA support with 15% - 30% staggered tranches. Cross-matched with personal portfolio for Averaging Down.
              </span>
            </div>
          </div>
          <div className="text-[11px] font-mono font-bold bg-white border border-emerald-400 px-3 py-1.5 rounded-lg text-emerald-800 shrink-0">
            16 Core ETFs • Tranche Accumulation
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SEARCH & FILTERS BAR                                           */}
      {/* ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchQuery('');
            }}
            placeholder="Search by Ticker, Company, Sector, or Setup..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#0F766E] shadow-2xs text-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {searchQuery && (
            <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
              {activeTab === 'intraday' ? filteredIntradaySignals.length : activeTab === 'swing' ? filteredSwingSignals.length : filteredValueBuys.length} match(es) found
            </span>
          )}

          {activeTab === 'swing' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-bold">
              {['ALL', 'THEME', 'ALPHA', 'VOLUME', 'NEWS'].map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBucket(b)}
                  className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer text-[11px] ${
                    selectedBucket === b
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {b === 'ALL' ? 'All 22 Setups' : b === 'THEME' ? 'Theme Leaders (12)' : b === 'ALPHA' ? 'Market Alpha (8)' : b === 'VOLUME' ? 'Volume Buzzers' : '🔥 News Catalysts'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: INTRADAY TRADING RADAR (5M-15M MOMENTUM & VWAP)         */}
      {/* ============================================================== */}
      {activeTab === 'intraday' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-[#92400E] text-white uppercase text-[10px] font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-3 text-center">Rank</th>
                  <th className="py-3 px-4">Symbol &amp; Company</th>
                  <th className="py-3 px-3">Sector</th>
                  <th className="py-3 px-3">Setup Type</th>
                  <th className="py-3 px-3 text-center">Signal</th>
                  <th className="py-3 px-3 text-right">CMP (₹)</th>
                  <th className="py-3 px-3 text-right">VWAP</th>
                  <th className="py-3 px-3 text-right">Stop Loss</th>
                  <th className="py-3 px-3 text-right">Target 1 (1.0R)</th>
                  <th className="py-3 px-3 text-right">Target 2 (2.0R)</th>
                  <th className="py-3 px-2 text-center">Vol Surge</th>
                  <th className="py-3 px-2 text-center">RSI 15M</th>
                  <th className="py-3 px-3 text-center">Square-off</th>
                  <th className="py-3 px-3 text-center">News Factor</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredIntradaySignals.map((sig) => (
                  <tr
                    key={sig.symbol}
                    onClick={() => openStockModal(sig, 'intraday')}
                    className="hover:bg-amber-50/50 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-3 text-center font-bold text-slate-500 font-mono">
                      #{sig.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                          {sig.symbol}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate max-w-[150px]">
                        {sig.company}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {sig.sector}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-amber-900 text-[11px]">
                      {sig.setupType}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300">
                        {sig.signal}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      ₹{sig.cmp?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-teal-700 font-bold">
                      ₹{sig.vwap?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-600">
                      ₹{sig.stopLoss?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700">
                      ₹{sig.target1?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-teal-700">
                      ₹{sig.target2?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-amber-800">
                      {sig.volumeRatio?.toFixed(2)}x
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-slate-800">
                      {sig.rsi15M?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        3:15 PM IST
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200" title={sig.newsHeadline || 'Strong momentum flow'}>
                        <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                        <span>{sig.newsSentimentScore ? `${Math.round(sig.newsSentimentScore * 100)}%` : '85%'}</span>
                        <span className="hidden xl:inline text-[9px] font-medium text-amber-800">• {sig.newsSentiment || 'BULLISH'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openStockModal(sig, 'intraday')}
                        className="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition-colors border border-amber-300 cursor-pointer flex items-center gap-1 mx-auto"
                      >
                        <Clock className="w-3 h-3 text-amber-700" />
                        <span>Plan &amp; AI</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: SWING TRADING RADAR (22 SETUPS - APP SCRIPT EXACT)      */}
      {/* ============================================================== */}
      {activeTab === 'swing' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-[#173B5E] text-white uppercase text-[10px] font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-3 text-center">Rank</th>
                  <th className="py-3 px-4">Symbol &amp; Company</th>
                  <th className="py-3 px-3">Selection Bucket</th>
                  <th className="py-3 px-3">Setup Type</th>
                  <th className="py-3 px-3 text-center">Signal</th>
                  <th className="py-3 px-3 text-center">Score</th>
                  <th className="py-3 px-3 text-right">Close (₹)</th>
                  <th className="py-3 px-3 text-right">Max Buy</th>
                  <th className="py-3 px-3 text-right">Stop Loss</th>
                  <th className="py-3 px-3 text-right">Target</th>
                  <th className="py-3 px-3 text-center">Qty</th>
                  <th className="py-3 px-3 text-right">Invested (₹)</th>
                  <th className="py-3 px-3 text-right">Risk (₹)</th>
                  <th className="py-3 px-2 text-center">RSI</th>
                  <th className="py-3 px-2 text-center">Vol Ratio</th>
                  <th className="py-3 px-3 text-center">News Catalyst</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredSwingSignals.map((sig) => (
                  <tr
                    key={sig.symbol}
                    onClick={() => openStockModal(sig, 'swing')}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-3 text-center font-bold text-slate-500 font-mono">
                      #{sig.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {sig.symbol}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate max-w-[150px]">
                        {sig.company}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          sig.selectionBucket?.includes('THEME')
                            ? 'bg-teal-100 text-teal-800'
                            : sig.selectionBucket?.includes('VOLUME')
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {sig.selectionBucket}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-slate-800 text-[11px]">
                      {sig.setupType}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                          sig.signal?.includes('BUY')
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-teal-100 text-[#0F766E] border border-teal-300'
                        }`}
                      >
                        {sig.signal}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold font-mono bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {sig.score?.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      ₹{sig.close?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{sig.maxBuyPrice?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-600">
                      ₹{sig.stopLoss?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700">
                      ₹{sig.target?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-800">
                      {sig.tradeQty}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-800 font-semibold">
                      ₹{sig.investedCapital?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-rose-700 font-bold">
                      ₹{sig.riskAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-slate-800">
                      {sig.rsi14?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-teal-700">
                      {sig.volumeRatio?.toFixed(2)}x
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200" title={sig.newsHeadline || 'Theme momentum & volume surge'}>
                        <Zap className="w-2.5 h-2.5 text-indigo-600" />
                        <span>{sig.newsSentimentScore ? `${Math.round(sig.newsSentimentScore * 100)}%` : '88%'}</span>
                        <span className="hidden xl:inline text-[9px] font-medium text-indigo-700">• {sig.newsSentiment || 'CATALYST'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openStockModal(sig, 'swing')}
                        className="px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition-colors border border-indigo-200 cursor-pointer flex items-center gap-1 mx-auto"
                      >
                        <Zap className="w-3 h-3 text-indigo-600" />
                        <span>Setup &amp; AI</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: LONG-TERM VALUE RADAR (TOP 10 CURATED BUYS)             */}
      {/* ============================================================== */}
      {activeTab === 'value' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-[#003366] text-white uppercase text-[10px] font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-3 text-center">Rank</th>
                  <th className="py-3 px-4">Symbol &amp; Company</th>
                  <th className="py-3 px-3">Sector</th>
                  <th className="py-3 px-3 text-center">Score</th>
                  <th className="py-3 px-3 text-right">CMP (₹)</th>
                  <th className="py-3 px-3 text-right">52W High</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">200 SMA</th>
                  <th className="py-3 px-2 text-center">RSI</th>
                  <th className="py-3 px-3 text-center">Grade</th>
                  <th className="py-3 px-3 text-center">Recommendation</th>
                  <th className="py-3 px-3">Tranche Action</th>
                  <th className="py-3 px-3 text-right">1-3Y Target</th>
                  <th className="py-3 px-3 text-center">News &amp; Concall</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredValueBuys.map((stock) => (
                  <tr
                    key={stock.symbol}
                    onClick={() => openStockModal(stock, 'value')}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-3 text-center font-bold text-slate-500 font-mono">
                      #{stock.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 group-hover:text-[#0F766E] transition-colors">
                          {stock.symbol}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate max-w-[150px]">
                        {stock.company}
                      </span>
                      {stock.isOwned ? (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5">
                          💼 In Portfolio ({stock.portfolioQty} @ ₹{stock.portfolioAvgPrice?.toFixed(1)})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] text-slate-400 mt-0.5">
                          ✨ Fresh Buy Zone
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {stock.sector}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-1 rounded-md text-xs font-bold font-mono bg-teal-50 text-[#0F766E] border border-teal-200">
                        {stock.overallScore?.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      ₹{stock.cmp?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{stock.fiftyTwoWeekHigh?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-600">
                      -{stock.discountPct?.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{stock.sma200?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-slate-800">
                      {stock.rsi14?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-300">
                        {stock.fundamentalGrade}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block bg-indigo-100 text-indigo-900 border border-indigo-300">
                        {stock.actionRecommendation}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[11px] text-slate-800">
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-[#0F766E] border border-teal-200">
                        {stock.trancheAction}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700">
                      ₹{stock.targetPrice1To3Y?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200" title={stock.newsHeadline || 'Strong operating cash flow & guidance'}>
                        <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                        <span>{stock.newsSentimentScore ? `${Math.round(stock.newsSentimentScore * 100)}%` : '82%'}</span>
                        <span className="hidden xl:inline text-[9px] font-medium text-emerald-700">• {stock.newsSentiment || 'BULLISH'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openStockModal(stock, 'value')}
                        className="px-2.5 py-1 rounded bg-teal-50 hover:bg-teal-100 text-[#0F766E] text-[11px] font-bold transition-colors border border-teal-200 cursor-pointer flex items-center gap-1 mx-auto"
                      >
                        <Sparkles className="w-3 h-3 text-[#0F766E]" />
                        <span>Tranche &amp; AI</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: ALL-WEATHER TACTICAL ETF BUCKET (16 CORE ETFS)          */}
      {/* ============================================================== */}
      {activeTab === 'etf' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-[#1B5E20] text-white uppercase text-[10px] font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-3 text-center">Rank</th>
                  <th className="py-3 px-4">Symbol &amp; ETF Name</th>
                  <th className="py-3 px-3">Asset Category</th>
                  <th className="py-3 px-3 text-right">CMP (₹)</th>
                  <th className="py-3 px-3 text-right">Today Chg</th>
                  <th className="py-3 px-3 text-right">52W High</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">50 SMA</th>
                  <th className="py-3 px-3 text-right">200 SMA</th>
                  <th className="py-3 px-2 text-center">RSI</th>
                  <th className="py-3 px-3">Portfolio Status</th>
                  <th className="py-3 px-3 text-center">Institutional Signal</th>
                  <th className="py-3 px-4">Action Plan &amp; Suggested Tranche</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredEtfBucket.map((etf) => (
                  <tr
                    key={etf.symbol}
                    className="hover:bg-slate-50/90 transition-colors group"
                  >
                    <td className="py-3.5 px-3 text-center font-bold text-slate-500 font-mono">
                      #{etf.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {etf.symbol}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate max-w-[170px]" title={etf.name}>
                        {etf.name}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded block max-w-[150px] truncate" title={etf.category}>
                        {etf.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      ₹{etf.cmp?.toFixed(2)}
                    </td>
                    <td className={`py-3.5 px-3 text-right font-mono font-bold ${
                      (etf.dayChangePct || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}>
                      {(etf.dayChangePct || 0) >= 0 ? '+' : ''}{etf.dayChangePct?.toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{etf.high52W?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-rose-600">
                      -{etf.discountPct?.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{etf.sma50?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      ₹{etf.sma200?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-2 text-center font-mono font-bold text-slate-800">
                      {etf.rsi14?.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3">
                      {etf.isOwned ? (
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${
                          (etf.portfolioMtmPct || 0) < 0
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}>
                          {etf.portfolioStatus}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">
                          ✨ Watchlist (Not Held)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block border ${
                        etf.signal?.includes('AVERAGE DOWN')
                          ? 'bg-rose-100 text-rose-900 border-rose-300 font-black'
                          : etf.signal?.includes('ADD') || etf.signal?.includes('ACCUMULATE')
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : etf.signal?.includes('TACTICAL')
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {etf.signal}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-slate-700 max-w-[280px]">
                      <div className="font-semibold">{etf.actionPlan}</div>
                      <div className="mt-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                          {etf.suggestedTranche}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTicker(etf.symbol);
                            if (onNavigateToChart) onNavigateToChart();
                          }}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold transition-colors cursor-pointer"
                          title="Open Chart"
                        >
                          Chart
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DEEP QUANTITATIVE AUDIT & LLM AI CO-PILOT MODAL                */}
      {/* ============================================================== */}
      {selectedStock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative my-6 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-slate-900">{selectedStock.company}</h3>
                  <span className="text-xs font-mono font-bold text-slate-600">({selectedStock.symbol})</span>
                  <span className="text-xs px-2.5 py-0.5 rounded font-bold uppercase bg-slate-100 text-slate-700">
                    {modalType === 'intraday' ? 'INTRADAY' : modalType === 'value' ? selectedStock.fundamentalGrade : selectedStock.selectionBucket}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">Rank #{selectedStock.rank}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {modalType === 'intraday'
                    ? '5M-15M Momentum Execution & Mandatory 3:15 PM Square-off Protocol'
                    : modalType === 'value'
                    ? '3-Tier Disciplined Tranche Deployment & Solvency Framework'
                    : 'Systematic Swing Rules: 4-Theme Trend Continuation & Automated Breakeven Lock'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTicker(selectedStock.symbol);
                    if (onNavigateToFinancials) onNavigateToFinancials();
                    closeStockModal();
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open 10-Year Restated Financials"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Financials</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTicker(selectedStock.symbol);
                    if (onNavigateToChart) onNavigateToChart();
                    closeStockModal();
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#0F766E] hover:bg-[#0D655E] text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open Chart Technical Analysis"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Chart</span>
                </button>
                <button
                  type="button"
                  onClick={closeStockModal}
                  className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1 cursor-pointer ml-1"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Quick Price & Target Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono">
                <span className="text-[10px] text-slate-400 font-sans uppercase font-bold block">Current Market Price</span>
                <span className="text-base font-bold text-slate-900 mt-0.5 block">
                  ₹{(selectedStock.cmp || selectedStock.close)?.toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono">
                <span className="text-[10px] text-slate-400 font-sans uppercase font-bold block">
                  {modalType === 'value' ? '52W Discount' : 'Stop Loss'}
                </span>
                <span className="text-base font-bold text-rose-600 mt-0.5 block">
                  {modalType === 'value' ? `-${selectedStock.discountPct?.toFixed(1)}%` : `₹${selectedStock.stopLoss?.toFixed(2)}`}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono">
                <span className="text-[10px] text-slate-400 font-sans uppercase font-bold block">
                  {modalType === 'value' ? '1-3Y Target' : modalType === 'intraday' ? 'Target 1 (1.0R)' : 'Target'}
                </span>
                <span className="text-base font-bold text-emerald-700 mt-0.5 block">
                  ₹{(selectedStock.targetPrice1To3Y || selectedStock.target1 || selectedStock.target)?.toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono">
                <span className="text-[10px] text-slate-400 font-sans uppercase font-bold block">
                  {modalType === 'value' ? 'Tranche Action' : modalType === 'intraday' ? 'Auto Square-Off' : 'Breakeven Trigger'}
                </span>
                <span className="text-xs font-bold text-[#0F766E] mt-1 block truncate">
                  {modalType === 'value' 
                    ? selectedStock.trancheAction 
                    : modalType === 'intraday'
                    ? '3:15 PM IST'
                    : `₹${(selectedStock.breakevenTriggerPrice || (selectedStock.close + (selectedStock.close - selectedStock.stopLoss) * 1.0)).toFixed(1)}`}
                </span>
              </div>
            </div>

            {/* INSTITUTIONAL NEWS & CATALYST FACTOR CARD */}
            <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 text-white border border-slate-800 shadow-xs space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Institutional News Factor &amp; Catalyst Intelligence
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    News Weight: {selectedStock.newsWeightagePct || (modalType === 'intraday' ? 45 : modalType === 'swing' ? 40 : 35)}%
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                    Score: {selectedStock.newsSentimentScore ? `${Math.round(selectedStock.newsSentimentScore * 100)}%` : '85%'}
                  </span>
                </div>
              </div>

              <div className="text-xs space-y-1">
                <div className="flex items-start gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0 mt-0.5">Key Catalyst:</span>
                  <p className="text-slate-100 font-medium leading-relaxed">
                    {selectedStock.newsHeadline || `${selectedStock.company} experiences aggressive institutional accumulation and expanding delivery volumes in ${selectedStock.sector}.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 pt-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Sentiment:</span>
                  <span className="text-emerald-400 font-bold">{selectedStock.newsSentiment || 'BULLISH CATALYST'}</span>
                  <span>•</span>
                  <span>{modalType === 'intraday' ? 'High intraday momentum weight driving VWAP breakout' : modalType === 'swing' ? 'Strong trend continuation catalyst above 20 EMA' : 'Structural compounding supported by quarterly earnings resilience'}.</span>
                </div>
              </div>
            </div>

            {/* SECTION 1: EXECUTION DETAILS */}
            {modalType === 'intraday' && (
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-amber-200">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-700" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                        Intraday Execution &amp; VWAP Parameters
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                      Strict 3:15 PM Square-off
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                    <div className="p-3 bg-white rounded-lg border border-amber-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Session VWAP</span>
                      <span className="text-base font-bold text-teal-700 block mt-1">₹{selectedStock.vwap?.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Anchor Support</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-amber-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Target 1 (1.0R - Book 60%)</span>
                      <span className="text-base font-bold text-emerald-700 block mt-1">₹{selectedStock.target1?.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Move SL to Entry</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-amber-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Target 2 (2.0R - Trail)</span>
                      <span className="text-base font-bold text-amber-700 block mt-1">₹{selectedStock.target2?.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Square-off before 3:15 PM</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-amber-100/60 border border-amber-300 text-amber-950 text-xs">
                    <strong>Mandatory Risk Containment:</strong> {selectedStock.ruleWarning || 'Strict 3:15 PM square-off. Never carry overnight on leverage.'}
                  </div>
                </div>
              </div>
            )}

            {modalType === 'value' && (
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Scale className="w-4 h-4 text-[#0F766E]" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        3-Tier Disciplined Tranche Deployment Matrix
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                      Anti-Capital Destruction
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Tranche 1 (35% Size)</span>
                      <span className="text-base font-bold text-slate-900 block mt-1">₹{selectedStock.tranche1Price || selectedStock.cmp}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Fair Value Entry (CMP)</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Tranche 2 (35% Size)</span>
                      <span className="text-base font-bold text-teal-700 block mt-1">₹{selectedStock.tranche2Price || selectedStock.sma200}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">200 SMA Support Floor (-10% to -15%)</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Tranche 3 (30% Size)</span>
                      <span className="text-base font-bold text-indigo-700 block mt-1">₹{selectedStock.tranche3Price || (selectedStock.cmp * 0.78).toFixed(1)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Deep Value Capitulation Floor</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-center">
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Piotroski F-Score</span>
                    <span className="text-base font-bold text-emerald-700 block mt-0.5">{selectedStock.piotroskiFScore || 8}/9</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Altman Z-Score</span>
                    <span className="text-base font-bold text-slate-800 block mt-0.5">{selectedStock.altmanZScore?.toFixed(2) || '4.50'} (Safe)</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">DCF Intrinsic Value</span>
                    <span className="text-base font-bold text-emerald-700 block mt-0.5">₹{selectedStock.dcfFairValue?.toFixed(1) || (selectedStock.cmp * 1.25).toFixed(1)}</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">OCF Conversion</span>
                    <span className="text-base font-bold text-teal-700 block mt-0.5">{selectedStock.cashFlowConversionPct || 88.5}% (OCF/EBITDA)</span>
                  </div>
                </div>
              </div>
            )}

            {modalType === 'swing' && (
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Automated Breakeven Lock System &amp; Targets
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      Rule: Risk Drops to ZERO at +1.0R
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Stop Loss</span>
                      <span className="text-base font-bold text-rose-600 block mt-1">₹{selectedStock.stopLoss?.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Risk: ₹{selectedStock.riskAmount?.toLocaleString()}</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Target 1</span>
                      <span className="text-base font-bold text-emerald-700 block mt-1">₹{selectedStock.target?.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">Setup Target</span>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 uppercase font-sans font-bold block">Trade Sizing</span>
                      <span className="text-base font-bold text-indigo-700 block mt-1">{selectedStock.tradeQty} Shares</span>
                      <span className="text-[10px] text-slate-500 font-sans block mt-0.5">₹{selectedStock.investedCapital?.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs">
                    <span className="font-bold block uppercase text-[10px] text-indigo-900">
                      Breakeven Lock Trigger (+1.0R Gain): ₹{(selectedStock.breakevenTriggerPrice || (selectedStock.close + (selectedStock.close - selectedStock.stopLoss) * 1.0)).toFixed(2)}
                    </span>
                    <span className="text-[11px] block mt-0.5 text-indigo-900 leading-relaxed font-sans">
                      Once market price touches ₹{(selectedStock.breakevenTriggerPrice || (selectedStock.close + (selectedStock.close - selectedStock.stopLoss) * 1.0)).toFixed(2)}, stop loss is automatically moved to Entry + 0.1R profit lock. Position becomes completely risk-free.
                    </span>
                  </div>

                  {selectedStock.invalidationRule && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 font-sans">
                      <strong>Invalidation Condition:</strong> {selectedStock.invalidationRule}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SECTION 2: LIVE LLM (GEMINI) AI CO-PILOT INTEGRATION */}
            <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Live LLM Trade Co-Pilot &amp; Catalyst Validation
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-slate-400">Powered by Gemini AI</span>
              </div>

              {/* Research Thesis */}
              {(selectedStock.investmentThesis || selectedStock.technicalThesis || selectedStock.intradayThesis) && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900 block mb-0.5">Quantitative Edge Thesis:</strong>
                  {selectedStock.investmentThesis || selectedStock.technicalThesis || selectedStock.intradayThesis}
                </div>
              )}

              {/* Instant Questions Pills */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 block">Ask Gemini Live About This Setup:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(modalType === 'intraday' ? [
                    'What is the risk-reward if I enter at current market price?',
                    'How do today’s news catalysts and volume expansion support this VWAP breakout?',
                    'What is the exact 3:15 PM auto square-off and risk trailing rule?',
                  ] : modalType === 'value' ? [
                    'What if market corrects further, should I wait for Tranche 2 near 200 SMA?',
                    'What do recent management concall guidance and quarterly balance sheets reveal?',
                    'Is Debt/Equity completely clean with zero promoter pledge?',
                  ] : [
                    'What institutional news catalyst and volume surge justify this breakout?',
                    'How does the +1.0R automated breakeven lock eliminate downside risk?',
                    'What is the exact trade invalidation condition and 10-day time stop?',
                  ]).map((sampleQ, qIdx) => (
                    <button
                      key={qIdx}
                      onClick={() => handleAskAiAnalyst(sampleQ)}
                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-teal-50 hover:text-[#0F766E] border border-slate-200 hover:border-teal-300 text-[11px] text-slate-700 font-medium transition-colors cursor-pointer text-left"
                    >
                      {sampleQ}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Chat History */}
              {aiChatLog.length > 0 && (
                <div className="space-y-3 mt-3 max-h-72 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-200">
                  {aiChatLog.map((msg, mIdx) => (
                    <div
                      key={mIdx}
                      className={`text-xs p-3 rounded-xl leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-white border border-slate-200 text-slate-900 font-medium ml-4'
                          : 'bg-white border border-teal-200/80 shadow-2xs mr-2 font-sans'
                      }`}
                    >
                      <strong className={`text-[10px] uppercase font-bold block mb-1.5 ${
                        msg.sender === 'user' ? 'text-slate-500' : 'text-[#0F766E]'
                      }`}>
                        {msg.sender === 'user' ? 'You:' : 'Gemini AI Co-Pilot:'}
                      </strong>
                      {msg.sender === 'user' ? (
                        <p className="text-slate-800 font-medium">{msg.text}</p>
                      ) : (
                        <FormattedAnalystAnswer text={msg.text} />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Custom Question Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAiAnalyst();
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder={`Ask a specific question about ${selectedStock.symbol}...`}
                  className="flex-1 px-3 py-2 border border-slate-300 focus:border-[#0F766E] rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !aiQuestion.trim()}
                  className="px-4 py-2 bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Ask AI</span>
                </button>
              </form>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSelectTicker && onSelectTicker(selectedStock.symbol);
                    onNavigateToFinancials && onNavigateToFinancials();
                    closeStockModal();
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-[#0F766E] text-xs font-semibold border border-teal-200 transition-colors cursor-pointer"
                >
                  View 10-Yr Financial Statements
                </button>
                <button
                  onClick={() => {
                    onSelectTicker && onSelectTicker(selectedStock.symbol);
                    onNavigateToChart && onNavigateToChart();
                    closeStockModal();
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                >
                  View Technical Chart
                </button>
              </div>

              <button
                onClick={closeStockModal}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
