import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { DeviceKind } from '../../shared/ipc';

const TILL_KEY = 'till_number';
const DEVICE_ID_KEY = 'device_id';
const OFFICE_KEY = 'not_a_till';
const SITE_KEY = 'site_id';

// What is true of this computer rather than of whoever is signed in on it.
export class DeviceSettings {
  constructor(private readonly db: Database.Database) {}

  private read(key: string): string | null {
    const row = this.db
      .prepare('SELECT value FROM device_setting WHERE key = ?')
      .get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  private write(key: string, value: string): void {
    this.db
      .prepare(
        `INSERT INTO device_setting (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
      )
      .run(key, value);
  }

  siteId(): number | null {
    const value = this.read(SITE_KEY);
    return value === null ? null : Number(value);
  }

  setSiteId(siteId: number): void {
    this.write(SITE_KEY, String(siteId));
  }

  // How the server tells this computer from the others; made once and kept.
  deviceId(): string {
    const known = this.read(DEVICE_ID_KEY);
    if (known) return known;
    const made = randomUUID();
    this.write(DEVICE_ID_KEY, made);
    return made;
  }

  tillNumber(): number | null {
    const value = this.read(TILL_KEY);
    return value === null ? null : Number(value);
  }

  // What this computer is for; null until a manager or supervisor has said. A till is whatever has a number.
  kind(): DeviceKind | null {
    if (this.tillNumber() !== null) return 'till';
    return this.read(OFFICE_KEY) === null ? null : 'office';
  }

  // For a computer that is not used at a till (an office PC). A till cannot become one.
  markNotATill(): void {
    if (this.tillNumber() !== null)
      throw new Error('This computer is already a till.');
    this.write(OFFICE_KEY, '1');
  }

  // The number is given by the server and never changes: setting the same one again is harmless, another is refused.
  setTillNumber(tillNumber: number): void {
    if (this.read(OFFICE_KEY) !== null)
      throw new Error('This computer was set up as not a till.');
    const current = this.tillNumber();
    if (current !== null && current !== tillNumber)
      throw new Error(`This computer is already till ${current}.`);
    this.write(TILL_KEY, String(tillNumber));
  }
}
