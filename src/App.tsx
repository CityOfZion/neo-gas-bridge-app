import { useMemo, useState } from 'react'
import {
  useAppKit,
  useAppKitAccount,
  useAppKitNetwork,
  useAppKitProvider,
} from '@reown/appkit/react'
import type { Neo3Provider } from '@cityofzion/appkit-neo3-adapter'
import { readContract, switchChain, writeContract } from '@wagmi/core'
import './App.css'
import { wagmiAdapter } from './appkit'
import {
  BRIDGE_URLS,
  getBridgeUrl,
  getDestinationLabel,
  getN3BridgeContract,
  getNeoXChainId,
  getSourceLabel,
  NEOX_NATIVE_BRIDGE_ABI,
  NETWORKS,
  parseGasAmountForN3,
  parseGasAmountForNeoX,
  type BridgeDirection,
  type BridgeEnvironment,
  validateAmount,
  validateDestination,
} from './bridge'

type NeoInvokeResult = {
  txid?: string
  transactionId?: string
}

function App() {
  const appKit = useAppKit()
  const { address, isConnected, caipAddress } = useAppKitAccount()
  const { chainId } = useAppKitNetwork()
  // @ts-expect-error AppKit types do not yet include neo3 namespace.
  const { walletProvider: neo3Provider } = useAppKitProvider<Neo3Provider>('neo3')

  const [direction, setDirection] = useState<BridgeDirection>('n3-to-neox')
  const [amount, setAmount] = useState('')
  const [destinationAddress, setDestinationAddress] = useState('')
  const [environment, setEnvironment] = useState<BridgeEnvironment>('mainnet')
  const [status, setStatus] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const sourceLabel = getSourceLabel(direction)
  const destinationLabel = getDestinationLabel(direction)

  const amountError = validateAmount(amount)
  const destinationError = validateDestination(direction, destinationAddress)
  const formError = amountError || destinationError

  const bridgeUrl = useMemo(
    () => getBridgeUrl({ direction, amount, destinationAddress, environment }),
    [amount, destinationAddress, direction, environment],
  )

  async function openNamespace(namespace: 'eip155' | 'neo3') {
    if (namespace === 'neo3') {
      // @ts-expect-error AppKit types do not yet include neo3 namespace.
      await appKit.open({ namespace: 'neo3' })
      return
    }

    await appKit.open({ namespace })
  }

  async function handleInspectNeo3Wallet() {
    if (!neo3Provider) {
      setStatus('Connect a Neo N3 wallet first to inspect Neo3 wallet capabilities.')
      return
    }

    try {
      const walletInfo = await neo3Provider.getWalletInfo()
      setStatus(`Neo N3 wallet connected. Ledger mode: ${walletInfo.isLedger ? 'yes' : 'no'}.`)
    } catch (error) {
      setStatus(`Unable to inspect Neo N3 wallet: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  async function handleExecuteBridge() {
    if (formError) {
      setStatus(formError)
      return
    }

    setIsSubmitting(true)
    setStatus(`Preparing ${sourceLabel} → ${destinationLabel} bridge transaction...`)

    try {
      if (direction === 'n3-to-neox') {
        await executeNeo3Deposit()
      } else {
        await executeNeoXWithdrawal()
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function executeNeo3Deposit() {
    if (!neo3Provider || !address) {
      throw new Error('Connect a Neo N3 wallet before sending a Neo N3 → Neo X bridge transaction.')
    }

    const amountInteger = parseGasAmountForN3(amount)
    const bridgeContract = getN3BridgeContract(environment)

    const feeQuote = await neo3Provider.calculateFee({
      signers: [{ scopes: 'CalledByEntry' }],
      invocations: [
        {
          scriptHash: bridgeContract,
          operation: 'depositNative',
          args: [
            { type: 'Address', value: address },
            { type: 'String', value: destinationAddress.trim() },
            { type: 'Integer', value: amountInteger.toString() },
            { type: 'Integer', value: '0' },
          ],
        },
      ],
    })

    const maxFee = String(feeQuote?.networkFee ?? feeQuote?.networkfee ?? 0)

    const result = (await neo3Provider.invokeFunction({
      signers: [{ scopes: 'CalledByEntry' }],
      invocations: [
        {
          scriptHash: bridgeContract,
          operation: 'depositNative',
          args: [
            { type: 'Address', value: address },
            { type: 'String', value: destinationAddress.trim() },
            { type: 'Integer', value: amountInteger.toString() },
            { type: 'Integer', value: maxFee },
          ],
        },
      ],
    })) as NeoInvokeResult

    const txid = result.txid ?? result.transactionId ?? 'submitted'
    setStatus(
      `Submitted Neo N3 bridge deposit. Transaction: ${txid}. The relayer should mint the bridged GAS on Neo X after confirmation.`,
    )
  }

  async function executeNeoXWithdrawal() {
    const expectedChainId = getNeoXChainId(environment)
    const config = wagmiAdapter.wagmiConfig

    if (!address) {
      throw new Error('Connect a Neo X wallet before sending a Neo X → Neo N3 bridge transaction.')
    }

    if (chainId !== expectedChainId) {
      await switchChain(config, { chainId: expectedChainId })
    }

    const nativeBridge = (await readContract(config, {
      abi: NEOX_NATIVE_BRIDGE_ABI,
      address: NETWORKS.neox.bridgeContract,
      functionName: 'nativeBridge',
    })) as readonly [boolean, unknown, unknown, { fee: bigint; minAmount: bigint; maxAmount: bigint; maxDeposits: bigint }]

    const bridgePaused = await readContract(config, {
      abi: NEOX_NATIVE_BRIDGE_ABI,
      address: NETWORKS.neox.bridgeContract,
      functionName: 'bridgePaused',
    })

    const withdrawalsPaused = await readContract(config, {
      abi: NEOX_NATIVE_BRIDGE_ABI,
      address: NETWORKS.neox.bridgeContract,
      functionName: 'withdrawalsPaused',
    })

    if (bridgePaused || withdrawalsPaused || nativeBridge[0]) {
      throw new Error('Neo X bridge withdrawals are currently paused.')
    }

    const amountWei = parseGasAmountForNeoX(amount)
    const configData = nativeBridge[3]

    if (amountWei < configData.minAmount) {
      throw new Error(`Amount is below the current Neo X bridge minimum of ${configData.minAmount.toString()} wei.`)
    }

    if (configData.maxAmount > 0n && amountWei > configData.maxAmount) {
      throw new Error(`Amount exceeds the current Neo X bridge maximum of ${configData.maxAmount.toString()} wei.`)
    }

    const hash = await writeContract(config, {
      abi: NEOX_NATIVE_BRIDGE_ABI,
      address: NETWORKS.neox.bridgeContract,
      functionName: 'withdrawNative',
      args: [destinationAddress.trim() as `0x${string}`, configData.fee],
      value: amountWei + configData.fee,
      chainId: expectedChainId,
      account: address as `0x${string}`,
    })

    setStatus(
      `Submitted Neo X bridge withdrawal. Transaction: ${hash}. The relayer should release the bridged GAS to ${destinationAddress.trim()} on Neo N3 after confirmation.`,
    )
  }

  function handleLaunchBridge() {
    if (formError) {
      setStatus(formError)
      return
    }

    window.open(bridgeUrl, '_blank', 'noopener,noreferrer')
    setStatus(
      `Opened the official bridge for ${sourceLabel} → ${destinationLabel}. Use this fallback if direct in-app execution is unavailable in your wallet.`,
    )
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div>
          <p className="eyebrow">City of Zion · Skill qualification app</p>
          <h1>Neo GAS Bridge App</h1>
          <p className="hero-copy">
            Connect Neo N3 and Neo X wallets with AppKit, send bridge transactions directly from
            this app, and fall back to the official bridge UI when a wallet does not support the
            required transaction flow.
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" onClick={() => openNamespace('neo3')}>
            Connect Neo N3 wallet
          </button>
          <button type="button" onClick={() => openNamespace('eip155')} className="secondary">
            Connect Neo X wallet
          </button>
          <button type="button" onClick={handleInspectNeo3Wallet} className="ghost">
            Inspect Neo3 wallet
          </button>
        </div>
      </section>

      <section className="grid">
        <article className="panel">
          <h2>Wallet session</h2>
          <dl className="facts">
            <div>
              <dt>Connected</dt>
              <dd>{isConnected ? 'Yes' : 'No'}</dd>
            </div>
            <div>
              <dt>Active address</dt>
              <dd>{address ?? 'Not connected'}</dd>
            </div>
            <div>
              <dt>CAIP address</dt>
              <dd>{caipAddress ?? 'Unavailable'}</dd>
            </div>
            <div>
              <dt>Active chain</dt>
              <dd>{chainId ? String(chainId) : 'Not selected'}</dd>
            </div>
            <div>
              <dt>Neo3 provider</dt>
              <dd>{neo3Provider ? 'Ready' : 'Not connected'}</dd>
            </div>
            <div>
              <dt>Official bridge</dt>
              <dd>{BRIDGE_URLS[environment]}</dd>
            </div>
          </dl>
        </article>

        <article className="panel">
          <h2>Transfer intent</h2>
          <label>
            Direction
            <select value={direction} onChange={(event) => setDirection(event.target.value as BridgeDirection)}>
              <option value="n3-to-neox">Neo N3 → Neo X</option>
              <option value="neox-to-n3">Neo X → Neo N3</option>
            </select>
          </label>

          <label>
            Environment
            <select
              value={environment}
              onChange={(event) => setEnvironment(event.target.value as BridgeEnvironment)}
            >
              <option value="mainnet">Mainnet</option>
              <option value="testnet">Testnet</option>
            </select>
          </label>

          <label>
            Amount (GAS)
            <input
              type="number"
              min="0"
              step="0.00000001"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.1"
            />
          </label>

          <label>
            {destinationLabel} destination address
            <input
              type="text"
              value={destinationAddress}
              onChange={(event) => setDestinationAddress(event.target.value)}
              placeholder={direction === 'n3-to-neox' ? '0x...' : 'Neo N3 address'}
            />
          </label>

          {formError ? <p className="error">{formError}</p> : null}

          <button type="button" onClick={handleExecuteBridge} disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : `Send ${sourceLabel} transaction`}
          </button>

          <button type="button" onClick={handleLaunchBridge} className="secondary" disabled={isSubmitting}>
            Open official bridge fallback
          </button>

          <p className="hint">
            Neo N3 → Neo X uses the Neo bridge contract&apos;s <code>depositNative</code> call via the
            AppKit Neo3 provider. Neo X → Neo N3 uses the Neo X native bridge contract&apos;s
            <code>withdrawNative</code> call via the AppKit Wagmi session.
          </p>
        </article>
      </section>

      <section className="panel">
        <h2>Execution notes</h2>
        <ul className="notes">
          <li>Use a Neo N3 wallet for deposits from Neo N3 to Neo X.</li>
          <li>Use an EVM wallet on Neo X for withdrawals from Neo X back to Neo N3.</li>
          <li>Keep enough GAS for transaction fees on the source chain.</li>
          <li>Bridge completion still depends on the official relayer/finalization path after your source-chain transaction is confirmed.</li>
        </ul>
        <p className="status">{status || 'No action taken yet.'}</p>
      </section>
    </main>
  )
}

export default App
