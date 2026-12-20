"""Weather service for fetching and persisting trip weather snapshots."""

from typing import Any, Dict, List

from boto3.dynamodb.conditions import Key

from backend.app.core.exceptions import AppError
from backend.app.database.constants import KeyPrefix
from backend.app.database.keys import trip_pk
from backend.app.database.repository import WinterTripRepository
from backend.app.integrations.open_meteo import OpenMeteoClient
from backend.app.schemas.weather import WeatherSnapshotRequest


class WeatherService:
    def __init__(self, repo: WinterTripRepository, weather_client: OpenMeteoClient):
        self.repo = repo
        self.weather_client = weather_client

    def list_weather_for_trip(
        self, trip_id: str, caller_user_id: str
    ) -> List[Dict[str, Any]]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        resp = self.repo.trips_table().query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.WX)
        )
        items = resp.get("Items", [])
        return sorted(items, key=lambda w: w.get("forecast_date", ""))

    def save_weather_snapshot(
        self, trip_id: str, caller_user_id: str, payload: WeatherSnapshotRequest
    ) -> Dict[str, Any]:
        trip = self.repo.authorize_trip_access(trip_id, caller_user_id)

        if payload.fetch_live:
            dest_id = trip.get("destination_id")
            dest = self.repo.get_destination(dest_id) if dest_id else None
            if dest and dest.get("latitude") is not None and dest.get("longitude") is not None:
                lat = float(dest["latitude"])
                lon = float(dest["longitude"])
            else:
                place = (dest or {}).get("destination_name") or trip.get("starting_city")
                coords = self.weather_client.geocode(place)
                lat, lon = coords["latitude"], coords["longitude"]

            live = self.weather_client.fetch_daily_forecast(
                latitude=lat,
                longitude=lon,
                forecast_date=payload.forecast_date,
            )
            return self.repo.save_weather_snapshot(
                trip_id=trip_id,
                forecast_date=live["forecast_date"],
                temperature=live["temperature"],
                feels_like=live["feels_like"],
                precipitation_probability=live["precipitation_probability"],
                wind_speed=live["wind_speed"],
                weather_condition=live["weather_condition"],
                source=live["source"],
                source_ref=live["source_ref"],
                is_decision_snapshot=payload.is_decision_snapshot,
            )

        if (
            payload.temperature is None
            or payload.feels_like is None
            or payload.precipitation_probability is None
            or payload.wind_speed is None
            or not payload.weather_condition
        ):
            raise AppError(
                "Weather fields are required unless fetch_live=true.",
                status_code=400,
            )

        return self.repo.save_weather_snapshot(
            trip_id=trip_id,
            forecast_date=payload.forecast_date,
            temperature=payload.temperature,
            feels_like=payload.feels_like,
            precipitation_probability=payload.precipitation_probability,
            wind_speed=payload.wind_speed,
            weather_condition=payload.weather_condition,
            source=payload.source or "USER_SUBMITTED",
            source_ref=payload.source_ref or "api://manual-snapshot",
            is_decision_snapshot=payload.is_decision_snapshot,
        )
