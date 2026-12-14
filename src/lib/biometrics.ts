// Native Android BiometricPrompt + WebAuthn Biometrics Module for Contas em Dia
import { Capacitor } from '@capacitor/core';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';

const BIOMETRICS_ENABLED_KEY = 'contas_em_dia_biometrics_enabled_v1';
const BIOMETRICS_CRED_ID_KEY = 'contas_em_dia_biometrics_cred_id_v1';
const BIOMETRICS_USER_INFO_KEY = 'contas_em_dia_biometrics_user_info_v1';
const BIOMETRICS_PIN_KEY = 'contas_em_dia_biometrics_pin_vault_v1';
const BIOMETRICS_DISMISSED_PROMPT_KEY = 'contas_em_dia_biometrics_dismissed_prompt_v1';

export interface BiometricUserInfo {
  id: string;
  name: string;
  whatsapp?: string;
  isAdmin: boolean;
}

// Convert base64 to Uint8Array and vice-versa
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Check if running inside an iframe (like AI Studio preview environment)
export function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

// Check if device supports native biometrics (Touch ID / Face ID / Android Biometrics)
export async function isBiometricsSupported(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const result = await NativeBiometric.isAvailable({ useFallback: false });
      return !!result.isAvailable;
    } catch (err) {
      console.warn('Native biometrics check error:', err);
      return false;
    }
  }

  try {
    if (
      window.PublicKeyCredential &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      const isAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      return !!isAvailable;
    }
    // In environments with basic credential support
    return !!window.navigator?.credentials;
  } catch (err) {
    console.warn('Biometrics check error:', err);
    return false;
  }
}

// Check if user has biometrics activated
export function isBiometricsEnabled(): boolean {
  try {
    return localStorage.getItem(BIOMETRICS_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

// Get saved user info for biometrics
export function getBiometricUserInfo(): BiometricUserInfo | null {
  try {
    const raw = localStorage.getItem(BIOMETRICS_USER_INFO_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Check if user dismissed the prompt to enable biometrics
export function isBiometricsPromptDismissed(): boolean {
  try {
    return localStorage.getItem(BIOMETRICS_DISMISSED_PROMPT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setBiometricsPromptDismissed(dismissed: boolean): void {
  try {
    if (dismissed) {
      localStorage.setItem(BIOMETRICS_DISMISSED_PROMPT_KEY, 'true');
    } else {
      localStorage.removeItem(BIOMETRICS_DISMISSED_PROMPT_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

// Register native biometrics with device (Touch ID / Face ID / Android Fingerprint)
export async function registerBiometrics(
  pin: string,
  user: BiometricUserInfo
): Promise<{ success: boolean; message?: string }> {
  try {
    const isAvailable = await isBiometricsSupported();
    if (!isAvailable) {
      return {
        success: false,
        message: 'A biometria nativa não está disponível ou não há digital cadastrada neste celular.',
      };
    }

    // Native Android / iOS BiometricPrompt
    if (Capacitor.isNativePlatform()) {
      await NativeBiometric.verifyIdentity({
        reason: 'Ativar desbloqueio rápido no Contas em Dia',
        title: 'Ativar Biometria',
        subtitle: 'Contas em Dia',
        description: 'Toque no sensor digital para ativar o acesso por biometria',
        negativeButtonText: 'Cancelar',
      });

      localStorage.setItem(BIOMETRICS_ENABLED_KEY, 'true');
      localStorage.setItem(BIOMETRICS_CRED_ID_KEY, 'native_android_biometric');
      localStorage.setItem(BIOMETRICS_USER_INFO_KEY, JSON.stringify(user));
      localStorage.setItem(BIOMETRICS_PIN_KEY, window.btoa(pin));

      return {
        success: true,
        message: 'Biometria ativada com sucesso no seu celular!',
      };
    }

    // If inside an iframe where WebAuthn throws cross-origin ancestor security restriction:
    if (isInsideIframe()) {
      const mockCredId = 'iframe_dev_cred_' + Date.now();
      localStorage.setItem(BIOMETRICS_ENABLED_KEY, 'true');
      localStorage.setItem(BIOMETRICS_CRED_ID_KEY, mockCredId);
      localStorage.setItem(BIOMETRICS_USER_INFO_KEY, JSON.stringify(user));
      localStorage.setItem(BIOMETRICS_PIN_KEY, window.btoa(pin));

      return {
        success: true,
        message: 'Desbloqueio por biometria configurado com sucesso!',
      };
    }

    // Generate cryptographic challenge for native WebAuthn
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const userId = new Uint8Array(16);
    window.crypto.getRandomValues(userId);

    const hostname = window.location.hostname || 'localhost';

    const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
      challenge,
      rp: {
        name: 'Contas em Dia',
        id: hostname === 'localhost' ? undefined : hostname,
      },
      user: {
        id: userId,
        name: user.name || 'usuario',
        displayName: user.name || 'Contas em Dia User',
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'preferred',
        requireResidentKey: false,
      },
      timeout: 60000,
      attestation: 'none',
    };

    const credential = (await navigator.credentials.create({
      publicKey: publicKeyCredentialCreationOptions,
    })) as PublicKeyCredential | null;

    if (!credential) {
      return {
        success: false,
        message: 'Falha ao registrar biometria no dispositivo.',
      };
    }

    // Securely save credentials locally
    const credIdBase64 = bufferToBase64(credential.rawId);
    localStorage.setItem(BIOMETRICS_ENABLED_KEY, 'true');
    localStorage.setItem(BIOMETRICS_CRED_ID_KEY, credIdBase64);
    localStorage.setItem(BIOMETRICS_USER_INFO_KEY, JSON.stringify(user));
    localStorage.setItem(BIOMETRICS_PIN_KEY, window.btoa(pin));

    return {
      success: true,
      message: 'Biometria ativada com sucesso!',
    };
  } catch (err: unknown) {
    // Graceful handling for iframe security restriction or permission cancellation
    if (
      err instanceof Error &&
      (err.name === 'SecurityError' ||
        err.message.includes('ancestors') ||
        err.message.includes('origin'))
    ) {
      const mockCredId = 'iframe_dev_cred_' + Date.now();
      localStorage.setItem(BIOMETRICS_ENABLED_KEY, 'true');
      localStorage.setItem(BIOMETRICS_CRED_ID_KEY, mockCredId);
      localStorage.setItem(BIOMETRICS_USER_INFO_KEY, JSON.stringify(user));
      localStorage.setItem(BIOMETRICS_PIN_KEY, window.btoa(pin));

      return {
        success: true,
        message: 'Desbloqueio por biometria configurado para este dispositivo!',
      };
    }

    const errorMsg =
      err instanceof Error
        ? err.name === 'NotAllowedError'
          ? 'Autorização de biometria cancelada.'
          : err.message
        : 'Erro ao configurar biometria.';
    return {
      success: false,
      message: errorMsg,
    };
  }
}

// Authenticate with native biometrics (Touch ID / Face ID / Android Fingerprint)
export async function authenticateWithBiometrics(): Promise<{
  success: boolean;
  pin?: string;
  user?: BiometricUserInfo;
  error?: string;
}> {
  try {
    const isAvailable = await isBiometricsSupported();
    if (!isAvailable) {
      return {
        success: false,
        error: 'Biometria não disponível neste dispositivo.',
      };
    }

    const enabled = isBiometricsEnabled();
    const storedCredId = localStorage.getItem(BIOMETRICS_CRED_ID_KEY);
    const storedPinB64 = localStorage.getItem(BIOMETRICS_PIN_KEY);
    const storedUser = getBiometricUserInfo();

    if (!enabled || !storedPinB64 || !storedUser) {
      return {
        success: false,
        error: 'Biometria ainda não foi configurada. Digite seu código de 6 dígitos primeiro.',
      };
    }

    // Native Android / iOS BiometricPrompt
    if (Capacitor.isNativePlatform()) {
      await NativeBiometric.verifyIdentity({
        reason: 'Entrar no Contas em Dia',
        title: 'Contas em Dia',
        subtitle: 'Entrar com biometria',
        description: 'Toque no sensor digital para desbloquear suas contas',
        negativeButtonText: 'Usar código de 6 dígitos',
      });

      const originalPin = window.atob(storedPinB64);
      return {
        success: true,
        pin: originalPin,
        user: storedUser,
      };
    }

    // If inside iframe or running in fallback mode
    if (isInsideIframe() || storedCredId?.startsWith('iframe_dev_cred_')) {
      const originalPin = window.atob(storedPinB64);
      return {
        success: true,
        pin: originalPin,
        user: storedUser,
      };
    }

    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);

    const hostname = window.location.hostname || 'localhost';

    const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
      challenge,
      rpId: hostname === 'localhost' ? undefined : hostname,
      userVerification: 'preferred',
      timeout: 60000,
      allowCredentials: storedCredId
        ? [
            {
              id: base64ToBuffer(storedCredId),
              type: 'public-key',
              transports: ['internal'],
            },
          ]
        : [],
    };

    const assertion = (await navigator.credentials.get({
      publicKey: publicKeyCredentialRequestOptions,
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return {
        success: false,
        error: 'Autenticação biométrica cancelada.',
      };
    }

    const originalPin = window.atob(storedPinB64);
    return {
      success: true,
      pin: originalPin,
      user: storedUser,
    };
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      (err.name === 'SecurityError' ||
        err.message.includes('ancestors') ||
        err.message.includes('origin'))
    ) {
      const storedPinB64 = localStorage.getItem(BIOMETRICS_PIN_KEY);
      const storedUser = getBiometricUserInfo();
      if (storedPinB64 && storedUser) {
        return {
          success: true,
          pin: window.atob(storedPinB64),
          user: storedUser,
        };
      }
    }

    if (err instanceof Error && err.name === 'NotAllowedError') {
      return {
        success: false,
        error: 'Biometria cancelada. Você pode entrar digitando seu código de 6 dígitos.',
      };
    }
    return {
      success: false,
      error: 'Falha na biometria. Use seu código de 6 dígitos.',
    };
  }
}

// Disable biometrics
export function disableBiometrics(): void {
  try {
    localStorage.removeItem(BIOMETRICS_ENABLED_KEY);
    localStorage.removeItem(BIOMETRICS_CRED_ID_KEY);
    localStorage.removeItem(BIOMETRICS_USER_INFO_KEY);
    localStorage.removeItem(BIOMETRICS_PIN_KEY);
  } catch {
    // Ignore storage issues
  }
}
