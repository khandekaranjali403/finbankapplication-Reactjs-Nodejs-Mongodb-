import { useEffect, useState } from 'react'
import { createBeneficiary, deleteBeneficiary, getBeneficiaries, updateBeneficiary } from '../api/banking.js'

const emptyForm = { name: '', nickname: '', bankName: '' }

export default function Beneficiaries() {
  const [beneficiaries, setBeneficiaries] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    getBeneficiaries()
      .then(setBeneficiaries)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const record = editingId
        ? await updateBeneficiary(editingId, form)
        : await createBeneficiary(form)
      setBeneficiaries((current) => editingId
        ? current.map((beneficiary) => beneficiary.id === record.id ? record : beneficiary)
        : [record, ...current])
      setNotice(editingId ? 'Beneficiary updated.' : 'Beneficiary added.')
      resetForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  function startEditing(beneficiary) {
    setEditingId(beneficiary.id)
    setForm({ name: beneficiary.name, nickname: beneficiary.nickname || '', bankName: beneficiary.bankName })
    setError('')
    setNotice('')
  }

  async function removeBeneficiary(beneficiary) {
    if (!window.confirm(`Remove ${beneficiary.name} from your beneficiaries?`)) return
    setError('')
    setNotice('')
    try {
      await deleteBeneficiary(beneficiary.id)
      setBeneficiaries((current) => current.filter((item) => item.id !== beneficiary.id))
      if (editingId === beneficiary.id) resetForm()
      setNotice('Beneficiary removed.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">PAYMENTS</span><h2>Beneficiaries</h2><p>Keep the people and accounts you pay in one place.</p></div><span className="page-count">{beneficiaries.length} saved</span></div>
      <div className="account-columns">
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>{editingId ? 'Edit beneficiary' : 'Add a beneficiary'}</h3><p>Save a recipient for future transfers.</p></div></div>
          <form className="record-form" onSubmit={handleSubmit}>
            <label className="record-field">Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Recipient name" /></label>
            <label className="record-field">Bank name<input required minLength="2" maxLength="80" value={form.bankName} onChange={(event) => setForm({ ...form, bankName: event.target.value })} placeholder="e.g. Finabank" /></label>
            <label className="record-field">Nickname <span className="field-optional">Optional</span><input maxLength="50" value={form.nickname} onChange={(event) => setForm({ ...form, nickname: event.target.value })} placeholder="e.g. Rent" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <div className="record-actions"><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add beneficiary'}</button>{editingId && <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button>}</div>
          </form>
        </section>
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>Saved beneficiaries</h3><p>Your recipient list is private to your account.</p></div></div>
          {loading ? <p className="empty-state">Loading beneficiaries…</p> : beneficiaries.length === 0 ? <p className="empty-state">No beneficiaries yet. Add one using the form.</p> : (
            <div className="saved-list">
              {beneficiaries.map((beneficiary) => <article className="saved-row" key={beneficiary.id}>
                <span className="saved-avatar">{beneficiary.name.slice(0, 1).toUpperCase()}</span>
                <span className="saved-info"><strong>{beneficiary.nickname || beneficiary.name}</strong><small>{beneficiary.name}{beneficiary.nickname ? ` · ${beneficiary.bankName}` : ` · ${beneficiary.bankName}`}</small></span>
                <span className="saved-actions"><button type="button" onClick={() => startEditing(beneficiary)}>Edit</button><button type="button" onClick={() => removeBeneficiary(beneficiary)} aria-label={`Remove ${beneficiary.name}`}>Remove</button></span>
              </article>)}
            </div>
          )}
        </section>
      </div>
      <p className="data-note">This demo stores recipient names and bank labels only; it does not store account or routing numbers or process transfers.</p>
    </div>
  )
}
