import type { CSSProperties } from 'react';

export interface AgentGateScope {
  value: string;
  label: string;
}

export interface AgentGateProps {
  title?: string;
  description?: string;
  subject?: string;
  scopes?: AgentGateScope[];
  defaultScope?: string;
  allowLabel?: string;
  denyLabel?: string;
  onAllow?: (scope: string) => void;
  onDeny?: (scope: string) => void;
  onUndo?: (previousDecision: 'allowed' | 'denied' | null, scope: string) => void;
  className?: string;
  style?: CSSProperties;
}

export function AgentGate(props: AgentGateProps): JSX.Element;
export default AgentGate;
