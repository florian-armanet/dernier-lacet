// Turns keyboard and gamepad input into the player's rider commands, with the
// mappings from CONCEPTION.md. Input only flows into the engine as commands
// and gels (ADR 0002). Both devices work at once; for the effort level, the
// last one used takes over.
import { getRider, setCommand, takeGel, type Race, type RiderId } from '../engine';
import { PAD, type GamepadDevice } from './gamepad';
import type { KeyboardDevice } from './keyboard';

/** Keyboard effort levels: Z / S move one level up or down. */
export const KEYBOARD_EFFORT_LEVELS = 10;
/** Effort level at the start: just below where the endurance gauge starts draining. */
const START_EFFORT = 0.6;

const KEY = {
  effortUp: ['KeyW'], // Z on AZERTY
  effortDown: ['KeyS'],
  left: ['KeyA'], // Q on AZERTY
  right: ['KeyD'],
  brake: ['ShiftLeft', 'ShiftRight'],
  attack: ['Space'],
  followWheel: ['KeyE'],
  aero: ['KeyQ'], // A on AZERTY
  enduranceGel: ['Digit1', 'Numpad1'],
  attackGel: ['Digit2', 'Numpad2'],
};

export class PlayerControls {
  /** Effort level held by the keyboard, or locked on the gamepad, 0..1. */
  private effort = START_EFFORT;
  /** Effort level held by pace lock on the gamepad; null while R2 alone sets it. */
  private paceLock: number | null = null;
  /** Which device sets the effort level. */
  private effortSource: 'keyboard' | 'gamepad' = 'keyboard';

  constructor(
    private readonly race: Race,
    private readonly riderId: RiderId,
    private readonly keyboard: KeyboardDevice,
    private readonly gamepad: GamepadDevice,
  ) {
    setCommand(race, riderId, { effort: this.effort });
  }

  /** Effort level the rider is told to hold, 0..1. */
  get effortLevel(): number {
    return this.effort;
  }

  get paceLocked(): boolean {
    return this.effortSource === 'keyboard' || this.paceLock !== null;
  }

  /** Reads both devices and updates the rider's command; call once per frame. */
  update(): void {
    const { keyboard: kb, gamepad: pad } = this;
    pad.poll();
    const command = getRider(this.race, this.riderId).command;

    this.updateEffort();

    const steer = clamp(
      (kb.isHeld(...KEY.right) ? 1 : 0) - (kb.isHeld(...KEY.left) ? 1 : 0) + pad.steer(),
      -1,
      1,
    );
    let followWheel = command.followWheel;
    if (kb.wasPressed(...KEY.followWheel) || pad.wasPressed(PAD.r1)) followWheel = !followWheel;
    // Steering away means leaving the wheel; follow wheel would hold the line otherwise.
    if (steer !== 0) followWheel = false;

    // Launching an attack leaves the wheel too. Follow wheel pressed during the
    // attack asks for the next wheel ahead once the attack ends.
    const attacking = kb.isHeld(...KEY.attack) || pad.isHeld(PAD.cross);
    if (attacking && !command.attacking) followWheel = false;

    let aero = command.aero;
    if (kb.wasPressed(...KEY.aero) || pad.wasPressed(PAD.circle)) aero = !aero;

    setCommand(this.race, this.riderId, {
      effort: this.effort,
      steer,
      braking: kb.isHeld(...KEY.brake) || pad.isHeld(PAD.l2),
      attacking,
      aero,
      followWheel,
    });

    if (kb.wasPressed(...KEY.enduranceGel) || pad.wasPressed(PAD.dpadLeft)) {
      takeGel(this.race, this.riderId, 'endurance');
    }
    if (kb.wasPressed(...KEY.attackGel) || pad.wasPressed(PAD.dpadRight)) {
      takeGel(this.race, this.riderId, 'attack');
    }

    kb.endFrame();
  }

  private updateEffort(): void {
    const { keyboard: kb, gamepad: pad } = this;
    const step = 1 / KEYBOARD_EFFORT_LEVELS;

    // Keyboard: Z / S step through levels; the level holds on its own (pace lock is automatic).
    const keySteps =
      (kb.wasPressed(...KEY.effortUp) ? 1 : 0) - (kb.wasPressed(...KEY.effortDown) ? 1 : 0);
    if (keySteps !== 0) {
      this.effortSource = 'keyboard';
      this.paceLock = null;
      this.effort = clamp((Math.round(this.effort / step) + keySteps) * step, 0, 1);
      return;
    }

    // Gamepad: R2 sets the level; Triangle locks it so the trigger can be released.
    // While locked, pressing R2 further rides above the locked level.
    if (pad.wasPressed(PAD.triangle)) {
      this.paceLock = this.paceLock === null ? this.effort : null;
      this.effortSource = 'gamepad';
    }
    if (pad.moved(PAD.r2)) this.effortSource = 'gamepad';
    if (this.effortSource === 'gamepad') {
      const trigger = pad.analog(PAD.r2);
      this.effort = this.paceLock === null ? trigger : Math.max(this.paceLock, trigger);
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
