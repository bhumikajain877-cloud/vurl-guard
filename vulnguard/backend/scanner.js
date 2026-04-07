/**
 * Scanner Module
 * 
 * Contains all the simulated vulnerability check logic.
 * IMPORTANT: This is a prototype — no real penetration testing is performed.
 */

// ─── Common weak passwords used in the brute-force simulation ─────────────────
const COMMON_PASSWORDS = ['admin123', '123456', 'password', 'qwerty', 'letmein', '12345678'];

// ─── Predefined port configurations ──────────────────────────────────────────
const PORT_CONFIG = [
  { port: 80,  service: 'HTTP',  status: 'open', risky: false },
  { port: 443, service: 'HTTPS', status: 'open', risky: false },
  { port: 21,  service: 'FTP',   status: 'open', risky: true  },
  { port: 22,  service: 'SSH',   status: 'open', risky: true  },
  { port: 3306, service: 'MySQL', status: 'closed', risky: true },
  { port: 8080, service: 'HTTP-Alt', status: 'closed', risky: false },
];

/**
 * Check A: HTTPS verification
 * Awards 30 points if the URL uses HTTPS.
 */
function checkHttps(url) {
  const isSecure = url.toLowerCase().startsWith('https');
  return {
    name: 'HTTPS Check',
    secure: isSecure,
    score: isSecure ? 30 : 0,
    message: isSecure
      ? 'Connection is encrypted with HTTPS.'
      : 'Site does not use HTTPS — data is transmitted in plain text.',
    severity: isSecure ? 'low' : 'high',
  };
}

/**
 * Check B: Weak Password Simulation
 * Simulates brute-force login attempts with common passwords.
 * Awards 30 points if no weak passwords are "found".
 * 
 * The simulation randomly determines vulnerability to keep results varied.
 */
function checkPasswords(url) {
  // Deterministic randomness based on URL hash so same URL gives consistent results
  const hash = [...url].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const isVulnerable = hash % 3 !== 0; // ~66% chance of being vulnerable

  const testedPasswords = COMMON_PASSWORDS.map((pwd) => ({
    password: pwd,
    result: isVulnerable && (pwd === 'admin123' || pwd === 'password')
      ? 'success'
      : 'failed',
  }));

  const cracked = testedPasswords.filter((t) => t.result === 'success');

  return {
    name: 'Weak Password Simulation',
    vulnerable: cracked.length > 0,
    score: cracked.length > 0 ? 0 : 30,
    testedPasswords,
    crackedCount: cracked.length,
    message: cracked.length > 0
      ? `${cracked.length} common password(s) were accepted — authentication is weak.`
      : 'No common passwords were accepted — authentication appears strong.',
    severity: cracked.length > 0 ? 'high' : 'low',
  };
}

/**
 * Check C: Open Port Simulation
 * Shows predefined ports and flags risky open ones.
 * Awards up to 40 points based on port safety.
 */
function checkPorts(url) {
  // Simulate some randomness: for some URLs, risky ports are closed
  const hash = [...url].reduce((acc, c) => acc + c.charCodeAt(0), 0);

  const ports = PORT_CONFIG.map((p) => {
    // Randomize risky port status based on URL
    if (p.risky) {
      const isOpen = (hash + p.port) % 4 !== 0;
      return { ...p, status: isOpen ? 'open' : 'closed' };
    }
    return { ...p };
  });

  const riskyOpen = ports.filter((p) => p.risky && p.status === 'open');
  const totalRisky = ports.filter((p) => p.risky).length;

  // Score: start at 40, subtract points for each risky open port
  const deduction = riskyOpen.length * (40 / totalRisky);
  const score = Math.max(0, Math.round(40 - deduction));

  return {
    name: 'Open Port Scan',
    ports,
    riskyOpenCount: riskyOpen.length,
    score,
    message: riskyOpen.length > 0
      ? `${riskyOpen.length} risky port(s) detected open — potential attack surface.`
      : 'No risky ports are open — attack surface is minimal.',
    severity: riskyOpen.length > 2 ? 'high' : riskyOpen.length > 0 ? 'medium' : 'low',
  };
}

/**
 * Determine overall risk level based on total score.
 */
function getRiskLevel(score) {
  if (score >= 80) return { level: 'Low', color: '#22c55e' };
  if (score >= 50) return { level: 'Medium', color: '#f59e0b' };
  return { level: 'High', color: '#ef4444' };
}

/**
 * Main scan function — orchestrates all checks and returns the final report.
 */
function scanUrl(url) {
  // Normalize URL: add protocol if missing
  let normalizedUrl = url;
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = 'http://' + normalizedUrl;
  }

  // Run all checks
  const httpsResult = checkHttps(normalizedUrl);
  const passwordResult = checkPasswords(normalizedUrl);
  const portResult = checkPorts(normalizedUrl);

  // Calculate total score (out of 100)
  const score = httpsResult.score + passwordResult.score + portResult.score;
  const risk = getRiskLevel(score);

  // Collect all issues (vulnerabilities found)
  const issues = [];

  if (!httpsResult.secure) {
    issues.push({
      id: 'https-missing',
      title: 'Missing HTTPS Encryption',
      description: httpsResult.message,
      severity: httpsResult.severity,
      recommendation: 'Install an SSL/TLS certificate and redirect all HTTP traffic to HTTPS.',
    });
  }

  if (passwordResult.vulnerable) {
    issues.push({
      id: 'weak-passwords',
      title: 'Weak Password Detected',
      description: passwordResult.message,
      severity: passwordResult.severity,
      recommendation: 'Enforce strong password policies and implement account lockout mechanisms.',
    });
  }

  const riskyPorts = portResult.ports.filter((p) => p.risky && p.status === 'open');
  riskyPorts.forEach((p) => {
    issues.push({
      id: `risky-port-${p.port}`,
      title: `Risky Port Open: ${p.port} (${p.service})`,
      description: `Port ${p.port} (${p.service}) is open and may be exploitable.`,
      severity: 'medium',
      recommendation: `Close port ${p.port} or restrict access with firewall rules.`,
    });
  });

  return {
    url: normalizedUrl,
    scanDate: new Date().toISOString(),
    score,
    risk: risk.level,
    riskColor: risk.color,
    issues,
    details: {
      https: httpsResult,
      passwords: passwordResult,
      ports: portResult,
    },
  };
}

module.exports = { scanUrl };
