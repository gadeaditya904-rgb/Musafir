"""Pydantic schemas for all MUSAFIR endpoints and engines."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# 1. AI Itinerary Generator
# ---------------------------------------------------------------------------

class AIItineraryRequest(BaseModel):
    starting_city: str = Field(..., min_length=1, max_length=120)
    destination: str = Field(..., min_length=1, max_length=120)
    start_date: str = Field(..., min_length=8, max_length=20)
    end_date: str = Field(..., min_length=8, max_length=20)
    travellers: int = Field(default=1, ge=1, le=50)
    total_budget: float = Field(..., gt=0)
    currency: str = Field(default="INR", min_length=3, max_length=6)
    interests: List[str] = Field(default_factory=list)
    travel_style: str = Field(default="balanced", max_length=60)
    preferred_activities: List[str] = Field(default_factory=list)
    dietary_preferences: List[str] = Field(default_factory=list)
    accessibility_requirements: List[str] = Field(default_factory=list)


class AIActivityItem(BaseModel):
    title: str
    description: str = ""
    category: str = "sightseeing"
    start_time: str = "09:00"
    end_time: str = "11:00"
    location: str = ""
    estimated_cost: float = Field(default=0.0, ge=0)
    weather_suitability: str = "Suitable"


class AIItineraryDay(BaseModel):
    day_number: int = Field(..., ge=1)
    travel_date: str
    title: str
    description: str = ""
    activities: List[AIActivityItem] = Field(default_factory=list)


class AIBudgetSummary(BaseModel):
    transport_cost: float = Field(default=0.0, ge=0)
    accommodation_cost: float = Field(default=0.0, ge=0)
    food_cost: float = Field(default=0.0, ge=0)
    activities_cost: float = Field(default=0.0, ge=0)
    other_cost: float = Field(default=0.0, ge=0)
    total_estimated_cost: float = Field(default=0.0, ge=0)
    budget_note: str = ""


class AIItineraryResponse(BaseModel):
    trip_overview: str
    destination_info: str
    days: List[AIItineraryDay] = Field(default_factory=list)
    budget_breakdown: AIBudgetSummary
    travel_recommendations: List[str] = Field(default_factory=list)
    weather_suitability_summary: str = ""
    safety_recommendations: List[str] = Field(default_factory=list)
    disclaimer: str = (
        "All timings, costs, and conditions are AI-generated estimates. "
        "Verify live opening hours, transport availability, and local weather before travel."
    )


# ---------------------------------------------------------------------------
# 2. AI Weather Intelligence
# ---------------------------------------------------------------------------

class AIWeatherActivityInput(BaseModel):
    title: str
    category: str = "outdoor"
    day_number: Optional[int] = None
    travel_date: Optional[str] = None


class AIWeatherAnalyzeRequest(BaseModel):
    trip_id: Optional[str] = None
    destination: str = Field(..., min_length=1, max_length=120)
    travel_date: Optional[str] = None
    activities: List[AIWeatherActivityInput] = Field(default_factory=list)


class AIActivityWeatherEvaluation(BaseModel):
    activity_title: str
    suitability: Literal["Suitable", "Caution", "Not Recommended"]
    reason: str
    weather_risks: List[str] = Field(default_factory=list)
    precautions: List[str] = Field(default_factory=list)
    alternative_activity: Optional[str] = None


class AIWeatherAnalyzeResponse(BaseModel):
    destination: str
    weather_data_available: bool
    actual_weather: Optional[Dict[str, Any]] = None
    weather_summary: str
    evaluations: List[AIActivityWeatherEvaluation] = Field(default_factory=list)
    data_source_note: str


# ---------------------------------------------------------------------------
# 3. AI Weather-Based Automatic Replanning
# ---------------------------------------------------------------------------

class AIReplanRequest(BaseModel):
    trip_id: str = Field(..., min_length=1)
    reason: Optional[str] = None
    destination: Optional[str] = None
    original_days: Optional[List[Dict[str, Any]]] = None
    weather_data: Optional[List[Dict[str, Any]]] = None


class AIItineraryDiffItem(BaseModel):
    day_number: int
    original_activity: str
    revised_activity: str
    change_type: Literal["replaced", "preserved", "modified"]
    reason: str


class AIReplanResponse(BaseModel):
    trip_id: str
    requires_confirmation: bool = True
    weather_summary: str
    original_days: List[Dict[str, Any]] = Field(default_factory=list)
    revised_days: List[AIItineraryDay] = Field(default_factory=list)
    changes: List[AIItineraryDiffItem] = Field(default_factory=list)
    original_estimated_budget: float = 0.0
    revised_estimated_budget: float = 0.0
    budget_difference: float = 0.0


# ---------------------------------------------------------------------------
# 4. What-If Weather Simulation
# ---------------------------------------------------------------------------

SimulationScenario = Literal[
    "heavy_snowfall",
    "blizzard",
    "sudden_temperature_drop",
    "road_closure",
    "rainfall",
    "clear_skies",
]


class AISimulateRequest(BaseModel):
    trip_id: str = Field(..., min_length=1)
    scenario: SimulationScenario
    target_day: Optional[int] = Field(default=None, ge=1, le=60)
    destination: Optional[str] = None
    original_days: Optional[List[Dict[str, Any]]] = None


class AISimulateResponse(BaseModel):
    trip_id: str
    is_hypothetical: bool = True
    label: str = "HYPOTHETICAL SIMULATION — NOT A REAL FORECAST"
    scenario: SimulationScenario
    scenario_description: str
    original_days: List[Dict[str, Any]] = Field(default_factory=list)
    simulated_days: List[AIItineraryDay] = Field(default_factory=list)
    changes: List[AIItineraryDiffItem] = Field(default_factory=list)
    estimated_budget_impact: float = 0.0
    recommendations: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 5. AI Smart Budget Assistant
# ---------------------------------------------------------------------------

class AIBudgetAnalyzeRequest(BaseModel):
    trip_id: Optional[str] = None
    destination: str = Field(..., min_length=1, max_length=120)
    travellers: int = Field(default=1, ge=1, le=50)
    duration_days: int = Field(default=3, ge=1, le=60)
    user_budget: float = Field(..., gt=0)
    currency: str = Field(default="INR", min_length=3, max_length=6)
    planned_activities: List[str] = Field(default_factory=list)
    existing_expenses: Optional[Dict[str, float]] = None


class AIBudgetCategoryItem(BaseModel):
    category: str
    estimated_cost: float = Field(..., ge=0)
    notes: str = ""


class AIBudgetAnalyzeResponse(BaseModel):
    currency: str
    user_budget: float
    total_estimated_expenditure: float
    per_person_cost: float = 0.0
    remaining_budget: float
    is_over_budget: bool
    breakdown: List[AIBudgetCategoryItem] = Field(default_factory=list)
    budget_saving_suggestions: List[str] = Field(default_factory=list)
    expensive_activities: List[str] = Field(default_factory=list)
    affordable_alternatives: List[str] = Field(default_factory=list)
    disclaimer: str = "All figures are estimates unless verified pricing sources are integrated."


# ---------------------------------------------------------------------------
# 6. AI Smart Packing Assistant
# ---------------------------------------------------------------------------

class AIPackingGenerateRequest(BaseModel):
    trip_id: Optional[str] = None
    destination: str = Field(..., min_length=1, max_length=120)
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_days: int = Field(default=3, ge=1, le=60)
    travellers: int = Field(default=1, ge=1, le=50)
    planned_activities: List[str] = Field(default_factory=list)
    weather_conditions: Optional[str] = None


class AIPackingCategory(BaseModel):
    category: str
    items: List[str] = Field(default_factory=list)


class AIPackingGenerateResponse(BaseModel):
    destination: str
    duration_days: int
    categories: List[AIPackingCategory] = Field(default_factory=list)
    packing_tips: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 7. AI Destination Recommendation Engine
# ---------------------------------------------------------------------------

class AIDestinationRecommendRequest(BaseModel):
    preferred_climate: str = Field(default="snowy", max_length=80)
    budget: float = Field(..., gt=0)
    currency: str = Field(default="INR", min_length=3, max_length=6)
    interests: List[str] = Field(default_factory=list)
    duration_days: int = Field(default=4, ge=1, le=60)
    travel_style: str = Field(default="balanced", max_length=60)
    starting_location: str = Field(default="Delhi", max_length=120)


class AIDestinationRecommendation(BaseModel):
    name: str
    country_and_region: str
    why_it_matches: str
    recommended_activities: List[str] = Field(default_factory=list)
    estimated_budget_range: str
    suitable_duration: str
    winter_considerations: List[str] = Field(default_factory=list)


class AIDestinationRecommendResponse(BaseModel):
    recommendations: List[AIDestinationRecommendation] = Field(default_factory=list)
    note: str = "Recommendations are based on general seasonal patterns; verify live snow and road conditions before booking."


# ---------------------------------------------------------------------------
# 8. AI Travel Assistant Chatbot
# ---------------------------------------------------------------------------

class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    trip_id: Optional[str] = None
    trip_context: Optional[Dict[str, Any]] = None


class AIChatAction(BaseModel):
    label: str
    action_type: Literal[
        "generate_itinerary",
        "view_packing_checklist",
        "review_revised_itinerary",
        "save_to_my_trips",
        "analyze_budget",
        "simulate_weather",
    ]
    payload: Dict[str, Any] = Field(default_factory=dict)


class AIChatResponse(BaseModel):
    conversation_id: str
    reply: str
    intent: str
    suggested_actions: List[AIChatAction] = Field(default_factory=list)
    related_trip_id: Optional[str] = None
