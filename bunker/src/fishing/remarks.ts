import { SIZE, SIZES, type Kind } from './numbers';

// What the inspection machine has to say about a catch's length. Each says first how big it is for one of its
// kind, since nobody knows by heart what's long for a lampfish. Words only: no drawing, nothing to remember, and
// the same length always gets the same one.

/** From the smallest to the once-in-a-hundred giant (where one ends and the next begins: SIZES, in numbers.ts). */
type Sizes = readonly [tiny: string[], small: string[], usual: string[], big: string[], huge: string[], giant: string[]];

const ANY: Sizes = [
  ['Tiny. Measured twice, out of courtesy.', 'Tiny. Fits the envelope provided.', 'Tiny. Mind the gap in the net.'],
  ['Small. The photograph will be enlarged.', 'A little short. So was the form.', 'Small. Hold it nearer the camera.'],
  ['Usual size. The bucket closes nicely.', 'Average length. A credit to the average.', 'Usual size. One regulation helping.'],
  ['Big. You may mention it at lunch.', 'Big. Some tail will show above the rim.', 'Big. The photograph will need both hands.'],
  ['Very large. The bucket has concerns.', 'Very large. Please use both hands.', 'Very large. We measured round the bend.'],
  ['A giant. The form has no box for this.', 'A giant. For once, no need to exaggerate.'],
];
/** Some have their own. */
const OWN: Partial<Record<Kind, Sizes>> = {
  committee: [
    ['Tiny. Each head blames the other two.'],
    ['Small. A subcommittee, strictly speaking.'],
    ['Average length, by two votes to one.', 'Regular size. One head abstained.'],
    ['Large. All three heads claim the credit.', 'Larger than most. This was not on the agenda.'],
    ['Very large. The meeting has moved upstairs.'],
    ['A giant. All three signed the same form.'],
  ],
  director: [
    ['Tiny. The portrait was painted from below.'],
    ['Small. Please keep the ruler out of shot.'],
    ['Regular size. The official height is 1.80 m.', 'Average length. He prefers “distinguished”.'],
    ['Large for a Director. Please say so.', 'Larger than most. Every centimetre was promoted.'],
    ['Very large. Excluding the moustache.'],
    ['A giant, as stated in the annual report.'],
  ],
};
const OTHERS: Partial<Record<Kind, Sizes>> = {
  eel: [
    ['Tiny. Fits between two brass nuts.'],
    ['Small. Hardly worth uncoiling.'],
    ['Average length. We measured along the bends.', 'Usual length. The middle held still.'],
    ['Long. Exceeds the table at both ends.', 'Long. We marked the halfway point in chalk.'],
    ['Very large. Please keep hold of the middle.'],
    ['A giant. The other end is in the corridor.'],
  ],
  strainer: [
    ['Tiny. One leaf at a time, please.'],
    ['Small. Made for the deputy teapot.'],
    ['Usual size. Fits the good cup.', 'Average length. Failed the water test.'],
    ['Large. One per tea trolley.', 'Big. The handle needs its own saucer.'],
    ['Very large. Also approved for noodles.'],
    ['A giant. Kindly return the goal net.'],
  ],
  submarine: [
    ['Tiny. The crew took turns.'],
    ['Small. The captain sleeps diagonally.'],
    ['Regular size. It says POCKET on the side.', 'Average length. Fits a regulation pocket.'],
    ['Large. A larger pocket is on order.', 'Big. We left the periscope down.'],
    ['Very large. Please supply your own harbour.'],
    ['A giant. Now simply a submarine.'],
  ],
  koi: [
    ['Tiny. Already has a secretary.'],
    ['Small. Just the one corner for now.'],
    ['Usual size. The tie is made to measure.', 'Average length. Above average salary.'],
    ['Large. A second corner has been requested.', 'Big. We used the executive ruler.'],
    ['Very large. Has reserved all four corners.'],
    ['A giant. The board meets round it.'],
  ],
  constellation: [
    ['Tiny. Seventeen stars, shoulder to shoulder.'],
    ['Small. Best viewed through a buttonhole.'],
    ['Usual size. Seventeen stars, counted twice.', 'Average length, as seen from Earth.'],
    ['Large. Stand well back from the bucket.', 'Big. Allow a whole ceiling.'],
    ['Very large. Visible from the next shift.'],
    ['A giant. The sky has asked for it back.'],
  ],
};
/** Not grown but made: always the same size. */
const BOOTS: Partial<Record<Kind, string[]>> = {
  rightBoot: ['Size nine. The other foot may now proceed.', 'Size nine. Walking may now be considered.', 'Size nine. Some of the water is original.'],
  wellington: ['Size nine. Some water included.', 'Size nine. Allow a little room for socks.', 'Size nine. The right length for a left foot.'],
};
/** Now and then instead, for a very large one: a quarter of those, so about one card in seventy-five. */
const RARELY = 'Very large. That’s what she said.', HUGE = 4;

export function remark(kind: Kind, cm: number) {
  const { usual, spread } = SIZE[kind], far = Math.log(cm / usual) / spread, k = SIZES.filter((from) => far >= from).length;
  const mm = Math.round(cm * 10), boot = BOOTS[kind], all = boot ?? (OWN[kind] ?? OTHERS[kind] ?? ANY)[k];
  return !boot && k === HUGE && mm % 4 === 0 ? RARELY : all[mm % all.length];
}
