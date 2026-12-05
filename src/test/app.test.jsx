import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SetupRequiredView } from '../components/common/SetupRequiredView.jsx';

describe('GetIT Admin Initialization & Setup Guard', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('renders SetupRequiredView with database_setup.sql guidance', () => {
    render(<SetupRequiredView />);
    expect(screen.getByText(/GetIT Admin Initialization/i)).toBeInTheDocument();
    expect(screen.getAllByText(/database_setup\.sql/i).length).toBeGreaterThan(0);
  });

  it('treats missing env variables as unconfigured', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    vi.resetModules();
    const { env } = await import('../config/env.js');
    expect(env.isConfigured).toBe(false);
  });

  it('recognizes VITE_SUPABASE_PUBLISHABLE_KEY when provided', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_key');
    vi.resetModules();
    const { env } = await import('../config/env.js');
    expect(env.isConfigured).toBe(true);
    expect(env.supabaseAnonKey).toBe('sb_publishable_test_key');
  });

  it('mounts App without crashing and shows SetupRequiredView when env is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    vi.resetModules();
    const { App } = await import('../app/App.jsx');
    render(<App />);
    expect(screen.getByText(/Database Setup Required/i)).toBeInTheDocument();
  });
});
