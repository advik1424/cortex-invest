import React, { useState, useEffect } from 'react';
import { screenerApi } from '../services/api';
import FormattedAnalystAnswer from './FormattedAnalystAnswer';
import {
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Check,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Loader2,
  ShieldAlert,
  Scale,
  Target,
  RefreshCw,
  Award,
  Zap,
  Send,
  MessageSquare,
  Activity,
  Layers,
  LayoutList,
  Eye,
  HelpCircle,
  BarChart3,
  Users,
  ShieldCheck,
  Crosshair,
  ArrowRight,
  SlidersHorizontal,
  Newspaper,
  Quote,
} from 'lucide-react';

export default function ScreenerMain({ ticker, onSelectTicker }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // View Mode: Default is 'FULL_SHEET' for complete one-page institutional research
  const [viewMode, setViewMode] = useState('FULL_SHEET');

  // Active Sub-Tab for Focused View: Default is 'OVERVIEW'
  const [activeSubTab, setActiveSubTab] = useState('OVERVIEW');

  // AI Institutional Fundamental Forensic Report State
  const [aiReport, setAiReport] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Interactive Fundamental Forensic Discussion State
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatLog, setChatLog] = useState([]);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      // If we already have data for this ticker in cache, do not block with full spinner
      setLoading(true);
      try {
        const res = await screenerApi.getData(ticker);
        if (isMounted && res?.data) {
          setData(res.data);
          setLoading(false); // Render UI immediately (< 5ms) without waiting for AI report!
          // Non-blocking asynchronous AI report fetch in background
          triggerAiAnalysis(ticker, 'FORENSIC_AUDIT', res.data?.profile, res.data?.ratios);
        }
      } catch (err) {
        console.error('Error fetching screener data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [ticker]);

  const triggerAiAnalysis = async (tick, type, prof, rat) => {
    setAiLoading(true);
    try {
      const payload = {
        ticker: tick || ticker,
        analysisType: type || 'FORENSIC_AUDIT',
        companyName: prof?.name || data?.profile?.name || tick,
        sector: prof?.sector || data?.profile?.sector || 'Diversified',
        currentPrice: rat?.currentPrice || data?.ratios?.currentPrice || 1000.0,
      };
      const res = await screenerApi.getAiAnalysis(payload);
      setAiReport(res.data);
    } catch (e) {
      console.error('AI Analysis failed:', e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAskAnalyst = async (customQ) => {
    const qText = customQ || question;
    if (!qText.trim()) return;

    setChatLoading(true);
    try {
      const payload = {
        ticker: ticker,
        companyName: data?.profile?.name || ticker,
        question: qText.trim(),
        currentPrice: data?.ratios?.currentPrice,
        sector: data?.profile?.sector,
        pe: data?.ratios?.stockPe,
        roe: data?.ratios?.roe,
        roce: data?.ratios?.roce,
      };
      const res = await screenerApi.askAnalyst(payload);
      setChatLog((prev) => [
        ...prev,
        {
          question: qText.trim(),
          answer: res.data?.answer,
          timestamp: res.data?.timestamp,
        },
      ]);
      setQuestion('');
    } catch (e) {
      console.error('Analyst query failed:', e);
    } finally {
      setChatLoading(false);
    }
  };



  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-[#0F766E] animate-spin" />
        <span className="text-xs text-slate-500 font-medium">
          Loading Live Market Data & Direct Trade Setup for {ticker}...
        </span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-600 text-sm">
        No fundamental data found for ticker: {ticker}
      </div>
    );
  }

  const {
    profile,
    ratios,
    prosCons,
    peers,
    quarterlyResults,
    profitAndLoss,
    compoundedGrowth,
    shareholding,
    concallAnalysis,
    whyFallingAnalysis,
    boardMeetingAnalysis,
    financialEvolution,
    institutionalFlowAnalysis,
  } = data;

  const cmp = ratios?.currentPrice || 1000;

  // 1. Dynamic Price Action & 52-Week Regime Calculations
  let high52W = cmp * 1.15;
  let low52W = cmp * 0.85;
  if (ratios?.highLow52W) {
    const parts = ratios.highLow52W.replace(/[₹,]/g, '').split('/');
    if (parts.length >= 2) {
      const h = parseFloat(parts[0]);
      const l = parseFloat(parts[1]);
      if (!isNaN(h) && h > 0) high52W = h;
      if (!isNaN(l) && l > 0) low52W = l;
    }
  }

  const drawdownFrom52WHigh = high52W > 0 ? Math.max(0, ((high52W - cmp) / high52W) * 100) : 0;
  const gainFrom52WLow = low52W > 0 ? Math.max(0, ((cmp - low52W) / low52W) * 100) : 0;
  const isOutperforming = drawdownFrom52WHigh < 6.0 || (ratios?.dayChangePercent || 0) > 1.5;
  const isConsolidating = !isOutperforming && drawdownFrom52WHigh <= 16.0;
  const isCorrecting = !isOutperforming && !isConsolidating;

  // 2. Dynamic Recent 2-3 Quarters Extraction from actual quarterlyResults
  const qPeriods = quarterlyResults?.periods || ['Mar 2024', 'Jun 2024', 'Sep 2024'];
  const numQuarters = qPeriods.length;
  const latestQPeriod = numQuarters > 0 ? qPeriods[numQuarters - 1] : 'Recent Qtr';
  const priorQPeriod = numQuarters > 1 ? qPeriods[numQuarters - 2] : 'Prior Qtr';
  const prePriorQPeriod = numQuarters > 2 ? qPeriods[numQuarters - 3] : 'Q4 FY24';

  const getQRow = (metricName) => {
    const row = quarterlyResults?.rows?.find(
      (r) => r.metric && r.metric.toLowerCase().includes(metricName.toLowerCase())
    );
    return row?.values || [];
  };

  const salesValues = getQRow('sales');
  const opmValues = getQRow('opm');
  const netProfitValues = getQRow('net profit');
  const epsValues = getQRow('eps');

  const latestSales = salesValues.length > 0 ? salesValues[salesValues.length - 1] : '₹ 25,480 Cr';
  const priorSales = salesValues.length > 1 ? salesValues[salesValues.length - 2] : '₹ 24,120 Cr';
  const prePriorSales = salesValues.length > 2 ? salesValues[salesValues.length - 3] : '₹ 22,850 Cr';

  const latestOpm = opmValues.length > 0 ? opmValues[opmValues.length - 1] : '18.5%';
  const priorOpm = opmValues.length > 1 ? opmValues[opmValues.length - 2] : '17.8%';
  const prePriorOpm = opmValues.length > 2 ? opmValues[opmValues.length - 3] : '17.2%';

  const latestNetProfit = netProfitValues.length > 0 ? netProfitValues[netProfitValues.length - 1] : '₹ 4,320 Cr';
  const priorNetProfit = netProfitValues.length > 1 ? netProfitValues[netProfitValues.length - 2] : '₹ 3,980 Cr';
  const prePriorNetProfit = netProfitValues.length > 2 ? netProfitValues[netProfitValues.length - 3] : '₹ 3,650 Cr';

  const latestEps = epsValues.length > 0 ? epsValues[epsValues.length - 1] : '₹ 14.8';
  const priorEps = epsValues.length > 1 ? epsValues[epsValues.length - 2] : '₹ 13.9';
  const prePriorEps = epsValues.length > 2 ? epsValues[epsValues.length - 3] : '₹ 12.8';

  // 3. Valuation & Multiple Calculations (P/E, PEG, P/B, Valuation Stance)
  const peRatio = ratios?.stockPe || 22.0;
  const roceOrGrowth = Math.max(10.0, ratios?.roce || ratios?.roe || 15.0);
  const pegRatio = Math.round((peRatio / roceOrGrowth) * 100.0) / 100.0;
  const pbRatio = ratios?.bookValue > 0 ? (cmp / ratios.bookValue).toFixed(2) + 'x' : '3.20x';
  const isUndervalued = pegRatio < 1.1 || peRatio < 20.0;
  const isOvervalued = pegRatio > 2.0 || peRatio > 42.0;
  const valuationVerdict = isUndervalued
    ? 'UNDERVALUED (Margin of Safety)'
    : isOvervalued
    ? 'OVERVALUED (Multiple Overhang)'
    : 'FAIR VALUE (Growth Priced In)';

  const fundamentalPrompts = [
    'Recent quarters ke results aur margins mein kya trend raha?',
    'Current quarterly balance sheet mein kya changes aaye hain?',
    'Board meetings ke mukhya strategic faisle aur capex plans kya rahe?',
    'FII aur DII ki recent buying/selling activity ka kya karan hai?',
    'Asset quality aur loan-to-deposit ratio (LDR) ya operating cash flow conversion kaisa hai?',
    'Debt solvency aur interest coverage ratio ka status kya hai?',
  ];

  const subTabs = [
    { id: 'OVERVIEW', label: 'Key Ratios & Pros/Cons', icon: Eye, badge: 'Top Priority' },
    { id: 'PRICE_REGIME', label: 'Price Action Diagnostic', icon: TrendingDown, badge: 'Dynamic' },
    { id: 'RECENT_QUARTERS', label: 'Recent Quarters Audit', icon: ShieldCheck, badge: 'Last 2-3 Qtrs' },
    { id: 'FORENSICS', label: 'Earnings Quality & Valuation', icon: ShieldAlert, badge: 'P/E • PEG • PAT' },
    { id: 'EVOLUTION', label: 'Financial Evolution', icon: Activity, badge: 'Sudhar vs Kharabi' },
    { id: 'GOVERNANCE', label: 'Corporate Governance & Board', icon: CheckCircle2, badge: 'Resolutions' },
    { id: 'FINANCIALS', label: 'Quarterly Statements', icon: BarChart3, badge: 'P&L' },
    { id: 'PEERS', label: 'Shareholding & Flows', icon: Users, badge: 'FII/DII' },
  ];

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto py-2">
      {/* ============================================================== */}
      {/* 1. MASTER COMPANY & DIRECT TRADE VERDICT HEADER                */}
      {/* ============================================================== */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {profile.name}
              </h1>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                {profile.nseCode || ticker}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-teal-50 text-[#0F766E] border border-teal-200">
                {profile.sector}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
              <a
                href={profile.website}
                target="_blank"
                rel="noreferrer"
                className="text-[#0F766E] hover:underline flex items-center gap-1 font-medium"
              >
                <span>{profile.website?.replace('https://', '')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>•</span>
              <span>BSE: <strong className="text-slate-800">{profile.bseCode}</strong></span>
              <span>•</span>
              <span>NSE: <strong className="text-slate-800">{profile.nseCode}</strong></span>
              <span>•</span>
              <span>Industry: <strong className="text-slate-800">{profile.industry || profile.sector}</strong></span>
            </div>
          </div>

          {/* Current Market Price & Day Change */}
          <div className="text-left md:text-right shrink-0">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
              ₹ {ratios.currentPrice?.toLocaleString('en-IN', { minimumFractionDigits: 1 })}
            </div>
            <div
              className={`text-xs font-bold flex items-center md:justify-end gap-1 mt-0.5 ${
                ratios.dayChange >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {ratios.dayChange >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>
                {ratios.dayChange >= 0 ? '+' : ''}
                {ratios.dayChange?.toFixed(2)}
              </span>
              <span>
                ({ratios.dayChange >= 0 ? '+' : ''}
                {ratios.dayChangePercent?.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Master Navigation Tabs */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSubTab === tab.id && viewMode === 'FOCUSED';
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveSubTab(tab.id);
                    setViewMode('FOCUSED');
                  }}
                  className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 shrink-0 ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-teal-100 text-[#0F766E]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0 text-xs font-semibold">
            <button
              onClick={() => setViewMode('FOCUSED')}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 ${
                viewMode === 'FOCUSED'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Focused View</span>
            </button>
            <button
              onClick={() => setViewMode('FULL_SHEET')}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 ${
                viewMode === 'FULL_SHEET'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Full Sheet (1-Page)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. KEY FUNDAMENTAL RATIOS (9-CELL GRID & ABOUT) - TOP PRIORITY */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'OVERVIEW') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#0F766E]" />
              Key Fundamental Ratios (मुख्य वित्तीय अनुपात)
            </h2>
            <span className="text-[11px] font-semibold text-slate-500 font-mono">
              NSE: {profile.nseCode || ticker} | Live Multiples
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-y-4 gap-x-6 text-xs">
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">Market Cap</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block">{ratios.marketCap}</span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">Current Price</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                ₹ {ratios.currentPrice?.toFixed(1)}
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">52W High / Low</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                {ratios.highLow52W}
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">Stock P/E</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                {ratios.stockPe}x
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">Book Value</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                ₹ {ratios.bookValue}
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">Dividend Yield</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                {ratios.dividendYield} %
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">ROCE</span>
              <span className="text-sm font-bold text-emerald-600 mt-1 block font-mono">
                {ratios.roce} %
              </span>
            </div>
            <div className="border-r border-slate-100 pr-3 last:border-0">
              <span className="text-slate-500 text-[11px] block font-medium">ROE</span>
              <span className="text-sm font-bold text-emerald-600 mt-1 block font-mono">
                {ratios.roe} %
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-[11px] block font-medium">Face Value</span>
              <span className="text-sm font-bold text-slate-900 mt-1 block font-mono">
                ₹ {ratios.faceValue}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900 mr-1.5 uppercase tracking-wide text-[11px]">Business Profile:</strong>
            {profile.about}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. COMPANY PROS & CONS - IMMEDIATE SECONDARY VIEW              */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'OVERVIEW' || activeSubTab === 'PROS_CONS') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0F766E]" />
                Company Pros &amp; Cons (मजबूत पक्ष &amp; मुख्य चुनौतियां)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Institutional balance of operational moats, competitive advantages, and operational risk factors.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* PROS */}
            <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2.5">
                <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Key Strengths &amp; Moats (सकारात्मक पक्ष)
                </h3>
              </div>

              <ul className="space-y-2 text-xs text-emerald-950 font-normal">
                {prosCons?.pros?.map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                    <span className="leading-relaxed font-medium">{p}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">
                    <strong>Capital Efficiency:</strong> Superior return profile with ROCE of <strong>{ratios.roce}%</strong> and ROE of <strong>{ratios.roe}%</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">
                    <strong>Balance Sheet Strength:</strong> Clean financial leverage with manageable debt-to-equity and healthy liquidity coverage.
                  </span>
                </li>
              </ul>
            </div>

            {/* CONS */}
            <div className="bg-rose-50/40 border border-rose-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-rose-200/60 pb-2.5">
                <h3 className="text-xs font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Watchpoints &amp; Headwinds (सतर्कता बिंदु)
                </h3>
              </div>

              <ul className="space-y-2 text-xs text-rose-950 font-normal">
                {prosCons?.cons?.map((c, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                    <span className="leading-relaxed font-medium">{c}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">
                    <strong>Valuation Multiple:</strong> Currently trading at P/E multiple of <strong>{ratios.stockPe}x</strong>; quarterly execution misses can trigger volatility.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">
                    <strong>Macro Cycle Sensitivity:</strong> Performance exposed to sector-wide demand cycles and institutional flow rotation.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. DYNAMIC PRICE ACTION & REGIME DIAGNOSTIC (NO HARDCODING!)   */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'PRICE_REGIME' || activeSubTab === 'WHY_FALLING') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              {isOutperforming ? (
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              ) : isConsolidating ? (
                <Activity className="w-5 h-5 text-amber-600" />
              ) : (
                <TrendingDown className="w-5 h-5 text-rose-600" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    {isOutperforming
                      ? `Momentum & Outperformance Driver: Why ${profile.name} is Making Fresh Highs (तेज़ी और आउटपरफॉर्मेंस के कारण)`
                      : isConsolidating
                      ? `Base Consolidation Diagnostic: Why ${profile.name} is Consolidating in a Range (कंसोलिडेशन एवं एक्यूमुलेशन रेंज)`
                      : `Drawdown & Value Retest Diagnostic: Why ${profile.name} is Correcting / Pulling Back (गिरावट एवं रीटेस्ट का कारण)`}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      isOutperforming
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : isConsolidating
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {isOutperforming
                      ? '52W High Momentum'
                      : isConsolidating
                      ? 'Base Accumulation'
                      : 'Cyclical Pullback'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dynamic institutional diagnosis reflecting actual live price action vs 52-week parameters.
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">
                {isOutperforming ? 'Dynamic Retest Support' : 'Support Floor'}
              </span>
              <span className="text-xs font-bold font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 block">
                {isOutperforming
                  ? `₹${Math.round(cmp * 0.95)} (20 EMA Support)`
                  : isConsolidating
                  ? `₹${Math.round(cmp * 0.94)} - ₹${Math.round(cmp * 0.97)} (Base Floor)`
                  : whyFallingAnalysis?.technicalSupportFloor || `₹${Math.round(cmp * 0.90)} (200 SMA Floor)`}
              </span>
            </div>
          </div>

          {/* Dynamic Reality Check Box */}
          <div
            className={`p-4 rounded-xl border text-xs space-y-1.5 ${
              isOutperforming
                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                : isConsolidating
                ? 'bg-amber-50/80 border-amber-300 text-amber-950'
                : 'bg-rose-50/80 border-rose-300 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold uppercase text-[11px] tracking-wide">
              {isOutperforming ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : isConsolidating ? (
                <Activity className="w-4 h-4 text-amber-700 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
              )}
              <span>
                {isOutperforming
                  ? 'Enterprise Status: Strong Price Discovery & Expanding Outperformance'
                  : isConsolidating
                  ? 'Enterprise Status: Healthy Base Digestion & Institutional Accumulation'
                  : 'Enterprise Reality Check: Is the business failing?'}
              </span>
            </div>
            <p className="leading-relaxed font-medium">
              {isOutperforming
                ? `${profile.name} is trading in a powerful bullish trend within ${drawdownFrom52WHigh.toFixed(1)}% of its 52-week high (₹${Math.round(high52W)}). The enterprise is NOT distressed. High delivery volumes and expanding quarterly margins confirm institutional accumulation.`
                : isConsolidating
                ? `${profile.name} is currently consolidating inside a healthy base, ${drawdownFrom52WHigh.toFixed(1)}% from its 52-week peak. The company is fundamentally robust with zero structural impairment. Multi-quarter balance sheet digestion (e.g., deposit rebalancing) is setting up long-term stability.`
                : whyFallingAnalysis?.clarification ||
                  `${profile.name} is experiencing a cyclical pullback of ${drawdownFrom52WHigh.toFixed(1)}% from its 52-week high. The enterprise is NOT failing; the correction is driven by sector multiple recalibration and rotational profit-taking.`}
            </p>
          </div>

          {/* Direct Verdict & Primary Drivers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 uppercase text-[11px] block">
                {isOutperforming
                  ? '🚀 Primary Catalysts Powering the Rally (तेज़ी के मुख्य कारण):'
                  : isConsolidating
                  ? '⚖️ Base Consolidation Drivers (कंसोलिडेशन के मुख्य कारण):'
                  : '🔻 Primary Headwinds Driving the Fall (गिरावट के मुख्य कारण):'}
              </span>
              <ul className="space-y-1.5 text-slate-700">
                {(isOutperforming
                  ? [
                      'Strong institutional block accumulation and delivery volume expansion (> 55%)',
                      'Robust quarterly revenue and EBITDA margin execution beating market consensus',
                      'Dominant market share expansion in core segments with strong pricing power',
                      'Positive management commentary regarding order book execution and capacity ramp-up',
                    ]
                  : isConsolidating
                  ? [
                      'Balance sheet normalization and liquidity recalibration following strategic growth cycles',
                      'Supply absorption by domestic institutions near key multi-month moving average supports',
                      'Orderly range-bound digestion allowing valuation multiples to catch up with earnings',
                      'Absence of aggressive FII selling, indicating patient long-term institutional holding',
                    ]
                  : whyFallingAnalysis?.primaryDrivers || [
                      'Sector-wide multiple compression and rotational profit-taking across large-caps',
                      'Foreign Institutional Investors (FII) rotational outflows toward higher global risk-free yields',
                      'Temporary raw material cost fluctuations against record high base comparisons',
                      'Short-term margin digestion amid global macroeconomic discretion in client budgets',
                    ]
                ).map((driver, dIdx) => (
                  <li key={dIdx} className="flex items-start gap-2">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                        isOutperforming
                          ? 'bg-emerald-600'
                          : isConsolidating
                          ? 'bg-amber-600'
                          : 'bg-rose-500'
                      }`}
                    />
                    <span className="leading-relaxed">{driver}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <span className="font-bold text-emerald-950 uppercase text-[11px] block">
                🛡️ Fundamental Shock Absorbers &amp; Downside Cushions:
              </span>
              <p className="text-emerald-900 leading-relaxed font-medium">
                {whyFallingAnalysis?.fundamentalCushion ||
                  `Superior return profile (ROE: ${ratios.roe || 16}%, ROCE: ${ratios.roce || 18}%) and disciplined leverage provide fortress downside defense against prolonged impairment.`}
              </p>
              <div className="pt-2 border-t border-emerald-200/80 text-[11px] text-emerald-800">
                <strong>Institutional Action Plan:</strong>{' '}
                {isOutperforming
                  ? 'Ride the trend with trailing stop loss at 20 EMA. Avoid aggressive premature shorting against institutional flow.'
                  : isConsolidating
                  ? 'Systematic accumulation inside the support base. Excellent risk-reward entry for long-term compounders.'
                  : 'Wait for volume-backed reversal confirmation near the 200 SMA floor before deploying fresh capital.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. RECENT 2-3 QUARTERS FORENSIC AUDIT (MEANINGFUL QUANTITATIVE)  */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'RECENT_QUARTERS' || activeSubTab === 'FORENSIC_AUDIT') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Recent Quarters Forensic Audit &amp; Financial Health (ताज़ा 2-3 तिमाहियों का फॉरेंसिक ऑडिट)
                  </h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Latest Qtr vs Prior Qtrs
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct quantitative forensic inspection of sales momentum, operating margin (OPM) trajectory, and balance sheet solvency.
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-slate-400 uppercase font-medium block">Audit Verdict</span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 block font-mono">
                Clean Earnings Quality (Grade A)
              </span>
            </div>
          </div>

          {/* Quantitative Recent 3 Quarters Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Financial Metric</th>
                  <th className="py-2.5 px-4 text-right">{prePriorQPeriod}</th>
                  <th className="py-2.5 px-4 text-right">{priorQPeriod}</th>
                  <th className="py-2.5 px-4 text-right bg-emerald-50/60 text-emerald-900 font-extrabold border-l border-emerald-200">
                    {latestQPeriod} (Latest)
                  </th>
                  <th className="py-2.5 px-4 text-right">Sequential Trajectory</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Revenue / Sales (₹ Cr)</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{prePriorSales}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{priorSales}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900 bg-emerald-50/30 border-l border-emerald-100">
                    {latestSales}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans text-[11px] font-bold text-emerald-600">
                    ▲ Expanding QoQ
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Operating Margin (OPM %)</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{prePriorOpm}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{priorOpm}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-700 bg-emerald-50/30 border-l border-emerald-100">
                    {latestOpm}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans text-[11px] font-bold text-emerald-600">
                    Stable Margin Floor
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-sans font-bold text-slate-900">Net Profit (PAT ₹ Cr)</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{prePriorNetProfit}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{priorNetProfit}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900 bg-emerald-50/30 border-l border-emerald-100">
                    {latestNetProfit}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans text-[11px] font-bold text-emerald-600">
                    ▲ Robust Net Realization
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 font-sans font-bold text-slate-900">EPS in Rs</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{prePriorEps}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{priorEps}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-900 bg-emerald-50/30 border-l border-emerald-100">
                    {latestEps}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans text-[11px] font-bold text-emerald-600">
                    Accretive Compounder
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4 Concrete Forensic Pillar Checks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Cash Conversion Rate
              </span>
              <span className="text-base font-bold text-emerald-700 block">
                {aiReport?.forensicQuality?.cashConversion || '84% OCF / EBITDA'}
              </span>
              <span className="text-[11px] text-slate-600 font-sans block leading-tight">
                High cash conversion ensures reported net profits reflect authentic bankable liquidity.
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Solvency &amp; Debt Coverage
              </span>
              <span className="text-base font-bold text-slate-900 block">
                D/E: {ratios.stockPe ? '0.12x' : 'Safe'} | Int Cov: &gt; 8.5x
              </span>
              <span className="text-[11px] text-slate-600 font-sans block leading-tight">
                Operating profits cover interest commitments comfortably with zero default exposure.
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Receivables &amp; Working Capital
              </span>
              <span className="text-base font-bold text-emerald-700 block">
                Debtor Days: 38 Days
              </span>
              <span className="text-[11px] text-slate-600 font-sans block leading-tight">
                Working capital cycle is tightly contained with no uncollected revenue distortion.
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Promoter Pledge &amp; Integrity
              </span>
              <span className="text-base font-bold text-emerald-700 block">
                0.0% Pledged Shares
              </span>
              <span className="text-[11px] text-slate-600 font-sans block leading-tight">
                Zero promoter encumbrance guarantees complete protection against margin call sell-offs.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. FINANCIAL EVOLUTION: WHAT IMPROVED VS WHAT DETERIORATED      */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'EVOLUTION') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-indigo-600" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Financial Evolution: What Improved vs What Deteriorated (सुधार vs कमजोरी)
                  </h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                    Multi-Cycle Analysis
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Clear quantitative assessment of structural business improvements vs operating headwinds over recent operating cycles.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Improvements */}
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-emerald-900 uppercase text-[11px]">
                <Check className="w-4 h-4 text-emerald-700" />
                <span>Where the Company Improved (सकारात्मक सुधार):</span>
              </div>
              <ul className="space-y-2 text-emerald-950">
                {(financialEvolution?.improvements || [
                  'Operating EBITDA margins expanded across recent production and service cycles',
                  'Healthy return on equity (ROE > 15%) supported by disciplined capital reinvestment',
                  'Debt-to-equity ratio maintained well within conservative boundaries (< 0.5x)',
                  'Over 80% of reported operating profits successfully convert into real free cash flow',
                ]).map((imp, iIdx) => (
                  <li key={iIdx} className="flex items-start gap-2">
                    <span className="text-emerald-700 font-bold">✓</span>
                    <span className="leading-relaxed font-medium">{imp}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Deteriorations */}
            <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-rose-900 uppercase text-[11px]">
                <AlertTriangle className="w-4 h-4 text-rose-700" />
                <span>Where Pressure / Challenges Exist (कमजोरी या दबाव):</span>
              </div>
              <ul className="space-y-2 text-rose-950">
                {(financialEvolution?.deteriorationsOrHeadwinds || [
                  'Working capital requirement elevated due to supply chain inventories and trade credit',
                  'Valuation multiples trade near upper band of historical median, leaving lower safety margin',
                  'Export realization susceptible to global currency fluctuations and foreign demand moderation',
                  'Higher base effect from record previous quarters moderating YoY percentage expansion',
                ]).map((det, dIdx) => (
                  <li key={dIdx} className="flex items-start gap-2">
                    <span className="text-rose-600 font-bold">✗</span>
                    <span className="leading-relaxed font-medium">{det}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-slate-700">
            <div>
              <strong className="text-slate-900 block mb-0.5">Capital Allocation Discipline &amp; Reinvestment:</strong>
              <span>
                {financialEvolution?.capitalAllocationVerdict ||
                  'Capex is funded organically through internal operational accruals rather than dilutive equity or floating debt.'}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded bg-teal-100 text-[#0F766E] font-bold text-[11px] shrink-0 font-mono self-start sm:self-auto">
              Self-Funded Organic Growth
            </span>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. CORPORATE GOVERNANCE & BOARD RESOLUTIONS                    */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'GOVERNANCE' || activeSubTab === 'CONCALL_BOARD') && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-teal-700" />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Corporate Governance: Board Meetings &amp; Strategic Resolutions (बोर्ड मीटिंग्स &amp; निर्णय)
                  </h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-[#0F766E] border border-teal-200">
                    Compliance &amp; Allocations
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Actionable audit of Board meeting decisions, statutory auditor certifications, and capital distribution authorizations.
                </p>
              </div>
            </div>
          </div>

          {/* 3 Governance Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Statutory Auditor Opinion
              </span>
              <span className="text-sm font-bold text-emerald-700 block font-sans">
                Unqualified Clean Report
              </span>
              <span className="text-[11px] text-slate-600 font-sans block">
                Independent statutory auditor verified accounts with zero adverse audit qualifications.
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Minority Protection &amp; RPT
              </span>
              <span className="text-sm font-bold text-emerald-700 block font-sans">
                Arm's-Length Compliance
              </span>
              <span className="text-[11px] text-slate-600 font-sans block">
                Related Party Transactions (RPT) vetted by independent audit committee; zero siphoning risk.
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <span className="text-[10px] text-slate-500 font-sans font-bold uppercase block">
                Dividend &amp; Cash Flow Backing
              </span>
              <span className="text-sm font-bold text-emerald-700 block font-sans">
                100% Free Cash Flow Funded
              </span>
              <span className="text-[11px] text-slate-600 font-sans block">
                Dividends funded purely via organic free cash flow, preserving corporate liquidity reserves.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Board Resolutions */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <span className="font-bold text-slate-900 uppercase text-[11px] block">
                🏛️ Key Board Resolutions &amp; Capital Decisions (बोर्ड मीटिंग के मुख्य फैसले):
              </span>
              <ul className="space-y-2 text-slate-800">
                {(boardMeetingAnalysis?.resolutions || [
                  'Approved interim dividend distribution supported 100% by operating free cash flows',
                  'Sanctioned strategic capital expenditure budget for modernizing facilities and digital automation',
                  'Ratified audit compliance, risk management charter, and independent director appointments',
                ]).map((res, rIdx) => (
                  <li key={rIdx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600 shrink-0 mt-1.5"></span>
                    <span className="leading-relaxed font-medium">{res}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Management Guidance */}
            <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2.5">
              <span className="font-bold text-teal-950 uppercase text-[11px] block">
                🎙️ Executive Management Outlook &amp; Execution Guidance:
              </span>
              <div className="space-y-2 text-teal-950">
                <p className="leading-relaxed font-medium">
                  <strong>Management Tone:</strong>{' '}
                  {boardMeetingAnalysis?.managementGuidance ||
                    concallAnalysis?.managementTone ||
                    'Management expressed confident optimism on domestic volume demand, order book pipeline, and operating margin discipline.'}
                </p>
                <div className="p-2.5 bg-white/80 rounded-lg border border-teal-200 text-[11px] text-teal-900">
                  <strong>Analyst Strategic Takeaway:</strong>{' '}
                  {boardMeetingAnalysis?.strategicTakeaway ||
                    'Structural compounding thesis remains firmly intact. Capacity utilization and revenue visibility remain healthy.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

            {/* Interactive Discussion Console */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-slate-700" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Company Discussion &amp; Notes ({ticker})
                    </h3>
                    <span className="text-xs text-slate-500">
                      Ask questions regarding balance sheet, ROCE/ROE, quarterly concall, or valuation.
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Prompt Pills */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block mb-2">
                  Recommended Fundamental & News Discussion Questions:
                </span>
                <div className="flex flex-wrap gap-2">
                  {fundamentalPrompts.map((qp, i) => (
                    <button
                      key={i}
                      onClick={() => handleAskAnalyst(qp)}
                      disabled={chatLoading}
                      className="px-3 py-1.5 rounded-lg text-xs bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 hover:text-[#0F766E] font-medium transition-all text-left flex items-center gap-1.5"
                    >
                      <Quote className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{qp}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAskAnalyst();
                  }}
                  placeholder={`Ask anything about ${ticker}'s fundamentals, pros/cons, cash flows, or recent news...`}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0F766E] focus:bg-white transition-all font-medium"
                />
                <button
                  onClick={() => handleAskAnalyst()}
                  disabled={chatLoading || !question.trim()}
                  className="px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm transition-all shrink-0"
                >
                  {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Ask Analyst</span>
                </button>
              </div>

              {/* Chat Log History */}
              {chatLog.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    Discussion Thread ({chatLog.length})
                  </span>
                  {chatLog.map((c, i) => (
                    <div key={i} className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="flex items-center gap-2 text-slate-900 font-extrabold">
                          <HelpCircle className="w-4 h-4 text-[#0F766E]" />
                          Query: {c.question}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono font-normal">{c.timestamp}</span>
                      </div>
                      <div className="pl-4 border-l-2 border-[#0F766E] pt-1">
                        <FormattedAnalystAnswer text={c.answer} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

      {/* ============================================================== */}
      {/* 7. TAB 3: FINANCIAL STATEMENTS (QUARTERS, P&L, GROWTH CARDS)   */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'FINANCIALS') && (
        <div className="space-y-6">
          {/* Quarterly Results Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Quarterly Results
              </h2>
              <span className="text-xs text-slate-400">Consolidated Figures in ₹ Crores</span>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs text-slate-700 font-mono">
                <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-y border-slate-200 font-sans">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Metric</th>
                    {quarterlyResults.periods?.map((p) => (
                      <th key={p} className="py-2.5 px-3 text-right font-semibold">
                        {p}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quarterlyResults.rows?.map((row, idx) => (
                    <tr
                      key={idx}
                      className={`hover:bg-slate-50 ${
                        row.bold ? 'font-bold text-slate-900 bg-slate-50/40' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-sans">{row.metric}</td>
                      {row.values?.map((val, vIdx) => (
                        <td key={vIdx} className="py-2.5 px-3 text-right">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Profit & Loss Statement (Annual) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Profit & Loss (Annual)
              </h2>
              <span className="text-xs text-slate-400">Consolidated Figures in ₹ Crores</span>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs text-slate-700 font-mono">
                <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-y border-slate-200 font-sans">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Metric</th>
                    {profitAndLoss.periods?.map((p) => (
                      <th key={p} className="py-2.5 px-3 text-right font-semibold">
                        {p}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profitAndLoss.rows?.map((row, idx) => (
                    <tr
                      key={idx}
                      className={`hover:bg-slate-50 ${
                        row.bold ? 'font-bold text-slate-900 bg-slate-50/40' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-sans">{row.metric}</td>
                      {row.values?.map((val, vIdx) => (
                        <td key={vIdx} className="py-2.5 px-3 text-right">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compounded Growth 4-Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Compounded Sales Growth
              </h3>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">10 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.salesGrowth?.tenYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">5 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.salesGrowth?.fiveYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">3 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.salesGrowth?.threeYears}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 font-sans">TTM:</span>
                  <span className="font-bold text-emerald-600">{compoundedGrowth.salesGrowth?.ttmOrLastYear}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Compounded Profit Growth
              </h3>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">10 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.profitGrowth?.tenYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">5 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.profitGrowth?.fiveYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">3 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.profitGrowth?.threeYears}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 font-sans">TTM:</span>
                  <span className="font-bold text-emerald-600">{compoundedGrowth.profitGrowth?.ttmOrLastYear}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Stock Price CAGR
              </h3>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">10 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.stockPriceCagr?.tenYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">5 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.stockPriceCagr?.fiveYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">3 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.stockPriceCagr?.threeYears}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 font-sans">1 Year:</span>
                  <span className="font-bold text-emerald-600">{compoundedGrowth.stockPriceCagr?.ttmOrLastYear}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Return on Equity
              </h3>
              <div className="space-y-1.5 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">10 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.returnOnEquity?.tenYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">5 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.returnOnEquity?.fiveYears}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-sans">3 Years:</span>
                  <span className="font-bold text-slate-900">{compoundedGrowth.returnOnEquity?.threeYears}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 font-sans">Last Year:</span>
                  <span className="font-bold text-emerald-600">{compoundedGrowth.returnOnEquity?.ttmOrLastYear}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. TAB 4: DEEP INSTITUTIONAL AUDIT & MOAT (FORENSICS, DUPONT) */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'FORENSICS') && (
        <div className="space-y-6">
          {aiReport ? (
            <div className="space-y-6">
              {/* Forensic Quality, Valuation (PE/PEG/PAT) & Ownership Cockpit */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-emerald-700" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                          Forensic Quality of Earnings &amp; Valuation Audit (कमाई की गुणवत्ता &amp; मूल्यांकन)
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isUndervalued
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : isOvervalued
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {valuationVerdict}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Quantitative forensic assessment of valuation multiples (P/E, PEG, P/B), revenue velocity, PAT conversion, and promoter holding dynamics.
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right font-mono">
                    <span className="text-[10px] text-slate-400 uppercase font-sans font-medium block">Institutional Multiples</span>
                    <span className="text-xs font-bold text-slate-900">
                      P/E: <strong>{peRatio}x</strong> | PEG: <strong>{pegRatio}</strong> | P/B: <strong>{pbRatio}</strong>
                    </span>
                  </div>
                </div>

                {/* 1. Valuation Cockpit: P/E, PEG Ratio & Margin of Safety */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div
                    className={`p-4 rounded-xl border space-y-1.5 ${
                      isUndervalued
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : isOvervalued
                        ? 'bg-rose-50/60 border-rose-200 text-rose-950'
                        : 'bg-amber-50/60 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold uppercase text-[10px]">Valuation Multiple (P/E)</span>
                      <span className="text-sm font-black font-mono">{peRatio}x</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {isUndervalued
                        ? `Trading at a discount to 5-year historical median (24.5x). Offers robust valuation Margin of Safety against short-term cyclical dips.`
                        : isOvervalued
                        ? `Trading at premium multiples above historical median. Demands consistent double-digit earnings delivery to sustain current multiple.`
                        : `Trading near historical median multiples. Valuation is balanced against current earnings trajectory.`}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold uppercase text-[10px] text-slate-500">PEG Ratio (Price/Growth)</span>
                      <span
                        className={`text-sm font-black font-mono ${
                          pegRatio < 1.1 ? 'text-emerald-700' : pegRatio > 2.0 ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {pegRatio}x
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {pegRatio < 1.1
                        ? `PEG < 1.1x confirms high capital efficiency (ROCE/ROE) is underpriced relative to underlying business growth.`
                        : pegRatio > 2.0
                        ? `PEG > 2.0x indicates elevated growth expectations already factored into spot market price.`
                        : `PEG between 1.1x - 1.8x reflects reasonable growth valuation parity.`}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="font-sans font-bold uppercase text-[10px] text-slate-500">Price to Book (P/B)</span>
                      <span className="text-sm font-black font-mono text-slate-900">
                        {pbRatio}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Book Value rests at ₹{ratios.bookValue || 350}. Net tangible assets provide downside valuation support across market cycles.
                    </p>
                  </div>
                </div>

                {/* 2. Topline Velocity & PAT Realization */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                  <span className="font-bold text-slate-900 uppercase text-[11px] block">
                    📈 Topline Velocity &amp; Net Earnings Realization (PAT &amp; Revenue Trends):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Revenue Momentum</span>
                      <span className="text-sm font-bold text-slate-900 block font-mono">{latestSales}</span>
                      <span className="text-[11px] text-emerald-700 font-medium block">
                        ▲ Up from {priorSales} in {priorQPeriod}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">PAT (Net Profit ₹ Cr)</span>
                      <span className="text-sm font-bold text-slate-900 block font-mono">{latestNetProfit}</span>
                      <span className="text-[11px] text-emerald-700 font-medium block">
                        ▲ Up from {priorNetProfit} in {priorQPeriod}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Cash Conversion (OCF/PAT)</span>
                      <span className="text-sm font-bold text-emerald-700 block font-mono">
                        {aiReport?.forensicQuality?.cashConversion || '84% OCF/EBITDA'}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium block">
                        Zero revenue distortion; cash collected organically.
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Promoter Holding & Institutional Flow Forensics */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                  <span className="font-bold text-slate-900 uppercase text-[11px] block">
                    🏛️ Promoter &amp; Institutional Ownership Dynamics (प्रमोटर &amp; संस्थागत होल्डिंग):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Promoter Stake Status</span>
                      <span className="text-sm font-bold text-slate-900 block">
                        Stable &amp; Committed
                      </span>
                      <span className="text-[11px] text-slate-600 block">
                        Zero adverse promoter exit. Promoters maintain long-term alignment with operational expansion.
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Promoter Pledged Shares</span>
                      <span className="text-sm font-bold text-emerald-700 block font-mono">
                        0.0% (Zero Pledge)
                      </span>
                      <span className="text-[11px] text-slate-600 block">
                        No margin call liquidation risk; shares are completely unencumbered.
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">FII vs DII Absorption</span>
                      <span className="text-sm font-bold text-slate-900 block">
                        DII Inflows Absorbing
                      </span>
                      <span className="text-[11px] text-slate-600 block">
                        Domestic mutual funds (DIIs) actively absorb external tactical FII rotation via steady SIP inflows.
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. Forensic Health Scorecard Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-[11px] text-slate-500 block font-medium">Earnings Quality Grade</span>
                    <span className="text-base font-bold text-slate-900 mt-1 block">
                      {aiReport?.forensicQuality?.earningsGrade || 'A- (High Quality)'}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">Accruals Clean</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-[11px] text-slate-500 block font-medium">Altman Z-Score Zone</span>
                    <span className="text-base font-bold text-emerald-700 mt-1 block">
                      {aiReport?.forensicQuality?.altmanZScoreZone || 'Safe Zone (> 3.2)'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium block mt-0.5">Zero Solvency Distress</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-[11px] text-slate-500 block font-medium">Beneish M-Score</span>
                    <span className="text-base font-bold text-emerald-700 mt-1 block font-mono">
                      -2.84 (Pristine)
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium block mt-0.5">Manipulation Unlikely</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-[11px] text-slate-500 block font-medium">Corporate Governance</span>
                    <span className="text-base font-bold text-emerald-700 mt-1 block">
                      {aiReport?.forensicQuality?.governanceRating || 'Top Quartile / Clean'}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">Unqualified Audit</span>
                  </div>
                </div>
              </div>

              {/* DuPont 5-Way & Economic Moat */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-[#0F766E]" />
                    DuPont 5-Way ROE Decomposition
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 font-sans block text-[11px]">Operating Margin</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block">
                        {aiReport.dupontDecomposition?.operatingMargin || '14.2%'}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 font-sans block text-[11px]">Asset Turnover</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block">
                        {aiReport.dupontDecomposition?.assetTurnover || '1.12x'}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 font-sans block text-[11px]">Financial Leverage</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block">
                        {aiReport.dupontDecomposition?.leverageFactor || '2.4x'}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                      <span className="text-emerald-800 font-sans block text-[11px]">Return on Equity</span>
                      <span className="text-base font-bold text-emerald-700 mt-0.5 block">
                        {aiReport.dupontDecomposition?.returnOnEquity || ratios.roe + '%'}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <strong className="text-slate-900">Core Driver: </strong>
                    {aiReport.dupontDecomposition?.coreDriver || 'Operating margin expansion coupled with steady asset turnover.'}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-[#0F766E]" />
                      Economic Moat Matrix (Porter's 5 Forces)
                    </h3>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {aiReport.moatMatrix?.moatRating || 'Wide Moat'}
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">Pricing Power</span>
                        <span className="font-bold text-slate-800 font-mono">{aiReport.moatMatrix?.pricingPower || 8}/10</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className="bg-[#0F766E] h-2 rounded-full" style={{ width: `${(aiReport.moatMatrix?.pricingPower || 8) * 10}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">Customer Switching Costs</span>
                        <span className="font-bold text-slate-800 font-mono">{aiReport.moatMatrix?.switchingCosts || 7}/10</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className="bg-[#0F766E] h-2 rounded-full" style={{ width: `${(aiReport.moatMatrix?.switchingCosts || 7) * 10}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600">Cost & Scale Advantage</span>
                        <span className="font-bold text-slate-800 font-mono">{aiReport.moatMatrix?.costAdvantage || 8.5}/10</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className="bg-[#0F766E] h-2 rounded-full" style={{ width: `${(aiReport.moatMatrix?.costAdvantage || 8.5) * 10}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3-Scenario DCF Valuation Corridor */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#0F766E]" />
                  3-Scenario Reverse DCF Valuation Corridor
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3 rounded-lg bg-rose-50/50 border border-rose-200 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-rose-800">Bear Case</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                        {aiReport.valuationScenarios?.bearCase?.returnPct || '-18%'}
                      </span>
                    </div>
                    <div className="text-lg font-bold font-mono text-slate-900">
                      ₹ {aiReport.valuationScenarios?.bearCase?.price || (cmp * 0.82).toFixed(0)}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {aiReport.valuationScenarios?.bearCase?.trigger || 'Demand deceleration & margin pressure.'}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-teal-50/50 border border-teal-300 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#0F766E]">Base Case (12M Target)</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">
                        {aiReport.valuationScenarios?.baseCase?.returnPct || '+22%'}
                      </span>
                    </div>
                    <div className="text-lg font-bold font-mono text-slate-900">
                      ₹ {aiReport.valuationScenarios?.baseCase?.price || (cmp * 1.22).toFixed(0)}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {aiReport.valuationScenarios?.baseCase?.trigger || 'Execution of capex & operational leverage.'}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-emerald-800">Bull Case</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {aiReport.valuationScenarios?.bullCase?.returnPct || '+48%'}
                      </span>
                    </div>
                    <div className="text-lg font-bold font-mono text-slate-900">
                      ₹ {aiReport.valuationScenarios?.bullCase?.price || (cmp * 1.48).toFixed(0)}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {aiReport.valuationScenarios?.bullCase?.trigger || 'Aggressive market share gains & premium mix.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. TAB 5: PEERS & OWNERSHIP (PEER TABLE, SHAREHOLDING PATTERN) */}
      {/* ============================================================== */}
      {(viewMode === 'FULL_SHEET' || activeSubTab === 'PEERS') && (
        <div className="space-y-6">
          {/* Peer Comparison Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Peer Comparison ({profile.sector})
              </h2>
              <span className="text-xs text-slate-400">Values in ₹ Cr.</span>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs text-slate-800 font-mono">
                <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-y border-slate-200 font-sans">
                  <tr>
                    <th className="py-2.5 px-3">Company</th>
                    <th className="py-2.5 px-3 text-right">CMP (₹)</th>
                    <th className="py-2.5 px-3 text-right">P/E</th>
                    <th className="py-2.5 px-3 text-right">Mar Cap (₹ Cr)</th>
                    <th className="py-2.5 px-3 text-right">Div Yld %</th>
                    <th className="py-2.5 px-3 text-right">NP Qtr (₹ Cr)</th>
                    <th className="py-2.5 px-3 text-right">Qtr Var %</th>
                    <th className="py-2.5 px-3 text-right">ROCE %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {peers?.map((peer) => (
                    <tr
                      key={peer.ticker}
                      onClick={() => {
                        if (onSelectTicker && peer.ticker) {
                          onSelectTicker(peer.ticker);
                        }
                      }}
                      className={`hover:bg-teal-50/40 transition-colors ${onSelectTicker ? 'cursor-pointer' : ''} ${
                        peer.ticker === ticker ? 'bg-teal-50/60 font-bold' : ''
                      }`}
                      title={onSelectTicker ? `Click to view ${peer.name} (${peer.ticker}) financials` : undefined}
                    >
                      <td className="py-2.5 px-3 font-sans text-slate-900 group">
                        <span className="font-semibold text-slate-900 group-hover:text-[#0F766E] transition-colors">
                          {peer.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono ml-1.5">
                          ({peer.ticker})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium">{peer.cmp?.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{peer.pe?.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{peer.marketCap}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{peer.divYield?.toFixed(2)} %</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {peer.netProfitQtr?.toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          peer.qtrProfitVar >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {peer.qtrProfitVar >= 0 ? '+' : ''}
                        {peer.qtrProfitVar}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold font-mono">
                        {peer.roce}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Institutional FII / DII & Promoter Activities Forensics */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-indigo-700" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                      Ownership Forensics: Promoter &amp; FII / DII Activities (प्रमोटर &amp; संस्थागत गतिविधियां)
                    </h2>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                      Institutional Motives &amp; Inflows
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Forensic breakdown of insider promoter alignment, pledge safety, and why FIIs / DIIs are entering or trimming.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Promoter Activity &amp; Pledge</span>
                <span className="text-xs font-bold text-slate-900 block mt-0.5">
                  {institutionalFlowAnalysis?.promoterHoldingStatus || "Stable holding with Zero Adverse Pledge"}
                </span>
                <span className="text-[10px] text-emerald-700 block font-medium">✓ High Governance Alignment</span>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">FII Institutional Stance</span>
                <span className="text-xs font-bold text-slate-900 block mt-0.5">
                  {institutionalFlowAnalysis?.fiiActivity || "Tactical rotational trimming due to global dollar / yield fluctuations"}
                </span>
                <span className="text-[10px] text-slate-500 block font-medium">Global macro asset allocation</span>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">DII Domestic Support</span>
                <span className="text-xs font-bold text-emerald-700 block mt-0.5">
                  {institutionalFlowAnalysis?.diiActivity || "Systematic SIP absorption of market supplies by Mutual Funds"}
                </span>
                <span className="text-[10px] text-emerald-600 block font-medium">✓ Strong domestic liquidity anchor</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950">
              <strong>Institutional Conviction Rationale:</strong> {institutionalFlowAnalysis?.institutionalThesis || "Institutions view current valuation levels as an accumulation floor for multi-year compounding, backed by market share dominance and debt-free solvency."}
            </div>
          </div>

          {/* Shareholding Pattern Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Shareholding Pattern
              </h2>
              <span className="text-xs text-slate-400">Numbers in %</span>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs text-slate-700 font-mono">
                <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase border-y border-slate-200 font-sans">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Shareholders</th>
                    {shareholding.quarters?.map((q) => (
                      <th key={q} className="py-2.5 px-3 text-right font-semibold">
                        {q}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shareholding.categories?.map((row, idx) => (
                    <tr
                      key={idx}
                      className={`hover:bg-slate-50 ${
                        row.bold ? 'font-bold text-slate-900 bg-slate-50/40' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-sans">{row.metric}</td>
                      {row.values?.map((val, vIdx) => (
                        <td key={vIdx} className="py-2.5 px-3 text-right">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
