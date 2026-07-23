# Design System

## Brand direction

Premium old-school legal authority with modern operational clarity.

Existing office materials, including black/gold/white calling-card treatments, may inform visual heritage. Historical cards are not an approved source for current addresses, phone numbers, email addresses or public titles.

The public experience must look like a real established law office, not a legal-software template or technology-company landing page. Internal security and workflow sophistication should remain quiet unless it directly reassures or guides the user.

### Core palette

- Deep charcoal: `#111214`
- Black: `#08090A`
- Antique gold: `#B8944F`
- Ivory: `#F4F0E6`
- Warm gray: `#A7A29A`
- Success, warning and danger colors must meet contrast requirements and never rely on color alone.

These are implementation defaults, not final logo assets.

## Authentic office identity

The generic scale icon is an implementation placeholder, not the approved final logo.

The eventual office identity system must support:

- full horizontal logo;
- compact mark;
- monochrome version;
- black/gold version;
- ivory-background version;
- print-safe version;
- favicon/application icon;
- email-header version;
- paper-folder-cover version.

Redrawing, simplifying or publishing supplied historical artwork requires the corresponding approved logo decision. No implementation may silently treat generic legal iconography as the firm's final identity.

## Real team photography

Real approved team photography is required for the personalized public experience and may also support internal staff recognition.

An owner-supplied formal principal portrait establishes the intended visual standard: credible, approachable, professionally dressed and photographed in a restrained law-office setting. The supplied image remains an implementation reference until the person, approved name/title, biography, alt text and publication permission are recorded.

### Photography standard

- coordinated lighting and background treatment;
- consistent chest-up or waist-up framing;
- dark navy, charcoal, black or neutral professional clothing;
- warm but serious expression;
- high-resolution original retained securely;
- responsive desktop and mobile crops with focal-point metadata;
- approved alt text and publication status;
- written permission for public use.

Avoid stock substitutes for actual staff, fake courtroom scenery, heavy filters, AI-looking skin or backgrounds, inconsistent crops, gavels and decorative legal clichés.

### Team profile fields

- approved full name;
- familiar office name;
- approved public title;
- approved internal title;
- factual biography;
- areas of responsibility;
- portrait asset path;
- crop/focal-point metadata;
- alt text;
- public/internal visibility;
- approval status and date.

Unverified credentials, bar details, education, awards, specializations, case results and years-of-experience claims remain unpublished.

Small portraits may appear in callback-owner selection, matter-team assignment, decision/review queues, Dan recommendation attribution, printed preparer/reviewer blocks and the staff directory. Portraits remain presentation only and never replace identity or authorization checks.

## Typography

- Editorial serif for public headings and formal generated-document accents.
- Highly readable sans serif for application UI and dense legal operations.
- Large readable defaults for Atty. Batalla, Dan and secretary role homes.
- Avoid novelty “law” fonts, fake seals and decorative clutter.

## Voice

- Direct, calm, dignified and factual.
- Public copy speaks as a law office, not as a software project.
- No exaggerated promises, “best lawyer” claims, guaranteed results or fabricated social proof.
- Error messages explain the next safe action without exposing confidential object existence.
- Internal recognition should sound respectful and professional, not childish or promotional.
- Secretary copy uses ordinary office language: `Please check`, `Save`, `Calls to return`, `I'm not sure — send this for checking`.
- Avoid exposing technical terms such as RPC, RLS, object path, row version, AAL or provider error to ordinary office users.

## Public website hierarchy

Preferred primary navigation:

- Home;
- Services;
- About the Office;
- Meet the Team;
- Contact.

Preferred primary actions:

- **Call the Office**;
- **Request Consultation**.

Client Portal and Office Login are secondary secure-access actions and must not visually compete with prospective-client contact actions.

The homepage must lead with verified office identity, authentic imagery, approved services and clear contact steps. Internal architecture, private-storage details and development-state language do not belong in the primary marketing narrative.

## Application layout

- Desktop-first operational shell with responsive tablet/mobile support.
- Clear left navigation, global search and role-aware action area.
- Dense tables are permitted only where the role needs them and require filters, sticky headings, keyboard support and accessible mobile alternatives.
- Atty. Batalla, Dan and secretary workflows use separate simplified role homes rather than one generic dashboard.
- Matter number and confidentiality badge remain visible in matter workspace.
- Firm-facing pilot mode shows only working end-to-end actions. Roadmap/developer labels remain in a separate administrator view.
- Important records use one primary action per screen and a review-before-save step where required.

## Role-specific visual treatment

### Atty. Batalla Executive Command Center

- Decision-centered, calm and print-first.
- Large questions, named preparer, urgent next action, physical-folder state and obvious Print control.
- Primary content is an actual prioritized decision list; summary counts remain secondary.
- No decorative analytics wall.
- Show Dan's recommendation as attributed source material, visibly separate from Atty. Batalla's final decision.
- Provide a direct Print Center and paper-decision reconciliation path.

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
- Six large single-purpose actions: New Client, Calls, Schedule, Scan, Print and Find Folder.
- Guided forms, previews and ordinary-language error recovery.
- Minimal menu depth and minimal typing.
- Important records follow `Write it down` → `Please check` → `Save and add to the office queue`.
- Use staff portraits/familiar names in controlled selectors where they reduce recognition errors.
- Safe drafts, duplicate warnings and a visible uncertainty/escalation action are standard components.
- Do not use raw browser alerts, raw database messages or destructive silent resets.

### Matter Cover Sheet

The matter workspace begins with a printable cover sheet showing:

- matter number/title;
- client;
- responsible lawyer;
- current stage;
- next action and owner;
- next deadline;
- physical-folder location/current holder;
- confidentiality;
- matter team;
- Print Complete File.

The generic equal-weight three-column dashboard is not the target matter experience.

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
- review-before-save summary;
- draft-saved and draft-recovery state;
- duplicate candidate review;
- `I'm not sure — send this for checking` escalation;
- staff/person selector with familiar name, title and optional approved portrait;
- uploader with scan state;
- document preview shell;
- empty/loading/error/permission states;
- form field with validation summary;
- stale-version conflict dialog;
- client-visible/internal visibility indicator;
- attributed recommendation card showing author, reviewer, status and next action;
- print preview that separates recommendation author from final decision-maker;
- matter cover sheet;
- physical/digital reconciliation summary.

## Accessibility

- WCAG-oriented semantic markup and contrast.
- Full keyboard operation for core workflows.
- Visible focus.
- Labels and descriptions for all inputs.
- Error summary and field association.
- Screen-reader text for icon-only controls.
- Motion reduction support.
- Critical role journeys must be usable with a printed one-page guide after initial orientation.
- Portrait alt text identifies the approved person/role only when public or internal identity publication is approved; decorative crops use empty alt text.

## Print standard

Critical packets preserve record identity, page number, confidentiality, version date, preparer, reviewer and print timestamp. A Dan recommendation is attributed to Dan and remains visually separate from Atty. Batalla's final decision.

A printed packet must be complete enough for Atty. Batalla to understand and act without reopening the application. Complete matter packets may be thick; print design must not optimize by omitting required sections.

## Synthetic screenshots and demos

Development screenshots and demos use fictional law-office data only. No real client names or documents. Dan's Desk screenshots may use the approved role persona name but must use fictional matters and recommendations.

Firm-facing screenshots must not show disabled `Next slice` actions, unfinished modules or developer status language. Roadmap screenshots are separately labeled and access-controlled.
