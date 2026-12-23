import { staffLook } from './season';
import { fitHat } from './christmas';
import type { BunkerScene } from './BunkerScene';
import { buildDweller, Dweller, facing, preloadEmployee } from './dweller';
import { DorisView } from './dorisView';
import { bodyKey } from './appearance';
import { paceOf } from './employee';
import { iso } from './iso';
import { useEmployee } from './polish';
import { placeSpeech } from './screen';
import { Community, type Resident } from './community';
import { Routine, shift } from './shift';
import { catKey, CatRoutine, makeCat, placeCat, preloadCat } from './isotope';
import { pastDoor } from './rooms';
import { onRounds } from './travel';
import type { Door } from './doors';
import { confide } from './barSecret';

// One simulation per game. Only the active room advances it, even while other
// scenes preload, sleep or are rebuilt after a lift ride.
const shifts = new WeakMap<Phaser.Game, Community>();

const cats = new WeakMap<Phaser.Game, CatRoutine>();
const onDuty = useEmployee && !new URLSearchParams(location.search).has('quiet');
type Point = { x: number; y: number };

export function preloadCrew(scene: BunkerScene) {
  if (!onDuty) return;
  if (scene.room.id === 'lobby') preloadCat(scene);
  const uniforms = new Set<string>();
  for (const { profile } of shift) {
    const key = bodyKey(profile);
    if (!uniforms.has(key)) preloadEmployee(scene, profile);
    uniforms.add(key);
  }
}

class Colleague {
  private readonly speech: HTMLDivElement;
  constructor(private scene: BunkerScene, private person: Resident, private actor: Dweller) {
    const routine = person.route;
    const { profile, speed } = routine.assignment;
    for (const sprite of [...actor.sprites, actor.shadow, actor.bubble]) scene.flat(sprite);
    actor.setScale(98 / actor.heightAt(1));
    actor.pace = speed / (3.4 * paceOf(profile));
    const speech = this.speech = document.createElement('div');
    speech.className = 'speech';
    speech.hidden = true;
    scene.hud.append(speech);
    scene.interact.add({
      name: profile.name, kind: 'character', shapes: [actor.body, actor.head!],
      available: () => actor.body.visible,
      spot: () => routine.position, reach: 1.35, standOff: 1.05,
      tagAt: () => ({ x: actor.body.x, y: actor.body.y + 12 }),
      prompt: () => routine.speaking ? '' : 'E · Talk to ' + profile.name.split(' ')[0],
      use: () => {
        const usual = person.talk();
        speech.textContent = profile.job + ' · “' + (usual === routine.assignment.alert ? usual : confide(person.role.id, usual)) + '”';
        speech.hidden = false;
      },
    });
  }

  hide() {
    for (const s of [...this.actor.sprites, this.actor.shadow, this.actor.bubble]) s.setVisible(false);
    this.speech.hidden = true;
  }

  approaching() {
    return this.scene.interact.approaching(this.actor.body);
  }

  update(dt: number, me: Point, reply = '', partner?: Point) {
    const { actor, person, scene, speech } = this;
    const { route: routine, approached, emote } = person;
    const p = routine.position, before = iso(person.before.x, person.before.y);
    actor.body.setVisible(true);
    actor.head?.setVisible(true);
    actor.shadow.setVisible(true);
    if (emote) actor.emote(emote);
    const at = iso(p.x, p.y);
    actor.walking = routine.walking;
    if (routine.speaking || approached || routine.watchingDoor) {
      const target = routine.speaking || approached ? iso(me.x, me.y) : iso(10, 0);
      actor.facing = facing(target.x - at.x, target.y - at.y);
    } else if (partner || person.facing || (person.activity === 'work' && person.arrived)) {
      const focus = partner ?? person.facing ?? person.role.focus;
      const target = iso(focus.x, focus.y);
      actor.facing = facing(target.x - at.x, target.y - at.y);
    } else {
      actor.facing = actor.walking ? facing(at.x - before.x, at.y - before.y) : routine.station.face;
    }
    actor.place(at.x, at.y, p.x + p.y);
    actor.update(dt);
    const line = person.line || reply;
    if (!routine.speaking && line && speech.textContent !== line) {
      speech.textContent = line;
    }
    speech.hidden = !routine.speaking && !line;
    if (!speech.hidden) {
      const { worldView, zoom } = scene.cameras.main;
      const x = (at.x - worldView.x) * zoom;
      const playerX = (iso(me.x, me.y).x - worldView.x) * zoom;
      // Point away from the player where the bubble fits on either side.
      const margin = 250 + 32; // CSS max-width plus tail and inset
      const left = x >= margin && x <= innerWidth - margin ? playerX > x : x > innerWidth / 2;
      speech.classList.toggle('left', left);
      placeSpeech(speech, x + (left ? -24 : 24), (at.y - worldView.y - 72) * zoom);
    }
  }
}

export class RoomCrew {
  readonly doris = new DorisView();
  surfaceOpen = false;
  private syncHat?: () => void;
  private cat?: ReturnType<typeof makeCat>;
  private team = new Map<Routine, Colleague>();
  private present: Routine[] = [];

  hide() {
    this.doris.hide();
    this.cat?.setVisible(false);
    this.syncHat?.();
    for (const colleague of this.team.values()) colleague.hide();
    this.present = [];
  }

  near(door: Door) {
    return this.doris.near(door) || this.present.some(r => door.isNear(r.position));
  }

  update(scene: BunkerScene, dt: number, me: Point, doors: Door[]) {
    if (!onDuty || scene.hud.hidden) return;
    let community = shifts.get(scene.game);
    if (!community) {
      community = new Community(shift.map((_, i) => onRounds(i)));
      shifts.set(scene.game, community);
    }
    let cat = cats.get(scene.game);
    if (!cat) { cat = new CatRoutine(); cats.set(scene.game, cat); }
    const lobby = scene.room.id === 'lobby';
    cat.tick(dt, lobby ? me : undefined);
    if (lobby && scene.textures.exists(catKey)) {
      if (!this.cat) {
        this.cat = makeCat(scene);
        this.syncHat = fitHat(scene, this.cat, 'cat');
      }
      placeCat(this.cat, cat);
      this.syncHat?.();
    }
    community.step(dt, person => {
      const { route } = person;
      if (route.room !== scene.room.id || route.riding) return;
      const approached = !!this.team.get(route)?.approaching();
      const blocked = this.doris.chatting(person) || doors.some(d => !d.clear && d.isNear(route.position) &&
        pastDoor(scene.room, d.link.door, route.position).out > -.85);
      return { open: this.surfaceOpen, approached, blocked, visitor: me };
    });

    this.present = [];
    this.doris.update(scene, dt, me, doors, community);
    let built = false;
    for (const person of community.residents) {
      const routine = person.route;
      let colleague = this.team.get(routine);
      if (routine.room !== scene.room.id || routine.riding) {
        colleague?.hide();
        continue;
      }
      this.present.push(routine);
      if (!colleague && !built) {
        const meta = buildDweller(scene, 'hybrid', staffLook(routine.assignment.profile));
        if (meta?.employee) {
          colleague = new Colleague(scene, person, new Dweller(scene, meta));
          this.team.set(routine, colleague);
          built = true;
        }
      }
      colleague?.update(dt, me, this.doris.reply(person), this.doris.focus(person));
    }
  }
}
