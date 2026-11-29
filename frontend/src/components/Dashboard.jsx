import { useCallback, useEffect, useState } from 'react'
import { updateSettings } from '../api/banking.js'
import Pay from './Pay.jsx'
import Beneficiaries from './Beneficiaries.jsx'
import Accounts from './Accounts.jsx'
import CreditCards from './CreditCards.jsx'
import Loans from './Loans.jsx'
import ProfileSettings from './ProfileSettings.jsx'
import OverviewSummary from './OverviewSummary.jsx'
import MobileHome, { MobileNav } from './MobileHome.jsx'

const transactions = [
  { name: 'Whole Foods Market', category: 'Groceries · Today, 10:42 AM', amount: '-$84.26', icon: 'W', tone: 'green' },
  { name: 'Monthly salary', category: 'Income · Today, 8:15 AM', amount: '+$4,850.00', icon: '↙', tone: 'blue', incoming: true },
  { name: 'Spotify Premium', category: 'Entertainment · Yesterday', amount: '-$10.99', icon: '♫', tone: 'pink' },
  { name: 'Uber ride', category: 'Transport · Yesterday', amount: '-$18.40', icon: 'U', tone: 'dark' },
]

function Icon({ name }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>,
    transfer: <><path d="M7 7h13m0 0-4-4m4 4-4 4M17 17H4m0 0 4 4m-4-4 4-4" /></>,
    chart: <><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    loan: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18m-13 5h4" /></>,
    person: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.4.8l-.2 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.5-.8l-1.3.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-1.7L8 12.5l1.2-2.1 1.3.5a8 8 0 0 1 1.5-.8l.3-1.5h2.4l.2 1.5a8 8 0 0 1 1.4.8l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1 0 1.6Z" transform="translate(-2 -1)" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
  }
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Sidebar({ active, onNavigate, onSignOut, user }) {
  const links = [['Overview', 'grid'], ['Accounts', 'card'], ['Pay', 'people'], ['Beneficiaries', 'people'], ['Cards', 'loan'], ['Loans', 'loan']]
  return (
    <aside className="dashboard-sidebar">
      <a className="brand dashboard-brand" href="#" aria-label="Finabank home">
        <span className="brand-mark"><svg viewBox="0 0 32 32" fill="none"><path d="M6 22.5 13.5 15l4.25 4.25L26 11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M19.5 11H26v6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        <span>fina<span className="brand-light">bank</span></span>
      </a>
      <div className="nav-label">MENU</div>
      <nav className="side-nav" aria-label="Main navigation">
        {links.map(([label, icon]) => <button key={label} className={`nav-item${active === label ? ' active' : ''}`} onClick={() => onNavigate(label)}><Icon name={icon} />{label}{label === 'Transfers' && <span className="nav-arrow">↗</span>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="nav-label">PREFERENCES</div>
        <button className={`nav-item${active === 'Profile' ? ' active' : ''}`} onClick={() => onNavigate('Profile')}><Icon name="person" />Profile</button>
        <button className={`nav-item${active === 'Settings' ? ' active' : ''}`} onClick={() => onNavigate('Settings')}><Icon name="settings" />Settings</button>
        <div className="help-card"><span className="help-icon">?</span><strong>Need a hand?</strong><p>Our team is here for you, anytime.</p><button onClick={() => window.alert('Support is available 24/7 at hello@finabank.example.')}>Get support <span>→</span></button></div>
        <button className="profile-button" onClick={() => onNavigate('Profile')} title="View profile"><span className="avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className="profile-name"><strong>{user.name}</strong><small>Personal account</small></span></button>
        <button className="sign-out-link" onClick={onSignOut}>Sign out</button>
      </div>
    </aside>
  )
}

function BalanceCard() {
  return (
    <section className="balance-card">
      <div className="balance-glow" aria-hidden="true" />
      <div className="balance-header"><span>Total balance</span><button aria-label="More balance options">···</button></div>
      <div className="balance-amount">$24,562<span>.80</span><span className="balance-change">↗ 12.8%</span></div>
      <p className="balance-caption">Your total balance is up <strong>$2,840.00</strong> this month</p>
      <div className="balance-footer">
        <div className="card-mini"><span className="mini-chip" /><span>•••• 4829</span><small>VISA</small></div>
        <div className="balance-actions"><button><span>↗</span> Send money</button><button><span>＋</span> Add money</button></div>
      </div>
    </section>
  )
}

function SpendingCard() {
  return (
    <section className="panel spending-card">
      <div className="panel-heading"><div><h3>Spending overview</h3><p>Your activity this week</p></div><button className="period-button">This week <span>⌄</span></button></div>
      <div className="chart-total"><strong>$1,284.50</strong><span>↓ 8.2% <small>vs last week</small></span></div>
      <div className="chart">
        <div className="chart-y-labels"><span>$800</span><span>$600</span><span>$400</span><span>$200</span><span>$0</span></div>
        <div className="chart-plot">
          <div className="chart-grid"><i /><i /><i /><i /><i /></div>
          <svg className="chart-line" viewBox="0 0 560 150" preserveAspectRatio="none" aria-label="Weekly spending trend">
            <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#15a985" stopOpacity=".17" /><stop offset="100%" stopColor="#15a985" stopOpacity="0" /></linearGradient></defs>
            <path d="M0 94 C30 90 38 102 70 88 S112 82 140 96 S180 94 210 68 S246 60 280 72 S315 86 350 57 S390 43 420 55 S465 67 490 40 S530 35 560 18 L560 150 L0 150Z" fill="url(#chartFill)" />
            <path d="M0 94 C30 90 38 102 70 88 S112 82 140 96 S180 94 210 68 S246 60 280 72 S315 86 350 57 S390 43 420 55 S465 67 490 40 S530 35 560 18" fill="none" stroke="#119b7b" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            <circle cx="560" cy="18" r="5" fill="#fff" stroke="#119b7b" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="chart-x-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
        </div>
      </div>
    </section>
  )
}

function Transactions() {
  const [showAll, setShowAll] = useState(false)
  const shownTransactions = showAll ? [...transactions, { name: 'Coffee House', category: 'Dining · Monday', amount: '-$6.50', icon: 'C', tone: 'orange' }] : transactions
  return (
    <section className="panel transactions-panel">
      <div className="panel-heading"><div><h3>Recent transactions</h3><p>Your latest account activity</p></div><button className="view-all" onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : 'View all'} <span>→</span></button></div>
      <div className="transaction-list">
        {shownTransactions.map((transaction) => <div className="transaction-row" key={transaction.name}>
          <span className={`transaction-icon ${transaction.tone}`}>{transaction.icon}</span>
          <span className="transaction-info"><strong>{transaction.name}</strong><small>{transaction.category}</small></span>
          <strong className={`transaction-amount${transaction.incoming ? ' incoming' : ''}`}>{transaction.amount}</strong>
        </div>)}
      </div>
    </section>
  )
}

function QuickStats() {
  return (
    <div className="stats-grid">
      <section className="panel stat-card"><span className="stat-icon income-icon">↙</span><span className="stat-label">Income this month</span><strong>$5,240.00</strong><small><b>↗ 6.4%</b> from last month</small></section>
      <section className="panel stat-card"><span className="stat-icon expense-icon">↗</span><span className="stat-label">Expenses this month</span><strong>$2,180.50</strong><small><b className="down-stat">↓ 2.1%</b> from last month</small></section>
    </div>
  )
}

function Settings({ theme, onThemeChange, saving, error }) {
  return (
    <div className="account-page">
      <div className="page-intro"><div><span className="welcome-date">PREFERENCES</span><h2>Settings</h2><p>Customize how Finabank looks on this device.</p></div></div>
      <section className="panel account-panel settings-panel">
        <div className="panel-heading"><div><h3>Appearance</h3><p>Your theme preference is saved to your account.</p></div></div>
        <div className="theme-options">
          <button className={`theme-option${theme === 'light' ? ' selected' : ''}`} onClick={() => onThemeChange('light')} disabled={saving} aria-pressed={theme === 'light'}>
            <span className="theme-preview light-preview"><i /><i /><i /></span><span><strong>Light</strong><small>Bright and clear</small></span><span className="theme-radio" />
          </button>
          <button className={`theme-option${theme === 'dark' ? ' selected' : ''}`} onClick={() => onThemeChange('dark')} disabled={saving} aria-pressed={theme === 'dark'}>
            <span className="theme-preview dark-preview"><i /><i /><i /></span><span><strong>Dark</strong><small>Easy on the eyes</small></span><span className="theme-radio" />
          </button>
        </div>
        {saving && <p className="settings-saving" role="status">Saving preference…</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    </div>
  )
}

export default function Dashboard({ user, onSignOut, onUserUpdate }) {
  const [active, setActive] = useState('Overview')
  const [search, setSearch] = useState('')
  const [theme, setTheme] = useState(user.theme || 'light')
  const [savingTheme, setSavingTheme] = useState(false)
  const [themeError, setThemeError] = useState('')
  const [themeNotice, setThemeNotice] = useState('')
  const firstName = user.name.trim().split(/\s+/)[0]
  const initials = user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const heading = active === 'Overview' ? `Good morning, ${firstName}` : active

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  async function handleThemeChange(nextTheme) {
    setSavingTheme(true)
    setThemeError('')
    setThemeNotice('')
    try {
      const settings = await updateSettings({ theme: nextTheme })
      setTheme(settings.theme)
      onUserUpdate({ ...user, theme: settings.theme })
      setThemeNotice(`Theme set to ${settings.theme}.`)
    } catch (requestError) {
      setThemeError(requestError.message)
    } finally {
      setSavingTheme(false)
    }
  }

  function handleProfileUpdated(profile) {
    onUserUpdate({ ...user, ...profile })
  }

  const handleBalanceChange = useCallback(
    (balance) => onUserUpdate((previous) => ({ ...previous, balance })),
    [onUserUpdate],
  )

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()

  return (
    <div className="dashboard-layout">
      <Sidebar active={active} onNavigate={setActive} onSignOut={onSignOut} user={user} />
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb">Pages <span>/</span> <strong>{active}</strong></div>
          <div className="topbar-actions"><label className="search-box"><Icon name="search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search anything..." aria-label="Search dashboard" /></label><button className="notification-button" aria-label="Notifications"><Icon name="bell" /><i /></button><span className="topbar-avatar" title={user.email}>{initials}</span></div>
        </header>
        <div className="dashboard-content">
          <div className={`welcome-row${active === 'Overview' ? ' desktop-only' : ''}`}><div><span className="welcome-date">{today}</span><h1>{heading}<span className="wave">✦</span></h1><p>Here’s what’s happening with your money today.</p></div>{active === 'Overview' && <button className="date-button">◷ <span>Last 7 days</span>⌄</button>}</div>
          {active === 'Overview' && <>
            <MobileHome user={user} transactions={transactions} onNavigate={setActive} />
            <div className="desktop-only">
              {search && <p className="search-feedback">Showing your account overview for “{search}”</p>}
              <OverviewSummary />
              <div className="overview-grid"><BalanceCard /><QuickStats /></div>
              <div className="lower-grid"><SpendingCard /><Transactions /></div>
            </div>
          </>}
          {active === 'Pay' && <Pay onBalanceChange={handleBalanceChange} />}
          {active === 'Beneficiaries' && <Beneficiaries />}
          {active === 'Accounts' && <Accounts />}
          {active === 'Cards' && <CreditCards />}
          {active === 'Loans' && <Loans />}
          {active === 'Profile' && <ProfileSettings onProfileUpdated={handleProfileUpdated} />}
          {active === 'Settings' && <Settings theme={theme} onThemeChange={handleThemeChange} saving={savingTheme} error={themeError} />}
          {themeNotice && active === 'Settings' && <p className="form-success theme-notice" role="status">{themeNotice}</p>}
          <footer className="dashboard-footer"><span>© 2026 Finabank Financial, Inc.</span><span><a href="#help">Help center</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a></span></footer>
        </div>
      </main>
      <MobileNav active={active} onNavigate={setActive} onSignOut={onSignOut} />
    </div>
  )
}
