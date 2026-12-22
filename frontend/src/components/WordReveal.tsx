import { motion, useReducedMotion } from "framer-motion";

interface WordRevealProps {
  text: string;
  className?: string;
  delay?: number;
  immediate?: boolean;
}

/** Staggered word-by-word headline reveal using compositor-only transform/opacity. */
export function WordReveal({
  text,
  className = "",
  delay = 0,
  immediate = false,
}: WordRevealProps) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");

  if (reduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="mr-[0.26em] inline-block overflow-hidden align-bottom last:mr-0"
        >
          <motion.span
            className="inline-block"
            initial={{ opacity: 0, y: "85%" }}
            {...(immediate
              ? { animate: { opacity: 1, y: "0%" } }
              : {
                  whileInView: { opacity: 1, y: "0%" },
                  viewport: { once: true, amount: 0.2 },
                })}
            transition={{
              duration: 0.48,
              delay: delay + idx * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
