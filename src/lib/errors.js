export function isDatabaseSetupMissingError(error) {
  if (!error) return false;
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export function getReadableErrorMessage(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback;
  const code = error.code || '';
  const msg = error.message || '';

  if (isDatabaseSetupMissingError(error)) {
    return 'Database schema is not installed yet. Run database_setup.sql in Supabase SQL Editor first.';
  }
  if (code === '23505') {
    return 'A record with this unique identifier (slug, code, SKU, or email) already exists.';
  }
  if (code === '23503') {
    return 'This record is referenced by other records and cannot be deleted. Archive or deactivate it instead.';
  }
  if (code === '42501' || msg.toLowerCase().includes('row-level security')) {
    return 'Permission denied by database security policy (RLS).';
  }
  return msg || fallback;
}
