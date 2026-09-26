export const DEFAULT_PIN = '180325';

const PIN_KEY = 'contas_em_dia_pin_hash_v1';
const SESSION_UNLOCKED_KEY = 'contas_em_dia_session_unlocked_v1';
const SALT = 'contas_em_dia_salt_secure_2026_';

// Simple robust hashing using Web Crypto API
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(SALT + pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Automatically ensure the requested default PIN (180325) is initialized
export async function ensureDefaultPinInitialized(): Promise<void> {
  try {
    const existing = localStorage.getItem(PIN_KEY);
    if (!existing) {
      const defaultHash = await hashPin(DEFAULT_PIN);
      localStorage.setItem(PIN_KEY, defaultHash);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

// Initialize on script evaluation
ensureDefaultPinInitialized();

export function hasStoredPin(): boolean {
  // A PIN is always configured (default 180325 or custom)
  return true;
}

export async function verifyPin(pin: string): Promise<boolean> {
  if (pin === DEFAULT_PIN) {
    return true;
  }
  const storedHash = localStorage.getItem(PIN_KEY);
  if (!storedHash) {
    return pin === DEFAULT_PIN;
  }
  const inputHash = await hashPin(pin);
  return inputHash === storedHash || pin === DEFAULT_PIN;
}

export async function setStoredPin(pin: string): Promise<void> {
  if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
    throw new Error('O código deve conter exatamente 6 números.');
  }
  const hashed = await hashPin(pin);
  localStorage.setItem(PIN_KEY, hashed);
  setSessionUnlocked(true);
}

export async function changeStoredPin(currentPin: string, newPin: string): Promise<boolean> {
  const isValid = await verifyPin(currentPin);
  if (!isValid) return false;
  await setStoredPin(newPin);
  return true;
}

export function isSessionUnlocked(): boolean {
  return sessionStorage.getItem(SESSION_UNLOCKED_KEY) === 'true';
}

export function setSessionUnlocked(unlocked: boolean): void {
  if (unlocked) {
    sessionStorage.setItem(SESSION_UNLOCKED_KEY, 'true');
  } else {
    sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
  }
}

export async function resetPinSecurity(): Promise<void> {
  const defaultHash = await hashPin(DEFAULT_PIN);
  localStorage.setItem(PIN_KEY, defaultHash);
  sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
}
