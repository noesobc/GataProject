# CLAUDE.md

Gata is a mobile workspace for group projects: accounts, projects with an invite code, tasks, team chat, activity history and an AI summary. It is a university project due on 11 January 2027, built by one person. Keep it simple.

Read `DESIGN.md` before touching the interface and `docs/plan.md` before starting a task.

## Language

This is a hard rule for every task.

- **English:** code, file and folder names, variables, types, comments, database tables and columns, translation keys, log messages, test names, branches, commits, pull requests, README and every Markdown file.
- **Romanian:** only what the user of the app sees or hears. That means interface text, error messages shown on screen, accessibility labels, the AI summary and the demo data.
- All interface text lives in `src/strings.ts`, with English keys and Romanian values. Never write Romanian text directly in a component.
- Write Romanian with correct diacritics: ă, â, î, ș, ț (comma below, not cedilla).
- The developer may write to you in Spanish. Answer in Spanish, but never write Spanish in the repository.

```ts
// Good
export const strings = { tasks: { add: 'Adaugă o sarcină' } } as const;
<Button label={strings.tasks.add} onPress={createTask} />

// Bad
<Button label="Adaugă o sarcină" onPress={creeazaSarcina} />
```

## Stack

- React Native with Expo SDK 58 and strict TypeScript. Do not upgrade the SDK before the delivery.
- Expo Router, with routes in `src/app`
- TanStack Query for server data
- Supabase: Postgres, Auth, Realtime and one Edge Function
- Gemini Flash-Lite, called only from the Edge Function
- Jest for rules and permissions

Install Expo packages with `npx expo install` so their versions match the SDK. Ask before adding a dependency that is not in this file or in `DESIGN.md`.

## Structure

```
src/app/          routes, one file per screen
src/components/   shared components from DESIGN.md
src/features/     data hooks and rules, one folder per area (auth, projects, tasks, chat, activity)
src/lib/          Supabase client and helpers
src/theme.ts      design tokens
src/strings.ts    Romanian interface text
supabase/         migrations and Edge Functions
docs/             plan, screenshots and evidence for the written documentation
```

Business rules (progress percentage, next state, plurals) are plain functions in `src/features`, with tests. Screens do not call Supabase directly; they use the hooks in `src/features`.

## Security

- Row Level Security is on for every table. Someone who is not a member of a project cannot read or write any of its data.
- The app only holds the public Supabase key. The Gemini key and the Supabase secret key live in Supabase secrets.
- Never commit `.env`. Keep `.env.example` up to date, without real values.
- Database changes are always a new migration. Never edit one that has already been applied.

## How to work

1. Work on one task from `docs/plan.md` at a time, on its own branch: `t08-projects`.
2. Before writing code, give a short plan with the files you will touch and wait for approval.
3. Do only what the acceptance criteria ask for. If something else seems necessary, say so and wait.
4. When you finish, run `npm run typecheck`, `npm run lint` and `npm test`, and fix what fails.
5. Commit with a short English message in the imperative: `Add invite code screen`.
6. Do not push, open a pull request or merge until asked.
7. Stop any server you started.
8. Explain in a few lines what each new file does and how to check every criterion on the phone.

Pull request descriptions are short: one sentence with what changed, a few bullets with the main changes and any decision worth knowing. No checklists, no acceptance criteria and no test reports. Tasks are tracked outside the repository.

Write comments only where the reason is not obvious from the code.
