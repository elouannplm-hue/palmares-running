import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyRaceCategory,
  computeCareerStats,
  computeNegativeSplitFromSplits,
  formatDelta,
  formatPace,
  formatTime,
  normalizeSplitsToTen,
  parseTimeInput,
  type RaceDTO,
} from "./running";

test("classifyRaceCategory classifies standard road and trail distances", () => {
  assert.equal(classifyRaceCategory(5.0, 20), "5K");
  assert.equal(classifyRaceCategory(10.05, 45), "10K");
  assert.equal(classifyRaceCategory(21.1, 110), "HALF");
  assert.equal(classifyRaceCategory(42.2, 160), "MARATHON");
  assert.equal(classifyRaceCategory(23.4, 1680), "TRAIL");
  assert.equal(classifyRaceCategory(10.0, 50, "TrailRun"), "TRAIL");
});

test("parseTimeInput and formatTime handle MM:SS and HH:MM:SS", () => {
  assert.equal(parseTimeInput("37:48"), 2268);
  assert.equal(parseTimeInput("2:58:34"), 10714);
  assert.equal(parseTimeInput("invalid"), null);
  assert.equal(formatTime(2268), "37:48");
  assert.equal(formatTime(10714), "2:58:34");
  assert.equal(formatPace(253), "4'13\"");
  assert.equal(formatDelta(-92), "-1m 32s");
});

test("computeNegativeSplitFromSplits detects negative and positive splits", () => {
  // 2nd half faster -> positive return value (seconds gained)
  assert.equal(computeNegativeSplitFromSplits([250, 250, 240, 240]), 20);
  // 2nd half slower -> negative return value
  assert.equal(computeNegativeSplitFromSplits([240, 240, 255, 255]), -30);
});

test("normalizeSplitsToTen always outputs 10 values", () => {
  const out = normalizeSplitsToTen([240, 238, 236, 234, 230], 235);
  assert.equal(out.length, 10);
  assert.equal(out[0], 240);
  assert.equal(out[9], 230);
});

test("computeCareerStats computes active and historical PRs accurately", () => {
  const mk = (id: string, date: string, timeSec: number): RaceDTO => ({
    id,
    name: `10K ${id}`,
    city: "Lyon",
    country: "FR",
    date,
    category: "10K",
    distanceKm: 10,
    timeSec,
    elevationM: 25,
    avgHr: 175,
    maxHr: 190,
    rank: 100,
    finishers: 1000,
    bib: "100",
    weather: null,
    shoes: null,
    notes: null,
    negativeSplitSec: 12,
    splits: [240, 239, 238, 237, 236],
    source: "STRAVA",
    stravaActivityId: null,
  });

  const stats = computeCareerStats([
    mk("r1", "2020-03-01", 2600),
    mk("r2", "2022-03-01", 2400),
    mk("r3", "2023-03-01", 2450), // slower than r2, not a PR
    mk("r4", "2025-03-01", 2280),
  ]);

  assert.equal(stats.currentPR["10K"]?.id, "r4");
  assert.equal(stats.activePRIds.has("r4"), true);
  assert.equal(stats.activePRIds.has("r2"), false);
  assert.equal(stats.historicalPRIds.has("r1"), true);
  assert.equal(stats.historicalPRIds.has("r2"), true);
  assert.equal(stats.historicalPRIds.has("r3"), false);
  assert.equal(stats.historicalPRIds.has("r4"), true);
  assert.equal(stats.totalRaces, 4);
  assert.equal(stats.totalKm, 40);
});
