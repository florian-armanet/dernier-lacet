// Keyboard state, read by physical key position (`KeyboardEvent.code`), so the
// AZERTY mapping from CONCEPTION.md sits on the same keys whatever the layout:
// the key labelled Z on AZERTY is `KeyW`, Q is `KeyA`, A is `KeyQ`.

/** Keys whose browser default (scrolling, quick find) would get in the way of riding. */
const CAPTURED = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyQ',
  'KeyE',
  'Space',
  'ShiftLeft',
  'ShiftRight',
  'Digit1',
  'Digit2',
  'Numpad1',
  'Numpad2',
]);

export class KeyboardDevice {
  private readonly held = new Set<string>();
  /** Keys pressed since the last `endFrame()`, auto-repeat excluded. */
  private readonly pressed = new Set<string>();

  constructor(target: Window = window) {
    target.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (CAPTURED.has(event.code)) event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
    });
    target.addEventListener('keyup', (event) => this.held.delete(event.code));
    // Keys released while the window is out of focus never send keyup.
    target.addEventListener('blur', () => this.held.clear());
  }

  isHeld(...codes: string[]): boolean {
    return codes.some((code) => this.held.has(code));
  }

  wasPressed(...codes: string[]): boolean {
    return codes.some((code) => this.pressed.has(code));
  }

  /** Clears this frame's presses; call once the frame's input has been read. */
  endFrame(): void {
    this.pressed.clear();
  }
}
