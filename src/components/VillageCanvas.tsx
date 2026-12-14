import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CameraMode, HUTS, HutDefinition, getHutDoorPosition } from '../data/huts';
import { buildVillageWorld } from '../scene/models';

export interface AutoWalkRequest {
  hut: HutDefinition;
  nonce: number;
}

interface VillageCanvasProps {
  cameraMode: CameraMode;
  activeHut: HutDefinition | null;
  autoWalkRequest: AutoWalkRequest | null;
  dpadKeysRef: React.MutableRefObject<Record<string, boolean>>;
  onNearbyHutChange: (hut: HutDefinition | null) => void;
  onOpenHut: (hut: HutDefinition) => void;
  onToggleCamera: () => void;
  onPlayerMove: (x: number, z: number, yaw: number) => void;
}

const _camTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function VillageCanvas({
  cameraMode,
  activeHut,
  autoWalkRequest,
  dpadKeysRef,
  onNearbyHutChange,
  onOpenHut,
  onToggleCamera,
  onPlayerMove,
}: VillageCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const cameraModeRef = useRef(cameraMode);
  const activeHutRef = useRef(activeHut);
  const onNearbyHutChangeRef = useRef(onNearbyHutChange);
  const onOpenHutRef = useRef(onOpenHut);
  const onToggleCameraRef = useRef(onToggleCamera);
  const onPlayerMoveRef = useRef(onPlayerMove);

  cameraModeRef.current = cameraMode;
  activeHutRef.current = activeHut;
  onNearbyHutChangeRef.current = onNearbyHutChange;
  onOpenHutRef.current = onOpenHut;
  onToggleCameraRef.current = onToggleCamera;
  onPlayerMoveRef.current = onPlayerMove;

  const autoWalkTargetRef = useRef<{ x: number; z: number; hut: HutDefinition } | null>(null);
  const sharathGroupRef = useRef<THREE.Group | null>(null);
  const dirtyFramesRef = useRef(10);

  useEffect(() => {
    if (!autoWalkRequest) return;
    const door = getHutDoorPosition(autoWalkRequest.hut, 4.4);
    autoWalkTargetRef.current = { x: door.x, z: door.z, hut: autoWalkRequest.hut };
    dirtyFramesRef.current = 10;
  }, [autoWalkRequest]);

  useEffect(() => {
    if (sharathGroupRef.current) {
      sharathGroupRef.current.visible = cameraMode === 'TPP';
      dirtyFramesRef.current = 10;
    }
  }, [cameraMode]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.id = 'world-canvas';

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6efe4);
    scene.fog = new THREE.Fog(0xf6efe4, 30, 82);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 160);

    // Warm/Cool Outdoor Lighting Rig (zero per-pixel IBL overhead)
    const hemiLight = new THREE.HemisphereLight(0xfff9ee, 0xc8b79e, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff2da, 1.1);
    sunLight.position.set(18, 28, 16);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 512;
    sunLight.shadow.mapSize.height = 512;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 70;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    const d = 24;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const world = buildVillageWorld(scene, HUTS, maxAnisotropy);
    sharathGroupRef.current = world.sharath.group;
    world.sharath.group.visible = cameraModeRef.current === 'TPP';

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const playerPos = { x: 0, z: 2, yaw: Math.PI };
    world.sharath.group.position.set(playerPos.x, 0, playerPos.z);
    world.sharath.group.rotation.y = playerPos.yaw;

    camera.position.set(
      playerPos.x - Math.sin(playerPos.yaw) * 6.6,
      3.4,
      playerPos.z - Math.cos(playerPos.yaw) * 6.6
    );
    camera.lookAt(playerPos.x, 1.45, playerPos.z);
    onPlayerMoveRef.current(playerPos.x, playerPos.z, playerPos.yaw);

    const keys: Record<string, boolean> = {};
    let walkCycle = 0;
    let isDragging = false;
    let pointerMovedDistance = 0;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerX = 0;
    let lastNearbyId: string | null = null;
    let pausedForContextLoss = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      pausedForContextLoss = true;
      setContextLost(true);
    };

    const handleContextRestored = () => {
      pausedForContextLoss = false;
      setContextLost(false);
      dirtyFramesRef.current = 10;
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      dirtyFramesRef.current = 5;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      dirtyFramesRef.current = 10;
      if (e.code === 'KeyV' && !activeHutRef.current) {
        onToggleCameraRef.current();
      }
      if (e.code === 'KeyE' && lastNearbyId && !activeHutRef.current) {
        const hut = HUTS.find((h) => h.id === lastNearbyId);
        if (hut) onOpenHutRef.current(hut);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      dirtyFramesRef.current = 10;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerMovedDistance = 0;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointerX = e.clientX;
      dirtyFramesRef.current = 10;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      pointerMovedDistance += Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      playerPos.yaw -= dx * 0.006;
      dirtyFramesRef.current = 10;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      dirtyFramesRef.current = 10;

      if (pointerMovedDistance < 10 && !activeHutRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, camera);
        const hits = _raycaster.intersectObjects(world.hutMeshes, true);
        if (hits.length > 0) {
          const hitHutId = hits[0].object.userData?.hutId;
          const hut = HUTS.find((h) => h.id === hitHutId);
          if (hut) {
            const door = getHutDoorPosition(hut, 4.4);
            autoWalkTargetRef.current = { x: door.x, z: door.z, hut };
            dirtyFramesRef.current = 10;
          }
        }
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void, isActive: boolean) {
      const pauseMs = isActive ? 16 : 90;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, pauseMs);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, pauseMs);
        }
      };
      frameId = window.setTimeout(poll, 4);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.2);
      let moving = false;
      let turning = false;

      if (!activeHutRef.current && !pausedForContextLoss) {
        const moveSpeed = 8.5;
        const turnSpeed = 3.0;
        const dpad = dpadKeysRef.current;

        if (keys['KeyA'] || keys['ArrowLeft'] || dpad['KeyA']) {
          playerPos.yaw += turnSpeed * delta;
          turning = true;
        }
        if (keys['KeyD'] || keys['ArrowRight'] || dpad['KeyD']) {
          playerPos.yaw -= turnSpeed * delta;
          turning = true;
        }

        let forward = 0;
        if (keys['KeyW'] || keys['ArrowUp'] || dpad['KeyW']) forward += 1;
        if (keys['KeyS'] || keys['ArrowDown'] || dpad['KeyS']) forward -= 1;

        if (forward !== 0) {
          autoWalkTargetRef.current = null;
          playerPos.x += Math.sin(playerPos.yaw) * moveSpeed * forward * delta;
          playerPos.z += Math.cos(playerPos.yaw) * moveSpeed * forward * delta;
          moving = true;
        } else if (autoWalkTargetRef.current) {
          const target = autoWalkTargetRef.current;
          const dx = target.x - playerPos.x;
          const dz = target.z - playerPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.5) {
            autoWalkTargetRef.current = null;
            onOpenHutRef.current(target.hut);
          } else {
            playerPos.yaw = Math.atan2(dx, dz);
            const step = Math.min(dist, moveSpeed * 1.35 * delta);
            playerPos.x += (dx / dist) * step;
            playerPos.z += (dz / dist) * step;
            moving = true;
          }
        }

        for (const hut of HUTS) {
          const hx = playerPos.x - hut.pos.x;
          const hz = playerPos.z - hut.pos.z;
          const distToHut = Math.hypot(hx, hz);
          const minRadius = 3.65;
          if (distToHut < minRadius && distToHut > 0.001) {
            playerPos.x = hut.pos.x + (hx / distToHut) * minRadius;
            playerPos.z = hut.pos.z + (hz / distToHut) * minRadius;
          }
        }

        const r = Math.hypot(playerPos.x, playerPos.z);
        if (r > 24) {
          playerPos.x = (playerPos.x / r) * 24;
          playerPos.z = (playerPos.z / r) * 24;
        }
      }

      const { sharath } = world;
      sharath.group.position.set(playerPos.x, 0, playerPos.z);
      sharath.group.rotation.y = playerPos.yaw;

      if (moving) {
        walkCycle += delta * 11.0;
        const swing = Math.sin(walkCycle) * 0.55;
        sharath.leftLeg.rotation.x = swing;
        sharath.rightLeg.rotation.x = -swing;
        sharath.leftArm.rotation.x = -swing * 0.8;
        sharath.rightArm.rotation.x = swing * 0.8;
      } else {
        sharath.leftLeg.rotation.x = THREE.MathUtils.damp(sharath.leftLeg.rotation.x, 0, 14, delta);
        sharath.rightLeg.rotation.x = THREE.MathUtils.damp(sharath.rightLeg.rotation.x, 0, 14, delta);
        sharath.leftArm.rotation.x = THREE.MathUtils.damp(sharath.leftArm.rotation.x, 0, 14, delta);
        sharath.rightArm.rotation.x = THREE.MathUtils.damp(sharath.rightArm.rotation.x, 0, 14, delta);
      }

      // Camera Update (TPP vs FPP)
      if (cameraModeRef.current === 'FPP') {
        const headBob = moving ? Math.sin(walkCycle * 2) * 0.04 : 0;
        _camTarget.set(playerPos.x, 1.85 + headBob, playerPos.z);
        camera.position.copy(_camTarget);
        camera.lookAt(
          playerPos.x + Math.sin(playerPos.yaw) * 10,
          1.75 + headBob,
          playerPos.z + Math.cos(playerPos.yaw) * 10
        );
      } else {
        const camDist = 6.6;
        _camTarget.set(
          playerPos.x - Math.sin(playerPos.yaw) * camDist,
          3.4,
          playerPos.z - Math.cos(playerPos.yaw) * camDist
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTarget.x, 12, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTarget.y, 12, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTarget.z, 12, delta);
        camera.lookAt(playerPos.x, 1.45, playerPos.z);
      }

      // Check proximity to Huts
      let closest: HutDefinition | null = null;
      let closestDist = Infinity;
      for (const hut of HUTS) {
        const dist = Math.hypot(playerPos.x - hut.pos.x, playerPos.z - hut.pos.z);
        if (dist < 5.7 && dist < closestDist) {
          closest = hut;
          closestDist = dist;
        }
      }

      world.hutRings.forEach((ring, hutId) => {
        const isNear = closest?.id === hutId;
        const targetScale = isNear ? 1.14 : 1.0;
        const s = THREE.MathUtils.damp(ring.scale.x, targetScale, 12, delta);
        ring.scale.set(s, s, 1);
      });

      const nextNearbyId = closest?.id ?? null;
      if (nextNearbyId !== lastNearbyId) {
        lastNearbyId = nextNearbyId;
        onNearbyHutChangeRef.current(closest);
      }

      const isActive =
        moving ||
        turning ||
        isDragging ||
        dirtyFramesRef.current > 0 ||
        Math.abs(camera.position.x - _camTarget.x) > 0.02 ||
        Math.abs(camera.position.z - _camTarget.z) > 0.02;

      if (dirtyFramesRef.current > 0) {
        dirtyFramesRef.current -= 1;
      }

      if (isActive) {
        onPlayerMoveRef.current(playerPos.x, playerPos.z, playerPos.yaw);
      }

      if (!pausedForContextLoss) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick, isActive);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      world.disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [dpadKeysRef]);

  if (webglError) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-light-surface-container text-light-on-surface p-gutter-lg text-center">
        <span className="material-symbols-outlined text-display-lg text-light-primary mb-gutter-sm" aria-hidden="true">
          cottage
        </span>
        <h2 className="font-headline text-headline-md mb-1">Sharath Village</h2>
        <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
          3D acceleration is unavailable in this browser. Use the five hut buttons in the dock below to explore R Sharath’s CV.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        ref={hostRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D portfolio village"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-light-surface-container/90 text-light-on-surface p-gutter-lg text-center">
          <p className="font-body text-body-md">
            Restoring 3D village viewport... You can also select any hut from the bottom dock.
          </p>
        </div>
      )}
    </div>
  );
}
