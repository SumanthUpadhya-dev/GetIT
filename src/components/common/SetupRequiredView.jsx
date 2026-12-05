import { Database, RefreshCw, ShieldAlert } from 'lucide-react';
import { env } from '../../config/env.js';

export function SetupRequiredView({ onRetry }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-6">
      <div className="w-full max-w-2xl rounded-3xl border border-sand-200 bg-sand-100/70 p-8 shadow-sm">
        <div className="mb-5 flex items-center gap-4">
          <img
            src="/assets/brand/getit-logo-original.png"
            alt="GetIT"
            className="h-12 w-auto object-contain"
          />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-warning">
              <Database className="h-3.5 w-3.5" />
              Database Setup Required
            </span>
            <h1 className="mt-1 text-2xl font-extrabold uppercase tracking-tight text-ink">
              GetIT Admin Initialization
            </h1>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-ink-soft">
          {!env.isConfigured
            ? 'Supabase environment variables are missing or still set to placeholders.'
            : 'Supabase is reachable, but the Phase 1 database schema (database_setup.sql) has not been executed yet.'}
        </p>

        <ol className="mt-5 list-decimal space-y-2.5 rounded-2xl border border-line bg-white p-5 pl-9 text-sm text-ink-soft">
          <li>
            Set <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code>{' '}
            in your local <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">.env</code> (from{' '}
            <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">.env.example</code>) or in{' '}
            <strong>Vercel → Project Settings → Environment Variables</strong> (and trigger a fresh deploy).
          </li>
          <li>
            Open your Supabase project&apos;s <strong>SQL Editor</strong> and execute{' '}
            <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">database_setup.sql</code>{' '}
            from the project root.
          </li>
          <li>
            Create your first admin account in <strong>Authentication → Users</strong> and run the
            guarded bootstrap block in Section 26 of{' '}
            <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">database_setup.sql</code>{' '}
            (see <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">docs/DATABASE_SETUP.md</code>).
          </li>
        </ol>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-stone-700">
            <ShieldAlert className="h-4 w-4 text-warning" />
            <span>Never expose Supabase service_role keys in frontend files.</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
            >
              <RefreshCw className="h-4 w-4" />
              Re-check Connection
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AccessDeniedView({ email, onSignOut }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper p-6">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">
          Admin Access Denied
        </h1>
        <p className="mt-2 text-sm text-stone-700">
          The signed-in account ({email || 'current user'}) does not have an active admin or staff
          role assigned in <code className="rounded bg-sand-100 px-1.5 py-0.5 text-xs">user_roles</code>.
        </p>
        <p className="mt-2 text-xs text-stone-500">
          For security, there is no self-promotion or public admin sign-up. Contact a Super Admin or
          follow Section 26 of <code className="rounded bg-sand-100 px-1 py-0.5">database_setup.sql</code>.
        </p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
