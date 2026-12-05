import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Lock, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function LoginPage() {
  const { session, isAdminOrStaff, signIn, authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  if (session && isAdminOrStaff) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setFormError(getReadableErrorMessage(err, 'Invalid credentials or unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = formError || authError;

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[28px] border border-sand-200 bg-white shadow-sm md:grid-cols-2">
        <div className="flex flex-col justify-between bg-sand-100 p-8 sm:p-10">
          <div>
            <img
              src="/assets/brand/getit-logo-original.png"
              alt="GetIT emblem"
              className="h-16 w-auto object-contain"
            />
            <span className="mt-6 inline-block rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-ink">
              Phase 1 Operations
            </span>
            <h1 className="mt-4 text-3xl font-extrabold uppercase leading-[0.98] tracking-tight text-ink sm:text-4xl">
              GetIT Admin Console
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Centralized catalogue, inventory, business partner, tax configuration, and operational
              management for GetIT India.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-sand-200 bg-white/90 p-4 text-xs text-stone-700">
            <div className="flex items-center gap-2 font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Protected Administrative Access</span>
            </div>
            <p className="mt-1 leading-relaxed">
              Admin and staff access is enforced via Supabase Auth and PostgreSQL Row-Level
              Security. Public sign-up is disabled.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6">
            <h2 className="text-xl font-extrabold uppercase tracking-tight text-ink">Sign In</h2>
            <p className="mt-1 text-sm text-stone-500">
              Use your Supabase-provisioned administrator credentials.
            </p>
          </div>

          {displayError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField id="login-email" label="Work Email" required>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@getit.in"
                className={inputClassName}
              />
            </FormField>

            <FormField id="login-password" label="Password" required>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={inputClassName}
              />
            </FormField>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-white transition-colors hover:bg-ink-soft disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying Access...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to GetIT Admin
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
