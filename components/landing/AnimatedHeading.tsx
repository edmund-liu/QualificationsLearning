"use client";

import { useEffect, useState } from "react";

const CHAR_DELAY = 30;
const INITIAL_DELAY = 200;
const CHAR_DURATION = 500;

/**
 * Splits `text` on \n into lines and animates each character in: characters
 * start at opacity 0 / translateX(-18px) and slide-fade to rest, staggered
 * 30ms apart, continuing across line breaks, after a 200ms initial delay.
 */
export default function AnimatedHeading({
  text,
  className = "",
  style,
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const lines = text.split("\n");

  return (
    <h1 className={className} style={style}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex} className="block">
          {line.split("").map((char, charIndex) => (
            <span
              key={charIndex}
              className="inline-block"
              style={{
                opacity: started ? 1 : 0,
                transform: started ? "translateX(0)" : "translateX(-18px)",
                transition: `opacity ${CHAR_DURATION}ms ease, transform ${CHAR_DURATION}ms ease`,
                transitionDelay: `${
                  INITIAL_DELAY +
                  lineIndex * line.length * CHAR_DELAY +
                  charIndex * CHAR_DELAY
                }ms`,
              }}
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
