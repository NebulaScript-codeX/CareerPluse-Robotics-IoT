import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function HumanoidRobot({ pointerRef }) {
  const rootRef = useRef();
  const upperBodyRef = useRef();
  const headRef = useRef();
  const leftShoulderRef = useRef();
  const rightShoulderRef = useRef();
  const leftForearmRef = useRef();
  const rightForearmRef = useRef();
  const eyeLeftRef = useRef();
  const eyeRightRef = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    // Gentle pointer-responsive parallax & floating
    if (rootRef.current) {
      rootRef.current.rotation.y = lerp(rootRef.current.rotation.y, -0.22 + px * 0.22, 0.05);
      rootRef.current.rotation.x = lerp(rootRef.current.rotation.x, py * 0.08, 0.05);
      rootRef.current.position.y = -0.35 + Math.sin(t * 0.9) * 0.025;
    }

    // Subtle breathing-like upper-body movement
    if (upperBodyRef.current) {
      upperBodyRef.current.position.y = 0.28 + Math.sin(t * 1.35) * 0.014;
      upperBodyRef.current.rotation.x = Math.sin(t * 0.8) * 0.02;
    }

    // Natural head rotation
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.55) * 0.16 + px * 0.12;
      headRef.current.rotation.x = Math.sin(t * 0.7) * 0.05 + py * 0.08;
    }

    // Subtle shoulder & forearm micro-movements
    if (leftShoulderRef.current) {
      leftShoulderRef.current.rotation.z = 0.14 + Math.sin(t * 0.9) * 0.035;
      leftShoulderRef.current.rotation.x = Math.sin(t * 0.65) * 0.04;
    }
    if (rightShoulderRef.current) {
      rightShoulderRef.current.rotation.z = -0.14 - Math.sin(t * 0.9 + 0.6) * 0.035;
      rightShoulderRef.current.rotation.x = -0.08 + Math.cos(t * 0.65) * 0.04;
    }
    if (leftForearmRef.current) {
      leftForearmRef.current.rotation.x = -0.28 + Math.sin(t * 1.1) * 0.05;
    }
    if (rightForearmRef.current) {
      rightForearmRef.current.rotation.x = -0.36 + Math.cos(t * 1.1) * 0.05;
    }

    // Occasional eye/display illumination pulse
    const pulse = 0.65 + Math.pow(Math.max(0, Math.sin(t * 1.4)), 6) * 1.4;
    if (eyeLeftRef.current) eyeLeftRef.current.emissiveIntensity = pulse;
    if (eyeRightRef.current) eyeRightRef.current.emissiveIntensity = pulse;
  });

  const whiteArmor = { color: '#f3f5f8', metalness: 0.25, roughness: 0.26 };
  const silverMetal = { color: '#c4cad4', metalness: 0.82, roughness: 0.22 };
  const darkTitanium = { color: '#1b1e24', metalness: 0.86, roughness: 0.28 };

  const renderHand = (side = 1) => (
    <group position={[0, -0.46, 0.02]}>
      {/* Wrist joint */}
      <mesh castShadow>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial {...darkTitanium} />
      </mesh>
      {/* Palm */}
      <mesh position={[0, -0.08, 0]} castShadow>
        <boxGeometry args={[0.11, 0.12, 0.055]} />
        <meshStandardMaterial {...whiteArmor} />
      </mesh>
      {/* Four articulated fingers */}
      {[-0.038, -0.013, 0.013, 0.038].map((fx, i) => (
        <group key={i} position={[fx, -0.155, 0.01]} rotation={[0.18, 0, 0]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.011, 0.045, 6, 8]} />
            <meshStandardMaterial {...silverMetal} />
          </mesh>
          <mesh position={[0, -0.045, 0.012]} rotation={[0.25, 0, 0]} castShadow>
            <capsuleGeometry args={[0.009, 0.032, 6, 8]} />
            <meshStandardMaterial {...darkTitanium} />
          </mesh>
        </group>
      ))}
      {/* Thumb */}
      <group position={[side * 0.065, -0.085, 0.025]} rotation={[0.2, 0, side * -0.45]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.012, 0.045, 6, 8]} />
          <meshStandardMaterial {...silverMetal} />
        </mesh>
      </group>
    </group>
  );

  return (
    <group ref={rootRef} position={[0, -0.35, 0]}>
      {/* Pelvis / Lower Chassis */}
      <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.24, 24]} />
        <meshStandardMaterial {...darkTitanium} />
      </mesh>
      <mesh position={[0, -0.02, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.22, 20]} />
        <meshStandardMaterial {...silverMetal} />
      </mesh>

      {/* Upper Body (Breathing group) */}
      <group ref={upperBodyRef} position={[0, 0.28, 0]}>
        {/* Chest Armor */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.56, 0.42]} />
          <meshStandardMaterial {...whiteArmor} />
        </mesh>
        {/* Chest Core Accent */}
        <mesh position={[0, 0.04, 0.215]}>
          <boxGeometry args={[0.24, 0.14, 0.03]} />
          <meshStandardMaterial {...darkTitanium} />
        </mesh>
        <mesh position={[0, 0.04, 0.232]}>
          <boxGeometry args={[0.16, 0.04, 0.015]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.9} />
        </mesh>

        {/* Shoulder Bridge */}
        <mesh position={[0, 0.26, 0]} castShadow>
          <boxGeometry args={[0.96, 0.14, 0.34]} />
          <meshStandardMaterial {...darkTitanium} />
        </mesh>

        {/* Neck & Head */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.11, 0.18, 16]} />
          <meshStandardMaterial {...darkTitanium} />
        </mesh>

        <group ref={headRef} position={[0, 0.64, 0]}>
          {/* Cranium */}
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.34, 0.38]} />
            <meshStandardMaterial {...whiteArmor} />
          </mesh>
          {/* Glossy Black Visor */}
          <mesh position={[0, 0.01, 0.18]}>
            <boxGeometry args={[0.31, 0.14, 0.06]} />
            <meshStandardMaterial color="#05070a" metalness={0.95} roughness={0.06} />
          </mesh>
          {/* Optical Sensors / Eyes */}
          <mesh position={[-0.075, 0.01, 0.212]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial ref={eyeLeftRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0.075, 0.01, 0.212]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial ref={eyeRightRef} color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.8} />
          </mesh>
          {/* Side Ear Sensors */}
          <mesh position={[-0.195, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
            <meshStandardMaterial {...silverMetal} />
          </mesh>
          <mesh position={[0.195, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
            <meshStandardMaterial {...silverMetal} />
          </mesh>
        </group>

        {/* Left Complete Arm + Hand */}
        <group ref={leftShoulderRef} position={[-0.56, 0.22, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.115, 20, 20]} />
            <meshStandardMaterial {...darkTitanium} />
          </mesh>
          <mesh position={[0, -0.24, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.065, 0.42, 16]} />
            <meshStandardMaterial {...whiteArmor} />
          </mesh>
          {/* Elbow + Forearm + Hand */}
          <group ref={leftForearmRef} position={[0, -0.46, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshStandardMaterial {...silverMetal} />
            </mesh>
            <mesh position={[0, -0.22, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.052, 0.38, 16]} />
              <meshStandardMaterial {...whiteArmor} />
            </mesh>
            {renderHand(1)}
          </group>
        </group>

        {/* Right Complete Arm + Hand */}
        <group ref={rightShoulderRef} position={[0.56, 0.22, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.115, 20, 20]} />
            <meshStandardMaterial {...darkTitanium} />
          </mesh>
          <mesh position={[0, -0.24, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.065, 0.42, 16]} />
            <meshStandardMaterial {...whiteArmor} />
          </mesh>
          {/* Elbow + Forearm + Hand */}
          <group ref={rightForearmRef} position={[0, -0.46, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshStandardMaterial {...silverMetal} />
            </mesh>
            <mesh position={[0, -0.22, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.052, 0.38, 16]} />
              <meshStandardMaterial {...whiteArmor} />
            </mesh>
            {renderHand(-1)}
          </group>
        </group>
      </group>
    </group>
  );
}

export default function HeroRobot3D() {
  const pointerRef = useRef({ x: 0, y: 0 });

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  return (
    <div
      className="cp-robot-canvas-wrap"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D Humanoid Robot"
    >
      <Suspense fallback={<div className="cp-robot-loading">Loading 3D Robotics Unit…</div>}>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.35, 3.25], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 6, 4]} intensity={1.7} castShadow />
          <directionalLight position={[-4, 2, -2]} intensity={0.65} color="#dbeafe" />
          <HumanoidRobot pointerRef={pointerRef} />
          <ContactShadows position={[0, -0.78, 0]} opacity={0.28} scale={5} blur={2.4} far={2.5} />
          <Environment preset="studio" />
        </Canvas>
      </Suspense>
    </div>
  );
}
