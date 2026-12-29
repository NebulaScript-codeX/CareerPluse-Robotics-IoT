import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './modulesReference.css';

function HumanoidRobotCanvas() {
  const mountRef = useRef(null);
  const [renderError, setRenderError] = useState('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (error) {
      window.requestAnimationFrame(() =>
        setRenderError(error instanceof Error ? error.message : 'WebGL is unavailable.')
      );
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
    camera.position.set(0, 3.4, 14.6);
    camera.lookAt(0, 2.9, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x555a66, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.65);
    keyLight.position.set(4, 9, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, { left: -5, right: 5, top: 8, bottom: -3 });
    scene.add(keyLight);
    const backLight = new THREE.DirectionalLight(0xffffff, 0.7);
    backLight.position.set(-7, 4, -4);
    scene.add(backLight);

    const material = (color, metalness, roughness) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const white = new THREE.MeshStandardMaterial({
      color: 0xb0b6bc,
      metalness: 0.1,
      roughness: 0.36,
    });
    const black = material(0x07080a, 0.45, 0.2);
    const metal = material(0x434a51, 0.65, 0.3);
    const amber = new THREE.MeshBasicMaterial({ color: 0xffb000 });
    const add = (parent, geometry, meshMaterial, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
      const mesh = new THREE.Mesh(geometry, meshMaterial);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const sphere = (radius) => new THREE.SphereGeometry(radius, 40, 28);
    const cylinder = (top, bottom, height) => new THREE.CylinderGeometry(top, bottom, height, 32);
    const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
    const group = (parent, x, y, z = 0) => {
      const part = new THREE.Group();
      part.position.set(x, y, z);
      parent.add(part);
      return part;
    };
    const lathe = (points) =>
      new THREE.LatheGeometry(points.map((point) => new THREE.Vector2(...point)), 40);
    const shell = (parent, length, upper, lower, depth) => {
      add(parent, cylinder(upper * 0.36, depth * 0.45, length), black, 0, -length / 2);
      add(
        parent,
        lathe([
          [0.02, -length * 0.95],
          [depth * 0.9, -length * 0.93],
          [depth * 1.1, -length * 0.78],
          [lower, -length * 0.38],
          [upper, -length * 0.14],
          [upper * 0.7, -length * 0.06],
          [0.02, -length * 0.04],
        ]),
        white
      );
    };
    const joint = (parent, radius) => {
      add(parent, sphere(radius * 0.85), black);
      add(parent, cylinder(radius * 0.45, radius * 0.45, radius * 1.8), metal).rotation.z =
        Math.PI / 2;
    };

    const bot = group(scene, 0, 0);
    const hips = group(bot, 0, 2.95);
    add(
      hips,
      lathe([
        [0.02, -0.3],
        [0.22, -0.24],
        [0.42, 0.05],
        [0.36, 0.2],
        [0.02, 0.22],
      ]),
      white,
      0,
      0,
      0,
      1,
      1,
      0.66
    );
    for (let index = 0; index < 5; index += 1) {
      add(
        hips,
        new THREE.TorusGeometry(0.24 - Math.abs(index - 2) * 0.008, 0.07, 12, 32),
        black,
        0,
        0.26 + index * 0.13,
        0,
        1,
        0.75,
        1
      ).rotation.x = Math.PI / 2;
    }
    add(hips, cylinder(0.17, 0.17, 0.8), metal, 0, 0.5);

    const chest = group(hips, 0, 0.82);
    add(
      chest,
      lathe([
        [0.02, 0],
        [0.3, 0.05],
        [0.48, 0.34],
        [0.7, 0.82],
        [0.66, 1.08],
        [0.3, 1.24],
        [0.02, 1.26],
      ]),
      white,
      0,
      0,
      0,
      1,
      1,
      0.62
    );
    add(chest, sphere(0.075), amber, 0, 0.3, 0.29);
    add(chest, box(0.5, 0.035, 0.05), black, 0, 0.86, 0.43);

    const neck = group(chest, 0, 1.22);
    add(neck, cylinder(0.13, 0.17, 0.34), black, 0, 0.12);
    const head = group(neck, 0, 0.46);
    head.scale.setScalar(0.84);
    add(head, sphere(0.38), white, 0, 0, -0.03, 0.95, 1.12, 1);
    add(
      head,
      new THREE.SphereGeometry(0.38, 40, 28, 0, Math.PI * 2, 0, 1.45),
      white,
      0,
      0,
      -0.03,
      0.95,
      1.12,
      1
    );
    const visor = add(head, sphere(0.34), black, 0, -0.01, 0.23, 0.8, 0.68, 0.42);
    visor.rotation.z = -0.1;
    visor.rotation.x = -0.04;
    add(head, sphere(0.18), white, 0, -0.23, 0.16, 0.84, 0.52, 0.6);
    const eyeGlow = new THREE.MeshStandardMaterial({
      color: 0xf2b705,
      emissive: 0x9b5800,
      emissiveIntensity: 1.5,
      metalness: 0.1,
      roughness: 0.2,
    });
    const eyes = [-1, 1].map((side) => {
      const eye = add(head, sphere(0.04), eyeGlow, side * 0.11, 0.045, 0.35, 1.25, 0.58, 0.5);
      eye.userData.openHeight = eye.scale.y;
      return eye;
    });
    [-0.04, 0, 0.04].forEach((x) =>
      add(head, box(0.026, 0.01, 0.008), metal, x, -0.23, 0.275)
    );
    [-1, 1].forEach((side) => {
      add(head, cylinder(0.09, 0.09, 0.06), metal, side * 0.355, -0.02).rotation.z =
        Math.PI / 2;
    });

    const limbs = [-1, 1].map((side) => {
      const shoulder = group(chest, side * 0.82, 0.92);
      joint(shoulder, 0.19);
      add(shoulder, sphere(0.25), white, side * 0.03, 0.03, 0, 0.95, 1, 0.9);
      shell(shoulder, 0.95, 0.19, 0.17, 0.11);
      add(shoulder, sphere(0.22), white, 0, -0.45, 0.12, 0.82, 1.8, 0.72);
      const elbow = group(shoulder, 0, -1);
      joint(elbow, 0.13);
      shell(elbow, 0.95, 0.17, 0.14, 0.08);
      add(elbow, sphere(0.18), white, 0, -0.44, 0.12, 0.78, 1.8, 0.68);
      const wrist = group(elbow, 0, -1);
      add(wrist, sphere(0.085), black);
      add(wrist, sphere(0.14), black, 0, -0.17, 0, 0.55, 1.15, 0.85);
      const fingers = [-0.078, -0.026, 0.026, 0.078].map((offset) => {
        const finger = group(wrist, 0, -0.28, offset);
        add(finger, cylinder(0.027, 0.022, 0.2), black, 0, -0.08);
        return finger;
      });
      add(wrist, cylinder(0.028, 0.022, 0.18), metal, -side * 0.04, -0.17, 0.14).rotation.x =
        -0.6;

      const hip = group(hips, side * 0.32, -0.1);
      joint(hip, 0.19);
      shell(hip, 1.35, 0.27, 0.24, 0.14);
      add(hip, sphere(0.25), white, 0, -0.62, 0.15, 0.88, 2, 0.72);
      const knee = group(hip, 0, -1.38);
      joint(knee, 0.16);
      add(knee, sphere(0.13), white, 0, 0, 0.12, 1, 1.2, 0.6);
      shell(knee, 1.3, 0.19, 0.2, 0.09);
      add(knee, sphere(0.2), white, 0, -0.62, 0.12, 0.78, 2, 0.65);
      const ankle = group(knee, 0, -1.32);
      joint(ankle, 0.1);
      add(ankle, sphere(0.2), white, 0, -0.11, 0.2, 1, 0.62, 1.55);
      add(ankle, box(0.34, 0.055, 0.58), black, 0, -0.22, 0.16);
      return { side, shoulder, elbow, wrist, fingers, hip, knee, ankle };
    });

    const floor = add(
      scene,
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    floor.receiveShadow = true;
    container.appendChild(renderer.domElement);

    let pointerX = 0;
    const onPointerMove = (event) => {
      pointerX = event.clientX / window.innerWidth - 0.5;
    };
    window.addEventListener('pointermove', onPointerMove);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;
    let lastTime = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    let elapsed = 0;
    let movement = 'idle';
    let nextMovementAt = 4.5;
    const moveToward = (object, axis, target, amount) => {
      object.rotation[axis] += (target - object.rotation[axis]) * amount;
    };

    const animate = (time = 0) => {
      const delta = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      if (!reducedMotion) elapsed += delta;
      const k = elapsed;
      const smoothing = reducedMotion ? 1 : 1 - Math.exp(-delta * 5);
      const width = container.clientWidth || 300;
      const height = container.clientHeight || 320;
      if (width !== lastWidth || height !== lastHeight) {
        lastWidth = width;
        lastHeight = height;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }

      if (!reducedMotion && k > nextMovementAt) {
        if (movement !== 'idle') {
          movement = 'idle';
          nextMovementAt = k + 1.2;
        } else {
          if (!animate.queue?.length) {
            animate.queue = [
              'walk',
              'ripple',
              'greet',
              'count',
              'look',
              'both',
              'point',
              'fist',
              'turn',
              'salute',
              'watch',
              'nod',
              'clap',
              'stretch',
              'dance',
              'bow',
            ]
              .sort(() => Math.random() - 0.5)
              .concat('inspect');
          }
          movement = animate.queue.pop();
          animate.movementStartedAt = k;
          nextMovementAt = k + (movement === 'count' ? 6 : movement === 'dance' ? 6.5 : 4.5);
        }
      }

      const is = (name) => movement === name;
      const walking = is('walk') || is('dance');
      const phase = k * 3.6;
      const breathing = Math.sin(k * 1.6);
      const movementTime = k - (animate.movementStartedAt || 0);
      const closeUp = ['inspect', 'both', 'ripple', 'count', 'fist'].includes(movement);
      animate.walkBlend = (animate.walkBlend || 0) + ((walking ? 1 : 0) - (animate.walkBlend || 0)) * smoothing;
      const gait = animate.walkBlend;
      const blinkPhase = k % 4.8;
      const blink = Math.max(0, 1 - Math.abs(blinkPhase - 4.55) / 0.11);
      eyes.forEach((eye) => {
        eye.scale.y = eye.userData.openHeight * (1 - blink * 0.9);
      });

      hips.position.y = 2.95 + gait * (Math.abs(Math.cos(phase)) * 0.07 - 0.06) + breathing * 0.008;
      moveToward(hips, 'y', gait * Math.sin(phase) * (is('dance') ? 0.1 : 0.07), smoothing);
      moveToward(
        hips,
        'z',
        is('dance') ? Math.sin(k * 3) * 0.12 : walking ? 0 : Math.sin(k * 0.6) * 0.015,
        smoothing
      );
      moveToward(
        chest,
        'y',
        is('point') ? -0.2 : -gait * Math.sin(phase) * (is('dance') ? 0.14 : 0.1),
        smoothing
      );
      moveToward(chest, 'x', is('bow') ? 0.28 : walking ? 0.05 : breathing * 0.012, smoothing);
      moveToward(chest, 'z', is('dance') ? Math.sin(k * 3 + 0.7) * 0.1 : 0, smoothing);
      moveToward(
        head,
        'y',
        is('look')
          ? Math.sin(k * 1.3) * 0.75
          : is('inspect')
            ? 0.45
            : is('watch')
              ? -0.35
              : pointerX * 0.6 - 0.16,
        smoothing
      );
      moveToward(
        head,
        'x',
        is('nod')
          ? 0.18 + Math.sin(movementTime * 5) * 0.22
          : is('bow')
            ? 0.55
            : is('inspect') || is('watch')
              ? 0.35
              : is('both') || (closeUp && !is('ripple'))
                ? 0.25
                : 0,
        smoothing
      );

      limbs.forEach((limb) => {
        const { side } = limb;
        const right = side > 0;
        const legPhase = phase + (right ? Math.PI : 0);
        const swing = Math.sin(legPhase);
        moveToward(limb.hip, 'x', gait * swing * 0.38, smoothing);
        moveToward(limb.knee, 'x', 0.03 + gait * Math.max(0, -Math.cos(legPhase)) * 0.7, smoothing);
        moveToward(
          limb.ankle,
          'x',
          -0.03 - gait * (swing * 0.1 + Math.max(0, -Math.cos(legPhase)) * 0.2),
          smoothing
        );
        moveToward(limb.hip, 'z', side * 0.02, smoothing);
        moveToward(limb.ankle, 'z', -side * 0.02, smoothing);

        let shoulderX = -gait * swing * 0.32;
        let shoulderZ = 0.14 + breathing * 0.008;
        let elbowX = -0.2 - gait * (0.15 - swing * 0.12);
        let elbowZ = 0;
        let wristY = 0;
        let fingerCurl = () => 0.3;

        if (is('inspect') && right) {
          shoulderX = -0.55;
          elbowX = -1.5;
          wristY = Math.sin(k * 2) * 1.2;
          fingerCurl = (index) => 0.3 + Math.max(0, Math.sin(k * 3 + index * 0.7)) * 0.9;
        }
        if (is('both')) {
          shoulderX = -0.5;
          elbowX = -1.55;
          wristY = Math.sin(k * 1.8) * 1.4;
          fingerCurl = () => 0.15;
        }
        if (is('ripple')) {
          shoulderX = -0.6;
          elbowX = -1.45;
          shoulderZ = 0.25;
          wristY = 1.4;
          fingerCurl = (index) => 0.2 + Math.max(0, Math.sin(k * 5 - index * 0.9)) * 1.3;
        }
        if (is('fist')) {
          shoulderX = -0.45;
          elbowX = -1.6;
          wristY = 0.6;
          fingerCurl = () => 0.1 + ((Math.sin(k * 2.6) + 1) * 0.75);
        }
        if (is('count') && right) {
          shoulderX = -0.7;
          elbowX = -1.7;
          wristY = 1.4;
          fingerCurl = (index) => (index < Math.floor(movementTime) ? 0 : 1.6);
        }
        if (is('point') && right) {
          shoulderX = -1.45;
          elbowX = -0.05;
          shoulderZ = 0.05;
          fingerCurl = (index) => (index === 3 ? 0 : 1.6);
        }
        if (is('watch') && !right) {
          shoulderX = -0.5;
          elbowX = -1.6;
          elbowZ = -0.75;
          wristY = 1.4;
        }
        if (is('greet') && right) {
          shoulderZ = 1.2;
          shoulderX = 0;
          elbowX = 0;
          elbowZ = 1.7 + Math.sin(k * 5) * 0.25;
          wristY = -1.4;
          fingerCurl = () => 0;
        }
        if (is('salute') && right) {
          shoulderZ = 1.25;
          shoulderX = -0.35;
          elbowX = 0;
          elbowZ = 2.3;
          wristY = 0;
          fingerCurl = () => 0;
        }
        if (is('clap')) {
          shoulderX = -0.9;
          shoulderZ = -0.7 - Math.abs(Math.sin(k * 4)) * 0.25;
          elbowX = -1.35;
          wristY = 0.2;
          fingerCurl = () => 0.1;
        }
        if (is('stretch')) {
          shoulderX = 0;
          shoulderZ = 2.6;
          elbowX = -0.65;
          wristY = Math.sin(k * 2) * 0.15;
          fingerCurl = () => 0;
        }
        if (is('dance')) {
          shoulderX = -0.7 - Math.sin(k * 4 + side) * 0.2;
          shoulderZ = 0.45 + Math.sin(k * 3 + side) * 0.4;
          elbowX = -1.05 + Math.sin(k * 4 + side) * 0.18;
          wristY = Math.sin(k * 5 + side) * 0.3;
          fingerCurl = () => 0.2;
        }

        moveToward(limb.shoulder, 'x', shoulderX, smoothing);
        moveToward(limb.shoulder, 'z', side * shoulderZ, smoothing);
        moveToward(limb.elbow, 'x', elbowX, smoothing);
        moveToward(limb.elbow, 'z', side * elbowZ, smoothing);
        moveToward(limb.wrist, 'y', side * wristY, smoothing);
        limb.fingers.forEach((finger, index) =>
          moveToward(finger, 'z', -side * fingerCurl(index), smoothing)
        );
      });

      moveToward(bot, 'y', is('turn') ? Math.sin(movementTime * 1.4) * 1.1 : closeUp ? -0.1 : -0.42 + pointerX * 0.3, smoothing);
      animate.cameraDistance = animate.cameraDistance || 14.6;
      animate.cameraTargetY = animate.cameraTargetY || 2.9;
      animate.cameraDistance += ((closeUp ? 9.2 : 14.6) - animate.cameraDistance) * smoothing * 0.6;
      animate.cameraTargetY += ((closeUp ? 3.8 : 2.9) - animate.cameraTargetY) * smoothing * 0.6;
      camera.position.set(0, animate.cameraTargetY + 0.5, animate.cameraDistance);
      camera.lookAt(0, animate.cameraTargetY, 0);
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((item) => item.dispose());
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div className="cp-mod-robot" ref={mountRef} role="img" aria-label="Animated humanoid robot">
      {renderError && <p className="cp-mod-robot-error">3D robot unavailable: {renderError}</p>}
    </div>
  );
}

function useAnimatedCount(value, key, reducedMotion) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reducedMotion) return undefined;
    let frameId = 0;
    const startedAt = performance.now();
    const tick = (time) => {
      const progress = Math.min((time - startedAt) / 1200, 1);
      setCount(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, key, reducedMotion]);

  return reducedMotion ? value : count;
}

function LabInstrument({ index, moduleId, value, onValueChange }) {
  const currentValue = Number(value);
  const outputValue =
    index === 0
      ? moduleId === 1
        ? `${currentValue} V ÷ 1 kΩ = ${currentValue} mA`
        : `Input level ${currentValue} / 12`
      : index === 1
        ? moduleId === 1
          ? currentValue
            ? 'Base HIGH: LED on'
            : 'Base LOW: LED off'
          : currentValue
            ? 'Output ON'
            : 'Output OFF'
        : moduleId === 1
          ? `In ${currentValue} V → out ${currentValue >= 7 ? 5 : Math.max(0, currentValue - 2)} V`
          : `Signal strength ${currentValue} / 12`;
  const meterNeedle = currentValue * 15 - 90;
  const barLevel =
    index === 2 && moduleId === 1
      ? (currentValue >= 7 ? 5 : Math.max(0, currentValue - 2)) * 2
      : currentValue;

  return (
    <>
      {index === 0 && (
        <svg viewBox="0 0 200 110" fill="none" stroke="#0d0e12" strokeWidth="3" aria-hidden="true">
          <path d="M20 100A80 80 0 01180 100" />
          <path d="M29 63l10 5M60 31l6 10M100 20v12M140 31l-6 10M171 63l-10 5" />
          <path
            className="cp-mod-needle"
            d="M100 100V32"
            stroke="#e5a800"
            strokeWidth="5"
            style={{ transform: `rotate(${meterNeedle}deg)` }}
          />
          <circle cx="100" cy="100" r="7" fill="#0d0e12" />
        </svg>
      )}
      {index === 1 && (
        <span className={`cp-mod-led ${currentValue ? 'on' : ''}`} aria-hidden="true" />
      )}
      {index === 2 && (
        <div className="cp-mod-bars" aria-hidden="true">
          {Array.from({ length: 12 }, (_, barIndex) => (
            <i
              key={barIndex}
              className={barIndex < barLevel ? 'on' : ''}
              style={{ height: `${30 + barIndex * 6}%` }}
            />
          ))}
        </div>
      )}
      {index === 1 ? (
        <button className="cp-mod-switch" type="button" onClick={() => onValueChange(currentValue ? 0 : 1)}>
          {currentValue ? 'Switch off' : 'Switch on'}
        </button>
      ) : (
        <input
          type="range"
          min="0"
          max="12"
          value={currentValue}
          aria-label={`Lab ${index + 1} input`}
          onChange={(event) => onValueChange(Number(event.target.value))}
        />
      )}
      <output>{outputValue}</output>
    </>
  );
}

export default function ModulesCommandCenter({
  course,
  phases,
  activePhaseIdx,
  setActivePhaseIdx,
  activeModuleIdx,
  setActiveModuleIdx,
  activePhase,
  activeModule,
  moduleProgressMap,
  moduleDetail,
  moduleDetailLoading,
  moduleDetailError,
  activeLesson,
  onOpenLesson,
  onCompleteLesson,
  onRunLab,
  onSubmitMiniProject,
  onOpenStudio,
}) {
  const [slideState, setSlideState] = useState({ moduleId: null, index: 0 });
  const [missionState, setMissionState] = useState({ moduleId: null, index: 0 });
  const [openLabIdx, setOpenLabIdx] = useState(0);
  const [labValues, setLabValues] = useState([6, 0, 9]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const railRef = useRef(null);
  const copyRef = useRef(null);
  const missionRef = useRef(null);

  const moduleId = activeModule.moduleId;
  const slideIdx = slideState.moduleId === moduleId ? slideState.index : 0;
  const selectedMissionIndex = missionState.moduleId === moduleId ? missionState.index : 0;
  const changeSlide = (update) => {
    setSlideState((current) => {
      const currentIndex = current.moduleId === moduleId ? current.index : 0;
      return {
        moduleId,
        index: typeof update === 'function' ? update(currentIndex) : update,
      };
    });
  };
  const details = moduleDetail?.module?.moduleId === moduleId ? moduleDetail : null;
  const lessons = details?.lessons || [];
  const labs = details?.labs || [];
  const miniProject = details?.miniProject || {};
  const moduleProgress = moduleProgressMap[moduleId] || {};
  const totalModules = course.totalModules;
  const totalLabs = course.totalLabs;
  const totalCourseUnits = course.totalLessons + course.totalLabs + course.totalMiniProjects;
  const totalModuleUnits = activeModule.lessonsTotal + activeModule.labsTotal + 1;
  const doneUnits =
    (moduleProgress.lessonsCompleted || 0) +
    (moduleProgress.labsCompleted || 0) +
    (moduleProgress.miniProjectStatus === 'completed' ? 1 : 0);
  const modulePercent = Math.min(100, Math.round((doneUnits / totalModuleUnits) * 100));
  const progressEntries = Object.values(moduleProgressMap);
  const totalDoneUnits = progressEntries.reduce(
    (sum, progress) =>
      sum +
      (progress.lessonsCompleted || 0) +
      (progress.labsCompleted || 0) +
      (progress.miniProjectStatus === 'completed' ? 1 : 0),
    0
  );
  const overallPercent = Math.min(100, Math.round((totalDoneUnits / totalCourseUnits) * 100));
  const completedModules = phases
    .flatMap((phase) => phase.modules)
    .filter((module) => {
      const progress = moduleProgressMap[module.moduleId] || {};
      return (
        progress.lessonsCompleted >= module.lessonsTotal &&
        progress.labsCompleted >= module.labsTotal &&
        progress.miniProjectStatus === 'completed'
      );
    }).length;
  const validatedLabs = progressEntries.reduce(
    (sum, progress) => sum + (progress.labsCompleted || 0),
    0
  );
  const completedModuleCount = useAnimatedCount(totalModules, moduleId, reducedMotion);
  const completedLabCount = useAnimatedCount(totalLabs, moduleId, reducedMotion);
  const moduleCards = activePhase.modules;
  const activeMissionIndex = Math.max(
    0,
    lessons.findIndex((lesson) => lesson.lessonNumber === activeLesson?.lessonNumber)
  );
  const slideContent = [
    { title: activeModule.title, subtitle: `Start with: ${lessons[0]?.title || ''}` },
    { title: 'You will build', subtitle: miniProject.title || activeModule.miniProjectTitle },
    { title: 'Lab bench', subtitle: labs.map((lab) => lab.title).join(', ') },
  ];

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setReducedMotion(mediaQuery.matches);
    updateMotionPreference();
    mediaQuery.addEventListener?.('change', updateMotionPreference);
    return () => mediaQuery.removeEventListener?.('change', updateMotionPreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const intervalId = window.setInterval(() => {
      if (!copyRef.current?.matches(':hover, :focus-within')) {
        setSlideState((current) => {
          const currentIndex = current.moduleId === moduleId ? current.index : 0;
          return { moduleId, index: (currentIndex + 1) % 3 };
        });
      }
    }, 4500);
    return () => window.clearInterval(intervalId);
  }, [moduleId, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || !missionRef.current) return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('seen');
          observer.unobserve(entry.target);
        }
      });
    });
    missionRef.current.classList.remove('seen');
    missionRef.current.classList.add('rvl');
    observer.observe(missionRef.current);
    return () => observer.disconnect();
  }, [moduleId, reducedMotion, lessons.length]);

  const updateLabValue = (index, value) => {
    setLabValues((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };

  const setTilt = (event) => {
    if (reducedMotion) return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 12;
    const rotateX = (0.5 - (event.clientY - bounds.top) / bounds.height) * 12;
    card.style.transform = `perspective(600px) rotateY(${rotateY}deg) rotateX(${rotateX}deg)`;
  };

  const clearTilt = (event) => {
    event.currentTarget.style.transform = '';
  };

  const scrollRail = (direction) => {
    railRef.current?.scrollBy({
      left: direction * 420,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const selectPhase = (index) => {
    setActivePhaseIdx(index);
    setActiveModuleIdx(0);
  };

  const selectMission = (lesson, index) => {
    setMissionState({ moduleId, index });
    onOpenLesson(lesson);
  };

  const missionSelectedIndex =
    activeLesson && lessons.length ? activeMissionIndex : selectedMissionIndex;
  const moduleCompletionPercent = Math.min(100, (completedModules / totalModules) * 100);
  const labCompletionPercent = Math.min(100, (validatedLabs / totalLabs) * 100);

  return (
    <div className="cp-mod-ref fresh">
      <i className="cp-mod-chrome" aria-hidden="true" />
      <i className="cp-mod-chrome" aria-hidden="true" />
      <div className="cp-mod-w">
        <nav className="cp-mod-nav" aria-label="Course">
          <b>CareerPluse</b>
          <span>Robotics &amp; IoT</span>
        </nav>

        <header className="cp-mod-cover">
          <div className="cp-mod-copy" ref={copyRef}>
            <p className="cp-mod-phase-label">
              Phase {activePhaseIdx + 1}: {activePhase.title}
            </p>
            <p className="cp-mod-module-label">Module {moduleId} of {totalModules}</p>
            <div className="cp-mod-slides" aria-live="polite">
              {slideContent.map((slide, index) => (
                <div className={index === slideIdx ? 'on' : ''} key={`${moduleId}-${index}`}>
                  <h1>{slide.title}</h1>
                  <p>{slide.subtitle}</p>
                </div>
              ))}
            </div>
            <div className="cp-mod-controls">
              <button
                type="button"
                onClick={() => changeSlide((current) => (current + 2) % 3)}
                aria-label="Previous slide"
              >
                ‹
              </button>
              <span className="cp-mod-dots" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <i className={index === slideIdx ? 'on' : ''} key={index} />
                ))}
              </span>
              <button
                type="button"
                onClick={() => changeSlide((current) => (current + 1) % 3)}
                aria-label="Next slide"
              >
                ›
              </button>
            </div>
          </div>

          <div className="cp-mod-stage">
            <i className="cp-mod-orbit" aria-hidden="true" />
            <i className="cp-mod-orbit o2" aria-hidden="true" />
            <HumanoidRobotCanvas />
          </div>
        </header>

        <div className="cp-mod-stats">
          <div className="cp-mod-stat" key={`modules-${moduleId}`}>
            <b>{completedModuleCount}</b>
            <span>Modules</span>
            <small>{completedModules} completed</small>
            <i className="cp-mod-mini"><u style={{ width: `${moduleCompletionPercent}%` }} /></i>
          </div>
          <div className="cp-mod-meter" key={`progress-${moduleId}`}>
            <div className="cp-mod-ring" style={{ '--v': modulePercent }}>
              <b>{modulePercent}%</b>
            </div>
            <div>
              <b>
                {totalModuleUnits - Math.round((modulePercent / 100) * totalModuleUnits)} steps left in this module
              </b>
              <div>Whole course: {overallPercent}% complete</div>
            </div>
          </div>
          <div className="cp-mod-stat" key={`labs-${moduleId}`}>
            <b>{completedLabCount}</b>
            <span>Labs</span>
            <small>{validatedLabs} validated</small>
            <i className="cp-mod-mini"><u style={{ width: `${labCompletionPercent}%` }} /></i>
          </div>
        </div>

        <div className="cp-mod-tick" aria-hidden="true">
          <div>
            {Array.from({ length: 4 }, (_, index) => (
              <span key={index}>
                Arduino · Sensors · Motors · MQTT · Computer vision · ROS 2 · Digital twins ·&nbsp;
              </span>
            ))}
          </div>
        </div>

        <div className="cp-mod-tabs">
          {phases.map((phase, index) => (
            <button
              className={index === activePhaseIdx ? 'on' : ''}
              type="button"
              key={phase.id}
              onClick={() => selectPhase(index)}
            >
              <small>Phase {index + 1}</small>
              {phase.title}
            </button>
          ))}
        </div>

        <div className="cp-mod-slider">
          <button type="button" onClick={() => scrollRail(-1)} aria-label="Scroll modules left">‹</button>
          <div className="cp-mod-rail" ref={railRef}>
            {moduleCards.map((module, index) => {
              const id = module.moduleId;
              const progress = moduleProgressMap[id] || {};
              const done =
                (progress.lessonsCompleted || 0) +
                (progress.labsCompleted || 0) +
                (progress.miniProjectStatus === 'completed' ? 1 : 0);
              const moduleUnits = module.lessonsTotal + module.labsTotal + 1;
              const percent = Math.min(100, Math.round((done / moduleUnits) * 100));
              return (
                <button
                  className={`cp-mod-card ${index === activeModuleIdx ? 'on' : ''}`}
                  type="button"
                  key={`${moduleId}-${id}`}
                  onClick={() => setActiveModuleIdx(index)}
                  onPointerMove={setTilt}
                  onPointerLeave={clearTilt}
                >
                  <b>{id}</b>
                  <span>{module.title}<small>{percent}% done</small></span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => scrollRail(1)} aria-label="Scroll modules right">›</button>
        </div>

        {moduleDetailError ? (
          <div className="cp-mod-detail-error" role="alert">
            <p>Module details could not be loaded.</p>
            <small>{moduleDetailError}</small>
          </div>
        ) : (
          <main className="cp-mod-cols" ref={missionRef}>
            <section>
              <h2>Mission path</h2>
              {moduleDetailLoading && !details ? (
                <p className="cp-mod-loading" role="status">Loading missions…</p>
              ) : (
                <div className="cp-mod-path">
                  {lessons.map((lesson, index) => {
                    const isDone = lesson.status === 'completed';
                    const isSelected = index === missionSelectedIndex;
                    return (
                      <div
                        className={`cp-mod-node ${isDone ? 'done' : ''} ${isSelected ? 'sel' : ''}`}
                        key={`${moduleId}-${lesson.lessonNumber}`}
                      >
                        <span className="cp-mod-dot">{isDone ? '✓' : index + 1}</span>
                        <div className="cp-mod-node-card">
                          <button
                            type="button"
                            onClick={() => selectMission(lesson, index)}
                          >
                            {lesson.title}
                          </button>
                          {isSelected && (
                            <div className="cp-mod-brief">
                              <p>{lesson.content || `Interactive engineering mission covering ${lesson.title}.`}</p>
                              <button
                                className="cp-mod-action"
                                type="button"
                                onClick={() =>
                                  onOpenStudio
                                    ? onOpenStudio(activeModule.moduleId, 'lessons')
                                    : onOpenLesson?.(lesson.lessonNumber)
                                }
                              >
                                {isDone ? 'Open Module ✓' : 'Open Module'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section>
              <h2>Lab bench</h2>
              {moduleDetailLoading && !details ? (
                <p className="cp-mod-loading" role="status">Loading lab bench…</p>
              ) : (
                <>
                  {labs.map((lab, index) => {
                    const isOpen = openLabIdx === index;
                    const value = labValues[index] ?? [6, 0, 9][index];
                    return (
                      <div
                        className={`cp-mod-lab ${lab.passed ? 'done' : ''} ${isOpen ? 'open' : ''}`}
                        key={lab.labNumber}
                      >
                        <button
                          className="cp-mod-lab-head"
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenLabIdx(isOpen ? -1 : index)}
                        >
                          <span>
                            <small>Lab {index + 1}{lab.passed ? ', validated ✓' : ''}</small>
                            <strong>{lab.title}</strong>
                          </span>
                          <i aria-hidden="true">▾</i>
                        </button>
                        <div className="cp-mod-lab-body">
                          <div>
                            <div className="cp-mod-io">
                              <LabInstrument
                                index={index}
                                moduleId={moduleId}
                                value={value}
                                onValueChange={(next) => updateLabValue(index, next)}
                              />
                            </div>
                            <button
                              className="cp-mod-action cp-mod-lab-action"
                              type="button"
                              onClick={() =>
                                onOpenStudio
                                  ? onOpenStudio(activeModule.moduleId, 'labs')
                                  : onRunLab?.(lab.labNumber)
                              }
                            >
                              {lab.passed ? 'Open Lab ✓' : 'Open Lab'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div
                    className="cp-mod-build"
                    onPointerMove={setTilt}
                    onPointerLeave={clearTilt}
                  >
                    <p>Module build</p>
                    <h3>{miniProject.title || activeModule.miniProjectTitle}</h3>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                      <button
                        className="cp-mod-action"
                        type="button"
                        onClick={() =>
                          onOpenStudio
                            ? onOpenStudio(activeModule.moduleId, 'project')
                            : onSubmitMiniProject?.()
                        }
                      >
                        {miniProject.status === 'completed' ? 'Open Project ✓' : 'Open Project'}
                      </button>
                      <button
                        className="cp-mod-action"
                        type="button"
                        style={{
                          background: '#ffffff',
                          color: '#0d0f12',
                          border: '1px solid #0d0f12',
                        }}
                        onClick={() => onOpenStudio?.(activeModule.moduleId, 'assessment')}
                      >
                        Open Assessment
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
