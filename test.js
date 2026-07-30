const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/forgot-password',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body: ${data}`);
  });
});

req.on('error', (e) => {
  console.error(`Problem: ${e.message}`);
});

req.write(JSON.stringify({ email: "Redrepost84@gmail.com" }));
req.end();
