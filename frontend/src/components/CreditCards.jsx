import { useEffect, useState } from 'react'
import { applyForCreditCard, getCreditCards } from '../api/banking.js'

const cardOptions = {
  debit: [
    { type: 'Physical', title: 'Finabank Debit', description: 'Request a physical debit card for everyday purchases.', color: 'everyday-card' },
    { type: 'Virtual', title: 'Virtual Debit', description: 'Request a virtual debit card for online purchases.', color: 'rewards-card' },
  ],
  credit: [
    { type: 'Everyday', title: 'Everyday Credit', description: 'Apply for a straightforward card for everyday purchases.', color: 'everyday-card' },
    { type: 'Rewards', title: 'Rewards Credit', description: 'Apply for a demo rewards card for eligible purchases.', color: 'rewards-card' },
  ],
}

export default function CreditCards() {
  const [applications, setApplications] = useState([])
  const [activeKind, setActiveKind] = useState('debit')
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    getCreditCards()
      .then(setApplications)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleApply(cardType) {
    setApplying(cardType)
    setError('')
    setNotice('')
    try {
      const application = await applyForCreditCard({ cardKind: activeKind, cardType })
      setApplications((current) => [application, ...current])
      setNotice(`Your ${activeKind} card application was submitted.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setApplying('')
    }
  }

  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">CARDS</span><h2>Debit and credit cards</h2><p>Choose a card type, review the demo options, and apply.</p></div><span className="page-count">{applications.length} applications</span></div>
      <div className="card-kind-tabs" role="tablist" aria-label="Card type">
        <button type="button" role="tab" aria-selected={activeKind === 'debit'} className={activeKind === 'debit' ? 'selected' : ''} onClick={() => { setActiveKind('debit'); setNotice(''); setError('') }}>Debit cards</button>
        <button type="button" role="tab" aria-selected={activeKind === 'credit'} className={activeKind === 'credit' ? 'selected' : ''} onClick={() => { setActiveKind('credit'); setNotice(''); setError('') }}>Credit cards</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}
      <div className="credit-card-options">
        {cardOptions[activeKind].map((card) => <section className={`panel credit-card-option ${card.color}`} key={`${activeKind}-${card.type}`}>
          <div className="credit-card-art"><span>FINABANK</span><span className="card-chip" /><strong>{card.title}</strong><small>{activeKind.toUpperCase()} · DEMO CARD</small></div>
          <div className="credit-card-copy"><div><h3>{card.title}</h3><p>{card.description}</p></div><button type="button" className="primary-button" disabled={Boolean(applying)} onClick={() => handleApply(card.type)}>{applying === card.type ? 'Submitting…' : 'Apply now'}</button></div>
        </section>)}
      </div>
      <section className="panel account-panel">
        <div className="panel-heading"><div><h3>Application status</h3><p>Track debit and credit card applications for your account.</p></div></div>
        {loading ? <p className="empty-state">Loading applications…</p> : applications.length === 0 ? <p className="empty-state">No card applications yet.</p> : <div className="saved-list">
          {applications.map((application) => {
            const kind = application.cardKind || 'credit'
            return <article className="saved-row" key={application.id}>
              <span className="saved-avatar">{kind === 'debit' ? 'D' : 'C'}</span><span className="saved-info"><strong>{kind === 'debit' ? 'Debit' : 'Credit'} · {application.cardType}</strong><small>Submitted {new Date(application.createdAt).toLocaleDateString()}</small></span><span className="loan-status">{application.status}</span>
            </article>
          })}
        </div>}
      </section>
      <p className="data-note">Applications are demo records. No credit check, card issuance, credit approval, or financial offer is made.</p>
    </div>
  )
}
