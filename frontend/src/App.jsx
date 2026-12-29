import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import LandingPage from './landing/LandingPage';
import LoginPage from './auth/LoginPage';
import CourseDashboard from './dashboard/CourseDashboard';

const API_BASE = 'http://localhost:5000';
const TOKEN_KEY = 'cp_auth_token';

function getPath() {
  return window.location.pathname || '/';
}

export default function App() {
  const [path, setPath] = useState(getPath);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [student, setStudent] = useState(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const navigate = (to) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPath(to);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const onPopState = () => setPath(getPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!token) {
      setCheckingSession(false);
      return;
    }

    let cancelled = false;
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (!cancelled && data?.success) {
          setStudent(data.student);
        } else if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleStartLearning = () => {
    if (token && student) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const handleLoginSuccess = (newToken, loggedInStudent) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setStudent(loggedInStudent);
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setStudent(null);
    navigate('/');
  };

  if (checkingSession) {
    return null;
  }

  let view;
  if (path.startsWith('/dashboard')) {
    view =
      token && student ? (
        <CourseDashboard student={student} onLogout={handleLogout} />
      ) : (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onBackToLanding={() => navigate('/')}
        />
      );
  } else if (path === '/login') {
    view =
      token && student ? (
        <CourseDashboard student={student} onLogout={handleLogout} />
      ) : (
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onBackToLanding={() => navigate('/')}
        />
      );
  } else {
    view = <LandingPage onStartLearning={handleStartLearning} />;
  }

  return (
    <>
      <Toaster position="top-right" />
      {view}
    </>
  );
}
