/**
 * Core configuration for WeatherPulse x402 (Open-Meteo Forecast + Air Quality + Historical Anomaly).
 */

export const SERVICE_ID = "weatherpulse-x402";
export const SERVICE_NAME = "WeatherPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://weather.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/weatherpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/weatherpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/weatherpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.WEATHERPULSE_LICENSE_SECRET || "weatherpulse-x402-climate-secret-2026";

export const PRICING = {
  forecastAtomic: "2000", // $0.002 USDC on Base
  airQualityAtomic: "2000", // $0.002 USDC on Base
  tripRiskAtomic: "3000", // $0.003 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const GEOCODE_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";
export const AIR_QUALITY_API_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
export const ARCHIVE_API_URL = "https://archive-api.open-meteo.com/v1/archive";
export const WEATHER_USER_AGENT = "WeatherPulse/1.0 (https://weather.psyverse.fun)";
export const DEFAULT_CITY_SLUG = "tokyo";

export const CURATED_CITIES = {
  tokyo: { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo" },
  "new-york": { name: "New York", country: "US", lat: 40.7128, lon: -74.006, timezone: "America/New_York" },
  london: { name: "London", country: "GB", lat: 51.5074, lon: -0.1278, timezone: "Europe/London" },
  singapore: { name: "Singapore", country: "SG", lat: 1.3521, lon: 103.8198, timezone: "Asia/Singapore" },
  "san-francisco": { name: "San Francisco", country: "US", lat: 37.7749, lon: -122.4194, timezone: "America/Los_Angeles" },
  taipei: { name: "Taipei", country: "TW", lat: 25.033, lon: 121.5654, timezone: "Asia/Taipei" },
  zurich: { name: "Zurich", country: "CH", lat: 47.3769, lon: 8.5417, timezone: "Europe/Zurich" },
  dubai: { name: "Dubai", country: "AE", lat: 25.2048, lon: 55.2708, timezone: "Asia/Dubai" },
  paris: { name: "Paris", country: "FR", lat: 48.8566, lon: 2.3522, timezone: "Europe/Paris" },
  sydney: { name: "Sydney", country: "AU", lat: -33.8688, lon: 151.2093, timezone: "Australia/Sydney" },
  seoul: { name: "Seoul", country: "KR", lat: 37.5665, lon: 126.978, timezone: "Asia/Seoul" },
  frankfurt: { name: "Frankfurt", country: "DE", lat: 50.1109, lon: 8.6821, timezone: "Europe/Berlin" },
  "hong-kong": { name: "Hong Kong", country: "HK", lat: 22.3193, lon: 114.1694, timezone: "Asia/Hong_Kong" },
  "los-angeles": { name: "Los Angeles", country: "US", lat: 34.0522, lon: -118.2437, timezone: "America/Los_Angeles" },
  chicago: { name: "Chicago", country: "US", lat: 41.8781, lon: -87.6298, timezone: "America/Chicago" },
  miami: { name: "Miami", country: "US", lat: 25.7617, lon: -80.1918, timezone: "America/New_York" },
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const WEATHER_GUIDES = [
  {
    slug: "zero-key-global-weather-api-for-ai-agents",
    title: "Zero-Key Global Weather API for AI Agents: Open-Meteo WMO Forecasts at $0.002/Call",
    description:
      "Replace $49/mo weather API subscriptions with deterministic Open-Meteo current conditions, 7-day daily forecasts, and WMO weather code normalization via x402.",
    summary:
      "Most weather APIs lock 7-day hourly and wind-gust telemetry behind OAuth keys and monthly subscriptions. WeatherPulse resolves global cities and coordinates via Open-Meteo, normalizes WMO codes into agent-ready JSON, and charges $0.002 Base USDC per call.",
    faqs: [
      {
        q: "Does WeatherPulse require an OpenWeatherMap or Tomorrow.io API key?",
        a: "No. WeatherPulse queries Open-Meteo forecast, air quality, geocoding, and historical archive APIs with zero user API keys required.",
      },
      {
        q: "How much cheaper is WeatherPulse compared to typical x402 weather wrappers?",
        a: "At $0.002 USDC per forecast or AQI query, WeatherPulse is 5x cheaper than $0.01/call weather endpoints while returning richer wind-gust, UV, and WMO condition metadata.",
      },
    ],
  },
  {
    slug: "air-quality-pm25-us-aqi-uv-index-guide",
    title: "Live US AQI, PM2.5, Ozone & UV Index API for Travel & Drone Agents",
    description:
      "Query real-time EPA US AQI, European AQI, PM2.5, PM10, Ozone, NO2, and UV exposure advisories for any city or coordinate worldwide.",
    summary:
      "Autonomous delivery drones, outdoor event planners, and travel copilots fail when they only inspect rain. WeatherPulse combines PM2.5 particulate concentration, US EPA AQI tiers, and peak UV index into deterministic health and operational flags.",
    faqs: [
      {
        q: "What pollutants are returned by /api/weather/air-quality?",
        a: "The endpoint returns US AQI, European AQI, PM2.5, PM10, Ozone (O3), Nitrogen Dioxide (NO2), Carbon Monoxide (CO), UV index, and a structured EPA risk tier.",
      },
      {
        q: "Can agents query by city name instead of latitude and longitude?",
        a: "Yes. Pass any city slug or global city name like city=Tokyo or city=Austin, or pass exact lat and lon coordinates.",
      },
    ],
  },
  {
    slug: "deterministic-trip-weather-risk-scoring",
    title: "How to Score Travel & Flight Weather Risk (0-100) Without LLM Hallucinations",
    description:
      "Compute deterministic 0-100 travel, logistics, and outdoor disruption scores using wind gusts, precipitation probability, heat/cold stress, AQI, and 1-year historical anomalies.",
    summary:
      "Asking an LLM to guess weather risk from raw hourly arrays wastes tokens and produces inconsistent thresholds. WeatherPulse scores wind gusts, storm WMO codes, precipitation volume, extreme temperatures, and AQI into a reproducible 0-100 score with SHA-256 auditReceipt.",
    faqs: [
      {
        q: "What factors drive the 0-100 weatherRiskScore?",
        a: "The score sums weighted deterministic penalties for wind gusts (km/h), heavy precipitation or storm WMO codes, extreme heat/cold apparent temperature, US AQI pollution, and extreme UV index.",
      },
      {
        q: "Does trip-risk include historical climate comparison?",
        a: "Yes. WeatherPulse queries the Open-Meteo archive API for the same calendar day one year prior to report temperature anomaly vs last year.",
      },
    ],
  },
  {
    slug: "open-meteo-wmo-weather-codes-reference",
    title: "WMO Weather Interpretation Codes (0-99) Reference for Autonomous Agents",
    description:
      "Complete mapping of WMO 4677 weather codes from clear sky (0) and fog (45) to freezing rain (66-67) and severe hail thunderstorms (96-99).",
    summary:
      "Open-Meteo returns numeric WMO weather_code integers rather than ambiguous prose strings. Mapping codes 0-99 into human-readable conditions and severity tiers ensures consistent agent routing.",
    faqs: [
      {
        q: "Which WMO codes indicate thunderstorm or severe precipitation?",
        a: "Codes 95, 96, and 99 indicate thunderstorms (with 96/99 indicating hail), while 65, 67, 75, and 82 indicate heavy rain, freezing rain, heavy snow, or violent rain showers.",
      },
      {
        q: "Does WeatherPulse include WMO code descriptions automatically?",
        a: "Yes. Every current condition and daily forecast row includes both the numeric wmoCode and its normalized condition label.",
      },
    ],
  },
  {
    slug: "x402-micropayments-vs-monthly-weather-saas",
    title: "x402 Base USDC Pay-Per-Call vs $49/mo Weather API Subscriptions",
    description:
      "Break-even math showing why low-to-medium volume AI agents save 90%+ using $0.002 Base USDC x402 weather endpoints instead of fixed SaaS tiers.",
    summary:
      "An agent running 1,500 weather checks per month pays $3.00 via WeatherPulse x402 versus $49-$99/mo on legacy weather API tiers—eliminating idle seat waste, API key rotation, and credit-card KYC.",
    faqs: [
      {
        q: "At what monthly call volume does x402 beat a $49/mo weather subscription?",
        a: "At $0.002 per forecast call, 24,500 calls equal $49. Below 24,500 monthly queries, pay-per-call x402 saves up to 94% immediately.",
      },
      {
        q: "Can teams self-host WeatherPulse without x402 fees?",
        a: "Yes. Unlock the $19 WeatherPulse Climate Ops Kit ZIP using 5-chain USDC/USDT or PayPal to deploy the zero-dependency Open-Meteo client and MCP bridge internally.",
      },
    ],
  },
];
