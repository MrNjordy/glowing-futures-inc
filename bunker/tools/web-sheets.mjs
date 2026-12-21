// The employees' sheets as WebP, a third of their size: `node tools/web-sheets.mjs`, after shift-suit.mjs has baked the PNGs.
//
// The crew sheets aren't pictures but instructions for paintSuit (src/employee.ts): red says which part it is, green its
// light, blue its shine. So red is kept exact, and light and shine are rounded to steps of 3 out of 255, which nobody can
// see. The plain stride sheet is a picture, and is compressed like one.
import sharp from 'sharp';
const dir = 'public/sprites/', STEP = 3;
for (const name of ['crew-standard', 'crew-utility', 'crew-lab', 'crew-dress']) {
  const { data, info } = await sharp(dir + name + '.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) { data[i] = data[i + 1] = data[i + 2] = 0; continue; }
    for (const c of [1, 2]) data[i + c] = Math.min(255, Math.round(data[i + c] / STEP) * STEP);
  }
  const made = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(dir + name + '.webp');
  const back = await sharp(dir + name + '.webp').ensureAlpha().raw().toBuffer();
  let off = 0; for (let i = 0; i < data.length; i++) if (data[i] !== back[i] && back[i | 3]) off++;
  console.log(name, made.size, off ? `${off} VALUES CHANGED` : 'exact');
}
console.log('stride', (await sharp(dir + 'stride.png').webp({ quality: 94, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(dir + 'stride.webp')).size);
