import type { JSX } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PRODUCT_OPTIONS } from '@/features/site-onboarding/site-form/constants';
import { LITRE_COLUMNS } from './constants';
import type { TankTableProps } from './types';

export function TankTable({ tanks }: TankTableProps): JSX.Element {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tank</TableHead>
          <TableHead>Fuel</TableHead>
          {LITRE_COLUMNS.map((column) => (
            <TableHead key={column.id} className="text-right">
              {column.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {tanks.map((tank) => (
          <TableRow key={tank.tankNumber}>
            <TableHead scope="row">{tank.tankNumber}</TableHead>
            <TableCell>
              {PRODUCT_OPTIONS.find((o) => o.value === tank.product)?.label}
            </TableCell>
            {LITRE_COLUMNS.map((column) => (
              <TableCell key={column.id} className="text-right tabular-nums">
                {tank[column.id].toLocaleString()}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
