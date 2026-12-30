import { AppState } from '../types';
import { buildInitialState } from './seed';

export const STORAGE_KEY = 'pharmapro_congo_state_v3';
const ADMIN_PASS_KEY = 'pharmapro_congo_admin_pass_v1';
export const DEFAULT_ADMIN_PASSWORD = 'PharmaPro@2026';

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^242/, '');
}

export function formatHourMinuteFR(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}h${m}`;
}

export function loadAppState(): AppState {
  try {
    window.localStorage.removeItem('pharmapro_congo_state_v1');
    window.localStorage.removeItem('pharmapro_congo_state_v2');

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
      return buildInitialState();
    }
    const fallback = buildInitialState();
    return {
      accounts: parsed.accounts,
      members: Array.isArray(parsed.members) ? parsed.members : fallback.members,
      activityLogs: Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs
        : fallback.activityLogs,
      medicines: Array.isArray(parsed.medicines) ? parsed.medicines : fallback.medicines,
      sales: Array.isArray(parsed.sales) ? parsed.sales : fallback.sales,
      payments: Array.isArray(parsed.payments) ? parsed.payments : fallback.payments,
      requests: Array.isArray(parsed.requests) ? parsed.requests : fallback.requests,
      clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
      chronicSubscriptions: Array.isArray(parsed.chronicSubscriptions)
        ? parsed.chronicSubscriptions
        : fallback.chronicSubscriptions,
      supplierOrders: Array.isArray(parsed.supplierOrders)
        ? parsed.supplierOrders
        : fallback.supplierOrders,
      deliveryOrders: Array.isArray(parsed.deliveryOrders)
        ? parsed.deliveryOrders
        : fallback.deliveryOrders,
      whatsappReminders: Array.isArray(parsed.whatsappReminders)
        ? parsed.whatsappReminders
        : fallback.whatsappReminders,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : fallback.appointments,
      babyProfiles: Array.isArray(parsed.babyProfiles)
        ? parsed.babyProfiles
        : fallback.babyProfiles,
      tontines: Array.isArray(parsed.tontines)
        ? parsed.tontines
        : fallback.tontines,
      activePharmaAccountId:
        parsed.activePharmaAccountId &&
        parsed.accounts.some((a) => a.id === parsed.activePharmaAccountId)
          ? parsed.activePharmaAccountId
          : parsed.accounts[0].id,
      currentUserId:
        parsed.currentUserId &&
        Array.isArray(parsed.members) &&
        parsed.members.some((m) => m.id === parsed.currentUserId && m.active)
          ? parsed.currentUserId
          : null,
    };
  } catch {
    return buildInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage plein ou désactivé
  }
}

export function getSuperAdminPassword(): string {
  try {
    const saved = window.localStorage.getItem(ADMIN_PASS_KEY);
    if (!saved || !saved.trim()) return DEFAULT_ADMIN_PASSWORD;
    return saved.trim();
  } catch {
    return DEFAULT_ADMIN_PASSWORD;
  }
}

export function setSuperAdminPassword(newPassword: string): void {
  try {
    const cleaned = newPassword.trim();
    if (!cleaned) return;
    window.localStorage.setItem(ADMIN_PASS_KEY, cleaned);
  } catch {
    // Ignorer si indisponible
  }
}

export function resetSuperAdminPassword(): void {
  try {
    window.localStorage.removeItem(ADMIN_PASS_KEY);
  } catch {
    // Ignorer si indisponible
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
