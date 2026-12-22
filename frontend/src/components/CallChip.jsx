import './CallChip.css';
import { useEffect, useState } from 'react';
import { Check, FileText, Pencil, RotateCcw, Search, Terminal, X } from 'lucide-react';

const ICONS = {
  terminal: Terminal,
  file: FileText,
  search: Search,
  edit: Pencil,
};

const formatDuration = (ms) => {
  const secs = Math.max(0, ms) / 1000;
  return secs < 10 ? `${secs.toFixed(1)}s` : `${Math.round(secs)}s`;
};

const CallChip = ({
  status = 'idle',
  label = 'Ready to validate',
  detail = '',
  icon = 'search',
  elapsedMs,
  onRetry,
  className = '',
  style,
}) => {
  const [liveMs, setLiveMs] = useState(0);

  useEffect(() => {
    if (status !== 'running') return undefined;
    const start = performance.now();
    setLiveMs(0);
    const id = window.setInterval(() => {
      setLiveMs(performance.now() - start);
    }, 100);
    return () => window.clearInterval(id);
  }, [status]);

  const Icon = ICONS[icon] || Search;
  const shownMs = elapsedMs !== undefined ? elapsedMs : status === 'running' ? liveMs : null;

  return (
    <div
      className={`call-chip call-chip--${status} ${className}`.trim()}
      role="status"
      aria-live="polite"
      style={style}
    >
      <span className="call-chip__fill" aria-hidden="true" />
      <span className="call-chip__content">
        <span className="call-chip__icon" aria-hidden="true">
          {status === 'success' ? (
            <Check size={14} strokeWidth={2.6} />
          ) : status === 'error' ? (
            <X size={14} strokeWidth={2.6} />
          ) : (
            <Icon size={14} strokeWidth={2.2} />
          )}
        </span>

        <span className="call-chip__text">
          <span className="call-chip__label">{label}</span>
          {detail ? <span className="call-chip__detail">{detail}</span> : null}
        </span>

        {shownMs !== null && status !== 'idle' ? (
          <span className="call-chip__timer">{formatDuration(shownMs)}</span>
        ) : null}

        {status === 'error' && onRetry ? (
          <button
            type="button"
            className="call-chip__retry"
            onClick={onRetry}
            aria-label="Retry verification"
          >
            <RotateCcw size={12} strokeWidth={2.4} />
            Retry
          </button>
        ) : null}
      </span>
    </div>
  );
};

export { CallChip };
export default CallChip;
