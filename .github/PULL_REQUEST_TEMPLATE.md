## Summary

<!-- Describe what this PR changes and why. Link the related issue if applicable. -->

Fixes #

## Type of Change

- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] UI or UX improvement
- [ ] Engine change (`src/engine`, see the checklist below)
- [ ] Documentation update
- [ ] Refactoring or test coverage improvement

## Checklist

- [ ] **Scope:** Stays within domain search. No accounts, tracking or third-party scripts.
- [ ] **Engine safety:** A domain is never reported available without a registry answer. (Skip if `src/engine` is untouched.)
- [ ] **Small files:** New or changed files stay short and focused (about 150 lines).
- [ ] **Tests added:** New pure logic is covered in `test/unit/`.
- [ ] **Local verification passes:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits with `0`.
- [ ] **Docs and privacy policy updated** if you changed config, data flows, or what is stored or sent.

## Contributor Disclosure

- [ ] I have personally reviewed every line of this diff and can explain every design and implementation decision in my own words.
- [ ] I confirm that this contribution is submitted under the terms of the [MIT License](LICENSE).
