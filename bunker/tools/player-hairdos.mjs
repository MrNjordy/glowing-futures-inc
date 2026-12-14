// Hairdos for the player, in the same style as the reference mop (tools/player-ref.mjs).
// Each is the head drawn whole: rows that differ from the mop, by row number. Rows -2
// and -1 are above the head, for cuts that stand up (quiff, bun, spikes).
// 'front' faces us, 'side' is the profile facing left, 'back' is from behind. The ¾
// views are turned from these by the sprite script. Same letters as PALETTE:
// a outline · b c x d hair, light to dark · f g h skin, light to dark · i j eye.
import { REF } from './player-ref.mjs';

const mop = (view) => Object.fromEntries(REF[view].slice(0, 18).map((r, i) => [i, r]));

// Short back and sides, forehead and ear showing.
const buzzSide = {
  1: '......aacccxaa......',
  2: '.....accccccxxaa....',
  3: '....acccccccxxxxa...',
  4: '...accccccxxxxxxxa..',
  5: '..accccccccxxxxxxa..',
  6: '.afffffccccxxxxxxxa.',
  7: '.affffffcccxxxxxxxa.',
  8: '.afffffffgcxxxxxxxxa',
  9: '.afxxxfffggxxxxxxdda',
  10: 'affffffffggxxxxxddda',
  11: '.affijfffgghhxdddda.',
  12: '.affjjfffgghhddddda.',
  13: 'awtffffffgghxdddda..',
};
const buzzBack = {
  1: '......aacccxaa......',
  2: '.....acccccccxaa....',
  3: '....accccccxxxxxa...',
  4: '...acccccccxxxxxxa..',
  5: '..acccccccxxxxxxxa..',
  6: '.acccccccxxxxxxxxda.',
  7: '.accccccxxxxxxxxdda.',
  8: 'acccccccxxxxxxxxddda',
  9: 'acccccccxxxxxxxxddda',
  10: 'acccccxxxxxxxxxxddda',
  11: '.acccxxxxxxxxxxddda.',
  12: '.axxxxxxxxxxxxdddda.',
  13: '..afffgggggggghhha..',
  14: '..afffffgggggghhha..',
};

// Front view: short back and sides, forehead and ears showing.
const buzzFront = {
  1: '......aacccxaa......',
  2: '.....accccccxxaa....',
  3: '....acccccccxxxxa...',
  4: '...acccccccxxxxxxa..',
  5: '..acccccccccxxxxxa..',
  6: '.acccffffffffgxxxxa.',
  7: '.accffffffffgggxxxa.',
  8: 'acffffffffffggggxxxa',
  9: 'affffdddfffggdddghha',
  10: 'ahffffffffggggggggha',
  11: '.ahfffijffgggijhgha.',
  12: '.ahfffjjffgggjjhgha.',
};

export const HAIRDOS = {
  mop: { front: mop('front'), side: mop('side'), back: mop('back') },

  buzz: { front: { ...mop('front'), ...buzzFront }, side: { ...mop('side'), ...buzzSide }, back: { ...mop('back'), ...buzzBack } },

  // Swept up and forward over the brow.
  quiff: {
    front: {
      ...mop('front'), ...buzzFront,
      [-2]: '......aaaa..........',
      [-1]: '.....abbbbaa........',
      0: '....abbbbbbbaaa.....',
      1: '....abbbbbbbcccaa...',
      2: '...abbbbbbcccccxa...',
      3: '...abbbbbccccccxxa..',
      4: '..abbbbbccccccxxxa..',
      5: '..accccccccccxxxxa..',
      6: '.accffffffffggxxxxa.',
    },
    side: {
      ...mop('side'), ...buzzSide,
      [-2]: '..aaaa..............',
      [-1]: '.abbbbaaa...........',
      0: '.abbbbbbbaaaa.......',
      1: '..abbbbbbbcccaa.....',
      2: '...abbbbbbcccccaa...',
      3: '...abbbbbcccccxxxa..',
      4: '..abbbbbccccxxxxxa..',
      5: '..accccccccxxxxxxa..',
      6: '.afffccccccxxxxxxxa.',
      7: '.afffffcccxxxxxxxxa.',
      8: '.afffffffcxxxxxxxxxa',
      9: '.afxxxfffgxxxxxxxdda',
    },
    back: {
      ...mop('back'), ...buzzBack,
      [-2]: '.......aaaa.........',
      [-1]: '......abbbbaa.......',
      0: '.....abbbbbbbaa.....',
      1: '.....abbbbbbccaa....',
      2: '....abbbbbbccccca...',
      3: '....acbbbbbccccca...',
    },
  },

  // Straight to the jaw, blunt fringe.
  bob: {
    front: {
      ...mop('front'),
      7: '.abbbccccccccxxxxxa.',
      8: 'abbccccccccxxxxxxxxa',
      10: 'abccffffffgggggggdda',
      13: '.axcfffffhgggghhxda.',
      14: '.axchffffggggghhxda.',
      15: '.axaffffmggmgghhaxa.',
      16: '..aaafffgmmgghhaaa..',
    },
    side: {
      ...mop('side'),
      7: '.abbbcccccccxxxxxxa.',
      8: '.accccccccxxxxxxxxxa',
      10: 'afffffffxxxxxxxxddda',
      11: '.affijfffxxxxxdddda.',
      12: '.affjjfffxxxxxddddda',
      13: 'awtffffffxxxxdddddda',
      14: '.aaffffffgxxxxddddda',
      15: '..affffffgxxxxdddda.',
      16: '...affffggxxxxddda..',
      17: '....aaafggaaaaaaa...',
    },
    back: {
      ...mop('back'),
      13: '.axxxxxxxxxxdddddda.',
      14: '.axxxxxxxxxddddddda.',
      15: '.axxxxxxxxxddddddda.',
      16: '..aaaaaaaaaaaaaaaa..',
    },
  },

  // Pulled back into a bun.
  bun: {
    front: {
      ...mop('front'), ...buzzFront,
      [-2]: '........aaaa........',
      [-1]: '.......abbbca.......',
      0: '......aabbccaa......',
      1: '.....aabbbbccaa.....',
      2: '.....abbbbbbccaa....',
      3: '....abbbbbbccccca...',
      4: '...abbbbbbccccccca..',
      5: '..abbbbbbbbcccccxa..',
      6: '.abbffffffffggcxxxa.',
    },
    side: {
      ...mop('side'), ...buzzSide,
      [-2]: '..........aaaa......',
      [-1]: '.........abbcxa.....',
      0: '........aabccxxa....',
      1: '......aabbcccxxaa...',
      2: '.....abbbbbccccxa...',
      3: '....abbbbbbccccxxa..',
      4: '...abbbbbbcccccxxa..',
      5: '..abbbbbbccccccxxa..',
      6: '.afffbbbcccccxxxxxa.',
      7: '.afffffbbcccxxxxxxa.',
      8: '.afffffffccxxxxxxxxa',
      9: '.afxxxfffgcxxxxxxdda',
      10: 'affffffffghxxxxxddda',
    },
    back: {
      ...mop('back'), ...buzzBack,
      [-1]: '........aaaa........',
      0: '.......abbbca.......',
      1: '......aabbccaa......',
      2: '.....abaaaaaacaa....',
      3: '....acbbbbbccccca...',
    },
  },

  // Gelled up into points.
  spiky: {
    front: {
      ...mop('front'),
      [-2]: '.....a....a....a....',
      [-1]: '....aba..aba..aca...',
      0: '...abbbaabbbaaccxa..',
      1: '...abbbbbbbbcccxxa..',
      2: '..abbbbbbbbccccxxxa.',
      3: '..abbbbbbbcccccxxxa.',
      4: '.abbbbbbbcccccxxxxa.',
      5: '.abbbbbbccccccxxxxa.',
    },
    side: {
      ...mop('side'),
      [-2]: '......a...a...a.....',
      [-1]: '.....aba.aba.aca....',
      0: '....abbbabbbccxxa...',
      1: '...abbbbbbbcccxxxa..',
      2: '..abbbbbbbccccxxxxa.',
      3: '..abbbbbbcccccxxxxa.',
      4: '.abbbbbbcccccxxxxxa.',
      5: '.abbbbbcccccxxxxxxa.',
      6: '.affbbcccccxxxxxxxa.',
      7: '.afffcccccxxxxxxxxa.',
      8: '.afffffccxxxxxxxxxxa',
    },
    back: {
      ...mop('back'),
      [-2]: '......a...a...a.....',
      [-1]: '.....aba.aba.aca....',
      0: '....abbbabbbccxxa...',
      1: '...abbbbbbbcccxxxa..',
      2: '..abbbbbbbccccxxxxa.',
      3: '..abbbbbbcccccxxxxa.',
      4: '.abbbbbbcccccxxxxxa.',
      5: '.abbbbbcccccxxxxxxa.',
    },
  },
};
