// React Bits StarBorder — CSS-driven implementation.
//
// The star is a radial-gradient light that travels along the top and
// bottom edges of the element (classic React Bits technique: two blobs
// animated across an overflow:hidden, border-radiused container). Because
// positioning is pure CSS percentages, the light always sits exactly on
// the border at any element size — no canvas measuring, no drift.
//
// NOTE: StarBorder.css is imported first from src/index.css (before the
// Tailwind directives) so utility classes on call sites win over the
// component defaults. Do not re-import it here or it will load after
// Tailwind utilities and override their padding/typography.

const THEMES = {
  dark: {
    surface: "#0c0c0f",
    text: "#fafafa",
    track: "rgba(255, 255, 255, 0.1)",
    light: "#ffffff",
  },
  light: {
    surface: "#ffffff",
    text: "#18181b",
    track: "rgba(24, 24, 27, 0.12)",
    light: "#18181b",
  },
};

export function StarBorder({
  as: Component = "button",
  children,
  className = "",
  style,
  color,
  trailColor,
  duration = 4,
  thickness = 1,
  radius = 12,
  direction = "clockwise",
  theme = "dark",
  backgroundColor,
  textColor,
  borderColor,
  // Legacy canvas-era props, accepted for API compatibility with existing
  // call sites. The CSS effect does not need them.
  trailLength: _trailLength,
  stars: _stars,
  glow: _glow,
  sparkle: _sparkle,
  hover: _hover,
  clickPulse: _clickPulse,
  ...rest
}) {
  void _trailLength;
  void _stars;
  void _glow;
  void _sparkle;
  void _hover;
  void _clickPulse;

  const palette = THEMES[theme] ?? THEMES.dark;
  const reverse = direction === "counterclockwise";
  const blobStyle = reverse ? { animationDirection: "reverse" } : undefined;

  return (
    <Component
      className={`star-border${className ? ` ${className}` : ""}`}
      style={{
        "--star-border-radius": `${radius}px`,
        "--star-border-thickness": `${thickness}px`,
        "--star-border-surface": backgroundColor ?? palette.surface,
        "--star-border-text": textColor ?? palette.text,
        "--star-border-track": borderColor ?? palette.track,
        "--star-border-glow": trailColor ?? color ?? palette.light,
        "--star-border-speed": `${Math.max(0.3, duration)}s`,
        ...style,
      }}
      {...(Component === "button" && rest.type === undefined ? { type: "button" } : null)}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="star-border__blob star-border__blob--top"
        style={blobStyle}
      />
      <span
        aria-hidden="true"
        className="star-border__blob star-border__blob--bottom"
        style={blobStyle}
      />
      <span className="star-border__content">{children}</span>
    </Component>
  );
}

export default StarBorder;
