// Contas em Dia - Centralized Error & Diagnostic Logger for TI / Support

export interface AppErrorLog {
  id: string;
  code: string;
  title: string;
  details?: string;
  timestamp: string;
  userAgent: string;
  url: string;
}

const ERROR_LOGS_KEY = 'contas_em_dia_error_logs_v1';
const MAX_LOGS = 50;

// Standard Error Codes Directory
export const ERROR_CODES = {
  // Authentication & PIN
  AUTH_INVALID_PIN: 'ERR-AUTH-001',
  AUTH_PENDING_APPROVAL: 'ERR-AUTH-002',
  AUTH_REJECTED: 'ERR-AUTH-003',
  AUTH_VERIFICATION_FAILED: 'ERR-AUTH-004',
  AUTH_REGISTRATION_FAILED: 'ERR-AUTH-005',

  // Biometrics
  BIO_UNSUPPORTED: 'ERR-BIO-001',
  BIO_CANCELLED: 'ERR-BIO-002',
  BIO_FAILED: 'ERR-BIO-003',
  BIO_IFRAME_RESTRICTED: 'ERR-BIO-004',

  // Database & Firebase
  DB_SYNC_FAILED: 'ERR-DB-001',
  DB_PERMISSION_DENIED: 'ERR-DB-002',
  DB_SAVE_BILLS_FAILED: 'ERR-DB-003',
  DB_LOAD_BILLS_FAILED: 'ERR-DB-004',

  // Network & System
  NET_OFFLINE: 'ERR-NET-001',
  SYS_UNEXPECTED: 'ERR-SYS-999',
  PWA_INSTALL_FAILED: 'ERR-PWA-001',
} as const;

// Get stored logs
export function getStoredErrorLogs(): AppErrorLog[] {
  try {
    const raw = localStorage.getItem(ERROR_LOGS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// Save log entry
export function logAppError(
  code: string,
  title: string,
  details?: string | unknown
): AppErrorLog {
  const detailStr =
    typeof details === 'string'
      ? details
      : details instanceof Error
      ? `${details.name}: ${details.message}\n${details.stack || ''}`
      : details
      ? JSON.stringify(details)
      : undefined;

  const logEntry: AppErrorLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    code,
    title,
    details: detailStr,
    timestamp: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
    url: typeof window !== 'undefined' ? window.location.href : '',
  };

  try {
    const logs = getStoredErrorLogs();
    const updated = [logEntry, ...logs].slice(0, MAX_LOGS);
    localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  // Print structured log to console for debugging
  // Authentication validation failures and biometric prompt cancellations are expected user actions,
  // so we log them with console.warn to prevent triggering fatal application error alarms.
  const isAuthOrClientWarning =
    code === ERROR_CODES.AUTH_INVALID_PIN ||
    code === ERROR_CODES.AUTH_PENDING_APPROVAL ||
    code === ERROR_CODES.AUTH_REJECTED ||
    code === ERROR_CODES.BIO_CANCELLED ||
    code === ERROR_CODES.BIO_UNSUPPORTED ||
    code === ERROR_CODES.BIO_IFRAME_RESTRICTED;

  if (isAuthOrClientWarning) {
    // Keep in diagnostic history without alarming the console or automated error monitors
    console.info(`[${code}] ${title}`, details || '');
  } else {
    console.error(`[${code}] ${title}`, details || '');
  }

  return logEntry;
}

// Clear logs
export function clearErrorLogs(): void {
  try {
    localStorage.removeItem(ERROR_LOGS_KEY);
  } catch {
    // Ignore
  }
}

// Format error text for WhatsApp or clipboard
export function formatLogsForSupport(): string {
  const logs = getStoredErrorLogs();
  if (logs.length === 0) {
    return 'Nenhum erro registrado no histórico recente do Contas em Dia.';
  }

  let text = `📋 *RELATÓRIO DE ERROS & DIAGNÓSTICO DE TI*\n`;
  text += `App: Contas em Dia\nData: ${new Date().toLocaleString('pt-BR')}\n`;
  text += `----------------------------------------\n\n`;

  logs.slice(0, 10).forEach((l, i) => {
    text += `[#${i + 1}] *Código: ${l.code}*\n`;
    text += `📌 *Erro:* ${l.title}\n`;
    text += `⏰ *Hora:* ${new Date(l.timestamp).toLocaleTimeString('pt-BR')} (${new Date(
      l.timestamp
    ).toLocaleDateString('pt-BR')})\n`;
    if (l.details) {
      text += `🔍 *Detalhes:* ${l.details.slice(0, 150)}\n`;
    }
    text += `\n`;
  });

  text += `\n👉 *Ação recomendada:* Encaminhado para a equipe de TI / Suporte Técnico para análise.`;
  return text;
}
