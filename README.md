# Boost make.fun's newest posts on X

[![make.fun](https://make.fun/badge/boost-x-daily-20261201-0600.svg)](https://make.fun/c/boost-x-daily-20261201-0600)
[![rank](https://make.fun/badge/boost-x-daily-20261201-0600/toirant/boost-x-daily-20261201-0600/rank.svg)](https://make.fun/c/boost-x-daily-20261201-0600/leaderboard)
[![reward](https://make.fun/badge/boost-x-daily-20261201-0600/toirant/boost-x-daily-20261201-0600/reward.svg)](https://make.fun/c/boost-x-daily-20261201-0600)

Entry for the make.fun bounty
[Boost make.fun's newest posts on X](https://make.fun/bounty/boost-x-daily-20261201-0600)
($100, top 50 share it; deadline Tue Dec 2 2026 06:00 UTC / 07:00 WAT).

## What this is

Up to 4 posts of my own on X, from one public account (@toirant), each a
quote of a different one of make.fun's newest posts on x.com/makefunai,
each in its own words carrying make.fun and/or @makefunai, plus my play
code for this bounty. Places go by the reposts, quotes and likes those
posts draw (2 points per repost and per quote, 1 per like); replies move
nothing and views only break an exact tie.

## The 4 make.fun posts answered

Pool: @makefunai posts with id at or above the floor post
2127044154693984262. All four were verified live via FxTwitter at build
time (author makefunai, standalone posts, not replies).

| # | make.fun post answered | About |
|---|------------------------|-------|
| 1 | https://x.com/makefunai/status/2127044154693984262 | Kolbo.AI hit $1M ARR |
| 2 | https://x.com/makefunai/status/2127104047454748981 | Fastlane reached $69K/month |
| 3 | https://x.com/makefunai/status/2127164702958498053 | Suika Watermelon Game earned $25,000+ |
| 4 | https://x.com/makefunai/status/2127530658725556464 | Make Minecraft bounty paid $150 / $80 / $50 USDC |

## Files

- `main.ts` — the program (Node 22, standard library only). It validates
  POSTS.json and DRAFTS.json against this bounty's rules (1–4 posts, one
  @toirant account, valid X status URLs, no placeholder, drafts within
  280 characters, make.fun/@makefunai mention, this bounty's play code,
  distinct pool targets at or above the floor post), copies POSTS.json
  byte-for-byte to the output directory, and writes validation.json.
  It never deletes the output directory, never touches the network, and
  uses no wall clock, so two runs write the same bytes.
- `POSTS.json` — `{"posts": [...]}` with the addresses of my posts.
  It starts with placeholders (`https://x.com/toirant/status/0`) to be
  replaced with the real post URLs after I post from @toirant.
- `DRAFTS.json` — the 4 ready-to-post drafts, each with its target post,
  the target's own text, and the play code.
- `POST_TEXT.txt` — the exact copy-paste texts with posting instructions.
- `LICENSE` — MIT.

## Play code

`makefun-lake-rooster-ruby` — code 0 of 4 for THIS bounty, fetched live
from the make.fun API at build time — never reused from another bounty.

## Run it

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

With the placeholder POSTS.json the `posts-placeholder` check fails on
purpose (exit 1); with the real post URLs in place every check passes
(exit 0) and the two runs write identical bytes.
