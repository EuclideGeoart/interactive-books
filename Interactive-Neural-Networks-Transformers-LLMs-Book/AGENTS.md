# Book IV source implementation lane

Read documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md. Explicit user instruction on 2026-10-21 overrides historical dossier wave/freeze gates. Exactly one Part at a time; max FOUR concurrent subagents globally with disjoint write ownership; integrator owns shared code, index and commits.

HARD RESOURCE HOLD: until the human confirms FluxGeo M4 AND M5 finished and authorizes Book IV validation, do not run tests, Python references/oracles/numerical programs, fixture generators, builds, typechecks, servers, browsers, installs, benchmarks, profiling or training. Author sources only. Lightweight source reading and Git checks/commits are allowed. Never call unexecuted checks passing. Do not push, merge, deploy or assign a source license. Books I–III are immutable.

Use exactly SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED for completed static reviews. IV-08 and IV-25 are source-protected after owner review; runtime acceptance and freeze remain deferred.

Human update 2026-10-21: up to FOUR concurrent subagents, lead-dispatched only. No nested spawning/resuming/delegation. Prefer a fresh agent with a compact explicit handoff before an older agent needs context compaction; close its predecessor before reassigning ownership. Completed-but-open agents count toward the cap. Report zero nested agents at handoff.
