import type { ReactNode } from 'react';

export interface RecordField {
  name: string;
  label: string;
  required?: boolean;
  // 'litres' is a list of sizes, shown as chips.
  type?: 'text' | 'email' | 'tel' | 'litres';
  placeholder?: string;
}

export type RecordValues = Record<string, string>;

export interface RecordItem {
  id: number;
  active: boolean;
  // What the list shows.
  title: string;
  // One for each of the list's columns, after the title.
  cells: ReactNode[];
  values: RecordValues;
}

export interface RecordListProps {
  // Singular, for headings and buttons: "driver".
  noun: string;
  fields: RecordField[];
  // Headings after the title's, which is the first field's label.
  columns: string[];
  items: RecordItem[];
  // Turns what was typed into the request, or says what is wrong with it.
  toBody: (values: RecordValues) => object | string;
  save: (id: number | null, body: object) => Promise<unknown>;
  onSaved: () => void;
  // The form and the list as two cards, form first, for the parent's grid to place.
  split?: boolean;
  // Given only where records may be deleted as well as switched off.
  remove?: (id: number) => Promise<unknown>;
}
