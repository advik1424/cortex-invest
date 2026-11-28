const fs = require('fs');
const readline = require('readline');

async function extractQuestions() {
  const chunkPath = 'C:/Users/ASUS-PC/.gemini/antigravity/brain/f9ab7a58-7835-405d-8b5c-8ff9053c8339/.system_generated/logs/chunks/transcript_full/00000037.jsonl';
  const fileStream = fs.createReadStream(chunkPath);

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const questionsMap = new Map();

  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line);
      const text = JSON.stringify(obj);
      if (text.indexOf('What are the top stock market headlines') >= 0) {
        console.log('Found object containing OCR text, type:', obj.type);
        // Search inside obj
        const rawContent = typeof obj.content === 'string' ? obj.content : JSON.stringify(obj);
        const regex = /Q(\d{4})\s+(?:\[HIGH\]\s+)?([^\r\n\\]+)/g;
        let match;
        while ((match = regex.exec(rawContent)) !== null) {
          const qNum = parseInt(match[1], 10);
          const qText = match[2].trim();
          if (qNum >= 1 && qNum <= 5000 && !questionsMap.has(qNum)) {
            questionsMap.set(qNum, { qNum, text: qText });
          }
        }
      }
    } catch(e) {}
  }

  console.log('Extracted question count:', questionsMap.size);
  if (questionsMap.size > 0) {
    const sorted = Array.from(questionsMap.values()).sort((a, b) => a.qNum - b.qNum);
    console.log('Sample Q1:', sorted[0]);
    console.log('Sample Q500:', sorted.find(x => x.qNum === 500));
    console.log('Sample Q1500:', sorted.find(x => x.qNum === 1500));
    console.log('Sample Q3000:', sorted.find(x => x.qNum === 3000));
    console.log('Sample Q5000:', sorted[sorted.length - 1]);
    fs.writeFileSync('pdf_5000_questions.json', JSON.stringify(sorted.map(x => x.text), null, 2));
    console.log('Saved to pdf_5000_questions.json!');
  }
}

extractQuestions();
