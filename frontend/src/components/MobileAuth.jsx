import { useEffect, useState } from 'react'
import {
  biometricEnabledFor,
  biometricSupported,
  enableBiometric,
  forgetMobile,
  getRememberedMobile,
  loginWithBiometric,
  loginWithMpin,
  registerCustomer,
  rememberMobile,
  resetMpin,
  sendOtp,
  verifyOtp,
} from '../api/mobile.js'
import { getAccessToken } from '../api/auth.js'

const maskMobile = (mobile) => `${mobile.slice(0, 2)}XXXXXX${mobile.slice(-2)}`
const digitsOnly = (value, max) => value.replace(/\D/g, '').slice(0, max)

export default function MobileAuth({ onAuthenticated, onUseEmail, notice = '' }) {
  const remembered = getRememberedMobile()
  const [step, setStep] = useState(remembered ? 'login' : 'mobile')
  const [purpose, setPurpose] = useState('register')
  const [mobile, setMobile] = useState(remembered)
  const [otp, setOtp] = useState('')
  const [otpSession, setOtpSession] = useState({ otpToken: '', demoOtp: '' })
  const [verifyToken, setVerifyToken] = useState('')
  const [accounts, setAccounts] = useState([])
  const [name, setName] = useState('')
  const [mpin, setMpin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pendingUser, setPendingUser] = useState(null)
  const [canUseBiometric, setCanUseBiometric] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState(notice)
  const [busy, setBusy] = useState(false)

  const biometricReady = canUseBiometric && biometricEnabledFor(mobile)

  useEffect(() => {
    biometricSupported().then(setCanUseBiometric)
  }, [])

  async function run(action) {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await action()
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  function go(next) {
    setError('')
    setStep(next)
  }

  async function requestOtp(nextPurpose) {
    setPurpose(nextPurpose)
    setOtp('')
    const result = await sendOtp(mobile)
    setOtpSession({ otpToken: result.otpToken, demoOtp: result.demoOtp || '' })
    setStep('otp')
  }

  function finishLogin(user) {
    rememberMobile(user.mobile || mobile)
    setMpin('')
    if (canUseBiometric && !biometricEnabledFor(user.mobile)) {
      setPendingUser(user)
      setStep('biometric')
      return
    }
    onAuthenticated(user)
  }

  async function signInWithMpin(token) {
    try {
      finishLogin(await loginWithMpin({ mobile, mpin, verifyToken: token }))
    } catch (caught) {
      if (caught.code === 'DEVICE_VERIFICATION_REQUIRED') {
        setInfo(caught.message)
        await requestOtp('device')
        return
      }
      setMpin('')
      throw caught
    }
  }

  const submitMobile = (event) => {
    event.preventDefault()
    if (!/^[6-9]\d{9}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number.')
    run(() => requestOtp('register'))
  }

  const submitOtp = (event) => {
    event.preventDefault()
    run(async () => {
      const result = await verifyOtp(mobile, otp, otpSession.otpToken)
      setVerifyToken(result.verifyToken)
      setAccounts(result.accounts)
      if (purpose === 'device') return signInWithMpin(result.verifyToken)
      if (purpose === 'reset') {
        if (!result.registered) throw new Error('No account is registered with this mobile number.')
        setMpin('')
        setConfirm('')
        return setStep('setmpin')
      }
      setStep(result.registered ? 'linked' : 'profile')
    })
  }

  const submitProfile = (event) => {
    event.preventDefault()
    if (name.trim().length < 2) return setError('Enter your full name.')
    if (mpin !== confirm) return setError('The MPINs do not match.')
    run(async () => finishLogin(await registerCustomer({ mobile, verifyToken, name, mpin })))
  }

  const submitReset = (event) => {
    event.preventDefault()
    if (mpin !== confirm) return setError('The MPINs do not match.')
    run(async () => {
      const result = await resetMpin({ mobile, verifyToken, mpin })
      setMpin('')
      setConfirm('')
      setInfo(result.message)
      setStep('login')
    })
  }

  const submitLogin = (event) => {
    event.preventDefault()
    if (mpin.length !== 6) return setError('Enter your 6-digit MPIN.')
    run(() => signInWithMpin())
  }

  const useBiometric = () => run(async () => onAuthenticated(await loginWithBiometric(mobile)))

  const acceptBiometric = () => run(async () => {
    await enableBiometric(getAccessToken(), pendingUser)
    onAuthenticated(pendingUser)
  })

  function switchNumber() {
    forgetMobile()
    setMobile('')
    setMpin('')
    go('mobile')
  }

  const heading = {
    mobile: ['Welcome to Finabank', 'Enter your registered mobile number to get started.'],
    otp: ['Verify your number', `Enter the 6-digit OTP sent to ${mobile && maskMobile(mobile)}.`],
    linked: ['Accounts found', 'We found these accounts linked to your mobile number.'],
    profile: ['Create your profile', 'Set a 6-digit MPIN you will use to sign in.'],
    setmpin: ['Reset MPIN', 'Choose a new 6-digit MPIN.'],
    login: ['Welcome back', `Sign in with your MPIN, ${mobile && maskMobile(mobile)}.`],
    biometric: ['Enable biometric login?', 'Use fingerprint or face unlock on this device for faster sign-in.'],
  }[step]

  return (
    <main className="mp-screen">
      <section className="mp-card" aria-labelledby="mp-title">
        <div className="mp-logo" aria-hidden="true">F</div>
        <h1 id="mp-title">{heading[0]}</h1>
        <p className="mp-sub">{heading[1]}</p>
        {info && <p className="mp-info" role="status">{info}</p>}
        {error && <p className="mp-error" role="alert">{error}</p>}

        {step === 'mobile' && (
          <form onSubmit={submitMobile}>
            <label>Mobile number
              <input inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile number" value={mobile} onChange={(e) => setMobile(digitsOnly(e.target.value, 10))} autoFocus />
            </label>
            <p className="mp-hint">We verify your mobile number and SIM with a one-time password.</p>
            <button className="mp-primary" disabled={busy}>{busy ? 'Sending OTP…' : 'Get OTP'}</button>
            {remembered && <button type="button" className="mp-link" onClick={() => go('login')}>Back to MPIN login</button>}
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={submitOtp}>
            {otpSession.demoOtp && <p className="mp-demo">Demo SMS: your OTP is <strong>{otpSession.demoOtp}</strong></p>}
            <label>One-time password
              <input inputMode="numeric" autoComplete="one-time-code" className="mp-code" value={otp} onChange={(e) => setOtp(digitsOnly(e.target.value, 6))} autoFocus />
            </label>
            <button className="mp-primary" disabled={busy || otp.length !== 6}>{busy ? 'Verifying…' : 'Verify'}</button>
            <button type="button" className="mp-link" disabled={busy} onClick={() => run(() => requestOtp(purpose))}>Resend OTP</button>
            <button type="button" className="mp-link" onClick={() => go(remembered ? 'login' : 'mobile')}>Change number</button>
          </form>
        )}

        {step === 'linked' && (
          <div>
            <ul className="mp-accounts">
              {accounts.map((account) => (
                <li key={account.number}><strong>{account.type}</strong><span>{account.number} • {account.holder}</span></li>
              ))}
            </ul>
            <button className="mp-primary" onClick={() => go('login')}>Continue with MPIN</button>
            <button type="button" className="mp-link" onClick={() => { setPurpose('reset'); go('setmpin') }}>I forgot my MPIN</button>
          </div>
        )}

        {step === 'profile' && (
          <form onSubmit={submitProfile}>
            <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus /></label>
            <label>Create MPIN<input type="password" inputMode="numeric" className="mp-code" value={mpin} onChange={(e) => setMpin(digitsOnly(e.target.value, 6))} autoComplete="new-password" /></label>
            <label>Confirm MPIN<input type="password" inputMode="numeric" className="mp-code" value={confirm} onChange={(e) => setConfirm(digitsOnly(e.target.value, 6))} autoComplete="new-password" /></label>
            <p className="mp-hint">A savings account with demo funds is created for you.</p>
            <button className="mp-primary" disabled={busy || mpin.length !== 6 || confirm.length !== 6}>{busy ? 'Creating…' : 'Register'}</button>
          </form>
        )}

        {step === 'setmpin' && (
          <form onSubmit={submitReset}>
            {!verifyToken && <p className="mp-hint">Verify your mobile number first.</p>}
            <label>New MPIN<input type="password" inputMode="numeric" className="mp-code" value={mpin} onChange={(e) => setMpin(digitsOnly(e.target.value, 6))} autoComplete="new-password" autoFocus /></label>
            <label>Confirm MPIN<input type="password" inputMode="numeric" className="mp-code" value={confirm} onChange={(e) => setConfirm(digitsOnly(e.target.value, 6))} autoComplete="new-password" /></label>
            <button className="mp-primary" disabled={busy || mpin.length !== 6 || confirm.length !== 6 || !verifyToken}>{busy ? 'Saving…' : 'Reset MPIN'}</button>
          </form>
        )}

        {step === 'login' && (
          <form onSubmit={submitLogin}>
            <label>MPIN
              <input type="password" inputMode="numeric" className="mp-code" value={mpin} onChange={(e) => setMpin(digitsOnly(e.target.value, 6))} autoComplete="off" autoFocus />
            </label>
            <button className="mp-primary" disabled={busy || mpin.length !== 6}>{busy ? 'Signing in…' : 'Sign in'}</button>
            {biometricReady && <button type="button" className="mp-secondary" disabled={busy} onClick={useBiometric}>Use biometrics</button>}
            <button type="button" className="mp-link" disabled={busy} onClick={() => run(() => requestOtp('reset').then(() => setPurpose('reset')))}>Forgot MPIN?</button>
            <button type="button" className="mp-link" onClick={switchNumber}>Not you? Use a different number</button>
          </form>
        )}

        {step === 'biometric' && (
          <div>
            <button className="mp-primary" disabled={busy} onClick={acceptBiometric}>{busy ? 'Waiting…' : 'Enable biometrics'}</button>
            <button type="button" className="mp-link" onClick={() => onAuthenticated(pendingUser)}>Maybe later</button>
          </div>
        )}

        {['mobile', 'login'].includes(step) && (
          <button type="button" className="mp-link mp-email" onClick={onUseEmail}>Use email &amp; password instead</button>
        )}
      </section>
    </main>
  )
}
