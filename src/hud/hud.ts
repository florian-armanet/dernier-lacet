// In-race HUD in plain DOM (ADR 0001). Reads the race and the player's input
// state, never writes them (ADR 0002).
import {
  draftSaving,
  getRanking,
  getRider,
  isBonking,
  riderBody,
  type GaugeKind,
  type Race,
  type RankingEntry,
  type Rider,
  type RiderId,
} from '../engine';
import { KEYBOARD_EFFORT_LEVELS } from '../input/player-controls';
import {
  formatDistance,
  formatGap,
  formatPercent,
  formatPosition,
  formatSpeed,
  formatTime,
} from './format';

/** Gauge level under which its value turns to the warning colour. */
const LOW_GAUGE = 0.25;

const KEY_REMINDER =
  'Z/S effort · Q/D se placer · Maj freiner · Espace attaquer · E roue · A aéro · 1/2 gels · F2 réglages';

/** Input state the HUD shows but the engine does not hold. */
export interface EffortInput {
  /** Effort level the rider is told to hold, 0..1. */
  readonly effortLevel: number;
  readonly paceLocked: boolean;
}

export class Hud {
  private readonly position: HTMLElement;
  private readonly distance: HTMLElement;
  private readonly speed: HTMLElement;
  private readonly gauges: Record<GaugeKind, Meter>;
  private readonly draft: Meter;
  private readonly effort: Meter;
  private readonly effortMark: HTMLElement;
  private readonly alert: HTMLElement;
  private readonly results: HTMLElement;
  private readonly resultRows: ResultRow[];

  constructor(
    root: HTMLElement,
    private readonly race: Race,
    private readonly riderId: RiderId,
  ) {
    root.replaceChildren();

    const positionPanel = panel(root, 'hud-position');
    element(positionPanel, 'hud-label', 'Position');
    this.position = element(positionPanel, 'hud-big');

    const distancePanel = panel(root, 'hud-distance');
    element(distancePanel, 'hud-label', 'Arrivée dans');
    this.distance = element(distancePanel, 'hud-big');

    const energyPanel = panel(root, 'hud-energy');
    this.gauges = {
      endurance: new Meter(energyPanel, 'Effort long', '--endurance'),
      attack: new Meter(energyPanel, 'Attaque', '--attack'),
    };

    this.draft = new Meter(panel(root, 'hud-draft'), 'Énergie économisée', '--draft');

    const effortPanel = panel(root, 'hud-effort');
    this.speed = element(effortPanel, 'hud-big');
    this.effort = new Meter(effortPanel, 'Effort', '--endurance');
    this.effortMark = element(this.effort.bar, 'hud-mark');

    this.alert = element(root, 'hud-alert');
    this.alert.hidden = true;

    this.results = panel(root, 'hud-results');
    this.results.hidden = true;
    element(this.results, 'hud-label', 'Classement');
    const list = element(this.results, 'hud-results-list');
    this.resultRows = race.riders.map(() => {
      const row = element(list, 'hud-result');
      return {
        root: row,
        position: element(row, 'hud-result-position'),
        name: element(row, 'hud-result-name'),
        time: element(row, 'hud-result-time'),
      };
    });

    element(root, 'hud-keys', KEY_REMINDER);
  }

  /** Refreshes every value; call once per frame. */
  update(input: EffortInput): void {
    const { race } = this;
    const rider = getRider(race, this.riderId);
    const ranking = getRanking(race);
    const position =
      ranking.find((entry) => entry.riderId === rider.id)?.position ?? race.riders.length;

    setText(this.position, `${formatPosition(position)} / ${race.riders.length}`);
    setText(this.distance, formatDistance(race.stageLength - rider.distance));
    setText(this.speed, formatSpeed(rider.speed));
    this.updateGauge('endurance', rider);
    this.updateGauge('attack', rider);
    this.updateDraft(rider);
    this.updateEffort(rider, input);
    this.updateAlert(rider, position);
    this.updateResults(rider, ranking);
  }

  private updateGauge(kind: GaugeKind, rider: Rider): void {
    const { energy } = rider;
    const level = energy[kind];
    const waits = energy.pendingGels.filter((gel) => gel.kind === kind).map((g) => g.remaining);
    const gels = `Gels : ${energy.gels[kind]}`;
    const note =
      waits.length > 0 ? `${gels} · effet dans ${Math.ceil(Math.min(...waits))} s` : gels;
    this.gauges[kind].update(level, formatPercent(level), note);
    this.gauges[kind].root.classList.toggle('hud-low', level < LOW_GAUGE);
  }

  private updateDraft(rider: Rider): void {
    const { params } = this.race;
    const body = riderBody(rider.profile, rider.command.aero, params);
    const saving = draftSaving(rider.speed, body, rider.draft, params);
    // The bar fills up at the best shelter the peloton can give.
    const shelter = params.draftCap > 0 ? rider.draft / params.draftCap : 0;
    let note = rider.draft > 0 ? "À l'abri" : 'Face au vent';
    // An attack leaves the wheel, though the engine keeps it locked for later.
    if (rider.attackRamp === 0 && rider.command.followWheel) {
      if (rider.followTargetId === null) note += ' · aucune roue à prendre';
      else if (getRider(this.race, rider.followTargetId).ai?.sprinter) {
        note += " · roue d'un sprinteur";
      } else note += ' · roue prise';
    }
    this.draft.update(shelter, formatPercent(saving), note);
  }

  private updateEffort(rider: Rider, input: EffortInput): void {
    const { params } = this.race;
    // Above the mark, the effort level drains the endurance gauge.
    const drainStart = params.enduranceDrainStart / params.effortMaxPowerRatio;
    this.effortMark.style.left = `${Math.min(1, drainStart) * 100}%`;
    this.effort.setColor(input.effortLevel > drainStart ? '--attack' : '--endurance');

    const attacking = rider.attackRamp > 0;
    const following = rider.followTargetId !== null && !attacking;
    const notes: string[] = [];
    if (attacking) notes.push('Attaque');
    else if (following) notes.push('Réglé sur la roue');
    else if (input.paceLocked) notes.push('Allure bloquée');
    if (rider.command.aero) notes.push('Position aéro');
    const level = Math.round(input.effortLevel * KEYBOARD_EFFORT_LEVELS);
    this.effort.update(
      input.effortLevel,
      `${level} / ${KEYBOARD_EFFORT_LEVELS}`,
      notes.join(' · '),
    );
    // Following a wheel or attacking overrides the effort level.
    this.effort.bar.classList.toggle('hud-muted', following || attacking);
  }

  private updateAlert(rider: Rider, position: number): void {
    const finished = rider.finishTime !== null;
    const bonking = !finished && isBonking(rider.energy);
    let text = '';
    if (rider.finishTime !== null) {
      text = `Arrivée : ${formatPosition(position)} en ${formatTime(rider.finishTime)}`;
    } else if (bonking) {
      text = `Défaillance : ${Math.ceil(rider.energy.bonkRemaining)} s`;
    }
    setText(this.alert, text);
    this.alert.hidden = text === '';
    this.alert.classList.toggle('hud-bonk', bonking);
  }

  /** Ranking, shown once the player has finished and filled in as riders cross the line. */
  private updateResults(rider: Rider, ranking: readonly RankingEntry[]): void {
    this.results.hidden = rider.finishTime === null;
    if (rider.finishTime === null) return;
    const winnerTime = ranking[0]?.finishTime ?? 0;
    ranking.forEach((entry, i) => {
      const row = this.resultRows[i]!;
      const isPlayer = entry.riderId === this.riderId;
      let time = 'en course';
      if (entry.finishTime !== null) {
        time = i === 0 ? formatTime(entry.finishTime) : formatGap(entry.finishTime - winnerTime);
      }
      setText(row.position, formatPosition(entry.position));
      setText(row.name, isPlayer ? 'Vous' : riderName(entry.riderId));
      setText(row.time, time);
      row.root.classList.toggle('hud-result-player', isPlayer);
    });
  }
}

/** One rider's line in the final ranking. */
interface ResultRow {
  root: HTMLElement;
  position: HTMLElement;
  name: HTMLElement;
  time: HTMLElement;
}

/** Labelled bar with its value and a line of detail. */
class Meter {
  readonly root: HTMLElement;
  readonly bar: HTMLElement;
  private readonly value: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly note: HTMLElement;

  constructor(parent: HTMLElement, label: string, color: string) {
    this.root = element(parent, 'hud-meter');
    const row = element(this.root, 'hud-row');
    element(row, 'hud-label', label);
    this.value = element(row, 'hud-value');
    this.bar = element(this.root, 'hud-bar');
    this.fill = element(this.bar, 'hud-fill');
    this.note = element(this.root, 'hud-note');
    this.setColor(color);
  }

  /** Fill colour, as the name of a CSS variable. */
  setColor(variable: string): void {
    this.fill.style.setProperty('--fill', `var(${variable})`);
  }

  update(level: number, value: string, note: string): void {
    this.fill.style.transform = `scaleX(${Math.min(1, Math.max(0, level))})`;
    setText(this.value, value);
    setText(this.note, note);
  }
}

/** Placeholder name until riders have real ones: `ai-07` becomes « Coureur 7 ». */
function riderName(id: RiderId): string {
  return `Coureur ${Number(id.replace(/\D/g, ''))}`;
}

function panel(root: HTMLElement, className: string): HTMLElement {
  return element(root, `hud-panel ${className}`);
}

function element(parent: HTMLElement, className: string, text = ''): HTMLElement {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

/** Writes text only when it changes, to spare the browser a layout per frame. */
function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
