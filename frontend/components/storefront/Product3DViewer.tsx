"use client";

import React, { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Center,
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
  RoundedBox,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import { Box, Lock, RotateCcw, Sparkles, Unlock } from "lucide-react";
import type { Category3D } from "@backend/types/database";
import { inferCategory3DFromName } from "@frontend/lib/validation";

interface ModelProps {
  category: Category3D;
  isOpen: boolean;
  isExtracted: boolean;
  autoRotate: boolean;
}

function AirPodEarbud({
  side,
  budRef,
  initialX,
}: {
  side: "left" | "right";
  budRef: React.RefObject<THREE.Group | null>;
  initialX: number;
}) {
  const dir = side === "left" ? 1 : -1;
  return (
    <group ref={budRef} position={[initialX, 0.2, 0.02]}>
      <group position={[0, 0.26, 0]} rotation={[0.18, 0, dir * -0.35]}>
        <mesh castShadow>
          <sphereGeometry args={[0.175, 48, 48]} />
          <meshPhysicalMaterial
            color="#ffffff"
            roughness={0.08}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>
        <mesh position={[dir * 0.14, 0.02, 0.06]} rotation={[0, 0, dir * -Math.PI / 2.2]}>
          <cylinderGeometry args={[0.095, 0.125, 0.13, 32]} />
          <meshPhysicalMaterial
            color="#f8fafc"
            roughness={0.35}
            transmission={0.15}
            thickness={0.2}
          />
        </mesh>
        <mesh position={[dir * 0.03, 0.05, 0.145]}>
          <boxGeometry args={[0.06, 0.028, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        <mesh position={[dir * -0.09, -0.02, 0.12]}>
          <sphereGeometry args={[0.028, 24, 24]} />
          <meshStandardMaterial color="#09090b" roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, -0.04, 0.03]} castShadow>
        <cylinderGeometry args={[0.058, 0.048, 0.48, 32]} />
        <meshPhysicalMaterial color="#f8fafc" roughness={0.08} metalness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0, -0.28, 0.03]}>
        <cylinderGeometry args={[0.048, 0.042, 0.035, 32]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.12} />
      </mesh>
    </group>
  );
}

function Earphones3DModel({
  isOpen,
  isExtracted,
  autoRotate,
}: Omit<ModelProps, "category">) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const leftBudRef = useRef<THREE.Group>(null);
  const rightBudRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (rootRef.current && autoRotate) {
      rootRef.current.rotation.y += delta * 0.4;
    }
    if (lidRef.current) {
      const targetRot = isOpen ? -1.88 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetRot,
        delta * 6.5
      );
    }
    if (leftBudRef.current && rightBudRef.current) {
      const targetY = isExtracted && isOpen ? 1.38 : 0.2;
      const targetSpread = isExtracted && isOpen ? 0.58 : 0.34;
      const targetRotZ = isExtracted && isOpen ? 0.14 : 0;

      leftBudRef.current.position.y = THREE.MathUtils.lerp(leftBudRef.current.position.y, targetY, delta * 5.5);
      leftBudRef.current.position.x = THREE.MathUtils.lerp(leftBudRef.current.position.x, -targetSpread, delta * 5.5);
      leftBudRef.current.rotation.z = THREE.MathUtils.lerp(leftBudRef.current.rotation.z, targetRotZ, delta * 5.5);

      rightBudRef.current.position.y = THREE.MathUtils.lerp(rightBudRef.current.position.y, targetY, delta * 5.5);
      rightBudRef.current.position.x = THREE.MathUtils.lerp(rightBudRef.current.position.x, targetSpread, delta * 5.5);
      rightBudRef.current.rotation.z = THREE.MathUtils.lerp(rightBudRef.current.rotation.z, -targetRotZ, delta * 5.5);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, 0]}>
      <RoundedBox args={[1.76, 1.12, 0.78]} radius={0.26} smoothness={8} castShadow receiveShadow>
        <meshPhysicalMaterial color="#ffffff" roughness={0.07} metalness={0.04} clearcoat={1} clearcoatRoughness={0.05} />
      </RoundedBox>
      <RoundedBox args={[1.52, 0.14, 0.56]} radius={0.06} smoothness={4} position={[0, 0.52, 0]}>
        <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.1} />
      </RoundedBox>
      <mesh position={[0, 0.12, 0.392]}>
        <sphereGeometry args={[0.032, 24, 24]} />
        <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={2.8} />
      </mesh>
      <RoundedBox args={[0.92, 0.12, 0.08]} radius={0.03} smoothness={4} position={[0, 0.52, -0.37]}>
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.18} />
      </RoundedBox>
      <group ref={lidRef} position={[0, 0.55, -0.36]}>
        <RoundedBox args={[1.76, 0.5, 0.78]} radius={0.25} smoothness={8} position={[0, 0.21, 0.36]} castShadow>
          <meshPhysicalMaterial color="#ffffff" roughness={0.06} metalness={0.04} clearcoat={1} clearcoatRoughness={0.04} />
        </RoundedBox>
      </group>
      <AirPodEarbud side="left" budRef={leftBudRef} initialX={-0.34} />
      <AirPodEarbud side="right" budRef={rightBudRef} initialX={0.34} />
    </group>
  );
}

function PhoneCase3DModel({
  isOpen,
  isExtracted,
  autoRotate,
}: Omit<ModelProps, "category">) {
  const rootRef = useRef<THREE.Group>(null);
  const bumperRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (rootRef.current && autoRotate) {
      rootRef.current.rotation.y += delta * 0.42;
    }
    if (bumperRef.current) {
      const targetZ = isOpen ? 0.24 : 0;
      const targetY = isExtracted && isOpen ? 0.14 : 0;
      bumperRef.current.position.z = THREE.MathUtils.lerp(
        bumperRef.current.position.z,
        targetZ,
        delta * 5.5
      );
      bumperRef.current.position.y = THREE.MathUtils.lerp(
        bumperRef.current.position.y,
        targetY,
        delta * 5.5
      );
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.05, 0]}>
      {/* Main Matte Obsidian Silicone Case Back */}
      <RoundedBox args={[1.38, 2.72, 0.2]} radius={0.22} smoothness={8} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#111312"
          roughness={0.38}
          metalness={0.2}
          clearcoat={0.35}
        />
      </RoundedBox>

      {/* Camera Module Cutout Island (Pro 3-lens layout) */}
      <RoundedBox args={[0.62, 0.62, 0.12]} radius={0.14} smoothness={6} position={[-0.28, 0.9, 0.11]}>
        <meshStandardMaterial color="#090a09" roughness={0.25} metalness={0.55} />
      </RoundedBox>
      {/* Subtle Neon Rim on Camera Cutout */}
      <RoundedBox args={[0.65, 0.65, 0.04]} radius={0.15} smoothness={4} position={[-0.28, 0.9, 0.08]}>
        <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={0.45} />
      </RoundedBox>
      {/* 3 Camera Lens Rings */}
      {[
        [-0.41, 1.03],
        [-0.41, 0.77],
        [-0.16, 0.9],
      ].map(([cx, cy], idx) => (
        <mesh key={idx} position={[cx, cy, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 24]} />
          <meshStandardMaterial color="#27272a" metalness={0.9} roughness={0.15} />
        </mesh>
      ))}

      {/* MagSafe Magnetic Ring */}
      <mesh position={[0, -0.1, 0.105]}>
        <ringGeometry args={[0.36, 0.43, 48]} />
        <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={0.85} />
      </mesh>
      <mesh position={[0, -0.62, 0.105]}>
        <boxGeometry args={[0.07, 0.24, 0.01]} />
        <meshStandardMaterial color="#39ff14" emissive="#39ff14" emissiveIntensity={0.85} />
      </mesh>

      {/* Side Buttons */}
      <RoundedBox args={[0.05, 0.24, 0.07]} radius={0.02} position={[-0.7, 0.42, 0]}>
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.05, 0.24, 0.07]} radius={0.02} position={[-0.7, 0.1, 0]}>
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.05, 0.36, 0.07]} radius={0.02} position={[0.7, 0.3, 0]}>
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
      </RoundedBox>

      {/* Detachable Inner Microfiber / Bumper Layer */}
      <group ref={bumperRef}>
        <RoundedBox args={[1.28, 2.6, 0.06]} radius={0.18} smoothness={6} position={[0, 0, -0.09]}>
          <meshStandardMaterial color="#1f2421" roughness={0.8} metalness={0.05} />
        </RoundedBox>
      </group>
    </group>
  );
}

function Perfume3DModel({
  isOpen,
  isExtracted,
  autoRotate,
}: Omit<ModelProps, "category">) {
  const rootRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (rootRef.current && autoRotate) {
      rootRef.current.rotation.y += delta * 0.4;
    }
    if (capRef.current) {
      const targetY = isOpen ? 1.82 : 1.08;
      capRef.current.position.y = THREE.MathUtils.lerp(capRef.current.position.y, targetY, delta * 5.5);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.45, 0]}>
      <RoundedBox args={[1.32, 1.54, 0.76]} radius={0.14} smoothness={8} castShadow>
        <meshPhysicalMaterial color="#e2e8f0" transmission={0.85} opacity={1} transparent roughness={0.04} ior={1.5} thickness={0.6} />
      </RoundedBox>
      <RoundedBox args={[1.12, 1.24, 0.56]} radius={0.1} smoothness={6} position={[0, -0.04, 0]}>
        <meshPhysicalMaterial color={isExtracted ? "#39ff14" : "#10b981"} roughness={0.1} metalness={0.15} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.17, 0.21, 0.28, 32]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
      </mesh>
      <group ref={capRef} position={[0, 1.08, 0]}>
        <RoundedBox args={[0.56, 0.5, 0.56]} radius={0.1} smoothness={6} castShadow>
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.18} />
        </RoundedBox>
      </group>
    </group>
  );
}

function Box3DModel({
  isOpen,
  isExtracted,
  autoRotate,
}: Omit<ModelProps, "category">) {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (rootRef.current && autoRotate) {
      rootRef.current.rotation.y += delta * 0.4;
    }
    if (lidRef.current) {
      lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, isOpen ? 1.2 : 0.62, delta * 5.5);
    }
    if (innerRef.current) {
      innerRef.current.position.y = THREE.MathUtils.lerp(innerRef.current.position.y, isOpen && isExtracted ? 0.98 : 0.12, delta * 5.5);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, 0]}>
      <RoundedBox args={[1.64, 1.02, 1.64]} radius={0.1} smoothness={6} castShadow>
        <meshStandardMaterial color="#111113" roughness={0.25} metalness={0.45} />
      </RoundedBox>
      <mesh ref={innerRef} position={[0, 0.12, 0]} castShadow>
        <octahedronGeometry args={[0.48, 2]} />
        <meshPhysicalMaterial color="#39ff14" emissive="#22c55e" emissiveIntensity={0.65} metalness={0.7} roughness={0.12} clearcoat={1} />
      </mesh>
      <group ref={lidRef} position={[0, 0.62, 0]}>
        <RoundedBox args={[1.72, 0.28, 1.72]} radius={0.09} smoothness={6} castShadow>
          <meshStandardMaterial color="#27272a" roughness={0.2} metalness={0.6} />
        </RoundedBox>
      </group>
    </group>
  );
}

function CustomGltfModel({
  url,
  autoRotate,
}: {
  url: string;
  autoRotate: boolean;
}) {
  const { scene } = useGLTF(url);
  const ref = useRef<THREE.Group>(null);

  // Clone and normalize scale so any uploaded .glb fits the viewer cleanly
  const { clonedScene, normalizedScale } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 2.2 / maxDim;
    return { clonedScene: clone, normalizedScale: scale };
  }, [scene]);

  useFrame((_, delta) => {
    if (ref.current && autoRotate) {
      ref.current.rotation.y += delta * 0.4;
    }
  });

  return (
    <group ref={ref}>
      <Center>
        <primitive object={clonedScene} scale={normalizedScale} />
      </Center>
    </group>
  );
}

interface Product3DViewerProps {
  category: Category3D;
  productName: string;
  modelUrl?: string | null;
  compact?: boolean;
}

export function Product3DViewer({
  category,
  productName,
  modelUrl,
  compact = false,
}: Product3DViewerProps) {
  const effectiveCategory = inferCategory3DFromName(productName, category);
  const [isOpen, setIsOpen] = useState(effectiveCategory === "earphones_case");
  const [isExtracted, setIsExtracted] = useState(effectiveCategory === "earphones_case");
  const [autoRotate, setAutoRotate] = useState(true);

  const handleToggleExtract = () => {
    if (!isOpen) setIsOpen(true);
    setIsExtracted((prev) => !prev);
  };

  const handleReset = () => {
    setIsOpen(false);
    setIsExtracted(false);
    setAutoRotate(true);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-[#1e2923] bg-gradient-to-b from-[#101412] via-[#090b0a] to-[#050505] shadow-2xl">
      <div className={compact ? "h-64 w-full" : "h-80 sm:h-[420px] w-full"}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0.4, 1.25, 3.85], fov: 38 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.15,
          }}
        >
          <ambientLight intensity={0.45} />
          <spotLight position={[4, 7, 5]} angle={0.35} penumbra={1} intensity={2.4} castShadow color="#ffffff" />
          <pointLight position={[-4, 2.5, -3]} intensity={1.5} color="#39ff14" />

          <Environment resolution={256}>
            <group rotation={[-Math.PI / 3, 0, 1]}>
              <Lightformer form="rect" intensity={3} color="#ffffff" scale={[6, 3, 1]} position={[0, 4, -2]} />
              <Lightformer form="rect" intensity={1.8} color="#e2e8f0" scale={[5, 2, 1]} position={[-4, 2, 2]} target={[0, 0, 0]} />
              <Lightformer form="ring" intensity={1.4} color="#39ff14" scale={3} position={[3, -1, 2]} target={[0, 0, 0]} />
            </group>
          </Environment>

          <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.28}>
            {modelUrl ? (
              <Suspense fallback={null}>
                <CustomGltfModel url={modelUrl} autoRotate={autoRotate} />
              </Suspense>
            ) : (
              <>
                {effectiveCategory === "earphones_case" && (
                  <Earphones3DModel isOpen={isOpen} isExtracted={isExtracted} autoRotate={autoRotate} />
                )}
                {effectiveCategory === "phone_case" && (
                  <PhoneCase3DModel isOpen={isOpen} isExtracted={isExtracted} autoRotate={autoRotate} />
                )}
                {effectiveCategory === "perfume_bottle" && (
                  <Perfume3DModel isOpen={isOpen} isExtracted={isExtracted} autoRotate={autoRotate} />
                )}
                {(effectiveCategory === "box_unboxing" || effectiveCategory === "generic_showcase") && (
                  <Box3DModel isOpen={isOpen} isExtracted={isExtracted} autoRotate={autoRotate} />
                )}
              </>
            )}
          </Float>

          <ContactShadows position={[0, -1.25, 0]} opacity={0.55} scale={6.5} blur={2.2} color="#000000" />
          <OrbitControls enablePan={false} enableDamping dampingFactor={0.07} minDistance={2.2} maxDistance={6.2} />
        </Canvas>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1e2923] bg-black/80 px-4 py-3 backdrop-blur-md">
        <span className="text-xs font-semibold text-zinc-300 truncate max-w-[180px]">
          {productName}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {!modelUrl && (
            <>
              <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#39ff14]/40 bg-[#39ff14]/15 px-3 py-1.5 text-xs font-semibold text-[#39ff14] transition hover:bg-[#39ff14]/25 active:scale-95"
              >
                {isOpen ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                {isOpen ? "Cerrar" : "Abrir"}
              </button>

              <button
                type="button"
                onClick={handleToggleExtract}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isExtracted
                  ? "Guardar"
                  : effectiveCategory === "earphones_case"
                    ? "Sacar Audífonos"
                    : effectiveCategory === "phone_case"
                      ? "Separar Forro"
                      : "Detallar"}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 active:scale-95"
          >
            <Box className="h-3.5 w-3.5" />
            {autoRotate ? "Pausar Giro" : "Auto-Girar"}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reiniciar vista 3D"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
