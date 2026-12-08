<!-- docs-synced-at: ff42322 -->

# Development standards

**When to read:** before writing or reviewing code here. These are the conventions the code already follows; the rules that tests enforce are in [AGENTS.md](../AGENTS.md).

## Toolchain

| Concern         | Tool                                                      | Command                |
| --------------- | --------------------------------------------------------- | ---------------------- |
| Language        | TypeScript (strict) in `.ts` and `.astro`                 |                        |
| Formatting      | Prettier with `prettier-plugin-astro`                     | `npm run format:check` |
| Linting         | ESLint with `typescript-eslint` and `eslint-plugin-astro` | `npm run lint`         |
| Types           | `astro check`                                             | `npm run typecheck`    |
| Styling         | Tailwind CSS 4 (`@tailwindcss/vite`)                      |                        |
| Package manager | npm                                                       | `npm ci`               |
| Node            | 24                                                        | from `.nvmrc`          |

## Files and names

- Components: `src/components/PascalCase.astro`, one component per file.
- Browser modules: `src/scripts/kebab-case.ts`, imported from a `<script>` in the component that needs them.
- Pure logic: `src/lib/kebab-case.ts`, with a unit test at `tests/unit/<same name>.test.ts`.
- E2E specs: `tests/e2e/<area>.spec.ts`; shared fixtures and guards sit next to them (`formspree.ts`, `analytics-mock.ts`, `keyboard.ts`).
- Docs: `docs/kebab-case.md`, one per area, each listed in the [router](README.md).
- Import modules directly. No barrel files, no `any`.

## Styling

- Colours, fonts and sizes come from the `@theme` tokens in `src/styles/global.css`. A new colour goes in `@theme` first.
- Use the shared patterns: `.card`, `.btn` (pill, lift on hover on pointer devices, press on click), `.btn-primary`, `.btn-ghost`, `.label`, `.link`, `.link-inline`, `.field`.
- No `<style>` elements and no `style=""` attributes (the CSP blocks them). Scripts may change styles through the CSSOM.
- Motion respects `prefers-reduced-motion`. Hover effects sit behind `@media (hover: hover)`.

## Copy

- Every visible string exists in `en` and `pt-br` with the same keys and items in the same order ([i18n.md](i18n.md)).
- Copy comes from the owner or the approved mockup. No invented clients, numbers, testimonials or credentials.

## Error handling

- Browser modules never throw on a missing optional element or a failed third-party load; they leave the page in its no-JavaScript state.
- Remote calls have a timeout and treat it as an unknown outcome, not a failure ([contact-form.md](contact-form.md)).

## Dependencies

- Add a dependency only when the platform or an existing dependency cannot do the job. The first-load JavaScript budget is 30 KB gzip.
- Versions are pinned exactly in `package.json`.
- A dependency that loads from another origin at runtime needs a CSP change and a decision record.

## Git and commits

- `main` is the only long-lived branch and the only one that deploys.
- Conventional commits: `feat(scope): …`, `fix(scope): …`, `chore: …`, `docs: …`. The subject says what changed for the visitor or the developer.
- `npm run verify` is green before every push to `main`.
- A change that alters a boundary, a dependency, an external service or a convention adds a record in [decisions/](decisions/README.md).

## Related documentation

- [testing.md](testing.md)
- [code-review.md](code-review.md)
