import './AccordionGallery.css';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ArrowUpRight } from 'lucide-react';

const AccordionGallery = ({
  items = [],
  orientation = 'horizontal',
  defaultIndex = 0,
  height = 420,
  gap = 10,
  radius = 16,
  showIndex = true,
  className = '',
  style,
}) => {
  const [active, setActive] = useState(defaultIndex);
  const mediaRefs = useRef([]);
  const captionRefs = useRef([]);
  const isHorizontal = orientation !== 'vertical';

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    mediaRefs.current.forEach((el, idx) => {
      if (!el) return;
      const isSelected = idx === active;
      if (reduce) {
        el.style.transform = isSelected ? 'scale(1)' : 'scale(1.04)';
        return;
      }
      gsap.to(el, {
        scale: isSelected ? 1 : 1.07,
        duration: 0.65,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
    captionRefs.current.forEach((el, idx) => {
      if (!el) return;
      const isSelected = idx === active;
      if (reduce) {
        el.style.opacity = isSelected ? '1' : '0';
        el.style.transform = 'none';
        return;
      }
      gsap.to(el, {
        opacity: isSelected ? 1 : 0,
        y: isSelected ? 0 : 14,
        duration: isSelected ? 0.42 : 0.2,
        delay: isSelected ? 0.14 : 0,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    });
  }, [active, items.length]);

  const handleKeyDown = (e, idx) => {
    if (!items.length) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((idx + 1) % items.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((idx - 1 + items.length) % items.length);
    }
  };

  return (
    <div
      className={`accordion-gallery accordion-gallery--${isHorizontal ? 'row' : 'col'} ${className}`.trim()}
      style={{
        height: isHorizontal ? height : 'auto',
        gap: `${gap}px`,
        ...style,
      }}
      role="region"
      aria-label="Featured gallery"
    >
      {items.map((item, idx) => {
        const isSelected = idx === active;
        const inner = (
          <>
            <div
              className="accordion-gallery__backdrop"
              style={{ background: item.background || '#141A45' }}
            >
              {item.image ? (
                <img
                  ref={(el) => {
                    mediaRefs.current[idx] = el;
                  }}
                  src={item.image}
                  alt={item.title}
                  className={`accordion-gallery__img${item.fit === 'contain' ? ' is-contain' : ''}`}
                  draggable={false}
                />
              ) : null}
              <div className="accordion-gallery__scrim" aria-hidden="true" />
            </div>

            {showIndex ? (
              <span className="accordion-gallery__index">
                {String(idx + 1).padStart(2, '0')}
              </span>
            ) : null}

            <div className="accordion-gallery__label-vert" aria-hidden={isSelected}>
              <span>{item.shortTitle || item.title}</span>
            </div>

            <div
              ref={(el) => {
                captionRefs.current[idx] = el;
              }}
              className="accordion-gallery__caption"
              style={{ opacity: isSelected ? 1 : 0 }}
            >
              {item.eyebrow ? (
                <span className="accordion-gallery__eyebrow">{item.eyebrow}</span>
              ) : null}
              <h3 className="accordion-gallery__title">{item.title}</h3>
              {item.subtitle ? (
                <p className="accordion-gallery__subtitle">{item.subtitle}</p>
              ) : null}
              {item.href ? (
                <span className="accordion-gallery__cta">
                  {item.ctaLabel || 'Explore'}
                  <ArrowUpRight size={14} />
                </span>
              ) : null}
            </div>
          </>
        );

        const commonProps = {
          className: `accordion-gallery__panel${isSelected ? ' is-active' : ''}`,
          style: { borderRadius: `${radius}px` },
          onMouseEnter: () => setActive(idx),
          onFocus: () => setActive(idx),
          onClick: () => setActive(idx),
          onKeyDown: (e) => handleKeyDown(e, idx),
        };

        if (item.href && item.href.startsWith('/') && isSelected) {
          return (
            <Link key={item.id ?? item.title} to={item.href} {...commonProps}>
              {inner}
            </Link>
          );
        }

        return (
          <button
            key={item.id ?? item.title}
            type="button"
            aria-expanded={isSelected}
            {...commonProps}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
};

export { AccordionGallery };
export default AccordionGallery;
