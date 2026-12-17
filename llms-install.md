# WeatherPulse x402 — MCP Installation Guide

## Remote Streamable HTTP MCP

```json
{
  "mcpServers": {
    "weatherpulse-x402": {
      "url": "https://weather.psyverse.fun/mcp"
    }
  }
}
```

## Local `stdio` MCP via `npx`

```json
{
  "mcpServers": {
    "weatherpulse-x402": {
      "command": "npx",
      "args": ["-y", "github:gewenbo01-debug/weatherpulse-x402", "--stdio"]
    }
  }
}
```

## Tools (6 Read-Only Annotated Tools)

- `get_weather_forecast` (free / sample-capable)
- `get_air_quality_uv` (free / sample-capable)
- `score_trip_weather_risk` (free / sample-capable)
- `get_weather_forecast_paid` (`$0.002` Base USDC x402)
- `get_air_quality_uv_paid` (`$0.002` Base USDC x402)
- `score_trip_weather_risk_paid` (`$0.003` Base USDC x402)
