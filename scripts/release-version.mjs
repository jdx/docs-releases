// Works out the next version from the commits since the last tag, and writes it to
// package.json and CHANGELOG.md. `communique release start` runs this in a
// temporary checkout. If nothing calls for a release, it changes nothing, and
// then there is none.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SIZES = { feat: "minor", fix: "patch", perf: "patch", revert: "patch", security: "patch" };

/** The next version, or nothing if no commit calls for a release. */
export function nextVersion(last, commits) {
  const sizes = commits.map(({ subject, body = "" }) => {
    const [, type, breaking] = /^([a-z]+)(?:\([^)]*\))?(!)?: /.exec(subject) ?? [];
    return breaking || /^BREAKING[ -]CHANGE: /m.test(body) ? "major" : SIZES[type];
  });
  const [major, minor, patch] = last.split(".").map(Number);
  if (sizes.includes("major")) return `${major + 1}.0.0`;
  if (sizes.includes("minor")) return `${major}.${minor + 1}.0`;
  if (sizes.includes("patch")) return `${major}.${minor}.${patch + 1}`;
}

function main() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  const tag = git("describe", "--tags", "--match", "v[0-9]*.[0-9]*.[0-9]*", "--abbrev=0").trim();
  const commits = git("log", "-z", "--format=%s%n%b", `${tag}..HEAD`)
    .split("\0")
    .filter(Boolean)
    .map((message) => {
      const [subject, ...body] = message.split("\n");
      return { subject, body: body.join("\n") };
    });

  const version = nextVersion(tag.slice(1), commits);
  if (!version) return;

  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  pkg.version = version;
  writeFileSync("package.json", `${JSON.stringify(pkg, null, 2)}\n`);

  const notes = execFileSync(process.env.COMMUNIQUE || "communique", ["changelog", "write", version], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  writeFileSync(process.env.COMMUNIQUE_NOTES_FILE, notes);
  writeFileSync(process.env.COMMUNIQUE_VERSION_FILE, `${version}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
