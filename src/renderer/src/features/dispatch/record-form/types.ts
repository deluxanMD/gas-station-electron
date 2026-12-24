export interface RecordField {
  name: string;
  label: string;
  required?: boolean;
  type?: 'text' | 'email' | 'tel';
  placeholder?: string;
}

export type RecordValues = Record<string, string>;

export interface RecordItem {
  id: number;
  active: boolean;
  // What the list shows.
  title: string;
  detail: string;
  values: RecordValues;
}

export interface RecordListProps {
  // Singular, for headings and buttons: "driver".
  noun: string;
  fields: RecordField[];
  items: RecordItem[];
  // Turns what was typed into the request, or says what is wrong with it.
  toBody: (values: RecordValues) => object | string;
  save: (id: number | null, body: object) => Promise<unknown>;
  onSaved: () => void;
}
