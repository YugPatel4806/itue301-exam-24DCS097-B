import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Mail,
  LockKeyhole,
  UserRound,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CalendarCheck,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register, role, isAuthenticated, loading } = useAuth();

  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError('');
  };

  if (isAuthenticated) {
    return (
      <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'register' && form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (mode === 'register' && !/^\d{10}$/.test(form.phone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    try {
      if (mode === 'login') {
        const loggedInUser = await login({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        });
        navigate(loggedInUser.role === 'doctor' ? '/doctor' : '/book', {
          replace: true,
        });
      } else {
        const newUser = await register({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          password: form.password,
        });
        setSuccess('Account created successfully.');
        navigate(newUser.role === 'doctor' ? '/doctor' : '/book', {
          replace: true,
        });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setShowPassword(false);
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setForm((prev) => ({ ...prev, email, password }));
    setError('');
    setSuccess('');
  };

  return (
    <div className="auth-page">
      {/* LEFT BRANDING SECTION */}
      <section className="auth-visual">
        <div className="auth-visual-content">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-icon">
              <HeartPulse size={26} />
            </span>
            <span>
              MediSlot
              <small>HEALTHCARE PLATFORM</small>
            </span>
          </Link>

          <div className="auth-message">
            <span className="auth-eyebrow">
              <span className="online-dot" />
              SMARTER HEALTHCARE
            </span>

            <h1>
              Your health deserves
              <span> better care.</span>
            </h1>

            <p>
              Book conflict-free specialist slots, choose in-person or video
              consultations at 20% off, and track your visit in real time.
            </p>

            <div className="auth-benefits">
              <div>
                <CalendarCheck size={19} />
                <span>Real-time slot locking (09:00 – 12:30)</span>
              </div>
              <div>
                <Stethoscope size={19} />
                <span>Multi-speciality doctors &amp; video care</span>
              </div>
              <div>
                <ShieldCheck size={19} />
                <span>Live check-in to consultation tracking</span>
              </div>
            </div>
          </div>

          <div className="auth-visual-footer">
            Designed for modern multi-speciality clinics.
          </div>
        </div>
      </section>

      {/* RIGHT FORM SECTION */}
      <section className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <HeartPulse size={25} />
            <strong>MediSlot</strong>
          </div>

          <div className="auth-heading">
            <span className="section-kicker">
              {mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}
            </span>
            <h2>
              {mode === 'login'
                ? 'Sign in to your account'
                : 'Create your patient account'}
            </h2>
            <p>
              {mode === 'login'
                ? 'Enter your details to access your healthcare dashboard.'
                : 'Join MediSlot and book your first consultation.'}
            </p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'selected' : ''}
              onClick={() => changeMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'selected' : ''}
              onClick={() => changeMode('register')}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="auth-alert error-message" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="auth-alert success-message" role="status">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <div className="auth-input">
                    <UserRound size={18} />
                    <input
                      id="name"
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={form.name}
                      onChange={handleChange}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <div className="auth-input">
                    <Phone size={18} />
                    <input
                      id="phone"
                      type="tel"
                      name="phone"
                      placeholder="10-digit phone number"
                      value={form.phone}
                      onChange={handleChange}
                      autoComplete="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="auth-input">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="auth-input">
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <div
            style={{
              display: 'flex',
              gap: '8px',
              marginTop: '14px',
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('patient@medislot.com', 'Password123')}
            >
              Demo Patient
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('doctor@medislot.com', 'Password123')}
            >
              Demo Doctor
            </button>
          </div>

          <div className="auth-switch">
            {mode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}
            <button
              type="button"
              onClick={() =>
                changeMode(mode === 'login' ? 'register' : 'login')
              }
            >
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>

          <div className="auth-security">
            <ShieldCheck size={17} />
            <span>Your account information is encrypted and protected.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
