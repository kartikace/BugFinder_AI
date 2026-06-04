// ===== BUGTRACE SCRIPT v2.0 =====
// AI-Powered Bug Detection with Code + URL Scanning
// NOTE: Replace with your actual NVIDIA API key from https://build.nvidia.com

const NVIDIA_API_KEY = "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"; // 🔑 Paste your key here

// ===== SAMPLE CODES =====
const samples = {
  sql: `// SQL Injection Vulnerability
function loginUser(username, password) {
  const query = "SELECT * FROM users WHERE user='" + username + "' AND pass='" + password + "'";
  db.execute(query);
  // Attacker can type: admin' OR '1'='1
}`,

  xss: `// XSS (Cross-Site Scripting) Bug
function displayComment(userInput) {
  document.getElementById("output").innerHTML = userInput;
  // Attacker can inject: <script>document.cookie</script>
}`,

  null: `// Null Pointer / Undefined Error
function getUserName(user) {
  return user.profile.name.toUpperCase();
  // Crashes if user, user.profile, or user.profile.name is null/undefined
}

const result = getUserName(null);`,

  memory: `// Memory Leak in JavaScript
function startTimer() {
  const element = document.getElementById("box");
  setInterval(function() {
    element.style.opacity = Math.random();
    // Interval never cleared — memory leaks over time
  }, 100);
}

startTimer();
startTimer(); // Called multiple times = multiple leaks`,

  auth: `// Authentication Bypass Vulnerability
function checkAdmin(req) {
  // Insecure: relies on client-side header
  if (req.headers['x-is-admin'] === 'true') {
    return grantAdminAccess();
  }
  // Attacker can set this header manually via curl/Postman
}

function resetPassword(userId, newPassword) {
  // No verification of old password or token
  db.query("UPDATE users SET password='" + newPassword + "' WHERE id=" + userId);
}`,

  path: `// Path Traversal Vulnerability
const fs = require('fs');
const path = require('path');

function getFile(req, res) {
  const filename = req.query.file;
  // No sanitization! Attacker can use ../../etc/passwd
  const data = fs.readFileSync('/uploads/' + filename);
  res.send(data);
}

// Also: Command Injection
function ping(host) {
  const exec = require('child_process').exec;
  exec('ping -c 4 ' + host); // host could be: "google.com; rm -rf /"
}`
};

// ===== INITIALIZATION =====
document.addEventListener("DOMContentLoaded", function () {
  // Setup mode toggle on scanner page
  setupModeToggle();

  // Load results if on results page
  if (document.getElementById("resultsList")) {
    loadResults();
    loadHistory();
  }

  // Check URL params for mode
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "url") {
    switchMode("url");
  }
});

// ===== MODE TOGGLE =====
function setupModeToggle() {
  const modeToggle = document.getElementById("modeToggle");
  if (!modeToggle) return;

  const buttons = modeToggle.querySelectorAll(".mode-btn");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      switchMode(mode);
    });
  });
}

function switchMode(mode) {
  const codeScannerBox = document.getElementById("codeScannerBox");
  const urlScannerBox = document.getElementById("urlScannerBox");
  const samplesSection = document.getElementById("samplesSection");
  const modeCodeBtn = document.getElementById("modeCodeBtn");
  const modeUrlBtn = document.getElementById("modeUrlBtn");

  if (!codeScannerBox || !urlScannerBox) return;

  if (mode === "url") {
    codeScannerBox.classList.add("hidden");
    urlScannerBox.classList.remove("hidden");
    if (samplesSection) samplesSection.classList.add("hidden");
    modeCodeBtn?.classList.remove("active");
    modeUrlBtn?.classList.add("active");
  } else {
    codeScannerBox.classList.remove("hidden");
    urlScannerBox.classList.add("hidden");
    if (samplesSection) samplesSection.classList.remove("hidden");
    modeCodeBtn?.classList.add("active");
    modeUrlBtn?.classList.remove("active");
  }
}

// ===== LOAD SAMPLE =====
function loadSample(type) {
  const input = document.getElementById("codeInput");
  if (input && samples[type]) {
    input.value = samples[type];
    input.focus();
    // Visual feedback
    input.style.borderColor = "var(--cyan)";
    setTimeout(() => input.style.borderColor = "", 1000);
  }
}

// ===== CLEAR CODE =====
function clearCode() {
  const input = document.getElementById("codeInput");
  if (input) {
    input.value = "";
    input.focus();
  }
}

// ===== SHOW/HIDE LOADING =====
function showLoading(message) {
  const scanBtn = document.getElementById("scanBtn");
  const urlScanBtn = document.getElementById("urlScanBtn");
  const loading = document.getElementById("loading");
  const loadingText = document.getElementById("loadingText");

  if (scanBtn) scanBtn.style.display = "none";
  if (urlScanBtn) urlScanBtn.style.display = "none";
  if (loading) loading.classList.remove("hidden");
  if (loadingText) loadingText.textContent = message || "Analyzing with AI...";

  // Animate loading bar
  const fill = document.getElementById("loadingBarFill");
  if (fill) {
    fill.style.width = "0%";
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 90) progress = 90;
      fill.style.width = progress + "%";
      if (progress >= 90) clearInterval(interval);
    }, 500);
    fill.dataset.interval = interval;
  }
}

function hideLoading() {
  const scanBtn = document.getElementById("scanBtn");
  const urlScanBtn = document.getElementById("urlScanBtn");
  const loading = document.getElementById("loading");

  if (scanBtn) scanBtn.style.display = "flex";
  if (urlScanBtn) urlScanBtn.style.display = "flex";
  if (loading) loading.classList.add("hidden");

  const fill = document.getElementById("loadingBarFill");
  if (fill && fill.dataset.interval) {
    clearInterval(parseInt(fill.dataset.interval));
    fill.style.width = "100%";
  }
}

// ===== SCAN CODE =====
async function scanCode() {
  const code = document.getElementById("codeInput")?.value?.trim();
  const language = document.getElementById("language")?.value || "auto";

  if (!code) {
    showToast("Please paste some code first!", "warning");
    return;
  }

  if (code.length < 10) {
    showToast("Code is too short. Paste at least a few lines.", "warning");
    return;
  }

  showLoading("Analyzing your code with AI...");
  const startTime = Date.now();

  try {
    const bugs = await analyzeWithAI(code, language, "code");
    const scanTime = ((Date.now() - startTime) / 1000).toFixed(1) + "s";

    const scan = {
      id: Date.now(),
      type: "code",
      code: code.substring(0, 200) + (code.length > 200 ? "..." : ""),
      language,
      bugs,
      time: scanTime,
      date: new Date().toLocaleString(),
      bugCount: bugs.length
    };

    saveAndRedirect(scan);

  } catch (err) {
    hideLoading();
    showToast("Error: " + err.message, "error");
  }
}

// ===== SCAN URL =====
async function scanURL() {
  let url = document.getElementById("urlInput")?.value?.trim();

  if (!url) {
    showToast("Please enter a URL first!", "warning");
    return;
  }

  // Auto-add https:// if missing
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
    document.getElementById("urlInput").value = url;
  }

  // Validate URL
  try {
    new URL(url);
  } catch {
    showToast("Invalid URL format. Please enter a valid URL.", "error");
    return;
  }

  const scanHTML = document.getElementById("scanHTML")?.checked;
  const scanJS = document.getElementById("scanJS")?.checked;
  const scanHeaders = document.getElementById("scanHeaders")?.checked;

  showLoading("Fetching and analyzing URL...");
  const startTime = Date.now();

  try {
    // Fetch the URL content through a CORS proxy
    const loadingText = document.getElementById("loadingText");

    if (loadingText) loadingText.textContent = "Fetching page source...";
    const pageSource = await fetchURLContent(url);

    if (loadingText) loadingText.textContent = "AI is analyzing the source code...";
    const bugs = await analyzeURLWithAI(url, pageSource, { scanHTML, scanJS, scanHeaders });
    const scanTime = ((Date.now() - startTime) / 1000).toFixed(1) + "s";

    const scan = {
      id: Date.now(),
      type: "url",
      url: url,
      code: "URL Scan: " + url,
      language: "html",
      bugs,
      time: scanTime,
      date: new Date().toLocaleString(),
      bugCount: bugs.length
    };

    saveAndRedirect(scan);

  } catch (err) {
    hideLoading();
    showToast("Error scanning URL: " + err.message, "error");
  }
}

// ===== FETCH URL CONTENT =====
async function fetchURLContent(url) {
  // Try multiple CORS proxies as fallbacks
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
  ];

  let lastError;
  for (const proxyUrl of proxies) {
    try {
      const resp = await fetch(proxyUrl, {
        signal: AbortSignal.timeout(15000)
      });
      if (resp.ok) {
        const text = await resp.text();
        if (text && text.length > 50) {
          return text.substring(0, 15000); // Limit to 15K chars for AI
        }
      }
    } catch (e) {
      lastError = e;
    }
  }

  throw new Error("Could not fetch URL content. The site may block external access. Try pasting the source code directly instead.");
}

// ===== AI ANALYSIS - CODE =====
async function analyzeWithAI(code, language, type) {
  if (!NVIDIA_API_KEY || NVIDIA_API_KEY.includes("YOUR_")) {
    throw new Error("NVIDIA_API_KEY is not defined. Set your API key in script.js");
  }

  const prompt = `You are a senior security researcher and code auditor. Analyze the following ${language !== "auto" ? language : ""} code for bugs, vulnerabilities, and issues.

For EACH bug found, respond with a JSON array of objects. Each object must have:
- "severity": "critical", "warning", or "info"
- "title": short title of the bug (max 60 chars)
- "description": detailed explanation of the vulnerability and how it can be exploited
- "fix": specific code fix or recommendation
- "line": approximate line number if possible, or null
- "category": bug category like "Security", "Logic Error", "Performance", "Best Practice"

Be thorough. Check for: SQL injection, XSS, CSRF, path traversal, command injection, null pointer errors, memory leaks, race conditions, insecure auth, hardcoded secrets, buffer overflows, improper error handling, insecure deserialization, etc.

If no bugs found, return an empty array: []

IMPORTANT: Return ONLY the JSON array, no markdown formatting, no backticks, no explanation outside the JSON.

Code to analyze:
\`\`\`
${code}
\`\`\``;

  return await callNvidiaAPI(prompt);
}

// ===== AI ANALYSIS - URL =====
async function analyzeURLWithAI(url, sourceCode, options) {
  if (!NVIDIA_API_KEY || NVIDIA_API_KEY.includes("YOUR_")) {
    throw new Error("NVIDIA_API_KEY is not defined. Set your API key in script.js");
  }

  let scanFocus = [];
  if (options.scanHTML) scanFocus.push("HTML structure, forms, inputs, iframes, insecure links");
  if (options.scanJS) scanFocus.push("JavaScript code, inline scripts, event handlers, external script sources");
  if (options.scanHeaders) scanFocus.push("Security headers hints (CSP, X-Frame-Options visible in meta tags), mixed content, HTTP vs HTTPS");

  const prompt = `You are a senior web security auditor. Analyze the following website source code from URL: ${url}

Focus areas: ${scanFocus.join("; ")}

For EACH issue found, respond with a JSON array of objects. Each object must have:
- "severity": "critical", "warning", or "info"
- "title": short title of the issue (max 60 chars)
- "description": detailed explanation of the vulnerability and potential impact
- "fix": specific recommendation to fix the issue
- "line": null
- "category": category like "Security", "XSS", "Mixed Content", "Privacy", "SEO", "Performance", "Accessibility"

Check for: XSS vulnerabilities, insecure forms (HTTP action URLs), mixed content, missing security meta tags, exposed sensitive info, inline scripts without nonce, clickjacking risks, open redirects, exposed API keys, insecure external resources, missing CSRF tokens, DOM-based XSS, eval() usage, document.write(), innerHTML with user data, etc.

IMPORTANT: Return ONLY the JSON array, no markdown formatting, no backticks, no explanation outside the JSON.

Website source code (truncated):
\`\`\`
${sourceCode}
\`\`\``;

  return await callNvidiaAPI(prompt);
}

// ===== NVIDIA API CALL =====
async function callNvidiaAPI(prompt) {
  const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${NVIDIA_API_KEY}`
    },
    body: JSON.stringify({
      model: "meta/llama-3.1-405b-instruct",
      messages: [
        {
          role: "system",
          content: "You are a code security analyzer. You ONLY output valid JSON arrays. No markdown, no backticks, no explanatory text. Just the JSON array."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.2,
      max_tokens: 4096
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 401) {
      throw new Error("Invalid API key. Please check your NVIDIA API key.");
    } else if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please wait a moment and try again.");
    }
    throw new Error(`API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  let content = data.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("Empty response from AI. Please try again.");
  }

  // Clean up response — remove markdown code fences if present
  content = content.replace(/```json\n?/gi, "").replace(/```\n?/g, "").trim();

  // Try to extract JSON array from response
  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (jsonMatch) {
    content = jsonMatch[0];
  }

  try {
    const bugs = JSON.parse(content);
    if (!Array.isArray(bugs)) {
      return [];
    }
    // Validate and clean each bug
    return bugs.map(bug => ({
      severity: ["critical", "warning", "info"].includes(bug.severity) ? bug.severity : "info",
      title: String(bug.title || "Unknown Issue").substring(0, 100),
      description: String(bug.description || "No description provided."),
      fix: String(bug.fix || "No fix suggestion available."),
      line: bug.line || null,
      category: String(bug.category || "General")
    }));
  } catch (e) {
    console.error("Failed to parse AI response:", content);
    // If AI returned plain text, wrap it as a single info bug
    return [{
      severity: "info",
      title: "AI Analysis Result",
      description: content.substring(0, 500),
      fix: "Review the analysis above and apply relevant fixes.",
      line: null,
      category: "General"
    }];
  }
}

// ===== SAVE AND REDIRECT =====
function saveAndRedirect(scan) {
  const history = JSON.parse(localStorage.getItem("bugtraceHistory") || "[]");
  history.unshift(scan);
  history.splice(20); // Keep last 20
  localStorage.setItem("bugtraceHistory", JSON.stringify(history));
  localStorage.setItem("bugtraceLatest", JSON.stringify(scan));
  window.location.href = "results.html";
}

// ===== LOAD RESULTS =====
function loadResults() {
  const scan = JSON.parse(localStorage.getItem("bugtraceLatest"));
  if (!scan) return;

  const noResults = document.getElementById("noResults");
  const resultsList = document.getElementById("resultsList");
  const summaryGrid = document.getElementById("summaryGrid");
  const scanInfoBar = document.getElementById("scanInfoBar");

  if (noResults) noResults.style.display = "none";
  if (summaryGrid) summaryGrid.style.display = "grid";
  if (scanInfoBar) scanInfoBar.style.display = "flex";

  // Scan info
  const scanType = document.getElementById("scanType");
  const scanLang = document.getElementById("scanLang");
  const scanDate = document.getElementById("scanDate");
  if (scanType) scanType.textContent = scan.type === "url" ? "URL Scan" : "Code Scan";
  if (scanLang) scanLang.textContent = scan.type === "url" ? scan.url : (scan.language || "Auto");
  if (scanDate) scanDate.textContent = scan.date;

  const bugs = scan.bugs || [];

  // Count severities
  const critical = bugs.filter(b => b.severity === "critical").length;
  const warning = bugs.filter(b => b.severity === "warning").length;
  const info = bugs.filter(b => b.severity === "info").length;

  const criticalCount = document.getElementById("criticalCount");
  const warningCount = document.getElementById("warningCount");
  const infoCount = document.getElementById("infoCount");
  const scanTime = document.getElementById("scanTime");

  if (criticalCount) criticalCount.textContent = critical;
  if (warningCount) warningCount.textContent = warning;
  if (infoCount) infoCount.textContent = info;
  if (scanTime) scanTime.textContent = scan.time;

  // Render bugs
  if (!resultsList) return;

  if (bugs.length === 0) {
    resultsList.innerHTML = `
      <div class="clean-result">
        <div class="clean-icon">✅</div>
        <h3>No bugs found!</h3>
        <p>Your code looks clean. Keep up the great work!</p>
        <a href="scanner.html" class="btn-primary">Scan Again →</a>
      </div>`;
    return;
  }

  resultsList.innerHTML = bugs.map((bug, i) => `
    <div class="bug-card ${bug.severity}" style="animation-delay: ${i * 0.1}s">
      <div class="bug-top">
        <span class="bug-severity severity-${bug.severity}">${bug.severity.toUpperCase()}</span>
        <span class="bug-category">${escapeHtml(bug.category || '')}</span>
        <span class="bug-title">${escapeHtml(bug.title)}</span>
        ${bug.line ? `<span class="bug-line">Line ${bug.line}</span>` : ''}
      </div>
      <div class="bug-desc">${escapeHtml(bug.description)}</div>
      <div class="bug-fix">
        <div class="bug-fix-title">💡 FIX SUGGESTION</div>
        <p>${escapeHtml(bug.fix)}</p>
      </div>
    </div>
  `).join("");
}

// ===== LOAD HISTORY =====
function loadHistory() {
  const history = JSON.parse(localStorage.getItem("bugtraceHistory") || "[]");
  const historyTable = document.getElementById("historyTable");
  const noHistory = document.getElementById("noHistory");
  if (!historyTable) return;

  if (history.length === 0) {
    if (noHistory) noHistory.style.display = "block";
    return;
  }

  if (noHistory) noHistory.style.display = "none";

  historyTable.innerHTML = history.map((scan, i) => `
    <div class="history-row" onclick="loadHistoryScan(${i})">
      <div class="h-code">${scan.type === "url" ? "🌐 " + escapeHtml(scan.url || scan.code) : "💻 " + escapeHtml(scan.code?.substring(0, 50) || "")}</div>
      <div class="h-lang">${escapeHtml(scan.type === "url" ? "URL" : (scan.language || "auto"))}</div>
      <div class="h-bugs" style="color:${scan.bugCount > 0 ? 'var(--red)' : 'var(--green)'}">${scan.bugCount || 0} bugs</div>
      <div class="h-time">${scan.time || "-"}</div>
    </div>
  `).join("");
}

function loadHistoryScan(index) {
  const history = JSON.parse(localStorage.getItem("bugtraceHistory") || "[]");
  if (history[index]) {
    localStorage.setItem("bugtraceLatest", JSON.stringify(history[index]));
    loadResults();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

// ===== EXPORT RESULTS =====
function exportResults() {
  const scan = JSON.parse(localStorage.getItem("bugtraceLatest"));
  if (!scan || !scan.bugs) {
    showToast("No results to export.", "warning");
    return;
  }

  let text = `BugTrace Scan Report\n`;
  text += `=====================\n`;
  text += `Date: ${scan.date}\n`;
  text += `Type: ${scan.type === "url" ? "URL Scan" : "Code Scan"}\n`;
  text += `${scan.type === "url" ? "URL: " + scan.url : "Language: " + scan.language}\n`;
  text += `Scan Time: ${scan.time}\n`;
  text += `Total Bugs: ${scan.bugs.length}\n\n`;

  scan.bugs.forEach((bug, i) => {
    text += `--- Bug #${i + 1} ---\n`;
    text += `Severity: ${bug.severity.toUpperCase()}\n`;
    text += `Category: ${bug.category}\n`;
    text += `Title: ${bug.title}\n`;
    text += `Description: ${bug.description}\n`;
    text += `Fix: ${bug.fix}\n\n`;
  });

  const blob = new Blob([text], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bugtrace-report-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);

  showToast("Report exported!", "success");
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = "info") {
  // Remove existing toast
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span> ${escapeHtml(message)}`;

  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ===== ESCAPE HTML =====
function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
