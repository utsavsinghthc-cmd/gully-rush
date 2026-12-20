// Run in the VS Code terminal with node publish.cjs
const { execFileSync } = require("node:child_process");
const { existsSync } = require("node:fs");
process.chdir(__dirname);
function run(tool, args, quiet = false) {
  return execFileSync(tool, args, {
    encoding: "utf8",
    stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit",
  })?.trim();
}
const gh = (...args) => run("gh", args);
const git = (...args) => run("git", args);
const owner = "utsavsinghthc-cmd",
  repo = owner + "/gully-rush",
  url = "https://github.com/" + repo + ".git";
function fail(msg) {
  console.error(msg);
  process.exit(1);
}
try {
  run("gh", ["--version"], true);
} catch {
  fail(
    "Install GitHub CLI with winget install --id GitHub.cli -e and restart VS Code.",
  );
}
try {
  run("gh", ["auth", "status"], true);
} catch {
  gh("auth", "login", "--web", "--git-protocol", "https");
}
const me = run("gh", ["api", "user", "--jq", ".login"], true);
if (me.toLowerCase() !== owner)
  fail("Switch GitHub CLI to " + owner + " before publishing.");
if (!existsSync(".git")) git("init", "-b", "main");
if (run("git", ["branch", "--show-current"], true) !== "main")
  fail("Open the extracted game folder on main.");
if (!run("git", ["remote"], true).split("\n").includes("origin")) {
  const info = JSON.parse(run("gh", ["api", "repos/" + repo], true));
  if (info.full_name !== repo || !info.permissions?.push)
    fail("Check repository write access.");
  if (info.default_branch !== "main")
    fail("Review the repository default branch before publishing.");
  git("remote", "add", "origin", url);
}
if (run("git", ["remote", "get-url", "origin"], true) !== url)
  fail("Unexpected remote. No files pushed.");
if (!existsSync(".nojekyll")) require("node:fs").writeFileSync(".nojekyll", "");
const files = [
  "index.html",
  "game.js",
  "voices.js",
  "style.css",
  "scene.js",
  "arena.js",
  "rooms.js",
  "club.js",
  "combos.js",
  "art.js",
  "peer.js",
  "relay.cjs",
  "ws.cjs",
  "WS-LICENSE.txt",
  "Start-LAN.cmd",
  "test.cjs",
  "package.json",
  "PEER-LICENSE.txt",
  "anton.woff2",
  "three.js",
  "FONT-LICENSE.txt",
  "THREE-LICENSE.txt",
  "README.md",
  "publish.cjs",
  "Publish-Windows.cmd",
  ".nojekyll",
];
git("add", "--", ...files);
const staged = run("git", ["diff", "--cached", "--name-only"], true);
if (staged) {
  if (staged.split("\n").some((f) => !files.includes(f)))
    fail("Other files are staged. Use a clean extracted folder.");
  git(
    "-c",
    "user.name=Utsav Singh",
    "-c",
    "user.email=258469451+utsavsinghthc-cmd@users.noreply.github.com",
    "commit",
    "-m",
    "Publish Gully Rush",
  );
}
git(
  "-c",
  "credential.helper=",
  "-c",
  "credential.helper=!gh auth git-credential",
  "push",
  "-u",
  "origin",
  "main",
);
const api = "repos/" + repo + "/pages";
try {
  const pages = JSON.parse(run("gh", ["api", api], true));
  if (pages.source?.branch !== "main" || pages.source?.path !== "/")
    fail(
      "Pushed to main. Review the existing Pages source in repository settings.",
    );
} catch {
  try {
    gh(
      "api",
      "--method",
      "POST",
      api,
      "-f",
      "source[branch]=main",
      "-f",
      "source[path]=/",
    );
  } catch {
    fail(
      "Push complete. Select main and / (root) in https://github.com/" +
        repo +
        "/settings/pages",
    );
  }
}
const site = "https://" + owner + ".github.io/gully-rush/";
async function verify() {
  for (let i = 0; i < 24; i++) {
    try {
      const res = await fetch(site + "?check=" + Date.now(), {
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok && (await res.text()).includes("VOL. 12")) {
        console.log("Gully Rush v12 is live at " + site);
        return;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  fail(
    "Push completed. Deployment unverified. Check https://github.com/" +
      repo +
      "/actions",
  );
}
console.log("Waiting for GitHub Pages...");
verify();
