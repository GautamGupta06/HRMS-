const fs = require('fs');
const path = './backend/routes/leaves.js';
let content = fs.readFileSync(path, 'utf8');
const endpoint = fs.readFileSync('leaves_endpoints.txt', 'utf8');
content = content.replace('module.exports = router;', endpoint + '\nmodule.exports = router;');
fs.writeFileSync(path, content);
