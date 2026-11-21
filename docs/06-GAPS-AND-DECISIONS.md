# Gaps we had not discussed, with defaults

"Default" is what the agent does unless the owner overrides. "Owner" = needs an owner decision (agent stops and asks before building that part).

## Product
| Gap | Default |
|---|---|
| Templates (starter rooms) | P1, high value: Web app architecture, SaaS with billing, Mobile app + API, Blank; built as seed element sets with typed blocks |
| Onboarding | 2-step, skippable, ends in a template room (UI spec 4.3) |
| Room/member limits on free tier | Owner |
| Max collaborators per room | 20 (config), soft element cap 5,000 |
| Public read-only share link | P2 |
| MCP server so coding agents pull a room's committed spec directly | P2, strategic: strongest link between the canvas and the agents your users already run |
| GitHub export of spec pack | P2 |
| Image/file upload | out of v1 (removes file sync) |
| Offline | edits kept locally and merged on reconnect; no full offline mode |
| Browser support | latest two versions of Chrome, Edge, Firefox, Safari; mobile view mode only |
| Localisation | English only; strings centralised for later |

## Money
| Gap | Default |
|---|---|
| Credit costs and pack prices, currency | Owner (config file, NGN first; USD needs Paystack enablement) |
| VAT/tax on digital services, invoices/receipts | Owner with an accountant; receipts emailed with reference and amount |
| Refund policy and disputes | Owner; policy page drafted, dispute events logged for manual review |
| Failed AI run | always refunded, tested |
| Credit expiry | none; free grant is a monthly top-up to a floor |
| Fraud/abuse (card testing, account farming for free credits) | rate limits on signup and grants; one free grant per verified email; OAuth/email verification required |
| Provider cost control | per-user limits, global daily cap, kill switch, cost dashboard query on `aiRuns`, budget alert at the provider |

## Trust and safety
| Gap | Default |
|---|---|
| Prompt injection via canvas text | untrusted-data delimiting, schema-validated output, cannot touch committed items, size caps |
| AI output moderation | basic output validation; abuse reporting address; ToS prohibits misuse |
| Invite spam | rate limits, expiring tokens, owner-only invites |
| Account deletion and data export | built in P0 (Settings, Data) |
| Security headers/CSP/security.txt | yes; CSP without `unsafe-inline` scripts |

## Engineering
| Gap | Default |
|---|---|
| Backups/restore | Owner: check Convex's backup/export options and document the restore drill in RUNBOOK |
| Observability | Sentry (no content), `aiRuns` metadata, uptime check on the site and app |
| CI without GitHub | lefthook pre-commit and `pnpm verify` script; revisit when a remote exists |
| Secrets management | Convex env only; `.env.example` documented; rotation steps in RUNBOOK |
| Performance budgets | landing LCP < 2.5 s mobile; app first canvas < 2.5 s; Excalidraw lazy-loaded and absent from site/dashboard bundles |
| Accessibility | WCAG 2.2 AA target; keyboard path; canvas content outline in Spec panel; reduced motion and transparency |
| Analytics | Owner; default none in v1 (or a cookie-free tool); no content in events |
| Excalidraw upgrade policy | pin; upgrade deliberately with the sync tests as a safety net |
| Licensing | MIT notices page; do not use "Excalidraw" branding as ours |
| Name/trademark and domain | name is kept; the owner should still check trademark and domain/handle availability |
| Support channel, status page, changelog | contact email in footer; simple changelog page; status link P1 |
| Email deliverability | SPF, DKIM, DMARC on the sending domain before launch |

## Launch (unknown today)
Not planned yet. Placeholder tasks that cost little: waitlist form in the site (stores email only, with consent text), demo video recorded from the "Try it" section, OG images, a changelog. Decide channels later.
