const fs = require('fs');
const path = require('path');

const targetDirs = [
    'frontend/src/admin',
    'frontend/src/hr',
    'frontend/src/employee',
    'frontend/src/components'
];

function processDirectory(dirPath) {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
        const fullPath = path.join(dirPath, file);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            processDirectory(fullPath);
        } else if (fullPath.endsWith('.jsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;

            // Replacements
            if (content.includes('indigo-')) {
                content = content.replace(/indigo-/g, 'rose-');
                modified = true;
            }
            if (content.includes('cyan-')) {
                content = content.replace(/cyan-/g, 'rose-');
                modified = true;
            }
            // Some gradients use sky-600 or blue-600
            if (content.includes('sky-600')) {
                content = content.replace(/sky-600/g, 'rose-700');
                modified = true;
            }
            if (content.includes('blue-')) {
                content = content.replace(/blue-/g, 'rose-');
                modified = true;
            }
            // For Dashboard loaders, there's bg-[#f8fafc] and selection:bg-indigo-100
            if (content.includes('selection:bg-rose-100 selection:text-rose-900')) {
                // already handled by indigo replacement
            }

            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Updated ${fullPath}`);
            }
        }
    }
}

targetDirs.forEach(dir => {
    const fullDir = path.join(__dirname, dir);
    if (fs.existsSync(fullDir)) {
        processDirectory(fullDir);
    }
});
console.log('Reskin complete.');
