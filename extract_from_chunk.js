const fs = require('fs');

const chunkPath = 'C:/Users/ASUS-PC/.gemini/antigravity/brain/f9ab7a58-7835-405d-8b5c-8ff9053c8339/.system_generated/logs/chunks/transcript_full/00000037.jsonl';
const data = fs.readFileSync(chunkPath, 'utf8');

// Match all Q0001 to Q5000 lines
// In OCR text, they look like: Q0001 [HIGH] What are the top stock market headlines in India today?
// or Q0088 How should investors position their portfolio around RBI repo rate decision?
const regex = /Q(\d{4})\s+(?:\[HIGH\]\s+)?([^\r\n\\"]+)/g;
let match;
const questionsMap = new Map();

while ((match = regex.exec(data)) !== null) {
  const qNum = parseInt(match[1], 10);
  const qText = match[2].trim().replace(/\\n/g, '').replace(/\\r/g, '');
  if (qNum >= 1 && qNum <= 5000 && !questionsMap.has(qNum)) {
    questionsMap.set(qNum, { qNum, text: qText });
  }
}

console.log('Total PDF Questions Extracted from chunk:', questionsMap.size);

const sorted = Array.from(questionsMap.values()).sort((a, b) => a.qNum - b.qNum);
if (sorted.length > 0) {
  console.log('Q0001:', sorted[0]);
  console.log('Q0100:', sorted.find(x => x.qNum === 100));
  console.log('Q1000:', sorted.find(x => x.qNum === 1000));
  console.log('Q2500:', sorted.find(x => x.qNum === 2500));
  console.log('Q5000:', sorted[sorted.length - 1]);
  fs.writeFileSync('pdf_5000_questions.json', JSON.stringify(sorted.map(x => x.text), null, 2));
  console.log('Saved all questions into pdf_5000_questions.json!');
}
