export type BridgeDirection = 'n3-to-neox' | 'neox-to-n3'

export const BRIDGE_URLS = {
  mainnet: 'https://xbridge.neo.org/',
  testnet: 'https://testnet.bridge.banelabs.org/',
} as const

export const NETWORKS = {
  n3: {
    mainnetRpc: 'https://mainnet1.neo.coz.io:443',
    testnetRpc: 'https://testnet1.neo.coz.io:443',
    gasHash: '0xd2a4cff31913016155e38e474a2c06d08be276cf',
    decimals: 8,
  },
  neox: {
    mainnetChainId: 47763,
    testnetChainId: 12227332,
    mainnetRpc: 'https://mainnet-1.rpc.banelabs.org',
    testnetRpc: 'https://neoxt4seed1.ngd.network',
    decimals: 18,
  },
} as const

export type BridgeIntent = {
  direction: BridgeDirection
  amount: string
  destinationAddress: string
  environment: 'mainnet' | 'testnet'
}

export function getSourceLabel(direction: BridgeDirection) {
  return direction === 'n3-to-neox' ? 'Neo N3' : 'Neo X'
}

export function getDestinationLabel(direction: BridgeDirection) {
  return direction === 'n3-to-neox' ? 'Neo X' : 'Neo N3'
}

export function getBridgeUrl(intent: BridgeIntent) {
  const base = BRIDGE_URLS[intent.environment]
  const url = new URL(base)
  url.searchParams.set('direction', intent.direction)
  url.searchParams.set('amount', intent.amount)
  url.searchParams.set('destination', intent.destinationAddress)
  return url.toString()
}

export function validateAmount(amount: string) {
  if (!amount.trim()) return 'Enter an amount.'
  const parsed = Number(amount)
  if (!Number.isFinite(parsed) || parsed <= 0) return 'Amount must be greater than zero.'
  return null
}

export function validateDestination(direction: BridgeDirection, address: string) {
  const value = address.trim()
  if (!value) return 'Enter a destination address.'

  if (direction === 'n3-to-neox') {
    if (!/^0x[a-fA-F0-9]{40}$/.test(value)) {
      return 'Neo X destination must be a 0x-prefixed EVM address.'
    }
    return null
  }

  if (!/^[A-Za-z0-9]{34,40}$/.test(value)) {
    return 'Neo N3 destination should look like a valid Neo address.'
  }

  return null
}
