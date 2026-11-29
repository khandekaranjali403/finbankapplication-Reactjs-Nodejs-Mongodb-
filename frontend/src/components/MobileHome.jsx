import { useState } from 'react'

const quickActions = [
  { label: 'Accounts', target: 'Accounts', glyph: '▣' },
  { label: 'Send money', target: 'Pay', glyph: '⇄' },
  { label: 'Scan & pay', glyph: '▦' },
  { label: 'Cards', target: 'Cards', glyph: '▤' },
  { label: 'Loans', target: 'Loans', glyph: '％' },
  { label: 'Recharge', glyph: '☏' },
  { label: 'Profile', target: 'Profile', glyph: '☺' },
  { label: 'Settings', target: 'Settings', glyph: '⚙' },
]

const notifications = [
  { title: 'Welcome to Finabank', text: 'Your MPIN is active. Keep it private.' },
  { title: 'Security tip', text: 'Finabank never asks for your MPIN or OTP.' },
  { title: 'Offer', text: 'Pre-approved personal loan is available.' },
]

const products = [
  { label: 'Credit card', main: 'Outstanding $1,240.00', sub: 'Limit $5,000.00', target: 'Cards' },
  { label: 'Fixed deposit', main: '$10,000.00', sub: '6.8% p.a. • matures Mar 2027', target: 'Accounts' },
  { label: 'Loan', main: 'EMI $320.00', sub: 'Next due in 12 days', target: 'Loans' },
]

const formatMoney = (cents) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const offers = [
  { title: 'Personal loan', text: 'Apply in a few taps and track your request.', target: 'Loans', tone: 'offer-orange' },
  { title: 'Credit card', text: 'Compare card options and submit an application.', target: 'Cards', tone: 'offer-purple' },
  { title: 'New account', text: 'Open a current or savings account instantly.', target: 'Accounts', tone: 'offer-teal' },
]

export function MobileHeader({ user, onNavigate }) {
  const [bellOpen, setBellOpen] = useState(false)
  const firstName = user.name.trim().split(/\s+/)[0]
  const initials = user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  return (
    <header className="m-header">
      <button className="m-avatar" onClick={() => onNavigate('Profile')} aria-label="Open profile">{initials}</button>
      <div className="m-greeting"><small>Welcome back</small><strong>Hello, {firstName}</strong></div>
      <button className="m-bell" aria-label="Notifications" aria-expanded={bellOpen} onClick={() => setBellOpen((open) => !open)}>🔔<i className="m-bell-dot" /></button>
      {bellOpen && (
        <div className="m-notifications" role="region" aria-label="Notifications">
          {notifications.map((item) => (
            <p key={item.title}><strong>{item.title}</strong><span>{item.text}</span></p>
          ))}
        </div>
      )}
    </header>
  )
}

export function MobileNav({ active, onNavigate, onSignOut }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const tabs = [
    { label: 'Home', target: 'Overview', glyph: '⌂' },
    { label: 'Accounts', target: 'Accounts', glyph: '▣' },
    { label: 'Pay', target: 'Pay', glyph: '⇄', primary: true },
    { label: 'Cards', target: 'Cards', glyph: '▤' },
  ]
  const moreActive = ['Loans', 'Profile', 'Settings'].includes(active)

  function go(target) {
    setMoreOpen(false)
    onNavigate(target)
  }

  return (
    <>
      {moreOpen && (
        <div className="m-sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="m-sheet" role="dialog" aria-label="More options" onClick={(event) => event.stopPropagation()}>
            <span className="m-sheet-handle" />
            <button onClick={() => go('Loans')}>％ Loans</button>
            <button onClick={() => go('Profile')}>☺ Profile</button>
            <button onClick={() => go('Settings')}>⚙ Settings</button>
            <button className="m-sheet-danger" onClick={() => { setMoreOpen(false); onSignOut() }}>⎋ Sign out</button>
          </div>
        </div>
      )}
      <nav className="m-tabbar" aria-label="Mobile navigation">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            className={`m-tab${active === tab.target ? ' active' : ''}${tab.primary ? ' primary' : ''}`}
            onClick={() => go(tab.target)}
            aria-current={active === tab.target ? 'page' : undefined}
          >
            <span aria-hidden="true">{tab.glyph}</span>{tab.label}
          </button>
        ))}
        <button className={`m-tab${moreActive || moreOpen ? ' active' : ''}`} onClick={() => setMoreOpen((open) => !open)} aria-expanded={moreOpen}>
          <span aria-hidden="true">≡</span>More
        </button>
      </nav>
    </>
  )
}

export default function MobileHome({ user, transactions, onNavigate }) {
  const [balanceVisible, setBalanceVisible] = useState(false)
  const [notice, setNotice] = useState('')

  function handleAction(action) {
    if (action.target) {
      onNavigate(action.target)
      return
    }
    setNotice(`${action.label} is coming soon to Finabank.`)
  }

  return (
    <div className="m-home">
      <MobileHeader user={user} onNavigate={onNavigate} />

      <section className="m-account-card" aria-label="Account summary">
        <div className="m-account-top"><span>Savings account</span><span>{user.accountNumber ? `XXXXXXXX${user.accountNumber.slice(-4)}` : '•••• 4829'}</span></div>
        <div className="m-balance-label">Available balance</div>
        <div className="m-balance">{balanceVisible ? (typeof user.balance === 'number' ? formatMoney(user.balance) : '$24,562.80') : '$ ••••••'}</div>
        <button className="m-balance-toggle" onClick={() => setBalanceVisible((visible) => !visible)} aria-pressed={balanceVisible}>
          {balanceVisible ? 'Hide balance' : 'Tap to view balance'}
        </button>
        <small className="m-sample-note">Demo funds for demonstration only.</small>
      </section>

      <section aria-label="Cards, deposits and loans">
        <h2 className="m-section-title">Your products</h2>
        <div className="m-products">
          {products.map((product) => (
            <button key={product.label} className="m-product" onClick={() => onNavigate(product.target)}>
              <small>{product.label}</small><strong>{product.main}</strong><span>{product.sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Quick actions">
        <h2 className="m-section-title">Quick actions</h2>
        <div className="m-actions">
          {quickActions.map((action) => (
            <button key={action.label} className="m-action" onClick={() => handleAction(action)}>
              <span className="m-action-icon" aria-hidden="true">{action.glyph}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
        {notice && <p className="m-notice" role="status">{notice}</p>}
      </section>

      <section aria-label="Offers">
        <h2 className="m-section-title">Explore</h2>
        <div className="m-offers">
          {offers.map((offer) => (
            <article key={offer.title} className={`m-offer ${offer.tone}`}>
              <strong>{offer.title}</strong>
              <p>{offer.text}</p>
              <button onClick={() => onNavigate(offer.target)}>Get started →</button>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Recent transactions">
        <div className="m-section-row">
          <h2 className="m-section-title">Recent transactions</h2>
          <button className="m-link" onClick={() => onNavigate('Accounts')}>View all</button>
        </div>
        <div className="m-transactions">
          {transactions.map((transaction) => (
            <div className="m-transaction" key={transaction.name}>
              <span className={`transaction-icon ${transaction.tone}`}>{transaction.icon}</span>
              <span className="m-transaction-info"><strong>{transaction.name}</strong><small>{transaction.category}</small></span>
              <strong className={transaction.incoming ? 'm-in' : 'm-out'}>{transaction.amount}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
