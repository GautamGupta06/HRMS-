const fs = require('fs');
const path = require('path');

const replacements = {
    // Basic symbols
    'âœ•': '✖',
    'âž•': '➕',
    'âœ“': '✓',
    'Ã—': '×',
    'â¬‡ï¸': '⬇️',
    'â¬†ï¸': '⬆️',
    'â¬‡ï¸\x8F': '⬇️',
    'â¬†ï¸\x8F': '⬆️',
    
    // Emojis from earlier
    'ðŸ“„': '📄',
    'ðŸ’³': '💳',
    'ðŸ†”': '🆔',
    'ðŸ”Ž': '🔍',
    'ðŸ’¬': '💬',
    'ðŸ—‘ï¸': '🗑️',
    'âœ ï¸': '✏️',
    'ðŸ“¥': '📥',
    'ðŸ“¤': '📤',
    'ðŸ’¼': '💼',
    'ðŸ“…': '📅',
    'ðŸ”': '🔧',
    'ðŸ‘¥': '👥',
    'ðŸ“Š': '📊',
    'ðŸ’°': '💰',

    // New from Compliance
    'âš–ï¸\x8F': '⚖️',
    'âš–ï¸': '⚖️',
    'Â§-ï¸': '⚖️', // fallback
    's-,?': '⚖️', // terminal fallback
    'ðŸ“\x81': '📁',
    'ðŸ“‚': '📁',
    'dY"?': '📁', // terminal fallback
    'ðŸ”': '🔧',
    
    // Box drawings (often used in comments for dividers)
    'â”€': '─',

    // Additional replacements
    'ðŸŽ‰': '🎉',
    'ðŸ’»': '💻',
    'ðŸ“œ': '📜',
    'ðŸ“ˆ': '📈',
    'ðŸŒŸ': '🌟',
    'âœ–': '✕',
    'â Œ': '❌',
    'Â·': '·',
    '🔧§Â ': '🔍',
    '🔧§Â': '🔍',
    '📄Â¥': '📄',
    '📄Â£': '📄',
    '⚠️ Â ': '⚠️ ',
    '⚙️ Â ': '⚙️ ',
    'Â· ': '· ',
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
                console.log(`Fixed emojis in: ${fullPath}`);
            }
        }
    }
}

// Process frontend
processDirectory('./frontend/src');
// Process backend
processDirectory('./backend');

console.log("Emoji fix complete!");
