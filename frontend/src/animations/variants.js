export const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { 
    opacity: 1, y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  },
  exit: { 
    opacity: 0, y: -20,
    transition: { duration: 0.3 }
  }
};

export const staggerContainer = {
  animate: {
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

export const staggerItem = {
  initial: { opacity: 0, y: 24 },
  animate: { 
    opacity: 1, y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  }
};

export const fadeInScale = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { 
    opacity: 1, scale: 1,
    transition: { duration: 0.4, ease: "easeOut" }
  }
};

export const slideInLeft = {
  initial: { opacity: 0, x: -30 },
  animate: { 
    opacity: 1, x: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  }
};

export const slideInRight = {
  initial: { opacity: 0, x: 30 },
  animate: { 
    opacity: 1, x: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }
  }
};

export const glowPulse = {
  animate: {
    boxShadow: [
      "0 0 10px rgba(0, 212, 255, 0.1)",
      "0 0 25px rgba(0, 212, 255, 0.3)",
      "0 0 10px rgba(0, 212, 255, 0.1)"
    ],
    transition: { duration: 2.5, repeat: Infinity, ease: "easeInOut" }
  }
};

export const floatAnimation = {
  animate: {
    y: [-4, 4, -4],
    transition: { duration: 4, repeat: Infinity, ease: "easeInOut" }
  }
};
