import { r as e } from "./wallet-Dio7Ijwn.js";
import { $ as t, $t as n, A as r, An as i, At as a, B as o, Bn as s, Bt as c, C as l, Cn as u, Ct as d, D as f, Dn as p, Dt as m, E as h, En as g, Et as _, F as v, Fn as y, G as b, H as x, Ht as S, I as C, In as w, It as T, J as E, Jt as D, Kt as O, L as k, Ln as ee, M as te, Mn as A, Mt as ne, N as j, Nn as M, Nt as re, O as ie, On as ae, Ot as oe, P as se, Pn as ce, Pt as le, Q as ue, Qt as de, R as fe, Rn as pe, Rt as me, S as he, Sn as ge, T as _e, Tn as ve, Tt as ye, U as be, Ut as xe, V as Se, Vt as N, W as Ce, Wt as we, Xt as Te, Y as Ee, Yt as De, Zt as Oe, _ as ke, _t as Ae, an as je, at as Me, b as Ne, bn as Pe, bt as Fe, cn as Ie, ct as Le, d as Re, dn as P, dt as F, en as ze, f as Be, fn as Ve, ft as He, g as Ue, gn as We, gt as Ge, h as Ke, hn as qe, ht as Je, in as I, it as Ye, jt as Xe, k as Ze, kn as Qe, kt as $e, l as et, lt as tt, m as nt, mn as L, mt as rt, n as it, nn as at, nt as ot, on as st, p as ct, pn as lt, pt as ut, q as R, r as dt, rn as ft, rt as pt, sn as mt, t as ht, tn as gt, tt as _t, un as z, ut as vt, v as yt, vn as bt, vt as B, w as xt, x as St, xn as Ct, xt as wt, y as Tt, yn as Et, z as Dt, zn as Ot, zt as kt } from "./wallet-Beiw2zYJ.js";
import { n as At, t as V } from "./wallet-CsVZA0dG.js";
import { r as jt, t as Mt } from "./wallet-CLmhUzjI.js";
// node_modules/viem/node_modules/abitype/dist/esm/version.js
var Nt = "1.2.3", H = class e extends Error {
	constructor(t, n = {}) {
		let r = n.cause instanceof e ? n.cause.details : n.cause?.message ? n.cause.message : n.details, i = n.cause instanceof e && n.cause.docsPath || n.docsPath, a = [
			t || "An error occurred.",
			"",
			...n.metaMessages ? [...n.metaMessages, ""] : [],
			...i ? [`Docs: https://abitype.dev${i}`] : [],
			...r ? [`Details: ${r}`] : [],
			`Version: abitype@${Nt}`
		].join("\n");
		super(a), Object.defineProperty(this, "details", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "docsPath", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "metaMessages", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "shortMessage", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiTypeError"
		}), n.cause && (this.cause = n.cause), this.details = r, this.docsPath = i, this.metaMessages = n.metaMessages, this.shortMessage = t;
	}
}, Pt = /^error (?<name>[a-zA-Z$_][a-zA-Z0-9$_]*)\((?<parameters>.*?)\)$/;
function Ft(e) {
	return Pt.test(e);
}
function It(e) {
	return pe(Pt, e);
}
var Lt = /^event (?<name>[a-zA-Z$_][a-zA-Z0-9$_]*)\((?<parameters>.*?)\)$/;
function Rt(e) {
	return Lt.test(e);
}
function zt(e) {
	return pe(Lt, e);
}
var Bt = /^function (?<name>[a-zA-Z$_][a-zA-Z0-9$_]*)\((?<parameters>.*?)\)(?: (?<scope>external|public{1}))?(?: (?<stateMutability>pure|view|nonpayable|payable{1}))?(?: returns\s?\((?<returns>.*?)\))?$/;
function Vt(e) {
	return Bt.test(e);
}
function Ht(e) {
	return pe(Bt, e);
}
var Ut = /^struct (?<name>[a-zA-Z$_][a-zA-Z0-9$_]*) \{(?<properties>.*?)\}$/;
function Wt(e) {
	return Ut.test(e);
}
function Gt(e) {
	return pe(Ut, e);
}
var Kt = /^constructor\((?<parameters>.*?)\)(?:\s(?<stateMutability>payable{1}))?$/;
function qt(e) {
	return Kt.test(e);
}
function Jt(e) {
	return pe(Kt, e);
}
var Yt = /^fallback\(\) external(?:\s(?<stateMutability>payable{1}))?$/;
function Xt(e) {
	return Yt.test(e);
}
function Zt(e) {
	return pe(Yt, e);
}
var Qt = /^receive\(\) external payable$/;
function $t(e) {
	return Qt.test(e);
}
var en = /* @__PURE__ */ new Set([
	"memory",
	"indexed",
	"storage",
	"calldata"
]), tn = /* @__PURE__ */ new Set(["indexed"]), nn = /* @__PURE__ */ new Set([
	"calldata",
	"memory",
	"storage"
]), rn = class extends H {
	constructor({ signature: e }) {
		super("Failed to parse ABI item.", {
			details: `parseAbiItem(${JSON.stringify(e, null, 2)})`,
			docsPath: "/api/human#parseabiitem-1"
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidAbiItemError"
		});
	}
}, an = class extends H {
	constructor({ type: e }) {
		super("Unknown type.", { metaMessages: [`Type "${e}" is not a valid ABI type. Perhaps you forgot to include a struct signature?`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "UnknownTypeError"
		});
	}
}, on = class extends H {
	constructor({ type: e }) {
		super("Unknown type.", { metaMessages: [`Type "${e}" is not a valid ABI type.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "UnknownSolidityTypeError"
		});
	}
}, sn = class extends H {
	constructor({ params: e }) {
		super("Failed to parse ABI parameters.", {
			details: `parseAbiParameters(${JSON.stringify(e, null, 2)})`,
			docsPath: "/api/human#parseabiparameters-1"
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidAbiParametersError"
		});
	}
}, cn = class extends H {
	constructor({ param: e }) {
		super("Invalid ABI parameter.", { details: e }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidParameterError"
		});
	}
}, ln = class extends H {
	constructor({ param: e, name: t }) {
		super("Invalid ABI parameter.", {
			details: e,
			metaMessages: [`"${t}" is a protected Solidity keyword. More info: https://docs.soliditylang.org/en/latest/cheatsheet.html`]
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "SolidityProtectedKeywordError"
		});
	}
}, un = class extends H {
	constructor({ param: e, type: t, modifier: n }) {
		super("Invalid ABI parameter.", {
			details: e,
			metaMessages: [`Modifier "${n}" not allowed${t ? ` in "${t}" type` : ""}.`]
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidModifierError"
		});
	}
}, dn = class extends H {
	constructor({ param: e, type: t, modifier: n }) {
		super("Invalid ABI parameter.", {
			details: e,
			metaMessages: [`Modifier "${n}" not allowed${t ? ` in "${t}" type` : ""}.`, `Data location can only be specified for array, struct, or mapping types, but "${n}" was given.`]
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidFunctionModifierError"
		});
	}
}, fn = class extends H {
	constructor({ abiParameter: e }) {
		super("Invalid ABI parameter.", {
			details: JSON.stringify(e, null, 2),
			metaMessages: ["ABI parameter type is invalid."]
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidAbiTypeParameterError"
		});
	}
}, pn = class extends H {
	constructor({ signature: e, type: t }) {
		super(`Invalid ${t} signature.`, { details: e }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidSignatureError"
		});
	}
}, mn = class extends H {
	constructor({ signature: e }) {
		super("Unknown signature.", { details: e }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "UnknownSignatureError"
		});
	}
}, hn = class extends H {
	constructor({ signature: e }) {
		super("Invalid struct signature.", {
			details: e,
			metaMessages: ["No properties exist."]
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidStructSignatureError"
		});
	}
}, gn = class extends H {
	constructor({ type: e }) {
		super("Circular reference detected.", { metaMessages: [`Struct "${e}" is a circular reference.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "CircularReferenceError"
		});
	}
}, _n = class extends H {
	constructor({ current: e, depth: t }) {
		super("Unbalanced parentheses.", {
			metaMessages: [`"${e.trim()}" has too many ${t > 0 ? "opening" : "closing"} parentheses.`],
			details: `Depth "${t}"`
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "InvalidParenthesisError"
		});
	}
};
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/runtime/cache.js
function vn(e, t, n) {
	let r = "";
	if (n) for (let e of Object.entries(n)) {
		if (!e) continue;
		let t = "";
		for (let n of e[1]) t += `[${n.type}${n.name ? `:${n.name}` : ""}]`;
		r += `(${e[0]}{${t}})`;
	}
	return t ? `${t}:${e}${r}` : `${e}${r}`;
}
var yn = /* @__PURE__ */ new Map([
	["address", { type: "address" }],
	["bool", { type: "bool" }],
	["bytes", { type: "bytes" }],
	["bytes32", { type: "bytes32" }],
	["int", { type: "int256" }],
	["int256", { type: "int256" }],
	["string", { type: "string" }],
	["uint", { type: "uint256" }],
	["uint8", { type: "uint8" }],
	["uint16", { type: "uint16" }],
	["uint24", { type: "uint24" }],
	["uint32", { type: "uint32" }],
	["uint64", { type: "uint64" }],
	["uint96", { type: "uint96" }],
	["uint112", { type: "uint112" }],
	["uint160", { type: "uint160" }],
	["uint192", { type: "uint192" }],
	["uint256", { type: "uint256" }],
	["address owner", {
		type: "address",
		name: "owner"
	}],
	["address to", {
		type: "address",
		name: "to"
	}],
	["bool approved", {
		type: "bool",
		name: "approved"
	}],
	["bytes _data", {
		type: "bytes",
		name: "_data"
	}],
	["bytes data", {
		type: "bytes",
		name: "data"
	}],
	["bytes signature", {
		type: "bytes",
		name: "signature"
	}],
	["bytes32 hash", {
		type: "bytes32",
		name: "hash"
	}],
	["bytes32 r", {
		type: "bytes32",
		name: "r"
	}],
	["bytes32 root", {
		type: "bytes32",
		name: "root"
	}],
	["bytes32 s", {
		type: "bytes32",
		name: "s"
	}],
	["string name", {
		type: "string",
		name: "name"
	}],
	["string symbol", {
		type: "string",
		name: "symbol"
	}],
	["string tokenURI", {
		type: "string",
		name: "tokenURI"
	}],
	["uint tokenId", {
		type: "uint256",
		name: "tokenId"
	}],
	["uint8 v", {
		type: "uint8",
		name: "v"
	}],
	["uint256 balance", {
		type: "uint256",
		name: "balance"
	}],
	["uint256 tokenId", {
		type: "uint256",
		name: "tokenId"
	}],
	["uint256 value", {
		type: "uint256",
		name: "value"
	}],
	["event:address indexed from", {
		type: "address",
		name: "from",
		indexed: !0
	}],
	["event:address indexed to", {
		type: "address",
		name: "to",
		indexed: !0
	}],
	["event:uint indexed tokenId", {
		type: "uint256",
		name: "tokenId",
		indexed: !0
	}],
	["event:uint256 indexed tokenId", {
		type: "uint256",
		name: "tokenId",
		indexed: !0
	}]
]);
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/runtime/utils.js
function bn(e, t = {}) {
	if (Vt(e)) return xn(e, t);
	if (Rt(e)) return Sn(e, t);
	if (Ft(e)) return Cn(e, t);
	if (qt(e)) return wn(e, t);
	if (Xt(e)) return Tn(e);
	if ($t(e)) return {
		type: "receive",
		stateMutability: "payable"
	};
	throw new mn({ signature: e });
}
function xn(e, t = {}) {
	let n = Ht(e);
	if (!n) throw new pn({
		signature: e,
		type: "function"
	});
	let r = W(n.parameters), i = [], a = r.length;
	for (let e = 0; e < a; e++) i.push(U(r[e], {
		modifiers: nn,
		structs: t,
		type: "function"
	}));
	let o = [];
	if (n.returns) {
		let e = W(n.returns), r = e.length;
		for (let n = 0; n < r; n++) o.push(U(e[n], {
			modifiers: nn,
			structs: t,
			type: "function"
		}));
	}
	return {
		name: n.name,
		type: "function",
		stateMutability: n.stateMutability ?? "nonpayable",
		inputs: i,
		outputs: o
	};
}
function Sn(e, t = {}) {
	let n = zt(e);
	if (!n) throw new pn({
		signature: e,
		type: "event"
	});
	let r = W(n.parameters), i = [], a = r.length;
	for (let e = 0; e < a; e++) i.push(U(r[e], {
		modifiers: tn,
		structs: t,
		type: "event"
	}));
	return {
		name: n.name,
		type: "event",
		inputs: i
	};
}
function Cn(e, t = {}) {
	let n = It(e);
	if (!n) throw new pn({
		signature: e,
		type: "error"
	});
	let r = W(n.parameters), i = [], a = r.length;
	for (let e = 0; e < a; e++) i.push(U(r[e], {
		structs: t,
		type: "error"
	}));
	return {
		name: n.name,
		type: "error",
		inputs: i
	};
}
function wn(e, t = {}) {
	let n = Jt(e);
	if (!n) throw new pn({
		signature: e,
		type: "constructor"
	});
	let r = W(n.parameters), i = [], a = r.length;
	for (let e = 0; e < a; e++) i.push(U(r[e], {
		structs: t,
		type: "constructor"
	}));
	return {
		type: "constructor",
		stateMutability: n.stateMutability ?? "nonpayable",
		inputs: i
	};
}
function Tn(e) {
	let t = Zt(e);
	if (!t) throw new pn({
		signature: e,
		type: "fallback"
	});
	return {
		type: "fallback",
		stateMutability: t.stateMutability ?? "nonpayable"
	};
}
var En = /^(?<type>[a-zA-Z$_][a-zA-Z0-9$_]*(?:\spayable)?)(?<array>(?:\[\d*?\])+?)?(?:\s(?<modifier>calldata|indexed|memory|storage{1}))?(?:\s(?<name>[a-zA-Z$_][a-zA-Z0-9$_]*))?$/, Dn = /^\((?<type>.+?)\)(?<array>(?:\[\d*?\])+?)?(?:\s(?<modifier>calldata|indexed|memory|storage{1}))?(?:\s(?<name>[a-zA-Z$_][a-zA-Z0-9$_]*))?$/, On = /^u?int$/;
function U(e, t) {
	let n = vn(e, t?.type, t?.structs);
	if (yn.has(n)) return yn.get(n);
	let r = s.test(e), i = pe(r ? Dn : En, e);
	if (!i) throw new cn({ param: e });
	if (i.name && jn(i.name)) throw new ln({
		param: e,
		name: i.name
	});
	let a = i.name ? { name: i.name } : {}, o = i.modifier === "indexed" ? { indexed: !0 } : {}, c = t?.structs ?? {}, l, u = {};
	if (r) {
		l = "tuple";
		let e = W(i.type), t = [], n = e.length;
		for (let r = 0; r < n; r++) t.push(U(e[r], { structs: c }));
		u = { components: t };
	} else if (i.type in c) l = "tuple", u = { components: c[i.type] };
	else if (On.test(i.type)) l = `${i.type}256`;
	else if (i.type === "address payable") l = "address";
	else if (l = i.type, t?.type !== "struct" && !kn(l)) throw new on({ type: l });
	if (i.modifier) {
		if (!t?.modifiers?.has?.(i.modifier)) throw new un({
			param: e,
			type: t?.type,
			modifier: i.modifier
		});
		if (nn.has(i.modifier) && !Mn(l, !!i.array)) throw new dn({
			param: e,
			type: t?.type,
			modifier: i.modifier
		});
	}
	let d = {
		type: `${l}${i.array ?? ""}`,
		...a,
		...o,
		...u
	};
	return yn.set(n, d), d;
}
function W(e, t = [], n = "", r = 0) {
	let i = e.trim().length;
	for (let a = 0; a < i; a++) {
		let i = e[a], o = e.slice(a + 1);
		switch (i) {
			case ",": return r === 0 ? W(o, [...t, n.trim()]) : W(o, t, `${n}${i}`, r);
			case "(": return W(o, t, `${n}${i}`, r + 1);
			case ")": return W(o, t, `${n}${i}`, r - 1);
			default: return W(o, t, `${n}${i}`, r);
		}
	}
	if (n === "") return t;
	if (r !== 0) throw new _n({
		current: n,
		depth: r
	});
	return t.push(n.trim()), t;
}
function kn(e) {
	return e === "address" || e === "bool" || e === "function" || e === "string" || ee.test(e) || Ot.test(e);
}
var An = /^(?:after|alias|anonymous|apply|auto|byte|calldata|case|catch|constant|copyof|default|defined|error|event|external|false|final|function|immutable|implements|in|indexed|inline|internal|let|mapping|match|memory|mutable|null|of|override|partial|private|promise|public|pure|reference|relocatable|return|returns|sizeof|static|storage|struct|super|supports|switch|this|true|try|typedef|typeof|var|view|virtual)$/;
function jn(e) {
	return e === "address" || e === "bool" || e === "function" || e === "string" || e === "tuple" || ee.test(e) || Ot.test(e) || An.test(e);
}
function Mn(e, t) {
	return t || e === "bytes" || e === "string" || e === "tuple";
}
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/runtime/structs.js
function Nn(e) {
	let t = {}, n = e.length;
	for (let r = 0; r < n; r++) {
		let n = e[r];
		if (!Wt(n)) continue;
		let i = Gt(n);
		if (!i) throw new pn({
			signature: n,
			type: "struct"
		});
		let a = i.properties.split(";"), o = [], s = a.length;
		for (let e = 0; e < s; e++) {
			let t = a[e].trim();
			if (!t) continue;
			let n = U(t, { type: "struct" });
			o.push(n);
		}
		if (!o.length) throw new hn({ signature: n });
		t[i.name] = o;
	}
	let r = {}, i = Object.entries(t), a = i.length;
	for (let e = 0; e < a; e++) {
		let [n, a] = i[e];
		r[n] = Fn(a, t);
	}
	return r;
}
var Pn = /^(?<type>[a-zA-Z$_][a-zA-Z0-9$_]*)(?<array>(?:\[\d*?\])+?)?$/;
function Fn(e = [], t = {}, n = /* @__PURE__ */ new Set()) {
	let r = [], i = e.length;
	for (let a = 0; a < i; a++) {
		let i = e[a];
		if (s.test(i.type)) r.push(i);
		else {
			let e = pe(Pn, i.type);
			if (!e?.type) throw new fn({ abiParameter: i });
			let { array: a, type: o } = e;
			if (o in t) {
				if (n.has(o)) throw new gn({ type: o });
				r.push({
					...i,
					type: `tuple${a ?? ""}`,
					components: Fn(t[o], t, /* @__PURE__ */ new Set([...n, o]))
				});
			} else if (kn(o)) r.push(i);
			else throw new an({ type: o });
		}
	}
	return r;
}
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/parseAbiItem.js
function In(e) {
	let t;
	if (typeof e == "string") t = bn(e);
	else {
		let n = Nn(e), r = e.length;
		for (let i = 0; i < r; i++) {
			let r = e[i];
			if (!Wt(r)) {
				t = bn(r, n);
				break;
			}
		}
	}
	if (!t) throw new rn({ signature: e });
	return t;
}
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/parseAbiParameters.js
function Ln(e) {
	let t = [];
	if (typeof e == "string") {
		let n = W(e), r = n.length;
		for (let e = 0; e < r; e++) t.push(U(n[e], { modifiers: en }));
	} else {
		let n = Nn(e), r = e.length;
		for (let i = 0; i < r; i++) {
			let r = e[i];
			if (Wt(r)) continue;
			let a = W(r), o = a.length;
			for (let e = 0; e < o; e++) t.push(U(a[e], {
				modifiers: en,
				structs: n
			}));
		}
	}
	if (t.length === 0) throw new sn({ params: e });
	return t;
}
// node_modules/viem/_esm/utils/getAction.js
function G(e, t, n) {
	let r = e[t.name];
	if (typeof r == "function") return r;
	let i = e[n];
	return typeof i == "function" ? i : (n) => t(e, n);
}
// node_modules/viem/_esm/errors/log.js
At();
var Rn = class extends A {
	constructor(e) {
		super(`Filter type "${e}" is not supported.`, { name: "FilterTypeNotSupportedError" });
	}
}, zn = "/docs/contract/encodeEventTopics";
function Bn(e) {
	let { abi: t, eventName: n, args: r } = e, i = t[0];
	if (n) {
		let e = xe({
			abi: t,
			name: n
		});
		if (!e) throw new ve(n, { docsPath: zn });
		i = e;
	}
	if (i.type !== "event") throw new ve(void 0, { docsPath: zn });
	let a = [];
	if (r && "inputs" in i) {
		let e = i.inputs?.filter((e) => "indexed" in e && e.indexed), t = Array.isArray(r) ? r : Object.values(r).length > 0 ? e?.map((e) => r[e.name]) ?? [] : [];
		t.length > 0 && (a = e?.map((e, n) => Array.isArray(t[n]) ? t[n].map((r, i) => Vn({
			param: e,
			value: t[n][i]
		})) : t[n] !== void 0 && t[n] !== null ? Vn({
			param: e,
			value: t[n]
		}) : null) ?? []);
	}
	if (i.anonymous) return a;
	let o = ce(i);
	return [at(o), ...a];
}
function Vn({ param: e, value: t }) {
	if (e.type === "string") return I(mt(t));
	if (e.type === "bytes") return I(Ie(t));
	if (e.type === "tuple" || e.type.match(/^(.*)\[(\d+)?\]$/)) throw new Rn(e.type);
	return O([e], [t]);
}
// node_modules/viem/_esm/utils/filters/createFilterRequestScope.js
function Hn(e, { method: t }) {
	let n = {};
	return e.transport.type === "fallback" && e.transport.onResponse?.(({ method: e, response: r, status: i, transport: a }) => {
		i === "success" && t === e && (n[r] = a.request);
	}), ((t) => n[t] || e.request);
}
// node_modules/viem/_esm/actions/public/createContractEventFilter.js
async function Un(e, t) {
	let { address: n, abi: r, args: i, eventName: a, fromBlock: o, strict: s, toBlock: c } = t, l = Hn(e, { method: "eth_newFilter" }), u = a ? Bn({
		abi: r,
		args: i,
		eventName: a
	}) : void 0, d = await e.request({
		method: "eth_newFilter",
		params: [{
			address: n,
			fromBlock: typeof o == "bigint" ? P(o) : o,
			toBlock: typeof c == "bigint" ? P(c) : c,
			topics: u
		}]
	});
	return {
		abi: r,
		args: i,
		eventName: a,
		id: d,
		request: l(d),
		strict: !!s,
		type: "event"
	};
}
// node_modules/viem/_esm/errors/rpc.js
var Wn = -1, K = class extends A {
	constructor(e, { code: t, docsPath: n, metaMessages: r, name: i, shortMessage: a }) {
		super(a, {
			cause: e,
			docsPath: n,
			metaMessages: r || e?.metaMessages,
			name: i || "RpcError"
		}), V(this, "code", void 0), this.name = i || e.name, this.code = e instanceof F ? e.code : t ?? Wn;
	}
}, q = class extends K {
	constructor(e, t) {
		super(e, t), V(this, "data", void 0), this.data = t.data;
	}
}, Gn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "ParseRpcError",
			shortMessage: "Invalid JSON was received by the server. An error occurred on the server while parsing the JSON text."
		});
	}
};
V(Gn, "code", -32700);
var Kn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "InvalidRequestRpcError",
			shortMessage: "JSON is not a valid request object."
		});
	}
};
V(Kn, "code", -32600);
var qn = class e extends K {
	constructor(t, { method: n } = {}) {
		super(t, {
			code: e.code,
			name: "MethodNotFoundRpcError",
			shortMessage: `The method${n ? ` "${n}"` : ""} does not exist / is not available.`
		});
	}
};
V(qn, "code", -32601);
var Jn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "InvalidParamsRpcError",
			shortMessage: "Invalid parameters were provided to the RPC method.\nDouble check you have provided the correct parameters."
		});
	}
};
V(Jn, "code", -32602);
var Yn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "InternalRpcError",
			shortMessage: "An internal error was received."
		});
	}
};
V(Yn, "code", -32603);
var Xn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "InvalidInputRpcError",
			shortMessage: "Missing or invalid parameters.\nDouble check you have provided the correct parameters."
		});
	}
};
V(Xn, "code", -32e3);
var Zn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "ResourceNotFoundRpcError",
			shortMessage: "Requested resource not found."
		}), V(this, "name", "ResourceNotFoundRpcError");
	}
};
V(Zn, "code", -32001);
var Qn = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "ResourceUnavailableRpcError",
			shortMessage: "Requested resource not available."
		});
	}
};
V(Qn, "code", -32002);
var $n = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "TransactionRejectedRpcError",
			shortMessage: "Transaction creation failed."
		});
	}
};
V($n, "code", -32003);
var er = class e extends K {
	constructor(t, { method: n } = {}) {
		super(t, {
			code: e.code,
			name: "MethodNotSupportedRpcError",
			shortMessage: `Method${n ? ` "${n}"` : ""} is not supported.`
		});
	}
};
V(er, "code", -32004);
var tr = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "LimitExceededRpcError",
			shortMessage: "Request exceeds defined limit."
		});
	}
};
V(tr, "code", -32005);
var nr = class e extends K {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "JsonRpcVersionUnsupportedError",
			shortMessage: "Version of JSON-RPC protocol is not supported."
		});
	}
};
V(nr, "code", -32006);
var rr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "UserRejectedRequestError",
			shortMessage: "User rejected the request."
		});
	}
};
V(rr, "code", 4001);
var ir = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "UnauthorizedProviderError",
			shortMessage: "The requested method and/or account has not been authorized by the user."
		});
	}
};
V(ir, "code", 4100);
var ar = class e extends q {
	constructor(t, { method: n } = {}) {
		super(t, {
			code: e.code,
			name: "UnsupportedProviderMethodError",
			shortMessage: `The Provider does not support the requested method${n ? ` " ${n}"` : ""}.`
		});
	}
};
V(ar, "code", 4200);
var or = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "ProviderDisconnectedError",
			shortMessage: "The Provider is disconnected from all chains."
		});
	}
};
V(or, "code", 4900);
var sr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "ChainDisconnectedError",
			shortMessage: "The Provider is not connected to the requested chain."
		});
	}
};
V(sr, "code", 4901);
var cr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "SwitchChainError",
			shortMessage: "An error occurred when attempting to switch chain."
		});
	}
};
V(cr, "code", 4902);
var lr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "UnsupportedNonOptionalCapabilityError",
			shortMessage: "This Wallet does not support a capability that was not marked as optional."
		});
	}
};
V(lr, "code", 5700);
var ur = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "UnsupportedChainIdError",
			shortMessage: "This Wallet does not support the requested chain ID."
		});
	}
};
V(ur, "code", 5710);
var dr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "DuplicateIdError",
			shortMessage: "There is already a bundle submitted with this ID."
		});
	}
};
V(dr, "code", 5720);
var fr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "UnknownBundleIdError",
			shortMessage: "This bundle id is unknown / has not been submitted"
		});
	}
};
V(fr, "code", 5730);
var pr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "BundleTooLargeError",
			shortMessage: "The call bundle is too large for the Wallet to process."
		});
	}
};
V(pr, "code", 5740);
var mr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "AtomicReadyWalletRejectedUpgradeError",
			shortMessage: "The Wallet can support atomicity after an upgrade, but the user rejected the upgrade."
		});
	}
};
V(mr, "code", 5750);
var hr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "AtomicityNotSupportedError",
			shortMessage: "The wallet does not support atomic execution but the request requires it."
		});
	}
};
V(hr, "code", 5760);
var gr = class e extends q {
	constructor(t) {
		super(t, {
			code: e.code,
			name: "WalletConnectSessionSettlementError",
			shortMessage: "WalletConnect session settlement failed."
		});
	}
};
V(gr, "code", 7e3);
var _r = class extends K {
	constructor(e) {
		super(e, {
			name: "UnknownRpcError",
			shortMessage: "An unknown RPC error occurred."
		});
	}
}, vr = 3;
function yr(e, { abi: t, address: n, args: r, docsPath: i, functionName: a, sender: o }) {
	let s = e instanceof Ae ? e : e instanceof A ? e.walk((e) => typeof e == "object" && !!e && "data" in e) || e.walk() : {}, { code: c, data: l, details: u, message: d, shortMessage: f } = s, p = e instanceof ge ? new Ge({
		functionName: a,
		cause: e
	}) : [vr, Yn.code].includes(c) && (l || u || d || f) || c === Xn.code && u === "execution reverted" && l ? new Je({
		abi: t,
		data: typeof l == "object" ? l.data : l,
		functionName: a,
		message: s instanceof F ? u : f ?? d,
		cause: e
	}) : e;
	return new rt(p, {
		abi: t,
		args: r,
		contractAddress: n,
		docsPath: i,
		functionName: a,
		sender: o
	});
}
// node_modules/viem/_esm/accounts/utils/publicKeyToAddress.js
function br(e) {
	if (e.length !== 132 || !e.startsWith("0x04")) throw new xr({ publicKey: e });
	let t = I(`0x${e.substring(4)}`).substring(26);
	return n(`0x${t}`);
}
var xr = class extends A {
	constructor({ publicKey: e }) {
		super(`Public key "${e}" is invalid.`, {
			metaMessages: ["- Public key must be uncompressed: 65 bytes with a `0x04` prefix."],
			name: "publicKeyToAddress.InvalidPublicKeyError"
		});
	}
};
// node_modules/viem/_esm/utils/signature/recoverPublicKey.js
async function Sr({ hash: e, signature: t }) {
	let n = Pe(e) ? e : lt(e), { secp256k1: r } = await import("./wallet-CLmhUzjI.js").then((e) => e.n);
	return `0x${(() => {
		if (typeof t == "object" && "r" in t && "s" in t) {
			let { r: e, s: n, v: i, yParity: a } = t, o = a === void 0 && i !== void 0 && i >= 35n ? +(i % 2n == 0n) : Cr(Number(a ?? i));
			return new r.Signature(L(e), L(n)).addRecoveryBit(o);
		}
		let e = Pe(t) ? t : lt(t);
		if (M(e) !== 65) throw Error("invalid signature length");
		let n = Cr(We(`0x${e.slice(130)}`));
		return r.Signature.fromCompact(e.substring(2, 130)).addRecoveryBit(n);
	})().recoverPublicKey(n.substring(2)).toHex(!1)}`;
}
function Cr(e) {
	if (e === 0 || e === 1) return e;
	if (e === 27) return 0;
	if (e === 28) return 1;
	throw Error("Invalid yParityOrV value");
}
// node_modules/viem/_esm/utils/signature/recoverAddress.js
async function wr({ hash: e, signature: t }) {
	return br(await Sr({
		hash: e,
		signature: t
	}));
}
// node_modules/viem/_esm/utils/encoding/toRlp.js
function Tr(e, t = "hex") {
	if (t === "hex") return ["0x", Dr(e)].join("");
	let n = kr(e), r = kt(new Uint8Array(n.length));
	return n.encode(r), t === "hex" ? z(r.bytes) : r.bytes;
}
var Er = /^0x[0-9a-fA-F]*$/;
function Dr(e) {
	if (Array.isArray(e)) {
		let t = "";
		for (let n of e) t += Dr(n);
		return Or(t.length / 2, 192) + t;
	}
	let t = (() => {
		if (typeof e == "string" && Er.test(e)) {
			let t = e.slice(2).toLowerCase();
			return t.length % 2 ? `0${t}` : t;
		}
		if (e instanceof Uint8Array) return z(e).slice(2);
	})();
	if (t === void 0) {
		let t = jr(e), n = kt(new Uint8Array(t.length));
		return t.encode(n), z(n.bytes).slice(2);
	}
	return t.length === 2 && t < "80" ? t : Or(t.length / 2, 128) + t;
}
function Or(e, t) {
	if (e <= 55) return (t + e).toString(16);
	let n = Mr(e);
	return (t + 55 + n).toString(16) + e.toString(16).padStart(n * 2, "0");
}
function kr(e) {
	return Array.isArray(e) ? Ar(e.map((e) => kr(e))) : jr(e);
}
function Ar(e) {
	let t = e.reduce((e, t) => e + t.length, 0), n = Mr(t);
	return {
		length: t <= 55 ? 1 + t : 1 + n + t,
		encode(r) {
			t <= 55 ? r.pushByte(192 + t) : (r.pushByte(247 + n), n === 1 ? r.pushUint8(t) : n === 2 ? r.pushUint16(t) : n === 3 ? r.pushUint24(t) : r.pushUint32(t));
			for (let { encode: t } of e) t(r);
		}
	};
}
function jr(e) {
	let t = typeof e == "string" ? st(e) : e, n = Mr(t.length);
	return {
		length: t.length === 1 && t[0] < 128 ? 1 : t.length <= 55 ? 1 + t.length : 1 + n + t.length,
		encode(e) {
			t.length === 1 && t[0] < 128 ? e.pushBytes(t) : t.length <= 55 ? (e.pushByte(128 + t.length), e.pushBytes(t)) : (e.pushByte(183 + n), n === 1 ? e.pushUint8(t.length) : n === 2 ? e.pushUint16(t.length) : n === 3 ? e.pushUint24(t.length) : e.pushUint32(t.length), e.pushBytes(t));
		}
	};
}
function Mr(e) {
	if (e < 256) return 1;
	if (e < 2 ** 16) return 2;
	if (e < 2 ** 24) return 3;
	if (e < 2 ** 32) return 4;
	throw new A("Length is too large.");
}
// node_modules/viem/_esm/utils/authorization/hashAuthorization.js
function Nr(e) {
	let { chainId: t, nonce: n, to: r } = e, i = e.contractAddress ?? e.address, a = I(Oe(["0x05", Tr([
		t ? P(t) : "0x",
		i,
		n ? P(n) : "0x"
	])]));
	return r === "bytes" ? st(a) : a;
}
// node_modules/viem/_esm/utils/authorization/recoverAuthorizationAddress.js
async function Pr(e) {
	let { authorization: t } = e, n = e.signature ?? t;
	if (typeof n == "object" && typeof n.yParity == "number" && n.yParity !== 0 && n.yParity !== 1) throw new ye({ yParity: BigInt(n.yParity) });
	return wr({
		hash: Nr(t),
		signature: n
	});
}
// node_modules/viem/_esm/errors/estimateGas.js
At();
var Fr = class extends A {
	constructor(e, { account: t, docsPath: n, chain: r, data: i, gas: a, gasPrice: o, maxFeePerGas: s, maxPriorityFeePerGas: c, nonce: l, to: u, value: d }) {
		let f = Xe({
			from: t?.address,
			to: u,
			value: d !== void 0 && `${re(d)} ${r?.nativeCurrency?.symbol || "ETH"}`,
			data: i,
			gas: a,
			gasPrice: o !== void 0 && `${ne(o)} gwei`,
			maxFeePerGas: s !== void 0 && `${ne(s)} gwei`,
			maxPriorityFeePerGas: c !== void 0 && `${ne(c)} gwei`,
			nonce: l
		});
		super(e.shortMessage, {
			cause: e,
			docsPath: n,
			metaMessages: [
				...e.metaMessages ? [...e.metaMessages, " "] : [],
				"Estimate Gas Arguments:",
				f
			].filter(Boolean),
			name: "EstimateGasExecutionError"
		}), V(this, "cause", void 0), this.cause = e;
	}
};
// node_modules/viem/_esm/utils/errors/getEstimateGasError.js
function Ir(e, { docsPath: t, ...n }) {
	return new Fr((() => {
		let t = Ye(e, n);
		return t instanceof Le ? e : t;
	})(), {
		docsPath: t,
		...n
	});
}
// node_modules/viem/_esm/utils/formatters/formatter.js
function Lr(e, t) {
	return ({ exclude: n, format: r }) => ({
		exclude: n,
		format: (e, i) => {
			let a = t(e, i);
			if (n) for (let e of n) delete a[e];
			return {
				...a,
				...r(e, i)
			};
		},
		type: e
	});
}
// node_modules/viem/_esm/errors/fee.js
var Rr = class extends A {
	constructor() {
		super("`baseFeeMultiplier` must be greater than 1.", { name: "BaseFeeScalarError" });
	}
}, zr = class extends A {
	constructor() {
		super("Chain does not support EIP-1559 fees.", { name: "Eip1559FeesNotSupportedError" });
	}
}, Br = class extends A {
	constructor({ maxPriorityFeePerGas: e }) {
		super(`\`maxFeePerGas\` cannot be less than the \`maxPriorityFeePerGas\` (${ne(e)} gwei).`, { name: "MaxFeePerGasTooLowError" });
	}
}, Vr = class extends A {
	constructor({ blockHash: e, blockNumber: t }) {
		let n = "Block";
		e && (n = `Block at hash "${e}"`), t && (n = `Block at number "${t}"`), super(`${n} could not be found.`, { name: "BlockNotFoundError" });
	}
}, Hr = {
	"0x0": "legacy",
	"0x1": "eip2930",
	"0x2": "eip1559",
	"0x3": "eip4844",
	"0x4": "eip7702"
};
function Ur(e, t) {
	let n = e.type ? Hr[e.type] : void 0, r = {
		...(() => {
			let t = e;
			if (n === "legacy") {
				let { accessList: e, maxFeePerBlobGas: n, maxFeePerGas: r, maxPriorityFeePerGas: i, yParity: a, ...o } = t;
				return o;
			}
			if (n === "eip2930") {
				let { maxFeePerBlobGas: e, maxFeePerGas: n, maxPriorityFeePerGas: r, ...i } = t;
				return i;
			}
			if (n === "eip1559") {
				let { maxFeePerBlobGas: e, ...n } = t;
				return n;
			}
			return e;
		})(),
		blockHash: e.blockHash ? e.blockHash : null,
		blockNumber: e.blockNumber ? BigInt(e.blockNumber) : null,
		...e.blockTimestamp != null && { blockTimestamp: BigInt(e.blockTimestamp) },
		chainId: e.chainId ? We(e.chainId) : void 0,
		gas: e.gas ? BigInt(e.gas) : void 0,
		gasPrice: e.gasPrice ? BigInt(e.gasPrice) : void 0,
		...(() => {
			let t = e.maxFeePerBlobGas ? BigInt(e.maxFeePerBlobGas) : void 0, r = e.maxFeePerGas ? BigInt(e.maxFeePerGas) : void 0, i = e.maxPriorityFeePerGas ? BigInt(e.maxPriorityFeePerGas) : void 0;
			return n === "legacy" || n === "eip2930" ? {} : n === "eip1559" ? {
				maxFeePerGas: r,
				maxPriorityFeePerGas: i
			} : {
				maxFeePerBlobGas: t,
				maxFeePerGas: r,
				maxPriorityFeePerGas: i
			};
		})(),
		nonce: e.nonce ? We(e.nonce) : void 0,
		to: e.to ? e.to : null,
		transactionIndex: e.transactionIndex ? Number(e.transactionIndex) : null,
		type: n,
		typeHex: e.type ? e.type : void 0,
		value: e.value ? BigInt(e.value) : void 0,
		v: e.v ? BigInt(e.v) : void 0
	};
	e.authorizationList && (r.authorizationList = Gr(e.authorizationList));
	let i = (() => {
		if (e.yParity) return Number(e.yParity);
		if (typeof r.v == "bigint") {
			if (r.v === 0n || r.v === 27n) return 0;
			if (r.v === 1n || r.v === 28n) return 1;
			if (r.v >= 35n) return +(r.v % 2n == 0n);
		}
	})();
	return n !== "legacy" && (r.yParity = i), r;
}
var Wr = /*#__PURE__*/ Lr("transaction", Ur);
function Gr(e) {
	return e.map((e) => ({
		address: e.address,
		chainId: Number(e.chainId),
		nonce: Number(e.nonce),
		r: e.r,
		s: e.s,
		yParity: Number(e.yParity)
	}));
}
// node_modules/viem/_esm/utils/formatters/block.js
function Kr(e, t) {
	let n = (e.transactions ?? []).map((e) => typeof e == "string" ? e : Ur(e));
	return {
		...e,
		baseFeePerGas: e.baseFeePerGas ? BigInt(e.baseFeePerGas) : null,
		blobGasUsed: e.blobGasUsed ? BigInt(e.blobGasUsed) : void 0,
		difficulty: e.difficulty ? BigInt(e.difficulty) : void 0,
		excessBlobGas: e.excessBlobGas ? BigInt(e.excessBlobGas) : void 0,
		gasLimit: e.gasLimit ? BigInt(e.gasLimit) : void 0,
		gasUsed: e.gasUsed ? BigInt(e.gasUsed) : void 0,
		hash: e.hash ? e.hash : null,
		logsBloom: e.logsBloom ? e.logsBloom : null,
		nonce: e.nonce ? e.nonce : null,
		number: e.number ? BigInt(e.number) : null,
		size: e.size ? BigInt(e.size) : void 0,
		timestamp: e.timestamp ? BigInt(e.timestamp) : void 0,
		transactions: n,
		totalDifficulty: e.totalDifficulty ? BigInt(e.totalDifficulty) : null
	};
}
// node_modules/viem/_esm/actions/public/getBlock.js
async function J(e, { blockHash: t, blockNumber: n, blockTag: r = e.experimental_blockTag ?? "latest", includeTransactions: i } = {}) {
	let a = i ?? !1, o = n === void 0 ? void 0 : P(n), s = null;
	if (s = t ? await e.request({
		method: "eth_getBlockByHash",
		params: [t, a]
	}, { dedupe: !0 }) : await e.request({
		method: "eth_getBlockByNumber",
		params: [o || r, a]
	}, { dedupe: !!o }), !s) throw new Vr({
		blockHash: t,
		blockNumber: n
	});
	return (e.chain?.formatters?.block?.format || Kr)(s, "getBlock");
}
// node_modules/viem/_esm/actions/public/getGasPrice.js
async function qr(e) {
	let t = await e.request({ method: "eth_gasPrice" });
	return BigInt(t);
}
// node_modules/viem/_esm/actions/public/estimateMaxPriorityFeePerGas.js
async function Jr(e, t) {
	return Yr(e, t);
}
async function Yr(e, t) {
	let { block: n, chain: r = e.chain, request: i } = t || {};
	try {
		let t = r?.fees?.maxPriorityFeePerGas ?? r?.fees?.defaultPriorityFee;
		if (typeof t == "function") {
			let r = await t({
				block: await n || await G(e, J, "getBlock")({}),
				client: e,
				request: i
			});
			if (r === null) throw Error();
			return r;
		}
		if (t !== void 0) return t;
		let a = await e.request({ method: "eth_maxPriorityFeePerGas" });
		return L(a);
	} catch {
		let [t, r] = await Promise.all([n ? Promise.resolve(n) : G(e, J, "getBlock")({}), G(e, qr, "getGasPrice")({})]);
		if (typeof t.baseFeePerGas != "bigint") throw new zr();
		let i = r - t.baseFeePerGas;
		return i < 0n ? 0n : i;
	}
}
// node_modules/viem/_esm/actions/public/estimateFeesPerGas.js
var Xr = /*#__PURE__*/ new ft(128);
async function Zr(e, t) {
	return Qr(e, t);
}
async function Qr(e, t) {
	let { block: n, chain: r = e.chain, request: i, type: a = "eip1559" } = t || {}, o = Object.values(r?.fees ?? {}).some((e) => typeof e == "function"), s = n || a === "legacy" && !o ? void 0 : G(e, J, "getBlock")({});
	s?.catch(() => {});
	let c = s && a === "eip1559" && !o && typeof i?.maxPriorityFeePerGas != "bigint" && Xr.get(e.uid) !== !1 ? Yr(e, {
		block: s,
		chain: r,
		request: i
	}) : void 0;
	c?.catch(() => {});
	let l = n ?? await s;
	s && Xr.set(e.uid, typeof l?.baseFeePerGas == "bigint");
	let u = await (async () => typeof r?.fees?.baseFeeMultiplier == "function" ? r.fees.baseFeeMultiplier({
		block: l,
		client: e,
		request: i
	}) : r?.fees?.baseFeeMultiplier ?? 1.2)();
	if (u < 1) throw new Rr();
	let d = 10 ** (u.toString().split(".")[1]?.length ?? 0), f = (e) => e * BigInt(Math.round(u * d)) / BigInt(d);
	if (typeof r?.fees?.estimateFeesPerGas == "function") {
		let t = await r.fees.estimateFeesPerGas({
			block: l,
			client: e,
			multiply: f,
			request: i,
			type: a
		});
		if (t !== null) return t;
	}
	if (a === "eip1559") {
		if (typeof l?.baseFeePerGas != "bigint") throw new zr();
		let t = typeof i?.maxPriorityFeePerGas == "bigint" ? i.maxPriorityFeePerGas : await (c ?? Yr(e, {
			block: l,
			chain: r,
			request: i
		})), n = f(l.baseFeePerGas);
		return {
			maxFeePerGas: i?.maxFeePerGas ?? n + t,
			maxPriorityFeePerGas: t
		};
	}
	return { gasPrice: i?.gasPrice ?? f(await G(e, qr, "getGasPrice")({})) };
}
// node_modules/viem/_esm/actions/public/getTransactionCount.js
async function $r(e, { address: t, blockHash: n, blockNumber: r, blockTag: i = "latest", requireCanonical: a }) {
	let o = ue({
		blockHash: n,
		blockNumber: r,
		blockTag: i,
		requireCanonical: a
	}), s = await e.request({
		method: "eth_getTransactionCount",
		params: [t, o]
	}, { dedupe: typeof r == "bigint" || n !== void 0 });
	return We(s);
}
// node_modules/viem/_esm/utils/blob/blobsToCommitments.js
function ei(e) {
	let { kzg: t } = e, n = e.to ?? (typeof e.blobs[0] == "string" ? "hex" : "bytes"), r = typeof e.blobs[0] == "string" ? e.blobs.map((e) => st(e)) : e.blobs, i = [];
	for (let e of r) i.push(Uint8Array.from(t.blobToKzgCommitment(e)));
	return n === "bytes" ? i : i.map((e) => z(e));
}
// node_modules/viem/_esm/utils/blob/blobsToProofs.js
function ti(e) {
	let { kzg: t } = e, n = e.to ?? (typeof e.blobs[0] == "string" ? "hex" : "bytes"), r = typeof e.blobs[0] == "string" ? e.blobs.map((e) => st(e)) : e.blobs, i = typeof e.commitments[0] == "string" ? e.commitments.map((e) => st(e)) : e.commitments, a = [];
	for (let e = 0; e < r.length; e++) {
		let n = r[e], o = i[e];
		a.push(Uint8Array.from(t.computeBlobKzgProof(n, o)));
	}
	return n === "bytes" ? a : a.map((e) => z(e));
}
// node_modules/viem/node_modules/@noble/hashes/esm/sha256.js
var ni = jt;
// node_modules/viem/_esm/utils/hash/sha256.js
function ri(e, t) {
	let n = t || "hex", r = ni(Pe(e, { strict: !1 }) ? Ie(e) : e);
	return n === "bytes" ? r : lt(r);
}
// node_modules/viem/_esm/utils/blob/commitmentToVersionedHash.js
function ii(e) {
	let { commitment: t, version: n = 1 } = e, r = e.to ?? (typeof t == "string" ? "hex" : "bytes"), i = ri(t, "bytes");
	return i.set([n], 0), r === "bytes" ? i : z(i);
}
// node_modules/viem/_esm/utils/blob/commitmentsToVersionedHashes.js
function ai(e) {
	let { commitments: t, version: n } = e, r = e.to ?? (typeof t[0] == "string" ? "hex" : "bytes"), i = [];
	for (let e of t) i.push(ii({
		commitment: e,
		to: r,
		version: n
	}));
	return i;
}
// node_modules/viem/_esm/constants/blob.js
var oi = 6, si = 4096, ci = 32 * si, li = ci * oi - 1 - +si * oi, ui = class extends A {
	constructor({ maxSize: e, size: t }) {
		super("Blob size is too large.", {
			metaMessages: [`Max: ${e} bytes`, `Given: ${t} bytes`],
			name: "BlobSizeTooLargeError"
		});
	}
}, di = class extends A {
	constructor() {
		super("Blob data must not be empty.", { name: "EmptyBlobError" });
	}
}, fi = class extends A {
	constructor({ hash: e, size: t }) {
		super(`Versioned hash "${e}" size is invalid.`, {
			metaMessages: ["Expected: 32", `Received: ${t}`],
			name: "InvalidVersionedHashSizeError"
		});
	}
}, pi = class extends A {
	constructor({ hash: e, version: t }) {
		super(`Versioned hash "${e}" version is invalid.`, {
			metaMessages: ["Expected: 1", `Received: ${t}`],
			name: "InvalidVersionedHashVersionError"
		});
	}
};
// node_modules/viem/_esm/utils/blob/toBlobs.js
function mi(e) {
	let t = e.to ?? (typeof e.data == "string" ? "hex" : "bytes"), n = typeof e.data == "string" ? st(e.data) : e.data, r = M(n);
	if (!r) throw new di();
	if (r > 761855) throw new ui({
		maxSize: li,
		size: r
	});
	let i = [], a = !0, o = 0;
	for (; a;) {
		let e = kt(new Uint8Array(ci)), t = 0;
		for (; t < si;) {
			let r = n.slice(o, o + 31);
			if (e.pushByte(0), e.pushBytes(r), r.length < 31) {
				e.pushByte(128), a = !1;
				break;
			}
			t++, o += 31;
		}
		i.push(e);
	}
	return t === "bytes" ? i.map((e) => e.bytes) : i.map((e) => z(e.bytes));
}
// node_modules/viem/_esm/utils/blob/toBlobSidecars.js
function hi(e) {
	let { data: t, kzg: n, to: r } = e, i = e.blobs ?? mi({
		data: t,
		to: r
	}), a = e.commitments ?? ei({
		blobs: i,
		kzg: n,
		to: r
	}), o = e.proofs ?? ti({
		blobs: i,
		commitments: a,
		kzg: n,
		to: r
	}), s = [];
	for (let e = 0; e < i.length; e++) s.push({
		blob: i[e],
		commitment: a[e],
		proof: o[e]
	});
	return s;
}
// node_modules/viem/_esm/utils/transaction/getTransactionType.js
function gi(e) {
	if (e.type) return e.type;
	if (e.authorizationList !== void 0) return "eip7702";
	if (e.blobs !== void 0 || e.blobVersionedHashes !== void 0 || e.maxFeePerBlobGas !== void 0 || e.sidecars !== void 0) return "eip4844";
	if (e.maxFeePerGas !== void 0 || e.maxPriorityFeePerGas !== void 0) return "eip1559";
	if (e.gasPrice !== void 0) return e.accessList === void 0 ? "legacy" : "eip2930";
	throw new d({ transaction: e });
}
// node_modules/viem/_esm/utils/errors/getTransactionError.js
function _i(e, { docsPath: t, ...n }) {
	let r = (() => {
		let t = Ye(e, n);
		return t instanceof Le ? e : t;
	})();
	return new _(r, {
		docsPath: t,
		...n
	});
}
// node_modules/viem/_esm/actions/public/getChainId.js
async function vi(e) {
	let t = await e.request({ method: "eth_chainId" }, { dedupe: !0 });
	return We(t);
}
// node_modules/viem/_esm/actions/public/fillTransaction.js
async function yi(e, n) {
	let { account: r = e.account, accessList: i, authorizationList: a, chain: o = e.chain, blobVersionedHashes: s, blobs: c, data: l, gas: u, gasPrice: d, maxFeePerBlobGas: f, maxFeePerGas: p, maxPriorityFeePerGas: m, nonce: h, nonceManager: g, to: _, type: v, value: y, ...b } = n, x = await (async () => {
		if (!r || !g || h !== void 0) return h;
		let t = S(r), n = o ? o.id : await G(e, vi, "getChainId")({});
		return await g.consume({
			address: t.address,
			chainId: n,
			client: e
		});
	})();
	t(n);
	let C = o?.formatters?.transactionRequest?.format, w = (C || ot)({
		...pt(b, { format: C }),
		account: r ? S(r) : void 0,
		accessList: i,
		authorizationList: a,
		blobs: c,
		blobVersionedHashes: s,
		data: l,
		gas: u,
		gasPrice: d,
		maxFeePerBlobGas: f,
		maxFeePerGas: p,
		maxPriorityFeePerGas: m,
		nonce: x,
		to: _,
		type: v,
		value: y
	}, "fillTransaction");
	try {
		let t = await e.request({
			method: "eth_fillTransaction",
			params: [w]
		}), r = (o?.formatters?.transaction?.format || Ur)(t.tx);
		delete r.blockHash, delete r.blockNumber, delete r.r, delete r.s, delete r.transactionIndex, delete r.v, delete r.yParity, r.maxFeePerGas !== void 0 && delete r.gasPrice, r.data = r.input;
		let i = r.feePayerSignature !== void 0 && r.feePayerSignature !== null;
		if (i && x !== void 0 && BigInt(r.nonce) !== BigInt(x)) throw new wt({
			filledNonce: r.nonce,
			requestedNonce: x
		});
		if (!i) {
			r.gas && (r.gas = n.gas ?? r.gas), r.gasPrice && (r.gasPrice = n.gasPrice ?? r.gasPrice), r.maxFeePerBlobGas && (r.maxFeePerBlobGas = n.maxFeePerBlobGas ?? r.maxFeePerBlobGas), r.maxFeePerGas && (r.maxFeePerGas = n.maxFeePerGas ?? r.maxFeePerGas), r.maxPriorityFeePerGas && (r.maxPriorityFeePerGas = n.maxPriorityFeePerGas ?? r.maxPriorityFeePerGas), r.nonce !== void 0 && n.nonce !== void 0 && (r.nonce = typeof r.nonce == "bigint" ? BigInt(n.nonce) : n.nonce);
			let t = await (async () => {
				if (typeof o?.fees?.baseFeeMultiplier == "function") {
					let t = await G(e, J, "getBlock")({});
					return o.fees.baseFeeMultiplier({
						block: t,
						client: e,
						request: n
					});
				}
				return o?.fees?.baseFeeMultiplier ?? 1.2;
			})();
			if (t < 1) throw new Rr();
			let i = 10 ** (t.toString().split(".")[1]?.length ?? 0), a = (e) => e * BigInt(Math.round(t * i)) / BigInt(i);
			r.maxFeePerGas && !n.maxFeePerGas && (r.maxFeePerGas = a(r.maxFeePerGas)), r.gasPrice && !n.gasPrice && (r.gasPrice = a(r.gasPrice));
		}
		return {
			raw: t.raw,
			transaction: {
				from: w.from,
				...r
			},
			...t.capabilities ? { capabilities: t.capabilities } : {}
		};
	} catch (t) {
		throw _i(t, {
			...n,
			chain: e.chain
		});
	}
}
// node_modules/viem/_esm/actions/wallet/prepareTransactionRequest.js
var bi = [
	"blobVersionedHashes",
	"chainId",
	"fees",
	"gas",
	"nonce",
	"type"
], xi = /*#__PURE__*/ new ft(128);
async function Si(e, n) {
	var r;
	let i = { ...n };
	i.account === void 0 && (i.account = e.account), (r = i).parameters ?? (r.parameters = bi);
	let { account: a, chain: o = e.chain, nonceManager: s, parameters: c } = i, l = (() => {
		if (typeof o?.prepareTransactionRequest == "function") return {
			fn: o.prepareTransactionRequest,
			runAt: ["beforeFillTransaction"]
		};
		if (Array.isArray(o?.prepareTransactionRequest)) return {
			fn: o.prepareTransactionRequest[0],
			runAt: o.prepareTransactionRequest[1].runAt
		};
	})(), u;
	async function d() {
		return u || (i.chainId === void 0 ? o ? o.id : (u = await G(e, vi, "getChainId")({}), u) : i.chainId);
	}
	let f = a && S(a), p = i.nonce;
	if (l?.fn && l.runAt?.includes("beforeFillTransaction")) {
		i = await l.fn({
			...i,
			chain: o
		}, {
			client: e,
			phase: "beforeFillTransaction"
		}) ?? i, p ?? (p = i.nonce);
		let t = i.account ?? i.from;
		f = t ? S(t) : void 0;
	}
	let m;
	if (c.includes("nonce") && p === void 0 && f && s) {
		let t = await d();
		m = s.consume({
			address: f.address,
			chainId: t,
			client: e
		}), m.catch(() => {});
	}
	let h = (c.includes("blobVersionedHashes") || c.includes("sidecars")) && i.kzg && i.blobs ? !1 : c.length > 0 && "feePayer" in i && i.feePayer && !("feePayerSignature" in i && i.feePayerSignature) ? !0 : xi.get(e.uid) === !1 || !["fees", "gas"].some((e) => c.includes(e)) ? !1 : !!(c.includes("chainId") && typeof i.chainId != "number" || c.includes("nonce") && typeof p != "number" && !m || c.includes("fees") && typeof i.gasPrice != "bigint" && (typeof i.maxFeePerGas != "bigint" || typeof i.maxPriorityFeePerGas != "bigint") || c.includes("gas") && typeof i.gas != "bigint");
	m && (h || l) && (p = await m);
	let g, _ = (t) => G(e, yi, "fillTransaction")({
		...t,
		nonce: p
	}).then((n) => {
		let { chainId: r, from: i, gas: a, gasPrice: o, nonce: s, maxFeePerBlobGas: c, maxFeePerGas: l, maxPriorityFeePerGas: u, type: d, ...f } = n.transaction, p = "feeToken" in f ? f.feeToken : void 0, m = "feePayerSignature" in f && f.feePayerSignature !== null && f.feePayerSignature !== void 0, h = p != null && (!("feeToken" in t) || m);
		xi.set(e.uid, !0), g = r;
		let { feeToken: _, ...v } = t;
		return {
			...m ? v : t,
			...i ? { from: i } : {},
			...d && !t.type ? { type: d } : {},
			...a === void 0 ? {} : { gas: a },
			...o === void 0 ? {} : { gasPrice: o },
			...s === void 0 ? {} : { nonce: s },
			...c !== void 0 && t.type !== "legacy" && t.type !== "eip2930" ? { maxFeePerBlobGas: c } : {},
			...l !== void 0 && t.type !== "legacy" && t.type !== "eip2930" ? { maxFeePerGas: l } : {},
			...u !== void 0 && t.type !== "legacy" && t.type !== "eip2930" ? { maxPriorityFeePerGas: u } : {},
			..."nonceKey" in f && f.nonceKey !== void 0 ? { nonceKey: f.nonceKey } : {},
			..."validBefore" in f && f.validBefore !== null && f.validBefore !== void 0 ? { validBefore: f.validBefore } : {},
			..."validAfter" in f && f.validAfter !== null && f.validAfter !== void 0 ? { validAfter: f.validAfter } : {},
			..."keyAuthorization" in f && f.keyAuthorization !== void 0 && f.keyAuthorization !== null && !("keyAuthorization" in t) ? { keyAuthorization: f.keyAuthorization } : {},
			..."feePayerSignature" in f && f.feePayerSignature !== void 0 && f.feePayerSignature !== null ? { feePayerSignature: f.feePayerSignature } : {},
			...h ? { feeToken: p } : {},
			...n.capabilities ? { _capabilities: n.capabilities } : {}
		};
	}), v = (t, n) => {
		let r = t;
		if (r.name !== "TransactionExecutionError") return n;
		if (r.walk?.((e) => e instanceof wt) || r.walk?.((e) => e.name === "ExecutionRevertedError")) throw t;
		return r.walk?.((e) => {
			let t = e;
			return t.name === "MethodNotFoundRpcError" || t.name === "MethodNotSupportedRpcError" || t.message?.includes("eth_fillTransaction is not available");
		}) && xi.set(e.uid, !1), n;
	}, y = h ? await _(i).catch(async (t) => {
		let n = l?.fn && l.runAt?.includes("afterFillTransactionError") ? await l.fn({
			...i,
			chain: o
		}, {
			client: e,
			error: t,
			phase: "afterFillTransactionError"
		}) : void 0;
		return n ? _(n).catch((e) => v(e, n)) : v(t, i);
	}) : i;
	if (p ?? (p = y.nonce), i = {
		...y,
		...f ? { from: f?.address } : {},
		...p === void 0 ? {} : { nonce: p }
	}, g !== void 0) {
		var b;
		if ((b = i).chainId ?? (b.chainId = o?.id ?? g), i.chainId !== g) throw new Ee({
			chain: o?.id === i.chainId ? o : {
				id: i.chainId,
				name: "Unknown"
			},
			currentChainId: g
		});
	}
	let { blobs: x, gas: C, kzg: w, type: T } = i;
	l?.fn && l.runAt?.includes("beforeFillParameters") && (i = await l.fn({
		...i,
		chain: o
	}, {
		client: e,
		phase: "beforeFillParameters"
	}) ?? i);
	let E;
	function D() {
		return E ?? (E = G(e, J, "getBlock")({ blockTag: "latest" })), E;
	}
	let O = Object.values(o?.fees ?? {}).some((e) => typeof e == "function"), k = p === void 0 && m ? m : c.includes("nonce") && p === void 0 && f && !s ? G(e, $r, "getTransactionCount")({
		address: f.address,
		blockTag: "pending"
	}) : void 0;
	k?.catch(() => {}), k && O && (i.nonce = await k);
	try {
		if ((c.includes("blobVersionedHashes") || c.includes("sidecars")) && x && w) {
			let e = ei({
				blobs: x,
				kzg: w
			});
			if (c.includes("blobVersionedHashes")) {
				let t = ai({
					commitments: e,
					to: "hex"
				});
				i.blobVersionedHashes = t;
			}
			if (c.includes("sidecars")) {
				let t = hi({
					blobs: x,
					commitments: e,
					proofs: ti({
						blobs: x,
						commitments: e,
						kzg: w
					}),
					to: "hex"
				});
				i.sidecars = t;
			}
		}
		c.includes("chainId") && (i.chainId = await d());
		let t;
		if ((c.includes("fees") || c.includes("type")) && T === void 0) try {
			i.type = gi(i);
		} catch {
			let n = Xr.get(e.uid);
			n === void 0 && (c.includes("fees") && !O && (t = Yr(e, {
				block: D(),
				chain: o,
				request: i
			}), t.catch(() => {})), n = typeof (await D())?.baseFeePerGas == "bigint", Xr.set(e.uid, n)), i.type = n ? "eip1559" : "legacy";
		}
		if (c.includes("fees")) {
			if (i.type !== "legacy" && i.type !== "eip2930") {
				if (i.maxFeePerGas === void 0 || i.maxPriorityFeePerGas === void 0) {
					let [n, r] = await Promise.all([D(), O || typeof i.maxPriorityFeePerGas == "bigint" ? void 0 : t ?? Yr(e, {
						block: D(),
						chain: o,
						request: i
					})]), { maxFeePerGas: a, maxPriorityFeePerGas: s } = await Qr(e, {
						block: n,
						chain: o,
						request: typeof r == "bigint" ? {
							...i,
							maxPriorityFeePerGas: r
						} : i
					});
					if (i.maxPriorityFeePerGas === void 0 && typeof i.maxFeePerGas == "bigint" && i.maxFeePerGas < s) throw new Br({ maxPriorityFeePerGas: s });
					i.maxPriorityFeePerGas = s, i.maxFeePerGas = a;
				}
			} else {
				if (i.maxFeePerGas !== void 0 || i.maxPriorityFeePerGas !== void 0) throw new zr();
				if (i.gasPrice === void 0) {
					let { gasPrice: t } = await Qr(e, {
						block: O ? await D() : void 0,
						chain: o,
						request: i,
						type: "legacy"
					});
					i.gasPrice = t;
				}
			}
		}
	} catch (e) {
		throw await k, e;
	}
	return k && (i.nonce = await k), c.includes("gas") && C === void 0 && (i.gas = await G(e, Ci, "estimateGas")({
		...i,
		account: f,
		prepare: f?.type === "local" ? [] : ["blobVersionedHashes"]
	})), l?.fn && l.runAt?.includes("afterFillParameters") && (i = await l.fn({
		...i,
		chain: o
	}, {
		client: e,
		phase: "afterFillParameters"
	}) ?? i), t(i), delete i.parameters, i;
}
// node_modules/viem/_esm/actions/public/estimateGas.js
async function Ci(e, n) {
	let { account: r = e.account, prepare: i = !0 } = n, a = r ? S(r) : void 0, o = n.stateOverride !== void 0 || typeof n.blockNumber == "bigint" || n.blockTag !== void 0, s = (() => {
		if (Array.isArray(i)) return i;
		if (a?.type !== "local" || o) return ["blobVersionedHashes"];
	})();
	try {
		let r = await (async () => {
			if (n.to) return n.to;
			if (n.authorizationList && n.authorizationList.length > 0) return await Pr({ authorization: n.authorizationList[0] }).catch(() => {
				throw new A("`to` is required. Could not infer from `authorizationList`");
			});
		})(), { accessList: c, authorizationList: l, blobs: u, blobVersionedHashes: d, blockNumber: f, blockTag: p, data: m, gas: h, gasPrice: g, maxFeePerBlobGas: _, maxFeePerGas: v, maxPriorityFeePerGas: y, nonce: b, value: x, stateOverride: S, ...C } = i ? await Si(e, {
			...n,
			parameters: s,
			to: r
		}) : n;
		if (h && n.gas !== h && !o) return h;
		let w = (typeof f == "bigint" ? P(f) : void 0) || p, T = _t(S);
		t(n);
		let E = e.chain?.formatters?.transactionRequest?.format, D = (E || ot)({
			...pt(C, { format: E }),
			account: a,
			accessList: c,
			authorizationList: l,
			blobs: u,
			blobVersionedHashes: d,
			data: m,
			gasPrice: g,
			maxFeePerBlobGas: _,
			maxFeePerGas: v,
			maxPriorityFeePerGas: y,
			nonce: b,
			to: r,
			value: x
		}, "estimateGas");
		return BigInt(await e.request({
			method: "eth_estimateGas",
			params: T ? [
				D,
				w ?? e.experimental_blockTag ?? "latest",
				T
			] : w ? [D, w] : [D]
		}));
	} catch (t) {
		throw Ir(t, {
			...n,
			account: a,
			chain: e.chain
		});
	}
}
// node_modules/viem/_esm/actions/public/estimateContractGas.js
async function wi(e, t) {
	let { abi: n, address: r, args: i, functionName: a, dataSuffix: o = typeof e.dataSuffix == "string" ? e.dataSuffix : e.dataSuffix?.value, ...s } = t, c = N({
		abi: n,
		args: i,
		functionName: a
	});
	try {
		return await G(e, Ci, "estimateGas")({
			data: o ? Te([c, o.length % 2 ? `0x0${o.slice(2)}` : o]) : c,
			to: r,
			...s
		});
	} catch (e) {
		throw yr(e, {
			abi: n,
			address: r,
			args: i,
			docsPath: "/docs/contract/estimateContractGas",
			functionName: a,
			sender: (s.account ? S(s.account) : void 0)?.address
		});
	}
}
// node_modules/viem/_esm/utils/formatters/log.js
function Y(e, { args: t, eventName: n } = {}) {
	let r = {
		...e,
		blockHash: e.blockHash ? e.blockHash : null,
		blockNumber: e.blockNumber ? BigInt(e.blockNumber) : null,
		blockTimestamp: e.blockTimestamp ? BigInt(e.blockTimestamp) : e.blockTimestamp === null ? null : void 0,
		logIndex: e.logIndex ? Number(e.logIndex) : null,
		transactionHash: e.transactionHash ? e.transactionHash : null,
		transactionIndex: e.transactionIndex ? Number(e.transactionIndex) : null
	};
	return n && (r.args = t, r.eventName = n), r;
}
// node_modules/viem/_esm/utils/abi/decodeEventLog.js
var Ti = "/docs/contract/decodeEventLog";
function Ei(e) {
	let { abi: t, data: n, eventName: r, strict: i, topics: a } = e, o = i ?? !0, s = t.filter((e) => e.type === "event" && "name" in e), c = a[0], l = c ? s.find((e) => !e.anonymous && c === at(ce(e))) : void 0, u = l ? [l] : ki(s, a.length, r);
	if (u.length > 1) throw new Fi(u.map((e) => e.name));
	let d = u[0];
	if (!d) throw c ? new p(c, { docsPath: Ti }) : new g({ docsPath: Ti });
	return ji({
		argTopics: d.anonymous ? a : a.slice(1),
		data: n,
		plan: Di(d),
		strict: o
	});
}
function Di(e) {
	let { inputs: t } = e, n = t?.some((e) => !("name" in e && e.name));
	return {
		abiItem: e,
		indexedInputs: t.map((e, t) => [e, t]).filter(([e]) => "indexed" in e && e.indexed).map(([e, t]) => [
			e,
			t,
			Mi(e)
		]),
		isUnnamed: n,
		nonIndexedInputs: t.filter((e) => !("indexed" in e && e.indexed)),
		selector: void 0
	};
}
function Oi(e, { data: t, eventName: n, strict: r, topics: i }) {
	let { abiItem: a } = e, o = i[0], s = "name" in a ? [a] : [];
	if (s.length > 0 && o && !a.anonymous && (e.selector ?? (e.selector = at(ce(a))), o === e.selector)) return ji({
		argTopics: i.slice(1),
		data: t,
		plan: e,
		strict: r
	});
	if (ki(s, i.length, n).length === 0) throw o ? new p(o, { docsPath: Ti }) : new g({ docsPath: Ti });
	return ji({
		argTopics: i,
		data: t,
		plan: e,
		strict: r
	});
}
function ki(e, t, n) {
	return (n ? e.filter((e) => e.name === n) : e.every((e) => e.anonymous) ? e : []).filter((e) => e.anonymous && Ai(e) === t);
}
function Ai(e) {
	return e.inputs?.filter((e) => e.indexed).length ?? 0;
}
function ji({ argTopics: e, data: t, plan: n, strict: r }) {
	let { abiItem: a, indexedInputs: o, isUnnamed: s, nonIndexedInputs: l } = n, { name: u, inputs: d } = a, f = s ? [] : {}, p = [];
	for (let t = 0; t < o.length; t++) {
		let [n, c, l] = o[t], u = e[t];
		if (u) f[s ? c : n.name || c] = Pi(n, l, u);
		else {
			if (r) throw new i({
				abiItem: a,
				param: n
			});
			p.push([n, c]);
		}
	}
	let m = r ? l : [...p.map(([e]) => e), ...l];
	if (m.length > 0) {
		if (t && t !== "0x") try {
			let e = me(m, t);
			if (e) {
				let t = 0;
				if (!r) for (let [n, r] of p) f[s ? r : n.name || r] = e[t++];
				if (s) for (let n = 0; n < d.length; n++) f[n] === void 0 && t < e.length && (f[n] = e[t++]);
				else for (let n = 0; n < l.length; n++) f[l[n].name] = e[t++];
			}
		} catch (e) {
			if (r) throw e instanceof Ct || e instanceof c ? new Qe({
				abiItem: a,
				data: t,
				params: m,
				size: M(t)
			}) : e;
		}
		else if (r) throw new Qe({
			abiItem: a,
			data: "0x",
			params: m,
			size: 0
		});
	}
	return {
		eventName: u,
		args: Object.values(f).length > 0 ? f : void 0
	};
}
function Mi(e) {
	let { type: t } = e;
	if (typeof t != "string") return "decode";
	if (t === "string" || t === "bytes" || t === "tuple" || t.match(/^(.*)\[(\d+)?\]$/)) return "hashed";
	if (t === "address") return "address";
	if (D.test(t)) return "bytes";
	let n = De.exec(t);
	return n?.[1] === "uint" && Number(n[2] ?? 256) > 48 ? "uint" : "decode";
}
var Ni = /^0x[0-9a-fA-F]{64}$/;
function Pi(e, t, r) {
	return t !== "decode" && t !== "hashed" && Ni.test(r) ? t === "address" ? n(`0x${r.slice(26).toLowerCase()}`) : t === "uint" ? BigInt(r) : r.slice(0, 2 + Number(e.type.slice(5)) * 2).toLowerCase() : e.type === "string" || e.type === "bytes" || e.type === "tuple" || e.type.match(/^(.*)\[(\d+)?\]$/) ? r : (me([e], r) || [])[0];
}
var Fi = class extends A {
	constructor(e) {
		let t = new Set(e).size === e.length;
		super("Ambiguous anonymous event log.", {
			docsPath: Ti,
			metaMessages: [
				`Matched ${e.map((e) => `\`${e}\``).join(", ")}.`,
				"These events take the same number of indexed topics.",
				t ? "Pass `eventName` to choose one." : "Pass an `abi` that holds only the event to decode."
			],
			name: "AbiEventAmbiguityError"
		});
	}
};
// node_modules/viem/_esm/utils/abi/parseEventLogs.js
function Ii(e) {
	let { abi: t, args: n, logs: r, strict: i = !0 } = e, a = (() => {
		if (e.eventName) return Array.isArray(e.eventName) ? e.eventName : [e.eventName];
	})(), o = [], s = /* @__PURE__ */ new Map();
	for (let e of t) {
		if (e.type !== "event") continue;
		let t = at(e), n = {
			...Di(e),
			topic: t
		};
		if (o.push(n), e.anonymous) continue;
		let r = s.get(n.topic);
		r ? r.push(n) : s.set(n.topic, [n]);
	}
	let c = a ? o.filter((e) => e.abiItem.anonymous && a.includes(e.abiItem.name)) : o.every((e) => e.abiItem.anonymous) ? o : [], l = [];
	for (let e of r) {
		let t = typeof e.blockNumber == "string" ? Y(e) : e, { topics: r } = t, o = s.get(r[0]), u = (() => {
			if (o) return a ? o.filter((e) => a.includes(e.abiItem.name)) : o;
			let e = c.filter((e) => e.indexedInputs.length === r.length);
			return e.length === 1 ? e : [];
		})();
		if (u.length === 0) continue;
		let d, f;
		for (let e of u) if (!(r.length - +!e.abiItem.anonymous < e.indexedInputs.length || e.nonIndexedInputs.length > 0 && (!t.data || t.data === "0x"))) try {
			d = Oi(e, {
				data: t.data,
				eventName: t.eventName,
				strict: !0,
				topics: r
			}), f = e;
			break;
		} catch {}
		if (!d && !i) {
			let e = u[0];
			if (!e || e.abiItem.anonymous) continue;
			f = e;
			try {
				d = Oi(f, {
					data: t.data,
					eventName: void 0,
					strict: !1,
					topics: r
				});
			} catch {
				d = {
					eventName: f.abiItem.name,
					args: f.isUnnamed ? [] : {}
				};
			}
		}
		d && f && (!a || a.includes(d.eventName)) && Li({
			anonymous: f.abiItem.anonymous,
			args: d.args,
			inputs: f.abiItem.inputs,
			matchArgs: n,
			topics: r
		}) && l.push({
			...d,
			...t
		});
	}
	return l;
}
function Li(e) {
	let { anonymous: t, args: n, inputs: r, matchArgs: i, topics: a } = e;
	if (!i) return !0;
	if (!n) return !1;
	let o = r.filter((e) => e.indexed).slice(0, t ? a.length : a.length - 1);
	function s(e, t, n) {
		try {
			if (e.type === "address") return E(t, n);
			if (o.includes(e) && (e.type === "string" || e.type === "bytes")) {
				let r = e.type === "string" ? mt(t) : Ie(t);
				return I(r) === n;
			}
			return typeof t == "string" && typeof n == "string" && D.test(e.type) ? t.toLowerCase() === n.toLowerCase() : De.test(e.type) && (typeof t == "number" || typeof t == "bigint") && (typeof n == "number" || typeof n == "bigint") ? BigInt(t) === BigInt(n) : t === n;
		} catch {
			return !1;
		}
	}
	return Array.isArray(n) && Array.isArray(i) ? i.every((e, t) => {
		if (e == null) return !0;
		let i = r[t];
		return i ? (Array.isArray(e) ? e : [e]).some((e) => s(i, e, n[t])) : !1;
	}) : typeof n == "object" && !Array.isArray(n) && typeof i == "object" && !Array.isArray(i) && Object.entries(i).every(([e, t]) => {
		if (t == null) return !0;
		let i = r.find((t) => t.name === e);
		return i ? (Array.isArray(t) ? t : [t]).some((t) => s(i, t, n[e])) : !1;
	});
}
// node_modules/viem/_esm/actions/public/internal/encodeEventFilterTopics.js
function Ri(e) {
	let { args: t, event: n } = e, r = e.events ?? (n ? [n] : void 0);
	if (!r) return [];
	let i = r.flatMap((e) => Bn({
		abi: [e],
		eventName: e.name,
		args: t
	}));
	return n ? i : [i];
}
// node_modules/viem/_esm/actions/public/internal/isRangeError.js
function zi(e) {
	if (!(e instanceof A)) return !0;
	let t = e.walk((e) => e instanceof tt || e instanceof F);
	return t ? t instanceof F && t.code === 429 || t instanceof tt && t.status === void 0 ? !1 : t.status !== 401 && t.status !== 403 && t.status !== 429 : !0;
}
// node_modules/viem/_esm/actions/public/iterateLogs.js
async function* Bi(e, t) {
	let { address: n, args: r, blockRange: i = 1000n, event: a, events: o, fromBlock: s, strict: c, toBlock: l = "latest" } = t;
	if (i < 1n) throw new A("`blockRange` must be at least 1n.");
	let u = typeof l == "bigint" ? l : (await G(e, J, "getBlock")({ blockTag: l })).number, d = i, f = s;
	for (; f <= u;) {
		let t = f + d - 1n, s = t < u ? t : u, l = await G(e, Vi, "getLogs")({
			address: n,
			args: r,
			event: a,
			events: o,
			fromBlock: f,
			strict: c,
			toBlock: s
		}).catch((e) => {
			if (f === s || !zi(e)) throw e;
		});
		l ? (yield {
			endBlock: u,
			fromBlock: f,
			logs: l,
			toBlock: s
		}, f = s + 1n, d = d * 2n < i ? d * 2n : i) : d = (s - f + 1n) / 2n;
	}
}
// node_modules/viem/_esm/actions/public/getLogs.js
async function Vi(e, { address: t, blockHash: n, fromBlock: r, toBlock: i, event: a, events: o, args: s, blockRange: c, strict: l } = {}) {
	if (c !== void 0) {
		let n = [];
		for await (let u of Bi(e, {
			address: t,
			args: s,
			blockRange: c,
			event: a,
			events: o,
			fromBlock: r,
			strict: l,
			toBlock: i
		})) for (let e of u.logs) n.push(e);
		return n;
	}
	let u = l ?? !1, d = o ?? (a ? [a] : void 0), f = Ri({
		args: o ? void 0 : s,
		event: a,
		events: o
	}), p;
	p = n ? await e.request({
		method: "eth_getLogs",
		params: [{
			address: t,
			topics: f,
			blockHash: n
		}]
	}) : await e.request({
		method: "eth_getLogs",
		params: [{
			address: t,
			topics: f,
			fromBlock: typeof r == "bigint" ? P(r) : r,
			toBlock: typeof i == "bigint" ? P(i) : i
		}]
	});
	let m = p.map((e) => Y(e));
	return d ? Ii({
		abi: d,
		args: s,
		logs: m,
		strict: u
	}) : m;
}
// node_modules/viem/_esm/actions/public/getContractEvents.js
async function Hi(e, t) {
	let { abi: n, address: r, args: i, blockHash: a, eventName: o, fromBlock: s, toBlock: c, strict: l } = t, u = o ? xe({
		abi: n,
		name: o
	}) : void 0, d = u ? void 0 : n.filter((e) => e.type === "event");
	return G(e, Vi, "getLogs")({
		address: r,
		args: i,
		blockHash: a,
		event: u,
		events: d,
		fromBlock: s,
		toBlock: c,
		strict: l
	});
}
// node_modules/viem/node_modules/ox/_esm/core/internal/bytes.js
function Ui(e, t) {
	if (Z(e) > t) throw new ua({
		givenSize: Z(e),
		maxSize: t
	});
}
function Wi(e, t) {
	if (typeof t == "number" && t > 0 && t > Z(e) - 1) throw new da({
		offset: t,
		position: "start",
		size: Z(e)
	});
}
function Gi(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && Z(e) !== n - t) throw new da({
		offset: n,
		position: "end",
		size: Z(e)
	});
}
var X = {
	zero: 48,
	nine: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Ki(e) {
	if (e >= X.zero && e <= X.nine) return e - X.zero;
	if (e >= X.A && e <= X.F) return e - (X.A - 10);
	if (e >= X.a && e <= X.f) return e - (X.a - 10);
}
function qi(e, t = {}) {
	let { dir: n, size: r = 32 } = t;
	if (r === 0) return e;
	if (e.length > r) throw new fa({
		size: e.length,
		targetSize: r,
		type: "Bytes"
	});
	let i = new Uint8Array(r);
	for (let t = 0; t < r; t++) {
		let a = n === "right";
		i[a ? t : r - t - 1] = e[a ? t : e.length - t - 1];
	}
	return i;
}
function Ji(e, t = {}) {
	let { dir: n = "left" } = t, r = e, i = 0;
	for (let e = 0; e < r.length - 1 && r[n === "left" ? e : r.length - e - 1].toString() === "0"; e++) i++;
	return r = n === "left" ? r.slice(i) : r.slice(0, r.length - i), r;
}
// node_modules/viem/node_modules/ox/_esm/core/Bytes.js
var Yi = /*#__PURE__*/ new TextDecoder(), Xi = /*#__PURE__*/ new TextEncoder();
function Zi(e) {
	return e instanceof Uint8Array ? e : typeof e == "string" ? $i(e) : Qi(e);
}
function Qi(e) {
	return e instanceof Uint8Array ? e : new Uint8Array(e);
}
function $i(e, t = {}) {
	let { size: n } = t, r = e.slice(2);
	r.length % 2 && (r = `0${r}`), n && (Ce(e, n), r = r.padEnd(n * 2, "0"));
	let i = r.length / 2, a = new Uint8Array(i);
	for (let e = 0, t = 0; e < i; e++) {
		let n = Ki(r.charCodeAt(t++)), i = Ki(r.charCodeAt(t++));
		if (n === void 0 || i === void 0) throw new b(`Invalid byte sequence ("${r[t - 2]}${r[t - 1]}" in "${r}").`);
		a[e] = n << 4 | i;
	}
	return a;
}
function ea(e, t = {}) {
	let { size: n } = t, r = Xi.encode(e);
	return typeof n == "number" ? (Ui(r, n), ta(r, n)) : r;
}
function ta(e, t) {
	return qi(e, {
		dir: "right",
		size: t
	});
}
function Z(e) {
	return e.length;
}
function na(e, t, n, r = {}) {
	let { strict: i } = r;
	Wi(e, t);
	let a = e.slice(t, n);
	return i && Gi(a, t, n), a;
}
function ra(e, t = {}) {
	let { size: n } = t;
	n !== void 0 && Ui(e, n);
	let r = j(e, t);
	return o(r, t);
}
function ia(e, t = {}) {
	let { size: n } = t, r = e;
	if (n !== void 0 && (Ui(r, n), r = sa(r)), r.length > 1 || r[0] > 1) throw new la(r);
	return !!r[0];
}
function aa(e, t = {}) {
	let { size: n } = t;
	n !== void 0 && Ui(e, n);
	let r = j(e, t);
	return Se(r, t);
}
function oa(e, t = {}) {
	let { size: n } = t, r = e;
	return n !== void 0 && (Ui(r, n), r = ca(r)), Yi.decode(r);
}
function sa(e) {
	return Ji(e, { dir: "left" });
}
function ca(e) {
	return Ji(e, { dir: "right" });
}
var la = class extends b {
	constructor(e) {
		super(`Bytes value \`${e}\` is not a valid boolean.`, { metaMessages: ["The bytes array must contain a single byte of either a `0` or `1` value."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.InvalidBytesBooleanError"
		});
	}
}, ua = class extends b {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SizeOverflowError"
		});
	}
}, da = class extends b {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset \`${e}\` is out-of-bounds (size: \`${n}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SliceOffsetOutOfBoundsError"
		});
	}
}, fa = class extends b {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (\`${e}\`) exceeds padding size (\`${t}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SizeExceedsPaddingSizeError"
		});
	}
};
// node_modules/viem/_esm/actions/public/readContract.js
async function Q(e, t) {
	let { abi: n, address: r, args: i, functionName: a, ...o } = t, s = N({
		abi: n,
		args: i,
		functionName: a
	});
	try {
		let { data: t } = await G(e, et, "call")({
			...o,
			data: s,
			to: r
		});
		return R({
			abi: n,
			args: i,
			functionName: a,
			data: t || "0x"
		});
	} catch (e) {
		throw yr(e, {
			abi: n,
			address: r,
			args: i,
			docsPath: "/docs/contract/readContract",
			functionName: a
		});
	}
}
// node_modules/viem/_esm/actions/public/simulateContract.js
async function pa(e, t) {
	let { abi: n, address: r, args: i, functionName: a, dataSuffix: o = typeof e.dataSuffix == "string" ? e.dataSuffix : e.dataSuffix?.value, ...s } = t, c = s.account === void 0 ? e.account : s.account && S(s.account), l = N({
		abi: n,
		args: i,
		functionName: a
	});
	try {
		let { data: u } = await G(e, et, "call")({
			batch: !1,
			data: o ? Te([l, o.length % 2 ? `0x0${o.slice(2)}` : o]) : l,
			to: r,
			...s,
			account: c
		});
		return {
			result: R({
				abi: n,
				args: i,
				functionName: a,
				data: u || "0x"
			}),
			request: {
				abi: n.filter((e) => "name" in e && e.name === t.functionName),
				address: r,
				args: i,
				dataSuffix: o,
				functionName: a,
				...s,
				account: c
			}
		};
	} catch (e) {
		throw yr(e, {
			abi: n,
			address: r,
			args: i,
			docsPath: "/docs/contract/simulateContract",
			functionName: a,
			sender: c?.address
		});
	}
}
// node_modules/viem/_esm/utils/observe.js
var ma = /*#__PURE__*/ new Map(), ha = /*#__PURE__*/ new Map(), ga = 0;
function $(e, t, n) {
	let r = ++ga, i = () => ma.get(e) || [], a = () => {
		let t = i().filter((e) => e.id !== r);
		t.length === 0 ? (ma.delete(e), ha.delete(e)) : ma.set(e, t);
	}, o = () => {
		let t = i();
		if (!t.some((e) => e.id === r)) return;
		let n = ha.get(e);
		if (t.length === 1 && n) {
			let e = n();
			e instanceof Promise && e.catch(() => {});
		}
		a();
	}, s = i();
	if (ma.set(e, [...s, {
		id: r,
		fns: t
	}]), s && s.length > 0) return o;
	let c = {};
	for (let e in t) c[e] = ((...t) => {
		let n = i();
		if (n.length !== 0) for (let r of n) r.fns[e]?.(...t);
	});
	let l = n(c);
	return typeof l == "function" && ha.set(e, l), o;
}
// node_modules/viem/_esm/utils/wait.js
async function _a(e, { signal: t } = {}) {
	return new Promise((n, r) => {
		if (t?.aborted) {
			r(B(t));
			return;
		}
		let i = () => t?.removeEventListener("abort", o), a = setTimeout(() => {
			i(), n();
		}, Math.min(e, 2 ** 31 - 1)), o = () => {
			clearTimeout(a), i(), r(B(t));
		};
		t?.addEventListener("abort", o, { once: !0 });
	});
}
// node_modules/viem/_esm/utils/poll.js
function va(e, { emitOnBegin: t, initialWaitTime: n, interval: r }) {
	let i = !0, a = () => i = !1;
	return (async () => {
		let o;
		t && (o = await e({ unpoll: a })), await _a(await n?.(o) ?? r);
		let s = async () => {
			i && (await e({ unpoll: a }), await _a(r), s());
		};
		s();
	})(), a;
}
// node_modules/viem/_esm/utils/promise/withCache.js
var ya = /*#__PURE__*/ new ft(8192), ba = /*#__PURE__*/ new ft(8192);
function xa(e) {
	let t = (e, t) => ({
		clear: () => t.delete(e),
		get: () => t.get(e),
		set: (n) => t.set(e, n)
	}), n = t(e, ya), r = t(e, ba);
	return {
		clear: () => {
			n.clear(), r.clear();
		},
		promise: n,
		response: r
	};
}
async function Sa(e, { cacheKey: t, cacheTime: n = 1e400 }) {
	let r = xa(t), i = r.response.get();
	if (i && n > 0 && Date.now() - i.created.getTime() < n) return i.data;
	let a = r.promise.get();
	a || (a = e(), r.promise.set(a));
	try {
		let e = await a;
		return r.response.set({
			created: /* @__PURE__ */ new Date(),
			data: e
		}), e;
	} finally {
		r.promise.clear();
	}
}
// node_modules/viem/_esm/actions/public/getBlockNumber.js
var Ca = (e) => `blockNumber.${e}`;
async function wa(e, { cacheTime: t = e.cacheTime } = {}) {
	let n = await Sa(() => e.request({ method: "eth_blockNumber" }), {
		cacheKey: Ca(e.uid),
		cacheTime: t
	});
	return BigInt(n);
}
// node_modules/viem/_esm/actions/public/getFilterChanges.js
async function Ta(e, { filter: t }) {
	let n = "strict" in t && t.strict, r = await t.request({
		method: "eth_getFilterChanges",
		params: [t.id]
	});
	if (typeof r[0] == "string") return r;
	let i = r.map((e) => Y(e));
	return !("abi" in t) || !t.abi ? i : Ii({
		abi: t.abi,
		eventName: t.eventName,
		logs: i,
		strict: n
	});
}
// node_modules/viem/_esm/actions/public/internal/watchTransport.js
function Ea(e) {
	if (e.transport.type === "fallback") {
		let t = e.transport.transports.find((e) => e.config.type === "webSocket" || e.config.type === "ipc");
		return t ? t.value : e.transport;
	}
	return e.transport;
}
function Da(e) {
	return e.transport.type !== "webSocket" && e.transport.type !== "ipc" && (e.transport.type !== "fallback" || e.transport.transports[0].config.type !== "webSocket" && e.transport.transports[0].config.type !== "ipc");
}
// node_modules/viem/_esm/actions/public/uninstallFilter.js
async function Oa(e, { filter: t }) {
	return t.request({
		method: "eth_uninstallFilter",
		params: [t.id]
	});
}
// node_modules/viem/_esm/actions/public/watchContractEvent.js
function ka(e, t) {
	let { abi: n, address: r, args: a, batch: o = !0, eventName: s, fromBlock: c, onError: l, onLogs: u, poll: d, pollingInterval: f = e.pollingInterval, strict: m } = t;
	return (d === void 0 ? typeof c == "bigint" || Da(e) : d) ? (() => {
		let t = m ?? !1;
		return $(T([
			"watchContractEvent",
			r,
			a,
			o,
			e.uid,
			s,
			f,
			t,
			c
		]), {
			onLogs: u,
			onError: l
		}, (i) => {
			let l = !0, u = c === void 0 ? void 0 : c - 1n, d, p = !1, m = (e) => {
				if (e.length !== 0) {
					if (o) i.onLogs(e);
					else for (let t of e) i.onLogs([t]);
				}
			}, h = (i, o) => G(e, Hi, "getContractEvents")({
				abi: n,
				address: r,
				args: a,
				eventName: s,
				fromBlock: i,
				toBlock: o,
				strict: t
			}), g = va(async () => {
				if (!p) {
					try {
						d = await G(e, Un, "createContractEventFilter")({
							abi: n,
							address: r,
							args: a,
							eventName: s,
							strict: t,
							fromBlock: c
						});
					} catch {}
					if (p = !0, d) return;
				}
				try {
					if (d) {
						let t = await G(e, Ta, "getFilterChanges")({ filter: d });
						m(t);
						return;
					}
					let t = await G(e, wa, "getBlockNumber")({});
					u ?? (u = t);
					let n = t - u;
					for (; u < t;) {
						let e = u + 1n, r = u + n, i = r < t ? r : t, a = await h(e, i).catch((t) => {
							if (e === i || !zi(t)) throw t;
						});
						if (!l) return;
						a ? (u = i, m(a)) : n = (i - e + 1n) / 2n;
					}
				} catch (e) {
					d && e instanceof Xn && (p = !1), i.onError?.(e);
				}
			}, {
				emitOnBegin: !0,
				interval: f
			});
			return async () => {
				l = !1, d && await G(e, Oa, "uninstallFilter")({ filter: d }), g();
			};
		});
	})() : (() => {
		let t = m ?? !1, c = T([
			"watchContractEvent",
			r,
			a,
			o,
			e.uid,
			s,
			f,
			t
		]), d = !0, h = () => d = !1;
		return $(c, {
			onLogs: u,
			onError: l
		}, (t) => ((async () => {
			try {
				let o = Ea(e), c = !!(s || m), l = s ? Bn({
					abi: n,
					eventName: s,
					args: a
				}) : [], { unsubscribe: u } = await o.subscribe({
					params: ["logs", {
						address: r,
						topics: l
					}],
					onData(e) {
						if (!d) return;
						let r = e.result;
						try {
							let e = Ei({
								abi: n,
								data: r.data,
								eventName: s,
								topics: r.topics,
								strict: m
							}), i = Y(r, {
								args: e.args,
								eventName: e.eventName
							});
							t.onLogs([i]);
						} catch (e) {
							if (c && (e instanceof Fi || e instanceof g || e instanceof p)) return;
							let n, a;
							if (e instanceof Qe || e instanceof i) {
								if (m) return;
								n = e.abiItem.name, a = e.abiItem.inputs?.some((e) => !("name" in e && e.name));
							}
							let o = Y(r, {
								args: a ? [] : {},
								eventName: n
							});
							t.onLogs([o]);
						}
					},
					onError(e) {
						t.onError?.(e);
					}
				});
				h = u, d || h();
			} catch (e) {
				l?.(e);
			}
		})(), () => h()));
	})();
}
// node_modules/viem/_esm/errors/account.js
var Aa = class extends A {
	constructor({ docsPath: e } = {}) {
		super("Could not find an Account to execute with this Action.\nPlease provide an Account with the `account` argument on the Action, or by supplying an `account` to the Client.", {
			docsPath: e,
			docsSlug: "account",
			name: "AccountNotFoundError"
		});
	}
}, ja = class extends A {
	constructor({ docsPath: e, metaMessages: t, type: n }) {
		super(`Account type "${n}" is not supported.`, {
			docsPath: e,
			metaMessages: t,
			name: "AccountTypeNotSupportedError"
		});
	}
};
// node_modules/viem/_esm/actions/wallet/sendRawTransaction.js
async function Ma(e, { serializedTransaction: t }) {
	return e.request({
		method: "eth_sendRawTransaction",
		params: [t]
	}, { retryCount: 0 });
}
// node_modules/viem/_esm/utils/promise/withRetry.js
function Na(e, { delay: t = 100, retryCount: n = 2, shouldRetry: r = () => !0, signal: i } = {}) {
	return new Promise((a, o) => {
		let s = () => o(B(i));
		i?.addEventListener("abort", s, { once: !0 });
		let c = async ({ count: s = 0 } = {}) => {
			if (i?.aborted) {
				o(B(i));
				return;
			}
			let l = async ({ error: e }) => {
				let n = typeof t == "function" ? t({
					count: s,
					error: e
				}) : t;
				if (n) try {
					await _a(n, { signal: i });
				} catch (e) {
					o(e);
					return;
				}
				return c({ count: s + 1 });
			};
			try {
				a(await e());
			} catch (e) {
				if (i?.aborted) {
					o(B(i));
					return;
				}
				if (Fe(e)) {
					o(e);
					return;
				}
				if (s < n && await r({
					count: s,
					error: e
				})) return l({ error: e });
				o(e);
			}
		};
		c().catch(o).finally(() => i?.removeEventListener("abort", s));
	});
}
// node_modules/viem/_esm/utils/formatters/transactionReceipt.js
var Pa = {
	"0x0": "reverted",
	"0x1": "success"
};
function Fa(e, t) {
	let n = {
		...e,
		blockNumber: e.blockNumber ? BigInt(e.blockNumber) : null,
		contractAddress: e.contractAddress ? e.contractAddress : null,
		cumulativeGasUsed: e.cumulativeGasUsed ? BigInt(e.cumulativeGasUsed) : null,
		effectiveGasPrice: e.effectiveGasPrice ? BigInt(e.effectiveGasPrice) : null,
		gasUsed: e.gasUsed ? BigInt(e.gasUsed) : null,
		logs: e.logs ? e.logs.map((e) => Y(e)) : null,
		to: e.to ? e.to : null,
		transactionIndex: e.transactionIndex ? We(e.transactionIndex) : null,
		status: e.status ? Pa[e.status] : null,
		type: e.type ? Hr[e.type] || e.type : null
	};
	return e.blobGasPrice && (n.blobGasPrice = BigInt(e.blobGasPrice)), e.blobGasUsed && (n.blobGasUsed = BigInt(e.blobGasUsed)), n;
}
var Ia = /*#__PURE__*/ Lr("transactionReceipt", Fa), La = 256, Ra = La, za;
function Ba(e = 11) {
	if (!za || Ra + e > La * 2) {
		za = "", Ra = 0;
		for (let e = 0; e < La; e++) za += (256 + Math.random() * 256 | 0).toString(16).substring(1);
	}
	return za.substring(Ra, Ra++ + e);
}
// node_modules/viem/_esm/clients/createClient.js
function Va(e) {
	let { batch: t, chain: n, ccipRead: r, dataSuffix: i, key: a = "base", name: o = "Base Client", tokens: s, type: c = "base" } = e, l = e.experimental_blockTag ?? (typeof n?.experimental_preconfirmationTime == "number" ? "pending" : void 0), u = n?.blockTime ?? 12e3, d = Math.min(Math.max(Math.floor(u / 2), 500), 4e3), f = e.pollingInterval ?? d, p = e.cacheTime ?? Math.min(f, Math.floor(u / 2)), m = e.account ? S(e.account) : void 0, { config: h, request: g, value: _ } = e.transport({
		account: m,
		chain: n,
		pollingInterval: f
	});
	return Wa({
		account: m,
		batch: t,
		cacheTime: p,
		ccipRead: r,
		chain: n,
		dataSuffix: i,
		key: a,
		name: o,
		pollingInterval: f,
		request: g,
		tokens: s,
		transport: {
			...h,
			..._
		},
		type: c,
		uid: Ba(),
		...l ? { experimental_blockTag: l } : {}
	});
}
var Ha = /* @__PURE__ */ new WeakSet(), Ua = 0;
function Wa(e) {
	function t(r, i) {
		return (a) => {
			let o = a(r);
			for (let t in e) t !== "scope" && delete o[t];
			let s = {
				...r,
				...o
			};
			for (let e in o) {
				let t = r[e], n = o[e];
				Ga(t) && Ga(n) && (s[e] = {
					...t,
					...n
				});
			}
			let c = [...i, a], { scope: l } = s;
			return Object.assign(s, {
				extend: t(s, c),
				scope: typeof l == "function" && Ha.has(l) ? n(c) : l
			});
		};
	}
	function n(t) {
		let n = /* @__PURE__ */ new WeakMap(), r = (r = {}) => {
			let i = r.signal && n.get(r.signal);
			if (i) return i;
			let a = `scope.${Ua++}`, o = new AbortController(), { signal: s } = r;
			s?.aborted ? o.abort(s.reason) : s?.addEventListener("abort", () => o.abort(s.reason), { once: !0 });
			let c = (t, n) => e.request(t, {
				...n,
				signal: n?.signal ?? o.signal,
				uid: n?.uid ?? a
			}), l = t.reduce((e, t) => e.extend(t), Wa({
				...e,
				request: c,
				uid: a
			}));
			return s && n.set(s, l), l;
		};
		return Ha.add(r), r;
	}
	return Object.assign(e, {
		extend: t(e, []),
		scope: n([])
	});
}
function Ga(e) {
	if (typeof e != "object" || !e) return !1;
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null;
}
function Ka(e, t) {
	let n = (n = {}) => t(e, n);
	for (let r of [
		"call",
		"calls",
		"callWithPeriod",
		"estimateGas",
		"prepare",
		"prepareRecipient",
		"predict",
		"simulate"
	]) if (Object.hasOwn(t, r)) {
		let i = t[r];
		n[r] = (t = {}) => i.length === 1 ? i(t) : i(e, t);
	}
	for (let e of ["extractEvent", "extractEvents"]) Object.hasOwn(t, e) && (n[e] = t[e]);
	return n;
}
// node_modules/viem/_esm/utils/ens/errors.js
function qa(e) {
	if (!(e instanceof A)) return !1;
	let t = e.walk((e) => e instanceof Je);
	return t instanceof Je ? t.data?.errorName === "HttpError" || t.data?.errorName === "ResolverError" || t.data?.errorName === "ResolverNotContract" || t.data?.errorName === "ResolverNotFound" || t.data?.errorName === "ReverseAddressMismatch" || t.data?.errorName === "UnsupportedResolverProfile" : !1;
}
// node_modules/viem/_esm/utils/ens/encodedLabelToLabelhash.js
function Ja(e) {
	if (e.length !== 66 || e.indexOf("[") !== 0 || e.indexOf("]") !== 65) return null;
	let t = `0x${e.slice(1, 65)}`;
	return Pe(t) ? t : null;
}
// node_modules/viem/_esm/utils/ens/namehash.js
function Ya(e) {
	let t = (/* @__PURE__ */ new Uint8Array(32)).fill(0);
	if (!e) return z(t);
	let n = e.split(".");
	for (let e = n.length - 1; e >= 0; --e) {
		let r = Ja(n[e]), i = r ? Ie(r) : I(mt(n[e]), "bytes");
		t = I(Te([t, i]), "bytes");
	}
	return z(t);
}
// node_modules/viem/_esm/utils/ens/encodeLabelhash.js
function Xa(e) {
	return `[${e.slice(2)}]`;
}
// node_modules/viem/_esm/utils/ens/labelhash.js
function Za(e) {
	let t = (/* @__PURE__ */ new Uint8Array(32)).fill(0);
	return e ? Ja(e) || I(mt(e)) : z(t);
}
// node_modules/viem/_esm/utils/ens/packetToBytes.js
function Qa(e) {
	let t = e.replace(/^\.|\.$/gm, "");
	if (t.length === 0) return /* @__PURE__ */ new Uint8Array(1);
	let n = new Uint8Array(mt(t).byteLength + 2), r = 0, i = t.split(".");
	for (let e = 0; e < i.length; e++) {
		let t = mt(i[e]);
		t.byteLength > 255 && (t = mt(Xa(Za(i[e])))), n[r] = t.length, n.set(t, r + 1), r += t.length + 1;
	}
	return n.byteLength === r + 1 ? n : n.slice(0, r + 1);
}
// node_modules/viem/_esm/actions/ens/getEnsAddress.js
async function $a(e, t) {
	let { blockNumber: n, blockTag: r, coinType: i, name: a, gatewayUrls: o, strict: s } = t, { chain: c } = e, l = (() => {
		if (t.universalResolverAddress) return t.universalResolverAddress;
		if (!c) throw Error("client chain not configured. universalResolverAddress is required.");
		return nt({
			blockNumber: n,
			chain: c,
			contract: "ensUniversalResolver"
		});
	})(), u = c?.ensTlds;
	if (u && !u.some((e) => a.endsWith(e))) return null;
	let d = i == null ? [Ya(a)] : [Ya(a), BigInt(i)];
	try {
		let t = N({
			abi: Tt,
			functionName: "addr",
			args: d
		}), s = {
			address: l,
			abi: _e,
			functionName: "resolveWithGateways",
			args: [
				lt(Qa(a)),
				t,
				o ?? ["x-batch-gateway:true"]
			],
			blockNumber: n,
			blockTag: r
		}, c = await G(e, Q, "readContract")(s);
		if (c[0] === "0x") return null;
		let u = eo({
			coinType: i,
			data: c[0],
			args: d
		});
		return u === "0x" || bt(u) === "0x00" ? null : u;
	} catch (e) {
		if (s) throw e;
		if (qa(e)) return null;
		throw e;
	}
}
function eo({ coinType: e, data: t, args: n }) {
	try {
		return R({
			abi: Tt,
			args: n,
			functionName: "addr",
			data: t
		});
	} catch (n) {
		if (e == null) throw n;
		let r = bt(t), i = M(r), a = M(t);
		if ((e === 60n || e >= 2147483648n && e <= 4294967295n) && (a === 20 || a === 32) && i < 20) return ze(Et(r, { size: 20 }));
		if (i === 20) return ze(r);
		throw n;
	}
}
// node_modules/viem/node_modules/ox/_esm/core/Base64.js
var to = /*#__PURE__*/ new TextEncoder(), no = /*#__PURE__*/ new TextDecoder(), ro = /*#__PURE__*/ Object.fromEntries(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/").map((e, t) => [t, e.charCodeAt(0)])), io = {
	...Object.fromEntries(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/").map((e, t) => [e.charCodeAt(0), t])),
	61: 0,
	45: 62,
	95: 63
};
function ao(e, t = {}) {
	let { pad: n = !0, url: r = !1 } = t, i = new Uint8Array(Math.ceil(e.length / 3) * 4);
	for (let t = 0, n = 0; n < e.length; t += 4, n += 3) {
		let r = (e[n] << 16) + (e[n + 1] << 8) + (e[n + 2] | 0);
		i[t] = ro[r >> 18], i[t + 1] = ro[r >> 12 & 63], i[t + 2] = ro[r >> 6 & 63], i[t + 3] = ro[r & 63];
	}
	let a = e.length % 3, o = Math.floor(e.length / 3) * 4 + (a && a + 1), s = no.decode(new Uint8Array(i.buffer, 0, o));
	return n && a === 1 && (s += "=="), n && a === 2 && (s += "="), r && (s = s.replaceAll("+", "-").replaceAll("/", "_")), s;
}
function oo(e, t = {}) {
	return ao(ea(e), t);
}
function so(e) {
	let t = e.replace(/=+$/, ""), n = t.length, r = new Uint8Array(n + 3);
	to.encodeInto(t + "===", r);
	for (let e = 0, n = 0; e < t.length; e += 4, n += 3) {
		let t = (io[r[e]] << 18) + (io[r[e + 1]] << 12) + (io[r[e + 2]] << 6) + io[r[e + 3]];
		r[n] = t >> 16, r[n + 1] = t >> 8 & 255, r[n + 2] = t & 255;
	}
	let i = (n >> 2) * 3 + (n % 4 && n % 4 - 1);
	return new Uint8Array(r.buffer, 0, i);
}
function co(e) {
	return oa(so(e));
}
// node_modules/viem/_esm/errors/ens.js
var lo = class extends A {
	constructor({ data: e }) {
		super("Unable to extract image from metadata. The metadata may be malformed or invalid.", {
			metaMessages: [
				"- Metadata must be a JSON object with at least an `image`, `image_url` or `image_data` property.",
				"",
				`Provided data: ${JSON.stringify(e)}`
			],
			name: "EnsAvatarInvalidMetadataError"
		});
	}
}, uo = class extends A {
	constructor({ reason: e }) {
		super(`ENS NFT avatar URI is invalid. ${e}`, { name: "EnsAvatarInvalidNftUriError" });
	}
}, fo = class extends A {
	constructor({ uri: e }) {
		super(`Unable to resolve ENS avatar URI "${e}". The URI may be malformed, invalid, or does not respond with a valid image.`, { name: "EnsAvatarUriResolutionError" });
	}
}, po = class extends A {
	constructor({ namespace: e }) {
		super(`ENS NFT avatar namespace "${e}" is not supported. Must be "erc721" or "erc1155".`, { name: "EnsAvatarUnsupportedNamespaceError" });
	}
}, mo = /(?<protocol>https?:\/\/[^/]*|ipfs:\/|ipns:\/|ar:\/)?(?<root>\/)?(?<subpath>ipfs\/|ipns\/)?(?<target>[\w\-.]+)(?<subtarget>\/.*)?/, ho = /^(Qm[1-9A-HJ-NP-Za-km-z]{44,}|b[A-Za-z2-7]{58,}|B[A-Z2-7]{58,}|z[1-9A-HJ-NP-Za-km-z]{48,}|F[0-9A-F]{50,})(\/(?<target>[\w\-.]+))?(?<subtarget>\/.*)?$/, go = /^data:([a-zA-Z\-/+]*);base64,([^"].*)/, _o = /^data:([a-zA-Z\-/+]*)?(;[a-zA-Z0-9].*?)?(,)/, vo = 1e4, yo = 0xa00000;
async function bo(e, { timeout: t = vo } = {}) {
	try {
		let n = await ht(({ signal: t }) => fetch(e, {
			method: "HEAD",
			...t ? { signal: t } : {}
		}), {
			errorInstance: new He({
				body: {},
				url: e
			}),
			signal: !0,
			timeout: t
		});
		return n.status === 200 && n.headers.get("content-type")?.startsWith("image/");
	} catch (t) {
		return t instanceof He || typeof t == "object" && t.response !== void 0 || !Object.hasOwn(globalThis, "Image") ? !1 : new Promise((t) => {
			let n = new Image();
			n.onload = () => {
				t(!0);
			}, n.onerror = () => {
				t(!1);
			}, n.src = e;
		});
	}
}
function xo(e, t) {
	return e ? e.endsWith("/") ? e.slice(0, -1) : e : t;
}
function So({ uri: e, gatewayUrls: t }) {
	let n = go.test(e);
	if (n) return {
		uri: e,
		isOnChain: !0,
		isEncoded: n
	};
	let r = xo(t?.ipfs, "https://ipfs.io"), i = xo(t?.arweave, "https://arweave.net"), { protocol: a, subpath: o, target: s, subtarget: c = "" } = e.match(mo)?.groups || {}, l = a === "ipns:/" || o === "ipns/", u = a === "ipfs:/" || o === "ipfs/" || ho.test(e);
	if (e.startsWith("http") && !l && !u) {
		let n = e;
		return t?.arweave && (n = e.replace(/https:\/\/arweave.net/g, i)), {
			uri: n,
			isOnChain: !1,
			isEncoded: !1
		};
	}
	if ((l || u) && s) return {
		uri: `${r}/${l ? "ipns" : "ipfs"}/${s}${c}`,
		isOnChain: !1,
		isEncoded: !1
	};
	if (a === "ar:/" && s) return {
		uri: `${i}/${s}${c || ""}`,
		isOnChain: !1,
		isEncoded: !1
	};
	let d = e.replace(_o, "");
	if (d.startsWith("<svg") && (d = `data:image/svg+xml;base64,${oo(d)}`), d.startsWith("data:") || d.startsWith("{")) return {
		uri: d,
		isOnChain: !0,
		isEncoded: !1
	};
	throw new fo({ uri: e });
}
function Co(e) {
	if (typeof e != "object" || !("image" in e) && !("image_url" in e) && !("image_data" in e)) throw new lo({ data: e });
	return e.image || e.image_url || e.image_data;
}
async function wo({ gatewayUrls: e, timeout: t = vo, uri: n }) {
	try {
		let r = await ht(async ({ signal: e }) => {
			let t = await fetch(n, e ? { signal: e } : {});
			return dt(t, { maxResponseBodySize: yo });
		}, {
			errorInstance: new He({
				body: {},
				url: n
			}),
			signal: !0,
			timeout: t
		});
		return await To({
			gatewayUrls: e,
			uri: Co(JSON.parse(r))
		});
	} catch {
		throw new fo({ uri: n });
	}
}
async function To({ gatewayUrls: e, uri: t }) {
	let { uri: n, isOnChain: r } = So({
		uri: t,
		gatewayUrls: e
	});
	if (r || await bo(n)) return n;
	throw new fo({ uri: t });
}
function Eo(e) {
	let t = e;
	t.startsWith("did:nft:") && (t = t.replace("did:nft:", "").replace(/_/g, "/"));
	let [n, r, i] = t.split("/"), [a, o] = n.split(":"), [s, c] = r.split(":");
	if (!a || a.toLowerCase() !== "eip155") throw new uo({ reason: "Only EIP-155 supported" });
	if (!o) throw new uo({ reason: "Chain ID not found" });
	if (!c) throw new uo({ reason: "Contract address not found" });
	if (!i) throw new uo({ reason: "Token ID not found" });
	if (!s) throw new uo({ reason: "ERC namespace not found" });
	return {
		chainID: Number.parseInt(o, 10),
		namespace: s.toLowerCase(),
		contractAddress: c,
		tokenID: i
	};
}
async function Do(e, { nft: t }) {
	if (t.namespace === "erc721") return Q(e, {
		address: t.contractAddress,
		abi: [{
			name: "tokenURI",
			type: "function",
			stateMutability: "view",
			inputs: [{
				name: "tokenId",
				type: "uint256"
			}],
			outputs: [{
				name: "",
				type: "string"
			}]
		}],
		functionName: "tokenURI",
		args: [BigInt(t.tokenID)]
	});
	if (t.namespace === "erc1155") return Q(e, {
		address: t.contractAddress,
		abi: [{
			name: "uri",
			type: "function",
			stateMutability: "view",
			inputs: [{
				name: "_id",
				type: "uint256"
			}],
			outputs: [{
				name: "",
				type: "string"
			}]
		}],
		functionName: "uri",
		args: [BigInt(t.tokenID)]
	});
	throw new po({ namespace: t.namespace });
}
function Oo({ nft: e, uri: t }) {
	let n = e.namespace === "erc1155" ? P(BigInt(e.tokenID), { size: 32 }).slice(2) : e.tokenID;
	return t.replace(/(?:0x)?{id}/, n);
}
// node_modules/viem/_esm/utils/ens/avatar/parseAvatarRecord.js
async function ko(e, { gatewayUrls: t, record: n }) {
	return /eip155:/i.test(n) ? Ao(e, {
		gatewayUrls: t,
		record: n
	}) : To({
		uri: n,
		gatewayUrls: t
	});
}
async function Ao(e, { gatewayUrls: t, record: n }) {
	let r = Eo(n), { uri: i, isOnChain: a, isEncoded: o } = So({
		uri: await Do(e, { nft: r }),
		gatewayUrls: t
	});
	if (a && (i.includes("data:application/json;base64,") || i.startsWith("{"))) {
		let e = o ? co(i.replace("data:application/json;base64,", "").replace(/\s/g, "")) : i;
		return To({
			uri: Co(JSON.parse(e)),
			gatewayUrls: t
		});
	}
	return wo({
		gatewayUrls: t,
		uri: Oo({
			nft: r,
			uri: i
		})
	});
}
// node_modules/viem/_esm/actions/ens/getEnsText.js
async function jo(e, t) {
	let { blockNumber: n, blockTag: r, key: i, name: a, gatewayUrls: o, strict: s } = t, { chain: c } = e, l = (() => {
		if (t.universalResolverAddress) return t.universalResolverAddress;
		if (!c) throw Error("client chain not configured. universalResolverAddress is required.");
		return nt({
			blockNumber: n,
			chain: c,
			contract: "ensUniversalResolver"
		});
	})(), u = c?.ensTlds;
	if (u && !u.some((e) => a.endsWith(e))) return null;
	try {
		let t = {
			address: l,
			abi: _e,
			args: [
				lt(Qa(a)),
				N({
					abi: xt,
					functionName: "text",
					args: [Ya(a), i]
				}),
				o ?? ["x-batch-gateway:true"]
			],
			functionName: "resolveWithGateways",
			blockNumber: n,
			blockTag: r
		}, s = await G(e, Q, "readContract")(t);
		if (s[0] === "0x") return null;
		let c = R({
			abi: xt,
			functionName: "text",
			data: s[0]
		});
		return c === "" ? null : c;
	} catch (e) {
		if (s) throw e;
		if (qa(e)) return null;
		throw e;
	}
}
// node_modules/viem/_esm/actions/ens/getEnsAvatar.js
async function Mo(e, { blockNumber: t, blockTag: n, assetGatewayUrls: r, name: i, gatewayUrls: a, strict: o, universalResolverAddress: s }) {
	let c = await G(e, jo, "getEnsText")({
		blockNumber: t,
		blockTag: n,
		key: "avatar",
		name: i,
		universalResolverAddress: s,
		gatewayUrls: a,
		strict: o
	});
	if (!c) return null;
	try {
		return await ko(e, {
			record: c,
			gatewayUrls: r
		});
	} catch {
		return null;
	}
}
// node_modules/viem/_esm/actions/ens/getEnsName.js
async function No(e, t) {
	let { address: n, blockNumber: r, blockTag: i, coinType: a = 60n, gatewayUrls: o, strict: s } = t, { chain: c } = e, l = (() => {
		if (t.universalResolverAddress) return t.universalResolverAddress;
		if (!c) throw Error("client chain not configured. universalResolverAddress is required.");
		return nt({
			blockNumber: r,
			chain: c,
			contract: "ensUniversalResolver"
		});
	})();
	try {
		let t = {
			address: l,
			abi: h,
			args: [
				n,
				a,
				o ?? ["x-batch-gateway:true"]
			],
			functionName: "reverseWithGateways",
			blockNumber: r,
			blockTag: i
		}, [s] = await G(e, Q, "readContract")(t);
		return s || null;
	} catch (e) {
		if (s) throw e;
		if (qa(e)) return null;
		throw e;
	}
}
// node_modules/viem/_esm/actions/ens/getEnsResolver.js
async function Po(e, t) {
	let { blockNumber: n, blockTag: r, name: i } = t, { chain: a } = e, o = (() => {
		if (t.universalResolverAddress) return t.universalResolverAddress;
		if (!a) throw Error("client chain not configured. universalResolverAddress is required.");
		return nt({
			blockNumber: n,
			chain: a,
			contract: "ensUniversalResolver"
		});
	})(), s = a?.ensTlds;
	if (s && !s.some((e) => i.endsWith(e))) throw Error(`${i} is not a valid ENS TLD (${s?.join(", ")}) for chain "${a.name}" (id: ${a.id}).`);
	let [c] = await G(e, Q, "readContract")({
		address: o,
		abi: [{
			inputs: [{ type: "bytes" }],
			name: "findResolver",
			outputs: [
				{ type: "address" },
				{ type: "bytes32" },
				{ type: "uint256" }
			],
			stateMutability: "view",
			type: "function"
		}],
		functionName: "findResolver",
		args: [lt(Qa(i))],
		blockNumber: n,
		blockTag: r
	});
	return c;
}
// node_modules/viem/_esm/actions/public/createAccessList.js
async function Fo(e, n) {
	let { account: r = e.account, blockNumber: i, blockTag: a = "latest", blobs: o, data: s, gas: c, gasPrice: l, maxFeePerBlobGas: u, maxFeePerGas: d, maxPriorityFeePerGas: f, to: p, value: m, ...h } = n, g = r ? S(r) : void 0;
	try {
		t(n);
		let r = (typeof i == "bigint" ? P(i) : void 0) || a, _ = e.chain?.formatters?.transactionRequest?.format, v = (_ || ot)({
			...pt(h, { format: _ }),
			account: g,
			blobs: o,
			data: s,
			gas: c,
			gasPrice: l,
			maxFeePerBlobGas: u,
			maxFeePerGas: d,
			maxPriorityFeePerGas: f,
			to: p,
			value: m
		}, "createAccessList"), y = await e.request({
			method: "eth_createAccessList",
			params: [v, r]
		});
		if (y.error) throw new A(y.error, { details: y.error });
		return {
			accessList: y.accessList,
			gasUsed: BigInt(y.gasUsed)
		};
	} catch (t) {
		throw ct(t, {
			...n,
			account: g,
			chain: e.chain
		});
	}
}
// node_modules/viem/_esm/actions/public/createBlockFilter.js
async function Io(e) {
	let t = Hn(e, { method: "eth_newBlockFilter" }), n = await e.request({ method: "eth_newBlockFilter" });
	return {
		id: n,
		request: t(n),
		type: "block"
	};
}
// node_modules/viem/_esm/actions/public/createEventFilter.js
async function Lo(e, { address: t, args: n, event: r, events: i, fromBlock: a, strict: o, toBlock: s } = {}) {
	let c = i ?? (r ? [r] : void 0), l = Hn(e, { method: "eth_newFilter" }), u = Ri({
		args: n,
		event: r,
		events: i
	}), d = await e.request({
		method: "eth_newFilter",
		params: [{
			address: t,
			fromBlock: typeof a == "bigint" ? P(a) : a,
			toBlock: typeof s == "bigint" ? P(s) : s,
			...u.length ? { topics: u } : {}
		}]
	});
	return {
		abi: c,
		args: n,
		eventName: r ? r.name : void 0,
		fromBlock: a,
		id: d,
		request: l(d),
		strict: !!o,
		toBlock: s,
		type: "event"
	};
}
// node_modules/viem/_esm/actions/public/createPendingTransactionFilter.js
async function Ro(e) {
	let t = Hn(e, { method: "eth_newPendingTransactionFilter" }), n = await e.request({ method: "eth_newPendingTransactionFilter" });
	return {
		id: n,
		request: t(n),
		type: "transaction"
	};
}
// node_modules/viem/_esm/actions/public/getBalance.js
async function zo(e, { address: t, blockHash: n, blockNumber: r, blockTag: i = e.experimental_blockTag ?? "latest", requireCanonical: a }) {
	let o = ue({
		blockHash: n,
		blockNumber: r,
		blockTag: i,
		requireCanonical: a
	});
	if (e.batch?.multicall && e.chain?.contracts?.multicall3) {
		let o = e.chain.contracts.multicall3.address, s = N({
			abi: l,
			functionName: "getEthBalance",
			args: [t]
		}), { data: c } = await G(e, et, "call")({
			to: o,
			data: s,
			blockHash: n,
			blockNumber: r,
			blockTag: i,
			requireCanonical: a
		});
		return R({
			abi: l,
			functionName: "getEthBalance",
			args: [t],
			data: c || "0x"
		});
	}
	let s = await e.request({
		method: "eth_getBalance",
		params: [t, o]
	});
	return BigInt(s);
}
// node_modules/viem/_esm/actions/public/getBlobBaseFee.js
async function Bo(e) {
	let t = await e.request({ method: "eth_blobBaseFee" });
	return BigInt(t);
}
// node_modules/viem/_esm/actions/public/getBlockReceipts.js
async function Vo(e, { blockHash: t, blockNumber: n, blockTag: r = e.experimental_blockTag ?? "latest" } = {}) {
	let i = n === void 0 ? void 0 : P(n), a = await e.request({
		method: "eth_getBlockReceipts",
		params: [t || i || r]
	}, { dedupe: !!(t || i) });
	if (!a) throw new Vr({
		blockHash: t,
		blockNumber: n
	});
	let o = e.chain?.formatters?.transactionReceipt?.format || Fa;
	return a.map((e) => o(e, "getBlockReceipts"));
}
// node_modules/viem/_esm/actions/public/getBlockTransactionCount.js
async function Ho(e, { blockHash: t, blockNumber: n, blockTag: r = "latest" } = {}) {
	let i = n === void 0 ? void 0 : P(n), a;
	return a = t ? await e.request({
		method: "eth_getBlockTransactionCountByHash",
		params: [t]
	}, { dedupe: !0 }) : await e.request({
		method: "eth_getBlockTransactionCountByNumber",
		params: [i || r]
	}, { dedupe: !!i }), We(a);
}
// node_modules/viem/_esm/actions/public/getCode.js
async function Uo(e, { address: t, blockHash: n, blockNumber: r, blockTag: i = "latest", requireCanonical: a }) {
	let o = ue({
		blockHash: n,
		blockNumber: r,
		blockTag: i,
		requireCanonical: a
	}), s = await e.request({
		method: "eth_getCode",
		params: [t, o]
	}, { dedupe: typeof r == "bigint" || n !== void 0 });
	if (s !== "0x") return s;
}
// node_modules/viem/_esm/actions/public/getDelegation.js
async function Wo(e, { address: t, blockNumber: n, blockTag: r = "latest" }) {
	let i = await G(e, Uo, "getCode")({
		address: t,
		...n === void 0 ? { blockTag: r } : { blockNumber: n }
	});
	if (i && M(i) === 23 && i.startsWith("0xef0100")) return ze(we(i, 3, 23));
}
// node_modules/viem/_esm/errors/eip712.js
var Go = class extends A {
	constructor({ address: e }) {
		super(`No EIP-712 domain found on contract "${e}".`, {
			metaMessages: [
				"Ensure that:",
				`- The contract is deployed at the address "${e}".`,
				"- `eip712Domain()` function exists on the contract.",
				"- `eip712Domain()` function matches signature to ERC-5267 specification."
			],
			name: "Eip712DomainNotFoundError"
		});
	}
};
// node_modules/viem/_esm/actions/public/getEip712Domain.js
async function Ko(e, t) {
	let { address: n, factory: r, factoryData: i } = t;
	try {
		let [t, a, o, s, c, l, u] = await G(e, Q, "readContract")({
			abi: qo,
			address: n,
			functionName: "eip712Domain",
			factory: r,
			factoryData: i
		});
		return {
			domain: {
				name: a,
				version: o,
				chainId: Number(s),
				verifyingContract: c,
				salt: l
			},
			extensions: u,
			fields: t
		};
	} catch (e) {
		let t = e;
		throw t.name === "ContractFunctionExecutionError" && t.cause.name === "ContractFunctionZeroDataError" ? new Go({ address: n }) : t;
	}
}
var qo = [{
	inputs: [],
	name: "eip712Domain",
	outputs: [
		{
			name: "fields",
			type: "bytes1"
		},
		{
			name: "name",
			type: "string"
		},
		{
			name: "version",
			type: "string"
		},
		{
			name: "chainId",
			type: "uint256"
		},
		{
			name: "verifyingContract",
			type: "address"
		},
		{
			name: "salt",
			type: "bytes32"
		},
		{
			name: "extensions",
			type: "uint256[]"
		}
	],
	stateMutability: "view",
	type: "function"
}];
// node_modules/viem/_esm/utils/formatters/feeHistory.js
function Jo(e) {
	let { baseFeePerBlobGas: t, blobGasUsedRatio: n } = e;
	return {
		...t && { baseFeePerBlobGas: t.map((e) => BigInt(e)) },
		baseFeePerGas: e.baseFeePerGas.map((e) => BigInt(e)),
		...n && { blobGasUsedRatio: n },
		gasUsedRatio: e.gasUsedRatio,
		oldestBlock: BigInt(e.oldestBlock),
		reward: e.reward?.map((e) => e.map((e) => BigInt(e)))
	};
}
// node_modules/viem/_esm/actions/public/getFeeHistory.js
async function Yo(e, { blockCount: t, blockNumber: n, blockTag: r = "latest", rewardPercentiles: i }) {
	let a = typeof n == "bigint" ? P(n) : void 0;
	return Jo(await e.request({
		method: "eth_feeHistory",
		params: [
			P(t),
			a || r,
			i
		]
	}, { dedupe: !!a }));
}
// node_modules/viem/_esm/actions/public/getFilterLogs.js
async function Xo(e, { filter: t }) {
	let n = t.strict ?? !1, r = (await t.request({
		method: "eth_getFilterLogs",
		params: [t.id]
	})).map((e) => Y(e));
	return t.abi ? Ii({
		abi: t.abi,
		eventName: t.eventName,
		logs: r,
		strict: n
	}) : r;
}
// node_modules/viem/_esm/utils/authorization/verifyAuthorization.js
async function Zo({ address: e, authorization: t, signature: n }) {
	let r = await (async () => {
		try {
			return await Pr({
				authorization: t,
				signature: n
			});
		} catch (e) {
			if (e instanceof ye) return;
			throw e;
		}
	})();
	return r ? E(ze(e), r) : !1;
}
// node_modules/viem/_esm/utils/promise/withDedupe.js
var Qo = /*#__PURE__*/ new ft(8192);
function $o(e, { enabled: t = !0, id: n }) {
	if (!t || !n) return e();
	let r = Qo.get(n);
	if (r) return r;
	let i = e().finally(() => Qo.delete(n));
	return Qo.set(n, i), i;
}
// node_modules/viem/_esm/utils/buildRequest.js
function es(e, t = {}) {
	return async (n, r = {}) => {
		let { dedupe: i = !1, methods: a, retryDelay: o = 150, retryCount: s = 3, signal: c, uid: l } = {
			...t,
			...r
		}, { method: u } = n;
		if (a?.exclude?.includes(u) || a?.include && !a.include.includes(u)) throw new er(/* @__PURE__ */ Error("method not supported"), { method: u });
		if (c?.aborted) throw B(c);
		return $o(() => Na(async () => {
			try {
				return await e(n, c ? { signal: c } : void 0);
			} catch (e) {
				if (c?.aborted) throw B(c);
				if (Fe(e)) throw e;
				let t = e;
				switch (t.code) {
					case Gn.code: throw new Gn(t);
					case Kn.code: throw new Kn(t);
					case qn.code: throw new qn(t, { method: n.method });
					case Jn.code: throw new Jn(t);
					case Yn.code: throw new Yn(t);
					case Xn.code: throw new Xn(t);
					case Zn.code: throw new Zn(t);
					case Qn.code: throw new Qn(t);
					case $n.code: throw new $n(t);
					case er.code: throw new er(t, { method: n.method });
					case tr.code: throw new tr(t);
					case nr.code: throw new nr(t);
					case rr.code: throw new rr(t);
					case ir.code: throw new ir(t);
					case ar.code: throw new ar(t);
					case or.code: throw new or(t);
					case sr.code: throw new sr(t);
					case cr.code: throw new cr(t);
					case lr.code: throw new lr(t);
					case ur.code: throw new ur(t);
					case dr.code: throw new dr(t);
					case fr.code: throw new fr(t);
					case pr.code: throw new pr(t);
					case mr.code: throw new mr(t);
					case hr.code: throw new hr(t);
					case 5e3: throw new rr(t);
					case gr.code: throw new gr(t);
					default: throw e instanceof A ? e : new _r(t);
				}
			}
		}, {
			delay: ({ count: e, error: t }) => {
				let n = ns(t)?.headers?.get("Retry-After");
				if (n) {
					let e = Number.parseInt(n, 10);
					if (!Number.isNaN(e)) return e * 1e3;
					let t = Date.parse(n) - Date.now();
					if (t > 0) return t;
				}
				return ~~(1 << e) * o;
			},
			retryCount: s,
			signal: c,
			shouldRetry: ({ error: e }) => ts(e)
		}), {
			enabled: i,
			id: i ? rs(`${l}.${T(n)}`) : void 0
		});
	};
}
function ts(e) {
	if (Fe(e)) return !1;
	let t = ns(e)?.status;
	if ("code" in e && typeof e.code == "number") {
		if (e.code === -1 || e.code === tr.code || e.code === Yn.code || e.code === 429 || e.code === -32007) return !0;
		if (e.code === qn.code || e.code === er.code || !t) return !1;
	}
	return !t || t === 403 || t === 408 || t === 413 || t === 429 || t === 500 || t === 502 || t === 503 || t === 504;
}
function ns(e) {
	if (e instanceof A) return e.walk((e) => e instanceof tt || e instanceof F);
}
function rs(e, t = 0) {
	let n = 0xdeadbeef ^ t, r = 0x41c6ce57 ^ t;
	for (let t = 0; t < e.length; t++) {
		let i = e.charCodeAt(t);
		n = Math.imul(n ^ i, 0x9e3779b1), r = Math.imul(r ^ i, 0x5f356495);
	}
	return n = Math.imul(n ^ n >>> 16, 0x85ebca6b), n ^= Math.imul(r ^ r >>> 16, 0xc2b2ae35), r = Math.imul(r ^ r >>> 16, 0x85ebca6b), r ^= Math.imul(n ^ n >>> 16, 0xc2b2ae35), (4294967296 * (2097151 & r) + (n >>> 0)).toString(36);
}
// node_modules/viem/_esm/utils/chain/defineChain.js
function is(e) {
	let t = {
		formatters: void 0,
		fees: void 0,
		serializers: void 0,
		...e
	};
	function n(e) {
		return (t) => {
			let r = typeof t == "function" ? t(e) : t, i = {
				...e,
				...r
			};
			return Object.assign(i, { extend: n(i) });
		};
	}
	return Object.assign(t, { extend: n(t) });
}
// node_modules/viem/_esm/utils/rpc/id.js
function as() {
	return {
		current: 0,
		take() {
			return this.current++;
		},
		reset() {
			this.current = 0;
		}
	};
}
var os = /*#__PURE__*/ as(), ss = 0xa00000, cs = /*#__PURE__*/ Error("timed out");
function ls(e, t = {}) {
	let { url: n, headers: r } = fs(e);
	return { async request(e) {
		let { body: i, fetchFn: a = t.fetchFn ?? fetch, maxResponseBodySize: o = t.maxResponseBodySize ?? ss, onRequest: s = t.onRequest, onResponse: c = t.onResponse, timeout: l = t.timeout ?? 1e4 } = e, u = {
			...t.fetchOptions ?? {},
			...e.fetchOptions ?? {}
		}, { headers: d, method: f, signal: p } = u;
		try {
			let { response: e, responseBody: t } = await ht(async ({ signal: e }) => {
				let { signal: t, cleanup: m } = it([p, l > 0 ? e : null]);
				try {
					let e = {};
					for (let t of [
						r,
						{ "Content-Type": "application/json" },
						d
					]) new Headers(t).forEach((t, n) => {
						e[n] = t;
					});
					let l = {
						...u,
						body: T(Array.isArray(i) ? i.map((e) => ({
							jsonrpc: "2.0",
							id: e.id ?? os.take(),
							...e
						})) : {
							jsonrpc: "2.0",
							id: i.id ?? os.take(),
							...i
						}),
						headers: e,
						method: f || "POST",
						signal: t
					}, p = (s && await s(new Request(n, l), l)) ?? {
						...l,
						url: n
					}, m = await a(p.url ?? n, p);
					return c && await c(m), {
						response: m,
						responseBody: await dt(m, { maxResponseBodySize: o })
					};
				} finally {
					m();
				}
			}, {
				errorInstance: cs,
				timeout: l,
				signal: !0
			}), m;
			if (e.headers.get("Content-Type")?.startsWith("application/json")) m = JSON.parse(t);
			else {
				m = t;
				try {
					m = JSON.parse(m || "{}");
				} catch (t) {
					if (e.ok) throw t;
					m = { error: m };
				}
			}
			let h = Array.isArray(i) && Array.isArray(m) && m.length === 1 ? m[0] : m;
			if (!e.ok) throw us(h) ? new F({
				body: i,
				error: h.error,
				headers: e.headers,
				status: e.status,
				url: n
			}) : new tt({
				body: i,
				details: T(m.error) || e.statusText,
				headers: e.headers,
				status: e.status,
				url: n
			});
			if (!Array.isArray(i) || !i.length) {
				if (!ds(m)) throw Error("Invalid JSON-RPC response: expected an object with a result or error.");
				return m;
			}
			if (Array.isArray(m) && m.length >= i.length) return m;
			if (!us(h)) throw Error(`Expected ${i.length} responses to batch request.`);
			return i.map(({ id: e }) => ({
				...h,
				id: e ?? h.id
			}));
		} catch (e) {
			throw p?.aborted ? B(p) : e === cs ? new He({
				body: i,
				url: n
			}) : Fe(e) || e instanceof tt || e instanceof vt || e instanceof F || e instanceof He ? e : new tt({
				body: i,
				cause: e,
				url: n
			});
		}
	} };
}
function us(e) {
	return typeof e?.error?.code == "number" && typeof e?.error?.message == "string";
}
function ds(e) {
	return typeof e == "object" && !!e && ("result" in e || "error" in e);
}
function fs(e) {
	try {
		let t = new URL(e), n = (() => {
			if (t.username) {
				let e = `${decodeURIComponent(t.username)}:${decodeURIComponent(t.password)}`;
				return t.username = "", t.password = "", {
					url: t.toString(),
					headers: { Authorization: `Basic ${btoa(e)}` }
				};
			}
		})();
		return {
			url: t.toString(),
			...n
		};
	} catch {
		return { url: e };
	}
}
// node_modules/viem/_esm/constants/strings.js
var ps = "Ethereum Signed Message:\n";
// node_modules/viem/_esm/utils/signature/toPrefixedMessage.js
function ms(e) {
	let t = typeof e == "string" ? Ve(e) : typeof e.raw == "string" ? e.raw.length % 2 ? `0x0${e.raw.slice(2)}` : e.raw : z(e.raw), n = Ve(`${ps}${M(t)}`);
	return Te([n, t]);
}
// node_modules/viem/_esm/utils/signature/hashMessage.js
function hs(e, t) {
	return I(ms(e), t);
}
// node_modules/viem/_esm/errors/typedData.js
var gs = class extends A {
	constructor({ domain: e }) {
		super(`Invalid domain "${T(e)}".`, {
			metaMessages: ["Must be a valid EIP-712 domain."],
			name: "InvalidDomainError"
		});
	}
}, _s = class extends A {
	constructor({ primaryType: e, types: t }) {
		super(`Invalid primary type \`${e}\` must be one of \`${JSON.stringify(Object.keys(t))}\`.`, {
			docsPath: "/api/glossary/Errors#typeddatainvalidprimarytypeerror",
			metaMessages: ["Check that the primary type is a key in `types`."],
			name: "InvalidPrimaryTypeError"
		});
	}
}, vs = class extends A {
	constructor({ type: e }) {
		super(`Struct type "${e}" is invalid.`, {
			metaMessages: ["Struct type must contain only letters, digits, \"_\", \"$\" and \":\", and must not be a Solidity type."],
			name: "InvalidStructTypeError"
		});
	}
}, ys = class extends A {
	constructor({ type: e }) {
		let t = /^u?int(\[[0-9]*\])*$/.test(e);
		super(`Type "${e}" is not a valid EIP-712 type.`, {
			metaMessages: t ? [`Use "${e.replace(/^(u?int)/, "$&256")}" instead.`] : void 0,
			name: "InvalidTypedDataTypeError"
		});
	}
};
// node_modules/viem/_esm/utils/typedData.js
function bs(e) {
	let { domain: t, message: n, primaryType: r, types: i } = e, a = (e, t) => {
		for (let n of e) {
			let { name: e, type: r } = n, s = t[e], c = r.match(De);
			if (c && (typeof s == "number" || typeof s == "bigint")) {
				let [e, t, n] = c;
				P(s, {
					signed: t === "int",
					size: Number.parseInt(n, 10) / 8
				});
			}
			if (r === "address" && typeof s == "string" && !de(s)) throw new gt({ address: s });
			let l = r.match(D);
			if (l) {
				let [e, t] = l;
				if (t && M(s) !== Number.parseInt(t, 10)) throw new ae({
					expectedSize: Number.parseInt(t, 10),
					givenSize: M(s)
				});
			}
			Object.hasOwn(i, r) && a(i[r], s), r.endsWith("]") && o(r, s);
		}
	}, o = (e, t) => {
		if (!Array.isArray(t)) return;
		let n = e.slice(0, e.lastIndexOf("[")), r = e.slice(e.lastIndexOf("[") + 1, -1);
		if (r && t.length !== Number.parseInt(r, 10)) throw new u({
			expectedLength: Number.parseInt(r, 10),
			givenLength: t.length,
			type: e
		});
		for (let e of t) n.endsWith("]") ? o(n, e) : Object.hasOwn(i, n) && e && a(i[n], e);
	};
	for (let e of Object.keys(i)) ws(e);
	for (let e of Object.values(i)) for (let t of e ?? []) Ss(t.type, i);
	if (i.EIP712Domain && t) {
		if (typeof t != "object") throw new gs({ domain: t });
		a(i.EIP712Domain, t);
	}
	if (r !== "EIP712Domain") {
		if (i[r]) a(i[r], n);
		else throw new _s({
			primaryType: r,
			types: i
		});
	}
}
function xs({ domain: e }) {
	return [
		e?.name != null && {
			name: "name",
			type: "string"
		},
		e?.version != null && {
			name: "version",
			type: "string"
		},
		e?.chainId != null && {
			name: "chainId",
			type: "uint256"
		},
		e?.verifyingContract != null && {
			name: "verifyingContract",
			type: "address"
		},
		e?.salt != null && {
			name: "salt",
			type: "bytes32"
		}
	].filter(Boolean);
}
function Ss(e, t) {
	let n = e.replace(/(\[[0-9]*\])+$/, "");
	if (n === "int" || n === "uint" || !Object.hasOwn(t, n) && !Cs(n)) throw new ys({ type: e });
}
function Cs(e) {
	return e === "address" || e === "bool" || e === "string" || D.test(e) || De.test(e);
}
function ws(e) {
	if (!/^[A-Za-z0-9_$:]+$/.test(e) || e === "address" || e === "bool" || e === "string" || /^(u?int|bytes)[0-9]*$/.test(e)) throw new vs({ type: e });
}
// node_modules/viem/_esm/utils/signature/hashTypedData.js
function Ts(e) {
	let { domain: t = {}, message: n, primaryType: r } = e, i = {
		EIP712Domain: xs({ domain: t }),
		...e.types
	};
	bs({
		domain: t,
		message: n,
		primaryType: r,
		types: i
	});
	let a = ["0x1901"];
	return t && a.push(Es({
		domain: t,
		types: i
	})), r !== "EIP712Domain" && a.push(Ds({
		data: n,
		primaryType: r,
		types: i
	})), I(Te(a));
}
function Es({ domain: e, types: t }) {
	return Ds({
		data: e,
		primaryType: "EIP712Domain",
		types: t
	});
}
function Ds({ data: e, primaryType: t, types: n }) {
	let r = Os({
		data: e,
		primaryType: t,
		typeHashes: /* @__PURE__ */ new Map(),
		types: n
	});
	return I(r);
}
function Os({ data: e, primaryType: t, typeHashes: n, types: r }) {
	let i = [{ type: "bytes32" }], a = [n.get(t) ?? (() => {
		let e = ks({
			primaryType: t,
			types: r
		});
		return n.set(t, e), e;
	})()];
	for (let o of r[t]) {
		let [t, s] = Ms({
			typeHashes: n,
			types: r,
			name: o.name,
			type: o.type,
			value: e[o.name]
		});
		i.push(t), a.push(s);
	}
	return O(i, a);
}
function ks({ primaryType: e, types: t }) {
	let n = lt(As({
		primaryType: e,
		types: t
	}));
	return I(n);
}
function As({ primaryType: e, types: t }) {
	let n = "", r = js({
		primaryType: e,
		types: t
	});
	r.delete(e);
	let i = [e, ...Array.from(r).sort()];
	for (let e of i) n += `${e}(${t[e].map(({ name: e, type: t }) => `${t} ${e}`).join(",")})`;
	return n;
}
function js({ primaryType: e, types: t }, n = /* @__PURE__ */ new Set()) {
	let r = e.replace(/(\[[0-9]*\])+$/, "");
	if (n.has(r) || t[r] === void 0) return n;
	n.add(r);
	for (let e of t[r]) js({
		primaryType: e.type,
		types: t
	}, n);
	return n;
}
function Ms({ typeHashes: e, types: t, name: n, type: r, value: i }) {
	if (t[r] !== void 0) return [{ type: "bytes32" }, I(Os({
		data: i,
		primaryType: r,
		typeHashes: e,
		types: t
	}))];
	if (r === "bytes") return [{ type: "bytes32" }, I(i)];
	if (r === "string") return [{ type: "bytes32" }, I(lt(i))];
	if (r.lastIndexOf("]") === r.length - 1) {
		let a = r.slice(0, r.lastIndexOf("[")), o = i.map((r) => Ms({
			name: n,
			type: a,
			typeHashes: e,
			types: t,
			value: r
		}));
		return [{ type: "bytes32" }, I(O(o.map(([e]) => e), o.map(([, e]) => e)))];
	}
	return [{ type: r }, i];
}
// node_modules/viem/node_modules/ox/_esm/core/internal/lru.js
var Ns = class extends Map {
	constructor(e) {
		super(), Object.defineProperty(this, "maxSize", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), this.maxSize = e;
	}
	get(e) {
		let t = super.get(e);
		return super.has(e) && t !== void 0 && (this.delete(e), super.set(e, t)), t;
	}
	set(e, t) {
		if (super.set(e, t), this.maxSize && this.size > this.maxSize) {
			let e = this.keys().next().value;
			e && this.delete(e);
		}
		return this;
	}
}, Ps = {
	checksum: /*#__PURE__*/ new Ns(8192),
	signatureHash: /*#__PURE__*/ new Ns(8192)
}, Fs = Ps.checksum;
// node_modules/viem/node_modules/ox/_esm/core/Hash.js
function Is(e, t = {}) {
	let { as: n = typeof e == "string" ? "Hex" : "Bytes" } = t, r = je(Zi(e));
	return n === "Bytes" ? r : j(r);
}
// node_modules/viem/node_modules/ox/_esm/core/Address.js
var Ls = /^0x[a-fA-F0-9]{40}$/;
function Rs(e, t = {}) {
	let { strict: n = !0 } = t;
	if (!Ls.test(e)) throw new Vs({
		address: e,
		cause: new Hs()
	});
	if (n) {
		if (e.toLowerCase() === e) return;
		if (zs(e) !== e) throw new Vs({
			address: e,
			cause: new Us()
		});
	}
}
function zs(e) {
	if (Fs.has(e)) return Fs.get(e);
	Rs(e, { strict: !1 });
	let t = e.substring(2).toLowerCase(), n = Is(ea(t), { as: "Bytes" }), r = t.split("");
	for (let e = 0; e < 40; e += 2) n[e >> 1] >> 4 >= 8 && r[e] && (r[e] = r[e].toUpperCase()), (n[e >> 1] & 15) >= 8 && r[e + 1] && (r[e + 1] = r[e + 1].toUpperCase());
	let i = `0x${r.join("")}`;
	return Fs.set(e, i), i;
}
function Bs(e, t = {}) {
	let { strict: n = !0 } = t ?? {};
	try {
		return Rs(e, { strict: n }), !0;
	} catch {
		return !1;
	}
}
var Vs = class extends b {
	constructor({ address: e, cause: t }) {
		super(`Address "${e}" is invalid.`, { cause: t }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidAddressError"
		});
	}
}, Hs = class extends b {
	constructor() {
		super("Address is not a 20 byte (40 hexadecimal character) value."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidInputError"
		});
	}
}, Us = class extends b {
	constructor() {
		super("Address does not match its checksum counterpart."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidChecksumError"
		});
	}
}, Ws = /^(.*)\[([0-9]*)\]$/, Gs = /^bytes([1-9]|1[0-9]|2[0-9]|3[0-2])?$/, Ks = /^(u?int)(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?$/;
2n ** (8n - 1n) - 1n, 2n ** (16n - 1n) - 1n, 2n ** (24n - 1n) - 1n, 2n ** (32n - 1n) - 1n, 2n ** (40n - 1n) - 1n, 2n ** (48n - 1n) - 1n, 2n ** (56n - 1n) - 1n, 2n ** (64n - 1n) - 1n, 2n ** (72n - 1n) - 1n, 2n ** (80n - 1n) - 1n, 2n ** (88n - 1n) - 1n, 2n ** (96n - 1n) - 1n, 2n ** (104n - 1n) - 1n, 2n ** (112n - 1n) - 1n, 2n ** (120n - 1n) - 1n, 2n ** (128n - 1n) - 1n, 2n ** (136n - 1n) - 1n, 2n ** (144n - 1n) - 1n, 2n ** (152n - 1n) - 1n, 2n ** (160n - 1n) - 1n, 2n ** (168n - 1n) - 1n, 2n ** (176n - 1n) - 1n, 2n ** (184n - 1n) - 1n, 2n ** (192n - 1n) - 1n, 2n ** (200n - 1n) - 1n, 2n ** (208n - 1n) - 1n, 2n ** (216n - 1n) - 1n, 2n ** (224n - 1n) - 1n, 2n ** (232n - 1n) - 1n, 2n ** (240n - 1n) - 1n, 2n ** (248n - 1n) - 1n, 2n ** (256n - 1n) - 1n, -(2n ** (8n - 1n)), -(2n ** (16n - 1n)), -(2n ** (24n - 1n)), -(2n ** (32n - 1n)), -(2n ** (40n - 1n)), -(2n ** (48n - 1n)), -(2n ** (56n - 1n)), -(2n ** (64n - 1n)), -(2n ** (72n - 1n)), -(2n ** (80n - 1n)), -(2n ** (88n - 1n)), -(2n ** (96n - 1n)), -(2n ** (104n - 1n)), -(2n ** (112n - 1n)), -(2n ** (120n - 1n)), -(2n ** (128n - 1n)), -(2n ** (136n - 1n)), -(2n ** (144n - 1n)), -(2n ** (152n - 1n)), -(2n ** (160n - 1n)), -(2n ** (168n - 1n)), -(2n ** (176n - 1n)), -(2n ** (184n - 1n)), -(2n ** (192n - 1n)), -(2n ** (200n - 1n)), -(2n ** (208n - 1n)), -(2n ** (216n - 1n)), -(2n ** (224n - 1n)), -(2n ** (232n - 1n)), -(2n ** (240n - 1n)), -(2n ** (248n - 1n)), -(2n ** (256n - 1n));
var qs = 2n ** 256n - 1n;
// node_modules/viem/node_modules/ox/_esm/core/internal/abiParameters.js
function Js(e, t, n) {
	let { checksumAddress: r, staticPosition: i } = n, a = mc(t.type);
	if (a) {
		let [n, o] = a;
		return Qs(e, {
			...t,
			type: o
		}, {
			checksumAddress: r,
			length: n,
			staticPosition: i
		});
	}
	if (t.type === "tuple") return nc(e, t, {
		checksumAddress: r,
		staticPosition: i
	});
	if (t.type === "address") return Zs(e, { checksum: r });
	if (t.type === "bool") return $s(e);
	if (t.type.startsWith("bytes")) return ec(e, t, { staticPosition: i });
	if (t.type.startsWith("uint") || t.type.startsWith("int")) return tc(e, t);
	if (t.type === "string") return rc(e, { staticPosition: i });
	throw new Mc(t.type);
}
var Ys = 32, Xs = 32;
function Zs(e, t = {}) {
	let { checksum: n = !1 } = t, r = e.readBytes(32);
	for (let e = 0; e < 12; e++) if (r[e] !== 0) throw new Vs({
		address: j(r),
		cause: new Hs()
	});
	return [((e) => n ? zs(e) : e)(j(na(r, -20))), 32];
}
function Qs(e, t, n) {
	let { checksumAddress: r, length: i, staticPosition: a } = n;
	if (i === null) {
		let n = a + aa(e.readBytes(Xs)), i = n + Ys;
		e.setPosition(n);
		let o = aa(e.readBytes(Ys)), s = hc(t), c = 0, l = [];
		for (let n = 0; n < o; ++n) {
			e.setPosition(i + (s ? n * 32 : c));
			let [a, o] = Js(e, t, {
				checksumAddress: r,
				staticPosition: i
			});
			c += o, l.push(a), o === 0 && (e.assertReadLimit(), e._touch());
		}
		return e.setPosition(a + 32), [l, 32];
	}
	if (hc(t)) {
		let n = a + aa(e.readBytes(Xs)), o = [];
		for (let a = 0; a < i; ++a) {
			e.setPosition(n + a * 32);
			let [i] = Js(e, t, {
				checksumAddress: r,
				staticPosition: n
			});
			o.push(i);
		}
		return e.setPosition(a + 32), [o, 32];
	}
	let o = 0, s = [];
	for (let n = 0; n < i; ++n) {
		let [n, i] = Js(e, t, {
			checksumAddress: r,
			staticPosition: a + o
		});
		o += i, s.push(n), i === 0 && (e.assertReadLimit(), e._touch());
	}
	return [s, o];
}
function $s(e) {
	return [ia(e.readBytes(32), { size: 32 }), 32];
}
function ec(e, t, { staticPosition: n }) {
	let [r, i] = t.type.split("bytes");
	if (!i) {
		let t = aa(e.readBytes(32));
		e.setPosition(n + t);
		let r = aa(e.readBytes(32));
		if (r === 0) return e.setPosition(n + 32), ["0x", 32];
		let i = e.readBytes(r);
		return e.setPosition(n + 32), [j(i), 32];
	}
	let a = e.readBytes(32);
	return [j(a.subarray(0, Number.parseInt(i, 10))), 32];
}
function tc(e, t) {
	let n = t.type.startsWith("int"), r = Number.parseInt(t.type.split("int")[1] || "256", 10), i = ra(e.readBytes(32), { signed: n });
	if (r < 256) {
		let e = (1n << BigInt(n ? r - 1 : r)) - 1n, t = n ? -e - 1n : 0n;
		if (i > e || i < t) throw new ie({
			max: e.toString(),
			min: t.toString(),
			signed: n,
			size: r / 8,
			value: i.toString()
		});
	}
	return [r > 48 ? i : Number(i), 32];
}
function nc(e, t, n) {
	let { checksumAddress: r, staticPosition: i } = n, a = t.components.length === 0 || t.components.some(({ name: e }) => !e), o = a ? [] : {}, s = 0;
	if (hc(t)) {
		let n = i + aa(e.readBytes(Xs));
		for (let i = 0; i < t.components.length; ++i) {
			let c = t.components[i];
			e.setPosition(n + s);
			let [l, u] = Js(e, c, {
				checksumAddress: r,
				staticPosition: n
			});
			s += u, o[a ? i : c?.name] = l;
		}
		return e.setPosition(i + 32), [o, 32];
	}
	for (let n = 0; n < t.components.length; ++n) {
		let c = t.components[n], [l, u] = Js(e, c, {
			checksumAddress: r,
			staticPosition: i
		});
		o[a ? n : c?.name] = l, s += u;
	}
	return [o, s];
}
function rc(e, { staticPosition: t }) {
	let n = t + aa(e.readBytes(32));
	e.setPosition(n);
	let r = aa(e.readBytes(32));
	if (r === 0) return e.setPosition(t + 32), ["", 32];
	let i = oa(sa(e.readBytes(r, 32)));
	return e.setPosition(t + 32), [i, 32];
}
function ic({ checksumAddress: e, parameters: t, values: n }) {
	let r = [];
	for (let i = 0; i < t.length; i++) r.push(ac({
		checksumAddress: e,
		parameter: t[i],
		value: n[i]
	}));
	return r;
}
function ac({ checksumAddress: e = !1, parameter: t, value: n }) {
	let r = t, i = mc(r.type);
	if (i) {
		let [t, a] = i;
		return cc(n, {
			checksumAddress: e,
			length: t,
			parameter: {
				...r,
				type: a
			}
		});
	}
	if (r.type === "tuple") return pc(n, {
		checksumAddress: e,
		parameter: r
	});
	if (r.type === "address") return sc(n, { checksum: e });
	if (r.type === "bool") return uc(n);
	if (r.type.startsWith("uint") || r.type.startsWith("int")) {
		let e = r.type.startsWith("int"), [, , t = "256"] = Ks.exec(r.type) ?? [];
		return dc(n, {
			signed: e,
			size: Number(t)
		});
	}
	if (r.type.startsWith("bytes")) return lc(n, { type: r.type });
	if (r.type === "string") return fc(n);
	throw new Mc(r.type);
}
function oc(e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let { dynamic: r, encoded: i } = e[n];
		t += r ? 32 : fe(i);
	}
	let n = [], i = [], a = 0;
	for (let r = 0; r < e.length; r++) {
		let { dynamic: o, encoded: s } = e[r];
		o ? (n.push(se(t + a, { size: 32 })), i.push(s), a += fe(s)) : n.push(s);
	}
	return r(...n, ...i);
}
function sc(e, t) {
	let { checksum: n = !1 } = t;
	return Rs(e, { strict: n }), {
		dynamic: !1,
		encoded: C(e.toLowerCase())
	};
}
function cc(e, t) {
	let { checksumAddress: n, length: i, parameter: a } = t, o = i === null;
	if (!Array.isArray(e)) throw new jc(e);
	if (!o && e.length !== i) throw new Oc({
		expectedLength: i,
		givenLength: e.length,
		type: `${a.type}[${i}]`
	});
	let s = e.length === 0 && hc(a), c = [];
	for (let t = 0; t < e.length; t++) {
		let r = ac({
			checksumAddress: n,
			parameter: a,
			value: e[t]
		});
		r.dynamic && (s = !0), c.push(r);
	}
	if (o || s) {
		let e = oc(c);
		if (o) {
			let t = se(c.length, { size: 32 });
			return {
				dynamic: !0,
				encoded: c.length > 0 ? r(t, e) : t
			};
		}
		if (s) return {
			dynamic: !0,
			encoded: e
		};
	}
	return {
		dynamic: !1,
		encoded: r(...c.map(({ encoded: e }) => e))
	};
}
function lc(e, { type: t }) {
	let [, n] = t.split("bytes"), i = fe(e);
	if (!n) {
		if (e.length % 2 != 0) throw new Ze(e);
		let t = e;
		return i % 32 != 0 && (t = k(t, Math.ceil((e.length - 2) / 2 / 32) * 32)), {
			dynamic: !0,
			encoded: r(C(se(i, { size: 32 })), t)
		};
	}
	if (i !== Number.parseInt(n, 10)) throw new kc({
		expectedSize: Number.parseInt(n, 10),
		value: e
	});
	if (e.length % 2 != 0) throw new Ze(e);
	return {
		dynamic: !1,
		encoded: k(e)
	};
}
function uc(e) {
	if (typeof e != "boolean") throw new b(`Invalid boolean value: "${e}" (type: ${typeof e}). Expected: \`true\` or \`false\`.`);
	return {
		dynamic: !1,
		encoded: C(te(e))
	};
}
function dc(e, { signed: t, size: n }) {
	if (typeof n == "number") {
		let r = 2n ** (BigInt(n) - (t ? 1n : 0n)) - 1n, i = t ? -r - 1n : 0n;
		if (e > r || e < i) throw new ie({
			max: r.toString(),
			min: i.toString(),
			signed: t,
			size: n / 8,
			value: e.toString()
		});
	}
	return {
		dynamic: !1,
		encoded: se(e, {
			size: 32,
			signed: t
		})
	};
}
function fc(e) {
	let t = v(e), n = Math.ceil(fe(t) / 32), i = [];
	for (let e = 0; e < n; e++) i.push(k(Dt(t, e * 32, (e + 1) * 32)));
	return {
		dynamic: !0,
		encoded: r(k(se(fe(t), { size: 32 })), ...i)
	};
}
function pc(e, t) {
	let { checksumAddress: n, parameter: i } = t, a = !1, o = [];
	for (let t = 0; t < i.components.length; t++) {
		let r = i.components[t], s = ac({
			checksumAddress: n,
			parameter: r,
			value: e[Array.isArray(e) ? t : r.name]
		});
		o.push(s), s.dynamic && (a = !0);
	}
	return {
		dynamic: a,
		encoded: a ? oc(o) : r(...o.map(({ encoded: e }) => e))
	};
}
function mc(e) {
	let t = e.match(/^(.*)\[(\d+)?\]$/);
	return t ? [t[2] ? Number(t[2]) : null, t[1]] : void 0;
}
function hc(e) {
	let { type: t } = e;
	if (t === "string" || t === "bytes" || t.endsWith("[]")) return !0;
	if (t === "tuple") return e.components?.some(hc);
	let n = mc(e.type);
	return !!(n && hc({
		...e,
		type: n[1]
	}));
}
// node_modules/viem/node_modules/ox/_esm/core/internal/cursor.js
var gc = {
	bytes: /* @__PURE__ */ new Uint8Array(),
	dataView: /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(0)),
	position: 0,
	positionReadCount: /* @__PURE__ */ new Map(),
	readSize: 0,
	readSizeLimit: 1e400,
	recursiveReadCount: 0,
	recursiveReadLimit: 1e400,
	assertReadLimit() {
		if (this.recursiveReadCount >= this.recursiveReadLimit) throw new xc({
			count: this.recursiveReadCount + 1,
			limit: this.recursiveReadLimit
		});
	},
	assertReadSize(e) {
		if (this.readSize += e, this.readSize > this.readSizeLimit) throw new bc({
			limit: this.readSizeLimit,
			size: this.readSize
		});
	},
	assertPosition(e) {
		if (e < 0 || e > this.bytes.length - 1) throw new yc({
			length: this.bytes.length,
			position: e
		});
	},
	decrementPosition(e) {
		if (e < 0) throw new vc({ offset: e });
		let t = this.position - e;
		this.assertPosition(t), this.position = t;
	},
	getReadCount(e) {
		return this.positionReadCount.get(e || this.position) || 0;
	},
	incrementPosition(e) {
		if (e < 0) throw new vc({ offset: e });
		let t = this.position + e;
		this.assertPosition(t), this.position = t;
	},
	inspectByte(e) {
		let t = e ?? this.position;
		return this.assertPosition(t), this.bytes[t];
	},
	inspectBytes(e, t) {
		let n = t ?? this.position;
		return this.assertPosition(n + e - 1), this.bytes.subarray(n, n + e);
	},
	inspectUint8(e) {
		let t = e ?? this.position;
		return this.assertPosition(t), this.bytes[t];
	},
	inspectUint16(e) {
		let t = e ?? this.position;
		return this.assertPosition(t + 1), this.dataView.getUint16(t);
	},
	inspectUint24(e) {
		let t = e ?? this.position;
		return this.assertPosition(t + 2), (this.dataView.getUint16(t) << 8) + this.dataView.getUint8(t + 2);
	},
	inspectUint32(e) {
		let t = e ?? this.position;
		return this.assertPosition(t + 3), this.dataView.getUint32(t);
	},
	pushByte(e) {
		this.assertPosition(this.position), this.bytes[this.position] = e, this.position++;
	},
	pushBytes(e) {
		this.assertPosition(this.position + e.length - 1), this.bytes.set(e, this.position), this.position += e.length;
	},
	pushUint8(e) {
		this.assertPosition(this.position), this.bytes[this.position] = e, this.position++;
	},
	pushUint16(e) {
		this.assertPosition(this.position + 1), this.dataView.setUint16(this.position, e), this.position += 2;
	},
	pushUint24(e) {
		this.assertPosition(this.position + 2), this.dataView.setUint16(this.position, e >> 8), this.dataView.setUint8(this.position + 2, e & 255), this.position += 3;
	},
	pushUint32(e) {
		this.assertPosition(this.position + 3), this.dataView.setUint32(this.position, e), this.position += 4;
	},
	readByte() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectByte();
		return this.assertReadSize(1), this.position++, e;
	},
	readBytes(e, t) {
		this.assertReadLimit(), this._touch();
		let n = this.inspectBytes(e);
		return this.assertReadSize(e), this.position += t ?? e, n;
	},
	readUint8() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint8();
		return this.assertReadSize(1), this.position += 1, e;
	},
	readUint16() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint16();
		return this.assertReadSize(2), this.position += 2, e;
	},
	readUint24() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint24();
		return this.assertReadSize(3), this.position += 3, e;
	},
	readUint32() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint32();
		return this.assertReadSize(4), this.position += 4, e;
	},
	get remaining() {
		return this.bytes.length - this.position;
	},
	setPosition(e) {
		let t = this.position;
		return this.assertPosition(e), this.position = e, () => this.position = t;
	},
	_touch() {
		if (this.recursiveReadLimit === 1e400) return;
		let e = this.getReadCount();
		this.positionReadCount.set(this.position, e + 1), e > 0 && this.recursiveReadCount++;
	}
};
function _c(e, { recursiveReadLimit: t = 8192 } = {}) {
	let n = Object.create(gc);
	return n.bytes = e, n.dataView = new DataView(e.buffer, e.byteOffset, e.byteLength), n.positionReadCount = /* @__PURE__ */ new Map(), n.recursiveReadLimit = t, n.readSizeLimit = 32 * (e.length + t), n;
}
var vc = class extends b {
	constructor({ offset: e }) {
		super(`Offset \`${e}\` cannot be negative.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Cursor.NegativeOffsetError"
		});
	}
}, yc = class extends b {
	constructor({ length: e, position: t }) {
		super(`Position \`${t}\` is out of bounds (\`0 < position < ${e}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Cursor.PositionOutOfBoundsError"
		});
	}
}, bc = class extends b {
	constructor({ limit: e, size: t }) {
		super(`Read size limit of \`${e}\` bytes exceeded (read size: \`${t}\` bytes).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Cursor.ReadSizeLimitExceededError"
		});
	}
}, xc = class extends b {
	constructor({ count: e, limit: t }) {
		super(`Recursive read limit of \`${t}\` exceeded (recursive read count: \`${e}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Cursor.RecursiveReadLimitExceededError"
		});
	}
};
// node_modules/viem/node_modules/ox/_esm/core/AbiParameters.js
function Sc(e, t, n = {}) {
	let { as: r = "Array", checksumAddress: i = !1 } = n, a = typeof t == "string" ? $i(t) : t, o = _c(a);
	if (Z(a) === 0 && e.length > 0) throw new Dc();
	if (Z(a) && Z(a) < 32) throw new Ec({
		data: typeof t == "string" ? t : j(t),
		parameters: e,
		size: Z(a)
	});
	let s = 0, c = r === "Array" ? [] : {};
	for (let t = 0; t < e.length; ++t) {
		let n = e[t];
		s < a.length && o.setPosition(s);
		let [l, u] = Js(o, n, {
			checksumAddress: i,
			staticPosition: 0
		});
		s += u, r === "Array" ? c.push(l) : c[n.name ?? t] = l;
	}
	return c;
}
function Cc(e, t, n) {
	let { checksumAddress: r = !1 } = n ?? {};
	if (e.length !== t.length) throw new Ac({
		expectedLength: e.length,
		givenLength: t.length
	});
	let i = oc(ic({
		checksumAddress: r,
		parameters: e,
		values: t
	}));
	return i.length === 0 ? "0x" : i;
}
function wc(e, t) {
	if (e.length !== t.length) throw new Ac({
		expectedLength: e.length,
		givenLength: t.length
	});
	let n = [];
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = t[r];
		n.push(wc.encode(i, a));
	}
	return r(...n);
}
(function(e) {
	function t(e, n, i = !1) {
		if (e === "address") {
			let e = n;
			return Rs(e), C(e.toLowerCase(), i ? 32 : 0);
		}
		if (e === "string") return v(n);
		if (e === "bytes") return n;
		if (e === "bool") return C(te(n), i ? 32 : 1);
		let a = e.match(Ks);
		if (a) {
			let [e, t, r = "256"] = a, o = Number.parseInt(r, 10) / 8;
			return se(n, {
				size: i ? 32 : o,
				signed: t === "int"
			});
		}
		let o = e.match(Gs);
		if (o) {
			let [e, t] = o;
			if (Number.parseInt(t, 10) !== (n.length - 2) / 2) throw new kc({
				expectedSize: Number.parseInt(t, 10),
				value: n
			});
			return k(n, i ? 32 : 0);
		}
		let s = e.match(Ws);
		if (s && Array.isArray(n)) {
			let [e, i] = s, a = [];
			for (let e = 0; e < n.length; e++) a.push(t(i, n[e], !0));
			return a.length === 0 ? "0x" : r(...a);
		}
		throw new Mc(e);
	}
	e.encode = t;
})(wc || (wc = {}));
function Tc(e) {
	return Array.isArray(e) && typeof e[0] == "string" || typeof e == "string" ? Ln(e) : e;
}
var Ec = class extends b {
	constructor({ data: e, parameters: t, size: n }) {
		super(`Data size of ${n} bytes is too small for given parameters.`, { metaMessages: [`Params: (${w(t)})`, `Data:   ${e} (${n} bytes)`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.DataSizeTooSmallError"
		});
	}
}, Dc = class extends b {
	constructor() {
		super("Cannot decode zero data (\"0x\") with ABI parameters."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.ZeroDataError"
		});
	}
}, Oc = class extends b {
	constructor({ expectedLength: e, givenLength: t, type: n }) {
		super(`Array length mismatch for type \`${n}\`. Expected: \`${e}\`. Given: \`${t}\`.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.ArrayLengthMismatchError"
		});
	}
}, kc = class extends b {
	constructor({ expectedSize: e, value: t }) {
		super(`Size of bytes "${t}" (bytes${fe(t)}) does not match expected size (bytes${e}).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.BytesSizeMismatchError"
		});
	}
}, Ac = class extends b {
	constructor({ expectedLength: e, givenLength: t }) {
		super([
			"ABI encoding parameters/values length mismatch.",
			`Expected length (parameters): ${e}`,
			`Given length (values): ${t}`
		].join("\n")), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.LengthMismatchError"
		});
	}
}, jc = class extends b {
	constructor(e) {
		super(`Value \`${e}\` is not a valid array.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.InvalidArrayError"
		});
	}
}, Mc = class extends b {
	constructor(e) {
		super(`Type \`${e}\` is not a valid ABI Type.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiParameters.InvalidTypeError"
		});
	}
};
// node_modules/viem/node_modules/ox/_esm/core/Signature.js
function Nc(e, t = {}) {
	let { recovered: n } = t;
	if (e.r === void 0 || e.s === void 0 || n && (e.yParity === void 0 || e.yParity === null)) throw new Ic({ signature: e });
	if (e.r < 0n || e.r > qs) throw new Lc({ value: e.r });
	if (e.s < 0n || e.s > qs) throw new Rc({ value: e.s });
	if (e.yParity !== void 0 && e.yParity !== 0 && e.yParity !== 1) throw new zc({ value: e.yParity });
}
function Pc(e) {
	let t = (() => {
		let t = e.v ? Number(e.v) : void 0, n = e.yParity ? Number(e.yParity) : void 0;
		if (typeof t == "number" && typeof n != "number" && (n = Fc(t)), typeof n != "number") throw new zc({ value: e.yParity });
		return n;
	})();
	return {
		r: BigInt(e.r),
		s: BigInt(e.s),
		yParity: t
	};
}
function Fc(e) {
	if (e === 0 || e === 27) return 0;
	if (e === 1 || e === 28) return 1;
	if (e >= 35) return +(e % 2 == 0);
	throw new Bc({ value: e });
}
var Ic = class extends b {
	constructor({ signature: e }) {
		super(`Signature \`${be(e)}\` is missing either an \`r\`, \`s\`, or \`yParity\` property.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.MissingPropertiesError"
		});
	}
}, Lc = class extends b {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid r value. r must be a positive integer less than 2^256.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidRError"
		});
	}
}, Rc = class extends b {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid s value. s must be a positive integer less than 2^256.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidSError"
		});
	}
}, zc = class extends b {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid y-parity value. Y-parity must be 0 or 1.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidYParityError"
		});
	}
}, Bc = class extends b {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid v value. v must be 27, 28 or >=35.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidVError"
		});
	}
};
// node_modules/viem/node_modules/ox/_esm/core/Authorization.js
function Vc(e, t = {}) {
	return typeof e.chainId == "string" ? Hc(e) : {
		...e,
		...t.signature
	};
}
function Hc(e) {
	let { address: t, chainId: n, nonce: r } = e, i = Pc(e);
	return Nc({
		r: i.r,
		s: i.s
	}), Wc(i.yParity), {
		address: t,
		chainId: Uc(n),
		nonce: BigInt(r),
		...i
	};
}
function Uc(e) {
	let t = Number(e);
	if (Number.isSafeInteger(t)) return t;
	throw new ie({
		max: `${2 ** 53 - 1}`,
		min: "0",
		signed: !1,
		value: `${t}`
	});
}
function Wc(e) {
	if (!(Number.isInteger(e) && e >= 0 && e < 256)) throw new ie({
		max: "255",
		min: "0",
		signed: !1,
		size: 1,
		value: `${e}`
	});
}
var Gc = Tc("(uint256 chainId, address delegation, uint256 nonce, uint8 yParity, uint256 r, uint256 s), address to, bytes data");
function Kc(e) {
	if (typeof e == "string") {
		if (Dt(e, -32) !== "0x8010801080108010801080108010801080108010801080108010801080108010") throw new Yc(e);
	} else Nc(e.authorization);
}
function qc(e) {
	Kc(e);
	let t = Se(Dt(e, -64, -32)), n = Dt(e, -t - 64, -64), r = Dt(e, 0, -t - 64), [i, a, o] = Sc(Gc, n);
	return {
		authorization: Vc({
			address: i.delegation,
			chainId: Number(i.chainId),
			nonce: i.nonce,
			yParity: i.yParity,
			r: i.r,
			s: i.s
		}),
		signature: r,
		...o && o !== "0x" ? {
			data: o,
			to: a
		} : {}
	};
}
function Jc(e) {
	try {
		return Kc(e), !0;
	} catch {
		return !1;
	}
}
var Yc = class extends b {
	constructor(e) {
		super(`Value \`${e}\` is an invalid ERC-8010 wrapped signature.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "SignatureErc8010.InvalidWrappedSignatureError"
		});
	}
};
// node_modules/viem/_esm/utils/unit/formatUnits.js
function Xc(e, t) {
	return le(e, t);
}
// node_modules/viem/_esm/utils/formatters/proof.js
function Zc(e) {
	return e.map((e) => ({
		...e,
		value: BigInt(e.value)
	}));
}
function Qc(e) {
	return {
		...e,
		balance: e.balance ? BigInt(e.balance) : void 0,
		nonce: e.nonce ? We(e.nonce) : void 0,
		storageProof: e.storageProof ? Zc(e.storageProof) : void 0
	};
}
// node_modules/viem/_esm/actions/public/getProof.js
async function $c(e, { address: t, blockHash: n, blockNumber: r, blockTag: i = "latest", requireCanonical: a, storageKeys: o }) {
	let s = ue({
		blockHash: n,
		blockNumber: r,
		blockTag: i,
		requireCanonical: a
	});
	return Qc(await e.request({
		method: "eth_getProof",
		params: [
			t,
			o,
			s
		]
	}));
}
// node_modules/viem/_esm/actions/public/getRawTransaction.js
async function el(e, { hash: t }) {
	let n = await e.request({
		method: "eth_getRawTransactionByHash",
		params: [t]
	}, { dedupe: !0 });
	if (!n) throw new m({ hash: t });
	return n;
}
// node_modules/viem/_esm/actions/public/getStorageAt.js
async function tl(e, { address: t, blockHash: n, blockNumber: r, blockTag: i = "latest", requireCanonical: a, slot: o }) {
	let s = ue({
		blockHash: n,
		blockNumber: r,
		blockTag: i,
		requireCanonical: a
	});
	return await e.request({
		method: "eth_getStorageAt",
		params: [
			t,
			o,
			s
		]
	});
}
// node_modules/viem/_esm/actions/public/getStorageValues.js
async function nl(e, { blockHash: t, blockNumber: n, blockTag: r = "latest", requireCanonical: i, requests: a }) {
	let o = ue({
		blockHash: t,
		blockNumber: n,
		blockTag: r,
		requireCanonical: i
	});
	return e.request({
		method: "eth_getStorageValues",
		params: [a, o]
	});
}
// node_modules/viem/_esm/actions/public/getTransaction.js
async function rl(e, { blockHash: t, blockNumber: n, blockTag: r, hash: i, index: a, sender: o, nonce: s }) {
	let c = r || "latest", l = n === void 0 ? void 0 : P(n), u = null;
	if (i ? u = await e.request({
		method: "eth_getTransactionByHash",
		params: [i]
	}, { dedupe: !0 }) : t ? u = await e.request({
		method: "eth_getTransactionByBlockHashAndIndex",
		params: [t, P(a)]
	}, { dedupe: !0 }) : (l || c) && typeof a == "number" ? u = await e.request({
		method: "eth_getTransactionByBlockNumberAndIndex",
		params: [l || c, P(a)]
	}, { dedupe: !!l }) : o && typeof s == "number" && (u = await e.request({
		method: "eth_getTransactionBySenderAndNonce",
		params: [o, P(s)]
	}, { dedupe: !0 })), !u) throw new m({
		blockHash: t,
		blockNumber: n,
		blockTag: c,
		hash: i,
		index: a
	});
	return (e.chain?.formatters?.transaction?.format || Ur)(u, "getTransaction");
}
// node_modules/viem/_esm/actions/public/getTransactionConfirmations.js
async function il(e, { hash: t, transactionReceipt: n }) {
	let [r, i] = await Promise.all([G(e, wa, "getBlockNumber")({}), t ? G(e, rl, "getTransaction")({ hash: t }) : void 0]), a = n?.blockNumber || i?.blockNumber;
	if (!a) return 0n;
	let o = r < a ? await G(e, wa, "getBlockNumber")({ cacheTime: 0 }) : r;
	return o < a ? 1n : o - a + 1n;
}
// node_modules/viem/_esm/actions/public/getTransactionReceipt.js
async function al(e, { hash: t }) {
	let n = await e.request({
		method: "eth_getTransactionReceipt",
		params: [t]
	}, { dedupe: !0 });
	if (!n) throw new oe({ hash: t });
	return (e.chain?.formatters?.transactionReceipt?.format || Fa)(n, "getTransactionReceipt");
}
// node_modules/viem/_esm/actions/public/multicall.js
async function ol(e, t) {
	let { account: n, authorizationList: r, allowFailure: i = !0, blockHash: a, blockNumber: o, blockOverrides: s, blockTag: c, requireCanonical: u, stateOverride: d } = t, f = t.contracts, p = typeof e.batch?.multicall == "object" ? e.batch.multicall : {}, m = t.batchSize ?? p.batchSize ?? 1024, h = t.deployless ?? p.deployless ?? !1, g = (() => {
		if (t.multicallAddress) return t.multicallAddress;
		if (h) return null;
		if (e.chain) return nt({
			blockNumber: o,
			chain: e.chain,
			contract: "multicall3"
		});
		throw Error("client chain not configured. multicallAddress is required.");
	})(), _ = [[]], v = 0, y = 0;
	for (let e = 0; e < f.length; e++) {
		let { abi: t, address: r, args: a, functionName: o } = f[e];
		try {
			let e = N({
				abi: t,
				args: a,
				functionName: o
			});
			y += (e.length - 2) / 2, m > 0 && y > m && _[v].length > 0 && (v++, y = (e.length - 2) / 2, _[v] = []), _[v].push({
				allowFailure: !0,
				callData: e,
				target: r
			});
		} catch (e) {
			let s = yr(e, {
				abi: t,
				address: r,
				args: a,
				docsPath: "/docs/contract/multicall",
				functionName: o,
				sender: n
			});
			if (!i) throw s;
			_[v].push({
				allowFailure: !0,
				callData: "0x",
				target: r
			});
		}
	}
	let b = !!e.batch?.multicall, x = b ? _.flatMap((e) => e.map((e) => [e])) : _, S = await Promise.allSettled(x.map((t) => b ? sl(e, {
		account: n,
		authorizationList: r,
		batchSize: m,
		blockHash: a,
		blockNumber: o,
		blockOverrides: s,
		blockTag: c,
		call: t[0],
		multicallAddress: g,
		requireCanonical: u,
		stateOverride: d
	}).then((e) => [e]) : G(e, Q, "readContract")({
		...g === null ? { code: yt } : { address: g },
		abi: l,
		account: n,
		args: [t],
		authorizationList: r,
		blockHash: a,
		blockNumber: o,
		blockOverrides: s,
		blockTag: c,
		functionName: "aggregate3",
		requireCanonical: u,
		stateOverride: d
	}))), C = [];
	for (let e = 0; e < S.length; e++) {
		let t = S[e];
		if (t.status === "rejected") {
			if (!i) throw t.reason;
			for (let n = 0; n < x[e].length; n++) C.push({
				status: "failure",
				error: t.reason,
				result: void 0
			});
			continue;
		}
		let n = t.value;
		for (let t = 0; t < n.length; t++) {
			let { returnData: r, success: a } = n[t], { callData: o } = x[e][t], { abi: s, address: c, functionName: l, args: u } = f[C.length];
			try {
				if (o === "0x") throw new ge();
				if (!a) throw new Ae({ data: r });
				let e = R({
					abi: s,
					args: u,
					data: r,
					functionName: l
				});
				C.push(i ? {
					result: e,
					status: "success"
				} : e);
			} catch (e) {
				let t = yr(e, {
					abi: s,
					address: c,
					args: u,
					docsPath: "/docs/contract/multicall",
					functionName: l
				});
				if (!i) throw t;
				C.push({
					error: t,
					result: void 0,
					status: "failure"
				});
			}
		}
	}
	if (C.length !== f.length) throw new A("multicall results mismatch");
	return C;
}
async function sl(e, t) {
	let { batchSize: n, call: r, multicallAddress: i, ...a } = t, { wait: o = 0 } = typeof e.batch?.multicall == "object" ? e.batch.multicall : {}, { schedule: s } = Re({
		id: T([
			"multicall",
			e.uid,
			n,
			i,
			a
		]),
		wait: o,
		getSize: ({ callData: e }) => (e.length - 2) / 2,
		shouldSplitBatch: (e) => n !== 0 && e > n,
		fn: (t) => G(e, Q, "readContract")({
			...i === null ? { code: yt } : { address: i },
			...a,
			abi: l,
			args: [t],
			functionName: "aggregate3"
		})
	}), [c] = await s(r);
	return c;
}
// node_modules/viem/_esm/actions/public/simulateBlocks.js
async function cl(e, n) {
	let { blockNumber: r, blockTag: i = e.experimental_blockTag ?? "latest", blocks: a, returnFullTransactions: o, traceTransfers: s, validation: c } = n;
	try {
		let n = [];
		for (let e of a) {
			let r = e.blockOverrides ? f(e.blockOverrides) : void 0, i = e.calls.map((e) => {
				let n = e, r = n.account ? S(n.account) : void 0, i = n.abi ? N(n) : n.data, a = {
					...n,
					account: r,
					data: n.dataSuffix ? Te([i || "0x", n.dataSuffix.length % 2 ? `0x0${n.dataSuffix.slice(2)}` : n.dataSuffix]) : i,
					from: n.from ?? r?.address
				};
				return t(a), ot(a);
			}), a = e.stateOverrides ? _t(e.stateOverrides) : void 0;
			n.push({
				blockOverrides: r,
				calls: i,
				stateOverrides: a
			});
		}
		let l = (typeof r == "bigint" ? P(r) : void 0) || i;
		return (await e.request({
			method: "eth_simulateV1",
			params: [{
				blockStateCalls: n,
				returnFullTransactions: o,
				traceTransfers: s,
				validation: c
			}, l]
		})).map((e, t) => ({
			...Kr(e),
			calls: e.calls.map((e, n) => {
				let { abi: r, args: i, functionName: o, to: s } = a[t].calls[n], c = e.error?.data ?? e.returnData, l = BigInt(e.gasUsed), u = e.maxUsedGas === void 0 ? void 0 : BigInt(e.maxUsedGas), d = e.logs?.map((e) => Y(e)), f = e.status === "0x1" ? "success" : "failure", p = r && f === "success" && c !== "0x" ? R({
					abi: r,
					args: i,
					data: c,
					functionName: o
				}) : null, m = (() => {
					if (f === "success") return;
					let e;
					if (c === "0x" ? e = new ge() : c && (e = new Ae({ data: c })), e) return yr(e, {
						abi: r ?? [],
						address: s ?? "0x",
						args: i,
						functionName: o ?? "<unknown>"
					});
				})();
				return {
					data: c,
					gasUsed: l,
					logs: d,
					...u === void 0 ? {} : { maxUsedGas: u },
					status: f,
					...f === "success" ? { result: p } : { error: m }
				};
			})
		}));
	} catch (e) {
		let t = e, n = Ye(t, {});
		throw n instanceof Le ? t : n;
	}
}
// node_modules/viem/node_modules/ox/_esm/core/internal/abiItem.js
function ll(e) {
	let t = !0, n = "", r = 0, i = "", a = !1;
	for (let o = 0; o < e.length; o++) {
		let s = e[o];
		if ([
			"(",
			")",
			","
		].includes(s) && (t = !0), s === "(" && r++, s === ")" && r--, t) {
			if (r === 0) {
				if (s === " " && [
					"event",
					"function",
					"error",
					""
				].includes(i)) i = "";
				else if (i += s, s === ")") {
					a = !0;
					break;
				}
			} else s === " " ? !n.endsWith(",") && !n.endsWith("(") && (n = "", t = !1) : (i += s, n += s);
		}
	}
	if (!a) throw new b("Unable to normalize signature.");
	return i;
}
var ul = /^u?int(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?$/, dl = /^bytes([1-9]|1[0-9]|2[0-9]|3[0-2])?$/;
function fl(e, t) {
	let n = typeof e, r = t.type;
	switch (r) {
		case "address": return Bs(e, { strict: !1 });
		case "bool": return n === "boolean";
		case "function":
		case "string": return n === "string";
		default: {
			if (r === "tuple" && "components" in t) return Object.values(t.components).every((t, r) => n === "object" && fl(ml(e, t, r), t));
			let i = ul.exec(r);
			if (i) {
				if (typeof e != "bigint" && typeof e != "number" || typeof e == "number" && !Number.isInteger(e)) return !1;
				let t = r.startsWith("int"), n = Number.parseInt(i[1] ?? "256", 10), a = 2n ** (BigInt(n) - (t ? 1n : 0n)) - 1n;
				return e >= (t ? -a - 1n : 0n) && e <= a;
			}
			if (dl.test(r)) {
				if (typeof e != "string" && !(e instanceof Uint8Array)) return !1;
				let t = r.slice(5);
				return t ? e instanceof Uint8Array ? e.length === Number.parseInt(t, 10) : x(e) ? fe(e) === Number.parseInt(t, 10) : !1 : e instanceof Uint8Array || x(e);
			}
			let a = mc(r);
			if (a) {
				let [n, r] = a;
				return Array.isArray(e) && (n === null || e.length === n) && e.every((e) => fl(e, {
					...t,
					type: r
				}));
			}
			return !1;
		}
	}
}
function pl(e, t, n) {
	for (let r in e) {
		let i = e[r], a = t[r];
		if (!a) continue;
		if (i.type === "tuple" && a.type === "tuple" && "components" in i && "components" in a) {
			let e = n[r], t = pl(i.components, a.components, i.components.map((t, n) => ml(e, t, n)));
			if (t) return t;
			continue;
		}
		let o = mc(i.type), s = mc(a.type);
		if (o && s) {
			let e = pl([{
				...i,
				type: o[1]
			}], [{
				...a,
				type: s[1]
			}], [n[r]?.[0]]);
			if (e) return e;
			if (o[1] === s[1] && i.type !== a.type) return [i.type, a.type];
			continue;
		}
		let c = [i.type, a.type], l = n[r];
		if (c.includes("address") && (c.includes("string") || c.includes("bytes")) ? l === void 0 || Bs(l, { strict: !1 }) : i.type !== a.type) return c;
	}
}
function ml(e, t, n) {
	return Array.isArray(e) ? e[n] : e?.[t.name];
}
// node_modules/viem/node_modules/ox/_esm/core/AbiItem.js
function hl(e, t = {}) {
	let { prepare: n = !0 } = t, r = Array.isArray(e) || typeof e == "string" ? In(e) : e;
	return {
		...r,
		...n ? { hash: yl(r) } : {}
	};
}
function gl(e, t, n) {
	let { args: r = [], prepare: i = !0 } = n ?? {}, a = x(t, { strict: !1 }), o = e.filter((e) => a ? e.type === "function" || e.type === "error" ? _l(e) === Dt(t, 0, 4) : e.type === "event" && yl(e) === t : "name" in e && e.name === t);
	if (o.length === 0) throw new xl({ name: t });
	if (o.length === 1) return {
		...o[0],
		...i ? { hash: yl(o[0]) } : {}
	};
	let s, c;
	for (let e of o) if ("inputs" in e) {
		if (!r || r.length === 0) c || e.inputs && e.inputs.length !== 0 || (c = e);
		else if (e.inputs && e.inputs.length !== 0 && e.inputs.length === r.length && r.every((t, n) => {
			let r = "inputs" in e && e.inputs[n];
			return r ? fl(t, r) : !1;
		})) {
			if (s && "inputs" in s && s.inputs) {
				let t = pl(e.inputs, s.inputs, r);
				if (t) throw new bl({
					abiItem: e,
					type: t[0]
				}, {
					abiItem: s,
					type: t[1]
				});
			}
			s = e;
		}
	}
	let l = (() => {
		if (s) return s;
		let e = c ?? o[0], t = o.filter((t) => t !== e);
		return {
			...e,
			overloads: t
		};
	})();
	if (!l) throw new xl({ name: t });
	return {
		...l,
		...i ? { hash: yl(l) } : {}
	};
}
function _l(...e) {
	let t = (() => {
		if (Array.isArray(e[0])) {
			let [t, n] = e;
			return gl(t, n);
		}
		return e[0];
	})();
	return Dt(yl(t), 0, 4);
}
function vl(...e) {
	let t = (() => {
		if (Array.isArray(e[0])) {
			let [t, n] = e;
			return gl(t, n);
		}
		return e[0];
	})();
	return ll(typeof t == "string" ? t : y(t));
}
function yl(...e) {
	let t = (() => {
		if (Array.isArray(e[0])) {
			let [t, n] = e;
			return gl(t, n);
		}
		return e[0];
	})();
	if (typeof t != "string" && "hash" in t && t.hash) return t.hash;
	let n = vl(t), r = Ps.signatureHash.get(n);
	if (r) return r;
	let i = Is(v(n));
	return Ps.signatureHash.set(n, i), i;
}
var bl = class extends b {
	constructor(e, t) {
		super("Found ambiguous types in overloaded ABI Items.", { metaMessages: [
			`\`${e.type}\` in \`${ll(y(e.abiItem))}\`, and`,
			`\`${t.type}\` in \`${ll(y(t.abiItem))}\``,
			"",
			"These types encode differently and cannot be distinguished at runtime.",
			"Remove one of the ambiguous items in the ABI."
		] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiItem.AmbiguityError"
		});
	}
}, xl = class extends b {
	constructor({ name: e, data: t, type: n = "item" }) {
		let r = e ? ` with name "${e}"` : t ? ` with data "${t}"` : "";
		super(`ABI ${n}${r} not found.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "AbiItem.NotFoundError"
		});
	}
};
// node_modules/viem/node_modules/ox/_esm/core/AbiConstructor.js
function Sl(...e) {
	let [t, n] = (() => {
		if (Array.isArray(e[0])) {
			let [t, n] = e;
			return [wl(t), n];
		}
		return e;
	})(), { bytecode: i, args: a } = n;
	return r(i, t.inputs?.length && a?.length ? Cc(t.inputs, a) : "0x");
}
function Cl(e) {
	return hl(e);
}
function wl(e) {
	let t = e.find((e) => e.type === "constructor");
	if (!t) throw new xl({ name: "constructor" });
	return t;
}
function Tl(e, t = {}) {
	return hl(e, t);
}
function El(e) {
	return yl(e);
}
// node_modules/viem/node_modules/ox/_esm/core/AbiFunction.js
function Dl(...e) {
	let [t, n, r = {}] = (() => {
		if (Array.isArray(e[0])) {
			let [t, n, r, i] = e;
			return [
				Al(t, n),
				r,
				i
			];
		}
		return e;
	})(), i = Sc(t.outputs, n, r);
	if (!(i && Object.keys(i).length === 0)) return i && Object.keys(i).length === 1 ? Array.isArray(i) ? i[0] : Object.values(i)[0] : i;
}
function Ol(...e) {
	let [t, n = []] = (() => {
		if (Array.isArray(e[0])) {
			let [t, n, r] = e;
			return [Al(t, n, { args: r }), r];
		}
		let [t, n] = e;
		return [t, n];
	})(), { overloads: i } = t, a = i ? Al([t, ...i], t.name, { args: n }) : t, o = jl(a), s = n.length > 0 ? Cc(a.inputs, n) : void 0;
	return s ? r(o, s) : o;
}
function kl(e, t = {}) {
	return hl(e, t);
}
function Al(e, t, n) {
	let r = gl(e, t, n);
	if (r.type !== "function") throw new xl({
		name: t,
		type: "function"
	});
	return r;
}
function jl(e) {
	return _l(e);
}
// node_modules/viem/_esm/constants/address.js
var Ml = "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee", Nl = "0x0000000000000000000000000000000000000000", Pl = "0x6080604052348015600e575f80fd5b5061016d8061001c5f395ff3fe608060405234801561000f575f80fd5b5060043610610029575f3560e01c8063f8b2cb4f1461002d575b5f80fd5b610047600480360381019061004291906100db565b61005d565b604051610054919061011e565b60405180910390f35b5f8173ffffffffffffffffffffffffffffffffffffffff16319050919050565b5f80fd5b5f73ffffffffffffffffffffffffffffffffffffffff82169050919050565b5f6100aa82610081565b9050919050565b6100ba816100a0565b81146100c4575f80fd5b50565b5f813590506100d5816100b1565b92915050565b5f602082840312156100f0576100ef61007d565b5b5f6100fd848285016100c7565b91505092915050565b5f819050919050565b61011881610106565b82525050565b5f6020820190506101315f83018461010f565b9291505056fea26469706673582212203b9fe929fe995c7cf9887f0bdba8a36dd78e8b73f149b17d2d9ad7cd09d2dc6264736f6c634300081a0033", Fl = "0x608060405234801561000f575f5ffd5b5060043610610029575f3560e01c8063fd00430c1461002d575b5f5ffd5b6100476004803603810190610042919061012b565b610049565b005b80825f375f5f825f865afa610060573d5f5f3e3d5ffd5b3d5f5f3e3d5ff35b5f5ffd5b5f5ffd5b5f73ffffffffffffffffffffffffffffffffffffffff82169050919050565b5f61009982610070565b9050919050565b6100a98161008f565b81146100b3575f5ffd5b50565b5f813590506100c4816100a0565b92915050565b5f5ffd5b5f5ffd5b5f5ffd5b5f5f83601f8401126100eb576100ea6100ca565b5b8235905067ffffffffffffffff811115610108576101076100ce565b5b602083019150836001820283011115610124576101236100d2565b5b9250929050565b5f5f5f6040848603121561014257610141610068565b5b5f61014f868287016100b6565b935050602084013567ffffffffffffffff8111156101705761016f61006c565b5b61017c868287016100d6565b9250925050925092509256fea2646970667358221220635ed99185cacf3f2acba6921f23687c969cec2bbaf5f9ad599f507e6e105e6964736f6c63430008230033", Il = 1000000n, Ll = 3735928559n, Rl = El(Tl("event Transfer(address indexed from, address indexed to, uint256 value)")), zl = kl("function balanceOf(address) returns (uint256)"), Bl = kl("function decimals() returns (uint256)"), Vl = kl("function tokenURI(uint256) returns (string)"), Hl = kl("function symbol() returns (string)"), Ul = kl("function query(address target, bytes data)");
async function Wl(e, t) {
	let { blockNumber: n, blockTag: r, calls: i, stateOverrides: a, traceAssetChanges: o, traceTransfers: s, validation: c } = t, l = t.account ? S(t.account) : void 0;
	if (o && !l) throw new A("`account` is required when `traceAssetChanges` is true");
	let u = l ? Sl(Cl("constructor(bytes, bytes)"), {
		bytecode: Ue,
		args: [Pl, Ol(kl("function getBalance(address)"), [l.address])]
	}) : void 0, d = r ?? e.experimental_blockTag ?? "latest", f = n;
	if (o && typeof f != "bigint" && d !== "earliest" && d !== "pending") {
		if (d === "latest") f = await wa(e, { cacheTime: 0 });
		else {
			let t = await J(e, { blockTag: d });
			if (typeof t.number != "bigint") throw new A(`Block tag \`${d}\` did not resolve to a number.`);
			f = t.number;
		}
	}
	let p = typeof f == "bigint" ? { blockNumber: f } : { blockTag: d }, m = o ? await cl(e, {
		...p,
		blocks: [{
			calls: i.map((e) => ({
				...e,
				from: l.address
			})),
			stateOverrides: a
		}],
		traceTransfers: s,
		validation: c
	}) : void 0, h = m ? [.../* @__PURE__ */ new Set([...Kl(m[0].calls.flatMap((e) => e.logs ?? []), l.address), ...t.calls.map((e) => e.to?.toLowerCase())])].filter((e) => !!e && e !== "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee" && e !== "0x0000000000000000000000000000000000000000") : [], g = Xl([
		...l ? [l.address] : [],
		...h,
		...a?.map(({ address: e }) => e) ?? []
	]), _ = [{
		address: g,
		code: Fl
	}], [v, y] = await Promise.all([o ? Promise.all([Yl(e, {
		account: l.address,
		...p,
		data: u,
		stateOverride: a
	}), ...h.map((t) => Yl(e, {
		account: l.address,
		address: t,
		...p,
		data: Ol(zl, [l.address]),
		staticCallAddress: g,
		stateOverride: a
	}))]) : [], cl(e, {
		...p,
		blocks: [{
			calls: [...i, { to: Nl }].map((e) => ({
				...e,
				from: l?.address
			})),
			stateOverrides: a
		}, ...o ? [
			{ calls: [{ data: u }] },
			{
				calls: h.map((e) => ({
					to: g,
					gas: Il,
					data: Gl(e, Ol(zl, [l.address]))
				})),
				stateOverrides: _
			},
			{
				calls: h.map((e) => ({
					to: g,
					gas: Il,
					data: Gl(e, Ol(Bl))
				})),
				stateOverrides: _
			},
			{
				calls: h.map((e) => ({
					to: g,
					gas: Il,
					data: Gl(e, Ol(Vl, [0n]))
				})),
				stateOverrides: _
			},
			{
				calls: h.map((e) => ({
					to: g,
					gas: Il,
					data: Gl(e, Ol(Hl))
				})),
				stateOverrides: _
			}
		] : []],
		traceTransfers: s,
		validation: c
	})]), b = y[0], [x, C, w, T, E] = o ? y.slice(1) : [], { calls: D, ...O } = b, k = D.slice(0, -1), ee = v.map((e) => ql(e) ? L(e.data) : null), te = x?.calls ?? [], ne = C?.calls ?? [], j = [...te, ...ne].map((e) => ql(e) ? L(e.data) : null), M = (w?.calls ?? []).map((e) => Jl(e, Bl)), re = (E?.calls ?? []).map((e) => Jl(e, Hl)), ie = (T?.calls ?? []).map((e) => Jl(e, Vl)), ae = [];
	for (let [e, t] of j.entries()) {
		let n = ee[e], r = v[e], i = typeof n == "bigint" ? n : e > 0 && r?.status === "success" && r.data === "0x" ? 0n : null;
		if (typeof t != "bigint" || typeof i != "bigint") continue;
		let a = M[e - 1], o = re[e - 1], s = ie[e - 1], c = e === 0 ? {
			address: Ml,
			decimals: 18,
			symbol: "ETH"
		} : {
			address: h[e - 1],
			decimals: s || a ? Number(a ?? 1) : void 0,
			symbol: o ?? void 0
		};
		ae.push({
			token: c,
			value: {
				pre: i,
				post: t,
				diff: t - i
			}
		});
	}
	return {
		assetChanges: ae,
		block: O,
		results: k
	};
}
function Gl(e, t) {
	return Ol(Ul, [e, t]);
}
function Kl(e, t) {
	let n = Et(t.toLowerCase(), { size: 32 });
	return e.filter((e) => e.topics[0]?.toLowerCase() !== Rl || e.address.toLowerCase() === "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee" ? !1 : e.topics[1]?.toLowerCase() === n || e.topics[2]?.toLowerCase() === n).map((e) => e.address.toLowerCase());
}
function ql(e) {
	return e.status === "success" && /^0x[\da-f]{64}$/i.test(e.data);
}
function Jl(e, t) {
	if (e.status === "failure" || e.data === "0x") return null;
	try {
		return Dl(t, e.data);
	} catch {
		return null;
	}
}
async function Yl(e, t) {
	let { account: n, address: r, blockNumber: i, blockTag: a, data: o, staticCallAddress: s, stateOverride: c } = t;
	try {
		return {
			data: (await et({
				...e,
				ccipRead: !1
			}, {
				account: r ? "0x0000000000000000000000000000000000000000" : n,
				data: r ? Gl(r, o) : o,
				stateOverride: r && s ? [...c ?? [], {
					address: s,
					code: Fl
				}] : c,
				...r ? {
					gas: Il,
					to: s
				} : {},
				...typeof i == "bigint" ? { blockNumber: i } : { blockTag: a }
			})).data ?? "0x",
			status: "success"
		};
	} catch (e) {
		if (!(e instanceof ut) || !(e.cause instanceof Me)) throw e;
		return {
			data: "0x",
			status: "failure"
		};
	}
}
function Xl(e) {
	let t = new Set(e.map((e) => e.toLowerCase())), n = Ll;
	for (; t.has(`0x${n.toString(16).padStart(40, "0")}`);) n++;
	return `0x${n.toString(16).padStart(40, "0")}`;
}
// node_modules/viem/node_modules/ox/_esm/erc6492/SignatureErc6492.js
var Zl = "0x6492649264926492649264926492649264926492649264926492649264926492";
function Ql(e) {
	if (Dt(e, -32) !== "0x6492649264926492649264926492649264926492649264926492649264926492") throw new tu(e);
}
function $l(e) {
	let { data: t, signature: n, to: i } = e;
	return r(Cc(Tc("address, bytes, bytes"), [
		i,
		t,
		n
	]), Zl);
}
function eu(e) {
	try {
		return Ql(e), !0;
	} catch {
		return !1;
	}
}
var tu = class extends b {
	constructor(e) {
		super(`Value \`${e}\` is an invalid ERC-6492 wrapped signature.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "SignatureErc6492.InvalidWrappedSignatureError"
		});
	}
};
// node_modules/viem/_esm/utils/signature/serializeSignature.js
function nu({ r: e, s: t, to: n = "hex", v: r, yParity: i }) {
	let a = (() => {
		if (i === 0 || i === 1) return i;
		if (r && (r === 27n || r === 28n || r >= 35n)) return +(r % 2n == 0n);
		throw Error("Invalid `v` or `yParity` value");
	})(), o = `0x${new Mt.Signature(L(e), L(t)).toCompactHex()}${a === 0 ? "1b" : "1c"}`;
	return n === "hex" ? o : st(o);
}
// node_modules/viem/_esm/actions/public/verifyHash.js
async function ru(e, t) {
	let { address: n, chain: r = e.chain, hash: i, erc6492VerifierAddress: a = t.universalSignatureVerifierAddress ?? (() => {
		let { blockNumber: e } = t, n = r?.contracts?.erc6492Verifier;
		if (!(e !== void 0 && n?.blockCreated && n.blockCreated > e)) return n?.address;
	})(), multicallAddress: o = t.multicallAddress ?? r?.contracts?.multicall3?.address, mode: s = "auto" } = t;
	if (n === "0x0000000000000000000000000000000000000000") return !1;
	if (r?.verifyHash) return await r.verifyHash(e, t);
	let c = (() => {
		let e = t.signature;
		return Pe(e) ? e : typeof e == "object" && "r" in e && "s" in e ? nu(e) : z(e);
	})();
	try {
		if (s === "eoa") try {
			if (E(ze(n), await wr({
				hash: i,
				signature: c
			}))) return !0;
		} catch {}
		return Jc(c) ? await iu(e, {
			...t,
			multicallAddress: o,
			signature: c
		}) : await au(e, {
			...t,
			verifierAddress: a,
			signature: c
		});
	} catch (e) {
		if (s !== "eoa") try {
			if (E(ze(n), await wr({
				hash: i,
				signature: c
			}))) return !0;
		} catch {}
		if (e instanceof su) return !1;
		throw e;
	}
}
async function iu(e, t) {
	let { address: n, blockHash: r, blockNumber: i, blockTag: a, hash: o, multicallAddress: s, requireCanonical: c } = t, { authorization: u, data: d, signature: f, to: p } = qc(t.signature);
	if (await Uo(e, {
		address: n,
		blockHash: r,
		blockNumber: i,
		blockTag: a,
		requireCanonical: c
	}) === Oe(["0xef0100", u.address])) return await ou(e, {
		...t,
		signature: f
	});
	let m = {
		address: u.address,
		chainId: Number(u.chainId),
		nonce: Number(u.nonce),
		r: P(u.r, { size: 32 }),
		s: P(u.s, { size: 32 }),
		yParity: u.yParity
	};
	if (!await Zo({
		address: n,
		authorization: m
	})) throw new su();
	let { data: h } = await et({
		...e,
		ccipRead: !1
	}, {
		...s ? { to: s } : { code: yt },
		authorizationList: [m],
		blockHash: r,
		blockNumber: i,
		blockTag: a ?? "pending",
		data: N({
			abi: l,
			functionName: "aggregate3",
			args: [[...d ? [{
				allowFailure: !0,
				target: p ?? n,
				callData: d
			}] : [], {
				allowFailure: !0,
				target: n,
				callData: N({
					abi: Ne,
					functionName: "isValidSignature",
					args: [o, f]
				})
			}]]
		}),
		requireCanonical: c
	}), g = R({
		abi: l,
		functionName: "aggregate3",
		data: h ?? "0x"
	}), _ = g[g.length - 1];
	if (_?.success && _.returnData.startsWith("0x1626ba7e")) return !0;
	throw new su();
}
async function au(e, t) {
	let { address: n, factory: r, factoryData: i, hash: a, signature: o, verifierAddress: s, ...c } = t, l = await (async () => !r && !i || eu(o) ? o : $l({
		data: i,
		signature: o,
		to: r
	}))(), u = s ? {
		batch: !1,
		to: s,
		data: N({
			abi: he,
			functionName: "isValidSig",
			args: [
				n,
				a,
				l
			]
		}),
		...c
	} : {
		data: Ke({
			abi: he,
			args: [
				n,
				a,
				l
			],
			bytecode: ke
		}),
		...c
	}, { data: d } = await et({
		...e,
		ccipRead: !1
	}, u).catch((e) => {
		throw e instanceof ut ? new su() : e;
	});
	if (qe(d ?? "0x0")) return !0;
	throw new su();
}
async function ou(e, t) {
	let { address: n, blockHash: r, blockNumber: i, blockTag: a, hash: o, requireCanonical: s, signature: c } = t, { data: l } = await et({
		...e,
		ccipRead: !1
	}, {
		batch: !1,
		blockHash: r,
		blockNumber: i,
		blockTag: a,
		data: N({
			abi: Ne,
			functionName: "isValidSignature",
			args: [o, c]
		}),
		requireCanonical: s,
		to: n
	}).catch((e) => {
		throw e instanceof ut ? new su() : e;
	});
	if ((() => {
		try {
			return R({
				abi: Ne,
				functionName: "isValidSignature",
				data: l ?? "0x"
			});
		} catch {
			throw new su();
		}
	})().startsWith("0x1626ba7e")) return !0;
	throw new su();
}
var su = class extends Error {};
// node_modules/viem/_esm/actions/public/verifyMessage.js
async function cu(e, { address: t, message: n, factory: r, factoryData: i, signature: a, ...o }) {
	let s = hs(n);
	return G(e, ru, "verifyHash")({
		address: t,
		factory: r,
		factoryData: i,
		hash: s,
		signature: a,
		...o
	});
}
// node_modules/viem/_esm/actions/public/verifyTypedData.js
async function lu(e, t) {
	let { address: n, factory: r, factoryData: i, signature: a, message: o, primaryType: s, types: c, domain: l, ...u } = t, d = Ts({
		message: o,
		primaryType: s,
		types: c,
		domain: l
	});
	return G(e, ru, "verifyHash")({
		address: n,
		factory: r,
		factoryData: i,
		hash: d,
		signature: a,
		...u
	});
}
// node_modules/viem/_esm/actions/public/watchBlockNumber.js
function uu(e, { emitOnBegin: t = !1, emitMissed: n, onBlockNumber: r, onError: i, poll: a, pollingInterval: o = e.pollingInterval }) {
	let s = a === void 0 ? Da(e) : a, c = e.chain?.blockTime, l = n ?? (c !== void 0 && o > c / 2), u;
	return s ? $(T([
		"watchBlockNumber",
		e.uid,
		t,
		l,
		o
	]), {
		onBlockNumber: r,
		onError: i
	}, (n) => va(async () => {
		try {
			let t = await G(e, wa, "getBlockNumber")({ cacheTime: 0 });
			if (u !== void 0) {
				if (t === u) return;
				if (t - u > 1 && l) for (let e = u + 1n; e < t; e++) n.onBlockNumber(e, u), u = e;
			}
			(u === void 0 || t > u) && (n.onBlockNumber(t, u), u = t);
		} catch (e) {
			n.onError?.(e);
		}
	}, {
		emitOnBegin: t,
		interval: o
	})) : $(T([
		"watchBlockNumber",
		e.uid,
		t,
		l
	]), {
		onBlockNumber: r,
		onError: i
	}, (t) => {
		let n = !0, r = () => n = !1;
		return (async () => {
			try {
				let { unsubscribe: i } = await Ea(e).subscribe({
					params: ["newHeads"],
					onData(e) {
						if (!n) return;
						let r = L(e.result?.number);
						t.onBlockNumber(r, u), u = r;
					},
					onError(e) {
						t.onError?.(e);
					}
				});
				r = i, n || r();
			} catch (e) {
				i?.(e);
			}
		})(), () => r();
	});
}
// node_modules/viem/_esm/actions/public/waitForTransactionReceipt.js
var du = /*#__PURE__*/ new Map();
async function fu(e, t) {
	let { checkReplacement: n = e.chain?.supportsTransactionReplacementDetection ?? !0, confirmations: r = 1, hash: i, onReplaced: o, retryCount: s = 6, retryDelay: c = ({ count: e }) => ~~(1 << e) * 200, signal: l, timeout: u = 18e4 } = t;
	if (l?.aborted) throw B(l);
	let d = e.chain?.transactionReplacement?.getKey ? void 0 : t.replacement, f = (t) => e.chain?.transactionReplacement?.getKey?.(t) ?? String(t.nonce), p = t.pollingInterval ? t.pollingInterval : e.chain?.experimental_preconfirmationTime ? e.chain.experimental_preconfirmationTime : e.pollingInterval, h = T([
		"waitForTransactionReceipt",
		e.uid,
		i,
		{
			checkReplacement: n,
			confirmations: r,
			pollingInterval: p,
			replacement: d,
			retryCount: s,
			signal: l ? Ba() : void 0,
			timeout: u
		}
	]), g, _, v, y = !1, b, x, S, C = !1, { promise: w, resolve: D, reject: O } = Be(), k = u ? setTimeout(() => {
		C = !0, x?.(), ma.get(h)?.length || (S?.(), b = void 0), O(new a({ hash: i }));
	}, u) : void 0, ee = () => {
		clearTimeout(k), S?.(), x?.(), O(B(l));
	};
	return l?.addEventListener("abort", ee, { once: !0 }), x = $(h, {
		onReplaced: o,
		resolve: D,
		reject: O
	}, async (t) => {
		if (_ = await G(e, al, "getTransactionReceipt")({ hash: i }).catch(() => void 0), l?.aborted) return;
		if (_ && r <= 1) {
			clearTimeout(k), t.resolve(_), x?.();
			return;
		}
		if (C && !ma.get(h)?.length) return;
		let a = async (a) => {
			let o = (e) => {
				b = void 0, clearTimeout(k), S?.(), e(), x?.();
			}, u = a;
			try {
				if (_) {
					if (r > 1 && (!_.blockNumber || u - _.blockNumber + 1n < r)) return;
					let n = await G(e, al, "getTransactionReceipt")({ hash: _.transactionHash }).catch((e) => e instanceof oe ? null : void 0);
					if (n === void 0) return;
					if (!n) {
						_ = void 0, v || (g = void 0), v = void 0;
						return;
					}
					if (_ = n, r > 1 && (!n.blockNumber || u - n.blockNumber + 1n < r)) return;
					let i = v;
					i && (i.transaction.blockHash !== n.blockHash && (i.transaction = await G(e, rl, "getTransaction")({ hash: n.transactionHash })), i.transactionReceipt = n), o(() => {
						i && t.onReplaced?.(i), t.resolve(n);
					});
					return;
				}
				if (n && !g && (y = !0, await Na(async () => {
					g = await G(e, rl, "getTransaction")({ hash: i }), g.blockNumber && (u = g.blockNumber);
				}, {
					delay: c,
					retryCount: s,
					signal: l,
					shouldRetry: ({ error: e }) => !(d && e instanceof m)
				}), y = !1), _ = await G(e, al, "getTransactionReceipt")({ hash: i }), r > 1 && (!_.blockNumber || u - _.blockNumber + 1n < r)) return;
				o(() => t.resolve(_));
			} catch (a) {
				if (a instanceof m || a instanceof oe) {
					y = !1;
					let a = g ?? (n && d ? {
						...d,
						hash: i.toLowerCase()
					} : void 0);
					if (!a || a.blockNumber) return;
					try {
						if (!g) {
							y = !0;
							let n = await G(e, rl, "getTransaction")({
								nonce: a.nonce,
								sender: a.from
							}).catch((e) => {
								(e instanceof qn || e instanceof er) && (g = a);
							});
							if (y = !1, n?.hash.toLowerCase() === a.hash) {
								g = n;
								return;
							}
							if (n) {
								let i = await G(e, al, "getTransactionReceipt")({ hash: n.hash }).catch((e) => {
									if (!(e instanceof oe)) throw e;
								});
								if (!i || (_ = i, v = {
									reason: e.chain?.transactionReplacement?.getReason?.({
										replaced: a,
										replacement: n
									}) ?? pu(a, n),
									replacedTransaction: a,
									transaction: n,
									transactionReceipt: _
								}, r > 1 && (!_.blockNumber || u - _.blockNumber + 1n < r))) return;
								o(() => {
									t.onReplaced?.(v), t.resolve(_);
								});
								return;
							}
						}
						y = !0;
						let n = await Na(() => G(e, J, "getBlock")({
							blockNumber: u,
							includeTransactions: !0
						}), {
							delay: c,
							retryCount: s,
							signal: l,
							shouldRetry: ({ error: e }) => e instanceof Vr
						});
						y = !1;
						let i = f(a), d = n.transactions.find((e) => E(e.from, a.from) && e.hash !== a.hash && f(e) === i);
						if (!d || (_ = await G(e, al, "getTransactionReceipt")({ hash: d.hash }), v = {
							reason: e.chain?.transactionReplacement?.getReason?.({
								replaced: a,
								replacement: d
							}) ?? pu(a, d),
							replacedTransaction: a,
							transaction: d,
							transactionReceipt: _
						}, r > 1 && (!_.blockNumber || u - _.blockNumber + 1n < r))) return;
						o(() => {
							t.onReplaced?.(v), t.resolve(_);
						});
					} catch (e) {
						o(() => t.reject(e));
					}
				} else o(() => t.reject(a));
			}
		};
		S = G(e, uu, "watchBlockNumber")({
			emitMissed: !0,
			emitOnBegin: !0,
			poll: !0,
			pollingInterval: p,
			async onBlockNumber(e) {
				if (!ma.get(h)?.length) S?.();
				else for (b = e; b !== void 0 && !y;) {
					let e = b;
					b = void 0, await a(e);
				}
			}
		}), du.set(h, S);
	}), w.finally(() => {
		l?.removeEventListener("abort", ee), clearTimeout(k), x?.(), ma.get(h)?.length || (du.get(h)?.(), du.delete(h));
	});
}
function pu(e, t) {
	return (t.to && e.to ? E(t.to, e.to) : t.to === e.to) && t.value === e.value && t.input === e.input ? "repriced" : t.from === t.to && t.value === 0n ? "cancelled" : "replaced";
}
// node_modules/viem/_esm/actions/public/watchBlockHeaders.js
var mu = [
	"size",
	"totalDifficulty",
	"transactions",
	"uncles",
	"withdrawals"
];
function hu(e, { onBlockHeader: t, onError: n }) {
	let r;
	return $(T(["watchBlockHeaders", e.uid]), {
		onBlockHeader: t,
		onError: n
	}, (t) => {
		let n = !0, i = !1, a = () => n = !1;
		return (async () => {
			try {
				let { unsubscribe: o } = await Ea(e).subscribe({
					params: ["newHeads"],
					onData(i) {
						if (!n) return;
						let a = (e.chain?.formatters?.block?.format || Kr)(i.result, "watchBlockHeaders");
						for (let e of mu) delete a[e];
						t.onBlockHeader(a, r), r = a;
					},
					onError(e) {
						i && t.onError?.(e);
					}
				});
				i = !0, a = o, n || a();
			} catch (e) {
				t.onError?.(e);
			}
		})(), () => a();
	});
}
// node_modules/viem/_esm/actions/public/watchBlocks.js
function gu(e, { blockTag: t = e.experimental_blockTag ?? "latest", emitMissed: n, emitOnBegin: r = !1, onBlock: i, onError: a, includeTransactions: o, poll: s, pollingInterval: c = e.pollingInterval }) {
	let l = s === void 0 ? Da(e) : s, u = o ?? !1, d = e.chain?.blockTime, f = n ?? ((t === "latest" || t === "pending") && d !== void 0 && c > d / 2), p = n === void 0 ? 100 : 1e400, m;
	return l ? $(T([
		"watchBlocks",
		e.uid,
		t,
		f,
		r,
		u,
		p,
		c
	]), {
		onBlock: i,
		onError: a
	}, (n) => va(async () => {
		try {
			let r = await G(e, J, "getBlock")({
				blockTag: t,
				includeTransactions: u
			});
			if (r.number !== null && m?.number != null) {
				if (r.number === m.number) return;
				let t = Number(r.number - m.number) - 1;
				if (t > 0 && t <= p && f) {
					let r = m.number + 1n;
					for (let i = 0; i < t; i += 10) {
						let a = await Promise.all(Array.from({ length: Math.min(10, t - i) }, (t, n) => G(e, J, "getBlock")({
							blockNumber: r + BigInt(i + n),
							includeTransactions: u
						})));
						for (let e of a) n.onBlock(e, m), m = e;
					}
				}
			}
			(m?.number == null || t === "pending" && r?.number == null || r.number !== null && r.number > m.number) && (n.onBlock(r, m), m = r);
		} catch (e) {
			n.onError?.(e);
		}
	}, {
		emitOnBegin: r,
		interval: c
	})) : (() => {
		let n = !0, o = !0, s = () => n = !1;
		return (async () => {
			try {
				r && G(e, J, "getBlock")({
					blockTag: t,
					includeTransactions: u
				}).then((e) => {
					n && o && (i(e, void 0), o = !1);
				}).catch(a);
				let { unsubscribe: c } = await Ea(e).subscribe({
					params: ["newHeads"],
					async onData(t) {
						if (!n) return;
						let r = await G(e, J, "getBlock")({
							blockNumber: t.result?.number,
							includeTransactions: u
						}).catch(() => {});
						n && (i(r, m), o = !1, m = r);
					},
					onError(e) {
						a?.(e);
					}
				});
				s = c, n || s();
			} catch (e) {
				a?.(e);
			}
		})(), () => s();
	})();
}
// node_modules/viem/_esm/actions/public/watchEvent.js
function _u(e, { address: t, args: n, batch: r = !0, event: a, events: o, fromBlock: s, onError: c, onLogs: l, poll: u, pollingInterval: d = e.pollingInterval, strict: f }) {
	let m = u === void 0 ? typeof s == "bigint" || Da(e) : u, h = f ?? !1;
	return m ? $(T([
		"watchEvent",
		t,
		n,
		r,
		e.uid,
		a,
		o,
		d,
		h,
		s
	]), {
		onLogs: l,
		onError: c
	}, (i) => {
		let c = !0, l = s === void 0 ? void 0 : s - 1n, u, f = !1, p = (e) => {
			if (e.length !== 0) {
				if (r) i.onLogs(e);
				else for (let t of e) i.onLogs([t]);
			}
		}, m = (r, i) => G(e, Vi, "getLogs")({
			address: t,
			args: n,
			event: a,
			events: o,
			fromBlock: r,
			strict: h,
			toBlock: i
		}), g = va(async () => {
			if (!f) {
				try {
					u = await G(e, Lo, "createEventFilter")({
						address: t,
						args: n,
						event: a,
						events: o,
						strict: h,
						fromBlock: s
					});
				} catch {}
				if (f = !0, u) return;
			}
			try {
				if (u) {
					let t = await G(e, Ta, "getFilterChanges")({ filter: u });
					p(t);
					return;
				}
				let t = await G(e, wa, "getBlockNumber")({});
				l ?? (l = t);
				let n = t - l;
				for (; l < t;) {
					let e = l + 1n, r = l + n, i = r < t ? r : t, a = await m(e, i).catch((t) => {
						if (e === i || !zi(t)) throw t;
					});
					if (!c) return;
					a ? (l = i, p(a)) : n = (i - e + 1n) / 2n;
				}
			} catch (e) {
				u && e instanceof Xn && (f = !1), i.onError?.(e);
			}
		}, {
			emitOnBegin: !0,
			interval: d
		});
		return async () => {
			c = !1, u && await G(e, Oa, "uninstallFilter")({ filter: u }), g();
		};
	}) : (() => {
		let r = !0, s = () => r = !1;
		return (async () => {
			try {
				let u = Ea(e), d = o ?? (a ? [a] : void 0), m = Ri({
					args: n,
					event: a,
					events: o
				}), { unsubscribe: _ } = await u.subscribe({
					params: ["logs", {
						address: t,
						topics: m
					}],
					onData(e) {
						if (!r) return;
						let t = e.result;
						try {
							let { eventName: e, args: n } = Ei({
								abi: d ?? [],
								data: t.data,
								topics: t.topics,
								strict: h
							});
							l([Y(t, {
								args: n,
								eventName: e
							})]);
						} catch (e) {
							if ((d || f) && (e instanceof Fi || e instanceof g || e instanceof p)) return;
							let n, r;
							if (e instanceof Qe || e instanceof i) {
								if (f) return;
								n = e.abiItem.name, r = e.abiItem.inputs?.some((e) => !("name" in e && e.name));
							}
							l([Y(t, {
								args: r ? [] : {},
								eventName: n
							})]);
						}
					},
					onError(e) {
						c?.(e);
					}
				});
				s = _, r || s();
			} catch (e) {
				c?.(e);
			}
		})(), () => s();
	})();
}
// node_modules/viem/_esm/actions/public/watchPendingTransactions.js
function vu(e, { batch: t = !0, onError: n, onTransactions: r, poll: i, pollingInterval: a = e.pollingInterval }) {
	return (i === void 0 ? e.transport.type !== "webSocket" && e.transport.type !== "ipc" : i) ? $(T([
		"watchPendingTransactions",
		e.uid,
		t,
		a
	]), {
		onTransactions: r,
		onError: n
	}, (n) => {
		let r, i = va(async () => {
			try {
				if (!r) try {
					r = await G(e, Ro, "createPendingTransactionFilter")({});
					return;
				} catch (e) {
					throw i(), e;
				}
				let a = await G(e, Ta, "getFilterChanges")({ filter: r });
				if (a.length === 0) return;
				if (t) n.onTransactions(a);
				else for (let e of a) n.onTransactions([e]);
			} catch (e) {
				n.onError?.(e);
			}
		}, {
			emitOnBegin: !0,
			interval: a
		});
		return async () => {
			r && await G(e, Oa, "uninstallFilter")({ filter: r }), i();
		};
	}) : (() => {
		let t = !0, i = () => t = !1;
		return (async () => {
			try {
				let { unsubscribe: a } = await e.transport.subscribe({
					params: ["newPendingTransactions"],
					onData(e) {
						t && r([e.result]);
					},
					onError(e) {
						n?.(e);
					}
				});
				i = a, t || i();
			} catch (e) {
				n?.(e);
			}
		})(), () => i();
	})();
}
// node_modules/viem/_esm/utils/siwe/parseSiweMessage.js
var yu = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
function bu(e) {
	return yu.test(e) ? !Number.isNaN(new Date(e).getTime()) : !1;
}
function xu(e) {
	return bu(e) ? new Date(e) : /* @__PURE__ */ new Date(NaN);
}
function Su(e) {
	let t = e.match(Cu), n = e.match(wu);
	if (t && n) {
		let t = e.slice(e.indexOf("\n\n") + 2, n.index).replace(/\n\n?$/, "");
		if (/[\r\n\u2028\u2029]/.test(t)) return {};
	}
	let { scheme: r, statement: i, ...a } = t?.groups ?? {}, { chainId: o, expirationTime: s, issuedAt: c, notBefore: l, requestId: u, resources: d, ...f } = n?.groups ?? {}, p = d?.split("\n- ").slice(1);
	return {
		...a,
		...f,
		...o ? { chainId: Number(o) } : {},
		...s ? { expirationTime: xu(s) } : {},
		...c ? { issuedAt: xu(c) } : {},
		...l ? { notBefore: xu(l) } : {},
		...u ? { requestId: u } : {},
		...p ? { resources: p } : {},
		...r ? { scheme: r } : {},
		...i ? { statement: i } : {}
	};
}
var Cu = /^(?:(?<scheme>[a-zA-Z][a-zA-Z0-9+\-.]*):\/\/)?(?<domain>[a-zA-Z0-9+-.]*(?::[0-9]{1,5})?) (?:wants you to sign in with your Ethereum account:\n)(?<address>0x[a-fA-F0-9]{40})\n\n(?:(?<statement>.*)\n\n)?/, wu = /^(?:URI: (?<uri>.+))\n(?:Version: (?<version>.+))\n(?:Chain ID: (?<chainId>\d+))\n(?:Nonce: (?<nonce>[a-zA-Z0-9]+))\n(?:Issued At: (?<issuedAt>.+))(?:\nExpiration Time: (?<expirationTime>.+))?(?:\nNot Before: (?<notBefore>.+))?(?:\nRequest ID: (?<requestId>.*))?(?:\nResources:(?<resources>(?:\n- .+)*))?/m;
// node_modules/viem/_esm/utils/siwe/validateSiweMessage.js
function Tu(e) {
	let { address: t, domain: n, message: r, nonce: i, scheme: a, time: o = /* @__PURE__ */ new Date() } = e;
	if (n && r.domain !== n || i && r.nonce !== i || a && (r.scheme ?? "https") !== a || r.nonce !== void 0 && !Eu.test(r.nonce) || r.version !== void 0 && r.version !== "1" || Number.isNaN(o.getTime()) || r.expirationTime && (Number.isNaN(r.expirationTime.getTime()) || o >= r.expirationTime) || r.notBefore && (Number.isNaN(r.notBefore.getTime()) || o < r.notBefore)) return !1;
	try {
		if (!r.address || !de(r.address, { strict: !1 }) || t && !E(r.address, t)) return !1;
	} catch {
		return !1;
	}
	return !0;
}
var Eu = /^[a-zA-Z0-9]{8,}$/;
// node_modules/viem/_esm/actions/siwe/verifySiweMessage.js
async function Du(e, t) {
	let { address: n, domain: r, message: i, nonce: a, scheme: o, signature: s, time: c = /* @__PURE__ */ new Date(), ...l } = t, u = Su(i);
	if (!u.address || !Tu({
		address: n,
		domain: r,
		message: u,
		nonce: a,
		scheme: o,
		time: c
	})) return !1;
	let d = hs(i);
	return ru(e, {
		address: u.address,
		hash: d,
		signature: s,
		...l
	});
}
// node_modules/viem/_esm/actions/token/internal.js
function Ou(e, t) {
	return {
		amount: e,
		decimals: t,
		formatted: Xc(e, t)
	};
}
function ku(e, t) {
	let { decimals: n, token: r } = t, i = Au(e, r);
	if (i) return {
		address: i.address,
		decimals: n ?? i.decimals
	};
	if (de(r, { strict: !1 })) return {
		address: r,
		decimals: n ?? Nu(e, r)
	};
	throw Error(`Token "${r}" is not a declared ERC-20 token on the client's \`tokens\` array (with an address for the client's chain), and is not a valid address.`);
}
function Au(e, t) {
	let n = e.tokens, r = e.chain?.id;
	if (!n || r === void 0) return;
	let i = Mu(n, t);
	if (i) return ju(i, r);
	if (de(t, { strict: !1 })) for (let e of n) {
		let n = ju(e, r);
		if (n && E(n.address, t)) return n;
	}
}
function ju(e, t) {
	if (e.addresses[t]) return e(t);
}
function Mu(e, t) {
	let n = t.toLowerCase();
	for (let t of e) if (t.symbol?.toLowerCase() === n) return t;
}
function Nu(e, t) {
	let n = e.tokens, r = e.chain?.id;
	if (n && r !== void 0) for (let e of n) {
		let n = ju(e, r);
		if (n && E(n.address, t)) return n.decimals;
	}
}
async function Pu(e, t) {
	let { address: n, decimals: r } = ku(e, t);
	return r === void 0 ? {
		address: n,
		decimals: await Q(e, {
			abi: St,
			address: n,
			functionName: "decimals"
		})
	} : {
		address: n,
		decimals: r
	};
}
function Fu(e) {
	return {
		...e,
		data: N(e),
		to: e.address
	};
}
// node_modules/viem/_esm/actions/wallet/sendRawTransactionSync.js
async function Iu(e, { serializedTransaction: t, throwOnReceiptRevert: n, timeout: r }) {
	let i = await e.request({
		method: "eth_sendRawTransactionSync",
		params: r ? [t, r] : [t]
	}, { retryCount: 0 }), a = (e.chain?.formatters?.transactionReceipt?.format || Fa)(i);
	if (a.status === "reverted" && n) throw new $e({ receipt: a });
	return a;
}
// node_modules/viem/_esm/actions/token/getAllowance.js
async function Lu(e, t) {
	let { account: n, decimals: r, spender: i, token: a, ...o } = t, [s, { decimals: c }] = await Promise.all([Q(e, {
		...o,
		...Lu.call(e, {
			account: n,
			spender: i,
			token: a
		})
	}), Pu(e, {
		decimals: r,
		token: a
	})]);
	return Ou(s, c);
}
(function(e) {
	function t(e, t) {
		return Fu({
			address: ku(e, t).address,
			abi: St,
			functionName: "allowance",
			args: [t.account, t.spender]
		});
	}
	Object.defineProperty(e, "call", {
		configurable: !0,
		enumerable: !0,
		value: t,
		writable: !0
	});
})(Lu || (Lu = {}));
// node_modules/viem/_esm/actions/token/getBalance.js
async function Ru(e, t) {
	let { account: n = e.account, decimals: r, token: i, ...a } = t;
	if (!n) throw new Aa();
	let o = S(n).address, [s, { decimals: c }] = await Promise.all([Q(e, {
		...a,
		...Ru.call(e, {
			account: o,
			token: i
		})
	}), Pu(e, {
		decimals: r,
		token: i
	})]);
	return Ou(s, c);
}
(function(e) {
	function t(e, t) {
		let n = t.account ?? e.account;
		if (!n) throw new Aa();
		let r = S(n).address;
		return Fu({
			address: ku(e, t).address,
			abi: St,
			functionName: "balanceOf",
			args: [r]
		});
	}
	Object.defineProperty(e, "call", {
		configurable: !0,
		enumerable: !0,
		value: t,
		writable: !0
	});
})(Ru || (Ru = {}));
// node_modules/viem/_esm/actions/token/getMetadata.js
async function zu(e, t) {
	let { token: n, ...r } = t, { address: i } = ku(e, { token: n }), a = Au(e, n), [o, s, c] = await Promise.all([
		a?.decimals ?? Q(e, {
			...r,
			abi: St,
			address: i,
			functionName: "decimals"
		}),
		a?.name ?? Q(e, {
			...r,
			abi: St,
			address: i,
			functionName: "name"
		}),
		a?.symbol ?? Q(e, {
			...r,
			abi: St,
			address: i,
			functionName: "symbol"
		})
	]);
	return {
		decimals: o,
		name: s,
		symbol: c
	};
}
// node_modules/viem/_esm/actions/token/getTotalSupply.js
async function Bu(e, t) {
	let { decimals: n, token: r, ...i } = t, [a, { decimals: o }] = await Promise.all([Q(e, {
		...i,
		...Bu.call(e, { token: r })
	}), Pu(e, {
		decimals: n,
		token: r
	})]);
	return Ou(a, o);
}
(function(e) {
	function t(e, t) {
		return Fu({
			address: ku(e, t).address,
			abi: St,
			args: [],
			functionName: "totalSupply"
		});
	}
	Object.defineProperty(e, "call", {
		configurable: !0,
		enumerable: !0,
		value: t,
		writable: !0
	});
})(Bu || (Bu = {}));
// node_modules/viem/_esm/clients/decorators/public.js
function Vu(e) {
	return {
		call: (t) => et(e, t),
		createAccessList: (t) => Fo(e, t),
		createBlockFilter: () => Io(e),
		createContractEventFilter: (t) => Un(e, t),
		createEventFilter: (t) => Lo(e, t),
		createPendingTransactionFilter: () => Ro(e),
		estimateContractGas: (t) => wi(e, t),
		estimateGas: (t) => Ci(e, t),
		getBalance: (t) => zo(e, t),
		getBlobBaseFee: () => Bo(e),
		getBlock: (t) => J(e, t),
		getBlockNumber: (t) => wa(e, t),
		getBlockReceipts: (t) => Vo(e, t),
		getBlockTransactionCount: (t) => Ho(e, t),
		getBytecode: (t) => Uo(e, t),
		getChainId: () => vi(e),
		getCode: (t) => Uo(e, t),
		getContractEvents: (t) => Hi(e, t),
		getDelegation: (t) => Wo(e, t),
		getEip712Domain: (t) => Ko(e, t),
		getEnsAddress: (t) => $a(e, t),
		getEnsAvatar: (t) => Mo(e, t),
		getEnsName: (t) => No(e, t),
		getEnsResolver: (t) => Po(e, t),
		getEnsText: (t) => jo(e, t),
		getFeeHistory: (t) => Yo(e, t),
		estimateFeesPerGas: (t) => Zr(e, t),
		getFilterChanges: (t) => Ta(e, t),
		getFilterLogs: (t) => Xo(e, t),
		getGasPrice: () => qr(e),
		getLogs: (t) => Vi(e, t),
		getProof: (t) => $c(e, t),
		estimateMaxPriorityFeePerGas: (t) => Jr(e, t),
		fillTransaction: (t) => yi(e, t),
		getRawTransaction: (t) => el(e, t),
		getStorageAt: (t) => tl(e, t),
		getStorageValues: (t) => nl(e, t),
		getTransaction: (t) => rl(e, t),
		getTransactionConfirmations: (t) => il(e, t),
		getTransactionCount: (t) => $r(e, t),
		getTransactionReceipt: (t) => al(e, t),
		iterateLogs: (t) => Bi(e, t),
		multicall: (t) => ol(e, t),
		prepareTransactionRequest: (t) => Si(e, t),
		readContract: (t) => Q(e, t),
		sendRawTransaction: (t) => Ma(e, t),
		sendRawTransactionSync: (t) => Iu(e, t),
		simulate: (t) => cl(e, t),
		simulateBlocks: (t) => cl(e, t),
		simulateCalls: (t) => Wl(e, t),
		simulateContract: (t) => pa(e, t),
		verifyHash: (t) => ru(e, t),
		verifyMessage: (t) => cu(e, t),
		verifySiweMessage: (t) => Du(e, t),
		verifyTypedData: (t) => lu(e, t),
		uninstallFilter: (t) => Oa(e, t),
		waitForTransactionReceipt: (t) => fu(e, t),
		watchBlockHeaders: (t) => hu(e, t),
		watchBlocks: (t) => gu(e, t),
		watchBlockNumber: (t) => uu(e, t),
		watchContractEvent: (t) => ka(e, t),
		watchEvent: (t) => _u(e, t),
		watchPendingTransactions: (t) => vu(e, t),
		token: Hu(e)
	};
}
function Hu(e) {
	return {
		getAllowance: Ka(e, Lu),
		getBalance: Ka(e, Ru),
		getMetadata: Ka(e, zu),
		getTotalSupply: Ka(e, Bu)
	};
}
// node_modules/viem/_esm/clients/createPublicClient.js
function Uu(e) {
	let { key: t = "public", name: n = "Public Client" } = e;
	return Va({
		...e,
		key: t,
		name: n,
		type: "publicClient"
	}).extend(Vu);
}
// node_modules/viem/_esm/clients/transports/createTransport.js
function Wu({ key: e, methods: t, name: n, request: r, retryCount: i = 3, retryDelay: a = 150, timeout: o, type: s }, c) {
	let l = Ba();
	return {
		config: {
			key: e,
			methods: t,
			name: n,
			request: r,
			retryCount: i,
			retryDelay: a,
			timeout: o,
			type: s
		},
		request: es(r, {
			methods: t,
			retryCount: i,
			retryDelay: a,
			uid: l
		}),
		value: c
	};
}
// node_modules/viem/_esm/errors/transport.js
var Gu = class extends A {
	constructor() {
		super("No URL was provided to the Transport. Please provide a valid RPC URL to the Transport.", {
			docsPath: "/docs/clients/intro",
			name: "UrlRequiredError"
		});
	}
}, Ku = 0, qu = /* @__PURE__ */ new WeakMap();
function Ju(e) {
	if (!e) return "default";
	let t = qu.get(e);
	if (t !== void 0) return t;
	let n = Ku++;
	return qu.set(e, n), n;
}
function Yu(e, t = {}) {
	let { batch: n, fetchFn: r, fetchOptions: i, key: a = "http", maxResponseBodySize: o, methods: s, name: c = "HTTP JSON-RPC", onFetchRequest: l, onFetchResponse: u, retryDelay: d, raw: f } = t, p = Ba();
	return ({ chain: m, retryCount: h, timeout: g }) => {
		let { batchSize: _ = 1e3, wait: v = 0 } = typeof n == "object" ? n : {}, y = t.retryCount ?? h, b = g ?? t.timeout ?? 1e4, x = e || m?.rpcUrls.default.http[0];
		if (!x) throw new Gu();
		let S = ls(x, {
			fetchFn: r,
			fetchOptions: i,
			maxResponseBodySize: o,
			onRequest: l,
			onResponse: u,
			timeout: b
		});
		return Wu({
			key: a,
			methods: s,
			name: c,
			async request({ method: e, params: t }, r) {
				let i = {
					method: e,
					params: t
				}, a = r?.signal ? { signal: r.signal } : void 0, { schedule: o } = Re({
					id: `${p}.${x}.${Ju(r?.signal)}`,
					wait: v,
					shouldSplitBatch: (e) => e > _,
					fn: async (e) => {
						let t = e.map((e) => ({
							...e,
							id: os.take()
						})), n = await S.request({
							body: t,
							fetchOptions: a
						}), r = new Map(t.map(({ id: e }) => [String(e), void 0])), i = [];
						for (let e of n) {
							let t = String(e.id);
							r.has(t) ? r.set(t, e) : i.push(e);
						}
						return t.map(({ id: e }) => r.get(String(e)) ?? i.shift() ?? {
							jsonrpc: "2.0",
							id: e,
							error: {
								code: -32603,
								message: "Missing response for request."
							}
						});
					}
				}), [{ error: s, result: c }] = await (async (e) => n ? o(e) : [await S.request({
					body: e,
					fetchOptions: a
				})])(i).catch((e) => {
					if (f && e instanceof F) return [{
						error: e.cause,
						result: void 0
					}];
					throw e;
				});
				if (f) return {
					error: s,
					result: c
				};
				if (s) throw new F({
					body: i,
					error: s,
					url: x
				});
				return c;
			},
			retryCount: y,
			retryDelay: d,
			timeout: b,
			type: "http"
		}, {
			fetchOptions: i,
			url: x
		});
	};
}
// node_modules/viem/_esm/index.js
var Xu = /* @__PURE__ */ e({
	createPublicClient: () => Uu,
	defineChain: () => is,
	http: () => Yu
});
export { G as $, vi as A, $r as B, _a as C, Ci as D, Y as E, fi as F, Pr as G, Kr as H, pi as I, Qn as J, Tr as K, ai as L, gi as M, hi as N, bi as O, di as P, gr as Q, ti as R, va as S, Q as T, Wr as U, Zr as V, Ur as W, $n as X, cr as Y, rr as Z, Pa as _, vu as a, Aa as b, Xc as c, is as d, Nn as et, Uo as f, Fa as g, Ia as h, Uu as i, _i as j, Si as k, Ts as l, Va as m, Yu as n, Wt as nt, fu as o, zo as p, yr as q, Wu as r, rl as s, Xu as t, bn as tt, hs as u, Na as v, $ as w, ja as x, Ma as y, ei as z };
