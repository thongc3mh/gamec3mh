import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface ThreeDStageCanvasProps {
  mode: 'hero' | 'arena';
  phase: 'READY' | 'RUNNING' | 'WINNER';
  progress?: number; // 0..1 during RUNNING
  accentColor?: string;
  shakeIntensity?: number; // 0..1
  className?: string;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _dummyObj = new THREE.Object3D();
const _targetCamPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();
const _tmpColor = new THREE.Color();

const CAPSULE_COLORS = [
  0x3b82f6,
  0xf59e0b,
  0xef4444,
  0x10b981,
  0x8b5cf6,
  0xec4899,
  0x06b6d4,
  0xf97316,
];

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const ThreeDStageCanvas: React.FC<ThreeDStageCanvasProps> = ({
  mode,
  phase,
  progress = 0,
  accentColor = '#2563EB',
  shakeIntensity = 0,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Mutable live props read directly inside animation loop without recreating WebGL context
  const liveRef = useRef({
    mode,
    phase,
    progress,
    accentColor,
    shakeIntensity,
    pointerX: 0,
    pointerY: 0,
  });

  liveRef.current.mode = mode;
  liveRef.current.phase = phase;
  liveRef.current.progress = progress;
  liveRef.current.accentColor = accentColor;
  liveRef.current.shakeIntensity = shakeIntensity;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(180, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(0x090f1e);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(0x090f1e, 0.048);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 3.4, 8.2);
    camera.lookAt(0, 1.0, 0);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3-point Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e1b4b, 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.1);
    keyLight.position.set(5, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Track geometries & materials for clean disposal
    const disposables: { dispose: () => void }[] = [envRT];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // --- 1. Stage Floor & Glowing Arena Grid ---
    const floorGeo = track(new THREE.CylinderGeometry(14, 14, 0.4, 48));
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.32,
        metalness: 0.65,
      })
    );
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(26, 26, 0x3b82f6, 0x1e293b);
    gridHelper.position.y = 0.02; // Offset >= 0.02 to avoid Z-fighting
    scene.add(gridHelper);

    // --- 2. Composite 3D Game Show Podium (5-part THREE.Group, bottom-center grounded at y=0) ---
    const podiumGroup = new THREE.Group();
    const darkMarbleMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 })
    );
    const brushedGoldMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.18, metalness: 0.92 })
    );
    const neonRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x2563eb,
        emissiveIntensity: 1.5,
        roughness: 0.25,
        metalness: 0.5,
      })
    );

    const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.85, 0.28, 40)), darkMarbleMat);
    tier1.position.y = 0.14;
    tier1.receiveShadow = true;
    podiumGroup.add(tier1);

    const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.95, 2.15, 0.24, 40)), darkMarbleMat);
    tier2.position.y = 0.4;
    tier2.receiveShadow = true;
    podiumGroup.add(tier2);

    const goldRim = new THREE.Mesh(track(new THREE.TorusGeometry(2.05, 0.055, 16, 48)), brushedGoldMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.52;
    podiumGroup.add(goldRim);

    const neonHalo = new THREE.Mesh(track(new THREE.TorusGeometry(2.72, 0.04, 14, 56)), neonRingMat);
    neonHalo.rotation.x = Math.PI / 2;
    neonHalo.position.y = 0.28;
    podiumGroup.add(neonHalo);

    const centerDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.45, 1.45, 0.06, 36)),
      track(new THREE.MeshStandardMaterial({ color: 0x0b1326, roughness: 0.2, metalness: 0.85 }))
    );
    centerDisc.position.y = 0.55;
    podiumGroup.add(centerDisc);
    scene.add(podiumGroup);

    // --- 3. Twin 3D Spotlight Towers with Volumetric Beams (6 parts) ---
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const towerPivots: THREE.Group[] = [];
    [-4.3, 4.3].forEach((xPos, idx) => {
      const tower = new THREE.Group();
      tower.position.set(xPos, 0, -2.2);

      const post = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.12, 0.18, 2.6, 16)),
        darkMarbleMat
      );
      post.position.y = 1.3;
      tower.add(post);

      const collar = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.2, 0.04, 12, 24)),
        brushedGoldMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 2.55;
      tower.add(collar);

      const headPivot = new THREE.Group();
      headPivot.position.y = 2.65;

      const lampHousing = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.3, 0.52, 20)),
        brushedGoldMat
      );
      lampHousing.rotation.z = idx === 0 ? -Math.PI / 3 : Math.PI / 3;
      headPivot.add(lampHousing);

      const beamCone = new THREE.Mesh(
        track(new THREE.ConeGeometry(1.5, 6.4, 24, 1, true)),
        beamMat
      );
      beamCone.position.set(idx === 0 ? 2.5 : -2.5, -1.6, 1.1);
      beamCone.rotation.z = idx === 0 ? Math.PI / 3 : -Math.PI / 3;
      beamCone.rotation.x = 0.25;
      headPivot.add(beamCone);

      tower.add(headPivot);
      towerPivots.push(headPivot);
      scene.add(tower);
    });

    // --- 4. Composite 3D Golden Winner Trophy (7 parts via LatheGeometry + Torus + Star Crest) ---
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 0.58, 0);

    const trophyPedestal = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.42, 0.54, 0.36, 24)),
      darkMarbleMat
    );
    trophyPedestal.position.y = 0.18;
    trophyPedestal.castShadow = true;
    trophyGroup.add(trophyPedestal);

    const trophyNeck = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.26, 0.42, 20)),
      brushedGoldMat
    );
    trophyNeck.position.y = 0.56;
    trophyGroup.add(trophyNeck);

    // LatheGeometry sculpted chalice profile
    const cupPoints = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.24, 0.05),
      new THREE.Vector2(0.18, 0.22),
      new THREE.Vector2(0.45, 0.65),
      new THREE.Vector2(0.58, 1.05),
      new THREE.Vector2(0.62, 1.18),
      new THREE.Vector2(0.55, 1.18),
      new THREE.Vector2(0.44, 0.72),
      new THREE.Vector2(0.01, 0.45),
    ];
    const cupGeo = track(new THREE.LatheGeometry(cupPoints, 32));
    const cupMesh = new THREE.Mesh(cupGeo, brushedGoldMat);
    cupMesh.position.y = 0.72;
    cupMesh.castShadow = true;
    trophyGroup.add(cupMesh);

    // Twin trophy handles
    [-1, 1].forEach((side) => {
      const handle = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.28, 0.045, 12, 24, Math.PI * 1.15)),
        brushedGoldMat
      );
      handle.position.set(side * 0.54, 1.48, 0);
      handle.rotation.z = side === 1 ? -Math.PI * 0.55 : Math.PI * 0.45;
      trophyGroup.add(handle);
    });

    // Floating crystalline star crest inside/above chalice
    const crestGeo = track(new THREE.OctahedronGeometry(0.28, 0));
    const crestMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.4,
        roughness: 0.1,
        metalness: 0.9,
      })
    );
    const crestMesh = new THREE.Mesh(crestGeo, crestMat);
    crestMesh.position.y = 2.25;
    trophyGroup.add(crestMesh);

    scene.add(trophyGroup);

    // --- 5. Orbiting Composite 3D Lucky Capsules (3-part each) ---
    const capsulesGroup = new THREE.Group();
    const capsuleOrbitItems: { group: THREE.Group; baseAngle: number; radius: number; bobOffset: number }[] = [];
    const capTopGeo = track(new THREE.SphereGeometry(0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2));
    const capBottomGeo = track(new THREE.SphereGeometry(0.28, 20, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
    const capBeltGeo = track(new THREE.TorusGeometry(0.285, 0.032, 10, 28));
    const whiteGlossMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.15 })
    );

    CAPSULE_COLORS.forEach((hex, idx) => {
      const cg = new THREE.Group();
      const topMat = track(
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.22, metalness: 0.45 })
      );
      const topHalf = new THREE.Mesh(capTopGeo, topMat);
      const botHalf = new THREE.Mesh(capBottomGeo, whiteGlossMat);
      const belt = new THREE.Mesh(capBeltGeo, brushedGoldMat);
      belt.rotation.x = Math.PI / 2;

      cg.add(topHalf, botHalf, belt);
      cg.castShadow = true;

      const angle = (idx / CAPSULE_COLORS.length) * Math.PI * 2;
      const radius = 2.95 + (idx % 2) * 0.45;
      cg.position.set(Math.cos(angle) * radius, 1.35, Math.sin(angle) * radius);
      capsulesGroup.add(cg);
      capsuleOrbitItems.push({ group: cg, baseAngle: angle, radius, bobOffset: idx * 0.8 });
    });
    scene.add(capsulesGroup);

    // --- 6. Instanced 3D Confetti Sparkles (72 instances) ---
    const CONFETTI_COUNT = 72;
    const confettiGeo = track(new THREE.BoxGeometry(0.14, 0.08, 0.02));
    const confettiMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.3 })
    );
    const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI_COUNT);
    confettiMesh.frustumCulled = false;

    const confettiData = Array.from({ length: CONFETTI_COUNT }, (_, i) => {
      _tmpColor.setHex(CAPSULE_COLORS[i % CAPSULE_COLORS.length]);
      confettiMesh.setColorAt(i, _tmpColor);
      return {
        x: (Math.random() - 0.5) * 9,
        y: 0.5 + Math.random() * 5,
        z: (Math.random() - 0.5) * 7,
        speed: 0.7 + Math.random() * 1.4,
        rotSpeed: (Math.random() - 0.5) * 4,
        phase: Math.random() * Math.PI * 2,
      };
    });
    if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
    confettiMesh.computeBoundingSphere();
    scene.add(confettiMesh);

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(180, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      liveRef.current.pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      liveRef.current.pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop with software WebGL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let orbitAngle = 0;
    let trophyScale = mode === 'hero' ? 1 : 0.65;
    let trophyLift = mode === 'hero' ? 0 : -0.25;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const { mode: curMode, phase: curPhase, progress: curProg, accentColor: curHex, shakeIntensity: curShake, pointerX, pointerY } =
        liveRef.current;

      // Update accent neon color smoothly
      _tmpColor.set(curHex);
      neonRingMat.color.lerp(_tmpColor, 1 - Math.exp(-5 * delta));
      neonRingMat.emissive.lerp(_tmpColor, 1 - Math.exp(-5 * delta));
      beamMat.color.lerp(_tmpColor, 1 - Math.exp(-4 * delta));

      // Orbit speed ramps up dramatically during gameplay!
      const targetSpeed =
        curPhase === 'RUNNING'
          ? 0.9 + curProg * 3.8
          : curPhase === 'WINNER'
            ? 1.15
            : 0.45;
      orbitAngle += targetSpeed * delta;

      // Update capsules
      capsuleOrbitItems.forEach((item, idx) => {
        const a = item.baseAngle + orbitAngle;
        const r =
          curPhase === 'WINNER'
            ? item.radius + 0.65
            : curPhase === 'RUNNING'
              ? item.radius - curProg * 0.45
              : item.radius;
        item.group.position.x = Math.cos(a) * r;
        item.group.position.z = Math.sin(a) * r;
        item.group.position.y =
          1.25 + Math.sin(elapsed * (curPhase === 'RUNNING' ? 4.2 : 2.0) + item.bobOffset) * 0.28;
        item.group.rotation.y = a + elapsed * 0.9;
        item.group.rotation.z = Math.sin(elapsed * 2.2 + idx) * 0.25;
      });

      // Trophy presence: hero showcase or triumphant rise in WINNER
      const wantScale = curMode === 'hero' ? 1.0 : curPhase === 'WINNER' ? 1.18 : 0.62;
      const wantLift = curMode === 'hero' ? 0.05 : curPhase === 'WINNER' ? 0.25 : -0.3;
      trophyScale = THREE.MathUtils.damp(trophyScale, wantScale, 5.5, delta);
      trophyLift = THREE.MathUtils.damp(trophyLift, wantLift, 5.5, delta);

      trophyGroup.scale.setScalar(trophyScale);
      trophyGroup.position.y = 0.58 + trophyLift + Math.sin(elapsed * 1.8) * 0.06;
      trophyGroup.rotation.y += (curPhase === 'WINNER' ? 1.6 : 0.55) * delta;

      crestMesh.rotation.y -= 2.2 * delta;
      crestMesh.rotation.x = Math.sin(elapsed * 2.5) * 0.3;

      // Spotlight sweep
      towerPivots.forEach((pivot, i) => {
        const sweepFreq = curPhase === 'RUNNING' ? 2.8 : 1.1;
        pivot.rotation.y = Math.sin(elapsed * sweepFreq + i * Math.PI) * 0.42;
      });
      beamMat.opacity = curPhase === 'WINNER' ? 0.24 : curPhase === 'RUNNING' ? 0.19 : 0.12;

      // Update InstancedMesh 3D Confetti
      const confettiFallMult = curPhase === 'WINNER' ? 2.6 : curPhase === 'RUNNING' ? 1.5 : 0.7;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const c = confettiData[i];
        c.y -= c.speed * confettiFallMult * delta;
        if (c.y < 0.08) c.y = 5.4;
        _dummyObj.position.set(
          c.x + Math.sin(elapsed * 1.5 + c.phase) * 0.3,
          c.y,
          c.z + Math.cos(elapsed * 1.3 + c.phase) * 0.3
        );
        _dummyObj.rotation.set(
          elapsed * c.rotSpeed,
          elapsed * c.rotSpeed * 0.7,
          c.phase
        );
        const s = curPhase === 'WINNER' ? 1.35 : 0.85;
        _dummyObj.scale.set(s, s, s);
        _dummyObj.updateMatrix();
        confettiMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;

      // Smooth 3D Camera Choreography + 4D Climax Camera Shake
      const baseDist = curPhase === 'WINNER' ? 6.8 : curPhase === 'RUNNING' ? 7.6 - curProg * 1.2 : 8.2;
      const baseHeight = curPhase === 'WINNER' ? 3.0 : curPhase === 'RUNNING' ? 3.3 - curProg * 0.4 : 3.5;
      const camYaw =
        pointerX * 0.65 +
        (curPhase === 'RUNNING' ? Math.sin(elapsed * 0.8) * 0.75 : Math.sin(elapsed * 0.35) * 0.35);

      _targetCamPos.set(
        Math.sin(camYaw) * baseDist,
        baseHeight - pointerY * 0.45,
        Math.cos(camYaw) * baseDist
      );

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 4.5, delta);

      const shakeX = curShake > 0 ? Math.sin(elapsed * 52) * curShake * 0.14 : 0;
      const shakeY = curShake > 0 ? Math.cos(elapsed * 47) * curShake * 0.1 : 0;
      _lookAtPos.set(shakeX, 1.35 + shakeY, 0);
      camera.lookAt(_lookAtPos);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-slate-200 ${className}`}
      >
        <span className="text-xs font-medium">Sân khấu 3D trực quan</span>
      </div>
    );
  }

  return <div ref={mountRef} className={`relative overflow-hidden ${className}`} />;
};
