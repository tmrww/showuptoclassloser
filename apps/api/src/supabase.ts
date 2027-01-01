import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const BUCKETS = {
  avatars: 'avatars',
  uploads: 'uploads',
} as const;

const projId = process.env.SUPABASE_PROJ_ID;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const supabaseAdmin: SupabaseClient | null =
  projId && secretKey
    ? createClient(`https://${projId}.supabase.co`, secretKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

function requireSupabase(): SupabaseClient {
  if (!supabaseAdmin) {
    throw new Error('Missing SUPABASE_PROJ_ID or SUPABASE_SECRET_KEY');
  }
  return supabaseAdmin;
}

export async function uploadPublicFile(
  bucket: string,
  path: string,
  file: File | Blob | ArrayBuffer,
  contentType = 'image/webp',
): Promise<string> {
  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).upload(path, file, {
    contentType,
    upsert: false,
  });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data } = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteFiles(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).remove(paths);
  if (error) throw new Error(`Storage delete failed: ${error.message}`);
}
