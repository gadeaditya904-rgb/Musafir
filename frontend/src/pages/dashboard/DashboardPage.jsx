import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Compass,
  Luggage,
  CloudSnow,
  Wallet,
  Calendar,
  MapPin,
  ArrowRight,
  Sparkles,
  ThermometerSnowflake,
  Wind,
  Droplets,
  Activity,
  Heart,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useFavourites } from '../../context/FavouritesContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { tripService } from '../../services/trips/tripService';
import { destinationService } from '../../services/destinations/destinationService';
import { weatherService } from '../../services/weather/weatherService';
import { budgetService } from '../../services/budget/budgetService';
import { simulationService } from '../../services/simulations/simulationService';
import MagicBento from '../../components/reactbits/MagicBento';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import { MagneticButton, SkeletonHandoff } from '../../components/animations';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { ErrorState } from '../../components/common/ErrorState';
import { SafeImage } from '../../components/common/SafeImage';
import { SnowCanvas } from '../../components/common/SnowCanvas';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';
import {
  formatDate,
  formatMoney,
  formatMonthRange,
  formatTempRange,
} from '../../utils/formatters';

export function DashboardPage() {
  const { profile, preferences } = useAuth();
  const { favourites } = useFavourites();
  const { setSceneId } = useDynamicBackground();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [weatherSnapshots, setWeatherSnapshots] = useState([]);
  const [budgetChartData, setBudgetChartData] = useState([]);
  const [recentSimulations, setRecentSimulations] = useState([]);

  const loadDashboard = async () => {
    if (!profile?.user_id) return;
    setLoading(true);
    setError('');
    try {
      const [userTrips, allDests, sims] = await Promise.all([
        tripService.listUserTrips(profile.user_id),
        destinationService.listDestinations({ sortBy: 'recommended' }),
        simulationService.listAllUserSimulations(profile.user_id),
      ]);

      setTrips(userTrips);
      setDestinations(allDests);
      setRecentSimulations(sims.slice(0, 3));

      const activeTrips = userTrips.filter(
        (t) => t.trip_status === 'ACTIVE' || t.trip_status === 'PLANNED'
      );
      if (activeTrips[0]?.destination_id) {
        setSceneId(activeTrips[0].destination_id);
      }

      const weatherArrays = await Promise.all(
        activeTrips.slice(0, 3).map((t) => weatherService.listWeatherForTrip(t.trip_id))
      );
      setWeatherSnapshots(weatherArrays.flat().slice(0, 4));

      const budgets = await Promise.all(
        userTrips.slice(0, 5).map(async (t) => {
          const hist = await budgetService.listBudgetHistory(t.trip_id);
          const latest = hist[0];
          return {
            name: (t.trip_name || t.destination_id).slice(0, 14),
            allocated: Number(t.total_budget || 0),
            estimated: Number(latest?.total_cost || 0),
            currency: t.currency,
          };
        })
      );
      setBudgetChartData(budgets);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [profile?.user_id]);

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const destMap = Object.fromEntries(destinations.map((d) => [d.destination_id, d]));
  const upcomingTrips = trips.filter(
    (t) => t.trip_status === 'ACTIVE' || t.trip_status === 'PLANNED'
  );
  const completedTrips = trips.filter((t) => t.trip_status === 'COMPLETED');
  const recentDestIds = [...new Set(completedTrips.map((t) => t.destination_id))];
  const recommendedDests = destinations
    .filter((d) => {
      if (preferences?.preferred_climate === 'SUBZERO') {
        return d.temperature_range?.min_c <= -10;
      }
      return true;
    })
    .slice(0, 3);

  const primaryTrip = upcomingTrips[0];
  const heroDestId = primaryTrip?.destination_id || 'dst_in_manali';
  const totalBudgetSum = upcomingTrips.reduce(
    (acc, t) =>
      acc +
      (t.currency === (profile?.preferred_currency || 'INR')
        ? Number(t.total_budget || 0)
        : 0),
    0
  );

  return (
    <SkeletonHandoff loading={loading} skeletonCount={3}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Welcome Banner with Dynamic Destination Backdrop */}
        <DestinationBackdrop destinationId={heroDestId} label="Upcoming Trip Backdrop" height={210}>
          <SnowCanvas showControl />
          <div
            style={{
              padding: '28px 30px',
              minHeight: 210,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 11px',
                  borderRadius: 999,
                  background: 'rgba(229, 180, 91, 0.24)',
                  color: '#FDE68A',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  marginBottom: 10,
                  backdropFilter: 'blur(6px)',
                }}
              >
                <Sparkles size={13} />
                Winter Season 2026–2027 Workspace
              </div>
              <h1
                style={{
                  color: '#FFFFFF',
                  fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)',
                  fontWeight: 800,
                  marginBottom: 6,
                }}
              >
                Welcome back, {profile?.full_name || 'Traveller'}
              </h1>
              <p style={{ color: '#DCEBFA', maxWidth: 620, fontSize: '0.94rem' }}>
                You have <strong>{upcomingTrips.length}</strong> upcoming winter trip
                {upcomingTrips.length === 1 ? '' : 's'},{' '}
                <strong>{favourites.length}</strong> saved destination
                {favourites.length === 1 ? '' : 's'}, and{' '}
                <strong>{recentSimulations.length}</strong> weather simulation scenario
                {recentSimulations.length === 1 ? '' : 's'}.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link to="/trips/create">
                <MagneticButton variant="accent">
                  <PlusCircle size={17} />
                  Start Planning
                </MagneticButton>
              </Link>
              <Link to="/destinations">
                <MagneticButton
                  variant="outline"
                  style={{
                    background: 'rgba(255,255,255,0.16)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.34)',
                  }}
                >
                  <Compass size={17} />
                  Explore Destinations
                </MagneticButton>
              </Link>
            </div>
          </div>
        </DestinationBackdrop>

        {/* KPI Stat Strip */}
        <div className="grid-stats">
          {[
            {
              label: 'Total Trips',
              value: trips.length,
              sub: `${completedTrips.length} completed`,
              icon: Luggage,
              tint: 'var(--color-secondary-soft)',
              color: 'var(--color-secondary-dark)',
            },
            {
              label: 'Upcoming Trips',
              value: upcomingTrips.length,
              sub: primaryTrip ? `Next: ${formatDate(primaryTrip.start_date)}` : 'None scheduled',
              icon: Calendar,
              tint: 'var(--color-success-soft)',
              color: 'var(--color-success)',
            },
            {
              label: 'Saved Favourites',
              value: favourites.length,
              sub: 'Ready for next trip',
              icon: Heart,
              tint: 'rgba(244, 63, 94, 0.12)',
              color: '#E11D48',
            },
            {
              label: `Active Budget (${profile?.preferred_currency || 'INR'})`,
              value: formatMoney(totalBudgetSum, profile?.preferred_currency || 'INR'),
              sub: 'Across upcoming trips',
              icon: Wallet,
              tint: 'var(--color-secondary-soft)',
              color: 'var(--color-secondary-dark)',
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, scale: 1.015 }}
                transition={{ duration: 0.35, delay: idx * 0.07 }}
              >
                <Card
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    background: `linear-gradient(135deg, var(--glass-bg) 0%, ${stat.tint} 100%)`,
                    border: '1px solid var(--glass-border)',
                    boxShadow: '0 8px 24px -10px rgba(37, 99, 235, 0.18)',
                    transition: 'box-shadow 0.25s ease, border-color 0.25s ease',
                  }}
                >
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                background: stat.tint,
                color: stat.color,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
                  <Icon size={22} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    {stat.label}
                  </div>
                  <div
                    style={{
                      fontSize: '1.35rem',
                      fontWeight: 800,
                      color: 'var(--color-heading)',
                      fontFamily: 'var(--font-display)',
                    }}
                  >
                    {stat.value}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                    {stat.sub}
                  </div>
                </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Main Two-Column Grid */}
        <div className="grid-dashboard">
          <Card
            title="Upcoming Travel Schedule"
            action={
              <Link to="/trips">
                <Button variant="ghost" size="sm">
                  View All <ArrowRight size={14} />
                </Button>
              </Link>
            }
          >
            {upcomingTrips.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                No upcoming winter trips yet. Click "Start Planning" to get started.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {upcomingTrips.map((trip) => {
                  const dest = destMap[trip.destination_id];
                  return (
                    <div
                      key={trip.trip_id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '14px 16px',
                        borderRadius: 12,
                        border: '1px solid var(--glass-border)',
                        background: 'var(--color-surface-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <Link
                            to={`/trips/${trip.trip_id}`}
                            style={{ fontWeight: 700, color: 'var(--color-heading)', fontSize: '0.98rem' }}
                          >
                            {trip.trip_name || dest?.destination_name || trip.destination_id}
                          </Link>
                          <StatusBadge status={trip.trip_status} />
                        </div>
                        <div style={{ fontSize: '0.83rem', color: 'var(--color-text-muted)' }}>
                          {trip.starting_city} → {dest?.destination_name || trip.destination_id} ·{' '}
                          {formatDate(trip.start_date)} – {formatDate(trip.end_date)} ·{' '}
                          {trip.travellers} travellers
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Link to={`/trips/${trip.trip_id}/itinerary`}>
                          <Button variant="outline" size="sm">
                            Itinerary
                          </Button>
                        </Link>
                        <Link to={`/trips/${trip.trip_id}/weather`}>
                          <Button variant="secondary" size="sm">
                            Weather
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card
            title="Weather Snapshot Overview"
            action={
              primaryTrip && (
                <Link to={`/trips/${primaryTrip.trip_id}/weather`}>
                  <Button variant="ghost" size="sm">
                    Details <ArrowRight size={14} />
                  </Button>
                </Link>
              )
            }
          >
            {weatherSnapshots.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                No mock weather snapshots attached to upcoming trips yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {weatherSnapshots.map((wx) => (
                  <div
                    key={wx.weather_id}
                    style={{
                      padding: '11px 13px',
                      borderRadius: 10,
                      border: '1px solid var(--color-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      background: wx.is_decision_snapshot
                        ? 'var(--color-accent-soft)'
                        : 'var(--color-surface-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-heading)' }}>
                        {formatDate(wx.forecast_date)} · {wx.weather_condition}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 12,
                          fontSize: '0.78rem',
                          color: 'var(--color-text-muted)',
                          marginTop: 3,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Droplets size={12} /> {wx.precipitation_probability}%
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Wind size={12} /> {wx.wind_speed} km/h
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, color: 'var(--color-heading)', fontSize: '1.05rem' }}>
                        {wx.temperature}°C
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                        Feels {wx.feels_like}°C
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Budget Summary Chart & Recent Activity */}
        <div className="grid-dashboard">
          <MagicBento
            columns={2}
            rowHeight={185}
            gap={12}
            radius={18}
            theme="dark"
            glowColor="#38bdf8"
            enableSpotlight
            enableBorderGlow
            enableStars
            enableTilt
            clickEffect
            items={[
              {
                id: 'budget-chart',
                colSpan: 2,
                rowSpan: 2,
                content: (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div>
                        <h3 className="magic-bento__title" style={{ fontSize: '1.05rem' }}>
                          Budget Allocation vs Latest Estimate
                        </h3>
                        <p className="magic-bento__description">
                          Interactive spend comparison across your active winter trips
                        </p>
                      </div>
                    </div>
                    {budgetChartData.length === 0 ? (
                      <p style={{ color: 'var(--color-text-muted)' }}>No trip budgets available.</p>
                    ) : (
                      <div style={{ width: '100%', flex: 1, minHeight: 230 }}>
                        <ResponsiveContainer>
                          <BarChart data={budgetChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                            <defs>
                              <linearGradient id="budgetGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#38BDF8" />
                                <stop offset="100%" stopColor="#2563EB" />
                              </linearGradient>
                              <linearGradient id="estimateGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#FBBF24" />
                                <stop offset="100%" stopColor="#F97316" />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 197, 255, 0.16)" />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9AB5D4' }} axisLine={{ stroke: 'rgba(148, 197, 255, 0.2)' }} tickLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: '#9AB5D4' }} axisLine={false} tickLine={false} />
                            <Tooltip
                              cursor={{ fill: 'rgba(56, 189, 248, 0.08)', radius: 8 }}
                              contentStyle={{
                                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                                border: '1px solid rgba(56, 189, 248, 0.35)',
                                borderRadius: 12,
                                color: '#F8FAFC',
                                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
                                backdropFilter: 'blur(10px)',
                              }}
                              labelStyle={{ color: '#BAE6FD', fontWeight: 700, marginBottom: 4 }}
                            />
                            <Bar dataKey="allocated" name="Trip Budget" fill="url(#budgetGrad)" radius={[8, 8, 0, 0]} />
                            <Bar dataKey="estimated" name="Latest Cost" fill="url(#estimateGrad)" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                ),
              },
              {
                id: 'spend-trend',
                title: 'Forecast Confidence',
                description: 'Scrub to inspect live winter trend',
                visual: 'analytics',
              },
              {
                id: 'weekly-pace',
                title: 'Trip Cost Pace',
                description: 'Daily budget utilization',
                visual: 'dashboard',
              },
            ]}
          />

          <Card
            title="Recent Activity & Simulations"
            action={
              <Link to="/simulations">
                <Button variant="ghost" size="sm">
                  Simulations <ArrowRight size={14} />
                </Button>
              </Link>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentSimulations.map((sim) => (
                <div
                  key={sim.simulation_id}
                  style={{
                    display: 'flex',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface-subtle)',
                  }}
                >
                  <Activity size={17} color="var(--color-secondary-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                      {sim.scenario_name}
                    </div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem', marginTop: 2 }}>
                      {sim.scenario_type} · Revised budget:{' '}
                      {formatMoney(sim.revised_budget, sim.currency)}
                    </div>
                  </div>
                </div>
              ))}
              {recentDestIds.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <MapPin size={17} color="var(--color-success)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                      Recently Visited: {destMap[recentDestIds[0]]?.destination_name || recentDestIds[0]}
                    </div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>
                      Trip marked COMPLETED
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Recommended Winter Destinations */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <h2 style={{ fontSize: '1.22rem' }}>Recommended Winter Destinations</h2>
            <Link to="/destinations">
              <Button variant="ghost" size="sm">
                Explore All 28 Cities <ArrowRight size={14} />
              </Button>
            </Link>
          </div>

          <div className="grid-cards-3">
            {recommendedDests.map((dest) => {
              const media = getDestinationMedia(dest.destination_id);
              return (
                <Link key={dest.destination_id} to={`/destinations/${dest.destination_id}`}>
                  <Card interactive style={{ padding: 0, overflow: 'hidden', height: '100%' }}>
                    <div style={{ position: 'relative' }}>
                      <SafeImage
                        src={media.imageUrl}
                        alt={dest.destination_name}
                        label={dest.destination_name}
                        height={170}
                      />
                      <div style={{ position: 'absolute', top: 12, right: 12 }}>
                        <StatusBadge status={dest.status} />
                      </div>
                    </div>
                    <div style={{ padding: '16px 18px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.08rem' }}>{dest.destination_name}</h3>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-secondary-dark)' }}>
                          {formatMoney(dest.average_budget, dest.currency)}/day
                        </span>
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                        {dest.state_region}, {dest.country}
                      </p>
                      <div
                        style={{
                          display: 'flex',
                          gap: 12,
                          marginTop: 10,
                          fontSize: '0.8rem',
                          color: 'var(--color-text)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <ThermometerSnowflake size={14} color="var(--color-secondary-dark)" />
                          {formatTempRange(dest.temperature_range)}
                        </span>
                        <span>{formatMonthRange(dest.best_season)}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                        {(dest.experience_tags || []).slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="glacier">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </SkeletonHandoff>
  );
}
