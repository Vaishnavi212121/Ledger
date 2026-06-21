import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const CATEGORY_ORDER = ['transport', 'energy', 'food', 'goods', 'waste'];

function StatusBanner({ children, tone = 'moss' }) {
  return (
    <div
      className="panel"
      style={{
        borderLeft: `3px solid var(--${tone})`,
        marginBottom: 24,
      }}
    >
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const { token, user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [summaryRes, trendRes, goalsRes] = await Promise.all([
          api.getSummary(token, 30),
          api.getTrend(token, 8),
          api.listGoals(token),
        ]);
        if (cancelled) return;
        setSummary(summaryRes);
        setTrend(
          trendRes.trend.map((t) => ({
            week: new Date(t.week_start).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            }),
            total: Math.round(t.total * 10) / 10,
          }))
        );
        setGoals(goalsRes.goals);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 64 }}>
        <p className="subhead">Loading your ledger…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ paddingTop: 64 }}>
        <StatusBanner tone="ember">
          <p style={{ margin: 0 }}>Couldn&rsquo;t load your dashboard: {error}</p>
        </StatusBanner>
      </div>
    );
  }

  const maxCategoryValue = Math.max(...Object.values(summary.byCategory || {}), 1);
  const globalBenchmark = summary.benchmarks.find((b) => b.benchmark === 'global_average_annual_kg');

  return (
    <div className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <p className="panel-label">{user?.displayName}&rsquo;s ledger — last 30 days</p>
          <h1 className="headline" style={{ fontSize: 40 }}>
            <span className="big-readout">{summary.total.toFixed(1)}</span>{' '}
            <span style={{ fontSize: 20, color: 'var(--stone)' }}>kg CO₂e</span>
          </h1>
        </div>
        <div className="flex gap-md">
          <Link to="/log" className="btn btn-primary">
            + Log activity
          </Link>
        </div>
      </div>

      {summary.streak > 0 && (
        <StatusBanner tone="moss">
          <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 14 }}>
            🔥 {summary.streak}-day logging streak. Consistency makes your trend line trustworthy.
          </p>
        </StatusBanner>
      )}

      <div className="grid-2" style={{ marginBottom: 32 }}>
        <div className="panel">
          <p className="panel-label">By category</p>
          <div className="ledger-strip" style={{ marginTop: 12 }}>
            {CATEGORY_ORDER.filter((c) => summary.byCategory[c] !== undefined).map((cat) => {
              const value = summary.byCategory[cat] || 0;
              const pct = Math.round((value / maxCategoryValue) * 100);
              return (
                <div className="ledger-line" key={cat}>
                  <span className="dot" />
                  <span className="label">{cat}</span>
                  <span className="readout">
                    {value.toFixed(1)}
                    <span className="unit">kg</span>
                  </span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {Object.keys(summary.byCategory).length === 0 && (
              <div style={{ padding: 24 }}>
                <p className="subhead" style={{ margin: 0 }}>
                  No activity logged yet. <Link to="/log" style={{ color: 'var(--moss)' }}>Log your first one</Link>.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <p className="panel-label">8-week trend</p>
          <div style={{ height: 220, marginTop: 12 }}>
            {trend.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid stroke="rgba(201,191,174,0.12)" vertical={false} />
                  <XAxis
                    dataKey="week"
                    stroke="var(--stone)"
                    fontSize={11}
                    fontFamily="var(--font-mono)"
                    tickLine={false}
                  />
                  <YAxis stroke="var(--stone)" fontSize={11} fontFamily="var(--font-mono)" tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--forest-black)',
                      border: '1px solid rgba(201,191,174,0.25)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="total" stroke="var(--moss)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="subhead">Log activity across a couple of weeks to see your trend.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <p className="panel-label">Annualized projection vs. benchmarks</p>
          <p style={{ marginTop: 8 }}>
            <span className="big-readout" style={{ fontSize: 28 }}>
              {Math.round(summary.annualProjection).toLocaleString()}
            </span>{' '}
            <span style={{ color: 'var(--stone)', fontSize: 14 }}>kg CO₂e / year (projected)</span>
          </p>
          {globalBenchmark && (
            <p className="subhead" style={{ marginTop: 8, fontSize: 14 }}>
              That&rsquo;s{' '}
              <strong style={{ color: globalBenchmark.percentDifference > 0 ? 'var(--ember)' : 'var(--moss)' }}>
                {globalBenchmark.percentDifference > 0 ? '+' : ''}
                {globalBenchmark.percentDifference}%
              </strong>{' '}
              versus the global average of {globalBenchmark.value.toLocaleString()} kg/year.
            </p>
          )}
          {goals.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <p className="panel-label">Goal progress</p>
              {goals.map((g) => (
                <div key={g.id} style={{ marginBottom: 12 }}>
                  <div className="flex" style={{ justifyContent: 'space-between', fontSize: 13, fontFamily: 'var(--font-mono)', marginBottom: 4 }}>
                    <span style={{ textTransform: 'capitalize' }}>{g.category}</span>
                    <span>{g.usedKg.toFixed(1)} / {Number(g.target_kg).toFixed(0)} kg</span>
                  </div>
                  <div className="bar-track" style={{ position: 'relative', height: 4 }}>
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.min(g.percentUsed, 100)}%`,
                        background: g.percentUsed > 100 ? 'var(--ember)' : 'var(--moss)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <p className="panel-label">Recommended next steps</p>
          <div style={{ marginTop: 12 }}>
            {summary.recommendations.map((rec) => (
              <div className="rec-card" key={rec.id}>
                <p className="rec-title">{rec.title}</p>
                <p className="rec-detail">{rec.detail}</p>
                {rec.estimatedAnnualSavingKg > 0 && (
                  <p className="rec-saving">~{rec.estimatedAnnualSavingKg} kg CO₂e saved / year</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
