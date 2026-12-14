import { Capacitor } from '@capacitor/core';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, ensureAppAuthenticated } from './firebase';
import { APP_VERSION, APP_VERSION_CODE, GITHUB_REPO } from './appVersion';

const FIRESTORE_UPDATE_DOC_ID = 'app_update_config';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: string;
  latestVersionCode?: number;
  releaseTitle: string;
  releaseNotes: string;
  downloadUrl: string | null;
  releasePageUrl: string;
  publishedAt: string | null;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  source?: 'firebase' | 'github' | 'none';
  noReleasesYet?: boolean;
}

interface FirestoreUpdateDoc {
  name?: string;
  latestVersion?: string;
  versionCode?: number;
  downloadUrl?: string;
  releaseNotes?: string;
  apkFileName?: string;
  updatedAt?: string;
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

function buildUpdateFromFirestore(data: FirestoreUpdateDoc): AppUpdateInfo | null {
  if (!data?.latestVersion || !data?.downloadUrl) return null;
  const latestVersion = normalizeVersion(data.latestVersion);
  const remoteCode = typeof data.versionCode === 'number' ? data.versionCode : 0;
  const hasUpdate =
    compareVersions(latestVersion, APP_VERSION) > 0 ||
    (remoteCode > 0 && remoteCode > APP_VERSION_CODE);

  return {
    hasUpdate,
    currentVersion: APP_VERSION,
    currentVersionCode: APP_VERSION_CODE,
    latestVersion,
    latestVersionCode: remoteCode || undefined,
    releaseTitle: `Versão v${latestVersion}`,
    releaseNotes: (data.releaseNotes || '').trim(),
    downloadUrl: data.downloadUrl.trim(),
    releasePageUrl: data.downloadUrl.trim(),
    publishedAt: data.updatedAt || null,
    apkFileName: data.apkFileName || `Contas-em-Dia-v${latestVersion}.apk`,
    apkSizeBytes: null,
    source: 'firebase',
  };
}

function buildUpToDateFallback(): AppUpdateInfo {
  return {
    hasUpdate: false,
    currentVersion: APP_VERSION,
    currentVersionCode: APP_VERSION_CODE,
    latestVersion: APP_VERSION,
    releaseTitle: `Versão v${APP_VERSION}`,
    releaseNotes: '',
    downloadUrl: null,
    releasePageUrl: `https://github.com/${GITHUB_REPO}/releases`,
    publishedAt: null,
    apkFileName: null,
    apkSizeBytes: null,
    source: 'none',
    noReleasesYet: true,
  };
}

async function checkFirestoreUpdate(): Promise<AppUpdateInfo | null> {
  try {
    await ensureAppAuthenticated();
    const ref = doc(db, 'users', FIRESTORE_UPDATE_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return buildUpdateFromFirestore(snap.data() as FirestoreUpdateDoc);
  } catch {
    return null;
  }
}

async function checkGitHubReleaseUpdate(): Promise<AppUpdateInfo | null> {
  const releasesPageUrl = `https://github.com/${GITHUB_REPO}/releases`;
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(apiUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) return null;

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
      source: 'github',
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo> {
  const firebaseInfo = await checkFirestoreUpdate();
  if (firebaseInfo?.hasUpdate) return firebaseInfo;

  const githubInfo = await checkGitHubReleaseUpdate();
  if (githubInfo?.hasUpdate) return githubInfo;

  return firebaseInfo || githubInfo || buildUpToDateFallback();
}

export function subscribeToAppUpdate(
  onUpdate: (info: AppUpdateInfo) => void
): () => void {
  let unsubscribe: (() => void) | null = null;
  let cancelled = false;

  ensureAppAuthenticated()
    .then(() => {
      if (cancelled) return;
      const ref = doc(db, 'users', FIRESTORE_UPDATE_DOC_ID);
      unsubscribe = onSnapshot(
        ref,
        (snap) => {
          if (!snap.exists()) return;
          const info = buildUpdateFromFirestore(snap.data() as FirestoreUpdateDoc);
          if (info) {
            onUpdate(info);
          }
        },
        () => {
          // Silent listener fallback
        }
      );
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

export async function publishAppUpdateConfig(params: {
  latestVersion: string;
  downloadUrl: string;
  releaseNotes?: string;
}): Promise<void> {
  await ensureAppAuthenticated();
  const cleanVersion = normalizeVersion(params.latestVersion);
  const cleanUrl = params.downloadUrl.trim();
  if (!cleanVersion || !cleanUrl) {
    throw new Error('Informe a versão e o link de download do APK.');
  }
  const ref = doc(db, 'users', FIRESTORE_UPDATE_DOC_ID);
  await setDoc(ref, {
    name: 'Contas em Dia Update',
    latestVersion: cleanVersion,
    versionCode: APP_VERSION_CODE + 1,
    downloadUrl: cleanUrl,
    releaseNotes: (params.releaseNotes || '').trim(),
    apkFileName: `Contas-em-Dia-v${cleanVersion}.apk`,
    updatedAt: new Date().toISOString(),
  });
}

export function triggerAppUpdateDownload(url: string): void {
  if (!url) return;
  try {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = url;
    }
  }
}
