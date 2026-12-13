// A rider on a bike built from simple shapes, posed each frame from engine state.
// Local axes: forward is -z, up is +y, right is +x; the origin sits on the road
// halfway between the wheels.
import * as THREE from 'three';
import { addOutline, toon } from './toon';

const WHEEL_RADIUS = 0.34;
const HALF_WHEELBASE = 0.5;
const CRANK_LENGTH = 0.17;
const THIGH = 0.46;
const SHIN = 0.46;
const TORSO = 0.58;
const HIP_SPACING = 0.1;
/** Crank angle per metre ridden, rad: about 95 rpm at 43 km/h. */
const CRANK_PER_METRE = 0.83;
/** Power under which the rider freewheels, W. */
const PEDALLING_POWER = 20;
/** Roll per m/s of lateral speed, rad. */
const LEAN_PER_LATERAL_SPEED = 0.12;
/** Rate at which pose changes settle, 1/s. */
const POSE_RATE = 6;

const FRAME_COLOR = 0x2a2e35;
const TYRE_COLOR = 0x15171a;
const SHORTS_COLOR = 0x1e2228;
const SKIN_COLOR = 0xe9b48a;

const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 8);
const torsoGeometry = new THREE.CapsuleGeometry(0.15, TORSO - 0.1, 4, 10);
const headGeometry = new THREE.SphereGeometry(0.11, 12, 10);
const helmetGeometry = new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const wheelGeometry = new THREE.TorusGeometry(WHEEL_RADIUS - 0.02, 0.025, 6, 28);
const markerGeometry = new THREE.ConeGeometry(0.16, 0.3, 4);

const UP = new THREE.Vector3(0, 1, 0);
const scratch = new THREE.Vector3();

/** What the model reads from the engine each frame. */
export interface RiderModelInput {
  /** Bike centre in world space. */
  x: number;
  z: number;
  /** Lateral speed, m/s (positive to the right). */
  lateralSpeed: number;
  /** Distance ridden since the previous frame, m. */
  travelled: number;
  power: number;
  aero: boolean;
  /** 0 seated, 1 full attack (out of the saddle). */
  attackRamp: number;
}

export interface RiderModelOptions {
  jersey: THREE.ColorRepresentation;
  helmet: THREE.ColorRepresentation;
  /** Shows a marker above the head. */
  marked?: boolean;
}

interface Limb {
  mesh: THREE.Mesh;
  radius: number;
}

export class RiderModel {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly torso: THREE.Mesh;
  private readonly head: THREE.Group;
  private readonly thighs: [Limb, Limb];
  private readonly shins: [Limb, Limb];
  private readonly arms: [Limb, Limb];
  private crank = 0;
  private roll = 0;
  private aero = 0;
  private standing = 0;

  constructor(options: RiderModelOptions) {
    this.root.add(this.body);
    this.buildBike();

    this.torso = addOutline(shadowed(new THREE.Mesh(torsoGeometry, toon(options.jersey))), 1.08);
    this.body.add(this.torso);

    this.head = new THREE.Group();
    this.head.add(shadowed(new THREE.Mesh(headGeometry, toon(SKIN_COLOR))));
    const helmet = shadowed(new THREE.Mesh(helmetGeometry, toon(options.helmet)));
    helmet.position.y = 0.02;
    helmet.scale.set(1, 0.9, 1.3);
    this.head.add(helmet);
    this.body.add(this.head);

    this.thighs = [this.limb(SHORTS_COLOR, 0.07), this.limb(SHORTS_COLOR, 0.07)];
    this.shins = [this.limb(SKIN_COLOR, 0.05), this.limb(SKIN_COLOR, 0.05)];
    this.arms = [this.limb(options.jersey, 0.045), this.limb(options.jersey, 0.045)];

    if (options.marked) {
      const marker = new THREE.Mesh(markerGeometry, toon(0xffd23f));
      marker.rotation.x = Math.PI;
      marker.position.set(0, 2.1, -0.2);
      this.root.add(marker);
    }
    this.update(
      { x: 0, z: 0, lateralSpeed: 0, travelled: 0, power: 0, aero: false, attackRamp: 0 },
      0,
    );
  }

  update(input: RiderModelInput, frameSeconds: number): void {
    const settle = 1 - Math.exp(-POSE_RATE * frameSeconds);
    if (input.power > PEDALLING_POWER) this.crank += input.travelled * CRANK_PER_METRE;
    this.aero += ((input.aero ? 1 : 0) - this.aero) * settle;
    this.standing += (smoothstep(0.2, 0.8, input.attackRamp) - this.standing) * settle;
    this.roll += (-input.lateralSpeed * LEAN_PER_LATERAL_SPEED - this.roll) * settle;

    this.root.position.set(input.x, 0, input.z);
    // Out of the saddle the bike rocks with the pedal stroke.
    this.body.rotation.z = this.roll + Math.sin(this.crank) * 0.1 * this.standing;

    const hips = new THREE.Vector3(
      0,
      lerp(0.98, 1.1, this.standing),
      lerp(0.24, 0.02, this.standing),
    );
    const torsoAngle = lerp(lerp(0.7, 0.38, this.aero), 0.6, this.standing);
    const shoulders = hips
      .clone()
      .add(new THREE.Vector3(0, Math.sin(torsoAngle), -Math.cos(torsoAngle)).multiplyScalar(TORSO));
    placeBetween(this.torso, hips, shoulders);
    this.torso.scale.setScalar(1);

    this.head.position.copy(shoulders).add(new THREE.Vector3(0, 0.15, -0.1));
    this.head.rotation.x = lerp(0.15, 0.35, this.aero);

    const bottomBracket = new THREE.Vector3(0, 0.3, 0.05);
    for (const [i, side] of [-1, 1].entries()) {
      const angle = this.crank + (side < 0 ? Math.PI : 0);
      const hip = hips.clone().setX(side * HIP_SPACING);
      // Angle 0 is the bottom of the stroke; from there the pedal moves back
      // (+z), up, forward over the top, then down.
      const pedal = new THREE.Vector3(
        side * 0.13,
        bottomBracket.y - CRANK_LENGTH * Math.cos(angle),
        bottomBracket.z + CRANK_LENGTH * Math.sin(angle),
      );
      const knee = kneeFor(hip, pedal);
      setLimb(this.thighs[i]!, hip, knee);
      setLimb(this.shins[i]!, knee, pedal);

      const shoulder = shoulders.clone().setX(side * 0.18);
      const hand = new THREE.Vector3(side * 0.2, lerp(0.95, 0.9, this.aero), -0.5);
      setLimb(this.arms[i]!, shoulder, hand);
    }
  }

  private buildBike(): void {
    const frame = toon(FRAME_COLOR);
    const rear = new THREE.Vector3(0, WHEEL_RADIUS, HALF_WHEELBASE);
    const front = new THREE.Vector3(0, WHEEL_RADIUS, -HALF_WHEELBASE);
    const bottomBracket = new THREE.Vector3(0, 0.3, 0.05);
    const seat = new THREE.Vector3(0, 0.88, 0.24);
    const headTube = new THREE.Vector3(0, 0.84, -0.4);
    const bar = new THREE.Vector3(0, 0.92, -0.48);
    const tubes: [THREE.Vector3, THREE.Vector3][] = [
      [rear, bottomBracket],
      [rear, seat],
      [bottomBracket, seat],
      [seat, headTube],
      [bottomBracket, headTube],
      [headTube, front],
      [headTube, bar],
    ];
    for (const [from, to] of tubes) {
      const tube = shadowed(new THREE.Mesh(unitCylinder, frame));
      setLimb({ mesh: tube, radius: 0.022 }, from, to);
      this.body.add(tube);
    }
    const handlebar = shadowed(new THREE.Mesh(unitCylinder, frame));
    setLimb({ mesh: handlebar, radius: 0.018 }, bar.clone().setX(-0.22), bar.clone().setX(0.22));
    this.body.add(handlebar);

    for (const axle of [rear, front]) {
      const wheel = shadowed(new THREE.Mesh(wheelGeometry, toon(TYRE_COLOR)));
      wheel.position.copy(axle);
      wheel.rotation.y = Math.PI / 2;
      this.body.add(wheel);
    }
  }

  private limb(color: THREE.ColorRepresentation, radius: number): Limb {
    const mesh = addOutline(shadowed(new THREE.Mesh(unitCylinder, toon(color))), 1.3);
    // The outline hull must not lengthen the limb, only thicken it.
    mesh.children[0]!.scale.set(1.35, 1, 1.35);
    this.body.add(mesh);
    return { mesh, radius };
  }
}

/** Knee position for a hip and a pedal, bending forward (two-bone IK in the y-z plane). */
function kneeFor(hip: THREE.Vector3, foot: THREE.Vector3): THREE.Vector3 {
  const dz = foot.z - hip.z;
  const dy = foot.y - hip.y;
  const reach = Math.min(Math.hypot(dz, dy), THIGH + SHIN - 1e-3);
  const cos = (THIGH * THIGH + reach * reach - SHIN * SHIN) / (2 * THIGH * reach);
  const angle = Math.atan2(dy, dz) - Math.acos(Math.max(-1, Math.min(1, cos)));
  return new THREE.Vector3(
    (hip.x + foot.x) / 2,
    hip.y + THIGH * Math.sin(angle),
    hip.z + THIGH * Math.cos(angle),
  );
}

/** Stretches a unit cylinder between two points. */
function setLimb(limb: Limb, from: THREE.Vector3, to: THREE.Vector3): void {
  placeBetween(limb.mesh, from, to);
  limb.mesh.scale.set(limb.radius, from.distanceTo(to), limb.radius);
}

/** Centres a y-aligned mesh between two points and points its y axis along them. */
function placeBetween(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  scratch.copy(to).sub(from).normalize();
  mesh.quaternion.setFromUnitVectors(UP, scratch);
}

function shadowed(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  return mesh;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
