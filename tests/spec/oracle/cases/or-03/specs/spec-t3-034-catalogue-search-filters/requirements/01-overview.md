# Overview

## Purpose

Shoppers search the catalogue by keyword only, and on broad queries they scroll through hundreds of results. This feature adds brand, price, and availability filters to the search results page.

## Scope

### In Scope

- Brand, price range, and availability filters on the search results page
- Combining filters
- Filters kept in the page address
- Empty and error states

### Out of Scope

- Filters on category pages
- Saved searches
- Sorting changes

## Success Criteria

| Criterion | Metric | Target |
|-----------|--------|--------|
| Shoppers find products faster | Median time from search to product page | Down from 48 s to 30 s within 60 days |
| Filters used | Share of searches with at least one filter | 25% within 60 days |

## Context

The search service already indexes brand, price, and stock level for every product. The spec is T3 rather than T2 because it touches the results page, the search service, and page routing, and its criteria must trace to tests.
