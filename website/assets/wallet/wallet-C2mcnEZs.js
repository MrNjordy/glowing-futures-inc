import { o as e } from "./wallet-Dio7Ijwn.js";
import { t } from "./wallet-CuKzVxtt.js";
import { t as n } from "./wallet-Do4xd2b1.js";
import { en as r, t as i } from "./wallet-Beiw2zYJ.js";
// node_modules/@wagmi/connectors/dist/esm/safe.js
a.type = "safe";
function a(o = {}) {
	let { shimDisconnect: s = !1 } = o, c, l;
	return t((t) => ({
		id: "safe",
		name: "Safe",
		type: a.type,
		async connect({ withCapabilities: e } = {}) {
			let r = await this.getProvider();
			if (!r) throw new n();
			let i = await this.getAccounts(), a = await this.getChainId();
			return l || (l = this.onDisconnect.bind(this), r.on("disconnect", l)), s && await t.storage?.removeItem("safe.disconnected"), {
				accounts: e ? i.map((e) => ({
					address: e,
					capabilities: {}
				})) : i,
				chainId: a
			};
		},
		async disconnect() {
			let e = await this.getProvider();
			if (!e) throw new n();
			l && (e.removeListener("disconnect", l), l = void 0), s && await t.storage?.setItem("safe.disconnected", !0);
		},
		async getAccounts() {
			let e = await this.getProvider();
			if (!e) throw new n();
			return (await e.request({ method: "eth_accounts" })).map(r);
		},
		async getProvider() {
			if (typeof window < "u" && window?.parent !== window) {
				if (!c) try {
					let { default: t } = await import(
						/* turbopackOptional: true */
						"./wallet-D3OKMGxQ.js"
), n = new t(o), r = await i(() => n.safe.getInfo(), { timeout: o.unstable_getInfoTimeout ?? 10 });
					if (!r) throw Error("Could not load Safe information");
					let a = await import(
						/* turbopackOptional: true */
						"./wallet-DDrnEuCu.js"
).then((t) => /* @__PURE__ */ e(t.default, 1));
					c = new (typeof a.SafeAppProvider != "function" && typeof a.default.SafeAppProvider == "function" ? a.default.SafeAppProvider : a.SafeAppProvider)(r, n);
				} catch (e) {
					throw e;
				}
				return c;
			}
		},
		async getChainId() {
			let e = await this.getProvider();
			if (!e) throw new n();
			return Number(e.chainId);
		},
		async isAuthorized() {
			try {
				return s && await t.storage?.getItem("safe.disconnected") ? !1 : !!(await this.getAccounts()).length;
			} catch {
				return !1;
			}
		},
		onAccountsChanged() {},
		onChainChanged() {},
		onDisconnect() {
			t.emitter.emit("disconnect");
		}
	}));
}
export { a as safe };
