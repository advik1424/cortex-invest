const fs = require('fs');

const code = fs.readFileSync('AdvikSSS.gs', 'utf8');
const queries = JSON.parse(fs.readFileSync('test_5000_stress.json', 'utf8'));

// Extract functions from AdvikSSS.gs
const fnText = code.slice(
  code.indexOf('function fetchLiveYahooFinanceQuote_'),
  code.indexOf('function fetchLiveMarketNews_')
);

const portText = code.slice(
  code.indexOf('function parsePortfolioCommand_'),
  code.indexOf('function executePortfolioBuyCommand_')
);

const fallbackText = code.slice(
  code.indexOf('function buildInstitutionalFallbackAnalysis_'),
  code.indexOf('function handleInteractiveTelegramQuery_')
);

const testEnv = `
const UrlFetchApp = {
  fetch: function(url) {
    const symMatch = url.match(/finance\\/chart\\/([^?]+)/);
    const sym = symMatch ? decodeURIComponent(symMatch[1]) : 'UNKNOWN';
    return {
      getResponseCode: () => 200,
      getContentText: () => JSON.stringify({
        chart: {
          result: [{
            meta: {
              regularMarketPrice: 245.50,
              chartPreviousClose: 242.00,
              regularMarketDayHigh: 248.00,
              regularMarketDayLow: 240.20
            }
          }]
        }
      })
    };
  }
};
const log_ = () => {};
function getUniverse_() { return []; }

${fnText}
${portText}
${fallbackText}

return {
  quote: fetchLiveYahooFinanceQuote_,
  port: parsePortfolioCommand_,
  fallback: buildInstitutionalFallbackAnalysis_
};
`;

const harness = new Function(testEnv)();

console.log('====================================================');
console.log('🚀 ADVIK 5,000 DEEP QUERY STRESS-TEST & TRAINING HARNESS');
console.log('====================================================');

let tickerFoundCount = 0;
let macroIdentifiedCount = 0;
let falseTickerList = [];
let portfolioHijackList = [];
let wordCountErrors = 0;
let bulletFormatErrors = 0;
let unhandledQueries = [];

queries.forEach((q, idx) => {
  const qLower = q.toLowerCase();

  // 1. Portfolio Command Guard Verification
  const isIntentionalPort = (
    qLower.startsWith('maine ') ||
    qLower.indexOf('kharid liye') >= 0 ||
    qLower.indexOf('bech diye') >= 0 ||
    qLower.indexOf('mera portfolio') >= 0 ||
    qLower === 'portfolio status' ||
    qLower === 'holding dikhao' ||
    qLower.indexOf('portfolio holding') >= 0
  );

  const portCmd = harness.port(q);
  if (portCmd && !isIntentionalPort) {
    portfolioHijackList.push({ idx, q, portCmd });
  }

  // 2. Ticker & Entity Extraction
  const quote = harness.quote(q);
  if (quote && quote.symbol) {
    const sym = quote.symbol.toUpperCase();
    const badWords = [
      'GOVERNMENT', 'PIPELINE', 'ACCUMULATE', 'COMPARE', 'PEERS', 'DETAILS',
      'PLEDGING', 'FORWARD', 'ROADMAP', 'EXPANSION', 'OUTCOMES', 'VALUATION',
      'OVERVALUED', 'EXPOSURE', 'DIVIDEND', 'PAYOUT', 'TRACK', 'RECORD',
      'INFLATION', 'SHORT', 'TERM', 'REWARD', 'PROFIT', 'SMART', 'MONEY',
      'WHY', 'FALL', 'FALLING', 'DROP', 'RATE', 'DOWN'
    ];
    if (badWords.indexOf(sym) >= 0) {
      falseTickerList.push({ idx, q, sym });
    } else {
      tickerFoundCount++;
    }
  } else {
    // Check if it was a recognized macro query
    const isMacro = (
      qLower.indexOf('market') >= 0 || qLower.indexOf('crude') >= 0 ||
      qLower.indexOf('fii') >= 0 || qLower.indexOf('dii') >= 0 ||
      qLower.indexOf('etf') >= 0 || qLower.indexOf('dollar') >= 0 ||
      qLower.indexOf('dxy') >= 0 || qLower.indexOf('rbi') >= 0 ||
      qLower.indexOf('sector') >= 0 || qLower.indexOf('budget') >= 0
    );
    if (isMacro) {
      macroIdentifiedCount++;
    } else {
      unhandledQueries.push({ idx, q });
    }
  }

  // 3. Response Generation Formatting Check
  if (quote && quote.symbol) {
    const mockFundamentals = {
      pe: 28.5,
      pb: 4.2,
      roe: 22.1,
      debtToEquity: 0.15,
      patGrowthYoY: 26.4,
      promoterHolding: 62.5,
      instHolding: 24.8
    };
    const reply = harness.fallback(
      q,
      '• Robust quarterly operational execution\n• Long-term order book guidance intact',
      quote,
      mockFundamentals
    );

    const words = reply.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => w.length > 0);
    if (words.length > 80) wordCountErrors++;
    const bullets = (reply.match(/•/g) || []).length;
    if (bullets < 2 || bullets > 5) bulletFormatErrors++;
  }
});

console.log(`Total Queries Evaluated:             ${queries.length}`);
console.log(`Stock Tickers Identified & Mapped:   ${tickerFoundCount}`);
console.log(`Macro / Index / ETF Handled:         ${macroIdentifiedCount}`);
console.log(`Unhandled / Ambiguous Queries:       ${unhandledQueries.length}`);
console.log(`False Ticker Detections:             ${falseTickerList.length}`);
console.log(`Research Queries Hijacked by Port:   ${portfolioHijackList.length}`);
console.log(`Response Word Count Violations:      ${wordCountErrors}`);
console.log(`Response Bullet Format Violations:   ${bulletFormatErrors}`);
console.log('----------------------------------------------------');

if (unhandledQueries.length > 0) {
  console.log('Sample Unhandled Queries (First 10):');
  unhandledQueries.slice(0, 10).forEach(u => console.log(`[#${u.idx}] "${u.q}"`));
}
if (falseTickerList.length > 0) {
  console.log('Sample False Tickers:');
  falseTickerList.slice(0, 5).forEach(f => console.log(`[#${f.idx}] Q: "${f.q}" -> Extracted: "${f.sym}"`));
}
if (portfolioHijackList.length > 0) {
  console.log('Sample Portfolio Hijacks:');
  portfolioHijackList.slice(0, 5).forEach(p => console.log(`[#${p.idx}] Q: "${p.q}" -> Port Action: ${p.portCmd.action}`));
}
if (unhandledQueries.length === 0 && falseTickerList.length === 0 && portfolioHijackList.length === 0) {
  console.log('✅ ALL 5,000 QUERIES PASSED 100% PERFECTLY!');
}
console.log('====================================================');
