import React from 'react';
import { Link } from 'react-router-dom';

const SAMPLE_LINES = [
  { label: 'Transport', value: '18.4', pct: 62 },
  { label: 'Food', value: '8.1', pct: 38 },
  { label: 'Energy', value: '11.6', pct: 45 },
  { label: 'Goods', value: '3.2', pct: 18 },
];

export default function LandingPage() {
  return (
    <div className="container" style={{ paddingTop: 64, paddingBottom: 80 }}>
      <div style={{ maxWidth: 640, marginBottom: 56 }}>
        <p className="panel-label" style={{ marginBottom: 16 }}>
          Personal carbon ledger
        </p>
        <h1 className="headline" style={{ fontSize: 52, marginBottom: 20 }}>
          Know what you spend, before it spends the climate.
        </h1>
        <p className="subhead" style={{ fontSize: 18, marginBottom: 32 }}>
          Ledger turns your daily commute, meals, and purchases into a running tally — like a
          bank statement, but for carbon. No guilt, no jargon. Just the numbers, and what to do
          about them.
        </p>
        <div className="flex gap-md">
          <Link to="/register" className="btn btn-primary">
            Start your ledger
          </Link>
          <Link to="/login" className="btn btn-ghost">
            Sign in
          </Link>
        </div>
      </div>

      <div className="panel" style={{ maxWidth: 640 }}>
        <p className="panel-label">This week, at a glance</p>
        <div className="ledger-strip" style={{ marginTop: 12 }}>
          {SAMPLE_LINES.map((line) => (
            <div className="ledger-line" key={line.label}>
              <span className="dot" />
              <span className="label">{line.label}</span>
              <span className="readout">
                {line.value}
                <span className="unit">kg CO₂e</span>
              </span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${line.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 56, maxWidth: 860 }}>
        <div>
          <p className="panel-label">01 — Log in seconds</p>
          <p className="subhead">
            A drive to work, last night's dinner, a new jacket — log it in two taps. Ledger
            converts it to CO₂e instantly using published emission factors, not vague estimates.
          </p>
        </div>
        <div>
          <p className="panel-label">02 — See what actually moves the needle</p>
          <p className="subhead">
            Recommendations are ranked by estimated annual savings, not generic tips. Swap two car
            trips for transit, and Ledger tells you exactly what that's worth.
          </p>
        </div>
      </div>
    </div>
  );
}
