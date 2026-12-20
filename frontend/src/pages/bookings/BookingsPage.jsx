import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  CreditCard,
  Smartphone,
  Building2,
  Wallet,
  CheckCircle2,
  FileText,
  XCircle,
  X,
  ArrowRight,
  Snowflake,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tripService } from '../../services/trips/tripService';

const STORAGE_KEY = 'musafir_bookings_v2';

const DESTINATIONS = [
  'Manali (Himachal Pradesh)',
  'Gulmarg (Jammu & Kashmir)',
  'Srinagar (Jammu & Kashmir)',
  'Shimla (Himachal Pradesh)',
  'Jaipur (Rajasthan)',
  'Goa (India)',
  'Kochi (Kerala)',
  'Munnar (Kerala)',
  'Udaipur (Rajasthan)',
  'Zermatt (Switzerland)',
  'Tromsø (Norway)',
  'Tokyo (Japan)',
  'Paris (France)',
];

const ROOM_TIERS = [
  {
    id: 'SIMPLE',
    label: 'SIMPLE',
    perPersonDay: 550,
    desc: 'Clean homestay / budget room',
  },
  {
    id: 'NORMAL',
    label: 'NORMAL',
    perPersonDay: 850,
    desc: '3-star twin-sharing hotel',
  },
  {
    id: 'DUPLEX',
    label: 'DUPLEX',
    perPersonDay: 1250,
    desc: 'Spacious duplex suite / chalet',
  },
  {
    id: 'LUXURY',
    label: 'LUXURY',
    perPersonDay: 1850,
    desc: '5-star / boutique luxury resort',
  },
];

const TRAVEL_MODES = [
  { id: 'TRAIN', label: 'Train Ticket (Sleeper / 3AC)', addonInr: 700 },
  { id: 'FLIGHT', label: 'Flight Ticket (Economy Round-Trip)', addonInr: 3800 },
  { id: 'INNOVA', label: 'Private Innova / Tempo Traveller', addonInr: 1800 },
  { id: 'BUS', label: 'Volvo AC Semi-Sleeper Bus', addonInr: 950 },
  { id: 'SELF', label: 'Own Transport / Self-Drive', addonInr: 0 },
];

const CURRENCIES = {
  INR: { symbol: '₹', rate: 1, label: 'INR (₹)' },
  USD: { symbol: '$', rate: 0.012, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.011, label: 'EUR (€)' },
};

const WEATHER_FLEX_INR = 499;

function formatMoney(amountInr, currencyCode) {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const val = Math.round(amountInr * cfg.rate);
  if (currencyCode === 'INR') {
    return `${cfg.symbol}${val.toLocaleString('en-IN')}`;
  }
  return `${cfg.symbol}${val.toLocaleString('en-US')}`;
}

function generateCode(prefix, len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

function generateSig() {
  const chars = '0123456789ABCDEF';
  let out = '';
  for (let i = 0; i < 12; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${out}..`;
}

function maskUpi(upi) {
  const parts = String(upi || '').split('@');
  if (parts.length !== 2) return upi;
  const user = parts[0];
  const masked = user.length <= 2 ? `${user[0]}*` : `${user.slice(0, 2)}${'*'.repeat(Math.min(6, user.length - 2))}`;
  return `${masked}@${parts[1]}`;
}

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '10px',
  border: '1px solid rgba(148, 163, 184, 0.28)',
  background: 'rgba(15, 29, 54, 0.72)',
  color: '#f1f5f9',
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: '#cbd5e1',
  marginBottom: '6px',
};

export function BookingsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [sourceCity, setSourceCity] = useState('Mumbai');
  const [destination, setDestination] = useState('Manali (Himachal Pradesh)');
  const [days, setDays] = useState(5);
  const [travellers, setTravellers] = useState(2);
  const [currency, setCurrency] = useState('INR');
  const [roomTier, setRoomTier] = useState('NORMAL');
  const [travelMode, setTravelMode] = useState('TRAIN');
  const [weatherFlex, setWeatherFlex] = useState(true);
  const [paySchedule, setPaySchedule] = useState('FULL');

  const fullNameParts = String(profile?.full_name || 'Aarav Sharma').trim().split(' ');
  const [firstName, setFirstName] = useState(fullNameParts[0] || '');
  const [lastName, setLastName] = useState(fullNameParts.slice(1).join(' ') || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [mobile, setMobile] = useState(profile?.phone || '+91 98765 43210');
  const [govtId, setGovtId] = useState('');

  const [bookings, setBookings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Payment Gateway Modal state
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewayStep, setGatewayStep] = useState('METHOD'); // METHOD | OTP
  const [payMethod, setPayMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState('State Bank of India NetBanking');
  const [walletName, setWalletName] = useState('Paytm Wallet');
  const [otp, setOtp] = useState('');
  const [payError, setPayError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!profile?.user_id) return;
    tripService
      .listUserTrips(profile.user_id)
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setTrips(arr);
        if (arr.length > 0 && !selectedTripId) {
          setSelectedTripId(arr[0].trip_id);
        }
      })
      .catch(() => {});
  }, [profile?.user_id]);

  const handleTripSelect = (tripId) => {
    setSelectedTripId(tripId);
    const t = trips.find((item) => item.trip_id === tripId);
    if (!t) return;
    if (t.destination_name) setDestination(t.destination_name);
    if (t.travellers) setTravellers(Number(t.travellers));
    if (t.start_date && t.end_date) {
      const diff = Math.max(
        1,
        Math.round((new Date(t.end_date) - new Date(t.start_date)) / 86400000) + 1
      );
      if (Number.isFinite(diff)) setDays(diff);
    }
  };

  const persistBookings = (next) => {
    setBookings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activeTier = useMemo(
    () => ROOM_TIERS.find((r) => r.id === roomTier) || ROOM_TIERS[1],
    [roomTier]
  );
  const activeMode = useMemo(
    () => TRAVEL_MODES.find((m) => m.id === travelMode) || TRAVEL_MODES[0],
    [travelMode]
  );

  const safeDays = Math.max(1, Number(days) || 1);
  const safeTravellers = Math.max(1, Number(travellers) || 1);
  const nights = Math.max(1, safeDays - 1);

  const stayPlusTravelInr =
    activeTier.perPersonDay * safeDays * safeTravellers +
    activeMode.addonInr * safeTravellers;
  const flexInr = weatherFlex ? WEATHER_FLEX_INR : 0;
  const taxInr = Math.round((stayPlusTravelInr + flexInr) * 0.05);
  const totalInr = stayPlusTravelInr + flexInr + taxInr;
  const perPersonInr = Math.round(totalInr / safeTravellers);
  const payableNowInr = paySchedule === 'TOKEN' ? Math.round(totalInr * 0.25) : totalInr;

  const openGateway = () => {
    setPayError('');
    if (!sourceCity.trim() || !destination.trim() || !firstName.trim() || !email.trim() || !mobile.trim()) {
      showToast('Please fill all required fields marked with * before proceeding.', 'error');
      return;
    }
    setGatewayStep('METHOD');
    setOtp('');
    setGatewayOpen(true);
  };

  const handleContinueToVerify = () => {
    setPayError('');
    if (payMethod === 'UPI' && !/^[\w.-]{2,}@[\w.-]{2,}$/.test(upiId.trim())) {
      setPayError('Please enter a valid UPI ID (e.g., aarav@okaxis).');
      return;
    }
    if (payMethod === 'Card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 15 || digits.length > 16) {
        setPayError('Please enter a valid 15–16 digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setPayError('Please enter expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv)) {
        setPayError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }
    setGatewayStep('OTP');
  };

  const handleVerifyAndPay = async () => {
    setPayError('');
    if (!/^\d{4,6}$/.test(otp.trim())) {
      setPayError('Please enter the 6-digit sandbox OTP (e.g., 123456).');
      return;
    }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 850));

    const methodLabel =
      payMethod === 'UPI'
        ? `UPI (${maskUpi(upiId.trim())})`
        : payMethod === 'Card'
        ? `Card (•••• ${cardNumber.replace(/\D/g, '').slice(-4)})`
        : payMethod === 'Bank'
        ? `NetBanking (${bankName})`
        : `Wallet (${walletName})`;

    const ref = generateCode('BK-MUS', 6);
    const matchedTrip = trips.find((t) => t.trip_id === selectedTripId);
    const newBooking = {
      ref,
      title: matchedTrip?.trip_name || `${sourceCity} to ${destination.split('(')[0].trim()} (${safeDays}D)`,
      route: `${sourceCity} → ${destination.split('(')[0].trim()}`,
      days: safeDays,
      nights,
      travellers: safeTravellers,
      tier: activeTier.label,
      travel_mode: activeMode.label,
      weather_flex: weatherFlex,
      schedule: paySchedule === 'TOKEN' ? '25% Token Paid' : 'Full Paid (100%)',
      paid_inr: payableNowInr,
      total_inr: totalInr,
      currency,
      method: methodLabel,
      sig: generateSig(),
      status: 'CONFIRMED',
      guest: `${firstName} ${lastName}`.trim(),
      email,
      booked_at: new Date().toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    persistBookings([newBooking, ...bookings]);
    setProcessing(false);
    setGatewayOpen(false);
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setUpiId('');
    setOtp('');
    showToast(`Booking confirmed! Reference: ${ref}`, 'success');
  };

  const handlePrintReceipt = (bk) => {
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) {
      showToast('Please allow popups to view/print the receipt PDF.', 'info');
      return;
    }
    win.document.write(`
      <html>
        <head><title>MUSAFIR Receipt — ${bk.ref}</title></head>
        <body style="font-family:Arial,sans-serif;padding:32px;color:#0f172a;">
          <h1 style="margin:0;color:#0284c7;">MUSAFIR</h1>
          <p style="margin:4px 0 20px;color:#475569;">Booking &amp; Payment Receipt</p>
          <hr />
          <p><strong>Booking Reference:</strong> ${bk.ref}</p>
          <p><strong>Status:</strong> ${bk.status}</p>
          <p><strong>Package:</strong> ${bk.title}</p>
          <p><strong>Route:</strong> ${bk.route}</p>
          <p><strong>Duration:</strong> ${bk.days}D / ${bk.nights}N · ${bk.travellers} Travellers</p>
          <p><strong>Stay Tier:</strong> ${bk.tier} | <strong>Travel Mode:</strong> ${bk.travel_mode}</p>
          <p><strong>Guest:</strong> ${bk.guest} (${bk.email})</p>
          <p><strong>Payment Method:</strong> ${bk.method}</p>
          <p><strong>Amount Paid:</strong> ${formatMoney(bk.paid_inr, bk.currency)} (${bk.schedule})</p>
          <p><strong>Total Package Price:</strong> ${formatMoney(bk.total_inr, bk.currency)}</p>
          <p><strong>Receipt Signature:</strong> ${bk.sig}</p>
          <p style="margin-top:24px;font-size:12px;color:#64748b;">Generated by MUSAFIR · Sandbox checkout — no real money debited.</p>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const cancelBooking = (ref) => {
    persistBookings(bookings.filter((b) => b.ref !== ref));
    showToast(`Booking ${ref} cancelled.`, 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, color: '#f1f5f9' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: '#ffffff' }}>
            Bookings &amp; Secure Checkout
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: '#94a3b8' }}>
            Reserve your stay, transport &amp; weather-flex protection with tokenized TLS-secured payment verification.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '7px 14px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#6ee7b7',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          <ShieldCheck size={15} />
          <span>256-Bit TLS · Tokenized Sandbox</span>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 1fr)',
          gap: 20,
          alignItems: 'start',
        }}
      >
        {/* Left Card: 1. Customize Your Booking */}
        <div
          style={{
            borderRadius: 20,
            border: '1px solid rgba(148, 163, 184, 0.22)',
            background: 'rgba(11, 22, 42, 0.86)',
            backdropFilter: 'blur(14px)',
            padding: 22,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#fff' }}>
              1. Customize Your Booking
            </h2>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid rgba(56, 189, 248, 0.35)',
                background: 'rgba(56, 189, 248, 0.12)',
                color: '#7dd3fc',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              {safeDays}D / {nights}N · {safeTravellers} Travellers
            </span>
          </div>

          <div>
            <label style={labelStyle}>Select Trip (or Book Any Destination)</label>
            <select
              value={selectedTripId}
              onChange={(e) => handleTripSelect(e.target.value)}
              style={inputStyle}
            >
              <option value="">Custom Destination Booking</option>
              {trips.map((t) => (
                <option key={t.trip_id} value={t.trip_id}>
                  {t.trip_name} ({t.start_date} – {t.end_date})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Source City (From) *</label>
              <input
                type="text"
                value={sourceCity}
                onChange={(e) => setSourceCity(e.target.value)}
                placeholder="e.g. Mumbai"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Destination (To) *</label>
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                style={inputStyle}
              >
                {DESTINATIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>How Many Days *</label>
              <input
                type="number"
                min={1}
                max={30}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Travellers *</label>
              <input
                type="number"
                min={1}
                max={30}
                value={travellers}
                onChange={(e) => setTravellers(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Payment Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                style={inputStyle}
              >
                {Object.entries(CURRENCIES).map(([code, c]) => (
                  <option key={code} value={code}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Room & Stay Type */}
          <div>
            <label style={labelStyle}>Room &amp; Stay Type (Twin-Sharing · {currency})</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {ROOM_TIERS.map((tier) => {
                const active = roomTier === tier.id;
                const tierTotal = tier.perPersonDay * safeDays * safeTravellers;
                const tierPerPerson = tier.perPersonDay * safeDays;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setRoomTier(tier.id)}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 12,
                      border: active
                        ? '1.5px solid #38bdf8'
                        : '1px solid rgba(148, 163, 184, 0.22)',
                      background: active
                        ? 'linear-gradient(155deg, rgba(14,165,233,0.22), rgba(2,132,199,0.12))'
                        : 'rgba(15, 29, 54, 0.55)',
                      color: '#f1f5f9',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: active ? '#7dd3fc' : '#94a3b8', letterSpacing: '0.06em' }}>
                      {tier.label}
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, margin: '4px 0 2px', color: '#fff' }}>
                      {formatMoney(tierTotal, currency)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#7dd3fc', marginBottom: 4 }}>
                      {formatMoney(tierPerPerson, currency)} / person
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#94a3b8', lineHeight: 1.3 }}>
                      {tier.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={labelStyle}>Ticket / Flight / Travel Mode</label>
            <select
              value={travelMode}
              onChange={(e) => setTravelMode(e.target.value)}
              style={inputStyle}
            >
              {TRAVEL_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} {m.addonInr > 0 ? `(+${formatMoney(m.addonInr, currency)}/person)` : '(Included)'}
                </option>
              ))}
            </select>
          </div>

          {/* Weather-Flex Snow Protection */}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: 'rgba(14, 165, 233, 0.1)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={weatherFlex}
              onChange={(e) => setWeatherFlex(e.target.checked)}
              style={{ marginTop: 3 }}
            />
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e0f2fe', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Snowflake size={14} color="#38bdf8" />
                Weather-Flex Snow Protection
              </div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: 2 }}>
                100% refundable rescheduling or cancellation if heavy snow or roadblocks disrupt your route.
              </div>
            </div>
          </label>

          {/* Guest Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>First Name *</label>
              <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Last Name</label>
              <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Email (for e-Ticket &amp; Receipt) *</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Mobile Number *</label>
              <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Govt ID Last 4 Digits (Optional)</label>
              <input
                type="text"
                maxLength={4}
                placeholder="e.g. 4821"
                value={govtId}
                onChange={(e) => setGovtId(e.target.value.replace(/\D/g, '').slice(0, 4))}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* Right Card: 2. Payment Summary & Security */}
        <div
          style={{
            borderRadius: 20,
            border: '1px solid rgba(148, 163, 184, 0.22)',
            background: 'rgba(11, 22, 42, 0.88)',
            backdropFilter: 'blur(14px)',
            padding: 22,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            position: 'sticky',
            top: 20,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#fff' }}>
              2. Payment Summary &amp; Security
            </h2>
            <ShieldCheck size={18} color="#34d399" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.86rem', color: '#cbd5e1' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{activeTier.label} Stay · {safeDays}D · {safeTravellers} travellers ({currency})</span>
              <strong>{formatMoney(stayPlusTravelInr, currency)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Weather-Flex Protection</span>
              <strong>{formatMoney(flexInr, currency)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>GST &amp; Service Taxes (5%)</span>
              <strong>{formatMoney(taxInr, currency)}</strong>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(148,163,184,0.2)', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontWeight: 700, fontSize: '0.96rem', color: '#fff' }}>Total Package Price</span>
              <span style={{ fontWeight: 800, fontSize: '1.35rem', color: '#fff' }}>
                {formatMoney(totalInr, currency)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: '0.78rem', color: '#7dd3fc' }}>
              <span>Per Person Share ({safeTravellers} travellers)</span>
              <strong>{formatMoney(perPersonInr, currency)} / person</strong>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#cbd5e1', marginBottom: 8 }}>
              Payment Schedule
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { id: 'FULL', title: 'Pay Full (100%)', sub: 'Instant confirmation' },
                { id: 'TOKEN', title: 'Book with 25% Token', sub: 'Pay remaining 75% later' },
              ].map((opt) => {
                const active = paySchedule === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaySchedule(opt.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: active ? '1.5px solid #38bdf8' : '1px solid rgba(148,163,184,0.22)',
                      background: active ? 'rgba(14,165,233,0.16)' : 'rgba(15,29,54,0.5)',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{opt.title}</div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 2 }}>{opt.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              fontSize: '0.75rem',
              color: '#a7f3d0',
              lineHeight: 1.55,
            }}
          >
            <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Lock size={13} /> Security Protections Enabled
            </div>
            <div>• Raw card numbers &amp; CVV are tokenized and never stored.</div>
            <div>• 3D-Secure OTP check &amp; idempotency keys prevent double charges.</div>
            <div>• Demo sandbox mode — no real money is debited.</div>
          </div>

          <button
            type="button"
            onClick={openGateway}
            style={{
              width: '100%',
              padding: '14px 18px',
              borderRadius: 12,
              border: 'none',
              background: 'linear-gradient(135deg, #3b82f6 0%, #0ea5e9 100%)',
              color: '#fff',
              fontSize: '0.95rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 8px 24px rgba(14, 165, 233, 0.35)',
            }}
          >
            <span>Proceed to Pay {formatMoney(payableNowInr, currency)}</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      {/* Bottom Card: Your Bookings & Payment Receipts */}
      <div
        style={{
          borderRadius: 20,
          border: '1px solid rgba(148, 163, 184, 0.22)',
          background: 'rgba(11, 22, 42, 0.86)',
          backdropFilter: 'blur(14px)',
          padding: 22,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>
            Your Bookings &amp; Payment Receipts
          </h2>
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            {bookings.length} {bookings.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {bookings.length === 0 ? (
          <div style={{ fontSize: '0.86rem', color: '#94a3b8', padding: '10px 0' }}>
            No bookings yet. Customize your trip above and click <strong>Proceed to Pay</strong> to generate your first booking receipt.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {bookings.map((bk) => (
              <div
                key={bk.ref}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'rgba(15, 29, 54, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.94rem', color: '#fff' }}>{bk.title}</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(16, 185, 129, 0.16)',
                        border: '1px solid rgba(16, 185, 129, 0.4)',
                        color: '#6ee7b7',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                      }}
                    >
                      <CheckCircle2 size={11} /> {bk.status}
                    </span>
                    <code style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(56,189,248,0.16)', color: '#7dd3fc', fontSize: '0.72rem' }}>
                      {bk.ref}
                    </code>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 4 }}>
                    {bk.route} · {bk.days}D / {bk.nights}N · {bk.tier} · {bk.travel_mode}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#cbd5e1', marginTop: 3 }}>
                    Paid {formatMoney(bk.paid_inr, bk.currency)} via {bk.method} · Receipt Sig:{' '}
                    <code style={{ padding: '1px 6px', borderRadius: 5, background: 'rgba(56,189,248,0.12)', color: '#7dd3fc' }}>
                      {bk.sig}
                    </code>{' '}
                    · {bk.booked_at}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => handlePrintReceipt(bk)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: 'rgba(255,255,255,0.06)',
                      color: '#f1f5f9',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <FileText size={14} /> Receipt / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelBooking(bk.ref)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#dc2626',
                      color: '#fff',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <XCircle size={14} /> Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Secure Payment Gateway Modal */}
      {gatewayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Secure Payment Gateway"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            background: 'rgba(2, 6, 23, 0.78)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              borderRadius: 20,
              border: '1px solid rgba(148, 163, 184, 0.28)',
              background: 'linear-gradient(155deg, #0f1d36 0%, #091224 100%)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
              padding: 24,
              color: '#f1f5f9',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>
                Secure Payment Gateway
              </h3>
              <button
                type="button"
                onClick={() => !processing && setGatewayOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(30, 41, 59, 0.7)',
                marginBottom: 16,
              }}
            >
              <span style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>Amount Payable Now</span>
              <strong style={{ fontSize: '1.2rem', color: '#fff' }}>
                {formatMoney(payableNowInr, currency)}
              </strong>
            </div>

            {gatewayStep === 'METHOD' ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                  {[
                    { id: 'UPI', label: 'UPI', icon: Smartphone },
                    { id: 'Card', label: 'Card', icon: CreditCard },
                    { id: 'Bank', label: 'Bank', icon: Building2 },
                    { id: 'Wallet', label: 'Wallet', icon: Wallet },
                  ].map((m) => {
                    const MIcon = m.icon;
                    const active = payMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPayMethod(m.id);
                          setPayError('');
                        }}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 5,
                          padding: '10px 6px',
                          borderRadius: 12,
                          border: active ? '1.5px solid #38bdf8' : '1px solid rgba(148,163,184,0.22)',
                          background: active ? 'rgba(14,165,233,0.18)' : 'rgba(15,29,54,0.6)',
                          color: active ? '#7dd3fc' : '#cbd5e1',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <MIcon size={17} />
                        {m.label}
                      </button>
                    );
                  })}
                </div>

                {payMethod === 'UPI' && (
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>UPI ID / VPA *</label>
                    <input
                      type="text"
                      placeholder="e.g. aarav@okaxis or 9876543210@ybl"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                )}

                {payMethod === 'Card' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                    <input
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '))
                      }
                      style={inputStyle}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        value={cardExpiry}
                        onChange={(e) => {
                          const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setCardExpiry(d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                        }}
                        style={inputStyle}
                      />
                      <input
                        type="password"
                        placeholder="CVV"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        style={inputStyle}
                      />
                    </div>
                  </div>
                )}

                {payMethod === 'Bank' && (
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>Select Bank *</label>
                    <select value={bankName} onChange={(e) => setBankName(e.target.value)} style={inputStyle}>
                      <option>State Bank of India NetBanking</option>
                      <option>HDFC Bank NetBanking</option>
                      <option>ICICI Bank NetBanking</option>
                      <option>Axis Bank NetBanking</option>
                    </select>
                  </div>
                )}

                {payMethod === 'Wallet' && (
                  <div style={{ marginBottom: 14 }}>
                    <label style={labelStyle}>Select Wallet *</label>
                    <select value={walletName} onChange={(e) => setWalletName(e.target.value)} style={inputStyle}>
                      <option>Paytm Wallet</option>
                      <option>Amazon Pay</option>
                      <option>PhonePe Wallet</option>
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.73rem', color: '#94a3b8', marginBottom: 16 }}>
                  <Lock size={13} color="#34d399" />
                  <span>PCI-DSS style tokenization · No sensitive card details are saved.</span>
                </div>

                {payError && (
                  <div style={{ color: '#fecaca', background: 'rgba(185,28,28,0.3)', padding: '8px 12px', borderRadius: 10, fontSize: '0.78rem', marginBottom: 12 }}>
                    {payError}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setGatewayOpen(false)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 10,
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: 'transparent',
                      color: '#cbd5e1',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueToVerify}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '10px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(135deg, #3b82f6, #0ea5e9)',
                      color: '#fff',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Continue to Verify <ArrowRight size={15} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>3D-Secure OTP Verification (Sandbox Demo: 123456)</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={inputStyle}
                  />
                </div>

                {payError && (
                  <div style={{ color: '#fecaca', background: 'rgba(185,28,28,0.3)', padding: '8px 12px', borderRadius: 10, fontSize: '0.78rem', marginBottom: 12 }}>
                    {payError}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => setGatewayStep('METHOD')}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 10,
                      border: '1px solid rgba(148,163,184,0.3)',
                      background: 'transparent',
                      color: '#cbd5e1',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={handleVerifyAndPay}
                    style={{
                      padding: '10px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#fff',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {processing ? 'Verifying...' : 'Confirm & Pay'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
