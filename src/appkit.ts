import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import {
  Neo3Adapter,
  Neo3Constants,
  neo3MainnetNetwork,
  neo3TestnetNetwork,
} from '@cityofzion/appkit-neo3-adapter'
import {
  neoXMainnetNetwork,
  neoXTestnetNetwork,
} from '@cityofzion/appkit-neox-adapter'

const projectId = import.meta.env.VITE_REOWN_PROJECT_ID || 'demo-project-id'

export const appkitNetworks = [
  neo3MainnetNetwork,
  neo3TestnetNetwork,
  neoXMainnetNetwork,
  neoXTestnetNetwork,
] as const

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks: [neoXMainnetNetwork, neoXTestnetNetwork],
})
export const neo3Adapter = new Neo3Adapter()

export const appkitMetadata = {
  name: 'Neo GAS Bridge App',
  description: 'Bridge GAS between Neo N3 and Neo X with AppKit-powered wallet connections.',
  url: 'https://github.com/CityOfZion/neo-gas-bridge-app',
  icons: ['https://avatars.githubusercontent.com/u/1646276?s=200&v=4'],
}

export const appkit = createAppKit({
  projectId,
  adapters: [wagmiAdapter, neo3Adapter],
  networks: [...appkitNetworks],
  metadata: appkitMetadata,
  universalProviderConfigOverride: Neo3Constants.OVERRIDES,
  features: {
    analytics: false,
  },
})
