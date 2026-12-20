import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Backpack,
  Edit3,
  Trash2,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tripService } from '../../services/trips/tripService';
import { packingService } from '../../services/trips/packingService';
import { destinationService } from '../../services/destinations/destinationService';
import { aiService } from '../../services/ai/aiService';
import {
  ExpandableSearch,
  TabPillGlide,
  SkeletonHandoff,
} from '../../components/animations';
import SwipeRow from '../../components/reactbits/SwipeRow';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input, Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { validatePackingForm } from '../../utils/validators';

const CATEGORIES = [
  'CLOTHING',
  'DOCUMENTS',
  'MEDICINES',
  'ELECTRONICS',
  'ESSENTIALS',
  'FOOTWEAR',
  'GEAR',
  'ACCESSORIES',
];

function buildSuggestedItems(dest) {
  const isCold = (dest?.temperature_range?.min_c ?? 5) <= 5;
  return [
    {
      item_name: 'Government ID & Permits',
      category: 'DOCUMENTS',
      quantity: 1,
      reason: 'Required for hotel check-in and seasonal mountain pass permits.',
    },
    {
      item_name: 'Cold & Altitude First-Aid Kit',
      category: 'MEDICINES',
      quantity: 1,
      reason: 'Pain relievers, motion sickness tablets, and lip balm.',
    },
    {
      item_name: isCold ? 'Insulated Woollen Socks' : 'Breathable Cotton Layers',
      category: 'CLOTHING',
      quantity: 4,
      reason: isCold
        ? `Sub-zero protection for ${dest?.destination_name || 'winter'} evenings.`
        : `Comfortable layering for ${dest?.destination_name || 'winter'} mornings.`,
    },
    {
      item_name: 'Universal Travel Adapter',
      category: 'ELECTRONICS',
      quantity: 1,
      reason: 'Keep cameras and power banks charged overnight.',
    },
    {
      item_name: 'Insulated Thermos Flask',
      category: 'ESSENTIALS',
      quantity: 1,
      reason: 'Carry warm water or tea on excursions.',
    },
  ];
}

export function PackingPage() {
  const { tripId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [dest, setDest] = useState(null);
  const [items, setItems] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    item_name: '',
    category: 'CLOTHING',
    reason: '',
    quantity: 1,
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [aiPackingLoading, setAiPackingLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadPacking = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, list] = await Promise.all([
        tripService.getTrip(tripId),
        packingService.listPackingItems(tripId),
      ]);
      if (!t) throw new Error('Trip not found.');
      setTrip(t);
      setItems(list);
      if (t.destination_id) {
        const dRes = await destinationService.getDestination(t.destination_id);
        setDest(dRes?.destination || null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPacking();
  }, [tripId]);

  const openAdd = () => {
    setEditingItem(null);
    setForm({ item_name: '', category: 'CLOTHING', reason: '', quantity: 1 });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      item_name: item.item_name,
      category: item.category,
      reason: item.reason || '',
      quantity: item.quantity,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validatePackingForm(form);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      if (editingItem) {
        await packingService.updatePackingItem(
          tripId,
          editingItem.item_id,
          form,
          profile?.user_id
        );
        showToast('Packing item updated.', 'success');
      } else {
        await packingService.addPackingItem({
          trip_id: tripId,
          ...form,
          actor_user_id: profile?.user_id,
        });
        showToast(`Added "${form.item_name}" to packing checklist.`, 'success');
      }
      setModalOpen(false);
      await loadPacking();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAiGeneratePacking = async () => {
    setAiPackingLoading(true);
    try {
      const start = trip?.start_date ? new Date(trip.start_date) : null;
      const end = trip?.end_date ? new Date(trip.end_date) : null;
      const duration =
        start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
          ? Math.max(1, Math.round((end - start) / 86400000) + 1)
          : 4;
      const res = await aiService.generatePacking({
        trip_id: tripId,
        destination: trip?.destination_name || dest?.destination_name || 'Manali',
        start_date: trip?.start_date,
        end_date: trip?.end_date,
        duration_days: duration,
        travellers: Number(trip?.travellers || 2),
        weather_conditions: dest?.temperature_range
          ? `${dest.temperature_range.min_c}°C to ${dest.temperature_range.max_c}°C`
          : 'Cold winter weather',
      });
      const catMap = (name) => {
        const u = name.toUpperCase();
        if (u.includes('FOOT')) return 'FOOTWEAR';
        if (u.includes('ELEC')) return 'ELECTRONICS';
        if (u.includes('DOC')) return 'DOCUMENTS';
        if (u.includes('HEALTH') || u.includes('MED')) return 'MEDICINES';
        if (u.includes('ADVENTURE') || u.includes('EQUIP')) return 'GEAR';
        if (u.includes('ACCESS')) return 'ACCESSORIES';
        return 'CLOTHING';
      };
      const flat = [];
      (res?.categories || []).forEach((c) => {
        (c.items || []).forEach((itemName) => {
          flat.push({ item_name: itemName, category: catMap(c.category), reason: c.category, quantity: 1 });
        });
      });
      setAiSuggestions(flat);
      showToast(`AI generated ${flat.length} winter packing recommendations!`, 'success');
    } catch (err) {
      showToast(err.message || 'AI packing generation failed.', 'error');
    } finally {
      setAiPackingLoading(false);
    }
  };

  const handleAddSuggested = async (sugg) => {
    try {
      await packingService.addPackingItem({
        trip_id: tripId,
        ...sugg,
        actor_user_id: profile?.user_id,
      });
      showToast(`Added "${sugg.item_name}"!`, 'success');
      await loadPacking();
    } catch (err) {
      showToast(err.message, 'warning');
    }
  };

  const handleToggle = async (item) => {
    try {
      await packingService.updatePackingItem(
        tripId,
        item.item_id,
        { is_completed: !item.is_completed },
        profile?.user_id
      );
      setItems((prev) =>
        prev.map((i) =>
          i.item_id === item.item_id ? { ...i, is_completed: !i.is_completed } : i
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await packingService.deletePackingItem(tripId, deleteTarget.item_id);
      setDeleteTarget(null);
      showToast('Packing item removed.', 'info');
      await loadPacking();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadPacking} />;

  const completedCount = items.filter((i) => i.is_completed).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const existingNames = new Set(items.map((i) => i.item_name.toLowerCase()));
  const baseSuggested = aiSuggestions.length > 0 ? aiSuggestions : buildSuggestedItems(dest);
  const suggested = baseSuggested.filter(
    (s) => !existingNames.has(s.item_name.toLowerCase())
  );

  const visibleItems = items.filter((i) => {
    if (categoryFilter !== 'ALL' && i.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        i.item_name.toLowerCase().includes(q) ||
        (i.reason || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <TripSubNav tripId={tripId} />

        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">{trip?.trip_name} — Smart Packing Checklist</h1>
            <p className="page-subtitle">
              Organized across clothing, documents, medicines, electronics & winter essentials.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <ExpandableSearch
              value={search}
              onChange={setSearch}
              placeholder="Search checklist..."
              expandedWidth={240}
              ariaLabel="Search packing items"
            />
            <Button variant="secondary" size="sm" onClick={handleAiGeneratePacking} disabled={aiPackingLoading}>
              <Sparkles size={15} /> {aiPackingLoading ? 'Generating...' : 'AI Smart Pack'}
            </Button>
            <Button variant="primary" size="sm" onClick={openAdd}>
              <Plus size={15} /> Add Item
            </Button>
          </div>
        </div>

        {/* Progress Card */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
              Packing Readiness: {completedCount} of {items.length} items packed
            </div>
            <Badge variant={pct === 100 ? 'success' : 'glacier'}>{pct}% Ready</Badge>
          </div>
          <div
            style={{
              height: 10,
              borderRadius: 999,
              background: '#DCE8F5',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: pct === 100 ? 'var(--color-success)' : 'var(--color-secondary-dark)',
                transition: 'width 0.35s var(--ease-out-expo)',
              }}
            />
          </div>
        </Card>

        {/* Destination & Season Suggestions */}
        {suggested.length > 0 && (
          <Card
            title={`Suggested for ${dest?.destination_name || 'Your Trip'} (${dest?.temperature_range ? `${dest.temperature_range.min_c}°C–${dest.temperature_range.max_c}°C` : 'Winter'})`}
            action={<Badge variant="gold"><Sparkles size={12} /> Smart Suggestions</Badge>}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {suggested.map((s) => (
                <Button
                  key={s.item_name}
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddSuggested(s)}
                >
                  <Plus size={13} /> {s.item_name} ({s.category})
                </Button>
              ))}
            </div>
          </Card>
        )}

        {/* Gliding Category Tabs */}
        <div>
          <TabPillGlide
            layoutGroupId={`packing-cats-${tripId}`}
            activeValue={categoryFilter}
            onChange={setCategoryFilter}
            tabs={[
              { value: 'ALL', label: 'All', count: items.length },
              ...['CLOTHING', 'DOCUMENTS', 'MEDICINES', 'ELECTRONICS', 'ESSENTIALS', 'FOOTWEAR', 'GEAR']
                .filter((c) => items.some((i) => i.category === c) || ['CLOTHING', 'DOCUMENTS', 'MEDICINES', 'ELECTRONICS', 'ESSENTIALS'].includes(c))
                .map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>

        {visibleItems.length === 0 ? (
          <EmptyState
            icon={Backpack}
            title="No packing items in this view"
            description="Add items manually or tap a smart suggestion above."
            action={<Button onClick={openAdd}>Add First Item</Button>}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visibleItems.map((item) => (
              <SwipeRow
                key={item.item_id}
                label={item.item_name}
                height={76}
                radius={14}
                rowColor={item.is_completed ? '#14261c' : '#131d2e'}
                drawerColor="#1e293b"
                actionColor="#e5484d"
                textColor="#f8fafc"
                actions={[
                  { id: 'delete', label: 'Delete', dismiss: true, onSelect: () => setDeleteTarget(item) },
                  { id: 'edit', label: 'Edit', onSelect: () => openEdit(item) },
                ]}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    width: '100%',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    aria-label={`Mark ${item.item_name} as ${
                      item.is_completed ? 'incomplete' : 'completed'
                    }`}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 2,
                      cursor: 'pointer',
                      color: item.is_completed
                        ? 'var(--color-success)'
                        : 'var(--color-text-light)',
                      marginTop: 2,
                    }}
                  >
                    {item.is_completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                  </button>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.98rem',
                          textDecoration: item.is_completed ? 'line-through' : 'none',
                          color: item.is_completed
                            ? 'var(--color-text-muted)'
                            : 'var(--color-heading)',
                        }}
                      >
                        {item.item_name}
                      </span>
                      <Badge variant="navy">{item.category}</Badge>
                      <Badge variant="glacier">Qty: {item.quantity}</Badge>
                    </div>
                    {item.reason && (
                      <div style={{ fontSize: '0.83rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                        {item.reason}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${item.item_name}`}
                    onClick={() => openEdit(item)}
                  >
                    <Edit3 size={14} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Delete ${item.item_name}`}
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 size={14} color="var(--color-danger)" />
                  </Button>
                </div>
                </div>
              </SwipeRow>
            ))}
          </div>
        )}

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingItem ? 'Edit Packing Item' : 'Add Packing Item'}
        >
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input
              label="Item Name"
              required
              disabled={Boolean(editingItem)}
              value={form.item_name}
              onChange={(e) => setForm((p) => ({ ...p, item_name: e.target.value }))}
              error={formErrors.item_name}
              hint={editingItem ? 'item_id is derived from item_name slug in DynamoDB.' : ''}
            />
            <div className="form-grid-2">
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                error={formErrors.category}
              />
              <Input
                label="Quantity"
                type="number"
                min={1}
                max={99}
                required
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                error={formErrors.quantity}
              />
            </div>
            <Input
              label="Winter Reason"
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="e.g. Windchill protection for -10°C ridge"
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Item'}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          danger
          title="Delete Packing Item"
          message={`Remove "${deleteTarget?.item_name}" from this trip's checklist?`}
          confirmLabel="Remove Item"
        />
      </div>
    </SkeletonHandoff>
  );
}
