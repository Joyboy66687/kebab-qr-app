"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, type PointerEvent } from "react";

type ConfigPreviewProps = {
  size: string;
  meat: string;
  sauce: string;
  modifiers: string[];
};

export function HeroVisual() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(y, { stiffness: 120, damping: 18 });
  const rotateY = useSpring(x, { stiffness: 120, damping: 18 });

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    x.set(px * 16);
    y.set(py * -12);
  };

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      x.set(Math.max(-10, Math.min(10, event.gamma / 3)));
      y.set(Math.max(-8, Math.min(8, (event.beta - 45) / 4)));
    };
    window.addEventListener("deviceorientation", handleOrientation);
    return () => window.removeEventListener("deviceorientation", handleOrientation);
  }, [x, y]);

  return (
    <div className="hero-visual" onPointerMove={handleMove} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <div className="grill-glow" />
      <motion.div className="hero-3d" style={{ rotateX, rotateY }}>
        <motion.span className="floating-ingredient hero-tomato" animate={{ y: [0, -10, 0], rotate: [8, -4, 8] }} transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}>🍅</motion.span>
        <motion.span className="floating-ingredient hero-lettuce" animate={{ y: [0, 8, 0], rotate: [-8, 7, -8] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>🥬</motion.span>
        <motion.span className="floating-ingredient hero-chili" animate={{ y: [0, -7, 0], x: [0, 4, 0] }} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}>🌶️</motion.span>
        <div className="kebab-stack">
          <div className="kebab-lavash" />
          <motion.div className="kebab-fill meat-fill" animate={{ scaleX: [0.96, 1.02, 0.96] }} transition={{ duration: 3.8, repeat: Infinity }} />
          <div className="kebab-fill veg-fill" />
          <div className="kebab-sauce" />
        </div>
        <motion.div className="drink-can" animate={{ y: [0, -5, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
          <span className="drink-condensation" />
          <span className="drink-label">KEBAB</span>
        </motion.div>
      </motion.div>
      <div className="steam steam-one" /><div className="steam steam-two" /><div className="steam steam-three" />
    </div>
  );
}

export function ConfigPreview({ size, meat, sauce, modifiers }: ConfigPreviewProps) {
  const meatTone = meat === "beef" ? "#6e3d2d" : meat === "mixed" ? "#9a6241" : meat === "falafel" ? "#9b7229" : "#bd7a45";
  const sauceTone = sauce === "spicy" ? "#a72d20" : sauce === "mixed" ? "#d98245" : sauce === "none" ? "transparent" : "#f3dec1";

  return (
    <motion.div className={`config-preview config-${size}`} key={`${size}-${meat}-${sauce}-${modifiers.join("-")}`} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 18 }}>
      <div className="preview-grid" />
      <motion.div className="preview-wrap" animate={{ rotateZ: size === "mega" ? 2 : size === "large" ? -1 : 0, scale: size === "mega" ? 1.08 : size === "large" ? 1.04 : 1 }} transition={{ type: "spring", stiffness: 180, damping: 16 }}>
        <motion.div className="preview-lavash" animate={{ borderRadius: size === "mega" ? "54% 46% 48% 52%" : "50% 50% 46% 46%" }} />
        <motion.div className="preview-meat" animate={{ backgroundColor: meatTone }} />
        {sauce !== "none" && <motion.div className="preview-sauce" animate={{ backgroundColor: sauceTone }} />}
        {modifiers.includes("feta") && <motion.span className="preview-feta" initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><i /><i /><i /></motion.span>}
        {modifiers.includes("jalapeno") && <motion.span className="preview-jalapeno" initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>● ● ●</motion.span>}
        {modifiers.includes("noTomato") === false && <span className="preview-tomato" />}
        {modifiers.includes("noOnion") === false && <span className="preview-onion" />}
      </motion.div>
    </motion.div>
  );
}
