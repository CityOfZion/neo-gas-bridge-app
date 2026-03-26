import { isAddress, parseEther } from 'viem'

export type BridgeDirection = 'n3-to-neox' | 'neox-to-n3'
export type BridgeEnvironment = 'mainnet' | 'testnet'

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
    mainnetBridgeContract: '0xbb19cfc864b73159277e1fd39694b3fd5fc613d2',
    testnetBridgeContract: '0x2ba94444d43c9a084a5660982a9f95f43f07422e',
  },
  neox: {
    mainnetChainId: 47763,
    testnetChainId: 12227332,
    mainnetRpc: 'https://mainnet-1.rpc.banelabs.org',
    testnetRpc: 'https://neoxt4seed1.ngd.network',
    decimals: 18,
    bridgeContract: '0x1212000000000000000000000000000000000004',
  },
} as const

export const NEOX_NATIVE_BRIDGE_ABI = [
  {
    inputs: [
      { internalType: 'uint256', name: '_nonce', type: 'uint256' },
    ],
    name: 'claimNative',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_to', type: 'address' },
      { internalType: 'uint256', name: '_maxFee', type: 'uint256' },
    ],
    name: 'withdrawNative',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'bridgePaused',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'withdrawalsPaused',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'nativeBridge',
    outputs: [
      { internalType: 'bool', name: 'paused', type: 'bool' },
      {
        components: [
          { internalType: 'uint256', name: 'nonce', type: 'uint256' },
          { internalType: 'bytes32', name: 'root', type: 'bytes32' },
        ],
        internalType: 'struct StorageTypes.State',
        name: 'depositState',
        type: 'tuple',
      },
      {
        components: [
          { internalType: 'uint256', name: 'nonce', type: 'uint256' },
          { internalType: 'bytes32', name: 'root', type: 'bytes32' },
        ],
        internalType: 'struct StorageTypes.State',
        name: 'withdrawalState',
        type: 'tuple',
      },
      {
        components: [
          { internalType: 'uint256', name: 'fee', type: 'uint256' },
          { internalType: 'uint256', name: 'minAmount', type: 'uint256' },
          { internalType: 'uint256', name: 'maxAmount', type: 'uint256' },
          { internalType: 'uint256', name: 'maxDeposits', type: 'uint256' },
        ],
        internalType: 'struct StorageTypes.NativeBridgeConfig',
        name: 'config',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const

export type BridgeIntent = {
  direction: BridgeDirection
  amount: string
  destinationAddress: string
  environment: BridgeEnvironment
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

export function getN3BridgeContract(environment: BridgeEnvironment) {
  return environment === 'mainnet'
    ? NETWORKS.n3.mainnetBridgeContract
    : NETWORKS.n3.testnetBridgeContract
}

export function getN3Rpc(environment: BridgeEnvironment) {
  return environment === 'mainnet' ? NETWORKS.n3.mainnetRpc : NETWORKS.n3.testnetRpc
}

export function getNeoXChainId(environment: BridgeEnvironment) {
  return environment === 'mainnet' ? NETWORKS.neox.mainnetChainId : NETWORKS.neox.testnetChainId
}

export function parseGasAmountForN3(amount: string) {
  const parsed = Number(amount)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error('Amount must be greater than zero.')
  }

  return Math.round(parsed * 10 ** NETWORKS.n3.decimals)
}

export function parseGasAmountForNeoX(amount: string) {
  return parseEther(amount)
}

export function neoAddressToScriptHashHex(address: string) {
  const value = address.trim()
  if (!/^[A-Za-z0-9]{34,40}$/.test(value)) {
    throw new Error('Neo N3 destination should look like a valid Neo address.')
  }

  return value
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
    if (!isAddress(value)) {
      return 'Neo X destination must be a valid EVM address.'
    }
    return null
  }

  if (!/^[A-Za-z0-9]{34,40}$/.test(value)) {
    return 'Neo N3 destination should look like a valid Neo address.'
  }

  return null
}
