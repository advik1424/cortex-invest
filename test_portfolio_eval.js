const fs = require('fs');
const code = fs.readFileSync('AdvikSSS.gs', 'utf8');
const batch1 = JSON.parse(fs.readFileSync('test_1000_queries.json', 'utf8'));
const batch2 = JSON.parse(fs.readFileSync('test_1000_batch2.json', 'utf8'));

// Extract parsePortfolioCommand_
const startIdx = code.indexOf('function parsePortfolioCommand_');
const endIdx = code.indexOf('function executePortfolioBuyCommand_');
const rawFn = code.slice(startIdx, endIdx);

const mockEnv = `
function getUniverse_() { return []; }
${rawFn}
return parsePortfolioCommand_(text);
`;

const parseFn = new Function('text', mockEnv);

let hijacked1 = 0;
batch1.forEach(q => {
  const qLower = q.toLowerCase();
  const isIntentionalPort = (
    qLower.startsWith('maine ') ||
    qLower.indexOf('kharid liye') >= 0 ||
    qLower.indexOf('bech diye') >= 0 ||
    qLower === 'mera portfolio dikhao' ||
    qLower.indexOf('portfolio holding') >= 0
  );
  const res = parseFn(q);
  if (res && !isIntentionalPort) {
    console.log('Batch 1 Hijacked:', q, res);
    hijacked1++;
  }
});

let hijacked2 = 0;
batch2.forEach(q => {
  const res = parseFn(q);
  if (res) {
    console.log('Batch 2 Hijacked:', q, res);
    hijacked2++;
  }
});

console.log('Batch 1 Research Queries Hijacked by Portfolio:', hijacked1);
console.log('Batch 2 Research Queries Hijacked by Portfolio:', hijacked2);
