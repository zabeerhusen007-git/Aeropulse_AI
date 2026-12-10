'use client';

import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Stars } from '@react-three/drei';
import * as THREE from 'three';
import TurbineExplodedModel from './TurbineExplodedModel';
import { useTheme, ThemeConfig } from '../../lib/theme-context';
import {
  getSunTexture,
  getMoonTexture,
  getAlpineRockTexture,
  getSoilTexture,
  getPineBarkTexture,
} from '../../lib/scenic-textures';

interface Props {
  scrollProgress?: number; // 0.0 to 1.0
  scrollProgressRef?: React.MutableRefObject<number>;
}

/**
 * Camera controller with close, dramatic, heroic framing of the wind turbine
 * as requested ("keep the wind turbine closer as it was earlier").
 */
function CameraRig({
  scrollProgress = 0,
  scrollProgressRef,
}: {
  scrollProgress?: number;
  scrollProgressRef?: React.MutableRefObject<number>;
}) {
  const targetLookAt = useMemo(() => new THREE.Vector3(0, 2.8, 0.4), []);
  const targetPos = useMemo(() => new THREE.Vector3(3.5, 3.0, 13.5), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const raw = scrollProgressRef ? scrollProgressRef.current : scrollProgress;
    const p = THREE.MathUtils.clamp(raw, 0, 1);

    let tx = 3.5;
    let ty = 3.0;
    let tz = 13.5;

    if (p < 0.2) {
      const t = p / 0.2;
      tx = THREE.MathUtils.lerp(3.5, 4.8, t);
      ty = THREE.MathUtils.lerp(3.0, 3.8, t);
      tz = THREE.MathUtils.lerp(13.5, 11.2, t);
    } else if (p < 0.55) {
      const t = (p - 0.2) / 0.35;
      tx = THREE.MathUtils.lerp(4.8, 7.2, t);
      ty = THREE.MathUtils.lerp(3.8, 4.8, t);
      tz = THREE.MathUtils.lerp(11.2, 8.8, t);
    } else if (p < 0.75) {
      const t = (p - 0.55) / 0.2;
      tx = THREE.MathUtils.lerp(7.2, 5.5, t);
      ty = THREE.MathUtils.lerp(4.8, 4.2, t);
      tz = THREE.MathUtils.lerp(8.8, 10.5, t);
    } else {
      const t = (p - 0.75) / 0.25;
      tx = THREE.MathUtils.lerp(5.5, 3.5, t);
      ty = THREE.MathUtils.lerp(4.2, 3.0, t);
      tz = THREE.MathUtils.lerp(10.5, 13.5, t);
    }

    targetPos.set(tx, ty, tz);

    // Smooth inertia camera glide
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, targetPos.x, 6.5, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, targetPos.y, 6.5, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, targetPos.z, 6.5, dt);

    const lookY = THREE.MathUtils.lerp(2.6, 3.1, p);
    targetLookAt.set(0, lookY, 0.4);
    state.camera.lookAt(targetLookAt);
  });

  return null;
}

/**
 * Photorealistic 3D Alpine Mountain Massifs:
 * - Clean, majestic natural alpine terrain WITHOUT artificial corrugated wavy stripes
 * - High-altitude granite summits with pristine snowcaps on peaks (Y > 4.2)
 * - Smooth vertex normals catching crisp directional sunlight & moonlight
 * - 3 distinct depth layers for breathtaking telephoto landscape perspective
 */
function SculptedAlpineTerrain() {
  // Layer 1: Ultra-Distant Sierra Range (Z = -55, summits up to Y = +11.5)
  const distantSierraGeometry = useMemo(() => {
    const width = 160;
    const depth = 24;
    const segsX = 80;
    const segsZ = 16;
    const geom = new THREE.PlaneGeometry(width, depth, segsX, segsZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const zFall = Math.exp(-Math.pow(z / 8.0, 2));

      const sierraHarmonics =
        6.5 +
        Math.sin(x * 0.05 + 0.8) * 4.2 +
        Math.cos(x * 0.11 - 0.4) * 2.4 +
        Math.sin(x * 0.25) * 1.2;

      const elevation = -2.5 + Math.max(0, sierraHarmonics * zFall * 1.4);
      pos.setY(i, elevation);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Layer 2: Main High Alpine Massif (Z = -24, majestic peaks framing the Sun/Moon pass)
  const alpineGeometry = useMemo(() => {
    const width = 140;
    const depth = 24;
    const segsX = 96;
    const segsZ = 32;
    const geom = new THREE.PlaneGeometry(width, depth, segsX, segsZ);
    geom.rotateX(-Math.PI / 2); // Lay horizontal in XZ plane

    const pos = geom.attributes.position;
    const colors: number[] = [];

    const valleyColor = new THREE.Color('#141C26');
    const midRockColor = new THREE.Color('#2C3B4E');
    const highCragColor = new THREE.Color('#47596F');
    const snowColor = new THREE.Color('#F8FAFC');
    const tempColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Distance from main summit ridgeline
      const ridgeDist = Math.abs(z - 1.5);
      const ridgeFalloff = Math.exp(-Math.pow(ridgeDist / 6.0, 2));

      // Majestic sculpted mountain peaks across X:
      // Peak A: X ~ -14 (elevation ~7.2)
      // Peak B: X ~ +16 (elevation ~7.8)
      // Pass/Saddle: X ~ +2 (elevation ~4.2, framing the radiant Sun!)
      const peakHarmonics =
        4.8 +
        Math.sin(x * 0.08) * 3.2 +
        Math.cos(x * 0.15 + 1.2) * 2.1 +
        Math.sin(x * 0.32 + 2.1) * 1.0 +
        Math.cos(x * 0.65) * 0.45;

      const summit = -2.5 + Math.max(0, peakHarmonics * ridgeFalloff * 1.5);
      pos.setY(i, summit);

      // Natural elevation-based alpine coloring (NO artificial zebra stripes):
      if (summit > 4.2) {
        // Pristine snowcaps on highest mountain crests
        const snowFactor = Math.min(1, (summit - 4.2) / 2.2);
        tempColor.lerpColors(highCragColor, snowColor, snowFactor);
      } else if (summit > 1.2) {
        // High alpine granite crags
        const rockFactor = (summit - 1.2) / 3.0;
        tempColor.lerpColors(midRockColor, highCragColor, rockFactor);
      } else {
        // Slate rock base & valley foothills
        const valleyFactor = Math.min(1, Math.max(0, (summit + 2.5) / 3.7));
        tempColor.lerpColors(valleyColor, midRockColor, valleyFactor);
      }
      colors.push(tempColor.r, tempColor.g, tempColor.b);
    }

    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Layer 3: Midground Rolling Moraine Foothills (Z = -12)
  const foothillsGeometry = useMemo(() => {
    const width = 96;
    const depth = 14;
    const segsX = 64;
    const segsZ = 18;
    const geom = new THREE.PlaneGeometry(width, depth, segsX, segsZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const colors: number[] = [];
    const footBase = new THREE.Color('#0F1722');
    const footCrest = new THREE.Color('#1E2B38');
    const tempColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const zFalloff = Math.exp(-Math.pow(z / 4.5, 2));
      const hillHarmonics =
        2.2 +
        Math.sin(x * 0.11 + 0.4) * 1.6 +
        Math.cos(x * 0.22 + 1.0) * 0.9;

      const elevation = -2.5 + Math.max(0, hillHarmonics * zFalloff * 1.2);
      pos.setY(i, elevation);

      const f = Math.min(1, Math.max(0, (elevation + 2.5) / 4.5));
      tempColor.lerpColors(footBase, footCrest, f);
      colors.push(tempColor.r, tempColor.g, tempColor.b);
    }

    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, []);

  return (
    <group>
      {/* Layer 1: Ultra-Distant Sierra Range (Z = -55) */}
      <mesh
        geometry={distantSierraGeometry}
        position={[0, 0, -55]}
        receiveShadow={false}
      >
        <meshStandardMaterial
          color="#162232"
          roughness={0.92}
          metalness={0.08}
        />
      </mesh>

      {/* Layer 2: Main High Alpine Peaks Massif with Snowcaps (Smooth shading, NO stripes) */}
      <mesh
        geometry={alpineGeometry}
        position={[0, 0, -24]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.82}
          metalness={0.12}
        />
      </mesh>

      {/* Layer 3: Midground Rolling Moraine Foothills */}
      <mesh
        geometry={foothillsGeometry}
        position={[2, 0, -12]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.86}
          metalness={0.08}
        />
      </mesh>
    </group>
  );
}

/**
 * Photorealistic 3D Conifer Pine Forest:
 * - 110 individually clustered evergreen trees with realistic tapered fibrous timber bark
 * - Multi-tiered asymmetrical spruce foliage whorls with drooping skirts & deep spruce needles
 * - Dual-frequency wind animation: gentle organic trunk sway + rapid needle flutter
 */
function AlpineForest() {
  const treeCount = 110;
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const tier1Ref = useRef<THREE.InstancedMesh>(null);
  const tier2Ref = useRef<THREE.InstancedMesh>(null);
  const tier3Ref = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const pineBarkTexture = useMemo(() => getPineBarkTexture(), []);

  const treeData = useMemo(() => {
    const list: {
      x: number;
      y: number;
      z: number;
      scale: number;
      swayPhase: number;
      leanX: number;
      leanZ: number;
    }[] = [];

    let seed = 89;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    for (let i = 0; i < treeCount; i++) {
      // Natural grove grouping on both flanks, framing central turbine
      const side = rnd() > 0.48 ? 1 : -1;
      const xDist = 3.2 + rnd() * 22;
      const x = side * xDist;
      const z = -7.0 - rnd() * 9.5;

      // Approximate terrain elevation at (x, z)
      const hillHarmonics =
        2.4 +
        Math.sin(x * 0.1 + 0.4) * 1.8 +
        Math.cos(x * 0.21 + 1.0) * 1.0;
      const zFalloff = Math.exp(-Math.pow((z + 12) / 5.0, 2));
      const y = -2.5 + Math.max(0, hillHarmonics * zFalloff * 1.15);

      list.push({
        x,
        y,
        z,
        scale: 0.72 + rnd() * 0.62,
        swayPhase: rnd() * Math.PI * 2,
        leanX: (rnd() - 0.5) * 0.08,
        leanZ: (rnd() - 0.5) * 0.08,
      });
    }
    return list;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    if (trunksRef.current && tier1Ref.current && tier2Ref.current && tier3Ref.current) {
      treeData.forEach((t, i) => {
        // Dual-frequency wind sway
        const trunkSway = Math.sin(time * 1.6 + t.swayPhase) * 0.035;
        const needleFlutter = Math.sin(time * 4.2 + t.swayPhase) * 0.015;

        // 1. Trunk
        dummy.position.set(t.x, t.y + 0.45 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.set(t.leanX, t.swayPhase, t.leanZ + trunkSway * 0.4);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(i, dummy.matrix);

        // 2. Foliage Tier 1 (Bottom broad spruce boughs)
        dummy.position.set(t.x + trunkSway * 0.1, t.y + 0.9 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.set(t.leanX + needleFlutter, t.swayPhase, t.leanZ + trunkSway * 0.7);
        dummy.updateMatrix();
        tier1Ref.current!.setMatrixAt(i, dummy.matrix);

        // 3. Foliage Tier 2 (Mid boughs)
        dummy.position.set(t.x + trunkSway * 0.2, t.y + 1.45 * t.scale, t.z);
        dummy.scale.set(t.scale * 0.82, t.scale * 0.82, t.scale * 0.82);
        dummy.rotation.set(t.leanX - needleFlutter, t.swayPhase + 0.5, t.leanZ + trunkSway * 1.0);
        dummy.updateMatrix();
        tier2Ref.current!.setMatrixAt(i, dummy.matrix);

        // 4. Foliage Tier 3 (Top crown spire)
        dummy.position.set(t.x + trunkSway * 0.3, t.y + 1.95 * t.scale, t.z);
        dummy.scale.set(t.scale * 0.62, t.scale * 0.62, t.scale * 0.62);
        dummy.rotation.set(t.leanX + needleFlutter, t.swayPhase + 1.1, t.leanZ + trunkSway * 1.3);
        dummy.updateMatrix();
        tier3Ref.current!.setMatrixAt(i, dummy.matrix);
      });

      trunksRef.current.instanceMatrix.needsUpdate = true;
      tier1Ref.current.instanceMatrix.needsUpdate = true;
      tier2Ref.current.instanceMatrix.needsUpdate = true;
      tier3Ref.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Tapered Conifer Timber Trunks with Bark Texture */}
      <instancedMesh
        ref={trunksRef}
        args={[undefined, undefined, treeCount]}
      >
        <cylinderGeometry args={[0.05, 0.12, 0.95, 7]} />
        <meshStandardMaterial
          roughness={0.92}
          metalness={0.08}
          map={pineBarkTexture || undefined}
        />
      </instancedMesh>

      {/* Tier 1: Low Broad Spruce Boughs */}
      <instancedMesh
        ref={tier1Ref}
        args={[undefined, undefined, treeCount]}
      >
        <coneGeometry args={[0.55, 0.82, 7]} />
        <meshStandardMaterial
          color="#122515"
          roughness={0.76}
          metalness={0.08}
        />
      </instancedMesh>

      {/* Tier 2: Mid Dense Spruce Boughs */}
      <instancedMesh
        ref={tier2Ref}
        args={[undefined, undefined, treeCount]}
      >
        <coneGeometry args={[0.46, 0.75, 7]} />
        <meshStandardMaterial
          color="#18341D"
          roughness={0.74}
          metalness={0.08}
        />
      </instancedMesh>

      {/* Tier 3: High Sunlit Crown Spire */}
      <instancedMesh
        ref={tier3Ref}
        args={[undefined, undefined, treeCount]}
      >
        <coneGeometry args={[0.34, 0.68, 6]} />
        <meshStandardMaterial
          color="#224828"
          roughness={0.72}
          metalness={0.08}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * 3D Alpine Wildlife:
 * 1. Soaring Eagles / Birds of Prey circling gracefully in the thermal updrafts above mountain peaks
 * 2. Low-poly Alpine Deer / Stags standing on the foothill ridges, watching the turbine turn
 */
function AlpineWildlife() {
  const birdsGroupRef = useRef<THREE.Group>(null);
  const leftWingRefs = useRef<THREE.Mesh[]>([]);
  const rightWingRefs = useRef<THREE.Mesh[]>([]);
  const deer1HeadRef = useRef<THREE.Group>(null);
  const deer2HeadRef = useRef<THREE.Group>(null);

  // 6 Soaring eagles with distinct thermal orbit paths
  const birdsData = useMemo(() => [
    { cx: 2.0, cy: 6.2, cz: -11.0, rx: 7.5, rz: 4.8, speed: 0.45, phase: 0.0, flapOffset: 0.0 },
    { cx: -4.5, cy: 5.6, cz: -13.5, rx: 9.0, rz: 5.5, speed: 0.38, phase: 1.8, flapOffset: 1.2 },
    { cx: 6.0, cy: 7.1, cz: -15.0, rx: 11.0, rz: 6.2, speed: 0.32, phase: 3.4, flapOffset: 2.4 },
    { cx: -8.0, cy: 4.8, cz: -9.5, rx: 6.2, rz: 4.0, speed: 0.52, phase: 4.9, flapOffset: 3.8 },
    { cx: 0.5, cy: 7.8, cz: -16.0, rx: 13.0, rz: 7.0, speed: 0.28, phase: 2.2, flapOffset: 4.5 },
    { cx: 3.5, cy: 5.0, cz: -8.5, rx: 5.5, rz: 3.8, speed: 0.58, phase: 0.8, flapOffset: 5.1 },
  ], []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    // 1. Animate soaring eagles
    if (birdsGroupRef.current) {
      birdsGroupRef.current.children.forEach((bird, i) => {
        const d = birdsData[i];
        if (!d) return;

        const angle = time * d.speed + d.phase;
        const x = d.cx + Math.cos(angle) * d.rx;
        const z = d.cz + Math.sin(angle) * d.rz;
        const y = d.cy + Math.sin(angle * 2.0) * 0.45;

        bird.position.set(x, y, z);

        // Bank into the turn
        const tangentX = -Math.sin(angle) * d.rx;
        const tangentZ = Math.cos(angle) * d.rz;
        const heading = Math.atan2(tangentX, tangentZ);
        bird.rotation.y = heading;
        bird.rotation.z = Math.sin(angle) * 0.32; // Banking tilt

        // Wing flapping cycle: flap for 2.2s, then hold flat into a majestic glide for 3.5s
        const flapCycle = (time * 0.55 + d.flapOffset) % 5.7;
        const isFlapping = flapCycle < 2.2;
        const flapAngle = isFlapping ? Math.sin(time * 8.5 + d.flapOffset) * 0.38 : 0.04;

        if (leftWingRefs.current[i]) {
          leftWingRefs.current[i].rotation.z = flapAngle;
        }
        if (rightWingRefs.current[i]) {
          rightWingRefs.current[i].rotation.z = -flapAngle;
        }
      });
    }

    // 2. Animate deer breathing & alert head look-around
    if (deer1HeadRef.current) {
      deer1HeadRef.current.rotation.y = Math.sin(time * 0.6) * 0.35 + 0.2;
      deer1HeadRef.current.rotation.x = Math.sin(time * 0.4) * 0.1;
    }
    if (deer2HeadRef.current) {
      deer2HeadRef.current.rotation.y = Math.cos(time * 0.5) * 0.3 - 0.25;
      deer2HeadRef.current.rotation.x = -0.3 + Math.sin(time * 0.8) * 0.15; // Grazing downward tilt
    }
  });

  return (
    <group>
      {/* ============================================================== */}
      {/* SOARING EAGLES CIRCLING IN THE THERMAL CURRENTS                 */}
      {/* ============================================================== */}
      <group ref={birdsGroupRef}>
        {birdsData.map((_, i) => (
          <group key={`bird-${i}`}>
            {/* Eagle Fuselage Body */}
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <coneGeometry args={[0.07, 0.45, 5]} />
              <meshStandardMaterial color="#221A14" roughness={0.7} flatShading />
            </mesh>

            {/* Left Wing */}
            <mesh
              ref={(el) => {
                if (el) leftWingRefs.current[i] = el;
              }}
              position={[-0.24, 0, 0]}
              rotation={[0, 0, 0]}
            >
              <boxGeometry args={[0.42, 0.015, 0.16]} />
              <meshStandardMaterial color="#1A140F" roughness={0.7} flatShading />
            </mesh>

            {/* Right Wing */}
            <mesh
              ref={(el) => {
                if (el) rightWingRefs.current[i] = el;
              }}
              position={[0.24, 0, 0]}
              rotation={[0, 0, 0]}
            >
              <boxGeometry args={[0.42, 0.015, 0.16]} />
              <meshStandardMaterial color="#1A140F" roughness={0.7} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* ============================================================== */}
      {/* ALPINE DEER (STAGS) ON THE FOOTHILL CREST                      */}
      {/* ============================================================== */}
      {/* Stag 1: Alert Stag standing on right ridge looking at turbine */}
      <group position={[5.4, -1.25, -8.6]} rotation={[0, -0.65, 0]} scale={0.75}>
        {/* Torso */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.34, 0.38, 0.72]} />
          <meshStandardMaterial color="#3D2817" roughness={0.82} flatShading />
        </mesh>

        {/* 4 Legs */}
        {[-0.12, 0.12].map((lx) =>
          [-0.26, 0.26].map((lz) => (
            <mesh key={`leg-${lx}-${lz}`} position={[lx, 0.22, lz]}>
              <cylinderGeometry args={[0.03, 0.02, 0.44, 4]} />
              <meshStandardMaterial color="#2E1D10" roughness={0.85} flatShading />
            </mesh>
          ))
        )}

        {/* Neck & Head Group */}
        <group ref={deer1HeadRef} position={[0, 0.72, 0.32]}>
          <mesh position={[0, 0.2, 0.12]} rotation={[-0.4, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.32, 5]} />
            <meshStandardMaterial color="#3D2817" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 0.36, 0.22]}>
            <coneGeometry args={[0.1, 0.24, 5]} />
            <meshStandardMaterial color="#4A3220" roughness={0.8} flatShading />
          </mesh>

          {/* Antlers */}
          <group position={[0, 0.44, 0.18]}>
            <mesh position={[-0.08, 0.14, 0]} rotation={[0, 0, -0.35]}>
              <cylinderGeometry args={[0.012, 0.018, 0.32, 4]} />
              <meshStandardMaterial color="#D9CFC4" roughness={0.65} />
            </mesh>
            <mesh position={[0.08, 0.14, 0]} rotation={[0, 0, 0.35]}>
              <cylinderGeometry args={[0.012, 0.018, 0.32, 4]} />
              <meshStandardMaterial color="#D9CFC4" roughness={0.65} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Stag 2: Grazing Stag on left foothill ridge */}
      <group position={[-6.2, -1.45, -9.4]} rotation={[0, 0.85, 0]} scale={0.68}>
        {/* Torso */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.34, 0.38, 0.72]} />
          <meshStandardMaterial color="#382414" roughness={0.82} flatShading />
        </mesh>

        {/* Legs */}
        {[-0.12, 0.12].map((lx) =>
          [-0.26, 0.26].map((lz) => (
            <mesh key={`leg2-${lx}-${lz}`} position={[lx, 0.22, lz]}>
              <cylinderGeometry args={[0.03, 0.02, 0.44, 4]} />
              <meshStandardMaterial color="#29180C" roughness={0.85} flatShading />
            </mesh>
          ))
        )}

        {/* Grazing Neck & Head Group */}
        <group ref={deer2HeadRef} position={[0, 0.65, 0.32]}>
          <mesh position={[0, 0.12, 0.16]} rotation={[-0.7, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.32, 5]} />
            <meshStandardMaterial color="#382414" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 0.24, 0.28]} rotation={[-0.5, 0, 0]}>
            <coneGeometry args={[0.1, 0.22, 5]} />
            <meshStandardMaterial color="#442D1A" roughness={0.8} flatShading />
          </mesh>

          {/* Antlers */}
          <group position={[0, 0.3, 0.24]}>
            <mesh position={[-0.07, 0.12, 0]} rotation={[0, 0, -0.32]}>
              <cylinderGeometry args={[0.011, 0.016, 0.26, 4]} />
              <meshStandardMaterial color="#D9CFC4" roughness={0.65} />
            </mesh>
            <mesh position={[0.07, 0.12, 0]} rotation={[0, 0, 0.32]}>
              <cylinderGeometry args={[0.011, 0.016, 0.26, 4]} />
              <meshStandardMaterial color="#D9CFC4" roughness={0.65} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/**
 * Ultra-Realistic Celestial Environment (Sun & Moon) + Cinema-Grade Lighting:
 * - Radiant Golden Sun centered right in the visible mountain saddle pass (Z = -26, Y = 6.4)
 * - Multi-layered solar atmospheric bloom: inner chromosphere glow + outer solar ray corona
 * - True Lunar Surface with NASA-accurate volcanic maria & ray crater systems
 * - Sinks gracefully behind mountain summits on scroll and transitions into the luminous Moon
 */
function ScenicEnvironment({
  scrollProgress = 0,
  scrollProgressRef,
  config,
}: {
  scrollProgress?: number;
  scrollProgressRef?: React.MutableRefObject<number>;
  config: ThemeConfig;
}) {
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const moonLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const celestialGroupRef = useRef<THREE.Group>(null);
  const sunMeshRef = useRef<THREE.Mesh>(null);
  const moonMeshRef = useRef<THREE.Mesh>(null);
  const sunHaloRef = useRef<THREE.Mesh>(null);
  const sunRaysRef = useRef<THREE.Mesh>(null);
  const moonHaloRef = useRef<THREE.Mesh>(null);
  const skyColorRef = useRef(new THREE.Color());

  // Procedural cinema-grade textures
  const sunTexture = useMemo(() => getSunTexture(), []);
  const moonTexture = useMemo(() => getMoonTexture(), []);

  // Pre-allocate sky & hemisphere colors to eliminate per-frame GC allocations
  const skyDayColor = useMemo(() => new THREE.Color('#2C1D14'), []);
  const skyNightColor = useMemo(() => new THREE.Color(config.colors.skyNight || '#04060A'), [config]);
  const hemiDayColor = useMemo(() => new THREE.Color('#FFE8D6'), []);
  const hemiNightColor = useMemo(() => new THREE.Color('#94A3B8'), []);

  useFrame((state) => {
    const raw = scrollProgressRef ? scrollProgressRef.current : scrollProgress;
    const p = THREE.MathUtils.clamp(raw, 0, 1);
    const time = state.clock.getElapsedTime();

    // CELESTIAL TRAJECTORY:
    // Centered in the visible mountain saddle pass:
    // Day (p = 0): (x: 2.0, y: 6.4, z: -26.0) — radiant golden sun in clear open view above mountain pass!
    // Night (p = 1): (x: 5.2, y: 3.4, z: -26.0) — nocturnal moon sinking behind jagged mountain summits!
    const cx = THREE.MathUtils.lerp(2.0, 5.2, p);
    const cy = THREE.MathUtils.lerp(6.4, 3.4, p);
    const cz = -26.0;

    if (celestialGroupRef.current) {
      celestialGroupRef.current.position.set(cx, cy, cz);
    }

    // Blend ratio: 0.0 = Pure Sun, 1.0 = Pure Moon
    const nightBlend = THREE.MathUtils.smoothstep(p, 0.2, 0.72);

    // 1. Sun Layer Visibility & Emissive Response
    if (sunMeshRef.current) {
      const mat = sunMeshRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = 1.0 - nightBlend;
      mat.emissiveIntensity = THREE.MathUtils.lerp(5.5, 0.0, nightBlend);
      sunMeshRef.current.visible = nightBlend < 0.98;
    }

    // 2. Solar Chromosphere Halo & Anamorphic Rays
    if (sunHaloRef.current) {
      const mat = sunHaloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(0.55, 0.0, nightBlend);
      const pulse = 1.0 + Math.sin(time * 1.8) * 0.04;
      sunHaloRef.current.scale.set(pulse, pulse, pulse);
      sunHaloRef.current.visible = nightBlend < 0.95;
    }

    if (sunRaysRef.current) {
      const mat = sunRaysRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(0.38, 0.0, nightBlend);
      sunRaysRef.current.rotation.z = time * 0.04;
      const rayPulse = 1.0 + Math.sin(time * 2.5) * 0.06;
      sunRaysRef.current.scale.set(rayPulse, rayPulse, 1);
      sunRaysRef.current.visible = nightBlend < 0.92;
    }

    // 3. Moon Layer Visibility & Terminator Response
    if (moonMeshRef.current) {
      const mat = moonMeshRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = nightBlend;
      moonMeshRef.current.visible = nightBlend > 0.02;
      moonMeshRef.current.rotation.y = -0.4 + p * 0.3;
    }

    if (moonHaloRef.current) {
      const mat = moonHaloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(0.0, 0.42, nightBlend);
      const moonPulse = 1.0 + Math.sin(time * 1.2) * 0.03;
      moonHaloRef.current.scale.set(moonPulse, moonPulse, moonPulse);
      moonHaloRef.current.visible = nightBlend > 0.15;
    }

    // 4. Directional Lights streaming from Sun/Moon towards turbine
    if (sunLightRef.current) {
      sunLightRef.current.position.set(cx + 6, cy + 8, cz + 18);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(3.8, 0.0, nightBlend);
    }

    if (moonLightRef.current) {
      moonLightRef.current.position.set(cx - 5, cy + 6, cz + 16);
      moonLightRef.current.intensity = THREE.MathUtils.lerp(0.0, 2.6, nightBlend);
    }

    // 5. Dynamic Sky Atmospheric Background
    skyColorRef.current.lerpColors(skyDayColor, skyNightColor, nightBlend);
    state.scene.background = skyColorRef.current;

    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerpColors(
        hemiDayColor,
        hemiNightColor,
        nightBlend
      );
      hemiLightRef.current.groundColor.copy(skyColorRef.current);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(1.3, 0.75, nightBlend);
    }
  });

  return (
    <group>
      {/* High-Definition Directional Sun Light (Warm Golden Daylight) */}
      <directionalLight
        ref={sunLightRef}
        castShadow
        intensity={3.8}
        color="#FFF5EA"
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0001}
      />

      {/* High-Definition Directional Moon Light (Cool Nocturnal Silver) */}
      <directionalLight
        ref={moonLightRef}
        intensity={0.0}
        color="#BAE6FD"
      />

      {/* Atmospheric Ambient Hemisphere Light */}
      <hemisphereLight ref={hemiLightRef} intensity={1.3} />

      {/* ============================================================== */}
      {/* RADIANT CELESTIAL GROUP: SUN & MOON (Centered at Z = -26)       */}
      {/* ============================================================== */}
      <group ref={celestialGroupRef} position={[2.0, 6.4, -26]}>
        {/* --- 1. PHOTOREALISTIC SUN --- */}
        {/* Core Sun Photosphere (r = 2.4) */}
        <mesh ref={sunMeshRef}>
          <sphereGeometry args={[2.4, 48, 48]} />
          <meshStandardMaterial
            map={sunTexture || undefined}
            emissiveMap={sunTexture || undefined}
            color="#FFF4D4"
            emissive="#FFB800"
            emissiveIntensity={5.5}
            roughness={0.2}
            metalness={0.05}
            transparent
            fog={false}
          />
        </mesh>

        {/* Solar Chromosphere Inner Glow Halo (r = 3.6) */}
        <mesh ref={sunHaloRef}>
          <sphereGeometry args={[3.6, 32, 32]} />
          <meshBasicMaterial
            color="#FF9E0B"
            transparent
            opacity={0.55}
            side={THREE.BackSide}
            fog={false}
          />
        </mesh>

        {/* Outer Anamorphic Corona & Solar Rays Flare (r = 6.8) */}
        <mesh ref={sunRaysRef}>
          <ringGeometry args={[2.5, 6.8, 36]} />
          <meshBasicMaterial
            color="#F59E0B"
            transparent
            opacity={0.38}
            side={THREE.DoubleSide}
            fog={false}
          />
        </mesh>

        {/* --- 2. PHOTOREALISTIC MOON --- */}
        {/* Lunar Sphere with NASA Maria & Ray Craters */}
        <mesh ref={moonMeshRef} visible={false}>
          <sphereGeometry args={[2.4, 48, 48]} />
          <meshStandardMaterial
            map={moonTexture || undefined}
            roughness={0.88}
            metalness={0.06}
            transparent
            opacity={0.0}
            fog={false}
          />
        </mesh>

        {/* Silvery Lunar Atmospheric Halo */}
        <mesh ref={moonHaloRef} visible={false}>
          <sphereGeometry args={[3.8, 32, 32]} />
          <meshBasicMaterial
            color="#93C5FD"
            transparent
            opacity={0.0}
            side={THREE.BackSide}
            fog={false}
          />
        </mesh>
      </group>

      {/* ============================================================== */}
      {/* 3D SCULPTED ALPINE MOUNTAIN MASSIFS (In front of Sun/Moon)     */}
      {/* ============================================================== */}
      <SculptedAlpineTerrain />

      {/* ============================================================== */}
      {/* LIVING 3D CONIFER PINE FORESTS ON FOOTHILL RIDGES             */}
      {/* ============================================================== */}
      <AlpineForest />

      {/* ============================================================== */}
      {/* LIVING WILDLIFE: SOARING EAGLES & GRAZING ALPINE DEER          */}
      {/* ============================================================== */}
      <AlpineWildlife />
    </group>
  );
}

/**
 * Aerodynamic Wind Flow Mechanism:
 * - Fluid streamtube inflow lines that expand and accelerate through rotor swept disk
 * - Trailing helical wake vortex streaks behind the rotor
 */
function AerodynamicWindMechanism({
  scrollProgress = 0,
  scrollProgressRef,
  config,
}: {
  scrollProgress?: number;
  scrollProgressRef?: React.MutableRefObject<number>;
  config: ThemeConfig;
}) {
  const count = 64;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const wakeRef = useRef<THREE.InstancedMesh>(null);

  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.5 + (i % 8) * 0.55;
      arr.push({
        baseX: Math.cos(angle) * radius,
        baseY: 2.8 + Math.sin(angle) * radius,
        z: (Math.random() - 0.5) * 22,
        speed: 0.13 + Math.random() * 0.09,
        length: 1.4 + Math.random() * 1.8,
        radialOffset: radius,
        swirlPhase: Math.random() * Math.PI * 2,
        turbulencePhase: Math.random() * 10,
      });
    }
    return arr;
  }, []);

  const tipVortices = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 30; i++) {
      arr.push({
        angle: (i / 30) * Math.PI * 2,
        z: -0.8 - i * 0.32,
        speed: 0.15,
        bladeIndex: i % 3,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const dt = Math.min(delta, 0.05);
    const raw = scrollProgressRef ? scrollProgressRef.current : scrollProgress;
    const pScroll = THREE.MathUtils.clamp(raw, 0, 1);
    const speedBoost = 1.0 + (1 - Math.abs(pScroll - 0.5) * 1.5) * 0.4;
    const time = state.clock.getElapsedTime();

    particles.forEach((p, i) => {
      p.z += p.speed * speedBoost * dt * 68;
      if (p.z > 10) p.z = -12;

      let currentX = p.baseX;
      let currentY = p.baseY;
      const turbulence = Math.sin(time * 3 + p.turbulencePhase) * 0.04;

      if (p.z > 0 && p.z < 3.5) {
        const expansion = 1.0 + Math.sin((p.z / 3.5) * Math.PI) * 0.22;
        currentX = p.baseX * expansion + turbulence;
        currentY = 2.8 + (p.baseY - 2.8) * expansion + turbulence;
      } else if (p.z <= 0) {
        const swirlAngle = p.z * 0.18 + p.swirlPhase;
        const dist = Math.hypot(p.baseX, p.baseY - 2.8);
        const wakeDrift = Math.abs(p.z) * 0.035;
        currentX = Math.cos(swirlAngle) * dist * 0.92 + wakeDrift + turbulence;
        currentY = 2.8 + Math.sin(swirlAngle) * dist * 0.92 + turbulence;
      }

      dummy.position.set(currentX, currentY, p.z);
      dummy.scale.set(0.016, 0.016, p.length);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;

    if (wakeRef.current) {
      tipVortices.forEach((v, i) => {
        v.z -= dt * 4.6 * speedBoost;
        if (v.z < -10) v.z = 1.2;

        const spiralRadius = 3.85 - Math.abs(v.z) * 0.07;
        const currentAngle = v.angle + v.z * 0.65;
        const vx = Math.cos(currentAngle) * spiralRadius;
        const vy = 2.8 + Math.sin(currentAngle) * spiralRadius;

        dummy.position.set(vx, vy, v.z);
        dummy.scale.set(0.024, 0.024, 0.72);
        dummy.updateMatrix();
        wakeRef.current!.setMatrixAt(i, dummy.matrix);
      });
      wakeRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Primary Aerodynamic Inflow Streamlines */}
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          color={config.colors.primary}
          transparent
          opacity={0.34}
        />
      </instancedMesh>

      {/* Trailing Helical Rotor Wake Vortex Streaks */}
      <instancedMesh ref={wakeRef} args={[undefined, undefined, 30]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial
          color={config.colors.secondary}
          transparent
          opacity={0.28}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Organic 3D Uneven Ground Landscape & Alpine Steppe Vegetation:
 * - High-resolution ground terrain mesh (90x90 segments) with smooth normals
 * - Photorealistic seamless alpine soil, gravel scree, and dark loam texture mapping
 * - Dynamic 3D instanced alpine grass tufts swaying naturally in the wind stream
 * - Natural crystalline granite boulders with geological rock strata
 * - Engineered octagonal concrete turbine foundation plinth with anchor tension studs
 */
function UnevenGroundLandscape({ primaryColor = '#FFB800' }: { primaryColor?: string }) {
  const soilTexture = useMemo(() => getSoilTexture(), []);
  const rockTexture = useMemo(() => getAlpineRockTexture(), []);

  const groundGeometry = useMemo(() => {
    const width = 90;
    const depth = 90;
    const segs = 90;
    const geom = new THREE.PlaneGeometry(width, depth, segs, segs);
    geom.rotateX(-Math.PI / 2); // Lay horizontal in XZ plane

    const pos = geom.attributes.position;
    const colors: number[] = [];

    const mossDark = new THREE.Color('#0E1510');
    const turfLoam = new THREE.Color('#162019');
    const rockySlate = new THREE.Color('#222C38');
    const granitePale = new THREE.Color('#3A4656');
    const tempColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      const r = Math.hypot(x, z);
      // Smooth falloff to keep turbine foundation base level at r < 2.0
      const radialFactor = Math.min(1, Math.max(0, (r - 2.0) / 4.0));

      // Multi-octave organic terrain height formula
      const undulation =
        Math.sin(x * 0.13 + z * 0.08) * 0.42 +
        Math.cos(x * 0.065 - z * 0.12 + 0.8) * 0.32 +
        Math.sin(x * 0.28 + 1.2) * Math.cos(z * 0.24) * 0.18 +
        Math.sin((x + z) * 0.42) * 0.09;

      const baseElevation = -2.62;
      const elevation = baseElevation + undulation * radialFactor;
      pos.setY(i, elevation);

      // Vertex color blending based on elevation & slope
      if (r < 2.2) {
        tempColor.copy(rockySlate);
      } else {
        const heightRel = undulation;
        if (heightRel > 0.22) {
          const f = Math.min(1, (heightRel - 0.22) / 0.58);
          tempColor.lerpColors(rockySlate, granitePale, f);
        } else if (heightRel < -0.12) {
          tempColor.copy(mossDark);
        } else {
          const f = (heightRel + 0.12) / 0.34;
          tempColor.lerpColors(mossDark, turfLoam, f);
        }
      }

      colors.push(tempColor.r, tempColor.g, tempColor.b);
    }

    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Granite boulders scattered across slopes (seeded coordinates)
  const boulders = useMemo(() => {
    const list: {
      x: number;
      y: number;
      z: number;
      scale: [number, number, number];
      rot: [number, number, number];
    }[] = [];
    const coords = [
      [-4.5, -2.55, 3.2, 0.45, 0.32, 0.42],
      [-6.2, -2.48, -2.8, 0.65, 0.48, 0.58],
      [5.8, -2.52, 4.5, 0.52, 0.38, 0.46],
      [7.4, -2.42, -3.5, 0.72, 0.55, 0.68],
      [-8.5, -2.35, 6.2, 0.82, 0.62, 0.74],
      [9.2, -2.38, 7.5, 0.78, 0.58, 0.72],
      [-3.2, -2.58, -5.8, 0.38, 0.28, 0.35],
      [4.2, -2.54, -6.4, 0.48, 0.36, 0.44],
      [-10.5, -2.25, -7.2, 0.95, 0.72, 0.88],
      [11.2, -2.28, -8.4, 0.92, 0.68, 0.85],
    ];

    coords.forEach(([x, y, z, sx, sy, sz], idx) => {
      list.push({
        x,
        y,
        z,
        scale: [sx, sy, sz],
        rot: [idx * 0.7, idx * 1.1, idx * 0.4],
      });
    });
    return list;
  }, []);

  // 3D Alpine Steppe Grass Tufts Scatter (140 instanced blades)
  const grassCount = 140;
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const grassData = useMemo(() => {
    const arr = [];
    let seed = 441;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    for (let i = 0; i < grassCount; i++) {
      const gx = (rnd() - 0.5) * 26;
      const gz = -4.5 + rnd() * 11.5;
      const r = Math.hypot(gx, gz);
      if (r < 1.9) continue; // Keep foundation plinth clear

      // Approximate terrain height
      const undulation =
        Math.sin(gx * 0.13 + gz * 0.08) * 0.42 +
        Math.cos(gx * 0.065 - gz * 0.12 + 0.8) * 0.32;
      const gy = -2.62 + undulation;

      arr.push({
        x: gx,
        y: gy,
        z: gz,
        scale: 0.65 + rnd() * 0.55,
        phase: rnd() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!grassRef.current) return;
    const time = state.clock.getElapsedTime();

    grassData.forEach((g, i) => {
      const windSway = Math.sin(time * 3.4 + g.phase) * 0.12;
      dummy.position.set(g.x, g.y + 0.14 * g.scale, g.z);
      dummy.scale.set(g.scale, g.scale, g.scale);
      dummy.rotation.set(windSway, g.phase, windSway * 0.6);
      dummy.updateMatrix();
      grassRef.current!.setMatrixAt(i, dummy.matrix);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Sculpted Organic Ground Terrain (Clean, natural, NO TV static noise) */}
      <mesh geometry={groundGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.9}
          metalness={0.08}
        />
      </mesh>

      {/* Instanced 3D Alpine Grass Tufts Swaying in Wind */}
      <instancedMesh
        ref={grassRef}
        args={[undefined, undefined, grassCount]}
        receiveShadow
      >
        <coneGeometry args={[0.04, 0.32, 4]} />
        <meshStandardMaterial
          color="#1D3622"
          roughness={0.82}
          metalness={0.06}
        />
      </instancedMesh>

      {/* Granite Mountain Boulders */}
      {boulders.map((b, idx) => (
        <mesh
          key={idx}
          position={[b.x, b.y, b.z]}
          scale={b.scale}
          rotation={b.rot}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#283544"
            roughness={0.86}
            metalness={0.12}
          />
        </mesh>
      ))}

      {/* ============================================================== */}
      {/* ENGINEERED TURBINE FOUNDATION PLINTH (Concrete Base Collar)    */}
      {/* ============================================================== */}
      <group position={[0, -2.62, 0]}>
        {/* Compacted Gravel Base Ring */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <cylinderGeometry args={[2.0, 2.3, 0.06, 16]} />
          <meshStandardMaterial color="#1C222B" roughness={0.95} metalness={0.1} />
        </mesh>

        {/* Reinforced Octagonal Concrete Pedestal Foundation */}
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.32, 1.48, 0.22, 8]} />
          <meshStandardMaterial color="#374151" roughness={0.85} metalness={0.15} />
        </mesh>

        {/* Anchor Bolt Tensioning Flange Ring */}
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[1.08, 1.12, 0.04, 32]} />
          <meshStandardMaterial color="#4B5563" roughness={0.6} metalness={0.6} />
        </mesh>

        {/* 24x Heavy-Duty Steel Foundation Studs / Nuts */}
        <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.96, 0.022, 8, 32]} />
          <meshStandardMaterial color="#9CA3AF" roughness={0.3} metalness={0.85} />
        </mesh>

        {/* Auxiliary Ground Transformer Substation Pad */}
        <group position={[1.85, 0.15, -0.6]} rotation={[0, -0.3, 0]}>
          {/* Concrete Base */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.75, 0.12, 0.65]} />
            <meshStandardMaterial color="#374151" roughness={0.85} metalness={0.15} />
          </mesh>
          {/* Weatherproof Steel Transformer Enclosure */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.55, 0.42, 0.45]} />
            <meshStandardMaterial color="#1F2937" roughness={0.5} metalness={0.65} />
          </mesh>
          {/* High Voltage Warning Band */}
          <mesh position={[0, 0.38, 0.23]}>
            <planeGeometry args={[0.22, 0.07]} />
            <meshBasicMaterial color={primaryColor} />
          </mesh>
          {/* Cooling Fins on Side */}
          {[-0.14, 0, 0.14].map((ox, i) => (
            <mesh key={i} position={[ox, 0.26, -0.23]}>
              <boxGeometry args={[0.025, 0.32, 0.04]} />
              <meshStandardMaterial color="#111827" metalness={0.8} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

export default function TurbineScrollExperience({ scrollProgress = 0, scrollProgressRef }: Props) {
  const { config } = useTheme();

  return (
    <div className="relative h-full w-full pointer-events-none">
      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }}
        dpr={[1, 1.5]}
        camera={{ position: [3.5, 3.0, 13.5], fov: 32 }}
        gl={{
          powerPreference: 'high-performance',
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        {/* Dynamic Sky Background (controlled by ScenicEnvironment) */}
        <color attach="background" args={[config.colors.skyDay || '#141A24']} />

        {/* Atmospheric Aerial Height Fog (Creates true photographic depth perspective) */}
        <fogExp2 attach="fog" args={[config.colors.skyDay || '#141A24', 0.012]} />

        {/* Ultra-Realistic Scenic Mountains & Sun-to-Moon Celestial Lighting */}
        <ScenicEnvironment
          scrollProgress={scrollProgress}
          scrollProgressRef={scrollProgressRef}
          config={config}
        />

        {/* Dynamic Theme Rim Light */}
        <directionalLight position={[-7, 5, -5]} intensity={2.0} color={config.colors.rimLight} />

        {/* Camera glide controller (Close framing restored) */}
        <CameraRig scrollProgress={scrollProgress} scrollProgressRef={scrollProgressRef} />

        {/* Starry Night Sky */}
        <Stars radius={60} depth={45} count={700} factor={3.8} saturation={0.6} fade speed={0.4} />

        {/* Photorealistic Sculpted Uneven Ground Landscape & Alpine Grass */}
        <UnevenGroundLandscape primaryColor={config.colors.primary} />

        {/* Fluid Mechanics Streamtube & Rotor Wake */}
        <AerodynamicWindMechanism
          scrollProgress={scrollProgress}
          scrollProgressRef={scrollProgressRef}
          config={config}
        />

        {/* Exploded CAD Turbine Twin */}
        <Suspense fallback={null}>
          <TurbineExplodedModel
            scrollProgress={scrollProgress}
            scrollProgressRef={scrollProgressRef}
            primaryColor={config.colors.primary}
            accentColor={config.colors.accent}
            secondaryColor={config.colors.secondary}
          />
        </Suspense>

        <ContactShadows
          position={[0, -2.6, 0]}
          opacity={0.65}
          scale={15}
          blur={2.0}
          far={9}
          frames={1}
        />
      </Canvas>
    </div>
  );
}
