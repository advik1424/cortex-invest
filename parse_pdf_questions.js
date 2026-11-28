const fs = require('fs');

const transcriptPath = 'C:/Users/ASUS-PC/.gemini/antigravity/brain/f9ab7a58-7835-405d-8b5c-8ff9053c8339/.system_generated/logs/transcript_full.jsonl';
const fileData = fs.readFileSync(transcriptPath, 'utf8');

// Match all occurrences of Q0001 through Q5000
const regex = /Q\d{4}\s+(?:\[HIGH\]\s+)?([^\r\n\\"]+)/g;
let match;
const questions = [];
const seen = new Set();

while ((match = regex.exec(fileData)) !== null) {
  const qText = match[1].trim();
  // Filter out any metadata lines
  if (qText.length > 5 && !seen.has(qText)) {
    seen.add(qText);
    questions.push(qText);
  }
}

console.log('Total PDF Questions Extracted:', questions.length);
if (questions.length > 0) {
  console.log('First Question:', questions[0]);
  console.log('Sample 100th Question:', questions[99]);
  console.log('Last Question:', questions[questions.length - 1]);
  fs.writeFileSync('pdf_5000_questions.json', JSON.stringify(questions, null, 2));
  console.log('Successfully saved to pdf_5000_questions.json!');
}
