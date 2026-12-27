# WeatherPulse x402 · Global Weather, Air Quality & Climate Anomaly Radar

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-weatherpulse-x402-04082f87/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-weatherpulse-x402-04082f87)

Zero-API-key global weather forecasts, US/EU AQI air quality, UV index, 1-year historical climate anomaly comparison, and 0–100 travel/logistics weather risk scoring for AI agents via Base USDC x402 & Streamable HTTP/stdio MCP.

## Links

- **Live:** [weather.psyverse.fun](https://weather.psyverse.fun)
- **MCP Endpoint:** `https://weather.psyverse.fun/mcp`
- **Discovery:** [openapi.json](https://weather.psyverse.fun/openapi.json) · [llms.txt](https://weather.psyverse.fun/llms.txt) · [.well-known/x402.json](https://weather.psyverse.fun/.well-known/x402.json)
- **GitHub:** [github.com/gewenbo01-debug/weatherpulse-x402](https://github.com/gewenbo01-debug/weatherpulse-x402)
- **Bundle ($59 for 62 Kits):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Endpoints (Base USDC `eip155:8453`)

- `GET/POST /api/weather/forecast` (`$0.002`) — Current + 7-day forecast + hourly precipitation & wind gusts for any city or `lat,lon`
- `GET/POST /api/weather/air-quality` (`$0.002`) — US/EU AQI, PM2.5, PM10, Ozone, NO2, CO & UV health advisory
- `GET/POST /api/weather/trip-risk` (`$0.003`) — Unified Forecast + AQI + 1-year historical anomaly + 0–100 disruption risk score + SHA-256 `auditReceipt`

## CLI & Local MCP (`stdio`)

```bash
npx -y github:gewenbo01-debug/weatherpulse-x402 --sample
npx -y github:gewenbo01-debug/weatherpulse-x402 --forecast tokyo 5
npx -y github:gewenbo01-debug/weatherpulse-x402 --air london
npx -y github:gewenbo01-debug/weatherpulse-x402 --risk singapore
npx -y github:gewenbo01-debug/weatherpulse-x402 --stdio
```

## Part of Psyverse

Built for the [Psyverse Sovereign AI Portfolio](https://psyverse.fun) (`https://psyverse.fun/payment`).
