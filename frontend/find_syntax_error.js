const fs = require('fs');
const babel = require('@babel/parser');
const file = 'g:/iae-1/hrms/frontend/src/superadmin/SuperAdminDashboard.jsx';
const code = fs.readFileSync(file, 'utf8');

const regex = /{activeTab === '([^']+)'/g;
let match;
const tabs = [];
while ((match = regex.exec(code)) !== null) {
  tabs.push({ name: match[1], index: match.index });
}

for (let i = 0; i < tabs.length; i++) {
  const start = tabs[i].index;
  const end = i < tabs.length - 1 ? tabs[i+1].index : code.indexOf('</main>');
  
  let tabChunk = code.substring(start, end);
  const wrapper = "import React from 'react'; export default function Test() { return <> " + tabChunk + " </>; }";
  try {
    babel.parse(wrapper, { sourceType: 'module', plugins: ['jsx'] });
  } catch(e) {
    console.log('TAB FAILED:', tabs[i].name, e.message);
  }
}
