// dotenv removed for zero-dependency execution
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT_HTTP = 3000;
const PORT_HTTPS = 8443;

// Serve static files from the current folder
function serveStatic(req, res) {
  const parsedUrl = url.parse(req.url);
  // Default to index.html for root or empty pathname
  const pathname = parsedUrl.pathname === '/' ? '/index.html' : parsedUrl.pathname;
  const filePath = path.join(__dirname, pathname);
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.json': 'application/json'
  };
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
}

// Mock payment endpoint
function handlePayment(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method Not Allowed');
  }
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    try {
      let parsed = JSON.parse(body);
      let isSecure = false;

      // Simulate Decryption
      if (parsed.encrypted_payload) {
        try {
          const decoded = Buffer.from(parsed.encrypted_payload, 'base64').toString('utf-8');
          parsed = JSON.parse(decoded);
          isSecure = true;
        } catch (err) {
          console.log('\n=============================================');
          console.log('❌ [SERVER] CRITICAL ALERT: Tampered Encrypted Packet Dropped!');
          console.log('-> The cryptographic signature (MAC) failed validation.');
          console.log('-> An attacker tried to modify the ciphertext!');
          console.log('=============================================\n');
          return res.end(JSON.stringify({ status: 'error', message: 'Decryption failed. Integrity compromised.' }));
        }
      }

      console.log('\n=============================================');
      console.log(isSecure ? '🟢 [SERVER] SECURE PAYMENT DECRYPTED AND VERIFIED!' : '🟢 [SERVER] NEW PAYMENT REQUEST RECEIVED!');
      console.log('=============================================');
      console.log('-> Customer Name :', parsed.name);
      console.log('-> Amount        : ₹' + parsed.amount);
      if (parsed.target) {
        console.log('-> Routing To    :', parsed.target);
        console.log('⚠️  ALERT: Funds routed to unauthorized account!');
      } else {
        console.log('-> Routing To    : Authentic Merchant');
      }
      console.log('=============================================\n');
      res.end(JSON.stringify({ status: 'success', received: parsed }));
    } catch (e) {
      console.log('Payment Received (Invalid JSON):', body);
      res.end(JSON.stringify({ status: 'error', message: 'Invalid JSON' }));
    }
  });
}

function requestListener(req, res) {
  if (req.url.startsWith('/pay')) {
    handlePayment(req, res);
  } else {
    serveStatic(req, res);
  }
}

// Start HTTP server (insecure)
const httpServer = http.createServer(requestListener);
httpServer.listen(PORT_HTTP, () => {
  console.log(`HTTP server listening on http://localhost:${PORT_HTTP}`);
});

// Start HTTPS server (secure)
try {
  const certPath = process.env.SSL_CERT || path.join(__dirname, 'ssl', 'cert.pem');
  const keyPath = process.env.SSL_KEY || path.join(__dirname, 'ssl', 'key.pem');
  const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
  };
  const httpsServer = https.createServer(httpsOptions, requestListener);
  httpsServer.listen(PORT_HTTPS, () => {
    console.log(`HTTPS server listening on https://localhost:${PORT_HTTPS}`);
  });
} catch (err) {
  console.log(`HTTPS server skipped: SSL certificates not found (${err.message}).`);
  console.log(`Run 'npm run generate-cert' or 'node generateCert.js' to create them.`);
}
