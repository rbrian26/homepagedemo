# Blue Seat Studios website refresh: build spec

Hand this file to Claude Code in the site repo. The visual reference is the approved mockup:
https://claude.ai/artifact/Hyu5WwyPPT3o3xVqvPe4p4

Match the mockup's layout, order, colors and copy. Copy below is final unless Rachel changes it.


## How to use this

1. Save this file as `BUILD_SPEC.md` at the root of the site repo.
2. Open the repo in VS Code and start Claude Code.
3. Paste the prompts below **one at a time**. Review each result before you send the next one.

**Have ready for step 5:** a blank Google Sheet, Cloudflare Turnstile keys (Cloudflare dashboard → Turnstile), and email routing set up for licensing@blueseatstudios.com. Claude Code will walk you through the Google service account.

### Prompt 1: plan, no edits
```
Read BUILD_SPEC.md. Create a new git branch called site-refresh. List every file you'll change or add for each section of the spec, and flag anything unclear. Don't edit anything yet.
```

### Prompt 2: site-wide cleanup
```
Do the "Site-wide changes (all pages)" section of BUILD_SPEC.md: nav, shared footer, remove We Host / Thinkific, course status changes, dead links, "Watch a Demo"/"Get Pricing" → "Get a Preview"/"Explore options". Don't touch the homepage layout yet. Show me a summary of the changes.
```

### Prompt 3: homepage
```
Rebuild index.html to match the "Homepage, top to bottom" table in BUILD_SPEC.md and the mockup linked at the top. Use the exact copy and the original image files listed: each image once, nothing cropped through words or faces. Sans-serif fonts only. Use brand orange #F97C53. It must work at phone width.
```

### Prompt 4: About and course pages
```
Do the About page items in BUILD_SPEC.md. Turn the Cybersecurity and Alcohol Awareness coming-soon pages into real course pages that match the existing course pages, and remove the hidden courses everywhere.
```

### Prompt 5: Get a Preview form and lead pipeline
```
Build the "Get a Preview form" section of BUILD_SPEC.md: fields and dash defaults, Cloudflare Turnstile verified server-side, a Pages Function that scores the lead, appends it to my Google Sheet, emails licensing@blueseatstudios.com, and sends Hot leads to Calendly. Keep all keys in Cloudflare secrets. Walk me step by step through creating the Google service account and adding the secrets.
```

### Prompt 6: preview before going live
```
Run the "Before going live" checks in BUILD_SPEC.md. Then deploy the site-refresh branch to a Cloudflare Pages preview URL (not production) and give me the link. Submit one test lead and confirm it reaches the Sheet and the email inbox. Don't merge or deploy to production until I say so.
```

## Ground rules

- **Images:** use the original files already in the repo (`assets/images/...`). Never use screenshots. Never upscale.
- **Every image appears once on the homepage.** No image is reused in two sections.
- **No awkward crops.** Never crop through a title word or a character's face. Use `object-fit: contain` or adjust `object-position` when needed.
- Sans-serif only, everywhere: Quicksand for text, and a heavy sans for the pillar numerals and titles. Make sure no element falls back to a serif font.
- Brand colors: blue `#1676A1`, navy `#0B1C2B`, brand orange `#F97C53` (sampled from the live site's buttons). Use this exact orange everywhere, pillars included. Accent yellow is `#FFC857` and warm cream is `#FFF1DA`.
- Orange buttons use navy text, not white, for contrast.
- Generous spacing: about 112 to 120 px of vertical padding per section and a 1200 px max content width.
- Audience order everywhere: **Higher Ed, Workplace, K–12**.
- The site must work on phones: columns stack and the nav wraps.

## Site-wide changes (all pages)

1. **Nav:** Courses · Culture Builder · About · Contact, plus a **Get a Preview** button that links to the form.
2. **Footer:** logo · Courses · Culture Builder · About · Contact · Privacy · "© 2026 Blue Seat Studios". Use the same footer on every page. Fix the dead Privacy link: point it at a real page, or remove it until one exists.
3. **Remove "We Host It"** everywhere: home, catalog, workplace, highered, k12 and every course page. There is no Thinkific. Keep only the SCORM / "You Host It" message, worded as "SCORM-ready for any LMS."
4. **Course status:**
   - **Live:** Threat Assessment, Sexual Harassment Prevention, Bystander Intervention, Consent (K–12), Bias and Fairness, Cybersecurity, Alcohol Awareness.
   - **Hidden for now:** Safeguarding, HR Fundamentals, Mental Health Support (Higher Ed) and Mental Health Basics (K–12). Remove them from the nav, catalog, bundles and related-course lists.
   - Delete every "Coming May/June/July 2026" date and every "Preorder" label.
   - Remove the "New Release" tag from Threat Assessment.
   - Give Cybersecurity and Alcohol Awareness real course pages in place of the `coming-soon-*` pages.
5. Make catalog cards link to their course pages. Most currently link to `#`.
6. Update the "Higher Ed Safety Package" copy so Alcohol Awareness reads as available.
7. Replace the "Watch a Demo" and "Get Pricing" pairs with **Get a Preview** (primary) and **Explore options** (secondary).
8. **About page:**
   - Add **ADHD!** to Awards & Honors: Child Mind Institute, Best Kids' Books About Mental Health of 2026, plus its Kirkus starred review.
   - Keep the Bounce-Back Book as "forthcoming."
   - Link to https://rachelannbrian.com.
   - Remove Harvard, NBC Universal, Northern Trust and Major League Baseball from "Organizations We've Worked With."

## Homepage, top to bottom

| # | Section | Image (repo original) |
|---|---|---|
| 1 | **Hero** on navy. Eyebrow: "Hand-drawn content that strengthens communities". H1: "Training that **Sticks.**", with "Sticks." in tomato. Sub: "Courses and year-round campaigns on consent, safety, harassment and mental health. Real humor, real care, for campuses, workplaces and K–12 schools." Buttons: Get a Preview · Explore options →. Yellow sticker: "150M+ views on *Tea Consent*". | Main: a still from the hero video (the "EXIT" office scene; Rachel to export a clean frame). Small tilted card: `assets/images/ui/we_host.png` ("Good News" character). |
| 2 | **Trusted by** ticker: one slow, continuously scrolling row (about 70 s per loop). It pauses on hover, and with `prefers-reduced-motion` it stops and wraps into a static list. Names, current clients first: Chicago Public Schools, University of Oregon, Duke University, UNC Chapel Hill, University of Illinois Urbana-Champaign, Liberty University (add Penn State once the contract is signed); then Clark County School District, Johns Hopkins University, Meta, United Nations, Int'l Olympic Committee, Rhode Island School of Design, Amnesty International, NHL, Penguin Random House, Snapchat, US Army, Equality Now, Time's Up Legal Defense Fund. Use the logo files in `assets/images/logos/` where they exist and read well at a small size. Otherwise use text. | logos |
| 3 | **Audience cards:** Higher Ed, "Courses plus year-round culture campaigns." · Workplace, "Compliance training people don't skip." · K–12, "Age-right lessons for students and staff." | `ui/img_he.png`, `ui/img_wp.png`, `ui/img_k12.png` |
| 4 | **Theory of action.** Eyebrow: "How it works". H2: "When people engage, reflect and act, whole communities can benefit." Three brand-orange tiles, each anchored by a large white numeral (1, 2, 3) and a bold white title, with one navy sentence. **ENGAGING**: "Direct, down-to-earth content that uses appropriate humor and leads with kindness." **STICKY**: "When similar things happen in real life, the video pops to mind." **ACTIONABLE**: "People can make an informed choice based on best practices from the series." | none |
| 5 | **Culture Builder Series** on cream. Eyebrow: "New · Beyond the course". Body: "A one-time module doesn't change a campus. Culture Builder keeps the ideas alive all year, with short, hand-drawn pieces that show up where students actually live: on their phones, in their apps and around campus." Chips: Campus screens and monitors · Social media and apps · Your website · Reminder drip campaigns. Line: "Workplace-ready formats are available for HR teams, like reminder emails or event-specific responses." Button: Ask about Culture Builder, which goes to the form with Culture Builder preselected. | `ui/you_host.png`, inside a phone-shaped frame |
| 6 | **Get a Preview form** (spec below). Heading: "Get a preview for your campus, team or school". | none |
| 7 | **Featured course: Threat Assessment** on blue. Label: "Featured course · Higher ed, workplace and K–12". Show the 7 lesson titles, the meta line "7 short videos · SCORM-ready for any LMS · one annual organization-wide license", and the Monica Marcelo (UIUC) quote. | `courses/img_ta.png` |
| 8 | **More courses** grid: Alcohol Awareness · Sexual Harassment Prevention · Bystander Intervention · Cybersecurity · Consent, plus a blue tile reading "Bundle courses under one license / See packages →". | `courses/img_al.png`, `img_shp.png`, `img_by-he.png`, `img_cy.png`, `img_co-k12.png` |
| 9 | **Quotes:** Tricia Hoeg (Clark County SD) and Amanda Ruzicka, MA (Johns Hopkins). | none |
| 10 | **Trailer** on navy: "See it in motion / Watch our trailer". Use the existing Vimeo video with `autoplay muted loop playsinline`. Start it when it scrolls into view (IntersectionObserver), and show an **Unmute** button that toggles to Mute. Never autoplay with sound. | Poster: a calm still, such as the meditating character frame. Don't reuse the hero still. |
| 11 | **Books and awards:** ADHD! cover; Child Mind Institute 2026 award; Kirkus stars (ADHD!, Consent (for Kids!), The Worry (Less) Book); Visionary Voice Award (NSVRC); "See all books at rachelannbrian.com →". | ADHD! cover from https://rachelannbrian.com/b4.jpg. Add it to the repo. |
| 12 | Footer | logo |

## Get a Preview form

- **Fields:** Name, Work email, School or organization, Your role, Course interest, Your part in the decision, Timeline, Number of learners.
- **Dropdowns** start on "—" with nothing preselected. Turn autofill off on them (`autocomplete="off"`).
  - Course interest: Threat Assessment / Alcohol Awareness / Sexual Harassment Prevention / Bystander Intervention / Consent (K–12) / Cybersecurity / Culture Builder Series / Several or a bundle.
  - Your part in the decision: I make the decision / I recommend / I'm researching.
  - Timeline: This term / Next term / Within a year / Just exploring.
  - Number of learners: Under 500 / 500–2,000 / 2,000–10,000 / 10,000+.
- **Dropdown arrow:** use a custom chevron set about 18 px in from the right edge so it doesn't touch the rounded corner. Remove the native arrow with `appearance: none`.
- **Bot protection:** Cloudflare Turnstile, in invisible or managed mode. Verify the token server-side.
- **Lead log (replaces HubSpot):** a Cloudflare Pages Function or Worker receives each submission and appends a row to a Google Sheet through a Google service account. Store the credentials as Cloudflare secrets, never in the repo. Columns: Timestamp, Name, Work email, Organization, Role, Course interest, Decision role, Timeline, Learners, Score, Tier (Hot/Warm/Cold), Personal-email flag, Status. Status starts as "New"; the other values are Qualified, Call booked, Proposal, Won and Lost.
- **Scoring:**
  - +3 for "I make the decision", +1 for "I recommend".
  - +2 for a timeline of "This term" or "Next term", +1 for "Within a year".
  - +1 for 500 or more learners.
  - Flag Gmail, Yahoo, Hotmail, Outlook, iCloud and AOL addresses as personal, and subtract 2.
  - Tiers: Hot is 5 or more, Warm is 2 to 4, Cold is below 2. Keep the thresholds in one constant so they're easy to tweak.
- **Email:** send every lead to **licensing@blueseatstudios.com**, with the tier in the subject line, for example "[HOT] Jane Doe, University of X". Use Cloudflare Email Routing's `send_email` binding or an email API.
- **Routing:** Hot leads go straight to Calendly (https://calendly.com/rachelbrian), with name and email prefilled. Everyone else sees a thank-you message saying a preview link is on its way. Nurture emails are handled separately in Rachel's sales project, so don't build them here.
- Keep the "Ready to talk now? Book a call" link next to the form.

## Before going live

- Check every page at phone width.
- Search the repo for "2025", "2026" dates, "Coming", "Preorder", "We Host", "Thinkific" and "New Release". Nothing should remain except © 2026.
- Check that each homepage image appears only once and nothing is cropped through text.
