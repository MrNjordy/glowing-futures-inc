import { It as e, J as t, Kt as n, Lt as r, Mn as i, Xt as a, a as o, bn as s, bt as c, ft as l, i as u, l as d, lt as f, n as p, o as m, r as h, t as g, u as _, ut as v, vt as y, yt as b } from "./wallet-Beiw2zYJ.js";
// node_modules/viem/_esm/errors/ccip.js
var x = class extends i {
	constructor({ callbackSelector: e, cause: t, data: n, extraData: r, sender: i, urls: a }) {
		super(t.shortMessage || "An error occurred while fetching for an offchain result.", {
			cause: t,
			metaMessages: [
				...t.metaMessages || [],
				t.metaMessages?.length ? "" : [],
				"Offchain Gateway Call:",
				a && ["  Gateway URL(s):", ...a.map((e) => `    ${b(e)}`)],
				`  Sender: ${i}`,
				`  Data: ${n}`,
				`  Callback selector: ${e}`,
				`  Extra data: ${r}`
			].flat(),
			name: "OffchainLookupError"
		});
	}
}, S = class extends i {
	constructor({ result: t, url: n }) {
		super("Offchain gateway response is malformed. Response data must be a hex value.", {
			metaMessages: [`Gateway URL: ${b(n)}`, `Response: ${e(t)}`],
			name: "OffchainLookupResponseMalformedError"
		});
	}
}, C = class extends i {
	constructor({ sender: e, to: t }) {
		super("Reverted sender address does not match target contract address (`to`).", {
			metaMessages: [`Contract address: ${t}`, `OffchainLookup sender address: ${e}`],
			name: "OffchainLookupSenderMismatchError"
		});
	}
}, w = 1e4, T = 0xa00000, E = "0x556f1830", D = {
	name: "OffchainLookup",
	type: "error",
	inputs: [
		{
			name: "sender",
			type: "address"
		},
		{
			name: "urls",
			type: "string[]"
		},
		{
			name: "callData",
			type: "bytes"
		},
		{
			name: "callbackFunction",
			type: "bytes4"
		},
		{
			name: "extraData",
			type: "bytes"
		}
	]
};
async function O(e, { blockHash: i, blockNumber: s, blockTag: l, budget: p = o(), data: h, depth: g = 0, requestOptions: v, requireCanonical: b, to: S }) {
	let { args: w } = r({
		data: h,
		abi: [D]
	}), [T, E, A, M, N] = w, { ccipRead: P } = e, F = P && typeof P?.request == "function" ? P.request : k, I = j(e.transport);
	try {
		if (g >= u.depth) throw new f({
			details: `CCIP Read exceeded the maximum callback depth (${u.depth}).`,
			url: E[0] ?? ""
		});
		if (!t(S, T)) throw new C({
			sender: T,
			to: S
		});
		let r = await (async () => {
			if (E.includes("x-batch-gateway:true")) return m({
				budget: p,
				ccipRequest: (e) => F({
					...e,
					requestOptions: v,
					timeout: e.timeout ?? I
				}),
				data: A
			});
			if (p.queries <= 0) throw new f({
				details: `CCIP Read exceeded the maximum number of queries (${u.queries}).`,
				url: E[0] ?? ""
			});
			let e = E.slice(0, p.queries);
			return p.queries -= Math.max(1, e.length), p.run(() => F({
				data: A,
				requestOptions: v,
				sender: T,
				timeout: I,
				urls: e
			}));
		})(), o = a([M, n([{ type: "bytes" }, { type: "bytes" }], [r, N])]);
		try {
			let { data: t } = await d({
				...e,
				ccipRead: !1
			}, {
				blockHash: i,
				blockNumber: s,
				blockTag: l,
				data: o,
				requestOptions: v,
				requireCanonical: b,
				to: S
			});
			return t;
		} catch (t) {
			let n = _(t);
			if (n?.slice(0, 10) !== "0x556f1830") throw t;
			return await O(e, {
				blockHash: i,
				blockNumber: s,
				blockTag: l,
				budget: p,
				data: n,
				depth: g + 1,
				requestOptions: v,
				requireCanonical: b,
				to: S
			});
		}
	} catch (e) {
		throw v?.signal?.aborted ? y(v.signal) : c(e) ? e : new x({
			callbackSelector: M,
			cause: e,
			data: h,
			extraData: N,
			sender: T,
			urls: E
		});
	}
}
async function k({ data: t, requestOptions: n, sender: r, timeout: i = w, urls: a }) {
	let o = /* @__PURE__ */ Error("An unknown error occurred.");
	for (let u of a) {
		if (n?.signal?.aborted) throw y(n.signal);
		let a = u.replace("{sender}", r.toLowerCase()).replace("{data}", t), d = u.includes("{data}") ? "GET" : "POST", m = d === "POST" ? {
			data: t,
			sender: r
		} : void 0, _ = d === "POST" ? { "Content-Type": "application/json" } : {};
		try {
			A(a);
			let { response: c, responseBody: v } = await g(async ({ signal: e }) => {
				let { signal: t, cleanup: r } = p([n?.signal, i > 0 ? e : null]);
				try {
					let e = await fetch(a, {
						body: JSON.stringify(m),
						headers: _,
						method: d,
						...t ? { signal: t } : {}
					});
					return {
						response: e,
						responseBody: await h(e, { maxResponseBodySize: T })
					};
				} finally {
					r();
				}
			}, {
				errorInstance: new l({
					body: m ?? {
						data: t,
						sender: r
					},
					url: u
				}),
				signal: !0,
				timeout: i
			}), y, b;
			if (c.headers.get("Content-Type")?.startsWith("application/json")) {
				let e = JSON.parse(v);
				y = e.data, typeof e.message == "string" && (b = e.message);
			} else y = v;
			if (!c.ok) {
				o = new f({
					body: m,
					details: y?.error ? e(y.error) : b ?? c.statusText,
					headers: c.headers,
					status: c.status,
					url: u
				});
				continue;
			}
			if (!s(y)) {
				o = new S({
					result: y,
					url: u
				});
				continue;
			}
			return y;
		} catch (e) {
			if (n?.signal?.aborted) throw y(n.signal);
			if (c(e)) throw e;
			if (e instanceof f || e instanceof l || e instanceof v) {
				o = e;
				continue;
			}
			o = new f({
				body: m,
				cause: e,
				url: u
			});
		}
	}
	throw o;
}
function A(e) {
	let t = (() => {
		try {
			return new URL(e);
		} catch {
			throw new f({
				details: "CCIP Read URL is invalid.",
				url: e
			});
		}
	})();
	if (t.protocol !== "http:" && t.protocol !== "https:") throw new f({
		details: `CCIP Read URL scheme "${t.protocol.slice(0, -1)}" is not allowed.`,
		url: e
	});
}
function j(e) {
	let t = e.timeout ?? e.config?.timeout;
	if (t !== void 0) return t;
	let n = (e.transports ?? e.value?.transports ?? []).map(j).filter((e) => e !== void 0);
	return n.length ? Math.max(...n) : void 0;
}
export { O as offchainLookup, E as offchainLookupSignature };
