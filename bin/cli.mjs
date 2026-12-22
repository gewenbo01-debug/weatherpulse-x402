#!/usr/bin/env node
/**
 * WeatherPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_CITY_SLUG } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  getSampleAirQuality,
  getSampleDaylightWindows,
  getSampleForecast,
  getSampleTripRisk,
  runAirQuality,
  runDaylightWindows,
  runTripWeatherRisk,
  runWeatherForecast,
} from "../src/weatherEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample") && !args.includes("--daylight-windows")) {
    console.log(
      JSON.stringify(
        {
          forecast: getSampleForecast(),
          airQuality: getSampleAirQuality(),
          tripRisk: getSampleTripRisk(),
          daylightWindows: getSampleDaylightWindows(),
        },
        null,
        2
      )
    );
    return;
  }

  const dwIdx = args.indexOf("--daylight-windows");
  if (dwIdx >= 0) {
    if (args.includes("--sample")) {
      console.log(JSON.stringify(getSampleDaylightWindows(), null, 2));
      return;
    }
    const cities =
      args[dwIdx + 1] && !args[dwIdx + 1].startsWith("--") ? args[dwIdx + 1] : undefined;
    console.log(JSON.stringify(await runDaylightWindows({ cities }), null, 2));
    return;
  }

  const fIdx = args.indexOf("--forecast");
  if (fIdx >= 0) {
    const city = args[fIdx + 1] && !args[fIdx + 1].startsWith("--") ? args[fIdx + 1] : DEFAULT_CITY_SLUG;
    const days = args[fIdx + 2] && !args[fIdx + 2].startsWith("--") ? Number(args[fIdx + 2]) : 5;
    console.log(JSON.stringify(await runWeatherForecast({ city, days }), null, 2));
    return;
  }

  const aIdx = args.indexOf("--air");
  if (aIdx >= 0) {
    const city = args[aIdx + 1] && !args[aIdx + 1].startsWith("--") ? args[aIdx + 1] : DEFAULT_CITY_SLUG;
    console.log(JSON.stringify(await runAirQuality({ city, days: 3 }), null, 2));
    return;
  }

  const rIdx = args.indexOf("--risk");
  if (rIdx >= 0) {
    const city = args[rIdx + 1] && !args[rIdx + 1].startsWith("--") ? args[rIdx + 1] : DEFAULT_CITY_SLUG;
    const days = args[rIdx + 2] && !args[rIdx + 2].startsWith("--") ? Number(args[rIdx + 2]) : 3;
    console.log(JSON.stringify(await runTripWeatherRisk({ city, days }), null, 2));
    return;
  }

  console.log(`WeatherPulse x402 CLI (${CANONICAL_URL})
Usage:
  weatherpulse-x402 --sample
  weatherpulse-x402 --forecast [city] [days]
  weatherpulse-x402 --air [city]
  weatherpulse-x402 --risk [city] [days]
  weatherpulse-x402 --daylight-windows [city1,city2,...] [--sample]
  weatherpulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
