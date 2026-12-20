import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ThermometerSnowflake,
  Calendar,
  PlusCircle,
  Sparkles,
  Heart,
  AlertTriangle,
  CloudSnow,
  Wind,
  Droplets,
  Compass,
  Info,
  MapPin,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { destinationService } from '../../services/destinations/destinationService';
import { useFavourites } from '../../context/FavouritesContext';
import { useToast } from '../../context/ToastContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import {
  MagneticButton,
  SkeletonHandoff,
  TabPillGlide,
  TiltGlassCard,
} from '../../components/animations';
import { Card } from '../../components/common/Card';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';
import {
  formatMoney,
  formatMonthList,
  formatMonthRange,
  formatTempRange,
} from '../../utils/formatters';

export function DestinationDetailsPage() {
  const { destinationId } = useParams();
  const { isFavourite, toggleFavourite, recordViewed } = useFavourites();
  const { showToast } = useToast();
  const { setSceneId, setTabMood, cityTheme } = useDynamicBackground();
  const prefersReduced = useReducedMotion();

  const [data, setData] = useState(null);
  const [selectedAttraction, setSelectedAttraction] = useState(null);
  const [citySectionTab, setCitySectionTab] = useState('all'); // all | overview | attractions | weather
  const [attrFilter, setAttrFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDestination = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await destinationService.getDestination(destinationId);
      if (!res) throw new Error('Destination not found in WT_Destinations_dev.');
      setData(res);
      setSelectedAttraction(res.attractions[0] || null);
      recordViewed(destinationId);
      setSceneId(destinationId);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDestination();
  }, [destinationId]);

  useEffect(() => {
    const moodMap = {
      all: 'overview',
      overview: 'overview',
      attractions: 'itinerary',
      weather: 'weather',
    };
    setTabMood(moodMap[citySectionTab] || 'overview');
    return () => setTabMood('default');
  }, [citySectionTab, setTabMood]);

  if (error) return <ErrorState message={error} onRetry={loadDestination} />;

  const destination = data?.destination;
  const attractions = data?.attractions || [];
  const media = getDestinationMedia(destinationId);
  const fav = isFavourite(destinationId);

  const categories = ['ALL', ...new Set(attractions.map((a) => a.category))];
  const visibleAttractions =
    attrFilter === 'ALL'
      ? attractions
      : attractions.filter((a) => a.category === attrFilter);

  const handleToggleFav = () => {
    toggleFavourite(destinationId);
    showToast(
      fav ? `Removed ${destination?.destination_name} from Saved.` : `Saved ${destination?.destination_name} to Favourites!`,
      fav ? 'info' : 'success'
    );
  };

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      {destination && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <Link to="/destinations">
              <Button variant="ghost" size="sm">
                <ArrowLeft size={16} /> Back to Destinations
              </Button>
            </Link>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge variant="gold">
                <Sparkles size={12} /> Theme: {cityTheme.vibeLabel}
              </Badge>
              <Button variant={fav ? 'secondary' : 'outline'} size="sm" onClick={handleToggleFav}>
                <Heart size={15} fill={fav ? '#F43F5E' : 'none'} color={fav ? '#F43F5E' : 'currentColor'} />
                {fav ? 'Saved in Favourites' : 'Save Destination'}
              </Button>
              <Link to={`/trips/create?destinationId=${destination.destination_id}`}>
                <MagneticButton variant="primary">
                  <PlusCircle size={17} /> Start Planning
                </MagneticButton>
              </Link>
            </div>
          </div>

          {/* Dynamic Destination-Specific Hero Background */}
          <DestinationBackdrop
            destinationId={destination.destination_id}
            label={destination.destination_name}
            height={340}
          >
            <div
              style={{
                padding: '32px 32px 28px',
                minHeight: 340,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Badge variant="gold">{media.indiaZone}</Badge>
                  <Badge variant="navy" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
                    {destination.state_region}, {destination.country}
                  </Badge>
                </div>
                <StatusBadge status={destination.status} />
              </div>

              <div>
                <h1 className="genz-gradient-text" style={{ fontSize: 'clamp(1.9rem, 3.4vw, 2.75rem)', fontWeight: 800 }}>
                  {destination.destination_name}
                </h1>
                <p style={{ color: '#E2EFFC', fontSize: '1rem', maxWidth: 680, marginTop: 8 }}>
                  {media.tagline}
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: 12,
                }}
              >
                <div className="glass-panel-dark" style={{ padding: '12px 14px', borderRadius: 12, color: '#fff' }}>
                  <div style={{ fontSize: '0.73rem', color: '#B4D1EE' }}>Best Time to Visit</div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                    <Calendar size={15} color="#E5B45B" />
                    {formatMonthRange(destination.best_season)}
                  </div>
                </div>
                <div className="glass-panel-dark" style={{ padding: '12px 14px', borderRadius: 12, color: '#fff' }}>
                  <div style={{ fontSize: '0.73rem', color: '#B4D1EE' }}>Temperature Range</div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                    <ThermometerSnowflake size={15} color="#65A9D8" />
                    {formatTempRange(destination.temperature_range)}
                  </div>
                </div>
                <div className="glass-panel-dark" style={{ padding: '12px 14px', borderRadius: 12, color: '#fff' }}>
                  <div style={{ fontSize: '0.73rem', color: '#B4D1EE' }}>Approx. Daily Budget</div>
                  <div style={{ fontWeight: 700, marginTop: 3 }}>
                    {formatMoney(destination.average_budget, destination.currency)} · {media.recommendedDays}
                  </div>
                </div>
                <div className="glass-panel-dark" style={{ padding: '12px 14px', borderRadius: 12, color: '#fff' }}>
                  <div style={{ fontSize: '0.73rem', color: '#B4D1EE' }}>Mock Weather Snapshot</div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                    <CloudSnow size={15} color="#93C5FD" />
                    {media.mockWeather.temp}°C · {media.mockWeather.condition}
                  </div>
                </div>
              </div>
            </div>
          </DestinationBackdrop>

          {/* City Section Tabs (updates ambient background mood dynamically) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <TabPillGlide
              layoutGroupId={`city-section-tabs-${destinationId}`}
              activeValue={citySectionTab}
              onChange={setCitySectionTab}
              tabs={[
                { value: 'all', label: 'Complete City View', icon: Compass },
                { value: 'overview', label: 'Overview & Tips', icon: Info },
                { value: 'attractions', label: 'Attractions & Spots', icon: MapPin, count: attractions.length },
                { value: 'weather', label: 'Weather & Advisories', icon: CloudSnow },
              ]}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={citySectionTab}
              initial={prefersReduced ? {} : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 22 }}
            >
              {media.advisory && (citySectionTab === 'all' || citySectionTab === 'weather') && (
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 14,
                    background: 'var(--color-accent-soft)',
                    border: '1px solid rgba(229, 180, 91, 0.5)',
                    color: 'var(--color-accent-text)',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <AlertTriangle size={20} style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: '0.9rem' }}>
                    <strong>Seasonal Access & Permit Advisory:</strong> {media.advisory}
                  </div>
                </div>
              )}

              {/* Overview & Weather Cards */}
              {(citySectionTab === 'all' || citySectionTab === 'overview' || citySectionTab === 'weather') && (
                <div className="grid-cards-2">
                  {(citySectionTab === 'all' || citySectionTab === 'overview') && (
                    <TiltGlassCard style={{ height: '100%' }}>
                      <div className="wt-card-header">
                        <h2 className="wt-card-title">City Overview & Travel Tips</h2>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {media.travelTypes.map((tt) => (
                            <Badge key={tt} variant="navy">
                              <Compass size={12} /> {tt}
                            </Badge>
                          ))}
                          {(destination.experience_tags || []).map((t) => (
                            <Badge key={t} variant="glacier">
                              #{t}
                            </Badge>
                          ))}
                        </div>
                        <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6, fontSize: '0.9rem', color: 'var(--color-text)' }}>
                          {(media.travelTips || []).map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-light)' }}>
                          <code>destination_id</code>: {destination.destination_id} · Coords: {destination.latitude},{' '}
                          {destination.longitude} ({destination.timezone})
                        </div>
                      </div>
                    </TiltGlassCard>
                  )}

                  {(citySectionTab === 'all' || citySectionTab === 'weather') && (
                    <TiltGlassCard style={{ height: '100%' }}>
                      <div className="wt-card-header">
                        <h2 className="wt-card-title">Destination Weather Guidance</h2>
                        <Badge variant="gold">Mock Weather Preview</Badge>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                          <span style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--color-heading)' }}>
                            {media.mockWeather.temp}°C
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>
                            {media.mockWeather.condition}
                          </span>
                        </div>
                        <div className="form-grid-2" style={{ gap: 10 }}>
                          <div style={{ padding: 10, borderRadius: 10, background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Wind size={16} color="var(--color-secondary-dark)" />
                            Wind: <strong>{media.mockWeather.wind} km/h</strong>
                          </div>
                          <div style={{ padding: 10, borderRadius: 10, background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Droplets size={16} color="var(--color-secondary-dark)" />
                            Precip: <strong>{media.mockWeather.precip}%</strong>
                          </div>
                        </div>
                        <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                          Suggested winter gear & live trip weather snapshots are attached automatically once you start planning a trip to{' '}
                          <strong>{destination.destination_name}</strong>.
                        </p>
                      </div>
                    </TiltGlassCard>
                  )}
                </div>
              )}

              {/* Attractions Listing & Detail Inspector */}
              {(citySectionTab === 'all' || citySectionTab === 'attractions') && (
                <div className="grid-dashboard">
                  <Card
                    title={`Popular Attractions & Suggested Activities (${visibleAttractions.length})`}
                    action={
                      <TabPillGlide
                        layoutGroupId="attr-category-pills"
                        activeValue={attrFilter}
                        onChange={setAttrFilter}
                        tabs={categories.map((c) => ({ value: c, label: c }))}
                      />
                    }
                  >
                    {visibleAttractions.length === 0 ? (
                      <EmptyState
                        title="No attractions in this category"
                        description="Switch category tabs above to view all attractions."
                      />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {visibleAttractions.map((attr) => {
                          const active = selectedAttraction?.attraction_id === attr.attraction_id;
                          const hasWarning = String(attr.seasonal_availability?.notes || '').includes('ADVISORY');
                          return (
                            <motion.button
                              key={attr.attraction_id}
                              type="button"
                              whileHover={prefersReduced ? {} : { x: 4 }}
                              onClick={() => setSelectedAttraction(attr)}
                              style={{
                                textAlign: 'left',
                                padding: '14px 16px',
                                borderRadius: 12,
                                border: active
                                  ? '2px solid var(--color-secondary-dark)'
                                  : '1px solid var(--color-border)',
                                background: active
                                  ? 'var(--color-secondary-soft)'
                                  : 'var(--color-surface-subtle)',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                                    {attr.attraction_name}
                                  </span>
                                  {hasWarning && (
                                    <Badge variant="warning">Permit / Seasonal Note</Badge>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 3 }}>
                                  {attr.category} · Open: {formatMonthList(attr.seasonal_availability?.open_months)}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                                  {Number(attr.estimated_cost) === 0
                                    ? 'Free'
                                    : formatMoney(attr.estimated_cost, attr.currency)}
                                </div>
                                <StatusBadge status={attr.status} />
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  <Card title="Attraction Inspector">
                    {!selectedAttraction ? (
                      <p style={{ color: 'var(--color-text-muted)' }}>
                        Select an attraction to view seasonal availability, pricing, and advisories.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <h3 style={{ fontSize: '1.15rem' }}>{selectedAttraction.attraction_name}</h3>
                          <Badge variant="gold">{selectedAttraction.category}</Badge>
                        </div>
                        <div
                          style={{
                            padding: 14,
                            borderRadius: 10,
                            background: 'var(--color-surface-subtle)',
                            border: '1px solid var(--color-border)',
                            display: 'grid',
                            gap: 8,
                            fontSize: '0.88rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>Estimated Entry / Activity Cost</span>
                            <strong>
                              {Number(selectedAttraction.estimated_cost) === 0
                                ? 'Free Entry'
                                : formatMoney(selectedAttraction.estimated_cost, selectedAttraction.currency)}
                            </strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>Open Months</span>
                            <strong>
                              {formatMonthList(selectedAttraction.seasonal_availability?.open_months)}
                            </strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>Coordinates</span>
                            <span>
                              {selectedAttraction.latitude}, {selectedAttraction.longitude}
                            </span>
                          </div>
                        </div>
                        {selectedAttraction.seasonal_availability?.notes && (
                          <div
                            style={{
                              padding: 12,
                              borderRadius: 10,
                              background: 'var(--color-accent-soft)',
                              fontSize: '0.86rem',
                              color: 'var(--color-accent-text)',
                              display: 'flex',
                              gap: 8,
                            }}
                          >
                            <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{selectedAttraction.seasonal_availability.notes}</span>
                          </div>
                        )}
                        <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                          <code>attraction_id</code>: {selectedAttraction.attraction_id}
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </SkeletonHandoff>
  );
}
