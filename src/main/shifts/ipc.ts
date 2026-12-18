import { ipcMain } from 'electron';
import { z } from 'zod';
import { IpcChannel } from '../../shared/ipc';
import type { LocalShifts } from './localShifts';

const userIdSchema = z.number().int().positive();

// The shop has up to this many tills and each is worked in 3 slots a day; the API holds the exact limits.
const tillSchema = z.object({
  tillNumber: z.number().int().min(1).max(99),
  slotNumber: z.number().int().min(1).max(3),
});

const ownerSchema = z
  .object({
    userName: z.string().min(1).max(50),
    role: z.string().max(50).nullable(),
  })
  .optional();

const todaySchema = z.object({
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
  role: z.string().max(50).optional(),
});

const clientIdsSchema = z.array(z.string().uuid()).max(100);

const adoptSchema = z.object({
  userId: userIdSchema,
  userName: z.string().min(1).max(50).optional(),
  role: z.string().max(50).nullable().optional(),
  id: z.number().int().positive(),
  clientId: z.string().uuid().nullable(),
  startTime: z.iso.datetime({ offset: true }),
  tillNumber: z.number().int().positive().nullable().optional(),
  slotNumber: z.number().int().positive().nullable().optional(),
  businessDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

const writesSchema = z
  .array(
    z.object({
      entity: z.string().min(1).max(50),
      // Only API paths: a queued write must never be aimed at another host.
      path: z
        .string()
        .regex(/^[a-z0-9-/]+$/i, 'Invalid path')
        .max(200),
      payload: z.record(z.string(), z.json()),
    }),
  )
  .max(50);

const finishSchema = z.object({
  clientId: z.string().uuid(),
  writes: writesSchema,
});

const saveDaySchema = z.object({
  userId: userIdSchema,
  writes: writesSchema,
});

// Every payload is validated here: the renderer is not trusted.
export function registerShiftsIpc(shifts: LocalShifts): void {
  ipcMain.handle(IpcChannel.ShiftsCurrent, (_event, userId: unknown) =>
    shifts.current(userIdSchema.parse(userId)),
  );
  ipcMain.handle(
    IpcChannel.ShiftsStart,
    (_event, userId: unknown, till: unknown, who: unknown) =>
      shifts.start(
        userIdSchema.parse(userId),
        tillSchema.parse(till),
        ownerSchema.parse(who),
      ),
  );
  ipcMain.handle(IpcChannel.ShiftsToday, (_event, query: unknown) =>
    shifts.today(todaySchema.parse(query)),
  );
  ipcMain.handle(IpcChannel.ShiftsConsolidate, (_event, clientIds: unknown) =>
    shifts.consolidate(clientIdsSchema.parse(clientIds)),
  );
  ipcMain.handle(IpcChannel.ShiftsAdopt, (_event, input: unknown) =>
    shifts.adopt(adoptSchema.parse(input)),
  );
  ipcMain.handle(IpcChannel.ShiftsFinish, (_event, input: unknown) =>
    shifts.finish(finishSchema.parse(input)),
  );
  ipcMain.handle(IpcChannel.ShiftsSaveDay, (_event, input: unknown) =>
    shifts.saveDay(saveDaySchema.parse(input)),
  );
}
