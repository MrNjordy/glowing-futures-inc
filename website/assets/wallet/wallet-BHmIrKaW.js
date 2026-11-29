import { H as e, nt as t, r as n, v as r } from "./wallet-DcVXOIC8.js";
import { t as i } from "./wallet-6mm4SGYb.js";
// node_modules/@reown/appkit-utils/dist/esm/src/HelpersUtil.js
var a = {
	getCaipTokens(e) {
		if (!e) return;
		let t = {};
		return Object.entries(e).forEach(([e, n]) => {
			t[`${i.EIP155}:${e}`] = n;
		}), t;
	},
	isLowerCaseMatch(e, t) {
		return e?.toLowerCase() === t?.toLowerCase();
	},
	getActiveNamespaceConnectedToAuth() {
		let e = n.state.activeChain;
		return t.AUTH_CONNECTOR_SUPPORTED_CHAINS.find((n) => r.getConnectorId(n) === t.CONNECTOR_ID.AUTH && n === e);
	},
	withRetry({ conditionFn: e, intervalMs: t, maxRetries: n }) {
		let r = 0;
		return new Promise((i) => {
			async function a() {
				return r += 1, await e() ? i(!0) : r >= n ? i(!1) : (setTimeout(a, t), null);
			}
			a();
		});
	},
	userChainIdToChainNamespace(e) {
		if (typeof e == "number") return t.CHAIN.EVM;
		let [n] = e.split(":");
		return n;
	},
	getOtherAuthNamespaces(e) {
		return e ? t.AUTH_CONNECTOR_SUPPORTED_CHAINS.filter((t) => t !== e) : [];
	},
	getConnectorStorageInfo(t, n) {
		let r = e.getConnections()[n] ?? [];
		return {
			hasDisconnected: e.isConnectorDisconnected(t, n),
			hasConnected: r.some((e) => a.isLowerCaseMatch(e.connectorId, t))
		};
	}
};
export { a as t };
