// Feel-tuning values (phase 1, step 7): which engine values the debug panel
// adjusts, and their storage in the browser so they survive a restart.
import { DEFAULT_PARAMS, DEFAULT_PROFILE, type EngineParams, type RiderProfile } from '../engine';

/** Values changed from the defaults. The profile is the player's rider's. */
export interface Tuning {
  params: Partial<EngineParams>;
  profile: Partial<RiderProfile>;
}

interface SettingRange {
  label: string;
  min: number;
  max: number;
  step: number;
  /** Read only when the race is created, so a change needs a restart. */
  onRestart?: boolean;
}

export type Setting = SettingRange &
  ({ target: 'params'; key: keyof EngineParams } | { target: 'profile'; key: keyof RiderProfile });

function param(
  key: keyof EngineParams,
  label: string,
  min: number,
  max: number,
  step: number,
  onRestart = false,
): Setting {
  return { target: 'params', key, label, min, max, step, onRestart };
}

export const SETTING_GROUPS: readonly { title: string; settings: readonly Setting[] }[] = [
  {
    title: 'Aspiration',
    settings: [
      param('draftPeak', 'Abri derrière une roue', 0, 0.7, 0.01),
      param('draftCap', 'Abri maximal en peloton', 0, 0.9, 0.01),
      param('draftBestGap', "Écart idéal jusqu'à (m)", 0, 2, 0.05),
      param('draftRange', "Portée de l'abri (m)", 1, 10, 0.1),
      param('draftWidth', "Largeur de l'abri (m)", 0.3, 2, 0.05),
    ],
  },
  {
    title: 'Énergie',
    settings: [
      param('enduranceDrainStart', "Effort long : seuil d'usure (× seuil)", 0.5, 1.2, 0.01),
      param('enduranceDrainRate', 'Effort long : usure', 0, 0.03, 0.0001),
      param('enduranceRefillRate', 'Effort long : récupération (/s)', 0, 0.005, 0.0001),
      param('attackRecoveryBelow', 'Attaque : récupère sous (× seuil)', 0.5, 1.2, 0.01),
      param('attackRefillRate', 'Attaque : récupération (/s)', 0, 0.05, 0.001),
      param('gelsPerGauge', 'Gels par jauge', 0, 5, 1, true),
      param('gelDelay', "Gel : délai d'effet (s)", 0, 60, 1),
      param('enduranceGelAmount', 'Gel effort long : recharge', 0, 1, 0.05),
      param('attackGelAmount', 'Gel attaque : recharge', 0, 1, 0.05),
      param('bonkPowerRatio', 'Défaillance : puissance (× seuil)', 0.3, 1, 0.01),
      param('bonkDuration', 'Défaillance : durée (s)', 0, 120, 1),
    ],
  },
  {
    title: 'Sprint et attaque',
    settings: [
      {
        target: 'profile',
        key: 'sprintPeakRatio',
        label: 'Votre puissance de pointe (× seuil)',
        min: 2,
        max: 5,
        step: 0.05,
      },
      param('attackRampTime', 'Temps de montée (s)', 0.2, 5, 0.1),
      param('attackDrainStart', "Attaque : seuil d'usure (× seuil)", 0.9, 1.8, 0.01),
      param('attackDrainRate', 'Attaque : usure', 0, 0.15, 0.001),
      param('spentPowerRatio', 'Puissance jauge vide (× seuil)', 0.5, 1.2, 0.01),
      param('spentRecoveryLevel', 'Jauge à regagner pour repartir', 0, 0.5, 0.01),
      param('aiFinalPaceSpeed', 'Allure finale du peloton (m/s)', 10, 16, 0.1),
      param('aiSprintLaunchMin', 'Sprinteurs : lancement au plus tard (m)', 50, 600, 10, true),
      param('aiSprintLaunchMax', 'Sprinteurs : lancement au plus tôt (m)', 50, 600, 10, true),
    ],
  },
];

const STORAGE_KEY = 'dernier-lacet.tuning';

export function defaultValue(setting: Setting): number {
  return setting.target === 'params' ? DEFAULT_PARAMS[setting.key] : DEFAULT_PROFILE[setting.key];
}

/** Changed value of a setting, or its default. */
export function tunedValue(tuning: Tuning, setting: Setting): number {
  const changed =
    setting.target === 'params' ? tuning.params[setting.key] : tuning.profile[setting.key];
  return changed ?? defaultValue(setting);
}

export function tune(tuning: Tuning, setting: Setting, value: number): void {
  if (setting.target === 'params') tuning.params[setting.key] = value;
  else tuning.profile[setting.key] = value;
}

/** Stored tuning; unknown keys and invalid values are ignored. */
export function loadTuning(): Tuning {
  const tuning: Tuning = { params: {}, profile: {} };
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<
      string,
      Record<string, unknown> | undefined
    >;
    for (const setting of SETTING_GROUPS.flatMap((group) => group.settings)) {
      const value = stored[setting.target]?.[setting.key];
      if (typeof value === 'number' && value >= setting.min && value <= setting.max) {
        tune(tuning, setting, value);
      }
    }
  } catch {
    // Storage blocked or corrupted: ride with the defaults.
  }
  return tuning;
}

export function saveTuning(tuning: Tuning): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tuning));
  } catch {
    // Storage blocked: the tuning lasts until the page is reloaded.
  }
}
