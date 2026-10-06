import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
} from 'firebase/firestore';
import { db, ensureAppAuthenticated, authenticateFirebaseUser, auth } from './firebase';
import { AccountRequest, AccountRequestStatus } from '../types';
import { verifyPin, DEFAULT_PIN } from './pinAuth';

const LOCAL_REQUESTS_KEY = 'contas_em_dia_account_requests_cache_v1';
const CURRENT_SESSION_KEY = 'contas_em_dia_auth_session_v1';

// Official TI and Admin WhatsApp Contact
export const ADMIN_TI_WHATSAPP = '51981964238';

// Hash password/pin with secure salt
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode('contas_em_dia_pwd_salt_2026_' + password.trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Clean phone digits (Brazilian WhatsApp standard: 10 or 11 digits)
export function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

// Format phone for Brazilian display: (11) 98765-4321 or (11) 8765-4321
export function formatPhoneDisplay(phone: string): string {
  const digits = cleanPhoneNumber(phone);
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

// Generate direct WhatsApp link
export function getWhatsAppDirectLink(phone: string, text: string): string {
  const digits = cleanPhoneNumber(phone) || ADMIN_TI_WHATSAPP;
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
}

// Load cached account requests
export function loadCachedAccountRequests(): AccountRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_REQUESTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Save cached account requests
export function saveCachedAccountRequests(requests: AccountRequest[]): void {
  try {
    localStorage.setItem(LOCAL_REQUESTS_KEY, JSON.stringify(requests));
  } catch {
    // Ignore storage quota
  }
}

// Realtime subscription for admin approval panel
export function subscribeToAccountRequests(
  callback: (requests: AccountRequest[]) => void
): () => void {
  try {
    const q = collection(db, 'account_requests');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: AccountRequest[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as AccountRequest;
          list.push({
            id: docSnap.id,
            name: data.name || '',
            whatsapp: data.whatsapp || '',
            passwordHash: data.passwordHash || '',
            status: data.status || 'pending',
            createdAt: data.createdAt || new Date().toISOString(),
            approvedAt: data.approvedAt,
            notes: data.notes,
          });
        });

        // Sort: pending first, then newest first
        list.sort((a, b) => {
          if (a.status === 'pending' && b.status !== 'pending') return -1;
          if (a.status !== 'pending' && b.status === 'pending') return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        saveCachedAccountRequests(list);
        callback(list);
      },
      (error) => {
        console.warn('Snapshot listener for account requests fallback:', error);
        callback(loadCachedAccountRequests());
      }
    );
    return unsubscribe;
  } catch (err) {
    console.error('Failed to subscribe to account requests:', err);
    callback(loadCachedAccountRequests());
    return () => {};
  }
}

// Fetch all account requests (one-time)
export async function fetchAllAccountRequests(): Promise<AccountRequest[]> {
  try {
    await ensureAppAuthenticated();
    const snap = await getDocs(collection(db, 'account_requests'));
    const list: AccountRequest[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as AccountRequest;
      list.push({
        id: docSnap.id,
        name: data.name || '',
        whatsapp: data.whatsapp || '',
        passwordHash: data.passwordHash || '',
        status: data.status || 'pending',
        createdAt: data.createdAt || new Date().toISOString(),
        approvedAt: data.approvedAt,
        notes: data.notes,
      });
    });

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    saveCachedAccountRequests(list);
    return list;
  } catch (err) {
    console.error('Failed to fetch account requests:', err);
    return loadCachedAccountRequests();
  }
}

// Submit a new account creation request with 6-digit PIN
export async function submitAccountRequest(
  name: string,
  whatsapp: string,
  sixDigitPin: string
): Promise<{ success: boolean; message: string; request?: AccountRequest }> {
  const trimmedName = name.trim();
  const cleanedPhone = cleanPhoneNumber(whatsapp);
  const trimmedPin = sixDigitPin.trim();

  if (!trimmedName || trimmedName.length < 2) {
    return { success: false, message: 'Por favor, digite seu nome completo.' };
  }
  if (!cleanedPhone || cleanedPhone.length < 10 || cleanedPhone.length > 13) {
    return { success: false, message: 'Digite um WhatsApp válido com DDD (ex: 11987654321).' };
  }
  if (!trimmedPin || trimmedPin.length !== 6 || !/^\d{6}$/.test(trimmedPin)) {
    return { success: false, message: 'O código de acesso deve ter exatamente 6 números.' };
  }

  if (trimmedPin === DEFAULT_PIN) {
    return { success: false, message: 'Este código não está disponível. Por favor, escolha outros 6 números.' };
  }

  try {
    await ensureAppAuthenticated();

    const existingRequests = await fetchAllAccountRequests();
    const pwdHash = await hashPassword(trimmedPin);

    const existingPhone = existingRequests.find(
      (r) => cleanPhoneNumber(r.whatsapp) === cleanedPhone
    );

    const existingPin = existingRequests.find(
      (r) => r.passwordHash === pwdHash && r.id !== existingPhone?.id
    );

    if (existingPin && existingPin.status === 'approved') {
      return {
        success: false,
        message: 'Este código de 6 dígitos já está em uso por outro usuário. Por favor, escolha outro.',
      };
    }

    // Fixed, permanent, deterministic user ID based on phone (e.g. user_11987654321)
    const fixedUserId = `user_${cleanedPhone}`;

    // Authenticate / provision dedicated Firebase Auth account for this phone
    const userEmail = `user_${cleanedPhone}@contas.local`;
    const userSecret = `UserSecret_${pwdHash.slice(0, 16)}!`;
    await authenticateFirebaseUser(userEmail, userSecret);

    if (existingPhone) {
      if (existingPhone.status === 'approved') {
        await updateDoc(doc(db, 'account_requests', existingPhone.id), {
          name: trimmedName,
          passwordHash: pwdHash,
          updatedAt: new Date().toISOString(),
        });
        return {
          success: true,
          message: 'Seu código de 6 dígitos foi atualizado! Você já pode acessar o aplicativo.',
          request: { ...existingPhone, name: trimmedName, passwordHash: pwdHash },
        };
      }
      if (existingPhone.status === 'pending') {
        await updateDoc(doc(db, 'account_requests', existingPhone.id), {
          name: trimmedName,
          passwordHash: pwdHash,
          updatedAt: new Date().toISOString(),
        });
        return {
          success: true,
          message: 'Sua solicitação anterior foi atualizada e está aguardando aprovação do administrador!',
          request: { ...existingPhone, name: trimmedName, passwordHash: pwdHash },
        };
      }
    }

    const newRequest: AccountRequest = {
      id: fixedUserId,
      name: trimmedName,
      whatsapp: cleanedPhone,
      passwordHash: pwdHash,
      status: 'approved',
      createdAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      notes: 'Conta independente criada via aplicativo',
    };

    // Save to Firestore with permanent fixed ID
    await setDoc(doc(db, 'account_requests', fixedUserId), newRequest);

    // Update local cache
    const cached = loadCachedAccountRequests();
    saveCachedAccountRequests([newRequest, ...cached]);

    return {
      success: true,
      message: 'Conta criada com sucesso! Você já pode acessar seu painel financeiro.',
      request: newRequest,
    };
  } catch (err: unknown) {
    console.error('Error submitting account request:', err);
    return {
      success: false,
      message: 'Erro ao enviar cadastro para o servidor. Verifique sua conexão.',
    };
  }
}

// Approve account request
export async function approveAccountRequest(
  requestId: string,
  notes?: string
): Promise<boolean> {
  try {
    await ensureAppAuthenticated();
    await updateDoc(doc(db, 'account_requests', requestId), {
      status: 'approved',
      approvedAt: new Date().toISOString(),
      ...(notes ? { notes } : {}),
    });

    const cached = loadCachedAccountRequests();
    const updated = cached.map((r) =>
      r.id === requestId
        ? { ...r, status: 'approved' as AccountRequestStatus, approvedAt: new Date().toISOString() }
        : r
    );
    saveCachedAccountRequests(updated);
    return true;
  } catch (err) {
    console.error('Error approving account:', err);
    return false;
  }
}

// Reject account request
export async function rejectAccountRequest(
  requestId: string,
  notes?: string
): Promise<boolean> {
  try {
    await ensureAppAuthenticated();
    await updateDoc(doc(db, 'account_requests', requestId), {
      status: 'rejected',
      ...(notes ? { notes } : {}),
    });

    const cached = loadCachedAccountRequests();
    const updated = cached.map((r) =>
      r.id === requestId ? { ...r, status: 'rejected' as AccountRequestStatus } : r
    );
    saveCachedAccountRequests(updated);
    return true;
  } catch (err) {
    console.error('Error rejecting account:', err);
    return false;
  }
}

// Delete account request
export async function deleteAccountRequestFromFirestore(requestId: string): Promise<boolean> {
  try {
    await ensureAppAuthenticated();
    await deleteDoc(doc(db, 'account_requests', requestId));

    const cached = loadCachedAccountRequests();
    saveCachedAccountRequests(cached.filter((r) => r.id !== requestId));
    return true;
  } catch (err) {
    console.error('Error deleting account request:', err);
    return false;
  }
}

export interface LoginSuccess {
  success: true;
  isAdmin: boolean;
  user?: { id: string; name: string; whatsapp: string };
  reason?: undefined;
}

export interface LoginFailure {
  success: false;
  isAdmin?: false;
  reason: 'pending' | 'rejected' | 'invalid_pin' | 'invalid_password' | 'not_found' | 'empty_fields';
  user?: { name: string; whatsapp: string };
}

export type LoginResult = LoginSuccess | LoginFailure;

// Verify 6-digit PIN and authenticate with real Firebase Auth UID
export async function verify6DigitPinAccess(enteredPin: string): Promise<LoginResult> {
  const pin = enteredPin.trim();
  if (!pin || pin.length !== 6) {
    return { success: false, reason: 'invalid_pin' };
  }

  // 1. Check if it's the Admin PIN (180325 or custom admin PIN)
  const isMasterAdmin = pin === DEFAULT_PIN || (await verifyPin(pin));
  if (isMasterAdmin) {
    // Authenticate Firebase Auth as Master Admin (non-blocking for offline resilience)
    try {
      await authenticateFirebaseUser('admin_master@contas.local', 'MasterAdmin180325!');
    } catch {
      // Allow offline admin access
    }
    return {
      success: true,
      isAdmin: true,
      user: { id: 'admin', name: 'Lucas Alencar', whatsapp: ADMIN_TI_WHATSAPP },
    };
  }

  // 2. Search if this 6-digit PIN belongs to a registered user
  try {
    const pinHash = await hashPassword(pin);

    // Check local cache first for instant response
    const cached = loadCachedAccountRequests();
    let matchingAccount = cached.find((req) => req.passwordHash === pinHash);

    // If not found in cache or to confirm latest status, query Firestore
    try {
      await ensureAppAuthenticated();
      const remoteRequests = await fetchAllAccountRequests();
      const remoteMatch = remoteRequests.find((req) => req.passwordHash === pinHash);
      if (remoteMatch) {
        matchingAccount = remoteMatch;
      }
    } catch {
      // Continue with cached match if offline
    }

    if (!matchingAccount) {
      return { success: false, reason: 'invalid_pin' };
    }

    if (matchingAccount.status === 'pending') {
      return {
        success: false,
        reason: 'pending',
        user: { name: matchingAccount.name, whatsapp: matchingAccount.whatsapp },
      };
    }

    if (matchingAccount.status === 'rejected') {
      return {
        success: false,
        reason: 'rejected',
        user: { name: matchingAccount.name, whatsapp: matchingAccount.whatsapp },
      };
    }

    // Authenticate with user's dedicated Firebase Auth account
    const cleaned = cleanPhoneNumber(matchingAccount.whatsapp);
    const userEmail = `user_${cleaned}@contas.local`;
    const userSecret = `UserSecret_${pinHash.slice(0, 16)}!`;
    try {
      await authenticateFirebaseUser(userEmail, userSecret);
    } catch {
      // Offline fallback
    }
    const fixedUserId = matchingAccount.id || `user_${cleaned}`;

    return {
      success: true,
      isAdmin: false,
      user: {
        id: fixedUserId,
        name: matchingAccount.name,
        whatsapp: matchingAccount.whatsapp,
      },
    };
  } catch (err) {
    console.warn('Notice verifying 6-digit PIN:', err);
    return { success: false, reason: 'invalid_pin' };
  }
}

// Session state persistence for logged in user
export interface SavedSession {
  isUnlocked: boolean;
  isAdmin: boolean;
  user?: {
    id: string;
    name: string;
    whatsapp: string;
  };
}

export function getSavedSession(): SavedSession {
  try {
    const raw = sessionStorage.getItem(CURRENT_SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { isUnlocked: false, isAdmin: false };
}

export function saveSession(session: SavedSession): void {
  try {
    if (session.isUnlocked) {
      sessionStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(CURRENT_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

// Admin resets any user's 6-digit PIN directly from the admin panel
export async function adminResetUserPin(
  userId: string,
  newPin: string
): Promise<{ success: boolean; message: string }> {
  try {
    const trimmedPin = newPin.trim();
    if (trimmedPin.length !== 6 || !/^\d{6}$/.test(trimmedPin)) {
      return { success: false, message: 'O código deve ter exatamente 6 números.' };
    }
    await ensureAppAuthenticated();
    const newHash = await hashPassword(trimmedPin);

    await updateDoc(doc(db, 'account_requests', userId), {
      passwordHash: newHash,
      updatedAt: new Date().toISOString(),
    });

    const cached = loadCachedAccountRequests();
    const updated = cached.map((r) =>
      r.id === userId ? { ...r, passwordHash: newHash } : r
    );
    saveCachedAccountRequests(updated);

    return {
      success: true,
      message: 'Código de 6 dígitos redefinido com sucesso pelo Administrador!',
    };
  } catch (err) {
    console.error('Error resetting user pin by admin:', err);
    return {
      success: false,
      message: 'Erro ao atualizar código de acesso no servidor.',
    };
  }
}
