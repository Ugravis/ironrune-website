"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import {
  type AnimationAction,
  AnimationMixer,
  Box3,
  Color,
  type Group,
  LoopOnce,
  LoopRepeat,
  type Mesh,
  type MeshStandardMaterial,
  Vector3,
} from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { withBasePath } from "@/env";

/** Every model is scaled so its largest side has this size (unless told otherwise), feet on the ground. */
const TARGET_SIZE = 2.4;
/** Pointer travel (px) above which a click is an orbit drag, not a hit. */
const DRAG_TOLERANCE = 6;
const HIT_RED = new Color("#ff2a35");

export interface Clip {
  name: string;
  /** Play once instead of looping. */
  once?: boolean;
  /** Stay on the last frame once played (death). */
  hold?: boolean;
  /** Bump to replay the same clip. */
  cue?: number;
}

export interface EnemyModelProps {
  url: string;
  /** Size of the largest side. */
  targetSize?: number;
  /** Turn around the vertical axis, in radians. */
  yaw?: number;
  clip: Clip;
  onClipEnd?: (name: string) => void;
  /** Bump to trigger the hit flash, shake and squash. */
  hitSignal?: number;
  /** Shrinks the model away (before the next one spawns). */
  vanish?: boolean;
  /** Turns slightly towards the mouse. */
  followPointer?: boolean;
  /** Called with the world position of a click on the model. */
  onStrike?: (point: [number, number, number]) => void;
  onHover?: (hovering: boolean) => void;
  /** Rendered just above the model's head (health bar). */
  overhead?: ReactNode;
}

/** Steel look for models exported without their textures. */
function prepareMaterial(mesh: Mesh) {
  const material = (mesh.material as MeshStandardMaterial).clone();
  if (!material.map && !material.metalnessMap) {
    material.color = new Color("#8f97a1");
    material.metalness = 0.85;
    material.roughness = 0.35;
  }
  // Without its emission map, the exported emissive factor lights the whole mesh white.
  if (!material.emissiveMap) material.emissive = new Color("#000000");
  mesh.material = material;
  mesh.castShadow = true;
  return material;
}

function play(action: AnimationAction, clip: Clip) {
  action.setLoop(clip.once ? LoopOnce : LoopRepeat, clip.once ? 1 : Infinity);
  action.clampWhenFinished = clip.hold ?? false;
  action.reset().fadeIn(0.25).play();
}

/** Normalised mouse position over the whole window, shared by every model. */
const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  });
}

export function EnemyModel({ url, targetSize = TARGET_SIZE, yaw = 0, clip, onClipEnd, hitSignal = 0, vanish = false, followPointer = false, onStrike, onHover, overhead }: EnemyModelProps) {
  const { scene, animations } = useGLTF(withBasePath(url));

  // Skinned meshes need a skeleton-aware clone to be shown more than once.
  const { model, materials, size } = useMemo(() => {
    const copy = clone(scene);
    const mats: { material: MeshStandardMaterial; base: Color }[] = [];
    copy.traverse((object) => {
      if ((object as Mesh).isMesh) {
        const material = prepareMaterial(object as Mesh);
        mats.push({ material, base: material.emissive.clone() });
      }
    });
    // Measure the idle pose: some rigs have a bind pose far from where they stand.
    const idle = animations.find((animation) => animation.name.startsWith("Idle"));
    if (idle) {
      const poser = new AnimationMixer(copy);
      poser.clipAction(idle).play();
      poser.update(0);
    }
    copy.updateMatrixWorld(true);
    const raw = new Box3().setFromObject(copy).getSize(new Vector3());
    copy.scale.setScalar(targetSize / Math.max(raw.x, raw.y, raw.z));
    const box = new Box3().setFromObject(copy);
    const center = box.getCenter(new Vector3());
    copy.position.set(-center.x, -box.min.y, -center.z);
    return { model: copy, materials: mats, size: box.getSize(new Vector3()) };
  }, [scene, animations, targetSize]);

  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const { actions, mixer } = useAnimations(animations, body);

  // `clip` is rebuilt by the parent: replay only when its fields change.
  const { name, once, hold, cue } = clip;
  useEffect(() => {
    const action = actions[name];
    if (!action) return;
    play(action, { name, once, hold, cue });
    return () => {
      action.fadeOut(0.25);
    };
  }, [actions, name, once, hold, cue]);

  useEffect(() => {
    if (!onClipEnd) return;
    const handler = (event: { action: AnimationAction }) => onClipEnd(event.action.getClip().name);
    mixer.addEventListener("finished", handler);
    return () => mixer.removeEventListener("finished", handler);
  }, [mixer, onClipEnd]);

  // Juice state lives in a ref: it changes every frame, React never needs to know.
  const fx = useRef({ flash: 0, shake: 0, scale: 0 });
  useEffect(() => {
    if (hitSignal > 0) {
      fx.current.flash = 1;
      fx.current.shake = 1;
    }
  }, [hitSignal]);

  useFrame((_, delta) => {
    const f = fx.current;
    const group = root.current;
    if (!group) return;
    f.flash = Math.max(0, f.flash - delta * 5);
    f.shake = Math.max(0, f.shake - delta * 4);
    // Springy spawn / vanish.
    f.scale += ((vanish ? 0 : 1) - f.scale) * Math.min(1, delta * (vanish ? 10 : 6));
    for (const { material, base } of materials) material.emissive.copy(base).lerp(HIT_RED, f.flash * 0.9);
    const squash = f.shake * 0.12;
    group.scale.set(f.scale * (1 + squash * 0.5), f.scale * (1 - squash), f.scale * (1 + squash * 0.5));
    group.position.x = (Math.random() - 0.5) * 0.18 * f.shake;
    group.position.z = (Math.random() - 0.5) * 0.18 * f.shake;
    if (followPointer) {
      group.rotation.y += (pointer.x * 0.45 - group.rotation.y) * Math.min(1, delta * 3);
      group.rotation.x += (pointer.y * 0.08 - group.rotation.x) * Math.min(1, delta * 3);
    }
  });

  const strike = (event: ThreeEvent<MouseEvent>) => {
    if (!onStrike || event.delta > DRAG_TOLERANCE) return;
    event.stopPropagation();
    onStrike([event.point.x, event.point.y, event.point.z]);
  };

  return (
    <group ref={root}>
      <group rotation-y={yaw}>
        <group ref={body}>
          <primitive object={model} />
        </group>
      </group>
      {onStrike && (
        // Box around the model: easier to hit than the mesh itself. Hidden rather than
        // transparent, or it would cast a contact shadow; it still gets pointer events.
        <mesh
          visible={false}
          position={[0, size.y / 2, 0]}
          rotation-y={yaw}
          onClick={strike}
          onPointerOver={() => onHover?.(true)}
          onPointerOut={() => onHover?.(false)}
        >
          <boxGeometry args={[size.x * 0.85, size.y, size.z * 0.85]} />
        </mesh>
      )}
      {overhead && <group position={[0, size.y + 0.3, 0]}>{overhead}</group>}
    </group>
  );
}
