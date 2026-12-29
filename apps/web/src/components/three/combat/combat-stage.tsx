"use client";

import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { cn } from "@ironrune/ui/lib/utils";
import { type CSSProperties, Suspense, useRef } from "react";
import { type Group, Vector3 } from "three";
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
  labels: { hp: string; crit: string; boss: string };
  followPointer: boolean;
  /** False offscreen: stops rendering. The damage numbers go first, <Html> crashes if removed along with the canvas. */
  active: boolean;
  /** Size of the model's largest side. */
  targetSize?: number;
  yaw: number;
  boss: boolean;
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

/**
 * Reports its place on the canvas, in px, to keep a DOM element over it. Used instead
 * of drei's <Html> for lasting elements: <Html> crashes when removed with the canvas.
 */
function Anchor({ onMove }: { onMove: (x: number, y: number) => void }) {
  const group = useRef<Group>(null);
  const position = useRef(new Vector3());

  useFrame(({ camera, size }) => {
    if (!group.current) return;
    const { x, y } = group.current.getWorldPosition(position.current).project(camera);
    onMove(((x + 1) / 2) * size.width, ((1 - y) / 2) * size.height);
  });

  return <group ref={group} />;
}

export default function CombatStage(props: CombatStageProps) {
  const { model, name, modelKey, clip, onClipEnd, hp, maxHp, hits, hitSignal, vanish, onStrike, onHover, labels, followPointer, active, targetSize, yaw, boss } = props;

  const bar = useRef<HTMLDivElement>(null);
  const moveBar = (x: number, y: number) => {
    if (!bar.current) return;
    bar.current.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
    bar.current.style.visibility = "visible";
  };

  return (
    <>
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
            targetSize={targetSize}
            yaw={yaw}
            clip={clip}
            onClipEnd={onClipEnd}
            hitSignal={hitSignal}
            vanish={vanish}
            followPointer={followPointer}
            onStrike={onStrike}
            onHover={onHover}
            overhead={<Anchor onMove={moveBar} />}
          />
        </Suspense>
        {active && hits.map((hit) => (
          <DamageNumber key={hit.id} hit={hit} critLabel={labels.crit} />
        ))}
        <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={8} blur={2.5} far={3} color="#1a1a1c" />
        <OrbitControls
          target={[0, 1.2, 0]}
          enablePan={false}
          // The wheel must scroll the page.
          enableZoom={false}
          minPolarAngle={0.6}
          maxPolarAngle={1.5}
        />
      </Canvas>
      <div ref={bar} className="pointer-events-none invisible absolute top-0 left-0 z-10">
        <HealthBar name={name} hp={hp} maxHp={maxHp} hitSignal={hitSignal} label={labels.hp} bossLabel={boss ? labels.boss : undefined} />
      </div>
    </>
  );
}
