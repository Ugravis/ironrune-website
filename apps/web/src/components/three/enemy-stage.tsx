"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { EnemyModel } from "./enemy-model";

export interface EnemyStageProps {
  url: string;
  animation: string;
  /** Size of the model's largest side. */
  targetSize?: number;
  yaw?: number;
  /** Lets the visitor rotate and zoom. */
  interactive?: boolean;
  autoRotate?: boolean;
  /** Renders frames only while true (the viewer pauses offscreen canvases). */
  active?: boolean;
}

/** Studio for one enemy: ice key light, magnet-red rim, soft ground shadow. */
export default function EnemyStage({ url, animation, targetSize, yaw, interactive = false, autoRotate = true, active = true }: EnemyStageProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [3.4, 2.2, 4], fov: 35 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 3]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 1.8, -2.5]} intensity={40} color="#c0262f" />
      {/* Built locally: no HDR download. */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[6, 2, 1]} color="#dbe6ef" />
        <Lightformer form="rect" intensity={4} position={[-4, 1, -3]} scale={[2, 4, 1]} color="#c0262f" />
        <Lightformer form="ring" intensity={1.5} position={[4, 2, 0]} scale={2} color="#ffffff" />
      </Environment>
      <Suspense fallback={null}>
        <EnemyModel url={url} targetSize={targetSize} yaw={yaw} clip={{ name: animation }} />
      </Suspense>
      <ContactShadows position={[0, 0, 0]} opacity={0.55} scale={7} blur={2.5} far={3} />
      <OrbitControls
        target={[0, 1.1, 0]}
        enablePan={false}
        enableRotate={interactive}
        enableZoom={interactive}
        minDistance={3}
        maxDistance={9}
        minPolarAngle={0.5}
        maxPolarAngle={1.55}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
      />
    </Canvas>
  );
}
