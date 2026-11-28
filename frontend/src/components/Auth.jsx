import { useState } from 'react'
import { requestPasswordReset, resetPassword, signIn, signUp } from '../api/auth.js'

function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? ' brand-compact' : ''}`} href="#" aria-label="Finabank home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M6 22.5 13.5 15l4.25 4.25L26 11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 11H26v6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>fina<span className="brand-light">bank</span></span>
    </a>
  )
}

function AuthAside() {
  return (
    <aside className="auth-aside">
      <Brand />
      <div className="aside-copy">
        <span className="eyebrow"><span className="eyebrow-dot" /> BANKING, MADE HUMAN</span>
        <h1>Your money.<br />Your momentum.</h1>
        <p>A clearer view of your money starts here. Make confident moves with banking that keeps up with you.</p>
        <div className="aside-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-card">
            <div className="art-card-top"><span className="art-chip" /><span className="art-wifi">⌁</span></div>
            <div className="art-number">•••• &nbsp;•••• &nbsp;•••• &nbsp;4829</div>
            <div className="art-card-bottom"><span>FINABANK</span><span>VISA</span></div>
          </div>
          <span className="art-spark spark-one">✳</span>
          <span className="art-spark spark-two">✦</span>
          <div className="art-balance"><span className="balance-icon">↗</span><span><small>MONTHLY SAVINGS</small><strong>+$1,240.00</strong></span></div>
        </div>
      </div>
      <div className="aside-footer"><span>© 2025 Finabank</span><span>Banking for what’s next.</span></div>
    </aside>
  )
}

function TextField({ label, type = 'text', placeholder, autoComplete, value, onChange, minLength }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="input-wrap">
        {label === 'Email address' && <svg className="field-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.5" y="4" width="15" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.5" /><path d="m3.5 5.5 6.5 5 6.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>}
        {label === 'Full name' && <svg className="field-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.5" /><path d="M3.5 17c.4-3 2.8-4.5 6.5-4.5s6.1 1.5 6.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>}
        <input
          type={isPassword && visible ? 'text' : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          required
          minLength={minLength}
        />
        {isPassword && (
          <button className="show-password" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'}>
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </span>
    </label>
  )
}

function AuthForm({ mode, onModeChange, onAuthenticated, resetToken }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const isSignUp = mode === 'signup'
  const isReset = mode === 'reset'
  const isCompletingReset = isReset && Boolean(resetToken)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      if (isCompletingReset) {
        if (password !== confirmPassword) throw new Error('Your passwords do not match.')
        const result = await resetPassword(resetToken, password)
        setSuccess(result.message)
        window.history.replaceState(null, '', window.location.pathname)
      } else if (isReset) {
        const result = await requestPasswordReset(email)
        setSuccess(result.message)
      } else {
        const user = isSignUp
          ? await signUp(name, email, password)
          : await signIn(email, password)
        onAuthenticated(user)
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const title = isSignUp ? 'Create your account' : isCompletingReset ? 'Choose a new password' : isReset ? 'Reset your password' : 'Welcome back'
  const subtitle = isSignUp
    ? 'A better banking experience is one step away.'
    : isCompletingReset
      ? 'Choose a new password to secure your account.'
      : isReset
        ? 'Enter the email linked to your account and we’ll send you reset instructions.'
        : 'Enter your details to access your account.'

  return (
    <section className="auth-panel">
      <div className="mobile-brand"><Brand compact /></div>
      <div className="auth-form-container">
        <div className="auth-heading">
          <span className="form-kicker">{isSignUp ? 'GET STARTED' : isReset ? 'ACCOUNT RECOVERY' : 'YOUR FINANCES, IN FOCUS'}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {success ? (
          <div className="reset-success" role="status">
            <span className="success-check">✓</span>
            <strong>{isCompletingReset ? 'Password updated' : 'Check your inbox'}</strong>
            <p>{success}</p>
            <button type="button" className="text-button" onClick={() => onModeChange('signin')}>Back to sign in</button>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignUp && <TextField label="Full name" placeholder="e.g. Alex Morgan" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />}
            {(!isCompletingReset) && (
              <TextField
                label="Email address"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            )}
            {(!isReset || isCompletingReset) && <TextField label="Password" type="password" placeholder={isCompletingReset ? 'At least 8 characters' : isSignUp ? 'At least 8 characters' : 'Enter your password'} autoComplete={isSignUp || isCompletingReset ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} />}
            {isCompletingReset && <TextField label="Confirm password" type="password" placeholder="Enter your new password again" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} />}
            {isSignUp && <p className="password-note">Use at least 8 characters for a stronger password.</p>}
            {!isSignUp && !isReset && (
              <div className="form-options">
                <label className="checkbox-label"><input type="checkbox" /> <span>Remember me</span></label>
                <button type="button" className="text-button" onClick={() => onModeChange('reset')}>Forgot password?</button>
              </div>
            )}
            {isSignUp && <label className="checkbox-label terms-check"><input type="checkbox" required /> <span>I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</span></label>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Please wait…' : isSignUp ? 'Create account' : isCompletingReset ? 'Update password' : isReset ? 'Send reset link' : 'Sign in'} {!loading && <span aria-hidden="true">→</span>}</button>
            {isReset && !resetToken && <button className="back-button" type="button" onClick={() => onModeChange('signin')}>← Back to sign in</button>}
          </form>
        )}
        {!isReset && !success && (
          <p className="switch-mode">
            {isSignUp ? 'Already have an account?' : 'New to Finabank?'}
            <button type="button" className="text-button" onClick={() => onModeChange(isSignUp ? 'signin' : 'signup')}>
              {isSignUp ? ' Sign in' : ' Create an account'}
            </button>
          </p>
        )}
        <div className="secure-note"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3" /><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg> Your information is protected with bank-level security.</div>
      </div>
    </section>
  )
}

export default function Auth({ onAuthenticated }) {
  const resetToken = new URLSearchParams(window.location.search).get('resetToken')
  const [mode, setMode] = useState(resetToken ? 'reset' : 'signin')

  function changeMode(nextMode) {
    if (nextMode === 'signin' && resetToken) {
      window.history.replaceState(null, '', window.location.pathname)
    }
    setMode(nextMode)
  }

  return (
    <main className="auth-page">
      <AuthAside />
      <AuthForm mode={mode} onModeChange={changeMode} onAuthenticated={onAuthenticated} resetToken={resetToken} />
    </main>
  )
}
