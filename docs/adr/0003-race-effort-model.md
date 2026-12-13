# Race effort model: simplified physics and two energy gauges

Effort is modelled with a simplified cycling power equation (rolling resistance plus air drag, with the draft reducing drag) rather than arcade speed values, so drafting, aero position and equipment have effects players can reason about. Riders spend two gauges instead of a single stamina bar, so pacing and attacking are distinct decisions; emptying both causes a bonk. Watt values stay internal: the player sees effort levels and gauges.

## Rules

- **Draft**: strongest about 0.5 m behind a wheel, fading out by about 3 m and with lateral offset; several riders ahead stack up to a cap.
- **Endurance gauge**: drains above a threshold power, refills very slowly below it.
- **Attack gauge**: drains fast well above threshold (around 120 %), refills during recovery.
- **Gels**: each refills one gauge, after a delay, in limited number.
- **Bonk**: when both gauges are empty, power is capped low for a while.
- **Sprint**: holding the sprint input ramps power to a peak, then power decays as the attack gauge empties; launching too early loses.

## Considered options

- Single stamina bar: simpler, but merges pacing and attacking into one choice.
- Arcade speed model: easier to tune, but drafting and equipment become arbitrary multipliers.
