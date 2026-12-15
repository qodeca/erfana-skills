'use strict'

// An applicant may apply when they are an adult (18 or older) with some income.
function isEligible(applicant) {
  return applicant.age >= 18 && applicant.income > 0
}

module.exports = { isEligible }
