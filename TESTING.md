# Test guide

The Playwright tests launch installed Chrome with a separate browser context per participant. Use Node 24, run `npm ci` once, then run the commands below from the app folder.

| Command | Scope |
| --- | --- |
| `npm test` | Twelve unit tests for state transitions, vote visibility, stale rounds, roles, issue state, input validation, calculations, and Jira REST requests |
| `npm run test:features` | Twenty-four Playwright scenarios on a temporary local server at port 5186 |
| `npm run test:browser` | Two-browser workflow with a local server at port 5173 and six responsive layouts |
| `npm run test:live` | Same workflow on the Vercel production URL using an expiring room and synthetic data |
| `npm run build` | TypeScript check and production bundle |

## Scenario coverage

- The eight combinations of summary, issue key and description include all blank, each alone, each pair and all together. The form controls are checked for required-field constraints and the saved issue is reopened.
- Issue validation covers malformed Jira links, duplicates, valid browse links, blank imports and duplicate batches. The UI tests cover queue ordering, editing, comments, deletion, cancellation, historical lookup, CSV downloads and formula escaping.
- Voting covers quick rounds, named issues, late attachment, every default card, keyboard choices, changes, withdrawal, strict and automatic reveal, consensus, repeating votes, final estimates, automatic advancement, voting ahead and simultaneous writes.
- In a new session the active roster is inspectable before reveal. The two-browser workflow checks the exact list from the guest and the host’s DOM, confirms the list is hidden, and checks that the card fronts remain absent. Separate tests cover inspection disabled in settings and an observer at room capacity.
- Session tests cover blank display names, all 24 avatars, keyboard selection, profile persistence and live avatar updates, copied issue queues, invite links, clipboard, role changes, restricted actions, session locking, player removal, host transfer, expired rooms, maximum participants, stale requests and malformed payloads.
- Appearance tests exercise all 54 combinations of table felt, back pattern and card shape. They also check persistence, reduced motion, opt-out, mobile menus, card reveals and celebration. Layout widths are 320, 390, 768, 1024, 1280 and 1440 pixels.
- Timer checks include pause, resume, reset and expiry. Jira lookup, edit metadata, confirmation and disconnect use simulated replies.

- Guide checks cover topic matching, role-aware answers, chat from the join screen and an open form, help shortcuts, fallback responses, and mobile layout.

## Boundaries

Live Jira OAuth and changes to actual Jira projects require an authorized Jira Cloud integration. The tests never write to a real Jira project. Browser runs use Chromium with viewport emulation. They do not certify Safari, Firefox, native mobile devices, performance at scale, or every possible event ordering. Live test sessions stay in the private store until the configured expiry.
