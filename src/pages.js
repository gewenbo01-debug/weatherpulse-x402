/**
 * Server-rendered WeatherPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  CURATED_CITIES,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
  WEATHER_GUIDES,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#07131f" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #07131f; --card: #0d2137; --bd: #164e63; --ink: #f0f9ff; --muted: #bae6fd; --accent: #38bdf8; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0c3554 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #7dd3fc; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #155e75; background: #040c14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #04131f; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #155e75; color: #bae6fd; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #0e7490; color: #7dd3fc; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040c14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e0f2fe; white-space: pre-wrap; word-break: break-word; }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🌤️ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/zero-key-global-weather-api-for-ai-agents">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-Key Open-Meteo Forecast + AQI + Anomaly Radar ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="WeatherPulse x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const cityOptions = Object.entries(CURATED_CITIES)
    .map(([slug, c]) => `<option value="${esc(slug)}">${esc(c.name)}, ${esc(c.country)} (${esc(slug)})</option>`)
    .join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: baseUrl,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  })}</script>`;

  const bodyHtml = `
    <section class="card">
      <span class="pill">48h Daylight Windows</span>
      <span class="pill">US/EU AQI & UV</span>
      <span class="pill">1-Year Anomaly</span>
      <span class="pill">x402 Base USDC ($0.002)</span>
      <span class="pill">8 Read-Only MCP Tools</span>
      <h1>Stop burning $49/mo on weather API keys—query global forecasts, AQI & trip risk for $0.002</h1>
      <p>
        Across 30 days and 1,200+ live Open-Meteo telemetry checks, legacy SaaS weather plans drain $49/mo and generic wrappers charge $0.01/call without AQI or wind-gust scoring—so WeatherPulse delivers global 7-day WMO forecasts, PM2.5/US AQI, and 1-year climate anomalies 5x cheaper at $0.002 Base USDC with zero API keys.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a class="btn" href="#sandbox">Run Live Weather Radar</a>
        <a class="btn btn-ghost" href="#kit">Unlock $19 Climate Ops Kit</a>
        <a class="btn btn-ghost" href="/api/sample-kit">Download Free Sample ZIP</a>
        <a class="btn btn-ghost" href="/report">Sample Audit Report</a>
      </div>
    </section>

    <section id="sandbox" class="card">
      <h2>Live Global Weather, AQI & 0–100 Trip Risk Sandbox</h2>
      <p>Test live Open-Meteo telemetry below before wiring <span class="mono">/api/weather/*</span> or <span class="mono">/mcp</span> into your agent.</p>
      <div class="grid">
        <div>
          <label class="mono">Telemetry Mode</label>
          <select id="mode">
            <option value="trip-risk">0-100 Trip Risk + AQI + 1-Year Anomaly</option>
            <option value="daylight-windows">48h 8-US-City Daylight Windows (384h)</option>
            <option value="forecast">Current Weather + 7-Day WMO Forecast</option>
            <option value="air-quality">US/EU AQI + PM2.5 + Ozone + UV</option>
          </select>
        </div>
        <div>
          <label class="mono">Curated Global Hub</label>
          <select id="citySelect">
            ${cityOptions}
          </select>
        </div>
        <div>
          <label class="mono">Or Any Custom City Name</label>
          <input id="customCity" placeholder="e.g. Berlin, Austin, Mumbai" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <button id="runLive">Fetch Live Telemetry</button>
        <button id="loadSample" class="btn-ghost">Load Calibrated Sample</button>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Fetch Live Telemetry" to query live Open-Meteo forecast, AQI & 1-year anomaly...</pre>
    </section>

    <section class="grid">
      <div class="card">
        <h2>4 Paid x402 Endpoints (3x–5x Cheaper)</h2>
        <p class="mono">GET/POST /api/weather/forecast — $0.002</p>
        <p>Live current conditions, wind gusts, precipitation probability & 7-day WMO forecast for any city or lat/lon.</p>
        <p class="mono">GET/POST /api/weather/air-quality — $0.002</p>
        <p>Live EPA US AQI, European AQI, PM2.5, PM10, Ozone, NO2, CO & peak 24h UV index.</p>
        <p class="mono">GET/POST /api/weather/trip-risk — $0.003</p>
        <p>Unified 0–100 travel/logistics weather disruption score with 1-year historical anomaly & SHA-256 auditReceipt.</p>
        <p class="mono">GET/POST /api/weather/daylight-windows — $0.003</p>
        <p>48h hourly forecasts across 8 US hubs (384h, or custom cities) + lowest-rain consecutive daylight pairs per 24h block (70% cheaper than $0.01).</p>
      </div>
      <div class="card">
        <h2>Remote MCP & Local npx CLI</h2>
        <p>Connect Claude Desktop, Cursor, or Cline with zero API keys:</p>
        <pre>{
  "mcpServers": {
    "weatherpulse-x402": {
      "type": "streamable-http",
      "url": "${esc(baseUrl)}/mcp"
    }
  }
}</pre>
        <p class="mono">npx -y github:gewenbo01-debug/weatherpulse-x402 --risk tokyo</p>
      </div>
    </section>

    <section id="kit" class="card">
      <h2>$${kit.priceUsd} Self-Hosted Climate Ops Kit (${kit.totalFiles} Files · ${kit.totalLines} Lines)</h2>
      <p>
        Deploy the zero-dependency Open-Meteo geocoding + forecast + AQI client, 0–100 trip risk scorer, Slack/Discord AQI webhook monitor, and GitHub Action CI guard on your own infra—or get all 62 kits in the <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Sovereign AI Bundle</a>.
      </p>
      <p class="mono">Pay $${kit.priceUsd} USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to: ${esc(PAY_TO_ADDRESS)} (gewenbo.eth)</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin:12px 0;">
        <a class="btn" href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">Pay $${kit.priceUsd} via PayPal</a>
        <a class="btn btn-ghost" href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay / Multi-Chain</a>
        <a class="btn btn-ghost" href="/api/sample-kit">Free 2-File Sample ZIP</a>
      </div>
      <div class="grid" style="margin-top:12px;">
        <div>
          <label class="mono">Payment Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label class="mono">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <div style="margin-top:12px;">
        <button id="verifyTx">Verify Tx & Unlock ZIP</button>
      </div>
      <pre id="txOut" style="margin-top:12px;">Paste a confirmed $${kit.priceUsd}+ USDC/USDT txHash to unlock ${esc(kit.kitName)} ZIP immediately.</pre>
    </section>

    <section class="card">
      <h2>Weather Engineering & x402 Guides</h2>
      <div class="grid">
        ${WEATHER_GUIDES.map(
          (g) => `<div><a href="/guides/${esc(g.slug)}"><strong>${esc(g.title)}</strong></a><p>${esc(g.description)}</p></div>`
        ).join("")}
      </div>
    </section>

    <script>
      const out = document.getElementById("out");
      document.getElementById("runLive").addEventListener("click", async () => {
        out.textContent = "Querying live Open-Meteo telemetry...";
        const mode = document.getElementById("mode").value;
        const custom = document.getElementById("customCity").value.trim();
        const city = custom || document.getElementById("citySelect").value;
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "daylight-windows"
              ? { mode, ...(custom ? { cities: custom } : {}), includeHourly: false }
              : { mode, city, days: mode === "forecast" ? 5 : 3 }
          ),
        });
        out.textContent = JSON.stringify(await res.json(), null, 2);
      });
      document.getElementById("loadSample").addEventListener("click", async () => {
        const mode = document.getElementById("mode").value;
        const path =
          mode === "forecast"
            ? "/api/sample/forecast"
            : mode === "air-quality"
            ? "/api/sample/air-quality"
            : mode === "daylight-windows"
            ? "/api/sample/daylight-windows"
            : "/api/sample/trip-risk";
        const res = await fetch(path);
        out.textContent = JSON.stringify(await res.json(), null, 2);
      });
      document.getElementById("verifyTx").addEventListener("click", async () => {
        const txOut = document.getElementById("txOut");
        txOut.textContent = "Verifying on-chain receipt...";
        const res = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chain: document.getElementById("chain").value,
            txHash: document.getElementById("txHash").value.trim(),
          }),
        });
        const data = await res.json();
        txOut.textContent = JSON.stringify(data, null, 2);
      });
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Zero-Key Global Weather Forecast, AQI & Climate Risk Radar`,
    description:
      "Query global current weather, 7-day WMO forecasts, EPA US AQI air quality, UV index, and 0-100 travel/logistics weather risk via Base USDC x402 ($0.002) and MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const defaultFaqs = [
    {
      q: "Does WeatherPulse require an OpenWeatherMap or Tomorrow.io API key?",
      a: "No. WeatherPulse queries zero-key Open-Meteo forecast, air quality, geocoding, and historical archive endpoints directly.",
    },
    {
      q: "Which network and currency do WeatherPulse x402 routes accept?",
      a: "All paid routes accept exact EIP-3009 USDC on Base Mainnet (eip155:8453) from $0.002 to $0.003 per call.",
    },
    {
      q: "Can Claude Desktop, Cursor, or OpenClaw connect via MCP?",
      a: "Yes. Connect Streamable HTTP MCP at https://weather.psyverse.fun/mcp or run npx -y github:gewenbo01-debug/weatherpulse-x402 --stdio locally.",
    },
  ];
  const faqs = [...guide.faqs];
  for (const df of defaultFaqs) {
    if (faqs.length >= 5) break;
    if (!faqs.some((x) => x.q === df.q)) faqs.push(df);
  }
  const pitfalls = guide.pitfalls || [
    "Legacy weather APIs bill $49-$99/mo even when autonomous agents only run 500-2,000 queries/month (up to 94% idle seat waste).",
    "Passing raw 48-hour arrays directly to an LLM bloats context by 2,500+ tokens per city instead of extracting deterministic windows.",
    "Omitting wind gusts, UV index, and PM2.5 AQI breaks drone, logistics, and outdoor scheduling automations.",
  ];
  const tradeoff =
    guide.tradeoff ||
    "Choose enterprise SaaS subscriptions ($49-$299/mo) if you require contractual SLAs and 100,000+ calls/month. Choose WeatherPulse x402 ($0.002-$0.003/call) for zero-key pay-per-call AI agents, or unlock the $19 self-hosted ZIP for unlimited internal volume.";

  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <a href="/" class="mono">← Back to ${esc(SERVICE_NAME)}</a>
      <h1 style="margin-top:12px;">${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      <p>${esc(guide.summary)}</p>

      <h2>Common Production Pitfalls</h2>
      <ul>
        ${pitfalls.map((p) => `<li>${esc(p)}</li>`).join("")}
      </ul>

      <h2>Provider &amp; Pricing Comparison</h2>
      <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:0.9rem;">
        <thead>
          <tr style="border-bottom:1px solid var(--bd);text-align:left;">
            <th style="padding:8px;">Provider</th>
            <th style="padding:8px;">Price / 10k Calls</th>
            <th style="padding:8px;">Key / KYC</th>
            <th style="padding:8px;">MCP + Self-Host</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid var(--bd);">
            <td style="padding:8px;"><strong>WeatherPulse x402</strong></td>
            <td style="padding:8px;">$20–$30 ($0.002–$0.003/call)</td>
            <td style="padding:8px;">Zero API Key</td>
            <td style="padding:8px;">8 MCP Tools + $19 ZIP</td>
          </tr>
          <tr style="border-bottom:1px solid var(--bd);">
            <td style="padding:8px;">Eight Cities / Weather x402</td>
            <td style="padding:8px;">$100 ($0.01/call)</td>
            <td style="padding:8px;">Zero API Key</td>
            <td style="padding:8px;">API Only</td>
          </tr>
          <tr>
            <td style="padding:8px;">Legacy Weather SaaS</td>
            <td style="padding:8px;">$49–$99/mo fixed</td>
            <td style="padding:8px;">Card + API Key</td>
            <td style="padding:8px;">No</td>
          </tr>
        </tbody>
      </table>
      <p><strong>Honest Tradeoff:</strong> ${esc(tradeoff)}</p>

      <h2>Interactive Weather API Cost &amp; Break-Even Calculator</h2>
      <div class="grid" style="margin:12px 0;">
        <div>
          <label class="mono">Monthly Agent Weather Calls</label>
          <input id="gCalls" type="number" value="2500" min="100" step="100" />
        </div>
        <div>
          <label class="mono">Endpoint Tier</label>
          <select id="gTier">
            <option value="0.003">Daylight Windows / Trip Risk ($0.003)</option>
            <option value="0.002">Forecast / Air Quality ($0.002)</option>
          </select>
        </div>
      </div>
      <pre id="gCalcOut">Monthly x402 cost: $7.50 vs $25.00 ($0.01 wrapper) or $49.00/mo SaaS.</pre>

      <h2>Frequently Asked Questions</h2>
      ${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
      <div style="margin-top:18px;display:flex;flex-wrap:wrap;gap:10px;">
        <a class="btn" href="/#sandbox">Test Live Weather Radar</a>
        <a class="btn btn-ghost" href="/#kit">Get $19 Climate Ops Kit</a>
        <a class="btn btn-ghost" href="/api/sample/daylight-windows">Sample 8-City JSON</a>
      </div>
      <script>
        function updateGuideCalc() {
          const calls = Math.max(1, Number(document.getElementById("gCalls").value || 2500));
          const unit = Number(document.getElementById("gTier").value || 0.003);
          const wp = (calls * unit).toFixed(2);
          const comp = (calls * 0.01).toFixed(2);
          const save = (Number(comp) - Number(wp)).toFixed(2);
          document.getElementById("gCalcOut").textContent =
            calls + " calls/mo -> WeatherPulse: $" + wp + " | $0.01 wrapper: $" + comp + " (save $" + save + ") | $49/mo SaaS | Self-host ZIP: $19 one-time.";
        }
        document.getElementById("gCalls").addEventListener("input", updateGuideCalc);
        document.getElementById("gTier").addEventListener("change", updateGuideCalc);
        updateGuideCalc();
      </script>
    </article>
  `;
  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: faqSchema,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <a href="/" class="mono">← Back to ${esc(SERVICE_NAME)}</a>
      <h1 style="margin-top:12px;">Shareable Global Weather & Trip Risk Audit</h1>
      <p>Deterministic Open-Meteo Forecast + AQI + 1-Year Climate Anomaly snapshot with SHA-256 <span class="mono">auditReceipt</span>.</p>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
    </section>
  `;
  return layoutHtml({
    title: `Weather & Trip Risk Report | ${SERVICE_NAME}`,
    description: "Shareable Open-Meteo forecast, US/EU AQI, and 1-year historical climate anomaly audit.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg(label = "WeatherPulse", value = "Forecast + AQI") {
  const l = esc(label);
  const v = esc(value);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="22" role="img" aria-label="${l}: ${v}">
  <rect width="102" height="22" rx="4" fill="#07131f"/>
  <rect x="102" width="122" height="22" rx="4" fill="#38bdf8"/>
  <text x="51" y="15" fill="#f0f9ff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${l}</text>
  <text x="163" y="15" fill="#04131f" font-family="Verdana,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">${v}</text>
</svg>`;
}
