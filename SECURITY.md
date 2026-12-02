# Security policy

The site is read-only. It has no forms, accounts, database, cookies or third-party scripts. It sends a per-request nonce CSP with `strict-dynamic` and the full set of hardening headers (see `middleware.ts` and `next.config.js`).

To report a vulnerability, open a private advisory on this repository (GitHub > Security > Report a vulnerability). Please do not open a public issue for security reports.
