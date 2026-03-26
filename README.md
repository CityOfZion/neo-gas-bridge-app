# Neo GAS Bridge App

A City of Zion qualification app that uses `appkit-adapters` to connect Neo N3 and Neo X wallets and send native bridge transfers for GAS.

## What it does

- Connects Neo N3 wallets through `@cityofzion/appkit-neo3-adapter`
- Connects Neo X wallets through `@cityofzion/appkit-neox-adapter` with Reown AppKit + Wagmi
- Lets the user choose bridge direction:
  - Neo N3 → Neo X
  - Neo X → Neo N3
- Validates amount and destination address format
- Sends bridge transactions directly from the app:
  - Neo N3 → Neo X via the Neo bridge contract `depositNative`
  - Neo X → Neo N3 via the Neo X bridge contract `withdrawNative`
- Keeps the official bridge UI as a fallback path

## Why this app exists

This repository qualifies the `CityOfZion/appkit-adapters` skill with a concrete end-user application focused on the Neo native bridge use case.

## Stack

- React + TypeScript + Vite
- Reown AppKit
- `@cityofzion/appkit-neo3-adapter`
- `@cityofzion/appkit-neox-adapter`
- official/public bridge contract configuration recovered from Bane Labs repos and the production bridge frontend source map

## Local development

```bash
npm install
npm run dev
```

Optional environment variable:

```bash
VITE_REOWN_PROJECT_ID=your_reown_project_id
```

If no project ID is supplied, the app falls back to a demo placeholder value for local development.

## Verification

Completed locally:

- `npx tsc -b --pretty false`
- `npm run lint`

Notes:

- `npm run build` still reaches Vite bundling and then fails in this host environment with a low-level `bus error (core dumped)`. TypeScript and lint both pass.
- Bridge completion still depends on the official bridge relayer/finalization path after the user submits the source-chain transaction.
- The Neo N3 path uses the AppKit Neo3 provider's wallet-backed `calculateFee` and `invokeFunction` methods.
- The Neo X path uses the AppKit Wagmi session to read bridge config and submit `withdrawNative`.

## Contract configuration used

### Neo N3 bridge contracts
Source: `bane-labs/bridge-neo-contracts`

- Mainnet NeoXBridge: `0xbb19cfc864b73159277e1fd39694b3fd5fc613d2`
- Testnet NeoXBridge: `0x2ba94444d43c9a084a5660982a9f95f43f07422e`

### Neo X bridge contracts
Source: `bane-labs/bridge-evm-contracts`

- TokenBridge / native bridge proxy: `0x1212000000000000000000000000000000000004`
- BridgeManagement: `0x1212000000000000000000000000000000000005`
- MessageBridge: `0x1212000000000000000000000000000000000009`
- ExecutionManager: `0x85776439bbE26A3B6F91baB0fb8Ef3fDc769f385`

## Bridge endpoints

- Mainnet: `https://xbridge.neo.org/`
- Testnet: `https://testnet.bridge.banelabs.org/`

## What still remains

This app now sends the user-side source-chain transaction directly, but a few things are still outstanding before calling it production-grade:

- end-to-end live transaction validation on both directions with funded wallets
- stronger Neo N3 address validation than the current shape-based check
- transaction receipt polling and richer bridge status tracking
- clearer handling for wallets that expose different Neo3 provider response shapes
- stable build verification in an environment that does not crash during Vite bundling
