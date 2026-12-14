import { Capacitor } from '@capacitor/core';
import { APP_VERSION, APP_VERSION_CODE, GITHUB_REPO } from './appVersion';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: string;
  releaseTitle: string;
  releaseNotes: string;
  downloadUrl: string | null;
  releasePageUrl: string;
  publishedAt: string | null;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  noReleasesYet?: boolean;
}

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

export function normalizeVersion(version: string): string {
  return version.trim().replace(/^v/i, '');
}

export function compareVersions(remote: string, current: string): number {
  const rParts = normalizeVersion(remote)
    .split('.')
    .map((p) => parseInt(p.replace(/[^\d]/g, ''), 10) || 0);
  const cParts = normalizeVersion(current)
    .split('.')
    .map((p) => parseInt(p.replace(/[^\d]/g, ''), 10) || 0);

  const maxLen = Math.max(rParts.length, cParts.length, 3);
  for (let i = 0; i < maxLen; i++) {
    const r = rParts[i] ?? 0;
    const c = cParts[i] ?? 0;
    if (r > c) return 1;
    if (r < c) return -1;
  }
  return 0;
}

export function isAndroidNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo> {
  const releasesPageUrl = `https://github.com/${GITHUB_REPO}/releases`;
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.status === 404) {
      return {
        hasUpdate: false,
        currentVersion: APP_VERSION,
        currentVersionCode: APP_VERSION_CODE,
        latestVersion: APP_VERSION,
        releaseTitle: `Versão ${APP_VERSION}`,
        releaseNotes: '',
        downloadUrl: null,
        releasePageUrl: releasesPageUrl,
        publishedAt: null,
        apkFileName: null,
        apkSizeBytes: null,
        noReleasesYet: true,
      };
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: GitHubReleaseResponse = await response.json();
    const latestVersion = normalizeVersion(data.tag_name || data.name || APP_VERSION);
    const apkAsset = (data.assets || []).find((a) => a.name.toLowerCase().endsWith('.apk')) || null;
    const hasUpdate = compareVersions(latestVersion, APP_VERSION) > 0;

    return {
      hasUpdate,
      currentVersion: APP_VERSION,
      currentVersionCode: APP_VERSION_CODE,
      latestVersion,
      releaseTitle: data.name || `Versão v${latestVersion}`,
      releaseNotes: (data.body || '').trim(),
      downloadUrl: apkAsset?.browser_download_url || data.html_url || releasesPageUrl,
      releasePageUrl: data.html_url || releasesPageUrl,
      publishedAt: data.published_at || null,
      apkFileName: apkAsset?.name || null,
      apkSizeBytes: apkAsset?.size || null,
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export function triggerAppUpdateDownload(url: string): void {
  if (!url) return;
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    window.location.href = url;
  }
}
