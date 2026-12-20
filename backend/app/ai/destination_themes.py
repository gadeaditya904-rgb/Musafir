"""Destination-specific color palettes and verified photography for brochures."""

from typing import Dict, List
from backend.app.ai.package_schemas import DestinationThemeMedia

# Curated palettes matching the user's brochure design requirements
_DESTINATION_PROFILES: Dict[str, Dict] = {
    "kashmir": {
        "theme_name": "Kashmir Alpine Heritage (Snow White + Mountain Blue + Forest Green)",
        "primary_hex": "#1B4965",      # Mountain Blue
        "secondary_hex": "#1E5631",    # Forest Green
        "accent_hex": "#5FA8D3",       # Glacier Blue
        "surface_hex": "#F8FAFC",      # Snow White
        "text_hex": "#0F172A",
        "hero_image_url": "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=80",  # Dal Lake Srinagar
            "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",  # Gulmarg Snow
            "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",  # Himalayan Valley / Pahalgam
            "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1200&q=80",  # Pine & Snow Ridges / Sonamarg
        ],
    },
    "manali": {
        "theme_name": "Manali Himalayan Frost (Snow White + Ice Blue + Dark Mountain Green)",
        "primary_hex": "#0D3B66",      # Deep Ice Blue
        "secondary_hex": "#1B4332",    # Dark Mountain Green
        "accent_hex": "#38BDF8",       # Ice Blue
        "surface_hex": "#F8FBFF",      # Snow White
        "text_hex": "#0B132B",
        "hero_image_url": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
        ],
    },
    "shimla": {
        "theme_name": "Shimla Deodar Ridge (Snow White + Pine Teal + Slate Blue)",
        "primary_hex": "#134E4A",
        "secondary_hex": "#1E3A5F",
        "accent_hex": "#2DD4BF",
        "surface_hex": "#F7FEFC",
        "text_hex": "#0F172A",
        "hero_image_url": "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
        ],
    },
    "goa": {
        "theme_name": "Goa Coastal Breeze (Ocean Blue + Sand Beige + Tropical Green)",
        "primary_hex": "#0369A1",      # Ocean Blue
        "secondary_hex": "#15803D",    # Tropical Green
        "accent_hex": "#D97706",       # Warm Sand Gold
        "surface_hex": "#FDF8F0",      # Sand Beige
        "text_hex": "#1E293B",
        "hero_image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
        ],
    },
    "rajasthan": {
        "theme_name": "Rajasthan Royal Heritage (Royal Maroon + Golden Beige + Desert Sand)",
        "primary_hex": "#7F1D1D",      # Royal Maroon
        "secondary_hex": "#B45309",    # Golden Amber
        "accent_hex": "#D97706",       # Heritage Gold
        "surface_hex": "#FEF9EF",      # Desert Sand
        "text_hex": "#291812",
        "hero_image_url": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80",
        ],
    },
    "ladakh": {
        "theme_name": "Ladakh High-Altitude Azure (Cobalt Sky + Monastery Ochre + Glacier White)",
        "primary_hex": "#1D4ED8",
        "secondary_hex": "#92400E",
        "accent_hex": "#38BDF8",
        "surface_hex": "#F8FAFC",
        "text_hex": "#0F172A",
        "hero_image_url": "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80",
        ],
    },
    "kerala": {
        "theme_name": "Kerala Backwater Emerald (Emerald Green + Lagoon Teal + Ivory)",
        "primary_hex": "#065F46",
        "secondary_hex": "#0E7490",
        "accent_hex": "#10B981",
        "surface_hex": "#F7FDF9",
        "text_hex": "#06281E",
        "hero_image_url": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=85",
        "gallery_image_urls": [
            "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1200&q=80",
        ],
    },
}

_ALIASES: Dict[str, str] = {
    "srinagar": "kashmir",
    "gulmarg": "kashmir",
    "pahalgam": "kashmir",
    "sonamarg": "kashmir",
    "jammu": "kashmir",
    "kullu": "manali",
    "solang": "manali",
    "rohtang": "manali",
    "kufri": "shimla",
    "jaipur": "rajasthan",
    "udaipur": "rajasthan",
    "jodhpur": "rajasthan",
    "jaisalmer": "rajasthan",
    "leh": "ladakh",
    "munnar": "kerala",
    "alleppey": "kerala",
}


def resolve_destination_theme(destination: str) -> DestinationThemeMedia:
    """Return a destination-specific color palette and curated photo set."""
    norm = (destination or "").strip().lower()
    matched_key = None

    for key in _DESTINATION_PROFILES:
        if key in norm:
            matched_key = key
            break

    if not matched_key:
        for alias, target in _ALIASES.items():
            if alias in norm:
                matched_key = target
                break

    if matched_key:
        return DestinationThemeMedia(**_DESTINATION_PROFILES[matched_key])

    # Default MUSAFIR Alpine Slate & Glacier Blue palette
    return DestinationThemeMedia(
        theme_name="WinterTrip Alpine Signature (Deep Navy + Glacier Blue + Snow White)",
        primary_hex="#0F2C59",
        secondary_hex="#1E4E79",
        accent_hex="#38BDF8",
        surface_hex="#F8FAFC",
        text_hex="#0F172A",
        hero_image_url="https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=85",
        gallery_image_urls=[
            "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=1200&q=80",
        ],
    )
