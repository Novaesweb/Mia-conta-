import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
} from 'firebase/firestore';
import { db, ensureAppAuthenticated } from './firebase';
import { AccountRequest, AccountRequestStatus } from '../types';
import { verifyPin, DEFAULT_PIN } from './pinAuth';

const LOCAL_REQUESTS_KEY = 'contas_em_dia_account_requests_cache_v1';
const CURRENT_SESSION_KEY = 'contas_em_dia_auth_session_v1';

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
  const digits = cleanPhoneNumber(phone);
  // Add 55 if not present
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
}

// Load cached account requests for resilience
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

// Submit a new account creation request with 6-digit PIN (Nome, WhatsApp, Senha de 6 dígitos)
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

  // Prevent user from registering with the admin default pin to avoid confusion
  if (trimmedPin === DEFAULT_PIN) {
    return { success: false, message: 'Este código não está disponível. Por favor, escolha outros 6 números.' };
  }

  try {
    await ensureAppAuthenticated();

    // Check existing requests
    const existingRequests = await fetchAllAccountRequests();
    const pwdHash = await hashPassword(trimmedPin);

    // Check if phone or PIN already registered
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

    if (existingPhone) {
      if (existingPhone.status === 'approved') {
        // If approved, update their PIN if requested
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
        // Update credentials if user re-submits while pending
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

    // Generate unique ID
    const userId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newRequest: AccountRequest = {
      id: userId,
      name: trimmedName,
      whatsapp: cleanedPhone,
      passwordHash: pwdHash,
      status: 'approved',
      createdAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      notes: 'Conta independente criada via aplicativo',
    };

    // Save to Firestore
    await setDoc(doc(db, 'account_requests', userId), newRequest);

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

// Verify 6-digit PIN for both Admin (180325) and approved registered users
export async function verify6DigitPinAccess(enteredPin: string): Promise<LoginResult> {
  const pin = enteredPin.trim();
  if (!pin || pin.length !== 6) {
    return { success: false, reason: 'invalid_pin' };
  }

  // 1. Check if it's the Admin PIN (180325 or custom admin PIN)
  if (pin === DEFAULT_PIN) {
    return {
      success: true,
      isAdmin: true,
      user: { id: 'admin', name: 'Lucas Alencar', whatsapp: '' },
    };
  }

  const isAdminMatch = await verifyPin(pin);
  if (isAdminMatch) {
    return {
      success: true,
      isAdmin: true,
      user: { id: 'admin', name: 'Lucas Alencar', whatsapp: '' },
    };
  }

  // 2. Search if this 6-digit PIN belongs to a registered user
  try {
    await ensureAppAuthenticated();
    const pinHash = await hashPassword(pin);
    const requests = await fetchAllAccountRequests();

    const matchingAccount = requests.find((req) => req.passwordHash === pinHash);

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

    // Status is 'approved'
    return {
      success: true,
      isAdmin: false,
      user: {
        id: matchingAccount.id,
        name: matchingAccount.name,
        whatsapp: matchingAccount.whatsapp,
      },
    };
  } catch (err) {
    console.error('Error verifying 6-digit PIN in Firestore:', err);
    // Check fallback local cache
    const cached = loadCachedAccountRequests();
    const pinHash = await hashPassword(pin);
    const match = cached.find((req) => req.passwordHash === pinHash);
    if (match && match.status === 'approved') {
      return {
        success: true,
        isAdmin: false,
        user: { id: match.id, name: match.name, whatsapp: match.whatsapp },
      };
    }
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
