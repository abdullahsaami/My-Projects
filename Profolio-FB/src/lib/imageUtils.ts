/**
 * Utility functions for Google Drive, Dropbox, PostIMG, and raw document/image URL formatting.
 */

export function extractGoogleDriveFileId(url: string): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  // Pattern 1: drive.google.com/file/d/FILE_ID/view...
  const driveFileRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match1 = trimmed.match(driveFileRegex);
  if (match1 && match1[1]) return match1[1];

  // Pattern 2: drive.google.com/(open|uc)?id=FILE_ID
  const driveIdRegex = /drive\.google\.com\/(?:open|uc)\?.*id=([a-zA-Z0-9_-]+)/;
  const match2 = trimmed.match(driveIdRegex);
  if (match2 && match2[1]) return match2[1];

  return null;
}

/**
 * Converts Google Drive share links into raw direct CDN image URLs for desktop and mobile.
 * Uses lh3.googleusercontent.com for high performance & mobile webview compatibility.
 */
export function formatImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://lh3.googleusercontent.com/d/${driveId}=w1000`;
  }

  if (trimmed.includes("dropbox.com") && trimmed.includes("dl=0")) {
    return trimmed.replace("dl=0", "raw=1");
  }

  return trimmed;
}

/**
 * Converts URLs (especially Google Drive links) into safe <iframe> preview embed URLs.
 * Example: https://drive.google.com/file/d/XYZ/view -> https://drive.google.com/file/d/XYZ/preview
 */
export function formatEmbedUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/preview`;
  }

  if (trimmed.includes("dropbox.com") && trimmed.includes("dl=0")) {
    return trimmed.replace("dl=0", "raw=1");
  }

  return trimmed;
}

export const formatCertificateEmbedUrl = formatEmbedUrl;

/**
 * Checks if a URL is a PDF or Google Drive document.
 */
export function isPdfUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim().toLowerCase();

  if (trimmed.includes(".pdf") || extractGoogleDriveFileId(url) !== null) {
    return true;
  }
  return false;
}
