import { ipcMain } from 'electron';
import { z } from 'zod';
import { IpcChannel } from '../../shared/ipc';
import type { DeviceSettings } from './deviceSettings';

const tillSchema = z.number().int().min(1).max(99);
const siteSchema = z.number().int().positive();

export function registerDeviceIpc(settings: DeviceSettings): void {
  ipcMain.handle(IpcChannel.DeviceGetId, () => settings.deviceId());
  ipcMain.handle(IpcChannel.DeviceGetKind, () => settings.kind());
  ipcMain.handle(IpcChannel.DeviceMarkNotATill, () => settings.markNotATill());
  ipcMain.handle(IpcChannel.DeviceGetTill, () => settings.tillNumber());
  ipcMain.handle(IpcChannel.DeviceSetTill, (_event, tillNumber: unknown) =>
    settings.setTillNumber(tillSchema.parse(tillNumber)),
  );
  ipcMain.handle(IpcChannel.DeviceGetSite, () => settings.siteId());
  ipcMain.handle(IpcChannel.DeviceSetSite, (_event, siteId: unknown) =>
    settings.setSiteId(siteSchema.parse(siteId)),
  );
}
