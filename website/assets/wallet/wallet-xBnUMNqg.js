import { a as e, i as t, n, o as r, r as i, t as a } from "./wallet-Dio7Ijwn.js";
import { B as o, M as s, V as c, Z as l, b as u, g as d, j as f, l as p, nt as m, p as h, r as g, t as _, v, w as y } from "./wallet-DcVXOIC8.js";
import { n as b, t as x } from "./wallet-CsVZA0dG.js";
import { t as S } from "./wallet-CDtzvyWy.js";
import { a as C, i as w, n as T, o as E, r as D, t as O } from "./wallet-erIiXNaj.js";
// node_modules/@walletconnect/logger/dist/index.es.js
var k = { exports: {} };
function A(e) {
	try {
		return JSON.stringify(e);
	} catch {
		return "\"[Circular]\"";
	}
}
var j = M;
function M(e, t, n) {
	var r = n && n.stringify || A, i = 1;
	if (typeof e == "object" && e) {
		var a = t.length + i;
		if (a === 1) return e;
		var o = Array(a);
		o[0] = r(e);
		for (var s = 1; s < a; s++) o[s] = r(t[s]);
		return o.join(" ");
	}
	if (typeof e != "string") return e;
	var c = t.length;
	if (c === 0) return e;
	for (var l = "", u = 1 - i, d = -1, f = e && e.length || 0, p = 0; p < f;) {
		if (e.charCodeAt(p) === 37 && p + 1 < f) {
			switch (d = d > -1 ? d : 0, e.charCodeAt(p + 1)) {
				case 100:
				case 102:
					if (u >= c || t[u] == null) break;
					d < p && (l += e.slice(d, p)), l += Number(t[u]), d = p + 2, p++;
					break;
				case 105:
					if (u >= c || t[u] == null) break;
					d < p && (l += e.slice(d, p)), l += Math.floor(Number(t[u])), d = p + 2, p++;
					break;
				case 79:
				case 111:
				case 106:
					if (u >= c || t[u] === void 0) break;
					d < p && (l += e.slice(d, p));
					var m = typeof t[u];
					if (m === "string") {
						l += "'" + t[u] + "'", d = p + 2, p++;
						break;
					}
					if (m === "function") {
						l += t[u].name || "<anonymous>", d = p + 2, p++;
						break;
					}
					l += r(t[u]), d = p + 2, p++;
					break;
				case 115:
					if (u >= c) break;
					d < p && (l += e.slice(d, p)), l += String(t[u]), d = p + 2, p++;
					break;
				case 37: d < p && (l += e.slice(d, p)), l += "%", d = p + 2, p++, u--;
			}
			++u;
		}
		++p;
	}
	return d === -1 ? e : (d < f && (l += e.slice(d)), l);
}
var N = j;
k.exports = ie;
var P = we().console || {}, F = {
	mapHttpRequest: _e,
	mapHttpResponse: _e,
	wrapRequestSerializer: ve,
	wrapResponseSerializer: ve,
	wrapErrorSerializer: ve,
	req: _e,
	res: _e,
	err: he,
	errWithCause: he
};
function I(e, t) {
	return e === "silent" ? 1 / 0 : t.levels.values[e];
}
var L = Symbol("pino.logFuncs"), R = Symbol("pino.hierarchy"), ee = {
	error: "log",
	fatal: "error",
	warn: "error",
	info: "log",
	debug: "log",
	trace: "log"
};
function te(e, t) {
	t[R] = {
		logger: t,
		parent: e[R]
	};
}
function ne(e, t, n) {
	let r = {};
	t.forEach((e) => {
		r[e] = n[e] ? n[e] : P[e] || P[ee[e] || "log"] || ye;
	}), e[L] = r;
}
function re(e, t) {
	return Array.isArray(e) ? e.filter(function(e) {
		return e !== "!stdSerializers.err";
	}) : e === !0 && Object.keys(t);
}
function ie(e) {
	e = e || {}, e.browser = e.browser || {};
	let t = e.browser.transmit;
	if (t && typeof t.send != "function") throw Error("pino: transmit option must have a send function");
	let n = e.browser.write || P;
	e.browser.write && (e.browser.asObject = !0);
	let r = e.serializers || {}, i = re(e.browser.serialize, r), a = e.browser.serialize;
	Array.isArray(e.browser.serialize) && e.browser.serialize.indexOf("!stdSerializers.err") > -1 && (a = !1);
	let o = Object.keys(e.customLevels || {}), s = [
		"error",
		"fatal",
		"warn",
		"info",
		"debug",
		"trace"
	].concat(o);
	typeof n == "function" && s.forEach(function(e) {
		n[e] = n;
	}), (e.enabled === !1 || e.browser.disabled) && (e.level = "silent");
	let c = e.level || "info", l = Object.create(n);
	l.log || (l.log = ye), ne(l, s, n), te({}, l), Object.defineProperty(l, "levelVal", { get: d }), Object.defineProperty(l, "level", {
		get: f,
		set: p
	});
	let u = {
		transmit: t,
		serialize: i,
		asObject: e.browser.asObject,
		asObjectBindingsOnly: e.browser.asObjectBindingsOnly,
		formatters: e.browser.formatters,
		levels: s,
		timestamp: ge(e),
		messageKey: e.messageKey || "msg",
		onChild: e.onChild || ye
	};
	l.levels = ae(e), l.level = c, l.isLevelEnabled = function(e) {
		return this.levels.values[e] ? this.levels.values[e] >= this.levels.values[this.level] : !1;
	}, l.setMaxListeners = l.getMaxListeners = l.emit = l.addListener = l.on = l.prependListener = l.once = l.prependOnceListener = l.removeListener = l.removeAllListeners = l.listeners = l.listenerCount = l.eventNames = l.write = l.flush = ye, l.serializers = r, l._serialize = i, l._stdErrSerialize = a, l.child = function(...e) {
		return m.call(this, u, ...e);
	}, t && (l._logEvent = me());
	function d() {
		return I(this.level, this);
	}
	function f() {
		return this._level;
	}
	function p(e) {
		if (e !== "silent" && !this.levels.values[e]) throw Error("unknown level " + e);
		this._level = e, ce(this, u, l, "error"), ce(this, u, l, "fatal"), ce(this, u, l, "warn"), ce(this, u, l, "info"), ce(this, u, l, "debug"), ce(this, u, l, "trace"), o.forEach((e) => {
			ce(this, u, l, e);
		});
	}
	function m(n, a, o) {
		if (!a) throw Error("missing bindings for child Pino");
		o = o || {}, i && a.serializers && (o.serializers = a.serializers);
		let s = o.serializers;
		if (i && s) {
			var c = Object.assign({}, r, s), l = e.browser.serialize === !0 ? Object.keys(c) : i;
			delete a.serializers, fe([a], l, c, this._stdErrSerialize);
		}
		function u(e) {
			this._childLevel = (e._childLevel | 0) + 1, this.bindings = a, c && (this.serializers = c, this._serialize = l), t && (this._logEvent = me([].concat(e._logEvent.bindings, a)));
		}
		u.prototype = this;
		let d = new u(this);
		return te(this, d), d.child = function(...e) {
			return m.call(this, n, ...e);
		}, d.level = o.level || this.level, n.onChild(d), d;
	}
	return l;
}
function ae(e) {
	let t = e.customLevels || {};
	return {
		values: Object.assign({}, ie.levels.values, t),
		labels: Object.assign({}, ie.levels.labels, oe(t))
	};
}
function oe(e) {
	let t = {};
	return Object.keys(e).forEach(function(n) {
		t[e[n]] = n;
	}), t;
}
ie.levels = {
	values: {
		fatal: 60,
		error: 50,
		warn: 40,
		info: 30,
		debug: 20,
		trace: 10
	},
	labels: {
		10: "trace",
		20: "debug",
		30: "info",
		40: "warn",
		50: "error",
		60: "fatal"
	}
}, ie.stdSerializers = F, ie.stdTimeFunctions = Object.assign({}, {
	nullTime: be,
	epochTime: xe,
	unixTime: Se,
	isoTime: Ce
});
function se(e) {
	let t = [];
	e.bindings && t.push(e.bindings);
	let n = e[R];
	for (; n.parent;) n = n.parent, n.logger.bindings && t.push(n.logger.bindings);
	return t.reverse();
}
function ce(e, t, n, r) {
	if (Object.defineProperty(e, r, {
		value: I(e.level, n) > I(r, n) ? ye : n[L][r],
		writable: !0,
		enumerable: !0,
		configurable: !0
	}), e[r] === ye) {
		if (!t.transmit) return;
		let i = I(t.transmit.level || e.level, n);
		if (I(r, n) < i) return;
	}
	e[r] = ue(e, t, n, r);
	let i = se(e);
	i.length !== 0 && (e[r] = le(i, e[r]));
}
function le(e, t) {
	return function() {
		return t.apply(this, [...e, ...arguments]);
	};
}
function ue(e, t, n, r) {
	return function(i) {
		return function() {
			let a = t.timestamp(), o = Array(arguments.length), s = Object.getPrototypeOf && Object.getPrototypeOf(this) === P ? P : this;
			for (var c = 0; c < o.length; c++) o[c] = arguments[c];
			var l = !1;
			if (t.serialize && (fe(o, this._serialize, this.serializers, this._stdErrSerialize), l = !0), t.asObject || t.formatters ? i.call(s, ...de(this, r, o, a, t)) : i.apply(s, o), t.transmit) {
				let i = t.transmit.level || e._level, s = I(i, n), c = I(r, n);
				if (c < s) return;
				pe(this, {
					ts: a,
					methodLevel: r,
					methodValue: c,
					transmitLevel: i,
					transmitValue: n.levels.values[t.transmit.level || e._level],
					send: t.transmit.send,
					val: I(e._level, n)
				}, o, l);
			}
		};
	}(e[L][r]);
}
function de(e, t, n, r, i) {
	let { level: a, log: o = (e) => e } = i.formatters || {}, s = n.slice(), c = s[0], l = {}, u = (e._childLevel | 0) + 1;
	if (u < 1 && (u = 1), r && (l.time = r), a) {
		let n = a(t, e.levels.values[t]);
		Object.assign(l, n);
	} else l.level = e.levels.values[t];
	if (i.asObjectBindingsOnly) {
		if (typeof c == "object" && c) for (; u-- && typeof s[0] == "object";) Object.assign(l, s.shift());
		return [o(l), ...s];
	}
	if (typeof c == "object" && c) {
		for (; u-- && typeof s[0] == "object";) Object.assign(l, s.shift());
		c = s.length ? N(s.shift(), s) : void 0;
	} else typeof c == "string" && (c = N(s.shift(), s));
	return c !== void 0 && (l[i.messageKey] = c), [o(l)];
}
function fe(e, t, n, r) {
	for (let i in e) if (r && e[i] instanceof Error) e[i] = ie.stdSerializers.err(e[i]);
	else if (typeof e[i] == "object" && !Array.isArray(e[i]) && t) for (let r in e[i]) t.indexOf(r) > -1 && r in n && (e[i][r] = n[r](e[i][r]));
}
function pe(e, t, n, r = !1) {
	let i = t.send, a = t.ts, o = t.methodLevel, s = t.methodValue, c = t.val, l = e._logEvent.bindings;
	r || fe(n, e._serialize || Object.keys(e.serializers), e.serializers, e._stdErrSerialize === void 0 || e._stdErrSerialize), e._logEvent.ts = a, e._logEvent.messages = n.filter(function(e) {
		return l.indexOf(e) === -1;
	}), e._logEvent.level.label = o, e._logEvent.level.value = s, i(o, e._logEvent, c), e._logEvent = me(l);
}
function me(e) {
	return {
		ts: 0,
		messages: [],
		bindings: e || [],
		level: {
			label: "",
			value: 0
		}
	};
}
function he(e) {
	let t = {
		type: e.constructor.name,
		msg: e.message,
		stack: e.stack
	};
	for (let n in e) t[n] === void 0 && (t[n] = e[n]);
	return t;
}
function ge(e) {
	return typeof e.timestamp == "function" ? e.timestamp : e.timestamp === !1 ? be : xe;
}
function _e() {
	return {};
}
function ve(e) {
	return e;
}
function ye() {}
function be() {
	return !1;
}
function xe() {
	return Date.now();
}
function Se() {
	return Math.round(Date.now() / 1e3);
}
function Ce() {
	return new Date(Date.now()).toISOString();
}
function we() {
	function e(e) {
		return typeof e < "u" && e;
	}
	try {
		return typeof globalThis < "u" || Object.defineProperty(Object.prototype, "globalThis", {
			get: function() {
				return delete Object.prototype.globalThis, this.globalThis = this;
			},
			configurable: !0
		}), globalThis;
	} catch {
		return e(self) || e(window) || e(this) || {};
	}
}
k.exports.default = ie, k.exports.pino = ie;
var Te = { level: "info" }, Ee = "custom_context", De = 1024e3, Oe = Object.defineProperty, ke = (e, t, n) => t in e ? Oe(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Ae = (e, t, n) => ke(e, typeof t == "symbol" ? t : t + "", n), je = class {
	constructor(e) {
		Ae(this, "nodeValue"), Ae(this, "sizeInBytes"), Ae(this, "next"), this.nodeValue = e, this.sizeInBytes = new TextEncoder().encode(this.nodeValue).length, this.next = null;
	}
	get value() {
		return this.nodeValue;
	}
	get size() {
		return this.sizeInBytes;
	}
}, Me = class {
	constructor(e) {
		Ae(this, "lengthInNodes"), Ae(this, "sizeInBytes"), Ae(this, "head"), Ae(this, "tail"), Ae(this, "maxSizeInBytes"), this.head = null, this.tail = null, this.lengthInNodes = 0, this.maxSizeInBytes = e, this.sizeInBytes = 0;
	}
	append(e) {
		let t = new je(e);
		if (t.size > this.maxSizeInBytes) throw Error(`[LinkedList] Value too big to insert into list: ${e} with size ${t.size}`);
		for (; this.size + t.size > this.maxSizeInBytes;) this.shift();
		this.head ? (this.tail && (this.tail.next = t), this.tail = t) : (this.head = t, this.tail = t), this.lengthInNodes++, this.sizeInBytes += t.size;
	}
	shift() {
		if (!this.head) return;
		let e = this.head;
		this.head = this.head.next, this.head || (this.tail = null), this.lengthInNodes--, this.sizeInBytes -= e.size;
	}
	toArray() {
		let e = [], t = this.head;
		for (; t !== null;) e.push(t.value), t = t.next;
		return e;
	}
	get length() {
		return this.lengthInNodes;
	}
	get size() {
		return this.sizeInBytes;
	}
	toOrderedArray() {
		return Array.from(this);
	}
	[Symbol.iterator]() {
		let e = this.head;
		return { next: () => {
			if (!e) return {
				done: !0,
				value: null
			};
			let t = e.value;
			return e = e.next, {
				done: !1,
				value: t
			};
		} };
	}
}, Ne = (e) => JSON.stringify(e, (e, t) => typeof t == "bigint" ? t.toString() + "n" : t);
function Pe(e) {
	return typeof e == "string" ? e : Ne(e) || "";
}
var Fe = Object.defineProperty, Ie = (e, t, n) => t in e ? Fe(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Le = (e, t, n) => Ie(e, typeof t == "symbol" ? t : t + "", n), Re = class {
	constructor(e, t = De) {
		Le(this, "logs"), Le(this, "level"), Le(this, "levelValue"), Le(this, "MAX_LOG_SIZE_IN_BYTES"), this.level = e ?? "error", this.levelValue = k.exports.levels.values[this.level], this.MAX_LOG_SIZE_IN_BYTES = t, this.logs = new Me(this.MAX_LOG_SIZE_IN_BYTES);
	}
	forwardToConsole(e, t) {
		t === k.exports.levels.values.error ? console.error(e) : t === k.exports.levels.values.warn ? console.warn(e) : t === k.exports.levels.values.debug ? console.debug(e) : t === k.exports.levels.values.trace ? console.trace(e) : console.log(e);
	}
	appendToLogs(e) {
		this.logs.append(Pe({
			timestamp: (/* @__PURE__ */ new Date()).toISOString(),
			log: e
		}));
		let t = typeof e == "string" ? JSON.parse(e).level : e.level;
		t >= this.levelValue && this.forwardToConsole(e, t);
	}
	getLogs() {
		return this.logs;
	}
	clearLogs() {
		this.logs = new Me(this.MAX_LOG_SIZE_IN_BYTES);
	}
	getLogArray() {
		return Array.from(this.logs);
	}
	logsToBlob(e) {
		let t = this.getLogArray();
		return t.push(Pe({ extraMetadata: e })), new Blob(t, { type: "application/json" });
	}
}, ze = Object.defineProperty, Be = (e, t, n) => t in e ? ze(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Ve = (e, t, n) => Be(e, typeof t == "symbol" ? t : t + "", n), He = class {
	constructor(e, t = De) {
		Ve(this, "baseChunkLogger"), this.baseChunkLogger = new Re(e, t);
	}
	write(e) {
		this.baseChunkLogger.appendToLogs(e);
	}
	getLogs() {
		return this.baseChunkLogger.getLogs();
	}
	clearLogs() {
		this.baseChunkLogger.clearLogs();
	}
	getLogArray() {
		return this.baseChunkLogger.getLogArray();
	}
	logsToBlob(e) {
		return this.baseChunkLogger.logsToBlob(e);
	}
	downloadLogsBlobInBrowser(e) {
		let t = URL.createObjectURL(this.logsToBlob(e)), n = document.createElement("a");
		n.href = t, n.download = `walletconnect-logs-${(/* @__PURE__ */ new Date()).toISOString()}.txt`, document.body.appendChild(n), n.click(), document.body.removeChild(n), URL.revokeObjectURL(t);
	}
}, Ue = Object.defineProperty, We = (e, t, n) => t in e ? Ue(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Ge = (e, t, n) => We(e, typeof t == "symbol" ? t : t + "", n), Ke = class {
	constructor(e, t = De) {
		Ge(this, "baseChunkLogger"), this.baseChunkLogger = new Re(e, t);
	}
	write(e) {
		this.baseChunkLogger.appendToLogs(e);
	}
	getLogs() {
		return this.baseChunkLogger.getLogs();
	}
	clearLogs() {
		this.baseChunkLogger.clearLogs();
	}
	getLogArray() {
		return this.baseChunkLogger.getLogArray();
	}
	logsToBlob(e) {
		return this.baseChunkLogger.logsToBlob(e);
	}
}, qe = Object.defineProperty, Je = Object.defineProperties, Ye = Object.getOwnPropertyDescriptors, Xe = Object.getOwnPropertySymbols, Ze = Object.prototype.hasOwnProperty, Qe = Object.prototype.propertyIsEnumerable, $e = (e, t, n) => t in e ? qe(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, et = (e, t) => {
	for (var n in t || (t = {})) Ze.call(t, n) && $e(e, n, t[n]);
	if (Xe) for (var n of Xe(t)) Qe.call(t, n) && $e(e, n, t[n]);
	return e;
}, tt = (e, t) => Je(e, Ye(t));
function nt(e) {
	return tt(et({}, e), { level: e?.level || Te.level });
}
function rt(e, t, n = Ee) {
	return e[n] = t, e;
}
function it(e, t = Ee) {
	return e[t] || "";
}
function at(e, t, n = Ee) {
	let r = it(e, n);
	return r.trim() ? `${r}/${t}` : t;
}
function ot(e, t, n = Ee) {
	let r = at(e, t, n);
	return rt(e.child({ context: r }), r, n);
}
function st(e) {
	let t = new He(e.opts?.level, e.maxSizeInBytes);
	return {
		logger: k.exports(tt(et({}, e.opts), {
			level: "trace",
			browser: tt(et({}, e.opts?.browser), { write: (e) => t.write(e) })
		})),
		chunkLoggerController: t
	};
}
function ct(e) {
	let t = new Ke(e.opts?.level, e.maxSizeInBytes);
	return {
		logger: k.exports(tt(et({}, e.opts), {
			level: "trace",
			browser: tt(et({}, e.opts?.browser), { write: (e) => t.write(e) })
		}), t),
		chunkLoggerController: t
	};
}
function lt(e) {
	if (typeof e.loggerOverride < "u" && typeof e.loggerOverride != "string") return {
		logger: e.loggerOverride,
		chunkLoggerController: null
	};
	let t = tt(et({}, e.opts), { level: typeof e.loggerOverride == "string" ? e.loggerOverride : e.opts?.level });
	return typeof window < "u" ? st(tt(et({}, e), { opts: t })) : ct(tt(et({}, e), { opts: t }));
}
// node_modules/@scure/base/lib/esm/index.js
b();
function ut(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function dt(e, t) {
	return Array.isArray(t) ? t.length === 0 ? !0 : e ? t.every((e) => typeof e == "string") : t.every((e) => Number.isSafeInteger(e)) : !1;
}
function ft(e) {
	if (typeof e != "function") throw Error("function expected");
	return !0;
}
function pt(e, t) {
	if (typeof t != "string") throw Error(`${e}: string expected`);
	return !0;
}
function mt(e) {
	if (!Number.isSafeInteger(e)) throw Error(`invalid integer: ${e}`);
}
function ht(e) {
	if (!Array.isArray(e)) throw Error("array expected");
}
function gt(e, t) {
	if (!dt(!0, t)) throw Error(`${e}: array of strings expected`);
}
function _t(e, t) {
	if (!dt(!1, t)) throw Error(`${e}: array of numbers expected`);
}
function vt(...e) {
	let t = (e) => e, n = (e, t) => (n) => e(t(n));
	return {
		encode: e.map((e) => e.encode).reduceRight(n, t),
		decode: e.map((e) => e.decode).reduce(n, t)
	};
}
function yt(e) {
	let t = typeof e == "string" ? e.split("") : e, n = t.length;
	gt("alphabet", t);
	let r = new Map(t.map((e, t) => [e, t]));
	return {
		encode: (r) => (ht(r), r.map((r) => {
			if (!Number.isSafeInteger(r) || r < 0 || r >= n) throw Error(`alphabet.encode: digit index outside alphabet "${r}". Allowed: ${e}`);
			return t[r];
		})),
		decode: (t) => (ht(t), t.map((t) => {
			pt("alphabet.decode", t);
			let n = r.get(t);
			if (n === void 0) throw Error(`Unknown letter: "${t}". Allowed: ${e}`);
			return n;
		}))
	};
}
function bt(e = "") {
	return pt("join", e), {
		encode: (t) => (gt("join.decode", t), t.join(e)),
		decode: (t) => (pt("join.decode", t), t.split(e))
	};
}
function xt(e, t = "=") {
	return mt(e), pt("padding", t), {
		encode(n) {
			for (gt("padding.encode", n); n.length * e % 8;) n.push(t);
			return n;
		},
		decode(n) {
			gt("padding.decode", n);
			let r = n.length;
			if (r * e % 8) throw Error("padding: invalid, string should have whole number of bytes");
			for (; r > 0 && n[r - 1] === t; r--) if ((r - 1) * e % 8 == 0) throw Error("padding: invalid, string has too much padding");
			return n.slice(0, r);
		}
	};
}
function St(e) {
	return ft(e), {
		encode: (e) => e,
		decode: (t) => e(t)
	};
}
function Ct(e, t, n) {
	if (t < 2) throw Error(`convertRadix: invalid from=${t}, base cannot be less than 2`);
	if (n < 2) throw Error(`convertRadix: invalid to=${n}, base cannot be less than 2`);
	if (ht(e), !e.length) return [];
	let r = 0, i = [], a = Array.from(e, (e) => {
		if (mt(e), e < 0 || e >= t) throw Error(`invalid integer: ${e}`);
		return e;
	}), o = a.length;
	for (;;) {
		let e = 0, s = !0;
		for (let i = r; i < o; i++) {
			let o = a[i], c = t * e, l = c + o;
			if (!Number.isSafeInteger(l) || c / t !== e || l - o !== c) throw Error("convertRadix: carry overflow");
			let u = l / n;
			e = l % n;
			let d = Math.floor(u);
			if (a[i] = d, !Number.isSafeInteger(d) || d * n + e !== l) throw Error("convertRadix: carry overflow");
			if (s) d ? s = !1 : r = i;
			else continue;
		}
		if (i.push(e), s) break;
	}
	for (let t = 0; t < e.length - 1 && e[t] === 0; t++) i.push(0);
	return i.reverse();
}
var wt = (e, t) => t === 0 ? e : wt(t, e % t), Tt = /* @__NO_SIDE_EFFECTS__ */ (e, t) => e + (t - wt(e, t)), Et = /* @__PURE__ */ (() => {
	let e = [];
	for (let t = 0; t < 40; t++) e.push(2 ** t);
	return e;
})();
function Dt(e, t, n, r) {
	if (ht(e), t <= 0 || t > 32) throw Error(`convertRadix2: wrong from=${t}`);
	if (n <= 0 || n > 32) throw Error(`convertRadix2: wrong to=${n}`);
	if (/* @__PURE__ */ Tt(t, n) > 32) throw Error(`convertRadix2: carry overflow from=${t} to=${n} carryBits=${/* @__PURE__ */ Tt(t, n)}`);
	let i = 0, a = 0, o = Et[t], s = Et[n] - 1, c = [];
	for (let r of e) {
		if (mt(r), r >= o) throw Error(`convertRadix2: invalid data word=${r} from=${t}`);
		if (i = i << t | r, a + t > 32) throw Error(`convertRadix2: carry overflow pos=${a} from=${t}`);
		for (a += t; a >= n; a -= n) c.push((i >> a - n & s) >>> 0);
		let e = Et[a];
		if (e === void 0) throw Error("invalid carry");
		i &= e - 1;
	}
	if (i = i << n - a & s, !r && a >= t) throw Error("Excess padding");
	if (!r && i > 0) throw Error(`Non-zero padding: ${i}`);
	return r && a > 0 && c.push(i >>> 0), c;
}
function Ot(e) {
	return mt(e), {
		encode: (t) => {
			if (!ut(t)) throw Error("radix.encode input should be Uint8Array");
			return Ct(Array.from(t), 256, e);
		},
		decode: (t) => (_t("radix.decode", t), Uint8Array.from(Ct(t, e, 256)))
	};
}
function kt(e, t = !1) {
	if (mt(e), e <= 0 || e > 32) throw Error("radix2: bits should be in (0..32]");
	if (/* @__PURE__ */ Tt(8, e) > 32 || /* @__PURE__ */ Tt(e, 8) > 32) throw Error("radix2: carry overflow");
	return {
		encode: (n) => {
			if (!ut(n)) throw Error("radix2.encode input should be Uint8Array");
			return Dt(Array.from(n), 8, e, !t);
		},
		decode: (n) => (_t("radix2.decode", n), Uint8Array.from(Dt(n, e, 8, t)))
	};
}
function At(e) {
	return ft(e), function(...t) {
		try {
			return e.apply(null, t);
		} catch {}
	};
}
vt(kt(4), yt("0123456789ABCDEF"), bt(""));
var jt = vt(kt(5), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), xt(5), bt(""));
vt(kt(5), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"), bt("")), vt(kt(5), yt("0123456789ABCDEFGHIJKLMNOPQRSTUV"), xt(5), bt("")), vt(kt(5), yt("0123456789ABCDEFGHIJKLMNOPQRSTUV"), bt("")), vt(kt(5), yt("0123456789ABCDEFGHJKMNPQRSTVWXYZ"), bt(""), St((e) => e.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1")));
var Mt = typeof Uint8Array.from([]).toBase64 == "function" && typeof Uint8Array.fromBase64 == "function";
Mt || vt(kt(6), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), xt(6), bt("")), vt(kt(6), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"), bt("")), Mt || vt(kt(6), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), xt(6), bt("")), vt(kt(6), yt("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"), bt(""));
var Nt = /* @__PURE__ */ /* @__NO_SIDE_EFFECTS__ */ ((e) => vt(Ot(58), yt(e), bt("")))("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"), Pt = vt(yt("qpzry9x8gf2tvdw0s3jn54khce6mua7l"), bt("")), Ft = [
	996825010,
	642813549,
	513874426,
	0x3d4233dd,
	705979059
];
function It(e) {
	let t = e >> 25, n = (e & 33554431) << 5;
	for (let e = 0; e < Ft.length; e++) (t >> e & 1) == 1 && (n ^= Ft[e]);
	return n;
}
function Lt(e, t, n = 1) {
	let r = e.length, i = 1;
	for (let t = 0; t < r; t++) {
		let n = e.charCodeAt(t);
		if (n < 33 || n > 126) throw Error(`Invalid prefix (${e})`);
		i = It(i) ^ n >> 5;
	}
	i = It(i);
	for (let t = 0; t < r; t++) i = It(i) ^ e.charCodeAt(t) & 31;
	for (let e of t) i = It(i) ^ e;
	for (let e = 0; e < 6; e++) i = It(i);
	return i ^= n, Pt.encode(Dt([i % Et[30]], 30, 5, !1));
}
function Rt(e) {
	let t = e === "bech32" ? 1 : 734539939, n = kt(5), r = n.decode, i = n.encode, a = At(r);
	function o(e, n, r = 90) {
		pt("bech32.encode prefix", e), ut(n) && (n = Array.from(n)), _t("bech32.encode", n);
		let i = e.length;
		if (i === 0) throw TypeError(`Invalid prefix length ${i}`);
		let a = i + 7 + n.length;
		if (r !== !1 && a > r) throw TypeError(`Length ${a} exceeds limit ${r}`);
		let o = e.toLowerCase(), s = Lt(o, n, t);
		return `${o}1${Pt.encode(n)}${s}`;
	}
	function s(e, n = 90) {
		pt("bech32.decode input", e);
		let r = e.length;
		if (r < 8 || n !== !1 && r > n) throw TypeError(`invalid string length: ${r} (${e}). Expected (8..${n})`);
		let i = e.toLowerCase();
		if (e !== i && e !== e.toUpperCase()) throw Error("String must be lowercase or uppercase");
		let a = i.lastIndexOf("1");
		if (a === 0 || a === -1) throw Error("Letter \"1\" must be present between prefix and data only");
		let o = i.slice(0, a), s = i.slice(a + 1);
		if (s.length < 6) throw Error("Data must be at least 6 characters long");
		let c = Pt.decode(s).slice(0, -6), l = Lt(o, c, t);
		if (!s.endsWith(l)) throw Error(`Invalid checksum in ${e}: expected "${l}"`);
		return {
			prefix: o,
			words: c
		};
	}
	let c = At(s);
	function l(e) {
		let { prefix: t, words: n } = s(e, !1);
		return {
			prefix: t,
			words: n,
			bytes: r(n)
		};
	}
	function u(e, t) {
		return o(e, i(t));
	}
	return {
		encode: o,
		decode: s,
		encodeFromBytes: u,
		decodeToBytes: l,
		decodeUnsafe: c,
		fromWords: r,
		fromWordsUnsafe: a,
		toWords: i
	};
}
Rt("bech32"), Rt("bech32m"), typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function" || vt(kt(4), yt("0123456789abcdef"), bt(""), St((e) => {
	if (typeof e != "string" || e.length % 2 != 0) throw TypeError(`hex.decode: expected string, got ${typeof e} with length ${e.length}`);
	return e.toLowerCase();
}));
// node_modules/tslib/tslib.es6.js
var zt = /* @__PURE__ */ i({
	__assign: () => un,
	__asyncDelegator: () => tn,
	__asyncGenerator: () => en,
	__asyncValues: () => nn,
	__await: () => $t,
	__awaiter: () => Gt,
	__classPrivateFieldGet: () => sn,
	__classPrivateFieldSet: () => cn,
	__createBinding: () => qt,
	__decorate: () => Ht,
	__exportStar: () => Jt,
	__extends: () => Bt,
	__generator: () => Kt,
	__importDefault: () => on,
	__importStar: () => an,
	__makeTemplateObject: () => rn,
	__metadata: () => Wt,
	__param: () => Ut,
	__read: () => Xt,
	__rest: () => Vt,
	__spread: () => Zt,
	__spreadArrays: () => Qt,
	__values: () => Yt
});
function Bt(e, t) {
	ln(e, t);
	function n() {
		this.constructor = e;
	}
	e.prototype = t === null ? Object.create(t) : (n.prototype = t.prototype, new n());
}
function Vt(e, t) {
	var n = {};
	for (var r in e) Object.prototype.hasOwnProperty.call(e, r) && t.indexOf(r) < 0 && (n[r] = e[r]);
	if (e != null && typeof Object.getOwnPropertySymbols == "function") for (var i = 0, r = Object.getOwnPropertySymbols(e); i < r.length; i++) t.indexOf(r[i]) < 0 && Object.prototype.propertyIsEnumerable.call(e, r[i]) && (n[r[i]] = e[r[i]]);
	return n;
}
function Ht(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
function Ut(e, t) {
	return function(n, r) {
		t(n, r, e);
	};
}
function Wt(e, t) {
	if (typeof Reflect == "object" && typeof Reflect.metadata == "function") return Reflect.metadata(e, t);
}
function Gt(e, t, n, r) {
	function i(e) {
		return e instanceof n ? e : new n(function(t) {
			t(e);
		});
	}
	return new (n || (n = Promise))(function(n, a) {
		function o(e) {
			try {
				c(r.next(e));
			} catch (e) {
				a(e);
			}
		}
		function s(e) {
			try {
				c(r.throw(e));
			} catch (e) {
				a(e);
			}
		}
		function c(e) {
			e.done ? n(e.value) : i(e.value).then(o, s);
		}
		c((r = r.apply(e, t || [])).next());
	});
}
function Kt(e, t) {
	var n = {
		label: 0,
		sent: function() {
			if (a[0] & 1) throw a[1];
			return a[1];
		},
		trys: [],
		ops: []
	}, r, i, a, o = {
		next: s(0),
		throw: s(1),
		return: s(2)
	};
	return typeof Symbol == "function" && (o[Symbol.iterator] = function() {
		return this;
	}), o;
	function s(e) {
		return function(t) {
			return c([e, t]);
		};
	}
	function c(o) {
		if (r) throw TypeError("Generator is already executing.");
		for (; n;) try {
			if (r = 1, i && (a = o[0] & 2 ? i.return : o[0] ? i.throw || ((a = i.return) && a.call(i), 0) : i.next) && !(a = a.call(i, o[1])).done) return a;
			switch (i = 0, a && (o = [o[0] & 2, a.value]), o[0]) {
				case 0:
				case 1:
					a = o;
					break;
				case 4: return n.label++, {
					value: o[1],
					done: !1
				};
				case 5:
					n.label++, i = o[1], o = [0];
					continue;
				case 7:
					o = n.ops.pop(), n.trys.pop();
					continue;
				default:
					if (a = n.trys, !(a = a.length > 0 && a[a.length - 1]) && (o[0] === 6 || o[0] === 2)) {
						n = 0;
						continue;
					}
					if (o[0] === 3 && (!a || o[1] > a[0] && o[1] < a[3])) {
						n.label = o[1];
						break;
					}
					if (o[0] === 6 && n.label < a[1]) {
						n.label = a[1], a = o;
						break;
					}
					if (a && n.label < a[2]) {
						n.label = a[2], n.ops.push(o);
						break;
					}
					a[2] && n.ops.pop(), n.trys.pop();
					continue;
			}
			o = t.call(e, n);
		} catch (e) {
			o = [6, e], i = 0;
		} finally {
			r = a = 0;
		}
		if (o[0] & 5) throw o[1];
		return {
			value: o[0] ? o[1] : void 0,
			done: !0
		};
	}
}
function qt(e, t, n, r) {
	r === void 0 && (r = n), e[r] = t[n];
}
function Jt(e, t) {
	for (var n in e) n !== "default" && !t.hasOwnProperty(n) && (t[n] = e[n]);
}
function Yt(e) {
	var t = typeof Symbol == "function" && Symbol.iterator, n = t && e[t], r = 0;
	if (n) return n.call(e);
	if (e && typeof e.length == "number") return { next: function() {
		return e && r >= e.length && (e = void 0), {
			value: e && e[r++],
			done: !e
		};
	} };
	throw TypeError(t ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function Xt(e, t) {
	var n = typeof Symbol == "function" && e[Symbol.iterator];
	if (!n) return e;
	var r = n.call(e), i, a = [], o;
	try {
		for (; (t === void 0 || t-- > 0) && !(i = r.next()).done;) a.push(i.value);
	} catch (e) {
		o = { error: e };
	} finally {
		try {
			i && !i.done && (n = r.return) && n.call(r);
		} finally {
			if (o) throw o.error;
		}
	}
	return a;
}
function Zt() {
	for (var e = [], t = 0; t < arguments.length; t++) e = e.concat(Xt(arguments[t]));
	return e;
}
function Qt() {
	for (var e = 0, t = 0, n = arguments.length; t < n; t++) e += arguments[t].length;
	for (var r = Array(e), i = 0, t = 0; t < n; t++) for (var a = arguments[t], o = 0, s = a.length; o < s; o++, i++) r[i] = a[o];
	return r;
}
function $t(e) {
	return this instanceof $t ? (this.v = e, this) : new $t(e);
}
function en(e, t, n) {
	if (!Symbol.asyncIterator) throw TypeError("Symbol.asyncIterator is not defined.");
	var r = n.apply(e, t || []), i, a = [];
	return i = {}, o("next"), o("throw"), o("return"), i[Symbol.asyncIterator] = function() {
		return this;
	}, i;
	function o(e) {
		r[e] && (i[e] = function(t) {
			return new Promise(function(n, r) {
				a.push([
					e,
					t,
					n,
					r
				]) > 1 || s(e, t);
			});
		});
	}
	function s(e, t) {
		try {
			c(r[e](t));
		} catch (e) {
			d(a[0][3], e);
		}
	}
	function c(e) {
		e.value instanceof $t ? Promise.resolve(e.value.v).then(l, u) : d(a[0][2], e);
	}
	function l(e) {
		s("next", e);
	}
	function u(e) {
		s("throw", e);
	}
	function d(e, t) {
		e(t), a.shift(), a.length && s(a[0][0], a[0][1]);
	}
}
function tn(e) {
	var t = {}, n;
	return r("next"), r("throw", function(e) {
		throw e;
	}), r("return"), t[Symbol.iterator] = function() {
		return this;
	}, t;
	function r(r, i) {
		t[r] = e[r] ? function(t) {
			return (n = !n) ? {
				value: $t(e[r](t)),
				done: r === "return"
			} : i ? i(t) : t;
		} : i;
	}
}
function nn(e) {
	if (!Symbol.asyncIterator) throw TypeError("Symbol.asyncIterator is not defined.");
	var t = e[Symbol.asyncIterator], n;
	return t ? t.call(e) : (e = typeof Yt == "function" ? Yt(e) : e[Symbol.iterator](), n = {}, r("next"), r("throw"), r("return"), n[Symbol.asyncIterator] = function() {
		return this;
	}, n);
	function r(t) {
		n[t] = e[t] && function(n) {
			return new Promise(function(r, a) {
				n = e[t](n), i(r, a, n.done, n.value);
			});
		};
	}
	function i(e, t, n, r) {
		Promise.resolve(r).then(function(t) {
			e({
				value: t,
				done: n
			});
		}, t);
	}
}
function rn(e, t) {
	return Object.defineProperty ? Object.defineProperty(e, "raw", { value: t }) : e.raw = t, e;
}
function an(e) {
	if (e && e.__esModule) return e;
	var t = {};
	if (e != null) for (var n in e) Object.hasOwnProperty.call(e, n) && (t[n] = e[n]);
	return t.default = e, t;
}
function on(e) {
	return e && e.__esModule ? e : { default: e };
}
function sn(e, t) {
	if (!t.has(e)) throw TypeError("attempted to get private field on non-instance");
	return t.get(e);
}
function cn(e, t, n) {
	if (!t.has(e)) throw TypeError("attempted to set private field on non-instance");
	return t.set(e, n), n;
}
var ln, un, dn = n((() => {
	ln = function(e, t) {
		return ln = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(e, t) {
			e.__proto__ = t;
		} || function(e, t) {
			for (var n in t) t.hasOwnProperty(n) && (e[n] = t[n]);
		}, ln(e, t);
	}, un = function() {
		return un = Object.assign || function(e) {
			for (var t, n = 1, r = arguments.length; n < r; n++) for (var i in t = arguments[n], t) Object.prototype.hasOwnProperty.call(t, i) && (e[i] = t[i]);
			return e;
		}, un.apply(this, arguments);
	};
})), fn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.delay = void 0, e.delay = function(e) {
		return new Promise((t) => {
			setTimeout(() => {
				t(!0);
			}, e);
		});
	};
})), pn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ONE_THOUSAND = e.ONE_HUNDRED = void 0, e.ONE_HUNDRED = 100, e.ONE_THOUSAND = 1e3;
})), mn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ONE_YEAR = e.FOUR_WEEKS = e.THREE_WEEKS = e.TWO_WEEKS = e.ONE_WEEK = e.THIRTY_DAYS = e.SEVEN_DAYS = e.FIVE_DAYS = e.THREE_DAYS = e.ONE_DAY = e.TWENTY_FOUR_HOURS = e.TWELVE_HOURS = e.SIX_HOURS = e.THREE_HOURS = e.ONE_HOUR = e.SIXTY_MINUTES = e.THIRTY_MINUTES = e.TEN_MINUTES = e.FIVE_MINUTES = e.ONE_MINUTE = e.SIXTY_SECONDS = e.THIRTY_SECONDS = e.TEN_SECONDS = e.FIVE_SECONDS = e.ONE_SECOND = void 0, e.ONE_SECOND = 1, e.FIVE_SECONDS = 5, e.TEN_SECONDS = 10, e.THIRTY_SECONDS = 30, e.SIXTY_SECONDS = 60, e.ONE_MINUTE = e.SIXTY_SECONDS, e.FIVE_MINUTES = e.ONE_MINUTE * 5, e.TEN_MINUTES = e.ONE_MINUTE * 10, e.THIRTY_MINUTES = e.ONE_MINUTE * 30, e.SIXTY_MINUTES = e.ONE_MINUTE * 60, e.ONE_HOUR = e.SIXTY_MINUTES, e.THREE_HOURS = e.ONE_HOUR * 3, e.SIX_HOURS = e.ONE_HOUR * 6, e.TWELVE_HOURS = e.ONE_HOUR * 12, e.TWENTY_FOUR_HOURS = e.ONE_HOUR * 24, e.ONE_DAY = e.TWENTY_FOUR_HOURS, e.THREE_DAYS = e.ONE_DAY * 3, e.FIVE_DAYS = e.ONE_DAY * 5, e.SEVEN_DAYS = e.ONE_DAY * 7, e.THIRTY_DAYS = e.ONE_DAY * 30, e.ONE_WEEK = e.SEVEN_DAYS, e.TWO_WEEKS = e.ONE_WEEK * 2, e.THREE_WEEKS = e.ONE_WEEK * 3, e.FOUR_WEEKS = e.ONE_WEEK * 4, e.ONE_YEAR = e.ONE_DAY * 365;
})), hn = /* @__PURE__ */ a(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	var n = (dn(), e(zt));
	n.__exportStar(pn(), t), n.__exportStar(mn(), t);
})), gn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.fromMiliseconds = e.toMiliseconds = void 0;
	var t = hn();
	e.toMiliseconds = function(e) {
		return e * t.ONE_THOUSAND;
	}, e.fromMiliseconds = function(e) {
		return Math.floor(e / t.ONE_THOUSAND);
	};
})), _n = /* @__PURE__ */ a(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	var n = (dn(), e(zt));
	n.__exportStar(fn(), t), n.__exportStar(gn(), t);
})), vn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Watch = void 0;
	var t = class {
		constructor() {
			this.timestamps = /* @__PURE__ */ new Map();
		}
		start(e) {
			if (this.timestamps.has(e)) throw Error(`Watch already started for label: ${e}`);
			this.timestamps.set(e, { started: Date.now() });
		}
		stop(e) {
			let t = this.get(e);
			if (t.elapsed !== void 0) throw Error(`Watch already stopped for label: ${e}`);
			let n = Date.now() - t.started;
			this.timestamps.set(e, {
				started: t.started,
				elapsed: n
			});
		}
		get(e) {
			let t = this.timestamps.get(e);
			if (t === void 0) throw Error(`No timestamp found for label: ${e}`);
			return t;
		}
		elapsed(e) {
			let t = this.get(e);
			return t.elapsed || Date.now() - t.started;
		}
	};
	e.Watch = t, e.default = t;
})), yn = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.IWatch = void 0, e.IWatch = class {};
})), bn = /* @__PURE__ */ a(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), (dn(), e(zt)).__exportStar(yn(), t);
})), xn = /* @__PURE__ */ a(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	var n = (dn(), e(zt));
	n.__exportStar(_n(), t), n.__exportStar(vn(), t), n.__exportStar(bn(), t), n.__exportStar(hn(), t);
})), Sn = class {}, Cn = /* @__PURE__ */ r(S()), z = xn(), wn = class extends Sn {
	constructor(e) {
		super();
	}
}, Tn = z.FIVE_SECONDS, En = { pulse: "heartbeat_pulse" }, Dn = class e extends wn {
	constructor(e) {
		super(e), this.events = new Cn.EventEmitter(), this.interval = Tn, this.interval = e?.interval || Tn;
	}
	static async init(t) {
		let n = new e(t);
		return await n.init(), n;
	}
	async init() {
		await this.initialize();
	}
	stop() {
		clearInterval(this.intervalRef);
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	async initialize() {
		this.intervalRef = setInterval(() => this.pulse(), (0, z.toMiliseconds)(this.interval));
	}
	pulse() {
		this.events.emit(En.pulse);
	}
}, On = /"(?:_|\\u0{2}5[Ff]){2}(?:p|\\u0{2}70)(?:r|\\u0{2}72)(?:o|\\u0{2}6[Ff])(?:t|\\u0{2}74)(?:o|\\u0{2}6[Ff])(?:_|\\u0{2}5[Ff]){2}"\s*:/, kn = /"(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)"\s*:/, An = /^\s*["[{]|^\s*-?\d{1,16}(\.\d{1,17})?([Ee][+-]?\d+)?\s*$/;
function jn(e, t) {
	if (e === "__proto__" || e === "constructor" && t && typeof t == "object" && "prototype" in t) Mn(e);
	else return t;
}
function Mn(e) {
	console.warn(`[destr] Dropping "${e}" key to prevent prototype pollution.`);
}
function Nn(e, t = {}) {
	if (typeof e != "string") return e;
	if (e[0] === "\"" && e[e.length - 1] === "\"" && e.indexOf("\\") === -1) return e.slice(1, -1);
	let n = e.trim();
	if (n.length <= 9) switch (n.toLowerCase()) {
		case "true": return !0;
		case "false": return !1;
		case "undefined": return;
		case "null": return null;
		case "nan": return NaN;
		case "infinity": return 1e400;
		case "-infinity": return -1e400;
	}
	if (!An.test(e)) {
		if (t.strict) throw SyntaxError("[destr] Invalid JSON");
		return e;
	}
	try {
		if (On.test(e) || kn.test(e)) {
			if (t.strict) throw Error("[destr] Possible prototype pollution");
			return JSON.parse(e, jn);
		}
		return JSON.parse(e);
	} catch (n) {
		if (t.strict) throw n;
		return e;
	}
}
// node_modules/unstorage/dist/shared/unstorage.lWbgcyKt.mjs
function Pn(e) {
	return !e || typeof e.then != "function" ? Promise.resolve(e) : e;
}
function Fn(e, ...t) {
	try {
		return Pn(e(...t));
	} catch (e) {
		return Promise.reject(e);
	}
}
function In(e) {
	let t = typeof e;
	return e === null || t !== "object" && t !== "function";
}
function Ln(e) {
	let t = Object.getPrototypeOf(e);
	return !t || t.isPrototypeOf(Object);
}
function Rn(e) {
	if (In(e)) return String(e);
	if (Ln(e) || Array.isArray(e)) return JSON.stringify(e);
	if (typeof e.toJSON == "function") return Rn(e.toJSON());
	throw Error("[unstorage] Cannot stringify value!");
}
var zn = "base64:";
function Bn(e) {
	return typeof e == "string" ? e : zn + Un(e);
}
function Vn(e) {
	return typeof e != "string" || !e.startsWith(zn) ? e : Hn(e.slice(7));
}
function Hn(e) {
	return globalThis.Buffer ? Buffer.from(e, "base64") : Uint8Array.from(globalThis.atob(e), (e) => e.codePointAt(0));
}
function Un(e) {
	return globalThis.Buffer ? Buffer.from(e).toString("base64") : globalThis.btoa(String.fromCodePoint(...e));
}
function Wn(e) {
	return e && e.split("?")[0]?.replace(/[/\\]/g, ":").replace(/:+/g, ":").replace(/^:|:$/g, "") || "";
}
function Gn(e) {
	return e.split(":").some((e) => e === "." || e === "..");
}
function Kn(...e) {
	return Wn(e.join(":"));
}
function qn(e) {
	return e = Wn(e), e ? e + ":" : "";
}
function Jn(e, t) {
	if (t === void 0) return !0;
	let n = 0, r = e.indexOf(":");
	for (; r > -1;) n++, r = e.indexOf(":", r + 1);
	return n <= t;
}
function Yn(e, t) {
	return t ? e.startsWith(t) && e[e.length - 1] !== "$" : e[e.length - 1] !== "$";
}
// node_modules/unstorage/dist/index.mjs
function Xn(e) {
	return e;
}
var Zn = "memory", Qn = Xn(() => {
	let e = /* @__PURE__ */ new Map();
	return {
		name: Zn,
		getInstance: () => e,
		hasItem(t) {
			return e.has(t);
		},
		getItem(t) {
			return e.get(t) ?? null;
		},
		getItemRaw(t) {
			return e.get(t) ?? null;
		},
		setItem(t, n) {
			e.set(t, n);
		},
		setItemRaw(t, n) {
			e.set(t, n);
		},
		removeItem(t) {
			e.delete(t);
		},
		getKeys() {
			return [...e.keys()];
		},
		clear() {
			e.clear();
		},
		dispose() {
			e.clear();
		}
	};
});
function $n(e = {}) {
	let t = {
		mounts: { "": e.driver || Qn() },
		mountpoints: [""],
		watching: !1,
		watchListeners: [],
		unwatch: {}
	}, n = (e) => {
		let t = Wn(e);
		if (!t || Gn(t)) throw Error(`[unstorage] Invalid key: ${JSON.stringify(e)}`);
		return t;
	}, r = (e) => {
		let t = qn(e);
		if (Gn(t)) throw Error(`[unstorage] Invalid base: ${JSON.stringify(e)}`);
		return t;
	}, i = (e) => {
		for (let n of t.mountpoints) if (e.startsWith(n)) return {
			base: n,
			relativeKey: e.slice(n.length),
			driver: t.mounts[n]
		};
		return {
			base: "",
			relativeKey: e,
			driver: t.mounts[""]
		};
	}, a = (e, n) => t.mountpoints.filter((t) => t.startsWith(e) || n && e.startsWith(t)).map((n) => ({
		relativeBase: e.length > n.length ? e.slice(n.length) : void 0,
		mountpoint: n,
		driver: t.mounts[n]
	})), o = (e, n) => {
		if (t.watching) {
			n = Wn(n);
			for (let r of t.watchListeners) r(e, n);
		}
	}, s = async () => {
		if (!t.watching) {
			t.watching = !0;
			for (let e in t.mounts) t.unwatch[e] = await er(t.mounts[e], o, e);
		}
	}, c = async () => {
		if (t.watching) {
			for (let e in t.unwatch) await t.unwatch[e]();
			t.unwatch = {}, t.watching = !1;
		}
	}, l = (e, t, r) => {
		let a = /* @__PURE__ */ new Map(), o = (e) => {
			let t = a.get(e.base);
			return t || (t = {
				driver: e.driver,
				base: e.base,
				items: []
			}, a.set(e.base, t)), t;
		};
		for (let r of e) {
			let e = typeof r == "string", a = n(e ? r : r.key), s = e ? void 0 : r.value, c = e || !r.options ? t : {
				...t,
				...r.options
			}, l = i(a);
			o(l).items.push({
				key: a,
				value: s,
				relativeKey: l.relativeKey,
				options: c
			});
		}
		return Promise.all([...a.values()].map((e) => r(e))).then((e) => e.flat());
	}, u = {
		async hasItem(e, t = {}) {
			e = n(e);
			let { relativeKey: r, driver: a } = i(e);
			return Fn(a.hasItem, r, t);
		},
		async getItem(e, t = {}) {
			e = n(e);
			let { relativeKey: r, driver: a } = i(e);
			return Fn(a.getItem, r, t).then((e) => Nn(e));
		},
		async getItems(e, t = {}) {
			return l(e, t, (e) => e.driver.getItems ? Fn(e.driver.getItems, e.items.map((e) => ({
				key: e.relativeKey,
				options: e.options
			})), t).then((t) => t.map((t) => ({
				key: Kn(e.base, t.key),
				value: Nn(t.value)
			}))) : Promise.all(e.items.map((t) => Fn(e.driver.getItem, t.relativeKey, t.options).then((e) => ({
				key: t.key,
				value: Nn(e)
			})))));
		},
		async getItemRaw(e, t = {}) {
			e = n(e);
			let { relativeKey: r, driver: a } = i(e);
			return a.getItemRaw ? Fn(a.getItemRaw, r, t) : Fn(a.getItem, r, t).then((e) => Vn(e));
		},
		async setItem(e, t, r = {}) {
			if (t === void 0) return u.removeItem(e);
			e = n(e);
			let { relativeKey: a, driver: s } = i(e);
			s.setItem && (await Fn(s.setItem, a, Rn(t), r), s.watch || o("update", e));
		},
		async setItems(e, t) {
			await l(e, t, async (e) => {
				if (e.driver.setItems) return Fn(e.driver.setItems, e.items.map((e) => ({
					key: e.relativeKey,
					value: Rn(e.value),
					options: e.options
				})), t);
				e.driver.setItem && await Promise.all(e.items.map((t) => Fn(e.driver.setItem, t.relativeKey, Rn(t.value), t.options)));
			});
		},
		async setItemRaw(e, t, r = {}) {
			if (t === void 0) return u.removeItem(e, r);
			e = n(e);
			let { relativeKey: a, driver: s } = i(e);
			if (s.setItemRaw) await Fn(s.setItemRaw, a, t, r);
			else if (s.setItem) await Fn(s.setItem, a, Bn(t), r);
			else return;
			s.watch || o("update", e);
		},
		async removeItem(e, t = {}) {
			typeof t == "boolean" && (t = { removeMeta: t }), e = n(e);
			let { relativeKey: r, driver: a } = i(e);
			a.removeItem && (await Fn(a.removeItem, r, t), (t.removeMeta || t.removeMata) && await Fn(a.removeItem, r + "$", t), a.watch || o("remove", e));
		},
		async getMeta(e, t = {}) {
			typeof t == "boolean" && (t = { nativeOnly: t }), e = n(e);
			let { relativeKey: r, driver: a } = i(e), o = /* @__PURE__ */ Object.create(null);
			if (a.getMeta && Object.assign(o, await Fn(a.getMeta, r, t)), !t.nativeOnly) {
				let e = await Fn(a.getItem, r + "$", t).then((e) => Nn(e));
				e && typeof e == "object" && (typeof e.atime == "string" && (e.atime = new Date(e.atime)), typeof e.mtime == "string" && (e.mtime = new Date(e.mtime)), Object.assign(o, e));
			}
			return o;
		},
		async setMeta(e, t, r = {}) {
			return this.setItem(n(e) + "$", t, r);
		},
		async removeMeta(e, t = {}) {
			return this.removeItem(n(e) + "$", t);
		},
		async getKeys(e, t = {}) {
			e = r(e);
			let n = a(e, !0), i = [], o = [], s = !0;
			for (let e of n) {
				e.driver.flags?.maxDepth || (s = !1);
				let n = await Fn(e.driver.getKeys, e.relativeBase, t);
				for (let t of n) {
					let n = e.mountpoint + Wn(t);
					i.some((e) => n.startsWith(e)) || o.push(n);
				}
				i = [e.mountpoint, ...i.filter((t) => !t.startsWith(e.mountpoint))];
			}
			let c = t.maxDepth !== void 0 && !s;
			return o.filter((n) => (!c || Jn(n, t.maxDepth)) && Yn(n, e));
		},
		async clear(e, t = {}) {
			e = r(e), await Promise.all(a(e, !1).map(async (e) => {
				if (e.driver.clear) return Fn(e.driver.clear, e.relativeBase, t);
				if (e.driver.removeItem) {
					let n = await e.driver.getKeys(e.relativeBase || "", t);
					return Promise.all(n.map((n) => e.driver.removeItem(n, t)));
				}
			}));
		},
		async dispose() {
			await Promise.all(Object.values(t.mounts).map((e) => tr(e)));
		},
		async watch(e) {
			return await s(), t.watchListeners.push(e), async () => {
				t.watchListeners = t.watchListeners.filter((t) => t !== e), t.watchListeners.length === 0 && await c();
			};
		},
		async unwatch() {
			t.watchListeners = [], await c();
		},
		mount(e, n) {
			if (e = r(e), e && t.mounts[e]) throw Error(`already mounted at ${e}`);
			return e && (t.mountpoints.push(e), t.mountpoints.sort((e, t) => t.length - e.length)), t.mounts[e] = n, t.watching && Promise.resolve(er(n, o, e)).then((n) => {
				t.unwatch[e] = n;
			}).catch(console.error), u;
		},
		async unmount(e, n = !0) {
			e = qn(e), e && t.mounts[e] && (t.watching && e in t.unwatch && (t.unwatch[e]?.(), delete t.unwatch[e]), n && await tr(t.mounts[e]), t.mountpoints = t.mountpoints.filter((t) => t !== e), delete t.mounts[e]);
		},
		getMount(e = "") {
			e = Wn(e) + ":";
			let t = i(e);
			return {
				driver: t.driver,
				base: t.base
			};
		},
		getMounts(e = "", t = {}) {
			return e = Wn(e), a(e, t.parents).map((e) => ({
				driver: e.driver,
				base: e.mountpoint
			}));
		},
		keys: (e, t = {}) => u.getKeys(e, t),
		get: (e, t = {}) => u.getItem(e, t),
		set: (e, t, n = {}) => u.setItem(e, t, n),
		has: (e, t = {}) => u.hasItem(e, t),
		del: (e, t = {}) => u.removeItem(e, t),
		remove: (e, t = {}) => u.removeItem(e, t)
	};
	return u;
}
function er(e, t, n) {
	return e.watch ? e.watch((e, r) => t(e, n + r)) : () => {};
}
async function tr(e) {
	typeof e.dispose == "function" && await Fn(e.dispose);
}
// node_modules/@walletconnect/safe-json/dist/esm/index.js
var nr = (e) => JSON.stringify(e, (e, t) => typeof t == "bigint" ? t.toString() + "n" : t), rr = (e) => {
	let t = e.replace(/([\[:])?(\d{17,}|(?:[9](?:[1-9]07199254740991|0[1-9]7199254740991|00[8-9]199254740991|007[2-9]99254740991|007199[3-9]54740991|0071992[6-9]4740991|00719925[5-9]740991|007199254[8-9]40991|0071992547[5-9]0991|00719925474[1-9]991|00719925474099[2-9])))([,\}\]])/g, "$1\"$2n\"$3");
	return JSON.parse(t, (e, t) => typeof t == "string" && t.match(/^\d+n$/) ? BigInt(t.substring(0, t.length - 1)) : t);
};
function ir(e) {
	if (typeof e != "string") throw Error(`Cannot safe json parse value of type ${typeof e}`);
	try {
		return rr(e);
	} catch {
		return e;
	}
}
function ar(e) {
	return typeof e == "string" ? e : nr(e) || "";
}
// node_modules/@walletconnect/keyvaluestorage/dist/index.es.js
var or = "idb-keyval", sr = (e = {}) => {
	let t = e.base && e.base.length > 0 ? `${e.base}:` : "", n = (e) => t + e, r;
	return e.dbName && e.storeName && (r = T(e.dbName, e.storeName)), {
		name: or,
		options: e,
		async hasItem(e) {
			return typeof await w(n(e), r) < "u";
		},
		async getItem(e) {
			return await w(n(e), r) ?? null;
		},
		setItem(e, t) {
			return E(n(e), t, r);
		},
		removeItem(e) {
			return D(n(e), r);
		},
		getKeys() {
			return C(r);
		},
		clear() {
			return O(r);
		}
	};
}, cr = "WALLET_CONNECT_V2_INDEXED_DB", lr = "keyvaluestorage", ur = class {
	constructor() {
		this.indexedDb = $n({ driver: sr({
			dbName: cr,
			storeName: lr
		}) });
	}
	async getKeys() {
		return this.indexedDb.getKeys();
	}
	async getEntries() {
		return (await this.indexedDb.getItems(await this.indexedDb.getKeys())).map((e) => [e.key, e.value]);
	}
	async getItem(e) {
		let t = await this.indexedDb.getItem(e);
		if (t !== null) return t;
	}
	async setItem(e, t) {
		await this.indexedDb.setItem(e, ar(t));
	}
	async removeItem(e) {
		await this.indexedDb.removeItem(e);
	}
}, dr = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : {}, fr = { exports: {} };
(function() {
	let e;
	function t() {}
	e = t, e.prototype.getItem = function(e) {
		return this.hasOwnProperty(e) ? String(this[e]) : null;
	}, e.prototype.setItem = function(e, t) {
		this[e] = String(t);
	}, e.prototype.removeItem = function(e) {
		delete this[e];
	}, e.prototype.clear = function() {
		let e = this;
		Object.keys(e).forEach(function(t) {
			e[t] = void 0, delete e[t];
		});
	}, e.prototype.key = function(e) {
		return e = e || 0, Object.keys(this)[e];
	}, e.prototype.__defineGetter__("length", function() {
		return Object.keys(this).length;
	}), fr.exports = typeof dr < "u" && dr.localStorage ? dr.localStorage : typeof window < "u" && window.localStorage ? window.localStorage : new t();
})();
function pr(e) {
	return [e[0], ir(e[1] ?? "")];
}
var mr = class {
	constructor() {
		this.localStorage = fr.exports;
	}
	async getKeys() {
		return Object.keys(this.localStorage);
	}
	async getEntries() {
		return Object.entries(this.localStorage).map(pr);
	}
	async getItem(e) {
		let t = this.localStorage.getItem(e);
		if (t !== null) return ir(t);
	}
	async setItem(e, t) {
		this.localStorage.setItem(e, ar(t));
	}
	async removeItem(e) {
		this.localStorage.removeItem(e);
	}
}, hr = "wc_storage_version", gr = 1, _r = async (e, t, n) => {
	let r = hr, i = await t.getItem(r);
	if (i && i >= gr) {
		n(t);
		return;
	}
	let a = await e.getKeys();
	if (!a.length) {
		n(t);
		return;
	}
	let o = [];
	for (; a.length;) {
		let n = a.shift();
		if (!n) continue;
		let r = n.toLowerCase();
		if (r.includes("wc@") || r.includes("walletconnect") || r.includes("wc_") || r.includes("wallet_connect")) {
			let r = await e.getItem(n);
			await t.setItem(n, r), o.push(n);
		}
	}
	await t.setItem(r, gr), n(t), vr(e, o);
}, vr = async (e, t) => {
	t.length && t.forEach(async (t) => {
		await e.removeItem(t);
	});
}, yr = class {
	constructor() {
		this.initialized = !1, this.setInitialized = (e) => {
			this.storage = e, this.initialized = !0;
		};
		let e = new mr();
		this.storage = e;
		try {
			_r(e, new ur(), this.setInitialized);
		} catch {
			this.initialized = !0;
		}
	}
	async getKeys() {
		return await this.initialize(), this.storage.getKeys();
	}
	async getEntries() {
		return await this.initialize(), this.storage.getEntries();
	}
	async getItem(e) {
		return await this.initialize(), this.storage.getItem(e);
	}
	async setItem(e, t) {
		return await this.initialize(), this.storage.setItem(e, t);
	}
	async removeItem(e) {
		return await this.initialize(), this.storage.removeItem(e);
	}
	async initialize() {
		this.initialized || await new Promise((e) => {
			let t = setInterval(() => {
				this.initialized && (clearInterval(t), e());
			}, 20);
		});
	}
}, br = Object.defineProperty, xr = (e, t, n) => t in e ? br(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Sr = (e, t, n) => xr(e, typeof t == "symbol" ? t : t + "", n), Cr = class extends Sn {
	constructor(e) {
		super(), this.opts = e, Sr(this, "protocol", "wc"), Sr(this, "version", 2);
	}
}, wr = Object.defineProperty, Tr = (e, t, n) => t in e ? wr(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Er = (e, t, n) => Tr(e, typeof t == "symbol" ? t : t + "", n), Dr = class extends Sn {
	constructor(e, t) {
		super(), this.core = e, this.logger = t, Er(this, "records", /* @__PURE__ */ new Map());
	}
}, Or = class {
	constructor(e, t) {
		this.logger = e, this.core = t;
	}
}, kr = class extends Sn {
	constructor(e, t) {
		super(), this.relayer = e, this.logger = t;
	}
}, Ar = class extends Sn {
	constructor(e) {
		super();
	}
}, jr = class {
	constructor(e, t, n, r) {
		this.core = e, this.logger = t, this.name = n;
	}
}, Mr = class extends Sn {
	constructor(e, t) {
		super(), this.relayer = e, this.logger = t;
	}
}, Nr = class extends Sn {
	constructor(e, t) {
		super(), this.core = e, this.logger = t;
	}
}, Pr = class {
	constructor(e, t, n) {
		this.core = e, this.logger = t, this.store = n;
	}
}, Fr = class {
	constructor(e, t) {
		this.projectId = e, this.logger = t;
	}
}, Ir = class {
	constructor(e, t, n) {
		this.core = e, this.logger = t, this.telemetryEnabled = n;
	}
}, Lr = Object.defineProperty, Rr = (e, t, n) => t in e ? Lr(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, zr = (e, t, n) => Rr(e, typeof t == "symbol" ? t : t + "", n), Br = class {
	constructor(e) {
		this.opts = e, zr(this, "protocol", "wc"), zr(this, "version", 2);
	}
}, Vr = class {
	constructor(e) {
		this.client = e;
	}
};
// node_modules/@walletconnect/relay-auth/dist/index.es.js
function Hr(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function Ur(e, ...t) {
	if (!Hr(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function Wr(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function Gr(e, t) {
	Ur(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
var Kr = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0, qr = (e) => new DataView(e.buffer, e.byteOffset, e.byteLength);
function Jr(e) {
	if (typeof e != "string") throw Error("utf8ToBytes expected string, got " + typeof e);
	return new Uint8Array(new TextEncoder().encode(e));
}
function Yr(e) {
	return typeof e == "string" && (e = Jr(e)), Ur(e), e;
}
var Xr = class {
	clone() {
		return this._cloneInto();
	}
};
function Zr(e) {
	let t = (t) => e().update(Yr(t)).digest(), n = e();
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = () => e(), t;
}
function Qr(e = 32) {
	if (Kr && typeof Kr.getRandomValues == "function") return Kr.getRandomValues(new Uint8Array(e));
	if (Kr && typeof Kr.randomBytes == "function") return Kr.randomBytes(e);
	throw Error("crypto.getRandomValues must be defined");
}
function $r(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
var ei = class extends Xr {
	constructor(e, t, n, r) {
		super(), this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.buffer = new Uint8Array(e), this.view = qr(this.buffer);
	}
	update(e) {
		Wr(this);
		let { view: t, buffer: n, blockLen: r } = this;
		e = Yr(e);
		let i = e.length;
		for (let a = 0; a < i;) {
			let o = Math.min(r - this.pos, i - a);
			if (o === r) {
				let t = qr(e);
				for (; r <= i - a; a += r) this.process(t, a);
			} else n.set(e.subarray(a, a + o), this.pos), this.pos += o, a += o, this.pos === r && (this.process(t, 0), this.pos = 0);
		}
		return this.length += e.length, this.roundClean(), this;
	}
	digestInto(e) {
		Wr(this), Gr(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, this.buffer.subarray(a).fill(0), this.padOffset > r - a && (this.process(n, 0), a = 0);
		for (let e = a; e < r; e++) t[e] = 0;
		$r(n, r - 8, BigInt(this.length * 8), i), this.process(n, 0);
		let o = qr(e), s = this.outputLen;
		if (s % 4) throw Error("_sha2: outputLen should be aligned to 32bit");
		let c = s / 4, l = this.get();
		if (c > l.length) throw Error("_sha2: outputLen bigger than state");
		for (let e = 0; e < c; e++) o.setUint32(4 * e, l[e], i);
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneInto(e) {
		e || (e = new this.constructor()), e.set(...this.get());
		let { blockLen: t, buffer: n, length: r, finished: i, destroyed: a, pos: o } = this;
		return e.length = r, e.pos = o, e.finished = i, e.destroyed = a, r % t && e.buffer.set(n), e;
	}
}, ti = BigInt(2 ** 32 - 1), ni = BigInt(32);
function ri(e, t = !1) {
	return t ? {
		h: Number(e & ti),
		l: Number(e >> ni & ti)
	} : {
		h: Number(e >> ni & ti) | 0,
		l: Number(e & ti) | 0
	};
}
function ii(e, t = !1) {
	let n = new Uint32Array(e.length), r = new Uint32Array(e.length);
	for (let i = 0; i < e.length; i++) {
		let { h: a, l: o } = ri(e[i], t);
		[n[i], r[i]] = [a, o];
	}
	return [n, r];
}
var ai = (e, t) => BigInt(e >>> 0) << ni | BigInt(t >>> 0), oi = (e, t, n) => e >>> n, si = (e, t, n) => e << 32 - n | t >>> n, ci = (e, t, n) => e >>> n | t << 32 - n, li = (e, t, n) => e << 32 - n | t >>> n, ui = (e, t, n) => e << 64 - n | t >>> n - 32, di = (e, t, n) => e >>> n - 32 | t << 64 - n, fi = (e, t) => t, pi = (e, t) => e, mi = (e, t, n) => e << n | t >>> 32 - n, hi = (e, t, n) => t << n | e >>> 32 - n, gi = (e, t, n) => t << n - 32 | e >>> 64 - n, _i = (e, t, n) => e << n - 32 | t >>> 64 - n;
function vi(e, t, n, r) {
	let i = (t >>> 0) + (r >>> 0);
	return {
		h: e + n + (i / 2 ** 32 | 0) | 0,
		l: i | 0
	};
}
var B = {
	fromBig: ri,
	split: ii,
	toBig: ai,
	shrSH: oi,
	shrSL: si,
	rotrSH: ci,
	rotrSL: li,
	rotrBH: ui,
	rotrBL: di,
	rotr32H: fi,
	rotr32L: pi,
	rotlSH: mi,
	rotlSL: hi,
	rotlBH: gi,
	rotlBL: _i,
	add: vi,
	add3L: (e, t, n) => (e >>> 0) + (t >>> 0) + (n >>> 0),
	add3H: (e, t, n, r) => t + n + r + (e / 2 ** 32 | 0) | 0,
	add4L: (e, t, n, r) => (e >>> 0) + (t >>> 0) + (n >>> 0) + (r >>> 0),
	add4H: (e, t, n, r, i) => t + n + r + i + (e / 2 ** 32 | 0) | 0,
	add5H: (e, t, n, r, i, a) => t + n + r + i + a + (e / 2 ** 32 | 0) | 0,
	add5L: (e, t, n, r, i) => (e >>> 0) + (t >>> 0) + (n >>> 0) + (r >>> 0) + (i >>> 0)
}, [yi, bi] = B.split((/* @__PURE__ */ "0x428a2f98d728ae22.0x7137449123ef65cd.0xb5c0fbcfec4d3b2f.0xe9b5dba58189dbbc.0x3956c25bf348b538.0x59f111f1b605d019.0x923f82a4af194f9b.0xab1c5ed5da6d8118.0xd807aa98a3030242.0x12835b0145706fbe.0x243185be4ee4b28c.0x550c7dc3d5ffb4e2.0x72be5d74f27b896f.0x80deb1fe3b1696b1.0x9bdc06a725c71235.0xc19bf174cf692694.0xe49b69c19ef14ad2.0xefbe4786384f25e3.0x0fc19dc68b8cd5b5.0x240ca1cc77ac9c65.0x2de92c6f592b0275.0x4a7484aa6ea6e483.0x5cb0a9dcbd41fbd4.0x76f988da831153b5.0x983e5152ee66dfab.0xa831c66d2db43210.0xb00327c898fb213f.0xbf597fc7beef0ee4.0xc6e00bf33da88fc2.0xd5a79147930aa725.0x06ca6351e003826f.0x142929670a0e6e70.0x27b70a8546d22ffc.0x2e1b21385c26c926.0x4d2c6dfc5ac42aed.0x53380d139d95b3df.0x650a73548baf63de.0x766a0abb3c77b2a8.0x81c2c92e47edaee6.0x92722c851482353b.0xa2bfe8a14cf10364.0xa81a664bbc423001.0xc24b8b70d0f89791.0xc76c51a30654be30.0xd192e819d6ef5218.0xd69906245565a910.0xf40e35855771202a.0x106aa07032bbd1b8.0x19a4c116b8d2d0c8.0x1e376c085141ab53.0x2748774cdf8eeb99.0x34b0bcb5e19b48a8.0x391c0cb3c5c95a63.0x4ed8aa4ae3418acb.0x5b9cca4f7763e373.0x682e6ff3d6b2b8a3.0x748f82ee5defb2fc.0x78a5636f43172f60.0x84c87814a1f0ab72.0x8cc702081a6439ec.0x90befffa23631e28.0xa4506cebde82bde9.0xbef9a3f7b2c67915.0xc67178f2e372532b.0xca273eceea26619c.0xd186b8c721c0c207.0xeada7dd6cde0eb1e.0xf57d4f7fee6ed178.0x06f067aa72176fba.0x0a637dc5a2c898a6.0x113f9804bef90dae.0x1b710b35131c471b.0x28db77f523047d84.0x32caab7b40c72493.0x3c9ebe0a15c9bebc.0x431d67c49c100d4c.0x4cc5d4becb3e42b6.0x597f299cfc657e2a.0x5fcb6fab3ad6faec.0x6c44198c4a475817".split(".")).map((e) => BigInt(e))), xi = /* @__PURE__ */ new Uint32Array(80), Si = /* @__PURE__ */ new Uint32Array(80), Ci = class extends ei {
	constructor() {
		super(128, 64, 16, !1), this.Ah = 0x6a09e667, this.Al = -0xc4336f8, this.Bh = -0x4498517b, this.Bl = -0x7b3558c5, this.Ch = 0x3c6ef372, this.Cl = -23791573, this.Dh = -0x5ab00ac6, this.Dl = 0x5f1d36f1, this.Eh = 0x510e527f, this.El = -0x52197d2f, this.Fh = -0x64fa9774, this.Fl = 725511199, this.Gh = 528734635, this.Gl = -79577749, this.Hh = 0x5be0cd19, this.Hl = 327033209;
	}
	get() {
		let { Ah: e, Al: t, Bh: n, Bl: r, Ch: i, Cl: a, Dh: o, Dl: s, Eh: c, El: l, Fh: u, Fl: d, Gh: f, Gl: p, Hh: m, Hl: h } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s,
			c,
			l,
			u,
			d,
			f,
			p,
			m,
			h
		];
	}
	set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		this.Ah = e | 0, this.Al = t | 0, this.Bh = n | 0, this.Bl = r | 0, this.Ch = i | 0, this.Cl = a | 0, this.Dh = o | 0, this.Dl = s | 0, this.Eh = c | 0, this.El = l | 0, this.Fh = u | 0, this.Fl = d | 0, this.Gh = f | 0, this.Gl = p | 0, this.Hh = m | 0, this.Hl = h | 0;
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) xi[n] = e.getUint32(t), Si[n] = e.getUint32(t += 4);
		for (let e = 16; e < 80; e++) {
			let t = xi[e - 15] | 0, n = Si[e - 15] | 0, r = B.rotrSH(t, n, 1) ^ B.rotrSH(t, n, 8) ^ B.shrSH(t, n, 7), i = B.rotrSL(t, n, 1) ^ B.rotrSL(t, n, 8) ^ B.shrSL(t, n, 7), a = xi[e - 2] | 0, o = Si[e - 2] | 0, s = B.rotrSH(a, o, 19) ^ B.rotrBH(a, o, 61) ^ B.shrSH(a, o, 6), c = B.rotrSL(a, o, 19) ^ B.rotrBL(a, o, 61) ^ B.shrSL(a, o, 6), l = B.add4L(i, c, Si[e - 7], Si[e - 16]), u = B.add4H(l, r, s, xi[e - 7], xi[e - 16]);
			xi[e] = u | 0, Si[e] = l | 0;
		}
		let { Ah: n, Al: r, Bh: i, Bl: a, Ch: o, Cl: s, Dh: c, Dl: l, Eh: u, El: d, Fh: f, Fl: p, Gh: m, Gl: h, Hh: g, Hl: _ } = this;
		for (let e = 0; e < 80; e++) {
			let t = B.rotrSH(u, d, 14) ^ B.rotrSH(u, d, 18) ^ B.rotrBH(u, d, 41), v = B.rotrSL(u, d, 14) ^ B.rotrSL(u, d, 18) ^ B.rotrBL(u, d, 41), y = u & f ^ ~u & m, b = d & p ^ ~d & h, x = B.add5L(_, v, b, bi[e], Si[e]), S = B.add5H(x, g, t, y, yi[e], xi[e]), C = x | 0, w = B.rotrSH(n, r, 28) ^ B.rotrBH(n, r, 34) ^ B.rotrBH(n, r, 39), T = B.rotrSL(n, r, 28) ^ B.rotrBL(n, r, 34) ^ B.rotrBL(n, r, 39), E = n & i ^ n & o ^ i & o, D = r & a ^ r & s ^ a & s;
			g = m | 0, _ = h | 0, m = f | 0, h = p | 0, f = u | 0, p = d | 0, {h: u, l: d} = B.add(c | 0, l | 0, S | 0, C | 0), c = o | 0, l = s | 0, o = i | 0, s = a | 0, i = n | 0, a = r | 0;
			let O = B.add3L(C, T, D);
			n = B.add3H(O, S, w, E), r = O | 0;
		}
		({h: n, l: r} = B.add(this.Ah | 0, this.Al | 0, n | 0, r | 0)), {h: i, l: a} = B.add(this.Bh | 0, this.Bl | 0, i | 0, a | 0), {h: o, l: s} = B.add(this.Ch | 0, this.Cl | 0, o | 0, s | 0), {h: c, l: l} = B.add(this.Dh | 0, this.Dl | 0, c | 0, l | 0), {h: u, l: d} = B.add(this.Eh | 0, this.El | 0, u | 0, d | 0), {h: f, l: p} = B.add(this.Fh | 0, this.Fl | 0, f | 0, p | 0), {h: m, l: h} = B.add(this.Gh | 0, this.Gl | 0, m | 0, h | 0), {h: g, l: _} = B.add(this.Hh | 0, this.Hl | 0, g | 0, _ | 0), this.set(n, r, i, a, o, s, c, l, u, d, f, p, m, h, g, _);
	}
	roundClean() {
		xi.fill(0), Si.fill(0);
	}
	destroy() {
		this.buffer.fill(0), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
}, wi = Zr(() => new Ci()), Ti = BigInt(0), Ei = BigInt(1), Di = BigInt(2);
function Oi(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function ki(e) {
	if (!Oi(e)) throw Error("Uint8Array expected");
}
function Ai(e, t) {
	if (typeof t != "boolean") throw Error(e + " boolean expected, got " + t);
}
var ji = Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function Mi(e) {
	ki(e);
	let t = "";
	for (let n = 0; n < e.length; n++) t += ji[e[n]];
	return t;
}
function Ni(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	return e === "" ? Ti : BigInt("0x" + e);
}
var Pi = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Fi(e) {
	if (e >= Pi._0 && e <= Pi._9) return e - Pi._0;
	if (e >= Pi.A && e <= Pi.F) return e - (Pi.A - 10);
	if (e >= Pi.a && e <= Pi.f) return e - (Pi.a - 10);
}
function Ii(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	let t = e.length, n = t / 2;
	if (t % 2) throw Error("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = Fi(e.charCodeAt(i)), a = Fi(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw Error("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function Li(e) {
	return Ni(Mi(e));
}
function Ri(e) {
	return ki(e), Ni(Mi(Uint8Array.from(e).reverse()));
}
function zi(e, t) {
	return Ii(e.toString(16).padStart(t * 2, "0"));
}
function Bi(e, t) {
	return zi(e, t).reverse();
}
function Vi(e, t, n) {
	let r;
	if (typeof t == "string") try {
		r = Ii(t);
	} catch (t) {
		throw Error(e + " must be hex string or Uint8Array, cause: " + t);
	}
	else if (Oi(t)) r = Uint8Array.from(t);
	else throw Error(e + " must be hex string or Uint8Array");
	let i = r.length;
	if (typeof n == "number" && i !== n) throw Error(e + " of length " + n + " expected, got " + i);
	return r;
}
function Hi(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		ki(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
var Ui = (e) => typeof e == "bigint" && Ti <= e;
function Wi(e, t, n) {
	return Ui(e) && Ui(t) && Ui(n) && t <= e && e < n;
}
function Gi(e, t, n, r) {
	if (!Wi(t, n, r)) throw Error("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function Ki(e) {
	let t = 0;
	for (; e > Ti; e >>= Ei, t += 1);
	return t;
}
var qi = (e) => (Di << BigInt(e - 1)) - Ei, Ji = {
	bigint: (e) => typeof e == "bigint",
	function: (e) => typeof e == "function",
	boolean: (e) => typeof e == "boolean",
	string: (e) => typeof e == "string",
	stringOrUint8Array: (e) => typeof e == "string" || Oi(e),
	isSafeInteger: (e) => Number.isSafeInteger(e),
	array: (e) => Array.isArray(e),
	field: (e, t) => t.Fp.isValid(e),
	hash: (e) => typeof e == "function" && Number.isSafeInteger(e.outputLen)
};
function Yi(e, t, n = {}) {
	let r = (t, n, r) => {
		let i = Ji[n];
		if (typeof i != "function") throw Error("invalid validator function");
		let a = e[t];
		if (!(r && a === void 0) && !i(a, e)) throw Error("param " + String(t) + " is invalid. Expected " + n + ", got " + a);
	};
	for (let [e, n] of Object.entries(t)) r(e, n, !1);
	for (let [e, t] of Object.entries(n)) r(e, t, !0);
	return e;
}
function Xi(e) {
	let t = /* @__PURE__ */ new WeakMap();
	return (n, ...r) => {
		let i = t.get(n);
		if (i !== void 0) return i;
		let a = e(n, ...r);
		return t.set(n, a), a;
	};
}
var Zi = BigInt(0), Qi = BigInt(1), $i = BigInt(2), ea = BigInt(3), ta = BigInt(4), na = BigInt(5), ra = BigInt(8);
function ia(e, t) {
	let n = e % t;
	return n >= Zi ? n : t + n;
}
function aa(e, t, n) {
	if (t < Zi) throw Error("invalid exponent, negatives unsupported");
	if (n <= Zi) throw Error("invalid modulus");
	if (n === Qi) return Zi;
	let r = Qi;
	for (; t > Zi;) t & Qi && (r = r * e % n), e = e * e % n, t >>= Qi;
	return r;
}
function oa(e, t, n) {
	let r = e;
	for (; t-- > Zi;) r *= r, r %= n;
	return r;
}
function sa(e, t) {
	if (e === Zi) throw Error("invert: expected non-zero number");
	if (t <= Zi) throw Error("invert: expected positive modulus, got " + t);
	let n = ia(e, t), r = t, i = Zi, a = Qi;
	for (; n !== Zi;) {
		let e = r / n, t = r % n, o = i - a * e;
		r = n, n = t, i = a, a = o;
	}
	if (r !== Qi) throw Error("invert: does not exist");
	return ia(i, t);
}
function ca(e) {
	let t = (e - Qi) / $i, n, r, i;
	for (n = e - Qi, r = 0; n % $i === Zi; n /= $i, r++);
	for (i = $i; i < e && aa(i, t, e) !== e - Qi; i++) if (i > 1e3) throw Error("Cannot find square root: likely non-prime P");
	if (r === 1) {
		let t = (e + Qi) / ta;
		return function(e, n) {
			let r = e.pow(n, t);
			if (!e.eql(e.sqr(r), n)) throw Error("Cannot find square root");
			return r;
		};
	}
	let a = (n + Qi) / $i;
	return function(e, o) {
		if (e.pow(o, t) === e.neg(e.ONE)) throw Error("Cannot find square root");
		let s = r, c = e.pow(e.mul(e.ONE, i), n), l = e.pow(o, a), u = e.pow(o, n);
		for (; !e.eql(u, e.ONE);) {
			if (e.eql(u, e.ZERO)) return e.ZERO;
			let t = 1;
			for (let n = e.sqr(u); t < s && !e.eql(n, e.ONE); t++) n = e.sqr(n);
			let n = e.pow(c, Qi << BigInt(s - t - 1));
			c = e.sqr(n), l = e.mul(l, n), u = e.mul(u, c), s = t;
		}
		return l;
	};
}
function la(e) {
	if (e % ta === ea) {
		let t = (e + Qi) / ta;
		return function(e, n) {
			let r = e.pow(n, t);
			if (!e.eql(e.sqr(r), n)) throw Error("Cannot find square root");
			return r;
		};
	}
	if (e % ra === na) {
		let t = (e - na) / ra;
		return function(e, n) {
			let r = e.mul(n, $i), i = e.pow(r, t), a = e.mul(n, i), o = e.mul(e.mul(a, $i), i), s = e.mul(a, e.sub(o, e.ONE));
			if (!e.eql(e.sqr(s), n)) throw Error("Cannot find square root");
			return s;
		};
	}
	return ca(e);
}
var ua = (e, t) => (ia(e, t) & Qi) === Qi, da = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function fa(e) {
	return Yi(e, da.reduce((e, t) => (e[t] = "function", e), {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "isSafeInteger",
		BITS: "isSafeInteger"
	}));
}
function pa(e, t, n) {
	if (n < Zi) throw Error("invalid exponent, negatives unsupported");
	if (n === Zi) return e.ONE;
	if (n === Qi) return t;
	let r = e.ONE, i = t;
	for (; n > Zi;) n & Qi && (r = e.mul(r, i)), i = e.sqr(i), n >>= Qi;
	return r;
}
function ma(e, t) {
	let n = Array(t.length), r = t.reduce((t, r, i) => e.is0(r) ? t : (n[i] = t, e.mul(t, r)), e.ONE), i = e.inv(r);
	return t.reduceRight((t, r, i) => e.is0(r) ? t : (n[i] = e.mul(t, n[i]), e.mul(t, r)), i), n;
}
function ha(e, t) {
	let n = t === void 0 ? e.toString(2).length : t;
	return {
		nBitLength: n,
		nByteLength: Math.ceil(n / 8)
	};
}
function ga(e, t, n = !1, r = {}) {
	if (e <= Zi) throw Error("invalid field: expected ORDER > 0, got " + e);
	let { nBitLength: i, nByteLength: a } = ha(e, t);
	if (a > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
	let o, s = Object.freeze({
		ORDER: e,
		isLE: n,
		BITS: i,
		BYTES: a,
		MASK: qi(i),
		ZERO: Zi,
		ONE: Qi,
		create: (t) => ia(t, e),
		isValid: (t) => {
			if (typeof t != "bigint") throw Error("invalid field element: expected bigint, got " + typeof t);
			return Zi <= t && t < e;
		},
		is0: (e) => e === Zi,
		isOdd: (e) => (e & Qi) === Qi,
		neg: (t) => ia(-t, e),
		eql: (e, t) => e === t,
		sqr: (t) => ia(t * t, e),
		add: (t, n) => ia(t + n, e),
		sub: (t, n) => ia(t - n, e),
		mul: (t, n) => ia(t * n, e),
		pow: (e, t) => pa(s, e, t),
		div: (t, n) => ia(t * sa(n, e), e),
		sqrN: (e) => e * e,
		addN: (e, t) => e + t,
		subN: (e, t) => e - t,
		mulN: (e, t) => e * t,
		inv: (t) => sa(t, e),
		sqrt: r.sqrt || ((t) => (o || (o = la(e)), o(s, t))),
		invertBatch: (e) => ma(s, e),
		cmov: (e, t, n) => n ? t : e,
		toBytes: (e) => n ? Bi(e, a) : zi(e, a),
		fromBytes: (e) => {
			if (e.length !== a) throw Error("Field.fromBytes: expected " + a + " bytes, got " + e.length);
			return n ? Ri(e) : Li(e);
		}
	});
	return Object.freeze(s);
}
var _a = BigInt(0), va = BigInt(1);
function ya(e, t) {
	let n = t.negate();
	return e ? n : t;
}
function ba(e, t) {
	if (!Number.isSafeInteger(e) || e <= 0 || e > t) throw Error("invalid window size, expected [1.." + t + "], got W=" + e);
}
function xa(e, t) {
	return ba(e, t), {
		windows: Math.ceil(t / e) + 1,
		windowSize: 2 ** (e - 1)
	};
}
function Sa(e, t) {
	if (!Array.isArray(e)) throw Error("array expected");
	e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
function Ca(e, t) {
	if (!Array.isArray(e)) throw Error("array of scalars expected");
	e.forEach((e, n) => {
		if (!t.isValid(e)) throw Error("invalid scalar at index " + n);
	});
}
var wa = /* @__PURE__ */ new WeakMap(), Ta = /* @__PURE__ */ new WeakMap();
function Ea(e) {
	return Ta.get(e) || 1;
}
function Da(e, t) {
	return {
		constTimeNegate: ya,
		hasPrecomputes(e) {
			return Ea(e) !== 1;
		},
		unsafeLadder(t, n, r = e.ZERO) {
			let i = t;
			for (; n > _a;) n & va && (r = r.add(i)), i = i.double(), n >>= va;
			return r;
		},
		precomputeWindow(e, n) {
			let { windows: r, windowSize: i } = xa(n, t), a = [], o = e, s = o;
			for (let e = 0; e < r; e++) {
				s = o, a.push(s);
				for (let e = 1; e < i; e++) s = s.add(o), a.push(s);
				o = s.double();
			}
			return a;
		},
		wNAF(n, r, i) {
			let { windows: a, windowSize: o } = xa(n, t), s = e.ZERO, c = e.BASE, l = BigInt(2 ** n - 1), u = 2 ** n, d = BigInt(n);
			for (let e = 0; e < a; e++) {
				let t = e * o, n = Number(i & l);
				i >>= d, n > o && (n -= u, i += va);
				let a = t, f = t + Math.abs(n) - 1, p = e % 2 != 0, m = n < 0;
				n === 0 ? c = c.add(ya(p, r[a])) : s = s.add(ya(m, r[f]));
			}
			return {
				p: s,
				f: c
			};
		},
		wNAFUnsafe(n, r, i, a = e.ZERO) {
			let { windows: o, windowSize: s } = xa(n, t), c = BigInt(2 ** n - 1), l = 2 ** n, u = BigInt(n);
			for (let e = 0; e < o; e++) {
				let t = e * s;
				if (i === _a) break;
				let n = Number(i & c);
				if (i >>= u, n > s && (n -= l, i += va), n === 0) continue;
				let o = r[t + Math.abs(n) - 1];
				n < 0 && (o = o.negate()), a = a.add(o);
			}
			return a;
		},
		getPrecomputes(e, t, n) {
			let r = wa.get(t);
			return r || (r = this.precomputeWindow(t, e), e !== 1 && wa.set(t, n(r))), r;
		},
		wNAFCached(e, t, n) {
			let r = Ea(e);
			return this.wNAF(r, this.getPrecomputes(r, e, n), t);
		},
		wNAFCachedUnsafe(e, t, n, r) {
			let i = Ea(e);
			return i === 1 ? this.unsafeLadder(e, t, r) : this.wNAFUnsafe(i, this.getPrecomputes(i, e, n), t, r);
		},
		setWindowSize(e, n) {
			ba(n, t), Ta.set(e, n), wa.delete(e);
		}
	};
}
function Oa(e, t, n, r) {
	if (Sa(n, e), Ca(r, t), n.length !== r.length) throw Error("arrays of points and scalars must have equal length");
	let i = e.ZERO, a = Ki(BigInt(n.length)), o = a > 12 ? a - 3 : a > 4 ? a - 2 : a ? 2 : 1, s = (1 << o) - 1, c = Array(s + 1).fill(i), l = Math.floor((t.BITS - 1) / o) * o, u = i;
	for (let e = l; e >= 0; e -= o) {
		c.fill(i);
		for (let t = 0; t < r.length; t++) {
			let i = r[t], a = Number(i >> BigInt(e) & BigInt(s));
			c[a] = c[a].add(n[t]);
		}
		let t = i;
		for (let e = c.length - 1, n = i; e > 0; e--) n = n.add(c[e]), t = t.add(n);
		if (u = u.add(t), e !== 0) for (let e = 0; e < o; e++) u = u.double();
	}
	return u;
}
function ka(e) {
	return fa(e.Fp), Yi(e, {
		n: "bigint",
		h: "bigint",
		Gx: "field",
		Gy: "field"
	}, {
		nBitLength: "isSafeInteger",
		nByteLength: "isSafeInteger"
	}), Object.freeze({
		...ha(e.n, e.nBitLength),
		...e,
		p: e.Fp.ORDER
	});
}
var Aa = BigInt(0), ja = BigInt(1), Ma = BigInt(2), Na = BigInt(8), Pa = { zip215: !0 };
function Fa(e) {
	let t = ka(e);
	return Yi(e, {
		hash: "function",
		a: "bigint",
		d: "bigint",
		randomBytes: "function"
	}, {
		adjustScalarBytes: "function",
		domain: "function",
		uvRatio: "function",
		mapToCurve: "function"
	}), Object.freeze({ ...t });
}
function Ia(e) {
	let t = Fa(e), { Fp: n, n: r, prehash: i, hash: a, randomBytes: o, nByteLength: s, h: c } = t, l = Ma << BigInt(s * 8) - ja, u = n.create, d = ga(t.n, t.nBitLength), f = t.uvRatio || ((e, t) => {
		try {
			return {
				isValid: !0,
				value: n.sqrt(e * n.inv(t))
			};
		} catch {
			return {
				isValid: !1,
				value: Aa
			};
		}
	}), p = t.adjustScalarBytes || ((e) => e), m = t.domain || ((e, t, n) => {
		if (Ai("phflag", n), t.length || n) throw Error("Contexts/pre-hash are not supported");
		return e;
	});
	function h(e, t) {
		Gi("coordinate " + e, t, Aa, l);
	}
	function g(e) {
		if (!(e instanceof y)) throw Error("ExtendedPoint expected");
	}
	let _ = Xi((e, t) => {
		let { ex: r, ey: i, ez: a } = e, o = e.is0();
		t ?? (t = o ? Na : n.inv(a));
		let s = u(r * t), c = u(i * t), l = u(a * t);
		if (o) return {
			x: Aa,
			y: ja
		};
		if (l !== ja) throw Error("invZ was invalid");
		return {
			x: s,
			y: c
		};
	}), v = Xi((e) => {
		let { a: n, d: r } = t;
		if (e.is0()) throw Error("bad point: ZERO");
		let { ex: i, ey: a, ez: o, et: s } = e, c = u(i * i), l = u(a * a), d = u(o * o), f = u(d * d), p = u(c * n);
		if (u(d * u(p + l)) !== u(f + u(r * u(c * l)))) throw Error("bad point: equation left != right (1)");
		if (u(i * a) !== u(o * s)) throw Error("bad point: equation left != right (2)");
		return !0;
	});
	class y {
		constructor(e, t, n, r) {
			this.ex = e, this.ey = t, this.ez = n, this.et = r, h("x", e), h("y", t), h("z", n), h("t", r), Object.freeze(this);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		static fromAffine(e) {
			if (e instanceof y) throw Error("extended point not allowed");
			let { x: t, y: n } = e || {};
			return h("x", t), h("y", n), new y(t, n, ja, u(t * n));
		}
		static normalizeZ(e) {
			let t = n.invertBatch(e.map((e) => e.ez));
			return e.map((e, n) => e.toAffine(t[n])).map(y.fromAffine);
		}
		static msm(e, t) {
			return Oa(y, d, e, t);
		}
		_setWindowSize(e) {
			S.setWindowSize(this, e);
		}
		assertValidity() {
			v(this);
		}
		equals(e) {
			g(e);
			let { ex: t, ey: n, ez: r } = this, { ex: i, ey: a, ez: o } = e, s = u(t * o), c = u(i * r), l = u(n * o), d = u(a * r);
			return s === c && l === d;
		}
		is0() {
			return this.equals(y.ZERO);
		}
		negate() {
			return new y(u(-this.ex), this.ey, this.ez, u(-this.et));
		}
		double() {
			let { a: e } = t, { ex: n, ey: r, ez: i } = this, a = u(n * n), o = u(r * r), s = u(Ma * u(i * i)), c = u(e * a), l = n + r, d = u(u(l * l) - a - o), f = c + o, p = f - s, m = c - o, h = u(d * p), g = u(f * m), _ = u(d * m), v = u(p * f);
			return new y(h, g, v, _);
		}
		add(e) {
			g(e);
			let { a: n, d: r } = t, { ex: i, ey: a, ez: o, et: s } = this, { ex: c, ey: l, ez: d, et: f } = e;
			if (n === BigInt(-1)) {
				let e = u((a - i) * (l + c)), t = u((a + i) * (l - c)), n = u(t - e);
				if (n === Aa) return this.double();
				let r = u(o * Ma * f), p = u(s * Ma * d), m = p + r, h = t + e, g = p - r, _ = u(m * n), v = u(h * g), b = u(m * g), x = u(n * h);
				return new y(_, v, x, b);
			}
			let p = u(i * c), m = u(a * l), h = u(s * r * f), _ = u(o * d), v = u((i + a) * (c + l) - p - m), b = _ - h, x = _ + h, S = u(m - n * p), C = u(v * b), w = u(x * S), T = u(v * S), E = u(b * x);
			return new y(C, w, E, T);
		}
		subtract(e) {
			return this.add(e.negate());
		}
		wNAF(e) {
			return S.wNAFCached(this, e, y.normalizeZ);
		}
		multiply(e) {
			let t = e;
			Gi("scalar", t, ja, r);
			let { p: n, f: i } = this.wNAF(t);
			return y.normalizeZ([n, i])[0];
		}
		multiplyUnsafe(e, t = y.ZERO) {
			let n = e;
			return Gi("scalar", n, Aa, r), n === Aa ? x : this.is0() || n === ja ? this : S.wNAFCachedUnsafe(this, n, y.normalizeZ, t);
		}
		isSmallOrder() {
			return this.multiplyUnsafe(c).is0();
		}
		isTorsionFree() {
			return S.unsafeLadder(this, r).is0();
		}
		toAffine(e) {
			return _(this, e);
		}
		clearCofactor() {
			let { h: e } = t;
			return e === ja ? this : this.multiplyUnsafe(e);
		}
		static fromHex(e, r = !1) {
			let { d: i, a } = t, o = n.BYTES;
			e = Vi("pointHex", e, o), Ai("zip215", r);
			let s = e.slice(), c = e[o - 1];
			s[o - 1] = c & -129;
			let d = Ri(s);
			Gi("pointHex.y", d, Aa, r ? l : n.ORDER);
			let p = u(d * d), m = u(p - ja), h = u(i * p - a), { isValid: g, value: _ } = f(m, h);
			if (!g) throw Error("Point.fromHex: invalid y coordinate");
			let v = (_ & ja) === ja, b = !!(c & 128);
			if (!r && _ === Aa && b) throw Error("Point.fromHex: x=0 and x_0=1");
			return b !== v && (_ = u(-_)), y.fromAffine({
				x: _,
				y: d
			});
		}
		static fromPrivateKey(e) {
			return T(e).point;
		}
		toRawBytes() {
			let { x: e, y: t } = this.toAffine(), r = Bi(t, n.BYTES);
			return r[r.length - 1] |= e & ja ? 128 : 0, r;
		}
		toHex() {
			return Mi(this.toRawBytes());
		}
	}
	y.BASE = new y(t.Gx, t.Gy, ja, u(t.Gx * t.Gy)), y.ZERO = new y(Aa, ja, ja, Aa);
	let { BASE: b, ZERO: x } = y, S = Da(y, s * 8);
	function C(e) {
		return ia(e, r);
	}
	function w(e) {
		return C(Ri(e));
	}
	function T(e) {
		let t = n.BYTES;
		e = Vi("private key", e, t);
		let r = Vi("hashed private key", a(e), 2 * t), i = p(r.slice(0, t)), o = r.slice(t, 2 * t), s = w(i), c = b.multiply(s);
		return {
			head: i,
			prefix: o,
			scalar: s,
			point: c,
			pointBytes: c.toRawBytes()
		};
	}
	function E(e) {
		return T(e).pointBytes;
	}
	function D(e = /* @__PURE__ */ new Uint8Array(), ...t) {
		let n = Hi(...t);
		return w(a(m(n, Vi("context", e), !!i)));
	}
	function O(e, t, a = {}) {
		e = Vi("message", e), i && (e = i(e));
		let { prefix: o, scalar: s, pointBytes: c } = T(t), l = D(a.context, o, e), u = b.multiply(l).toRawBytes(), d = C(l + D(a.context, u, c, e) * s);
		return Gi("signature.s", d, Aa, r), Vi("result", Hi(u, Bi(d, n.BYTES)), n.BYTES * 2);
	}
	let k = Pa;
	function A(e, t, r, a = k) {
		let { context: o, zip215: s } = a, c = n.BYTES;
		e = Vi("signature", e, 2 * c), t = Vi("message", t), r = Vi("publicKey", r, c), s !== void 0 && Ai("zip215", s), i && (t = i(t));
		let l = Ri(e.slice(c, 2 * c)), u, d, f;
		try {
			u = y.fromHex(r, s), d = y.fromHex(e.slice(0, c), s), f = b.multiplyUnsafe(l);
		} catch {
			return !1;
		}
		if (!s && u.isSmallOrder()) return !1;
		let p = D(o, d.toRawBytes(), u.toRawBytes(), t);
		return d.add(u.multiplyUnsafe(p)).subtract(f).clearCofactor().equals(y.ZERO);
	}
	return b._setWindowSize(8), {
		CURVE: t,
		getPublicKey: E,
		sign: O,
		verify: A,
		ExtendedPoint: y,
		utils: {
			getExtendedPublicKey: T,
			randomPrivateKey: () => o(n.BYTES),
			precompute(e = 8, t = y.BASE) {
				return t._setWindowSize(e), t.multiply(BigInt(3)), t;
			}
		}
	};
}
var La = BigInt("57896044618658097711785492504343953926634992332820282019728792003956564819949"), Ra = BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752"), za = BigInt(1), Ba = BigInt(2), Va = BigInt(5), Ha = BigInt(8);
function Ua(e) {
	let t = BigInt(10), n = BigInt(20), r = BigInt(40), i = BigInt(80), a = La, o = e * e % a * e % a, s = oa(oa(o, Ba, a) * o % a, za, a) * e % a, c = oa(s, Va, a) * s % a, l = oa(c, t, a) * c % a, u = oa(l, n, a) * l % a, d = oa(u, r, a) * u % a;
	return {
		pow_p_5_8: oa(oa(oa(oa(d, i, a) * d % a, i, a) * d % a, t, a) * c % a, Ba, a) * e % a,
		b2: o
	};
}
function Wa(e) {
	return e[0] &= 248, e[31] &= 127, e[31] |= 64, e;
}
function Ga(e, t) {
	let n = La, r = ia(t * t * t, n), i = Ua(e * ia(r * r * t, n)).pow_p_5_8, a = ia(e * r * i, n), o = ia(t * a * a, n), s = a, c = ia(a * Ra, n), l = o === e, u = o === ia(-e, n), d = o === ia(-e * Ra, n);
	return l && (a = s), (u || d) && (a = c), ua(a, n) && (a = ia(-a, n)), {
		isValid: l || u,
		value: a
	};
}
var Ka = ga(La, void 0, !0), qa = Ia({
	a: BigInt(-1),
	d: BigInt("37095705934669439343138083508754565189542113879843219016388785533085940283555"),
	Fp: Ka,
	n: BigInt("7237005577332262213973186563042994240857116359379907606001950938285454250989"),
	h: Ha,
	Gx: BigInt("15112221349535400772501151409588531511454012693041857206046113283949847762202"),
	Gy: BigInt("46316835694926478169428394003475163141307993866256225615783033603165251855960"),
	hash: wi,
	randomBytes: Qr,
	adjustScalarBytes: Wa,
	uvRatio: Ga
}), Ja = "EdDSA", Ya = "base64url", Xa = "utf8", Za = "utf8", Qa = "base58btc";
function $a(e) {
	return globalThis.Buffer == null ? e : new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
}
function eo(e = 0) {
	return globalThis.Buffer != null && globalThis.Buffer.allocUnsafe != null ? $a(globalThis.Buffer.allocUnsafe(e)) : new Uint8Array(e);
}
function to(e, t) {
	t || (t = e.reduce((e, t) => e + t.length, 0));
	let n = eo(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return $a(n);
}
function no(e, t) {
	if (e.length >= 255) throw TypeError("Alphabet too long");
	for (var n = /* @__PURE__ */ new Uint8Array(256), r = 0; r < n.length; r++) n[r] = 255;
	for (var i = 0; i < e.length; i++) {
		var a = e.charAt(i), o = a.charCodeAt(0);
		if (n[o] !== 255) throw TypeError(a + " is ambiguous");
		n[o] = i;
	}
	var s = e.length, c = e.charAt(0), l = Math.log(s) / Math.log(256), u = Math.log(256) / Math.log(s);
	function d(t) {
		if (t instanceof Uint8Array || (ArrayBuffer.isView(t) ? t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Array.isArray(t) && (t = Uint8Array.from(t))), !(t instanceof Uint8Array)) throw TypeError("Expected Uint8Array");
		if (t.length === 0) return "";
		for (var n = 0, r = 0, i = 0, a = t.length; i !== a && t[i] === 0;) i++, n++;
		for (var o = (a - i) * u + 1 >>> 0, l = new Uint8Array(o); i !== a;) {
			for (var d = t[i], f = 0, p = o - 1; (d !== 0 || f < r) && p !== -1; p--, f++) d += 256 * l[p] >>> 0, l[p] = d % s >>> 0, d = d / s >>> 0;
			if (d !== 0) throw Error("Non-zero carry");
			r = f, i++;
		}
		for (var m = o - r; m !== o && l[m] === 0;) m++;
		for (var h = c.repeat(n); m < o; ++m) h += e.charAt(l[m]);
		return h;
	}
	function f(e) {
		if (typeof e != "string") throw TypeError("Expected String");
		if (e.length === 0) return /* @__PURE__ */ new Uint8Array();
		var t = 0;
		if (e[t] !== " ") {
			for (var r = 0, i = 0; e[t] === c;) r++, t++;
			for (var a = (e.length - t) * l + 1 >>> 0, o = new Uint8Array(a); e[t];) {
				var u = n[e.charCodeAt(t)];
				if (u === 255) return;
				for (var d = 0, f = a - 1; (u !== 0 || d < i) && f !== -1; f--, d++) u += s * o[f] >>> 0, o[f] = u % 256 >>> 0, u = u / 256 >>> 0;
				if (u !== 0) throw Error("Non-zero carry");
				i = d, t++;
			}
			if (e[t] !== " ") {
				for (var p = a - i; p !== a && o[p] === 0;) p++;
				for (var m = new Uint8Array(r + (a - p)), h = r; p !== a;) m[h++] = o[p++];
				return m;
			}
		}
	}
	function p(e) {
		var n = f(e);
		if (n) return n;
		throw Error(`Non-${t} character`);
	}
	return {
		encode: d,
		decodeUnsafe: f,
		decode: p
	};
}
var ro = no, io = (e) => {
	if (e instanceof Uint8Array && e.constructor.name === "Uint8Array") return e;
	if (e instanceof ArrayBuffer) return new Uint8Array(e);
	if (ArrayBuffer.isView(e)) return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
	throw Error("Unknown type, must be binary type");
}, ao = (e) => new TextEncoder().encode(e), oo = (e) => new TextDecoder().decode(e), so = class {
	constructor(e, t, n) {
		this.name = e, this.prefix = t, this.baseEncode = n;
	}
	encode(e) {
		if (e instanceof Uint8Array) return `${this.prefix}${this.baseEncode(e)}`;
		throw Error("Unknown type, must be binary type");
	}
}, co = class {
	constructor(e, t, n) {
		if (this.name = e, this.prefix = t, t.codePointAt(0) === void 0) throw Error("Invalid prefix character");
		this.prefixCodePoint = t.codePointAt(0), this.baseDecode = n;
	}
	decode(e) {
		if (typeof e == "string") {
			if (e.codePointAt(0) !== this.prefixCodePoint) throw Error(`Unable to decode multibase string ${JSON.stringify(e)}, ${this.name} decoder only supports inputs prefixed with ${this.prefix}`);
			return this.baseDecode(e.slice(this.prefix.length));
		}
		throw Error("Can only multibase decode strings");
	}
	or(e) {
		return uo(this, e);
	}
}, lo = class {
	constructor(e) {
		this.decoders = e;
	}
	or(e) {
		return uo(this, e);
	}
	decode(e) {
		let t = e[0], n = this.decoders[t];
		if (n) return n.decode(e);
		throw RangeError(`Unable to decode multibase string ${JSON.stringify(e)}, only inputs prefixed with ${Object.keys(this.decoders)} are supported`);
	}
}, uo = (e, t) => new lo({
	...e.decoders || { [e.prefix]: e },
	...t.decoders || { [t.prefix]: t }
}), fo = class {
	constructor(e, t, n, r) {
		this.name = e, this.prefix = t, this.baseEncode = n, this.baseDecode = r, this.encoder = new so(e, t, n), this.decoder = new co(e, t, r);
	}
	encode(e) {
		return this.encoder.encode(e);
	}
	decode(e) {
		return this.decoder.decode(e);
	}
}, po = ({ name: e, prefix: t, encode: n, decode: r }) => new fo(e, t, n, r), mo = ({ prefix: e, name: t, alphabet: n }) => {
	let { encode: r, decode: i } = ro(n, t);
	return po({
		prefix: e,
		name: t,
		encode: r,
		decode: (e) => io(i(e))
	});
}, ho = (e, t, n, r) => {
	let i = {};
	for (let e = 0; e < t.length; ++e) i[t[e]] = e;
	let a = e.length;
	for (; e[a - 1] === "=";) --a;
	let o = new Uint8Array(a * n / 8 | 0), s = 0, c = 0, l = 0;
	for (let t = 0; t < a; ++t) {
		let a = i[e[t]];
		if (a === void 0) throw SyntaxError(`Non-${r} character`);
		c = c << n | a, s += n, s >= 8 && (s -= 8, o[l++] = 255 & c >> s);
	}
	if (s >= n || 255 & c << 8 - s) throw SyntaxError("Unexpected end of data");
	return o;
}, go = (e, t, n) => {
	let r = t[t.length - 1] === "=", i = (1 << n) - 1, a = "", o = 0, s = 0;
	for (let r = 0; r < e.length; ++r) for (s = s << 8 | e[r], o += 8; o > n;) o -= n, a += t[i & s >> o];
	if (o && (a += t[i & s << n - o]), r) for (; a.length * n & 7;) a += "=";
	return a;
}, _o = ({ name: e, prefix: t, bitsPerChar: n, alphabet: r }) => po({
	prefix: t,
	name: e,
	encode(e) {
		return go(e, r, n);
	},
	decode(t) {
		return ho(t, r, n, e);
	}
}), vo = po({
	prefix: "\0",
	name: "identity",
	encode: (e) => oo(e),
	decode: (e) => ao(e)
}), yo = Object.freeze({
	__proto__: null,
	identity: vo
}), bo = _o({
	prefix: "0",
	name: "base2",
	alphabet: "01",
	bitsPerChar: 1
}), xo = Object.freeze({
	__proto__: null,
	base2: bo
}), So = _o({
	prefix: "7",
	name: "base8",
	alphabet: "01234567",
	bitsPerChar: 3
}), Co = Object.freeze({
	__proto__: null,
	base8: So
}), wo = mo({
	prefix: "9",
	name: "base10",
	alphabet: "0123456789"
}), To = Object.freeze({
	__proto__: null,
	base10: wo
}), Eo = _o({
	prefix: "f",
	name: "base16",
	alphabet: "0123456789abcdef",
	bitsPerChar: 4
}), Do = _o({
	prefix: "F",
	name: "base16upper",
	alphabet: "0123456789ABCDEF",
	bitsPerChar: 4
}), Oo = Object.freeze({
	__proto__: null,
	base16: Eo,
	base16upper: Do
}), ko = _o({
	prefix: "b",
	name: "base32",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567",
	bitsPerChar: 5
}), Ao = _o({
	prefix: "B",
	name: "base32upper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
	bitsPerChar: 5
}), jo = _o({
	prefix: "c",
	name: "base32pad",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567=",
	bitsPerChar: 5
}), Mo = _o({
	prefix: "C",
	name: "base32padupper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567=",
	bitsPerChar: 5
}), No = _o({
	prefix: "v",
	name: "base32hex",
	alphabet: "0123456789abcdefghijklmnopqrstuv",
	bitsPerChar: 5
}), Po = _o({
	prefix: "V",
	name: "base32hexupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV",
	bitsPerChar: 5
}), Fo = _o({
	prefix: "t",
	name: "base32hexpad",
	alphabet: "0123456789abcdefghijklmnopqrstuv=",
	bitsPerChar: 5
}), Io = _o({
	prefix: "T",
	name: "base32hexpadupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV=",
	bitsPerChar: 5
}), Lo = _o({
	prefix: "h",
	name: "base32z",
	alphabet: "ybndrfg8ejkmcpqxot1uwisza345h769",
	bitsPerChar: 5
}), Ro = Object.freeze({
	__proto__: null,
	base32: ko,
	base32upper: Ao,
	base32pad: jo,
	base32padupper: Mo,
	base32hex: No,
	base32hexupper: Po,
	base32hexpad: Fo,
	base32hexpadupper: Io,
	base32z: Lo
}), zo = mo({
	prefix: "k",
	name: "base36",
	alphabet: "0123456789abcdefghijklmnopqrstuvwxyz"
}), Bo = mo({
	prefix: "K",
	name: "base36upper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
}), Vo = Object.freeze({
	__proto__: null,
	base36: zo,
	base36upper: Bo
}), Ho = mo({
	name: "base58btc",
	prefix: "z",
	alphabet: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
}), Uo = mo({
	name: "base58flickr",
	prefix: "Z",
	alphabet: "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
}), Wo = Object.freeze({
	__proto__: null,
	base58btc: Ho,
	base58flickr: Uo
}), Go = _o({
	prefix: "m",
	name: "base64",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
	bitsPerChar: 6
}), Ko = _o({
	prefix: "M",
	name: "base64pad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
	bitsPerChar: 6
}), qo = _o({
	prefix: "u",
	name: "base64url",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
	bitsPerChar: 6
}), Jo = _o({
	prefix: "U",
	name: "base64urlpad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=",
	bitsPerChar: 6
}), Yo = Object.freeze({
	__proto__: null,
	base64: Go,
	base64pad: Ko,
	base64url: qo,
	base64urlpad: Jo
}), Xo = Array.from("🚀🪐☄🛰🌌🌑🌒🌓🌔🌕🌖🌗🌘🌍🌏🌎🐉☀💻🖥💾💿😂❤😍🤣😊🙏💕😭😘👍😅👏😁🔥🥰💔💖💙😢🤔😆🙄💪😉☺👌🤗💜😔😎😇🌹🤦🎉💞✌✨🤷😱😌🌸🙌😋💗💚😏💛🙂💓🤩😄😀🖤😃💯🙈👇🎶😒🤭❣😜💋👀😪😑💥🙋😞😩😡🤪👊🥳😥🤤👉💃😳✋😚😝😴🌟😬🙃🍀🌷😻😓⭐✅🥺🌈😈🤘💦✔😣🏃💐☹🎊💘😠☝😕🌺🎂🌻😐🖕💝🙊😹🗣💫💀👑🎵🤞😛🔴😤🌼😫⚽🤙☕🏆🤫👈😮🙆🍻🍃🐶💁😲🌿🧡🎁⚡🌞🎈❌✊👋😰🤨😶🤝🚶💰🍓💢🤟🙁🚨💨🤬✈🎀🍺🤓😙💟🌱😖👶🥴▶➡❓💎💸⬇😨🌚🦋😷🕺⚠🙅😟😵👎🤲🤠🤧📌🔵💅🧐🐾🍒😗🤑🌊🤯🐷☎💧😯💆👆🎤🙇🍑❄🌴💣🐸💌📍🥀🤢👅💡💩👐📸👻🤐🤮🎼🥵🚩🍎🍊👼💍📣🥂"), Zo = Xo.reduce((e, t, n) => (e[n] = t, e), []), Qo = Xo.reduce((e, t, n) => (e[t.codePointAt(0)] = n, e), []);
function $o(e) {
	return e.reduce((e, t) => (e += Zo[t], e), "");
}
function es(e) {
	let t = [];
	for (let n of e) {
		let e = Qo[n.codePointAt(0)];
		if (e === void 0) throw Error(`Non-base256emoji character: ${n}`);
		t.push(e);
	}
	return new Uint8Array(t);
}
var ts = po({
	prefix: "🚀",
	name: "base256emoji",
	encode: $o,
	decode: es
}), ns = Object.freeze({
	__proto__: null,
	base256emoji: ts
}), rs = ss, is = 128, as = -128, os = 2 ** 31;
function ss(e, t, n) {
	t = t || [], n = n || 0;
	for (var r = n; e >= os;) t[n++] = e & 255 | is, e /= 128;
	for (; e & as;) t[n++] = e & 255 | is, e >>>= 7;
	return t[n] = e | 0, ss.bytes = n - r + 1, t;
}
var cs = ds, ls = 128, us = 127;
function ds(e, t) {
	var n = 0, t = t || 0, r = 0, i = t, a, o = e.length;
	do {
		if (i >= o) throw ds.bytes = 0, /* @__PURE__ */ RangeError("Could not decode varint");
		a = e[i++], n += r < 28 ? (a & us) << r : (a & us) * 2 ** r, r += 7;
	} while (a >= ls);
	return ds.bytes = i - t, n;
}
var fs = 128, ps = 2 ** 14, ms = 2 ** 21, hs = 2 ** 28, gs = 2 ** 35, _s = 2 ** 42, vs = 2 ** 49, ys = 2 ** 56, bs = 2 ** 63, xs = {
	encode: rs,
	decode: cs,
	encodingLength: function(e) {
		return e < fs ? 1 : e < ps ? 2 : e < ms ? 3 : e < hs ? 4 : e < gs ? 5 : e < _s ? 6 : e < vs ? 7 : e < ys ? 8 : e < bs ? 9 : 10;
	}
}, Ss = (e, t, n = 0) => (xs.encode(e, t, n), t), Cs = (e) => xs.encodingLength(e), ws = (e, t) => {
	let n = t.byteLength, r = Cs(e), i = r + Cs(n), a = new Uint8Array(i + n);
	return Ss(e, a, 0), Ss(n, a, r), a.set(t, i), new Ts(e, n, t, a);
}, Ts = class {
	constructor(e, t, n, r) {
		this.code = e, this.size = t, this.digest = n, this.bytes = r;
	}
}, Es = ({ name: e, code: t, encode: n }) => new Ds(e, t, n), Ds = class {
	constructor(e, t, n) {
		this.name = e, this.code = t, this.encode = n;
	}
	digest(e) {
		if (e instanceof Uint8Array) {
			let t = this.encode(e);
			return t instanceof Uint8Array ? ws(this.code, t) : t.then((e) => ws(this.code, e));
		}
		throw Error("Unknown type, must be binary type");
	}
}, Os = (e) => async (t) => new Uint8Array(await crypto.subtle.digest(e, t)), ks = Es({
	name: "sha2-256",
	code: 18,
	encode: Os("SHA-256")
}), As = Es({
	name: "sha2-512",
	code: 19,
	encode: Os("SHA-512")
}), js = Object.freeze({
	__proto__: null,
	sha256: ks,
	sha512: As
}), Ms = 0, Ns = "identity", Ps = io, Fs = Object.freeze({
	__proto__: null,
	identity: {
		code: Ms,
		name: Ns,
		encode: Ps,
		digest: (e) => ws(Ms, Ps(e))
	}
});
new TextEncoder(), new TextDecoder();
var Is = {
	...yo,
	...xo,
	...Co,
	...To,
	...Oo,
	...Ro,
	...Vo,
	...Wo,
	...Yo,
	...ns
};
({
	...js,
	...Fs
});
function Ls(e, t, n, r) {
	return {
		name: e,
		prefix: t,
		encoder: {
			name: e,
			prefix: t,
			encode: n
		},
		decoder: { decode: r }
	};
}
var Rs = Ls("utf8", "u", (e) => "u" + new TextDecoder("utf8").decode(e), (e) => new TextEncoder().encode(e.substring(1))), zs = Ls("ascii", "a", (e) => {
	let t = "a";
	for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
	return t;
}, (e) => {
	e = e.substring(1);
	let t = eo(e.length);
	for (let n = 0; n < e.length; n++) t[n] = e.charCodeAt(n);
	return t;
}), Bs = {
	utf8: Rs,
	"utf-8": Rs,
	hex: Is.base16,
	latin1: zs,
	ascii: zs,
	binary: zs,
	...Is
};
function Vs(e, t = "utf8") {
	let n = Bs[t];
	if (!n) throw Error(`Unsupported encoding "${t}"`);
	return (t === "utf8" || t === "utf-8") && globalThis.Buffer != null && globalThis.Buffer.from != null ? globalThis.Buffer.from(e.buffer, e.byteOffset, e.byteLength).toString("utf8") : n.encoder.encode(e).substring(1);
}
function Hs(e, t = "utf8") {
	let n = Bs[t];
	if (!n) throw Error(`Unsupported encoding "${t}"`);
	return (t === "utf8" || t === "utf-8") && globalThis.Buffer != null && globalThis.Buffer.from != null ? $a(globalThis.Buffer.from(e, "utf-8")) : n.decoder.decode(`${n.prefix}${e}`);
}
function Us(e) {
	return ir(Vs(Hs(e, Ya), Xa));
}
function Ws(e) {
	return Vs(Hs(ar(e), Xa), Ya);
}
function Gs(e) {
	return [
		"did",
		"key",
		"z" + Vs(to([Hs("K36", Qa), e]), Qa)
	].join(":");
}
function Ks(e) {
	return Vs(e, Ya);
}
function qs(e) {
	return Hs(e, Ya);
}
function Js(e) {
	return Hs([Ws(e.header), Ws(e.payload)].join("."), Za);
}
function Ys(e) {
	return [
		Ws(e.header),
		Ws(e.payload),
		Ks(e.signature)
	].join(".");
}
function Xs(e) {
	let t = e.split(".");
	return {
		header: Us(t[0]),
		payload: Us(t[1]),
		signature: qs(t[2]),
		data: Hs(t.slice(0, 2).join("."), Za)
	};
}
function Zs(e = Qr(32)) {
	let t = qa.getPublicKey(e);
	return {
		secretKey: to([e, t]),
		publicKey: t
	};
}
async function Qs(e, t, n, r, i = (0, z.fromMiliseconds)(Date.now())) {
	let a = {
		alg: Ja,
		typ: "JWT"
	}, o = {
		iss: Gs(r.publicKey),
		sub: e,
		aud: t,
		iat: i,
		exp: i + n
	}, s = Js({
		header: a,
		payload: o
	});
	return Ys({
		header: a,
		payload: o,
		signature: qa.sign(s, r.secretKey.slice(0, 32))
	});
}
// node_modules/detect-browser/es/index.js
var $s = function(e, t, n) {
	if (n || arguments.length === 2) for (var r = 0, i = t.length, a; r < i; r++) (a || !(r in t)) && (a || (a = Array.prototype.slice.call(t, 0, r)), a[r] = t[r]);
	return e.concat(a || Array.prototype.slice.call(t));
}, ec = function() {
	function e(e, t, n) {
		this.name = e, this.version = t, this.os = n, this.type = "browser";
	}
	return e;
}(), tc = function() {
	function e(e) {
		this.version = e, this.type = "node", this.name = "node", this.os = process.platform;
	}
	return e;
}(), nc = function() {
	function e(e, t, n, r) {
		this.name = e, this.version = t, this.os = n, this.bot = r, this.type = "bot-device";
	}
	return e;
}(), rc = function() {
	function e() {
		this.type = "bot", this.bot = !0, this.name = "bot", this.version = null, this.os = null;
	}
	return e;
}(), ic = function() {
	function e() {
		this.type = "react-native", this.name = "react-native", this.version = null, this.os = null;
	}
	return e;
}(), ac = /alexa|bot|crawl(er|ing)|facebookexternalhit|feedburner|google web preview|nagios|postrank|pingdom|slurp|spider|yahoo!|yandex/, oc = /(nuhk|curl|Googlebot|Yammybot|Openbot|Slurp|MSNBot|Ask\ Jeeves\/Teoma|ia_archiver)/, sc = 3, cc = [
	["aol", /AOLShield\/([0-9\._]+)/],
	["edge", /Edge\/([0-9\._]+)/],
	["edge-ios", /EdgiOS\/([0-9\._]+)/],
	["yandexbrowser", /YaBrowser\/([0-9\._]+)/],
	["kakaotalk", /KAKAOTALK\s([0-9\.]+)/],
	["samsung", /SamsungBrowser\/([0-9\.]+)/],
	["silk", /\bSilk\/([0-9._-]+)\b/],
	["miui", /MiuiBrowser\/([0-9\.]+)$/],
	["beaker", /BeakerBrowser\/([0-9\.]+)/],
	["edge-chromium", /EdgA?\/([0-9\.]+)/],
	["chromium-webview", /(?!Chrom.*OPR)wv\).*Chrom(?:e|ium)\/([0-9\.]+)(:?\s|$)/],
	["chrome", /(?!Chrom.*OPR)Chrom(?:e|ium)\/([0-9\.]+)(:?\s|$)/],
	["phantomjs", /PhantomJS\/([0-9\.]+)(:?\s|$)/],
	["crios", /CriOS\/([0-9\.]+)(:?\s|$)/],
	["firefox", /Firefox\/([0-9\.]+)(?:\s|$)/],
	["fxios", /FxiOS\/([0-9\.]+)/],
	["opera-mini", /Opera Mini.*Version\/([0-9\.]+)/],
	["opera", /Opera\/([0-9\.]+)(?:\s|$)/],
	["opera", /OPR\/([0-9\.]+)(:?\s|$)/],
	["pie", /^Microsoft Pocket Internet Explorer\/(\d+\.\d+)$/],
	["pie", /^Mozilla\/\d\.\d+\s\(compatible;\s(?:MSP?IE|MSInternet Explorer) (\d+\.\d+);.*Windows CE.*\)$/],
	["netfront", /^Mozilla\/\d\.\d+.*NetFront\/(\d.\d)/],
	["ie", /Trident\/7\.0.*rv\:([0-9\.]+).*\).*Gecko$/],
	["ie", /MSIE\s([0-9\.]+);.*Trident\/[4-7].0/],
	["ie", /MSIE\s(7\.0)/],
	["bb10", /BB10;\sTouch.*Version\/([0-9\.]+)/],
	["android", /Android\s([0-9\.]+)/],
	["ios", /Version\/([0-9\._]+).*Mobile.*Safari.*/],
	["safari", /Version\/([0-9\._]+).*Safari/],
	["facebook", /FB[AS]V\/([0-9\.]+)/],
	["instagram", /Instagram\s([0-9\.]+)/],
	["ios-webview", /AppleWebKit\/([0-9\.]+).*Mobile/],
	["ios-webview", /AppleWebKit\/([0-9\.]+).*Gecko\)$/],
	["curl", /^curl\/([0-9\.]+)$/],
	["searchbot", ac]
], lc = [
	["iOS", /iP(hone|od|ad)/],
	["Android OS", /Android/],
	["BlackBerry OS", /BlackBerry|BB10/],
	["Windows Mobile", /IEMobile/],
	["Amazon OS", /Kindle/],
	["Windows 3.11", /Win16/],
	["Windows 95", /(Windows 95)|(Win95)|(Windows_95)/],
	["Windows 98", /(Windows 98)|(Win98)/],
	["Windows 2000", /(Windows NT 5.0)|(Windows 2000)/],
	["Windows XP", /(Windows NT 5.1)|(Windows XP)/],
	["Windows Server 2003", /(Windows NT 5.2)/],
	["Windows Vista", /(Windows NT 6.0)/],
	["Windows 7", /(Windows NT 6.1)/],
	["Windows 8", /(Windows NT 6.2)/],
	["Windows 8.1", /(Windows NT 6.3)/],
	["Windows 10", /(Windows NT 10.0)/],
	["Windows ME", /Windows ME/],
	["Windows CE", /Windows CE|WinCE|Microsoft Pocket Internet Explorer/],
	["Open BSD", /OpenBSD/],
	["Sun OS", /SunOS/],
	["Chrome OS", /CrOS/],
	["Linux", /(Linux)|(X11)/],
	["Mac OS", /(Mac_PowerPC)|(Macintosh)/],
	["QNX", /QNX/],
	["BeOS", /BeOS/],
	["OS/2", /OS\/2/]
];
function uc(e) {
	return e ? fc(e) : typeof document > "u" && typeof navigator < "u" && navigator.product === "ReactNative" ? new ic() : typeof navigator < "u" ? fc(navigator.userAgent) : mc();
}
function dc(e) {
	return e !== "" && cc.reduce(function(t, n) {
		var r = n[0], i = n[1];
		if (t) return t;
		var a = i.exec(e);
		return !!a && [r, a];
	}, !1);
}
function fc(e) {
	var t = dc(e);
	if (!t) return null;
	var n = t[0], r = t[1];
	if (n === "searchbot") return new rc();
	var i = r[1] && r[1].split(".").join("_").split("_").slice(0, 3);
	i ? i.length < sc && (i = $s($s([], i, !0), hc(sc - i.length), !0)) : i = [];
	var a = i.join("."), o = pc(e), s = oc.exec(e);
	return s && s[1] ? new nc(n, a, o, s[1]) : new ec(n, a, o);
}
function pc(e) {
	for (var t = 0, n = lc.length; t < n; t++) {
		var r = lc[t], i = r[0];
		if (r[1].exec(e)) return i;
	}
	return null;
}
function mc() {
	return typeof process < "u" && process.version ? new tc(process.version.slice(1)) : null;
}
function hc(e) {
	for (var t = [], n = 0; n < e; n++) t.push("0");
	return t;
}
// node_modules/@walletconnect/window-getters/dist/cjs/index.js
var gc = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getLocalStorage = e.getLocalStorageOrThrow = e.getCrypto = e.getCryptoOrThrow = e.getLocation = e.getLocationOrThrow = e.getNavigator = e.getNavigatorOrThrow = e.getDocument = e.getDocumentOrThrow = e.getFromWindowOrThrow = e.getFromWindow = void 0;
	function t(e) {
		let t;
		return typeof window < "u" && window[e] !== void 0 && (t = window[e]), t;
	}
	e.getFromWindow = t;
	function n(e) {
		let n = t(e);
		if (!n) throw Error(`${e} is not defined in Window`);
		return n;
	}
	e.getFromWindowOrThrow = n, e.getDocumentOrThrow = function() {
		return n("document");
	}, e.getDocument = function() {
		return t("document");
	}, e.getNavigatorOrThrow = function() {
		return n("navigator");
	}, e.getNavigator = function() {
		return t("navigator");
	}, e.getLocationOrThrow = function() {
		return n("location");
	}, e.getLocation = function() {
		return t("location");
	}, e.getCryptoOrThrow = function() {
		return n("crypto");
	}, e.getCrypto = function() {
		return t("crypto");
	}, e.getLocalStorageOrThrow = function() {
		return n("localStorage");
	}, e.getLocalStorage = function() {
		return t("localStorage");
	};
})), _c = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getWindowMetadata = void 0;
	var t = gc();
	e.getWindowMetadata = function() {
		let e, n;
		try {
			e = t.getDocumentOrThrow(), n = t.getLocationOrThrow();
		} catch {
			return null;
		}
		function r() {
			let t = e.getElementsByTagName("link"), r = [];
			for (let e = 0; e < t.length; e++) {
				let i = t[e], a = i.getAttribute("rel");
				if (a && a.toLowerCase().indexOf("icon") > -1) {
					let e = i.getAttribute("href");
					if (e) {
						if (e.toLowerCase().indexOf("https:") === -1 && e.toLowerCase().indexOf("http:") === -1 && e.indexOf("//") !== 0) {
							let t = n.protocol + "//" + n.host;
							if (e.indexOf("/") === 0) t += e;
							else {
								let r = n.pathname.split("/");
								r.pop();
								let i = r.join("/");
								t += i + "/" + e;
							}
							r.push(t);
						} else if (e.indexOf("//") === 0) {
							let t = n.protocol + e;
							r.push(t);
						} else r.push(e);
					}
				}
			}
			return r;
		}
		function i(...t) {
			let n = e.getElementsByTagName("meta");
			for (let e = 0; e < n.length; e++) {
				let r = n[e], i = [
					"itemprop",
					"property",
					"name"
				].map((e) => r.getAttribute(e)).filter((e) => e ? t.includes(e) : !1);
				if (i.length && i) {
					let e = r.getAttribute("content");
					if (e) return e;
				}
			}
			return "";
		}
		function a() {
			let t = i("name", "og:site_name", "og:title", "twitter:title");
			return t || (t = e.title), t;
		}
		function o() {
			return i("description", "og:description", "twitter:description", "keywords");
		}
		let s = a();
		return {
			description: o(),
			url: n.origin,
			icons: r(),
			name: s
		};
	};
})), vc = "0.1.1";
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/internal/errors.js
function yc() {
	return vc;
}
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Errors.js
var bc = class e extends Error {
	constructor(t, n = {}) {
		let r = (() => {
			if (n.cause instanceof e) {
				if (n.cause.details) return n.cause.details;
				if (n.cause.shortMessage) return n.cause.shortMessage;
			}
			return n.cause && "details" in n.cause && typeof n.cause.details == "string" ? n.cause.details : n.cause?.message ? n.cause.message : n.details;
		})(), i = n.cause instanceof e && n.cause.docsPath || n.docsPath, a = `https://oxlib.sh${i ?? ""}`, o = [
			t || "An error occurred.",
			...n.metaMessages ? ["", ...n.metaMessages] : [],
			...r || i ? [
				"",
				r ? `Details: ${r}` : void 0,
				i ? `See: ${a}` : void 0
			] : []
		].filter((e) => typeof e == "string").join("\n");
		super(o, n.cause ? { cause: n.cause } : void 0), Object.defineProperty(this, "details", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: void 0
		}), Object.defineProperty(this, "docs", {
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
		}), Object.defineProperty(this, "version", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: `ox@${yc()}`
		}), this.cause = n.cause, this.details = r, this.docs = a, this.docsPath = i, this.shortMessage = t;
	}
	walk(e) {
		return xc(this, e);
	}
};
function xc(e, t) {
	return t?.(e) ? e : e && typeof e == "object" && "cause" in e && e.cause ? xc(e.cause, t) : t ? null : e;
}
// node_modules/@walletconnect/utils/node_modules/@noble/hashes/esm/crypto.js
var Sc = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0;
// node_modules/@walletconnect/utils/node_modules/@noble/hashes/esm/utils.js
function Cc(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function wc(e) {
	if (!Number.isSafeInteger(e) || e < 0) throw Error("positive integer expected, got " + e);
}
function Tc(e, ...t) {
	if (!Cc(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function Ec(e) {
	if (typeof e != "function" || typeof e.create != "function") throw Error("Hash should be wrapped by utils.createHasher");
	wc(e.outputLen), wc(e.blockLen);
}
function Dc(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function Oc(e, t) {
	Tc(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
function kc(e) {
	return new Uint32Array(e.buffer, e.byteOffset, Math.floor(e.byteLength / 4));
}
function Ac(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function jc(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function Mc(e, t) {
	return e << 32 - t | e >>> t;
}
var Nc = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function Pc(e) {
	return e << 24 & 0xff000000 | e << 8 & 0xff0000 | e >>> 8 & 65280 | e >>> 24 & 255;
}
function Fc(e) {
	for (let t = 0; t < e.length; t++) e[t] = Pc(e[t]);
	return e;
}
var Ic = Nc ? (e) => e : Fc;
function Lc(e) {
	if (typeof e != "string") throw Error("string expected");
	return new Uint8Array(new TextEncoder().encode(e));
}
function Rc(e) {
	return typeof e == "string" && (e = Lc(e)), Tc(e), e;
}
function zc(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		Tc(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
var Bc = class {};
function Vc(e) {
	let t = (t) => e().update(Rc(t)).digest(), n = e();
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = () => e(), t;
}
function Hc(e = 32) {
	if (Sc && typeof Sc.getRandomValues == "function") return Sc.getRandomValues(new Uint8Array(e));
	if (Sc && typeof Sc.randomBytes == "function") return Uint8Array.from(Sc.randomBytes(e));
	throw Error("crypto.getRandomValues must be defined");
}
// node_modules/@walletconnect/utils/node_modules/@noble/hashes/esm/_md.js
function Uc(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
function Wc(e, t, n) {
	return e & t ^ ~e & n;
}
function Gc(e, t, n) {
	return e & t ^ e & n ^ t & n;
}
var Kc = class extends Bc {
	constructor(e, t, n, r) {
		super(), this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.buffer = new Uint8Array(e), this.view = jc(this.buffer);
	}
	update(e) {
		Dc(this), e = Rc(e), Tc(e);
		let { view: t, buffer: n, blockLen: r } = this, i = e.length;
		for (let a = 0; a < i;) {
			let o = Math.min(r - this.pos, i - a);
			if (o === r) {
				let t = jc(e);
				for (; r <= i - a; a += r) this.process(t, a);
			} else n.set(e.subarray(a, a + o), this.pos), this.pos += o, a += o, this.pos === r && (this.process(t, 0), this.pos = 0);
		}
		return this.length += e.length, this.roundClean(), this;
	}
	digestInto(e) {
		Dc(this), Oc(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, Ac(this.buffer.subarray(a)), this.padOffset > r - a && (this.process(n, 0), a = 0);
		for (let e = a; e < r; e++) t[e] = 0;
		Uc(n, r - 8, BigInt(this.length * 8), i), this.process(n, 0);
		let o = jc(e), s = this.outputLen;
		if (s % 4) throw Error("_sha2: outputLen should be aligned to 32bit");
		let c = s / 4, l = this.get();
		if (c > l.length) throw Error("_sha2: outputLen bigger than state");
		for (let e = 0; e < c; e++) o.setUint32(4 * e, l[e], i);
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneInto(e) {
		e || (e = new this.constructor()), e.set(...this.get());
		let { blockLen: t, buffer: n, length: r, finished: i, destroyed: a, pos: o } = this;
		return e.destroyed = a, e.finished = i, e.length = r, e.pos = o, r % t && e.buffer.set(n), e;
	}
	clone() {
		return this._cloneInto();
	}
}, qc = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]), Jc = /* @__PURE__ */ BigInt(2 ** 32 - 1), Yc = /* @__PURE__ */ BigInt(32);
function Xc(e, t = !1) {
	return t ? {
		h: Number(e & Jc),
		l: Number(e >> Yc & Jc)
	} : {
		h: Number(e >> Yc & Jc) | 0,
		l: Number(e & Jc) | 0
	};
}
function Zc(e, t = !1) {
	let n = e.length, r = new Uint32Array(n), i = new Uint32Array(n);
	for (let a = 0; a < n; a++) {
		let { h: n, l: o } = Xc(e[a], t);
		[r[a], i[a]] = [n, o];
	}
	return [r, i];
}
var Qc = (e, t, n) => e << n | t >>> 32 - n, $c = (e, t, n) => t << n | e >>> 32 - n, el = (e, t, n) => t << n - 32 | e >>> 64 - n, tl = (e, t, n) => e << n - 32 | t >>> 64 - n, nl = BigInt(0), rl = BigInt(1), il = BigInt(2), al = BigInt(7), ol = BigInt(256), sl = BigInt(113), cl = [], ll = [], ul = [];
for (let e = 0, t = rl, n = 1, r = 0; e < 24; e++) {
	[n, r] = [r, (2 * n + 3 * r) % 5], cl.push(2 * (5 * r + n)), ll.push((e + 1) * (e + 2) / 2 % 64);
	let i = nl;
	for (let e = 0; e < 7; e++) t = (t << rl ^ (t >> al) * sl) % ol, t & il && (i ^= rl << (rl << /* @__PURE__ */ BigInt(e)) - rl);
	ul.push(i);
}
var dl = Zc(ul, !0), fl = dl[0], pl = dl[1], ml = (e, t, n) => n > 32 ? el(e, t, n) : Qc(e, t, n), hl = (e, t, n) => n > 32 ? tl(e, t, n) : $c(e, t, n);
function gl(e, t = 24) {
	let n = /* @__PURE__ */ new Uint32Array(10);
	for (let r = 24 - t; r < 24; r++) {
		for (let t = 0; t < 10; t++) n[t] = e[t] ^ e[t + 10] ^ e[t + 20] ^ e[t + 30] ^ e[t + 40];
		for (let t = 0; t < 10; t += 2) {
			let r = (t + 8) % 10, i = (t + 2) % 10, a = n[i], o = n[i + 1], s = ml(a, o, 1) ^ n[r], c = hl(a, o, 1) ^ n[r + 1];
			for (let n = 0; n < 50; n += 10) e[t + n] ^= s, e[t + n + 1] ^= c;
		}
		let t = e[2], i = e[3];
		for (let n = 0; n < 24; n++) {
			let r = ll[n], a = ml(t, i, r), o = hl(t, i, r), s = cl[n];
			t = e[s], i = e[s + 1], e[s] = a, e[s + 1] = o;
		}
		for (let t = 0; t < 50; t += 10) {
			for (let r = 0; r < 10; r++) n[r] = e[t + r];
			for (let r = 0; r < 10; r++) e[t + r] ^= ~n[(r + 2) % 10] & n[(r + 4) % 10];
		}
		e[0] ^= fl[r], e[1] ^= pl[r];
	}
	Ac(n);
}
var _l = class e extends Bc {
	constructor(e, t, n, r = !1, i = 24) {
		if (super(), this.pos = 0, this.posOut = 0, this.finished = !1, this.destroyed = !1, this.enableXOF = !1, this.blockLen = e, this.suffix = t, this.outputLen = n, this.enableXOF = r, this.rounds = i, wc(n), !(0 < e && e < 200)) throw Error("only keccak-f1600 function is supported");
		this.state = /* @__PURE__ */ new Uint8Array(200), this.state32 = kc(this.state);
	}
	clone() {
		return this._cloneInto();
	}
	keccak() {
		Ic(this.state32), gl(this.state32, this.rounds), Ic(this.state32), this.posOut = 0, this.pos = 0;
	}
	update(e) {
		Dc(this), e = Rc(e), Tc(e);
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
		Dc(this, !1), Tc(e), this.finish();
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
		return wc(e), this.xofInto(new Uint8Array(e));
	}
	digestInto(e) {
		if (Oc(e, this), this.finished) throw Error("digest() was already called");
		return this.writeInto(e), this.destroy(), e;
	}
	digest() {
		return this.digestInto(new Uint8Array(this.outputLen));
	}
	destroy() {
		this.destroyed = !0, Ac(this.state);
	}
	_cloneInto(t) {
		let { blockLen: n, suffix: r, outputLen: i, rounds: a, enableXOF: o } = this;
		return t || (t = new e(n, r, i, o, a)), t.state32.set(this.state32), t.pos = this.pos, t.posOut = this.posOut, t.finished = this.finished, t.rounds = a, t.suffix = r, t.outputLen = i, t.enableXOF = o, t.destroyed = this.destroyed, t;
	}
}, vl = /* @__PURE__ */ ((e, t, n) => Vc(() => new _l(t, e, n)))(1, 136, 32), yl = /* @__PURE__ */ Uint32Array.from([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]), bl = /* @__PURE__ */ new Uint32Array(64), xl = class extends Kc {
	constructor(e = 32) {
		super(64, e, 8, !1), this.A = qc[0] | 0, this.B = qc[1] | 0, this.C = qc[2] | 0, this.D = qc[3] | 0, this.E = qc[4] | 0, this.F = qc[5] | 0, this.G = qc[6] | 0, this.H = qc[7] | 0;
	}
	get() {
		let { A: e, B: t, C: n, D: r, E: i, F: a, G: o, H: s } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s
		];
	}
	set(e, t, n, r, i, a, o, s) {
		this.A = e | 0, this.B = t | 0, this.C = n | 0, this.D = r | 0, this.E = i | 0, this.F = a | 0, this.G = o | 0, this.H = s | 0;
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) bl[n] = e.getUint32(t, !1);
		for (let e = 16; e < 64; e++) {
			let t = bl[e - 15], n = bl[e - 2], r = Mc(t, 7) ^ Mc(t, 18) ^ t >>> 3, i = Mc(n, 17) ^ Mc(n, 19) ^ n >>> 10;
			bl[e] = i + bl[e - 7] + r + bl[e - 16] | 0;
		}
		let { A: n, B: r, C: i, D: a, E: o, F: s, G: c, H: l } = this;
		for (let e = 0; e < 64; e++) {
			let t = Mc(o, 6) ^ Mc(o, 11) ^ Mc(o, 25), u = l + t + Wc(o, s, c) + yl[e] + bl[e] | 0, d = (Mc(n, 2) ^ Mc(n, 13) ^ Mc(n, 22)) + Gc(n, r, i) | 0;
			l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		}
		n = n + this.A | 0, r = r + this.B | 0, i = i + this.C | 0, a = a + this.D | 0, o = o + this.E | 0, s = s + this.F | 0, c = c + this.G | 0, l = l + this.H | 0, this.set(n, r, i, a, o, s, c, l);
	}
	roundClean() {
		Ac(bl);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0), Ac(this.buffer);
	}
}, Sl = /* @__PURE__ */ Vc(() => new xl()), Cl = /* @__PURE__ */ BigInt(0), wl = /* @__PURE__ */ BigInt(1);
function Tl(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function El(e) {
	if (!Tl(e)) throw Error("Uint8Array expected");
}
function Dl(e, t) {
	if (typeof t != "boolean") throw Error(e + " boolean expected, got " + t);
}
function Ol(e) {
	let t = e.toString(16);
	return t.length & 1 ? "0" + t : t;
}
function kl(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	return e === "" ? Cl : BigInt("0x" + e);
}
var Al = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function", jl = /* @__PURE__ */ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function Ml(e) {
	if (El(e), Al) return e.toHex();
	let t = "";
	for (let n = 0; n < e.length; n++) t += jl[e[n]];
	return t;
}
var Nl = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Pl(e) {
	if (e >= Nl._0 && e <= Nl._9) return e - Nl._0;
	if (e >= Nl.A && e <= Nl.F) return e - (Nl.A - 10);
	if (e >= Nl.a && e <= Nl.f) return e - (Nl.a - 10);
}
function Fl(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	if (Al) return Uint8Array.fromHex(e);
	let t = e.length, n = t / 2;
	if (t % 2) throw Error("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = Pl(e.charCodeAt(i)), a = Pl(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw Error("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function Il(e) {
	return kl(Ml(e));
}
function Ll(e) {
	return El(e), kl(Ml(Uint8Array.from(e).reverse()));
}
function Rl(e, t) {
	return Fl(e.toString(16).padStart(t * 2, "0"));
}
function zl(e, t) {
	return Rl(e, t).reverse();
}
function Bl(e, t, n) {
	let r;
	if (typeof t == "string") try {
		r = Fl(t);
	} catch (t) {
		throw Error(e + " must be hex string or Uint8Array, cause: " + t);
	}
	else if (Tl(t)) r = Uint8Array.from(t);
	else throw Error(e + " must be hex string or Uint8Array");
	let i = r.length;
	if (typeof n == "number" && i !== n) throw Error(e + " of length " + n + " expected, got " + i);
	return r;
}
function Vl(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		El(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
var Hl = (e) => typeof e == "bigint" && Cl <= e;
function Ul(e, t, n) {
	return Hl(e) && Hl(t) && Hl(n) && t <= e && e < n;
}
function Wl(e, t, n, r) {
	if (!Ul(t, n, r)) throw Error("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function Gl(e) {
	let t = 0;
	for (; e > Cl; e >>= wl, t += 1);
	return t;
}
var Kl = (e) => (wl << BigInt(e)) - wl, ql = (e) => new Uint8Array(e), Jl = (e) => Uint8Array.from(e);
function Yl(e, t, n) {
	if (typeof e != "number" || e < 2) throw Error("hashLen must be a number");
	if (typeof t != "number" || t < 2) throw Error("qByteLen must be a number");
	if (typeof n != "function") throw Error("hmacFn must be a function");
	let r = ql(e), i = ql(e), a = 0, o = () => {
		r.fill(1), i.fill(0), a = 0;
	}, s = (...e) => n(i, r, ...e), c = (e = ql(0)) => {
		i = s(Jl([0]), e), r = s(), e.length !== 0 && (i = s(Jl([1]), e), r = s());
	}, l = () => {
		if (a++ >= 1e3) throw Error("drbg: tried 1000 values");
		let e = 0, n = [];
		for (; e < t;) {
			r = s();
			let t = r.slice();
			n.push(t), e += r.length;
		}
		return Vl(...n);
	};
	return (e, t) => {
		o(), c(e);
		let n;
		for (; !(n = t(l()));) c();
		return o(), n;
	};
}
var Xl = {
	bigint: (e) => typeof e == "bigint",
	function: (e) => typeof e == "function",
	boolean: (e) => typeof e == "boolean",
	string: (e) => typeof e == "string",
	stringOrUint8Array: (e) => typeof e == "string" || Tl(e),
	isSafeInteger: (e) => Number.isSafeInteger(e),
	array: (e) => Array.isArray(e),
	field: (e, t) => t.Fp.isValid(e),
	hash: (e) => typeof e == "function" && Number.isSafeInteger(e.outputLen)
};
function Zl(e, t, n = {}) {
	let r = (t, n, r) => {
		let i = Xl[n];
		if (typeof i != "function") throw Error("invalid validator function");
		let a = e[t];
		if (!(r && a === void 0) && !i(a, e)) throw Error("param " + String(t) + " is invalid. Expected " + n + ", got " + a);
	};
	for (let [e, n] of Object.entries(t)) r(e, n, !1);
	for (let [e, t] of Object.entries(n)) r(e, t, !0);
	return e;
}
function Ql(e) {
	let t = /* @__PURE__ */ new WeakMap();
	return (n, ...r) => {
		let i = t.get(n);
		if (i !== void 0) return i;
		let a = e(n, ...r);
		return t.set(n, a), a;
	};
}
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/internal/bytes.js
function $l(e, t) {
	if (Nu(e) > t) throw new Iu({
		givenSize: Nu(e),
		maxSize: t
	});
}
var eu = {
	zero: 48,
	nine: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function tu(e) {
	if (e >= eu.zero && e <= eu.nine) return e - eu.zero;
	if (e >= eu.A && e <= eu.F) return e - (eu.A - 10);
	if (e >= eu.a && e <= eu.f) return e - (eu.a - 10);
}
function nu(e, t = {}) {
	let { dir: n, size: r = 32 } = t;
	if (r === 0) return e;
	if (e.length > r) throw new Lu({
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
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/internal/hex.js
function ru(e, t) {
	if (vu(e) > t) throw new Cu({
		givenSize: vu(e),
		maxSize: t
	});
}
function iu(e, t) {
	if (typeof t == "number" && t > 0 && t > vu(e) - 1) throw new wu({
		offset: t,
		position: "start",
		size: vu(e)
	});
}
function au(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && vu(e) !== n - t) throw new wu({
		offset: n,
		position: "end",
		size: vu(e)
	});
}
function ou(e, t = {}) {
	let { dir: n, size: r = 32 } = t;
	if (r === 0) return e;
	let i = e.replace("0x", "");
	if (i.length > r * 2) throw new Tu({
		size: Math.ceil(i.length / 2),
		targetSize: r,
		type: "Hex"
	});
	return `0x${i[n === "right" ? "padEnd" : "padStart"](r * 2, "0")}`;
}
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Json.js
var su = "#__bigint";
function cu(e, t, n) {
	return JSON.stringify(e, (e, n) => typeof t == "function" ? t(e, n) : typeof n == "bigint" ? n.toString() + su : n, n);
}
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Hex.js
var lu = /*#__PURE__*/ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function uu(e, t = {}) {
	let { strict: n = !1 } = t;
	if (!e || typeof e != "string") throw new xu(e);
	if (n && !/^0x[0-9a-fA-F]*$/.test(e) || !e.startsWith("0x")) throw new Su(e);
}
function du(...e) {
	return `0x${e.reduce((e, t) => e + t.replace("0x", ""), "")}`;
}
function fu(e) {
	return e instanceof Uint8Array ? pu(e) : Array.isArray(e) ? pu(new Uint8Array(e)) : e;
}
function pu(e, t = {}) {
	let n = "";
	for (let t = 0; t < e.length; t++) n += lu[e[t]];
	let r = `0x${n}`;
	return typeof t.size == "number" ? (ru(r, t.size), gu(r, t.size)) : r;
}
function mu(e, t = {}) {
	let { signed: n, size: r } = t, i = BigInt(e), a;
	r ? a = n ? (1n << BigInt(r) * 8n - 1n) - 1n : 2n ** (BigInt(r) * 8n) - 1n : typeof e == "number" && (a = BigInt(2 ** 53 - 1));
	let o = typeof a == "bigint" && n ? -a - 1n : 0;
	if (a && i > a || i < o) {
		let t = typeof e == "bigint" ? "n" : "";
		throw new bu({
			max: a ? `${a}${t}` : void 0,
			min: `${o}${t}`,
			signed: n,
			size: r,
			value: `${e}${t}`
		});
	}
	let s = `0x${(n && i < 0 ? (1n << BigInt(r * 8)) + BigInt(i) : i).toString(16)}`;
	return r ? hu(s, r) : s;
}
function hu(e, t) {
	return ou(e, {
		dir: "left",
		size: t
	});
}
function gu(e, t) {
	return ou(e, {
		dir: "right",
		size: t
	});
}
function _u(e, t, n, r = {}) {
	let { strict: i } = r;
	iu(e, t);
	let a = `0x${e.replace("0x", "").slice((t ?? 0) * 2, (n ?? e.length) * 2)}`;
	return i && au(a, t, n), a;
}
function vu(e) {
	return Math.ceil((e.length - 2) / 2);
}
function yu(e, t = {}) {
	let { strict: n = !1 } = t;
	try {
		return uu(e, { strict: n }), !0;
	} catch {
		return !1;
	}
}
var bu = class extends bc {
	constructor({ max: e, min: t, signed: n, size: r, value: i }) {
		super(`Number \`${i}\` is not in safe${r ? ` ${r * 8}-bit` : ""}${n ? " signed" : " unsigned"} integer range ${e ? `(\`${t}\` to \`${e}\`)` : `(above \`${t}\`)`}`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.IntegerOutOfRangeError"
		});
	}
}, xu = class extends bc {
	constructor(e) {
		super(`Value \`${typeof e == "object" ? cu(e) : e}\` of type \`${typeof e}\` is an invalid hex type.`, { metaMessages: ["Hex types must be represented as `\"0x${string}\"`."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexTypeError"
		});
	}
}, Su = class extends bc {
	constructor(e) {
		super(`Value \`${e}\` is an invalid hex value.`, { metaMessages: ["Hex values must start with `\"0x\"` and contain only hexadecimal characters (0-9, a-f, A-F)."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexValueError"
		});
	}
}, Cu = class extends bc {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeOverflowError"
		});
	}
}, wu = class extends bc {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset \`${e}\` is out-of-bounds (size: \`${n}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SliceOffsetOutOfBoundsError"
		});
	}
}, Tu = class extends bc {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (\`${e}\`) exceeds padding size (\`${t}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeExceedsPaddingSizeError"
		});
	}
}, Eu = /*#__PURE__*/ new TextEncoder();
function Du(e) {
	if (!(e instanceof Uint8Array) && (!e || typeof e != "object" || !("BYTES_PER_ELEMENT" in e) || e.BYTES_PER_ELEMENT !== 1 || e.constructor.name !== "Uint8Array")) throw new Fu(e);
}
function Ou(e) {
	return e instanceof Uint8Array ? e : typeof e == "string" ? Au(e) : ku(e);
}
function ku(e) {
	return e instanceof Uint8Array ? e : new Uint8Array(e);
}
function Au(e, t = {}) {
	let { size: n } = t, r = e;
	n && (ru(e, n), r = gu(e, n));
	let i = r.slice(2);
	i.length % 2 && (i = `0${i}`);
	let a = i.length / 2, o = new Uint8Array(a);
	for (let e = 0, t = 0; e < a; e++) {
		let n = tu(i.charCodeAt(t++)), r = tu(i.charCodeAt(t++));
		if (n === void 0 || r === void 0) throw new bc(`Invalid byte sequence ("${i[t - 2]}${i[t - 1]}" in "${i}").`);
		o[e] = n * 16 + r;
	}
	return o;
}
function ju(e, t = {}) {
	let { size: n } = t, r = Eu.encode(e);
	return typeof n == "number" ? ($l(r, n), Mu(r, n)) : r;
}
function Mu(e, t) {
	return nu(e, {
		dir: "right",
		size: t
	});
}
function Nu(e) {
	return e.length;
}
function Pu(e) {
	try {
		return Du(e), !0;
	} catch {
		return !1;
	}
}
var Fu = class extends bc {
	constructor(e) {
		super(`Value \`${typeof e == "object" ? cu(e) : e}\` of type \`${typeof e}\` is an invalid Bytes value.`, { metaMessages: ["Bytes values must be of type `Bytes`."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.InvalidBytesTypeError"
		});
	}
}, Iu = class extends bc {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SizeOverflowError"
		});
	}
}, Lu = class extends bc {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (\`${e}\`) exceeds padding size (\`${t}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SizeExceedsPaddingSizeError"
		});
	}
};
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Hash.js
function Ru(e, t = {}) {
	let { as: n = typeof e == "string" ? "Hex" : "Bytes" } = t, r = vl(Ou(e));
	return n === "Bytes" ? r : pu(r);
}
var zu = { checksum: /*#__PURE__*/ new class extends Map {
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
}(8192) }.checksum;
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/PublicKey.js
function Bu(e, t = {}) {
	let { compressed: n } = t, { prefix: r, x: i, y: a } = e;
	if (n === !1 || typeof i == "bigint" && typeof a == "bigint") {
		if (r !== 4) throw new Ku({
			prefix: r,
			cause: new Ju()
		});
	} else if (n === !0 || typeof i == "bigint" && a === void 0) {
		if (r !== 3 && r !== 2) throw new Ku({
			prefix: r,
			cause: new qu()
		});
	} else throw new Gu({ publicKey: e });
}
function Vu(e) {
	let t = (() => {
		if (yu(e)) return Uu(e);
		if (Pu(e)) return Hu(e);
		let { prefix: t, x: n, y: r } = e;
		return typeof n == "bigint" && typeof r == "bigint" ? {
			prefix: t ?? 4,
			x: n,
			y: r
		} : {
			prefix: t,
			x: n
		};
	})();
	return Bu(t), t;
}
function Hu(e) {
	return Uu(pu(e));
}
function Uu(e) {
	if (e.length !== 132 && e.length !== 130 && e.length !== 68) throw new Yu({ publicKey: e });
	return e.length === 130 ? {
		prefix: 4,
		x: BigInt(_u(e, 0, 32)),
		y: BigInt(_u(e, 32, 64))
	} : e.length === 132 ? {
		prefix: Number(_u(e, 0, 1)),
		x: BigInt(_u(e, 1, 33)),
		y: BigInt(_u(e, 33, 65))
	} : {
		prefix: Number(_u(e, 0, 1)),
		x: BigInt(_u(e, 1, 33))
	};
}
function Wu(e, t = {}) {
	Bu(e);
	let { prefix: n, x: r, y: i } = e, { includePrefix: a = !0 } = t;
	return du(a ? mu(n, { size: 1 }) : "0x", mu(r, { size: 32 }), typeof i == "bigint" ? mu(i, { size: 32 }) : "0x");
}
var Gu = class extends bc {
	constructor({ publicKey: e }) {
		super(`Value \`${cu(e)}\` is not a valid public key.`, { metaMessages: [
			"Public key must contain:",
			"- an `x` and `prefix` value (compressed)",
			"- an `x`, `y`, and `prefix` value (uncompressed)"
		] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidError"
		});
	}
}, Ku = class extends bc {
	constructor({ prefix: e, cause: t }) {
		super(`Prefix "${e}" is invalid.`, { cause: t }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidPrefixError"
		});
	}
}, qu = class extends bc {
	constructor() {
		super("Prefix must be 2 or 3 for compressed public keys."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidCompressedPrefixError"
		});
	}
}, Ju = class extends bc {
	constructor() {
		super("Prefix must be 4 for uncompressed public keys."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidUncompressedPrefixError"
		});
	}
}, Yu = class extends bc {
	constructor({ publicKey: e }) {
		super(`Value \`${e}\` is an invalid public key size.`, { metaMessages: ["Expected: 33 bytes (compressed + prefix), 64 bytes (uncompressed) or 65 bytes (uncompressed + prefix).", `Received ${vu(fu(e))} bytes.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidSerializedSizeError"
		});
	}
}, Xu = /^0x[a-fA-F0-9]{40}$/;
function Zu(e, t = {}) {
	let { strict: n = !0 } = t;
	if (!Xu.test(e)) throw new td({
		address: e,
		cause: new nd()
	});
	if (n) {
		if (e.toLowerCase() === e) return;
		if (Qu(e) !== e) throw new td({
			address: e,
			cause: new rd()
		});
	}
}
function Qu(e) {
	if (zu.has(e)) return zu.get(e);
	Zu(e, { strict: !1 });
	let t = e.substring(2).toLowerCase(), n = Ru(ju(t), { as: "Bytes" }), r = t.split("");
	for (let e = 0; e < 40; e += 2) n[e >> 1] >> 4 >= 8 && r[e] && (r[e] = r[e].toUpperCase()), (n[e >> 1] & 15) >= 8 && r[e + 1] && (r[e + 1] = r[e + 1].toUpperCase());
	let i = `0x${r.join("")}`;
	return zu.set(e, i), i;
}
function $u(e, t = {}) {
	let { checksum: n = !1 } = t;
	return Zu(e), n ? Qu(e) : e;
}
function ed(e, t = {}) {
	return $u(`0x${Ru(`0x${Wu(e).slice(4)}`).substring(26)}`, t);
}
var td = class extends bc {
	constructor({ address: e, cause: t }) {
		super(`Address "${e}" is invalid.`, { cause: t }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidAddressError"
		});
	}
}, nd = class extends bc {
	constructor() {
		super("Address is not a 20 byte (40 hexadecimal character) value."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidInputError"
		});
	}
}, rd = class extends bc {
	constructor() {
		super("Address does not match its checksum counterpart."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Address.InvalidChecksumError"
		});
	}
}, id = class extends Bc {
	constructor(e, t) {
		super(), this.finished = !1, this.destroyed = !1, Ec(e);
		let n = Rc(t);
		if (this.iHash = e.create(), typeof this.iHash.update != "function") throw Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
		let r = this.blockLen, i = new Uint8Array(r);
		i.set(n.length > r ? e.create().update(n).digest() : n);
		for (let e = 0; e < i.length; e++) i[e] ^= 54;
		this.iHash.update(i), this.oHash = e.create();
		for (let e = 0; e < i.length; e++) i[e] ^= 106;
		this.oHash.update(i), Ac(i);
	}
	update(e) {
		return Dc(this), this.iHash.update(e), this;
	}
	digestInto(e) {
		Dc(this), Tc(e, this.outputLen), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
	}
	digest() {
		let e = new Uint8Array(this.oHash.outputLen);
		return this.digestInto(e), e;
	}
	_cloneInto(e) {
		e || (e = Object.create(Object.getPrototypeOf(this), {}));
		let { oHash: t, iHash: n, finished: r, destroyed: i, blockLen: a, outputLen: o } = this;
		return e = e, e.finished = r, e.destroyed = i, e.blockLen = a, e.outputLen = o, e.oHash = t._cloneInto(e.oHash), e.iHash = n._cloneInto(e.iHash), e;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
	}
}, ad = (e, t, n) => new id(e, t).update(n).digest();
ad.create = (e, t) => new id(e, t);
// node_modules/@walletconnect/utils/node_modules/ox/node_modules/@noble/curves/esm/abstract/modular.js
var od = BigInt(0), sd = BigInt(1), cd = /* @__PURE__ */ BigInt(2), ld = /* @__PURE__ */ BigInt(3), ud = /* @__PURE__ */ BigInt(4), dd = /* @__PURE__ */ BigInt(5), fd = /* @__PURE__ */ BigInt(8);
function pd(e, t) {
	let n = e % t;
	return n >= od ? n : t + n;
}
function md(e, t, n) {
	let r = e;
	for (; t-- > od;) r *= r, r %= n;
	return r;
}
function hd(e, t) {
	if (e === od) throw Error("invert: expected non-zero number");
	if (t <= od) throw Error("invert: expected positive modulus, got " + t);
	let n = pd(e, t), r = t, i = od, a = sd, o = sd, s = od;
	for (; n !== od;) {
		let e = r / n, t = r % n, c = i - o * e, l = a - s * e;
		r = n, n = t, i = o, a = s, o = c, s = l;
	}
	if (r !== sd) throw Error("invert: does not exist");
	return pd(i, t);
}
function gd(e, t) {
	let n = (e.ORDER + sd) / ud, r = e.pow(t, n);
	if (!e.eql(e.sqr(r), t)) throw Error("Cannot find square root");
	return r;
}
function _d(e, t) {
	let n = (e.ORDER - dd) / fd, r = e.mul(t, cd), i = e.pow(r, n), a = e.mul(t, i), o = e.mul(e.mul(a, cd), i), s = e.mul(a, e.sub(o, e.ONE));
	if (!e.eql(e.sqr(s), t)) throw Error("Cannot find square root");
	return s;
}
function vd(e) {
	if (e < BigInt(3)) throw Error("sqrt is not defined for small field");
	let t = e - sd, n = 0;
	for (; t % cd === od;) t /= cd, n++;
	let r = cd, i = Ed(e);
	for (; wd(i, r) === 1;) if (r++ > 1e3) throw Error("Cannot find square root: probably non-prime P");
	if (n === 1) return gd;
	let a = i.pow(r, t), o = (t + sd) / cd;
	return function(e, r) {
		if (e.is0(r)) return r;
		if (wd(e, r) !== 1) throw Error("Cannot find square root");
		let i = n, s = e.mul(e.ONE, a), c = e.pow(r, t), l = e.pow(r, o);
		for (; !e.eql(c, e.ONE);) {
			if (e.is0(c)) return e.ZERO;
			let t = 1, n = e.sqr(c);
			for (; !e.eql(n, e.ONE);) if (t++, n = e.sqr(n), t === i) throw Error("Cannot find square root");
			let r = sd << BigInt(i - t - 1), a = e.pow(s, r);
			i = t, s = e.sqr(a), c = e.mul(c, s), l = e.mul(l, a);
		}
		return l;
	};
}
function yd(e) {
	return e % ud === ld ? gd : e % fd === dd ? _d : vd(e);
}
var bd = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function xd(e) {
	return Zl(e, bd.reduce((e, t) => (e[t] = "function", e), {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "isSafeInteger",
		BITS: "isSafeInteger"
	}));
}
function Sd(e, t, n) {
	if (n < od) throw Error("invalid exponent, negatives unsupported");
	if (n === od) return e.ONE;
	if (n === sd) return t;
	let r = e.ONE, i = t;
	for (; n > od;) n & sd && (r = e.mul(r, i)), i = e.sqr(i), n >>= sd;
	return r;
}
function Cd(e, t, n = !1) {
	let r = Array(t.length).fill(n ? e.ZERO : void 0), i = t.reduce((t, n, i) => e.is0(n) ? t : (r[i] = t, e.mul(t, n)), e.ONE), a = e.inv(i);
	return t.reduceRight((t, n, i) => e.is0(n) ? t : (r[i] = e.mul(t, r[i]), e.mul(t, n)), a), r;
}
function wd(e, t) {
	let n = (e.ORDER - sd) / cd, r = e.pow(t, n), i = e.eql(r, e.ONE), a = e.eql(r, e.ZERO), o = e.eql(r, e.neg(e.ONE));
	if (!i && !a && !o) throw Error("invalid Legendre symbol result");
	return i ? 1 : a ? 0 : -1;
}
function Td(e, t) {
	t !== void 0 && wc(t);
	let n = t === void 0 ? e.toString(2).length : t;
	return {
		nBitLength: n,
		nByteLength: Math.ceil(n / 8)
	};
}
function Ed(e, t, n = !1, r = {}) {
	if (e <= od) throw Error("invalid field: expected ORDER > 0, got " + e);
	let { nBitLength: i, nByteLength: a } = Td(e, t);
	if (a > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
	let o, s = Object.freeze({
		ORDER: e,
		isLE: n,
		BITS: i,
		BYTES: a,
		MASK: Kl(i),
		ZERO: od,
		ONE: sd,
		create: (t) => pd(t, e),
		isValid: (t) => {
			if (typeof t != "bigint") throw Error("invalid field element: expected bigint, got " + typeof t);
			return od <= t && t < e;
		},
		is0: (e) => e === od,
		isOdd: (e) => (e & sd) === sd,
		neg: (t) => pd(-t, e),
		eql: (e, t) => e === t,
		sqr: (t) => pd(t * t, e),
		add: (t, n) => pd(t + n, e),
		sub: (t, n) => pd(t - n, e),
		mul: (t, n) => pd(t * n, e),
		pow: (e, t) => Sd(s, e, t),
		div: (t, n) => pd(t * hd(n, e), e),
		sqrN: (e) => e * e,
		addN: (e, t) => e + t,
		subN: (e, t) => e - t,
		mulN: (e, t) => e * t,
		inv: (t) => hd(t, e),
		sqrt: r.sqrt || ((t) => (o || (o = yd(e)), o(s, t))),
		toBytes: (e) => n ? zl(e, a) : Rl(e, a),
		fromBytes: (e) => {
			if (e.length !== a) throw Error("Field.fromBytes: expected " + a + " bytes, got " + e.length);
			return n ? Ll(e) : Il(e);
		},
		invertBatch: (e) => Cd(s, e),
		cmov: (e, t, n) => n ? t : e
	});
	return Object.freeze(s);
}
function Dd(e) {
	if (typeof e != "bigint") throw Error("field order must be bigint");
	let t = e.toString(2).length;
	return Math.ceil(t / 8);
}
function Od(e) {
	let t = Dd(e);
	return t + Math.ceil(t / 2);
}
function kd(e, t, n = !1) {
	let r = e.length, i = Dd(t), a = Od(t);
	if (r < 16 || r < a || r > 1024) throw Error("expected " + a + "-1024 bytes of input, got " + r);
	let o = pd(n ? Ll(e) : Il(e), t - sd) + sd;
	return n ? zl(o, i) : Rl(o, i);
}
// node_modules/@walletconnect/utils/node_modules/ox/node_modules/@noble/curves/esm/abstract/curve.js
var Ad = BigInt(0), jd = BigInt(1);
function Md(e, t) {
	let n = t.negate();
	return e ? n : t;
}
function Nd(e, t) {
	if (!Number.isSafeInteger(e) || e <= 0 || e > t) throw Error("invalid window size, expected [1.." + t + "], got W=" + e);
}
function Pd(e, t) {
	Nd(e, t);
	let n = Math.ceil(t / e) + 1, r = 2 ** (e - 1), i = 2 ** e;
	return {
		windows: n,
		windowSize: r,
		mask: Kl(e),
		maxNumber: i,
		shiftBy: BigInt(e)
	};
}
function Fd(e, t, n) {
	let { windowSize: r, mask: i, maxNumber: a, shiftBy: o } = n, s = Number(e & i), c = e >> o;
	s > r && (s -= a, c += jd);
	let l = t * r, u = l + Math.abs(s) - 1, d = s === 0, f = s < 0, p = t % 2 != 0;
	return {
		nextN: c,
		offset: u,
		isZero: d,
		isNeg: f,
		isNegF: p,
		offsetF: l
	};
}
function Id(e, t) {
	if (!Array.isArray(e)) throw Error("array expected");
	e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
function Ld(e, t) {
	if (!Array.isArray(e)) throw Error("array of scalars expected");
	e.forEach((e, n) => {
		if (!t.isValid(e)) throw Error("invalid scalar at index " + n);
	});
}
var Rd = /* @__PURE__ */ new WeakMap(), zd = /* @__PURE__ */ new WeakMap();
function Bd(e) {
	return zd.get(e) || 1;
}
function Vd(e, t) {
	return {
		constTimeNegate: Md,
		hasPrecomputes(e) {
			return Bd(e) !== 1;
		},
		unsafeLadder(t, n, r = e.ZERO) {
			let i = t;
			for (; n > Ad;) n & jd && (r = r.add(i)), i = i.double(), n >>= jd;
			return r;
		},
		precomputeWindow(e, n) {
			let { windows: r, windowSize: i } = Pd(n, t), a = [], o = e, s = o;
			for (let e = 0; e < r; e++) {
				s = o, a.push(s);
				for (let e = 1; e < i; e++) s = s.add(o), a.push(s);
				o = s.double();
			}
			return a;
		},
		wNAF(n, r, i) {
			let a = e.ZERO, o = e.BASE, s = Pd(n, t);
			for (let e = 0; e < s.windows; e++) {
				let { nextN: t, offset: n, isZero: c, isNeg: l, isNegF: u, offsetF: d } = Fd(i, e, s);
				i = t, c ? o = o.add(Md(u, r[d])) : a = a.add(Md(l, r[n]));
			}
			return {
				p: a,
				f: o
			};
		},
		wNAFUnsafe(n, r, i, a = e.ZERO) {
			let o = Pd(n, t);
			for (let e = 0; e < o.windows && i !== Ad; e++) {
				let { nextN: t, offset: n, isZero: s, isNeg: c } = Fd(i, e, o);
				if (i = t, !s) {
					let e = r[n];
					a = a.add(c ? e.negate() : e);
				}
			}
			return a;
		},
		getPrecomputes(e, t, n) {
			let r = Rd.get(t);
			return r || (r = this.precomputeWindow(t, e), e !== 1 && Rd.set(t, n(r))), r;
		},
		wNAFCached(e, t, n) {
			let r = Bd(e);
			return this.wNAF(r, this.getPrecomputes(r, e, n), t);
		},
		wNAFCachedUnsafe(e, t, n, r) {
			let i = Bd(e);
			return i === 1 ? this.unsafeLadder(e, t, r) : this.wNAFUnsafe(i, this.getPrecomputes(i, e, n), t, r);
		},
		setWindowSize(e, n) {
			Nd(n, t), zd.set(e, n), Rd.delete(e);
		}
	};
}
function Hd(e, t, n, r) {
	Id(n, e), Ld(r, t);
	let i = n.length, a = r.length;
	if (i !== a) throw Error("arrays of points and scalars must have equal length");
	let o = e.ZERO, s = Gl(BigInt(i)), c = 1;
	s > 12 ? c = s - 3 : s > 4 ? c = s - 2 : s > 0 && (c = 2);
	let l = Kl(c), u = Array(Number(l) + 1).fill(o), d = Math.floor((t.BITS - 1) / c) * c, f = o;
	for (let e = d; e >= 0; e -= c) {
		u.fill(o);
		for (let t = 0; t < a; t++) {
			let i = r[t], a = Number(i >> BigInt(e) & l);
			u[a] = u[a].add(n[t]);
		}
		let t = o;
		for (let e = u.length - 1, n = o; e > 0; e--) n = n.add(u[e]), t = t.add(n);
		if (f = f.add(t), e !== 0) for (let e = 0; e < c; e++) f = f.double();
	}
	return f;
}
function Ud(e) {
	return xd(e.Fp), Zl(e, {
		n: "bigint",
		h: "bigint",
		Gx: "field",
		Gy: "field"
	}, {
		nBitLength: "isSafeInteger",
		nByteLength: "isSafeInteger"
	}), Object.freeze({
		...Td(e.n, e.nBitLength),
		...e,
		p: e.Fp.ORDER
	});
}
// node_modules/@walletconnect/utils/node_modules/ox/node_modules/@noble/curves/esm/abstract/weierstrass.js
function Wd(e) {
	e.lowS !== void 0 && Dl("lowS", e.lowS), e.prehash !== void 0 && Dl("prehash", e.prehash);
}
function Gd(e) {
	let t = Ud(e);
	Zl(t, {
		a: "field",
		b: "field"
	}, {
		allowInfinityPoint: "boolean",
		allowedPrivateKeyLengths: "array",
		clearCofactor: "function",
		fromBytes: "function",
		isTorsionFree: "function",
		toBytes: "function",
		wrapPrivateKey: "boolean"
	});
	let { endo: n, Fp: r, a: i } = t;
	if (n) {
		if (!r.eql(i, r.ZERO)) throw Error("invalid endo: CURVE.a must be 0");
		if (typeof n != "object" || typeof n.beta != "bigint" || typeof n.splitScalar != "function") throw Error("invalid endo: expected \"beta\": bigint and \"splitScalar\": function");
	}
	return Object.freeze({ ...t });
}
var Kd = {
	Err: class extends Error {
		constructor(e = "") {
			super(e);
		}
	},
	_tlv: {
		encode: (e, t) => {
			let { Err: n } = Kd;
			if (e < 0 || e > 256) throw new n("tlv.encode: wrong tag");
			if (t.length & 1) throw new n("tlv.encode: unpadded data");
			let r = t.length / 2, i = Ol(r);
			if (i.length / 2 & 128) throw new n("tlv.encode: long form length too big");
			let a = r > 127 ? Ol(i.length / 2 | 128) : "";
			return Ol(e) + a + i + t;
		},
		decode(e, t) {
			let { Err: n } = Kd, r = 0;
			if (e < 0 || e > 256) throw new n("tlv.encode: wrong tag");
			if (t.length < 2 || t[r++] !== e) throw new n("tlv.decode: wrong tlv");
			let i = t[r++], a = !!(i & 128), o = 0;
			if (!a) o = i;
			else {
				let e = i & 127;
				if (!e) throw new n("tlv.decode(long): indefinite length not supported");
				if (e > 4) throw new n("tlv.decode(long): byte length is too big");
				let a = t.subarray(r, r + e);
				if (a.length !== e) throw new n("tlv.decode: length bytes not complete");
				if (a[0] === 0) throw new n("tlv.decode(long): zero leftmost byte");
				for (let e of a) o = o << 8 | e;
				if (r += e, o < 128) throw new n("tlv.decode(long): not minimal encoding");
			}
			let s = t.subarray(r, r + o);
			if (s.length !== o) throw new n("tlv.decode: wrong value length");
			return {
				v: s,
				l: t.subarray(r + o)
			};
		}
	},
	_int: {
		encode(e) {
			let { Err: t } = Kd;
			if (e < Jd) throw new t("integer: negative integers are not allowed");
			let n = Ol(e);
			if (Number.parseInt(n[0], 16) & 8 && (n = "00" + n), n.length & 1) throw new t("unexpected DER parsing assertion: unpadded hex");
			return n;
		},
		decode(e) {
			let { Err: t } = Kd;
			if (e[0] & 128) throw new t("invalid signature integer: negative");
			if (e[0] === 0 && !(e[1] & 128)) throw new t("invalid signature integer: unnecessary leading zero");
			return Il(e);
		}
	},
	toSig(e) {
		let { Err: t, _int: n, _tlv: r } = Kd, i = Bl("signature", e), { v: a, l: o } = r.decode(48, i);
		if (o.length) throw new t("invalid signature: left bytes after parsing");
		let { v: s, l: c } = r.decode(2, a), { v: l, l: u } = r.decode(2, c);
		if (u.length) throw new t("invalid signature: left bytes after parsing");
		return {
			r: n.decode(s),
			s: n.decode(l)
		};
	},
	hexFromSig(e) {
		let { _tlv: t, _int: n } = Kd, r = t.encode(2, n.encode(e.r)) + t.encode(2, n.encode(e.s));
		return t.encode(48, r);
	}
};
function qd(e, t) {
	return Ml(Rl(e, t));
}
var Jd = BigInt(0), Yd = BigInt(1), Xd = BigInt(3), Zd = BigInt(4);
function Qd(e) {
	let t = Gd(e), { Fp: n } = t, r = Ed(t.n, t.nBitLength), i = t.toBytes || ((e, t, r) => {
		let i = t.toAffine();
		return Vl(Uint8Array.from([4]), n.toBytes(i.x), n.toBytes(i.y));
	}), a = t.fromBytes || ((e) => {
		let t = e.subarray(1);
		return {
			x: n.fromBytes(t.subarray(0, n.BYTES)),
			y: n.fromBytes(t.subarray(n.BYTES, 2 * n.BYTES))
		};
	});
	function o(e) {
		let { a: r, b: i } = t, a = n.sqr(e), o = n.mul(a, e);
		return n.add(n.add(o, n.mul(e, r)), i);
	}
	function s(e, t) {
		let r = n.sqr(t), i = o(e);
		return n.eql(r, i);
	}
	if (!s(t.Gx, t.Gy)) throw Error("bad curve params: generator point");
	let c = n.mul(n.pow(t.a, Xd), Zd), l = n.mul(n.sqr(t.b), BigInt(27));
	if (n.is0(n.add(c, l))) throw Error("bad curve params: a or b");
	function u(e) {
		return Ul(e, Yd, t.n);
	}
	function d(e) {
		let { allowedPrivateKeyLengths: n, nByteLength: r, wrapPrivateKey: i, n: a } = t;
		if (n && typeof e != "bigint") {
			if (Tl(e) && (e = Ml(e)), typeof e != "string" || !n.includes(e.length)) throw Error("invalid private key");
			e = e.padStart(r * 2, "0");
		}
		let o;
		try {
			o = typeof e == "bigint" ? e : Il(Bl("private key", e, r));
		} catch {
			throw Error("invalid private key, expected hex or " + r + " bytes, got " + typeof e);
		}
		return i && (o = pd(o, a)), Wl("private key", o, Yd, a), o;
	}
	function f(e) {
		if (!(e instanceof h)) throw Error("ProjectivePoint expected");
	}
	let p = Ql((e, t) => {
		let { px: r, py: i, pz: a } = e;
		if (n.eql(a, n.ONE)) return {
			x: r,
			y: i
		};
		let o = e.is0();
		t ?? (t = o ? n.ONE : n.inv(a));
		let s = n.mul(r, t), c = n.mul(i, t), l = n.mul(a, t);
		if (o) return {
			x: n.ZERO,
			y: n.ZERO
		};
		if (!n.eql(l, n.ONE)) throw Error("invZ was invalid");
		return {
			x: s,
			y: c
		};
	}), m = Ql((e) => {
		if (e.is0()) {
			if (t.allowInfinityPoint && !n.is0(e.py)) return;
			throw Error("bad point: ZERO");
		}
		let { x: r, y: i } = e.toAffine();
		if (!n.isValid(r) || !n.isValid(i)) throw Error("bad point: x or y not FE");
		if (!s(r, i)) throw Error("bad point: equation left != right");
		if (!e.isTorsionFree()) throw Error("bad point: not in prime-order subgroup");
		return !0;
	});
	class h {
		constructor(e, t, r) {
			if (e == null || !n.isValid(e)) throw Error("x required");
			if (t == null || !n.isValid(t) || n.is0(t)) throw Error("y required");
			if (r == null || !n.isValid(r)) throw Error("z required");
			this.px = e, this.py = t, this.pz = r, Object.freeze(this);
		}
		static fromAffine(e) {
			let { x: t, y: r } = e || {};
			if (!e || !n.isValid(t) || !n.isValid(r)) throw Error("invalid affine point");
			if (e instanceof h) throw Error("projective point not allowed");
			let i = (e) => n.eql(e, n.ZERO);
			return i(t) && i(r) ? h.ZERO : new h(t, r, n.ONE);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		static normalizeZ(e) {
			let t = Cd(n, e.map((e) => e.pz));
			return e.map((e, n) => e.toAffine(t[n])).map(h.fromAffine);
		}
		static fromHex(e) {
			let t = h.fromAffine(a(Bl("pointHex", e)));
			return t.assertValidity(), t;
		}
		static fromPrivateKey(e) {
			return h.BASE.multiply(d(e));
		}
		static msm(e, t) {
			return Hd(h, r, e, t);
		}
		_setWindowSize(e) {
			v.setWindowSize(this, e);
		}
		assertValidity() {
			m(this);
		}
		hasEvenY() {
			let { y: e } = this.toAffine();
			if (n.isOdd) return !n.isOdd(e);
			throw Error("Field doesn't support isOdd");
		}
		equals(e) {
			f(e);
			let { px: t, py: r, pz: i } = this, { px: a, py: o, pz: s } = e, c = n.eql(n.mul(t, s), n.mul(a, i)), l = n.eql(n.mul(r, s), n.mul(o, i));
			return c && l;
		}
		negate() {
			return new h(this.px, n.neg(this.py), this.pz);
		}
		double() {
			let { a: e, b: r } = t, i = n.mul(r, Xd), { px: a, py: o, pz: s } = this, c = n.ZERO, l = n.ZERO, u = n.ZERO, d = n.mul(a, a), f = n.mul(o, o), p = n.mul(s, s), m = n.mul(a, o);
			return m = n.add(m, m), u = n.mul(a, s), u = n.add(u, u), c = n.mul(e, u), l = n.mul(i, p), l = n.add(c, l), c = n.sub(f, l), l = n.add(f, l), l = n.mul(c, l), c = n.mul(m, c), u = n.mul(i, u), p = n.mul(e, p), m = n.sub(d, p), m = n.mul(e, m), m = n.add(m, u), u = n.add(d, d), d = n.add(u, d), d = n.add(d, p), d = n.mul(d, m), l = n.add(l, d), p = n.mul(o, s), p = n.add(p, p), d = n.mul(p, m), c = n.sub(c, d), u = n.mul(p, f), u = n.add(u, u), u = n.add(u, u), new h(c, l, u);
		}
		add(e) {
			f(e);
			let { px: r, py: i, pz: a } = this, { px: o, py: s, pz: c } = e, l = n.ZERO, u = n.ZERO, d = n.ZERO, p = t.a, m = n.mul(t.b, Xd), g = n.mul(r, o), _ = n.mul(i, s), v = n.mul(a, c), y = n.add(r, i), b = n.add(o, s);
			y = n.mul(y, b), b = n.add(g, _), y = n.sub(y, b), b = n.add(r, a);
			let x = n.add(o, c);
			return b = n.mul(b, x), x = n.add(g, v), b = n.sub(b, x), x = n.add(i, a), l = n.add(s, c), x = n.mul(x, l), l = n.add(_, v), x = n.sub(x, l), d = n.mul(p, b), l = n.mul(m, v), d = n.add(l, d), l = n.sub(_, d), d = n.add(_, d), u = n.mul(l, d), _ = n.add(g, g), _ = n.add(_, g), v = n.mul(p, v), b = n.mul(m, b), _ = n.add(_, v), v = n.sub(g, v), v = n.mul(p, v), b = n.add(b, v), g = n.mul(_, b), u = n.add(u, g), g = n.mul(x, b), l = n.mul(y, l), l = n.sub(l, g), g = n.mul(y, _), d = n.mul(x, d), d = n.add(d, g), new h(l, u, d);
		}
		subtract(e) {
			return this.add(e.negate());
		}
		is0() {
			return this.equals(h.ZERO);
		}
		wNAF(e) {
			return v.wNAFCached(this, e, h.normalizeZ);
		}
		multiplyUnsafe(e) {
			let { endo: r, n: i } = t;
			Wl("scalar", e, Jd, i);
			let a = h.ZERO;
			if (e === Jd) return a;
			if (this.is0() || e === Yd) return this;
			if (!r || v.hasPrecomputes(this)) return v.wNAFCachedUnsafe(this, e, h.normalizeZ);
			let { k1neg: o, k1: s, k2neg: c, k2: l } = r.splitScalar(e), u = a, d = a, f = this;
			for (; s > Jd || l > Jd;) s & Yd && (u = u.add(f)), l & Yd && (d = d.add(f)), f = f.double(), s >>= Yd, l >>= Yd;
			return o && (u = u.negate()), c && (d = d.negate()), d = new h(n.mul(d.px, r.beta), d.py, d.pz), u.add(d);
		}
		multiply(e) {
			let { endo: r, n: i } = t;
			Wl("scalar", e, Yd, i);
			let a, o;
			if (r) {
				let { k1neg: t, k1: i, k2neg: s, k2: c } = r.splitScalar(e), { p: l, f: u } = this.wNAF(i), { p: d, f } = this.wNAF(c);
				l = v.constTimeNegate(t, l), d = v.constTimeNegate(s, d), d = new h(n.mul(d.px, r.beta), d.py, d.pz), a = l.add(d), o = u.add(f);
			} else {
				let { p: t, f: n } = this.wNAF(e);
				a = t, o = n;
			}
			return h.normalizeZ([a, o])[0];
		}
		multiplyAndAddUnsafe(e, t, n) {
			let r = h.BASE, i = (e, t) => t === Jd || t === Yd || !e.equals(r) ? e.multiplyUnsafe(t) : e.multiply(t), a = i(this, t).add(i(e, n));
			return a.is0() ? void 0 : a;
		}
		toAffine(e) {
			return p(this, e);
		}
		isTorsionFree() {
			let { h: e, isTorsionFree: n } = t;
			if (e === Yd) return !0;
			if (n) return n(h, this);
			throw Error("isTorsionFree() has not been declared for the elliptic curve");
		}
		clearCofactor() {
			let { h: e, clearCofactor: n } = t;
			return e === Yd ? this : n ? n(h, this) : this.multiplyUnsafe(t.h);
		}
		toRawBytes(e = !0) {
			return Dl("isCompressed", e), this.assertValidity(), i(h, this, e);
		}
		toHex(e = !0) {
			return Dl("isCompressed", e), Ml(this.toRawBytes(e));
		}
	}
	h.BASE = new h(t.Gx, t.Gy, n.ONE), h.ZERO = new h(n.ZERO, n.ONE, n.ZERO);
	let { endo: g, nBitLength: _ } = t, v = Vd(h, g ? Math.ceil(_ / 2) : _);
	return {
		CURVE: t,
		ProjectivePoint: h,
		normPrivateKeyToScalar: d,
		weierstrassEquation: o,
		isWithinCurveOrder: u
	};
}
function $d(e) {
	let t = Ud(e);
	return Zl(t, {
		hash: "hash",
		hmac: "function",
		randomBytes: "function"
	}, {
		bits2int: "function",
		bits2int_modN: "function",
		lowS: "boolean"
	}), Object.freeze({
		lowS: !0,
		...t
	});
}
function ef(e) {
	let t = $d(e), { Fp: n, n: r, nByteLength: i, nBitLength: a } = t, o = n.BYTES + 1, s = 2 * n.BYTES + 1;
	function c(e) {
		return pd(e, r);
	}
	function l(e) {
		return hd(e, r);
	}
	let { ProjectivePoint: u, normPrivateKeyToScalar: d, weierstrassEquation: f, isWithinCurveOrder: p } = Qd({
		...t,
		toBytes(e, t, r) {
			let i = t.toAffine(), a = n.toBytes(i.x), o = Vl;
			return Dl("isCompressed", r), r ? o(Uint8Array.from([t.hasEvenY() ? 2 : 3]), a) : o(Uint8Array.from([4]), a, n.toBytes(i.y));
		},
		fromBytes(e) {
			let t = e.length, r = e[0], i = e.subarray(1);
			if (t === o && (r === 2 || r === 3)) {
				let e = Il(i);
				if (!Ul(e, Yd, n.ORDER)) throw Error("Point is not on curve");
				let t = f(e), a;
				try {
					a = n.sqrt(t);
				} catch (e) {
					let t = e instanceof Error ? ": " + e.message : "";
					throw Error("Point is not on curve" + t);
				}
				let o = (a & Yd) === Yd;
				return (r & 1) == 1 !== o && (a = n.neg(a)), {
					x: e,
					y: a
				};
			}
			if (t === s && r === 4) return {
				x: n.fromBytes(i.subarray(0, n.BYTES)),
				y: n.fromBytes(i.subarray(n.BYTES, 2 * n.BYTES))
			};
			{
				let e = o, n = s;
				throw Error("invalid Point, expected length of " + e + ", or uncompressed " + n + ", got " + t);
			}
		}
	});
	function m(e) {
		return e > r >> Yd;
	}
	function h(e) {
		return m(e) ? c(-e) : e;
	}
	let g = (e, t, n) => Il(e.slice(t, n));
	class _ {
		constructor(e, t, n) {
			Wl("r", e, Yd, r), Wl("s", t, Yd, r), this.r = e, this.s = t, n != null && (this.recovery = n), Object.freeze(this);
		}
		static fromCompact(e) {
			let t = i;
			return e = Bl("compactSignature", e, t * 2), new _(g(e, 0, t), g(e, t, 2 * t));
		}
		static fromDER(e) {
			let { r: t, s: n } = Kd.toSig(Bl("DER", e));
			return new _(t, n);
		}
		assertValidity() {}
		addRecoveryBit(e) {
			return new _(this.r, this.s, e);
		}
		recoverPublicKey(e) {
			let { r, s: i, recovery: a } = this, o = C(Bl("msgHash", e));
			if (a == null || ![
				0,
				1,
				2,
				3
			].includes(a)) throw Error("recovery id invalid");
			let s = a === 2 || a === 3 ? r + t.n : r;
			if (s >= n.ORDER) throw Error("recovery id 2 or 3 invalid");
			let d = a & 1 ? "03" : "02", f = u.fromHex(d + qd(s, n.BYTES)), p = l(s), m = c(-o * p), h = c(i * p), g = u.BASE.multiplyAndAddUnsafe(f, m, h);
			if (!g) throw Error("point at infinify");
			return g.assertValidity(), g;
		}
		hasHighS() {
			return m(this.s);
		}
		normalizeS() {
			return this.hasHighS() ? new _(this.r, c(-this.s), this.recovery) : this;
		}
		toDERRawBytes() {
			return Fl(this.toDERHex());
		}
		toDERHex() {
			return Kd.hexFromSig(this);
		}
		toCompactRawBytes() {
			return Fl(this.toCompactHex());
		}
		toCompactHex() {
			let e = i;
			return qd(this.r, e) + qd(this.s, e);
		}
	}
	let v = {
		isValidPrivateKey(e) {
			try {
				return d(e), !0;
			} catch {
				return !1;
			}
		},
		normPrivateKeyToScalar: d,
		randomPrivateKey: () => {
			let e = Od(t.n);
			return kd(t.randomBytes(e), t.n);
		},
		precompute(e = 8, t = u.BASE) {
			return t._setWindowSize(e), t.multiply(BigInt(3)), t;
		}
	};
	function y(e, t = !0) {
		return u.fromPrivateKey(e).toRawBytes(t);
	}
	function b(e) {
		if (typeof e == "bigint") return !1;
		if (e instanceof u) return !0;
		let r = Bl("key", e).length, a = n.BYTES, o = a + 1, s = 2 * a + 1;
		if (!(t.allowedPrivateKeyLengths || i === o)) return r === o || r === s;
	}
	function x(e, t, n = !0) {
		if (b(e) === !0) throw Error("first arg must be private key");
		if (b(t) === !1) throw Error("second arg must be public key");
		return u.fromHex(t).multiply(d(e)).toRawBytes(n);
	}
	let S = t.bits2int || function(e) {
		if (e.length > 8192) throw Error("input is too large");
		let t = Il(e), n = e.length * 8 - a;
		return n > 0 ? t >> BigInt(n) : t;
	}, C = t.bits2int_modN || function(e) {
		return c(S(e));
	}, w = Kl(a);
	function T(e) {
		return Wl("num < 2^" + a, e, Jd, w), Rl(e, i);
	}
	function E(e, r, i = D) {
		if (["recovered", "canonical"].some((e) => e in i)) throw Error("sign() legacy options not supported");
		let { hash: a, randomBytes: o } = t, { lowS: s, prehash: f, extraEntropy: g } = i;
		s ?? (s = !0), e = Bl("msgHash", e), Wd(i), f && (e = Bl("prehashed msgHash", a(e)));
		let v = C(e), y = d(r), b = [T(y), T(v)];
		if (g != null && g !== !1) {
			let e = g === !0 ? o(n.BYTES) : g;
			b.push(Bl("extraEntropy", e));
		}
		let x = Vl(...b), w = v;
		function E(e) {
			let t = S(e);
			if (!p(t)) return;
			let n = l(t), r = u.BASE.multiply(t).toAffine(), i = c(r.x);
			if (i === Jd) return;
			let a = c(n * c(w + i * y));
			if (a === Jd) return;
			let o = (r.x === i ? 0 : 2) | Number(r.y & Yd), d = a;
			return s && m(a) && (d = h(a), o ^= 1), new _(i, d, o);
		}
		return {
			seed: x,
			k2sig: E
		};
	}
	let D = {
		lowS: t.lowS,
		prehash: !1
	}, O = {
		lowS: t.lowS,
		prehash: !1
	};
	function k(e, n, r = D) {
		let { seed: i, k2sig: a } = E(e, n, r), o = t;
		return Yl(o.hash.outputLen, o.nByteLength, o.hmac)(i, a);
	}
	u.BASE._setWindowSize(8);
	function A(e, n, r, i = O) {
		let a = e;
		n = Bl("msgHash", n), r = Bl("publicKey", r);
		let { lowS: o, prehash: s, format: d } = i;
		if (Wd(i), "strict" in i) throw Error("options.strict was renamed to lowS");
		if (d !== void 0 && d !== "compact" && d !== "der") throw Error("format must be compact or der");
		let f = typeof a == "string" || Tl(a), p = !f && !d && typeof a == "object" && !!a && typeof a.r == "bigint" && typeof a.s == "bigint";
		if (!f && !p) throw Error("invalid signature, expected Uint8Array, hex string or Signature instance");
		let m, h;
		try {
			if (p && (m = new _(a.r, a.s)), f) {
				try {
					d !== "compact" && (m = _.fromDER(a));
				} catch (e) {
					if (!(e instanceof Kd.Err)) throw e;
				}
				!m && d !== "der" && (m = _.fromCompact(a));
			}
			h = u.fromHex(r);
		} catch {
			return !1;
		}
		if (!m || o && m.hasHighS()) return !1;
		s && (n = t.hash(n));
		let { r: g, s: v } = m, y = C(n), b = l(v), x = c(y * b), S = c(g * b), w = u.BASE.multiplyAndAddUnsafe(h, x, S)?.toAffine();
		return w ? c(w.x) === g : !1;
	}
	return {
		CURVE: t,
		getPublicKey: y,
		getSharedSecret: x,
		sign: k,
		verify: A,
		ProjectivePoint: u,
		Signature: _,
		utils: v
	};
}
// node_modules/@walletconnect/utils/node_modules/ox/node_modules/@noble/curves/esm/_shortw_utils.js
function tf(e) {
	return {
		hash: e,
		hmac: (t, ...n) => ad(e, t, zc(...n)),
		randomBytes: Hc
	};
}
function nf(e, t) {
	let n = (t) => ef({
		...e,
		...tf(t)
	});
	return {
		...n(t),
		create: n
	};
}
// node_modules/@walletconnect/utils/node_modules/ox/node_modules/@noble/curves/esm/secp256k1.js
var rf = BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"), af = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"), of = BigInt(0), sf = BigInt(1), cf = BigInt(2), lf = (e, t) => (e + t / cf) / t;
function uf(e) {
	let t = rf, n = BigInt(3), r = BigInt(6), i = BigInt(11), a = BigInt(22), o = BigInt(23), s = BigInt(44), c = BigInt(88), l = e * e * e % t, u = l * l * e % t, d = md(md(md(u, n, t) * u % t, n, t) * u % t, cf, t) * l % t, f = md(d, i, t) * d % t, p = md(f, a, t) * f % t, m = md(p, s, t) * p % t, h = md(md(md(md(md(md(m, c, t) * m % t, s, t) * p % t, n, t) * u % t, o, t) * f % t, r, t) * l % t, cf, t);
	if (!df.eql(df.sqr(h), e)) throw Error("Cannot find square root");
	return h;
}
var df = Ed(rf, void 0, void 0, { sqrt: uf }), ff = nf({
	a: of,
	b: BigInt(7),
	Fp: df,
	n: af,
	Gx: BigInt("55066263022277343669578718895168534326250603453777594175500187360389116729240"),
	Gy: BigInt("32670510020758816978083085130507043184471273380659243275938904335757337482424"),
	h: BigInt(1),
	lowS: !0,
	endo: {
		beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
		splitScalar: (e) => {
			let t = af, n = BigInt("0x3086d221a7d46bcde86c90e49284eb15"), r = -sf * BigInt("0xe4437ed6010e88286f547fa90abfe4c3"), i = BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), a = n, o = BigInt("0x100000000000000000000000000000000"), s = lf(a * e, t), c = lf(-r * e, t), l = pd(e - s * n - c * i, t), u = pd(-s * r - c * a, t), d = l > o, f = u > o;
			if (d && (l = t - l), f && (u = t - u), l > o || u > o) throw Error("splitScalar: Endomorphism failed, k=" + e);
			return {
				k1neg: d,
				k1: l,
				k2neg: f,
				k2: u
			};
		}
	}
}, Sl);
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Signature.js
function pf(e) {
	if (e.length !== 130 && e.length !== 132) throw new hf({ signature: e });
	let t = BigInt(_u(e, 0, 32)), n = BigInt(_u(e, 32, 64)), r = (() => {
		let t = Number(`0x${e.slice(130)}`);
		if (!Number.isNaN(t)) try {
			return mf(t);
		} catch {
			throw new gf({ value: t });
		}
	})();
	return r === void 0 ? {
		r: t,
		s: n
	} : {
		r: t,
		s: n,
		yParity: r
	};
}
function mf(e) {
	if (e === 0 || e === 27) return 0;
	if (e === 1 || e === 28) return 1;
	if (e >= 35) return +(e % 2 == 0);
	throw new _f({ value: e });
}
var hf = class extends bc {
	constructor({ signature: e }) {
		super(`Value \`${e}\` is an invalid signature size.`, { metaMessages: ["Expected: 64 bytes or 65 bytes.", `Received ${vu(fu(e))} bytes.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidSerializedSizeError"
		});
	}
}, gf = class extends bc {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid y-parity value. Y-parity must be 0 or 1.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidYParityError"
		});
	}
}, _f = class extends bc {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid v value. v must be 27, 28 or >=35.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidVError"
		});
	}
};
// node_modules/@walletconnect/utils/node_modules/ox/_esm/core/Secp256k1.js
function vf(e) {
	return ed(yf(e));
}
function yf(e) {
	let { payload: t, signature: n } = e, { r, s: i, yParity: a } = n;
	return Vu(new ff.Signature(BigInt(r), BigInt(i)).addRecoveryBit(a).recoverPublicKey(fu(t).substring(2)));
}
// node_modules/@msgpack/msgpack/dist.esm/utils/utf8.mjs
function bf(e) {
	let t = e.length, n = 0, r = 0;
	for (; r < t;) {
		let i = e.charCodeAt(r++);
		if (!(i & 0xffffff80)) n++;
		else if (!(i & 0xfffff800)) n += 2;
		else {
			if (i >= 55296 && i <= 56319 && r < t) {
				let t = e.charCodeAt(r);
				(t & 64512) == 56320 && (++r, i = ((i & 1023) << 10) + (t & 1023) + 65536);
			}
			i & 0xffff0000 ? n += 4 : n += 3;
		}
	}
	return n;
}
function xf(e, t, n) {
	let r = e.length, i = n, a = 0;
	for (; a < r;) {
		let n = e.charCodeAt(a++);
		if (!(n & 0xffffff80)) t[i++] = n;
		else {
			if (!(n & 0xfffff800)) t[i++] = n >> 6 & 31 | 192;
			else {
				if (n >= 55296 && n <= 56319 && a < r) {
					let t = e.charCodeAt(a);
					(t & 64512) == 56320 && (++a, n = ((n & 1023) << 10) + (t & 1023) + 65536);
				}
				n & 0xffff0000 ? (t[i++] = n >> 18 & 7 | 240, t[i++] = n >> 12 & 63 | 128, t[i++] = n >> 6 & 63 | 128) : (t[i++] = n >> 12 & 15 | 224, t[i++] = n >> 6 & 63 | 128);
			}
			t[i++] = n & 63 | 128;
		}
	}
}
var Sf = new TextEncoder(), Cf = 50;
function wf(e, t, n) {
	Sf.encodeInto(e, t.subarray(n));
}
function Tf(e, t, n) {
	e.length > Cf ? wf(e, t, n) : xf(e, t, n);
}
var Ef = 4096;
function Df(e, t, n) {
	let r = t, i = r + n, a = [], o = "";
	for (; r < i;) {
		let t = e[r++];
		if (!(t & 128)) a.push(t);
		else if ((t & 224) == 192) {
			let n = e[r++] & 63;
			a.push((t & 31) << 6 | n);
		} else if ((t & 240) == 224) {
			let n = e[r++] & 63, i = e[r++] & 63;
			a.push((t & 31) << 12 | n << 6 | i);
		} else if ((t & 248) == 240) {
			let n = e[r++] & 63, i = e[r++] & 63, o = e[r++] & 63, s = (t & 7) << 18 | n << 12 | i << 6 | o;
			s > 65535 && (s -= 65536, a.push(s >>> 10 & 1023 | 55296), s = 56320 | s & 1023), a.push(s);
		} else a.push(t);
		a.length >= Ef && (o += String.fromCharCode(...a), a.length = 0);
	}
	return a.length > 0 && (o += String.fromCharCode(...a)), o;
}
var Of = new TextDecoder(), kf = 200;
function Af(e, t, n) {
	let r = e.subarray(t, t + n);
	return Of.decode(r);
}
function jf(e, t, n) {
	return n > kf ? Af(e, t, n) : Df(e, t, n);
}
// node_modules/@msgpack/msgpack/dist.esm/ExtData.mjs
var Mf = class {
	constructor(e, t) {
		x(this, "type", void 0), x(this, "data", void 0), this.type = e, this.data = t;
	}
}, Nf = class e extends Error {
	constructor(t) {
		super(t);
		let n = Object.create(e.prototype);
		Object.setPrototypeOf(this, n), Object.defineProperty(this, "name", {
			configurable: !0,
			enumerable: !1,
			value: e.name
		});
	}
};
function Pf(e, t, n) {
	let r = n / 4294967296, i = n;
	e.setUint32(t, r), e.setUint32(t + 4, i);
}
function Ff(e, t, n) {
	let r = Math.floor(n / 4294967296), i = n;
	e.setUint32(t, r), e.setUint32(t + 4, i);
}
function If(e, t) {
	let n = e.getInt32(t), r = e.getUint32(t + 4);
	return n * 4294967296 + r;
}
function Lf(e, t) {
	let n = e.getUint32(t), r = e.getUint32(t + 4);
	return n * 4294967296 + r;
}
var Rf = 0xffffffff, zf = 0x3ffffffff;
function Bf({ sec: e, nsec: t }) {
	if (e >= 0 && t >= 0 && e <= zf) {
		if (t === 0 && e <= Rf) {
			let t = /* @__PURE__ */ new Uint8Array(4);
			return new DataView(t.buffer).setUint32(0, e), t;
		}
		{
			let n = e / 4294967296, r = e | 0, i = /* @__PURE__ */ new Uint8Array(8), a = new DataView(i.buffer);
			return a.setUint32(0, t << 2 | n & 3), a.setUint32(4, r), i;
		}
	}
	{
		let n = /* @__PURE__ */ new Uint8Array(12), r = new DataView(n.buffer);
		return r.setUint32(0, t), Ff(r, 4, e), n;
	}
}
function Vf(e) {
	let t = e.getTime(), n = Math.floor(t / 1e3), r = (t - n * 1e3) * 1e6, i = Math.floor(r / 1e9);
	return {
		sec: n + i,
		nsec: r - i * 1e9
	};
}
function Hf(e) {
	return e instanceof Date ? Bf(Vf(e)) : null;
}
function Uf(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength);
	switch (e.byteLength) {
		case 4: return {
			sec: t.getUint32(0),
			nsec: 0
		};
		case 8: {
			let e = t.getUint32(0), n = t.getUint32(4);
			return {
				sec: (e & 3) * 4294967296 + n,
				nsec: e >>> 2
			};
		}
		case 12: return {
			sec: If(t, 4),
			nsec: t.getUint32(0)
		};
		default: throw new Nf(`Unrecognized data size for timestamp (expected 4, 8, or 12): ${e.length}`);
	}
}
function Wf(e) {
	let t = Uf(e);
	return /* @__PURE__ */ new Date(t.sec * 1e3 + t.nsec / 1e6);
}
var Gf = {
	type: -1,
	encode: Hf,
	decode: Wf
};
// node_modules/@msgpack/msgpack/dist.esm/ExtensionCodec.mjs
b();
var Kf, qf = class {
	constructor() {
		x(this, "__brand", void 0), x(this, "builtInEncoders", []), x(this, "builtInDecoders", []), x(this, "encoders", []), x(this, "decoders", []), this.register(Gf);
	}
	register({ type: e, encode: t, decode: n }) {
		if (e >= 0) this.encoders[e] = t, this.decoders[e] = n;
		else {
			let r = -1 - e;
			this.builtInEncoders[r] = t, this.builtInDecoders[r] = n;
		}
	}
	tryToEncode(e, t) {
		for (let n = 0; n < this.builtInEncoders.length; n++) {
			let r = this.builtInEncoders[n];
			if (r != null) {
				let i = r(e, t);
				if (i != null) return new Mf(-1 - n, i);
			}
		}
		for (let n = 0; n < this.encoders.length; n++) {
			let r = this.encoders[n];
			if (r != null) {
				let i = r(e, t);
				if (i != null) return new Mf(n, i);
			}
		}
		return e instanceof Mf ? e : null;
	}
	decode(e, t, n) {
		let r = t < 0 ? this.builtInDecoders[-1 - t] : this.decoders[t];
		return r ? r(e, t, n) : new Mf(t, e);
	}
};
Kf = qf, x(qf, "defaultCodec", new Kf());
// node_modules/@msgpack/msgpack/dist.esm/utils/typedArrays.mjs
function Jf(e) {
	return e instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && e instanceof SharedArrayBuffer;
}
function Yf(e) {
	return e instanceof Uint8Array ? e : ArrayBuffer.isView(e) ? new Uint8Array(e.buffer, e.byteOffset, e.byteLength) : Jf(e) ? new Uint8Array(e) : Uint8Array.from(e);
}
// node_modules/@msgpack/msgpack/dist.esm/Encoder.mjs
b();
var Xf = class e {
	constructor(e) {
		x(this, "extensionCodec", void 0), x(this, "context", void 0), x(this, "useBigInt64", void 0), x(this, "maxDepth", void 0), x(this, "initialBufferSize", void 0), x(this, "sortKeys", void 0), x(this, "forceFloat32", void 0), x(this, "ignoreUndefined", void 0), x(this, "forceIntegerToFloat", void 0), x(this, "pos", void 0), x(this, "view", void 0), x(this, "bytes", void 0), x(this, "entered", !1), this.extensionCodec = e?.extensionCodec ?? qf.defaultCodec, this.context = e?.context, this.useBigInt64 = e?.useBigInt64 ?? !1, this.maxDepth = e?.maxDepth ?? 100, this.initialBufferSize = e?.initialBufferSize ?? 2048, this.sortKeys = e?.sortKeys ?? !1, this.forceFloat32 = e?.forceFloat32 ?? !1, this.ignoreUndefined = e?.ignoreUndefined ?? !1, this.forceIntegerToFloat = e?.forceIntegerToFloat ?? !1, this.pos = 0, this.view = new DataView(new ArrayBuffer(this.initialBufferSize)), this.bytes = new Uint8Array(this.view.buffer);
	}
	clone() {
		return new e({
			extensionCodec: this.extensionCodec,
			context: this.context,
			useBigInt64: this.useBigInt64,
			maxDepth: this.maxDepth,
			initialBufferSize: this.initialBufferSize,
			sortKeys: this.sortKeys,
			forceFloat32: this.forceFloat32,
			ignoreUndefined: this.ignoreUndefined,
			forceIntegerToFloat: this.forceIntegerToFloat
		});
	}
	reinitializeState() {
		this.pos = 0;
	}
	encodeSharedRef(e) {
		if (this.entered) return this.clone().encodeSharedRef(e);
		try {
			return this.entered = !0, this.reinitializeState(), this.doEncode(e, 1), this.bytes.subarray(0, this.pos);
		} finally {
			this.entered = !1;
		}
	}
	encode(e) {
		if (this.entered) return this.clone().encode(e);
		try {
			return this.entered = !0, this.reinitializeState(), this.doEncode(e, 1), this.bytes.slice(0, this.pos);
		} finally {
			this.entered = !1;
		}
	}
	doEncode(e, t) {
		if (t > this.maxDepth) throw Error(`Too deep objects in depth ${t}`);
		e == null ? this.encodeNil() : typeof e == "boolean" ? this.encodeBoolean(e) : typeof e == "number" ? this.forceIntegerToFloat ? this.encodeNumberAsFloat(e) : this.encodeNumber(e) : typeof e == "string" ? this.encodeString(e) : this.useBigInt64 && typeof e == "bigint" ? this.encodeBigInt64(e) : this.encodeObject(e, t);
	}
	ensureBufferSizeToWrite(e) {
		let t = this.pos + e;
		this.view.byteLength < t && this.resizeBuffer(t * 2);
	}
	resizeBuffer(e) {
		let t = new ArrayBuffer(e), n = new Uint8Array(t), r = new DataView(t);
		n.set(this.bytes), this.view = r, this.bytes = n;
	}
	encodeNil() {
		this.writeU8(192);
	}
	encodeBoolean(e) {
		e === !1 ? this.writeU8(194) : this.writeU8(195);
	}
	encodeNumber(e) {
		!this.forceIntegerToFloat && Number.isSafeInteger(e) ? e >= 0 ? e < 128 ? this.writeU8(e) : e < 256 ? (this.writeU8(204), this.writeU8(e)) : e < 65536 ? (this.writeU8(205), this.writeU16(e)) : e < 4294967296 ? (this.writeU8(206), this.writeU32(e)) : this.useBigInt64 ? this.encodeNumberAsFloat(e) : (this.writeU8(207), this.writeU64(e)) : e >= -32 ? this.writeU8(224 | e + 32) : e >= -128 ? (this.writeU8(208), this.writeI8(e)) : e >= -32768 ? (this.writeU8(209), this.writeI16(e)) : e >= -0x80000000 ? (this.writeU8(210), this.writeI32(e)) : this.useBigInt64 ? this.encodeNumberAsFloat(e) : (this.writeU8(211), this.writeI64(e)) : this.encodeNumberAsFloat(e);
	}
	encodeNumberAsFloat(e) {
		this.forceFloat32 ? (this.writeU8(202), this.writeF32(e)) : (this.writeU8(203), this.writeF64(e));
	}
	encodeBigInt64(e) {
		e >= BigInt(0) ? (this.writeU8(207), this.writeBigUint64(e)) : (this.writeU8(211), this.writeBigInt64(e));
	}
	writeStringHeader(e) {
		if (e < 32) this.writeU8(160 + e);
		else if (e < 256) this.writeU8(217), this.writeU8(e);
		else if (e < 65536) this.writeU8(218), this.writeU16(e);
		else if (e < 4294967296) this.writeU8(219), this.writeU32(e);
		else throw Error(`Too long string: ${e} bytes in UTF-8`);
	}
	encodeString(e) {
		let t = bf(e);
		this.ensureBufferSizeToWrite(5 + t), this.writeStringHeader(t), Tf(e, this.bytes, this.pos), this.pos += t;
	}
	encodeObject(e, t) {
		let n = this.extensionCodec.tryToEncode(e, this.context);
		if (n != null) this.encodeExtension(n);
		else if (Array.isArray(e)) this.encodeArray(e, t);
		else if (ArrayBuffer.isView(e)) this.encodeBinary(e);
		else if (typeof e == "object") this.encodeMap(e, t);
		else throw Error(`Unrecognized object: ${Object.prototype.toString.apply(e)}`);
	}
	encodeBinary(e) {
		let t = e.byteLength;
		if (t < 256) this.writeU8(196), this.writeU8(t);
		else if (t < 65536) this.writeU8(197), this.writeU16(t);
		else if (t < 4294967296) this.writeU8(198), this.writeU32(t);
		else throw Error(`Too large binary: ${t}`);
		let n = Yf(e);
		this.writeU8a(n);
	}
	encodeArray(e, t) {
		let n = e.length;
		if (n < 16) this.writeU8(144 + n);
		else if (n < 65536) this.writeU8(220), this.writeU16(n);
		else if (n < 4294967296) this.writeU8(221), this.writeU32(n);
		else throw Error(`Too large array: ${n}`);
		for (let n of e) this.doEncode(n, t + 1);
	}
	countWithoutUndefined(e, t) {
		let n = 0;
		for (let r of t) e[r] !== void 0 && n++;
		return n;
	}
	encodeMap(e, t) {
		let n = Object.keys(e);
		this.sortKeys && n.sort();
		let r = this.ignoreUndefined ? this.countWithoutUndefined(e, n) : n.length;
		if (r < 16) this.writeU8(128 + r);
		else if (r < 65536) this.writeU8(222), this.writeU16(r);
		else if (r < 4294967296) this.writeU8(223), this.writeU32(r);
		else throw Error(`Too large map object: ${r}`);
		for (let r of n) {
			let n = e[r];
			this.ignoreUndefined && n === void 0 || (this.encodeString(r), this.doEncode(n, t + 1));
		}
	}
	encodeExtension(e) {
		if (typeof e.data == "function") {
			let t = e.data(this.pos + 6), n = t.length;
			if (n >= 4294967296) throw Error(`Too large extension object: ${n}`);
			this.writeU8(201), this.writeU32(n), this.writeI8(e.type), this.writeU8a(t);
			return;
		}
		let t = e.data.length;
		if (t === 1) this.writeU8(212);
		else if (t === 2) this.writeU8(213);
		else if (t === 4) this.writeU8(214);
		else if (t === 8) this.writeU8(215);
		else if (t === 16) this.writeU8(216);
		else if (t < 256) this.writeU8(199), this.writeU8(t);
		else if (t < 65536) this.writeU8(200), this.writeU16(t);
		else if (t < 4294967296) this.writeU8(201), this.writeU32(t);
		else throw Error(`Too large extension object: ${t}`);
		this.writeI8(e.type), this.writeU8a(e.data);
	}
	writeU8(e) {
		this.ensureBufferSizeToWrite(1), this.view.setUint8(this.pos, e), this.pos++;
	}
	writeU8a(e) {
		let t = e.length;
		this.ensureBufferSizeToWrite(t), this.bytes.set(e, this.pos), this.pos += t;
	}
	writeI8(e) {
		this.ensureBufferSizeToWrite(1), this.view.setInt8(this.pos, e), this.pos++;
	}
	writeU16(e) {
		this.ensureBufferSizeToWrite(2), this.view.setUint16(this.pos, e), this.pos += 2;
	}
	writeI16(e) {
		this.ensureBufferSizeToWrite(2), this.view.setInt16(this.pos, e), this.pos += 2;
	}
	writeU32(e) {
		this.ensureBufferSizeToWrite(4), this.view.setUint32(this.pos, e), this.pos += 4;
	}
	writeI32(e) {
		this.ensureBufferSizeToWrite(4), this.view.setInt32(this.pos, e), this.pos += 4;
	}
	writeF32(e) {
		this.ensureBufferSizeToWrite(4), this.view.setFloat32(this.pos, e), this.pos += 4;
	}
	writeF64(e) {
		this.ensureBufferSizeToWrite(8), this.view.setFloat64(this.pos, e), this.pos += 8;
	}
	writeU64(e) {
		this.ensureBufferSizeToWrite(8), Pf(this.view, this.pos, e), this.pos += 8;
	}
	writeI64(e) {
		this.ensureBufferSizeToWrite(8), Ff(this.view, this.pos, e), this.pos += 8;
	}
	writeBigUint64(e) {
		this.ensureBufferSizeToWrite(8), this.view.setBigUint64(this.pos, e), this.pos += 8;
	}
	writeBigInt64(e) {
		this.ensureBufferSizeToWrite(8), this.view.setBigInt64(this.pos, e), this.pos += 8;
	}
};
// node_modules/@msgpack/msgpack/dist.esm/encode.mjs
function Zf(e, t) {
	return new Xf(t).encodeSharedRef(e);
}
// node_modules/@msgpack/msgpack/dist.esm/utils/prettyByte.mjs
function Qf(e) {
	return `${e < 0 ? "-" : ""}0x${Math.abs(e).toString(16).padStart(2, "0")}`;
}
// node_modules/@msgpack/msgpack/dist.esm/CachedKeyDecoder.mjs
b();
var $f = 16, ep = 16, tp = class {
	constructor(e = $f, t = ep) {
		x(this, "hit", 0), x(this, "miss", 0), x(this, "caches", void 0), x(this, "maxKeyLength", void 0), x(this, "maxLengthPerKey", void 0), this.maxKeyLength = e, this.maxLengthPerKey = t, this.caches = [];
		for (let e = 0; e < this.maxKeyLength; e++) this.caches.push([]);
	}
	canBeCached(e) {
		return e > 0 && e <= this.maxKeyLength;
	}
	find(e, t, n) {
		let r = this.caches[n - 1];
		e: for (let i of r) {
			let r = i.bytes;
			for (let i = 0; i < n; i++) if (r[i] !== e[t + i]) continue e;
			return i.str;
		}
		return null;
	}
	store(e, t) {
		let n = this.caches[e.length - 1], r = {
			bytes: e,
			str: t
		};
		n.length >= this.maxLengthPerKey ? n[Math.random() * n.length | 0] = r : n.push(r);
	}
	decode(e, t, n) {
		let r = this.find(e, t, n);
		if (r != null) return this.hit++, r;
		this.miss++;
		let i = Df(e, t, n), a = Uint8Array.prototype.slice.call(e, t, t + n);
		return this.store(a, i), i;
	}
};
// node_modules/@msgpack/msgpack/dist.esm/Decoder.mjs
b();
var np = "array", rp = "map_key", ip = "map_value", ap = (e) => {
	if (typeof e == "string" || typeof e == "number") return e;
	throw new Nf("The type of key must be string or number but " + typeof e);
}, op = class {
	constructor() {
		x(this, "stack", []), x(this, "stackHeadPosition", -1);
	}
	get length() {
		return this.stackHeadPosition + 1;
	}
	top() {
		return this.stack[this.stackHeadPosition];
	}
	pushArrayState(e) {
		let t = this.getUninitializedStateFromPool();
		t.type = np, t.position = 0, t.size = e, t.array = Array(e);
	}
	pushMapState(e) {
		let t = this.getUninitializedStateFromPool();
		t.type = rp, t.readCount = 0, t.size = e, t.map = {};
	}
	getUninitializedStateFromPool() {
		return this.stackHeadPosition++, this.stackHeadPosition === this.stack.length && this.stack.push({
			type: void 0,
			size: 0,
			array: void 0,
			position: 0,
			readCount: 0,
			map: void 0,
			key: null
		}), this.stack[this.stackHeadPosition];
	}
	release(e) {
		if (this.stack[this.stackHeadPosition] !== e) throw Error("Invalid stack state. Released state is not on top of the stack.");
		if (e.type === np) {
			let t = e;
			t.size = 0, t.array = void 0, t.position = 0, t.type = void 0;
		}
		if (e.type === rp || e.type === ip) {
			let t = e;
			t.size = 0, t.map = void 0, t.readCount = 0, t.type = void 0;
		}
		this.stackHeadPosition--;
	}
	reset() {
		this.stack.length = 0, this.stackHeadPosition = -1;
	}
}, sp = -1, cp = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(0)), lp = new Uint8Array(cp.buffer);
try {
	cp.getInt8(0);
} catch (e) {
	if (!(e instanceof RangeError)) throw Error("This module is not supported in the current JavaScript engine because DataView does not throw RangeError on out-of-bounds access");
}
var up = /* @__PURE__ */ RangeError("Insufficient data"), dp = new tp(), fp = class e {
	constructor(e) {
		x(this, "extensionCodec", void 0), x(this, "context", void 0), x(this, "useBigInt64", void 0), x(this, "rawStrings", void 0), x(this, "maxStrLength", void 0), x(this, "maxBinLength", void 0), x(this, "maxArrayLength", void 0), x(this, "maxMapLength", void 0), x(this, "maxExtLength", void 0), x(this, "keyDecoder", void 0), x(this, "mapKeyConverter", void 0), x(this, "totalPos", 0), x(this, "pos", 0), x(this, "view", cp), x(this, "bytes", lp), x(this, "headByte", sp), x(this, "stack", new op()), x(this, "entered", !1), this.extensionCodec = e?.extensionCodec ?? qf.defaultCodec, this.context = e?.context, this.useBigInt64 = e?.useBigInt64 ?? !1, this.rawStrings = e?.rawStrings ?? !1, this.maxStrLength = e?.maxStrLength ?? 0xffffffff, this.maxBinLength = e?.maxBinLength ?? 0xffffffff, this.maxArrayLength = e?.maxArrayLength ?? 0xffffffff, this.maxMapLength = e?.maxMapLength ?? 0xffffffff, this.maxExtLength = e?.maxExtLength ?? 0xffffffff, this.keyDecoder = e?.keyDecoder === void 0 ? dp : e.keyDecoder, this.mapKeyConverter = e?.mapKeyConverter ?? ap;
	}
	clone() {
		return new e({
			extensionCodec: this.extensionCodec,
			context: this.context,
			useBigInt64: this.useBigInt64,
			rawStrings: this.rawStrings,
			maxStrLength: this.maxStrLength,
			maxBinLength: this.maxBinLength,
			maxArrayLength: this.maxArrayLength,
			maxMapLength: this.maxMapLength,
			maxExtLength: this.maxExtLength,
			keyDecoder: this.keyDecoder
		});
	}
	reinitializeState() {
		this.totalPos = 0, this.headByte = sp, this.stack.reset();
	}
	setBuffer(e) {
		let t = Yf(e);
		this.bytes = t, this.view = new DataView(t.buffer, t.byteOffset, t.byteLength), this.pos = 0;
	}
	appendBuffer(e) {
		if (this.headByte === sp && !this.hasRemaining(1)) this.setBuffer(e);
		else {
			let t = this.bytes.subarray(this.pos), n = Yf(e), r = new Uint8Array(t.length + n.length);
			r.set(t), r.set(n, t.length), this.setBuffer(r);
		}
	}
	hasRemaining(e) {
		return this.view.byteLength - this.pos >= e;
	}
	createExtraByteError(e) {
		let { view: t, pos: n } = this;
		return /* @__PURE__ */ RangeError(`Extra ${t.byteLength - n} of ${t.byteLength} byte(s) found at buffer[${e}]`);
	}
	decode(e) {
		if (this.entered) return this.clone().decode(e);
		try {
			this.entered = !0, this.reinitializeState(), this.setBuffer(e);
			let t = this.doDecodeSync();
			if (this.hasRemaining(1)) throw this.createExtraByteError(this.pos);
			return t;
		} finally {
			this.entered = !1;
		}
	}
	*decodeMulti(e) {
		if (this.entered) yield* this.clone().decodeMulti(e);
		else try {
			for (this.entered = !0, this.reinitializeState(), this.setBuffer(e); this.hasRemaining(1);) yield this.doDecodeSync();
		} finally {
			this.entered = !1;
		}
	}
	async decodeAsync(e) {
		if (this.entered) return this.clone().decodeAsync(e);
		try {
			this.entered = !0;
			let t = !1, n;
			for await (let r of e) {
				if (t) throw this.entered = !1, this.createExtraByteError(this.totalPos);
				this.appendBuffer(r);
				try {
					n = this.doDecodeSync(), t = !0;
				} catch (e) {
					if (!(e instanceof RangeError)) throw e;
				}
				this.totalPos += this.pos;
			}
			if (t) {
				if (this.hasRemaining(1)) throw this.createExtraByteError(this.totalPos);
				return n;
			}
			let { headByte: r, pos: i, totalPos: a } = this;
			throw RangeError(`Insufficient data in parsing ${Qf(r)} at ${a} (${i} in the current buffer)`);
		} finally {
			this.entered = !1;
		}
	}
	decodeArrayStream(e) {
		return this.decodeMultiAsync(e, !0);
	}
	decodeStream(e) {
		return this.decodeMultiAsync(e, !1);
	}
	async *decodeMultiAsync(e, t) {
		if (this.entered) yield* this.clone().decodeMultiAsync(e, t);
		else try {
			this.entered = !0;
			let n = t, r = -1;
			for await (let i of e) {
				if (t && r === 0) throw this.createExtraByteError(this.totalPos);
				this.appendBuffer(i), n && (r = this.readArraySize(), n = !1, this.complete());
				try {
					for (; yield this.doDecodeSync(), --r !== 0;);
				} catch (e) {
					if (!(e instanceof RangeError)) throw e;
				}
				this.totalPos += this.pos;
			}
		} finally {
			this.entered = !1;
		}
	}
	doDecodeSync() {
		e: for (;;) {
			let e = this.readHeadByte(), t;
			if (e >= 224) t = e - 256;
			else if (e < 192) {
				if (e < 128) t = e;
				else if (e < 144) {
					let n = e - 128;
					if (n !== 0) {
						this.pushMapState(n), this.complete();
						continue;
					}
					t = {};
				} else if (e < 160) {
					let n = e - 144;
					if (n !== 0) {
						this.pushArrayState(n), this.complete();
						continue;
					}
					t = [];
				} else {
					let n = e - 160;
					t = this.decodeString(n, 0);
				}
			} else if (e === 192) t = null;
			else if (e === 194) t = !1;
			else if (e === 195) t = !0;
			else if (e === 202) t = this.readF32();
			else if (e === 203) t = this.readF64();
			else if (e === 204) t = this.readU8();
			else if (e === 205) t = this.readU16();
			else if (e === 206) t = this.readU32();
			else if (e === 207) t = this.useBigInt64 ? this.readU64AsBigInt() : this.readU64();
			else if (e === 208) t = this.readI8();
			else if (e === 209) t = this.readI16();
			else if (e === 210) t = this.readI32();
			else if (e === 211) t = this.useBigInt64 ? this.readI64AsBigInt() : this.readI64();
			else if (e === 217) {
				let e = this.lookU8();
				t = this.decodeString(e, 1);
			} else if (e === 218) {
				let e = this.lookU16();
				t = this.decodeString(e, 2);
			} else if (e === 219) {
				let e = this.lookU32();
				t = this.decodeString(e, 4);
			} else if (e === 220) {
				let e = this.readU16();
				if (e !== 0) {
					this.pushArrayState(e), this.complete();
					continue;
				}
				t = [];
			} else if (e === 221) {
				let e = this.readU32();
				if (e !== 0) {
					this.pushArrayState(e), this.complete();
					continue;
				}
				t = [];
			} else if (e === 222) {
				let e = this.readU16();
				if (e !== 0) {
					this.pushMapState(e), this.complete();
					continue;
				}
				t = {};
			} else if (e === 223) {
				let e = this.readU32();
				if (e !== 0) {
					this.pushMapState(e), this.complete();
					continue;
				}
				t = {};
			} else if (e === 196) {
				let e = this.lookU8();
				t = this.decodeBinary(e, 1);
			} else if (e === 197) {
				let e = this.lookU16();
				t = this.decodeBinary(e, 2);
			} else if (e === 198) {
				let e = this.lookU32();
				t = this.decodeBinary(e, 4);
			} else if (e === 212) t = this.decodeExtension(1, 0);
			else if (e === 213) t = this.decodeExtension(2, 0);
			else if (e === 214) t = this.decodeExtension(4, 0);
			else if (e === 215) t = this.decodeExtension(8, 0);
			else if (e === 216) t = this.decodeExtension(16, 0);
			else if (e === 199) {
				let e = this.lookU8();
				t = this.decodeExtension(e, 1);
			} else if (e === 200) {
				let e = this.lookU16();
				t = this.decodeExtension(e, 2);
			} else if (e === 201) {
				let e = this.lookU32();
				t = this.decodeExtension(e, 4);
			} else throw new Nf(`Unrecognized type byte: ${Qf(e)}`);
			this.complete();
			let n = this.stack;
			for (; n.length > 0;) {
				let e = n.top();
				if (e.type === np) {
					if (e.array[e.position] = t, e.position++, e.position === e.size) t = e.array, n.release(e);
					else continue e;
				} else if (e.type === rp) {
					if (t === "__proto__") throw new Nf("The key __proto__ is not allowed");
					e.key = this.mapKeyConverter(t), e.type = ip;
					continue e;
				} else if (e.map[e.key] = t, e.readCount++, e.readCount === e.size) t = e.map, n.release(e);
				else {
					e.key = null, e.type = rp;
					continue e;
				}
			}
			return t;
		}
	}
	readHeadByte() {
		return this.headByte === sp && (this.headByte = this.readU8()), this.headByte;
	}
	complete() {
		this.headByte = sp;
	}
	readArraySize() {
		let e = this.readHeadByte();
		switch (e) {
			case 220: return this.readU16();
			case 221: return this.readU32();
			default:
				if (e < 160) return e - 144;
				throw new Nf(`Unrecognized array type byte: ${Qf(e)}`);
		}
	}
	pushMapState(e) {
		if (e > this.maxMapLength) throw new Nf(`Max length exceeded: map length (${e}) > maxMapLengthLength (${this.maxMapLength})`);
		this.stack.pushMapState(e);
	}
	pushArrayState(e) {
		if (e > this.maxArrayLength) throw new Nf(`Max length exceeded: array length (${e}) > maxArrayLength (${this.maxArrayLength})`);
		this.stack.pushArrayState(e);
	}
	decodeString(e, t) {
		return !this.rawStrings || this.stateIsMapKey() ? this.decodeUtf8String(e, t) : this.decodeBinary(e, t);
	}
	decodeUtf8String(e, t) {
		if (e > this.maxStrLength) throw new Nf(`Max length exceeded: UTF-8 byte length (${e}) > maxStrLength (${this.maxStrLength})`);
		if (this.bytes.byteLength < this.pos + t + e) throw up;
		let n = this.pos + t, r;
		return r = this.stateIsMapKey() && this.keyDecoder?.canBeCached(e) ? this.keyDecoder.decode(this.bytes, n, e) : jf(this.bytes, n, e), this.pos += t + e, r;
	}
	stateIsMapKey() {
		return this.stack.length > 0 && this.stack.top().type === rp;
	}
	decodeBinary(e, t) {
		if (e > this.maxBinLength) throw new Nf(`Max length exceeded: bin length (${e}) > maxBinLength (${this.maxBinLength})`);
		if (!this.hasRemaining(e + t)) throw up;
		let n = this.pos + t, r = this.bytes.subarray(n, n + e);
		return this.pos += t + e, r;
	}
	decodeExtension(e, t) {
		if (e > this.maxExtLength) throw new Nf(`Max length exceeded: ext length (${e}) > maxExtLength (${this.maxExtLength})`);
		let n = this.view.getInt8(this.pos + t), r = this.decodeBinary(e, t + 1);
		return this.extensionCodec.decode(r, n, this.context);
	}
	lookU8() {
		return this.view.getUint8(this.pos);
	}
	lookU16() {
		return this.view.getUint16(this.pos);
	}
	lookU32() {
		return this.view.getUint32(this.pos);
	}
	readU8() {
		let e = this.view.getUint8(this.pos);
		return this.pos++, e;
	}
	readI8() {
		let e = this.view.getInt8(this.pos);
		return this.pos++, e;
	}
	readU16() {
		let e = this.view.getUint16(this.pos);
		return this.pos += 2, e;
	}
	readI16() {
		let e = this.view.getInt16(this.pos);
		return this.pos += 2, e;
	}
	readU32() {
		let e = this.view.getUint32(this.pos);
		return this.pos += 4, e;
	}
	readI32() {
		let e = this.view.getInt32(this.pos);
		return this.pos += 4, e;
	}
	readU64() {
		let e = Lf(this.view, this.pos);
		return this.pos += 8, e;
	}
	readI64() {
		let e = If(this.view, this.pos);
		return this.pos += 8, e;
	}
	readU64AsBigInt() {
		let e = this.view.getBigUint64(this.pos);
		return this.pos += 8, e;
	}
	readI64AsBigInt() {
		let e = this.view.getBigInt64(this.pos);
		return this.pos += 8, e;
	}
	readF32() {
		let e = this.view.getFloat32(this.pos);
		return this.pos += 4, e;
	}
	readF64() {
		let e = this.view.getFloat64(this.pos);
		return this.pos += 8, e;
	}
};
// node_modules/@msgpack/msgpack/dist.esm/decode.mjs
function pp(e, t) {
	return new fp(t).decode(e);
}
// node_modules/uint8arrays/esm/src/util/as-uint8array.js
var mp = gc(), hp = _c();
function gp(e) {
	return globalThis.Buffer == null ? e : new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
}
// node_modules/uint8arrays/esm/src/alloc.js
function _p(e = 0) {
	return globalThis.Buffer != null && globalThis.Buffer.allocUnsafe != null ? gp(globalThis.Buffer.allocUnsafe(e)) : new Uint8Array(e);
}
// node_modules/uint8arrays/esm/src/concat.js
function vp(e, t) {
	t || (t = e.reduce((e, t) => e + t.length, 0));
	let n = _p(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return gp(n);
}
// node_modules/multiformats/esm/vendor/base-x.js
function yp(e, t) {
	if (e.length >= 255) throw TypeError("Alphabet too long");
	for (var n = /* @__PURE__ */ new Uint8Array(256), r = 0; r < n.length; r++) n[r] = 255;
	for (var i = 0; i < e.length; i++) {
		var a = e.charAt(i), o = a.charCodeAt(0);
		if (n[o] !== 255) throw TypeError(a + " is ambiguous");
		n[o] = i;
	}
	var s = e.length, c = e.charAt(0), l = Math.log(s) / Math.log(256), u = Math.log(256) / Math.log(s);
	function d(t) {
		if (t instanceof Uint8Array || (ArrayBuffer.isView(t) ? t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Array.isArray(t) && (t = Uint8Array.from(t))), !(t instanceof Uint8Array)) throw TypeError("Expected Uint8Array");
		if (t.length === 0) return "";
		for (var n = 0, r = 0, i = 0, a = t.length; i !== a && t[i] === 0;) i++, n++;
		for (var o = (a - i) * u + 1 >>> 0, l = new Uint8Array(o); i !== a;) {
			for (var d = t[i], f = 0, p = o - 1; (d !== 0 || f < r) && p !== -1; p--, f++) d += 256 * l[p] >>> 0, l[p] = d % s >>> 0, d = d / s >>> 0;
			if (d !== 0) throw Error("Non-zero carry");
			r = f, i++;
		}
		for (var m = o - r; m !== o && l[m] === 0;) m++;
		for (var h = c.repeat(n); m < o; ++m) h += e.charAt(l[m]);
		return h;
	}
	function f(e) {
		if (typeof e != "string") throw TypeError("Expected String");
		if (e.length === 0) return /* @__PURE__ */ new Uint8Array();
		var t = 0;
		if (e[t] !== " ") {
			for (var r = 0, i = 0; e[t] === c;) r++, t++;
			for (var a = (e.length - t) * l + 1 >>> 0, o = new Uint8Array(a); e[t];) {
				var u = n[e.charCodeAt(t)];
				if (u === 255) return;
				for (var d = 0, f = a - 1; (u !== 0 || d < i) && f !== -1; f--, d++) u += s * o[f] >>> 0, o[f] = u % 256 >>> 0, u = u / 256 >>> 0;
				if (u !== 0) throw Error("Non-zero carry");
				i = d, t++;
			}
			if (e[t] !== " ") {
				for (var p = a - i; p !== a && o[p] === 0;) p++;
				for (var m = new Uint8Array(r + (a - p)), h = r; p !== a;) m[h++] = o[p++];
				return m;
			}
		}
	}
	function p(e) {
		var n = f(e);
		if (n) return n;
		throw Error(`Non-${t} character`);
	}
	return {
		encode: d,
		decodeUnsafe: f,
		decode: p
	};
}
var bp = yp, xp = (e) => {
	if (e instanceof Uint8Array && e.constructor.name === "Uint8Array") return e;
	if (e instanceof ArrayBuffer) return new Uint8Array(e);
	if (ArrayBuffer.isView(e)) return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
	throw Error("Unknown type, must be binary type");
}, Sp = (e) => new TextEncoder().encode(e), Cp = (e) => new TextDecoder().decode(e), wp = class {
	constructor(e, t, n) {
		this.name = e, this.prefix = t, this.baseEncode = n;
	}
	encode(e) {
		if (e instanceof Uint8Array) return `${this.prefix}${this.baseEncode(e)}`;
		throw Error("Unknown type, must be binary type");
	}
}, Tp = class {
	constructor(e, t, n) {
		if (this.name = e, this.prefix = t, t.codePointAt(0) === void 0) throw Error("Invalid prefix character");
		this.prefixCodePoint = t.codePointAt(0), this.baseDecode = n;
	}
	decode(e) {
		if (typeof e == "string") {
			if (e.codePointAt(0) !== this.prefixCodePoint) throw Error(`Unable to decode multibase string ${JSON.stringify(e)}, ${this.name} decoder only supports inputs prefixed with ${this.prefix}`);
			return this.baseDecode(e.slice(this.prefix.length));
		}
		throw Error("Can only multibase decode strings");
	}
	or(e) {
		return Dp(this, e);
	}
}, Ep = class {
	constructor(e) {
		this.decoders = e;
	}
	or(e) {
		return Dp(this, e);
	}
	decode(e) {
		let t = e[0], n = this.decoders[t];
		if (n) return n.decode(e);
		throw RangeError(`Unable to decode multibase string ${JSON.stringify(e)}, only inputs prefixed with ${Object.keys(this.decoders)} are supported`);
	}
}, Dp = (e, t) => new Ep({
	...e.decoders || { [e.prefix]: e },
	...t.decoders || { [t.prefix]: t }
}), Op = class {
	constructor(e, t, n, r) {
		this.name = e, this.prefix = t, this.baseEncode = n, this.baseDecode = r, this.encoder = new wp(e, t, n), this.decoder = new Tp(e, t, r);
	}
	encode(e) {
		return this.encoder.encode(e);
	}
	decode(e) {
		return this.decoder.decode(e);
	}
}, kp = ({ name: e, prefix: t, encode: n, decode: r }) => new Op(e, t, n, r), Ap = ({ prefix: e, name: t, alphabet: n }) => {
	let { encode: r, decode: i } = bp(n, t);
	return kp({
		prefix: e,
		name: t,
		encode: r,
		decode: (e) => xp(i(e))
	});
}, jp = (e, t, n, r) => {
	let i = {};
	for (let e = 0; e < t.length; ++e) i[t[e]] = e;
	let a = e.length;
	for (; e[a - 1] === "=";) --a;
	let o = new Uint8Array(a * n / 8 | 0), s = 0, c = 0, l = 0;
	for (let t = 0; t < a; ++t) {
		let a = i[e[t]];
		if (a === void 0) throw SyntaxError(`Non-${r} character`);
		c = c << n | a, s += n, s >= 8 && (s -= 8, o[l++] = 255 & c >> s);
	}
	if (s >= n || 255 & c << 8 - s) throw SyntaxError("Unexpected end of data");
	return o;
}, Mp = (e, t, n) => {
	let r = t[t.length - 1] === "=", i = (1 << n) - 1, a = "", o = 0, s = 0;
	for (let r = 0; r < e.length; ++r) for (s = s << 8 | e[r], o += 8; o > n;) o -= n, a += t[i & s >> o];
	if (o && (a += t[i & s << n - o]), r) for (; a.length * n & 7;) a += "=";
	return a;
}, Np = ({ name: e, prefix: t, bitsPerChar: n, alphabet: r }) => kp({
	prefix: t,
	name: e,
	encode(e) {
		return Mp(e, r, n);
	},
	decode(t) {
		return jp(t, r, n, e);
	}
}), Pp = /* @__PURE__ */ i({ identity: () => Fp }), Fp = kp({
	prefix: "\0",
	name: "identity",
	encode: (e) => Cp(e),
	decode: (e) => Sp(e)
}), Ip = /* @__PURE__ */ i({ base2: () => Lp }), Lp = Np({
	prefix: "0",
	name: "base2",
	alphabet: "01",
	bitsPerChar: 1
}), Rp = /* @__PURE__ */ i({ base8: () => zp }), zp = Np({
	prefix: "7",
	name: "base8",
	alphabet: "01234567",
	bitsPerChar: 3
}), Bp = /* @__PURE__ */ i({ base10: () => Vp }), Vp = Ap({
	prefix: "9",
	name: "base10",
	alphabet: "0123456789"
}), Hp = /* @__PURE__ */ i({
	base16: () => Up,
	base16upper: () => Wp
}), Up = Np({
	prefix: "f",
	name: "base16",
	alphabet: "0123456789abcdef",
	bitsPerChar: 4
}), Wp = Np({
	prefix: "F",
	name: "base16upper",
	alphabet: "0123456789ABCDEF",
	bitsPerChar: 4
}), Gp = /* @__PURE__ */ i({
	base32: () => Kp,
	base32hex: () => Xp,
	base32hexpad: () => Qp,
	base32hexpadupper: () => $p,
	base32hexupper: () => Zp,
	base32pad: () => Jp,
	base32padupper: () => Yp,
	base32upper: () => qp,
	base32z: () => em
}), Kp = Np({
	prefix: "b",
	name: "base32",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567",
	bitsPerChar: 5
}), qp = Np({
	prefix: "B",
	name: "base32upper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
	bitsPerChar: 5
}), Jp = Np({
	prefix: "c",
	name: "base32pad",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567=",
	bitsPerChar: 5
}), Yp = Np({
	prefix: "C",
	name: "base32padupper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567=",
	bitsPerChar: 5
}), Xp = Np({
	prefix: "v",
	name: "base32hex",
	alphabet: "0123456789abcdefghijklmnopqrstuv",
	bitsPerChar: 5
}), Zp = Np({
	prefix: "V",
	name: "base32hexupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV",
	bitsPerChar: 5
}), Qp = Np({
	prefix: "t",
	name: "base32hexpad",
	alphabet: "0123456789abcdefghijklmnopqrstuv=",
	bitsPerChar: 5
}), $p = Np({
	prefix: "T",
	name: "base32hexpadupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV=",
	bitsPerChar: 5
}), em = Np({
	prefix: "h",
	name: "base32z",
	alphabet: "ybndrfg8ejkmcpqxot1uwisza345h769",
	bitsPerChar: 5
}), tm = /* @__PURE__ */ i({
	base36: () => nm,
	base36upper: () => rm
}), nm = Ap({
	prefix: "k",
	name: "base36",
	alphabet: "0123456789abcdefghijklmnopqrstuvwxyz"
}), rm = Ap({
	prefix: "K",
	name: "base36upper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
}), im = /* @__PURE__ */ i({
	base58btc: () => am,
	base58flickr: () => om
}), am = Ap({
	name: "base58btc",
	prefix: "z",
	alphabet: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
}), om = Ap({
	name: "base58flickr",
	prefix: "Z",
	alphabet: "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
}), sm = /* @__PURE__ */ i({
	base64: () => cm,
	base64pad: () => lm,
	base64url: () => um,
	base64urlpad: () => dm
}), cm = Np({
	prefix: "m",
	name: "base64",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
	bitsPerChar: 6
}), lm = Np({
	prefix: "M",
	name: "base64pad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
	bitsPerChar: 6
}), um = Np({
	prefix: "u",
	name: "base64url",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
	bitsPerChar: 6
}), dm = Np({
	prefix: "U",
	name: "base64urlpad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=",
	bitsPerChar: 6
}), fm = /* @__PURE__ */ i({ base256emoji: () => vm }), pm = Array.from("🚀🪐☄🛰🌌🌑🌒🌓🌔🌕🌖🌗🌘🌍🌏🌎🐉☀💻🖥💾💿😂❤😍🤣😊🙏💕😭😘👍😅👏😁🔥🥰💔💖💙😢🤔😆🙄💪😉☺👌🤗💜😔😎😇🌹🤦🎉💞✌✨🤷😱😌🌸🙌😋💗💚😏💛🙂💓🤩😄😀🖤😃💯🙈👇🎶😒🤭❣😜💋👀😪😑💥🙋😞😩😡🤪👊🥳😥🤤👉💃😳✋😚😝😴🌟😬🙃🍀🌷😻😓⭐✅🥺🌈😈🤘💦✔😣🏃💐☹🎊💘😠☝😕🌺🎂🌻😐🖕💝🙊😹🗣💫💀👑🎵🤞😛🔴😤🌼😫⚽🤙☕🏆🤫👈😮🙆🍻🍃🐶💁😲🌿🧡🎁⚡🌞🎈❌✊👋😰🤨😶🤝🚶💰🍓💢🤟🙁🚨💨🤬✈🎀🍺🤓😙💟🌱😖👶🥴▶➡❓💎💸⬇😨🌚🦋😷🕺⚠🙅😟😵👎🤲🤠🤧📌🔵💅🧐🐾🍒😗🤑🌊🤯🐷☎💧😯💆👆🎤🙇🍑❄🌴💣🐸💌📍🥀🤢👅💡💩👐📸👻🤐🤮🎼🥵🚩🍎🍊👼💍📣🥂"), mm = pm.reduce((e, t, n) => (e[n] = t, e), []), hm = pm.reduce((e, t, n) => (e[t.codePointAt(0)] = n, e), []);
function gm(e) {
	return e.reduce((e, t) => (e += mm[t], e), "");
}
function _m(e) {
	let t = [];
	for (let n of e) {
		let e = hm[n.codePointAt(0)];
		if (e === void 0) throw Error(`Non-base256emoji character: ${n}`);
		t.push(e);
	}
	return new Uint8Array(t);
}
var vm = kp({
	prefix: "🚀",
	name: "base256emoji",
	encode: gm,
	decode: _m
}), ym = Cm, bm = 128, xm = -128, Sm = 2 ** 31;
function Cm(e, t, n) {
	t = t || [], n = n || 0;
	for (var r = n; e >= Sm;) t[n++] = e & 255 | bm, e /= 128;
	for (; e & xm;) t[n++] = e & 255 | bm, e >>>= 7;
	return t[n] = e | 0, Cm.bytes = n - r + 1, t;
}
var wm = Dm, Tm = 128, Em = 127;
function Dm(e, t) {
	var n = 0, t = t || 0, r = 0, i = t, a, o = e.length;
	do {
		if (i >= o) throw Dm.bytes = 0, RangeError("Could not decode varint");
		a = e[i++], n += r < 28 ? (a & Em) << r : (a & Em) * 2 ** r, r += 7;
	} while (a >= Tm);
	return Dm.bytes = i - t, n;
}
var Om = 128, km = 2 ** 14, Am = 2 ** 21, jm = 2 ** 28, Mm = 2 ** 35, Nm = 2 ** 42, Pm = 2 ** 49, Fm = 2 ** 56, Im = 2 ** 63, Lm = {
	encode: ym,
	decode: wm,
	encodingLength: function(e) {
		return e < Om ? 1 : e < km ? 2 : e < Am ? 3 : e < jm ? 4 : e < Mm ? 5 : e < Nm ? 6 : e < Pm ? 7 : e < Fm ? 8 : e < Im ? 9 : 10;
	}
}, Rm = (e, t, n = 0) => (Lm.encode(e, t, n), t), zm = (e) => Lm.encodingLength(e), Bm = (e, t) => {
	let n = t.byteLength, r = zm(e), i = r + zm(n), a = new Uint8Array(i + n);
	return Rm(e, a, 0), Rm(n, a, r), a.set(t, i), new Vm(e, n, t, a);
}, Vm = class {
	constructor(e, t, n, r) {
		this.code = e, this.size = t, this.digest = n, this.bytes = r;
	}
}, Hm = ({ name: e, code: t, encode: n }) => new Um(e, t, n), Um = class {
	constructor(e, t, n) {
		this.name = e, this.code = t, this.encode = n;
	}
	digest(e) {
		if (e instanceof Uint8Array) {
			let t = this.encode(e);
			return t instanceof Uint8Array ? Bm(this.code, t) : t.then((e) => Bm(this.code, e));
		}
		throw Error("Unknown type, must be binary type");
	}
}, Wm = /* @__PURE__ */ i({
	sha256: () => Km,
	sha512: () => qm
}), Gm = (e) => async (t) => new Uint8Array(await crypto.subtle.digest(e, t)), Km = Hm({
	name: "sha2-256",
	code: 18,
	encode: Gm("SHA-256")
}), qm = Hm({
	name: "sha2-512",
	code: 19,
	encode: Gm("SHA-512")
}), Jm = /* @__PURE__ */ i({ identity: () => Qm }), Ym = 0, Xm = "identity", Zm = xp, Qm = {
	code: Ym,
	name: Xm,
	encode: Zm,
	digest: (e) => Bm(Ym, Zm(e))
};
new TextEncoder(), new TextDecoder();
// node_modules/multiformats/esm/src/basics.js
var $m = {
	...Pp,
	...Ip,
	...Rp,
	...Bp,
	...Hp,
	...Gp,
	...tm,
	...im,
	...sm,
	...fm
};
({
	...Wm,
	...Jm
});
// node_modules/uint8arrays/esm/src/util/bases.js
function eh(e, t, n, r) {
	return {
		name: e,
		prefix: t,
		encoder: {
			name: e,
			prefix: t,
			encode: n
		},
		decoder: { decode: r }
	};
}
var th = eh("utf8", "u", (e) => "u" + new TextDecoder("utf8").decode(e), (e) => new TextEncoder().encode(e.substring(1))), nh = eh("ascii", "a", (e) => {
	let t = "a";
	for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
	return t;
}, (e) => {
	e = e.substring(1);
	let t = _p(e.length);
	for (let n = 0; n < e.length; n++) t[n] = e.charCodeAt(n);
	return t;
}), rh = {
	utf8: th,
	"utf-8": th,
	hex: $m.base16,
	latin1: nh,
	ascii: nh,
	binary: nh,
	...$m
};
// node_modules/uint8arrays/esm/src/from-string.js
function ih(e, t = "utf8") {
	let n = rh[t];
	if (!n) throw Error(`Unsupported encoding "${t}"`);
	return (t === "utf8" || t === "utf-8") && globalThis.Buffer != null && globalThis.Buffer.from != null ? gp(globalThis.Buffer.from(e, "utf-8")) : n.decoder.decode(`${n.prefix}${e}`);
}
// node_modules/uint8arrays/esm/src/to-string.js
function ah(e, t = "utf8") {
	let n = rh[t];
	if (!n) throw Error(`Unsupported encoding "${t}"`);
	return (t === "utf8" || t === "utf-8") && globalThis.Buffer != null && globalThis.Buffer.from != null ? globalThis.Buffer.from(e.buffer, e.byteOffset, e.byteLength).toString("utf8") : n.encoder.encode(e).substring(1);
}
// node_modules/@walletconnect/relay-api/dist/index.es.js
var oh = {
	waku: {
		publish: "waku_publish",
		batchPublish: "waku_batchPublish",
		subscribe: "waku_subscribe",
		batchSubscribe: "waku_batchSubscribe",
		subscription: "waku_subscription",
		unsubscribe: "waku_unsubscribe",
		batchUnsubscribe: "waku_batchUnsubscribe",
		batchFetchMessages: "waku_batchFetchMessages"
	},
	irn: {
		publish: "irn_publish",
		batchPublish: "irn_batchPublish",
		subscribe: "irn_subscribe",
		batchSubscribe: "irn_batchSubscribe",
		subscription: "irn_subscription",
		unsubscribe: "irn_unsubscribe",
		batchUnsubscribe: "irn_batchUnsubscribe",
		batchFetchMessages: "irn_batchFetchMessages"
	},
	iridium: {
		publish: "iridium_publish",
		batchPublish: "iridium_batchPublish",
		subscribe: "iridium_subscribe",
		batchSubscribe: "iridium_batchSubscribe",
		subscription: "iridium_subscription",
		unsubscribe: "iridium_unsubscribe",
		batchUnsubscribe: "iridium_batchUnsubscribe",
		batchFetchMessages: "iridium_batchFetchMessages"
	}
}, sh = /* @__PURE__ */ a(((e, t) => {
	function n(e) {
		let t;
		if (e instanceof Uint8Array) t = e;
		else if (typeof e == "string") t = new TextEncoder().encode(e);
		else throw Error("Input must be an string, Buffer or Uint8Array");
		return t;
	}
	function r(e) {
		return Array.prototype.map.call(e, function(e) {
			return (e < 16 ? "0" : "") + e.toString(16);
		}).join("");
	}
	function i(e) {
		return (4294967296 + e).toString(16).substring(1);
	}
	function a(e, t, n) {
		let r = "\n" + e + " = ";
		for (let a = 0; a < t.length; a += 2) {
			if (n === 32) r += i(t[a]).toUpperCase(), r += " ", r += i(t[a + 1]).toUpperCase();
			else if (n === 64) r += i(t[a + 1]).toUpperCase(), r += i(t[a]).toUpperCase();
			else throw Error("Invalid size " + n);
			a % 6 == 4 ? r += "\n" + Array(e.length + 4).join(" ") : a < t.length - 2 && (r += " ");
		}
		console.log(r);
	}
	function o(e, t, n) {
		let r = (/* @__PURE__ */ new Date()).getTime(), i = new Uint8Array(t);
		for (let e = 0; e < t; e++) i[e] = e % 256;
		let a = (/* @__PURE__ */ new Date()).getTime();
		console.log("Generated random input in " + (a - r) + "ms"), r = a;
		for (let a = 0; a < n; a++) {
			let n = e(i), a = (/* @__PURE__ */ new Date()).getTime(), o = a - r;
			r = a, console.log("Hashed in " + o + "ms: " + n.substring(0, 20) + "..."), console.log(Math.round(t / (1 << 20) / (o / 1e3) * 100) / 100 + " MB PER SECOND");
		}
	}
	t.exports = {
		normalizeInput: n,
		toHex: r,
		debugPrint: a,
		testSpeed: o
	};
})), ch = /* @__PURE__ */ a(((e, t) => {
	var n = sh();
	function r(e, t, n) {
		let r = e[t] + e[n], i = e[t + 1] + e[n + 1];
		r >= 4294967296 && i++, e[t] = r, e[t + 1] = i;
	}
	function i(e, t, n, r) {
		let i = e[t] + n;
		n < 0 && (i += 4294967296);
		let a = e[t + 1] + r;
		i >= 4294967296 && a++, e[t] = i, e[t + 1] = a;
	}
	function a(e, t) {
		return e[t] ^ e[t + 1] << 8 ^ e[t + 2] << 16 ^ e[t + 3] << 24;
	}
	function o(e, t, n, a, o, s) {
		let c = u[o], d = u[o + 1], f = u[s], p = u[s + 1];
		r(l, e, t), i(l, e, c, d);
		let m = l[a] ^ l[e], h = l[a + 1] ^ l[e + 1];
		l[a] = h, l[a + 1] = m, r(l, n, a), m = l[t] ^ l[n], h = l[t + 1] ^ l[n + 1], l[t] = m >>> 24 ^ h << 8, l[t + 1] = h >>> 24 ^ m << 8, r(l, e, t), i(l, e, f, p), m = l[a] ^ l[e], h = l[a + 1] ^ l[e + 1], l[a] = m >>> 16 ^ h << 16, l[a + 1] = h >>> 16 ^ m << 16, r(l, n, a), m = l[t] ^ l[n], h = l[t + 1] ^ l[n + 1], l[t] = h >>> 31 ^ m << 1, l[t + 1] = m >>> 31 ^ h << 1;
	}
	var s = new Uint32Array([
		0xf3bcc908,
		0x6a09e667,
		0x84caa73b,
		0xbb67ae85,
		0xfe94f82b,
		0x3c6ef372,
		0x5f1d36f1,
		0xa54ff53a,
		0xade682d1,
		0x510e527f,
		725511199,
		0x9b05688c,
		0xfb41bd6b,
		528734635,
		327033209,
		0x5be0cd19
	]), c = new Uint8Array([
		0,
		1,
		2,
		3,
		4,
		5,
		6,
		7,
		8,
		9,
		10,
		11,
		12,
		13,
		14,
		15,
		14,
		10,
		4,
		8,
		9,
		15,
		13,
		6,
		1,
		12,
		0,
		2,
		11,
		7,
		5,
		3,
		11,
		8,
		12,
		0,
		5,
		2,
		15,
		13,
		10,
		14,
		3,
		6,
		7,
		1,
		9,
		4,
		7,
		9,
		3,
		1,
		13,
		12,
		11,
		14,
		2,
		6,
		5,
		10,
		4,
		0,
		15,
		8,
		9,
		0,
		5,
		7,
		2,
		4,
		10,
		15,
		14,
		1,
		11,
		12,
		6,
		8,
		3,
		13,
		2,
		12,
		6,
		10,
		0,
		11,
		8,
		3,
		4,
		13,
		7,
		5,
		15,
		14,
		1,
		9,
		12,
		5,
		1,
		15,
		14,
		13,
		4,
		10,
		0,
		7,
		6,
		3,
		9,
		2,
		8,
		11,
		13,
		11,
		7,
		14,
		12,
		1,
		3,
		9,
		5,
		0,
		15,
		4,
		8,
		6,
		2,
		10,
		6,
		15,
		14,
		9,
		11,
		3,
		0,
		8,
		12,
		2,
		13,
		7,
		1,
		4,
		10,
		5,
		10,
		2,
		8,
		4,
		7,
		6,
		1,
		5,
		15,
		11,
		9,
		14,
		3,
		12,
		13,
		0,
		0,
		1,
		2,
		3,
		4,
		5,
		6,
		7,
		8,
		9,
		10,
		11,
		12,
		13,
		14,
		15,
		14,
		10,
		4,
		8,
		9,
		15,
		13,
		6,
		1,
		12,
		0,
		2,
		11,
		7,
		5,
		3
	].map(function(e) {
		return e * 2;
	})), l = /* @__PURE__ */ new Uint32Array(32), u = /* @__PURE__ */ new Uint32Array(32);
	function d(e, t) {
		let n = 0;
		for (n = 0; n < 16; n++) l[n] = e.h[n], l[n + 16] = s[n];
		for (l[24] ^= e.t, l[25] ^= e.t / 4294967296, t && (l[28] = ~l[28], l[29] = ~l[29]), n = 0; n < 32; n++) u[n] = a(e.b, 4 * n);
		for (n = 0; n < 12; n++) o(0, 8, 16, 24, c[n * 16 + 0], c[n * 16 + 1]), o(2, 10, 18, 26, c[n * 16 + 2], c[n * 16 + 3]), o(4, 12, 20, 28, c[n * 16 + 4], c[n * 16 + 5]), o(6, 14, 22, 30, c[n * 16 + 6], c[n * 16 + 7]), o(0, 10, 20, 30, c[n * 16 + 8], c[n * 16 + 9]), o(2, 12, 22, 24, c[n * 16 + 10], c[n * 16 + 11]), o(4, 14, 16, 26, c[n * 16 + 12], c[n * 16 + 13]), o(6, 8, 18, 28, c[n * 16 + 14], c[n * 16 + 15]);
		for (n = 0; n < 16; n++) e.h[n] = e.h[n] ^ l[n] ^ l[n + 16];
	}
	var f = new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0
	]);
	function p(e, t, n, r) {
		if (e === 0 || e > 64) throw Error("Illegal output length, expected 0 < length <= 64");
		if (t && t.length > 64) throw Error("Illegal key, expected Uint8Array with 0 < length <= 64");
		if (n && n.length !== 16) throw Error("Illegal salt, expected Uint8Array with length is 16");
		if (r && r.length !== 16) throw Error("Illegal personal, expected Uint8Array with length is 16");
		let i = {
			b: /* @__PURE__ */ new Uint8Array(128),
			h: /* @__PURE__ */ new Uint32Array(16),
			t: 0,
			c: 0,
			outlen: e
		};
		f.fill(0), f[0] = e, t && (f[1] = t.length), f[2] = 1, f[3] = 1, n && f.set(n, 32), r && f.set(r, 48);
		for (let e = 0; e < 16; e++) i.h[e] = s[e] ^ a(f, e * 4);
		return t && (m(i, t), i.c = 128), i;
	}
	function m(e, t) {
		for (let n = 0; n < t.length; n++) e.c === 128 && (e.t += e.c, d(e, !1), e.c = 0), e.b[e.c++] = t[n];
	}
	function h(e) {
		for (e.t += e.c; e.c < 128;) e.b[e.c++] = 0;
		d(e, !0);
		let t = new Uint8Array(e.outlen);
		for (let n = 0; n < e.outlen; n++) t[n] = e.h[n >> 2] >> 8 * (n & 3);
		return t;
	}
	function g(e, t, r, i, a) {
		r = r || 64, e = n.normalizeInput(e), i && (i = n.normalizeInput(i)), a && (a = n.normalizeInput(a));
		let o = p(r, t, i, a);
		return m(o, e), h(o);
	}
	function _(e, t, r, i, a) {
		let o = g(e, t, r, i, a);
		return n.toHex(o);
	}
	t.exports = {
		blake2b: g,
		blake2bHex: _,
		blake2bInit: p,
		blake2bUpdate: m,
		blake2bFinal: h
	};
})), lh = /* @__PURE__ */ a(((e, t) => {
	var n = sh();
	function r(e, t) {
		return e[t] ^ e[t + 1] << 8 ^ e[t + 2] << 16 ^ e[t + 3] << 24;
	}
	function i(e, t, n, r, i, o) {
		c[e] = c[e] + c[t] + i, c[r] = a(c[r] ^ c[e], 16), c[n] = c[n] + c[r], c[t] = a(c[t] ^ c[n], 12), c[e] = c[e] + c[t] + o, c[r] = a(c[r] ^ c[e], 8), c[n] = c[n] + c[r], c[t] = a(c[t] ^ c[n], 7);
	}
	function a(e, t) {
		return e >>> t ^ e << 32 - t;
	}
	var o = new Uint32Array([
		0x6a09e667,
		0xbb67ae85,
		0x3c6ef372,
		0xa54ff53a,
		0x510e527f,
		0x9b05688c,
		528734635,
		0x5be0cd19
	]), s = new Uint8Array([
		0,
		1,
		2,
		3,
		4,
		5,
		6,
		7,
		8,
		9,
		10,
		11,
		12,
		13,
		14,
		15,
		14,
		10,
		4,
		8,
		9,
		15,
		13,
		6,
		1,
		12,
		0,
		2,
		11,
		7,
		5,
		3,
		11,
		8,
		12,
		0,
		5,
		2,
		15,
		13,
		10,
		14,
		3,
		6,
		7,
		1,
		9,
		4,
		7,
		9,
		3,
		1,
		13,
		12,
		11,
		14,
		2,
		6,
		5,
		10,
		4,
		0,
		15,
		8,
		9,
		0,
		5,
		7,
		2,
		4,
		10,
		15,
		14,
		1,
		11,
		12,
		6,
		8,
		3,
		13,
		2,
		12,
		6,
		10,
		0,
		11,
		8,
		3,
		4,
		13,
		7,
		5,
		15,
		14,
		1,
		9,
		12,
		5,
		1,
		15,
		14,
		13,
		4,
		10,
		0,
		7,
		6,
		3,
		9,
		2,
		8,
		11,
		13,
		11,
		7,
		14,
		12,
		1,
		3,
		9,
		5,
		0,
		15,
		4,
		8,
		6,
		2,
		10,
		6,
		15,
		14,
		9,
		11,
		3,
		0,
		8,
		12,
		2,
		13,
		7,
		1,
		4,
		10,
		5,
		10,
		2,
		8,
		4,
		7,
		6,
		1,
		5,
		15,
		11,
		9,
		14,
		3,
		12,
		13,
		0
	]), c = /* @__PURE__ */ new Uint32Array(16), l = /* @__PURE__ */ new Uint32Array(16);
	function u(e, t) {
		let n = 0;
		for (n = 0; n < 8; n++) c[n] = e.h[n], c[n + 8] = o[n];
		for (c[12] ^= e.t, c[13] ^= e.t / 4294967296, t && (c[14] = ~c[14]), n = 0; n < 16; n++) l[n] = r(e.b, 4 * n);
		for (n = 0; n < 10; n++) i(0, 4, 8, 12, l[s[n * 16 + 0]], l[s[n * 16 + 1]]), i(1, 5, 9, 13, l[s[n * 16 + 2]], l[s[n * 16 + 3]]), i(2, 6, 10, 14, l[s[n * 16 + 4]], l[s[n * 16 + 5]]), i(3, 7, 11, 15, l[s[n * 16 + 6]], l[s[n * 16 + 7]]), i(0, 5, 10, 15, l[s[n * 16 + 8]], l[s[n * 16 + 9]]), i(1, 6, 11, 12, l[s[n * 16 + 10]], l[s[n * 16 + 11]]), i(2, 7, 8, 13, l[s[n * 16 + 12]], l[s[n * 16 + 13]]), i(3, 4, 9, 14, l[s[n * 16 + 14]], l[s[n * 16 + 15]]);
		for (n = 0; n < 8; n++) e.h[n] ^= c[n] ^ c[n + 8];
	}
	function d(e, t) {
		if (!(e > 0 && e <= 32)) throw Error("Incorrect output length, should be in [1, 32]");
		let n = t ? t.length : 0;
		if (t && !(n > 0 && n <= 32)) throw Error("Incorrect key length, should be in [1, 32]");
		let r = {
			h: new Uint32Array(o),
			b: /* @__PURE__ */ new Uint8Array(64),
			c: 0,
			t: 0,
			outlen: e
		};
		return r.h[0] ^= 16842752 ^ n << 8 ^ e, n > 0 && (f(r, t), r.c = 64), r;
	}
	function f(e, t) {
		for (let n = 0; n < t.length; n++) e.c === 64 && (e.t += e.c, u(e, !1), e.c = 0), e.b[e.c++] = t[n];
	}
	function p(e) {
		for (e.t += e.c; e.c < 64;) e.b[e.c++] = 0;
		u(e, !0);
		let t = new Uint8Array(e.outlen);
		for (let n = 0; n < e.outlen; n++) t[n] = e.h[n >> 2] >> 8 * (n & 3) & 255;
		return t;
	}
	function m(e, t, r) {
		r = r || 32, e = n.normalizeInput(e);
		let i = d(r, t);
		return f(i, e), p(i);
	}
	function h(e, t, r) {
		let i = m(e, t, r);
		return n.toHex(i);
	}
	t.exports = {
		blake2s: m,
		blake2sHex: h,
		blake2sInit: d,
		blake2sUpdate: f,
		blake2sFinal: p
	};
})), uh = (/* @__PURE__ */ a(((e, t) => {
	var n = ch(), r = lh();
	t.exports = {
		blake2b: n.blake2b,
		blake2bHex: n.blake2bHex,
		blake2bInit: n.blake2bInit,
		blake2bUpdate: n.blake2bUpdate,
		blake2bFinal: n.blake2bFinal,
		blake2s: r.blake2s,
		blake2sHex: r.blake2sHex,
		blake2sInit: r.blake2sInit,
		blake2sUpdate: r.blake2sUpdate,
		blake2sFinal: r.blake2sFinal
	};
})))(), dh = ":";
function fh(e) {
	let [t, n] = e.split(dh);
	return {
		namespace: t,
		reference: n
	};
}
function ph(e, t) {
	return e.includes(":") ? [e] : t.chains || [];
}
var mh = {
	INVALID_METHOD: {
		message: "Invalid method.",
		code: 1001
	},
	INVALID_EVENT: {
		message: "Invalid event.",
		code: 1002
	},
	INVALID_UPDATE_REQUEST: {
		message: "Invalid update request.",
		code: 1003
	},
	INVALID_EXTEND_REQUEST: {
		message: "Invalid extend request.",
		code: 1004
	},
	INVALID_SESSION_SETTLE_REQUEST: {
		message: "Invalid session settle request.",
		code: 1005
	},
	UNAUTHORIZED_METHOD: {
		message: "Unauthorized method.",
		code: 3001
	},
	UNAUTHORIZED_EVENT: {
		message: "Unauthorized event.",
		code: 3002
	},
	UNAUTHORIZED_UPDATE_REQUEST: {
		message: "Unauthorized update request.",
		code: 3003
	},
	UNAUTHORIZED_EXTEND_REQUEST: {
		message: "Unauthorized extend request.",
		code: 3004
	},
	USER_REJECTED: {
		message: "User rejected.",
		code: 5e3
	},
	USER_REJECTED_CHAINS: {
		message: "User rejected chains.",
		code: 5001
	},
	USER_REJECTED_METHODS: {
		message: "User rejected methods.",
		code: 5002
	},
	USER_REJECTED_EVENTS: {
		message: "User rejected events.",
		code: 5003
	},
	UNSUPPORTED_CHAINS: {
		message: "Unsupported chains.",
		code: 5100
	},
	UNSUPPORTED_METHODS: {
		message: "Unsupported methods.",
		code: 5101
	},
	UNSUPPORTED_EVENTS: {
		message: "Unsupported events.",
		code: 5102
	},
	UNSUPPORTED_ACCOUNTS: {
		message: "Unsupported accounts.",
		code: 5103
	},
	UNSUPPORTED_NAMESPACE_KEY: {
		message: "Unsupported namespace key.",
		code: 5104
	},
	USER_DISCONNECTED: {
		message: "User disconnected.",
		code: 6e3
	},
	SESSION_SETTLEMENT_FAILED: {
		message: "Session settlement failed.",
		code: 7e3
	},
	WC_METHOD_UNSUPPORTED: {
		message: "Unsupported wc_ method.",
		code: 10001
	}
}, hh = {
	NOT_INITIALIZED: {
		message: "Not initialized.",
		code: 1
	},
	NO_MATCHING_KEY: {
		message: "No matching key.",
		code: 2
	},
	RESTORE_WILL_OVERRIDE: {
		message: "Restore will override.",
		code: 3
	},
	RESUBSCRIBED: {
		message: "Resubscribed.",
		code: 4
	},
	MISSING_OR_INVALID: {
		message: "Missing or invalid.",
		code: 5
	},
	EXPIRED: {
		message: "Expired.",
		code: 6
	},
	UNKNOWN_TYPE: {
		message: "Unknown type.",
		code: 7
	},
	MISMATCHED_TOPIC: {
		message: "Mismatched topic.",
		code: 8
	},
	NON_CONFORMING_NAMESPACES: {
		message: "Non conforming namespaces.",
		code: 9
	}
};
function V(e, t) {
	let { message: n, code: r } = hh[e];
	return {
		message: t ? `${n} ${t}` : n,
		code: r
	};
}
function H(e, t) {
	let { message: n, code: r } = mh[e];
	return {
		message: t ? `${n} ${t}` : n,
		code: r
	};
}
var gh = Object.defineProperty, _h = Object.defineProperties, vh = Object.getOwnPropertyDescriptors, yh = Object.getOwnPropertySymbols, bh = Object.prototype.hasOwnProperty, xh = Object.prototype.propertyIsEnumerable, Sh = (e, t, n) => t in e ? gh(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Ch = (e, t) => {
	for (var n in t || (t = {})) bh.call(t, n) && Sh(e, n, t[n]);
	if (yh) for (var n of yh(t)) xh.call(t, n) && Sh(e, n, t[n]);
	return e;
}, wh = (e, t) => _h(e, vh(t)), Th = (e, t, n) => Sh(e, typeof t == "symbol" ? t : t + "", n), Eh = {
	reactNative: "react-native",
	node: "node",
	browser: "browser",
	unknown: "unknown"
};
function Dh() {
	return typeof process < "u" && typeof process.versions < "u" && typeof process.versions.node < "u";
}
function Oh() {
	return !(0, mp.getDocument)() && !!(0, mp.getNavigator)() && navigator.product === "ReactNative";
}
function kh() {
	return Oh() && typeof global < "u" && typeof (global == null ? void 0 : global.Platform) < "u" && (global == null ? void 0 : global.Platform.OS) === "android";
}
function Ah() {
	return Oh() && typeof global < "u" && typeof (global == null ? void 0 : global.Platform) < "u" && (global == null ? void 0 : global.Platform.OS) === "ios";
}
function jh() {
	return !Dh() && !!(0, mp.getNavigator)() && !!(0, mp.getDocument)();
}
function Mh() {
	return Oh() ? Eh.reactNative : Dh() ? Eh.node : jh() ? Eh.browser : Eh.unknown;
}
function Nh() {
	try {
		return Oh() && typeof global < "u" && typeof (global == null ? void 0 : global.Application) < "u" ? global.Application?.applicationId : void 0;
	} catch {
		return;
	}
}
function Ph(e, t) {
	let n = new URLSearchParams(e);
	return Object.entries(t).sort(([e], [t]) => e.localeCompare(t)).forEach(([e, t]) => {
		t != null && n.set(e, String(t));
	}), n.toString();
}
function Fh(e) {
	var t, n;
	let r = Ih();
	try {
		return e != null && e.url && r.url && new URL(e.url).host !== new URL(r.url).host && (console.warn(`The configured WalletConnect 'metadata.url':${e.url} differs from the actual page url:${r.url}. This is probably unintended and can lead to issues.`), e.url = r.url), (t = e?.icons) != null && t.length && e.icons.length > 0 && (e.icons = e.icons.filter((e) => e !== "")), wh(Ch(Ch({}, r), e), {
			url: e?.url || r.url,
			name: e?.name || r.name,
			description: e?.description || r.description,
			icons: (n = e?.icons) != null && n.length && e.icons.length > 0 ? e.icons : r.icons
		});
	} catch (t) {
		return console.warn("Error populating app metadata", t), e || r;
	}
}
function Ih() {
	return (0, hp.getWindowMetadata)() || {
		name: "",
		description: "",
		url: "",
		icons: [""]
	};
}
function Lh() {
	if (Mh() === Eh.reactNative && typeof global < "u" && typeof (global == null ? void 0 : global.Platform) < "u") {
		let { OS: e, Version: t } = global.Platform;
		return [e, t].join("-");
	}
	let e = uc();
	if (e === null) return "unknown";
	let t = e.os ? e.os.replace(" ", "").toLowerCase() : "unknown";
	return e.type === "browser" ? [
		t,
		e.name,
		e.version
	].join("-") : [t, e.version].join("-");
}
function Rh() {
	let e = Mh();
	return e === Eh.browser ? [e, (0, mp.getLocation)()?.host || "unknown"].join(":") : e;
}
function zh(e, t, n) {
	let r = Lh(), i = Rh();
	return [
		[e, t].join("-"),
		["js", n].join("-"),
		r,
		i
	].join("/");
}
function Bh({ protocol: e, version: t, relayUrl: n, sdkVersion: r, auth: i, projectId: a, useOnCloseEvent: o, bundleId: s, packageName: c }) {
	let l = n.split("?"), u = {
		auth: i,
		ua: zh(e, t, r),
		projectId: a,
		useOnCloseEvent: o || void 0,
		packageName: c || void 0,
		bundleId: s || void 0
	}, d = Ph(l[1] || "", u);
	return l[0] + "?" + d;
}
function Vh(e, t) {
	return e.filter((e) => t.includes(e)).length === e.length;
}
function Hh(e) {
	return Object.fromEntries(e.entries());
}
function Uh(e) {
	return new Map(Object.entries(e));
}
function Wh(e = z.FIVE_MINUTES, t) {
	let n = (0, z.toMiliseconds)(e || z.FIVE_MINUTES), r, i, a, o;
	return {
		resolve: (e) => {
			a && r && (clearTimeout(a), r(e), o = Promise.resolve(e));
		},
		reject: (e) => {
			a && i && (clearTimeout(a), i(e));
		},
		done: () => new Promise((e, s) => {
			if (o) return e(o);
			a = setTimeout(() => {
				let e = V("EXPIRED"), n = Error(t || e.message);
				n.code = e.code, s(n);
			}, n), r = e, i = s;
		})
	};
}
function Gh(e, t, n) {
	return new Promise(async (r, i) => {
		let a = setTimeout(() => i(Error(n)), t);
		try {
			r(await e);
		} catch (e) {
			i(e);
		}
		clearTimeout(a);
	});
}
function Kh(e, t) {
	if (typeof t == "string" && t.startsWith(`${e}:`)) return t;
	if (e.toLowerCase() === "topic") {
		if (typeof t != "string") throw Error("Value must be \"string\" for expirer target type: topic");
		return `topic:${t}`;
	}
	if (e.toLowerCase() === "id") {
		if (typeof t != "number") throw Error("Value must be \"number\" for expirer target type: id");
		return `id:${t}`;
	}
	throw Error(`Unknown expirer target type: ${e}`);
}
function qh(e) {
	return Kh("topic", e);
}
function Jh(e) {
	return Kh("id", e);
}
function Yh(e) {
	let [t, n] = e.split(":"), r = {
		id: void 0,
		topic: void 0
	};
	if (t === "topic" && typeof n == "string") r.topic = n;
	else if (t === "id" && Number.isInteger(Number(n))) r.id = Number(n);
	else throw Error(`Invalid target, expected id:number or topic:string, got ${t}:${n}`);
	return r;
}
function Xh(e, t) {
	return (0, z.fromMiliseconds)((t || Date.now()) + (0, z.toMiliseconds)(e));
}
function Zh(e) {
	return Date.now() >= (0, z.toMiliseconds)(e);
}
function U(e, t) {
	return `${e}${t ? `:${t}` : ""}`;
}
function Qh(e = [], t = []) {
	return [.../* @__PURE__ */ new Set([...e, ...t])];
}
async function $h({ id: e, topic: t, wcDeepLink: n }) {
	var r;
	try {
		if (!n) return;
		let i = (typeof n == "string" ? JSON.parse(n) : n)?.href;
		if (typeof i != "string") return;
		let a = eg(i, e, t), o = Mh();
		if (o === Eh.browser) {
			if (!((r = (0, mp.getDocument)()) != null && r.hasFocus())) {
				console.warn("Document does not have focus, skipping deeplink.");
				return;
			}
			tg(a);
		} else o === Eh.reactNative && typeof (global == null ? void 0 : global.Linking) < "u" && await global.Linking.openURL(a);
	} catch (e) {
		console.error(e);
	}
}
function eg(e, t, n) {
	let r = `requestId=${t}&sessionTopic=${n}`;
	e.endsWith("/") && (e = e.slice(0, -1));
	let i = `${e}`;
	if (e.startsWith("https://t.me")) {
		let t = e.includes("?") ? "&startapp=" : "?startapp=";
		i = `${i}${t}${cg(r, !0)}`;
	} else i = `${i}/wc?${r}`;
	return i;
}
function tg(e) {
	let t = "_self";
	sg() ? t = "_top" : (og() || e.startsWith("https://") || e.startsWith("http://")) && (t = "_blank"), window.open(e, t, "noreferrer noopener");
}
async function ng(e, t) {
	let n = "";
	try {
		if (jh() && (n = localStorage.getItem(t), n)) return n;
		n = await e.getItem(t);
	} catch (e) {
		console.error(e);
	}
	return n;
}
function rg(e, t) {
	if (!e.includes(t)) return null;
	let n = e.split(/([&,?,=])/);
	return n[n.indexOf(t) + 2];
}
function ig() {
	return typeof crypto < "u" && crypto != null && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/gu, (e) => {
		let t = Math.random() * 16 | 0;
		return (e === "x" ? t : t & 3 | 8).toString(16);
	});
}
function ag() {
	return typeof process < "u" && process.env.IS_VITEST === "true";
}
function og() {
	return typeof window < "u" && (!!window.TelegramWebviewProxy || !!window.Telegram || !!window.TelegramWebviewProxyProto);
}
function sg() {
	try {
		return window.self !== window.top;
	} catch {
		return !1;
	}
}
function cg(e, t = !1) {
	let n = Buffer.from(e).toString("base64");
	return t ? n.replace(/[=]/g, "") : n;
}
function lg(e) {
	return Buffer.from(e, "base64").toString("utf-8");
}
function ug(e) {
	return new Promise((t) => setTimeout(t, e));
}
var dg = class {
	constructor({ limit: e }) {
		Th(this, "limit"), Th(this, "set"), this.limit = e, this.set = /* @__PURE__ */ new Set();
	}
	add(e) {
		if (!this.set.has(e)) {
			if (this.set.size >= this.limit) {
				let e = this.set.values().next().value;
				e && this.set.delete(e);
			}
			this.set.add(e);
		}
	}
	has(e) {
		return this.set.has(e);
	}
}, fg = BigInt(2 ** 32 - 1), pg = BigInt(32);
function mg(e, t = !1) {
	return t ? {
		h: Number(e & fg),
		l: Number(e >> pg & fg)
	} : {
		h: Number(e >> pg & fg) | 0,
		l: Number(e & fg) | 0
	};
}
function hg(e, t = !1) {
	let n = e.length, r = new Uint32Array(n), i = new Uint32Array(n);
	for (let a = 0; a < n; a++) {
		let { h: n, l: o } = mg(e[a], t);
		[r[a], i[a]] = [n, o];
	}
	return [r, i];
}
var gg = (e, t, n) => e >>> n, _g = (e, t, n) => e << 32 - n | t >>> n, vg = (e, t, n) => e >>> n | t << 32 - n, yg = (e, t, n) => e << 32 - n | t >>> n, bg = (e, t, n) => e << 64 - n | t >>> n - 32, xg = (e, t, n) => e >>> n - 32 | t << 64 - n, Sg = (e, t) => t, Cg = (e, t) => e, wg = (e, t, n) => e << n | t >>> 32 - n, Tg = (e, t, n) => t << n | e >>> 32 - n, Eg = (e, t, n) => t << n - 32 | e >>> 64 - n, Dg = (e, t, n) => e << n - 32 | t >>> 64 - n;
function Og(e, t, n, r) {
	let i = (t >>> 0) + (r >>> 0);
	return {
		h: e + n + (i / 2 ** 32 | 0) | 0,
		l: i | 0
	};
}
var kg = (e, t, n) => (e >>> 0) + (t >>> 0) + (n >>> 0), Ag = (e, t, n, r) => t + n + r + (e / 2 ** 32 | 0) | 0, jg = (e, t, n, r) => (e >>> 0) + (t >>> 0) + (n >>> 0) + (r >>> 0), Mg = (e, t, n, r, i) => t + n + r + i + (e / 2 ** 32 | 0) | 0, Ng = (e, t, n, r, i) => (e >>> 0) + (t >>> 0) + (n >>> 0) + (r >>> 0) + (i >>> 0), Pg = (e, t, n, r, i, a) => t + n + r + i + a + (e / 2 ** 32 | 0) | 0, Fg = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0;
function Ig(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function Lg(e) {
	if (!Number.isSafeInteger(e) || e < 0) throw Error("positive integer expected, got " + e);
}
function Rg(e, ...t) {
	if (!Ig(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function zg(e) {
	if (typeof e != "function" || typeof e.create != "function") throw Error("Hash should be wrapped by utils.createHasher");
	Lg(e.outputLen), Lg(e.blockLen);
}
function Bg(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function Vg(e, t) {
	Rg(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
function Hg(e) {
	return new Uint32Array(e.buffer, e.byteOffset, Math.floor(e.byteLength / 4));
}
function Ug(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function Wg(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function Gg(e, t) {
	return e << 32 - t | e >>> t;
}
var Kg = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function qg(e) {
	return e << 24 & 0xff000000 | e << 8 & 0xff0000 | e >>> 8 & 65280 | e >>> 24 & 255;
}
var Jg = Kg ? (e) => e : (e) => qg(e);
function Yg(e) {
	for (let t = 0; t < e.length; t++) e[t] = qg(e[t]);
	return e;
}
var Xg = Kg ? (e) => e : Yg, Zg = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function", Qg = Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function $g(e) {
	if (Rg(e), Zg) return e.toHex();
	let t = "";
	for (let n = 0; n < e.length; n++) t += Qg[e[n]];
	return t;
}
var e_ = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function t_(e) {
	if (e >= e_._0 && e <= e_._9) return e - e_._0;
	if (e >= e_.A && e <= e_.F) return e - (e_.A - 10);
	if (e >= e_.a && e <= e_.f) return e - (e_.a - 10);
}
function n_(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	if (Zg) return Uint8Array.fromHex(e);
	let t = e.length, n = t / 2;
	if (t % 2) throw Error("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = t_(e.charCodeAt(i)), a = t_(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw Error("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function r_(e) {
	if (typeof e != "string") throw Error("string expected");
	return new Uint8Array(new TextEncoder().encode(e));
}
function i_(e) {
	return typeof e == "string" && (e = r_(e)), Rg(e), e;
}
function a_(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		Rg(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
var o_ = class {};
function s_(e) {
	let t = (t) => e().update(i_(t)).digest(), n = e();
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = () => e(), t;
}
function c_(e) {
	let t = (t, n) => e(n).update(i_(t)).digest(), n = e({});
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = (t) => e(t), t;
}
function l_(e = 32) {
	if (Fg && typeof Fg.getRandomValues == "function") return Fg.getRandomValues(new Uint8Array(e));
	if (Fg && typeof Fg.randomBytes == "function") return Uint8Array.from(Fg.randomBytes(e));
	throw Error("crypto.getRandomValues must be defined");
}
var u_ = BigInt(0), d_ = BigInt(1), f_ = BigInt(2), p_ = BigInt(7), m_ = BigInt(256), h_ = BigInt(113), g_ = [], __ = [], v_ = [];
for (let e = 0, t = d_, n = 1, r = 0; e < 24; e++) {
	[n, r] = [r, (2 * n + 3 * r) % 5], g_.push(2 * (5 * r + n)), __.push((e + 1) * (e + 2) / 2 % 64);
	let i = u_;
	for (let e = 0; e < 7; e++) t = (t << d_ ^ (t >> p_) * h_) % m_, t & f_ && (i ^= d_ << (d_ << BigInt(e)) - d_);
	v_.push(i);
}
var y_ = hg(v_, !0), b_ = y_[0], x_ = y_[1], S_ = (e, t, n) => n > 32 ? Eg(e, t, n) : wg(e, t, n), C_ = (e, t, n) => n > 32 ? Dg(e, t, n) : Tg(e, t, n);
function w_(e, t = 24) {
	let n = /* @__PURE__ */ new Uint32Array(10);
	for (let r = 24 - t; r < 24; r++) {
		for (let t = 0; t < 10; t++) n[t] = e[t] ^ e[t + 10] ^ e[t + 20] ^ e[t + 30] ^ e[t + 40];
		for (let t = 0; t < 10; t += 2) {
			let r = (t + 8) % 10, i = (t + 2) % 10, a = n[i], o = n[i + 1], s = S_(a, o, 1) ^ n[r], c = C_(a, o, 1) ^ n[r + 1];
			for (let n = 0; n < 50; n += 10) e[t + n] ^= s, e[t + n + 1] ^= c;
		}
		let t = e[2], i = e[3];
		for (let n = 0; n < 24; n++) {
			let r = __[n], a = S_(t, i, r), o = C_(t, i, r), s = g_[n];
			t = e[s], i = e[s + 1], e[s] = a, e[s + 1] = o;
		}
		for (let t = 0; t < 50; t += 10) {
			for (let r = 0; r < 10; r++) n[r] = e[t + r];
			for (let r = 0; r < 10; r++) e[t + r] ^= ~n[(r + 2) % 10] & n[(r + 4) % 10];
		}
		e[0] ^= b_[r], e[1] ^= x_[r];
	}
	Ug(n);
}
var T_ = class e extends o_ {
	constructor(e, t, n, r = !1, i = 24) {
		if (super(), this.pos = 0, this.posOut = 0, this.finished = !1, this.destroyed = !1, this.enableXOF = !1, this.blockLen = e, this.suffix = t, this.outputLen = n, this.enableXOF = r, this.rounds = i, Lg(n), !(0 < e && e < 200)) throw Error("only keccak-f1600 function is supported");
		this.state = /* @__PURE__ */ new Uint8Array(200), this.state32 = Hg(this.state);
	}
	clone() {
		return this._cloneInto();
	}
	keccak() {
		Xg(this.state32), w_(this.state32, this.rounds), Xg(this.state32), this.posOut = 0, this.pos = 0;
	}
	update(e) {
		Bg(this), e = i_(e), Rg(e);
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
		Bg(this, !1), Rg(e), this.finish();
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
		return Lg(e), this.xofInto(new Uint8Array(e));
	}
	digestInto(e) {
		if (Vg(e, this), this.finished) throw Error("digest() was already called");
		return this.writeInto(e), this.destroy(), e;
	}
	digest() {
		return this.digestInto(new Uint8Array(this.outputLen));
	}
	destroy() {
		this.destroyed = !0, Ug(this.state);
	}
	_cloneInto(t) {
		let { blockLen: n, suffix: r, outputLen: i, rounds: a, enableXOF: o } = this;
		return t || (t = new e(n, r, i, o, a)), t.state32.set(this.state32), t.pos = this.pos, t.posOut = this.posOut, t.finished = this.finished, t.rounds = a, t.suffix = r, t.outputLen = i, t.enableXOF = o, t.destroyed = this.destroyed, t;
	}
}, E_ = ((e, t, n) => s_(() => new T_(t, e, n)))(1, 136, 32);
function D_(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
function O_(e, t, n) {
	return e & t ^ ~e & n;
}
function k_(e, t, n) {
	return e & t ^ e & n ^ t & n;
}
var A_ = class extends o_ {
	constructor(e, t, n, r) {
		super(), this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.buffer = new Uint8Array(e), this.view = Wg(this.buffer);
	}
	update(e) {
		Bg(this), e = i_(e), Rg(e);
		let { view: t, buffer: n, blockLen: r } = this, i = e.length;
		for (let a = 0; a < i;) {
			let o = Math.min(r - this.pos, i - a);
			if (o === r) {
				let t = Wg(e);
				for (; r <= i - a; a += r) this.process(t, a);
			} else n.set(e.subarray(a, a + o), this.pos), this.pos += o, a += o, this.pos === r && (this.process(t, 0), this.pos = 0);
		}
		return this.length += e.length, this.roundClean(), this;
	}
	digestInto(e) {
		Bg(this), Vg(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, Ug(this.buffer.subarray(a)), this.padOffset > r - a && (this.process(n, 0), a = 0);
		for (let e = a; e < r; e++) t[e] = 0;
		D_(n, r - 8, BigInt(this.length * 8), i), this.process(n, 0);
		let o = Wg(e), s = this.outputLen;
		if (s % 4) throw Error("_sha2: outputLen should be aligned to 32bit");
		let c = s / 4, l = this.get();
		if (c > l.length) throw Error("_sha2: outputLen bigger than state");
		for (let e = 0; e < c; e++) o.setUint32(4 * e, l[e], i);
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneInto(e) {
		e || (e = new this.constructor()), e.set(...this.get());
		let { blockLen: t, buffer: n, length: r, finished: i, destroyed: a, pos: o } = this;
		return e.destroyed = a, e.finished = i, e.length = r, e.pos = o, r % t && e.buffer.set(n), e;
	}
	clone() {
		return this._cloneInto();
	}
}, j_ = Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]), M_ = Uint32Array.from([
	0xcbbb9d5d,
	0xc1059ed8,
	0x629a292a,
	914150663,
	0x9159015a,
	812702999,
	355462360,
	0xf70e5939,
	0x67332667,
	0xffc00b31,
	0x8eb44a87,
	0x68581511,
	0xdb0c2e0d,
	0x64f98fa7,
	0x47b5481d,
	0xbefa4fa4
]), N_ = Uint32Array.from([
	0x6a09e667,
	0xf3bcc908,
	0xbb67ae85,
	0x84caa73b,
	0x3c6ef372,
	0xfe94f82b,
	0xa54ff53a,
	0x5f1d36f1,
	0x510e527f,
	0xade682d1,
	0x9b05688c,
	725511199,
	528734635,
	0xfb41bd6b,
	0x5be0cd19,
	327033209
]), P_ = Uint32Array.from([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]), F_ = /* @__PURE__ */ new Uint32Array(64), I_ = class extends A_ {
	constructor(e = 32) {
		super(64, e, 8, !1), this.A = j_[0] | 0, this.B = j_[1] | 0, this.C = j_[2] | 0, this.D = j_[3] | 0, this.E = j_[4] | 0, this.F = j_[5] | 0, this.G = j_[6] | 0, this.H = j_[7] | 0;
	}
	get() {
		let { A: e, B: t, C: n, D: r, E: i, F: a, G: o, H: s } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s
		];
	}
	set(e, t, n, r, i, a, o, s) {
		this.A = e | 0, this.B = t | 0, this.C = n | 0, this.D = r | 0, this.E = i | 0, this.F = a | 0, this.G = o | 0, this.H = s | 0;
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) F_[n] = e.getUint32(t, !1);
		for (let e = 16; e < 64; e++) {
			let t = F_[e - 15], n = F_[e - 2], r = Gg(t, 7) ^ Gg(t, 18) ^ t >>> 3, i = Gg(n, 17) ^ Gg(n, 19) ^ n >>> 10;
			F_[e] = i + F_[e - 7] + r + F_[e - 16] | 0;
		}
		let { A: n, B: r, C: i, D: a, E: o, F: s, G: c, H: l } = this;
		for (let e = 0; e < 64; e++) {
			let t = Gg(o, 6) ^ Gg(o, 11) ^ Gg(o, 25), u = l + t + O_(o, s, c) + P_[e] + F_[e] | 0, d = (Gg(n, 2) ^ Gg(n, 13) ^ Gg(n, 22)) + k_(n, r, i) | 0;
			l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		}
		n = n + this.A | 0, r = r + this.B | 0, i = i + this.C | 0, a = a + this.D | 0, o = o + this.E | 0, s = s + this.F | 0, c = c + this.G | 0, l = l + this.H | 0, this.set(n, r, i, a, o, s, c, l);
	}
	roundClean() {
		Ug(F_);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0), Ug(this.buffer);
	}
}, L_ = hg((/* @__PURE__ */ "0x428a2f98d728ae22.0x7137449123ef65cd.0xb5c0fbcfec4d3b2f.0xe9b5dba58189dbbc.0x3956c25bf348b538.0x59f111f1b605d019.0x923f82a4af194f9b.0xab1c5ed5da6d8118.0xd807aa98a3030242.0x12835b0145706fbe.0x243185be4ee4b28c.0x550c7dc3d5ffb4e2.0x72be5d74f27b896f.0x80deb1fe3b1696b1.0x9bdc06a725c71235.0xc19bf174cf692694.0xe49b69c19ef14ad2.0xefbe4786384f25e3.0x0fc19dc68b8cd5b5.0x240ca1cc77ac9c65.0x2de92c6f592b0275.0x4a7484aa6ea6e483.0x5cb0a9dcbd41fbd4.0x76f988da831153b5.0x983e5152ee66dfab.0xa831c66d2db43210.0xb00327c898fb213f.0xbf597fc7beef0ee4.0xc6e00bf33da88fc2.0xd5a79147930aa725.0x06ca6351e003826f.0x142929670a0e6e70.0x27b70a8546d22ffc.0x2e1b21385c26c926.0x4d2c6dfc5ac42aed.0x53380d139d95b3df.0x650a73548baf63de.0x766a0abb3c77b2a8.0x81c2c92e47edaee6.0x92722c851482353b.0xa2bfe8a14cf10364.0xa81a664bbc423001.0xc24b8b70d0f89791.0xc76c51a30654be30.0xd192e819d6ef5218.0xd69906245565a910.0xf40e35855771202a.0x106aa07032bbd1b8.0x19a4c116b8d2d0c8.0x1e376c085141ab53.0x2748774cdf8eeb99.0x34b0bcb5e19b48a8.0x391c0cb3c5c95a63.0x4ed8aa4ae3418acb.0x5b9cca4f7763e373.0x682e6ff3d6b2b8a3.0x748f82ee5defb2fc.0x78a5636f43172f60.0x84c87814a1f0ab72.0x8cc702081a6439ec.0x90befffa23631e28.0xa4506cebde82bde9.0xbef9a3f7b2c67915.0xc67178f2e372532b.0xca273eceea26619c.0xd186b8c721c0c207.0xeada7dd6cde0eb1e.0xf57d4f7fee6ed178.0x06f067aa72176fba.0x0a637dc5a2c898a6.0x113f9804bef90dae.0x1b710b35131c471b.0x28db77f523047d84.0x32caab7b40c72493.0x3c9ebe0a15c9bebc.0x431d67c49c100d4c.0x4cc5d4becb3e42b6.0x597f299cfc657e2a.0x5fcb6fab3ad6faec.0x6c44198c4a475817".split(".")).map((e) => BigInt(e))), R_ = L_[0], z_ = L_[1], B_ = /* @__PURE__ */ new Uint32Array(80), V_ = /* @__PURE__ */ new Uint32Array(80), H_ = class extends A_ {
	constructor(e = 64) {
		super(128, e, 16, !1), this.Ah = N_[0] | 0, this.Al = N_[1] | 0, this.Bh = N_[2] | 0, this.Bl = N_[3] | 0, this.Ch = N_[4] | 0, this.Cl = N_[5] | 0, this.Dh = N_[6] | 0, this.Dl = N_[7] | 0, this.Eh = N_[8] | 0, this.El = N_[9] | 0, this.Fh = N_[10] | 0, this.Fl = N_[11] | 0, this.Gh = N_[12] | 0, this.Gl = N_[13] | 0, this.Hh = N_[14] | 0, this.Hl = N_[15] | 0;
	}
	get() {
		let { Ah: e, Al: t, Bh: n, Bl: r, Ch: i, Cl: a, Dh: o, Dl: s, Eh: c, El: l, Fh: u, Fl: d, Gh: f, Gl: p, Hh: m, Hl: h } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s,
			c,
			l,
			u,
			d,
			f,
			p,
			m,
			h
		];
	}
	set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		this.Ah = e | 0, this.Al = t | 0, this.Bh = n | 0, this.Bl = r | 0, this.Ch = i | 0, this.Cl = a | 0, this.Dh = o | 0, this.Dl = s | 0, this.Eh = c | 0, this.El = l | 0, this.Fh = u | 0, this.Fl = d | 0, this.Gh = f | 0, this.Gl = p | 0, this.Hh = m | 0, this.Hl = h | 0;
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) B_[n] = e.getUint32(t), V_[n] = e.getUint32(t += 4);
		for (let e = 16; e < 80; e++) {
			let t = B_[e - 15] | 0, n = V_[e - 15] | 0, r = vg(t, n, 1) ^ vg(t, n, 8) ^ gg(t, n, 7), i = yg(t, n, 1) ^ yg(t, n, 8) ^ _g(t, n, 7), a = B_[e - 2] | 0, o = V_[e - 2] | 0, s = vg(a, o, 19) ^ bg(a, o, 61) ^ gg(a, o, 6), c = jg(i, yg(a, o, 19) ^ xg(a, o, 61) ^ _g(a, o, 6), V_[e - 7], V_[e - 16]), l = Mg(c, r, s, B_[e - 7], B_[e - 16]);
			B_[e] = l | 0, V_[e] = c | 0;
		}
		let { Ah: n, Al: r, Bh: i, Bl: a, Ch: o, Cl: s, Dh: c, Dl: l, Eh: u, El: d, Fh: f, Fl: p, Gh: m, Gl: h, Hh: g, Hl: _ } = this;
		for (let e = 0; e < 80; e++) {
			let t = vg(u, d, 14) ^ vg(u, d, 18) ^ bg(u, d, 41), v = yg(u, d, 14) ^ yg(u, d, 18) ^ xg(u, d, 41), y = u & f ^ ~u & m, b = d & p ^ ~d & h, x = Ng(_, v, b, z_[e], V_[e]), S = Pg(x, g, t, y, R_[e], B_[e]), C = x | 0, w = vg(n, r, 28) ^ bg(n, r, 34) ^ bg(n, r, 39), T = yg(n, r, 28) ^ xg(n, r, 34) ^ xg(n, r, 39), E = n & i ^ n & o ^ i & o, D = r & a ^ r & s ^ a & s;
			g = m | 0, _ = h | 0, m = f | 0, h = p | 0, f = u | 0, p = d | 0, {h: u, l: d} = Og(c | 0, l | 0, S | 0, C | 0), c = o | 0, l = s | 0, o = i | 0, s = a | 0, i = n | 0, a = r | 0;
			let O = kg(C, T, D);
			n = Ag(O, S, w, E), r = O | 0;
		}
		({h: n, l: r} = Og(this.Ah | 0, this.Al | 0, n | 0, r | 0)), {h: i, l: a} = Og(this.Bh | 0, this.Bl | 0, i | 0, a | 0), {h: o, l: s} = Og(this.Ch | 0, this.Cl | 0, o | 0, s | 0), {h: c, l: l} = Og(this.Dh | 0, this.Dl | 0, c | 0, l | 0), {h: u, l: d} = Og(this.Eh | 0, this.El | 0, u | 0, d | 0), {h: f, l: p} = Og(this.Fh | 0, this.Fl | 0, f | 0, p | 0), {h: m, l: h} = Og(this.Gh | 0, this.Gl | 0, m | 0, h | 0), {h: g, l: _} = Og(this.Hh | 0, this.Hl | 0, g | 0, _ | 0), this.set(n, r, i, a, o, s, c, l, u, d, f, p, m, h, g, _);
	}
	roundClean() {
		Ug(B_, V_);
	}
	destroy() {
		Ug(this.buffer), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
}, U_ = class extends H_ {
	constructor() {
		super(48), this.Ah = M_[0] | 0, this.Al = M_[1] | 0, this.Bh = M_[2] | 0, this.Bl = M_[3] | 0, this.Ch = M_[4] | 0, this.Cl = M_[5] | 0, this.Dh = M_[6] | 0, this.Dl = M_[7] | 0, this.Eh = M_[8] | 0, this.El = M_[9] | 0, this.Fh = M_[10] | 0, this.Fl = M_[11] | 0, this.Gh = M_[12] | 0, this.Gl = M_[13] | 0, this.Hh = M_[14] | 0, this.Hl = M_[15] | 0;
	}
}, W_ = Uint32Array.from([
	573645204,
	0xfc2bf72c,
	0x9f555fa3,
	0xc84c64c2,
	596883563,
	0x6f53b151,
	0x96387719,
	0x5940eabd,
	0x96283ee2,
	0xa88effe3,
	0xbe5e1e25,
	0x53863992,
	721525244,
	746961066,
	0xeb72ddc,
	0x81c52ca2
]), G_ = class extends H_ {
	constructor() {
		super(32), this.Ah = W_[0] | 0, this.Al = W_[1] | 0, this.Bh = W_[2] | 0, this.Bl = W_[3] | 0, this.Ch = W_[4] | 0, this.Cl = W_[5] | 0, this.Dh = W_[6] | 0, this.Dl = W_[7] | 0, this.Eh = W_[8] | 0, this.El = W_[9] | 0, this.Fh = W_[10] | 0, this.Fl = W_[11] | 0, this.Gh = W_[12] | 0, this.Gl = W_[13] | 0, this.Hh = W_[14] | 0, this.Hl = W_[15] | 0;
	}
}, K_ = s_(() => new I_()), q_ = s_(() => new H_()), J_ = s_(() => new U_()), Y_ = s_(() => new G_()), X_ = Uint8Array.from([
	0,
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11,
	12,
	13,
	14,
	15,
	14,
	10,
	4,
	8,
	9,
	15,
	13,
	6,
	1,
	12,
	0,
	2,
	11,
	7,
	5,
	3,
	11,
	8,
	12,
	0,
	5,
	2,
	15,
	13,
	10,
	14,
	3,
	6,
	7,
	1,
	9,
	4,
	7,
	9,
	3,
	1,
	13,
	12,
	11,
	14,
	2,
	6,
	5,
	10,
	4,
	0,
	15,
	8,
	9,
	0,
	5,
	7,
	2,
	4,
	10,
	15,
	14,
	1,
	11,
	12,
	6,
	8,
	3,
	13,
	2,
	12,
	6,
	10,
	0,
	11,
	8,
	3,
	4,
	13,
	7,
	5,
	15,
	14,
	1,
	9,
	12,
	5,
	1,
	15,
	14,
	13,
	4,
	10,
	0,
	7,
	6,
	3,
	9,
	2,
	8,
	11,
	13,
	11,
	7,
	14,
	12,
	1,
	3,
	9,
	5,
	0,
	15,
	4,
	8,
	6,
	2,
	10,
	6,
	15,
	14,
	9,
	11,
	3,
	0,
	8,
	12,
	2,
	13,
	7,
	1,
	4,
	10,
	5,
	10,
	2,
	8,
	4,
	7,
	6,
	1,
	5,
	15,
	11,
	9,
	14,
	3,
	12,
	13,
	0,
	0,
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11,
	12,
	13,
	14,
	15,
	14,
	10,
	4,
	8,
	9,
	15,
	13,
	6,
	1,
	12,
	0,
	2,
	11,
	7,
	5,
	3,
	11,
	8,
	12,
	0,
	5,
	2,
	15,
	13,
	10,
	14,
	3,
	6,
	7,
	1,
	9,
	4,
	7,
	9,
	3,
	1,
	13,
	12,
	11,
	14,
	2,
	6,
	5,
	10,
	4,
	0,
	15,
	8,
	9,
	0,
	5,
	7,
	2,
	4,
	10,
	15,
	14,
	1,
	11,
	12,
	6,
	8,
	3,
	13,
	2,
	12,
	6,
	10,
	0,
	11,
	8,
	3,
	4,
	13,
	7,
	5,
	15,
	14,
	1,
	9
]), Z_ = Uint32Array.from([
	0xf3bcc908,
	0x6a09e667,
	0x84caa73b,
	0xbb67ae85,
	0xfe94f82b,
	0x3c6ef372,
	0x5f1d36f1,
	0xa54ff53a,
	0xade682d1,
	0x510e527f,
	725511199,
	0x9b05688c,
	0xfb41bd6b,
	528734635,
	327033209,
	0x5be0cd19
]), W = /* @__PURE__ */ new Uint32Array(32);
function Q_(e, t, n, r, i, a) {
	let o = i[a], s = i[a + 1], c = W[2 * e], l = W[2 * e + 1], u = W[2 * t], d = W[2 * t + 1], f = W[2 * n], p = W[2 * n + 1], m = W[2 * r], h = W[2 * r + 1], g = kg(c, u, o);
	l = Ag(g, l, d, s), c = g | 0, {Dh: h, Dl: m} = {
		Dh: h ^ l,
		Dl: m ^ c
	}, {Dh: h, Dl: m} = {
		Dh: Sg(h, m),
		Dl: Cg(h)
	}, {h: p, l: f} = Og(p, f, h, m), {Bh: d, Bl: u} = {
		Bh: d ^ p,
		Bl: u ^ f
	}, {Bh: d, Bl: u} = {
		Bh: vg(d, u, 24),
		Bl: yg(d, u, 24)
	}, W[2 * e] = c, W[2 * e + 1] = l, W[2 * t] = u, W[2 * t + 1] = d, W[2 * n] = f, W[2 * n + 1] = p, W[2 * r] = m, W[2 * r + 1] = h;
}
function $_(e, t, n, r, i, a) {
	let o = i[a], s = i[a + 1], c = W[2 * e], l = W[2 * e + 1], u = W[2 * t], d = W[2 * t + 1], f = W[2 * n], p = W[2 * n + 1], m = W[2 * r], h = W[2 * r + 1], g = kg(c, u, o);
	l = Ag(g, l, d, s), c = g | 0, {Dh: h, Dl: m} = {
		Dh: h ^ l,
		Dl: m ^ c
	}, {Dh: h, Dl: m} = {
		Dh: vg(h, m, 16),
		Dl: yg(h, m, 16)
	}, {h: p, l: f} = Og(p, f, h, m), {Bh: d, Bl: u} = {
		Bh: d ^ p,
		Bl: u ^ f
	}, {Bh: d, Bl: u} = {
		Bh: bg(d, u, 63),
		Bl: xg(d, u, 63)
	}, W[2 * e] = c, W[2 * e + 1] = l, W[2 * t] = u, W[2 * t + 1] = d, W[2 * n] = f, W[2 * n + 1] = p, W[2 * r] = m, W[2 * r + 1] = h;
}
function e1(e, t = {}, n, r, i) {
	if (Lg(n), e < 0 || e > n) throw Error("outputLen bigger than keyLen");
	let { key: a, salt: o, personalization: s } = t;
	if (a !== void 0 && (a.length < 1 || a.length > n)) throw Error("key length must be undefined or 1.." + n);
	if (o !== void 0 && o.length !== r) throw Error("salt must be undefined or " + r);
	if (s !== void 0 && s.length !== i) throw Error("personalization must be undefined or " + i);
}
var t1 = class extends o_ {
	constructor(e, t) {
		super(), this.finished = !1, this.destroyed = !1, this.length = 0, this.pos = 0, Lg(e), Lg(t), this.blockLen = e, this.outputLen = t, this.buffer = new Uint8Array(e), this.buffer32 = Hg(this.buffer);
	}
	update(e) {
		Bg(this), e = i_(e), Rg(e);
		let { blockLen: t, buffer: n, buffer32: r } = this, i = e.length, a = e.byteOffset, o = e.buffer;
		for (let s = 0; s < i;) {
			this.pos === t && (Xg(r), this.compress(r, 0, !1), Xg(r), this.pos = 0);
			let c = Math.min(t - this.pos, i - s), l = a + s;
			if (c === t && !(l % 4) && s + c < i) {
				let e = new Uint32Array(o, l, Math.floor((i - s) / 4));
				Xg(e);
				for (let n = 0; s + t < i; n += r.length, s += t) this.length += t, this.compress(e, n, !1);
				Xg(e);
			} else n.set(e.subarray(s, s + c), this.pos), this.pos += c, this.length += c, s += c;
		}
		return this;
	}
	digestInto(e) {
		Bg(this), Vg(e, this);
		let { pos: t, buffer32: n } = this;
		this.finished = !0, Ug(this.buffer.subarray(t)), Xg(n), this.compress(n, 0, !0), Xg(n);
		let r = Hg(e);
		this.get().forEach((e, t) => r[t] = Jg(e));
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneInto(e) {
		let { buffer: t, length: n, finished: r, destroyed: i, outputLen: a, pos: o } = this;
		return e || (e = new this.constructor({ dkLen: a })), e.set(...this.get()), e.buffer.set(t), e.destroyed = i, e.finished = r, e.length = n, e.pos = o, e.outputLen = a, e;
	}
	clone() {
		return this._cloneInto();
	}
}, n1 = class extends t1 {
	constructor(e = {}) {
		let t = e.dkLen === void 0 ? 64 : e.dkLen;
		super(128, t), this.v0l = Z_[0] | 0, this.v0h = Z_[1] | 0, this.v1l = Z_[2] | 0, this.v1h = Z_[3] | 0, this.v2l = Z_[4] | 0, this.v2h = Z_[5] | 0, this.v3l = Z_[6] | 0, this.v3h = Z_[7] | 0, this.v4l = Z_[8] | 0, this.v4h = Z_[9] | 0, this.v5l = Z_[10] | 0, this.v5h = Z_[11] | 0, this.v6l = Z_[12] | 0, this.v6h = Z_[13] | 0, this.v7l = Z_[14] | 0, this.v7h = Z_[15] | 0, e1(t, e, 64, 16, 16);
		let { key: n, personalization: r, salt: i } = e, a = 0;
		if (n !== void 0 && (n = i_(n), a = n.length), this.v0l ^= this.outputLen | a << 8 | 16842752, i !== void 0) {
			i = i_(i);
			let e = Hg(i);
			this.v4l ^= Jg(e[0]), this.v4h ^= Jg(e[1]), this.v5l ^= Jg(e[2]), this.v5h ^= Jg(e[3]);
		}
		if (r !== void 0) {
			r = i_(r);
			let e = Hg(r);
			this.v6l ^= Jg(e[0]), this.v6h ^= Jg(e[1]), this.v7l ^= Jg(e[2]), this.v7h ^= Jg(e[3]);
		}
		if (n !== void 0) {
			let e = new Uint8Array(this.blockLen);
			e.set(n), this.update(e);
		}
	}
	get() {
		let { v0l: e, v0h: t, v1l: n, v1h: r, v2l: i, v2h: a, v3l: o, v3h: s, v4l: c, v4h: l, v5l: u, v5h: d, v6l: f, v6h: p, v7l: m, v7h: h } = this;
		return [
			e,
			t,
			n,
			r,
			i,
			a,
			o,
			s,
			c,
			l,
			u,
			d,
			f,
			p,
			m,
			h
		];
	}
	set(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
		this.v0l = e | 0, this.v0h = t | 0, this.v1l = n | 0, this.v1h = r | 0, this.v2l = i | 0, this.v2h = a | 0, this.v3l = o | 0, this.v3h = s | 0, this.v4l = c | 0, this.v4h = l | 0, this.v5l = u | 0, this.v5h = d | 0, this.v6l = f | 0, this.v6h = p | 0, this.v7l = m | 0, this.v7h = h | 0;
	}
	compress(e, t, n) {
		this.get().forEach((e, t) => W[t] = e), W.set(Z_, 16);
		let { h: r, l: i } = mg(BigInt(this.length));
		W[24] = Z_[8] ^ i, W[25] = Z_[9] ^ r, n && (W[28] = ~W[28], W[29] = ~W[29]);
		let a = 0, o = X_;
		for (let n = 0; n < 12; n++) Q_(0, 4, 8, 12, e, t + 2 * o[a++]), $_(0, 4, 8, 12, e, t + 2 * o[a++]), Q_(1, 5, 9, 13, e, t + 2 * o[a++]), $_(1, 5, 9, 13, e, t + 2 * o[a++]), Q_(2, 6, 10, 14, e, t + 2 * o[a++]), $_(2, 6, 10, 14, e, t + 2 * o[a++]), Q_(3, 7, 11, 15, e, t + 2 * o[a++]), $_(3, 7, 11, 15, e, t + 2 * o[a++]), Q_(0, 5, 10, 15, e, t + 2 * o[a++]), $_(0, 5, 10, 15, e, t + 2 * o[a++]), Q_(1, 6, 11, 12, e, t + 2 * o[a++]), $_(1, 6, 11, 12, e, t + 2 * o[a++]), Q_(2, 7, 8, 13, e, t + 2 * o[a++]), $_(2, 7, 8, 13, e, t + 2 * o[a++]), Q_(3, 4, 9, 14, e, t + 2 * o[a++]), $_(3, 4, 9, 14, e, t + 2 * o[a++]);
		this.v0l ^= W[0] ^ W[16], this.v0h ^= W[1] ^ W[17], this.v1l ^= W[2] ^ W[18], this.v1h ^= W[3] ^ W[19], this.v2l ^= W[4] ^ W[20], this.v2h ^= W[5] ^ W[21], this.v3l ^= W[6] ^ W[22], this.v3h ^= W[7] ^ W[23], this.v4l ^= W[8] ^ W[24], this.v4h ^= W[9] ^ W[25], this.v5l ^= W[10] ^ W[26], this.v5h ^= W[11] ^ W[27], this.v6l ^= W[12] ^ W[28], this.v6h ^= W[13] ^ W[29], this.v7l ^= W[14] ^ W[30], this.v7h ^= W[15] ^ W[31], Ug(W);
	}
	destroy() {
		this.destroyed = !0, Ug(this.buffer32), this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
	}
}, r1 = c_((e) => new n1(e)), i1 = "https://rpc.walletconnect.org/v1";
function a1(e) {
	let t = `Ethereum Signed Message:
${e.length}`, n = new TextEncoder().encode(t + e);
	return "0x" + Buffer.from(E_(n)).toString("hex");
}
async function o1(e, t, n, r, i, a) {
	switch (n.t) {
		case "eip191": return await s1(e, t, n.s);
		case "eip1271": return await c1(e, t, n.s, r, i, a);
		default: throw Error(`verifySignature failed: Attempted to verify CacaoSignature with unknown type: ${n.t}`);
	}
}
function s1(e, t, n) {
	let r = pf(n);
	return vf({
		payload: a1(t),
		signature: r
	}).toLowerCase() === e.toLowerCase();
}
async function c1(e, t, n, r, i, a) {
	let o = fh(r);
	if (!o.namespace || !o.reference) throw Error(`isValidEip1271Signature failed: chainId must be in CAIP-2 format, received: ${r}`);
	try {
		let o = n.substring(2), s = (o.length / 2).toString(16).padStart(64, "0"), c = "0x1626ba7e" + (t.startsWith("0x") ? t : a1(t)).substring(2) + "0000000000000000000000000000000000000000000000000000000000000040" + s + o, { result: l } = await (await fetch(`${a || i1}/?chainId=${r}&projectId=${i}`, {
			headers: { "Content-Type": "application/json" },
			method: "POST",
			body: JSON.stringify({
				id: l1(),
				jsonrpc: "2.0",
				method: "eth_call",
				params: [{
					to: e,
					data: c
				}, "latest"]
			})
		})).json();
		return l ? l.slice(0, 10).toLowerCase() === "0x1626ba7e" : !1;
	} catch (e) {
		return console.error("isValidEip1271Signature: ", e), !1;
	}
}
function l1() {
	return Date.now() + Math.floor(Math.random() * 1e3);
}
function u1(e) {
	let t = atob(e), n = new Uint8Array(t.length);
	for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
	let r = n[0];
	if (r === 0) throw Error("No signatures found");
	let i = 1 + r * 64;
	if (n.length < i) throw Error("Transaction data too short for claimed signature count");
	if (n.length < 100) throw Error("Transaction too short");
	let a = Buffer.from(e, "base64").slice(1, 65);
	return Nt.encode(a);
}
function d1(e) {
	let t = new Uint8Array(Buffer.from(e, "base64")), n = Array.from("TransactionData::").map((e) => e.charCodeAt(0)), r = new Uint8Array(n.length + t.length);
	r.set(n), r.set(t, n.length);
	let i = r1(r, { dkLen: 32 });
	return Nt.encode(i);
}
function f1(e) {
	let t = new Uint8Array(K_(p1(e)));
	return Nt.encode(t);
}
function p1(e) {
	if (e instanceof Uint8Array) return e;
	if (Array.isArray(e)) return new Uint8Array(e);
	if (typeof e == "object" && e && e.data) return new Uint8Array(Object.values(e.data));
	if (typeof e == "object" && e) return new Uint8Array(Object.values(e));
	throw Error("getNearUint8ArrayFromBytes: Unexpected result type from bytes array");
}
function m1(e) {
	let t = pp(Buffer.from(e, "base64")).txn;
	if (!t) throw Error("Invalid signed transaction: missing 'txn' field");
	let n = Zf(t), r = Buffer.from("TX"), i = Y_(Buffer.concat([r, Buffer.from(n)]));
	return jt.encode(i).replace(/=+$/, "");
}
function h1(e) {
	let t = [], n = BigInt(e);
	for (; n >= BigInt(128);) t.push(Number(n & BigInt(127) | BigInt(128))), n >>= BigInt(7);
	return t.push(Number(n)), Buffer.from(t);
}
function g1(e) {
	let t = Buffer.from(e.signed.bodyBytes, "base64"), n = Buffer.from(e.signed.authInfoBytes, "base64"), r = Buffer.from(e.signature.signature, "base64"), i = [];
	i.push(Buffer.from([10])), i.push(h1(t.length)), i.push(t), i.push(Buffer.from([18])), i.push(h1(n.length)), i.push(n), i.push(Buffer.from([26])), i.push(h1(r.length)), i.push(r);
	let a = K_(Buffer.concat(i));
	return Buffer.from(a).toString("hex").toUpperCase();
}
function _1(e) {
	let t = [];
	try {
		if (typeof e == "string") return t.push(e), t;
		if (typeof e != "object") return t;
		e != null && e.id && t.push(e.id);
		let n = e?.capabilities?.caip345?.transactionHashes;
		n && t.push(...n);
	} catch (e) {
		console.warn("getWalletSendCallsHashes failed: ", e);
	}
	return t;
}
var v1 = Object.defineProperty, y1 = Object.defineProperties, b1 = Object.getOwnPropertyDescriptors, x1 = Object.getOwnPropertySymbols, S1 = Object.prototype.hasOwnProperty, C1 = Object.prototype.propertyIsEnumerable, w1 = (e, t, n) => t in e ? v1(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, T1 = (e, t) => {
	for (var n in t || (t = {})) S1.call(t, n) && w1(e, n, t[n]);
	if (x1) for (var n of x1(t)) C1.call(t, n) && w1(e, n, t[n]);
	return e;
}, E1 = (e, t) => y1(e, b1(t)), D1 = "did:pkh:", O1 = {
	eip155: "Ethereum",
	solana: "Solana",
	bip122: "Bitcoin"
}, k1 = (e) => e ? O1[e] || e : "", A1 = (e) => e?.split(":"), j1 = (e) => {
	let t = e && A1(e);
	if (t) return e.includes(D1) ? t[3] : t[1];
}, M1 = (e) => {
	let t = e && A1(e);
	if (t) return e.includes(D1) ? t[2] : t[0];
}, N1 = (e) => {
	let t = e && A1(e);
	if (t) return t[2] + ":" + t[3];
}, P1 = (e) => {
	let t = e && A1(e);
	if (t) return t.pop();
};
async function F1(e) {
	let { cacao: t, projectId: n } = e, { s: r, p: i } = t, a = I1(i, i.iss);
	return await o1(P1(i.iss), a, r, N1(i.iss), n);
}
var I1 = (e, t) => {
	let n = M1(t);
	if (!n) throw Error("Invalid issuer: " + t);
	let r = `${e.domain} wants you to sign in with your ${k1(n)} account:`, i = P1(t);
	if (!e.aud && !e.uri) throw Error("Either `aud` or `uri` is required to construct the message");
	let a = e.statement || void 0, o = `URI: ${e.aud || e.uri}`, s = `Version: ${e.version}`, c = `Chain ID: ${j1(t)}`, l = `Nonce: ${e.nonce}`, u = `Issued At: ${e.iat}`, d = e.exp ? `Expiration Time: ${e.exp}` : void 0, f = e.nbf ? `Not Before: ${e.nbf}` : void 0, p = e.requestId ? `Request ID: ${e.requestId}` : void 0, m = e.resources ? `Resources:${e.resources.map((e) => `
- ${e}`).join("")}` : void 0, h = Z1(e.resources);
	if (h) {
		let e = U1(h);
		a = J1(a, e);
	}
	return [
		r,
		i,
		"",
		a,
		"",
		o,
		s,
		c,
		l,
		u,
		d,
		f,
		p,
		m
	].filter((e) => e != null).join("\n");
};
function L1(e) {
	return Buffer.from(JSON.stringify(e)).toString("base64");
}
function R1(e) {
	return JSON.parse(Buffer.from(e, "base64").toString("utf-8"));
}
function z1(e) {
	if (!e) throw Error("No recap provided, value is undefined");
	if (!e.att) throw Error("No `att` property found");
	let t = Object.keys(e.att);
	if (!(t != null && t.length)) throw Error("No resources found in `att` property");
	t.forEach((t) => {
		let n = e.att[t];
		if (Array.isArray(n) || typeof n != "object") throw Error(`Resource must be an object: ${t}`);
		if (!Object.keys(n).length) throw Error(`Resource object is empty: ${t}`);
		Object.keys(n).forEach((e) => {
			let t = n[e];
			if (!Array.isArray(t)) throw Error(`Ability limits ${e} must be an array of objects, found: ${t}`);
			if (!t.length) throw Error(`Value of ${e} is empty array, must be an array with objects`);
			t.forEach((t) => {
				if (typeof t != "object") throw Error(`Ability limits (${e}) must be an array of objects, found: ${t}`);
			});
		});
	});
}
function B1(e, t, n, r = {}) {
	return n?.sort((e, t) => e.localeCompare(t)), { att: { [e]: V1(t, n, r) } };
}
function V1(e, t, n = {}) {
	t = t?.sort((e, t) => e.localeCompare(t));
	let r = t.map((t) => ({ [`${e}/${t}`]: [n] }));
	return Object.assign({}, ...r);
}
function H1(e) {
	return z1(e), `urn:recap:${L1(e).replace(/=/g, "")}`;
}
function U1(e) {
	let t = R1(e.replace("urn:recap:", ""));
	return z1(t), t;
}
function W1(e, t, n) {
	return H1(B1(e, t, n));
}
function G1(e) {
	return e && e.includes("urn:recap:");
}
function K1(e, t) {
	return H1(q1(U1(e), U1(t)));
}
function q1(e, t) {
	z1(e), z1(t);
	let n = Object.keys(e.att).concat(Object.keys(t.att)).sort((e, t) => e.localeCompare(t)), r = { att: {} };
	return n.forEach((n) => {
		Object.keys(e.att?.[n] || {}).concat(Object.keys(t.att?.[n] || {})).sort((e, t) => e.localeCompare(t)).forEach((i) => {
			r.att[n] = E1(T1({}, r.att[n]), { [i]: e.att[n]?.[i] || t.att[n]?.[i] });
		});
	}), r;
}
function J1(e = "", t) {
	z1(t);
	let n = "I further authorize the stated URI to perform the following actions on my behalf: ";
	if (e.includes(n)) return e;
	let r = [], i = 0;
	Object.keys(t.att).forEach((e) => {
		let n = Object.keys(t.att[e]).map((e) => ({
			ability: e.split("/")[0],
			action: e.split("/")[1]
		}));
		n.sort((e, t) => e.action.localeCompare(t.action));
		let a = {};
		n.forEach((e) => {
			a[e.ability] || (a[e.ability] = []), a[e.ability].push(e.action);
		});
		let o = Object.keys(a).map((t) => (i++, `(${i}) '${t}': '${a[t].join("', '")}' for '${e}'.`));
		r.push(o.join(", ").replace(".,", "."));
	});
	let a = `${n}${r.join(" ")}`;
	return `${e ? e + " " : ""}${a}`;
}
function Y1(e) {
	let t = U1(e);
	z1(t);
	let n = t.att?.eip155;
	return n ? Object.keys(n).map((e) => e.split("/")[1]) : [];
}
function X1(e) {
	let t = U1(e);
	z1(t);
	let n = [];
	return Object.values(t.att).forEach((e) => {
		Object.values(e).forEach((e) => {
			var t;
			(t = e?.[0]) != null && t.chains && n.push(e[0].chains);
		});
	}), [...new Set(n.flat())];
}
function Z1(e) {
	if (!e) return;
	let t = e?.[e.length - 1];
	return G1(t) ? t : void 0;
}
function Q1(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function $1(e) {
	if (typeof e != "boolean") throw Error(`boolean expected, not ${e}`);
}
function e0(e) {
	if (!Number.isSafeInteger(e) || e < 0) throw Error("positive integer expected, got " + e);
}
function t0(e, ...t) {
	if (!Q1(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function n0(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function r0(e, t) {
	t0(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
function i0(e) {
	return new Uint32Array(e.buffer, e.byteOffset, Math.floor(e.byteLength / 4));
}
function a0(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function o0(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
var s0 = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function c0(e) {
	if (typeof e != "string") throw Error("string expected");
	return new Uint8Array(new TextEncoder().encode(e));
}
function l0(e) {
	if (typeof e == "string") e = c0(e);
	else if (Q1(e)) e = _0(e);
	else throw Error("Uint8Array expected, got " + typeof e);
	return e;
}
function u0(e, t) {
	if (typeof t != "object" || !t) throw Error("options must be defined");
	return Object.assign(e, t);
}
function d0(e, t) {
	if (e.length !== t.length) return !1;
	let n = 0;
	for (let r = 0; r < e.length; r++) n |= e[r] ^ t[r];
	return n === 0;
}
var f0 = (e, t) => {
	function n(n, ...r) {
		if (t0(n), !s0) throw Error("Non little-endian hardware is not yet supported");
		if (e.nonceLength !== void 0) {
			let t = r[0];
			if (!t) throw Error("nonce / iv required");
			e.varSizeNonce ? t0(t) : t0(t, e.nonceLength);
		}
		let i = e.tagLength;
		i && r[1] !== void 0 && t0(r[1]);
		let a = t(n, ...r), o = (e, t) => {
			if (t !== void 0) {
				if (e !== 2) throw Error("cipher output not supported");
				t0(t);
			}
		}, s = !1;
		return {
			encrypt(e, t) {
				if (s) throw Error("cannot encrypt() twice with same key + nonce");
				return s = !0, t0(e), o(a.encrypt.length, t), a.encrypt(e, t);
			},
			decrypt(e, t) {
				if (t0(e), i && e.length < i) throw Error("invalid ciphertext length: smaller than tagLength=" + i);
				return o(a.decrypt.length, t), a.decrypt(e, t);
			}
		};
	}
	return Object.assign(n, e), n;
};
function p0(e, t, n = !0) {
	if (t === void 0) return new Uint8Array(e);
	if (t.length !== e) throw Error("invalid output length, expected " + e + ", got: " + t.length);
	if (n && !g0(t)) throw Error("invalid output, must be aligned");
	return t;
}
function m0(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
function h0(e, t, n) {
	$1(n);
	let r = /* @__PURE__ */ new Uint8Array(16), i = o0(r);
	return m0(i, 0, BigInt(t), n), m0(i, 8, BigInt(e), n), r;
}
function g0(e) {
	return e.byteOffset % 4 == 0;
}
function _0(e) {
	return Uint8Array.from(e);
}
var v0 = (e) => Uint8Array.from(e.split("").map((e) => e.charCodeAt(0))), y0 = v0("expand 16-byte k"), b0 = v0("expand 32-byte k"), x0 = i0(y0), S0 = i0(b0);
function G(e, t) {
	return e << t | e >>> 32 - t;
}
function C0(e) {
	return e.byteOffset % 4 == 0;
}
var w0 = 64, T0 = 16, E0 = 2 ** 32 - 1, D0 = /* @__PURE__ */ new Uint32Array();
function O0(e, t, n, r, i, a, o, s) {
	let c = i.length, l = new Uint8Array(w0), u = i0(l), d = C0(i) && C0(a), f = d ? i0(i) : D0, p = d ? i0(a) : D0;
	for (let m = 0; m < c; o++) {
		if (e(t, n, r, u, o, s), o >= E0) throw Error("arx: counter overflow");
		let h = Math.min(w0, c - m);
		if (d && h === w0) {
			let e = m / 4;
			if (m % 4 != 0) throw Error("arx: invalid block position");
			for (let t = 0, n; t < T0; t++) n = e + t, p[n] = f[n] ^ u[t];
			m += w0;
		} else {
			for (let e = 0, t; e < h; e++) t = m + e, a[t] = i[t] ^ l[e];
			m += h;
		}
	}
}
function k0(e, t) {
	let { allowShortKeys: n, extendNonceFn: r, counterLength: i, counterRight: a, rounds: o } = u0({
		allowShortKeys: !1,
		counterLength: 8,
		counterRight: !1,
		rounds: 20
	}, t);
	if (typeof e != "function") throw Error("core must be a function");
	return e0(i), e0(o), $1(a), $1(n), (t, s, c, l, u = 0) => {
		t0(t), t0(s), t0(c);
		let d = c.length;
		if (l === void 0 && (l = new Uint8Array(d)), t0(l), e0(u), u < 0 || u >= E0) throw Error("arx: counter overflow");
		if (l.length < d) throw Error(`arx: output (${l.length}) is shorter than data (${d})`);
		let f = [], p = t.length, m, h;
		if (p === 32) f.push(m = _0(t)), h = S0;
		else if (p === 16 && n) m = /* @__PURE__ */ new Uint8Array(32), m.set(t), m.set(t, 16), h = x0, f.push(m);
		else throw Error(`arx: invalid 32-byte key, got length=${p}`);
		C0(s) || f.push(s = _0(s));
		let g = i0(m);
		if (r) {
			if (s.length !== 24) throw Error("arx: extended nonce must be 24 bytes");
			r(h, g, i0(s.subarray(0, 16)), g), s = s.subarray(16);
		}
		let _ = 16 - i;
		if (_ !== s.length) throw Error(`arx: nonce must be ${_} or 16 bytes`);
		if (_ !== 12) {
			let e = /* @__PURE__ */ new Uint8Array(12);
			e.set(s, a ? 0 : 12 - s.length), s = e, f.push(s);
		}
		let v = i0(s);
		return O0(e, h, g, v, c, l, u, o), a0(...f), l;
	};
}
var A0 = (e, t) => e[t++] & 255 | (e[t++] & 255) << 8, j0 = class {
	constructor(e) {
		this.blockLen = 16, this.outputLen = 16, this.buffer = /* @__PURE__ */ new Uint8Array(16), this.r = /* @__PURE__ */ new Uint16Array(10), this.h = /* @__PURE__ */ new Uint16Array(10), this.pad = /* @__PURE__ */ new Uint16Array(8), this.pos = 0, this.finished = !1, e = l0(e), t0(e, 32);
		let t = A0(e, 0), n = A0(e, 2), r = A0(e, 4), i = A0(e, 6), a = A0(e, 8), o = A0(e, 10), s = A0(e, 12), c = A0(e, 14);
		this.r[0] = t & 8191, this.r[1] = (t >>> 13 | n << 3) & 8191, this.r[2] = (n >>> 10 | r << 6) & 7939, this.r[3] = (r >>> 7 | i << 9) & 8191, this.r[4] = (i >>> 4 | a << 12) & 255, this.r[5] = a >>> 1 & 8190, this.r[6] = (a >>> 14 | o << 2) & 8191, this.r[7] = (o >>> 11 | s << 5) & 8065, this.r[8] = (s >>> 8 | c << 8) & 8191, this.r[9] = c >>> 5 & 127;
		for (let t = 0; t < 8; t++) this.pad[t] = A0(e, 16 + 2 * t);
	}
	process(e, t, n = !1) {
		let r = n ? 0 : 2048, { h: i, r: a } = this, o = a[0], s = a[1], c = a[2], l = a[3], u = a[4], d = a[5], f = a[6], p = a[7], m = a[8], h = a[9], g = A0(e, t + 0), _ = A0(e, t + 2), v = A0(e, t + 4), y = A0(e, t + 6), b = A0(e, t + 8), x = A0(e, t + 10), S = A0(e, t + 12), C = A0(e, t + 14), w = i[0] + (g & 8191), T = i[1] + ((g >>> 13 | _ << 3) & 8191), E = i[2] + ((_ >>> 10 | v << 6) & 8191), D = i[3] + ((v >>> 7 | y << 9) & 8191), O = i[4] + ((y >>> 4 | b << 12) & 8191), k = i[5] + (b >>> 1 & 8191), A = i[6] + ((b >>> 14 | x << 2) & 8191), j = i[7] + ((x >>> 11 | S << 5) & 8191), M = i[8] + ((S >>> 8 | C << 8) & 8191), N = i[9] + (C >>> 5 | r), P = 0, F = P + w * o + 5 * h * T + 5 * m * E + 5 * p * D + 5 * f * O;
		P = F >>> 13, F &= 8191, F += 5 * d * k + 5 * u * A + 5 * l * j + 5 * c * M + 5 * s * N, P += F >>> 13, F &= 8191;
		let I = P + w * s + T * o + 5 * h * E + 5 * m * D + 5 * p * O;
		P = I >>> 13, I &= 8191, I += 5 * f * k + 5 * d * A + 5 * u * j + 5 * l * M + 5 * c * N, P += I >>> 13, I &= 8191;
		let L = P + w * c + T * s + E * o + 5 * h * D + 5 * m * O;
		P = L >>> 13, L &= 8191, L += 5 * p * k + 5 * f * A + 5 * d * j + 5 * u * M + 5 * l * N, P += L >>> 13, L &= 8191;
		let R = P + w * l + T * c + E * s + D * o + 5 * h * O;
		P = R >>> 13, R &= 8191, R += 5 * m * k + 5 * p * A + 5 * f * j + 5 * d * M + 5 * u * N, P += R >>> 13, R &= 8191;
		let ee = P + w * u + T * l + E * c + D * s + O * o;
		P = ee >>> 13, ee &= 8191, ee += 5 * h * k + 5 * m * A + 5 * p * j + 5 * f * M + 5 * d * N, P += ee >>> 13, ee &= 8191;
		let te = P + w * d + T * u + E * l + D * c + O * s;
		P = te >>> 13, te &= 8191, te += k * o + 5 * h * A + 5 * m * j + 5 * p * M + 5 * f * N, P += te >>> 13, te &= 8191;
		let ne = P + w * f + T * d + E * u + D * l + O * c;
		P = ne >>> 13, ne &= 8191, ne += k * s + A * o + 5 * h * j + 5 * m * M + 5 * p * N, P += ne >>> 13, ne &= 8191;
		let re = P + w * p + T * f + E * d + D * u + O * l;
		P = re >>> 13, re &= 8191, re += k * c + A * s + j * o + 5 * h * M + 5 * m * N, P += re >>> 13, re &= 8191;
		let ie = P + w * m + T * p + E * f + D * d + O * u;
		P = ie >>> 13, ie &= 8191, ie += k * l + A * c + j * s + M * o + 5 * h * N, P += ie >>> 13, ie &= 8191;
		let ae = P + w * h + T * m + E * p + D * f + O * d;
		P = ae >>> 13, ae &= 8191, ae += k * u + A * l + j * c + M * s + N * o, P += ae >>> 13, ae &= 8191, P = (P << 2) + P | 0, P = P + F | 0, F = P & 8191, P >>>= 13, I += P, i[0] = F, i[1] = I, i[2] = L, i[3] = R, i[4] = ee, i[5] = te, i[6] = ne, i[7] = re, i[8] = ie, i[9] = ae;
	}
	finalize() {
		let { h: e, pad: t } = this, n = /* @__PURE__ */ new Uint16Array(10), r = e[1] >>> 13;
		e[1] &= 8191;
		for (let t = 2; t < 10; t++) e[t] += r, r = e[t] >>> 13, e[t] &= 8191;
		e[0] += r * 5, r = e[0] >>> 13, e[0] &= 8191, e[1] += r, r = e[1] >>> 13, e[1] &= 8191, e[2] += r, n[0] = e[0] + 5, r = n[0] >>> 13, n[0] &= 8191;
		for (let t = 1; t < 10; t++) n[t] = e[t] + r, r = n[t] >>> 13, n[t] &= 8191;
		n[9] -= 8192;
		let i = (r ^ 1) - 1;
		for (let e = 0; e < 10; e++) n[e] &= i;
		i = ~i;
		for (let t = 0; t < 10; t++) e[t] = e[t] & i | n[t];
		e[0] = (e[0] | e[1] << 13) & 65535, e[1] = (e[1] >>> 3 | e[2] << 10) & 65535, e[2] = (e[2] >>> 6 | e[3] << 7) & 65535, e[3] = (e[3] >>> 9 | e[4] << 4) & 65535, e[4] = (e[4] >>> 12 | e[5] << 1 | e[6] << 14) & 65535, e[5] = (e[6] >>> 2 | e[7] << 11) & 65535, e[6] = (e[7] >>> 5 | e[8] << 8) & 65535, e[7] = (e[8] >>> 8 | e[9] << 5) & 65535;
		let a = e[0] + t[0];
		e[0] = a & 65535;
		for (let n = 1; n < 8; n++) a = (e[n] + t[n] | 0) + (a >>> 16) | 0, e[n] = a & 65535;
		a0(n);
	}
	update(e) {
		n0(this), e = l0(e), t0(e);
		let { buffer: t, blockLen: n } = this, r = e.length;
		for (let i = 0; i < r;) {
			let a = Math.min(n - this.pos, r - i);
			if (a === n) for (; n <= r - i; i += n) this.process(e, i);
			else t.set(e.subarray(i, i + a), this.pos), this.pos += a, i += a, this.pos === n && (this.process(t, 0, !1), this.pos = 0);
		}
		return this;
	}
	destroy() {
		a0(this.h, this.r, this.buffer, this.pad);
	}
	digestInto(e) {
		n0(this), r0(e, this), this.finished = !0;
		let { buffer: t, h: n } = this, { pos: r } = this;
		if (r) {
			for (t[r++] = 1; r < 16; r++) t[r] = 0;
			this.process(t, 0, !0);
		}
		this.finalize();
		let i = 0;
		for (let t = 0; t < 8; t++) e[i++] = n[t] >>> 0, e[i++] = n[t] >>> 8;
		return e;
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
};
function M0(e) {
	let t = (t, n) => e(n).update(l0(t)).digest(), n = e(/* @__PURE__ */ new Uint8Array(32));
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = (t) => e(t), t;
}
var N0 = M0((e) => new j0(e));
function P0(e, t, n, r, i, a = 20) {
	let o = e[0], s = e[1], c = e[2], l = e[3], u = t[0], d = t[1], f = t[2], p = t[3], m = t[4], h = t[5], g = t[6], _ = t[7], v = i, y = n[0], b = n[1], x = n[2], S = o, C = s, w = c, T = l, E = u, D = d, O = f, k = p, A = m, j = h, M = g, N = _, P = v, F = y, I = b, L = x;
	for (let e = 0; e < a; e += 2) S = S + E | 0, P = G(P ^ S, 16), A = A + P | 0, E = G(E ^ A, 12), S = S + E | 0, P = G(P ^ S, 8), A = A + P | 0, E = G(E ^ A, 7), C = C + D | 0, F = G(F ^ C, 16), j = j + F | 0, D = G(D ^ j, 12), C = C + D | 0, F = G(F ^ C, 8), j = j + F | 0, D = G(D ^ j, 7), w = w + O | 0, I = G(I ^ w, 16), M = M + I | 0, O = G(O ^ M, 12), w = w + O | 0, I = G(I ^ w, 8), M = M + I | 0, O = G(O ^ M, 7), T = T + k | 0, L = G(L ^ T, 16), N = N + L | 0, k = G(k ^ N, 12), T = T + k | 0, L = G(L ^ T, 8), N = N + L | 0, k = G(k ^ N, 7), S = S + D | 0, L = G(L ^ S, 16), M = M + L | 0, D = G(D ^ M, 12), S = S + D | 0, L = G(L ^ S, 8), M = M + L | 0, D = G(D ^ M, 7), C = C + O | 0, P = G(P ^ C, 16), N = N + P | 0, O = G(O ^ N, 12), C = C + O | 0, P = G(P ^ C, 8), N = N + P | 0, O = G(O ^ N, 7), w = w + k | 0, F = G(F ^ w, 16), A = A + F | 0, k = G(k ^ A, 12), w = w + k | 0, F = G(F ^ w, 8), A = A + F | 0, k = G(k ^ A, 7), T = T + E | 0, I = G(I ^ T, 16), j = j + I | 0, E = G(E ^ j, 12), T = T + E | 0, I = G(I ^ T, 8), j = j + I | 0, E = G(E ^ j, 7);
	let R = 0;
	r[R++] = o + S | 0, r[R++] = s + C | 0, r[R++] = c + w | 0, r[R++] = l + T | 0, r[R++] = u + E | 0, r[R++] = d + D | 0, r[R++] = f + O | 0, r[R++] = p + k | 0, r[R++] = m + A | 0, r[R++] = h + j | 0, r[R++] = g + M | 0, r[R++] = _ + N | 0, r[R++] = v + P | 0, r[R++] = y + F | 0, r[R++] = b + I | 0, r[R++] = x + L | 0;
}
var F0 = k0(P0, {
	counterRight: !1,
	counterLength: 4,
	allowShortKeys: !1
}), I0 = /* @__PURE__ */ new Uint8Array(16), L0 = (e, t) => {
	e.update(t);
	let n = t.length % 16;
	n && e.update(I0.subarray(n));
}, R0 = /* @__PURE__ */ new Uint8Array(32);
function z0(e, t, n, r, i) {
	let a = e(t, n, R0), o = N0.create(a);
	i && L0(o, i), L0(o, r);
	let s = h0(r.length, i ? i.length : 0, !0);
	o.update(s);
	let c = o.digest();
	return a0(a, s), c;
}
var B0 = f0({
	blockSize: 64,
	nonceLength: 12,
	tagLength: 16
}, ((e) => (t, n, r) => ({
	encrypt(i, a) {
		let o = i.length;
		a = p0(o + 16, a, !1), a.set(i);
		let s = a.subarray(0, -16);
		e(t, n, s, s, 1);
		let c = z0(e, t, n, s, r);
		return a.set(c, o), a0(c), a;
	},
	decrypt(i, a) {
		a = p0(i.length - 16, a, !1);
		let o = i.subarray(0, -16), s = i.subarray(-16), c = z0(e, t, n, o, r);
		if (!d0(s, c)) throw Error("invalid tag");
		return a.set(i.subarray(0, -16)), e(t, n, a, a, 1), a0(c), a;
	}
}))(F0)), V0 = class extends o_ {
	constructor(e, t) {
		super(), this.finished = !1, this.destroyed = !1, zg(e);
		let n = i_(t);
		if (this.iHash = e.create(), typeof this.iHash.update != "function") throw Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
		let r = this.blockLen, i = new Uint8Array(r);
		i.set(n.length > r ? e.create().update(n).digest() : n);
		for (let e = 0; e < i.length; e++) i[e] ^= 54;
		this.iHash.update(i), this.oHash = e.create();
		for (let e = 0; e < i.length; e++) i[e] ^= 106;
		this.oHash.update(i), Ug(i);
	}
	update(e) {
		return Bg(this), this.iHash.update(e), this;
	}
	digestInto(e) {
		Bg(this), Rg(e, this.outputLen), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
	}
	digest() {
		let e = new Uint8Array(this.oHash.outputLen);
		return this.digestInto(e), e;
	}
	_cloneInto(e) {
		e || (e = Object.create(Object.getPrototypeOf(this), {}));
		let { oHash: t, iHash: n, finished: r, destroyed: i, blockLen: a, outputLen: o } = this;
		return e = e, e.finished = r, e.destroyed = i, e.blockLen = a, e.outputLen = o, e.oHash = t._cloneInto(e.oHash), e.iHash = n._cloneInto(e.iHash), e;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
	}
}, H0 = (e, t, n) => new V0(e, t).update(n).digest();
H0.create = (e, t) => new V0(e, t);
function U0(e, t, n) {
	return zg(e), n === void 0 && (n = new Uint8Array(e.outputLen)), H0(e, i_(n), i_(t));
}
var W0 = Uint8Array.from([0]), G0 = Uint8Array.of();
function K0(e, t, n, r = 32) {
	zg(e), Lg(r);
	let i = e.outputLen;
	if (r > 255 * i) throw Error("Length should be <= 255*HashLen");
	let a = Math.ceil(r / i);
	n === void 0 && (n = G0);
	let o = new Uint8Array(a * i), s = H0.create(e, t), c = s._cloneInto(), l = new Uint8Array(s.outputLen);
	for (let e = 0; e < a; e++) W0[0] = e + 1, c.update(e === 0 ? G0 : l).update(n).update(W0).digestInto(l), o.set(l, i * e), s._cloneInto(c);
	return s.destroy(), c.destroy(), Ug(l, W0), o.slice(0, r);
}
var q0 = (e, t, n, r, i) => K0(e, U0(e, t, n), r, i), J0 = K_, Y0 = BigInt(0), X0 = BigInt(1);
function Z0(e, t = "") {
	if (typeof e != "boolean") {
		let n = t && `"${t}"`;
		throw Error(n + "expected boolean, got type=" + typeof e);
	}
	return e;
}
function Q0(e, t, n = "") {
	let r = Ig(e), i = e?.length, a = t !== void 0;
	if (!r || a && i !== t) {
		let o = n && `"${n}" `, s = a ? ` of length ${t}` : "", c = r ? `length=${i}` : `type=${typeof e}`;
		throw Error(o + "expected Uint8Array" + s + ", got " + c);
	}
	return e;
}
function $0(e) {
	let t = e.toString(16);
	return t.length & 1 ? "0" + t : t;
}
function ev(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	return e === "" ? Y0 : BigInt("0x" + e);
}
function tv(e) {
	return ev($g(e));
}
function nv(e) {
	return Rg(e), ev($g(Uint8Array.from(e).reverse()));
}
function rv(e, t) {
	return n_(e.toString(16).padStart(t * 2, "0"));
}
function iv(e, t) {
	return rv(e, t).reverse();
}
function av(e, t, n) {
	let r;
	if (typeof t == "string") try {
		r = n_(t);
	} catch (t) {
		throw Error(e + " must be hex string or Uint8Array, cause: " + t);
	}
	else if (Ig(t)) r = Uint8Array.from(t);
	else throw Error(e + " must be hex string or Uint8Array");
	let i = r.length;
	if (typeof n == "number" && i !== n) throw Error(e + " of length " + n + " expected, got " + i);
	return r;
}
var ov = (e) => typeof e == "bigint" && Y0 <= e;
function sv(e, t, n) {
	return ov(e) && ov(t) && ov(n) && t <= e && e < n;
}
function cv(e, t, n, r) {
	if (!sv(t, n, r)) throw Error("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function lv(e) {
	let t = 0;
	for (; e > Y0; e >>= X0, t += 1);
	return t;
}
var uv = (e) => (X0 << BigInt(e)) - X0;
function dv(e, t, n) {
	if (typeof e != "number" || e < 2) throw Error("hashLen must be a number");
	if (typeof t != "number" || t < 2) throw Error("qByteLen must be a number");
	if (typeof n != "function") throw Error("hmacFn must be a function");
	let r = (e) => new Uint8Array(e), i = (e) => Uint8Array.of(e), a = r(e), o = r(e), s = 0, c = () => {
		a.fill(1), o.fill(0), s = 0;
	}, l = (...e) => n(o, a, ...e), u = (e = r(0)) => {
		o = l(i(0), e), a = l(), e.length !== 0 && (o = l(i(1), e), a = l());
	}, d = () => {
		if (s++ >= 1e3) throw Error("drbg: tried 1000 values");
		let e = 0, n = [];
		for (; e < t;) {
			a = l();
			let t = a.slice();
			n.push(t), e += a.length;
		}
		return a_(...n);
	};
	return (e, t) => {
		c(), u(e);
		let n;
		for (; !(n = t(d()));) u();
		return c(), n;
	};
}
function fv(e, t, n = {}) {
	if (!e || typeof e != "object") throw Error("expected valid options object");
	function r(t, n, r) {
		let i = e[t];
		if (r && i === void 0) return;
		let a = typeof i;
		if (a !== n || i === null) throw Error(`param "${t}" is invalid: expected ${n}, got ${a}`);
	}
	Object.entries(t).forEach(([e, t]) => r(e, t, !1)), Object.entries(n).forEach(([e, t]) => r(e, t, !0));
}
function pv(e) {
	let t = /* @__PURE__ */ new WeakMap();
	return (n, ...r) => {
		let i = t.get(n);
		if (i !== void 0) return i;
		let a = e(n, ...r);
		return t.set(n, a), a;
	};
}
var mv = BigInt(0), hv = BigInt(1), gv = BigInt(2), _v = BigInt(3), vv = BigInt(4), yv = BigInt(5), bv = BigInt(7), xv = BigInt(8), Sv = BigInt(9), Cv = BigInt(16);
function wv(e, t) {
	let n = e % t;
	return n >= mv ? n : t + n;
}
function Tv(e, t, n) {
	let r = e;
	for (; t-- > mv;) r *= r, r %= n;
	return r;
}
function Ev(e, t) {
	if (e === mv) throw Error("invert: expected non-zero number");
	if (t <= mv) throw Error("invert: expected positive modulus, got " + t);
	let n = wv(e, t), r = t, i = mv, a = hv;
	for (; n !== mv;) {
		let e = r / n, t = r % n, o = i - a * e;
		r = n, n = t, i = a, a = o;
	}
	if (r !== hv) throw Error("invert: does not exist");
	return wv(i, t);
}
function Dv(e, t, n) {
	if (!e.eql(e.sqr(t), n)) throw Error("Cannot find square root");
}
function Ov(e, t) {
	let n = (e.ORDER + hv) / vv, r = e.pow(t, n);
	return Dv(e, r, t), r;
}
function kv(e, t) {
	let n = (e.ORDER - yv) / xv, r = e.mul(t, gv), i = e.pow(r, n), a = e.mul(t, i), o = e.mul(e.mul(a, gv), i), s = e.mul(a, e.sub(o, e.ONE));
	return Dv(e, s, t), s;
}
function Av(e) {
	let t = zv(e), n = jv(e), r = n(t, t.neg(t.ONE)), i = n(t, r), a = n(t, t.neg(r)), o = (e + bv) / Cv;
	return (e, t) => {
		let n = e.pow(t, o), s = e.mul(n, r), c = e.mul(n, i), l = e.mul(n, a), u = e.eql(e.sqr(s), t), d = e.eql(e.sqr(c), t);
		n = e.cmov(n, s, u), s = e.cmov(l, c, d);
		let f = e.eql(e.sqr(s), t), p = e.cmov(n, s, f);
		return Dv(e, p, t), p;
	};
}
function jv(e) {
	if (e < _v) throw Error("sqrt is not defined for small field");
	let t = e - hv, n = 0;
	for (; t % gv === mv;) t /= gv, n++;
	let r = gv, i = zv(e);
	for (; Lv(i, r) === 1;) if (r++ > 1e3) throw Error("Cannot find square root: probably non-prime P");
	if (n === 1) return Ov;
	let a = i.pow(r, t), o = (t + hv) / gv;
	return function(e, r) {
		if (e.is0(r)) return r;
		if (Lv(e, r) !== 1) throw Error("Cannot find square root");
		let i = n, s = e.mul(e.ONE, a), c = e.pow(r, t), l = e.pow(r, o);
		for (; !e.eql(c, e.ONE);) {
			if (e.is0(c)) return e.ZERO;
			let t = 1, n = e.sqr(c);
			for (; !e.eql(n, e.ONE);) if (t++, n = e.sqr(n), t === i) throw Error("Cannot find square root");
			let r = hv << BigInt(i - t - 1), a = e.pow(s, r);
			i = t, s = e.sqr(a), c = e.mul(c, s), l = e.mul(l, a);
		}
		return l;
	};
}
function Mv(e) {
	return e % vv === _v ? Ov : e % xv === yv ? kv : e % Cv === Sv ? Av(e) : jv(e);
}
var Nv = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function Pv(e) {
	return fv(e, Nv.reduce((e, t) => (e[t] = "function", e), {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "number",
		BITS: "number"
	})), e;
}
function Fv(e, t, n) {
	if (n < mv) throw Error("invalid exponent, negatives unsupported");
	if (n === mv) return e.ONE;
	if (n === hv) return t;
	let r = e.ONE, i = t;
	for (; n > mv;) n & hv && (r = e.mul(r, i)), i = e.sqr(i), n >>= hv;
	return r;
}
function Iv(e, t, n = !1) {
	let r = Array(t.length).fill(n ? e.ZERO : void 0), i = t.reduce((t, n, i) => e.is0(n) ? t : (r[i] = t, e.mul(t, n)), e.ONE), a = e.inv(i);
	return t.reduceRight((t, n, i) => e.is0(n) ? t : (r[i] = e.mul(t, r[i]), e.mul(t, n)), a), r;
}
function Lv(e, t) {
	let n = (e.ORDER - hv) / gv, r = e.pow(t, n), i = e.eql(r, e.ONE), a = e.eql(r, e.ZERO), o = e.eql(r, e.neg(e.ONE));
	if (!i && !a && !o) throw Error("invalid Legendre symbol result");
	return i ? 1 : a ? 0 : -1;
}
function Rv(e, t) {
	t !== void 0 && Lg(t);
	let n = t === void 0 ? e.toString(2).length : t;
	return {
		nBitLength: n,
		nByteLength: Math.ceil(n / 8)
	};
}
function zv(e, t, n = !1, r = {}) {
	if (e <= mv) throw Error("invalid field: expected ORDER > 0, got " + e);
	let i, a, o = !1, s;
	if (typeof t == "object" && t) {
		if (r.sqrt || n) throw Error("cannot specify opts in two arguments");
		let e = t;
		e.BITS && (i = e.BITS), e.sqrt && (a = e.sqrt), typeof e.isLE == "boolean" && (n = e.isLE), typeof e.modFromBytes == "boolean" && (o = e.modFromBytes), s = e.allowedLengths;
	} else typeof t == "number" && (i = t), r.sqrt && (a = r.sqrt);
	let { nBitLength: c, nByteLength: l } = Rv(e, i);
	if (l > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
	let u, d = Object.freeze({
		ORDER: e,
		isLE: n,
		BITS: c,
		BYTES: l,
		MASK: uv(c),
		ZERO: mv,
		ONE: hv,
		allowedLengths: s,
		create: (t) => wv(t, e),
		isValid: (t) => {
			if (typeof t != "bigint") throw Error("invalid field element: expected bigint, got " + typeof t);
			return mv <= t && t < e;
		},
		is0: (e) => e === mv,
		isValidNot0: (e) => !d.is0(e) && d.isValid(e),
		isOdd: (e) => (e & hv) === hv,
		neg: (t) => wv(-t, e),
		eql: (e, t) => e === t,
		sqr: (t) => wv(t * t, e),
		add: (t, n) => wv(t + n, e),
		sub: (t, n) => wv(t - n, e),
		mul: (t, n) => wv(t * n, e),
		pow: (e, t) => Fv(d, e, t),
		div: (t, n) => wv(t * Ev(n, e), e),
		sqrN: (e) => e * e,
		addN: (e, t) => e + t,
		subN: (e, t) => e - t,
		mulN: (e, t) => e * t,
		inv: (t) => Ev(t, e),
		sqrt: a || ((t) => (u || (u = Mv(e)), u(d, t))),
		toBytes: (e) => n ? iv(e, l) : rv(e, l),
		fromBytes: (t, r = !0) => {
			if (s) {
				if (!s.includes(t.length) || t.length > l) throw Error("Field.fromBytes: expected " + s + " bytes, got " + t.length);
				let e = new Uint8Array(l);
				e.set(t, n ? 0 : e.length - t.length), t = e;
			}
			if (t.length !== l) throw Error("Field.fromBytes: expected " + l + " bytes, got " + t.length);
			let i = n ? nv(t) : tv(t);
			if (o && (i = wv(i, e)), !r && !d.isValid(i)) throw Error("invalid field element: outside of range 0..ORDER");
			return i;
		},
		invertBatch: (e) => Iv(d, e),
		cmov: (e, t, n) => n ? t : e
	});
	return Object.freeze(d);
}
function Bv(e) {
	if (typeof e != "bigint") throw Error("field order must be bigint");
	let t = e.toString(2).length;
	return Math.ceil(t / 8);
}
function Vv(e) {
	let t = Bv(e);
	return t + Math.ceil(t / 2);
}
function Hv(e, t, n = !1) {
	let r = e.length, i = Bv(t), a = Vv(t);
	if (r < 16 || r < a || r > 1024) throw Error("expected " + a + "-1024 bytes of input, got " + r);
	let o = wv(n ? nv(e) : tv(e), t - hv) + hv;
	return n ? iv(o, i) : rv(o, i);
}
var Uv = BigInt(0), Wv = BigInt(1);
function Gv(e, t) {
	let n = t.negate();
	return e ? n : t;
}
function Kv(e, t) {
	let n = Iv(e.Fp, t.map((e) => e.Z));
	return t.map((t, r) => e.fromAffine(t.toAffine(n[r])));
}
function qv(e, t) {
	if (!Number.isSafeInteger(e) || e <= 0 || e > t) throw Error("invalid window size, expected [1.." + t + "], got W=" + e);
}
function Jv(e, t) {
	qv(e, t);
	let n = Math.ceil(t / e) + 1, r = 2 ** (e - 1), i = 2 ** e;
	return {
		windows: n,
		windowSize: r,
		mask: uv(e),
		maxNumber: i,
		shiftBy: BigInt(e)
	};
}
function Yv(e, t, n) {
	let { windowSize: r, mask: i, maxNumber: a, shiftBy: o } = n, s = Number(e & i), c = e >> o;
	s > r && (s -= a, c += Wv);
	let l = t * r, u = l + Math.abs(s) - 1, d = s === 0, f = s < 0, p = t % 2 != 0;
	return {
		nextN: c,
		offset: u,
		isZero: d,
		isNeg: f,
		isNegF: p,
		offsetF: l
	};
}
function Xv(e, t) {
	if (!Array.isArray(e)) throw Error("array expected");
	e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
function Zv(e, t) {
	if (!Array.isArray(e)) throw Error("array of scalars expected");
	e.forEach((e, n) => {
		if (!t.isValid(e)) throw Error("invalid scalar at index " + n);
	});
}
var Qv = /* @__PURE__ */ new WeakMap(), $v = /* @__PURE__ */ new WeakMap();
function ey(e) {
	return $v.get(e) || 1;
}
function ty(e) {
	if (e !== Uv) throw Error("invalid wNAF");
}
var ny = class {
	constructor(e, t) {
		this.BASE = e.BASE, this.ZERO = e.ZERO, this.Fn = e.Fn, this.bits = t;
	}
	_unsafeLadder(e, t, n = this.ZERO) {
		let r = e;
		for (; t > Uv;) t & Wv && (n = n.add(r)), r = r.double(), t >>= Wv;
		return n;
	}
	precomputeWindow(e, t) {
		let { windows: n, windowSize: r } = Jv(t, this.bits), i = [], a = e, o = a;
		for (let e = 0; e < n; e++) {
			o = a, i.push(o);
			for (let e = 1; e < r; e++) o = o.add(a), i.push(o);
			a = o.double();
		}
		return i;
	}
	wNAF(e, t, n) {
		if (!this.Fn.isValid(n)) throw Error("invalid scalar");
		let r = this.ZERO, i = this.BASE, a = Jv(e, this.bits);
		for (let e = 0; e < a.windows; e++) {
			let { nextN: o, offset: s, isZero: c, isNeg: l, isNegF: u, offsetF: d } = Yv(n, e, a);
			n = o, c ? i = i.add(Gv(u, t[d])) : r = r.add(Gv(l, t[s]));
		}
		return ty(n), {
			p: r,
			f: i
		};
	}
	wNAFUnsafe(e, t, n, r = this.ZERO) {
		let i = Jv(e, this.bits);
		for (let e = 0; e < i.windows && n !== Uv; e++) {
			let { nextN: a, offset: o, isZero: s, isNeg: c } = Yv(n, e, i);
			if (n = a, !s) {
				let e = t[o];
				r = r.add(c ? e.negate() : e);
			}
		}
		return ty(n), r;
	}
	getPrecomputes(e, t, n) {
		let r = Qv.get(t);
		return r || (r = this.precomputeWindow(t, e), e !== 1 && (typeof n == "function" && (r = n(r)), Qv.set(t, r))), r;
	}
	cached(e, t, n) {
		let r = ey(e);
		return this.wNAF(r, this.getPrecomputes(r, e, n), t);
	}
	unsafe(e, t, n, r) {
		let i = ey(e);
		return i === 1 ? this._unsafeLadder(e, t, r) : this.wNAFUnsafe(i, this.getPrecomputes(i, e, n), t, r);
	}
	createCache(e, t) {
		qv(t, this.bits), $v.set(e, t), Qv.delete(e);
	}
	hasCache(e) {
		return ey(e) !== 1;
	}
};
function ry(e, t, n, r) {
	let i = t, a = e.ZERO, o = e.ZERO;
	for (; n > Uv || r > Uv;) n & Wv && (a = a.add(i)), r & Wv && (o = o.add(i)), i = i.double(), n >>= Wv, r >>= Wv;
	return {
		p1: a,
		p2: o
	};
}
function iy(e, t, n, r) {
	Xv(n, e), Zv(r, t);
	let i = n.length, a = r.length;
	if (i !== a) throw Error("arrays of points and scalars must have equal length");
	let o = e.ZERO, s = lv(BigInt(i)), c = 1;
	s > 12 ? c = s - 3 : s > 4 ? c = s - 2 : s > 0 && (c = 2);
	let l = uv(c), u = Array(Number(l) + 1).fill(o), d = Math.floor((t.BITS - 1) / c) * c, f = o;
	for (let e = d; e >= 0; e -= c) {
		u.fill(o);
		for (let t = 0; t < a; t++) {
			let i = r[t], a = Number(i >> BigInt(e) & l);
			u[a] = u[a].add(n[t]);
		}
		let t = o;
		for (let e = u.length - 1, n = o; e > 0; e--) n = n.add(u[e]), t = t.add(n);
		if (f = f.add(t), e !== 0) for (let e = 0; e < c; e++) f = f.double();
	}
	return f;
}
function ay(e, t, n) {
	if (t) {
		if (t.ORDER !== e) throw Error("Field.ORDER must match order: Fp == p, Fn == n");
		return Pv(t), t;
	}
	return zv(e, { isLE: n });
}
function oy(e, t, n = {}, r) {
	if (r === void 0 && (r = e === "edwards"), !t || typeof t != "object") throw Error(`expected valid ${e} CURVE object`);
	for (let e of [
		"p",
		"n",
		"h"
	]) {
		let n = t[e];
		if (!(typeof n == "bigint" && n > Uv)) throw Error(`CURVE.${e} must be positive bigint`);
	}
	let i = ay(t.p, n.Fp, r), a = ay(t.n, n.Fn, r), o = [
		"Gx",
		"Gy",
		"a",
		e === "weierstrass" ? "b" : "d"
	];
	for (let e of o) if (!i.isValid(t[e])) throw Error(`CURVE.${e} must be valid field element of CURVE.Fp`);
	return t = Object.freeze(Object.assign({}, t)), {
		CURVE: t,
		Fp: i,
		Fn: a
	};
}
r_("HashToScalar-");
var sy = BigInt(0), cy = BigInt(1), ly = BigInt(2);
function uy(e) {
	return fv(e, {
		adjustScalarBytes: "function",
		powPminus2: "function"
	}), Object.freeze({ ...e });
}
function dy(e) {
	let { P: t, type: n, adjustScalarBytes: r, powPminus2: i, randomBytes: a } = uy(e), o = n === "x25519";
	if (!o && n !== "x448") throw Error("invalid type");
	let s = a || l_, c = o ? 255 : 448, l = o ? 32 : 56, u = BigInt(o ? 9 : 5), d = BigInt(o ? 121665 : 39081), f = o ? ly ** BigInt(254) : ly ** BigInt(447), p = f + (o ? BigInt(8) * ly ** BigInt(251) - cy : BigInt(4) * ly ** BigInt(445) - cy) + cy, m = (e) => wv(e, t), h = g(u);
	function g(e) {
		return iv(m(e), l);
	}
	function _(e) {
		let t = av("u coordinate", e, l);
		return o && (t[31] &= 127), m(nv(t));
	}
	function v(e) {
		return nv(r(av("scalar", e, l)));
	}
	function y(e, t) {
		let n = S(_(t), v(e));
		if (n === sy) throw Error("invalid private or public key received");
		return g(n);
	}
	function b(e) {
		return y(e, h);
	}
	function x(e, t, n) {
		let r = m(e * (t - n));
		return t = m(t - r), n = m(n + r), {
			x_2: t,
			x_3: n
		};
	}
	function S(e, n) {
		cv("u", e, sy, t), cv("scalar", n, f, p);
		let r = n, a = e, o = cy, s = sy, l = e, u = cy, h = sy;
		for (let e = BigInt(c - 1); e >= sy; e--) {
			let t = r >> e & cy;
			h ^= t, {x_2: o, x_3: l} = x(h, o, l), {x_2: s, x_3: u} = x(h, s, u), h = t;
			let n = o + s, i = m(n * n), c = o - s, f = m(c * c), p = i - f, g = l + u, _ = l - u, v = m(_ * n), y = m(g * c), b = v + y, S = v - y;
			l = m(b * b), u = m(a * m(S * S)), o = m(i * f), s = m(p * (i + m(d * p)));
		}
		({x_2: o, x_3: l} = x(h, o, l)), {x_2: s, x_3: u} = x(h, s, u);
		let g = i(s);
		return m(o * g);
	}
	let C = {
		secretKey: l,
		publicKey: l,
		seed: l
	}, w = (e = s(l)) => (Rg(e, C.seed), e);
	function T(e) {
		let t = w(e);
		return {
			secretKey: t,
			publicKey: b(t)
		};
	}
	return {
		keygen: T,
		getSharedSecret: (e, t) => y(e, t),
		getPublicKey: (e) => b(e),
		scalarMult: y,
		scalarMultBase: b,
		utils: {
			randomSecretKey: w,
			randomPrivateKey: w
		},
		GuBytes: h.slice(),
		lengths: C
	};
}
var fy = BigInt(1), py = BigInt(2), my = BigInt(3), hy = BigInt(5), gy = BigInt(8), _y = BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed"), vy = {
	p: _y,
	n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
	h: gy,
	a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
	d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
	Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
	Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
};
function yy(e) {
	let t = BigInt(10), n = BigInt(20), r = BigInt(40), i = BigInt(80), a = _y, o = e * e % a * e % a, s = Tv(Tv(o, py, a) * o % a, fy, a) * e % a, c = Tv(s, hy, a) * s % a, l = Tv(c, t, a) * c % a, u = Tv(l, n, a) * l % a, d = Tv(u, r, a) * u % a;
	return {
		pow_p_5_8: Tv(Tv(Tv(Tv(d, i, a) * d % a, i, a) * d % a, t, a) * c % a, py, a) * e % a,
		b2: o
	};
}
function by(e) {
	return e[0] &= 248, e[31] &= 127, e[31] |= 64, e;
}
var xy = zv(vy.p, { isLE: !0 }), Sy = (() => {
	let e = xy.ORDER;
	return dy({
		P: e,
		type: "x25519",
		powPminus2: (t) => {
			let { pow_p_5_8: n, b2: r } = yy(t);
			return wv(Tv(n, my, e) * r, e);
		},
		adjustScalarBytes: by
	});
})(), Cy = (e, t) => (e + (e >= 0 ? t : -t) / Ay) / t;
function wy(e, t, n) {
	let [[r, i], [a, o]] = t, s = Cy(o * e, n), c = Cy(-i * e, n), l = e - s * r - c * a, u = -s * i - c * o, d = l < Oy, f = u < Oy;
	d && (l = -l), f && (u = -u);
	let p = uv(Math.ceil(lv(n) / 2)) + ky;
	if (l < Oy || l >= p || u < Oy || u >= p) throw Error("splitScalar (endomorphism): failed, k=" + e);
	return {
		k1neg: d,
		k1: l,
		k2neg: f,
		k2: u
	};
}
function Ty(e) {
	if (![
		"compact",
		"recovered",
		"der"
	].includes(e)) throw Error("Signature format must be \"compact\", \"recovered\", or \"der\"");
	return e;
}
function Ey(e, t) {
	let n = {};
	for (let r of Object.keys(t)) n[r] = e[r] === void 0 ? t[r] : e[r];
	return Z0(n.lowS, "lowS"), Z0(n.prehash, "prehash"), n.format !== void 0 && Ty(n.format), n;
}
var Dy = {
	Err: class extends Error {
		constructor(e = "") {
			super(e);
		}
	},
	_tlv: {
		encode: (e, t) => {
			let { Err: n } = Dy;
			if (e < 0 || e > 256) throw new n("tlv.encode: wrong tag");
			if (t.length & 1) throw new n("tlv.encode: unpadded data");
			let r = t.length / 2, i = $0(r);
			if (i.length / 2 & 128) throw new n("tlv.encode: long form length too big");
			let a = r > 127 ? $0(i.length / 2 | 128) : "";
			return $0(e) + a + i + t;
		},
		decode(e, t) {
			let { Err: n } = Dy, r = 0;
			if (e < 0 || e > 256) throw new n("tlv.encode: wrong tag");
			if (t.length < 2 || t[r++] !== e) throw new n("tlv.decode: wrong tlv");
			let i = t[r++], a = !!(i & 128), o = 0;
			if (!a) o = i;
			else {
				let e = i & 127;
				if (!e) throw new n("tlv.decode(long): indefinite length not supported");
				if (e > 4) throw new n("tlv.decode(long): byte length is too big");
				let a = t.subarray(r, r + e);
				if (a.length !== e) throw new n("tlv.decode: length bytes not complete");
				if (a[0] === 0) throw new n("tlv.decode(long): zero leftmost byte");
				for (let e of a) o = o << 8 | e;
				if (r += e, o < 128) throw new n("tlv.decode(long): not minimal encoding");
			}
			let s = t.subarray(r, r + o);
			if (s.length !== o) throw new n("tlv.decode: wrong value length");
			return {
				v: s,
				l: t.subarray(r + o)
			};
		}
	},
	_int: {
		encode(e) {
			let { Err: t } = Dy;
			if (e < Oy) throw new t("integer: negative integers are not allowed");
			let n = $0(e);
			if (Number.parseInt(n[0], 16) & 8 && (n = "00" + n), n.length & 1) throw new t("unexpected DER parsing assertion: unpadded hex");
			return n;
		},
		decode(e) {
			let { Err: t } = Dy;
			if (e[0] & 128) throw new t("invalid signature integer: negative");
			if (e[0] === 0 && !(e[1] & 128)) throw new t("invalid signature integer: unnecessary leading zero");
			return tv(e);
		}
	},
	toSig(e) {
		let { Err: t, _int: n, _tlv: r } = Dy, i = av("signature", e), { v: a, l: o } = r.decode(48, i);
		if (o.length) throw new t("invalid signature: left bytes after parsing");
		let { v: s, l: c } = r.decode(2, a), { v: l, l: u } = r.decode(2, c);
		if (u.length) throw new t("invalid signature: left bytes after parsing");
		return {
			r: n.decode(s),
			s: n.decode(l)
		};
	},
	hexFromSig(e) {
		let { _tlv: t, _int: n } = Dy, r = t.encode(2, n.encode(e.r)) + t.encode(2, n.encode(e.s));
		return t.encode(48, r);
	}
}, Oy = BigInt(0), ky = BigInt(1), Ay = BigInt(2), jy = BigInt(3), My = BigInt(4);
function Ny(e, t) {
	let { BYTES: n } = e, r;
	if (typeof t == "bigint") r = t;
	else {
		let i = av("private key", t);
		try {
			r = e.fromBytes(i);
		} catch {
			throw Error(`invalid private key: expected ui8a of size ${n}, got ${typeof t}`);
		}
	}
	if (!e.isValidNot0(r)) throw Error("invalid private key: out of range [1..N-1]");
	return r;
}
function Py(e, t = {}) {
	let n = oy("weierstrass", e, t), { Fp: r, Fn: i } = n, a = n.CURVE, { h: o, n: s } = a;
	fv(t, {}, {
		allowInfinityPoint: "boolean",
		clearCofactor: "function",
		isTorsionFree: "function",
		fromBytes: "function",
		toBytes: "function",
		endo: "object",
		wrapPrivateKey: "boolean"
	});
	let { endo: c } = t;
	if (c && (!r.is0(a.a) || typeof c.beta != "bigint" || !Array.isArray(c.basises))) throw Error("invalid endo: expected \"beta\": bigint and \"basises\": array");
	let l = Iy(r, i);
	function u() {
		if (!r.isOdd) throw Error("compression is not supported: Field does not have .isOdd()");
	}
	function d(e, t, n) {
		let { x: i, y: a } = t.toAffine(), o = r.toBytes(i);
		return Z0(n, "isCompressed"), n ? (u(), a_(Fy(!r.isOdd(a)), o)) : a_(Uint8Array.of(4), o, r.toBytes(a));
	}
	function f(e) {
		Q0(e, void 0, "Point");
		let { publicKey: t, publicKeyUncompressed: n } = l, i = e.length, a = e[0], o = e.subarray(1);
		if (i === t && (a === 2 || a === 3)) {
			let e = r.fromBytes(o);
			if (!r.isValid(e)) throw Error("bad point: is not on curve, wrong x");
			let t = h(e), n;
			try {
				n = r.sqrt(t);
			} catch (e) {
				let t = e instanceof Error ? ": " + e.message : "";
				throw Error("bad point: is not on curve, sqrt error" + t);
			}
			u();
			let i = r.isOdd(n);
			return (a & 1) == 1 !== i && (n = r.neg(n)), {
				x: e,
				y: n
			};
		}
		if (i === n && a === 4) {
			let e = r.BYTES, t = r.fromBytes(o.subarray(0, e)), n = r.fromBytes(o.subarray(e, e * 2));
			if (!g(t, n)) throw Error("bad point: is not on curve");
			return {
				x: t,
				y: n
			};
		}
		throw Error(`bad point: got length ${i}, expected compressed=${t} or uncompressed=${n}`);
	}
	let p = t.toBytes || d, m = t.fromBytes || f;
	function h(e) {
		let t = r.sqr(e), n = r.mul(t, e);
		return r.add(r.add(n, r.mul(e, a.a)), a.b);
	}
	function g(e, t) {
		let n = r.sqr(t), i = h(e);
		return r.eql(n, i);
	}
	if (!g(a.Gx, a.Gy)) throw Error("bad curve params: generator point");
	let _ = r.mul(r.pow(a.a, jy), My), v = r.mul(r.sqr(a.b), BigInt(27));
	if (r.is0(r.add(_, v))) throw Error("bad curve params: a or b");
	function y(e, t, n = !1) {
		if (!r.isValid(t) || n && r.is0(t)) throw Error(`bad point coordinate ${e}`);
		return t;
	}
	function b(e) {
		if (!(e instanceof T)) throw Error("ProjectivePoint expected");
	}
	function x(e) {
		if (!c || !c.basises) throw Error("no endo");
		return wy(e, c.basises, i.ORDER);
	}
	let S = pv((e, t) => {
		let { X: n, Y: i, Z: a } = e;
		if (r.eql(a, r.ONE)) return {
			x: n,
			y: i
		};
		let o = e.is0();
		t ?? (t = o ? r.ONE : r.inv(a));
		let s = r.mul(n, t), c = r.mul(i, t), l = r.mul(a, t);
		if (o) return {
			x: r.ZERO,
			y: r.ZERO
		};
		if (!r.eql(l, r.ONE)) throw Error("invZ was invalid");
		return {
			x: s,
			y: c
		};
	}), C = pv((e) => {
		if (e.is0()) {
			if (t.allowInfinityPoint && !r.is0(e.Y)) return;
			throw Error("bad point: ZERO");
		}
		let { x: n, y: i } = e.toAffine();
		if (!r.isValid(n) || !r.isValid(i)) throw Error("bad point: x or y not field elements");
		if (!g(n, i)) throw Error("bad point: equation left != right");
		if (!e.isTorsionFree()) throw Error("bad point: not in prime-order subgroup");
		return !0;
	});
	function w(e, t, n, i, a) {
		return n = new T(r.mul(n.X, e), n.Y, n.Z), t = Gv(i, t), n = Gv(a, n), t.add(n);
	}
	class T {
		constructor(e, t, n) {
			this.X = y("x", e), this.Y = y("y", t, !0), this.Z = y("z", n), Object.freeze(this);
		}
		static CURVE() {
			return a;
		}
		static fromAffine(e) {
			let { x: t, y: n } = e || {};
			if (!e || !r.isValid(t) || !r.isValid(n)) throw Error("invalid affine point");
			if (e instanceof T) throw Error("projective point not allowed");
			return r.is0(t) && r.is0(n) ? T.ZERO : new T(t, n, r.ONE);
		}
		static fromBytes(e) {
			let t = T.fromAffine(m(Q0(e, void 0, "point")));
			return t.assertValidity(), t;
		}
		static fromHex(e) {
			return T.fromBytes(av("pointHex", e));
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		precompute(e = 8, t = !0) {
			return D.createCache(this, e), t || this.multiply(jy), this;
		}
		assertValidity() {
			C(this);
		}
		hasEvenY() {
			let { y: e } = this.toAffine();
			if (!r.isOdd) throw Error("Field doesn't support isOdd");
			return !r.isOdd(e);
		}
		equals(e) {
			b(e);
			let { X: t, Y: n, Z: i } = this, { X: a, Y: o, Z: s } = e, c = r.eql(r.mul(t, s), r.mul(a, i)), l = r.eql(r.mul(n, s), r.mul(o, i));
			return c && l;
		}
		negate() {
			return new T(this.X, r.neg(this.Y), this.Z);
		}
		double() {
			let { a: e, b: t } = a, n = r.mul(t, jy), { X: i, Y: o, Z: s } = this, c = r.ZERO, l = r.ZERO, u = r.ZERO, d = r.mul(i, i), f = r.mul(o, o), p = r.mul(s, s), m = r.mul(i, o);
			return m = r.add(m, m), u = r.mul(i, s), u = r.add(u, u), c = r.mul(e, u), l = r.mul(n, p), l = r.add(c, l), c = r.sub(f, l), l = r.add(f, l), l = r.mul(c, l), c = r.mul(m, c), u = r.mul(n, u), p = r.mul(e, p), m = r.sub(d, p), m = r.mul(e, m), m = r.add(m, u), u = r.add(d, d), d = r.add(u, d), d = r.add(d, p), d = r.mul(d, m), l = r.add(l, d), p = r.mul(o, s), p = r.add(p, p), d = r.mul(p, m), c = r.sub(c, d), u = r.mul(p, f), u = r.add(u, u), u = r.add(u, u), new T(c, l, u);
		}
		add(e) {
			b(e);
			let { X: t, Y: n, Z: i } = this, { X: o, Y: s, Z: c } = e, l = r.ZERO, u = r.ZERO, d = r.ZERO, f = a.a, p = r.mul(a.b, jy), m = r.mul(t, o), h = r.mul(n, s), g = r.mul(i, c), _ = r.add(t, n), v = r.add(o, s);
			_ = r.mul(_, v), v = r.add(m, h), _ = r.sub(_, v), v = r.add(t, i);
			let y = r.add(o, c);
			return v = r.mul(v, y), y = r.add(m, g), v = r.sub(v, y), y = r.add(n, i), l = r.add(s, c), y = r.mul(y, l), l = r.add(h, g), y = r.sub(y, l), d = r.mul(f, v), l = r.mul(p, g), d = r.add(l, d), l = r.sub(h, d), d = r.add(h, d), u = r.mul(l, d), h = r.add(m, m), h = r.add(h, m), g = r.mul(f, g), v = r.mul(p, v), h = r.add(h, g), g = r.sub(m, g), g = r.mul(f, g), v = r.add(v, g), m = r.mul(h, v), u = r.add(u, m), m = r.mul(y, v), l = r.mul(_, l), l = r.sub(l, m), m = r.mul(_, h), d = r.mul(y, d), d = r.add(d, m), new T(l, u, d);
		}
		subtract(e) {
			return this.add(e.negate());
		}
		is0() {
			return this.equals(T.ZERO);
		}
		multiply(e) {
			let { endo: n } = t;
			if (!i.isValidNot0(e)) throw Error("invalid scalar: out of range");
			let r, a, o = (e) => D.cached(this, e, (e) => Kv(T, e));
			if (n) {
				let { k1neg: t, k1: i, k2neg: s, k2: c } = x(e), { p: l, f: u } = o(i), { p: d, f } = o(c);
				a = u.add(f), r = w(n.beta, l, d, t, s);
			} else {
				let { p: t, f: n } = o(e);
				r = t, a = n;
			}
			return Kv(T, [r, a])[0];
		}
		multiplyUnsafe(e) {
			let { endo: n } = t, r = this;
			if (!i.isValid(e)) throw Error("invalid scalar: out of range");
			if (e === Oy || r.is0()) return T.ZERO;
			if (e === ky) return r;
			if (D.hasCache(this)) return this.multiply(e);
			if (n) {
				let { k1neg: t, k1: i, k2neg: a, k2: o } = x(e), { p1: s, p2: c } = ry(T, r, i, o);
				return w(n.beta, s, c, t, a);
			}
			return D.unsafe(r, e);
		}
		multiplyAndAddUnsafe(e, t, n) {
			let r = this.multiplyUnsafe(t).add(e.multiplyUnsafe(n));
			return r.is0() ? void 0 : r;
		}
		toAffine(e) {
			return S(this, e);
		}
		isTorsionFree() {
			let { isTorsionFree: e } = t;
			return o === ky ? !0 : e ? e(T, this) : D.unsafe(this, s).is0();
		}
		clearCofactor() {
			let { clearCofactor: e } = t;
			return o === ky ? this : e ? e(T, this) : this.multiplyUnsafe(o);
		}
		isSmallOrder() {
			return this.multiplyUnsafe(o).is0();
		}
		toBytes(e = !0) {
			return Z0(e, "isCompressed"), this.assertValidity(), p(T, this, e);
		}
		toHex(e = !0) {
			return $g(this.toBytes(e));
		}
		toString() {
			return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
		}
		get px() {
			return this.X;
		}
		get py() {
			return this.X;
		}
		get pz() {
			return this.Z;
		}
		toRawBytes(e = !0) {
			return this.toBytes(e);
		}
		_setWindowSize(e) {
			this.precompute(e);
		}
		static normalizeZ(e) {
			return Kv(T, e);
		}
		static msm(e, t) {
			return iy(T, i, e, t);
		}
		static fromPrivateKey(e) {
			return T.BASE.multiply(Ny(i, e));
		}
	}
	T.BASE = new T(a.Gx, a.Gy, r.ONE), T.ZERO = new T(r.ZERO, r.ONE, r.ZERO), T.Fp = r, T.Fn = i;
	let E = i.BITS, D = new ny(T, t.endo ? Math.ceil(E / 2) : E);
	return T.BASE.precompute(8), T;
}
function Fy(e) {
	return Uint8Array.of(e ? 2 : 3);
}
function Iy(e, t) {
	return {
		secretKey: t.BYTES,
		publicKey: 1 + e.BYTES,
		publicKeyUncompressed: 1 + 2 * e.BYTES,
		publicKeyHasPrefix: !0,
		signature: 2 * t.BYTES
	};
}
function Ly(e, t = {}) {
	let { Fn: n } = e, r = t.randomBytes || l_, i = Object.assign(Iy(e.Fp, n), { seed: Vv(n.ORDER) });
	function a(e) {
		try {
			return !!Ny(n, e);
		} catch {
			return !1;
		}
	}
	function o(t, n) {
		let { publicKey: r, publicKeyUncompressed: a } = i;
		try {
			let i = t.length;
			return n === !0 && i !== r || n === !1 && i !== a ? !1 : !!e.fromBytes(t);
		} catch {
			return !1;
		}
	}
	function s(e = r(i.seed)) {
		return Hv(Q0(e, i.seed, "seed"), n.ORDER);
	}
	function c(t, r = !0) {
		return e.BASE.multiply(Ny(n, t)).toBytes(r);
	}
	function l(e) {
		let t = s(e);
		return {
			secretKey: t,
			publicKey: c(t)
		};
	}
	function u(t) {
		if (typeof t == "bigint") return !1;
		if (t instanceof e) return !0;
		let { secretKey: r, publicKey: a, publicKeyUncompressed: o } = i;
		if (n.allowedLengths || r === a) return;
		let s = av("key", t).length;
		return s === a || s === o;
	}
	function d(t, r, i = !0) {
		if (u(t) === !0) throw Error("first arg must be private key");
		if (u(r) === !1) throw Error("second arg must be public key");
		let a = Ny(n, t);
		return e.fromHex(r).multiply(a).toBytes(i);
	}
	return Object.freeze({
		getPublicKey: c,
		getSharedSecret: d,
		keygen: l,
		Point: e,
		utils: {
			isValidSecretKey: a,
			isValidPublicKey: o,
			randomSecretKey: s,
			isValidPrivateKey: a,
			randomPrivateKey: s,
			normPrivateKeyToScalar: (e) => Ny(n, e),
			precompute(t = 8, n = e.BASE) {
				return n.precompute(t, !1);
			}
		},
		lengths: i
	});
}
function Ry(e, t, n = {}) {
	zg(t), fv(n, {}, {
		hmac: "function",
		lowS: "boolean",
		randomBytes: "function",
		bits2int: "function",
		bits2int_modN: "function"
	});
	let r = n.randomBytes || l_, i = n.hmac || ((e, ...n) => H0(t, e, a_(...n))), { Fp: a, Fn: o } = e, { ORDER: s, BITS: c } = o, { keygen: l, getPublicKey: u, getSharedSecret: d, utils: f, lengths: p } = Ly(e, n), m = {
		prehash: !1,
		lowS: typeof n.lowS == "boolean" && n.lowS,
		format: void 0,
		extraEntropy: !1
	}, h = "compact";
	function g(e) {
		return e > s >> ky;
	}
	function _(e, t) {
		if (!o.isValidNot0(t)) throw Error(`invalid signature ${e}: out of range 1..Point.Fn.ORDER`);
		return t;
	}
	function v(e, t) {
		Ty(t);
		let n = p.signature;
		return Q0(e, t === "compact" ? n : t === "recovered" ? n + 1 : void 0, `${t} signature`);
	}
	class y {
		constructor(e, t, n) {
			this.r = _("r", e), this.s = _("s", t), n != null && (this.recovery = n), Object.freeze(this);
		}
		static fromBytes(e, t = h) {
			v(e, t);
			let n;
			if (t === "der") {
				let { r: t, s: n } = Dy.toSig(Q0(e));
				return new y(t, n);
			}
			t === "recovered" && (n = e[0], t = "compact", e = e.subarray(1));
			let r = o.BYTES, i = e.subarray(0, r), a = e.subarray(r, r * 2);
			return new y(o.fromBytes(i), o.fromBytes(a), n);
		}
		static fromHex(e, t) {
			return this.fromBytes(n_(e), t);
		}
		addRecoveryBit(e) {
			return new y(this.r, this.s, e);
		}
		recoverPublicKey(t) {
			let n = a.ORDER, { r, s: i, recovery: c } = this;
			if (c == null || ![
				0,
				1,
				2,
				3
			].includes(c)) throw Error("recovery id invalid");
			if (s * Ay < n && c > 1) throw Error("recovery id is ambiguous for h>1 curve");
			let l = c === 2 || c === 3 ? r + s : r;
			if (!a.isValid(l)) throw Error("recovery id 2 or 3 invalid");
			let u = a.toBytes(l), d = e.fromBytes(a_(Fy(!(c & 1)), u)), f = o.inv(l), p = x(av("msgHash", t)), m = o.create(-p * f), h = o.create(i * f), g = e.BASE.multiplyUnsafe(m).add(d.multiplyUnsafe(h));
			if (g.is0()) throw Error("point at infinify");
			return g.assertValidity(), g;
		}
		hasHighS() {
			return g(this.s);
		}
		toBytes(e = h) {
			if (Ty(e), e === "der") return n_(Dy.hexFromSig(this));
			let t = o.toBytes(this.r), n = o.toBytes(this.s);
			if (e === "recovered") {
				if (this.recovery == null) throw Error("recovery bit must be present");
				return a_(Uint8Array.of(this.recovery), t, n);
			}
			return a_(t, n);
		}
		toHex(e) {
			return $g(this.toBytes(e));
		}
		assertValidity() {}
		static fromCompact(e) {
			return y.fromBytes(av("sig", e), "compact");
		}
		static fromDER(e) {
			return y.fromBytes(av("sig", e), "der");
		}
		normalizeS() {
			return this.hasHighS() ? new y(this.r, o.neg(this.s), this.recovery) : this;
		}
		toDERRawBytes() {
			return this.toBytes("der");
		}
		toDERHex() {
			return $g(this.toBytes("der"));
		}
		toCompactRawBytes() {
			return this.toBytes("compact");
		}
		toCompactHex() {
			return $g(this.toBytes("compact"));
		}
	}
	let b = n.bits2int || function(e) {
		if (e.length > 8192) throw Error("input is too large");
		let t = tv(e), n = e.length * 8 - c;
		return n > 0 ? t >> BigInt(n) : t;
	}, x = n.bits2int_modN || function(e) {
		return o.create(b(e));
	}, S = uv(c);
	function C(e) {
		return cv("num < 2^" + c, e, Oy, S), o.toBytes(e);
	}
	function w(e, n) {
		return Q0(e, void 0, "message"), n ? Q0(t(e), void 0, "prehashed message") : e;
	}
	function T(t, n, i) {
		if (["recovered", "canonical"].some((e) => e in i)) throw Error("sign() legacy options not supported");
		let { lowS: a, prehash: s, extraEntropy: c } = Ey(i, m);
		t = w(t, s);
		let l = x(t), u = Ny(o, n), d = [C(u), C(l)];
		if (c != null && c !== !1) {
			let e = c === !0 ? r(p.secretKey) : c;
			d.push(av("extraEntropy", e));
		}
		let f = a_(...d), h = l;
		function _(t) {
			let n = b(t);
			if (!o.isValidNot0(n)) return;
			let r = o.inv(n), i = e.BASE.multiply(n).toAffine(), s = o.create(i.x);
			if (s === Oy) return;
			let c = o.create(r * o.create(h + s * u));
			if (c === Oy) return;
			let l = (i.x === s ? 0 : 2) | Number(i.y & ky), d = c;
			return a && g(c) && (d = o.neg(c), l ^= 1), new y(s, d, l);
		}
		return {
			seed: f,
			k2sig: _
		};
	}
	function E(e, n, r = {}) {
		e = av("message", e);
		let { seed: a, k2sig: s } = T(e, n, r);
		return dv(t.outputLen, o.BYTES, i)(a, s);
	}
	function D(e) {
		let t, n = typeof e == "string" || Ig(e), r = !n && typeof e == "object" && !!e && typeof e.r == "bigint" && typeof e.s == "bigint";
		if (!n && !r) throw Error("invalid signature, expected Uint8Array, hex string or Signature instance");
		if (r) t = new y(e.r, e.s);
		else if (n) {
			try {
				t = y.fromBytes(av("sig", e), "der");
			} catch (e) {
				if (!(e instanceof Dy.Err)) throw e;
			}
			if (!t) try {
				t = y.fromBytes(av("sig", e), "compact");
			} catch {
				return !1;
			}
		}
		return t || !1;
	}
	function O(t, n, r, i = {}) {
		let { lowS: a, prehash: s, format: c } = Ey(i, m);
		if (r = av("publicKey", r), n = w(av("message", n), s), "strict" in i) throw Error("options.strict was renamed to lowS");
		let l = c === void 0 ? D(t) : y.fromBytes(av("sig", t), c);
		if (l === !1) return !1;
		try {
			let t = e.fromBytes(r);
			if (a && l.hasHighS()) return !1;
			let { r: i, s } = l, c = x(n), u = o.inv(s), d = o.create(c * u), f = o.create(i * u), p = e.BASE.multiplyUnsafe(d).add(t.multiplyUnsafe(f));
			return !p.is0() && o.create(p.x) === i;
		} catch {
			return !1;
		}
	}
	function k(e, t, n = {}) {
		let { prehash: r } = Ey(n, m);
		return t = w(t, r), y.fromBytes(e, "recovered").recoverPublicKey(t).toBytes();
	}
	return Object.freeze({
		keygen: l,
		getPublicKey: u,
		getSharedSecret: d,
		utils: f,
		lengths: p,
		Point: e,
		sign: E,
		verify: O,
		recoverPublicKey: k,
		Signature: y,
		hash: t
	});
}
function zy(e) {
	let t = {
		a: e.a,
		b: e.b,
		p: e.Fp.ORDER,
		n: e.n,
		h: e.h,
		Gx: e.Gx,
		Gy: e.Gy
	}, n = e.Fp, r = e.allowedPrivateKeyLengths ? Array.from(new Set(e.allowedPrivateKeyLengths.map((e) => Math.ceil(e / 2)))) : void 0;
	return {
		CURVE: t,
		curveOpts: {
			Fp: n,
			Fn: zv(t.n, {
				BITS: e.nBitLength,
				allowedLengths: r,
				modFromBytes: e.wrapPrivateKey
			}),
			allowInfinityPoint: e.allowInfinityPoint,
			endo: e.endo,
			isTorsionFree: e.isTorsionFree,
			clearCofactor: e.clearCofactor,
			fromBytes: e.fromBytes,
			toBytes: e.toBytes
		}
	};
}
function By(e) {
	let { CURVE: t, curveOpts: n } = zy(e), r = {
		hmac: e.hmac,
		randomBytes: e.randomBytes,
		lowS: e.lowS,
		bits2int: e.bits2int,
		bits2int_modN: e.bits2int_modN
	};
	return {
		CURVE: t,
		curveOpts: n,
		hash: e.hash,
		ecdsaOpts: r
	};
}
function Vy(e, t) {
	let n = t.Point;
	return Object.assign({}, t, {
		ProjectivePoint: n,
		CURVE: Object.assign({}, e, Rv(n.Fn.ORDER, n.Fn.BITS))
	});
}
function Hy(e) {
	let { CURVE: t, curveOpts: n, hash: r, ecdsaOpts: i } = By(e);
	return Vy(e, Ry(Py(t, n), r, i));
}
function Uy(e, t) {
	let n = (t) => Hy({
		...e,
		hash: t
	});
	return {
		...n(t),
		create: n
	};
}
var Wy = {
	p: BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff"),
	n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
	h: BigInt(1),
	a: BigInt("0xffffffff00000001000000000000000000000000fffffffffffffffffffffffc"),
	b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
	Gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
	Gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5")
}, Gy = {
	p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000ffffffff"),
	n: BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffc7634d81f4372ddf581a0db248b0a77aecec196accc52973"),
	h: BigInt(1),
	a: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000fffffffc"),
	b: BigInt("0xb3312fa7e23ee7e4988e056be3f82d19181d9c6efe8141120314088f5013875ac656398d8a2ed19d2a85c8edd3ec2aef"),
	Gx: BigInt("0xaa87ca22be8b05378eb1c71ef320ad746e1d3b628ba79b9859f741e082542a385502f25dbf55296c3a545e3872760ab7"),
	Gy: BigInt("0x3617de4a96262c6f5d9e98bf9292dc29f8f41dbd289a147ce9da3113b5f0b8c00a60b1ce1d7e819d7a431d7c90ea0e5f")
}, Ky = {
	p: BigInt("0x1ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"),
	n: BigInt("0x01fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffa51868783bf2f966b7fcc0148f709a5d03bb5c9b8899c47aebb6fb71e91386409"),
	h: BigInt(1),
	a: BigInt("0x1fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffc"),
	b: BigInt("0x0051953eb9618e1c9a1f929a21a0b68540eea2da725b99b315f3b8b489918ef109e156193951ec7e937b1652c0bd3bb1bf073573df883d2c34f1ef451fd46b503f00"),
	Gx: BigInt("0x00c6858e06b70404e9cd9e3ecb662395b4429c648139053fb521f828af606b4d3dbaa14b5e77efe75928fe1dc127a2ffa8de3348b3c1856a429bf97e7e31c2e5bd66"),
	Gy: BigInt("0x011839296a789a3bc0045c8a5fb42c7d1bd998f54449579b446817afbd17273e662c97ee72995ef42640c550b9013fad0761353c7086a272c24088be94769fd16650")
}, qy = zv(Wy.p), Jy = zv(Gy.p), Yy = zv(Ky.p), Xy = Uy({
	...Wy,
	Fp: qy,
	lowS: !1
}, K_);
Uy({
	...Gy,
	Fp: Jy,
	lowS: !1
}, J_), Uy({
	...Ky,
	Fp: Yy,
	lowS: !1,
	allowedPrivateKeyLengths: [
		130,
		131,
		132
	]
}, q_);
var Zy = Xy, Qy = "base10", $y = "base16", e2 = "base64pad", t2 = "base64url", n2 = "utf8", r2 = 0, i2 = 1, a2 = 12, o2 = 32;
function s2() {
	let e = Sy.utils.randomPrivateKey(), t = Sy.getPublicKey(e);
	return {
		privateKey: ah(e, $y),
		publicKey: ah(t, $y)
	};
}
function c2() {
	return ah(l_(o2), $y);
}
function l2(e, t) {
	return ah(q0(J0, Sy.getSharedSecret(ih(e, $y), ih(t, $y)), void 0, void 0, o2), $y);
}
function u2(e) {
	return ah(J0(ih(e, $y)), $y);
}
function d2(e) {
	return ah(J0(ih(e, n2)), $y);
}
function f2(e) {
	return ih(`${e}`, Qy);
}
function p2(e) {
	return Number(ah(e, Qy));
}
function m2(e) {
	return e.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
function h2(e) {
	let t = e.replace(/-/g, "+").replace(/_/g, "/"), n = (4 - t.length % 4) % 4;
	return t + "=".repeat(n);
}
function g2(e) {
	let t = f2(typeof e.type < "u" ? e.type : 0);
	if (p2(t) === 1 && typeof e.senderPublicKey > "u") throw Error("Missing sender public key for type 1 envelope");
	let n = typeof e.senderPublicKey < "u" ? ih(e.senderPublicKey, $y) : void 0, r = typeof e.iv < "u" ? ih(e.iv, $y) : l_(a2), i = b2({
		type: t,
		sealed: B0(ih(e.symKey, $y), r).encrypt(ih(e.message, n2)),
		iv: r,
		senderPublicKey: n
	});
	return e.encoding === "base64url" ? m2(i) : i;
}
function _2(e) {
	let t = ih(e.symKey, $y), { sealed: n, iv: r } = x2({
		encoded: e.encoded,
		encoding: e.encoding
	}), i = B0(t, r).decrypt(n);
	if (i === null) throw Error("Failed to decrypt");
	return ah(i, n2);
}
function v2(e, t) {
	let n = f2(2), r = l_(a2), i = b2({
		type: n,
		sealed: ih(e, n2),
		iv: r
	});
	return t === "base64url" ? m2(i) : i;
}
function y2(e, t) {
	let { sealed: n } = x2({
		encoded: e,
		encoding: t
	});
	return ah(n, n2);
}
function b2(e) {
	if (p2(e.type) === 2) return ah(vp([e.type, e.sealed]), e2);
	if (p2(e.type) === 1) {
		if (typeof e.senderPublicKey > "u") throw Error("Missing sender public key for type 1 envelope");
		return ah(vp([
			e.type,
			e.senderPublicKey,
			e.iv,
			e.sealed
		]), e2);
	}
	return ah(vp([
		e.type,
		e.iv,
		e.sealed
	]), e2);
}
function x2(e) {
	let t = ih((e.encoding || "base64pad") === "base64url" ? h2(e.encoded) : e.encoded, e2), n = t.slice(r2, i2), r = i2;
	if (p2(n) === 1) {
		let e = t.slice(r, 33), i = t.slice(33, 45);
		return {
			type: n,
			sealed: t.slice(45),
			iv: i,
			senderPublicKey: e
		};
	}
	if (p2(n) === 2) return {
		type: n,
		sealed: t.slice(r),
		iv: l_(a2)
	};
	let i = t.slice(r, 13);
	return {
		type: n,
		sealed: t.slice(13),
		iv: i
	};
}
function S2(e, t) {
	let n = x2({
		encoded: e,
		encoding: t?.encoding
	});
	return C2({
		type: p2(n.type),
		senderPublicKey: typeof n.senderPublicKey < "u" ? ah(n.senderPublicKey, $y) : void 0,
		receiverPublicKey: t?.receiverPublicKey
	});
}
function C2(e) {
	let t = e?.type || 0;
	if (t === 1) {
		if (typeof e?.senderPublicKey > "u") throw Error("missing sender public key");
		if (typeof e?.receiverPublicKey > "u") throw Error("missing receiver public key");
	}
	return {
		type: t,
		senderPublicKey: e?.senderPublicKey,
		receiverPublicKey: e?.receiverPublicKey
	};
}
function w2(e) {
	return e.type === 1 && typeof e.senderPublicKey == "string" && typeof e.receiverPublicKey == "string";
}
function T2(e) {
	return e.type === 2;
}
function E2(e) {
	let t = Buffer.from(e.x, "base64"), n = Buffer.from(e.y, "base64");
	return vp([
		new Uint8Array([4]),
		t,
		n
	]);
}
function D2(e, t) {
	let [n, r, i] = e.split("."), a = Buffer.from(h2(i), "base64");
	if (a.length !== 64) throw Error("Invalid signature length");
	let o = a.slice(0, 32), s = a.slice(32, 64), c = J0(`${n}.${r}`), l = E2(t);
	if (!Zy.verify(vp([o, s]), c, l)) throw Error("Invalid signature");
	return Xs(e).payload;
}
function O2(e) {
	return e?.relay || { protocol: "irn" };
}
function k2(e) {
	let t = oh[e];
	if (typeof t > "u") throw Error(`Relay Protocol not supported: ${e}`);
	return t;
}
var A2 = Object.defineProperty, j2 = Object.defineProperties, M2 = Object.getOwnPropertyDescriptors, N2 = Object.getOwnPropertySymbols, P2 = Object.prototype.hasOwnProperty, F2 = Object.prototype.propertyIsEnumerable, I2 = (e, t, n) => t in e ? A2(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, L2 = (e, t) => {
	for (var n in t || (t = {})) P2.call(t, n) && I2(e, n, t[n]);
	if (N2) for (var n of N2(t)) F2.call(t, n) && I2(e, n, t[n]);
	return e;
}, R2 = (e, t) => j2(e, M2(t));
function z2(e, t = "-") {
	let n = {}, r = "relay" + t;
	return Object.keys(e).forEach((t) => {
		if (t.startsWith(r)) {
			let i = t.replace(r, ""), a = e[t];
			n[i] = a;
		}
	}), n;
}
function B2(e) {
	if (!e.includes("wc:")) {
		let t = lg(e);
		t != null && t.includes("wc:") && (e = t);
	}
	e = e.includes("wc://") ? e.replace("wc://", "") : e, e = e.includes("wc:") ? e.replace("wc:", "") : e;
	let t = e.indexOf(":"), n = e.indexOf("?") === -1 ? void 0 : e.indexOf("?"), r = e.substring(0, t), i = e.substring(t + 1, n).split("@"), a = typeof n < "u" ? e.substring(n) : "", o = new URLSearchParams(a), s = Object.fromEntries(o.entries()), c = typeof s.methods == "string" ? s.methods.split(",") : void 0;
	return {
		protocol: r,
		topic: V2(i[0]),
		version: parseInt(i[1], 10),
		symKey: s.symKey,
		relay: z2(s),
		methods: c,
		expiryTimestamp: s.expiryTimestamp ? parseInt(s.expiryTimestamp, 10) : void 0
	};
}
function V2(e) {
	return e.startsWith("//") ? e.substring(2) : e;
}
function H2(e, t = "-") {
	let n = {};
	return Object.keys(e).forEach((r) => {
		let i = r, a = "relay" + t + i;
		e[i] && (n[a] = e[i]);
	}), n;
}
function U2(e) {
	let t = new URLSearchParams(), n = L2(L2(R2(L2({}, H2(e.relay)), { symKey: e.symKey }), e.expiryTimestamp && { expiryTimestamp: e.expiryTimestamp.toString() }), e.methods && { methods: e.methods.join(",") });
	return Object.entries(n).sort(([e], [t]) => e.localeCompare(t)).forEach(([e, n]) => {
		n !== void 0 && t.append(e, String(n));
	}), `${e.protocol}:${e.topic}@${e.version}?${t}`;
}
function W2(e, t, n) {
	return `${e}?wc_ev=${n}&topic=${t}`;
}
var G2 = Object.defineProperty, K2 = Object.defineProperties, q2 = Object.getOwnPropertyDescriptors, J2 = Object.getOwnPropertySymbols, Y2 = Object.prototype.hasOwnProperty, X2 = Object.prototype.propertyIsEnumerable, Z2 = (e, t, n) => t in e ? G2(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Q2 = (e, t) => {
	for (var n in t || (t = {})) Y2.call(t, n) && Z2(e, n, t[n]);
	if (J2) for (var n of J2(t)) X2.call(t, n) && Z2(e, n, t[n]);
	return e;
}, $2 = (e, t) => K2(e, q2(t));
function e4(e) {
	let t = [];
	return e.forEach((e) => {
		let [n, r] = e.split(":");
		t.push(`${n}:${r}`);
	}), t;
}
function t4(e) {
	let t = [];
	return Object.values(e).forEach((e) => {
		t.push(...e4(e.accounts));
	}), [...new Set(t)];
}
function n4(e) {
	let t = [];
	return Object.values(e).forEach((e) => {
		t.push(...e.methods);
	}), [...new Set(t)];
}
function r4(e) {
	let t = [];
	return Object.values(e).forEach((e) => {
		t.push(...e.events);
	}), [...new Set(t)];
}
function i4(e, t) {
	let n = [];
	return Object.values(e).forEach((e) => {
		e4(e.accounts).includes(t) && n.push(...e.methods);
	}), n;
}
function a4(e, t) {
	let n = [];
	return Object.values(e).forEach((e) => {
		e4(e.accounts).includes(t) && n.push(...e.events);
	}), n;
}
function o4(e) {
	return e.includes(":");
}
function s4(e) {
	return o4(e) ? e.split(":")[0] : e;
}
function c4(e) {
	let t = {};
	if (!p4(e)) return t;
	for (let [n, r] of Object.entries(e)) {
		let e = o4(n) ? [n] : r.chains, i = r.methods || [], a = r.events || [], o = s4(n);
		t[o] = $2(Q2({}, t[o]), {
			chains: Qh(e, t[o]?.chains),
			methods: Qh(i, t[o]?.methods),
			events: Qh(a, t[o]?.events)
		});
	}
	return t;
}
function l4(e) {
	let t = {};
	return e?.forEach((e) => {
		var n;
		let [r, i] = e.split(":");
		t[r] || (t[r] = {
			accounts: [],
			chains: [],
			events: [],
			methods: []
		}), t[r].accounts.push(e), (n = t[r].chains) == null || n.push(`${r}:${i}`);
	}), t;
}
function u4(e, t) {
	t = t.map((e) => e.replace("did:pkh:", ""));
	let n = l4(t);
	for (let [t, r] of Object.entries(n)) r.methods = r.methods ? Qh(r.methods, e) : e, r.events = ["chainChanged", "accountsChanged"];
	return n;
}
function d4(e, t) {
	let n = c4(e), r = c4(t), i = {}, a = Object.keys(n).concat(Object.keys(r));
	for (let e of a) i[e] = {
		chains: Qh(n[e]?.chains, r[e]?.chains),
		methods: Qh(n[e]?.methods, r[e]?.methods),
		events: Qh(n[e]?.events, r[e]?.events)
	};
	return i;
}
function f4(e, t) {
	return Array.isArray(e) ? typeof t < "u" && e.length ? e.every(t) : !0 : !1;
}
function p4(e) {
	return Object.getPrototypeOf(e) === Object.prototype && Object.keys(e).length;
}
function m4(e) {
	return typeof e > "u";
}
function h4(e, t) {
	return t && m4(e) ? !0 : typeof e == "string" && !!e.trim().length;
}
function g4(e, t) {
	return t && m4(e) ? !0 : typeof e == "number" && !isNaN(e);
}
function _4(e, t) {
	let { requiredNamespaces: n } = t, r = Object.keys(e.namespaces), i = Object.keys(n), a = !0;
	return Vh(i, r) ? (r.forEach((t) => {
		let { accounts: r, methods: i, events: o } = e.namespaces[t], s = e4(r), c = n[t];
		Vh(ph(t, c), s) && Vh(c.methods, i) && Vh(c.events, o) || (a = !1);
	}), a) : !1;
}
function v4(e) {
	return h4(e, !1) && e.includes(":") ? e.split(":").length === 2 : !1;
}
function y4(e) {
	if (h4(e, !1) && e.includes(":")) {
		let t = e.split(":");
		if (t.length === 3) {
			let e = t[0] + ":" + t[1];
			return !!t[2] && v4(e);
		}
	}
	return !1;
}
function b4(e) {
	function t(e) {
		try {
			return typeof new URL(e) < "u";
		} catch {
			return !1;
		}
	}
	try {
		if (h4(e, !1)) return t(e) ? !0 : t(lg(e));
	} catch {}
	return !1;
}
function x4(e) {
	return e?.proposer?.publicKey;
}
function S4(e) {
	return e?.topic;
}
function C4(e, t) {
	let n = null;
	return h4(e?.publicKey, !1) || (n = V("MISSING_OR_INVALID", `${t} controller public key should be a string`)), n;
}
function w4(e) {
	let t = !0;
	return f4(e) ? e.length && (t = e.every((e) => h4(e, !1))) : t = !1, t;
}
function T4(e, t, n) {
	let r = null;
	return f4(t) && t.length ? t.forEach((e) => {
		r || v4(e) || (r = H("UNSUPPORTED_CHAINS", `${n}, chain ${e} should be a string and conform to "namespace:chainId" format`));
	}) : v4(e) || (r = H("UNSUPPORTED_CHAINS", `${n}, chains must be defined as "namespace:chainId" e.g. "eip155:1": {...} in the namespace key OR as an array of CAIP-2 chainIds e.g. eip155: { chains: ["eip155:1", "eip155:5"] }`)), r;
}
function E4(e, t, n) {
	let r = null;
	return Object.entries(e).forEach(([e, i]) => {
		if (r) return;
		let a = T4(e, ph(e, i), `${t} ${n}`);
		a && (r = a);
	}), r;
}
function D4(e, t) {
	let n = null;
	return f4(e) ? e.forEach((e) => {
		n || y4(e) || (n = H("UNSUPPORTED_ACCOUNTS", `${t}, account ${e} should be a string and conform to "namespace:chainId:address" format`));
	}) : n = H("UNSUPPORTED_ACCOUNTS", `${t}, accounts should be an array of strings conforming to "namespace:chainId:address" format`), n;
}
function O4(e, t) {
	let n = null;
	return Object.values(e).forEach((e) => {
		if (n) return;
		let r = D4(e?.accounts, `${t} namespace`);
		r && (n = r);
	}), n;
}
function k4(e, t) {
	let n = null;
	return w4(e?.methods) ? w4(e?.events) || (n = H("UNSUPPORTED_EVENTS", `${t}, events should be an array of strings or empty array for no events`)) : n = H("UNSUPPORTED_METHODS", `${t}, methods should be an array of strings or empty array for no methods`), n;
}
function A4(e, t) {
	let n = null;
	return Object.values(e).forEach((e) => {
		if (n) return;
		let r = k4(e, `${t}, namespace`);
		r && (n = r);
	}), n;
}
function j4(e, t, n) {
	let r = null;
	if (e && p4(e)) {
		let i = A4(e, t);
		i && (r = i);
		let a = E4(e, t, n);
		a && (r = a);
	} else r = V("MISSING_OR_INVALID", `${t}, ${n} should be an object with data`);
	return r;
}
function M4(e, t) {
	let n = null;
	if (e && p4(e)) {
		let r = A4(e, t);
		r && (n = r);
		let i = O4(e, t);
		i && (n = i);
	} else n = V("MISSING_OR_INVALID", `${t}, namespaces should be an object with data`);
	return n;
}
function N4(e) {
	return h4(e.protocol, !0);
}
function P4(e, t) {
	let n = !1;
	return t && !e ? n = !0 : e && f4(e) && e.length && e.forEach((e) => {
		n = N4(e);
	}), n;
}
function F4(e) {
	return typeof e == "number";
}
function I4(e) {
	return typeof e < "u" && !0;
}
function L4(e) {
	return !(!e || typeof e != "object" || !e.code || !g4(e.code, !1) || !e.message || !h4(e.message, !1));
}
function R4(e) {
	return !(m4(e) || !h4(e.method, !1));
}
function z4(e) {
	return !(m4(e) || m4(e.result) && m4(e.error) || !g4(e.id, !1) || !h4(e.jsonrpc, !1));
}
function B4(e) {
	return !(m4(e) || !h4(e.name, !1));
}
function V4(e, t) {
	return !(!v4(t) || !t4(e).includes(t));
}
function H4(e, t, n) {
	return h4(n, !1) ? i4(e, t).includes(n) : !1;
}
function U4(e, t, n) {
	return h4(n, !1) ? a4(e, t).includes(n) : !1;
}
function W4(e, t, n) {
	let r = null, i = G4(e), a = q4(t), o = Object.keys(i), s = Object.keys(a), c = K4(Object.keys(e)), l = K4(Object.keys(t)), u = c.filter((e) => !l.includes(e));
	return u.length && (r = V("NON_CONFORMING_NAMESPACES", `${n} namespaces keys don't satisfy requiredNamespaces.
      Required: ${u.toString()}
      Received: ${Object.keys(t).toString()}`)), Vh(o, s) || (r = V("NON_CONFORMING_NAMESPACES", `${n} namespaces chains don't satisfy required namespaces.
      Required: ${o.toString()}
      Approved: ${s.toString()}`)), Object.keys(t).forEach((e) => {
		if (!e.includes(":") || r) return;
		let i = e4(t[e].accounts);
		i.includes(e) || (r = V("NON_CONFORMING_NAMESPACES", `${n} namespaces accounts don't satisfy namespace accounts for ${e}
        Required: ${e}
        Approved: ${i.toString()}`));
	}), o.forEach((e) => {
		r || (Vh(i[e].methods, a[e].methods) ? Vh(i[e].events, a[e].events) || (r = V("NON_CONFORMING_NAMESPACES", `${n} namespaces events don't satisfy namespace events for ${e}`)) : r = V("NON_CONFORMING_NAMESPACES", `${n} namespaces methods don't satisfy namespace methods for ${e}`));
	}), r;
}
function G4(e) {
	let t = {};
	return Object.keys(e).forEach((n) => {
		var r;
		n.includes(":") ? t[n] = e[n] : (r = e[n].chains) == null || r.forEach((r) => {
			t[r] = {
				methods: e[n].methods,
				events: e[n].events
			};
		});
	}), t;
}
function K4(e) {
	return [...new Set(e.map((e) => e.includes(":") ? e.split(":")[0] : e))];
}
function q4(e) {
	let t = {};
	return Object.keys(e).forEach((n) => {
		n.includes(":") ? t[n] = e[n] : e4(e[n].accounts)?.forEach((r) => {
			t[r] = {
				accounts: e[n].accounts.filter((e) => e.includes(`${r}:`)),
				methods: e[n].methods,
				events: e[n].events
			};
		});
	}), t;
}
function J4(e, t) {
	return g4(e, !1) && e <= t.max && e >= t.min;
}
function Y4() {
	let e = Mh();
	return new Promise((t) => {
		switch (e) {
			case Eh.browser:
				t(X4());
				break;
			case Eh.reactNative:
				t(Z4());
				break;
			case Eh.node:
				t(Q4());
				break;
			default: t(!0);
		}
	});
}
function X4() {
	return jh() && navigator?.onLine;
}
async function Z4() {
	return Oh() && typeof global < "u" && global != null && global.NetInfo ? (await (global == null ? void 0 : global.NetInfo.fetch()))?.isConnected : !0;
}
function Q4() {
	return !0;
}
function $4(e) {
	switch (Mh()) {
		case Eh.browser:
			e3(e);
			break;
		case Eh.reactNative:
			t3(e);
			break;
		case Eh.node:
	}
}
function e3(e) {
	!Oh() && jh() && (window.addEventListener("online", () => e(!0)), window.addEventListener("offline", () => e(!1)));
}
function t3(e) {
	Oh() && typeof global < "u" && global != null && global.NetInfo && global?.NetInfo.addEventListener((t) => e(t?.isConnected));
}
function n3() {
	return jh() && (0, mp.getDocument)() ? (0, mp.getDocument)()?.visibilityState === "visible" : !0;
}
var r3 = {}, i3 = class {
	static get(e) {
		return r3[e];
	}
	static set(e, t) {
		r3[e] = t;
	}
	static delete(e) {
		delete r3[e];
	}
};
function a3(e) {
	let t = Nt.decode(e);
	if (t.length < 33) throw Error("Too short to contain a public key");
	return t.slice(1, 33);
}
function o3({ publicKey: e, signature: t, payload: n }) {
	let r = c3(n.method), i = 128 | parseInt(n.version?.toString() || "4"), a = u3(n.address), o = n.era === "00" ? new Uint8Array([0]) : c3(n.era);
	if (o.length !== 1 && o.length !== 2) throw Error("Invalid era length");
	let s = parseInt(n.nonce, 16), c = new Uint8Array([s & 255, s >> 8 & 255]), l = f3(BigInt(`0x${l3(n.tip)}`)), u = new Uint8Array([
		0,
		...e,
		a,
		...t,
		...o,
		...c,
		...l,
		...r
	]), d = d3(u.length + 1);
	return new Uint8Array([
		...d,
		i,
		...u
	]);
}
function s3(e) {
	let t = c3(e), n = (0, uh.blake2b)(t, void 0, 32);
	return "0x" + Buffer.from(n).toString("hex");
}
function c3(e) {
	return new Uint8Array(e.replace(/^0x/, "").match(/.{1,2}/g).map((e) => parseInt(e, 16)));
}
function l3(e) {
	return e.startsWith("0x") ? e.slice(2) : e;
}
function u3(e) {
	let t = Nt.decode(e)[0];
	return t === 42 ? 0 : t === 60 ? 2 : 1;
}
function d3(e) {
	if (e < 64) return new Uint8Array([e << 2]);
	if (e < 16384) {
		let t = e << 2 | 1;
		return new Uint8Array([t & 255, t >> 8 & 255]);
	}
	if (e < 1 << 30) {
		let t = e << 2 | 2;
		return new Uint8Array([
			t & 255,
			t >> 8 & 255,
			t >> 16 & 255,
			t >> 24 & 255
		]);
	}
	throw Error("Compact encoding > 2^30 not supported");
}
function f3(e) {
	if (e < BigInt(1) << BigInt(6)) return new Uint8Array([Number(e << BigInt(2))]);
	if (e < BigInt(1) << BigInt(14)) {
		let t = e << BigInt(2) | BigInt(1);
		return new Uint8Array([Number(t & BigInt(255)), Number(t >> BigInt(8) & BigInt(255))]);
	}
	if (e < BigInt(1) << BigInt(30)) {
		let t = e << BigInt(2) | BigInt(2);
		return new Uint8Array([
			Number(t & BigInt(255)),
			Number(t >> BigInt(8) & BigInt(255)),
			Number(t >> BigInt(16) & BigInt(255)),
			Number(t >> BigInt(24) & BigInt(255))
		]);
	}
	throw Error("BigInt compact encoding not supported > 2^30");
}
function p3(e) {
	let t = Uint8Array.from(Buffer.from(e.signature, "hex")), n = o3({
		publicKey: a3(e.transaction.address),
		signature: t,
		payload: e.transaction
	});
	return s3(Buffer.from(n).toString("hex"));
}
function m3({ logger: e, name: t }) {
	let n = typeof e == "string" ? lt({ opts: {
		level: e,
		name: t
	} }).logger : e;
	return n.level = typeof e == "string" ? e : e.level, n;
}
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/constants.js
var h3 = "PARSE_ERROR", g3 = "INVALID_REQUEST", _3 = "METHOD_NOT_FOUND", v3 = "INVALID_PARAMS", y3 = "INTERNAL_ERROR", b3 = "SERVER_ERROR", x3 = [
	-32700,
	-32600,
	-32601,
	-32602,
	-32603
], S3 = [-32e3, -32099], C3 = {
	[h3]: {
		code: -32700,
		message: "Parse error"
	},
	[g3]: {
		code: -32600,
		message: "Invalid Request"
	},
	[_3]: {
		code: -32601,
		message: "Method not found"
	},
	[v3]: {
		code: -32602,
		message: "Invalid params"
	},
	[y3]: {
		code: -32603,
		message: "Internal error"
	},
	[b3]: {
		code: -32e3,
		message: "Server error"
	}
}, w3 = b3;
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/error.js
function T3(e) {
	return e <= S3[0] && e >= S3[1];
}
function E3(e) {
	return x3.includes(e);
}
function D3(e) {
	return typeof e == "number";
}
function O3(e) {
	return Object.keys(C3).includes(e) ? C3[e] : C3[w3];
}
function k3(e) {
	return Object.values(C3).find((t) => t.code === e) || C3[w3];
}
function A3(e) {
	if (e.error.code === void 0) return {
		valid: !1,
		error: "Missing code for JSON-RPC error"
	};
	if (e.error.message === void 0) return {
		valid: !1,
		error: "Missing message for JSON-RPC error"
	};
	if (!D3(e.error.code)) return {
		valid: !1,
		error: `Invalid error code type for JSON-RPC: ${e.error.code}`
	};
	if (E3(e.error.code)) {
		let t = k3(e.error.code);
		if (t.message !== C3.SERVER_ERROR.message && e.error.message === t.message) return {
			valid: !1,
			error: `Invalid error code message for JSON-RPC: ${e.error.code}`
		};
	}
	return { valid: !0 };
}
function j3(e, t, n) {
	return e.message.includes("getaddrinfo ENOTFOUND") || e.message.includes("connect ECONNREFUSED") ? /* @__PURE__ */ Error(`Unavailable ${n} RPC url at ${t}`) : e;
}
// node_modules/@walletconnect/environment/dist/cjs/crypto.js
var M3 = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isBrowserCryptoAvailable = e.getSubtleCrypto = e.getBrowerCrypto = void 0;
	function t() {
		return (global == null ? void 0 : global.crypto) || (global == null ? void 0 : global.msCrypto) || {};
	}
	e.getBrowerCrypto = t;
	function n() {
		let e = t();
		return e.subtle || e.webkitSubtle;
	}
	e.getSubtleCrypto = n, e.isBrowserCryptoAvailable = function() {
		return !!t() && !!n();
	};
})), N3 = /* @__PURE__ */ a(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isBrowser = e.isNode = e.isReactNative = void 0;
	function t() {
		return typeof document > "u" && typeof navigator < "u" && navigator.product === "ReactNative";
	}
	e.isReactNative = t;
	function n() {
		return typeof process < "u" && process.versions !== void 0 && process.versions.node !== void 0;
	}
	e.isNode = n, e.isBrowser = function() {
		return !t() && !n();
	};
})), P3 = /* @__PURE__ */ a(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	var n = (dn(), e(zt));
	n.__exportStar(M3(), t), n.__exportStar(N3(), t);
})), F3 = /* @__PURE__ */ i({ isNodeJs: () => L3 }, 2), I3 = P3();
t(F3, /* @__PURE__ */ r(P3()));
var L3 = I3.isNode;
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/format.js
function R3(e = 3) {
	return Date.now() * 10 ** e + Math.floor(Math.random() * 10 ** e);
}
function z3(e = 6) {
	return BigInt(R3(e));
}
function B3(e, t, n) {
	return {
		id: n || R3(),
		jsonrpc: "2.0",
		method: e,
		params: t
	};
}
function V3(e, t) {
	return {
		id: e,
		jsonrpc: "2.0",
		result: t
	};
}
function H3(e, t, n) {
	return {
		id: e,
		jsonrpc: "2.0",
		error: U3(t, n)
	};
}
function U3(e, t) {
	return e === void 0 ? O3(y3) : (typeof e == "string" && (e = Object.assign(Object.assign({}, O3(b3)), { message: e })), t !== void 0 && (e.data = t), E3(e.code) && (e = k3(e.code)), e);
}
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/routing.js
function W3(e) {
	return e.includes("*") ? K3(e) : !/\W/g.test(e);
}
function G3(e) {
	return e === "*";
}
function K3(e) {
	return G3(e) ? !0 : !(!e.includes("*") || e.split("*").length !== 2 || e.split("*").filter((e) => e.trim() === "").length !== 1);
}
function q3(e) {
	return !G3(e) && K3(e) && !e.split("*")[0].trim();
}
function J3(e) {
	return !G3(e) && K3(e) && !e.split("*")[1].trim();
}
// node_modules/@walletconnect/jsonrpc-types/dist/index.es.js
var Y3 = class {}, X3 = class extends Y3 {
	constructor(e) {
		super();
	}
}, Z3 = class extends Y3 {
	constructor() {
		super();
	}
}, Q3 = class extends Z3 {
	constructor(e) {
		super();
	}
}, $3 = "^https?:", e6 = "^wss?:";
function t6(e) {
	let t = e.match(/* @__PURE__ */ new RegExp(/^\w+:/, "gi"));
	if (t && t.length) return t[0];
}
function n6(e, t) {
	let n = t6(e);
	return n !== void 0 && new RegExp(t).test(n);
}
function r6(e) {
	return n6(e, $3);
}
function i6(e) {
	return n6(e, e6);
}
function a6(e) {
	return (/* @__PURE__ */ RegExp("wss?://localhost(:d{2,5})?")).test(e);
}
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/validators.js
function o6(e) {
	return typeof e == "object" && "id" in e && "jsonrpc" in e && e.jsonrpc === "2.0";
}
function s6(e) {
	return o6(e) && "method" in e;
}
function c6(e) {
	return o6(e) && (l6(e) || u6(e));
}
function l6(e) {
	return "result" in e;
}
function u6(e) {
	return "error" in e;
}
function d6(e) {
	return "error" in e && e.valid === !1;
}
// node_modules/@walletconnect/jsonrpc-utils/dist/esm/index.js
var f6 = /* @__PURE__ */ i({
	DEFAULT_ERROR: () => w3,
	IBaseJsonRpcProvider: () => Z3,
	IEvents: () => Y3,
	IJsonRpcConnection: () => X3,
	IJsonRpcProvider: () => Q3,
	INTERNAL_ERROR: () => y3,
	INVALID_PARAMS: () => v3,
	INVALID_REQUEST: () => g3,
	METHOD_NOT_FOUND: () => _3,
	PARSE_ERROR: () => h3,
	RESERVED_ERROR_CODES: () => x3,
	SERVER_ERROR: () => b3,
	SERVER_ERROR_CODE_RANGE: () => S3,
	STANDARD_ERROR_MAP: () => C3,
	formatErrorMessage: () => U3,
	formatJsonRpcError: () => H3,
	formatJsonRpcRequest: () => B3,
	formatJsonRpcResult: () => V3,
	getBigIntRpcId: () => z3,
	getError: () => O3,
	getErrorByCode: () => k3,
	isHttpUrl: () => r6,
	isJsonRpcError: () => u6,
	isJsonRpcPayload: () => o6,
	isJsonRpcRequest: () => s6,
	isJsonRpcResponse: () => c6,
	isJsonRpcResult: () => l6,
	isJsonRpcValidationInvalid: () => d6,
	isLocalhostUrl: () => a6,
	isNodeJs: () => L3,
	isReservedErrorCode: () => E3,
	isServerErrorCode: () => T3,
	isValidDefaultRoute: () => G3,
	isValidErrorCode: () => D3,
	isValidLeadingWildcardRoute: () => q3,
	isValidRoute: () => W3,
	isValidTrailingWildcardRoute: () => J3,
	isValidWildcardRoute: () => K3,
	isWsUrl: () => i6,
	parseConnectionError: () => j3,
	payloadId: () => R3,
	validateJsonRpcError: () => A3
}, 2);
t(f6, F3);
// node_modules/@walletconnect/jsonrpc-provider/dist/index.es.js
var p6 = class extends Q3 {
	constructor(e) {
		super(e), this.events = new Cn.EventEmitter(), this.hasRegisteredEventListeners = !1, this.connection = this.setConnection(e), this.connection.connected && this.registerEventListeners();
	}
	async connect(e = this.connection) {
		await this.open(e);
	}
	async disconnect() {
		await this.close();
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	async request(e, t) {
		return this.requestStrict(B3(e.method, e.params || [], e.id || z3().toString()), t);
	}
	async requestStrict(e, t) {
		return new Promise(async (n, r) => {
			if (!this.connection.connected) try {
				await this.open();
			} catch (e) {
				r(e);
			}
			this.events.on(`${e.id}`, (e) => {
				u6(e) ? r(e.error) : n(e.result);
			});
			try {
				await this.connection.send(e, t);
			} catch (e) {
				r(e);
			}
		});
	}
	setConnection(e = this.connection) {
		return e;
	}
	onPayload(e) {
		this.events.emit("payload", e), c6(e) ? this.events.emit(`${e.id}`, e) : this.events.emit("message", {
			type: e.method,
			data: e.params
		});
	}
	onClose(e) {
		e && e.code === 3e3 && this.events.emit("error", /* @__PURE__ */ Error(`WebSocket connection closed abnormally with code: ${e.code} ${e.reason ? `(${e.reason})` : ""}`)), this.events.emit("disconnect");
	}
	async open(e = this.connection) {
		this.connection === e && this.connection.connected || (this.connection.connected && this.close(), typeof e == "string" && (await this.connection.open(e), e = this.connection), this.connection = this.setConnection(e), await this.connection.open(), this.registerEventListeners(), this.events.emit("connect"));
	}
	async close() {
		await this.connection.close();
	}
	registerEventListeners() {
		this.hasRegisteredEventListeners || (this.connection.on("payload", (e) => this.onPayload(e)), this.connection.on("close", (e) => this.onClose(e)), this.connection.on("error", (e) => this.events.emit("error", e)), this.connection.on("register_error", (e) => this.onClose()), this.hasRegisteredEventListeners = !0);
	}
}, m6 = /* @__PURE__ */ a(((e, t) => {
	t.exports = function() {
		throw Error("ws does not work in the browser. Browser clients must use the native WebSocket object");
	};
})), h6 = () => typeof WebSocket < "u" ? WebSocket : typeof global < "u" && typeof global.WebSocket < "u" ? global.WebSocket : typeof window < "u" && typeof window.WebSocket < "u" ? window.WebSocket : typeof self < "u" && typeof self.WebSocket < "u" ? self.WebSocket : m6(), g6 = () => typeof WebSocket < "u" || typeof global < "u" && typeof global.WebSocket < "u" || typeof window < "u" && typeof window.WebSocket < "u" || typeof self < "u" && typeof self.WebSocket < "u", _6 = (e) => e.split("?")[0], v6 = 10, y6 = h6(), b6 = class {
	constructor(e) {
		if (this.url = e, this.events = new Cn.EventEmitter(), this.registering = !1, !i6(e)) throw Error(`Provided URL is not compatible with WebSocket connection: ${e}`);
		this.url = e;
	}
	get connected() {
		return typeof this.socket < "u";
	}
	get connecting() {
		return this.registering;
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	async open(e = this.url) {
		await this.register(e);
	}
	async close() {
		return new Promise((e, t) => {
			typeof this.socket > "u" ? t(/* @__PURE__ */ Error("Connection already closed")) : (this.socket.onclose = (t) => {
				this.onClose(t), e();
			}, this.socket.close());
		});
	}
	async send(e) {
		typeof this.socket > "u" && (this.socket = await this.register());
		try {
			this.socket.send(ar(e));
		} catch (t) {
			this.onError(e.id, t);
		}
	}
	register(e = this.url) {
		if (!i6(e)) throw Error(`Provided URL is not compatible with WebSocket connection: ${e}`);
		if (this.registering) {
			let e = this.events.getMaxListeners();
			return (this.events.listenerCount("register_error") >= e || this.events.listenerCount("open") >= e) && this.events.setMaxListeners(e + 1), new Promise((e, t) => {
				this.events.once("register_error", (e) => {
					this.resetMaxListeners(), t(e);
				}), this.events.once("open", () => {
					if (this.resetMaxListeners(), typeof this.socket > "u") return t(/* @__PURE__ */ Error("WebSocket connection is missing or invalid"));
					e(this.socket);
				});
			});
		}
		return this.url = e, this.registering = !0, new Promise((t, n) => {
			let r = new y6(e, [], (0, f6.isReactNative)() ? void 0 : { rejectUnauthorized: !a6(e) });
			g6() ? r.onerror = (e) => {
				let t = e;
				n(this.emitError(t.error));
			} : r.on("error", (e) => {
				n(this.emitError(e));
			}), r.onopen = () => {
				this.onOpen(r), t(r);
			};
		});
	}
	onOpen(e) {
		e.onmessage = (e) => this.onPayload(e), e.onclose = (e) => this.onClose(e), this.socket = e, this.registering = !1, this.events.emit("open");
	}
	onClose(e) {
		this.socket = void 0, this.registering = !1, this.events.emit("close", e);
	}
	onPayload(e) {
		if (typeof e.data > "u") return;
		let t = typeof e.data == "string" ? ir(e.data) : e.data;
		this.events.emit("payload", t);
	}
	onError(e, t) {
		let n = this.parseError(t), r = H3(e, n.message || n.toString());
		this.events.emit("payload", r);
	}
	parseError(e, t = this.url) {
		return j3(e, _6(t), "WS");
	}
	resetMaxListeners() {
		this.events.getMaxListeners() > v6 && this.events.setMaxListeners(v6);
	}
	emitError(e) {
		let t = this.parseError(Error(e?.message || `WebSocket connection failed for host: ${_6(this.url)}`));
		return this.events.emit("register_error", t), t;
	}
}, x6 = "core", S6 = `wc@2:${x6}:`, C6 = {
	name: x6,
	logger: "error"
}, w6 = { database: ":memory:" }, T6 = "crypto", E6 = "client_ed25519_seed", D6 = z.ONE_DAY, O6 = "keychain", k6 = "messages", A6 = z.SIX_HOURS, j6 = "publisher", M6 = "error", N6 = "relayer", P6 = {
	message: "relayer_message",
	message_ack: "relayer_message_ack",
	connect: "relayer_connect",
	disconnect: "relayer_disconnect",
	error: "relayer_error",
	connection_stalled: "relayer_connection_stalled",
	transport_closed: "relayer_transport_closed",
	publish: "relayer_publish"
}, F6 = {
	payload: "payload",
	connect: "connect",
	disconnect: "disconnect",
	error: "error"
}, I6 = "2.23.7", K = {
	link_mode: "link_mode",
	relay: "relay"
}, L6 = {
	inbound: "inbound",
	outbound: "outbound"
}, R6 = "WALLETCONNECT_CLIENT_ID", z6 = {
	created: "subscription_created",
	deleted: "subscription_deleted",
	expired: "subscription_expired",
	disabled: "subscription_disabled",
	sync: "subscription_sync",
	resubscribed: "subscription_resubscribed"
}, B6 = "subscription";
z.FIVE_SECONDS * 1e3;
var V6 = "pairing", H6 = {
	wc_pairingDelete: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1e3
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1001
		}
	},
	wc_pairingPing: {
		req: {
			ttl: z.THIRTY_SECONDS,
			prompt: !1,
			tag: 1002
		},
		res: {
			ttl: z.THIRTY_SECONDS,
			prompt: !1,
			tag: 1003
		}
	},
	unregistered_method: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 0
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 0
		}
	}
}, U6 = {
	create: "pairing_create",
	expire: "pairing_expire",
	delete: "pairing_delete",
	ping: "pairing_ping"
}, W6 = {
	created: "history_created",
	updated: "history_updated",
	deleted: "history_deleted",
	sync: "history_sync"
}, G6 = "history", K6 = "expirer", q6 = {
	created: "expirer_created",
	deleted: "expirer_deleted",
	expired: "expirer_expired",
	sync: "expirer_sync"
}, J6 = "verify-api", Y6 = "https://verify.walletconnect.com", X6 = "https://verify.walletconnect.org", Z6 = `${X6}/v3`, Q6 = [Y6, X6], $6 = "echo", eb = "https://echo.walletconnect.com", tb = {
	pairing_started: "pairing_started",
	pairing_uri_validation_success: "pairing_uri_validation_success",
	pairing_uri_not_expired: "pairing_uri_not_expired",
	store_new_pairing: "store_new_pairing",
	subscribing_pairing_topic: "subscribing_pairing_topic",
	subscribe_pairing_topic_success: "subscribe_pairing_topic_success",
	existing_pairing: "existing_pairing",
	pairing_not_expired: "pairing_not_expired",
	emit_inactive_pairing: "emit_inactive_pairing",
	emit_session_proposal: "emit_session_proposal",
	subscribing_to_pairing_topic: "subscribing_to_pairing_topic"
}, nb = {
	no_wss_connection: "no_wss_connection",
	no_internet_connection: "no_internet_connection",
	malformed_pairing_uri: "malformed_pairing_uri",
	active_pairing_already_exists: "active_pairing_already_exists",
	subscribe_pairing_topic_failure: "subscribe_pairing_topic_failure",
	pairing_expired: "pairing_expired",
	proposal_expired: "proposal_expired",
	proposal_listener_not_found: "proposal_listener_not_found"
}, rb = {
	session_approve_started: "session_approve_started",
	proposal_not_expired: "proposal_not_expired",
	session_namespaces_validation_success: "session_namespaces_validation_success",
	create_session_topic: "create_session_topic",
	subscribing_session_topic: "subscribing_session_topic",
	subscribe_session_topic_success: "subscribe_session_topic_success",
	publishing_session_approve: "publishing_session_approve",
	session_approve_publish_success: "session_approve_publish_success",
	store_session: "store_session",
	publishing_session_settle: "publishing_session_settle",
	session_settle_publish_success: "session_settle_publish_success",
	session_request_response_started: "session_request_response_started",
	session_request_response_validation_success: "session_request_response_validation_success",
	session_request_response_publish_started: "session_request_response_publish_started"
}, ib = {
	no_internet_connection: "no_internet_connection",
	no_wss_connection: "no_wss_connection",
	proposal_expired: "proposal_expired",
	subscribe_session_topic_failure: "subscribe_session_topic_failure",
	session_approve_publish_failure: "session_approve_publish_failure",
	session_settle_publish_failure: "session_settle_publish_failure",
	session_approve_namespace_validation_failure: "session_approve_namespace_validation_failure",
	proposal_not_found: "proposal_not_found",
	session_request_response_validation_failure: "session_request_response_validation_failure",
	session_request_response_publish_failure: "session_request_response_publish_failure"
}, ab = {
	authenticated_session_approve_started: "authenticated_session_approve_started",
	authenticated_session_not_expired: "authenticated_session_not_expired",
	chains_caip2_compliant: "chains_caip2_compliant",
	chains_evm_compliant: "chains_evm_compliant",
	create_authenticated_session_topic: "create_authenticated_session_topic",
	cacaos_verified: "cacaos_verified",
	store_authenticated_session: "store_authenticated_session",
	subscribing_authenticated_session_topic: "subscribing_authenticated_session_topic",
	subscribe_authenticated_session_topic_success: "subscribe_authenticated_session_topic_success",
	publishing_authenticated_session_approve: "publishing_authenticated_session_approve",
	authenticated_session_approve_publish_success: "authenticated_session_approve_publish_success"
}, ob = {
	no_internet_connection: "no_internet_connection",
	no_wss_connection: "no_wss_connection",
	missing_session_authenticate_request: "missing_session_authenticate_request",
	session_authenticate_request_expired: "session_authenticate_request_expired",
	chains_caip2_compliant_failure: "chains_caip2_compliant_failure",
	chains_evm_compliant_failure: "chains_evm_compliant_failure",
	invalid_cacao: "invalid_cacao",
	subscribe_authenticated_session_topic_failure: "subscribe_authenticated_session_topic_failure",
	authenticated_session_approve_publish_failure: "authenticated_session_approve_publish_failure",
	authenticated_session_pending_request_not_found: "authenticated_session_pending_request_not_found"
}, sb = .1, cb = "event-client", lb = "https://pulse.walletconnect.org/batch";
function ub(e, t) {
	if (e.length >= 255) throw TypeError("Alphabet too long");
	for (var n = /* @__PURE__ */ new Uint8Array(256), r = 0; r < n.length; r++) n[r] = 255;
	for (var i = 0; i < e.length; i++) {
		var a = e.charAt(i), o = a.charCodeAt(0);
		if (n[o] !== 255) throw TypeError(a + " is ambiguous");
		n[o] = i;
	}
	var s = e.length, c = e.charAt(0), l = Math.log(s) / Math.log(256), u = Math.log(256) / Math.log(s);
	function d(t) {
		if (t instanceof Uint8Array || (ArrayBuffer.isView(t) ? t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Array.isArray(t) && (t = Uint8Array.from(t))), !(t instanceof Uint8Array)) throw TypeError("Expected Uint8Array");
		if (t.length === 0) return "";
		for (var n = 0, r = 0, i = 0, a = t.length; i !== a && t[i] === 0;) i++, n++;
		for (var o = (a - i) * u + 1 >>> 0, l = new Uint8Array(o); i !== a;) {
			for (var d = t[i], f = 0, p = o - 1; (d !== 0 || f < r) && p !== -1; p--, f++) d += 256 * l[p] >>> 0, l[p] = d % s >>> 0, d = d / s >>> 0;
			if (d !== 0) throw Error("Non-zero carry");
			r = f, i++;
		}
		for (var m = o - r; m !== o && l[m] === 0;) m++;
		for (var h = c.repeat(n); m < o; ++m) h += e.charAt(l[m]);
		return h;
	}
	function f(e) {
		if (typeof e != "string") throw TypeError("Expected String");
		if (e.length === 0) return /* @__PURE__ */ new Uint8Array();
		var t = 0;
		if (e[t] !== " ") {
			for (var r = 0, i = 0; e[t] === c;) r++, t++;
			for (var a = (e.length - t) * l + 1 >>> 0, o = new Uint8Array(a); e[t];) {
				var u = n[e.charCodeAt(t)];
				if (u === 255) return;
				for (var d = 0, f = a - 1; (u !== 0 || d < i) && f !== -1; f--, d++) u += s * o[f] >>> 0, o[f] = u % 256 >>> 0, u = u / 256 >>> 0;
				if (u !== 0) throw Error("Non-zero carry");
				i = d, t++;
			}
			if (e[t] !== " ") {
				for (var p = a - i; p !== a && o[p] === 0;) p++;
				for (var m = new Uint8Array(r + (a - p)), h = r; p !== a;) m[h++] = o[p++];
				return m;
			}
		}
	}
	function p(e) {
		var n = f(e);
		if (n) return n;
		throw Error(`Non-${t} character`);
	}
	return {
		encode: d,
		decodeUnsafe: f,
		decode: p
	};
}
var db = ub, fb = (e) => {
	if (e instanceof Uint8Array && e.constructor.name === "Uint8Array") return e;
	if (e instanceof ArrayBuffer) return new Uint8Array(e);
	if (ArrayBuffer.isView(e)) return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
	throw Error("Unknown type, must be binary type");
}, pb = (e) => new TextEncoder().encode(e), mb = (e) => new TextDecoder().decode(e), hb = class {
	constructor(e, t, n) {
		this.name = e, this.prefix = t, this.baseEncode = n;
	}
	encode(e) {
		if (e instanceof Uint8Array) return `${this.prefix}${this.baseEncode(e)}`;
		throw Error("Unknown type, must be binary type");
	}
}, gb = class {
	constructor(e, t, n) {
		if (this.name = e, this.prefix = t, t.codePointAt(0) === void 0) throw Error("Invalid prefix character");
		this.prefixCodePoint = t.codePointAt(0), this.baseDecode = n;
	}
	decode(e) {
		if (typeof e == "string") {
			if (e.codePointAt(0) !== this.prefixCodePoint) throw Error(`Unable to decode multibase string ${JSON.stringify(e)}, ${this.name} decoder only supports inputs prefixed with ${this.prefix}`);
			return this.baseDecode(e.slice(this.prefix.length));
		}
		throw Error("Can only multibase decode strings");
	}
	or(e) {
		return vb(this, e);
	}
}, _b = class {
	constructor(e) {
		this.decoders = e;
	}
	or(e) {
		return vb(this, e);
	}
	decode(e) {
		let t = e[0], n = this.decoders[t];
		if (n) return n.decode(e);
		throw RangeError(`Unable to decode multibase string ${JSON.stringify(e)}, only inputs prefixed with ${Object.keys(this.decoders)} are supported`);
	}
}, vb = (e, t) => new _b({
	...e.decoders || { [e.prefix]: e },
	...t.decoders || { [t.prefix]: t }
}), yb = class {
	constructor(e, t, n, r) {
		this.name = e, this.prefix = t, this.baseEncode = n, this.baseDecode = r, this.encoder = new hb(e, t, n), this.decoder = new gb(e, t, r);
	}
	encode(e) {
		return this.encoder.encode(e);
	}
	decode(e) {
		return this.decoder.decode(e);
	}
}, bb = ({ name: e, prefix: t, encode: n, decode: r }) => new yb(e, t, n, r), xb = ({ prefix: e, name: t, alphabet: n }) => {
	let { encode: r, decode: i } = db(n, t);
	return bb({
		prefix: e,
		name: t,
		encode: r,
		decode: (e) => fb(i(e))
	});
}, Sb = (e, t, n, r) => {
	let i = {};
	for (let e = 0; e < t.length; ++e) i[t[e]] = e;
	let a = e.length;
	for (; e[a - 1] === "=";) --a;
	let o = new Uint8Array(a * n / 8 | 0), s = 0, c = 0, l = 0;
	for (let t = 0; t < a; ++t) {
		let a = i[e[t]];
		if (a === void 0) throw SyntaxError(`Non-${r} character`);
		c = c << n | a, s += n, s >= 8 && (s -= 8, o[l++] = 255 & c >> s);
	}
	if (s >= n || 255 & c << 8 - s) throw SyntaxError("Unexpected end of data");
	return o;
}, Cb = (e, t, n) => {
	let r = t[t.length - 1] === "=", i = (1 << n) - 1, a = "", o = 0, s = 0;
	for (let r = 0; r < e.length; ++r) for (s = s << 8 | e[r], o += 8; o > n;) o -= n, a += t[i & s >> o];
	if (o && (a += t[i & s << n - o]), r) for (; a.length * n & 7;) a += "=";
	return a;
}, wb = ({ name: e, prefix: t, bitsPerChar: n, alphabet: r }) => bb({
	prefix: t,
	name: e,
	encode(e) {
		return Cb(e, r, n);
	},
	decode(t) {
		return Sb(t, r, n, e);
	}
}), Tb = bb({
	prefix: "\0",
	name: "identity",
	encode: (e) => mb(e),
	decode: (e) => pb(e)
}), Eb = Object.freeze({
	__proto__: null,
	identity: Tb
}), Db = wb({
	prefix: "0",
	name: "base2",
	alphabet: "01",
	bitsPerChar: 1
}), Ob = Object.freeze({
	__proto__: null,
	base2: Db
}), kb = wb({
	prefix: "7",
	name: "base8",
	alphabet: "01234567",
	bitsPerChar: 3
}), Ab = Object.freeze({
	__proto__: null,
	base8: kb
}), jb = xb({
	prefix: "9",
	name: "base10",
	alphabet: "0123456789"
}), Mb = Object.freeze({
	__proto__: null,
	base10: jb
}), Nb = wb({
	prefix: "f",
	name: "base16",
	alphabet: "0123456789abcdef",
	bitsPerChar: 4
}), Pb = wb({
	prefix: "F",
	name: "base16upper",
	alphabet: "0123456789ABCDEF",
	bitsPerChar: 4
}), Fb = Object.freeze({
	__proto__: null,
	base16: Nb,
	base16upper: Pb
}), Ib = wb({
	prefix: "b",
	name: "base32",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567",
	bitsPerChar: 5
}), Lb = wb({
	prefix: "B",
	name: "base32upper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",
	bitsPerChar: 5
}), Rb = wb({
	prefix: "c",
	name: "base32pad",
	alphabet: "abcdefghijklmnopqrstuvwxyz234567=",
	bitsPerChar: 5
}), zb = wb({
	prefix: "C",
	name: "base32padupper",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567=",
	bitsPerChar: 5
}), Bb = wb({
	prefix: "v",
	name: "base32hex",
	alphabet: "0123456789abcdefghijklmnopqrstuv",
	bitsPerChar: 5
}), Vb = wb({
	prefix: "V",
	name: "base32hexupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV",
	bitsPerChar: 5
}), Hb = wb({
	prefix: "t",
	name: "base32hexpad",
	alphabet: "0123456789abcdefghijklmnopqrstuv=",
	bitsPerChar: 5
}), Ub = wb({
	prefix: "T",
	name: "base32hexpadupper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUV=",
	bitsPerChar: 5
}), Wb = wb({
	prefix: "h",
	name: "base32z",
	alphabet: "ybndrfg8ejkmcpqxot1uwisza345h769",
	bitsPerChar: 5
}), Gb = Object.freeze({
	__proto__: null,
	base32: Ib,
	base32upper: Lb,
	base32pad: Rb,
	base32padupper: zb,
	base32hex: Bb,
	base32hexupper: Vb,
	base32hexpad: Hb,
	base32hexpadupper: Ub,
	base32z: Wb
}), Kb = xb({
	prefix: "k",
	name: "base36",
	alphabet: "0123456789abcdefghijklmnopqrstuvwxyz"
}), qb = xb({
	prefix: "K",
	name: "base36upper",
	alphabet: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
}), Jb = Object.freeze({
	__proto__: null,
	base36: Kb,
	base36upper: qb
}), Yb = xb({
	name: "base58btc",
	prefix: "z",
	alphabet: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
}), Xb = xb({
	name: "base58flickr",
	prefix: "Z",
	alphabet: "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"
}), Zb = Object.freeze({
	__proto__: null,
	base58btc: Yb,
	base58flickr: Xb
}), Qb = wb({
	prefix: "m",
	name: "base64",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
	bitsPerChar: 6
}), $b = wb({
	prefix: "M",
	name: "base64pad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
	bitsPerChar: 6
}), e8 = wb({
	prefix: "u",
	name: "base64url",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",
	bitsPerChar: 6
}), t8 = wb({
	prefix: "U",
	name: "base64urlpad",
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=",
	bitsPerChar: 6
}), n8 = Object.freeze({
	__proto__: null,
	base64: Qb,
	base64pad: $b,
	base64url: e8,
	base64urlpad: t8
}), r8 = Array.from("🚀🪐☄🛰🌌🌑🌒🌓🌔🌕🌖🌗🌘🌍🌏🌎🐉☀💻🖥💾💿😂❤😍🤣😊🙏💕😭😘👍😅👏😁🔥🥰💔💖💙😢🤔😆🙄💪😉☺👌🤗💜😔😎😇🌹🤦🎉💞✌✨🤷😱😌🌸🙌😋💗💚😏💛🙂💓🤩😄😀🖤😃💯🙈👇🎶😒🤭❣😜💋👀😪😑💥🙋😞😩😡🤪👊🥳😥🤤👉💃😳✋😚😝😴🌟😬🙃🍀🌷😻😓⭐✅🥺🌈😈🤘💦✔😣🏃💐☹🎊💘😠☝😕🌺🎂🌻😐🖕💝🙊😹🗣💫💀👑🎵🤞😛🔴😤🌼😫⚽🤙☕🏆🤫👈😮🙆🍻🍃🐶💁😲🌿🧡🎁⚡🌞🎈❌✊👋😰🤨😶🤝🚶💰🍓💢🤟🙁🚨💨🤬✈🎀🍺🤓😙💟🌱😖👶🥴▶➡❓💎💸⬇😨🌚🦋😷🕺⚠🙅😟😵👎🤲🤠🤧📌🔵💅🧐🐾🍒😗🤑🌊🤯🐷☎💧😯💆👆🎤🙇🍑❄🌴💣🐸💌📍🥀🤢👅💡💩👐📸👻🤐🤮🎼🥵🚩🍎🍊👼💍📣🥂"), i8 = r8.reduce((e, t, n) => (e[n] = t, e), []), a8 = r8.reduce((e, t, n) => (e[t.codePointAt(0)] = n, e), []);
function o8(e) {
	return e.reduce((e, t) => (e += i8[t], e), "");
}
function s8(e) {
	let t = [];
	for (let n of e) {
		let e = a8[n.codePointAt(0)];
		if (e === void 0) throw Error(`Non-base256emoji character: ${n}`);
		t.push(e);
	}
	return new Uint8Array(t);
}
var c8 = bb({
	prefix: "🚀",
	name: "base256emoji",
	encode: o8,
	decode: s8
}), l8 = Object.freeze({
	__proto__: null,
	base256emoji: c8
}), u8 = m8, d8 = 128, f8 = -128, p8 = 2 ** 31;
function m8(e, t, n) {
	t = t || [], n = n || 0;
	for (var r = n; e >= p8;) t[n++] = e & 255 | d8, e /= 128;
	for (; e & f8;) t[n++] = e & 255 | d8, e >>>= 7;
	return t[n] = e | 0, m8.bytes = n - r + 1, t;
}
var h8 = v8, g8 = 128, _8 = 127;
function v8(e, t) {
	var n = 0, t = t || 0, r = 0, i = t, a, o = e.length;
	do {
		if (i >= o) throw v8.bytes = 0, /* @__PURE__ */ RangeError("Could not decode varint");
		a = e[i++], n += r < 28 ? (a & _8) << r : (a & _8) * 2 ** r, r += 7;
	} while (a >= g8);
	return v8.bytes = i - t, n;
}
var y8 = 128, b8 = 2 ** 14, x8 = 2 ** 21, S8 = 2 ** 28, C8 = 2 ** 35, w8 = 2 ** 42, T8 = 2 ** 49, E8 = 2 ** 56, D8 = 2 ** 63, O8 = {
	encode: u8,
	decode: h8,
	encodingLength: function(e) {
		return e < y8 ? 1 : e < b8 ? 2 : e < x8 ? 3 : e < S8 ? 4 : e < C8 ? 5 : e < w8 ? 6 : e < T8 ? 7 : e < E8 ? 8 : e < D8 ? 9 : 10;
	}
}, k8 = (e, t, n = 0) => (O8.encode(e, t, n), t), A8 = (e) => O8.encodingLength(e), j8 = (e, t) => {
	let n = t.byteLength, r = A8(e), i = r + A8(n), a = new Uint8Array(i + n);
	return k8(e, a, 0), k8(n, a, r), a.set(t, i), new M8(e, n, t, a);
}, M8 = class {
	constructor(e, t, n, r) {
		this.code = e, this.size = t, this.digest = n, this.bytes = r;
	}
}, N8 = ({ name: e, code: t, encode: n }) => new P8(e, t, n), P8 = class {
	constructor(e, t, n) {
		this.name = e, this.code = t, this.encode = n;
	}
	digest(e) {
		if (e instanceof Uint8Array) {
			let t = this.encode(e);
			return t instanceof Uint8Array ? j8(this.code, t) : t.then((e) => j8(this.code, e));
		}
		throw Error("Unknown type, must be binary type");
	}
}, F8 = (e) => async (t) => new Uint8Array(await crypto.subtle.digest(e, t)), I8 = N8({
	name: "sha2-256",
	code: 18,
	encode: F8("SHA-256")
}), L8 = N8({
	name: "sha2-512",
	code: 19,
	encode: F8("SHA-512")
}), R8 = Object.freeze({
	__proto__: null,
	sha256: I8,
	sha512: L8
}), z8 = 0, B8 = "identity", V8 = fb, H8 = Object.freeze({
	__proto__: null,
	identity: {
		code: z8,
		name: B8,
		encode: V8,
		digest: (e) => j8(z8, V8(e))
	}
});
new TextEncoder(), new TextDecoder();
var U8 = {
	...Eb,
	...Ob,
	...Ab,
	...Mb,
	...Fb,
	...Gb,
	...Jb,
	...Zb,
	...n8,
	...l8
};
({
	...R8,
	...H8
});
function W8(e) {
	return globalThis.Buffer == null ? e : new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
}
function G8(e = 0) {
	return globalThis.Buffer != null && globalThis.Buffer.allocUnsafe != null ? W8(globalThis.Buffer.allocUnsafe(e)) : new Uint8Array(e);
}
function K8(e, t, n, r) {
	return {
		name: e,
		prefix: t,
		encoder: {
			name: e,
			prefix: t,
			encode: n
		},
		decoder: { decode: r }
	};
}
var q8 = K8("utf8", "u", (e) => "u" + new TextDecoder("utf8").decode(e), (e) => new TextEncoder().encode(e.substring(1))), J8 = K8("ascii", "a", (e) => {
	let t = "a";
	for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
	return t;
}, (e) => {
	e = e.substring(1);
	let t = G8(e.length);
	for (let n = 0; n < e.length; n++) t[n] = e.charCodeAt(n);
	return t;
}), Y8 = {
	utf8: q8,
	"utf-8": q8,
	hex: U8.base16,
	latin1: J8,
	ascii: J8,
	binary: J8,
	...U8
};
function X8(e, t = "utf8") {
	let n = Y8[t];
	if (!n) throw Error(`Unsupported encoding "${t}"`);
	return (t === "utf8" || t === "utf-8") && globalThis.Buffer != null && globalThis.Buffer.from != null ? W8(globalThis.Buffer.from(e, "utf-8")) : n.decoder.decode(`${n.prefix}${e}`);
}
var Z8 = Object.defineProperty, Q8 = (e, t, n) => t in e ? Z8(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, $8 = (e, t, n) => Q8(e, typeof t == "symbol" ? t : t + "", n), ex = class {
	constructor(e, t) {
		this.core = e, this.logger = t, $8(this, "keychain", /* @__PURE__ */ new Map()), $8(this, "name", O6), $8(this, "version", "0.3"), $8(this, "initialized", !1), $8(this, "storagePrefix", S6), $8(this, "init", async () => {
			if (!this.initialized) {
				let e = await this.getKeyChain();
				typeof e < "u" && (this.keychain = e), this.initialized = !0;
			}
		}), $8(this, "has", (e) => (this.isInitialized(), this.keychain.has(e))), $8(this, "set", async (e, t) => {
			this.isInitialized(), this.keychain.set(e, t), await this.persist();
		}), $8(this, "get", (e) => {
			this.isInitialized();
			let t = this.keychain.get(e);
			if (typeof t > "u") {
				let { message: t } = V("NO_MATCHING_KEY", `${this.name}: ${e}`);
				throw Error(t);
			}
			return t;
		}), $8(this, "del", async (e) => {
			this.isInitialized(), this.keychain.delete(e), await this.persist();
		}), this.core = e, this.logger = ot(t, this.name);
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name;
	}
	async setKeyChain(e) {
		await this.core.storage.setItem(this.storageKey, Hh(e));
	}
	async getKeyChain() {
		let e = await this.core.storage.getItem(this.storageKey);
		return typeof e < "u" ? Uh(e) : void 0;
	}
	async persist() {
		await this.setKeyChain(this.keychain);
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, tx = Object.defineProperty, nx = (e, t, n) => t in e ? tx(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, rx = (e, t, n) => nx(e, typeof t == "symbol" ? t : t + "", n), ix = class {
	constructor(e, t, n) {
		this.core = e, this.logger = t, rx(this, "name", T6), rx(this, "keychain"), rx(this, "randomSessionIdentifier", c2()), rx(this, "initialized", !1), rx(this, "clientId"), rx(this, "init", async () => {
			this.initialized || (await this.keychain.init(), this.initialized = !0);
		}), rx(this, "hasKeys", (e) => (this.isInitialized(), this.keychain.has(e))), rx(this, "getClientId", async () => {
			if (this.isInitialized(), this.clientId) return this.clientId;
			let e = Gs(Zs(await this.getClientSeed()).publicKey);
			return this.clientId = e, e;
		}), rx(this, "generateKeyPair", () => {
			this.isInitialized();
			let e = s2();
			return this.setPrivateKey(e.publicKey, e.privateKey);
		}), rx(this, "signJWT", async (e) => {
			this.isInitialized();
			let t = Zs(await this.getClientSeed());
			return await Qs(this.randomSessionIdentifier, e, D6, t);
		}), rx(this, "generateSharedKey", (e, t, n) => {
			this.isInitialized();
			let r = l2(this.getPrivateKey(e), t);
			return this.setSymKey(r, n);
		}), rx(this, "setSymKey", async (e, t) => {
			this.isInitialized();
			let n = t || u2(e);
			return await this.keychain.set(n, e), n;
		}), rx(this, "deleteKeyPair", async (e) => {
			this.isInitialized(), await this.keychain.del(e);
		}), rx(this, "deleteSymKey", async (e) => {
			this.isInitialized(), await this.keychain.del(e);
		}), rx(this, "encode", async (e, t, n) => {
			this.isInitialized();
			let r = C2(n), i = ar(t);
			if (T2(r)) return v2(i, n?.encoding);
			if (w2(r)) {
				let t = r.senderPublicKey, n = r.receiverPublicKey;
				e = await this.generateSharedKey(t, n);
			}
			let a = this.getSymKey(e), { type: o, senderPublicKey: s } = r;
			return g2({
				type: o,
				symKey: a,
				message: i,
				senderPublicKey: s,
				encoding: n?.encoding
			});
		}), rx(this, "decode", async (e, t, n) => {
			this.isInitialized();
			let r = S2(t, n);
			if (T2(r)) return ir(y2(t, n?.encoding));
			if (w2(r)) {
				let t = r.receiverPublicKey, n = r.senderPublicKey;
				e = await this.generateSharedKey(t, n);
			}
			try {
				return ir(_2({
					symKey: this.getSymKey(e),
					encoded: t,
					encoding: n?.encoding
				}));
			} catch (t) {
				this.logger.error(`Failed to decode message from topic: '${e}', clientId: '${await this.getClientId()}'`), this.logger.error(t);
			}
		}), rx(this, "getPayloadType", (e, t = e2) => p2(x2({
			encoded: e,
			encoding: t
		}).type)), rx(this, "getPayloadSenderPublicKey", (e, t = e2) => {
			let n = x2({
				encoded: e,
				encoding: t
			});
			return n.senderPublicKey ? ah(n.senderPublicKey, $y) : void 0;
		}), this.core = e, this.logger = ot(t, this.name), this.keychain = n || new ex(this.core, this.logger);
	}
	get context() {
		return it(this.logger);
	}
	async setPrivateKey(e, t) {
		return await this.keychain.set(e, t), e;
	}
	getPrivateKey(e) {
		return this.keychain.get(e);
	}
	async getClientSeed() {
		let e = "";
		try {
			e = this.keychain.get(E6);
		} catch {
			e = c2(), await this.keychain.set(E6, e);
		}
		return X8(e, "base16");
	}
	getSymKey(e) {
		return this.keychain.get(e);
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, ax = Object.defineProperty, ox = Object.defineProperties, sx = Object.getOwnPropertyDescriptors, cx = Object.getOwnPropertySymbols, lx = Object.prototype.hasOwnProperty, ux = Object.prototype.propertyIsEnumerable, dx = (e, t, n) => t in e ? ax(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, fx = (e, t) => {
	for (var n in t || (t = {})) lx.call(t, n) && dx(e, n, t[n]);
	if (cx) for (var n of cx(t)) ux.call(t, n) && dx(e, n, t[n]);
	return e;
}, px = (e, t) => ox(e, sx(t)), mx = (e, t, n) => dx(e, typeof t == "symbol" ? t : t + "", n), hx = class extends Or {
	constructor(e, t) {
		super(e, t), this.logger = e, this.core = t, mx(this, "messages", /* @__PURE__ */ new Map()), mx(this, "messagesWithoutClientAck", /* @__PURE__ */ new Map()), mx(this, "name", k6), mx(this, "version", "0.3"), mx(this, "initialized", !1), mx(this, "storagePrefix", S6), mx(this, "init", async () => {
			if (!this.initialized) {
				this.logger.trace("Initialized");
				try {
					let e = await this.getRelayerMessages();
					typeof e < "u" && (this.messages = e);
					let t = await this.getRelayerMessagesWithoutClientAck();
					typeof t < "u" && (this.messagesWithoutClientAck = t), this.logger.debug(`Successfully Restored records for ${this.name}`), this.logger.trace({
						type: "method",
						method: "restore",
						size: this.messages.size
					});
				} catch (e) {
					this.logger.debug(`Failed to Restore records for ${this.name}`), this.logger.error(e);
				} finally {
					this.initialized = !0;
				}
			}
		}), mx(this, "set", async (e, t, n) => {
			this.isInitialized();
			let r = d2(t), i = this.messages.get(e);
			if (typeof i > "u" && (i = {}), typeof i[r] < "u") return r;
			if (i[r] = t, this.messages.set(e, i), n === L6.inbound) {
				let n = this.messagesWithoutClientAck.get(e) || {};
				this.messagesWithoutClientAck.set(e, px(fx({}, n), { [r]: t }));
			}
			return await this.persist(), r;
		}), mx(this, "get", (e) => {
			this.isInitialized();
			let t = this.messages.get(e);
			return typeof t > "u" && (t = {}), t;
		}), mx(this, "getWithoutAck", (e) => {
			this.isInitialized();
			let t = {};
			for (let n of e) {
				let e = this.messagesWithoutClientAck.get(n) || {};
				t[n] = Object.values(e);
			}
			return t;
		}), mx(this, "has", (e, t) => (this.isInitialized(), typeof this.get(e)[d2(t)] < "u")), mx(this, "ack", async (e, t) => {
			this.isInitialized();
			let n = this.messagesWithoutClientAck.get(e);
			if (typeof n > "u") return;
			let r = d2(t);
			delete n[r], Object.keys(n).length === 0 ? this.messagesWithoutClientAck.delete(e) : this.messagesWithoutClientAck.set(e, n), await this.persist();
		}), mx(this, "del", async (e) => {
			this.isInitialized(), this.messages.delete(e), this.messagesWithoutClientAck.delete(e), await this.persist();
		}), this.logger = ot(e, this.name), this.core = t;
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name;
	}
	get storageKeyWithoutClientAck() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name + "_withoutClientAck";
	}
	async setRelayerMessages(e) {
		await this.core.storage.setItem(this.storageKey, Hh(e));
	}
	async setRelayerMessagesWithoutClientAck(e) {
		await this.core.storage.setItem(this.storageKeyWithoutClientAck, Hh(e));
	}
	async getRelayerMessages() {
		let e = await this.core.storage.getItem(this.storageKey);
		return typeof e < "u" ? Uh(e) : void 0;
	}
	async getRelayerMessagesWithoutClientAck() {
		let e = await this.core.storage.getItem(this.storageKeyWithoutClientAck);
		return typeof e < "u" ? Uh(e) : void 0;
	}
	async persist() {
		await this.setRelayerMessages(this.messages), await this.setRelayerMessagesWithoutClientAck(this.messagesWithoutClientAck);
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, gx = Object.defineProperty, _x = Object.defineProperties, vx = Object.getOwnPropertyDescriptors, yx = Object.getOwnPropertySymbols, bx = Object.prototype.hasOwnProperty, xx = Object.prototype.propertyIsEnumerable, Sx = (e, t, n) => t in e ? gx(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Cx = (e, t) => {
	for (var n in t || (t = {})) bx.call(t, n) && Sx(e, n, t[n]);
	if (yx) for (var n of yx(t)) xx.call(t, n) && Sx(e, n, t[n]);
	return e;
}, wx = (e, t) => _x(e, vx(t)), Tx = (e, t, n) => Sx(e, typeof t == "symbol" ? t : t + "", n), Ex = class extends kr {
	constructor(e, t) {
		super(e, t), this.relayer = e, this.logger = t, Tx(this, "events", new Cn.EventEmitter()), Tx(this, "name", j6), Tx(this, "queue", /* @__PURE__ */ new Map()), Tx(this, "publishTimeout", (0, z.toMiliseconds)(z.ONE_MINUTE)), Tx(this, "initialPublishTimeout", (0, z.toMiliseconds)(z.ONE_SECOND * 15)), Tx(this, "needsTransportRestart", !1), Tx(this, "publish", async (e, t, n) => {
			var r, i, a;
			this.logger.debug("Publishing Payload"), this.logger.trace({
				type: "method",
				method: "publish",
				params: {
					topic: e,
					message: t,
					opts: n
				}
			});
			let o = n?.ttl || A6, s = n?.prompt || !1, c = n?.tag || 0, l = n?.id || z3().toString(), u = k2(O2().protocol), d = {
				id: l,
				method: n?.publishMethod || u.publish,
				params: Cx({
					topic: e,
					message: t,
					ttl: o,
					prompt: s,
					tag: c,
					attestation: n?.attestation
				}, n?.tvf)
			}, f = `Failed to publish payload, please try again. id:${l} tag:${c}`;
			try {
				m4(d.params?.prompt) && ((r = d.params) == null || delete r.prompt), m4(d.params?.tag) && ((i = d.params) == null || delete i.tag);
				let a = new Promise(async (e) => {
					let t = ({ id: n }) => {
						d.id?.toString() === n.toString() && (this.removeRequestFromQueue(n), this.relayer.events.removeListener(P6.publish, t), e());
					};
					this.relayer.events.on(P6.publish, t);
					let r = Gh(new Promise((e, t) => {
						this.rpcPublish(d, n).then(e).catch((e) => {
							this.logger.warn(e, e?.message), t(e);
						});
					}), this.initialPublishTimeout, `Failed initial publish, retrying.... id:${l} tag:${c}`);
					try {
						await r, this.events.removeListener(P6.publish, t);
					} catch (e) {
						this.queue.set(l, {
							request: d,
							opts: n,
							attempt: 1
						}), this.logger.warn(e, e?.message);
					}
				});
				this.logger.trace({
					type: "method",
					method: "publish",
					params: {
						id: l,
						topic: e,
						message: t,
						opts: n
					}
				}), await Gh(a, this.publishTimeout, f);
			} catch (e) {
				if (this.logger.debug("Failed to Publish Payload"), this.logger.error(e), (a = n?.internal) != null && a.throwOnFailedPublish) throw e;
			} finally {
				this.queue.delete(l);
			}
		}), Tx(this, "publishCustom", async (e) => {
			var t, n, r;
			this.logger.debug("Publishing custom payload"), this.logger.trace({
				type: "method",
				method: "publishCustom",
				params: e
			});
			let { payload: i, opts: a = {} } = e, { attestation: o, tvf: s, publishMethod: c, prompt: l, tag: u, ttl: d = z.FIVE_MINUTES } = a, f = a.id || z3().toString(), p = k2(O2().protocol), m = c || p.publish, h = {
				id: f,
				method: m,
				params: Cx(wx(Cx({}, i), {
					ttl: d,
					prompt: l,
					tag: u,
					attestation: o
				}), s)
			}, g = `Failed to publish custom payload, please try again. id:${f} tag:${u}`;
			try {
				m4(h.params?.prompt) && ((t = h.params) == null || delete t.prompt), m4(h.params?.tag) && ((n = h.params) == null || delete n.tag);
				let e = new Promise(async (e) => {
					let t = ({ id: n }) => {
						h.id?.toString() === n.toString() && (this.removeRequestFromQueue(n), this.relayer.events.removeListener(P6.publish, t), e());
					};
					this.relayer.events.on(P6.publish, t);
					let n = Gh(new Promise((e, t) => {
						this.rpcPublish(h, a).then(e).catch((e) => {
							this.logger.warn(e, e?.message), t(e);
						});
					}), this.initialPublishTimeout, `Failed initial custom payload publish, retrying.... method:${m} id:${f} tag:${u}`);
					try {
						await n, this.events.removeListener(P6.publish, t);
					} catch (e) {
						this.queue.set(f, {
							request: h,
							opts: a,
							attempt: 1
						}), this.logger.warn(e, e?.message);
					}
				});
				this.logger.trace({
					type: "method",
					method: "publish",
					params: {
						id: f,
						payload: i,
						opts: a
					}
				}), await Gh(e, this.publishTimeout, g);
			} catch (e) {
				if (this.logger.debug("Failed to Publish Payload"), this.logger.error(e), (r = a?.internal) != null && r.throwOnFailedPublish) throw e;
			} finally {
				this.queue.delete(f);
			}
		}), Tx(this, "on", (e, t) => {
			this.events.on(e, t);
		}), Tx(this, "once", (e, t) => {
			this.events.once(e, t);
		}), Tx(this, "off", (e, t) => {
			this.events.off(e, t);
		}), Tx(this, "removeListener", (e, t) => {
			this.events.removeListener(e, t);
		}), this.relayer = e, this.logger = ot(t, this.name), this.registerEventListeners();
	}
	get context() {
		return it(this.logger);
	}
	async rpcPublish(e, t) {
		this.logger.debug("Outgoing Relay Payload"), this.logger.trace({
			type: "message",
			direction: "outgoing",
			request: e
		});
		let n = await this.relayer.request(e);
		return this.relayer.events.emit(P6.publish, Cx(Cx({}, e), t)), this.logger.debug("Successfully Published Payload"), n;
	}
	removeRequestFromQueue(e) {
		this.queue.delete(e);
	}
	checkQueue() {
		this.queue.forEach(async (e, t) => {
			let n = e.attempt + 1;
			this.queue.set(t, wx(Cx({}, e), { attempt: n })), this.logger.warn({}, `Publisher: queue->publishing: ${e.request.id}, tag: ${e.request.params?.tag}, attempt: ${n}`), await this.rpcPublish(e.request, e.opts), this.logger.warn({}, `Publisher: queue->published: ${e.request.id}`);
		});
	}
	registerEventListeners() {
		this.relayer.core.heartbeat.on(En.pulse, () => {
			this.needsTransportRestart ? (this.needsTransportRestart = !1, this.relayer.events.emit(P6.connection_stalled)) : this.checkQueue();
		}), this.relayer.on(P6.message_ack, (e) => {
			this.removeRequestFromQueue(e.id.toString());
		});
	}
}, Dx = Object.defineProperty, Ox = (e, t, n) => t in e ? Dx(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, kx = (e, t, n) => Ox(e, typeof t == "symbol" ? t : t + "", n), Ax = class {
	constructor() {
		kx(this, "map", /* @__PURE__ */ new Map()), kx(this, "set", (e, t) => {
			let n = this.get(e);
			this.exists(e, t) || this.map.set(e, [...n, t]);
		}), kx(this, "get", (e) => this.map.get(e) || []), kx(this, "exists", (e, t) => this.get(e).includes(t)), kx(this, "delete", (e, t) => {
			if (typeof t > "u") {
				this.map.delete(e);
				return;
			}
			if (!this.map.has(e)) return;
			let n = this.get(e);
			if (!this.exists(e, t)) return;
			let r = n.filter((e) => e !== t);
			r.length ? this.map.set(e, r) : this.map.delete(e);
		}), kx(this, "clear", () => {
			this.map.clear();
		});
	}
	get topics() {
		return Array.from(this.map.keys());
	}
}, jx = Object.defineProperty, Mx = Object.defineProperties, Nx = Object.getOwnPropertyDescriptors, Px = Object.getOwnPropertySymbols, Fx = Object.prototype.hasOwnProperty, Ix = Object.prototype.propertyIsEnumerable, Lx = (e, t, n) => t in e ? jx(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Rx = (e, t) => {
	for (var n in t || (t = {})) Fx.call(t, n) && Lx(e, n, t[n]);
	if (Px) for (var n of Px(t)) Ix.call(t, n) && Lx(e, n, t[n]);
	return e;
}, zx = (e, t) => Mx(e, Nx(t)), q = (e, t, n) => Lx(e, typeof t == "symbol" ? t : t + "", n), Bx = class extends Mr {
	constructor(e, t) {
		super(e, t), this.relayer = e, this.logger = t, q(this, "subscriptions", /* @__PURE__ */ new Map()), q(this, "topicMap", new Ax()), q(this, "events", new Cn.EventEmitter()), q(this, "name", B6), q(this, "version", "0.3"), q(this, "pending", /* @__PURE__ */ new Map()), q(this, "cached", []), q(this, "initialized", !1), q(this, "storagePrefix", S6), q(this, "subscribeTimeout", (0, z.toMiliseconds)(z.ONE_MINUTE)), q(this, "initialSubscribeTimeout", (0, z.toMiliseconds)(z.ONE_SECOND * 15)), q(this, "clientId"), q(this, "batchSubscribeTopicsLimit", 500), q(this, "init", async () => {
			this.initialized || (this.logger.trace("Initialized"), this.registerEventListeners(), await this.restore()), this.initialized = !0;
		}), q(this, "subscribe", async (e, t) => {
			var n;
			this.isInitialized(), this.logger.debug("Subscribing Topic"), this.logger.trace({
				type: "method",
				method: "subscribe",
				params: {
					topic: e,
					opts: t
				}
			});
			try {
				let r = O2(t), i = {
					topic: e,
					relay: r,
					transportType: t?.transportType
				};
				(n = t?.internal) != null && n.skipSubscribe || this.pending.set(e, i);
				let a = await this.rpcSubscribe(e, r, t);
				return typeof a == "string" && (this.onSubscribe(a, i), this.logger.debug("Successfully Subscribed Topic"), this.logger.trace({
					type: "method",
					method: "subscribe",
					params: {
						topic: e,
						opts: t
					}
				})), a;
			} catch (e) {
				throw this.logger.debug("Failed to Subscribe Topic"), this.logger.error(e), e;
			}
		}), q(this, "unsubscribe", async (e, t) => {
			this.isInitialized(), typeof t?.id < "u" ? await this.unsubscribeById(e, t.id, t) : await this.unsubscribeByTopic(e, t);
		}), q(this, "isSubscribed", (e) => new Promise((t) => {
			t(this.topicMap.topics.includes(e));
		})), q(this, "isKnownTopic", (e) => new Promise((t) => {
			t(this.topicMap.topics.includes(e) || this.pending.has(e) || this.cached.some((t) => t.topic === e));
		})), q(this, "on", (e, t) => {
			this.events.on(e, t);
		}), q(this, "once", (e, t) => {
			this.events.once(e, t);
		}), q(this, "off", (e, t) => {
			this.events.off(e, t);
		}), q(this, "removeListener", (e, t) => {
			this.events.removeListener(e, t);
		}), q(this, "start", async () => {
			await this.onConnect();
		}), q(this, "stop", async () => {
			await this.onDisconnect();
		}), q(this, "restart", async () => {
			await this.restore(), await this.onRestart();
		}), q(this, "checkPending", async () => {
			if (this.pending.size === 0 && (!this.initialized || !this.relayer.connected)) return;
			let e = [];
			this.pending.forEach((t) => {
				e.push(t);
			}), await this.batchSubscribe(e);
		}), q(this, "registerEventListeners", () => {
			this.relayer.core.heartbeat.on(En.pulse, async () => {
				await this.checkPending();
			}), this.events.on(z6.created, async (e) => {
				let t = z6.created;
				this.logger.info(`Emitting ${t}`), this.logger.debug({
					type: "event",
					event: t,
					data: e
				}), await this.persist();
			}), this.events.on(z6.deleted, async (e) => {
				let t = z6.deleted;
				this.logger.info(`Emitting ${t}`), this.logger.debug({
					type: "event",
					event: t,
					data: e
				}), await this.persist();
			});
		}), this.relayer = e, this.logger = ot(t, this.name), this.clientId = "";
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.relayer.core.customStoragePrefix + "//" + this.name;
	}
	get length() {
		return this.subscriptions.size;
	}
	get ids() {
		return Array.from(this.subscriptions.keys());
	}
	get values() {
		return Array.from(this.subscriptions.values());
	}
	get topics() {
		return this.topicMap.topics;
	}
	get hasAnyTopics() {
		return this.topicMap.topics.length > 0 || this.pending.size > 0 || this.cached.length > 0 || this.subscriptions.size > 0;
	}
	hasSubscription(e, t) {
		let n = !1;
		try {
			n = this.getSubscription(e).topic === t;
		} catch {}
		return n;
	}
	reset() {
		this.cached = [], this.initialized = !0;
	}
	onDisable() {
		this.values.length > 0 && (this.cached = this.values), this.subscriptions.clear(), this.topicMap.clear();
	}
	async unsubscribeByTopic(e, t) {
		let n = this.topicMap.get(e);
		await Promise.all(n.map(async (n) => await this.unsubscribeById(e, n, t)));
	}
	async unsubscribeById(e, t, n) {
		this.logger.debug("Unsubscribing Topic"), this.logger.trace({
			type: "method",
			method: "unsubscribe",
			params: {
				topic: e,
				id: t,
				opts: n
			}
		});
		try {
			let r = O2(n);
			await this.restartToComplete({
				topic: e,
				id: t,
				relay: r
			}), await this.rpcUnsubscribe(e, t, r);
			let i = H("USER_DISCONNECTED", `${this.name}, ${e}`);
			await this.onUnsubscribe(e, t, i), this.logger.debug("Successfully Unsubscribed Topic"), this.logger.trace({
				type: "method",
				method: "unsubscribe",
				params: {
					topic: e,
					id: t,
					opts: n
				}
			});
		} catch (e) {
			throw this.logger.debug("Failed to Unsubscribe Topic"), this.logger.error(e), e;
		}
	}
	async rpcSubscribe(e, t, n) {
		var r;
		let i = await this.getSubscriptionId(e);
		if ((r = n?.internal) != null && r.skipSubscribe) return i;
		n && n?.transportType !== K.relay || await this.restartToComplete({
			topic: e,
			id: e,
			relay: t
		});
		let a = {
			method: k2(t.protocol).subscribe,
			params: { topic: e }
		};
		this.logger.debug("Outgoing Relay Payload"), this.logger.trace({
			type: "payload",
			direction: "outgoing",
			request: a
		});
		let o = n?.internal?.throwOnFailedPublish;
		try {
			if (n?.transportType === K.link_mode) return setTimeout(() => {
				(this.relayer.connected || this.relayer.connecting) && this.relayer.request(a).catch((e) => this.logger.warn(e));
			}, (0, z.toMiliseconds)(z.ONE_SECOND)), i;
			let t = await Gh(new Promise(async (t) => {
				let n = (r) => {
					r.topic === e && (this.events.removeListener(z6.created, n), t(r.id));
				};
				this.events.on(z6.created, n);
				try {
					let r = await Gh(new Promise((e, t) => {
						this.relayer.request(a).catch((e) => {
							this.logger.warn(e, e?.message), t(e);
						}).then(e);
					}), this.initialSubscribeTimeout, `Subscribing to ${e} failed, please try again`);
					this.events.removeListener(z6.created, n), t(r);
				} catch {}
			}), this.subscribeTimeout, `Subscribing to ${e} failed, please try again`);
			if (!t && o) throw Error(`Subscribing to ${e} failed, please try again`);
			return t ? i : null;
		} catch (e) {
			if (this.logger.debug("Outgoing Relay Subscribe Payload stalled"), this.relayer.events.emit(P6.connection_stalled), o) throw e;
		}
		return null;
	}
	async rpcBatchSubscribe(e) {
		if (!e.length) return !0;
		let t = {
			method: k2(e[0].relay.protocol).batchSubscribe,
			params: { topics: e.map((e) => e.topic) }
		};
		this.logger.debug("Outgoing Relay Payload"), this.logger.trace({
			type: "payload",
			direction: "outgoing",
			request: t
		});
		try {
			return await Gh(new Promise((e, n) => {
				this.relayer.request(t).then(e).catch((e) => {
					this.logger.warn(e), n(e);
				});
			}), this.subscribeTimeout, "rpcBatchSubscribe failed, please try again"), !0;
		} catch {
			return this.relayer.events.emit(P6.connection_stalled), !1;
		}
	}
	async rpcBatchFetchMessages(e) {
		if (!e.length) return;
		let t = {
			method: k2(e[0].relay.protocol).batchFetchMessages,
			params: { topics: e.map((e) => e.topic) }
		};
		this.logger.debug("Outgoing Relay Payload"), this.logger.trace({
			type: "payload",
			direction: "outgoing",
			request: t
		});
		let n;
		try {
			n = await await Gh(new Promise((e, n) => {
				this.relayer.request(t).catch((e) => {
					this.logger.warn(e), n(e);
				}).then(e);
			}), this.subscribeTimeout, "rpcBatchFetchMessages failed, please try again");
		} catch {
			this.relayer.events.emit(P6.connection_stalled);
		}
		return n;
	}
	rpcUnsubscribe(e, t, n) {
		let r = {
			method: k2(n.protocol).unsubscribe,
			params: {
				topic: e,
				id: t
			}
		};
		return this.logger.debug("Outgoing Relay Payload"), this.logger.trace({
			type: "payload",
			direction: "outgoing",
			request: r
		}), this.relayer.request(r);
	}
	onSubscribe(e, t) {
		this.setSubscription(e, zx(Rx({}, t), { id: e })), this.pending.delete(t.topic);
	}
	onBatchSubscribe(e) {
		e.length && e.forEach((e) => {
			this.setSubscription(e.id, Rx({}, e)), this.pending.delete(e.topic);
		});
	}
	async onUnsubscribe(e, t, n) {
		this.events.removeAllListeners(t), this.hasSubscription(t, e) && this.deleteSubscription(t, n), await this.relayer.messages.del(e);
	}
	async setRelayerSubscriptions(e) {
		await this.relayer.core.storage.setItem(this.storageKey, e);
	}
	async getRelayerSubscriptions() {
		return await this.relayer.core.storage.getItem(this.storageKey);
	}
	setSubscription(e, t) {
		this.logger.debug("Setting subscription"), this.logger.trace({
			type: "method",
			method: "setSubscription",
			id: e,
			subscription: t
		}), this.addSubscription(e, t);
	}
	addSubscription(e, t) {
		this.subscriptions.set(e, Rx({}, t)), this.topicMap.set(t.topic, e), this.events.emit(z6.created, t);
	}
	getSubscription(e) {
		this.logger.debug("Getting subscription"), this.logger.trace({
			type: "method",
			method: "getSubscription",
			id: e
		});
		let t = this.subscriptions.get(e);
		if (!t) {
			let { message: t } = V("NO_MATCHING_KEY", `${this.name}: ${e}`);
			throw Error(t);
		}
		return t;
	}
	deleteSubscription(e, t) {
		this.logger.debug("Deleting subscription"), this.logger.trace({
			type: "method",
			method: "deleteSubscription",
			id: e,
			reason: t
		});
		let n = this.getSubscription(e);
		this.subscriptions.delete(e), this.topicMap.delete(n.topic, e), this.events.emit(z6.deleted, zx(Rx({}, n), { reason: t }));
	}
	async persist() {
		await this.setRelayerSubscriptions(this.values), this.events.emit(z6.sync);
	}
	async onRestart() {
		if (this.cached.length) {
			let e = [...this.cached], t = Math.ceil(this.cached.length / this.batchSubscribeTopicsLimit);
			for (let n = 0; n < t; n++) {
				let t = e.splice(0, this.batchSubscribeTopicsLimit);
				await this.batchSubscribe(t);
			}
		}
		this.events.emit(z6.resubscribed);
	}
	async restore() {
		try {
			let e = await this.getRelayerSubscriptions();
			if (typeof e > "u" || !e.length) return;
			if (this.subscriptions.size && !e.every((e) => e.topic === this.subscriptions.get(e.id)?.topic)) {
				let { message: e } = V("RESTORE_WILL_OVERRIDE", this.name);
				throw this.logger.error(e), this.logger.error(`${this.name}: ${JSON.stringify(this.values)}`), Error(e);
			}
			this.cached = e, this.logger.debug(`Successfully Restored subscriptions for ${this.name}`), this.logger.trace({
				type: "method",
				method: "restore",
				subscriptions: this.values
			});
		} catch (e) {
			this.logger.debug(`Failed to Restore subscriptions for ${this.name}`), this.logger.error(e);
		}
	}
	async batchSubscribe(e) {
		if (e.length) {
			if (!await this.rpcBatchSubscribe(e)) {
				this.logger.warn(`Batch subscribe failed for ${e.length} topics, adding to pending for retry`), e.forEach((e) => {
					this.pending.set(e.topic, e);
				});
				return;
			}
			this.onBatchSubscribe(await Promise.all(e.map(async (e) => zx(Rx({}, e), { id: await this.getSubscriptionId(e.topic) }))));
		}
	}
	async batchFetchMessages(e) {
		if (!e.length) return;
		this.logger.trace(`Fetching batch messages for ${e.length} subscriptions`);
		let t = await this.rpcBatchFetchMessages(e);
		t && t.messages && (await ug((0, z.toMiliseconds)(z.ONE_SECOND)), await this.relayer.handleBatchMessageEvents(t.messages));
	}
	async onConnect() {
		await this.restart(), this.reset();
	}
	onDisconnect() {
		this.onDisable();
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
	async restartToComplete(e) {
		!this.relayer.connected && !this.relayer.connecting && (this.cached.push(e), await this.relayer.transportOpen());
	}
	async getClientId() {
		return this.clientId || (this.clientId = await this.relayer.core.crypto.getClientId()), this.clientId;
	}
	async getSubscriptionId(e) {
		return d2(e + await this.getClientId());
	}
}, Vx = Object.defineProperty, Hx = Object.getOwnPropertySymbols, Ux = Object.prototype.hasOwnProperty, Wx = Object.prototype.propertyIsEnumerable, Gx = (e, t, n) => t in e ? Vx(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Kx = (e, t) => {
	for (var n in t || (t = {})) Ux.call(t, n) && Gx(e, n, t[n]);
	if (Hx) for (var n of Hx(t)) Wx.call(t, n) && Gx(e, n, t[n]);
	return e;
}, J = (e, t, n) => Gx(e, typeof t == "symbol" ? t : t + "", n), qx = class extends Ar {
	constructor(e) {
		super(e), J(this, "protocol", "wc"), J(this, "version", 2), J(this, "core"), J(this, "logger"), J(this, "events", new Cn.EventEmitter()), J(this, "provider"), J(this, "messages"), J(this, "subscriber"), J(this, "publisher"), J(this, "name", N6), J(this, "transportExplicitlyClosed", !1), J(this, "initialized", !1), J(this, "connectionAttemptInProgress", !1), J(this, "relayUrl"), J(this, "projectId"), J(this, "packageName"), J(this, "bundleId"), J(this, "hasExperiencedNetworkDisruption", !1), J(this, "pingTimeout"), J(this, "heartBeatTimeout", (0, z.toMiliseconds)(z.THIRTY_SECONDS + z.FIVE_SECONDS)), J(this, "reconnectTimeout"), J(this, "connectPromise"), J(this, "reconnectInProgress", !1), J(this, "requestsInFlight", []), J(this, "connectTimeout", (0, z.toMiliseconds)(z.ONE_SECOND * 15)), J(this, "stalledRestartInProgress", !1), J(this, "stalledRestartTimeout"), J(this, "stalledRestartBackoff", 0), J(this, "stalledRestartBaseInterval", (0, z.toMiliseconds)(z.ONE_SECOND * 2)), J(this, "stalledRestartMaxInterval", (0, z.toMiliseconds)(z.THIRTY_SECONDS)), J(this, "request", async (e) => {
			this.logger.debug("Publishing Request Payload");
			let t = e.id || z3().toString();
			await this.toEstablishConnection();
			try {
				this.logger.trace({
					id: t,
					method: e.method,
					topic: e.params?.topic
				}, "relayer.request - publishing...");
				let n = `${t}:${e.params?.tag || ""}`;
				this.requestsInFlight.push(n);
				let r = await this.provider.request(e);
				return this.requestsInFlight = this.requestsInFlight.filter((e) => e !== n), r;
			} catch (e) {
				throw this.logger.debug(`Failed to Publish Request: ${t}`), e;
			}
		}), J(this, "resetPingTimeout", () => {
			Dh() && (clearTimeout(this.pingTimeout), this.pingTimeout = setTimeout(() => {
				var e, t;
				try {
					this.logger.debug({}, "pingTimeout: Connection stalled, terminating..."), (t = (e = this.provider?.connection?.socket)?.terminate) == null || t.call(e);
				} catch (e) {
					this.logger.warn(e, e?.message);
				}
			}, this.heartBeatTimeout));
		}), J(this, "onPayloadHandler", (e) => {
			this.onProviderPayload(e), this.resetPingTimeout();
		}), J(this, "onConnectHandler", () => {
			this.logger.warn({}, "Relayer connected 🛜"), this.startPingTimeout(), this.events.emit(P6.connect);
		}), J(this, "onDisconnectHandler", () => {
			this.logger.warn({}, "Relayer disconnected 🛑"), this.requestsInFlight = [], this.onProviderDisconnect();
		}), J(this, "onProviderErrorHandler", (e) => {
			this.logger.fatal(`Fatal socket error: ${e.message}`), this.events.emit(P6.error, e), this.logger.fatal("Fatal socket error received, closing transport"), this.transportExplicitlyClosed = !0, clearTimeout(this.reconnectTimeout), this.reconnectTimeout = void 0, this.reconnectInProgress = !1, this.transportClose().catch((e) => this.logger.warn(e));
		}), J(this, "registerProviderListeners", () => {
			this.provider.on(F6.payload, this.onPayloadHandler), this.provider.on(F6.connect, this.onConnectHandler), this.provider.on(F6.disconnect, this.onDisconnectHandler), this.provider.on(F6.error, this.onProviderErrorHandler);
		}), this.core = e.core, this.logger = m3({
			logger: e.logger ?? M6,
			name: this.name
		}), this.messages = new hx(this.logger, e.core), this.subscriber = new Bx(this, this.logger), this.publisher = new Ex(this, this.logger), this.projectId = e?.projectId, this.relayUrl = e?.relayUrl || "wss://relay.walletconnect.org", kh() ? this.packageName = Nh() : Ah() && (this.bundleId = Nh()), this.provider = {};
	}
	async init() {
		this.logger.trace("Initialized"), this.registerEventListeners(), await Promise.all([this.messages.init(), this.subscriber.init()]), this.initialized = !0, this.transportOpen().catch((e) => this.logger.warn(e, e?.message));
	}
	get context() {
		return it(this.logger);
	}
	get connected() {
		return this.provider?.connection?.socket?.readyState === 1 || !1;
	}
	get connecting() {
		return this.provider?.connection?.socket?.readyState === 0 || this.connectPromise !== void 0 || !1;
	}
	async publish(e, t, n) {
		this.isInitialized(), await this.publisher.publish(e, t, n), await this.recordMessageEvent({
			topic: e,
			message: t,
			publishedAt: Date.now(),
			transportType: K.relay
		}, L6.outbound);
	}
	async publishCustom(e) {
		this.isInitialized(), await this.publisher.publishCustom(e);
	}
	async subscribe(e, t) {
		this.isInitialized(), t != null && t.transportType && t?.transportType !== "relay" || await this.toEstablishConnection();
		let n = typeof t?.internal?.throwOnFailedPublish > "u" || t?.internal?.throwOnFailedPublish, r = this.subscriber.topicMap.get(e)?.[0] || "", i, a = (t) => {
			t.topic === e && (this.subscriber.off(z6.created, a), i());
		};
		return await Promise.all([new Promise((e) => {
			i = e, this.subscriber.on(z6.created, a);
		}), new Promise(async (i, a) => {
			r = await this.subscriber.subscribe(e, Kx({ internal: { throwOnFailedPublish: n } }, t)).catch((e) => {
				n && a(e);
			}) || r, i();
		})]), r;
	}
	async unsubscribe(e, t) {
		this.isInitialized(), await this.subscriber.unsubscribe(e, t);
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	async transportDisconnect() {
		this.provider.disconnect && (this.hasExperiencedNetworkDisruption || this.connected) ? await Gh(this.provider.disconnect(), 2e3, "provider.disconnect()").catch(() => this.onProviderDisconnect()) : this.onProviderDisconnect();
	}
	async transportClose() {
		this.transportExplicitlyClosed = !0, clearTimeout(this.stalledRestartTimeout), this.stalledRestartInProgress = !1, this.stalledRestartBackoff = 0, await this.resetTransport();
	}
	async transportOpen(e) {
		if (!this.subscriber.hasAnyTopics) this.logger.info("Starting WS connection skipped because the client has no topics to work with.");
		else if (this.connectPromise ? (this.logger.debug({}, "Waiting for existing connection attempt to resolve..."), await this.connectPromise, this.logger.debug({}, "Existing connection attempt resolved")) : (this.connectPromise = new Promise(async (t, n) => {
			await this.connect(e).then(t).catch(n).finally(() => {
				this.connectPromise = void 0;
			});
		}), await this.connectPromise), !this.connected) throw Error(`Couldn't establish socket connection to the relay server: ${this.relayUrl}`);
	}
	async restartTransport(e) {
		this.logger.debug({}, "Restarting transport..."), !this.connectionAttemptInProgress && (this.relayUrl = e || this.relayUrl, await this.confirmOnlineStateOrThrow(), await this.resetTransport(), await this.transportOpen());
	}
	async resetTransport() {
		this.reconnectInProgress = !0, clearTimeout(this.reconnectTimeout), this.reconnectTimeout = void 0, await this.transportDisconnect(), await this.subscriber.stop(), this.reconnectInProgress = !1;
	}
	async confirmOnlineStateOrThrow() {
		if (!await Y4()) throw Error("No internet connection detected. Please restart your network and try again.");
	}
	async handleBatchMessageEvents(e) {
		if (e?.length === 0) {
			this.logger.trace("Batch message events is empty. Ignoring...");
			return;
		}
		let t = e.sort((e, t) => e.publishedAt - t.publishedAt);
		this.logger.debug(`Batch of ${t.length} message events sorted`);
		for (let e of t) try {
			await this.onMessageEvent(e);
		} catch (e) {
			this.logger.warn(e, "Error while processing batch message event: " + e?.message);
		}
		this.logger.trace(`Batch of ${t.length} message events processed`);
	}
	async onLinkMessageEvent(e, t) {
		let { topic: n } = e;
		if (!t.sessionExists) {
			let e = {
				topic: n,
				expiry: Xh(z.FIVE_MINUTES),
				relay: { protocol: "irn" },
				active: !1
			};
			await this.core.pairing.pairings.set(n, e);
		}
		this.events.emit(P6.message, e), await this.recordMessageEvent(e, L6.inbound);
	}
	async connect(e) {
		await this.confirmOnlineStateOrThrow(), e && e !== this.relayUrl && (this.relayUrl = e, await this.transportDisconnect()), this.connectionAttemptInProgress = !0, this.transportExplicitlyClosed = !1;
		let t = 1;
		for (; t < 6;) {
			try {
				if (this.transportExplicitlyClosed) break;
				this.logger.debug({}, `Connecting to ${this.relayUrl}, attempt: ${t}...`), await this.createProvider(), await new Promise(async (e, t) => {
					let n = () => {
						t(/* @__PURE__ */ Error("Connection interrupted while trying to connect"));
					};
					this.provider.once(F6.disconnect, n), await Gh(new Promise((e, t) => {
						this.provider.connect().then(e).catch(t);
					}), this.connectTimeout, `Socket stalled when trying to connect to ${this.relayUrl}`).catch((e) => {
						t(e);
					}).finally(() => {
						this.provider.off(F6.disconnect, n), clearTimeout(this.reconnectTimeout);
					}), await new Promise(async (e, n) => {
						let r = () => {
							t(/* @__PURE__ */ Error("Connection interrupted while trying to subscribe"));
						};
						this.provider.once(F6.disconnect, r), await this.subscriber.start().then(e).catch(n).finally(() => {
							this.provider.off(F6.disconnect, r);
						});
					}), this.hasExperiencedNetworkDisruption = !1, e();
				});
			} catch (e) {
				await this.subscriber.stop();
				let t = e;
				this.logger.warn({}, t.message), this.hasExperiencedNetworkDisruption = !0;
			} finally {
				this.connectionAttemptInProgress = !1;
			}
			if (this.connected) {
				this.logger.debug({}, `Connected to ${this.relayUrl} successfully on attempt: ${t}`);
				break;
			}
			await new Promise((e) => setTimeout(e, (0, z.toMiliseconds)(+t))), t++;
		}
	}
	startPingTimeout() {
		var e, t;
		if (Dh()) try {
			(e = this.provider?.connection) != null && e.socket && ((t = this.provider?.connection?.socket) == null || t.on("ping", () => {
				this.resetPingTimeout();
			})), this.resetPingTimeout();
		} catch (e) {
			this.logger.warn(e, e?.message);
		}
	}
	async createProvider() {
		this.provider.connection && this.unregisterProviderListeners();
		let e = await this.core.crypto.signJWT(this.relayUrl);
		this.provider = new p6(new b6(Bh({
			sdkVersion: I6,
			protocol: this.protocol,
			version: this.version,
			relayUrl: this.relayUrl,
			projectId: this.projectId,
			auth: e,
			useOnCloseEvent: !0,
			bundleId: this.bundleId,
			packageName: this.packageName
		}))), this.registerProviderListeners();
	}
	async recordMessageEvent(e, t) {
		let { topic: n, message: r } = e;
		await this.messages.set(n, r, t);
	}
	async shouldIgnoreMessageEvent(e) {
		let { topic: t, message: n } = e;
		if (!n || n.length === 0) return this.logger.warn(`Ignoring invalid/empty message: ${n}`), !0;
		if (!await this.subscriber.isKnownTopic(t)) return this.logger.warn(`Ignoring message for unknown topic ${t}`), !0;
		let r = this.messages.has(t, n);
		return r && this.logger.warn(`Ignoring duplicate message: ${n}`), r;
	}
	async onProviderPayload(e) {
		if (this.logger.debug("Incoming Relay Payload"), this.logger.trace({
			type: "payload",
			direction: "incoming",
			payload: e
		}), s6(e)) {
			if (!e.method.endsWith("_subscription")) return;
			let t = e.params, { topic: n, message: r, publishedAt: i, attestation: a } = t.data, o = {
				topic: n,
				message: r,
				publishedAt: i,
				transportType: K.relay,
				attestation: a
			};
			this.logger.debug("Emitting Relayer Payload"), this.logger.trace(Kx({
				type: "event",
				event: t.id
			}, o)), this.events.emit(t.id, o), await this.acknowledgePayload(e), await this.onMessageEvent(o);
		} else c6(e) && this.events.emit(P6.message_ack, e);
	}
	async onMessageEvent(e) {
		await this.shouldIgnoreMessageEvent(e) || (await this.recordMessageEvent(e, L6.inbound), this.events.emit(P6.message, e));
	}
	async acknowledgePayload(e) {
		let t = V3(e.id, !0);
		await this.provider.connection.send(t);
	}
	unregisterProviderListeners() {
		this.provider.off(F6.payload, this.onPayloadHandler), this.provider.off(F6.connect, this.onConnectHandler), this.provider.off(F6.disconnect, this.onDisconnectHandler), this.provider.off(F6.error, this.onProviderErrorHandler), clearTimeout(this.pingTimeout);
	}
	async registerEventListeners() {
		let e = await Y4();
		$4(async (t) => {
			e !== t && (e = t, t ? await this.transportOpen().catch((e) => this.logger.error(e, e?.message)) : (this.hasExperiencedNetworkDisruption = !0, await this.transportDisconnect(), this.transportExplicitlyClosed = !1));
		}), this.core.heartbeat.on(En.pulse, async () => {
			if (!this.transportExplicitlyClosed && !this.connected && n3()) try {
				await this.confirmOnlineStateOrThrow(), await this.transportOpen();
			} catch (e) {
				this.logger.warn(e, e?.message);
			}
		}), this.events.on(P6.connection_stalled, () => {
			if (this.transportExplicitlyClosed || this.stalledRestartInProgress) return;
			this.stalledRestartInProgress = !0;
			let e = this.stalledRestartBackoff === 0 ? 0 : Math.min(2 ** (this.stalledRestartBackoff - 1) * this.stalledRestartBaseInterval, this.stalledRestartMaxInterval);
			this.stalledRestartBackoff++, this.logger.warn(`Connection stalled, restarting transport${e ? ` in ${e}ms` : ""}...`), this.stalledRestartTimeout = setTimeout(async () => {
				try {
					if (this.transportExplicitlyClosed) return;
					await this.restartTransport();
				} catch (e) {
					this.logger.error(e, e?.message);
				} finally {
					this.stalledRestartInProgress = !1;
				}
			}, e);
		});
	}
	async onProviderDisconnect() {
		clearTimeout(this.pingTimeout), this.events.emit(P6.disconnect), this.connectionAttemptInProgress = !1, !this.reconnectInProgress && (this.reconnectInProgress = !0, await this.subscriber.stop(), this.subscriber.hasAnyTopics && (this.transportExplicitlyClosed || (this.reconnectTimeout = setTimeout(async () => {
			await this.transportOpen().catch((e) => this.logger.error(e, e?.message)), this.reconnectTimeout = void 0, this.reconnectInProgress = !1;
		}, (0, z.toMiliseconds)(.1)))));
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
	async toEstablishConnection() {
		if (await this.confirmOnlineStateOrThrow(), !this.connected) {
			if (this.connectPromise) {
				await this.connectPromise;
				return;
			}
			await this.connect();
		}
	}
};
function Jx(e, t) {
	return e === t || Number.isNaN(e) && Number.isNaN(t);
}
function Yx(e) {
	return Object.getOwnPropertySymbols(e).filter((t) => Object.prototype.propertyIsEnumerable.call(e, t));
}
function Xx(e) {
	return e == null ? e === void 0 ? "[object Undefined]" : "[object Null]" : Object.prototype.toString.call(e);
}
var Zx = "[object RegExp]", Qx = "[object String]", $x = "[object Number]", e5 = "[object Boolean]", t5 = "[object Arguments]", n5 = "[object Symbol]", r5 = "[object Date]", i5 = "[object Map]", a5 = "[object Set]", o5 = "[object Array]", s5 = "[object Function]", c5 = "[object ArrayBuffer]", l5 = "[object Object]", u5 = "[object Error]", d5 = "[object DataView]", f5 = "[object Uint8Array]", p5 = "[object Uint8ClampedArray]", m5 = "[object Uint16Array]", h5 = "[object Uint32Array]", g5 = "[object BigUint64Array]", _5 = "[object Int8Array]", v5 = "[object Int16Array]", y5 = "[object Int32Array]", b5 = "[object BigInt64Array]", x5 = "[object Float32Array]", S5 = "[object Float64Array]";
function C5(e) {
	if (!e || typeof e != "object") return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || t === Object.prototype || Object.getPrototypeOf(t) === null ? Object.prototype.toString.call(e) === "[object Object]" : !1;
}
function w5(e, t, n) {
	return T5(e, t, void 0, void 0, void 0, void 0, n);
}
function T5(e, t, n, r, i, a, o) {
	let s = o(e, t, n, r, i, a);
	if (s !== void 0) return s;
	if (typeof e == typeof t) switch (typeof e) {
		case "bigint":
		case "string":
		case "boolean":
		case "symbol":
		case "undefined": return e === t;
		case "number": return e === t || Object.is(e, t);
		case "function": return e === t;
		case "object": return E5(e, t, a, o);
	}
	return E5(e, t, a, o);
}
function E5(e, t, n, r) {
	if (Object.is(e, t)) return !0;
	let i = Xx(e), a = Xx(t);
	if (i === t5 && (i = l5), a === t5 && (a = l5), i !== a) return !1;
	switch (i) {
		case Qx: return e.toString() === t.toString();
		case $x: return Jx(e.valueOf(), t.valueOf());
		case e5:
		case r5:
		case n5: return Object.is(e.valueOf(), t.valueOf());
		case Zx: return e.source === t.source && e.flags === t.flags;
		case s5: return e === t;
	}
	n = n ?? /* @__PURE__ */ new Map();
	let o = n.get(e), s = n.get(t);
	if (o != null && s != null) return o === t;
	n.set(e, t), n.set(t, e);
	try {
		switch (i) {
			case i5:
				if (e.size !== t.size) return !1;
				for (let [i, a] of e.entries()) if (!t.has(i) || !T5(a, t.get(i), i, e, t, n, r)) return !1;
				return !0;
			case a5: {
				if (e.size !== t.size) return !1;
				let i = Array.from(e.values()), a = Array.from(t.values());
				for (let o = 0; o < i.length; o++) {
					let s = i[o], c = a.findIndex((i) => T5(s, i, void 0, e, t, n, r));
					if (c === -1) return !1;
					a.splice(c, 1);
				}
				return !0;
			}
			case o5:
			case f5:
			case p5:
			case m5:
			case h5:
			case g5:
			case _5:
			case v5:
			case y5:
			case b5:
			case x5:
			case S5:
				if (typeof Buffer < "u" && Buffer.isBuffer(e) !== Buffer.isBuffer(t) || e.length !== t.length) return !1;
				for (let i = 0; i < e.length; i++) if (!T5(e[i], t[i], i, e, t, n, r)) return !1;
				return !0;
			case c5: return e.byteLength === t.byteLength && E5(new Uint8Array(e), new Uint8Array(t), n, r);
			case d5: return e.byteLength !== t.byteLength || e.byteOffset !== t.byteOffset ? !1 : E5(new Uint8Array(e), new Uint8Array(t), n, r);
			case u5: return e.name === t.name && e.message === t.message;
			case l5: {
				if (!(E5(e.constructor, t.constructor, n, r) || C5(e) && C5(t))) return !1;
				let i = [...Object.keys(e), ...Yx(e)], a = [...Object.keys(t), ...Yx(t)];
				if (i.length !== a.length) return !1;
				for (let a = 0; a < i.length; a++) {
					let o = i[a], s = e[o];
					if (!Object.hasOwn(t, o) || !T5(s, t[o], o, e, t, n, r)) return !1;
				}
				return !0;
			}
			default: return !1;
		}
	} finally {
		n.delete(e), n.delete(t);
	}
}
function D5() {}
function O5(e, t) {
	return w5(e, t, D5);
}
var k5 = Object.defineProperty, A5 = Object.getOwnPropertySymbols, j5 = Object.prototype.hasOwnProperty, M5 = Object.prototype.propertyIsEnumerable, N5 = (e, t, n) => t in e ? k5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, P5 = (e, t) => {
	for (var n in t || (t = {})) j5.call(t, n) && N5(e, n, t[n]);
	if (A5) for (var n of A5(t)) M5.call(t, n) && N5(e, n, t[n]);
	return e;
}, F5 = (e, t, n) => N5(e, typeof t == "symbol" ? t : t + "", n), I5 = class extends jr {
	constructor(e, t, n, r = S6, i = void 0) {
		super(e, t, n, r), this.core = e, this.logger = t, this.name = n, F5(this, "map", /* @__PURE__ */ new Map()), F5(this, "version", "0.3"), F5(this, "cached", []), F5(this, "initialized", !1), F5(this, "getKey"), F5(this, "storagePrefix", S6), F5(this, "recentlyDeleted", []), F5(this, "recentlyDeletedLimit", 200), F5(this, "init", async () => {
			this.initialized || (this.logger.trace("Initialized"), await this.restore(), this.cached.forEach((e) => {
				this.getKey && e !== null && !m4(e) ? this.map.set(this.getKey(e), e) : x4(e) ? this.map.set(e.id, e) : S4(e) && this.map.set(e.topic, e);
			}), this.cached = [], this.initialized = !0);
		}), F5(this, "set", async (e, t) => {
			this.isInitialized(), this.map.has(e) ? await this.update(e, t) : (this.logger.debug("Setting value"), this.logger.trace({
				type: "method",
				method: "set",
				key: e,
				value: t
			}), this.map.set(e, t), await this.persist());
		}), F5(this, "get", (e) => (this.isInitialized(), this.logger.debug("Getting value"), this.logger.trace({
			type: "method",
			method: "get",
			key: e
		}), this.getData(e))), F5(this, "getAll", (e) => (this.isInitialized(), e ? this.values.filter((t) => Object.keys(e).every((n) => O5(t[n], e[n]))) : this.values)), F5(this, "update", async (e, t) => {
			this.isInitialized(), this.logger.debug("Updating value"), this.logger.trace({
				type: "method",
				method: "update",
				key: e,
				update: t
			});
			let n = P5(P5({}, this.getData(e)), t);
			this.map.set(e, n), await this.persist();
		}), F5(this, "delete", async (e, t) => {
			this.isInitialized(), this.map.has(e) && (this.logger.debug("Deleting value"), this.logger.trace({
				type: "method",
				method: "delete",
				key: e,
				reason: t
			}), this.map.delete(e), this.addToRecentlyDeleted(e), await this.persist());
		}), this.logger = ot(t, this.name), this.storagePrefix = r, this.getKey = i;
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name;
	}
	get length() {
		return this.map.size;
	}
	get keys() {
		return Array.from(this.map.keys());
	}
	get values() {
		return Array.from(this.map.values());
	}
	addToRecentlyDeleted(e) {
		this.recentlyDeleted.push(e), this.recentlyDeleted.length >= this.recentlyDeletedLimit && this.recentlyDeleted.splice(0, this.recentlyDeletedLimit / 2);
	}
	async setDataStore(e) {
		await this.core.storage.setItem(this.storageKey, e);
	}
	async getDataStore() {
		return await this.core.storage.getItem(this.storageKey);
	}
	getData(e) {
		let t = this.map.get(e);
		if (!t) {
			if (this.recentlyDeleted.includes(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `Record was recently deleted - ${this.name}: ${e}`);
				throw this.logger.error(t), Error(t);
			}
			let { message: t } = V("NO_MATCHING_KEY", `${this.name}: ${e}`);
			throw this.logger.error(t), Error(t);
		}
		return t;
	}
	async persist() {
		await this.setDataStore(this.values);
	}
	async restore() {
		try {
			let e = await this.getDataStore();
			if (typeof e > "u" || !e.length) return;
			if (this.map.size) {
				let { message: e } = V("RESTORE_WILL_OVERRIDE", this.name);
				throw this.logger.error(e), Error(e);
			}
			this.cached = e, this.logger.debug(`Successfully Restored value for ${this.name}`), this.logger.trace({
				type: "method",
				method: "restore",
				value: this.values
			});
		} catch (e) {
			this.logger.debug(`Failed to Restore value for ${this.name}`), this.logger.error(e);
		}
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, L5 = Object.defineProperty, R5 = (e, t, n) => t in e ? L5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Y = (e, t, n) => R5(e, typeof t == "symbol" ? t : t + "", n), z5 = class {
	constructor(e, t) {
		this.core = e, this.logger = t, Y(this, "name", V6), Y(this, "version", "0.3"), Y(this, "events", new Cn.default()), Y(this, "pairings"), Y(this, "initialized", !1), Y(this, "storagePrefix", S6), Y(this, "ignoredPayloadTypes", [1]), Y(this, "registeredMethods", []), Y(this, "init", async () => {
			this.initialized || (await this.pairings.init(), await this.cleanup(), this.registerRelayerEvents(), this.registerExpirerEvents(), this.initialized = !0, this.logger.trace("Initialized"));
		}), Y(this, "register", ({ methods: e }) => {
			this.isInitialized(), this.registeredMethods = [.../* @__PURE__ */ new Set([...this.registeredMethods, ...e])];
		}), Y(this, "create", async (e) => {
			this.isInitialized();
			let t = c2(), n = await this.core.crypto.setSymKey(t), r = Xh(z.FIVE_MINUTES), i = { protocol: "irn" }, a = {
				topic: n,
				expiry: r,
				relay: i,
				active: !1,
				methods: e?.methods
			}, o = U2({
				protocol: this.core.protocol,
				version: this.core.version,
				topic: n,
				symKey: t,
				relay: i,
				expiryTimestamp: r,
				methods: e?.methods
			});
			return this.events.emit(U6.create, a), this.core.expirer.set(n, r), await this.pairings.set(n, a), await this.core.relayer.subscribe(n, {
				transportType: e?.transportType,
				internal: e?.internal
			}), {
				topic: n,
				uri: o
			};
		}), Y(this, "pair", async (e) => {
			this.isInitialized();
			let t = this.core.eventClient.createEvent({ properties: {
				topic: e?.uri,
				trace: [tb.pairing_started]
			} });
			this.isValidPair(e, t);
			let { topic: n, symKey: r, relay: i, expiryTimestamp: a, methods: o } = B2(e.uri);
			t.props.properties.topic = n, t.addTrace(tb.pairing_uri_validation_success), t.addTrace(tb.pairing_uri_not_expired);
			let s;
			if (this.pairings.keys.includes(n)) {
				if (s = this.pairings.get(n), t.addTrace(tb.existing_pairing), s.active) throw t.setError(nb.active_pairing_already_exists), /* @__PURE__ */ Error(`Pairing already exists: ${n}. Please try again with a new connection URI.`);
				t.addTrace(tb.pairing_not_expired);
			}
			let c = a || Xh(z.FIVE_MINUTES), l = {
				topic: n,
				relay: i,
				expiry: c,
				active: !1,
				methods: o
			};
			this.core.expirer.set(n, c), await this.pairings.set(n, l), t.addTrace(tb.store_new_pairing), e.activatePairing && await this.activate({ topic: n }), this.events.emit(U6.create, l), t.addTrace(tb.emit_inactive_pairing), this.core.crypto.keychain.has(n) || await this.core.crypto.setSymKey(r, n), t.addTrace(tb.subscribing_pairing_topic);
			try {
				await this.core.relayer.confirmOnlineStateOrThrow();
			} catch {
				t.setError(nb.no_internet_connection);
			}
			try {
				await this.core.relayer.subscribe(n, { relay: i });
			} catch (e) {
				throw t.setError(nb.subscribe_pairing_topic_failure), e;
			}
			return t.addTrace(tb.subscribe_pairing_topic_success), l;
		}), Y(this, "activate", async ({ topic: e }) => {
			this.isInitialized();
			let t = Xh(z.FIVE_MINUTES);
			this.core.expirer.set(e, t), await this.pairings.update(e, {
				active: !0,
				expiry: t
			});
		}), Y(this, "ping", async (e) => {
			this.isInitialized(), await this.isValidPing(e), this.logger.warn("ping() is deprecated and will be removed in the next major release.");
			let { topic: t } = e;
			if (this.pairings.keys.includes(t)) {
				let e = await this.sendRequest(t, "wc_pairingPing", {}), { done: n, resolve: r, reject: i } = Wh();
				this.events.once(U("pairing_ping", e), ({ error: e }) => {
					e ? i(e) : r();
				}), await n();
			}
		}), Y(this, "updateExpiry", async ({ topic: e, expiry: t }) => {
			this.isInitialized(), await this.pairings.update(e, { expiry: t });
		}), Y(this, "updateMetadata", async ({ topic: e, metadata: t }) => {
			this.isInitialized(), await this.pairings.update(e, { peerMetadata: t });
		}), Y(this, "getPairings", () => (this.isInitialized(), this.pairings.values)), Y(this, "disconnect", async (e) => {
			this.isInitialized(), await this.isValidDisconnect(e);
			let { topic: t } = e;
			this.pairings.keys.includes(t) && (await this.sendRequest(t, "wc_pairingDelete", H("USER_DISCONNECTED")), await this.deletePairing(t));
		}), Y(this, "formatUriFromPairing", (e) => {
			this.isInitialized();
			let { topic: t, relay: n, expiry: r, methods: i } = e, a = this.core.crypto.keychain.get(t);
			return U2({
				protocol: this.core.protocol,
				version: this.core.version,
				topic: t,
				symKey: a,
				relay: n,
				expiryTimestamp: r,
				methods: i
			});
		}), Y(this, "sendRequest", async (e, t, n) => {
			let r = B3(t, n), i = await this.core.crypto.encode(e, r), a = H6[t].req;
			return this.core.history.set(e, r), this.core.relayer.publish(e, i, a), r.id;
		}), Y(this, "sendResult", async (e, t, n) => {
			let r = V3(e, n), i = await this.core.crypto.encode(t, r), a = H6[(await this.core.history.get(t, e)).request.method].res;
			await this.core.relayer.publish(t, i, a), await this.core.history.resolve(r);
		}), Y(this, "sendError", async (e, t, n) => {
			let r = H3(e, n), i = await this.core.crypto.encode(t, r), a = (await this.core.history.get(t, e)).request.method, o = H6[a] ? H6[a].res : H6.unregistered_method.res;
			await this.core.relayer.publish(t, i, o), await this.core.history.resolve(r);
		}), Y(this, "deletePairing", async (e, t) => {
			await this.core.relayer.unsubscribe(e), await Promise.all([
				this.pairings.delete(e, H("USER_DISCONNECTED")),
				this.core.crypto.deleteSymKey(e),
				t ? Promise.resolve() : this.core.expirer.del(e)
			]);
		}), Y(this, "cleanup", async () => {
			let e = this.pairings.getAll().filter((e) => Zh(e.expiry));
			await Promise.all(e.map((e) => this.deletePairing(e.topic)));
		}), Y(this, "onRelayEventRequest", async (e) => {
			let { topic: t, payload: n } = e;
			switch (n.method) {
				case "wc_pairingPing": return await this.onPairingPingRequest(t, n);
				case "wc_pairingDelete": return await this.onPairingDeleteRequest(t, n);
				default: return await this.onUnknownRpcMethodRequest(t, n);
			}
		}), Y(this, "onRelayEventResponse", async (e) => {
			let { topic: t, payload: n } = e, r = (await this.core.history.get(t, n.id)).request.method;
			return r === "wc_pairingPing" ? this.onPairingPingResponse(t, n) : this.onUnknownRpcMethodResponse(r);
		}), Y(this, "onPairingPingRequest", async (e, t) => {
			let { id: n } = t;
			try {
				this.isValidPing({ topic: e }), await this.sendResult(n, e, !0), this.events.emit(U6.ping, {
					id: n,
					topic: e
				});
			} catch (t) {
				await this.sendError(n, e, t), this.logger.error(t);
			}
		}), Y(this, "onPairingPingResponse", (e, t) => {
			let { id: n } = t;
			setTimeout(() => {
				l6(t) ? this.events.emit(U("pairing_ping", n), {}) : u6(t) && this.events.emit(U("pairing_ping", n), { error: t.error });
			}, 500);
		}), Y(this, "onPairingDeleteRequest", async (e, t) => {
			let { id: n } = t;
			try {
				this.isValidDisconnect({ topic: e }), await this.deletePairing(e), this.events.emit(U6.delete, {
					id: n,
					topic: e
				});
			} catch (t) {
				await this.sendError(n, e, t), this.logger.error(t);
			}
		}), Y(this, "onUnknownRpcMethodRequest", async (e, t) => {
			let { id: n, method: r } = t;
			try {
				if (this.registeredMethods.includes(r)) return;
				let t = H("WC_METHOD_UNSUPPORTED", r);
				await this.sendError(n, e, t), this.logger.error(t);
			} catch (t) {
				await this.sendError(n, e, t), this.logger.error(t);
			}
		}), Y(this, "onUnknownRpcMethodResponse", (e) => {
			this.registeredMethods.includes(e) || this.logger.error(H("WC_METHOD_UNSUPPORTED", e));
		}), Y(this, "isValidPair", (e, t) => {
			var n;
			if (!I4(e)) {
				let { message: n } = V("MISSING_OR_INVALID", `pair() params: ${e}`);
				throw t.setError(nb.malformed_pairing_uri), Error(n);
			}
			if (!b4(e.uri)) {
				let { message: n } = V("MISSING_OR_INVALID", `pair() uri: ${e.uri}`);
				throw t.setError(nb.malformed_pairing_uri), Error(n);
			}
			let r = B2(e?.uri);
			if (!((n = r?.relay) != null && n.protocol)) {
				let { message: e } = V("MISSING_OR_INVALID", "pair() uri#relay-protocol");
				throw t.setError(nb.malformed_pairing_uri), Error(e);
			}
			if (!(r != null && r.symKey)) {
				let { message: e } = V("MISSING_OR_INVALID", "pair() uri#symKey");
				throw t.setError(nb.malformed_pairing_uri), Error(e);
			}
			if (r != null && r.expiryTimestamp && (0, z.toMiliseconds)(r?.expiryTimestamp) < Date.now()) {
				t.setError(nb.pairing_expired);
				let { message: e } = V("EXPIRED", "pair() URI has expired. Please try again with a new connection URI.");
				throw Error(e);
			}
		}), Y(this, "isValidPing", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `ping() params: ${e}`);
				throw Error(t);
			}
			let { topic: t } = e;
			await this.isValidPairingTopic(t);
		}), Y(this, "isValidDisconnect", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `disconnect() params: ${e}`);
				throw Error(t);
			}
			let { topic: t } = e;
			await this.isValidPairingTopic(t);
		}), Y(this, "isValidPairingTopic", async (e) => {
			if (!h4(e, !1)) {
				let { message: t } = V("MISSING_OR_INVALID", `pairing topic should be a string: ${e}`);
				throw Error(t);
			}
			if (!this.pairings.keys.includes(e)) {
				let { message: t } = V("NO_MATCHING_KEY", `pairing topic doesn't exist: ${e}`);
				throw Error(t);
			}
			if (Zh(this.pairings.get(e).expiry)) {
				await this.deletePairing(e);
				let { message: t } = V("EXPIRED", `pairing topic: ${e}`);
				throw Error(t);
			}
		}), this.core = e, this.logger = ot(t, this.name), this.pairings = new I5(this.core, this.logger, this.name, this.storagePrefix);
	}
	get context() {
		return it(this.logger);
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
	registerRelayerEvents() {
		this.core.relayer.on(P6.message, async (e) => {
			let { topic: t, message: n, transportType: r } = e;
			if (this.pairings.keys.includes(t) && r !== K.link_mode && !this.ignoredPayloadTypes.includes(this.core.crypto.getPayloadType(n))) try {
				let e = await this.core.crypto.decode(t, n);
				s6(e) ? (this.core.history.set(t, e), await this.onRelayEventRequest({
					topic: t,
					payload: e
				})) : c6(e) && (await this.core.history.resolve(e), await this.onRelayEventResponse({
					topic: t,
					payload: e
				}), this.core.history.delete(t, e.id)), await this.core.relayer.messages.ack(t, n);
			} catch (e) {
				this.logger.error(e);
			}
		});
	}
	registerExpirerEvents() {
		this.core.expirer.on(q6.expired, async (e) => {
			let { topic: t } = Yh(e.target);
			t && this.pairings.keys.includes(t) && (await this.deletePairing(t, !0), this.events.emit(U6.expire, { topic: t }));
		});
	}
}, B5 = Object.defineProperty, V5 = (e, t, n) => t in e ? B5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, H5 = (e, t, n) => V5(e, typeof t == "symbol" ? t : t + "", n), U5 = class extends Dr {
	constructor(e, t) {
		super(e, t), this.core = e, this.logger = t, H5(this, "records", /* @__PURE__ */ new Map()), H5(this, "events", new Cn.EventEmitter()), H5(this, "name", G6), H5(this, "version", "0.3"), H5(this, "cached", []), H5(this, "initialized", !1), H5(this, "storagePrefix", S6), H5(this, "init", async () => {
			this.initialized || (this.logger.trace("Initialized"), await this.restore(), this.cached.forEach((e) => this.records.set(e.id, e)), this.cached = [], this.registerEventListeners(), this.initialized = !0);
		}), H5(this, "set", (e, t, n) => {
			if (this.isInitialized(), this.logger.debug("Setting JSON-RPC request history record"), this.logger.trace({
				type: "method",
				method: "set",
				topic: e,
				request: t,
				chainId: n
			}), this.records.has(t.id)) return;
			let r = {
				id: t.id,
				topic: e,
				request: {
					method: t.method,
					params: t.params || null
				},
				chainId: n,
				expiry: Xh(z.THIRTY_DAYS)
			};
			this.records.set(r.id, r), this.persist(), this.events.emit(W6.created, r);
		}), H5(this, "resolve", async (e) => {
			if (this.isInitialized(), this.logger.debug("Updating JSON-RPC response history record"), this.logger.trace({
				type: "method",
				method: "update",
				response: e
			}), !this.records.has(e.id)) return;
			let t = await this.getRecord(e.id);
			typeof t.response > "u" && (t.response = u6(e) ? { error: e.error } : { result: e.result }, this.records.set(t.id, t), this.persist(), this.events.emit(W6.updated, t));
		}), H5(this, "get", async (e, t) => (this.isInitialized(), this.logger.debug("Getting record"), this.logger.trace({
			type: "method",
			method: "get",
			topic: e,
			id: t
		}), await this.getRecord(t))), H5(this, "delete", (e, t) => {
			this.isInitialized(), this.logger.debug("Deleting record"), this.logger.trace({
				type: "method",
				method: "delete",
				id: t
			}), this.values.forEach((n) => {
				if (n.topic === e) {
					if (typeof t < "u" && n.id !== t) return;
					this.records.delete(n.id), this.events.emit(W6.deleted, n);
				}
			}), this.persist();
		}), H5(this, "exists", async (e, t) => (this.isInitialized(), this.records.has(t) ? (await this.getRecord(t)).topic === e : !1)), H5(this, "on", (e, t) => {
			this.events.on(e, t);
		}), H5(this, "once", (e, t) => {
			this.events.once(e, t);
		}), H5(this, "off", (e, t) => {
			this.events.off(e, t);
		}), H5(this, "removeListener", (e, t) => {
			this.events.removeListener(e, t);
		}), this.logger = ot(t, this.name);
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name;
	}
	get size() {
		return this.records.size;
	}
	get keys() {
		return Array.from(this.records.keys());
	}
	get values() {
		return Array.from(this.records.values());
	}
	get pending() {
		let e = [];
		return this.values.forEach((t) => {
			if (typeof t.response < "u") return;
			let n = {
				topic: t.topic,
				request: B3(t.request.method, t.request.params, t.id),
				chainId: t.chainId
			};
			return e.push(n);
		}), e;
	}
	async setJsonRpcRecords(e) {
		await this.core.storage.setItem(this.storageKey, e);
	}
	async getJsonRpcRecords() {
		return await this.core.storage.getItem(this.storageKey);
	}
	getRecord(e) {
		this.isInitialized();
		let t = this.records.get(e);
		if (!t) {
			let { message: t } = V("NO_MATCHING_KEY", `${this.name}: ${e}`);
			throw Error(t);
		}
		return t;
	}
	async persist() {
		await this.setJsonRpcRecords(this.values), this.events.emit(W6.sync);
	}
	async restore() {
		try {
			let e = await this.getJsonRpcRecords();
			if (typeof e > "u" || !e.length) return;
			if (this.records.size) {
				let { message: e } = V("RESTORE_WILL_OVERRIDE", this.name);
				throw this.logger.error(e), Error(e);
			}
			this.cached = e, this.logger.debug(`Successfully Restored records for ${this.name}`), this.logger.trace({
				type: "method",
				method: "restore",
				records: this.values
			});
		} catch (e) {
			this.logger.debug(`Failed to Restore records for ${this.name}`), this.logger.error(e);
		}
	}
	registerEventListeners() {
		this.events.on(W6.created, (e) => {
			let t = W6.created;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				record: e
			});
		}), this.events.on(W6.updated, (e) => {
			let t = W6.updated;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				record: e
			});
		}), this.events.on(W6.deleted, (e) => {
			let t = W6.deleted;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				record: e
			});
		}), this.core.heartbeat.on(En.pulse, () => {
			this.cleanup();
		});
	}
	cleanup() {
		try {
			this.isInitialized();
			let e = !1;
			this.records.forEach((t) => {
				(0, z.toMiliseconds)(t.expiry || 0) - Date.now() <= 0 && (this.logger.info(`Deleting expired history log: ${t.id}`), this.records.delete(t.id), this.events.emit(W6.deleted, t, !1), e = !0);
			}), e && this.persist();
		} catch (e) {
			this.logger.warn(e);
		}
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, W5 = Object.defineProperty, G5 = (e, t, n) => t in e ? W5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, K5 = (e, t, n) => G5(e, typeof t == "symbol" ? t : t + "", n), q5 = class extends Nr {
	constructor(e, t) {
		super(e, t), this.core = e, this.logger = t, K5(this, "expirations", /* @__PURE__ */ new Map()), K5(this, "events", new Cn.EventEmitter()), K5(this, "name", K6), K5(this, "version", "0.3"), K5(this, "cached", []), K5(this, "initialized", !1), K5(this, "storagePrefix", S6), K5(this, "init", async () => {
			this.initialized || (this.logger.trace("Initialized"), await this.restore(), this.cached.forEach((e) => this.expirations.set(e.target, e)), this.cached = [], this.registerEventListeners(), this.initialized = !0);
		}), K5(this, "has", (e) => {
			try {
				let t = this.formatTarget(e);
				return typeof this.getExpiration(t) < "u";
			} catch {
				return !1;
			}
		}), K5(this, "set", (e, t) => {
			this.isInitialized();
			let n = this.formatTarget(e), r = {
				target: n,
				expiry: t
			};
			this.expirations.set(n, r), this.checkExpiry(n, r), this.events.emit(q6.created, {
				target: n,
				expiration: r
			});
		}), K5(this, "get", (e) => {
			this.isInitialized();
			let t = this.formatTarget(e);
			return this.getExpiration(t);
		}), K5(this, "del", (e) => {
			if (this.isInitialized(), this.has(e)) {
				let t = this.formatTarget(e), n = this.getExpiration(t);
				this.expirations.delete(t), this.events.emit(q6.deleted, {
					target: t,
					expiration: n
				});
			}
		}), K5(this, "on", (e, t) => {
			this.events.on(e, t);
		}), K5(this, "once", (e, t) => {
			this.events.once(e, t);
		}), K5(this, "off", (e, t) => {
			this.events.off(e, t);
		}), K5(this, "removeListener", (e, t) => {
			this.events.removeListener(e, t);
		}), this.logger = ot(t, this.name);
	}
	get context() {
		return it(this.logger);
	}
	get storageKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//" + this.name;
	}
	get length() {
		return this.expirations.size;
	}
	get keys() {
		return Array.from(this.expirations.keys());
	}
	get values() {
		return Array.from(this.expirations.values());
	}
	formatTarget(e) {
		if (typeof e == "string") return qh(e);
		if (typeof e == "number") return Jh(e);
		let { message: t } = V("UNKNOWN_TYPE", `Target type: ${typeof e}`);
		throw Error(t);
	}
	async setExpirations(e) {
		await this.core.storage.setItem(this.storageKey, e);
	}
	async getExpirations() {
		return await this.core.storage.getItem(this.storageKey);
	}
	async persist() {
		await this.setExpirations(this.values), this.events.emit(q6.sync);
	}
	async restore() {
		try {
			let e = await this.getExpirations();
			if (typeof e > "u" || !e.length) return;
			if (this.expirations.size) {
				let { message: e } = V("RESTORE_WILL_OVERRIDE", this.name);
				throw this.logger.error(e), Error(e);
			}
			this.cached = e, this.logger.debug(`Successfully Restored expirations for ${this.name}`), this.logger.trace({
				type: "method",
				method: "restore",
				expirations: this.values
			});
		} catch (e) {
			this.logger.debug(`Failed to Restore expirations for ${this.name}`), this.logger.error(e);
		}
	}
	getExpiration(e) {
		let t = this.expirations.get(e);
		if (!t) {
			let { message: t } = V("NO_MATCHING_KEY", `${this.name}: ${e}`);
			throw this.logger.warn(t), Error(t);
		}
		return t;
	}
	checkExpiry(e, t) {
		let { expiry: n } = t;
		(0, z.toMiliseconds)(n) - Date.now() <= 0 && this.expire(e, t);
	}
	expire(e, t) {
		this.expirations.delete(e), this.events.emit(q6.expired, {
			target: e,
			expiration: t
		});
	}
	checkExpirations() {
		this.core.relayer.connected && this.expirations.forEach((e, t) => this.checkExpiry(t, e));
	}
	registerEventListeners() {
		this.core.heartbeat.on(En.pulse, () => this.checkExpirations()), this.events.on(q6.created, (e) => {
			let t = q6.created;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				data: e
			}), this.persist();
		}), this.events.on(q6.expired, (e) => {
			let t = q6.expired;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				data: e
			}), this.persist();
		}), this.events.on(q6.deleted, (e) => {
			let t = q6.deleted;
			this.logger.info(`Emitting ${t}`), this.logger.debug({
				type: "event",
				event: t,
				data: e
			}), this.persist();
		});
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
}, J5 = Object.defineProperty, Y5 = (e, t, n) => t in e ? J5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, X5 = (e, t, n) => Y5(e, typeof t == "symbol" ? t : t + "", n), Z5 = class extends Pr {
	constructor(e, t, n) {
		super(e, t, n), this.core = e, this.logger = t, this.store = n, X5(this, "name", J6), X5(this, "abortController"), X5(this, "isDevEnv"), X5(this, "verifyUrlV3", Z6), X5(this, "storagePrefix", S6), X5(this, "version", 2), X5(this, "publicKey"), X5(this, "fetchPromise"), X5(this, "init", async () => {
			this.isDevEnv || (this.publicKey = await this.store.getItem(this.storeKey), this.publicKey && (0, z.toMiliseconds)(this.publicKey?.expiresAt) < Date.now() && (this.logger.debug("verify v2 public key expired"), await this.removePublicKey()));
		}), X5(this, "register", async (e) => {
			if (!jh() || this.isDevEnv) return;
			let t = window.location.origin, { id: n, decryptedId: r } = e, i = `${this.verifyUrlV3}/attestation?projectId=${this.core.projectId}&origin=${t}&id=${n}&decryptedId=${r}`;
			try {
				let e = (0, mp.getDocument)(), t = this.startAbortTimer(z.ONE_SECOND * 5), r = await new Promise((r, a) => {
					let o = () => {
						window.removeEventListener("message", c), e.body.removeChild(s), a("attestation aborted");
					};
					this.abortController.signal.addEventListener("abort", o);
					let s = e.createElement("iframe");
					s.src = i, s.style.display = "none", s.addEventListener("error", o, { signal: this.abortController.signal });
					let c = (i) => {
						if (i.data && typeof i.data == "string") try {
							let a = JSON.parse(i.data);
							if (a.type === "verify_attestation") {
								if (Xs(a.attestation).payload.id !== n) return;
								clearInterval(t), e.body.removeChild(s), this.abortController.signal.removeEventListener("abort", o), window.removeEventListener("message", c), r(a.attestation === null ? "" : a.attestation);
							}
						} catch (e) {
							this.logger.warn(e);
						}
					};
					e.body.appendChild(s), window.addEventListener("message", c, { signal: this.abortController.signal });
				});
				return this.logger.debug(r, "jwt attestation"), r;
			} catch (e) {
				this.logger.warn(e);
			}
			return "";
		}), X5(this, "resolve", async (e) => {
			if (this.isDevEnv) return "";
			let { attestationId: t, hash: n, encryptedId: r } = e;
			if (t === "") {
				this.logger.debug("resolve: attestationId is empty, skipping");
				return;
			}
			if (t) {
				if (Xs(t).payload.id !== r) return;
				let e = await this.isValidJwtAttestation(t);
				if (e) {
					if (!e.isVerified) {
						this.logger.warn("resolve: jwt attestation: origin url not verified");
						return;
					}
					return e;
				}
			}
			if (!n) return;
			let i = this.getVerifyUrl(e?.verifyUrl);
			return this.fetchAttestation(n, i);
		}), X5(this, "fetchAttestation", async (e, t) => {
			this.logger.debug(`resolving attestation: ${e} from url: ${t}`);
			let n = this.startAbortTimer(z.ONE_SECOND * 5), r = await fetch(`${t}/attestation/${e}?v2Supported=true`, { signal: this.abortController.signal });
			return clearTimeout(n), r.status === 200 ? await r.json() : void 0;
		}), X5(this, "getVerifyUrl", (e) => {
			let t = e || "https://verify.walletconnect.org";
			return Q6.includes(t) || (this.logger.info(`verify url: ${t}, not included in trusted list, assigning default: https://verify.walletconnect.org`), t = "https://verify.walletconnect.org"), t;
		}), X5(this, "fetchPublicKey", async () => {
			try {
				this.logger.debug(`fetching public key from: ${this.verifyUrlV3}`);
				let e = this.startAbortTimer(z.FIVE_SECONDS), t = await fetch(`${this.verifyUrlV3}/public-key`, { signal: this.abortController.signal });
				return clearTimeout(e), await t.json();
			} catch (e) {
				this.logger.warn(e);
			}
		}), X5(this, "persistPublicKey", async (e) => {
			this.logger.debug(e, "persisting public key to local storage"), await this.store.setItem(this.storeKey, e), this.publicKey = e;
		}), X5(this, "removePublicKey", async () => {
			this.logger.debug("removing verify v2 public key from storage"), await this.store.removeItem(this.storeKey), this.publicKey = void 0;
		}), X5(this, "isValidJwtAttestation", async (e) => {
			let t = await this.getPublicKey();
			try {
				if (t) return this.validateAttestation(e, t);
			} catch (e) {
				this.logger.error(e), this.logger.warn("error validating attestation");
			}
			let n = await this.fetchAndPersistPublicKey();
			try {
				if (n) return this.validateAttestation(e, n);
			} catch (e) {
				this.logger.error(e), this.logger.warn("error validating attestation");
			}
		}), X5(this, "getPublicKey", async () => this.publicKey ? this.publicKey : await this.fetchAndPersistPublicKey()), X5(this, "fetchAndPersistPublicKey", async () => {
			if (this.fetchPromise) return await this.fetchPromise, this.publicKey;
			this.fetchPromise = new Promise(async (e) => {
				let t = await this.fetchPublicKey();
				t && (await this.persistPublicKey(t), e(t));
			});
			let e = await this.fetchPromise;
			return this.fetchPromise = void 0, e;
		}), X5(this, "validateAttestation", (e, t) => {
			let n = D2(e, t.publicKey), r = {
				hasExpired: (0, z.toMiliseconds)(n.exp) < Date.now(),
				payload: n
			};
			if (r.hasExpired) throw this.logger.warn("resolve: jwt attestation expired"), /* @__PURE__ */ Error("JWT attestation expired");
			return {
				origin: r.payload.origin,
				isScam: r.payload.isScam,
				isVerified: r.payload.isVerified
			};
		}), this.logger = ot(t, this.name), this.abortController = new AbortController(), this.isDevEnv = ag(), this.init();
	}
	get storeKey() {
		return this.storagePrefix + this.version + this.core.customStoragePrefix + "//verify:public:key";
	}
	get context() {
		return it(this.logger);
	}
	startAbortTimer(e) {
		return this.abortController = new AbortController(), setTimeout(() => this.abortController.abort(), (0, z.toMiliseconds)(e));
	}
}, Q5 = Object.defineProperty, $5 = (e, t, n) => t in e ? Q5(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, e7 = (e, t, n) => $5(e, typeof t == "symbol" ? t : t + "", n), t7 = class extends Fr {
	constructor(e, t) {
		super(e, t), this.projectId = e, this.logger = t, e7(this, "context", $6), e7(this, "registerDeviceToken", async (e) => {
			let { clientId: t, token: n, notificationType: r, enableEncrypted: i = !1 } = e, a = `${eb}/${this.projectId}/clients`;
			await fetch(a, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					client_id: t,
					type: r,
					token: n,
					always_raw: i
				})
			});
		}), this.logger = ot(t, this.context);
	}
}, n7 = Object.defineProperty, r7 = Object.getOwnPropertySymbols, i7 = Object.prototype.hasOwnProperty, a7 = Object.prototype.propertyIsEnumerable, o7 = (e, t, n) => t in e ? n7(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, s7 = (e, t) => {
	for (var n in t || (t = {})) i7.call(t, n) && o7(e, n, t[n]);
	if (r7) for (var n of r7(t)) a7.call(t, n) && o7(e, n, t[n]);
	return e;
}, c7 = (e, t, n) => o7(e, typeof t == "symbol" ? t : t + "", n), l7 = class extends Ir {
	constructor(e, t, n = !0) {
		super(e, t, n), this.core = e, this.logger = t, c7(this, "context", cb), c7(this, "storagePrefix", S6), c7(this, "storageVersion", sb), c7(this, "events", /* @__PURE__ */ new Map()), c7(this, "shouldPersist", !1), c7(this, "init", async () => {
			if (!ag()) try {
				let e = {
					eventId: ig(),
					timestamp: Date.now(),
					domain: this.getAppDomain(),
					props: {
						event: "INIT",
						type: "",
						properties: {
							client_id: await this.core.crypto.getClientId(),
							user_agent: zh(this.core.relayer.protocol, this.core.relayer.version, I6)
						}
					}
				};
				await this.sendEvent([e]);
			} catch (e) {
				this.logger.warn(e);
			}
		}), c7(this, "createEvent", (e) => {
			let { event: t = "ERROR", type: n = "", properties: { topic: r, trace: i } } = e, a = ig(), o = this.core.projectId || "", s = s7({
				eventId: a,
				timestamp: Date.now(),
				props: {
					event: t,
					type: n,
					properties: {
						topic: r,
						trace: i
					}
				},
				bundleId: o,
				domain: this.getAppDomain()
			}, this.setMethods(a));
			return this.telemetryEnabled && (this.events.set(a, s), this.shouldPersist = !0), s;
		}), c7(this, "getEvent", (e) => {
			let { eventId: t, topic: n } = e;
			if (t) return this.events.get(t);
			let r = Array.from(this.events.values()).find((e) => e.props.properties.topic === n);
			if (r) return s7(s7({}, r), this.setMethods(r.eventId));
		}), c7(this, "deleteEvent", (e) => {
			let { eventId: t } = e;
			this.events.delete(t), this.shouldPersist = !0;
		}), c7(this, "setEventListeners", () => {
			this.core.heartbeat.on(En.pulse, async () => {
				this.shouldPersist && await this.persist(), this.events.forEach((e) => {
					(0, z.fromMiliseconds)(Date.now()) - (0, z.fromMiliseconds)(e.timestamp) > 86400 && (this.events.delete(e.eventId), this.shouldPersist = !0);
				});
			});
		}), c7(this, "setMethods", (e) => ({
			addTrace: (t) => this.addTrace(e, t),
			setError: (t) => this.setError(e, t)
		})), c7(this, "addTrace", (e, t) => {
			let n = this.events.get(e);
			n && (n.props.properties.trace.push(t), this.events.set(e, n), this.shouldPersist = !0);
		}), c7(this, "setError", (e, t) => {
			let n = this.events.get(e);
			n && (n.props.type = t, n.timestamp = Date.now(), this.events.set(e, n), this.shouldPersist = !0);
		}), c7(this, "persist", async () => {
			await this.core.storage.setItem(this.storageKey, Array.from(this.events.values())), this.shouldPersist = !1;
		}), c7(this, "restore", async () => {
			try {
				let e = await this.core.storage.getItem(this.storageKey) || [];
				if (!e.length) return;
				e.forEach((e) => {
					this.events.set(e.eventId, s7(s7({}, e), this.setMethods(e.eventId)));
				});
			} catch (e) {
				this.logger.warn(e);
			}
		}), c7(this, "submit", async () => {
			if (!this.telemetryEnabled || this.events.size === 0) return;
			let e = [];
			for (let [t, n] of this.events) n.props.type && e.push(n);
			if (e.length !== 0) try {
				if ((await this.sendEvent(e)).ok) for (let t of e) this.events.delete(t.eventId), this.shouldPersist = !0;
			} catch (e) {
				this.logger.warn(e);
			}
		}), c7(this, "sendEvent", async (e) => {
			let t = this.getAppDomain() ? "" : "&sp=desktop";
			return await fetch(`${lb}?projectId=${this.core.projectId}&st=events_sdk&sv=js-${I6}${t}`, {
				method: "POST",
				body: JSON.stringify(e)
			});
		}), c7(this, "getAppDomain", () => Ih().url), this.logger = ot(t, this.context), this.telemetryEnabled = n, n ? this.restore().then(async () => {
			await this.submit(), this.setEventListeners();
		}) : this.persist();
	}
	get storageKey() {
		return this.storagePrefix + this.storageVersion + this.core.customStoragePrefix + "//" + this.context;
	}
}, u7 = Object.defineProperty, d7 = Object.getOwnPropertySymbols, f7 = Object.prototype.hasOwnProperty, p7 = Object.prototype.propertyIsEnumerable, m7 = (e, t, n) => t in e ? u7(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, h7 = (e, t) => {
	for (var n in t || (t = {})) f7.call(t, n) && m7(e, n, t[n]);
	if (d7) for (var n of d7(t)) p7.call(t, n) && m7(e, n, t[n]);
	return e;
}, X = (e, t, n) => m7(e, typeof t == "symbol" ? t : t + "", n), g7 = class e extends Cr {
	constructor(e) {
		var t;
		super(e), X(this, "protocol", "wc"), X(this, "version", 2), X(this, "name", x6), X(this, "relayUrl"), X(this, "projectId"), X(this, "customStoragePrefix"), X(this, "events", new Cn.EventEmitter()), X(this, "logger"), X(this, "heartbeat"), X(this, "relayer"), X(this, "crypto"), X(this, "storage"), X(this, "history"), X(this, "expirer"), X(this, "pairing"), X(this, "verify"), X(this, "echoClient"), X(this, "linkModeSupportedApps"), X(this, "eventClient"), X(this, "initialized", !1), X(this, "logChunkController"), X(this, "on", (e, t) => this.events.on(e, t)), X(this, "once", (e, t) => this.events.once(e, t)), X(this, "off", (e, t) => this.events.off(e, t)), X(this, "removeListener", (e, t) => this.events.removeListener(e, t)), X(this, "dispatchEnvelope", ({ topic: e, message: t, sessionExists: n }) => {
			if (!e || !t) return;
			let r = {
				topic: e,
				message: t,
				publishedAt: Date.now(),
				transportType: K.link_mode
			};
			this.relayer.onLinkMessageEvent(r, { sessionExists: n });
		});
		let n = this.getGlobalCore(e?.customStoragePrefix);
		if (n) try {
			return this.customStoragePrefix = n.customStoragePrefix, this.logger = n.logger, this.heartbeat = n.heartbeat, this.crypto = n.crypto, this.history = n.history, this.expirer = n.expirer, this.storage = n.storage, this.relayer = n.relayer, this.pairing = n.pairing, this.verify = n.verify, this.echoClient = n.echoClient, this.linkModeSupportedApps = n.linkModeSupportedApps, this.eventClient = n.eventClient, this.initialized = n.initialized, this.logChunkController = n.logChunkController, n;
		} catch (e) {
			console.warn("Failed to copy global core", e);
		}
		this.projectId = e?.projectId, this.relayUrl = e?.relayUrl || "wss://relay.walletconnect.org", this.customStoragePrefix = e != null && e.customStoragePrefix ? `:${e.customStoragePrefix}` : "";
		let { logger: r, chunkLoggerController: i } = lt({
			opts: nt({
				level: typeof e?.logger == "string" && e.logger ? e.logger : C6.logger,
				name: x6
			}),
			maxSizeInBytes: e?.maxLogBlobSizeInBytes,
			loggerOverride: e?.logger
		});
		this.logChunkController = i, (t = this.logChunkController) != null && t.downloadLogsBlobInBrowser && (window.downloadLogsBlobInBrowser = async () => {
			var e, t;
			(e = this.logChunkController) != null && e.downloadLogsBlobInBrowser && ((t = this.logChunkController) == null || t.downloadLogsBlobInBrowser({ clientId: await this.crypto.getClientId() }));
		}), this.logger = ot(r, this.name), this.heartbeat = new Dn(), this.crypto = new ix(this, this.logger, e?.keychain), this.history = new U5(this, this.logger), this.expirer = new q5(this, this.logger), this.storage = e != null && e.storage ? e.storage : new yr(h7(h7({}, w6), e?.storageOptions)), this.relayer = new qx({
			core: this,
			logger: this.logger,
			relayUrl: this.relayUrl,
			projectId: this.projectId
		}), this.pairing = new z5(this, this.logger), this.verify = new Z5(this, this.logger, this.storage), this.echoClient = new t7(this.projectId || "", this.logger), this.linkModeSupportedApps = [], this.eventClient = new l7(this, this.logger, e?.telemetryEnabled), this.setGlobalCore(this);
	}
	static async init(t) {
		let n = new e(t);
		await n.initialize();
		let r = await n.crypto.getClientId();
		return await n.storage.setItem(R6, r), n;
	}
	get context() {
		return it(this.logger);
	}
	async start() {
		this.initialized || await this.initialize();
	}
	async getLogsBlob() {
		return this.logChunkController?.logsToBlob({ clientId: await this.crypto.getClientId() });
	}
	async addLinkModeSupportedApp(e) {
		this.linkModeSupportedApps.includes(e) || (this.linkModeSupportedApps.push(e), await this.storage.setItem("WALLETCONNECT_LINK_MODE_APPS", this.linkModeSupportedApps));
	}
	async initialize() {
		this.logger.trace("Initialized");
		try {
			await this.crypto.init(), await this.history.init(), await this.expirer.init(), await this.relayer.init(), await this.heartbeat.init(), await this.pairing.init(), this.linkModeSupportedApps = await this.storage.getItem("WALLETCONNECT_LINK_MODE_APPS") || [], this.initialized = !0, this.logger.info("Core Initialization Success");
		} catch (e) {
			throw this.logger.warn(e, `Core Initialization Failure at epoch ${Date.now()}`), this.logger.error(e.message), e;
		}
	}
	getGlobalCore(e = "") {
		try {
			if (this.isGlobalCoreDisabled()) return;
			let t = `_walletConnectCore_${e}`, n = `${t}_count`;
			return globalThis[n] = (globalThis[n] || 0) + 1, globalThis[n] > 1 && console.warn(`WalletConnect Core is already initialized. This is probably a mistake and can lead to unexpected behavior. Init() was called ${globalThis[n]} times.`), globalThis[t];
		} catch (e) {
			console.warn("Failed to get global WalletConnect core", e);
			return;
		}
	}
	setGlobalCore(e) {
		try {
			if (this.isGlobalCoreDisabled()) return;
			let t = `_walletConnectCore_${e.opts?.customStoragePrefix || ""}`;
			globalThis[t] = e;
		} catch (e) {
			console.warn("Failed to set global WalletConnect core", e);
		}
	}
	isGlobalCoreDisabled() {
		try {
			return typeof process < "u" && process.env.DISABLE_GLOBAL_CORE === "true";
		} catch {
			return !0;
		}
	}
}, _7 = "client", v7 = `wc@2:${_7}:`, y7 = {
	name: _7,
	logger: "error",
	controller: !1,
	relayUrl: "wss://relay.walletconnect.org"
}, b7 = "WALLETCONNECT_DEEPLINK_CHOICE", x7 = "proposal", S7 = "Proposal expired", C7 = "session", w7 = z.SEVEN_DAYS, T7 = "engine", E7 = {
	wc_sessionPropose: {
		req: {
			ttl: z.FIVE_MINUTES,
			prompt: !0,
			tag: 1100
		},
		res: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1101
		},
		reject: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1120
		},
		autoReject: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1121
		}
	},
	wc_sessionSettle: {
		req: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1102
		},
		res: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1103
		}
	},
	wc_sessionUpdate: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1104
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1105
		}
	},
	wc_sessionExtend: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1106
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1107
		}
	},
	wc_sessionRequest: {
		req: {
			ttl: z.FIVE_MINUTES * 3,
			prompt: !0,
			tag: 1108
		},
		res: {
			ttl: z.FIVE_MINUTES * 3,
			prompt: !1,
			tag: 1109
		}
	},
	wc_sessionEvent: {
		req: {
			ttl: z.FIVE_MINUTES,
			prompt: !0,
			tag: 1110
		},
		res: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1111
		}
	},
	wc_sessionDelete: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1112
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1113
		}
	},
	wc_sessionPing: {
		req: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1114
		},
		res: {
			ttl: z.ONE_DAY,
			prompt: !1,
			tag: 1115
		}
	},
	wc_sessionAuthenticate: {
		req: {
			ttl: z.ONE_HOUR,
			prompt: !0,
			tag: 1116
		},
		res: {
			ttl: z.ONE_HOUR,
			prompt: !1,
			tag: 1117
		},
		reject: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1118
		},
		autoReject: {
			ttl: z.FIVE_MINUTES,
			prompt: !1,
			tag: 1119
		}
	}
}, D7 = {
	min: z.FIVE_MINUTES,
	max: z.SEVEN_DAYS
}, O7 = {
	idle: "IDLE",
	active: "ACTIVE"
}, k7 = {
	eth_sendTransaction: { key: "" },
	eth_sendRawTransaction: { key: "" },
	wallet_sendCalls: { key: "" },
	solana_signTransaction: { key: "signature" },
	solana_signAllTransactions: { key: "transactions" },
	solana_signAndSendTransaction: { key: "signature" },
	sui_signAndExecuteTransaction: { key: "digest" },
	sui_signTransaction: { key: "" },
	hedera_signAndExecuteTransaction: { key: "transactionId" },
	hedera_executeTransaction: { key: "transactionId" },
	near_signTransaction: { key: "" },
	near_signTransactions: { key: "" },
	tron_signTransaction: { key: "txID" },
	xrpl_signTransaction: { key: "" },
	xrpl_signTransactionFor: { key: "" },
	algo_signTxn: { key: "" },
	sendTransfer: { key: "txid" },
	stacks_stxTransfer: { key: "txId" },
	polkadot_signTransaction: { key: "" },
	cosmos_signDirect: { key: "" }
}, A7 = "request", j7 = [
	"wc_sessionPropose",
	"wc_sessionRequest",
	"wc_authRequest",
	"wc_sessionAuthenticate"
], M7 = "auth", N7 = "authKeys", P7 = "pairingTopics", F7 = "requests", I7 = `wc@1.5:${M7}:`, L7 = `${I7}:PUB_KEY`, R7 = Object.defineProperty, z7 = Object.defineProperties, B7 = Object.getOwnPropertyDescriptors, V7 = Object.getOwnPropertySymbols, H7 = Object.prototype.hasOwnProperty, U7 = Object.prototype.propertyIsEnumerable, W7 = (e, t, n) => t in e ? R7(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, Z = (e, t) => {
	for (var n in t || (t = {})) H7.call(t, n) && W7(e, n, t[n]);
	if (V7) for (var n of V7(t)) U7.call(t, n) && W7(e, n, t[n]);
	return e;
}, G7 = (e, t) => z7(e, B7(t)), Q = (e, t, n) => W7(e, typeof t == "symbol" ? t : t + "", n), K7 = class extends Vr {
	constructor(e) {
		super(e), Q(this, "name", T7), Q(this, "events", new Cn.default()), Q(this, "initialized", !1), Q(this, "requestQueue", {
			state: O7.idle,
			queue: []
		}), Q(this, "sessionRequestQueue", {
			state: O7.idle,
			queue: []
		}), Q(this, "emittedSessionRequests", new dg({ limit: 500 })), Q(this, "requestQueueDelay", z.ONE_SECOND), Q(this, "expectedPairingMethodMap", /* @__PURE__ */ new Map()), Q(this, "recentlyDeletedMap", /* @__PURE__ */ new Map()), Q(this, "recentlyDeletedLimit", 200), Q(this, "relayMessageCache", []), Q(this, "pendingSessions", /* @__PURE__ */ new Map()), Q(this, "init", async () => {
			this.initialized || (await this.cleanup(), this.registerRelayerEvents(), this.registerExpirerEvents(), this.registerPairingEvents(), await this.registerLinkModeListeners(), this.client.core.pairing.register({ methods: Object.keys(E7) }), this.initialized = !0, setTimeout(async () => {
				await this.processPendingMessageEvents(), this.sessionRequestQueue.queue = this.getPendingSessionRequests(), this.processSessionRequestQueue();
			}, (0, z.toMiliseconds)(this.requestQueueDelay)));
		}), Q(this, "connect", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			let t = G7(Z({}, e), {
				requiredNamespaces: e.requiredNamespaces || {},
				optionalNamespaces: e.optionalNamespaces || {}
			});
			await this.isValidConnect(t), t.optionalNamespaces = d4(t.requiredNamespaces, t.optionalNamespaces), t.requiredNamespaces = {};
			let { pairingTopic: n, requiredNamespaces: r, optionalNamespaces: i, sessionProperties: a, scopedProperties: o, relays: s, authentication: c, walletPay: l } = t, u = c?.[0]?.ttl || E7.wc_sessionPropose.req.ttl || z.FIVE_MINUTES;
			this.validateRequestExpiry(u);
			let d = n, f, p = !1;
			try {
				if (d) {
					let e = this.client.core.pairing.pairings.get(d);
					this.client.logger.warn("connect() with existing pairing topic is deprecated and will be removed in the next major release."), p = e.active;
				}
			} catch (e) {
				throw this.client.logger.error(`connect() -> pairing.get(${d}) failed`), e;
			}
			if (!d || !p) {
				let { topic: e, uri: t } = await this.client.core.pairing.create({ internal: { skipSubscribe: !0 } });
				d = e, f = t;
			}
			if (!d) {
				let { message: e } = V("NO_MATCHING_KEY", `connect() pairing topic: ${d}`);
				throw Error(e);
			}
			let m = await this.client.core.crypto.generateKeyPair(), h = Xh(u), g = Z(G7(Z(Z({
				requiredNamespaces: r,
				optionalNamespaces: i,
				relays: s ?? [{ protocol: "irn" }],
				proposer: {
					publicKey: m,
					metadata: this.client.metadata
				},
				expiryTimestamp: h,
				pairingTopic: d
			}, a && { sessionProperties: a }), o && { scopedProperties: o }), { id: R3() }), (c || l) && { requests: {
				authentication: c?.map((e) => {
					let { domain: t, chains: n, nonce: r, uri: i, exp: a, nbf: o, type: s, statement: c, requestId: l, resources: u, signatureTypes: d } = e;
					return {
						domain: t,
						chains: n,
						nonce: r,
						type: s ?? "caip122",
						aud: i,
						version: "1",
						iat: (/* @__PURE__ */ new Date()).toISOString(),
						exp: a,
						nbf: o,
						statement: c,
						requestId: l,
						resources: u,
						signatureTypes: d
					};
				}),
				walletPay: l
			} }), _ = U("session_connect", g.id), { reject: v, resolve: y, done: b } = Wh(u, S7), x = ({ id: e }) => {
				e === g.id && (this.client.events.off("proposal_expire", x), this.pendingSessions.delete(g.id), this.events.emit(_, { error: {
					message: "Proposal expired",
					code: 0
				} }));
			};
			return this.client.events.on("proposal_expire", x), this.events.once(_, ({ error: e, session: t }) => {
				this.client.events.off("proposal_expire", x), e ? v(e) : t && y(t);
			}), await this.setProposal(g.id, g), await this.sendProposeSession({
				proposal: g,
				publishOpts: {
					internal: { throwOnFailedPublish: !0 },
					tvf: { correlationId: g.id }
				}
			}).catch((e) => {
				throw this.deleteProposal(g.id), e;
			}), {
				uri: f,
				approval: b
			};
		}), Q(this, "pair", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			try {
				return await this.client.core.pairing.pair(e);
			} catch (e) {
				throw this.client.logger.error("pair() failed"), e;
			}
		}), Q(this, "approve", async (e) => {
			let t = this.client.core.eventClient.createEvent({ properties: {
				topic: (e?.id)?.toString(),
				trace: [rb.session_approve_started]
			} });
			try {
				this.isInitialized(), await this.confirmOnlineStateOrThrow();
			} catch (e) {
				throw t.setError(ib.no_internet_connection), e;
			}
			try {
				await this.isValidProposalId(e?.id);
			} catch (n) {
				throw this.client.logger.error(`approve() -> proposal.get(${e?.id}) failed`), t.setError(ib.proposal_not_found), n;
			}
			try {
				await this.isValidApprove(e);
			} catch (e) {
				throw this.client.logger.error("approve() -> isValidApprove() failed"), t.setError(ib.session_approve_namespace_validation_failure), e;
			}
			let { id: n, relayProtocol: r, namespaces: i, sessionProperties: a, scopedProperties: o, sessionConfig: s, proposalRequestsResponses: c } = e, l = this.client.proposal.get(n);
			this.client.core.eventClient.deleteEvent({ eventId: t.eventId });
			let { pairingTopic: u, proposer: d, requiredNamespaces: f, optionalNamespaces: p } = l, m = this.client.core.eventClient?.getEvent({ topic: u });
			m || (m = this.client.core.eventClient?.createEvent({
				type: rb.session_approve_started,
				properties: {
					topic: u,
					trace: [rb.session_approve_started, rb.session_namespaces_validation_success]
				}
			}));
			let h = await this.client.core.crypto.generateKeyPair(), g = d.publicKey, _ = await this.client.core.crypto.generateSharedKey(h, g), v = G7(Z(Z(Z({
				relay: { protocol: r ?? "irn" },
				namespaces: i,
				controller: {
					publicKey: h,
					metadata: this.client.metadata
				},
				expiry: Xh(w7)
			}, a && { sessionProperties: a }), o && { scopedProperties: o }), s && { sessionConfig: s }), { proposalRequestsResponses: c }), y = K.relay;
			m.addTrace(rb.subscribing_session_topic);
			try {
				await this.client.core.relayer.subscribe(_, {
					transportType: y,
					internal: { skipSubscribe: !0 }
				});
			} catch (e) {
				throw m.setError(ib.subscribe_session_topic_failure), e;
			}
			m.addTrace(rb.subscribe_session_topic_success);
			let b = G7(Z({}, v), {
				topic: _,
				requiredNamespaces: f,
				optionalNamespaces: p,
				pairingTopic: u,
				acknowledged: !1,
				self: v.controller,
				peer: {
					publicKey: d.publicKey,
					metadata: d.metadata
				},
				controller: h,
				transportType: K.relay,
				authentication: c?.authentication,
				walletPayResult: c?.walletPay
			});
			await this.client.session.set(_, b), m.addTrace(rb.store_session);
			try {
				await this.sendApproveSession({
					sessionTopic: _,
					proposal: l,
					pairingProposalResponse: {
						relay: { protocol: r ?? "irn" },
						responderPublicKey: h
					},
					sessionSettleRequest: v,
					publishOpts: {
						internal: { throwOnFailedPublish: !0 },
						tvf: Z({ correlationId: n }, this.getTVFApproveParams(b))
					}
				}), m.addTrace(rb.session_approve_publish_success);
			} catch (e) {
				throw this.client.logger.error(e), this.client.session.delete(_, H("USER_DISCONNECTED")), await this.client.core.relayer.unsubscribe(_), e;
			}
			return this.client.core.eventClient.deleteEvent({ eventId: m.eventId }), await this.client.core.pairing.updateMetadata({
				topic: u,
				metadata: d.metadata
			}), await this.deleteProposal(n), await this.client.core.pairing.activate({ topic: u }), await this.setExpiry(_, Xh(w7)), {
				topic: _,
				acknowledged: () => Promise.resolve(this.client.session.get(_))
			};
		}), Q(this, "reject", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			try {
				await this.isValidReject(e);
			} catch (e) {
				throw this.client.logger.error("reject() -> isValidReject() failed"), e;
			}
			let { id: t, reason: n } = e, r;
			try {
				r = this.client.proposal.get(t).pairingTopic;
			} catch (e) {
				throw this.client.logger.error(`reject() -> proposal.get(${t}) failed`), e;
			}
			r && await this.sendError({
				id: t,
				topic: r,
				error: n,
				rpcOpts: E7.wc_sessionPropose.reject
			}), await this.deleteProposal(t);
		}), Q(this, "update", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			try {
				await this.isValidUpdate(e);
			} catch (e) {
				throw this.client.logger.error("update() -> isValidUpdate() failed"), e;
			}
			let { topic: t, namespaces: n } = e, { done: r, resolve: i, reject: a } = Wh(z.FIVE_MINUTES, "Session update request expired without receiving any acknowledgement"), o = R3(), s = z3().toString(), c = this.client.session.get(t).namespaces;
			return this.events.once(U("session_update", o), ({ error: e }) => {
				e ? a(e) : i();
			}), await this.client.session.update(t, { namespaces: n }), await this.sendRequest({
				topic: t,
				method: "wc_sessionUpdate",
				params: { namespaces: n },
				throwOnFailedPublish: !0,
				clientRpcId: o,
				relayRpcId: s
			}).catch((e) => {
				this.client.logger.error(e), this.client.session.update(t, { namespaces: c }), a(e);
			}), { acknowledged: r };
		}), Q(this, "extend", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			try {
				await this.isValidExtend(e);
			} catch (e) {
				throw this.client.logger.error("extend() -> isValidExtend() failed"), e;
			}
			let { topic: t } = e, n = R3(), { done: r, resolve: i, reject: a } = Wh(z.FIVE_MINUTES, "Session extend request expired without receiving any acknowledgement");
			return this.events.once(U("session_extend", n), ({ error: e }) => {
				e ? a(e) : i();
			}), await this.setExpiry(t, Xh(w7)), this.sendRequest({
				topic: t,
				method: "wc_sessionExtend",
				params: {},
				clientRpcId: n,
				throwOnFailedPublish: !0
			}).catch((e) => {
				a(e);
			}), { acknowledged: r };
		}), Q(this, "request", async (e) => {
			this.isInitialized();
			try {
				await this.isValidRequest(e);
			} catch (e) {
				throw this.client.logger.error("request() -> isValidRequest() failed"), e;
			}
			let { chainId: t, request: n, topic: r, expiry: i = E7.wc_sessionRequest.req.ttl } = e, a = this.client.session.get(r);
			a?.transportType === K.relay && await this.confirmOnlineStateOrThrow();
			let o = R3(), s = z3().toString(), { done: c, resolve: l, reject: u } = Wh(i, "Request expired. Please try again.");
			this.events.once(U("session_request", o), ({ error: e, result: t }) => {
				e ? u(e) : l(t);
			});
			let d = "wc_sessionRequest", f = this.getAppLinkIfEnabled(a.peer.metadata, a.transportType);
			if (f) return await this.sendRequest({
				clientRpcId: o,
				relayRpcId: s,
				topic: r,
				method: d,
				params: {
					request: G7(Z({}, n), { expiryTimestamp: Xh(i) }),
					chainId: t
				},
				expiry: i,
				throwOnFailedPublish: !0,
				appLink: f
			}).catch((e) => u(e)), this.client.events.emit("session_request_sent", {
				topic: r,
				request: n,
				chainId: t,
				id: o
			}), await c();
			let p = {
				request: G7(Z({}, n), { expiryTimestamp: Xh(i) }),
				chainId: t
			};
			return await Promise.all([
				new Promise(async (e) => {
					await this.sendRequest({
						clientRpcId: o,
						relayRpcId: s,
						topic: r,
						method: d,
						params: p,
						expiry: i,
						throwOnFailedPublish: !0,
						tvf: this.getTVFParams(o, p)
					}).catch((e) => u(e)), this.client.events.emit("session_request_sent", {
						topic: r,
						request: n,
						chainId: t,
						id: o
					}), e();
				}),
				new Promise(async (e) => {
					var t;
					if (!((t = a.sessionConfig) != null && t.disableDeepLink)) {
						let e = await ng(this.client.core.storage, b7);
						await $h({
							id: o,
							topic: r,
							wcDeepLink: e
						});
					}
					e();
				}),
				c()
			]).then((e) => e[2]);
		}), Q(this, "respond", async (e) => {
			this.isInitialized();
			let t = this.client.core.eventClient.createEvent({ properties: {
				topic: e?.topic || (e?.response?.id)?.toString(),
				trace: [rb.session_request_response_started]
			} });
			try {
				await this.isValidRespond(e);
			} catch (e) {
				throw t.addTrace(e?.message), t.setError(ib.session_request_response_validation_failure), e;
			}
			t.addTrace(rb.session_request_response_validation_success);
			let { topic: n, response: r } = e, { id: i } = r, a = this.client.session.get(n);
			a.transportType === K.relay && await this.confirmOnlineStateOrThrow();
			let o = this.getAppLinkIfEnabled(a.peer.metadata, a.transportType);
			try {
				t.addTrace(rb.session_request_response_publish_started), l6(r) ? await this.sendResult({
					id: i,
					topic: n,
					result: r.result,
					throwOnFailedPublish: !0,
					appLink: o
				}) : u6(r) && await this.sendError({
					id: i,
					topic: n,
					error: r.error,
					appLink: o
				}), this.cleanupAfterResponse(e);
			} catch (e) {
				throw t.addTrace(e?.message), t.setError(ib.session_request_response_publish_failure), e;
			}
		}), Q(this, "ping", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow();
			try {
				await this.isValidPing(e);
			} catch (e) {
				throw this.client.logger.error("ping() -> isValidPing() failed"), e;
			}
			let { topic: t } = e;
			if (this.client.session.keys.includes(t)) {
				let e = R3(), n = z3().toString(), { done: r, resolve: i, reject: a } = Wh(z.FIVE_MINUTES, "Ping request expired without receiving any acknowledgement");
				this.events.once(U("session_ping", e), ({ error: e }) => {
					e ? a(e) : i();
				}), await Promise.all([this.sendRequest({
					topic: t,
					method: "wc_sessionPing",
					params: {},
					throwOnFailedPublish: !0,
					clientRpcId: e,
					relayRpcId: n
				}), r()]);
			} else this.client.core.pairing.pairings.keys.includes(t) && (this.client.logger.warn("ping() on pairing topic is deprecated and will be removed in the next major release."), await this.client.core.pairing.ping({ topic: t }));
		}), Q(this, "emit", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow(), await this.isValidEmit(e);
			let { topic: t, event: n, chainId: r } = e, i = z3().toString(), a = R3();
			await this.sendRequest({
				topic: t,
				method: "wc_sessionEvent",
				params: {
					event: n,
					chainId: r
				},
				throwOnFailedPublish: !0,
				relayRpcId: i,
				clientRpcId: a
			});
		}), Q(this, "disconnect", async (e) => {
			this.isInitialized(), await this.confirmOnlineStateOrThrow(), await this.isValidDisconnect(e);
			let { topic: t } = e;
			if (this.client.session.keys.includes(t)) await this.sendRequest({
				topic: t,
				method: "wc_sessionDelete",
				params: H("USER_DISCONNECTED"),
				throwOnFailedPublish: !0
			}), await this.deleteSession({
				topic: t,
				emitEvent: !1
			});
			else if (this.client.core.pairing.pairings.keys.includes(t)) await this.client.core.pairing.disconnect({ topic: t });
			else {
				let { message: e } = V("MISMATCHED_TOPIC", `Session or pairing topic not found: ${t}`);
				throw Error(e);
			}
		}), Q(this, "find", (e) => (this.isInitialized(), this.client.session.getAll().filter((t) => _4(t, e)))), Q(this, "getPendingSessionRequests", () => this.client.pendingRequest.getAll()), Q(this, "authenticate", async (e, t) => {
			this.isInitialized(), this.isValidAuthenticate(e);
			let n = t && this.client.core.linkModeSupportedApps.includes(t) && this.client.metadata.redirect?.linkMode, r = n ? K.link_mode : K.relay;
			r === K.relay && await this.confirmOnlineStateOrThrow();
			let { chains: i, statement: a = "", uri: o, domain: s, nonce: c, type: l, exp: u, nbf: d, methods: f = [], expiry: p } = e, m = [...e.resources || []], { topic: h, uri: g } = await this.client.core.pairing.create({
				methods: ["wc_sessionAuthenticate"],
				transportType: r
			});
			this.client.logger.info({
				message: "Generated new pairing",
				pairing: {
					topic: h,
					uri: g
				}
			});
			let _ = await this.client.core.crypto.generateKeyPair(), v = u2(_);
			if (await Promise.all([this.client.auth.authKeys.set("wc@1.5:auth::PUB_KEY", {
				responseTopic: v,
				publicKey: _
			}), this.client.auth.pairingTopics.set(v, {
				topic: v,
				pairingTopic: h
			})]), await this.client.core.relayer.subscribe(v, { transportType: r }), this.client.logger.info(`sending request to new pairing topic: ${h}`), f.length > 0) {
				let { namespace: e } = fh(i[0]), t = W1(e, "request", f);
				Z1(m) && (t = K1(t, m.pop())), m.push(t);
			}
			let y = p && p > E7.wc_sessionAuthenticate.req.ttl ? p : E7.wc_sessionAuthenticate.req.ttl, b = {
				authPayload: {
					type: l ?? "caip122",
					chains: i,
					statement: a,
					aud: o,
					domain: s,
					version: "1",
					nonce: c,
					iat: (/* @__PURE__ */ new Date()).toISOString(),
					exp: u,
					nbf: d,
					resources: m
				},
				requester: {
					publicKey: _,
					metadata: this.client.metadata
				},
				expiryTimestamp: Xh(y)
			}, x = {
				requiredNamespaces: {},
				optionalNamespaces: { eip155: {
					chains: i,
					methods: [.../* @__PURE__ */ new Set(["personal_sign", ...f])],
					events: ["chainChanged", "accountsChanged"]
				} },
				relays: [{ protocol: "irn" }],
				pairingTopic: h,
				proposer: {
					publicKey: _,
					metadata: this.client.metadata
				},
				expiryTimestamp: Xh(E7.wc_sessionPropose.req.ttl),
				id: R3()
			}, { done: S, resolve: C, reject: w } = Wh(y, "Request expired"), T = R3(), E = U("session_connect", x.id), D = U("session_request", T), O = async ({ error: e, session: t }) => {
				this.events.off(D, k), e ? w(e) : t && C({ session: t });
			}, k = async (e) => {
				var n, i, a;
				if (await this.deletePendingAuthRequest(T, {
					message: "fulfilled",
					code: 0
				}), e.error) {
					let t = H("WC_METHOD_UNSUPPORTED", "wc_sessionAuthenticate");
					return e.error.code === t.code ? void 0 : (this.events.off(E, O), w(e.error.message));
				}
				await this.deleteProposal(x.id), this.events.off(E, O);
				let { cacaos: o, responder: s } = e.result, c = [], l = [];
				for (let e of o) {
					await F1({
						cacao: e,
						projectId: this.client.core.projectId
					}) || (this.client.logger.error(e, "Signature verification failed"), w(H("SESSION_SETTLEMENT_FAILED", "Signature verification failed")));
					let { p: t } = e, n = Z1(t.resources), r = [N1(t.iss)], i = P1(t.iss);
					if (n) {
						let e = Y1(n), t = X1(n);
						c.push(...e), r.push(...t);
					}
					for (let e of r) l.push(`${e}:${i}`);
				}
				let u = await this.client.core.crypto.generateSharedKey(_, s.publicKey), d;
				c.length > 0 && (d = {
					topic: u,
					acknowledged: !0,
					self: {
						publicKey: _,
						metadata: this.client.metadata
					},
					peer: s,
					controller: s.publicKey,
					expiry: Xh(w7),
					requiredNamespaces: {},
					optionalNamespaces: {},
					relay: { protocol: "irn" },
					pairingTopic: h,
					namespaces: u4([...new Set(c)], [...new Set(l)]),
					transportType: r
				}, await this.client.core.relayer.subscribe(u, { transportType: r }), await this.client.session.set(u, d), h && await this.client.core.pairing.updateMetadata({
					topic: h,
					metadata: s.metadata
				}), d = this.client.session.get(u)), (n = this.client.metadata.redirect) != null && n.linkMode && (i = s.metadata.redirect) != null && i.linkMode && (a = s.metadata.redirect) != null && a.universal && t && (this.client.core.addLinkModeSupportedApp(s.metadata.redirect.universal), this.client.session.update(u, { transportType: K.link_mode })), C({
					auths: o,
					session: d
				});
			};
			this.events.once(E, O), this.events.once(D, k);
			let A;
			try {
				if (n) {
					let e = B3("wc_sessionAuthenticate", b, T);
					this.client.core.history.set(h, e), A = W2(t, h, await this.client.core.crypto.encode("", e, {
						type: 2,
						encoding: t2
					}));
				} else await Promise.all([this.sendRequest({
					topic: h,
					method: "wc_sessionAuthenticate",
					params: b,
					expiry: e.expiry,
					throwOnFailedPublish: !0,
					clientRpcId: T
				}), this.sendRequest({
					topic: h,
					method: "wc_sessionPropose",
					params: x,
					expiry: E7.wc_sessionPropose.req.ttl,
					throwOnFailedPublish: !0,
					clientRpcId: x.id
				})]);
			} catch (e) {
				throw this.events.off(E, O), this.events.off(D, k), e;
			}
			return await this.setProposal(x.id, x), await this.setAuthRequest(T, {
				request: G7(Z({}, b), { verifyContext: {} }),
				pairingTopic: h,
				transportType: r
			}), {
				uri: A ?? g,
				response: S
			};
		}), Q(this, "approveSessionAuthenticate", async (e) => {
			let { id: t, auths: n } = e, r = this.client.core.eventClient.createEvent({ properties: {
				topic: t.toString(),
				trace: [ab.authenticated_session_approve_started]
			} });
			try {
				this.isInitialized();
			} catch (e) {
				throw r.setError(ob.no_internet_connection), e;
			}
			let i = this.getPendingAuthRequest(t);
			if (!i) throw r.setError(ob.authenticated_session_pending_request_not_found), /* @__PURE__ */ Error(`Could not find pending auth request with id ${t}`);
			let a = i.transportType || K.relay;
			a === K.relay && await this.confirmOnlineStateOrThrow();
			let o = i.requester.publicKey, s = await this.client.core.crypto.generateKeyPair(), c = u2(o), l = {
				type: 1,
				receiverPublicKey: o,
				senderPublicKey: s
			}, u = [], d = [];
			for (let e of n) {
				if (!await F1({
					cacao: e,
					projectId: this.client.core.projectId
				})) {
					r.setError(ob.invalid_cacao);
					let e = H("SESSION_SETTLEMENT_FAILED", "Signature verification failed");
					throw await this.sendError({
						id: t,
						topic: c,
						error: e,
						encodeOpts: l
					}), Error(e.message);
				}
				r.addTrace(ab.cacaos_verified);
				let { p: n } = e, i = Z1(n.resources), a = [N1(n.iss)], o = P1(n.iss);
				if (i) {
					let e = Y1(i), t = X1(i);
					u.push(...e), a.push(...t);
				}
				for (let e of a) d.push(`${e}:${o}`);
			}
			let f = await this.client.core.crypto.generateSharedKey(s, o);
			r.addTrace(ab.create_authenticated_session_topic);
			let p;
			if (u?.length > 0) {
				p = {
					topic: f,
					acknowledged: !0,
					self: {
						publicKey: s,
						metadata: this.client.metadata
					},
					peer: {
						publicKey: o,
						metadata: i.requester.metadata
					},
					controller: o,
					expiry: Xh(w7),
					authentication: n,
					requiredNamespaces: {},
					optionalNamespaces: {},
					relay: { protocol: "irn" },
					pairingTopic: i.pairingTopic,
					namespaces: u4([...new Set(u)], [...new Set(d)]),
					transportType: a
				}, r.addTrace(ab.subscribing_authenticated_session_topic);
				try {
					await this.client.core.relayer.subscribe(f, { transportType: a });
				} catch (e) {
					throw r.setError(ob.subscribe_authenticated_session_topic_failure), e;
				}
				r.addTrace(ab.subscribe_authenticated_session_topic_success), await this.client.session.set(f, p), r.addTrace(ab.store_authenticated_session), await this.client.core.pairing.updateMetadata({
					topic: i.pairingTopic,
					metadata: i.requester.metadata
				});
			}
			r.addTrace(ab.publishing_authenticated_session_approve);
			try {
				await this.sendResult({
					topic: c,
					id: t,
					result: {
						cacaos: n,
						responder: {
							publicKey: s,
							metadata: this.client.metadata
						}
					},
					encodeOpts: l,
					throwOnFailedPublish: !0,
					appLink: this.getAppLinkIfEnabled(i.requester.metadata, a)
				});
			} catch (e) {
				throw r.setError(ob.authenticated_session_approve_publish_failure), e;
			}
			return await this.client.auth.requests.delete(t, {
				message: "fulfilled",
				code: 0
			}), await this.client.core.pairing.activate({ topic: i.pairingTopic }), this.client.core.eventClient.deleteEvent({ eventId: r.eventId }), { session: p };
		}), Q(this, "rejectSessionAuthenticate", async (e) => {
			this.isInitialized();
			let { id: t, reason: n } = e, r = this.getPendingAuthRequest(t);
			if (!r) throw Error(`Could not find pending auth request with id ${t}`);
			r.transportType === K.relay && await this.confirmOnlineStateOrThrow();
			let i = r.requester.publicKey, a = await this.client.core.crypto.generateKeyPair(), o = u2(i), s = {
				type: 1,
				receiverPublicKey: i,
				senderPublicKey: a
			};
			await this.sendError({
				id: t,
				topic: o,
				error: n,
				encodeOpts: s,
				rpcOpts: E7.wc_sessionAuthenticate.reject,
				appLink: this.getAppLinkIfEnabled(r.requester.metadata, r.transportType)
			}), await this.client.auth.requests.delete(t, {
				message: "rejected",
				code: 0
			}), await this.deleteProposal(t);
		}), Q(this, "formatAuthMessage", (e) => {
			this.isInitialized();
			let { request: t, iss: n } = e;
			return I1(t, n);
		}), Q(this, "processRelayMessageCache", () => {
			setTimeout(async () => {
				if (this.relayMessageCache.length !== 0) for (; this.relayMessageCache.length > 0;) try {
					let e = this.relayMessageCache.shift();
					e && await this.onRelayMessage(e);
				} catch (e) {
					this.client.logger.error(e);
				}
			}, 50);
		}), Q(this, "cleanupDuplicatePairings", async (e) => {
			if (e.pairingTopic) try {
				let t = this.client.core.pairing.pairings.get(e.pairingTopic), n = this.client.core.pairing.pairings.getAll().filter((n) => n.peerMetadata?.url && n.peerMetadata?.url === e.peer.metadata.url && n.topic && n.topic !== t.topic);
				if (n.length === 0) return;
				this.client.logger.info(`Cleaning up ${n.length} duplicate pairing(s)`), await Promise.all(n.map((e) => this.client.core.pairing.disconnect({ topic: e.topic }))), this.client.logger.info("Duplicate pairings clean up finished");
			} catch (e) {
				this.client.logger.error(e);
			}
		}), Q(this, "deleteSession", async (e) => {
			let { topic: t, expirerHasDeleted: n = !1, emitEvent: r = !0, id: i = 0 } = e, { self: a } = this.client.session.get(t);
			await this.client.core.relayer.unsubscribe(t), await this.client.session.delete(t, H("USER_DISCONNECTED")), this.addToRecentlyDeleted(t, "session"), this.client.core.crypto.keychain.has(a.publicKey) && await this.client.core.crypto.deleteKeyPair(a.publicKey), this.client.core.crypto.keychain.has(t) && await this.client.core.crypto.deleteSymKey(t), n || this.client.core.expirer.del(t), this.client.core.storage.removeItem(b7).catch((e) => this.client.logger.warn(e)), t === this.sessionRequestQueue.queue[0]?.topic && (this.sessionRequestQueue.state = O7.idle), await Promise.all(this.getPendingSessionRequests().filter((e) => e.topic === t).map((e) => this.deletePendingSessionRequest(e.id, H("USER_DISCONNECTED")))), r && this.client.events.emit("session_delete", {
				id: i,
				topic: t
			});
		}), Q(this, "deleteProposal", async (e, t) => {
			if (t) try {
				let t = this.client.proposal.get(e);
				this.client.core.eventClient.getEvent({ topic: t.pairingTopic })?.setError(ib.proposal_expired);
			} catch {}
			await Promise.all([this.client.proposal.delete(e, H("USER_DISCONNECTED")), t ? Promise.resolve() : this.client.core.expirer.del(e)]), this.addToRecentlyDeleted(e, "proposal");
		}), Q(this, "deletePendingSessionRequest", async (e, t, n = !1) => {
			await Promise.all([this.client.pendingRequest.delete(e, t), n ? Promise.resolve() : this.client.core.expirer.del(e)]), this.addToRecentlyDeleted(e, "request"), this.sessionRequestQueue.queue = this.sessionRequestQueue.queue.filter((t) => t.id !== e), n && (this.sessionRequestQueue.state = O7.idle, this.client.events.emit("session_request_expire", { id: e }));
		}), Q(this, "deletePendingAuthRequest", async (e, t, n = !1) => {
			await Promise.all([this.client.auth.requests.delete(e, t), n ? Promise.resolve() : this.client.core.expirer.del(e)]);
		}), Q(this, "setExpiry", async (e, t) => {
			this.client.session.keys.includes(e) && (this.client.core.expirer.set(e, t), await this.client.session.update(e, { expiry: t }));
		}), Q(this, "setProposal", async (e, t) => {
			this.client.core.expirer.set(e, Xh(E7.wc_sessionPropose.req.ttl)), await this.client.proposal.set(e, t);
		}), Q(this, "setAuthRequest", async (e, t) => {
			let { request: n, pairingTopic: r, transportType: i = K.relay } = t;
			this.client.core.expirer.set(e, n.expiryTimestamp), await this.client.auth.requests.set(e, {
				authPayload: n.authPayload,
				requester: n.requester,
				expiryTimestamp: n.expiryTimestamp,
				id: e,
				pairingTopic: r,
				verifyContext: n.verifyContext,
				transportType: i
			});
		}), Q(this, "setPendingSessionRequest", async (e) => {
			let { id: t, topic: n, params: r, verifyContext: i } = e, a = r.request.expiryTimestamp || Xh(E7.wc_sessionRequest.req.ttl);
			this.client.core.expirer.set(t, a), await this.client.pendingRequest.set(t, {
				id: t,
				topic: n,
				params: r,
				verifyContext: i
			});
		}), Q(this, "sendRequest", async (e) => {
			let { topic: t, method: n, params: r, expiry: i, relayRpcId: a, clientRpcId: o, throwOnFailedPublish: s, appLink: c, tvf: l, publishOpts: u = {} } = e, d = B3(n, r, o), f, p = !!c;
			try {
				let e = p ? t2 : e2;
				f = await this.client.core.crypto.encode(t, d, { encoding: e });
			} catch (e) {
				throw await this.cleanup(), this.client.logger.error(`sendRequest() -> core.crypto.encode() for topic ${t} failed`), e;
			}
			let m;
			if (j7.includes(n)) {
				let e = d2(JSON.stringify(d)), t = d2(f);
				m = await this.client.core.verify.register({
					id: t,
					decryptedId: e
				});
			}
			let h = Z(Z({}, E7[n].req), u);
			if (h.attestation = m, i && (h.ttl = i), a && (h.id = a), this.client.core.history.set(t, d), p) {
				let e = W2(c, t, f);
				await global.Linking.openURL(e, this.client.name);
			} else h.tvf = G7(Z({}, l), { correlationId: d.id }), s ? (h.internal = G7(Z({}, h.internal), { throwOnFailedPublish: !0 }), await this.client.core.relayer.publish(t, f, h)) : this.client.core.relayer.publish(t, f, h).catch((e) => this.client.logger.error(e));
			return d.id;
		}), Q(this, "sendProposeSession", async (e) => {
			let { proposal: t, publishOpts: n } = e, r = B3("wc_sessionPropose", t, t.id);
			this.client.core.history.set(t.pairingTopic, r);
			let i = await this.client.core.crypto.encode(t.pairingTopic, r, { encoding: e2 }), a = d2(JSON.stringify(r)), o = d2(i), s = await this.client.core.verify.register({
				id: o,
				decryptedId: a
			});
			await this.client.core.relayer.publishCustom({
				payload: {
					pairingTopic: t.pairingTopic,
					sessionProposal: i
				},
				opts: G7(Z({}, n), {
					publishMethod: "wc_proposeSession",
					attestation: s
				})
			});
		}), Q(this, "sendApproveSession", async (e) => {
			let { sessionTopic: t, pairingProposalResponse: n, proposal: r, sessionSettleRequest: i, publishOpts: a } = e, o = V3(r.id, n), s = await this.client.core.crypto.encode(r.pairingTopic, o, { encoding: e2 }), c = B3("wc_sessionSettle", i, a?.id), l = await this.client.core.crypto.encode(t, c, { encoding: e2 });
			this.client.core.history.set(t, c), await this.client.core.relayer.publishCustom({
				payload: {
					sessionTopic: t,
					pairingTopic: r.pairingTopic,
					sessionProposalResponse: s,
					sessionSettlementRequest: l
				},
				opts: G7(Z({}, a), { publishMethod: "wc_approveSession" })
			});
		}), Q(this, "sendResult", async (e) => {
			let { id: t, topic: n, result: r, throwOnFailedPublish: i, encodeOpts: a, appLink: o } = e, s = V3(t, r), c, l = o && typeof (global == null ? void 0 : global.Linking) < "u";
			try {
				let e = l ? t2 : e2;
				c = await this.client.core.crypto.encode(n, s, G7(Z({}, a || {}), { encoding: e }));
			} catch (e) {
				throw await this.cleanup(), this.client.logger.error(`sendResult() -> core.crypto.encode() for topic ${n} failed`), e;
			}
			let u, d;
			try {
				u = await this.client.core.history.get(n, t);
				let e = u.request;
				try {
					d = this.getTVFParams(t, e.params, r);
				} catch (e) {
					this.client.logger.warn(`sendResult() -> getTVFParams() failed: ${e?.message}`);
				}
			} catch (e) {
				throw this.client.logger.error(`sendResult() -> history.get(${n}, ${t}) failed`), e;
			}
			if (l) {
				let e = W2(o, n, c);
				await global.Linking.openURL(e, this.client.name);
			} else {
				let e = E7[u.request.method].res;
				e.tvf = G7(Z({}, d), { correlationId: t }), i ? (e.internal = G7(Z({}, e.internal), { throwOnFailedPublish: !0 }), await this.client.core.relayer.publish(n, c, e)) : this.client.core.relayer.publish(n, c, e).catch((e) => this.client.logger.error(e));
			}
			await this.client.core.history.resolve(s);
		}), Q(this, "sendError", async (e) => {
			let { id: t, topic: n, error: r, encodeOpts: i, rpcOpts: a, appLink: o } = e, s = H3(t, r), c, l = o && typeof (global == null ? void 0 : global.Linking) < "u";
			try {
				let e = l ? t2 : e2;
				c = await this.client.core.crypto.encode(n, s, G7(Z({}, i || {}), { encoding: e }));
			} catch (e) {
				throw await this.cleanup(), this.client.logger.error(`sendError() -> core.crypto.encode() for topic ${n} failed`), e;
			}
			let u;
			try {
				u = await this.client.core.history.get(n, t);
			} catch (e) {
				throw this.client.logger.error(`sendError() -> history.get(${n}, ${t}) failed`), e;
			}
			if (l) {
				let e = W2(o, n, c);
				await global.Linking.openURL(e, this.client.name);
			} else {
				let e = u.request.method, t = a || E7[e].res;
				this.client.core.relayer.publish(n, c, t);
			}
			await this.client.core.history.resolve(s);
		}), Q(this, "cleanup", async () => {
			let e = [], t = [];
			this.client.session.getAll().forEach((t) => {
				let n = !1;
				Zh(t.expiry) && (n = !0), this.client.core.crypto.keychain.has(t.topic) || (n = !0), n && e.push(t.topic);
			}), this.client.proposal.getAll().forEach((e) => {
				Zh(e.expiryTimestamp) && t.push(e.id);
			}), await Promise.all([...e.map((e) => this.deleteSession({ topic: e })), ...t.map((e) => this.deleteProposal(e))]);
		}), Q(this, "onProviderMessageEvent", async (e) => {
			!this.initialized || this.relayMessageCache.length > 0 ? this.relayMessageCache.push(e) : await this.onRelayMessage(e);
		}), Q(this, "onRelayEventRequest", async (e) => {
			this.requestQueue.queue.push(e), await this.processRequestsQueue();
		}), Q(this, "processRequestsQueue", async () => {
			if (this.requestQueue.state === O7.active) this.client.logger.info("Request queue already active, skipping...");
			else {
				for (this.client.logger.info(`Request queue starting with ${this.requestQueue.queue.length} requests`); this.requestQueue.queue.length > 0;) {
					this.requestQueue.state = O7.active;
					let e = this.requestQueue.queue.shift();
					if (e) try {
						await this.processRequest(e);
					} catch (e) {
						this.client.logger.warn(e);
					}
				}
				this.requestQueue.state = O7.idle;
			}
		}), Q(this, "processRequest", async (e) => {
			let { topic: t, payload: n, attestation: r, transportType: i, encryptedId: a } = e, o = n.method;
			if (!this.shouldIgnorePairingRequest({
				topic: t,
				requestMethod: o
			})) switch (o) {
				case "wc_sessionPropose": return await this.onSessionProposeRequest({
					topic: t,
					payload: n,
					attestation: r,
					encryptedId: a
				});
				case "wc_sessionSettle": return await this.onSessionSettleRequest(t, n);
				case "wc_sessionUpdate": return await this.onSessionUpdateRequest(t, n);
				case "wc_sessionExtend": return await this.onSessionExtendRequest(t, n);
				case "wc_sessionPing": return await this.onSessionPingRequest(t, n);
				case "wc_sessionDelete": return await this.onSessionDeleteRequest(t, n);
				case "wc_sessionRequest": return await this.onSessionRequest({
					topic: t,
					payload: n,
					attestation: r,
					encryptedId: a,
					transportType: i
				});
				case "wc_sessionEvent": return await this.onSessionEventRequest(t, n);
				case "wc_sessionAuthenticate": return await this.onSessionAuthenticateRequest({
					topic: t,
					payload: n,
					attestation: r,
					encryptedId: a,
					transportType: i
				});
				default: return this.client.logger.info(`Unsupported request method ${o}`);
			}
		}), Q(this, "onRelayEventResponse", async (e) => {
			let { topic: t, payload: n, transportType: r } = e, i = (await this.client.core.history.get(t, n.id)).request.method;
			switch (i) {
				case "wc_sessionPropose": return this.onSessionProposeResponse(t, n, r);
				case "wc_sessionSettle": return this.onSessionSettleResponse(t, n);
				case "wc_sessionUpdate": return this.onSessionUpdateResponse(t, n);
				case "wc_sessionExtend": return this.onSessionExtendResponse(t, n);
				case "wc_sessionPing": return this.onSessionPingResponse(t, n);
				case "wc_sessionRequest": return this.onSessionRequestResponse(t, n);
				case "wc_sessionAuthenticate": return this.onSessionAuthenticateResponse(t, n);
				default: return this.client.logger.info(`Unsupported response method ${i}`);
			}
		}), Q(this, "onRelayEventUnknownPayload", (e) => {
			let { topic: t } = e, { message: n } = V("MISSING_OR_INVALID", `Decoded payload on topic ${t} is not identifiable as a JSON-RPC request or a response.`);
			throw Error(n);
		}), Q(this, "shouldIgnorePairingRequest", (e) => {
			let { topic: t, requestMethod: n } = e, r = this.expectedPairingMethodMap.get(t);
			return !r || r.includes(n) ? !1 : !!(r.includes("wc_sessionAuthenticate") && this.client.events.listenerCount("session_authenticate") > 0);
		}), Q(this, "onSessionProposeRequest", async (e) => {
			let { topic: t, payload: n, attestation: r, encryptedId: i } = e, { params: a, id: o } = n;
			try {
				let e = this.client.core.eventClient.getEvent({ topic: t });
				this.client.events.listenerCount("session_proposal") === 0 && (console.warn("No listener for session_proposal event"), e?.setError(nb.proposal_listener_not_found)), this.isValidConnect(Z({}, n.params));
				let s = Z({
					id: o,
					pairingTopic: t,
					expiryTimestamp: a.expiryTimestamp || Xh(E7.wc_sessionPropose.req.ttl),
					attestation: r,
					encryptedId: i
				}, a);
				await this.setProposal(o, s);
				let c = await this.getVerifyContext({
					attestationId: r,
					hash: d2(JSON.stringify(n)),
					encryptedId: i,
					metadata: s.proposer.metadata
				});
				e?.addTrace(tb.emit_session_proposal), this.client.events.emit("session_proposal", {
					id: o,
					params: s,
					verifyContext: c
				});
			} catch (e) {
				await this.sendError({
					id: o,
					topic: t,
					error: e,
					rpcOpts: E7.wc_sessionPropose.autoReject
				}), this.client.logger.error(e);
			}
		}), Q(this, "onSessionProposeResponse", async (e, t, n) => {
			let { id: r } = t;
			if (l6(t)) {
				let { result: i } = t;
				this.client.logger.trace({
					type: "method",
					method: "onSessionProposeResponse",
					result: i
				});
				let a = this.client.proposal.get(r);
				this.client.logger.trace({
					type: "method",
					method: "onSessionProposeResponse",
					proposal: a
				});
				let o = a.proposer.publicKey;
				this.client.logger.trace({
					type: "method",
					method: "onSessionProposeResponse",
					selfPublicKey: o
				});
				let s = i.responderPublicKey;
				this.client.logger.trace({
					type: "method",
					method: "onSessionProposeResponse",
					peerPublicKey: s
				});
				let c = await this.client.core.crypto.generateSharedKey(o, s);
				this.pendingSessions.set(r, {
					sessionTopic: c,
					pairingTopic: e,
					proposalId: r,
					publicKey: o
				});
				let l = await this.client.core.relayer.subscribe(c, { transportType: n });
				this.client.logger.trace({
					type: "method",
					method: "onSessionProposeResponse",
					subscriptionId: l
				}), await this.client.core.pairing.activate({ topic: e });
			} else if (u6(t)) {
				await this.deleteProposal(r);
				let e = U("session_connect", r);
				if (this.events.listenerCount(e) === 0) throw Error(`emitting ${e} without any listeners, 954`);
				this.events.emit(e, { error: t.error });
			}
		}), Q(this, "onSessionSettleRequest", async (e, t) => {
			let { id: n, params: r } = t;
			try {
				this.isValidSessionSettleRequest(r);
				let { relay: n, controller: i, expiry: a, namespaces: o, sessionProperties: s, scopedProperties: c, sessionConfig: l, proposalRequestsResponses: u } = t.params, d = [...this.pendingSessions.values()].find((t) => t.sessionTopic === e);
				if (!d) return this.client.logger.error(`Pending session not found for topic ${e}`);
				let f = this.client.proposal.get(d.proposalId), p = G7(Z(Z(Z({
					topic: e,
					relay: n,
					expiry: a,
					namespaces: o,
					acknowledged: !0,
					pairingTopic: d.pairingTopic,
					requiredNamespaces: f.requiredNamespaces,
					optionalNamespaces: f.optionalNamespaces,
					controller: i.publicKey,
					self: {
						publicKey: d.publicKey,
						metadata: this.client.metadata
					},
					peer: {
						publicKey: i.publicKey,
						metadata: i.metadata
					}
				}, s && { sessionProperties: s }), c && { scopedProperties: c }), l && { sessionConfig: l }), {
					transportType: K.relay,
					authentication: u?.authentication,
					walletPayResult: u?.walletPay
				});
				await this.client.session.set(p.topic, p), await this.setExpiry(p.topic, p.expiry), await this.client.core.pairing.updateMetadata({
					topic: d.pairingTopic,
					metadata: p.peer.metadata
				}), this.pendingSessions.delete(d.proposalId), this.deleteProposal(d.proposalId, !1), this.cleanupDuplicatePairings(p), await this.sendResult({
					id: t.id,
					topic: e,
					throwOnFailedPublish: !0,
					result: !0
				}), this.client.events.emit("session_connect", { session: p }), this.events.emit(U("session_connect", d.proposalId), { session: p });
			} catch (t) {
				await this.sendError({
					id: n,
					topic: e,
					error: t
				}), this.client.logger.error(t);
			}
		}), Q(this, "onSessionSettleResponse", async (e, t) => {
			let { id: n } = t;
			l6(t) ? (await this.client.session.update(e, { acknowledged: !0 }), this.events.emit(U("session_approve", n), {})) : u6(t) && (await this.client.session.delete(e, H("USER_DISCONNECTED")), this.events.emit(U("session_approve", n), { error: t.error }));
		}), Q(this, "onSessionUpdateRequest", async (e, t) => {
			let { params: n, id: r } = t;
			try {
				let t = `${e}_session_update`, i = i3.get(t);
				if (i && this.isRequestOutOfSync(i, r)) {
					this.client.logger.warn(`Discarding out of sync request - ${r}`), this.sendError({
						id: r,
						topic: e,
						error: H("INVALID_UPDATE_REQUEST")
					});
					return;
				}
				this.isValidUpdate(Z({ topic: e }, n));
				try {
					i3.set(t, r), await this.client.session.update(e, { namespaces: n.namespaces }), await this.sendResult({
						id: r,
						topic: e,
						result: !0
					});
				} catch (e) {
					throw i3.delete(t), e;
				}
				this.client.events.emit("session_update", {
					id: r,
					topic: e,
					params: n
				});
			} catch (t) {
				await this.sendError({
					id: r,
					topic: e,
					error: t
				}), this.client.logger.error(t);
			}
		}), Q(this, "isRequestOutOfSync", (e, t) => t.toString().slice(0, -3) < e.toString().slice(0, -3)), Q(this, "onSessionUpdateResponse", (e, t) => {
			let { id: n } = t, r = U("session_update", n);
			if (this.events.listenerCount(r) === 0) throw Error(`emitting ${r} without any listeners`);
			l6(t) ? this.events.emit(U("session_update", n), {}) : u6(t) && this.events.emit(U("session_update", n), { error: t.error });
		}), Q(this, "onSessionExtendRequest", async (e, t) => {
			let { id: n } = t;
			try {
				this.isValidExtend({ topic: e }), await this.setExpiry(e, Xh(w7)), await this.sendResult({
					id: n,
					topic: e,
					result: !0
				}), this.client.events.emit("session_extend", {
					id: n,
					topic: e
				});
			} catch (t) {
				await this.sendError({
					id: n,
					topic: e,
					error: t
				}), this.client.logger.error(t);
			}
		}), Q(this, "onSessionExtendResponse", (e, t) => {
			let { id: n } = t, r = U("session_extend", n);
			if (this.events.listenerCount(r) === 0) throw Error(`emitting ${r} without any listeners`);
			l6(t) ? this.events.emit(U("session_extend", n), {}) : u6(t) && this.events.emit(U("session_extend", n), { error: t.error });
		}), Q(this, "onSessionPingRequest", async (e, t) => {
			let { id: n } = t;
			try {
				this.isValidPing({ topic: e }), await this.sendResult({
					id: n,
					topic: e,
					result: !0,
					throwOnFailedPublish: !0
				}), this.client.events.emit("session_ping", {
					id: n,
					topic: e
				});
			} catch (t) {
				await this.sendError({
					id: n,
					topic: e,
					error: t
				}), this.client.logger.error(t);
			}
		}), Q(this, "onSessionPingResponse", (e, t) => {
			let { id: n } = t, r = U("session_ping", n);
			setTimeout(() => {
				if (this.events.listenerCount(r) === 0) throw Error(`emitting ${r} without any listeners 2176`);
				l6(t) ? this.events.emit(U("session_ping", n), {}) : u6(t) && this.events.emit(U("session_ping", n), { error: t.error });
			}, 500);
		}), Q(this, "onSessionDeleteRequest", async (e, t) => {
			let { id: n } = t;
			try {
				await this.isValidDisconnect({
					topic: e,
					reason: t.params
				}), this.cleanupPendingSentRequestsForTopic({
					topic: e,
					error: H("USER_DISCONNECTED")
				}), await this.deleteSession({
					topic: e,
					id: n
				});
			} catch (e) {
				this.client.logger.error(e);
			}
		}), Q(this, "onSessionRequest", async (e) => {
			var t, n;
			let { topic: r, payload: i, attestation: a, encryptedId: o, transportType: s } = e, { id: c, params: l } = i;
			try {
				await this.isValidRequest(Z({ topic: r }, l));
				let e = this.client.session.get(r), i = {
					id: c,
					topic: r,
					params: l,
					verifyContext: await this.getVerifyContext({
						attestationId: a,
						hash: d2(JSON.stringify(B3("wc_sessionRequest", l, c))),
						encryptedId: o,
						metadata: e.peer.metadata,
						transportType: s
					})
				};
				await this.setPendingSessionRequest(i), s === K.link_mode && (t = e.peer.metadata.redirect) != null && t.universal && this.client.core.addLinkModeSupportedApp(e.peer.metadata.redirect?.universal), (n = this.client.signConfig) != null && n.disableRequestQueue ? this.emitSessionRequest(i) : (this.addSessionRequestToSessionRequestQueue(i), this.processSessionRequestQueue());
			} catch (e) {
				await this.sendError({
					id: c,
					topic: r,
					error: e
				}), this.client.logger.error(e);
			}
		}), Q(this, "onSessionRequestResponse", (e, t) => {
			let { id: n } = t, r = U("session_request", n);
			if (this.events.listenerCount(r) === 0) throw Error(`emitting ${r} without any listeners`);
			l6(t) ? this.events.emit(U("session_request", n), { result: t.result }) : u6(t) && this.events.emit(U("session_request", n), { error: t.error });
		}), Q(this, "onSessionEventRequest", async (e, t) => {
			let { id: n, params: r } = t;
			try {
				let t = `${e}_session_event_${r.event.name}`, i = i3.get(t);
				if (i && this.isRequestOutOfSync(i, n)) {
					this.client.logger.info(`Discarding out of sync request - ${n}`);
					return;
				}
				this.isValidEmit(Z({ topic: e }, r)), this.client.events.emit("session_event", {
					id: n,
					topic: e,
					params: r
				}), i3.set(t, n);
			} catch (t) {
				await this.sendError({
					id: n,
					topic: e,
					error: t
				}), this.client.logger.error(t);
			}
		}), Q(this, "onSessionAuthenticateResponse", (e, t) => {
			let { id: n } = t;
			this.client.logger.trace({
				type: "method",
				method: "onSessionAuthenticateResponse",
				topic: e,
				payload: t
			}), l6(t) ? this.events.emit(U("session_request", n), { result: t.result }) : u6(t) && this.events.emit(U("session_request", n), { error: t.error });
		}), Q(this, "onSessionAuthenticateRequest", async (e) => {
			var t;
			let { topic: n, payload: r, attestation: i, encryptedId: a, transportType: o } = e;
			try {
				let { requester: e, authPayload: s, expiryTimestamp: c } = r.params, l = await this.getVerifyContext({
					attestationId: i,
					hash: d2(JSON.stringify(r)),
					encryptedId: a,
					metadata: e.metadata,
					transportType: o
				}), u = {
					requester: e,
					pairingTopic: n,
					id: r.id,
					authPayload: s,
					verifyContext: l,
					expiryTimestamp: c
				};
				await this.setAuthRequest(r.id, {
					request: u,
					pairingTopic: n,
					transportType: o
				}), o === K.link_mode && (t = e.metadata.redirect) != null && t.universal && this.client.core.addLinkModeSupportedApp(e.metadata.redirect.universal), this.client.events.emit("session_authenticate", {
					topic: n,
					params: r.params,
					id: r.id,
					verifyContext: l
				});
			} catch (e) {
				this.client.logger.error(e);
				let t = r.params.requester.publicKey, i = await this.client.core.crypto.generateKeyPair(), a = this.getAppLinkIfEnabled(r.params.requester.metadata, o), s = {
					type: 1,
					receiverPublicKey: t,
					senderPublicKey: i
				};
				await this.sendError({
					id: r.id,
					topic: n,
					error: e,
					encodeOpts: s,
					rpcOpts: E7.wc_sessionAuthenticate.autoReject,
					appLink: a
				});
			}
		}), Q(this, "addSessionRequestToSessionRequestQueue", (e) => {
			this.sessionRequestQueue.queue.push(e);
		}), Q(this, "cleanupAfterResponse", (e) => {
			this.deletePendingSessionRequest(e.response.id, {
				message: "fulfilled",
				code: 0
			}), setTimeout(() => {
				this.sessionRequestQueue.state = O7.idle, this.processSessionRequestQueue();
			}, (0, z.toMiliseconds)(this.requestQueueDelay));
		}), Q(this, "cleanupPendingSentRequestsForTopic", ({ topic: e, error: t }) => {
			let n = this.client.core.history.pending;
			n.length > 0 && n.filter((t) => t.topic === e && t.request.method === "wc_sessionRequest").forEach((e) => {
				this.events.emit(U("session_request", e.request.id), { error: t });
			});
		}), Q(this, "processSessionRequestQueue", () => {
			if (this.sessionRequestQueue.state === O7.active) {
				this.client.logger.info("session request queue is already active.");
				return;
			}
			let e = this.sessionRequestQueue.queue[0];
			if (!e) this.client.logger.info("session request queue is empty.");
			else try {
				this.emitSessionRequest(e);
			} catch (e) {
				this.client.logger.error(e);
			}
		}), Q(this, "emitSessionRequest", (e) => {
			this.emittedSessionRequests.has(e.id) ? this.client.logger.warn({ id: e.id }, `Skipping emitting \`session_request\` event for duplicate request. id: ${e.id}`) : (this.sessionRequestQueue.state = O7.active, this.emittedSessionRequests.add(e.id), this.client.events.emit("session_request", e));
		}), Q(this, "onPairingCreated", (e) => {
			if (e.methods && this.expectedPairingMethodMap.set(e.topic, e.methods), e.active) return;
			let t = this.client.proposal.getAll().find((t) => t.pairingTopic === e.topic);
			t && this.onSessionProposeRequest({
				topic: e.topic,
				payload: B3("wc_sessionPropose", G7(Z({}, t), {
					requiredNamespaces: t.requiredNamespaces,
					optionalNamespaces: t.optionalNamespaces,
					relays: t.relays,
					proposer: t.proposer,
					sessionProperties: t.sessionProperties,
					scopedProperties: t.scopedProperties
				}), t.id),
				attestation: t.attestation,
				encryptedId: t.encryptedId
			});
		}), Q(this, "isValidConnect", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `connect() params: ${JSON.stringify(e)}`);
				throw Error(t);
			}
			let { pairingTopic: t, requiredNamespaces: n, optionalNamespaces: r, sessionProperties: i, scopedProperties: a, relays: o } = e;
			if (m4(t) || await this.isValidPairingTopic(t), !P4(o, !0)) {
				let { message: e } = V("MISSING_OR_INVALID", `connect() relays: ${o}`);
				throw Error(e);
			}
			if (n && !m4(n) && p4(n) !== 0) {
				let e = "requiredNamespaces are deprecated and are automatically assigned to optionalNamespaces";
				[
					"fatal",
					"error",
					"silent"
				].includes(this.client.logger.level) ? console.warn(e) : this.client.logger.warn(e), this.validateNamespaces(n, "requiredNamespaces");
			}
			if (r && !m4(r) && p4(r) !== 0 && this.validateNamespaces(r, "optionalNamespaces"), i && !m4(i) && this.validateSessionProps(i, "sessionProperties"), a && !m4(a)) {
				this.validateSessionProps(a, "scopedProperties");
				let e = Object.keys(n || {}).concat(Object.keys(r || {}));
				if (!Object.keys(a).every((t) => e.includes(t.split(":")[0]))) throw Error(`Scoped properties must be a subset of required/optional namespaces, received: ${JSON.stringify(a)}, required/optional namespaces: ${JSON.stringify(e)}`);
			}
		}), Q(this, "validateNamespaces", (e, t) => {
			let n = j4(e, "connect()", t);
			if (n) throw Error(n.message);
		}), Q(this, "isValidApprove", async (e) => {
			if (!I4(e)) throw Error(V("MISSING_OR_INVALID", `approve() params: ${e}`).message);
			let { id: t, namespaces: n, relayProtocol: r, sessionProperties: i, scopedProperties: a } = e;
			this.checkRecentlyDeleted(t), await this.isValidProposalId(t);
			let o = this.client.proposal.get(t), s = M4(n, "approve()");
			if (s) throw Error(s.message);
			let c = W4(o.requiredNamespaces, n, "approve()");
			if (c) throw Error(c.message);
			if (!h4(r, !0)) {
				let { message: e } = V("MISSING_OR_INVALID", `approve() relayProtocol: ${r}`);
				throw Error(e);
			}
			if (i && !m4(i) && this.validateSessionProps(i, "sessionProperties"), a && !m4(a)) {
				this.validateSessionProps(a, "scopedProperties");
				let e = new Set(Object.keys(n));
				if (!Object.keys(a).every((t) => e.has(t.split(":")[0]))) throw Error(`Scoped properties must be a subset of approved namespaces, received: ${JSON.stringify(a)}, approved namespaces: ${Array.from(e).join(", ")}`);
			}
		}), Q(this, "isValidReject", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `reject() params: ${e}`);
				throw Error(t);
			}
			let { id: t, reason: n } = e;
			if (this.checkRecentlyDeleted(t), await this.isValidProposalId(t), !L4(n)) {
				let { message: e } = V("MISSING_OR_INVALID", `reject() reason: ${JSON.stringify(n)}`);
				throw Error(e);
			}
		}), Q(this, "isValidSessionSettleRequest", (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `onSessionSettleRequest() params: ${e}`);
				throw Error(t);
			}
			let { relay: t, controller: n, namespaces: r, expiry: i } = e;
			if (!N4(t)) {
				let { message: e } = V("MISSING_OR_INVALID", "onSessionSettleRequest() relay protocol should be a string");
				throw Error(e);
			}
			let a = C4(n, "onSessionSettleRequest()");
			if (a) throw Error(a.message);
			let o = M4(r, "onSessionSettleRequest()");
			if (o) throw Error(o.message);
			if (Zh(i)) {
				let { message: e } = V("EXPIRED", "onSessionSettleRequest()");
				throw Error(e);
			}
		}), Q(this, "isValidUpdate", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `update() params: ${e}`);
				throw Error(t);
			}
			let { topic: t, namespaces: n } = e;
			this.checkRecentlyDeleted(t), await this.isValidSessionTopic(t);
			let r = this.client.session.get(t), i = M4(n, "update()");
			if (i) throw Error(i.message);
			let a = W4(r.requiredNamespaces, n, "update()");
			if (a) throw Error(a.message);
		}), Q(this, "isValidExtend", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `extend() params: ${e}`);
				throw Error(t);
			}
			let { topic: t } = e;
			this.checkRecentlyDeleted(t), await this.isValidSessionTopic(t);
		}), Q(this, "isValidRequest", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `request() params: ${e}`);
				throw Error(t);
			}
			let { topic: t, request: n, chainId: r, expiry: i } = e;
			this.checkRecentlyDeleted(t), await this.isValidSessionTopic(t);
			let { namespaces: a } = this.client.session.get(t);
			if (!V4(a, r)) {
				let { message: e } = V("MISSING_OR_INVALID", `request() chainId: ${r}`);
				throw Error(e);
			}
			if (!R4(n)) {
				let { message: e } = V("MISSING_OR_INVALID", `request() ${JSON.stringify(n)}`);
				throw Error(e);
			}
			if (!H4(a, r, n.method)) {
				let { message: e } = V("MISSING_OR_INVALID", `request() method: ${n.method}`);
				throw Error(e);
			}
			this.validateRequestExpiry(i);
		}), Q(this, "isValidRespond", async (e) => {
			var t;
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `respond() params: ${e}`);
				throw Error(t);
			}
			let { topic: n, response: r } = e;
			try {
				await this.isValidSessionTopic(n);
			} catch (n) {
				throw (t = e?.response) != null && t.id && this.cleanupAfterResponse(e), n;
			}
			if (!z4(r)) {
				let { message: e } = V("MISSING_OR_INVALID", `respond() response: ${JSON.stringify(r)}`);
				throw Error(e);
			}
			let i = this.client.pendingRequest.get(r.id);
			if (i.topic !== n) {
				let { message: e } = V("MISMATCHED_TOPIC", `Request response topic mismatch. reqId: ${r.id}, expected topic: ${i.topic}, received topic: ${n}`);
				throw Error(e);
			}
		}), Q(this, "isValidPing", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `ping() params: ${e}`);
				throw Error(t);
			}
			let { topic: t } = e;
			await this.isValidSessionOrPairingTopic(t);
		}), Q(this, "isValidEmit", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `emit() params: ${e}`);
				throw Error(t);
			}
			let { topic: t, event: n, chainId: r } = e;
			await this.isValidSessionTopic(t);
			let { namespaces: i } = this.client.session.get(t);
			if (!V4(i, r)) {
				let { message: e } = V("MISSING_OR_INVALID", `emit() chainId: ${r}`);
				throw Error(e);
			}
			if (!B4(n) || !U4(i, r, n.name)) {
				let { message: e } = V("MISSING_OR_INVALID", `emit() event: ${JSON.stringify(n)}`);
				throw Error(e);
			}
		}), Q(this, "isValidDisconnect", async (e) => {
			if (!I4(e)) {
				let { message: t } = V("MISSING_OR_INVALID", `disconnect() params: ${e}`);
				throw Error(t);
			}
			let { topic: t } = e;
			await this.isValidSessionOrPairingTopic(t);
		}), Q(this, "isValidAuthenticate", (e) => {
			let { chains: t, uri: n, domain: r, nonce: i } = e;
			if (!Array.isArray(t) || t.length === 0) throw Error("chains is required and must be a non-empty array");
			if (!h4(n, !1)) throw Error("uri is required parameter");
			if (!h4(r, !1)) throw Error("domain is required parameter");
			if (!h4(i, !1)) throw Error("nonce is required parameter");
			if ([...new Set(t.map((e) => fh(e).namespace))].length > 1) throw Error("Multi-namespace requests are not supported. Please request single namespace only.");
			let { namespace: a } = fh(t[0]);
			if (a !== "eip155") throw Error("Only eip155 namespace is supported for authenticated sessions. Please use .connect() for non-eip155 chains.");
		}), Q(this, "getVerifyContext", async (e) => {
			let { attestationId: t, hash: n, encryptedId: r, metadata: i, transportType: a } = e, o = { verified: {
				verifyUrl: i.verifyUrl || "https://verify.walletconnect.org",
				validation: "UNKNOWN",
				origin: i.url || ""
			} };
			try {
				if (a === K.link_mode) {
					let e = this.getAppLinkIfEnabled(i, a);
					return o.verified.validation = e && new URL(e).origin === new URL(i.url).origin ? "VALID" : "INVALID", o;
				}
				let e = await this.client.core.verify.resolve({
					attestationId: t,
					hash: n,
					encryptedId: r,
					verifyUrl: i.verifyUrl
				});
				e && (o.verified.origin = e.origin, o.verified.isScam = e.isScam, o.verified.validation = e.origin === new URL(i.url).origin ? "VALID" : "INVALID");
			} catch (e) {
				this.client.logger.warn(e);
			}
			return this.client.logger.debug(`Verify context: ${JSON.stringify(o)}`), o;
		}), Q(this, "validateSessionProps", (e, t) => {
			Object.values(e).forEach((n, r) => {
				if (n == null) {
					let { message: i } = V("MISSING_OR_INVALID", `${t} must contain an existing value for each key. Received: ${n} for key ${Object.keys(e)[r]}`);
					throw Error(i);
				}
			});
		}), Q(this, "getPendingAuthRequest", (e) => {
			let t = this.client.auth.requests.get(e);
			return typeof t == "object" ? t : void 0;
		}), Q(this, "addToRecentlyDeleted", (e, t) => {
			if (this.recentlyDeletedMap.set(e, t), this.recentlyDeletedMap.size >= this.recentlyDeletedLimit) {
				let e = 0, t = this.recentlyDeletedLimit / 2;
				for (let n of this.recentlyDeletedMap.keys()) {
					if (e++ >= t) break;
					this.recentlyDeletedMap.delete(n);
				}
			}
		}), Q(this, "checkRecentlyDeleted", (e) => {
			let t = this.recentlyDeletedMap.get(e);
			if (t) {
				let { message: n } = V("MISSING_OR_INVALID", `Record was recently deleted - ${t}: ${e}`);
				throw Error(n);
			}
		}), Q(this, "isLinkModeEnabled", (e, t) => !e || t !== K.link_mode ? !1 : this.client.metadata?.redirect?.linkMode === !0 && this.client.metadata?.redirect?.universal !== void 0 && this.client.metadata?.redirect?.universal !== "" && e?.redirect?.universal !== void 0 && e?.redirect?.universal !== "" && e?.redirect?.linkMode === !0 && this.client.core.linkModeSupportedApps.includes(e.redirect.universal) && typeof (global == null ? void 0 : global.Linking) < "u"), Q(this, "getAppLinkIfEnabled", (e, t) => this.isLinkModeEnabled(e, t) ? e?.redirect?.universal : void 0), Q(this, "handleLinkModeMessage", ({ url: e }) => {
			if (!e || !e.includes("wc_ev") || !e.includes("topic")) return;
			let t = rg(e, "topic") || "", n = decodeURIComponent(rg(e, "wc_ev") || ""), r = this.client.session.keys.includes(t);
			r && this.client.session.update(t, { transportType: K.link_mode }), this.client.core.dispatchEnvelope({
				topic: t,
				message: n,
				sessionExists: r
			});
		}), Q(this, "registerLinkModeListeners", async () => {
			var e;
			if (ag() || Oh() && (e = this.client.metadata.redirect) != null && e.linkMode) {
				let e = global == null ? void 0 : global.Linking;
				if (typeof e < "u") {
					e.addEventListener("url", this.handleLinkModeMessage, this.client.name);
					let t = await e.getInitialURL();
					t && setTimeout(() => {
						this.handleLinkModeMessage({ url: t });
					}, 50);
				}
			}
		}), Q(this, "getTVFApproveParams", (e) => {
			try {
				return {
					approvedChains: t4(e.namespaces),
					approvedMethods: n4(e.namespaces),
					approvedEvents: r4(e.namespaces),
					sessionProperties: e.sessionProperties,
					scopedProperties: e.scopedProperties
				};
			} catch (e) {
				return this.client.logger.warn(e, "Error getting TVF approve params"), {};
			}
		}), Q(this, "getTVFParams", (e, t, n) => {
			var r;
			if (!((r = t.request) != null && r.method)) return {};
			let i = {
				correlationId: e,
				rpcMethods: [t.request.method],
				chainId: t.chainId
			};
			try {
				i.txHashes = this.extractTxHashesFromResult(t.request, n), i.contractAddresses = this.isValidContractData(t.request.params) ? [t.request.params?.[0]?.to] : [];
			} catch (e) {
				this.client.logger.warn(e, "Error getting TVF params");
			}
			return i;
		}), Q(this, "isValidContractData", (e) => {
			if (!e) return !1;
			try {
				let t = e?.data || e?.[0]?.data;
				if (!t.startsWith("0x")) return !1;
				let n = t.slice(2);
				return /^[0-9a-fA-F]*$/.test(n) ? n.length % 2 == 0 : !1;
			} catch {}
			return !1;
		}), Q(this, "extractTxHashesFromResult", (e, t) => {
			try {
				if (!t) return [];
				let n = e.method, r = k7[n];
				if (n === "sui_signTransaction") return [d1(t.transactionBytes)];
				if (n === "near_signTransaction") return [f1(t)];
				if (n === "near_signTransactions") return t.map((e) => f1(e));
				if (n === "xrpl_signTransactionFor" || n === "xrpl_signTransaction") return [t.tx_json?.hash];
				if (n === "polkadot_signTransaction") return [p3({
					transaction: e.params.transactionPayload,
					signature: t.signature
				})];
				if (n === "algo_signTxn") return f4(t) ? t.map((e) => m1(e)) : [m1(t)];
				if (n === "cosmos_signDirect") return [g1(t)];
				if (n === "wallet_sendCalls") return _1(t);
				if (typeof t == "string") return [t];
				let i = t[r.key];
				if (f4(i)) return n === "solana_signAllTransactions" ? i.map((e) => u1(e)) : i;
				if (typeof i == "string") return [i];
			} catch (e) {
				this.client.logger.warn(e, "Error extracting tx hashes from result");
			}
			return [];
		});
	}
	async processPendingMessageEvents() {
		try {
			let e = this.client.session.keys, t = this.client.core.relayer.messages.getWithoutAck(e);
			for (let [e, n] of Object.entries(t)) for (let t of n) try {
				await this.onProviderMessageEvent({
					topic: e,
					message: t,
					publishedAt: Date.now()
				});
			} catch {
				this.client.logger.warn(`Error processing pending message event for topic: ${e}, message: ${t}`);
			}
		} catch (e) {
			this.client.logger.warn(e, "processPendingMessageEvents failed");
		}
	}
	isInitialized() {
		if (!this.initialized) {
			let { message: e } = V("NOT_INITIALIZED", this.name);
			throw Error(e);
		}
	}
	async confirmOnlineStateOrThrow() {
		await this.client.core.relayer.confirmOnlineStateOrThrow();
	}
	registerRelayerEvents() {
		this.client.core.relayer.on(P6.message, (e) => {
			this.onProviderMessageEvent(e);
		});
	}
	async onRelayMessage(e) {
		let { topic: t, message: n, attestation: r, transportType: i } = e, { publicKey: a } = this.client.auth.authKeys.keys.includes("wc@1.5:auth::PUB_KEY") ? this.client.auth.authKeys.get(L7) : {
			responseTopic: void 0,
			publicKey: void 0
		};
		try {
			let e = await this.client.core.crypto.decode(t, n, {
				receiverPublicKey: a,
				encoding: i === K.link_mode ? t2 : e2
			});
			s6(e) ? (this.client.core.history.set(t, e), await this.onRelayEventRequest({
				topic: t,
				payload: e,
				attestation: r,
				transportType: i,
				encryptedId: d2(n)
			})) : c6(e) ? (await this.client.core.history.resolve(e), await this.onRelayEventResponse({
				topic: t,
				payload: e,
				transportType: i
			}), this.client.core.history.delete(t, e.id)) : (this.client.logger.error(`onRelayMessage() -> unknown payload: ${JSON.stringify(e)}`), await this.onRelayEventUnknownPayload({
				topic: t,
				payload: e,
				transportType: i
			})), await this.client.core.relayer.messages.ack(t, n);
		} catch (e) {
			this.client.logger.error(`onRelayMessage() -> failed to process an inbound message: ${n}`), this.client.logger.error(e);
		}
	}
	registerExpirerEvents() {
		this.client.core.expirer.on(q6.expired, async (e) => {
			let { topic: t, id: n } = Yh(e.target);
			if (n && this.client.pendingRequest.keys.includes(n)) return await this.deletePendingSessionRequest(n, V("EXPIRED"), !0);
			if (n && this.client.auth.requests.keys.includes(n)) return await this.deletePendingAuthRequest(n, V("EXPIRED"), !0);
			t ? this.client.session.keys.includes(t) && (await this.deleteSession({
				topic: t,
				expirerHasDeleted: !0
			}), this.client.events.emit("session_expire", { topic: t })) : n && (await this.deleteProposal(n, !0), this.client.events.emit("proposal_expire", { id: n }));
		});
	}
	registerPairingEvents() {
		this.client.core.pairing.events.on(U6.create, (e) => this.onPairingCreated(e)), this.client.core.pairing.events.on(U6.delete, (e) => {
			this.addToRecentlyDeleted(e.topic, "pairing");
		});
	}
	isValidPairingTopic(e) {
		if (!h4(e, !1)) {
			let { message: t } = V("MISSING_OR_INVALID", `pairing topic should be a string: ${e}`);
			throw Error(t);
		}
		if (!this.client.core.pairing.pairings.keys.includes(e)) {
			let { message: t } = V("NO_MATCHING_KEY", `pairing topic doesn't exist: ${e}`);
			throw Error(t);
		}
		if (Zh(this.client.core.pairing.pairings.get(e).expiry)) {
			let { message: t } = V("EXPIRED", `pairing topic: ${e}`);
			throw Error(t);
		}
	}
	async isValidSessionTopic(e) {
		if (!h4(e, !1)) {
			let { message: t } = V("MISSING_OR_INVALID", `session topic should be a string: ${e}`);
			throw Error(t);
		}
		if (this.checkRecentlyDeleted(e), !this.client.session.keys.includes(e)) {
			let { message: t } = V("NO_MATCHING_KEY", `session topic doesn't exist: ${e}`);
			throw Error(t);
		}
		if (Zh(this.client.session.get(e).expiry)) {
			await this.deleteSession({ topic: e });
			let { message: t } = V("EXPIRED", `session topic: ${e}`);
			throw Error(t);
		}
		if (!this.client.core.crypto.keychain.has(e)) {
			let { message: t } = V("MISSING_OR_INVALID", `session topic does not exist in keychain: ${e}`);
			throw await this.deleteSession({ topic: e }), Error(t);
		}
	}
	async isValidSessionOrPairingTopic(e) {
		if (this.checkRecentlyDeleted(e), this.client.session.keys.includes(e)) await this.isValidSessionTopic(e);
		else if (this.client.core.pairing.pairings.keys.includes(e)) this.isValidPairingTopic(e);
		else if (h4(e, !1)) {
			let { message: t } = V("NO_MATCHING_KEY", `session or pairing topic doesn't exist: ${e}`);
			throw Error(t);
		} else {
			let { message: t } = V("MISSING_OR_INVALID", `session or pairing topic should be a string: ${e}`);
			throw Error(t);
		}
	}
	async isValidProposalId(e) {
		if (!F4(e)) {
			let { message: t } = V("MISSING_OR_INVALID", `proposal id should be a number: ${e}`);
			throw Error(t);
		}
		if (!this.client.proposal.keys.includes(e)) {
			let { message: t } = V("NO_MATCHING_KEY", `proposal id doesn't exist: ${e}`);
			throw Error(t);
		}
		if (Zh(this.client.proposal.get(e).expiryTimestamp)) {
			await this.deleteProposal(e);
			let { message: t } = V("EXPIRED", `proposal id: ${e}`);
			throw Error(t);
		}
	}
	validateRequestExpiry(e) {
		if (e && !J4(e, D7)) {
			let { message: t } = V("MISSING_OR_INVALID", `request() expiry: ${e}. Expiry must be a number (in seconds) between ${D7.min} and ${D7.max}`);
			throw Error(t);
		}
	}
}, q7 = class extends I5 {
	constructor(e, t) {
		super(e, t, x7, v7), this.core = e, this.logger = t;
	}
}, J7 = class extends I5 {
	constructor(e, t) {
		super(e, t, C7, v7), this.core = e, this.logger = t;
	}
}, Y7 = class extends I5 {
	constructor(e, t) {
		super(e, t, A7, v7, (e) => e.id), this.core = e, this.logger = t;
	}
}, X7 = class extends I5 {
	constructor(e, t) {
		super(e, t, N7, I7, () => L7), this.core = e, this.logger = t;
	}
}, Z7 = class extends I5 {
	constructor(e, t) {
		super(e, t, P7, I7), this.core = e, this.logger = t;
	}
}, Q7 = class extends I5 {
	constructor(e, t) {
		super(e, t, F7, I7, (e) => e.id), this.core = e, this.logger = t;
	}
}, $7 = Object.defineProperty, e9 = (e, t, n) => t in e ? $7(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, t9 = (e, t, n) => e9(e, typeof t == "symbol" ? t : t + "", n), n9 = class {
	constructor(e, t) {
		this.core = e, this.logger = t, t9(this, "authKeys"), t9(this, "pairingTopics"), t9(this, "requests"), this.authKeys = new X7(this.core, this.logger), this.pairingTopics = new Z7(this.core, this.logger), this.requests = new Q7(this.core, this.logger);
	}
	async init() {
		await this.authKeys.init(), await this.pairingTopics.init(), await this.requests.init();
	}
}, r9 = Object.defineProperty, i9 = (e, t, n) => t in e ? r9(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, $ = (e, t, n) => i9(e, typeof t == "symbol" ? t : t + "", n), a9 = class e extends Br {
	constructor(e) {
		super(e), $(this, "protocol", "wc"), $(this, "version", 2), $(this, "name", y7.name), $(this, "metadata"), $(this, "core"), $(this, "logger"), $(this, "events", new Cn.EventEmitter()), $(this, "engine"), $(this, "session"), $(this, "proposal"), $(this, "pendingRequest"), $(this, "auth"), $(this, "signConfig"), $(this, "on", (e, t) => this.events.on(e, t)), $(this, "once", (e, t) => this.events.once(e, t)), $(this, "off", (e, t) => this.events.off(e, t)), $(this, "removeListener", (e, t) => this.events.removeListener(e, t)), $(this, "removeAllListeners", (e) => this.events.removeAllListeners(e)), $(this, "connect", async (e) => {
			try {
				return await this.engine.connect(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "pair", async (e) => {
			try {
				return await this.engine.pair(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "approve", async (e) => {
			try {
				return await this.engine.approve(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "reject", async (e) => {
			try {
				return await this.engine.reject(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "update", async (e) => {
			try {
				return await this.engine.update(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "extend", async (e) => {
			try {
				return await this.engine.extend(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "request", async (e) => {
			try {
				return await this.engine.request(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "respond", async (e) => {
			try {
				return await this.engine.respond(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "ping", async (e) => {
			try {
				return await this.engine.ping(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "emit", async (e) => {
			try {
				return await this.engine.emit(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "disconnect", async (e) => {
			try {
				return await this.engine.disconnect(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "find", (e) => {
			try {
				return this.engine.find(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "getPendingSessionRequests", () => {
			try {
				return this.engine.getPendingSessionRequests();
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "authenticate", async (e, t) => {
			try {
				return await this.engine.authenticate(e, t);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "formatAuthMessage", (e) => {
			try {
				return this.engine.formatAuthMessage(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "approveSessionAuthenticate", async (e) => {
			try {
				return await this.engine.approveSessionAuthenticate(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), $(this, "rejectSessionAuthenticate", async (e) => {
			try {
				return await this.engine.rejectSessionAuthenticate(e);
			} catch (e) {
				throw this.logger.error(e.message), e;
			}
		}), this.name = e?.name || y7.name, this.metadata = Fh(e?.metadata), this.signConfig = e?.signConfig;
		let t = m3({
			logger: e?.logger || y7.logger,
			name: this.name
		});
		this.logger = t, this.core = e?.core || new g7(e), this.session = new J7(this.core, this.logger), this.proposal = new q7(this.core, this.logger), this.pendingRequest = new Y7(this.core, this.logger), this.engine = new K7(this), this.auth = new n9(this.core, this.logger);
	}
	static async init(t) {
		let n = new e(t);
		return await n.initialize(), n;
	}
	get context() {
		return it(this.logger);
	}
	get pairing() {
		return this.core.pairing.pairings;
	}
	async initialize() {
		this.logger.trace("Initialized");
		try {
			await this.core.start(), await this.session.init(), await this.proposal.init(), await this.pendingRequest.init(), await this.auth.init(), await this.engine.init(), this.logger.info("SignClient Initialization Success");
		} catch (e) {
			throw this.logger.info("SignClient Initialization Failure"), this.logger.error(e.message), e;
		}
	}
}, o9 = /* @__PURE__ */ r((/* @__PURE__ */ a(((e, t) => {
	var n = typeof globalThis < "u" && globalThis || typeof self < "u" && self || typeof global < "u" && global, r = (function() {
		function e() {
			this.fetch = !1, this.DOMException = n.DOMException;
		}
		return e.prototype = n, new e();
	})();
	(function(e) {
		(function(t) {
			var n = e !== void 0 && e || typeof self < "u" && self || typeof global < "u" && global || {}, r = {
				searchParams: "URLSearchParams" in n,
				iterable: "Symbol" in n && "iterator" in Symbol,
				blob: "FileReader" in n && "Blob" in n && (function() {
					try {
						return new Blob(), !0;
					} catch {
						return !1;
					}
				})(),
				formData: "FormData" in n,
				arrayBuffer: "ArrayBuffer" in n
			};
			function i(e) {
				return e && DataView.prototype.isPrototypeOf(e);
			}
			if (r.arrayBuffer) var a = [
				"[object Int8Array]",
				"[object Uint8Array]",
				"[object Uint8ClampedArray]",
				"[object Int16Array]",
				"[object Uint16Array]",
				"[object Int32Array]",
				"[object Uint32Array]",
				"[object Float32Array]",
				"[object Float64Array]"
			], o = ArrayBuffer.isView || function(e) {
				return e && a.indexOf(Object.prototype.toString.call(e)) > -1;
			};
			function s(e) {
				if (typeof e != "string" && (e = String(e)), /[^a-z0-9\-#$%&'*+.^_`|~!]/i.test(e) || e === "") throw TypeError("Invalid character in header field name: \"" + e + "\"");
				return e.toLowerCase();
			}
			function c(e) {
				return typeof e != "string" && (e = String(e)), e;
			}
			function l(e) {
				var t = { next: function() {
					var t = e.shift();
					return {
						done: t === void 0,
						value: t
					};
				} };
				return r.iterable && (t[Symbol.iterator] = function() {
					return t;
				}), t;
			}
			function u(e) {
				this.map = {}, e instanceof u ? e.forEach(function(e, t) {
					this.append(t, e);
				}, this) : Array.isArray(e) ? e.forEach(function(e) {
					if (e.length != 2) throw TypeError("Headers constructor: expected name/value pair to be length 2, found" + e.length);
					this.append(e[0], e[1]);
				}, this) : e && Object.getOwnPropertyNames(e).forEach(function(t) {
					this.append(t, e[t]);
				}, this);
			}
			u.prototype.append = function(e, t) {
				e = s(e), t = c(t);
				var n = this.map[e];
				this.map[e] = n ? n + ", " + t : t;
			}, u.prototype.delete = function(e) {
				delete this.map[s(e)];
			}, u.prototype.get = function(e) {
				return e = s(e), this.has(e) ? this.map[e] : null;
			}, u.prototype.has = function(e) {
				return this.map.hasOwnProperty(s(e));
			}, u.prototype.set = function(e, t) {
				this.map[s(e)] = c(t);
			}, u.prototype.forEach = function(e, t) {
				for (var n in this.map) this.map.hasOwnProperty(n) && e.call(t, this.map[n], n, this);
			}, u.prototype.keys = function() {
				var e = [];
				return this.forEach(function(t, n) {
					e.push(n);
				}), l(e);
			}, u.prototype.values = function() {
				var e = [];
				return this.forEach(function(t) {
					e.push(t);
				}), l(e);
			}, u.prototype.entries = function() {
				var e = [];
				return this.forEach(function(t, n) {
					e.push([n, t]);
				}), l(e);
			}, r.iterable && (u.prototype[Symbol.iterator] = u.prototype.entries);
			function d(e) {
				if (!e._noBody) {
					if (e.bodyUsed) return Promise.reject(/* @__PURE__ */ TypeError("Already read"));
					e.bodyUsed = !0;
				}
			}
			function f(e) {
				return new Promise(function(t, n) {
					e.onload = function() {
						t(e.result);
					}, e.onerror = function() {
						n(e.error);
					};
				});
			}
			function p(e) {
				var t = new FileReader(), n = f(t);
				return t.readAsArrayBuffer(e), n;
			}
			function m(e) {
				var t = new FileReader(), n = f(t), r = /charset=([A-Za-z0-9_-]+)/.exec(e.type), i = r ? r[1] : "utf-8";
				return t.readAsText(e, i), n;
			}
			function h(e) {
				for (var t = new Uint8Array(e), n = Array(t.length), r = 0; r < t.length; r++) n[r] = String.fromCharCode(t[r]);
				return n.join("");
			}
			function g(e) {
				if (e.slice) return e.slice(0);
				var t = new Uint8Array(e.byteLength);
				return t.set(new Uint8Array(e)), t.buffer;
			}
			function _() {
				return this.bodyUsed = !1, this._initBody = function(e) {
					this.bodyUsed = this.bodyUsed, this._bodyInit = e, e ? typeof e == "string" ? this._bodyText = e : r.blob && Blob.prototype.isPrototypeOf(e) ? this._bodyBlob = e : r.formData && FormData.prototype.isPrototypeOf(e) ? this._bodyFormData = e : r.searchParams && URLSearchParams.prototype.isPrototypeOf(e) ? this._bodyText = e.toString() : r.arrayBuffer && r.blob && i(e) ? (this._bodyArrayBuffer = g(e.buffer), this._bodyInit = new Blob([this._bodyArrayBuffer])) : r.arrayBuffer && (ArrayBuffer.prototype.isPrototypeOf(e) || o(e)) ? this._bodyArrayBuffer = g(e) : this._bodyText = e = Object.prototype.toString.call(e) : (this._noBody = !0, this._bodyText = ""), this.headers.get("content-type") || (typeof e == "string" ? this.headers.set("content-type", "text/plain;charset=UTF-8") : this._bodyBlob && this._bodyBlob.type ? this.headers.set("content-type", this._bodyBlob.type) : r.searchParams && URLSearchParams.prototype.isPrototypeOf(e) && this.headers.set("content-type", "application/x-www-form-urlencoded;charset=UTF-8"));
				}, r.blob && (this.blob = function() {
					var e = d(this);
					if (e) return e;
					if (this._bodyBlob) return Promise.resolve(this._bodyBlob);
					if (this._bodyArrayBuffer) return Promise.resolve(new Blob([this._bodyArrayBuffer]));
					if (this._bodyFormData) throw Error("could not read FormData body as blob");
					return Promise.resolve(new Blob([this._bodyText]));
				}), this.arrayBuffer = function() {
					if (this._bodyArrayBuffer) return d(this) || (ArrayBuffer.isView(this._bodyArrayBuffer) ? Promise.resolve(this._bodyArrayBuffer.buffer.slice(this._bodyArrayBuffer.byteOffset, this._bodyArrayBuffer.byteOffset + this._bodyArrayBuffer.byteLength)) : Promise.resolve(this._bodyArrayBuffer));
					if (r.blob) return this.blob().then(p);
					throw Error("could not read as ArrayBuffer");
				}, this.text = function() {
					var e = d(this);
					if (e) return e;
					if (this._bodyBlob) return m(this._bodyBlob);
					if (this._bodyArrayBuffer) return Promise.resolve(h(this._bodyArrayBuffer));
					if (this._bodyFormData) throw Error("could not read FormData body as text");
					return Promise.resolve(this._bodyText);
				}, r.formData && (this.formData = function() {
					return this.text().then(x);
				}), this.json = function() {
					return this.text().then(JSON.parse);
				}, this;
			}
			var v = [
				"CONNECT",
				"DELETE",
				"GET",
				"HEAD",
				"OPTIONS",
				"PATCH",
				"POST",
				"PUT",
				"TRACE"
			];
			function y(e) {
				var t = e.toUpperCase();
				return v.indexOf(t) > -1 ? t : e;
			}
			function b(e, t) {
				if (!(this instanceof b)) throw TypeError("Please use the \"new\" operator, this DOM object constructor cannot be called as a function.");
				t = t || {};
				var r = t.body;
				if (e instanceof b) {
					if (e.bodyUsed) throw TypeError("Already read");
					this.url = e.url, this.credentials = e.credentials, t.headers || (this.headers = new u(e.headers)), this.method = e.method, this.mode = e.mode, this.signal = e.signal, !r && e._bodyInit != null && (r = e._bodyInit, e.bodyUsed = !0);
				} else this.url = String(e);
				if (this.credentials = t.credentials || this.credentials || "same-origin", (t.headers || !this.headers) && (this.headers = new u(t.headers)), this.method = y(t.method || this.method || "GET"), this.mode = t.mode || this.mode || null, this.signal = t.signal || this.signal || function() {
					if ("AbortController" in n) return new AbortController().signal;
				}(), this.referrer = null, (this.method === "GET" || this.method === "HEAD") && r) throw TypeError("Body not allowed for GET or HEAD requests");
				if (this._initBody(r), (this.method === "GET" || this.method === "HEAD") && (t.cache === "no-store" || t.cache === "no-cache")) {
					var i = /([?&])_=[^&]*/;
					if (i.test(this.url)) this.url = this.url.replace(i, "$1_=" + (/* @__PURE__ */ new Date()).getTime());
					else {
						var a = /\?/;
						this.url += (a.test(this.url) ? "&" : "?") + "_=" + (/* @__PURE__ */ new Date()).getTime();
					}
				}
			}
			b.prototype.clone = function() {
				return new b(this, { body: this._bodyInit });
			};
			function x(e) {
				var t = new FormData();
				return e.trim().split("&").forEach(function(e) {
					if (e) {
						var n = e.split("="), r = n.shift().replace(/\+/g, " "), i = n.join("=").replace(/\+/g, " ");
						t.append(decodeURIComponent(r), decodeURIComponent(i));
					}
				}), t;
			}
			function S(e) {
				var t = new u();
				return e.replace(/\r?\n[\t ]+/g, " ").split("\r").map(function(e) {
					return e.indexOf("\n") === 0 ? e.substr(1, e.length) : e;
				}).forEach(function(e) {
					var n = e.split(":"), r = n.shift().trim();
					if (r) {
						var i = n.join(":").trim();
						try {
							t.append(r, i);
						} catch (e) {
							console.warn("Response " + e.message);
						}
					}
				}), t;
			}
			_.call(b.prototype);
			function C(e, t) {
				if (!(this instanceof C)) throw TypeError("Please use the \"new\" operator, this DOM object constructor cannot be called as a function.");
				if (t || (t = {}), this.type = "default", this.status = t.status === void 0 ? 200 : t.status, this.status < 200 || this.status > 599) throw RangeError("Failed to construct 'Response': The status provided (0) is outside the range [200, 599].");
				this.ok = this.status >= 200 && this.status < 300, this.statusText = t.statusText === void 0 ? "" : "" + t.statusText, this.headers = new u(t.headers), this.url = t.url || "", this._initBody(e);
			}
			_.call(C.prototype), C.prototype.clone = function() {
				return new C(this._bodyInit, {
					status: this.status,
					statusText: this.statusText,
					headers: new u(this.headers),
					url: this.url
				});
			}, C.error = function() {
				var e = new C(null, {
					status: 200,
					statusText: ""
				});
				return e.ok = !1, e.status = 0, e.type = "error", e;
			};
			var w = [
				301,
				302,
				303,
				307,
				308
			];
			C.redirect = function(e, t) {
				if (w.indexOf(t) === -1) throw RangeError("Invalid status code");
				return new C(null, {
					status: t,
					headers: { location: e }
				});
			}, t.DOMException = n.DOMException;
			try {
				new t.DOMException();
			} catch {
				t.DOMException = function(e, t) {
					this.message = e, this.name = t;
					var n = Error(e);
					this.stack = n.stack;
				}, t.DOMException.prototype = Object.create(Error.prototype), t.DOMException.prototype.constructor = t.DOMException;
			}
			function T(e, i) {
				return new Promise(function(a, o) {
					var l = new b(e, i);
					if (l.signal && l.signal.aborted) return o(new t.DOMException("Aborted", "AbortError"));
					var d = new XMLHttpRequest();
					function f() {
						d.abort();
					}
					d.onload = function() {
						var e = {
							statusText: d.statusText,
							headers: S(d.getAllResponseHeaders() || "")
						};
						e.status = l.url.indexOf("file://") === 0 && (d.status < 200 || d.status > 599) ? 200 : d.status, e.url = "responseURL" in d ? d.responseURL : e.headers.get("X-Request-URL");
						var t = "response" in d ? d.response : d.responseText;
						setTimeout(function() {
							a(new C(t, e));
						}, 0);
					}, d.onerror = function() {
						setTimeout(function() {
							o(/* @__PURE__ */ TypeError("Network request failed"));
						}, 0);
					}, d.ontimeout = function() {
						setTimeout(function() {
							o(/* @__PURE__ */ TypeError("Network request timed out"));
						}, 0);
					}, d.onabort = function() {
						setTimeout(function() {
							o(new t.DOMException("Aborted", "AbortError"));
						}, 0);
					};
					function p(e) {
						try {
							return e === "" && n.location.href ? n.location.href : e;
						} catch {
							return e;
						}
					}
					if (d.open(l.method, p(l.url), !0), l.credentials === "include" ? d.withCredentials = !0 : l.credentials === "omit" && (d.withCredentials = !1), "responseType" in d && (r.blob ? d.responseType = "blob" : r.arrayBuffer && (d.responseType = "arraybuffer")), i && typeof i.headers == "object" && !(i.headers instanceof u || n.Headers && i.headers instanceof n.Headers)) {
						var m = [];
						Object.getOwnPropertyNames(i.headers).forEach(function(e) {
							m.push(s(e)), d.setRequestHeader(e, c(i.headers[e]));
						}), l.headers.forEach(function(e, t) {
							m.indexOf(t) === -1 && d.setRequestHeader(t, e);
						});
					} else l.headers.forEach(function(e, t) {
						d.setRequestHeader(t, e);
					});
					l.signal && (l.signal.addEventListener("abort", f), d.onreadystatechange = function() {
						d.readyState === 4 && l.signal.removeEventListener("abort", f);
					}), d.send(l._bodyInit === void 0 ? null : l._bodyInit);
				});
			}
			return T.polyfill = !0, n.fetch || (n.fetch = T, n.Headers = u, n.Request = b, n.Response = C), t.Headers = u, t.Request = b, t.Response = C, t.fetch = T, Object.defineProperty(t, "__esModule", { value: !0 }), t;
		})({});
	})(r), r.fetch.ponyfill = !0, delete r.fetch.polyfill;
	var i = n.fetch ? n : r;
	e = i.fetch, e.default = i.fetch, e.fetch = i.fetch, e.Headers = i.Headers, e.Request = i.Request, e.Response = i.Response, t.exports = e;
})))()), s9 = Object.defineProperty, c9 = Object.defineProperties, l9 = Object.getOwnPropertyDescriptors, u9 = Object.getOwnPropertySymbols, d9 = Object.prototype.hasOwnProperty, f9 = Object.prototype.propertyIsEnumerable, p9 = (e, t, n) => t in e ? s9(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, m9 = (e, t) => {
	for (var n in t || (t = {})) d9.call(t, n) && p9(e, n, t[n]);
	if (u9) for (var n of u9(t)) f9.call(t, n) && p9(e, n, t[n]);
	return e;
}, h9 = (e, t) => c9(e, l9(t)), g9 = {
	headers: {
		Accept: "application/json",
		"Content-Type": "application/json"
	},
	method: "POST"
}, _9 = 10, v9 = class {
	constructor(e, t = !1) {
		if (this.url = e, this.disableProviderPing = t, this.events = new Cn.EventEmitter(), this.isAvailable = !1, this.registering = !1, !r6(e)) throw Error(`Provided URL is not compatible with HTTP connection: ${e}`);
		this.url = e, this.disableProviderPing = t;
	}
	get connected() {
		return this.isAvailable;
	}
	get connecting() {
		return this.registering;
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	async open(e = this.url) {
		await this.register(e);
	}
	async close() {
		if (!this.isAvailable) throw Error("Connection already closed");
		this.onClose();
	}
	async send(e) {
		this.isAvailable || await this.register();
		try {
			let t = ar(e), n = await (await (0, o9.default)(this.url, h9(m9({}, g9), { body: t }))).json();
			this.onPayload({ data: n });
		} catch (t) {
			this.onError(e.id, t);
		}
	}
	async register(e = this.url) {
		if (!r6(e)) throw Error(`Provided URL is not compatible with HTTP connection: ${e}`);
		if (this.registering) {
			let e = this.events.getMaxListeners();
			return (this.events.listenerCount("register_error") >= e || this.events.listenerCount("open") >= e) && this.events.setMaxListeners(e + 1), new Promise((e, t) => {
				this.events.once("register_error", (e) => {
					this.resetMaxListeners(), t(e);
				}), this.events.once("open", () => {
					if (this.resetMaxListeners(), typeof this.isAvailable > "u") return t(/* @__PURE__ */ Error("HTTP connection is missing or invalid"));
					e();
				});
			});
		}
		this.url = e, this.registering = !0;
		try {
			if (!this.disableProviderPing) {
				let t = ar({
					id: 1,
					jsonrpc: "2.0",
					method: "test",
					params: []
				});
				await (0, o9.default)(e, h9(m9({}, g9), { body: t }));
			}
			this.onOpen();
		} catch (e) {
			let t = this.parseError(e);
			throw this.events.emit("register_error", t), this.onClose(), t;
		}
	}
	onOpen() {
		this.isAvailable = !0, this.registering = !1, this.events.emit("open");
	}
	onClose() {
		this.isAvailable = !1, this.registering = !1, this.events.emit("close");
	}
	onPayload(e) {
		if (typeof e.data > "u") return;
		let t = typeof e.data == "string" ? ir(e.data) : e.data;
		this.events.emit("payload", t);
	}
	onError(e, t) {
		let n = this.parseError(t), r = H3(e, n.message || n.toString());
		this.events.emit("payload", r);
	}
	parseError(e, t = this.url) {
		return j3(e, t, "HTTP");
	}
	resetMaxListeners() {
		this.events.getMaxListeners() > _9 && this.events.setMaxListeners(_9);
	}
};
// node_modules/@walletconnect/universal-provider/dist/index.js
function y9(e) {
	return Number.isSafeInteger(e) && e >= 0;
}
function b9(e) {
	return e != null && typeof e != "function" && y9(e.length);
}
function x9(e) {
	return e === "__proto__";
}
function S9(e) {
	return e == null || typeof e != "object" && typeof e != "function";
}
function C9(e) {
	return Object.getOwnPropertySymbols(e).filter((t) => Object.prototype.propertyIsEnumerable.call(e, t));
}
function w9(e) {
	return e == null ? e === void 0 ? "[object Undefined]" : "[object Null]" : Object.prototype.toString.call(e);
}
var T9 = "[object RegExp]", E9 = "[object String]", D9 = "[object Number]", O9 = "[object Boolean]", k9 = "[object Arguments]", A9 = "[object Symbol]", j9 = "[object Date]", M9 = "[object Map]", N9 = "[object Set]", P9 = "[object Array]", F9 = "[object ArrayBuffer]", I9 = "[object Object]", L9 = "[object DataView]", R9 = "[object Uint8Array]", z9 = "[object Uint8ClampedArray]", B9 = "[object Uint16Array]", V9 = "[object Uint32Array]", H9 = "[object Int8Array]", U9 = "[object Int16Array]", W9 = "[object Int32Array]", G9 = "[object Float32Array]", K9 = "[object Float64Array]";
function q9(e) {
	return ArrayBuffer.isView(e) && !(e instanceof DataView);
}
function J9(e, t) {
	return Y9(e, void 0, e, /* @__PURE__ */ new Map(), t);
}
function Y9(e, t, n, r = /* @__PURE__ */ new Map(), i = void 0) {
	let a = i?.(e, t, n, r);
	if (a !== void 0) return a;
	if (S9(e)) return e;
	if (r.has(e)) return r.get(e);
	if (Array.isArray(e)) {
		let t = Array(e.length);
		r.set(e, t);
		for (let a = 0; a < e.length; a++) t[a] = Y9(e[a], a, n, r, i);
		return Object.hasOwn(e, "index") && (t.index = e.index), Object.hasOwn(e, "input") && (t.input = e.input), t;
	}
	if (e instanceof Date) return new Date(e.getTime());
	if (e instanceof RegExp) {
		let t = new RegExp(e.source, e.flags);
		return t.lastIndex = e.lastIndex, t;
	}
	if (e instanceof Map) {
		let t = /* @__PURE__ */ new Map();
		r.set(e, t);
		for (let [a, o] of e) t.set(a, Y9(o, a, n, r, i));
		return t;
	}
	if (e instanceof Set) {
		let t = /* @__PURE__ */ new Set();
		r.set(e, t);
		for (let a of e) t.add(Y9(a, void 0, n, r, i));
		return t;
	}
	if (typeof Buffer < "u" && Buffer.isBuffer(e)) return e.subarray();
	if (q9(e)) {
		let t = new (Object.getPrototypeOf(e)).constructor(e.length);
		r.set(e, t);
		for (let a = 0; a < e.length; a++) t[a] = Y9(e[a], a, n, r, i);
		return t;
	}
	if (e instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && e instanceof SharedArrayBuffer) return e.slice(0);
	if (e instanceof DataView) {
		let t = new DataView(e.buffer.slice(0), e.byteOffset, e.byteLength);
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (typeof File < "u" && e instanceof File) {
		let t = new File([e], e.name, { type: e.type });
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (typeof Blob < "u" && e instanceof Blob) {
		let t = new Blob([e], { type: e.type });
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (e instanceof Error) {
		let t = new e.constructor();
		return r.set(e, t), t.message = e.message, t.name = e.name, t.stack = e.stack, t.cause = e.cause, X9(t, e, n, r, i), t;
	}
	if (e instanceof Boolean) {
		let t = new Boolean(e.valueOf());
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (e instanceof Number) {
		let t = new Number(e.valueOf());
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (e instanceof String) {
		let t = new String(e.valueOf());
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	if (typeof e == "object" && Z9(e)) {
		let t = Object.create(Object.getPrototypeOf(e));
		return r.set(e, t), X9(t, e, n, r, i), t;
	}
	return e;
}
function X9(e, t, n = e, r, i) {
	let a = [...Object.keys(t), ...C9(t)];
	for (let o = 0; o < a.length; o++) {
		let s = a[o], c = Object.getOwnPropertyDescriptor(e, s);
		(c == null || c.writable) && (e[s] = Y9(t[s], s, n, r, i));
	}
}
function Z9(e) {
	switch (w9(e)) {
		case k9:
		case P9:
		case F9:
		case L9:
		case O9:
		case j9:
		case G9:
		case K9:
		case H9:
		case U9:
		case W9:
		case M9:
		case D9:
		case I9:
		case T9:
		case N9:
		case E9:
		case A9:
		case R9:
		case z9:
		case B9:
		case V9: return !0;
		default: return !1;
	}
}
function Q9(e, t) {
	return J9(e, (n, r, i, a) => {
		let o = t?.(n, r, i, a);
		if (o !== void 0) return o;
		if (typeof e == "object") {
			if (w9(e) === I9 && typeof e.constructor != "function") {
				let t = {};
				return a.set(e, t), X9(t, e, i, a), t;
			}
			switch (Object.prototype.toString.call(e)) {
				case D9:
				case E9:
				case O9: {
					let t = new e.constructor(e?.valueOf());
					return X9(t, e), t;
				}
				case k9: {
					let t = {};
					return X9(t, e), t.length = e.length, t[Symbol.iterator] = e[Symbol.iterator], t;
				}
				default: return;
			}
		}
	});
}
function $9(e) {
	return Q9(e);
}
function eS(e) {
	return typeof e == "object" && !!e && w9(e) === "[object Arguments]";
}
function tS(e) {
	return typeof e == "object" && !!e;
}
function nS(e) {
	return tS(e) && b9(e);
}
function rS() {}
function iS(e) {
	return q9(e);
}
function aS(e) {
	if (typeof e != "object" || !e) return !1;
	if (Object.getPrototypeOf(e) === null) return !0;
	if (Object.prototype.toString.call(e) !== "[object Object]") {
		let t = e[Symbol.toStringTag];
		return t == null || !Object.getOwnPropertyDescriptor(e, Symbol.toStringTag)?.writable ? !1 : e.toString() === `[object ${t}]`;
	}
	let t = e;
	for (; Object.getPrototypeOf(t) !== null;) t = Object.getPrototypeOf(t);
	return Object.getPrototypeOf(e) === t;
}
function oS(e) {
	if (S9(e)) return e;
	if (Array.isArray(e) || q9(e) || e instanceof ArrayBuffer || typeof SharedArrayBuffer < "u" && e instanceof SharedArrayBuffer) return e.slice(0);
	let t = Object.getPrototypeOf(e);
	if (t == null) return Object.assign(Object.create(t), e);
	let n = t.constructor;
	if (e instanceof Date || e instanceof Map || e instanceof Set) return new n(e);
	if (e instanceof RegExp) {
		let t = new n(e);
		return t.lastIndex = e.lastIndex, t;
	}
	if (e instanceof DataView) return new n(e.buffer.slice(0));
	if (e instanceof Error) {
		let t;
		return t = e instanceof AggregateError ? new n(e.errors, e.message, { cause: e.cause }) : new n(e.message, { cause: e.cause }), t.stack = e.stack, Object.assign(t, e), t;
	}
	if (typeof File < "u" && e instanceof File) return new n([e], e.name, {
		type: e.type,
		lastModified: e.lastModified
	});
	if (typeof e == "object") {
		let n = Object.create(t);
		return Object.assign(n, e);
	}
	return e;
}
function sS(e, ...t) {
	let n = t.slice(0, -1), r = t[t.length - 1], i = e;
	for (let e = 0; e < n.length; e++) {
		let t = n[e];
		i = cS(i, t, r, /* @__PURE__ */ new Map());
	}
	return i;
}
function cS(e, t, n, r) {
	if (S9(e) && (e = Object(e)), typeof t != "object" || !t) return e;
	if (r.has(t)) return oS(r.get(t));
	if (r.set(t, e), Array.isArray(t)) {
		t = t.slice();
		for (let e = 0; e < t.length; e++) t[e] = t[e] ?? void 0;
	}
	let i = [...Object.keys(t), ...C9(t)];
	for (let a = 0; a < i.length; a++) {
		let o = i[a];
		if (x9(o)) continue;
		let s = t[o], c = e[o];
		if (eS(s) && (s = { ...s }), eS(c) && (c = { ...c }), typeof Buffer < "u" && Buffer.isBuffer(s) && (s = $9(s)), Array.isArray(s)) {
			if (Array.isArray(c)) {
				let e = [], t = Reflect.ownKeys(c);
				for (let n = 0; n < t.length; n++) {
					let r = t[n];
					e[r] = c[r];
				}
				c = e;
			} else if (nS(c)) {
				let e = [];
				for (let t = 0; t < c.length; t++) e[t] = c[t];
				c = e;
			} else c = [];
		}
		let l = n(c, s, o, e, t, r);
		l === void 0 ? Array.isArray(s) || tS(c) && tS(s) && (aS(c) || aS(s) || iS(c) || iS(s)) ? e[o] = cS(c, s, n, r) : c == null && aS(s) ? e[o] = cS({}, s, n, r) : c == null && iS(s) ? e[o] = $9(s) : (c === void 0 || s !== void 0) && (e[o] = s) : e[o] = l;
	}
	return e;
}
function lS(e, ...t) {
	return sS(e, ...t, rS);
}
var uS = "error", dS = "wss://relay.walletconnect.org", fS = "wc", pS = "universal_provider", mS = `${fS}@2:${pS}:`, hS = "https://rpc.walletconnect.org/v1/", gS = "generic", _S = `${hS}bundler`, vS = "call_status", yS = 86400, bS = { DEFAULT_CHAIN_CHANGED: "default_chain_changed" }, xS = Object.defineProperty, SS = Object.defineProperties, CS = Object.getOwnPropertyDescriptors, wS = Object.getOwnPropertySymbols, TS = Object.prototype.hasOwnProperty, ES = Object.prototype.propertyIsEnumerable, DS = (e, t, n) => t in e ? xS(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, OS = (e, t) => {
	for (var n in t || (t = {})) TS.call(t, n) && DS(e, n, t[n]);
	if (wS) for (var n of wS(t)) ES.call(t, n) && DS(e, n, t[n]);
	return e;
}, kS = (e, t) => SS(e, CS(t));
function AS(e, t, n) {
	let r = fh(e);
	return t.rpcMap?.[r.reference] || `${hS}?chainId=${r.namespace}:${r.reference}&projectId=${n}`;
}
function jS(e) {
	return e.includes(":") ? e.split(":")[1] : e;
}
function MS(e) {
	return e.map((e) => `${e.split(":")[0]}:${e.split(":")[1]}`);
}
function NS(e, t) {
	let n = Object.keys(t.namespaces).filter((t) => t.includes(e));
	if (!n.length) return [];
	let r = [];
	return n.forEach((e) => {
		let n = t.namespaces[e].accounts;
		r.push(...n);
	}), r;
}
function PS(e) {
	return Object.fromEntries(Object.entries(e).filter(([e, t]) => t?.chains?.length && t?.chains?.length > 0));
}
function FS(e = {}, t = {}) {
	return lS(PS(IS(e)), PS(IS(t)));
}
function IS(e) {
	let t = {};
	if (!p4(e)) return t;
	for (let [n, r] of Object.entries(e)) {
		let e = o4(n) ? [n] : r.chains, i = r.methods || [], a = r.events || [], o = r.rpcMap || {}, s = s4(n);
		t[s] = kS(OS(OS({}, t[s]), r), {
			chains: Qh(e, t[s]?.chains),
			methods: Qh(i, t[s]?.methods),
			events: Qh(a, t[s]?.events)
		}), (p4(o) || p4(t[s]?.rpcMap || {})) && (t[s].rpcMap = OS(OS({}, o), t[s]?.rpcMap));
	}
	return t;
}
function LS(e) {
	return e.includes(":") ? e.split(":")[2] : e;
}
function RS(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) {
		let e = r.methods || [], i = r.events || [], a = r.accounts || [];
		t[n] = {
			chains: o4(n) ? [n] : r.chains ? r.chains : MS(r.accounts),
			methods: e,
			events: i,
			accounts: a
		};
	}
	return t;
}
function zS(e) {
	return typeof e == "number" ? e : e.includes("0x") ? parseInt(e, 16) : (e = e.includes(":") ? e.split(":")[1] : e, isNaN(Number(e)) ? e : Number(e));
}
function BS(e) {
	try {
		let t = JSON.parse(e);
		return typeof t == "object" && !!t && !Array.isArray(t);
	} catch {
		return !1;
	}
}
var VS = {}, HS = (e) => VS[e], US = (e, t) => {
	VS[e] = t;
}, WS = Object.defineProperty, GS = Object.getOwnPropertySymbols, KS = Object.prototype.hasOwnProperty, qS = Object.prototype.propertyIsEnumerable, JS = (e, t, n) => t in e ? WS(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, YS = (e, t) => {
	for (var n in t || (t = {})) KS.call(t, n) && JS(e, n, t[n]);
	if (GS) for (var n of GS(t)) qS.call(t, n) && JS(e, n, t[n]);
	return e;
}, XS = "eip155", ZS = [
	"atomic",
	"flow-control",
	"paymasterService",
	"sessionKeys",
	"auxiliaryFunds"
], QS = (e) => e && e.startsWith("0x") ? BigInt(e).toString(10) : e, $S = (e) => e && e.startsWith("0x") ? e : `0x${BigInt(e).toString(16)}`, eC = (e) => Object.keys(e).filter((e) => ZS.includes(e)).reduce((t, n) => (t[n] = tC(e[n]), t), {}), tC = (e) => typeof e == "string" && BS(e) ? JSON.parse(e) : e, nC = (e, t, n) => {
	let { sessionProperties: r = {}, scopedProperties: i = {} } = e, a = {};
	if (!p4(i) && !p4(r)) return;
	let o = eC(r);
	for (let e of n) {
		let n = QS(e);
		if (!n) continue;
		a[$S(n)] = o;
		let r = i?.[`${XS}:${n}`];
		if (r) {
			let e = r?.[`${XS}:${n}:${t}`];
			a[$S(n)] = YS(YS({}, a[$S(n)]), eC(e || r));
		}
	}
	for (let [e, t] of Object.entries(a)) Object.keys(t).length === 0 && delete a[e];
	return Object.keys(a).length > 0 ? a : void 0;
}, rC = Object.defineProperty, iC = (e, t, n) => t in e ? rC(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, aC = (e, t, n) => iC(e, typeof t == "symbol" ? t : t + "", n), oC, sC = class e {
	constructor(e) {
		aC(this, "storage"), this.storage = e;
	}
	async getItem(e) {
		return await this.storage.getItem(e);
	}
	async setItem(e, t) {
		return await this.storage.setItem(e, t);
	}
	async removeItem(e) {
		return await this.storage.removeItem(e);
	}
	static getStorage(t) {
		return oC || (oC = new e(t)), oC;
	}
}, cC = Object.defineProperty, lC = Object.defineProperties, uC = Object.getOwnPropertyDescriptors, dC = Object.getOwnPropertySymbols, fC = Object.prototype.hasOwnProperty, pC = Object.prototype.propertyIsEnumerable, mC = (e, t, n) => t in e ? cC(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, hC = (e, t) => {
	for (var n in t || (t = {})) fC.call(t, n) && mC(e, n, t[n]);
	if (dC) for (var n of dC(t)) pC.call(t, n) && mC(e, n, t[n]);
	return e;
}, gC = (e, t) => lC(e, uC(t));
async function _C(e, t) {
	let n = fh(e.result.capabilities.caip345.caip2), r = e.result.capabilities.caip345.transactionHashes, i = await Promise.allSettled(r.map((e) => vC(n.reference, e, t))), a = i.filter((e) => e.status === "fulfilled").map((e) => e.value).filter((e) => e);
	i.filter((e) => e.status === "rejected").forEach((e) => console.warn("Failed to fetch transaction receipt:", e.reason));
	let o = !a.length || a.some((e) => !e), s = a.every((e) => e?.status === "0x1"), c = a.every((e) => e?.status === "0x0"), l = a.some((e) => e?.status === "0x0"), u;
	return o ? u = 100 : s ? u = 200 : c ? u = 500 : l && (u = 600), {
		id: e.result.id,
		version: e.request.version,
		atomic: e.request.atomicRequired,
		chainId: e.request.chainId,
		capabilities: e.result.capabilities,
		receipts: a,
		status: u
	};
}
async function vC(e, t, n) {
	return await n(parseInt(e)).request(B3("eth_getTransactionReceipt", [t]));
}
async function yC({ sendCalls: e, storage: t }) {
	let n = await t.getItem(vS);
	await t.setItem(vS, gC(hC({}, n), { [e.result.id]: {
		request: e.request,
		result: e.result,
		expiry: Xh(yS)
	} }));
}
async function bC({ resultId: e, storage: t }) {
	let n = await t.getItem(vS);
	if (n) {
		delete n[e], await t.setItem(vS, n);
		for (let e in n) Zh(n[e].expiry) && delete n[e];
		await t.setItem(vS, n);
	}
}
async function xC({ resultId: e, storage: t }) {
	let n = (await t.getItem(vS))?.[e];
	if (n && !Zh(n.expiry)) return n;
	await bC({
		resultId: e,
		storage: t
	});
}
var SC = Object.defineProperty, CC = Object.defineProperties, wC = Object.getOwnPropertyDescriptors, TC = Object.getOwnPropertySymbols, EC = Object.prototype.hasOwnProperty, DC = Object.prototype.propertyIsEnumerable, OC = (e, t, n) => t in e ? SC(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, kC = (e, t) => {
	for (var n in t || (t = {})) EC.call(t, n) && OC(e, n, t[n]);
	if (TC) for (var n of TC(t)) DC.call(t, n) && OC(e, n, t[n]);
	return e;
}, AC = (e, t) => CC(e, wC(t)), jC = (e, t, n) => OC(e, typeof t == "symbol" ? t : t + "", n), MC = class {
	constructor(e) {
		jC(this, "name", "eip155"), jC(this, "client"), jC(this, "chainId"), jC(this, "namespace"), jC(this, "httpProviders"), jC(this, "events"), jC(this, "storage"), this.namespace = e.namespace, this.events = HS("events"), this.client = HS("client"), this.httpProviders = this.createHttpProviders(), this.chainId = parseInt(this.getDefaultChain()), this.storage = sC.getStorage(this.client.core.storage);
	}
	async request(e) {
		switch (e.request.method) {
			case "eth_requestAccounts":
			case "eth_accounts": return this.getAccounts();
			case "wallet_switchEthereumChain": return await this.handleSwitchChain(e);
			case "eth_chainId": return parseInt(this.getDefaultChain());
			case "wallet_getCapabilities": return await this.getCapabilities(e);
			case "wallet_getCallsStatus": return await this.getCallStatus(e);
			case "wallet_sendCalls": return await this.sendCalls(e);
		}
		return this.namespace.methods.includes(e.request.method) ? await this.client.request(e) : this.getHttpProvider().request(e.request);
	}
	updateNamespace(e) {
		this.namespace = Object.assign(this.namespace, e);
	}
	setDefaultChain(e, t) {
		this.httpProviders[e] || this.setHttpProvider(parseInt(e), t);
		let n = this.chainId;
		this.chainId = parseInt(e), this.events.emit(bS.DEFAULT_CHAIN_CHANGED, {
			currentCaipChainId: `${this.name}:${e}`,
			previousCaipChainId: `${this.name}:${n}`
		});
	}
	requestAccounts() {
		return this.getAccounts();
	}
	getDefaultChain() {
		if (this.chainId) return this.chainId.toString();
		if (this.namespace.defaultChain) return this.namespace.defaultChain;
		let e = this.namespace.chains[0];
		if (!e) throw Error("ChainId not found");
		return e.split(":")[1];
	}
	createHttpProvider(e, t) {
		let n = t || AS(`${this.name}:${e}`, this.namespace, this.client.core.projectId);
		if (!n) throw Error(`No RPC url provided for chainId: ${e}`);
		return new p6(new v9(n, HS("disableProviderPing")));
	}
	setHttpProvider(e, t) {
		let n = this.createHttpProvider(e, t);
		n && (this.httpProviders[e] = n);
	}
	createHttpProviders() {
		let e = {};
		return this.namespace.chains.forEach((t) => {
			let n = parseInt(jS(t));
			e[n] = this.createHttpProvider(n, this.namespace.rpcMap?.[t]);
		}), e;
	}
	getAccounts() {
		let e = this.namespace.accounts;
		return e ? [...new Set(e.filter((e) => e.split(":")[1] === this.chainId.toString()).map((e) => e.split(":")[2]))] : [];
	}
	getHttpProvider(e) {
		let t = e || this.chainId;
		return this.httpProviders[t] || (this.httpProviders = AC(kC({}, this.httpProviders), { [t]: this.createHttpProvider(t) }), this.httpProviders[t]);
	}
	async handleSwitchChain(e) {
		let t = e.request.params ? e.request.params[0]?.chainId : "0x0";
		t = t.startsWith("0x") ? t : `0x${t}`;
		let n = parseInt(t, 16);
		if (this.isChainApproved(n)) this.setDefaultChain(`${n}`);
		else if (this.namespace.methods.includes("wallet_switchEthereumChain")) await this.client.request({
			topic: e.topic,
			request: {
				method: e.request.method,
				params: [{ chainId: t }]
			},
			chainId: this.namespace.chains?.[0]
		}), this.setDefaultChain(`${n}`);
		else throw Error(`Failed to switch to chain 'eip155:${n}'. The chain is not approved or the wallet does not support 'wallet_switchEthereumChain' method.`);
		return null;
	}
	isChainApproved(e) {
		return this.namespace.chains.includes(`${this.name}:${e}`);
	}
	async getCapabilities(e) {
		let t = e.request?.params?.[0], n = e.request?.params?.[1] || [];
		if (!t) throw Error("Missing address parameter in `wallet_getCapabilities` request");
		let r = this.client.session.get(e.topic), i = r?.sessionProperties?.capabilities || {}, a = `${t}${n.length > 0 ? n.join(",") : `0x${this.chainId.toString(16)}`}`, o = i?.[a];
		if (o) return o;
		let s;
		try {
			s = nC(r, t, n);
		} catch (e) {
			console.warn("Failed to extract capabilities from session", e);
		}
		if (s) return s;
		let c = await this.client.request(e);
		try {
			await this.client.session.update(e.topic, { sessionProperties: AC(kC({}, r.sessionProperties || {}), { capabilities: AC(kC({}, i || {}), { [a]: c }) }) });
		} catch (e) {
			console.warn("Failed to update session with capabilities", e);
		}
		return c;
	}
	async getCallStatus(e) {
		let t = this.client.session.get(e.topic), n = t.sessionProperties?.bundler_name;
		if (n) {
			let t = this.getBundlerUrl(e.chainId, n);
			try {
				return await this.getUserOperationReceipt(t, e);
			} catch (e) {
				console.warn("Failed to fetch call status from bundler", e, t);
			}
		}
		let r = t.sessionProperties?.bundler_url;
		if (r) try {
			return await this.getUserOperationReceipt(r, e);
		} catch (e) {
			console.warn("Failed to fetch call status from custom bundler", e, r);
		}
		let i = await xC({
			resultId: e.request.params?.[0],
			storage: this.storage
		});
		if (i) try {
			return await _C(i, this.getHttpProvider.bind(this));
		} catch (e) {
			console.warn("Failed to fetch call status from stored send calls", e, i);
		}
		if (this.namespace.methods.includes(e.request.method)) return await this.client.request(e);
		throw Error("Fetching call status not approved by the wallet.");
	}
	async getUserOperationReceipt(e, t) {
		let n = new URL(e), r = await fetch(n, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(B3("eth_getUserOperationReceipt", [t.request.params?.[0]]))
		});
		if (!r.ok) throw Error(`Failed to fetch user operation receipt - ${r.status}`);
		return await r.json();
	}
	getBundlerUrl(e, t) {
		return `${_S}?projectId=${this.client.core.projectId}&chainId=${e}&bundler=${t}`;
	}
	async sendCalls(e) {
		let t = await this.client.request(e), n = e.request.params?.[0], r = t?.id, i = t?.capabilities || {}, a = i?.caip345?.caip2, o = i?.caip345?.transactionHashes;
		return r && a && o != null && o.length && await yC({
			sendCalls: {
				request: n,
				result: t
			},
			storage: this.storage
		}), t;
	}
}, NC = Object.defineProperty, PC = (e, t, n) => t in e ? NC(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, FC = (e, t, n) => PC(e, typeof t == "symbol" ? t : t + "", n), IC = class {
	constructor(e) {
		FC(this, "name", gS), FC(this, "client"), FC(this, "httpProviders"), FC(this, "events"), FC(this, "namespace"), FC(this, "chainId"), this.namespace = e.namespace, this.events = HS("events"), this.client = HS("client"), this.chainId = this.getDefaultChain(), this.name = this.getNamespaceName(), this.httpProviders = this.createHttpProviders();
	}
	updateNamespace(e) {
		this.namespace.chains = [...new Set((this.namespace.chains || []).concat(e.chains || []))], this.namespace.accounts = [...new Set((this.namespace.accounts || []).concat(e.accounts || []))], this.namespace.methods = [...new Set((this.namespace.methods || []).concat(e.methods || []))], this.namespace.events = [...new Set((this.namespace.events || []).concat(e.events || []))], this.httpProviders = this.createHttpProviders();
	}
	requestAccounts() {
		return this.getAccounts();
	}
	request(e) {
		return this.namespace.methods.includes(e.request.method) ? this.client.request(e) : this.getHttpProvider(e.chainId).request(e.request);
	}
	setDefaultChain(e, t) {
		this.httpProviders[e] || this.setHttpProvider(e, t);
		let n = this.chainId;
		this.chainId = e, this.events.emit(bS.DEFAULT_CHAIN_CHANGED, {
			currentCaipChainId: `${this.name}:${e}`,
			previousCaipChainId: `${this.name}:${n}`
		});
	}
	getDefaultChain() {
		if (this.chainId) return this.chainId;
		if (this.namespace.defaultChain) return this.namespace.defaultChain;
		let e = this.namespace.chains[0];
		if (!e) throw Error("ChainId not found");
		return e.split(":")[1];
	}
	getNamespaceName() {
		let e = this.namespace.chains[0];
		if (!e) throw Error("ChainId not found");
		return fh(e).namespace;
	}
	getAccounts() {
		let e = this.namespace.accounts;
		return e ? [...new Set(e.filter((e) => e.split(":")[1] === this.chainId.toString()).map((e) => e.split(":")[2]))] : [];
	}
	createHttpProviders() {
		var e;
		let t = {};
		return (e = this.namespace?.accounts) == null || e.forEach((e) => {
			let n = fh(e), r = this.namespace?.rpcMap?.[`${n.namespace}:${n.reference}`];
			t[n.reference] = this.createHttpProvider(e, r);
		}), t;
	}
	getHttpProvider(e) {
		let t = fh(e).reference, n = this.httpProviders[t];
		if (typeof n > "u") throw Error(`JSON-RPC provider for ${e} not found`);
		return n;
	}
	setHttpProvider(e, t) {
		let n = this.createHttpProvider(e, t);
		n && (this.httpProviders[e] = n);
	}
	createHttpProvider(e, t) {
		let n = t || AS(e, this.namespace, this.client.core.projectId);
		if (!n) throw Error(`No RPC url provided for chainId: ${e}`);
		return new p6(new v9(n, HS("disableProviderPing")));
	}
}, LC = Object.defineProperty, RC = Object.defineProperties, zC = Object.getOwnPropertyDescriptors, BC = Object.getOwnPropertySymbols, VC = Object.prototype.hasOwnProperty, HC = Object.prototype.propertyIsEnumerable, UC = (e, t, n) => t in e ? LC(e, t, {
	enumerable: !0,
	configurable: !0,
	writable: !0,
	value: n
}) : e[t] = n, WC = (e, t) => {
	for (var n in t || (t = {})) VC.call(t, n) && UC(e, n, t[n]);
	if (BC) for (var n of BC(t)) HC.call(t, n) && UC(e, n, t[n]);
	return e;
}, GC = (e, t) => RC(e, zC(t)), KC = (e, t, n) => UC(e, typeof t == "symbol" ? t : t + "", n), qC = class e {
	constructor(e) {
		KC(this, "client"), KC(this, "namespaces"), KC(this, "optionalNamespaces"), KC(this, "sessionProperties"), KC(this, "scopedProperties"), KC(this, "events", new Cn.default()), KC(this, "rpcProviders", {}), KC(this, "session"), KC(this, "providerOpts"), KC(this, "logger"), KC(this, "uri"), KC(this, "disableProviderPing", !1), KC(this, "connectParams"), this.providerOpts = e, this.logger = m3({
			logger: e.logger ?? uS,
			name: this.providerOpts.name ?? pS
		}), this.disableProviderPing = e?.disableProviderPing || !1;
	}
	static async init(t) {
		let n = new e(t);
		return await n.initialize(), n;
	}
	async request(e, t, n) {
		let [r, i] = this.validateChain(t);
		if (!this.session) throw Error("Please call connect() before request()");
		return await this.getProvider(r).request({
			request: WC({}, e),
			chainId: `${r}:${i}`,
			topic: this.session.topic,
			expiry: n
		});
	}
	sendAsync(e, t, n, r) {
		let i = (/* @__PURE__ */ new Date()).getTime();
		this.request(e, n, r).then((e) => t(null, V3(i, e))).catch((e) => t(e, void 0));
	}
	async enable() {
		if (!this.client) throw Error("Sign Client not initialized");
		return this.session || await this.connect({
			namespaces: this.namespaces,
			optionalNamespaces: this.optionalNamespaces,
			sessionProperties: this.sessionProperties,
			scopedProperties: this.scopedProperties
		}), await this.requestAccounts();
	}
	async disconnect() {
		if (!this.session) throw Error("Please call connect() before enable()");
		await this.client.disconnect({
			topic: this.session?.topic,
			reason: H("USER_DISCONNECTED")
		}), await this.cleanup();
	}
	async connect(e) {
		if (!this.client) throw Error("Sign Client not initialized");
		if (this.connectParams = e, this.setNamespaces(e), this.cleanupPendingPairings(), !e.skipPairing) return await this.pair(e.pairingTopic);
	}
	async authenticate(e, t) {
		if (!this.client) throw Error("Sign Client not initialized");
		this.setNamespaces(e), await this.cleanupPendingPairings();
		let { uri: n, response: r } = await this.client.authenticate(e, t);
		n && (this.uri = n, this.events.emit("display_uri", n));
		let i = await r();
		if (this.session = i.session, this.session) {
			let e = RS(this.session.namespaces);
			this.namespaces = FS(this.namespaces, e), await this.persist("namespaces", this.namespaces), this.onConnect();
		}
		return i;
	}
	on(e, t) {
		this.events.on(e, t);
	}
	once(e, t) {
		this.events.once(e, t);
	}
	removeListener(e, t) {
		this.events.removeListener(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	get isWalletConnect() {
		return !0;
	}
	async pair(e) {
		let { uri: t, approval: n } = await this.client.connect({
			pairingTopic: e,
			requiredNamespaces: this.namespaces,
			optionalNamespaces: this.optionalNamespaces,
			sessionProperties: this.sessionProperties,
			scopedProperties: this.scopedProperties,
			authentication: this.connectParams?.authentication,
			walletPay: this.connectParams?.walletPay
		});
		t && (this.uri = t, this.events.emit("display_uri", t));
		let r = await n();
		this.session = r;
		let i = RS(r.namespaces);
		return this.namespaces = FS(this.namespaces, i), await this.persist("namespaces", this.namespaces), await this.persist("optionalNamespaces", this.optionalNamespaces), this.onConnect(), this.session;
	}
	setDefaultChain(e, t) {
		try {
			if (!this.session) return;
			let [n, r] = this.validateChain(e), i = this.getProvider(n);
			i ? i.setDefaultChain(r, t) : this.session && this.logger.warn(`Provider for namespace '${n}' not found in setDefaultChain`);
		} catch (e) {
			if (!/Please call connect/.test(e.message)) throw e;
		}
	}
	async cleanupPendingPairings(e = {}) {
		try {
			this.logger.info("Cleaning up inactive pairings...");
			let t = this.client.pairing.getAll();
			if (!f4(t)) return;
			for (let n of t) e.deletePairings ? this.client.core.expirer.set(n.topic, 0) : await this.client.core.relayer.subscriber.unsubscribe(n.topic);
			this.logger.info(`Inactive pairings cleared: ${t.length}`);
		} catch (e) {
			this.logger.warn(e, "Failed to cleanup pending pairings");
		}
	}
	abortPairingAttempt() {
		this.logger.warn("abortPairingAttempt is deprecated. This is now a no-op.");
	}
	async checkStorage() {
		this.namespaces = await this.getFromStore("namespaces") || {}, this.optionalNamespaces = await this.getFromStore("optionalNamespaces") || {}, this.session && this.createProviders();
	}
	async initialize() {
		this.logger.trace("Initialized"), await this.createClient(), await this.checkStorage(), this.registerEventListeners();
	}
	async createClient() {
		if (this.client = this.providerOpts.client || await a9.init({
			core: this.providerOpts.core,
			logger: this.providerOpts.logger || uS,
			relayUrl: this.providerOpts.relayUrl || dS,
			projectId: this.providerOpts.projectId,
			metadata: this.providerOpts.metadata,
			storageOptions: this.providerOpts.storageOptions,
			storage: this.providerOpts.storage,
			name: this.providerOpts.name,
			customStoragePrefix: this.providerOpts.customStoragePrefix,
			telemetryEnabled: this.providerOpts.telemetryEnabled
		}), this.providerOpts.session) try {
			this.session = this.client.session.get(this.providerOpts.session.topic);
		} catch (e) {
			throw this.logger.error(e, "Failed to get session"), /* @__PURE__ */ Error(`The provided session: ${this.providerOpts?.session?.topic} doesn't exist in the Sign client`);
		}
		else {
			let e = this.client.session.getAll();
			this.session = e[0];
		}
		this.logger.trace("SignClient Initialized");
	}
	createProviders() {
		if (!this.client) throw Error("Sign Client not initialized");
		if (!this.session) throw Error("Session not initialized. Please call connect() before enable()");
		let e = [...new Set(Object.keys(this.session.namespaces).map((e) => s4(e)))];
		US("client", this.client), US("events", this.events), US("disableProviderPing", this.disableProviderPing), e.forEach((e) => {
			if (!this.session) return;
			let t = NS(e, this.session);
			if (t?.length === 0) return;
			let n = MS(t), r = GC(WC({}, FS(this.namespaces, this.optionalNamespaces)[e]), {
				accounts: t,
				chains: n
			});
			e === "eip155" ? this.rpcProviders[e] = new MC({ namespace: r }) : this.rpcProviders[e] = new IC({ namespace: r });
		});
	}
	registerEventListeners() {
		if (typeof this.client > "u") throw Error("Sign Client is not initialized");
		this.client.on("session_ping", (e) => {
			let { topic: t } = e;
			t === this.session?.topic && this.events.emit("session_ping", e);
		}), this.client.on("session_event", (e) => {
			let { params: t, topic: n } = e;
			if (n !== this.session?.topic) return;
			let { event: r } = t;
			if (r.name === "accountsChanged") {
				let e = r.data;
				e && f4(e) && this.events.emit("accountsChanged", e.map(LS));
			} else if (r.name === "chainChanged") {
				let e = t.chainId, n = t.event.data, r = s4(e), i = zS(e) === zS(n) ? e : `${r}:${zS(n)}`;
				this.onChainChanged({ currentCaipChainId: i });
			} else this.events.emit(r.name, r.data);
			this.events.emit("session_event", e);
		}), this.client.on("session_update", ({ topic: e, params: t }) => {
			if (e !== this.session?.topic) return;
			let { namespaces: n } = t, r = this.client?.session.get(e);
			this.session = GC(WC({}, r), { namespaces: n }), this.onSessionUpdate(), this.events.emit("session_update", {
				topic: e,
				params: t
			});
		}), this.client.on("session_delete", async (e) => {
			e.topic === this.session?.topic && (await this.cleanup(), this.events.emit("session_delete", e), this.events.emit("disconnect", GC(WC({}, H("USER_DISCONNECTED")), { data: e.topic })));
		}), this.on(bS.DEFAULT_CHAIN_CHANGED, (e) => {
			this.onChainChanged(GC(WC({}, e), { internal: !0 }));
		});
	}
	getProvider(e) {
		return this.rpcProviders[e] || this.rpcProviders[gS];
	}
	onSessionUpdate() {
		Object.keys(this.rpcProviders).forEach((e) => {
			this.getProvider(e).updateNamespace(this.session?.namespaces[e]);
		});
	}
	setNamespaces(e) {
		let { namespaces: t = {}, optionalNamespaces: n = {}, sessionProperties: r, scopedProperties: i } = e;
		this.optionalNamespaces = FS(t, n), this.sessionProperties = r, this.scopedProperties = i;
	}
	validateChain(e) {
		let [t, n] = e?.split(":") || ["", ""];
		if (!this.namespaces || !Object.keys(this.namespaces).length) return [t, n];
		if (t && !Object.keys(this.namespaces || {}).map((e) => s4(e)).includes(t)) throw Error(`Namespace '${t}' is not configured. Please call connect() first with namespace config.`);
		if (t && n) return [t, n];
		let r = s4(Object.keys(this.namespaces)[0]);
		return [r, this.rpcProviders[r].getDefaultChain()];
	}
	async requestAccounts() {
		let [e] = this.validateChain();
		return await this.getProvider(e).requestAccounts();
	}
	async onChainChanged({ currentCaipChainId: e, previousCaipChainId: t, internal: n = !1 }) {
		if (!this.namespaces) return;
		let [r, i] = this.validateChain(e);
		if (i) {
			if (this.updateNamespaceChain(r, i), n) this.events.emit("chainChanged", i), this.emitAccountsChangedOnChainChange({
				namespace: r,
				currentCaipChainId: e,
				previousCaipChainId: t
			});
			else {
				let e = this.getProvider(r);
				e ? e.setDefaultChain(i) : this.session && this.logger.warn(`Provider for namespace '${r}' not found during chain change`);
			}
			await this.persist("namespaces", this.namespaces);
		}
	}
	emitAccountsChangedOnChainChange({ namespace: e, currentCaipChainId: t, previousCaipChainId: n }) {
		try {
			if (n === t) return;
			let r = this.session?.namespaces[e]?.accounts;
			if (!r) return;
			let i = r.filter((e) => e.includes(`${t}:`)).map(LS);
			if (!f4(i)) return;
			this.events.emit("accountsChanged", i);
		} catch (e) {
			this.logger.warn(e, "Failed to emit accountsChanged on chain change");
		}
	}
	updateNamespaceChain(e, t) {
		if (!this.namespaces) return;
		let n = this.namespaces[e] ? e : `${e}:${t}`, r = {
			chains: [],
			methods: [],
			events: [],
			defaultChain: t
		};
		this.namespaces[n] ? this.namespaces[n] && (this.namespaces[n].defaultChain = t) : this.namespaces[n] = r;
	}
	onConnect() {
		this.createProviders(), this.events.emit("connect", { session: this.session });
	}
	async cleanup() {
		this.connectParams = void 0, this.namespaces = void 0, this.optionalNamespaces = void 0, this.sessionProperties = void 0, await this.deleteFromStore("namespaces"), await this.deleteFromStore("optionalNamespaces"), await this.deleteFromStore("sessionProperties"), this.session = void 0, this.cleanupPendingPairings({ deletePairings: !0 }), await this.cleanupStorage();
	}
	async persist(e, t) {
		let n = this.session?.topic || "";
		await this.client.core.storage.setItem(`${mS}/${e}${n}`, t);
	}
	async getFromStore(e) {
		let t = this.session?.topic || "";
		return await this.client.core.storage.getItem(`${mS}/${e}${t}`);
	}
	async deleteFromStore(e) {
		let t = this.session?.topic || "";
		await this.client.core.storage.removeItem(`${mS}/${e}${t}`);
	}
	async cleanupStorage() {
		try {
			if (this.client?.session.length > 0) return;
			let e = await this.client.core.storage.getKeys();
			for (let t of e) t.startsWith(mS) && await this.client.core.storage.removeItem(t);
		} catch (e) {
			this.logger.warn(e, "Failed to cleanup storage");
		}
	}
}, JC = null, YC = {
	getSIWX() {
		return s.state.siwx;
	},
	async initializeIfEnabled(e = g.getActiveCaipAddress()) {
		let t = s.state.siwx;
		if (!(t && e)) return;
		let [n, r, i] = e.split(":");
		if (g.checkIfSupportedNetwork(n, `${n}:${r}`)) try {
			if (s.state.remoteFeatures?.emailCapture) {
				let e = g.getAccountData(n)?.user;
				await _.open({
					view: "DataCapture",
					data: { email: e?.email ?? void 0 }
				});
				return;
			}
			if (JC && await JC, (await t.getSessions(`${n}:${r}`, i)).length) return;
			await _.open({ view: "SIWXSignMessage" });
		} catch (e) {
			console.error("SIWXUtil:initializeIfEnabled", e), y.sendEvent({
				type: "track",
				event: "SIWX_AUTH_ERROR",
				properties: this.getSIWXEventProperties(e)
			}), await p._getClient()?.disconnect().catch(console.error), u.reset("Connect"), f.showError("A problem occurred while trying initialize authentication");
		}
	},
	async isAuthenticated(e = g.getActiveCaipAddress()) {
		if (!s.state.siwx || !e) return !0;
		let { chainNamespace: t, chainId: n, address: r } = l.parseCaipAddress(e), i = `${t}:${n}`;
		return (await YC.getSessions({
			address: r,
			caipNetworkId: i
		})).length > 0;
	},
	async requestSignMessage() {
		let e = s.state.siwx, t = c.getPlainAddress(g.getActiveCaipAddress()), n = h();
		if (!e) throw Error("SIWX is not enabled");
		if (!t) throw Error("No ActiveCaipAddress found");
		if (!n) throw Error("No ActiveCaipNetwork or client found");
		try {
			let r = await e.createMessage({
				chainId: n.caipNetworkId,
				accountAddress: t
			}), i = r.toString(), a = "";
			e.signMessage ? a = await e.signMessage({
				message: i,
				chainId: n.caipNetworkId,
				accountAddress: t
			}) : (v.getConnectorId(n.chainNamespace) === m.CONNECTOR_ID.AUTH && u.pushTransactionStack({}), a = await p.signMessage(i) || ""), await e.addSession({
				data: r,
				message: i,
				signature: a
			}), g.setLastConnectedSIWECaipNetwork(n), _.close(), y.sendEvent({
				type: "track",
				event: "SIWX_AUTH_SUCCESS",
				properties: this.getSIWXEventProperties()
			});
		} catch (e) {
			_.state.open && u.state.view !== "ApproveTransaction" || await _.open({ view: "SIWXSignMessage" }), f.showError("Error signing message"), y.sendEvent({
				type: "track",
				event: "SIWX_AUTH_ERROR",
				properties: this.getSIWXEventProperties(e)
			}), console.error("SWIXUtil:requestSignMessage", e);
		}
	},
	async cancelSignMessage() {
		try {
			let e = this.getSIWX();
			if (e?.getRequired?.()) {
				let t = g.getLastConnectedSIWECaipNetwork();
				if (t) {
					let n = await e?.getSessions(t?.caipNetworkId, c.getPlainAddress(g.getActiveCaipAddress()) || "");
					n && n.length > 0 ? await g.switchActiveNetwork(t) : await p.disconnect();
				} else await p.disconnect();
			} else _.close();
			_.close(), y.sendEvent({
				event: "CLICK_CANCEL_SIWX",
				type: "track",
				properties: this.getSIWXEventProperties()
			});
		} catch (e) {
			console.error("SIWXUtil:cancelSignMessage", e);
		}
	},
	async getAllSessions() {
		let e = this.getSIWX(), t = g.getAllRequestedCaipNetworks(), n = [];
		return await Promise.all(t.map(async (t) => {
			let r = await e?.getSessions(t.caipNetworkId, c.getPlainAddress(g.getActiveCaipAddress()) || "");
			r && n.push(...r);
		})), n;
	},
	async getSessions(e) {
		let t = s.state.siwx, n = e?.address;
		if (!n) {
			let e = g.getActiveCaipAddress();
			n = c.getPlainAddress(e);
		}
		let r = e?.caipNetworkId;
		return r || (r = g.getActiveCaipNetwork()?.caipNetworkId), t && n && r ? t.getSessions(r, n) : [];
	},
	async isSIWXCloseDisabled() {
		let e = this.getSIWX();
		if (e) {
			let t = u.state.view === "ApproveTransaction", n = u.state.view === "SIWXSignMessage";
			if (t || n) return e.getRequired?.() && (await this.getSessions()).length === 0;
		}
		return !1;
	},
	async authConnectorAuthenticate({ authConnector: e, chainId: t, socialUri: n, preferredAccountType: r, chainNamespace: i }) {
		let a = YC.getSIWX(), o = h();
		if (!a || !i.includes(m.CHAIN.EVM) || s.state.remoteFeatures?.emailCapture) {
			let i = await e.connect({
				chainId: t,
				socialUri: n,
				preferredAccountType: r
			});
			return {
				address: i.address,
				chainId: i.chainId,
				accounts: i.accounts
			};
		}
		let c = `${i}:${t}`, l = await a.createMessage({
			chainId: c,
			accountAddress: "<<AccountAddress>>"
		}), u = {
			accountAddress: l.accountAddress,
			chainId: l.chainId,
			domain: l.domain,
			uri: l.uri,
			version: l.version,
			nonce: l.nonce,
			notBefore: l.notBefore,
			statement: l.statement,
			resources: l.resources,
			requestId: l.requestId,
			issuedAt: l.issuedAt,
			expirationTime: l.expirationTime,
			serializedMessage: l.toString()
		}, d = await e.connect({
			chainId: t,
			socialUri: n,
			siwxMessage: u,
			preferredAccountType: r
		});
		return u.accountAddress = d.address, u.serializedMessage = d.message || "", d.signature && d.message && await YC.addEmbeddedWalletSession(u, d.message, d.signature), g.setLastConnectedSIWECaipNetwork(o), {
			address: d.address,
			chainId: d.chainId,
			accounts: d.accounts
		};
	},
	async addEmbeddedWalletSession(e, t, n) {
		if (JC) return JC;
		let r = YC.getSIWX();
		return r ? (JC = r.addSession({
			data: e,
			message: t,
			signature: n
		}).finally(() => {
			JC = null;
		}), JC) : Promise.resolve();
	},
	async universalProviderAuthenticate({ universalProvider: e, chains: t, methods: n }) {
		let r = YC.getSIWX(), i = h(), a = new Set(t.map((e) => e.split(":")[0]));
		if (!r || a.size !== 1 || !a.has("eip155")) return !1;
		let o = await r.createMessage({
			chainId: h()?.caipNetworkId || "",
			accountAddress: ""
		}), s = await e.authenticate({
			nonce: o.nonce,
			domain: o.domain,
			uri: o.uri,
			exp: o.expirationTime,
			iat: o.issuedAt,
			nbf: o.notBefore,
			requestId: o.requestId,
			version: o.version,
			resources: o.resources,
			statement: o.statement,
			chainId: o.chainId,
			methods: n,
			chains: [o.chainId, ...t.filter((e) => e !== o.chainId)]
		});
		f.showLoading("Authenticating...", { autoClose: !1 });
		let c = {
			...s.session.peer.metadata,
			name: s.session.peer.metadata.name,
			icon: s.session.peer.metadata.icons?.[0],
			type: "WALLET_CONNECT"
		};
		if (g.setAccountProp("connectedWalletInfo", c, Array.from(a)[0]), s?.auths?.length) {
			let t = s.auths.map((t) => {
				let n = e.client.formatAuthMessage({
					request: t.p,
					iss: t.p.iss
				});
				return {
					data: {
						...t.p,
						accountAddress: t.p.iss.split(":").slice(-1).join(""),
						chainId: t.p.iss.split(":").slice(2, 4).join(":"),
						uri: t.p.aud ?? "",
						version: t.p.version || o.version,
						expirationTime: t.p.exp,
						issuedAt: t.p.iat,
						notBefore: t.p.nbf
					},
					message: n,
					signature: t.s.s,
					cacao: t
				};
			});
			try {
				await r.setSessions(t), i && g.setLastConnectedSIWECaipNetwork(i), y.sendEvent({
					type: "track",
					event: "SIWX_AUTH_SUCCESS",
					properties: YC.getSIWXEventProperties()
				});
			} catch (t) {
				throw console.error("SIWX:universalProviderAuth - failed to set sessions", t), y.sendEvent({
					type: "track",
					event: "SIWX_AUTH_ERROR",
					properties: YC.getSIWXEventProperties(t)
				}), await e.disconnect().catch(console.error), t;
			} finally {
				f.hide();
			}
		}
		return !0;
	},
	getSIWXEventProperties(e) {
		let t = g.state.activeChain;
		if (!t) throw Error("SIWXUtil:getSIWXEventProperties - namespace is required");
		return {
			network: g.state.activeCaipNetwork?.caipNetworkId || "",
			isSmartAccount: d(t) === o.ACCOUNT_TYPES.SMART_ACCOUNT,
			message: e ? c.parseError(e) : void 0
		};
	},
	async clearSessions() {
		let e = this.getSIWX();
		e && await e.setSessions([]);
	}
};
export { lt as a, ot as i, qC as n, nt as r, YC as t };
