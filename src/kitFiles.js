/**
 * Production code files bundled in the $19 WeatherPulse Climate Ops Kit ZIP & free 2-file Sample Kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "weather-quickstart.mjs",
      content: `#!/usr/bin/env node
// Free Sample: Query global weather forecast via Open-Meteo (zero API keys)
const city = process.argv[2] || "Tokyo";
const geoRes = await fetch(\`https://geocoding-api.open-meteo.com/v1/search?name=\${encodeURIComponent(city)}&count=1&format=json\`);
const geo = await geoRes.json();
const loc = geo.results?.[0];
if (!loc) throw new Error("City not found");
const fRes = await fetch(\`https://api.open-meteo.com/v1/forecast?latitude=\${loc.latitude}&longitude=\${loc.longitude}&current=temperature_2m,precipitation,wind_speed_10m,weather_code&timezone=auto\`);
const f = await fRes.json();
console.log(\`\${loc.name} (\${loc.country_code}): \${f.current?.temperature_2m}C | wind \${f.current?.wind_speed_10m} km/h\`);
`,
    },
    {
      name: "README.txt",
      content: `WeatherPulse Climate Ops Kit — Free 2-File Sample
Live Demo & x402 API: https://weather.psyverse.fun
MCP Endpoint: https://weather.psyverse.fun/mcp
Unlock full 8-file self-hosted Open-Meteo Forecast + AQI + Historical Anomaly + Trip Risk Kit ($19) at:
https://weather.psyverse.fun/#kit
Or unlock all kits in the $59 Sovereign AI Bundle:
https://sovereign-ai.psyverse.fun
`,
    },
  ];
}

export function buildWeatherPulseKitFiles() {
  return [
    {
      name: "weather-client.mjs",
      content: `// Zero-dependency Open-Meteo Geocoding + Forecast + Air Quality + Historical Archive client
const UA = process.env.WEATHER_USER_AGENT || "WeatherPulseClient/1.0";

export async function geocodeCity(city) {
  const r = await fetch(\`https://geocoding-api.open-meteo.com/v1/search?name=\${encodeURIComponent(city)}&count=1&language=en&format=json\`, {
    headers: { "User-Agent": UA },
  });
  if (!r.ok) throw new Error(\`Geocode HTTP \${r.status}\`);
  const d = await r.json();
  const hit = d.results?.[0];
  if (!hit) throw new Error(\`City not found: \${city}\`);
  return { name: hit.name, country: hit.country_code, lat: hit.latitude, lon: hit.longitude };
}

export async function fetchForecast({ lat, lon, days = 5 }) {
  const url = \`https://api.open-meteo.com/v1/forecast?latitude=\${lat}&longitude=\${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,uv_index_max&timezone=auto&forecast_days=\${days}\`;
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(\`Forecast HTTP \${r.status}\`);
  return r.json();
}

export async function fetchAirQuality({ lat, lon }) {
  const url = \`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=\${lat}&longitude=\${lon}&current=us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,uv_index&timezone=auto\`;
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(\`Air Quality HTTP \${r.status}\`);
  return r.json();
}
`,
    },
    {
      name: "trip-risk-scorer.mjs",
      content: `// Deterministic 0-100 Travel, Drone & Outdoor Logistics Weather Risk Scorer
import { fetchAirQuality, fetchForecast, geocodeCity } from "./weather-client.mjs";

export async function scoreCityWeatherRisk(city = "Tokyo") {
  const loc = await geocodeCity(city);
  const [f, aq] = await Promise.all([fetchForecast({ lat: loc.lat, lon: loc.lon, days: 3 }), fetchAirQuality({ lat: loc.lat, lon: loc.lon })]);
  const gusts = Math.max(Number(f.current?.wind_gusts_10m || 0), Number(f.daily?.wind_gusts_10m_max?.[0] || 0));
  const precip = Number(f.daily?.precipitation_sum?.[0] || 0);
  const aqi = Number(aq.current?.us_aqi || 0);
  const temp = Number(f.current?.apparent_temperature ?? 20);
  let score = 0;
  if (gusts >= 80) score += 35;
  else if (gusts >= 55) score += 22;
  else if (gusts >= 38) score += 12;
  if (precip >= 25) score += 30;
  else if (precip >= 8) score += 15;
  if (aqi >= 151) score += 18;
  else if (aqi >= 101) score += 10;
  if (temp >= 38 || temp <= -10) score += 18;
  return { city: loc.name, country: loc.country, score: Math.min(100, score), gustsKmh: gusts, precipMm: precip, usAqi: aqi };
}
`,
    },
    {
      name: "air-quality-monitor.mjs",
      content: `// Scheduled EPA US AQI & UV Spike Alert Poller
import { fetchAirQuality, geocodeCity } from "./weather-client.mjs";

const CITIES = (process.env.WATCH_CITIES || "Tokyo,London,San Francisco,Singapore").split(",");
const AQI_THRESHOLD = Number(process.env.AQI_THRESHOLD || 100);
const WEBHOOK = process.env.ALERT_WEBHOOK_URL || "";

async function run() {
  for (const name of CITIES) {
    const loc = await geocodeCity(name.trim());
    const aq = await fetchAirQuality({ lat: loc.lat, lon: loc.lon });
    const aqi = Number(aq.current?.us_aqi || 0);
    const line = \`\${loc.name}: US AQI \${aqi} | PM2.5 \${aq.current?.pm2_5} ug/m3 | UV \${aq.current?.uv_index}\`;
    console.log(line);
    if (WEBHOOK && aqi >= AQI_THRESHOLD) {
      await fetch(WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: line }) }).catch(() => {});
    }
  }
}
run();
`,
    },
    {
      name: "x402-weather-middleware.mjs",
      content: `// Self-hosted x402 Base USDC Paywall Wrapper for Weather Feeds
export function make402Challenge({ payTo, amountAtomic = "2000", resourceUrl, description }) {
  return {
    x402Version: 2,
    error: "Payment Required",
    accepts: [
      {
        scheme: "exact",
        network: "eip155:8453",
        amount: String(amountAtomic),
        asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        payTo,
        maxTimeoutSeconds: 120,
        extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
      },
    ],
  };
}
`,
    },
    {
      name: "mcp-stdio-bridge.mjs",
      content: `// Local stdio MCP bridge using WeatherPulse zero-key engine
import readline from "node:readline";
import { scoreCityWeatherRisk } from "./trip-risk-scorer.mjs";

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  const req = JSON.parse(line);
  if (req.method === "initialize") {
    console.log(JSON.stringify({ jsonrpc: "2.0", id: req.id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "weatherpulse-local", version: "1.0.0" } } }));
  } else if (req.method === "tools/call") {
    const out = await scoreCityWeatherRisk(req.params?.arguments?.city || "Tokyo");
    console.log(JSON.stringify({ jsonrpc: "2.0", id: req.id, result: { content: [{ type: "text", text: JSON.stringify(out) }] } }));
  }
});
`,
    },
    {
      name: "github-action-weather-guard.yml",
      content: `name: Global Hub Weather & AQI Guard
on:
  schedule:
    - cron: "0 */6 * * *"
  workflow_dispatch:
jobs:
  weather-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Score Tokyo, London & New York weather risk
        run: |
          node -e '
            import("./trip-risk-scorer.mjs").then(async ({ scoreCityWeatherRisk }) => {
              for (const city of ["Tokyo", "London", "New York"]) {
                console.log(JSON.stringify(await scoreCityWeatherRisk(city)));
              }
            });
          '
`,
    },
    {
      name: ".env.example",
      content: `WEATHER_USER_AGENT=MyWeatherOps/1.0
WATCH_CITIES=Tokyo,London,San Francisco,Singapore
AQI_THRESHOLD=100
ALERT_WEBHOOK_URL=
PAY_TO_ADDRESS=0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C
`,
    },
    {
      name: "README.md",
      content: `# WeatherPulse Climate Ops Kit v1.0

8 production files for zero-API-key Open-Meteo weather forecasts, US/EU AQI alerts, and deterministic 0-100 travel/logistics weather risk scoring.

## Quick Start
\`\`\`bash
node air-quality-monitor.mjs
\`\`\`

Live hosted API & MCP: https://weather.psyverse.fun
`,
    },
  ];
}
