# POKER

[Open the deployed planning table](https://rounddeck-poker.vercel.app)

POKER runs on Vercel. It supports a standalone estimation meeting without Jira credentials. The root URL opens a local, interactive demo with five simulated teammates. Real sessions have no bots.

## Screenshots

| Voting | Reveal and estimate |
| --- | --- |
| ![Voting table with cards face down](docs/images/voting.png) | ![Revealed cards with average and final estimate](docs/images/reveal.png) |

| New session and avatars | Mobile |
| --- | --- |
| ![New session dialog with 24 animal avatars](docs/images/new-session.png) | <img src="docs/images/mobile.png" alt="Mobile voting table" width="260"> |

## Run a meeting

1. Choose **New session** or **Invite players**. On a phone, tap the logo to open the session menu.
2. Enter a display name, select an avatar and create the room. Copy the invite link and share it with teammates. Anyone with the link can join until you lock the session.
3. Start voting immediately. Save the estimate to keep a numbered quick round, then choose **Next round**. Use **Add issue** if you prefer to name an item. All fields are optional. **Import** accepts a list. Paste one title per line, optionally starting with an issue key or a Jira Cloud browse link. For example, use `WEB-23 Allow customers to update delivery details`.
4. Use the issue menu to discuss, edit or reorder the backlog. Click an issue to bring it to the table. The player count opens the roster. The host can assign moderators and observers.
5. Pick a card to vote. Select it again to withdraw. Other players see a card back on the table until reveal. The active roster and choices are readable in browser developer tools by default. See the access notes below. The host and moderators can reveal, repeat a vote, save a value and move on. A question mark signals uncertainty. The cup requests a break. Neither contributes to the numeric average.
6. Choose **History & references** to look up previously estimated issues from the session. Use **Export CSV** to retain results.

In **Session settings**, the host can change the deck, require all votes, reveal automatically, advance after saving, show descriptions, allow advance votes and lock the room. To vote asynchronously, enable voting ahead, then open an issue’s details. Each issue has its own ballot. Changing the deck clears ballots but keeps saved estimates.

### Access and storage

- The host and each participant use a random per-room credential stored in that browser. Reopen the room from the same browser to resume. A host who explicitly leaves passes control to the next participant. Closing a tab preserves membership, which also supports asynchronous voting.
- Sessions support up to 16 participants, 100 issues, and 50 comments per issue. The timer does not force a reveal. Visible browser tabs poll approximately every 2.5 seconds. A closed, idle or hidden tab does not need to stay open for a shared room to exist.
- Production uses a private Vercel Blob store with a seven-day expiration renewed by edits. Export before expiration. New rooms expose the active round’s names and estimates to all participants in the hidden DOM list `#vote-sizes`. In browser Inspect, find `#vote-sizes` in Elements to read each `data-player` and `data-size` value. The visible card faces stay down until reveal. The host can turn this off in session settings to exclude other unrevealed choices from the response. Previously shared information cannot be recalled. Rooms created before this feature need to enable it in settings. Server-side room data contains vote values, issue text and names. Protect the invite link like a shared document link. The site has no enterprise sign-in or Jira permission checks for room membership.
- Room creation is open. Vercel function, transfer and Blob usage count toward the hosting account’s quotas. For a broadly advertised deployment, configure rate limits and organization access appropriate for your team.
- Keep the demo free of sensitive content. It stores sample progress in session storage. **Reset demo** clears sample progress. Display preferences and recent session links are kept in local browser storage.

## POKER guide

Open the chat bubble beside the timer or choose **Guide** in a form or on the join screen. Type a question, try **What should I do next?**, or browse topics. Answers use the current role, room rules and round state. Shortcuts open the relevant screen. Questions and conversation history stay in the page’s memory and clear on reload.

## Personalize the table

Select your profile at the top right to choose from 24 animal avatars. Everyone at the table sees your saved portrait.

Open **Table style** using the palette button to choose **Classic** or **Exchange Blue**. Classic shows the original poker table. Exchange Blue adds a strip for the Russell 1000, Russell 2000, LSEG Workspace and DataScope Select, plus sample index charts. The same menu lets you pick the felt, card backs, voting card style and animations. Preferences stay in the current browser. Card deals, flips and the consensus celebration respect the device’s reduced motion preference.

## Develop locally

Use Node 24 and npm. Run `npm ci` followed by `npm run dev`. Vite provides both server handlers during local development. Local rooms are in memory and disappear when the server restarts, unless actual Blob credentials are present in the process environment. A localhost link only works on that computer.

- `npm test` runs game rules and mocked Jira tests.
- `npm run build` type-checks and builds the Vite app.
- `npm run test:browser` uses installed Google Chrome and a local test server on port 5173. Stop an existing server on that port first. Screenshots go to the ignored `.playwright/` directory.
- `npm run test:features` runs additional Playwright scenarios in Chrome on port 5186. Jira calls use simulated responses.
- `npm run test:live` runs against the production site and creates an expiring room with synthetic issues. No real Jira account is used.

The client lives in `src/`. The shared game rules, vote redaction and validation live in `src/game.ts`. The two Vercel Functions live in `api/`. Storage uses conditional writes and retries concurrent changes in `server/storage.ts`.

## Deploy

The current folder is linked to the Vercel project `rounddeck-poker`. Run `vercel deploy --prod` here to publish a new build. This is a direct CLI deployment. It has no Git push automation. Never commit `.vercel` or local environment files.

For a new project, link this directory and attach a **private** Vercel Blob store to the production environment before deploying. The server reads the linked store ID and OIDC token or a server-only Blob read/write token. See [Vercel private storage](https://vercel.com/docs/vercel-blob/private-storage).

## Optional Jira Cloud integration

Manual entry, paste import, issue links and CSV work without setup. The app does not install itself into Jira. Descriptions and comments stay in POKER.

To enable live summary lookup and explicit numeric estimate updates, configure an [Atlassian OAuth 2.0 integration](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/) with Jira scopes `read:jira-work` and `write:jira-work`. Set the callback to `https://rounddeck-poker.vercel.app/api/jira` for the published app. Set `JIRA_CLIENT_ID`, `JIRA_CLIENT_SECRET` and the identical `JIRA_REDIRECT_URI` in the server environment and redeploy. Use the local callback in `.env.example` for local development. Never prefix secrets with `VITE_`.

Connect under **Import**. The server keeps an encrypted short-lived session cookie scoped to the Jira endpoint. Reconnect when it expires. Fetch up to ten issue keys from the selected site. To write an estimate, open a linked issue and explicitly confirm the update. The server looks for one editable numeric Story Points or Story point estimate field. If needed, set `JIRA_POINTS_FIELD` to the correct `customfield_…` identifier. The authorizing Jira user needs edit access. [Jira issue API documentation](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/).
