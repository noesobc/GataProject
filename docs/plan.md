# Project plan

Version 1.0 is an Android app, in Romanian and in dark mode, that lets a group plan a project, talk about it and see its progress. Delivery: 11 January 2027. Features are frozen on 8 January.

## Functional requirements

| Code | Module | What the user can do |
|---|---|---|
| CF1 | Accounts | Sign up with e-mail and password, log in, log out and change their name |
| CF2 | Projects | Create a project with a name, due date and color; edit it, leave it, or delete it if they own it |
| CF3 | Invitations | Share a 6-character code and join a project with it |
| CF4 | Dashboard | See the completed percentage, the next tasks and the members |
| CF5 | Tasks | Create, assign, date and delete tasks with subtasks and three states; view them as a list or a board |
| CF6 | Chat | Write and read text messages in real time |
| CF7 | History | See who did what and when, recorded automatically |
| CF8 | AI summary | Request a progress summary with a button |

## Non-functional requirements

| Code | Requirement | How it is checked |
|---|---|---|
| CNF1 | Usability | From the dashboard, every main action takes 3 taps or fewer |
| CNF2 | Accessibility | WCAG 2.2 AA contrast, 48 px touch targets and labels on icon-only buttons |
| CNF3 | Security | Someone who is not a member cannot read anything from a project, not even through the API |
| CNF4 | Real time | A message reaches the other phone in under 2 seconds on Wi-Fi |
| CNF5 | Reliability | Every list handles loading, error and empty; a failed message can be sent again |

## Out of scope

GitHub or Drive integrations, push notifications, files in chat, drag and drop, calendar, priorities, automatic weekly summary, offline use, password recovery, iOS, app stores, light mode and other languages.

## Data

Tables: `profiles`, `projects`, `project_members`, `tasks`, `subtasks`, `messages`, `activity_events` and `ai_summaries`.

The database writes `activity_events` by itself, with triggers. The AI summary uses tasks and events. Chat messages are never sent to the AI.

## Tasks

S is one working session and M is two. A task can start when the tasks it depends on are done.

| ID | Day | Task | Done when | Depends on | Size |
|---|---|---|---|---|---|
| T01 | 31 Dec | Close the design | The prototype is reviewed, the app has a name and `DESIGN.md` includes the changes | | S |
| T02 | 1 Jan | Repository and Expo project | The repository has a README, `CLAUDE.md`, `DESIGN.md`, this plan and `.env.example`. The app opens on a phone and the 10 empty screens can be navigated | | M |
| T03 | 1 Jan | Written documentation, ch. 1 and 2 | Context, objectives and requirement tables are written | T01 | S |
| T04 | 2 Jan | Theme and base components | `src/theme.ts` has the tokens from `DESIGN.md`. Components match `docs/design/11-components.png` | T01, T02 | S |
| T05 | 2 Jan | Database and permissions | The 8 tables are created with migrations. A test confirms that an outsider reads 0 rows of a project | T02 | M |
| T06 | 3 Jan | Accounts and profile (CF1) | Sign up, log in and log out work. The session survives closing the app. A wrong password shows a message and keeps the e-mail. The name can be changed | T04, T05 | M |
| T07 | 3 Jan | Test APK | An APK of the current state installs on a phone and allows logging in | T06 | S |
| T08 | 4 Jan | Projects and codes (CF2, CF3) | A new project appears in the list without reloading. The code can be shared and another account joins with it. A wrong code shows a message and a repeated one does not duplicate the member. A project can be edited, left and deleted. `npm run test:permissions` adds a second member and checks that a member who is not the owner can edit the project but not delete it | T06 | M |
| T09 | 5 Jan | Create and edit tasks (CF5) | The title is required and only members can be assigned. Subtasks can be added, checked and deleted. Deleting a task asks for confirmation | T08 | M |
| T10 | 4-5 Jan | Written documentation, ch. 3 and 4 | Technologies with versions, and architecture and data diagrams | T05 | M |
| T11 | 6 Jan | List and board (CF5) | The list groups by state and filters by "Ale mele". The state changes with one tap. The board shows the same tasks in three columns | T09 | M |
| T12 | 6 Jan | Project dashboard (CF4) | The percentage and the blocks match the tasks. It shows the 3 tasks due soonest, the members and the code | T11 | S |
| T13 | 7 Jan | Chat (CF6) | A message reaches the other phone in under 2 seconds on Wi-Fi. Without a connection it is marked and can be sent again without duplicates. After someone leaves the project, the others can no longer read their name, so their messages show "Fost membru" | T08 | M |
| T14 | 7 Jan | History (CF7) | Creating a task, changing its state, deleting it and joining the project each create exactly one event. Events are grouped by day and nobody can edit them. After someone leaves the project, the others can no longer read their name, so their events show "Fost membru". `npm run test:permissions` checks real rows in `activity_events` | T09 | S |
| T15 | 8 Jan | AI summary (CF8) | The button returns a summary in Romanian based on tasks and events. The key is only on the server. If the AI fails, the app says so and keeps the previous summary. `npm run test:permissions` checks real rows in `ai_summaries` | T14 | M |
| T16 | 8-9 Jan | Written documentation, ch. 5 and 6 | Navigation, components, tables, permissions, real time and AI, with real code fragments | T15 | M |
| T17 | 9 Jan | Testing and polish | Every CF has a tested case with its result. Two phones complete the whole flow. The 10 screens match `DESIGN.md` | T15 | M |
| T18 | 10 Jan | Final APK and demo | The APK is in GitHub Releases, tagged v1.0. There are two accounts, a sample project and a rehearsed script. The screenshots of every screen, taken with this APK, are in `docs/evidence`. The date picker uses the app colors in the APK, set with the config plugin of `@react-native-community/datetimepicker`; Expo Go cannot change them | T17 | S |
| T19 | 10 Jan | Written documentation, ch. 7 to 10 and PDF | Tests, user manual with screenshots, limitations and APA bibliography. Every cited figure number is correct | T16, T17 | M |
| T20 | 11 Jan | Delivery | The PDF, the repository link and the APK have been sent | T18, T19 | S |

If the tasks up to T12 are not done on 6 January, the board view is dropped first and the AI summary second.

## Definition of done

- The acceptance criteria pass on a real phone.
- Type check, lint and tests pass.
- The screen follows `DESIGN.md` and handles loading, error and empty.
- Everything in the repository is in English; only interface text is in Romanian, in `src/strings.ts`.
- There are no keys in the code.
- The developer has read the diff and can explain what each file does.
- The pull request is merged.

Screenshots are taken only once, with the final APK, in T18. Earlier tasks do not add screenshots.
