export const choices={
 face:['Classic','Round','Narrow'],
 skin:['#f8d4b4','#f2be96','#d49769','#b77650','#8c5036','#603725'],
 hair:['Pompadour','Pixie','Victory rolls','Curls','Bob','Bun','Receding','Bald'],
 colour:['#3a2418','#151b25','#86432c','#bc5427','#e8b760','#a6a5a0','#743652','#186b66'],
 eyes:['Classic','Bright','Sleepy'],
 eyeColour:['#2a1c16','#1f6472','#48643a','#68407d'],
 brow:['Arched','Straight','Raised'],
 nose:['Button','Small','Wide'],
 age:['Adult','Young adult','Senior'],
 facial:['Clean cut','Moustache','Beard'],
 glasses:['Shades','Round','Goggles','None'],
 hat:['None','Hard hat','Headscarf','Service cap','Santa hat'],
 build:['Regular','Slim','Broad'],
 height:['Medium','Short','Tall'],
 outfit:['Standard','Utility','Lab','Dress'],
 fabric:['#277972','#355180','#953e39','#da8433','#7e5088','#5b7241','#d9d8be','#39424d'],
 trim:['#f0ab43','#fff0c9','#b2d7db','#ff8556','#81e1be'],
 boots:['#834731','#382c31','#294955','#9f352d'],
 walk:['Swagger','Brisk','Easy','March'],
 idle:['Relaxed','Alert','Dreamy'],
 mood:['Smile','Grin','Serious']
} as const;
export type Trait=keyof typeof choices;
export const keys=Object.keys(choices) as Trait[];
export type Employee={version:1,id:string,name:string,job:string,traits:Record<Trait,number>};
