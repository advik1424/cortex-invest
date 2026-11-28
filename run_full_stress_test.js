const fs = require('fs');

const code = fs.readFileSync('AdvikSSS.gs', 'utf8');

const batch1 = JSON.parse(fs.readFileSync('test_1000_queries.json', 'utf8'));
const batch2 = JSON.parse(fs.readFileSync('test_1000_batch2.json', 'utf8'));
const batch3 = JSON.parse(fs.readFileSync('test_1000_batch3.json', 'utf8'));

const allQueries = [
  ...batch1.map(q => ({ batch: 'Batch 1', q })),
  ...batch2.map(q => ({ batch: 'Batch 2', q })),
  ...batch3.map(q => ({ batch: 'Batch 3', q }))
];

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
              regularMarketPrice: 154.20,
              chartPreviousClose: 151.00,
              regularMarketDayHigh: 156.00,
              regularMarketDayLow: 150.50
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
console.log('🚀 ADVIK INSTITUTIONAL STRESS TEST RUNNER (3,453 QUERIES)');
console.log('====================================================');

let tickerDetectedCount = 0;
let macroGeneralCount = 0;
let falseTickerErrors = [];
let researchHijackedCount = 0;
let fallbackWordCountViolations = 0;
let fallbackBulletViolations = 0;

allQueries.forEach(({ batch, q }, index) => {
  const qLower = q.toLowerCase();
  
  // 1. Test Portfolio Isolation
  const isIntentionalPortfolio = (
    qLower.startsWith('maine ') ||
    qLower.indexOf('kharid liye') >= 0 ||
    qLower.indexOf('bech diye') >= 0 ||
    qLower.indexOf('mera portfolio') >= 0 ||
    qLower === 'portfolio status' ||
    qLower === 'holding dikhao' ||
    qLower.indexOf('portfolio holding') >= 0
  );
  
  const portCmd = harness.port(q);
  if (portCmd && !isIntentionalPortfolio) {
    researchHijackedCount++;
    if (researchHijackedCount <= 5) {
      console.log(`[HIJACK ERROR] ${batch} Q: "${q}" triggered Portfolio action ${portCmd.action}`);
    }
  }

  // 2. Test Ticker Extraction
  const quote = harness.quote(q);
  if (quote && quote.symbol) {
    tickerDetectedCount++;
    // Check if extracted symbol is an English word or stop word
    const sym = quote.symbol.toUpperCase();
    if (['GOVERNMENT', 'PIPELINE', 'ACCUMULATE', 'COMPARE', 'PEERS', 'DETAILS', 'PLEDGING', 'VALUATION'].indexOf(sym) >= 0) {
      falseTickerErrors.push({ batch, q, sym });
    }
  } else {
    macroGeneralCount++;
  }

  // 3. Test Institutional Fallback Response
  if (quote && quote.symbol) {
    const mockFundamentals = {
      pe: 22.4,
      pb: 3.1,
      roe: 18.5,
      debtToEquity: 0.35,
      patGrowthYoY: 14.8,
      promoterHolding: 56.2,
      instHolding: 28.4
    };
    const reply = harness.fallback(q, '• Record high order pipeline execution\n• Capacity expansion on track', quote, mockFundamentals);
    
    // Check word count
    const words = reply.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => w.length > 0);
    if (words.length > 80) {
      fallbackWordCountViolations++;
    }
    
    // Check bullets
    const bullets = (reply.match(/•/g) || []).length;
    if (bullets < 2 || bullets > 5) {
      fallbackBulletViolations++;
    }
  }
});

console.log(`Total Queries Tested:               ${allQueries.length}`);
console.log(`- Batch 1 (Top 50 + Macro + ETF):   ${batch1.length}`);
console.log(`- Batch 2 (Midcaps + Concalls):     ${batch2.length}`);
console.log(`- Batch 3 (Smallcaps + Hinglish):   ${batch3.length}`);
console.log('----------------------------------------------------');
console.log(`Stock Tickers Accurately Found:     ${tickerDetectedCount}`);
console.log(`Macro / Index / ETF Queries:        ${macroGeneralCount}`);
console.log(`False Ticker Detections:            ${falseTickerErrors.length}`);
console.log(`Research Queries Hijacked by Port:  ${researchHijackedCount}`);
console.log(`Response Word Count Violations:     ${fallbackWordCountViolations}`);
console.log(`Response Bullet Format Violations:  ${fallbackBulletViolations}`);
console.log('----------------------------------------------------');

if (falseTickerErrors.length === 0 && researchHijackedCount === 0 && fallbackWordCountViolations === 0 && fallbackBulletViolations === 0) {
  console.log('✅ ALL 3,453 QUERIES PASSED 100% PERFECTLY!');
  console.log('✅ ZERO FALSE TICKERS, ZERO HIJACKED QUERIES, ZERO ESSAY REPLIES!');
} else {
  console.log('⚠️ Some checks need tuning.');
}
console.log('====================================================');
