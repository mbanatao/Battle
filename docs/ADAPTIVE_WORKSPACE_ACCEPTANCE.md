# Adaptive Battle workspace acceptance contract

Target: `public/prototypes/atty-batalla/`

This contract defines the deterministic acceptance boundary for the adaptive legal-operations prototype. It does not authorize production data, authentication, database, Storage, legal-document processing, or deployment changes.

## Viewport matrix

The exact candidate must remain usable at these representative viewport classes:

- phone portrait: 360 × 640 and 390 × 844;
- short-height phone: 640 × 360;
- tablet portrait: 768 × 1024;
- tablet landscape: 1024 × 768;
- desktop: 1280 × 720 and 1440 × 900.

At every class:

1. primary navigation remains visible or reachable without horizontal page overflow;
2. case content, evidence cards, and review actions do not overlap;
3. sticky actions do not cover the final content row;
4. safe-area padding remains effective on phones;
5. text remains selectable and controls remain keyboard reachable;
6. print styles exclude navigation and interactive-only controls;
7. synthetic records remain clearly isolated from production routes and real legal data.

## Exact-head gates

Before merge, evidence must bind to the current PR head and include:

- repository CI success;
- Banatao brand-check success;
- Android debug APK success where the workflow is configured;
- a READY preview for the exact head;
- an independent different-vendor review with no unresolved blocking finding.

Evidence from an older head is historical and cannot open the merge gate.

## Safety boundary

This prototype must not:

- connect to Supabase, Auth, Storage, or real client records;
- create, edit, transmit, or classify legal documents;
- make legal or public commitments;
- alter existing production routes;
- deploy or merge itself.

## Rollback

Remove this acceptance document and the adaptive stylesheet link to return to the previously approved fixed mobile prototype. Production application routes remain unchanged.
