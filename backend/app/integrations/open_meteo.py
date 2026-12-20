"""Open-Meteo geocoding and weather forecast integration."""

import logging
from typing import Any, Dict, Optional

import httpx

from backend.app.core.config import Settings, get_settings
from backend.app.core.exceptions import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)

_WMO_CODE_MAP = {
    0: "CLEAR_SKY",
    1: "MAINLY_CLEAR",
    2: "PARTLY_CLOUDY",
    3: "OVERCAST",
    45: "FOG",
    48: "RIME_FOG",
    51: "LIGHT_DRIZZLE",
    53: "MODERATE_DRIZZLE",
    55: "DENSE_DRIZZLE",
    61: "LIGHT_RAIN",
    63: "MODERATE_RAIN",
    65: "HEAVY_RAIN",
    71: "LIGHT_SNOW",
    73: "MODERATE_SNOW",
    75: "HEAVY_SNOW",
    77: "SNOW_GRAINS",
    80: "RAIN_SHOWERS",
    85: "SNOW_SHOWERS",
    95: "THUNDERSTORM",
}


class OpenMeteoClient:
    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()

    def geocode(self, place_name: str) -> Dict[str, float]:
        try:
            resp = httpx.get(
                self.settings.OPEN_METEO_GEOCODING_URL,
                params={"name": place_name, "count": 1, "language": "en", "format": "json"},
                timeout=self.settings.OPEN_METEO_TIMEOUT_SECONDS,
            )
            resp.raise_for_status()
            data = resp.json()
        except httpx.HTTPError as exc:
            logger.error("Open-Meteo geocoding failed: %s", exc)
            raise ServiceUnavailableError("Weather geocoding service unavailable.") from exc
            logger.error("Open-Meteo geocoding failed: %s", exc)
            raise ServiceUnavailableError("Weather geocoding service unavailable.") from exc

        results = data.get("results") or []
        if not results:
            raise AppError(f"Could not geocode destination '{place_name}'.", status_code=400)
        top = results[0]
        return {
            "latitude": float(top["latitude"]),
            "longitude": float(top["longitude"]),
        }

    def fetch_daily_forecast(
        self, *, latitude: float, longitude: float, forecast_date: str
    ) -> Dict[str, Any]:
        try:
            resp = httpx.get(
                self.settings.OPEN_METEO_FORECAST_URL,
                params={
                    "latitude": latitude,
                    "longitude": longitude,
                    "daily": "temperature_2m_max,apparent_temperature_max,precipitation_probability_max,wind_speed_10m_max,weather_code",
                    "start_date": forecast_date,
                    "end_date": forecast_date,
                    "timezone": "auto",
                },
                timeout=self.settings.OPEN_METEO_TIMEOUT_SECONDS,
            )
            resp.raise_for_status()
            data = resp.json()
        except httpx.HTTPError as exc:
            logger.error("Open-Meteo geocoding failed: %s", exc)
            raise ServiceUnavailableError("Weather geocoding service unavailable.") from exc
            logger.error("Open-Meteo forecast failed: %s", exc)
            raise ServiceUnavailableError("Weather forecast service unavailable.") from exc

        daily = data.get("daily") or {}
        dates = daily.get("time") or []
        if not dates:
            raise AppError(
                f"No forecast data available for {forecast_date}.",
                status_code=400,
            )

        code = int((daily.get("weather_code") or [0])[0] or 0)
        return {
            "forecast_date": dates[0],
            "temperature": float((daily.get("temperature_2m_max") or [0.0])[0] or 0.0),
            "feels_like": float((daily.get("apparent_temperature_max") or [0.0])[0] or 0.0),
            "precipitation_probability": float(
                (daily.get("precipitation_probability_max") or [0.0])[0] or 0.0
            ),
            "wind_speed": float((daily.get("wind_speed_10m_max") or [0.0])[0] or 0.0),
            "weather_condition": _WMO_CODE_MAP.get(code, "UNKNOWN"),
            "source": "OPEN_METEO",
            "source_ref": f"open-meteo://{latitude},{longitude}/{forecast_date}",
        }

    def fetch_7day_forecast(self, place_name: str) -> Dict[str, Any]:
        coords = self.geocode(place_name)
        try:
            resp = httpx.get(
                self.settings.OPEN_METEO_FORECAST_URL,
                params={
                    "latitude": coords["latitude"],
                    "longitude": coords["longitude"],
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,weather_code",
                    "forecast_days": 7,
                    "timezone": "auto",
                },
                timeout=self.settings.OPEN_METEO_TIMEOUT_SECONDS,
            )
            resp.raise_for_status()
            data = resp.json()
        except httpx.HTTPError as exc:
            logger.error("Open-Meteo 7-day forecast failed: %s", exc)
            raise ServiceUnavailableError("7-day weather forecast service unavailable.") from exc

        daily = data.get("daily") or {}
        dates = daily.get("time") or []
        t_max = daily.get("temperature_2m_max") or []
        t_min = daily.get("temperature_2m_min") or []
        precip = daily.get("precipitation_probability_max") or []
        wind = daily.get("wind_speed_10m_max") or []
        codes = daily.get("weather_code") or []

        days = []
        for idx, d in enumerate(dates):
            code = int(codes[idx]) if idx < len(codes) and codes[idx] is not None else 0
            days.append(
                {
                    "date": d,
                    "temp_max_c": t_max[idx] if idx < len(t_max) else None,
                    "temp_min_c": t_min[idx] if idx < len(t_min) else None,
                    "precipitation_probability": precip[idx] if idx < len(precip) else 0,
                    "wind_speed_kmh": wind[idx] if idx < len(wind) else 0,
                    "weather_code": code,
                    "condition": _WMO_CODE_MAP.get(code, "PARTLY_CLOUDY"),
                }
            )
        return {
            "destination": place_name,
            "latitude": coords["latitude"],
            "longitude": coords["longitude"],
            "days": days,
        }
