// Links expire on their own: the status is worked out each time a link is used.
export function linkStatus(link) {
  if (link.revoked_at) return 'revoked';
  if (link.expires_at && link.expires_at <= new Date()) return 'expired';
  if (link.max_downloads && link.download_count >= link.max_downloads) return 'used up';
  return 'active';
}
