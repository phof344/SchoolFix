/**
 * Turns a Supabase public object URL into the storage object path, e.g.
 * https://<ref>.supabase.co/storage/v1/object/public/ticket-photos/uid/1.jpg
 * becomes "uid/1.jpg". Returns null for anything that is not a public object in
 * the expected bucket.
 */
export function storagePathFromPublicUrl(
  url: string | null | undefined,
  bucket = "ticket-photos"
): string | null {
  if (!url) return null;
  try {
    const { pathname } = new URL(url);
    const marker = `/object/public/${bucket}/`;
    const index = pathname.indexOf(marker);
    if (index === -1) return null;
    const path = pathname.slice(index + marker.length);
    return path ? decodeURIComponent(path) : null;
  } catch {
    return null;
  }
}
