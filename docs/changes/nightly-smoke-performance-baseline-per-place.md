# Nightly smoke – a performance baseline for each place it runs in

## What and why
With #234 the full regression on GitHub (run 53082441604) passed 50 scenarios, `--fishing` included, and stopped in `--performance`: "start ×1: 40.8 FPS is more than 20 % below the baseline 52.4 FPS". The baseline was measured on 12 Nov 2026 (0.96.0) on Canvas in the development sandbox; the runner is another machine, so the comparison never meant anything there.

## Files and systems
`scripts/performance-smoke.mjs`, `scripts/performance-baseline.json`. No game code.

## Implementation decisions
- The baseline file keeps `scenarios` (Canvas in the sandbox, unchanged) and gains `environments`, keyed `<github|local>-<renderer>`. `github-canvas` holds the runner's own numbers from run 53082441604 (40.8 / 16.4 / 29.9 / 27.8 FPS). The scenario compares with the baseline of the place it runs in, still with the 20 % limit; `PERF_WRITE_BASELINE=1` writes that place's entry.
- A place without a baseline is measured and reported, not compared. That is `local-webgl`: the game starts on WebGL since 0.138.5, software WebGL in the sandbox gives 5–7 FPS, and the scenario failed there every time.
- Rejected: raising the tolerance, or overwriting the sandbox numbers. The 20 % rule and the first baseline stay as they were.

## Save/Load impact
None.

## Testing
- Here, WebGL: "measured; no FPS baseline for local-webgl". Here, Canvas with `GITHUB_ACTIONS=true` (temporary `?renderer=canvas`): compared with `github-canvas` and failed as it should on this slower machine.
- Same machine, Canvas, one run each: 0.96.0 55.7 / 23.6 / 18 / 32.7 FPS; 0.151.6 48.2 / 16.3 / 22.3 / 31.3 FPS (start, village ×1, village ×3, night).
- `npm test` 1547 / 1547. The full regression was started on GitHub for this branch; see the PR.

## Notes for the next agent
- The game did get slower in two places since 0.96.0 on Canvas (plan item `m-vykon-prekresleni-sezony`): the `render` group at the start went from 1.1 to 10.2 ms a frame, and in the village right after the fast-forward `terrain` takes 31 ms a frame on average (61 ms p95) while the ground is repainted for the season change. The GitHub baseline was taken after that, so it does not guard against it.
- `github-canvas` comes from one run and shared runners are noisy (here village ×3 gave 22.3 and 16.9 FPS in two runs). If the nightly fails inside that noise, write the baseline again on the runner rather than loosening the limit.
- WebGL, which players get, is measured nowhere: the runner's Chromium has no WebGL and the sandbox renders it in software.
