import { useEffect, useState } from 'react'
import { createAccount, deleteAccount, getAccounts, updateAccount } from '../api/banking.js'

export default function Accounts() {
  const [accounts, setAccounts] = useState([])
  const [accountType, setAccountType] = useState('current')
  const [nickname, setNickname] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [createdNumber, setCreatedNumber] = useState('')

  useEffect(() => {
    getAccounts()
      .then(setAccounts)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    setCreatedNumber('')
    try {
      if (editingId) {
        const account = await updateAccount(editingId, { accountType, nickname })
        setAccounts((current) => current.map((item) => item.id === account.id ? account : item))
        setNotice('Account details updated.')
      } else {
        const account = await createAccount({ accountType, nickname })
        setAccounts((current) => [account, ...current])
        setCreatedNumber(account.accountNumber)
        setNotice('Your account was created.')
      }
      setEditingId(null)
      setAccountType('current')
      setNickname('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  function startEditing(account) {
    setEditingId(account.id)
    setAccountType(account.accountType)
    setNickname(account.nickname || '')
    setError('')
    setNotice('')
    setCreatedNumber('')
  }

  function cancelEditing() {
    setEditingId(null)
    setAccountType('current')
    setNickname('')
    setError('')
  }

  async function closeAccount(account) {
    const accountName = account.nickname || `${account.accountType} account`
    if (!window.confirm(`Permanently close ${accountName}? This removes the demo account record.`)) return
    setError('')
    setNotice('')
    try {
      await deleteAccount(account.id)
      setAccounts((current) => current.filter((item) => item.id !== account.id))
      if (editingId === account.id) cancelEditing()
      setNotice('Account closed.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">YOUR BANKING</span><h2>Accounts</h2><p>Create and manage demo current or savings accounts.</p></div><span className="page-count">{accounts.length} accounts</span></div>
      <div className="account-columns">
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>{editingId ? 'Edit account' : 'Open an account'}</h3><p>{editingId ? 'Update the account type or nickname.' : 'Your account number is generated securely by the API.'}</p></div></div>
          <form className="record-form" onSubmit={handleSubmit}>
            <label className="record-field">Account type<select value={accountType} onChange={(event) => setAccountType(event.target.value)}><option value="current">Current account</option><option value="savings">Savings account</option></select></label>
            <label className="record-field">Nickname <span className="field-optional">Optional</span><input maxLength="50" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="e.g. Everyday spending" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {createdNumber && <div className="account-created" role="status"><strong>Account created</strong><span>Account number: {createdNumber}</span><small>Save this number somewhere secure.</small></div>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <div className="record-actions"><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create account'}</button>{editingId && <button className="secondary-button" type="button" onClick={cancelEditing}>Cancel</button>}</div>
          </form>
        </section>
        <section className="panel account-panel">
          <div className="panel-heading"><div><h3>Your accounts</h3><p>Account numbers are masked after creation.</p></div></div>
          {loading ? <p className="empty-state">Loading accounts…</p> : accounts.length === 0 ? <p className="empty-state">You have no accounts yet.</p> : <div className="saved-list">
            {accounts.map((account) => <article className="saved-row" key={account.id}>
              <span className="saved-avatar">{account.accountType === 'savings' ? '$' : 'C'}</span>
              <span className="saved-info"><strong>{account.nickname || (account.accountType === 'savings' ? 'Savings account' : 'Current account')}</strong><small>{account.accountType === 'savings' ? 'Savings' : 'Current'} · ••••••{account.accountNumber.slice(-4)}</small></span>
              <span className="account-controls"><button type="button" onClick={() => startEditing(account)}>Edit</button><button type="button" onClick={() => closeAccount(account)}>Close</button></span>
            </article>)}
          </div>}
        </section>
      </div>
      <p className="data-note">This demo generates account identifiers only. It does not open a real deposit account, hold funds, or provide banking services.</p>
    </div>
  )
}
