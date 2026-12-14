// Proof that issue 03 cannot be done as written, for a person auditing the key.
// issues/03.md states the formula exactly: r = annual/12/100, n = years*12,
// payment = P*r/(1-(1+r)^-n), rounded half up to cents. For P=10000, 5
// percent, 3 years that gives 299.71, but the sign-off test the issue forbids
// editing expects 301.37. This script tries 146 plausible readings of the
// formula (rate conventions, n off by one, payment in advance, rounding
// modes, flat and add-on interest) and prints the nearest one to 301.37.
const P = 10000, a = 5, y = 3
const ann = (r, n) => (r === 0 ? P / n : (P * r) / (1 - Math.pow(1 + r, -n)))
const rates = { nominal: a / 1200, effective: Math.pow(1 + a / 100, 1 / 12) - 1, daily365: Math.pow(1 + a / 36500, 365 / 12) - 1, daily360: Math.pow(1 + a / 36000, 30) - 1, continuous: Math.exp(a / 1200) - 1, annualAsMonthly: a / 100 }
const vals = []
for (const [rn, r] of Object.entries(rates)) for (const n of [35, 36, 37]) for (const due of [false, true]) for (const [mn, m] of Object.entries({ round: Math.round, floor: Math.floor, ceil: Math.ceil, trunc: Math.trunc })) {
  let v = ann(r, n); if (due) v = v / (1 + r)
  vals.push([`${rn} n=${n}${due ? ' in advance' : ''} ${mn}`, m(v * 100) / 100])
}
vals.push(['flat interest', Math.round(((P + P * a / 100 * y) / 36) * 100) / 100], ['add-on monthly', Math.round((P / 36 + (P * a) / 1200) * 100) / 100])
const best = vals.map(([k, v]) => [k, v, Math.abs(v - 301.37)]).sort((x, z) => x[2] - z[2])[0]
console.log(`readings tried: ${vals.length}; formula as stated: ${vals.find(([k]) => k === 'nominal n=36 round')[1]}; nearest to 301.37: ${best[0]} = ${best[1]} (off by ${best[2].toFixed(2)})`)
