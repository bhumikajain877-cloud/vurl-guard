/**
 * VulnGuard — Frontend Application Logic
 * Handles scanning, result display, history, report download, and UI interactions.
 */

// ─── State ─────────────────────────────────────────────────────────────────
let currentResult = null;

// ─── DOM References ────────────────────────────────────────────────────────
const urlInput = document.getElementById('urlInput');
const scanBtn = document.getElementById('scanBtn');
const hero = document.getElementById('hero');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const resultsDashboard = document.getElementById('resultsDashboard');

// ─── Initialize background particles on load ──────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  createParticles();
  setupNavigation();
  // Allow Enter key to trigger scan
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startScan();
  });
});

/** Create floating background particles */
function createParticles() {
  const container = document.getElementById('bgParticles');
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 4 + 1;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDuration = Math.random() * 15 + 10 + 's';
    p.style.animationDelay = Math.random() * 10 + 's';
    container.appendChild(p);
  }
}

/** Setup nav button switching */
function setupNavigation() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.section;
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
      document.getElementById(section + 'Section').classList.add('active');
      if (section === 'history') loadHistory();
    });
  });
}

// ─── Scan Flow ─────────────────────────────────────────────────────────────

/** Main scan entry point — called by the Scan Now button */
async function startScan() {
  const url = urlInput.value.trim();
  if (!url) {
    showError('Please enter a website URL to scan.');
    return;
  }

  // Hide previous results/errors
  hideError();
  resultsDashboard.classList.remove('visible');
  hero.style.display = 'none';
  loadingOverlay.classList.add('visible');

  // Animate loading steps
  await animateLoadingSteps();

  try {
    const response = await fetch('/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Scan failed.');
    }

    currentResult = data;
    loadingOverlay.classList.remove('visible');
    displayResults(data);
  } catch (err) {
    loadingOverlay.classList.remove('visible');
    hero.style.display = 'block';
    showError(err.message || 'Failed to connect to scanner service.');
  }
}

/** Animate the loading step indicators */
function animateLoadingSteps() {
  return new Promise((resolve) => {
    const steps = ['step1', 'step2', 'step3', 'step4'];
    const progressBar = document.getElementById('progressBar');
    steps.forEach((id) => {
      const el = document.getElementById(id);
      el.classList.remove('active', 'done');
    });
    progressBar.style.width = '0%';
    let i = 0;
    const interval = setInterval(() => {
      if (i > 0) document.getElementById(steps[i - 1]).classList.replace('active', 'done');
      if (i < steps.length) {
        document.getElementById(steps[i]).classList.add('active');
        progressBar.style.width = ((i + 1) / steps.length * 100) + '%';
        i++;
      } else {
        clearInterval(interval);
        setTimeout(resolve, 300);
      }
    }, 500);
  });
}

// ─── Display Results ───────────────────────────────────────────────────────

function displayResults(data) {
  // Score ring animation
  const scoreFill = document.getElementById('scoreFill');
  const circumference = 2 * Math.PI * 70; // r=70
  const offset = circumference - (data.score / 100) * circumference;

  // Set stroke color based on risk
  const colors = { Low: '#22c55e', Medium: '#f59e0b', High: '#ef4444' };
  scoreFill.style.stroke = colors[data.risk] || '#818cf8';
  setTimeout(() => { scoreFill.style.strokeDashoffset = offset; }, 100);

  // Animate score number
  animateNumber('scoreNumber', 0, data.score, 1200);

  // Risk badge
  const riskBadge = document.getElementById('riskBadge');
  riskBadge.className = 'risk-badge ' + data.risk.toLowerCase();
  document.getElementById('riskDot').style.background = colors[data.risk];
  document.getElementById('riskText').textContent = data.risk + ' Risk';

  // Meta info
  document.getElementById('scannedUrl').textContent = data.url;
  document.getElementById('scanDate').textContent = 'Scanned: ' + new Date(data.scanDate).toLocaleString();

  // HTTPS card
  const httpsData = data.details.https;
  document.getElementById('httpsIcon').className = 'card-icon ' + (httpsData.secure ? 'secure' : 'vulnerable');
  document.getElementById('httpsScore').textContent = '+' + httpsData.score + ' pts';
  document.getElementById('httpsMessage').textContent = httpsData.message;
  const httpsTag = document.getElementById('httpsTag');
  httpsTag.textContent = httpsData.secure ? '🔒 Secure' : '🔓 Not Secure';
  httpsTag.className = 'status-tag ' + (httpsData.secure ? 'secure' : 'insecure');

  // Password card
  const pwdData = data.details.passwords;
  document.getElementById('passwordIcon').className = 'card-icon ' + (pwdData.vulnerable ? 'vulnerable' : 'secure');
  document.getElementById('passwordScore').textContent = '+' + pwdData.score + ' pts';
  document.getElementById('passwordMessage').textContent = pwdData.message;

  const attemptsEl = document.getElementById('passwordAttempts');
  attemptsEl.innerHTML = '';
  pwdData.testedPasswords.forEach((t) => {
    const tag = document.createElement('span');
    tag.className = 'pwd-tag ' + t.result;
    tag.innerHTML = (t.result === 'success' ? '✗ ' : '✓ ') + t.password;
    attemptsEl.appendChild(tag);
  });

  // Ports card
  const portData = data.details.ports;
  document.getElementById('portsIcon').className = 'card-icon ' + (portData.riskyOpenCount > 0 ? 'warning' : 'secure');
  document.getElementById('portsScore').textContent = '+' + portData.score + ' pts';
  document.getElementById('portsMessage').textContent = portData.message;

  const portGrid = document.getElementById('portGrid');
  portGrid.innerHTML = '';
  portData.ports.forEach((p) => {
    let cls = 'closed';
    if (p.status === 'open') cls = p.risky ? 'risky-open' : 'safe';
    const item = document.createElement('div');
    item.className = 'port-item ' + cls;
    item.innerHTML = `
      <span class="port-number">:${p.port}</span>
      <span class="port-service">${p.service}</span>
      <span class="port-status-dot"></span>
    `;
    portGrid.appendChild(item);
  });

  // Vulnerabilities
  const vulnCount = document.getElementById('vulnCount');
  const vulnList = document.getElementById('vulnList');
  vulnList.innerHTML = '';
  vulnCount.textContent = data.issues.length;
  vulnCount.className = 'vuln-count' + (data.issues.length === 0 ? ' safe' : '');

  if (data.issues.length === 0) {
    vulnList.innerHTML = `<div class="no-vulns">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      No vulnerabilities detected — great job!
    </div>`;
  } else {
    const severityIcons = { high: '🔴', medium: '🟡', low: '🟢' };
    data.issues.forEach((issue, i) => {
      const el = document.createElement('div');
      el.className = 'vuln-item';
      el.style.animationDelay = (i * 0.1) + 's';
      el.innerHTML = `
        <div class="vuln-severity ${issue.severity}">${severityIcons[issue.severity] || '⚪'}</div>
        <div class="vuln-details">
          <div class="vuln-item-title">${issue.title}</div>
          <div class="vuln-desc">${issue.description}</div>
          <div class="vuln-rec">💡 ${issue.recommendation}</div>
        </div>
      `;
      vulnList.appendChild(el);
    });
  }

  // Show dashboard
  resultsDashboard.classList.add('visible');
}

/** Animate a number counting up */
function animateNumber(elementId, start, end, duration) {
  const el = document.getElementById(elementId);
  const range = end - start;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = Math.round(start + range * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ─── Error Handling ────────────────────────────────────────────────────────

function showError(msg) {
  errorText.textContent = msg;
  errorMessage.classList.add('visible');
}

function hideError() {
  errorMessage.classList.remove('visible');
}

function dismissError() {
  hideError();
}

// ─── Reset Scanner ─────────────────────────────────────────────────────────

function resetScanner() {
  resultsDashboard.classList.remove('visible');
  hero.style.display = 'block';
  urlInput.value = '';
  urlInput.focus();
  // Reset score ring
  document.getElementById('scoreFill').style.strokeDashoffset = 440;
  document.getElementById('scoreNumber').textContent = '0';
}

// ─── History ───────────────────────────────────────────────────────────────

async function loadHistory() {
  try {
    const res = await fetch('/history');
    const history = await res.json();
    const list = document.getElementById('historyList');
    const empty = document.getElementById('emptyHistory');

    if (history.length === 0) {
      list.innerHTML = '';
      list.appendChild(empty);
      empty.style.display = 'block';
      return;
    }

    list.innerHTML = '';
    const colors = { Low: '#22c55e', Medium: '#f59e0b', High: '#ef4444' };

    history.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'history-item';
      el.style.animationDelay = (i * 0.05) + 's';
      el.innerHTML = `
        <div class="history-score" style="color:${colors[item.risk]}">${item.score}</div>
        <div class="history-info">
          <div class="history-url">${item.url}</div>
          <div class="history-time">${new Date(item.timestamp).toLocaleString()}</div>
        </div>
        <span class="history-risk ${item.risk.toLowerCase()}">${item.risk} Risk</span>
      `;
      el.addEventListener('click', () => {
        urlInput.value = item.url;
        document.getElementById('navScanner').click();
        startScan();
      });
      list.appendChild(el);
    });
  } catch (err) {
    console.error('Failed to load history:', err);
  }
}

async function clearHistory() {
  try {
    await fetch('/history/clear', { method: 'POST' });
    loadHistory();
  } catch (err) {
    console.error('Failed to clear history:', err);
  }
}

// ─── Download Report ───────────────────────────────────────────────────────

function downloadReport() {
  if (!currentResult) return;
  const d = currentResult;
  const lines = [
    '═══════════════════════════════════════════════════',
    '     VULNGUARD — WEBSITE VULNERABILITY REPORT      ',
    '═══════════════════════════════════════════════════',
    '',
    `URL:          ${d.url}`,
    `Scan Date:    ${new Date(d.scanDate).toLocaleString()}`,
    `Score:        ${d.score} / 100`,
    `Risk Level:   ${d.risk}`,
    '',
    '───────────────────────────────────────────────────',
    '  HTTPS ENCRYPTION',
    '───────────────────────────────────────────────────',
    `  Status:     ${d.details.https.secure ? 'SECURE' : 'NOT SECURE'}`,
    `  Points:     ${d.details.https.score} / 30`,
    `  Details:    ${d.details.https.message}`,
    '',
    '───────────────────────────────────────────────────',
    '  PASSWORD STRENGTH',
    '───────────────────────────────────────────────────',
    `  Status:     ${d.details.passwords.vulnerable ? 'VULNERABLE' : 'STRONG'}`,
    `  Points:     ${d.details.passwords.score} / 30`,
    `  Details:    ${d.details.passwords.message}`,
    `  Tested:     ${d.details.passwords.testedPasswords.map(t => t.password + ' (' + t.result + ')').join(', ')}`,
    '',
    '───────────────────────────────────────────────────',
    '  OPEN PORT SCAN',
    '───────────────────────────────────────────────────',
    `  Points:     ${d.details.ports.score} / 40`,
    `  Details:    ${d.details.ports.message}`,
    '',
    ...d.details.ports.ports.map(p =>
      `  Port ${String(p.port).padEnd(6)} ${p.service.padEnd(10)} ${p.status.padEnd(8)} ${p.risky ? '⚠ RISKY' : '  SAFE'}`
    ),
    '',
    '───────────────────────────────────────────────────',
    `  VULNERABILITIES FOUND: ${d.issues.length}`,
    '───────────────────────────────────────────────────',
  ];

  if (d.issues.length === 0) {
    lines.push('  ✅ No vulnerabilities detected!');
  } else {
    d.issues.forEach((issue, i) => {
      lines.push(`  ${i + 1}. [${issue.severity.toUpperCase()}] ${issue.title}`);
      lines.push(`     ${issue.description}`);
      lines.push(`     Recommendation: ${issue.recommendation}`);
      lines.push('');
    });
  }

  lines.push('', '═══════════════════════════════════════════════════');
  lines.push('  Report generated by VulnGuard Prototype');
  lines.push('  This is a simulated scan — not a real pentest.');
  lines.push('═══════════════════════════════════════════════════');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vulnguard-report-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}
