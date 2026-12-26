// Channel names and payload types shared by main, preload and renderer, so they cannot drift.
export const IpcChannel = {
  OutboxEnqueue: 'outbox:enqueue',
  OutboxList: 'outbox:list',
  OutboxCounts: 'outbox:counts',
  OutboxRetry: 'outbox:retry',
  OutboxExport: 'outbox:export',
  SessionSet: 'session:set',
  SessionRelease: 'session:release',
  SyncGetState: 'sync:get-state',
  SyncNow: 'sync:now',
  // Sent from main to every window whenever the sync state changes.
  SyncState: 'sync:state',
  ShiftsCurrent: 'shifts:current',
  ShiftsStart: 'shifts:start',
  ShiftsAdopt: 'shifts:adopt',
  ShiftsFinish: 'shifts:finish',
  ShiftsSaveDay: 'shifts:save-day',
  CredentialsRemember: 'credentials:remember',
  CredentialsLoginOffline: 'credentials:login-offline',
  SessionRenew: 'session:renew',
  ShiftsToday: 'shifts:today',
  ShiftsConsolidate: 'shifts:consolidate',
  CacheGet: 'cache:get',
  CachePut: 'cache:put',
  DeviceGetId: 'device:get-id',
  DeviceGetKind: 'device:get-kind',
  DeviceMarkNotATill: 'device:mark-not-a-till',
  DeviceGetTill: 'device:get-till',
  DeviceSetTill: 'device:set-till',
  DeviceGetSite: 'device:get-site',
  DeviceSetSite: 'device:set-site',
} as const;

export type OutboxStatus =
  'pending' | 'sending' | 'synced' | 'failed' | 'needs_attention';

export type OutboxMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface EnqueueOutboxInput {
  // Authoring user (`users.id`); the entry is replayed under this user's session.
  userId: number;
  // Groups the writes of one shift so they sync in order: start, records, close.
  shiftClientId?: string;
  entity: string;
  method: OutboxMethod;
  path: string;
  payload: unknown;
}

export interface OutboxEntry {
  // Doubles as the Idempotency-Key sent to the API.
  id: string;
  userId: number;
  shiftClientId: string | null;
  entity: string;
  method: OutboxMethod;
  path: string;
  payload: unknown;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export type OutboxCounts = Record<OutboxStatus, number>;

export interface OutboxApi {
  enqueue: (input: EnqueueOutboxInput) => Promise<OutboxEntry>;
  // One status, several, or (with none given) every write, oldest first.
  list: (status?: OutboxStatus | OutboxStatus[]) => Promise<OutboxEntry[]>;
  counts: () => Promise<OutboxCounts>;
  // Puts a write the server refused back in the queue to be sent again. False when it is not waiting for attention.
  retry: (id: string) => Promise<boolean>;
  // Lets the person save writes (by default every one that needs attention) to a file they choose.
  exportEntries: (ids?: string[]) => Promise<ExportResult>;
}

export type ExportResult = { saved: true; path: string } | { saved: false };

// What the sync engine needs to act for a user while the renderer may be closed or signed out.
export interface SessionInput {
  // `users.id`, the same id outbox entries are authored under.
  userId: number;
  accessToken: string;
  refreshToken: string;
}

export interface SessionApi {
  set: (input: SessionInput) => Promise<void>;
  // On sign-out: the tokens are dropped unless the user still has writes waiting to sync.
  release: (userId: number) => Promise<void>;
  // A new access token for the user, or null when the server refuses (they must sign in again) or cannot be reached.
  renew: (userId: number) => Promise<string | null>;
}

export type ConnectivityState = 'online' | 'offline';

export interface SyncState {
  connectivity: ConnectivityState;
  syncing: boolean;
  counts: OutboxCounts;
  // Users with waiting writes whose session can no longer be refreshed: they must sign in again.
  signInRequiredUserIds: number[];
  lastSyncedAt: string | null;
}

export interface SyncApi {
  getState: () => Promise<SyncState>;
  syncNow: () => Promise<void>;
  // Returns the function that stops listening.
  onState: (listener: (state: SyncState) => void) => () => void;
}

// A shift as this device knows it: it exists here the moment it is started, with or without the server.
export interface LocalShift {
  // Made on this device; what every write about the shift refers to.
  clientId: string;
  // Known once the server has confirmed the start (or the shift began there).
  id: number | null;
  // `users.id` of the shift's owner.
  userId: number;
  startTime: string;
  endTime: string | null;
  // The till it is entered on, the day's shift it was assigned to and its business date (YYYY-MM-DD). The slot is
  // null until a supervisor or manager assigns it; all are null for a shift started before tills existed.
  tillNumber: number | null;
  slotNumber: number | null;
  businessDate: string | null;
}

// Which till a cashier works.
export interface ShiftTill {
  tillNumber: number;
}

// An open shift the server already has, e.g. one started on another device.
export interface AdoptShiftInput {
  userId: number;
  userName?: string;
  role?: string | null;
  id: number;
  clientId: string | null;
  startTime: string;
  tillNumber?: number | null;
  slotNumber?: number | null;
  businessDate?: string | null;
}

// One record to send when the shift ends, as the API takes it. The shift's client id, the owner and the time the
// shift ended are added by the main process.
export interface ShiftWriteInput {
  entity: string;
  path: string;
  payload: Record<string, unknown>;
}

export interface FinishShiftInput {
  clientId: string;
  writes: ShiftWriteInput[];
}

// Records that belong to a business day rather than a shift (the supervisor's and manager's). Each payload names its
// own user and `businessDate`; only this computer's site is added, to the records that are kept per site.
export interface SaveDayInput {
  userId: number;
  writes: ShiftWriteInput[];
}

export interface ShiftsApi {
  // The user's open shift on this device, or null.
  current: (userId: number) => Promise<LocalShift | null>;
  // Starts a shift now on the given till, or returns the one already open. Works offline. Who it belongs to
  // is kept for the review lists.
  start: (
    userId: number,
    till: ShiftTill,
    who?: ShiftOwner,
  ) => Promise<LocalShift>;
  // The shifts this device holds that started in the given time range, for the review lists.
  today: (query: TodayShiftsQuery) => Promise<LocalShiftWithUser[]>;
  // Sums what the cashiers entered for these shifts, from the records saved on this device.
  consolidate: (clientIds: string[]) => Promise<LocalConsolidation>;
  adopt: (input: AdoptShiftInput) => Promise<LocalShift>;
  // Saves the shift's records and ends it, all together or not at all. Works offline.
  finish: (input: FinishShiftInput) => Promise<LocalShift>;
  // Saves a day's records, all together or not at all, to be sent when the server can be reached. Works offline.
  saveDay: (input: SaveDayInput) => Promise<void>;
}

// Remembered after a successful online sign-in so the same person can sign in again without a server.
export interface RememberCredentialsInput {
  // The login name.
  userId: string;
  dbUserId: number;
  role: string | null;
  password: string;
}

export interface OfflineLoginInput {
  userId: string;
  password: string;
}

export type OfflineLoginResult =
  | {
      status: 'ok';
      dbUserId: number;
      role: string | null;
      // The device's last access token for the user; it may have expired.
      token: string;
    }
  // Wrong password or unknown user (not told apart).
  | { status: 'invalid' }
  // Never signed in on this device, signed in too long ago, or the keychain is unavailable.
  | { status: 'unavailable' }
  | { status: 'locked'; until: string };

export interface CredentialsApi {
  remember: (input: RememberCredentialsInput) => Promise<void>;
  loginOffline: (input: OfflineLoginInput) => Promise<OfflineLoginResult>;
}

export interface CachedValue {
  value: unknown;
  // When the server gave this answer.
  fetchedAt: string;
}

export interface CacheApi {
  get: (key: string) => Promise<CachedValue | null>;
  put: (key: string, value: unknown) => Promise<void>;
}

// What a computer is for: a till has a number; an office computer (say, where a manager signs in) never does.
export type DeviceKind = 'till' | 'office';

export interface DeviceApi {
  // Null until a manager or supervisor has set the computer up.
  getKind: () => Promise<DeviceKind | null>;
  // Records that this computer is not used at a till. Refused for a till.
  markNotATill: () => Promise<void>;
  // Tells this computer from the others when the server gives it a till.
  getId: () => Promise<string>;
  // Which till this computer is; null until it has been set up.
  getTill: () => Promise<number | null>;
  // Keeps the number the server gave. It never changes afterwards; another number is refused.
  setTill: (tillNumber: number) => Promise<void>;
  // Which site (station) this computer is at; null until a manager has said, which the server reads as the first.
  getSite: () => Promise<number | null>;
  // Unlike the till it can be changed, e.g. when a computer is moved.
  setSite: (siteId: number) => Promise<void>;
}

export interface ShiftOwner {
  // The login name.
  userName: string;
  role: string | null;
}

export interface TodayShiftsQuery {
  // ISO instants: the day's start (inclusive) and end (exclusive) in the device's own time.
  from: string;
  to: string;
  role?: string;
}

export interface LocalShiftWithUser extends LocalShift {
  userName: string;
}

// Integer cents, summed over shifts; the same sections the server's consolidation reports.
export interface LocalConsolidation {
  creditTotals: {
    creditTerminalCents: number;
    creditTotalCents: number;
    debitTerminalCents: number;
    fleetCents: number;
    svRedemptionCents: number;
  };
  dailySummary: {
    fuelSalesCents: number;
    itemSalesCents: number;
    gstCents: number;
    hstCents: number;
    pennyRoundingCents: number;
    totalSalesCents: number;
  };
  payoutsAndCash: {
    totalPosCents: number;
    totalPayoutsCents: number;
    lottoWinnerCents: number;
    giftCertificatesCents: number;
    redemptionsCents: number;
    safedropsCents: number;
    cashOnHandCents: number;
  };
  fuel: {
    totalSalesCents: number;
  };
  // Shifts missing at least one of their credit totals, daily summary, payouts or fuel; they count as zero.
  incompleteClientIds: string[];
}
