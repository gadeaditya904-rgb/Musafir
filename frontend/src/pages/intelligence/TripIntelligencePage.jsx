import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Wallet,
  Users,
  ShieldCheck,
  WifiOff,
  Compass,
  Play,
  MapPin,
  CheckCircle2,
  ThumbsUp,
  Utensils,
  MessageSquare,
  Download,
  Clock,
} from 'lucide-react';
import ActivityRibbon from '../../components/ActivityRibbon';
import ContextMeter from '../../components/ContextMeter';

const TABS = [
  { id: 'map', label: 'Map & Route', icon: MapPin },
  { id: 'health', label: 'Health & Conflicts', icon: Activity },
  { id: 'budget', label: 'Budget & Wallet', icon: Wallet },
  { id: 'group', label: 'Group & Culture', icon: Users },
  { id: 'replay', label: 'Trip Replay', icon: Play },
];

const CONFIDENCE_STYLES = {
  Verified: { bg: 'rgba(34, 197, 94, 0.16)', color: '#4ade80', border: 'rgba(74, 222, 128, 0.35)' },
  Estimated: { bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', border: 'rgba(251, 191, 36, 0.35)' },
  Unavailable: { bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171', border: 'rgba(248, 113, 113, 0.35)' },
};

const MAP_DAYS = [
  {
    day: 'Day 1',
    title: 'Manali Old Town & Cedar Walk',
    distance: '6.4 km · 18 min',
    places: [
      { id: 'p1', name: 'Hadimba Cedar Temple', time: '09:30', x: 180, y: 190, confidence: 'Verified' },
      { id: 'p2', name: 'Old Manali Cafe Lane', time: '13:00', x: 340, y: 120, confidence: 'Verified' },
      { id: 'p3', name: 'Vashisht Thermal Springs', time: '16:30', x: 520, y: 155, confidence: 'Estimated' },
    ],
  },
  {
    day: 'Day 2',
    title: 'Solang Valley & Ridge Gondola',
    distance: '14.2 km · 32 min',
    places: [
      { id: 'p4', name: 'Solang Ski Slopes', time: '08:30', x: 210, y: 110, confidence: 'Verified' },
      { id: 'p5', name: 'Anjani Mahadev Trail', time: '12:30', x: 410, y: 85, confidence: 'Estimated' },
      { id: 'p6', name: 'Atal Tunnel South Portal', time: '15:45', x: 575, y: 135, confidence: 'Verified' },
    ],
  },
  {
    day: 'Day 3',
    title: 'Sissu Waterfall & Lahaul Valley',
    distance: '38.5 km · 55 min',
    places: [
      { id: 'p7', name: 'Sissu Frozen Waterfall', time: '09:00', x: 240, y: 100, confidence: 'Verified' },
      { id: 'p8', name: 'Chandra River Viewpoint', time: '12:15', x: 420, y: 130, confidence: 'Verified' },
      { id: 'p9', name: 'Keylong Monastery Ridge', time: '15:30', x: 560, y: 95, confidence: 'Estimated' },
    ],
  },
  {
    day: 'Day 4',
    title: 'Naggar Castle & Mall Road',
    distance: '21.8 km · 40 min',
    places: [
      { id: 'p10', name: 'Naggar Heritage Castle', time: '09:30', x: 200, y: 135, confidence: 'Verified' },
      { id: 'p11', name: 'Roerich Art Gallery', time: '12:00', x: 380, y: 105, confidence: 'Verified' },
      { id: 'p12', name: 'Manali Mall Road', time: '17:00', x: 540, y: 145, confidence: 'Verified' },
    ],
  },
];

const INITIAL_VOTES = [
  { id: 'manali', name: 'Manali, India', votes: 4, tag: 'Snow + Cafes' },
  { id: 'zermatt', name: 'Zermatt, Switzerland', votes: 3, tag: 'Alpine Rail' },
  { id: 'srinagar', name: 'Srinagar, India', votes: 2, tag: 'Dal Lake' },
];

export function TripIntelligencePage() {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState('map');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedPin, setSelectedPin] = useState(MAP_DAYS[0].places[0]);
  const [votes, setVotes] = useState(() => {
    try {
      const saved = localStorage.getItem('wt_group_votes');
      return saved ? JSON.parse(saved) : INITIAL_VOTES;
    } catch {
      return INITIAL_VOTES;
    }
  });
  const [walletSaved, setWalletSaved] = useState(() => {
    return localStorage.getItem('wt_offline_wallet_saved') === '1';
  });
  const [replayStep, setReplayStep] = useState(0);

  useEffect(() => {
    setSelectedPin(MAP_DAYS[selectedDayIdx].places[0]);
  }, [selectedDayIdx]);

  const handleVote = (id) => {
    const next = votes.map((v) => (v.id === id ? { ...v, votes: v.votes + 1 } : v));
    setVotes(next);
    localStorage.setItem('wt_group_votes', JSON.stringify(next));
  };

  const handleSaveWallet = () => {
    localStorage.setItem('wt_offline_wallet_saved', '1');
    setWalletSaved(true);
  };

  const activeDay = MAP_DAYS[selectedDayIdx];
  const topDestination = [...votes].sort((a, b) => b.votes - a.votes)[0];

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Header + Confidence Legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            Trip Intelligence &amp; Route Studio
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
            Interactive route map, health scoring, conflict detection, budget leaks, and offline wallet.
          </p>
        </div>

        {/* Plan Confidence Labels */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(CONFIDENCE_STYLES).map(([label, style]) => (
            <span
              key={label}
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
                background: style.bg,
                color: style.color,
                border: `1px solid ${style.border}`,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <ShieldCheck size={12} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 15px',
                borderRadius: 'var(--radius-md)',
                border: active
                  ? '1px solid rgba(229, 180, 91, 0.55)'
                  : '1px solid var(--glass-border)',
                background: active
                  ? 'linear-gradient(135deg, rgba(229, 180, 91, 0.2), rgba(56, 189, 248, 0.14))'
                  : 'var(--glass-bg)',
                color: active ? '#f4f9ff' : 'var(--color-text-muted)',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <Icon size={15} color={active ? '#e5b45b' : 'currentColor'} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* 1. MAP & ROUTE WORKSPACE */}
        {activeTab === 'map' && (
          <motion.div
            key="map-tab"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 18,
            }}
          >
            {/* Interactive Route Map */}
            <div
              style={{
                gridColumn: 'span 2',
                background: 'linear-gradient(160deg, #0b192e 0%, #102744 100%)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 18,
                position: 'relative',
                minHeight: 340,
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  {MAP_DAYS.map((d, idx) => (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDayIdx(idx)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 999,
                        border: '1px solid var(--glass-border)',
                        background:
                          selectedDayIdx === idx ? '#e5b45b' : 'rgba(15, 34, 64, 0.75)',
                        color: selectedDayIdx === idx ? '#060e1c' : '#f4f9ff',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      {d.day}
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: '0.78rem', color: '#7dd3fc', fontWeight: 600 }}>
                  {activeDay.distance}
                </span>
              </div>

              <div style={{ position: 'relative', width: '100%', height: 440, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
                <iframe
                  title={`${activeDay.day} Map`}
                  src={
                    selectedDayIdx === 0
                      ? 'https://maps.google.com/maps?q=Manali,Himachal+Pradesh&t=&z=13&ie=UTF8&iwloc=&output=embed'
                      : selectedDayIdx === 1
                        ? 'https://maps.google.com/maps?q=Solang+Valley,Manali&t=&z=13&ie=UTF8&iwloc=&output=embed'
                        : selectedDayIdx === 2
                          ? 'https://maps.google.com/maps?q=Sissu,Himachal+Pradesh&t=&z=13&ie=UTF8&iwloc=&output=embed'
                          : 'https://maps.google.com/maps?q=Naggar+Castle,Himachal+Pradesh&t=&z=13&ie=UTF8&iwloc=&output=embed'
                  }
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 0,
                    filter: 'invert(90%) hue-rotate(180deg) contrast(95%) saturate(1.15)',
                  }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 10,
                    left: 10,
                    right: 10,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    pointerEvents: 'none',
                  }}
                >
                  {activeDay.places.map((place, i) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => setSelectedPin(place)}
                      style={{
                        pointerEvents: 'auto',
                        padding: '5px 10px',
                        borderRadius: 999,
                        border: '1px solid rgba(255,255,255,0.25)',
                        background:
                          selectedPin?.id === place.id
                            ? '#e5b45b'
                            : 'rgba(6, 14, 28, 0.86)',
                        color: selectedPin?.id === place.id ? '#060e1c' : '#f4f9ff',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {i + 1}. {place.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Overview Panel */}
            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div>
                <span style={{ fontSize: '0.72rem', color: '#e5b45b', fontWeight: 700 }}>
                  OVERVIEW · {activeDay.day.toUpperCase()}
                </span>
                <h3 style={{ margin: '4px 0 0', fontSize: '1.1rem' }}>{activeDay.title}</h3>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {activeDay.places.map((p) => {
                  const conf = CONFIDENCE_STYLES[p.confidence];
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPin(p)}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-md)',
                        background:
                          selectedPin?.id === p.id
                            ? 'rgba(56, 189, 248, 0.14)'
                            : 'var(--color-surface-subtle)',
                        border: '1px solid var(--glass-border)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '0.88rem' }}>{p.name}</strong>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: conf.bg,
                            color: conf.color,
                          }}
                        >
                          {p.confidence}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: '0.76rem',
                          color: 'var(--color-text-muted)',
                          marginTop: 4,
                        }}
                      >
                        <Clock size={12} />
                        {p.time}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* 2. TRIP HEALTH SCORE & PLAN CONFLICT DETECTOR */}
        {activeTab === 'health' && (
          <motion.div
            key="health-tab"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 18,
            }}
          >
            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Trip Health Score</h3>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: '#4ade80' }}>86 / 100</span>
              </div>
              <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                {[
                  { label: 'Weather Suitability', score: 92, color: '#4ade80' },
                  { label: 'Travel Time Balance', score: 84, color: '#38bdf8' },
                  { label: 'Budget Alignment', score: 88, color: '#e5b45b' },
                  { label: 'Activity Pacing', score: 80, color: '#7dd3fc' },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                      <span>{metric.label}</span>
                      <strong>{metric.score}%</strong>
                    </div>
                    <div
                      style={{
                        height: 7,
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.08)',
                        marginTop: 5,
                        overflow: 'hidden',
                      }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${metric.score}%` }}
                        transition={{ duration: 0.7 }}
                        style={{ height: '100%', background: metric.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 18 }}>
                <ActivityRibbon
                  label="Trip Health Trend"
                  unit="/ 100"
                  color="#4ade80"
                  width="100%"
                  height={95}
                  data={[
                    { label: 'Day 1 AM', value: 78 },
                    { label: 'Day 1 PM', value: 82 },
                    { label: 'Day 2 AM', value: 80 },
                    { label: 'Day 2 PM', value: 85 },
                    { label: 'Day 3 AM', value: 84 },
                    { label: 'Day 3 PM', value: 88 },
                    { label: 'Day 4 AM', value: 86 },
                  ]}
                />
              </div>
            </div>

            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
              }}
            >
              <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', display: 'flex', gap: 8 }}>
                <AlertTriangle size={18} color="#fbbf24" />
                Plan Conflict Detector
              </h3>
              <div style={{ display: 'grid', gap: 10 }}>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(245, 158, 11, 0.14)',
                    border: '1px solid rgba(251, 191, 36, 0.35)',
                    fontSize: '0.84rem',
                  }}
                >
                  <strong>Tight Travel Gap (Day 2 · 12:30):</strong> Only 15 min between Solang Ski
                  Slopes and Anjani Mahadev Trailhead. Recommended: 35 min buffer.
                </div>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(34, 197, 94, 0.12)',
                    border: '1px solid rgba(74, 222, 128, 0.3)',
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <CheckCircle2 size={16} color="#4ade80" />
                  No overlapping time slots or closed-attraction conflicts detected on Day 1.
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 3. BUDGET LEAK DETECTOR & OFFLINE TRIP WALLET */}
        {activeTab === 'budget' && (
          <motion.div
            key="budget-tab"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 18,
            }}
          >
            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
              }}
            >
              <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>Budget Leak Detector</h3>
              <div style={{ display: 'grid', gap: 12 }}>
                {[
                  { cat: 'Local Transport & Cabs', planned: 4500, actual: 5600 },
                  { cat: 'Dining & Cafes', planned: 6000, actual: 5400 },
                  { cat: 'Winter Gear & Rentals', planned: 3200, actual: 3950 },
                ].map((row) => {
                  const over = row.actual > row.planned;
                  return (
                    <div
                      key={row.cat}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-surface-subtle)',
                        border: over
                          ? '1px solid rgba(248, 113, 113, 0.4)'
                          : '1px solid var(--glass-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                        <strong>{row.cat}</strong>
                        <span style={{ color: over ? '#f87171' : '#4ade80', fontWeight: 700 }}>
                          {over ? `+₹${row.actual - row.planned} Over` : 'On Track'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                        Planned: ₹{row.planned} · Actual: ₹{row.actual}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 18 }}>
                <ContextMeter
                  title="Trip Budget Meter"
                  unitLabel="₹"
                  limit={16000}
                  defaultOpen
                  width="100%"
                  surfaceColor="rgba(15, 23, 42, 0.7)"
                  color="#f8fafc"
                  items={[
                    { label: 'Local Transport & Cabs', tokens: 5600 },
                    { label: 'Dining & Cafes', tokens: 5400 },
                    { label: 'Winter Gear & Rentals', tokens: 3950 },
                  ]}
                />
              </div>
            </div>

            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', display: 'flex', gap: 8 }}>
                  <WifiOff size={18} color="#7dd3fc" />
                  Offline Trip Wallet
                </h3>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  Cache your saved itinerary, hotel addresses, emergency numbers, and packing checklist
                  locally for zero-signal mountain passes.
                </p>
                <ul style={{ marginTop: 12, paddingLeft: 18, fontSize: '0.84rem', color: '#dbe9f8' }}>
                  <li>Manali Timber Chalet · Old Manali Rd</li>
                  <li>Emergency Alpine Rescue: 112 / +91-1902-252325</li>
                  <li>Thermal Layers &amp; Microspikes Checklist</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={handleSaveWallet}
                style={{
                  padding: '10px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid rgba(229, 180, 91, 0.5)',
                  background: walletSaved ? 'rgba(34, 197, 94, 0.2)' : 'rgba(229, 180, 91, 0.2)',
                  color: '#f4f9ff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Download size={15} />
                {walletSaved ? 'Saved Offline in Browser' : 'Save to Offline Wallet'}
              </button>
            </div>
          </motion.div>
        )}

        {/* 4. GROUP DECISION ROOM & LOCAL CULTURE GUIDE */}
        {activeTab === 'group' && (
          <motion.div
            key="group-tab"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 18,
            }}
          >
            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
              }}
            >
              <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem' }}>Group Decision Room</h3>
              <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                Leading consensus: <strong style={{ color: '#e5b45b' }}>{topDestination.name}</strong>
              </p>
              <div style={{ display: 'grid', gap: 10 }}>
                {votes.map((dest) => (
                  <div
                    key={dest.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-surface-subtle)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{dest.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {dest.tag}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVote(dest.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 999,
                        border: '1px solid rgba(125, 211, 252, 0.35)',
                        background: 'rgba(56, 189, 248, 0.14)',
                        color: '#f4f9ff',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      <ThumbsUp size={13} />
                      {dest.votes}
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 18 }}>
                <ActivityRibbon
                  label="Trip Health Trend"
                  unit="/ 100"
                  color="#4ade80"
                  width="100%"
                  height={95}
                  data={[
                    { label: 'Day 1 AM', value: 78 },
                    { label: 'Day 1 PM', value: 82 },
                    { label: 'Day 2 AM', value: 80 },
                    { label: 'Day 2 PM', value: 85 },
                    { label: 'Day 3 AM', value: 84 },
                    { label: 'Day 3 PM', value: 88 },
                    { label: 'Day 4 AM', value: 86 },
                  ]}
                />
              </div>
            </div>

            <div
              style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
                display: 'grid',
                gap: 12,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', gap: 8 }}>
                <Compass size={18} color="#e5b45b" />
                Local Culture Guide
              </h3>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '0.84rem' }}>
                <Utensils size={16} color="#7dd3fc" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Must-Try Local Food:</strong> Siddu (steamed walnut-stuffed bread) with
                  clarified butter, and hot Tudkiya Bhath.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '0.84rem' }}>
                <MessageSquare size={16} color="#e5b45b" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Useful Phrase:</strong> &ldquo;Julley&rdquo; (Hello / Thank you in
                  Himachali &amp; Ladakhi mountain regions).
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 5. TRIP REPLAY */}
        {activeTab === 'replay' && (
          <motion.div
            key="replay-tab"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 22,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Trip Replay · Completed Journey</h3>
              <button
                type="button"
                onClick={() => setReplayStep((s) => (s + 1) % 3)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: '1px solid rgba(229, 180, 91, 0.5)',
                  background: 'rgba(229, 180, 91, 0.2)',
                  color: '#f4f9ff',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Play size={13} />
                Next Stop ({replayStep + 1}/3)
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              {[
                { title: 'Stop 1 · Hadimba Temple', note: 'Visited at 09:30 AM · -2°C', active: replayStep === 0 },
                { title: 'Stop 2 · Solang Ridge', note: 'Powder ski session · 11:45 AM', active: replayStep === 1 },
                { title: 'Stop 3 · Atal Tunnel', note: 'Sunset snowfield crossing · 16:15 PM', active: replayStep === 2 },
              ].map((stop) => (
                <motion.div
                  key={stop.title}
                  animate={{ scale: stop.active ? 1.03 : 0.98, opacity: stop.active ? 1 : 0.65 }}
                  style={{
                    padding: 16,
                    borderRadius: 'var(--radius-md)',
                    background: stop.active ? 'rgba(229, 180, 91, 0.16)' : 'var(--color-surface-subtle)',
                    border: stop.active
                      ? '1px solid rgba(229, 180, 91, 0.55)'
                      : '1px solid var(--glass-border)',
                  }}
                >
                  <strong style={{ fontSize: '0.92rem' }}>{stop.title}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                    {stop.note}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
