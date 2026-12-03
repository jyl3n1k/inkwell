# Changelog

## Unreleased — Workshop 22

- Added UI registration, shared authentication state, reactive navigation/logout,
  protected writing, expired-token signout, and public author/date display.
- Registration/login now use the public user DTO; legacy client user storage is sanitized.
- Added account/privacy/route regression tests and a rate-limit-safe UI journey that
  preserves mobile, tablet, and desktop publication coverage.
- Added CLAUDE.md and Workshop 22 review/verification evidence, disclosing Codex use.
- Updated compatible cross-spawn and React Router lockfile entries to address
  new critical/high audit findings without weakening the existing audit gate.

## [0.5.0] - 2026-11-07

### Added

- User registration and login.
- Post creation and feed browsing.
- Tag-based search.
- Automated service, integration, component, end-to-end, and accessibility tests.
- Software configuration management policy covering GitHub Flow, Conventional
  Commits, change control, and annotated release baselines.
- Change request template for changes to released and baselined software.

### Fixed

- Broken access control, a weak JWT secret, and misconfigured error handling.
