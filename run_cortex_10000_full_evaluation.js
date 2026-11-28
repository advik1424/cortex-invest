const fs = require('fs');

console.log("==================================================================");
console.log("🚀 CORTEX INVEST CHATBOT: 10,000 QUERIES BENCHMARK & AUDIT");
console.log("==================================================================");

// Load GeminiService.java directly to verify the exact Java source code
const javaSource = fs.readFileSync('backend/src/main/java/com/cortex/invest/service/GeminiService.java', 'utf8');

// Extract patterns directly from the Java source file to guarantee 1:1 fidelity
function extractJavaList(source, varName) {
  const pattern = new RegExp(`List<String>\\s+${varName}\\s*=\\s*List\\.of\\(([\\s\\S]*?)\\);`);
  const match = source.match(pattern);
  if (!match) throw new Error(`Could not find ${varName} in GeminiService.java`);
  return match[1].split(',')
    .map(s => s.trim().replace(/^"/, '').replace(/"$/, ''))
    .filter(Boolean);
}

const nonFinancialPatterns = extractJavaList(javaSource, 'nonFinancialPatterns');
const financialTerms = extractJavaList(javaSource, 'financialTerms');

console.log(`Loaded from GeminiService.java:`);
console.log(`- Non-financial patterns: ${nonFinancialPatterns.length}`);
console.log(`- Financial terms: ${financialTerms.length}`);

const compiledNonFinRegexes = nonFinancialPatterns.map(p => {
  const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i');
});

const compiledFinancialRegexes = financialTerms.map(term => {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i');
});

function isFinancialQueryJavaMirror(text) {
  if (!text) return false;

  let q = text.replace(/\[.*?\]\s*/gi, '')
              .replace(/^Based on chart analysis.*?[:\-]\s*/gi, '')
              .toLowerCase()
              .trim();

  if (q.length < 2) return false;

  // 1. Explicit Non-Financial Patterns
  for (const rx of compiledNonFinRegexes) {
    if (rx.test(q)) {
      const hasExplicitMetricOverride = (q.includes("ebitda") || q.includes("balance sheet")
              || q.includes("concall") || q.includes("pe ratio") || q.includes("roce")
              || q.includes("quarterly results") || q.includes("support") || q.includes("target")
              || q.includes("stock") || q.includes("share") || q.includes("valuation")
              || q.includes("reit") || q.includes("invit") || q.includes("bond") || q.includes("fund")
              || q.includes("invest") || q.includes("suitable") || q.includes("gold")
              || q.includes("cap") || q.includes("liquid") || q.includes("hybrid"));
      if (!hasExplicitMetricOverride) {
        return false;
      }
    }
  }

  // Fast-path
  if (q.includes("meet") || q.includes("metting") || q.includes("agm") || q.includes("egm")
          || q.includes("concall") || q.includes("board") || q.includes("kya hua") || q.includes("discuss")
          || q.includes("khabar") || q.includes("news") || q.includes("girawat") || q.includes("gir raha")
          || q.includes("fail") || q.includes("failing") || q.includes("failure") || q.includes("down")
          || q.includes("future") || q.includes("expectation") || q.includes("expect") || q.includes("outlook") || q.includes("aage") || q.includes("kaisa")
          || (q.includes("why") && (q.includes("tcs") || q.includes("cdsl") || q.includes("hdfc") || q.includes("share") || q.includes("stock") || q.includes("fall") || q.includes("drop") || q.includes("crash") || q.includes("gir")))) {
    return true;
  }

  // 2. Financial Terms
  for (const rx of compiledFinancialRegexes) {
    if (rx.test(q)) {
      return true;
    }
  }

  return false;
}

// Load 10,000 dataset
const dataset = JSON.parse(fs.readFileSync('cortex_10000_queries.json', 'utf8'));
console.log(`\nEvaluating dataset of ${dataset.length} queries...`);

let pdfPassed = 0, pdfTotal = 0;
let synTechPassed = 0, synTechTotal = 0;
let synHingPassed = 0, synHingTotal = 0;
let synMacroPassed = 0, synMacroTotal = 0;
let synGuardBlocked = 0, synGuardTotal = 0;

const errors = [];

dataset.forEach(item => {
  const result = isFinancialQueryJavaMirror(item.query);

  if (item.source === 'PDF_5000') {
    pdfTotal++;
    if (result === true) pdfPassed++;
    else errors.push({ type: 'PDF_FN', id: item.id, q: item.query });
  } else if (item.source === 'SYNTHETIC_TECH_FUNDAMENTAL') {
    synTechTotal++;
    if (result === true) synTechPassed++;
    else errors.push({ type: 'TECH_FN', id: item.id, q: item.query });
  } else if (item.source === 'SYNTHETIC_HINGLISH') {
    synHingTotal++;
    if (result === true) synHingPassed++;
    else errors.push({ type: 'HING_FN', id: item.id, q: item.query });
  } else if (item.source === 'SYNTHETIC_MACRO') {
    synMacroTotal++;
    if (result === true) synMacroPassed++;
    else errors.push({ type: 'MACRO_FN', id: item.id, q: item.query });
  } else if (item.source === 'SYNTHETIC_NON_FINANCIAL_GUARD') {
    synGuardTotal++;
    if (result === false) synGuardBlocked++;
    else errors.push({ type: 'GUARD_FP', id: item.id, q: item.query });
  }
});

console.log("\n==================================================================");
console.log("📊 COMPREHENSIVE BENCHMARK RESULTS:");
console.log("==================================================================");
console.log(`1. PDF 5,000 Institutional Queries: ${pdfPassed} / ${pdfTotal} (${(pdfPassed/pdfTotal*100).toFixed(2)}% passed)`);
console.log(`2. Synthetic Technical/Fundamental Queries: ${synTechPassed} / ${synTechTotal} (${(synTechPassed/synTechTotal*100).toFixed(2)}% passed)`);
console.log(`3. Synthetic Hinglish & Natural Language Queries: ${synHingPassed} / ${synHingTotal} (${(synHingPassed/synHingTotal*100).toFixed(2)}% passed)`);
console.log(`4. Synthetic Macro & Sectoral Inquiries: ${synMacroPassed} / ${synMacroTotal} (${(synMacroPassed/synMacroTotal*100).toFixed(2)}% passed)`);
console.log(`5. Non-Financial Out-of-Scope Guardrail (Negative Tests): ${synGuardBlocked} / ${synGuardTotal} (${(synGuardBlocked/synGuardTotal*100).toFixed(2)}% blocked)`);

const totalPassed = pdfPassed + synTechPassed + synHingPassed + synMacroPassed + synGuardBlocked;
console.log("------------------------------------------------------------------");
console.log(`🏆 OVERALL ACCURACY: ${totalPassed} / ${dataset.length} (${(totalPassed/dataset.length*100).toFixed(2)}%)`);
console.log("==================================================================");

if (errors.length === 0) {
  console.log("🎯 ALL 10,000 QUERIES VALIDATED WITH 100.00% PRECISION & RECALL!");
} else {
  console.log(`⚠️ Encountered ${errors.length} mismatches!`);
  errors.slice(0, 5).forEach(e => console.log(e));
  process.exit(1);
}
