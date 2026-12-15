# Hit Your Mark Travel — Brand Guide

For anyone (or any agent) making social posts, newsletters, ads, decks or
print for Hit Your Mark Travel. Every value here is taken from the live
design system in this repo; nothing is invented. Where the repo is silent or
inconsistent, this guide says so and marks the item **[OPEN]**.

Sources audited (2026-12-15, commit `0858626`):
`src/styles-master.css` (tokens, type), `src/layouts/Base.astro`,
`src/components/Header.astro` / `Footer.astro`, `src/content-pages/home.html`,
`about.html`, `faq.html`, `docs/seo/CONTENT-STANDARDS.md`,
`docs/seo/DECISIONS.md`, `docs/seo/off-site-profiles.md`, and the two sent
newsletters in `docs/email/`. Open PRs and branches were checked too: draft
PR #265 (newsletter plan and Claude Design kit) and draft PR #250 (hotel
upgrades rewrite) both bear on this folder and are referenced where they do.

**Related docs.** The monthly newsletter's calendar, block order, send day,
Reach workflow and twelve briefs live in `docs/email/newsletter-plan-2026-27.md`
and `docs/email/claude-design-kit.md` (draft PR #265). This folder's newsletter
template is built on that plan; if the two ever differ, the plan wins.

If this guide and `docs/seo/CONTENT-STANDARDS.md` ever disagree about website
copy, CONTENT-STANDARDS wins. This guide governs everything off the website.

---

## 1. The brand in one paragraph

Hit Your Mark Travel is a single-advisor luxury travel practice in Bend,
Oregon, run by Mark Sole, Founder & Travel Director, and part of the Travel
Leaders Network. Its edge is two things a booking engine can't offer: access
to top-level sport (Formula 1, championship golf, the finals worth flying
for) and one person who knows your file, answers the phone and stands behind
every recommendation. No planning fees — suppliers pay commission. The look is
dark navy, warm gold and cream; the voice is specific, calm and never salesy.

**Tagline:** Dream It. Aim It. Book It. (Three sentences, three periods, title
case. It is also the name of the three-step process: Dream → Aim → Book.)

**Name:** "Hit Your Mark Travel" in full on first reference everywhere public.
"Hit Your Mark" alone is fine on second reference. "HYMT" is internal only —
never in a caption, subject line or headline.

---

## 2. Color

### Core palette (from `:root` in `src/styles-master.css`)

| Role | Token | Hex | Use |
|---|---|---|---|
| **Navy 900** — deepest | `--navy-900` | `#080F1A` | Dark-theme page background, text on gold buttons |
| **Navy 800** — brand navy | `--navy-800` | `#0D1B2A` | The signature background. Email header/hero/footer, social backgrounds, light-theme headline text |
| Navy 700 | `--navy-700` | `#132234` | Elevated dark surfaces |
| Navy 600 | `--navy-600` | `#1A2D45` | Cards on dark; image-loading fill in email |
| Navy 500 | `--navy-500` | `#243D5C` | Body text on light backgrounds |
| Navy 400 | `--navy-400` | `#2F5077` | Secondary links/contact lines on light |
| Navy 200 | `--navy-200` | `#5E84AE` | Muted text (dark backgrounds only — see contrast) |
| Navy 100 | `--navy-100` | `#92AFC9` | Rare; tints |
| **Gold 500** — brand gold | `--gold-500` | `#C9A84C` | Eyebrows, CTAs, rules, highlights. The accent. |
| Gold 400 | `--gold-400` | `#D4B86A` | Hover state, stat numbers on dark |
| Gold 300 | `--gold-300` | `#DFC989` | Tints |
| Gold 200 | `--gold-200` | `#ECDBA8` | Tints |
| Gold 700 | `--gold-700` | `#A8862E` | Gold on light backgrounds (large text only — see contrast) |
| Silver 400 | `--silver-400` | `#8A9BB0` | Muted text on dark |
| Silver 300 | `--silver-300` | `#A8B8C8` | Body/secondary text on dark |
| Silver 200 | `--silver-200` | `#C4D0DB` | Footer text on dark |
| **Cream 100** | `--cream-100` | `#F5F0E8` | Headlines on dark; alternate light sections |
| Cream 50 | `--cream-50` | `#FAF8F4` | Light-theme page background |
| White | — | `#FFFFFF` | Email body panels, light surfaces |

Transparent helpers: `--border-gold` = gold 500 at 30%, `--border-subtle` =
silver 400 at 18%, `--accent-subtle` = gold 500 at 10%.

### Proportion

Roughly **60 navy / 30 cream-or-white / 10 gold.** Gold is an accent — one
eyebrow, one rule, one button, one highlighted word. If more than about a
tenth of a layout is gold, it stops reading as luxury and starts reading as
trophy.

### Default theme

The site is **dark by default** (navy 900 page, cream headlines, silver body).
A light theme exists (`body.theme-light`). Social posts default to dark.
Newsletters use the established hybrid: navy header, hero and footer around
white and cream reading sections.

### Contrast — measured, WCAG 2.1

| Pair | Ratio | Verdict |
|---|---|---|
| Gold 500 on Navy 800 | 7.61 | AA/AAA — use freely |
| Cream 100 on Navy 800 | 15.33 | AAA |
| Silver 300 on Navy 800 | 8.58 | AAA |
| Navy 900 on Gold 500 (button text) | 8.40 | AAA |
| Navy 500 on White | 11.07 | AAA |
| **Gold 500 on White / Cream 50** | 2.29 / 2.15 | **Fails.** Never put brand gold text on a light background. Gold rules and buttons are fine. |
| **Gold 700 on White** | 3.43 | **Large text only** (≥24px, or ≥19px bold). Fails for 10–11px eyebrows. |
| Navy 200 on Cream 50 | 3.67 | Fails for body text. Muted text on light should be Navy 400. |

**Proposed addition [OPEN]:** `--gold-800: #846924`, the same hue darkened to
5.21:1 on white (4.60 on Cream 100). The sent newsletters and the newsletter
plan (PR #265) use Gold 700 for 10–11px labels on white, which fails AA. The
newsletter template keeps Gold 700 so it matches the plan. If you adopt
Gold 800, it's one find-and-replace of `#a8862e` → `#846924`.

### Email neutrals

The sent newsletters picked up a dozen one-off greys (`#d9dbde`, `#e7e8ea`,
`#637585`, `#5e6f80`, `#3a4a5c`, `#e3e0da`, `#c4ccd4`, `#677787`, `#435261`,
`#d9dde2`, `#e7e9ec`, `#e5ddd0`). The template consolidates them to four:

| Role | Hex |
|---|---|
| Email canvas (behind the 600px panel) | `#E5DDD0` |
| Hairline / card border on white | `#E2E4E7` |
| Border on navy | `#2F4258` |
| Fine print on navy | `#8A9BB0` (Silver 400) |

---

## 3. Typography

| Role | Family | Weights in use | Source |
|---|---|---|---|
| **Display** (`--font-d`) | **Raleway** | 300–800; italic 300–400 only | Self-hosted variable woff2, `/assets/fonts/raleway-var*.woff2` |
| **Body** (`--font-b`) | **DM Sans** | 300–600 | Self-hosted variable woff2, `/assets/fonts/dmsans-var*.woff2` |

Both are free Google Fonts (SIL OFL), so Canva, Figma and Google Slides all
have them. Earlier Wix-era materials used Cormorant Garamond — that is retired.
Don't use it.

### The type system (as built)

| Element | Font | Size | Weight | Tracking | Case |
|---|---|---|---|---|---|
| Eyebrow label | Raleway | 11px | 700 | 0.22em | UPPERCASE, gold |
| Hero headline | Raleway | 40–72px | 700 | −0.03em | Sentence/Title, line-height 1.0 |
| Section headline | Raleway | 26–38px | 700 | −0.02em | Sentence case |
| Stat number | Raleway | 36–40px | 700 | −0.02em | Gold 400/500 |
| Pull quote | Raleway | 18–26px | 400 *italic* | — | Sentence case |
| Body | DM Sans | 16–17px | 400 | 0 | line-height 1.7–1.8, max ~54ch |
| Small body / captions | DM Sans | 13–14px | 400 | 0 | line-height 1.5–1.75 |
| Button / CTA | Raleway | 10–11px | 700 | 0.16em | UPPERCASE |
| Nav link | Raleway | 11px | 600 | 0.14em | UPPERCASE |

Rules of thumb: headlines are **tight and heavy** (700, negative tracking);
labels are **small, wide and uppercase**; body is **airy** (1.7+ line
height). Never set body copy in Raleway or headlines in DM Sans.

### Email type

Web fonts are unreliable in email, so the newsletters use
`'Helvetica Neue', Helvetica, Arial, sans-serif` throughout and recreate the
system with weight and tracking: uppercase 300-weight headline with one
700-weight gold phrase, 11px/700 gold eyebrows with 3–4px tracking, 14px/23px
body. Keep that. Don't add a font `<link>` to emails.

---

## 4. Logo

### What exists

One mark: the **shield badge** — a silver-framed navy shield, gold compass
rose breaking the frame at all four points, "HIT YOUR MARK" arched across the
top, "TRAVEL" and a small anchor at the bottom. File: `public/assets/logo.png`
(256×256 PNG, restored from `images-b64/assets__logo.png.b64`). Email uses a
Reach-hosted copy. The OG card (`public/assets/og-default.jpg`, 1200×630)
shows the badge centered on a navy-to-charcoal gradient.

**[OPEN] Missing assets.** There is no vector (SVG/EPS), no high-res master
above 256px, no horizontal lockup, no one-color version and no
standalone wordmark. 256px is too small for print or a 1080px social canvas
at anything over ~240px wide. Ask the original designer (or regenerate) for a
1024px+ transparent PNG and an SVG before any print run.

### Rules

- **Minimum size:** 40px on screen (the email header size). Below ~64px the
  badge's lettering is illegible, so it works as a symbol only — always pair it
  with the name set in type somewhere in the same layout.
- **Clear space:** at least ¼ of the badge's width on every side. Nothing
  touches the compass points.
- **Backgrounds:** Navy 800/900 is home. It also holds on cream and white (the
  silver frame carries it) and over photography only where the photo behind it
  is dark or has been darkened with the navy overlay.
- **Never** recolor it, flatten it to one color, outline it, stretch it, rotate
  it, crop the compass points, put it in a circle or box, add a glow or bevel,
  or re-typeset the lettering inside it. The one sanctioned effect is the
  About page's soft gold drop shadow (`drop-shadow(0 4px 16px rgba(201,168,76,.2))`).
- **Watermark use** is allowed at 4% opacity, centered, as on the About hero.
- **The name in type**, when the badge is too small or you need a horizontal
  lockup: "HIT YOUR MARK TRAVEL" in Raleway 700, uppercase, 0.18–0.22em
  tracking, cream on navy or navy on cream. Don't put it in gold at small sizes
  on light backgrounds (contrast).

---

## 5. Photography and imagery

- **Places, not people posing.** Wide landscapes, water, golden-hour light,
  architecture with texture, the empty terrace before anyone arrives. The site
  library leans warm (gold hours, ochre, deep water), which sits naturally on
  navy.
- **Darken for type.** Text over a photo always gets the navy gradient: from
  transparent at the top to `rgba(8,15,26,.92)` at the bottom, as the site hero
  does.
- **Provenance matters.** Many site images are generated illustrations. Never
  caption a generated or stock image in a way that implies Mark took it, was
  there, or that it shows a specific property, client or wildlife sighting.
  "Okavango Delta channel at golden hour" is fine; "Sunset from camp last May"
  is not, unless it's true and Mark said so. (CONTENT-STANDARDS § 8.)
- **Reuse the library.** Live site images are at
  `https://www.hymtravel.com/assets/img/<file>`. Prefer them over new stock.
- **No clichés:** no overwater-bungalow-with-hammock stock, no couple with
  arms outstretched on a cliff, no champagne flute in the foreground, no
  passport-and-sunglasses flatlay.

---

## 6. Audience

Drawn from the site's own pages, FAQ and testimonials. Two halves to the
practice, one kind of person:

**Who they are.** Intelligent people making a considered, expensive decision
("Luxury travelers are intelligent people making considered decisions" — About,
§ Approach). They have the means for a private guide or a paddock pass but not
the time to research which one is worth it. They value accuracy and follow-up
over flattery (every published testimonial praises communication, accuracy or
logistics, not "magic").

**What they're planning:**

1. **Sport and access** — Formula 1 weekends, championship golf (Augusta, St
   Andrews, Pebble Beach), majors and finals (Wimbledon, Royal Ascot, the
   Kentucky Derby). This is the differentiator; lead with it when the topic
   allows.
2. **Global luxury** — private-guide safari, multi-country culture, beach and
   island, cruise and yacht, food and wine, wellness.
3. **Family and multigenerational** trips, honeymoons and celebrations.

**Where they are.** Bend and the Pacific Northwest first (the Willamette Valley
is the homepage feature), then anywhere — the practice is phone/email-first.
Seller of Travel registered in CA, WA and FL.

**What they're tired of:** booking engines, intake queues, "limited
availability" pressure, generic itineraries, and advisors who oversell.

---

## 7. Voice and tone

The voice is set by the About page's four principles. Every piece of content
should pass all four:

| Principle | Means | Sounds like |
|---|---|---|
| **01 — Warm** | Personal, one person talking to one person | "Reply with the month you're thinking of and who's coming." |
| **02 — Confident** | Guide, don't sell. Take a position. | "Book April for the bloom, November for the color — and book them differently." |
| **03 — Editorial** | The details are the trip | "Which side of the caldera. Which villa on which cliff." |
| **04 — Never salesy** | No urgency theatre. The invitation stands. | "When you're ready, I'm here." |

### How to write it

- **Specifics over adjectives.** A month, a number, a name or a source in every
  piece. "Peak flooding arrives June–August" beats "a magical time to visit."
- **Take a position and name the trade-off.** Every recommendation costs
  something; say what.
- **Say who it's not for.**
- **Plain nouns.** A lodge is a lodge.
- **Answer first.** The first line of a caption or section answers the
  question; the rest earns the read.
- **First person ("I") on Mark's own channels** — Instagram, the newsletter
  body, sign-offs. "We" for the company voice — FAQ, policies, legal. The site
  currently mixes the two on the homepage **[OPEN]**; on social and email,
  default to "I."
- **Numbers:** digits for anything measurable ("12 miles", "7–10 nights",
  "20 years"). Spell out only at the start of a sentence.
- **Dates:** "June–August", "Feb 13–21, 2027". Date anything that will age.

### Banned words and moves

From CONTENT-STANDARDS § 2, applied to all channels:

*discover, unlock, embark on a journey, unforgettable, hidden gem, nestled,
curated, world-class, breathtaking, elevate, seamless*, and "bespoke" more than
once per piece.

Added for social and email, where they creep in fastest: *once-in-a-lifetime,
paradise, dream vacation, wanderlust, game-changer, must-see.*

Also banned: rhetorical-question headlines ("Why choose Italy?"),
superlatives without a comparison, hedging stacks, three-item lists used for
rhythm, exclamation marks in headlines, emoji in newsletters, and **any
manufactured urgency** ("limited spots", "book before Friday", "don't miss
out"). A genuine, sourced deadline is fine and is stated plainly ("Presidents'
Day week goes first — decide by Thanksgiving").

**The test:** if the sentence could run unchanged on a competitor's site, it
says nothing. Rewrite it so only Hit Your Mark could have written it.

### Truth rules (non-negotiable)

- **Never claim Mark has been somewhere, seen something or stayed somewhere**
  unless Mark supplied that line himself for that piece. Write it
  informationally instead. (Owner's standing rule, 2026-10-03.)
- **Never invent a price, a statistic, a testimonial or a client story.** Use
  what's on the site (with its date) or leave it out.
- **Never claim a consortium other than the Travel Leaders Network.** No
  Virtuoso, no Signature.
- **Perks are "when available."** Hotel amenities through Internova's SELECT
  Hotels & Resorts program are always described "when available, at
  participating hotels."
- **Testimonials** are quoted exactly as given, attributed first name + last
  initial + trip (e.g. "Brian S. · Oregon Wine Country"). Never edited, never
  invented.

### Tone by channel

| Channel | Register |
|---|---|
| Instagram | Shortest and most opinionated. One idea per post. A hook that is a fact, not a question. |
| Newsletter ("Monthly Note") | A note from someone the reader has already traveled with: one topic, three stacked items, a Book-by line Mark has confirmed, "Mark's Take" (advice, never a trip of his own), a reply prompt. 350–500 words. The list is mostly past clients. See the newsletter plan. |
| Website | Editorial and sourced — see CONTENT-STANDARDS. |
| Direct email | Shortest of all. Answer, recommendation, next step. |

---

## 8. Do's and don'ts

**Do**

- Lead with sport and access when the topic allows — it's the differentiator.
- Put a number, month, name or source in every post and every section.
- Use one gold accent per layout: an eyebrow, a rule, or a button.
- Darken photos with the navy gradient before setting type on them.
- Link to the site's journal or destination page for the long version, with
  UTM tags (see templates).
- Say "no planning fees" plainly when cost comes up — suppliers pay
  commission (FAQ).
- Sign newsletters as **Mark Sole — Founder & Travel Director · Hit Your Mark
  Travel**.
- Put the three Seller of Travel numbers on anything that's a formal offer:
  CA 2165910-50 · WA 605920581 · FL ST46122.

**Don't**

- Don't use gold text on white or cream.
- Don't use Cormorant Garamond, script fonts, or any third typeface.
- Don't round the site's buttons. (Site buttons are square. The newsletter's
  8px-radius buttons are an email-only convention [OPEN — pick one].)
- Don't stretch, recolor, box or re-letter the badge.
- Don't write urgency, superlatives, or anything from the banned list.
- Don't imply Mark was there. Don't invent prices, reviews or clients.
- Don't post a hotel or resort's own marketing photo without permission.
- Don't use "HYMT" publicly, or "Hit Your Mark Travels" (no s).

---

## 9. Contact block (copy exactly)

```
Mark Sole
Founder & Travel Director · Hit Your Mark Travel
(541) 241-6481 · mark@hymtravel.com · hymtravel.com
Instagram @travelwithsoleman · LinkedIn /in/mark-sole
Bend, Oregon · Part of the Travel Leaders Network
CA Seller of Travel 2165910-50 · WA 605920581 · FL ST46122
```

---

## 10. Open items found in the audit

1. **No vector or high-res logo.** Only a 256px PNG exists. Needed for print
   and for large social placements.
2. **Gold 700 fails AA at small sizes on light.** Proposed `--gold-800:
   #846924`. Not applied yet, to stay consistent with the newsletter plan.
3. **Experience claim drift.** The About page and every bio say "twenty
   years." `CONTENT-STANDARDS.md` § 2 says "thirty years of receipts." Pick one
   and fix the other — this guide uses twenty.
4. **Button corners.** Site: square. Email: 8px radius. Pick one.
5. **I vs. we.** Homepage mixes "We design journeys" with "Tell me what you're
   after." Fine on the site for now; social and email default to "I."
6. **Instagram handle is personal** (`@travelwithsoleman`), not branded. Fine —
   it suits a one-advisor practice — but every post should carry the brand
   name in the image or the first line of the caption so the account reads as
   the business.
7. **About page testimonial** (Sarah M.) still carries a `NEEDS MARK` comment
   for its trip attribution.
8. **"World-class" is banned but live.** CONTENT-STANDARDS bans it; the About
   page and every bio open with "world-class sport." Templates and captions
   avoid it.
9. **Virtuoso claims on five pages.** D2 says Travel Leaders Network is the
   only affiliation, but PR #250 found Asia, Caribbean & Mexico, Europe,
   North America and All-inclusive still claim Virtuoso. Social and email
   must not repeat it.
10. **No mailing address for email.** CAN-SPAM needs a street address or PO
    box in every marketing email; the sent footers say only "Bend, Oregon."
    Open item 1 in the newsletter plan. The template carries a
    `[MAILING ADDRESS]` token so nothing goes out without it.
11. **Email greys** had sprawled to 12 one-off values; consolidated to 4 in the
   template (§ 2).
