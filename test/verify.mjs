import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import { buildSampleZipBuffer, buildZipBuffer, inspectStablecoinLogs, issueKitToken, verifyKitToken } from "../src/txVerifier.js";
import {
  classifyUsAqi,
  computeTripWeatherRisk,
  describeWmoCode,
  findBestDaylightPair,
  normalizeAirQualityPayload,
  normalizeDaylightCityPayload,
  normalizeForecastPayload,
  resolveLocationTarget,
  runDaylightWindows,
  validateAirQualityParams,
  validateDaylightWindowsParams,
  validateForecastParams,
} from "../src/weatherEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("validation and location resolution handle curated cities, custom coords, and bad inputs", async () => {
  const tk = await resolveLocationTarget({ city: "tokyo" });
  assert.equal(tk.ok, true);
  assert.equal(tk.country, "JP");

  const custom = await resolveLocationTarget({ lat: 48.8566, lon: 2.3522 });
  assert.equal(custom.ok, true);
  assert.equal(custom.source, "coordinates");

  assert.equal(validateForecastParams({ days: 12 }).ok, false);
  assert.equal(validateForecastParams({ lat: 120, lon: 10 }).ok, false);
  assert.equal(validateAirQualityParams({ days: 9 }).ok, false);
  assert.equal(describeWmoCode(95), "Thunderstorm");
  assert.equal(classifyUsAqi(125), "Unhealthy for Sensitive Groups");
});

test("normalizers and computeTripWeatherRisk compute deterministic scores and anomalies", () => {
  const forecast = normalizeForecastPayload(
    {
      latitude: 35.68,
      longitude: 139.65,
      timezone: "Asia/Tokyo",
      current: {
        time: "2026-12-17T09:00",
        weather_code: 95,
        temperature_2m: 34,
        apparent_temperature: 39,
        relative_humidity_2m: 78,
        precipitation: 12,
        wind_speed_10m: 40,
        wind_gusts_10m: 85,
      },
      daily: {
        time: ["2026-12-17"],
        weather_code: [95],
        temperature_2m_max: [35],
        temperature_2m_min: [26],
        precipitation_sum: [32],
        precipitation_probability_max: [90],
        wind_speed_10m_max: [45],
        wind_gusts_10m_max: [85],
        uv_index_max: [10],
      },
    },
    { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo", source: "curated" },
    5
  );
  assert.equal(forecast.current.condition, "Thunderstorm");

  const aq = normalizeAirQualityPayload(
    {
      current: { us_aqi: 162, european_aqi: 95, pm2_5: 76.4, pm10: 98.0, ozone: 84, nitrogen_dioxide: 42, uv_index: 9 },
      hourly: { us_aqi: [162, 140], uv_index: [9, 7] },
    },
    { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo" }
  );
  assert.equal(aq.airQuality.epaCategory, "Unhealthy");

  const risk = computeTripWeatherRisk({
    forecast,
    airQuality: aq,
    priorYearDaily: { date: "2025-12-17", tempMaxC: 25, tempMinC: 16 },
  });
  assert.ok(risk.weatherRiskScore >= 70);
  assert.equal(risk.riskTier, "CRITICAL");
  assert.equal(risk.climateAnomaly.deltaMaxC, 10);
  assert.equal(risk.climateAnomaly.signal, "UNUSUALLY_WARM");
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const inspected = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(inspected.matched, true);
  assert.equal(inspected.tokenSymbol, "USDT");
  assert.equal(inspected.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP/CLI endpoints cleanly", async () => {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/api/health",
      "/api/cities",
      "/api/sample/forecast",
      "/api/sample/air-quality",
      "/api/sample/trip-risk",
      "/api/sample-kit",
      "/api/kit-manifest",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/llms.txt",
      "/sitemap.xml",
      "/robots.txt",
      "/badge.svg",
      "/report",
      "/report?mode=daylight-windows",
      "/api/sample/daylight-windows",
      "/guides/zero-key-global-weather-api-for-ai-agents",
      "/guides/48h-us-daylight-weather-windows-api",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `${p} expected 200, got ${r.status}`);
      const rh = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(rh.status, 200, `HEAD ${p} expected 200, got ${rh.status}`);
    }

    for (const paid of [
      "/api/weather/forecast",
      "/api/weather/air-quality",
      "/api/weather/trip-risk",
      "/api/weather/daylight-windows",
    ]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `${paid} expected 402`);
      const hdr = r.headers.get("payment-required");
      assert.ok(hdr, `${paid} missing PAYMENT-REQUIRED header`);
      assert.ok(hdr.length <= 8192, `${paid} PAYMENT-REQUIRED header exceeds 8192 bytes`);
      const body = await r.json();
      assert.equal(body.accepts[0].payTo, PAY_TO_ADDRESS);
      assert.ok(body.extensions?.bazaar?.schema?.properties?.input);
    }

    const bad400 = await fetch(`${base}/api/weather/forecast?days=99`, {
      headers: { "PAYMENT-SIGNATURE": JSON.stringify({ x402Version: 2 }) },
    });
    assert.equal(bad400.status, 400);

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const listJson = await mcpList.json();
    assert.equal(listJson.result.tools.length, 8);
    for (const t of listJson.result.tools) {
      assert.equal(t.annotations.readOnlyHint, true);
    }

    const dwCall = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 22,
        method: "tools/call",
        params: { name: "find_daylight_weather_windows", arguments: { sample: true } },
      }),
    });
    const dwParsed = JSON.parse((await dwCall.json()).result.content[0].text);
    assert.equal(dwParsed.ok, true);
    assert.equal(dwParsed.cityCount, 8);
    assert.equal(dwParsed.totalHourlyPoints, 384);

    const mcpCall = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "score_trip_weather_risk", arguments: { sample: true } },
      }),
    });
    const callJson = await mcpCall.json();
    const parsed = JSON.parse(callJson.result.content[0].text);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.sample, true);

    const cliRes = await new Promise((resolve, reject) => {
      const child = spawn("node", [path.resolve(__dirname, "..", "bin", "cli.mjs"), "--stdio"]);
      let out = "";
      child.stdout.on("data", (d) => {
        out += d.toString();
        if (out.includes("\n")) {
          child.kill();
          resolve(out.trim());
        }
      });
      child.on("error", reject);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "initialize" }) + "\n");
    });
    const initObj = JSON.parse(cliRes);
    assert.equal(initObj.result.serverInfo.name, "weatherpulse-x402");
  } finally {
    server.close();
  }
});

test("daylight-windows optimizer handles 8 default US cities (384h), UTC conversion, and null fallback", async () => {
  const def = validateDaylightWindowsParams({});
  assert.equal(def.ok, true);
  assert.equal(def.cities.length, 8);
  assert.equal(validateDaylightWindowsParams({ cities: Array(13).fill("tokyo") }).ok, false);

  assert.equal(
    findBestDaylightPair([
      { isDaylight: false, precipProbPct: 0 },
      { isDaylight: true, precipProbPct: 10 },
      { isDaylight: false, precipProbPct: 0 },
    ]),
    null
  );

  const times = Array.from({ length: 48 }, (_, i) => {
    const day = i < 24 ? "23" : "24";
    const hr = String(i % 24).padStart(2, "0");
    return `2026-12-${day}T${hr}:00`;
  });
  const hourly = {
    time: times,
    temperature_2m: times.map((_, i) => 10 + (i % 5)),
    precipitation_probability: times.map((_, i) => (i === 11 || i === 12 ? 5 : i === 35 || i === 36 ? 0 : 40)),
    weather_code: times.map(() => 1),
    wind_speed_10m: times.map(() => 12),
    is_day: times.map((_, i) => ((i % 24) >= 8 && (i % 24) <= 16 ? 1 : 0)),
  };
  const payload = normalizeDaylightCityPayload(
    { latitude: 40.71, longitude: -74.01, timezone: "America/New_York", utc_offset_seconds: -18000, hourly },
    { name: "New York", country: "US", lat: 40.7128, lon: -74.006, timezone: "America/New_York" }
  );
  assert.equal(payload.hourlyPointsCount, 48);
  assert.equal(payload.hourly[0].utcTime, "2026-12-23T05:00Z");
  assert.equal(payload.hourly[0].tempF, 50);
  assert.equal(payload.bestDaylightPairs.block_1_0_24h.startLocal, "2026-12-23T11:00");
  assert.equal(payload.bestDaylightPairs.block_1_0_24h.peakPrecipProbPct, 5);
  assert.equal(payload.bestDaylightPairs.block_2_24_48h.peakPrecipProbPct, 0);

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      latitude: 40.71,
      longitude: -74.01,
      timezone: "America/New_York",
      utc_offset_seconds: -18000,
      hourly,
    }),
  });
  const out = await runDaylightWindows({}, mockFetch);
  assert.equal(out.ok, true);
  assert.equal(out.cityCount, 8);
  assert.equal(out.totalHourlyPoints, 384);
});
