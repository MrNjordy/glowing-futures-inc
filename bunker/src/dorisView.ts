import { fitHat } from './christmas';
import { openChat, talking } from './dorisChat';
import { conversation } from './dorisConversation';
import type { BunkerScene } from './BunkerScene';
import type { Door } from './doors';
import { rounds, type DorisRounds } from './doris';
import { DIRS, facing } from './dweller';
import { iso } from './iso';
import { pastDoor } from './rooms';
import { placeSpeech } from './screen';
import type { Community, Resident } from './community';

type Point = { x: number; y: number };
export const walkKey = 'doris-walk';

class WalkingDoris {
  private sprite;
  private syncHat;
  private shadow;
  private bubble = document.createElement('div');

  constructor(private scene: BunkerScene, private state: DorisRounds) {
    const sprite = this.sprite = scene.add.sprite(0, 0, walkKey, 0)
      .setOrigin(.5, 236/268).setScale(76/104, 134/184).setPipeline('Light2D');
    this.shadow = scene.add.image(0, 0, 'glow').setTint(0x100b08).setAlpha(.72).setScale(.22,.105).setDepth(-8400);
    scene.flat(sprite);
    this.syncHat = fitHat(scene, sprite, 'walking');
    scene.flat(this.shadow);
    this.bubble.className = 'speech';
    scene.hud.append(this.bubble);
    this.hide();
    scene.interact.add({
      name: 'Doris', kind: 'character', shapes: [sprite],
      available: () => sprite.visible && !state.home && state.position.room === scene.room.id,
      spot: () => state.behindDesk ? { x: 4.75, y: 8.4 } : state.position,
      reach: 1.4, standOff: .92,
      tagAt: () => ({ x: sprite.x, y: sprite.y + 12 }),
      prompt: () => state.line ? '' : 'E · Talk to Doris',
      use: () => { state.talk(); openChat(scene, state.line, state.position); },
    });
  }

  hide() {
    this.sprite.setVisible(false);
    this.syncHat?.();
    this.shadow.setVisible(false);
    this.bubble.hidden = true;
  }

  get approaching() { return this.sprite.visible && this.scene.interact.approaching(this.sprite); }

  show(me: Point, partner?: Point) {
    const { scene, state, bubble } = this, p = state.position;
    const at = iso(p.x, p.y), target = partner ?? me;
    const looking = state.line || this.approaching || talking(scene);
    const aim = looking ? iso(target.x-p.x, target.y-p.y) : iso(state.heading.x, state.heading.y);
    const dir = state.resting && !looking ? state.face : facing(aim.x, aim.y);
    const frame = DIRS.indexOf(dir)*25 + (state.moving ? 1 + Math.floor(state.distance*16)%24 : 0);
    this.sprite.setVisible(true).setFrame(frame).setPosition(at.x, at.y).setDepth(state.behindDesk ? 10.5 : p.x+p.y);
    this.syncHat?.();
    this.shadow.setVisible(true).setPosition(at.x, at.y);
    bubble.hidden = !state.line || talking(scene);
    if (bubble.hidden) return;
    if (bubble.textContent !== state.line) bubble.textContent = state.line;
    const { worldView, zoom } = scene.cameras.main;
    const x = (at.x-worldView.x)*zoom, left = x > innerWidth/2;
    bubble.classList.toggle('left', left);
    placeSpeech(bubble, x + (left ? -22 : 22), (at.y-86-worldView.y)*zoom);
  }
}

// RoomCrew advances the shared route exactly once. Only the active scene owns
// the visible sprite. Keep both representations out of neighbour snapshots.
export class DorisView {
  private walker?: WalkingDoris;
  private present?: Point;
  private partner?: Resident;
  private conversation?: DorisRounds;
  private exchange = 0;
  desk?: { busy(): boolean; hide(): void };

  hide() {
    this.walker?.hide();
    if (this.partner) this.conversation?.interruptGreeting();
    this.desk?.hide();
    this.present = undefined;
    this.partner = undefined;
  }

  near(door: Door) { return !!this.present && door.isNear(this.present); }
  focus(person: Resident) { return this.chatting(person) ? this.present : undefined; }
  chatting(person: Resident) { return person === this.partner; }
  reply(person: Resident) {
    if (!this.chatting(person) || this.exchange > 2.3) return '';
    return ['Already on the form, Doris.', 'I’ll give it another turn.', 'Above the fold, naturally.'][person.index];
  }

  update(scene: BunkerScene, dt: number, me: Point, doors: Door[], community: Community) {
    const state = rounds(scene.game);
    if (!state) return;
    const p = state.position, here = p.room === scene.room.id;
    if (community.completed && p.room === 'lobby' && !talking(scene))
      conversation(scene.game).overhear(community.completed);
    const approached = !!this.walker?.approaching || talking(scene);
    const traffic = community.residents.filter(a => a.route.room === p.room && !a.route.riding);
    const blocked = here && doors.some(d => !d.clear && d.isNear(p) && pastDoor(scene.room,d.link.door,p).out > -.85);
    if (this.partner && ((this.exchange -= dt) <= 0 || state.recalled || state.talkingToVisitor || approached ||
        this.partner.approached || this.partner.route.speaking || this.partner.route.watchingDoor ||
        this.partner.line || this.partner.activity !== 'rounds')) {
      state.interruptGreeting();
      this.partner = undefined;
    }

    const obstacles = traffic.map(a => a.route.position);
    if (here) obstacles.push(me);
    state.step(dt, (state.home && !!this.desk?.busy()) || approached || !!this.partner, blocked, obstacles);
    this.present = undefined;
    if (state.home || p.room !== scene.room.id) {
      this.walker?.hide();
      return;
    }
    this.present = p;
    if (!this.partner && !approached && !doors.some(d => d.isNear(p))) {
      const colleague = traffic.find(a => a.route.room === p.room && !a.route.speaking && !a.approached &&
        !a.route.watchingDoor && a.activity === 'rounds' && !a.line &&
        Math.hypot(a.route.position.x-p.x,a.route.position.y-p.y) < 1.7);
      if (colleague && state.greet(colleague.route.assignment.profile.name.split(' ')[0])) {
        this.partner = colleague;
        this.conversation = state;
        this.exchange = 5.3;
      }
    }
    (this.walker ??= new WalkingDoris(scene,state)).show(me, this.partner?.route.position);
  }
}
