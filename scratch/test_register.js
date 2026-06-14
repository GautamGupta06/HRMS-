const http = require('http');

const data = JSON.stringify({
    companyName: 'Test Company',
    adminEmail: 'testcompany' + Date.now() + '@test.com',
    password: 'Password@123',
    name: 'Test CEO',
    phone: '1234567890',
    companyType: 'Startup',
    industryType: 'IT',
    companySize: '1-10',
    website: '',
    companyStartDate: '',
    establishedYear: '',
    gstNumber: '',
    panNumber: '',
    tanNumber: '',
    regNumber: '',
    address: '',
    branchAddresses: '',
    city: '',
    state: '',
    country: 'India',
    pinCode: '',
    linkedIn: '',
    facebook: '',
    twitter: '',
    subscriptionPlan: 'Free Trial',
    financialYear: 'Apr-Mar',
    workingDays: 'Mon-Fri',
    workingHours: '9 AM - 6 PM',
    timeZone: 'IST',
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    language: 'English',
    smtpHost: '',
    smtpPort: '587',
    smtpUser: '',
    smtpPass: ''
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/superadmin/companies',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
        console.log('STATUS:', res.statusCode);
        console.log('BODY:', body);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
