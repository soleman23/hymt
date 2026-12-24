/**
 * Fixture tests for the content checks in verify-deployment.mjs.
 *
 *   node tools/verify-checks.test.mjs
 *
 * Why this file exists: `internal-link-floor` and `testimonial-attribution`
 * were both reviewed by running the real build and seeing it pass. Both
 * passed for the wrong reason.
 *
 *   - internal-link-floor counted the whole document, and Footer.astro puts
 *     15 destination/experience links on every page, so every journal post
 *     scored 15 before linking to anything. It could not fail.
 *   - testimonial-attribution matched only the first attribution on a page,
 *     skipped any block with an extra class, and rejected an attribution
 *     containing a nested tag — including the <time> element that
 *     CONTENT-STANDARDS § 5 requires and that #67 asks contributors for.
 *
 * A green build proves nothing about a check that cannot go red. These
 * fixtures assert both directions: that valid markup passes AND that each
 * specific broken shape fails.
 *
 * The predicates are imported from ./content-checks.mjs, the same module
 * verify-deployment.mjs imports, so there is no copy here to drift. The final
 * block additionally runs them against real dist/ output, so a fixture that
 * stops resembling the site fails too.
 *
 * Runs as part of `npm run build`, before the verifier itself.
 */
import { readFile, access } from "node:fs/promises";
import { constants, readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/* Same parser the verifier uses, imported rather than copied — this file had
   its own second copy, which is the drift the value it reads exists to end. */
const CONFIGURED_SITE = configuredSite(await readFile(path.join(ROOT, "astro.config.mjs"), "utf8"));

let pass = 0;
const failures = [];
/* Guards that could not run here, reported rather than dropped. Only the
   real-file lockfile block uses this, and only when there is no committed
   lockfile to read — see the comment there. */
const skips = [];
const t = (name, actual, expected) => {
  if (actual === expected) { pass++; return; }
  failures.push(`${name}\n      expected ${expected}, got ${actual}`);
};

/* Is this a git checkout at all? Probed the same way verify-deployment.mjs
   § 4c probes it, and for the same reason: `git archive` exports are a
   supported way to build this repo, so "no git here" must stay
   distinguishable from "git works and HEAD is wrong". */
const GIT_AVAILABLE = (() => {
  try {
    execFileSync("git", ["rev-parse", "--git-dir"], { cwd: ROOT, stdio: "ignore" });
    return true;
  } catch { return false; }
})();

/* A committed file as JSON, or null if it cannot be read or parsed. Null is
   handled by the caller rather than thrown, because an unreadable HEAD
   lockfile is verify-deployment.mjs § 4c's failure to report, not this one's
   to duplicate. */
const headJson = (file) => {
  if (!GIT_AVAILABLE) return null;
  try {
    return JSON.parse(execFileSync("git", ["show", `HEAD:${file}`],
      { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }));
  } catch { return null; }
};

/* The lockfile on disk. Null rather than a throw when it is missing or
   malformed: verify-deployment.mjs § 4c fails on that shape with a message
   about it, and a TypeError here would pre-empt that with a stack trace. */
const WORKING_LOCK = (() => {
  try {
    return JSON.parse(readFileSync(path.join(ROOT, "package-lock.json"), "utf8"));
  } catch { return null; }
})();

/* The committed one, read once — `git show` twice for the same blob is two
   process spawns for one answer, and two call sites free to drift about which
   ref they meant. */
const REAL_HEAD_LOCK = headJson("package-lock.json");

/* Imported, not re-implemented. An earlier draft of this file copied the
   predicates, which would have let the tests stay green while the verifier
   drifted — the exact failure mode these tests exist to prevent. */
import {
  linkFloor, testimonialAttribution, faqFirstSentenceOver,
  unsafeHrefs, inertCostSections, costFigureShape, futureLastmods, lastmodPairs, formatSitemap, sitemapLineDefects, visibleText, PLACEHOLDER_PATTERNS,
  imageManifestDefects, sortImageManifest, formatImageManifest,
  internalComments, stripInternalComments, telHrefDefects,
  unsafeBlankLinks, eagerImageRefs, llmsClaimMismatches, heroStatLabels,
  undefinedInlineHandlers, linklessCards, inlineHandlers, uncappedFields, itemListDefects,
  placeCardAlt, postBuildDrift,
  imageDims, imgRatioMismatches, cspScriptHash, inlineScriptHashes, cspDirective, cspScriptSrcDrift, cspHeaders,
  analyticsUngated, unscopedAccordionHides, web3formsKeys, hasHoneypot,
  htaccessGaps as rawHtaccessGaps, configuredSite, internalHrefs, deadInternalHrefs, linkTargets, anchorHrefs, decodeEntities, photoGridDefects, nestedCardAnchors, bodyWords, crumbTrail,
  remoteRoutes, remoteMisses, remoteThrottled, remoteCoverage,
  liveSecurityHeaderGaps, HTACCESS_SECURITY_HEADERS, HSTS_MAX_AGE, CSP_DIRECTIVES,
  responsiveImageDefects, assetRestoreHint, restoreScriptGaps, ASSET_RESTORE_STAGES,
  readTileCards, cardTargetDefects, cardFragmentHrefs, hasElementId, tileParityDefects, featuredInLinks,
  nestedCrumbDefect,
} from "./content-checks.mjs";
import { applyTileLinks, alignmentDefects } from "./tile-links-apply.mjs";
import { TILES, EXPERIENCES, featuredIn, featuredInHtml, pagePath } from "../src/data/tiles.mjs";
const htaccessGaps = (text, productionSite = CONFIGURED_SITE) =>
  rawHtaccessGaps(text, productionSite);
const attribution = testimonialAttribution;
import {
  satisfiesNodeRange, parseNodeVersion, engineFloorDrift,
  lockfileMetadataLoss, lockfileCheckState, lockfileCoverage, lockfileDriftSubject,
  lockfilePlatformPatch,
  crDefect, isBinaryDistFile,
} from "./repo-checks.mjs";
import { localDay, sitemapLastmods } from "./git-lastmod.mjs";
import {
  externalHrefs, firstPartyHosts, isFirstParty,
  isHardFailure, confirmationIsStale, isNxdomain,
} from "./check-external-links.mjs";
import {
  AGENTS as CRAWLER_AGENTS, DEFAULT_HOST as CRAWLER_HOST,
  classifyBurst, budgetFrom, controlsHeld, verdict, bodyDiffers, okSizes,
} from "./check-ai-crawlers.mjs";

/* ── responsive-images (#191) ── */
const RESPONSIVE_HERO = `<link rel="preload" as="image" type="image/avif" href="/assets/responsive/hero-1600.avif" imagesrcset="/assets/responsive/hero-768.avif 768w, /assets/responsive/hero-1600.avif 1600w" imagesizes="100vw" fetchpriority="high"><picture class="responsive-picture"><source type="image/avif" srcset="/assets/responsive/hero-768.avif 768w" sizes="100vw"><source type="image/webp" srcset="/assets/responsive/hero-768.webp 768w" sizes="100vw"><img class="dest-hero__img" src="/assets/hero.jpg" srcset="/assets/hero.jpg 2000w" sizes="100vw"></picture>`;
t("responsive-images: complete hero markup passes", responsiveImageDefects(RESPONSIVE_HERO).length, 0);
t("responsive-images: an eligible bare image fails", responsiveImageDefects(`<img class="place-card__img" src="/assets/card.jpg">`).length, 1);
t("responsive-images: missing WebP source fails", responsiveImageDefects(RESPONSIVE_HERO.replace(/<source type="image\/webp"[^>]*>/, "")).length, 1);
t("responsive-images: missing fallback sizes fails", responsiveImageDefects(RESPONSIVE_HERO.replace(/ sizes="100vw"><\/picture>/, `><\/picture>`)).length, 1);
t("responsive-images: missing hero preload fails", responsiveImageDefects(RESPONSIVE_HERO.replace(/<link[^>]+>/, "")).length, 1);

const RESPONSIVE_HOME_HERO = RESPONSIVE_HERO.replace("dest-hero__img", "home-hero__img");
t("responsive-images: complete homepage hero passes", responsiveImageDefects(RESPONSIVE_HOME_HERO).length, 0);
t("responsive-images: bare homepage hero fails", responsiveImageDefects(`<img class="home-hero__img" src="/assets/hero.jpg">`).length, 2);
t("responsive-images: homepage hero without preload fails", responsiveImageDefects(RESPONSIVE_HOME_HERO.replace(/<link[^>]+>/, "")).length, 1);
t("responsive-images: homepage hero missing AVIF fails", responsiveImageDefects(RESPONSIVE_HOME_HERO.replace(/<source type="image\/avif"[^>]*>/, "")).length, 1);

/* ── internal-link-floor ── */

const FOOTER = `<footer><a href="/destinations/africa/">Africa</a><a href="/destinations/asia/">Asia</a>` +
  `<a href="/experiences/cruises/">Cruises</a></footer>`;
const page = (main) => `<body><nav></nav><main>${main}</main>${FOOTER}</body>`;

t("floor: counts inside <main> only, footer links do not count",
  linkFloor(page(`<p>no links</p>`), "journal"), 0);

t("floor: two distinct links pass",
  linkFloor(page(`<a href="/destinations/italy/">Italy</a><a href="/experiences/cruises/">Cruises</a>`), "journal"), 2);

t("floor: the same link three times counts once",
  linkFloor(page(`<a href="/destinations/italy/">a</a><a href="/destinations/italy/">b</a><a href="/destinations/italy/">c</a>`), "journal"), 1);

t("floor: trailing slash is optional",
  linkFloor(page(`<a href="/destinations/italy">Italy</a><a href="/experiences/cruises">Cruises</a>`), "journal"), 2);

t("floor: both spellings of one link count once, not twice",
  linkFloor(page(`<a href="/destinations/italy">a</a><a href="/destinations/italy/">b</a>`), "journal"), 1);

t("floor: hub links do not satisfy the journal leg",
  linkFloor(page(`<a href="/travel-journal/">hub</a>`), "section"), 0);

t("floor: missing <main> is reported as its own cause",
  linkFloor(`<body><a href="/destinations/italy/">x</a></body>`, "journal"), "no-main");

/* ── testimonial-attribution ── */

const card = (name, cls = "testimonial-card") =>
  `<div class="${cls}"><p>quote</p><div class="testimonial-card__name">${name}</div></div>`;

t("attribution: a named quote passes",
  attribution(card("Brian S."), "testimonial-card", "testimonial-card__name"), "PASS");

t("attribution: a blank attribution fails",
  attribution(card(""), "testimonial-card", "testimonial-card__name"), "FAIL");

t("attribution: EVERY block is checked, not just the first",
  attribution(card("Brian S.") + card(""), "testimonial-card", "testimonial-card__name"), "FAIL");

t("attribution: a block with an extra class is not skipped",
  attribution(card("", "testimonial-card featured"), "testimonial-card", "testimonial-card__name"), "FAIL");

t("attribution: a missing attribution element fails",
  attribution(`<div class="testimonial-card"><p>quote</p></div>`, "testimonial-card", "testimonial-card__name"), "FAIL");

t("attribution: whitespace and &nbsp; do not count as a name",
  attribution(card(" &nbsp; "), "testimonial-card", "testimonial-card__name"), "FAIL");

t("attribution: a name wrapped in a tag passes",
  attribution(card("<span>Brian S.</span>"), "testimonial-card", "testimonial-card__name"), "PASS");

t("attribution: the #67 shape — name, trip and a <time> date — passes",
  attribution(
    `<section class="testimonial-section"><p>quote</p><div class="testimonial-attr">` +
    `<strong>Brian S.</strong> · Okavango Delta, <time datetime="2024-08">August 2024</time></div></section>`,
    "testimonial-section", "testimonial-attr"), "PASS");

t("attribution: an extra class on the attribution element still passes",
  attribution(`<div class="testimonial-card"><div class="testimonial-card__name is-muted">Brian S.</div></div>`,
    "testimonial-card", "testimonial-card__name"), "PASS");

t("attribution: a page with no testimonial at all is not a failure",
  attribution(`<main><p>nothing</p></main>`, "testimonial-card", "testimonial-card__name"), "no-blocks");

/* ── faq-first-sentence ── */

const faq = (answer) =>
  `<div class="pf-item"><h3 class="pf-q-h"><button class="pf-q"><span class="pf-q__text">Test question?</span></button></h3>` +
  `<div class="pf-a" id="x" role="region">${answer}</div></div>`;

t("faq lead: a short complete answer passes",
  faqFirstSentenceOver(faq("Yes. The elaboration follows here and can run as long as it likes without tripping anything.")).length, 0);

t("faq lead: 26+ words before the first period fails",
  faqFirstSentenceOver(faq("The answer to this question is one that depends on a very large number of considerations that we will now enumerate at truly excessive length before concluding. Sorry.")).length, 1);

t("faq lead: a decimal number does not end the sentence",
  faqFirstSentenceOver(faq("The flight takes 2.5 hours in most conditions. More detail follows."))[0]?.words ?? 0, 0);

t("faq lead: markup inside the answer is ignored for counting",
  faqFirstSentenceOver(faq("<strong>Yes</strong> — and here is why, briefly. Elaboration.")).length, 0);

t("faq lead: only the offending answer is reported, not its neighbours",
  faqFirstSentenceOver(
    faq("Short and fine. Rest.") +
    faq("This second answer rambles on well past the twenty-five word limit because it wants to explain every consideration before it ever commits to anything at all, sadly. Rest.")
  ).length, 1);

/* ── unsafe-href (SEC-8) ── */

t("unsafe-href: a javascript: link fails",
  unsafeHrefs(`<a href="javascript:alert(1)">x</a>`).length, 1);

t("unsafe-href: numeric-entity obfuscation still fails",
  unsafeHrefs(`<a href="&#106;avascript:alert(1)">x</a>`).length, 1);

t("unsafe-href: whitespace-split scheme still fails",
  unsafeHrefs(`<a href="java\tscript:alert(1)">x</a>`).length, 1);

t("unsafe-href: vbscript: on src fails",
  unsafeHrefs(`<img src="vbscript:msgbox(1)">`).length, 1);

t("unsafe-href: data:text/html on a link fails",
  unsafeHrefs(`<a href="data:text/html,<script>1</script>">x</a>`).length, 1);

t("unsafe-href: normal https, mailto and relative links pass",
  unsafeHrefs(`<a href="https://kws.go.ke/">x</a><a href="mailto:mark@hymtravel.com">m</a><a href="/plan-your-trip/">p</a>`).length, 0);

t("unsafe-href: a data:image src is legitimate and passes",
  unsafeHrefs(`<img src="data:image/png;base64,iVBORw0KGgo=">`).length, 0);

/* ── inert-cost-section (SEC-8) ── */

const cost = (inner) =>
  `<section class="cost-range"><div class="cost-range__grid"><div>${inner}</div></div></section>`;

t("inert: a clean cost section passes",
  inertCostSections(cost(`<ul><li>Luxury camp, all meals</li></ul>`)).length, 0);

t("inert: a script tag inside the cost section fails",
  inertCostSections(cost(`<script>fetch('/x')</script>`)).length, 1);

t("inert: an inline event handler inside the cost section fails",
  inertCostSections(cost(`<a href="/x/" onclick="track()">x</a>`)).length, 1);

t("inert: a page script OUTSIDE the cost section is not this check's business",
  inertCostSections(cost(`<li>fine</li>`) + `<script>legit()</script>`).length, 0);

t("inert: nested divs do not truncate the scan before the violation",
  inertCostSections(cost(`<div><div></div><script>late()</script></div>`)).length, 1);

/* ── cost-figure-shape (#108, DECISIONS.md D8) ── */

const fig = (cls, text) => `<div class="cost-range__figure${cls}">${text}</div>`;

t("cost-figure: a banded figure with a range passes",
  costFigureShape(fig("", "$800–$3,000")).length, 0);

t("cost-figure: a banded figure that lost its amount fails",
  costFigureShape(fig("", "Ranges, not quotes")).length, 1);

t("cost-figure: a --unit figure stating the unit passes",
  costFigureShape(fig(" cost-range__figure--unit", "Priced per voyage, not per night")).length, 0);

t("cost-figure: a --unit figure that shows a price fails",
  costFigureShape(fig(" cost-range__figure--unit", "From $9,400 per voyage")).length, 1);

t("cost-figure: the failure is named by which direction it broke",
  costFigureShape(fig(" cost-range__figure--unit", "$100 per night"))[0][0], "priced-unit");

t("cost-figure: a unit phrase may carry a plain number without reading as a price",
  costFigureShape(fig(" cost-range__figure--unit", "Priced per cabin over 18 to 22 days")).length, 0);

t("cost-figure: euro and sterling amounts count as priced",
  costFigureShape(fig(" cost-range__figure--unit", "€2,400 per person")).length, 1);

t("cost-figure: the modifier is matched as a token, not a substring",
  costFigureShape(`<div class="cost-range__figure cost-range__figure--unit extra">Priced per departure</div>`).length, 0);

t("cost-figure: nested markup inside the figure is read as text",
  costFigureShape(`<div class="cost-range__figure"><span>$800</span>&nbsp;–&nbsp;<span>$3,000</span></div>`).length, 0);

t("cost-figure: both figures on a page are checked, not just the first",
  costFigureShape(fig("", "$800–$3,000") + fig("", "no amount here")).length, 1);

t("cost-figure: a page with no cost section has nothing to report",
  costFigureShape(`<p>Just copy.</p>`).length, 0);

/* The check's own first finding on real dist/ was 29 failures against 1
   corruption: every held page ships its cost section commented out with the
   NEEDS FIGURE placeholder intact, and the raw-HTML scan read all 28. */
t("cost-figure: a held scaffold inside a comment is sanctioned and passes",
  costFigureShape(`<!-- HELD\n${fig("", "NEEDS FIGURE: low end to high end, in USD")}\n-->`).length, 0);

t("cost-figure: the same placeholder OUTSIDE a comment still fails",
  costFigureShape(fig("", "NEEDS FIGURE: low end to high end, in USD")).length, 1);

t("cost-figure: a live figure after a commented scaffold is still read",
  costFigureShape(`<!-- ${fig("", "NEEDS FIGURE")} -->` + fig("", "no amount")).length, 1);

/* ── placeholder-copy tokens (SEC-8 extension) ── */

const phHits = (html) => PLACEHOLDER_PATTERNS.filter(([, re]) => re.test(visibleText(html))).length;

t("placeholder: NEEDS FIGURE inside a comment is sanctioned and passes",
  phHits(`<p>real copy</p><!-- NEEDS FIGURE: low end to high end -->`), 0);

/* ── internal-comments ──

   The other half of the same question, and the half that shipped. The check
   above strips comments before it looks — correct for visible copy, and exactly
   why nobody noticed that 81 of 123 built pages were publishing "NEEDS MARK: a
   real client testimonial for this page" in their source, live on the staging
   host. These fixtures assert both directions, and the second group asserts
   what the stripper must NOT touch: the ~400 structural markers it shares the
   file with. */

/* ── tel-format ──

   Found by reading hrefs during the pre-cutover browser pass, not by a check:
   three pages shipped `tel:14085681404` against 126 correct
   `tel:+14085681404`, and /contact/ carried both forms on the one page. */

t("tel-format: E.164 passes",
  telHrefDefects(`<a href="tel:+14085681404">(408) 568-1404</a>`).length, 0);

t("tel-format: the exact shape that shipped is caught",
  telHrefDefects(`<a href="tel:14085681404">(408) 568-1404</a>`)[0], "tel:14085681404");

/* /contact/ was exactly this: the correct link and the broken one together, so
   a check that stopped at "does this page have a good tel: link" would pass. */
t("tel-format: both forms on one page still reports the bad one",
  telHrefDefects(`<a href="tel:+14085681404">a</a><a href="tel:14085681404">b</a>`).join(),
  "tel:14085681404");

t("tel-format: a literal space is a defect — not legal in a URI unencoded",
  telHrefDefects(`<a href="tel:+1 408 568 1404">x</a>`).length, 1);

t("tel-format: an empty tel: is caught",
  telHrefDefects(`<a href="tel:">x</a>`).length, 1);

t("tel-format: a page with no tel: links is clean",
  telHrefDefects(`<a href="mailto:mark@hymtravel.com">m</a><a href="/faq/">f</a>`).length, 0);

/* Codex review on #144, P2. The first version matched only double-quoted,
   case-sensitive `href="…"`. Content pages render verbatim through `set:html`,
   so any of these forms reaches dist/ unnormalised — a broken number would have
   shipped with the gate green. Read through anchorHrefs() now, which exists for
   exactly this and already covers all three attribute forms. */
t("tel-format: a single-quoted broken href is caught",
  telHrefDefects(`<a href='tel:14085681404'>x</a>`)[0], "tel:14085681404");

t("tel-format: an unquoted broken href is caught",
  telHrefDefects(`<a href=tel:14085681404>x</a>`)[0], "tel:14085681404");

t("tel-format: whitespace around the = does not hide it",
  telHrefDefects(`<a href = "tel:14085681404">x</a>`)[0], "tel:14085681404");

t("tel-format: an uppercase HREF and TEL scheme are still judged",
  telHrefDefects(`<a HREF="TEL:14085681404">x</a>`).length, 1);

/* And the other direction, which the first version got wrong: RFC 3966 permits
   visual separators, so these are working links. A check that reds correct
   output is how people learn to route around the build. */
t("tel-format: hyphenated E.164 is a working link and passes",
  telHrefDefects(`<a href="tel:+1-408-568-1404">x</a>`).length, 0);

t("tel-format: parenthesised and dotted forms pass too",
  telHrefDefects(`<a href="tel:+1(408)568.1404">x</a>`).length, 0);

t("tel-format: a trailing extension parameter is not part of the number",
  telHrefDefects(`<a href="tel:+14085681404;ext=99">x</a>`).length, 0);

t("tel-format: separators do not rescue a missing country code",
  telHrefDefects(`<a href="tel:1-408-568-1404">x</a>`).length, 1);

t("internal-comments: a NEEDS MARK comment in built output is caught",
  internalComments(`<p>copy</p>\n<!-- NEEDS MARK: a real client testimonial -->\n`).length, 1);

t("internal-comments: the finding quotes the note so it can be found",
  internalComments(`<!-- NEEDS MARK: a real client testimonial for this page -->`)[0].excerpt,
  "NEEDS MARK: a real client testimonial for this page");

t("internal-comments: TODO, FIXME, HACK and DO NOT SHIP are caught too",
  internalComments(`<!-- TODO x --><!-- FIXME y --><!-- HACK z --><!-- do not ship w -->`).length, 4);

t("internal-comments: a structural section marker is not an internal note",
  internalComments(`<!-- ══ FOOTER ══ --><!-- AUTHOR BYLINE --><!-- CALLOUT BOX -->`).length, 0);

/* G-XXXXXXXXXX is on every page while the GA4 id is unset. A marker that fires
   on correct output teaches people to ignore the check, so XXX is not one. */
t("internal-comments: the GA4 placeholder does not trip it",
  internalComments(`<!-- analytics: G-XXXXXXXXXX is a no-op until the real id lands -->`).length, 0);

t("internal-comments: clean output is clean",
  internalComments(`<html><body><p>copy</p><!-- ══ FAQ ══ --></body></html>`).length, 0);

/* The stripper, against the exact shape that shipped: a comment occupying whole
   lines, indented, wrapping. It must leave no blank gap where it stood. */
t("strip: a whole-line comment goes, and takes its line with it",
  stripInternalComments(`<p>a</p>\n<!-- NEEDS MARK: a real client testimonial for this page — a named client,\n     the trip they took, and when. -->\n<p>b</p>\n`).html,
  `<p>a</p>\n<p>b</p>\n`);

t("strip: an indented one takes its indentation too",
  stripInternalComments(`<div>\n    <!-- TODO: fix -->\n    <p>b</p>\n</div>`).html,
  `<div>\n    <p>b</p>\n</div>`);

/* Sharing a line with markup, the comment loses only itself — consuming that
   newline would pull the next line up and change the whitespace between two
   elements. */
t("strip: one sharing a line with markup does not eat the newline",
  stripInternalComments(`<p>a</p> <!-- NEEDS MARK: x -->\n<p>b</p>`).html,
  `<p>a</p> \n<p>b</p>`);

t("strip: structural markers survive untouched",
  stripInternalComments(`<!-- ══ FOOTER ══ -->\n<p>a</p>\n`).html,
  `<!-- ══ FOOTER ══ -->\n<p>a</p>\n`);

t("strip: it reports how many it removed",
  stripInternalComments(`<!-- TODO: a -->\n<!-- ══ FOOTER ══ -->\n<!-- FIXME: b -->\n`).removed, 2);

t("strip: clean output is returned byte-identical",
  stripInternalComments(`<html>\n<!-- ══ FOOTER ══ -->\n<p>copy</p>\n</html>\n`).html,
  `<html>\n<!-- ══ FOOTER ══ -->\n<p>copy</p>\n</html>\n`);

/* Strip then check: the two stages have to agree, or the build strips one set
   and fails on another. */
t("strip: what the stripper leaves behind passes the check",
  internalComments(stripInternalComments(
    `<p>a</p>\n<!-- NEEDS MARK: x -->\n<!-- TODO: y -->\n<!-- ══ FOOTER ══ -->\n`).html).length, 0);

t("placeholder: NEEDS FIGURE in visible copy fails",
  phHits(`<div class="cost-range__figure">NEEDS FIGURE: low end to high end</div>`), 1);

t("placeholder: NEEDS MARK in visible copy fails",
  phHits(`<p>NEEDS MARK: a real client testimonial</p>`), 1);

t("placeholder: the pre-existing tokens still fail",
  phHits(`<p>TBD</p>`), 1);

/* The unfilled photo plate. These are the exact shapes that shipped: the
   .itin-image plate on 66 destination pages, its "Journey Photography" wording
   variant, and the .event-image plate on the nine experiences pages. All three
   were invisible to every check for as long as they existed. */
t("placeholder: an unfilled .itin-image plate fails",
  phHits(`<div class="itin-image" style="background:#1a1610">Itinerary Photography<br>Tuscany &amp; Amalfi · Italy</div>`), 1);

t("placeholder: the Journey Photography wording of the same plate fails",
  phHits(`<div class="itin-image" style="background:#141a10">Journey Photography<br>Napa Harvest Week</div>`), 1);

t("placeholder: an unfilled .event-image plate fails",
  phHits(`<div class="event-image" style="background:#141a1e">Event Photography<br>Family Resort · Riviera Maya</div>`), 1);

/* …and the filled slot passes, which is the half that proves the check is
   measuring the plate and not the word "photograph" or the card class. */
t("placeholder: the same slot carrying a photograph passes",
  phHits(`<div class="itin-image itin-image--photo"><img class="itin-image__img" src="/assets/img/ni-europe-amalfi-coast-terrace.jpg" alt="A table set with wine and lemons on an Amalfi Coast terrace above the sea" width="600" height="1000" loading="lazy" decoding="async"></div>`), 0);

t("placeholder: an unfilled .stay-card__image plate fails",
  phHits(`<div class="stay-card__image" style="background:#102830">Atoll Photography<br>Baa Atoll UNESCO</div>`), 1);

t("placeholder: an unfilled in-article .post-image__ph plate fails",
  phHits(`<span class="post-image__ph">Article Photography<br>Okavango Delta · Floodplains Rising</span>`), 1);

/* Prose about photography is not a plate, and neither is a destination tag.
   This is why the token list is a fixed alternation rather than
   /\w+ Photography/: /destinations/ ships "Iceberg Photography" as a Greenland
   activity beside "Icefjord" and "Dog Sledding", and the general pattern would
   fail that page over correct copy. If this fixture ever goes red, someone has
   widened the token list to the general form — put it back. */
t("placeholder: ordinary copy mentioning photography passes",
  phHits(`<p>Mark books a photography guide for the Serengeti crossing.</p>`), 0);

t("placeholder: the Greenland card's Iceberg Photography activity tag passes",
  phHits(`<div class="dest-card__tags"><span class="dest-tag">Icefjord</span>` +
         `<span class="dest-tag">Dog Sledding</span>` +
         `<span class="dest-tag">Iceberg Photography</span></div>`), 0);

/* Portrait joined the token list the day sp-mark-sole-portrait.jpg was wired
   into /contact/. This is the plate that shipped there, verbatim. */
t("placeholder: the /contact/ portrait plate now fails",
  phHits(`<div class="contact-photo">Portrait Photography<br>Mark Sole</div>`), 1);

/* And the photograph that replaced it must not re-trip it. The alt describes
   the person, not a plate; visibleText() strips tags, so neither the alt nor
   the filename can reach the matcher — this pins that. */
t("placeholder: the real portrait <img> that replaced it passes",
  phHits(`<div class="contact-photo"><img class="contact-photo__img" ` +
         `src="/assets/img/sp-mark-sole-portrait.jpg" ` +
         `alt="Mark Sole, founder of Hit Your Mark Travel, hands clasped at a caf&eacute; table" ` +
         `width="900" height="1086" decoding="async"></div>`), 0);

/* Both journal slots, in the three fills that shipped. Decorative alt=""
   beside the name, so nothing reaches visible text either. */
t("placeholder: the filled journal byline avatar passes",
  phHits(`<div class="post-byline__avatar"><img class="post-byline__avatar-img" ` +
         `src="/assets/img/sp-mark-sole-portrait.jpg" alt="" aria-hidden="true" ` +
         `width="900" height="1086" loading="lazy" decoding="async"></div>`), 0);

/* Portrait is a noun in the fixed alternation, not the general form. Ordinary
   copy about portraiture must still pass. */
t("placeholder: prose mentioning portrait photography passes",
  phHits(`<p>He recommends a portrait photography session in Kyoto.</p>`), 0);

/* ── blank-link-rel (SEC-5) ── */

t("blank-rel: target=_blank with no rel at all fails",
  unsafeBlankLinks(`<a href="https://instagram.com/x" target="_blank">IG</a>`).length, 1);

t("blank-rel: the house pattern passes",
  unsafeBlankLinks(`<a href="https://x.com/" target="_blank" rel="noopener noreferrer">x</a>`).length, 0);

t("blank-rel: noopener alone passes",
  unsafeBlankLinks(`<a href="https://x.com/" target="_blank" rel="noopener">x</a>`).length, 0);

t("blank-rel: noreferrer alone passes — it severs the handle too",
  unsafeBlankLinks(`<a href="https://x.com/" target="_blank" rel="noreferrer">x</a>`).length, 0);

t("blank-rel: an unrelated rel value does not satisfy it",
  unsafeBlankLinks(`<a href="https://x.com/" target="_blank" rel="nofollow">x</a>`).length, 1);

t("blank-rel: rel before target is still seen",
  unsafeBlankLinks(`<a rel="noopener" href="https://x.com/" target="_blank">x</a>`).length, 0);

t("blank-rel: unquoted target is still caught",
  unsafeBlankLinks(`<a href="https://x.com/" target=_blank>x</a>`).length, 1);

t("blank-rel: a same-tab link is not this check's business",
  unsafeBlankLinks(`<a href="/plan-your-trip/">plan</a>`).length, 0);

t("blank-rel: EVERY offending link is reported, not just the first",
  unsafeBlankLinks(
    `<a href="https://a.com/" target="_blank">a</a><a href="https://b.com/" target="_blank">b</a>`
  ).length, 2);

/* ── eager-image-budget (#72) ── */

t("eager: a lazy <img> is not counted",
  eagerImageRefs(`<img src="/assets/img/a.jpg" loading="lazy">`).length, 0);

t("eager: an <img> with no loading attribute IS counted",
  eagerImageRefs(`<img src="/assets/img/a.jpg">`).length, 1);

t("eager: loading=eager is counted",
  eagerImageRefs(`<img src="/assets/img/a.jpg" loading="eager">`).length, 1);

t("eager: an inline background-image is counted — it cannot be lazy",
  eagerImageRefs(`<div style="background-image:url('/assets/img/a.jpg');background-size:cover"></div>`).length, 1);

t("eager: the exact shape the homepage shipped is caught",
  eagerImageRefs(
    `<div class="ig-post" style="background-image:url('/assets/img/e-05-positano-alley.jpg');background-size:cover;background-position:center"></div>`
  )[0], "/assets/img/e-05-positano-alley.jpg");

t("eager: the same asset twice counts once, like the browser cache",
  eagerImageRefs(`<img src="/a.jpg"><img src="/a.jpg">`).length, 1);

t("eager: query strings collapse to one asset",
  eagerImageRefs(`<img src="/a.jpg?v=1"><img src="/a.jpg?v=2">`).length, 1);

t("eager: data: URIs are not a second fetch",
  eagerImageRefs(`<img src="data:image/png;base64,iVBORw0KGgo=">`).length, 0);

t("eager: a remote image is not our budget to spend",
  eagerImageRefs(`<img src="https://cdn.example.com/a.jpg">`).length, 0);

t("eager: a background-image in a <style> block is NOT counted (may never paint)",
  eagerImageRefs(`<style>.x{background-image:url('/assets/img/a.jpg')}</style>`).length, 0);

t("eager: the post-fix homepage hero pattern counts slide 1 only",
  eagerImageRefs(
    `<div class="hero__slide is-active" style="background-image:url('/assets/img/h-01.jpg');background-size:cover"></div>` +
    `<div class="hero__slide" style="background-size:cover" data-bg="/assets/img/h-02.jpg"></div>` +
    `<div class="hero__slide" style="background-size:cover" data-bg="/assets/img/h-03.jpg"></div>`
  ).length, 1);

/* ── llms-txt claims ──
   The whole point of this check is that it goes red when the site grows past
   what llms.txt says. These fixtures assert that it does — a count check that
   only ever passes is the SCHEMA-LIBRARY template all over again. */

const LLMS = [
  "- [Destinations](https://www.hymtravel.com/destinations/): 43 destination guides, grouped by region",
  "- [Experiences](https://www.hymtravel.com/experiences/): 12 trip types",
  "- [Travel Journal](https://www.hymtravel.com/travel-journal/): 32 trip and planning guides",
].join("\n");

const TRUTH = { destinations: 43, experiences: 12, journal: 32 };

t("llms: every claim true against the built site passes",
  llmsClaimMismatches(LLMS, TRUTH).length, 0);

t("llms: one destination page added and the file is now wrong",
  llmsClaimMismatches(LLMS, { ...TRUTH, destinations: 44 }).length, 1);

t("llms: M7 landing all 26 destination pages is caught",
  llmsClaimMismatches(LLMS, { ...TRUTH, destinations: 69 })[0],
  "destinations: llms.txt claims 43, the built site has 69");

t("llms: a new journal post is caught",
  llmsClaimMismatches(LLMS, { ...TRUTH, journal: 33 }).length, 1);

t("llms: a new experience page is caught",
  llmsClaimMismatches(LLMS, { ...TRUTH, experiences: 13 }).length, 1);

t("llms: all three drifting reports all three",
  llmsClaimMismatches(LLMS, { destinations: 44, experiences: 13, journal: 33 }).length, 3);

t("llms: deleting the phrase does not silently disarm the check",
  llmsClaimMismatches("- [Destinations](https://www.hymtravel.com/destinations/): lots of guides",
    TRUTH).length, 3);

t("llms: the count must be the one in the phrase, not any number on the line",
  llmsClaimMismatches("- [Experiences](https://www.hymtravel.com/experiences/2026/): 12 trip types",
    TRUTH).length, 2);

/* ── hero stat rail (#94) ──
   The rail was a launch gate sitting at 0% that no check could see: the layout
   drops any stat without a value and hides the rail below 900px, so 42 of 43
   pages shipping one stat looked fine and built green.

   The multi-stat cases are not padding. The first version of this predicate
   used a non-greedy regex for the rail, stopped at the first nested </div> and
   reported ONE stat on a page carrying three -- which would have passed every
   page in the site while checking nothing. */

const hStat = (label, val) =>
  `<div><span class="dest-hero__stat-label">${label}</span>` +
  `<div class="dest-hero__stat-val">${val}</div></div>`;
const hRail = (...stats) =>
  `<section class="dest-hero"><div class="dest-hero__content">` +
  `<div class="dest-hero__left"><h1>x</h1></div>` +
  `<div class="dest-hero__right">${stats.join("")}</div></div></section>`;

t("rail: the shipped two-stat shape reports both",
  heroStatLabels(hRail(hStat("Best Season", "July – October"),
                       hStat("Best For", "Migration<br>&amp; Big Cats"))).join("|"),
  "Best Season|Best For");

t("rail: a third stat is not swallowed by the first nested </div>",
  heroStatLabels(hRail(hStat("Best Season", "a"), hStat("Best For", "b"),
                       hStat("Flight Time", "c"))).length, 3);

t("rail: the pre-#94 one-stat page is caught",
  heroStatLabels(hRail(hStat("Best Season", "July – October"))).includes("Best For"), false);

t("rail: a page that lost its rail entirely reports nothing",
  heroStatLabels("<section class=\"dest-hero\"><h1>x</h1></section>").length, 0);

t("rail: labels come back in document order",
  heroStatLabels(hRail(hStat("Best For", "b"), hStat("Best Season", "a")))[0], "Best For");

t("rail: markup inside a label does not leak into the name",
  heroStatLabels(hRail(hStat("Best&nbsp;For", "x")))[0], "Best For");

/* ── page-length (CONTENT-STANDARDS § 3.4) ──
   The M7 destination set was drafted at 3,636–4,087 words against a 3,500
   ceiling and every page built green, because nothing measured length. These
   fixtures pin what is counted, which is the whole difficulty: the breadcrumb
   and hero are layout output, not authored copy, and they add ~108 words to
   every destination page. Counting them makes an honest 3,402-word page fail
   a ceiling written against the standard's own number.

   The nesting cases are not padding. The breadcrumb is a div inside a div and
   the body is sections inside sections, so a non-greedy strip would end at the
   first close and leak the rest of the trail into the count — the same bug the
   hero-stat-rail predicate shipped with and that innerOf exists to prevent. */

const wds = (n, w = "word") => Array.from({ length: n }, () => w).join(" ");
const crumbs = (...names) =>
  `<div class="breadcrumb"><div class="breadcrumb__inner">` +
  names.map((n, i) => i < names.length - 1
    ? `<a class="breadcrumb__link" href="/x/">${n}</a><span class="breadcrumb__sep">&rsaquo;</span>`
    : `<span class="breadcrumb__current">${n}</span>`).join("") +
  `</div></div>`;
const dHero = `<section class="dest-hero"><div class="dest-hero__bg"></div>` +
  `<div class="dest-hero__content"><div class="dest-hero__left"><h1>India</h1>` +
  `<p class="dest-hero__sub">${wds(60, "herosub")}</p></div>` +
  `<div class="dest-hero__right"><div><span class="dest-hero__stat-label">Best Season</span></div></div>` +
  `</div></section>`;
/* Body sections nest, exactly as the real pages do. */
const dBody = (n) =>
  `<section class="intro-section"><div><p>${wds(n)}</p></div></section>` +
  `<section class="page-faq"><div class="pf-item"><div class="pf-a">${wds(10, "answer")}</div></div></section>`;
const destPage = (n, trail = ["Home", "Destinations", "Asia", "India"]) =>
  `<body><nav>${wds(25, "navlink")}</nav><main>` + crumbs(...trail) + dHero + dBody(n) +
  `</main><footer>${wds(40, "footlink")}</footer></body>`;

t("length: counts inside <main> only — nav and footer are not the page's copy",
  bodyWords(destPage(100)), 110);

t("length: the breadcrumb is layout output and does not count",
  bodyWords(destPage(100)) === bodyWords(
    destPage(100, ["Home", "Destinations", "Caribbean & Mexico", "Riviera Maya & Los Cabos"])), true);

/* The leak text sits AFTER the inner </div> and before the outer one — the
   only position where innerOf and a non-greedy regex disagree. With the text
   inside the nested div (the obvious way to write this) both implementations
   return 30 and the fixture pins nothing. */
t("length: a nested div inside the breadcrumb does not leak crumbs into the count",
  bodyWords(`<body><main><div class="breadcrumb"><div class="breadcrumb__inner">` +
    `<a class="breadcrumb__link">Home</a></div>${wds(50, "leak")}</div>` +
    `<p>${wds(30)}</p></main></body>`), 30);

t("length: the hero is layout output and does not count",
  bodyWords(`<body><main>${dHero}<p>${wds(30)}</p></main></body>`), 30);

t("length: a nested section inside the hero does not truncate the strip",
  bodyWords(`<body><main><section class="dest-hero"><section>${wds(10, "inner")}</section>` +
    `${wds(50, "leak")}</section><p>${wds(30)}</p></main></body>`), 30);

t("length: nested body sections are counted whole, not to the first </section>",
  bodyWords(`<body><main><section class="a"><section class="b">${wds(40)}</section>` +
    `${wds(20)}</section></main></body>`), 60);

/* The chrome strip runs against the region innerOf returned, so a <main> read
   with a non-greedy regex would hand it a truncated page. </main> is unique on
   a real page, which is exactly why this needs a fixture rather than trust:
   nothing on the site would show the difference. */
t("length: the strip reads the whole <main>, not up to a nested close",
  bodyWords(`<body><main><section class="dest-hero"><div>x</div></section>` +
    `<div class="wrap"></div>${wds(45)}</main></body>`), 45);

t("length: comments and scripts are not shipped copy",
  bodyWords(`<body><main><!-- ${wds(80, "NEEDSMARK")} --><script>${wds(80, "js")}</script>` +
    `<p>${wds(30)}</p></main></body>`), 30);

t("length: a page with no <main> reports that as its own cause",
  bodyWords("<body><p>x</p></body>"), "no-main");

/* The failure this check exists for, at the real numbers. India ships 3,225
   words of copy; the M7 drafts came in around 4,000. */
t("length: an India-sized page is under the 3,500 ceiling",
  bodyWords(destPage(3215)) <= 3500, true);

t("length: an M7-sized draft is over the ceiling — the check goes red",
  bodyWords(destPage(4030)) > 3500, true);

t("length: the ceiling is not passed by padding the hero instead",
  bodyWords(`<body><main>` + crumbs("Home", "Destinations", "Asia", "India") +
    `<section class="dest-hero">${wds(4000, "hero")}</section>` +
    dBody(100) + `</main></body>`) > 3500, false);

/* crumbTrail is how a regional hub is told from a country page, so the
   check must not fire on the nine hubs. A slug list would have drifted. */
t("length: a country page has four crumbs",
  crumbTrail(destPage(10)).join("|"), "Home|Destinations|Asia|India");

t("length: a regional hub has three, so page-length skips it",
  crumbTrail(destPage(10, ["Home", "Destinations", "Africa"])).length, 3);

t("length: entities in a crumb decode to the visible name",
  crumbTrail(destPage(10, ["Home", "Destinations", "Caribbean &amp; Mexico", "Jamaica"]))[2],
  "Caribbean &amp; Mexico");

t("length: a page with no breadcrumb yields no trail rather than throwing",
  crumbTrail("<body><main><p>x</p></main></body>").length, 0);

/* ── dead inline handlers (#104) ──
   Reproduces the shipped bug: a share button calling a function nothing
   defines. The false-positive cases matter as much as the true one — a check
   that cries wolf on `window.location.href='/x/'` gets its finding ignored,
   and there are 35 of those on the site. */

const SHARE_BTN = '<button class="share-btn" aria-label="Copy link" ' +
  'onclick="copyLink()"><svg></svg></button>';

t("handlers: the exact shipped bug is caught",
  undefinedInlineHandlers(SHARE_BTN)[0].name, "copyLink");

t("handlers: it counts every call site on the page, not just the first",
  undefinedInlineHandlers(SHARE_BTN + SHARE_BTN)[0].count, 2);

t("handlers: defining it in an inline script clears it",
  undefinedInlineHandlers(
    "<script>function copyLink(){}</script>" + SHARE_BTN).length, 0);

t("handlers: window.copyLink = ... also counts as defined",
  undefinedInlineHandlers(
    "<script>window.copyLink = function(){}</script>" + SHARE_BTN).length, 0);

t("handlers: const arrow form also counts as defined",
  undefinedInlineHandlers(
    "<script>const copyLink = () => {}</script>" + SHARE_BTN).length, 0);

/* Not this check's business either way — a member expression resolves at
   runtime. The 35 pages that shipped this exact shape are gone (#100); it is
   `inlineHandlers` below that catches the attribute itself. */
t("handlers: a member expression is not a bare call",
  undefinedInlineHandlers(
    `<div onclick="window.location.href='/plan-your-trip/'">x</div>`).length, 0);

t("handlers: a qualified method call is not ours to resolve",
  undefinedInlineHandlers(`<button onclick="history.back()">x</button>`).length, 0);

t("handlers: control-flow keywords are not function calls",
  undefinedInlineHandlers(
    `<button onclick="if(x){go()}">x</button>`).map((h) => h.name).join(","), "go");

t("handlers: callable browser globals are allowed, unknown bare calls are not",
  undefinedInlineHandlers(
    `<button onclick="alert('hi');f()">x</button>`).map((h) => h.name).join(","), "f");

/* A bare identifier PASSED to something is not a call, so it is not this
   check's business — resolving it would need real scope analysis. */
t("handlers: an identifier passed as an argument is not treated as a call",
  undefinedInlineHandlers(
    `<button onclick="setTimeout(whatever,1)">x</button>`).length, 0);

t("handlers: two different missing functions are reported separately",
  undefinedInlineHandlers(
    `<button onclick="copyLink()">a</button><button onclick="shareArticle('facebook')">b</button>`
  ).length, 2);

t("handlers: a page with no inline handlers at all is clean",
  undefinedInlineHandlers("<button class=\"share-btn\" data-share=\"copy\"></button>").length, 0);

/* ── linkless article cards (#106) ──
   The shipped shape: a card whose read element is a <span>, not an <a>. Seven
   of these were live on /travel-journal/ and nothing could see them, because
   internal-links only validates hrefs that exist and these had none. */

const jCard = (title, read) =>
  `<div class="article-card" data-category="x"><div class="article-card__image"></div>` +
  `<div class="article-card__body"><h3 class="article-card__title">${title}</h3>` +
  `<p class="article-card__excerpt">x</p>${read}</div></div>`;

const READ_LINK = `<a href="/travel-journal/kyoto-april-vs-november/" class="article-card__read">Read more</a>`;
const READ_SPAN = `<span class="article-card__read">Read more</span>`;

t("cards: a card that links is clean",
  linklessCards(jCard("Kyoto in April vs. November", READ_LINK)).length, 0);

t("cards: the exact shipped defect is caught, and named",
  linklessCards(jCard("The Case for Costa Rica with Teenagers", READ_SPAN))[0],
  "The Case for Costa Rica with Teenagers");

t("cards: one dead card among live ones is still found",
  linklessCards(jCard("A", READ_LINK) + jCard("B", READ_SPAN) + jCard("C", READ_LINK)).join(","), "B");

t("cards: all four phantoms would have been reported together",
  linklessCards(["French Riviera", "St. Barth's", "Costa Rica", "Burgundy"]
    .map((x) => jCard(x, READ_SPAN)).join("")).length, 4);

/* An external link is not an article link \u2014 the card must point into the
   site, or the ItemList schema still cannot see it. */
t("cards: an off-site link does not satisfy the check",
  linklessCards(jCard("X", `<a href="https://example.com/">Read more</a>`)).length, 1);

t("cards: a card with no title still reports rather than being skipped",
  linklessCards(`<div class="article-card"><span class="article-card__read">Read</span></div>`)[0],
  "(untitled card)");

/* The related-articles grid on every journal post uses this shape: the card IS
   the anchor. An earlier version of this predicate only looked INSIDE the card
   and reported all 86 of them as broken. */
t("cards: a card that IS the anchor counts as linked",
  linklessCards(`<a class="article-card" href="/travel-journal/x/"><h3 class="article-card__title">X</h3></a>`).length, 0);

t("cards: an anchor card with no href is still caught",
  linklessCards(`<a class="article-card"><h3 class="article-card__title">Y</h3></a>`)[0], "Y");

t("cards: a page with no article cards at all is clean",
  linklessCards("<main><p>no cards here</p></main>").length, 0);

/* ── inline handlers (#100) ──
   The 46 that shipped were all live and working, so `undefinedInlineHandlers`
   above — which only asks whether the named function exists — could not see a
   single one. This asks the other question: the attribute itself is what
   `script-src 'unsafe-inline'` has to permit, and #100 cannot drop that while
   any page carries one. */

t("inline: the shipped card pattern is caught",
  inlineHandlers(`<div class="article-card" onclick="window.location.href='/travel-journal/x/'">c</div>`)[0].name,
  "onclick");

t("inline: every occurrence on the page is counted, not just the first",
  inlineHandlers(`<button onclick="goTo(2)">a</button><button onclick="goTo(3)">b</button>`)[0].count, 2);

/* The whole point of the distinction: a handler calling a function that DOES
   exist is exactly as much of a CSP blocker as one calling a phantom. */
t("inline: a handler that resolves is still a handler",
  inlineHandlers(`<script>function goTo(){}</script><button onclick="goTo(2)">a</button>`).length, 1);

t("inline: names other than onclick are caught too",
  inlineHandlers(`<input onchange="x()"><body onload="y()">`).map((h) => h.name).sort().join(","),
  "onchange,onload");

t("inline: a single-quoted attribute counts",
  inlineHandlers(`<button onclick='goTo(2)'>a</button>`).length, 1);

t("inline: an unquoted attribute counts",
  inlineHandlers(`<button onclick=goTo(2)>a</button>`).length, 1);

/* This one caught a bug in itself on its first run against real output. The
   journal hub's pageCss is inlined into a <style> element, and its comment
   describes the handlers that were removed — so scanning the raw page reported
   the fix as the defect, on the one page the fix was largest. */
t("inline: a <style> body describing a handler is not a handler",
  inlineHandlers(`<style>/* was onclick="nav()" */ .a{color:red}</style>`).length, 0);

t("inline: a <script> body is not markup",
  inlineHandlers(`<script>var s = " onclick=x()";</script>`).length, 0);

t("inline: an HTML comment is not markup either",
  inlineHandlers(`<!-- <button onclick="x()">the old control</button> -->`).length, 0);

t("inline: the data-attribute replacement is clean",
  inlineHandlers(`<button type="button" class="btn-next" data-goto="2">Continue</button>`).length, 0);

t("inline: the stretched-link card that replaced the 35 is clean",
  inlineHandlers(
    `<div class="article-card" data-category="x">` +
    `<a href="/travel-journal/x/" class="article-card__read">Read more</a></div>`).length, 0);

t("inline: a page with no handlers at all reports nothing",
  inlineHandlers(`<main><a href="/plan-your-trip/">Ask Mark</a></main>`).length, 0);

/* ── field-maxlength (#74) ── */

/* The shipped defect, verbatim from dist/index.html before the fix. This is
   the fixture that proves the check would have caught the live bug; if it
   ever passes, the check has stopped seeing the newsletter. */
t("maxlength: the uncapped newsletter email input as it shipped on 94 pages",
  uncappedFields(`<input type="email" name="email" class="newsletter__input" placeholder="Your email address" required aria-label="Email address">`).length, 1);

t("maxlength: the same input capped is clean",
  uncappedFields(`<input type="email" name="email" class="newsletter__input" maxlength="254" placeholder="Your email address" required aria-label="Email address">`).length, 0);

t("maxlength: a capped textarea is clean",
  uncappedFields(`<textarea id="cfmsg" name="message" maxlength="3000" placeholder="Tell me" required></textarea>`).length, 0);

/* A textarea has no type attribute. A predicate keyed on type= would skip
   every textarea and pass the 3000-char message field vacuously. */
t("maxlength: an uncapped textarea is caught",
  uncappedFields(`<textarea id="cfmsg" name="message" required></textarea>`).length, 1);

t("maxlength: an input with no type is text, and is caught",
  uncappedFields(`<input id="dest-idea" placeholder="A place">`).length, 1);

/* False-positive guards: the three non-text inputs every form carries. */
t("maxlength: the hidden access_key input is not a field",
  uncappedFields(`<input type="hidden" name="access_key" value="94312057-04b8-44d8-a7a8-7cb083d999b8" />`).length, 0);

t("maxlength: the botcheck honeypot checkbox is not a field",
  uncappedFields(`<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">`).length, 0);

/* Plan Your Trip's steppers, verbatim: readonly, and no type at all. Without
   the readonly exemption the check ships red on the conversion path. */
t("maxlength: the readonly stepper display is exempt",
  uncappedFields(`<input class="stepper-val" id="adults" value="2" readonly>`).length, 0);

t("maxlength: a disabled input is exempt",
  uncappedFields(`<input type="text" id="x" disabled>`).length, 0);

t("maxlength: two uncapped fields on one page are two, not one",
  uncappedFields(`<input type="text" id="a"><input type="tel" id="b" maxlength="40"><textarea id="c"></textarea>`).length, 2);

t("maxlength: maxlength with spaces round the = still counts",
  uncappedFields(`<input type="text" id="a" maxlength = "100">`).length, 0);

t("maxlength: a page with no fields reports nothing",
  uncappedFields(`<main><p>No forms here.</p></main>`).length, 0);

/* ── img-ratio ── */

/* Header bytes, not fixture tables, for the dimension reader: a PNG IHDR and
   a JPEG with an APP0 segment before its SOF0, the shape every camera JPEG
   has. If the reader ever mis-parses, both go wrong here first. */
const pngHeader = (w, h) => {
  const b = Buffer.alloc(24);
  b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4);
  b.writeUInt32BE(13, 8); b.write("IHDR", 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20);
  return b;
};
const jpegHeader = (w, h) => Buffer.concat([
  Buffer.from([0xff, 0xd8]),
  Buffer.from([0xff, 0xe0, 0x00, 0x10]), Buffer.alloc(14),               // APP0, 16 bytes
  Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08]),                           // SOF0, precision 8
  Buffer.from([(h >> 8) & 0xff, h & 0xff, (w >> 8) & 0xff, w & 0xff]),  // height, then width
  Buffer.alloc(12),
]);

t("imageDims: reads a PNG IHDR",
  JSON.stringify(imageDims(pngHeader(256, 256))), JSON.stringify({ w: 256, h: 256 }));

t("imageDims: reads a JPEG SOF0 past an APP0 segment",
  JSON.stringify(imageDims(jpegHeader(1200, 800))), JSON.stringify({ w: 1200, h: 800 }));

t("imageDims: JPEG height comes before width in the frame header",
  imageDims(jpegHeader(1200, 800)).w, 1200);

t("imageDims: an unknown format is null, not a guess",
  imageDims(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);

const dims = (table) => (src) => table[src] ?? null;
const LOGO = { "/assets/logo.png": { w: 256, h: 256 }, "/assets/img/hero.jpg": { w: 1200, h: 800 } };

/* The shipped state, verbatim: 1254x1254 for a 256x256 file is the wrong
   NUMBER but the right RATIO. This check deliberately passes it, because the
   box it reserves is the right shape; the source was corrected regardless. */
t("img-ratio: the shipped 1254x1254 logo declaration is the right ratio, and passes",
  imgRatioMismatches(`<img src="/assets/logo.png" class="dest-hero__watermark" alt="" aria-hidden="true" width="1254" height="1254" decoding="async">`, dims(LOGO)).length, 0);

t("img-ratio: the nav logo at its rendered 52x52 passes for the same reason",
  imgRatioMismatches(`<img src="/assets/logo.png" class="nav__logo" alt="Hit Your Mark Travel" width="52" height="52">`, dims(LOGO)).length, 0);

t("img-ratio: exact intrinsic dimensions pass",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x" width="1200" height="800">`, dims(LOGO)).length, 0);

/* The regression this exists for: the file is swapped for a non-square one
   and 94 tags keep saying square. */
t("img-ratio: a square declaration for a 3:2 file is caught",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x" width="256" height="256">`, dims(LOGO)).length, 1);

t("img-ratio: the report names the src, the declaration and the truth",
  JSON.stringify(imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x" width="256" height="256">`, dims(LOGO))[0]),
  JSON.stringify({ src: "/assets/img/hero.jpg", declared: "256×256", real: "1200×800" }));

t("img-ratio: swapped width and height are caught",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x" width="800" height="1200">`, dims(LOGO)).length, 1);

t("img-ratio: a 1% rounding drift is tolerated",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x" width="600" height="401">`, dims(LOGO)).length, 0);

t("img-ratio: a query string on the src does not defeat the lookup",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg?v=2" alt="x" width="256" height="256">`, dims(LOGO)).length, 1);

/* Out of scope by design: each of these is someone else's check or nobody's. */
t("img-ratio: an image with no declared size is img-attrs' problem, not this one's",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="x">`, dims(LOGO)).length, 0);

t("img-ratio: an external src is not judged",
  imgRatioMismatches(`<img src="https://cdn.example/x.jpg" alt="x" width="1" height="1000">`, dims(LOGO)).length, 0);

t("img-ratio: a src the resolver cannot read is skipped, not failed",
  imgRatioMismatches(`<img src="/assets/img/missing.jpg" alt="x" width="1" height="1000">`, dims(LOGO)).length, 0);

t("img-ratio: two wrong tags on one page are two",
  imgRatioMismatches(`<img src="/assets/img/hero.jpg" alt="a" width="1" height="1"><img src="/assets/logo.png" alt="b" width="2" height="1">`, dims(LOGO)).length, 2);

/* ── csp-script-src (#100) ── */

/* The browser hashes script text after CRLF -> LF normalisation. Three of the
   site's ten inline bodies carry CR (home, Contact, Plan Your Trip - the
   conversion path). Hashing raw bytes there produces a value the browser will
   never accept, silently. So this is the fixture that matters most. */
t("csp: CRLF and LF bodies hash identically, as the browser sees them",
  cspScriptHash("var a = 1;\r\nvar b = 2;\r\n"), cspScriptHash("var a = 1;\nvar b = 2;\n"));

t("csp: a lone CR is normalised too",
  cspScriptHash("a\rb"), cspScriptHash("a\nb"));

t("csp: but the hash is not whitespace-insensitive - a changed body is a changed hash",
  cspScriptHash("var a = 1;\n") === cspScriptHash("var a = 1; \n"), false);

/* Known-answer: sha256 of the empty string, base64. If the encoding ever
   drifts from what a CSP header wants, this is the line that goes red. */
t("csp: the hash is base64 sha256 with the CSP prefix",
  cspScriptHash(""), "sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=");

t("csp: an inline script yields one hash",
  inlineScriptHashes(`<script>var x = 1;</script>`).length, 1);

t("csp: inline script extraction normalises CRLF through cspScriptHash",
  inlineScriptHashes(`<script>var a = 1;\r\nvar b = 2;\r\n</script>`).join(),
  inlineScriptHashes(`<script>var a = 1;\nvar b = 2;\n</script>`).join());

t("csp: type=module inline scripts are hashed like any other",
  inlineScriptHashes(`<script type="module">import x from "y";</script>`).length, 1);

t("csp: the same body twice on a page is one hash",
  inlineScriptHashes(`<script>a()</script><p>x</p><script>a()</script>`).length, 1);

t("csp: two different bodies are two hashes",
  inlineScriptHashes(`<script>a()</script><script>b()</script>`).length, 2);

/* script-src does not apply to a non-executable data block, and the site
   carries 305 of them. Hashing them would put 98+ dead hashes in the header
   and, worse, hide a real gap in the noise. */
t("csp: ld+json data blocks are not scripts and are not hashed",
  inlineScriptHashes(`<script type="application/ld+json">{"@type":"WebPage"}</script>`).length, 0);

t("csp: an external <script src> is host-matched, not hashed",
  inlineScriptHashes(`<script src="https://www.googletagmanager.com/gtag/js"></script>`).length, 0);

t("csp: attribute order and quoting do not change the ld+json exemption",
  inlineScriptHashes(`<script id="x" type='application/ld+json'>{}</script>`).length, 0);

const HT = `# comment
  Header set X-Frame-Options "SAMEORIGIN"
  Header always set Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self' 'sha256-AAA=' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; frame-src 'none'"
`;

t("csp: cspDirective pulls one directive's value from the Header line",
  cspDirective(HT, "Content-Security-Policy-Report-Only", "script-src"), "'self' 'sha256-AAA=' https://www.googletagmanager.com");

t("csp: cspDirective distinguishes directives that share a prefix",
  cspDirective(HT, "Content-Security-Policy-Report-Only", "frame-src"), "'none'");

t("csp: an absent header is null, not an empty string",
  cspDirective(HT, "Content-Security-Policy", "script-src"), null);

t("csp: an absent directive is null",
  cspDirective(HT, "Content-Security-Policy-Report-Only", "worker-src"), null);

/* ── cspHeaders: surviving the #100 flip, in both directions ──
   csp-script-src and serve-csp-enforcing.mjs both pinned the -Report-Only
   spelling. #100 renames the header to enforcing and its own rollback renames
   it back, so each direction silently disabled the one check standing between
   an edited inline script and a dead page. The first two fixtures are that
   flip; before this change the enforcing one returned nothing. */
const HT_ENFORCING = HT.replace("Content-Security-Policy-Report-Only", "Content-Security-Policy");

t("cspHeaders: the report-only header is found",
  cspHeaders(HT).map((h) => h.name).join(), "Content-Security-Policy-Report-Only");

t("cspHeaders: the ENFORCING header is found — #100's flip",
  cspHeaders(HT_ENFORCING).map((h) => h.name).join(), "Content-Security-Policy");

/* The prefix trap, and why the trailing \s+" in the pattern is load-bearing:
   "Content-Security-Policy" is a strict prefix of the report-only spelling, so
   a looser match reports the enforcing header on a report-only file — the
   check would then pass while claiming the wrong mode. */
t("cspHeaders: report-only is not also reported as enforcing",
  cspHeaders(HT).length, 1);

t("cspHeaders: a file with neither header yields nothing",
  cspHeaders(`  Header set X-Frame-Options "SAMEORIGIN"`).length, 0);

/* Both at once is a half-finished flip. A browser enforces one and reports on
   the other, so two policies that can disagree ship together. */
t("cspHeaders: both headers at once are both reported",
  cspHeaders(HT + HT_ENFORCING).map((h) => h.name).join(),
  "Content-Security-Policy,Content-Security-Policy-Report-Only");

/* Enforcing first, so a caller taking [0] prefers the header that blocks. */
t("cspHeaders: enforcing sorts before report-only",
  cspHeaders(HT + HT_ENFORCING)[0].name, "Content-Security-Policy");

/* ── the SAME name twice, which one .exec per name could not see ──
   Apache documents `Header set` as replacing any previous header of that
   name, so the LAST line ships. Reporting one meant the verifier diffed
   dist's hashes against a policy the browser throws away — and a policy
   missing those hashes could deploy green. Both consumers already refuse a
   count above 1; they just never got one. */
const HT_DUP_ENFORCING = HT_ENFORCING +
  `\n  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'"\n`;

t("cspHeaders: two ENFORCING headers are both reported, not collapsed to one",
  cspHeaders(HT_DUP_ENFORCING).length, 2);

t("cspHeaders: two REPORT-ONLY headers are both reported too",
  cspHeaders(HT + `\n  Header always set Content-Security-Policy-Report-Only "default-src 'self'"\n`).length, 2);

/* The one that matters: the policy Apache keeps is the last, and it is not
   the one [0] returns — so a caller reading only [0] would validate the
   wrong policy. The count is what stops it. */
t("cspHeaders: the duplicate's differing policy is visible, not hidden",
  cspHeaders(HT_DUP_ENFORCING).at(-1).policy, "default-src 'self'; script-src 'self'");

t("cspHeaders: the policy value comes back with the name",
  cspHeaders(HT_ENFORCING)[0].policy.startsWith("default-src 'self'"), true);

/* The whole point: the directive lookup keeps working after the rename. */
t("csp: script-src is still readable once the header is enforcing",
  cspDirective(HT_ENFORCING, cspHeaders(HT_ENFORCING)[0].name, "script-src"),
  "'self' 'sha256-AAA=' https://www.googletagmanager.com");

t("csp: drift - a needed hash the header lacks is missing",
  cspScriptSrcDrift("'self' 'sha256-AAA='", ["sha256-AAA=", "sha256-BBB="]).missing.join(","), "sha256-BBB=");

t("csp: drift - a listed hash no page needs is stale",
  cspScriptSrcDrift("'self' 'sha256-AAA=' 'sha256-OLD='", ["sha256-AAA="]).stale.join(","), "sha256-OLD=");

t("csp: drift - an exact match is clean",
  JSON.stringify(cspScriptSrcDrift("'self' 'sha256-AAA=' 'sha256-BBB=' https://x", ["sha256-BBB=", "sha256-AAA="])),
  JSON.stringify({ missing: [], stale: [], unsafeInline: false }));

/* Any hash present makes a CSP2 browser ignore 'unsafe-inline'. Leaving it in
   alongside hashes reads as permissive and is not - so it is reported. */
t("csp: drift - 'unsafe-inline' alongside hashes is flagged",
  cspScriptSrcDrift("'self' 'unsafe-inline' 'sha256-AAA='", ["sha256-AAA="]).unsafeInline, true);

t("csp: drift - a host source is neither missing nor stale",
  cspScriptSrcDrift("'self' https://www.googletagmanager.com 'sha256-AAA='", ["sha256-AAA="]).stale.length, 0);

/* ── analytics-host-gate ── */

const GA = (body) => `<script>${body}</script>`;
const GATE = `if (location.hostname !== 'www.hymtravel.com') return;`;
const LOAD = `var s=document.createElement('script');s.src='https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX';document.head.appendChild(s);function gtag(){dataLayer.push(arguments)}`;

t("gate: the shipped shape - gate then gtag - is not flagged",
  analyticsUngated(GA(`(function(){ ${GATE} ${LOAD} })();`)), false);

t("gate: gtag with no gate at all is flagged",
  analyticsUngated(GA(`(function(){ ${LOAD} })();`)), true);

t("gate: an INVERTED gate (=== instead of !==) is flagged",
  analyticsUngated(GA(`(function(){ if (location.hostname === 'www.hymtravel.com') return; ${LOAD} })();`)), true);

t("gate: a gate on the wrong host is flagged",
  analyticsUngated(GA(`(function(){ if (location.hostname !== 'staging.example.com') return; ${LOAD} })();`)), true);

t("gate: a gate that does not return is flagged",
  analyticsUngated(GA(`(function(){ if (location.hostname !== 'www.hymtravel.com') console.log('x'); ${LOAD} })();`)), true);

t("gate: double quotes and a braced return are still the gate",
  analyticsUngated(GA(`if (location.hostname !== "www.hymtravel.com") { return; } ${LOAD}`)), false);

t("gate: a measurement ID alone counts as analytics",
  analyticsUngated(GA(`var id = 'G-ABC123DEF';`)), true);

t("gate: a page with no analytics is not flagged",
  analyticsUngated(`<script>document.documentElement.classList.add('js-accordion');</script>`), false);

t("gate: text outside <script> is not analytics",
  analyticsUngated(`<p>We use gtag( for analytics on G-XXXXXXXXXX.</p>`), false);

/* ── accordion-noscript (P0-1) ── */

t("accordion: the shipped scoped hide rule is clean",
  unscopedAccordionHides(`.js-accordion .pf-a{display:none}.js-accordion .pf-item.open .pf-a{display:block}`).length, 0);

/* The F1 defect verbatim: the answer hidden with no scope, so a crawler and
   a JS-off reader see nothing. */
t("accordion: an unscoped .pf-a hide is caught",
  unscopedAccordionHides(`.pf-a{display:none}`).length, 1);

t("accordion: an unscoped .faq-a hide is caught",
  unscopedAccordionHides(`.faq-a { display: none; }`).length, 1);

t("accordion: display:block on the answer is not a hide",
  unscopedAccordionHides(`.pf-a{display:block}`).length, 0);

t("accordion: hiding something else without the scope is fine",
  unscopedAccordionHides(`.journal-more__btn{display:none}`).length, 0);

t("accordion: one unscoped selector in a comma list is caught, the scoped one is not",
  unscopedAccordionHides(`.js-accordion .pf-a, .faq-a { display:none }`).join("|"), ".faq-a");

t("accordion: a rule inside @media is still checked",
  unscopedAccordionHides(`@media(max-width:900px){.pf-a{display:none}}`).length, 1);

t("accordion: a scoped rule inside @media is still clean",
  unscopedAccordionHides(`@media(max-width:900px){.js-accordion .pf-a{display:none}}`).length, 0);

t("accordion: .pf-answer is not .pf-a",
  unscopedAccordionHides(`.pf-answer{display:none}`).length, 0);

t("accordion: empty css reports nothing",
  unscopedAccordionHides(``).length, 0);

/* ── web3forms (#74) ── */

const KEY = "94312057-04b8-44d8-a7a8-7cb083d999b8";
const OTHER = "11111111-2222-4333-8444-555555555555";

/* Both shipped shapes, verbatim. */
t("web3forms: the Newsletter's hidden input yields the key",
  web3formsKeys(`<input type="hidden" name="access_key" value="${KEY}" />`).join(), KEY);

t("web3forms: Contact's formData.append yields the key",
  web3formsKeys(`formData.append('access_key', '${KEY}');`).join(), KEY);

t("web3forms: value-before-name attribute order still yields the key",
  web3formsKeys(`<input value="${KEY}" type="hidden" name="access_key">`).join(), KEY);

t("web3forms: the same key in both shapes on one page is one key",
  web3formsKeys(`<input type="hidden" name="access_key" value="${KEY}"><script>formData.append('access_key', '${KEY}')</script>`).length, 1);

/* The partial-rotation shape: two keys live at once. */
t("web3forms: two different keys on one page are two",
  web3formsKeys(`<input type="hidden" name="access_key" value="${KEY}"><script>formData.append('access_key', '${OTHER}')</script>`).length, 2);

t("web3forms: a uuid that is not an access_key is not a key",
  web3formsKeys(`<input type="hidden" name="session" value="${OTHER}">`).length, 0);

t("web3forms: a page with no form yields nothing",
  web3formsKeys(`<main><p>x</p></main>`).length, 0);

t("web3forms: the honeypot is seen",
  hasHoneypot(`<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">`), true);

t("web3forms: a missing honeypot is seen",
  hasHoneypot(`<input type="email" name="email">`), false);

t("web3forms: botcheck as a JS string is not the honeypot input",
  hasHoneypot(`<script>formData.append('botcheck', '')</script>`), false);

/* ── og:image:alt interpolation guard ──
   The og-image check's alt rules live inline in verify-deployment.mjs, but
   the one that caught a real bug is a predicate worth pinning here: an alt
   containing a stringified non-string. "Italy, [object Object]" shipped to
   43 pages because DestinationLayout's `region` is {label, href}, and
   "Africa, undefined" to the hubs that omit it. Both tags were present and
   non-empty, so nothing else could see them. */
const badInterpolation = (alt) => /\[object Object\]|\bundefined\b|\bNaN\b/.test(alt);

t("og-alt: the shipped [object Object] bug is caught",
  badInterpolation("Italy, [object Object]"), true);

t("og-alt: the shipped undefined bug is caught",
  badInterpolation("Africa, undefined"), true);

t("og-alt: NaN is caught",
  badInterpolation("Trip for NaN nights"), true);

t("og-alt: a correct two-part alt passes",
  badInterpolation("Italy, Europe"), false);

t("og-alt: a single-word alt passes",
  badInterpolation("Africa"), false);

t("og-alt: the crest plate's own alt passes",
  badInterpolation("Hit Your Mark Travel"), false);

/* Guard the guard: the \b anchors mean ordinary copy merely containing the
   letters must not fire. */
t("og-alt: a longer word containing the substring is not flagged",
  badInterpolation("Undefinedness as a theme"), false);

t("og-alt: an escaped ampersand is not an interpolation fault",
  badInterpolation("Safari &#38; Wildlife"), false);

/* -- place-card alt: region redundancy -----------------------------------
   The generator side, not a build gate. place-card-intake.mjs builds every
   destination card's alt from these, so a regression here ships silently into
   markup that no check reads back. Both directions are pinned: the shapes that
   MUST collapse, and the near misses that must keep their region.

   The old rule was string equality. It caught "Musandam Peninsula, Musandam
   Peninsula" and missed "Dubai, Emirate of Dubai" — which is why these exist.
*/
t("place-alt: an identical region collapses (the shape the old rule caught)",
  placeCardAlt("Musandam Peninsula", "Musandam Peninsula"), "Musandam Peninsula");

t("place-alt: an emirate wrapping its own city collapses",
  placeCardAlt("Dubai", "Emirate of Dubai"), "Dubai");

t("place-alt: a two-word city inside its emirate collapses",
  placeCardAlt("Abu Dhabi", "Emirate of Abu Dhabi"), "Abu Dhabi");

t("place-alt: a hyphenated region opening with the city collapses",
  placeCardAlt("Marrakech", "Marrakech-Safi"), "Marrakech");

/* Near misses. Every one of these regions carries information the card name
   does not, and a looser rule would eat all four. */
t("place-alt: a different word is kept",
  placeCardAlt("Doha", "Qatar"), "Doha, Qatar");

t("place-alt: a different emirate from the name is kept",
  placeCardAlt("Al Ain", "Emirate of Abu Dhabi"), "Al Ain, Emirate of Abu Dhabi");

t("place-alt: sharing a word is not containing the name",
  placeCardAlt("Cape Town", "Western Cape"), "Cape Town, Western Cape");

t("place-alt: a transliteration is not a containment",
  placeCardAlt("Fez", "Fès-Meknès"), "Fez, Fès-Meknès");

t("place-alt: an unrelated region is kept",
  placeCardAlt("Mahé", "Inner Granitic Islands"), "Mahé, Inner Granitic Islands");

/* Escaped source form is what the pages actually carry, and the fold must not
   change the output string — only the comparison. */
t("place-alt: an escaped ampersand survives into the alt unchanged",
  placeCardAlt("Aït Benhaddou &amp; the Valleys", "Drâa-Tafilalet"),
  "Aït Benhaddou &amp; the Valleys, Drâa-Tafilalet");

/* A word boundary, not a substring: "Ain" must not match inside "Spain". */
t("place-alt: a name embedded mid-word does not collapse",
  placeCardAlt("Ain", "Northern Spain"), "Ain, Northern Spain");

/* Reverse containment: the name contains the region. This is the commoner
   shape here, because so many cards are named "<place> & <its region>". The
   alt keeps the name either way. */
t("place-alt: a name ending in its own region collapses",
  placeCardAlt("Bay of Islands &amp; Northland", "Northland"),
  "Bay of Islands &amp; Northland");

t("place-alt: a name built on its region collapses",
  placeCardAlt("Aitutaki Lagoon", "Aitutaki"), "Aitutaki Lagoon");

t("place-alt: a two-word region inside the name collapses",
  placeCardAlt("Addo &amp; the Eastern Cape", "Eastern Cape"),
  "Addo &amp; the Eastern Cape");

t("place-alt: reverse containment survives accent folding",
  placeCardAlt("Galápagos &amp; Ecuador", "Ecuador"),
  "Galápagos &amp; Ecuador");

/* Reverse near misses. The word boundary is what stops these, and without it
   the first two would both eat a region that is genuinely informative. */
t("place-alt: a region sharing only a trailing word is kept",
  placeCardAlt("Essaouira &amp; the Coast", "Atlantic Coast"),
  "Essaouira &amp; the Coast, Atlantic Coast");

t("place-alt: a singular region does not match a plural in the name",
  placeCardAlt("Bay of Islands &amp; Northland", "Island"),
  "Bay of Islands &amp; Northland, Island");

t("place-alt: an unrelated region is still kept in the reverse direction",
  placeCardAlt("Masada &amp; the Dead Sea", "Judaean Desert"),
  "Masada &amp; the Dead Sea, Judaean Desert");

/* ── htaccess-headers ── */

const HT_GOOD = `# a comment mentioning immutable, which must be ignored
AddDefaultCharset UTF-8
AddType image/avif .avif
AddType image/webp .webp
<IfModule mod_rewrite.c>
  RewriteRule ^terms-conditions/?$ https://www.hymtravel.com/terms-and-conditions/ [R=301,L,NE]
  RewriteRule ^trips/?$ https://www.hymtravel.com/travel-journal/ [R=301,L,NE]
  RewriteRule ^travel-journal/amanjiwo-field-report/?$ https://www.hymtravel.com/travel-journal/amanjiwo/ [R=301,L,NE]
  RewriteRule ^travel-journal/glacier-express-field-report/?$ https://www.hymtravel.com/travel-journal/glacier-express/ [R=301,L,NE]
  RewriteRule ^travel-journal/heli-ski-field-report/?$ https://www.hymtravel.com/travel-journal/heli-skiing/ [R=301,L,NE]
  RewriteRule ^travel-journal/kentucky-derby-field-report/?$ https://www.hymtravel.com/travel-journal/kentucky-derby/ [R=301,L,NE]
  RewriteRule ^travel-journal/masters-field-report/?$ https://www.hymtravel.com/travel-journal/the-masters/ [R=301,L,NE]
  RewriteRule ^travel-journal/singita-grumeti-field-report/?$ https://www.hymtravel.com/travel-journal/singita-grumeti/ [R=301,L,NE]
  RewriteRule ^sitemap\\.xml$ /sitemap-index.xml [L]
  RewriteCond %{HTTP_HOST} ^hymtravel\\.com$ [NC]
  RewriteRule ^ https://www.hymtravel.com%{REQUEST_URI} [R=301,L]
</IfModule>
<IfModule mod_setenvif.c>
  SetEnvIf Host "hostingersite\\.com$" IS_STAGING=1
  SetEnvIfNoCase Host "^(www\\.)?hymtravel\\.com(?::[0-9]+)?$" IS_PROD=1
</IfModule>
<IfModule mod_headers.c>
  Header always set X-Robots-Tag "noindex, nofollow, noarchive, nosnippet" env=IS_STAGING
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" env=IS_PROD
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(), browsing-topics=()"
  Header always set Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self' 'sha256-AAA=' https://www.googletagmanager.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.web3forms.com https://www.google-analytics.com https://challenges.cloudflare.com; form-action 'self' https://api.web3forms.com; frame-ancestors 'self'; frame-src https://challenges.cloudflare.com; base-uri 'self'; object-src 'none'"
  <FilesMatch "\\.(jpg|jpeg|png|webp|avif|svg|woff2?)$">
    Header set Cache-Control "public, max-age=2592000, no-transform"
  </FilesMatch>
  <FilesMatch "\\.[A-Za-z0-9_-]{8}\\.(css|js)$">
    Header set Cache-Control "public, max-age=31536000, immutable, no-transform"
  </FilesMatch>
</IfModule>`;

t("htaccess: a complete file is clean",
  htaccessGaps(HT_GOOD).length, 0);

t("htaccess: missing AVIF MIME mapping is caught under nosniff",
  htaccessGaps(HT_GOOD.replace("AddType image/avif .avif\n", "")).length, 1);

t("htaccess: the verifier cannot skip the configured production site",
  rawHtaccessGaps(HT_GOOD).length, 1);

t("htaccess: a missing UTF-8 default charset is caught",
  htaccessGaps(HT_GOOD.replace("AddDefaultCharset UTF-8\n", "")).length, 1);

t("htaccess: a non-UTF-8 default charset is caught",
  htaccessGaps(HT_GOOD.replace("AddDefaultCharset UTF-8", "AddDefaultCharset ISO-8859-1")).length, 1);

t("htaccess: a missing legacy redirect is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*RewriteRule \^trips.*$/m, "")).length, 1);

t("htaccess: a missing renamed-journal redirect is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*RewriteRule \^travel-journal\/masters-field-report.*$/m, "")).length, 1);

t("htaccess: a renamed-journal redirect pointing back at the old slug is caught",
  htaccessGaps(HT_GOOD.replace("https://www.hymtravel.com/travel-journal/the-masters/", "https://www.hymtravel.com/travel-journal/masters-field-report/")).length, 1);

t("htaccess: a legacy redirect with the wrong target is caught",
  htaccessGaps(HT_GOOD.replace("https://www.hymtravel.com/travel-journal/", "https://www.hymtravel.com/")).length, 1);

t("htaccess: a temporary legacy redirect is caught",
  htaccessGaps(HT_GOOD.replace("[R=301,L,NE]", "[R=302,L,NE]")).length, 1);

t("htaccess: a missing conventional sitemap alias is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*RewriteRule \^sitemap.*$/m, "")).length, 1);

t("htaccess: a redirecting sitemap alias is rejected",
  htaccessGaps(HT_GOOD.replace("/sitemap-index.xml [L]", "/sitemap-index.xml [R=301,L]")).length, 1);

t("htaccess: a non-terminating sitemap alias is caught",
  htaccessGaps(HT_GOOD.replace("/sitemap-index.xml [L]", "/sitemap-index.xml [NC]")).length, 1);

t("htaccess: legacy redirects below structural rules are caught",
  htaccessGaps(HT_GOOD
    .replace(/^\s*RewriteRule \^(?:terms-conditions|trips).*\n/gm, "")
    .replace("</IfModule>", `  RewriteRule ^terms-conditions/?$ https://www.hymtravel.com/terms-and-conditions/ [R=301,L,NE]
  RewriteRule ^trips/?$ https://www.hymtravel.com/travel-journal/ [R=301,L,NE]
</IfModule>`)).length, 2);

/* THE false-positive guard. `immutable` appears 4x in the real file today and
   every one is a comment explaining why it was removed (#107). A predicate
   over raw text reports the fix as the defect — the trap inline-handler hit. */
t("htaccess: `immutable` inside a comment is not a Cache-Control value",
  htaccessGaps(HT_GOOD.replace("# a comment mentioning immutable, which must be ignored",
    "# NOT `immutable`, deliberately (#107). `immutable` promises the bytes never change.")).length, 0);

t("htaccess: a commented-out Header line does not satisfy the check",
  htaccessGaps(HT_GOOD.replace(`  Header set X-Frame-Options "SAMEORIGIN"`,
    `  # Header set X-Frame-Options "SAMEORIGIN"`)).length, 1);

/* #107, reproduced exactly: immutable is unsafe on stable image URLs. */
t("htaccess: immutable on stable assets is caught",
  htaccessGaps(HT_GOOD.replace(`"public, max-age=2592000, no-transform"`,
    `"public, max-age=31536000, immutable"`)).length, 3);   // unsafe scope, bad immutable policy, and no no-transform

t("htaccess: the hashed immutable rule is required",
  htaccessGaps(HT_GOOD.replace(`  <FilesMatch "\\.[A-Za-z0-9_-]{8}\\.(css|js)$">
    Header set Cache-Control "public, max-age=31536000, immutable, no-transform"
  </FilesMatch>
`, "")).length, 1);

t("htaccess: immutable is rejected under a broad CSS/JS scope",
  htaccessGaps(HT_GOOD.replace("\\.[A-Za-z0-9_-]{8}\\.(css|js)$", "\\.(css|js)$")).length, 2);

t("htaccess: a Cache-Control without no-transform is caught (#95)",
  htaccessGaps(HT_GOOD.replace(`, no-transform"`, `"`)).length, 1);

/* The two CSP entries that fail SILENTLY once #100 flips to enforcing. */
t("htaccess: dropping api.web3forms.com from connect-src is caught",
  htaccessGaps(HT_GOOD.replace("connect-src 'self' https://api.web3forms.com", "connect-src 'self'")).length, 1);

t("htaccess: dropping frame-src entirely is caught",
  htaccessGaps(HT_GOOD.replace("frame-src https://challenges.cloudflare.com; ", "")).length, 1);

/* The pre-Turnstile value. A CAPTCHA has to REPLACE 'none', and a file that
   still says 'none' has a widget that cannot render its challenge iframe
   under an enforcing policy — the exact half-fix #74 warned about. */
t("htaccess: frame-src still 'none' is caught (the Turnstile half-fix)",
  htaccessGaps(HT_GOOD.replace("frame-src https://challenges.cloudflare.com; ", "frame-src 'none'; ")).length, 1);

t("htaccess: a missing security header is caught",
  htaccessGaps(HT_GOOD.replace(`  Header set X-Content-Type-Options "nosniff"\n`, "")).length, 1);

t("htaccess: a security header with the WRONG value is caught",
  htaccessGaps(HT_GOOD.replace(`"SAMEORIGIN"`, `"ALLOWALL"`)).length, 1);

/* The header is inert without the SetEnvIf that arms it. */
t("htaccess: deleting the SetEnvIf while keeping X-Robots-Tag is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*SetEnvIf.*$/m, "")).length, 1);

t("htaccess: deleting the staging X-Robots-Tag is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*Header always set X-Robots-Tag.*$/m, "")).length, 1);

/* No CSP reports its absence once, not eleven missing directives. */
t("htaccess: no CSP header at all is one offender, not eleven",
  htaccessGaps(HT_GOOD.replace(/^\s*Header always set Content-Security-Policy-Report-Only.*$/m, "")).length, 1);

t("htaccess: an ENFORCING CSP satisfies the check as well as report-only",
  htaccessGaps(HT_GOOD.replace("Content-Security-Policy-Report-Only", "Content-Security-Policy")).length, 0);

/* ── HSTS (#79) ──
   Driven red against each shape it can actually ship in. The first is the
   state of the file before this check existed, so it is the one that proves
   the check can go red at all rather than merely staying green. */
t("htaccess: the pre-#79 file, with no HSTS at all, is caught twice",
  htaccessGaps(HT_GOOD
    .replace(/^\s*Header always set Strict-Transport-Security.*$/m, "")
    .replace(/^\s*SetEnvIfNoCase Host "\^\(www.*IS_PROD=1$/m, "")).length, 2);

t("htaccess: deleting only the HSTS header is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*Header always set Strict-Transport-Security.*$/m, "")).length, 1);

/* The silent one: env=IS_PROD with nothing arming IS_PROD sends the header
   to nobody, and greps for "Strict-Transport-Security" still find it. */
t("htaccess: an HSTS header whose SetEnvIf is gone is caught",
  htaccessGaps(HT_GOOD.replace(/^\s*SetEnvIfNoCase Host "\^\(www.*IS_PROD=1$/m, "")).length, 1);

/* The deployment matcher is validated against Astro's configured site, not
   against another hymtravel.com literal hidden in the verifier. A wholly
   foreign site disagrees with the .htaccess twice over — the IS_PROD matcher
   and the canonical-host rewrite — and both are real, so both are reported. */
t("htaccess: a matcher that drifts from the configured production site is caught",
  htaccessGaps(HT_GOOD, "https://www.example.com").length, 2);

t("htaccess: the drift names the IS_PROD matcher…",
  htaccessGaps(HT_GOOD, "https://www.example.com").some((g) => g.includes("IS_PROD host matcher")), true);

t("htaccess: …and the canonical-host rewrite",
  htaccessGaps(HT_GOOD, "https://www.example.com").some((g) => g.includes("canonical-host rewrite")), true);

t("htaccess: a case-sensitive production matcher is caught",
  htaccessGaps(HT_GOOD.replace("SetEnvIfNoCase Host", "SetEnvIf Host")).length, 1);

t("htaccess: a production matcher that rejects an explicit port is caught",
  htaccessGaps(HT_GOOD.replace("(?::[0-9]+)?", "")).length, 1);

/* Unscoping it is a regression, not a simplification: it would pin the
   Hostinger preview host to HTTPS on a certificate this repo does not own. */
t("htaccess: dropping env=IS_PROD so HSTS goes to every host is caught",
  htaccessGaps(HT_GOOD.replace(` "max-age=31536000; includeSubDomains" env=IS_PROD`, ` "max-age=31536000; includeSubDomains"`)).length, 1);

t("htaccess: preload is refused even at the correct max-age",
  htaccessGaps(HT_GOOD.replace(`"max-age=31536000; includeSubDomains"`, `"max-age=31536000; includeSubDomains; preload"`)).length, 1);

/* The value is pinned exactly, so changing it in the .htaccess alone — up,
   down, or by dropping includeSubDomains — must fail rather than ship a
   policy the checks never saw. */
t("htaccess: changing max-age in the .htaccess alone is caught",
  htaccessGaps(HT_GOOD.replace(`"max-age=31536000; includeSubDomains"`, `"max-age=63072000; includeSubDomains"`)).length, 1);

t("htaccess: dropping includeSubDomains in the .htaccess alone is caught",
  htaccessGaps(HT_GOOD.replace(`"max-age=31536000; includeSubDomains"`, `"max-age=31536000"`)).length, 1);

/* The 1-day ramp value that shipped at cutover must now read as a
   regression, not as the expected string. */
t("htaccess: the retired 1-day ramp value is caught",
  htaccessGaps(HT_GOOD.replace(`"max-age=31536000; includeSubDomains"`, `"max-age=86400"`)).length, 1);

/* ── The APPENDED shapes, which first-match-only reading let through ──
   These two are the genuine zero-gap holes: `Header set` is last-wins and
   Apache evaluates every SetEnvIf, so a second line is the one that decides
   what ships. Deleting a line was covered; adding one was not. Both reach
   the duplicate-COUNT branch, which is the mechanism being pinned here —
   the shape of the appended line is deliberately irrelevant to them. */
t("htaccess: a second, unscoped HSTS header is caught",
  htaccessGaps(HT_GOOD +
    `\n  Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"\n`).length, 1);

t("htaccess: a second SetEnvIf arming IS_PROD on the preview host is caught",
  htaccessGaps(HT_GOOD +
    `\n  SetEnvIfNoCase Host "hostingersite\\.com$" IS_PROD=1\n`).length, 1);

/* The env name is terminated, so a rename on the header line alone — which
   leaves nothing arming the variable — no longer reads as shipped. */
t("htaccess: an env name nothing arms is caught",
  htaccessGaps(HT_GOOD.replace("env=IS_PROD", "env=IS_PRODUCTION")).length, 1);

/* Present but not `always` rides only the onsuccess table, so it is dropped
   on the 301s. It must fail, and the message must name `always` rather than
   claim the header is missing — the reader greps, finds it, and stops
   trusting the verifier. */
t("htaccess: HSTS without `always` is caught",
  htaccessGaps(HT_GOOD.replace("Header always set Strict-Transport-Security",
                               "Header set Strict-Transport-Security")).length, 1);

t("htaccess: and that failure names `always` instead of saying it is missing",
  htaccessGaps(HT_GOOD.replace("Header always set Strict-Transport-Security",
                               "Header set Strict-Transport-Security"))[0].includes("without `always`"), true);

/* ── Directive forms that a `set`-only, quoted-only reading missed ──
   mod_headers has add/append/merge/setifempty besides set, Apache accepts an
   unquoted SetEnvIf pattern and several assignments per line, and `env=`
   takes the whole token. Not all of these were zero-gap before: the
   single-line ones (`add`, `setifempty`, the unquoted or double-assigned
   arming line) already failed, and what changed is that the message now
   names the real defect instead of claiming the directive is missing. The
   env=IS_PROD tail anchor is the one that was genuinely unguarded. */
t("htaccess: a second HSTS line is caught by COUNT whatever action it uses",
  htaccessGaps(HT_GOOD +
    `\n  Header always add Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"\n`).length, 1);

t("htaccess: the only HSTS line using `add` instead of `set` is caught",
  htaccessGaps(HT_GOOD.replace("Header always set Strict-Transport-Security",
                               "Header always add Strict-Transport-Security")).length, 1);

t("htaccess: `setifempty` is refused the same way",
  htaccessGaps(HT_GOOD.replace("Header always set Strict-Transport-Security",
                               "Header always setifempty Strict-Transport-Security")).length, 1);

t("htaccess: a second arming line is caught by COUNT whatever its shape",
  htaccessGaps(HT_GOOD + `\n  SetEnvIfNoCase Host . IS_PROD=1\n`).length, 1);

/* …and it is the count that catches it, not the quoting — this is the
   distinction the three "appended" fixtures above pin. The shape check is
   proven separately by its single-line siblings below. */
t("htaccess: and a second arming line reports the count, not the shape",
  htaccessGaps(HT_GOOD + `\n  SetEnvIfNoCase Host . IS_PROD=1\n`)[0].includes("directives arm or clear IS_PROD"), true);

t("htaccess: the only arming line, unquoted, is caught",
  htaccessGaps(HT_GOOD.replace(/SetEnvIfNoCase Host "[^"]*" IS_PROD=1/,
                               "SetEnvIfNoCase Host . IS_PROD=1")).length, 1);

t("htaccess: a second assignment on the arming line is caught",
  htaccessGaps(HT_GOOD.replace("IS_PROD=1", "FOO=1 IS_PROD=1")).length, 1);

t("htaccess: a bare `SetEnv IS_PROD 1` counts as an arming directive",
  htaccessGaps(HT_GOOD + `\n  SetEnv IS_PROD 1\n`).length, 1);

/* The lone-line form, which DOES reach the shape check rather than the count. */
t("htaccess: a lone bare `SetEnv IS_PROD 1` is refused on shape",
  htaccessGaps(HT_GOOD.replace(/^\s*SetEnvIfNoCase Host "\^\(www.*IS_PROD=1$/m,
                               "  SetEnv IS_PROD 1"))[0].includes("is armed by a line that is not"), true);

/* `env=` takes the whole token, so IS_PROD.EXTRA is a DIFFERENT variable that
   nothing arms — production silently receives no HSTS. */
t("htaccess: a punctuation-suffixed env name is caught",
  htaccessGaps(HT_GOOD.replace("env=IS_PROD", "env=IS_PROD.EXTRA")).length, 1);

t("htaccess: trailing junk after env=IS_PROD is caught",
  htaccessGaps(HT_GOOD.replace("env=IS_PROD", "env=IS_PROD extra")).length, 1);

/* ── canonical host: `site` and the rewrite are one decision ──
   The (www\.)? matcher is unconditional, so HSTS covers both hosts whichever
   spelling `site` carries. What must NOT pass is the pair disagreeing: an
   apex `site` while this .htaccess still 301s the apex to www would point
   every canonical, og:url and sitemap URL at a host the server redirects
   away from. Nothing compared them before. */
t("htaccess: an apex `site` against a www-forcing rewrite is caught",
  htaccessGaps(HT_GOOD, "https://hymtravel.com").length, 1);

t("htaccess: and it is reported as the canonical-host mismatch, not the matcher",
  htaccessGaps(HT_GOOD, "https://hymtravel.com")[0].includes("canonical-host rewrite"), true);

t("htaccess: a rewrite pointing at a host that is not `site` is caught",
  htaccessGaps(HT_GOOD.replace("RewriteRule ^ https://www.hymtravel.com%{REQUEST_URI}",
                               "RewriteRule ^ https://cdn.hymtravel.com%{REQUEST_URI}")).length, 1);

t("htaccess: losing the canonical-host rewrite entirely is caught",
  htaccessGaps(HT_GOOD
    .replace(/^\s*RewriteCond %\{HTTP_HOST\}.*\n/m, "")
    .replace(/^\s*RewriteRule \^ https:\/\/www\.hymtravel\.com.*\n/m, "")).length, 1);

/* Same first-match-only hole as cspHeaders had: the second line is the one
   Apache keeps, so a duplicate must fail rather than have the directives
   checked against the dead policy above it. */
t("htaccess: the same CSP header set twice is caught",
  htaccessGaps(HT_GOOD +
    `\n  Header always set Content-Security-Policy-Report-Only "default-src 'self'"\n`).length, 1);

/* One of each name still passes htaccessGaps — csp-script-src is the check
   that refuses that, and it does. This pins the division of labour. */
t("htaccess: one of each CSP name is not this check's failure to report",
  htaccessGaps(HT_GOOD +
    `\n  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src https://api.web3forms.com; form-action https://api.web3forms.com; frame-ancestors 'self'; frame-src https://challenges.cloudflare.com; base-uri 'self'; object-src 'none'"\n`).length, 0);


/* ── The staging pair, counted the same way as the production one ──
   These two are strictly worse than the IS_PROD widening: an extra arming
   line puts `noindex, nofollow` on www.hymtravel.com and deindexes the whole
   site, and an appended X-Robots-Tag makes the preview host indexable, which
   is the one thing this block exists to prevent. A bare .test could not see
   either. */
t("htaccess: an appended SetEnvIf arming IS_STAGING on production is caught",
  htaccessGaps(HT_GOOD + `\n  SetEnvIf Host "." IS_STAGING=1\n`).length, 1);

t("htaccess: an appended X-Robots-Tag replacing the staging noindex is caught",
  htaccessGaps(HT_GOOD + `\n  Header always set X-Robots-Tag "index, follow" env=IS_STAGING\n`).length, 1);

t("htaccess: a lone IS_STAGING matcher widened off the preview host is caught",
  htaccessGaps(HT_GOOD.replace(`SetEnvIf Host "hostingersite\\.com$" IS_STAGING=1`,
                               `SetEnvIf Host "." IS_STAGING=1`)).length, 1);

/* ── The four security headers, counted for the same last-wins reason ── */
t("htaccess: an appended security header with a dangerous value is caught",
  htaccessGaps(HT_GOOD + `\n  Header set X-Frame-Options "ALLOWALL"\n`).length, 1);

t("htaccess: a security header using `add` instead of `set` is caught",
  htaccessGaps(HT_GOOD.replace(`Header set X-Frame-Options`, `Header add X-Frame-Options`)).length, 1);

/* ── Env arming beyond SetEnv*: mod_rewrite's [E=], BrowserMatch*, UnsetEnv ──
   The first two arm IS_PROD on every host, so HSTS ships on the preview
   domain. UnsetEnv is the mirror: it DISARMS it, so the header is sent to
   nobody while every grep for it still succeeds. */
t("htaccess: `UnsetEnv IS_PROD`, which makes HSTS inert, is caught",
  htaccessGaps(HT_GOOD + `\n  UnsetEnv IS_PROD\n`).length, 1);

t("htaccess: mod_rewrite's [E=IS_PROD:1] arming every host is caught",
  htaccessGaps(HT_GOOD + `\n  RewriteRule ^ - [E=IS_PROD:1]\n`).length, 1);

t("htaccess: BrowserMatchNoCase arming IS_PROD is caught",
  htaccessGaps(HT_GOOD + `\n  BrowserMatchNoCase . IS_PROD=1\n`).length, 1);

/* ── The canonical-host rule, read as a whole rather than half of it ──
   The condition decides whether the redirect fires at all, and the flags
   decide whether it is permanent. Checking only the destination host left
   both open on the one rule carrying the site's canonical-host decision. */
t("htaccess: a canonical-host condition matching no real host is caught",
  htaccessGaps(HT_GOOD.replace(`^hymtravel\\.com$`, `^retired\\.example$`)).length, 1);

t("htaccess: a canonical-host rewrite downgraded to 302 is caught",
  htaccessGaps(HT_GOOD.replace(`%{REQUEST_URI} [R=301,L]`, `%{REQUEST_URI} [R=302,L]`)).length, 1);

t("htaccess: a canonical-host rewrite targeting plain HTTP is caught",
  htaccessGaps(HT_GOOD.replace(`^ https://www.hymtravel.com%{REQUEST_URI}`,
                               `^ http://www.hymtravel.com%{REQUEST_URI}`)).length, 1);

/* Deleting the real pair is invisible to a first-match read as soon as ANY
   other host-conditional rule remains — and a real file has them. */
t("htaccess: losing the canonical pair while another host rule remains is caught",
  htaccessGaps(HT_GOOD.replace(
    `  RewriteCond %{HTTP_HOST} ^hymtravel\\.com$ [NC]\n  RewriteRule ^ https://www.hymtravel.com%{REQUEST_URI} [R=301,L]\n`,
    `  RewriteCond %{HTTP_HOST} ^old\\.example$ [NC]\n  RewriteRule ^ https://legacy.example%{REQUEST_URI} [R=301,L]\n`)).length, 1);

/* ── Apache block scope: a directive can be present and still not ship ── */
t("htaccess: HSTS moved inside a <FilesMatch> is caught",
  htaccessGaps(HT_GOOD.replace(
    `  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" env=IS_PROD\n`,
    `  <FilesMatch "\\.html$">\n    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains" env=IS_PROD\n  </FilesMatch>\n`)).length, 1);

t("htaccess: a misspelled <IfModule> container is caught per directive",
  htaccessGaps(HT_GOOD.replace("<IfModule mod_headers.c>", "<IfModule mod_header.c>"))
    .some((g) => g.includes("does not provide Header")), true);

/* The real file has TWO <IfModule mod_headers.c> blocks, so asserting one
   exists would miss a typo in the other — the container is checked per
   directive for exactly that reason. */
t("htaccess: a misspelled container is caught even when a correct one remains",
  htaccessGaps(HT_GOOD.replace("<IfModule mod_setenvif.c>", "<IfModule mod_setenvifs.c>"))
    .some((g) => g.includes("does not provide SetEnvIf")), true);

/* Apache joins a backslash-continued line before parsing, so a line-anchored
   read saw neither `Header` nor the header name and counted nothing. */
t("htaccess: a backslash-continued second HSTS directive is caught",
  htaccessGaps(HT_GOOD +
    `\n  Header always set \\\n    Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"\n`).length, 1);

/* ── False-positive guards: correct Apache that must NOT fail the build ──
   Each of these turned the build red on a file that ships exactly the header
   it is supposed to. That is worse than a missed shape: it teaches the reader
   the verifier is wrong, and the next real failure gets waved through. */
t("htaccess: `Header ALWAYS set` is correct Apache and stays green",
  htaccessGaps(HT_GOOD.replace("Header always set Strict-Transport-Security",
                               "Header ALWAYS set Strict-Transport-Security")).length, 0);

t("htaccess: a lowercase `setenvifnocase` is correct Apache and stays green",
  htaccessGaps(HT_GOOD.replace("SetEnvIfNoCase Host", "setenvifnocase Host")).length, 0);

/* …and the genuinely broken lowercase spelling still names the real defect
   rather than blaming the quoting. */
t("htaccess: a lowercase `setenvif` is still reported as the missing NoCase",
  htaccessGaps(HT_GOOD.replace("SetEnvIfNoCase Host", "setenvif Host"))[0]
    .includes("must use SetEnvIfNoCase"), true);

t("htaccess: a blank line between RewriteCond and RewriteRule stays green",
  htaccessGaps(HT_GOOD.replace(`^hymtravel\\.com$ [NC]\n`, `^hymtravel\\.com$ [NC]\n\n`)).length, 0);

t("htaccess: a second AND-ed RewriteCond on the canonical rule stays green",
  htaccessGaps(HT_GOOD.replace(`^hymtravel\\.com$ [NC]\n`,
                               `^hymtravel\\.com$ [NC]\n  RewriteCond %{REQUEST_URI} !^/health$\n`)).length, 0);

t("htaccess: an unrelated host rule above the canonical one stays green",
  htaccessGaps(HT_GOOD.replace(`  RewriteCond %{HTTP_HOST} ^hymtravel`,
    `  RewriteCond %{HTTP_HOST} !^(www\\.)?hymtravel\\.com$ [NC]\n  RewriteRule \\.(jpg|png)$ https://cdn.example.net/x.png [R=302,L]\n  RewriteCond %{HTTP_HOST} ^hymtravel`)).length, 0);

/* The matcher is judged by the host set it accepts, not by its spelling:
   `(:\d+)?` and `(?::[0-9]+)?` are the same pattern written two ways. */
t("htaccess: an equivalently-spelled IS_PROD matcher stays green",
  htaccessGaps(HT_GOOD.replace(`(?::[0-9]+)?`, `(:\\d+)?`)).length, 0);

t("htaccess: an IS_PROD matcher that admits a lookalike host is caught",
  htaccessGaps(HT_GOOD.replace(/SetEnvIfNoCase Host "[^"]*"/, `SetEnvIfNoCase Host "."`)).length, 1);

/* Shape and spelling are facts about Apache, so an unreadable `site` must not
   switch them off — that is the input where the file is least reviewed. */
t("htaccess: a broken arming line is still caught when `site` is unreadable",
  htaccessGaps(HT_GOOD.replace(/SetEnvIfNoCase Host "[^"]*" IS_PROD=1/,
                               `SetEnvIfNoCase Host . IS_PROD=1`), "").length, 2);

t("htaccess: and that failure names the arming line, not just the missing site",
  htaccessGaps(HT_GOOD.replace(/SetEnvIfNoCase Host "[^"]*" IS_PROD=1/,
                               `SetEnvIfNoCase Host . IS_PROD=1`), "")
    .some((g) => g.includes("is armed by a line that is not")), true);

/* ── Codex review on #130: five shapes the first pass still let through ──
   Two of these were regressions introduced by rewriting the staging block:
   the pre-rewrite regex required `always set` in full and the rewrite kept
   neither, so a directive that never creates the header read as shipped. */
t("htaccess: `Header always edit X-Robots-Tag` does not create the noindex",
  htaccessGaps(HT_GOOD.replace("Header always set X-Robots-Tag",
                               "Header always edit X-Robots-Tag")).length, 1);

t("htaccess: a staging X-Robots-Tag without `always` is caught",
  htaccessGaps(HT_GOOD.replace("Header always set X-Robots-Tag",
                               "Header set X-Robots-Tag")).length, 1);

/* Allowing a second RewriteCond fixed a false failure and opened this: a cond
   that narrows the canonical rule to one path leaves apex and www both
   serving everything else. The whole block is evaluated now, so a
   CONSTRAINING cond fails while an EXCLUDING one stays green. */
t("htaccess: a second RewriteCond narrowing the canonical rule to one path is caught",
  htaccessGaps(HT_GOOD.replace(`^hymtravel\\.com$ [NC]\n`,
                               `^hymtravel\\.com$ [NC]\n  RewriteCond %{REQUEST_URI} ^/never$\n`)).length, 1);

t("htaccess: a cond excluding one path from the canonical rule stays green",
  htaccessGaps(HT_GOOD.replace(`^hymtravel\\.com$ [NC]\n`,
                               `^hymtravel\\.com$ [NC]\n  RewriteCond %{REQUEST_URI} !^/health$\n`)).length, 0);

/* Apache accepts the module identifier as well as the source filename, so
   this is a valid guard for the same module and must not fail the build. */
t("htaccess: `<IfModule headers_module>` is a valid spelling and stays green",
  htaccessGaps(HT_GOOD.replace(/<IfModule mod_headers\.c>/g, "<IfModule headers_module>")).length, 0);

t("htaccess: `<IfModule setenvif_module>` is likewise accepted",
  htaccessGaps(HT_GOOD.replace("<IfModule mod_setenvif.c>", "<IfModule setenvif_module>")).length, 0);

/* A fixed list of probe hosts cannot establish the accepted set — an
   alternation names a host no blacklist would have guessed. The matcher's own
   literals are harvested and tested, so widening it is caught by its own text. */
t("htaccess: an IS_PROD matcher widened by alternation is caught",
  htaccessGaps(HT_GOOD.replace(`(?::[0-9]+)?$"`, `(?::[0-9]+)?$|^preview\\.example$"`)).length, 1);

t("htaccess: and that failure names the host the alternation added",
  htaccessGaps(HT_GOOD.replace(`(?::[0-9]+)?$"`, `(?::[0-9]+)?$|^preview\\.example$"`))[0]
    .includes("preview.example"), true);

/* The variable name in an input attribute or a match pattern arms nothing;
   only an assignment operand does. Matching the name anywhere on the line
   reported this correct directive as a second arming line. */
t("htaccess: `SetEnvIf IS_STAGING …` reading the var as input stays green",
  htaccessGaps(HT_GOOD.replace(`SetEnvIf Host "hostingersite\\.com$" IS_STAGING=1`,
    `SetEnvIf Host "hostingersite\\.com$" IS_STAGING=1\n  SetEnvIf IS_STAGING "^1$" CACHE_BYPASS=1`)).length, 0);

t("htaccess: a var named only inside a match pattern arms nothing",
  htaccessGaps(HT_GOOD + `\n  SetEnvIf Request_URI "IS_PROD" DEBUG=1\n`).length, 0);

/* An empty file — the "someone renamed public/.htaccess" case. Exactly 16:
   both migration redirects, the 4 security headers, both staging lines, both
   HSTS lines (#79), the canonical-host rewrite, sitemap alias, UTF-8 charset,
   the CSP once, the cache once, and the hashed immutable rule. */
t("htaccess: an empty file reports all 24 gaps and does not throw",
  htaccessGaps("").length, 24);

/* The #166 additions are pinned by exact string equality, so the value that
   shipped before them must now be a gap. Without this, the three copies could
   drift back to the old value and every check would stay green. */
t("htaccess: the pre-#166 Permissions-Policy value is now a gap",
  htaccessGaps(HT_GOOD.replace(
    `"geolocation=(), microphone=(), camera=(), payment=(), browsing-topics=()"`,
    `"geolocation=(), microphone=(), camera=()"`)).length, 1);

/* ── Lines Apache cannot parse ──
   From 2026-08-17 to 2026-10-01 a curl -w example in a public/.htaccess
   comment had its `\n` escape turned into a real newline, leaving a bare
   `' <url>` line inside <IfModule mod_headers.c>. LiteSpeed skipped it;
   Apache would have answered every request with a 500. Every check above
   reads lines it is looking for, so a line nobody looks for passed them all.
   Inside these template literals `\n` IS a real newline (the broken shape)
   and `\\n` is the two-character escape (the correct one). */
const withComment = (comment) =>
  HT_GOOD.replace("<IfModule mod_headers.c>\n", `<IfModule mod_headers.c>\n${comment}`);
const HT_MANGLED = withComment(`  #   curl -s -D - -o /dev/null -w 'wire=%{size_download}\n' <url>\n`);

t("htaccess: a comment whose \\n escape became a real newline is caught",
  htaccessGaps(HT_MANGLED).length, 1);

t("htaccess: and the gap names the physical line and quotes it",
  htaccessGaps(HT_MANGLED)[0].startsWith(
    `line ${HT_MANGLED.split("\n").indexOf("' <url>") + 1} is not a comment, a container tag or a known directive: "' <url>"`), true);

t("htaccess: the same comment with its literal \\n escape stays green",
  htaccessGaps(withComment(`  #   curl -s -D - -o /dev/null -w 'wire=%{size_download}\\n' <url>\n`)).length, 0);

t("htaccess: a wrapped comment whose second line lost its # is caught",
  htaccessGaps(withComment(`  # Retest before removing no-transform from\n  the HTML rule, see #95\n`)).length, 1);

/* A misspelled directive is the same 500 ("Invalid command"), and the
   header it meant to send is also missing — two real gaps, both reported. */
t("htaccess: a misspelled directive is caught as unparseable",
  htaccessGaps(HT_GOOD.replace("Header set X-Frame-Options", "Heder set X-Frame-Options"))
    .some((g) => g.includes(`"Heder set X-Frame-Options`)), true);

t("htaccess: an unclosed container is caught",
  htaccessGaps(HT_GOOD.replace(/<\/IfModule>$/, "")).length, 1);

t("htaccess: a stray close with no container open is caught",
  htaccessGaps(HT_GOOD + "\n</IfModule>").length, 1);

/* One defect, one gap: the nesting check stops at the first error, as
   Apache does, instead of reporting every container after it. */
t("htaccess: a mismatched close is one gap, not a cascade",
  htaccessGaps(HT_GOOD.replace("  </FilesMatch>", "  </IfModule>")).length, 1);

t("htaccess: <Directory>, which .htaccess may not open, is one gap",
  htaccessGaps(HT_GOOD + `\n<Directory "/var/www">\n  Options -Indexes\n</Directory>`).length, 1);

/* False-positive guards: correct Apache this check must not fail. */
t("htaccess: lowercase directive and container names stay green",
  htaccessGaps(HT_GOOD + "\n<ifmodule mod_expires.c>\n  expiresactive On\n</IfModule>").length, 0);

t("htaccess: whitespace-only lines and tab-indented comments stay green",
  htaccessGaps(HT_GOOD.replace("AddType image/webp .webp\n", "AddType image/webp .webp\n \t \n\t# tab-indented\n")).length, 0);

t("htaccess: an <If>/<Else> pair, including the argument-less <Else>, stays green",
  htaccessGaps(HT_GOOD + `\n<If "%{HTTP_HOST} == 'www.example.com'">\n  Header set X-Test "1"\n</If>\n<Else>\n  Header set X-Test "0"\n</Else>`).length, 0);

/* ── Well-formed tags Apache still rejects ──
   A tag can balance and still be a 500. Each red case below was served from
   an .htaccess by Apache 2.4.68 and answered 500 with the reason quoted;
   each green one answered 200. Review of #202 found the first three passing. */
const HT_IF = `<If "%{HTTP_HOST} == 'www.example.com'">\n  Header set X-Test "1"\n</If>`;
const HT_ELSE = `<Else>\n  Header set X-Test "0"\n</Else>`;
const HT_ELSEIF = `<ElseIf "%{HTTP_HOST} == 'example.com'">\n  Header set X-Test "2"\n</ElseIf>`;
const htPlus = (s) => htaccessGaps(`${HT_GOOD}\n${s}`);

// "<IfModule> directive requires additional arguments"
t("htaccess: <IfModule> with no module argument is caught",
  htPlus(`<IfModule>\n  Header set X-Test "1"\n</IfModule>`).some((g) => g.includes("<IfModule> has no argument")), true);

t("htaccess: <IfModule > with only whitespace for an argument is caught",
  htPlus(`<IfModule >\n  Header set X-Test "1"\n</IfModule>`).length, 1);

t("htaccess: <FilesMatch> with no pattern is caught",
  htPlus(`<FilesMatch>\n  Header set X-Test "1"\n</FilesMatch>`).length, 1);

// "<Else> does not take an argument", "<RequireAll> directive doesn't take additional arguments"
t("htaccess: <Else> given an expression is caught",
  htPlus(`${HT_IF}\n<Else "%{HTTP_HOST} == 'example.com'">\n  Header set X-Test "0"\n</Else>`).length, 1);

t("htaccess: <RequireAll> given an argument is caught",
  htPlus(`<RequireAll foo>\n  Require all granted\n</RequireAll>`).length, 1);

// "<Else> or <ElseIf> section without previous <If> or <ElseIf> section in same scope"
t("htaccess: an orphaned <Else> is caught",
  htPlus(HT_ELSE).some((g) => g.includes("<Else> has no <If> or <ElseIf> before it")), true);

t("htaccess: an orphaned <ElseIf> is caught",
  htPlus(HT_ELSEIF).length, 1);

t("htaccess: a second <Else> after an <If>/<Else> pair is caught",
  htPlus(`${HT_IF}\n${HT_ELSE}\n${HT_ELSE}`).length, 1);

t("htaccess: an <Else> inside <Files> cannot pair with an <If> outside it",
  htPlus(`${HT_IF}\n<Files "x.txt">\n${HT_ELSE}\n</Files>`).length, 1);

/* Stricter than Apache on purpose. With mod_headers loaded Apache splices
   the <IfModule> body into the outer scope and accepts this; without it the
   <If> is dropped and the same file is a 500. The pair has to work on every
   server the file can land on. */
t("htaccess: an <Else> after an <If> that sits inside <IfModule> is caught",
  htPlus(`<IfModule mod_headers.c>\n${HT_IF}\n</IfModule>\n${HT_ELSE}`).length, 1);

// "Invalid command 'CacheLookup'"
t("htaccess: an unguarded LiteSpeed CacheLookup is caught",
  htPlus(`CacheLookup on`).some((g) => g.includes("CacheLookup is LiteSpeed's")), true);

t("htaccess: CacheLookup under <IfModule !LiteSpeed>, which Apache enters, is caught",
  htPlus(`<IfModule !LiteSpeed>\n  CacheLookup on\n</IfModule>`).length, 1);

t("htaccess: CacheLookup guarded by some other module is caught",
  htPlus(`<IfModule mod_headers.c>\n  CacheLookup on\n</IfModule>`).length, 1);

/* False-positive guards, each a 200 from Apache 2.4.68. */
t("htaccess: an <If>/<ElseIf>/<Else> chain stays green",
  htPlus(`${HT_IF}\n${HT_ELSEIF}\n${HT_ELSE}`).length, 0);

t("htaccess: a directive and a <Files> block between </If> and <Else> stay green",
  htPlus(`${HT_IF}\nHeader set X-Between "1"\n<Files "x.txt">\n  Header set X-F "1"\n</Files>\n${HT_ELSE}`).length, 0);

t("htaccess: an <Else> opening an <IfModule> block right after an <If> stays green",
  htPlus(`${HT_IF}\n<IfModule mod_headers.c>\n${HT_ELSE}\n</IfModule>`).length, 0);

t("htaccess: argument-less <RequireAll> and <Limit> with methods stay green",
  htPlus(`<RequireAll>\n  Require all granted\n</RequireAll>\n<Limit GET POST>\n  Require all granted\n</Limit>`).length, 0);

t("htaccess: CacheLookup inside <IfModule LiteSpeed>, any case, nested or not, stays green",
  htPlus(`<IfModule LiteSpeed>\n  CacheLookup on\n</IfModule>\n<IfModule litespeed>\n  <FilesMatch "\\.html$">\n    CacheLookup public on\n  </FilesMatch>\n</IfModule>`).length, 0);

/* ── remote-security-headers (#167) ──
   htaccessGaps proves the FILE. These prove the WIRE. Real Headers objects,
   not a fake — the production caller hands over a fetch response, and a stub
   with different lookup semantics would test the stub. */

const LIVE_CSP = `default-src 'self'; script-src 'self' 'sha256-AAA=' https://www.googletagmanager.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.web3forms.com https://www.google-analytics.com https://challenges.cloudflare.com; form-action 'self' https://api.web3forms.com; frame-ancestors 'self'; frame-src https://challenges.cloudflare.com; base-uri 'self'; object-src 'none'`;

const liveHeaders = (over = {}) => {
  const base = {
    "Content-Security-Policy": LIVE_CSP,
    "Strict-Transport-Security": HSTS_MAX_AGE,
  };
  for (const [name, value] of HTACCESS_SECURITY_HEADERS) base[name] = value;
  const merged = { ...base, ...over };
  const h = new Headers();
  for (const [k, v] of Object.entries(merged)) if (v !== null) h.set(k, v);
  return h;
};

t("live-headers: a correct production response is clean",
  liveSecurityHeaderGaps(liveHeaders(), true).length, 0);

t("live-headers: a correct staging response is clean without HSTS",
  liveSecurityHeaderGaps(liveHeaders({ "Strict-Transport-Security": null }), false).length, 0);

/* The whole point of the check: mod_headers unavailable, or a deploy serving
   a tree with no .htaccess, strips every one of these and nothing else in the
   build notices. Each is asserted on its own so a single missing header can
   never be masked by another. */
for (const [name] of HTACCESS_SECURITY_HEADERS) {
  t(`live-headers: a missing ${name} is caught`,
    liveSecurityHeaderGaps(liveHeaders({ [name]: null }), true).length, 1);

  t(`live-headers: a wrong ${name} value is caught`,
    liveSecurityHeaderGaps(liveHeaders({ [name]: "bogus" }), true).length, 1);
}

t("live-headers: the whole block being stripped reports every header at once",
  liveSecurityHeaderGaps(new Headers(), true).length,
  HTACCESS_SECURITY_HEADERS.length + 2);

/* HSTS is env=IS_PROD, so it is a gap on production and correct to omit on
   the preview host. Both directions, because asserting it everywhere would
   demand the one thing #79 says must not ship. */
t("live-headers: missing HSTS is caught on production",
  liveSecurityHeaderGaps(liveHeaders({ "Strict-Transport-Security": null }), true).length, 1);

t("live-headers: a shortened HSTS max-age is caught",
  liveSecurityHeaderGaps(liveHeaders({ "Strict-Transport-Security": "max-age=86400" }), true).length, 1);

t("live-headers: HSTS with preload is caught — #79 declined it deliberately",
  liveSecurityHeaderGaps(liveHeaders({
    "Strict-Transport-Security": `${HSTS_MAX_AGE}; preload` }), true).length, 1);

t("live-headers: HSTS on the preview host is not demanded",
  liveSecurityHeaderGaps(liveHeaders({ "Strict-Transport-Security": null }), false).length, 0);

/* The more dangerous half. A stray HSTS on staging pins a host whose cert
   this repo does not control, and #79 calls that unrecoverable for the length
   of max-age — so it has to be a gap, not a silent pass. */
t("live-headers: HSTS leaking onto the preview host is caught",
  liveSecurityHeaderGaps(liveHeaders(), false).length, 1);

t("live-headers: the staging-HSTS gap explains why it must not ship there",
  liveSecurityHeaderGaps(liveHeaders(), false)[0].includes("env=IS_PROD"), true);

/* The documented one-word rollback. Appending -Report-Only stops the policy
   blocking and changes nothing else about the response, so it is invisible
   without this.

   TWO shapes, and until #172 only the unreachable one was pinned. This first
   pair drops the enforcing header entirely — which is what a rollback looks
   like on a host that sends no CSP of its own, but NOT what it looks like
   here. The pair below it is the shape production actually produces. */
t("live-headers: a report-only CSP is caught as the rollback being engaged",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": null,
    "Content-Security-Policy-Report-Only": LIVE_CSP }), true).length, 1);

t("live-headers: the report-only gap names the rollback",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": null,
    "Content-Security-Policy-Report-Only": LIVE_CSP }), true)[0].includes("Report-Only"), true);

/* THE REAL ROLLBACK SHAPE (#172). public/.htaccess records that renaming our
   header back to -Report-Only "brings the platform header back too" — our
   `Header always set` was replacing Hostinger's
   `Content-Security-Policy: upgrade-insecure-requests` by having the same
   name. So the enforcing header is present, it just isn't ours.

   The check went red before this, but for the wrong reason and with the wrong
   words: fifteen "the CSP on the wire has no <directive> directive" lines and
   no mention of -Report-Only. These three drive that: one gap, it names the
   rollback, and it says which policy is actually enforcing. */
const ROLLED_BACK = () => liveSecurityHeaderGaps(liveHeaders({
  "Content-Security-Policy": "upgrade-insecure-requests",
  "Content-Security-Policy-Report-Only": LIVE_CSP }), true);

t("live-headers: the rollback is caught when the platform CSP returns beside it",
  ROLLED_BACK().length, 1);

t("live-headers: the real-shape rollback gap names -Report-Only, not missing directives",
  ROLLED_BACK()[0].includes("Report-Only"), true);

t("live-headers: the real-shape rollback gap names the platform policy that replaced ours",
  ROLLED_BACK()[0].includes("upgrade-insecure-requests"), true);

t("live-headers: no CSP at all is caught",
  liveSecurityHeaderGaps(liveHeaders({ "Content-Security-Policy": null }), true).length, 1);

/* Hostinger's edge sends its own `Content-Security-Policy:
   upgrade-insecure-requests`. Same name, so `Header always set` replaces it —
   if that stops being true, the platform value is what arrives and every
   directive is missing at once. */
t("live-headers: the platform CSP arriving instead reports the missing directives",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": "upgrade-insecure-requests" }), true).length,
  CSP_DIRECTIVES.length);

/* #173: BOTH policies on one response — what the replacement failing looks
   like when the platform header does not go away. Built with append(),
   because that is how a duplicated response header actually arrives, and the
   Fetch spec then hands get() the two joined with ", ". Before the fix the
   directive loop read that joined string and its verdict depended on header
   ORDER: platform first produced exactly one gap naming `default-src` — a
   directive that is present and correct — and platform second produced NONE,
   with two CSPs being enforced. Neither order said "two policies". Both are
   pinned, and each was driven red against the pre-fix code: the first by its
   gap naming a directive instead of the double, the second by there being no
   gap at all. */
const PLATFORM_CSP = "upgrade-insecure-requests";
const DOUBLE_CSP = (first, second) => {
  const h = liveHeaders({ "Content-Security-Policy": null });
  h.append("Content-Security-Policy", first);
  h.append("Content-Security-Policy", second);
  return liveSecurityHeaderGaps(h, true);
};

t("live-headers: two CSP headers, platform first, is one gap",
  DOUBLE_CSP(PLATFORM_CSP, LIVE_CSP).length, 1);

t("live-headers: two CSP headers, platform first, does not blame default-src",
  DOUBLE_CSP(PLATFORM_CSP, LIVE_CSP)[0].includes("default-src directive"), false);

t("live-headers: two CSP headers, platform SECOND, is one gap — the order that was silently green",
  DOUBLE_CSP(LIVE_CSP, PLATFORM_CSP).length, 1);

for (const [order, gaps] of [
  ["platform first", DOUBLE_CSP(PLATFORM_CSP, LIVE_CSP)],
  ["platform second", DOUBLE_CSP(LIVE_CSP, PLATFORM_CSP)],
]) {
  t(`live-headers: the double-CSP gap (${order}) says how many policies arrived`,
    gaps[0]?.startsWith("2 Content-Security-Policy policies"), true);
  t(`live-headers: the double-CSP gap (${order}) names the platform policy that rode along`,
    gaps[0]?.includes(PLATFORM_CSP), true);
}

/* The seam is the comma, and CSP3 forbids a comma anywhere inside a policy —
   so one header carrying "policy1, policy2" is the same shape as two headers
   and the browser treats it identically. A trailing comma, by contrast, is
   an empty policy, which the parser skips: not a double. */
t("live-headers: one comma-joined CSP value is caught the same way as two headers",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": `${LIVE_CSP}, ${PLATFORM_CSP}` }), true).length, 1);

t("live-headers: a trailing comma on a single policy is not a double",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": `${LIVE_CSP},` }), true).length, 0);

/* The two origins that fail SILENTLY under an enforcing policy: connect-src
   kills all three forms' fetch, frame-src is where Turnstile's challenge
   iframe lives (#74). */
t("live-headers: a CSP that lost the Web3Forms origin is caught",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": LIVE_CSP.replace(
      "connect-src 'self' https://api.web3forms.com", "connect-src 'self'") }), true).length, 1);

t("live-headers: a CSP that lost the Turnstile frame-src is caught",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": LIVE_CSP.replace(
      "frame-src https://challenges.cloudflare.com; ", "") }), true).length, 1);

/* #168: the four vendor origins that were load-bearing but unpinned. Each is
   dropped from ONE directive while surviving in the others, which is exactly
   what a careless edit looks like — and what a whole-header check cannot see.
   Both readers are driven, because CSP_DIRECTIVES gates the file and the wire
   from the same list. */
const VENDOR_PINS = [
  ["script-src", "https://www.googletagmanager.com", "gtag never loads"],
  ["script-src", "https://challenges.cloudflare.com", "Turnstile api.js blocked"],
  ["connect-src", "https://www.google-analytics.com", "GA4 collect blocked"],
  ["connect-src", "https://challenges.cloudflare.com", "Turnstile calls blocked"],
];

for (const [directive, origin, effect] of VENDOR_PINS) {
  /* Narrow the replace to the one directive: these origins appear in several,
     so a global replace would remove them all and prove nothing about scope. */
  const dropFrom = (policy) => policy.replace(
    new RegExp(`(${directive}\\s[^;]*?)\\s*${origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
    "$1");

  t(`live-headers: ${directive} losing ${origin} is caught — ${effect}`,
    liveSecurityHeaderGaps(liveHeaders({
      "Content-Security-Policy": dropFrom(LIVE_CSP) }), true).length, 1);

  t(`htaccess: ${directive} losing ${origin} is caught — ${effect}`,
    htaccessGaps(dropFrom(HT_GOOD)).length, 1);
}

/* The scope guard for the loop above: dropping an origin from one directive
   must leave the others intact, or the tests would pass for the wrong reason. */
t("live-headers: challenges.cloudflare.com dropped from script-src only still satisfies frame-src",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": LIVE_CSP.replace(
      "script-src 'self' 'sha256-AAA=' https://www.googletagmanager.com https://challenges.cloudflare.com",
      "script-src 'self' 'sha256-AAA=' https://www.googletagmanager.com") }), true)
    .filter((g) => g.includes("frame-src")).length, 0);

/* script-src must not match inside script-src-elem — the `;` anchor is what
   stops it, and losing that would report a present directive as missing. */
t("live-headers: script-src is not satisfied by script-src-elem alone",
  liveSecurityHeaderGaps(liveHeaders({
    "Content-Security-Policy": LIVE_CSP.replace("script-src 'self'", "script-src-elem 'self'") }), true).length,
  CSP_DIRECTIVES.filter(([d]) => d === "script-src").length);

/* A header sent with surrounding whitespace is the same header. */
t("live-headers: a padded value is not reported as wrong",
  liveSecurityHeaderGaps(liveHeaders({ "X-Frame-Options": "  SAMEORIGIN  " }), true).length, 0);

/* Never throw on a response that has no headers at all — the caller reaches
   this with whatever the host returned. */
t("live-headers: an absent headers object does not throw",
  liveSecurityHeaderGaps(undefined, true).length,
  HTACCESS_SECURITY_HEADERS.length + 2);

/* ── configuredSite ──
   One parser, two readers. Both drifts below were live in the two copies it
   replaces: a `website:` key won over `site:`, and double quotes yielded "". */
t("site: the shipped single-quoted config is read",
  configuredSite(`  site: 'https://www.hymtravel.com',`), "https://www.hymtravel.com");

t("site: a double-quoted config is read, not silently dropped",
  configuredSite(`  site: "https://www.hymtravel.com",`), "https://www.hymtravel.com");

t("site: a longer key ending in `site:` does not win",
  configuredSite(`  website: 'https://evil.example',\n  site: 'https://www.hymtravel.com',`),
  "https://www.hymtravel.com");

/* Anchoring to the start of a line fixed `website:` and broke this — an
   equally valid single-line config, which would have returned "" and failed
   canonical-host on every build. The anchor is a property boundary. */
t("site: an inline single-line config is read",
  configuredSite(`export default defineConfig({ site: 'https://www.hymtravel.com' });`),
  "https://www.hymtravel.com");

t("site: `website:` inline still does not win",
  configuredSite(`export default defineConfig({ website: 'https://evil.example', site: 'https://www.hymtravel.com' });`),
  "https://www.hymtravel.com");

t("site: a trailing slash is stripped",
  configuredSite(`  site: 'https://www.hymtravel.com/',`), "https://www.hymtravel.com");

t("site: a config with no site at all is empty, not a throw",
  configuredSite(`export default {}`), "");

/* The property boundary is "boundary then whitespace then site:", so a block
   comment between the two hid the real key and yielded "" — which fails
   canonical-host loudly AND turns four .htaccess guards into no-ops quietly.
   Comments come out before the match now. */
t("site: a block comment before the key does not hide it",
  configuredSite(`export default defineConfig({ /* prod */ site: 'https://www.hymtravel.com' });`),
  "https://www.hymtravel.com");

t("site: a commented-out previous value does not win over the live one",
  configuredSite(`// Until cutover, site: 'https://hymt.hostingersite.com' was the origin.\nexport default defineConfig({\n  site: 'https://www.hymtravel.com',\n});`),
  "https://www.hymtravel.com");

/* Both readers treat "" as the failure signal, so the parser has to produce
   it rather than throw a TypeError from inside the check that consumes it. */
t("site: a non-string config is empty, not a throw",
  configuredSite(undefined), "");

/* ── photo-grid (#93) ── */

const photoCard = `<a class="place-card" href="/plan-your-trip/"><img class="place-card__img" src="/assets/img/x.jpg" alt="X" width="1600" height="900" loading="lazy" decoding="async"><div class="place-card__name">X</div></a>`;
const swatchCard = `<a class="place-card" href="/plan-your-trip/"><div class="place-card__ph" style="background:#1a100a">Destination Photography · X</div><div class="place-card__overlay"></div><div class="place-card__name">X</div></a>`;
const grid = (mod, cards) => `<section><div class="places-grid places-grid--even${mod}">${cards}</div></section>`;

t("photo-grid: a --photo grid of real photos is clean",
  photoGridDefects(grid(" places-grid--photo", photoCard + photoCard)).length, 0);

/* The half-converted page: the modifier claims photos, a card is still a swatch. */
t("photo-grid: a --photo grid still holding a swatch is caught",
  photoGridDefects(grid(" places-grid--photo", photoCard + swatchCard)).length, 1);

t("photo-grid: the report counts the swatches",
  photoGridDefects(grid(" places-grid--photo", swatchCard + swatchCard))[0].includes("2 placeholder swatches"), true);

/* The honest un-converted state — 4 destination + 7 experience pages today. */
t("photo-grid: a grid WITHOUT the modifier may hold swatches",
  photoGridDefects(grid("", swatchCard + swatchCard)).length, 0);

t("photo-grid: exp-cards--photo is checked the same way",
  photoGridDefects(`<section><div class="exp-cards exp-cards--photo"><a class="exp-card"><div class="exp-card__ph" style="background:#111">X</div></a></div></section>`).length, 1);

t("photo-grid: exp-cards without the modifier may hold swatches",
  photoGridDefects(`<section><div class="exp-cards"><a class="exp-card"><div class="exp-card__ph" style="background:#111">X</div></a></div></section>`).length, 0);

/* The counting trap: a photo smuggled in as a CSS background. No alt, no
   intrinsic size, cannot lazy-load. 19 cards were in this state at filing. */
t("photo-grid: a __ph carrying a background-IMAGE is caught even without the modifier",
  photoGridDefects(`<div class="places-grid"><div class="place-card__ph" style="background-image:url(/assets/img/x.jpg)"></div></div>`).length, 1);

t("photo-grid: a flat background COLOUR is not a smuggled photo",
  photoGridDefects(`<div class="places-grid"><div class="place-card__ph" style="background:#1a100a">X</div></div>`).length, 0);

t("photo-grid: a converted grid does not leak into the next grid on the page",
  photoGridDefects(grid(" places-grid--photo", photoCard) + grid("", swatchCard)).length, 0);

t("photo-grid: two broken grids on one page are two",
  photoGridDefects(grid(" places-grid--photo", swatchCard) + grid(" places-grid--photo", swatchCard)).length, 2);

t("photo-grid: a page with no grid reports nothing",
  photoGridDefects(`<main><p>nothing</p></main>`).length, 0);

/* ── nested-card-anchor ── */

/* The exact shape that shipped: an authoritative-source link inside the copy
   of a card that is ITSELF an <a>. 28 of these were live across 10 pages.
   The source is well-formed, so every source-shape check above stays green;
   the parser is what splits the card. argentina rendered 12 .place-card
   elements for its 6 cards. */
const linkedCard = `<a class="place-card" href="/plan-your-trip/"><img class="place-card__img" src="/assets/img/x.jpg" alt="X" width="1600" height="900" loading="lazy" decoding="async"><div class="place-card__name">Alta</div><div class="place-card__desc">Carvings <a href="https://whc.unesco.org/en/list/352/" rel="noopener">UNESCO World Heritage</a> since 1985.</div></a>`;

t("nested-card-anchor: a link inside a place-card is caught",
  nestedCardAnchors(grid(" places-grid--photo", linkedCard)).length, 1);

t("nested-card-anchor: the report names the card",
  nestedCardAnchors(grid(" places-grid--photo", linkedCard))[0].includes("Alta"), true);

/* It is a defect on the un-converted pages too — 9 of the 10 were still on
   swatches. A check that only fires under --photo would have missed them. */
t("nested-card-anchor: caught on a swatch grid with no --photo modifier",
  nestedCardAnchors(grid("", linkedCard)).length, 1);

t("nested-card-anchor: a clean card reports nothing",
  nestedCardAnchors(grid(" places-grid--photo", photoCard + photoCard)).length, 0);

t("nested-card-anchor: a swatch card reports nothing",
  nestedCardAnchors(grid("", swatchCard)).length, 0);

t("nested-card-anchor: two broken cards are two",
  nestedCardAnchors(grid("", linkedCard + linkedCard)).length, 2);

t("nested-card-anchor: exp-card is checked the same way",
  nestedCardAnchors(`<a class="exp-card" href="/x/"><div class="exp-card__desc">see <a href="https://example.org/">this</a></div></a>`).length, 1);

/* A link that is a SIBLING of the card, not inside it, is ordinary markup. */
t("nested-card-anchor: a link after the card closes is not nested",
  nestedCardAnchors(`${photoCard}<a href="https://example.org/">after</a>`).length, 0);

t("nested-card-anchor: a page with no cards reports nothing",
  nestedCardAnchors(`<main><p><a href="/x/">ordinary link</a></p></main>`).length, 0);

/* ── schema-itemlist ── */

const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
const li = (pos, slug) => ({ "@type": "ListItem", position: pos, name: slug,
  url: `https://www.hymtravel.com/travel-journal/${slug}/` });
const collectionPage = (items, n = items.length) => ld({
  "@context": "https://schema.org", "@type": "CollectionPage", name: "Travel Journal",
  mainEntity: { "@type": "ItemList", numberOfItems: n, itemListElement: items },
});

/* The shipped defect in miniature: the featured post parsed out twice, so the
   list was one longer than the site had posts and one URL sat at two
   positions. numberOfItems agreed with the (wrong) element count, so this is
   the duplicate branch alone. */
t("itemlist: the featured post listed twice is one defect",
  itemListDefects(collectionPage([li(1, "botswana-shoulder-season"), li(2, "the-masters"),
    li(3, "botswana-shoulder-season")])).length, 1);

t("itemlist: the duplicate report names the URL and both positions",
  itemListDefects(collectionPage([li(1, "botswana-shoulder-season"), li(2, "the-masters"),
    li(3, "botswana-shoulder-season")]))[0].includes("positions 1, 3"), true);

t("itemlist: distinct URLs are clean",
  itemListDefects(collectionPage([li(1, "a"), li(2, "b"), li(3, "c")])).length, 0);

t("itemlist: numberOfItems disagreeing with the element count is caught",
  itemListDefects(collectionPage([li(1, "a"), li(2, "b")], 3)).length, 1);

t("itemlist: a duplicate AND a wrong count are two defects, not one",
  itemListDefects(collectionPage([li(1, "a"), li(2, "a")], 5)).length, 2);

/* item can be an @id object rather than a bare url. */
t("itemlist: duplicates via item.@id are seen too",
  itemListDefects(ld({ "@type": "ItemList", numberOfItems: 2, itemListElement: [
    { "@type": "ListItem", position: 1, item: { "@id": "https://www.hymtravel.com/x/" } },
    { "@type": "ListItem", position: 2, item: { "@id": "https://www.hymtravel.com/x/" } },
  ] })).length, 1);

t("itemlist: an ItemList inside an @graph is walked",
  itemListDefects(ld({ "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", name: "x" },
    { "@type": "ItemList", numberOfItems: 1, itemListElement: [li(1, "a"), li(2, "a")] },
  ] })).length, 2);

/* Two lists on one page are checked independently. */
t("itemlist: a clean list does not hide a broken neighbour",
  itemListDefects(collectionPage([li(1, "a"), li(2, "b")]) +
    collectionPage([li(1, "c"), li(2, "c")])).length, 1);

/* ── BreadcrumbList (was excluded, and that is what hid the bug) ──
   This fixture used to assert the opposite — that a BreadcrumbList with two
   identical items reported 0 — and it passed for exactly as long as 32 journal
   posts shipped that defect. The old expectation is the bug, pinned. */
t("breadcrumb: a duplicated item url is caught",
  itemListDefects(ld({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, item: "https://www.hymtravel.com/" },
    { "@type": "ListItem", position: 2, item: "https://www.hymtravel.com/" },
  ] })).length, 1);

/* The exact shape that shipped on all 32 posts: Home, Travel Journal, then a
   category crumb resolving to the same /travel-journal/ URL. */
t("breadcrumb: the shipped journal trail is caught",
  itemListDefects(ld({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, item: "https://www.hymtravel.com/" },
    { "@type": "ListItem", position: 2, item: "https://www.hymtravel.com/travel-journal/" },
    { "@type": "ListItem", position: 3, item: "https://www.hymtravel.com/travel-journal/" },
    { "@type": "ListItem", position: 4, name: "A post" },
  ] })).length, 1);

/* And the corrected trail this commit ships — the final crumb legitimately
   carries no `item`, which is the one position where that is valid. */
t("breadcrumb: the corrected three-crumb trail is clean",
  itemListDefects(ld({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, item: "https://www.hymtravel.com/" },
    { "@type": "ListItem", position: 2, item: "https://www.hymtravel.com/travel-journal/" },
    { "@type": "ListItem", position: 3, name: "A post" },
  ] })).length, 0);

/* A destination trail repeats no URL and must stay green. */
t("breadcrumb: a four-crumb destination trail is clean",
  itemListDefects(ld({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, item: "https://www.hymtravel.com/" },
    { "@type": "ListItem", position: 2, item: "https://www.hymtravel.com/destinations/" },
    { "@type": "ListItem", position: 3, item: "https://www.hymtravel.com/destinations/africa/" },
    { "@type": "ListItem", position: 4, name: "Kenya" },
  ] })).length, 0);

/* The label takes its noun from the node. Hardcoding "ItemList" would have
   reported every breadcrumb defect under the wrong type. */
t("breadcrumb: the defect is reported as a BreadcrumbList, not an ItemList",
  itemListDefects(ld({ "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, item: "https://www.hymtravel.com/x/" },
    { "@type": "ListItem", position: 2, item: "https://www.hymtravel.com/x/" },
  ] }))[0].startsWith("BreadcrumbList"), true);

t("itemlist: a block that does not parse is skipped, not reported here",
  itemListDefects(`<script type="application/ld+json">{not json</script>`).length, 0);

t("itemlist: a page with no ItemList reports nothing",
  itemListDefects(`<main><p>nothing</p></main>`).length, 0);

/* ── the real build, so these predicates cannot drift from the site ── */

const dist = path.join(ROOT, "dist");
if (await access(dist, constants.R_OK).then(() => true, () => false)) {
  const about = await readFile(path.join(dist, "about", "index.html"), "utf8");
  t("real /about/ keeps its Brian S. attribution",
    attribution(about, "pull-quote", "pull-quote__attr"), "PASS");

  const italy = await readFile(path.join(dist, "destinations", "italy", "index.html"), "utf8");
  t("real /destinations/italy/ clears the journal-link floor",
    linkFloor(italy, "section") >= 2, true);

  /* page-length against real output. The numbers are asserted, not just the
     verdict: bodyWords must return exactly what a word count of
     src/content-pages/destinations__<slug>.html returns, because that is the
     file an author opens when this check goes red. If these drift, the
     predicate has started measuring something else. */
  /* 3269 until the intro panel took a photograph, then 3260; 3235 since the
     four featured-itinerary tiles took theirs. Both times the reason is the
     same: an unfilled photo slot renders its own caption as visible text, so
     removing the plate removes words. Italy's four "Itinerary Photography /
     Rome & Tuscany" plates were 25 of them. The invariant above was re-checked
     at each new number — bodyWords(dist) still equals a word count of
     src/content-pages/destinations__italy.html — so this is the copy moving,
     not the predicate. 3365 since the tile-map enhancement added a family
     and three-generation FAQ, a truffle clause and an Amalfi line (130 words
     of copy). The page also gained a Featured-in strip that same change, and
     the count did not move for it: that strip is layout chrome, stripped like
     the breadcrumb and the hero. 3383 since the plan's inbound links: a
     Dolomites sentence in the autumn season text and a small-ship clause on
     the Amalfi & Sicily itinerary (17 words), plus "the Trevi Fountain" in
     place of a duplicated "Fushimi Inari" (1). 3384 since the one-business-day
     response wording replaced "24 hours" in the closing note (1). 3393 since
     the Alba fair's past 2026 dates gave way to the 2027 dates and their source
     (8 words, plus a bracket that now follows a link and counts alone). */
  t("real /destinations/italy/ measures its authored body copy, chrome excluded",
    bodyWords(italy), 3393);
  t("real /destinations/italy/ is a country page, so page-length applies",
    crumbTrail(italy).length, 4);
  const africaHub = await readFile(path.join(dist, "destinations", "africa", "index.html"), "utf8");
  t("real /destinations/africa/ is a regional hub, so page-length skips it",
    crumbTrail(africaHub).length, 3);
  /* The shortest page on the site. It is deliberately short — § 3.4's own
     prose blesses "a tight 1,200-word destination page" — which is why this
     check has a ceiling and no floor. */
  const napa = await readFile(path.join(dist, "destinations", "napa-sonoma", "index.html"), "utf8");
  t("real /destinations/napa-sonoma/ is 1,215 words and passes: there is no floor",
    bodyWords(napa) < 1500 && bodyWords(napa) <= 3500, true);

  const masters = await readFile(path.join(dist, "travel-journal", "the-masters", "index.html"), "utf8");
  t("real masters post clears the destination-link floor",
    linkFloor(masters, "journal") >= 2, true);

  /* The two pages that carried 43 of the 46 removed handlers. */
  const journal = await readFile(path.join(dist, "travel-journal", "index.html"), "utf8");
  t("real /travel-journal/ carries no inline handlers",
    inlineHandlers(journal).length, 0);
  /* The hub whose ItemList shipped 33 for 32, one URL at two positions. */
  t("real /travel-journal/ ItemList has no duplicate and an honest count",
    itemListDefects(journal).length, 0);

  const plan = await readFile(path.join(dist, "plan-your-trip", "index.html"), "utf8");
  t("real /plan-your-trip/ carries no inline handlers",
    inlineHandlers(plan).length, 0);

  /* Every field on every form. The home page carries the newsletter (the one
     that shipped uncapped); Plan Your Trip carries the readonly steppers that
     the exemption exists for. */
  const home = await readFile(path.join(dist, "index.html"), "utf8");
  t("real / has no uncapped field (the newsletter is capped)",
    uncappedFields(home).length, 0);
  const contact = await readFile(path.join(dist, "contact", "index.html"), "utf8");
  t("real /contact/ has no uncapped field",
    uncappedFields(contact).length, 0);
  t("real /plan-your-trip/ has no uncapped field (steppers exempt)",
    uncappedFields(plan).length, 0);

  /* Real image bytes from dist/, through the same reader the verifier uses.
     Italy carries a hero JPEG plus the logo watermark. */
  const realDims = (src) => {
    try { return imageDims(readFileSync(path.join(dist, src))); } catch { return null; }
  };
  t("real logo.png is 256x256, so the 1254 declarations were the wrong number",
    JSON.stringify(realDims("/assets/logo.png")), JSON.stringify({ w: 256, h: 256 }));
  t("real /destinations/italy/ declares every image at its true ratio",
    imgRatioMismatches(italy, realDims).length, 0);

  /* Exercise a real executable body without assuming the checkout's line
     endings. The deterministic CRLF fixture above proves extraction travels
     through the normalising hash helper on every platform; this assertion
     keeps that fixture tied to the real Plan Your Trip output shape. */
  const planBody = /<script>([\s\S]*?)<\/script>/.exec(plan.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""))?.[1] ?? "";
  t("real /plan-your-trip/ executable inline script is parsed and hashed",
    planBody.length > 0 && inlineScriptHashes(plan).includes(cspScriptHash(planBody)), true);

  /* Every page carries Analytics.astro; the FAQ page carries the .faq-a
     accordion in an inline <style>, and the bundled CSS carries .pf-a. */
  t("real / carries analytics behind the production-hostname gate",
    analyticsUngated(home), false);
  const faqPage = await readFile(path.join(dist, "faq", "index.html"), "utf8");
  const faqInlineCss = [...faqPage.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  t("real /faq/ inline style scopes its .faq-a hide to .js-accordion",
    unscopedAccordionHides(faqInlineCss).length, 0);
  const { readdirSync } = await import("node:fs");
  const bundled = readdirSync(path.join(dist, "_astro")).filter((f) => f.endsWith(".css"))
    .map((f) => readFileSync(path.join(dist, "_astro", f), "utf8")).join("\n");
  t("real bundled CSS scopes its .pf-a hide to .js-accordion",
    unscopedAccordionHides(bundled).length, 0);
  t("real bundled CSS does contain the scoped hide (so the check is looking at the right file)",
    /\.js-accordion \.pf-a\{display:none\}/.test(bundled), true);

  /* All three forms: the newsletter on /, Contact, Plan Your Trip. */
  t("real / carries exactly the one key, from the newsletter",
    web3formsKeys(home).join(), KEY);
  t("real /contact/ carries exactly the one key (form + newsletter agree)",
    web3formsKeys(contact).join(), KEY);
  t("real /plan-your-trip/ carries exactly the one key",
    web3formsKeys(plan).join(), KEY);
  t("real /plan-your-trip/ carries the honeypot (#76)",
    hasHoneypot(plan), true);

  /* Real sitemap output. Every fixture above builds the shape by hand, so a
     drift in what @astrojs/sitemap actually emits would leave them all green
     while the verifier silently saw nothing. These pin the predicate to the
     real file instead. */
  const smUrls = await readFile(path.join(dist, "sitemap-0.xml"), "utf8");
  const smIdx = await readFile(path.join(dist, "sitemap-index.xml"), "utf8");
  t("real dist/sitemap-0.xml parses every <lastmod> it declares",
    lastmodPairs(smUrls).length, (smUrls.match(/<lastmod>/g) || []).length);
  t("real dist/sitemap-0.xml declares lastmods at all (so the check is live)",
    lastmodPairs(smUrls).length > 0, true);
  t("real dist/sitemap-index.xml parses its own <lastmod> too",
    lastmodPairs(smIdx).length, (smIdx.match(/<lastmod>/g) || []).length);
  t("real dist/sitemap-index.xml declares one lastmod",
    lastmodPairs(smIdx).length, 1);
  /* Against its own newest date nothing can be "future", so a non-zero here
     means the comparison itself is broken rather than the data. */
  t("real dist/sitemap-0.xml has nothing after its own newest date",
    futureLastmods(smUrls, lastmodPairs(smUrls).map(([, w]) => w).sort().at(-1)).length, 0);
  /* The committed file must already be reflowed — format-sitemap.mjs runs
     before this suite in `npm run build` — or two content PRs collide on
     one line again. */
  t("real dist/sitemap-0.xml is one entry per line (format-sitemap.mjs ran)",
    sitemapLineDefects(smUrls).join("; "), "");
  t("real dist/sitemap-index.xml is one entry per line",
    sitemapLineDefects(smIdx).join("; "), "");
  t("real dist/sitemap-0.xml is a fixed point of formatSitemap (a rebuild rewrites nothing)",
    formatSitemap(smUrls), smUrls);

  const htaccess = await readFile(path.join(dist, ".htaccess"), "utf8");
  /* The real file, which contains `immutable` four times in comments. */
  t("real dist/.htaccess has no header gaps",
    htaccessGaps(htaccess).join(" | "), "");
  t("real dist/.htaccess does contain `immutable` in comments (so the guard is live)",
    /immutable/.test(htaccess), true);
  /* The real file, broken the way it actually broke: one comment's tail moved
     onto a line of its own without the #. Generic over whichever comment
     matches first, so rewording the comments cannot quietly retire this. */
  t("real dist/.htaccess with one comment's tail unwrapped is caught",
    htaccessGaps(htaccess.replace(/^(\s*#.*\S) (\S+)$/m, "$1\n$2")).length, 1);
  /* The three mutations the #202 review ran against this file, all of which
     passed before: an <IfModule> stripped of its module, an orphaned <Else>,
     an unguarded CacheLookup. */
  t("real dist/.htaccess with its first <IfModule> argument removed is caught",
    htaccessGaps(htaccess.replace(/^<IfModule [^>]+>/m, "<IfModule>"))
      .some((g) => g.includes("<IfModule> has no argument")), true);
  t("real dist/.htaccess with an orphaned <Else> appended is caught",
    htaccessGaps(`${htaccess}\n<Else>\n  Header set X-Test "0"\n</Else>\n`).length, 1);
  t("real dist/.htaccess with an unguarded CacheLookup appended is caught",
    htaccessGaps(`${htaccess}\nCacheLookup on\n`).length, 1);
  /* Whichever spelling the real file ships, exactly as the verifier resolves
     it. These three pinned "-Report-Only" and so would have gone red the day
     #100 flips the header — with messages about missing script-src hashes,
     which reads as CSP drift and sends the reader after the wrong bug. That
     is the failure this whole commit exists to remove, in the file that is
     supposed to catch it. */
  const realCsp = cspHeaders(htaccess);
  t("real dist/.htaccess carries exactly one CSP header, either spelling",
    realCsp.length, 1);
  const realCspName = realCsp[0]?.name;
  t("real dist/.htaccess exists and carries a CSP with a script-src",
    cspDirective(htaccess, realCspName, "script-src") !== null, true);
  t("real dist/.htaccess script-src covers every inline script on /",
    cspScriptSrcDrift(cspDirective(htaccess, realCspName, "script-src"), inlineScriptHashes(home)).missing.length, 0);
  t("real dist/.htaccess script-src covers every inline script on /plan-your-trip/",
    cspScriptSrcDrift(cspDirective(htaccess, realCspName, "script-src"), inlineScriptHashes(plan)).missing.length, 0);
} else {
  console.log("  (dist/ absent — skipped the real-output tests; run `npm run build` first)");
}

/* ── remote-pages (§5 remote spot-check) ──
   The bug these encode: the remote leg sampled three hardcoded routes, so the
   25 M7 destination pages deployed to the dev site without one of them being
   fetched. `verify:remote` printed ok while nothing had verified the pages
   that had just shipped. A check that only looks at three routes cannot go red
   for the fourth, so these assert the route list tracks the build and that a
   page which does not answer is actually reported. */
const BUILT = [
  "/", "/destinations/", "/destinations/st-barths/", "/destinations/aspen/",
  "/destinations/falklands-south-georgia/", "/404.html",
];

t("remoteRoutes keeps every built page",
  remoteRoutes(BUILT).length, 5);
t("remoteRoutes drops 404.html — it is the error document, not a route",
  remoteRoutes(BUILT).includes("/404.html"), false);
t("remoteRoutes includes a page the old hardcoded sample never named",
  remoteRoutes(BUILT).includes("/destinations/aspen/"), true);
t("remoteRoutes dedupes and sorts, so the order cannot drift with walk order",
  remoteRoutes(["/b/", "/a/", "/b/"]).join(","), "/a/,/b/");

/* the broken shape: a page that does not answer must be reported */
t("remoteMisses reports a page that 404s on the server",
  remoteMisses([
    { route: "/", ok: true, status: 200 },
    { route: "/destinations/aspen/", ok: false, status: 404 },
  ]).join(""), "/destinations/aspen/ -> 404");
t("remoteMisses reports a transport failure, not just an HTTP status",
  remoteMisses([{ route: "/x/", ok: false, status: "ENOTFOUND" }]).join(""),
  "/x/ -> ENOTFOUND");
t("remoteMisses is empty when every page answers",
  remoteMisses([{ route: "/", ok: true, status: 200 }]).length, 0);

/* The false red this cost us: sweeping 122 routes made production 429 every
   one, and the first version reported "122 of 122 built pages do not answer"
   — a deploy catastrophe that had not happened. Throttling is inconclusive,
   never absence. */
const THROTTLED = [
  { route: "/", ok: false, status: 429 },
  { route: "/destinations/aspen/", ok: false, status: 503 },
  { route: "/gone/", ok: false, status: 404 },
];
t("a 429 is not counted as a missing page",
  remoteMisses(THROTTLED).join(""), "/gone/ -> 404");
t("a 503 is not counted as a missing page either",
  remoteMisses(THROTTLED).some((m) => m.includes("aspen")), false);
t("throttled routes are reported separately, so they are not silently a pass",
  remoteThrottled(THROTTLED).join(","), "/,/destinations/aspen/");
t("a genuine 404 is not mistaken for throttling",
  remoteThrottled(THROTTLED).includes("/gone/"), false);

/* ── remote-coverage ──
   "Reported separately" above was true, and separately meant notes.push(),
   which report() prints as `ok` and exits 0 on. A half-throttled sweep
   announced "NOT verified" under an ok prefix and returned success. These pin
   the arithmetic the failure message is built from. */
t("coverage: a throttled route does not count as answered",
  remoteCoverage(THROTTLED).answered, 1);

t("coverage: the definite 404 DOES count as answered — it is a real result",
  remoteCoverage(THROTTLED).unverified.includes("/gone/"), false);

t("coverage: unverified routes are listed, not just counted",
  remoteCoverage(THROTTLED).unverified.join(","), "/,/destinations/aspen/");

/* The shape that shipped green: most routes fine, a slice throttled. */
const PARTIAL = [
  { route: "/a/", ok: true, status: 200 },
  { route: "/b/", ok: true, status: 200 },
  { route: "/c/", ok: false, status: 429 },
];
t("coverage: a partial sweep is the real hole — 2 of 3 answered",
  `${remoteCoverage(PARTIAL).answered}/${remoteCoverage(PARTIAL).total}`, "2/3");

t("coverage: a partial sweep leaves something unverified, so it cannot pass",
  remoteCoverage(PARTIAL).unverified.length > 0, true);

/* A fully clean sweep must stay clean, or the check is just noise. */
const ALL_OK = [
  { route: "/a/", ok: true, status: 200 },
  { route: "/b/", ok: true, status: 200 },
];
t("coverage: a clean sweep reports nothing unverified",
  remoteCoverage(ALL_OK).unverified.length, 0);

t("coverage: a clean sweep answers everything",
  `${remoteCoverage(ALL_OK).answered}/${remoteCoverage(ALL_OK).total}`, "2/2");

/* A sweep of only definite misses is a deploy failure, not a coverage one —
   remote-pages reports it and coverage must not double-report. */
t("coverage: definite misses are answers, not coverage gaps",
  remoteCoverage([{ route: "/x/", ok: false, status: 404 }]).unverified.length, 0);

t("coverage: an empty sweep answers nothing and has nothing unverified",
  `${remoteCoverage([]).answered}/${remoteCoverage([]).total}`, "0/0");

/* ── the WIRING, which is the only thing that was ever broken ──
   Everything above pins arithmetic on a pure counter that was never wrong.
   The bug was that the throttled branch called notes.push(), which report()
   prints with an `ok` prefix and exits 0 on — so "NOT verified" shipped as a
   pass. Reverting that one call leaves every fixture above green, which is
   exactly how the predecessor got through: main's "throttled routes are
   reported separately, so they are not silently a pass" was green for the
   whole life of the bug it names.

   So assert the call itself. This reads the verifier's source rather than
   running it, because the alternative — spawning verify-deployment.mjs
   against a stub host — would drag in all 103 other checks and fail for
   reasons that have nothing to do with coverage. Narrow and literal on
   purpose: it goes red on the precise edit that regressed, and on nothing
   else. */
const verifierSrc = await readFile(path.join(ROOT, "tools", "verify-deployment.mjs"), "utf8");
/* Comments stripped: the branch's own comment says the words "notes.push()"
   while explaining why it must not call it, and an unstripped match on that
   is a fixture that fails on the correct code. */
const throttledBranch = (/if \(throttled\.length\) \{([\s\S]*?)\n  \}/.exec(verifierSrc)?.[1] ?? "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

t("coverage: the throttled branch exists and was found",
  throttledBranch.includes("throttled.slice"), true);

t("coverage: an unverified sweep FAILS — it does not merely note",
  /\bfail\(\s*"remote-coverage"/.test(throttledBranch), true);

t("coverage: and it never routes back through notes.push, which exits 0",
  /\bnotes\.push\(/.test(throttledBranch), false);

/* report() must actually exit non-zero on a failure, or the fail() above is
   decoration. The early return on the clean path is what makes this real. */
t("coverage: report() exits non-zero when anything failed",
  /if \(!failures\.length\) \{[\s\S]*?\n  process\.exit\(1\);/.test(verifierSrc), true);

/* ── sitemap-future-lastmod ──
   The shape that shipped: `/` and `/about/` dated 2026-08-25 in a sitemap
   built on 2026-08-24. An instant-compare against Date.now() passes on this
   input, because astro writes the date as midnight UTC and that instant had
   already passed by the time the 17:47 Pacific build ran — which is why these
   fixtures compare local days. */
const sm = (loc, lastmod) =>
  `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}T00:00:00.000Z</lastmod>` : ""}</url>`;

t("a lastmod after today is the shipped defect",
  futureLastmods(sm("https://x/about/", "2026-08-25"), "2026-08-24").length, 1);

t("the offending loc and date are both reported",
  JSON.stringify(futureLastmods(sm("https://x/about/", "2026-08-25"), "2026-08-24")),
  JSON.stringify([["https://x/about/", "2026-08-25"]]));

t("today itself is not in the future",
  futureLastmods(sm("https://x/", "2026-08-24"), "2026-08-24").length, 0);

t("a past lastmod passes",
  futureLastmods(sm("https://x/", "2026-08-18"), "2026-08-24").length, 0);

t("a page with no lastmod cannot borrow the next entry's date",
  JSON.stringify(futureLastmods(sm("https://x/no-date/", null) + sm("https://x/later/", "2026-08-25"), "2026-08-24")),
  JSON.stringify([["https://x/later/", "2026-08-25"]]));

t("the sitemap-index shape is scanned too, not just <url>",
  futureLastmods('<sitemap><loc>https://x/sitemap-0.xml</loc><lastmod>2026-08-25T00:00:00.000Z</lastmod></sitemap>', "2026-08-24").length, 1);

t("a clean sitemap yields nothing",
  futureLastmods(sm("https://x/", "2026-08-20") + sm("https://x/about/", "2026-08-24"), "2026-08-24").length, 0);

/* ── image-manifest-canonical ──
   Every image writer appended to MANIFEST.json, so unrelated image PRs both
   edited its final array element and conflicted. These fixtures pin the shared
   helper's target ordering and the verifier path that keeps every writer on
   it. Shape and uniqueness are part of the same canonical-write contract:
   sorting duplicate or malformed rows would only make bad data deterministic. */
const manifestEntry = (target, b64 = `images-b64/${path.basename(target)}.b64`, bytes = 1) =>
  ({ b64, target, bytes });
const manifestGood = [
  manifestEntry("public/assets/img/a.jpg"),
  manifestEntry("public/assets/img/z.jpg"),
];
const manifestBadOrder = [...manifestGood].reverse();

t("image-manifest: target-sorted entries pass",
  imageManifestDefects(manifestGood).length, 0);
t("image-manifest: the former append-at-the-end shape fails with both rows named",
  JSON.stringify(imageManifestDefects(manifestBadOrder)),
  JSON.stringify(["entry 2 (public/assets/img/a.jpg) sorts before entry 1 (public/assets/img/z.jpg)"]));
t("image-manifest: the shared writer sorts a copy by target",
  sortImageManifest(manifestBadOrder).map((entry) => entry.target).join(","),
  "public/assets/img/a.jpg,public/assets/img/z.jpg");
t("image-manifest: sorting does not mutate the caller's array",
  manifestBadOrder[0].target, "public/assets/img/z.jpg");
t("image-manifest: canonical output is indent-1 LF with one trailing newline",
  formatImageManifest(manifestBadOrder),
  '[\n {\n  "b64": "images-b64/a.jpg.b64",\n  "target": "public/assets/img/a.jpg",\n  "bytes": 1\n },\n {\n  "b64": "images-b64/z.jpg.b64",\n  "target": "public/assets/img/z.jpg",\n  "bytes": 1\n }\n]\n');
t("image-manifest: duplicate targets fail even with different b64 twins",
  imageManifestDefects([
    manifestEntry("public/assets/img/a.jpg", "images-b64/a-1.b64"),
    manifestEntry("public/assets/img/a.jpg", "images-b64/a-2.b64"),
  ]).some((d) => d.includes("duplicates target")), true);
t("image-manifest: one b64 twin cannot restore two targets",
  imageManifestDefects([
    manifestEntry("public/assets/img/a.jpg", "images-b64/shared.b64"),
    manifestEntry("public/assets/img/z.jpg", "images-b64/shared.b64"),
  ]).some((d) => d.includes("duplicates b64")), true);
t("image-manifest: invalid byte counts fail",
  imageManifestDefects([manifestEntry("public/assets/img/a.jpg", "images-b64/a.b64", -1)])
    .some((d) => d.includes("invalid bytes")), true);
t("image-manifest: a non-array root fails instead of being treated as empty",
  JSON.stringify(imageManifestDefects({})), JSON.stringify(["root is not an array"]));
t("image-manifest: the verifier routes defects through a failing check",
  /const manifestDefects = imageManifestDefects\(manifest\);[\s\S]*?for \(const d of manifestDefects\)[\s\S]*?fail\("image-manifest-canonical"/.test(verifierSrc), true);

const realImageManifest = JSON.parse(
  readFileSync(path.join(ROOT, "images-b64", "MANIFEST.json"), "utf8"));
t("image-manifest: the committed manifest is canonical",
  imageManifestDefects(realImageManifest).join("; "), "");
t("image-manifest: the committed manifest is the helper's fixed point",
  JSON.stringify(sortImageManifest(realImageManifest)), JSON.stringify(realImageManifest));

const imageManifestWriters = [
  "adopt-orphan-assets.mjs",
  "cap-image-width.py",
  "exp-card-intake.mjs",
  "make-dest-card-crops.mjs",
  "make-event-crops.mjs",
  "make-home-card-crops.mjs",
  "make-intro-crops.mjs",
  "make-itin-crops.mjs",
  "make-og-crops.mjs",
  "make-place-card-crops.mjs",
  "make-related-card-crops.mjs",
  "p87-page-lazy-images.mjs",
  "place-card-intake.mjs",
  "place-card-intake.py",
];
for (const file of imageManifestWriters) {
  const source = readFileSync(path.join(ROOT, "tools", file), "utf8");
  const usesSharedWriter = file.endsWith(".py")
    ? /image-manifest\.mjs/.test(source) && /subprocess\.run\(/.test(source)
    : /from "\.\/image-manifest\.mjs"/.test(source) && /\bwriteImageManifest\s*\(/.test(source);
  t(`image-manifest: ${file} writes through the shared helper`, usesSharedWriter, true);
}

/* ── sitemap-line-format ──
   @astrojs/sitemap emits each file as ONE line, dist/ is committed, and so two
   branches that each moved a different page's lastmod collided on that line
   (#189 vs #190, 2026-09-10). formatSitemap reflows to one entry per line;
   sitemapLineDefects is the verifier's tripwire for the stage being dropped.
   The first fixture is the exact shape the integration writes: no newline
   anywhere, no trailing newline. */
const oneLine = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  + sm("https://x/", "2026-08-20") + sm("https://x/about/", "2026-08-24") + "</urlset>";
const reflowed = formatSitemap(oneLine);
const oneLineIndex = '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="x"><sitemap><loc>https://x/sitemap-0.xml</loc><lastmod>2026-08-25T00:00:00.000Z</lastmod></sitemap></sitemapindex>';

t("line-format: the single-line file the integration emits is the defect (entries share a line, no trailing newline)",
  JSON.stringify(sitemapLineDefects(oneLine)),
  JSON.stringify(["line 1 holds 2 <url> entries", "no trailing newline"]));
t("line-format: the reflowed file passes",
  sitemapLineDefects(reflowed).length, 0);
t("line-format: reflow puts each entry on a line of its own, indented",
  reflowed.split("\n").filter((l) => /^  <url>.*<\/url>$/.test(l)).length, 2);
t("line-format: declaration, root open tag and root close tag get their own lines",
  reflowed.split("\n").slice(0, 2).concat(reflowed.split("\n").slice(-2)).join("|"),
  '<?xml version="1.0" encoding="UTF-8"?>|<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">|</urlset>|');
t("line-format: reflow keeps every byte that is not inter-element whitespace",
  reflowed.replace(/>\s+</g, "><").trim(), oneLine);
t("line-format: reflow is idempotent, so a rebuild of unchanged sources rewrites nothing",
  formatSitemap(reflowed), reflowed);
t("line-format: a reflowed file that lost its trailing newline is a defect",
  JSON.stringify(sitemapLineDefects(reflowed.trimEnd())), JSON.stringify(["no trailing newline"]));
t("line-format: an entry sharing a line with the root tag is a defect",
  sitemapLineDefects("<urlset>" + sm("https://x/", "2026-08-20") + "\n</urlset>\n").length, 1);
t("line-format: the sitemap-index shape is covered too",
  JSON.stringify(sitemapLineDefects(oneLineIndex)),
  JSON.stringify(["line 1: the <sitemap> entry shares its line with other markup", "no trailing newline"]));
t("line-format: reflowing the sitemap-index shape passes",
  sitemapLineDefects(formatSitemap(oneLineIndex)).length, 0);
t("line-format: reflow refuses a body it cannot place entirely into entries",
  (() => { try { formatSitemap("<urlset><url><loc>https://x/</loc></url>stray</urlset>"); return "wrote"; } catch { return "threw"; } })(),
  "threw");
t("line-format: reflow refuses input with no sitemap root",
  (() => { try { formatSitemap("<html></html>"); return "wrote"; } catch { return "threw"; } })(),
  "threw");
t("line-format: lastmodPairs still pairs every date across the new line breaks",
  lastmodPairs(reflowed).length, 2);
t("line-format: a file with no root is reported rather than passed",
  sitemapLineDefects("<html></html>\n").length, 1);

/* localDay is the fix itself, not just its guard, so these pin it directly.

   An earlier draft passed only a Date and leaned on the host's ambient
   timezone. That is inert wherever the two derivation paths happen to agree —
   not only at UTC, where the shift is by zero and they are definitionally
   identical, but at Europe/London too, where an August evening is +01:00 and a
   January morning is +00:00, so neither boundary crosses midnight UTC. CI
   runners default to UTC, so a guard written that way would have been
   permanently green precisely where it ran most.

   Injecting the offset removes the ambient dependency: every case below is
   deterministic on any host. Offsets are in getTimezoneOffset() convention,
   positive = west of UTC. Each of the first five fails against the pre-fix
   `mtime.toISOString().slice(0, 10)`, the fractional ones included — those are
   the cases whole-hour reasoning would have missed. */
const LD = (iso, off) => localDay(new Date(iso), off);

t("localDay: an evening west of UTC keeps its own day (PDT -07:00)",
  LD("2026-08-25T06:59:00Z", 420), "2026-08-24");

t("localDay: a morning east of UTC keeps its own day (JST +09:00)",
  LD("2025-12-31T15:30:00Z", -540), "2026-01-01");

t("localDay: a 45-minute offset is not rounded (Kathmandu +05:45)",
  LD("2026-08-24T18:20:00Z", -345), "2026-08-25");

t("localDay: a 12:45 offset is not rounded (Chatham +12:45)",
  LD("2026-08-24T11:20:00Z", -765), "2026-08-25");

t("localDay: a 30-minute western offset (St John's -02:30)",
  LD("2026-08-25T01:30:00Z", 150), "2026-08-24");

/* Cannot go red, and is here to say so: at offset 0 localDay IS the code it
   replaced. Documents the one host where these fixtures prove nothing. */
t("localDay: at UTC the shift is a no-op",
  LD("2026-08-24T12:00:00Z", 0), "2026-08-24");

/* The default is the host's own offset — the only path production takes,
   since pageLastmod and the verifier both call localDay(d). */
t("localDay defaults to the host offset rather than to zero",
  localDay(new Date(2026, 7, 24, 23, 59)),
  LD(new Date(2026, 7, 24, 23, 59).toISOString(), new Date(2026, 7, 24, 23, 59).getTimezoneOffset()));

/* ── shallow-checkout lastmod ── */

/* sitemapLastmods is the read-back path a shallow checkout takes: the deploy
   host clones one commit deep, `git log` then dates every source file at HEAD,
   and staging served all 122 URLs with the same lastmod on 2026-09-02. HEAD's
   own committed dist/sitemap-0.xml is the faithful record, so it is parsed
   instead. Same <loc>/<lastmod> pairing rule as lastmodPairs: an entry with
   no lastmod must not inherit the next entry's date. */
const SM_HEAD =
  `<urlset><url><loc>https://www.hymtravel.com/</loc><lastmod>2026-08-24T00:00:00.000Z</lastmod></url>` +
  `<url><loc>https://www.hymtravel.com/faq/</loc></url>` +
  `<url><loc>https://www.hymtravel.com/destinations/italy/</loc><lastmod>2026-08-29T00:00:00.000Z</lastmod></url></urlset>`;
const SM_DATES = sitemapLastmods(SM_HEAD);

t("shallow: a recorded date is keyed by pathname, not by URL",
  SM_DATES.get("/destinations/italy/"), "2026-08-29");
t("shallow: the root page is keyed as /",
  SM_DATES.get("/"), "2026-08-24");
t("shallow: an entry without a lastmod does not borrow the next entry's date",
  SM_DATES.has("/faq/"), false);
t("shallow: only dated entries are recorded",
  SM_DATES.size, 2);
t("shallow: a document that is not a sitemap records nothing",
  sitemapLastmods("<html>not a sitemap</html>").size, 0);

/* Against the real committed sitemap: every dated URL must read back, or the
   shallow path would silently drop lastmods the full-history build produced. */
if (GIT_AVAILABLE) {
  const headSm = execFileSync("git", ["show", "HEAD:dist/sitemap-0.xml"], { cwd: ROOT, encoding: "utf8" });
  t("shallow: HEAD's committed sitemap reads back one date per dated URL",
    sitemapLastmods(headSm).size, lastmodPairs(headSm).length);
}

/* ── node-floor ── */

/* The build machine's default Node is 20.19.0 and Astro 7 needs >=22.12.0, so
   `npm run build` died a few seconds in with a message that named the problem
   but not the fix. tools/check-node.mjs now fails first, in milliseconds.
   These fixtures are the reason to believe it: each names a version that must
   be REJECTED, not only ones that pass.

   The floor is written out here rather than read from package.json on purpose.
   Reading it would make the fixtures agree with whatever engines happens to
   say — including the "22.x" that was there before, which was wrong in both
   directions at once.

   So read 22.12.0 below as a fixed comparison value, not as this repo's floor:
   it is Astro's, and the tree's real floor is higher. What engines.node has to
   clear is checked by the engines-floor fixtures further down. */

t("node-floor: the build machine's default Node is rejected",
  satisfiesNodeRange(">=22.12.0", "v20.19.0"), false);

/* The half of the old "22.x" range that was too loose: Astro rejects these. */
t("node-floor: the last 22 release below the floor is rejected",
  satisfiesNodeRange(">=22.12.0", "v22.11.0"), false);

t("node-floor: a whole major below the floor is rejected",
  satisfiesNodeRange(">=22.12.0", "v21.7.3"), false);

t("node-floor: the floor itself passes",
  satisfiesNodeRange(">=22.12.0", "v22.12.0"), true);

/* The half of the old "22.x" range that was too tight: this is the version the
   site is actually built on, and "22.x" excluded it. */
t("node-floor: the Node the site is built on passes",
  satisfiesNodeRange(">=22.12.0", "v24.16.0"), true);

t("node-floor: a prerelease compares on its numbers, not its tag",
  satisfiesNodeRange(">=22.12.0", "v23.0.0-nightly20260101abc"), true);

/* Not understood is its own answer, distinct from pass and from fail. The
   caller prints it rather than guessing — a comparator that returns true for a
   range it cannot read is how the wrong Node gets through. */
t("node-floor: the old \"22.x\" range is reported unreadable, not passed",
  satisfiesNodeRange("22.x", "v24.16.0"), null);

t("node-floor: a caret range is reported unreadable, not passed",
  satisfiesNodeRange("^22.12.0", "v24.16.0"), null);

t("node-floor: a missing engines value is unreadable",
  satisfiesNodeRange(undefined, "v24.16.0"), null);

t("node-floor: an unparseable version is unreadable",
  satisfiesNodeRange(">=22.12.0", "not-a-version"), null);

t("node-floor: process.version's leading v is optional",
  satisfiesNodeRange(">=22.12.0", "24.16.0"), true);

t("node-floor: a version parses to its three numbers",
  parseNodeVersion("v24.16.0")?.join("."), "24.16.0");

t("node-floor: a prerelease suffix is dropped by the parser",
  parseNodeVersion("v23.0.0-nightly20260101abc")?.join("."), "23.0.0");

/* ── engines-floor ── */

/* `npm ci` enforces engines.node for EVERY package it installs, so the floor
   that governs the deploy host is the highest one in the tree — not the one
   package.json happens to declare.

   These fixtures exist because that gap shipped. engines.node read
   `>=22.12.0`, Astro 7's floor, while astro -> unifont -> undici@8 had moved
   to `>=22.19.0`; hPanel's `22.x` resolved to v22.18.0, between the two, and
   the 2026-08-29 deploy failed in `npm ci` before Astro ran. The first fixture
   below is that exact shape, and it must come back `drift`.

   Floors are written out rather than read from package.json, for the same
   reason the node-floor fixtures above are: fixtures that read the value under
   test agree with it even when it is wrong. */

/* Local rather than the LOCK helper further down — that one is declared below
   this point and would be in its temporal dead zone here. */
const ENGLOCK = (packages) => ({ lockfileVersion: 3, packages });
const NEEDS = (range) => ({ engines: { node: range } });

t("engines-floor: the shape that broke the 2026-08-29 deploy is caught",
  engineFloorDrift(">=22.12.0", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "drift");

t("engines-floor: the drift names the package that demands more",
  engineFloorDrift(">=22.12.0", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).strictest.pkg,
  "node_modules/undici");

t("engines-floor: raising engines.node to the real floor clears it",
  engineFloorDrift(">=22.19.0", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "ok");

t("engines-floor: declaring more than the tree needs is fine",
  engineFloorDrift(">=24.0.0", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "ok");

/* One patch release apart is the whole margin this check defends: v22.18.0
   cleared 22.12.0 and missed 22.19.0, and that is where the deploy died. */
t("engines-floor: a single patch release of drift is still drift",
  engineFloorDrift(">=22.18.0", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "drift");

t("engines-floor: the strictest floor wins, not the first or the last",
  engineFloorDrift(">=22.12.0", ENGLOCK({
    "node_modules/a": NEEDS(">=18.0.0"),
    "node_modules/b": NEEDS(">=22.19.0"),
    "node_modules/c": NEEDS(">=20.9.0"),
  })).strictest.pkg, "node_modules/b");

/* The root entry mirrors engines.node itself. Counting it would let the
   declared value satisfy the check by being its own strictest dependency, and
   the check could never go red. */
t("engines-floor: the root entry cannot vouch for itself",
  engineFloorDrift(">=22.19.0", ENGLOCK({ "": NEEDS(">=99.0.0") })).state,
  "no-floors");

/* Real trees carry ranges this deliberately does not parse — the tree here has
   107 of them, @astrojs/compiler-binding's `^20.19.0 || >=22.12.0` among them.
   They are counted and reported, never guessed at, so the check can miss a
   floor but can never invent one and block a good build. */
t("engines-floor: an or-range dependency is counted unreadable, not guessed",
  engineFloorDrift(">=22.12.0", ENGLOCK({ "node_modules/a": NEEDS("^20.19.0 || >=22.12.0") })).unreadable,
  1);

t("engines-floor: an unreadable dependency range contributes no floor",
  engineFloorDrift(">=22.12.0", ENGLOCK({ "node_modules/a": NEEDS("^20.19.0 || >=22.12.0") })).state,
  "no-floors");

t("engines-floor: dependencies with no engines block are skipped, not failed",
  engineFloorDrift(">=22.19.0", ENGLOCK({ "node_modules/a": {}, "node_modules/b": NEEDS(">=22.19.0") })).considered,
  1);

/* An engines.node nobody can evaluate is a failure, not a pass: check-node.mjs
   waves the build through on one, so nothing else is left enforcing it. */
t("engines-floor: the old \"22.x\" engines value fails rather than passing",
  engineFloorDrift("22.x", ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "unreadable-declared");

t("engines-floor: a missing engines.node is a failure",
  engineFloorDrift(undefined, ENGLOCK({ "node_modules/undici": NEEDS(">=22.19.0") })).state,
  "undeclared");

t("engines-floor: an unreadable lockfile is not reported as a pass",
  engineFloorDrift(">=22.19.0", null).state, "unreadable-lockfile");

t("engines-floor: a lockfile with no packages map is not reported as a pass",
  engineFloorDrift(">=22.19.0", { lockfileVersion: 3 }).state, "unreadable-lockfile");

/* The live tree, as a canary: if a future dependency bump raises the real
   floor past engines.node, this goes red here rather than on the deploy host.
   It reads both files on purpose — the fixtures above already pin the logic,
   so this one is free to assert on the repo as it actually stands. */
t("engines-floor: this repo's engines.node covers its own dependency tree",
  engineFloorDrift(
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).engines?.node,
    JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8")),
  ).state, "ok");

/* ── lockfile-metadata ── */

/* An `npm install` here once deleted 102 lines from package-lock.json, every
   one a "libc" block on a Linux-targeted optional dependency. Nothing on this
   machine installs those packages, so nothing on this machine noticed; the
   deploy host is where it would have shown up.

   These fixtures carry more weight than most, because the failure was NOT
   reproducible on demand — two npm versions and two install shapes all
   preserved the field when this was written. The check has to be trustworthy
   on its own terms rather than validated against a live repro. */

const LOCK = (packages) => ({ lockfileVersion: 3, packages });
const GNU = { libc: ["glibc"], os: ["linux"], cpu: ["x64"] };

t("lockfile: an unchanged lockfile loses nothing",
  lockfileMetadataLoss(LOCK({ "node_modules/a": GNU }), LOCK({ "node_modules/a": GNU })).length, 0);

t("lockfile: a deleted libc block is caught",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { libc: ["glibc"] } }),
    LOCK({ "node_modules/a": {} })).length, 1);

t("lockfile: the caught entry names the package, field and value",
  JSON.stringify(lockfileMetadataLoss(
    LOCK({ "node_modules/a": { libc: ["glibc"] } }),
    LOCK({ "node_modules/a": {} }))[0]),
  JSON.stringify({ pkg: "node_modules/a", field: "libc", missing: ["glibc"] }));

/* The subtle shape: musl dropped, glibc kept. A check that counted how many
   entries carry libc would score this clean. */
t("lockfile: a shrunk libc array is caught, not only a deleted one",
  JSON.stringify(lockfileMetadataLoss(
    LOCK({ "node_modules/a": { libc: ["glibc", "musl"] } }),
    LOCK({ "node_modules/a": { libc: ["glibc"] } }))[0]?.missing),
  JSON.stringify(["musl"]));

t("lockfile: os is watched too",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { os: ["linux"] } }),
    LOCK({ "node_modules/a": {} })).length, 1);

t("lockfile: cpu is watched too",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { cpu: ["arm64"] } }),
    LOCK({ "node_modules/a": {} })).length, 1);

t("lockfile: one entry losing two fields reports both",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": GNU }),
    LOCK({ "node_modules/a": { cpu: ["x64"] } })).length, 2);

/* Removing a dependency is a dependency change and the diff shows it. Only an
   entry that survived and came back thinner is metadata loss. */
t("lockfile: a package removed outright is not metadata loss",
  lockfileMetadataLoss(LOCK({ "node_modules/a": GNU }), LOCK({})).length, 0);

t("lockfile: a package added with metadata is not a loss",
  lockfileMetadataLoss(LOCK({}), LOCK({ "node_modules/a": GNU })).length, 0);

t("lockfile: gaining a field is not a loss",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": {} }),
    LOCK({ "node_modules/a": GNU })).length, 0);

t("lockfile: an entry with no platform fields either side is clean",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0" } }),
    LOCK({ "node_modules/a": { version: "1.0.1" } })).length, 0);

t("lockfile: a lockfile with no packages key does not throw",
  lockfileMetadataLoss({}, {}).length, 0);

/* Which lockfile the real-file guards below judge. The bug these cover: they
   read the working tree, which on a deploy host is whatever that host's own
   install left behind — and Hostinger's install leaves one with every platform
   field stripped, so the suite failed there on a repo condition that was
   never true. Both directions matter, and the second matters more: a stripped
   file reaching HEAD must still be able to fail the guard. */
const V1 = { version: "1.0.0", integrity: "sha512-aaa", ...GNU };
const V1_BARE = { version: "1.0.0", integrity: "sha512-aaa" };
const V2_BARE = { version: "2.0.0", integrity: "sha512-bbb" };

t("lockfile-subject: no git means no baseline to judge against",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1 }), false).lock, null);

t("lockfile-subject: a HEAD with no usable lockfile is not judged here",
  lockfileDriftSubject(null, LOCK({ "node_modules/a": V1 }), true).lock, null);

t("lockfile-subject: JSON that parses but is not a lockfile is not judged here",
  lockfileDriftSubject({ packages: [] }, LOCK({ "node_modules/a": V1 }), true).lock, null);

/* The installer's signature: same artifact, platform fields gone. § 4c fails on
   exactly this, so the subject here stays the committed file — which is what
   stops a deploy host's rewritten copy from failing a guard about the repo. */
t("lockfile-subject: fields stripped off an unchanged artifact leaves HEAD the subject",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1_BARE }), true).source,
  "committed");

t("lockfile-subject: and the lockfile handed back is HEAD's, with its metadata intact",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1_BARE }), true)
    .lock.packages["node_modules/a"].libc[0],
  "glibc");

/* Codex review on #139, P2. A version that moved is a dependency bump being
   prepared, and § 4c's artifact gate goes quiet for it — so the working file is
   the one that has to be judged, before it is committed rather than after. */
t("lockfile-subject: a changed version makes the working lockfile the subject",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V2_BARE }), true).source,
  "candidate");

t("lockfile-subject: a changed integrity on the same version is a candidate too",
  lockfileDriftSubject(
    LOCK({ "node_modules/a": V1 }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-ccc" } }), true).source,
  "candidate");

/* The whole point of the branch above: an upgrade that strips every platform
   field must be catchable BEFORE it is committed. The subject is the working
   file, so the guard below reads 0 and fails. */
t("lockfile-subject: an upgrade that lost all platform metadata is judged on the new file",
  Object.values(lockfileDriftSubject(
    LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V2_BARE }), true)
    .lock.packages).filter((p) => Array.isArray(p.libc)).length,
  0);

/* The guard can still go red on what is committed, too. A stripped lockfile
   that reached HEAD comes back as the subject rather than as `null`, so
   REAL_LIBC reads 0 and the assertion below fails. Skipping instead would be
   the hole. */
t("lockfile-subject: a committed lockfile with nothing left is still judged, not skipped",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1_BARE }), LOCK({ "node_modules/a": V1_BARE }), true).lock === null,
  false);

/* An unreadable working copy is § 4c's failure to report. Judging HEAD keeps
   this suite from crashing on it or seconding it. */
t("lockfile-subject: an unreadable working copy falls back to HEAD",
  lockfileDriftSubject(LOCK({ "node_modules/a": V1 }), null, true).source, "committed");

/* ── lockfile-restore ──

   The first stage of `npm run build`, and the only stage that writes to a
   source file. It adds missing platform values back onto entries that are the
   same artifact in both lockfiles, and touches nothing else — so the fixtures
   that matter most are the ones proving what it leaves ALONE.

   Two earlier versions reverted the whole file to HEAD instead, and each needed
   a rule for when reverting was safe. Both rules were wrong in opposite
   directions, which is why the approach is gone: see lockfilePlatformPatch. */

const patch = (a, b) => lockfilePlatformPatch(a, b);

t("lockfile-patch: the installer signature is repaired",
  patch(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1_BARE })).restored.length, 3);

t("lockfile-patch: and the repaired entry carries HEAD's values again",
  JSON.stringify(patch(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1_BARE }))
    .lockfile.packages["node_modules/a"].libc),
  JSON.stringify(["glibc"]));

t("lockfile-patch: an intact working copy is left alone",
  patch(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1 })).lockfile, null);

/* THE DEPLOY THAT FAILED. Hostinger's install does not merely strip fields, it
   re-resolves the tree — so the working lockfile differs from HEAD by an added
   package as well, and the previous "refuse unless the dependency set is
   identical" rule declined to run. The build log read "lost 34 platform
   field(s) AND carries real changes ... Refusing". Now the fields come back AND
   the added package stays. */
t("lockfile-patch: a package added alongside the strip is kept, and the strip repaired",
  (() => {
    const r = patch(
      LOCK({ "node_modules/a": V1 }),
      LOCK({ "node_modules/a": V1_BARE, "node_modules/b": { version: "2.0.0" } }));
    return `${r.restored.length} restored, b=${!!r.lockfile.packages["node_modules/b"]}`;
  })(),
  "3 restored, b=true");

/* Codex review on #140, P2, in its original form: an install that carries real
   work AND drops platform fields is the 2026-08 incident itself. Nothing is
   reverted now, so the work simply survives. */
t("lockfile-patch: a bumped version elsewhere survives the repair",
  (() => {
    const r = patch(
      LOCK({ "node_modules/a": V1, "node_modules/b": { version: "1.0.0", integrity: "sha512-b1" } }),
      LOCK({ "node_modules/a": V1_BARE, "node_modules/b": { version: "9.9.9", integrity: "sha512-b9" } }));
    return `${r.restored.length} restored, b=${r.lockfile.packages["node_modules/b"].version}`;
  })(),
  "3 restored, b=9.9.9");

t("lockfile-patch: a changed root dependency range survives the repair",
  patch(
    LOCK({ "": { version: "1.0.0", dependencies: { astro: "^7.2.9" } }, "node_modules/a": V1 }),
    LOCK({ "": { version: "1.0.0", dependencies: { astro: "^8.0.0" } }, "node_modules/a": V1_BARE }))
    .lockfile.packages[""].dependencies.astro,
  "^8.0.0");

/* A changed artifact's platform support is upstream's business — HEAD's record
   describes a different version, so it is not evidence about this one. Left
   alone; a wholesale strip during an upgrade stays the drift guard's to catch,
   by judging the candidate rather than HEAD. One condition per check. */
t("lockfile-patch: a bumped package's own metadata is not ours to restore",
  patch(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V2_BARE })).lockfile, null);

t("lockfile-patch: nor is it when only integrity moved",
  patch(LOCK({ "node_modules/a": V1 }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-ccc" } })).lockfile, null);

/* Union, not overwrite. The claim is that this never removes a value, so a
   value the working copy has and HEAD does not has to survive. */
t("lockfile-patch: a value HEAD does not have is kept, not narrowed away",
  JSON.stringify(patch(
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-aaa", libc: ["glibc", "musl"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-aaa", libc: ["uclibc"] } }))
    .lockfile.packages["node_modules/a"].libc),
  JSON.stringify(["glibc", "musl", "uclibc"]));

t("lockfile-patch: a narrowed array is widened back to what HEAD recorded",
  JSON.stringify(patch(
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-aaa", libc: ["glibc", "musl"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-aaa", libc: ["glibc"] } }))
    .lockfile.packages["node_modules/a"].libc),
  JSON.stringify(["glibc", "musl"]));

t("lockfile-patch: a removed package is not resurrected",
  patch(LOCK({ "node_modules/a": V1, "node_modules/b": { version: "2.0.0" } }),
    LOCK({ "node_modules/a": V1 })).lockfile, null);

t("lockfile-patch: an unparseable working copy is not overwritten",
  patch(LOCK({ "node_modules/a": V1 }), null).lockfile, null);

t("lockfile-patch: no committed baseline means no repair",
  patch(null, LOCK({ "node_modules/a": V1_BARE })).lockfile, null);

t("lockfile-patch: JSON that parses but is not a lockfile is not repaired",
  patch({ packages: [] }, LOCK({ "node_modules/a": V1_BARE })).lockfile, null);

/* The repair actually closes what § 4c reports — the two agree, rather than
   the build passing one and failing the other. */
t("lockfile-patch: after the repair there are no losses left for § 4c to find",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": V1 }),
    patch(LOCK({ "node_modules/a": V1 }), LOCK({ "node_modules/a": V1_BARE })).lockfile).length,
  0);

/* Against the real file, and against HEAD on BOTH sides deliberately.

   Codex review on #140, P1: this asserted the working copy was clean, which is
   only true while it is. Mid-upgrade the honest answer differs, and since
   `npm run build` must pass before every commit, that assertion made the
   mandated workflow impossible at exactly the moment it matters. HEAD against
   itself is clean in every state and still proves the predicate matches the
   shape of the real lockfile. */
if (REAL_HEAD_LOCK) {
  t("lockfile-patch: the real committed lockfile against itself needs no repair",
    lockfilePlatformPatch(REAL_HEAD_LOCK, REAL_HEAD_LOCK).lockfile, null);

  /* And the real incident replayed on the real file: strip every libc block the
     way the host does, and every one must come back. */
  t("lockfile-patch: stripping libc from the real lockfile is fully repaired",
    lockfilePlatformPatch(REAL_HEAD_LOCK, (() => {
      const stripped = JSON.parse(JSON.stringify(REAL_HEAD_LOCK));
      for (const p of Object.values(stripped.packages)) delete p.libc;
      return stripped;
    })()).restored.length,
    Object.values(REAL_HEAD_LOCK.packages).filter((p) => Array.isArray(p.libc)).length);
}

/* Against the real file rather than a fixture, the way the dist/ block at the
   end of this file works — so a predicate that stops matching the shape npm
   actually writes fails here too. The expected value is derived from the
   lockfile, not typed in, so a dependency change moves both sides together.

   Not read from the working tree unconditionally, and not from HEAD
   unconditionally either — see lockfileDriftSubject() in repo-checks.mjs. HEAD
   while the working copy carries only the kind of change an installer makes,
   which is what stops a deploy host's rewritten lockfile from failing a guard
   about this repo; the working copy once it carries a real dependency bump,
   which is the window § 4c is blind to. */
const { lock: REAL_LOCK, source: REAL_SOURCE } =
  lockfileDriftSubject(REAL_HEAD_LOCK, WORKING_LOCK, GIT_AVAILABLE);
const REAL_LIBC = REAL_LOCK
  ? Object.values(REAL_LOCK.packages).filter((p) => Array.isArray(p.libc)).length
  : 0;

if (!REAL_LOCK) {
  /* Not silence: a guard that stopped running has to say so, or "fewer
     fixtures ran" is indistinguishable from "more fixtures passed". */
  skips.push("lockfile: real-file drift guards — no lockfile baseline to read here (no git, or HEAD carries none; § 4c fails on the second)");
} else {
  /* Named after the file actually judged. "committed" said the wrong thing on
     a deploy host and cost a build; a name that cannot say which file it read
     is what made that failure unreadable. */
  t(`lockfile: the ${REAL_SOURCE} lockfile carries platform metadata to lose`,
    REAL_LIBC > 0, true);

  t("lockfile: the real lockfile against itself loses nothing",
    lockfileMetadataLoss(REAL_LOCK, REAL_LOCK).length, 0);

  /* The reported incident, replayed on the real file: strip every libc block
     the way that install did, and every one of them must come back named. */
  t("lockfile: stripping libc from the real lockfile is caught on every entry",
    lockfileMetadataLoss(REAL_LOCK, (() => {
      const stripped = JSON.parse(JSON.stringify(REAL_LOCK));
      for (const p of Object.values(stripped.packages)) delete p.libc;
      return stripped;
    })()).length, REAL_LIBC);
}

/* Codex review on #118, P2. Comparing by package key alone made a legitimate
   upgrade unfixable: a package that genuinely drops musl in its next major
   would fail this check, `npm run build` must pass before every commit, and
   there was no override. The gate is now the artifact — same key, same
   version, same resolved tarball — which keeps the real signal, because the
   install this exists to catch deleted 102 libc blocks without touching a
   single version. */

t("lockfile: the same version losing a field is still caught",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0" } })).length, 1);

t("lockfile: an upgrade that narrows platform support is not metadata loss",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", libc: ["glibc", "musl"] } }),
    LOCK({ "node_modules/a": { version: "2.0.0", libc: ["glibc"] } })).length, 0);

t("lockfile: an upgrade that drops a field entirely is not metadata loss",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "2.0.0" } })).length, 0);

t("lockfile: a downgrade is a different artifact too",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "2.0.0", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0" } })).length, 0);

/* Codex review on #119, P2. Artifact identity was `resolved` — the download
   URL. An install pointed at a mirror or an alternate registry rewrites that
   while fetching identical bytes, so the tripwire skipped every entry such an
   install touched: the hole reopened for precisely the unusual install most
   likely to mangle a lockfile. Identity is the content hash. */

t("lockfile: the same bytes fetched from a mirror are still compared",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", resolved: "https://r/a-1.0.0.tgz", integrity: "sha512-AAA", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", resolved: "https://mirror/a-1.0.0.tgz", integrity: "sha512-AAA" } })).length, 1);

t("lockfile: a different integrity at the same version is a different artifact",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-AAA", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-BBB" } })).length, 0);

t("lockfile: the same version and integrity losing a field is caught",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-AAA", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-AAA" } })).length, 1);

/* Entries carrying no integrity — the root entry is one of them — are compared
   rather than skipped, on both sides and on either side alone. The safe
   direction when identity cannot be established is to look. */
t("lockfile: an entry with no integrity on either side is still compared",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0" } })).length, 1);

t("lockfile: integrity appearing on only one side does not skip the entry",
  lockfileMetadataLoss(
    LOCK({ "node_modules/a": { version: "1.0.0", libc: ["glibc"] } }),
    LOCK({ "node_modules/a": { version: "1.0.0", integrity: "sha512-AAA" } })).length, 1);

/* Codex review on #118, P2. When either lockfile could not be read the check
   pushed a note — and notes print with an `ok` prefix and exit 0, so the
   tripwire was bypassed exactly when something was already wrong, while the
   comment above it claimed "not a pass". Both states now fail, and the branch
   that decides is a function so a fixture can hold it there. */

t("lockfile-state: two readable lockfiles are comparable",
  lockfileCheckState({ packages: {} }, { packages: {} }), "comparable");

t("lockfile-state: an unreadable working lockfile is reported, not skipped",
  lockfileCheckState({ packages: {} }, null), "unreadable-working");

t("lockfile-state: an unreadable baseline is reported, not skipped",
  lockfileCheckState(null, { packages: {} }), "unreadable-baseline");

t("lockfile-state: a corrupt working copy outranks a missing baseline",
  lockfileCheckState(null, null), "unreadable-working");

t("lockfile-state: a non-object working lockfile is unreadable",
  lockfileCheckState({ packages: {} }, "not json"), "unreadable-working");

/* Codex review on #119, P2. `typeof [] === "object"`, so an array and an
   object with no packages map both passed as comparable. The comparison then
   found no losses in a map with no entries and announced that metadata was
   retained "on 0 entries" — a corrupt working copy passing as verified, which
   is the case the state check exists to fail. */

t("lockfile-state: an array is not a lockfile",
  lockfileCheckState({ packages: {} }, []), "unreadable-working");

t("lockfile-state: an object with no packages map is not a lockfile",
  lockfileCheckState({ packages: {} }, {}), "unreadable-working");

t("lockfile-state: a packages array is not a packages map",
  lockfileCheckState({ packages: {} }, { packages: [] }), "unreadable-working");

t("lockfile-state: a null packages map is not a packages map",
  lockfileCheckState({ packages: {} }, { packages: null }), "unreadable-working");

t("lockfile-state: the same shape rules apply to the baseline",
  lockfileCheckState({ packages: [] }, { packages: {} }), "unreadable-baseline");

/* Codex review on #119, P2. Failing when git is absent broke builds from a
   `git archive` export, which this repo supports: tools/git-lastmod.mjs
   catches unavailable git and resolves every sitemap date to undefined rather
   than failing. A missing baseline for that reason is a skip, not a defect —
   but a corrupt working copy is still a defect, git or no git. */

t("lockfile-state: no git means no baseline to compare against, not a failure",
  lockfileCheckState(null, { packages: {} }, false), "no-git");

t("lockfile-state: git present but no committed lockfile is still a failure",
  lockfileCheckState(null, { packages: {} }, true), "unreadable-baseline");

t("lockfile-state: a corrupt working copy outranks having no git",
  lockfileCheckState(null, {}, false), "unreadable-working");

t("lockfile-state: git availability defaults to present",
  lockfileCheckState(null, { packages: {} }), "unreadable-baseline");

/* ── lockfile-coverage ── */

/* A loss scan reports what it FOUND, which says nothing about what it COVERED.
   A working lockfile emptied to {"packages":{}} produces no losses at all --
   every baseline entry is absent and skipped -- so the check announced success
   and printed "keeps its platform metadata on 0 entries", counting the working
   file instead of the comparison. Measured before this was added: an emptied
   lockfile and one truncated to a single unrelated entry both exited 0.

   The gate is `shared`, not `compared`. A real dependency upgrade drives
   `compared` towards zero while `shared` stays high, and must not be mistaken
   for a truncated file. */

const COV = (pkgs) => ({ packages: pkgs });
const A1 = { version: "1.0.0", integrity: "sha512-AAA", libc: ["glibc"] };

t("coverage: an identical lockfile is fully covered",
  JSON.stringify(lockfileCoverage(COV({ "node_modules/a": A1, "node_modules/b": A1 }),
                                  COV({ "node_modules/a": A1, "node_modules/b": A1 }))),
  JSON.stringify({ baselineEntries: 2, shared: 2, compared: 2 }));

t("coverage: an emptied working lockfile shares nothing",
  JSON.stringify(lockfileCoverage(COV({ "node_modules/a": A1 }), COV({}))),
  JSON.stringify({ baselineEntries: 1, shared: 0, compared: 0 }));

t("coverage: a lockfile truncated to unrelated entries shares nothing",
  lockfileCoverage(COV({ "node_modules/a": A1 }), COV({ "node_modules/zzz": A1 })).shared, 0);

/* The case the gate must NOT catch: everything upgraded. Keys still line up,
   so `shared` stays at full, while `compared` drops to zero. */
t("coverage: a wholesale upgrade still shares every key",
  JSON.stringify(lockfileCoverage(
    COV({ "node_modules/a": { version: "1.0.0" }, "node_modules/b": { version: "1.0.0" } }),
    COV({ "node_modules/a": { version: "2.0.0" }, "node_modules/b": { version: "2.0.0" } }))),
  JSON.stringify({ baselineEntries: 2, shared: 2, compared: 0 }));

t("coverage: a changed integrity counts as shared but not compared",
  JSON.stringify(lockfileCoverage(
    COV({ "node_modules/a": { version: "1.0.0", integrity: "sha512-AAA" } }),
    COV({ "node_modules/a": { version: "1.0.0", integrity: "sha512-BBB" } }))),
  JSON.stringify({ baselineEntries: 1, shared: 1, compared: 0 }));

t("coverage: an empty baseline is vacuously covered",
  JSON.stringify(lockfileCoverage(COV({}), COV({ "node_modules/a": A1 }))),
  JSON.stringify({ baselineEntries: 0, shared: 0, compared: 0 }));

/* Against the real file: the lockfile compared with itself covers every entry,
   so the note the build prints is the whole file, not a subset.

   Guarded on REAL_LOCK like the block above it. Codex review on #139, P2: this
   one was left reading REAL_LOCK unconditionally, so a build with no git — a
   `git archive` export, which this repo supports and which git-lastmod.mjs
   already handles by design — died on `Cannot read properties of null` before
   the suite could report the skip it had just decided on. Reproduced by running
   the suite with git off PATH. */
if (!REAL_LOCK) {
  skips.push("coverage: the real lockfile against itself — same missing baseline as above");
} else {
  t("coverage: the real lockfile against itself is fully covered",
    JSON.stringify(lockfileCoverage(REAL_LOCK, REAL_LOCK)),
    JSON.stringify({
      baselineEntries: Object.keys(REAL_LOCK.packages).length,
      shared: Object.keys(REAL_LOCK.packages).length,
      compared: Object.keys(REAL_LOCK.packages).length,
    }));
}

/* ── dist-line-endings ── */

/* dist/ is stored `-text`, so a CR in built output is a byte Git keeps and the
   deploy uploads. 123 of the 133 committed dist files used to carry mixed
   endings and every rebuild flipped an arbitrary subset of them; one PR
   changing a single page carried 82. */

t("dist-eol: clean text has no defect",
  crDefect("<html>\n<body>\n</body>\n</html>\n"), null);

t("dist-eol: empty content has no defect",
  crDefect(""), null);

t("dist-eol: a single CRLF is caught",
  JSON.stringify(crDefect("a\r\nb")), JSON.stringify({ count: 1, firstLine: 1 }));

t("dist-eol: the reported line is where the first CR is, not the first line",
  JSON.stringify(crDefect("a\nb\nc\r\nd")), JSON.stringify({ count: 1, firstLine: 3 }));

/* The shape that made git treat ExperienceLayout.astro as binary, and the one
   a count of CRLF pairs would miss. */
t("dist-eol: a lone CR is caught, not only CRLF",
  JSON.stringify(crDefect("a\rb")), JSON.stringify({ count: 1, firstLine: 1 }));

t("dist-eol: every CR is counted, not just the first",
  crDefect("a\r\nb\r\nc\r\n")?.count, 3);

t("dist-eol: reads Buffers byte-exactly, the way the verifier passes them",
  JSON.stringify(crDefect(Buffer.from("a\r\nb", "utf8"))),
  JSON.stringify({ count: 1, firstLine: 1 }));

t("dist-eol: a CR inside a line counts, not only at a line end",
  crDefect("<p>one\rtwo</p>")?.count, 1);

/* Which files get read as text. Unknown extension means check it: a text type
   nobody listed is how the churn would come back unnoticed, and a binary type
   nobody listed fails loudly and is a one-line fix. */
t("dist-eol: html is text",       isBinaryDistFile("dist/index.html"), false);
t("dist-eol: css is text",        isBinaryDistFile("dist/_astro/a.css"), false);
t("dist-eol: xml is text",        isBinaryDistFile("dist/sitemap-0.xml"), false);
t("dist-eol: .htaccess is text",  isBinaryDistFile("dist/.htaccess"), false);
t("dist-eol: jpg is binary",      isBinaryDistFile("dist/assets/img/a.jpg"), true);
t("dist-eol: woff2 is binary",    isBinaryDistFile("dist/fonts/a.woff2"), true);
t("dist-eol: extensions match case-insensitively",
  isBinaryDistFile("dist/assets/img/A.JPG"), true);
t("dist-eol: a file with no extension is treated as text",
  isBinaryDistFile("dist/CNAME"), false);
t("dist-eol: an unlisted extension is treated as text",
  isBinaryDistFile("dist/app.js"), false);

/* Against the build's real output, which by the time these run has just been
   written by astro. A predicate that stops matching what the build emits fails
   here rather than in review. */
t("dist-eol: the built home page is LF",
  crDefect(readFileSync(path.join(ROOT, "dist", "index.html"))), null);

t("dist-eol: the built .htaccess is LF — the file that failed the build",
  crDefect(readFileSync(path.join(ROOT, "dist", ".htaccess"))), null);

/* ── check-external-links (runbook § 2.2) ── */

/* The checker itself is not a build gate — it asks the internet, and the build
   must not. But everything it does BEFORE asking is pure: pulling hrefs out of
   a page, decoding them, deciding what is ours, and classifying a result. Those
   are what a later edit could silently break, turning the command green against
   a dead link, and a manual run cannot catch that. So they are driven here. */

const ASTRO_CONFIG = readFileSync(path.join(ROOT, "astro.config.mjs"), "utf8");
const PKG_JSON = readFileSync(path.join(ROOT, "package.json"), "utf8");
const OUR_HOSTS = firstPartyHosts({ astroConfig: ASTRO_CONFIG, packageJson: PKG_JSON });

t("ext-links: the production host is derived from astro.config.mjs, not typed here",
  OUR_HOSTS.has(new URL(CONFIGURED_SITE).hostname.replace(/^www\./, "")), true);

t("ext-links: the staging host is derived from the verify:remote script",
  [...OUR_HOSTS].some((h) => h.endsWith("hostingersite.com")), true);

/* Built from CONFIGURED_SITE, never typed. A literal `hymtravel.com` here
   would fail this file the day astro.config.mjs moves to a new domain — the
   very coupling the production fix removed, reintroduced in its own test. */
const OUR_APEX = new URL(CONFIGURED_SITE).hostname.replace(/^www\./, "");

t("ext-links: apex and www are ours",
  [`${CONFIGURED_SITE}/about/`, `https://${OUR_APEX}/`]
    .every((u) => isFirstParty(u, OUR_HOSTS)), true);

/* A subdomain is NOT ours, and this fixture used to assert the opposite. That
   was the bug: internalHrefs compares the host exactly, so declaring a
   subdomain first-party here dropped `https://en.<site>/missing/` from the
   external audit while the internal audit had already declined it. */
t("ext-links: a subdomain is NOT first-party — it is a different site",
  isFirstParty(`https://en.${OUR_APEX}/missing/`, OUR_HOSTS), false);

t("ext-links: and so it reaches the external audit",
  [...externalHrefs(`<a href="https://en.${OUR_APEX}/missing/">x</a>`, OUR_HOSTS)].join("|"),
  `https://en.${OUR_APEX}/missing/`);

/* Protocol-relative: a third-party destination internalHrefs declines for
   being another host. Without normalising it here, neither audit saw it. */
t("ext-links: a protocol-relative href is normalised into the audit",
  [...externalHrefs(`<a href="//docs.example.com/missing">x</a>`, OUR_HOSTS)].join("|"),
  "https://docs.example.com/missing");

t("ext-links: a third-party host is not first-party",
  isFirstParty("https://whc.unesco.org/en/list/148/", OUR_HOSTS), false);

/* The lookalike a bare `includes()` would wave through. */
t("ext-links: a domain merely ENDING in ours is still third-party",
  isFirstParty(`https://not${OUR_APEX}/`, OUR_HOSTS), false);

/* Only verify:remote is a source of ownership. Scanning every `--remote` also
   picked up verify:prod, so a stale production URL left in package.json would
   keep being treated as ours after the real domain moved. */
t("ext-links: a --remote URL in a script other than verify:remote is not ours",
  firstPartyHosts({
    astroConfig: `export default defineConfig({ site: 'https://www.example.org' })`,
    packageJson: JSON.stringify({ scripts: {
      "verify:remote": "node tools/verify-deployment.mjs --remote https://staging.example.org",
      "verify:prod": "node tools/verify-deployment.mjs --remote https://old-domain.test",
    } }),
  }).has("old-domain.test"), false);

t("ext-links: verify:remote's host IS ours",
  firstPartyHosts({
    astroConfig: `export default defineConfig({ site: 'https://www.example.org' })`,
    packageJson: JSON.stringify({ scripts: {
      "verify:remote": "node tools/verify-deployment.mjs --remote https://staging.example.org",
    } }),
  }).has("staging.example.org"), true);

/* Astro emits double quotes, but content pages render verbatim through
   `set:html`, so a single-quoted href in source would reach dist unnormalised
   and a double-quote-only scan would never probe it. */
t("ext-links: a single-quoted href is extracted too",
  [...externalHrefs(`<a href='https://example.com/x'>y</a>`, OUR_HOSTS)].join("|"),
  "https://example.com/x");

/* ── anchorHrefs: every valid attribute form ──
   Both the build gate and the network audit read hrefs through this one
   function, so a form it misses is missed by two checks at once. */
t("anchor-hrefs: whitespace around the = is valid HTML",
  anchorHrefs(`<a href = "/missing/">x</a>`).join("|"), "/missing/");
t("anchor-hrefs: an unquoted value is valid HTML",
  anchorHrefs(`<a href=/missing/>x</a>`).join("|"), "/missing/");
t("anchor-hrefs: an unquoted absolute URL terminates at whitespace",
  anchorHrefs(`<a href=https://example.com/x class="c">y</a>`).join("|"),
  "https://example.com/x");
t("anchor-hrefs: all three quoting forms on one page",
  anchorHrefs(`<a href="/a/">1</a><a href='/b/'>2</a><a href=/c/>3</a>`).join("|"),
  "/a/|/b/|/c/");
t("anchor-hrefs: a non-anchor href is not collected",
  anchorHrefs(`<link rel="canonical" href="/nope/">`).length, 0);

/* A non-default port is a different origin. Treating it as ours dropped it
   from the network audit while internalHrefs resolved its pathname against
   the local dist/, so an unrelated service passed both checks. */
t("ext-links: a non-default port on our host is NOT first-party",
  isFirstParty(`https://${OUR_APEX}:8443/faq/`, OUR_HOSTS), false);
t("ext-links: and it therefore reaches the external audit",
  [...externalHrefs(`<a href="https://${OUR_APEX}:8443/faq/">x</a>`, OUR_HOSTS)].join("|"),
  `https://${OUR_APEX}:8443/faq/`);
t("ext-links: an explicit default port is still ours",
  isFirstParty(`https://${OUR_APEX}:443/faq/`, OUR_HOSTS), true);

/* The shipped shape: two real links carry `&amp;` between query parameters.
   Probing the raw attribute would request `amp;name=…`, a URL no visitor ever
   asks for, so the answer would be about the wrong resource either way. */
t("ext-links: &amp; in a query string decodes to &",
  decodeEntities("https://bra.gov.bb/attachment?file=x&amp;name=y"),
  "https://bra.gov.bb/attachment?file=x&name=y");

t("ext-links: numeric and hex character references decode",
  decodeEntities("a&#38;b&#x26;c"), "a&b&c");

t("ext-links: an unknown entity is left alone rather than mangled",
  decodeEntities("https://e.com/?a=1&nosuchentity;b"), "https://e.com/?a=1&nosuchentity;b");

t("ext-links: hrefs are extracted and decoded, first-party excluded",
  [...externalHrefs(
    `<a href="https://museum.ge/index.php?lang_id=ENG&amp;sec_id=5">m</a>
     <a href="${CONFIGURED_SITE}/about/">ours</a>
     <a href="/destinations/">relative</a>
     <a href="mailto:x@y.z">mail</a>`,
    OUR_HOSTS
  )].join("|"),
  "https://museum.ge/index.php?lang_id=ENG&sec_id=5");

t("ext-links: 404 is a hard failure", isHardFailure({ status: 404 }), true);
t("ext-links: 410 is a hard failure", isHardFailure({ status: 410 }), true);
t("ext-links: curl 7 (refused) is hard", isHardFailure({ status: 0, curlExit: 7 }), true);

/* curl 3 is a URL no browser can open. Nothing ambiguous about it, unlike
   every other non-2xx result here. */
t("ext-links: curl 3 (malformed URL) is hard",
  isHardFailure({ status: 0, curlExit: 3, error: "malformed URL" }), true);

/* curl collapses NXDOMAIN and a resolver hiccup into the same exit 6, so the
   caller re-resolves and records which it was. Demoting fetch's EAI_AGAIN
   while leaving curl 6 unconditionally hard would have left the same bug on
   the path that actually runs. */
t("ext-links: curl 6 with NXDOMAIN confirmed is hard",
  isHardFailure({ status: 0, curlExit: 6, nxdomain: true }), true);
t("ext-links: curl 6 that resolves on retry is NOT hard",
  isHardFailure({ status: 0, curlExit: 6, nxdomain: false }), false);
t("ext-links: curl 6 with no resolution verdict is NOT hard",
  isHardFailure({ status: 0, curlExit: 6 }), false);

/* The confirmation must come from a resolver INDEPENDENT of the one curl used.
   Re-asking the system resolver is not independent: behind split-horizon DNS,
   a captive portal or a corporate filter it returns ENOTFOUND for a name that
   is publicly fine, and the audit would call a live link a dead domain.
   Injectable so all three outcomes are covered without touching the network. */
const stubResolver = (behaviour) => ({
  resolve4: async () => {
    if (behaviour === "resolves") return ["203.0.113.1"];
    const e = new Error("stub"); e.code = behaviour; throw e;
  },
});

t("ext-links: a public NXDOMAIN confirms the domain is gone",
  await isNxdomain("https://gone.example/", stubResolver("ENOTFOUND")), true);

t("ext-links: a name that resolves publicly is not gone",
  await isNxdomain("https://fine.example/", stubResolver("resolves")), false);

/* The cases that must NOT be read as proof of absence. */
t("ext-links: SERVFAIL does not prove absence",
  await isNxdomain("https://x.example/", stubResolver("SERVFAIL")), false);
t("ext-links: REFUSED does not prove absence",
  await isNxdomain("https://x.example/", stubResolver("REFUSED")), false);
t("ext-links: a DNS timeout does not prove absence",
  await isNxdomain("https://x.example/", stubResolver("ETIMEOUT")), false);
t("ext-links: an unparseable URL is not a dead domain",
  await isNxdomain("https://[", stubResolver("ENOTFOUND")), false);

/* Each of these was a real flag in the 2026-08-31 audit and each was FALSE.
   A regression that promoted any of them to hard would make the command
   confidently wrong, which is the one thing it must never be. */
t("ext-links: 403 is not hard — it is bot protection",
  isHardFailure({ status: 403 }), false);
t("ext-links: curl 28 (timeout) is not hard — oncf.ma serves real visitors",
  isHardFailure({ status: 0, curlExit: 28, error: "timed out" }), false);
t("ext-links: curl 47 (redirect loop) is not hard — evisa.gov.kh is a challenge",
  isHardFailure({ status: 0, curlExit: 47, error: "redirect count exceeded" }), false);
t("ext-links: a TLS error is not hard on its own",
  isHardFailure({ status: 0, error: "certificate not trusted" }), false);
t("ext-links: EAI_AGAIN is a retryable resolver failure, not a dead domain",
  isHardFailure({ status: 0, error: "EAI_AGAIN" }), false);
/* ENOTFOUND from fetch now needs the same independent reconfirmation curl's
   exit 6 does — undici asks the system resolver, so a captive or split-horizon
   one produces it for a name that is publicly fine. This fixture asserted it
   was ALWAYS hard, which left that false positive live on the fallback path. */
t("ext-links: fetch ENOTFOUND alone is NOT hard — it needs confirming",
  isHardFailure({ status: 0, error: "ENOTFOUND" }), false);
t("ext-links: fetch ENOTFOUND confirmed by a public resolver IS hard",
  isHardFailure({ status: 0, error: "ENOTFOUND", nxdomain: true }), true);
t("ext-links: fetch ENOTFOUND the public resolver disagrees with is NOT hard",
  isHardFailure({ status: 0, error: "ENOTFOUND", nxdomain: false }), false);
t("ext-links: ECONNREFUSED is still hard on its own",
  isHardFailure({ status: 0, error: "ECONNREFUSED" }), true);

t("ext-links: a fresh browser confirmation is not stale",
  confirmationIsStale({ on: "2026-08-31" }, new Date("2026-09-15T00:00:00Z")), false);
t("ext-links: a confirmation over 90 days old is stale",
  confirmationIsStale({ on: "2026-08-31" }, new Date("2026-12-31T00:00:00Z")), true);
t("ext-links: an undated confirmation is stale",
  confirmationIsStale({ why: "no date" }, new Date("2026-09-01T00:00:00Z")), true);

/* ── internal-links: absolute same-site hrefs (the gap between the two checks) ──

   `internal-links` scanned `href="/…"` only, so an absolute same-site anchor
   was skipped here for not being path-relative AND skipped by
   check-external-links for being first-party. Neither looked at it, while the
   runbook claims every internal href is build-enforced. */

t("internal-links: a path-relative href is collected",
  [...internalHrefs(`<a href="/destinations/">d</a>`, CONFIGURED_SITE)].join("|"), "/destinations/");

/* The shape that reached neither check. */
t("internal-links: an absolute same-site href is collected as its path",
  [...internalHrefs(`<a href="${CONFIGURED_SITE}/missing/">x</a>`, CONFIGURED_SITE)].join("|"),
  "/missing/");

t("internal-links: the apex form is ours too",
  [...internalHrefs(`<a href="https://${OUR_APEX}/faq/">x</a>`, CONFIGURED_SITE)].join("|"),
  "/faq/");

t("internal-links: the footer's bare site link resolves to /",
  [...internalHrefs(`<a href="${CONFIGURED_SITE}">home</a>`, CONFIGURED_SITE)].join("|"), "/");

t("internal-links: a third-party absolute href is NOT collected",
  internalHrefs(`<a href="https://whc.unesco.org/en/list/148/">u</a>`, CONFIGURED_SITE).size, 0);

t("internal-links: a lookalike domain is NOT collected",
  internalHrefs(`<a href="https://not${OUR_APEX}/x/">x</a>`, CONFIGURED_SITE).size, 0);

t("internal-links: protocol-relative to another host is not ours",
  internalHrefs(`<a href="//cdn.example.com/x">x</a>`, CONFIGURED_SITE).size, 0);

/* The same-site protocol-relative form reached NEITHER audit: this check
   declined every `//…`, and the external checker normalised it and then
   dropped it for being first-party. */
t("internal-links: protocol-relative to OUR host is collected as its path",
  [...internalHrefs(`<a href="//${new URL(CONFIGURED_SITE).hostname}/missing/">x</a>`, CONFIGURED_SITE)].join("|"),
  "/missing/");

t("internal-links: the apex protocol-relative form too",
  [...internalHrefs(`<a href="//${OUR_APEX}/faq/">x</a>`, CONFIGURED_SITE)].join("|"), "/faq/");

/* An entity-encoded same-site href is followed by a browser. externalHrefs
   decoded it and dropped it as first-party; this check saw a string not
   starting with `http` and skipped it, so the encoded form reached neither. */
t("internal-links: an entity-encoded same-site href is decoded and collected",
  [...internalHrefs(`<a href="https&#58;//${OUR_APEX}/missing/">x</a>`, CONFIGURED_SITE)].join("|"),
  "/missing/");

t("internal-links: an &amp; in a same-site path decodes before classification",
  [...internalHrefs(`<a href="${CONFIGURED_SITE}/a&amp;b/">x</a>`, CONFIGURED_SITE)].join("|"),
  "/a&b/");

/* A non-default port is a different origin and must NOT be resolved against
   this dist/ — otherwise a service on :8443 "passes" because /faq/ exists
   locally, while the real service is never probed. */
t("internal-links: a non-default port is not resolved against this dist/",
  internalHrefs(`<a href="https://${OUR_APEX}:8443/faq/">x</a>`, CONFIGURED_SITE).size, 0);

/* The staging host resolves against the same dist/. An anchor to the preview
   host in shipped HTML was excluded from the external audit as first-party and
   unrecognised here, so it was checked by nothing. */
{
  const staging = [...OUR_HOSTS].find((h) => h.endsWith("hostingersite.com"));
  t("internal-links: a staging-host anchor resolves against dist when passed both hosts",
    [...internalHrefs(`<a href="https://${staging}/missing/">x</a>`, OUR_HOSTS)].join("|"),
    "/missing/");
  t("internal-links: and is still ignored when only production is passed",
    internalHrefs(`<a href="https://${staging}/missing/">x</a>`, CONFIGURED_SITE).size, 0);
}

/* All three attribute forms reach the internal gate too, since both
   extractors now share anchorHrefs. */
t("internal-links: whitespace and unquoted href forms are collected",
  [...internalHrefs(`<a href = "/a/">1</a><a href=/b/>2</a>`, CONFIGURED_SITE)].sort().join("|"),
  "/a/|/b/");

t("internal-links: query and hash are trimmed, as before",
  [...internalHrefs(`<a href="/faq/#q1">a</a><a href="/s/?q=1">b</a>`, CONFIGURED_SITE)].sort().join("|"),
  "/faq/|/s/");

t("internal-links: mailto and tel are not internal paths",
  internalHrefs(`<a href="mailto:a@b.c">m</a><a href="tel:+1">t</a>`, CONFIGURED_SITE).size, 0);

/* Single quotes, same as the external extractor. Both now share anchorHrefs,
   so the two cannot disagree about what an href is — when they did, a
   single-quoted absolute same-site href was removed as first-party by one and
   never validated by the other. */
t("internal-links: a single-quoted absolute same-site href is collected",
  [...internalHrefs(`<a href='${CONFIGURED_SITE}/missing/'>x</a>`, CONFIGURED_SITE)].join("|"),
  "/missing/");

t("internal-links: a subdomain is not resolved against this dist/",
  internalHrefs(`<a href="https://en.${OUR_APEX}/missing/">x</a>`, CONFIGURED_SITE).size, 0);

/* ── the resolution logic itself, so a resolver that accepted everything
      could not pass silently ── */

t("internal-links: / resolves via the root index",
  linkTargets("/").join("|"), "index.html");
t("internal-links: a directory path tries index.html then the bare path",
  linkTargets("/destinations/").join("|"), "destinations/index.html|destinations");
t("internal-links: a file path tries both forms too",
  linkTargets("/robots.txt").join("|"), "robots.txt/index.html|robots.txt");

/* ── extraction THROUGH resolution, against the real dist/ ──

   The earlier fixtures proved internalHrefs returns "/missing/" and stopped
   there, so a broken resolver — or one that accepted every path — would have
   left them all green. These run the composed predicate the verifier calls,
   with resolution against real built output via the same linkTargets() the
   verifier uses, so there is no second copy to drift.

   What this still does NOT prove is that verify-deployment.mjs continues to
   CALL it. No fixture in this file proves that of any check. */
const realResolves = async (p) =>
  linkTargets(p).some((t) => existsSync(path.join(ROOT, "dist", t)));

t("internal-links: a missing absolute same-site path IS reported dead",
  (await deadInternalHrefs(
    `<a href="${CONFIGURED_SITE}/definitely-not-a-real-page/">x</a>`,
    CONFIGURED_SITE, realResolves)).join("|"),
  "/definitely-not-a-real-page/");

t("internal-links: a missing path-relative href IS reported dead",
  (await deadInternalHrefs(
    `<a href="/definitely-not-a-real-page/">x</a>`,
    CONFIGURED_SITE, realResolves)).join("|"),
  "/definitely-not-a-real-page/");

t("internal-links: a missing protocol-relative same-site path IS reported dead",
  (await deadInternalHrefs(
    `<a href="//${new URL(CONFIGURED_SITE).hostname}/definitely-not-a-real-page/">x</a>`,
    CONFIGURED_SITE, realResolves)).join("|"),
  "/definitely-not-a-real-page/");

t("internal-links: real pages are not reported dead",
  (await deadInternalHrefs(
    `<a href="/destinations/">d</a><a href="${CONFIGURED_SITE}/faq/">f</a><a href="${CONFIGURED_SITE}">h</a>`,
    CONFIGURED_SITE, realResolves)).length,
  0);

/* Against real output: the footer's absolute site link is on every page and
   must now be seen by the check that was blind to it. */
t("internal-links: the real home page yields its absolute footer link",
  internalHrefs(readFileSync(path.join(ROOT, "dist", "index.html"), "utf8"), CONFIGURED_SITE).has("/"),
  true);

/* Against the build's real output: every entity-bearing external href in dist/
   must survive decoding as a parseable URL with no stray `amp;` parameter. */
{
  const sample = readFileSync(path.join(ROOT, "dist", "destinations", "barbados-eastern-caribbean", "index.html"), "utf8");
  const withEntities = [...externalHrefs(sample, OUR_HOSTS)].filter((u) => u.includes("?"));
  t("ext-links: no decoded href in real output still carries an amp; parameter",
    withEntities.some((u) => /[?&]amp;/.test(u)), false);
}

/* ── build/build:post parity ── */

/* The green case, and the shape package.json actually ships. */
t("post-build: build listing every build:post stage passes",
  postBuildDrift({
    build: "node tools/check-node.mjs && astro build && node tools/strip-internal-comments.mjs && node tools/restore-images.mjs && node tools/verify-deployment.mjs",
    "build:post": "node tools/strip-internal-comments.mjs && node tools/restore-images.mjs",
  }).length, 0);

/* The broken shape this exists for: a stage in the documented post-build
   command that the real build never runs. Without this the direct path and
   `npm run build` can repair dist/ differently and nothing says so. */
t("post-build: a stage missing from build fails",
  postBuildDrift({
    build: "astro build && node tools/restore-images.mjs",
    "build:post": "node tools/strip-internal-comments.mjs && node tools/restore-images.mjs",
  }).join(","), "node tools/strip-internal-comments.mjs");

/* Order is not the point — running the stages is. */
t("post-build: reordered stages still pass",
  postBuildDrift({
    build: "astro build && node tools/restore-images.mjs && node tools/strip-internal-comments.mjs",
    "build:post": "node tools/strip-internal-comments.mjs && node tools/restore-images.mjs",
  }).length, 0);

/* No build:post at all is not drift; there is nothing to keep in sync. */
t("post-build: absent build:post is not drift",
  postBuildDrift({ build: "astro build" }).length, 0);

/* Against the real package.json, so the fixtures cannot pass while the file
   this protects has drifted. */
t("post-build: the shipped package.json has no drift",
  postBuildDrift(JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts).length, 0);

/* ── missing-asset restore hint ── */

/* The shape reproduced on 2026-10-01: a checkout not built since #199, with
   the originals restored and every derived variant missing. The old hint
   named `npm run restore` and stopped there, which left all 106 missing. */
{
  const derived = ["/assets/responsive/img/x-01-serengeti-elephants-1600.avif",
    "/assets/responsive/img/dh-02-asia-temple-valley-1600.avif"];
  const hint = assetRestoreHint(derived) ?? "";
  t("restore-hint: derived variants name the stage that writes them",
    hint.includes("node tools/build-responsive-images.mjs"), true);
  t("restore-hint: ...after the stage that writes the originals",
    hint.indexOf("node tools/restore-images.mjs") < hint.indexOf("node tools/build-responsive-images.mjs") &&
      hint.includes("node tools/restore-images.mjs"), true);
  t("restore-hint: ...and say how many of the missing are derived",
    hint.includes("2 of 2 missing files are /assets/responsive/ variants"), true);
}

/* Originals only: the command, without a claim about derived files. */
t("restore-hint: originals alone get the command and no derived-variant note",
  assetRestoreHint(["/assets/img/dh-01-antarctica-ice-cliffs.jpg"]),
  `run \`npm run restore\` (${ASSET_RESTORE_STAGES.join(" && ")}).`);

/* A mix counts only the derived ones. */
t("restore-hint: a mix counts the derived files, not all of them",
  (assetRestoreHint(["/assets/img/a.jpg", "/assets/responsive/img/a-800.webp", "/assets/img/b.jpg"]) ?? "")
    .includes("1 of 3 missing files is a /assets/responsive/ variant"), true);

/* og:image passes one path at a time. */
t("restore-hint: a single derived og:image path reads in the singular",
  (assetRestoreHint(["/assets/responsive/img/a-1600.avif"]) ?? "")
    .includes("1 of 1 missing file is a /assets/responsive/ variant"), true);

/* Anything outside /assets/ means the build itself went wrong; an image
   restore would not fix it, so no hint at all. */
t("restore-hint: a missing stylesheet suppresses the hint",
  assetRestoreHint(["/assets/responsive/img/a-1600.avif", "/_astro/index.css"]), null);
t("restore-hint: nothing missing, no hint", assetRestoreHint([]), null);

/* ── restore-parity ── */

t("restore-parity: both stages in order passes",
  restoreScriptGaps({ restore: "node tools/restore-images.mjs && node tools/build-responsive-images.mjs" }).length, 0);

/* The shape that shipped in #199 and #200: the hint pointed here and the
   script never derived a single variant. */
t("restore-parity: restore-images alone fails, naming the derivation",
  restoreScriptGaps({ restore: "node tools/restore-images.mjs" }).join(","),
  "node tools/build-responsive-images.mjs");

/* Unlike build/build:post, order is the point: the derivation reads the
   originals, so running it first derives from whatever was there before. */
t("restore-parity: derivation before the restore fails",
  restoreScriptGaps({ restore: "node tools/build-responsive-images.mjs && node tools/restore-images.mjs" }).join(","),
  "node tools/build-responsive-images.mjs");

/* The hint names `npm run restore`; with no such script it names nothing. */
t("restore-parity: an absent restore script misses every stage",
  restoreScriptGaps({ build: "astro build" }).length, ASSET_RESTORE_STAGES.length);

/* Against the real package.json, so the hint cannot pass here while the
   script it names has drifted. */
t("restore-parity: the shipped package.json runs every stage",
  restoreScriptGaps(JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts).length, 0);

/* And every stage the hint names is one the build itself runs, so `npm run
   restore` cannot repair dist/ differently from `npm run build`. */
{
  const build = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).scripts.build;
  t("restore-parity: every restore stage is a build stage",
    ASSET_RESTORE_STAGES.filter((s) => !build.includes(s)).join(","), "");
}

/* ── check-ai-crawlers (#156) ── */

/* Same split as check-external-links: the network half is a manual command,
   the half that decides what a sequence MEANS is pure and lives here. That
   half is the whole reason the tool exists — #156 was mis-measured twice by
   reading a status code without reading the shape around it — so a regression
   that quietly turned a drained bucket back into a verdict has to fail here. */

t("crawlers: a full burst of 200s is clean",
  classifyBurst([200, 200, 200, 200]), "clean");

t("crawlers: 200s then 429s is a real throttle observation",
  classifyBurst([200, 200, 200, 429, 429]), "throttled");

/* THE fixture. A burst that opens on 429 measured nothing but its own history,
   and calling it "throttled" is exactly the error that put a wrong conclusion
   into #156 twice. It must classify as its own thing, not as a milder throttle. */
t("crawlers: a burst that OPENS on 429 is not a result",
  classifyBurst([429, 429, 429, 429]), "drained");

t("crawlers: ...and specifically is not reported as throttled",
  classifyBurst([429, 429]) === "throttled", false);

/* One 200 at the front is the difference between a measurement and a replay of
   an exhausted bucket, so the classifier must turn on that single position. */
t("crawlers: one leading 200 turns the same tail into a measurement",
  classifyBurst([200, 429, 429, 429]), "throttled");

/* A 200 after a 429 is not an exhaustion transition. The classifier used to
   call this "throttled" and budgetFrom then reported "2 through, then 429"
   while requests 4-6 all succeeded — over-claiming a fixed limit from a shape
   that does not show one, which is the single-status-code error wearing a
   longer sequence. The bucket refilled mid-burst, or the origin was
   intermittent; neither fixes a transition point. */
t("crawlers: a 200 after a 429 is not a throttle observation",
  classifyBurst([200, 200, 429, 200, 200, 200]), "unstable");

t("crawlers: ...nor is a single bounce",
  classifyBurst([200, 429, 200]), "unstable");

t("crawlers: ...nor an alternating sequence",
  classifyBurst([200, 429, 200, 429]), "unstable");

t("crawlers: an unstable burst yields no budget number",
  budgetFrom([200, 200, 429, 200, 200, 200]), null);

/* The boundary the rule turns on: 429s must run to the end of the burst. */
t("crawlers: 429s running to the end of the burst is still a throttle",
  classifyBurst([200, 200, 429, 429, 429]), "throttled");

t("crawlers: a non-200/429 code is an error, not a verdict",
  classifyBurst([200, 503, 200]), "error");

t("crawlers: an empty burst is not silently clean",
  classifyBurst([]) === "clean", false);

/* The budget is only meaningful when the burst caught the transition. */
t("crawlers: budget is the count of 200s before the first 429",
  budgetFrom([200, 200, 200, 200, 200, 200, 200, 429, 429]), 7);

/* A clean burst proves the budget is bigger than the burst, not what it is.
   Returning a number here is how "7" would become "the documented limit". */
t("crawlers: a clean burst yields no budget number",
  budgetFrom([200, 200, 200]), null);

t("crawlers: a drained burst yields no budget number",
  budgetFrom([429, 429, 429]), null);

/* Controls bracket the run; a degraded control voids every verdict. */
t("crawlers: controls holding is what makes the run readable",
  controlsHeld([
    { control: true, codes: [200, 200] },
    { codes: [200, 429] },
  ]), true);

t("crawlers: a control that degrades voids the run",
  controlsHeld([
    { control: true, codes: [200, 429] },
    { codes: [200, 200] },
  ]), false);

/* The agent list has to carry controls at all, or nothing brackets the run. */
t("crawlers: the agent list ships at least two controls",
  CRAWLER_AGENTS.filter((a) => a.control).length >= 2, true);

/* Same rule as every other tool here: the domain is written once, in
   astro.config.mjs. A private copy in this file would not fail anything — it
   would quietly measure the old domain and log it under the new one. */
t("crawlers: the default host is derived from astro.config.mjs, not typed here",
  CRAWLER_HOST, CONFIGURED_SITE);

/* The line above only goes red once astro.config.mjs actually moves, so it
   cannot catch a hardcoded copy that happens to still be correct today — which
   is the state this tool shipped in. This one can: the domain must not appear
   in the source at all. */
t("crawlers: ...and the domain is not written in the tool's source",
  new RegExp(new URL(CONFIGURED_SITE).hostname.replace(/^www\./, "").replace(/\./g, "\\."), "i")
    .test(readFileSync(path.join(ROOT, "tools", "check-ai-crawlers.mjs"), "utf8")), false);

/* Google-Extended and Applebot-Extended are robots.txt policy tokens: neither
   is ever sent as an HTTP User-Agent, because Googlebot and Applebot do the
   fetching. They used to carry invented UA strings and be bursted like real
   agents, so a 200 for a string no Google system sends was reported as Google
   coverage — the control-unknown result wearing another agent's name. */
{
  const robotsOnly = CRAWLER_AGENTS.filter((a) => a.robotsOnly);
  t("crawlers: the robots-only policy tokens are declared, not invented",
    robotsOnly.map((a) => a.name).sort().join(","), "Applebot-Extended,Google-Extended");

  t("crawlers: a robots-only token carries no user agent to burst",
    robotsOnly.every((a) => a.ua === undefined), true);

  /* Each one has to name a real agent that IS measured, or the token is
     declared unmeasurable and nothing covers it at all. */
  const burstable = new Set(
    CRAWLER_AGENTS.filter((a) => !a.robotsOnly && a.ua).map((a) => a.name),
  );
  const orphans = robotsOnly.filter((a) => !burstable.has(a.fetchedBy)).map((a) => a.name);
  t(`crawlers: every robots-only token names a fetcher that is bursted (${orphans.join(", ") || "none"})`,
    orphans.length, 0);

  /* The converse: everything else must have a UA, or it silently measures
     nothing the way the two above did. */
  t("crawlers: every non-policy agent has a user agent",
    CRAWLER_AGENTS.filter((a) => !a.robotsOnly && !a.ua).length, 0);
}

/* ── soft blocks ──

   A 200 is not "got the page". An anti-bot layer answering crawlers with a
   challenge or a stub does not need a 429 to stop them, and a status-only
   probe records that as clean access while the log built from it claims the
   answer engines can fetch the site. */

t("crawlers: a body the size of the control's is fine",
  bodyDiffers([48000, 48000], [48010, 48000]), false);

t("crawlers: a challenge-page-sized body is not clean access",
  bodyDiffers([1200, 1200], [48000, 48000]), true);

t("crawlers: sizes we did not record are not evidence of a soft block",
  bodyDiffers([], [48000]), false);

t("crawlers: ...in either direction",
  bodyDiffers([48000], []), false);

t("crawlers: okSizes keeps only the bodies of 200s",
  okSizes([{ code: 200, size: 48000 }, { code: 429, size: 700 }]).join(","), "48000");

/* The gate has to act on it, not just compute it. */
{
  const v = verdict([
    { name: "control-chrome", control: "browser", codes: [200, 200], sizes: [48000, 48000] },
    { name: "control-unknown", control: "unknown", codes: [200, 200], sizes: [48000, 48000] },
    { name: "GPTBot", codes: [200, 200], sizes: [1200, 1200] },
  ]);
  t("crawlers/verdict: an all-200 burst carrying the wrong page fails the run", v.code, 1);
  t("crawlers/verdict: ...and names it a soft block",
    v.lines.some((l) => /soft block/.test(l)), true);
}

/* The coverage that actually matters, derived from the shipped robots.txt
   rather than typed here. #156's stake is citations, so the set to keep in step
   is the "AI answer engines: allowed, deliberately" block: allow a new answer
   engine there and forget to measure it, and the host could be 429ing it for
   months with nothing to notice. The harvest-only block is deliberately NOT
   covered — we disallow those, so how the host treats them is not our problem. */
{
  const robots = readFileSync(path.join(ROOT, "public", "robots.txt"), "utf8");
  const block = robots.split(/^# ── /m)
    .find((s) => s.startsWith("AI answer engines"));

  /* Assert the section exists before asserting anything about its contents.
     Without this, restructuring robots.txt would empty the set and turn the
     coverage check below green by having nothing left to check. */
  t("crawlers: robots.txt still has an 'AI answer engines' block to derive from",
    typeof block === "string" && block.length > 0, true);

  const answerEngines = [...(block ?? "").matchAll(/^User-agent:\s*(\S+)/gim)].map((m) => m[1]);
  t("crawlers: ...and it is not empty",
    answerEngines.length > 0, true);

  const covered = new Set(CRAWLER_AGENTS.map((a) => a.name.toLowerCase()));
  const missing = answerEngines.filter((n) => !covered.has(n.toLowerCase()));
  t(`crawlers: every allowed AI answer engine is measured (${missing.join(", ") || "none missing"})`,
    missing.length, 0);
}

/* ── the verdict gate ──

   The classifier above had fifteen fixtures and the decision that CONSUMED it
   had none, so that is where the bug was: the gate filtered for "throttled"
   and "drained", an agent that came back 503 matched neither, and a run that
   never measured GPTBot printed "#156 is not reproducing" and exited 0. Every
   fixture below fails against that version. */

const CLEAN = [200, 200, 200];
const chrome = (codes = CLEAN) => ({ name: "control-chrome", control: "browser", codes });
const unknown = (codes = CLEAN) => ({ name: "control-unknown", control: "unknown", codes });
const said = (v, re) => v.lines.some((l) => re.test(l));

/* THE fixture for the shipped bug. An unreadable crawler burst is not a pass,
   however healthy the controls look. */
t("crawlers/verdict: a crawler that errors fails the run",
  verdict([chrome(), unknown(), { name: "GPTBot", codes: [503, 503, 503] }]).code, 1);

t("crawlers/verdict: ...and does not claim the burst was taken",
  said(verdict([chrome(), unknown(), { name: "GPTBot", codes: [503, 503, 503] }]),
       /took the full burst/), false);

/* Reachable by `--burst` with no number, which sent zero requests per agent. */
t("crawlers/verdict: an agent with no requests sent fails the run",
  verdict([chrome(), unknown(), { name: "GPTBot", codes: [] }]).code, 1);

t("crawlers/verdict: a clean sweep is the only thing that exits 0",
  verdict([chrome(), unknown(), { name: "GPTBot", codes: CLEAN }]).code, 0);

t("crawlers/verdict: a throttled crawler fails the run",
  verdict([chrome(), unknown(), { name: "GPTBot", codes: [200, 429, 429] }]).code, 1);

/* An unstable burst is not a pass either — it is a re-run, not a result. */
{
  const v = verdict([chrome(), unknown(), { name: "GPTBot", codes: [200, 429, 200] }]);
  t("crawlers/verdict: an unstable crawler burst fails the run", v.code, 1);
  t("crawlers/verdict: ...and does not quote a budget for it",
    said(v, /took \d+ requests, then 429/), false);
}

t("crawlers/verdict: a drained crawler fails the run and points at --recover",
  said(verdict([chrome(), unknown(), { name: "GPTBot", codes: [429, 429] }]), /--recover GPTBot/), true);

/* `--only <typo>` used to leave only the controls, then print " took the full
   burst" with an empty list of names and exit 0. */
t("crawlers/verdict: a run containing no crawler at all cannot pass",
  verdict([chrome(), unknown()], { only: "GPT-Bot" }).code, 1);

t("crawlers/verdict: ...and says so rather than naming an empty set",
  said(verdict([chrome(), unknown()], { only: "GPT-Bot" }), /No crawler was measured/), true);

/* The two control failures are opposite findings and used to print the same
   sentence. Browser degraded: the origin is having a bad minute, run is void. */
t("crawlers/verdict: a degraded browser control voids the run",
  verdict([chrome([200, 429, 429]), unknown(), { name: "GPTBot", codes: CLEAN }]).code, 1);

t("crawlers/verdict: ...and says the origin is degrading for everything",
  said(verdict([chrome([200, 429, 429]), unknown(), { name: "GPTBot", codes: CLEAN }]),
       /degrading for/), true);

/* Unknown degraded with a clean browser is the OPPOSITE: crawler-selective
   throttling, the most useful thing this tool can find. Calling that "the
   origin is degrading for everything" is refuted by the browser rows in the
   same output, and it threw the finding away. */
{
  const v = verdict([chrome(), unknown([200, 429, 429]), { name: "GPTBot", codes: [429, 429] }]);
  t("crawlers/verdict: a degraded unknown control alone does not blame the origin",
    said(v, /degrading for/), false);
  t("crawlers/verdict: ...it reports user-agent-shape throttling instead",
    said(v, /user-agent shape/), true);
  t("crawlers/verdict: ...and still fails the run",
    v.code, 1);
}

/* Nothing reached the origin at all — offline, or a wrong --host. The old code
   called this "the origin is degrading for everything", which is a finding
   invented out of having sent no successful request. */
{
  const v = verdict([chrome([0, 0]), unknown([0, 0]), { name: "GPTBot", codes: [0, 0] }]);
  t("crawlers/verdict: an unreachable origin is not a finding about the origin",
    said(v, /degrading for/), false);
  t("crawlers/verdict: ...it says the run never reached a working origin",
    said(v, /never reached a working/), true);
  t("crawlers/verdict: ...and explicitly disclaims #156",
    said(v, /says nothing about #156/), true);
}

/* The other direction: never burst an agent we have told to stay away. A
   Disallow in robots.txt plus a burst from this tool is us generating exactly
   the traffic we asked not to receive, and it would pollute the audit too. */
{
  const robots = readFileSync(path.join(ROOT, "public", "robots.txt"), "utf8");
  const disallowed = [...robots.matchAll(/^User-agent:\s*(\S+)\s*\r?\nDisallow:\s*\//gim)]
    .map((m) => m[1].toLowerCase());
  const wrong = CRAWLER_AGENTS
    .filter((a) => !a.control && !a.robotsOnly && disallowed.includes(a.name.toLowerCase()))
    .map((a) => a.name);
  t("crawlers: training-only GPTBot and ClaudeBot are not in the live burst list",
    ["GPTBot", "ClaudeBot"].every((n) => !CRAWLER_AGENTS.some((a) => a.name === n)), true);
  t("crawlers: citation search bots remain in the live burst list",
    ["OAI-SearchBot", "Claude-SearchBot", "ChatGPT-User", "Claude-User"]
      .every((n) => CRAWLER_AGENTS.some((a) => a.name === n && a.ua)), true);
  t(`crawlers: no agent robots.txt disallows is bursted (${wrong.join(", ") || "none"})`,
    wrong.length, 0);
}


/* ── Tile map (src/data/tiles.mjs) ──
   All 126 experience-page tiles linked /plan-your-trip/ under "Explore →",
   and every link check passed because the form resolves. Each predicate below
   is shown failing on the broken shape it exists for, not only passing on the
   site as built. */
{
  const card = (href, name = "Maldives") =>
    `<a class="exp-card" href="${href}">\n      <img class="exp-card__img" src="/assets/img/x.jpg" alt="x" width="1600" height="899" loading="lazy" decoding="async">\n      <div class="exp-card__body">\n        <div class="exp-card__region">Indian Ocean</div>\n        <div class="exp-card__name">${name}</div>\n      </div>\n      <div class="exp-card__arrow">Explore &rarr;</div>\n    </a>`;
  const event = (href, name = "The Overwater Classic", more = "") =>
    `<div class="event-card">\n      <div class="event-body">\n        <div class="event-name">${name}</div>\n        <a class="event-cta" href="${href}">Plan This Trip</a>${more ? `\n        <a class="event-more" href="${more}">Maldives in detail</a>` : ""}\n      </div>\n    </div>`;
  const page = (...parts) => `<section class="exp-cards-section" id="destinations">${parts.join("\n")}</section>`;

  /* readTileCards: both kinds, in order, names raw. */
  const parsed = readTileCards(page(card("/destinations/maldives/"), card("/plan-your-trip/", "Turks &amp; Caicos"), event("/plan-your-trip/?type=beach", "Week", "/destinations/maldives/#places")));
  t("tiles: readTileCards finds two exp-cards and one event-card", parsed.length, 3);
  t("tiles: ...keeps the entity in a card name", parsed[1].name, "Turks &amp; Caicos");
  t("tiles: ...reads the event CTA href with its prefill", parsed[2].href, "/plan-your-trip/?type=beach");
  t("tiles: ...reads the event secondary link", parsed[2].more, "/destinations/maldives/#places");
  t("tiles: ...an event-card with no secondary link reads null", readTileCards(event("/plan-your-trip/"))[0].more, null);

  /* exp-card-targets */
  t("exp-card-targets: a card linking the planning form fails", cardTargetDefects(card("/plan-your-trip/")).length, 1);
  t("exp-card-targets: ...and names the card", cardTargetDefects(card("/plan-your-trip/"))[0].includes("Maldives"), true);
  t("exp-card-targets: ...the form with a prefill still fails", cardTargetDefects(card("/plan-your-trip/?type=beach")).length, 1);
  t("exp-card-targets: a destination page passes", cardTargetDefects(card("/destinations/maldives/")).length, 0);
  t("exp-card-targets: a deep link to a section passes", cardTargetDefects(card("/destinations/maldives/#places")).length, 0);
  t("exp-card-targets: a fragment on the card's own page fails", cardTargetDefects(card("#destinations")).length, 1);
  t("exp-card-targets: another site fails", cardTargetDefects(card("https://example.org/")).length, 1);
  t("exp-card-targets: a protocol-relative href fails", cardTargetDefects(card("//example.org/x/")).length, 1);
  t("exp-card-targets: a query-string variant fails", cardTargetDefects(card("/destinations/maldives/?from=beach")).length, 1);
  t("exp-card-targets: a pending card may link the form", cardTargetDefects(card("/plan-your-trip/"), ["Maldives"]).length, 0);
  t("exp-card-targets: ...but pending does not excuse an off-site link", cardTargetDefects(card("https://example.org/"), ["Maldives"]).length, 1);
  t("exp-card-targets: ...nor excuse a different card", cardTargetDefects(card("/plan-your-trip/", "Seychelles"), ["Maldives"]).length, 1);
  t("exp-card-targets: event-card CTAs on the form are not its concern", cardTargetDefects(event("/plan-your-trip/")).length, 0);

  /* card-fragment-resolves */
  const frags = cardFragmentHrefs(page(card("/destinations/maldives/#experiences"), card("/destinations/japan/"), event("/plan-your-trip/", "W", "/destinations/peru/#itineraries")));
  t("card-fragment-resolves: collects the exp-card and event-more fragments only", frags.length, 2);
  t("card-fragment-resolves: ...splits path and id", `${frags[0].path}|${frags[0].id}`, "/destinations/maldives/|experiences");
  t("card-fragment-resolves: ...from the secondary link too", frags[1].id, "itineraries");
  t("card-fragment-resolves: an id that exists is found", hasElementId(`<section class="places-section" id="places">`, "places"), true);
  t("card-fragment-resolves: a missing id is reported", hasElementId(`<section class="places-section">`, "places"), false);
  t("card-fragment-resolves: a longer id is not a match", hasElementId(`<div id="places-grid">`, "places"), false);
  t("card-fragment-resolves: data-id is not an id", hasElementId(`<div data-id="places">`, "places"), false);

  /* tile-map-parity */
  const rows = [
    { kind: "exp-card", name: "Maldives", href: "/destinations/maldives/", status: "live" },
    { kind: "event-card", name: "Week", href: "/plan-your-trip/?type=beach", more: "/destinations/maldives/", moreLabel: "Maldives in detail" },
  ];
  const good = page(card("/destinations/maldives/"), event("/plan-your-trip/?type=beach", "Week", "/destinations/maldives/"));
  t("tile-map-parity: a page matching the map is clean", tileParityDefects(good, rows).length, 0);
  t("tile-map-parity: a hand-edited card href fails", tileParityDefects(page(card("/destinations/fiji/"), event("/plan-your-trip/?type=beach", "Week", "/destinations/maldives/")), rows).length, 1);
  t("tile-map-parity: a renamed card fails", tileParityDefects(page(card("/destinations/maldives/", "The Maldives"), event("/plan-your-trip/?type=beach", "Week", "/destinations/maldives/")), rows).length, 1);
  t("tile-map-parity: an extra card fails", tileParityDefects(page(card("/destinations/maldives/"), card("/destinations/fiji/", "Fiji"), event("/plan-your-trip/?type=beach", "Week", "/destinations/maldives/")), rows).length, 1);
  t("tile-map-parity: a dropped secondary link fails", tileParityDefects(page(card("/destinations/maldives/"), event("/plan-your-trip/?type=beach", "Week")), rows).length, 1);
  t("tile-map-parity: a relabelled secondary link fails",
    tileParityDefects(good, [rows[0], { ...rows[1], moreLabel: "The Maldives, in depth" }]).length, 1);
  t("tile-links-apply: ...and applying the map rewrites the label",
    readTileCards(applyTileLinks(good, [rows[0], { ...rows[1], moreLabel: "The Maldives, in depth" }]))[1].moreLabel, "The Maldives, in depth");
  t("tile-map-parity: a lost CTA prefill fails", tileParityDefects(page(card("/destinations/maldives/"), event("/plan-your-trip/", "Week", "/destinations/maldives/")), rows).length, 1);

  /* tile-links-apply writes what parity reads, and nothing else. */
  const stale = page(card("/plan-your-trip/"), event("/plan-your-trip/", "Week", "/destinations/fiji/"));
  const applied = applyTileLinks(stale, rows);
  t("tile-links-apply: the rewritten page matches the map", tileParityDefects(applied, rows).length, 0);
  t("tile-links-apply: ...a second run changes nothing", applyTileLinks(applied, rows), applied);
  t("tile-links-apply: ...card copy is untouched", applied.includes("Explore &rarr;") && applied.includes("Plan This Trip"), true);
  t("tile-links-apply: a secondary link the map drops is removed",
    readTileCards(applyTileLinks(good, [rows[0], { ...rows[1], more: undefined }]))[1].more, null);
  t("tile-links-apply: refuses to pair a renamed card by position",
    alignmentDefects(page(card("/x/", "The Maldives"), event("/y/", "Week")), rows).length, 1);
  t("tile-links-apply: refuses a count mismatch",
    alignmentDefects(page(card("/x/"), card("/z/", "Fiji"), event("/y/", "Week")), rows).length, 1);

  /* featured-in: derived links, and chrome that bodyWords does not count. */
  const strip = `<section class="featured-in">\n  <div class="related-more"><span class="related-more__label">Featured in our trip types:</span> <a class="related-more__link" href="/experiences/beach-island-escapes/">Beach</a></div>\n</section>`;
  t("featured-in-parity: reads the strip's experience links", featuredInLinks(`<main>${strip}</main>`).join(), "/experiences/beach-island-escapes/");
  t("featured-in-parity: no strip reads as no links", featuredInLinks("<main><p>x</p></main>").length, 0);
  t("featured-in: bodyWords does not count the strip",
    bodyWords(`<main><p>one two three</p>${strip}</main>`), bodyWords("<main><p>one two three</p></main>"));
  t("featured-in: a page no live tile lands on gets no strip at all", featuredInHtml("/destinations/no-such-page/"), "");
  t("featured-in: pagePath drops the fragment and query", pagePath("/destinations/x/?a=1#places"), "/destinations/x/");

  /* The real map: every experience covered, card names unique per page, every
     live/interim href same-site and query-free, and each strip it implies
     links only experiences that exist. */
  t("tiles.mjs: covers exactly the 12 experience pages",
    Object.keys(TILES).sort().join(), Object.keys(EXPERIENCES).sort().join());
  for (const [slug, list] of Object.entries(TILES)) {
    const names = list.filter((r) => r.kind === "exp-card").map((r) => r.name);
    t(`tiles.mjs: ${slug} has no duplicate card name`, new Set(names).size, names.length);
    for (const r of list.filter((x) => x.kind === "exp-card")) {
      const ok = r.status === "pending" ? r.href === "/plan-your-trip/" : (r.href.startsWith("/") && !r.href.startsWith("//") && !r.href.includes("?") && !r.href.startsWith("/plan-your-trip/"));
      t(`tiles.mjs: ${slug} "${r.name}" (${r.status}) has a target its status allows`, ok, true);
      if (r.status === "interim" || r.status === "pending") t(`tiles.mjs: ${slug} "${r.name}" names its final page`, typeof r.final === "string" && r.final.startsWith("/"), true);
    }
  }
  for (const target of new Set(Object.values(TILES).flat().filter((r) => r.kind === "exp-card").map((r) => pagePath(r.href)))) {
    t(`tiles.mjs: Featured-in for ${target} links only real experience pages`,
      featuredIn(target).every((s) => s in EXPERIENCES), true);
  }

  /* nested-crumb */
  const four = ["Home", "Experiences", "Sports & Event Travel", "Tennis"];
  t("nested-crumb: a nested page with its parent crumb passes", nestedCrumbDefect("/experiences/sports-event-travel/tennis/", four), "");
  t("nested-crumb: a nested page missing its parent crumb fails", nestedCrumbDefect("/experiences/sports-event-travel/tennis/", ["Home", "Experiences", "Tennis"]) !== "", true);
  t("nested-crumb: ...and the message names the fix", nestedCrumbDefect("/experiences/cruises/yacht-charters/", ["Home", "Experiences", "Yachts"]).includes("parent="), true);
  t("nested-crumb: a top-level experience page is not its concern", nestedCrumbDefect("/experiences/cruises/", ["Home", "Experiences", "Cruises"]), "");
  t("nested-crumb: a destination page is not its concern", nestedCrumbDefect("/destinations/italy/", ["Home", "Destinations", "Europe", "Italy"]), "");
  for (const nested of ["sports-event-travel/tennis", "sports-event-travel/formula-1", "cruises/yacht-charters"]) {
    const file = path.join(ROOT, "dist", "experiences", ...nested.split("/"), "index.html");
    if (!existsSync(file)) continue;
    t(`nested-crumb: real dist /experiences/${nested}/ has a four-crumb trail`,
      nestedCrumbDefect(`/experiences/${nested}/`, crumbTrail(readFileSync(file, "utf8"))), "");
  }

  /* Against the built site: every experience page's cards match the map. */
  for (const slug of Object.keys(TILES)) {
    const file = path.join(ROOT, "dist", "experiences", slug, "index.html");
    if (!existsSync(file)) continue;
    t(`tiles: real dist /experiences/${slug}/ matches src/data/tiles.mjs`,
      tileParityDefects(readFileSync(file, "utf8"), TILES[slug]).length, 0);
  }
}

/* Live checks must distinguish network failures from bad endpoint responses.
   The fake fetch and clock keep these fixtures offline, including in CI. */
{
  const { readLive, runPhase, liveExitCode } = await import("./live-check.mjs");
  const original = globalThis.fetch;
  const url = "https://example.invalid/healthz";
  async function exercise(events, retry = true) {
    const messages = [], waits = [];
    let calls = 0;
    globalThis.fetch = async () => {
      const event = events[calls++];
      if (typeof event === "number") return new Response("{}", { status: event });
      throw new TypeError("fetch failed", { cause: Object.assign(new Error(), { code: event }) });
    };
    try {
      await runPhase("fixture", async () => {
        const { response } = await readLive(url, {}, 1000);
        if (response.status !== 200) throw new Error("bad contract");
      }, retry, ms => waits.push(ms), message => messages.push(message));
      return { calls, waits, messages, exit: 0 };
    } catch (error) {
      return { calls, waits, messages, exit: liveExitCode(error) };
    }
  }
  try {
    const recovered = await exercise(["UND_ERR_CONNECT_TIMEOUT", "ECONNRESET", 200]);
    t("live: transient recovery", recovered.exit, 0);
    t("live: bounded backoff", recovered.waits.join(","), "5000,15000");
    t("live: diagnostic names endpoint", recovered.messages[0].includes(url), true);
    t("live: diagnostic names cause", recovered.messages[0].includes("UND_ERR_CONNECT_TIMEOUT"), true);
    const offline = await exercise(Array(3).fill("ETIMEDOUT"));
    t("live: persistent network failure remains nonzero", offline.exit, 75);
    t("live: stops after three attempts", offline.calls, 3);
    t("live: no retry unless requested", (await exercise(["ECONNRESET", 200], false)).calls, 1);
    t("live: persistent 503 cannot request fresh runner", (await exercise([503, 503, 503])).exit, 1);
    t("live: mixed outage cannot request fresh runner", (await exercise([502, "EPIPE", "EPIPE"])).exit, 1);
    for (const event of [404, "CERT_HAS_EXPIRED", "UNKNOWN"]) {
      const failure = await exercise([event, 200]);
      t("live: " + event + " fails immediately", failure.calls, 1);
      t("live: " + event + " fails closed", failure.exit, 1);
    }
  } finally {
    globalThis.fetch = original;
  }
}

/* ── report ── */
for (const s of skips) console.log(`  --  skipped ${s}`);
if (failures.length) {
  console.error(`\n${failures.length} failing:\n`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  console.error("");
  process.exit(1);
}
console.log(`  ok  ${pass} check fixtures pass`);
