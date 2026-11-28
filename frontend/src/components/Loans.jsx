import { useEffect, useState } from 'react'
import { createLoan, getLoans } from '../api/banking.js'

const loanTerms = {
  personal: [6, 12, 24, 36, 60],
  home: [60, 120, 180, 240, 360],
  car: [12, 24, 36, 48, 60, 72, 84],
}

const loanLabels = { personal: 'Personal loan', home: 'Home loan', car: 'Car loan' }

export default function Loans() {
  const [loans, setLoans] = useState([])
  const [form, setForm] = useState({ amount: '', purpose: '', termMonths: '12', loanType: 'personal' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    getLoans()
      .then(setLoans)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const loan = await createLoan(form)
      setLoans((current) => [loan, ...current])
      setNotice('Your application has been submitted for review.')
      setForm({ amount: '', purpose: '', termMonths: loanTerms[form.loanType][0], loanType: form.loanType })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">BORROWING</span><h2>Loans</h2><p>Apply for a loan and keep track of your applications.</p></div><span className="page-count">{loans.length} applications</span></div>
      <div className="account-columns loan-columns">
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>Start an application</h3><p>Submit your request for review.</p></div></div>
          <form className="record-form" onSubmit={handleSubmit}>
            <label className="record-field">Loan type<select value={form.loanType} onChange={(event) => { const loanType = event.target.value; setForm({ ...form, loanType, termMonths: String(loanTerms[loanType][0]) }) }}>{Object.entries(loanLabels).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></label>
            <label className="record-field">Requested amount (USD)<input required type="number" min="1" max="1000000" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="5,000" /></label>
            <label className="record-field">Loan term<select value={form.termMonths} onChange={(event) => setForm({ ...form, termMonths: event.target.value })}>{loanTerms[form.loanType].map((term) => <option key={term} value={term}>{term} months</option>)}</select></label>
            <label className="record-field">Purpose<textarea required minLength="3" maxLength="200" rows="3" value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} placeholder="Tell us what the loan is for" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <button className="primary-button" disabled={saving}>{saving ? 'Submitting…' : 'Submit application'}</button>
          </form>
        </section>
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>Your applications</h3><p>Submitted applications and their current status.</p></div></div>
          {loading ? <p className="empty-state">Loading loan applications…</p> : loans.length === 0 ? <p className="empty-state">No loan applications yet.</p> : (
            <div className="saved-list">
              {loans.map((loan) => <article className="loan-row" key={loan.id}>
                <div className="loan-row-main"><span className="loan-icon">↗</span><span className="saved-info"><strong>{loanLabels[loan.loanType] || 'Personal loan'} · ${Number(loan.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong><small>{loan.termMonths} months · {loan.purpose}</small></span></div>
                <span className={`loan-status ${loan.status.toLowerCase().replace(/\s+/g, '-')}`}>{loan.status}</span>
                <small className="loan-date">{new Date(loan.createdAt).toLocaleDateString()}</small>
              </article>)}
            </div>
          )}
        </section>
      </div>
      <p className="data-note">Loan applications are demo records. Submission does not represent credit approval, an offer, or a financial commitment.</p>
    </div>
  )
}
