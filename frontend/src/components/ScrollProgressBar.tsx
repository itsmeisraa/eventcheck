import { motion, useScroll, useSpring, useReducedMotion } from "framer-motion";

/** Hairline scroll progress bar fixed to top of viewport. */
export function ScrollProgressBar() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  if (reduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#14B8A0] dark:bg-[#2DD4B5]"
    />
  );
}
