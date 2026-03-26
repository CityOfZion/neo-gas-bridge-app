import { useMemo, useState } from 'react'
import {
  useAppKit,
  useAppKitAccount,
  useAppKitNetwork,
  useAppKitProvider,
} from '@reown/appkit/react'
import type { Neo3Provider } from '@cityofzion/appkit-neo3-adapter'
import './App.css'
import {
  getBridgeUrl,
  getDestinationLabel,
  getSourceLabel,
  type BridgeDirection,
  validateAmount,
  validateDestination,
} from './bridge'

function App() {
  const appKit = useAppKit()
  const { address, isConnected, caipAddress } = useAppKitAccount()
  const { chainId } = useAppKitNetwork()
  // @ts-expect-error AppKit types do not yet include neo3 namespace.
  const { walletProvider: neo3Provider } = useAppKitProvider<Neo3Provider>('neo3')

  const [direction, setDirection] = useState<BridgeDirection>('n3-to-neox')
  const [amount, setAmount] = useState('')
  const [destinationAddress, setDestinationAddress] = useState('')
  const [environment, setEnvironment] = useState<'mainnet' | 'testnet'>('mainnet')
  const [status, setStatus] = useState<string>('')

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

  function handleLaunchBridge() {
    if (formError) {
      setStatus(formError)
      return
    }

    window.open(bridgeUrl, '_blank', 'noopener,noreferrer')
    setStatus(
      `Opened the official bridge for ${sourceLabel} → ${destinationLabel}. Complete the wallet confirmations there using the same connected accounts.`,
    )
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div>
          <p className="eyebrow">City of Zion · Skill qualification app</p>
          <h1>Neo GAS Bridge App</h1>
          <p className="hero-copy">
            Connect Neo N3 and Neo X wallets with AppKit, prepare a bridge transfer intent,
            and continue into the official native bridge flow with the correct direction and
            destination details.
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
              onChange={(event) => setEnvironment(event.target.value as 'mainnet' | 'testnet')}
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

          <button type="button" onClick={handleLaunchBridge}>
            Continue to official bridge
          </button>

          <p className="hint">
            This app qualifies the AppKit adapters by handling wallet connectivity and bridge
            intent preparation. The final bridge execution is completed on the official bridge UI.
          </p>
        </article>
      </section>

      <section className="panel">
        <h2>Execution notes</h2>
        <ul className="notes">
          <li>Use a Neo N3 wallet for deposits from Neo N3 to Neo X.</li>
          <li>Use an EVM wallet on Neo X for withdrawals from Neo X back to Neo N3.</li>
          <li>Keep enough GAS for transaction fees on the source chain.</li>
          <li>Transfers typically complete in 1–2 minutes depending on network conditions.</li>
        </ul>
        <p className="status">{status || 'No action taken yet.'}</p>
      </section>
    </main>
  )
}

export default App
