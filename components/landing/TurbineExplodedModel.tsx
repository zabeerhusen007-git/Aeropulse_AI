'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ExplodedTurbineProps {
  scrollProgress?: number; // 0.0 to 1.0
  scrollProgressRef?: React.MutableRefObject<number>;
  primaryColor?: string;
  accentColor?: string;
  secondaryColor?: string;
}

/**
 * Premium Industrial Wind Turbine CAD Model & Exploded Digital Twin:
 * - High-fidelity mechanical engineering components:
 *   * Segmented tubular tower with bolted circumferential flange rings and base access door
 *   * 4-motor active yaw drive slew ring with subtle active yaw hunting
 *   * Dual spherical roller main bearing housings & forged alloy low-speed shaft
 *   * Planetary epicyclic gearbox with planet carrier, dual hydraulic torque arm dampers & lube manifold
 *   * High-speed ventilated disc brake with dual Brembo-style hydraulic calipers spinning at 82x gear ratio
 *   * Permanent Magnet Synchronous Generator (PMSG) with ribbed stator & high-voltage junction box
 *   * Rear radiator heat exchanger with dual spinning cooling fans
 *   * Meteorological anemometer mast with synchronized double-pulse aviation obstruction strobe
 *   * Blade root pitch slew bearing rings with electric pitch drive servomotors
 *   * Dynamic blade feathering pitch rotation & aerodynamic flapwise aero-elastic blade tip deflection
 * - Frame-rate independent 60-120fps performance using pre-allocated geometry & zero-garbage render loop
 */
export default function TurbineExplodedModel({
  scrollProgress = 0,
  scrollProgressRef,
  primaryColor = '#FFB800',
  accentColor = '#F59E0B',
  secondaryColor = '#84CC16',
}: ExplodedTurbineProps) {
  // Assembly component groups
  const yawAssemblyRef = useRef<THREE.Group>(null);
  const rotorRef = useRef<THREE.Group>(null);
  const hubRef = useRef<THREE.Group>(null);
  const nacelleTopRef = useRef<THREE.Group>(null);
  const nacelleBottomRef = useRef<THREE.Group>(null);
  const mainShaftRef = useRef<THREE.Group>(null);
  const gearboxRef = useRef<THREE.Group>(null);
  const highSpeedBrakeRef = useRef<THREE.Group>(null);
  const generatorRef = useRef<THREE.Group>(null);
  const coolingRef = useRef<THREE.Group>(null);
  const coolingFansRef = useRef<THREE.Group>(null);
  const strobeBeaconRef = useRef<THREE.Mesh>(null);
  const strobeLightRef = useRef<THREE.PointLight>(null);
  const yawRef = useRef<THREE.Group>(null);
  const annotationsRef = useRef<THREE.Group>(null);

  // Individual blade refs for radial detachment and pitch rotation
  const blade0Ref = useRef<THREE.Group>(null);
  const blade1Ref = useRef<THREE.Group>(null);
  const blade2Ref = useRef<THREE.Group>(null);

  // Blade aero-elastic flex tip refs
  const bladeFlex0Ref = useRef<THREE.Group>(null);
  const bladeFlex1Ref = useRef<THREE.Group>(null);
  const bladeFlex2Ref = useRef<THREE.Group>(null);

  const angleRef = useRef(0);
  const highSpeedAngleRef = useRef(0);
  const explosionRef = useRef(0);

  // Reusable aerodynamic carbon-composite blade airfoil geometry (Seamless, sleek & continuous)
  const bladeGeometry = useMemo(() => {
    const s = new THREE.Shape();
    // Continuous, sleek, aerodynamic utility-scale blade airfoil (Root Y=0.0 -> Tip Y=5.25)
    s.moveTo(-0.10, 0.0);
    s.lineTo(0.10, 0.0);
    s.lineTo(0.14, 0.35);
    s.lineTo(0.28, 0.9);
    s.lineTo(0.36, 1.4);
    s.lineTo(0.31, 2.4);
    s.lineTo(0.23, 3.5);
    s.lineTo(0.15, 4.4);
    s.lineTo(0.08, 5.0);
    s.lineTo(0.02, 5.25);
    s.lineTo(-0.02, 5.25);
    s.lineTo(-0.06, 4.8);
    s.lineTo(-0.11, 3.8);
    s.lineTo(-0.16, 2.6);
    s.lineTo(-0.18, 1.5);
    s.lineTo(-0.15, 0.8);
    s.lineTo(-0.12, 0.35);
    s.lineTo(-0.10, 0.0);
    s.closePath();

    return new THREE.ExtrudeGeometry(s, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.02,
      bevelThickness: 0.025,
    });
  }, []);

  // Frame-rate independent physics & mechanical animation tick
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const rawProgress = scrollProgressRef ? scrollProgressRef.current : scrollProgress;
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    const time = state.clock.getElapsedTime();

    // Compute target explosion amount along a smooth curve
    let targetExplosion = 0;
    if (p >= 0.14 && p < 0.48) {
      targetExplosion = THREE.MathUtils.smoothstep(p, 0.14, 0.46);
    } else if (p >= 0.48 && p <= 0.68) {
      targetExplosion = 1.0;
    } else if (p > 0.68 && p <= 0.88) {
      targetExplosion = 1.0 - THREE.MathUtils.smoothstep(p, 0.68, 0.88);
    }

    // Smooth spring momentum damping
    explosionRef.current = THREE.MathUtils.damp(
      explosionRef.current,
      targetExplosion,
      6.5,
      dt
    );
    const e = explosionRef.current;

    // 1. Continuous Low-Speed Rotor Rotation (~12-15 RPM scale)
    const spinSpeed = 0.55 * (1.0 - e * 0.65);
    angleRef.current += dt * spinSpeed;
    if (rotorRef.current) {
      rotorRef.current.rotation.z = angleRef.current;
    }

    // 2. High-Speed Shaft & Ventilated Brake Disc: Spins at 82x gear ratio!
    const gearRatio = 82;
    highSpeedAngleRef.current += dt * spinSpeed * gearRatio;
    if (highSpeedBrakeRef.current) {
      highSpeedBrakeRef.current.rotation.z = highSpeedAngleRef.current;
    }

    // 3. Continuous Rear Radiator Cooling Fans Rotation
    if (coolingFansRef.current) {
      coolingFansRef.current.rotation.z += dt * 14.0;
    }

    // 4. Hub forward translation along +Z shaft axis
    if (hubRef.current) {
      hubRef.current.position.z = 1.45 + e * 2.8;
    }

    // 5. Blades radial & forward detachment + Dynamic Pitch feathering & Aero-elastic tip flex
    const bladeRefs = [blade0Ref, blade1Ref, blade2Ref];
    const flexRefs = [bladeFlex0Ref, bladeFlex1Ref, bladeFlex2Ref];

    bladeRefs.forEach((bRef, idx) => {
      if (bRef.current) {
        const baseAngle = idx * ((Math.PI * 2) / 3);
        const radialOffset = e * 1.85;
        const axialOffset = e * 0.85;
        const dirX = Math.cos(baseAngle + Math.PI / 2);
        const dirY = Math.sin(baseAngle + Math.PI / 2);
        bRef.current.position.set(dirX * radialOffset, dirY * radialOffset, axialOffset);

        // Blade pitch rotation (feathering angle increases when exploded or high wind)
        const pitchAngle = THREE.MathUtils.lerp(0.04, 0.42, e);
        bRef.current.rotation.y = pitchAngle;
      }

      // Aero-elastic blade flex: blade tips flap gently in the aerodynamic wind stream
      if (flexRefs[idx]?.current) {
        const flapFlex = Math.sin(time * 3.2 + idx * 2.09) * 0.06 - 0.04;
        flexRefs[idx]!.current.position.z = flapFlex;
      }
    });

    // 6. Upper Nacelle casing lifts upward and tilts
    if (nacelleTopRef.current) {
      nacelleTopRef.current.position.y = 5.65 + e * 1.6;
      nacelleTopRef.current.rotation.x = e * 0.12;
    }

    // 7. Lower Nacelle chassis lowers slightly
    if (nacelleBottomRef.current) {
      nacelleBottomRef.current.position.y = 5.25 - e * 0.75;
    }

    // 8. Main Low-Speed Shaft & Bearings float forward
    if (mainShaftRef.current) {
      mainShaftRef.current.position.z = 0.85 + e * 1.25;
    }

    // 9. Planetary Gearbox elevates
    if (gearboxRef.current) {
      gearboxRef.current.position.y = 5.48 + e * 0.45;
    }

    // 10. PMSG Generator shifts backward
    if (generatorRef.current) {
      generatorRef.current.position.z = -0.65 - e * 1.4;
    }

    // 11. Cooling radiators and rear mast drift backward
    if (coolingRef.current) {
      coolingRef.current.position.z = -1.45 - e * 2.3;
    }

    // 12. Yaw Drive Ring & motors step downward
    if (yawRef.current) {
      yawRef.current.position.y = 5.0 - e * 0.55;
    }

    // 13. Active Yaw Hunting (Subtle real-world micro-adjustments ±0.6 deg tracking wind)
    if (yawAssemblyRef.current) {
      yawAssemblyRef.current.rotation.y = Math.sin(time * 0.35) * 0.012;
    }

    // 14. Synchronized Aviation Obstruction Strobe (Twin-pulse flash every 1.6 seconds)
    const strobeCycle = time % 1.6;
    const isFlash =
      (strobeCycle > 0.0 && strobeCycle < 0.07) ||
      (strobeCycle > 0.16 && strobeCycle < 0.23);

    if (strobeBeaconRef.current) {
      const mat = strobeBeaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isFlash ? 9.0 : 0.25;
    }
    if (strobeLightRef.current) {
      strobeLightRef.current.intensity = isFlash ? 4.5 : 0.0;
    }

    // 15. 3D holographic indicator rings scale based on explosion
    if (annotationsRef.current) {
      annotationsRef.current.visible = e > 0.35;
      const s = THREE.MathUtils.smoothstep(e, 0.35, 0.65);
      annotationsRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[0, -2.6, 0]}>
      {/* ============================================================== */}
      {/* 1. STRUCTURAL TUBULAR TOWER ASSEMBLY & DETAILS                 */}
      {/* ============================================================== */}
      <group>
        {/* Monopile base collar in dark basalt structural steel */}
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[0.78, 0.95, 0.3, 36]} />
          <meshStandardMaterial color="#1E222A" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* Foundation Joint Ring Flange with industrial fasteners */}
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.62, 0.66, 0.08, 36]} />
          <meshStandardMaterial color="#556170" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Tapered Steel Tubular Tower Column Section 1 (Bottom Can) */}
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.58, 1.45, 36]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.32} roughness={0.48} />
        </mesh>

        {/* Circumferential Flange Joint 1 */}
        <mesh position={[0, 1.8, 0]}>
          <cylinderGeometry args={[0.51, 0.51, 0.05, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Tapered Steel Tubular Tower Column Section 2 (Mid Can) */}
        <mesh position={[0, 2.65, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.49, 1.65, 36]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.32} roughness={0.48} />
        </mesh>

        {/* Circumferential Flange Joint 2 */}
        <mesh position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.39, 0.39, 0.05, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Tapered Steel Tubular Tower Column Section 3 (Top Can) */}
        <mesh position={[0, 4.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.37, 1.45, 36]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.32} roughness={0.48} />
        </mesh>

        {/* Upper Tower Column Structural Flange Joint */}
        <mesh position={[0, 4.88, 0]}>
          <cylinderGeometry args={[0.262, 0.27, 0.12, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.25} />
        </mesh>

        {/* Upper Tower Top Ring / Yaw Bed Flange */}
        <mesh position={[0, 5.08, 0]}>
          <cylinderGeometry args={[0.28, 0.27, 0.08, 36]} />
          <meshStandardMaterial color="#374151" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* ============================================================== */}
        {/* TOWER BASE HARDWARE: ACCESS DOOR, LOCKSET & HAZARD SIGN        */}
        {/* ============================================================== */}
        <group position={[0, 0.72, 0.54]} rotation={[0, 0, 0]}>
          {/* Steel Door Frame */}
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.64, 0.05]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Weatherproof Door Panel */}
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.22, 0.58, 0.02]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Overhanging Rain Hood / Drip Sill */}
          <mesh position={[0, 0.34, 0.04]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.3, 0.03, 0.08]} />
            <meshStandardMaterial color="#475569" metalness={0.8} />
          </mesh>
          {/* Keypad / Door Handle */}
          <mesh position={[0.07, 0, 0.035]}>
            <boxGeometry args={[0.02, 0.06, 0.02]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} />
          </mesh>
          {/* High Voltage Safety Placard */}
          <mesh position={[-0.03, 0.12, 0.032]}>
            <planeGeometry args={[0.08, 0.08]} />
            <meshBasicMaterial color={primaryColor} />
          </mesh>
        </group>
      </group>

      {/* ============================================================== */}
      {/* 2. ACTIVE YAW BEARING ASSEMBLY & DRIVE MOTORS (Hunting Enabled) */}
      {/* ============================================================== */}
      <group ref={yawAssemblyRef}>
        <group ref={yawRef} position={[0, 5.0, 0]}>
          {/* Heavy Yaw Slew Bearing Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.34, 0.045, 12, 36]} />
            <meshStandardMaterial color="#9CA3AF" metalness={0.85} roughness={0.25} />
          </mesh>

          {/* Slew Bearing Internal Gear Teeth Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.07, 36, 1, true]} />
            <meshStandardMaterial color="#4B5563" metalness={0.9} roughness={0.2} wireframe />
          </mesh>

          {/* 4x Electric Yaw Drive Motors with Molten Pinions */}
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((yawAng, idx) => {
            const x = Math.cos(yawAng) * 0.32;
            const z = Math.sin(yawAng) * 0.32;
            return (
              <group key={idx} position={[x, 0.12, z]}>
                {/* Motor Body */}
                <mesh>
                  <cylinderGeometry args={[0.045, 0.045, 0.22, 12]} />
                  <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} />
                </mesh>
                {/* Planetary Reduction Gearbox Collar */}
                <mesh position={[0, 0.07, 0]}>
                  <cylinderGeometry args={[0.052, 0.052, 0.06, 12]} />
                  <meshStandardMaterial color="#475569" metalness={0.8} />
                </mesh>
                {/* Drive Pinion engaging bull gear */}
                <mesh position={[0, 0.14, 0]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.06, 12]} />
                  <meshStandardMaterial color={accentColor} metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* ============================================================== */}
        {/* 3. STRUCTURAL CAST STEEL BEDPLATE CHASSIS                      */}
        {/* ============================================================== */}
        <group position={[0, 5.24, 0]}>
          {/* Main Bedplate Frame */}
          <mesh position={[0, 0, -0.1]} castShadow>
            <boxGeometry args={[0.72, 0.14, 1.85]} />
            <meshStandardMaterial color="#1E222B" metalness={0.65} roughness={0.45} />
          </mesh>
          {/* Bedplate Structural Stiffening Webs (Side Flanges) */}
          {[-0.37, 0.37].map((sx, i) => (
            <mesh key={i} position={[sx, 0.08, -0.1]}>
              <boxGeometry args={[0.04, 0.16, 1.8]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* ============================================================== */}
        {/* 4. MAIN LOW-SPEED ROTOR SHAFT & DUAL SPHERICAL BEARINGS        */}
        {/* ============================================================== */}
        <group ref={mainShaftRef} position={[0, 5.48, 0.85]}>
          {/* Heavy Forged Alloy Low-Speed Shaft (34CrNiMo6) */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.15, 0.98, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.18} />
          </mesh>

          {/* Front Main Spherical Roller Bearing Housing (Cast Iron) */}
          <mesh position={[0, 0, 0.2]}>
            <boxGeometry args={[0.48, 0.44, 0.22]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Front Bearing Cap Fasteners */}
          <mesh position={[0, 0.22, 0.2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.05, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Rear Thrust Bearing Housing */}
          <mesh position={[0, 0, -0.24]}>
            <boxGeometry args={[0.42, 0.38, 0.2]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
          </mesh>

          {/* Rotor Lock Disc / Low-Speed Coupling Flange */}
          <mesh position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.06, 24]} />
            <meshStandardMaterial color={primaryColor} metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* ============================================================== */}
        {/* 5. MULTI-STAGE EPICYCLIC PLANETARY GEARBOX & HYDRAULIC TORQUE ARMS */}
        {/* ============================================================== */}
        <group ref={gearboxRef} position={[0, 5.48, 0.12]}>
          {/* Ribbed Cast Gearbox Main Casing */}
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.6, 0.68]} />
            <meshStandardMaterial color="#2B323D" metalness={0.7} roughness={0.35} />
          </mesh>

          {/* Front Planetary Stage Carrier Ring */}
          <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.08, 24]} />
            <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* 3x Visible Planetary Pinion Pins on Carrier */}
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((pinAng, i) => (
            <mesh
              key={i}
              position={[Math.cos(pinAng) * 0.13, Math.sin(pinAng) * 0.13, 0.39]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.04, 0.04, 0.06, 16]} />
              <meshStandardMaterial color={primaryColor} metalness={0.95} roughness={0.15} />
            </mesh>
          ))}

          {/* Structural Stiffening Ribs across casing */}
          {[-0.18, 0, 0.18].map((rz, i) => (
            <mesh key={i} position={[0, 0.31, rz]}>
              <boxGeometry args={[0.52, 0.04, 0.03]} />
              <meshStandardMaterial color="#475569" metalness={0.7} />
            </mesh>
          ))}

          {/* DUAL HYDRAULIC TORQUE ARMS (Left & Right Shock Dampers to Bedplate) */}
          {[-1, 1].map((side, i) => (
            <group key={i} position={[side * 0.38, -0.12, 0]}>
              {/* Cast Steel Torque Arm */}
              <mesh rotation={[0, 0, side * 0.35]}>
                <boxGeometry args={[0.16, 0.28, 0.18]} />
                <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.25} />
              </mesh>
              {/* Elastomer Shock Absorber Bushing */}
              <mesh position={[side * 0.06, -0.16, 0]}>
                <cylinderGeometry args={[0.06, 0.06, 0.12, 16]} />
                <meshStandardMaterial color="#0F172A" roughness={0.9} />
              </mesh>
              {/* Hydraulic Fluid Reservoir Hose */}
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.22, 8]} />
                <meshStandardMaterial color={accentColor} metalness={0.6} />
              </mesh>
            </group>
          ))}

          {/* Lube Oil Filtration Canister & Scavenger Pump Unit */}
          <group position={[0.26, 0.18, -0.15]}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.055, 0.24, 16]} />
              <meshStandardMaterial color="#047857" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <cylinderGeometry args={[0.065, 0.065, 0.04, 16]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.85} />
            </mesh>
          </group>

          {/* High-Speed Gearbox Output Collar */}
          <mesh position={[0, 0, -0.36]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.08, 20]} />
            <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* ============================================================== */}
          {/* HIGH-SPEED SHAFT & SLOTTED DISC BRAKE (SPINS AT 82x GEAR RATIO) */}
          {/* ============================================================== */}
          <group position={[0, 0, -0.42]}>
            {/* Rotating Disc Assembly */}
            <group ref={highSpeedBrakeRef}>
              {/* High-Speed Shaft Coupling */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 0.18, 16]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.15} />
              </mesh>

              {/* Ventilated High-Speed Ceramic/Steel Brake Rotor Disc */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.23, 0.23, 0.024, 32]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.18} />
              </mesh>

              {/* Ventilation Slots (Cooling Vanes pattern) */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((sIdx) => {
                const sAng = (sIdx / 8) * Math.PI * 2;
                return (
                  <mesh
                    key={sIdx}
                    position={[Math.cos(sAng) * 0.15, Math.sin(sAng) * 0.15, 0]}
                    rotation={[0, 0, sAng]}
                  >
                    <boxGeometry args={[0.08, 0.015, 0.028]} />
                    <meshStandardMaterial color="#475569" metalness={0.8} />
                  </mesh>
                );
              })}
            </group>

            {/* DUAL HYDRAULIC BRAKE CALIPERS (Industrial High-Performance Red) */}
            {/* Caliper 1: Top Right */}
            <group position={[0.16, 0.14, 0]}>
              {/* Caliper Monobloc Body */}
              <mesh castShadow>
                <boxGeometry args={[0.11, 0.16, 0.09]} />
                <meshStandardMaterial color="#E11D48" metalness={0.7} roughness={0.3} />
              </mesh>
              {/* Hydraulic Actuator Cylinders */}
              {[-0.04, 0.04].map((oy, ci) => (
                <mesh key={ci} position={[0.04, oy, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.02, 0.02, 0.05, 12]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.8} />
                </mesh>
              ))}
              {/* Steel Braided Hydraulic Fluid Line */}
              <mesh position={[0, 0.09, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.08, 8]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.9} />
              </mesh>
            </group>

            {/* Caliper 2: Bottom Left */}
            <group position={[-0.16, -0.14, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.11, 0.16, 0.09]} />
                <meshStandardMaterial color="#E11D48" metalness={0.7} roughness={0.3} />
              </mesh>
              {/* Dual Pistons */}
              {[-0.04, 0.04].map((oy, ci) => (
                <mesh key={ci} position={[-0.04, oy, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.02, 0.02, 0.05, 12]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.8} />
                </mesh>
              ))}
            </group>
          </group>
        </group>

        {/* ============================================================== */}
        {/* 6. PERMANENT MAGNET SYNCHRONOUS GENERATOR (PMSG)               */}
        {/* ============================================================== */}
        <group ref={generatorRef} position={[0, 5.48, -0.68]}>
          {/* Main Stator Frame with Heavy Longitudinal Cooling Fins */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 0.74, 28]} />
            <meshStandardMaterial color="#181D26" metalness={0.82} roughness={0.28} />
          </mesh>

          {/* Stator Winding Bands (High-Voltage Electrified Theme Accents) */}
          {[-0.22, -0.07, 0.08, 0.23].map((wz, wi) => (
            <mesh key={wi} position={[0, 0, wz]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.295, 0.012, 10, 28]} />
              <meshStandardMaterial color={primaryColor} metalness={0.92} roughness={0.15} />
            </mesh>
          ))}

          {/* Longitudinal Stator Heat Dissipation Fins (8x around cylinder) */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((fi) => {
            const fAng = (fi / 8) * Math.PI * 2;
            return (
              <mesh
                key={fi}
                position={[Math.cos(fAng) * 0.3, Math.sin(fAng) * 0.3, 0]}
                rotation={[0, 0, fAng]}
              >
                <boxGeometry args={[0.02, 0.04, 0.7]} />
                <meshStandardMaterial color="#334155" metalness={0.7} />
              </mesh>
            );
          })}

          {/* Top High-Voltage Terminal Conduit Junction Box */}
          <group position={[0, 0.34, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.26, 0.14, 0.32]} />
              <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.4} />
            </mesh>
            {/* 3x Heavy High-Voltage Copper Conduit Feeds into Tower */}
            {[-0.07, 0, 0.07].map((cx, i) => (
              <mesh key={i} position={[cx, -0.06, 0.18]} rotation={[0.4, 0, 0]}>
                <cylinderGeometry args={[0.016, 0.016, 0.14, 8]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
          </group>

          {/* Generator Rear Bearing Endshield */}
          <mesh position={[0, 0, -0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.27, 0.29, 0.05, 28]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
        </group>

        {/* ============================================================== */}
        {/* 7. REAR COOLING RADIATOR MODULE & METEOROLOGICAL MAST          */}
        {/* ============================================================== */}
        <group ref={coolingRef} position={[0, 5.5, -1.48]}>
          {/* Main Heat Exchanger Radiator Housing */}
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.58, 0.48, 0.34]} />
            <meshStandardMaterial color="#374151" metalness={0.7} roughness={0.4} />
          </mesh>

          {/* Dual Protective Wire Grilles for Radiator Fans */}
          {[-0.14, 0.14].map((fx, i) => (
            <mesh key={i} position={[fx, 0.05, -0.18]}>
              <cylinderGeometry args={[0.11, 0.11, 0.02, 20]} />
              <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.2} />
            </mesh>
          ))}

          {/* Twin Spinning Multi-Blade Axial Cooling Fans */}
          <group ref={coolingFansRef}>
            {[-0.14, 0.14].map((fx, i) => (
              <group key={i} position={[fx, 0.05, -0.19]}>
                {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((bladeAng, bi) => (
                  <mesh key={bi} rotation={[0, 0, bladeAng]}>
                    <boxGeometry args={[0.02, 0.18, 0.008]} />
                    <meshStandardMaterial color="#64748B" metalness={0.6} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>

          {/* METEOROLOGICAL ANEMOMETER & WIND VANE MAST */}
          <group position={[0, 0.42, 0.05]}>
            {/* Lattice Mast Strut Column */}
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.018, 0.024, 0.58, 12]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
            </mesh>

            {/* Ultrasonic 3D Sonic Anemometer Crossbar */}
            <mesh position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 0.22, 8]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.9} />
            </mesh>

            {/* Ultrasonic Sensor Pods */}
            {[-0.1, 0.1].map((ox, i) => (
              <mesh key={i} position={[ox, 0.58, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.06, 8]} />
                <meshStandardMaterial color="#1E293B" metalness={0.8} />
              </mesh>
            ))}

            {/* Wind Direction Vane Fin */}
            <mesh position={[0, 0.62, -0.06]}>
              <boxGeometry args={[0.01, 0.08, 0.14]} />
              <meshStandardMaterial color="#EF4444" metalness={0.5} roughness={0.3} />
            </mesh>

            {/* ============================================================== */}
            {/* SYNCHRONIZED AVIATION WARNING STROBE BEACON (Twin Flash Pulse) */}
            {/* ============================================================== */}
            <mesh ref={strobeBeaconRef} position={[0, 0.64, 0]}>
              <sphereGeometry args={[0.048, 16, 16]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#EF4444"
                emissiveIntensity={0.25}
                roughness={0.1}
                metalness={0.1}
              />
            </mesh>
            <pointLight
              ref={strobeLightRef}
              position={[0, 0.68, 0]}
              color="#FF2222"
              distance={8.0}
              intensity={0.0}
            />
          </group>
        </group>

        {/* ============================================================== */}
        {/* 8. AERODYNAMIC NACELLE SHELL (Splits in Exploded Mode)         */}
        {/* ============================================================== */}
        <group ref={nacelleTopRef} position={[0, 5.65, -0.15]}>
          {/* Upper Composite Nacelle Cowling */}
          <mesh castShadow>
            <capsuleGeometry args={[0.5, 1.48, 6, 24]} />
            <meshStandardMaterial color="#E5E7EB" metalness={0.22} roughness={0.45} />
          </mesh>

          {/* Roof Service Hatch & Ventilation Louvers */}
          <mesh position={[0, 0.53, -0.1]}>
            <boxGeometry args={[0.56, 0.06, 0.68]} />
            <meshStandardMaterial color="#4B5563" metalness={0.4} roughness={0.5} />
          </mesh>

          {/* Roof Safety Fall-Arrest Perimeter Handrails (Yellow) */}
          {[-0.24, 0.24].map((rx, i) => (
            <mesh key={i} position={[rx, 0.6, -0.1]}>
              <boxGeometry args={[0.02, 0.08, 0.55]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </group>

        <group ref={nacelleBottomRef} position={[0, 5.25, -0.15]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.45, 0.5, 0.68, 24]} />
            <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>

        {/* ============================================================== */}
        {/* 9. ROTOR HUB, NOSE CONE & PITCH SLEW BEARING RINGS             */}
        {/* ============================================================== */}
        <group ref={hubRef} position={[0, 5.48, 1.45]}>
          {/* Main Spherical Rotor Hub Casting */}
          <mesh castShadow>
            <sphereGeometry args={[0.45, 24, 20]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.3} />
          </mesh>

          {/* Aerodynamic Elliptical Spinner Nose Cone */}
          <mesh castShadow position={[0, 0, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.33, 0.72, 24]} />
            <meshStandardMaterial color="#F3F4F6" metalness={0.3} roughness={0.3} />
          </mesh>

          {/* Nose Cone Lightning Receptor Tip */}
          <mesh position={[0, 0, 0.82]}>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.1} />
          </mesh>

          {/* ============================================================== */}
          {/* 10. ROTOR BLADES WITH PITCH MOTORS, SLEW BEARINGS & AERO FLEX  */}
          {/* ============================================================== */}
          <group ref={rotorRef}>
            {/* BLADE 0 (0 degrees) */}
            <group ref={blade0Ref} rotation={[0, 0, 0]}>
              {/* Blade Root Pitch Slew Bearing Ring */}
              <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.13, 0.025, 12, 28]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.2} />
              </mesh>

              {/* Blade Pitch Slew Spur Gear Ring */}
              <mesh position={[0, 0.38, 0]}>
                <cylinderGeometry args={[0.125, 0.125, 0.05, 24]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.15} />
              </mesh>

              {/* Electric Pitch Drive Servomotor */}
              <group position={[0.14, 0.32, 0.02]}>
                <mesh>
                  <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
                  <meshStandardMaterial color={accentColor} metalness={0.9} />
                </mesh>
              </group>

              {/* Carbon-Composite Aerodynamic Airfoil Blade Span (Seamless & Continuous) */}
              <mesh
                castShadow
                receiveShadow
                position={[0, 0.40, -0.035]}
                rotation={[0, 0, -0.02]}
                geometry={bladeGeometry}
              >
                <meshStandardMaterial color="#F9FAFB" metalness={0.2} roughness={0.3} />
              </mesh>

              {/* Dynamic Aero-Elastic Flex Winglet Tip */}
              <group ref={bladeFlex0Ref} position={[0, 0.40, 0]}>
                <mesh position={[0.01, 5.24, 0.0]} rotation={[0, 0, -0.15]}>
                  <boxGeometry args={[0.065, 0.22, 0.04]} />
                  <meshStandardMaterial
                    color={primaryColor}
                    metalness={0.7}
                    roughness={0.2}
                    emissive={accentColor}
                    emissiveIntensity={0.5}
                  />
                </mesh>
              </group>
            </group>

            {/* BLADE 1 (120 degrees) */}
            <group ref={blade1Ref} rotation={[0, 0, (Math.PI * 2) / 3]}>
              {/* Pitch Slew Bearing */}
              <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.13, 0.025, 12, 28]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.38, 0]}>
                <cylinderGeometry args={[0.125, 0.125, 0.05, 24]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.15} />
              </mesh>

              {/* Pitch Drive Servomotor */}
              <group position={[0.14, 0.32, 0.02]}>
                <mesh>
                  <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
                  <meshStandardMaterial color={accentColor} metalness={0.9} />
                </mesh>
              </group>

              {/* Carbon-Composite Aerodynamic Airfoil Blade Span (Seamless & Continuous) */}
              <mesh
                castShadow
                receiveShadow
                position={[0, 0.40, -0.035]}
                rotation={[0, 0, -0.02]}
                geometry={bladeGeometry}
              >
                <meshStandardMaterial color="#F9FAFB" metalness={0.2} roughness={0.3} />
              </mesh>

              {/* Dynamic Aero-Elastic Winglet */}
              <group ref={bladeFlex1Ref} position={[0, 0.40, 0]}>
                <mesh position={[0.01, 5.24, 0.0]} rotation={[0, 0, -0.15]}>
                  <boxGeometry args={[0.065, 0.22, 0.04]} />
                  <meshStandardMaterial
                    color={primaryColor}
                    metalness={0.7}
                    roughness={0.2}
                    emissive={accentColor}
                    emissiveIntensity={0.5}
                  />
                </mesh>
              </group>
            </group>

            {/* BLADE 2 (240 degrees) */}
            <group ref={blade2Ref} rotation={[0, 0, (Math.PI * 4) / 3]}>
              {/* Pitch Slew Bearing */}
              <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.13, 0.025, 12, 28]} />
                <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.38, 0]}>
                <cylinderGeometry args={[0.125, 0.125, 0.05, 24]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.15} />
              </mesh>

              {/* Pitch Drive Servomotor */}
              <group position={[0.14, 0.32, 0.02]}>
                <mesh>
                  <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
                  <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.04, 12]} />
                  <meshStandardMaterial color={accentColor} metalness={0.9} />
                </mesh>
              </group>

              {/* Carbon-Composite Aerodynamic Airfoil Blade Span (Seamless & Continuous) */}
              <mesh
                castShadow
                receiveShadow
                position={[0, 0.40, -0.035]}
                rotation={[0, 0, -0.02]}
                geometry={bladeGeometry}
              >
                <meshStandardMaterial color="#F9FAFB" metalness={0.2} roughness={0.3} />
              </mesh>

              {/* Dynamic Aero-Elastic Winglet */}
              <group ref={bladeFlex2Ref} position={[0, 0.40, 0]}>
                <mesh position={[0.01, 5.24, 0.0]} rotation={[0, 0, -0.15]}>
                  <boxGeometry args={[0.065, 0.22, 0.04]} />
                  <meshStandardMaterial
                    color={primaryColor}
                    metalness={0.7}
                    roughness={0.2}
                    emissive={accentColor}
                    emissiveIntensity={0.5}
                  />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* ============================================================== */}
      {/* 11. HOLOGRAPHIC 3D HUD RINGS & LEADER LINES                    */}
      {/* ============================================================== */}
      <group ref={annotationsRef} visible={false}>
        {/* Main Low-Speed Shaft Holographic HUD */}
        <mesh position={[0, 5.48, 2.1]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.37, 32]} />
          <meshBasicMaterial color={primaryColor} transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
        {/* Planetary Epicyclic Gearbox HUD */}
        <mesh position={[0, 5.92, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.44, 32]} />
          <meshBasicMaterial color={accentColor} transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
        {/* PMSG Generator HUD */}
        <mesh position={[0, 5.48, -2.1]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.4, 32]} />
          <meshBasicMaterial color={secondaryColor} transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
