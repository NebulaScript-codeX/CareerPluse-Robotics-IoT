import { useState } from 'react';
import toast from 'react-hot-toast';
import careerPluseLogo from '../landing/assets/careerpluse-logo.jpg';

const API_BASE = 'http://localhost:5000';

export default function LoginPage({ onLoginSuccess, onBackToLanding }) {
  const [email, setEmail] = useState('demo@careerpluse.edu');
  const [password, setPassword] = useState('Robotics@2026');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Sign in failed');
        return;
      }
      toast.success(`Welcome back, ${data.student.name}!`);
      onLoginSuccess(data.token, data.student);
    } catch {
      toast.error('Unable to reach authentication server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brandRow}>
          <img src={careerPluseLogo} alt="CareerPluse" style={styles.logo} />
          <span style={styles.wordmark}>
            <span style={{ color: '#252525' }}>Career</span>
            <span style={{ color: '#858585' }}>Pluse</span>
          </span>
        </div>

        <p style={styles.programTag}>ROBOTICS &amp; IoT MASTER ENGINEERING PROGRAM</p>
        <h1 style={styles.title}>Student Sign In</h1>

        <div style={styles.demoBanner}>
          <span style={styles.demoDot} />
          <span>
            <strong>Demo Account</strong> — Pre-filled credentials ready for instant access
          </span>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>
            Email Address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
              placeholder="demo@careerpluse.edu"
            />
          </label>

          <label style={styles.label}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
              placeholder="••••••••"
            />
          </label>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? 'Signing In…' : 'Sign In →'}
          </button>
        </form>

        <button type="button" onClick={onBackToLanding} style={styles.backBtn}>
          ← Back to Landing Page
        </button>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f7f8fa',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    backgroundColor: '#ffffff',
    border: '1px solid #e4e6eb',
    borderRadius: '24px',
    padding: '36px 32px',
    boxShadow: '0 24px 56px rgba(10, 10, 12, 0.08)',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '16px',
  },
  logo: {
    height: '40px',
    width: 'auto',
    objectFit: 'contain',
    mixBlendMode: 'multiply',
  },
  wordmark: {
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    fontSize: '1.25rem',
    fontWeight: 700,
    letterSpacing: '-0.03em',
  },
  programTag: {
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    fontSize: '0.7rem',
    fontWeight: 700,
    letterSpacing: '0.12em',
    color: '#646873',
    margin: '0 0 6px',
  },
  title: {
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    fontSize: '1.65rem',
    fontWeight: 700,
    color: '#0a0a0c',
    margin: '0 0 18px',
  },
  demoBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: 'rgba(229, 198, 90, 0.16)',
    border: '1px solid rgba(229, 198, 90, 0.55)',
    borderRadius: '12px',
    padding: '10px 14px',
    fontSize: '0.82rem',
    color: '#252525',
    marginBottom: '22px',
  },
  demoDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10b981',
    flexShrink: 0,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#252525',
  },
  input: {
    padding: '11px 14px',
    borderRadius: '12px',
    border: '1px solid #d2d5dc',
    fontSize: '0.95rem',
    outline: 'none',
    backgroundColor: '#f7f8fa',
    color: '#0a0a0c',
  },
  submitBtn: {
    marginTop: '6px',
    padding: '13px 20px',
    borderRadius: '9999px',
    border: 'none',
    backgroundColor: '#0a0a0c',
    color: '#ffffff',
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  backBtn: {
    marginTop: '18px',
    width: '100%',
    padding: '10px',
    background: 'transparent',
    border: 'none',
    color: '#52555e',
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
};
