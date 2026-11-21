# Privacy and data handling (plan; a lawyer must review before launch)

I am not a lawyer. Nigeria's Data Protection Act 2023 applies to you as a data controller. As I understand it, that includes lawful-basis and transparency duties, data-subject rights, breach notification to the regulator within a short window, and possible registration/DPO obligations depending on scale. Confirm each with counsel before launch.

## Data inventory
| Data | Why | Where | Retention |
|---|---|---|---|
| Account (email, name, avatar, provider ids) | auth, identity | Convex | until account deletion |
| Room content (elements, notes, comments) | the product | Convex | until room/account deletion; tombstones purged after 30 days |
| Snapshots | history/restore | Convex storage | until room deletion; auto snapshots pruned to the latest N |
| AI requests | proposals | sent to the AI provider, transiently; metadata kept (`aiRuns`) | metadata 12 months; content not stored by us beyond proposals created in the room |
| Payments | credits | Paystack holds card data; we store reference, amount, currency, status | 7 years or as accounting law requires (confirm) |
| Logs/errors | reliability | Sentry/Convex logs, ids only | 30 to 90 days |

We never store card numbers. We never put canvas content or prompts in logs.

## Principles (build to these)
Rooms are private to members. No selling of data. No user content used for advertising. Minimal analytics (cookie-free or consented). Data export and account deletion available in Settings (Data). Deletion cascades rooms owned (with a transfer option if other editors exist), memberships, comments, snapshots, ledger anonymised not deleted where accounting requires.

## AI data handling (owner decision, verify)
Before the site or app says anything about training or retention, read the chosen AI provider's current data-use terms (API vs consumer tiers differ) and make the claim match exactly. If uncertain, say only what is certain: what is sent (a size-capped structured view of the selected plan and your prompt), that it is not sent when AI is off, and who the processor is. Provide a Hide AI control.

## User rights features
Access/export (JSON + Markdown of rooms), correction (profile), deletion, objection (Hide AI), contact address for privacy requests.

## Breach readiness
A one-page runbook in `docs/RUNBOOK.md`: who decides, how to rotate keys (Paystack, AI, auth), how to invalidate sessions, notification template, regulator contact steps (confirm current process with counsel).

## Documents to produce (drafts by the agent, reviewed by a lawyer)
Privacy Policy (what/why/where/retention/rights/processors: Convex, AI provider, Paystack, Resend, Sentry, hosting), Terms of Service (acceptable use, AI output disclaimer, credits non-transferable, no guarantee of AI correctness), Refund Policy (credits: state clearly whether refundable; digital goods and Paystack dispute process), Cookie notice (only if non-essential cookies are used), Open-source notices (Excalidraw MIT, Geist OFL, others).
