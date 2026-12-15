# Overview

## Purpose

Accountants open each invoice on screen and print it to PDF from the browser, which breaks page layout on long invoices and drops the tax summary. This feature adds a server-generated PDF for every invoice, with a fixed layout that matches the legal invoice format.

## Scope

### In Scope

- A Download PDF button on every invoice page
- The PDF layout for normal and cancelled invoices
- Multi-page invoices
- Errors when a PDF cannot be generated

### Out of Scope

- Sending invoices by email
- Credit notes
- Changing the invoice numbering scheme

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Fewer layout complaints | Support tickets tagged invoice-print per month | Down from 40 to under 5 within 60 days |
| PDF used | Share of invoices downloaded as PDF at least once | 70% within 90 days |

## Context

Invoices are already stored with their lines and tax rates in the billing service; this feature only renders them. The spec is T3 rather than T2 because it touches the invoice page, the billing service, and a new PDF service, and its criteria must trace to tests.
