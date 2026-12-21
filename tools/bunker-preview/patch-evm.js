// Adds TLOAD, TSTORE and MCOPY (Cancun) to the throwaway copy of the EVM.
const fs=require('fs'),d='node_modules/@nomicfoundation/ethereumjs-evm/dist/opcodes/';
let c=fs.readFileSync(d+'codes.js','utf8');
c=c.replace("0x5b: { name: 'JUMPDEST', isAsync: false, dynamicGas: false },","$&\n 0x5c: { name: 'TLOAD', isAsync: false, dynamicGas: false },\n 0x5d: { name: 'TSTORE', isAsync: false, dynamicGas: false },\n 0x5e: { name: 'MCOPY', isAsync: false, dynamicGas: true },");
fs.writeFileSync(d+'codes.js',c);
let f=fs.readFileSync(d+'functions.js','utf8');
const grab=(k)=>{const i=f.indexOf('        '+k+',\n        function (runState)');const e=f.indexOf('\n    ],',i);return f.slice(i,e).replace(k+',','')};
const tl=grab('0xb3'),ts=grab('0xb4');
const a=f.indexOf('    // 0x5e: JUMPSUB'),b=f.indexOf('    // 0x5f: PUSH0');
f=f.slice(0,a)+`    [0x5c, ${tl}],\n    [0x5d, ${ts}],\n    [0x5e, function (runState) { const [dst, src, len] = runState.stack.popN(3); if (len !== BigInt(0)) { const m = Buffer.from(runState.memory.read(Number(src), Number(len))); runState.memory.write(Number(dst), Number(len), m); } }],\n`+f.slice(b);
fs.writeFileSync(d+'functions.js',f);
let g=fs.readFileSync(d+'gas.js','utf8');
g=g.replace("        0x37,\n","        0x5e,\n        async function (runState, gas, common) {\n            const [dst, src, len] = runState.stack.peek(3);\n            gas += (0, util_1.subMemUsage)(runState, dst > src ? dst : src, len, common);\n            if (len !== BigInt(0)) gas += common.param('gasPrices', 'copy') * (0, util_1.divCeil)(len, BigInt(32));\n            return gas;\n        },\n    ],\n    [\n        0x37,\n");
fs.writeFileSync(d+'gas.js',g);
