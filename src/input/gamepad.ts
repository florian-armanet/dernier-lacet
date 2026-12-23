// Gamepad state, polled once a frame from the browser's Gamepad API. Uses the
// first connected pad with the standard mapping (PS5 pads report it in
// Chromium and Firefox); button indices below follow that mapping.

export const PAD = {
  cross: 0,
  circle: 1,
  triangle: 3,
  r1: 5,
  l2: 6,
  r2: 7,
  dpadLeft: 14,
  dpadRight: 15,
} as const;

/** Stick travel ignored around the centre, 0..1. */
const STICK_DEADZONE = 0.2;
/** Trigger travel ignored at rest, 0..1. */
const TRIGGER_DEADZONE = 0.05;
/** Analog value above which a button counts as held. */
const BUTTON_THRESHOLD = 0.5;

export class GamepadDevice {
  private buttons: number[] = [];
  private previous: number[] = [];
  private stickX = 0;

  /** Reads the pad's current state; call once per frame before reading inputs. */
  poll(): void {
    const pad = findPad();
    this.previous = this.buttons;
    this.buttons = pad ? pad.buttons.map((button) => button.value) : [];
    this.stickX = pad ? deadzone(pad.axes[0] ?? 0, STICK_DEADZONE) : 0;
  }

  isHeld(button: number): boolean {
    return (this.buttons[button] ?? 0) >= BUTTON_THRESHOLD;
  }

  wasPressed(button: number): boolean {
    return this.isHeld(button) && (this.previous[button] ?? 0) < BUTTON_THRESHOLD;
  }

  /** Analog value of a button, 0..1, with the rest position ignored. */
  analog(button: number): number {
    return deadzone(this.buttons[button] ?? 0, TRIGGER_DEADZONE);
  }

  /** Whether a button's analog value moved since the last poll. */
  moved(button: number): boolean {
    const before = deadzone(this.previous[button] ?? 0, TRIGGER_DEADZONE);
    return this.analog(button) !== before;
  }

  /** Left stick, horizontal: -1 (left) to 1 (right). */
  steer(): number {
    return this.stickX;
  }
}

function findPad(): Gamepad | null {
  if (typeof navigator.getGamepads !== 'function') return null;
  for (const pad of navigator.getGamepads()) {
    if (pad?.connected && pad.mapping === 'standard') return pad;
  }
  return null;
}

/** Zeroes values within the deadzone and rescales the rest to keep the full range. */
function deadzone(value: number, zone: number): number {
  const size = Math.abs(value);
  if (size <= zone) return 0;
  return (Math.sign(value) * (size - zone)) / (1 - zone);
}
