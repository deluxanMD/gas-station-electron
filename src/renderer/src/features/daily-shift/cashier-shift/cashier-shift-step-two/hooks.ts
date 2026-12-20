import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useCashierShiftStore } from '@/features/daily-shift/cashier-shift/cashier-shift-store';
import { formatCentsAsAmount, parseAmountToCents } from '@/lib/money';
import { EMPTY_FUEL, FUEL_GRADES } from './constants';
import { fuelSchema } from './schema';
import type {
  FuelValues,
  UseFuelEntryFormOptions,
  UseFuelEntryFormReturn,
} from './types';

export function useFuelEntryForm({
  onNext,
}: UseFuelEntryFormOptions): UseFuelEntryFormReturn {
  const saved = useCashierShiftStore((s) => s.fuel);
  const setFuel = useCashierShiftStore((s) => s.setFuel);

  const defaultValues: FuelValues = saved
    ? {
        grades: saved.grades.map((grade) => ({
          volume: formatCentsAsAmount(grade.volumeCentiLitres),
          total: formatCentsAsAmount(grade.totalCents),
        })),
        totalVolume: formatCentsAsAmount(saved.totalVolumeCentiLitres),
        totalSales: formatCentsAsAmount(saved.totalSalesCents),
      }
    : EMPTY_FUEL;

  const form = useForm<FuelValues>({
    resolver: zodResolver(fuelSchema),
    defaultValues,
  });

  // Saved to the API with the rest of the shift on the last step.
  const handleSubmit = form.handleSubmit((values) => {
    setFuel({
      grades: values.grades.map((grade, index) => ({
        grade: FUEL_GRADES[index],
        volumeCentiLitres: parseAmountToCents(grade.volume),
        totalCents: parseAmountToCents(grade.total),
      })),
      totalVolumeCentiLitres: parseAmountToCents(values.totalVolume),
      totalSalesCents: parseAmountToCents(values.totalSales),
    });
    onNext();
  });

  return { form, handleSubmit };
}
