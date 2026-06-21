import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const CATEGORY_META = {
  transport: { unit: 'km', label: 'Distance' },
  energy: { unit: 'kWh', label: 'Amount' },
  food: { unit: 'kg', label: 'Weight' },
  goods: { unit: 'item', label: 'Items' },
  waste: { unit: 'kg', label: 'Weight' },
};

const TYPE_LABELS = {
  car_petrol_small: 'Car — small, petrol',
  car_petrol_medium: 'Car — medium, petrol',
  car_petrol_large: 'Car — large, petrol',
  car_diesel_medium: 'Car — medium, diesel',
  car_hybrid: 'Car — hybrid',
  car_electric: 'Car — electric',
  motorbike: 'Motorbike',
  bus_local: 'Bus — local',
  bus_coach: 'Coach',
  rail_national: 'Train',
  rail_underground: 'Underground / metro',
  tram: 'Tram',
  flight_domestic: 'Flight — domestic',
  flight_short_haul: 'Flight — short-haul',
  flight_long_haul: 'Flight — long-haul',
  ferry: 'Ferry',
  bicycle: 'Bicycle',
  walking: 'Walking',
  e_scooter: 'E-scooter',
  electricity_grid_avg: 'Electricity — grid',
  electricity_renewable_tariff: 'Electricity — renewable tariff',
  natural_gas_kwh: 'Natural gas',
  heating_oil_litre: 'Heating oil (litres)',
  lpg_litre: 'LPG (litres)',
  district_heating_kwh: 'District heating',
  beef: 'Beef',
  lamb: 'Lamb',
  cheese: 'Cheese',
  pork: 'Pork',
  poultry: 'Poultry',
  fish_farmed: 'Fish — farmed',
  fish_wild: 'Fish — wild-caught',
  eggs: 'Eggs',
  rice: 'Rice',
  milk: 'Milk',
  grains_bread: 'Grains / bread',
  legumes_beans: 'Legumes / beans',
  vegetables_root: 'Root vegetables',
  vegetables_other: 'Other vegetables',
  fruit: 'Fruit',
  nuts: 'Nuts',
  tofu_soy: 'Tofu / soy',
  clothing_item_fastfashion: 'Clothing — fast fashion',
  clothing_item_durable: 'Clothing — durable',
  electronics_small: 'Electronics — small',
  electronics_large: 'Electronics — large',
  furniture_item: 'Furniture item',
  packaging_delivery_parcel: 'Delivery parcel',
  book_paper: 'Book (paper)',
  landfill_general: 'Landfill',
  incineration: 'Incineration',
  recycling_mixed: 'Recycling',
  composting_organic: 'Composting',
};

export default function LogActivityPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [factors, setFactors] = useState(null);
  const [category, setCategory] = useState('transport');
  const [type, setType] = useState('car_petrol_medium');
  const [quantity, setQuantity] = useState('');
  const [occurredOn, setOccurredOn] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.getEmissionFactors().then(setFactors).catch(() => setFactors(null));
  }, []);

  const typeOptions = useMemo(() => {
    if (!factors || !factors[category]) return [];
    return Object.keys(factors[category]);
  }, [factors, category]);

  useEffect(() => {
    if (typeOptions.length > 0 && !typeOptions.includes(type)) {
      setType(typeOptions[0]);
    }
  }, [typeOptions]); // eslint-disable-line react-hooks/exhaustive-deps

  const livePreview = useMemo(() => {
    if (!factors || !factors[category] || factors[category][type] === undefined) return null;
    const q = parseFloat(quantity);
    if (Number.isNaN(q) || q < 0) return null;
    return Math.round(factors[category][type] * q * 1000) / 1000;
  }, [factors, category, type, quantity]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const q = parseFloat(quantity);
    if (Number.isNaN(q) || q < 0) {
      setError('Enter a valid quantity.');
      return;
    }
    setSubmitting(true);
    try {
      await api.logActivity(
        {
          category,
          type,
          quantity: q,
          unit: CATEGORY_META[category].unit,
          occurredOn,
          note: note || undefined,
        },
        token
      );
      setSuccess('Logged. Updating your dashboard…');
      setTimeout(() => navigate('/dashboard'), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 48, paddingBottom: 80, maxWidth: 560 }}>
      <h1 className="headline" style={{ fontSize: 32, marginBottom: 8 }}>
        Log an activity
      </h1>
      <p className="subhead" style={{ marginBottom: 32 }}>
        Pick a category, enter the amount, and Ledger calculates the CO₂e instantly.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.keys(CATEGORY_META).map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="type">Activity</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value)}>
            {typeOptions.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t] || t}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="quantity">
            {CATEGORY_META[category].label} ({CATEGORY_META[category].unit})
          </label>
          <input
            id="quantity"
            type="number"
            min="0"
            step="0.01"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0"
          />
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            value={occurredOn}
            onChange={(e) => setOccurredOn(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="note">Note (optional)</label>
          <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. commute to office" />
        </div>

        {livePreview !== null && (
          <div className="panel" style={{ marginBottom: 20, padding: 16 }}>
            <p className="panel-label" style={{ marginBottom: 4 }}>
              Estimated emissions
            </p>
            <p className="big-readout" style={{ fontSize: 24, margin: 0 }}>
              {livePreview} <span style={{ fontSize: 14, color: 'var(--stone)' }}>kg CO₂e</span>
            </p>
          </div>
        )}

        {error && <p style={{ color: 'var(--ember)', fontSize: 14, marginBottom: 16 }}>{error}</p>}
        {success && <p style={{ color: 'var(--moss)', fontSize: 14, marginBottom: 16 }}>{success}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Logging…' : 'Log activity'}
        </button>
      </form>
    </div>
  );
}
