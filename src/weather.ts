// Today's forecast for the user's chosen city, from Open-Meteo (free, no API key).
// Only the typed city name (to look it up) and its coordinates (for the forecast) are sent.
import type { Settings } from './storage';

export type City = NonNullable<Settings['city']>;
export type Weather = { highC: number; lowC: number };

/** Looks up a city by name. Returns null if nothing matched or the request failed. */
export async function findCity(name: string): Promise<City | null> {
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(name.trim())}`,
    );
    if (!res.ok) return null;
    const hit = (await res.json())?.results?.[0];
    if (!hit) return null;
    return { name: String(hit.name).toLowerCase(), lat: hit.latitude, lon: hit.longitude };
  } catch {
    return null;
  }
}

const cache = new Map<string, Weather>();

/** Today's high/low in °C, cached for the day. Null when offline or the service fails. */
export async function todaysWeather(city: City): Promise<Weather | null> {
  const key = `${city.lat},${city.lon},${new Date().toDateString()}`;
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`,
    );
    if (!res.ok) return null;
    const daily = (await res.json())?.daily;
    const highC = daily?.temperature_2m_max?.[0];
    const lowC = daily?.temperature_2m_min?.[0];
    if (typeof highC !== 'number' || typeof lowC !== 'number') return null;
    const w = { highC, lowC };
    cache.set(key, w);
    return w;
  } catch {
    return null;
  }
}

/** °C → rounded °F for display. */
export const toF = (c: number) => Math.round((c * 9) / 5 + 32);
