// Fixed-rate loan repayment.
//
// monthlyPayment() gives the level monthly instalment for an annuity loan.
// schedule() lists every month: interest on the opening balance, the part
// of the instalment that repays principal, and the closing balance. An
// optional extra payment is added to the principal part each month, which
// shortens the loan. totalInterest() sums the interest column.
// All amounts are rounded to cents at each step, as on a bank statement.
// Rates are nominal annual percentages, compounded monthly.

function round2(x) {
  return Math.round(x * 100) / 100
}

export function monthlyPayment(principal, annualRatePct, months) {
  if (!(principal > 0)) throw new RangeError('principal must be positive')
  if (!Number.isInteger(months) || months <= 0) throw new RangeError('months must be a positive integer')
  if (annualRatePct < 0) throw new RangeError('rate cannot be negative')
  const r = annualRatePct / 100 / 12
  if (r === 0) return round2(principal / months)
  return round2((principal * r) / (1 - Math.pow(1 + r, -months)))
}

export function schedule(principal, annualRatePct, months, { extraPayment = 0 } = {}) {
  const payment = monthlyPayment(principal, annualRatePct, months)
  const r = annualRatePct / 100 / 12
  const rows = []
  let balance = principal
  for (let n = 1; n <= months && balance > 0; n++) {
    const interest = round2(balance * r)
    let principalPart = round2(payment - interest + extraPayment)
    if (principalPart > balance || n === months) principalPart = balance
    balance = round2(balance - principalPart)
    rows.push({ n, payment: round2(principalPart + interest), interest, principal: principalPart, balance })
  }
  return rows
}

export function totalInterest(rows) {
  return round2(rows.reduce((sum, row) => sum + row.interest, 0))
}
