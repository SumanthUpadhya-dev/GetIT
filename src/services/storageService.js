import { supabase } from '../lib/supabaseClient.js';
import { validateImageFile } from '../lib/formatters.js';

export function getPublicStorageUrl(bucket, path) {
  if (!supabase || !bucket || !path) return null;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl || null;
}

export async function uploadImageAsset({ bucket, folder = 'uploads', file }) {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const ext = file.name.split('.').pop()?.toLowerCase() || 'webp';
  const safeBase = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${folder}/${unique}-${safeBase || 'asset'}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type
  });

  if (error) throw error;

  return {
    bucket,
    path,
    publicUrl: getPublicStorageUrl(bucket, path),
    size: file.size,
    mimeType: file.type
  };
}

export async function removeStorageAsset(bucket, path) {
  if (!supabase || !bucket || !path) return;
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
}
