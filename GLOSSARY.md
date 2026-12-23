# Dernier Lacet

Vocabulary of the game's world. Each entry gives the canonical English term used in code and docs, then the French term used in `CONCEPTION.md` and in the game's text.

## Race

**Stage** (_étape_):
One day of racing from start to finish line; a stage race chains several stages.
_Avoid_: level, track

**Race** (_course_):
A competition made of one stage (one-day race) or several (stage race).

**Played race** (_course jouée_):
A race the player rides in real time.

**Simulated race** (_course simulée_):
A race resolved by the engine without the player riding it; yields far less experience.
_Avoid_: auto race, skipped race

**Time acceleration** (_accélération du temps_):
Speeding up the clock of a played race through its calm parts.

**Finish line** (_ligne d'arrivée_):
The end of a stage; a rider's finish time is taken when the front wheel crosses it.

**Ranking** (_classement_):
The riders of a stage ordered by finish time; riders who have not finished come after, furthest first.
_Avoid_: standings, leaderboard

**Rider** (_coureur_):
A cyclist in a race, controlled by the player or by the AI.
_Avoid_: cyclist, racer

**Sprinter** (_sprinteur_):
A rider built for the sprint: higher peak power, kept fresh in the wheels until the last few hundred metres.

**Peloton** (_peloton_):
The main group of riders.
_Avoid_: pack, bunch

**Breakaway** (_échappée_):
A group of riders ahead of the peloton.
_Avoid_: escape, break

**Echelon** (_bordure_):
A diagonal line of riders formed in a crosswind; riders outside it lose the shelter.

**Pull** (_relais_):
A spell spent riding at the front of a group, exposed to the wind, before handing over.

## Effort

**Draft** (_aspiration_):
The reduction in air resistance a rider gets by riding behind others.
_Avoid_: slipstream, shelter

**Draft saving** (_énergie économisée_):
The share of a rider's effort spared by the draft at the current speed, compared with riding alone in the wind.

**Follow wheel** (_prendre la roue_):
Locking onto the rider directly ahead to stay in the draft.

**Threshold power** (_puissance seuil_):
The power a rider can hold for about an hour; effort, gauges and the bonk are measured against it. Internal only: the player never sees watts.
_Avoid_: FTP

**Effort level** (_palier d'effort_):
The power the rider is told to hold, chosen in steps on keyboard or continuously on gamepad.

**Pace lock** (_bloquer l'allure_):
Keeping the current effort level without holding the input.

**Aero position** (_position aéro_):
A tucked riding position that reduces air resistance.

**Endurance gauge** (_jauge d'effort long_):
The rider's reserve for sustained effort.

**Attack gauge** (_jauge d'attaque_):
The rider's reserve for short, intense efforts.

**Gel** (_gel_):
Food taken during the race that refills one gauge.

**Bonk** (_défaillance_):
The collapse that follows emptying both gauges; the rider's power is capped for a while.
_Avoid_: hunger knock, crack

**Attack** (_attaque_):
A sudden acceleration to break away from others.

**Sprint** (_sprint_):
The all-out effort to the finish line, held for as long as the attack gauge allows.

**Lead-out** (_emmener le sprint_):
Teammates riding flat-out at the front to launch their sprinter.

## Team and career

**Team leader** (_leader_):
The rider the team works for.

**Co-leader** (_co-leader_):
A rider who leads on some races and shares status with the team leader.

**Domestique** (_équipier_):
A rider who works for the team leader.
_Avoid_: helper, gregario

**Trusted domestique** (_équipier de confiance_):
A domestique allowed to join breakaways on some stages.

**Sports director** (_directeur sportif_):
The team manager who sets race instructions.
_Avoid_: DS, coach

**Trust** (_confiance_):
How much the sports director relies on the rider; it drives promotion through the team ranks.

**Team order** (_ordre_):
An instruction the team leader gives to domestiques during a race.

**Bottle run** (_aller chercher les bidons_):
Fetching drinks from the team car for teammates.

**Rival** (_rival_):
A recurring opponent met season after season.

**Contract** (_contrat_):
The terms binding a rider to a team: role, races led, domestiques assigned, equipment and camps.

## Progression and form

**Experience** (_expérience_):
Points earned by racing, spent on skill points.

**Skill point** (_point d'aptitude_):
A unit raising one rider ability; each costs more than the last.

**Talent** (_talent_):
A special ability unlocked by a feat, such as descender.

**Condition** (_condition_):
The rider's built-up fitness, raised by training.
_Avoid_: form (ambiguous with peak form)

**Fatigue** (_fatigue_):
Accumulated tiredness that limits performance until rest.

**Morale** (_moral_):
A small temporary bonus earned by success in a played race, fading back to neutral over a few races.
