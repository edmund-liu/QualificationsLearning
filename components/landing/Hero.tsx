"use client";

import Link from "next/link";
import AnimatedHeading from "./AnimatedHeading";
import FadeIn from "./FadeIn";

/**
 * Full-viewport hero: raw background video (no overlay), liquid-glass navbar,
 * character-animated heading, and staggered fade-in content pinned to the
 * bottom of the viewport.
 */
export default function Hero() {
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-black text-white">
      <video
        className="absolute inset-0 h-full w-full object-cover"
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260403_050628_c4e32401-fab4-4a27-b7a8-6e9291cd5959.mp4"
        autoPlay
        loop
        muted
        playsInline
      />

      <div className="relative z-10 px-6 pt-6 md:px-12 lg:px-16">
        <nav className="liquid-glass flex items-center justify-between rounded-xl px-4 py-2">
          <span className="text-2xl font-semibold tracking-tight">VEX</span>
          <div className="hidden items-center gap-8 text-sm md:flex">
            <a href="#" className="transition hover:text-gray-300">Story</a>
            <a href="#" className="transition hover:text-gray-300">Investing</a>
            <a href="#" className="transition hover:text-gray-300">Building</a>
            <a href="#" className="transition hover:text-gray-300">Advisory</a>
          </div>
          <Link
            href="/chat"
            className="rounded-lg bg-white px-6 py-2 text-sm font-medium text-black transition hover:bg-gray-100"
          >
            Start a Chat
          </Link>
        </nav>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-end px-6 pb-12 md:px-12 lg:grid lg:grid-cols-2 lg:items-end lg:px-16 lg:pb-16">
        <div>
          <AnimatedHeading
            text={"Shaping tomorrow\nwith vision and action."}
            className="mb-4 text-4xl font-normal md:text-5xl lg:text-6xl xl:text-7xl"
            style={{ letterSpacing: "-0.04em" }}
          />
          <FadeIn delay={800} duration={1000}>
            <p className="mb-5 text-base text-gray-300 md:text-lg">
              We back visionaries and craft ventures that define what comes next.
            </p>
          </FadeIn>
          <FadeIn delay={1200} duration={1000}>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/chat"
                className="rounded-lg bg-white px-8 py-3 font-medium text-black"
              >
                Start a Chat
              </Link>
              <Link
                href="/portal"
                className="liquid-glass rounded-lg border border-white/20 px-8 py-3 font-medium text-white transition hover:bg-white hover:text-black"
              >
                Explore Now
              </Link>
            </div>
          </FadeIn>
        </div>

        <FadeIn delay={1400} duration={1000} className="mt-8 flex items-end justify-start lg:mt-0 lg:justify-end">
          <div className="liquid-glass rounded-xl border border-white/20 px-6 py-3">
            <span className="text-lg font-light md:text-xl lg:text-2xl">
              Investing. Building. Advisory.
            </span>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
