# Chiche

A French PWA to keep your New Year's resolutions with friends, with a mocking chickpea as its mascot. Live at https://chiche.melvyn.be.

## Setup

Needs [Vite+](https://viteplus.dev/guide/) (`vp`) and Docker.

```bash
vp install
vp run worktree:setup   # write .env, start Postgres, create this checkout's database, migrate
vp run dev              # the URL worktree:setup printed
```

Without `RESEND_API_KEY`, the confirmation and password links are logged in the dev server's console.

## Product decisions

- **Audience**: a small circle of friends. Sign-up is open. French only, with a teasing tone.
- **Goals**: each one has a target, a unit and a rhythm: daily, weekly, monthly (a calendar month) or a yearly total. One tap adds 1. An entry can be added or fixed up to 7 days back. A goal can change during the year: the past stays as it was, and friends see the change on a public goal.
- **« Au plus » goals**: the number of a goal can be a limit instead, 0 included. « +1 » logs a slip: the disc starts full and empties. A day, a week or a month at most at the limit is held, even with nothing logged, and adds 1 to the streak once it is over. Going over fails it at once, unless a joker saves it. The direction never changes, the limit can. The mascot mocks up to the limit, warns when it is reached and sulks beyond it, on the home page too. A slip is in the feed, once per day, week, month or year, until a correction brings the amount back under the limit. A held period never is. Held days, weeks and months earn the streak badges, and a year under the limit, from 1 July at the latest, earns « Mission accomplie » once it is over. A slip never earns anything. The monthly wrapped counts the held days or weeks, shows the amount of a monthly limit, and what was logged in the month for a yearly limit. The evening reminder never counts it.
- **Challenges**: a goal with a first and a last day, from 7 days to one year, whose daily target increases, or is drawn at random and stays hidden until its day. A random one may have rest days, one drawn in every 2 to 7 days, which count neither as done nor as missed. One tap logs the whole day. The effort can also be per week, from a Monday to a Sunday, for 2 weeks at least and without rest days: the user spreads it over the week. A missed day or week stays missed: a challenge has a score, and no streak, record or joker. It crosses the new year, and only its title and visibility can change. Once it is over, the home page shows its final score until the user closes it. Friends see that score in the feed after the 7 days of corrections.
- **Groups**: a goal is for one person or for a group, from its creation. Each member has the same target and their own goal, from the day they join through the link. 20 members at most. They see each other's name, progress and feed events on this goal and nothing else, friends or not, and can react. The home page says how many have done it, or how many are not over their limit, until the goal folds away. The creator, the first to have joined among those still there, changes the title and the target for all, removes a member, replaces the link or stops the goal. Anyone can leave. On 1 January, each member chooses alone, with the target of the group. A challenge can be taken on in a group too: every member has the same targets, random ones included, and a score that starts on their arrival. A yearly goal, but not an « Au plus » one, can have one total for the whole group instead: the goal page shows the share of each member, and what former members added stays in it. It can also run between two dates, from 7 days to one year: it crosses the new year, its target can change until the last day, and a summary shows once it is over. The final total appears in the feed after the 7 days of corrections.
- **Visibility**: a goal is private or public. Public means visible to friends. A private goal never shows anywhere, except to the members of its group, its badges and the shared wrapped image included.
- **Friends**: added through a personal link or QR code, never by search. They react with emojis only.
- **Streaks**: for daily, weekly and monthly goals. The period of a late start counts only if it is done, or held to its end for a limit. Jokers save a missed period automatically, per goal: 2 a month for a daily goal, 1 a month for a weekly one, 1 a year for a monthly one.
- **Badges**: 15, 4 of them secret. They are checked after each action and when the home page opens. No XP, no leaderboard.
- **Season**: goals end on 31 December. On 1 January, the user keeps, adjusts or drops each one. Badges and the streaks of kept goals stay.
- **Monthly wrapped**: from the 1st to the end of the month, a card on the home page leads to an image of the past month to share, until the user closes it. It shows the active days, which a slip never makes, or with « Au plus » goals only, the days when none was over its limit, the longest streak, the three best kept goals and a line from the mascot, from the public goals only. With a private goal, the user also gets a complete image, marked « Rien que pour toi », that they can save but not share from the app. A week belongs to the month of its Sunday, a monthly goal shows its amount, and a goal dropped during the month is left out. The figures follow the corrections, and no image is kept on the server.
- **Main screen**: a plain list where the only colour is what the user can press. Each goal has a disc that fills up and logs its progress. The daily and weekly goals left to do come first, larger when one or two are left. Monthly and yearly goals, limits, rest days and goals to come wait under « Sans urgence ». A reached goal folds away under « C’est fait » after a second: its page takes more, and shows its streak, its jokers and its week. A challenge has one button there: « Fait » for the day, « +1 » for the week. One « Annuler » takes back the last tap. The mascot comments beside the count. See the throwaway prototypes on the `prototype/refonte-ui` branch, version L.
- **Navigation**: five tabs, Objectifs, Amis, Ajouter, Badges and Réglages. What friends did and their reactions are on the Amis page.

Delivery order:

1. Goals, entries, streaks, jokers, badges, friends and reactions.
2. Group goals: each member's own progress or one shared total, joined by link.
3. One reminder a day at most, only when something is left to do: a weekly goal counts on Sunday, a monthly one on the last day of the month. On the 1st, the notification of the monthly wrapped replaces it, even when nothing is left to do, unless the user has no wrapped or already closed its card.
4. Monthly wrapped (one image), then the yearly one (stories and an image).
5. Maybe later: Strava import.

## Deployments

Dokploy builds the `Dockerfile`. The container migrates its database, then starts.

| Environment | Address                      | Deploys on                                                  |
| ----------- | ---------------------------- | ----------------------------------------------------------- |
| Staging     | https://stg.chiche.melvyn.be | a push to `main`                                            |
| Production  | https://chiche.melvyn.be     | a push to `production` (only the release workflows move it) |

Each app sets `BASE_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`.

To release, run the **Release** workflow on `main` (`gh workflow run release.yml -f bump=minor`). To go back to an earlier release, run **Rollback** with its tag (`gh workflow run rollback.yml -f tag=v0.1.0`). A rollback does not undo migrations, so keep them backward compatible.
