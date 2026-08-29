"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import * as THREE from "three";

function SceneCore() {
  const knotRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const shardsRef = useRef<THREE.Group>(null);

  const particlePositions = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 4 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.cos(phi) * 0.7;
      positions[i3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    return positions;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (knotRef.current) {
      knotRef.current.rotation.x += delta * 0.18;
      knotRef.current.rotation.y += delta * 0.24;
      knotRef.current.position.y = Math.sin(t * 0.55) * 0.2;
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.12;
      ringRef.current.rotation.x = Math.sin(t * 0.3) * 0.15;
    }

    if (shardsRef.current) {
      shardsRef.current.rotation.y += delta * 0.08;
      shardsRef.current.rotation.z = Math.sin(t * 0.22) * 0.25;
    }
  });

  return (
    <>
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#05070e", 7, 20]} />

      <ambientLight intensity={0.45} />
      <directionalLight position={[2, 4, 3]} intensity={0.7} color="#f5dba0" />
      <pointLight position={[-4, 0, -1]} intensity={1.1} color="#0d9488" />
      <pointLight position={[4, -1, 2]} intensity={0.9} color="#d4a853" />

      <Stars radius={45} depth={24} count={1000} factor={2.4} fade speed={0.3} />

      <Float speed={1.2} rotationIntensity={0.45} floatIntensity={0.75}>
        <mesh ref={knotRef} position={[0.5, 0.3, -1.2]}>
          <torusKnotGeometry args={[0.9, 0.24, 180, 32]} />
          <meshStandardMaterial
            color="#d4a853"
            emissive="#6f5320"
            emissiveIntensity={0.28}
            metalness={0.65}
            roughness={0.24}
          />
        </mesh>
      </Float>

      <mesh ref={ringRef} position={[-1.4, -0.35, -1.8]} rotation={[0.45, 0.3, 0.1]}>
        <torusGeometry args={[1.65, 0.07, 24, 140]} />
        <meshStandardMaterial color="#0d9488" metalness={0.8} roughness={0.22} emissive="#093d38" emissiveIntensity={0.2} />
      </mesh>

      <group ref={shardsRef} position={[1.8, -0.75, -2.5]}>
        {[0, 1, 2, 3].map((item) => (
          <mesh key={item} position={[Math.cos(item * 1.5) * 0.9, Math.sin(item * 2) * 0.55, item * 0.25]}>
            <octahedronGeometry args={[0.2 + item * 0.05, 0]} />
            <meshStandardMaterial color="#f5e6c1" metalness={0.6} roughness={0.35} emissive="#745f2e" emissiveIntensity={0.14} />
          </mesh>
        ))}
      </group>

      <points position={[0, 0, -1]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial color="#f9d68c" size={0.03} sizeAttenuation transparent opacity={0.5} />
      </points>
    </>
  );
}

export default function HeroThreeBackground() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isSmall = window.innerWidth < 768;
    const lowThreads = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;

    setEnabled(!media.matches && !isSmall && !lowThreads);
  }, []);

  if (!enabled) return null;

  return (
    <div className="absolute inset-0 z-[1] pointer-events-none opacity-70" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 52 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <SceneCore />
      </Canvas>
      <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-black/20 to-black/40" />
    </div>
  );
}
