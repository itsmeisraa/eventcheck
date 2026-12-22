export interface ContextMeterItem {
  label: string;
  value: number;
  color: string;
}

export interface ContextMeterProps {
  title?: string;
  limit: number;
  items: ContextMeterItem[];
  unit?: string;
  availableLabel?: string;
  formatValue?: (val: number) => string;
  defaultOpen?: boolean;
}

export function ContextMeter(props: ContextMeterProps): JSX.Element;
