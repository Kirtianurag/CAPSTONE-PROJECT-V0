import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

function FloatingNode({ position, color, size = 0.15, speed = 1 }) {
  const ref = useRef();
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y += Math.sin(state.clock.elapsedTime * speed + position[0]) * 0.002;
    }
  });

  return (
    <Float speed={speed} rotationIntensity={0.3} floatIntensity={0.5}>
      <mesh ref={ref} position={position}>
        <sphereGeometry args={[size, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.8} />
      </mesh>
    </Float>
  );
}

function DataConnection({ start, end, color = '#3D79F2' }) {
  const points = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const mid = new THREE.Vector3().lerpVectors(s, e, 0.5);
    mid.y += 0.3;
    const curve = new THREE.QuadraticBezierCurve3(s, mid, e);
    return curve.getPoints(20);
  }, [start, end]);

  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);

  return (
    <line geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={0.3} />
    </line>
  );
}

function AshokaChakaRing() {
  const ref = useRef();
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = state.clock.elapsedTime * 0.05;
    }
  });

  return (
    <group ref={ref} position={[0, 0, -1]}>
      <mesh>
        <ringGeometry args={[2.2, 2.35, 64]} />
        <meshStandardMaterial color="#1E3A5F" emissive="#3D79F2" emissiveIntensity={0.2} transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* Spokes */}
      {Array.from({ length: 24 }).map((_, i) => {
        const angle = (i / 24) * Math.PI * 2;
        const x1 = Math.cos(angle) * 1.8;
        const y1 = Math.sin(angle) * 1.8;
        const x2 = Math.cos(angle) * 2.2;
        const y2 = Math.sin(angle) * 2.2;
        return (
          <DataConnection
            key={i}
            start={[x1, y1, -1]}
            end={[x2, y2, -1]}
            color="#3D79F2"
          />
        );
      })}
    </group>
  );
}

function DashboardPanel({ position, width = 1, height = 0.6, color = '#1E3A5F' }) {
  const ref = useRef();
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y += Math.sin(state.clock.elapsedTime * 0.8 + position[0]) * 0.001;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.3}>
      <mesh ref={ref} position={position}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color={color} emissive="#3D79F2" emissiveIntensity={0.1} transparent opacity={0.6} />
      </mesh>
      {/* Border glow */}
      <mesh position={position}>
        <planeGeometry args={[width + 0.02, height + 0.02]} />
        <meshStandardMaterial color="#3D79F2" transparent opacity={0.15} />
      </mesh>
    </Float>
  );
}

function Scene() {
  // Data nodes representing projects across India
  const nodes = useMemo(() => [
    { pos: [-1.2, 0.8, 0], color: '#10B981', size: 0.08 },  // Low risk
    { pos: [0.8, 1.2, 0], color: '#EF4444', size: 0.12 },   // High risk
    { pos: [-0.5, -0.3, 0], color: '#F59E0B', size: 0.1 },  // Medium risk
    { pos: [1.5, -0.5, 0], color: '#10B981', size: 0.08 },   // Low risk
    { pos: [-1.5, -0.8, 0], color: '#EF4444', size: 0.1 },   // High risk
    { pos: [0.3, 0.5, 0], color: '#3D79F2', size: 0.12 },    // AI node
    { pos: [-0.8, 1.5, 0], color: '#F59E0B', size: 0.08 },   // Medium risk
    { pos: [1.2, 0.2, 0], color: '#10B981', size: 0.09 },    // Low risk
    { pos: [-0.2, -1.2, 0], color: '#EF4444', size: 0.11 },  // High risk
  ], []);

  const connections = useMemo(() => [
    { start: [-1.2, 0.8, 0], end: [0.3, 0.5, 0] },
    { start: [0.8, 1.2, 0], end: [0.3, 0.5, 0] },
    { start: [-0.5, -0.3, 0], end: [0.3, 0.5, 0] },
    { start: [1.5, -0.5, 0], end: [0.3, 0.5, 0] },
    { start: [-1.5, -0.8, 0], end: [0.3, 0.5, 0] },
    { start: [-0.8, 1.5, 0], end: [0.3, 0.5, 0] },
    { start: [1.2, 0.2, 0], end: [0.3, 0.5, 0] },
    { start: [-0.2, -1.2, 0], end: [0.3, 0.5, 0] },
  ], []);

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={0.5} color="#3D79F2" />
      <pointLight position={[-5, -5, 5]} intensity={0.3} color="#FF9933" />

      <AshokaChakaRing />

      {/* Dashboard panels */}
      <DashboardPanel position={[-1.8, 0.3, 0.5]} width={0.8} height={0.5} />
      <DashboardPanel position={[1.8, 0.8, 0.3]} width={0.7} height={0.4} />
      <DashboardPanel position={[0, -1.5, 0.4]} width={1} height={0.3} />

      {/* Data nodes */}
      {nodes.map((node, i) => (
        <FloatingNode key={i} position={node.pos} color={node.color} size={node.size} speed={0.5 + Math.random()} />
      ))}

      {/* Connections */}
      {connections.map((conn, i) => (
        <DataConnection key={i} start={conn.start} end={conn.end} />
      ))}

      {/* Central AI node - larger */}
      <Float speed={2} rotationIntensity={0.5}>
        <mesh position={[0.3, 0.5, 0.2]}>
          <octahedronGeometry args={[0.2]} />
          <MeshDistortMaterial color="#3D79F2" emissive="#3D79F2" emissiveIntensity={0.6} distort={0.2} speed={2} transparent opacity={0.8} />
        </mesh>
      </Float>
    </>
  );
}

export default function HeroVisual() {
  return (
    <div className="w-full aspect-square max-w-lg mx-auto relative">
      {/* Glow background */}
      <div className="absolute inset-0 bg-gradient-radial from-royal-500/10 via-transparent to-transparent rounded-full" />

      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        style={{ background: 'transparent' }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <Scene />
      </Canvas>

      {/* Overlay cards */}
      <div className="absolute top-4 right-4 glass-card p-3 animate-float text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-gray-300 font-medium">3 High-Risk Alerts</span>
        </div>
      </div>

      <div className="absolute bottom-8 left-4 glass-card p-3 animate-float-slow text-xs">
        <div className="text-gray-400 mb-1">AI Risk Score</div>
        <div className="text-xl font-display font-bold text-white">87<span className="text-gray-500 text-sm">/100</span></div>
      </div>

      <div className="absolute top-1/3 left-0 glass-card p-2 animate-float-fast text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-gray-400">1,248 Projects</span>
        </div>
      </div>
    </div>
  );
}
