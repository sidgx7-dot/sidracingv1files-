import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CarSpec, CarColorPreset, getCarById } from '../game/physics/carSpecs';
import {
  VehiclePhysicsState,
  VehicleInputs,
  createInitialVehicleState,
  stepVehiclePhysics,
} from '../game/physics/vehiclePhysics';
import { generateCarModel, BuiltCarModel } from '../game/models/carGenerator';
import { BuiltTrack, TrackSpec } from '../game/models/trackGenerator';
import { soundEngine } from '../game/audio/soundEffects';
import { GameSettings, LapRecord, loadBestLapFor } from '../game/state/gameStore';
import { BotRacer, createBotGrid, stepBots, computeStandingsRank } from '../game/ai/botManager';
import { multiplayerClient } from '../game/network/multiplayerClient';
import { CloudRaceSnapshot } from '../game/network/firebase';
import { resolveCarToCarCollision, resolveBarrierCollision, CollidableCar } from '../game/physics/collisionPhysics';

interface GameCanvasProps {
  gameState: 'title' | 'playing' | 'paused' | 'gameover';
  selectedCar: CarSpec;
  selectedColor: CarColorPreset;
  selectedTrack: TrackSpec;
  restartTrigger: number;
  headlightsOn: boolean;
  botsEnabled: boolean;
  settings: GameSettings;
  onLapComplete: (record: LapRecord, isNewBest: boolean) => void;
  onSectorUpdate: (sector: 1 | 2 | 3, deltaMs: number | null) => void;
  onUpdateLapTime: (timeMs: number) => void;
  onTrackLoaded?: (points: { x: number; z: number }[]) => void;
  touchInputsRef: React.MutableRefObject<VehicleInputs>;
  cameraZoomFactor?: number;
  getSnapshotRef?: React.MutableRefObject<(() => CloudRaceSnapshot) | null>;
  resumeSnapshotRef?: React.MutableRefObject<CloudRaceSnapshot | null>;
  fpsRef?: React.MutableRefObject<HTMLSpanElement | null>;
}

const SMOKE_COUNT = 64;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gameState,
  selectedCar,
  selectedColor,
  selectedTrack,
  restartTrigger,
  headlightsOn,
  botsEnabled,
  settings,
  onLapComplete,
  onSectorUpdate,
  onUpdateLapTime,
  onTrackLoaded,
  touchInputsRef,
  cameraZoomFactor = 1.0,
  getSnapshotRef,
  resumeSnapshotRef,
  fpsRef,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const fpsRefHolder = useRef(fpsRef);
  fpsRefHolder.current = fpsRef;

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const selectedCarRef = useRef(selectedCar);
  selectedCarRef.current = selectedCar;

  const selectedColorRef = useRef(selectedColor);
  selectedColorRef.current = selectedColor;

  const selectedTrackRef = useRef(selectedTrack);
  selectedTrackRef.current = selectedTrack;

  const restartTriggerRef = useRef(restartTrigger);
  restartTriggerRef.current = restartTrigger;

  const headlightsOnRef = useRef(headlightsOn);
  headlightsOnRef.current = headlightsOn;

  const botsEnabledRef = useRef(botsEnabled);
  botsEnabledRef.current = botsEnabled;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onTrackLoadedRef = useRef(onTrackLoaded);
  onTrackLoadedRef.current = onTrackLoaded;

  const onLapCompleteRef = useRef(onLapComplete);
  onLapCompleteRef.current = onLapComplete;

  const onSectorUpdateRef = useRef(onSectorUpdate);
  onSectorUpdateRef.current = onSectorUpdate;

  const onUpdateLapTimeRef = useRef(onUpdateLapTime);
  onUpdateLapTimeRef.current = onUpdateLapTime;

  const cameraZoomFactorRef = useRef(cameraZoomFactor);
  cameraZoomFactorRef.current = cameraZoomFactor;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && settingsRef.current.graphicsQuality !== 'chromebook-eco',
      powerPreference: 'high-performance',
    });
    const getTargetPixelRatio = () => {
      const raw = settingsRef.current.resolutionScale;
      const scale = Number.isFinite(raw) ? Math.max(0.25, Math.min(2.0, raw)) : 1.0;
      return isSoftwareGl ? Math.min(scale, 1.5) : scale;
    };

    let appliedPixelRatio = getTargetPixelRatio();
    renderer.setPixelRatio(appliedPixelRatio);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = false;

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(selectedTrackRef.current.fogColor, selectedTrackRef.current.fogDensity);
    scene.fog = fog;
    scene.background = new THREE.Color(selectedTrackRef.current.skyColor);

    const skyUniforms = {
      uTopColor: { value: new THREE.Color(selectedTrackRef.current.skyColor) },
      uHorizonColor: { value: new THREE.Color(selectedTrackRef.current.fogColor) },
      uSunColor: { value: new THREE.Color(selectedTrackRef.current.sunColor) },
      uSunDir: { value: new THREE.Vector3(...selectedTrackRef.current.sunPos).normalize() },
      uSunStrength: { value: 1.0 },
    };
    const skyGeo = new THREE.SphereGeometry(900, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunStrength;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.45, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.62));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(sunDot, 14.0) * 0.28 + pow(sunDot, 220.0) * 1.15) * uSunStrength;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.frustumCulled = false;
    scene.add(skyDome);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const getQualityConfig = (q: GameSettings['graphicsQuality']) => {
      if (q === 'chromebook-eco') {
        return { far: 260, drawDist: 185, fogScale: 1.55, useEnv: true, smokeInterval: 0.12, useStreaks: false, playerLowDetail: true };
      }
      if (q === 'balanced') {
        return { far: 480, drawDist: 320, fogScale: 1.15, useEnv: true, smokeInterval: 0.06, useStreaks: true, playerLowDetail: false };
      }
      return { far: 900, drawDist: 520, fogScale: 1.0, useEnv: true, smokeInterval: 0.03, useStreaks: true, playerLowDetail: false };
    };

    let appliedQuality = settingsRef.current.graphicsQuality;
    let qCfg = getQualityConfig(appliedQuality);
    scene.environment = qCfg.useEnv ? envMap : null;

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.25, qCfg.far);
    camera.position.set(0, 2.8, 6.8);

    const hemiLight = new THREE.HemisphereLight(
      selectedTrackRef.current.hemiSkyColor,
      selectedTrackRef.current.hemiGroundColor,
      qCfg.useEnv ? 1.25 : 1.55
    );
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(
      selectedTrackRef.current.sunColor,
      selectedTrackRef.current.sunIntensity
    );
    dirLight.position.set(...selectedTrackRef.current.sunPos);
    dirLight.castShadow = false;
    scene.add(dirLight);

    const applyTrackAtmosphere = (spec: TrackSpec) => {
      (scene.background as THREE.Color).setHex(spec.skyColor);
      fog.color.setHex(spec.fogColor);
      fog.density = spec.fogDensity * qCfg.fogScale;
      hemiLight.color.setHex(spec.hemiSkyColor);
      hemiLight.groundColor.setHex(spec.hemiGroundColor);
      const isNightTrack = spec.skyColor < 0x101830 || spec.id.includes('night');
      hemiLight.intensity = (isNightTrack ? 1.35 : 1.25) * (qCfg.useEnv ? 1.0 : 1.28);
      dirLight.color.setHex(spec.sunColor);
      dirLight.intensity = spec.sunIntensity * (qCfg.useEnv ? 1.0 : 1.15);
      dirLight.position.set(...spec.sunPos);
      skyUniforms.uTopColor.value.setHex(spec.skyColor);
      skyUniforms.uHorizonColor.value.setHex(spec.fogColor);
      skyUniforms.uSunColor.value.setHex(spec.sunColor);
      skyUniforms.uSunDir.value.set(...spec.sunPos).normalize();
      skyUniforms.uSunStrength.value = isNightTrack ? 0.45 : 1.0;
    };

    const emitTrackPoints = (track: BuiltTrack) => {
      if (onTrackLoadedRef.current) {
        onTrackLoadedRef.current(track.splinePoints.map(p => ({ x: p.x, z: p.z })));
      }
    };

    type TrackCullable = { obj: THREE.Object3D; ox: number; oy: number; oz: number; r: number };
    let trackCullables: TrackCullable[] = [];
    const collectTrackCullables = (root: THREE.Group) => {
      const list: TrackCullable[] = [];
      const tempBox = new THREE.Box3();
      const tempSphere = new THREE.Sphere();
      root.updateMatrixWorld(true);
      for (const child of root.children) {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
          const bs = mesh.geometry.boundingSphere;
          if (bs && bs.radius > 4 && bs.radius < 240) {
            list.push({ obj: mesh, ox: bs.center.x, oy: bs.center.y, oz: bs.center.z, r: bs.radius });
          }
        } else if (child.children.length > 0) {
          tempBox.setFromObject(child);
          if (!tempBox.isEmpty()) {
            tempBox.getBoundingSphere(tempSphere);
            if (tempSphere.radius > 6 && tempSphere.radius < 240) {
              list.push({
                obj: child,
                ox: tempSphere.center.x - child.position.x,
                oy: tempSphere.center.y - child.position.y,
                oz: tempSphere.center.z - child.position.z,
                r: tempSphere.radius,
              });
            }
          }
        }
      }
      trackCullables = list;
    };

    let builtTrack: BuiltTrack = selectedTrackRef.current.builder(isSoftwareGl || appliedQuality === 'chromebook-eco');
    applyTrackAtmosphere(selectedTrackRef.current);
    scene.add(builtTrack.root);
    collectTrackCullables(builtTrack.root);
    emitTrackPoints(builtTrack);

    const getHeadlightPoolTexture = (() => {
      let cached: THREE.CanvasTexture | null = null;
      return () => {
        if (cached) return cached;
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 256;
        const ctx = c.getContext('2d')!;
        const grad = ctx.createLinearGradient(64, 256, 64, 0);
        grad.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
        grad.addColorStop(0.35, 'rgba(186, 230, 253, 0.30)');
        grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(46, 256);
        ctx.lineTo(82, 256);
        ctx.lineTo(126, 0);
        ctx.lineTo(2, 0);
        ctx.closePath();
        ctx.fill();
        cached = new THREE.CanvasTexture(c);
        cached.colorSpace = THREE.SRGBColorSpace;
        return cached;
      };
    })();

    const createCarAttachments = (car: BuiltCarModel, spec: CarSpec) => {
      const beamGroup = new THREE.Group();
      const beamGeo = new THREE.PlaneGeometry(4.2, 22);
      beamGeo.rotateX(-Math.PI / 2);
      const beamMat = new THREE.MeshBasicMaterial({
        map: getHeadlightPoolTexture(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const halfTrack = spec.trackWidthM * 0.34;
      const frontZ = -spec.wheelbaseM * 0.85;
      [-halfTrack, halfTrack].forEach((xOffset) => {
        const pool = new THREE.Mesh(beamGeo, beamMat);
        pool.position.set(xOffset, 0.08, frontZ - 11);
        beamGroup.add(pool);
      });
      car.root.add(beamGroup);

      const nitroGeo = new THREE.ConeGeometry(0.18, 1.3, 8);
      nitroGeo.rotateX(Math.PI / 2);
      const nitroMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const nitroMesh = new THREE.Mesh(nitroGeo, nitroMat);
      nitroMesh.position.set(0, 0.32, spec.wheelbaseM * 0.86 + 0.65);
      car.root.add(nitroMesh);

      return { beamGroup, beamMat, nitroMesh, nitroMat };
    };

    let currentCarSpec = selectedCarRef.current;
    let builtCar: BuiltCarModel = generateCarModel(
      currentCarSpec,
      selectedColorRef.current,
      isSoftwareGl,
      qCfg.playerLowDetail
    );
    builtCar.bodyMesh.userData = {
      colorPresetName: selectedColorRef.current.name,
      carId: currentCarSpec.id,
      lowDetail: qCfg.playerLowDetail,
    };
    let carAttachments = createCarAttachments(builtCar, currentCarSpec);
    scene.add(builtCar.root);

    const smokeGeo = new THREE.SphereGeometry(0.45, 6, 6);
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const smokeInstanced = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_COUNT);
    smokeInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const smokeData = Array.from({ length: SMOKE_COUNT }, () => ({
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 99,
      maxAge: 1,
      scale: 0,
    }));
    const _smokeDummy = new THREE.Object3D();
    for (let i = 0; i < SMOKE_COUNT; i++) {
      _smokeDummy.position.set(0, -100, 0);
      _smokeDummy.scale.set(0, 0, 0);
      _smokeDummy.updateMatrix();
      smokeInstanced.setMatrixAt(i, _smokeDummy.matrix);
    }
    smokeInstanced.instanceMatrix.needsUpdate = true;
    smokeInstanced.computeBoundingSphere();
    smokeInstanced.frustumCulled = false;
    smokeInstanced.visible = false;
    scene.add(smokeInstanced);
    let smokeCursor = 0;
    let smokeEmitAccum = 0;
    let hasActiveSmoke = false;

    const STREAK_COUNT = 72;
    const streakPositions = new Float32Array(STREAK_COUNT * 6);
    const streakSeedAngles = new Float32Array(STREAK_COUNT);
    const streakSeedRadii = new Float32Array(STREAK_COUNT);
    const streakZOffsets = new Float32Array(STREAK_COUNT);
    for (let i = 0; i < STREAK_COUNT; i++) {
      streakSeedAngles[i] = Math.random() * Math.PI * 2;
      streakSeedRadii[i] = 3.6 + Math.random() * 6.5;
      streakZOffsets[i] = -6 - Math.random() * 38;
      streakPositions[i * 6 + 1] = -999;
      streakPositions[i * 6 + 4] = -999;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
    const streakMat = new THREE.LineBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streakLines = new THREE.LineSegments(streakGeo, streakMat);
    streakLines.frustumCulled = false;
    streakLines.visible = false;
    scene.add(streakLines);

    let physicsState: VehiclePhysicsState = createInitialVehicleState(
      currentCarSpec,
      builtTrack.startPosition.x,
      builtTrack.startPosition.z,
      builtTrack.startHeading
    );

    let lapStartTime = Date.now();
    let currentLapTimeMs = 0;
    let nextCheckpointIdx = 1;
    let sector1TimeMs = 0;
    let sector2TimeMs = 0;
    let sector3TimeMs = 0;
    let lapTopSpeedKmh = 0;
    let driftScore = 0;
    let bestLapTimeMs: number | null = loadBestLapFor(builtTrack.id, currentCarSpec.id)?.lapTimeMs ?? null;
    let lastRestartTrigger = restartTriggerRef.current;

    let runStarted = false;
    let runElapsedSimS = 0;
    let freeDriveDistanceM = 0;
    let raceElapsedS = 0;
    let zeroTo100S: number | null = null;
    let zeroTo200S: number | null = null;
    let zeroTo300S: number | null = null;
    let quarterMileS: number | null = null;
    let quarterMileSpeedKmh: number | null = null;

    const SPARK_COUNT = 120;
    const sparkPositions = new Float32Array(SPARK_COUNT * 3);
    const sparkColors = new Float32Array(SPARK_COUNT * 3);
    const sparkData: { vx: number; vy: number; vz: number; age: number; life: number }[] = [];
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparkPositions[i * 3 + 1] = -999;
      sparkColors[i * 3] = 1.0;
      sparkColors[i * 3 + 1] = 0.65;
      sparkColors[i * 3 + 2] = 0.15;
      sparkData.push({ vx: 0, vy: 0, vz: 0, age: 99, life: 0.35 });
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.frustumCulled = false;
    sparkPoints.visible = false;
    scene.add(sparkPoints);
    let sparkCursor = 0;
    let hasActiveSparks = false;
    let collisionShake = 0;

    const spawnCollisionSparks = (x: number, z: number, nx: number, nz: number, intensity: number) => {
      const maxSparks = appliedQuality === 'chromebook-eco' ? 10 : 24;
      const count = Math.min(maxSparks, Math.max(6, Math.round(intensity * maxSparks)));
      hasActiveSparks = true;
      sparkPoints.visible = true;
      for (let i = 0; i < count; i++) {
        const idx = sparkCursor % SPARK_COUNT;
        sparkCursor++;
        const sp = sparkData[idx];
        sp.age = 0;
        sp.life = 0.22 + Math.random() * 0.28;
        const speed = 5 + Math.random() * 14 * (0.4 + intensity);
        sp.vx = nx * speed * 0.6 + (Math.random() - 0.5) * speed;
        sp.vy = 2.5 + Math.random() * 7.5;
        sp.vz = nz * speed * 0.6 + (Math.random() - 0.5) * speed;
        sparkPositions[idx * 3] = x + (Math.random() - 0.5) * 0.4;
        sparkPositions[idx * 3 + 1] = 0.55 + Math.random() * 0.35;
        sparkPositions[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
        const hot = Math.random();
        sparkColors[idx * 3] = 1.0;
        sparkColors[idx * 3 + 1] = 0.5 + hot * 0.5;
        sparkColors[idx * 3 + 2] = hot * 0.45;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    };

    const rivalGroup = new THREE.Group();
    scene.add(rivalGroup);
    let bots: BotRacer[] = [];
    const botMeshes = new Map<string, BuiltCarModel>();
    const remoteMeshes = new Map<string, { model: BuiltCarModel; carId: string; bodyColor: string }>();

    const clearBots = () => {
      for (const m of botMeshes.values()) rivalGroup.remove(m.root);
      botMeshes.clear();
      bots = [];
    };

    const rebuildBots = () => {
      clearBots();
      if (!botsEnabledRef.current || multiplayerClient.room || builtTrack.isFreeDrive) return;
      const trackPts = builtTrack.splinePoints.map((p) => ({ x: p.x, z: p.z }));
      bots = createBotGrid(
        currentCarSpec,
        5,
        Boolean(builtTrack.isInfinite),
        trackPts,
        builtTrack.startHeading,
        Number.isFinite(builtTrack.totalLengthM) ? builtTrack.totalLengthM : 1600,
        { x: builtTrack.startPosition.x, z: builtTrack.startPosition.z }
      );
      for (const bot of bots) {
        const model = generateCarModel(
          bot.car,
          bot.car.colorPresets[bot.colorIndex] || bot.car.colorPresets[0],
          true,
          true
        );
        model.root.position.set(bot.posX, 0, bot.posZ);
        model.root.rotation.y = bot.headingRad;
        rivalGroup.add(model.root);
        botMeshes.set(bot.id, model);
      }
    };

    const resetVehicleAndLap = () => {
      physicsState = createInitialVehicleState(
        currentCarSpec,
        builtTrack.startPosition.x,
        builtTrack.startPosition.z,
        builtTrack.startHeading
      );
      builtTrack.updateInfinite?.(physicsState.posX, physicsState.posZ);
      lapStartTime = Date.now();
      currentLapTimeMs = 0;
      nextCheckpointIdx = 1;
      sector1TimeMs = 0;
      sector2TimeMs = 0;
      sector3TimeMs = 0;
      lapTopSpeedKmh = 0;
      driftScore = 0;
      runStarted = false;
      runElapsedSimS = 0;
      freeDriveDistanceM = 0;
      raceElapsedS = 0;
      zeroTo100S = null;
      zeroTo200S = null;
      zeroTo300S = null;
      quarterMileS = null;
      quarterMileSpeedKmh = null;
      bestLapTimeMs = loadBestLapFor(builtTrack.id, currentCarSpec.id)?.lapTimeMs ?? null;
      onSectorUpdateRef.current(1, null);
      onUpdateLapTimeRef.current(0);
      for (let i = 0; i < SMOKE_COUNT; i++) {
        smokeData[i].age = 99;
      }
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkData[i].age = 99;
        sparkPositions[i * 3 + 1] = -999;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      collisionShake = 0;
      rebuildBots();
    };
    rebuildBots();

    const activeKeys: Record<string, boolean> = {};

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar'].includes(e.key)) {
        e.preventDefault();
      }
      activeKeys[e.key.toLowerCase()] = true;
      activeKeys[e.code.toLowerCase()] = true;
      soundEngine.resume();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      activeKeys[e.key.toLowerCase()] = false;
      activeKeys[e.code.toLowerCase()] = false;
    };

    const handleBlur = () => {
      for (const k in activeKeys) activeKeys[k] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    const _carPos = new THREE.Vector3();
    const _camTarget = new THREE.Vector3();
    const _desiredCamPos = new THREE.Vector3();
    const _fwd = new THREE.Vector3();
    const _rgt = new THREE.Vector3();
    const _hoodPos = new THREE.Vector3();
    const _cockpitPos = new THREE.Vector3();
    const _frustum = new THREE.Frustum();
    const _projScreenMatrix = new THREE.Matrix4();
    const _cullSphere = new THREE.Sphere();
    const _bodyA: CollidableCar = { posX: 0, posZ: 0, velX: 0, velZ: 0, headingRad: 0, mass: 1500, lengthM: 4.5, widthM: 1.9 };
    const _bodyB: CollidableCar = { posX: 0, posZ: 0, velX: 0, velZ: 0, headingRad: 0, mass: 1500, lengthM: 4.5, widthM: 1.9 };
    const _playerBody: CollidableCar = { posX: 0, posZ: 0, velX: 0, velZ: 0, headingRad: 0, mass: 1500, lengthM: 4.5, widthM: 1.9 };
    const _trafficBody: CollidableCar = { posX: 0, posZ: 0, velX: 0, velZ: 0, headingRad: 0, mass: 1600, lengthM: 4.4, widthM: 1.9 };
    const _rivalProgressList: number[] = [];

    let animationFrameId = 0;
    let lastTickTime = performance.now();
    let prevGameState = gameStateRef.current;
    let snapCameraNextFrame = false;

    function afterDraw(callback: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          animationFrameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          animationFrameId = window.setTimeout(callback, 50);
        }
      };
      animationFrameId = window.setTimeout(poll, 4);
    }

    function emitSmoke(wx: number, wy: number, wz: number, vx: number, vy: number, vz: number, maxAge: number) {
      const p = smokeData[smokeCursor];
      p.x = wx;
      p.y = wy;
      p.z = wz;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.age = 0;
      p.maxAge = maxAge;
      p.scale = 0.45 + Math.random() * 0.25;
      smokeCursor = (smokeCursor + 1) % SMOKE_COUNT;
      hasActiveSmoke = true;
      smokeInstanced.visible = true;
    }

    let fpsFrames = 0;
    let fpsLastSample = performance.now();

    function tick() {
      const now = performance.now();
      const dt = Math.min((now - lastTickTime) / 1000, 0.05);
      lastTickTime = now;

      fpsFrames++;
      const fpsElapsed = now - fpsLastSample;
      if (fpsElapsed >= 400) {
        const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
        const el = fpsRefHolder.current?.current;
        if (el) {
          el.textContent = `${fps} FPS`;
          el.style.color = fps >= 50 ? '#34d399' : fps >= 30 ? '#fbbf24' : '#f87171';
        }
        fpsFrames = 0;
        fpsLastSample = now;
      }

      const currentGameState = gameStateRef.current;
      const currentSettings = settingsRef.current;

      const targetPixelRatio = getTargetPixelRatio();
      if (Math.abs(targetPixelRatio - appliedPixelRatio) > 0.01) {
        appliedPixelRatio = targetPixelRatio;
        const w = container?.clientWidth || window.innerWidth;
        const h = container?.clientHeight || window.innerHeight;
        renderer.setPixelRatio(appliedPixelRatio);
        renderer.setSize(w, h, false);
      }

      if (currentSettings.graphicsQuality !== appliedQuality) {
        appliedQuality = currentSettings.graphicsQuality;
        qCfg = getQualityConfig(appliedQuality);
        camera.far = qCfg.far;
        camera.updateProjectionMatrix();
        scene.environment = qCfg.useEnv ? envMap : null;
        applyTrackAtmosphere(selectedTrackRef.current);
      }

      if (selectedTrackRef.current.id !== builtTrack.id) {
        scene.remove(builtTrack.root);
        builtTrack = selectedTrackRef.current.builder(isSoftwareGl || appliedQuality === 'chromebook-eco');
        applyTrackAtmosphere(selectedTrackRef.current);
        scene.add(builtTrack.root);
        collectTrackCullables(builtTrack.root);
        emitTrackPoints(builtTrack);
        resetVehicleAndLap();
      }

      if (
        selectedCarRef.current.id !== builtCar.bodyMesh.userData?.carId ||
        selectedColorRef.current.name !== builtCar.bodyMesh.userData?.colorPresetName ||
        qCfg.playerLowDetail !== builtCar.bodyMesh.userData?.lowDetail
      ) {
        scene.remove(builtCar.root);
        currentCarSpec = selectedCarRef.current;
        builtCar = generateCarModel(currentCarSpec, selectedColorRef.current, isSoftwareGl, qCfg.playerLowDetail);
        builtCar.bodyMesh.userData = {
          colorPresetName: selectedColorRef.current.name,
          carId: currentCarSpec.id,
          lowDetail: qCfg.playerLowDetail,
        };
        carAttachments = createCarAttachments(builtCar, currentCarSpec);
        scene.add(builtCar.root);
        resetVehicleAndLap();
      }

      if (restartTriggerRef.current !== lastRestartTrigger) {
        lastRestartTrigger = restartTriggerRef.current;
        resetVehicleAndLap();
        snapCameraNextFrame = true;
      }

      if (resumeSnapshotRef && resumeSnapshotRef.current) {
        const snap = resumeSnapshotRef.current;
        resumeSnapshotRef.current = null;
        physicsState.posX = Number.isFinite(snap.posX) ? snap.posX : builtTrack.startPosition.x;
        physicsState.posY = Number.isFinite(snap.posY) ? snap.posY : 0;
        physicsState.posZ = Number.isFinite(snap.posZ) ? snap.posZ : builtTrack.startPosition.z;
        physicsState.velX = Number.isFinite(snap.velX) ? snap.velX : 0;
        physicsState.velZ = Number.isFinite(snap.velZ) ? snap.velZ : 0;
        physicsState.headingRad = Number.isFinite(snap.headingRad) ? snap.headingRad : builtTrack.startHeading;
        physicsState.yawRateRadS = Number.isFinite(snap.yawRateRadS) ? snap.yawRateRadS : 0;
        physicsState.currentGear = Math.max(-1, Math.min(12, Math.round(snap.currentGear || 1)));
        physicsState.rpm = Math.max(currentCarSpec.idleRpm, Math.min(currentCarSpec.redlineRpm, snap.rpm || currentCarSpec.idleRpm));
        physicsState.speedKmh = Math.max(0, snap.speedKmh || 0);
        physicsState.speedTrueMs = physicsState.speedKmh / 3.6;
        physicsState.speedMph = physicsState.speedKmh * 0.621371;
        physicsState.nitroPercent = Math.max(0, Math.min(100, typeof snap.nitroPercent === 'number' ? snap.nitroPercent : 100));
        lapStartTime = Date.now() - Math.max(0, snap.lapTimeMs || 0);
        currentLapTimeMs = Math.max(0, snap.lapTimeMs || 0);
        runElapsedSimS = currentLapTimeMs / 1000;
        runStarted = currentLapTimeMs > 0 || physicsState.speedKmh > 1;
        nextCheckpointIdx = Math.max(1, Math.min(3, Math.round(snap.currentSector || 1)));
        lapTopSpeedKmh = Math.max(0, snap.topSpeedKmh || 0);
        driftScore = Math.max(0, snap.driftScore || 0);
        freeDriveDistanceM = Math.max(0, snap.distanceM || 0);
        builtTrack.updateInfinite?.(physicsState.posX, physicsState.posZ);
        onSectorUpdateRef.current(nextCheckpointIdx as 1 | 2 | 3, null);
        onUpdateLapTimeRef.current(currentLapTimeMs);
        snapCameraNextFrame = true;
      }

      if (getSnapshotRef) {
        getSnapshotRef.current = () => ({
          posX: physicsState.posX,
          posY: physicsState.posY,
          posZ: physicsState.posZ,
          velX: physicsState.velX,
          velZ: physicsState.velZ,
          headingRad: physicsState.headingRad,
          yawRateRadS: physicsState.yawRateRadS,
          currentGear: physicsState.currentGear,
          rpm: physicsState.rpm,
          speedKmh: physicsState.speedKmh,
          nitroPercent: physicsState.nitroPercent,
          lapTimeMs: currentLapTimeMs,
          currentSector: Math.max(1, Math.min(3, nextCheckpointIdx)),
          topSpeedKmh: lapTopSpeedKmh,
          driftScore: Math.round(driftScore),
          distanceM: builtTrack.isInfinite ? Math.max(0, builtTrack.startPosition.z - physicsState.posZ) : freeDriveDistanceM,
        });
      }

      if (prevGameState === 'title' && currentGameState === 'playing') {
        snapCameraNextFrame = true;
      }
      prevGameState = currentGameState;

      if (currentGameState === 'playing') {
        const touch = touchInputsRef.current;

        const isGas = activeKeys['w'] || activeKeys['arrowup'] || touch.throttle > 0;
        const isBrake = activeKeys['s'] || activeKeys['arrowdown'] || touch.brake > 0;
        const isLeft = activeKeys['a'] || activeKeys['arrowleft'] || touch.steer < -0.1;
        const isRight = activeKeys['d'] || activeKeys['arrowright'] || touch.steer > 0.1;
        const isHandbrake = activeKeys[' '] || activeKeys['space'] || touch.handbrake;
        const isNitro =
          activeKeys['shift'] ||
          activeKeys['shiftleft'] ||
          activeKeys['shiftright'] ||
          activeKeys['n'] ||
          touch.nitro;
        const isShiftUp = activeKeys['e'] || touch.shiftUp;
        const isShiftDown = activeKeys['q'] || touch.shiftDown;

        let steerVal = 0;
        if (isLeft) steerVal -= 1;
        if (isRight) steerVal += 1;
        if (touch.steer !== 0) steerVal = touch.steer;

        const inputs: VehicleInputs = {
          throttle: isGas ? 1.0 : touch.throttle,
          brake: isBrake ? 1.0 : touch.brake,
          steer: steerVal,
          handbrake: isHandbrake,
          nitro: isNitro,
          shiftUp: isShiftUp,
          shiftDown: isShiftDown,
        };

        physicsState = stepVehiclePhysics(
          physicsState,
          inputs,
          currentCarSpec,
          currentSettings.assists,
          dt,
          (x, z) => builtTrack.checkSurface(x, z)
        );

        if (builtTrack.isFreeDrive && builtTrack.freeDriveBounds) {
          const b = builtTrack.freeDriveBounds;
          const minX = b.minX + 1.5;
          const maxX = b.maxX - 1.5;
          const minZ = b.minZ + 1.5;
          const maxZ = b.maxZ - 1.5;
          if (physicsState.posX < minX) {
            physicsState.posX = minX;
            if (physicsState.velX < 0) physicsState.velX *= -0.35;
          } else if (physicsState.posX > maxX) {
            physicsState.posX = maxX;
            if (physicsState.velX > 0) physicsState.velX *= -0.35;
          }
          if (physicsState.posZ < minZ) {
            physicsState.posZ = minZ;
            if (physicsState.velZ < 0) physicsState.velZ *= -0.35;
          } else if (physicsState.posZ > maxZ) {
            physicsState.posZ = maxZ;
            if (physicsState.velZ > 0) physicsState.velZ *= -0.35;
          }
          freeDriveDistanceM += physicsState.speedTrueMs * dt;
          if (!runStarted && (inputs.throttle > 0.1 || physicsState.speedKmh > 1)) {
            runStarted = true;
            runElapsedSimS = 0;
          }
          if (runStarted) {
            runElapsedSimS += dt;
            if (zeroTo100S === null && physicsState.speedKmh >= 100) zeroTo100S = runElapsedSimS;
            if (zeroTo200S === null && physicsState.speedKmh >= 200) zeroTo200S = runElapsedSimS;
            if (zeroTo300S === null && physicsState.speedKmh >= 300) zeroTo300S = runElapsedSimS;
            if (quarterMileS === null && freeDriveDistanceM >= 402.336) {
              quarterMileS = runElapsedSimS;
              quarterMileSpeedKmh = physicsState.speedKmh;
            }
          }
        } else if (builtTrack.isInfinite) {
          const maxHalfX = 16.2;
          if (physicsState.posX > maxHalfX) {
            physicsState.posX = maxHalfX;
            if (physicsState.velX > 0) physicsState.velX = 0;
          } else if (physicsState.posX < -maxHalfX) {
            physicsState.posX = -maxHalfX;
            if (physicsState.velX < 0) physicsState.velX = 0;
          }
          builtTrack.updateInfinite?.(physicsState.posX, physicsState.posZ);

          if (!runStarted && (inputs.throttle > 0.1 || physicsState.speedKmh > 1)) {
            runStarted = true;
            runElapsedSimS = 0;
          }
          if (runStarted) {
            runElapsedSimS += dt;
            const distM = Math.max(0, -physicsState.posZ);
            if (zeroTo100S === null && physicsState.speedKmh >= 100) zeroTo100S = runElapsedSimS;
            if (zeroTo200S === null && physicsState.speedKmh >= 200) zeroTo200S = runElapsedSimS;
            if (zeroTo300S === null && physicsState.speedKmh >= 300) zeroTo300S = runElapsedSimS;
            if (quarterMileS === null && distM >= 402.336) {
              quarterMileS = runElapsedSimS;
              quarterMileSpeedKmh = physicsState.speedKmh;
            }
          }
        }

        const pDirX = -Math.sin(physicsState.headingRad);
        const pDirZ = -Math.cos(physicsState.headingRad);
        builtTrack.updateTraffic?.(dt, camera.position.x, camera.position.z, pDirX, pDirZ, qCfg.drawDist);

        if (builtTrack.getTrafficObstacles) {
          const trafficList = builtTrack.getTrafficObstacles();
          _playerBody.posX = physicsState.posX;
          _playerBody.posZ = physicsState.posZ;
          _playerBody.velX = physicsState.velX;
          _playerBody.velZ = physicsState.velZ;
          _playerBody.headingRad = physicsState.headingRad;
          _playerBody.mass = currentCarSpec.mass;
          _playerBody.lengthM = currentCarSpec.wheelbaseM * 1.62;
          _playerBody.widthM = currentCarSpec.trackWidthM * 1.06;
          for (let ti = 0; ti < trafficList.length; ti++) {
            const tc = trafficList[ti];
            const dx = tc.x - physicsState.posX;
            const dz = tc.z - physicsState.posZ;
            if (dx * dx + dz * dz > 64) continue;
            _trafficBody.posX = tc.x;
            _trafficBody.posZ = tc.z;
            _trafficBody.velX = -Math.sin(tc.headingRad) * tc.speedMs;
            _trafficBody.velZ = -Math.cos(tc.headingRad) * tc.speedMs;
            _trafficBody.headingRad = tc.headingRad;
            const hit = resolveCarToCarCollision(_playerBody, _trafficBody, 0.36);
            if (hit.collided) {
              physicsState.posX = _playerBody.posX;
              physicsState.posZ = _playerBody.posZ;
              physicsState.velX = _playerBody.velX;
              physicsState.velZ = _playerBody.velZ;
              physicsState.speedTrueMs = Math.sqrt(_playerBody.velX * _playerBody.velX + _playerBody.velZ * _playerBody.velZ);
              physicsState.speedKmh = physicsState.speedTrueMs * 3.6;
              physicsState.speedMph = physicsState.speedTrueMs * 2.236936;
              collisionShake = Math.min(0.45, Math.max(collisionShake, hit.intensity * 0.4));
              soundEngine.playCollisionSound(hit.intensity);
              spawnCollisionSparks(hit.contactX, hit.contactZ, -hit.normalX, -hit.normalZ, hit.intensity);
            }
          }
        }

        currentLapTimeMs = builtTrack.isInfinite ? runElapsedSimS * 1000 : Date.now() - lapStartTime;
        onUpdateLapTimeRef.current(currentLapTimeMs);

        if (physicsState.speedKmh > lapTopSpeedKmh) {
          lapTopSpeedKmh = physicsState.speedKmh;
        }

        if (physicsState.isDrifting && physicsState.isOnTrack && Math.abs(physicsState.driftAngleDeg) > 6) {
          driftScore += Math.abs(physicsState.driftAngleDeg) * physicsState.speedTrueMs * dt * 0.55;
        }

        const shouldEmitSmoke =
          physicsState.isDrifting ||
          physicsState.isBurnout ||
          (!physicsState.isOnTrack && physicsState.speedKmh > 12);
        if (shouldEmitSmoke) {
          smokeEmitAccum += dt;
          if (smokeEmitAccum >= qCfg.smokeInterval) {
            smokeEmitAccum = 0;
            _fwd.set(-Math.sin(physicsState.headingRad), 0, -Math.cos(physicsState.headingRad));
            _rgt.set(Math.cos(physicsState.headingRad), 0, -Math.sin(physicsState.headingRad));
            const rearDist = -currentCarSpec.wheelbaseM * 0.48;
            const halfTrack = currentCarSpec.trackWidthM * 0.48;
            [-halfTrack, halfTrack].forEach((side) => {
              const wx = physicsState.posX + _fwd.x * rearDist + _rgt.x * side;
              const wz = physicsState.posZ + _fwd.z * rearDist + _rgt.z * side;
              emitSmoke(
                wx,
                0.28,
                wz,
                (Math.random() - 0.5) * 1.4,
                0.9 + Math.random() * 0.8,
                (Math.random() - 0.5) * 1.4,
                0.65 + Math.random() * 0.35
              );
            });
          }
          smokeMat.color.setHex(
            physicsState.isOnTrack
              ? 0xe4e4e7
              : selectedTrackRef.current.id === 'canyon-drift'
                ? 0xd97706
                : 0x78716c
          );
        }

        const targetCheckpoint = builtTrack.checkpoints[nextCheckpointIdx];
        if (targetCheckpoint) {
          const distToCheckpoint = Math.hypot(
            physicsState.posX - targetCheckpoint.position.x,
            physicsState.posZ - targetCheckpoint.position.z
          );

          if (distToCheckpoint < targetCheckpoint.width) {
            if (targetCheckpoint.sector === 1 && sector1TimeMs === 0) {
              sector1TimeMs = currentLapTimeMs;
              onSectorUpdateRef.current(2, 0);
            } else if (targetCheckpoint.sector === 2 && sector2TimeMs === 0) {
              sector2TimeMs = currentLapTimeMs - sector1TimeMs;
              onSectorUpdateRef.current(3, 0);
            }

            nextCheckpointIdx = (nextCheckpointIdx + 1) % builtTrack.checkpoints.length;

            if (nextCheckpointIdx === 1) {
              sector3TimeMs = currentLapTimeMs - sector1TimeMs - sector2TimeMs;
              const completedLapTime = currentLapTimeMs;
              const record: LapRecord = {
                carId: currentCarSpec.id,
                trackId: builtTrack.id,
                lapTimeMs: completedLapTime,
                sector1Ms: sector1TimeMs,
                sector2Ms: sector2TimeMs,
                sector3Ms: sector3TimeMs,
                topSpeedKmh: lapTopSpeedKmh,
                driftScore: Math.round(driftScore),
                date: new Date().toLocaleDateString(),
              };

              const isNewBest = !bestLapTimeMs || completedLapTime < bestLapTimeMs;
              if (isNewBest) bestLapTimeMs = completedLapTime;

              soundEngine.playLapChime(isNewBest);
              onLapCompleteRef.current(record, isNewBest);

              lapStartTime = Date.now();
              sector1TimeMs = 0;
              sector2TimeMs = 0;
              sector3TimeMs = 0;
              lapTopSpeedKmh = 0;
              driftScore = 0;
              onSectorUpdateRef.current(1, null);
            }
          }
        }

        soundEngine.update({
          rpm: physicsState.rpm,
          redlineRpm: currentCarSpec.redlineRpm,
          idleRpm: currentCarSpec.idleRpm,
          throttle: inputs.throttle,
          speedMs: physicsState.speedTrueMs,
          gear: physicsState.currentGear,
          isShifting: physicsState.isShifting,
          tireSlipRatio: physicsState.averageTireSlip,
          isBraking: inputs.brake > 0.4,
          onCurbs: physicsState.onCurbs,
          surfaceGrip: physicsState.surfaceFriction,
          engineType: currentCarSpec.engineType,
          isBoosting: physicsState.isBoosting,
        });

        if (physicsState.rpm > currentCarSpec.redlineRpm - 100 && Math.random() < 0.08) {
          soundEngine.playExhaustBackfire();
          if (builtCar.backfireFlameMesh) {
            (builtCar.backfireFlameMesh.material as THREE.MeshBasicMaterial).opacity = 1.0;
          }
        } else if (builtCar.backfireFlameMesh) {
          const mat = builtCar.backfireFlameMesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, mat.opacity - dt * 6.0);
        }

        if (physicsState.isBoosting) {
          carAttachments.nitroMat.opacity = 0.78 + Math.random() * 0.2;
          const pulse = 0.85 + Math.random() * 0.5;
          carAttachments.nitroMesh.scale.set(0.9, 0.9, pulse * 1.4);
        } else {
          carAttachments.nitroMat.opacity = Math.max(0, carAttachments.nitroMat.opacity - dt * 10);
        }

        rivalGroup.visible = true;

        raceElapsedS += dt;
        const playerProgressM = builtTrack.isInfinite
          ? Math.max(0, -physicsState.posZ)
          : (nextCheckpointIdx / Math.max(1, builtTrack.checkpoints.length)) *
            (Number.isFinite(builtTrack.totalLengthM) ? builtTrack.totalLengthM : 1600);

        const drawDistSq = qCfg.drawDist * qCfg.drawDist;
        _rivalProgressList.length = 0;

        const isOnline = Boolean(multiplayerClient.room);
        if (!isOnline && botsEnabledRef.current && !builtTrack.isFreeDrive) {
          if (bots.length === 0) rebuildBots();
          const pts = builtTrack.splinePoints;
          stepBots(
            bots,
            dt,
            Boolean(builtTrack.isInfinite),
            playerProgressM,
            pts,
            Number.isFinite(builtTrack.totalLengthM) ? builtTrack.totalLengthM : 1600,
            raceElapsedS
          );

          for (let i = 0; i < bots.length; i++) {
            const bA = bots[i];
            for (let j = i + 1; j < bots.length; j++) {
              const bB = bots[j];
              const dx = bB.posX - bA.posX;
              const dz = bB.posZ - bA.posZ;
              if (dx * dx + dz * dz > 64) continue;
              const aVx0 = bA.dirX * bA.speedMs;
              const aVz0 = bA.dirZ * bA.speedMs;
              const bVx0 = bB.dirX * bB.speedMs;
              const bVz0 = bB.dirZ * bB.speedMs;
              _bodyA.posX = bA.posX;
              _bodyA.posZ = bA.posZ;
              _bodyA.velX = aVx0;
              _bodyA.velZ = aVz0;
              _bodyA.headingRad = bA.headingRad;
              _bodyA.mass = bA.car.mass;
              _bodyA.lengthM = bA.lengthM;
              _bodyA.widthM = bA.widthM;
              _bodyB.posX = bB.posX;
              _bodyB.posZ = bB.posZ;
              _bodyB.velX = bVx0;
              _bodyB.velZ = bVz0;
              _bodyB.headingRad = bB.headingRad;
              _bodyB.mass = bB.car.mass;
              _bodyB.lengthM = bB.lengthM;
              _bodyB.widthM = bB.widthM;
              const hit = resolveCarToCarCollision(_bodyA, _bodyB, 0.25);
              if (hit.collided) {
                const aRx = -bA.dirZ;
                const aRz = bA.dirX;
                const bRx = -bB.dirZ;
                const bRz = bB.dirX;
                const dAx = _bodyA.posX - bA.posX;
                const dAz = _bodyA.posZ - bA.posZ;
                const dBx = _bodyB.posX - bB.posX;
                const dBz = _bodyB.posZ - bB.posZ;
                bA.bumpOffsetX += dAx * aRx + dAz * aRz;
                bB.bumpOffsetX += dBx * bRx + dBz * bRz;
                bA.posX = _bodyA.posX;
                bA.posZ = _bodyA.posZ;
                bB.posX = _bodyB.posX;
                bB.posZ = _bodyB.posZ;
                bA.bumpVelX += (_bodyA.velX - aVx0) * aRx + (_bodyA.velZ - aVz0) * aRz;
                bB.bumpVelX += (_bodyB.velX - bVx0) * bRx + (_bodyB.velZ - bVz0) * bRz;
                bA.speedMs = Math.sqrt(_bodyA.velX * _bodyA.velX + _bodyA.velZ * _bodyA.velZ);
                bB.speedMs = Math.sqrt(_bodyB.velX * _bodyB.velX + _bodyB.velZ * _bodyB.velZ);
              }
            }
          }

          _playerBody.posX = physicsState.posX;
          _playerBody.posZ = physicsState.posZ;
          _playerBody.velX = physicsState.velX;
          _playerBody.velZ = physicsState.velZ;
          _playerBody.headingRad = physicsState.headingRad;
          _playerBody.mass = currentCarSpec.mass;
          _playerBody.lengthM = currentCarSpec.wheelbaseM * 1.62;
          _playerBody.widthM = currentCarSpec.trackWidthM * 1.06;

          for (let i = 0; i < bots.length; i++) {
            const bot = bots[i];
            _rivalProgressList.push(bot.progressM);
            const dx = bot.posX - physicsState.posX;
            const dz = bot.posZ - physicsState.posZ;
            const dSq = dx * dx + dz * dz;
            if (dSq <= 64) {
              const bVx0 = bot.dirX * bot.speedMs;
              const bVz0 = bot.dirZ * bot.speedMs;
              _bodyB.posX = bot.posX;
              _bodyB.posZ = bot.posZ;
              _bodyB.velX = bVx0;
              _bodyB.velZ = bVz0;
              _bodyB.headingRad = bot.headingRad;
              _bodyB.mass = bot.car.mass;
              _bodyB.lengthM = bot.lengthM;
              _bodyB.widthM = bot.widthM;
              const hit = resolveCarToCarCollision(_playerBody, _bodyB, 0.34);
              if (hit.collided) {
                physicsState.posX = _playerBody.posX;
                physicsState.posZ = _playerBody.posZ;
                physicsState.velX = _playerBody.velX;
                physicsState.velZ = _playerBody.velZ;
                physicsState.speedTrueMs = Math.sqrt(_playerBody.velX * _playerBody.velX + _playerBody.velZ * _playerBody.velZ);
                physicsState.speedKmh = physicsState.speedTrueMs * 3.6;
                physicsState.speedMph = physicsState.speedTrueMs * 2.236936;

                const bRx = -bot.dirZ;
                const bRz = bot.dirX;
                const dBx = _bodyB.posX - bot.posX;
                const dBz = _bodyB.posZ - bot.posZ;
                bot.bumpOffsetX += dBx * bRx + dBz * bRz;
                bot.posX = _bodyB.posX;
                bot.posZ = _bodyB.posZ;
                bot.bumpVelX += ((_bodyB.velX - bVx0) * bRx + (_bodyB.velZ - bVz0) * bRz) * 1.15;
                bot.speedMs = Math.sqrt(_bodyB.velX * _bodyB.velX + _bodyB.velZ * _bodyB.velZ);

                collisionShake = Math.min(0.45, Math.max(collisionShake, hit.intensity * 0.4));
                soundEngine.playCollisionSound(hit.intensity);
                spawnCollisionSparks(hit.contactX, hit.contactZ, -hit.normalX, -hit.normalZ, hit.intensity);
              }
            }

            const bm = botMeshes.get(bot.id);
            if (!bm) continue;
            if (dSq <= drawDistSq) {
              bm.root.position.set(bot.posX, 0, bot.posZ);
              bm.root.rotation.y = bot.headingRad;
              if (dSq <= 14400) {
                const spinDelta = (bot.speedMs / bot.car.tireRadiusM) * dt;
                bm.wheels[0].rotation.x += spinDelta;
                bm.wheels[1].rotation.x += spinDelta;
                bm.wheels[2].rotation.x += spinDelta;
                bm.wheels[3].rotation.x += spinDelta;
              }
              bm.root.visible = true;
            } else {
              bm.root.visible = false;
            }
          }
        } else if (bots.length > 0 && (!botsEnabledRef.current || isOnline)) {
          clearBots();
        }

        if (isOnline) {
          multiplayerClient.sendState({
            posX: physicsState.posX,
            posY: physicsState.posY,
            posZ: physicsState.posZ,
            headingRad: physicsState.headingRad,
            speedKmh: physicsState.speedKmh,
            progressM: playerProgressM,
            isBoosting: physicsState.isBoosting,
          });

          _playerBody.posX = physicsState.posX;
          _playerBody.posZ = physicsState.posZ;
          _playerBody.velX = physicsState.velX;
          _playerBody.velZ = physicsState.velZ;
          _playerBody.headingRad = physicsState.headingRad;
          _playerBody.mass = currentCarSpec.mass;
          _playerBody.lengthM = currentCarSpec.wheelbaseM * 1.62;
          _playerBody.widthM = currentCarSpec.trackWidthM * 1.06;

          const activeRemoteIds = new Set<string>();
          for (const [rid, rp] of multiplayerClient.remotePlayers) {
            activeRemoteIds.add(rid);
            _rivalProgressList.push(rp.progressM);
            const rCar = getCarById(rp.carId);
            let entry = remoteMeshes.get(rid);
            if (!entry || entry.carId !== rp.carId || entry.bodyColor !== rp.bodyColor) {
              if (entry) rivalGroup.remove(entry.model.root);
              const model = generateCarModel(
                rCar,
                {
                  ...rCar.colorPresets[0],
                  bodyColor: rp.bodyColor,
                  accentColor: rp.accentColor,
                },
                true,
                true
              );
              model.root.position.set(rp.posX, rp.posY, rp.posZ);
              rivalGroup.add(model.root);
              entry = { model, carId: rp.carId, bodyColor: rp.bodyColor };
              remoteMeshes.set(rid, entry);
            }
            const lerpAmt = Math.min(1, dt * 14);
            const rx = entry.model.root.position.x + (rp.posX - entry.model.root.position.x) * lerpAmt;
            const ry = entry.model.root.position.y + (rp.posY - entry.model.root.position.y) * lerpAmt;
            const rz = entry.model.root.position.z + (rp.posZ - entry.model.root.position.z) * lerpAmt;
            entry.model.root.position.set(rx, ry, rz);
            entry.model.root.rotation.y = rp.headingRad;

            const dx = rx - physicsState.posX;
            const dz = rz - physicsState.posZ;
            const dSq = dx * dx + dz * dz;
            entry.model.root.visible = dSq <= drawDistSq;
            if (dSq > 64) continue;

            const remoteSpeedMs = rp.speedKmh / 3.6;
            _bodyB.posX = rx;
            _bodyB.posZ = rz;
            _bodyB.velX = -Math.sin(rp.headingRad) * remoteSpeedMs;
            _bodyB.velZ = -Math.cos(rp.headingRad) * remoteSpeedMs;
            _bodyB.headingRad = rp.headingRad;
            _bodyB.mass = rCar.mass;
            _bodyB.lengthM = rCar.wheelbaseM * 1.62;
            _bodyB.widthM = rCar.trackWidthM * 1.06;
            const hit = resolveCarToCarCollision(_playerBody, _bodyB, 0.34);
            if (hit.collided) {
              physicsState.posX = _playerBody.posX;
              physicsState.posZ = _playerBody.posZ;
              physicsState.velX = _playerBody.velX;
              physicsState.velZ = _playerBody.velZ;
              physicsState.speedTrueMs = Math.sqrt(_playerBody.velX * _playerBody.velX + _playerBody.velZ * _playerBody.velZ);
              physicsState.speedKmh = physicsState.speedTrueMs * 3.6;
              physicsState.speedMph = physicsState.speedTrueMs * 2.236936;
              collisionShake = Math.min(0.45, Math.max(collisionShake, hit.intensity * 0.4));
              soundEngine.playCollisionSound(hit.intensity);
              spawnCollisionSparks(hit.contactX, hit.contactZ, -hit.normalX, -hit.normalZ, hit.intensity);
            }
          }
          for (const [rid, entry] of remoteMeshes) {
            if (!activeRemoteIds.has(rid)) {
              rivalGroup.remove(entry.model.root);
              remoteMeshes.delete(rid);
            }
          }
        } else if (remoteMeshes.size > 0) {
          for (const entry of remoteMeshes.values()) rivalGroup.remove(entry.model.root);
          remoteMeshes.clear();
        }

        if (builtTrack.barrierHalfWidthM) {
          const barrierBody: CollidableCar = {
            posX: physicsState.posX,
            posZ: physicsState.posZ,
            velX: physicsState.velX,
            velZ: physicsState.velZ,
            headingRad: physicsState.headingRad,
            mass: currentCarSpec.mass,
            lengthM: currentCarSpec.wheelbaseM * 1.62,
            widthM: currentCarSpec.trackWidthM * 1.06,
          };
          const wallHit = resolveBarrierCollision(
            barrierBody,
            Boolean(builtTrack.isInfinite),
            builtTrack.barrierHalfWidthM,
            builtTrack.splinePoints,
            0.34
          );
          if (wallHit.collided) {
            physicsState.posX = barrierBody.posX;
            physicsState.posZ = barrierBody.posZ;
            physicsState.velX = barrierBody.velX;
            physicsState.velZ = barrierBody.velZ;
            physicsState.speedTrueMs = Math.hypot(barrierBody.velX, barrierBody.velZ);
            physicsState.speedKmh = physicsState.speedTrueMs * 3.6;
            physicsState.speedMph = physicsState.speedTrueMs * 2.236936;
            collisionShake = Math.min(0.45, Math.max(collisionShake, wallHit.intensity * 0.38));
            soundEngine.playCollisionSound(wallHit.intensity);
            spawnCollisionSparks(wallHit.contactX, wallHit.contactZ, wallHit.normalX, wallHit.normalZ, wallHit.intensity);
          }
        }

        if (hasActiveSparks) {
          let sparksMoved = false;
          let stillAlive = false;
          for (let i = 0; i < SPARK_COUNT; i++) {
            const sp = sparkData[i];
            if (sp.age >= sp.life) continue;
            sp.age += dt;
            sparksMoved = true;
            if (sp.age >= sp.life) {
              sparkPositions[i * 3 + 1] = -999;
            } else {
              stillAlive = true;
              sp.vy -= 18 * dt;
              sparkPositions[i * 3] += sp.vx * dt;
              sparkPositions[i * 3 + 1] = Math.max(0.05, sparkPositions[i * 3 + 1] + sp.vy * dt);
              sparkPositions[i * 3 + 2] += sp.vz * dt;
            }
          }
          if (sparksMoved) {
            sparkGeo.attributes.position.needsUpdate = true;
          }
          if (!stillAlive) {
            hasActiveSparks = false;
            sparkPoints.visible = false;
          }
        }
        collisionShake = Math.max(0, collisionShake - dt * 1.9);

        const standings = _rivalProgressList.length > 0 ? computeStandingsRank(playerProgressM, _rivalProgressList) : null;

        if ((window as any).__updateRacingHudTelemetry) {
          const speedTestMetrics = builtTrack.isInfinite
            ? {
                distanceM: builtTrack.isFreeDrive ? freeDriveDistanceM : Math.max(0, -physicsState.posZ),
                zeroTo100S,
                zeroTo200S,
                zeroTo300S,
                quarterMileS,
                quarterMileSpeedKmh,
              }
            : null;
          (window as any).__updateRacingHudTelemetry(
            physicsState,
            Math.round(driftScore),
            lapTopSpeedKmh,
            speedTestMetrics,
            standings ? { position: standings.position, total: standings.total, isOnline } : null
          );
        }
      } else if (currentGameState === 'title') {
        rivalGroup.visible = false;
        builtTrack.updateTraffic?.(dt * 0.45, camera.position.x, camera.position.z, undefined, undefined, qCfg.drawDist);
        physicsState.headingRad += dt * 0.45;
        carAttachments.nitroMat.opacity = 0;
        soundEngine.update({
          rpm: currentCarSpec.idleRpm,
          redlineRpm: currentCarSpec.redlineRpm,
          idleRpm: currentCarSpec.idleRpm,
          throttle: 0,
          speedMs: 0,
          gear: 1,
          isShifting: false,
          tireSlipRatio: 0,
          isBraking: false,
          onCurbs: false,
          surfaceGrip: 1.0,
          engineType: currentCarSpec.engineType,
          isBoosting: false,
        });
      }

      if (hasActiveSmoke) {
        let smokeDirty = false;
        let stillAlive = false;
        for (let i = 0; i < SMOKE_COUNT; i++) {
          const p = smokeData[i];
          if (p.age < p.maxAge) {
            p.age += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            const life = Math.max(0, 1 - p.age / p.maxAge);
            const s = p.scale * (1 + (1 - life) * 1.9) * life;
            _smokeDummy.position.set(p.x, p.y, p.z);
            _smokeDummy.scale.set(s, s, s);
            _smokeDummy.updateMatrix();
            smokeInstanced.setMatrixAt(i, _smokeDummy.matrix);
            smokeDirty = true;
            stillAlive = true;
          } else if (p.scale > 0) {
            p.scale = 0;
            _smokeDummy.position.set(0, -100, 0);
            _smokeDummy.scale.set(0, 0, 0);
            _smokeDummy.updateMatrix();
            smokeInstanced.setMatrixAt(i, _smokeDummy.matrix);
            smokeDirty = true;
          }
        }
        if (smokeDirty) {
          smokeInstanced.instanceMatrix.needsUpdate = true;
        }
        if (!stillAlive && !smokeDirty) {
          hasActiveSmoke = false;
          smokeInstanced.visible = false;
        }
      }

      builtCar.root.position.set(physicsState.posX, physicsState.posY, physicsState.posZ);
      builtCar.root.rotation.set(0, physicsState.headingRad, 0);

      builtCar.bodyMesh.rotation.x = physicsState.pitchRad;
      builtCar.bodyMesh.rotation.z = physicsState.rollRad;

      const wheelSpinDelta = (physicsState.speedTrueMs / currentCarSpec.tireRadiusM) * dt;
      for (let i = 0; i < 4; i++) {
        builtCar.wheels[i].rotation.x += wheelSpinDelta;
      }

      const frontSteerVisual = -physicsState.steerAngleRad;
      builtCar.frontWheelSteerPivots[0].rotation.y = frontSteerVisual;
      builtCar.frontWheelSteerPivots[1].rotation.y = frontSteerVisual;

      const isNightEnv = selectedTrackRef.current.skyColor < 0x101830 || selectedTrackRef.current.id.includes('night');
      const lightsActive = headlightsOnRef.current || isNightEnv;
      carAttachments.beamGroup.visible = lightsActive;
      carAttachments.beamMat.opacity = headlightsOnRef.current ? 0.58 : 0.34;
      builtCar.headlightMeshes.forEach((mesh) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = lightsActive ? 4.5 : 0.4;
        }
      });

      const isBraking =
        physicsState.isBrakingHard ||
        (gameStateRef.current === 'playing' &&
          (activeKeys['s'] || activeKeys['arrowdown'] || touchInputsRef.current.brake > 0.2));
      builtCar.brakeLightMeshes.forEach((mesh) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = isBraking ? 4.5 : 0.8;
        mat.color.setHex(isBraking ? 0xff0000 : 0x7f1d1d);
      });
      const targetRotorGlow = isBraking && physicsState.speedTrueMs > 8 ? Math.min(3.5, physicsState.speedKmh / 95) : 0;
      builtCar.brakeDiscMeshes.forEach((disc) => {
        const mat = disc.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity += (targetRotorGlow - mat.emissiveIntensity) * Math.min(1, dt * 6);
        }
      });

      _fwd.set(-Math.sin(physicsState.headingRad), 0, -Math.cos(physicsState.headingRad));
      _rgt.set(Math.cos(physicsState.headingRad), 0, -Math.sin(physicsState.headingRad));
      if (qCfg.useStreaks && currentGameState === 'playing' && physicsState.speedTrueMs > 18) {
        const speedIntensity = Math.min(1, (physicsState.speedTrueMs - 18) / 65);
        streakMat.opacity = speedIntensity * (physicsState.isBoosting ? 0.82 : 0.48);
        streakMat.color.setHex(physicsState.isBoosting ? 0x38bdf8 : 0xf8fafc);
        streakLines.visible = true;
        const streakLen = Math.min(14, 2.2 + physicsState.speedTrueMs * 0.085);
        for (let i = 0; i < STREAK_COUNT; i++) {
          streakZOffsets[i] += physicsState.speedTrueMs * dt * 1.15;
          if (streakZOffsets[i] > 6) {
            streakZOffsets[i] = -38 - Math.random() * 14;
            streakSeedAngles[i] = Math.random() * Math.PI * 2;
          }
          const ang = streakSeedAngles[i];
          const r = streakSeedRadii[i];
          const sx = Math.cos(ang) * r;
          const sy = Math.max(0.35, 1.4 + Math.sin(ang) * r * 0.45);
          const sz = streakZOffsets[i];
          const wx = physicsState.posX + _rgt.x * sx + _fwd.x * (-sz);
          const wy = physicsState.posY + sy;
          const wz = physicsState.posZ + _rgt.z * sx + _fwd.z * (-sz);
          streakPositions[i * 6] = wx;
          streakPositions[i * 6 + 1] = wy;
          streakPositions[i * 6 + 2] = wz;
          streakPositions[i * 6 + 3] = wx - _fwd.x * streakLen;
          streakPositions[i * 6 + 4] = wy;
          streakPositions[i * 6 + 5] = wz - _fwd.z * streakLen;
        }
        streakGeo.attributes.position.needsUpdate = true;
      } else if (streakLines.visible) {
        streakMat.opacity = 0;
        streakLines.visible = false;
      }

      _carPos.set(physicsState.posX, physicsState.posY + 1.2, physicsState.posZ);

      if (currentGameState === 'title') {
        const camDistance = 6.0;
        const camHeight = 1.85;
        const angle = now * 0.0004 + 0.5;
        camera.position.set(
          physicsState.posX + Math.cos(angle) * camDistance,
          physicsState.posY + camHeight,
          physicsState.posZ + Math.sin(angle) * camDistance
        );
        _camTarget.set(physicsState.posX, physicsState.posY + 0.55, physicsState.posZ);
        camera.lookAt(_camTarget);
      } else {
        const viewMode = currentSettings.cameraView;

        if (viewMode === 'hood') {
          _hoodPos.copy(_carPos).addScaledVector(_fwd, currentCarSpec.wheelbaseM * 0.5);
          _hoodPos.y += 0.25;
          camera.position.copy(_hoodPos);
          _camTarget.copy(_hoodPos).addScaledVector(_fwd, 20);
          camera.lookAt(_camTarget);
        } else if (viewMode === 'cockpit') {
          _cockpitPos.copy(_carPos).addScaledVector(_fwd, -0.1);
          _cockpitPos.y += 0.45;
          camera.position.copy(_cockpitPos);
          _camTarget.copy(_cockpitPos).addScaledVector(_fwd, 25);
          camera.lookAt(_camTarget);
        } else {
          const zoom = Math.max(0.8, Math.min(2.6, cameraZoomFactorRef.current || 1.0));
          const baseDistance = 6.4 * zoom;
          const baseHeight = 2.15 * (1 + (zoom - 1) * 0.72);
          const speedFactor = Math.min(1.0, physicsState.speedKmh / 320);
          const nitroKick = physicsState.isBoosting ? 1.6 : 0.0;

          _desiredCamPos
            .copy(_carPos)
            .addScaledVector(_fwd, -(baseDistance + speedFactor * 1.8 - nitroKick * 0.95));
          _desiredCamPos.y += baseHeight + speedFactor * 0.18;

          if (snapCameraNextFrame) {
            camera.position.copy(_desiredCamPos);
            snapCameraNextFrame = false;
          } else {
            camera.position.lerp(_desiredCamPos, 1.0 - Math.exp(-16 * dt));
          }
          const speedRumble = physicsState.isBoosting ? 0.095 : physicsState.speedKmh > 240 ? 0.045 : 0;
          const totalShake = speedRumble + collisionShake;
          if (totalShake > 0.001) {
            camera.position.x += (Math.random() - 0.5) * totalShake;
            camera.position.y += (Math.random() - 0.5) * totalShake;
          }
          _camTarget.copy(_carPos).addScaledVector(_fwd, 24);
          _camTarget.y += 0.55;
          camera.lookAt(_camTarget);

          const zoomFovBonus = (zoom - 1) * 14;
          const targetFov = Math.min(125, 66 + zoomFovBonus + speedFactor * 42 + (physicsState.isBoosting ? 18 : 0));
          if (Math.abs(targetFov - camera.fov) > 0.05) {
            camera.fov += (targetFov - camera.fov) * Math.min(1.0, dt * 10);
            camera.updateProjectionMatrix();
          }
        }
      }

      skyDome.position.copy(camera.position);

      camera.updateMatrixWorld();
      _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_projScreenMatrix);

      if (trackCullables.length > 0) {
        const camX = camera.position.x;
        const camZ = camera.position.z;
        const maxObjDist = qCfg.far + 80;
        for (let i = 0; i < trackCullables.length; i++) {
          const c = trackCullables[i];
          const cx = c.obj.position.x + c.ox;
          const cy = c.obj.position.y + c.oy;
          const cz = c.obj.position.z + c.oz;
          const dx = cx - camX;
          const dz = cz - camZ;
          const maxR = maxObjDist + c.r;
          if (dx * dx + dz * dz > maxR * maxR) {
            c.obj.visible = false;
            continue;
          }
          _cullSphere.center.set(cx, cy, cz);
          _cullSphere.radius = c.r;
          c.obj.visible = _frustum.intersectsSphere(_cullSphere);
        }
      }

      if (rivalGroup.visible) {
        for (const bm of botMeshes.values()) {
          if (!bm.root.visible) continue;
          _cullSphere.center.set(bm.root.position.x, bm.root.position.y + 0.9, bm.root.position.z);
          _cullSphere.radius = 3.5;
          bm.root.visible = _frustum.intersectsSphere(_cullSphere);
        }
        for (const entry of remoteMeshes.values()) {
          if (!entry.model.root.visible) continue;
          _cullSphere.center.set(entry.model.root.position.x, entry.model.root.position.y + 0.9, entry.model.root.position.z);
          _cullSphere.radius = 3.5;
          entry.model.root.visible = _frustum.intersectsSphere(_cullSphere);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        animationFrameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      animationFrameId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      appliedPixelRatio = getTargetPixelRatio();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(appliedPixelRatio);
      renderer.setSize(w, h, false);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      clearTimeout(animationFrameId);
      renderer.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-zinc-950 z-0 touch-none"
      data-testid="racing-canvas-container"
    />
  );
};
