# Challenge catalog / Wissensdatenbank (schema 1)

QuestRotation's original, unofficial challenge suggestions use concrete mechanics, named modes/maps/roles, a measurable outcome, a difficulty and an explicit prerequisite. A mechanic source documents the game feature, not an official challenge or a playtest certification. The 10 initial packs contain 200 suggestions; some requirements (especially early-access modes or unlocks) may vary, so a player can rate a quest as unsuitable or exchange it. Never invent a mechanic, require a DLC purchase, or use news titles as automatic playable challenges.

## Publishing new content

1. Research the exact game/edition, official docs or trusted community wiki; record the source and review date. For a new game use exact title aliases and Steam app ID only if verified. Each pack contains 5–60 individual, measurable suggestions, ideally 20–50. Use `anchor` for the named feature and `requirement` for content or mode availability. Avoid interchangeable genre wording.
2. Edit `challenges.json`. Increment its integer `revision` monotonically and set each reviewed quest's `revision` to the same value. Keep all existing reviewed packs intended to remain available in the full snapshot. Source URLs must be HTTPS; `source.kind` must be `mechanic`. Keep titles stable to preserve local ratings, unless materially changed.
3. Run `node V2/catalog/sync-bundled.cjs` to regenerate the bundled offline snapshot, then `node V2/tests/challenges.cjs` and `node V2/tests/engine.cjs`.
4. Commit to `develop/v2`. Existing 2.4 clients fetch only the fixed GitHub JSON during online startup, reconnect or manual catalog check; validated newer snapshots are cached locally. They never execute remote code. A full app build is not needed to distribute a new catalog revision. To avoid a new app prerelease, keep V2/VERSION unchanged on catalog-only updates (the workflow skips already published version tags).

Users do not enter their own tasks. Unknown games are saved but not inserted into new rotations until a matching profile is available. The original 38 remaining profiles are kept as legacy offline content, not stamped as reviewed. Research links are leads only; they need curation before admission. Feedback is local, not sent to a server; the backup contains ratings. This keeps project control with the maintainer.
