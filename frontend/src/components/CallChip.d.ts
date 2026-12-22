import type { CSSProperties } from 'react';

export type CallChipStatus = 'idle' | 'running' | 'success' | 'error';
export type CallChipIcon = 'terminal' | 'file' | 'search' | 'edit';

export interface CallChipProps {
  status?: CallChipStatus;
  label?: string;
  detail?: string;
  icon?: CallChipIcon;
  elapsedMs?: number;
  onRetry?: () => void;
  className?: string;
  style?: CSSProperties;
}

export function CallChip(props: CallChipProps): JSX.Element;
export default CallChip;
