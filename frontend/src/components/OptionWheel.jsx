import './OptionWheel.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const OptionWheel = ({
  options = [],
  value,
  defaultValue,
  onChange,
  accentColor = '#14B8A0',
  textColor = '#141A45',
  mutedColor = '#5D6485',
  backgroundColor = 'transparent',
  itemHeight = 44,
  visibleCount = 5,
  radius = 150,
  perspective = 720,
  label = 'Options',
  className = '',
  style,
}) => {
  const normalized = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string'
          ? { value: opt, label: opt, meta: '' }
          : { value: opt.value, label: opt.label, meta: opt.meta ?? '' },
      ),
    [options],
  );

  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = useState(
    () => defaultValue ?? normalized[0]?.value ?? '',
  );
  const currentValue = isControlled ? value : innerValue;

  const currentIndex = useMemo(() => {
    const idx = normalized.findIndex((o) => o.value === currentValue);
    return idx >= 0 ? idx : 0;
  }, [normalized, currentValue]);

  const [virtualIndex, setVirtualIndex] = useState(currentIndex);
  const dragRef = useRef({ active: false, startY: 0, startIndex: 0, moved: false });
  const wheelLockRef = useRef(0);
  const rootRef = useRef(null);

  useEffect(() => {
    setVirtualIndex(currentIndex);
  }, [currentIndex]);

  const commitIndex = useCallback(
    (rawIdx) => {
      if (!normalized.length) return;
      const idx = clamp(Math.round(rawIdx), 0, normalized.length - 1);
      const next = normalized[idx];
      setVirtualIndex(idx);
      if (!isControlled) setInnerValue(next.value);
      if (next.value !== currentValue) {
        onChange?.(next.value, next, idx);
      }
    },
    [normalized, isControlled, currentValue, onChange],
  );

  const stepBy = useCallback(
    (delta) => {
      commitIndex(currentIndex + delta);
    },
    [commitIndex, currentIndex],
  );

  const handleWheel = useCallback(
    (e) => {
      if (!normalized.length) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLockRef.current < 90) return;
      if (Math.abs(e.deltaY) < 4) return;
      wheelLockRef.current = now;
      stepBy(e.deltaY > 0 ? 1 : -1);
    },
    [normalized.length, stepBy],
  );

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    dragRef.current = {
      active: true,
      startY: e.clientY,
      startIndex: currentIndex,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active || !normalized.length) return;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dy) > 4) dragRef.current.moved = true;
    const offset = -dy / Math.max(28, itemHeight * 0.85);
    setVirtualIndex(clamp(dragRef.current.startIndex + offset, -0.35, normalized.length - 0.65));
  };

  const handlePointerUp = (e) => {
    if (!dragRef.current.active) return;
    const moved = dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (moved) {
      commitIndex(virtualIndex);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitIndex(normalized.length - 1);
    }
  };

  const half = Math.floor(visibleCount / 2);
  const wheelHeight = visibleCount * itemHeight;
  const angleStep = 18;

  return (
    <div
      ref={rootRef}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={normalized[currentIndex] ? `ow-opt-${currentIndex}` : undefined}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`option-wheel ${className}`.trim()}
      style={{
        height: wheelHeight,
        backgroundColor,
        perspective: `${perspective}px`,
        '--ow-accent': accentColor,
        '--ow-text': textColor,
        '--ow-muted': mutedColor,
        '--ow-item-h': `${itemHeight}px`,
        ...style,
      }}
    >
      <div className="option-wheel__band" aria-hidden="true" />
      <div className="option-wheel__fade option-wheel__fade--top" aria-hidden="true" />
      <div className="option-wheel__fade option-wheel__fade--bottom" aria-hidden="true" />

      <div className="option-wheel__drum">
        {normalized.map((opt, idx) => {
          const dist = idx - virtualIndex;
          const absDist = Math.abs(dist);
          if (absDist > half + 1.5) return null;

          const angle = clamp(dist * angleStep, -76, 76);
          const rad = (angle * Math.PI) / 180;
          const y = Math.sin(rad) * radius;
          const z = (Math.cos(rad) - 1) * radius * 0.55;
          const isSelected = idx === currentIndex;
          const opacity = clamp(1 - absDist * 0.34, 0.14, 1);
          const scale = clamp(1 - absDist * 0.08, 0.78, 1);

          return (
            <button
              key={String(opt.value)}
              id={`ow-opt-${idx}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => commitIndex(idx)}
              className={`option-wheel__item${isSelected ? ' is-selected' : ''}`}
              style={{
                height: `${itemHeight}px`,
                transform: `translate3d(-50%, calc(-50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) rotateX(${(-angle).toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                opacity: opacity.toFixed(3),
              }}
            >
              <span className="option-wheel__label">{opt.label}</span>
              {opt.meta ? <span className="option-wheel__meta">{opt.meta}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export { OptionWheel };
export default OptionWheel;
