"""Pydantic schemas for the AI Travel Package Brochure Generator."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class AIPackageGenerateRequest(BaseModel):
    # Step 1: Travel Details
    starting_city: str = Field(..., min_length=1, max_length=120)
    destination: str = Field(..., min_length=1, max_length=120)
    departure_date: str = Field(..., min_length=4, max_length=32)
    return_date: str = Field(..., min_length=4, max_length=32)
    nights: int = Field(..., ge=1, le=30)
    days: int = Field(..., ge=1, le=31)
    adults: int = Field(default=2, ge=1, le=50)
    children: int = Field(default=0, ge=0, le=50)
    total_travellers: int = Field(default=2, ge=1, le=100)

    # Step 2: Package Preferences
    total_budget: float = Field(..., gt=0)
    currency: str = Field(default="INR", min_length=3, max_length=10)
    budget_category: Literal["Budget", "Standard", "Premium", "Luxury"] = "Standard"
    accommodation_type: str = Field(default="Comfortable 3-Star / 4-Star Hotel", max_length=120)
    transportation_type: str = Field(default="Private AC Vehicle / Tempo Traveller", max_length=120)
    food_preferences: str = Field(default="Breakfast & Dinner (MAP)", max_length=120)
    travel_type: Literal["Family", "Friends", "Couple", "Solo", "Group"] = "Family"
    preferred_activities: List[str] = Field(default_factory=list)

    # Step 3: Destination Experiences
    experiences: List[str] = Field(default_factory=list)

    # Step 4: Additional Information
    special_requirements: str = Field(default="", max_length=2000)
    custom_payment_terms: Optional[str] = Field(default=None, max_length=1000)


class PackageOverview(BaseModel):
    package_title: str
    tagline: str
    destination: str
    destination_introduction: str
    duration_label: str
    nights: int
    days: int
    departure_date: str
    return_date: str
    starting_city: str
    adults: int = 2
    children: int = 0
    total_travellers: int = 2
    travel_type: str = "Family"
    budget_category: str = "Standard"
    package_highlights: List[str] = Field(default_factory=list)
    best_experiences: List[str] = Field(default_factory=list)
    best_time_to_visit: str = ""


class AttractionDetail(BaseModel):
    name: str
    description: str
    highlight: str = ""


class DestinationInformation(BaseModel):
    about: str
    famous_attractions: List[AttractionDetail] = Field(default_factory=list)
    popular_activities: List[str] = Field(default_factory=list)
    local_culture: str = ""
    famous_food: List[str] = Field(default_factory=list)
    important_travel_info: List[str] = Field(default_factory=list)
    recommended_places: List[str] = Field(default_factory=list)


class PackageDayPlan(BaseModel):
    day_number: int = Field(..., ge=1)
    date: str = ""
    title: str
    description: str
    morning_activities: List[str] = Field(default_factory=list)
    afternoon_activities: List[str] = Field(default_factory=list)
    evening_activities: List[str] = Field(default_factory=list)
    places_to_visit: List[str] = Field(default_factory=list)
    transportation: str = ""
    meals: str = ""
    accommodation: str = ""
    additional_activity_costs: List[str] = Field(default_factory=list)
    weather_precautions: str = ""
    image_query: str = ""


class CostBreakdownRow(BaseModel):
    item: str
    estimated_cost: float = Field(default=0.0, ge=0)
    notes: str = ""


class PackagePricing(BaseModel):
    currency: str = "INR"
    is_estimated: bool = True
    pricing_disclaimer: str = (
        "All prices shown are AI-estimated indicative rates and are subject to supplier confirmation."
    )
    user_budget: float = 0.0
    total_package_cost: float = 0.0
    cost_per_person: float = 0.0
    double_sharing_price: float = 0.0
    triple_sharing_price: float = 0.0
    group_package_price: Optional[float] = None
    budget_fit_status: str = "Within Budget"
    budget_fit_note: str = ""
    estimates: Dict[str, float] = Field(default_factory=dict)
    cost_breakdown_rows: List[CostBreakdownRow] = Field(default_factory=list)


class PaymentInstallment(BaseModel):
    stage: str
    percentage: float = Field(default=0.0, ge=0, le=100)
    amount: float = Field(default=0.0, ge=0)
    due_timing: str = ""
    notes: str = ""


class PaymentSchedule(BaseModel):
    is_suggested: bool = True
    disclaimer: str = (
        "Suggested payment schedule — indicative only, subject to travel provider confirmation. No payments have been received."
    )
    custom_notes: str = ""
    installments: List[PaymentInstallment] = Field(default_factory=list)


class TermsAndConditions(BaseModel):
    provider_confirmation_note: str = (
        "Terms and conditions are subject to confirmation by the travel provider."
    )
    booking_conditions: List[str] = Field(default_factory=list)
    availability_conditions: List[str] = Field(default_factory=list)
    checkin_checkout_info: List[str] = Field(default_factory=list)
    weather_related_changes: List[str] = Field(default_factory=list)
    transportation_conditions: List[str] = Field(default_factory=list)
    hotel_policies: List[str] = Field(default_factory=list)
    safety_precautions: List[str] = Field(default_factory=list)
    cancellation_policy: List[str] = Field(default_factory=list)
    refund_policy: List[str] = Field(default_factory=list)


class WeatherAndTravelInfo(BaseModel):
    live_forecast_available: bool = False
    live_forecast_summary: str = ""
    live_forecast_data: Optional[Dict[str, Any]] = None
    seasonal_expectations: str = ""
    recommended_clothing: List[str] = Field(default_factory=list)
    packing_checklist: List[str] = Field(default_factory=list)
    travel_precautions: List[str] = Field(default_factory=list)
    bad_weather_alternatives: List[str] = Field(default_factory=list)


class DestinationThemeMedia(BaseModel):
    theme_name: str
    primary_hex: str
    secondary_hex: str
    accent_hex: str
    surface_hex: str
    text_hex: str
    hero_image_url: str
    gallery_image_urls: List[str] = Field(default_factory=list)


class TravelPackageBrochure(BaseModel):
    package_id: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    request_summary: Dict[str, Any] = Field(default_factory=dict)
    overview: PackageOverview
    destination_info: DestinationInformation = Field(
        default_factory=lambda: DestinationInformation(about="")
    )
    itinerary: List[PackageDayPlan] = Field(default_factory=list)
    pricing: PackagePricing = Field(default_factory=PackagePricing)
    payment_schedule: PaymentSchedule = Field(default_factory=PaymentSchedule)
    inclusions: List[str] = Field(default_factory=list)
    exclusions: List[str] = Field(default_factory=list)
    terms_and_conditions: TermsAndConditions = Field(default_factory=TermsAndConditions)
    weather_and_travel_info: WeatherAndTravelInfo = Field(default_factory=WeatherAndTravelInfo)
    theme_and_media: DestinationThemeMedia
