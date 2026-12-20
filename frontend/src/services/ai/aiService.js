import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, simulateDelay } from '../../data/mock/mockStore';

function formatMonth(m) {
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][(Number(m) || 1) - 1] || 'Dec';
}

function detectDestination(lowerMsg, destinations, tripContext) {
  const found = destinations.find((d) =>
    lowerMsg.includes(d.destination_name.toLowerCase())
  );
  if (found) return found;
  if (tripContext?.destination) {
    const fromCtx = destinations.find(
      (d) => d.destination_name.toLowerCase() === String(tripContext.destination).toLowerCase()
    );
    if (fromCtx) return fromCtx;
  }
  return null;
}

function buildLocalChatReply(payload = {}) {
  const message = String(payload.message || '').trim();
  const lower = message.toLowerCase();
  const conversationId = payload.conversation_id || `local_${Date.now()}`;
  const tripCtx = payload.trip_context || null;

  let destinations = [];
  try {
    destinations = getMockDb()?.destinations || [];
  } catch {
    destinations = [];
  }

  const matchedDest = detectDestination(lower, destinations, tripCtx);
  const destName = matchedDest?.destination_name || tripCtx?.destination || 'your winter destination';
  const userName = payload.user_name ? ` ${payload.user_name.split(' ')[0]}` : '';

  // 0. Greeting
  if (/^(hi|hello|hey|namaste|hii+|hola)\b/.test(lower)) {
    return {
      conversation_id: conversationId,
      reply: `Hi${userName}! Where are you thinking of travelling this winter?\n\nTell me your:\n• Destination (any city or hill station)\n• Travel dates & number of days\n• Approximate budget\n\nI can build a day-by-day itinerary, check weather suitability, or suggest packing & budget tips!`,
      suggested_actions: [
        { label: 'Suggest Destinations', action_type: 'generate_itinerary' },
        { label: 'Plan My Trip', action_type: 'generate_itinerary' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 1. Packing & gear
  if (/(pack|gear|cloth|layer|jacket|boot|checklist|wear|bring)/.test(lower)) {
    const minTemp = matchedDest?.temperature_range?.min_c ?? -4;
    const coldNote = minTemp <= 0
      ? `Expect sub-zero nights (around ${minTemp}°C) in ${destName}, so full layering is essential.`
      : `Winter lows hover around ${minTemp}°C in ${destName}, so pack versatile warm layers.`;
    return {
      conversation_id: conversationId,
      reply: `Packing Checklist for ${destName}:\n${coldNote}\n\n• Base layers: 2–3 merino/thermal tops & bottoms\n• Mid-layer: Insulated fleece or down mid-jacket\n• Outer shell: Waterproof, windproof winter parka\n• Footwear: Insulated waterproof snow boots + wool socks\n• Accessories: Beanie, neck gaiter, insulated gloves, UV sunglasses\n• Essentials: Lip balm, moisturizer, power bank (cold drains batteries fast), and basic meds`,
      suggested_actions: [
        { label: 'View Packing Checklist', action_type: 'view_packing_checklist' },
        { label: 'Check Weather', action_type: 'simulate_weather' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 2. Budget & cost
  if (/(budget|cost|price|money|spend|split|cheap|expensive|save|rupee|inr|usd)/.test(lower)) {
    const budgetLine = tripCtx?.total_budget
      ? `Based on your active trip budget of ${tripCtx.currency || 'INR'} ${Number(tripCtx.total_budget).toLocaleString()} for ${destName}:`
      : `Smart winter budget split for a ${destName} trip:`;
    return {
      conversation_id: conversationId,
      reply: `${budgetLine}\n\n• Accommodation: 35% (book heated stays early for peak snow weeks)\n• Transport & Transfers: 25% (include buffer for snow delays or 4x4 taxis)\n• Food & Warm Cafés: 20%\n• Activities & Gear Rental: 12% (renting snow boots/jackets locally often saves money)\n• Emergency / Weather Buffer: 8%\n\nTip: Shifting high-altitude excursions to clear mornings reduces last-minute cancellation costs.`,
      suggested_actions: [
        { label: 'Analyze Budget', action_type: 'analyze_budget' },
        { label: 'Plan My Trip', action_type: 'generate_itinerary' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 3. Weather suitability & storms
  if (/(weather|suitab|snow|blizzard|wind|temp|storm|cold|forecast|climate|rain)/.test(lower)) {
    const minC = matchedDest?.temperature_range?.min_c ?? -2;
    const maxC = matchedDest?.temperature_range?.max_c ?? 6;
    const season = matchedDest?.best_season
      ? `${formatMonth(matchedDest.best_season.start_month)}–${formatMonth(matchedDest.best_season.end_month)}`
      : 'Nov–Feb';
    return {
      conversation_id: conversationId,
      reply: `Weather Suitability — ${destName}:\n\n• Typical winter range: ${minC}°C to ${maxC}°C\n• Best travel window: ${season}\n• Outdoor window: 08:30–12:30 usually has the clearest mountain visibility and lighter winds.\n• Risk note: Afternoon snow flurries or ridge gusts can delay passes/gondolas—always keep 1 indoor café or cultural stop ready.\n\nUse What-If Simulations to test blizzard or high-wind impacts on your schedule.`,
      suggested_actions: [
        { label: 'Simulate Weather', action_type: 'simulate_weather' },
        { label: 'Review Itinerary', action_type: 'review_revised_itinerary' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 4. Alternative / indoor backup activities
  if (/(alternat|indoor|backup|cancel|replan|swap|closed|bad weather|rainy)/.test(lower)) {
    return {
      conversation_id: conversationId,
      reply: `Indoor & Sheltered Backup Ideas for ${destName}:\n\n• Local heritage & museum walks (great during afternoon squalls)\n• Cozy hillside cafés, bakeries, or regional cooking tastings\n• Hot springs / spa & thermal wellness lounges where available\n• Artisan craft markets & souvenir bazaars\n• Sunset rooftop/lounge viewpoints (protected glass terraces)\n\nPair each high-altitude outdoor slot with one of these backups so weather pivots stay effortless.`,
      suggested_actions: [
        { label: 'Simulate Weather Shift', action_type: 'simulate_weather' },
        { label: 'Review Revised Plan', action_type: 'review_revised_itinerary' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 5. Destination recommendations
  if (/(destination|place|where|suggest.*winter|best.*winter|recommend|visit|go|spot|city|cities)/.test(lower)) {
    const indian = destinations.filter((d) => d.country_code === 'IN').slice(0, 4);
    const intl = destinations.filter((d) => d.country_code !== 'IN').slice(0, 4);

    const fmt = (d) => {
      const season = d.best_season
        ? `${formatMonth(d.best_season.start_month)}–${formatMonth(d.best_season.end_month)}`
        : 'Winter';
      return `• ${d.destination_name}, ${d.country} (${d.temperature_range?.min_c ?? 0}°C to ${d.temperature_range?.max_c ?? 8}°C · ${d.currency} ${Number(d.average_budget || 0).toLocaleString()}/day · Best: ${season})`;
    };

    const indianList = indian.length
      ? indian.map(fmt).join('\n')
      : '• Manali, India (-2°C to 8°C · Snow & cafés)\n• Gulmarg, India (-6°C to 3°C · Skiing & Gondola)\n• Srinagar, India (-1°C to 9°C · Dal Lake)\n• Shimla, India (0°C to 10°C · Heritage ridge)';
    const intlList = intl.length
      ? intl.map(fmt).join('\n')
      : '• Zermatt, Switzerland (Matterhorn skiing)\n• Tromsø, Norway (Northern Lights)\n• Tokyo, Japan (Winter illuminations)\n• Paris, France (Cozy winter boulevards)';

    return {
      conversation_id: conversationId,
      reply: `Top Winter Destinations right now:\n\nBest in India:\n${indianList}\n\nBest International Escapes:\n${intlList}\n\nTell me your budget, dates, or vibe (snow adventure, cozy cafés, Northern Lights, or family trip) and I'll narrow it down!\n\nTap "Download Trip Plan (PDF)" below to save and share this plan with your group.`,
      suggested_actions: [
        { label: 'Create a Trip', action_type: 'generate_itinerary' },
        { label: 'Check Weather', action_type: 'simulate_weather' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 6. Itinerary / trip planning
  if (/(plan|itinerary|schedule|day|trip|route|build|create)/.test(lower)) {
    const daysHint = tripCtx?.travellers ? ` for ${tripCtx.travellers} traveller(s)` : '';
    return {
      conversation_id: conversationId,
      reply: `Suggested 3-Day Winter Plan for ${destName}${daysHint}:\n\n• Day 1 — Arrival & Old Town:\n  Morning: Check-in & easy acclimatization walk\n  Afternoon: Local heritage landmark & market stroll\n  Evening: Cozy regional dinner & fireplace café\n\n• Day 2 — Peak Snow & Views:\n  Morning: High-altitude viewpoint / ski or gondola slot (best visibility)\n  Afternoon: Indoor backup café or museum if wind rises\n  Evening: Thermal spot / relaxed town promenade\n\n• Day 3 — Culture & Departure:\n  Morning: Scenic lake/bridge sunrise & craft shopping\n  Afternoon: Buffer for winter road transfers & departure`,
      suggested_actions: [
        { label: 'Create Trip Record', action_type: 'generate_itinerary' },
        { label: 'View Packing List', action_type: 'view_packing_checklist' },
        { label: 'Analyze Budget', action_type: 'analyze_budget' },
        { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
      ],
      source: 'LOCAL_WINTER_ASSISTANT',
    };
  }

  // 7. Default helpful response
  return {
    conversation_id: conversationId,
    reply: `I can help you plan your ${destName} winter trip! Try asking me:\n\n• "Suggest the best winter destinations."\n• "Plan my winter trip to ${destName}."\n• "What should I pack for ${destName}?"\n• "Help me manage my travel budget."\n• "Check weather suitability."\n• "Suggest alternative indoor activities."`,
    suggested_actions: [
      { label: 'Plan My Trip', action_type: 'generate_itinerary' },
      { label: 'Simulate Weather', action_type: 'simulate_weather' },
      { label: 'Download Trip Plan (PDF)', action_type: 'download_trip_pdf' },
    ],
    source: 'LOCAL_WINTER_ASSISTANT',
  };
}

export const aiService = {
  generateItinerary: (payload) =>
    apiClient.post('/ai/itinerary/generate', payload, { timeout: 35000 }),

  analyzeWeather: async (payload) => {
    try {
      return await apiClient.post('/ai/weather/analyze', payload, { timeout: 30000 });
    } catch (err) {
      if (err?.response) throw err;
      const dest = payload?.destination || 'Manali';
      const activities = Array.isArray(payload?.activities) ? payload.activities : [];
      return {
        destination: dest,
        summary: `Crisp winter conditions expected in ${dest} (-2°C to 6°C) with light snow flurries in the afternoon. Morning outdoor activities are suitable; afternoon high-altitude routes may need indoor or lower-elevation alternatives.`,
        risk_level: 'MODERATE',
        recommendations: [
          `Schedule outdoor sightseeing in ${dest} between 08:30 and 12:30 for clearest visibility.`,
          'Pack thermal base layers, windproof outer shell, and waterproof footwear.',
          ...(activities.length
            ? [`Keep an indoor backup ready for "${activities[0].title}" if afternoon gusts exceed 30 km/h.`]
            : ['Keep 1–2 indoor cultural or café stops as flexible afternoon backups.']),
        ],
        source: 'AI_WEATHER_FALLBACK',
      };
    }
  },

  replanItinerary: async (payload) => {
    try {
      return await apiClient.post('/ai/itinerary/replan', payload, { timeout: 35000 });
    } catch (err) {
      if (err?.response) throw err;
      const dest = payload?.destination || 'Manali';
      return {
        destination: dest,
        summary: `Adaptive winter replanning proposal for ${dest}: shifted exposed afternoon activities to morning windows and paired afternoon slots with sheltered local experiences.`,
        proposed_changes: [
          {
            day: 1,
            change: `Move outdoor scenic viewpoint in ${dest} to 09:00 AM; reserve afternoon for local market & warm café stop.`,
          },
          {
            day: 2,
            change: 'Add 45-minute buffer between transfers in case of light snow accumulation.',
          },
        ],
        source: 'AI_REPLAN_FALLBACK',
      };
    }
  },

  simulateWeather: (payload) =>
    apiClient.post('/ai/weather/simulate', payload, { timeout: 35000 }),

  analyzeBudget: (payload) =>
    apiClient.post('/ai/budget/analyze', payload, { timeout: 30000 }),

  generatePacking: (payload) =>
    apiClient.post('/ai/packing/generate', payload, { timeout: 30000 }),

  recommendDestinations: (payload) =>
    apiClient.post('/ai/destinations/recommend', payload, { timeout: 30000 }),

  chat: async (payload) => {
    try {
      return await apiClient.post('/ai/chat', payload, { timeout: 30000 });
    } catch (err) {
      if (err?.response && !USE_MOCK_DATA) throw err;
      const fallback = buildLocalChatReply(payload);
      return {
        ...fallback,
        reply: USE_MOCK_DATA
          ? fallback.reply
          : `${fallback.reply}\n\n_(Live AI server is unreachable — showing offline WinterTrip assistant guidance.)_`,
      };
    }
  },

  clearChat: async (conversationId) => {
    if (USE_MOCK_DATA) {
      return { cleared: true, conversation_id: conversationId };
    }
    return apiClient.delete(`/ai/chat/${encodeURIComponent(conversationId)}`);
  },

  generatePackage: (payload) =>
    apiClient.post('/ai/packages/generate', payload, { timeout: 90000 }),

  regeneratePackageItinerary: (brochure, instruction = '') =>
    apiClient.post(
      '/ai/packages/regenerate-itinerary',
      { brochure, instruction },
      { timeout: 75000 }
    ),

  exportPackagePdf: (brochure) =>
    apiClient.post('/ai/packages/pdf', brochure, {
      responseType: 'blob',
      timeout: 60000,
    }),

  listSavedPackages: () =>
    apiClient.get('/ai/packages'),

  getSavedPackage: (packageId) =>
    apiClient.get(`/ai/packages/${encodeURIComponent(packageId)}`),

  updateSavedPackage: (packageId, brochure) =>
    apiClient.put(`/ai/packages/${encodeURIComponent(packageId)}`, brochure),

  downloadSavedPackagePdf: (packageId) =>
    apiClient.get(`/ai/packages/${encodeURIComponent(packageId)}/pdf`, {
      responseType: 'blob',
      timeout: 60000,
    }),

  deleteSavedPackage: (packageId) =>
    apiClient.delete(`/ai/packages/${encodeURIComponent(packageId)}`),
};
