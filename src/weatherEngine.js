/**
 * WeatherPulse Core Engine:
 * Zero-API-key Open-Meteo Geocoding + Forecast + Air Quality + 1-Year Historical Anomaly.
 */

import crypto from "node:crypto";
import {
  AIR_QUALITY_API_URL,
  ARCHIVE_API_URL,
  CURATED_CITIES,
  DEFAULT_CITY_SLUG,
  DEFAULT_DAYLIGHT_CITIES,
  FORECAST_API_URL,
  GEOCODE_API_URL,
  WEATHER_USER_AGENT,
} from "./config.js";

const CACHE = new Map();
const CACHE_TTL_MS = 60_000;

const WMO_MAP = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow fall",
  73: "Moderate snow fall",
  75: "Heavy snow fall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

export function describeWmoCode(code) {
  const n = Number(code);
  return WMO_MAP[n] || `Weather code ${Number.isFinite(n) ? n : "unknown"}`;
}

export function classifyUsAqi(aqi) {
  const v = Number(aqi);
  if (!Number.isFinite(v)) return "Unknown";
  if (v <= 50) return "Good";
  if (v <= 100) return "Moderate";
  if (v <= 150) return "Unhealthy for Sensitive Groups";
  if (v <= 200) return "Unhealthy";
  if (v <= 300) return "Very Unhealthy";
  return "Hazardous";
}

function makeAuditReceipt(kind, input, outputSummary) {
  const ts = new Date().toISOString();
  const payload = JSON.stringify({ kind, input, outputSummary, ts });
  const digest = crypto.createHash("sha256").update(payload).digest("hex");
  return {
    algorithm: "sha256",
    timestampUtc: ts,
    digest,
  };
}

async function cachedFetchJson(url, fetchFn = fetch, timeoutMs = 6500) {
  const now = Date.now();
  const hit = CACHE.get(url);
  if (hit && now - hit.ts < CACHE_TTL_MS) {
    return { data: hit.data, cached: true };
  }
  const res = await fetchFn(url, {
    headers: { "User-Agent": WEATHER_USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status} for ${new URL(url).hostname}`);
  }
  const data = await res.json();
  CACHE.set(url, { ts: now, data });
  return { data, cached: false };
}

export function validateForecastParams(params = {}) {
  const days = params.days !== undefined ? Number(params.days) : 5;
  if (!Number.isInteger(days) || days < 1 || days > 7) {
    return { ok: false, error: "days must be an integer between 1 and 7" };
  }
  if (params.lat !== undefined || params.lon !== undefined) {
    const lat = Number(params.lat);
    const lon = Number(params.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return { ok: false, error: "lat must be a number between -90 and 90" };
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      return { ok: false, error: "lon must be a number between -180 and 180" };
    }
  } else if (params.city !== undefined && String(params.city).trim().length < 2) {
    return { ok: false, error: "city must be at least 2 characters" };
  }
  return { ok: true, days };
}

export function validateAirQualityParams(params = {}) {
  const days = params.days !== undefined ? Number(params.days) : 3;
  if (!Number.isInteger(days) || days < 1 || days > 5) {
    return { ok: false, error: "days must be an integer between 1 and 5" };
  }
  if (params.lat !== undefined || params.lon !== undefined) {
    const lat = Number(params.lat);
    const lon = Number(params.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      return { ok: false, error: "lat (-90..90) and lon (-180..180) must both be valid numbers" };
    }
  } else if (params.city !== undefined && String(params.city).trim().length < 2) {
    return { ok: false, error: "city must be at least 2 characters" };
  }
  return { ok: true, days };
}

export async function resolveLocationTarget(params = {}, fetchFn = fetch) {
  if (params.lat !== undefined && params.lon !== undefined) {
    const lat = Number(params.lat);
    const lon = Number(params.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      return { ok: false, error: "Invalid lat/lon coordinates" };
    }
    return {
      ok: true,
      slug: "custom",
      name: params.city ? String(params.city).trim() : `(${lat.toFixed(4)}, ${lon.toFixed(4)})`,
      country: "CUSTOM",
      lat,
      lon,
      timezone: "auto",
      source: "coordinates",
    };
  }

  const rawCity = String(params.city || DEFAULT_CITY_SLUG).trim();
  const slug = rawCity.toLowerCase().replace(/\s+/g, "-");
  if (CURATED_CITIES[slug]) {
    const c = CURATED_CITIES[slug];
    return { ok: true, slug, ...c, source: "curated" };
  }

  const geoUrl = `${GEOCODE_API_URL}?name=${encodeURIComponent(rawCity)}&count=1&language=en&format=json`;
  const { data } = await cachedFetchJson(geoUrl, fetchFn);
  const first = data?.results?.[0];
  if (!first) {
    return { ok: false, error: `City not found via Open-Meteo geocoding: ${rawCity}` };
  }
  return {
    ok: true,
    slug: rawCity.toLowerCase(),
    name: first.name,
    country: first.country_code || first.country || "",
    lat: Number(first.latitude),
    lon: Number(first.longitude),
    timezone: first.timezone || "auto",
    source: "open-meteo-geocoding",
  };
}

export function normalizeForecastPayload(raw, location, days = 5) {
  const cur = raw?.current || {};
  const daily = raw?.daily || {};
  const times = Array.isArray(daily.time) ? daily.time : [];
  const forecastDays = [];
  for (let i = 0; i < Math.min(days, times.length); i++) {
    const code = Number(daily.weather_code?.[i] ?? 0);
    forecastDays.push({
      date: times[i],
      wmoCode: code,
      condition: describeWmoCode(code),
      tempMaxC: daily.temperature_2m_max?.[i] ?? null,
      tempMinC: daily.temperature_2m_min?.[i] ?? null,
      precipSumMm: daily.precipitation_sum?.[i] ?? 0,
      precipProbMaxPct: daily.precipitation_probability_max?.[i] ?? 0,
      windSpeedMaxKmh: daily.wind_speed_10m_max?.[i] ?? 0,
      windGustsMaxKmh: daily.wind_gusts_10m_max?.[i] ?? 0,
      uvIndexMax: daily.uv_index_max?.[i] ?? null,
    });
  }

  const currentCode = Number(cur.weather_code ?? 0);
  return {
    location: {
      name: location.name,
      country: location.country,
      lat: Number((raw?.latitude ?? location.lat).toFixed(4)),
      lon: Number((raw?.longitude ?? location.lon).toFixed(4)),
      timezone: raw?.timezone || location.timezone || "UTC",
      elevationM: raw?.elevation ?? null,
      source: location.source,
    },
    current: {
      time: cur.time || new Date().toISOString(),
      wmoCode: currentCode,
      condition: describeWmoCode(currentCode),
      tempC: cur.temperature_2m ?? null,
      feelsLikeC: cur.apparent_temperature ?? null,
      humidityPct: cur.relative_humidity_2m ?? null,
      precipMm: cur.precipitation ?? 0,
      windSpeedKmh: cur.wind_speed_10m ?? 0,
      windGustsKmh: cur.wind_gusts_10m ?? 0,
    },
    daily: forecastDays,
  };
}

export function normalizeAirQualityPayload(raw, location) {
  const cur = raw?.current || {};
  const hourly = raw?.hourly || {};
  const aqiVals = Array.isArray(hourly.us_aqi) ? hourly.us_aqi.filter((v) => typeof v === "number") : [];
  const uvVals = Array.isArray(hourly.uv_index) ? hourly.uv_index.filter((v) => typeof v === "number") : [];
  const peakAqi24h = aqiVals.length ? Math.max(...aqiVals.slice(0, 24)) : cur.us_aqi ?? null;
  const peakUv24h = uvVals.length ? Math.max(...uvVals.slice(0, 24)) : cur.uv_index ?? null;
  const usAqi = cur.us_aqi ?? null;

  return {
    location: {
      name: location.name,
      country: location.country,
      lat: Number((raw?.latitude ?? location.lat).toFixed(4)),
      lon: Number((raw?.longitude ?? location.lon).toFixed(4)),
      timezone: raw?.timezone || location.timezone || "UTC",
    },
    airQuality: {
      time: cur.time || new Date().toISOString(),
      usAqi,
      epaCategory: classifyUsAqi(usAqi),
      europeanAqi: cur.european_aqi ?? null,
      pm25UgM3: cur.pm2_5 ?? null,
      pm10UgM3: cur.pm10 ?? null,
      ozoneUgM3: cur.ozone ?? null,
      no2UgM3: cur.nitrogen_dioxide ?? null,
      coUgM3: cur.carbon_monoxide ?? null,
      uvIndexNow: cur.uv_index ?? null,
      peakUsAqi24h: peakAqi24h,
      peakUv24h: peakUv24h,
    },
  };
}

export function computeTripWeatherRisk({ forecast, airQuality, priorYearDaily = null }) {
  const cur = forecast.current || {};
  const day0 = forecast.daily?.[0] || {};
  const aq = airQuality?.airQuality || {};

  const maxWindGust = Math.max(Number(cur.windGustsKmh || 0), Number(day0.windGustsMaxKmh || 0));
  const precipMm = Math.max(Number(cur.precipMm || 0), Number(day0.precipSumMm || 0));
  const precipProb = Number(day0.precipProbMaxPct || 0);
  const wmo = Number(day0.wmoCode ?? cur.wmoCode ?? 0);
  const tempC = Number(cur.feelsLikeC ?? cur.tempC ?? 20);
  const usAqi = Number(aq.usAqi ?? 35);
  const uvMax = Number(day0.uvIndexMax ?? aq.peakUv24h ?? 3);

  const windGustRisk = maxWindGust >= 80 ? 35 : maxWindGust >= 55 ? 22 : maxWindGust >= 38 ? 12 : 0;
  const stormBonus = [65, 67, 75, 82, 95, 96, 99].includes(wmo) ? 25 : [63, 73, 81].includes(wmo) ? 12 : 0;
  const precipRisk = Math.min(30, stormBonus + (precipMm >= 25 ? 18 : precipMm >= 8 ? 10 : 0) + (precipProb >= 75 ? 6 : 0));
  const heatColdStress = tempC >= 38 || tempC <= -10 ? 18 : tempC >= 33 || tempC <= 0 ? 10 : 0;
  const aqiPenalty = usAqi >= 200 ? 25 : usAqi >= 151 ? 16 : usAqi >= 101 ? 9 : 0;
  const uvPenalty = uvMax >= 10 ? 8 : uvMax >= 8 ? 4 : 0;

  const weatherRiskScore = Math.min(100, windGustRisk + precipRisk + heatColdStress + aqiPenalty + uvPenalty);
  const riskTier =
    weatherRiskScore >= 70
      ? "CRITICAL"
      : weatherRiskScore >= 45
      ? "HIGH"
      : weatherRiskScore >= 20
      ? "MODERATE"
      : "LOW";

  let climateAnomaly = null;
  if (priorYearDaily && typeof priorYearDaily.tempMaxC === "number" && typeof day0.tempMaxC === "number") {
    const deltaC = Number((day0.tempMaxC - priorYearDaily.tempMaxC).toFixed(1));
    climateAnomaly = {
      referenceDate: priorYearDaily.date,
      priorYearMaxC: priorYearDaily.tempMaxC,
      priorYearMinC: priorYearDaily.tempMinC,
      todayMaxC: day0.tempMaxC,
      deltaMaxC: deltaC,
      signal: Math.abs(deltaC) >= 5 ? (deltaC > 0 ? "UNUSUALLY_WARM" : "UNUSUALLY_COLD") : "NEAR_BASELINE",
    };
  }

  return {
    weatherRiskScore,
    riskTier,
    components: {
      windGustRisk,
      precipRisk,
      heatColdStress,
      aqiPenalty,
      uvPenalty,
    },
    climateAnomaly,
    advisory:
      riskTier === "CRITICAL"
        ? "High disruption risk for flights, outdoor events, and last-mile logistics."
        : riskTier === "HIGH"
        ? "Elevated weather or air-quality stress; build schedule buffer or indoor fallback."
        : riskTier === "MODERATE"
        ? "Manageable weather friction; monitor wind gusts, UV, or precipitation windows."
        : "Favorable operating and travel conditions across forecast and air quality feeds.",
  };
}

export async function runWeatherForecast(params = {}, fetchFn = fetch) {
  const chk = validateForecastParams(params);
  if (!chk.ok) throw new Error(chk.error);
  const loc = await resolveLocationTarget(params, fetchFn);
  if (!loc.ok) throw new Error(loc.error);

  const url =
    `${FORECAST_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max` +
    `&timezone=auto&forecast_days=${chk.days}`;
  const { data, cached } = await cachedFetchJson(url, fetchFn);
  const normalized = normalizeForecastPayload(data, loc, chk.days);
  return {
    ok: true,
    mode: "forecast",
    cached,
    provider: "Open-Meteo Forecast API (zero-key)",
    ...normalized,
    auditReceipt: makeAuditReceipt("forecast", { city: loc.name, days: chk.days }, normalized.current),
  };
}

export async function runAirQuality(params = {}, fetchFn = fetch) {
  const chk = validateAirQualityParams(params);
  if (!chk.ok) throw new Error(chk.error);
  const loc = await resolveLocationTarget(params, fetchFn);
  if (!loc.ok) throw new Error(loc.error);

  const url =
    `${AIR_QUALITY_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,uv_index` +
    `&hourly=us_aqi,pm2_5,uv_index&timezone=auto&forecast_days=${chk.days}`;
  const { data, cached } = await cachedFetchJson(url, fetchFn);
  const normalized = normalizeAirQualityPayload(data, loc);
  return {
    ok: true,
    mode: "air-quality",
    cached,
    provider: "Open-Meteo Air Quality API (zero-key)",
    ...normalized,
    auditReceipt: makeAuditReceipt("air-quality", { city: loc.name, days: chk.days }, normalized.airQuality),
  };
}

function getOneYearAgoIsoDate() {
  const d = new Date(Date.now() - 365 * 86400e3);
  return d.toISOString().slice(0, 10);
}

export async function runTripWeatherRisk(params = {}, fetchFn = fetch) {
  const chk = validateForecastParams({ ...params, days: params.days ?? 3 });
  if (!chk.ok) throw new Error(chk.error);
  const loc = await resolveLocationTarget(params, fetchFn);
  if (!loc.ok) throw new Error(loc.error);

  const forecastUrl =
    `${FORECAST_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max` +
    `&timezone=auto&forecast_days=${chk.days}`;
  const aqUrl =
    `${AIR_QUALITY_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,uv_index` +
    `&hourly=us_aqi,pm2_5,uv_index&timezone=auto&forecast_days=1`;
  const refDate = getOneYearAgoIsoDate();
  const archiveUrl =
    `${ARCHIVE_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
    `&start_date=${refDate}&end_date=${refDate}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;

  const [fRes, aqRes, arcRes] = await Promise.all([
    cachedFetchJson(forecastUrl, fetchFn),
    cachedFetchJson(aqUrl, fetchFn),
    cachedFetchJson(archiveUrl, fetchFn).catch(() => null),
  ]);

  const forecast = normalizeForecastPayload(fRes.data, loc, chk.days);
  const airQuality = normalizeAirQualityPayload(aqRes.data, loc);
  const priorDaily = arcRes?.data?.daily?.time?.[0]
    ? {
        date: arcRes.data.daily.time[0],
        tempMaxC: arcRes.data.daily.temperature_2m_max?.[0] ?? null,
        tempMinC: arcRes.data.daily.temperature_2m_min?.[0] ?? null,
      }
    : null;

  const risk = computeTripWeatherRisk({ forecast, airQuality, priorYearDaily: priorDaily });
  return {
    ok: true,
    mode: "trip-risk",
    provider: "Open-Meteo Forecast + Air Quality + Historical Archive (zero-key)",
    location: forecast.location,
    current: forecast.current,
    airQuality: airQuality.airQuality,
    daily: forecast.daily,
    ...risk,
    auditReceipt: makeAuditReceipt("trip-risk", { city: loc.name, days: chk.days }, { score: risk.weatherRiskScore, tier: risk.riskTier }),
  };
}

export function getSampleForecast() {
  return {
    ok: true,
    mode: "forecast",
    sample: true,
    provider: "Open-Meteo Forecast API (calibrated sample)",
    location: { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo", elevationM: 40, source: "curated" },
    current: {
      time: "2026-12-17T09:00",
      wmoCode: 1,
      condition: "Mainly clear",
      tempC: 11.4,
      feelsLikeC: 9.2,
      humidityPct: 54,
      precipMm: 0,
      windSpeedKmh: 12.6,
      windGustsKmh: 22.0,
    },
    daily: [
      { date: "2026-12-17", wmoCode: 1, condition: "Mainly clear", tempMaxC: 13.8, tempMinC: 4.9, precipSumMm: 0, precipProbMaxPct: 5, windSpeedMaxKmh: 16.2, windGustsMaxKmh: 28.4, uvIndexMax: 3.1 },
      { date: "2026-12-18", wmoCode: 2, condition: "Partly cloudy", tempMaxC: 12.9, tempMinC: 5.4, precipSumMm: 0.4, precipProbMaxPct: 20, windSpeedMaxKmh: 14.5, windGustsMaxKmh: 24.1, uvIndexMax: 2.8 },
    ],
    auditReceipt: makeAuditReceipt("forecast-sample", { city: "Tokyo" }, { wmoCode: 1, tempC: 11.4 }),
  };
}

export function getSampleAirQuality() {
  return {
    ok: true,
    mode: "air-quality",
    sample: true,
    provider: "Open-Meteo Air Quality API (calibrated sample)",
    location: { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo" },
    airQuality: {
      time: "2026-12-17T09:00",
      usAqi: 34,
      epaCategory: "Good",
      europeanAqi: 26,
      pm25UgM3: 8.2,
      pm10UgM3: 14.1,
      ozoneUgM3: 52.0,
      no2UgM3: 19.4,
      coUgM3: 240.0,
      uvIndexNow: 2.4,
      peakUsAqi24h: 41,
      peakUv24h: 3.1,
    },
    auditReceipt: makeAuditReceipt("air-quality-sample", { city: "Tokyo" }, { usAqi: 34 }),
  };
}

export function getSampleTripRisk() {
  const f = getSampleForecast();
  const aq = getSampleAirQuality();
  const risk = computeTripWeatherRisk({
    forecast: f,
    airQuality: aq,
    priorYearDaily: { date: "2025-12-17", tempMaxC: 12.6, tempMinC: 4.1 },
  });
  return {
    ok: true,
    mode: "trip-risk",
    sample: true,
    provider: "Open-Meteo Forecast + Air Quality + Historical Archive (calibrated sample)",
    location: f.location,
    current: f.current,
    airQuality: aq.airQuality,
    daily: f.daily,
    ...risk,
    auditReceipt: makeAuditReceipt("trip-risk-sample", { city: "Tokyo" }, { score: risk.weatherRiskScore }),
  };
}

function localIsoToUtcIso(localIso, utcOffsetSeconds = 0) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(localIso || ""));
  if (!m) return String(localIso || "");
  const utcMs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])) -
    Number(utcOffsetSeconds || 0) * 1000;
  return new Date(utcMs).toISOString().slice(0, 16) + "Z";
}

export function validateDaylightWindowsParams(params = {}) {
  const includeHourly = params.includeHourly !== false && params.includeHourly !== "false";
  if (params.cities === undefined || params.cities === null || String(params.cities).trim() === "") {
    return { ok: true, cities: [...DEFAULT_DAYLIGHT_CITIES], includeHourly };
  }
  const rawList = Array.isArray(params.cities)
    ? params.cities.map((c) => String(c).trim())
    : String(params.cities)
        .split(",")
        .map((c) => c.trim());
  const cities = rawList.filter(Boolean);
  if (cities.length === 0) {
    return { ok: false, error: "cities must contain at least 1 city when provided" };
  }
  if (cities.length > 12) {
    return { ok: false, error: "cities supports at most 12 cities per call" };
  }
  for (const c of cities) {
    if (c.length < 2) return { ok: false, error: `Invalid city name: ${c}` };
  }
  return { ok: true, cities, includeHourly };
}

export function findBestDaylightPair(hours = []) {
  let best = null;
  for (let i = 0; i < hours.length - 1; i++) {
    const a = hours[i];
    const b = hours[i + 1];
    if (!a?.isDaylight || !b?.isDaylight) continue;
    const pA = Number(a.precipProbPct ?? 100);
    const pB = Number(b.precipProbPct ?? 100);
    const peak = Math.max(pA, pB);
    const avg = Number(((pA + pB) / 2).toFixed(1));
    if (
      !best ||
      peak < best.peakPrecipProbPct ||
      (peak === best.peakPrecipProbPct && avg < best.avgPrecipProbPct)
    ) {
      best = {
        startUtc: a.utcTime,
        endUtc: b.utcTime,
        startLocal: a.localTime,
        endLocal: b.localTime,
        peakPrecipProbPct: peak,
        avgPrecipProbPct: avg,
        avgTempC: Number((((a.tempC ?? 0) + (b.tempC ?? 0)) / 2).toFixed(1)),
        avgTempF: Number((((a.tempF ?? 32) + (b.tempF ?? 32)) / 2).toFixed(1)),
        maxWindSpeedKmh: Number(Math.max(a.windSpeedKmh ?? 0, b.windSpeedKmh ?? 0).toFixed(1)),
        conditions: [a.condition, b.condition],
      };
    }
  }
  return best;
}

export function normalizeDaylightCityPayload(raw, location, includeHourly = true) {
  const hourlyRaw = raw?.hourly || {};
  const times = Array.isArray(hourlyRaw.time) ? hourlyRaw.time.slice(0, 48) : [];
  const offsetSec = Number(raw?.utc_offset_seconds || 0);
  const hours = times.map((localTime, i) => {
    const tempC = hourlyRaw.temperature_2m?.[i] ?? null;
    const tempF = typeof tempC === "number" ? Number((tempC * 9 / 5 + 32).toFixed(1)) : null;
    const code = Number(hourlyRaw.weather_code?.[i] ?? 0);
    return {
      utcTime: localIsoToUtcIso(localTime, offsetSec),
      localTime,
      tempC,
      tempF,
      precipProbPct: Number(hourlyRaw.precipitation_probability?.[i] ?? 0),
      windSpeedKmh: Number(hourlyRaw.wind_speed_10m?.[i] ?? 0),
      wmoCode: code,
      condition: describeWmoCode(code),
      isDaylight: Number(hourlyRaw.is_day?.[i] ?? 0) === 1,
    };
  });

  const block1 = hours.slice(0, 24);
  const block2 = hours.slice(24, 48);
  return {
    location: {
      name: location.name,
      country: location.country,
      lat: Number((raw?.latitude ?? location.lat).toFixed(4)),
      lon: Number((raw?.longitude ?? location.lon).toFixed(4)),
      timezone: raw?.timezone || location.timezone || "UTC",
      utcOffsetSeconds: offsetSec,
    },
    hourlyPointsCount: hours.length,
    bestDaylightPairs: {
      block_1_0_24h: findBestDaylightPair(block1),
      block_2_24_48h: findBestDaylightPair(block2),
    },
    ...(includeHourly ? { hourly: hours } : {}),
  };
}

export async function runDaylightWindows(params = {}, fetchFn = fetch) {
  const chk = validateDaylightWindowsParams(params);
  if (!chk.ok) throw new Error(chk.error);

  const locs = await Promise.all(
    chk.cities.map(async (city) => {
      const loc = await resolveLocationTarget({ city }, fetchFn);
      if (!loc.ok) throw new Error(loc.error);
      return loc;
    })
  );

  const results = await Promise.all(
    locs.map(async (loc) => {
      const url =
        `${FORECAST_API_URL}?latitude=${loc.lat}&longitude=${loc.lon}` +
        `&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day` +
        `&timezone=auto&forecast_days=2`;
      const { data } = await cachedFetchJson(url, fetchFn);
      return normalizeDaylightCityPayload(data, loc, chk.includeHourly);
    })
  );

  const totalHourlyPoints = results.reduce((sum, c) => sum + c.hourlyPointsCount, 0);
  const ranked = results
    .filter((c) => c.bestDaylightPairs.block_1_0_24h)
    .sort(
      (a, b) =>
        a.bestDaylightPairs.block_1_0_24h.peakPrecipProbPct -
        b.bestDaylightPairs.block_1_0_24h.peakPrecipProbPct
    );
  const bestOverallCity = ranked[0]
    ? {
        city: ranked[0].location.name,
        block_1_0_24h: ranked[0].bestDaylightPairs.block_1_0_24h,
      }
    : null;

  return {
    ok: true,
    mode: "daylight-windows",
    provider: "Open-Meteo Hourly Forecast API (zero-key, 48h multi-city daylight optimizer)",
    cityCount: results.length,
    totalHourlyPoints,
    bestOverallCity,
    cities: results,
    auditReceipt: makeAuditReceipt(
      "daylight-windows",
      { cities: chk.cities, includeHourly: chk.includeHourly },
      { cityCount: results.length, totalHourlyPoints, bestCity: bestOverallCity?.city || null }
    ),
  };
}

export function getSampleDaylightWindows() {
  const sampleCities = [
    { name: "New York", tz: "America/New_York", peak1: 5, peak2: 10, tempC: 6.2 },
    { name: "Chicago", tz: "America/Chicago", peak1: 10, peak2: 15, tempC: 2.8 },
    { name: "Los Angeles", tz: "America/Los_Angeles", peak1: 0, peak2: 0, tempC: 19.4 },
    { name: "Seattle", tz: "America/Los_Angeles", peak1: 20, peak2: 25, tempC: 8.1 },
    { name: "Miami", tz: "America/New_York", peak1: 5, peak2: 5, tempC: 24.5 },
    { name: "Atlanta", tz: "America/New_York", peak1: 10, peak2: 10, tempC: 12.0 },
    { name: "Denver", tz: "America/Denver", peak1: 0, peak2: 5, tempC: 5.5 },
    { name: "Dallas", tz: "America/Chicago", peak1: 5, peak2: 5, tempC: 14.8 },
  ];
  const cities = sampleCities.map((c) => ({
    location: { name: c.name, country: "US", timezone: c.tz },
    hourlyPointsCount: 48,
    bestDaylightPairs: {
      block_1_0_24h: {
        startUtc: "2026-12-23T16:00Z",
        endUtc: "2026-12-23T17:00Z",
        startLocal: "2026-12-23T11:00",
        endLocal: "2026-12-23T12:00",
        peakPrecipProbPct: c.peak1,
        avgPrecipProbPct: c.peak1,
        avgTempC: c.tempC,
        avgTempF: Number((c.tempC * 9 / 5 + 32).toFixed(1)),
      },
      block_2_24_48h: {
        startUtc: "2026-12-24T16:00Z",
        endUtc: "2026-12-24T17:00Z",
        startLocal: "2026-12-24T11:00",
        endLocal: "2026-12-24T12:00",
        peakPrecipProbPct: c.peak2,
        avgPrecipProbPct: c.peak2,
        avgTempC: c.tempC,
        avgTempF: Number((c.tempC * 9 / 5 + 32).toFixed(1)),
      },
    },
  }));
  return {
    ok: true,
    mode: "daylight-windows",
    sample: true,
    provider: "Open-Meteo Hourly Forecast API (calibrated sample)",
    cityCount: 8,
    totalHourlyPoints: 384,
    bestOverallCity: { city: "Los Angeles", block_1_0_24h: cities[2].bestDaylightPairs.block_1_0_24h },
    cities,
    auditReceipt: makeAuditReceipt("daylight-windows-sample", { cityCount: 8 }, { totalHourlyPoints: 384 }),
  };
}
