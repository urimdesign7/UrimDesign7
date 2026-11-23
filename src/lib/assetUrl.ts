export function resolveAssetUrl(path: string): string {
  if (!path || !path.startsWith('/') || path.startsWith('//')) {
    return path;
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/$/, '')}${path}`;
}
