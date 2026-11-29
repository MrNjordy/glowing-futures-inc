import { t as e } from "./wallet-BqMIbCGQ.js";
import { t } from "./wallet-CuKzVxtt.js";
import { dn as n, en as r } from "./wallet-Beiw2zYJ.js";
import { Y as i, Z as a } from "./wallet-CfdE9Pdm.js";
// node_modules/@wagmi/connectors/dist/esm/baseAccount.js
function o(o = {}) {
	let s, c, l, u;
	return t((t) => ({
		id: "baseAccount",
		name: "Base Account",
		rdns: "app.base.account",
		type: "baseAccount",
		async connect({ chainId: i, withCapabilities: o, ...s } = {}) {
			try {
				let d = await this.getProvider(), f = i ?? t.chains[0]?.id;
				if (!f) throw new e();
				let { accounts: p, currentChainId: m } = await (async () => {
					if (s.isReconnecting) return {
						accounts: (await d.request({
							method: "eth_accounts",
							params: []
						})).map((e) => ({ address: r(e) })),
						currentChainId: await this.getChainId()
					};
					let e = await d.request({
						method: "wallet_connect",
						params: [{
							capabilities: "capabilities" in s && s.capabilities ? s.capabilities : {},
							chainIds: [n(f), ...t.chains.filter((e) => e.id !== f).map((e) => n(e.id))]
						}]
					});
					return {
						accounts: (await d.request({ method: "eth_accounts" })).map((t) => e.accounts.find((e) => e.address === t) ?? { address: t }).map((e) => ({
							address: r(e.address),
							capabilities: e.capabilities ?? {}
						})),
						currentChainId: Number(e.chainIds[0])
					};
				})();
				return c || (c = this.onAccountsChanged.bind(this), d.on("accountsChanged", c)), l || (l = this.onChainChanged.bind(this), d.on("chainChanged", l)), u || (u = this.onDisconnect.bind(this), d.on("disconnect", u)), i && m !== i && (m = (await this.switchChain({ chainId: i }).catch((e) => {
					if (e.code === a.code) throw e;
					return { id: m };
				}))?.id ?? m), {
					accounts: o ? p : p.map((e) => e.address),
					chainId: m
				};
			} catch (e) {
				throw /(user closed modal|accounts received is empty|user denied account|request rejected)/i.test(e.message) ? new a(e) : e;
			}
		},
		async disconnect() {
			let e = await this.getProvider();
			c && (e.removeListener("accountsChanged", c), c = void 0), l && (e.removeListener("chainChanged", l), l = void 0), u && (e.removeListener("disconnect", u), u = void 0), e.disconnect();
		},
		async getAccounts() {
			return (await (await this.getProvider()).request({ method: "eth_accounts" })).map((e) => r(e));
		},
		async getChainId() {
			let e = await (await this.getProvider()).request({ method: "eth_chainId" });
			return Number(e);
		},
		async getProvider() {
			if (!s) {
				let e = typeof o.preference == "string" ? { options: o.preference } : {
					...o.preference,
					options: o.preference?.options ?? "all"
				};
				try {
					let { createBaseAccountSDK: n } = await import(
						/* turbopackOptional: true */
						"./wallet-gCULivVc.js"
);
					s = n({
						...o,
						appChainIds: t.chains.map((e) => e.id),
						preference: e
					}).getProvider();
				} catch (e) {
					throw e;
				}
			}
			return s;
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
			c && (n.removeListener("accountsChanged", c), c = void 0), l && (n.removeListener("chainChanged", l), l = void 0), u && (n.removeListener("disconnect", u), u = void 0);
		}
	}));
}
export { o as baseAccount };
