import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const BUCKETS = {
  userAvatars: 'user-avatars',
  groupAvatars: 'group-avatars',
  uploads: 'uploads',
} as const;

export type Bucket = (typeof BUCKETS)[keyof typeof BUCKETS];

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
  bucket: Bucket,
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

export async function deleteFiles(bucket: Bucket, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).remove(paths);
  if (error) throw new Error(`Storage delete failed: ${error.message}`);
}

// turns a public URL from getPublicUrl back into its object path; null if it isn't from this bucket
export function pathFromPublicUrl(bucket: Bucket, url: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

// best effort cleanup: run after the DB change commits, never fails the request
export async function deletePublicUrls(bucket: Bucket, urls: (string | null)[]): Promise<void> {
  const paths = urls
    .map((u) => (u ? pathFromPublicUrl(bucket, u) : null))
    .filter((p): p is string => p !== null);
  await deleteFiles(bucket, paths).catch((err) => console.error(err));
}
