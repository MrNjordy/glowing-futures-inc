// Our player, read pixel for pixel off our reference art (the "round-head family"
// style, Dec 2026 look). One letter per pixel, '.' is transparent; 20×28 native pixels.
// 'side' is the front-¾ view facing left, 'back' the view from behind.
export const PALETTE = {
  a: '#2e1c13', // outline (warm brown)
  b: '#4d4858', // hair
  c: '#302c38', // hair
  d: '#121014', // hair
  f: '#fde0c4', // skin
  g: '#f2c09a', // skin
  h: '#d99a6f', // skin
  i: '#ffffff', // eye shine
  j: '#1d1511', // eye
  l: '#dba584', // skin
  m: '#a85f4a', // mouth
  n: '#e89f36', // gold
  o: '#235c53', // suit
  p: '#0e2725', // suit
  q: '#ffd06a', // gold light
  r: '#18403b', // suit
  s: '#4a2e1e', // shoe
  t: '#f7d1af', // skin
  u: '#2f7a6c', // suit
  v: '#fae1c6', // skin
  w: '#a59981', // skin
  x: '#1e1c24', // hair
};

export const HAIR = 'bcxd'; // the letters that are hair (and brows)
export const SKIN = 'fghltvw';
export const HAIR_MID = 'c';
export const SKIN_MID = 'g';

export const REF = {
  front: [
    '........aaaa........',
    '......aabbbcaa......',
    '.....abbcbbbbcaa....',
    '....acbbbbbccccca...',
    '...abbbbbbccccccca..',
    '..abbbbbbbbcccccxa..',
    '.abbbbbcccccccxxxxa.',
    '.abbbccccfccxxgxxxa.',
    'abbcffccfffxxgggxxxa',
    'abccfdddfffggdddxdda',
    'axccfffxffgggxggddxa',
    '.accffijffgggijhdda.',
    '.accffjjffgggjjhdda.',
    '..affffffhgggghhha..',
    '..afhffffggggghhha..',
    '...affffmggmgghha...',
    '....afffgmmgghha....',
    '.....aaflglglaa.....',
    '.....aannnnnnaa.....',
    '....aopqopporpra....',
    '...aoopoopporprra...',
    '...aoopnnnnnnprra...',
    '...afgrrrrrrrrfga...',
    '....aaaooaarraaa....',
    '......aooaarra......',
    '......assaassa......',
    '......asa..asa......',
    '.......a....a.......',
  ],
  side: [
    '........aaaa........',
    '......aabbbcaa......',
    '.....abbcbbbbcaa....',
    '....acbbbbbccccca...',
    '...abbbbbbccccccca..',
    '..abbbbbbbbcccccxa..',
    '.abbbbbcccccccxxxxa.',
    '.affbcccccccxxxxxxa.',
    '.afffcccfccxxxxxxxxa',
    '.afxxxfffxxxxxxxxdda',
    'axfffffffxxxxxxxddda',
    '.affijfffxxhxxdddda.',
    '.affjjfffxxhdddddda.',
    'awtffffffxxdddddda..',
    '.aaffffffggggghhha..',
    '..affffffggggghha...',
    '...affffggggghha....',
    '....aaafgggggaa.....',
    '......auooorra......',
    '......auourrra......',
    '......auorrrra......',
    '......annrrnna......',
    '.......arfgra.......',
    '.......aoggra.......',
    '.......aoorra.......',
    '.......assaaa.......',
    '.......assaa........',
    '........aaa.........',
  ],
  back: [
    '........aaaa........',
    '......aabbbcaa......',
    '.....abbcbbbbcaa....',
    '....acbbbbbccccca...',
    '...abbbbbbccccccca..',
    '..abbbbbbbbbccccxa..',
    '.abbbbbcccccccxxxxa.',
    '.abbbcccccccxxxxxxa.',
    'abbccccccccxxxxxxxxa',
    'abcccccccxxxxxxxxdda',
    'accccccxxxxxxxxxddda',
    '.accccxxxxxxxxdddda.',
    '.accxxxxxxxxdddddda.',
    '..axxxxxxxxdddddda..',
    '..axfxfxfdgdgdhdha..',
    '...afffffggggghha...',
    '....afvfggggghha....',
    '.....aafgggggaa.....',
    '.....aannnnnnaa.....',
    '....aopooooorpra....',
    '...aoopooooorprra...',
    '...aoopnnnnnnprra...',
    '...afgrrrrrrrrfga...',
    '....aaaooaarraaa....',
    '......aooaarra......',
    '......assaassa......',
    '......asa..asa......',
    '.......a....a.......',
  ],
};
