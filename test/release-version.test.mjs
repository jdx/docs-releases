import assert from "node:assert/strict";
import test from "node:test";
import { nextVersion } from "../scripts/release-version.mjs";

const next = (last, ...subjects) => nextVersion(last, subjects.map((subject) => ({ subject })));

test("the biggest change decides the version, before 1.0.0 too", () => {
  assert.equal(next("0.1.4", "fix: a"), "0.1.5");
  assert.equal(next("0.1.4", "perf(data): a"), "0.1.5");
  assert.equal(next("0.1.4", "fix: a", "feat(vue): b", "docs: c"), "0.2.0");
  assert.equal(next("0.1.4", "feat: a", "refactor!: b"), "1.0.0");
  assert.equal(next("1.2.3", "fix(data)!: a"), "2.0.0");
  assert.equal(nextVersion("1.2.3", [{ subject: "chore: a", body: "b\n\nBREAKING CHANGE: c" }]), "2.0.0");
});

test("other types call for no release", () => {
  assert.equal(next("0.1.4"), undefined);
  assert.equal(next("0.1.4", "docs: feat: a", "chore(fix): b", "ci: c", "Merge branch 'x'"), undefined);
});
