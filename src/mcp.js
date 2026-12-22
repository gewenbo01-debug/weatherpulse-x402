/**
 * Streamable HTTP & stdio MCP Server for WeatherPulse x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleAirQuality,
  getSampleDaylightWindows,
  getSampleForecast,
  getSampleTripRisk,
  runAirQuality,
  runDaylightWindows,
  runTripWeatherRisk,
  runWeatherForecast,
  validateAirQualityParams,
  validateDaylightWindowsParams,
  validateForecastParams,
} from "./weatherEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_weather_forecast",
    description:
      "Fetch live global current weather & 1-7 day WMO forecast for any city name or lat/lon via Open-Meteo (or pass sample=true).",
    annotations: {
      title: "Global Weather Forecast",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string", description: "Global city name or curated slug (default tokyo)" },
        days: { type: "integer", minimum: 1, maximum: 7, description: "Forecast days 1..7 (default 5)" },
        lat: { type: "number", minimum: -90, maximum: 90, description: "Optional latitude (-90..90)" },
        lon: { type: "number", minimum: -180, maximum: 180, description: "Optional longitude (-180..180)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_air_quality_uv",
    description:
      "Fetch live EPA US AQI, European AQI, PM2.5, PM10, Ozone, NO2, CO & UV index for any city or lat/lon (or pass sample=true).",
    annotations: {
      title: "Air Quality & UV Radar",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string", description: "Global city name or curated slug (default tokyo)" },
        days: { type: "integer", minimum: 1, maximum: 5, description: "Air quality forecast days 1..5 (default 3)" },
        lat: { type: "number", minimum: -90, maximum: 90 },
        lon: { type: "number", minimum: -180, maximum: 180 },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "score_trip_weather_risk",
    description:
      "Compute a deterministic 0-100 travel/logistics weather disruption score combining forecast, AQI, wind gusts, and 1-year temperature anomaly (or pass sample=true).",
    annotations: {
      title: "Trip & Logistics Weather Risk Scorer",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string", description: "Global city name or curated slug (default tokyo)" },
        days: { type: "integer", minimum: 1, maximum: 7, description: "Lookahead days 1..7 (default 3)" },
        lat: { type: "number", minimum: -90, maximum: 90 },
        lon: { type: "number", minimum: -180, maximum: 180 },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_weather_forecast_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live global current & 7-day WMO forecast with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Global Weather Forecast (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string" },
        days: { type: "integer", minimum: 1, maximum: 7 },
        lat: { type: "number", minimum: -90, maximum: 90 },
        lon: { type: "number", minimum: -180, maximum: 180 },
      },
    },
  },
  {
    name: "get_air_quality_uv_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live US/EU AQI, PM2.5, Ozone, NO2 & UV index with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Air Quality & UV Radar (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string" },
        days: { type: "integer", minimum: 1, maximum: 5 },
        lat: { type: "number", minimum: -90, maximum: 90 },
        lon: { type: "number", minimum: -180, maximum: 180 },
      },
    },
  },
  {
    name: "score_trip_weather_risk_paid",
    description:
      "Paid x402 endpoint ($0.003 Base USDC): 0-100 weather disruption risk score + AQI + 1-year historical anomaly with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Trip Weather Risk Scorer (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string" },
        days: { type: "integer", minimum: 1, maximum: 7 },
        lat: { type: "number", minimum: -90, maximum: 90 },
        lon: { type: "number", minimum: -180, maximum: 180 },
      },
    },
  },
  {
    name: "find_daylight_weather_windows",
    description:
      "Compare 48-hour hourly forecasts across 8 default US cities (384h) or custom cities and extract consecutive lowest-rain daylight pairs per 24h block (or pass sample=true).",
    annotations: {
      title: "48h Daylight Weather Windows Finder",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cities: {
          type: "array",
          items: { type: "string" },
          maxItems: 12,
          description: "Optional list of up to 12 cities; omit for default 8 US hubs",
        },
        includeHourly: { type: "boolean", description: "Include 48 hourly rows per city (default true)" },
        sample: { type: "boolean", description: "Return calibrated offline 8-city sample without network calls" },
      },
    },
  },
  {
    name: "find_daylight_weather_windows_paid",
    description:
      "Paid x402 endpoint ($0.003 Base USDC): 48h multi-city hourly forecast + optimal consecutive daylight pairs per 24h block with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid 48h Daylight Weather Windows (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cities: { type: "array", items: { type: "string" }, maxItems: 12 },
        includeHourly: { type: "boolean" },
      },
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolResult(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    isError,
  };
}

async function handlePaidMcpTool({ args, headers, baseUrl, amountAtomic, pathName, description, validateFn, runFn }) {
  const paymentPayload = extractPaymentHeader(headers);
  if (!paymentPayload) {
    return toolResult(
      buildPaymentRequiredBody({
        amountAtomic,
        resourceUrl: `${baseUrl}${pathName}`,
        description,
        bazaarMeta: { method: "POST", bodyParams: args || {} },
      }),
      true
    );
  }
  const chk = validateFn(args);
  if (!chk.ok) return toolResult({ error: chk.error }, true);
  const settled = await verifyAndSettleX402({
    paymentPayload,
    amountAtomic,
    resourceUrl: `${baseUrl}${pathName}`,
    description,
  });
  if (!settled.ok) return toolResult({ error: settled.reason }, true);
  const out = await runFn();
  return toolResult({ ...out, x402_settlement: settled.settlement });
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object" || rpc.jsonrpc !== "2.0") {
    return jsonRpcError(rpc?.id, -32600, "Invalid JSON-RPC 2.0 request");
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, version: SERVICE_VERSION, title: SERVICE_NAME },
      },
    };
  }

  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    try {
      if (name === "get_weather_forecast") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleForecast()) };
        const chk = validateForecastParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: toolResult(await runWeatherForecast(args)) };
      }

      if (name === "get_air_quality_uv") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleAirQuality()) };
        const chk = validateAirQualityParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: toolResult(await runAirQuality(args)) };
      }

      if (name === "score_trip_weather_risk") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleTripRisk()) };
        const chk = validateForecastParams({ ...args, days: args.days ?? 3 });
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: toolResult(await runTripWeatherRisk(args)) };
      }

      if (name === "find_daylight_weather_windows") {
        if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSampleDaylightWindows()) };
        const chk = validateDaylightWindowsParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: toolResult({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: toolResult(await runDaylightWindows(args)) };
      }

      if (name === "get_weather_forecast_paid") {
        const res = await handlePaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.forecastAtomic,
          pathName: "/api/weather/forecast",
          description: "Global current weather & 7-day WMO forecast ($0.002 Base USDC)",
          validateFn: validateForecastParams,
          runFn: () => runWeatherForecast(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "get_air_quality_uv_paid") {
        const res = await handlePaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.airQualityAtomic,
          pathName: "/api/weather/air-quality",
          description: "Live US/EU AQI, PM2.5, Ozone & UV index ($0.002 Base USDC)",
          validateFn: validateAirQualityParams,
          runFn: () => runAirQuality(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "score_trip_weather_risk_paid") {
        const res = await handlePaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.tripRiskAtomic,
          pathName: "/api/weather/trip-risk",
          description: "0-100 travel/logistics weather risk score + 1-year anomaly ($0.003 Base USDC)",
          validateFn: (a) => validateForecastParams({ ...a, days: a.days ?? 3 }),
          runFn: () => runTripWeatherRisk(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (name === "find_daylight_weather_windows_paid") {
        const res = await handlePaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.daylightWindowsAtomic,
          pathName: "/api/weather/daylight-windows",
          description: "48h multi-city hourly forecast & lowest-rain daylight windows ($0.003 Base USDC)",
          validateFn: validateDaylightWindowsParams,
          runFn: () => runDaylightWindows(args),
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
    } catch (err) {
      return { jsonrpc: "2.0", id, result: toolResult({ error: err?.message || "Execution failed" }, true) };
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
