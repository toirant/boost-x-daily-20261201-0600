// Boost make.fun's newest posts on X — entry validator.
//
// Reads POSTS.json (the list of nero's own X posts for this bounty) and
// DRAFTS.json (the texts he will post, one per pool post) from the
// repository root, checks them against this bounty's rules, then copies
// POSTS.json byte-for-byte into the output directory and writes a
// deterministic validation.json next to it.
//
// Node 22, standard library only. No network, no wall clock, no
// environment secrets. The output directory is created if missing and
// never deleted: the grader mounts it and runs as an unprivileged user,
// so removing it would fail the run.
//
// Exit code 0 when every check passes, 1 otherwise. With the placeholder
// POSTS.json the posts-placeholder check fails on purpose: the real post
// URLs replace the placeholders after nero posts from @toirant.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// --- This bounty's fixed facts (fetched live at build time) -----------------
const BOUNTY_SLUG = "boost-x-daily-20261201-0600";
const ACCOUNT = "toirant"; // the one public X account every post comes from
const FLOOR_ID = "2127044154693984262"; // pool: @makefunai posts at/above this id
const PLAY_CODE = "makefun-lake-rooster-ruby"; // code 0 of 4, fetched live
const MAX_POSTS = 4;
const MAX_CHARS = 280;

// --- Locations ---------------------------------------------------------------
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? ".";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

// --- Small helpers -----------------------------------------------------------
type Check = { name: string; pass: boolean; detail: string };

function fail(checks: Check[], name: string, detail: string): void {
  checks.push({ name, pass: false, detail });
}

function ok(checks: Check[], name: string, detail: string): void {
  checks.push({ name, pass: true, detail });
}

function readJson<T>(path: string): T | null {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return null;
  }
}

// An X status address as X shows it: x.com or twitter.com, optional www. or
// mobile. prefix, /status/<digits> or /i/web/status/<digits>. A query or
// fragment after it is ignored. Returns the handle and the id digits.
function parseStatusUrl(url: string): { handle: string; id: string } | null {
  const m = /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/(?:i\/web\/)?status\/(\d+)(?:[?#].*)?$/.exec(
    url.trim(),
  );
  if (!m) return null;
  return { handle: m[1], id: m[2] };
}

// Compare two X ids numerically (they are snowflakes: longer wins, then
// lexicographic). Returns true when a is at or above b.
function idAtOrAbove(a: string, b: string): boolean {
  if (a.length !== b.length) return a.length > b.length;
  return a >= b;
}

function carriesMakeFun(text: string): boolean {
  if (/(^|[^A-Za-z0-9_.])make\.fun([^A-Za-z0-9_.]|$)/i.test(text)) return true;
  if (/@makefunai(?![A-Za-z0-9_])/i.test(text)) return true;
  return false;
}

// --- Main --------------------------------------------------------------------
function main(): number {
  const checks: Check[] = [];

  // POSTS.json ---------------------------------------------------------------
  const postsPath = join(BOT_DIR, "POSTS.json");
  const postsDoc = readJson<{ posts?: unknown }>(postsPath);
  if (postsDoc === null) {
    fail(checks, "posts-file-readable", "POSTS.json is missing or not valid JSON");
  } else if (!Array.isArray(postsDoc.posts)) {
    fail(checks, "posts-list-shape", 'POSTS.json must be {"posts": [...]}');
  } else {
    const posts = postsDoc.posts;
    ok(checks, "posts-file-readable", "POSTS.json parsed");
    ok(checks, "posts-list-shape", `posts is a list of ${posts.length}`);

    if (posts.length < 1 || posts.length > MAX_POSTS) {
      fail(checks, "posts-count", `expected 1-${MAX_POSTS} posts, got ${posts.length}`);
    } else {
      ok(checks, "posts-count", `${posts.length} post(s)`);
    }

    const parsed: { handle: string; id: string }[] = [];
    let shapeBad = false;
    for (const item of posts) {
      if (typeof item !== "string") {
        shapeBad = true;
        continue;
      }
      const p = parseStatusUrl(item);
      if (!p) shapeBad = true;
      else parsed.push(p);
    }
    if (shapeBad) {
      fail(checks, "posts-url-shape", "every post must be an x.com/<handle>/status/<id> URL");
    } else {
      ok(checks, "posts-url-shape", "every post URL parses as an X status address");
    }

    if (parsed.length > 0 && parsed.every((p) => p.handle.toLowerCase() === ACCOUNT)) {
      ok(checks, "posts-one-account", `all posts are by @${ACCOUNT}`);
    } else if (parsed.length > 0) {
      fail(checks, "posts-one-account", `all posts must be by @${ACCOUNT}`);
    }

    if (parsed.some((p) => p.id === "0")) {
      fail(
        checks,
        "posts-placeholder",
        "POSTS.json still holds placeholder addresses (status/0); replace them with the real post URLs after posting",
      );
    } else if (parsed.length > 0) {
      ok(checks, "posts-placeholder", "no placeholder addresses");
    }

    const ids = parsed.map((p) => p.id);
    if (new Set(ids).size === ids.length) {
      ok(checks, "posts-distinct", "no post listed twice");
    } else {
      fail(checks, "posts-distinct", "the same post is listed more than once");
    }
  }

  // DRAFTS.json ---------------------------------------------------------------
  const draftsPath = join(BOT_DIR, "DRAFTS.json");
  const draftsDoc = readJson<{ drafts?: unknown; play_code?: unknown }>(draftsPath);
  if (draftsDoc === null) {
    fail(checks, "drafts-file-readable", "DRAFTS.json is missing or not valid JSON");
  } else if (!Array.isArray(draftsDoc.drafts)) {
    fail(checks, "drafts-list-shape", 'DRAFTS.json must hold a "drafts" list');
  } else {
    const drafts = draftsDoc.drafts as Record<string, unknown>[];
    ok(checks, "drafts-file-readable", "DRAFTS.json parsed");
    ok(checks, "drafts-list-shape", `drafts is a list of ${drafts.length}`);

    if (drafts.length < 1 || drafts.length > MAX_POSTS) {
      fail(checks, "drafts-count", `expected 1-${MAX_POSTS} drafts, got ${drafts.length}`);
    } else {
      ok(checks, "drafts-count", `${drafts.length} draft(s)`);
    }

    let tooLong = false;
    let noMention = false;
    let noCode = false;
    let badAccount = false;
    let missingTargetText = false;
    const targets: string[] = [];
    let badTarget = false;
    if (draftsDoc.account !== ACCOUNT) {
      badAccount = true;
    }
    for (const d of drafts) {
      const text = typeof d.text === "string" ? d.text : "";
      if (text.length === 0 || text.length > MAX_CHARS) tooLong = true;
      if (!carriesMakeFun(text)) noMention = true;
      if (!text.includes(PLAY_CODE)) noCode = true;
      if (typeof d.account === "string" && d.account.toLowerCase() !== ACCOUNT) badAccount = true;
      if (typeof d.target_text !== "string" || d.target_text.trim().length === 0) {
        missingTargetText = true;
      }
      const target = typeof d.target_id === "string" ? d.target_id : "";
      if (!/^\d+$/.test(target) || !idAtOrAbove(target, FLOOR_ID)) badTarget = true;
      targets.push(target);
    }
    if (badAccount) {
      fail(checks, "drafts-account", `every draft must be posted from @${ACCOUNT}`);
    } else {
      ok(checks, "drafts-account", `drafts are for @${ACCOUNT}`);
    }
    if (missingTargetText) {
      fail(checks, "drafts-target-texts", "every draft must record the pool post's own text it answers");
    } else {
      ok(checks, "drafts-target-texts", "every draft records the pool post it answers");
    }
    if (tooLong) {
      fail(checks, "drafts-length", "every draft must be 1-280 characters");
    } else {
      ok(checks, "drafts-length", "every draft is within 280 characters");
    }
    if (noMention) {
      fail(checks, "drafts-mention", "every draft must carry make.fun or @makefunai in its own words");
    } else {
      ok(checks, "drafts-mention", "every draft names make.fun or @makefunai");
    }
    if (noCode) {
      fail(checks, "drafts-play-code", `every draft must carry the play code ${PLAY_CODE}`);
    } else {
      ok(checks, "drafts-play-code", `every draft carries ${PLAY_CODE}`);
    }
    if (badTarget) {
      fail(checks, "drafts-targets-in-pool", `every draft must answer a pool post at or above ${FLOOR_ID}`);
    } else {
      ok(checks, "drafts-targets-in-pool", "every draft answers a pool post");
    }
    if (new Set(targets).size === targets.length) {
      ok(checks, "drafts-targets-distinct", "each draft answers a different pool post");
    } else {
      fail(checks, "drafts-targets-distinct", "two drafts answer the same pool post");
    }
  }

  // --- Output: copy POSTS.json, write the validation report -----------------
  mkdirSync(OUT_DIR, { recursive: true });
  if (existsSync(postsPath)) {
    copyFileSync(postsPath, join(OUT_DIR, "POSTS.json"));
  }
  const passed = checks.filter((c) => c.pass).length;
  const report = {
    bounty: BOUNTY_SLUG,
    checks,
    passed,
    total: checks.length,
    all_pass: passed === checks.length,
  };
  writeFileSync(join(OUT_DIR, "validation.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

  for (const c of checks) {
    console.log(`${c.pass ? "PASS" : "FAIL"} ${c.name}: ${c.detail}`);
  }
  console.log(`\n${passed}/${checks.length} checks passed.`);
  return passed === checks.length ? 0 : 1;
}

process.exit(main());
