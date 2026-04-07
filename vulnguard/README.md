# 🛡️ VulnGuard — Website Vulnerability Scanner (Prototype)

A full-stack web application that simulates vulnerability scanning for any website URL.
**This is a safe prototype — no real hacking or illegal scanning is performed.**

---

## 📁 Project Structure

```
vulnguard/
├── backend/
│   ├── server.js       # Express API server (POST /scan, GET /history)
│   └── scanner.js      # All scan logic (HTTPS, passwords, ports)
├── frontend/
│   ├── index.html      # Single-page application markup
│   ├── styles.css      # Full styling with dark theme + animations
│   └── app.js          # Frontend logic: scan, display, history, report
├── node_modules/       # Dependencies (express, cors)
├── package.json        # Project metadata & scripts
└── README.md           # This file
```

---

## 🚀 How to Run

### Prerequisites
- **Node.js** v14 or higher — https://nodejs.org

### Steps

```bash
# 1. Navigate to the project folder
cd vulnguard

# 2. Install dependencies (if node_modules is missing)
npm install

# 3. Start the server
npm start
```

Then open your browser at: **http://localhost:3000**

---

## 🔍 Features

### Security Checks
| Check | Points | Description |
|-------|--------|-------------|
| HTTPS Encryption | 30 pts | Verifies the URL uses `https://` |
| Password Strength | 30 pts | Simulates brute-force with common passwords |
| Open Port Scan | 40 pts | Shows port status (80, 443, 21, 22, 3306, 8080) |

### Risk Levels
| Score | Level | Color |
|-------|-------|-------|
| 80–100 | 🟢 Low Risk | Green |
| 50–79 | 🟡 Medium Risk | Yellow |
| Below 50 | 🔴 High Risk | Red |

### Extra Features
- 📊 **Animated security score** ring chart
- 📜 **Scan history** — last 50 scans stored in memory
- 📥 **Download Report** — generates a `.txt` vulnerability report
- ⚡ **Loading animation** with step-by-step progress bar
- 🔁 **Rescan** — click any history item to re-run its scan
- 📱 **Responsive** — works on mobile, tablet, and desktop

---

## 🔌 API Endpoints

### `POST /scan`
Scan a URL for vulnerabilities.

**Request:**
```json
{ "url": "https://example.com" }
```

**Response:**
```json
{
  "url": "https://example.com",
  "scanDate": "2024-01-01T00:00:00.000Z",
  "score": 70,
  "risk": "Medium",
  "riskColor": "#f59e0b",
  "issues": [
    {
      "id": "risky-port-21",
      "title": "Risky Port Open: 21 (FTP)",
      "description": "Port 21 (FTP) is open and may be exploitable.",
      "severity": "medium",
      "recommendation": "Close port 21 or restrict access with firewall rules."
    }
  ],
  "details": {
    "https": { "secure": true, "score": 30, ... },
    "passwords": { "vulnerable": false, "score": 30, ... },
    "ports": { "score": 10, "ports": [...], ... }
  }
}
```

### `GET /history`
Returns the last 50 scan results (summary only).

### `POST /history/clear`
Clears all stored scan history.

---

## ⚠️ Disclaimer

This tool is a **prototype for educational purposes only**.
- All vulnerability checks are **simulated** — no real network requests are made to the target URL
- Password brute-force is **deterministic based on URL hash** — not a real attack
- Port scan results are **predefined** — no actual port probing occurs
- Do **not** use this to perform unauthorized security testing on real systems
