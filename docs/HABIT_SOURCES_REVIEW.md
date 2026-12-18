# Habits: source actions and card layout

## Behavior
- Three desktop columns; name top-left, action menu top-right, progress below name, action bottom-right. Type/completion badges removed from daily cards. Names remain user data (no automatic renaming to mockup labels).
- Manual numbers, checks and untagged durations can be logged. Linked durations open Actual on the selected habit date; journal opens that date's journal; scheduling opens Plan on the next local date.
- Completion replaces the action with disabled Selesai. Manual entries can still be reset from the card menu; automatic entries change only with source data.
- Journal completion uses persisted nondeleted filled journal content, not optimistic editor state. Existing journal semantics consider saved mood alone filled. Failed/unsaved new drafts do not qualify. A later unsaved edit does not invalidate an already saved journal entry.
- Tomorrow scheduling uses any Plan block intersecting tomorrow's local day, including cross-midnight blocks; deleting the last qualifying block returns it to incomplete. Existing plans qualify regardless of creation date.
- Automatic sources ignore legacy manual logs without deleting them. TypeScript/API and read-only Python analytics agree. This intentionally supersedes old FR-40/HB-04 manual-override behavior per owner request.
- No migration or personal data imports. Existing text builtin supports scheduling without changing SQLite DDL. Legacy canonical scheduling name is recognized; rename preserves builtin on save. Previously renamed legacy scheduling records need explicit mapping and are not inferred.

## Verification
- `npm test`: 196 Vitest, 29 pytest, 33 E2E; TypeScript and ESLint passed.
- `npm run build`: production build passed after source-action and layout changes.
- Added unit coverage: ignored manual overrides, rejected automatic logging, tomorrow local-midnight Plan, deletion and rename persistence. Journal tests cover trash/restore and manual rejection. Python covers matching rules.
- E2E covers Actual date/layer routing, Plan tomorrow routing + saved block completion, journal saved completion and disabled manual check completion.
- `npm run ui:shots -- tests/ui/habits.spec.ts`: 4/4 passed; today/week/heatmap/form/settings/empty/error screenshots at 1024 and 1280 in light/dark. Three columns, disabled completed actions, no page overflow and no unexpected console errors asserted.
- Viewed `docs/ui-shots/habits-today-dark-1280.png` and `habits-today-light-1024.png` directly. Layout matches requested card hierarchy; long existing names wrap rather than truncate.

## UI_SPEC §12 focused checklist
- Pass: single page title, existing padding, no horizontal page scroll, shared toolbar/cards/buttons/formatters.
- Pass: styled controls, user-data names preserved, written empty/error states, visible focus and named menus retained.
- Pass: neutral completion surfaces and no new animations; typography 18/20px headings, 13px values, spacing from shared scale.
- Pass: desktop three-column screenshot matrix generated; light-1024/dark-1280 directly viewed.
- Not re-audited: full application AA/target audit, slow-network CLS and unrelated deferred Prompt 7/9/10/13/14 work.
