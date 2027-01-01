# DESIGN.md

Design reference for Gata, a mobile workspace for group projects. Read this file before creating or changing any screen.

Screenshots of every screen are in `docs/design/`. If a screenshot and this file disagree, this file wins.

## Rules

1. Colors, sizes and radii come from `src/theme.ts`. Do not hardcode values in screens.
2. Use the components in `src/components`. Add a new one only when two screens need it.
3. User-facing text is in Romanian and lives in `src/strings.ts`, with English keys. Use ș and ț with a comma below, never ş and ţ. Everything else is in English.
4. Minimum touch target: 48 x 48. Icon-only buttons need an `accessibilityLabel`, in Romanian.
5. A task state must be recognizable by shape, not only by color.
6. Every list handles three extra states: loading, empty and error.
7. No gradients, no shadows and no emoji in the interface. Dark mode only.
8. Do not add screens, buttons or options that are not described here.

## Tokens

Copy this block into `src/theme.ts`.

```ts
export const colors = {
  bg: '#0E0D14',       // screen background
  surface: '#1C1A27',  // cards, rows, bottom bar
  raised: '#292637',   // text fields and cards inside a board column
  line: '#3A364B',     // soft borders and loading blocks
  text: '#F5F3FC',     // main text
  muted: '#A8A3BD',    // secondary text, only on bg, surface or raised
  primary: '#DCCFFB',  // primary button and active option, with ink text
  ink: '#17152B',      // text and marks on any light color
  white: '#FFFFFF',    // avatars and icon buttons on a project color
  doing: '#FFCF4A',    // "in progress" state
  error: '#FF9D8F',
} as const;

// Chosen when creating a project. Tints its card and its dashboard.
export const projectColors = {
  sky: '#BFE3F5',
  peach: '#FFD0C2',
  lilac: '#DCCFFB',
  mint: '#C5EBD3',
  lemon: '#FBE7A1',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { check: 9, pill: 10, field: 16, button: 18, row: 20, card: 28, sheet: 32, round: 999 } as const;

export const fonts = {
  title: 'BricolageGrotesque_700Bold',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  strong: 'Figtree_600SemiBold',
} as const;

export const type = {
  number: { fontFamily: fonts.title, fontSize: 92, lineHeight: 100 },  // dashboard percentage
  screen: { fontFamily: fonts.title, fontSize: 32, lineHeight: 38 },   // screen title
  header: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30 },   // title next to a back button
  section: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26 },
  item: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 21 },    // task title
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  button: { fontFamily: fonts.strong, fontSize: 17, lineHeight: 22 },
  label: { fontFamily: fonts.strong, fontSize: 14, lineHeight: 20 },
  meta: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },      // dates and details
} as const;
```

Install the fonts with `@expo-google-fonts/bricolage-grotesque` and `@expo-google-fonts/figtree`. Check on a real phone that ă, â, î, ș and ț render correctly.

Two color rules:

- On `bg`, `surface` and `raised`, text is `text` or `muted`.
- On `primary`, `doing` and the project colors, text and icons are `ink`. Never `text` or `muted`.

In `app.json`, set `userInterfaceStyle` to `dark` and the splash background to `#0E0D14`. Status bar icons are light, except on Login and Dashboard, which have a light color at the top and need dark icons.

## Task states

| Database value | Label | Mark |
|---|---|---|
| `todo` | De făcut | 26 x 26 square, radius 9, 2 px `text` border, no fill |
| `doing` | În lucru | Same square filled with `doing`, no border |
| `done` | Gata | Same square filled with `text`, with an `ink` check mark |

Tapping the mark moves the task to the next state: `todo`, `doing`, `done`, then back to `todo`.

## Components

| Component | Description |
|---|---|
| `Button` | Height 56, radius 18, full width. `primary`: `primary` fill, `ink` text. `secondary`: no fill, 2 px border and text in `text`. `onColor`: `ink` fill, white text, for use on a light color. `destructive`: `error` fill, `ink` text, only for the action of a `ConfirmDialog` that deletes or removes something. While waiting it shows a spinner and cannot be pressed. Disabled: opacity 0.4 |
| `IconButton` | 48 x 48, radius 16, `surface` fill, `text` icon. Inside a `surface` card: `raised` fill. On a project color: white fill, `ink` icon |
| `TextField` | Label above (`label`), height 52, radius 16, `raised` fill, no border, placeholder in `muted`. On error: 2 px `error` border and the message below. Option `passwordToggle`: the text starts hidden, and an eye icon in `muted` on the right, inside the field, with a 48 x 48 touch target, shows it (the icon becomes a crossed-out eye) or hides it again. Pressing it keeps the text, the keyboard and the focus. Accessibility labels "Arată parola" and "Ascunde parola". Long text stops before the icon. Option `multiline`: minimum height 104, the text starts at the top and the field grows with it, as in the task description |
| `DateField` | Looks like a `TextField`, with its label above. Tapping it opens the Android date picker. It shows the date as "22.01.2027", or a placeholder in `muted`. With a date, an X in `muted` on the right, inside the field, with a 48 x 48 touch target, removes it. Used by the project form and the task detail |
| `Segmented` | `surface` box, radius 18, inner padding 4. Active option: `primary` fill, `ink` text. In the task detail, the active option uses `primary` (`todo`), `doing` (`doing`) or `text` (`done`), with `ink` text |
| `TaskMark` | The state mark from the table above, inside a 48 px touch target. TalkBack reads the state and, when it can be tapped, what the tap does: "Atinge pentru a trece la „În lucru”". Option `onColor`, for a light color such as the board column headers: the same shapes in `ink`, so `todo` has an `ink` border, `doing` is filled with `doing` with an `ink` border and `done` is filled with `ink` with a white check |
| `TaskRow` | `surface` row, radius 20. `TaskMark`, title, due date, completed subtasks and avatar |
| `TaskCard` | `raised` card for the board view, radius 20, inner padding 16 |
| `TaskMeta` | Due date and completed subtasks in `muted` (`meta`), with a 16 px subtasks icon. Used by `TaskRow` and `TaskCard` |
| `ProgressPills` | Always on a light color. One block per task, in order: done (`ink`), in progress (`doing` with an `ink` border) and to do (`ink` border only). Gap 5. Height 28 in the project list, 44 on the dashboard. Above 20 tasks, use a single bar with the three parts. With 0 tasks, an empty bar with only the `ink` border |
| `Avatar` | Circle with the initial in `ink`. On a project color: white fill. Elsewhere: one of `projectColors` or `doing`, fixed per user |
| `ProjectCard` | Filled with the project color, radius 28, inner padding 20, `ink` text. Name on one line with an ellipsis, due date, `AvatarStack`, `ProgressPills` and the text "7 din 12 sarcini gata" ("7 din 20 de sarcini gata"). With 0 tasks there are no blocks and the text is "Nicio sarcină încă" |
| `AvatarStack` | Overlapping avatars of the first 3 members, then a "+N" circle for the rest. Used by `ProjectCard` and the dashboard |
| `ListState` | Loading: three rows in `line`. Empty: title, one sentence and a button. Error: title, one sentence and "Încearcă din nou" |
| `BottomSheet` | `surface` sheet at the bottom of the screen, radius 32 at the top, padding 20, over the screen darkened with `bg` at 70 % opacity. It holds menus (stacked `secondary` buttons, then "Anulează") and short choices, such as the assignee of a task. The Android back button and tapping outside close it |
| `ConfirmDialog` | Asks before an action that cannot be undone, such as leaving or deleting a project, deleting a task or discarding unsaved changes. `surface` card, radius 28, centered over the screen, which is darkened with `bg` at 80 % opacity. Title (`section`), one sentence in `muted` and two stacked buttons: the action on top (`destructive` when it deletes or removes something, otherwise `primary`) and "Anulează" (`secondary`) below. When "Anulează" could be read as the action itself, it gets a clearer label: "Continuă editarea" in "Renunți la modificări?". While the action runs, its button shows the spinner, cannot be pressed again and the dialog cannot be dismissed. If it fails, the error appears inside the dialog in `error` (`label`) and the dialog stays open. The Android back button and tapping outside cancel, except while the action runs. With TalkBack, focus stays inside the dialog. Never use the system `Alert` |

The bottom bar has four tabs with icon and text: Panou, Sarcini, Chat and Activitate. Its background is `surface`. The active tab has an `ink` icon on a 56 x 32 `primary` block with radius 12. It only appears inside a project.

Icons come from `lucide-react-native`, size 22, stroke 2. It depends on `react-native-svg`, so install that too.

## Screens

Side margins are 20. Respect the safe areas with `react-native-safe-area-context`. The screenshots do not show the phone's status bar.

| No. | Screen | Route | Screenshot | Content |
|---|---|---|---|---|
| 1 | Login | `/login` | `01-login.png` | Top half in `lilac` with the app name and the blocks. `bg` sheet with e-mail, password and "Intră". "Creează unul" switches the same form to sign-up and adds the name field. The sheet title ("Intră în cont" or "Creează un cont") uses `header` (24). The password uses `passwordToggle` and is hidden again when switching forms |
| 2 | Projects | `/` | `02-projects.png` | List of `ProjectCard`. At the bottom, "Am un cod" and "Proiect nou". The avatar opens the profile |
| 3 | Add project | `/project/new` | `03-add-project.png` | `Segmented` with "Creează" (name, description, due date, color) and "Intră cu un cod" (6-character uppercase field). "Am un cod" opens the second option |
| 4 | Dashboard | `/project/[id]` | `04-dashboard.png` | Project color background with the percentage and `ProgressPills`. `bg` sheet with the 3 tasks due soonest, the members and the invite code to share. The name fits on one line with an ellipsis. The menu lets any member edit the project, a member who is not the owner leave it and only the owner delete it. Leaving and deleting ask for confirmation with `ConfirmDialog` and return to Projects |
| 4b | Edit project | `/project/[id]/edit` | none | The "Creează" form of Add project, filled with the project data, with the title "Editează proiectul" and "Salvează". Opened from the dashboard menu |
| 5 | Tasks, list | `/project/[id]/tasks` | `05-tasks-list.png` | Groups În lucru, De făcut and Gata, in that order, each with its number; an empty group is not shown. Gata starts collapsed, with "Arată" / "Ascunde". Inside a group, sooner due dates first and undated tasks last. Filter chips "Toate" and "Ale mele", for the list and the board: height 48, radius 18; the active one has `primary` fill and `ink` text, the other a 2 px `line` border and `text` text. With "Ale mele" and no assigned tasks: "Nicio sarcină pentru tine", with "Vezi toate sarcinile". Tapping the mark moves the task to the next state at once; tapping the rest of the row opens it. If a change fails, the task goes back and a message in `error` (`label`) appears under the chips until a change works. Floating button "Sarcină", with room under the last task |
| 6 | Tasks, board | same route | `06-tasks-board.png` | Three 286 px `surface` columns, De făcut, În lucru and Gata, that scroll horizontally; each column scrolls vertically and ends above the floating button. Column headers: `lilac`, `lemon` and `mint`, with a `TaskMark` `onColor`, the name and the number in `ink`. An empty column says "Nicio sarcină" in `muted`. Cards have no mark: a task changes column from its detail screen; there is no drag and drop. Columns cannot be edited |
| 7 | Task detail | `/project/[id]/tasks/[taskId]` | `07-task-detail.png` | Title as a large borderless text field (`screen`), state `Segmented`, then stacked fields, unlike the side-by-side cards of the screenshot: assignee (a field with the avatar and the name, or "Nimeni" in `muted`, that opens a `BottomSheet` with "Nimeni" and the members), due date (`DateField`) and description (`TextField` multiline). Only the title is required. Subtasks card: every change is saved at once; if it fails, it goes back and a message in `error` appears in the card. The last row is a "+" button (48 x 48, label "Adaugă subsarcina") and the field "Adaugă o subsarcină", with its placeholder in `muted`. Enter or "+" adds the written subtask and keeps the keyboard open; with the field empty, "+" puts the focus in it. "Salvează" fixed at the bottom saves the other fields, sending only the changed ones, and returns to Sarcini. It also adds a written subtask that was not added yet, even with no other change; if that fails, the screen stays open with the text. Leaving with unsaved changes, including a written subtask, asks with `ConfirmDialog` ("Renunță" or "Continuă editarea"). The menu lets the user delete the task, with confirmation. Also used to create a task: title "Sarcină nouă", button "Creează sarcina" and no subtasks; after creating, the detail opens. If the task no longer exists, the screen says so and offers "Înapoi la sarcini" |
| 8 | Team chat | `/project/[id]/chat` | `08-team-chat.png` | Own messages in `mint` with `ink` text, on the right. Other messages in `surface`, on the left. A failed message has a dashed `mint` border and "Netrimis. Reîncearcă" in `error` |
| 9 | Activity | `/project/[id]/activity` | `09-activity.png` | `lilac` card with the latest AI summary, its time and "Fă un rezumat nou" (`onColor` button). Below, the history grouped by day. It records four things: creating a task, changing its state, deleting it and joining the project |
| 10 | Profile | `/profile` | `10-profile.png` | Editable name, fixed e-mail, "Salvează" and "Ieși din cont". After saving, "Numele a fost salvat." appears below the button in `text` (`label`), because there is no success color |

The chosen view, filter, whether Gata is open and segmented options are kept while the app is open, and reset on sign-out.

## Interface text (Romanian)

- Short sentences, informal second person: "Adaugă prima sarcină".
- A button says what it does: "Creează proiectul", not "OK".
- An error says what to do: "Verifică internetul și încearcă din nou."
- Dates: "Azi", "Mâine", "Ieri"; otherwise "9 ian.", and "9 ian. 2028" when the year is not the current one. Times use the 24-hour format.
- Plurals: "1 sarcină", "7 sarcini", "20 de sarcini".

Errors on Login and Profile. A field error appears below its field in `error` (`meta`); a server error appears above the button in `error` (`label`).

| Case | Text |
|---|---|
| Empty field | Completează acest câmp. |
| Invalid e-mail | Scrie un e-mail valid, de exemplu ana@exemplu.ro. |
| Password under 6 characters | Parola trebuie să aibă cel puțin 6 caractere. |
| Name over 80 characters | Numele poate avea cel mult 80 de caractere. |
| Wrong e-mail or password | E-mailul sau parola nu sunt corecte. Verifică-le și încearcă din nou. |
| E-mail already registered | Există deja un cont cu acest e-mail. Intră în cont cu el. |
| Password rejected by the server | Parola e prea slabă. Alege una de cel puțin 6 caractere. |
| Too many attempts | Prea multe încercări. Așteaptă un minut și încearcă din nou. |
| No connection | Nu ai conexiune la internet. Verifică internetul și încearcă din nou. |
| Anything else | Ceva nu a mers. Încearcă din nou. |
| Name not saved | Numele nu s-a salvat. Verifică internetul și încearcă din nou. |
| Sign-out failed | Nu ai putut ieși din cont. Verifică internetul și încearcă din nou. |
| Session cannot be restored offline | "Nu ne putem conecta" and "Verifică internetul și încearcă din nou.", with "Încearcă din nou" |

## Out of scope for version 1.0

In-app documents, customizable columns, drag and drop, calendar view, priorities, files in chat, push notifications, light mode and other languages.
