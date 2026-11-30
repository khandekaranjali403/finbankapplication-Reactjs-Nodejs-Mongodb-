import { useEffect, useState } from 'react'
import { getUpiProfile, getUpiTransactions, lookupUpi, payUpi } from '../api/upi.js'

const formatMoney = (cents) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function Pay({ onBalanceChange }) {
  const [profile, setProfile] = useState(null)
  const [history, setHistory] = useState([])
  const [payee, setPayee] = useState(null)
  const [upiId, setUpiId] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [mpin, setMpin] = useState('')
  const [step, setStep] = useState('payee')
  const [receipt, setReceipt] = useState(null)
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getUpiProfile(), getUpiTransactions()])
      .then(([nextProfile, nextHistory]) => {
        if (cancelled) return
        setProfile(nextProfile)
        setHistory(nextHistory)
        onBalanceChange?.(nextProfile.balance)
      })
      .catch((caught) => {
        if (!cancelled) setLoadError(caught.message)
      })
    return () => { cancelled = true }
  }, [onBalanceChange, reloadKey])

  async function run(action) {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  const findPayee = (event) => {
    event.preventDefault()
    const entered = upiId.trim().toLowerCase()
    const recipient = /^[6-9]\d{9}$/.test(entered) ? `${entered}@finabank` : entered
    run(async () => {
      const found = await lookupUpi(recipient)
      if (found.upiId === profile?.upiId) throw new Error('You cannot send money to yourself.')
      setPayee(found)
      setStep('amount')
    })
  }

  const reviewPayment = (event) => {
    event.preventDefault()
    const value = Number(amount)
    if (!/^\d+(?:\.\d{1,2})?$/.test(amount) || !Number.isFinite(value) || value < 0.01 || value > 100000) {
      return setError('Enter an amount from $0.01 to $100,000, with at most two decimal places.')
    }
    if (profile && Math.round(value * 100) > profile.balance) return setError('Amount is more than your available balance.')
    setError('')
    setStep('confirm')
  }

  const confirmPayment = (event) => {
    event.preventDefault()
    run(async () => {
      try {
        const result = await payUpi({ payeeUpiId: payee.upiId, amount: Number(amount), note, idempotencyKey, mpin })
        setReceipt(result.transaction)
        onBalanceChange?.(result.balance)
        setStep('receipt')
        setReloadKey((key) => key + 1)
      } finally {
        setMpin('')
      }
    })
  }

  function reset() {
    setPayee(null)
    setUpiId('')
    setAmount('')
    setNote('')
    setReceipt(null)
    setError('')
    setIdempotencyKey(crypto.randomUUID())
    setStep('payee')
  }

  if (loadError) return <p className="form-error" role="alert">{loadError}</p>

  return (
    <section className="pay-page">
      <div className="pay-me">
        <small>Your UPI ID</small>
        <strong>{profile?.upiId || '…'}</strong>
        <span>Balance {profile ? formatMoney(profile.balance) : '…'} · demo funds</span>
      </div>

      <div className="pay-card">
        {error && <p className="form-error" role="alert">{error}</p>}

        {step === 'payee' && (
          <form onSubmit={findPayee}>
            <h2>Send money</h2>
            <label>Recipient mobile number or Finabank UPI ID
              <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="e.g. 9876543210@finabank" autoComplete="off" aria-describedby="payee-help" />
            </label>
            <p className="pay-sub" id="payee-help">Enter another registered Finabank user's mobile number or UPI ID. The example is not a real recipient.</p>
            <button className="primary-button" disabled={busy || !upiId.trim()}>{busy ? 'Checking…' : 'Verify payee'}</button>
          </form>
        )}

        {step === 'amount' && (
          <form onSubmit={reviewPayment}>
            <h2>Paying {payee.name}</h2>
            <p className="pay-sub">{payee.upiId}</p>
            <label>Amount ($)
              <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0.00" autoFocus />
            </label>
            <label>Note (optional)
              <input value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button className="primary-button">Review</button>
            <button type="button" className="text-button" onClick={reset}>Cancel</button>
          </form>
        )}

        {step === 'confirm' && (
          <form onSubmit={confirmPayment}>
            <h2>Confirm payment</h2>
            <p className="pay-sub">{formatMoney(Math.round(Number(amount) * 100))} to {payee.name} ({payee.upiId})</p>
            <label>Enter your Finabank login MPIN to authorise
              <input type="password" inputMode="numeric" maxLength={6} value={mpin} onChange={(e) => setMpin(e.target.value.replace(/\D/g, ''))} autoComplete="off" autoFocus />
            </label>
            <button className="primary-button" disabled={busy || mpin.length !== 6}>{busy ? 'Processing…' : 'Pay now'}</button>
            <button type="button" className="text-button" onClick={() => setStep('amount')}>Back</button>
          </form>
        )}

        {step === 'receipt' && receipt && (
          <div className="pay-receipt">
            <h2>✓ Payment successful</h2>
            <p><strong>{formatMoney(receipt.amount)}</strong> sent to {receipt.counterparty}</p>
            <p className="pay-sub">Ref {receipt.reference} · {new Date(receipt.createdAt).toLocaleString()}</p>
            <button className="primary-button" onClick={reset}>Done</button>
          </div>
        )}
        <p className="pay-sub">Simulated UPI between Finabank users using demo funds. No real money moves and no real UPI PIN is collected.</p>
      </div>

      <div className="pay-card">
        <h2>Recent payments</h2>
        {history.length === 0 && <p className="pay-sub">No payments yet.</p>}
        <ul className="pay-history">
          {history.map((item) => (
            <li key={item.id}>
              <span><strong>{item.counterparty}</strong><small>{item.counterpartyUpiId} · {new Date(item.createdAt).toLocaleDateString()}</small></span>
              <strong className={item.direction === 'sent' ? 'm-out' : 'm-in'}>{item.direction === 'sent' ? '-' : '+'}{formatMoney(item.amount)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
