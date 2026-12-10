'use client';

import { useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../lib/theme-context';
import RollingOdometer from '../common/RollingOdometer';
import TiltCard from '../common/TiltCard';
import {
  Compass,
  Gauge,
  Info,
  Maximize2,
  Minimize2,
  Orbit,
  Radio,
  RotateCcw,
  Sliders,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';

interface ComponentInfo {
  name: string;
  tag: string;
  desc: string;
  specs: string[];
  diagnostic: string;
}

const componentData: Record<string, ComponentInfo> = {
  blades: {
    name: 'Aerodynamic Rotor Blades (3x)',
    tag: 'AERODYNAMIC LIFT SURFACE',
    desc: 'Vacuum-infused carbon-glass composite airfoils with integrated lightning protection and active pitch bearings. Operates with continuous pitch regulation to capture peak aerodynamic lift without stall.',
    specs: ['Length: 56.0 m', 'Swept Area: 9,852 m²', 'Tip Speed: Up to 78 m/s', 'Pitch Range: -5° to +88°'],
    diagnostic: 'Aerodynamic Drag Loss: Sensitive to yaw angle (Cos³ θ). Even 5° offset produces 2.8% loss in annual energy production.',
  },
  hub: {
    name: 'Cast Iron Rotor Hub & Spinner',
    tag: 'PRIMARY ROTOR LOAD JUNCTION',
    desc: 'High-strength ductile iron casting (EN-GJS-400-18U) housing the hydraulic blade pitch drives, rotary union, and emergency accumulators. Directly connects the rotor blades to the low-speed shaft.',
    specs: ['Weight: 18.5 tonnes', 'Pitch Actuation: Hydraulic cylinder', 'Spinner Material: Glass-reinforced plastic'],
    diagnostic: 'Rotor Connection: Cyclic moment imbalances occur when operating with relative yaw offset, accelerating pitch bearing raceway wear.',
  },
  nacelle: {
    name: 'Nacelle & Drivetrain Housing',
    tag: 'POWER CONVERSION MACHINERY',
    desc: 'Self-supporting aerodynamic fairing enclosing the main shaft, 3-stage epicyclic gearbox, high-speed coupling, disc brake, and 2.05 MW permanent magnet generator with integrated oil radiators.',
    specs: ['Length: 10.4 m', 'Total Mass: 68 tonnes', 'Cooling: Dual fan oil radiator deck', 'Sound Isolation: 4-point elastomeric'],
    diagnostic: 'Drivetrain Housing: Skewed inflow from yaw error produces asymmetric torque on the planetary stage, elevating gearbox oil temperature.',
  },
  tower: {
    name: 'Tapered Tubular Steel Tower',
    tag: 'STRUCTURAL MONOPILE & RISER',
    desc: 'Multi-section structural steel column anchored to reinforced concrete gravity foundation. Features internal service lift, power busbars, transformer deck, and yaw motor mounting ring at hub height.',
    specs: ['Hub Height: 85.0 m', 'Base Diameter: 4.4 m', 'Top Diameter: 2.3 m', 'Steel Grade: S355 ML/NL'],
    diagnostic: 'Structural Support: Yaw misalignment induces fore-aft and side-to-side bending fatigue loads at the tower base resonance frequencies.',
  },
};

function InteractiveBlade({
  index,
  isSevere,
  isHovered,
  primaryColor = '#FFB800',
}: {
  index: number;
  isSevere: boolean;
  isHovered: boolean;
  primaryColor?: string;
}) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.055, 0.02);
    s.lineTo(0.055, 0.02);
    s.lineTo(0.17, 0.55);
    s.lineTo(0.25, 1.25);
    s.lineTo(0.19, 2.15);
    s.lineTo(0.08, 3.05);
    s.lineTo(-0.02, 3.35);
    s.lineTo(-0.08, 2.95);
    s.lineTo(-0.12, 2.1);
    s.lineTo(-0.12, 1.25);
    s.lineTo(-0.095, 0.55);
    s.closePath();
    return s;
  }, []);

  return (
    <group rotation={[0, 0, index * ((Math.PI * 2) / 3)]}>
      <mesh castShadow position={[0, 1.66, 0]} rotation={[0, 0, -0.055]}>
        <extrudeGeometry
          args={[
            shape,
            {
              depth: 0.075,
              bevelEnabled: true,
              bevelSegments: 3,
              bevelSize: 0.018,
              bevelThickness: 0.018,
            },
          ]}
        />
        <meshStandardMaterial
          color={isHovered ? primaryColor : isSevere ? '#FCA5A5' : '#E2E8F0'}
          metalness={0.25}
          roughness={0.38}
          emissive={isHovered ? primaryColor : isSevere ? '#FB7185' : primaryColor}
          emissiveIntensity={isHovered ? 0.55 : isSevere ? 0.3 : 0.02}
        />
      </mesh>
    </group>
  );
}

function InteractiveTurbineScene({
  windSpeed,
  yawOffset,
  selectedPart,
  hoveredPart,
  onHover,
  onSelect,
  primaryColor = '#FFB800',
  secondaryColor = '#84CC16',
}: {
  windSpeed: number;
  yawOffset: number;
  selectedPart: string;
  hoveredPart: string | null;
  onHover: (part: string | null) => void;
  onSelect: (part: string) => void;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const windStreamlinesRef = useRef<THREE.InstancedMesh>(null);
  const windWakeRef = useRef<THREE.InstancedMesh>(null);
  const yawRad = THREE.MathUtils.degToRad(yawOffset);
  const isSevere = Math.abs(yawOffset) >= 7;

  // Real-time aerodynamic streamtube particles
  const count = 48;
  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.5 + (i % 6) * 0.65;
      arr.push({
        baseX: Math.cos(angle) * radius,
        baseY: 5.45 + Math.sin(angle) * radius,
        z: (Math.random() - 0.5) * 18,
        speed: 0.12 + Math.random() * 0.08,
        length: 1.2 + Math.random() * 1.6,
        swirlPhase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  // Helical tip vortex streaks
  const tipVortices = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 21; i++) {
      arr.push({
        angle: (i / 21) * Math.PI * 2,
        z: -0.6 - (i * 0.38),
        speed: 0.14,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const speedFactor = Math.min(windSpeed, 25) / 10;

    // 1. Rotate rotor
    if (rotorRef.current) {
      rotorRef.current.rotation.z += dt * (0.35 + windSpeed * 0.09);
    }

    // 2. Animate aerodynamic streamlines reactive to wind speed & yaw offset
    if (windStreamlinesRef.current) {
      particles.forEach((p, i) => {
        p.z += p.speed * speedFactor * dt * 68;
        if (p.z > 8) p.z = -10;

        let curX = p.baseX;
        let curY = p.baseY;

        // Skew streamlines according to yaw angle deflection
        const yawDeflection = Math.sin(yawRad) * Math.max(0, -p.z) * 0.3;

        if (p.z > 0 && p.z < 3.0) {
          const expansion = 1.0 + Math.sin((p.z / 3.0) * Math.PI) * 0.2;
          curX = p.baseX * expansion;
          curY = 5.45 + (p.baseY - 5.45) * expansion;
        } else if (p.z <= 0) {
          const swirl = (p.z * 0.2) + p.swirlPhase;
          const dist = Math.hypot(p.baseX, p.baseY - 5.45);
          curX = Math.cos(swirl) * dist * 0.94 + yawDeflection;
          curY = 5.45 + Math.sin(swirl) * dist * 0.94;
        }

        dummy.position.set(curX, curY, p.z);
        dummy.scale.set(0.016, 0.016, p.length);
        dummy.updateMatrix();
        windStreamlinesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      windStreamlinesRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Animate tip vortex helical streaks
    if (windWakeRef.current) {
      tipVortices.forEach((v, i) => {
        v.z -= dt * 4.0 * speedFactor;
        if (v.z < -9) v.z = 1.0;

        const spiralRadius = 3.6 - Math.abs(v.z) * 0.06;
        const curAngle = v.angle + v.z * 0.7;
        const yawDrift = Math.sin(yawRad) * Math.max(0, -v.z) * 0.35;
        const vx = Math.cos(curAngle) * spiralRadius + yawDrift;
        const vy = 5.45 + Math.sin(curAngle) * spiralRadius;

        dummy.position.set(vx, vy, v.z);
        dummy.scale.set(0.022, 0.022, 0.65);
        dummy.updateMatrix();
        windWakeRef.current!.setMatrixAt(i, dummy.matrix);
      });
      windWakeRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={['#08090C']} />
      <fog attach="fog" args={['#08090C', 10, 26]} />

      <hemisphereLight intensity={1.5} color="#FFF8E7" groundColor="#08090C" />
      <directionalLight
        castShadow
        position={[7, 12, 8]}
        intensity={3.4}
        color="#FFF6EA"
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-6, 6, -5]} intensity={1.5} color={primaryColor} />
      <pointLight
        position={[0, 5.45, 2.2]}
        intensity={isSevere ? 10 : 3.5}
        color={isSevere ? '#FB7185' : primaryColor}
      />

      {/* Grid Floor */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#0A0C10" roughness={0.96} metalness={0.04} />
      </mesh>
      <gridHelper args={[20, 20, `${primaryColor}25`, '#1C1F26']} position={[0, 0.015, 0]} />

      {/* Aerodynamic Wind Streamlines Mechanism */}
      <instancedMesh ref={windStreamlinesRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={primaryColor} transparent opacity={0.32} />
      </instancedMesh>

      {/* Helical Tip Vortex Wake Streaks */}
      <instancedMesh ref={windWakeRef} args={[undefined, undefined, 21]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={secondaryColor} transparent opacity={0.26} />
      </instancedMesh>

      {/* Full Rotating Yaw Structure */}
      <group rotation={[0, yawRad, 0]}>
        {/* TOWER */}
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelect('tower');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover('tower');
          }}
          onPointerOut={() => onHover(null)}
        >
          <mesh castShadow receiveShadow position={[0, 2.65, 0]}>
            <cylinderGeometry args={[0.24, 0.49, 5.25, 40]} />
            <meshStandardMaterial
              color={
                hoveredPart === 'tower' || selectedPart === 'tower'
                  ? '#FFD166'
                  : '#CBD5E1'
              }
              metalness={0.25}
              roughness={0.5}
              emissive={
                hoveredPart === 'tower' || selectedPart === 'tower'
                  ? '#FFB800'
                  : '#000'
              }
              emissiveIntensity={
                hoveredPart === 'tower' || selectedPart === 'tower' ? 0.4 : 0
              }
            />
          </mesh>

          {/* Foundation Collar */}
          <mesh receiveShadow position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.68, 0.8, 0.24, 40]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.6} />
          </mesh>
        </group>

        {/* NACELLE */}
        <group
          onClick={(e) => {
            e.stopPropagation();
            onSelect('nacelle');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover('nacelle');
          }}
          onPointerOut={() => onHover(null)}
        >
          <mesh castShadow position={[0, 5.45, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.5, 1.55, 8, 24]} />
            <meshStandardMaterial
              color={
                hoveredPart === 'nacelle' || selectedPart === 'nacelle'
                  ? '#FFD166'
                  : '#E2E8F0'
              }
              metalness={0.28}
              roughness={0.45}
              emissive={
                hoveredPart === 'nacelle' || selectedPart === 'nacelle'
                  ? '#FFB800'
                  : '#000'
              }
              emissiveIntensity={
                hoveredPart === 'nacelle' || selectedPart === 'nacelle' ? 0.4 : 0
              }
            />
          </mesh>

          {/* Underside chassis */}
          <mesh castShadow position={[0, 5.17, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.43, 0.5, 1.6, 24]} />
            <meshStandardMaterial color="#64748B" metalness={0.45} roughness={0.4} />
          </mesh>

          {/* Rear Radiator */}
          <mesh position={[0, 5.43, -1.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.39, 0.46, 0.22, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
          </mesh>

          {/* Yaw stress indicator ring */}
          {isSevere && (
            <mesh position={[0, 5.45, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.48, 0.025, 12, 64]} />
              <meshBasicMaterial color="#FB7185" transparent opacity={0.9} />
            </mesh>
          )}
        </group>

        {/* HUB & BLADES */}
        <group position={[0, 5.45, 1.38]}>
          {/* Hub */}
          <group
            onClick={(e) => {
              e.stopPropagation();
              onSelect('hub');
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover('hub');
            }}
            onPointerOut={() => onHover(null)}
          >
            <mesh castShadow>
              <sphereGeometry args={[0.46, 32, 24]} />
              <meshStandardMaterial
                color={
                  hoveredPart === 'hub' || selectedPart === 'hub'
                    ? '#FFD166'
                    : '#CBD5E1'
                }
                metalness={0.4}
                roughness={0.28}
                emissive={
                  hoveredPart === 'hub' || selectedPart === 'hub'
                    ? '#FFB800'
                    : '#000'
                }
                emissiveIntensity={
                  hoveredPart === 'hub' || selectedPart === 'hub' ? 0.45 : 0
                }
              />
            </mesh>
            <mesh castShadow position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.31, 0.66, 32]} />
              <meshStandardMaterial
                color={
                  hoveredPart === 'hub' || selectedPart === 'hub'
                    ? '#FFD166'
                    : '#F1F5F9'
                }
                metalness={0.3}
                roughness={0.3}
              />
            </mesh>
          </group>

          {/* Rotor with 3 Blades */}
          <group
            ref={rotorRef}
            onClick={(e) => {
              e.stopPropagation();
              onSelect('blades');
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover('blades');
            }}
            onPointerOut={() => onHover(null)}
          >
            {[0, 1, 2].map((i) => (
              <InteractiveBlade
                key={i}
                index={i}
                isSevere={isSevere}
                isHovered={hoveredPart === 'blades' || selectedPart === 'blades'}
                primaryColor={primaryColor}
              />
            ))}
          </group>
        </group>
      </group>

      <ContactShadows
        position={[0, 0.03, 0]}
        opacity={0.55}
        scale={12}
        blur={2.4}
        far={9}
        frames={1}
      />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={false}
        minDistance={6}
        maxDistance={15}
        minPolarAngle={0.65}
        maxPolarAngle={1.52}
        target={[0, 3.2, 0]}
      />
    </>
  );
}

export default function InteractiveTurbine() {
  const [windSpeed, setWindSpeed] = useState(9.5);
  const [yawOffset, setYawOffset] = useState(6.2);
  const [selectedPart, setSelectedPart] = useState('blades');
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const { config } = useTheme();

  const activeData = componentData[selectedPart] || componentData.blades;

  // Real-time calculation of aerodynamic deficit
  const penalty = useMemo(() => {
    const rad = THREE.MathUtils.degToRad(Math.abs(yawOffset));
    const powerRetention = Math.pow(Math.cos(rad), 3);
    const deficitPct = (1 - powerRetention) * 100;
    const estDollarLoss = Math.round(deficitPct * 115);
    return {
      retention: (powerRetention * 100).toFixed(1),
      deficit: deficitPct.toFixed(1),
      lossUSD: estDollarLoss,
    };
  }, [yawOffset]);

  return (
    <section id="interactive-turbine" className="relative bg-[#08090C] py-24 md:py-32 border-t border-white/5 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-25" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* HEADER */}
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight [text-wrap:balance]">
            INSPECT YAW LOAD &amp; ROTOR
            <br />
            <span className={`text-transparent bg-clip-text bg-gradient-to-r ${config.colors.textGradient}`}>
              DEFICIT IN 3D
            </span>
          </h2>

          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed [text-wrap:pretty]">
            Orbit the turbine assembly, select structural subsystems, and adjust wind speed and yaw offset to observe aerodynamic loading live.
          </p>
        </div>

        {/* 3D INTERACTIVE WORKBENCH (Enlarged main viewport) */}
        <div className="mt-12 grid gap-6 lg:grid-cols-[1.45fr_0.65fr]">
          {/* Left 3D Canvas Box */}
          <div className="relative h-[600px] rounded-2xl overflow-hidden glass-panel shadow-2xl">
            {/* Minimal Top HUD overlay */}
            <div className="absolute top-4 inset-x-4 z-10 flex items-center justify-between pointer-events-none">
              <div className="rounded-lg bg-black/75 px-3 py-1.5 border border-white/10 text-xs text-slate-300">
                Drag to orbit · Click component to inspect
              </div>
              <div className="rounded-lg bg-black/75 px-3 py-1.5 border border-white/10 text-xs font-mono tabular-nums text-slate-200">
                {windSpeed.toFixed(1)} m/s
              </div>
            </div>

            {/* Canvas */}
            <Canvas
              shadows
              dpr={[1, 1.5]}
              camera={{ position: [7.5, 4.6, 9.5], fov: 34 }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
            >
              <InteractiveTurbineScene
                windSpeed={windSpeed}
                yawOffset={yawOffset}
                selectedPart={selectedPart}
                hoveredPart={hoveredPart}
                onHover={setHoveredPart}
                onSelect={setSelectedPart}
                primaryColor={config.colors.primary}
                secondaryColor={config.colors.secondary}
              />
            </Canvas>

            {/* Bottom Controls Bar */}
            <div className="absolute bottom-4 inset-x-4 z-10 glass-card rounded-xl p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Yaw Misalignment Angle</span>
                    <span
                      className="font-mono tabular-nums font-bold"
                      style={{
                        color: Math.abs(yawOffset) >= 7 ? '#FB7185' : config.colors.primary,
                      }}
                    >
                      {yawOffset > 0 ? `+${yawOffset}°` : `${yawOffset}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={yawOffset}
                    onChange={(e) => setYawOffset(parseFloat(e.target.value))}
                    className="range w-full"
                    style={{ accentColor: config.colors.primary }}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Free Wind Speed</span>
                    <span className="font-mono tabular-nums font-bold" style={{ color: config.colors.primary }}>
                      {windSpeed.toFixed(1)} m/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={22}
                    step={0.5}
                    value={windSpeed}
                    onChange={(e) => setWindSpeed(parseFloat(e.target.value))}
                    className="range w-full"
                    style={{ accentColor: config.colors.primary }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Subsystem Inspection Panel Wrapped in 3D Perspective Tilt Card */}
          <TiltCard
            maxTilt={5}
            glareOpacity={0.08}
            className="glass-panel rounded-2xl p-6 shadow-2xl flex flex-col justify-between"
          >
            <div>
              {/* Component selector pills */}
              <div className="grid grid-cols-2 gap-2 mb-5">
                {[
                  { id: 'blades', label: 'Rotor Blades' },
                  { id: 'hub', label: 'Cast Hub' },
                  { id: 'nacelle', label: 'Nacelle & Drive' },
                  { id: 'tower', label: 'Tubular Tower' },
                ].map((item) => {
                  const isSelected = selectedPart === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedPart(item.id)}
                      className="rounded-xl px-3 py-2 text-xs font-medium text-left transition-colors cursor-pointer border"
                      style={{
                        backgroundColor: isSelected ? `${config.colors.primary}22` : 'rgba(255, 255, 255, 0.04)',
                        borderColor: isSelected ? `${config.colors.primary}50` : 'rgba(255, 255, 255, 0.08)',
                        color: isSelected ? '#FFFFFF' : '#CBD5E1',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Selected Subsystem Detail Card */}
              <div className="border-t border-white/10 pt-4">
                <h3 className="font-display text-xl font-bold text-white">
                  {activeData.name}
                </h3>
                <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                  {activeData.desc}
                </p>

                {/* Specs List */}
                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  {activeData.specs.map((spec, i) => (
                    <div
                      key={i}
                      className="text-xs font-mono tabular-nums text-slate-300 flex items-center gap-2"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: config.colors.primary }}
                      />
                      <span>{spec}</span>
                    </div>
                  ))}
                </div>

                {/* Diagnostic alert box */}
                <div
                  className="mt-5 rounded-xl border p-3.5"
                  style={{
                    borderColor: `${config.colors.primary}30`,
                    backgroundColor: `${config.colors.primary}10`,
                  }}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Zap size={14} style={{ color: config.colors.primary }} />
                    <span>Aerodynamic Impact</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-200 leading-relaxed">
                    {activeData.diagnostic}
                  </p>
                </div>
              </div>
            </div>

            {/* Real-time Loss Summary Gauge with Rolling Odometer Numbers */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-300">Aerodynamic Power Penalty</span>
                <span className="text-rose-400 font-bold flex items-center">
                  -<RollingOdometer value={penalty.deficit} suffix="% Power" />
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-lime-400 via-amber-400 to-rose-500 transition-[width] duration-150"
                  style={{ width: `${Math.min(100, parseFloat(penalty.deficit) * 5)}%` }}
                />
              </div>
              <div className="mt-2.5 text-xs text-slate-300 flex justify-between items-center">
                <span>Daily Loss</span>
                <span className="text-rose-300 font-bold flex items-center gap-2">
                  <span>₹<RollingOdometer value={Math.round(penalty.lossUSD * 83.33)} />/day</span>
                  <span className="text-slate-400">($<RollingOdometer value={penalty.lossUSD} />/d)</span>
                </span>
              </div>
            </div>
          </TiltCard>
        </div>
      </div>
    </section>
  );
}
