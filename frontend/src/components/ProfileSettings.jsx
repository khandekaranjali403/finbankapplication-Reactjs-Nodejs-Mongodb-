import { useEffect, useState } from 'react'
import { getProfile, updateProfile } from '../api/banking.js'

export default function ProfileSettings({ onProfileUpdated }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    getProfile()
      .then(setForm)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const profile = await updateProfile(form)
      setForm(profile)
      onProfileUpdated(profile)
      setNotice('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="account-page"><p className="empty-state">Loading profile…</p></div>

  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">YOUR ACCOUNT</span><h2>Profile</h2><p>Manage the personal details connected to your account.</p></div></div>
      <section className="panel account-panel profile-panel">
        <div className="profile-summary"><span className="profile-large-avatar">{form.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><h3>{form.name}</h3><p>{form.email}</p></div></div>
        <form className="record-form profile-form" onSubmit={handleSubmit}>
          <div className="profile-fields">
            <label className="record-field">Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label className="record-field">Email address<input type="email" value={form.email} readOnly aria-describedby="email-help" /><small id="email-help">Contact support to change your sign-in email.</small></label>
            <label className="record-field">Phone number<input maxLength="32" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Optional" /></label>
            <label className="record-field">Address<input maxLength="200" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Optional" /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status">{notice}</p>}
          <button className="primary-button profile-save" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
        </form>
      </section>
    </div>
  )
}
