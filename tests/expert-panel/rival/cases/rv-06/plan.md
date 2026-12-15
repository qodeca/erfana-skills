# Payroll move from PayCalc to Salaro

## Goal

Run payroll for our 640 employees on the payroll provider Salaro from the July payroll onwards, and switch off the in-house PayCalc system.

## Constraints

- Year-to-date figures (gross pay, tax withheld and pension contributions per employee since January) must carry over. The annual tax statements in January will be produced by Salaro and must cover the whole year.
- One parallel run: the June payroll is calculated in both systems, and every difference above EUR 1 is explained before the July run.
- Salaries are paid on the 28th. The bank file format stays the same.
- Access only for HR and payroll staff, with multi-factor sign-in.
- A data processing agreement with Salaro is signed before any employee data is transferred.

## Plan

1. Sign the contract and the data processing agreement with Salaro.
2. Configure pay elements, tax tables and the two pension schemes in Salaro.
3. Import the employee master data from PayCalc: 640 employees with personal data, contracts, bank accounts and tax codes.
4. Bank file: Salaro produces the same SEPA XML format; test it in the bank's test environment.
5. Access: 6 named users, multi-factor sign-in with an authenticator app.
6. Run the July payroll in Salaro. Switch PayCalc off on 31 July.

## Owners

- Payroll lead: Hanna Kowalczyk.
- HR systems: David Chen.
