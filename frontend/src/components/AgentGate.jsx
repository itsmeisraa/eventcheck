import './AgentGate.css';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Clock, MessageSquare, Undo2, X } from 'lucide-react';

const AgentGate = ({
  title = 'Allow external students?',
  description = 'Choose whether visiting students outside ESTIN can reserve free seats.',
  subject = 'External registration policy',
  scopes = [
    { value: 'event', label: 'This event' },
    { value: 'club', label: 'All club events' },
  ],
  defaultScope,
  allowLabel = 'Allow',
  denyLabel = 'Deny',
  onAllow,
  onDeny,
  onUndo,
  className = '',
  style,
}) => {
  const reduceMotion = useReducedMotion();
  const [scope, setScope] = useState(defaultScope ?? scopes[0]?.value ?? 'event');
  const [decision, setDecision] = useState(null); // null | 'allowed' | 'denied'
  const [timestamp, setTimestamp] = useState('');

  const stampNow = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  const handleAllow = () => {
    setDecision('allowed');
    setTimestamp(stampNow());
    onAllow?.(scope);
  };

  const handleDeny = () => {
    setDecision('denied');
    setTimestamp(stampNow());
    onDeny?.(scope);
  };

  const handleUndo = () => {
    const prev = decision;
    setDecision(null);
    onUndo?.(prev, scope);
  };

  const activeScopeLabel = scopes.find((s) => s.value === scope)?.label || scope;
  const settled = decision !== null;

  return (
    <div
      className={`agent-gate${settled ? ` agent-gate--${decision}` : ''} ${className}`.trim()}
      style={style}
    >
      <div className="agent-gate__top">
        <div className="agent-gate__art" aria-hidden="true">
          <svg viewBox="0 0 56 46" fill="none" className="agent-gate__folder">
            <path
              d="M4 10C4 6.686 6.686 4 10 4H21.2C22.8 4 24.33 4.63 25.46 5.76L28.7 9H46C49.314 9 52 11.686 52 15V36C52 39.314 49.314 42 46 42H10C6.686 42 4 39.314 4 36V10Z"
              className="agent-gate__folder-back"
            />
            <motion.rect
              x="11"
              y="13"
              width="34"
              height="20"
              rx="3"
              className="agent-gate__folder-sheet"
              animate={
                reduceMotion
                  ? undefined
                  : settled
                    ? { y: decision === 'allowed' ? -2 : 4, rotate: decision === 'allowed' ? -2 : 2 }
                    : { y: [0, -2, 0] }
              }
              transition={
                settled
                  ? { type: 'spring', stiffness: 280, damping: 22 }
                  : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
              }
            />
            <path
              d="M4 18C4 15.791 5.791 14 8 14H48C50.209 14 52 15.791 52 18V36C52 39.314 49.314 42 46 42H10C6.686 42 4 39.314 4 36V18Z"
              className="agent-gate__folder-front"
            />
          </svg>
        </div>

        <div className="agent-gate__heading">
          <div className="agent-gate__subject">
            <MessageSquare size={12} aria-hidden="true" />
            <span>{subject}</span>
          </div>
          <h4 className="agent-gate__title">{title}</h4>
          <p className="agent-gate__desc">{description}</p>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {!settled ? (
          <motion.div
            key="pending"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="agent-gate__controls"
          >
            {scopes.length > 1 && (
              <div className="agent-gate__scopes" role="radiogroup" aria-label="Approval scope">
                {scopes.map((item) => {
                  const active = scope === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setScope(item.value)}
                      className={`agent-gate__scope${active ? ' is-active' : ''}`}
                    >
                      {active && !reduceMotion && (
                        <motion.span
                          layoutId="agent-gate-scope-pill"
                          className="agent-gate__scope-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="agent-gate__scope-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="agent-gate__actions">
              <button
                type="button"
                onClick={handleDeny}
                className="agent-gate__btn agent-gate__btn--deny"
              >
                <X size={14} strokeWidth={2.4} />
                {denyLabel}
              </button>
              <button
                type="button"
                onClick={handleAllow}
                className="agent-gate__btn agent-gate__btn--allow"
              >
                <Check size={14} strokeWidth={2.4} />
                {allowLabel}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="settled"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="agent-gate__receipt"
          >
            <div className="agent-gate__receipt-info">
              <span className={`agent-gate__receipt-icon is-${decision}`} aria-hidden="true">
                {decision === 'allowed' ? (
                  <Check size={13} strokeWidth={2.8} />
                ) : (
                  <X size={13} strokeWidth={2.8} />
                )}
              </span>
              <span>
                <strong>{decision === 'allowed' ? 'Allowed' : 'Denied'}</strong> ·{' '}
                {activeScopeLabel}
              </span>
              {timestamp ? (
                <span className="agent-gate__time">
                  <Clock size={11} aria-hidden="true" />
                  {timestamp}
                </span>
              ) : null}
            </div>
            <button type="button" onClick={handleUndo} className="agent-gate__undo">
              <Undo2 size={13} />
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export { AgentGate };
export default AgentGate;
