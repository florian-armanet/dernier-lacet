// Debug panel to tune the feel live (phase 1, step 7), toggled with F2.
// Changes go through the engine's tuning functions, never straight to its state.
import { getRider, setParams, setProfile, type Race, type RiderId } from '../engine';
import {
  SETTING_GROUPS,
  defaultValue,
  saveTuning,
  tune,
  tunedValue,
  type Setting,
  type Tuning,
} from './tuning';

const TOGGLE_KEY = 'F2';

export class TuningPanel {
  private readonly root: HTMLElement;
  private readonly readout: HTMLElement;
  private readonly status: HTMLElement;
  /** Brings each slider back in line with the tuning. */
  private readonly refreshers: (() => void)[] = [];

  constructor(
    parent: HTMLElement,
    private readonly race: Race,
    private readonly riderId: RiderId,
    private readonly tuning: Tuning,
  ) {
    this.root = add(parent, 'section', 'tuning');
    this.root.hidden = true;
    this.readout = add(this.root, 'div', '');

    const buttons = add(this.root, 'div', 'tuning-buttons');
    this.button(buttons, 'Relancer la course', () => window.location.reload());
    this.button(buttons, 'Copier les réglages', () => void this.copy());
    this.button(buttons, 'Tout réinitialiser', () => this.reset());
    this.status = add(this.root, 'div', '', '* pris en compte à la prochaine course');

    for (const group of SETTING_GROUPS) {
      add(this.root, 'h2', '', group.title);
      for (const setting of group.settings) this.slider(setting);
    }

    window.addEventListener('keydown', (event) => {
      if (event.code !== TOGGLE_KEY || event.repeat) return;
      event.preventDefault();
      this.root.hidden = !this.root.hidden;
    });
  }

  /** Refreshes the live readout; call once per frame. */
  update(): void {
    if (this.root.hidden) return;
    const rider = getRider(this.race, this.riderId);
    const power = Math.round((rider.power / rider.profile.thresholdPower) * 100);
    const text = `Puissance : ${power} % du seuil · abri : ${Math.round(rider.draft * 100)} %`;
    if (this.readout.textContent !== text) this.readout.textContent = text;
  }

  private slider(setting: Setting): void {
    const label = add(this.root, 'label', '');
    const row = add(label, 'div', 'tuning-row');
    add(row, 'span', '', setting.label + (setting.onRestart ? ' *' : ''));
    const value = add(row, 'span', '');
    const input = add(label, 'input', '');
    input.type = 'range';
    input.min = String(setting.min);
    input.max = String(setting.max);
    input.step = String(setting.step);

    const refresh = () => {
      const current = tunedValue(this.tuning, setting);
      input.value = String(current);
      value.textContent = current.toLocaleString('fr-FR', { maximumFractionDigits: 4 });
      label.classList.toggle('tuning-changed', current !== defaultValue(setting));
    };
    input.addEventListener('input', () => {
      tune(this.tuning, setting, Number(input.value));
      this.apply(setting);
      saveTuning(this.tuning);
      refresh();
    });
    // Give the keyboard back to the race once the slider is released.
    input.addEventListener('change', () => input.blur());
    this.refreshers.push(refresh);
    refresh();
  }

  private apply(setting: Setting): void {
    const value = tunedValue(this.tuning, setting);
    if (setting.target === 'params') setParams(this.race, { [setting.key]: value });
    else setProfile(this.race, this.riderId, { [setting.key]: value });
  }

  private reset(): void {
    this.tuning.params = {};
    this.tuning.profile = {};
    for (const setting of SETTING_GROUPS.flatMap((group) => group.settings)) this.apply(setting);
    saveTuning(this.tuning);
    for (const refresh of this.refreshers) refresh();
    this.status.textContent = 'Réglages par défaut rétablis';
  }

  /** Copies the changed values, ready to be carried over to the engine's defaults. */
  private async copy(): Promise<void> {
    const text = JSON.stringify(this.tuning, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      this.status.textContent = 'Réglages copiés';
    } catch {
      this.status.textContent = `Copie impossible, à recopier : ${text}`;
    }
  }

  private button(parent: HTMLElement, text: string, action: () => void): void {
    const button = add(parent, 'button', '', text);
    button.type = 'button';
    button.addEventListener('click', () => {
      button.blur();
      action();
    });
  }
}

function add<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}
