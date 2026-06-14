const fs = require('fs');

let c = fs.readFileSync('frontend/src/superadmin/SuperAdminDashboard.jsx', 'utf-8');
let lines = c.split('\n');

let startIdx = -1;
let endIdx = -1;

for(let i=0; i<lines.length; i++) {
    if(lines[i].includes('Security Settings Section (inside User Directory')) startIdx = i;
    // Find the closing brace of the Security Settings block
    if(startIdx !== -1 && i > startIdx && lines[i].trim() === ')}') {
        endIdx = i;
        break;
    }
}

if (startIdx !== -1 && endIdx !== -1) {
    let block = lines.splice(startIdx, endIdx - startIdx + 1);
    
    // The target is just before the closing </div> of the Global Users block
    // which is around line 2351, immediately preceding `});` and `})()}`
    let targetIdx = lines.findIndex(l => l.includes('})()}')) - 2;
    
    // Insert the block with correct indentation
    lines.splice(targetIdx, 0, ...block.map(l => l.replace(/^            /, '                                ')));
}

c = lines.join('\n');

// Fix the subscriptionPlan select dropdown
c = c.replace(
    /{t==='select'&&k==='subscriptionPlan'[^}]+}/, 
    `{t==='select'&&k==='subscriptionPlan'?<select value={formData[k]} onChange={e=>setFormData({...formData,[k]:e.target.value})} className="sd-input sd-select"><option value="">Select a Plan</option>{plans.length > 0 ? plans.map(p => <option key={p._id || p.name} value={p.name}>{p.name}</option>) : <><option value="Free Trial">Free Trial</option><option value="Starter">Starter</option><option value="Business">Business</option><option value="Enterprise">Enterprise</option></>}</select>`
);

fs.writeFileSync('frontend/src/superadmin/SuperAdminDashboard.jsx', c);
console.log("Done");
