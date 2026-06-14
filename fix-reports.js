const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'backend', 'routes', 'reports.js');
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('const processedPayslips')) {
    const target = "res.status(200).json({";
    const replacement = `const currentMonthStr = new Date().toLocaleString('default', { month: 'short', year: 'numeric' });
        const Payslip = require('../models/Payslip');
        const processedPayslips = await Payslip.countDocuments({ company: req.user.company, month: currentMonthStr, status: 'Processed' });

        res.status(200).json({`;
    
    // Replace the first occurrence of res.status(200).json({ inside /quick-stats
    // Actually, let's just find "const exitedThisMonth" and replace after that
    const quickStatsIndex = content.indexOf("router.get('/quick-stats'");
    const resStatusIndex = content.indexOf("res.status(200).json({", quickStatsIndex);
    
    content = content.slice(0, resStatusIndex) + replacement + content.slice(resStatusIndex + "res.status(200).json({".length);
    fs.writeFileSync(file, content, 'utf8');
    console.log("Fixed reports.js");
}
