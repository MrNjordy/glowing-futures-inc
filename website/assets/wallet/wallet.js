import { A as e, B as t, C as n, D as r, E as i, G as a, H as o, M as s, P as c, Q as l, S as u, T as d, U as f, V as p, X as m, Y as h, Z as g, _, b as v, d as y, f as b, g as x, i as S, it as ee, j as te, l as C, nt as w, o as T, p as E, r as D, rt as O, s as ne, t as k, tt as re, v as A, w as j, x as ie, y as M } from "./wallet-DcVXOIC8.js";
import { a as ae, n as oe, r as se, t as N } from "./wallet-xBnUMNqg.js";
import { t as P } from "./wallet-czDPn1Vv.js";
import { n as ce, t as F } from "./wallet-DxjaVAZS.js";
import { t as I } from "./wallet-BHmIrKaW.js";
import { t as L } from "./wallet-6mm4SGYb.js";
import { t as le } from "./wallet-Dt81Jr41.js";
import { t as ue } from "./wallet-DTJn1Wv6.js";
import { a as de, i as fe } from "./wallet-Z_sGGUQg.js";
import { n as pe, t as R } from "./wallet-Ysi2CJW8.js";
import { n as me, t as he } from "./wallet-Dr3T97NX.js";
import { $ as ge, $t as _e, Ft as ve, Ht as ye, Mn as be, Vt as xe, X as Se, Xt as Ce, Y as we, _n as Te, bn as Ee, dn as De, en as z, fn as Oe, l as ke, nt as Ae, pn as je, rn as Me, rt as Ne, t as Pe } from "./wallet-Beiw2zYJ.js";
import { a as Fe, i as Ie, n as Le, o as Re, r as ze, t as Be } from "./wallet-BqMIbCGQ.js";
import { $ as Ve, A as He, D as Ue, G as We, J as Ge, O as Ke, Y as B, Z as V, a as qe, b as Je, c as Ye, d as Xe, j as Ze, k as Qe, m as $e, n as et, o as tt, p as nt, q as rt, r as it, s as at, v as ot, x as st, y as ct } from "./wallet-CfdE9Pdm.js";
import { n as lt, t as H } from "./wallet-Do4xd2b1.js";
import { r as ut, t as dt } from "./wallet-CuKzVxtt.js";
import { t as ft } from "./wallet-CDZR20bq.js";
// node_modules/viem/_esm/utils/chain/assertCurrentChain.js
function pt({ chain: e, currentChainId: t }) {
	if (!e) throw new Se();
	if (t !== e.id) throw new we({
		chain: e,
		currentChainId: t
	});
}
// node_modules/viem/_esm/actions/wallet/sendTransaction.js
var mt = new Me(128);
async function ht(e, t) {
	let { account: n = e.account, assertChainId: r = !0, chain: i = e.chain, accessList: a, authorizationList: o, blobs: s, data: c, dataSuffix: l = typeof e.dataSuffix == "string" ? e.dataSuffix : e.dataSuffix?.value, gas: u, gasPrice: d, maxFeePerBlobGas: f, maxFeePerGas: p, maxPriorityFeePerGas: m, nonce: h, type: g, value: _, ...v } = t;
	if (n === void 0) throw new Je({ docsPath: "/docs/actions/wallet/sendTransaction" });
	let y = n ? ye(n) : null, b = l ? Ce([c ?? "0x", l.length % 2 ? `0x0${l.slice(2)}` : l]) : c, x;
	try {
		ge(t);
		let n = await (async () => {
			if (t.to) return t.to;
			if (t.to !== null && o && o.length > 0) return await We({ authorization: o[0] }).catch(() => {
				throw new be("`to` is required. Could not infer from `authorizationList`.");
			});
		})();
		if (y?.type === "json-rpc" || y === null) {
			let t;
			i !== null && (t = await Ve(e, He, "getChainId")({}), r && pt({
				currentChainId: t,
				chain: i
			}));
			let c = e.chain?.formatters?.transactionRequest?.format, l = (c || Ae)({
				...Ne(v, { format: c }),
				accessList: a,
				account: y,
				authorizationList: o,
				blobs: s,
				chainId: t,
				data: b,
				gas: u,
				gasPrice: d,
				maxFeePerBlobGas: f,
				maxFeePerGas: p,
				maxPriorityFeePerGas: m,
				nonce: h,
				to: n,
				type: g,
				value: _
			}, "sendTransaction"), x = mt.get(e.uid), S = x ? "wallet_sendTransaction" : "eth_sendTransaction";
			try {
				return await e.request({
					method: S,
					params: [l]
				}, { retryCount: 0 });
			} catch (t) {
				if (x === !1) throw t;
				let n = t;
				if (n.name === "InvalidInputRpcError" || n.name === "InvalidParamsRpcError" || n.name === "MethodNotFoundRpcError" || n.name === "MethodNotSupportedRpcError") return await e.request({
					method: "wallet_sendTransaction",
					params: [l]
				}, { retryCount: 0 }).then((t) => (mt.set(e.uid, !0), t)).catch((t) => {
					let r = t;
					throw r.name === "MethodNotFoundRpcError" || r.name === "MethodNotSupportedRpcError" ? (mt.set(e.uid, !1), n) : r;
				});
				throw n;
			}
		}
		if (y?.type === "local") {
			let t = (() => {
				if (!y.nonceManager || h !== void 0) return y.nonceManager;
				let e = y.nonceManager;
				return {
					async consume(t) {
						x = {
							address: t.address,
							chainId: t.chainId
						};
						let n = await e.consume(t);
						return x = {
							...x,
							nonce: n
						}, n;
					},
					get(t) {
						return e.get(t);
					},
					increment(t) {
						return e.increment(t);
					},
					reset(t) {
						return e.reset(t);
					}
				};
			})(), r = await Ve(e, Qe, "prepareTransactionRequest")({
				account: y,
				accessList: a,
				authorizationList: o,
				blobs: s,
				chain: i,
				data: b,
				gas: u,
				gasPrice: d,
				maxFeePerBlobGas: f,
				maxFeePerGas: p,
				maxPriorityFeePerGas: m,
				nonce: h,
				nonceManager: t,
				parameters: [...Ke, "sidecars"],
				type: g,
				value: _,
				...v,
				to: n
			}), c = i?.serializers?.transaction, l = await y.signTransaction(r, { serializer: c }), S = (i ?? e.chain)?.serializers?.transactionEnvelope, ee = S ? await S({
				serializedTransaction: l,
				transaction: r
			}) : l;
			return await Ve(e, ct, "sendRawTransaction")({ serializedTransaction: ee });
		}
		throw y?.type === "smart" ? new st({
			metaMessages: ["Consider using the `sendUserOperation` Action instead."],
			docsPath: "/docs/actions/bundler/sendUserOperation",
			type: "smart"
		}) : new st({
			docsPath: "/docs/actions/wallet/sendTransaction",
			type: y?.type
		});
	} catch (e) {
		throw e instanceof st ? e : (x && y?.nonceManager?.reset(x), Ze(e, {
			...t,
			account: y,
			chain: t.chain || void 0
		}));
	}
}
// node_modules/viem/_esm/actions/wallet/writeContract.js
async function gt(e, t) {
	return gt.internal(e, ht, "sendTransaction", t);
}
(function(e) {
	e.internal = async function(e, t, n, r) {
		let { abi: i, account: a = e.account, address: o, args: s, functionName: c, ...l } = r;
		if (a === void 0) throw new Je({ docsPath: "/docs/contract/writeContract" });
		let u = a ? ye(a) : null, d = xe({
			abi: i,
			args: s,
			functionName: c
		});
		try {
			return await Ve(e, t, n)({
				data: d,
				to: o,
				account: u,
				...l
			});
		} catch (e) {
			throw rt(e, {
				abi: i,
				address: o,
				args: s,
				docsPath: "/docs/contract/writeContract",
				functionName: c,
				sender: u?.address
			});
		}
	};
})(gt || (gt = {}));
// node_modules/viem/_esm/utils/unit/parseUnits.js
function _t(e, t) {
	return ve(e, t);
}
// node_modules/viem/_esm/actions/wallet/signMessage.js
async function vt(e, { account: t = e.account, message: n }) {
	if (!t) throw new Je({ docsPath: "/docs/actions/wallet/signMessage" });
	let r = ye(t);
	if (r.signMessage) return r.signMessage({ message: n });
	let i = typeof n == "string" ? Oe(n) : n.raw instanceof Uint8Array ? je(n.raw) : n.raw;
	return e.request({
		method: "personal_sign",
		params: [i, r.address]
	}, { retryCount: 0 });
}
// node_modules/viem/_esm/clients/transports/custom.js
function yt(e, t = {}) {
	let { key: n = "custom", methods: r, name: i = "Custom Provider", retryDelay: a } = t;
	return ({ retryCount: o }) => it({
		key: n,
		methods: r,
		name: i,
		request: e.request.bind(e),
		retryCount: t.retryCount ?? o,
		retryDelay: a,
		type: "custom"
	});
}
// node_modules/@reown/appkit-controllers/dist/esm/src/utils/ProviderReauthUtil.js
var bt = Symbol("appkit.coinbaseReauthWrapped"), xt = 5, St = /* @__PURE__ */ new WeakMap();
function Ct(e) {
	return typeof e == "string" && e.toLowerCase().includes("coinbase");
}
function wt(e, t = 0) {
	if (!e || typeof e != "object" || t > xt) return !1;
	let n = e;
	return n.code === 4100 || typeof n.message == "string" && n.message.includes("eth_requestAccounts") ? !0 : n.cause && n.cause !== e ? wt(n.cause, t + 1) : !1;
}
async function Tt(e) {
	let t = D.getActiveCaipNetwork("eip155")?.id;
	typeof t == "number" && await e.request({
		method: "wallet_switchEthereumChain",
		params: [{ chainId: `0x${t.toString(16)}` }]
	});
}
function Et(e) {
	let t = e;
	if (!e || typeof t.request != "function" || e[bt]) return e;
	let n = St.get(e);
	if (n) return n;
	async function r(e) {
		try {
			return await t.request(e);
		} catch (n) {
			if (!wt(n)) throw n;
			return await t.request({ method: "eth_requestAccounts" }), e.method === "eth_sendTransaction" && await Tt(t), t.request(e);
		}
	}
	let i = new Proxy(e, { get(e, t) {
		if (t === bt) return !0;
		if (t === "request") return r;
		let n = Reflect.get(e, t, e);
		return typeof n == "function" ? n.bind(e) : n;
	} });
	return St.set(e, i), i;
}
function Dt(e) {
	let { connectorId: t, chainNamespace: n, provider: r } = e;
	return n === "eip155" && Ct(t) && typeof r == "object" && r ? Et(r) : r;
}
// node_modules/@reown/appkit-controllers/dist/esm/src/utils/UrlUtils.js
function Ot(e) {
	try {
		return new URL(e);
	} catch {
		return null;
	}
}
function kt(e) {
	let t = e.split("/"), n = t.length > 0 && t[0] !== void 0 ? t[0] : "", r = n.lastIndexOf(":");
	return r === -1 ? { host: n } : {
		host: n.slice(0, r),
		port: n.slice(r + 1)
	};
}
function At(e) {
	let t = e.indexOf("://");
	if (t === -1) return null;
	let n = e.slice(0, t), r = t + 3, i = e.indexOf("/", r);
	i === -1 && (i = e.length);
	let a = e.slice(r, i), o = a.lastIndexOf(":");
	return o === -1 ? {
		scheme: n,
		host: a
	} : {
		scheme: n,
		host: a.slice(0, o),
		port: a.slice(o + 1)
	};
}
function jt(e, t) {
	if (t.includes("://")) {
		let n = Ot(t);
		return n ? n.origin === e : !1;
	}
	let { host: n, port: r } = kt(t), i = e.indexOf("://");
	if (i !== -1) {
		let t = i + 3, a = e.indexOf("/", t);
		a === -1 && (a = e.length);
		let o = e.slice(t, a);
		return r === void 0 ? n === o.split(":")[0] : `${n}:${r}` === o;
	}
	let a = Ot(e);
	return a ? r === void 0 ? n === a.hostname : n === a.hostname && r === (a.port || void 0) : !1;
}
function Mt(e, t, n) {
	let r = n, i, a = r.indexOf("://");
	a !== -1 && (i = r.slice(0, a), r = r.slice(a + 3));
	let o = r.indexOf("/");
	o !== -1 && (r = r.slice(0, o));
	let s = r, c, l = s.lastIndexOf(":");
	l !== -1 && (c = s.slice(l + 1), s = s.slice(0, l));
	let u = s.split(".");
	for (let e of u) if (e.includes("*") && e !== "*") return !1;
	let d = e.protocol.replace(/:$/u, "");
	if (i && i !== d || c !== void 0 && c !== "*" && c !== e.port) return !1;
	let f = At(t), p = (f ? f.host : e.hostname).split(".");
	if (u.length !== p.length) return !1;
	for (let e = u.length - 1; e >= 0; --e) {
		let t = u[e], n = p[e];
		if (t !== "*" && t !== n) return !1;
	}
	return !0;
}
// node_modules/@reown/appkit-controllers/dist/esm/src/utils/WalletConnectUtil.js
var Nt = {
	ton: ["ton_sendMessage", "ton_signData"],
	solana: [
		"solana_signMessage",
		"solana_signTransaction",
		"solana_requestAccounts",
		"solana_getAccounts",
		"solana_signAllTransactions",
		"solana_signAndSendTransaction"
	],
	eip155: [
		"eth_accounts",
		"eth_requestAccounts",
		"eth_sendRawTransaction",
		"eth_sign",
		"eth_signTransaction",
		"eth_signTypedData",
		"eth_signTypedData_v3",
		"eth_signTypedData_v4",
		"eth_sendTransaction",
		"personal_sign",
		"wallet_switchEthereumChain",
		"wallet_addEthereumChain",
		"wallet_getPermissions",
		"wallet_requestPermissions",
		"wallet_registerOnboarding",
		"wallet_watchAsset",
		"wallet_scanQRCode",
		"wallet_getCallsStatus",
		"wallet_showCallsStatus",
		"wallet_sendCalls",
		"wallet_getCapabilities",
		"wallet_grantPermissions",
		"wallet_revokePermissions",
		"wallet_getAssets"
	],
	bip122: [
		"sendTransfer",
		"signMessage",
		"signPsbt",
		"getAccountAddresses"
	],
	tron: ["tron_signMessage", "tron_signTransaction"],
	stellar: [
		"stellar_signXDR",
		"stellar_signAndSubmitXDR",
		"stellar_signMessage",
		"stellar_signAuthEntry"
	]
}, U = {
	RPC_ERROR_CODE: {
		USER_REJECTED: 5e3,
		USER_REJECTED_METHODS: 5002
	},
	getMethodsByChainNamespace(e) {
		return Nt[e] || [];
	},
	createDefaultNamespace(e) {
		return {
			methods: this.getMethodsByChainNamespace(e),
			events: ["accountsChanged", "chainChanged"],
			chains: [],
			rpcMap: {}
		};
	},
	applyNamespaceOverrides(e, t) {
		if (!t) return { ...e };
		let n = { ...e }, r = /* @__PURE__ */ new Set();
		if (t.methods && Object.keys(t.methods).forEach((e) => r.add(e)), t.chains && Object.keys(t.chains).forEach((e) => r.add(e)), t.events && Object.keys(t.events).forEach((e) => r.add(e)), t.rpcMap && Object.keys(t.rpcMap).forEach((e) => {
			let [t] = e.split(":");
			t && r.add(t);
		}), r.forEach((e) => {
			n[e] || (n[e] = this.createDefaultNamespace(e));
		}), t.methods && Object.entries(t.methods).forEach(([e, t]) => {
			n[e] && (n[e].methods = t);
		}), t.chains && Object.entries(t.chains).forEach(([e, t]) => {
			n[e] && (n[e].chains = t);
		}), t.events && Object.entries(t.events).forEach(([e, t]) => {
			n[e] && (n[e].events = t);
		}), t.rpcMap) {
			let e = /* @__PURE__ */ new Set();
			Object.entries(t.rpcMap).forEach(([t, r]) => {
				let [i, a] = t.split(":");
				i && a && n[i] && (n[i].rpcMap || (n[i].rpcMap = {}), e.has(i) || (n[i].rpcMap = {}, e.add(i)), n[i].rpcMap[a] = r);
			});
		}
		return n;
	},
	createNamespaces(e, t) {
		let n = e.reduce((e, t) => {
			let { id: n, chainNamespace: r, rpcUrls: i } = t, a = i.default.http[0];
			e[r] || (e[r] = this.createDefaultNamespace(r));
			let o = `${r}:${n}`, s = e[r];
			switch (s.chains.push(o), o) {
				case "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp":
					s.chains.push("solana:4sGjMW1sUnHzSxGspuhpqLDx6wiyjNtZ");
					break;
				case "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1": s.chains.push("solana:8E9rvCKLFQia2Y35HXjjpWzj8weVo44K");
			}
			return s?.rpcMap && a && (s.rpcMap[n] = a), e;
		}, {});
		return this.applyNamespaceOverrides(n, t);
	},
	resolveReownName: async (e) => {
		let t = await le.resolveName(e);
		return (t?.addresses ? Object.values(t.addresses) : [])[0]?.address || !1;
	},
	getChainsFromNamespaces(e = {}) {
		return Object.values(e).flatMap((e) => {
			let t = e.chains || [], n = e.accounts.map((e) => {
				let [t, n] = e.split(":");
				return `${t}:${n}`;
			});
			return Array.from(/* @__PURE__ */ new Set([...t, ...n]));
		});
	},
	isSessionEventData(e) {
		return typeof e == "object" && !!e && "id" in e && "topic" in e && "params" in e && typeof e.params == "object" && e.params !== null && "chainId" in e.params && "event" in e.params && typeof e.params.event == "object" && e.params.event !== null;
	},
	isUserRejectedRequestError(e) {
		try {
			if (typeof e == "object" && e) {
				let t = e, n = typeof t.code == "number", r = n && t.code === U.RPC_ERROR_CODE.USER_REJECTED_METHODS, i = n && t.code === U.RPC_ERROR_CODE.USER_REJECTED;
				return r || i;
			}
			return !1;
		} catch {
			return !1;
		}
	},
	isOriginAllowed(e, t, n) {
		let r = [...t, ...n];
		if (t.length === 0) return !0;
		let i = Ot(e);
		if (!i) return r.some((t) => !t.includes("*") && t === e);
		if (i.hostname === "localhost" || i.hostname === "127.0.0.1") return !0;
		for (let t of r) if (t.includes("*")) {
			if (Mt(i, e, t)) return !0;
		} else if (jt(e, t)) return !0;
		return !1;
	},
	listenWcProvider({ universalProvider: e, namespace: t, onConnect: n, onDisconnect: r, onAccountsChanged: i, onChainChanged: a, onDisplayUri: o }) {
		n && e.on("connect", () => {
			n(U.getWalletConnectAccounts(e, t));
		}), r && e.on("disconnect", () => {
			r();
		}), i && e.on("accountsChanged", (n) => {
			try {
				let r = e.session?.namespaces?.[t]?.accounts || [], a = e.rpcProviders?.[t]?.getDefaultChain(), o = n.map((e) => {
					let n = r.find((n) => n.includes(`${t}:${a}:${e}`));
					if (!n) return;
					let { chainId: i, chainNamespace: o } = g.parseCaipAddress(n);
					return {
						address: e,
						chainId: i,
						chainNamespace: o
					};
				}).filter((e) => e !== void 0);
				o.length > 0 && i(o);
			} catch (e) {
				console.warn("Failed to parse accounts for namespace on accountsChanged event", t, n, e);
			}
		}), a && e.on("chainChanged", (e) => {
			a(e);
		}), o && e.on("display_uri", (e) => {
			o(e);
		});
	},
	getWalletConnectAccounts(e, t) {
		let n = /* @__PURE__ */ new Set(), r = e?.session?.namespaces?.[t]?.accounts?.map((e) => g.parseCaipAddress(e)).filter(({ address: e }) => !n.has(e.toLowerCase()) && (n.add(e.toLowerCase()), !0));
		return r && r.length > 0 ? r : [];
	}
}, Pt = [w.CONNECTOR_ID.AUTH, w.CONNECTOR_ID.WALLET_CONNECT], Ft = class {
	constructor(e) {
		this.availableConnectors = [], this.availableConnections = [], this.providerHandlers = {}, this.eventListeners = /* @__PURE__ */ new Map(), this.getCaipNetworks = (e) => D.getCaipNetworks(e), this.getConnectorId = (e) => A.getConnectorId(e), e && this.construct(e);
	}
	construct(e) {
		this.projectId = e.projectId, this.namespace = e.namespace, this.adapterType = e.adapterType;
	}
	get connectors() {
		return this.availableConnectors;
	}
	get connections() {
		return this.availableConnections;
	}
	get networks() {
		return this.getCaipNetworks(this.namespace);
	}
	onAuthConnected({ accounts: e, chainId: t }) {
		let n = this.getCaipNetworks().filter((e) => e.chainNamespace === this.namespace).find((e) => e.id.toString() === t?.toString());
		e && n && this.addConnection({
			connectorId: w.CONNECTOR_ID.AUTH,
			accounts: e,
			caipNetwork: n
		});
	}
	setAuthProvider(e) {
		e.onConnect(this.onAuthConnected.bind(this)), e.onSocialConnected(this.onAuthConnected.bind(this)), this.addConnector({
			id: w.CONNECTOR_ID.AUTH,
			type: "AUTH",
			name: w.CONNECTOR_NAMES.AUTH,
			provider: e,
			imageId: void 0,
			chain: this.namespace,
			chains: []
		});
	}
	addConnector(...e) {
		let t = /* @__PURE__ */ new Set();
		this.availableConnectors = [...e, ...this.availableConnectors].filter((e) => !t.has(e.id) && (t.add(e.id), !0)), this.emit("connectors", this.availableConnectors);
	}
	addConnection(...e) {
		let t = /* @__PURE__ */ new Set();
		this.availableConnections = [...e, ...this.availableConnections].filter((e) => !t.has(e.connectorId.toLowerCase()) && (t.add(e.connectorId.toLowerCase()), !0)), this.emit("connections", this.availableConnections);
	}
	deleteConnection(e) {
		this.availableConnections = this.availableConnections.filter((t) => t.connectorId.toLowerCase() !== e.toLowerCase()), this.emit("connections", this.availableConnections);
	}
	clearConnections(e = !1) {
		this.availableConnections = [], e && this.emit("connections", this.availableConnections);
	}
	setStatus(e, t) {
		D.setAccountProp("status", e, t);
	}
	on(e, t) {
		this.eventListeners.has(e) || this.eventListeners.set(e, /* @__PURE__ */ new Set()), this.eventListeners.get(e)?.add(t);
	}
	off(e, t) {
		let n = this.eventListeners.get(e);
		n && n.delete(t);
	}
	removeAllEventListeners() {
		this.eventListeners.forEach((e) => {
			e.clear();
		});
	}
	emit(e, t) {
		let n = this.eventListeners.get(e);
		n && n.forEach((e) => e(t));
	}
	async connectWalletConnect(e) {
		try {
			return { clientId: (await this.getWalletConnectConnector().connectWalletConnect()).clientId };
		} catch (e) {
			throw U.isUserRejectedRequestError(e) ? new m(e) : e;
		}
	}
	async switchNetwork(e) {
		let { caipNetwork: t } = e, n = T.getProviderId(t.chainNamespace), r = T.getProvider(t.chainNamespace);
		if (!r) throw Error("Provider not found");
		if (n === "WALLET_CONNECT") r.setDefaultChain(t.caipNetworkId);
		else if (n === "AUTH") {
			let e = A.getAuthConnector()?.provider;
			if (!e) throw Error("Auth provider not found");
			let n = x(t.chainNamespace);
			await e.switchNetwork({ chainId: t.caipNetworkId });
			let r = await e.getUser({
				chainId: t.caipNetworkId,
				preferredAccountType: n
			});
			this.emit("switchNetwork", r);
		}
	}
	getWalletConnectConnector() {
		let e = this.connectors.find((e) => e.id === "walletConnect");
		if (!e) throw Error("WalletConnectConnector not found");
		return e;
	}
	onConnect(e, t) {
		if (e.length > 0) {
			let { address: n, chainId: r } = p.getAccount(e[0]), i = this.getCaipNetworks().filter((e) => e.chainNamespace === this.namespace).find((e) => e.id.toString() === r?.toString()), a = this.connectors.find((e) => e.id === t);
			n && (this.emit("accountChanged", {
				address: n,
				chainId: r,
				connector: a
			}), this.addConnection({
				connectorId: t,
				accounts: e.map((e) => {
					let { address: t } = p.getAccount(e);
					return { address: t };
				}),
				caipNetwork: i
			}));
		}
	}
	onAccountsChanged(e, t, n = !0) {
		if (e.length > 0) {
			let { address: n } = p.getAccount(e[0]), r = this.getConnection({
				connectorId: t,
				connections: this.connections,
				connectors: this.connectors
			});
			n && this.getConnectorId(w.CHAIN.EVM)?.toLowerCase() === t.toLowerCase() && this.emit("accountChanged", {
				address: n,
				chainId: r?.caipNetwork?.id,
				connector: r?.connector
			}), this.addConnection({
				connectorId: t,
				accounts: e.map((e) => {
					let { address: t } = p.getAccount(e);
					return { address: t };
				}),
				caipNetwork: r?.caipNetwork
			});
		} else n && this.onDisconnect(t);
	}
	onDisconnect(e) {
		this.removeProviderListeners(e), this.deleteConnection(e), this.getConnectorId(w.CHAIN.EVM)?.toLowerCase() === e.toLowerCase() && this.emitFirstAvailableConnection(), this.connections.length === 0 && this.emit("disconnect");
	}
	onChainChanged(e, t) {
		let n = typeof e == "string" && e.startsWith("0x") ? parseInt(e, 16).toString() : e.toString(), r = this.getConnection({
			connectorId: t,
			connections: this.connections,
			connectors: this.connectors
		}), i = this.getCaipNetworks().filter((e) => e.chainNamespace === this.namespace).find((e) => e.id.toString() === n);
		r && this.addConnection({
			connectorId: t,
			accounts: r.accounts,
			caipNetwork: i
		}), this.getConnectorId(w.CHAIN.EVM)?.toLowerCase() === t.toLowerCase() && this.emit("switchNetwork", { chainId: n });
	}
	listenProviderEvents(e, t) {
		if (Pt.includes(e)) return;
		let n = (t) => this.onAccountsChanged(t, e), r = (t) => this.onChainChanged(t, e), i = () => this.onDisconnect(e);
		this.providerHandlers[e] || (t.on("disconnect", i), t.on("accountsChanged", n), t.on("chainChanged", r), this.providerHandlers[e] = {
			provider: t,
			disconnect: i,
			accountsChanged: n,
			chainChanged: r
		});
	}
	removeProviderListeners(e) {
		if (this.providerHandlers[e]) {
			let { provider: t, disconnect: n, accountsChanged: r, chainChanged: i } = this.providerHandlers[e];
			t.removeListener("disconnect", n), t.removeListener("accountsChanged", r), t.removeListener("chainChanged", i), this.providerHandlers[e] = null;
		}
	}
	emitFirstAvailableConnection() {
		let e = this.getConnection({
			connections: this.connections,
			connectors: this.connectors
		});
		if (e) {
			let [t] = e.accounts;
			this.emit("accountChanged", {
				address: t?.address,
				chainId: e.caipNetwork?.id,
				connector: e.connector
			});
		}
	}
	getConnection({ address: e, connectorId: t, connections: n, connectors: r }) {
		if (t) {
			let i = n.find((e) => e.connectorId.toLowerCase() === t.toLowerCase());
			if (!i) return null;
			let a = r.find((e) => e.id.toLowerCase() === i.connectorId.toLowerCase()), o = e ? i.accounts.find((t) => t.address.toLowerCase() === e.toLowerCase()) : i.accounts[0];
			return {
				...i,
				account: o,
				connector: a
			};
		}
		let i = n.find((e) => e.accounts.length > 0 && r.some((t) => t.id.toLowerCase() === e.connectorId.toLowerCase()));
		if (i) {
			let [e] = i.accounts, t = r.find((e) => e.id.toLowerCase() === i.connectorId.toLowerCase());
			return {
				...i,
				account: e,
				connector: t
			};
		}
		return null;
	}
}, It = class {
	constructor({ provider: e, namespace: t }) {
		this.id = w.CONNECTOR_ID.WALLET_CONNECT, this.name = "WalletConnect", this.type = "WALLET_CONNECT", this.imageId = "ef1a1fcf-7fe8-4d69-bd6d-fda1345b4400", this.getCaipNetworks = D.getCaipNetworks.bind(D), this.caipNetworks = this.getCaipNetworks(), this.provider = e, this.chain = t;
	}
	get chains() {
		return this.getCaipNetworks();
	}
	async connectWalletConnect() {
		if (!await this.authenticate()) {
			let e = this.getCaipNetworks(), t = s.state.universalProviderConfigOverride, n = U.createNamespaces(e, t);
			await this.provider.connect({ optionalNamespaces: n });
		}
		return {
			clientId: await this.provider.client.core.crypto.getClientId(),
			session: this.provider.session
		};
	}
	async disconnect() {
		await this.provider.disconnect();
	}
	async authenticate() {
		let e = this.chains.map((e) => e.caipNetworkId), t = s.state.universalProviderConfigOverride?.methods?.[w.CHAIN.EVM];
		return N.universalProviderAuthenticate({
			universalProvider: this.provider,
			chains: e,
			methods: t ?? Lt
		});
	}
}, Lt = [
	"eth_accounts",
	"eth_requestAccounts",
	"eth_sendRawTransaction",
	"eth_sign",
	"eth_signTransaction",
	"eth_signTypedData",
	"eth_signTypedData_v3",
	"eth_signTypedData_v4",
	"eth_sendTransaction",
	"personal_sign",
	"wallet_switchEthereumChain",
	"wallet_addEthereumChain",
	"wallet_getPermissions",
	"wallet_requestPermissions",
	"wallet_registerOnboarding",
	"wallet_watchAsset",
	"wallet_scanQRCode",
	"wallet_getCallsStatus",
	"wallet_sendCalls",
	"wallet_getCapabilities",
	"wallet_grantPermissions",
	"wallet_revokePermissions",
	"wallet_getAssets"
], Rt = {
	getInitialWallets() {
		return ie.connectorList().map((e) => e.kind === "connector" ? this.mapConnectorToWalletItem(e.connector, e.subtype) : e.kind === "wallet" ? this.mapWalletToWalletItem(e.wallet) : null).filter(Boolean);
	},
	getWalletConnectWallets(e, t) {
		return t.length > 0 ? t.map((e) => this.mapWalletToWalletItem(e)) : u.getWalletConnectWallets(e).map((e) => this.mapWalletToWalletItem(e));
	},
	serializeWcWallet(e) {
		return e ? { walletInfo: {
			description: e.description,
			supportedChains: e.chains,
			website: e.homepage,
			installationLinks: {
				appStore: e.app_store,
				playStore: e.play_store,
				chromeStore: e.chrome_store,
				desktopLink: e.desktop_link
			},
			deepLink: e.mobile_link,
			linkMode: e.link_mode,
			isCertified: e.badge_type === "certified",
			supportsWcPay: e.supports_wcpay ?? !1
		} } : { walletInfo: {} };
	},
	mapConnectorToWalletItem(e, t) {
		let n = e.connectors?.length ? e.connectors?.map((e) => ({
			id: e.id,
			chain: e.chain,
			chainImageUrl: i.getChainNamespaceImageUrl(e.chain)
		})) || [] : [{
			id: e.id,
			chain: e.chain,
			chainImageUrl: i.getChainNamespaceImageUrl(e.chain)
		}];
		return {
			id: e.id,
			connectors: t === "walletConnect" ? [] : n,
			name: e.name,
			imageUrl: e.imageUrl || i.getAssetImageUrl(e.imageId),
			imageId: e.imageId,
			isInjected: t !== "walletConnect",
			isRecent: !1,
			...this.serializeWcWallet(e.explorerWallet)
		};
	},
	mapWalletToWalletItem(e) {
		return {
			id: e.id,
			connectors: [],
			name: e.name,
			imageUrl: i.getWalletImageUrl(e.image_id),
			imageId: e.image_id,
			isInjected: !1,
			isRecent: !1,
			...this.serializeWcWallet(e)
		};
	},
	mapWalletItemToWcWallet(e) {
		return {
			id: e.id,
			name: e.name,
			image_id: e.imageId,
			image_url: e.imageUrl,
			description: e.walletInfo.description,
			mobile_link: e.walletInfo.deepLink,
			link_mode: e.walletInfo.linkMode ?? null,
			chains: e.walletInfo.supportedChains
		};
	}
}, W = {
	async fetchWallets(e) {
		let { query: t, ...r } = e ?? {}, i = r.search ?? t;
		i ? await n.searchWallet({
			...r,
			search: i
		}) : (n.state.search = [], await n.fetchWalletsByPage({
			page: 1,
			...r
		}));
	},
	getWalletList() {
		return {
			wallets: Rt.getInitialWallets(),
			wcWallets: Rt.getWalletConnectWallets(n.state.wallets, n.state.search),
			page: n.state.page,
			count: n.state.count
		};
	},
	subscribeWalletList(e) {
		let t = [
			O(n.state, "wallets", e),
			O(n.state, "search", e),
			O(n.state, "page", e),
			O(n.state, "count", e)
		];
		return () => t.forEach((e) => e());
	},
	async prefetchWalletConnectUri(e) {
		this.resetWcUri(), await C.connectWalletConnect({ cache: "auto" });
	},
	getWalletConnectUri() {
		return {
			wcUri: C.state.wcUri,
			wcError: !!C.state.wcError,
			wcFetchingUri: C.state.wcFetchingUri,
			wcPairingExpiry: C.state.wcPairingExpiry
		};
	},
	subscribeWalletConnectUri(e) {
		let t = [
			O(C.state, "wcUri", e),
			O(C.state, "wcError", e),
			O(C.state, "wcFetchingUri", e),
			O(C.state, "wcPairingExpiry", e)
		];
		return () => t.forEach((e) => e());
	},
	async connect(e, t, n) {
		y.set({ connectingWallet: e });
		let r = p.isMobile(), i = t || D.state.activeChain;
		try {
			let t = e?.connectors.find((e) => e.chain === i), a = t && i ? A.getConnector({
				id: t?.id,
				namespace: i
			}) : void 0, o = !a && i ? A.getConnector({
				id: e?.id,
				namespace: i
			}) : void 0;
			if (e?.isInjected && a) await _.connectExternal(a);
			else if (o) await _.connectExternal(o);
			else if (r) {
				let t = Rt.mapWalletItemToWcWallet(e);
				t.mobile_link ? (b.assertWcUriForDeeplink(), b.onConnectMobile(t, n?.wcPayUrl)) : d.handleMobileDeeplinkRedirect(e.id, i, { isCoinbaseDisabled: s.state.enableCoinbase === !1 });
			} else await C.connectWalletConnect({ cache: "never" });
		} catch (e) {
			throw y.set({ connectingWallet: void 0 }), e;
		}
	},
	resetWcUri() {
		C.resetUri(), C.setWcLinking(void 0);
	},
	resetConnectingWallet() {
		y.set({ connectingWallet: void 0 });
	}
}, zt = {
	TOKEN_ADDRESSES_BY_SYMBOL: { USDC: {
		8453: me.asset,
		84532: he.asset
	} },
	getTokenSymbolByAddress(e) {
		if (!e) return;
		let [t] = Object.entries(zt.TOKEN_ADDRESSES_BY_SYMBOL).find(([t, n]) => Object.values(n).includes(e)) ?? [];
		return t;
	}
}, Bt = { createLogger(e, t = "error") {
	let n = se({ level: t }), { logger: r } = ae({ opts: n });
	return r.error = (...t) => {
		for (let n of t) if (n instanceof Error) {
			e(n, ...t);
			return;
		}
		e(void 0, ...t);
	}, r;
} }, Vt = class e {
	constructor() {}
	static getInstance({ projectId: t, chainId: n, enableLogger: r, onTimeout: i, abortController: a, getActiveCaipNetwork: o, getCaipNetworks: c }) {
		let { metadata: l, sdkVersion: u, sdkType: d } = s.getSnapshot();
		return e.instance || (e.instance = new ce({
			projectId: t,
			chainId: n,
			enableLogger: r,
			onTimeout: i,
			abortController: a,
			getActiveCaipNetwork: o,
			getCaipNetworks: c,
			enableCloudAuthAccount: !!s.state.remoteFeatures?.emailCapture,
			metadata: l,
			sdkVersion: u,
			sdkType: d
		})), e.instance;
	}
};
// node_modules/base-x/src/esm/index.js
function Ht(e) {
	if (e.length >= 255) throw TypeError("Alphabet too long");
	let t = /* @__PURE__ */ new Uint8Array(256);
	for (let e = 0; e < t.length; e++) t[e] = 255;
	for (let n = 0; n < e.length; n++) {
		let r = e.charAt(n), i = r.charCodeAt(0);
		if (t[i] !== 255) throw TypeError(r + " is ambiguous");
		t[i] = n;
	}
	let n = e.length, r = e.charAt(0), i = Math.log(n) / Math.log(256), a = Math.log(256) / Math.log(n);
	function o(t) {
		if (t instanceof Uint8Array || (ArrayBuffer.isView(t) ? t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Array.isArray(t) && (t = Uint8Array.from(t))), !(t instanceof Uint8Array)) throw TypeError("Expected Uint8Array");
		if (t.length === 0) return "";
		let i = 0, o = 0, s = 0, c = t.length;
		for (; s !== c && t[s] === 0;) s++, i++;
		let l = (c - s) * a + 1 >>> 0, u = new Uint8Array(l);
		for (; s !== c;) {
			let e = t[s], r = 0;
			for (let t = l - 1; (e !== 0 || r < o) && t !== -1; t--, r++) e += 256 * u[t] >>> 0, u[t] = e % n >>> 0, e = e / n >>> 0;
			if (e !== 0) throw Error("Non-zero carry");
			o = r, s++;
		}
		let d = l - o;
		for (; d !== l && u[d] === 0;) d++;
		let f = r.repeat(i);
		for (; d < l; ++d) f += e.charAt(u[d]);
		return f;
	}
	function s(e) {
		if (typeof e != "string") throw TypeError("Expected String");
		if (e.length === 0) return /* @__PURE__ */ new Uint8Array();
		let a = 0, o = 0, s = 0;
		for (; e[a] === r;) o++, a++;
		let c = (e.length - a) * i + 1 >>> 0, l = new Uint8Array(c);
		for (; a < e.length;) {
			let r = e.charCodeAt(a);
			if (r > 255) return;
			let i = t[r];
			if (i === 255) return;
			let o = 0;
			for (let e = c - 1; (i !== 0 || o < s) && e !== -1; e--, o++) i += n * l[e] >>> 0, l[e] = i % 256 >>> 0, i = i / 256 >>> 0;
			if (i !== 0) throw Error("Non-zero carry");
			s = o, a++;
		}
		let u = c - s;
		for (; u !== c && l[u] === 0;) u++;
		let d = new Uint8Array(o + (c - u)), f = o;
		for (; u !== c;) d[f++] = l[u++];
		return d;
	}
	function c(e) {
		let t = s(e);
		if (t) return t;
		throw Error("Non-base" + n + " character");
	}
	return {
		encode: o,
		decodeUnsafe: s,
		decode: c
	};
}
var Ut = Ht("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"), G = {
	ERROR_CODE_UNRECOGNIZED_CHAIN_ID: 4902,
	ERROR_CODE_DEFAULT: 5e3,
	ERROR_INVALID_CHAIN_ID: 32603
}, Wt = class extends Ft {
	async setUniversalProvider(e) {
		if (!this.namespace) throw Error("UniversalAdapter:setUniversalProvider - namespace is required");
		return this.addConnector(new It({
			provider: e,
			caipNetworks: this.getCaipNetworks(),
			namespace: this.namespace
		})), Promise.resolve();
	}
	async connect(e) {
		return Promise.resolve({
			id: "WALLET_CONNECT",
			type: "WALLET_CONNECT",
			chainId: Number(e.chainId),
			provider: this.provider,
			address: ""
		});
	}
	async disconnect() {
		try {
			await this.getWalletConnectConnector().disconnect(), this.emit("disconnect");
		} catch (e) {
			console.warn("UniversalAdapter:disconnect - error", e);
		}
		return { connections: [] };
	}
	syncConnections() {
		return Promise.resolve();
	}
	async writeSolanaTransaction() {
		return Promise.resolve({ hash: "" });
	}
	async getAccounts({ namespace: e }) {
		let t = (this.provider?.session?.namespaces?.[e]?.accounts || []).filter((e, t, n) => n.indexOf(e) === t);
		return Promise.resolve({ accounts: t.map((t) => p.createAccount({
			caipAddress: t,
			type: e === "bip122" ? "payment" : "eoa"
		})) });
	}
	async syncConnectors() {
		return Promise.resolve();
	}
	async getBalance(e) {
		if (!(e.caipNetwork && f.BALANCE_SUPPORTED_CHAINS.includes(e.caipNetwork?.chainNamespace)) || e.caipNetwork?.testnet) return {
			balance: "0.00",
			symbol: e.caipNetwork?.nativeCurrency.symbol || ""
		};
		let t = D.getAccountData();
		if (t?.balanceLoading && e.chainId === D.state.activeCaipNetwork?.id) return {
			balance: t?.balance || "0.00",
			symbol: t?.balanceSymbol || ""
		};
		let n = (await D.fetchTokenBalance()).find((t) => t.chainId === `${e.caipNetwork?.chainNamespace}:${e.chainId}` && t.symbol === e.caipNetwork?.nativeCurrency.symbol);
		return {
			balance: n?.quantity.numeric || "0.00",
			symbol: n?.symbol || e.caipNetwork?.nativeCurrency.symbol || ""
		};
	}
	async signMessage(e) {
		let { provider: t, message: n, address: r } = e;
		if (!t) throw Error("UniversalAdapter:signMessage - provider is undefined");
		let i = "";
		return i = D.state.activeCaipNetwork?.chainNamespace === w.CHAIN.SOLANA ? (await t.request({
			method: "solana_signMessage",
			params: {
				message: Ut.encode(new TextEncoder().encode(n)),
				pubkey: r
			}
		}, D.state.activeCaipNetwork?.caipNetworkId)).signature : await t.request({
			method: "personal_sign",
			params: [n, r]
		}, D.state.activeCaipNetwork?.caipNetworkId), { signature: i };
	}
	async estimateGas() {
		return Promise.resolve({ gas: BigInt(0) });
	}
	async sendTransaction() {
		return Promise.resolve({ hash: "" });
	}
	walletGetAssets(e) {
		return Promise.resolve({});
	}
	async writeContract() {
		return Promise.resolve({ hash: "" });
	}
	emitFirstAvailableConnection() {}
	parseUnits() {
		return 0n;
	}
	formatUnits() {
		return "0";
	}
	async getCapabilities() {
		return Promise.resolve({});
	}
	async grantPermissions() {
		return Promise.resolve({});
	}
	async revokePermissions() {
		return Promise.resolve("0x");
	}
	async syncConnection() {
		return Promise.resolve({
			id: "WALLET_CONNECT",
			type: "WALLET_CONNECT",
			chainId: 1,
			provider: this.provider,
			address: ""
		});
	}
	async switchNetwork(e) {
		let { caipNetwork: t } = e, n = this.getWalletConnectConnector();
		if (t.chainNamespace === w.CHAIN.EVM) try {
			await n.provider?.request({
				method: "wallet_switchEthereumChain",
				params: [{ chainId: je(t.id) }]
			});
		} catch (e) {
			if (e.code === G.ERROR_CODE_UNRECOGNIZED_CHAIN_ID || e.code === G.ERROR_INVALID_CHAIN_ID || e.code === G.ERROR_CODE_DEFAULT || e?.data?.originalError?.code === G.ERROR_CODE_UNRECOGNIZED_CHAIN_ID) try {
				await n.provider?.request({
					method: "wallet_addEthereumChain",
					params: [{
						chainId: je(t.id),
						rpcUrls: [t?.rpcUrls.chainDefault?.http],
						chainName: t.name,
						nativeCurrency: t.nativeCurrency,
						blockExplorerUrls: [t.blockExplorers?.default.url]
					}]
				});
			} catch {
				throw Error("Chain is not supported");
			}
		}
		n.provider?.setDefaultChain(t.caipNetworkId);
	}
	getWalletConnectProvider() {
		return this.connectors.find((e) => e.type === "WALLET_CONNECT")?.provider;
	}
}, Gt = [
	"email",
	"socials",
	"swaps",
	"onramp",
	"activity",
	"reownBranding",
	"multiWallet",
	"emailCapture",
	"payWithExchange",
	"payments",
	"reownAuthentication",
	"headless"
], Kt = {
	email: {
		apiFeatureName: "social_login",
		localFeatureName: "email",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => {
			if (!e?.config) return !1;
			let t = e.config;
			return !!e.isEnabled && t.includes("email");
		},
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.email : !!e
	},
	socials: {
		apiFeatureName: "social_login",
		localFeatureName: "socials",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => {
			if (!e?.config) return !1;
			let t = e.config;
			return e.isEnabled && t.length > 0 ? t.filter((e) => e !== "email") : !1;
		},
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.socials : typeof e == "boolean" ? e ? f.DEFAULT_REMOTE_FEATURES.socials : !1 : e
	},
	swaps: {
		apiFeatureName: "swap",
		localFeatureName: "swaps",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => {
			if (!e?.config) return !1;
			let t = e.config;
			return e.isEnabled && t.length > 0 ? t : !1;
		},
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.swaps : typeof e == "boolean" ? e ? f.DEFAULT_REMOTE_FEATURES.swaps : !1 : e
	},
	onramp: {
		apiFeatureName: "onramp",
		localFeatureName: "onramp",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => {
			if (!e?.config) return !1;
			let t = e.config;
			return e.isEnabled && t.length > 0 ? t : !1;
		},
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.onramp : typeof e == "boolean" ? e ? f.DEFAULT_REMOTE_FEATURES.onramp : !1 : e
	},
	activity: {
		apiFeatureName: "activity",
		localFeatureName: "history",
		returnType: !1,
		isLegacy: !0,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.activity : !!e
	},
	reownBranding: {
		apiFeatureName: "reown_branding",
		localFeatureName: "reownBranding",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.reownBranding : !!e
	},
	emailCapture: {
		apiFeatureName: "email_capture",
		localFeatureName: "emailCapture",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => e.isEnabled && (e.config ?? []),
		processFallback: (e) => !1
	},
	multiWallet: {
		apiFeatureName: "multi_wallet",
		localFeatureName: "multiWallet",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: () => f.DEFAULT_REMOTE_FEATURES.multiWallet
	},
	payWithExchange: {
		apiFeatureName: "fund_from_exchange",
		localFeatureName: "payWithExchange",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: () => f.DEFAULT_REMOTE_FEATURES.payWithExchange
	},
	payments: {
		apiFeatureName: "payments",
		localFeatureName: "payments",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: () => f.DEFAULT_REMOTE_FEATURES.payments
	},
	reownAuthentication: {
		apiFeatureName: "reown_authentication",
		localFeatureName: "reownAuthentication",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: (e) => e === void 0 ? f.DEFAULT_REMOTE_FEATURES.reownAuthentication : !!e
	},
	headless: {
		apiFeatureName: "headless",
		localFeatureName: "headless",
		returnType: !1,
		isLegacy: !1,
		isAvailableOnBasic: !1,
		processApi: (e) => !!e.isEnabled,
		processFallback: () => f.DEFAULT_REMOTE_FEATURES.headless
	}
}, qt = {
	localSettingsOverridden: /* @__PURE__ */ new Set(),
	getApiConfig(e, t) {
		return t?.find((t) => t.id === e);
	},
	addWarning(e, t) {
		if (e !== void 0) {
			let e = Kt[t], n = e.isLegacy ? `"features.${e.localFeatureName}" (now "${t}")` : `"features.${t}"`;
			this.localSettingsOverridden.add(n);
		}
	},
	processFeature(e, t, n, r, i) {
		let a = Kt[e], o = t[a.localFeatureName];
		if (i && !a.isAvailableOnBasic) return !1;
		if (r) {
			let t = this.getApiConfig(a.apiFeatureName, n);
			return t?.config === null ? this.processFallbackFeature(e, o) : t?.config ? (o !== void 0 && this.addWarning(o, e), this.processApiFeature(e, t)) : !1;
		}
		return this.processFallbackFeature(e, o);
	},
	processApiFeature(e, t) {
		return Kt[e].processApi(t);
	},
	processFallbackFeature(e, t) {
		return Kt[e].processFallback(t);
	},
	async fetchRemoteFeatures(e) {
		let t = e.basic ?? !1, r = e.features || {};
		this.localSettingsOverridden.clear();
		let i = null, a = !1;
		try {
			i = await n.fetchProjectConfig(), a = i != null;
		} catch (e) {
			console.warn("[Reown Config] Failed to fetch remote project configuration. Using local/default values.", e);
		}
		let o = a && !t ? f.DEFAULT_REMOTE_FEATURES : f.DEFAULT_REMOTE_FEATURES_DISABLED;
		try {
			for (let e of Gt) {
				let n = this.processFeature(e, r, i, a, t);
				Object.assign(o, { [e]: n });
			}
		} catch (e) {
			return console.warn("[Reown Config] Failed to process the configuration from Cloud. Using default values.", e), f.DEFAULT_REMOTE_FEATURES;
		}
		if (a && this.localSettingsOverridden.size > 0) {
			let e = `Your local configuration for ${Array.from(this.localSettingsOverridden).join(", ")} was ignored because a remote configuration was successfully fetched. Please manage these features via your project dashboard on dashboard.reown.com.`;
			P.open({ debugMessage: F.ALERT_WARNINGS.LOCAL_CONFIGURATION_IGNORED.debugMessage(e) }, "warning");
		}
		return o;
	}
}, Jt = class {
	constructor(t) {
		this.chainNamespaces = [], this.features = {}, this.remoteFeatures = {}, this.reportedAlertErrors = {}, this.getCaipNetwork = (e, t) => e ? D.getCaipNetworks(e)?.find((e) => e.id === t) || D.getNetworkData(e)?.caipNetwork || D.getRequestedCaipNetworks(e).filter((t) => t.chainNamespace === e)?.[0] : D.state.activeCaipNetwork || this.defaultCaipNetwork, this.getCaipNetworkId = () => {
			let e = this.getCaipNetwork();
			if (e) return e.id;
		}, this.getCaipNetworks = (e) => D.getCaipNetworks(e), this.getActiveChainNamespace = () => D.state.activeChain, this.setRequestedCaipNetworks = (e, t) => {
			D.setRequestedCaipNetworks(e, t);
		}, this.getApprovedCaipNetworkIds = () => D.getAllApprovedCaipNetworkIds(), this.getCaipAddress = (e) => D.state.activeChain === e || !e ? D.state.activeCaipAddress : D.state.chains.get(e)?.accountState?.caipAddress, this.setClientId = (t) => {
			e.setClientId(t);
		}, this.getProvider = (e) => T.getProvider(e), this.getProviderType = (e) => T.getProviderId(e), this.getPreferredAccountType = (e) => x(e), this.setCaipAddress = (e, t, n = !1) => {
			if (e !== null) {
				let t = e.split(":");
				if (t.length !== 3 || t.some((e) => !e)) {
					console.warn(`[AppKit] setCaipAddress: invalid CAIP-10 address rejected: "${e}"`);
					return;
				}
			}
			D.setAccountProp("caipAddress", e, t, n), D.setAccountProp("address", p.getPlainAddress(e), t, n);
		}, this.setBalance = (e, t, n) => {
			D.setAccountProp("balance", e, n), D.setAccountProp("balanceSymbol", t, n);
		}, this.setProfileName = (e, t) => {
			D.setAccountProp("profileName", e, t);
		}, this.setProfileImage = (e, t) => {
			D.setAccountProp("profileImage", e, t);
		}, this.setUser = (e, t) => {
			D.setAccountProp("user", e, t);
		}, this.resetAccount = (e) => {
			D.resetAccount(e);
		}, this.setCaipNetwork = (e) => {
			D.setActiveCaipNetwork(e);
		}, this.setCaipNetworkOfNamespace = (e, t) => {
			D.setChainNetworkData(t, { caipNetwork: e });
		}, this.setStatus = (e, t) => {
			D.setAccountProp("status", e, t), A.isConnected() ? o.setConnectionStatus("connected") : o.setConnectionStatus("disconnected");
		}, this.getAddressByChainNamespace = (e) => D.getAccountData(e)?.address, this.setConnectors = (e) => {
			let t = [...A.state.allConnectors, ...e];
			A.setConnectors(t);
		}, this.setConnections = (e, t) => {
			o.setConnections(e, t), C.setConnections(e, t);
		}, this.fetchIdentity = (t) => e.fetchIdentity(t), this.getReownName = (e) => le.getNamesForAddress(e), this.getConnectors = () => A.getConnectors(), this.getConnectorImage = (e) => i.getConnectorImage(e), this.getConnections = (e) => this.remoteFeatures.multiWallet ? b.getConnectionsData(e).connections : (P.open(w.REMOTE_FEATURES_ALERTS.MULTI_WALLET_NOT_ENABLED.DEFAULT, "info"), []), this.getRecentConnections = (e) => this.remoteFeatures.multiWallet ? b.getConnectionsData(e).recentConnections : (P.open(w.REMOTE_FEATURES_ALERTS.MULTI_WALLET_NOT_ENABLED.DEFAULT, "info"), []), this.switchConnection = async (e) => {
			this.remoteFeatures.multiWallet ? await C.switchConnection(e) : P.open(w.REMOTE_FEATURES_ALERTS.MULTI_WALLET_NOT_ENABLED.DEFAULT, "info");
		}, this.deleteConnection = (e) => {
			this.remoteFeatures.multiWallet ? (o.deleteAddressFromConnection(e), C.syncStorageConnections()) : P.open(w.REMOTE_FEATURES_ALERTS.MULTI_WALLET_NOT_ENABLED.DEFAULT, "info");
		}, this.setConnectedWalletInfo = (e, t) => {
			let n = T.getProviderId(t), r = e ? {
				...e,
				type: n
			} : void 0;
			D.setAccountProp("connectedWalletInfo", r, t);
		}, this.getIsConnectedState = () => !!D.state.activeCaipAddress, this.addAddressLabel = (e, t, n) => {
			let r = D.getAccountData(n)?.addressLabels || {};
			D.setAccountProp("addressLabels", {
				...r,
				[e]: t
			}, n);
		}, this.removeAddressLabel = (e, t) => {
			let n = D.getAccountData(t)?.addressLabels || {};
			D.setAccountProp("addressLabels", {
				...n,
				[e]: void 0
			}, t);
		}, this.getAddress = (e) => {
			let t = e || D.state.activeChain;
			return D.getAccountData(t)?.address;
		}, this.resetNetwork = (e) => {
			D.resetNetwork(e);
		}, this.addConnector = (e) => {
			A.addConnector(e);
		}, this.resetWcConnection = () => {
			C.resetWcConnection();
		}, this.setAddressExplorerUrl = (e, t) => {
			D.setAccountProp("addressExplorerUrl", e, t);
		}, this.setSmartAccountDeployed = (e, t) => {
			D.setAccountProp("smartAccountDeployed", e, t);
		}, this.setPreferredAccountType = (e, t) => {
			D.setAccountProp("preferredAccountType", e, t);
		}, this.setEIP6963Enabled = (e) => {
			s.setEIP6963Enabled(e);
		}, this.handleUnsafeRPCRequest = () => {
			if (this.isOpen()) {
				if (this.isTransactionStackEmpty()) return;
				this.redirect("ApproveTransaction");
			} else this.open({ view: "ApproveTransaction" });
		}, this.options = t, this.version = t.sdkVersion, this.caipNetworks = this.extendCaipNetworks(t), this.chainNamespaces = this.getChainNamespacesSet(t.adapters, this.caipNetworks), this.defaultCaipNetwork = this.extendDefaultCaipNetwork(t), this.chainAdapters = this.createAdapters(t.adapters), this.readyPromise = this.initialize(t);
	}
	getChainNamespacesSet(e, t) {
		let n = e?.map((e) => e.namespace).filter((e) => !!e);
		if (n?.length) return [...new Set(n)];
		let r = t?.map((e) => e.chainNamespace);
		return [...new Set(r)];
	}
	async initialize(e) {
		if (this.initializeProjectSettings(e), this.initControllers(e), await this.initChainAdapters(), this.sendInitializeEvent(e), e.features?.headless && !ie.hasInjectedConnectors() && n.prefetch({
			fetchNetworkImages: !1,
			fetchConnectorImages: !1,
			fetchWalletRanks: !1,
			fetchRecommendedWallets: !0
		}), s.state.enableReconnect ? (await this.syncExistingConnection(), await this.syncAdapterConnections()) : await this.unSyncExistingConnection(), !e.basic && !e.manualWCControl && (this.remoteFeatures = await qt.fetchRemoteFeatures(e)), await n.fetchUsage(), s.setRemoteFeatures(this.remoteFeatures), this.remoteFeatures.onramp && ue.setOnrampProviders(this.remoteFeatures.onramp), (s.state.remoteFeatures?.email || Array.isArray(s.state.remoteFeatures?.socials) && s.state.remoteFeatures?.socials.length > 0) && await this.checkAllowedOrigins(), s.state.features?.reownAuthentication || s.state.remoteFeatures?.reownAuthentication) {
			let { ReownAuthentication: e } = await import("./wallet-BeJLMmxz.js").then((e) => e.t), t = s.state.siwx;
			t instanceof e || (t && console.warn("ReownAuthentication option is enabled, SIWX configuration will be overridden."), s.setSIWX(new e()));
		}
	}
	async openSend(e) {
		let t = e.namespace || D.state.activeChain, r = this.getCaipAddress(t), i = this.getCaipNetwork(t)?.id;
		if (!r) throw Error("openSend: caipAddress not found");
		if (i?.toString() !== e.chainId.toString()) {
			let n = D.getCaipNetworkById(e.chainId, t);
			if (!n) throw Error(`openSend: caipNetwork with chainId ${e.chainId} not found`);
			await this.switchNetwork(n, { throwOnFailure: !0 });
		}
		try {
			let t = zt.getTokenSymbolByAddress(e.assetAddress);
			t && await n.fetchTokenImages([t]);
		} catch {}
		return await k.open({
			view: "WalletSend",
			data: { send: e }
		}), new Promise((e, t) => {
			let n = S.subscribeKey("hash", (t) => {
				t && (i(), e({ hash: t }));
			}), r = k.subscribe((e) => {
				e.open || (i(), t(/* @__PURE__ */ Error("Modal closed")));
			}), i = this.createCleanupHandler([n, r]);
		});
	}
	toModalOptions() {
		function e(e) {
			return e?.view === "Swap";
		}
		function t(e) {
			return e?.view === "WalletSend";
		}
		return {
			isSwap: e,
			isSend: t
		};
	}
	async checkAllowedOrigins() {
		try {
			let e = await n.fetchAllowedOrigins();
			if (!p.isClient()) return;
			let t = window.location.origin;
			U.isOriginAllowed(t, e, w.DEFAULT_ALLOWED_ANCESTORS) || P.open(F.ALERT_ERRORS.ORIGIN_NOT_ALLOWED, "error");
		} catch (e) {
			if (!(e instanceof Error)) return;
			switch (e.message) {
				case "RATE_LIMITED":
					P.open(F.ALERT_ERRORS.RATE_LIMITED_APP_CONFIGURATION, "error");
					break;
				case "SERVER_ERROR": {
					let t = e.cause instanceof Error ? e.cause : e;
					P.open({
						displayMessage: F.ALERT_ERRORS.SERVER_ERROR_APP_CONFIGURATION.displayMessage,
						debugMessage: F.ALERT_ERRORS.SERVER_ERROR_APP_CONFIGURATION.debugMessage(t.message)
					}, "error");
					break;
				}
			}
		}
	}
	createCleanupHandler(e) {
		return () => {
			e.forEach((e) => {
				try {
					e();
				} catch {}
			});
		};
	}
	sendInitializeEvent(e) {
		let { ...t } = e;
		delete t.adapters, delete t.universalProvider, j.sendEvent({
			type: "track",
			event: "INITIALIZE",
			properties: {
				...t,
				networks: e.networks.map((e) => e.id),
				siweConfig: { options: e.siweConfig?.options || {} }
			}
		});
	}
	initControllers(e) {
		this.initializeOptionsController(e), this.initializeChainController(e), this.initializeThemeController(e), this.initializeConnectionController(e), this.initializeConnectorController();
	}
	initAdapterController() {
		ne.initialize(this.chainAdapters);
	}
	initializeThemeController(e) {
		e.themeMode && M.setThemeMode(e.themeMode), e.themeVariables && M.setThemeVariables(e.themeVariables);
	}
	initializeChainController(e) {
		if (!this.connectionControllerClient) throw Error("ConnectionControllerClient must be set");
		D.initialize(e.adapters ?? [], this.caipNetworks, { connectionControllerClient: this.connectionControllerClient });
		let t = this.getDefaultNetwork();
		t && D.setActiveCaipNetwork(t);
	}
	initializeConnectionController(e) {
		C.initialize(e.adapters ?? []), C.setWcBasic(e.basic ?? !1);
	}
	initializeConnectorController() {
		A.initialize(this.chainNamespaces);
	}
	initializeProjectSettings(e) {
		s.setProjectId(e.projectId), s.setSdkVersion(e.sdkVersion);
	}
	initializeOptionsController(e) {
		s.setDebug(e.debug !== !1), s.setEnableWalletGuide(e.enableWalletGuide !== !1), s.setEnableWallets(e.enableWallets !== !1), s.setEIP6963Enabled(e.enableEIP6963 !== !1), s.setEnableInjected(e.enableInjected !== !1), s.setEnableCoinbase(e.enableCoinbase !== !1), s.setEnableNetworkSwitch(e.enableNetworkSwitch !== !1), s.setEnableReconnect(e.enableReconnect !== !1), s.setEnableMobileFullScreen(e.enableMobileFullScreen === !0), s.setCoinbasePreference(e.coinbasePreference), s.setEnableAuthLogger(e.enableAuthLogger !== !1), s.setCustomRpcUrls(e.customRpcUrls), s.setEnableEmbedded(e.enableEmbedded), s.setAllWallets(e.allWallets), s.setIncludeWalletIds(e.includeWalletIds), s.setExcludeWalletIds(e.excludeWalletIds), s.setFeaturedWalletIds(e.featuredWalletIds), s.setTokens(e.tokens), s.setTermsConditionsUrl(e.termsConditionsUrl), s.setPrivacyPolicyUrl(e.privacyPolicyUrl), s.setCustomWallets(e.customWallets), s.setFeatures(e.features), s.setAllowUnsupportedChain(e.allowUnsupportedChain), s.setUniversalProviderConfigOverride(e.universalProviderConfigOverride), s.setPreferUniversalLinks(e.experimental_preferUniversalLinks), s.setDefaultAccountTypes(e.defaultAccountTypes);
		let t = this.getDefaultMetaData();
		if (!e.metadata && t && (e.metadata = t), s.setMetadata(e.metadata), s.setDisableAppend(e.disableAppend), s.setEnableEmbedded(e.enableEmbedded), s.setSIWX(e.siwx), this.features = s.state.features ?? {}, !e.projectId) P.open(F.ALERT_ERRORS.PROJECT_ID_NOT_CONFIGURED, "error");
		else if (e.adapters?.find((e) => e.namespace === w.CHAIN.EVM) && e.siweConfig) {
			if (e.siwx) throw Error("Cannot set both `siweConfig` and `siwx` options");
			s.setSIWX(e.siweConfig.mapToSIWX());
		}
	}
	getDefaultMetaData() {
		return p.isClient() ? {
			name: document.getElementsByTagName("title")?.[0]?.textContent || "",
			description: document.querySelector("meta[property=\"og:description\"]")?.content || "",
			url: window.location.origin,
			icons: [document.querySelector("link[rel~=\"icon\"]")?.href || ""]
		} : null;
	}
	setUnsupportedNetwork(e) {
		let t = this.getActiveChainNamespace();
		if (t) {
			let n = R.getUnsupportedNetwork(`${t}:${e}`);
			D.setActiveCaipNetwork(n);
		}
	}
	getDefaultNetwork() {
		return R.getCaipNetworkFromStorage(this.defaultCaipNetwork);
	}
	extendCaipNetwork(e, t) {
		return R.extendCaipNetwork(e, {
			customNetworkImageUrls: t.chainImages,
			projectId: t.projectId
		});
	}
	extendCaipNetworks(e) {
		return R.extendCaipNetworks(e.networks, {
			customNetworkImageUrls: e.chainImages,
			customRpcUrls: e.customRpcUrls,
			projectId: e.projectId
		});
	}
	extendDefaultCaipNetwork(e) {
		let t = e.networks.find((t) => t.id === e.defaultNetwork?.id);
		return t ? R.extendCaipNetwork(t, {
			customNetworkImageUrls: e.chainImages,
			customRpcUrls: e.customRpcUrls,
			projectId: e.projectId
		}) : void 0;
	}
	async disconnectConnector(e, t) {
		try {
			this.setLoading(!0, e);
			let n = { connections: [] }, r = this.getAdapter(e);
			return (D.state.chains.get(e)?.accountState?.caipAddress || !s.state.enableReconnect) && r?.disconnect && (n = await r.disconnect({ id: t })), this.setLoading(!1, e), n;
		} catch (t) {
			throw this.setLoading(!1, e), Error(`Failed to disconnect chains: ${t.message}`);
		}
	}
	createClients() {
		this.connectionControllerClient = {
			connectWalletConnect: async () => {
				let e = D.state.activeChain, t = this.getAdapter(e), n = this.getCaipNetwork(e)?.id, r = C.getConnections(e), i = this.remoteFeatures.multiWallet, a = r.length > 0;
				if (!t) throw Error("Adapter not found");
				let s = await t.connectWalletConnect(n);
				a && i || this.close(), this.setClientId(s?.clientId || null), o.setConnectedNamespaces([...D.state.chains.keys()]), await this.syncWalletConnectAccount(), await N.initializeIfEnabled();
			},
			connectExternal: async (e) => {
				let t = await this.onConnectExternal(e);
				return await this.connectInactiveNamespaces(e, t), t ? { address: t.address } : void 0;
			},
			reconnectExternal: async ({ id: e, info: t, type: n, provider: r }) => {
				let i = D.state.activeChain, a = this.getAdapter(i);
				if (!i) throw Error("reconnectExternal: namespace not found");
				if (!a) throw Error("reconnectExternal: adapter not found");
				a?.reconnect && (await a?.reconnect({
					id: e,
					info: t,
					type: n,
					provider: r,
					chainId: this.getCaipNetwork()?.id
				}), o.addConnectedNamespace(i), this.syncConnectedWalletInfo(i));
			},
			disconnectConnector: async (e) => {
				await this.disconnectConnector(e.namespace, e.id);
			},
			disconnect: async (e) => {
				let { id: t, chainNamespace: n, initialDisconnect: r } = e || {}, i = n || D.state.activeChain, a = A.getConnectorId(i), s = t === w.CONNECTOR_ID.AUTH || a === w.CONNECTOR_ID.AUTH, c = t === w.CONNECTOR_ID.WALLET_CONNECT || a === w.CONNECTOR_ID.WALLET_CONNECT;
				try {
					let e = Array.from(D.state.chains.keys()), i = n ? [n] : e;
					(c || s) && (i = e);
					let a = i.map(async (e) => {
						let n = A.getConnectorId(e), i = t || n, a = await this.disconnectConnector(e, i);
						a && (s && o.deleteConnectedSocialProvider(), a.connections.forEach((t) => {
							o.addDisconnectedConnectorId(t.connectorId, e);
						})), r && this.onDisconnectNamespace({
							chainNamespace: e,
							closeModal: !1
						});
					}), l = await Promise.allSettled(a);
					S.resetSend(), C.resetWcConnection(), N.getSIWX()?.signOutOnDisconnect && await N.clearSessions(), A.setFilterByNamespace(void 0), C.syncStorageConnections();
					let u = l.filter((e) => e.status === "rejected");
					if (u.length > 0) throw Error(u.map((e) => e.reason.message).join(", "));
					j.sendEvent({
						type: "track",
						event: "DISCONNECT_SUCCESS",
						properties: { namespace: n || "all" }
					});
				} catch (e) {
					throw Error(`Failed to disconnect chains: ${e.message}`);
				}
			},
			checkInstalled: (e) => e ? e.some((e) => !!window.ethereum?.[String(e)]) : !!window.ethereum,
			signMessage: async (e) => {
				let t = D.state.activeChain, n = this.getAdapter(D.state.activeChain);
				if (!t) throw Error("signMessage: namespace not found");
				if (!n) throw Error("signMessage: adapter not found");
				let r = this.getAddress(t);
				if (!r) throw Error("signMessage: address not found");
				return (await n?.signMessage({
					message: e,
					address: r,
					provider: T.getProvider(t)
				}))?.signature || "";
			},
			sendTransaction: async (e) => {
				let t = e.chainNamespace;
				if (!t) throw Error("sendTransaction: namespace not found");
				if (f.SEND_SUPPORTED_NAMESPACES.includes(t)) {
					let n = this.getAdapter(t);
					if (!n) throw Error("sendTransaction: adapter not found");
					let r = T.getProvider(t);
					return (await n?.sendTransaction({
						...e,
						caipNetwork: this.getCaipNetwork(),
						provider: r
					}))?.hash || "";
				}
				return "";
			},
			estimateGas: async (e) => {
				let t = e.chainNamespace;
				if (t === w.CHAIN.EVM) {
					let n = this.getAdapter(t);
					if (!n) throw Error("estimateGas: adapter is required but got undefined");
					let r = T.getProvider(t), i = this.getCaipNetwork();
					if (!i) throw Error("estimateGas: caipNetwork is required but got undefined");
					return (await n?.estimateGas({
						...e,
						provider: r,
						caipNetwork: i
					}))?.gas || 0n;
				}
				return 0n;
			},
			getEnsAvatar: async () => {
				let e = D.state.activeChain;
				if (!e) throw Error("getEnsAvatar: namespace is required but got undefined");
				let t = this.getAddress(e);
				if (!t) throw Error("getEnsAvatar: address not found");
				return await this.syncIdentity({
					address: t,
					chainId: Number(this.getCaipNetwork()?.id),
					chainNamespace: e
				}), D.getAccountData()?.profileImage || !1;
			},
			getEnsAddress: async (e) => await U.resolveReownName(e),
			writeContract: async (e) => {
				let t = D.state.activeChain, n = this.getAdapter(t);
				if (!t) throw Error("writeContract: namespace is required but got undefined");
				if (!n) throw Error("writeContract: adapter is required but got undefined");
				let r = this.getCaipNetwork(), i = this.getCaipAddress(), a = T.getProvider(t);
				if (!r || !i) throw Error("writeContract: caipNetwork or caipAddress is required but got undefined");
				return (await n?.writeContract({
					...e,
					caipNetwork: r,
					provider: a,
					caipAddress: i
				}))?.hash;
			},
			writeSolanaTransaction: async (e) => {
				let t = D.state.activeChain, n = this.getAdapter(t);
				if (!t) throw Error("writeContract: namespace is required but got undefined");
				if (!n) throw Error("writeContract: adapter is required but got undefined");
				let r = this.getCaipNetwork(), i = this.getCaipAddress(), a = T.getProvider(t);
				if (!r || !i) throw Error("writeContract: caipNetwork or caipAddress is required but got undefined");
				return (await n?.writeSolanaTransaction({
					...e,
					caipNetwork: r,
					provider: a,
					caipAddress: i
				}))?.hash;
			},
			parseUnits: (e, t) => {
				let n = this.getAdapter(D.state.activeChain);
				if (!n) throw Error("parseUnits: adapter is required but got undefined");
				return n?.parseUnits({
					value: e,
					decimals: t
				}) ?? 0n;
			},
			formatUnits: (e, t) => {
				let n = this.getAdapter(D.state.activeChain);
				if (!n) throw Error("formatUnits: adapter is required but got undefined");
				return n?.formatUnits({
					value: e,
					decimals: t
				}) ?? "0";
			},
			getCapabilities: async (e) => {
				let t = this.getAdapter(D.state.activeChain);
				if (!t) throw Error("getCapabilities: adapter is required but got undefined");
				return await t?.getCapabilities(e);
			},
			grantPermissions: async (e) => {
				let t = this.getAdapter(D.state.activeChain);
				if (!t) throw Error("grantPermissions: adapter is required but got undefined");
				return await t?.grantPermissions(e);
			},
			revokePermissions: async (e) => {
				let t = this.getAdapter(D.state.activeChain);
				if (!t) throw Error("revokePermissions: adapter is required but got undefined");
				return t?.revokePermissions ? await t.revokePermissions(e) : "0x";
			},
			walletGetAssets: async (e) => {
				let t = this.getAdapter(D.state.activeChain);
				if (!t) throw Error("walletGetAssets: adapter is required but got undefined");
				return await t?.walletGetAssets(e) ?? {};
			},
			updateBalance: (e) => {
				let t = this.getAddress(e), n = this.getCaipNetwork(e);
				n && t && this.updateNativeBalance(t, n?.id, e);
			}
		}, C.setClient(this.connectionControllerClient);
	}
	async onConnectExternal(e) {
		let t = D.state.activeChain, n = e.chain || t, r = this.getAdapter(n), i = !0;
		if (e.type === L.CONNECTOR_TYPE_AUTH && w.AUTH_CONNECTOR_SUPPORTED_CHAINS.some((e) => A.getConnectorId(e) === w.CONNECTOR_ID.AUTH) && e.chain !== t && (i = !1), e.chain && e.chain !== t && !e.caipNetwork) {
			let t = this.getCaipNetworks().find((t) => t.chainNamespace === e.chain);
			t && i && this.setCaipNetwork(t);
		}
		if (!n) throw Error("connectExternal: namespace not found");
		if (!r) throw Error("connectExternal: adapter not found");
		let a = this.getCaipNetwork(n), s = e.caipNetwork || a, c = await r.connect({
			id: e.id,
			address: e.address,
			info: e.info,
			type: e.type,
			provider: e.provider,
			socialUri: e.socialUri,
			chainId: e.caipNetwork?.id || a?.id,
			rpcUrl: e.caipNetwork?.rpcUrls?.default?.http?.[0] || a?.rpcUrls?.default?.http?.[0]
		});
		if (c) return o.addConnectedNamespace(n), this.syncProvider({
			...c,
			chainNamespace: n
		}), this.setStatus("connected", n), this.syncConnectedWalletInfo(n), o.removeDisconnectedConnectorId(e.id, n), {
			address: c.address,
			connectedCaipNetwork: s
		};
	}
	async connectInactiveNamespaces(e, t) {
		let n = e.type === L.CONNECTOR_TYPE_AUTH, r = I.getOtherAuthNamespaces(t?.connectedCaipNetwork?.chainNamespace), i = D.state.activeCaipNetwork, a = this.getAdapter(i?.chainNamespace);
		n && (await Promise.all(r.map(async (t) => {
			try {
				let n = T.getProvider(t), r = this.getCaipNetwork(t);
				await this.getAdapter(t)?.connect({
					...e,
					provider: n,
					socialUri: void 0,
					chainId: r?.id,
					rpcUrl: r?.rpcUrls?.default?.http?.[0]
				}) && (o.addConnectedNamespace(t), o.removeDisconnectedConnectorId(e.id, t), this.setStatus("connected", t), this.syncConnectedWalletInfo(t));
			} catch (e) {
				P.warn(F.ALERT_WARNINGS.INACTIVE_NAMESPACE_NOT_CONNECTED.displayMessage, F.ALERT_WARNINGS.INACTIVE_NAMESPACE_NOT_CONNECTED.debugMessage(t, e instanceof Error ? e.message : void 0), F.ALERT_WARNINGS.INACTIVE_NAMESPACE_NOT_CONNECTED.code);
			}
		})), i && await a?.switchNetwork({ caipNetwork: i }));
	}
	getApprovedCaipNetworksData() {
		if (T.getProviderId(D.state.activeChain) === L.CONNECTOR_TYPE_WALLET_CONNECT) {
			let e = this.universalProvider?.session?.namespaces;
			return {
				supportsAllNetworks: this.universalProvider?.session?.peer?.metadata.name === "MetaMask Wallet",
				approvedCaipNetworkIds: this.getChainsFromNamespaces(e)
			};
		}
		return {
			supportsAllNetworks: !0,
			approvedCaipNetworkIds: []
		};
	}
	async switchCaipNetwork(e) {
		let t = e.chainNamespace;
		if (this.getAddressByChainNamespace(e.chainNamespace)) {
			let n = T.getProviderId(t);
			if (e.chainNamespace === D.state.activeChain) await this.getAdapter(t)?.switchNetwork({ caipNetwork: e });
			else if (this.setCaipNetwork(e), n === L.CONNECTOR_TYPE_WALLET_CONNECT) this.syncWalletConnectAccount();
			else {
				let n = this.getAddressByChainNamespace(t);
				n && this.syncAccount({
					address: n,
					chainId: e.id,
					chainNamespace: t
				});
			}
		} else this.setCaipNetwork(e);
	}
	getChainsFromNamespaces(e = {}) {
		return Object.values(e).flatMap((e) => {
			let t = e.chains || [], n = e.accounts.map((e) => {
				let { chainId: t, chainNamespace: n } = g.parseCaipAddress(e);
				return `${n}:${t}`;
			});
			return Array.from(/* @__PURE__ */ new Set([...t, ...n]));
		});
	}
	createAdapters(e) {
		return this.createClients(), this.chainNamespaces.reduce((t, n) => {
			let r = e?.find((e) => e.namespace === n);
			return r ? (r.construct({
				namespace: n,
				projectId: this.options?.projectId,
				networks: this.caipNetworks?.filter(({ chainNamespace: e }) => e === n)
			}), t[n] = r) : t[n] = new Wt({
				namespace: n,
				networks: this.getCaipNetworks()
			}), t;
		}, {});
	}
	async initChainAdapter(e) {
		this.onConnectors(e), this.listenAdapter(e);
		let t = this.getAdapter(e);
		if (!t) throw Error("adapter not found");
		await t.syncConnectors(), await this.createUniversalProviderForAdapter(e);
	}
	async initChainAdapters() {
		await Promise.all(this.chainNamespaces.map(async (e) => {
			await this.initChainAdapter(e);
		})), this.initAdapterController();
	}
	onConnectors(e) {
		this.getAdapter(e)?.on("connectors", this.setConnectors.bind(this));
	}
	listenAdapter(e) {
		let t = this.getAdapter(e);
		if (!t) return;
		let n = o.getConnectionStatus();
		s.state.enableReconnect === !1 ? this.setStatus("disconnected", e) : n === "connected" ? this.setStatus("connecting", e) : (n === "disconnected" && o.clearAddressCache(), this.setStatus(n, e)), t.on("switchNetwork", ({ address: t, chainId: n }) => {
			let r = this.getCaipNetworks().find((e) => e.id.toString() === n.toString() || e.caipNetworkId.toString() === n.toString()), i = D.state.activeChain === e, a = D.state.chains.get(e)?.accountState?.address;
			if (r) {
				let n = i && t ? t : a;
				n && this.syncAccount({
					address: n,
					chainId: r.id,
					chainNamespace: e
				});
			} else this.setUnsupportedNetwork(n);
		}), t.on("disconnect", () => {
			let t = this.remoteFeatures.multiWallet, n = Array.from(C.state.connections.values()).flat();
			this.onDisconnectNamespace({
				chainNamespace: e,
				closeModal: !t || n.length === 0
			});
		}), t.on("connections", (t) => {
			this.setConnections(t, e);
		}), t.on("pendingTransactions", () => {
			let t = this.getAddress(e), n = D.state.activeCaipNetwork;
			t && n?.id && this.updateNativeBalance(t, n.id, n.chainNamespace);
		}), t.on("accountChanged", ({ address: t, chainId: n, connector: r }) => {
			this.handlePreviousConnectorConnection(r);
			let i = D.state.activeChain === e;
			r?.provider && (this.syncProvider({
				id: r.id,
				type: r.type,
				provider: r?.provider,
				chainNamespace: e
			}), this.syncConnectedWalletInfo(e));
			let a = D.getNetworkData(e)?.caipNetwork?.id, s = n || a;
			i && s ? this.syncAccount({
				address: t,
				chainId: s,
				chainNamespace: e
			}).catch(() => null) : !i && s ? (this.syncAccountInfo(t, s, e), this.syncBalance({
				address: t,
				chainId: s,
				chainNamespace: e
			}).catch(() => null)) : this.syncAccountInfo(t, n, e), o.addConnectedNamespace(e);
		});
	}
	async handlePreviousConnectorConnection(e) {
		let t = e?.chain, n = e?.id, r = A.getConnectorId(t), i = s.state.remoteFeatures?.multiWallet, a = t && n && r && r !== n && !i;
		try {
			a && await C.disconnect({
				id: r,
				namespace: t
			});
		} catch (e) {
			console.warn("Error disconnecting previous connector", e);
		}
	}
	async createUniversalProviderForAdapter(e) {
		await this.getUniversalProvider(), this.universalProvider && await this.chainAdapters?.[e]?.setUniversalProvider?.(this.universalProvider);
	}
	async syncExistingConnection() {
		await Promise.allSettled(this.chainNamespaces.map((e) => this.syncNamespaceConnection(e)));
	}
	async unSyncExistingConnection() {
		try {
			await Promise.allSettled(this.chainNamespaces.map((e) => C.disconnect({
				namespace: e,
				initialDisconnect: !0
			})));
		} catch (e) {
			console.error("Error disconnecting existing connections:", e);
		}
	}
	async reconnectWalletConnect() {
		await this.syncWalletConnectAccount();
		let e = this.getAddress();
		this.getCaipAddress() || o.deleteRecentWallet();
		let t = o.getRecentWallet();
		j.sendEvent({
			type: "track",
			event: "CONNECT_SUCCESS",
			address: e,
			properties: {
				method: p.isMobile() ? "mobile" : "qrcode",
				name: t?.name || "Unknown",
				reconnect: !0,
				view: v.state.view,
				walletRank: t?.order
			}
		});
	}
	async syncNamespaceConnection(e) {
		try {
			e === w.CHAIN.EVM && p.isSafeApp() && A.setConnectorId(w.CONNECTOR_ID.SAFE, e);
			let t = A.getConnectorId(e);
			switch (this.setStatus("connecting", e), t) {
				case w.CONNECTOR_ID.WALLET_CONNECT:
					await this.reconnectWalletConnect();
					break;
				case w.CONNECTOR_ID.AUTH: break;
				default: await this.syncAdapterConnection(e);
			}
		} catch (t) {
			console.warn("AppKit couldn't sync existing connection", t), this.setStatus("disconnected", e);
		}
	}
	onDisconnectNamespace(e) {
		let { chainNamespace: t, closeModal: n } = e || {};
		D.resetAccount(t), D.resetNetwork(t), o.removeConnectedNamespace(t);
		let r = Array.from(D.state.chains.keys());
		(t ? [t] : r).forEach((e) => o.addDisconnectedConnectorId(A.getConnectorId(e) || "", e)), A.removeConnectorId(t), T.resetChain(t), this.setUser(null, t), this.setStatus("disconnected", t), this.setConnectedWalletInfo(null, t), n !== !1 && k.close();
	}
	async syncAdapterConnections() {
		await Promise.allSettled(this.chainNamespaces.map((e) => {
			let t = this.getAdapter(e), n = this.getCaipAddress(e), r = this.getCaipNetwork(e);
			return t?.syncConnections({
				connectToFirstConnector: !n,
				caipNetwork: r
			});
		}));
	}
	async syncAdapterConnection(e) {
		let t = this.getAdapter(e), n = this.getCaipNetwork(e), r = A.getConnectorId(e), i = A.getConnectors(e).find((e) => e.id === r);
		try {
			if (!t || !i) throw Error(`Adapter or connector not found for namespace ${e}`);
			if (!n?.id) throw Error("CaipNetwork not found");
			let r = await t?.syncConnection({
				namespace: e,
				id: i.id,
				chainId: n.id,
				rpcUrl: n?.rpcUrls?.default?.http?.[0]
			});
			r ? (this.syncProvider({
				...r,
				chainNamespace: e
			}), await this.syncAccount({
				...r,
				chainNamespace: e
			}), this.setStatus("connected", e), j.sendEvent({
				type: "track",
				event: "CONNECT_SUCCESS",
				address: r.address,
				properties: {
					method: "browser",
					name: i.info?.name || i.name || "Unknown",
					reconnect: !0,
					view: v.state.view,
					walletRank: i?.explorerWallet?.order
				}
			})) : this.setStatus("disconnected", e);
		} catch {
			this.onDisconnectNamespace({
				chainNamespace: e,
				closeModal: !1
			});
		}
	}
	async syncWalletConnectAccount() {
		let e = Object.keys(this.universalProvider?.session?.namespaces || {}), t = this.chainNamespaces.map(async (t) => {
			let n = this.getAdapter(t);
			if (!n) return;
			let r = this.universalProvider?.session?.namespaces?.[t]?.accounts || [], i = D.state.activeCaipNetwork?.id, a = r.find((e) => {
				let { chainId: t } = g.parseCaipAddress(e);
				return t === i?.toString();
			}) || r[0];
			if (a) {
				let e = g.validateCaipAddress(a), { chainId: r, address: i } = g.parseCaipAddress(e);
				if (T.setProviderId(t, L.CONNECTOR_TYPE_WALLET_CONNECT), this.caipNetworks && D.state.activeCaipNetwork && n.namespace !== w.CHAIN.EVM) {
					let e = n.getWalletConnectProvider({
						caipNetworks: this.getCaipNetworks(),
						provider: this.universalProvider,
						activeCaipNetwork: D.state.activeCaipNetwork
					});
					T.setProvider(t, e);
				} else T.setProvider(t, this.universalProvider);
				A.setConnectorId(w.CONNECTOR_ID.WALLET_CONNECT, t), o.addConnectedNamespace(t), await this.syncAccount({
					address: i,
					chainId: r,
					chainNamespace: t
				});
			} else e.includes(t) && this.setStatus("disconnected", t);
			let s = this.getApprovedCaipNetworksData();
			this.syncConnectedWalletInfo(t), D.setApprovedCaipNetworksData(t, {
				approvedCaipNetworkIds: s.approvedCaipNetworkIds,
				supportsAllNetworks: s.supportsAllNetworks
			});
		});
		await Promise.all(t);
	}
	syncProvider({ type: e, provider: t, id: n, chainNamespace: r }) {
		T.setProviderId(r, e), T.setProvider(r, Dt({
			connectorId: n,
			chainNamespace: r,
			provider: t
		})), A.setConnectorId(n, r);
	}
	async syncAccount(e) {
		let t = e.chainNamespace === D.state.activeChain, n = D.getCaipNetworkByNamespace(e.chainNamespace, e.chainId), { address: r, chainId: i, chainNamespace: a } = e, { chainId: c } = o.getActiveNetworkProps(), l = n?.id || c, u = D.state.activeCaipNetwork?.name === w.UNSUPPORTED_NETWORK_NAME, d = D.getNetworkProp("supportsAllNetworks", a);
		if (this.setStatus("connected", a), (!u || d) && l) {
			let e = this.getCaipNetworks().find((e) => e.id.toString() === l.toString()), o = this.getCaipNetworks().find((e) => e.chainNamespace === a);
			if (!d && !e && !o) {
				let t = this.getApprovedCaipNetworkIds() || [], n = t.find((e) => g.parseCaipNetworkId(e)?.chainId === l.toString()), r = t.find((e) => g.parseCaipNetworkId(e)?.chainNamespace === a);
				e = this.getCaipNetworks().find((e) => e.caipNetworkId === n), o = this.getCaipNetworks().find((e) => e.caipNetworkId === r || "deprecatedCaipNetworkId" in e && e.deprecatedCaipNetworkId === r);
			}
			let c = e || o;
			c?.chainNamespace === D.state.activeChain ? s.state.enableNetworkSwitch && !s.state.allowUnsupportedChain && D.state.activeCaipNetwork?.name === w.UNSUPPORTED_NETWORK_NAME ? D.showUnsupportedChainUI() : this.setCaipNetwork(c) : t || n && this.setCaipNetworkOfNamespace(n, a), this.syncConnectedWalletInfo(a);
			let u = this.getAddress(a);
			I.isLowerCaseMatch(r, u) || this.syncAccountInfo(r, c?.id, a), t ? await this.syncBalance({
				address: r,
				chainId: c?.id,
				chainNamespace: a
			}) : await this.syncBalance({
				address: r,
				chainId: n?.id,
				chainNamespace: a
			}), this.syncIdentity({
				address: r,
				chainId: i,
				chainNamespace: a
			}).catch(() => null);
		}
	}
	async syncAccountInfo(e, t, n) {
		let r = this.getCaipAddress(n), i = t || r?.split(":")[1];
		if (!i) return;
		let a = `${n}:${i}:${e}`;
		this.setCaipAddress(a, n, !0), await this.syncIdentity({
			address: e,
			chainId: i,
			chainNamespace: n
		});
	}
	async syncReownName(e, t) {
		try {
			let n = await this.getReownName(e);
			if (n[0]) {
				let e = n[0];
				this.setProfileName(e.name, t);
			} else this.setProfileName(null, t);
		} catch {
			this.setProfileName(null, t);
		}
	}
	syncConnectedWalletInfo(e) {
		let t = A.getConnectorId(e), n = T.getProviderId(e);
		if (n === L.CONNECTOR_TYPE_ANNOUNCED || n === L.CONNECTOR_TYPE_INJECTED) {
			if (t) {
				let n = this.getConnectors().find((e) => {
					let n = e.id === t, r = e.info?.rdns === t, i = e.connectors?.some((e) => e.id === t || e.info?.rdns === t);
					return n || r || !!i;
				});
				if (n) {
					let { info: t, name: r, imageUrl: i } = n, a = i || this.getConnectorImage(n);
					this.setConnectedWalletInfo({
						name: r,
						icon: a,
						...t
					}, e);
				}
			}
		} else if (n === L.CONNECTOR_TYPE_WALLET_CONNECT) {
			let t = T.getProvider(e);
			t?.session && this.setConnectedWalletInfo({
				...t.session.peer.metadata,
				name: t.session.peer.metadata.name,
				icon: t.session.peer.metadata.icons?.[0]
			}, e);
		} else if (t && (t === w.CONNECTOR_ID.COINBASE_SDK || t === w.CONNECTOR_ID.COINBASE || t === w.CONNECTOR_ID.BASE_ACCOUNT)) {
			let n = this.getConnectors().find((e) => e.id === t), r = t === w.CONNECTOR_ID.BASE_ACCOUNT ? "Base Account" : "Coinbase Wallet", i = n?.name || r, a = n?.imageUrl || this.getConnectorImage(n), o = n?.info;
			this.setConnectedWalletInfo({
				...o,
				name: i,
				icon: a
			}, e);
		}
	}
	async syncBalance(e) {
		re.getNetworksByNamespace(this.getCaipNetworks(), e.chainNamespace).find((t) => t.id.toString() === e.chainId?.toString()) && e.chainId && await this.updateNativeBalance(e.address, e.chainId, e.chainNamespace);
	}
	async ready() {
		await this.readyPromise;
	}
	async updateNativeBalance(e, t, n) {
		let r = this.getAdapter(n), i = D.getCaipNetworkByNamespace(n, t);
		if (r) {
			let a = await r.getBalance({
				address: e,
				chainId: t,
				caipNetwork: i,
				tokens: this.options.tokens
			});
			return this.setBalance(a.balance, a.symbol, n), a;
		}
	}
	async initializeUniversalAdapter() {
		let e = Bt.createLogger((e, ...t) => {
			e && this.handleAlertError(e), console.error(...t);
		}), t = {
			projectId: this.options?.projectId,
			metadata: {
				name: this.options?.metadata ? this.options?.metadata.name : "",
				description: this.options?.metadata ? this.options?.metadata.description : "",
				url: this.options?.metadata ? this.options?.metadata.url : "",
				icons: this.options?.metadata ? this.options?.metadata.icons : [""]
			},
			logger: e
		};
		s.setManualWCControl(!!this.options?.manualWCControl), this.universalProvider = this.options.universalProvider ?? await oe.init(t);
		let n = this.universalProvider.disconnect.bind(this.universalProvider);
		this.universalProvider.disconnect = async () => {
			try {
				return await n();
			} catch (e) {
				if (e instanceof Error && e.message.includes("Missing or invalid. Record was recently deleted")) return;
				throw e;
			}
		}, s.state.enableReconnect === !1 && this.universalProvider.session && await this.universalProvider.disconnect(), this.listenWalletConnect();
	}
	listenWalletConnect() {
		this.universalProvider && this.chainNamespaces.forEach((e) => {
			U.listenWcProvider({
				universalProvider: this.universalProvider,
				namespace: e,
				onDisplayUri: (e) => {
					C.setUri(e);
				},
				onConnect: (e) => {
					let { address: t } = p.getAccount(e[0]);
					for (let e of this.chainNamespaces) o.removeDisconnectedConnectorId(w.CONNECTOR_ID.WALLET_CONNECT, e);
					C.finalizeWcConnection(t);
				},
				onDisconnect: () => {
					D.state.noAdapters && this.resetAccount(e), C.resetWcConnection();
				},
				onChainChanged: (t) => {
					let n = D.state.activeChain, r = n && A.state.activeConnectorIds[n] === w.CONNECTOR_ID.WALLET_CONNECT;
					if (n === e && (D.state.noAdapters || r)) {
						let e = this.getCaipNetworks().find((e) => e.id.toString() === t.toString() || e.caipNetworkId.toString() === t.toString()), n = this.getCaipNetwork();
						if (!e) {
							this.setUnsupportedNetwork(t);
							return;
						}
						n?.id.toString() !== e?.id.toString() && n?.chainNamespace === e?.chainNamespace && this.setCaipNetwork(e);
					}
				},
				onAccountsChanged: (t) => {
					let n = D.state.activeChain, r = n && A.state.activeConnectorIds[n] === w.CONNECTOR_ID.WALLET_CONNECT;
					if (n === e && (D.state.noAdapters || r)) {
						let e = t?.[0];
						e && this.syncAccount({
							address: e.address,
							chainId: e.chainId,
							chainNamespace: e.chainNamespace
						});
					}
				}
			});
		});
	}
	createUniversalProvider() {
		return !this.universalProviderInitPromise && p.isClient() && this.options?.projectId && (this.universalProviderInitPromise = this.initializeUniversalAdapter()), this.universalProviderInitPromise;
	}
	async getUniversalProvider() {
		if (!this.universalProvider) try {
			await this.createUniversalProvider();
		} catch (e) {
			j.sendEvent({
				type: "error",
				event: "INTERNAL_SDK_ERROR",
				properties: {
					errorType: "UniversalProviderInitError",
					errorMessage: e instanceof Error ? e.message : "Unknown",
					uncaught: !1
				}
			}), console.error("AppKit:getUniversalProvider - Cannot create provider", e);
		}
		return this.universalProvider;
	}
	getDisabledCaipNetworks() {
		let e = D.getAllApprovedCaipNetworkIds(), t = D.getAllRequestedCaipNetworks();
		return p.sortRequestedNetworks(e, t).filter((e) => D.isCaipNetworkDisabled(e));
	}
	handleAlertError(e) {
		let [t, n] = Object.entries(F.UniversalProviderErrors).find(([, { message: t }]) => e.message.includes(t)) ?? [], { message: r, alertErrorKey: i } = n ?? {};
		if (t && r && !this.reportedAlertErrors[t]) {
			let e = F.ALERT_ERRORS[i];
			e && (P.open(e, "error"), this.reportedAlertErrors[t] = !0);
		}
	}
	getAdapter(e) {
		if (e) return this.chainAdapters?.[e];
	}
	createAdapter(e) {
		if (!e) return;
		let t = e.namespace;
		if (!t) return;
		this.createClients();
		let n = e;
		n.namespace = t, n.construct({
			namespace: t,
			projectId: this.options?.projectId,
			networks: this.caipNetworks?.filter(({ chainNamespace: e }) => e === t)
		}), this.chainNamespaces.includes(t) || this.chainNamespaces.push(t), this.chainAdapters && (this.chainAdapters[t] = n);
	}
	async open(e) {
		await this.injectModalUi(), e?.uri && C.setUri(e.uri);
		let { isSwap: t, isSend: n } = this.toModalOptions();
		return t(e) ? k.open({
			...e,
			data: { swap: e.arguments }
		}) : n(e) && e.arguments ? this.openSend(e.arguments) : k.open(e);
	}
	async close() {
		await this.injectModalUi(), k.close();
	}
	setLoading(e, t) {
		k.setLoading(e, t);
	}
	async disconnect(e) {
		await C.disconnect({ namespace: e });
	}
	async fetchWallets(e) {
		await W.fetchWallets(e);
	}
	getWalletList() {
		return W.getWalletList();
	}
	subscribeWalletList(e) {
		return W.subscribeWalletList(e);
	}
	async prefetchWalletConnectUri(e) {
		await W.prefetchWalletConnectUri(e);
	}
	getWalletConnectUri() {
		return W.getWalletConnectUri();
	}
	subscribeWalletConnectUri(e) {
		return W.subscribeWalletConnectUri(e);
	}
	resetWalletConnectUri() {
		W.resetWcUri();
	}
	resetConnectingWallet() {
		W.resetConnectingWallet();
	}
	async connectWallet(e, t, n) {
		await W.connect(e, t, n);
	}
	getSIWX() {
		return s.state.siwx;
	}
	getError() {
		return "";
	}
	getChainId() {
		return D.state.activeCaipNetwork?.id;
	}
	async switchNetwork(e, { throwOnFailure: t = !1 } = {}) {
		let n = this.getCaipNetworks().find((t) => t.id === e.id);
		n ? await D.switchActiveNetwork(n, { throwOnFailure: t }) : P.open(F.ALERT_ERRORS.SWITCH_NETWORK_NOT_FOUND, "error");
	}
	getWalletProvider() {
		return D.state.activeChain ? T.state.providers[D.state.activeChain] : null;
	}
	getWalletProviderType() {
		return T.getProviderId(D.state.activeChain);
	}
	subscribeProviders(e) {
		return T.subscribeProviders(e);
	}
	getThemeMode() {
		return M.state.themeMode;
	}
	getThemeVariables() {
		return M.state.themeVariables;
	}
	setThemeMode(e) {
		M.setThemeMode(e), fe(M.state.themeMode);
	}
	setTermsConditionsUrl(e) {
		s.setTermsConditionsUrl(e);
	}
	setPrivacyPolicyUrl(e) {
		s.setPrivacyPolicyUrl(e);
	}
	setThemeVariables(e) {
		M.setThemeVariables(e), de(M.state.themeVariables);
	}
	subscribeTheme(e) {
		return M.subscribe(e);
	}
	subscribeConnections(e) {
		return this.remoteFeatures.multiWallet ? C.subscribe(e) : (P.open(w.REMOTE_FEATURES_ALERTS.MULTI_WALLET_NOT_ENABLED.DEFAULT, "info"), () => void 0);
	}
	getWalletInfo(e) {
		return e ? D.state.chains.get(e)?.accountState?.connectedWalletInfo : D.getAccountData()?.connectedWalletInfo;
	}
	getAccount(e) {
		let t = e || D.state.activeChain, n = A.getAuthConnector(t), r = D.getAccountData(t), i = o.getConnectedConnectorId(D.state.activeChain), a = C.getConnections(t);
		if (!t) throw Error("AppKit:getAccount - namespace is required");
		let s = D.getActiveCaipNetwork(t), c = a.flatMap((e) => {
			let t = e.caipNetwork ?? s;
			return t ? e.accounts.map(({ address: e, type: n, publicKey: r }) => p.createAccount({
				caipAddress: `${t.caipNetworkId}:${e}`,
				type: n || "eoa",
				publicKey: r
			})) : [];
		});
		if (r) return {
			allAccounts: c,
			caipAddress: r.caipAddress,
			address: p.getPlainAddress(r.caipAddress),
			isConnected: !!r.caipAddress,
			status: r.status,
			embeddedWalletInfo: n && i === w.CONNECTOR_ID.AUTH ? {
				user: r.user ? {
					...r.user,
					username: o.getConnectedSocialUsername()
				} : void 0,
				authProvider: r.socialProvider || "email",
				accountType: x(t),
				isSmartAccountDeployed: !!r.smartAccountDeployed
			} : void 0
		};
	}
	subscribeAccount(e, t) {
		let n = [], r = () => {
			let n = this.getAccount(t);
			n && e(n);
		};
		if (t) {
			let e = D.subscribeChainProp("accountState", r, t);
			n.push(e);
		} else {
			let e = D.subscribe(r);
			n.push(e);
		}
		let i = A.subscribe(r);
		return n.push(i), () => {
			n.forEach((e) => e());
		};
	}
	subscribeNetwork(e) {
		return D.subscribe(({ activeCaipNetwork: t, activeChain: n, chains: r }) => {
			let i = n ? r.get(n)?.networkState : void 0;
			e({
				caipNetwork: t,
				chainId: t?.id,
				caipNetworkId: t?.caipNetworkId,
				approvedCaipNetworkIds: i?.approvedCaipNetworkIds,
				supportsAllNetworks: i?.supportsAllNetworks ?? !0
			});
		});
	}
	subscribeWalletInfo(e, t) {
		return t ? D.subscribeChainProp("accountState", (t) => e(t?.connectedWalletInfo), t) : D.subscribeChainProp("accountState", (t) => e(t?.connectedWalletInfo));
	}
	subscribeShouldUpdateToAddress(e) {
		return D.subscribeChainProp("accountState", (t) => e(t?.shouldUpdateToAddress));
	}
	subscribeCaipNetworkChange(e) {
		return D.subscribeKey("activeCaipNetwork", e);
	}
	getState() {
		return y.state;
	}
	getRemoteFeatures() {
		return s.state.remoteFeatures;
	}
	subscribeState(e) {
		return y.subscribe(e);
	}
	subscribeRemoteFeatures(e) {
		return s.subscribeKey("remoteFeatures", e);
	}
	showErrorMessage(e) {
		te.showError(e);
	}
	showSuccessMessage(e) {
		te.showSuccess(e);
	}
	getEvent() {
		return { ...j.state };
	}
	subscribeEvents(e) {
		return j.subscribe(e);
	}
	replace(e) {
		v.replace(e);
	}
	redirect(e) {
		v.push(e);
	}
	popTransactionStack(e) {
		v.popTransactionStack(e);
	}
	isOpen() {
		return k.state.open;
	}
	isTransactionStackEmpty() {
		return v.state.transactionStack.length === 0;
	}
	static getInstance() {
		return this.instance;
	}
	updateFeatures(e) {
		s.setFeatures(e);
	}
	updateRemoteFeatures(e) {
		s.setRemoteFeatures(e);
	}
	updateOptions(e) {
		let t = {
			...s.state || {},
			...e
		};
		s.setOptions(t);
	}
	setConnectMethodsOrder(e) {
		s.setConnectMethodsOrder(e);
	}
	setWalletFeaturesOrder(e) {
		s.setWalletFeaturesOrder(e);
	}
	setCollapseWallets(e) {
		s.setCollapseWallets(e);
	}
	setSocialsOrder(e) {
		s.setSocialsOrder(e);
	}
	getConnectMethodsOrder() {
		return u.getConnectOrderMethod(s.state.features, A.getConnectors());
	}
	addNetwork(e, t) {
		if (this.chainAdapters && !this.chainAdapters[e]) throw Error(`Adapter for namespace ${e} doesn't exist`);
		let n = this.extendCaipNetwork(t, this.options);
		this.getCaipNetworks().find((e) => e.id === n.id) || D.addNetwork(n);
	}
	removeNetwork(e, t) {
		if (this.chainAdapters && !this.chainAdapters[e]) throw Error(`Adapter for namespace ${e} doesn't exist`);
		this.getCaipNetworks().find((e) => e.id === t) && D.removeNetwork(e, t);
	}
}, Yt = !1, Xt = class extends Jt {
	async onAuthProviderConnected(e) {
		let t = I.userChainIdToChainNamespace(e?.chainId);
		if (e.message && e.signature && e.siwxMessage && await N.addEmbeddedWalletSession({
			chainId: e.siwxMessage.chainId,
			accountAddress: e.address,
			notBefore: e.siwxMessage.notBefore,
			statement: e.siwxMessage.statement,
			resources: e.siwxMessage.resources,
			requestId: e.siwxMessage.requestId,
			issuedAt: e.siwxMessage.issuedAt,
			domain: e.siwxMessage.domain,
			uri: e.siwxMessage.uri,
			version: e.siwxMessage.version,
			nonce: e.siwxMessage.nonce
		}, e.message, e.signature), !t) throw Error("AppKit:onAuthProviderConnected - namespace is required");
		let n = t === w.CHAIN.EVM ? `eip155:${e.chainId}:${e.address}` : `${e.chainId}:${e.address}`, r = s.state.defaultAccountTypes[t], i = x(t), a = e.preferredAccountType || i || r;
		this.setCaipAddress(n, t);
		let { signature: o, siwxMessage: c, message: l, ...u } = e, d = D.getAccountData(t);
		this.setUser({
			...d?.user || {},
			...u
		}, t), this.setSmartAccountDeployed(!!e.smartAccountDeployed, t), this.setPreferredAccountType(a, t), await Promise.all([this.syncAuthConnectorTheme(this.authProvider), this.syncAccount({
			address: e.address,
			chainId: e.chainId,
			chainNamespace: t
		})]), this.setLoading(!1, t);
	}
	setupAuthConnectorListeners(e) {
		e.onRpcRequest((n) => {
			c.checkIfRequestExists(n) ? c.checkIfRequestIsSafe(n) || this.handleUnsafeRPCRequest() : (this.open(), console.error(t.RPC_METHOD_NOT_ALLOWED_MESSAGE, { method: n.method }), setTimeout(() => {
				this.showErrorMessage(t.RPC_METHOD_NOT_ALLOWED_UI_MESSAGE);
			}, 300), e.rejectRpcRequests());
		}), e.onRpcError(() => {
			this.isOpen() && (this.isTransactionStackEmpty() ? this.close() : this.popTransactionStack("error"));
		}), e.onRpcSuccess((e, t) => {
			let n = c.checkIfRequestIsSafe(t), r = this.getAddress(), i = D.state.activeCaipNetwork;
			n || (r && i?.id && this.updateNativeBalance(r, i.id, i.chainNamespace), this.isTransactionStackEmpty() ? this.close() : this.popTransactionStack("success"));
		}), e.onNotConnected(() => {
			let e = D.state.activeChain;
			if (!e) throw Error("AppKit:onNotConnected - namespace is required");
			A.getConnectorId(e) === w.CONNECTOR_ID.AUTH && (this.setCaipAddress(null, e), this.setLoading(!1, e));
		}), e.onConnect(this.onAuthProviderConnected.bind(this)), e.onSocialConnected(this.onAuthProviderConnected.bind(this)), e.onSetPreferredAccount(({ address: e, type: t }) => {
			let n = D.state.activeChain;
			if (!n) throw Error("AppKit:onSetPreferredAccount - namespace is required");
			e && this.setPreferredAccountType(t, n);
		});
	}
	async syncAuthConnectorTheme(e) {
		if (!e) return;
		let t = M.getSnapshot();
		await e.syncTheme({
			themeMode: t.themeMode,
			themeVariables: t.themeVariables,
			w3mThemeVariables: a(t.themeVariables, t.themeMode)
		});
	}
	async syncAuthConnector(e, t) {
		let n = w.AUTH_CONNECTOR_SUPPORTED_CHAINS.includes(t), r = t === D.state.activeChain;
		if (!n) return;
		this.setLoading(!0, t);
		let i = e.getLoginEmailUsed();
		this.setLoading(i, t), i && this.setStatus("connecting", t);
		let a = e.getEmail(), s = e.getUsername(), c = D.getAccountData(t)?.user || {};
		this.setUser({
			...c,
			username: s,
			email: a
		}, t), this.setupAuthConnectorListeners(e);
		let { isConnected: l } = await e.isConnected();
		if (t && n && r) {
			if (l && this.connectionControllerClient?.connectExternal) {
				await e.init(), await this.syncAuthConnectorTheme(e), await this.connectionControllerClient?.connectExternal({
					id: w.CONNECTOR_ID.AUTH,
					info: { name: w.CONNECTOR_ID.AUTH },
					type: L.CONNECTOR_TYPE_AUTH,
					provider: e,
					chainId: D.getNetworkData(t)?.caipNetwork?.id,
					chain: t
				}), this.setStatus("connected", t);
				let n = o.getConnectedSocialProvider();
				n ? j.sendEvent({
					type: "track",
					event: "SOCIAL_LOGIN_SUCCESS",
					address: this.getAddress(),
					properties: {
						provider: n,
						reconnect: !0
					}
				}) : j.sendEvent({
					type: "track",
					event: "CONNECT_SUCCESS",
					address: this.getAddress(),
					properties: {
						method: "email",
						name: this.universalProvider?.session?.peer?.metadata?.name || "Unknown",
						reconnect: !0,
						view: v.state.view,
						walletRank: void 0
					}
				});
			} else A.getConnectorId(t) === w.CONNECTOR_ID.AUTH && (this.setStatus("disconnected", t), o.removeConnectedNamespace(t));
		}
		this.setLoading(!1, t);
	}
	async checkExistingTelegramSocialConnection(e) {
		try {
			if (!p.isTelegram()) return;
			let t = o.getTelegramSocialProvider();
			if (!t || !p.isClient()) return;
			let n = new URL(window.location.href).searchParams.get("result_uri");
			if (!n) return;
			t && D.setAccountProp("socialProvider", t, e), await this.authProvider?.init();
			let r = A.getAuthConnector();
			t && r && (this.setLoading(!0, e), await C.connectExternal({
				id: r.id,
				type: r.type,
				socialUri: n
			}, r.chain), o.setConnectedSocialProvider(t), o.removeTelegramSocialProvider(), j.sendEvent({
				type: "track",
				event: "SOCIAL_LOGIN_SUCCESS",
				properties: { provider: t }
			}));
		} catch (t) {
			this.setLoading(!1, e), console.error("checkExistingSTelegramocialConnection error", t);
		}
		try {
			let e = new URL(window.location.href);
			e.searchParams.delete("result_uri"), window.history.replaceState({}, document.title, e.toString());
		} catch (e) {
			console.error("tma social login failed", e);
		}
	}
	createAuthProvider(e) {
		if (!w.AUTH_CONNECTOR_SUPPORTED_CHAINS.includes(e)) return;
		let t = this.remoteFeatures?.email, n = Array.isArray(this.remoteFeatures?.socials) && this.remoteFeatures.socials.length > 0, r = t || n, i = I.getActiveNamespaceConnectedToAuth() || e;
		!this.authProvider && this.options?.projectId && r && (this.authProvider = Vt.getInstance({
			projectId: this.options.projectId,
			enableLogger: this.options.enableAuthLogger,
			chainId: this.getCaipNetwork(i)?.caipNetworkId,
			abortController: F.EmbeddedWalletAbortController,
			onTimeout: (e) => {
				e === "iframe_load_failed" ? P.open(F.ALERT_ERRORS.IFRAME_LOAD_FAILED, "error") : e === "iframe_request_timeout" ? P.open(F.ALERT_ERRORS.IFRAME_REQUEST_TIMEOUT, "error") : e === "unverified_domain" && P.open(F.ALERT_ERRORS.UNVERIFIED_DOMAIN, "error");
			},
			getActiveCaipNetwork: (e) => E(e),
			getCaipNetworks: (e) => D.getCaipNetworks(e)
		}), y.subscribeOpen((e) => {
			!e && this.isTransactionStackEmpty() && this.authProvider?.rejectRpcRequests();
		}));
		let a = e === D.state.activeChain && s.state.enableReconnect;
		s.state.enableReconnect === !1 ? this.syncAuthConnectorTheme(this.authProvider) : this.authProvider && a && (this.syncAuthConnector(this.authProvider, e), this.checkExistingTelegramSocialConnection(e));
	}
	createAuthProviderForAdapter(e) {
		this.createAuthProvider(e), this.authProvider && this.chainAdapters?.[e]?.setAuthProvider?.(this.authProvider);
	}
	initControllers(e) {
		super.initControllers(e), this.options.excludeWalletIds && n.initializeExcludedWallets({ ids: this.options.excludeWalletIds });
	}
	async switchCaipNetwork(e) {
		if (!e) return;
		let t = D.state.activeChain, n = e.chainNamespace, r = this.getAddressByChainNamespace(n);
		if (n === t && D.getAccountData(n)?.caipAddress) await this.getAdapter(n)?.switchNetwork({ caipNetwork: e }), this.setCaipNetwork(e);
		else {
			let i = T.getProviderId(t) === L.CONNECTOR_TYPE_AUTH, a = T.getProviderId(n), o = a === L.CONNECTOR_TYPE_AUTH, s = w.AUTH_CONNECTOR_SUPPORTED_CHAINS.includes(n);
			if (!n) throw Error("AppKit:switchCaipNetwork - networkNamespace is required");
			if ((i && a === void 0 || o) && s) try {
				D.state.activeChain = e.chainNamespace, r ? await this.getAdapter(n)?.switchNetwork({ caipNetwork: e }) : await this.connectionControllerClient?.connectExternal?.({
					id: w.CONNECTOR_ID.AUTH,
					provider: this.authProvider,
					chain: n,
					chainId: e.id,
					type: L.CONNECTOR_TYPE_AUTH,
					caipNetwork: e
				}), this.setCaipNetwork(e);
			} catch {
				await this.getAdapter(n)?.switchNetwork({ caipNetwork: e });
			}
			else a === L.CONNECTOR_TYPE_WALLET_CONNECT ? (D.state.noAdapters || await this.getAdapter(n)?.switchNetwork({ caipNetwork: e }), this.setCaipNetwork(e), this.syncWalletConnectAccount()) : (this.setCaipNetwork(e), r && this.syncAccount({
				address: r,
				chainId: e.id,
				chainNamespace: n
			}));
		}
	}
	async initialize(e) {
		await super.initialize(e), this.chainNamespaces?.forEach((e) => {
			this.createAuthProviderForAdapter(e);
		}), await this.injectModalUi(), y.set({ initialized: !0 });
	}
	async syncIdentity({ address: e, chainId: t, chainNamespace: n }) {
		if (n !== w.CHAIN.EVM) return;
		let r = `${n}:${t}`;
		if (this.caipNetworks?.find((e) => e.caipNetworkId === r)?.testnet) {
			this.setProfileName(null, n), this.setProfileImage(null, n);
			return;
		}
		let i = A.getConnectorId(n) === w.CONNECTOR_ID.AUTH;
		try {
			let { name: t, avatar: r } = await this.fetchIdentity({ address: e });
			!t && i ? await this.syncReownName(e, n) : (this.setProfileName(t, n), this.setProfileImage(r, n));
		} catch {
			t !== 1 && this.setProfileImage(null, n);
		}
	}
	syncConnectedWalletInfo(e) {
		let t = T.getProviderId(e);
		if (t === L.CONNECTOR_TYPE_AUTH) {
			let n = this.authProvider;
			if (n) {
				let r = o.getConnectedSocialProvider() ?? "email", i = n.getEmail() ?? n.getUsername();
				this.setConnectedWalletInfo({
					name: t,
					identifier: i,
					social: r
				}, e);
			}
		} else super.syncConnectedWalletInfo(e);
	}
	async injectModalUi() {
		if (!p.isClient()) return;
		let e = {
			...f.DEFAULT_FEATURES,
			...this.options.features
		};
		if (!e.headless && !Yt) try {
			let t = this.remoteFeatures;
			if (await this.loadModalComponents(e, t), p.isClient() && !document.querySelector("w3m-modal")) {
				let e = document.createElement("w3m-modal");
				!s.state.disableAppend && !s.state.enableEmbedded && document.body.insertAdjacentElement("beforeend", e);
			}
			Yt = !0;
		} catch (e) {
			console.error("Error injecting modal UI:", e);
		}
	}
	async loadModalComponents(e, t) {
		if (!p.isClient()) return;
		let n = [];
		(t.email || t.socials && t.socials.length > 0) && n.push(import("./wallet-C-u-E3E6.js")), t.email && n.push(import("./wallet-Dw1Y21NS.js")), t.socials && n.push(import("./wallet-q9adLkgM.js")), t.swaps && t.swaps.length > 0 && n.push(import("./wallet-D-VghCYf.js")), e.send && n.push(import("./wallet-S4-NZHd2.js")), e.receive && n.push(import("./wallet-DvaGqsbx.js")), t.onramp && t.onramp.length > 0 && n.push(import("./wallet-Bhe7jvDr.js")), t.payWithExchange && n.push(import("./wallet-C1YLq3qO.js")), t.activity && n.push(import("./wallet-u1Ju_PJl.js")), (e.pay || t.payments) && n.push(import("./wallet-BWr8OZA2.js").then((e) => e.t)), t.emailCapture && n.push(import("./wallet-759mmXAM.js")), await Promise.all([
			...n,
			import("./wallet-B-2DHYyY.js"),
			import("./wallet-ZBgvxqqS.js")
		]);
	}
}, Zt = "2.0.0";
// node_modules/@reown/appkit/dist/esm/exports/index.js
function Qt(e) {
	return new Xt({
		...e,
		sdkVersion: p.generateSdkVersion(e.adapters ?? [], "html", Zt)
	});
}
// node_modules/@wagmi/core/dist/esm/utils/getAction.js
function K(e, t, n) {
	let r = e[t.name];
	if (typeof r == "function") return r;
	let i = e[n];
	return typeof i == "function" ? i : (n) => t(e, n);
}
// node_modules/@wagmi/core/dist/esm/actions/connect.js
async function $t(e, t) {
	let n;
	if (n = typeof t.connector == "function" ? e._internal.connectors.setup(t.connector) : t.connector, n.uid === e.state.current) throw new ze();
	try {
		e.setState((e) => ({
			...e,
			status: "connecting"
		})), n.emitter.emit("message", { type: "connecting" });
		let { connector: r, ...i } = t, a = await n.connect(i);
		return n.emitter.off("connect", e._internal.events.connect), n.emitter.on("change", e._internal.events.change), n.emitter.on("disconnect", e._internal.events.disconnect), await e.storage?.setItem("recentConnectorId", n.id), e.setState((e) => ({
			...e,
			connections: new Map(e.connections).set(n.uid, {
				accounts: i.withCapabilities ? a.accounts.map((e) => typeof e == "object" ? e.address : e) : a.accounts,
				chainId: a.chainId,
				connector: n
			}),
			current: n.uid,
			status: "connected"
		})), {
			accounts: i.withCapabilities ? a.accounts.map((e) => typeof e == "object" ? e : {
				address: e,
				capabilities: {}
			}) : a.accounts,
			chainId: a.chainId
		};
	} catch (t) {
		throw e.setState((e) => ({
			...e,
			status: e.current ? "connected" : "disconnected"
		})), t;
	}
}
// node_modules/@wagmi/core/dist/esm/actions/getConnectorClient.js
async function q(e, t = {}) {
	let { assertChainId: n = !0 } = t, r;
	if (t.connector) {
		let { connector: n } = t;
		if (e.state.status === "reconnecting" && !n.getAccounts && !n.getChainId) throw new Re({ connector: n });
		let [i, a] = await Promise.all([n.getAccounts().catch((e) => {
			if (t.account === null) return [];
			throw e;
		}), n.getChainId()]);
		r = {
			accounts: i,
			chainId: a,
			connector: n
		};
	} else r = e.state.connections.get(e.state.current);
	if (!r) throw new Fe();
	let i = t.chainId ?? r.chainId, a = t.connector ? r.chainId : await r.connector.getChainId();
	if (n && a !== i) throw new Ie({
		connectionChainId: i,
		connectorChainId: a
	});
	let o = r.connector;
	if (o.getClient) return o.getClient({ chainId: i });
	let s = ye(t.account ?? r.accounts[0]);
	if (s && (s.address = z(s.address)), t.account && !r.accounts.some((e) => e.toLowerCase() === s.address.toLowerCase())) throw new Le({
		address: s.address,
		connector: o
	});
	let c = e.chains.find((e) => e.id === i), l = await r.connector.getProvider({ chainId: i });
	return $e({
		account: s,
		chain: c,
		name: "Connector Client",
		transport: (e) => yt(l)({
			...e,
			retryCount: 0
		})
	});
}
// node_modules/@wagmi/core/dist/esm/actions/disconnect.js
async function en(e, t = {}) {
	let n;
	if (t.connector) n = t.connector;
	else {
		let { connections: t, current: r } = e.state;
		n = t.get(r)?.connector;
	}
	let r = e.state.connections;
	n && (await n.disconnect(), n.emitter.off("change", e._internal.events.change), n.emitter.off("disconnect", e._internal.events.disconnect), n.emitter.on("connect", e._internal.events.connect), r.delete(n.uid)), e.setState((e) => {
		if (r.size === 0) return {
			...e,
			connections: /* @__PURE__ */ new Map(),
			current: null,
			status: "disconnected"
		};
		let t = r.values().next().value;
		return {
			...e,
			connections: new Map(r),
			current: t.connector.uid
		};
	});
	{
		let t = e.state.current;
		if (!t) return;
		let n = e.state.connections.get(t)?.connector;
		if (!n) return;
		await e.storage?.setItem("recentConnectorId", n.id);
	}
}
// node_modules/@wagmi/core/dist/esm/actions/estimateGas.js
async function tn(e, t) {
	let { chainId: n, connector: r, ...i } = t, a;
	return a = t.account ? t.account : (await q(e, {
		account: t.account,
		assertChainId: !1,
		chainId: n,
		connector: r
	})).account, K(e.getClient({ chainId: n }), Ue, "estimateGas")({
		...i,
		account: a
	});
}
// node_modules/@wagmi/core/dist/esm/actions/getBalance.js
async function nn(e, t) {
	let { address: n, blockNumber: r, blockTag: i, chainId: a } = t, o = e.getClient({ chainId: a }), s = await K(o, nt, "getBalance")(r === void 0 ? {
		address: n,
		blockTag: i
	} : {
		address: n,
		blockNumber: r
	}), c = e.chains.find((e) => e.id === a) ?? o.chain;
	return {
		decimals: c.nativeCurrency.decimals,
		symbol: c.nativeCurrency.symbol,
		value: s
	};
}
// node_modules/@wagmi/core/dist/esm/utils/deepEqual.js
function J(e, t) {
	if (e === t) return !0;
	if (e && t && typeof e == "object" && typeof t == "object") {
		if (e.constructor !== t.constructor) return !1;
		let n, r;
		if (Array.isArray(e) && Array.isArray(t)) {
			if (n = e.length, n !== t.length) return !1;
			for (r = n; r-- !== 0;) if (!J(e[r], t[r])) return !1;
			return !0;
		}
		if (typeof e.valueOf == "function" && e.valueOf !== Object.prototype.valueOf) return e.valueOf() === t.valueOf();
		if (typeof e.toString == "function" && e.toString !== Object.prototype.toString) return e.toString() === t.toString();
		let i = Object.keys(e);
		if (n = i.length, n !== Object.keys(t).length) return !1;
		for (r = n; r-- !== 0;) if (!Object.hasOwn(t, i[r])) return !1;
		for (r = n; r-- !== 0;) {
			let n = i[r];
			if (n && !J(e[n], t[n])) return !1;
		}
		return !0;
	}
	return e !== e && t !== t;
}
// node_modules/@wagmi/core/dist/esm/actions/getConnection.js
function Y(e) {
	let t = e.state.current, n = e.state.connections.get(t), r = n?.accounts, i = r?.[0], a = e.chains.find((e) => e.id === n?.chainId), o = e.state.status;
	switch (o) {
		case "connected": return {
			address: i,
			addresses: r,
			chain: a,
			chainId: n?.chainId,
			connector: n?.connector,
			isConnected: !0,
			isConnecting: !1,
			isDisconnected: !1,
			isReconnecting: !1,
			status: o
		};
		case "reconnecting": return {
			address: i,
			addresses: r,
			chain: a,
			chainId: n?.chainId,
			connector: n?.connector,
			isConnected: !!i,
			isConnecting: !1,
			isDisconnected: !1,
			isReconnecting: !0,
			status: o
		};
		case "connecting": return {
			address: i,
			addresses: r,
			chain: a,
			chainId: n?.chainId,
			connector: n?.connector,
			isConnected: !1,
			isConnecting: !0,
			isDisconnected: !1,
			isReconnecting: !1,
			status: o
		};
		case "disconnected": return {
			address: void 0,
			addresses: void 0,
			chain: void 0,
			chainId: void 0,
			connector: void 0,
			isConnected: !1,
			isConnecting: !1,
			isDisconnected: !0,
			isReconnecting: !1,
			status: o
		};
	}
}
// node_modules/@wagmi/core/dist/esm/actions/getConnections.js
var rn = [];
function X(e) {
	let t = [...e.state.connections.values()];
	return e.state.status === "reconnecting" || J(rn, t) ? rn : (rn = t, t);
}
// node_modules/@wagmi/core/dist/esm/actions/prepareTransactionRequest.js
async function an(e, t) {
	let { account: n, chainId: r, connector: i, ...a } = t, o;
	return o = typeof n == "object" && n?.type === "local" ? e.getClient({ chainId: r }) : await q(e, {
		account: n ?? void 0,
		assertChainId: !1,
		chainId: r,
		connector: i
	}), K(o, Qe, "prepareTransactionRequest")({
		...a,
		...n ? { account: n } : {}
	});
}
// node_modules/@wagmi/core/dist/esm/actions/reconnect.js
var on = /* @__PURE__ */ new WeakSet();
async function sn(e, t = {}) {
	if (on.has(e)) return [];
	on.add(e);
	try {
		e.setState((e) => ({
			...e,
			status: e.current ? "reconnecting" : "connecting"
		}));
		let n = [];
		if (t.connectors?.length) for (let r of t.connectors) {
			let t;
			t = typeof r == "function" ? e._internal.connectors.setup(r) : r, n.push(t);
		}
		else n.push(...e.connectors);
		let r;
		try {
			r = await e.storage?.getItem("recentConnectorId");
		} catch {}
		let i = {};
		for (let [, t] of e.state.connections) i[t.connector.id] = 1;
		r && (i[r] = 0);
		let a = Object.keys(i).length > 0 ? [...n].sort((e, t) => (i[e.id] ?? 10) - (i[t.id] ?? 10)) : n, o = !1, s = [], c = [];
		for (let t of a) {
			let n = await t.getProvider().catch(() => void 0);
			if (!n || c.some((e) => e === n) || !await t.isAuthorized().catch(() => !1)) continue;
			let r = await t.connect({ isReconnecting: !0 }).catch(() => null);
			r && (t.emitter.off("connect", e._internal.events.connect), t.emitter.on("change", e._internal.events.change), t.emitter.on("disconnect", e._internal.events.disconnect), e.setState((e) => {
				let n = new Map(o ? e.connections : /* @__PURE__ */ new Map()).set(t.uid, {
					accounts: r.accounts,
					chainId: r.chainId,
					connector: t
				});
				return {
					...e,
					current: o ? e.current : t.uid,
					connections: n
				};
			}), s.push({
				accounts: r.accounts,
				chainId: r.chainId,
				connector: t
			}), c.push(n), o = !0);
		}
		return (e.state.status === "reconnecting" || e.state.status === "connecting") && (o ? e.setState((e) => ({
			...e,
			status: "connected"
		})) : e.setState((e) => ({
			...e,
			connections: /* @__PURE__ */ new Map(),
			current: null,
			status: "disconnected"
		}))), s;
	} finally {
		on.delete(e);
	}
}
// node_modules/@wagmi/core/dist/esm/actions/sendTransaction.js
async function cn(e, t) {
	let { account: n, chainId: r, connector: i, ...a } = t, o;
	o = typeof n == "object" && n?.type === "local" ? e.getClient({ chainId: r }) : await q(e, {
		account: n ?? void 0,
		assertChainId: !1,
		chainId: r,
		connector: i
	});
	let s = !r || o.chain?.id === r ? o.chain : { id: r };
	return await K(o, ht, "sendTransaction")({
		...a,
		...n ? { account: n } : {},
		assertChainId: !!r,
		chain: s,
		gas: a.gas ?? void 0
	});
}
// node_modules/@wagmi/core/dist/esm/actions/signMessage.js
async function ln(e, t) {
	let { account: n, connector: r, ...i } = t, a;
	return a = typeof n == "object" && n.type === "local" ? e.getClient() : await q(e, {
		account: n,
		connector: r
	}), K(a, vt, "signMessage")({
		...i,
		...n ? { account: n } : {}
	});
}
// node_modules/@wagmi/core/dist/esm/actions/switchChain.js
async function un(e, t) {
	let { addEthereumChainParameter: n, chainId: r } = t, i = e.state.connections.get(t.connector?.uid ?? e.state.current);
	if (i) {
		let e = i.connector;
		if (!e.switchChain) throw new lt({ connector: e });
		return await e.switchChain({
			addEthereumChainParameter: n,
			chainId: r
		});
	}
	let a = e.chains.find((e) => e.id === r);
	if (!a) throw new Be();
	return e.setState((e) => ({
		...e,
		chainId: r
	})), a;
}
// node_modules/@wagmi/core/dist/esm/actions/waitForTransactionReceipt.js
async function dn(e, t) {
	let { chainId: n, timeout: r = 0, ...i } = t, a = e.getClient({ chainId: n }), o = await K(a, tt, "waitForTransactionReceipt")({
		...i,
		timeout: r
	});
	if (o.status === "reverted") throw await Pe(async () => {
		let { from: e, ...t } = await K(a, at, "getTransaction")({ hash: o.transactionHash }), n = await K(a, ke, "call")({
			...t,
			account: e,
			data: t.input,
			gasPrice: t.type === "eip1559" ? void 0 : t.gasPrice,
			maxFeePerGas: t.type === "eip1559" ? t.maxFeePerGas : void 0,
			maxPriorityFeePerGas: t.type === "eip1559" ? t.maxPriorityFeePerGas : void 0
		}), r = n?.data ? Te(`0x${n.data.substring(138)}`) : "unknown reason";
		return Error(r);
	}, {
		timeout: r > 0 ? Math.min(r, 1e4) : 1e4,
		errorInstance: /* @__PURE__ */ Error("unknown reason")
	});
	return {
		...o,
		chainId: a.chain.id
	};
}
// node_modules/@wagmi/core/dist/esm/actions/watchConnection.js
function fn(e, t) {
	let { onChange: n } = t;
	return e.subscribe(() => Y(e), n, { equalityFn(e, t) {
		let { connector: n, ...r } = e, { connector: i, ...a } = t;
		return J(r, a) && n?.id === i?.id && n?.uid === i?.uid;
	} });
}
// node_modules/@wagmi/core/dist/esm/actions/watchConnections.js
function pn(e, t) {
	let { onChange: n } = t;
	return e.subscribe(() => X(e), n, { equalityFn: J });
}
// node_modules/@wagmi/core/dist/esm/actions/watchConnectors.js
function mn(e, t) {
	let { onChange: n } = t;
	return e._internal.connectors.subscribe((e, t) => {
		n(Object.values(e), t);
	});
}
// node_modules/@wagmi/core/dist/esm/actions/watchPendingTransactions.js
function hn(e, t) {
	let { syncConnectedChain: n = e._internal.syncConnectedChain, ...r } = t, i, a = (t) => (i && i(), i = K(e.getClient({ chainId: t }), qe, "watchPendingTransactions")(r), i), o = a(t.chainId), s;
	return n && !t.chainId && (s = e.subscribe(({ chainId: e }) => e, async (e) => a(e))), () => {
		o?.(), s?.();
	};
}
// node_modules/@wagmi/core/dist/esm/actions/writeContract.js
async function gn(e, t) {
	let { account: n, chainId: r, connector: i, ...a } = t, o;
	o = typeof n == "object" && n?.type === "local" ? e.getClient({ chainId: r }) : await q(e, {
		account: n ?? void 0,
		assertChainId: !1,
		chainId: r,
		connector: i
	});
	let s = !r || o.chain?.id === r ? o.chain : { id: r };
	return await K(o, gt, "writeContract")({
		...a,
		...n ? { account: n } : {},
		assertChainId: !!r,
		chain: s
	});
}
// node_modules/@wagmi/core/dist/esm/connectors/injected.js
_n.type = "injected";
function _n(e = {}) {
	let { shimDisconnect: t = !0, unstable_shimAsyncInject: n } = e;
	function r() {
		let t = e.target;
		if (typeof t == "function") {
			let e = t();
			if (e) return e;
		}
		return typeof t == "object" ? t : typeof t == "string" ? { ...vn[t] ?? {
			id: t,
			name: `${t[0].toUpperCase()}${t.slice(1)}`,
			provider: `is${t[0].toUpperCase()}${t.slice(1)}`
		} } : {
			id: "injected",
			name: "Injected",
			provider(e) {
				return e?.ethereum;
			}
		};
	}
	let i, a, o, s;
	return dt((c) => ({
		get icon() {
			return r().icon;
		},
		get id() {
			return r().id;
		},
		get name() {
			return r().name;
		},
		type: _n.type,
		async setup() {
			let t = await this.getProvider();
			t?.on && e.target && (o || (o = this.onConnect.bind(this), t.on("connect", o)), i || (i = this.onAccountsChanged.bind(this), t.on("accountsChanged", i)));
		},
		async connect({ chainId: n, isReconnecting: r, withCapabilities: l } = {}) {
			let u = await this.getProvider();
			if (!u) throw new H();
			let d = [];
			if (r) d = await this.getAccounts().catch(() => []);
			else if (t) try {
				d = (await u.request({
					method: "wallet_requestPermissions",
					params: [{ eth_accounts: {} }]
				}))[0]?.caveats?.[0]?.value?.map((e) => z(e)), d.length > 0 && (d = await this.getAccounts());
			} catch (e) {
				let t = e;
				if (t.code === V.code) throw new V(t);
				if (t.code === Ge.code) throw t;
			}
			try {
				!d?.length && !r && (d = (await u.request({ method: "eth_requestAccounts" })).map((e) => z(e))), o && (u.removeListener("connect", o), o = void 0), i || (i = this.onAccountsChanged.bind(this), u.on("accountsChanged", i)), a || (a = this.onChainChanged.bind(this), u.on("chainChanged", a)), s || (s = this.onDisconnect.bind(this), u.on("disconnect", s));
				let f = await this.getChainId();
				return n && f !== n && (f = (await this.switchChain({ chainId: n }).catch((e) => {
					if (e.code === V.code) throw e;
					return { id: f };
				}))?.id ?? f), t && await c.storage?.removeItem(`${this.id}.disconnected`), e.target || await c.storage?.setItem("injected.connected", !0), {
					accounts: l ? d.map((e) => ({
						address: e,
						capabilities: {}
					})) : d,
					chainId: f
				};
			} catch (e) {
				let t = e;
				throw t.code === V.code ? new V(t) : t.code === Ge.code ? new Ge(t) : t;
			}
		},
		async disconnect() {
			let n = await this.getProvider();
			if (!n) throw new H();
			a && (n.removeListener("chainChanged", a), a = void 0), s && (n.removeListener("disconnect", s), s = void 0), o || (o = this.onConnect.bind(this), n.on("connect", o));
			try {
				await Pe(() => n.request({
					method: "wallet_revokePermissions",
					params: [{ eth_accounts: {} }]
				}), { timeout: 100 });
			} catch {}
			t && await c.storage?.setItem(`${this.id}.disconnected`, !0), e.target || await c.storage?.removeItem("injected.connected");
		},
		async getAccounts() {
			let e = await this.getProvider();
			if (!e) throw new H();
			return (await e.request({ method: "eth_accounts" })).map((e) => z(e));
		},
		async getChainId() {
			let e = await this.getProvider();
			if (!e) throw new H();
			let t = await e.request({ method: "eth_chainId" });
			return Number(t);
		},
		async getProvider() {
			if (typeof window > "u") return;
			let e, t = r();
			return e = typeof t.provider == "function" ? t.provider(window) : typeof t.provider == "string" ? yn(window, t.provider) : t.provider, e && !e.removeListener && ("off" in e && typeof e.off == "function" ? e.removeListener = e.off : e.removeListener = () => {}), e;
		},
		async isAuthorized() {
			try {
				if (t && await c.storage?.getItem(`${this.id}.disconnected`) || !e.target && !await c.storage?.getItem("injected.connected")) return !1;
				if (!await this.getProvider()) {
					if (n !== void 0 && n !== !1) {
						let e = async () => (typeof window < "u" && window.removeEventListener("ethereum#initialized", e), !!await this.getProvider()), t = typeof n == "number" ? n : 1e3;
						if (await Promise.race([...typeof window < "u" ? [new Promise((t) => window.addEventListener("ethereum#initialized", () => t(e()), { once: !0 }))] : [], new Promise((n) => setTimeout(() => n(e()), t))])) return !0;
					}
					throw new H();
				}
				return !!(await ot(() => this.getAccounts())).length;
			} catch {
				return !1;
			}
		},
		async switchChain({ addEthereumChainParameter: e, chainId: t }) {
			let n = await this.getProvider();
			if (!n) throw new H();
			let r = c.chains.find((e) => e.id === t);
			if (!r) throw new B(new Be());
			let i = new Promise((e) => {
				let n = ((r) => {
					"chainId" in r && r.chainId === t && (c.emitter.off("change", n), e());
				});
				c.emitter.on("change", n);
			});
			try {
				return await Promise.all([n.request({
					method: "wallet_switchEthereumChain",
					params: [{ chainId: De(t) }]
				}).then(async () => {
					await this.getChainId() === t && c.emitter.emit("change", { chainId: t });
				}), i]), r;
			} catch (a) {
				let o = a;
				if (o.code === 4902 || o?.data?.originalError?.code === 4902) try {
					let { default: a, ...o } = r.blockExplorers ?? {}, s;
					e?.blockExplorerUrls ? s = e.blockExplorerUrls : a && (s = [a.url, ...Object.values(o).map((e) => e.url)]);
					let l;
					l = e?.rpcUrls?.length ? e.rpcUrls : [r.rpcUrls.default?.http[0] ?? ""];
					let u = {
						blockExplorerUrls: s,
						chainId: De(t),
						chainName: e?.chainName ?? r.name,
						iconUrls: e?.iconUrls,
						nativeCurrency: e?.nativeCurrency ?? r.nativeCurrency,
						rpcUrls: l
					};
					return await Promise.all([n.request({
						method: "wallet_addEthereumChain",
						params: [u]
					}).then(async () => {
						if (await this.getChainId() === t) c.emitter.emit("change", { chainId: t });
						else throw new V(/* @__PURE__ */ Error("User rejected switch after adding network."));
					}), i]), r;
				} catch (e) {
					throw new V(e);
				}
				throw o.code === V.code ? new V(o) : new B(o);
			}
		},
		async onAccountsChanged(e) {
			if (e.length === 0) this.onDisconnect();
			else if (c.emitter.listenerCount("connect")) {
				let e = (await this.getChainId()).toString();
				this.onConnect({ chainId: e }), t && await c.storage?.removeItem(`${this.id}.disconnected`);
			} else c.emitter.emit("change", { accounts: e.map((e) => z(e)) });
		},
		onChainChanged(e) {
			let t = Number(e);
			c.emitter.emit("change", { chainId: t });
		},
		async onConnect(e) {
			let t = await this.getAccounts();
			if (t.length === 0) return;
			let n = Number(e.chainId);
			c.emitter.emit("connect", {
				accounts: t,
				chainId: n
			});
			let r = await this.getProvider();
			r && (o && (r.removeListener("connect", o), o = void 0), i || (i = this.onAccountsChanged.bind(this), r.on("accountsChanged", i)), a || (a = this.onChainChanged.bind(this), r.on("chainChanged", a)), s || (s = this.onDisconnect.bind(this), r.on("disconnect", s)));
		},
		async onDisconnect(e) {
			let t = await this.getProvider();
			e && e.code === 1013 && t && (await this.getAccounts()).length || (c.emitter.emit("disconnect"), t && (a && (t.removeListener("chainChanged", a), a = void 0), s && (t.removeListener("disconnect", s), s = void 0), o || (o = this.onConnect.bind(this), t.on("connect", o))));
		}
	}));
}
var vn = {
	coinbaseWallet: {
		id: "coinbaseWallet",
		name: "Coinbase Wallet",
		provider(e) {
			return e?.coinbaseWalletExtension ? e.coinbaseWalletExtension : yn(e, "isCoinbaseWallet");
		}
	},
	metaMask: {
		id: "metaMask",
		name: "MetaMask",
		provider(e) {
			return yn(e, (e) => {
				if (!e.isMetaMask || e.isBraveWallet && !e._events && !e._state) return !1;
				for (let t of [
					"isApexWallet",
					"isAvalanche",
					"isBitKeep",
					"isBlockWallet",
					"isKuCoinWallet",
					"isMathWallet",
					"isOkxWallet",
					"isOKExWallet",
					"isOneInchIOSWallet",
					"isOneInchAndroidWallet",
					"isOpera",
					"isPhantom",
					"isPortal",
					"isRabby",
					"isTokenPocket",
					"isTokenary",
					"isUniswapWallet",
					"isZerion"
				]) if (e[t]) return !1;
				return !0;
			});
		}
	},
	phantom: {
		id: "phantom",
		name: "Phantom",
		provider(e) {
			return e?.phantom?.ethereum ? e.phantom?.ethereum : yn(e, "isPhantom");
		}
	}
};
function yn(e, t) {
	function n(e) {
		return typeof t == "function" ? t(e) : typeof t != "string" || e[t];
	}
	let r = e.ethereum;
	if (r?.providers) return r.providers.find((e) => n(e));
	if (r && n(r)) return r;
}
// node_modules/mipd/dist/esm/utils.js
function bn(e) {
	if (typeof window > "u") return;
	let t = (t) => e(t.detail);
	return window.addEventListener("eip6963:announceProvider", t), window.dispatchEvent(new CustomEvent("eip6963:requestProvider")), () => window.removeEventListener("eip6963:announceProvider", t);
}
// node_modules/mipd/dist/esm/store.js
function xn() {
	let e = /* @__PURE__ */ new Set(), t = [], n = () => bn((n) => {
		t.some(({ info: e }) => e.uuid === n.info.uuid) || (t = [...t, n], e.forEach((e) => e(t, { added: [n] })));
	}), r = n();
	return {
		_listeners() {
			return e;
		},
		clear() {
			e.forEach((e) => e([], { removed: [...t] })), t = [];
		},
		destroy() {
			this.clear(), e.clear(), r?.();
		},
		findProvider({ rdns: e }) {
			return t.find((t) => t.info.rdns === e);
		},
		getProviders() {
			return t;
		},
		reset() {
			this.clear(), r?.(), r = n();
		},
		subscribe(n, { emitImmediately: r } = {}) {
			return e.add(n), r && n(t, { added: t }), () => e.delete(n);
		}
	};
}
var Sn = (e) => (t, n, r) => {
	let i = r.subscribe;
	return r.subscribe = (e, t, n) => {
		let a = e;
		if (t) {
			let i = n?.equalityFn || Object.is, o = e(r.getState());
			a = (n) => {
				let r = e(n);
				if (!i(o, r)) {
					let e = o;
					t(o = r, e);
				}
			}, n?.fireImmediately && t(o, o);
		}
		return i(a);
	}, e(t, n, r);
};
function Cn(e, t) {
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
var wn = (e) => (t) => {
	try {
		let n = e(t);
		return n instanceof Promise ? n : {
			then(e) {
				return wn(e)(n);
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
				return wn(t)(e);
			}
		};
	}
}, Tn = (e, t) => (n, r, i) => {
	let a = {
		storage: Cn(() => localStorage),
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
		return wn(l.getItem.bind(l))(a.name).then((e) => {
			if (e) {
				if (typeof e.version == "number" && e.version !== a.version) {
					if (a.migrate) return [!0, a.migrate(e.state, e.version)];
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
}, En = (e) => {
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
}, Dn = (e) => e ? En(e) : En, On = class {
	constructor(e) {
		Object.defineProperty(this, "uid", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: e
		}), Object.defineProperty(this, "_emitter", {
			enumerable: !0,
			configurable: !0,
			writable: !0,
			value: new ft.default()
		});
	}
	on(e, t) {
		this._emitter.on(e, t);
	}
	once(e, t) {
		this._emitter.once(e, t);
	}
	off(e, t) {
		this._emitter.off(e, t);
	}
	emit(e, ...t) {
		let n = t[0];
		this._emitter.emit(e, {
			uid: this.uid,
			...n
		});
	}
	listenerCount(e) {
		return this._emitter.listenerCount(e);
	}
};
function kn(e) {
	return new On(e);
}
// node_modules/@wagmi/core/dist/esm/utils/deserialize.js
function An(e, t) {
	return JSON.parse(e, (e, n) => {
		let r = n;
		return r?.__type === "bigint" && (r = BigInt(r.value)), r?.__type === "Map" && (r = new Map(r.value)), t?.(e, r) ?? r;
	});
}
// node_modules/@wagmi/core/dist/esm/utils/serialize.js
function jn(e, t) {
	return e.slice(0, t).join(".") || ".";
}
function Mn(e, t) {
	let { length: n } = e;
	for (let r = 0; r < n; ++r) if (e[r] === t) return r + 1;
	return 0;
}
function Nn(e, t) {
	let n = typeof e == "function", r = typeof t == "function", i = [], a = [];
	return function(o, s) {
		if (typeof s == "object") {
			if (i.length) {
				let e = Mn(i, this);
				e === 0 ? i[i.length] = this : (i.splice(e), a.splice(e)), a[a.length] = o;
				let n = Mn(i, s);
				if (n !== 0) return r ? t.call(this, o, s, jn(a, n)) : `[ref=${jn(a, n)}]`;
			} else i[0] = s, a[0] = o;
		}
		return n ? e.call(this, o, s) : s;
	};
}
function Pn(e, t, n, r) {
	return JSON.stringify(e, Nn((e, n) => {
		let r = n;
		return typeof r == "bigint" && (r = {
			__type: "bigint",
			value: n.toString()
		}), r instanceof Map && (r = {
			__type: "Map",
			value: Array.from(n.entries())
		}), t?.(e, r) ?? r;
	}, r), n ?? void 0);
}
// node_modules/@wagmi/core/dist/esm/createStorage.js
function Fn(e) {
	let { deserialize: t = An, key: n = "wagmi", serialize: r = Pn, storage: i = In } = e;
	function a(e) {
		return e instanceof Promise ? e.then((e) => e).catch(() => null) : e;
	}
	return {
		...i,
		key: n,
		async getItem(e, r) {
			let o = await a(i.getItem(`${n}.${e}`));
			return o ? t(o) ?? null : r ?? null;
		},
		async setItem(e, t) {
			let o = `${n}.${e}`;
			t === null ? await a(i.removeItem(o)) : await a(i.setItem(o, r(t)));
		},
		async removeItem(e) {
			await a(i.removeItem(`${n}.${e}`));
		}
	};
}
var In = {
	getItem: () => null,
	setItem: () => {},
	removeItem: () => {}
};
function Ln() {
	let e = typeof window < "u" && window.localStorage ? window.localStorage : In;
	return {
		getItem(t) {
			return e.getItem(t);
		},
		removeItem(t) {
			e.removeItem(t);
		},
		setItem(t, n) {
			try {
				e.setItem(t, n);
			} catch {}
		}
	};
}
// node_modules/@wagmi/core/dist/esm/utils/uid.js
var Rn = 256, zn = Rn, Bn;
function Vn(e = 11) {
	if (!Bn || zn + e > Rn * 2) {
		Bn = "", zn = 0;
		for (let e = 0; e < Rn; e++) Bn += (256 + Math.random() * 256 | 0).toString(16).substring(1);
	}
	return Bn.substring(zn, zn++ + e);
}
// node_modules/@wagmi/core/dist/esm/createConfig.js
function Hn(e) {
	let { multiInjectedProviderDiscovery: t = !0, storage: n = Fn({ storage: Ln() }), syncConnectedChain: r = !0, ssr: i = !1, ...a } = e, o = typeof window < "u" && t ? xn() : void 0, s = Dn(() => a.chains), c = Dn(() => {
		let e = [], t = /* @__PURE__ */ new Set();
		for (let n of a.connectors ?? []) {
			let r = l(n);
			if (e.push(r), !i && r.rdns) {
				let e = typeof r.rdns == "string" ? [r.rdns] : r.rdns;
				for (let n of e) t.add(n);
			}
		}
		if (!i && o) {
			let n = o.getProviders();
			for (let r of n) t.has(r.info.rdns) || e.push(l(u(r)));
		}
		return e;
	});
	function l(e) {
		let t = kn(Vn()), r, i = {
			...e({
				emitter: t,
				chains: s.getState(),
				get providers() {
					if (!o || !r) return [];
					let e = typeof r == "string" ? [r] : r, t = o.getProviders();
					return e.flatMap((e) => t.filter((t) => t.info.rdns === e));
				},
				storage: n,
				transports: a.transports
			}),
			emitter: t,
			uid: t.uid
		};
		return r = i.rdns, t.on("connect", y), i.setup?.(), i;
	}
	function u(e) {
		let { info: t } = e, n = e.provider;
		return _n({ target: {
			...t,
			id: t.rdns,
			provider: n
		} });
	}
	let d = /* @__PURE__ */ new Map();
	function f(e = {}) {
		let t = e.chainId ?? g.getState().chainId, n = s.getState().find((e) => e.id === t);
		if (e.chainId && !n) throw new Be();
		{
			let e = d.get(g.getState().chainId);
			if (e && !n) return e;
			if (!n) throw new Be();
		}
		{
			let e = d.get(t);
			if (e) return e;
		}
		let r;
		if (a.client) r = a.client({ chain: n });
		else {
			let e = n.id, t = s.getState().map((e) => e.id), i = {}, o = Object.entries(a);
			for (let [n, r] of o) if (n !== "chains" && n !== "client" && n !== "connectors" && n !== "transports") {
				if (typeof r == "object") {
					if (e in r) i[n] = r[e];
					else {
						if (t.some((e) => e in r)) continue;
						i[n] = r;
					}
				} else i[n] = r;
			}
			r = $e({
				...i,
				chain: n,
				batch: i.batch ?? { multicall: !0 },
				transport: (t) => a.transports[e]({
					...t,
					connectors: c
				})
			});
		}
		return d.set(t, r), r;
	}
	function p() {
		return {
			chainId: s.getState()[0].id,
			connections: /* @__PURE__ */ new Map(),
			current: null,
			status: "disconnected"
		};
	}
	let m, h = "0.0.0-canary-";
	m = "3.6.9".startsWith(h) ? Number.parseInt(ut.replace(h, ""), 10) : Number.parseInt("3.6.9".split(".")[0] ?? "0", 10);
	let g = Dn(Sn(n ? Tn(p, {
		migrate(e, t) {
			if (t === m) return e;
			let n = p(), r = _(e, n.chainId);
			return {
				...n,
				chainId: r
			};
		},
		name: "store",
		partialize(e) {
			return {
				connections: {
					__type: "Map",
					value: Array.from(e.connections.entries()).map(([e, t]) => {
						let { id: n, name: r, type: i, uid: a } = t.connector, o = {
							id: n,
							name: r,
							type: i,
							uid: a
						};
						return [e, {
							...t,
							connector: o
						}];
					})
				},
				chainId: e.chainId,
				current: e.current
			};
		},
		merge(e, t) {
			typeof e == "object" && e && "status" in e && delete e.status;
			let n = _(e, t.chainId);
			return {
				...t,
				...e,
				chainId: n
			};
		},
		skipHydration: i,
		storage: n,
		version: m
	}) : p));
	g.setState(p());
	function _(e, t) {
		return e && typeof e == "object" && "chainId" in e && typeof e.chainId == "number" && s.getState().some((t) => t.id === e.chainId) ? e.chainId : t;
	}
	r && g.subscribe(({ connections: e, current: t }) => t ? e.get(t)?.chainId : void 0, (e) => {
		if (s.getState().some((t) => t.id === e)) return g.setState((t) => ({
			...t,
			chainId: e ?? t.chainId
		}));
	}), o?.subscribe((e) => {
		let t = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set();
		for (let e of c.getState()) if (t.add(e.id), e.rdns) {
			let t = typeof e.rdns == "string" ? [e.rdns] : e.rdns;
			for (let e of t) r.add(e);
		}
		let i = [];
		for (let n of e) {
			if (r.has(n.info.rdns)) continue;
			let e = l(u(n));
			t.has(e.id) || i.push(e);
		}
		(!n || g.persist.hasHydrated()) && c.setState((e) => [...e, ...i], !0);
	});
	function v(e) {
		g.setState((t) => {
			let n = t.connections.get(e.uid);
			return n ? {
				...t,
				connections: new Map(t.connections).set(e.uid, {
					accounts: e.accounts ?? n.accounts,
					chainId: e.chainId ?? n.chainId,
					connector: n.connector
				})
			} : t;
		});
	}
	function y(e) {
		g.getState().status !== "connecting" && g.getState().status !== "reconnecting" && g.setState((t) => {
			let n = c.getState().find((t) => t.uid === e.uid);
			return n ? (n.emitter.listenerCount("connect") && n.emitter.off("connect", v), n.emitter.listenerCount("change") || n.emitter.on("change", v), n.emitter.listenerCount("disconnect") || n.emitter.on("disconnect", b), {
				...t,
				connections: new Map(t.connections).set(e.uid, {
					accounts: e.accounts,
					chainId: e.chainId,
					connector: n
				}),
				current: e.uid,
				status: "connected"
			}) : t;
		});
	}
	function b(e) {
		g.setState((t) => {
			let n = t.connections.get(e.uid);
			if (n) {
				let e = n.connector;
				e.emitter.listenerCount("change") && n.connector.emitter.off("change", v), e.emitter.listenerCount("disconnect") && n.connector.emitter.off("disconnect", b), e.emitter.listenerCount("connect") || n.connector.emitter.on("connect", y);
			}
			if (t.connections.delete(e.uid), t.connections.size === 0) return {
				...t,
				connections: /* @__PURE__ */ new Map(),
				current: null,
				status: "disconnected"
			};
			let r = t.connections.values().next().value;
			return {
				...t,
				connections: new Map(t.connections),
				current: r.connector.uid
			};
		});
	}
	return {
		get chains() {
			return s.getState();
		},
		get connectors() {
			return c.getState();
		},
		storage: n,
		getClient: f,
		get state() {
			return g.getState();
		},
		setState(e) {
			let t;
			t = typeof e == "function" ? e(g.getState()) : e;
			let n = p();
			typeof t != "object" && (t = n), Object.keys(n).some((e) => !(e in t)) && (t = n), g.setState(t, !0);
		},
		subscribe(e, t, n) {
			return g.subscribe(e, t, n ? {
				...n,
				fireImmediately: n.emitImmediately
			} : void 0);
		},
		_internal: {
			mipd: o,
			async revalidate() {
				let e = g.getState(), t = e.connections, n = e.current;
				for (let [, e] of t) {
					let r = e.connector;
					r.isAuthorized && await r.isAuthorized().catch(() => !1) || (t.delete(r.uid), n === r.uid && (n = null));
				}
				g.setState((e) => ({
					...e,
					connections: t,
					current: n
				}));
			},
			store: g,
			ssr: !!i,
			syncConnectedChain: r,
			transports: a.transports,
			chains: {
				setState(e) {
					let t = typeof e == "function" ? e(s.getState()) : e;
					if (t.length !== 0) return s.setState(t, !0);
				},
				subscribe(e) {
					return s.subscribe(e);
				}
			},
			connectors: {
				providerDetailToConnector: u,
				setup: l,
				setState(e) {
					return c.setState(typeof e == "function" ? e(c.getState()) : e, !0);
				},
				subscribe(e) {
					return c.subscribe(e);
				}
			},
			events: {
				change: v,
				connect: y,
				disconnect: b
			}
		}
	};
}
// node_modules/viem/_esm/chains/definitions/robinhood.js
var Z = /*#__PURE__*/ Xe({
	id: 4663,
	name: "Robinhood Chain",
	nativeCurrency: {
		name: "Ether",
		symbol: "ETH",
		decimals: 18
	},
	blockTime: 100,
	rpcUrls: { default: {
		http: ["https://rpc.mainnet.chain.robinhood.com", "https://rpc.ordofi.network"],
		webSocket: ["wss://rpc.ordofi.network"]
	} },
	blockExplorers: { default: {
		name: "Blockscout",
		url: "https://robinhoodchain.blockscout.com",
		apiUrl: "https://robinhoodchain.blockscout.com/api"
	} },
	contracts: { multicall3: { address: "0xca11bde05977b3631167028862be2a173976ca11" } }
});
// node_modules/@reown/appkit-adapter-wagmi/dist/esm/src/connectors/AuthConnector.js
function Un(e) {
	let t = [], n, r;
	function i(e) {
		let t = D.getCaipNetworks(w.CHAIN.EVM), n = Number(re.parseEvmChainId(e));
		if (!t.some((t) => String(t.id) === String(e))) {
			let e = D.getActiveCaipNetwork(w.CHAIN.EVM)?.id || t[0]?.id;
			e && Number.isInteger(Number(e)) && (n = Number(e));
		}
		if (!n) throw Error("ChainId not found in networks");
		return n;
	}
	function a() {
		return n || (n = Vt.getInstance({
			projectId: e.options.projectId,
			chainId: E()?.caipNetworkId,
			enableLogger: e.options.enableAuthLogger,
			onTimeout: (e) => {
				e === "iframe_load_failed" ? P.open(F.ALERT_ERRORS.IFRAME_LOAD_FAILED, "error") : e === "iframe_request_timeout" ? P.open(F.ALERT_ERRORS.IFRAME_REQUEST_TIMEOUT, "error") : e === "unverified_domain" && P.open(F.ALERT_ERRORS.UNVERIFIED_DOMAIN, "error");
			},
			abortController: F.EmbeddedWalletAbortController,
			getActiveCaipNetwork: (e) => E(e),
			getCaipNetworks: (e) => D.getCaipNetworks(e)
		})), n;
	}
	async function o(n = {}) {
		let r = a(), o = n.chainId;
		if (n.isReconnecting) {
			let t = re.parseEvmChainId(r.getLastUsedChainId() || ""), n = e.chains?.[0].id;
			if (o = t || n, !o) throw Error("ChainId not found in provider");
		}
		let s = x("eip155"), { address: c, chainId: l, accounts: u } = await N.authConnectorAuthenticate({
			authConnector: r,
			chainId: o,
			preferredAccountType: s,
			socialUri: n.socialUri,
			chainNamespace: w.CHAIN.EVM
		});
		t = u?.map((e) => e.address) || [c];
		let d = i(l);
		return {
			accounts: t,
			account: c,
			chainId: d,
			chain: {
				id: d,
				unsupported: !1
			}
		};
	}
	return dt((n) => ({
		id: w.CONNECTOR_ID.AUTH,
		name: w.CONNECTOR_NAMES.AUTH,
		type: "AUTH",
		chain: w.CHAIN.EVM,
		async connect(e = {}) {
			if (r) {
				let t = await r;
				return {
					accounts: e.withCapabilities ? t.accounts.map((e) => ({
						address: e,
						capabilities: {}
					})) : t.accounts,
					chainId: t.chainId
				};
			}
			r || (r = new Promise((t) => {
				t(o(e));
			}));
			let t = await r;
			return r = void 0, {
				accounts: e.withCapabilities ? t.accounts.map((e) => ({
					address: e,
					capabilities: {}
				})) : t.accounts,
				chainId: t.chainId
			};
		},
		async disconnect() {
			await (await this.getProvider()).disconnect();
		},
		getAccounts() {
			return t?.length ? (n.emitter.emit("change", { accounts: t }), Promise.resolve(t)) : Promise.resolve([]);
		},
		async getProvider() {
			return this.provider || (this.provider = Vt.getInstance({
				projectId: e.options.projectId,
				chainId: E()?.caipNetworkId,
				enableLogger: e.options.enableAuthLogger,
				abortController: F.EmbeddedWalletAbortController,
				onTimeout: (e) => {
					e === "iframe_load_failed" ? P.open(F.ALERT_ERRORS.IFRAME_LOAD_FAILED, "error") : e === "iframe_request_timeout" ? P.open(F.ALERT_ERRORS.IFRAME_REQUEST_TIMEOUT, "error") : e === "unverified_domain" && P.open(F.ALERT_ERRORS.UNVERIFIED_DOMAIN, "error");
				},
				getActiveCaipNetwork: (e) => E(e),
				getCaipNetworks: (e) => D.getCaipNetworks(e)
			})), Promise.resolve(this.provider);
		},
		async getChainId() {
			let { chainId: e } = await (await this.getProvider()).getChainId();
			return i(e);
		},
		async isAuthorized() {
			let e = D.state.activeChain === w.CHAIN.EVM;
			if (w.AUTH_CONNECTOR_SUPPORTED_CHAINS.some((e) => A.getConnectorId(e) === w.CONNECTOR_ID.AUTH) && !e) return !1;
			let t = await this.getProvider();
			return Promise.resolve(t.getLoginEmailUsed());
		},
		async switchChain({ chainId: e }) {
			try {
				let r = n.chains.find((t) => t.id === e);
				if (!r) throw new B(/* @__PURE__ */ Error("chain not found on connector."));
				let i = await this.getProvider(), a = x("eip155"), o = await i.connect({
					chainId: e,
					preferredAccountType: a
				});
				return t = o?.accounts?.map((e) => e.address) || [o.address], n.emitter.emit("change", {
					chainId: Number(e),
					accounts: t
				}), r;
			} catch (e) {
				throw e instanceof Error ? new B(e) : e;
			}
		},
		onAccountsChanged(e) {
			e.length === 0 ? this.onDisconnect() : n.emitter.emit("change", { accounts: e.map(z) });
		},
		onChainChanged(e) {
			let t = Number(e);
			n.emitter.emit("change", { chainId: t });
		},
		async onDisconnect(e) {
			await (await this.getProvider()).disconnect();
		}
	}));
}
// node_modules/@reown/appkit-adapter-wagmi/dist/esm/src/connectors/WalletConnectConnector.js
Wn.type = "walletConnect";
function Wn(e) {
	let t = e.isNewChainsStale ?? !0, n, r, i, a, c, l, u;
	return dt((d) => ({
		id: "walletConnect",
		name: "WalletConnect",
		type: Wn.type,
		provider: e.universalProvider,
		async setup() {
			let e = await this.getProvider().catch(() => null);
			e && (a || (a = this.onConnect.bind(this), e.on("connect", a)), l || (l = this.onSessionDelete.bind(this), e.on("session_delete", l)));
		},
		async connect({ ...e } = {}) {
			try {
				let t = D.getCaipNetworks(), n = await this.getProvider();
				if (!n) throw new H();
				c || (c = this.onDisplayUri, n.on("display_uri", c));
				let o = await this.isChainsStale();
				n.session && o && await n.disconnect();
				let d = s.state.universalProviderConfigOverride;
				if (!n.session || o) {
					let r = U.createNamespaces(t, d);
					await n.connect({
						optionalNamespaces: r,
						..."pairingTopic" in e ? { pairingTopic: e.pairingTopic } : {}
					}), this.setRequestedChainsIds(t.map((e) => Number(e.id)));
				}
				let f = await this.getAccounts(), p = await this.getChainId(), m = n.session?.namespaces?.eip155?.chains, h = m?.some((e) => Number(e.split(":")[1]) === p), g = 1;
				h ? g = p : m?.[0] && (g = Number(m[0].split(":")[1])), c && (n.removeListener("display_uri", c), c = void 0), a && (n.removeListener("connect", a), a = void 0), r || (r = this.onAccountsChanged.bind(this), n.on("accountsChanged", r)), i || (i = this.onChainChanged.bind(this), n.on("chainChanged", i)), u || (u = this.onDisconnect.bind(this), n.on("disconnect", u)), l || (l = this.onSessionDelete.bind(this), n.on("session_delete", l));
				let _ = d?.defaultChain;
				return n.setDefaultChain(_ ?? `eip155:${g}`), {
					accounts: f,
					chainId: g
				};
			} catch (e) {
				throw /(user rejected|connection request reset)/i.test(e?.message) ? new V(e) : e;
			}
		},
		async disconnect() {
			let e = await this.getProvider();
			try {
				await e?.disconnect();
			} catch (e) {
				if (!/No matching key/i.test(e.message)) throw e;
			} finally {
				i && (e?.removeListener("chainChanged", i), i = void 0), u && (e?.removeListener("disconnect", u), u = void 0), a || (a = this.onConnect.bind(this), e?.on("connect", a)), r && (e?.removeListener("accountsChanged", r), r = void 0), l && (e?.removeListener("session_delete", l), l = void 0), this.setRequestedChainsIds([]);
			}
		},
		async getAccounts() {
			let e = await this.getProvider();
			if (!e?.session?.namespaces) return [];
			let t = (e?.session?.namespaces[w.CHAIN.EVM]?.accounts)?.map((e) => e.split(":")[2]) ?? [], n = /* @__PURE__ */ new Set();
			return t.filter((e) => {
				let t = e?.toLowerCase();
				return !n.has(t) && (n.add(t), !0);
			});
		},
		async getProvider({ chainId: t } = {}) {
			n || (n = e.universalProvider, n?.events.setMaxListeners(1e400));
			let r = o.getActiveNamespace(), i = D.getActiveCaipNetwork()?.id;
			if (t && i !== t && r) {
				let e = o.getStoredActiveCaipNetworkId(), t = (r ? D.getCaipNetworks(r) : [])?.find((t) => t.id === e);
				t && t.chainNamespace === w.CHAIN.EVM && await this.switchChain?.({ chainId: Number(t.id) });
			}
			return n;
		},
		async getChainId() {
			let e = D.getActiveCaipNetwork(w.CHAIN.EVM)?.id;
			if (e) return e;
			let t = (await this.getProvider()).session?.namespaces[w.CHAIN.EVM]?.chains?.[0];
			return D.getCaipNetworks().find((e) => e.id === t)?.id;
		},
		async isAuthorized() {
			try {
				let [e, t] = await Promise.all([this.getAccounts(), this.getProvider()]);
				return e.length ? await this.isChainsStale() && t.session ? (await t.disconnect().catch(() => {}), !1) : !0 : !1;
			} catch {
				return !1;
			}
		},
		async switchChain({ addEthereumChainParameter: e, chainId: t }) {
			let n = await this.getProvider();
			if (!n) throw new H();
			let r = D.getCaipNetworks().find((e) => e.id === t);
			if (!r) throw new B(new Be());
			try {
				await n.request({
					method: "wallet_switchEthereumChain",
					params: [{ chainId: De(t) }]
				}), r?.caipNetworkId && n.setDefaultChain(r?.caipNetworkId), d.emitter.emit("change", { chainId: Number(t) });
				let e = await this.getRequestedChainsIds();
				return this.setRequestedChainsIds([...e, t]), {
					...r,
					id: r.id
				};
			} catch (i) {
				let a = i;
				if (/(?:user rejected)/iu.test(a.message)) throw new V(a);
				try {
					let i;
					i = e?.blockExplorerUrls ? e.blockExplorerUrls : r.blockExplorers?.default.url ? [r.blockExplorers?.default.url] : [];
					let a = r.rpcUrls?.chainDefault?.http || [], o = {
						blockExplorerUrls: i,
						chainId: De(t),
						chainName: r.name,
						iconUrls: e?.iconUrls,
						nativeCurrency: r.nativeCurrency,
						rpcUrls: a
					};
					await n.request({
						method: "wallet_addEthereumChain",
						params: [o]
					});
					let s = await this.getRequestedChainsIds();
					return this.setRequestedChainsIds([...s, t]), {
						...r,
						id: r.id
					};
				} catch (e) {
					throw new V(e);
				}
			}
		},
		onAccountsChanged(e) {
			e.length === 0 ? this.onDisconnect() : d.emitter.emit("change", { accounts: e.map((e) => z(e)) });
		},
		onChainChanged(e) {
			let t = Number(e);
			d.emitter.emit("change", { chainId: t });
		},
		onConnect(e) {
			this.setRequestedChainsIds(D.getCaipNetworks().map((e) => Number(e.id)));
		},
		async onDisconnect(e) {
			this.setRequestedChainsIds([]), d.emitter.emit("disconnect");
			let t = await this.getProvider();
			r && (t.removeListener("accountsChanged", r), r = void 0), i && (t.removeListener("chainChanged", i), i = void 0), u && (t.removeListener("disconnect", u), u = void 0), l && (t.removeListener("session_delete", l), l = void 0), a || (a = this.onConnect.bind(this), t.on("connect", a));
		},
		onDisplayUri(e) {
			d.emitter.emit("message", {
				type: "display_uri",
				data: e
			});
		},
		onSessionDelete() {
			this.onDisconnect();
		},
		getNamespaceChainsIds() {
			return n?.session?.namespaces ? (n?.session?.namespaces[w.CHAIN.EVM]?.accounts)?.map((e) => Number.parseInt(e.split(":")[1] ?? "")) ?? [] : [];
		},
		async getRequestedChainsIds() {
			let e = await d.storage?.getItem(this.requestedChainsStorageKey) ?? [];
			return [...new Set(e)];
		},
		async isChainsStale() {
			if (!t) return !1;
			let e = d.chains.map((e) => e.id), n = this.getNamespaceChainsIds();
			if (n.length && !n.some((t) => e.includes(t))) return !1;
			let r = await this.getRequestedChainsIds();
			return !e.every((e) => r.includes(Number(e)));
		},
		async setRequestedChainsIds(e) {
			await d.storage?.setItem(this.requestedChainsStorageKey, e);
		},
		get requestedChainsStorageKey() {
			return `${this.id}.requestedChains`;
		}
	}));
}
// node_modules/@reown/appkit-adapter-wagmi/dist/esm/src/utils/LimitterUtil.js
var Q = ee({ pendingTransactions: 0 }), Gn = {
	state: Q,
	subscribeKey(e, t) {
		return O(Q, e, t);
	},
	increase(e) {
		Q[e] += 1;
	},
	decrease(e) {
		--Q[e];
	},
	reset(e) {
		Q[e] = 0;
	}
};
// node_modules/@reown/appkit-adapter-wagmi/dist/esm/src/utils/helpers.js
async function Kn(e) {
	if (p.isSafeApp()) try {
		let { safe: t } = await import("./wallet-C2mcnEZs.js");
		if (t && !e.some((e) => e.type === "safe")) return t();
	} catch {}
	return null;
}
async function qn(e) {
	try {
		let { baseAccount: t } = await import("./wallet-dFdcnW8l.js");
		if (t && !e.some((e) => e.id === "baseAccount")) return t();
	} catch {}
	return null;
}
async function Jn(e, t) {
	try {
		let { coinbaseWallet: n } = await import("./wallet-91qfd2HV.js");
		if (n && !e.some((e) => e.id === "coinbaseWallet")) return n({ preference: t ? { options: t } : void 0 });
	} catch {}
	return null;
}
// node_modules/@reown/appkit-adapter-wagmi/dist/esm/src/client.js
var Yn = {
	enable: !1,
	pollingInterval: 3e4
}, Xn = class extends Ft {
	constructor(e) {
		let t = R.extendCaipNetworks(e.networks, {
			projectId: e.projectId,
			customNetworkImageUrls: {},
			customRpcUrls: e.customRpcUrls
		});
		super(), this.balancePromises = {}, this.namespace = w.CHAIN.EVM, this.adapterType = w.ADAPTER_TYPES.WAGMI, this.projectId = e.projectId, this.pendingTransactionsFilter = {
			...Yn,
			...e.pendingTransactionsFilter ?? {}
		}, this.createConfig({
			...e,
			networks: t
		}), this.checkChainId();
	}
	construct(e) {
		this.checkChainId(), this.setupWatchers();
	}
	async getAccounts(e) {
		let t = this.getWagmiConnector(e.id);
		if (!t) return { accounts: [] };
		if (t.id === w.CONNECTOR_ID.AUTH) {
			let e = await t.getProvider();
			if (!e?.user) return { accounts: [] };
			let { address: n, accounts: r, chainId: i } = e.user;
			return Promise.resolve({ accounts: (r || [{
				address: n,
				type: "eoa"
			}]).map((e) => p.createAccount({
				caipAddress: `eip155:${i}:${e.address}`,
				type: e.type
			})) });
		}
		let { addresses: n, address: r, chainId: i } = Y(this.wagmiConfig);
		return Promise.resolve({ accounts: i ? [...new Set(n || [r])].map((e) => p.createAccount({
			caipAddress: `eip155:${i}:${e || ""}`,
			type: "eoa"
		})) : [] });
	}
	checkChainId() {
		let { chainId: e } = Y(this.wagmiConfig);
		e && this.emit("switchNetwork", { chainId: e });
	}
	getWagmiConnector(e) {
		return this.wagmiConfig.connectors.find((t) => t.id === e);
	}
	createConfig(e) {
		this.wagmiChains = e.networks.filter((e) => e.chainNamespace === w.CHAIN.EVM);
		let t = {}, n = [...e.connectors ?? []];
		this.wagmiChains.forEach((n) => {
			let r = e.transports?.[n.id], i = R.getCaipNetworkId(n);
			r ? t[n.id] = R.extendWagmiTransports(n, e.projectId, r) : t[n.id] = R.getViemTransport(n, e.projectId, e.customRpcUrls?.[i]);
		}), this.wagmiConfig = Hn({
			...e,
			chains: this.wagmiChains,
			connectors: n,
			transports: t
		});
	}
	setupWatchPendingTransactions() {
		if (!this.pendingTransactionsFilter.enable || this.unwatchPendingTransactions) return;
		this.unwatchPendingTransactions = hn(this.wagmiConfig, {
			pollingInterval: this.pendingTransactionsFilter.pollingInterval,
			onError: () => {},
			onTransactions: () => {
				this.emit("pendingTransactions"), Gn.increase("pendingTransactions");
			}
		});
		let e = Gn.subscribeKey("pendingTransactions", (t) => {
			t >= w.LIMITS.PENDING_TRANSACTIONS && (this.unwatchPendingTransactions?.(), e());
		});
	}
	setupWatchers() {
		pn(this.wagmiConfig, { onChange: (e) => {
			this.clearConnections(), this.addConnection(...e.map((e) => {
				let t = this.getCaipNetworks().find((t) => t.id === e.chainId), n = e.connector.id === w.CONNECTOR_ID.AUTH;
				return {
					accounts: e.accounts.map((e) => ({ address: this.toChecksummedAddress(e) })),
					caipNetwork: t,
					connectorId: e.connector.id,
					auth: n ? {
						name: o.getConnectedSocialProvider(),
						username: o.getConnectedSocialUsername()
					} : void 0
				};
			}));
		} }), fn(this.wagmiConfig, { onChange: (e, t) => {
			if (e.status === "disconnected" && t.address && this.emit("disconnect"), e?.chainId && e?.chainId !== t?.chainId && this.emit("switchNetwork", { chainId: e.chainId }), e.status === "connected") {
				let n = e.address !== t?.address, r = e.connector.id !== t.connector?.id, i = t.status !== "connected";
				(n || r || i) && (this.setupWatchPendingTransactions(), this.handleAccountChanged({
					address: e.address,
					chainId: e.chainId,
					connector: e.connector
				}));
			}
		} });
	}
	async addThirdPartyConnectors() {
		let e = [], { enableCoinbase: t, enableBaseAccount: n, coinbasePreference: r } = s.state || {};
		if (n !== !1) {
			let t = await qn(this.wagmiConfig.connectors);
			t && e.push(t);
		}
		if (t !== !1) {
			let t = await Jn(this.wagmiConfig.connectors, r);
			t && e.push(t);
		}
		let i = await Kn(this.wagmiConfig.connectors);
		i && e.push(i), await Promise.all(e.map((e) => {
			let t = this.configureInternalConnector(e);
			return this.addWagmiConnector(t);
		}));
	}
	addWagmiConnectors() {
		let e = [];
		s.state.enableInjected !== !1 && e.push(_n({ shimDisconnect: !0 }));
		let { features: t, remoteFeatures: n, projectId: r, enableAuthLogger: i } = s.state, a = n?.email ?? t?.email ?? !0, o = n?.socials ?? t?.socials, c = Array.isArray(o) && o?.length > 0;
		(a || c) && e.push(Un({
			chains: this.wagmiChains,
			options: {
				projectId: r,
				enableAuthLogger: i
			}
		})), e.forEach((e) => {
			this.configureInternalConnector(e);
		});
	}
	configureInternalConnector(e) {
		let t = this.wagmiConfig._internal.connectors.setup(e);
		return this.wagmiConfig._internal.connectors.setState((e) => [...e, t]), t;
	}
	async handleAccountChanged({ address: e, chainId: t, connector: n }) {
		if (!this.namespace) throw Error("WagmiAdapter:handleAccountChanged - namespace is required");
		let r = await n.getProvider().catch(() => void 0);
		this.emit("accountChanged", {
			address: this.toChecksummedAddress(e),
			chainId: t,
			connector: {
				id: n.id,
				name: l.ConnectorNamesMap[n.id] ?? n.name,
				imageId: l.ConnectorImageIds[n.id],
				type: l.ConnectorTypesMap[n.type] ?? "EXTERNAL",
				info: n.id === w.CONNECTOR_ID.INJECTED ? void 0 : { rdns: n.id },
				provider: r,
				chain: this.namespace,
				chains: []
			}
		});
	}
	async writeSolanaTransaction() {
		return Promise.resolve({ hash: "" });
	}
	async signMessage(e) {
		try {
			if (e.connectorId === w.CONNECTOR_ID.WALLET_CONNECT && e.provider) {
				let t = Ee(e.message) ? e.message : je(e.message);
				return { signature: await e.provider.request({
					method: "personal_sign",
					params: [t, e.address]
				}, e.caipNetworkId) };
			}
			return { signature: await ln(this.wagmiConfig, {
				message: e.message,
				account: e.address
			}) };
		} catch {
			throw Error("WagmiAdapter:signMessage - Sign message failed");
		}
	}
	async sendTransaction(e) {
		let { chainId: t, address: n } = Y(this.wagmiConfig), r = this.wagmiChains?.find((e) => e.id === t), i = {
			account: n,
			to: e.to,
			value: Number.isNaN(Number(e.value)) ? BigInt(0) : BigInt(e.value),
			gas: e.gas ? BigInt(e.gas) : void 0,
			gasPrice: e.gasPrice ? BigInt(e.gasPrice) : void 0,
			data: e.data,
			chain: r,
			type: "legacy",
			parameters: ["nonce"]
		};
		await an(this.wagmiConfig, i);
		let a = await cn(this.wagmiConfig, i);
		return await dn(this.wagmiConfig, {
			hash: a,
			timeout: 25e3
		}), { hash: a };
	}
	async writeContract(e) {
		let { caipNetwork: t, ...n } = e, r = Number(re.caipNetworkIdToNumber(t.caipNetworkId)), i = this.wagmiChains?.find((e) => e.id === r);
		return { hash: await gn(this.wagmiConfig, {
			chainId: r,
			chain: i,
			address: n.tokenAddress,
			account: n.fromAddress,
			abi: n.abi,
			functionName: n.method,
			args: n.args
		}) };
	}
	async estimateGas(e) {
		try {
			return { gas: await tn(this.wagmiConfig, {
				account: e.address,
				to: e.to,
				data: e.data,
				type: "legacy"
			}) };
		} catch {
			throw Error("WagmiAdapter:estimateGas - error estimating gas");
		}
	}
	parseUnits(e) {
		return _t(e.value, e.decimals);
	}
	formatUnits(e) {
		return Ye(e.value, e.decimals);
	}
	async addWagmiConnector(e) {
		if (!this.namespace) throw Error("WagmiAdapter:addWagmiConnector - namespace is required");
		let { enableEIP6963: t, enableInjected: n } = s.state || {}, i = e.type === w.CONNECTOR_ID.INJECTED, a = e.id === w.CONNECTOR_ID.INJECTED;
		if (a && n === !1 || i && !a && t === !1 || e.id === w.CONNECTOR_ID.AUTH || e.id === w.CONNECTOR_ID.WALLET_CONNECT) return;
		let o;
		e.id !== w.CONNECTOR_ID.BASE_ACCOUNT && (o = await e.getProvider().catch(() => void 0));
		let c = r.state.connectorImages;
		this.addConnector({
			id: e.id,
			explorerId: l.ConnectorExplorerIds[e.id] ?? l.ConnectorExplorerIds[e.name],
			imageUrl: c?.[e.id] ?? e.icon,
			name: l.ConnectorNamesMap[e.id] ?? e.name,
			imageId: l.ConnectorImageIds[e.id],
			type: l.ConnectorTypesMap[e.type] ?? "EXTERNAL",
			info: e.id === w.CONNECTOR_ID.INJECTED ? void 0 : { rdns: e.id },
			provider: o,
			chain: this.namespace,
			chains: []
		});
	}
	async syncConnectors() {
		mn(this.wagmiConfig, { onChange: (e) => {
			e.forEach((e) => this.addWagmiConnector(e));
		} }), this.addWagmiConnectors(), await Promise.all(this.wagmiConfig.connectors.map((e) => this.addWagmiConnector(e))), await this.addThirdPartyConnectors();
	}
	async syncConnections() {
		let e = this.connectors.filter((e) => {
			let { hasDisconnected: t, hasConnected: n } = I.getConnectorStorageInfo(e.id, this.namespace);
			return !t && n;
		}).map((e) => this.getWagmiConnector(e.id)).filter(Boolean);
		await sn(this.wagmiConfig, { connectors: e });
	}
	async syncConnection(e) {
		let { id: t, chainId: n } = e, r = X(this.wagmiConfig).find((e) => e.connector.id === t), i = await this.getWagmiConnector(t)?.getProvider();
		if (p.isSafeApp() && t === w.CONNECTOR_ID.SAFE && !r?.accounts.length) {
			let e = this.getWagmiConnector("safe");
			if (e) {
				let t = await $t(this.wagmiConfig, {
					connector: e,
					chainId: Number(n)
				}), i = await e.getProvider();
				return {
					chainId: Number(n),
					address: this.toChecksummedAddress(t.accounts[0]),
					provider: i,
					type: r?.connector.type?.toUpperCase(),
					id: r?.connector.id
				};
			}
		}
		return {
			chainId: Number(r?.chainId),
			address: this.toChecksummedAddress(r?.accounts[0]),
			provider: i,
			type: r?.connector.type?.toUpperCase(),
			id: r?.connector.id
		};
	}
	async connectWalletConnect(e) {
		try {
			let t = this.getWalletConnectConnector();
			await t.authenticate();
			let n = this.getWagmiConnector("walletConnect");
			if (!n) throw Error("UniversalAdapter:connectWalletConnect - connector not found");
			let r = await $t(this.wagmiConfig, {
				connector: n,
				chainId: e ? Number(e) : void 0
			});
			return r.chainId !== Number(e) && await un(this.wagmiConfig, { chainId: r.chainId }), { clientId: await t.provider.client.core.crypto.getClientId() };
		} catch (e) {
			throw e instanceof V || h.isUserRejectedRequestError(e) ? new m(e) : e;
		}
	}
	async connect(e) {
		try {
			let { id: t, address: n, provider: r, type: i, info: a, chainId: o, socialUri: s } = e, c = this.getWagmiConnector(t);
			if (!c) throw Error("connectionControllerClient:connectExternal - connector is undefined");
			r && a && c.id === w.CONNECTOR_ID.EIP6963 && c.setEip6963Wallet?.({
				provider: r,
				info: a
			});
			let l = this.wagmiConfig.state?.connections?.get(c.uid);
			if (l) {
				await this.wagmiConfig.storage?.setItem("recentConnectorId", c.id);
				let e = [...l.accounts].sort((e, t) => I.isLowerCaseMatch(e, n) ? -1 : +!!I.isLowerCaseMatch(t, n));
				return this.wagmiConfig?.setState((t) => ({
					...t,
					connections: new Map(t.connections).set(c.uid, {
						accounts: e,
						chainId: l.chainId,
						connector: l.connector
					}),
					current: c.uid,
					status: "connected"
				})), {
					address: this.toChecksummedAddress(e[0]),
					chainId: l.chainId,
					provider: r,
					type: i,
					id: t
				};
			}
			let u = await $t(this.wagmiConfig, {
				connector: c,
				chainId: o ? Number(o) : void 0,
				socialUri: s
			}), d = r ?? await c.getProvider();
			return {
				address: this.toChecksummedAddress(u.accounts[0]),
				chainId: u.chainId,
				provider: d,
				type: i,
				id: t
			};
		} catch (e) {
			throw e instanceof V || h.isUserRejectedRequestError(e) ? new m(e) : e;
		}
	}
	get connections() {
		return Array.from(this.wagmiConfig.state.connections.values()).map((e) => ({
			accounts: e.accounts.map((e) => ({ address: this.toChecksummedAddress(e) })),
			connectorId: e.connector.id
		}));
	}
	async reconnect(e) {
		let { id: t } = e, n = this.getWagmiConnector(t);
		if (!n) throw Error("connectionControllerClient:connectExternal - connector is undefined");
		await sn(this.wagmiConfig, { connectors: [n] });
	}
	async getBalance(e) {
		let t = e.address, n = this.getCaipNetworks().find((t) => t.id === e.chainId);
		if (!t) return Promise.resolve({
			balance: "0.00",
			symbol: "ETH"
		});
		if (n && this.wagmiConfig) {
			let t = `${n.caipNetworkId}:${e.address}`, r = this.balancePromises[t];
			if (r) return r;
			let i = o.getNativeBalanceCacheForCaipAddress(t);
			return i ? {
				balance: i.balance,
				symbol: i.symbol
			} : (this.balancePromises[t] = new Promise(async (n) => {
				try {
					let r = Number(e.chainId), i = await nn(this.wagmiConfig, {
						address: e.address,
						chainId: r
					}), a = Ye(i.value, i.decimals);
					o.updateNativeBalanceCache({
						caipAddress: t,
						balance: a,
						symbol: i.symbol,
						timestamp: Date.now()
					}), n({
						balance: a,
						symbol: i.symbol
					});
				} catch (e) {
					console.warn("Appkit:WagmiAdapter:getBalance - Error getting balance", e), n({
						balance: "0.00",
						symbol: "ETH"
					});
				}
			}).finally(() => {
				delete this.balancePromises[t];
			}), this.balancePromises[t] || {
				balance: "0.00",
				symbol: "ETH"
			});
		}
		return {
			balance: "",
			symbol: ""
		};
	}
	getWalletConnectProvider() {
		return this.getWagmiConnector("walletConnect")?.provider;
	}
	async disconnect(e) {
		if (e.id) {
			let t = this.getWagmiConnector(e.id), n = X(this.wagmiConfig).find((t) => I.isLowerCaseMatch(t.connector.id, e.id));
			return await en(this.wagmiConfig, { connector: t }), s.state.enableReconnect === !1 && this.deleteConnection(e.id), n ? { connections: [{
				accounts: n.accounts.map((e) => ({ address: this.toChecksummedAddress(e) })),
				connectorId: n.connector.id
			}] } : { connections: [] };
		}
		return this.disconnectAll();
	}
	async disconnectAll() {
		let e = X(this.wagmiConfig), t = await Promise.allSettled(e.map(async (e) => {
			let t = this.getWagmiConnector(e.connector.id);
			return t && await en(this.wagmiConfig, { connector: t }), e;
		}));
		return this.wagmiConfig.state.connections.clear(), { connections: t.filter((e) => e.status === "fulfilled").map(({ value: e }) => ({
			accounts: e.accounts.map((e) => ({ address: this.toChecksummedAddress(e) })),
			connectorId: e.connector.id
		})) };
	}
	async switchNetwork(e) {
		let { caipNetwork: t } = e, n = this.wagmiConfig.chains.find((e) => e.id.toString() === t.id.toString());
		if (!n) throw Error("connectionControllerClient:switchNetwork - wagmiChain is undefined");
		let { name: r, nativeCurrency: i, rpcUrls: a, blockExplorers: o, id: s } = n, c = t.rpcUrls?.chainDefault?.http?.[0] ?? a.default.http[0] ?? "", l = o?.default.url ?? t.blockExplorers?.default?.url ?? "", u = i ?? t.nativeCurrency, d = {
			chainName: r ?? t.name,
			nativeCurrency: u,
			rpcUrls: [c],
			blockExplorerUrls: [l]
		};
		try {
			await un(this.wagmiConfig, {
				chainId: s,
				addEthereumChainParameter: d
			});
		} catch (e) {
			let t = e?.code === G.ERROR_CODE_UNRECOGNIZED_CHAIN_ID || e?.code === G.ERROR_INVALID_CHAIN_ID || e?.code === G.ERROR_CODE_DEFAULT || e?.data?.originalError?.code === G.ERROR_CODE_UNRECOGNIZED_CHAIN_ID ? await X(this.wagmiConfig)?.[0]?.connector.getProvider().catch(() => void 0) : void 0;
			if (!t) throw e;
			await t.request({
				method: "wallet_addEthereumChain",
				params: [{
					chainId: `0x${s.toString(16)}`,
					...d
				}]
			});
		}
		await super.switchNetwork(e);
	}
	async getCapabilities(e) {
		if (!this.wagmiConfig) throw Error("connectionControllerClient:getCapabilities - wagmiConfig is undefined");
		let t = X(this.wagmiConfig)[0], n = t ? this.getWagmiConnector(t.connector.id) : null;
		if (!n) throw Error("connectionControllerClient:getCapabilities - connector is undefined");
		let r = await n.getProvider();
		if (!r) throw Error("connectionControllerClient:getCapabilities - provider is undefined");
		return await r.request({
			method: "wallet_getCapabilities",
			params: [e]
		});
	}
	async grantPermissions(e) {
		if (!this.wagmiConfig) throw Error("connectionControllerClient:grantPermissions - wagmiConfig is undefined");
		let t = X(this.wagmiConfig)[0], n = t ? this.getWagmiConnector(t.connector.id) : null;
		if (!n) throw Error("connectionControllerClient:grantPermissions - connector is undefined");
		let r = await n.getProvider();
		if (!r) throw Error("connectionControllerClient:grantPermissions - provider is undefined");
		return r.request({
			method: "wallet_grantPermissions",
			params: e
		});
	}
	async revokePermissions(e) {
		if (!this.wagmiConfig) throw Error("connectionControllerClient:revokePermissions - wagmiConfig is undefined");
		let t = X(this.wagmiConfig)[0], n = t ? this.getWagmiConnector(t.connector.id) : null;
		if (!n) throw Error("connectionControllerClient:revokePermissions - connector is undefined");
		let r = await n.getProvider();
		if (!r) throw Error("connectionControllerClient:revokePermissions - provider is undefined");
		return r.request({
			method: "wallet_revokePermissions",
			params: e
		});
	}
	async walletGetAssets(e) {
		if (!this.wagmiConfig) throw Error("connectionControllerClient:walletGetAssets - wagmiConfig is undefined");
		let t = X(this.wagmiConfig)[0], n = t ? this.getWagmiConnector(t.connector.id) : null;
		if (!n) throw Error("connectionControllerClient:walletGetAssets - connector is undefined");
		let r = await n.getProvider();
		if (!r) throw Error("connectionControllerClient:walletGetAssets - provider is undefined");
		return r.request({
			method: "wallet_getAssets",
			params: [e]
		});
	}
	setAuthProvider(e) {
		if (!this.namespace) throw Error("WagmiAdapter:setAuthProvider - namespace is required");
		this.addConnector({
			id: w.CONNECTOR_ID.AUTH,
			type: "AUTH",
			name: w.CONNECTOR_NAMES.AUTH,
			provider: e,
			imageId: l.ConnectorImageIds[w.CONNECTOR_ID.AUTH],
			chain: this.namespace,
			chains: []
		});
	}
	async setUniversalProvider(e) {
		e.on("connect", () => {
			let e = X(this.wagmiConfig), t = this.getWagmiConnector("walletConnect");
			if (t && !e.find((e) => e.connector.id === t.id)) {
				if (D.state.activeChain === "eip155") return;
				sn(this.wagmiConfig, { connectors: [t] });
			}
		});
		let t = Wn({ universalProvider: e });
		return this.configureInternalConnector(t), this.addConnector(new It({
			provider: e,
			caipNetworks: this.getCaipNetworks(),
			namespace: "eip155"
		})), Promise.resolve();
	}
	toChecksummedAddress(e) {
		if (!e) return e;
		try {
			return _e(e.toLowerCase());
		} catch {
			return e;
		}
	}
}, Zn = "7e7f4cf443224aec556a9a21b9b4ca76", Qn = pe([et("/rpc"), et("https://rpc.mainnet.chain.robinhood.com")]), $n = new Xn({
	projectId: Zn,
	networks: [Z],
	transports: { [Z.id]: Qn }
}), $ = $n.wagmiConfig, er = Qt({
	adapters: [$n],
	networks: [Z],
	defaultNetwork: Z,
	projectId: Zn,
	metadata: {
		name: "Glowing Futures Inc.",
		description: "A glowing future for every shareholder",
		url: "https://glowingfutures.xyz",
		icons: ["https://glowingfutures.xyz/apple-touch-icon.png"]
	},
	features: {
		analytics: !1,
		email: !1,
		socials: !1,
		swaps: !1,
		onramp: !1,
		receive: !1,
		send: !1,
		history: !1,
		pay: !1
	},
	themeMode: "dark",
	themeVariables: {
		"--w3m-accent": "#c8ff7a",
		"--w3m-color-mix": "#0c2624",
		"--w3m-color-mix-strength": 30,
		"--w3m-border-radius-master": "1px",
		"--w3m-z-index": 100
	}
}), tr = () => {
	let { address: e, chainId: t } = Y($);
	window.dispatchEvent(new CustomEvent("wallet-change", { detail: {
		address: e || null,
		chainId: t || null
	} }));
};
fn($, { onChange: tr }), window.GFWallet = {
	open: () => er.open(),
	address: () => Y($).address || null,
	async send({ to: e, data: t, value: n, gas: r }) {
		let i = Y($);
		if (!i.address) throw Error("Connect a wallet first.");
		i.chainId !== Z.id && await un($, { chainId: Z.id });
		let a = await cn($, {
			to: e,
			data: t,
			value: n ? BigInt(n) : void 0,
			gas: r ? BigInt(r) : void 0,
			chainId: Z.id
		});
		if ((await dn($, {
			hash: a,
			chainId: Z.id,
			timeout: 18e4
		})).status !== "success") throw Error("The transaction failed on-chain.");
		return a;
	},
	async sign(e) {
		let t = Y($);
		if (!t.address) throw Error("Connect a wallet first.");
		return ln($, {
			message: e,
			account: t.address
		});
	}
}, tr(), window.dispatchEvent(new Event("wallet-ready"));
