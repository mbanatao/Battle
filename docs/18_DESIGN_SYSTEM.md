# Design System

## Brand direction

Premium old-school legal authority with modern operational clarity.

Existing office materials, including black/gold/white calling-card treatments, may inform visual heritage. Historical cards are not an approved source for current addresses, phone numbers, email addresses or public titles.

### Core palette

- Deep charcoal: `#111214`
- Black: `#08090A`
- Antique gold: `#B8944F`
- Ivory: `#F4F0E6`
- Warm gray: `#A7A29A`
- Success, warning and danger colors must meet contrast requirements and never rely on color alone.

These are implementation defaults, not final logo assets.

## Typography

- Editorial serif for public headings and formal generated-document accents.
- Highly readable sans serif for application UI and dense legal operations.
- Large readable defaults for Atty. Batalla, Dan and secretary role homes.
- Avoid novelty “law” fonts, fake seals and decorative clutter.

## Voice

- Direct, calm, dignified and factual.
- No exaggerated promises, “best lawyer” claims, guaranteed results or fabricated social proof.
- Error messages explain the next safe action without exposing confidential object existence.
- Internal recognition should sound respectful and professional, not childish or promotional.

## Application layout

- Desktop-first operational shell with responsive tablet/mobile support.
- Clear left navigation, global search and role-aware action area.
- Dense tables are permitted only where the role needs them and require filters, sticky headings, keyboard support and accessible mobile alternatives.
- Atty. Batalla, Dan and secretary workflows use separate simplified role homes rather than one generic dashboard.
- Matter number and confidentiality badge remain visible in matter workspace.

## Role-specific visual treatment

### Atty. Batalla Executive Command Center

- Decision-centered, calm and print-first.
- Large questions, named preparer, urgent next action and obvious Print control.
- No decorative analytics wall.

### Dan's Desk

- Respectful, mature and visibly senior, influential and well-connected without implying executive or final-decision authority.
- Header uses the approved familiar name and internal title; prototype default is **Dan Tejada — Trusted Senior Associate**.
- Primary areas: My Cases, Reviews for Me, My Recommendations, Relationships & Referrals, Hearings, Knowledge and Print My Packet.
- **Dan's Recommendation** displays visible authorship, preparation date, revision status and whether Atty. Batalla has reviewed it.
- Relationship/referral cards emphasize who introduced whom, provenance, appropriate follow-up and authorized work status—not follower counts, popularity, network-size scores or decorative influence metrics.
- Black/gold/ivory accents may be slightly more personal than the generic staff shell while remaining within the firm brand.
- Do not use points, trophies, leaderboards, cartoon badges, fake awards or inflated titles.
- Visual prominence must never reveal unauthorized matters or substitute for role/matter authorization.
- Do not place secretary Quick Desk actions in Dan's primary navigation or visually collapse the associate and secretary personas.

### Secretary Quick Desk

- A separate, patient and highly guided interface for an older user who is not technology-oriented.
- Six large single-purpose actions: New Client, Scan, Schedule, Print, Calls and Find Folder.
- Guided forms, previews and ordinary-language error recovery.
- Minimal menu depth and minimal typing.

## Components

Required reusable components:

- page header and breadcrumb;
- status/confidentiality badges;
- permission-aware action menu;
- data table with pagination/filter/sort;
- command/global search;
- timeline/history;
- audit metadata panel;
- safe confirm dialog requiring reason for high-risk actions;
- uploader with scan state;
- document preview shell;
- empty/loading/error/permission states;
- form field with validation summary;
- stale-version conflict dialog;
- client-visible/internal visibility indicator;
- attributed recommendation card showing author, reviewer, status and next action;
- print preview that separates recommendation author from final decision-maker.

## Accessibility

- WCAG-oriented semantic markup and contrast.
- Full keyboard operation for core workflows.
- Visible focus.
- Labels and descriptions for all inputs.
- Error summary and field association.
- Screen-reader text for icon-only controls.
- Motion reduction support.
- Critical role journeys must be usable with a printed one-page guide after initial orientation.

## Print standard

Critical packets preserve record identity, page number, confidentiality, version date, preparer, reviewer and print timestamp. A Dan recommendation is attributed to Dan and remains visually separate from Atty. Batalla's final decision.

## Synthetic screenshots

Development screenshots and demos use fictional law-office data only. No real names or client documents. Dan's Desk screenshots may use the approved role persona name but must use fictional matters and recommendations.
