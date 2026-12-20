import type { BunkerScene } from './BunkerScene';
import { buildDweller, Dweller, facing, preloadEmployee } from './dweller';
import { bodyKey } from './appearance';
import { paceOf } from './employee';
import { iso } from './iso';
import { useEmployee } from './polish';
import { placeSpeech } from './screen';
import { Routine, shift } from './shift';
import { pastDoor } from './rooms';
import { onRounds } from './travel';
import type { Door } from './doors';

// One simulation per game. Only the active room advances it, even while other
// scenes preload, sleep or are rebuilt after a lift ride.
const shifts = new WeakMap<Phaser.Game, Routine[]>();

const onDuty = useEmployee && !new URLSearchParams(location.search).has('quiet');
type Point = { x: number; y: number };

export function preloadCrew(scene: Phaser.Scene) {
  if (!onDuty) return;
  const uniforms = new Set<string>();
  for (const { profile } of shift) {
    const key = bodyKey(profile);
    if (!uniforms.has(key)) preloadEmployee(scene, profile);
    uniforms.add(key);
  }
}

class Colleague {
  private readonly speech: HTMLDivElement;
  constructor(private scene: BunkerScene, private routine: Routine, private actor: Dweller) {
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
        speech.textContent = profile.job + ' · “' + routine.talk() + '”';
        speech.hidden = false;
      },
    });
  }

  hide() {
    for (const s of [...this.actor.sprites, this.actor.shadow, this.actor.bubble]) s.setVisible(false);
    this.speech.hidden = true;
  }

  update(dt: number, me: Point, open: boolean, blocked: boolean) {
    const { actor, routine, scene, speech } = this;
    const p = routine.position, before = iso(p.x, p.y);
    const approached = scene.interact.approaching(actor.body) || routine.yieldingTo(me);
    const emote = routine.tick(dt, open, approached || blocked);
    if (routine.room !== scene.room.id || routine.riding) { this.hide(); return; }
    actor.body.setVisible(true);
    actor.head?.setVisible(true);
    actor.shadow.setVisible(true);
    if (emote) actor.emote(emote);
    const at = iso(p.x, p.y);
    actor.walking = routine.walking;
    if (routine.speaking || approached || routine.watchingDoor) {
      const target = routine.speaking || approached ? iso(me.x, me.y) : iso(10, 0);
      actor.facing = facing(target.x - at.x, target.y - at.y);
    } else {
      actor.facing = actor.walking ? facing(at.x - before.x, at.y - before.y) : routine.station.face;
    }
    actor.place(at.x, at.y, p.x + p.y);
    actor.update(dt);
    speech.hidden = !routine.speaking;
    if (!speech.hidden) {
      const { worldView, zoom } = scene.cameras.main;
      const x = (at.x - worldView.x) * zoom;
      const left = x > innerWidth / 2;
      speech.classList.toggle('left', left);
      placeSpeech(speech, x + (left ? -24 : 24), (at.y - worldView.y - 72) * zoom);
    }
  }
}

export class RoomCrew {
  surfaceOpen = false;
  private team = new Map<Routine, Colleague>();
  private present: Routine[] = [];

  hide() {
    for (const colleague of this.team.values()) colleague.hide();
    this.present = [];
  }

  near(door: Door) {
    return this.present.some(r => door.isNear(r.position));
  }

  update(scene: BunkerScene, dt: number, me: Point, doors: Door[]) {
    if (!onDuty || scene.hud.hidden) return;
    let rounds = shifts.get(scene.game);
    if (!rounds) {
      rounds = shift.map((_, i) => onRounds(i));
      shifts.set(scene.game, rounds);
    }
    this.present = [];
    let built = false;
    for (const routine of rounds) {
      let colleague = this.team.get(routine);
      if (routine.room !== scene.room.id || routine.riding) {
        if (colleague) colleague.hide();
        routine.tick(dt, false, false);
        continue;
      }
      this.present.push(routine);
      if (!colleague && !built) {
        const meta = buildDweller(scene, 'hybrid', routine.assignment.profile);
        if (meta?.employee) {
          colleague = new Colleague(scene, routine, new Dweller(scene, meta));
          this.team.set(routine, colleague);
          built = true;
        }
      }
      // Wait on the approach if the next room is still loading behind a shut door.
      const blocked = doors.some(d => !d.clear && d.isNear(routine.position) &&
        pastDoor(scene.room, d.link.door, routine.position).out > -.85);
      if (colleague) colleague.update(dt, me, this.surfaceOpen, blocked);
      else routine.tick(dt, this.surfaceOpen, blocked);
    }
  }
}
