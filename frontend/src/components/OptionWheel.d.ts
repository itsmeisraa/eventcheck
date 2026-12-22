import type { CSSProperties } from "react";

export interface OptionWheelOption {
  value: string;
  label: string;
  meta?: string;
}

export interface OptionWheelProps {
  options: Array<string | OptionWheelOption>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: OptionWheelOption, index: number) => void;
  accentColor?: string;
  textColor?: string;
  mutedColor?: string;
  backgroundColor?: string;
  itemHeight?: number;
  visibleCount?: number;
  radius?: number;
  perspective?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function OptionWheel(props: OptionWheelProps): JSX.Element;
export default OptionWheel;
