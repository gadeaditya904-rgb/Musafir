import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Snowflake,
  Compass,
  CloudSnow,
  Wallet,
  CalendarRange,
  Sparkles,
  ArrowRight,
  Heart,
  Globe,
  Search,
  Sun,
  Moon,
  Database,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Users,
  Backpack,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useFavourites } from '../../context/FavouritesContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { destinationService } from '../../services/destinations/destinationService';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import BounceCards from '../../components/BounceCards';
import CircularCarousel from '../../components/CircularCarousel';
import {
  MagneticButton,
  TabPillGlide,
  TiltGlassCard,
  ScrollReveal,
  AnimatedCounter,
  ScrollProgressBar,
  DestinationMarquee,
  RouteScrollProgress,
  PolaroidStack,
  ScrollItineraryRoute,
  HorizonFooter,
  HeroFlightPath,
} from '../../components/animations';
import GradientASCII from '../../components/reactbits/GradientASCII';
import GridMotion from '../../components/reactbits/GridMotion';
import AnimatedContent from '../../components/reactbits/AnimatedContent';
import StarBorder from '../../components/reactbits/StarBorder';
import TechText from '../../components/reactbits/TechText';
import ElectricBorder from '../../components/reactbits/ElectricBorder';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { SafeImage } from '../../components/common/SafeImage';
import { SnowCanvas } from '../../components/common/SnowCanvas';
import {
  getDestinationMedia,
  preloadDestinationImages,
} from '../../data/presentation/destinationMedia';
import { formatMoney, formatMonthRange } from '../../utils/formatters';

const FEATURED_SHOWCASE_IDS = [
  'dst_in_manali',
  'dst_in_jaipur',
  'dst_in_srinagar',
  'dst_in_varanasi',
  'dst_in_goa',
  'dst_ch_zermatt',
  'dst_fr_paris',
  'dst_no_tromso',
];

const REGION_THEME_PRESETS = {
  ALL: 'dst_in_manali',
  'Northern India': 'dst_in_jaipur',
  'Western India': 'dst_in_goa',
  'Southern India': 'dst_in_munnar',
  'Eastern & Northeastern India': 'dst_in_gangtok',
};

const WEATHER_DEMO_SCENARIOS = {
  clear: {
    label: 'Crisp Morning Window',
    badge: 'SUITABLE · -3°C',
    color: '#4ADE80',
    bg: 'rgba(34, 197, 94, 0.16)',
    weather: '-3°C · Wind 11 km/h · 15% snow prob',
    planTitle: 'Day 2 · Solang Valley Ski & Ridge Gondola',
    activityA: '08:30 – 11:45 · Solang Morning Ski Session',
    activityB: '13:30 – 16:30 · Solang Paragliding & Upper Ridge',
    budgetImpact: '₹9,200 day cost · Itinerary v1',
    note: 'Clear visibility and calm ridge winds — full outdoor adventure plan active.',
  },
  blizzard: {
    label: 'Afternoon Snow Squall',
    badge: 'ADAPTED · 38 km/h GUSTS',
    color: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.18)',
    weather: '-4.2°C (Feels -11.5°C) · Wind 38 km/h · 78% heavy snow',
    planTitle: 'Day 2 · Solang Morning + Indoor Thermal Shift',
    activityA: '08:30 – 11:45 · Solang Morning Ski Session (Kept)',
    activityB: '14:00 – 17:00 · Himachal Culture Museum & Vashisht Thermal Bath (Replaced)',
    budgetImpact: '₹7,450 day cost · Saves ₹1,750 · Archived v1 → v2',
    note: 'Aerial ridge rides flagged unsafe. MUSAFIR archives v1 to ITINERARY_HISTORY and swaps in sheltered thermal springs.',
  },
};

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { isFavourite, toggleFavourite } = useFavourites();
  const { sceneId, setSceneId, cityTheme, themeMode, toggleThemeMode } =
    useDynamicBackground();
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [indiaZoneTab, setIndiaZoneTab] = useState('ALL');
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepHovered, setStepHovered] = useState(false);

  useEffect(() => {
    if (stepHovered || prefersReduced) return undefined;
    const timer = setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % 4);
    }, 2600);
    return () => clearInterval(timer);
  }, [stepHovered, prefersReduced]);
  const [simMode, setSimMode] = useState('blizzard');
  const [archTab, setArchTab] = useState('WT_Trips_dev');

  useEffect(() => {
    destinationService.listDestinations({ sortBy: 'popularity' }).then((list) => {
      setDestinations(list);
      preloadDestinationImages(FEATURED_SHOWCASE_IDS);
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % FEATURED_SHOWCASE_IDS.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const heroDestId = FEATURED_SHOWCASE_IDS[heroIndex];
  const heroDest = destinations.find((d) => d.destination_id === heroDestId);

  useEffect(() => {
    setSceneId(heroDestId);
  }, [heroDestId, setSceneId]);

  const indianDestinations = destinations.filter((d) => d.country_code === 'IN');
  const filteredIndian =
    indiaZoneTab === 'ALL'
      ? indianDestinations.slice(0, 6)
      : indianDestinations
          .filter((d) => getDestinationMedia(d.destination_id).indiaZone === indiaZoneTab)
          .slice(0, 6);

  const internationalDestinations = destinations
    .filter((d) => d.country_code !== 'IN')
    .slice(0, 4);

  const marqueeItems = destinations.slice(0, 14).map((d) => ({
    ...d,
    accentHex: getDestinationMedia(d.destination_id).cityTheme?.accentHex,
  }));

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (isAuthenticated) {
      navigate(q ? `/destinations?q=${encodeURIComponent(q)}` : '/destinations');
    } else {
      navigate('/login');
    }
  };

  const handleZoneTabChange = (zone) => {
    setIndiaZoneTab(zone);
    const presetCity = REGION_THEME_PRESETS[zone];
    if (presetCity) {
      setSceneId(presetCity);
    }
  };

  const destTarget = (id) => (isAuthenticated ? `/destinations/${id}` : '/login');
  const activeSim = WEATHER_DEMO_SCENARIOS[simMode];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Transparent Frosted Top Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'var(--glass-bg)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderBottom: '1px solid var(--glass-border)',
          padding: '12px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <motion.div
            whileHover={prefersReduced ? {} : { rotate: 90 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="wt-brand-mark"
          >
            <Snowflake size={20} />
          </motion.div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--color-heading)' }}>
              MUSAFIR
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
              {cityTheme.vibeLabel || 'AWS Winter Hackathon'}
            </div>
          </div>
        </Link>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <a href="#project-idea" className="wt-btn wt-btn-ghost wt-btn-sm">
            Project Idea
          </a>
          <a href="#weather-demo" className="wt-btn wt-btn-ghost wt-btn-sm">
            Live Simulator
          </a>
          <a href="#indian-cities" className="wt-btn wt-btn-ghost wt-btn-sm">
            21 Indian Cities
          </a>
          <Button variant="outline" size="sm" onClick={toggleThemeMode} aria-label="Toggle theme mode">
            {themeMode === 'aurora' ? <Sun size={14} color="#FDE68A" /> : <Moon size={14} />}
            {themeMode === 'aurora' ? 'Aurora' : 'Glacier'}
          </Button>
          <Link to={isAuthenticated ? '/dashboard' : '/login'}>
            <Button variant="outline" size="sm">
              {isAuthenticated ? 'Open Workspace' : 'Sign In'}
            </Button>
          </Link>
          <Link to={isAuthenticated ? '/trips/create' : '/register'}>
            <StarBorder
              as="div"
              color="#38bdf8"
              trailColor="#e0f2fe"
              radius={999}
              thickness={1.5}
              stars={2}
              sparkle
              style={{ padding: 0, background: 'transparent' }}
            >
              <MagneticButton variant="primary" size="sm">
                Start Planning <ArrowRight size={14} />
              </MagneticButton>
            </StarBorder>
          </Link>
        </nav>
      </header>
      <div style={{ position: 'sticky', top: 61, zIndex: 49 }}>
        <RouteScrollProgress />
      </div>
      <div style={{ maxWidth: 1180, width: '100%', margin: '0 auto', padding: '0 24px' }}>
        <HeroFlightPath />
      </div>

      <main
        style={{
          flex: 1,
          maxWidth: 1320,
          width: '100%',
          margin: '0 auto',
          padding: '26px 24px 72px',
          display: 'flex',
          flexDirection: 'column',
          gap: 56,
        }}
      >
        {/* 1. HERO SECTION — Dynamic City Backdrop + Floating Live Vibe Cards */}
        <DestinationBackdrop
          destinationId={heroDestId}
          label={heroDest?.destination_name || 'MUSAFIR'}
          height={490}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.28,
              pointerEvents: 'none',
              zIndex: 0,
            }}
          >
            <GradientASCII
              colors={['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8']}
              shape="horizon"
              characters=" =+xX0S8#@"
              cellSize={18}
              density={0.75}
              speed={0.8}
            />
          </div>
          <SnowCanvas showControl />
          <div
            style={{
              padding: '48px 36px 34px',
              minHeight: 490,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              alignItems: 'center',
              gap: 28,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0, width: '100%', maxWidth: 640 }}>
                <div style={{ width: '100%', height: 68 }}>
                  <TechText
                    text="Travel Plans That Pivot"
                    fontWeight={800}
                    fontSize={52}
                    letterSpacing={-0.03}
                    color="#f8fafc"
                    accentColor="#38bdf8"
                    align="left"
                    intro="metrics"
                    introDuration={1.4}
                    guides={false}
                    labels={false}
                    specks={12}
                  />
                </div>
                <div style={{ width: '100%', height: 68, marginTop: -8 }}>
                  <TechText
                    text="Before the Winter Snow Hits."
                    fontWeight={800}
                    fontSize={52}
                    letterSpacing={-0.03}
                    color="#bae6fd"
                    accentColor="#fbbf24"
                    align="left"
                    intro="assemble"
                    introDuration={1.6}
                    guides={false}
                    labels={false}
                    specks={12}
                  />
                </div>
              </div>

              <motion.p
                initial={prefersReduced ? {} : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16 }}
                style={{ color: '#E2EFFC', fontSize: '1.02rem', lineHeight: 1.62, maxWidth: 590 }}
              >
                <strong>MUSAFIR</strong> is an intelligent winter travel platform combining
                real-time-ready weather risk checks, versioned day-wise itineraries, budget split
                analytics, smart cold-weather packing, and group coordination on an AWS DynamoDB
                architecture.
              </motion.p>

              {/* Hero Search & CTA */}
              <ElectricBorder
                color="#e0f2fe"
                glowColor="#7dd3fc"
                speed={0.7}
                chaos={0.22}
                spread={0.45}
                thickness={1.4}
                strands={2}
                glow={0.75}
                arcs={0}
                flicker={0.2}
                borderRadius={16}
                style={{ maxWidth: 660, width: '100%' }}
              >
              <motion.form
                initial={prefersReduced ? {} : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24 }}
                onSubmit={handleHeroSearch}
                className="glass-panel"
                style={{
                  padding: 9,
                  borderRadius: 16,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                  width: '100%',
                }}
              >
                <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 10 }}>
                  <Search size={18} color="var(--color-heading)" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Try Manali, Jaipur, Dal Lake, Gulmarg, Paris..."
                    aria-label="Search destinations or attractions"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      width: '100%',
                      fontSize: '0.94rem',
                      color: 'var(--color-heading)',
                    }}
                  />
                </div>
                <StarBorder
                  as="div"
                  color="#38bdf8"
                  trailColor="#e0f2fe"
                  radius={999}
                  thickness={1.5}
                  stars={2}
                  sparkle
                  style={{ padding: 0, background: 'transparent' }}
                >
                  <MagneticButton type="submit" variant="primary" size="lg">
                    Start Planning <ArrowRight size={17} />
                  </MagneticButton>
                </StarBorder>
              </motion.form>
              </ElectricBorder>

              {/* City Theme Switcher Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', color: '#CBE0F5', fontWeight: 600 }}>
                  Switch Live City Theme:
                </span>
                {FEATURED_SHOWCASE_IDS.map((id, idx) => {
                  const d = destinations.find((item) => item.destination_id === id);
                  const active = idx === heroIndex;
                  return (
                    <motion.button
                      key={id}
                      type="button"
                      whileHover={prefersReduced ? {} : { scale: 1.05 }}
                      whileTap={prefersReduced ? {} : { scale: 0.96 }}
                      onClick={() => setHeroIndex(idx)}
                      style={{
                        padding: '5px 12px',
                        borderRadius: 999,
                        border: active
                          ? `1px solid ${cityTheme.accentHex || '#E5B45B'}`
                          : '1px solid rgba(255,255,255,0.25)',
                        background: active
                          ? 'rgba(255, 255, 255, 0.22)'
                          : 'rgba(12, 27, 45, 0.45)',
                        color: '#FFFFFF',
                        fontSize: '0.77rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        backdropFilter: 'blur(10px)',
                      }}
                    >
                      {d?.destination_name || id}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Floating Live City Telemetry Card */}
            <motion.div
              animate={prefersReduced ? {} : { y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="glass-panel-dark"
              style={{
                borderRadius: 22,
                padding: 22,
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Badge variant="gold">Live City Theme Preview</Badge>
                <span style={{ fontSize: '0.78rem', color: '#B4D1EE' }}>
                  {heroDest?.country || 'India'}
                </span>
              </div>
              <div>
                <h2 style={{ color: '#FFFFFF', fontSize: '1.55rem' }}>
                  {heroDest?.destination_name || 'Manali'}
                </h2>
                <p style={{ color: '#CBE0F5', fontSize: '0.86rem', marginTop: 4 }}>
                  {getDestinationMedia(heroDestId).tagline}
                </p>
              </div>
              <div className="form-grid-2" style={{ gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#9FC6E8' }}>Mock Weather</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                    {getDestinationMedia(heroDestId).mockWeather?.temp}°C
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#DCEBFA' }}>
                    {getDestinationMedia(heroDestId).mockWeather?.condition}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#9FC6E8' }}>Avg Daily Budget</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                    {heroDest ? formatMoney(heroDest.average_budget, heroDest.currency) : '₹4,500'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#DCEBFA' }}>
                    {getDestinationMedia(heroDestId).recommendedDays}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <StarBorder
                  as={Link}
                  to={isAuthenticated ? `/destinations/${heroDestId}` : '/login'}
                  color="#fef08a"
                  trailColor="#fbbf24"
                  backgroundColor="#f59e0b"
                  textColor="#0f172a"
                  borderColor="rgba(254, 240, 138, 0.55)"
                  radius={10}
                  sparkle
                  style={{ flex: 1, width: '100%', padding: '0.625rem 1rem', fontWeight: 700, fontSize: '0.85rem' }}
                >
                  Inspect City & Attractions <ArrowRight size={14} />
                </StarBorder>
              </div>
            </motion.div>
          </div>
        </DestinationBackdrop>

        {/* Infinite Marquee Strip */}
        <ScrollReveal>
          <DestinationMarquee
            items={marqueeItems}
            activeId={sceneId}
            onSelect={(id) => {
              setSceneId(id);
              const idx = FEATURED_SHOWCASE_IDS.indexOf(id);
              if (idx !== -1) setHeroIndex(idx);
            }}
          />
        </ScrollReveal>

        {/* 2. PROJECT IDEA & ARCHITECTURE STORY SECTION */}
        <section id="project-idea" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <ScrollReveal>
            <div style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
              <Badge variant="glacier" style={{ marginBottom: 10 }}>
                <Zap size={13} /> The Project Idea
              </Badge>
              <h2 className="genz-gradient-text" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.3rem)', marginBottom: 10 }}>
                Why We Built MUSAFIR
              </h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.98rem', lineHeight: 1.65 }}>
                Winter travel across the Himalayas, Kashmir, Sikkim, and alpine Europe fails when
                sudden snow squalls, ridge winds, or pass closures wreck static PDF itineraries.{' '}
                <strong>MUSAFIR</strong> links weather snapshots directly to versioned trip
                schedules, smart packing gear, and real-time budget deltas.
              </p>
            </div>
          </ScrollReveal>

          {/* Animated Stat Counters */}
          <div className="grid-stats">
            {[
              { target: 21, suffix: '+', label: 'Indian Cities & 7 Global Escapes', icon: Globe },
              { target: 110, suffix: '+', label: 'Attractions with Seasonal Advisories', icon: Compass },
              { target: 3, suffix: '', label: 'Single-Table DynamoDB Architecture', icon: Database },
              { target: 11, suffix: '', label: 'Integrated Planning Modules', icon: Layers },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <ScrollReveal key={stat.label} delay={idx * 0.07}>
                  <StarBorder
                    as="div"
                    theme="light"
                    color="#2563eb"
                    trailColor="#38bdf8"
                    radius={18}
                    thickness={1.5}
                    stars={2}
                    sparkle
                    backgroundColor="var(--glass-bg, rgba(255, 255, 255, 0.72))"
                    borderColor="var(--glass-border)"
                    style={{
                      width: '100%',
                      height: '100%',
                      padding: '18px 18px',
                      justifyContent: 'flex-start',
                      backdropFilter: 'blur(14px)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 14,
                          background: 'var(--color-secondary-soft)',
                          color: 'var(--color-secondary-dark)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--color-heading)', fontFamily: 'var(--font-display)' }}>
                          <AnimatedCounter target={stat.target} suffix={stat.suffix} />
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          {stat.label}
                        </div>
                      </div>
                    </div>
                  </StarBorder>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 3. INTERACTIVE WEATHER-ADAPTIVE SIMULATOR DEMO */}
        <section id="weather-demo">
          <ScrollReveal>
            <div className="glass-panel" style={{ borderRadius: 'var(--radius-xl)', padding: '28px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <Badge variant="gold" style={{ marginBottom: 6 }}>Interactive Preview</Badge>
                  <h2 style={{ fontSize: '1.55rem' }}>Weather-Adaptive Itinerary Simulator</h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                    Toggle between clear skies and a snow squall to see how MUSAFIR adapts activities and budgets (illustrative mock scenario).
                  </p>
                </div>
                <TabPillGlide
                  layoutGroupId="landing-weather-sim"
                  activeValue={simMode}
                  onChange={setSimMode}
                  tabs={[
                    { value: 'clear', label: 'Clear Window', icon: Sun },
                    { value: 'blizzard', label: 'Snow Squall Alert', icon: CloudSnow },
                  ]}
                />
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={simMode}
                  initial={prefersReduced ? {} : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  className="grid-cards-2"
                >
                  <div style={{ padding: 18, borderRadius: 16, background: activeSim.bg, border: `1px solid ${activeSim.color}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: activeSim.color, fontWeight: 700, fontSize: '0.84rem', marginBottom: 8 }}>
                      {simMode === 'clear' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                      {activeSim.badge}
                    </div>
                    <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>{activeSim.label}</h3>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 10 }}>{activeSim.weather}</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.55 }}>
                      {activeSim.note}
                    </p>
                  </div>

                  <div style={{ padding: 18, borderRadius: 16, background: 'var(--color-surface-subtle)', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-secondary-dark)' }}>
                      {activeSim.planTitle}
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', fontSize: '0.86rem' }}>
                      {activeSim.activityA}
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', fontSize: '0.86rem', borderLeft: `3px solid ${activeSim.color}` }}>
                      {activeSim.activityB}
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-accent-text)' }}>
                      {activeSim.budgetImpact}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </section>

        {/* 4. POPULAR INDIAN DESTINATIONS (With Dynamic City Theme Hover/Tabs) */}
        <section id="indian-cities">
          <ScrollReveal>
            <div className="page-header" style={{ marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: '1.65rem' }}>Popular Indian Destinations</h2>
                <p className="page-subtitle">
                  Hover any city card or switch regional tabs to dynamically transform the entire backdrop theme.
                </p>
              </div>
              <Link to={isAuthenticated ? '/destinations' : '/login'}>
                <MagneticButton variant="outline" size="sm">
                  Explore All 21 Indian Cities <ArrowRight size={14} />
                </MagneticButton>
              </Link>
            </div>

            <div style={{ marginBottom: 20 }}>
              <TabPillGlide
                layoutGroupId="landing-india-zones"
                activeValue={indiaZoneTab}
                onChange={handleZoneTabChange}
                tabs={[
                  { value: 'ALL', label: 'All Regions' },
                  { value: 'Northern India', label: 'Northern India' },
                  { value: 'Western India', label: 'Western India' },
                  { value: 'Southern India', label: 'Southern India' },
                  { value: 'Eastern & Northeastern India', label: 'East & Northeast' },
                ]}
              />
            </div>
          </ScrollReveal>

          <div className="grid-cards-3">
            {filteredIndian.map((dest, idx) => {
              const media = getDestinationMedia(dest.destination_id);
              const fav = isFavourite(dest.destination_id);
              return (
                <ScrollReveal key={dest.destination_id} delay={idx * 0.05}>
                  <TiltGlassCard
                    onMouseEnter={() => setSceneId(dest.destination_id)}
                    style={{ padding: 0, overflow: 'hidden', height: '100%' }}
                  >
                    <div style={{ position: 'relative' }}>
                      <SafeImage
                        src={media.imageUrl}
                        alt={dest.destination_name}
                        label={dest.destination_name}
                        height={190}
                      />
                      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
                        <Badge variant="navy">{dest.state_region}</Badge>
                        {media.cityTheme?.vibeLabel && (
                          <Badge variant="gold">{media.cityTheme.vibeLabel.split(' ')[0]}</Badge>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavourite(dest.destination_id)}
                        aria-label={fav ? `Remove ${dest.destination_name} from favourites` : `Save ${dest.destination_name}`}
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          border: '1px solid rgba(255,255,255,0.55)',
                          background: 'rgba(12, 27, 45, 0.55)',
                          backdropFilter: 'blur(8px)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                          color: fav ? '#F43F5E' : '#FFFFFF',
                        }}
                      >
                        <Heart size={16} fill={fav ? '#F43F5E' : 'none'} />
                      </button>
                    </div>

                    <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <h3 style={{ fontSize: '1.16rem' }}>{dest.destination_name}</h3>
                        <span style={{ fontWeight: 700, color: 'var(--color-secondary-dark)', fontSize: '0.88rem' }}>
                          {formatMoney(dest.average_budget, dest.currency)}/day
                        </span>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                        {media.tagline}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--color-text)' }}>
                        <span>Season: {formatMonthRange(dest.best_season)}</span>
                        <span>{media.recommendedDays}</span>
                      </div>
                      <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <Link to={destTarget(dest.destination_id)}>
                          <Button variant="primary" size="sm" style={{ width: '100%' }}>
                            Explore Destination <ArrowRight size={14} />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </TiltGlassCard>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 5. INTERNATIONAL ESCAPES */}
        <section>
          <ScrollReveal>
            <div className="page-header" style={{ marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: '1.65rem' }}>International Winter Escapes</h2>
                <p className="page-subtitle">
                  Swiss Alps, Paris boulevards, Tokyo winter skylines, Hokkaido powder, and Arctic auroras.
                </p>
              </div>
              <Link to={isAuthenticated ? '/destinations' : '/login'}>
                <Button variant="ghost" size="sm">
                  <Globe size={15} /> Browse Global Catalog
                </Button>
              </Link>
            </div>
          </ScrollReveal>

          <div style={{ height: 600, width: '100%' }}>
            <CircularCarousel
              items={[
                ...internationalDestinations.map((dest) => {
                  const media = getDestinationMedia(dest.destination_id);
                  return {
                    src: media.imageUrl,
                    alt: dest.destination_name,
                    title: dest.destination_name,
                    subtitle: `${dest.country} · ${formatMoney(dest.average_budget, dest.currency)}/day · ${media.recommendedDays}`,
                    destinationId: dest.destination_id,
                  };
                }),
                {
                  src: 'https://images.unsplash.com/photo-1520769669658-f07657f5a307?w=900&q=80&auto=format&fit=crop',
                  alt: 'Reykjavik',
                  title: 'Reykjavik',
                  subtitle: 'Iceland · 230 €/day · 4–6 Days',
                },
                {
                  src: 'https://images.unsplash.com/photo-1513581166391-887a96ddeafd?w=900&q=80&auto=format&fit=crop',
                  alt: 'Banff',
                  title: 'Banff',
                  subtitle: 'Canada · $210/day · 4–5 Days',
                },
                {
                  src: 'https://images.unsplash.com/photo-1542640244-7e672d6cef4e?w=900&q=80&auto=format&fit=crop',
                  alt: 'Sapporo',
                  title: 'Sapporo',
                  subtitle: 'Japan · ¥18,500/day · 4–5 Days',
                },
              ]}
              preset="cylinder"
              cardWidth={340}
              aspectRatio={1.15}
              gap={42}
              captions
              onChange={(idx) => {
                const dest = internationalDestinations[idx];
                if (dest) setSceneId(dest.destination_id);
              }}
              onItemClick={(item) => {
                if (item?.destinationId) {
                  navigate(destTarget(item.destinationId));
                } else {
                  navigate(isAuthenticated ? '/destinations' : '/login');
                }
              }}
            />
          </div>
        </section>

        {/* 6. WHY MUSAFIR + HOW IT WORKS */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <ScrollReveal>
            <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
              <h2 style={{ fontSize: '1.65rem', marginBottom: 8 }}>Complete Travel-Planning Toolkit</h2>
              <p style={{ color: 'var(--color-text-muted)' }}>
                Every module connects seamlessly from destination discovery to packing readiness.
              </p>
            </div>
          </ScrollReveal>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', padding: '12px 0 20px' }}>
            <BounceCards
              items={[
                { icon: Compass, title: 'Smart Destination Discovery', desc: 'Search 28 cities & 110+ attractions by budget, season, Indian region, and travel style.' },
                { icon: CalendarRange, title: 'Interactive Timeline & History', desc: 'Morning, afternoon, and evening slots with activity reordering and version rollback.' },
                { icon: CloudSnow, title: 'Weather & What-If Simulations', desc: 'Test blizzard or wind scenarios and preview alternative indoor plans before travel.' },
                { icon: Wallet, title: 'Recharts Budget Breakdown', desc: 'Compare accommodation, transport, food, activities, and shopping across versions.' },
                { icon: Backpack, title: 'Season-Aware Packing List', desc: 'Smart cold-weather gear suggestions with completion readiness progress.' },
                { icon: Users, title: 'Group Trip Coordination', desc: 'Invite squad members, link shared group trips, and split budget per member.' },
              ]}
              containerWidth="100%"
              containerHeight={320}
              cardSize={230}
              cardHeight={220}
              spread={145}
              rotation={8}
              arc={24}
              animationDelay={0.2}
              animationStagger={0.07}
              bounciness={0.65}
              pushDistance={120}
              hoverScale={1.08}
              borderWidth={1}
              borderColor="var(--glass-border)"
              cardBackground="var(--glass-bg, rgba(255, 255, 255, 0.78))"
              radius={20}
              style={{ maxWidth: 1080 }}
              renderItem={(feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    style={{
                      height: '100%',
                      padding: '20px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      backdropFilter: 'blur(14px)',
                    }}
                  >
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'var(--color-secondary-soft)',
                        color: 'var(--color-secondary-dark)',
                        display: 'grid',
                        placeItems: 'center',
                        marginBottom: 12,
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <h3 style={{ fontSize: '0.98rem', marginBottom: 6, lineHeight: 1.3 }}>{feat.title}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', lineHeight: 1.5, margin: 0 }}>
                      {feat.desc}
                    </p>
                  </div>
                );
              }}
            />
          </div>

          <ScrollReveal>
            <div className="glass-panel" style={{ borderRadius: 'var(--radius-xl)', padding: '28px 26px' }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 20, textAlign: 'center' }}>
                How It Works in 4 Steps
              </h2>
              <div
                className="grid-stats"
                onMouseEnter={() => setStepHovered(true)}
                onMouseLeave={() => setStepHovered(false)}
              >
                {[
                  { step: '01', icon: Compass, title: 'Choose City & Vibe', desc: 'Explore Indian & international cities with seasonal permit notes.' },
                  { step: '02', icon: CalendarRange, title: 'Create Trip Record', desc: 'Set dates, budget, travellers, and interests in WT_Trips_dev.' },
                  { step: '03', icon: CloudSnow, title: 'Simulate & Adapt', desc: 'Run weather checks and swap outdoor activities before storms hit.' },
                  { step: '04', icon: Backpack, title: 'Pack & Travel Together', desc: 'Track checklist completion and group trip budgets in sync.' },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeStepIdx;
                  const isDone = idx < activeStepIdx;
                  return (
                    <motion.div
                      key={item.step}
                      onMouseEnter={() => setActiveStepIdx(idx)}
                      onClick={() => setActiveStepIdx(idx)}
                      animate={{
                        y: isActive ? -6 : 0,
                        scale: isActive ? 1.02 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                      style={{
                        position: 'relative',
                        padding: 20,
                        borderRadius: 16,
                        background: isActive ? 'rgba(255, 255, 255, 0.92)' : 'var(--color-surface-subtle)',
                        border: isActive ? '1.5px solid var(--color-primary)' : '1px solid var(--glass-border)',
                        boxShadow: isActive ? '0 14px 32px -10px rgba(37, 99, 235, 0.25)' : 'none',
                        cursor: 'pointer',
                        height: '100%',
                        transition: 'background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, position: 'relative' }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 12,
                            background: isActive ? 'var(--color-primary)' : 'var(--color-secondary-soft)',
                            color: isActive ? '#ffffff' : 'var(--color-secondary-dark)',
                            display: 'grid',
                            placeItems: 'center',
                            zIndex: 1,
                            transition: 'background 0.3s ease, color 0.3s ease',
                          }}
                        >
                          <Icon size={19} />
                        </div>
                        <div
                          style={{
                            flex: 1,
                            height: 2,
                            margin: '0 10px',
                            background: isDone || isActive ? 'var(--color-primary)' : 'var(--glass-border)',
                            opacity: isDone || isActive ? 0.65 : 0.45,
                            transition: 'background 0.35s ease, opacity 0.35s ease',
                          }}
                        />
                        <span
                          style={{
                            fontSize: '0.95rem',
                            fontWeight: 700,
                            color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
                            opacity: isActive ? 1 : 0.6,
                            transition: 'color 0.3s ease, opacity 0.3s ease',
                          }}
                        >
                          {item.step}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          letterSpacing: '0.05em',
                          marginBottom: 10,
                          background: isActive ? 'rgba(37, 99, 235, 0.12)' : 'var(--color-secondary-soft)',
                          color: isActive ? 'var(--color-primary)' : 'var(--color-secondary-dark)',
                          transition: 'background 0.3s ease, color 0.3s ease',
                        }}
                      >
                        {isActive && (
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: 'var(--color-primary)',
                            }}
                          />
                        )}
                        STEP {item.step}
                      </div>

                      <h3 style={{ fontSize: '1.04rem', marginBottom: 6 }}>{item.title}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5, margin: 0 }}>
                        {item.desc}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 7. FINAL CTA */}
        <ScrollReveal>
          <section
            style={{
              borderRadius: 'var(--radius-xl)',
              background: 'linear-gradient(135deg, rgba(12, 27, 45, 0.9) 0%, rgba(20, 43, 69, 0.88) 55%, rgba(37, 99, 235, 0.72) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              backdropFilter: 'blur(20px)',
              color: '#FFFFFF',
              padding: '42px 32px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ maxWidth: 620 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#FDE68A', fontWeight: 700, marginBottom: 8 }}>
                <ShieldCheck size={15} /> Instant Demo Login Available · Zero Backend Setup Needed
              </div>
              <h2 style={{ color: '#FFFFFF', fontSize: '1.85rem', marginBottom: 8 }}>
                Experience the Full MUSAFIR Workspace Now
              </h2>
              <p style={{ color: '#C7DCF0', fontSize: '0.96rem' }}>
                Sign in with one click on the demo account to test all 28 cities, interactive itineraries,
                weather adaptations, budget charts, and group trips.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to={isAuthenticated ? '/dashboard' : '/login'}>
                <MagneticButton variant="accent" size="lg">
                  Launch Interactive App <ArrowRight size={17} />
                </MagneticButton>
              </Link>
              <Link to={isAuthenticated ? '/destinations' : '/register'}>
                <Button
                  variant="outline"
                  size="lg"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.32)',
                  }}
                >
                  Create Mock Account
                </Button>
              </Link>
            </div>
          </section>
        </ScrollReveal>

        {/* Interactive Polaroid Postcards & Scroll-Linked Itinerary Route */}
        <ScrollReveal>
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 32,
              alignItems: 'center',
              padding: '28px 0 12px',
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#e5b45b',
                }}
              >
                Illustrative Winter Route
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.75rem',
                  margin: '8px 0 18px',
                  color: 'var(--color-heading)',
                }}
              >
                Day-by-Day Alpine Progression
              </h2>
              <ScrollItineraryRoute />
            </div>

            <AnimatedContent distance={60} direction="vertical" duration={0.8} blur={4}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    color: '#7dd3fc',
                    marginBottom: 14,
                  }}
                >
                  Interactive Postcard Stack
                </span>
              <PolaroidStack
                items={FEATURED_SHOWCASE_IDS.slice(0, 5).map((id) => {
                  const media = getDestinationMedia(id);
                  const dest = destinations.find((d) => d.destination_id === id);
                  return {
                    id,
                    title: dest?.destination_name || id.replace('dst_in_', '').replace('dst_ch_', '').replace('dst_fr_', '').replace('dst_no_', '').toUpperCase(),
                    subtitle: dest?.country || 'Winter Destination',
                    image: media?.imageUrl || dest?.image_url,
                  };
                })}
              />
            </div>
            </AnimatedContent>

          {/* 7. VISUAL DESTINATION GALLERY — GridMotion */}
          <div style={{ position: 'relative', width: '100%', height: 340, marginTop: 32, borderRadius: 20, overflow: 'hidden' }}>
            <GridMotion
              items={FEATURED_SHOWCASE_IDS.map((id) => {
                const media = getDestinationMedia(id);
                const dest = destinations.find((d) => d.destination_id === id);
                return media?.imageUrl || dest?.image_url || dest?.destination_name || id;
              })}
              rows={3}
              speed={20}
              dim={0.3}
              fade={0.55}
              spotlight={0.6}
            />
          </div>
          </section>
        </ScrollReveal>
      </main>

      <HorizonFooter />
    </div>
  );
}
