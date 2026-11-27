export const runtime = "nodejs";

const reply = (data, status = 200) => Response.json(data, {
  status,
  headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
});

export async function GET(request) {
  const url = new URL(request.url);
  const latitude = Number(url.searchParams.get("lat"));
  const longitude = Number(url.searchParams.get("lon"));
  const days = Number(url.searchParams.get("days") || 7);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < 20.5 || latitude > 26.7 || longitude < 88 || longitude > 92.7 ||
      ![7, 14].includes(days)) {
    return reply({ code: "invalid" }, 400);
  }

  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset",
    forecast_days: String(days),
    timezone: "Asia/Dhaka",
  }).toString();

  try {
    const response = await fetch(forecastUrl, { signal: request.signal, next: { revalidate: 900 } });
    if (!response.ok) return reply({ code: "unavailable" }, 502);
    const data = await response.json();
    if (!data?.current || !Array.isArray(data?.daily?.time) || !data.daily.time.length) {
      return reply({ code: "unavailable" }, 502);
    }
    return reply({
      timezone: data.timezone,
      current: data.current,
      daily: data.daily,
      source: "Open-Meteo",
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return reply({ code: "unavailable" }, 502);
  }
}
