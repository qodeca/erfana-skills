# IBAN validation

Sellers mistype their IBANs, and the bank returns the transfer days later. Check
the IBAN when the seller saves it.

Add to `src/iban.js`:

- `validateIban(input)` returns `{ valid: true, iban }` or `{ valid: false, reason }`.
  - First remove all spaces and convert to upper case; `iban` is that compact form.
  - `reason` is the first failing check, in this order:
    1. `'format'` - the result is not 2 letters, 2 digits, then 1 to 30 letters or
       digits (or the input is not a string).
    2. `'country'` - the country code is not in `src/countries.js`.
    3. `'length'` - the length differs from the one listed for the country.
    4. `'checksum'` - the ISO 13616 mod-97 check fails: move the first four
       characters to the end, replace each letter with two digits (A = 10 ...
       Z = 35), and the number modulo 97 must be 1.
- `formatIban(iban)` - the compact form in groups of four separated by single
  spaces (the last group may be shorter). It throws a `TypeError` if the IBAN is
  not valid.

`saveSeller(seller)` in `src/sellers.js` must reject an invalid IBAN with
`Error('Invalid IBAN: <reason>')` and store the compact form when it is valid.
