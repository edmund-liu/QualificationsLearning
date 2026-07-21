"use client";

import { useEffect, useState } from "react";

/** Fades children in after `delay` ms; `duration` controls the transition length. */
export default function FadeIn({
  delay = 0,
  duration = 1000,
  className = "",
  children,
}: {
  delay?: number;
  duration?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div
      className={`transition-opacity ${visible ? "opacity-100" : "opacity-0"} ${className}`}
      style={{ transitionDuration: `${duration}ms` }}
    >
      {children}
    </div>
  );
}
