const fs = require('fs');
const path = './backend/routes/employees.js';
let content = fs.readFileSync(path, 'utf8');
const endpoint = fs.readFileSync('my_team_endpoint.txt', 'utf8');
content = content.replace('module.exports = router;', endpoint + '\nmodule.exports = router;');
fs.writeFileSync(path, content);
