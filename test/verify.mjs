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
  normalizeAirQualityPayload,
  normalizeForecastPayload,
  resolveLocationTarget,
  validateAirQualityParams,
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
      "/guides/zero-key-global-weather-api-for-ai-agents",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `${p} expected 200, got ${r.status}`);
      const rh = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(rh.status, 200, `HEAD ${p} expected 200, got ${rh.status}`);
    }

    for (const paid of ["/api/weather/forecast", "/api/weather/air-quality", "/api/weather/trip-risk"]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `${paid} expected 402`);
      const hdr = r.headers.get("payment-required");
      assert.ok(hdr, `${paid} missing PAYMENT-REQUIRED header`);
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
    assert.equal(listJson.result.tools.length, 6);
    for (const t of listJson.result.tools) {
      assert.equal(t.annotations.readOnlyHint, true);
    }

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
