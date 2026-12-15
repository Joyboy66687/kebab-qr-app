"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, type PointerEvent } from "react";
import Image from "next/image";

export type ConfigPreviewProps = {
  size: "small" | "large" | "mega";
  meat: "chicken" | "beef" | "mixed" | "falafel";
  sauce: "mild" | "spicy" | "mixed" | "none";
  modifiers: string[];
  imageSrc?: string;
};

export function HeroVisual() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(my, { stiffness: 130, damping: 18 });
  const rotateY = useSpring(mx, { stiffness: 130, damping: 18 });

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      mx.set(Math.max(-9, Math.min(9, event.gamma / 3)));
      my.set(Math.max(-7, Math.min(7, (event.beta - 45) / 5)));
    };
    window.addEventListener("deviceorientation", handleOrientation);
    return () => window.removeEventListener("deviceorientation", handleOrientation);
  }, [mx, my]);

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set(((event.clientX - rect.left) / rect.width - 0.5) * 18);
    my.set(((event.clientY - rect.top) / rect.height - 0.5) * -12);
  };

  return (
    <div className="hero-visual" onPointerMove={handlePointer} onPointerLeave={() => { mx.set(0); my.set(0); }}>
      <div className="hero-halo" />
      <motion.div className="hero-3d" style={{ rotateX, rotateY }}>
        <motion.div
          className="hero-kebab-photo"
          animate={{ y: [0, -9, 0], rotateZ: [-1.5, 1.8, -1.5] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image src="/images/hero-kebab.png" alt="" fill sizes="(max-width: 640px) 280px, 310px" priority draggable={false} className="object-cover" />
        </motion.div>
        <motion.span className="hero-spice hero-spice-a" animate={{ y: [0, -14, 0], x: [0, 5, 0], rotate: [0, 18, 0] }} transition={{ duration: 4.6, repeat: Infinity }}>•</motion.span>
        <motion.span className="hero-spice hero-spice-b" animate={{ y: [0, 12, 0], x: [0, -7, 0], rotate: [0, -20, 0] }} transition={{ duration: 5.2, repeat: Infinity }}>•</motion.span>
        <motion.span className="hero-basil" animate={{ y: [0, -12, 0], rotate: [-6, 8, -6] }} transition={{ duration: 4.8, repeat: Infinity }}>🌿</motion.span>
        <motion.span className="hero-sauce-drop" animate={{ y: [0, 8, 0], scale: [1, 1.08, 1] }} transition={{ duration: 3.4, repeat: Infinity }} />
      </motion.div>
      <div className="steam steam-one" /><div className="steam steam-two" /><div className="steam steam-three" />
    </div>
  );
}

export function ConfigPreview({ size, meat, sauce, modifiers, imageSrc }: ConfigPreviewProps) {
  const meatTone = meat === "beef" ? "#70402f" : meat === "mixed" ? "#98613f" : meat === "falafel" ? "#9d782f" : "#c1844d";
  const sauceTone = sauce === "spicy" ? "#b52f20" : sauce === "mixed" ? "#dd8952" : sauce === "mild" ? "#f2dfc1" : "transparent";

  return (
    <motion.div className={`config-preview config-${size}`} key={`${size}-${meat}-${sauce}-${modifiers.join("-")}`} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 210, damping: 18 }}>
      <div className="preview-grid" />
      <motion.div className="preview-wrap" animate={{ scale: size === "mega" ? 1.1 : size === "large" ? 1.04 : 1, rotateZ: size === "mega" ? 2 : size === "large" ? -1 : 0 }} transition={{ type: "spring", stiffness: 180, damping: 16 }}>
        {imageSrc && <motion.div className="preview-photo" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}><Image src={imageSrc} alt="" fill sizes="180px" className="object-cover" /></motion.div>}
        <motion.div className="preview-lavash" animate={{ borderRadius: size === "mega" ? "54% 46% 48% 52%" : "50% 50% 46% 46%" }} />
        <motion.div className="preview-meat" animate={{ backgroundColor: meatTone }} />
        {sauce !== "none" && <motion.div className="preview-sauce" animate={{ backgroundColor: sauceTone }} />}
        {modifiers.includes("feta") && <motion.span className="preview-feta" initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}><i /><i /><i /></motion.span>}
        {modifiers.includes("jalapeno") && <motion.span className="preview-jalapeno" initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>● ● ●</motion.span>}
        {!modifiers.includes("noTomato") && <span className="preview-tomato" />}
        {!modifiers.includes("noOnion") && <span className="preview-onion" />}
      </motion.div>
    </motion.div>
  );
}
