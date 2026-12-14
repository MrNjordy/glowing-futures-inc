import Phaser from 'phaser';

// A pixel filter: every `size`×`size` block of screen pixels takes one colour (the
// block's average), shown nearest-neighbour, so the smooth room art gets the same chunky grid as the player.
// The grid starts at the top-left of the screen, the same origin the player snaps to.
const frag = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uRes;
uniform float uSize;
varying vec2 outTexCoord;
void main() {
  // outTexCoord runs bottom-up; count blocks from the top so the grid is screen-aligned.
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uRes;
  vec2 c = (floor(p / uSize) + 0.5) * uSize;
  // Average four points of the block, like rendering it at low resolution, so thin
  // lines turn into softer blocks instead of flickering in and out.
  float q = uSize * 0.25;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i == 0 || i == 2 ? -q : q, i < 2 ? -q : q);
    vec2 t = c + o;
    sum += texture2D(uMainSampler, vec2(t.x / uRes.x, 1.0 - t.y / uRes.y));
  }
  gl_FragColor = sum * 0.25;
}`;

export class PixelFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  static size = 1;
  constructor(game: Phaser.Game) {
    super({ game, name: 'PixelFX', fragShader: frag });
  }
  onPreRender() {
    this.set1f('uSize', PixelFX.size);
    this.set2f('uRes', this.renderer.width, this.renderer.height);
  }
}
