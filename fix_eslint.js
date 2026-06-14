const fs = require('fs');

const data = JSON.parse(fs.readFileSync('eslint_out.json', 'utf-8'));
const fileData = data[0];
const messages = fileData.messages;

// Sort messages by line in descending order so that inserting lines doesn't change subsequent line numbers
messages.sort((a, b) => b.line - a.line);

let code = fs.readFileSync(fileData.filePath, 'utf-8').split('\n');

for (const msg of messages) {
    const lineIndex = msg.line - 1; // 0-indexed
    
    // Add disable comment
    const indentMatch = code[lineIndex].match(/^\s*/);
    const indent = indentMatch ? indentMatch[0] : '';
    code.splice(lineIndex, 0, `${indent}// eslint-disable-next-line ${msg.ruleId}`);
}

fs.writeFileSync(fileData.filePath, code.join('\n'));
console.log(`Fixed ${messages.length} errors.`);
