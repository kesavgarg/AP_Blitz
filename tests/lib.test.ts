import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, countdown, daysBetween, EXAMS, examFor, longDay, todayKey } from "../src/lib/exam-dates";
import { buildPlan, streakOf } from "../src/lib/study-plan";
import { scriptBlocks, isLabel, sayTime, spokenWords } from "../src/lib/script-time";
import { addWarning, readWarnings } from "../src/lib/warning-list";
import { byUnit, fullTitle, shortTitle, unitLabel, unitOf } from "../src/lib/script-order";
import { SUBJECTS } from "../src/lib/subjects";
import { isVertical, verticalCrop } from "../src/lib/vertical-video";
import { easternInput, parseEastern } from "../src/lib/eastern";

test("every AP Blitz class has an exam date, and ids are unique", () => {
  for (const subject of SUBJECTS) assert.ok(examFor(subject.slug), subject.slug);
  assert.equal(new Set(EXAMS.map((exam) => exam.id)).size, EXAMS.length);
});

test("exam days match the weekdays College Board prints", () => {
  assert.equal(longDay(examFor("ap-world-history")!.date), "Thursday, May 6");
  assert.equal(longDay(examFor("ap-psychology")!.date), "Friday, May 14");
  assert.equal(longDay(examFor("ap-human-geography")!.date), "Monday, May 3");
});

test("counting days ignores clocks and daylight saving", () => {
  assert.equal(daysBetween("2027-03-01", "2027-04-01"), 31);
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
  // 11:30 p.m. in Georgia is already tomorrow in UTC.
  assert.equal(todayKey(new Date("2027-01-02T04:30:00Z")), "2027-01-01");
  assert.equal(countdown(0), "Today");
  assert.equal(countdown(-1), "Done");
});

test("a plan covers every unit once in order and ends with practice", () => {
  for (const today of ["2026-09-01", "2026-12-30", "2027-03-15", "2027-04-12", "2027-04-28", "2027-05-05"]) {
    for (const [firstUnit, lastUnit] of [[1, 9], [4, 9], [9, 9], [1, 5]]) {
      const plan = buildPlan({ today, exam: "2027-05-06", firstUnit, lastUnit });
      const covered = [...new Set(plan.flatMap((week) => week.units))];
      assert.deepEqual(covered, Array.from({ length: lastUnit - firstUnit + 1 }, (_, i) => firstUnit + i), `${today} ${firstUnit}-${lastUnit}`);
      assert.ok(plan.every((week) => week.end < "2027-05-06" && (week.kind === "review") === !week.units.length));
      if (plan.length >= 3) assert.equal(plan.at(-1)!.kind, "review");
    }
  }
  assert.deepEqual(buildPlan({ today: "2027-05-06", exam: "2027-05-06", firstUnit: 1, lastUnit: 9 }), []);
});

test("streaks survive until the end of the next day", () => {
  assert.equal(streakOf(["2027-01-01", "2027-01-02", "2027-01-03"], "2027-01-03"), 3);
  assert.equal(streakOf(["2027-01-01", "2027-01-02"], "2027-01-03"), 2);
  assert.equal(streakOf(["2027-01-01"], "2027-01-03"), 0);
});

test("script timing skips stage directions", () => {
  assert.equal(isLabel("POINT 1:"), true);
  assert.equal(isLabel("Did you know this?"), false);
  assert.equal(spokenWords("HOOK:\nDon't skip this one\n\nPOINT 1\nTwo words"), 6);
  assert.equal(sayTime(80), "1 min 20 sec");
  assert.equal(sayTime(120), "2 min");
});

test("scripts and videos sort in teaching order", () => {
  const rows = [{ title: "x", apUnit: "6.10" }, { title: "x", apUnit: "6.2" }, { title: "5.6 Railroads", apUnit: null }];
  assert.deepEqual(rows.sort(byUnit).map(unitLabel), ["5.6", "6.2", "6.10"]);
  assert.deepEqual(unitOf({ title: "Memory", apUnit: "Unit 2" }), [2, 0]);
  assert.equal(shortTitle({ title: "AP World 5.6 Industrialization", apUnit: "5.6" }), "Industrialization");
});

test("a time typed in Georgia is stored as that moment, summer and winter", () => {
  assert.equal(parseEastern("2027-01-15T17:00")!.toISOString(), "2027-01-15T22:00:00.000Z");
  assert.equal(parseEastern("2027-07-15T17:00")!.toISOString(), "2027-07-15T21:00:00.000Z");
  assert.equal(easternInput(new Date("2027-01-15T22:00:00Z")), "2027-01-15T17:00");
  assert.equal(parseEastern("soon"), null);
});

test("script headings survive the line breaks browsers save", () => {
  const blocks = scriptBlocks("HOOK:\r\nDid you know?\r\n\r\nPOINT 1:\r\nFirst idea.\r\n\r\nJust a line");
  assert.deepEqual(blocks, [
    { label: "HOOK", text: "Did you know?" },
    { label: "POINT 1", text: "First idea." },
    { label: null, text: "Just a line" },
  ]);
});

test("a range of topics stays in its own unit", () => {
  assert.deepEqual(unitOf({ title: "Ap World 3.1-3.2", apUnit: "Unit 3 Topic 1-2" }), [3, 1]);
  assert.deepEqual(unitOf({ title: "Ap World 2.5-2.7", apUnit: "Unit 2 Topic 5-7" }), [2, 5]);
  assert.deepEqual(unitOf({ title: "AP World 4.4-4.5", apUnit: "4.4-4.5" }), [4, 4]);
  assert.deepEqual(unitOf({ title: "Ap World 3.3-3.4", apUnit: null }), [3, 3]);
  assert.deepEqual(unitOf({ title: "Unit 1.3 Neurons", apUnit: null }), [1, 3]);
  assert.equal(shortTitle({ title: "Ap World 3.1-3.2", apUnit: "Unit 3 Topic 1-2" }), "Ap World");
});

test("warnings stop at three and ignore an out of date page", () => {
  const w = (n: number) => ({ at: `2026-12-0${n}T12:00:00.000Z`, note: "" });
  assert.equal(addWarning([], 0, w(1))?.length, 1);
  assert.equal(addWarning([w(1)], 0, w(2)), null);
  assert.equal(addWarning([w(1), w(2), w(3)], 3, w(4)), null);
  assert.deepEqual(readWarnings({ warnings: [w(1), { at: "nope" }, null] }), [w(1)]);
  assert.deepEqual(readWarnings(null), []);
});

test("a script that covers several topics shows all of them", () => {
  const label = (apUnit: string | null, title = "Cells") => unitLabel({ title, apUnit });
  for (const typed of ["2.1-2.3", "2.1 - 2.3", "2.1–2.3", "2.1 to 2.3", "2.1-3", "2.1 - 3", "Unit 2.1-2.3", "Unit 2 Topic 1-3", "Unit 2 Topics 1-3", "2-1 - 2.3"])
    assert.equal(label(typed), "2.1-2.3", typed);
  assert.equal(label("2.1"), "2.1");
  assert.equal(label("Unit 2"), "Unit 2");
  assert.equal(label("6.9-6.12"), "6.9-6.12");
  assert.equal(label("2.3-2.1"), "2.3");
  assert.equal(label("4.4-5.2"), "4.4-5.2");
  assert.equal(label(null, "AP Bio 2.1-2.3 Cells"), "2.1-2.3");
  assert.equal(label("2.1", "AP Bio 2.1-2.3 Cells"), "2.1-2.3");
  assert.equal(label(null, "5.6 - 7 facts"), "5.6");
  const full = (title: string, apUnit: string | null = null) => fullTitle({ title, apUnit });
  assert.equal(full("AP Bio 2.1-2.3 Cells"), "2.1-2.3 Cells");
  assert.equal(full("Anvi And Aarya And Nikhil", "2.1-2.3"), "2.1-2.3 Anvi And Aarya And Nikhil");
  assert.equal(full("Unit 2 Topics 1-3: Cells"), "2.1-2.3 Cells");
  assert.equal(full("Ap World 3.1-3.2"), "3.1-3.2 Ap World");
  assert.equal(full("5.6 - 7 facts"), "5.6 7 facts");
  assert.equal(full("2.1-2.3"), "2.1-2.3");
  assert.equal(full("Unit 6 Topic 2 State Expansion"), "6.2 State Expansion");
  assert.equal(full("Unit 2 Supply"), "Unit 2 Supply");
  assert.deepEqual(["2.2", "2.1-2.3", "2.1"].map((apUnit) => ({ title: "x", apUnit })).sort(byUnit).map(unitLabel), ["2.1", "2.1-2.3", "2.2"]);
});

test("filming crops to 9:16 from the middle without stretching", () => {
  assert.deepEqual(verticalCrop(1920, 1080), { x: 656.25, y: 0, w: 607.5, h: 1080 });
  assert.deepEqual(verticalCrop(1080, 1920), { x: 0, y: 0, w: 1080, h: 1920 });
  for (const [w, h] of [[1280, 720], [640, 480], [720, 1600], [1000, 1000]]) {
    const crop = verticalCrop(w, h);
    assert.ok(isVertical(crop.w, crop.h) && crop.w <= w && crop.h <= h, `${w}x${h}`);
  }
  assert.equal(isVertical(1920, 1080), false);
  assert.equal(isVertical(0, 0), false);
});
