# December 2026 handoff to Mark

Prepared December 15, 2026. December is unsent; December 3 was missed. Aim for this week only after the gates below pass. No send is authorized by this handoff.

## Project package

Attach the [operating plan](newsletter-plan-2026-27.md), [master prompt and December brief](claude-design-kit.md), [September HTML reference](2026-09-new-website-announcement.html), and [November sent archive](2026-11-winter-escape.html). Once PR #266 is integrated, also attach `brand/PROJECT_INSTRUCTIONS.md`, `brand/BRAND_GUIDE.md`, and `brand/newsletter-template.html`. That HTML is a reusable example, not a December campaign.

Use the master prompt with only the December brief. Draft subject: “A family trip worth talking about together”. Preheader: “Bring these to dinner this month. Travel in 2028.” Feature: mobility and ages; sleeping arrangements and shared costs; shared activities and school dates. Use neutral planning advice until Mark approves the voice. Remove the Book-by block unless its deadline is confirmed.

## Image and link inventory

The brief requests `nl-2026-12-three-generations-hero.jpg` at 1200×600 and `nl-2026-12-three-generations-journal.jpg` at 1084×570. These are requested assets, not confirmed published images. Verify actual template proportions before production. Require approved images, descriptive alt text, hosted URLs and successful image loading before export.

Links: `/experiences/multigenerational-travel/`, `/travel-journal/in-defense-of-slow-travel/`, `/plan-your-trip/`. Resolve absolute URLs from `astro.config.mjs` site, and add campaign `nl-2026-12-three-generations`, source `reach`, medium `email`. Test every final URL.

## Reach test and send checklist

- [ ] Mark approves December copy, images and subject/preheader.
- [ ] Mark supplies the email-only postal address privately; do not publish it on the site.
- [ ] Reconcile consented Web3Forms signups with Reach, deduplicate, and preserve unsubscribes/suppression lists.
- [ ] Confirm all claims or remove them, including the Book-by deadline.
- [ ] Import HTML through Reach's Code editor; set subject and preheader in its wizard.
- [ ] Inspect the imported rendering; send authorized tests to Gmail desktop, iPhone Mail and Outlook.
- [ ] Verify image loading, links, mobile width, reply handling and Reach's rendered unsubscribe behavior.
- [ ] Remove every unresolved token; record test results and explicit send approval.
- [ ] After sending, archive the final HTML and record the actual send date and campaign identifier.

Cadence remains undecided. Keep the existing website signup wording. Numeric years of experience are omitted pending confirmation. No draft containing missing address or verification tokens is send-ready.
