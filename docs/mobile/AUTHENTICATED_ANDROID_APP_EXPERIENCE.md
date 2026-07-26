# Authenticated Android App Experience

## Decision

The Battle Android application must not remain a desktop-oriented website merely displayed inside a native container after sign-in. The authenticated Android experience will use the same secure Battle backend and routes, but it will present a dedicated mobile application shell optimized for touch, small screens, role-specific work and native device behavior.

This is a presentation and interaction adaptation, not a second product and not a weakening of server-side security.

## Current condition

The private Android build is presently a Capacitor shell loading the hosted Battle application. The authenticated dashboard is responsive, but its mobile treatment still resembles the web application:

- the desktop left navigation becomes a horizontally scrolling top navigation;
- the firm brand/logout area remains a website-style masthead;
- the role label and user/firm identity remain in a second website-style header;
- content retains desktop page spacing and information density;
- there is no persistent role-aware bottom navigation or mobile action surface.

That behavior was acceptable for the first secure APK foundation and navigation validation, but it is not the target customer-facing Android experience.

## Target experience

After authentication in the Android application:

- show a compact native-feeling app bar with the current workspace or record title;
- provide a role-aware bottom navigation with no more than five primary destinations;
- place secondary destinations, administration, security, role guides and logout in a clear More sheet/menu;
- preserve an obvious back affordance on child records while retaining the hardened Android back rules;
- use safe-area-aware full-height layouts with no browser-like double header;
- use touch targets of at least 44–48 CSS pixels and avoid horizontal navigation scrolling;
- use mobile cards, sheets, segmented controls and stacked record summaries instead of compressed desktop tables;
- keep one primary action visible on each important screen;
- provide dedicated loading, offline, empty, permission and retry surfaces in ordinary office language;
- retain the approved Batalla & Associates identity and subordinate Banatao Systems Red Apple mark without turning every screen into a marketing page;
- keep the ordinary browser experience intact for desktop and mobile-web users.

## Role-aware primary navigation

The final labels may vary after device testing, but the app shell must derive its tabs from the authenticated workspace rather than exposing every route equally.

### Atty. Batalla

- Today
- Decisions
- Matters
- Print
- More

### Dan

- Desk
- Recommendations
- Matters
- Relationships
- More

### Secretary

- Quick Desk
- Calls
- Scan
- Find Folder
- More

### Digital-first lawyer mode

- Home
- Matters
- Tasks
- Documents
- More

Authorization remains role-, firm- and matter-controlled on the server. Tab visibility is presentation only and never grants access.

## Architecture boundary

- Continue using the shared Next.js/Supabase application and server-controlled authorization.
- Detect the approved Android container through a non-secret, testable app-context signal. The signal may select presentation but must never be accepted as authentication, licensing or authorization.
- Do not create a separately maintained full application codebase for Android.
- Do not expose service-role credentials, signing material, privileged endpoints or authorization facts to the mobile shell.
- Preserve AAL2, RLS, firm isolation, matter isolation, portal isolation, private Storage and quarantine gates.
- Preserve trusted-origin containment, safe external-link handoff and hardened back navigation.

## Ordered implementation slices

1. Add a safe Android app-context signal and shared app-shell state.
2. Add safe-area handling and remove the web-style double header only in authenticated Android mode.
3. Add role-aware bottom navigation and a More sheet.
4. Convert the role home screens and Scan flow to mobile-first spacing and controls.
5. Add mobile alternatives for dense tables and record lists.
6. Add app-specific loading, offline and recoverable error transitions.
7. Integrate native status-bar, keyboard and haptic treatment only where it improves clarity and does not create privacy risk.
8. Validate on a physical Android phone across supported roles and critical journeys.

## Acceptance criteria

- Desktop and ordinary mobile-web layouts remain functional and visually unchanged unless explicitly improved by shared responsive fixes.
- Android users do not see the horizontally scrolling dashboard navigation after sign-in.
- Android users do not see a redundant website masthead plus application header.
- Each supported role receives no more than five primary bottom-navigation destinations.
- The active tab and current screen are clear without relying on color alone.
- Child routes provide a clear app-bar back action and retain safe native back behavior.
- The secretary can complete Calls and Scan without horizontal scrolling or precision tapping.
- Atty. Batalla can reach Today, Decisions, Matters and Print within one tap from the primary shell.
- The user can reach Account Security and Logout from the More surface without exposing administration to unauthorized roles.
- Safe-area, keyboard, rotation and accessibility behavior are verified on a physical Android phone.
- Public, login, role-home, child-route, logout, offline and return-from-background journeys pass on the exact release candidate.
- No app-context spoofing grants data or actions that fail ordinary server-side authorization.
- Independent review confirms no authentication, RLS, privacy, navigation or cross-firm regression.

## Release truth

A green web build or an installable APK does not prove this experience is complete. Completion requires exact-head automated checks plus physical-device screenshots and observed touch interaction for every supported role journey.
