const fs = require('fs');
const path = require('path');

const replacements = {
    'â€¢': '•',
    'â†’': '→',
    'âš ï¸': '⚠️',
    'â‚¹': '₹',
    'â€”': '—',
    'â€“': '–',
    'â€™': '’',
    'â€œ': '“',
    'â€': '”',
    'âœ…': '✅',
    'â—¦': '◦',
    'â€¼ï¸': '‼️',
    'â†“': '↓',
    'â†‘': '↑',
    'âš™ï¸': '⚙️',
    'â€': '”', // fallback for quotes that got clipped
    'âš ': '⚠️', // clipped warning
    'âœ…': '✅',
    'â€²': '′',
    'â—': '●',
    'â•': '═',
};

function processDirectory(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            if (file !== 'node_modules' && file !== '.git') {
                processDirectory(fullPath);
            }
        } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;

            for (const [mojibake, correct] of Object.entries(replacements)) {
                if (content.includes(mojibake)) {
                    content = content.split(mojibake).join(correct);
                    modified = true;
                }
            }

            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Fixed encoding in: ${fullPath}`);
            }
        }
    }
}

processDirectory('./frontend/src');
console.log("Encoding fix complete!");
