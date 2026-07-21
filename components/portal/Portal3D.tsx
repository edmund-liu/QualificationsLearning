"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import type { BrandSettings, Pillar } from "@/lib/portal/types";
import UserMenu from "./UserMenu";

/**
 * The 3D portal home: a Three.js particle field in the background and four
 * pointer-reactive 3D pillar cards in front. Cards tilt toward the cursor on
 * desktop, gently float on touch devices, and clicking one records the click
 * and opens that pillar's course catalogue.
 */
export default function Portal3D({
  siteTitle,
  siteTagline,
  pillars,
  brand,
}: {
  siteTitle: string;
  siteTagline: string;
  pillars: Pillar[];
  brand: BrandSettings;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Rank pillars by score so cards can wear a "most popular" style badge.
  const ranked = [...pillars].sort((a, b) => b.score - a.score);
  const rankOf = (id: string) => ranked.findIndex((p) => p.id === id) + 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.z = 14;

    // Particle field tinted with the four pillar colors.
    const COUNT = 700;
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const palette = pillars.map((p) => new THREE.Color(p.color));
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24;
      const c = palette[i % palette.length] ?? new THREE.Color("#38bdf8");
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.09,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      })
    );
    scene.add(points);

    // A slowly-turning wireframe torus knot gives the scene a focal object.
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(3.4, 0.9, 120, 16),
      new THREE.MeshBasicMaterial({
        color: "#1e3a5f",
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      })
    );
    knot.position.z = -6;
    scene.add(knot);

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      points.rotation.y = t * 0.03;
      knot.rotation.x = t * 0.08;
      knot.rotation.y = t * 0.12;
      // Parallax: the camera drifts toward the pointer for depth.
      camera.position.x += (pointer.x * 1.6 - camera.position.x) * 0.04;
      camera.position.y += (pointer.y * 1.0 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, -4);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", resize);
      geo.dispose();
      knot.geometry.dispose();
      renderer.dispose();
    };
  }, [pillars]);

  return (
    <div
      className="relative min-h-dvh overflow-hidden"
      style={{ backgroundColor: brand.background }}
    >
      <div className="absolute inset-0">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-6 sm:px-6">
        <div className="flex justify-end">
          <UserMenu accent={brand.accent} />
        </div>

        <header className="mt-4 text-center">
          <h1
            className="bg-clip-text text-3xl font-bold text-transparent sm:text-5xl"
            style={{
              backgroundImage: `linear-gradient(100deg, #ffffff 30%, ${brand.accent})`,
            }}
          >
            {siteTitle}
          </h1>
          <span
            className="mx-auto mt-4 block h-0.5 w-16 rounded-full"
            style={{ backgroundColor: brand.accent }}
          />
          <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-400 sm:text-base">
            {siteTagline}
          </p>
        </header>

        <div className="my-auto grid grid-cols-1 gap-5 py-10 sm:grid-cols-2 xl:grid-cols-4">
          {pillars.map((pillar) => (
            <PillarCard key={pillar.id} pillar={pillar} rank={rankOf(pillar.id)} />
          ))}
        </div>

        <footer className="pb-2 text-center text-xs text-slate-600">
          Tap a pillar to explore its courses.
        </footer>
      </div>
    </div>
  );
}

function PillarCard({ pillar, rank }: { pillar: Pillar; rank: number }) {
  const router = useRouter();
  const cardRef = useRef<HTMLButtonElement>(null);

  // Tilt the card in 3D toward the pointer; spring back on leave.
  const onMove = (e: React.PointerEvent) => {
    const el = cardRef.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${px * 16}deg) rotateX(${
      -py * 16
    }deg) translateZ(14px)`;
  };
  const onLeave = () => {
    const el = cardRef.current;
    if (el) el.style.transform = "perspective(900px)";
  };

  const open = () => {
    // Fire-and-forget click telemetry; navigation must not wait on it.
    fetch("/api/portal/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pillarId: pillar.id }),
      keepalive: true,
    }).catch(() => {});
    router.push(`/portal/${pillar.id}`);
  };

  return (
    <button
      ref={cardRef}
      onClick={open}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="group relative flex min-h-64 flex-col rounded-2xl border border-white/10 bg-white/5 p-5 text-left backdrop-blur-md transition-transform duration-200 ease-out will-change-transform animate-[float_6s_ease-in-out_infinite] hover:border-white/25"
      style={{
        boxShadow: `0 0 0 1px transparent, 0 20px 60px -20px ${pillar.color}55`,
        animationDelay: `${pillar.order * 0.7}s`,
      }}
      aria-label={`Open ${pillar.title}`}
    >
      {rank === 1 && (
        <span className="absolute -top-2 right-4 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow">
          🔥 MOST POPULAR
        </span>
      )}

      {pillar.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pillar.image}
          alt=""
          className="mb-4 h-20 w-full rounded-lg object-cover"
        />
      ) : (
        <span
          className="mb-4 grid h-14 w-14 place-items-center rounded-xl text-3xl"
          style={{ backgroundColor: `${pillar.color}22` }}
        >
          {pillar.icon}
        </span>
      )}

      <h2 className="text-lg font-semibold text-slate-100">{pillar.title}</h2>
      <p className="mt-1 text-xs text-slate-400">{pillar.tagline}</p>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500">
        {pillar.description}
      </p>

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Popularity</span>
          <span className="font-semibold" style={{ color: pillar.color }}>
            {pillar.score}
          </span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${pillar.score}%`, backgroundColor: pillar.color }}
          />
        </div>
        <span
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium opacity-80 transition group-hover:opacity-100"
          style={{ color: pillar.color }}
        >
          Explore courses →
        </span>
      </div>
    </button>
  );
}
