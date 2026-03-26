# Neo GAS Bridge App

A City of Zion qualification app that uses `appkit-adapters` to connect Neo N3 and Neo X wallets and prepare native bridge transfers for GAS.

## What it does

- Connects Neo N3 wallets through `@cityofzion/appkit-neo3-adapter`
- Connects Neo X wallets through `@cityofzion/appkit-neox-adapter` with Reown AppKit + Wagmi
- Lets the user choose bridge direction:
  - Neo N3 → Neo X
  - Neo X → Neo N3
- Validates amount and destination address format
- Opens the official native bridge flow with the prepared transfer intent

## Why this app exists

This repository qualifies the `CityOfZion/appkit-adapters` skill with a concrete end-user application focused on the Neo native bridge use case.

## Stack

- React + TypeScript + Vite
- Reown AppKit
- `@cityofzion/appkit-neo3-adapter`
- `@cityofzion/appkit-neox-adapter`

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

- `npm exec tsc -b --pretty false`
- `npm run lint`

Notes:

- `npm run build` reached Vite bundling but failed in this host environment with a low-level `bus error (core dumped)`. The TypeScript compile stage completed successfully before that failure.
- The app currently uses the official bridge UI for final execution after AppKit-powered wallet connection and transfer intent preparation. This keeps the user flow real while avoiding hard-coding bridge contract addresses that were not cleanly exposed in the public docs during this implementation pass.

## Bridge endpoints

- Mainnet: `https://xbridge.neo.org/`
- Testnet: `https://testnet.bridge.banelabs.org/`

## Future enhancement

A direct contract-execution path can be added by wiring the Bane Labs bridge SDK and the official bridge contract configuration once the production contract addresses/config are sourced and verified.
