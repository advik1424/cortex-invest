const fs = require('fs');

const code = fs.readFileSync('AdvikSSS.gs', 'utf8');
const batch2 = JSON.parse(fs.readFileSync('test_1000_batch2.json', 'utf8'));

// Extract fetchLiveYahooFinanceQuote_
const startIdx = code.indexOf('function fetchLiveYahooFinanceQuote_');
const endIdx = code.indexOf('function fetchLiveMarketNews_');
const rawFn = code.slice(startIdx, endIdx);

// Provide mock environment
const mockEnv = `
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
              regularMarketPrice: 100,
              chartPreviousClose: 99,
              regularMarketDayHigh: 102,
              regularMarketDayLow: 98
            }
          }]
        }
      })
    };
  }
};
const log_ = () => {};
${rawFn}
return fetchLiveYahooFinanceQuote_(query);
`;

const fetchFn = new Function('query', mockEnv);

let detected = 0;
let errors = [];

batch2.forEach((q, idx) => {
  try {
    const res = fetchFn(q);
    if (!res || !res.symbol) {
      errors.push({ idx, q, sym: 'NONE' });
    } else {
      detected++;
    }
  } catch(e) {
    errors.push({ idx, q, err: e.message });
  }
});

console.log('Total Queries in Batch 2:', batch2.length);
console.log('Successfully Detected:', detected);
console.log('Errors:', errors.length);
if (errors.length > 0) {
  console.log('Errors sample:', errors.slice(0, 10));
}
