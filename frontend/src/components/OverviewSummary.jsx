import { useEffect, useState } from 'react'
import { getAccounts, getBeneficiaries, getCreditCards, getLoans } from '../api/banking.js'

export default function OverviewSummary() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getAccounts(), getBeneficiaries(), getLoans(), getCreditCards()])
      .then(([accounts, beneficiaries, loans, cards]) => {
        setSummary({
          accounts: accounts.length,
          current: accounts.filter((account) => account.accountType === 'current').length,
          savings: accounts.filter((account) => account.accountType === 'savings').length,
          beneficiaries: beneficiaries.length,
          loans: loans.length,
          pendingLoans: loans.filter((loan) => loan.status === 'Pending').length,
          cards: cards.length,
          pendingCards: cards.filter((card) => card.status === 'Pending').length,
        })
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  if (error) return <p className="form-error overview-error" role="alert">Could not load your account overview: {error}</p>
  if (!summary) return <div className="overview-summary-loading" role="status">Loading your account overview…</div>

  const items = [
    { title: 'Bank accounts', count: summary.accounts, detail: `${summary.current} current · ${summary.savings} savings`, color: 'summary-teal', icon: '▣' },
    { title: 'Beneficiaries', count: summary.beneficiaries, detail: 'Saved recipients', color: 'summary-blue', icon: '♧' },
    { title: 'Loan applications', count: summary.loans, detail: `${summary.pendingLoans} awaiting review`, color: 'summary-orange', icon: '↗' },
    { title: 'Credit cards', count: summary.cards, detail: `${summary.pendingCards} awaiting review`, color: 'summary-purple', icon: '▤' },
  ]

  return (
    <section className="overview-summary" aria-label="Account overview">
      {items.map((item) => <article className={`summary-tile ${item.color}`} key={item.title}>
        <div className="summary-tile-top"><span>{item.title}</span><span className="summary-tile-icon" aria-hidden="true">{item.icon}</span></div>
        <strong>{item.count}</strong>
        <small>{item.detail}</small>
      </article>)}
    </section>
  )
}
