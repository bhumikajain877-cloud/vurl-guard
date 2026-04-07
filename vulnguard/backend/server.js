/**
 * Website Vulnerability Scanner - Backend Server
 *
 * Pure Node.js HTTP server (no external dependencies).
 * All checks are simulated/prototype-level — no real hacking is performed.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { scanUrl } = require('./scanner');

const PORT = 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// ─── In-memory scan history ───────────────────────────────────────────────────
let scanHistory = [];

// ─── MIME types for static file serving ──────────────────────────────────────
const MIME_TYPES = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.ico':  'image/x-icon',
  '.png':  'image/png',
  '.svg':  'image/svg+xml',
};

/** Read the full request body as a string */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/** Send a JSON response */
function sendJSON(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

/** Serve a static file from the frontend directory */
function serveStatic(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'text/plain';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(FRONTEND_DIR, 'index.html'), (err2, html) => {
        if (err2) { res.writeHead(404); res.end('Not Found'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

// ─── Request Router ───────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const method = req.method.toUpperCase();
  const url = req.url.split('?')[0];

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  // POST /scan
  if (method === 'POST' && url === '/scan') {
    try {
      const body = await readBody(req);
      const { url: inputUrl } = JSON.parse(body);

      if (!inputUrl || typeof inputUrl !== 'string') {
        return sendJSON(res, 400, { error: 'Please provide a valid URL.' });
      }

      const urlPattern = /^(https?:\/\/)?([\w\-]+\.)+[\w\-]+(\/[\w\-._~:/?#[\]@!$&'()*+,;=]*)?$/i;
      if (!urlPattern.test(inputUrl.trim())) {
        return sendJSON(res, 400, {
          error: 'Invalid URL format. Please enter a valid website URL (e.g., https://example.com).',
        });
      }

      const result = scanUrl(inputUrl.trim());

      scanHistory.unshift({
        id: Date.now(),
        url: inputUrl.trim(),
        timestamp: new Date().toISOString(),
        score: result.score,
        risk: result.risk,
      });
      if (scanHistory.length > 50) scanHistory.pop();

      return sendJSON(res, 200, result);
    } catch (err) {
      console.error('Scan error:', err);
      return sendJSON(res, 500, { error: 'An internal error occurred during the scan.' });
    }
  }

  // GET /history
  if (method === 'GET' && url === '/history') {
    return sendJSON(res, 200, scanHistory);
  }

  // POST /history/clear
  if (method === 'POST' && url === '/history/clear') {
    scanHistory = [];
    return sendJSON(res, 200, { message: 'History cleared.' });
  }

  // Static files
  if (method === 'GET') {
    const filePath = url === '/'
      ? path.join(FRONTEND_DIR, 'index.html')
      : path.join(FRONTEND_DIR, url);

    if (!filePath.startsWith(FRONTEND_DIR)) {
      res.writeHead(403); res.end('Forbidden');
      return;
    }

    serveStatic(res, filePath);
    return;
  }

  sendJSON(res, 404, { error: 'Not found.' });
});

server.listen(PORT, () => {
  console.log(`\n🛡️  VulnGuard running at http://localhost:${PORT}\n`);
  console.log('  Press Ctrl+C to stop.\n');
});
