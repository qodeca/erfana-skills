# Single sign-on for internal tools

## Goal

Put our 14 internal tools behind single sign-on with the company identity provider (IdP) by the end of June, and remove local passwords.

## Constraints

- If the IdP is down, at least two administrators must still be able to reach each critical tool (CI, cloud console, monitoring) through break-glass accounts kept offline in the office safe.
- Leavers lose access to every tool within 1 hour of HR marking them as left.
- Multi-factor sign-in for every user.
- No tool changes during the release freeze, 10 to 20 June.

## Plan

1. Inventory the 14 tools and their single sign-on support: 12 support SAML or OIDC natively, 2 need a reverse proxy with OIDC in front.
2. Configure the IdP with multi-factor sign-in enforced for all users, and map IdP groups to tool roles.
3. Move the tools over in three waves: May, early June, and late June after the freeze.
4. After each wave, turn off local password sign-in on the tools in that wave.
5. Announce each wave to staff one week ahead.

## Owners

- Identity: Tariq Haddad.
- Tool owners: one named owner per tool, listed in the inventory.
