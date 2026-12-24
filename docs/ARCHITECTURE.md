# Choosy architecture

How Choosy is built and why. For screens and interactions, see [DESIGN.md](DESIGN.md).

## Summary

- **One app, one database.** SvelteKit on a Cloudflare Worker, with D1 for data and R2 for images.
- **Cloudflare Access handles login.** Family members sign in with Google or an emailed code. A separate public demo uses aliases instead.
- **The algorithm is plain TypeScript,** separate from Cloudflare and Svelte.
- **Expected cost:** free tier, plus a domain if we want one later.

```
Phone (Svelte PWA)
   │
   ▼
Cloudflare Access        login, family allowlist
   │
   ▼
Worker (SvelteKit)       pages and API
   ├─ core               picks cards, ranks games
   └─ adapters           D1, R2, Access
        │
        ├─ D1            games, people, sessions, votes
        └─ R2            box covers and photos
```

## Constraints

- A handful of family members, about 120 games.
- One global session. No party codes.
- People join, vote and leave at any time.
- Cheap or free to run.
- Storage can be swapped later.

## Decisions

| Decision                        | Why                                                                               | Instead of                              |
| ------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------- |
| SvelteKit                       | Suits a small, touch-heavy app, and a good way to learn Svelte                    | React, plain Svelte with a separate API |
| Cloudflare Workers              | Runs pages and API together. Cloudflare recommends it over Pages for new projects | Pages, AWS Lambda                       |
| D1                              | SQL, generous free tier, built into Workers                                       | DynamoDB, S3                            |
| Cloudflare Access               | Tells us who each user is, with no login code to write                            | Building our own auth                   |
| Games in D1                     | Rating games and adding photos should work from a phone                           | JSON file in the repo                   |
| Separate family and demo copies | Nothing done to the public demo can reach family data                             | One app with optional login             |
| Game editing inside Choosy      | Same login and database, less to run                                              | A separate app                          |
| R2 for images                   | Free tier covers us, no download charges, S3-like                                 | Images in the repo, S3                  |
| Server picks cards              | It needs everyone's votes                                                         | Picking on the phone                    |
| Refresh every few seconds       | Nothing here needs to be instant                                                  | WebSockets                              |

## Code layout

```
src/
  lib/
    core/        algorithm and rules, no outside dependencies
    ports/       interfaces the app needs
    adapters/    d1/, r2/, access/, memory/
    ui/          Svelte components
  routes/        pages and API endpoints
    games/       rate games, edit details, add photos
scripts/         one-off game import
migrations/
```

- `core` imports nothing from Cloudflare, Svelte or the adapters.
- Game code and session code stay apart, so games could become their own app later.
- Routes stay thin: identify the person, load data, call `core`, save, respond.

## Ports

| Port           | Does                                         | Real adapter                         | Test and local adapter             |
| -------------- | -------------------------------------------- | ------------------------------------ | ---------------------------------- |
| `GameCatalog`  | List games, save our ratings and corrections | D1                                   | In-memory                          |
| `ImageStore`   | Save and fetch images                        | R2                                   | In-memory                          |
| `SessionStore` | Sessions, votes, people, games played        | D1                                   | In-memory                          |
| `Identity`     | Who is making this request?                  | Access (family), alias cookie (demo) | Alias cookie, or a fixed fake user |

- Name methods for what the app does (`recordVote`, `currentSession`), not generic database operations. That keeps a move to DynamoDB realistic.
- Stop at four ports until something needs a fifth.

## Data

### Games

| Table         | Holds                                                            | Filled by |
| ------------- | ---------------------------------------------------------------- | --------- |
| `games`       | id, name, player range, minutes, complexity, BoardGameGeek id    | Import    |
| `game_traits` | game, trait, value                                               | Us        |
| `game_media`  | game, image key, kind (cover, setup, components), caption, order | Us        |

- `game_traits` covers what an import can't give us (meanness, minutes to teach, pitch, how it plays), plus corrections such as a more honest playing time.
- **Our values win** over imported ones. Keeping them apart means a new import never overwrites our work.

### People and sessions

| Table         | Holds                                                                            |
| ------------- | -------------------------------------------------------------------------------- |
| `people`      | id, name, email                                                                  |
| `sessions`    | id, player count, minutes available, who started it, started, ended, chosen game |
| `votes`       | id, session, person, game, kind, fact, value, time, undone                       |
| `cards_shown` | session, person, game, time                                                      |
| `played`      | person, game, has played it                                                      |

- **Store what people did, not scores.** For example: Mo, Root, meanness, "nicer". Scores are always computed, so we can change the algorithm and replay old sessions.
- **Undo marks a vote as undone** instead of deleting it.
- **People have their own id.** Email is only how we look them up, so a person can use several devices.
- **`played` outlives sessions.** Nobody should have to answer it twice.

## Getting games in

**Import**

- A script pulls basic facts once, probably from BoardGameGeek. Run it again when we buy games.
- The app never calls BoardGameGeek while running.
- **Check their API terms first.** We couldn't load them. It may need registration and a token, and may limit how data and images are used.

**Rating**

- A simple screen in `/games`: one game, one trait, five buckets, one tap.
- Each bucket has an example everyone knows. For meanness, 1 is Wingspan and 5 is Root.

**Images**

- Image files live in R2. D1 stores only their keys.
- The Worker serves them, so they stay behind login.
- The phone shrinks each photo before upload, into one large version and one thumbnail.
- Prefer our own photos of setup and components. That avoids rights questions. Link out to rules videos.
- Photos are optional. A game works with only a cover and text.

## Sessions

- One session is open at a time, enforced by the database.
- Opening the app joins the open session.
- "We're playing this" ends the session and records the game.
- After about 12 hours without a vote, the app offers to start a new one.

## Algorithm

Two pure functions in `core`:

- `nextCard(person, votes, games, session)` returns a game, its three facts and the "why" line.
- `rankGames(votes, games, session)` returns the leaders.

### Picking cards

Other people's votes steer your cards but don't filter them. If they did, whoever voted first would decide what everyone else gets to see.

| Your cards | Chosen by                                                               |
| ---------- | ----------------------------------------------------------------------- |
| 1 to 3     | You only. Varied games, to learn quickly.                               |
| 4 to 7     | Your fit, minus a penalty for games someone else would probably dislike |
| 8 onward   | Mostly top group games you haven't reacted to                           |

- **Your own answer always wins.** Tap Deeper and you get a deeper game. The group only affects how big the step is.
- **Before card 8, only dislikes carry over.** Sharing likes too early would push everyone toward the first Yes.
- **The penalty grows with evidence.** One tap is a hint. Several in the same direction are a real limit.
- **"Please no" removes the game** from everyone's cards.
- **Cards never say who influenced them.**

### Ranking

- Player count and time are hard limits.
- Each person's scores are put on the same scale, so more votes don't mean more say.
- The result blends average fit with the least happy person's fit.
- People who haven't voted are left out, which treats them as fine with anything.
- If the group is split on something, Leaders should say so.

### Tuning

- All the numbers above are starting guesses.
- Test them by simulating groups that disagree, such as one person who wants light games and one who wants heavy.
- Compare no steering, soft steering and strict filtering.
- Measure how happy the least happy person is, and whether voting order changes the winner.

## Family and demo copies

The same code is deployed twice, as two Workers that share nothing.

|                          | Family                         | Demo                                |
| ------------------------ | ------------------------------ | ----------------------------------- |
| For                      | Our game nights                | Showing coworkers                   |
| Address                  | `choosy.<account>.workers.dev` | `choosy-demo.<account>.workers.dev` |
| Who gets in              | Family allowlist               | Anyone with the link                |
| Identity                 | Access                         | Alias cookie                        |
| Data                     | Our games, votes and photos    | Its own database, sample games      |
| Editing games and photos | Yes                            | Off                                 |

- **The demo has no connection to family data.** Its Worker isn't given the family database or images, so a bug or a prankster there can't reach them.
- **Aliases:** a first visit gives you a name like "Purple Meeple", which you can change. A signed cookie remembers you in that browser across sessions.
- **The family copy must never accept aliases.** The app refuses to start if the identity setting is missing, or doesn't match the copy it's running as.
- **Sessions in the demo are global too.** Anyone can tap "Start new". If coworkers start colliding, give each session its own link.

## Login (family copy)

- Access protects the whole Worker, including preview addresses, with an allowlist of family email addresses.
- **Google is optional.** Access can email a one-time code instead. The person still has to be on the allowlist.
- The Worker still verifies the `Cf-Access-Jwt-Assertion` header on each request: signature, issuer, audience and expiry. It never trusts a plain email header.
- The first request from a new email creates a person.
- Two people sharing one Google account isn't handled. A "Who's this?" picker could come later.

## PWA

- The service worker caches the app shell only. Votes need a connection.
- Leaders refreshes when opened, then about every 10 seconds while visible.

**Main risk: Access with an installed app.** When a login expires, background requests may be redirected to a login page and fail in confusing ways.

- Detect that case and reload the whole page so the person can sign in again.
- Check that the manifest and service worker load from behind Access.
- The Cloudflare pages we checked don't cover PWAs, so test this first on real phones.

## Free tier limits

As listed by Cloudflare in December 2026:

| Service      | Free limit                                                                       |
| ------------ | -------------------------------------------------------------------------------- |
| Workers      | 100,000 requests a day, 10 ms CPU per request                                    |
| Static files | Unlimited                                                                        |
| D1           | 5 GB, 5 million rows read and 100,000 written a day                              |
| R2           | 10 GB stored, 1 million writes and 10 million reads a month, no download charges |
| Access       | 50 users                                                                         |

Family use should be far below these. Ten photos for each of 120 games, at about 300 KB each, is roughly 0.4 GB. The 10 ms CPU limit is the one to watch if the algorithm grows.

## Testing

- **Core:** fast unit tests and group simulations, with no database or browser.
- **Adapters:** the same test suite runs against the in-memory and D1 versions of `SessionStore` and `GameCatalog`.
- **App:** a few browser tests for the main flow, using the fake user.
