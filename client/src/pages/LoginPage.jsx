import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 64, maxWidth: 420 }}>
      <h1 className="headline" style={{ fontSize: 32, marginBottom: 8 }}>
        Sign in
      </h1>
      <p className="subhead" style={{ marginBottom: 32 }}>
        Demo account: <span style={{ fontFamily: 'var(--font-mono)' }}>demo@ledger.app</span> /{' '}
        <span style={{ fontFamily: 'var(--font-mono)' }}>DemoPass123!</span>
      </p>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p style={{ color: 'var(--ember)', fontSize: 14, marginBottom: 16 }}>{error}</p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="subhead" style={{ marginTop: 24, fontSize: 14 }}>
        No account? <Link to="/register" style={{ color: 'var(--moss)' }}>Get started</Link>
      </p>
    </div>
  );
}
