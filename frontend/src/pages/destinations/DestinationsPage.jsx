import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  ThermometerSnowflake,
  Calendar,
  ArrowRight,
  Heart,
  Sparkles,
  Flame,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { destinationService } from '../../services/destinations/destinationService';
import { aiService } from '../../services/ai/aiService';
import { useFavourites } from '../../context/FavouritesContext';
import { useToast } from '../../context/ToastContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import {
  ExpandableSearch,
  TabPillGlide,
  SkeletonHandoff,
  MagneticButton,
} from '../../components/animations';
import FlipCard from '../../components/reactbits/FlipCard';
import { Card } from '../../components/common/Card';
import { Select } from '../../components/common/Input';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SafeImage } from '../../components/common/SafeImage';
import {
  getDestinationMedia,
  preloadDestinationImages,
} from '../../data/presentation/destinationMedia';
import {
  formatMoney,
  formatMonthRange,
  formatTempRange,
} from '../../utils/formatters';

const TRAVEL_TYPES = ['ALL', 'Adventure', 'Nature', 'Historical', 'Religious', 'Romantic', 'Family'];

export function DestinationsPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const { favourites, recentlyViewed, isFavourite, toggleFavourite } = useFavourites();
  const { showToast } = useToast();
  const { setSceneId, cityTheme } = useDynamicBackground();

  const [allDestinations, setAllDestinations] = useState([]);
  const [allAttractions, setAllAttractions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [collectionTab, setCollectionTab] = useState(initialTab);
  const [search, setSearch] = useState(initialQuery);
  const [countryCode, setCountryCode] = useState('ALL');
  const [indiaZone, setIndiaZone] = useState('ALL');
  const [regionCode, setRegionCode] = useState('ALL');
  const [month, setMonth] = useState('ALL');
  const [budgetTier, setBudgetTier] = useState('ALL');
  const [aiRecLoading, setAiRecLoading] = useState(false);
  const [aiRecs, setAiRecs] = useState([]);
  const [travelType, setTravelType] = useState('ALL');
  const [sortBy, setSortBy] = useState('recommended');

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [data, attrs] = await Promise.all([
        destinationService.listDestinations({ sortBy: 'recommended' }),
        destinationService.listAllAttractions(),
      ]);
      setAllDestinations(data);
      setAllAttractions(attrs);
      setFiltered(data);
      preloadDestinationImages(data.slice(0, 8).map((d) => d.destination_id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    let active = true;
    destinationService
      .listDestinations({
        search,
        country_code: countryCode,
        indiaZone,
        region_code: regionCode,
        month,
        budgetTier,
        travelType,
        sortBy,
      })
      .then((res) => {
        if (active) setFiltered(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [search, countryCode, indiaZone, regionCode, month, budgetTier, travelType, sortBy]);

  useEffect(() => {
    if (filtered.length > 0) {
      setSceneId(filtered[0].destination_id);
    }
  }, [indiaZone, collectionTab, travelType]);

  const attractionsByDest = useMemo(() => {
    const map = {};
    allAttractions.forEach((a) => {
      if (!map[a.destination_id]) map[a.destination_id] = [];
      map[a.destination_id].push(a);
    });
    return map;
  }, [allAttractions]);

  const countries = useMemo(() => {
    const map = new Map();
    allDestinations.forEach((d) => map.set(d.country_code, d.country));
    return Array.from(map.entries()).map(([value, label]) => ({
      value,
      label: `${label} (${value})`,
    }));
  }, [allDestinations]);

  const regions = useMemo(() => {
    const source =
      countryCode === 'ALL'
        ? allDestinations
        : allDestinations.filter((d) => d.country_code === countryCode);
    const map = new Map();
    source.forEach((d) => map.set(d.region_code, `${d.state_region} (${d.region_code})`));
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [allDestinations, countryCode]);

  const displayed = useMemo(() => {
    if (collectionTab === 'featured') {
      return filtered.filter((d) => getDestinationMedia(d.destination_id).isFeatured);
    }
    if (collectionTab === 'trending') {
      return filtered.filter((d) => getDestinationMedia(d.destination_id).isTrending);
    }
    if (collectionTab === 'saved') {
      return filtered.filter((d) => favourites.includes(d.destination_id));
    }
    if (collectionTab === 'recent') {
      const order = new Map(recentlyViewed.map((id, i) => [id, i]));
      return filtered
        .filter((d) => order.has(d.destination_id))
        .sort((a, b) => order.get(a.destination_id) - order.get(b.destination_id));
    }
    return filtered;
  }, [filtered, collectionTab, favourites, recentlyViewed]);

  const handleAiRecommend = async () => {
    setAiRecLoading(true);
    try {
      const budgetMap = { LOW: 18000, MEDIUM: 40000, HIGH: 90000, ALL: 35000 };
      const res = await aiService.recommendDestinations({
        preferred_climate: 'snowy winter',
        budget: budgetMap[budgetTier] || 35000,
        currency: 'INR',
        interests: travelType !== 'ALL' ? [travelType] : ['Snowfall', 'Sightseeing'],
        duration_days: 4,
        travel_style: travelType !== 'ALL' ? travelType.toLowerCase() : 'balanced',
        starting_location: 'Mumbai',
      });
      setAiRecs(res?.recommendations || []);
      showToast(`AI recommended ${(res?.recommendations || []).length} winter destinations.`, 'success');
    } catch (err) {
      showToast(err.message || 'AI recommendation failed.', 'error');
    } finally {
      setAiRecLoading(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCountryCode('ALL');
    setIndiaZone('ALL');
    setRegionCode('ALL');
    setMonth('ALL');
    setBudgetTier('ALL');
    setTravelType('ALL');
    setSortBy('recommended');
    setCollectionTab('all');
  };

  const handleToggleFav = (dest) => {
    const wasFav = isFavourite(dest.destination_id);
    toggleFavourite(dest.destination_id);
    showToast(
      wasFav
        ? `Removed ${dest.destination_name} from Saved Destinations.`
        : `Saved ${dest.destination_name} to Favourites.`,
      wasFav ? 'info' : 'success'
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Destination Discovery</h1>
          <p className="page-subtitle">
            Active city theme: <strong style={{ color: 'var(--color-secondary-dark)' }}>{cityTheme.vibeLabel}</strong> — hover or filter any city to shift the atmosphere.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <ExpandableSearch
            value={search}
            onChange={setSearch}
            placeholder="Search city or attraction..."
            expandedWidth={290}
            ariaLabel="Search destinations or attractions"
          />
          <Button variant="secondary" size="sm" onClick={handleAiRecommend} disabled={aiRecLoading}>
            <Sparkles size={15} /> {aiRecLoading ? 'Thinking...' : 'AI Recommend'}
          </Button>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            Reset All
          </Button>
        </div>
      </div>

      {aiRecs.length > 0 && (
        <Card title="AI Personalized Destination Recommendations" action={<Badge variant="gold">AI Powered</Badge>}>
          <div className="grid-cards-3">
            {aiRecs.map((rec, i) => (
              <div key={i} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-surface-elevated)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{rec.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: 6 }}>{rec.country_and_region} • {rec.suitable_duration}</div>
                <div style={{ fontSize: '0.84rem', marginBottom: 6 }}>{rec.why_it_matches}</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Est. Budget: {rec.estimated_budget_range}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Gliding Collection Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <TabPillGlide
          layoutGroupId="dest-collection-tabs"
          activeValue={collectionTab}
          onChange={setCollectionTab}
          tabs={[
            { value: 'all', label: 'All', count: filtered.length },
            { value: 'featured', label: 'Featured', icon: Sparkles },
            { value: 'trending', label: 'Trending', icon: Flame },
            { value: 'saved', label: 'Saved', icon: Heart, count: favourites.length },
            { value: 'recent', label: 'Recently Viewed', icon: Clock, count: recentlyViewed.length },
          ]}
        />

        <TabPillGlide
          layoutGroupId="dest-travel-types"
          activeValue={travelType}
          onChange={setTravelType}
          tabs={TRAVEL_TYPES.map((t) => ({ value: t, label: t === 'ALL' ? 'All Styles' : t }))}
        />
      </div>

      {/* Frosted Filters Bar */}
      <Card>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 14,
            alignItems: 'end',
          }}
        >
          <Select
            label="Country"
            value={countryCode}
            onChange={(e) => {
              setCountryCode(e.target.value);
              setRegionCode('ALL');
            }}
          >
            <option value="ALL">All Countries</option>
            {countries.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>

          <Select
            label="India Region"
            value={indiaZone}
            onChange={(e) => setIndiaZone(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Zones' },
              { value: 'Northern India', label: 'Northern India' },
              { value: 'Western India', label: 'Western India' },
              { value: 'Southern India', label: 'Southern India' },
              { value: 'Eastern & Northeastern India', label: 'East & Northeast India' },
              { value: 'International', label: 'International' },
            ]}
          />

          <Select
            label="State / Region (GSI2)"
            value={regionCode}
            onChange={(e) => setRegionCode(e.target.value)}
          >
            <option value="ALL">All States</option>
            {regions.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>

          <Select
            label="Budget Tier"
            value={budgetTier}
            onChange={(e) => setBudgetTier(e.target.value)}
            options={[
              { value: 'ALL', label: 'Any Budget' },
              { value: 'BUDGET', label: 'Budget (≤ ₹4,500/day)' },
              { value: 'MID_RANGE', label: 'Mid-Range (₹4,500–6,000)' },
              { value: 'LUXURY', label: 'Premium / International' },
            ]}
          />

          <Select
            label="Travel Season Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            options={[
              { value: 'ALL', label: 'Any Month' },
              { value: '10', label: 'October' },
              { value: '11', label: 'November' },
              { value: '12', label: 'December' },
              { value: '1', label: 'January' },
              { value: '2', label: 'February' },
              { value: '3', label: 'March' },
            ]}
          />

          <Select
            label="Sort By"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'recommended', label: 'Recommended' },
              { value: 'popularity', label: 'Most Popular' },
              { value: 'budget_asc', label: 'Lowest Daily Budget' },
            ]}
          />
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={fetchAll} />
      ) : (
        <SkeletonHandoff loading={loading} skeletonCount={6}>
          {displayed.length === 0 ? (
            <EmptyState
              icon={collectionTab === 'saved' ? Heart : Search}
              title={
                collectionTab === 'saved'
                  ? 'No saved destinations yet'
                  : 'No destinations match your filters'
              }
              description={
                collectionTab === 'saved'
                  ? 'Tap the heart button on any destination card to save it here.'
                  : 'Try clearing some filters or searching for another city or attraction.'
              }
              action={<Button onClick={resetFilters}>Show All Destinations</Button>}
            />
          ) : (
            <>
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#7dd3fc', marginBottom: 10 }}>
                  Interactive Winter Spotlight · Click or Drag to Flip
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'flex-start' }}>
                  {displayed.slice(0, 3).map((dest) => {
                    const media = getDestinationMedia(dest.destination_id);
                    return (
                      <FlipCard
                        key={`flip-${dest.destination_id}`}
                        width={260}
                        height={310}
                        radius={18}
                        background="#0f172a"
                        color="#f8fafc"
                        tiltMax={10}
                        glareOpacity={0.18}
                        front={
                          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                            <SafeImage
                              src={media.imageUrl}
                              alt={dest.destination_name}
                              label={dest.destination_name}
                              height={310}
                            />
                            <div
                              style={{
                                position: 'absolute',
                                inset: 0,
                                background: 'linear-gradient(to top, rgba(15,23,42,0.9) 0%, transparent 55%)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-end',
                                padding: 16,
                              }}
                            >
                              <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>{dest.destination_name}</div>
                              <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                                {dest.country === 'India' ? dest.state_region : dest.country} · {formatTempRange(dest.temperature_range)}
                              </div>
                            </div>
                          </div>
                        }
                        back={
                          <div style={{ padding: 18, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                              <Badge variant="navy">{dest.country}</Badge>
                              <h4 style={{ margin: '10px 0 6px', fontSize: '1.05rem', color: '#f8fafc' }}>{dest.destination_name}</h4>
                              <p style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                                {dest.description || `Ideal winter escape for ${formatMonthRange(dest.best_months)}.`}
                              </p>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                              <div>Best: {formatMonthRange(dest.best_months)}</div>
                              <div>Est. Budget: {formatMoney(dest.avg_daily_budget_inr || 4500)}/day</div>
                            </div>
                          </div>
                        }
                      />
                    );
                  })}
                </div>
              </div>
              <div className="grid-cards-3">
              {displayed.map((dest) => {
                const media = getDestinationMedia(dest.destination_id);
                const attrs = attractionsByDest[dest.destination_id] || [];
                const fav = isFavourite(dest.destination_id);

                return (
                  <Card
                    key={dest.destination_id}
                    interactive
                    onMouseEnter={() => setSceneId(dest.destination_id)}
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div style={{ position: 'relative' }}>
                      <SafeImage
                        src={media.imageUrl}
                        alt={dest.destination_name}
                        label={dest.destination_name}
                        height={195}
                      />
                      <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', gap: 6 }}>
                        <Badge variant="navy">
                          {dest.country === 'India' ? dest.state_region : dest.country}
                        </Badge>
                        {media.isTrending && <Badge variant="gold">Trending</Badge>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFav(dest)}
                        aria-label={fav ? `Unsave ${dest.destination_name}` : `Save ${dest.destination_name}`}
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          border: '1px solid rgba(255,255,255,0.6)',
                          background: 'rgba(12, 27, 45, 0.52)',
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

                    <div
                      style={{
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        flex: 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                        <h2 style={{ fontSize: '1.18rem' }}>{dest.destination_name}</h2>
                        <span style={{ fontWeight: 700, color: 'var(--color-heading)', fontSize: '0.9rem' }}>
                          {formatMoney(dest.average_budget, dest.currency)}/day
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>
                        <MapPin size={14} />
                        <span>
                          {dest.state_region}, {dest.country} · {media.recommendedDays}
                        </span>
                      </div>

                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                        {media.tagline}
                      </p>

                      {media.advisory && (
                        <div
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            background: 'var(--color-accent-soft)',
                            color: 'var(--color-accent-text)',
                            fontSize: '0.76rem',
                            display: 'flex',
                            gap: 6,
                            alignItems: 'flex-start',
                          }}
                        >
                          <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{media.advisory}</span>
                        </div>
                      )}

                      {/* Popular Attractions Preview */}
                      {attrs.length > 0 && (
                        <div style={{ fontSize: '0.79rem', color: 'var(--color-text)' }}>
                          <strong style={{ color: 'var(--color-heading)' }}>Top Spots: </strong>
                          {attrs
                            .slice(0, 3)
                            .map((a) => a.attraction_name)
                            .join(' • ')}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 8,
                          padding: '9px 11px',
                          borderRadius: 10,
                          background: 'var(--color-surface-subtle)',
                          border: '1px solid var(--color-border)',
                          fontSize: '0.79rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <ThermometerSnowflake size={14} color="var(--color-secondary-dark)" />
                          <span>{formatTempRange(dest.temperature_range)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={14} color="var(--color-accent-dark)" />
                          <span>{formatMonthRange(dest.best_season)}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {media.travelTypes.map((tt) => (
                          <Badge key={tt} variant="glacier">
                            {tt}
                          </Badge>
                        ))}
                        <StatusBadge status={dest.status} />
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', gap: 8 }}>
                        <Link to={`/destinations/${dest.destination_id}`} style={{ flex: 1 }}>
                          <MagneticButton variant="primary" size="sm" style={{ width: '100%' }}>
                            Explore Destination <ArrowRight size={14} />
                          </MagneticButton>
                        </Link>
                        <Link to={`/trips/create?destinationId=${dest.destination_id}`}>
                          <Button variant="outline" size="sm">
                            Plan
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
            </>
          )}
        </SkeletonHandoff>
      )}
    </div>
  );
}
