import { useState } from 'react';
import { SCRATCH_DENOMINATIONS } from '@/features/daily-shift/manager-shift/manager-shift-step-three/constants';
import { useScratchDenominationsStore } from '@/features/daily-shift/manager-shift/scratch-denominations-store';
import { LAST_BILL_NOTICE } from './constants';
import type { UseScratchBillSettings } from './types';

// Changes apply at once and are kept on this computer.
export function useScratchBillSettings(): UseScratchBillSettings {
  const visible = useScratchDenominationsStore((s) => s.visible);
  const setVisible = useScratchDenominationsStore((s) => s.setVisible);
  const [notice, setNotice] = useState<string | null>(null);

  const toggle = (bill: number): void => {
    if (!visible.includes(bill)) {
      setNotice(null);
      setVisible([...visible, bill]);
      return;
    }
    if (visible.length === 1) {
      setNotice(LAST_BILL_NOTICE);
      return;
    }
    setNotice(null);
    setVisible(visible.filter((v) => v !== bill));
  };

  const showAll = (): void => {
    setNotice(null);
    setVisible([...SCRATCH_DENOMINATIONS]);
  };

  return { bills: SCRATCH_DENOMINATIONS, visible, toggle, showAll, notice };
}
