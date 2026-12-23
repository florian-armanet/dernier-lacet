// Draws a race from engine state. Reads the race, never writes it (ADR 0002).
// Positions are interpolated between the last two engine timesteps so motion
// stays smooth whatever the display's frame rate.
import * as THREE from 'three';
import { FIXED_TIMESTEP, type Race, type Rider, type RiderId } from '../engine';
import { RiderModel } from './rider-model';
import { createRoad } from './road';

const SKY_COLOR = 0xcfe6f2;
/** Fictional jerseys for AI riders until teams exist. */
const JERSEYS = [0x2f6fd0, 0x3aa35b, 0xf2c230, 0xf4f4f0, 0x2b2f36, 0xf08a24, 0x7d4fc4, 0x25a7b8];
const PLAYER_JERSEY = 0xe0442e;
/** Jersey and helmet reserved for sprinters, so the player can pick their wheel. */
const SPRINTER_JERSEY = 0xff5fae;

/** Chase camera, relative to the followed rider: behind and above. */
const CAMERA_BACK = 8;
const CAMERA_HEIGHT = 5.5;
const CAMERA_LOOK_AHEAD = 6;
/** Share of the rider's lateral offset the camera follows. */
const CAMERA_LATERAL_FOLLOW = 0.7;
const CAMERA_RATE = 3;
/** Half-size of the shadow area around the followed rider, m. */
const SHADOW_EXTENT = 30;

interface Snapshot {
  distance: number;
  lateral: number;
}

export class RaceView {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.3, 500);
  private readonly sun = new THREE.DirectionalLight(0xfff4e0, 2);
  private readonly models: RiderModel[];
  private readonly previous: Snapshot[];
  private readonly lastDistance: number[];
  private readonly focusIndex: number;
  private cameraX = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly race: Race,
    focusId: RiderId,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene.background = new THREE.Color(SKY_COLOR);
    this.scene.fog = new THREE.Fog(SKY_COLOR, 150, 450);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x6f8f55, 1.1));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, {
      left: -SHADOW_EXTENT,
      right: SHADOW_EXTENT,
      top: SHADOW_EXTENT,
      bottom: -SHADOW_EXTENT,
      near: 1,
      far: 120,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.scene.add(this.sun, this.sun.target);

    this.scene.add(createRoad(race.stageLength, race.params.roadWidth));

    this.focusIndex = race.riders.findIndex((rider) => rider.id === focusId);
    if (this.focusIndex < 0) throw new Error(`Unknown rider id: ${focusId}`);
    this.models = race.riders.map((rider, i) => {
      const player = i === this.focusIndex;
      const sprinter = !player && rider.ai?.sprinter === true;
      const model = new RiderModel({
        jersey: player ? PLAYER_JERSEY : sprinter ? SPRINTER_JERSEY : JERSEYS[i % JERSEYS.length]!,
        helmet: player ? 0xffffff : sprinter ? SPRINTER_JERSEY : JERSEYS[(i + 3) % JERSEYS.length]!,
        marked: player,
      });
      this.scene.add(model.root);
      return model;
    });
    this.previous = race.riders.map(snapshot);
    this.lastDistance = race.riders.map((rider) => rider.distance);
    this.cameraX = race.riders[this.focusIndex]!.lateral * CAMERA_LATERAL_FOLLOW;

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  /** Call before each engine step, so the next frame can interpolate from it. */
  captureState(): void {
    this.race.riders.forEach((rider, i) => {
      const previous = this.previous[i]!;
      previous.distance = rider.distance;
      previous.lateral = rider.lateral;
    });
  }

  /**
   * Draws the race.
   * @param alpha share of a timestep elapsed since the last engine step, 0..1
   * @param frameSeconds wall time since the previous frame
   */
  render(alpha: number, frameSeconds: number): void {
    const { bikeLength } = this.race.params;
    this.race.riders.forEach((rider, i) => {
      const previous = this.previous[i]!;
      const distance = lerp(previous.distance, rider.distance, alpha);
      const lateral = lerp(previous.lateral, rider.lateral, alpha);
      this.models[i]!.update(
        {
          x: lateral,
          z: -(distance - bikeLength / 2),
          lateralSpeed: (rider.lateral - previous.lateral) / FIXED_TIMESTEP,
          travelled: distance - this.lastDistance[i]!,
          power: rider.power,
          aero: rider.command.aero,
          attackRamp: rider.attackRamp,
        },
        frameSeconds,
      );
      this.lastDistance[i] = distance;
    });

    this.updateCamera(frameSeconds);
    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(frameSeconds: number): void {
    const focus = this.models[this.focusIndex]!.root.position;
    const settle = 1 - Math.exp(-CAMERA_RATE * frameSeconds);
    this.cameraX += (focus.x * CAMERA_LATERAL_FOLLOW - this.cameraX) * settle;
    this.camera.position.set(this.cameraX, CAMERA_HEIGHT, focus.z + CAMERA_BACK);
    this.camera.lookAt(this.cameraX, 1, focus.z - CAMERA_LOOK_AHEAD);

    // The sun follows the followed rider so shadows stay sharp around them.
    this.sun.target.position.set(0, 0, focus.z - SHADOW_EXTENT / 2);
    this.sun.position.set(-20, 40, focus.z - SHADOW_EXTENT / 2 + 15);
  }

  private resize(): void {
    const { innerWidth: width, innerHeight: height } = window;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}

function snapshot(rider: Rider): Snapshot {
  return { distance: rider.distance, lateral: rider.lateral };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
