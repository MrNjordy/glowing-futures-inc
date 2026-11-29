import { r as e } from "./wallet-Dio7Ijwn.js";
import { $ as t, A as n, B as r, E as i, S as a, T as o, V as s, _ as c, b as l, et as u, f as d, g as f, l as p, m, nt as h, tt as g, v as _, w as v } from "./wallet-CfdE9Pdm.js";
import { Gt as y, Ht as b, It as x, J as S, Jt as C, Kt as w, Lt as T, Mn as E, Mt as ee, Nn as te, On as ne, Qt as re, Vt as ie, Xt as ae, Yt as oe, Zt as se, dn as D, f as ce, fn as le, gn as ue, gt as de, ht as fe, in as pe, jn as me, jt as he, ln as ge, mn as _e, mt as ve, on as ye, qt as be, rn as xe, tn as Se, tt as Ce, vn as we, wn as Te, yn as O } from "./wallet-Beiw2zYJ.js";
import { n as Ee, t as k } from "./wallet-CsVZA0dG.js";
import { t as De } from "./wallet-CLmhUzjI.js";
// node_modules/viem/node_modules/abitype/dist/esm/human-readable/parseAbi.js
function Oe(e) {
	let t = u(e), n = [], r = e.length;
	for (let i = 0; i < r; i++) {
		let r = e[i];
		h(r) || n.push(g(r, t));
	}
	return n;
}
// node_modules/viem/_esm/errors/calls.js
Ee();
var ke = class extends E {
	constructor(e) {
		super(`Call bundle failed with status: ${e.statusCode}`, { name: "BundleFailedError" }), k(this, "result", void 0), this.result = e;
	}
}, Ae = D(0, { size: 32 });
// node_modules/viem/_esm/actions/wallet/getCallsStatus.js
async function je(e, t) {
	async function n(t) {
		if (t.endsWith("5792579257925792579257925792579257925792579257925792579257925792")) {
			let n = we(y(t, -64, -32)), r = y(t, 0, -64).slice(2).match(/.{1,64}/g), i = await Promise.all(r.map((t) => Ae.slice(2) === t ? void 0 : e.request({
				method: "eth_getTransactionReceipt",
				params: [`0x${t}`]
			}, { dedupe: !0 }))), a = i.some((e) => e === null) ? 100 : i.every((e) => e?.status === "0x1") ? 200 : i.every((e) => e?.status === "0x0") ? 500 : 600;
			return {
				atomic: !1,
				chainId: ue(n),
				receipts: i.filter(Boolean),
				status: a,
				version: "2.0.0"
			};
		}
		return e.request({
			method: "wallet_getCallsStatus",
			params: [t]
		});
	}
	let { atomic: r = !1, chainId: i, receipts: a, version: o = "2.0.0", ...s } = await n(t.id), [l, u] = (() => {
		let e = s.status;
		return e >= 100 && e < 200 ? ["pending", e] : e >= 200 && e < 300 ? ["success", e] : e >= 300 && e < 700 ? ["failure", e] : e === "CONFIRMED" ? ["success", 200] : e === "PENDING" ? ["pending", 100] : [void 0, e];
	})();
	return {
		...s,
		atomic: r,
		chainId: i ? ue(i) : void 0,
		receipts: a?.map((e) => ({
			...e,
			blockNumber: _e(e.blockNumber),
			gasUsed: _e(e.gasUsed),
			status: c[e.status]
		})) ?? [],
		statusCode: u,
		status: l,
		version: o
	};
}
// node_modules/viem/_esm/actions/wallet/waitForCallsStatus.js
var Me = /*#__PURE__*/ new WeakMap(), Ne = 0;
function Pe(e) {
	let t = Me.get(e);
	return t === void 0 && (t = ++Ne, Me.set(e, t)), t;
}
async function Fe(e, n) {
	let { id: r, pollingInterval: i = e.pollingInterval, status: o = ({ statusCode: e }) => e === 200 || e >= 300, retryCount: s = 4, retryDelay: c = ({ count: e }) => ~~(1 << e) * 200, timeout: l = 6e4, throwOnFailure: u = !1 } = n, d = x([
		"waitForCallsStatus",
		e.uid,
		r,
		{
			pollingInterval: i,
			retryCount: s,
			retryDelay: typeof n.retryDelay == "function" ? ["function", Pe(n.retryDelay)] : n.retryDelay,
			status: n.status ? Pe(n.status) : void 0,
			throwOnFailure: u
		}
	]), { promise: f, resolve: p, reject: m } = ce(), h, g = v(d, {
		resolve: p,
		reject: m
	}, (n) => {
		let l = a(async () => {
			let i = (e) => {
				clearTimeout(h), l(), e(), g();
			};
			try {
				let a = await _(async () => {
					let n = await t(e, je, "getCallsStatus")({ id: r });
					if (u && n.status === "failure") throw new ke(n);
					return n;
				}, {
					retryCount: s,
					delay: c
				});
				if (!o(a)) return;
				i(() => n.resolve(a));
			} catch (e) {
				i(() => n.reject(e));
			}
		}, {
			interval: i,
			emitOnBegin: !0
		});
		return l;
	});
	return h = l ? setTimeout(() => {
		g(), clearTimeout(h), m(new Ie({ id: r }));
	}, l) : void 0, await f.finally(() => g());
}
var Ie = class extends E {
	constructor({ id: e }) {
		super(`Timed out while waiting for call bundle with id "${e}" to be confirmed.`, { name: "WaitForCallsStatusTimeoutError" });
	}
};
// node_modules/viem/_esm/utils/abi/encodePacked.js
function Le(e, t) {
	if (e.length !== t.length) throw new Te({
		expectedLength: e.length,
		givenLength: t.length
	});
	let n = [];
	for (let r = 0; r < e.length; r++) {
		let i = e[r], a = t[r];
		n.push(Re(i, a));
	}
	return se(n);
}
function Re(e, t, n = !1) {
	if (e === "address") {
		let e = t;
		if (!re(e)) throw new Se({ address: e });
		return O(e.toLowerCase(), { size: n ? 32 : null });
	}
	if (e === "string") return le(t);
	if (e === "bytes") {
		let e = t;
		return e.length % 2 ? `0x0${e.slice(2)}` : e;
	}
	if (e === "bool") return O(ge(t), { size: n ? 32 : 1 });
	let r = e.match(oe);
	if (r) {
		let [e, i, a = "256"] = r, o = Number.parseInt(a, 10) / 8;
		return D(t, {
			size: n ? 32 : o,
			signed: i === "int"
		});
	}
	let i = e.match(C);
	if (i) {
		let [e, r] = i;
		if (Number.parseInt(r, 10) !== (t.length - 2) / 2) throw new ne({
			expectedSize: Number.parseInt(r, 10),
			givenSize: (t.length - 2) / 2
		});
		return O(t, {
			dir: "right",
			size: n ? 32 : null
		});
	}
	let a = e.match(be);
	if (a && Array.isArray(t)) {
		let [e, n] = a, r = [];
		for (let e = 0; e < t.length; e++) r.push(Re(n, t[e], !0));
		return r.length === 0 ? "0x" : se(r);
	}
	throw new me(e);
}
// node_modules/viem/_esm/utils/nonceManager.js
function ze(e) {
	let { source: t } = e, n = /* @__PURE__ */ new Map(), r = new xe(8192), i = /* @__PURE__ */ new Map(), a = ({ address: e, chainId: t }) => `${e}.${t}`, o = (e) => {
		n.delete(e), i.delete(e);
	};
	return {
		async consume({ address: e, chainId: n, client: i }) {
			let o = a({
				address: e,
				chainId: n
			}), s = this.get({
				address: e,
				chainId: n,
				client: i
			});
			this.increment({
				address: e,
				chainId: n
			});
			let c = await s;
			return await t.set({
				address: e,
				chainId: n
			}, c), r.set(o, c), c;
		},
		async increment({ address: e, chainId: t }) {
			let r = a({
				address: e,
				chainId: t
			}), i = n.get(r) ?? 0;
			n.set(r, i + 1);
		},
		async get({ address: e, chainId: s, client: c }) {
			let l = a({
				address: e,
				chainId: s
			}), u = i.get(l);
			return u || (u = (async () => {
				try {
					let n = await t.get({
						address: e,
						chainId: s,
						client: c
					}), i = r.get(l);
					return i !== void 0 && n <= i ? i + 1 : (r.delete(l), n);
				} finally {
					o(l);
				}
			})(), i.set(l, u)), (n.get(l) ?? 0) + await u;
		},
		reset({ address: e, chainId: t }) {
			let n = a({
				address: e,
				chainId: t
			});
			r.delete(n), o(n);
		}
	};
}
// node_modules/viem/_esm/constants/bytes.js
var Be = "0x6492649264926492649264926492649264926492649264926492649264926492";
// node_modules/viem/_esm/utils/signature/serializeErc6492Signature.js
function Ve(e) {
	let { address: t, data: n, signature: r, to: i = "hex" } = e, a = se([w([
		{ type: "address" },
		{ type: "bytes" },
		{ type: "bytes" }
	], [
		t,
		n,
		r
	]), Be]);
	return i === "hex" ? a : ye(a);
}
// node_modules/viem/_esm/actions/wallet/prepareAuthorization.js
async function He(e, i) {
	let { account: a = e.account, chainId: o, nonce: s } = i;
	if (!a) throw new l({ docsPath: "/docs/eip7702/prepareAuthorization" });
	let c = b(a), u = (() => {
		if (i.executor) return i.executor === "self" ? i.executor : b(i.executor);
	})(), d = {
		address: i.contractAddress ?? i.address,
		chainId: o,
		nonce: s
	};
	return d.chainId === void 0 && (d.chainId = e.chain?.id ?? await t(e, n, "getChainId")({})), d.nonce === void 0 && (d.nonce = await t(e, r, "getTransactionCount")({
		address: c.address,
		blockTag: "pending"
	}), (u === "self" || u?.address && S(u.address, c.address)) && (d.nonce += 1)), d;
}
// node_modules/viem/_esm/utils/signature/parseSignature.js
function Ue(e) {
	let { r: t, s: n } = De.Signature.fromCompact(e.slice(2, 130)), r = Number(`0x${e.slice(130)}`), [i, a] = (() => {
		if (r === 0 || r === 1) return [void 0, r];
		if (r === 27) return [BigInt(r), 0];
		if (r === 28) return [BigInt(r), 1];
		throw Error("Invalid yParityOrV value");
	})();
	return i === void 0 ? {
		r: D(t, { size: 32 }),
		s: D(n, { size: 32 }),
		yParity: a
	} : {
		r: D(t, { size: 32 }),
		s: D(n, { size: 32 }),
		v: i,
		yParity: a
	};
}
// node_modules/zustand/esm/middleware.mjs
function We(e, t) {
	let n;
	try {
		n = e();
	} catch {
		return;
	}
	return {
		getItem: (e) => {
			let r = (e) => e === null ? null : JSON.parse(e, t?.reviver), i = n.getItem(e) ?? null;
			return i instanceof Promise ? i.then(r) : r(i);
		},
		setItem: (e, r) => n.setItem(e, JSON.stringify(r, t?.replacer)),
		removeItem: (e) => n.removeItem(e)
	};
}
var Ge = (e) => (t) => {
	try {
		let n = e(t);
		return n instanceof Promise ? n : {
			then(e) {
				return Ge(e)(n);
			},
			catch(e) {
				return this;
			}
		};
	} catch (e) {
		return {
			then(e) {
				return this;
			},
			catch(t) {
				return Ge(t)(e);
			}
		};
	}
}, Ke = (e, t) => (n, r, i) => {
	let a = {
		storage: We(() => localStorage),
		partialize: (e) => e,
		version: 0,
		merge: (e, t) => ({
			...t,
			...e
		}),
		...t
	}, o = !1, s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set(), l = a.storage;
	if (!l) return e((...e) => {
		console.warn(`[zustand persist middleware] Unable to update item '${a.name}', the given storage is currently unavailable.`), n(...e);
	}, r, i);
	let u = () => {
		let e = a.partialize({ ...r() });
		return l.setItem(a.name, {
			state: e,
			version: a.version
		});
	}, d = i.setState;
	i.setState = (e, t) => {
		d(e, t), u();
	};
	let f = e((...e) => {
		n(...e), u();
	}, r, i);
	i.getInitialState = () => f;
	let p, m = () => {
		if (!l) return;
		o = !1, s.forEach((e) => e(r() ?? f));
		let e = a.onRehydrateStorage?.call(a, r() ?? f) || void 0;
		return Ge(l.getItem.bind(l))(a.name).then((e) => {
			if (e) {
				if (typeof e.version == "number" && e.version !== a.version) {
					if (a.migrate) {
						let t = a.migrate(e.state, e.version);
						return t instanceof Promise ? t.then((e) => [!0, e]) : [!0, t];
					}
					console.error("State loaded from storage couldn't be migrated since no migrate function was provided");
				} else return [!1, e.state];
			}
			return [!1, void 0];
		}).then((e) => {
			let [t, i] = e;
			if (p = a.merge(i, r() ?? f), n(p, !0), t) return u();
		}).then(() => {
			e?.(p, void 0), p = r(), o = !0, c.forEach((e) => e(p));
		}).catch((t) => {
			e?.(void 0, t);
		});
	};
	return i.persist = {
		setOptions: (e) => {
			a = {
				...a,
				...e
			}, e.storage && (l = e.storage);
		},
		clearStorage: () => {
			l?.removeItem(a.name);
		},
		getOptions: () => a,
		rehydrate: () => m(),
		hasHydrated: () => o,
		onHydrate: (e) => (s.add(e), () => {
			s.delete(e);
		}),
		onFinishHydration: (e) => (c.add(e), () => {
			c.delete(e);
		})
	}, a.skipHydration || m(), p || f;
}, qe = (e) => {
	let t, n = /* @__PURE__ */ new Set(), r = (e, r) => {
		let i = typeof e == "function" ? e(t) : e;
		if (!Object.is(i, t)) {
			let e = t;
			t = r ?? (typeof i != "object" || !i) ? i : Object.assign({}, t, i), n.forEach((n) => n(t, e));
		}
	}, i = () => t, a = {
		setState: r,
		getState: i,
		getInitialState: () => o,
		subscribe: (e) => (n.add(e), () => n.delete(e))
	}, o = t = e(r, i, a);
	return a;
}, Je = (e) => e ? qe(e) : qe, Ye, A, Xe, Ze, Qe, $e, et, tt, nt, rt, it = {}, at = [], ot = /acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i, st = Array.isArray;
function j(e, t) {
	for (var n in t) e[n] = t[n];
	return e;
}
function ct(e) {
	e && e.parentNode && e.parentNode.removeChild(e);
}
function lt(e, t, n) {
	var r, i, a, o = {};
	for (a in t) a == "key" ? r = t[a] : a == "ref" ? i = t[a] : o[a] = t[a];
	if (arguments.length > 2 && (o.children = arguments.length > 3 ? Ye.call(arguments, 2) : n), typeof e == "function" && e.defaultProps != null) for (a in e.defaultProps) o[a] === void 0 && (o[a] = e.defaultProps[a]);
	return ut(e, o, r, i, null);
}
function ut(e, t, n, r, i) {
	var a = {
		type: e,
		props: t,
		key: n,
		ref: r,
		__k: null,
		__: null,
		__b: 0,
		__e: null,
		__d: void 0,
		__c: null,
		constructor: void 0,
		__v: i ?? ++Xe,
		__i: -1,
		__u: 0
	};
	return i == null && A.vnode != null && A.vnode(a), a;
}
function dt(e) {
	return e.children;
}
function ft(e, t) {
	this.props = e, this.context = t;
}
function pt(e, t) {
	if (t == null) return e.__ ? pt(e.__, e.__i + 1) : null;
	for (var n; t < e.__k.length; t++) if ((n = e.__k[t]) != null && n.__e != null) return n.__e;
	return typeof e.type == "function" ? pt(e) : null;
}
function mt(e) {
	var t, n;
	if ((e = e.__) != null && e.__c != null) {
		for (e.__e = e.__c.base = null, t = 0; t < e.__k.length; t++) if ((n = e.__k[t]) != null && n.__e != null) {
			e.__e = e.__c.base = n.__e;
			break;
		}
		return mt(e);
	}
}
function ht(e) {
	(!e.__d && (e.__d = !0) && Ze.push(e) && !gt.__r++ || Qe !== A.debounceRendering) && ((Qe = A.debounceRendering) || $e)(gt);
}
function gt() {
	var e, t, n, r, i, a, o, s;
	for (Ze.sort(et); e = Ze.shift();) e.__d && (t = Ze.length, r = void 0, a = (i = (n = e).__v).__e, o = [], s = [], n.__P && ((r = j({}, i)).__v = i.__v + 1, A.vnode && A.vnode(r), wt(n.__P, r, i, n.__n, n.__P.namespaceURI, 32 & i.__u ? [a] : null, o, a ?? pt(i), !!(32 & i.__u), s), r.__v = i.__v, r.__.__k[r.__i] = r, Tt(o, r, s), r.__e != a && mt(r)), Ze.length > t && Ze.sort(et));
	gt.__r = 0;
}
function _t(e, t, n, r, i, a, o, s, c, l, u) {
	var d, f, p, m, h, g = r && r.__k || at, _ = t.length;
	for (n.__d = c, vt(n, t, g), c = n.__d, d = 0; d < _; d++) (p = n.__k[d]) != null && (f = p.__i === -1 ? it : g[p.__i] || it, p.__i = d, wt(e, p, f, i, a, o, s, c, l, u), m = p.__e, p.ref && f.ref != p.ref && (f.ref && Dt(f.ref, null, p), u.push(p.ref, p.__c || m, p)), h == null && m != null && (h = m), 65536 & p.__u || f.__k === p.__k ? c = yt(p, c, e) : typeof p.type == "function" && p.__d !== void 0 ? c = p.__d : m && (c = m.nextSibling), p.__d = void 0, p.__u &= -196609);
	n.__d = c, n.__e = h;
}
function vt(e, t, n) {
	var r, i, a, o, s, c = t.length, l = n.length, u = l, d = 0;
	for (e.__k = [], r = 0; r < c; r++) (i = t[r]) != null && typeof i != "boolean" && typeof i != "function" ? (o = r + d, (i = e.__k[r] = typeof i == "string" || typeof i == "number" || typeof i == "bigint" || i.constructor == String ? ut(null, i, null, null, null) : st(i) ? ut(dt, { children: i }, null, null, null) : i.constructor === void 0 && i.__b > 0 ? ut(i.type, i.props, i.key, i.ref ? i.ref : null, i.__v) : i).__ = e, i.__b = e.__b + 1, a = null, (s = i.__i = bt(i, n, o, u)) !== -1 && (u--, (a = n[s]) && (a.__u |= 131072)), a == null || a.__v === null ? (s == -1 && d--, typeof i.type != "function" && (i.__u |= 65536)) : s !== o && (s == o - 1 ? d-- : s == o + 1 ? d++ : (s > o ? d-- : d++, i.__u |= 65536))) : i = e.__k[r] = null;
	if (u) for (r = 0; r < l; r++) (a = n[r]) != null && !(131072 & a.__u) && (a.__e == e.__d && (e.__d = pt(a)), Ot(a, a));
}
function yt(e, t, n) {
	var r, i;
	if (typeof e.type == "function") {
		for (r = e.__k, i = 0; r && i < r.length; i++) r[i] && (r[i].__ = e, t = yt(r[i], t, n));
		return t;
	}
	e.__e != t && (t && e.type && !n.contains(t) && (t = pt(e)), n.insertBefore(e.__e, t || null), t = e.__e);
	do
		t = t && t.nextSibling;
	while (t != null && t.nodeType === 8);
	return t;
}
function bt(e, t, n, r) {
	var i = e.key, a = e.type, o = n - 1, s = n + 1, c = t[n];
	if (c === null || c && i == c.key && a === c.type && !(131072 & c.__u)) return n;
	if (r > +(c != null && !(131072 & c.__u))) for (; o >= 0 || s < t.length;) {
		if (o >= 0) {
			if ((c = t[o]) && !(131072 & c.__u) && i == c.key && a === c.type) return o;
			o--;
		}
		if (s < t.length) {
			if ((c = t[s]) && !(131072 & c.__u) && i == c.key && a === c.type) return s;
			s++;
		}
	}
	return -1;
}
function xt(e, t, n) {
	t[0] === "-" ? e.setProperty(t, n ?? "") : e[t] = n == null ? "" : typeof n != "number" || ot.test(t) ? n : n + "px";
}
function St(e, t, n, r, i) {
	var a;
	e: if (t === "style") {
		if (typeof n == "string") e.style.cssText = n;
		else {
			if (typeof r == "string" && (e.style.cssText = r = ""), r) for (t in r) n && t in n || xt(e.style, t, "");
			if (n) for (t in n) r && n[t] === r[t] || xt(e.style, t, n[t]);
		}
	} else if (t[0] === "o" && t[1] === "n") a = t !== (t = t.replace(/(PointerCapture)$|Capture$/i, "$1")), t = t.toLowerCase() in e || t === "onFocusOut" || t === "onFocusIn" ? t.toLowerCase().slice(2) : t.slice(2), e.l || (e.l = {}), e.l[t + a] = n, n ? r ? n.u = r.u : (n.u = tt, e.addEventListener(t, a ? rt : nt, a)) : e.removeEventListener(t, a ? rt : nt, a);
	else {
		if (i == "http://www.w3.org/2000/svg") t = t.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
		else if (t != "width" && t != "height" && t != "href" && t != "list" && t != "form" && t != "tabIndex" && t != "download" && t != "rowSpan" && t != "colSpan" && t != "role" && t != "popover" && t in e) try {
			e[t] = n ?? "";
			break e;
		} catch {}
		typeof n == "function" || (n == null || !1 === n && t[4] !== "-" ? e.removeAttribute(t) : e.setAttribute(t, t == "popover" && n == 1 ? "" : n));
	}
}
function Ct(e) {
	return function(t) {
		if (this.l) {
			var n = this.l[t.type + e];
			if (t.t == null) t.t = tt++;
			else if (t.t < n.u) return;
			return n(A.event ? A.event(t) : t);
		}
	};
}
function wt(e, t, n, r, i, a, o, s, c, l) {
	var u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E = t.type;
	if (t.constructor !== void 0) return null;
	128 & n.__u && (c = !!(32 & n.__u), a = [s = t.__e = n.__e]), (u = A.__b) && u(t);
	e: if (typeof E == "function") try {
		if (_ = t.props, v = "prototype" in E && E.prototype.render, y = (u = E.contextType) && r[u.__c], b = u ? y ? y.props.value : u.__ : r, n.__c ? g = (d = t.__c = n.__c).__ = d.__E : (v ? t.__c = d = new E(_, b) : (t.__c = d = new ft(_, b), d.constructor = E, d.render = kt), y && y.sub(d), d.props = _, d.state || (d.state = {}), d.context = b, d.__n = r, f = d.__d = !0, d.__h = [], d._sb = []), v && d.__s == null && (d.__s = d.state), v && E.getDerivedStateFromProps != null && (d.__s == d.state && (d.__s = j({}, d.__s)), j(d.__s, E.getDerivedStateFromProps(_, d.__s))), p = d.props, m = d.state, d.__v = t, f) v && E.getDerivedStateFromProps == null && d.componentWillMount != null && d.componentWillMount(), v && d.componentDidMount != null && d.__h.push(d.componentDidMount);
		else {
			if (v && E.getDerivedStateFromProps == null && _ !== p && d.componentWillReceiveProps != null && d.componentWillReceiveProps(_, b), !d.__e && (d.shouldComponentUpdate != null && !1 === d.shouldComponentUpdate(_, d.__s, b) || t.__v === n.__v)) {
				for (t.__v !== n.__v && (d.props = _, d.state = d.__s, d.__d = !1), t.__e = n.__e, t.__k = n.__k, t.__k.some(function(e) {
					e && (e.__ = t);
				}), x = 0; x < d._sb.length; x++) d.__h.push(d._sb[x]);
				d._sb = [], d.__h.length && o.push(d);
				break e;
			}
			d.componentWillUpdate != null && d.componentWillUpdate(_, d.__s, b), v && d.componentDidUpdate != null && d.__h.push(function() {
				d.componentDidUpdate(p, m, h);
			});
		}
		if (d.context = b, d.props = _, d.__P = e, d.__e = !1, S = A.__r, C = 0, v) {
			for (d.state = d.__s, d.__d = !1, S && S(t), u = d.render(d.props, d.state, d.context), w = 0; w < d._sb.length; w++) d.__h.push(d._sb[w]);
			d._sb = [];
		} else do
			d.__d = !1, S && S(t), u = d.render(d.props, d.state, d.context), d.state = d.__s;
		while (d.__d && ++C < 25);
		d.state = d.__s, d.getChildContext != null && (r = j(j({}, r), d.getChildContext())), v && !f && d.getSnapshotBeforeUpdate != null && (h = d.getSnapshotBeforeUpdate(p, m)), _t(e, st(T = u != null && u.type === dt && u.key == null ? u.props.children : u) ? T : [T], t, n, r, i, a, o, s, c, l), d.base = t.__e, t.__u &= -161, d.__h.length && o.push(d), g && (d.__E = d.__ = null);
	} catch (e) {
		if (t.__v = null, c || a != null) {
			for (t.__u |= c ? 160 : 32; s && s.nodeType === 8 && s.nextSibling;) s = s.nextSibling;
			a[a.indexOf(s)] = null, t.__e = s;
		} else t.__e = n.__e, t.__k = n.__k;
		A.__e(e, t, n);
	}
	else a == null && t.__v === n.__v ? (t.__k = n.__k, t.__e = n.__e) : t.__e = Et(n.__e, t, n, r, i, a, o, c, l);
	(u = A.diffed) && u(t);
}
function Tt(e, t, n) {
	t.__d = void 0;
	for (var r = 0; r < n.length; r++) Dt(n[r], n[++r], n[++r]);
	A.__c && A.__c(t, e), e.some(function(t) {
		try {
			e = t.__h, t.__h = [], e.some(function(e) {
				e.call(t);
			});
		} catch (e) {
			A.__e(e, t.__v);
		}
	});
}
function Et(e, t, n, r, i, a, o, s, c) {
	var l, u, d, f, p, m, h, g = n.props, _ = t.props, v = t.type;
	if (v === "svg" ? i = "http://www.w3.org/2000/svg" : v === "math" ? i = "http://www.w3.org/1998/Math/MathML" : i || (i = "http://www.w3.org/1999/xhtml"), a != null) {
		for (l = 0; l < a.length; l++) if ((p = a[l]) && "setAttribute" in p == !!v && (v ? p.localName === v : p.nodeType === 3)) {
			e = p, a[l] = null;
			break;
		}
	}
	if (e == null) {
		if (v === null) return document.createTextNode(_);
		e = document.createElementNS(i, v, _.is && _), s && (A.__m && A.__m(t, a), s = !1), a = null;
	}
	if (v === null) g === _ || s && e.data === _ || (e.data = _);
	else {
		if (a = a && Ye.call(e.childNodes), g = n.props || it, !s && a != null) for (g = {}, l = 0; l < e.attributes.length; l++) g[(p = e.attributes[l]).name] = p.value;
		for (l in g) if (p = g[l], l != "children") {
			if (l == "dangerouslySetInnerHTML") d = p;
			else if (!(l in _)) {
				if (l == "value" && "defaultValue" in _ || l == "checked" && "defaultChecked" in _) continue;
				St(e, l, null, p, i);
			}
		}
		for (l in _) p = _[l], l == "children" ? f = p : l == "dangerouslySetInnerHTML" ? u = p : l == "value" ? m = p : l == "checked" ? h = p : s && typeof p != "function" || g[l] === p || St(e, l, p, g[l], i);
		if (u) s || d && (u.__html === d.__html || u.__html === e.innerHTML) || (e.innerHTML = u.__html), t.__k = [];
		else if (d && (e.innerHTML = ""), _t(e, st(f) ? f : [f], t, n, r, v === "foreignObject" ? "http://www.w3.org/1999/xhtml" : i, a, o, a ? a[0] : n.__k && pt(n, 0), s, c), a != null) for (l = a.length; l--;) ct(a[l]);
		s || (l = "value", v === "progress" && m == null ? e.removeAttribute("value") : m !== void 0 && (m !== e[l] || v === "progress" && !m || v === "option" && m !== g[l]) && St(e, l, m, g[l], i), l = "checked", h !== void 0 && h !== e[l] && St(e, l, h, g[l], i));
	}
	return e;
}
function Dt(e, t, n) {
	try {
		if (typeof e == "function") {
			var r = typeof e.__u == "function";
			r && e.__u(), r && t == null || (e.__u = e(t));
		} else e.current = t;
	} catch (e) {
		A.__e(e, n);
	}
}
function Ot(e, t, n) {
	var r, i;
	if (A.unmount && A.unmount(e), (r = e.ref) && (r.current && r.current !== e.__e || Dt(r, null, t)), (r = e.__c) != null) {
		if (r.componentWillUnmount) try {
			r.componentWillUnmount();
		} catch (e) {
			A.__e(e, t);
		}
		r.base = r.__P = null;
	}
	if (r = e.__k) for (i = 0; i < r.length; i++) r[i] && Ot(r[i], t, n || typeof e.type != "function");
	n || ct(e.__e), e.__c = e.__ = e.__e = e.__d = void 0;
}
function kt(e, t, n) {
	return this.constructor(e, n);
}
function At(e, t, n) {
	var r, i, a, o;
	A.__ && A.__(e, t), i = (r = typeof n == "function") ? null : n && n.__k || t.__k, a = [], o = [], wt(t, e = (!r && n || t).__k = lt(dt, null, [e]), i || it, it, t.namespaceURI, !r && n ? [n] : i ? null : t.firstChild ? Ye.call(t.childNodes) : null, a, !r && n ? n : i ? i.__e : t.firstChild, r, o), Tt(a, e, o);
}
Ye = at.slice, A = { __e: function(e, t, n, r) {
	for (var i, a, o; t = t.__;) if ((i = t.__c) && !i.__) try {
		if ((a = i.constructor) && a.getDerivedStateFromError != null && (i.setState(a.getDerivedStateFromError(e)), o = i.__d), i.componentDidCatch != null && (i.componentDidCatch(e, r || {}), o = i.__d), o) return i.__E = i;
	} catch (t) {
		e = t;
	}
	throw e;
} }, Xe = 0, ft.prototype.setState = function(e, t) {
	var n = this.__s != null && this.__s !== this.state ? this.__s : this.__s = j({}, this.state);
	typeof e == "function" && (e = e(j({}, n), this.props)), e && j(n, e), e != null && this.__v && (t && this._sb.push(t), ht(this));
}, ft.prototype.forceUpdate = function(e) {
	this.__v && (this.__e = !0, e && this.__h.push(e), ht(this));
}, ft.prototype.render = dt, Ze = [], $e = typeof Promise == "function" ? Promise.prototype.then.bind(Promise.resolve()) : setTimeout, et = function(e, t) {
	return e.__v.__b - t.__v.__b;
}, gt.__r = 0, tt = 0, nt = Ct(!1), rt = Ct(!0);
// node_modules/clsx/dist/clsx.m.js
function jt(e) {
	var t, n, r = "";
	if (typeof e == "string" || typeof e == "number") r += e;
	else if (typeof e == "object") {
		if (Array.isArray(e)) for (t = 0; t < e.length; t++) e[t] && (n = jt(e[t])) && (r && (r += " "), r += n);
		else for (t in e) e[t] && (r && (r += " "), r += t);
	}
	return r;
}
function Mt() {
	for (var e, t, n = 0, r = ""; n < arguments.length;) (e = arguments[n++]) && (t = jt(e)) && (r && (r += " "), r += t);
	return r;
}
// node_modules/preact/hooks/dist/hooks.module.js
var Nt, M, Pt, Ft, It = 0, Lt = [], N = A, Rt = N.__b, zt = N.__r, Bt = N.diffed, Vt = N.__c, Ht = N.unmount, Ut = N.__;
function Wt(e, t) {
	N.__h && N.__h(M, e, It || t), It = 0;
	var n = M.__H || (M.__H = {
		__: [],
		__h: []
	});
	return e >= n.__.length && n.__.push({}), n.__[e];
}
function Gt(e) {
	return It = 1, Kt(tn, e);
}
function Kt(e, t, n) {
	var r = Wt(Nt++, 2);
	if (r.t = e, !r.__c && (r.__ = [n ? n(t) : tn(void 0, t), function(e) {
		var t = r.__N ? r.__N[0] : r.__[0], n = r.t(t, e);
		t !== n && (r.__N = [n, r.__[1]], r.__c.setState({}));
	}], r.__c = M, !M.u)) {
		var i = function(e, t, n) {
			if (!r.__c.__H) return !0;
			var i = r.__c.__H.__.filter(function(e) {
				return !!e.__c;
			});
			if (i.every(function(e) {
				return !e.__N;
			})) return !a || a.call(this, e, t, n);
			var o = !1;
			return i.forEach(function(e) {
				if (e.__N) {
					var t = e.__[0];
					e.__ = e.__N, e.__N = void 0, t !== e.__[0] && (o = !0);
				}
			}), !(!o && r.__c.props === e) && (!a || a.call(this, e, t, n));
		};
		M.u = !0;
		var a = M.shouldComponentUpdate, o = M.componentWillUpdate;
		M.componentWillUpdate = function(e, t, n) {
			if (this.__e) {
				var r = a;
				a = void 0, i(e, t, n), a = r;
			}
			o && o.call(this, e, t, n);
		}, M.shouldComponentUpdate = i;
	}
	return r.__N || r.__;
}
function qt(e, t) {
	var n = Wt(Nt++, 3);
	!N.__s && en(n.__H, t) && (n.__ = e, n.i = t, M.__H.__h.push(n));
}
function Jt(e, t) {
	var n = Wt(Nt++, 7);
	return en(n.__H, t) && (n.__ = e(), n.__H = t, n.__h = e), n.__;
}
function Yt() {
	for (var e; e = Lt.shift();) if (e.__P && e.__H) try {
		e.__H.__h.forEach(Qt), e.__H.__h.forEach($t), e.__H.__h = [];
	} catch (t) {
		e.__H.__h = [], N.__e(t, e.__v);
	}
}
N.__b = function(e) {
	M = null, Rt && Rt(e);
}, N.__ = function(e, t) {
	e && t.__k && t.__k.__m && (e.__m = t.__k.__m), Ut && Ut(e, t);
}, N.__r = function(e) {
	zt && zt(e), Nt = 0;
	var t = (M = e.__c).__H;
	t && (Pt === M ? (t.__h = [], M.__h = [], t.__.forEach(function(e) {
		e.__N && (e.__ = e.__N), e.i = e.__N = void 0;
	})) : (t.__h.forEach(Qt), t.__h.forEach($t), t.__h = [], Nt = 0)), Pt = M;
}, N.diffed = function(e) {
	Bt && Bt(e);
	var t = e.__c;
	t && t.__H && (t.__H.__h.length && (Lt.push(t) !== 1 && Ft === N.requestAnimationFrame || ((Ft = N.requestAnimationFrame) || Zt)(Yt)), t.__H.__.forEach(function(e) {
		e.i && (e.__H = e.i), e.i = void 0;
	})), Pt = M = null;
}, N.__c = function(e, t) {
	t.some(function(e) {
		try {
			e.__h.forEach(Qt), e.__h = e.__h.filter(function(e) {
				return !e.__ || $t(e);
			});
		} catch (n) {
			t.some(function(e) {
				e.__h && (e.__h = []);
			}), t = [], N.__e(n, e.__v);
		}
	}), Vt && Vt(e, t);
}, N.unmount = function(e) {
	Ht && Ht(e);
	var t, n = e.__c;
	n && n.__H && (n.__H.__.forEach(function(e) {
		try {
			Qt(e);
		} catch (e) {
			t = e;
		}
	}), n.__H = void 0, t && N.__e(t, n.__v));
};
var Xt = typeof requestAnimationFrame == "function";
function Zt(e) {
	var t, n = function() {
		clearTimeout(r), Xt && cancelAnimationFrame(t), setTimeout(e);
	}, r = setTimeout(n, 100);
	Xt && (t = requestAnimationFrame(n));
}
function Qt(e) {
	var t = M, n = e.__c;
	typeof n == "function" && (e.__c = void 0, n()), M = t;
}
function $t(e) {
	var t = M;
	e.__c = e.__(), M = t;
}
function en(e, t) {
	return !e || e.length !== t.length || t.some(function(t, n) {
		return t !== e[n];
	});
}
function tn(e, t) {
	return typeof t == "function" ? t(e) : t;
}
// node_modules/viem/_esm/account-abstraction/constants/abis.js
var nn = [
	{
		inputs: [
			{
				name: "preOpGas",
				type: "uint256"
			},
			{
				name: "paid",
				type: "uint256"
			},
			{
				name: "validAfter",
				type: "uint48"
			},
			{
				name: "validUntil",
				type: "uint48"
			},
			{
				name: "targetSuccess",
				type: "bool"
			},
			{
				name: "targetResult",
				type: "bytes"
			}
		],
		name: "ExecutionResult",
		type: "error"
	},
	{
		inputs: [{
			name: "opIndex",
			type: "uint256"
		}, {
			name: "reason",
			type: "string"
		}],
		name: "FailedOp",
		type: "error"
	},
	{
		inputs: [{
			name: "sender",
			type: "address"
		}],
		name: "SenderAddressResult",
		type: "error"
	},
	{
		inputs: [{
			name: "aggregator",
			type: "address"
		}],
		name: "SignatureValidationFailed",
		type: "error"
	},
	{
		inputs: [
			{
				components: [
					{
						name: "preOpGas",
						type: "uint256"
					},
					{
						name: "prefund",
						type: "uint256"
					},
					{
						name: "sigFailed",
						type: "bool"
					},
					{
						name: "validAfter",
						type: "uint48"
					},
					{
						name: "validUntil",
						type: "uint48"
					},
					{
						name: "paymasterContext",
						type: "bytes"
					}
				],
				name: "returnInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "senderInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "factoryInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "paymasterInfo",
				type: "tuple"
			}
		],
		name: "ValidationResult",
		type: "error"
	},
	{
		inputs: [
			{
				components: [
					{
						name: "preOpGas",
						type: "uint256"
					},
					{
						name: "prefund",
						type: "uint256"
					},
					{
						name: "sigFailed",
						type: "bool"
					},
					{
						name: "validAfter",
						type: "uint48"
					},
					{
						name: "validUntil",
						type: "uint48"
					},
					{
						name: "paymasterContext",
						type: "bytes"
					}
				],
				name: "returnInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "senderInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "factoryInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "stake",
					type: "uint256"
				}, {
					name: "unstakeDelaySec",
					type: "uint256"
				}],
				name: "paymasterInfo",
				type: "tuple"
			},
			{
				components: [{
					name: "aggregator",
					type: "address"
				}, {
					components: [{
						name: "stake",
						type: "uint256"
					}, {
						name: "unstakeDelaySec",
						type: "uint256"
					}],
					name: "stakeInfo",
					type: "tuple"
				}],
				name: "aggregatorInfo",
				type: "tuple"
			}
		],
		name: "ValidationResultWithAggregation",
		type: "error"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "userOpHash",
				type: "bytes32"
			},
			{
				indexed: !0,
				name: "sender",
				type: "address"
			},
			{
				indexed: !1,
				name: "factory",
				type: "address"
			},
			{
				indexed: !1,
				name: "paymaster",
				type: "address"
			}
		],
		name: "AccountDeployed",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [],
		name: "BeforeExecution",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [{
			indexed: !0,
			name: "account",
			type: "address"
		}, {
			indexed: !1,
			name: "totalDeposit",
			type: "uint256"
		}],
		name: "Deposited",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [{
			indexed: !0,
			name: "aggregator",
			type: "address"
		}],
		name: "SignatureAggregatorChanged",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "account",
				type: "address"
			},
			{
				indexed: !1,
				name: "totalStaked",
				type: "uint256"
			},
			{
				indexed: !1,
				name: "unstakeDelaySec",
				type: "uint256"
			}
		],
		name: "StakeLocked",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [{
			indexed: !0,
			name: "account",
			type: "address"
		}, {
			indexed: !1,
			name: "withdrawTime",
			type: "uint256"
		}],
		name: "StakeUnlocked",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "account",
				type: "address"
			},
			{
				indexed: !1,
				name: "withdrawAddress",
				type: "address"
			},
			{
				indexed: !1,
				name: "amount",
				type: "uint256"
			}
		],
		name: "StakeWithdrawn",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "userOpHash",
				type: "bytes32"
			},
			{
				indexed: !0,
				name: "sender",
				type: "address"
			},
			{
				indexed: !0,
				name: "paymaster",
				type: "address"
			},
			{
				indexed: !1,
				name: "nonce",
				type: "uint256"
			},
			{
				indexed: !1,
				name: "success",
				type: "bool"
			},
			{
				indexed: !1,
				name: "actualGasCost",
				type: "uint256"
			},
			{
				indexed: !1,
				name: "actualGasUsed",
				type: "uint256"
			}
		],
		name: "UserOperationEvent",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "userOpHash",
				type: "bytes32"
			},
			{
				indexed: !0,
				name: "sender",
				type: "address"
			},
			{
				indexed: !1,
				name: "nonce",
				type: "uint256"
			},
			{
				indexed: !1,
				name: "revertReason",
				type: "bytes"
			}
		],
		name: "UserOperationRevertReason",
		type: "event"
	},
	{
		anonymous: !1,
		inputs: [
			{
				indexed: !0,
				name: "account",
				type: "address"
			},
			{
				indexed: !1,
				name: "withdrawAddress",
				type: "address"
			},
			{
				indexed: !1,
				name: "amount",
				type: "uint256"
			}
		],
		name: "Withdrawn",
		type: "event"
	},
	{
		inputs: [],
		name: "SIG_VALIDATION_FAILED",
		outputs: [{
			name: "",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [
			{
				name: "initCode",
				type: "bytes"
			},
			{
				name: "sender",
				type: "address"
			},
			{
				name: "paymasterAndData",
				type: "bytes"
			}
		],
		name: "_validateSenderAndPaymaster",
		outputs: [],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "unstakeDelaySec",
			type: "uint32"
		}],
		name: "addStake",
		outputs: [],
		stateMutability: "payable",
		type: "function"
	},
	{
		inputs: [{
			name: "account",
			type: "address"
		}],
		name: "balanceOf",
		outputs: [{
			name: "",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "account",
			type: "address"
		}],
		name: "depositTo",
		outputs: [],
		stateMutability: "payable",
		type: "function"
	},
	{
		inputs: [{
			name: "",
			type: "address"
		}],
		name: "deposits",
		outputs: [
			{
				name: "deposit",
				type: "uint112"
			},
			{
				name: "staked",
				type: "bool"
			},
			{
				name: "stake",
				type: "uint112"
			},
			{
				name: "unstakeDelaySec",
				type: "uint32"
			},
			{
				name: "withdrawTime",
				type: "uint48"
			}
		],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "account",
			type: "address"
		}],
		name: "getDepositInfo",
		outputs: [{
			components: [
				{
					name: "deposit",
					type: "uint112"
				},
				{
					name: "staked",
					type: "bool"
				},
				{
					name: "stake",
					type: "uint112"
				},
				{
					name: "unstakeDelaySec",
					type: "uint32"
				},
				{
					name: "withdrawTime",
					type: "uint48"
				}
			],
			name: "info",
			type: "tuple"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "sender",
			type: "address"
		}, {
			name: "key",
			type: "uint192"
		}],
		name: "getNonce",
		outputs: [{
			name: "nonce",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			name: "initCode",
			type: "bytes"
		}],
		name: "getSenderAddress",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			components: [
				{
					name: "sender",
					type: "address"
				},
				{
					name: "nonce",
					type: "uint256"
				},
				{
					name: "initCode",
					type: "bytes"
				},
				{
					name: "callData",
					type: "bytes"
				},
				{
					name: "callGasLimit",
					type: "uint256"
				},
				{
					name: "verificationGasLimit",
					type: "uint256"
				},
				{
					name: "preVerificationGas",
					type: "uint256"
				},
				{
					name: "maxFeePerGas",
					type: "uint256"
				},
				{
					name: "maxPriorityFeePerGas",
					type: "uint256"
				},
				{
					name: "paymasterAndData",
					type: "bytes"
				},
				{
					name: "signature",
					type: "bytes"
				}
			],
			name: "userOp",
			type: "tuple"
		}],
		name: "getUserOpHash",
		outputs: [{
			name: "",
			type: "bytes32"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [{
			components: [
				{
					components: [
						{
							name: "sender",
							type: "address"
						},
						{
							name: "nonce",
							type: "uint256"
						},
						{
							name: "initCode",
							type: "bytes"
						},
						{
							name: "callData",
							type: "bytes"
						},
						{
							name: "callGasLimit",
							type: "uint256"
						},
						{
							name: "verificationGasLimit",
							type: "uint256"
						},
						{
							name: "preVerificationGas",
							type: "uint256"
						},
						{
							name: "maxFeePerGas",
							type: "uint256"
						},
						{
							name: "maxPriorityFeePerGas",
							type: "uint256"
						},
						{
							name: "paymasterAndData",
							type: "bytes"
						},
						{
							name: "signature",
							type: "bytes"
						}
					],
					name: "userOps",
					type: "tuple[]"
				},
				{
					name: "aggregator",
					type: "address"
				},
				{
					name: "signature",
					type: "bytes"
				}
			],
			name: "opsPerAggregator",
			type: "tuple[]"
		}, {
			name: "beneficiary",
			type: "address"
		}],
		name: "handleAggregatedOps",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			components: [
				{
					name: "sender",
					type: "address"
				},
				{
					name: "nonce",
					type: "uint256"
				},
				{
					name: "initCode",
					type: "bytes"
				},
				{
					name: "callData",
					type: "bytes"
				},
				{
					name: "callGasLimit",
					type: "uint256"
				},
				{
					name: "verificationGasLimit",
					type: "uint256"
				},
				{
					name: "preVerificationGas",
					type: "uint256"
				},
				{
					name: "maxFeePerGas",
					type: "uint256"
				},
				{
					name: "maxPriorityFeePerGas",
					type: "uint256"
				},
				{
					name: "paymasterAndData",
					type: "bytes"
				},
				{
					name: "signature",
					type: "bytes"
				}
			],
			name: "ops",
			type: "tuple[]"
		}, {
			name: "beneficiary",
			type: "address"
		}],
		name: "handleOps",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			name: "key",
			type: "uint192"
		}],
		name: "incrementNonce",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [
			{
				name: "callData",
				type: "bytes"
			},
			{
				components: [
					{
						components: [
							{
								name: "sender",
								type: "address"
							},
							{
								name: "nonce",
								type: "uint256"
							},
							{
								name: "callGasLimit",
								type: "uint256"
							},
							{
								name: "verificationGasLimit",
								type: "uint256"
							},
							{
								name: "preVerificationGas",
								type: "uint256"
							},
							{
								name: "paymaster",
								type: "address"
							},
							{
								name: "maxFeePerGas",
								type: "uint256"
							},
							{
								name: "maxPriorityFeePerGas",
								type: "uint256"
							}
						],
						name: "mUserOp",
						type: "tuple"
					},
					{
						name: "userOpHash",
						type: "bytes32"
					},
					{
						name: "prefund",
						type: "uint256"
					},
					{
						name: "contextOffset",
						type: "uint256"
					},
					{
						name: "preOpGas",
						type: "uint256"
					}
				],
				name: "opInfo",
				type: "tuple"
			},
			{
				name: "context",
				type: "bytes"
			}
		],
		name: "innerHandleOp",
		outputs: [{
			name: "actualGasCost",
			type: "uint256"
		}],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			name: "",
			type: "address"
		}, {
			name: "",
			type: "uint192"
		}],
		name: "nonceSequenceNumber",
		outputs: [{
			name: "",
			type: "uint256"
		}],
		stateMutability: "view",
		type: "function"
	},
	{
		inputs: [
			{
				components: [
					{
						name: "sender",
						type: "address"
					},
					{
						name: "nonce",
						type: "uint256"
					},
					{
						name: "initCode",
						type: "bytes"
					},
					{
						name: "callData",
						type: "bytes"
					},
					{
						name: "callGasLimit",
						type: "uint256"
					},
					{
						name: "verificationGasLimit",
						type: "uint256"
					},
					{
						name: "preVerificationGas",
						type: "uint256"
					},
					{
						name: "maxFeePerGas",
						type: "uint256"
					},
					{
						name: "maxPriorityFeePerGas",
						type: "uint256"
					},
					{
						name: "paymasterAndData",
						type: "bytes"
					},
					{
						name: "signature",
						type: "bytes"
					}
				],
				name: "op",
				type: "tuple"
			},
			{
				name: "target",
				type: "address"
			},
			{
				name: "targetCallData",
				type: "bytes"
			}
		],
		name: "simulateHandleOp",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			components: [
				{
					name: "sender",
					type: "address"
				},
				{
					name: "nonce",
					type: "uint256"
				},
				{
					name: "initCode",
					type: "bytes"
				},
				{
					name: "callData",
					type: "bytes"
				},
				{
					name: "callGasLimit",
					type: "uint256"
				},
				{
					name: "verificationGasLimit",
					type: "uint256"
				},
				{
					name: "preVerificationGas",
					type: "uint256"
				},
				{
					name: "maxFeePerGas",
					type: "uint256"
				},
				{
					name: "maxPriorityFeePerGas",
					type: "uint256"
				},
				{
					name: "paymasterAndData",
					type: "bytes"
				},
				{
					name: "signature",
					type: "bytes"
				}
			],
			name: "userOp",
			type: "tuple"
		}],
		name: "simulateValidation",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [],
		name: "unlockStake",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			name: "withdrawAddress",
			type: "address"
		}],
		name: "withdrawStake",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		inputs: [{
			name: "withdrawAddress",
			type: "address"
		}, {
			name: "withdrawAmount",
			type: "uint256"
		}],
		name: "withdrawTo",
		outputs: [],
		stateMutability: "nonpayable",
		type: "function"
	},
	{
		stateMutability: "payable",
		type: "receive"
	}
], rn = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
// node_modules/viem/_esm/account-abstraction/utils/userOperation/getInitCode.js
function an(e, t = {}) {
	let { forHash: n } = t, { authorization: r, factory: i, factoryData: a } = e;
	return n && (i === "0x7702" || i === "0x7702000000000000000000000000000000000000") ? r ? ae([r.address, a ?? "0x"]) : "0x7702000000000000000000000000000000000000" : i ? ae([i, a ?? "0x"]) : "0x";
}
// node_modules/viem/_esm/account-abstraction/utils/userOperation/toPackedUserOperation.js
var on = "0x22e325a297439656";
function sn(e, t = {}) {
	let { callGasLimit: n, callData: r, maxPriorityFeePerGas: i, maxFeePerGas: a, paymaster: o, paymasterData: s, paymasterPostOpGasLimit: c, paymasterSignature: l, paymasterVerificationGasLimit: u, sender: d, signature: f = "0x", verificationGasLimit: p } = e;
	return {
		accountGasLimits: ae([O(D(p || 0n), { size: 16 }), O(D(n || 0n), { size: 16 })]),
		callData: r,
		initCode: an(e, t),
		gasFees: ae([O(D(i || 0n), { size: 16 }), O(D(a || 0n), { size: 16 })]),
		nonce: e.nonce ?? 0n,
		paymasterAndData: o ? ae([
			o,
			O(D(u || 0n), { size: 16 }),
			O(D(c || 0n), { size: 16 }),
			s || "0x",
			...l ? t.forHash ? [on] : [
				l,
				O(D(te(l)), { size: 2 }),
				on
			] : []
		]) : "0x",
		preVerificationGas: e.preVerificationGas ?? 0n,
		sender: d,
		signature: f
	};
}
// node_modules/viem/_esm/account-abstraction/utils/userOperation/getUserOperationTypedData.js
var cn = { PackedUserOperation: [
	{
		type: "address",
		name: "sender"
	},
	{
		type: "uint256",
		name: "nonce"
	},
	{
		type: "bytes",
		name: "initCode"
	},
	{
		type: "bytes",
		name: "callData"
	},
	{
		type: "bytes32",
		name: "accountGasLimits"
	},
	{
		type: "uint256",
		name: "preVerificationGas"
	},
	{
		type: "bytes32",
		name: "gasFees"
	},
	{
		type: "bytes",
		name: "paymasterAndData"
	}
] };
function ln(e) {
	let { chainId: t, entryPointAddress: n, userOperation: r } = e, i = sn(r, { forHash: !0 });
	return {
		types: cn,
		primaryType: "PackedUserOperation",
		domain: {
			name: "ERC4337",
			version: "1",
			chainId: t,
			verifyingContract: n
		},
		message: i
	};
}
// node_modules/viem/_esm/account-abstraction/utils/userOperation/getUserOperationHash.js
function un(e) {
	let { chainId: t, entryPointAddress: n, entryPointVersion: r } = e, i = e.userOperation, { authorization: a, callData: o = "0x", callGasLimit: s, maxFeePerGas: c, maxPriorityFeePerGas: l, nonce: u, paymasterAndData: d = "0x", preVerificationGas: f, sender: m, verificationGasLimit: h } = i;
	if (r === "0.8" || r === "0.9") return p(ln({
		chainId: t,
		entryPointAddress: n,
		userOperation: i
	}));
	let g = (() => {
		if (r === "0.6") {
			let e = i.initCode?.slice(0, 42), t = i.initCode?.slice(42), n = an({
				authorization: a,
				factory: e,
				factoryData: t
			}, { forHash: !0 });
			return w([
				{ type: "address" },
				{ type: "uint256" },
				{ type: "bytes32" },
				{ type: "bytes32" },
				{ type: "uint256" },
				{ type: "uint256" },
				{ type: "uint256" },
				{ type: "uint256" },
				{ type: "uint256" },
				{ type: "bytes32" }
			], [
				m,
				u,
				pe(n),
				pe(o),
				s,
				h,
				f,
				c,
				l,
				pe(d)
			]);
		}
		if (r === "0.7") {
			let e = sn(i, { forHash: !0 });
			return w([
				{ type: "address" },
				{ type: "uint256" },
				{ type: "bytes32" },
				{ type: "bytes32" },
				{ type: "bytes32" },
				{ type: "uint256" },
				{ type: "bytes32" },
				{ type: "bytes32" }
			], [
				e.sender,
				e.nonce,
				pe(e.initCode),
				pe(e.callData),
				e.accountGasLimits,
				e.preVerificationGas,
				e.gasFees,
				pe(e.paymasterAndData)
			]);
		}
		throw Error(`entryPointVersion "${r}" not supported.`);
	})();
	return pe(w([
		{ type: "bytes32" },
		{ type: "address" },
		{ type: "uint256" }
	], [
		pe(g),
		n,
		BigInt(t)
	]));
}
// node_modules/viem/_esm/account-abstraction/accounts/toSmartAccount.js
async function dn(e) {
	let { extend: n, nonceKeyManager: r = ze({ source: {
		get() {
			return Date.now();
		},
		set() {}
	} }), ...i } = e, a = !1, s = await e.getAddress();
	return {
		...n,
		...i,
		address: s,
		async getFactoryArgs() {
			return "isDeployed" in this && await this.isDeployed() ? {
				factory: void 0,
				factoryData: void 0
			} : e.getFactoryArgs();
		},
		async getNonce(t) {
			let n = t?.key ?? BigInt(await r.consume({
				address: s,
				chainId: e.client.chain.id,
				client: e.client
			}));
			return e.getNonce ? await e.getNonce({
				...t,
				key: n
			}) : await o(e.client, {
				abi: Oe(["function getNonce(address, uint192) pure returns (uint256)"]),
				address: e.entryPoint.address,
				functionName: "getNonce",
				args: [s, n]
			});
		},
		async isDeployed() {
			return a ? !0 : (a = !!await t(e.client, d, "getCode")({ address: s }), a);
		},
		...e.sign ? { async sign(t) {
			let [{ factory: n, factoryData: r }, i] = await Promise.all([this.getFactoryArgs(), e.sign(t)]);
			return n && r ? Ve({
				address: n,
				data: r,
				signature: i
			}) : i;
		} } : {},
		async signMessage(t) {
			let [{ factory: n, factoryData: r }, i] = await Promise.all([this.getFactoryArgs(), e.signMessage(t)]);
			return n && r && n !== "0x7702" ? Ve({
				address: n,
				data: r,
				signature: i
			}) : i;
		},
		async signTypedData(t) {
			let [{ factory: n, factoryData: r }, i] = await Promise.all([this.getFactoryArgs(), e.signTypedData(t)]);
			return n && r && n !== "0x7702" ? Ve({
				address: n,
				data: r,
				signature: i
			}) : i;
		},
		type: "smart"
	};
}
// node_modules/viem/_esm/account-abstraction/errors/bundler.js
Ee();
var fn = class extends E {
	constructor({ cause: e }) {
		super("Smart Account is not deployed.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"- No `factory`/`factoryData` or `initCode` properties are provided for Smart Account deployment.",
				"- An incorrect `sender` address is provided."
			],
			name: "AccountNotDeployedError"
		});
	}
};
k(fn, "message", /aa20/);
var pn = class extends E {
	constructor({ cause: e, data: t, message: n } = {}) {
		let r = n?.replace("execution reverted: ", "")?.replace("execution reverted", "");
		super(`Execution reverted ${r ? `with reason: ${r}` : "for an unknown reason"}.`, {
			cause: e,
			name: "ExecutionRevertedError"
		}), k(this, "data", void 0), this.data = t;
	}
};
k(pn, "code", -32521), k(pn, "message", /execution reverted/);
var mn = class extends E {
	constructor({ cause: e }) {
		super("Failed to send funds to beneficiary.", {
			cause: e,
			name: "FailedToSendToBeneficiaryError"
		});
	}
};
k(mn, "message", /aa91/);
var hn = class extends E {
	constructor({ cause: e }) {
		super("Gas value overflowed.", {
			cause: e,
			metaMessages: ["This could arise when:", "- one of the gas values exceeded 2**120 (uint120)"].filter(Boolean),
			name: "GasValuesOverflowError"
		});
	}
};
k(hn, "message", /aa94/);
var gn = class extends E {
	constructor({ cause: e }) {
		super("The `handleOps` function was called by the Bundler with a gas limit too low.", {
			cause: e,
			name: "HandleOpsOutOfGasError"
		});
	}
};
k(gn, "message", /aa95/);
var _n = class extends E {
	constructor({ cause: e, factory: t, factoryData: n, initCode: r }) {
		super("Failed to simulate deployment for Smart Account.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"- Invalid `factory`/`factoryData` or `initCode` properties are present",
				"- Smart Account deployment execution ran out of gas (low `verificationGasLimit` value)",
				"- Smart Account deployment execution reverted with an error\n",
				t && `factory: ${t}`,
				n && `factoryData: ${n}`,
				r && `initCode: ${r}`
			].filter(Boolean),
			name: "InitCodeFailedError"
		});
	}
};
k(_n, "message", /aa13/);
var vn = class extends E {
	constructor({ cause: e, factory: t, factoryData: n, initCode: r }) {
		super("Smart Account initialization implementation did not create an account.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"- `factory`/`factoryData` or `initCode` properties are invalid",
				"- Smart Account initialization implementation is incorrect\n",
				t && `factory: ${t}`,
				n && `factoryData: ${n}`,
				r && `initCode: ${r}`
			].filter(Boolean),
			name: "InitCodeMustCreateSenderError"
		});
	}
};
k(vn, "message", /aa15/);
var yn = class extends E {
	constructor({ cause: e, factory: t, factoryData: n, initCode: r, sender: i }) {
		super("Smart Account initialization implementation does not return the expected sender.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"Smart Account initialization implementation does not return a sender address\n",
				t && `factory: ${t}`,
				n && `factoryData: ${n}`,
				r && `initCode: ${r}`,
				i && `sender: ${i}`
			].filter(Boolean),
			name: "InitCodeMustReturnSenderError"
		});
	}
};
k(yn, "message", /aa14/);
var bn = class extends E {
	constructor({ cause: e }) {
		super("Smart Account does not have sufficient funds to execute the User Operation.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"- the Smart Account does not have sufficient funds to cover the required prefund, or",
				"- a Paymaster was not provided"
			].filter(Boolean),
			name: "InsufficientPrefundError"
		});
	}
};
k(bn, "message", /aa21/);
var xn = class extends E {
	constructor({ cause: e }) {
		super("Bundler attempted to call an invalid function on the EntryPoint.", {
			cause: e,
			name: "InternalCallOnlyError"
		});
	}
};
k(xn, "message", /aa92/);
var Sn = class extends E {
	constructor({ cause: e }) {
		super("Bundler used an invalid aggregator for handling aggregated User Operations.", {
			cause: e,
			name: "InvalidAggregatorError"
		});
	}
};
k(Sn, "message", /aa96/);
var Cn = class extends E {
	constructor({ cause: e, nonce: t }) {
		super("Invalid Smart Account nonce used for User Operation.", {
			cause: e,
			metaMessages: [t && `nonce: ${t}`].filter(Boolean),
			name: "InvalidAccountNonceError"
		});
	}
};
k(Cn, "message", /aa25/);
var wn = class extends E {
	constructor({ cause: e }) {
		super("Bundler has not set a beneficiary address.", {
			cause: e,
			name: "InvalidBeneficiaryError"
		});
	}
};
k(wn, "message", /aa90/);
var Tn = class extends E {
	constructor({ cause: e }) {
		super("Invalid fields set on User Operation.", {
			cause: e,
			name: "InvalidFieldsError"
		});
	}
};
k(Tn, "code", -32602);
var En = class extends E {
	constructor({ cause: e, paymasterAndData: t }) {
		super("Paymaster properties provided are invalid.", {
			cause: e,
			metaMessages: [
				"This could arise when:",
				"- the `paymasterAndData` property is of an incorrect length\n",
				t && `paymasterAndData: ${t}`
			].filter(Boolean),
			name: "InvalidPaymasterAndDataError"
		});
	}
};
k(En, "message", /aa93/);
var Dn = class extends E {
	constructor({ cause: e }) {
		super("Paymaster deposit for the User Operation is too low.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the Paymaster has deposited less than the expected amount via the `deposit` function"].filter(Boolean),
			name: "PaymasterDepositTooLowError"
		});
	}
};
k(Dn, "code", -32508), k(Dn, "message", /aa31/);
var On = class extends E {
	constructor({ cause: e }) {
		super("The `validatePaymasterUserOp` function on the Paymaster reverted.", {
			cause: e,
			name: "PaymasterFunctionRevertedError"
		});
	}
};
k(On, "message", /aa33/);
var kn = class extends E {
	constructor({ cause: e }) {
		super("The Paymaster contract has not been deployed.", {
			cause: e,
			name: "PaymasterNotDeployedError"
		});
	}
};
k(kn, "message", /aa30/);
var An = class extends E {
	constructor({ cause: e }) {
		super("UserOperation rejected because paymaster (or signature aggregator) is throttled/banned.", {
			cause: e,
			name: "PaymasterRateLimitError"
		});
	}
};
k(An, "code", -32504);
var jn = class extends E {
	constructor({ cause: e }) {
		super("UserOperation rejected because paymaster (or signature aggregator) stake or unstake-delay is too low.", {
			cause: e,
			name: "PaymasterStakeTooLowError"
		});
	}
};
k(jn, "code", -32505);
var Mn = class extends E {
	constructor({ cause: e }) {
		super("Paymaster `postOp` function reverted.", {
			cause: e,
			name: "PaymasterPostOpFunctionRevertedError"
		});
	}
};
k(Mn, "message", /aa50/);
var Nn = class extends E {
	constructor({ cause: e, factory: t, factoryData: n, initCode: r }) {
		super("Smart Account has already been deployed.", {
			cause: e,
			metaMessages: [
				"Remove the following properties and try again:",
				t && "`factory`",
				n && "`factoryData`",
				r && "`initCode`"
			].filter(Boolean),
			name: "SenderAlreadyConstructedError"
		});
	}
};
k(Nn, "message", /aa10/);
var Pn = class extends E {
	constructor({ cause: e }) {
		super("UserOperation rejected because account signature check failed (or paymaster signature, if the paymaster uses its data as signature).", {
			cause: e,
			name: "SignatureCheckFailedError"
		});
	}
};
k(Pn, "code", -32507);
var Fn = class extends E {
	constructor({ cause: e }) {
		super("The `validateUserOp` function on the Smart Account reverted.", {
			cause: e,
			name: "SmartAccountFunctionRevertedError"
		});
	}
};
k(Fn, "message", /aa23/);
var In = class extends E {
	constructor({ cause: e }) {
		super("UserOperation rejected because account specified unsupported signature aggregator.", {
			cause: e,
			name: "UnsupportedSignatureAggregatorError"
		});
	}
};
k(In, "code", -32506);
var Ln = class extends E {
	constructor({ cause: e }) {
		super("User Operation expired.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the `validAfter` or `validUntil` values returned from `validateUserOp` on the Smart Account are not satisfied"].filter(Boolean),
			name: "UserOperationExpiredError"
		});
	}
};
k(Ln, "message", /aa22/);
var Rn = class extends E {
	constructor({ cause: e }) {
		super("Paymaster for User Operation expired.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the `validAfter` or `validUntil` values returned from `validatePaymasterUserOp` on the Paymaster are not satisfied"].filter(Boolean),
			name: "UserOperationPaymasterExpiredError"
		});
	}
};
k(Rn, "message", /aa32/);
var zn = class extends E {
	constructor({ cause: e }) {
		super("Signature provided for the User Operation is invalid.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the `signature` for the User Operation is incorrectly computed, and unable to be verified by the Smart Account"].filter(Boolean),
			name: "UserOperationSignatureError"
		});
	}
};
k(zn, "message", /aa24/);
var Bn = class extends E {
	constructor({ cause: e }) {
		super("Signature provided for the User Operation is invalid.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the `signature` for the User Operation is incorrectly computed, and unable to be verified by the Paymaster"].filter(Boolean),
			name: "UserOperationPaymasterSignatureError"
		});
	}
};
k(Bn, "message", /aa34/);
var Vn = class extends E {
	constructor({ cause: e }) {
		super("User Operation rejected by EntryPoint's `simulateValidation` during account creation or validation.", {
			cause: e,
			name: "UserOperationRejectedByEntryPointError"
		});
	}
};
k(Vn, "code", -32500);
var Hn = class extends E {
	constructor({ cause: e }) {
		super("User Operation rejected by Paymaster's `validatePaymasterUserOp`.", {
			cause: e,
			name: "UserOperationRejectedByPaymasterError"
		});
	}
};
k(Hn, "code", -32501);
var Un = class extends E {
	constructor({ cause: e }) {
		super("User Operation rejected with op code validation error.", {
			cause: e,
			name: "UserOperationRejectedByOpCodeError"
		});
	}
};
k(Un, "code", -32502);
var Wn = class extends E {
	constructor({ cause: e }) {
		super("UserOperation out of time-range: either wallet or paymaster returned a time-range, and it is already expired (or will expire soon).", {
			cause: e,
			name: "UserOperationOutOfTimeRangeError"
		});
	}
};
k(Wn, "code", -32503);
var Gn = class extends E {
	constructor({ cause: e }) {
		super(`An error occurred while executing user operation: ${e?.shortMessage}`, {
			cause: e,
			name: "UnknownBundlerError"
		});
	}
}, Kn = class extends E {
	constructor({ cause: e }) {
		super("User Operation verification gas limit exceeded.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the gas used for verification exceeded the `verificationGasLimit`"].filter(Boolean),
			name: "VerificationGasLimitExceededError"
		});
	}
};
k(Kn, "message", /aa40/);
var qn = class extends E {
	constructor({ cause: e }) {
		super("User Operation verification gas limit is too low.", {
			cause: e,
			metaMessages: ["This could arise when:", "- the `verificationGasLimit` is too low to verify the User Operation"].filter(Boolean),
			name: "VerificationGasLimitTooLowError"
		});
	}
};
// node_modules/viem/_esm/account-abstraction/errors/userOperation.js
k(qn, "message", /aa41/), Ee();
var Jn = class extends E {
	constructor(e, { callData: t, callGasLimit: n, docsPath: r, factory: i, factoryData: a, initCode: o, maxFeePerGas: s, maxPriorityFeePerGas: c, nonce: l, paymaster: u, paymasterAndData: d, paymasterData: f, paymasterPostOpGasLimit: p, paymasterVerificationGasLimit: m, preVerificationGas: h, sender: g, signature: _, verificationGasLimit: v }) {
		let y = he({
			callData: t,
			callGasLimit: n,
			factory: i,
			factoryData: a,
			initCode: o,
			maxFeePerGas: s !== void 0 && `${ee(s)} gwei`,
			maxPriorityFeePerGas: c !== void 0 && `${ee(c)} gwei`,
			nonce: l,
			paymaster: u,
			paymasterAndData: d,
			paymasterData: f,
			paymasterPostOpGasLimit: p,
			paymasterVerificationGasLimit: m,
			preVerificationGas: h,
			sender: g,
			signature: _,
			verificationGasLimit: v
		});
		super(e.shortMessage, {
			cause: e,
			docsPath: r,
			metaMessages: [
				...e.metaMessages ? [...e.metaMessages, " "] : [],
				"Request Arguments:",
				y
			].filter(Boolean),
			name: "UserOperationExecutionError"
		}), k(this, "cause", void 0), this.cause = e;
	}
}, Yn = class extends E {
	constructor({ hash: e }) {
		super(`User Operation receipt with hash "${e}" could not be found. The User Operation may not have been processed yet.`, { name: "UserOperationReceiptNotFoundError" });
	}
}, Xn = class extends E {
	constructor({ hash: e }) {
		super(`User Operation with hash "${e}" could not be found.`, { name: "UserOperationNotFoundError" });
	}
}, Zn = class extends E {
	constructor({ hash: e }) {
		super(`Timed out while waiting for User Operation with hash "${e}" to be confirmed.`, { name: "WaitForUserOperationReceiptTimeoutError" });
	}
}, Qn = [
	pn,
	Tn,
	Dn,
	An,
	jn,
	Pn,
	In,
	Wn,
	Vn,
	Hn,
	Un
];
function $n(e, t) {
	let n = (e.details || "").toLowerCase();
	if (fn.message.test(n)) return new fn({ cause: e });
	if (mn.message.test(n)) return new mn({ cause: e });
	if (hn.message.test(n)) return new hn({ cause: e });
	if (gn.message.test(n)) return new gn({ cause: e });
	if (_n.message.test(n)) return new _n({
		cause: e,
		factory: t.factory,
		factoryData: t.factoryData,
		initCode: t.initCode
	});
	if (vn.message.test(n)) return new vn({
		cause: e,
		factory: t.factory,
		factoryData: t.factoryData,
		initCode: t.initCode
	});
	if (yn.message.test(n)) return new yn({
		cause: e,
		factory: t.factory,
		factoryData: t.factoryData,
		initCode: t.initCode,
		sender: t.sender
	});
	if (bn.message.test(n)) return new bn({ cause: e });
	if (xn.message.test(n)) return new xn({ cause: e });
	if (Cn.message.test(n)) return new Cn({
		cause: e,
		nonce: t.nonce
	});
	if (Sn.message.test(n)) return new Sn({ cause: e });
	if (wn.message.test(n)) return new wn({ cause: e });
	if (En.message.test(n)) return new En({ cause: e });
	if (Dn.message.test(n)) return new Dn({ cause: e });
	if (On.message.test(n)) return new On({ cause: e });
	if (kn.message.test(n)) return new kn({ cause: e });
	if (Mn.message.test(n)) return new Mn({ cause: e });
	if (Fn.message.test(n)) return new Fn({ cause: e });
	if (Nn.message.test(n)) return new Nn({
		cause: e,
		factory: t.factory,
		factoryData: t.factoryData,
		initCode: t.initCode
	});
	if (Ln.message.test(n)) return new Ln({ cause: e });
	if (Rn.message.test(n)) return new Rn({ cause: e });
	if (Bn.message.test(n)) return new Bn({ cause: e });
	if (zn.message.test(n)) return new zn({ cause: e });
	if (Kn.message.test(n)) return new Kn({ cause: e });
	if (qn.message.test(n)) return new qn({ cause: e });
	let r = e.walk((e) => Qn.some((t) => t.code === e.code));
	if (r) {
		if (r.code === pn.code) return new pn({
			cause: e,
			data: r.data,
			message: r.details
		});
		if (r.code === Tn.code) return new Tn({ cause: e });
		if (r.code === Dn.code) return new Dn({ cause: e });
		if (r.code === An.code) return new An({ cause: e });
		if (r.code === jn.code) return new jn({ cause: e });
		if (r.code === Pn.code) return new Pn({ cause: e });
		if (r.code === In.code) return new In({ cause: e });
		if (r.code === Wn.code) return new Wn({ cause: e });
		if (r.code === Vn.code) return new Vn({ cause: e });
		if (r.code === Hn.code) return new Hn({ cause: e });
		if (r.code === Un.code) return new Un({ cause: e });
	}
	return new Gn({ cause: e });
}
// node_modules/viem/_esm/account-abstraction/utils/errors/getUserOperationError.js
function er(e, { calls: t, docsPath: n, ...r }) {
	return new Jn((() => {
		let n = $n(e, r);
		if (t && n instanceof pn) {
			let e = tr(n), r = t?.filter((e) => e.abi);
			if (e && r.length > 0) return nr({
				calls: r,
				revertData: e
			});
		}
		return n;
	})(), {
		docsPath: n,
		...r
	});
}
function tr(e) {
	let t;
	return e.walk((e) => {
		let n = e;
		if (typeof n.data == "string" || typeof n.data?.revertData == "string" || !(n instanceof E) && typeof n.message == "string") {
			let e = (n.data?.revertData || n.data || n.message).match?.(/(0x[A-Za-z0-9]*)/);
			if (e) return t = e[1], !0;
		}
		return !1;
	}), t;
}
function nr(e) {
	let { calls: t, revertData: n } = e, { abi: r, functionName: i, args: a, to: o } = (() => {
		let e = t?.filter((e) => !!e.abi);
		if (e.length === 1) return e[0];
		let r = e.filter((e) => {
			try {
				return !!T({
					abi: e.abi,
					data: n
				});
			} catch {
				return !1;
			}
		});
		return r.length === 1 ? r[0] : {
			abi: [],
			functionName: e.reduce((e, t) => `${e ? `${e} | ` : ""}${t.functionName}`, ""),
			args: void 0,
			to: void 0
		};
	})(), s = n === "0x" ? new de({ functionName: i }) : new fe({
		abi: r,
		data: n,
		functionName: i
	});
	return new ve(s, {
		abi: r,
		args: a,
		contractAddress: o,
		functionName: i
	});
}
// node_modules/viem/_esm/account-abstraction/utils/formatters/userOperationGas.js
function rr(e) {
	let t = {};
	return e.callGasLimit && (t.callGasLimit = BigInt(e.callGasLimit)), e.preVerificationGas && (t.preVerificationGas = BigInt(e.preVerificationGas)), e.verificationGasLimit && (t.verificationGasLimit = BigInt(e.verificationGasLimit)), e.paymasterPostOpGasLimit && (t.paymasterPostOpGasLimit = BigInt(e.paymasterPostOpGasLimit)), e.paymasterVerificationGasLimit && (t.paymasterVerificationGasLimit = BigInt(e.paymasterVerificationGasLimit)), t;
}
// node_modules/viem/_esm/account-abstraction/utils/formatters/userOperationRequest.js
function ir(e) {
	let t = {};
	return e.callData !== void 0 && (t.callData = e.callData), e.callGasLimit !== void 0 && (t.callGasLimit = D(e.callGasLimit)), e.factory !== void 0 && (t.factory = e.factory), e.factoryData !== void 0 && (t.factoryData = e.factoryData), e.initCode !== void 0 && (t.initCode = e.initCode), e.maxFeePerGas !== void 0 && (t.maxFeePerGas = D(e.maxFeePerGas)), e.maxPriorityFeePerGas !== void 0 && (t.maxPriorityFeePerGas = D(e.maxPriorityFeePerGas)), e.nonce !== void 0 && (t.nonce = D(e.nonce)), e.paymaster !== void 0 && (t.paymaster = e.paymaster), e.paymasterAndData !== void 0 && (t.paymasterAndData = e.paymasterAndData || "0x"), e.paymasterData !== void 0 && (t.paymasterData = e.paymasterData), e.paymasterPostOpGasLimit !== void 0 && (t.paymasterPostOpGasLimit = D(e.paymasterPostOpGasLimit)), e.paymasterSignature !== void 0 && (t.paymasterSignature = e.paymasterSignature), e.paymasterVerificationGasLimit !== void 0 && (t.paymasterVerificationGasLimit = D(e.paymasterVerificationGasLimit)), e.preVerificationGas !== void 0 && (t.preVerificationGas = D(e.preVerificationGas)), e.sender !== void 0 && (t.sender = e.sender), e.signature !== void 0 && (t.signature = e.signature), e.verificationGasLimit !== void 0 && (t.verificationGasLimit = D(e.verificationGasLimit)), e.authorization !== void 0 && (t.eip7702Auth = ar(e.authorization)), t;
}
function ar(e) {
	return {
		address: e.address,
		chainId: D(e.chainId),
		nonce: D(e.nonce),
		r: e.r ? D(BigInt(e.r), { size: 32 }) : O("0x", { size: 32 }),
		s: e.s ? D(BigInt(e.s), { size: 32 }) : O("0x", { size: 32 }),
		yParity: e.yParity === void 0 ? O("0x", { size: 32 }) : D(e.yParity, { size: 1 })
	};
}
// node_modules/viem/_esm/account-abstraction/actions/paymaster/getPaymasterData.js
async function or(e, t) {
	let { chainId: n, entryPointAddress: r, context: i, ...a } = t, o = ir(a), { paymaster: s, paymasterAndData: c, paymasterData: l, paymasterPostOpGasLimit: u, paymasterVerificationGasLimit: d } = await e.request({
		method: "pm_getPaymasterData",
		params: [
			{
				...o,
				callGasLimit: o.callGasLimit ?? "0x0",
				verificationGasLimit: o.verificationGasLimit ?? "0x0",
				preVerificationGas: o.preVerificationGas ?? "0x0"
			},
			r,
			D(n),
			i
		]
	});
	return {
		...s && { paymaster: s },
		...l && { paymasterData: l },
		...c && { paymasterAndData: c },
		...u && { paymasterPostOpGasLimit: _e(u) },
		...d && { paymasterVerificationGasLimit: _e(d) }
	};
}
// node_modules/viem/_esm/account-abstraction/actions/paymaster/getPaymasterStubData.js
async function sr(e, t) {
	let { chainId: n, entryPointAddress: r, context: i, ...a } = t, o = ir(a), { isFinal: s, paymaster: c, paymasterAndData: l, paymasterData: u, paymasterPostOpGasLimit: d, paymasterVerificationGasLimit: f, sponsor: p } = await e.request({
		method: "pm_getPaymasterStubData",
		params: [
			{
				...o,
				callGasLimit: o.callGasLimit ?? "0x0",
				verificationGasLimit: o.verificationGasLimit ?? "0x0",
				preVerificationGas: o.preVerificationGas ?? "0x0"
			},
			r,
			D(n),
			i
		]
	});
	return {
		...c && { paymaster: c },
		...u && { paymasterData: u },
		...l && { paymasterAndData: l },
		...d && { paymasterPostOpGasLimit: _e(d) },
		...f && { paymasterVerificationGasLimit: _e(f) },
		...s !== void 0 && { isFinal: s },
		...p && { sponsor: p }
	};
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/prepareUserOperation.js
var cr = [
	"factory",
	"fees",
	"gas",
	"paymaster",
	"nonce",
	"signature",
	"authorization"
];
async function lr(e, r) {
	let i = r, { account: a = e.account, dataSuffix: o = typeof e.dataSuffix == "string" ? e.dataSuffix : e.dataSuffix?.value, parameters: c = cr, stateOverride: u } = i;
	if (!a) throw new l();
	let d = b(a), f = e, p = i.paymaster ?? f?.paymaster, m = typeof p == "string" ? p : void 0, { getPaymasterStubData: h, getPaymasterData: g } = (() => {
		if (p === !0) return {
			getPaymasterStubData: (e) => t(f, sr, "getPaymasterStubData")(e),
			getPaymasterData: (e) => t(f, or, "getPaymasterData")(e)
		};
		if (typeof p == "object") {
			let { getPaymasterStubData: e, getPaymasterData: t } = p;
			return {
				getPaymasterStubData: t && e ? e : t,
				getPaymasterData: t && e ? t : void 0
			};
		}
		return {
			getPaymasterStubData: void 0,
			getPaymasterData: void 0
		};
	})(), _ = i.paymasterContext === void 0 ? f?.paymasterContext : i.paymasterContext, v = {
		...i,
		paymaster: m,
		sender: d.address
	}, [y, x, S, C, w] = await Promise.all([
		(async () => i.calls ? d.encodeCalls(i.calls.map((e) => {
			let t = e;
			return t.abi ? {
				data: ie(t),
				to: t.to,
				value: t.value
			} : t;
		})) : i.callData)(),
		(async () => {
			if (!c.includes("factory")) return;
			if (i.initCode) return { initCode: i.initCode };
			if (i.factory && i.factoryData) return {
				factory: i.factory,
				factoryData: i.factoryData
			};
			let { factory: e, factoryData: t } = await d.getFactoryArgs();
			return d.entryPoint.version === "0.6" ? { initCode: e && t ? ae([e, t]) : void 0 } : {
				factory: e,
				factoryData: t
			};
		})(),
		(async () => {
			if (c.includes("fees")) {
				if (typeof i.maxFeePerGas == "bigint" && typeof i.maxPriorityFeePerGas == "bigint") return v;
				if (f?.userOperation?.estimateFeesPerGas) {
					let e = await f.userOperation.estimateFeesPerGas({
						account: d,
						bundlerClient: f,
						userOperation: v
					});
					return {
						...v,
						...e
					};
				}
				try {
					let n = f.client ?? e, r = await t(n, s, "estimateFeesPerGas")({
						chain: n.chain,
						type: "eip1559"
					});
					return {
						maxFeePerGas: typeof i.maxFeePerGas == "bigint" ? i.maxFeePerGas : BigInt(2n * r.maxFeePerGas),
						maxPriorityFeePerGas: typeof i.maxPriorityFeePerGas == "bigint" ? i.maxPriorityFeePerGas : BigInt(2n * r.maxPriorityFeePerGas)
					};
				} catch {
					return;
				}
			}
		})(),
		(async () => {
			if (c.includes("nonce")) return typeof i.nonce == "bigint" ? i.nonce : d.getNonce();
		})(),
		(async () => {
			if (c.includes("authorization")) {
				if (typeof i.authorization == "object") return i.authorization;
				if (d.authorization && !await d.isDeployed()) return {
					...await He(d.client, d.authorization),
					r: "0xfffffffffffffffffffffffffffffff000000000000000000000000000000000",
					s: "0x7aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
					yParity: 1
				};
			}
		})()
	]);
	y !== void 0 && (v.callData = o ? ae([y, o.length % 2 ? `0x0${o.slice(2)}` : o]) : y), x !== void 0 && (v = {
		...v,
		...x
	}), S !== void 0 && (v = {
		...v,
		...S
	}), C !== void 0 && (v.nonce = C), w !== void 0 && (v.authorization = w), c.includes("signature") && (i.signature === void 0 ? v.signature = await d.getStubSignature(v) : v.signature = i.signature), d.entryPoint.version === "0.6" && !v.initCode && (v.initCode = "0x");
	let T;
	async function E() {
		return T || (e.chain ? e.chain.id : (T = await t(e, n, "getChainId")({}), T));
	}
	let ee = !1;
	if (c.includes("paymaster") && h && !m && !i.paymasterAndData) {
		let { isFinal: e = !1, sponsor: t, ...n } = await h({
			chainId: await E(),
			entryPointAddress: d.entryPoint.address,
			context: _,
			...v
		});
		ee = e, v = {
			...v,
			...n
		};
	}
	if (d.entryPoint.version === "0.6" && !v.paymasterAndData && (v.paymasterAndData = "0x"), c.includes("gas")) {
		if (d.userOperation?.estimateGas) {
			let e = await d.userOperation.estimateGas(v);
			v = {
				...v,
				...e
			};
		}
		if (v.callGasLimit === void 0 || v.preVerificationGas === void 0 || v.verificationGasLimit === void 0 || v.paymaster && v.paymasterPostOpGasLimit === void 0 || v.paymaster && v.paymasterVerificationGasLimit === void 0) {
			let e = await t(f, ur, "estimateUserOperationGas")({
				account: d,
				callGasLimit: 0n,
				preVerificationGas: 0n,
				verificationGasLimit: 0n,
				stateOverride: u,
				...v.paymaster ? {
					paymasterPostOpGasLimit: 0n,
					paymasterVerificationGasLimit: 0n
				} : {},
				...v
			});
			v = {
				...v,
				callGasLimit: v.callGasLimit ?? e.callGasLimit,
				preVerificationGas: v.preVerificationGas ?? e.preVerificationGas,
				verificationGasLimit: v.verificationGasLimit ?? e.verificationGasLimit,
				paymasterPostOpGasLimit: v.paymasterPostOpGasLimit ?? e.paymasterPostOpGasLimit,
				paymasterVerificationGasLimit: v.paymasterVerificationGasLimit ?? e.paymasterVerificationGasLimit
			};
		}
	}
	if (c.includes("paymaster") && g && !m && !i.paymasterAndData && !ee) {
		let e = await g({
			chainId: await E(),
			entryPointAddress: d.entryPoint.address,
			context: _,
			...v
		});
		v = {
			...v,
			...e
		};
	}
	return delete v.calls, delete v.parameters, delete v.paymasterContext, typeof v.paymaster != "string" && delete v.paymaster, v;
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/estimateUserOperationGas.js
async function ur(e, n) {
	let { account: r = e.account, entryPointAddress: i, stateOverride: a } = n;
	if (!r && !n.sender) throw new l();
	let o = r ? b(r) : void 0, s = Ce(a), c = o ? await t(e, lr, "prepareUserOperation")({
		...n,
		parameters: [
			"authorization",
			"factory",
			"fees",
			"nonce",
			"paymaster",
			"signature"
		]
	}) : n;
	try {
		let t = [ir(c), i ?? o?.entryPoint?.address];
		return rr(await e.request({
			method: "eth_estimateUserOperationGas",
			params: s ? [...t, s] : [...t]
		}));
	} catch (e) {
		let t = n.calls;
		throw er(e, {
			...c,
			...t ? { calls: t } : {}
		});
	}
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/getSupportedEntryPoints.js
function dr(e) {
	return e.request({ method: "eth_supportedEntryPoints" });
}
// node_modules/viem/_esm/account-abstraction/utils/formatters/userOperation.js
function fr(e) {
	let { eip7702Auth: t, ...n } = e, r = n;
	return t && (r.authorization = {
		address: t.address,
		chainId: Number(t.chainId),
		nonce: Number(t.nonce),
		r: t.r,
		s: t.s,
		yParity: Number(t.yParity)
	}), e.callGasLimit && (r.callGasLimit = BigInt(e.callGasLimit)), e.maxFeePerGas && (r.maxFeePerGas = BigInt(e.maxFeePerGas)), e.maxPriorityFeePerGas && (r.maxPriorityFeePerGas = BigInt(e.maxPriorityFeePerGas)), e.nonce && (r.nonce = BigInt(e.nonce)), e.paymasterPostOpGasLimit && (r.paymasterPostOpGasLimit = BigInt(e.paymasterPostOpGasLimit)), e.paymasterVerificationGasLimit && (r.paymasterVerificationGasLimit = BigInt(e.paymasterVerificationGasLimit)), e.preVerificationGas && (r.preVerificationGas = BigInt(e.preVerificationGas)), e.verificationGasLimit && (r.verificationGasLimit = BigInt(e.verificationGasLimit)), r;
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/getUserOperation.js
async function pr(e, { hash: t }) {
	let n = await e.request({
		method: "eth_getUserOperationByHash",
		params: [t]
	}, { dedupe: !0 });
	if (!n) throw new Xn({ hash: t });
	let { blockHash: r, blockNumber: i, entryPoint: a, transactionHash: o, userOperation: s } = n;
	return {
		blockHash: r ?? null,
		blockNumber: i ? BigInt(i) : null,
		entryPoint: a,
		transactionHash: o ?? null,
		userOperation: fr(s)
	};
}
// node_modules/viem/_esm/account-abstraction/utils/formatters/userOperationReceipt.js
function mr(e) {
	let t = { ...e };
	return e.actualGasCost && (t.actualGasCost = BigInt(e.actualGasCost)), e.actualGasUsed && (t.actualGasUsed = BigInt(e.actualGasUsed)), e.logs && (t.logs = e.logs.map((e) => i(e))), e.nonce && (t.nonce = BigInt(e.nonce)), e.receipt && (t.receipt = f(t.receipt)), t;
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/getUserOperationReceipt.js
async function hr(e, { hash: t }) {
	let n = await e.request({
		method: "eth_getUserOperationReceipt",
		params: [t]
	}, { dedupe: !0 });
	if (!n) throw new Yn({ hash: t });
	return mr(n);
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/sendUserOperation.js
async function gr(e, n) {
	let { account: r = e.account, entryPointAddress: i } = n;
	if (!r && !n.sender) throw new l();
	let a = r ? b(r) : void 0, o = a ? await t(e, lr, "prepareUserOperation")(n) : n, s = n.signature || await a?.signUserOperation?.(o), c = ir({
		...o,
		signature: s
	});
	try {
		return await e.request({
			method: "eth_sendUserOperation",
			params: [c, i ?? a?.entryPoint?.address]
		}, { retryCount: 0 });
	} catch (e) {
		let t = n.calls;
		throw er(e, {
			...o,
			...t ? { calls: t } : {},
			signature: s
		});
	}
}
// node_modules/viem/_esm/account-abstraction/actions/bundler/waitForUserOperationReceipt.js
function _r(e, n) {
	let { hash: r, pollingInterval: i = e.pollingInterval, retryCount: o, timeout: s = 12e4 } = n, c = 0, l = x([
		"waitForUserOperationReceipt",
		e.uid,
		r
	]), u;
	return new Promise((n, d) => {
		u = v(l, {
			resolve: n,
			reject: d
		}, (n) => {
			let l = (e) => {
				f(), e(), u();
			}, d = s ? setTimeout(() => l(() => n.reject(new Zn({ hash: r }))), s) : void 0, f = a(async () => {
				o && c >= o && (clearTimeout(d), l(() => n.reject(new Zn({ hash: r }))));
				try {
					let i = await t(e, hr, "getUserOperationReceipt")({ hash: r });
					clearTimeout(d), l(() => n.resolve(i));
				} catch (e) {
					let t = e;
					t.name !== "UserOperationReceiptNotFoundError" && (clearTimeout(d), l(() => n.reject(t)));
				}
				c++;
			}, {
				emitOnBegin: !0,
				interval: i
			});
			return f;
		});
	}).finally(() => u());
}
// node_modules/viem/_esm/account-abstraction/clients/decorators/bundler.js
function vr(e) {
	return {
		estimateUserOperationGas: (t) => ur(e, t),
		getChainId: () => n(e),
		getSupportedEntryPoints: () => dr(e),
		getUserOperation: (t) => pr(e, t),
		getUserOperationReceipt: (t) => hr(e, t),
		prepareUserOperation: (t) => lr(e, t),
		sendUserOperation: (t) => gr(e, t),
		waitForUserOperationReceipt: (t) => _r(e, t)
	};
}
// node_modules/viem/_esm/account-abstraction/clients/createBundlerClient.js
function yr(e) {
	let { client: t, dataSuffix: n, key: r = "bundler", name: i = "Bundler Client", paymaster: a, paymasterContext: o, transport: s, userOperation: c } = e;
	return Object.assign(m({
		...e,
		chain: e.chain ?? t?.chain,
		key: r,
		name: i,
		transport: s,
		type: "bundlerClient"
	}), {
		client: t,
		dataSuffix: n ?? t?.dataSuffix,
		paymaster: a,
		paymasterContext: o,
		userOperation: c
	}).extend(vr);
}
// node_modules/ox/_esm/core/version.js
var br = "0.1.1";
// node_modules/ox/_esm/core/internal/errors.js
function xr() {
	return br;
}
// node_modules/ox/_esm/core/Errors.js
var P = class e extends Error {
	constructor(t, n = {}) {
		let r = (() => {
			if (n.cause instanceof e) {
				if (n.cause.details) return n.cause.details;
				if (n.cause.shortMessage) return n.cause.shortMessage;
			}
			return n.cause?.message ? n.cause.message : n.details;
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
			value: `ox@${xr()}`
		}), this.cause = n.cause, this.details = r, this.docs = a, this.docsPath = i, this.shortMessage = t;
	}
	walk(e) {
		return Sr(this, e);
	}
};
function Sr(e, t) {
	return t?.(e) ? e : e && typeof e == "object" && "cause" in e && e.cause ? Sr(e.cause, t) : t ? null : e;
}
// node_modules/ox/node_modules/@noble/hashes/esm/utils.js
function Cr(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function wr(e, ...t) {
	if (!Cr(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function Tr(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function Er(e, t) {
	wr(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
function Dr(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function Or(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
function F(e, t) {
	return e << 32 - t | e >>> t;
}
function kr(e) {
	if (typeof e != "string") throw Error("string expected");
	return new Uint8Array(new TextEncoder().encode(e));
}
function Ar(e) {
	return typeof e == "string" && (e = kr(e)), wr(e), e;
}
var jr = class {};
function Mr(e) {
	let t = (t) => e().update(Ar(t)).digest(), n = e();
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = () => e(), t;
}
// node_modules/ox/node_modules/@noble/hashes/esm/_md.js
function Nr(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
function Pr(e, t, n) {
	return e & t ^ ~e & n;
}
function Fr(e, t, n) {
	return e & t ^ e & n ^ t & n;
}
var Ir = class extends jr {
	constructor(e, t, n, r) {
		super(), this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.buffer = new Uint8Array(e), this.view = Or(this.buffer);
	}
	update(e) {
		Tr(this), e = Ar(e), wr(e);
		let { view: t, buffer: n, blockLen: r } = this, i = e.length;
		for (let a = 0; a < i;) {
			let o = Math.min(r - this.pos, i - a);
			if (o === r) {
				let t = Or(e);
				for (; r <= i - a; a += r) this.process(t, a);
			} else n.set(e.subarray(a, a + o), this.pos), this.pos += o, a += o, this.pos === r && (this.process(t, 0), this.pos = 0);
		}
		return this.length += e.length, this.roundClean(), this;
	}
	digestInto(e) {
		Tr(this), Er(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, Dr(this.buffer.subarray(a)), this.padOffset > r - a && (this.process(n, 0), a = 0);
		for (let e = a; e < r; e++) t[e] = 0;
		Nr(n, r - 8, BigInt(this.length * 8), i), this.process(n, 0);
		let o = Or(e), s = this.outputLen;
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
}, I = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]), Lr = /* @__PURE__ */ Uint32Array.from([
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
]), L = /* @__PURE__ */ new Uint32Array(64), Rr = class extends Ir {
	constructor(e = 32) {
		super(64, e, 8, !1), this.A = I[0] | 0, this.B = I[1] | 0, this.C = I[2] | 0, this.D = I[3] | 0, this.E = I[4] | 0, this.F = I[5] | 0, this.G = I[6] | 0, this.H = I[7] | 0;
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
		for (let n = 0; n < 16; n++, t += 4) L[n] = e.getUint32(t, !1);
		for (let e = 16; e < 64; e++) {
			let t = L[e - 15], n = L[e - 2], r = F(t, 7) ^ F(t, 18) ^ t >>> 3, i = F(n, 17) ^ F(n, 19) ^ n >>> 10;
			L[e] = i + L[e - 7] + r + L[e - 16] | 0;
		}
		let { A: n, B: r, C: i, D: a, E: o, F: s, G: c, H: l } = this;
		for (let e = 0; e < 64; e++) {
			let t = F(o, 6) ^ F(o, 11) ^ F(o, 25), u = l + t + Pr(o, s, c) + Lr[e] + L[e] | 0, d = (F(n, 2) ^ F(n, 13) ^ F(n, 22)) + Fr(n, r, i) | 0;
			l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		}
		n = n + this.A | 0, r = r + this.B | 0, i = i + this.C | 0, a = a + this.D | 0, o = o + this.E | 0, s = s + this.F | 0, c = c + this.G | 0, l = l + this.H | 0, this.set(n, r, i, a, o, s, c, l);
	}
	roundClean() {
		Dr(L);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0), Dr(this.buffer);
	}
}, zr = /* @__PURE__ */ Mr(() => new Rr()), Br = /* @__PURE__ */ e({
	aInRange: () => li,
	abool: () => Kr,
	abytes: () => Gr,
	bitGet: () => di,
	bitLen: () => ui,
	bitMask: () => pi,
	bitSet: () => fi,
	bytesToHex: () => Jr,
	bytesToNumberBE: () => $r,
	bytesToNumberLE: () => ei,
	concatBytes: () => ii,
	createHmacDrbg: () => gi,
	ensureBytes: () => z,
	equalBytes: () => ai,
	hexToBytes: () => Qr,
	hexToNumber: () => Xr,
	inRange: () => ci,
	isBytes: () => Wr,
	memoized: () => bi,
	notImplemented: () => yi,
	numberToBytesBE: () => ti,
	numberToBytesLE: () => ni,
	numberToHexUnpadded: () => Yr,
	numberToVarBytesBE: () => ri,
	utf8ToBytes: () => oi,
	validateObject: () => vi
}), Vr = /* @__PURE__ */ BigInt(0), Hr = /* @__PURE__ */ BigInt(1), Ur = /* @__PURE__ */ BigInt(2);
function Wr(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function Gr(e) {
	if (!Wr(e)) throw Error("Uint8Array expected");
}
function Kr(e, t) {
	if (typeof t != "boolean") throw Error(e + " boolean expected, got " + t);
}
var qr = /* @__PURE__ */ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function Jr(e) {
	Gr(e);
	let t = "";
	for (let n = 0; n < e.length; n++) t += qr[e[n]];
	return t;
}
function Yr(e) {
	let t = e.toString(16);
	return t.length & 1 ? "0" + t : t;
}
function Xr(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	return e === "" ? Vr : BigInt("0x" + e);
}
var R = {
	_0: 48,
	_9: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Zr(e) {
	if (e >= R._0 && e <= R._9) return e - R._0;
	if (e >= R.A && e <= R.F) return e - (R.A - 10);
	if (e >= R.a && e <= R.f) return e - (R.a - 10);
}
function Qr(e) {
	if (typeof e != "string") throw Error("hex string expected, got " + typeof e);
	let t = e.length, n = t / 2;
	if (t % 2) throw Error("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = Zr(e.charCodeAt(i)), a = Zr(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw Error("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function $r(e) {
	return Xr(Jr(e));
}
function ei(e) {
	return Gr(e), Xr(Jr(Uint8Array.from(e).reverse()));
}
function ti(e, t) {
	return Qr(e.toString(16).padStart(t * 2, "0"));
}
function ni(e, t) {
	return ti(e, t).reverse();
}
function ri(e) {
	return Qr(Yr(e));
}
function z(e, t, n) {
	let r;
	if (typeof t == "string") try {
		r = Qr(t);
	} catch (t) {
		throw Error(e + " must be hex string or Uint8Array, cause: " + t);
	}
	else if (Wr(t)) r = Uint8Array.from(t);
	else throw Error(e + " must be hex string or Uint8Array");
	let i = r.length;
	if (typeof n == "number" && i !== n) throw Error(e + " of length " + n + " expected, got " + i);
	return r;
}
function ii(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		Gr(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
function ai(e, t) {
	if (e.length !== t.length) return !1;
	let n = 0;
	for (let r = 0; r < e.length; r++) n |= e[r] ^ t[r];
	return n === 0;
}
function oi(e) {
	if (typeof e != "string") throw Error("string expected");
	return new Uint8Array(new TextEncoder().encode(e));
}
var si = (e) => typeof e == "bigint" && Vr <= e;
function ci(e, t, n) {
	return si(e) && si(t) && si(n) && t <= e && e < n;
}
function li(e, t, n, r) {
	if (!ci(t, n, r)) throw Error("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function ui(e) {
	let t = 0;
	for (; e > Vr; e >>= Hr, t += 1);
	return t;
}
function di(e, t) {
	return e >> BigInt(t) & Hr;
}
function fi(e, t, n) {
	return e | (n ? Hr : Vr) << BigInt(t);
}
var pi = (e) => (Ur << BigInt(e - 1)) - Hr, mi = (e) => new Uint8Array(e), hi = (e) => Uint8Array.from(e);
function gi(e, t, n) {
	if (typeof e != "number" || e < 2) throw Error("hashLen must be a number");
	if (typeof t != "number" || t < 2) throw Error("qByteLen must be a number");
	if (typeof n != "function") throw Error("hmacFn must be a function");
	let r = mi(e), i = mi(e), a = 0, o = () => {
		r.fill(1), i.fill(0), a = 0;
	}, s = (...e) => n(i, r, ...e), c = (e = mi()) => {
		i = s(hi([0]), e), r = s(), e.length !== 0 && (i = s(hi([1]), e), r = s());
	}, l = () => {
		if (a++ >= 1e3) throw Error("drbg: tried 1000 values");
		let e = 0, n = [];
		for (; e < t;) {
			r = s();
			let t = r.slice();
			n.push(t), e += r.length;
		}
		return ii(...n);
	};
	return (e, t) => {
		o(), c(e);
		let n;
		for (; !(n = t(l()));) c();
		return o(), n;
	};
}
var _i = {
	bigint: (e) => typeof e == "bigint",
	function: (e) => typeof e == "function",
	boolean: (e) => typeof e == "boolean",
	string: (e) => typeof e == "string",
	stringOrUint8Array: (e) => typeof e == "string" || Wr(e),
	isSafeInteger: (e) => Number.isSafeInteger(e),
	array: (e) => Array.isArray(e),
	field: (e, t) => t.Fp.isValid(e),
	hash: (e) => typeof e == "function" && Number.isSafeInteger(e.outputLen)
};
function vi(e, t, n = {}) {
	let r = (t, n, r) => {
		let i = _i[n];
		if (typeof i != "function") throw Error("invalid validator function");
		let a = e[t];
		if (!(r && a === void 0) && !i(a, e)) throw Error("param " + String(t) + " is invalid. Expected " + n + ", got " + a);
	};
	for (let [e, n] of Object.entries(t)) r(e, n, !1);
	for (let [e, t] of Object.entries(n)) r(e, t, !0);
	return e;
}
var yi = () => {
	throw Error("not implemented");
};
function bi(e) {
	let t = /* @__PURE__ */ new WeakMap();
	return (n, ...r) => {
		let i = t.get(n);
		if (i !== void 0) return i;
		let a = e(n, ...r);
		return t.set(n, a), a;
	};
}
// node_modules/ox/_esm/core/Json.js
var xi = "#__bigint";
function Si(e, t, n) {
	return JSON.stringify(e, (e, n) => typeof t == "function" ? t(e, n) : typeof n == "bigint" ? n.toString() + xi : n, n);
}
// node_modules/ox/_esm/core/internal/bytes.js
function Ci(e, t) {
	if (Qi(e) > t) throw new ra({
		givenSize: Qi(e),
		maxSize: t
	});
}
function wi(e, t) {
	if (typeof t == "number" && t > 0 && t > Qi(e) - 1) throw new ia({
		offset: t,
		position: "start",
		size: Qi(e)
	});
}
function Ti(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && Qi(e) !== n - t) throw new ia({
		offset: n,
		position: "end",
		size: Qi(e)
	});
}
var B = {
	zero: 48,
	nine: 57,
	A: 65,
	F: 70,
	a: 97,
	f: 102
};
function Ei(e) {
	if (e >= B.zero && e <= B.nine) return e - B.zero;
	if (e >= B.A && e <= B.F) return e - (B.A - 10);
	if (e >= B.a && e <= B.f) return e - (B.a - 10);
}
// node_modules/ox/_esm/core/internal/hex.js
function Di(e, t) {
	if (U(e) > t) throw new Gi({
		givenSize: U(e),
		maxSize: t
	});
}
function Oi(e, t) {
	if (typeof t == "number" && t > 0 && t > U(e) - 1) throw new Ki({
		offset: t,
		position: "start",
		size: U(e)
	});
}
function ki(e, t, n) {
	if (typeof t == "number" && typeof n == "number" && U(e) !== n - t) throw new Ki({
		offset: n,
		position: "end",
		size: U(e)
	});
}
function Ai(e, t = {}) {
	let { dir: n, size: r = 32 } = t;
	if (r === 0) return e;
	let i = e.replace("0x", "");
	if (i.length > r * 2) throw new qi({
		size: Math.ceil(i.length / 2),
		targetSize: r,
		type: "Hex"
	});
	return `0x${i[n === "right" ? "padEnd" : "padStart"](r * 2, "0")}`;
}
// node_modules/ox/_esm/core/Hex.js
var ji = /*#__PURE__*/ new TextEncoder(), Mi = /*#__PURE__*/ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function Ni(e, t = {}) {
	let { strict: n = !1 } = t;
	if (!e || typeof e != "string") throw new Ui(e);
	if (n && !/^0x[0-9a-fA-F]*$/.test(e) || !e.startsWith("0x")) throw new Wi(e);
}
function Pi(...e) {
	return `0x${e.reduce((e, t) => e + t.replace("0x", ""), "")}`;
}
function Fi(e) {
	return e instanceof Uint8Array ? Ii(e) : Array.isArray(e) ? Ii(new Uint8Array(e)) : e;
}
function Ii(e, t = {}) {
	let n = "";
	for (let t = 0; t < e.length; t++) n += Mi[e[t]];
	let r = `0x${n}`;
	return typeof t.size == "number" ? (Di(r, t.size), zi(r, t.size)) : r;
}
function V(e, t = {}) {
	let { signed: n, size: r } = t, i = BigInt(e), a;
	r ? a = n ? (1n << BigInt(r) * 8n - 1n) - 1n : 2n ** (BigInt(r) * 8n) - 1n : typeof e == "number" && (a = BigInt(2 ** 53 - 1));
	let o = typeof a == "bigint" && n ? -a - 1n : 0;
	if (a && i > a || i < o) {
		let t = typeof e == "bigint" ? "n" : "";
		throw new Hi({
			max: a ? `${a}${t}` : void 0,
			min: `${o}${t}`,
			signed: n,
			size: r,
			value: `${e}${t}`
		});
	}
	let s = `0x${(n && i < 0 ? (1n << BigInt(r * 8)) + BigInt(i) : i).toString(16)}`;
	return r ? Ri(s, r) : s;
}
function Li(e, t = {}) {
	return Ii(ji.encode(e), t);
}
function Ri(e, t) {
	return Ai(e, {
		dir: "left",
		size: t
	});
}
function zi(e, t) {
	return Ai(e, {
		dir: "right",
		size: t
	});
}
function H(e, t, n, r = {}) {
	let { strict: i } = r;
	Oi(e, t);
	let a = `0x${e.replace("0x", "").slice((t ?? 0) * 2, (n ?? e.length) * 2)}`;
	return i && ki(a, t, n), a;
}
function U(e) {
	return Math.ceil((e.length - 2) / 2);
}
function Bi(e, t = {}) {
	let { signed: n } = t;
	t.size && Di(e, t.size);
	let r = BigInt(e);
	if (!n) return r;
	let i = (e.length - 2) / 2, a = (1n << BigInt(i) * 8n) - 1n;
	return r <= a >> 1n ? r : r - a - 1n;
}
function Vi(e, t = {}) {
	let { strict: n = !1 } = t;
	try {
		return Ni(e, { strict: n }), !0;
	} catch {
		return !1;
	}
}
var Hi = class extends P {
	constructor({ max: e, min: t, signed: n, size: r, value: i }) {
		super(`Number \`${i}\` is not in safe${r ? ` ${r * 8}-bit` : ""}${n ? " signed" : " unsigned"} integer range ${e ? `(\`${t}\` to \`${e}\`)` : `(above \`${t}\`)`}`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.IntegerOutOfRangeError"
		});
	}
}, Ui = class extends P {
	constructor(e) {
		super(`Value \`${typeof e == "object" ? Si(e) : e}\` of type \`${typeof e}\` is an invalid hex type.`, { metaMessages: ["Hex types must be represented as `\"0x${string}\"`."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexTypeError"
		});
	}
}, Wi = class extends P {
	constructor(e) {
		super(`Value \`${e}\` is an invalid hex value.`, { metaMessages: ["Hex values must start with `\"0x\"` and contain only hexadecimal characters (0-9, a-f, A-F)."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.InvalidHexValueError"
		});
	}
}, Gi = class extends P {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeOverflowError"
		});
	}
}, Ki = class extends P {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset \`${e}\` is out-of-bounds (size: \`${n}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SliceOffsetOutOfBoundsError"
		});
	}
}, qi = class extends P {
	constructor({ size: e, targetSize: t, type: n }) {
		super(`${n.charAt(0).toUpperCase()}${n.slice(1).toLowerCase()} size (\`${e}\`) exceeds padding size (\`${t}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Hex.SizeExceedsPaddingSizeError"
		});
	}
};
// node_modules/ox/_esm/core/Bytes.js
function Ji(e) {
	if (!(e instanceof Uint8Array) && (!e || typeof e != "object" || !("BYTES_PER_ELEMENT" in e) || e.BYTES_PER_ELEMENT !== 1 || e.constructor.name !== "Uint8Array")) throw new na(e);
}
function Yi(e) {
	return e instanceof Uint8Array ? e : typeof e == "string" ? Zi(e) : Xi(e);
}
function Xi(e) {
	return e instanceof Uint8Array ? e : new Uint8Array(e);
}
function Zi(e, t = {}) {
	let { size: n } = t, r = e;
	n && (Di(e, n), r = zi(e, n));
	let i = r.slice(2);
	i.length % 2 && (i = `0${i}`);
	let a = i.length / 2, o = new Uint8Array(a);
	for (let e = 0, t = 0; e < a; e++) {
		let n = Ei(i.charCodeAt(t++)), r = Ei(i.charCodeAt(t++));
		if (n === void 0 || r === void 0) throw new P(`Invalid byte sequence ("${i[t - 2]}${i[t - 1]}" in "${i}").`);
		o[e] = n * 16 + r;
	}
	return o;
}
function Qi(e) {
	return e.length;
}
function $i(e, t, n, r = {}) {
	let { strict: i } = r;
	wi(e, t);
	let a = e.slice(t, n);
	return i && Ti(a, t, n), a;
}
function ea(e, t = {}) {
	let { size: n } = t;
	return n !== void 0 && Ci(e, n), Bi(Ii(e, t), t);
}
function ta(e) {
	try {
		return Ji(e), !0;
	} catch {
		return !1;
	}
}
var na = class extends P {
	constructor(e) {
		super(`Value \`${typeof e == "object" ? Si(e) : e}\` of type \`${typeof e}\` is an invalid Bytes value.`, { metaMessages: ["Bytes values must be of type `Bytes`."] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.InvalidBytesTypeError"
		});
	}
}, ra = class extends P {
	constructor({ givenSize: e, maxSize: t }) {
		super(`Size cannot exceed \`${t}\` bytes. Given size: \`${e}\` bytes.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SizeOverflowError"
		});
	}
}, ia = class extends P {
	constructor({ offset: e, position: t, size: n }) {
		super(`Slice ${t === "start" ? "starting" : "ending"} at offset \`${e}\` is out-of-bounds (size: \`${n}\`).`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Bytes.SliceOffsetOutOfBoundsError"
		});
	}
};
// node_modules/ox/_esm/core/Hash.js
function aa(e, t = {}) {
	let { as: n = typeof e == "string" ? "Hex" : "Bytes" } = t, r = zr(Yi(e));
	return n === "Bytes" ? r : Ii(r);
}
// node_modules/ox/_esm/core/PublicKey.js
function oa(e, t = {}) {
	let { compressed: n } = t, { prefix: r, x: i, y: a } = e;
	if (n === !1 || typeof i == "bigint" && typeof a == "bigint") {
		if (r !== 4) throw new fa({
			prefix: r,
			cause: new ma()
		});
	} else if (n === !0 || typeof i == "bigint" && a === void 0) {
		if (r !== 3 && r !== 2) throw new fa({
			prefix: r,
			cause: new pa()
		});
	} else throw new da({ publicKey: e });
}
function sa(e) {
	let t = (() => {
		if (Vi(e)) return la(e);
		if (ta(e)) return ca(e);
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
	return oa(t), t;
}
function ca(e) {
	return la(Ii(e));
}
function la(e) {
	if (e.length !== 132 && e.length !== 130 && e.length !== 68) throw new ha({ publicKey: e });
	return e.length === 130 ? {
		prefix: 4,
		x: BigInt(H(e, 0, 32)),
		y: BigInt(H(e, 32, 64))
	} : e.length === 132 ? {
		prefix: Number(H(e, 0, 1)),
		x: BigInt(H(e, 1, 33)),
		y: BigInt(H(e, 33, 65))
	} : {
		prefix: Number(H(e, 0, 1)),
		x: BigInt(H(e, 1, 33))
	};
}
function ua(e, t = {}) {
	oa(e);
	let { prefix: n, x: r, y: i } = e, { includePrefix: a = !0 } = t;
	return Pi(a ? V(n, { size: 1 }) : "0x", V(r, { size: 32 }), typeof i == "bigint" ? V(i, { size: 32 }) : "0x");
}
var da = class extends P {
	constructor({ publicKey: e }) {
		super(`Value \`${Si(e)}\` is not a valid public key.`, { metaMessages: [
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
}, fa = class extends P {
	constructor({ prefix: e, cause: t }) {
		super(`Prefix "${e}" is invalid.`, { cause: t }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidPrefixError"
		});
	}
}, pa = class extends P {
	constructor() {
		super("Prefix must be 2 or 3 for compressed public keys."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidCompressedPrefixError"
		});
	}
}, ma = class extends P {
	constructor() {
		super("Prefix must be 4 for uncompressed public keys."), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidUncompressedPrefixError"
		});
	}
}, ha = class extends P {
	constructor({ publicKey: e }) {
		super(`Value \`${e}\` is an invalid public key size.`, { metaMessages: ["Expected: 33 bytes (compressed + prefix), 64 bytes (uncompressed) or 65 bytes (uncompressed + prefix).", `Received ${U(Fi(e))} bytes.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "PublicKey.InvalidSerializedSizeError"
		});
	}
};
2n ** (8n - 1n) - 1n, 2n ** (16n - 1n) - 1n, 2n ** (24n - 1n) - 1n, 2n ** (32n - 1n) - 1n, 2n ** (40n - 1n) - 1n, 2n ** (48n - 1n) - 1n, 2n ** (56n - 1n) - 1n, 2n ** (64n - 1n) - 1n, 2n ** (72n - 1n) - 1n, 2n ** (80n - 1n) - 1n, 2n ** (88n - 1n) - 1n, 2n ** (96n - 1n) - 1n, 2n ** (104n - 1n) - 1n, 2n ** (112n - 1n) - 1n, 2n ** (120n - 1n) - 1n, 2n ** (128n - 1n) - 1n, 2n ** (136n - 1n) - 1n, 2n ** (144n - 1n) - 1n, 2n ** (152n - 1n) - 1n, 2n ** (160n - 1n) - 1n, 2n ** (168n - 1n) - 1n, 2n ** (176n - 1n) - 1n, 2n ** (184n - 1n) - 1n, 2n ** (192n - 1n) - 1n, 2n ** (200n - 1n) - 1n, 2n ** (208n - 1n) - 1n, 2n ** (216n - 1n) - 1n, 2n ** (224n - 1n) - 1n, 2n ** (232n - 1n) - 1n, 2n ** (240n - 1n) - 1n, 2n ** (248n - 1n) - 1n, 2n ** (256n - 1n) - 1n, -(2n ** (8n - 1n)), -(2n ** (16n - 1n)), -(2n ** (24n - 1n)), -(2n ** (32n - 1n)), -(2n ** (40n - 1n)), -(2n ** (48n - 1n)), -(2n ** (56n - 1n)), -(2n ** (64n - 1n)), -(2n ** (72n - 1n)), -(2n ** (80n - 1n)), -(2n ** (88n - 1n)), -(2n ** (96n - 1n)), -(2n ** (104n - 1n)), -(2n ** (112n - 1n)), -(2n ** (120n - 1n)), -(2n ** (128n - 1n)), -(2n ** (136n - 1n)), -(2n ** (144n - 1n)), -(2n ** (152n - 1n)), -(2n ** (160n - 1n)), -(2n ** (168n - 1n)), -(2n ** (176n - 1n)), -(2n ** (184n - 1n)), -(2n ** (192n - 1n)), -(2n ** (200n - 1n)), -(2n ** (208n - 1n)), -(2n ** (216n - 1n)), -(2n ** (224n - 1n)), -(2n ** (232n - 1n)), -(2n ** (240n - 1n)), -(2n ** (248n - 1n)), -(2n ** (256n - 1n));
var ga = 2n ** 256n - 1n;
// node_modules/@noble/curves/node_modules/@noble/hashes/esm/_assert.js
function _a(e) {
	if (!Number.isSafeInteger(e) || e < 0) throw Error("positive integer expected, got " + e);
}
function va(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array";
}
function ya(e, ...t) {
	if (!va(e)) throw Error("Uint8Array expected");
	if (t.length > 0 && !t.includes(e.length)) throw Error("Uint8Array expected of length " + t + ", got length=" + e.length);
}
function ba(e) {
	if (typeof e != "function" || typeof e.create != "function") throw Error("Hash should be wrapped by utils.wrapConstructor");
	_a(e.outputLen), _a(e.blockLen);
}
function xa(e, t = !0) {
	if (e.destroyed) throw Error("Hash instance has been destroyed");
	if (t && e.finished) throw Error("Hash#digest() has already been called");
}
function Sa(e, t) {
	ya(e);
	let n = t.outputLen;
	if (e.length < n) throw Error("digestInto() expects output buffer of length at least " + n);
}
// node_modules/@noble/curves/node_modules/@noble/hashes/esm/crypto.js
var Ca = typeof globalThis == "object" && "crypto" in globalThis ? globalThis.crypto : void 0, wa = (e) => new DataView(e.buffer, e.byteOffset, e.byteLength), W = (e, t) => e << 32 - t | e >>> t;
function Ta(e) {
	if (typeof e != "string") throw Error("utf8ToBytes expected string, got " + typeof e);
	return new Uint8Array(new TextEncoder().encode(e));
}
function Ea(e) {
	return typeof e == "string" && (e = Ta(e)), ya(e), e;
}
function Da(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		ya(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
var Oa = class {
	clone() {
		return this._cloneInto();
	}
};
function ka(e) {
	let t = (t) => e().update(Ea(t)).digest(), n = e();
	return t.outputLen = n.outputLen, t.blockLen = n.blockLen, t.create = () => e(), t;
}
function Aa(e = 32) {
	if (Ca && typeof Ca.getRandomValues == "function") return Ca.getRandomValues(new Uint8Array(e));
	if (Ca && typeof Ca.randomBytes == "function") return Ca.randomBytes(e);
	throw Error("crypto.getRandomValues must be defined");
}
// node_modules/@noble/curves/node_modules/@noble/hashes/esm/_md.js
function ja(e, t, n, r) {
	if (typeof e.setBigUint64 == "function") return e.setBigUint64(t, n, r);
	let i = BigInt(32), a = BigInt(0xffffffff), o = Number(n >> i & a), s = Number(n & a), c = r ? 4 : 0, l = r ? 0 : 4;
	e.setUint32(t + c, o, r), e.setUint32(t + l, s, r);
}
var Ma = (e, t, n) => e & t ^ ~e & n, Na = (e, t, n) => e & t ^ e & n ^ t & n, Pa = class extends Oa {
	constructor(e, t, n, r) {
		super(), this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.finished = !1, this.length = 0, this.pos = 0, this.destroyed = !1, this.buffer = new Uint8Array(e), this.view = wa(this.buffer);
	}
	update(e) {
		xa(this);
		let { view: t, buffer: n, blockLen: r } = this;
		e = Ea(e);
		let i = e.length;
		for (let a = 0; a < i;) {
			let o = Math.min(r - this.pos, i - a);
			if (o === r) {
				let t = wa(e);
				for (; r <= i - a; a += r) this.process(t, a);
			} else n.set(e.subarray(a, a + o), this.pos), this.pos += o, a += o, this.pos === r && (this.process(t, 0), this.pos = 0);
		}
		return this.length += e.length, this.roundClean(), this;
	}
	digestInto(e) {
		xa(this), Sa(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, this.buffer.subarray(a).fill(0), this.padOffset > r - a && (this.process(n, 0), a = 0);
		for (let e = a; e < r; e++) t[e] = 0;
		ja(n, r - 8, BigInt(this.length * 8), i), this.process(n, 0);
		let o = wa(e), s = this.outputLen;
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
}, Fa = /* @__PURE__ */ new Uint32Array([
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
]), G = /* @__PURE__ */ new Uint32Array([
	0x6a09e667,
	0xbb67ae85,
	0x3c6ef372,
	0xa54ff53a,
	0x510e527f,
	0x9b05688c,
	528734635,
	0x5be0cd19
]), K = /* @__PURE__ */ new Uint32Array(64), Ia = class extends Pa {
	constructor() {
		super(64, 32, 8, !1), this.A = G[0] | 0, this.B = G[1] | 0, this.C = G[2] | 0, this.D = G[3] | 0, this.E = G[4] | 0, this.F = G[5] | 0, this.G = G[6] | 0, this.H = G[7] | 0;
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
		for (let n = 0; n < 16; n++, t += 4) K[n] = e.getUint32(t, !1);
		for (let e = 16; e < 64; e++) {
			let t = K[e - 15], n = K[e - 2], r = W(t, 7) ^ W(t, 18) ^ t >>> 3, i = W(n, 17) ^ W(n, 19) ^ n >>> 10;
			K[e] = i + K[e - 7] + r + K[e - 16] | 0;
		}
		let { A: n, B: r, C: i, D: a, E: o, F: s, G: c, H: l } = this;
		for (let e = 0; e < 64; e++) {
			let t = W(o, 6) ^ W(o, 11) ^ W(o, 25), u = l + t + Ma(o, s, c) + Fa[e] + K[e] | 0, d = (W(n, 2) ^ W(n, 13) ^ W(n, 22)) + Na(n, r, i) | 0;
			l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		}
		n = n + this.A | 0, r = r + this.B | 0, i = i + this.C | 0, a = a + this.D | 0, o = o + this.E | 0, s = s + this.F | 0, c = c + this.G | 0, l = l + this.H | 0, this.set(n, r, i, a, o, s, c, l);
	}
	roundClean() {
		K.fill(0);
	}
	destroy() {
		this.set(0, 0, 0, 0, 0, 0, 0, 0), this.buffer.fill(0);
	}
}, La = /* @__PURE__ */ ka(() => new Ia()), Ra = class extends Oa {
	constructor(e, t) {
		super(), this.finished = !1, this.destroyed = !1, ba(e);
		let n = Ea(t);
		if (this.iHash = e.create(), typeof this.iHash.update != "function") throw Error("Expected instance of class which extends utils.Hash");
		this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
		let r = this.blockLen, i = new Uint8Array(r);
		i.set(n.length > r ? e.create().update(n).digest() : n);
		for (let e = 0; e < i.length; e++) i[e] ^= 54;
		this.iHash.update(i), this.oHash = e.create();
		for (let e = 0; e < i.length; e++) i[e] ^= 106;
		this.oHash.update(i), i.fill(0);
	}
	update(e) {
		return xa(this), this.iHash.update(e), this;
	}
	digestInto(e) {
		xa(this), ya(e, this.outputLen), this.finished = !0, this.iHash.digestInto(e), this.oHash.update(e), this.oHash.digestInto(e), this.destroy();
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
	destroy() {
		this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
	}
}, za = (e, t, n) => new Ra(e, t).update(n).digest();
za.create = (e, t) => new Ra(e, t);
// node_modules/@noble/curves/esm/abstract/modular.js
var q = BigInt(0), J = BigInt(1), Ba = /* @__PURE__ */ BigInt(2), Va = /* @__PURE__ */ BigInt(3), Ha = /* @__PURE__ */ BigInt(4), Ua = /* @__PURE__ */ BigInt(5), Wa = /* @__PURE__ */ BigInt(8), Ga = /* @__PURE__ */ BigInt(16);
function Y(e, t) {
	let n = e % t;
	return n >= q ? n : t + n;
}
function Ka(e, t, n) {
	if (t < q) throw Error("invalid exponent, negatives unsupported");
	if (n <= q) throw Error("invalid modulus");
	if (n === J) return q;
	let r = J;
	for (; t > q;) t & J && (r = r * e % n), e = e * e % n, t >>= J;
	return r;
}
function X(e, t, n) {
	let r = e;
	for (; t-- > q;) r *= r, r %= n;
	return r;
}
function qa(e, t) {
	if (e === q) throw Error("invert: expected non-zero number");
	if (t <= q) throw Error("invert: expected positive modulus, got " + t);
	let n = Y(e, t), r = t, i = q, a = J, o = J, s = q;
	for (; n !== q;) {
		let e = r / n, t = r % n, c = i - o * e, l = a - s * e;
		r = n, n = t, i = o, a = s, o = c, s = l;
	}
	if (r !== J) throw Error("invert: does not exist");
	return Y(i, t);
}
function Ja(e) {
	let t = (e - J) / Ba, n, r, i;
	for (n = e - J, r = 0; n % Ba === q; n /= Ba, r++);
	for (i = Ba; i < e && Ka(i, t, e) !== e - J; i++) if (i > 1e3) throw Error("Cannot find square root: likely non-prime P");
	if (r === 1) {
		let t = (e + J) / Ha;
		return function(e, n) {
			let r = e.pow(n, t);
			if (!e.eql(e.sqr(r), n)) throw Error("Cannot find square root");
			return r;
		};
	}
	let a = (n + J) / Ba;
	return function(e, o) {
		if (e.pow(o, t) === e.neg(e.ONE)) throw Error("Cannot find square root");
		let s = r, c = e.pow(e.mul(e.ONE, i), n), l = e.pow(o, a), u = e.pow(o, n);
		for (; !e.eql(u, e.ONE);) {
			if (e.eql(u, e.ZERO)) return e.ZERO;
			let t = 1;
			for (let n = e.sqr(u); t < s && !e.eql(n, e.ONE); t++) n = e.sqr(n);
			let n = e.pow(c, J << BigInt(s - t - 1));
			c = e.sqr(n), l = e.mul(l, n), u = e.mul(u, c), s = t;
		}
		return l;
	};
}
function Ya(e) {
	if (e % Ha === Va) {
		let t = (e + J) / Ha;
		return function(e, n) {
			let r = e.pow(n, t);
			if (!e.eql(e.sqr(r), n)) throw Error("Cannot find square root");
			return r;
		};
	}
	if (e % Wa === Ua) {
		let t = (e - Ua) / Wa;
		return function(e, n) {
			let r = e.mul(n, Ba), i = e.pow(r, t), a = e.mul(n, i), o = e.mul(e.mul(a, Ba), i), s = e.mul(a, e.sub(o, e.ONE));
			if (!e.eql(e.sqr(s), n)) throw Error("Cannot find square root");
			return s;
		};
	}
	return e % Ga, Ja(e);
}
var Xa = [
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
function Za(e) {
	return vi(e, Xa.reduce((e, t) => (e[t] = "function", e), {
		ORDER: "bigint",
		MASK: "bigint",
		BYTES: "isSafeInteger",
		BITS: "isSafeInteger"
	}));
}
function Qa(e, t, n) {
	if (n < q) throw Error("invalid exponent, negatives unsupported");
	if (n === q) return e.ONE;
	if (n === J) return t;
	let r = e.ONE, i = t;
	for (; n > q;) n & J && (r = e.mul(r, i)), i = e.sqr(i), n >>= J;
	return r;
}
function $a(e, t) {
	let n = Array(t.length), r = t.reduce((t, r, i) => e.is0(r) ? t : (n[i] = t, e.mul(t, r)), e.ONE), i = e.inv(r);
	return t.reduceRight((t, r, i) => e.is0(r) ? t : (n[i] = e.mul(t, n[i]), e.mul(t, r)), i), n;
}
function eo(e, t) {
	let n = t === void 0 ? e.toString(2).length : t;
	return {
		nBitLength: n,
		nByteLength: Math.ceil(n / 8)
	};
}
function to(e, t, n = !1, r = {}) {
	if (e <= q) throw Error("invalid field: expected ORDER > 0, got " + e);
	let { nBitLength: i, nByteLength: a } = eo(e, t);
	if (a > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
	let o, s = Object.freeze({
		ORDER: e,
		isLE: n,
		BITS: i,
		BYTES: a,
		MASK: pi(i),
		ZERO: q,
		ONE: J,
		create: (t) => Y(t, e),
		isValid: (t) => {
			if (typeof t != "bigint") throw Error("invalid field element: expected bigint, got " + typeof t);
			return q <= t && t < e;
		},
		is0: (e) => e === q,
		isOdd: (e) => (e & J) === J,
		neg: (t) => Y(-t, e),
		eql: (e, t) => e === t,
		sqr: (t) => Y(t * t, e),
		add: (t, n) => Y(t + n, e),
		sub: (t, n) => Y(t - n, e),
		mul: (t, n) => Y(t * n, e),
		pow: (e, t) => Qa(s, e, t),
		div: (t, n) => Y(t * qa(n, e), e),
		sqrN: (e) => e * e,
		addN: (e, t) => e + t,
		subN: (e, t) => e - t,
		mulN: (e, t) => e * t,
		inv: (t) => qa(t, e),
		sqrt: r.sqrt || ((t) => (o || (o = Ya(e)), o(s, t))),
		invertBatch: (e) => $a(s, e),
		cmov: (e, t, n) => n ? t : e,
		toBytes: (e) => n ? ni(e, a) : ti(e, a),
		fromBytes: (e) => {
			if (e.length !== a) throw Error("Field.fromBytes: expected " + a + " bytes, got " + e.length);
			return n ? ei(e) : $r(e);
		}
	});
	return Object.freeze(s);
}
function no(e) {
	if (typeof e != "bigint") throw Error("field order must be bigint");
	let t = e.toString(2).length;
	return Math.ceil(t / 8);
}
function ro(e) {
	let t = no(e);
	return t + Math.ceil(t / 2);
}
function io(e, t, n = !1) {
	let r = e.length, i = no(t), a = ro(t);
	if (r < 16 || r < a || r > 1024) throw Error("expected " + a + "-1024 bytes of input, got " + r);
	let o = Y(n ? ei(e) : $r(e), t - J) + J;
	return n ? ni(o, i) : ti(o, i);
}
// node_modules/@noble/curves/esm/abstract/curve.js
var ao = BigInt(0), oo = BigInt(1);
function so(e, t) {
	let n = t.negate();
	return e ? n : t;
}
function co(e, t) {
	if (!Number.isSafeInteger(e) || e <= 0 || e > t) throw Error("invalid window size, expected [1.." + t + "], got W=" + e);
}
function lo(e, t) {
	return co(e, t), {
		windows: Math.ceil(t / e) + 1,
		windowSize: 2 ** (e - 1)
	};
}
function uo(e, t) {
	if (!Array.isArray(e)) throw Error("array expected");
	e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
function fo(e, t) {
	if (!Array.isArray(e)) throw Error("array of scalars expected");
	e.forEach((e, n) => {
		if (!t.isValid(e)) throw Error("invalid scalar at index " + n);
	});
}
var po = /* @__PURE__ */ new WeakMap(), mo = /* @__PURE__ */ new WeakMap();
function ho(e) {
	return mo.get(e) || 1;
}
function go(e, t) {
	return {
		constTimeNegate: so,
		hasPrecomputes(e) {
			return ho(e) !== 1;
		},
		unsafeLadder(t, n, r = e.ZERO) {
			let i = t;
			for (; n > ao;) n & oo && (r = r.add(i)), i = i.double(), n >>= oo;
			return r;
		},
		precomputeWindow(e, n) {
			let { windows: r, windowSize: i } = lo(n, t), a = [], o = e, s = o;
			for (let e = 0; e < r; e++) {
				s = o, a.push(s);
				for (let e = 1; e < i; e++) s = s.add(o), a.push(s);
				o = s.double();
			}
			return a;
		},
		wNAF(n, r, i) {
			let { windows: a, windowSize: o } = lo(n, t), s = e.ZERO, c = e.BASE, l = BigInt(2 ** n - 1), u = 2 ** n, d = BigInt(n);
			for (let e = 0; e < a; e++) {
				let t = e * o, n = Number(i & l);
				i >>= d, n > o && (n -= u, i += oo);
				let a = t, f = t + Math.abs(n) - 1, p = e % 2 != 0, m = n < 0;
				n === 0 ? c = c.add(so(p, r[a])) : s = s.add(so(m, r[f]));
			}
			return {
				p: s,
				f: c
			};
		},
		wNAFUnsafe(n, r, i, a = e.ZERO) {
			let { windows: o, windowSize: s } = lo(n, t), c = BigInt(2 ** n - 1), l = 2 ** n, u = BigInt(n);
			for (let e = 0; e < o; e++) {
				let t = e * s;
				if (i === ao) break;
				let n = Number(i & c);
				if (i >>= u, n > s && (n -= l, i += oo), n === 0) continue;
				let o = r[t + Math.abs(n) - 1];
				n < 0 && (o = o.negate()), a = a.add(o);
			}
			return a;
		},
		getPrecomputes(e, t, n) {
			let r = po.get(t);
			return r || (r = this.precomputeWindow(t, e), e !== 1 && po.set(t, n(r))), r;
		},
		wNAFCached(e, t, n) {
			let r = ho(e);
			return this.wNAF(r, this.getPrecomputes(r, e, n), t);
		},
		wNAFCachedUnsafe(e, t, n, r) {
			let i = ho(e);
			return i === 1 ? this.unsafeLadder(e, t, r) : this.wNAFUnsafe(i, this.getPrecomputes(i, e, n), t, r);
		},
		setWindowSize(e, n) {
			co(n, t), mo.set(e, n), po.delete(e);
		}
	};
}
function _o(e, t, n, r) {
	if (uo(n, e), fo(r, t), n.length !== r.length) throw Error("arrays of points and scalars must have equal length");
	let i = e.ZERO, a = ui(BigInt(n.length)), o = a > 12 ? a - 3 : a > 4 ? a - 2 : a ? 2 : 1, s = (1 << o) - 1, c = Array(s + 1).fill(i), l = Math.floor((t.BITS - 1) / o) * o, u = i;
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
function vo(e) {
	return Za(e.Fp), vi(e, {
		n: "bigint",
		h: "bigint",
		Gx: "field",
		Gy: "field"
	}, {
		nBitLength: "isSafeInteger",
		nByteLength: "isSafeInteger"
	}), Object.freeze({
		...eo(e.n, e.nBitLength),
		...e,
		p: e.Fp.ORDER
	});
}
// node_modules/@noble/curves/esm/abstract/weierstrass.js
function yo(e) {
	e.lowS !== void 0 && Kr("lowS", e.lowS), e.prehash !== void 0 && Kr("prehash", e.prehash);
}
function bo(e) {
	let t = vo(e);
	vi(t, {
		a: "field",
		b: "field"
	}, {
		allowedPrivateKeyLengths: "array",
		wrapPrivateKey: "boolean",
		isTorsionFree: "function",
		clearCofactor: "function",
		allowInfinityPoint: "boolean",
		fromBytes: "function",
		toBytes: "function"
	});
	let { endo: n, Fp: r, a: i } = t;
	if (n) {
		if (!r.eql(i, r.ZERO)) throw Error("invalid endomorphism, can only be defined for Koblitz curves that have a=0");
		if (typeof n != "object" || typeof n.beta != "bigint" || typeof n.splitScalar != "function") throw Error("invalid endomorphism, expected beta: bigint and splitScalar: function");
	}
	return Object.freeze({ ...t });
}
var { bytesToNumberBE: xo, hexToBytes: So } = Br, Z = {
	Err: class extends Error {
		constructor(e = "") {
			super(e);
		}
	},
	_tlv: {
		encode: (e, t) => {
			let { Err: n } = Z;
			if (e < 0 || e > 256) throw new n("tlv.encode: wrong tag");
			if (t.length & 1) throw new n("tlv.encode: unpadded data");
			let r = t.length / 2, i = Yr(r);
			if (i.length / 2 & 128) throw new n("tlv.encode: long form length too big");
			let a = r > 127 ? Yr(i.length / 2 | 128) : "";
			return Yr(e) + a + i + t;
		},
		decode(e, t) {
			let { Err: n } = Z, r = 0;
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
			let { Err: t } = Z;
			if (e < Q) throw new t("integer: negative integers are not allowed");
			let n = Yr(e);
			if (Number.parseInt(n[0], 16) & 8 && (n = "00" + n), n.length & 1) throw new t("unexpected DER parsing assertion: unpadded hex");
			return n;
		},
		decode(e) {
			let { Err: t } = Z;
			if (e[0] & 128) throw new t("invalid signature integer: negative");
			if (e[0] === 0 && !(e[1] & 128)) throw new t("invalid signature integer: unnecessary leading zero");
			return xo(e);
		}
	},
	toSig(e) {
		let { Err: t, _int: n, _tlv: r } = Z, i = typeof e == "string" ? So(e) : e;
		Gr(i);
		let { v: a, l: o } = r.decode(48, i);
		if (o.length) throw new t("invalid signature: left bytes after parsing");
		let { v: s, l: c } = r.decode(2, a), { v: l, l: u } = r.decode(2, c);
		if (u.length) throw new t("invalid signature: left bytes after parsing");
		return {
			r: n.decode(s),
			s: n.decode(l)
		};
	},
	hexFromSig(e) {
		let { _tlv: t, _int: n } = Z, r = t.encode(2, n.encode(e.r)) + t.encode(2, n.encode(e.s));
		return t.encode(48, r);
	}
}, Q = BigInt(0), $ = BigInt(1), Co = BigInt(3);
function wo(e) {
	let t = bo(e), { Fp: n } = t, r = to(t.n, t.nBitLength), i = t.toBytes || ((e, t, r) => {
		let i = t.toAffine();
		return ii(Uint8Array.from([4]), n.toBytes(i.x), n.toBytes(i.y));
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
	if (!n.eql(n.sqr(t.Gy), o(t.Gx))) throw Error("bad generator point: equation left != right");
	function s(e) {
		return ci(e, $, t.n);
	}
	function c(e) {
		let { allowedPrivateKeyLengths: n, nByteLength: r, wrapPrivateKey: i, n: a } = t;
		if (n && typeof e != "bigint") {
			if (Wr(e) && (e = Jr(e)), typeof e != "string" || !n.includes(e.length)) throw Error("invalid private key");
			e = e.padStart(r * 2, "0");
		}
		let o;
		try {
			o = typeof e == "bigint" ? e : $r(z("private key", e, r));
		} catch {
			throw Error("invalid private key, expected hex or " + r + " bytes, got " + typeof e);
		}
		return i && (o = Y(o, a)), li("private key", o, $, a), o;
	}
	function l(e) {
		if (!(e instanceof f)) throw Error("ProjectivePoint expected");
	}
	let u = bi((e, t) => {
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
	}), d = bi((e) => {
		if (e.is0()) {
			if (t.allowInfinityPoint && !n.is0(e.py)) return;
			throw Error("bad point: ZERO");
		}
		let { x: r, y: i } = e.toAffine();
		if (!n.isValid(r) || !n.isValid(i)) throw Error("bad point: x or y not FE");
		let a = n.sqr(i), s = o(r);
		if (!n.eql(a, s)) throw Error("bad point: equation left != right");
		if (!e.isTorsionFree()) throw Error("bad point: not in prime-order subgroup");
		return !0;
	});
	class f {
		constructor(e, t, r) {
			if (this.px = e, this.py = t, this.pz = r, e == null || !n.isValid(e)) throw Error("x required");
			if (t == null || !n.isValid(t)) throw Error("y required");
			if (r == null || !n.isValid(r)) throw Error("z required");
			Object.freeze(this);
		}
		static fromAffine(e) {
			let { x: t, y: r } = e || {};
			if (!e || !n.isValid(t) || !n.isValid(r)) throw Error("invalid affine point");
			if (e instanceof f) throw Error("projective point not allowed");
			let i = (e) => n.eql(e, n.ZERO);
			return i(t) && i(r) ? f.ZERO : new f(t, r, n.ONE);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		static normalizeZ(e) {
			let t = n.invertBatch(e.map((e) => e.pz));
			return e.map((e, n) => e.toAffine(t[n])).map(f.fromAffine);
		}
		static fromHex(e) {
			let t = f.fromAffine(a(z("pointHex", e)));
			return t.assertValidity(), t;
		}
		static fromPrivateKey(e) {
			return f.BASE.multiply(c(e));
		}
		static msm(e, t) {
			return _o(f, r, e, t);
		}
		_setWindowSize(e) {
			m.setWindowSize(this, e);
		}
		assertValidity() {
			d(this);
		}
		hasEvenY() {
			let { y: e } = this.toAffine();
			if (n.isOdd) return !n.isOdd(e);
			throw Error("Field doesn't support isOdd");
		}
		equals(e) {
			l(e);
			let { px: t, py: r, pz: i } = this, { px: a, py: o, pz: s } = e, c = n.eql(n.mul(t, s), n.mul(a, i)), u = n.eql(n.mul(r, s), n.mul(o, i));
			return c && u;
		}
		negate() {
			return new f(this.px, n.neg(this.py), this.pz);
		}
		double() {
			let { a: e, b: r } = t, i = n.mul(r, Co), { px: a, py: o, pz: s } = this, c = n.ZERO, l = n.ZERO, u = n.ZERO, d = n.mul(a, a), p = n.mul(o, o), m = n.mul(s, s), h = n.mul(a, o);
			return h = n.add(h, h), u = n.mul(a, s), u = n.add(u, u), c = n.mul(e, u), l = n.mul(i, m), l = n.add(c, l), c = n.sub(p, l), l = n.add(p, l), l = n.mul(c, l), c = n.mul(h, c), u = n.mul(i, u), m = n.mul(e, m), h = n.sub(d, m), h = n.mul(e, h), h = n.add(h, u), u = n.add(d, d), d = n.add(u, d), d = n.add(d, m), d = n.mul(d, h), l = n.add(l, d), m = n.mul(o, s), m = n.add(m, m), d = n.mul(m, h), c = n.sub(c, d), u = n.mul(m, p), u = n.add(u, u), u = n.add(u, u), new f(c, l, u);
		}
		add(e) {
			l(e);
			let { px: r, py: i, pz: a } = this, { px: o, py: s, pz: c } = e, u = n.ZERO, d = n.ZERO, p = n.ZERO, m = t.a, h = n.mul(t.b, Co), g = n.mul(r, o), _ = n.mul(i, s), v = n.mul(a, c), y = n.add(r, i), b = n.add(o, s);
			y = n.mul(y, b), b = n.add(g, _), y = n.sub(y, b), b = n.add(r, a);
			let x = n.add(o, c);
			return b = n.mul(b, x), x = n.add(g, v), b = n.sub(b, x), x = n.add(i, a), u = n.add(s, c), x = n.mul(x, u), u = n.add(_, v), x = n.sub(x, u), p = n.mul(m, b), u = n.mul(h, v), p = n.add(u, p), u = n.sub(_, p), p = n.add(_, p), d = n.mul(u, p), _ = n.add(g, g), _ = n.add(_, g), v = n.mul(m, v), b = n.mul(h, b), _ = n.add(_, v), v = n.sub(g, v), v = n.mul(m, v), b = n.add(b, v), g = n.mul(_, b), d = n.add(d, g), g = n.mul(x, b), u = n.mul(y, u), u = n.sub(u, g), g = n.mul(y, _), p = n.mul(x, p), p = n.add(p, g), new f(u, d, p);
		}
		subtract(e) {
			return this.add(e.negate());
		}
		is0() {
			return this.equals(f.ZERO);
		}
		wNAF(e) {
			return m.wNAFCached(this, e, f.normalizeZ);
		}
		multiplyUnsafe(e) {
			let { endo: r, n: i } = t;
			li("scalar", e, Q, i);
			let a = f.ZERO;
			if (e === Q) return a;
			if (this.is0() || e === $) return this;
			if (!r || m.hasPrecomputes(this)) return m.wNAFCachedUnsafe(this, e, f.normalizeZ);
			let { k1neg: o, k1: s, k2neg: c, k2: l } = r.splitScalar(e), u = a, d = a, p = this;
			for (; s > Q || l > Q;) s & $ && (u = u.add(p)), l & $ && (d = d.add(p)), p = p.double(), s >>= $, l >>= $;
			return o && (u = u.negate()), c && (d = d.negate()), d = new f(n.mul(d.px, r.beta), d.py, d.pz), u.add(d);
		}
		multiply(e) {
			let { endo: r, n: i } = t;
			li("scalar", e, $, i);
			let a, o;
			if (r) {
				let { k1neg: t, k1: i, k2neg: s, k2: c } = r.splitScalar(e), { p: l, f: u } = this.wNAF(i), { p: d, f: p } = this.wNAF(c);
				l = m.constTimeNegate(t, l), d = m.constTimeNegate(s, d), d = new f(n.mul(d.px, r.beta), d.py, d.pz), a = l.add(d), o = u.add(p);
			} else {
				let { p: t, f: n } = this.wNAF(e);
				a = t, o = n;
			}
			return f.normalizeZ([a, o])[0];
		}
		multiplyAndAddUnsafe(e, t, n) {
			let r = f.BASE, i = (e, t) => t === Q || t === $ || !e.equals(r) ? e.multiplyUnsafe(t) : e.multiply(t), a = i(this, t).add(i(e, n));
			return a.is0() ? void 0 : a;
		}
		toAffine(e) {
			return u(this, e);
		}
		isTorsionFree() {
			let { h: e, isTorsionFree: n } = t;
			if (e === $) return !0;
			if (n) return n(f, this);
			throw Error("isTorsionFree() has not been declared for the elliptic curve");
		}
		clearCofactor() {
			let { h: e, clearCofactor: n } = t;
			return e === $ ? this : n ? n(f, this) : this.multiplyUnsafe(t.h);
		}
		toRawBytes(e = !0) {
			return Kr("isCompressed", e), this.assertValidity(), i(f, this, e);
		}
		toHex(e = !0) {
			return Kr("isCompressed", e), Jr(this.toRawBytes(e));
		}
	}
	f.BASE = new f(t.Gx, t.Gy, n.ONE), f.ZERO = new f(n.ZERO, n.ONE, n.ZERO);
	let p = t.nBitLength, m = go(f, t.endo ? Math.ceil(p / 2) : p);
	return {
		CURVE: t,
		ProjectivePoint: f,
		normPrivateKeyToScalar: c,
		weierstrassEquation: o,
		isWithinCurveOrder: s
	};
}
function To(e) {
	let t = vo(e);
	return vi(t, {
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
function Eo(e) {
	let t = To(e), { Fp: n, n: r } = t, i = n.BYTES + 1, a = 2 * n.BYTES + 1;
	function o(e) {
		return Y(e, r);
	}
	function s(e) {
		return qa(e, r);
	}
	let { ProjectivePoint: c, normPrivateKeyToScalar: l, weierstrassEquation: u, isWithinCurveOrder: d } = wo({
		...t,
		toBytes(e, t, r) {
			let i = t.toAffine(), a = n.toBytes(i.x), o = ii;
			return Kr("isCompressed", r), r ? o(Uint8Array.from([t.hasEvenY() ? 2 : 3]), a) : o(Uint8Array.from([4]), a, n.toBytes(i.y));
		},
		fromBytes(e) {
			let t = e.length, r = e[0], o = e.subarray(1);
			if (t === i && (r === 2 || r === 3)) {
				let e = $r(o);
				if (!ci(e, $, n.ORDER)) throw Error("Point is not on curve");
				let t = u(e), i;
				try {
					i = n.sqrt(t);
				} catch (e) {
					let t = e instanceof Error ? ": " + e.message : "";
					throw Error("Point is not on curve" + t);
				}
				let a = (i & $) === $;
				return (r & 1) == 1 !== a && (i = n.neg(i)), {
					x: e,
					y: i
				};
			}
			if (t === a && r === 4) return {
				x: n.fromBytes(o.subarray(0, n.BYTES)),
				y: n.fromBytes(o.subarray(n.BYTES, 2 * n.BYTES))
			};
			{
				let e = i, n = a;
				throw Error("invalid Point, expected length of " + e + ", or uncompressed " + n + ", got " + t);
			}
		}
	}), f = (e) => Jr(ti(e, t.nByteLength));
	function p(e) {
		return e > r >> $;
	}
	function m(e) {
		return p(e) ? o(-e) : e;
	}
	let h = (e, t, n) => $r(e.slice(t, n));
	class g {
		constructor(e, t, n) {
			this.r = e, this.s = t, this.recovery = n, this.assertValidity();
		}
		static fromCompact(e) {
			let n = t.nByteLength;
			return e = z("compactSignature", e, n * 2), new g(h(e, 0, n), h(e, n, 2 * n));
		}
		static fromDER(e) {
			let { r: t, s: n } = Z.toSig(z("DER", e));
			return new g(t, n);
		}
		assertValidity() {
			li("r", this.r, $, r), li("s", this.s, $, r);
		}
		addRecoveryBit(e) {
			return new g(this.r, this.s, e);
		}
		recoverPublicKey(e) {
			let { r, s: i, recovery: a } = this, l = S(z("msgHash", e));
			if (a == null || ![
				0,
				1,
				2,
				3
			].includes(a)) throw Error("recovery id invalid");
			let u = a === 2 || a === 3 ? r + t.n : r;
			if (u >= n.ORDER) throw Error("recovery id 2 or 3 invalid");
			let d = a & 1 ? "03" : "02", p = c.fromHex(d + f(u)), m = s(u), h = o(-l * m), g = o(i * m), _ = c.BASE.multiplyAndAddUnsafe(p, h, g);
			if (!_) throw Error("point at infinify");
			return _.assertValidity(), _;
		}
		hasHighS() {
			return p(this.s);
		}
		normalizeS() {
			return this.hasHighS() ? new g(this.r, o(-this.s), this.recovery) : this;
		}
		toDERRawBytes() {
			return Qr(this.toDERHex());
		}
		toDERHex() {
			return Z.hexFromSig({
				r: this.r,
				s: this.s
			});
		}
		toCompactRawBytes() {
			return Qr(this.toCompactHex());
		}
		toCompactHex() {
			return f(this.r) + f(this.s);
		}
	}
	let _ = {
		isValidPrivateKey(e) {
			try {
				return l(e), !0;
			} catch {
				return !1;
			}
		},
		normPrivateKeyToScalar: l,
		randomPrivateKey: () => {
			let e = ro(t.n);
			return io(t.randomBytes(e), t.n);
		},
		precompute(e = 8, t = c.BASE) {
			return t._setWindowSize(e), t.multiply(BigInt(3)), t;
		}
	};
	function v(e, t = !0) {
		return c.fromPrivateKey(e).toRawBytes(t);
	}
	function y(e) {
		let t = Wr(e), n = typeof e == "string", r = (t || n) && e.length;
		return t ? r === i || r === a : n ? r === 2 * i || r === 2 * a : e instanceof c;
	}
	function b(e, t, n = !0) {
		if (y(e)) throw Error("first arg must be private key");
		if (!y(t)) throw Error("second arg must be public key");
		return c.fromHex(t).multiply(l(e)).toRawBytes(n);
	}
	let x = t.bits2int || function(e) {
		if (e.length > 8192) throw Error("input is too large");
		let n = $r(e), r = e.length * 8 - t.nBitLength;
		return r > 0 ? n >> BigInt(r) : n;
	}, S = t.bits2int_modN || function(e) {
		return o(x(e));
	}, C = pi(t.nBitLength);
	function w(e) {
		return li("num < 2^" + t.nBitLength, e, Q, C), ti(e, t.nByteLength);
	}
	function T(e, r, i = E) {
		if (["recovered", "canonical"].some((e) => e in i)) throw Error("sign() legacy options not supported");
		let { hash: a, randomBytes: u } = t, { lowS: f, prehash: h, extraEntropy: _ } = i;
		f ?? (f = !0), e = z("msgHash", e), yo(i), h && (e = z("prehashed msgHash", a(e)));
		let v = S(e), y = l(r), b = [w(y), w(v)];
		if (_ != null && _ !== !1) {
			let e = _ === !0 ? u(n.BYTES) : _;
			b.push(z("extraEntropy", e));
		}
		let C = ii(...b), T = v;
		function ee(e) {
			let t = x(e);
			if (!d(t)) return;
			let n = s(t), r = c.BASE.multiply(t).toAffine(), i = o(r.x);
			if (i === Q) return;
			let a = o(n * o(T + i * y));
			if (a === Q) return;
			let l = (r.x === i ? 0 : 2) | Number(r.y & $), u = a;
			return f && p(a) && (u = m(a), l ^= 1), new g(i, u, l);
		}
		return {
			seed: C,
			k2sig: ee
		};
	}
	let E = {
		lowS: t.lowS,
		prehash: !1
	}, ee = {
		lowS: t.lowS,
		prehash: !1
	};
	function te(e, n, r = E) {
		let { seed: i, k2sig: a } = T(e, n, r), o = t;
		return gi(o.hash.outputLen, o.nByteLength, o.hmac)(i, a);
	}
	c.BASE._setWindowSize(8);
	function ne(e, n, r, i = ee) {
		let a = e;
		n = z("msgHash", n), r = z("publicKey", r);
		let { lowS: l, prehash: u, format: d } = i;
		if (yo(i), "strict" in i) throw Error("options.strict was renamed to lowS");
		if (d !== void 0 && d !== "compact" && d !== "der") throw Error("format must be compact or der");
		let f = typeof a == "string" || Wr(a), p = !f && !d && typeof a == "object" && !!a && typeof a.r == "bigint" && typeof a.s == "bigint";
		if (!f && !p) throw Error("invalid signature, expected Uint8Array, hex string or Signature instance");
		let m, h;
		try {
			if (p && (m = new g(a.r, a.s)), f) {
				try {
					d !== "compact" && (m = g.fromDER(a));
				} catch (e) {
					if (!(e instanceof Z.Err)) throw e;
				}
				!m && d !== "der" && (m = g.fromCompact(a));
			}
			h = c.fromHex(r);
		} catch {
			return !1;
		}
		if (!m || l && m.hasHighS()) return !1;
		u && (n = t.hash(n));
		let { r: _, s: v } = m, y = S(n), b = s(v), x = o(y * b), C = o(_ * b), w = c.BASE.multiplyAndAddUnsafe(h, x, C)?.toAffine();
		return w ? o(w.x) === _ : !1;
	}
	return {
		CURVE: t,
		getPublicKey: v,
		getSharedSecret: b,
		sign: te,
		verify: ne,
		ProjectivePoint: c,
		Signature: g,
		utils: _
	};
}
// node_modules/@noble/curves/esm/_shortw_utils.js
function Do(e) {
	return {
		hash: e,
		hmac: (t, ...n) => za(e, t, Da(...n)),
		randomBytes: Aa
	};
}
function Oo(e, t) {
	let n = (t) => Eo({
		...e,
		...Do(t)
	});
	return {
		...n(t),
		create: n
	};
}
// node_modules/@noble/curves/esm/secp256k1.js
var ko = BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"), Ao = BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"), jo = BigInt(1), Mo = BigInt(2), No = (e, t) => (e + t / Mo) / t;
function Po(e) {
	let t = ko, n = BigInt(3), r = BigInt(6), i = BigInt(11), a = BigInt(22), o = BigInt(23), s = BigInt(44), c = BigInt(88), l = e * e * e % t, u = l * l * e % t, d = X(X(X(u, n, t) * u % t, n, t) * u % t, Mo, t) * l % t, f = X(d, i, t) * d % t, p = X(f, a, t) * f % t, m = X(p, s, t) * p % t, h = X(X(X(X(X(X(m, c, t) * m % t, s, t) * p % t, n, t) * u % t, o, t) * f % t, r, t) * l % t, Mo, t);
	if (!Fo.eql(Fo.sqr(h), e)) throw Error("Cannot find square root");
	return h;
}
var Fo = to(ko, void 0, void 0, { sqrt: Po }), Io = Oo({
	a: BigInt(0),
	b: BigInt(7),
	Fp: Fo,
	n: Ao,
	Gx: BigInt("55066263022277343669578718895168534326250603453777594175500187360389116729240"),
	Gy: BigInt("32670510020758816978083085130507043184471273380659243275938904335757337482424"),
	h: BigInt(1),
	lowS: !0,
	endo: {
		beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
		splitScalar: (e) => {
			let t = Ao, n = BigInt("0x3086d221a7d46bcde86c90e49284eb15"), r = -jo * BigInt("0xe4437ed6010e88286f547fa90abfe4c3"), i = BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), a = n, o = BigInt("0x100000000000000000000000000000000"), s = No(a * e, t), c = No(-r * e, t), l = Y(e - s * n - c * i, t), u = Y(-s * r - c * a, t), d = l > o, f = u > o;
			if (d && (l = t - l), f && (u = t - u), l > o || u > o) throw Error("splitScalar: Endomorphism failed, k=" + e);
			return {
				k1neg: d,
				k1: l,
				k2neg: f,
				k2: u
			};
		}
	}
}, La);
Io.ProjectivePoint;
// node_modules/ox/_esm/core/Signature.js
function Lo(e, t = {}) {
	let { recovered: n } = t;
	if (e.r === void 0 || e.s === void 0 || n && e.yParity === void 0) throw new Wo({ signature: e });
	if (e.r < 0n || e.r > ga) throw new Go({ value: e.r });
	if (e.s < 0n || e.s > ga) throw new Ko({ value: e.s });
	if (typeof e.yParity == "number" && e.yParity !== 0 && e.yParity !== 1) throw new qo({ value: e.yParity });
}
function Ro(e) {
	if (e.length !== 130 && e.length !== 132) throw new Uo({ signature: e });
	let t = BigInt(H(e, 0, 32)), n = BigInt(H(e, 32, 64)), r = (() => {
		let t = Number(`0x${e.slice(130)}`);
		if (!Number.isNaN(t)) try {
			return Vo(t);
		} catch {
			throw new qo({ value: t });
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
function zo(e) {
	Lo(e);
	let t = e.r, n = e.s;
	return Pi(V(t, { size: 32 }), V(n, { size: 32 }), typeof e.yParity == "number" ? V(Ho(e.yParity), { size: 1 }) : "0x");
}
function Bo(e) {
	return new Io.Signature(e.r, e.s).toDERRawBytes();
}
function Vo(e) {
	if (e === 0 || e === 27) return 0;
	if (e === 1 || e === 28) return 1;
	if (e >= 35) return +(e % 2 == 0);
	throw new Jo({ value: e });
}
function Ho(e) {
	if (e === 0) return 27;
	if (e === 1) return 28;
	throw new qo({ value: e });
}
var Uo = class extends P {
	constructor({ signature: e }) {
		super(`Value \`${e}\` is an invalid signature size.`, { metaMessages: ["Expected: 64 bytes or 65 bytes.", `Received ${U(Fi(e))} bytes.`] }), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidSerializedSizeError"
		});
	}
}, Wo = class extends P {
	constructor({ signature: e }) {
		super(`Signature \`${Si(e)}\` is missing either an \`r\`, \`s\`, or \`yParity\` property.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.MissingPropertiesError"
		});
	}
}, Go = class extends P {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid r value. r must be a positive integer less than 2^256.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidRError"
		});
	}
}, Ko = class extends P {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid s value. s must be a positive integer less than 2^256.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidSError"
		});
	}
}, qo = class extends P {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid y-parity value. Y-parity must be 0 or 1.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidYParityError"
		});
	}
}, Jo = class extends P {
	constructor({ value: e }) {
		super(`Value \`${e}\` is an invalid v value. v must be 27, 28 or >=35.`), Object.defineProperty(this, "name", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: "Signature.InvalidVError"
		});
	}
}, Yo = /*#__PURE__*/ new TextDecoder(), Xo = /*#__PURE__*/ Object.fromEntries(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/").map((e, t) => [t, e.charCodeAt(0)]));
({ ...Object.fromEntries(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/").map((e, t) => [e.charCodeAt(0), t])) });
function Zo(e, t = {}) {
	let { pad: n = !0, url: r = !1 } = t, i = new Uint8Array(Math.ceil(e.length / 3) * 4);
	for (let t = 0, n = 0; n < e.length; t += 4, n += 3) {
		let r = (e[n] << 16) + (e[n + 1] << 8) + (e[n + 2] | 0);
		i[t] = Xo[r >> 18], i[t + 1] = Xo[r >> 12 & 63], i[t + 2] = Xo[r >> 6 & 63], i[t + 3] = Xo[r & 63];
	}
	let a = e.length % 3, o = Math.floor(e.length / 3) * 4 + (a && a + 1), s = Yo.decode(new Uint8Array(i.buffer, 0, o));
	return n && a === 1 && (s += "=="), n && a === 2 && (s += "="), r && (s = s.replaceAll("+", "-").replaceAll("/", "_")), s;
}
function Qo(e, t = {}) {
	return Zo(Zi(e), t);
}
// node_modules/@noble/curves/esm/p256.js
var $o = to(BigInt("0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff")), es = Oo({
	a: $o.create(BigInt("-3")),
	b: BigInt("0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b"),
	Fp: $o,
	n: BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"),
	Gx: BigInt("0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"),
	Gy: BigInt("0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"),
	h: BigInt(1),
	lowS: !1
}, La);
Uint8Array.from([
	105,
	171,
	180,
	181,
	160,
	222,
	75,
	198,
	42,
	42,
	32,
	31,
	141,
	37,
	186,
	233
]);
function ts(e = {}) {
	let { flag: t = 5, rpId: n = window.location.hostname, signCount: r = 0 } = e;
	return Pi(aa(Li(n)), V(t, { size: 1 }), V(r, { size: 4 }));
}
function ns(e) {
	let { challenge: t, crossOrigin: n = !1, extraClientData: r, origin: i = window.location.origin } = e;
	return JSON.stringify({
		type: "webauthn.get",
		challenge: Qo(t, {
			url: !0,
			pad: !1
		}),
		origin: i,
		crossOrigin: n,
		...r
	});
}
function rs(e) {
	let { challenge: t, crossOrigin: n, extraClientData: r, flag: i, origin: a, rpId: o, signCount: s, userVerification: c = "required" } = e, l = ts({
		flag: i,
		rpId: o,
		signCount: s
	}), u = ns({
		challenge: t,
		crossOrigin: n,
		extraClientData: r,
		origin: a
	}), d = aa(Li(u));
	return {
		metadata: {
			authenticatorData: l,
			clientDataJSON: u,
			challengeIndex: u.indexOf("\"challenge\""),
			typeIndex: u.indexOf("\"type\""),
			userVerificationRequired: c === "required"
		},
		payload: Pi(l, d)
	};
}
// node_modules/ox/_esm/core/WebCryptoP256.js
async function is(e = {}) {
	let { extractable: t = !1 } = e, n = await globalThis.crypto.subtle.generateKey({
		name: "ECDSA",
		namedCurve: "P-256"
	}, t, ["sign", "verify"]), r = await globalThis.crypto.subtle.exportKey("raw", n.publicKey), i = sa(new Uint8Array(r));
	return {
		privateKey: n.privateKey,
		publicKey: i
	};
}
async function as(e) {
	let { payload: t, privateKey: n } = e, r = await globalThis.crypto.subtle.sign({
		name: "ECDSA",
		hash: "SHA-256"
	}, n, Yi(t)), i = Xi(new Uint8Array(r)), a = ea($i(i, 0, 32)), o = ea($i(i, 32, 64));
	return o > es.CURVE.n / 2n && (o = es.CURVE.n - o), {
		r: a,
		s: o
	};
}
export { Ke as C, Fe as E, We as S, Le as T, Mt as _, Bo as a, A as b, H as c, un as d, rn as f, qt as g, Gt as h, Ro as i, yr as l, Jt as m, as as n, zo as o, nn as p, rs as r, ua as s, is as t, dn as u, At as v, Ue as w, Je as x, lt as y };
