export interface ShiftAssignment {
  // YYYY-MM-DD.
  businessDate: string;
  slotNumber: number;
  tillNumber: number;
  userId: number;
  userName: string;
}

export interface Cashier {
  id: number;
  userName: string;
}

export interface AssignTillSlotInput {
  date: string;
  slotNumber: number;
  tillNumber: number;
  // The cashier who works that till in that slot; null leaves it with nobody.
  userId: number | null;
}
