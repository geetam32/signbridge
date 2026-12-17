import React from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';

const SIGNAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const sectionContainerVariants: Variants = {
  hidden: {
    opacity: 0,
    x: 20,
    filter: 'blur(4px)',
  },
  visible: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.35,
      ease: SIGNAL_EASE,
      when: 'beforeChildren',
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    x: -20,
    filter: 'blur(4px)',
    transition: {
      duration: 0.2,
      ease: 'easeIn',
    },
  },
};

export const sectionStaggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: SIGNAL_EASE,
    },
  },
};

export interface SectionTransitionProps {
  /** Unique identifier for the active section / route tab. */
  sectionKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable "Signal Bridge Sweep" transition wrapper for route tabs and multi-section views.
 * - Outgoing section exits left (-20px) with fade + slight blur over 0.2s.
 * - Sweeps a glowing Obsidian Gold horizontal AI signal scan line across the top edge (0.35s).
 * - Incoming section slides in from right (20px -> 0) over 0.35s with staggerChildren: 0.06.
 */
export const SectionTransition: React.FC<SectionTransitionProps> = ({
  sectionKey,
  children,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={`relative w-full ${className}`}>{children}</div>;
  }

  return (
    <div className={`relative w-full overflow-x-clip ${className}`}>
      {/* Bridge Scan Line Effect across the top edge on tab/section change */}
      <motion.div
        key={`bridge-sweep-${sectionKey}`}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 z-30 h-[2px] origin-left will-change-transform"
        style={{
          background:
            'linear-gradient(90deg, rgba(184,137,50,0.2) 0%, #D6A84F 55%, #EAD9A6 100%)',
          boxShadow: '0 0 14px 2px rgba(214, 168, 79, 0.65)',
        }}
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ duration: 0.35, ease: SIGNAL_EASE }}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={sectionKey}
          variants={sectionContainerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="w-full will-change-[transform,opacity,filter]"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export const SectionStaggerGroup: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.06,
          },
        },
      }}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const SectionStaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={sectionStaggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
};

export default SectionTransition;
