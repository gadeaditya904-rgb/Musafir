import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  MapPin,
  Printer,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiService } from '../../services/ai/aiService';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input, Select } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';

const EXPERIENCE_OPTIONS = [
  'Mountains',
  'Snowfall',
  'Lakes',
  'Adventure',
  'Trekking',
  'Sightseeing',
  'Cultural Experiences',
  'Local Markets',
  'Photography',
  'Wildlife',
  'Spiritual Places',
  'Relaxation',
];

const ACTIVITY_OPTIONS = [
  'Gondola / Cable Car',
  'Skiing & Snowboarding',
  'Shikara / Boat Ride',
  'Guided Heritage Walk',
  'Local Food Trail',
  'Photography Tour',
  'Bonfire & Stargazing',
  'River Rafting',
];

const STEPS = [
  { id: 1, title: 'Travel Details', desc: 'Origin, destination, dates & travellers' },
  { id: 2, title: 'Package Preferences', desc: 'Budget, stay, transport & travel style' },
  { id: 3, title: 'Destination Experiences', desc: 'Select experiences to highlight' },
  { id: 4, title: 'Additional Info', desc: 'Special requests & generate package' },
];

function computeNightsAndDays(dep, ret) {
  if (!dep || !ret) return null;
  const d1 = new Date(dep);
  const d2 = new Date(ret);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime()) || d2 <= d1) return null;
  const nights = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
  return { nights, days: nights + 1 };
}

function formatMoney(amount, currency = 'INR') {
  const num = Number(amount || 0);
  if (currency === 'INR') return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  return `${currency} ${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function buildPdfFilename(brochure) {
  const dest = (brochure?.overview?.destination || 'Destination')
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const nights = brochure?.overview?.nights ?? 0;
  const days = brochure?.overview?.days ?? 0;
  return `MUSAFIR_${dest || 'Destination'}_${nights}Nights_${days}Days.pdf`;
}

export function PackageGeneratorPage() {
  const { profile, user } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [regeneratingItin, setRegeneratingItin] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [savedPackages, setSavedPackages] = useState([]);
  const [brochure, setBrochure] = useState(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

  const [form, setForm] = useState({
    starting_city: 'Mumbai',
    destination: 'Kashmir',
    departure_date: '2026-12-20',
    return_date: '2026-12-28',
    nights: 8,
    days: 9,
    adults: 2,
    children: 2,
    total_travellers: 4,
    total_budget: 140000,
    currency: profile?.preferred_currency || 'INR',
    budget_category: 'Standard',
    accommodation_type: 'Comfortable 3-Star / 4-Star Hotel & Houseboat',
    transportation_type: 'Private AC Innova / Tempo Traveller',
    food_preferences: 'Breakfast & Dinner (MAP)',
    travel_type: 'Family',
    preferred_activities: ['Gondola / Cable Car', 'Shikara / Boat Ride'],
    experiences: ['Mountains', 'Snowfall', 'Lakes', 'Sightseeing', 'Cultural Experiences'],
    special_requirements: '',
    custom_payment_terms: '',
  });

  useEffect(() => {
    loadSavedPackages();
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, []);

  const loadSavedPackages = async () => {
    try {
      const list = await aiService.listSavedPackages();
      setSavedPackages(Array.isArray(list) ? list : []);
    } catch {
      // Backend may be offline or not configured
    }
  };

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'departure_date' || key === 'return_date') {
        const calc = computeNightsAndDays(
          key === 'departure_date' ? value : prev.departure_date,
          key === 'return_date' ? value : prev.return_date
        );
        if (calc) {
          next.nights = calc.nights;
          next.days = calc.days;
        }
      }
      if (key === 'adults' || key === 'children') {
        const a = Number(key === 'adults' ? value : prev.adults) || 0;
        const c = Number(key === 'children' ? value : prev.children) || 0;
        next.total_travellers = Math.max(1, a + c);
      }
      return next;
    });
  };

  const toggleArrayItem = (key, item) => {
    setForm((prev) => {
      const arr = prev[key] || [];
      const exists = arr.includes(item);
      return {
        ...prev,
        [key]: exists ? arr.filter((x) => x !== item) : [...arr, item],
      };
    });
  };

  const handleGenerate = async (e) => {
    e?.preventDefault();
    if (!form.starting_city.trim() || !form.destination.trim()) {
      showToast('Please enter both starting city and destination.', 'error');
      setStep(1);
      return;
    }
    setGenerating(true);
    setEditMode(false);
    try {
      const payload = {
        ...form,
        nights: Number(form.nights),
        days: Number(form.days),
        adults: Number(form.adults),
        children: Number(form.children),
        total_travellers: Number(form.total_travellers),
        total_budget: Number(form.total_budget),
        custom_payment_terms: form.custom_payment_terms?.trim() || null,
      };
      const result = await aiService.generatePackage(payload);
      setBrochure(result);
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
        setPdfPreviewUrl(null);
      }
      showToast('Travel package brochure generated!', 'success');
      loadSavedPackages();
    } catch (err) {
      showToast(err?.message || 'Failed to generate travel package.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateItinerary = async () => {
    if (!brochure) return;
    setRegeneratingItin(true);
    try {
      const updated = await aiService.regeneratePackageItinerary(brochure);
      setBrochure(updated);
      showToast('Day-wise itinerary regenerated.', 'success');
    } catch (err) {
      showToast(err?.message || 'Could not regenerate itinerary.', 'error');
    } finally {
      setRegeneratingItin(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!brochure) return;
    try {
      if (brochure.package_id) {
        const saved = await aiService.updateSavedPackage(brochure.package_id, brochure);
        setBrochure(saved);
        loadSavedPackages();
      }
      setEditMode(false);
      showToast('Package edits saved for PDF export.', 'success');
    } catch (err) {
      showToast(err?.message || 'Could not save edits to server.', 'error');
    }
  };

  const fetchPdfBlob = async () => {
    if (!brochure) return null;
    setPdfBusy(true);
    try {
      const blob = await aiService.exportPackagePdf(brochure);
      return blob;
    } catch (err) {
      showToast(err?.message || 'Failed to generate PDF.', 'error');
      return null;
    } finally {
      setPdfBusy(false);
    }
  };

  const handleRegeneratePdf = async () => {
    const blob = await fetchPdfBlob();
    if (!blob) return;
    if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    const url = URL.createObjectURL(blob);
    setPdfPreviewUrl(url);
    showToast('PDF regenerated with latest package details.', 'success');
  };

  const handleDownloadPdf = async () => {
    const blob = await fetchPdfBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildPdfFilename(brochure);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(`Downloaded ${buildPdfFilename(brochure)}`, 'success');
  };

  const handlePrintPdf = async () => {
    const blob = await fetchPdfBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (win) {
      win.addEventListener('load', () => win.print());
    } else {
      showToast('Please allow pop-ups to print the PDF.', 'info');
    }
  };

  const handleSharePdf = async () => {
    const blob = await fetchPdfBlob();
    if (!blob) return;
    const filename = buildPdfFilename(brochure);
    const file = new File([blob], filename, { type: 'application/pdf' });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: brochure.overview.package_title,
          text: `${brochure.overview.package_title} (${brochure.overview.duration_label})`,
          files: [file],
        });
        return;
      } catch {
        // Fallback to download + clipboard
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    try {
      await navigator.clipboard.writeText(
        `${brochure.overview.package_title} — ${brochure.overview.duration_label} (${brochure.overview.departure_date} to ${brochure.overview.return_date})`
      );
      showToast('PDF downloaded and package summary copied to clipboard!', 'success');
    } catch {
      showToast('PDF downloaded for sharing.', 'success');
    }
  };

  const handleDeleteSaved = async (packageId) => {
    try {
      await aiService.deleteSavedPackage(packageId);
      setSavedPackages((prev) => prev.filter((p) => p.package_id !== packageId));
      showToast('Saved package deleted.', 'info');
    } catch (err) {
      showToast(err?.message || 'Failed to delete package.', 'error');
    }
  };

  const theme = brochure?.theme_and_media;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      {/* Top Hero Header */}
      <div
        className="wt-glass-card"
        style={{
          padding: '1.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <Badge variant="info">AI Brochure Studio</Badge>
            {user && <Badge variant="success">Auto-Save Enabled</Badge>}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 700 }}>
            Create Your Personalized Travel Package
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--wt-text-muted)', maxWidth: 680 }}>
            Generate an agency-grade multi-page tour package brochure with day-wise itinerary,
            pricing estimates, payment schedule, inclusions, weather intelligence, and print-ready PDF export.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => setShowSaved((s) => !s)}>
            <History size={16} />
            Saved Packages ({savedPackages.length})
          </Button>
          {brochure && (
            <Button
              variant="ghost"
              onClick={() => {
                setBrochure(null);
                setEditMode(false);
                if (pdfPreviewUrl) {
                  URL.revokeObjectURL(pdfPreviewUrl);
                  setPdfPreviewUrl(null);
                }
              }}
            >
              Create New Package
            </Button>
          )}
        </div>
      </div>

      {/* Saved Packages Drawer */}
      {showSaved && (
        <Card title="Previously Generated Packages">
          {savedPackages.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--wt-text-muted)' }}>
              No saved packages yet. Generate a travel package to save it automatically.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {savedPackages.map((pkg) => (
                <div
                  key={pkg.package_id}
                  style={{
                    padding: '1rem',
                    borderRadius: '0.75rem',
                    border: '1px solid var(--wt-border)',
                    background: 'rgba(255,255,255,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{pkg.overview?.package_title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--wt-text-muted)' }}>
                    {pkg.overview?.duration_label} • {pkg.overview?.departure_date}
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    Est. {formatMoney(pkg.pricing?.total_package_cost, pkg.pricing?.currency)}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
                    <Button
                      size="sm"
                      onClick={() => {
                        setBrochure(pkg);
                        setShowSaved(false);
                        setEditMode(false);
                      }}
                    >
                      <Eye size={14} /> Open
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteSaved(pkg.package_id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Multi-Step Input Form */}
      {!brochure && (
        <Card>
          {/* Stepper Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1.75rem',
            }}
          >
            {STEPS.map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  style={{
                    textAlign: 'left',
                    padding: '0.85rem 1rem',
                    borderRadius: '0.75rem',
                    border: active
                      ? '1.5px solid var(--wt-accent, #38bdf8)'
                      : '1px solid var(--wt-border)',
                    background: active
                      ? 'rgba(56, 189, 248, 0.12)'
                      : done
                      ? 'rgba(34, 197, 94, 0.08)'
                      : 'rgba(255,255,255,0.03)',
                    color: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.75 }}>
                    STEP {s.id} {done ? '✓' : ''}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '0.15rem' }}>
                    {s.title}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--wt-text-muted)' }}>{s.desc}</div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleGenerate}>
            {step === 1 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                <Input
                  label="Starting City"
                  value={form.starting_city}
                  onChange={(e) => updateField('starting_city', e.target.value)}
                  placeholder="e.g., Mumbai"
                  required
                />
                <Input
                  label="Destination"
                  value={form.destination}
                  onChange={(e) => updateField('destination', e.target.value)}
                  placeholder="e.g., Kashmir, Manali, Goa, Rajasthan"
                  required
                />
                <Input
                  label="Departure Date"
                  type="date"
                  value={form.departure_date}
                  onChange={(e) => updateField('departure_date', e.target.value)}
                  required
                />
                <Input
                  label="Return Date"
                  type="date"
                  value={form.return_date}
                  onChange={(e) => updateField('return_date', e.target.value)}
                  required
                />
                <Input
                  label="Number of Nights"
                  type="number"
                  min={1}
                  max={30}
                  value={form.nights}
                  onChange={(e) => updateField('nights', e.target.value)}
                  required
                />
                <Input
                  label="Number of Days"
                  type="number"
                  min={1}
                  max={31}
                  value={form.days}
                  onChange={(e) => updateField('days', e.target.value)}
                  required
                />
                <Input
                  label="Number of Adults"
                  type="number"
                  min={1}
                  max={50}
                  value={form.adults}
                  onChange={(e) => updateField('adults', e.target.value)}
                  required
                />
                <Input
                  label="Number of Children"
                  type="number"
                  min={0}
                  max={50}
                  value={form.children}
                  onChange={(e) => updateField('children', e.target.value)}
                />
                <Input
                  label="Total Travellers"
                  type="number"
                  min={1}
                  max={100}
                  value={form.total_travellers}
                  onChange={(e) => updateField('total_travellers', e.target.value)}
                  required
                />
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <Input
                    label="Total Budget"
                    type="number"
                    min={1000}
                    value={form.total_budget}
                    onChange={(e) => updateField('total_budget', e.target.value)}
                    required
                  />
                  <Select
                    label="Currency"
                    value={form.currency}
                    onChange={(e) => updateField('currency', e.target.value)}
                    options={[
                      { value: 'INR', label: 'INR (₹)' },
                      { value: 'USD', label: 'USD ($)' },
                      { value: 'EUR', label: 'EUR (€)' },
                    ]}
                  />
                  <Select
                    label="Budget Category"
                    value={form.budget_category}
                    onChange={(e) => updateField('budget_category', e.target.value)}
                    options={[
                      { value: 'Budget', label: 'Budget' },
                      { value: 'Standard', label: 'Standard' },
                      { value: 'Premium', label: 'Premium' },
                      { value: 'Luxury', label: 'Luxury' },
                    ]}
                  />
                  <Select
                    label="Travel Type"
                    value={form.travel_type}
                    onChange={(e) => updateField('travel_type', e.target.value)}
                    options={[
                      { value: 'Family', label: 'Family' },
                      { value: 'Friends', label: 'Friends' },
                      { value: 'Couple', label: 'Couple' },
                      { value: 'Solo', label: 'Solo' },
                      { value: 'Group', label: 'Group' },
                    ]}
                  />
                  <Input
                    label="Accommodation Type"
                    value={form.accommodation_type}
                    onChange={(e) => updateField('accommodation_type', e.target.value)}
                    placeholder="e.g., 3-Star Hotel, Boutique Resort, Houseboat"
                  />
                  <Input
                    label="Transportation Type"
                    value={form.transportation_type}
                    onChange={(e) => updateField('transportation_type', e.target.value)}
                    placeholder="e.g., Private AC Sedan / Innova / Volvo"
                  />
                  <Input
                    label="Food Preferences"
                    value={form.food_preferences}
                    onChange={(e) => updateField('food_preferences', e.target.value)}
                    placeholder="e.g., Breakfast & Dinner (Veg / Non-Veg)"
                  />
                </div>

                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                    Preferred Activities
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {ACTIVITY_OPTIONS.map((act) => {
                      const selected = form.preferred_activities.includes(act);
                      return (
                        <button
                          key={act}
                          type="button"
                          onClick={() => toggleArrayItem('preferred_activities', act)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '999px',
                            border: selected ? '1px solid #38bdf8' : '1px solid var(--wt-border)',
                            background: selected ? 'rgba(56,189,248,0.18)' : 'transparent',
                            color: 'inherit',
                            fontSize: '0.84rem',
                            cursor: 'pointer',
                          }}
                        >
                          {selected ? '✓ ' : '+ '}
                          {act}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <p style={{ marginTop: 0, color: 'var(--wt-text-muted)' }}>
                  Select all destination experiences you want featured in your itinerary and brochure:
                </p>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                    gap: '0.75rem',
                  }}
                >
                  {EXPERIENCE_OPTIONS.map((exp) => {
                    const selected = form.experiences.includes(exp);
                    return (
                      <button
                        key={exp}
                        type="button"
                        onClick={() => toggleArrayItem('experiences', exp)}
                        style={{
                          padding: '0.9rem 1rem',
                          borderRadius: '0.75rem',
                          border: selected ? '1.5px solid #38bdf8' : '1px solid var(--wt-border)',
                          background: selected ? 'rgba(56,189,248,0.16)' : 'rgba(255,255,255,0.03)',
                          color: 'inherit',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{exp}</span>
                        {selected && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: 600, marginBottom: '0.45rem' }}>
                    Special Requirements & Custom Places
                  </label>
                  <textarea
                    rows={4}
                    value={form.special_requirements}
                    onChange={(e) => updateField('special_requirements', e.target.value)}
                    placeholder="Example: I want to visit Kashmir for 8 nights and 9 days with my family. Include Gulmarg, Sonamarg, Pahalgam and Srinagar. I want a comfortable hotel and affordable transportation."
                    style={{
                      width: '100%',
                      padding: '0.8rem',
                      borderRadius: '0.65rem',
                      border: '1px solid var(--wt-border)',
                      background: 'rgba(255,255,255,0.04)',
                      color: 'inherit',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                    }}
                  />
                </div>
                <Input
                  label="Custom Payment Terms (Optional)"
                  value={form.custom_payment_terms}
                  onChange={(e) => updateField('custom_payment_terms', e.target.value)}
                  placeholder="Leave blank for suggested 4-installment schedule, or specify preferred split"
                />

                <div
                  style={{
                    padding: '1rem',
                    borderRadius: '0.75rem',
                    background: 'rgba(56,189,248,0.08)',
                    border: '1px solid rgba(56,189,248,0.25)',
                    fontSize: '0.88rem',
                  }}
                >
                  <strong>Ready to Generate:</strong> {form.starting_city} → {form.destination} •{' '}
                  {form.nights} Nights / {form.days} Days • {form.total_travellers} Travellers •{' '}
                  Budget: {formatMoney(form.total_budget, form.currency)} ({form.budget_category})
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--wt-border)',
              }}
            >
              <Button
                type="button"
                variant="secondary"
                disabled={step === 1 || generating}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                <ChevronLeft size={16} /> Back
              </Button>

              {step < 4 ? (
                <Button type="button" onClick={() => setStep((s) => Math.min(4, s + 1))}>
                  Next <ChevronRight size={16} />
                </Button>
              ) : (
                <Button type="submit" disabled={generating}>
                  <Sparkles size={16} />
                  {generating ? 'Generating Your Travel Package...' : 'Generate My Travel Package'}
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      {/* Brochure Preview & Action Bar */}
      {brochure && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* 7-Button Action Toolbar */}
          <Card>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
              <Button
                size="sm"
                variant={!editMode ? 'primary' : 'secondary'}
                onClick={() => setEditMode(false)}
              >
                <Eye size={15} /> Preview Package
              </Button>
              <Button
                size="sm"
                variant={editMode ? 'primary' : 'secondary'}
                onClick={() => (editMode ? handleSaveEdits() : setEditMode(true))}
              >
                {editMode ? <Save size={15} /> : <Edit3 size={15} />}
                {editMode ? 'Save Edits' : 'Edit Package'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={regeneratingItin}
                onClick={handleRegenerateItinerary}
              >
                <RefreshCw size={15} />
                {regeneratingItin ? 'Regenerating...' : 'Regenerate Itinerary'}
              </Button>
              <Button size="sm" variant="secondary" disabled={pdfBusy} onClick={handleRegeneratePdf}>
                <FileText size={15} /> Regenerate PDF
              </Button>
              <Button size="sm" disabled={pdfBusy} onClick={handleDownloadPdf}>
                <Download size={15} /> Download PDF
              </Button>
              <Button size="sm" variant="secondary" disabled={pdfBusy} onClick={handlePrintPdf}>
                <Printer size={15} /> Print PDF
              </Button>
              <Button size="sm" variant="secondary" disabled={pdfBusy} onClick={handleSharePdf}>
                <Share2 size={15} /> Share PDF
              </Button>
            </div>
          </Card>

          {/* Inline PDF Preview iframe when user clicks Regenerate PDF */}
          {pdfPreviewUrl && (
            <Card title={`PDF Preview — ${buildPdfFilename(brochure)}`}>
              <iframe
                title="Travel Package Brochure PDF Preview"
                src={pdfPreviewUrl}
                style={{ width: '100%', height: '650px', border: 'none', borderRadius: '0.5rem' }}
              />
            </Card>
          )}

          {/* Cover Banner Preview */}
          <div
            style={{
              borderRadius: '1rem',
              overflow: 'hidden',
              border: '1px solid var(--wt-border)',
              background: theme?.primary_hex || '#1B4965',
              color: '#ffffff',
            }}
          >
            {theme?.hero_image_url && (
              <img
                src={theme.hero_image_url}
                alt={brochure.overview.destination}
                style={{ width: '100%', height: '260px', objectFit: 'cover', display: 'block' }}
              />
            )}
            <div style={{ padding: '1.75rem' }}>
              <div style={{ fontSize: '0.8rem', letterSpacing: '0.08em', fontWeight: 700, opacity: 0.85 }}>
                MUSAFIR • {brochure.overview.duration_label.toUpperCase()} • {brochure.overview.budget_category.toUpperCase()}
              </div>
              {editMode ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.5rem' }}>
                  <Input
                    label="Package Title"
                    value={brochure.overview.package_title}
                    onChange={(e) =>
                      setBrochure((b) => ({
                        ...b,
                        overview: { ...b.overview, package_title: e.target.value },
                      }))
                    }
                  />
                  <Input
                    label="Tagline"
                    value={brochure.overview.tagline}
                    onChange={(e) =>
                      setBrochure((b) => ({
                        ...b,
                        overview: { ...b.overview, tagline: e.target.value },
                      }))
                    }
                  />
                </div>
              ) : (
                <>
                  <h2 style={{ margin: '0.4rem 0', fontSize: '1.85rem' }}>
                    {brochure.overview.package_title}
                  </h2>
                  <p style={{ margin: 0, opacity: 0.9 }}>{brochure.overview.tagline}</p>
                </>
              )}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '1.25rem',
                  marginTop: '1.25rem',
                  fontSize: '0.9rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPin size={15} /> {brochure.overview.starting_city} → {brochure.overview.destination}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Calendar size={15} /> {brochure.overview.departure_date} to {brochure.overview.return_date}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Users size={15} /> {brochure.overview.total_travellers} Travellers ({brochure.overview.travel_type})
                </span>
              </div>
            </div>
          </div>

          {/* Destination Info */}
          <Card title={`Destination Guide: ${brochure.overview.destination}`}>
            <p style={{ marginTop: 0 }}>{brochure.overview.destination_introduction}</p>
            <p style={{ color: 'var(--wt-text-muted)' }}>{brochure.destination_info.about}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              <div>
                <h4>Package Highlights</h4>
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {brochure.overview.package_highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>Famous Food & Culture</h4>
                <p style={{ fontSize: '0.9rem', margin: '0 0 0.5rem' }}>
                  {brochure.destination_info.local_culture}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {brochure.destination_info.famous_food.map((f, i) => (
                    <Badge key={i}>{f}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Day-Wise Itinerary */}
          <Card title={`Day-Wise Tour Itinerary (${brochure.itinerary.length} Days)`}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {brochure.itinerary.map((day, idx) => (
                <div
                  key={day.day_number}
                  style={{
                    padding: '1.1rem',
                    borderRadius: '0.85rem',
                    border: '1px solid var(--wt-border)',
                    background: 'rgba(255,255,255,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <Badge variant="info">DAY {day.day_number} • {day.date}</Badge>
                    <span style={{ fontSize: '0.85rem', color: 'var(--wt-text-muted)' }}>{day.meals}</span>
                  </div>

                  {editMode ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.6rem' }}>
                      <Input
                        label="Day Title"
                        value={day.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrochure((b) => {
                            const days = [...b.itinerary];
                            days[idx] = { ...days[idx], title: val };
                            return { ...b, itinerary: days };
                          });
                        }}
                      />
                      <textarea
                        rows={3}
                        value={day.description}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrochure((b) => {
                            const days = [...b.itinerary];
                            days[idx] = { ...days[idx], description: val };
                            return { ...b, itinerary: days };
                          });
                        }}
                        style={{
                          width: '100%',
                          padding: '0.65rem',
                          borderRadius: '0.5rem',
                          border: '1px solid var(--wt-border)',
                          background: 'rgba(255,255,255,0.04)',
                          color: 'inherit',
                        }}
                      />
                    </div>
                  ) : (
                    <>
                      <h3 style={{ margin: '0.5rem 0 0.35rem' }}>{day.title}</h3>
                      <p style={{ margin: '0 0 0.75rem', fontSize: '0.92rem' }}>{day.description}</p>
                    </>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.85rem' }}>
                    <div><strong>Morning:</strong> {day.morning_activities.join(', ') || 'Leisure'}</div>
                    <div><strong>Afternoon:</strong> {day.afternoon_activities.join(', ') || 'Sightseeing'}</div>
                    <div><strong>Evening:</strong> {day.evening_activities.join(', ') || 'Relaxation'}</div>
                  </div>
                  <div style={{ marginTop: '0.6rem', fontSize: '0.83rem', color: 'var(--wt-text-muted)' }}>
                    <strong>Stay:</strong> {day.accommodation} • <strong>Transport:</strong> {day.transportation}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Pricing & Payment Schedule */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            <Card title="Tour Cost & Package Pricing (Estimated)">
              <p style={{ fontSize: '0.82rem', color: 'var(--wt-text-muted)', marginTop: 0 }}>
                {brochure.pricing.pricing_disclaimer}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '0.65rem', background: 'rgba(56,189,248,0.1)' }}>
                  <div style={{ fontSize: '0.78rem' }}>Total Package (Est.)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                    {formatMoney(brochure.pricing.total_package_cost, brochure.pricing.currency)}
                  </div>
                </div>
                <div style={{ padding: '0.75rem', borderRadius: '0.65rem', background: 'rgba(34,197,94,0.1)' }}>
                  <div style={{ fontSize: '0.78rem' }}>Per Person (Est.)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                    {formatMoney(brochure.pricing.cost_per_person, brochure.pricing.currency)}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.88rem', marginBottom: '0.75rem' }}>
                <strong>Budget Fit ({brochure.pricing.budget_fit_status}):</strong>{' '}
                {brochure.pricing.budget_fit_note}
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <tbody>
                  {brochure.pricing.cost_breakdown_rows.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--wt-border)' }}>
                      <td style={{ padding: '0.45rem 0' }}>{r.item}</td>
                      <td style={{ padding: '0.45rem 0', textAlign: 'right', fontWeight: 600 }}>
                        {formatMoney(r.estimated_cost, brochure.pricing.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card title="Suggested Payment Schedule">
              <p style={{ fontSize: '0.82rem', color: 'var(--wt-text-muted)', marginTop: 0 }}>
                {brochure.payment_schedule.disclaimer}
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <tbody>
                  {brochure.payment_schedule.installments.map((inst, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--wt-border)' }}>
                      <td style={{ padding: '0.5rem 0' }}>
                        <strong>{inst.stage}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--wt-text-muted)' }}>
                          {inst.due_timing}
                        </div>
                      </td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>{inst.percentage}%</td>
                      <td style={{ padding: '0.5rem 0', textAlign: 'right', fontWeight: 600 }}>
                        {formatMoney(inst.amount, brochure.pricing.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          {/* Inclusions & Exclusions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
            <Card title="Inclusions">
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {brochure.inclusions.map((item, i) => (
                  <li key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <Check size={16} color="#22c55e" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Exclusions">
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {brochure.exclusions.map((item, i) => (
                  <li key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <X size={16} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Weather & Terms */}
          <Card title="Weather Intelligence & Terms">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              <div>
                <Badge variant={brochure.weather_and_travel_info.live_forecast_available ? 'success' : 'warning'}>
                  {brochure.weather_and_travel_info.live_forecast_available
                    ? 'Live Open-Meteo Forecast'
                    : 'Seasonal Expectations'}
                </Badge>
                <p style={{ fontSize: '0.9rem' }}>{brochure.weather_and_travel_info.live_forecast_summary}</p>
                <p style={{ fontSize: '0.88rem', color: 'var(--wt-text-muted)' }}>
                  {brochure.weather_and_travel_info.seasonal_expectations}
                </p>
              </div>
              <div>
                <strong>Terms & Conditions</strong>
                <p style={{ fontSize: '0.88rem', color: 'var(--wt-text-muted)' }}>
                  {brochure.terms_and_conditions.provider_confirmation_note}
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem' }}>
                  {brochure.terms_and_conditions.booking_conditions.slice(0, 3).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                  {brochure.terms_and_conditions.cancellation_policy.slice(0, 2).map((t, i) => (
                    <li key={`c_${i}`}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
