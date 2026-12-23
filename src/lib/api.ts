/**
 * Karevo API client.
 *
 * Calls go to a relative `/api/v1` by default, which the Vite dev server
 * (vite.config.ts) and the production host (vercel.json) proxy to the API.
 * Keeping the API same-origin matters: the refresh cookie is
 * `SameSite=Strict`, so a cross-site API would log users out on every reload.
 *
 * The access token lives in memory only. On a 401 the client refreshes once
 * through the httpOnly cookie and retries the request.
 */

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api/v1";

/** Opened as an installed app: sign-ins then read "Karevo app on Android" instead of "Chrome on Android". */
const INSTALLED_APP =
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionLost: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** Called when a refresh fails, so the app can drop to the login page. */
export function setSessionLostHandler(handler: (() => void) | null) {
  onSessionLost = handler;
}

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    const e = body?.error;
    if (e?.message) return new ApiError(res.status, e.code ?? "ERROR", e.message, e.fields);
  } catch {
    /* non-JSON body */
  }
  return new ApiError(res.status, "ERROR", "Something went wrong. Please try again.");
}

/** Exchange the refresh cookie for a new access token. Single-flight. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        accessToken = null;
        return false;
      }
      const body = (await res.json()) as { accessToken: string };
      accessToken = body.accessToken;
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** Skip the refresh-and-retry on 401 (auth endpoints). */
  noRetry?: boolean;
};

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const qs = opts.query
    ? "?" +
      Object.entries(opts.query)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join("&")
    : "";

  const send = () =>
    fetch(`${BASE}${path}${qs}`, {
      method: opts.method ?? "GET",
      credentials: "include",
      headers: {
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(INSTALLED_APP ? { "X-Karevo-App": "installed" } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });

  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError(0, "NETWORK", "Can't reach Karevo right now. Check your connection.");
  }

  if (res.status === 401 && !opts.noRetry) {
    if (await refreshSession()) {
      res = await send();
    } else {
      onSessionLost?.();
    }
  }

  if (!res.ok) throw await toApiError(res);
  // 204s, and 202s such as "we've sent the email", have no body.
  const body = await res.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

/** A file's bytes for the in-app viewer. Records are view only: nothing is saved to the device. */
export async function fetchFile(path: string): Promise<ArrayBuffer> {
  const send = () =>
    fetch(`${BASE}${path}`, { credentials: "include", cache: "no-store", headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} });
  let res: Response;
  try {
    res = await send();
    if (res.status === 401 && (await refreshSession())) res = await send();
  } catch {
    throw new ApiError(0, "NETWORK", "Can't reach Karevo right now. Check your connection.");
  }
  if (!res.ok) throw await toApiError(res);
  return res.arrayBuffer();
}

/* ------------------------------------------------------------------ */
/* Types (mirror karevo-be DTOs)                                       */
/* ------------------------------------------------------------------ */

export type Page<T> = { data: T[]; nextCursor: string | null };

export type ShareCategory = "id" | "blood" | "allergies" | "vaccines" | "scripts" | "certificates" | "clinical" | "full";
export type OrgKind = "hospital" | "insurer" | "pharmacy" | "lab" | "clinic" | "school" | "employer" | "other";

export interface UserView {
  id: string;
  karevoId: string;
  name: string;
  email: string;
  nin: string | null; // masked; null when signed up without a NIN
  ninStatus: "pending" | "verified" | "failed" | "not_provided";
  /** Preset avatar id ("av-01" … "av-24"), or null to show initials. Missing on older API builds. */
  avatar?: string | null;
  twoFactorEnabled: boolean;
  /**
   * False for an account made with Google that hasn't set a password: it confirms
   * sensitive changes with Google instead. Missing on older API builds.
   */
  hasPassword?: boolean;
  /** How an account with no password signs in, and so confirms sensitive changes. Missing on older API builds. */
  provider?: "google" | "apple" | null;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: UserView;
}

export interface TwoFactorChallenge {
  twoFactorRequired: true;
  challengeToken: string;
}

/** Sign-in of an account that never confirmed its email: a code was emailed (POST /auth/email/verify). */
export interface EmailChallenge {
  emailVerificationRequired: true;
  challengeToken: string;
}

export interface RecordView {
  id: string;
  type: string;
  category: ShareCategory;
  issuedBy: { id: string; name: string };
  issuedDate: string;
  summary: string;
  details?: string;
  receivedAt: string;
}

/** One filled field of a template record, with its label. */
export interface RecordFieldValue {
  key: string;
  label: string;
  section: string;
  value: string;
}

/** GET /records/:id: the record with its template fields and attached file. */
export interface RecordDetailView extends RecordView {
  issuedBy: { id: string; name: string; kind?: OrgKind };
  details: string;
  title: string | null;
  /** The staff member who wrote it; null when their account was removed. */
  recordedBy?: string | null;
  template: { key: string; name: string } | null;
  fields: RecordFieldValue[] | null;
  attachment: { name: string; mimeType: string; size: number } | null;
}

export interface ConsentView {
  id: string;
  org: { id: string; name: string; kind: OrgKind; verified: boolean };
  scope: ShareCategory[];
  purpose: string;
  status: "pending" | "active" | "declined" | "revoked" | "expired";
  requestedDays: number;
  requestedAt: string;
  grantedDays: number | null;
  grantedAt: string | null;
  expiresAt: string | null;
  resolvedAt: string | null;
  note: string | null;
}

export interface SummaryResponse {
  totalRecords: number;
  pendingRequests: number;
  activeConsents: number;
  declined: number;
}

export interface IdCardResponse {
  karevoId: string;
  name: string;
  nin: string | null;
  ninStatus: string;
}

export interface ActivityView {
  id: string;
  kind: string;
  event: string;
  device: string | null;
  location: string | null;
  occurredAt: string;
}

export interface VisitQrView {
  code: string;
  expiresAt: string;
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

export const CATEGORY_LABEL: Record<ShareCategory, string> = {
  id: "Identity",
  blood: "Lab results",
  allergies: "Allergies",
  vaccines: "Immunization records",
  scripts: "Prescriptions",
  certificates: "Certificates",
  clinical: "Clinical notes & forms",
  full: "Full medical history",
};

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  const m = Math.round(d / 30);
  return `${m} month${m === 1 ? "" : "s"} ago`;
}

export interface SessionView {
  id: string;
  deviceName: string;
  /** "Browser · OS" */
  detail: string;
  location: string | null;
  lastActiveAt: string;
  current: boolean;
}

export interface PreferencesView {
  notifyEmail: boolean;
  notifySms: boolean;
  notifyPush: boolean;
  /** 0 means auto sign-out is off */
  autoSignOutMinutes: number;
  offlineEnabled: boolean;
  offlineCardOnly: boolean;
}

export interface LinkedIdView {
  id: string;
  type: "nin" | "passport" | "drivers_licence" | "voters_card" | string;
  numberMasked: string;
  status: "pending" | "verified" | "failed" | string;
}

export interface IntegrityView {
  score: number;
  factors: { key: string; label: string; ok: boolean }[];
}

/** First field error if there is one, else the message. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Please try again."): string {
  if (e instanceof ApiError) return Object.values(e.fields ?? {})[0] ?? e.message;
  return fallback;
}

// ---------- Help & support, announcements and terms ----------

export type TicketStatus = "open" | "waiting" | "resolved" | "closed";

export interface TicketSummary {
  id: string;
  /** Shown as "#1042" */
  ref: number;
  subject: string;
  status: TicketStatus;
  lastMessageAt: string;
  createdAt: string;
}

export interface Ticket extends TicketSummary {
  messages: { id: string; from: "you" | "karevo"; body: string; createdAt: string }[];
}

export interface ActiveBroadcast {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

/** A published Terms of Service or Privacy Policy, and when this account accepted it. */
export interface LegalVersion {
  id: string;
  document: "terms" | "privacy";
  version: string;
  summary: string;
  body: string;
  publishedAt: string;
  acceptedAt: string | null;
}
