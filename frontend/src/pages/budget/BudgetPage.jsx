import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Wallet, TrendingDown, TrendingUp, GitCompare, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useToast } from '../../context/ToastContext';
import { tripService } from '../../services/trips/tripService';
import { budgetService } from '../../services/budget/budgetService';
import { aiService } from '../../services/ai/aiService';
import { SkeletonHandoff, ProgressActionButton } from '../../components/animations';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Input, Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import { validateBudgetForm } from '../../utils/validators';

const PIE_COLORS = ['#38BDF8', '#818CF8', '#E5B45B', '#34D399', '#F472B6', '#94A3B8'];

export function BudgetPage() {
  const { tripId } = useParams();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [compareVer, setCompareVer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [aiBudgetLoading, setAiBudgetLoading] = useState(false);
  const [aiBudgetResult, setAiBudgetResult] = useState(null);
  const [form, setForm] = useState({
    transport_cost: 0,
    accommodation_cost: 0,
    food_cost: 0,
    activities_cost: 0,
    other_cost: 0,
    price_basis: 'ESTIMATE',
    change_reason: 'USER_ADJUSTMENT',
  });
  const [formErrors, setFormErrors] = useState({});

  const loadBudget = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, hist] = await Promise.all([
        tripService.getTrip(tripId),
        budgetService.listBudgetHistory(tripId),
      ]);
      if (!t) throw new Error('Trip not found.');
      setTrip(t);
      setBudgets(hist);
      if (hist.length > 1) {
        setCompareVer(hist[1].version);
      } else if (hist.length === 1) {
        setCompareVer(hist[0].version);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBudget();
  }, [tripId]);

  const openNewVersionModal = () => {
    const latest = budgets[0];
    setForm({
      transport_cost: latest?.transport_cost ?? 0,
      accommodation_cost: latest?.accommodation_cost ?? 0,
      food_cost: latest?.food_cost ?? 0,
      activities_cost: latest?.activities_cost ?? 0,
      other_cost: latest?.other_cost ?? 0,
      price_basis: latest?.price_basis || 'ESTIMATE',
      change_reason: 'USER_ADJUSTMENT',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSaveVersion = async () => {
    const errs = validateBudgetForm(form);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      throw new Error('Validation failed');
    }

    try {
      const created = await budgetService.saveBudgetVersion({
        trip_id: tripId,
        ...form,
        currency: trip?.currency || 'INR',
      });
      setModalOpen(false);
      showToast(`Budget version v${created.version} saved successfully!`, 'success');
      await loadBudget();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const handleAiBudgetAnalyze = async () => {
    setAiBudgetLoading(true);
    try {
      const start = trip?.start_date ? new Date(trip.start_date) : null;
      const end = trip?.end_date ? new Date(trip.end_date) : null;
      const duration =
        start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
          ? Math.max(1, Math.round((end - start) / 86400000) + 1)
          : 4;
      const res = await aiService.analyzeBudget({
        trip_id: tripId,
        destination: trip?.destination_name || 'Manali',
        travellers: Number(trip?.travellers || 2),
        duration_days: duration,
        user_budget: Number(trip?.total_budget || 25000),
        currency: trip?.currency || 'INR',
        existing_expenses: latest
          ? {
              transportation: Number(latest.transport_cost || 0),
              accommodation: Number(latest.accommodation_cost || 0),
              food: Number(latest.food_cost || 0),
              activities: Number(latest.activities_cost || 0),
              other: Number(latest.other_cost || 0),
            }
          : undefined,
      });
      setAiBudgetResult(res);
      showToast('AI budget analysis complete.', 'success');
    } catch (err) {
      showToast(err.message || 'AI budget analysis failed.', 'error');
    } finally {
      setAiBudgetLoading(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadBudget} />;

  const latest = budgets[0];
  const compareTarget = budgets.find((b) => b.version === Number(compareVer)) || latest;
  const totalBudget = Number(trip?.total_budget || 0);
  const totalCost = Number(latest?.total_cost || 0);
  const remaining = totalBudget - totalCost;
  const currency = latest?.currency || trip?.currency || 'INR';

  // Presentation split of other_cost into Shopping (60%) & Other Expenses (40%) without adding persistent DynamoDB fields
  const rawOther = Number(latest?.other_cost || 0);
  const shoppingEst = Math.round(rawOther * 0.6);
  const miscEst = rawOther - shoppingEst;

  const pieData = latest
    ? [
        { name: 'Accommodation', value: Number(latest.accommodation_cost || 0) },
        { name: 'Transportation', value: Number(latest.transport_cost || 0) },
        { name: 'Food', value: Number(latest.food_cost || 0) },
        { name: 'Activities', value: Number(latest.activities_cost || 0) },
        { name: 'Shopping (est.)', value: shoppingEst },
        { name: 'Other Expenses', value: miscEst },
      ]
    : [];

  const comparisonChartData =
    latest && compareTarget
      ? [
          {
            category: 'Transport',
            latest: Number(latest.transport_cost || 0),
            compare: Number(compareTarget.transport_cost || 0),
          },
          {
            category: 'Stay',
            latest: Number(latest.accommodation_cost || 0),
            compare: Number(compareTarget.accommodation_cost || 0),
          },
          {
            category: 'Food',
            latest: Number(latest.food_cost || 0),
            compare: Number(compareTarget.food_cost || 0),
          },
          {
            category: 'Activities',
            latest: Number(latest.activities_cost || 0),
            compare: Number(compareTarget.activities_cost || 0),
          },
          {
            category: 'Other/Shop',
            latest: Number(latest.other_cost || 0),
            compare: Number(compareTarget.other_cost || 0),
          },
        ]
      : [];

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <TripSubNav tripId={tripId} />

        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">{trip?.trip_name} — Budget Management</h1>
            <p className="page-subtitle">
              Versioned <code>BUDGET</code> breakdown across accommodation, transportation, food, activities, shopping & other costs.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" onClick={handleAiBudgetAnalyze} disabled={aiBudgetLoading}>
              <Sparkles size={15} /> {aiBudgetLoading ? 'Analyzing...' : 'AI Budget Insights'}
            </Button>
            <Button variant="primary" size="sm" onClick={openNewVersionModal}>
              <Plus size={15} /> Create New Budget Version
            </Button>
          </div>
        </div>

        {aiBudgetResult && (
          <Card
            title="AI Smart Budget Assistant"
            action={
              <Badge variant={aiBudgetResult.is_over_budget ? 'danger' : 'success'}>
                {aiBudgetResult.is_over_budget ? 'Over Budget' : 'Within Budget'}
              </Badge>
            }
          >
            <div style={{ fontSize: '0.88rem', marginBottom: 10 }}>
              Estimated Total: <strong>{formatMoney(aiBudgetResult.total_estimated_expenditure, aiBudgetResult.currency)}</strong>{' '}
              • Per Person: <strong>{formatMoney(aiBudgetResult.per_person_cost, aiBudgetResult.currency)}</strong>{' '}
              • Remaining: <strong>{formatMoney(aiBudgetResult.remaining_budget, aiBudgetResult.currency)}</strong>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, marginBottom: 10 }}>
              {(aiBudgetResult.breakdown || []).map((b, i) => (
                <div key={i} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{b.category}</div>
                  <div style={{ fontWeight: 700 }}>{formatMoney(b.estimated_cost, aiBudgetResult.currency)}</div>
                </div>
              ))}
            </div>
            {(aiBudgetResult.budget_saving_suggestions || []).length > 0 && (
              <div style={{ fontSize: '0.84rem' }}>
                <strong>Saving Suggestions:</strong> {aiBudgetResult.budget_saving_suggestions.join(' • ')}
              </div>
            )}
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: 6 }}>{aiBudgetResult.disclaimer}</div>
          </Card>
        )}

        {/* Top KPI Summary */}
        <div className="grid-stats">
          <Card>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              Total Trip Budget
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--color-heading)', marginTop: 4 }}>
              {formatMoney(totalBudget, currency)}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
              From TRIP.total_budget
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              Latest Total Cost (v{latest?.version || 0})
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--color-secondary-dark)', marginTop: 4 }}>
              {formatMoney(totalCost, currency)}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
              {latest ? `${latest.price_basis} · ${latest.change_reason}` : 'No version yet'}
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              Remaining Budget
            </div>
            <div
              style={{
                fontSize: '1.45rem',
                fontWeight: 800,
                color: remaining >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                marginTop: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {remaining >= 0 ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
              {formatMoney(Math.abs(remaining), currency)}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
              {remaining >= 0 ? 'Under budget' : 'Over budget'}
            </div>
          </Card>

          <Card>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              Per Traveller Estimate
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--color-heading)', marginTop: 4 }}>
              {formatMoney(totalCost / Math.max(1, trip?.travellers || 1), currency)}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
              Split across {trip?.travellers || 1} traveller(s)
            </div>
          </Card>
        </div>

        {!latest ? (
          <EmptyState
            icon={Wallet}
            title="No budget versions recorded yet"
            description="Create version 1 of your trip budget across accommodation, transport, food, activities, and other costs."
            action={<Button onClick={openNewVersionModal}>Create Budget v1</Button>}
          />
        ) : (
          <>
            <div className="grid-cards-2">
              <Card title={`Expense Breakdown (v${latest.version})`}>
                <div style={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={95}
                        paddingAngle={3}
                      >
                        {pieData.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatMoney(val, currency)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card
                title="Budget Version Comparison"
                action={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <GitCompare size={15} color="var(--color-text-muted)" />
                    <select
                      className="wt-select"
                      style={{ padding: '4px 8px', fontSize: '0.8rem', width: 'auto' }}
                      value={compareVer || ''}
                      onChange={(e) => setCompareVer(Number(e.target.value))}
                      aria-label="Compare against budget version"
                    >
                      {budgets.map((b) => (
                        <option key={b.budget_id} value={b.version}>
                          Compare vs v{b.version}
                        </option>
                      ))}
                    </select>
                  </div>
                }
              >
                <div style={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={comparisonChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 197, 255, 0.2)" />
                      <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#9AB5D4' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#9AB5D4' }} />
                      <Tooltip formatter={(val) => formatMoney(val, currency)} />
                      <Legend />
                      <Bar dataKey="latest" name={`Latest (v${latest.version})`} fill="#38BDF8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="compare" name={`Baseline (v${compareTarget.version})`} fill="#E5B45B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <Card title="Budget Version History">
              <div className="wt-table-wrap">
                <table className="wt-table">
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Transport</th>
                      <th>Accommodation</th>
                      <th>Food</th>
                      <th>Activities</th>
                      <th>Shopping / Other</th>
                      <th>Total Cost</th>
                      <th>Basis & Reason</th>
                      <th>Calculated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {budgets.map((b) => (
                      <tr key={b.budget_id}>
                        <td>
                          <Badge variant={b.version === latest.version ? 'navy' : 'muted'}>
                            v{b.version}
                          </Badge>
                        </td>
                        <td>{formatMoney(b.transport_cost, b.currency)}</td>
                        <td>{formatMoney(b.accommodation_cost, b.currency)}</td>
                        <td>{formatMoney(b.food_cost, b.currency)}</td>
                        <td>{formatMoney(b.activities_cost, b.currency)}</td>
                        <td>{formatMoney(b.other_cost, b.currency)}</td>
                        <td style={{ fontWeight: 800, color: 'var(--color-heading)' }}>
                          {formatMoney(b.total_cost, b.currency)}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <StatusBadge status={b.price_basis} />
                            <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                              {b.change_reason}
                            </span>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          {formatDateTime(b.calculated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`Create Budget Version v${budgets.length + 1}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-2">
              <Input
                label="Transportation Cost"
                type="number"
                min={0}
                required
                value={form.transport_cost}
                onChange={(e) => setForm((p) => ({ ...p, transport_cost: e.target.value }))}
                error={formErrors.transport_cost}
              />
              <Input
                label="Accommodation Cost"
                type="number"
                min={0}
                required
                value={form.accommodation_cost}
                onChange={(e) => setForm((p) => ({ ...p, accommodation_cost: e.target.value }))}
                error={formErrors.accommodation_cost}
              />
            </div>
            <div className="form-grid-2">
              <Input
                label="Food Cost"
                type="number"
                min={0}
                required
                value={form.food_cost}
                onChange={(e) => setForm((p) => ({ ...p, food_cost: e.target.value }))}
                error={formErrors.food_cost}
              />
              <Input
                label="Activities Cost"
                type="number"
                min={0}
                required
                value={form.activities_cost}
                onChange={(e) => setForm((p) => ({ ...p, activities_cost: e.target.value }))}
                error={formErrors.activities_cost}
              />
            </div>
            <div className="form-grid-2">
              <Input
                label="Shopping & Other Expenses (other_cost)"
                type="number"
                min={0}
                required
                value={form.other_cost}
                onChange={(e) => setForm((p) => ({ ...p, other_cost: e.target.value }))}
                error={formErrors.other_cost}
              />
              <Select
                label="Price Basis"
                value={form.price_basis}
                onChange={(e) => setForm((p) => ({ ...p, price_basis: e.target.value }))}
                options={[
                  { value: 'ESTIMATE', label: 'ESTIMATE' },
                  { value: 'CONFIRMED', label: 'CONFIRMED' },
                  { value: 'SIMULATED', label: 'SIMULATED' },
                ]}
              />
            </div>
            <Input
              label="Change Reason"
              value={form.change_reason}
              onChange={(e) => setForm((p) => ({ ...p, change_reason: e.target.value }))}
            />
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: 'var(--color-surface-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
              }}
            >
              <span>Calculated Total Cost:</span>
              <span>
                {formatMoney(
                  Number(form.transport_cost || 0) +
                    Number(form.accommodation_cost || 0) +
                    Number(form.food_cost || 0) +
                    Number(form.activities_cost || 0) +
                    Number(form.other_cost || 0),
                  currency
                )}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <ProgressActionButton
                onAction={handleSaveVersion}
                loadingLabel="Saving Budget..."
                successLabel="Saved!"
              >
                Save Budget Version
              </ProgressActionButton>
            </div>
          </div>
        </Modal>
      </div>
    </SkeletonHandoff>
  );
}
