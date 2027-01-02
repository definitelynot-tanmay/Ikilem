# Ikilem roadmap

Work is done one item at a time: an issue, a branch with small focused commits, a pull request, green CI, then a merge commit. Every change keeps all tests passing, and saved simulations replay unchanged (the legacy and pinned fixtures guard this; outcome changes need a version bump).

## Done
- [x] CI: typecheck, tests and build on every push and PR (#1)
- [x] Determinism guard for engine code; exact `powInt`/`expExact`/`tanhExact` (#2)
- [x] Cross-engine replay check: Node vs Chromium, Firefox and WebKit (#3)
- [x] Stricter event library validation; fixed a skip-marker collision (#4)
- [x] Golden replay fixtures for every library version v1–v5 (#11)
- [x] Property-based tests for state invariants over random characters and decisions (#13)
- [x] Limit clusters of major negative events within a decade, with a tail test; library v6 (#15)
- [x] End-to-end test: skipping a sensitive event from the timeline, desktop and mobile (#17)
- [x] Lock the character once lives start advancing; editing forks a new simulation (M3) (#19)
- [x] Revising a decision discards later decisions in that life (M6) (#21)
- [x] Publish the seed variety report as a CI artifact (#23)
- [x] Recurring dilemmas keyed by age, so an archetype can return with new circumstances (M2): mechanism and six archetypes, library v7 (#25)
- [x] Keyboard and screen-reader support for the cause-and-effect graph (#27)
- [x] Cause-and-effect graph reads top to bottom on narrow screens (#29)
- [x] Ten more archetypes return later in life, library v8; lives under way keep their library after an update (#31)
- [x] Faster pace of decisions, about 17 a life, library v9 (#33)
- [x] Five new event archetypes with scenarios: later life, library v10 (#35)
- [x] Five new event archetypes with scenarios: early adulthood, library v11 (#36)
- [x] Five new event archetypes with scenarios: work and money, library v12 (#39)
- [x] A second telling for every archetype that had only one wording, library v13 (#41)
- [x] The landing gallery and three.js load on demand (#43)
- [x] Stepping a year simulates only that year; decisions resume from their age (#45)
- [x] The landing page shows without the simulation, which loads in the background (#46)
- [x] End-to-end check of a whole life, from character to retrospective, on desktop and mobile (#49)
- [x] A page whose code fails to load explains itself and offers a retry (#55)
- [x] End-to-end check of revising a decision, saving, and replaying exactly (#57)
- [x] A report of archetypes no life reaches (`npm run reach`), and the unreachable ones fixed, library v14 (#59)
- [x] Timeline controls are at least 44 px high on touch screens (#61)
- [x] End-to-end scripts run side by side, in about half the time (#63)
- [x] Small links on the profile and retrospective pages answer taps within 44 px (#65)
- [x] A second sabbatical, divorce terms and a partner's criminal links each reach over 1% of varied lives (#67)
- [x] README: current screenshots (`npm run screenshots`), a tour and how replays work (#71)

## Next

Features
- [ ] Save a simulation to a file and open it again: saved lives exist only in one browser and go when its data is cleared

Quality
- [ ] Check every page for accessibility faults automatically, in the end-to-end checks
- [ ] Ask about more marriages before they end: over half of divorces still happen without a question

Docs
- [ ] Bring the testing chapter of ARCHITECTURE.md up to date: it describes one of the five end-to-end checks and library versions up to 6
