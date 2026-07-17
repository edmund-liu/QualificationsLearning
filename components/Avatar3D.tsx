"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface AvatarState {
  speaking: boolean;
  listening: boolean;
  thinking: boolean;
}

interface Avatar3DProps {
  primaryColor: string;
  accentColor: string;
  /** Optional Ready Player Me compatible .glb; empty string uses the built-in avatar */
  avatarUrl?: string;
  state: AvatarState;
  className?: string;
}

/**
 * Real-time 3D avatar for the AI employee.
 *
 * Default mode renders a built-in stylized "digital human" head procedurally
 * (no assets, runs on any kiosk GPU): glowing eyes that blink and glance
 * around, an animated mouth driven by a viseme-like noise pattern while
 * speaking, idle breathing motion, and a status halo (cyan = listening,
 * pulsing = thinking).
 *
 * If a .glb URL is configured in the admin panel, it is loaded instead and
 * its ARKit/Ready-Player-Me morph targets (jawOpen/mouthOpen, eye blinks)
 * are driven by the same animation signals.
 */
export default function Avatar3D({
  primaryColor,
  accentColor,
  avatarUrl = "",
  state,
  className,
}: Avatar3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<AvatarState>(state);
  stateRef.current = state;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0.1, 4.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const primary = new THREE.Color(primaryColor);
    const accent = new THREE.Color(accentColor);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(2, 3, 4);
    scene.add(key);
    const rim = new THREE.PointLight(primary, 6, 12);
    rim.position.set(-2.5, 1, 2);
    scene.add(rim);

    const root = new THREE.Group();
    scene.add(root);

    // ---- Built-in procedural avatar -------------------------------------
    const headGroup = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({
      color: 0xf2f4f8,
      roughness: 0.6,
      metalness: 0.1,
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), skin);
    head.scale.set(0.95, 1.1, 0.92);
    headGroup.add(head);

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.985, 48, 48, 0, Math.PI * 2, 0.6, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0x11141c,
        roughness: 0.2,
        metalness: 0.6,
      })
    );
    visor.scale.copy(head.scale).multiplyScalar(1.002);
    visor.rotation.x = -0.12;
    headGroup.add(visor);

    const eyeMat = new THREE.MeshStandardMaterial({
      color: primary,
      emissive: primary,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    });
    const eyeGeo = new THREE.CapsuleGeometry(0.09, 0.1, 8, 16);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.rotation.z = Math.PI / 2;
    leftEye.position.set(-0.32, 0.18, 0.84);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.32;
    headGroup.add(leftEye, rightEye);

    const mouthMat = new THREE.MeshStandardMaterial({
      color: primary,
      emissive: primary,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    });
    const mouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.34, 8, 16),
      mouthMat
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, -0.38, 0.86);
    headGroup.add(mouth);

    const earGeo = new THREE.CapsuleGeometry(0.09, 0.18, 8, 16);
    const earMat = new THREE.MeshStandardMaterial({
      color: 0xcfd6e4,
      roughness: 0.4,
      metalness: 0.5,
    });
    const leftEar = new THREE.Mesh(earGeo, earMat);
    leftEar.position.set(-0.98, 0, 0);
    const rightEar = leftEar.clone();
    rightEar.position.x = 0.98;
    headGroup.add(leftEar, rightEar);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.05, 16, 96),
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 1.2,
        roughness: 0.3,
      })
    );
    halo.rotation.x = Math.PI / 2.3;
    halo.position.y = -1.45;
    root.add(halo);

    headGroup.position.y = 0.1;
    root.add(headGroup);

    // ---- Optional GLB avatar (Ready Player Me compatible) ---------------
    interface MorphTarget {
      mesh: THREE.Mesh;
      jaw: number[];
      blink: number[];
    }
    const morphTargets: MorphTarget[] = [];
    let glbLoaded = false;

    if (avatarUrl) {
      new GLTFLoader().load(
        avatarUrl,
        (gltf) => {
          const avatar = gltf.scene;
          // Frame the head of a full-body avatar.
          avatar.position.set(0, -2.6, 2.2);
          avatar.scale.setScalar(1.7);
          avatar.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh && mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
              const dict = mesh.morphTargetDictionary;
              const jaw = ["jawOpen", "mouthOpen", "viseme_aa"]
                .map((k) => dict[k])
                .filter((i): i is number => i !== undefined);
              const blink = ["eyesClosed", "eyeBlinkLeft", "eyeBlinkRight"]
                .map((k) => dict[k])
                .filter((i): i is number => i !== undefined);
              if (jaw.length || blink.length) {
                morphTargets.push({ mesh, jaw, blink });
              }
            }
          });
          headGroup.visible = false;
          root.add(avatar);
          glbLoaded = true;
        },
        undefined,
        (err) => {
          console.warn("Avatar GLB failed to load, using built-in avatar:", err);
        }
      );
    }

    // ---- Animation ------------------------------------------------------
    const clock = new THREE.Clock();
    let mouthLevel = 0;
    let blinkAt = 1.5 + Math.random() * 3;
    let blinkPhase = 0; // 0 = open
    const gaze = new THREE.Vector2();
    const gazeTarget = new THREE.Vector2();
    let gazeAt = 0;
    let frame = 0;

    const pointer = new THREE.Vector2();
    let pointerActive = false;
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      pointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        ((e.clientY - r.top) / r.height) * 2 - 1
      );
      pointerActive = true;
    };
    window.addEventListener("pointermove", onPointer);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const dt = Math.min(clock.getDelta() + 0.016, 0.05);
      const s = stateRef.current;

      // Mouth: viseme-like organic noise while speaking.
      const target = s.speaking
        ? THREE.MathUtils.clamp(
            0.45 +
              0.3 * Math.sin(t * 11) +
              0.22 * Math.sin(t * 23 + 1.7) +
              0.18 * Math.sin(t * 5.3 + 0.6),
            0.05,
            1
          )
        : 0;
      mouthLevel += (target - mouthLevel) * Math.min(1, dt * 18);

      // Blinking.
      if (t > blinkAt) {
        blinkPhase = Math.min(1, blinkPhase + dt * 14);
        if (blinkPhase >= 1) {
          blinkAt = t + 1.5 + Math.random() * 3.5;
        }
      } else {
        blinkPhase = Math.max(0, blinkPhase - dt * 10);
      }
      const eyeOpen = 1 - blinkPhase;

      // Gaze: follow the pointer, otherwise wander; look up while thinking.
      if (t > gazeAt) {
        gazeTarget.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.5);
        gazeAt = t + 1 + Math.random() * 2.5;
      }
      const gx = pointerActive ? pointer.x * 0.6 : gazeTarget.x;
      const gy = pointerActive ? pointer.y * 0.4 : gazeTarget.y;
      gaze.x += ((s.thinking ? 0.35 : gx) - gaze.x) * Math.min(1, dt * 4);
      gaze.y += ((s.thinking ? -0.35 : gy) - gaze.y) * Math.min(1, dt * 4);

      // Built-in avatar rig.
      if (!glbLoaded) {
        headGroup.rotation.y = gaze.x * 0.45 + Math.sin(t * 0.6) * 0.03;
        headGroup.rotation.x =
          gaze.y * 0.3 +
          Math.sin(t * 0.8) * 0.02 +
          (s.speaking ? Math.sin(t * 3.1) * 0.03 : 0);
        headGroup.position.y = 0.1 + Math.sin(t * 1.1) * 0.03;

        leftEye.scale.setScalar(1);
        leftEye.scale.y = Math.max(0.08, eyeOpen);
        rightEye.scale.copy(leftEye.scale);

        mouth.scale.x = 1 + mouthLevel * 0.35; // capsule is rotated: x = height
        mouth.scale.y = 1 - mouthLevel * 0.25;
        mouth.scale.z = 1 + mouthLevel * 2.4;
        mouthMat.emissiveIntensity = 1.2 + mouthLevel * 1.6;

        const glow = s.thinking
          ? 1.6 + Math.sin(t * 6) * 0.9
          : s.listening
            ? 2.6
            : 2.2;
        eyeMat.emissiveIntensity = glow * (0.4 + 0.6 * eyeOpen);
      }

      // GLB avatar rig (morph targets).
      for (const mt of morphTargets) {
        const inf = mt.mesh.morphTargetInfluences!;
        for (const i of mt.jaw) inf[i] = mouthLevel * 0.7;
        for (const i of mt.blink) inf[i] = blinkPhase;
      }

      // Status halo.
      halo.rotation.z = t * 0.4;
      const haloMat = halo.material as THREE.MeshStandardMaterial;
      if (s.listening) {
        haloMat.emissive = primary;
        haloMat.emissiveIntensity = 1.6 + Math.sin(t * 8) * 0.8;
        halo.scale.setScalar(1 + Math.sin(t * 8) * 0.03);
      } else if (s.thinking) {
        haloMat.emissive = accent;
        haloMat.emissiveIntensity = 1.2 + Math.sin(t * 12) * 0.9;
        halo.scale.setScalar(1);
      } else {
        haloMat.emissive = accent;
        haloMat.emissiveIntensity = 1.1;
        halo.scale.setScalar(1);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      renderer.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
      mount.removeChild(renderer.domElement);
    };
    // Recreate the scene only when appearance settings change.
  }, [primaryColor, accentColor, avatarUrl]);

  return <div ref={mountRef} className={className} aria-label="AI employee avatar" />;
}
