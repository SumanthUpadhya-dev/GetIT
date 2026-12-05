import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function StaffLoginPage() {
  const { session, isAdminOrStaff, signIn, authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (session && isAdminOrStaff) {
    return <Navigate to="/staff" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both staff email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Invalid credentials or unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || authError;

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-sand-200 bg-white shadow-sm md:grid-cols-2">
        <div className="flex flex-col justify-between bg-sand-100 p-8 sm:p-10">
          <div>
            <img
              src="/assets/brand/getit-logo-original.png"
              alt="GetIT"
              className="h-14 w-auto object-contain"
            />
            <span className="mt-6 inline-block rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-ink">
              Phase 3 Staff Operations
            </span>
            <h1 className="mt-4 text-3xl font-extrabold uppercase leading-[0.98] tracking-tight text-ink sm:text-4xl">
              GetIT Staff Portal
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Role-scoped operational workspace for tasks, orders, inventory requests, support
              cases, and shipment handoffs.
            </p>
          </div>
          <div className="mt-8 rounded-2xl border border-sand-200 bg-white/90 p-4 text-xs text-stone-700">
            <div className="flex items-center gap-2 font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-gold" />
              <span>Least-Privilege Access</span>
            </div>
            <p className="mt-1">
              Staff accounts are provisioned by administrators. Public staff registration is disabled.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-10">
          <h2 className="text-xl font-extrabold uppercase tracking-tight text-ink">Staff Sign In</h2>
          <p className="mt-1 text-sm text-stone-500">Use your administrator-assigned credentials.</p>

          {displayError && (
            <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs font-medium text-danger">
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormField id="stf-login-email" label="Work Email" required>
              <input
                id="stf-login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
              />
            </FormField>
            <FormField id="stf-login-pass" label="Password" required>
              <input
                id="stf-login-pass"
                type="password"
                required
                autoComplete="current-password"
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
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              <span>{submitting ? 'Signing in...' : 'Sign In to Staff Workspace'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
