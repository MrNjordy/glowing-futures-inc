// Wallet connection for glowingfutures.xyz: Reown AppKit (WalletConnect) on Robinhood Chain.
// The page talks to it through window.GFWallet and the "wallet-change" event, so the rest of the site
// stays plain script.
import { createAppKit } from '@reown/appkit'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { getAccount, sendTransaction, signMessage, switchChain, waitForTransactionReceipt, watchAccount } from '@wagmi/core'
import { fallback, http } from 'viem'
import { robinhood } from 'viem/chains'

const PROJECT_ID = '7e7f4cf443224aec556a9a21b9b4ca76'

// Reads go through the site's own RPC proxy first, then the public endpoint.
const transport = fallback([http('/rpc'), http('https://rpc.mainnet.chain.robinhood.com')])

const adapter = new WagmiAdapter({
  projectId: PROJECT_ID,
  networks: [robinhood],
  transports: { [robinhood.id]: transport },
})
const config = adapter.wagmiConfig

const modal = createAppKit({
  adapters: [adapter],
  networks: [robinhood],
  defaultNetwork: robinhood,
  projectId: PROJECT_ID,
  metadata: {
    name: 'Glowing Futures Inc.',
    description: 'A glowing future for every shareholder',
    url: 'https://glowingfutures.xyz',
    icons: ['https://glowingfutures.xyz/apple-touch-icon.png'],
  },
  features: { analytics: false, email: false, socials: false, swaps: false, onramp: false, receive: false, send: false, history: false, pay: false },
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#c8ff7a',
    '--w3m-color-mix': '#0c2624',
    '--w3m-color-mix-strength': 30,
    '--w3m-border-radius-master': '1px',
    '--w3m-z-index': 100,
  },
})

const announce = () => {
  const { address, chainId } = getAccount(config)
  window.dispatchEvent(new CustomEvent('wallet-change', { detail: { address: address || null, chainId: chainId || null } }))
}
watchAccount(config, { onChange: announce })

window.GFWallet = {
  /** Opens the connect modal, or the account view when already connected. */
  open: () => modal.open(),
  address: () => getAccount(config).address || null,
  /** Sends one transaction on Robinhood Chain (optionally with ETH attached or a gas limit) and waits for it. Throws if it fails or is rejected. */
  async send({ to, data, value, gas }) {
    const account = getAccount(config)
    if (!account.address) throw new Error('Connect a wallet first.')
    if (account.chainId !== robinhood.id) await switchChain(config, { chainId: robinhood.id })
    const hash = await sendTransaction(config, { to, data, value: value ? BigInt(value) : undefined, gas: gas ? BigInt(gas) : undefined, chainId: robinhood.id })
    const receipt = await waitForTransactionReceipt(config, { hash, chainId: robinhood.id, timeout: 180_000 })
    if (receipt.status !== 'success') throw new Error('The transaction failed on-chain.')
    return hash
  },
  /** Signs a text. Free: nothing is sent. Throws if it is rejected. */
  async sign(message) {
    const account = getAccount(config)
    if (!account.address) throw new Error('Connect a wallet first.')
    return signMessage(config, { message, account: account.address })
  },
}
announce()
window.dispatchEvent(new Event('wallet-ready'))
