import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, Lock, Mail, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function CustomerLoginPage() {
  const { session, profile, signIn, authError } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (session && profile) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[24px] border border-sand-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
          Customer Sign In
        </h1>
        <p className="mt-1 text-sm text-stone-700">
          Access your saved cart, wishlist, addresses, and orders.
        </p>

        {(error || authError) && (
          <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs font-medium text-danger">
            {error || authError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField id="cust-email" label="Email" required>
            <input
              id="cust-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <FormField id="cust-pass" label="Password" required>
            <input
              id="cust-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <div className="text-right">
            <Link to="/forgot-password" className="text-xs font-bold text-ink underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-5 text-center text-xs text-stone-700">
          New to GetIT?{' '}
          <Link to="/register" className="font-bold text-ink underline">
            Create an account
          </Link>
          <p className="mt-2 text-[11px] text-stone-500">
            Store administrator?{' '}
            <Link to="/admin/login" className="font-semibold underline">
              Admin Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { session, profile, signUpCustomer } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  if (session && profile) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError('Enter your name, valid email, and a password of at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await signUpCustomer({ email, password, fullName });
      if (!data.session) {
        setSuccessMsg(
          'Account created! Check your inbox for a confirmation link before signing in.'
        );
      }
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to register account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[24px] border border-sand-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
          Create Account
        </h1>
        <p className="mt-1 text-sm text-stone-700">
          Save delivery addresses, track orders, and manage your wishlist.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs font-medium text-danger">
            {error}
          </div>
        )}
        {successMsg && (
          <div role="status" className="mt-4 rounded-xl border border-success/30 bg-success-soft p-3 text-xs font-medium text-success">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField id="reg-name" label="Full Name" required>
            <input
              id="reg-name"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <FormField id="reg-email" label="Email" required>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <FormField id="reg-pass" label="Password (min 8 characters)" required>
            <input
              id="reg-pass"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            <span>{submitting ? 'Creating Account...' : 'Register'}</span>
          </button>
        </form>

        <p className="mt-6 border-t border-line pt-5 text-center text-xs text-stone-700">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-ink underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[24px] border border-sand-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
          Reset Password
        </h1>
        <p className="mt-1 text-sm text-stone-700">
          Enter your email to receive password recovery instructions.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-danger">
            {error}
          </div>
        )}
        {sent ? (
          <div role="status" className="mt-5 rounded-xl border border-success/30 bg-success-soft p-4 text-xs text-success">
            If an account exists for that email address, recovery instructions have been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormField id="fp-email" label="Email" required>
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
              />
            </FormField>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-bold text-white"
            >
              <Mail className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : 'Send Recovery Link'}</span>
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs">
          <Link to="/login" className="font-bold text-ink underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
