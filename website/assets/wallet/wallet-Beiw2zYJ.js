import { n as e, t } from "./wallet-CsVZA0dG.js";
import { a as n, h as r, l as i, m as a, n as o, o as s, p as c, r as l, s as u, t as d } from "./wallet-PWS3GG9a.js";
// node_modules/viem/node_modules/abitype/dist/esm/regex.js
function f(e, t) {
	return e.exec(t)?.groups;
}
var p = /^bytes([1-9]|1[0-9]|2[0-9]|3[0-2])?$/, m = /^u?int(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?$/, h = /^\(.+?\).*?$/, ee = /^tuple(?<array>(\[(\d*)\])*)$/;
function te(e) {
	let t = e.type;
	if (ee.test(e.type) && "components" in e) {
		t = "(";
		let n = e.components.length;
		for (let r = 0; r < n; r++) {
			let i = e.components[r];
			t += te(i), r < n - 1 && (t += ", ");
		}
		let r = f(ee, e.type);
		return t += `)${r?.array || ""}`, te({
			...e,
			type: t
		});
	}
	return "indexed" in e && e.indexed && (t = `${t} indexed`), e.name ? `${t} ${e.name}` : t;
}
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/formatAbiParameters.js
function g(e) {
	let t = "", n = e.length;
	for (let r = 0; r < n; r++) {
		let i = e[r];
		t += te(i), r !== n - 1 && (t += ", ");
	}
	return t;
}
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/formatAbiItem.js
function _(e) {
	return e.type === "function" ? `function ${e.name}(${g(e.inputs)})${e.stateMutability && e.stateMutability !== "nonpayable" ? ` ${e.stateMutability}` : ""}${e.outputs?.length ? ` returns (${g(e.outputs)})` : ""}` : e.type === "event" ? `event ${e.name}(${g(e.inputs)})` : e.type === "error" ? `error ${e.name}(${g(e.inputs)})` : e.type === "constructor" ? `constructor(${g(e.inputs)})${e.stateMutability === "payable" ? " payable" : ""}` : e.type === "fallback" ? `fallback() external${e.stateMutability === "payable" ? " payable" : ""}` : "receive() external payable";
}
// node_modules/viem/_esm/utils/abi/formatAbiItem.js
function v(e, { includeName: t = !1 } = {}) {
	if (e.type !== "function" && e.type !== "event" && e.type !== "error") throw new Ee(e.type);
	return `${e.name}(${y(e.inputs, { includeName: t })})`;
}
function y(e, { includeName: t = !1 } = {}) {
	return e ? e.map((e) => b(e, { includeName: t })).join(t ? ", " : ",") : "";
}
function b(e, { includeName: t }) {
	return e.type.startsWith("tuple") ? `(${y(e.components, { includeName: t })})${e.type.slice(5)}` : e.type + (t && e.name ? ` ${e.name}` : "");
}
// node_modules/viem/_esm/utils/data/size.js
function x(e) {
	return typeof e == "string" && e.startsWith("0x") ? Math.ceil((e.length - 2) / 2) : e.length;
}
// node_modules/viem/_esm/errors/version.js
var ne = "2.58.8";
// node_modules/viem/_esm/errors/base.js
e();
var re = {
	getDocsUrl: ({ docsBaseUrl: e, docsPath: t = "", docsSlug: n }) => t ? `${e ?? "https://viem.sh"}${t}${n ? `#${n}` : ""}` : void 0,
	version: `viem@${ne}`
}, S = class e extends Error {
	constructor(n, r = {}) {
		let i = r.cause instanceof e ? r.cause.details : r.cause?.message ? r.cause.message : r.details, a = r.cause instanceof e && r.cause.docsPath || r.docsPath, o = re.getDocsUrl?.({
			...r,
			docsPath: a
		}), s = [
			n || "An error occurred.",
			"",
			...r.metaMessages ? [...r.metaMessages, ""] : [],
			...o ? [`Docs: ${o}`] : [],
			...i ? [`Details: ${i}`] : [],
			...re.version ? [`Version: ${re.version}`] : []
		].join("\n");
		super(s, r.cause ? { cause: r.cause } : void 0), t(this, "details", void 0), t(this, "docsPath", void 0), t(this, "metaMessages", void 0), t(this, "shortMessage", void 0), t(this, "version", void 0), t(this, "name", "BaseError"), this.details = i, this.docsPath = a, this.metaMessages = r.metaMessages, this.name = r.name ?? this.name, this.shortMessage = n, this.version = ne;
	}
	walk(e) {
		return ie(this, e);
	}
};
function ie(e, t) {
	return t?.(e) ? e : e && typeof e == "object" && "cause" in e && e.cause !== void 0 ? ie(e.cause, t) : t ? null : e;
}
// node_modules/viem/_esm/errors/abi.js
e();
var ae = class extends S {
	constructor({ docsPath: e }) {
		super("A constructor was not found on the ABI.\nMake sure you are using the correct ABI and that the constructor exists on it.", {
			docsPath: e,
			name: "AbiConstructorNotFoundError"
		});
	}
}, C = class extends S {
	constructor({ docsPath: e }) {
		super("Constructor arguments were provided (`args`), but a constructor parameters (`inputs`) were not found on the ABI.\nMake sure you are using the correct ABI, and that the `inputs` attribute on the constructor exists.", {
			docsPath: e,
			name: "AbiConstructorParamsNotFoundError"
		});
	}
}, oe = class extends S {
	constructor({ data: e, params: n, size: r }) {
		super([`Data size of ${r} bytes is too small for given parameters.`].join("\n"), {
			metaMessages: [`Params: (${y(n, { includeName: !0 })})`, `Data:   ${e} (${r} bytes)`],
			name: "AbiDecodingDataSizeTooSmallError"
		}), t(this, "data", void 0), t(this, "params", void 0), t(this, "size", void 0), this.data = e, this.params = n, this.size = r;
	}
}, se = class extends S {
	constructor({ cause: e } = {}) {
		super("Cannot decode zero data (\"0x\") with ABI parameters.", {
			name: "AbiDecodingZeroDataError",
			cause: e
		});
	}
}, ce = class extends S {
	constructor({ expectedLength: e, givenLength: t, type: n }) {
		super([
			`ABI encoding array length mismatch for type ${n}.`,
			`Expected length: ${e}`,
			`Given length: ${t}`
		].join("\n"), { name: "AbiEncodingArrayLengthMismatchError" });
	}
}, le = class extends S {
	constructor({ expectedSize: e, value: t }) {
		super(`Size of bytes "${t}" (bytes${x(t)}) does not match expected size (bytes${e}).`, { name: "AbiEncodingBytesSizeMismatchError" });
	}
}, ue = class extends S {
	constructor({ expectedLength: e, givenLength: t }) {
		super([
			"ABI encoding params/values length mismatch.",
			`Expected length (params): ${e}`,
			`Given length (values): ${t}`
		].join("\n"), { name: "AbiEncodingLengthMismatchError" });
	}
}, de = class extends S {
	constructor(e, { docsPath: t }) {
		super([
			`Arguments (\`args\`) were provided to "${e}", but "${e}" on the ABI does not contain any parameters (\`inputs\`).`,
			"Cannot encode error result without knowing what the parameter types are.",
			"Make sure you are using the correct ABI and that the inputs exist on it."
		].join("\n"), {
			docsPath: t,
			name: "AbiErrorInputsNotFoundError"
		});
	}
}, fe = class extends S {
	constructor(e, { docsPath: t } = {}) {
		super([`Error ${e ? `"${e}" ` : ""}not found on ABI.`, "Make sure you are using the correct ABI and that the error exists on it."].join("\n"), {
			docsPath: t,
			name: "AbiErrorNotFoundError"
		});
	}
}, pe = class extends S {
	constructor(e, { docsPath: n, cause: r }) {
		super([
			`Encoded error signature "${e}" not found on ABI.`,
			"Make sure you are using the correct ABI and that the error exists on it.",
			`You can look up the decoded signature here: https://4byte.sourcify.dev/?q=${e}.`
		].join("\n"), {
			docsPath: n,
			name: "AbiErrorSignatureNotFoundError",
			cause: r
		}), t(this, "signature", void 0), this.signature = e;
	}
}, me = class extends S {
	constructor({ docsPath: e }) {
		super("Cannot extract event signature from empty topics.", {
			docsPath: e,
			name: "AbiEventSignatureEmptyTopicsError"
		});
	}
}, he = class extends S {
	constructor(e, { docsPath: t }) {
		super([
			`Encoded event signature "${e}" not found on ABI.`,
			"Make sure you are using the correct ABI and that the event exists on it.",
			`You can look up the signature here: https://4byte.sourcify.dev/?q=${e}.`
		].join("\n"), {
			docsPath: t,
			name: "AbiEventSignatureNotFoundError"
		});
	}
}, ge = class extends S {
	constructor(e, { docsPath: t } = {}) {
		super([`Event ${e ? `"${e}" ` : ""}not found on ABI.`, "Make sure you are using the correct ABI and that the event exists on it."].join("\n"), {
			docsPath: t,
			name: "AbiEventNotFoundError"
		});
	}
}, w = class extends S {
	constructor(e, { docsPath: t } = {}) {
		super([`Function ${e ? `"${e}" ` : ""}not found on ABI.`, "Make sure you are using the correct ABI and that the function exists on it."].join("\n"), {
			docsPath: t,
			name: "AbiFunctionNotFoundError"
		});
	}
}, _e = class extends S {
	constructor(e, { docsPath: t }) {
		super([
			`Function "${e}" does not contain any \`outputs\` on ABI.`,
			"Cannot decode function result without knowing what the parameter types are.",
			"Make sure you are using the correct ABI and that the function exists on it."
		].join("\n"), {
			docsPath: t,
			name: "AbiFunctionOutputsNotFoundError"
		});
	}
}, ve = class extends S {
	constructor(e, { docsPath: t }) {
		super([
			`Encoded function signature "${e}" not found on ABI.`,
			"Make sure you are using the correct ABI and that the function exists on it.",
			`You can look up the signature here: https://4byte.sourcify.dev/?q=${e}.`
		].join("\n"), {
			docsPath: t,
			name: "AbiFunctionSignatureNotFoundError"
		});
	}
}, ye = class extends S {
	constructor(e, t) {
		super("Found ambiguous types in overloaded ABI items.", {
			metaMessages: [
				`\`${e.type}\` in \`${v(e.abiItem)}\`, and`,
				`\`${t.type}\` in \`${v(t.abiItem)}\``,
				"",
				"These types encode differently and cannot be distinguished at runtime.",
				"Remove one of the ambiguous items in the ABI."
			],
			name: "AbiItemAmbiguityError"
		});
	}
}, be = class extends S {
	constructor({ expectedSize: e, givenSize: t }) {
		super(`Expected bytes${e}, got bytes${t}.`, { name: "BytesSizeMismatchError" });
	}
}, xe = class extends S {
	constructor({ abiItem: e, data: n, params: r, size: i }) {
		super([`Data size of ${i} bytes is too small for non-indexed event parameters.`].join("\n"), {
			metaMessages: [`Params: (${y(r, { includeName: !0 })})`, `Data:   ${n} (${i} bytes)`],
			name: "DecodeLogDataMismatch"
		}), t(this, "abiItem", void 0), t(this, "data", void 0), t(this, "params", void 0), t(this, "size", void 0), this.abiItem = e, this.data = n, this.params = r, this.size = i;
	}
}, Se = class extends S {
	constructor({ abiItem: e, param: n }) {
		super([`Expected a topic for indexed event parameter${n.name ? ` "${n.name}"` : ""} on event "${v(e, { includeName: !0 })}".`].join("\n"), { name: "DecodeLogTopicsMismatch" }), t(this, "abiItem", void 0), this.abiItem = e;
	}
}, Ce = class extends S {
	constructor(e, { docsPath: t }) {
		super([`Type "${e}" is not a valid encoding type.`, "Please provide a valid ABI type."].join("\n"), {
			docsPath: t,
			name: "InvalidAbiEncodingTypeError"
		});
	}
}, we = class extends S {
	constructor(e, { docsPath: t }) {
		super([`Type "${e}" is not a valid decoding type.`, "Please provide a valid ABI type."].join("\n"), {
			docsPath: t,
			name: "InvalidAbiDecodingTypeError"
		});
	}
}, Te = class extends S {
	constructor(e) {
		super([`Value "${e}" is not a valid array.`].join("\n"), { name: "InvalidArrayError" });
	}
}, Ee = class extends S {
	constructor(e) {
		super([`"${e}" is not a valid definition type.`, "Valid types: \"function\", \"event\", \"error\""].join("\n"), { name: "InvalidDefinitionTypeError" });
	}
}, De = class extends S {
	constructor(e) {
		super(`Type "${e}" is not supported for packed encoding.`, { name: "UnsupportedPackedAbiType" });
	}
};
// node_modules/viem/_esm/utils/data/isHex.js
function T(e, { even: t = !1, strict: n = !0 } = {}) {
	return !e || typeof e != "string" || t && e.length % 2 != 0 ? !1 : n ? /^0x[0-9a-fA-F]*$/.test(e) : e.startsWith("0x");
}
// node_modules/viem/_esm/errors/data.js
var Oe = class extends S {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset "${e}" is out-of-bounds (size: ${n}).`, { name: "SliceOffsetOutOfBoundsError" });
	}
}, ke = class extends S {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (${e}) exceeds padding size (${t}).`, { name: "SizeExceedsPaddingSizeError" });
	}
}, Ae = class extends S {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} is expected to be ${t} ${n} long, but is ${e} ${n} long.`, { name: "InvalidBytesLengthError" });
	}
};
// node_modules/viem/_esm/utils/data/pad.js
function E(e, { dir: t, size: n = 32 } = {}) {
	return typeof e == "string" ? je(e, {
		dir: t,
		size: n
	}) : Me(e, {
		dir: t,
		size: n
	});
}
function je(e, { dir: t, size: n = 32 } = {}) {
	if (n === null) return e;
	let r = e.startsWith("0x") ? e.slice(2) : e.replace("0x", "");
	if (r.length > n * 2) throw new ke({
		size: Math.ceil(r.length / 2),
		targetSize: n,
		type: "hex"
	});
	return `0x${r[t === "right" ? "padEnd" : "padStart"](n * 2, "0")}`;
}
function Me(e, { dir: t, size: n = 32 } = {}) {
	if (n === null) return e;
	if (e.length > n) throw new ke({
		size: e.length,
		targetSize: n,
		type: "bytes"
	});
	let r = new Uint8Array(n);
	if (Number.isSafeInteger(n)) return e.length > 0 && r.set(e, t === "right" ? 0 : n - e.length), r;
	for (let i = 0; i < n; i++) {
		let a = t === "right";
		r[a ? i : n - i - 1] = e[a ? i : e.length - i - 1];
	}
	return r;
}
// node_modules/viem/_esm/errors/encoding.js
var Ne = class extends S {
	constructor({ max: e, min: t, signed: n, size: r, value: i }) {
		super(`Number "${i}" is not in safe ${r ? `${r * 8}-bit ${n ? "signed" : "unsigned"} ` : ""}integer range ${e ? `(${t} to ${e})` : `(above ${t})`}`, { name: "IntegerOutOfRangeError" });
	}
}, Pe = class extends S {
	constructor(e) {
		super(`Bytes value "${e}" is not a valid boolean. The bytes array must contain a single byte of either a 0 or 1 value.`, { name: "InvalidBytesBooleanError" });
	}
}, Fe = class extends S {
	constructor(e) {
		super(`Hex value "${e}" is not a valid boolean. The hex value must be "0x0" (false) or "0x1" (true).`, { name: "InvalidHexBooleanError" });
	}
}, Ie = class extends S {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed ${t} bytes. Given size: ${e} bytes.`, { name: "SizeOverflowError" });
	}
};
// node_modules/viem/_esm/utils/data/trim.js
function D(e, { dir: t = "left" } = {}) {
	if (typeof e == "string") {
		let n = e.startsWith("0x") ? e.slice(2) : e.replace("0x", ""), r = 0;
		if (t === "left") {
			for (; r < n.length - 1 && n.charCodeAt(r) === 48;) r++;
			n = n.slice(r);
		} else {
			for (; r < n.length - 2 && n.charCodeAt(n.length - r - 1) === 48 && n.charCodeAt(n.length - r - 2) === 48;) r += 2;
			n = n.slice(0, n.length - r);
		}
		return n.length === 1 && t === "right" && (n = `${n}0`), `0x${n.length % 2 == 1 ? `0${n}` : n}`;
	}
	let n = e, r = 0;
	if (t === "left") {
		for (; r < n.length - 1 && n[r] === 0;) r++;
		return n.slice(r);
	}
	for (; r < n.length - 1 && n[n.length - r - 1] === 0;) r++;
	return n.slice(0, n.length - r);
}
// node_modules/viem/_esm/utils/encoding/fromHex.js
var Le;
function O(e, { size: t }) {
	if (x(e) > t) throw new Ie({
		givenSize: x(e),
		maxSize: t
	});
}
function Re(e, t = {}) {
	let { signed: n } = t;
	t.size && O(e, { size: t.size });
	let r = BigInt(e);
	if (!n) return r;
	let i = Math.ceil((e.length - 2) / 2);
	return r <= (1n << BigInt(i) * 8n - 1n) - 1n ? r : typeof e == "string" && e.startsWith("0x") ? BigInt.asIntN(i * 8, r) : r - BigInt(`0x${"f".padStart(i * 2, "f")}`) - 1n;
}
function ze(e, t = {}) {
	let n = e;
	if (t.size && (O(n, { size: t.size }), n = D(n)), D(n) === "0x00") return !1;
	if (D(n) === "0x01") return !0;
	throw new Fe(n);
}
function Be(e, t = {}) {
	let { signed: n, size: r } = t;
	if (!n && !r && typeof e == "string" && e.startsWith("0x")) {
		let t = Number(e);
		if (Number.isSafeInteger(t)) return t;
	}
	let i = Re(e, t), a = Number(i);
	if (!Number.isSafeInteger(a)) throw new Ne({
		max: `${2 ** 53 - 1}`,
		min: `${-(2 ** 53 - 1)}`,
		signed: n,
		size: r,
		value: `${i}n`
	});
	return a;
}
function Ve(e, t = {}) {
	let n = M(e);
	return t.size && (O(n, { size: t.size }), n = D(n, { dir: "right" })), (Le ?? (Le = new TextDecoder("utf-8", { ignoreBOM: !0 }))).decode(n);
}
// node_modules/viem/_esm/utils/encoding/toHex.js
var He = /*#__PURE__*/ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0")), Ue = Uint8Array.prototype.toHex;
function We(e, t = {}) {
	return typeof e == "number" || typeof e == "bigint" ? A(e, t) : typeof e == "string" ? Ke(e, t) : typeof e == "boolean" ? Ge(e, t) : k(e, t);
}
function Ge(e, t = {}) {
	let n = `0x${Number(e)}`;
	return typeof t.size == "number" ? (O(n, { size: t.size }), E(n, { size: t.size })) : n;
}
function k(e, t = {}) {
	let n = "";
	if (Ue && e instanceof Uint8Array && e.length > 0) n = Ue.call(e);
	else for (let t = 0; t < e.length; t++) n += He[e[t]];
	let r = `0x${n}`;
	return typeof t.size == "number" ? (O(r, { size: t.size }), E(r, {
		dir: "right",
		size: t.size
	})) : r;
}
function A(e, t = {}) {
	let { signed: n, size: r } = t;
	if (!n && (typeof e == "bigint" ? e >= 0n : Number.isSafeInteger(e) && e >= 0)) {
		let t = e.toString(16);
		if (!r) return `0x${t}`;
		if (Number.isSafeInteger(r) && r > 0 && t.length <= r * 2) return `0x${t.padStart(r * 2, "0")}`;
	}
	let i = BigInt(e), a;
	r ? a = n ? (1n << BigInt(r) * 8n - 1n) - 1n : 2n ** (BigInt(r) * 8n) - 1n : typeof e == "number" && (a = BigInt(2 ** 53 - 1));
	let o = typeof a == "bigint" && n ? -a - 1n : 0;
	if (a && i > a || i < o) {
		let t = typeof e == "bigint" ? "n" : "";
		throw new Ne({
			max: a ? `${a}${t}` : void 0,
			min: `${o}${t}`,
			signed: n,
			size: r,
			value: `${e}${t}`
		});
	}
	let s = `0x${(n && i < 0 ? (1n << BigInt(r * 8)) + BigInt(i) : i).toString(16)}`;
	return r ? E(s, { size: r }) : s;
}
function Ke(e, t = {}) {
	return k(et(e), t);
}
// node_modules/viem/_esm/utils/encoding/toBytes.js
var qe = /*#__PURE__*/ new TextEncoder();
function Je(e, t = {}) {
	if (typeof e == "number" || typeof e == "bigint") return $e(e, t);
	if (typeof e == "boolean") return Ye(e, t);
	if (!t.size && typeof e == "string" && e.startsWith("0x")) {
		let t = Ze(e);
		if (t) return t;
	}
	return T(e) ? M(e, t) : et(e, t);
}
function Ye(e, t = {}) {
	let n = /* @__PURE__ */ new Uint8Array(1);
	return n[0] = Number(e), typeof t.size == "number" ? (O(n, { size: t.size }), E(n, { size: t.size })) : n;
}
var Xe = /*#__PURE__*/ (() => {
	let e = (/* @__PURE__ */ new Int8Array(128)).fill(-1);
	for (let t = 0; t < 10; t++) e[48 + t] = t;
	for (let t = 0; t < 6; t++) e[65 + t] = e[97 + t] = 10 + t;
	return e;
})();
function Ze(e, t) {
	let n = e.length & 1, r = e.length - 1 >> 1, i = new Uint8Array(t || r), a = 0, o = 2;
	if (n) {
		let t = e.charCodeAt(o++), n = t < 128 ? Xe[t] : -1;
		if (n < 0) return;
		i[a++] = n;
	}
	for (; a < r; a++) {
		let t = e.charCodeAt(o++), n = e.charCodeAt(o++), r = t < 128 ? Xe[t] : -1, s = n < 128 ? Xe[n] : -1;
		if ((r | s) < 0) return;
		i[a] = r << 4 | s;
	}
	return i;
}
var j = {
	zero: 48,
	nine: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Qe(e) {
	if (e >= j.zero && e <= j.nine) return e - j.zero;
	if (e >= j.A && e <= j.F) return e - (j.A - 10);
	if (e >= j.a && e <= j.f) return e - (j.a - 10);
}
function M(e, t = {}) {
	let n = t.size;
	if (typeof e == "string" && e.length >= 2 && (!n || Number.isSafeInteger(n) && n > 0)) {
		n && O(e, { size: n });
		let t = Ze(e, n);
		if (t) return t;
	}
	let r = e.slice(2);
	r.length % 2 && (r = `0${r}`), t.size && (O(e, { size: t.size }), r = r.padEnd(t.size * 2, "0"));
	let i = r.length / 2, a = new Uint8Array(i);
	for (let e = 0, t = 0; e < i; e++) {
		let n = Qe(r.charCodeAt(t++)), i = Qe(r.charCodeAt(t++));
		if (n === void 0 || i === void 0) throw new S(`Invalid byte sequence ("${r[t - 2]}${r[t - 1]}" in "${r}").`);
		a[e] = n * 16 + i;
	}
	return a;
}
function $e(e, t) {
	return M(A(e, t));
}
function et(e, t = {}) {
	let n = (() => {
		if (typeof e == "string" && e.length <= 64) {
			let t = new Uint8Array(e.length), n = 0;
			for (; n < e.length; n++) {
				let r = e.charCodeAt(n);
				if (r > 127) break;
				t[n] = r;
			}
			if (n === e.length) return t;
		}
		return qe.encode(e);
	})();
	return typeof t.size == "number" ? (O(n, { size: t.size }), E(n, {
		dir: "right",
		size: t.size
	})) : n;
}
// node_modules/viem/node_modules/@noble/hashes/esm/_u64.js
var tt = /* @__PURE__ */ BigInt(2 ** 32 - 1), nt = /* @__PURE__ */ BigInt(32);
function rt(e, t = !1) {
	return t ? {
		h: Number(e & tt),
		l: Number(e >> nt & tt)
	} : {
		h: Number(e >> nt & tt) | 0,
		l: Number(e & tt) | 0
	};
}
function it(e, t = !1) {
	let n = e.length, r = new Uint32Array(n), i = new Uint32Array(n);
	for (let a = 0; a < n; a++) {
		let { h: n, l: o } = rt(e[a], t);
		[r[a], i[a]] = [n, o];
	}
	return [r, i];
}
var at = (e, t, n) => e << n | t >>> 32 - n, ot = (e, t, n) => t << n | e >>> 32 - n, st = (e, t, n) => t << n - 32 | e >>> 64 - n, ct = (e, t, n) => e << n - 32 | t >>> 64 - n, lt = BigInt(0), N = BigInt(1), ut = BigInt(2), dt = BigInt(7), ft = BigInt(256), pt = BigInt(113), mt = [], ht = [], gt = [];
for (let e = 0, t = N, n = 1, r = 0; e < 24; e++) {
	[n, r] = [r, (2 * n + 3 * r) % 5], mt.push(2 * (5 * r + n)), ht.push((e + 1) * (e + 2) / 2 % 64);
	let i = lt;
	for (let e = 0; e < 7; e++) t = (t << N ^ (t >> dt) * pt) % ft, t & ut && (i ^= N << (N << /* @__PURE__ */ BigInt(e)) - N);
	gt.push(i);
}
var _t = it(gt, !0), vt = _t[0], yt = _t[1], bt = (e, t, n) => n > 32 ? st(e, t, n) : at(e, t, n), xt = (e, t, n) => n > 32 ? ct(e, t, n) : ot(e, t, n);
function St(e, t = 24) {
	let n = /* @__PURE__ */ new Uint32Array(10);
	for (let r = 24 - t; r < 24; r++) {
		for (let t = 0; t < 10; t++) n[t] = e[t] ^ e[t + 10] ^ e[t + 20] ^ e[t + 30] ^ e[t + 40];
		for (let t = 0; t < 10; t += 2) {
			let r = (t + 8) % 10, i = (t + 2) % 10, a = n[i], o = n[i + 1], s = bt(a, o, 1) ^ n[r], c = xt(a, o, 1) ^ n[r + 1];
			for (let n = 0; n < 50; n += 10) e[t + n] ^= s, e[t + n + 1] ^= c;
		}
		let t = e[2], i = e[3];
		for (let n = 0; n < 24; n++) {
			let r = ht[n], a = bt(t, i, r), o = xt(t, i, r), s = mt[n];
			t = e[s], i = e[s + 1], e[s] = a, e[s + 1] = o;
		}
		for (let t = 0; t < 50; t += 10) {
			for (let r = 0; r < 10; r++) n[r] = e[t + r];
			for (let r = 0; r < 10; r++) e[t + r] ^= ~n[(r + 2) % 10] & n[(r + 4) % 10];
		}
		e[0] ^= vt[r], e[1] ^= yt[r];
	}
	u(n);
}
var Ct = class e extends d {
	constructor(e, t, i, a = !1, o = 24) {
		if (super(), this.pos = 0, this.posOut = 0, this.finished = !1, this.destroyed = !1, this.enableXOF = !1, this.blockLen = e, this.suffix = t, this.outputLen = i, this.enableXOF = a, this.rounds = o, n(i), !(0 < e && e < 200)) throw Error("only keccak-f1600 function is supported");
		this.state = /* @__PURE__ */ new Uint8Array(200), this.state32 = r(this.state);
	}
	clone() {
		return this._cloneInto();
	}
	keccak() {
		c(this.state32), St(this.state32, this.rounds), c(this.state32), this.posOut = 0, this.pos = 0;
	}
	update(e) {
		l(this), e = a(e), o(e);
		let { blockLen: t, state: n } = this, r = e.length;
		for (let i = 0; i < r;) {
			let a = Math.min(t - this.pos, r - i);
			for (let t = 0; t < a; t++) n[this.pos++] ^= e[i++];
			this.pos === t && this.keccak();
		}
		return this;
	}
	finish() {
		if (this.finished) return;
		this.finished = !0;
		let { state: e, suffix: t, pos: n, blockLen: r } = this;
		e[n] ^= t, t & 128 && n === r - 1 && this.keccak(), e[r - 1] ^= 128, this.keccak();
	}
	writeInto(e) {
		l(this, !1), o(e), this.finish();
		let t = this.state, { blockLen: n } = this;
		for (let r = 0, i = e.length; r < i;) {
			this.posOut >= n && this.keccak();
			let a = Math.min(n - this.posOut, i - r);
			e.set(t.subarray(this.posOut, this.posOut + a), r), this.posOut += a, r += a;
		}
		return e;
	}
	xofInto(e) {
		if (!this.enableXOF) throw Error("XOF is not possible for this instance");
		return this.writeInto(e);
	}
	xof(e) {
		return n(e), this.xofInto(new Uint8Array(e));
	}
	digestInto(e) {
		if (s(e, this), this.finished) throw Error("digest() was already called");
		return this.writeInto(e), this.destroy(), e;
	}
	digest() {
		return this.digestInto(new Uint8Array(this.outputLen));
	}
	destroy() {
		this.destroyed = !0, u(this.state);
	}
	_cloneInto(t) {
		let { blockLen: n, suffix: r, outputLen: i, rounds: a, enableXOF: o } = this;
		return t || (t = new e(n, r, i, o, a)), t.state32.set(this.state32), t.pos = this.pos, t.posOut = this.posOut, t.finished = this.finished, t.rounds = a, t.suffix = r, t.outputLen = i, t.enableXOF = o, t.destroyed = this.destroyed, t;
	}
}, wt = /* @__PURE__ */ ((e, t, n) => i(() => new Ct(t, e, n)))(1, 136, 32);
// node_modules/viem/_esm/utils/hash/keccak256.js
function Tt(e, t) {
	let n = t || "hex", r = wt(T(e, { strict: !1 }) ? Je(e) : e);
	return n === "bytes" ? r : We(r);
}
// node_modules/viem/_esm/utils/lru.js
e();
var P = class extends Map {
	constructor(e) {
		super(), t(this, "maxSize", void 0), this.maxSize = e;
	}
	get(e) {
		let t = super.get(e);
		return super.has(e) && (super.delete(e), super.set(e, t)), t;
	}
	set(e, t) {
		if (super.has(e) && super.delete(e), super.set(e, t), this.maxSize && this.size > this.maxSize) {
			let e = super.keys().next().value;
			e !== void 0 && super.delete(e);
		}
		return this;
	}
}, Et = (e) => Tt(Je(e));
function Dt(e) {
	return Et(e);
}
// node_modules/viem/_esm/utils/hash/normalizeSignature.js
function Ot(e) {
	let t = !0, n = "", r = 0, i = "", a = !1;
	for (let o = 0; o < e.length; o++) {
		let s = e[o];
		if ((s === "(" || s === ")" || s === ",") && (t = !0), s === "(" && r++, s === ")" && r--, t) {
			if (r === 0) {
				if (s === " " && (i === "event" || i === "function" || i === "error" || i === "")) i = "";
				else if (i += s, s === ")") {
					a = !0;
					break;
				}
			} else s === " " ? !n.endsWith(",") && !n.endsWith("(") && (n = "", t = !1) : (i += s, n += s);
		}
	}
	if (!a) throw new S("Unable to normalize signature.");
	return i;
}
// node_modules/viem/_esm/utils/hash/toSignature.js
var kt = (e) => Ot(typeof e == "string" ? e : _(e)), At = /*#__PURE__*/ new P(8192);
function jt(e) {
	let t = typeof e == "string" ? e : _(e), n = At.get(t);
	if (n) return n;
	let r = Dt(kt(t));
	return At.set(t, r), r;
}
// node_modules/viem/_esm/utils/hash/toEventSelector.js
var Mt = jt, F = class extends S {
	constructor({ address: e }) {
		super(`Address "${e}" is invalid.`, {
			metaMessages: ["- Address must be a hex value of 20 bytes (40 hex characters).", "- Address must match its checksum counterpart."],
			name: "InvalidAddressError"
		});
	}
}, Nt = /*#__PURE__*/ new P(8192);
function Pt(e, t) {
	let n = e.toLowerCase(), r = `${n}.${t}`, i = Nt.get(r);
	if (i) return i;
	let a = t ? `${t}${n}` : n.substring(2), o = Tt(et(a), "bytes"), s = (t ? a.substring(`${t}0x`.length) : a).split("");
	for (let e = 0; e < 40; e += 2) o[e >> 1] >> 4 >= 8 && s[e] && (s[e] = s[e].toUpperCase()), (o[e >> 1] & 15) >= 8 && s[e + 1] && (s[e + 1] = s[e + 1].toUpperCase());
	let c = `0x${s.join("")}`;
	return Nt.set(r, c), c;
}
function Ft(e, t) {
	if (!I(e, { strict: !1 })) throw new F({ address: e });
	return Pt(e, t);
}
// node_modules/viem/_esm/utils/address/isAddress.js
var It = /^0x[a-fA-F0-9]{40}$/, Lt = /*#__PURE__*/ new P(8192);
function I(e, t) {
	let { strict: n = !0 } = t ?? {};
	if (!It.test(e)) return !1;
	if (!n || e.toLowerCase() === e) return !0;
	let r = Lt.get(e);
	return r === void 0 && (r = Pt(e) === e, Lt.set(e, r)), r;
}
// node_modules/viem/_esm/utils/data/concat.js
function Rt(e) {
	return typeof e[0] == "string" ? L(e) : zt(e);
}
function zt(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function L(e) {
	let t = "";
	for (let n of e) t += n.startsWith("0x") ? n.slice(2) : n.replace("0x", "");
	return `0x${t}`;
}
// node_modules/viem/_esm/utils/regex.js
var Bt = /^(.*)\[([0-9]*)\]$/, Vt = /^bytes([1-9]|1[0-9]|2[0-9]|3[0-2])?$/, Ht = /^(u?int)(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?$/;
// node_modules/viem/_esm/utils/abi/encodeAbiParameters.js
function R(e, t) {
	if (e.length !== t.length) throw new ue({
		expectedLength: e.length,
		givenLength: t.length
	});
	let n = Array(e.length), r = Array(e.length);
	for (let i = 0; i < e.length; i++) n[i] = Wt(e[i]), r[i] = Gt(n[i], t[i]);
	return ["0x", Jt(n, r)].join("");
}
var z = "0".repeat(64), Ut = /* @__PURE__ */ new Map();
function Wt(e) {
	let t = {
		child: void 0,
		components: void 0,
		dynamic: !1,
		kind: "other",
		length: null,
		max: 0n,
		min: 0n,
		param: e,
		signed: !1,
		size: 0
	};
	if (typeof e != "object" || !e) return t;
	let { type: n } = e;
	if (typeof n != "string") return t;
	let r = V(n);
	if (r) {
		let [n, i] = r, a = Wt({
			...e,
			type: i
		});
		return t.kind = "array", t.length = n, t.child = a, t.dynamic = n === null || a.dynamic, t;
	}
	if (n === "tuple") {
		let { components: n } = e;
		return n == null || (t.kind = "tuple", t.components = Array.from({ length: n.length }, (e, t) => Wt(n[t])), t.dynamic = t.components.some(({ dynamic: e }) => e)), t;
	}
	if (n === "address") t.kind = "address";
	else if (n === "bool") t.kind = "bool";
	else if (n.startsWith("uint") || n.startsWith("int")) {
		let e = n.startsWith("int"), [, , r = "256"] = Ht.exec(n) ?? [], i = e ? `i${r}` : r, a = Ut.get(i);
		if (!a) {
			let t = 2n ** (BigInt(r) - (e ? 1n : 0n)) - 1n;
			a = [e ? -t - 1n : 0n, t], Ut.set(i, a);
		}
		t.kind = "number", t.signed = e, t.size = Number(r), t.min = a[0], t.max = a[1];
	} else n.startsWith("bytes") ? (t.kind = "bytes", t.size = Vt.test(n) ? Number(n.slice(5)) : -1, t.dynamic = !n.split("bytes")[1]) : n === "string" && (t.kind = "string", t.dynamic = !0);
	return t;
}
function Gt(e, t) {
	let { kind: n, param: r } = e;
	if (n === "array") return Kt(e, t);
	if (n === "tuple") return qt(e, t);
	if (n === "address") {
		if (!I(t)) throw new F({ address: t });
		return `000000000000000000000000${t.toLowerCase().slice(2)}`;
	}
	if (n === "bool") {
		if (typeof t != "boolean") throw new S(`Invalid boolean value: "${t}" (type: ${typeof t}). Expected: \`true\` or \`false\`.`);
		return t ? `${z.slice(1)}1` : z;
	}
	if (n === "bytes") {
		let { size: n } = e;
		if (typeof t == "string" && t.length % 2 == 0 && t.startsWith("0x") && t.indexOf("0x", 2) === -1) {
			let e = t.slice(2), r = e.length / 2;
			if (n === 0) return B(r) + e.padEnd(Math.ceil(r / 32) * 64, "0");
			if (r === n) return e.padEnd(64, "0");
		}
		return Yt(t, { param: r }).encoded.slice(2);
	}
	if (n === "number") {
		let { max: n, min: r, signed: i, size: a } = e;
		if (t > n || t < r) throw new Ne({
			max: n.toString(),
			min: r.toString(),
			signed: i,
			size: a / 8,
			value: t.toString()
		});
		if (typeof t != "bigint" && !(typeof t == "number" && Number.isSafeInteger(t))) return A(t, {
			size: 32,
			signed: i
		}).slice(2);
		let o = (t < 0 ? (1n << 256n) + BigInt(t) : t).toString(16);
		return z.slice(o.length) + o;
	}
	if (n === "string") {
		let e = Ke(t).slice(2), n = e.length % 64;
		return B(e.length / 2) + e + (n ? z.slice(n) : "");
	}
	let i = r.type;
	throw V(i), i === "tuple" && r.components.length, new Ce(i, { docsPath: "/docs/contract/encodeAbiParameters" });
}
function Kt(e, t) {
	let { length: n } = e, r = e.child;
	if (!Array.isArray(t)) throw new Te(t);
	if (n !== null && t.length !== n) throw new ce({
		expectedLength: n,
		givenLength: t.length,
		type: `${r.param.type}[${n}]`
	});
	let i = t.length === 0 ? Xt(r.param) : r.dynamic, a = "";
	if (i) {
		let e = "", n = t.length * 32;
		for (let i = 0; i < t.length; i++) {
			let o = Gt(r, t[i]);
			e += B(n), a += o, n += Math.ceil(o.length / 2);
		}
		a = e + a;
	} else for (let e = 0; e < t.length; e++) a += Gt(r, t[e]);
	return n === null ? B(t.length) + a : a;
}
function qt(e, t) {
	let n = e.components, r = Array.isArray(t), i = Array(n.length);
	for (let e = 0; e < n.length; e++) {
		let a = n[e];
		i[e] = Gt(a, t[r ? e : a.param.name]);
	}
	if (e.dynamic) return Jt(n, i);
	let a = "";
	for (let e = 0; e < i.length; e++) a += i[e];
	return a;
}
function Jt(e, t) {
	let n = 0;
	for (let r = 0; r < t.length; r++) n += e[r].dynamic ? 32 : Math.ceil(t[r].length / 2);
	let r = "", i = "";
	for (let a = 0; a < t.length; a++) {
		let o = t[a];
		e[a].dynamic ? (r += B(n), i += o, n += Math.ceil(o.length / 2)) : r += o;
	}
	return r + i;
}
function B(e) {
	let t = e.toString(16);
	return z.slice(t.length) + t;
}
function Yt(e, { param: t }) {
	let [, n] = t.type.split("bytes"), r = e.length % 2 ? `0x0${e.slice(2)}` : e, i = x(r);
	if (!n) {
		let e = r;
		return i % 32 != 0 && (e = je(e, {
			dir: "right",
			size: Math.ceil(i / 32) * 32
		})), {
			dynamic: !0,
			encoded: L([je(A(i, { size: 32 })), e])
		};
	}
	if (i !== Number.parseInt(n, 10)) throw new le({
		expectedSize: Number.parseInt(n, 10),
		value: e
	});
	return {
		dynamic: !1,
		encoded: je(r, { dir: "right" })
	};
}
function V(e) {
	let t = e.match(/^(.*)\[(\d+)?\]$/);
	return t ? [t[2] ? Number(t[2]) : null, t[1]] : void 0;
}
function Xt(e) {
	let { type: t } = e;
	if (t === "string" || t === "bytes" || t.endsWith("[]")) return !0;
	if (t === "tuple") return e.components.some(Xt);
	let n = V(t);
	return n ? Xt({
		...e,
		type: n[1]
	}) : !1;
}
// node_modules/viem/_esm/utils/data/slice.js
function H(e, t, n, { strict: r } = {}) {
	return T(e, { strict: !1 }) ? en(e, t, n, { strict: r }) : $t(e, t, n, { strict: r });
}
function Zt(e, t) {
	if (typeof t == "number" && t > 0 && t > x(e) - 1) throw new Oe({
		offset: t,
		position: "start",
		size: x(e)
	});
}
function Qt(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && x(e) !== n - t) throw new Oe({
		offset: n,
		position: "end",
		size: x(e)
	});
}
function $t(e, t, n, { strict: r } = {}) {
	Zt(e, t);
	let i = e.slice(t, n);
	return r && Qt(i, t, n), i;
}
function en(e, t, n, { strict: r } = {}) {
	Zt(e, t);
	let i = `0x${(e.startsWith("0x") ? e.slice(2) : e.replace("0x", "")).slice((t ?? 0) * 2, (n ?? e.length) * 2)}`;
	return r && Qt(i, t, n), i;
}
// node_modules/viem/_esm/utils/hash/toFunctionSelector.js
var U = (e) => H(jt(e), 0, 4);
// node_modules/viem/_esm/utils/abi/getAbiItem.js
function W(e) {
	let { abi: t, args: n = [], name: r } = e, i = T(r, { strict: !1 }), a = t.filter((e) => i ? e.type === "function" ? U(e) === r : e.type === "event" && Mt(e) === r : "name" in e && e.name === r);
	if (a.length === 0) return;
	if (a.length === 1) return a[0];
	let o;
	for (let e of a) if ("inputs" in e) {
		if (!n || n.length === 0) {
			if (!e.inputs || e.inputs.length === 0) return e;
		} else if (e.inputs && e.inputs.length !== 0 && e.inputs.length === n.length && n.every((t, n) => {
			let r = "inputs" in e && e.inputs[n];
			return r ? tn(t, r) : !1;
		})) {
			if (o && "inputs" in o && o.inputs) {
				let t = nn(e.inputs, o.inputs, n);
				if (t) throw new ye({
					abiItem: e,
					type: t[0]
				}, {
					abiItem: o,
					type: t[1]
				});
			}
			o = e;
		}
	}
	return o || a[0];
}
function tn(e, t) {
	let n = typeof e, r = t.type;
	switch (r) {
		case "address": return I(e, { strict: !1 });
		case "bool": return n === "boolean";
		case "function":
		case "string": return n === "string";
		default: {
			if (r === "tuple" && "components" in t) return Object.values(t.components).every((t, r) => n === "object" && tn(rn(e, t, r), t));
			if (/^u?int(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?$/.test(r)) {
				if (typeof e != "bigint" && typeof e != "number" || typeof e == "number" && !Number.isInteger(e)) return !1;
				let t = r.startsWith("int"), n = Number.parseInt(r.replace(/^u?int/, "") || "256", 10), i = 2n ** (BigInt(n) - (t ? 1n : 0n)) - 1n;
				return e >= (t ? -i - 1n : 0n) && e <= i;
			}
			if (/^bytes([1-9]|1[0-9]|2[0-9]|3[0-2])?$/.test(r)) {
				if (typeof e != "string" && !(e instanceof Uint8Array)) return !1;
				let t = r.slice(5);
				return t ? typeof e == "string" && !T(e) ? !1 : x(e) === Number.parseInt(t, 10) : e instanceof Uint8Array || T(e);
			}
			let i = V(r);
			if (i) {
				let [n, r] = i;
				return Array.isArray(e) && (n === null || e.length === n) && e.every((e) => tn(e, {
					...t,
					type: r
				}));
			}
			return !1;
		}
	}
}
function nn(e, t, n) {
	for (let r in e) {
		let i = e[r], a = t[r];
		if (!a) continue;
		if (i.type === "tuple" && a.type === "tuple" && "components" in i && "components" in a) {
			let e = n[r], t = nn(i.components, a.components, i.components.map((t, n) => rn(e, t, n)));
			if (t) return t;
			continue;
		}
		let o = V(i.type), s = V(a.type);
		if (o && s) {
			let e = nn([{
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
		if (c.includes("address") && (c.includes("string") || c.includes("bytes")) ? l === void 0 || I(l, { strict: !1 }) : i.type !== a.type) return c;
	}
}
function rn(e, t, n) {
	return Array.isArray(e) ? e[n] : e?.[t.name];
}
// node_modules/viem/_esm/accounts/utils/parseAccount.js
function an(e) {
	return typeof e == "string" ? {
		address: e,
		type: "json-rpc"
	} : e;
}
// node_modules/viem/_esm/utils/abi/prepareEncodeFunctionData.js
var on = "/docs/contract/encodeFunctionData", sn = /*#__PURE__*/ new P(1024);
function cn(e) {
	let { abi: t, args: n, functionName: r } = e, i = t[0];
	if (r) {
		let e = W({
			abi: t,
			args: n,
			name: r
		});
		if (!e) throw new w(r, { docsPath: on });
		i = e;
	}
	if (i.type !== "function") throw new w(void 0, { docsPath: on });
	let a = v(i), o = sn.get(a);
	return o || (o = U(a), sn.set(a, o)), {
		abi: [i],
		functionName: o
	};
}
// node_modules/viem/_esm/utils/abi/encodeFunctionData.js
function ln(e) {
	let { args: t } = e, { abi: n, functionName: r } = e.abi.length === 1 && e.functionName?.startsWith("0x") ? e : cn(e), i = n[0], a = r;
	return "inputs" in i && i.inputs ? `${a}${R(i.inputs, t ?? []).slice(2)}` : a;
}
// node_modules/viem/_esm/constants/solidity.js
var un = {
	1: "An `assert` condition failed.",
	17: "Arithmetic operation resulted in underflow or overflow.",
	18: "Division or modulo by zero (e.g. `5 / 0` or `23 % 0`).",
	33: "Attempted to convert to an invalid type.",
	34: "Attempted to access a storage byte array that is incorrectly encoded.",
	49: "Performed `.pop()` on an empty array",
	50: "Array index is out of bounds.",
	65: "Allocated too much memory or created an array which is too large.",
	81: "Attempted to call a zero-initialized variable of internal function type."
}, dn = {
	inputs: [{
		name: "message",
		type: "string"
	}],
	name: "Error",
	type: "error"
}, fn = {
	inputs: [{
		name: "reason",
		type: "uint256"
	}],
	name: "Panic",
	type: "error"
}, pn = class extends S {
	constructor({ offset: e }) {
		super(`Offset \`${e}\` cannot be negative.`, { name: "NegativeOffsetError" });
	}
}, mn = class extends S {
	constructor({ length: e, position: t }) {
		super(`Position \`${t}\` is out of bounds (\`0 < position < ${e}\`).`, { name: "PositionOutOfBoundsError" });
	}
}, hn = class extends S {
	constructor({ count: e, limit: t }) {
		super(`Recursive read limit of \`${t}\` exceeded (recursive read count: \`${e}\`).`, { name: "RecursiveReadLimitExceededError" });
	}
}, gn = {
	bytes: /* @__PURE__ */ new Uint8Array(),
	get dataView() {
		let e = this;
		return e._dataView ?? (e._dataView = new DataView(this.bytes.buffer ?? this.bytes, this.bytes.byteOffset, this.bytes.byteLength)), e._dataView;
	},
	position: 0,
	positionReads: void 0,
	recursiveReadCount: 0,
	recursiveReadLimit: 1e400,
	assertReadLimit() {
		if (this.recursiveReadCount >= this.recursiveReadLimit) throw new hn({
			count: this.recursiveReadCount + 1,
			limit: this.recursiveReadLimit
		});
	},
	assertPosition(e) {
		if (e < 0 || e > this.bytes.length - 1) throw new mn({
			length: this.bytes.length,
			position: e
		});
	},
	decrementPosition(e) {
		if (e < 0) throw new pn({ offset: e });
		let t = this.position - e;
		this.assertPosition(t), this.position = t;
	},
	incrementPosition(e) {
		if (e < 0) throw new pn({ offset: e });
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
		return this.position++, e;
	},
	readBytes(e, t) {
		this.assertReadLimit(), this._touch();
		let n = this.inspectBytes(e);
		return this.position += t ?? e, n;
	},
	readUint8() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint8();
		return this.position += 1, e;
	},
	readUint16() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint16();
		return this.position += 2, e;
	},
	readUint24() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint24();
		return this.position += 3, e;
	},
	readUint32() {
		this.assertReadLimit(), this._touch();
		let e = this.inspectUint32();
		return this.position += 4, e;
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
		let e = this.position >>> 3, t = this.positionReads;
		if (!t || e >= t.length) {
			let n = new Uint8Array(Math.max(e + 1, (t?.length ?? 8) * 2));
			t && n.set(t), t = this.positionReads = n;
		}
		let n = 1 << (this.position & 7);
		t[e] & n ? this.recursiveReadCount++ : t[e] |= n;
	}
};
function _n(e, { recursiveReadLimit: t = 8192 } = {}) {
	let n = Object.create(gn);
	return n.bytes = e, n._dataView = void 0, n.positionReads = void 0, n.recursiveReadLimit = t, n;
}
// node_modules/viem/_esm/utils/encoding/fromBytes.js
function vn(e, t = {}) {
	let n = e;
	if (t.size !== void 0 && (O(n, { size: t.size }), n = D(n)), n.length > 1 || n[0] > 1) throw new Pe(n);
	return !!n[0];
}
function yn(e, t = {}) {
	if (t.size !== void 0 && O(e, { size: t.size }), !t.signed && e.length > 0) {
		let t = 0;
		for (; t < e.length && e[t] === 0;) t++;
		if (e.length - t <= 6) {
			let n = 0;
			for (; t < e.length; t++) n = n * 256 + e[t];
			return n;
		}
	}
	return Be(k(e), t);
}
// node_modules/viem/_esm/utils/abi/decodeAbiParameters.js
function bn(e, t) {
	let n = typeof t == "string" ? M(t) : t, r = _n(n);
	if (x(n) === 0 && e.length > 0) throw new se();
	if (x(t) && x(t) < 32) throw new oe({
		data: typeof t == "string" ? t : k(t),
		params: e,
		size: x(t)
	});
	let i = {
		limit: n.length * 32,
		used: 0
	}, a = 0, o = [];
	for (let t = 0; t < e.length; ++t) {
		let n = xn(e[t]);
		r.position = a, o.push(K(r, n, i, 0)), a += G;
	}
	return o;
}
function xn(e) {
	let t = {
		dynamic: !1,
		kind: "invalid",
		param: e,
		child: void 0,
		length: null,
		components: void 0,
		unnamed: !1,
		size: 0,
		signed: !1
	};
	if (typeof e != "object" || !e) return t;
	let { type: n } = e;
	if (typeof n != "string") return t;
	let r = V(n);
	if (r) {
		let [n, i] = r;
		return t.kind = "array", t.length = n, t.child = xn({
			...e,
			type: i
		}), t.dynamic = n === null || t.child.dynamic, t;
	}
	if (n === "tuple") {
		t.kind = "tuple";
		let { components: n } = e;
		return !Array.isArray(n) || !n.every((e) => typeof e == "object") || (t.components = n.map(xn), t.unnamed = n.length === 0 || n.some(({ name: e }) => !e), t.dynamic = t.components.some(({ dynamic: e }) => e)), t;
	}
	if (n === "address") t.kind = "address";
	else if (n === "bool") t.kind = "bool";
	else if (n.startsWith("bytes")) {
		let [e, r] = n.split("bytes");
		r ? (t.kind = "fixedBytes", t.size = Number.parseInt(r, 10)) : (t.kind = "bytes", t.dynamic = n === "bytes");
	} else n.startsWith("uint") || n.startsWith("int") ? (t.kind = "number", t.signed = n.startsWith("int"), t.size = Number.parseInt(n.split("int")[1] || "256", 10)) : n === "string" && (t.kind = "string", t.dynamic = !0);
	return t;
}
var G = 0;
function K(e, t, n, r) {
	switch (G = 32, t.kind) {
		case "address": return wn(e);
		case "array": return Tn(e, t, n, r);
		case "bool": return En(e);
		case "bytes": return Dn(e, n, r);
		case "fixedBytes": return k(e.readBytes(t.size, 32));
		case "number": return On(e, t);
		case "string": return jn(e, n, r);
		case "tuple": return kn(e, t, n, r);
	}
	let i = t.param.type;
	throw V(i), new we(i, { docsPath: "/docs/contract/decodeAbiParameters" });
}
var Sn;
function q(e) {
	return Cn(e.readBytes(32));
}
function Cn(e, t) {
	let n = 0;
	for (let t = 0; t < 25; t++) n |= e[t];
	return n === 0 && e[25] < 32 ? (e[25] << 16 | e[26] << 8 | e[27]) * 4294967296 + ((e[28] << 24 | e[29] << 16 | e[30] << 8 | e[31]) >>> 0) : yn(e, { signed: t });
}
function wn(e) {
	return Pt(k(e.readBytes(32).subarray(12)));
}
function Tn(e, t, n, r) {
	let i = t.child;
	if (t.length === null) {
		let t = r + q(e), a = t + 32;
		e.setPosition(t);
		let o = q(e), s = 0, c = [];
		for (let t = 0; t < o; ++t) e.setPosition(a + (i.dynamic ? t * 32 : s)), c.push(K(e, i, n, a)), s += G, G === 0 && (e.assertReadLimit(), e._touch());
		return e.setPosition(r + 32), G = 32, c;
	}
	if (i.dynamic) {
		let a = r + q(e), o = [];
		for (let r = 0; r < t.length; ++r) e.setPosition(a + r * 32), o.push(K(e, i, n, a));
		return e.setPosition(r + 32), G = 32, o;
	}
	let a = 0, o = [];
	for (let s = 0; s < t.length; ++s) o.push(K(e, i, n, r + a)), a += G, G === 0 && (e.assertReadLimit(), e._touch());
	return G = a, o;
}
function En(e) {
	let t = e.readBytes(32), n = 0;
	for (let e = 0; e < 31; e++) n |= t[e];
	return n === 0 && t[31] <= 1 ? t[31] === 1 : vn(t, { size: 32 });
}
function Dn(e, t, n) {
	let r = q(e);
	e.setPosition(n + r);
	let i = q(e);
	if (i === 0) return e.setPosition(n + 32), "0x";
	let a = e.readBytes(i);
	if (t.used += i, t.used > t.limit) throw new Mn({ limit: t.limit });
	return e.setPosition(n + 32), k(a);
}
function On(e, t) {
	let { signed: n, size: r } = t, i = e.position, a = e.readBytes(32);
	if (!(r > 48)) return Cn(a, n);
	let o = e.dataView, s = o.getBigUint64(i) << 192n | o.getBigUint64(i + 8) << 128n | o.getBigUint64(i + 16) << 64n | o.getBigUint64(i + 24);
	return n && a[0] >= 128 ? s - (1n << 256n) : s;
}
function kn(e, t, n, r) {
	let { components: i, unnamed: a } = t;
	if (!i) throw An(t.param), new we(t.param.type, { docsPath: "/docs/contract/decodeAbiParameters" });
	let o = a ? [] : {}, s = 0;
	if (t.dynamic) {
		let t = r + q(e);
		for (let r = 0; r < i.length; ++r) {
			let c = i[r];
			e.setPosition(t + s);
			let l = K(e, c, n, t);
			s += G, o[a ? r : c.param.name] = l;
		}
		return e.setPosition(r + 32), G = 32, o;
	}
	for (let t = 0; t < i.length; ++t) {
		let c = i[t], l = K(e, c, n, r);
		o[a ? t : c.param.name] = l, s += G;
	}
	return G = s, o;
}
function An(e) {
	return e.components.length === 0 || e.components.some(({ name: e }) => !e);
}
function jn(e, t, n) {
	let r = n + q(e);
	e.setPosition(r);
	let i = q(e);
	if (i === 0) return e.setPosition(n + 32), "";
	let a = e.readBytes(i, 32);
	if (t.used += i, t.used > t.limit) throw new Mn({ limit: t.limit });
	let o = (Sn ?? (Sn = new TextDecoder("utf-8", { ignoreBOM: !0 }))).decode(a);
	return e.setPosition(n + 32), o;
}
var Mn = class extends S {
	constructor({ limit: e }) {
		super(`Decoded \`bytes\` and \`string\` values exceed the size limit of ${e} bytes.`, { name: "AbiDecodingSizeLimitExceededError" });
	}
};
// node_modules/viem/_esm/utils/abi/decodeErrorResult.js
function Nn(e) {
	let { abi: t, data: n, cause: r } = e, i = H(n, 0, 4);
	if (i === "0x") throw new se({ cause: r });
	let a = [
		...t || [],
		dn,
		fn
	].find((e) => e.type === "error" && i === U(v(e)));
	if (!a) throw new pe(i, {
		docsPath: "/docs/contract/decodeErrorResult",
		cause: r
	});
	return {
		abiItem: a,
		args: "inputs" in a && a.inputs && a.inputs.length > 0 ? bn(a.inputs, H(n, 4)) : void 0,
		errorName: a.name
	};
}
// node_modules/viem/_esm/utils/stringify.js
var Pn = (e, t, n) => JSON.stringify(e, (e, n) => {
	let r = typeof n == "bigint" ? n.toString() : n;
	return typeof t == "function" ? t(e, r) : r;
}, n);
// node_modules/viem/_esm/utils/abi/formatAbiItemWithArgs.js
function Fn({ abiItem: e, args: t, includeFunctionName: n = !0, includeName: r = !1 }) {
	if ("name" in e && "inputs" in e && e.inputs) return `${n ? e.name : ""}(${e.inputs.map((e, n) => `${r && e.name ? `${e.name}: ` : ""}${typeof t[n] == "object" ? Pn(t[n]) : t[n]}`).join(", ")})`;
}
// node_modules/viem/_esm/utils/unit/Value.js
e();
var In = {
	wei: 0,
	gwei: 9,
	szabo: 12,
	finney: 15,
	ether: 18
};
function Ln(e, t = 0) {
	if (!Number.isInteger(t) || t < 0) throw new Un({ decimals: t });
	let n = e.toString(), r = n.startsWith("-");
	r && (n = n.slice(1)), n = n.padStart(t, "0");
	let i = n.length - t, a = n.slice(0, i), o = n.length;
	for (; o > i && n.charCodeAt(o - 1) === 48;) o--;
	let s = n.slice(i, o);
	return `${r ? "-" : ""}${a || "0"}${s ? `.${s}` : ""}`;
}
function Rn(e, t = "wei") {
	return Ln(e, In.ether - In[t]);
}
function zn(e, t = "wei") {
	return Ln(e, In.gwei - In[t]);
}
function Bn(e, t = 0) {
	if (!Number.isInteger(t) || t < 0) throw new Un({ decimals: t });
	if (!/^-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(e)) throw new Hn({ value: e });
	let [n = "", r = "0"] = e.split("."), i = n.startsWith("-");
	if (i && (n = n.slice(1)), n === "" && (n = "0"), r = r.replace(/(0+)$/, ""), t === 0) r.length > 0 && Number.parseInt(r[0], 10) >= 5 && (n = `${BigInt(n) + 1n}`), r = "";
	else if (r.length > t) {
		let e = r.slice(0, t);
		if (Number.parseInt(r.slice(t, t + 1), 10) >= 5) {
			let i = Vn(e);
			i.length > t ? (r = i.slice(1), n = `${BigInt(n) + 1n}`) : r = i;
		} else r = e;
	} else r = r.padEnd(t, "0");
	return BigInt(`${i ? "-" : ""}${n}${r}`);
}
function Vn(e) {
	let t = e.split(""), n = t.length - 1;
	for (; n >= 0;) {
		let e = Number.parseInt(t[n], 10) + 1;
		if (e < 10) return t[n] = String(e), t.join("");
		t[n] = "0", n--;
	}
	return `1${t.join("")}`;
}
var Hn = class extends Error {
	constructor({ value: e }) {
		super(`Value \`${e}\` is not a valid decimal number.`), t(this, "name", "Value.InvalidDecimalNumberError");
	}
}, Un = class extends Error {
	constructor({ decimals: e }) {
		super(`\`decimals\` must be a non-negative integer. Got \`${e}\`.`), t(this, "name", "Value.InvalidDecimalsError");
	}
};
// node_modules/viem/_esm/utils/unit/formatEther.js
function Wn(e, t = "wei") {
	return Rn(e, t);
}
// node_modules/viem/_esm/utils/unit/formatGwei.js
function J(e, t = "wei") {
	return zn(e, t);
}
// node_modules/viem/_esm/errors/stateOverride.js
var Gn = class extends S {
	constructor({ address: e }) {
		super(`State for account "${e}" is set multiple times.`, { name: "AccountStateConflictError" });
	}
}, Kn = class extends S {
	constructor() {
		super("state and stateDiff are set on the same account.", { name: "StateAssignmentConflictError" });
	}
};
function qn(e) {
	return e.reduce((e, { slot: t, value: n }) => `${e}        ${t}: ${n}\n`, "");
}
function Jn(e) {
	return e.reduce((e, { address: t, ...n }) => {
		let r = `${e}    ${t}:\n`;
		return n.nonce && (r += `      nonce: ${n.nonce}\n`), n.balance && (r += `      balance: ${n.balance}\n`), n.code && (r += `      code: ${n.code}\n`), n.state && (r += "      state:\n", r += qn(n.state)), n.stateDiff && (r += "      stateDiff:\n", r += qn(n.stateDiff)), r;
	}, "  State Override:\n").slice(0, -1);
}
// node_modules/viem/_esm/errors/transaction.js
e();
function Yn(e) {
	let t = Object.entries(e).map(([e, t]) => t === void 0 || t === !1 ? null : [e, t]).filter(Boolean), n = t.reduce((e, [t]) => Math.max(e, t.length), 0);
	return t.map(([e, t]) => `  ${`${e}:`.padEnd(n + 1)}  ${t}`).join("\n");
}
var Xn = class extends S {
	constructor({ filledNonce: e, requestedNonce: t }) {
		super("The filled transaction nonce does not match the requested nonce.", {
			metaMessages: [`Requested Nonce: ${t}`, `Filled Nonce: ${e}`],
			name: "FeePayerNonceMismatchError"
		});
	}
}, Zn = class extends S {
	constructor({ v: e }) {
		super(`Invalid \`v\` value "${e}". Expected 27 or 28.`, { name: "InvalidLegacyVError" });
	}
}, Qn = class extends S {
	constructor({ yParity: e }) {
		super(`Invalid \`yParity\` value "${e}". Expected 0 or 1.`, { name: "InvalidYParityError" });
	}
}, $n = class extends S {
	constructor({ transaction: e }) {
		super("Cannot infer a transaction type from provided transaction.", {
			metaMessages: [
				"Provided Transaction:",
				"{",
				Yn(e),
				"}",
				"",
				"To infer the type, either provide:",
				"- a `type` to the Transaction, or",
				"- an EIP-1559 Transaction with `maxFeePerGas`, or",
				"- an EIP-2930 Transaction with `gasPrice` & `accessList`, or",
				"- an EIP-4844 Transaction with `blobs`, `blobVersionedHashes`, `sidecars`, or",
				"- an EIP-7702 Transaction with `authorizationList`, or",
				"- a Legacy Transaction with `gasPrice`"
			],
			name: "InvalidSerializableTransactionError"
		});
	}
}, er = class extends S {
	constructor({ storageKey: e }) {
		super(`Size for storage key "${e}" is invalid. Expected 32 bytes. Got ${Math.floor((e.length - 2) / 2)} bytes.`, { name: "InvalidStorageKeySizeError" });
	}
}, tr = class extends S {
	constructor(e, { account: n, docsPath: r, chain: i, data: a, gas: o, gasPrice: s, maxFeePerGas: c, maxPriorityFeePerGas: l, nonce: u, to: d, value: f }) {
		let p = Yn({
			chain: i && `${i?.name} (id: ${i?.id})`,
			from: n?.address,
			to: d,
			value: f !== void 0 && `${Wn(f)} ${i?.nativeCurrency?.symbol || "ETH"}`,
			data: a,
			gas: o,
			gasPrice: s !== void 0 && `${J(s)} gwei`,
			maxFeePerGas: c !== void 0 && `${J(c)} gwei`,
			maxPriorityFeePerGas: l !== void 0 && `${J(l)} gwei`,
			nonce: u
		});
		super(e.shortMessage, {
			cause: e,
			docsPath: r,
			metaMessages: [
				...e.metaMessages ? [...e.metaMessages, " "] : [],
				"Request Arguments:",
				p
			].filter(Boolean),
			name: "TransactionExecutionError"
		}), t(this, "cause", void 0), this.cause = e;
	}
}, nr = class extends S {
	constructor({ blockHash: e, blockNumber: t, blockTag: n, hash: r, index: i }) {
		let a = "Transaction";
		n && i !== void 0 && (a = `Transaction at block time "${n}" at index "${i}"`), e && i !== void 0 && (a = `Transaction at block hash "${e}" at index "${i}"`), t && i !== void 0 && (a = `Transaction at block number "${t}" at index "${i}"`), r && (a = `Transaction with hash "${r}"`), super(`${a} could not be found.`, { name: "TransactionNotFoundError" });
	}
}, rr = class extends S {
	constructor({ hash: e }) {
		super(`Transaction receipt with hash "${e}" could not be found. The Transaction may not be processed on a block yet.`, { name: "TransactionReceiptNotFoundError" });
	}
}, ir = class extends S {
	constructor({ receipt: e }) {
		super(`Transaction with hash "${e.transactionHash}" reverted.`, {
			metaMessages: [
				"The receipt marked the transaction as \"reverted\". This could mean that the function on the contract you are trying to call threw an error.",
				" ",
				"You can attempt to extract the revert reason by:",
				"- calling the `simulateContract` or `simulateCalls` Action with the `abi` and `functionName` of the contract",
				"- using the `call` Action with raw `data`"
			],
			name: "TransactionReceiptRevertedError"
		}), t(this, "receipt", void 0), this.receipt = e;
	}
}, ar = class extends S {
	constructor({ hash: e }) {
		super(`Timed out while waiting for transaction with hash "${e}" to be confirmed.`, { name: "WaitForTransactionReceiptTimeoutError" });
	}
}, or = (e) => e;
function sr(e) {
	if (e?.reason) return e.reason;
	if (typeof DOMException == "function") return new DOMException("This operation was aborted", "AbortError");
	let t = /* @__PURE__ */ Error("This operation was aborted");
	return t.name = "AbortError", t;
}
function cr(e) {
	return typeof e == "object" && !!e && "name" in e && e.name === "AbortError";
}
var lr = (e) => {
	try {
		let t = new URL(e);
		return !t.username && !t.password ? e : (t.username = "", t.password = "", t.toString());
	} catch {
		return e;
	}
};
// node_modules/viem/_esm/errors/contract.js
e();
var ur = class extends S {
	constructor(e, { account: n, docsPath: r, chain: i, data: a, gas: o, gasPrice: s, maxFeePerGas: c, maxPriorityFeePerGas: l, nonce: u, to: d, value: f, stateOverride: p }) {
		let m = Yn({
			from: (n ? an(n) : void 0)?.address,
			to: d,
			value: f !== void 0 && `${Wn(f)} ${i?.nativeCurrency?.symbol || "ETH"}`,
			data: a,
			gas: o,
			gasPrice: s !== void 0 && `${J(s)} gwei`,
			maxFeePerGas: c !== void 0 && `${J(c)} gwei`,
			maxPriorityFeePerGas: l !== void 0 && `${J(l)} gwei`,
			nonce: u
		});
		p && (m += `\n${Jn(p)}`), super(e.shortMessage, {
			cause: e,
			docsPath: r,
			metaMessages: [
				...e.metaMessages ? [...e.metaMessages, " "] : [],
				"Raw Call Arguments:",
				m
			].filter(Boolean),
			name: "CallExecutionError"
		}), t(this, "cause", void 0), this.cause = e;
	}
}, dr = class extends S {
	constructor(e, { abi: n, args: r, contractAddress: i, docsPath: a, functionName: o, sender: s }) {
		let c = W({
			abi: n,
			args: r,
			name: o
		}), l = c ? Fn({
			abiItem: c,
			args: r,
			includeFunctionName: !1,
			includeName: !1
		}) : void 0, u = c ? v(c, { includeName: !0 }) : void 0, d = Yn({
			address: i && or(i),
			function: u,
			args: l && l !== "()" && `${[...Array(o?.length ?? 0).keys()].map(() => " ").join("")}${l}`,
			sender: s
		});
		super(e.shortMessage || `An unknown error occurred while executing the contract function "${o}".`, {
			cause: e,
			docsPath: a,
			metaMessages: [
				...e.metaMessages ? [...e.metaMessages, " "] : [],
				d && "Contract Call:",
				d
			].filter(Boolean),
			name: "ContractFunctionExecutionError"
		}), t(this, "abi", void 0), t(this, "args", void 0), t(this, "cause", void 0), t(this, "contractAddress", void 0), t(this, "formattedArgs", void 0), t(this, "functionName", void 0), t(this, "sender", void 0), this.abi = n, this.args = r, this.cause = e, this.contractAddress = i, this.functionName = o, this.sender = s;
	}
}, fr = class extends S {
	constructor({ abi: e, data: n, functionName: r, message: i, cause: a }) {
		let o, s, c, l;
		if (n && n !== "0x") try {
			s = Nn({
				abi: e,
				data: n,
				cause: a
			});
			let { abiItem: t, errorName: r, args: i } = s;
			if (r === "Error") l = i[0];
			else if (r === "Panic") {
				let [e] = i;
				l = un[e];
			} else {
				let e = t ? v(t, { includeName: !0 }) : void 0, n = t && i ? Fn({
					abiItem: t,
					args: i,
					includeFunctionName: !1,
					includeName: !1
				}) : void 0;
				c = [e ? `Error: ${e}` : "", n && n !== "()" ? `       ${[...Array(r?.length ?? 0).keys()].map(() => " ").join("")}${n}` : ""];
			}
		} catch (e) {
			o = e;
		}
		else i && (l = i);
		let u;
		o instanceof pe && (u = o.signature, c = [
			`Unable to decode signature "${u}" as it was not found on the provided ABI.`,
			"Make sure you are using the correct ABI and that the error exists on it.",
			`You can look up the decoded signature here: https://4byte.sourcify.dev/?q=${u}.`
		]), super(l && l !== "execution reverted" || u ? [`The contract function "${r}" reverted with the following ${u ? "signature" : "reason"}:`, l || u].join("\n") : `The contract function "${r}" reverted.`, {
			cause: o ?? a,
			metaMessages: c,
			name: "ContractFunctionRevertedError"
		}), t(this, "data", void 0), t(this, "raw", void 0), t(this, "reason", void 0), t(this, "signature", void 0), this.data = s, this.raw = n, this.reason = l, this.signature = u;
	}
}, pr = class extends S {
	constructor({ functionName: e, cause: t }) {
		super(`The contract function "${e}" returned no data ("0x").`, {
			metaMessages: [
				"This could be due to any of the following:",
				`  - The contract does not have the function "${e}",`,
				"  - The parameters passed to the contract function may be invalid, or",
				"  - The address is not a contract."
			],
			name: "ContractFunctionZeroDataError",
			cause: t
		});
	}
}, mr = class extends S {
	constructor({ factory: e }) {
		super(`Deployment for counterfactual contract call failed${e ? ` for factory "${e}".` : ""}`, {
			metaMessages: [
				"Please ensure:",
				"- The `factory` is a valid contract deployment factory (ie. Create2 Factory, ERC-4337 Factory, etc).",
				"- The `factoryData` is a valid encoded function call for contract deployment function on the factory."
			],
			name: "CounterfactualDeploymentFailedError"
		});
	}
}, hr = class extends S {
	constructor({ data: e, message: n }) {
		super(n || "", { name: "RawContractError" }), t(this, "code", 3), t(this, "data", void 0), this.data = e;
	}
};
// node_modules/viem/_esm/errors/request.js
e();
var gr = class extends S {
	constructor({ body: e, cause: n, details: r, headers: i, status: a, url: o }) {
		super("HTTP request failed.", {
			cause: n,
			details: r,
			metaMessages: [
				a && `Status: ${a}`,
				`URL: ${lr(o)}`,
				e && `Request body: ${Pn(e)}`
			].filter(Boolean),
			name: "HttpRequestError"
		}), t(this, "body", void 0), t(this, "headers", void 0), t(this, "status", void 0), t(this, "url", void 0), this.body = e, this.headers = i, this.status = a, this.url = o;
	}
}, _r = class extends S {
	constructor({ maxSize: e, size: n }) {
		super("HTTP response body exceeded the size limit.", {
			metaMessages: [`Max: ${e} bytes`, `Received: ${n} bytes`],
			name: "ResponseBodyTooLargeError"
		}), t(this, "maxSize", void 0), t(this, "size", void 0), this.maxSize = e, this.size = n;
	}
}, vr = class extends S {
	constructor({ body: e, error: n, headers: r, status: i, url: a }) {
		super("RPC Request failed.", {
			cause: n,
			details: n.message,
			metaMessages: [
				i && `Status: ${i}`,
				`URL: ${lr(a)}`,
				`Request body: ${Pn(e)}`
			].filter(Boolean),
			name: "RpcRequestError"
		}), t(this, "code", void 0), t(this, "data", void 0), t(this, "headers", void 0), t(this, "status", void 0), t(this, "url", void 0), this.code = n.code, this.data = n.data, this.headers = r, this.status = i, this.url = a;
	}
}, yr = class extends S {
	constructor({ body: e, url: n }) {
		super("The request took too long to respond.", {
			details: "The request timed out.",
			metaMessages: [`URL: ${lr(n)}`, `Request body: ${Pn(e)}`],
			name: "TimeoutError"
		}), t(this, "url", void 0), this.url = n;
	}
};
// node_modules/viem/_esm/errors/node.js
e();
var Y = class extends S {
	constructor({ cause: e, message: t } = {}) {
		let n = t?.replace("execution reverted: ", "")?.replace("execution reverted", "");
		super(`Execution reverted ${n ? `with reason: ${n}` : "for an unknown reason"}.`, {
			cause: e,
			name: "ExecutionRevertedError"
		});
	}
};
t(Y, "code", 3), t(Y, "nodeMessage", /execution reverted|gas required exceeds allowance/);
var br = class extends S {
	constructor({ cause: e, maxFeePerGas: t } = {}) {
		super(`The fee cap (\`maxFeePerGas\`${typeof t == "bigint" ? ` = ${J(t)} gwei` : ""}) cannot be higher than the maximum allowed value (2^256-1).`, {
			cause: e,
			name: "FeeCapTooHighError"
		});
	}
};
t(br, "nodeMessage", /max fee per gas higher than 2\^256-1|fee cap higher than 2\^256-1/);
var xr = class extends S {
	constructor({ cause: e, maxFeePerGas: t } = {}) {
		super(`The fee cap (\`maxFeePerGas\`${typeof t == "bigint" ? ` = ${J(t)} gwei` : ""}) cannot be lower than the block base fee.`, {
			cause: e,
			name: "FeeCapTooLowError"
		});
	}
};
t(xr, "nodeMessage", /max fee per gas less than block base fee|fee cap less than block base fee|transaction is outdated/);
var Sr = class extends S {
	constructor({ cause: e, nonce: t } = {}) {
		super(`Nonce provided for the transaction ${t ? `(${t}) ` : ""}is higher than the next one expected.`, {
			cause: e,
			name: "NonceTooHighError"
		});
	}
};
t(Sr, "nodeMessage", /nonce too high/);
var Cr = class extends S {
	constructor({ cause: e, nonce: t } = {}) {
		super([`Nonce provided for the transaction ${t ? `(${t}) ` : ""}is lower than the current nonce of the account.`, "Try increasing the nonce or find the latest nonce with `getTransactionCount`."].join("\n"), {
			cause: e,
			name: "NonceTooLowError"
		});
	}
};
t(Cr, "nodeMessage", /nonce too low|transaction already imported|already known/);
var wr = class extends S {
	constructor({ cause: e, nonce: t } = {}) {
		super(`Nonce provided for the transaction ${t ? `(${t}) ` : ""}exceeds the maximum allowed nonce.`, {
			cause: e,
			name: "NonceMaxValueError"
		});
	}
};
t(wr, "nodeMessage", /nonce has max value/);
var Tr = class extends S {
	constructor({ cause: e } = {}) {
		super("The total cost (gas * gas fee + value) of executing this transaction exceeds the balance of the account.", {
			cause: e,
			metaMessages: [
				"This error could arise when the account does not have enough funds to:",
				" - pay for the total gas fee,",
				" - pay for the value to send.",
				" ",
				"The cost of the transaction is calculated as `gas * gas fee + value`, where:",
				" - `gas` is the amount of gas needed for transaction to execute,",
				" - `gas fee` is the gas fee,",
				" - `value` is the amount of ether to send to the recipient."
			],
			name: "InsufficientFundsError"
		});
	}
};
t(Tr, "nodeMessage", /insufficient funds|exceeds transaction sender account balance|outoffunds/);
var Er = class extends S {
	constructor({ cause: e, gas: t } = {}) {
		super(`The amount of gas ${t ? `(${t}) ` : ""}provided for the transaction exceeds the limit allowed for the block.`, {
			cause: e,
			name: "IntrinsicGasTooHighError"
		});
	}
};
t(Er, "nodeMessage", /intrinsic gas too high|gas limit reached/);
var Dr = class extends S {
	constructor({ cause: e, gas: t } = {}) {
		super(`The amount of gas ${t ? `(${t}) ` : ""}provided for the transaction is too low.`, {
			cause: e,
			name: "IntrinsicGasTooLowError"
		});
	}
};
t(Dr, "nodeMessage", /intrinsic gas too low/);
var Or = class extends S {
	constructor({ cause: e }) {
		super("The transaction type is not supported for this chain.", {
			cause: e,
			name: "TransactionTypeNotSupportedError"
		});
	}
};
t(Or, "nodeMessage", /transaction type not valid/);
var kr = class extends S {
	constructor({ cause: e, maxPriorityFeePerGas: t, maxFeePerGas: n } = {}) {
		super([`The provided tip (\`maxPriorityFeePerGas\`${typeof t == "bigint" ? ` = ${J(t)} gwei` : ""}) cannot be higher than the fee cap (\`maxFeePerGas\`${typeof n == "bigint" ? ` = ${J(n)} gwei` : ""}).`].join("\n"), {
			cause: e,
			name: "TipAboveFeeCapError"
		});
	}
};
t(kr, "nodeMessage", /max priority fee per gas higher than max fee per gas|tip higher than fee cap/);
var Ar = class extends S {
	constructor({ cause: e }) {
		super(`An error occurred while executing: ${e?.shortMessage}`, {
			cause: e,
			name: "UnknownNodeError"
		});
	}
};
// node_modules/viem/_esm/utils/errors/getNodeError.js
function jr(e, t) {
	let n = (e.details || "").toLowerCase(), r = e instanceof S ? e.walk((e) => e?.code === Y.code) : e;
	return r instanceof S ? new Y({
		cause: e,
		message: r.details
	}) : Y.nodeMessage.test(n) ? new Y({
		cause: e,
		message: e.details
	}) : br.nodeMessage.test(n) ? new br({
		cause: e,
		maxFeePerGas: t?.maxFeePerGas
	}) : xr.nodeMessage.test(n) ? new xr({
		cause: e,
		maxFeePerGas: t?.maxFeePerGas
	}) : Sr.nodeMessage.test(n) ? new Sr({
		cause: e,
		nonce: t?.nonce
	}) : Cr.nodeMessage.test(n) ? new Cr({
		cause: e,
		nonce: t?.nonce
	}) : wr.nodeMessage.test(n) ? new wr({
		cause: e,
		nonce: t?.nonce
	}) : Tr.nodeMessage.test(n) ? new Tr({ cause: e }) : Er.nodeMessage.test(n) ? new Er({
		cause: e,
		gas: t?.gas
	}) : Dr.nodeMessage.test(n) ? new Dr({
		cause: e,
		gas: t?.gas
	}) : Or.nodeMessage.test(n) ? new Or({ cause: e }) : kr.nodeMessage.test(n) ? new kr({
		cause: e,
		maxFeePerGas: t?.maxFeePerGas,
		maxPriorityFeePerGas: t?.maxPriorityFeePerGas
	}) : new Ar({ cause: e });
}
// node_modules/viem/_esm/utils/formatters/extract.js
function Mr(e, { format: t }) {
	if (!t) return {};
	let n = {};
	function r(t) {
		let i = Object.keys(t);
		for (let a of i) a in e && (n[a] = e[a]), t[a] && typeof t[a] == "object" && !Array.isArray(t[a]) && r(t[a]);
	}
	return r(t(e || {})), n;
}
// node_modules/viem/_esm/utils/formatters/transactionRequest.js
var Nr = {
	legacy: "0x0",
	eip2930: "0x1",
	eip1559: "0x2",
	eip4844: "0x3",
	eip7702: "0x4"
};
function Pr(e, t) {
	let n = {};
	return e.authorizationList !== void 0 && (n.authorizationList = Fr(e.authorizationList)), e.accessList !== void 0 && (n.accessList = e.accessList), e.blobVersionedHashes !== void 0 && (n.blobVersionedHashes = e.blobVersionedHashes), e.blobs !== void 0 && (n.blobs = typeof e.blobs[0] == "string" ? e.blobs : e.blobs.map((e) => k(e))), e.data !== void 0 && (n.data = e.data), e.account && (n.from = e.account.address), e.from !== void 0 && (n.from = e.from), e.gas !== void 0 && (n.gas = A(e.gas)), e.gasPrice !== void 0 && (n.gasPrice = A(e.gasPrice)), e.maxFeePerBlobGas !== void 0 && (n.maxFeePerBlobGas = A(e.maxFeePerBlobGas)), e.maxFeePerGas !== void 0 && (n.maxFeePerGas = A(e.maxFeePerGas)), e.maxPriorityFeePerGas !== void 0 && (n.maxPriorityFeePerGas = A(e.maxPriorityFeePerGas)), e.nonce !== void 0 && (n.nonce = A(e.nonce)), e.to !== void 0 && (n.to = e.to), e.type !== void 0 && (n.type = Nr[e.type]), e.value !== void 0 && (n.value = A(e.value)), n;
}
function Fr(e) {
	return e.map((e) => ({
		address: e.address,
		r: e.r ? A(BigInt(e.r)) : e.r,
		s: e.s ? A(BigInt(e.s)) : e.s,
		chainId: A(e.chainId),
		nonce: A(e.nonce),
		...e.yParity === void 0 ? {} : { yParity: A(e.yParity) },
		...e.v !== void 0 && e.yParity === void 0 ? { v: A(e.v) } : {}
	}));
}
// node_modules/viem/_esm/utils/stateOverride.js
function Ir(e) {
	if (e && e.length !== 0) return e.reduce((e, { slot: t, value: n }) => {
		if (t.length !== 66) throw new Ae({
			size: t.length,
			targetSize: 66,
			type: "hex"
		});
		if (n.length !== 66) throw new Ae({
			size: n.length,
			targetSize: 66,
			type: "hex"
		});
		return e[t] = n, e;
	}, {});
}
function Lr(e) {
	let { balance: t, nonce: n, state: r, stateDiff: i, code: a } = e, o = {};
	if (a !== void 0 && (o.code = a), t !== void 0 && (o.balance = A(t)), n !== void 0 && (o.nonce = A(n)), r !== void 0 && (o.state = Ir(r)), i !== void 0) {
		if (o.state) throw new Kn();
		o.stateDiff = Ir(i);
	}
	return o;
}
function Rr(e) {
	if (!e) return;
	let t = {}, n = /* @__PURE__ */ new Set();
	for (let { address: r, ...i } of e) {
		if (!I(r, { strict: !1 })) throw new F({ address: r });
		let e = r.toLowerCase();
		if (n.has(e)) throw new Gn({ address: r });
		n.add(e), t[r] = Lr(i);
	}
	return t;
}
2n ** (8n - 1n) - 1n, 2n ** (16n - 1n) - 1n, 2n ** (24n - 1n) - 1n, 2n ** (32n - 1n) - 1n, 2n ** (40n - 1n) - 1n, 2n ** (48n - 1n) - 1n, 2n ** (56n - 1n) - 1n, 2n ** (64n - 1n) - 1n, 2n ** (72n - 1n) - 1n, 2n ** (80n - 1n) - 1n, 2n ** (88n - 1n) - 1n, 2n ** (96n - 1n) - 1n, 2n ** (104n - 1n) - 1n, 2n ** (112n - 1n) - 1n, 2n ** (120n - 1n) - 1n, 2n ** (128n - 1n) - 1n, 2n ** (136n - 1n) - 1n, 2n ** (144n - 1n) - 1n, 2n ** (152n - 1n) - 1n, 2n ** (160n - 1n) - 1n, 2n ** (168n - 1n) - 1n, 2n ** (176n - 1n) - 1n, 2n ** (184n - 1n) - 1n, 2n ** (192n - 1n) - 1n, 2n ** (200n - 1n) - 1n, 2n ** (208n - 1n) - 1n, 2n ** (216n - 1n) - 1n, 2n ** (224n - 1n) - 1n, 2n ** (232n - 1n) - 1n, 2n ** (240n - 1n) - 1n, 2n ** (248n - 1n) - 1n, 2n ** (256n - 1n) - 1n, -(2n ** (8n - 1n)), -(2n ** (16n - 1n)), -(2n ** (24n - 1n)), -(2n ** (32n - 1n)), -(2n ** (40n - 1n)), -(2n ** (48n - 1n)), -(2n ** (56n - 1n)), -(2n ** (64n - 1n)), -(2n ** (72n - 1n)), -(2n ** (80n - 1n)), -(2n ** (88n - 1n)), -(2n ** (96n - 1n)), -(2n ** (104n - 1n)), -(2n ** (112n - 1n)), -(2n ** (120n - 1n)), -(2n ** (128n - 1n)), -(2n ** (136n - 1n)), -(2n ** (144n - 1n)), -(2n ** (152n - 1n)), -(2n ** (160n - 1n)), -(2n ** (168n - 1n)), -(2n ** (176n - 1n)), -(2n ** (184n - 1n)), -(2n ** (192n - 1n)), -(2n ** (200n - 1n)), -(2n ** (208n - 1n)), -(2n ** (216n - 1n)), -(2n ** (224n - 1n)), -(2n ** (232n - 1n)), -(2n ** (240n - 1n)), -(2n ** (248n - 1n)), -(2n ** (256n - 1n));
var zr = 2n ** 256n - 1n;
// node_modules/viem/_esm/utils/transaction/assertRequest.js
function Br(e) {
	let { account: t, maxFeePerGas: n, maxPriorityFeePerGas: r, to: i } = e, a = t ? an(t) : void 0;
	if (a && !I(a.address)) throw new F({ address: a.address });
	if (i && !I(i)) throw new F({ address: i });
	if (n && n > zr) throw new br({ maxFeePerGas: n });
	if (typeof r == "bigint" && typeof n == "bigint" && r > n) throw new kr({
		maxFeePerGas: n,
		maxPriorityFeePerGas: r
	});
}
// node_modules/viem/_esm/utils/block/formatBlockParameter.js
function Vr(e) {
	let { blockHash: t, blockNumber: n, blockTag: r, requireCanonical: i } = e;
	if (i !== void 0 && !t) throw new S("`requireCanonical` can only be provided when `blockHash` is set.");
	return t ? i ? {
		blockHash: t,
		requireCanonical: i
	} : { blockHash: t } : typeof n == "bigint" ? A(n) : r ?? "latest";
}
// node_modules/viem/_esm/errors/chain.js
var Hr = class extends S {
	constructor({ blockNumber: e, chain: t, contract: n }) {
		super(`Chain "${t.name}" does not support contract "${n.name}".`, {
			metaMessages: ["This could be due to any of the following:", ...e !== void 0 && n.blockCreated !== void 0 && n.blockCreated > e ? [`- The contract "${n.name}" was not deployed until block ${n.blockCreated} (current block ${e}).`] : [`- The chain does not have the contract "${n.name}" configured.`]],
			name: "ChainDoesNotSupportContract"
		});
	}
}, Ur = class extends S {
	constructor({ chain: e, currentChainId: t }) {
		super(`The current chain of the wallet (id: ${t}) does not match the target chain for the transaction (id: ${e.id} – ${e.name}).`, {
			metaMessages: [`Current Chain ID:  ${t}`, `Expected Chain ID: ${e.id} – ${e.name}`],
			name: "ChainMismatchError"
		});
	}
}, Wr = class extends S {
	constructor() {
		super("No chain was provided to the request.\nPlease provide a chain with the `chain` argument on the Action, or by supplying a `chain` to WalletClient.", { name: "ChainNotFoundError" });
	}
}, Gr = class extends S {
	constructor() {
		super("No chain was provided to the Client.", { name: "ClientChainNotConfiguredError" });
	}
}, Kr = class extends S {
	constructor({ chainId: e }) {
		super(typeof e == "number" ? `Chain ID "${e}" is invalid.` : "Chain ID is invalid.", { name: "InvalidChainIdError" });
	}
};
// node_modules/viem/_esm/utils/address/isAddressEqual.js
function qr(e, t) {
	if (!I(e, { strict: !1 })) throw new F({ address: e });
	if (!I(t, { strict: !1 })) throw new F({ address: t });
	return e.toLowerCase() === t.toLowerCase();
}
// node_modules/viem/_esm/utils/abi/decodeFunctionResult.js
var Jr = "/docs/contract/decodeFunctionResult";
function Yr(e) {
	let { abi: t, args: n, functionName: r, data: i } = e, a = t[0];
	if (r) {
		let e = W({
			abi: t,
			args: n,
			name: r
		});
		if (!e) throw new w(r, { docsPath: Jr });
		a = e;
	}
	if (a.type !== "function") throw new w(void 0, { docsPath: Jr });
	if (!a.outputs) throw new _e(a.name, { docsPath: Jr });
	let o = bn(a.outputs, i);
	if (o && o.length > 1) return o;
	if (o && o.length === 1) return o[0];
}
// node_modules/viem/node_modules/ox/_esm/core/version.js
var Xr = "0.1.1";
// node_modules/viem/node_modules/ox/_esm/core/internal/errors.js
function Zr() {
	return Xr;
}
function Qr(e) {
	if (!e) return "";
	let t = Object.entries(e).map(([e, t]) => t === void 0 || t === !1 ? null : [e, t]).filter(Boolean), n = t.reduce((e, [t]) => Math.max(e, t.length), 0);
	return t.map(([e, t]) => `  ${`${e}:`.padEnd(n + 1)}  ${t}`).join("\n");
}
// node_modules/viem/node_modules/ox/_esm/core/Errors.js
var X = class e extends Error {
	static setStaticOptions(t) {
		e.prototype.docsOrigin = t.docsOrigin, e.prototype.showVersion = t.showVersion, e.prototype.version = t.version;
	}
	constructor(t, n = {}) {
		let r = (() => {
			if (n.cause instanceof e) {
				if (n.cause.details) return n.cause.details;
				if (n.cause.shortMessage) return n.cause.shortMessage;
			}
			return n.cause && "details" in n.cause && typeof n.cause.details == "string" ? n.cause.details : n.cause?.message ? n.cause.message : n.details;
		})(), i = n.cause instanceof e && n.cause.docsPath || n.docsPath, a = n.docsOrigin ?? e.prototype.docsOrigin, o = `${a}${i ?? ""}`, s = !!(n.version ?? e.prototype.showVersion), c = n.version ?? e.prototype.version, l = [
			t || "An error occurred.",
			...n.metaMessages ? ["", ...n.metaMessages] : [],
			...r || i || s ? [
				"",
				r ? `Details: ${r}` : void 0,
				i ? `See: ${o}` : void 0,
				s ? `Version: ${c}` : void 0
			] : []
		].filter((e) => typeof e == "string").join("\n");
		super(l, n.cause ? { cause: n.cause } : void 0), Object.defineProperty(this, "details", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "docs", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "docsOrigin", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "docsPath", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "shortMessage", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "showVersion", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "version", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "cause", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "BaseError"
		}), this.cause = n.cause, this.details = r, this.docs = o, this.docsOrigin = a, this.docsPath = i, this.shortMessage = t, this.showVersion = s, this.version = c;
	}
	walk(e) {
		return $r(this, e);
	}
};
Object.defineProperty(X, "defaultStaticOptions", {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: {
		docsOrigin: "https://oxlib.sh",
		showVersion: !1,
		version: `ox@${Zr()}`
	}
}), X.setStaticOptions(X.defaultStaticOptions);
function $r(e, t) {
	return t?.(e) ? e : e && typeof e == "object" && "cause" in e && e.cause ? $r(e.cause, t) : t ? null : e;
}
// node_modules/viem/node_modules/ox/_esm/core/internal/hex.js
function ei(e, t) {
	if (Q(e) > t) throw new Ti({
		givenSize: Q(e),
		maxSize: t
	});
}
function ti(e, t) {
	if (typeof t == "number" && t > 0 && t > Q(e) - 1) throw new Ei({
		offset: t,
		position: "start",
		size: Q(e)
	});
}
function ni(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && Q(e) !== n - t) throw new Ei({
		offset: n,
		position: "end",
		size: Q(e)
	});
}
function ri(e, t = {}) {
	let { dir: n, size: r = 32 } = t;
	if (r === 0) return e;
	let i = e.replace("0x", "");
	if (i.length > r * 2) throw new Di({
		size: Math.ceil(i.length / 2),
		targetSize: r,
		type: "Hex"
	});
	return `0x${i[n === "right" ? "padEnd" : "padStart"](r * 2, "0")}`;
}
// node_modules/viem/node_modules/ox/_esm/core/Json.js
var ii = "#__bigint";
function ai(e, t, n) {
	return JSON.stringify(e, (e, n) => typeof t == "function" ? t(e, n) : typeof n == "bigint" ? n.toString() + ii : n, n);
}
// node_modules/viem/node_modules/ox/_esm/core/Hex.js
var oi = /*#__PURE__*/ new TextEncoder(), si = /*#__PURE__*/ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0")), ci = /^0x[0-9a-fA-F]*$/;
function li(e, t = {}) {
	let { even: n = !1, strict: r = !1 } = t;
	if (!e || typeof e != "string") throw new Si(e);
	if (r && !ci.test(e) || !e.startsWith("0x")) throw new Ci(e);
	if (n && e.length % 2 != 0) throw new wi(e);
}
function ui(...e) {
	return `0x${e.reduce((e, t) => e + t.replace("0x", ""), "")}`;
}
function di(e) {
	return e instanceof Uint8Array ? pi(e) : Array.isArray(e) ? pi(new Uint8Array(e)) : e;
}
function fi(e, t = {}) {
	let n = `0x${Number(e)}`;
	return typeof t.size == "number" ? (ei(n, t.size), hi(n, t.size)) : n;
}
function pi(e, t = {}) {
	let n = "";
	for (let t = 0; t < e.length; t++) n += si[e[t]];
	let r = `0x${n}`;
	return typeof t.size == "number" ? (ei(r, t.size), gi(r, t.size)) : r;
}
function Z(e, t = {}) {
	let { signed: n, size: r } = t, i = BigInt(e), a;
	r ? a = n ? (1n << BigInt(r) * 8n - 1n) - 1n : 2n ** (BigInt(r) * 8n) - 1n : typeof e == "number" && (a = BigInt(2 ** 53 - 1));
	let o = r && typeof a == "bigint" && n ? -a - 1n : 0;
	if (a && i > a || i < o) {
		let t = typeof e == "bigint" ? "n" : "";
		throw new xi({
			max: a ? `${a}${t}` : void 0,
			min: `${o}${t}`,
			signed: n,
			size: r,
			value: `${e}${t}`
		});
	}
	let s = `0x${(n && i < 0 ? BigInt.asUintN(r * 8, BigInt(i)) : i).toString(16)}`;
	return r ? hi(s, r) : s;
}
function mi(e, t = {}) {
	return pi(oi.encode(e), t);
}
function hi(e, t) {
	return ri(e, {
		dir: "left",
		size: t
	});
}
function gi(e, t) {
	return ri(e, {
		dir: "right",
		size: t
	});
}
function _i(e, t, n, r = {}) {
	let { strict: i } = r;
	ti(e, t);
	let a = `0x${e.replace("0x", "").slice((t ?? 0) * 2, (n ?? e.length) * 2)}`;
	return i && ni(a, t, n), a;
}
function Q(e) {
	return Math.ceil((e.length - 2) / 2);
}
function vi(e, t = {}) {
	let { signed: n } = t;
	t.size && ei(e, t.size);
	let r = BigInt(e);
	if (!n) return r;
	let i = (1n << BigInt(Q(e)) * 8n) - 1n;
	return r <= i >> 1n ? r : r - i - 1n;
}
function yi(e, t = {}) {
	let { signed: n, size: r } = t;
	return Number(!n && !r ? e : vi(e, t));
}
function bi(e, t = {}) {
	let { even: n = !1, strict: r = !1 } = t;
	try {
		return li(e, {
			even: n,
			strict: r
		}), !0;
	} catch {
		return !1;
	}
}
var xi = class extends X {
	constructor({ max: e, min: t, signed: n, size: r, value: i }) {
		super(`Number \`${i}\` is not in safe${r ? ` ${r * 8}-bit` : ""}${n ? " signed" : " unsigned"} integer range ${e ? `(\`${t}\` to \`${e}\`)` : `(above \`${t}\`)`}`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.IntegerOutOfRangeError"
		});
	}
}, Si = class extends X {
	constructor(e) {
		super(`Value \`${typeof e == "object" ? ai(e) : e}\` of type \`${typeof e}\` is an invalid hex type.`, { metaMessages: ["Hex types must be represented as `\"0x${string}\"`."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexTypeError"
		});
	}
}, Ci = class extends X {
	constructor(e) {
		super(`Value \`${e}\` is an invalid hex value.`, { metaMessages: ["Hex values must start with `\"0x\"` and contain only hexadecimal characters (0-9, a-f, A-F)."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexValueError"
		});
	}
}, wi = class extends X {
	constructor(e) {
		super(`Hex value \`"${e}"\` is an odd length (${e.length - 2} nibbles).`, { metaMessages: ["It must be an even length."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidLengthError"
		});
	}
}, Ti = class extends X {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeOverflowError"
		});
	}
}, Ei = class extends X {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset \`${e}\` is out-of-bounds (size: \`${n}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SliceOffsetOutOfBoundsError"
		});
	}
}, Di = class extends X {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (\`${e}\`) exceeds padding size (\`${t}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeExceedsPaddingSizeError"
		});
	}
};
// node_modules/viem/node_modules/ox/_esm/core/Withdrawal.js
function Oi(e) {
	return {
		address: e.address,
		amount: Z(e.amount),
		index: Z(e.index),
		validatorIndex: Z(e.validatorIndex)
	};
}
// node_modules/viem/node_modules/ox/_esm/core/BlockOverrides.js
function ki(e) {
	return {
		...typeof e.baseFeePerGas == "bigint" && { baseFeePerGas: Z(e.baseFeePerGas) },
		...typeof e.blobBaseFee == "bigint" && { blobBaseFee: Z(e.blobBaseFee) },
		...typeof e.feeRecipient == "string" && { feeRecipient: e.feeRecipient },
		...typeof e.gasLimit == "bigint" && { gasLimit: Z(e.gasLimit) },
		...typeof e.number == "bigint" && { number: Z(e.number) },
		...typeof e.prevRandao == "bigint" && { prevRandao: Z(e.prevRandao) },
		...typeof e.time == "bigint" && { time: Z(e.time) },
		...e.withdrawals && { withdrawals: e.withdrawals.map(Oi) }
	};
}
// node_modules/viem/_esm/constants/abis.js
var Ai = [
	{
		inputs: [{
			components: [
				{
					name: "target",
					type: "address"
				},
				{
					name: "allowFailure",
					type: "bool"
				},
				{
					name: "callData",
					type: "bytes"
				}
			],
			name: "calls",
			type: "tuple[]"
		}],
		name: "aggregate3",
		outputs: [{
			components: [{
				name: "success",
				type: "bool"
			}, {
				name: "returnData",
				type: "bytes"
			}],
			name: "returnData",
			type: "tuple[]"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "addr",
			type: "address"
		}],
		name: "getEthBalance",
		outputs: [{
			name: "balance",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [],
		name: "getCurrentBlockTimestamp",
		outputs: [{
			internalType: "uint256",
			name: "timestamp",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	}
], ji = [{
	name: "query",
	type: "function",
	stateMutability: "view",
	inputs: [{
		type: "tuple[]",
		name: "queries",
		components: [
			{
				type: "address",
				name: "sender"
			},
			{
				type: "string[]",
				name: "urls"
			},
			{
				type: "bytes",
				name: "data"
			}
		]
	}],
	outputs: [{
		type: "bool[]",
		name: "failures"
	}, {
		type: "bytes[]",
		name: "responses"
	}]
}, {
	name: "HttpError",
	type: "error",
	inputs: [{
		type: "uint16",
		name: "status"
	}, {
		type: "string",
		name: "message"
	}]
}], Mi = [
	{
		inputs: [{
			name: "dns",
			type: "bytes"
		}],
		name: "DNSDecodingFailed",
		type: "error"
	},
	{
		inputs: [{
			name: "ens",
			type: "string"
		}],
		name: "DNSEncodingFailed",
		type: "error"
	},
	{
		inputs: [],
		name: "EmptyAddress",
		type: "error"
	},
	{
		inputs: [{
			name: "status",
			type: "uint16"
		}, {
			name: "message",
			type: "string"
		}],
		name: "HttpError",
		type: "error"
	},
	{
		inputs: [],
		name: "InvalidBatchGatewayResponse",
		type: "error"
	},
	{
		inputs: [{
			name: "errorData",
			type: "bytes"
		}],
		name: "ResolverError",
		type: "error"
	},
	{
		inputs: [{
			name: "name",
			type: "bytes"
		}, {
			name: "resolver",
			type: "address"
		}],
		name: "ResolverNotContract",
		type: "error"
	},
	{
		inputs: [{
			name: "name",
			type: "bytes"
		}],
		name: "ResolverNotFound",
		type: "error"
	},
	{
		inputs: [{
			name: "primary",
			type: "string"
		}, {
			name: "primaryAddress",
			type: "bytes"
		}],
		name: "ReverseAddressMismatch",
		type: "error"
	},
	{
		inputs: [{
			internalType: "bytes4",
			name: "selector",
			type: "bytes4"
		}],
		name: "UnsupportedResolverProfile",
		type: "error"
	}
], Ni = [...Mi, {
	name: "resolveWithGateways",
	type: "function",
	stateMutability: "view",
	inputs: [
		{
			name: "name",
			type: "bytes"
		},
		{
			name: "data",
			type: "bytes"
		},
		{
			name: "gateways",
			type: "string[]"
		}
	],
	outputs: [{
		name: "",
		type: "bytes"
	}, {
		name: "address",
		type: "address"
	}]
}], Pi = [...Mi, {
	name: "reverseWithGateways",
	type: "function",
	stateMutability: "view",
	inputs: [
		{
			type: "bytes",
			name: "reverseName"
		},
		{
			type: "uint256",
			name: "coinType"
		},
		{
			type: "string[]",
			name: "gateways"
		}
	],
	outputs: [
		{
			type: "string",
			name: "resolvedName"
		},
		{
			type: "address",
			name: "resolver"
		},
		{
			type: "address",
			name: "reverseResolver"
		}
	]
}], Fi = [{
	name: "text",
	type: "function",
	stateMutability: "view",
	inputs: [{
		name: "name",
		type: "bytes32"
	}, {
		name: "key",
		type: "string"
	}],
	outputs: [{
		name: "",
		type: "string"
	}]
}], Ii = [{
	name: "addr",
	type: "function",
	stateMutability: "view",
	inputs: [{
		name: "name",
		type: "bytes32"
	}],
	outputs: [{
		name: "",
		type: "address"
	}]
}, {
	name: "addr",
	type: "function",
	stateMutability: "view",
	inputs: [{
		name: "name",
		type: "bytes32"
	}, {
		name: "coinType",
		type: "uint256"
	}],
	outputs: [{
		name: "",
		type: "bytes"
	}]
}], Li = [{
	name: "isValidSignature",
	type: "function",
	stateMutability: "view",
	inputs: [{
		name: "hash",
		type: "bytes32"
	}, {
		name: "signature",
		type: "bytes"
	}],
	outputs: [{
		name: "",
		type: "bytes4"
	}]
}], Ri = [{
	inputs: [
		{
			name: "_signer",
			type: "address"
		},
		{
			name: "_hash",
			type: "bytes32"
		},
		{
			name: "_signature",
			type: "bytes"
		}
	],
	stateMutability: "nonpayable",
	type: "constructor"
}, {
	inputs: [
		{
			name: "_signer",
			type: "address"
		},
		{
			name: "_hash",
			type: "bytes32"
		},
		{
			name: "_signature",
			type: "bytes"
		}
	],
	outputs: [{ type: "bool" }],
	stateMutability: "nonpayable",
	type: "function",
	name: "isValidSig"
}], zi = [
	{
		type: "event",
		name: "Approval",
		inputs: [
			{
				indexed: !0,
				name: "owner",
				type: "address"
			},
			{
				indexed: !0,
				name: "spender",
				type: "address"
			},
			{
				indexed: !1,
				name: "value",
				type: "uint256"
			}
		]
	},
	{
		type: "event",
		name: "Transfer",
		inputs: [
			{
				indexed: !0,
				name: "from",
				type: "address"
			},
			{
				indexed: !0,
				name: "to",
				type: "address"
			},
			{
				indexed: !1,
				name: "value",
				type: "uint256"
			}
		]
	},
	{
		type: "function",
		name: "allowance",
		stateMutability: "view",
		inputs: [{
			name: "owner",
			type: "address"
		}, {
			name: "spender",
			type: "address"
		}],
		outputs: [{ type: "uint256" }]
	},
	{
		type: "function",
		name: "approve",
		stateMutability: "nonpayable",
		inputs: [{
			name: "spender",
			type: "address"
		}, {
			name: "amount",
			type: "uint256"
		}],
		outputs: [{ type: "bool" }]
	},
	{
		type: "function",
		name: "balanceOf",
		stateMutability: "view",
		inputs: [{
			name: "account",
			type: "address"
		}],
		outputs: [{ type: "uint256" }]
	},
	{
		type: "function",
		name: "decimals",
		stateMutability: "view",
		inputs: [],
		outputs: [{ type: "uint8" }]
	},
	{
		type: "function",
		name: "name",
		stateMutability: "view",
		inputs: [],
		outputs: [{ type: "string" }]
	},
	{
		type: "function",
		name: "symbol",
		stateMutability: "view",
		inputs: [],
		outputs: [{ type: "string" }]
	},
	{
		type: "function",
		name: "totalSupply",
		stateMutability: "view",
		inputs: [],
		outputs: [{ type: "uint256" }]
	},
	{
		type: "function",
		name: "transfer",
		stateMutability: "nonpayable",
		inputs: [{
			name: "recipient",
			type: "address"
		}, {
			name: "amount",
			type: "uint256"
		}],
		outputs: [{ type: "bool" }]
	},
	{
		type: "function",
		name: "transferFrom",
		stateMutability: "nonpayable",
		inputs: [
			{
				name: "sender",
				type: "address"
			},
			{
				name: "recipient",
				type: "address"
			},
			{
				name: "amount",
				type: "uint256"
			}
		],
		outputs: [{ type: "bool" }]
	}
], Bi = "0x608060405234801561001057600080fd5b5060405161018e38038061018e83398101604081905261002f91610124565b6000808351602085016000f59050803b61004857600080fd5b6000808351602085016000855af16040513d6000823e81610067573d81fd5b3d81f35b634e487b7160e01b600052604160045260246000fd5b600082601f83011261009257600080fd5b81516001600160401b038111156100ab576100ab61006b565b604051601f8201601f19908116603f011681016001600160401b03811182821017156100d9576100d961006b565b6040528181528382016020018510156100f157600080fd5b60005b82811015610110576020818601810151838301820152016100f4565b506000918101602001919091529392505050565b6000806040838503121561013757600080fd5b82516001600160401b0381111561014d57600080fd5b61015985828601610081565b602085015190935090506001600160401b0381111561017757600080fd5b61018385828601610081565b915050925092905056fe", Vi = "0x608060405234801561001057600080fd5b506040516102c03803806102c083398101604081905261002f916101e6565b836001600160a01b03163b6000036100e457600080836001600160a01b03168360405161005c9190610270565b6000604051808303816000865af19150503d8060008114610099576040519150601f19603f3d011682016040523d82523d6000602084013e61009e565b606091505b50915091508115806100b857506001600160a01b0386163b155b156100e1578060405163101bb98d60e01b81526004016100d8919061028c565b60405180910390fd5b50505b6000808451602086016000885af16040513d6000823e81610103573d81fd5b3d81f35b80516001600160a01b038116811461011e57600080fd5b919050565b634e487b7160e01b600052604160045260246000fd5b60005b8381101561015457818101518382015260200161013c565b50506000910152565b600082601f83011261016e57600080fd5b81516001600160401b0381111561018757610187610123565b604051601f8201601f19908116603f011681016001600160401b03811182821017156101b5576101b5610123565b6040528181528382016020018510156101cd57600080fd5b6101de826020830160208701610139565b949350505050565b600080600080608085870312156101fc57600080fd5b61020585610107565b60208601519094506001600160401b0381111561022157600080fd5b61022d8782880161015d565b93505061023c60408601610107565b60608601519092506001600160401b0381111561025857600080fd5b6102648782880161015d565b91505092959194509250565b60008251610282818460208701610139565b9190910192915050565b60208152600082518060208401526102ab816040850160208701610139565b601f01601f1916919091016040019291505056fe", Hi = "0x608060405234801561001057600080fd5b506040516106ad3803806106ad83398101604081905261002f91610537565b600061003c848484610048565b9050806000526001601ff35b60007f649264926492649264926492649264926492649264926492649264926492649261007483610425565b036101e7576000606080848060200190518101906100929190610590565b60405192955090935091506000906001600160a01b038516906100b69085906105f6565b6000604051808303816000865af19150503d80600081146100f3576040519150601f19603f3d011682016040523d82523d6000602084013e6100f8565b606091505b50509050876001600160a01b03163b60000361016057806101605760405162461bcd60e51b815260206004820152601e60248201527f5369676e617475726556616c696461746f723a206465706c6f796d656e74000060448201526064015b60405180910390fd5b604051630b135d3f60e11b808252906001600160a01b038a1690631626ba7e90610190908b908790600401610612565b602060405180830381865afa1580156101ad573d6000803e3d6000fd5b505050506040513d601f19601f820116820180604052508101906101d1919061064c565b6001600160e01b0319161494505050505061041e565b6001600160a01b0384163b1561027a57604051630b135d3f60e11b808252906001600160a01b03861690631626ba7e906102279087908790600401610612565b602060405180830381865afa158015610244573d6000803e3d6000fd5b505050506040513d601f19601f82011682018060405250810190610268919061064c565b6001600160e01b03191614905061041e565b81516041146102df5760405162461bcd60e51b815260206004820152603a602482015260008051602061068d83398151915260448201527f3a20696e76616c6964207369676e6174757265206c656e6774680000000000006064820152608401610157565b6102e761043e565b5060208201516040808401518451859392600091859190811061030c5761030c610676565b016020015160f81c9050601b811480159061032b57508060ff16601c14155b1561038c5760405162461bcd60e51b815260206004820152603b602482015260008051602061068d83398151915260448201527f3a20696e76616c6964207369676e617475726520762076616c756500000000006064820152608401610157565b604080516000808252602082018084528a905260ff841692820192909252606081018590526080810184905260019060a0016020604051602081039080840390855afa1580156103e0573d6000803e3d6000fd5b5050604051601f1901519150506001600160a01b038116158015906104165750886001600160a01b0316816001600160a01b0316145b955050505050505b9392505050565b600060208251101561043657600080fd5b508051015190565b60405180606001604052806003906020820280368337509192915050565b6001600160a01b038116811461047157600080fd5b50565b634e487b7160e01b600052604160045260246000fd5b60005b838110156104a557818101518382015260200161048d565b50506000910152565b600082601f8301126104bf57600080fd5b81516001600160401b038111156104d8576104d8610474565b604051601f8201601f19908116603f011681016001600160401b038111828210171561050657610506610474565b60405281815283820160200185101561051e57600080fd5b61052f82602083016020870161048a565b949350505050565b60008060006060848603121561054c57600080fd5b83516105578161045c565b6020850151604086015191945092506001600160401b0381111561057a57600080fd5b610586868287016104ae565b9150509250925092565b6000806000606084860312156105a557600080fd5b83516105b08161045c565b60208501519093506001600160401b038111156105cc57600080fd5b6105d8868287016104ae565b604086015190935090506001600160401b0381111561057a57600080fd5b6000825161060881846020870161048a565b9190910192915050565b828152604060208201526000825180604084015261063781606085016020870161048a565b601f01601f1916919091016060019392505050565b60006020828403121561065e57600080fd5b81516001600160e01b03198116811461041e57600080fd5b634e487b7160e01b600052603260045260246000fdfe5369676e617475726556616c696461746f72237265636f7665725369676e6572", Ui = "0x608060405234801561001057600080fd5b506115b9806100206000396000f3fe6080604052600436106100f35760003560e01c80634d2301cc1161008a578063a8b0574e11610059578063a8b0574e14610325578063bce38bd714610350578063c3077fa914610380578063ee82ac5e146103b2576100f3565b80634d2301cc1461026257806372425d9d1461029f57806382ad56cb146102ca57806386d516e8146102fa576100f3565b80633408e470116100c65780633408e470146101af578063399542e9146101da5780633e64a6961461020c57806342cbb15c14610237576100f3565b80630f28c97d146100f8578063174dea7114610123578063252dba421461015357806327e86d6e14610184575b600080fd5b34801561010457600080fd5b5061010d6103ef565b60405161011a9190610c0a565b60405180910390f35b61013d60048036038101906101389190610c94565b6103f7565b60405161014a9190610e94565b60405180910390f35b61016d60048036038101906101689190610f0c565b610615565b60405161017b92919061101b565b60405180910390f35b34801561019057600080fd5b506101996107ab565b6040516101a69190611064565b60405180910390f35b3480156101bb57600080fd5b506101c46107b7565b6040516101d19190610c0a565b60405180910390f35b6101f460048036038101906101ef91906110ab565b6107bf565b6040516102039392919061110b565b60405180910390f35b34801561021857600080fd5b506102216107e1565b60405161022e9190610c0a565b60405180910390f35b34801561024357600080fd5b5061024c6107e9565b6040516102599190610c0a565b60405180910390f35b34801561026e57600080fd5b50610289600480360381019061028491906111a7565b6107f1565b6040516102969190610c0a565b60405180910390f35b3480156102ab57600080fd5b506102b4610812565b6040516102c19190610c0a565b60405180910390f35b6102e460048036038101906102df919061122a565b61081a565b6040516102f19190610e94565b60405180910390f35b34801561030657600080fd5b5061030f6109e4565b60405161031c9190610c0a565b60405180910390f35b34801561033157600080fd5b5061033a6109ec565b6040516103479190611286565b60405180910390f35b61036a600480360381019061036591906110ab565b6109f4565b6040516103779190610e94565b60405180910390f35b61039a60048036038101906103959190610f0c565b610ba6565b6040516103a99392919061110b565b60405180910390f35b3480156103be57600080fd5b506103d960048036038101906103d491906112cd565b610bca565b6040516103e69190611064565b60405180910390f35b600042905090565b60606000808484905090508067ffffffffffffffff81111561041c5761041b6112fa565b5b60405190808252806020026020018201604052801561045557816020015b610442610bd5565b81526020019060019003908161043a5790505b5092503660005b828110156105c957600085828151811061047957610478611329565b5b6020026020010151905087878381811061049657610495611329565b5b90506020028101906104a89190611367565b925060008360400135905080860195508360000160208101906104cb91906111a7565b73ffffffffffffffffffffffffffffffffffffffff16818580606001906104f2919061138f565b604051610500929190611431565b60006040518083038185875af1925050503d806000811461053d576040519150601f19603f3d011682016040523d82523d6000602084013e610542565b606091505b5083600001846020018290528215151515815250505081516020850135176105bc577f08c379a000000000000000000000000000000000000000000000000000000000600052602060045260176024527f4d756c746963616c6c333a2063616c6c206661696c656400000000000000000060445260846000fd5b826001019250505061045c565b5082341461060c576040517f08c379a0000000000000000000000000000000000000000000000000000000008152600401610603906114a7565b60405180910390fd5b50505092915050565b6000606043915060008484905090508067ffffffffffffffff81111561063e5761063d6112fa565b5b60405190808252806020026020018201604052801561067157816020015b606081526020019060019003908161065c5790505b5091503660005b828110156107a157600087878381811061069557610694611329565b5b90506020028101906106a791906114c7565b92508260000160208101906106bc91906111a7565b73ffffffffffffffffffffffffffffffffffffffff168380602001906106e2919061138f565b6040516106f0929190611431565b6000604051808303816000865af19150503d806000811461072d576040519150601f19603f3d011682016040523d82523d6000602084013e610732565b606091505b5086848151811061074657610745611329565b5b60200260200101819052819250505080610795576040517f08c379a000000000000000000000000000000000000000000000000000000000815260040161078c9061153b565b60405180910390fd5b81600101915050610678565b5050509250929050565b60006001430340905090565b600046905090565b6000806060439250434091506107d68686866109f4565b905093509350939050565b600048905090565b600043905090565b60008173ffffffffffffffffffffffffffffffffffffffff16319050919050565b600044905090565b606060008383905090508067ffffffffffffffff81111561083e5761083d6112fa565b5b60405190808252806020026020018201604052801561087757816020015b610864610bd5565b81526020019060019003908161085c5790505b5091503660005b828110156109db57600084828151811061089b5761089a611329565b5b602002602001015190508686838181106108b8576108b7611329565b5b90506020028101906108ca919061155b565b92508260000160208101906108df91906111a7565b73ffffffffffffffffffffffffffffffffffffffff16838060400190610905919061138f565b604051610913929190611431565b6000604051808303816000865af19150503d8060008114610950576040519150601f19603f3d011682016040523d82523d6000602084013e610955565b606091505b5082600001836020018290528215151515815250505080516020840135176109cf577f08c379a000000000000000000000000000000000000000000000000000000000600052602060045260176024527f4d756c746963616c6c333a2063616c6c206661696c656400000000000000000060445260646000fd5b8160010191505061087e565b50505092915050565b600045905090565b600041905090565b606060008383905090508067ffffffffffffffff811115610a1857610a176112fa565b5b604051908082528060200260200182016040528015610a5157816020015b610a3e610bd5565b815260200190600190039081610a365790505b5091503660005b82811015610b9c576000848281518110610a7557610a74611329565b5b60200260200101519050868683818110610a9257610a91611329565b5b9050602002810190610aa491906114c7565b9250826000016020810190610ab991906111a7565b73ffffffffffffffffffffffffffffffffffffffff16838060200190610adf919061138f565b604051610aed929190611431565b6000604051808303816000865af19150503d8060008114610b2a576040519150601f19603f3d011682016040523d82523d6000602084013e610b2f565b606091505b508260000183602001829052821515151581525050508715610b90578060000151610b8f576040517f08c379a0000000000000000000000000000000000000000000000000000000008152600401610b869061153b565b60405180910390fd5b5b81600101915050610a58565b5050509392505050565b6000806060610bb7600186866107bf565b8093508194508295505050509250925092565b600081409050919050565b6040518060400160405280600015158152602001606081525090565b6000819050919050565b610c0481610bf1565b82525050565b6000602082019050610c1f6000830184610bfb565b92915050565b600080fd5b600080fd5b600080fd5b600080fd5b600080fd5b60008083601f840112610c5457610c53610c2f565b5b8235905067ffffffffffffffff811115610c7157610c70610c34565b5b602083019150836020820283011115610c8d57610c8c610c39565b5b9250929050565b60008060208385031215610cab57610caa610c25565b5b600083013567ffffffffffffffff811115610cc957610cc8610c2a565b5b610cd585828601610c3e565b92509250509250929050565b600081519050919050565b600082825260208201905092915050565b6000819050602082019050919050565b60008115159050919050565b610d2281610d0d565b82525050565b600081519050919050565b600082825260208201905092915050565b60005b83811015610d62578082015181840152602081019050610d47565b83811115610d71576000848401525b50505050565b6000601f19601f8301169050919050565b6000610d9382610d28565b610d9d8185610d33565b9350610dad818560208601610d44565b610db681610d77565b840191505092915050565b6000604083016000830151610dd96000860182610d19565b5060208301518482036020860152610df18282610d88565b9150508091505092915050565b6000610e0a8383610dc1565b905092915050565b6000602082019050919050565b6000610e2a82610ce1565b610e348185610cec565b935083602082028501610e4685610cfd565b8060005b85811015610e825784840389528151610e638582610dfe565b9450610e6e83610e12565b925060208a01995050600181019050610e4a565b50829750879550505050505092915050565b60006020820190508181036000830152610eae8184610e1f565b905092915050565b60008083601f840112610ecc57610ecb610c2f565b5b8235905067ffffffffffffffff811115610ee957610ee8610c34565b5b602083019150836020820283011115610f0557610f04610c39565b5b9250929050565b60008060208385031215610f2357610f22610c25565b5b600083013567ffffffffffffffff811115610f4157610f40610c2a565b5b610f4d85828601610eb6565b92509250509250929050565b600081519050919050565b600082825260208201905092915050565b6000819050602082019050919050565b6000610f918383610d88565b905092915050565b6000602082019050919050565b6000610fb182610f59565b610fbb8185610f64565b935083602082028501610fcd85610f75565b8060005b858110156110095784840389528151610fea8582610f85565b9450610ff583610f99565b925060208a01995050600181019050610fd1565b50829750879550505050505092915050565b60006040820190506110306000830185610bfb565b81810360208301526110428184610fa6565b90509392505050565b6000819050919050565b61105e8161104b565b82525050565b60006020820190506110796000830184611055565b92915050565b61108881610d0d565b811461109357600080fd5b50565b6000813590506110a58161107f565b92915050565b6000806000604084860312156110c4576110c3610c25565b5b60006110d286828701611096565b935050602084013567ffffffffffffffff8111156110f3576110f2610c2a565b5b6110ff86828701610eb6565b92509250509250925092565b60006060820190506111206000830186610bfb565b61112d6020830185611055565b818103604083015261113f8184610e1f565b9050949350505050565b600073ffffffffffffffffffffffffffffffffffffffff82169050919050565b600061117482611149565b9050919050565b61118481611169565b811461118f57600080fd5b50565b6000813590506111a18161117b565b92915050565b6000602082840312156111bd576111bc610c25565b5b60006111cb84828501611192565b91505092915050565b60008083601f8401126111ea576111e9610c2f565b5b8235905067ffffffffffffffff81111561120757611206610c34565b5b60208301915083602082028301111561122357611222610c39565b5b9250929050565b6000806020838503121561124157611240610c25565b5b600083013567ffffffffffffffff81111561125f5761125e610c2a565b5b61126b858286016111d4565b92509250509250929050565b61128081611169565b82525050565b600060208201905061129b6000830184611277565b92915050565b6112aa81610bf1565b81146112b557600080fd5b50565b6000813590506112c7816112a1565b92915050565b6000602082840312156112e3576112e2610c25565b5b60006112f1848285016112b8565b91505092915050565b7f4e487b7100000000000000000000000000000000000000000000000000000000600052604160045260246000fd5b7f4e487b7100000000000000000000000000000000000000000000000000000000600052603260045260246000fd5b600080fd5b600080fd5b600080fd5b60008235600160800383360303811261138357611382611358565b5b80830191505092915050565b600080833560016020038436030381126113ac576113ab611358565b5b80840192508235915067ffffffffffffffff8211156113ce576113cd61135d565b5b6020830192506001820236038313156113ea576113e9611362565b5b509250929050565b600081905092915050565b82818337600083830152505050565b600061141883856113f2565b93506114258385846113fd565b82840190509392505050565b600061143e82848661140c565b91508190509392505050565b600082825260208201905092915050565b7f4d756c746963616c6c333a2076616c7565206d69736d61746368000000000000600082015250565b6000611491601a8361144a565b915061149c8261145b565b602082019050919050565b600060208201905081810360008301526114c081611484565b9050919050565b6000823560016040038336030381126114e3576114e2611358565b5b80830191505092915050565b7f4d756c746963616c6c333a2063616c6c206661696c6564000000000000000000600082015250565b600061152560178361144a565b9150611530826114ef565b602082019050919050565b6000602082019050818103600083015261155481611518565b9050919050565b60008235600160600383360303811261157757611576611358565b5b8083019150509291505056fea264697066735822122020c1bc9aacf8e4a6507193432a895a8e77094f45a1395583f07b24e860ef06cd64736f6c634300080c0033", Wi = "/docs/contract/encodeDeployData";
function Gi(e) {
	let { abi: t, args: n, bytecode: r } = e;
	if (!n || n.length === 0) return r;
	let i = t.find((e) => "type" in e && e.type === "constructor");
	if (!i) throw new ae({ docsPath: Wi });
	if (!("inputs" in i) || !i.inputs || i.inputs.length === 0) throw new C({ docsPath: Wi });
	return L([r, R(i.inputs, n)]);
}
// node_modules/viem/_esm/utils/chain/getChainContractAddress.js
function Ki({ blockNumber: e, chain: t, contract: n }) {
	let r = t?.contracts?.[n];
	if (!r) throw new Hr({
		chain: t,
		contract: { name: n }
	});
	if (e !== void 0 && r.blockCreated !== void 0 && r.blockCreated > e) throw new Hr({
		blockNumber: e,
		chain: t,
		contract: {
			name: n,
			blockCreated: r.blockCreated
		}
	});
	return r.address;
}
// node_modules/viem/_esm/utils/errors/getCallError.js
function qi(e, { docsPath: t, ...n }) {
	return new ur((() => {
		let t = jr(e, n);
		return t instanceof Ar ? e : t;
	})(), {
		docsPath: t,
		...n
	});
}
// node_modules/viem/_esm/utils/promise/withResolvers.js
function Ji() {
	let e = () => void 0, t = () => void 0;
	return {
		promise: new Promise((n, r) => {
			e = n, t = r;
		}),
		resolve: e,
		reject: t
	};
}
// node_modules/viem/_esm/utils/promise/createBatchScheduler.js
var Yi = /*#__PURE__*/ new Map(), Xi = /*#__PURE__*/ new Map();
function Zi({ fn: e, getSize: t = () => 1, id: n, shouldSplitBatch: r, wait: i = 0, sort: a }) {
	let o = async () => {
		let t = Yi.get(n)?.items ?? [];
		s();
		let r = t.map(({ args: e }) => e);
		r.length !== 0 && new Promise((t) => t(e(r))).then((e) => {
			a && Array.isArray(e) && e.sort(a);
			for (let n = 0; n < t.length; n++) {
				let { resolve: r } = t[n];
				r?.([e[n], e]);
			}
		}).catch((e) => {
			for (let n = 0; n < t.length; n++) {
				let { reject: r } = t[n];
				r?.(e);
			}
		});
	}, s = () => {
		clearTimeout(Xi.get(n)), Xi.delete(n), Yi.delete(n);
	};
	return {
		flush: s,
		async schedule(e) {
			let { promise: a, resolve: s, reject: c } = Ji(), l = t(e), u = Yi.get(n);
			u && r?.(u.size + l) && o();
			let d = Yi.get(n);
			return d ? (d.items.push({
				args: e,
				resolve: s,
				reject: c
			}), d.size += l, a) : (Yi.set(n, {
				items: [{
					args: e,
					resolve: s,
					reject: c
				}],
				size: l
			}), Xi.set(n, setTimeout(o, i)), a);
		}
	};
}
// node_modules/viem/_esm/actions/public/call.js
async function Qi(e, t) {
	let { account: n = e.account, authorizationList: r, batch: i = !!e.batch?.multicall, blockHash: a, blockNumber: o, blockTag: s = e.experimental_blockTag ?? "latest", requireCanonical: c, accessList: l, blobs: u, blockOverrides: d, code: f, data: p, factory: m, factoryData: h, gas: ee, gasPrice: te, maxFeePerBlobGas: g, maxFeePerGas: _, maxPriorityFeePerGas: v, nonce: y, requestOptions: b, to: x, value: ne, stateOverride: re, ...ie } = t, ae = n ? an(n) : void 0;
	if (f && (m || h)) throw new S("Cannot provide both `code` & `factory`/`factoryData` as parameters.");
	if (f && x) throw new S("Cannot provide both `code` & `to` as parameters.");
	let C = f && p, oe = m && h && x && p, se = C || oe, ce = C ? oa({
		code: f,
		data: p
	}) : oe ? sa({
		data: p,
		factory: m,
		factoryData: h,
		to: x
	}) : p;
	try {
		Br(t);
		let n = Vr({
			blockHash: a,
			blockNumber: o,
			blockTag: s,
			requireCanonical: c
		}), f = d ? ki(d) : void 0, p = Rr(re), m = e.chain?.formatters?.transactionRequest?.format, h = (m || Pr)({
			...Mr(ie, { format: m }),
			accessList: l,
			account: ae,
			authorizationList: r,
			blobs: u,
			data: ce,
			gas: ee,
			gasPrice: te,
			maxFeePerBlobGas: g,
			maxFeePerGas: _,
			maxPriorityFeePerGas: v,
			nonce: y,
			to: se ? void 0 : x,
			value: ne
		}, "call");
		if (i && $i({ request: h }) && !f && a === void 0) try {
			let { deployless: t = !1 } = typeof e.batch?.multicall == "object" ? e.batch.multicall : {}, n = ia(e, {
				blockNumber: o,
				deployless: t
			});
			if (!n || !aa(p, n)) return await ra(e, {
				...h,
				blockHash: a,
				blockNumber: o,
				blockTag: s,
				multicallAddress: n,
				requestOptions: b,
				requireCanonical: c,
				rpcStateOverride: p
			});
		} catch (e) {
			if (!(e instanceof Gr) && !(e instanceof Hr)) throw e;
		}
		let S = (() => {
			let e = [h, n];
			return p && f ? [
				...e,
				p,
				f
			] : p ? [...e, p] : f ? [
				...e,
				{},
				f
			] : e;
		})(), C = await e.request({
			method: "eth_call",
			params: S
		}, b);
		return C === "0x" ? { data: void 0 } : { data: C };
	} catch (n) {
		if (b?.signal?.aborted) throw sr(b.signal);
		if (cr(n)) throw n;
		let r = ca(n), { offchainLookup: i, offchainLookupSignature: l } = await import("./wallet-BjuIkw0d.js");
		if (e.ccipRead !== !1 && r?.slice(0, 10) === l && x) return { data: await i(e, {
			blockHash: a,
			blockNumber: o,
			blockTag: s,
			data: r,
			requestOptions: b,
			requireCanonical: c,
			to: x
		}) };
		throw se && r?.slice(0, 10) === "0x101bb98d" ? new mr({ factory: m }) : qi(n, {
			...t,
			account: ae,
			chain: e.chain
		});
	}
}
function $i({ request: e }) {
	let { data: t, to: n, ...r } = e;
	return !(!t || t.startsWith("0x82ad56cb") || !n || Object.values(r).filter((e) => e !== void 0).length > 0);
}
var ea = 0, ta = /* @__PURE__ */ new WeakMap();
function na(e) {
	if (!e) return "default";
	let t = ta.get(e);
	if (t !== void 0) return t;
	let n = ea++;
	return ta.set(e, n), n;
}
async function ra(e, t) {
	let { batchSize: n = 1024, deployless: r = !1, wait: i = 0 } = typeof e.batch?.multicall == "object" ? e.batch.multicall : {}, { blockHash: a, blockNumber: o, blockTag: s = e.experimental_blockTag ?? "latest", requireCanonical: c, data: l, multicallAddress: u, requestOptions: d, rpcStateOverride: f, to: p } = t, m = u === void 0 ? ia(e, {
		blockNumber: o,
		deployless: r
	}) : u, h = Vr({
		blockHash: a,
		blockNumber: o,
		blockTag: s,
		requireCanonical: c
	}), ee = typeof h == "string" ? h : JSON.stringify(h), te = f ? `.${JSON.stringify(f)}` : "", { schedule: g } = Zi({
		id: `${e.uid}.${ee}.${na(d)}${te}`,
		wait: i,
		getSize: ({ data: e }) => e.length - 2,
		shouldSplitBatch: (e) => e > n * 2,
		fn: async (t) => {
			let n = t.map((e) => ({
				allowFailure: !0,
				callData: e.data,
				target: e.to
			})), r = ln({
				abi: Ai,
				args: [n],
				functionName: "aggregate3"
			}), i = { ...m === null ? { data: oa({
				code: Ui,
				data: r
			}) } : {
				to: m,
				data: r
			} }, a = await e.request({
				method: "eth_call",
				params: f ? [
					i,
					h,
					f
				] : [i, h]
			}, d), o = Yr({
				abi: Ai,
				args: [n],
				functionName: "aggregate3",
				data: a || "0x"
			});
			if (o.length !== t.length) throw new S(`Multicall returned ${o.length} results for ${t.length} calls.`);
			return o;
		}
	}), [{ returnData: _, success: v }] = await g({
		data: l,
		to: p
	});
	if (!v) throw new hr({ data: _ });
	return _ === "0x" ? { data: void 0 } : { data: _ };
}
function ia(e, t) {
	let { blockNumber: n, deployless: r } = t;
	if (r) return null;
	if (e.chain) return Ki({
		blockNumber: n,
		chain: e.chain,
		contract: "multicall3"
	});
	throw new Gr();
}
function aa(e, t) {
	return e ? Object.keys(e).some((e) => qr(e, t)) : !1;
}
function oa(e) {
	let { code: t, data: n } = e;
	return Gi({
		abi: [{
			type: "constructor",
			stateMutability: "nonpayable",
			inputs: [{ type: "bytes" }, { type: "bytes" }]
		}],
		bytecode: Bi,
		args: [t, n]
	});
}
function sa(e) {
	let { data: t, factory: n, factoryData: r, to: i } = e;
	return Gi({
		abi: [{
			type: "constructor",
			stateMutability: "nonpayable",
			inputs: [
				{ type: "address" },
				{ type: "bytes" },
				{ type: "address" },
				{ type: "bytes" }
			]
		}],
		bytecode: Vi,
		args: [
			i,
			t,
			n,
			r
		]
	});
}
function ca(e) {
	if (!(e instanceof S)) return;
	let t = e.walk();
	return typeof t?.data == "object" ? t.data?.data : t.data;
}
// node_modules/viem/_esm/utils/abi/decodeFunctionData.js
function la(e) {
	let { abi: t, data: n } = e, r = H(n, 0, 4), i = t.find((e) => e.type === "function" && r === U(v(e)));
	if (!i) throw new ve(r, { docsPath: "/docs/contract/decodeFunctionData" });
	return {
		functionName: i.name,
		args: "inputs" in i && i.inputs && i.inputs.length > 0 ? bn(i.inputs, H(n, 4)) : void 0
	};
}
// node_modules/viem/_esm/utils/abi/encodeErrorResult.js
var ua = "/docs/contract/encodeErrorResult";
function da(e) {
	let { abi: t, errorName: n, args: r } = e, i = t[0];
	if (n) {
		let e = W({
			abi: t,
			args: r,
			name: n
		});
		if (!e) throw new fe(n, { docsPath: ua });
		i = e;
	}
	if (i.type !== "error") throw new fe(void 0, { docsPath: ua });
	let a = U(v(i)), o = "0x";
	if (r && r.length > 0) {
		if (!i.inputs) throw new de(i.name, { docsPath: ua });
		o = R(i.inputs, r);
	}
	return L([a, o]);
}
// node_modules/viem/_esm/utils/abi/encodeFunctionResult.js
var fa = "/docs/contract/encodeFunctionResult";
function pa(e) {
	let { abi: t, functionName: n, result: r } = e, i = t[0];
	if (n) {
		let e = W({
			abi: t,
			name: n
		});
		if (!e) throw new w(n, { docsPath: fa });
		i = e;
	}
	if (i.type !== "function") throw new w(void 0, { docsPath: fa });
	if (!i.outputs) throw new _e(i.name, { docsPath: fa });
	let a = (() => {
		if (i.outputs.length === 0) return [];
		if (i.outputs.length === 1) return [r];
		if (Array.isArray(r)) return r;
		throw new Te(r);
	})();
	return R(i.outputs, a);
}
// node_modules/viem/_esm/utils/ens/localBatchGatewayRequest.js
var ma = "x-batch-gateway:true", $ = {
	bytes: 0xa00000,
	concurrency: 16,
	depth: 4,
	queries: 256
};
function ha() {
	let e = 0, t = [];
	return {
		bytes: $.bytes,
		queries: $.queries,
		async run(n) {
			e >= $.concurrency ? await new Promise((e) => t.push(e)) : e++;
			try {
				return await n();
			} finally {
				let n = t.shift();
				n ? n() : e--;
			}
		}
	};
}
async function ga(e) {
	let { data: t, ccipRequest: n, budget: r = ha(), depth: i = 0 } = e, { args: [a] } = la({
		abi: ji,
		data: t
	}), o = [], s = [];
	return await Promise.all(a.map(async (e, t) => {
		try {
			let a = e.urls.includes(ma);
			if (a && i + 1 >= $.depth) throw new gr({
				details: `CCIP Read exceeded the maximum batch depth (${$.depth}).`,
				url: ma
			});
			if (a) s[t] = await ga({
				data: e.data,
				ccipRequest: n,
				budget: r,
				depth: i + 1
			});
			else {
				if (r.queries <= 0) throw new gr({
					details: `CCIP Read exceeded the maximum number of queries (${$.queries}).`,
					url: e.urls[0] ?? ""
				});
				let i = e.urls.slice(0, r.queries);
				r.queries -= Math.max(1, i.length);
				let a = await r.run(async () => r.bytes < 0 ? "0x" : n({
					...e,
					urls: i
				}));
				if (r.bytes -= x(a), r.bytes < 0) throw new gr({
					details: `CCIP Read exceeded the maximum response size (${$.bytes} bytes).`,
					url: ma
				});
				s[t] = a;
			}
			o[t] = !1;
		} catch (e) {
			if (r.bytes < 0) throw e;
			o[t] = !0, s[t] = _a(e);
		}
	})), pa({
		abi: ji,
		functionName: "query",
		result: [o, s]
	});
}
function _a(e) {
	return e.name === "HttpRequestError" && e.status ? da({
		abi: ji,
		errorName: "HttpError",
		args: [e.status, e.shortMessage]
	}) : da({
		abi: [dn],
		errorName: "Error",
		args: ["shortMessage" in e ? e.shortMessage : e.message]
	});
}
// node_modules/viem/_esm/utils/internal/http.js
function va(e) {
	let t = e.filter((e) => !!e);
	if (t.length < 2) return {
		signal: t[0] ?? null,
		cleanup: () => {}
	};
	let n = new AbortController(), r = () => {
		i(), n.abort(t.find((e) => e.aborted)?.reason);
	}, i = () => {
		for (let e of t) e.removeEventListener("abort", r);
	};
	for (let e of t) {
		if (e.aborted) {
			i(), n.abort(e.reason);
			break;
		}
		e.addEventListener("abort", r);
	}
	return {
		signal: n.signal,
		cleanup: i
	};
}
async function ya(e, { maxResponseBodySize: t }) {
	if (t === !1) return e.text();
	let n = e.headers.get("Content-Length");
	if (n) {
		let r = Number(n);
		if (r > t) throw await e.body?.cancel(), new _r({
			maxSize: t,
			size: r
		});
	}
	if (!e.body) {
		let n = await e.text(), r = new TextEncoder().encode(n).length;
		if (r > t) throw new _r({
			maxSize: t,
			size: r
		});
		return n;
	}
	let r = e.body.getReader(), i = new TextDecoder(), a = "", o = 0;
	try {
		for (;;) {
			let { done: e, value: n } = await r.read();
			if (e) break;
			if (o += n.byteLength, o > t) throw await r.cancel(), new _r({
				maxSize: t,
				size: o
			});
			a += i.decode(n, { stream: !0 });
		}
		return a += i.decode(), a;
	} finally {
		r.releaseLock();
	}
}
// node_modules/viem/_esm/utils/promise/withTimeout.js
function ba(e, { errorInstance: t = /* @__PURE__ */ Error("timed out"), timeout: n, signal: r }) {
	return new Promise((i, a) => {
		(async () => {
			let o, s = new AbortController();
			try {
				n > 0 && (o = setTimeout(() => {
					r ? s.abort() : a(t);
				}, n)), i(await e({ signal: s?.signal || null }));
			} catch (e) {
				if (s?.signal.aborted && cr(e)) {
					a(t);
					return;
				}
				a(e);
			} finally {
				clearTimeout(o);
			}
		})();
	});
}
export { Br as $, Pt as $t, ui as A, Se as An, ar as At, vi as B, h as Bn, mn as Bt, Ai as C, ce as Cn, $n as Ct, ki as D, he as Dn, nr as Dt, Pi as E, me as En, tr as Et, mi as F, _ as Fn, Bn as Ft, X as G, en as Gt, bi as H, an as Ht, hi as I, g as In, Pn as It, qr as J, Vt as Jt, Qr as K, R as Kt, gi as L, p as Ln, Nn as Lt, fi as M, S as Mn, J as Mt, pi as N, x as Nn, Wn as Nt, xi as O, be as On, rr as Ot, Z as P, v as Pn, Ln as Pt, Vr as Q, I as Qt, Q as R, f as Rn, bn as Rt, Ri as S, se as Sn, Zn as St, Ni as T, ge as Tn, Qn as Tt, ai as U, W as Ut, yi as V, ln as Vt, ei as W, H as Wt, Wr as X, Rt as Xt, Ur as Y, Ht as Yt, Kr as Z, L as Zt, Hi as _, Ve as _n, hr as _t, ha as a, wt as an, Y as at, Li as b, T as bn, cr as bt, la as c, Je as cn, Ar as ct, Zi as d, A as dn, vr as dt, Ft as en, zr as et, Ji as f, Ke as fn, yr as ft, Bi as g, Be as gn, pr as gt, Gi as h, ze as hn, fr as ht, $ as i, Tt as in, jr as it, di as j, De as jn, Yn as jt, wi as k, xe as kn, ir as kt, Qi as l, Ge as ln, gr as lt, Ki as m, Re as mn, dr as mt, va as n, Mt as nn, Pr as nt, ga as o, M as on, br as ot, qi as p, We as pn, ur as pt, Yr as q, Bt as qt, ya as r, P as rn, Mr as rt, ma as s, et as sn, kr as st, ba as t, F as tn, Rr as tt, ca as u, k as un, _r as ut, Ui as v, D as vn, sr as vt, Fi as w, ue as wn, er as wt, zi as x, oe as xn, Xn as xt, Ii as y, E as yn, lr as yt, _i as z, m as zn, _n as zt };
