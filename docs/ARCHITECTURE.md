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
        ├─ D1            games, people, sessions, votes, rounds
        └─ R2            box covers and photos
```

## Constraints

- A handful of family members, about 120 games.
- One global session. No party codes.
- People join, vote and leave at any time.
- Cheap or free to run.
- Storage can be swapped later.

## Decisions

| Decision                           | Why                                                                               | Instead of                              |
| ---------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------- |
| SvelteKit                          | Suits a small, touch-heavy app, and a good way to learn Svelte                    | React, plain Svelte with a separate API |
| Cloudflare Workers                 | Runs pages and API together. Cloudflare recommends it over Pages for new projects | Pages, AWS Lambda                       |
| D1                                 | SQL, generous free tier, built into Workers                                       | DynamoDB, S3                            |
| Cloudflare Access                  | Tells us who each user is, with no login code to write                            | Building our own auth                   |
| Games in D1                        | Rating games and adding photos should work from a phone                           | JSON file in the repo                   |
| Separate family and demo copies    | Nothing done to the public demo can reach family data                             | One app with optional login             |
| Game editing inside Choosy         | Same login and database, less to run                                              | A separate app                          |
| R2 for images                      | Free tier covers us, no download charges, S3-like                                 | Images in the repo, S3                  |
| Server picks cards                 | It needs everyone's votes                                                         | Picking on the phone                    |
| Refresh every few seconds          | Only the finale is timed, and refreshing every second is enough for it            | WebSockets                              |
| One conditional insert for Start   | Stops duplicate sessions, and an open setup page costs nothing                    | Polling, Durable Objects                |
| Finale worked out from saved moves | The same moves and times always give the same finale                              | A server process running the countdown  |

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

| Port           | Does                                                                  | Real adapter                         | Test and local adapter             |
| -------------- | --------------------------------------------------------------------- | ------------------------------------ | ---------------------------------- |
| `GameCatalog`  | List games, save our ratings and corrections                          | D1                                   | In-memory                          |
| `ImageStore`   | Save and fetch images                                                 | R2                                   | In-memory                          |
| `SessionStore` | Sessions, votes, people, games played, and what happens in each round | D1                                   | In-memory                          |
| `Identity`     | Who is making this request?                                           | Access (family), alias cookie (demo) | Alias cookie, or a fixed fake user |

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

| Table           | Holds                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| `people`        | id, name, email                                                                  |
| `sessions`      | id, player count, minutes available, who started it, started, ended, chosen game |
| `votes`         | id, session, person, game, fact, value, time, undone                             |
| `guesses`       | session, person, game, guess, chance, time                                       |
| `champions`     | session, person, game, kind (best, group, long-shot, hill), time                 |
| `finale_rounds` | session, round, started, knife (who holds it)                                    |
| `finalists`     | session, game, source (champion, wildcard, house), position                      |
| `finale_moves`  | session, round, person, game, time                                               |
| `rejected`      | session, person, game, time                                                      |
| `played`        | person, game, has played it                                                      |

- **Store what people did, not scores.** For example: Mo, Root, meanness, "nicer". Scores are always computed, so we can change the algorithm and replay old sessions.
- **Undo marks a vote as undone** instead of deleting it.
- **A vote is about a whole game or one fact about it.** `fact` is empty for a whole-game vote, and `value` holds the answer either way. In code, `Vote` is a union, so a mismatched fact and value won't compile:

  ```ts
  type Vote = { session: string; person: string; game: number } & (
    | { fact: null; value: 'yes' | 'no' }
    | { fact: 'length'; value: 'shorter' | 'longer' | 'just right' }
    | { fact: 'complexity'; value: 'simpler' | 'deeper' | 'just right' }
    | { fact: 'meanness'; value: 'nicer' | 'meaner' | 'just right' }
    | { fact: 'teamMode'; value: 'co-op' | 'teams' | 'free-for-all' }
    | { fact: 'deck building'; value: 'yes' | 'no' | 'just right' }
  );
  ```

- **Scout and Hunch both write to `votes`.** "I'd play it" is a `yes` and "Not for me" is a `no`, with the same weight as in Scout. Fit doesn't know or care which round a vote came from.
- **People have their own id.** Email is only how we look them up, so a person can use several devices.
- **`played` outlives sessions.** Nobody should have to answer it twice.

### Rounds

- **`guesses` has one row per answered hunch.** `guess` is the yes or no sealed in the envelope. `chance` is how likely the app thought a Yes was, from 0 to 1.
- **A guess and its vote are saved together,** when the person answers. Match them up by session, person and game. If the vote is undone, ignore the guess too.
- **Loading a page never saves a guess.** The next hunch is worked out from the person's votes with nothing random, so a reload shows the same game with the same guess.
- **Guesses tell us which votes came from Hunch.** Scout is finished based on the other votes only, so a surprising hunch answer can't send someone back to Scout.
- **This is the one place we store a score.** It's a record of what the app believed at the time, which we'd lose once the algorithm changes. Fit never reads it.
- **`champions` has one row per person.** An empty game means "I'm easy". No row means they haven't chosen yet. `kind` is which card they picked, or `hill` for a king of the hill winner.
- **Sending a champion, and taking the hill, also save a `yes` vote** on that game in `votes`, so they count in fit. "I'm easy" and holding the hill save no vote.
- **What Champion and king of the hill offered isn't stored.** Deal three more passes the first three in the link. King of the hill runs on the client and saves only the winner, so a reload starts it over.
- **`finale_rounds` has one row per round started.** Round 1 is the trapdoor. Rounds 2 to 4 are the knife deals. The first click starts a round for everyone.
- **`finalists` is saved once, when round 1 starts.** It holds the lineup and each game's position, which is the order they come up in round 1, so late votes can't change a finale that's running. Until then the lineup is computed live. Each game has one row, however many people sent it. Who sent it comes from `champions`.
- **`champions` is frozen once round 1 starts.** Whoever has a row by then is playing, including anyone who said "I'm easy". Anyone later just watches.
- **`finale_moves` has one row per person per round.** In round 1 it's the game they saved, and it can't change. In a knife round it's their latest pick.
- **Finale results aren't stored.** Countdowns, falls, the cut rope and the winner are all worked out from these three tables and the time now.
- **Rolls aren't stored.** The server sends the top six with their next courses, and the client does the random part. A reload loses the roll. Only **We're playing this** saves a game, as the session's chosen game.
- **`rejected` is only for re-rolling a finale or king of the hill winner.** Save one row the first time each person does it. Compare it with the chosen game to see what we got wrong. Fit never reads it.
- **Next courses aren't stored.** They're computed for the winner and each of the top six, from the finale and the fit list.

**Running the finale.** A pure function in `core` takes the lineup, the rounds started, the moves so far and the time now. It replays them and returns what everyone should see.

- Each phone refreshes about once a second during the finale and shows the result.
- **The server's clock decides** whether a move was in time. Save finale times in milliseconds, since `CURRENT_TIMESTAMP` only has whole seconds.

**Starting a round**

- **The first click wins.** There's one row per session and round, so a second click can't add another. That phone just shows the round already running.
- **Round 1 saves its row and the lineup in one transaction,** so two people opening the trapdoor can't mix two lineups.
- **The button sends the round it's starting.** Otherwise a slow second tap on Deal could start the next deal.
- **A knife round only starts if the last round is over and more than one game is left.** The server replays the finale to check. There's no round 5: a tie after round 4 goes to contenders.

**Round 1: the trapdoor**

- **If two people save the same game at once,** the first one counts and the other keeps their save. A unique index on session and game, for round 1 only, enforces this.
- A save on a game that only you sent, or on a game that isn't on the trapdoor, is refused.

**Rounds 2 to 4: the knife**

- **The server picks a random knife holder when the round starts** and saves them on the round. A move by that person is the knife. Every other move is a rope.
- **The last rope tied on is the one cut** when the knife's game has several.
- **Your latest pick before time runs out counts.**
- **Keep the secret on the server.** Until the reveal, a phone only gets its own rope or knife, its own pick, and who has picked. After it, phones get rope counts and the cut, plus whether the cut rope was yours. The knife holder's name is never sent.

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

- **The newest session is the current one,** for 3 hours after it starts. Older ones are kept but nobody sees them.
- **Opening the app never starts a session.** `/` reads the current one and sends you to the right round, or to `/new` if there is none.
- "We're playing this" records the chosen game but doesn't end the session. Starting a new one replaces it.
- **A session's setup never changes.** Different players or time means a new session with no votes, so votes always match the pool they were made in.
- A session with one voter after Hunch goes to king of the hill. Otherwise it goes to Champion.
- Someone starts the finale by hand. That time is saved with round 1.

**Starting together**

- **The first Start wins.** `/new` sends the session that was current when it opened. If another one has started since, Start joins that one, and the setup on this phone is dropped.
- The check and the insert are one SQL statement, so two people can't both pass it.
- `/new` doesn't poll. Someone waiting there taps Start or Join to get in.
- **Join only links to `/`,** so it can't start a session by accident.

**When someone starts over**

- `hooks.server.ts` reads the current session once per request, into `locals.session`. Routes use that instead of asking the database again.
- A cookie holds the session this browser last loaded a page for. If a newer one has started, the hook drops whatever the old page sends and goes to `/`. Otherwise that vote would land in the new session.
- `/new`, `/games` and `/api` skip that check.
- The cookie is per browser, so an old tab next to a new one can still get a vote through.

## Algorithm

Pure functions in `core` pick cards, work out fit, deal each round, run the finale and choose next courses. The full algorithm, including time estimates, lives in [ALGORITHM.md](ALGORITHM.md).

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

- **Installing needs only the manifest and icons,** in `static/`. It opens at `/`.
- The manifest link has `crossorigin="use-credentials"`. Without it the browser sends no cookies, and Access answers with its login page.
- All icons are exported by hand from `static/icon.svg`. Its art stays in the center 80%, so Android can crop it.
- There's no service worker yet. When there is, it should cache the app shell only. Votes need a connection.
- Leaders and the winner page refresh when opened, and once each time the phone wakes or the app comes back. They don't poll.

**Main risk: Access with an installed app.** Not handled yet. When a login expires, background requests may be redirected to a login page and fail in confusing ways.

- Detect that case and reload the whole page so the person can sign in again.
- Check that the manifest, icons and any service worker load from behind Access. If icons come up blank, let their paths bypass Access.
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
- **Finale:** test the function with made-up moves and times, including two saves at once and a save that arrives late. For the knife round, cover a miss, a tie after round 4, and a deal where every game would fall. Check that two clicks start one round, and that the page data never names the knife holder.
- **App:** a few browser tests for the main flow, using the fake user.

## Open questions

- **What if someone joins late,** after the session has gone to king of the hill, or after the finale has started?
