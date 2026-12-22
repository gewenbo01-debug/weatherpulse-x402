/**
 * Discovery descriptors for WeatherPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  CURATED_CITIES,
  DEFAULT_CITY_SLUG,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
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
} from "./weatherEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/weather/forecast`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live global current weather & 7-day WMO forecast for any city or lat/lon via Open-Meteo ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.forecastAtomic,
        "Global current weather & 7-day WMO forecast ($0.002 Base USDC)",
        `${baseUrl}/api/weather/forecast`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/weather/air-quality`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Live EPA US AQI, European AQI, PM2.5, PM10, Ozone, NO2 & UV index health advisory ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.airQualityAtomic,
        "Global US/EU AQI, PM2.5, Ozone & UV air-quality feed ($0.002 Base USDC)",
        `${baseUrl}/api/weather/air-quality`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/weather/trip-risk`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Unified 0-100 travel & logistics weather disruption score with AQI & 1-year climate anomaly ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.tripRiskAtomic,
        "0-100 weather & climate disruption score with historical anomaly ($0.003 Base USDC)",
        `${baseUrl}/api/weather/trip-risk`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/weather/daylight-windows`,
      pricing: "$0.003 USDC (Base)",
      description:
        "48-hour hourly forecast across 8 US hubs (384 hours, or custom cities) with lowest-rain consecutive daylight pairs per 24h block ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.daylightWindowsAtomic,
        "48h multi-city forecast & lowest-rain consecutive daylight windows ($0.003 Base USDC)",
        `${baseUrl}/api/weather/daylight-windows`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Global Weather Forecast, 48h Daylight Windows, AQI & Climate Risk Radar`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/forecast`,
    resources: [
      `${baseUrl}/api/weather/forecast`,
      `${baseUrl}/api/weather/air-quality`,
      `${baseUrl}/api/weather/trip-risk`,
      `${baseUrl}/api/weather/daylight-windows`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key global weather forecasts, US/EU AQI air quality, UV index, 1-year climate anomaly & 0-100 travel/logistics weather risk scoring.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/weather/forecast", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.forecastAtomic },
        { path: "/api/weather/air-quality", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.airQualityAtomic },
        { path: "/api/weather/trip-risk", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.tripRiskAtomic },
        { path: "/api/weather/daylight-windows", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.daylightWindowsAtomic },
      ],
    },
    freeEndpoints: [
      "/api/health",
      "/api/cities",
      "/api/sample/forecast",
      "/api/sample/air-quality",
      "/api/sample/trip-risk",
      "/api/sample/daylight-windows",
      "/api/sample-kit",
      "/mcp",
    ],
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const citySlugs = Object.keys(CURATED_CITIES).join(", ");
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Open-Meteo global weather forecast, US/EU AQI air quality, UV index, 1-year historical anomaly, and 0-100 travel/logistics risk scoring via Base USDC x402 & MCP.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
      "x-guidance":
        `1. Test FREE /api/cities, /api/sample/forecast, /api/sample/air-quality, /api/sample/trip-risk, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.003). 3. Query any global city name, custom lat/lon, or curated hub (${citySlugs}). 4. Unlock the $19 WeatherPulse Climate Ops Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health & paid endpoint metadata",
          security: [],
          responses: { "200": { description: "Healthy" } },
        },
      },
      "/api/cities": {
        get: {
          operationId: "listCuratedCities",
          summary: "List 16 curated global cities (plus dynamic Open-Meteo geocoding for any city)",
          security: [],
          responses: { "200": { description: "Curated city coordinates" } },
        },
      },
      "/api/sample/forecast": {
        get: {
          operationId: "sampleForecast",
          summary: "Free calibrated global weather forecast sample",
          security: [],
          responses: {
            "200": {
              description: "Sample forecast JSON",
              content: { "application/json": { example: getSampleForecast() } },
            },
          },
        },
      },
      "/api/sample/air-quality": {
        get: {
          operationId: "sampleAirQuality",
          summary: "Free calibrated US/EU AQI & UV sample",
          security: [],
          responses: {
            "200": {
              description: "Sample air quality JSON",
              content: { "application/json": { example: getSampleAirQuality() } },
            },
          },
        },
      },
      "/api/sample/trip-risk": {
        get: {
          operationId: "sampleTripRisk",
          summary: "Free calibrated 0-100 travel/logistics weather risk sample",
          security: [],
          responses: {
            "200": {
              description: "Sample trip weather risk JSON",
              content: { "application/json": { example: getSampleTripRisk() } },
            },
          },
        },
      },
      "/api/sample/daylight-windows": {
        get: {
          operationId: "sampleDaylightWindows",
          summary: "Free calibrated 8-city 48h daylight weather windows sample",
          security: [],
          responses: {
            "200": {
              description: "Sample 8-city 48h daylight windows JSON",
              content: { "application/json": { example: getSampleDaylightWindows() } },
            },
          },
        },
      },
      "/api/weather/forecast": {
        get: {
          operationId: "getWeatherForecastX402",
          summary: "Live global current weather & 7-day WMO forecast ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "city", in: "query", required: false, schema: { type: "string", default: DEFAULT_CITY_SLUG } },
            { name: "days", in: "query", required: false, schema: { type: "string", default: "5" } },
            { name: "lat", in: "query", required: false, schema: { type: "string" } },
            { name: "lon", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Normalized current & 7-day weather forecast",
              content: { "application/json": { example: getSampleForecast() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postWeatherForecastX402",
          summary: "Live global current weather & 7-day WMO forecast via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    city: { type: "string", default: DEFAULT_CITY_SLUG },
                    days: { type: "number", default: 5 },
                    lat: { type: "number" },
                    lon: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Normalized current & 7-day weather forecast",
              content: { "application/json": { example: getSampleForecast() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/weather/air-quality": {
        get: {
          operationId: "getAirQualityX402",
          summary: "Live EPA US AQI, European AQI, PM2.5, Ozone, NO2 & UV index ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "city", in: "query", required: false, schema: { type: "string", default: DEFAULT_CITY_SLUG } },
            { name: "days", in: "query", required: false, schema: { type: "string", default: "3" } },
            { name: "lat", in: "query", required: false, schema: { type: "string" } },
            { name: "lon", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Live air quality & UV telemetry",
              content: { "application/json": { example: getSampleAirQuality() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postAirQualityX402",
          summary: "Live EPA US AQI, PM2.5 & UV index via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    city: { type: "string", default: DEFAULT_CITY_SLUG },
                    days: { type: "number", default: 3 },
                    lat: { type: "number" },
                    lon: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Live air quality & UV telemetry",
              content: { "application/json": { example: getSampleAirQuality() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/weather/trip-risk": {
        get: {
          operationId: "getTripWeatherRiskX402",
          summary: "0-100 travel/logistics weather risk score + AQI + 1-year anomaly ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "city", in: "query", required: false, schema: { type: "string", default: DEFAULT_CITY_SLUG } },
            { name: "days", in: "query", required: false, schema: { type: "string", default: "3" } },
            { name: "lat", in: "query", required: false, schema: { type: "string" } },
            { name: "lon", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "0-100 weather disruption risk score and historical anomaly",
              content: { "application/json": { example: getSampleTripRisk() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTripWeatherRiskX402",
          summary: "0-100 travel/logistics weather risk score via POST ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    city: { type: "string", default: DEFAULT_CITY_SLUG },
                    days: { type: "number", default: 3 },
                    lat: { type: "number" },
                    lon: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "0-100 weather disruption risk score and historical anomaly",
              content: { "application/json": { example: getSampleTripRisk() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/weather/daylight-windows": {
        get: {
          operationId: "getDaylightWindowsX402",
          summary: "48h multi-city forecast (8 US hubs default, 384h) + consecutive low-rain daylight pairs ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            {
              name: "cities",
              in: "query",
              required: false,
              schema: {
                type: "string",
                default: "new-york,chicago,los-angeles,seattle,miami,atlanta,denver,dallas",
              },
            },
            { name: "includeHourly", in: "query", required: false, schema: { type: "string", default: "true" } },
          ],
          responses: {
            "200": {
              description: "48h hourly forecasts and optimal consecutive daylight pairs per 24h block",
              content: { "application/json": { example: getSampleDaylightWindows() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postDaylightWindowsX402",
          summary: "48h multi-city forecast + consecutive low-rain daylight pairs via POST ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    cities: { type: "array", items: { type: "string" } },
                    includeHourly: { type: "boolean", default: true },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "48h hourly forecasts and optimal consecutive daylight pairs per 24h block",
              content: { "application/json": { example: getSampleDaylightWindows() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpEndpoint",
          summary: "Streamable HTTP MCP server (8 read-only tools)",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Open-Meteo global weather forecast, US/EU AQI air quality, UV index, 1-year climate anomaly, and 0-100 travel/logistics risk scoring via Base USDC x402 & MCP.

## Base URL
${baseUrl}

## Paid x402 Endpoints (Base USDC eip155:8453)
- GET/POST ${baseUrl}/api/weather/forecast ($0.002) — Current weather & 7-day WMO forecast for any global city or lat/lon
- GET/POST ${baseUrl}/api/weather/air-quality ($0.002) — Live US/EU AQI, PM2.5, PM10, Ozone, NO2 & UV index
- GET/POST ${baseUrl}/api/weather/trip-risk ($0.003) — Unified 0-100 travel/logistics weather risk score + 1-year historical anomaly
- GET/POST ${baseUrl}/api/weather/daylight-windows ($0.003) — 48h 8-US-city (384h) forecast & lowest-rain consecutive daylight pairs per 24h block

## Free Endpoints & MCP
- GET ${baseUrl}/api/cities
- GET ${baseUrl}/api/sample/forecast
- GET ${baseUrl}/api/sample/air-quality
- GET ${baseUrl}/api/sample/trip-risk
- GET ${baseUrl}/api/sample/daylight-windows
- POST ${baseUrl}/mcp (Streamable HTTP MCP · 8 read-only tools)
- GET ${baseUrl}/api/sample-kit (Free 2-file starter ZIP)

## $19 WeatherPulse Climate Ops Kit ZIP (8 production files)
Pay $19 USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to ${PAY_TO_ADDRESS} (gewenbo.eth), or $19 via PayPal (https://paypal.me/gewenbo888/19), then verify txHash at POST ${baseUrl}/api/verify-tx.
Or unlock all kits in the $59 Sovereign AI Bundle at ${HUB_URL}.
`;
}
