# 0014. Offer a light theme next to the dark one, with a crossfade toggle

- Status: accepted
- Date: 2026-12-09
- Deciders: owner

## Context

The site was dark only. The owner's personal site (willmendesneto.dev) shares the Terminal Noir identity and already has light and dark themes, a toggle and a crossfade. The owner asked for the same effect here, with the same animations on the theme change and on the button.

## Decision

Port the willmendesneto.dev theme: the same light tokens, a second boot snippet that sets `data-theme` before the first paint (hashed in the CSP), a localized toggle in the header, and the 450 ms crossfade with the turning icon. The stored choice wins; otherwise the system setting decides. Contract: [theme.md](../theme.md).

## Alternatives considered

| Option                             | Why not                                                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Merge both snippets into one       | The intro snippet runs only on pages with the intro; the theme one runs everywhere.                       |
| Theme from the system setting only | No way to choose; the owner asked for the toggle.                                                         |
| View Transitions API circle reveal | Not in every browser; the crossfade works everywhere with CSS alone (owner's pick on willmendesneto.dev). |

## Consequences

- Two inline scripts instead of one, both hashed; the e2e CSP test expects two on home pages and one elsewhere.
- Every colour must come from a token so both themes stay correct; axe runs in both themes.
- The aurora trail paints deeper tones with `source-over` on the light theme.

## Revisit when

The design changes on either site, or a third theme is requested.
