import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS } from '../db/migrations';
import { DeviceSettings } from './deviceSettings';

function settings(): DeviceSettings {
  const db = new Database(':memory:');
  for (const sql of MIGRATIONS) db.exec(sql);
  return new DeviceSettings(db);
}

describe('DeviceSettings', () => {
  it('keeps the same device id once it is made', () => {
    const device = settings();
    expect(device.deviceId()).toBe(device.deviceId());
  });

  it('has no till until the server has given one', () => {
    expect(settings().tillNumber()).toBeNull();
  });

  it('is not set up until a manager or supervisor says what it is', () => {
    expect(settings().kind()).toBeNull();
  });

  it('is a till once it has a number', () => {
    const device = settings();
    device.setTillNumber(1);
    expect(device.kind()).toBe('till');
  });

  it('can be marked as not a till, and then is never given a till number', () => {
    const device = settings();
    device.markNotATill();

    expect(device.kind()).toBe('office');
    expect(() => device.setTillNumber(1)).toThrow('not a till');
  });

  it('cannot be marked as not a till once it is a till', () => {
    const device = settings();
    device.setTillNumber(1);
    expect(() => device.markNotATill()).toThrow('already a till');
  });

  it('keeps the till it was given and refuses another number', () => {
    const device = settings();
    device.setTillNumber(2);
    device.setTillNumber(2);

    expect(device.tillNumber()).toBe(2);
    expect(() => device.setTillNumber(3)).toThrow('already till 2');
  });
});
