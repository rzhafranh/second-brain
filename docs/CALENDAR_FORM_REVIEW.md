# Calendar block form review

## Scope and behavior
- Single-tag native radio semantics retained; circular indicators use an inward blue selected ring, without a checkmark.
- Tags use three equal columns; the grid grows with matching tags and has no internal scrollbar. Long names wrap. The whole popup remains vertically scrollable within 80vh, so a long catalog does not leave actions outside the viewport.
- Start appears above End, each with a date-only calendar button and separate explicit 24-hour `HH:mm` input. Shared DatePicker also gives timed task due dates this same presentation. Existing display formatters already use 24-hour clocks; no native time inputs remain in application source.
- Optional links has a right-aligned chevron at opacity 0.5, rotated when expanded.
- Compact create-block button retains its accessible name and title when its visible text is hidden.
- No schema/API/domain rule changes; personal database/uploads were not modified for testing.

## Verification
- `npm test`: 195 Vitest, 28 pytest, 32 E2E, TypeScript and ESLint passed.
- `npm run ui:shots -- tests/ui/block-form.spec.ts`: 4/4 passed, light/dark at 1024x768 and 1280x800. Assertions cover single selection, three columns, no internal tag scroll or horizontal popup overflow, date-only trigger, stacked rows, midnight/23:50 inputs, invalid 24:00 pattern, and disclosure opacity/state.
- `npm run build`: passed.
- Images reviewed: `docs/ui-shots/block-form-{light,dark}-{1024,1280}.png` and `block-form-bottom-{light,dark}-{1024,1280}.png` (top/bottom views of the scrollable popup).

## UI_SPEC section 12 checklist (changed form only)
- Pass: single page header retained; popup title identifies the action.
- Pass: popup padding, aligned controls, no horizontal popup overflow.
- Unchanged: toolbar grouping; compact create-button accessibility repaired.
- Pass: styled date/time controls and circular single-selection indicators.
- Pass: shared date/duration formatting; explicit 24-hour time entry.
- Unchanged/not applicable: list actions, destructive confirmation, empty charts, immediate Settings saves.
- Pass: neutral selected surface, blue radio ring as requested. Full application AA audit is not claimed.
- Pass: changed spacing uses 4/8/16px increments; tag text remains 12px.
- Pass: existing focus outline retained; compact icon button named.
- Pass: no new animations or transition-all rules.
- Not measured in this focused run: slow-network CLS and application-wide click-target audit. Radio labels provide minimum 32px row targets; the circular indicator itself is 20px.
- Pass: both widths/themes inspected, including lower controls via separate bottom screenshots.

This focused change does not close outstanding Prompt 7/9/10/13/14 audit work.
