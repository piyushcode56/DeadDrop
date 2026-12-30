// Checks the expiry and download limit of a share link. Empty means "no limit".
import { HttpError } from './middleware.js';

export function linkOptions(body) {
  let expiresAt = null;
  if (body.expiresAt) {
    expiresAt = new Date(body.expiresAt);
    if (!(expiresAt > new Date()) || expiresAt.getFullYear() > 9999) throw new HttpError(400, 'Expiry must be in the future');
  }

  let max = null;
  if (body.maxDownloads) {
    max = Number(body.maxDownloads);
    if (!Number.isInteger(max) || max < 1 || max > 1000000) throw new HttpError(400, 'Download limit must be a whole number from 1');
  }
  return { expiresAt, max };
}
