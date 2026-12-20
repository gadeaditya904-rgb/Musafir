import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation } from 'lucide-react';

// Curated real tourist attractions with exact coordinates (so maps never jump to wrong countries)
const REAL_ATTRACTIONS = {
  goa: [
    { name: 'Panaji Church (Our Lady of Immaculate Conception)', category: 'Heritage', lat: 15.4989, lng: 73.8290 },
    { name: 'Fort Aguada', category: 'Fort & Viewpoint', lat: 15.4926, lng: 73.7736 },
    { name: 'Calangute Beach', category: 'Beach', lat: 15.5439, lng: 73.7553 },
    { name: 'Baga Beach', category: 'Beach & Nightlife', lat: 15.5553, lng: 73.7517 },
    { name: 'Basilica of Bom Jesus (Old Goa)', category: 'UNESCO Heritage', lat: 15.5009, lng: 73.9116 },
  ],
  kochi: [
    { name: 'Fort Kochi Beach', category: 'Beach & Heritage', lat: 9.9660, lng: 76.2425 },
    { name: 'Chinese Fishing Nets', category: 'Landmark', lat: 9.9685, lng: 76.2432 },
    { name: 'Mattancherry Palace', category: 'Museum', lat: 9.9578, lng: 76.2594 },
    { name: 'Jew Town & Paradesi Synagogue', category: 'Culture', lat: 9.9575, lng: 76.2602 },
    { name: 'Marine Drive Kochi', category: 'Promenade', lat: 9.9773, lng: 76.2773 },
  ],
  manali: [
    { name: 'Hadimba Devi Temple', category: 'Temple', lat: 32.2484, lng: 77.1806 },
    { name: 'Old Manali', category: 'Cafés & Culture', lat: 32.2564, lng: 77.1820 },
    { name: 'Mall Road Manali', category: 'Market', lat: 32.2396, lng: 77.1887 },
    { name: 'Solang Valley', category: 'Snow & Adventure', lat: 32.3166, lng: 77.1574 },
    { name: 'Atal Tunnel South Portal', category: 'Landmark', lat: 32.3627, lng: 77.1292 },
  ],
  shimla: [
    { name: 'The Ridge Shimla', category: 'Viewpoint', lat: 31.1048, lng: 77.1734 },
    { name: 'Mall Road Shimla', category: 'Market', lat: 31.1041, lng: 77.1753 },
    { name: 'Jakhoo Temple', category: 'Temple & Views', lat: 31.1008, lng: 77.1845 },
    { name: 'Christ Church', category: 'Heritage', lat: 31.1046, lng: 77.1755 },
    { name: 'Kufri Snow Point', category: 'Snow Adventure', lat: 31.0979, lng: 77.2678 },
  ],
  gulmarg: [
    { name: 'Gulmarg Gondola Base', category: 'Cable Car', lat: 34.0484, lng: 74.3805 },
    { name: 'Apharwat Peak', category: 'Snow & Ski', lat: 34.0229, lng: 74.3652 },
    { name: 'St. Mary’s Church', category: 'Heritage', lat: 34.0462, lng: 74.3895 },
    { name: 'Gulmarg Golf Course', category: 'Scenic', lat: 34.0480, lng: 74.3852 },
  ],
  srinagar: [
    { name: 'Dal Lake (Boulevard Road)', category: 'Lake', lat: 34.1106, lng: 74.8683 },
    { name: 'Shalimar Bagh', category: 'Mughal Garden', lat: 34.1494, lng: 74.8726 },
    { name: 'Nishat Bagh', category: 'Mughal Garden', lat: 34.1243, lng: 74.8794 },
    { name: 'Shankaracharya Temple', category: 'Viewpoint', lat: 34.0793, lng: 74.8434 },
  ],
  munnar: [
    { name: 'Tea Museum Munnar', category: 'Museum', lat: 10.0889, lng: 77.0595 },
    { name: 'Mattupetty Dam', category: 'Scenic', lat: 10.1059, lng: 77.1235 },
    { name: 'Echo Point', category: 'Viewpoint', lat: 10.1306, lng: 77.1636 },
    { name: 'Eravikulam National Park', category: 'Nature', lat: 10.2000, lng: 77.0500 },
  ],
  jaipur: [
    { name: 'Hawa Mahal', category: 'Palace', lat: 26.9239, lng: 75.8267 },
    { name: 'City Palace Jaipur', category: 'Heritage', lat: 26.9258, lng: 75.8237 },
    { name: 'Jantar Mantar', category: 'UNESCO Site', lat: 26.9247, lng: 75.8246 },
    { name: 'Amber Fort', category: 'Fort', lat: 26.9855, lng: 75.8513 },
  ],
  udaipur: [
    { name: 'City Palace Udaipur', category: 'Palace', lat: 24.5764, lng: 73.6835 },
    { name: 'Lake Pichola', category: 'Lake', lat: 24.5720, lng: 73.6790 },
    { name: 'Jagdish Temple', category: 'Temple', lat: 24.5797, lng: 73.6834 },
    { name: 'Fateh Sagar Lake', category: 'Scenic', lat: 24.6003, lng: 73.6736 },
  ],
  paris: [
    { name: 'Eiffel Tower', category: 'Landmark', lat: 48.8584, lng: 2.2945 },
    { name: 'Louvre Museum', category: 'Museum', lat: 48.8606, lng: 2.3376 },
    { name: 'Notre-Dame Cathedral', category: 'Heritage', lat: 48.8530, lng: 2.3499 },
    { name: 'Montmartre (Sacré-Cœur)', category: 'Viewpoint', lat: 48.8867, lng: 2.3431 },
  ],
  tokyo: [
    { name: 'Shibuya Crossing', category: 'Landmark', lat: 35.6595, lng: 139.7004 },
    { name: 'Senso-ji Temple', category: 'Temple', lat: 35.7148, lng: 139.7967 },
    { name: 'Tokyo Tower', category: 'Viewpoint', lat: 35.6586, lng: 139.7454 },
    { name: 'Ueno Park', category: 'Park', lat: 35.7148, lng: 139.7745 },
  ],
  zermatt: [
    { name: 'Zermatt Village', category: 'Hub', lat: 46.0207, lng: 7.7491 },
    { name: 'Gornergrat Railway', category: 'Scenic Rail', lat: 45.9835, lng: 7.7850 },
    { name: 'Matterhorn Glacier Paradise', category: 'Snow Peak', lat: 45.9383, lng: 7.7294 },
  ],
};

function findCuratedAttractions(placeName) {
  const key = String(placeName || '').trim().toLowerCase();
  if (!key) return null;
  if (REAL_ATTRACTIONS[key]) return REAL_ATTRACTIONS[key];
  const matched = Object.keys(REAL_ATTRACTIONS).find((k) => key.includes(k));
  return matched ? REAL_ATTRACTIONS[matched] : null;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function LeafletMap({
  destination = 'Destination',
  countryCode = '',
  center = [20.5937, 78.9629],
  attractions = [],
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [resolvedCenter, setResolvedCenter] = useState(center);

  const curated = useMemo(() => findCuratedAttractions(destination), [destination]);

  useEffect(() => {
    if (curated) return undefined;
    let active = true;
    const place = String(destination || '').trim();
    if (!place || place.toLowerCase() === 'destination') return undefined;

    fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=5&language=en&format=json`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const results = data?.results || [];
        const cc = String(countryCode || '').toUpperCase();
        const match =
          (cc && results.find((r) => String(r.country_code || '').toUpperCase() === cc)) ||
          results.find((r) => String(r.country_code || '').toUpperCase() === 'IN') ||
          results[0];
        if (active && match && Number.isFinite(match.latitude) && Number.isFinite(match.longitude)) {
          setResolvedCenter([Number(match.latitude), Number(match.longitude)]);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [destination, countryCode, curated]);

  const normalizedPoints = useMemo(() => {
    if (Array.isArray(attractions) && attractions.length > 0) {
      return attractions
        .filter((a) => Number.isFinite(Number(a.latitude ?? a.lat)) && Number.isFinite(Number(a.longitude ?? a.lng)))
        .map((a, idx) => ({
          id: a.attraction_id || a.id || `pt_${idx}`,
          name: a.name || a.title || `Stop ${idx + 1}`,
          category: a.category || 'Attraction',
          lat: Number(a.latitude ?? a.lat),
          lng: Number(a.longitude ?? a.lng),
        }));
    }
    if (curated) {
      return curated.map((p, idx) => ({ ...p, id: `cur_${idx}` }));
    }
    const [baseLat, baseLng] = resolvedCenter;
    return [
      { id: 'c1', name: `${destination} Central`, category: 'City Center', lat: baseLat, lng: baseLng },
      { id: 'c2', name: `${destination} Viewpoint`, category: 'Scenic', lat: baseLat + 0.018, lng: baseLng + 0.014 },
      { id: 'c3', name: `${destination} Local Market`, category: 'Culture', lat: baseLat - 0.012, lng: baseLng + 0.02 },
    ];
  }, [attractions, curated, resolvedCenter, destination]);

  const routeSummary = useMemo(() => {
    if (normalizedPoints.length < 2) return { totalKm: '0.0', legs: [] };
    let totalKm = 0;
    const legs = [];
    for (let i = 0; i < normalizedPoints.length - 1; i += 1) {
      const a = normalizedPoints[i];
      const b = normalizedPoints[i + 1];
      const dist = haversineKm(a.lat, a.lng, b.lat, b.lng);
      totalKm += dist;
      legs.push({ from: a.name, to: b.name, km: dist.toFixed(1) });
    }
    return { totalKm: totalKm.toFixed(1), legs };
  }, [normalizedPoints]);

  useEffect(() => {
    if (!containerRef.current || normalizedPoints.length === 0) return undefined;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const first = normalizedPoints[0];
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(
      [first.lat, first.lng],
      12
    );
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const latLngs = normalizedPoints.map((p) => [p.lat, p.lng]);
    normalizedPoints.forEach((p, idx) => {
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 9,
        color: '#0369a1',
        fillColor: '#0ea5e9',
        fillOpacity: 0.95,
        weight: 2.5,
      }).addTo(map);
      marker.bindTooltip(
        `<div style="font-weight:700;font-size:11.5px;color:#0f172a;padding:1px 4px;">${idx + 1}. ${p.name}</div>`,
        { permanent: true, direction: 'top', offset: [0, -10] }
      );
      marker.bindPopup(`<strong>${idx + 1}. ${p.name}</strong><br/><span>${p.category}</span>`);
    });

    if (latLngs.length >= 2) {
      L.polyline(latLngs, { color: '#0284c7', weight: 3.5, dashArray: '7, 7' }).addTo(map);
      map.fitBounds(latLngs, { padding: [42, 42] });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [normalizedPoints]);

  return (
    <div
      style={{
        borderRadius: '20px',
        border: '1px solid rgba(255, 255, 255, 0.7)',
        background: 'rgba(236, 247, 255, 0.88)',
        backdropFilter: 'blur(12px)',
        padding: '20px',
        boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
        marginBottom: '20px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
            }}
          >
            <MapPin size={19} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
              Interactive Route &amp; Attractions Map — {destination}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#475569' }}>
              {curated ? 'Real verified tourist places plotted' : `${normalizedPoints.length} stops plotted`} • Click markers for details
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '999px',
            background: '#e0f2fe',
            border: '1px solid #bae6fd',
            color: '#0369a1',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          <Navigation size={13} />
          <span>Total route: {routeSummary.totalKm} km</span>
        </div>
      </div>

      <div
        ref={containerRef}
        style={{
          height: '340px',
          width: '100%',
          borderRadius: '14px',
          overflow: 'hidden',
          border: '1px solid rgba(148, 163, 184, 0.3)',
          position: 'relative',
          zIndex: 0,
        }}
      />

      {routeSummary.legs.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '10px',
            marginTop: '14px',
          }}
        >
          {routeSummary.legs.map((leg, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.85)',
                border: '1px solid rgba(186, 230, 253, 0.9)',
                fontSize: '12.5px',
                color: '#1e293b',
              }}
            >
              <span style={{ fontWeight: 500 }}>
                {leg.from} → {leg.to}
              </span>
              <span
                style={{
                  flexShrink: 0,
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: '#e0f2fe',
                  color: '#0369a1',
                  fontWeight: 700,
                  fontSize: '11.5px',
                }}
              >
                {leg.km} km
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
