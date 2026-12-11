"use client";

import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { cn } from "@ironrune/ui/lib/utils";
import { type CSSProperties, Suspense } from "react";
import { type Clip, EnemyModel } from "../enemy-model";
import { HealthBar } from "./health-bar";
import type { Hit } from "./use-combat";

export interface CombatStageProps {
  model: string;
  name: string;
  /** Changes when a new model (or a revived one) must spawn. */
  modelKey: string;
  clip: Clip;
  onClipEnd: (name: string) => void;
  hp: number;
  maxHp: number;
  hits: Hit[];
  hitSignal: number;
  vanish: boolean;
  onStrike: (point: [number, number, number]) => void;
  onHover: (hovering: boolean) => void;
  labels: { hp: string; crit: string };
  zoom: boolean;
  followPointer: boolean;
  active: boolean;
}

/** Floating damage number, drifting up and away. */
function DamageNumber({ hit, critLabel }: { hit: Hit; critLabel: string }) {
  return (
    <Html position={hit.point} center zIndexRange={[40, 0]} style={{ pointerEvents: "none" }}>
      <span
        style={{ "--dx": `${hit.drift}px` } as CSSProperties}
        className={cn(
          "block animate-[dmg-rise_0.9s_ease-out_forwards] font-display font-bold whitespace-nowrap [-webkit-text-stroke:3px_white] [paint-order:stroke_fill] [text-shadow:0_3px_0_rgb(0_0_0/0.25)]",
          hit.crit ? "text-6xl text-[oklch(0.78_0.17_70)]" : "text-4xl text-primary",
        )}
      >
        {hit.crit && <span className="mr-1 text-xl">{critLabel}</span>}-{hit.damage}
      </span>
    </Html>
  );
}

export default function CombatStage(props: CombatStageProps) {
  const { model, name, modelKey, clip, onClipEnd, hp, maxHp, hits, hitSignal, vanish, onStrike, onHover, labels, zoom, followPointer, active } = props;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 2.4, 7.2], fov: 32 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 4]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 2, -2.5]} intensity={45} color="#c0262f" />
      {/* Built locally: no HDR download. */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[6, 2, 1]} color="#dbe6ef" />
        <Lightformer form="rect" intensity={4} position={[-4, 1, -3]} scale={[2, 4, 1]} color="#c0262f" />
        <Lightformer form="ring" intensity={1.5} position={[4, 2, 0]} scale={2} color="#ffffff" />
      </Environment>
      <Suspense fallback={null}>
        <EnemyModel
          key={modelKey}
          url={model}
          clip={clip}
          onClipEnd={onClipEnd}
          hitSignal={hitSignal}
          vanish={vanish}
          followPointer={followPointer}
          onStrike={onStrike}
          onHover={onHover}
          overhead={
            <Html center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
              <HealthBar name={name} hp={hp} maxHp={maxHp} hitSignal={hitSignal} label={labels.hp} />
            </Html>
          }
        />
      </Suspense>
      {hits.map((hit) => (
        <DamageNumber key={hit.id} hit={hit} critLabel={labels.crit} />
      ))}
      <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={8} blur={2.5} far={3} color="#1a1a1c" />
      <OrbitControls
        target={[0, 1.2, 0]}
        enablePan={false}
        enableZoom={zoom}
        minDistance={3.5}
        maxDistance={9}
        minPolarAngle={0.6}
        maxPolarAngle={1.5}
      />
    </Canvas>
  );
}
