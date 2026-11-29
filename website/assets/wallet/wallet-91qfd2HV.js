import { t as e } from "./wallet-BqMIbCGQ.js";
import { t } from "./wallet-CuKzVxtt.js";
import { dn as n, en as r } from "./wallet-Beiw2zYJ.js";
import { Y as i, Z as a } from "./wallet-CfdE9Pdm.js";
// node_modules/@wagmi/connectors/dist/esm/coinbaseWallet.js
o.type = "coinbaseWallet";
function o(s = {}) {
	let c, l, u, d;
	return t((t) => ({
		id: "coinbaseWalletSDK",
		name: "Coinbase Wallet",
		rdns: "com.coinbase.wallet",
		type: o.type,
		async connect({ chainId: e, withCapabilities: t, ...n } = {}) {
			try {
				let i = await this.getProvider(), o = (await i.request({
					method: "eth_requestAccounts",
					params: "instantOnboarding" in n && n.instantOnboarding ? [{ onboarding: "instant" }] : []
				})).map((e) => r(e));
				l || (l = this.onAccountsChanged.bind(this), i.on("accountsChanged", l)), u || (u = this.onChainChanged.bind(this), i.on("chainChanged", u)), d || (d = this.onDisconnect.bind(this), i.on("disconnect", d));
				let s = await this.getChainId();
				return e && s !== e && (s = (await this.switchChain({ chainId: e }).catch((e) => {
					if (e.code === a.code) throw e;
					return { id: s };
				}))?.id ?? s), {
					accounts: t ? o.map((e) => ({
						address: e,
						capabilities: {}
					})) : o,
					chainId: s
				};
			} catch (e) {
				throw /(user closed modal|accounts received is empty|user denied account|request rejected)/i.test(e.message) ? new a(e) : e;
			}
		},
		async disconnect() {
			let e = await this.getProvider();
			l && (e.removeListener("accountsChanged", l), l = void 0), u && (e.removeListener("chainChanged", u), u = void 0), d && (e.removeListener("disconnect", d), d = void 0), e.disconnect(), e.close?.();
		},
		async getAccounts() {
			return (await (await this.getProvider()).request({ method: "eth_accounts" })).map((e) => r(e));
		},
		async getChainId() {
			let e = await (await this.getProvider()).request({ method: "eth_chainId" });
			return Number(e);
		},
		async getProvider() {
			if (!c) try {
				let { createCoinbaseWalletSDK: e } = await import(
					/* turbopackOptional: true */
					"./wallet-C5rADqhi.js"
);
				c = e({
					...s,
					appChainIds: t.chains.map((e) => e.id),
					preference: {
						options: "all",
						...s.preference ?? {}
					}
				}).getProvider();
			} catch (e) {
				throw e;
			}
			return c;
		},
		async isAuthorized() {
			try {
				return !!(await this.getAccounts()).length;
			} catch {
				return !1;
			}
		},
		async switchChain({ addEthereumChainParameter: r, chainId: o }) {
			let s = t.chains.find((e) => e.id === o);
			if (!s) throw new i(new e());
			let c = await this.getProvider();
			try {
				return await c.request({
					method: "wallet_switchEthereumChain",
					params: [{ chainId: n(s.id) }]
				}), s;
			} catch (e) {
				if (e.code === 4902) try {
					let e;
					e = r?.blockExplorerUrls ? r.blockExplorerUrls : s.blockExplorers?.default.url ? [s.blockExplorers?.default.url] : [];
					let t;
					t = r?.rpcUrls?.length ? r.rpcUrls : [s.rpcUrls.default?.http[0] ?? ""];
					let i = {
						blockExplorerUrls: e,
						chainId: n(o),
						chainName: r?.chainName ?? s.name,
						iconUrls: r?.iconUrls,
						nativeCurrency: r?.nativeCurrency ?? s.nativeCurrency,
						rpcUrls: t
					};
					return await c.request({
						method: "wallet_addEthereumChain",
						params: [i]
					}), s;
				} catch (e) {
					throw new a(e);
				}
				throw new i(e);
			}
		},
		onAccountsChanged(e) {
			e.length === 0 ? this.onDisconnect() : t.emitter.emit("change", { accounts: e.map((e) => r(e)) });
		},
		onChainChanged(e) {
			let n = Number(e);
			t.emitter.emit("change", { chainId: n });
		},
		async onDisconnect(e) {
			t.emitter.emit("disconnect");
			let n = await this.getProvider();
			l && (n.removeListener("accountsChanged", l), l = void 0), u && (n.removeListener("chainChanged", u), u = void 0), d && (n.removeListener("disconnect", d), d = void 0);
		}
	}));
}
export { o as coinbaseWallet };
