/* Tests for the agents inside Quantum-Sentinel. Run: node tests/test_agents.js */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const K = require("../js/knowledge.js");
const A = require("../js/agents.js");

const USES = Object.keys(K.USES), SEC = Object.keys(K.SECRECY), CON = Object.keys(K.CONTROL), UPD = Object.keys(K.UPDATE), RANK = { low: 0, routine: 1, early: 2, first: 3 };
const one = (use, secrecy, control, update) => A.assess([{ name: "x", use, secrecy, control, update }]).items[0];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Knowledge file: every kind of use is complete, and the official dates are the published ones.
USES.forEach((u) => { const x = K.USES[u]; assert.ok(x.label && x.why.length > 30 && x.fix.length > 20 && ["public", "shared"].includes(x.lock), u); if (x.lock === "shared") assert.strictEqual(x.harvest, false, u); });
assert.deepStrictEqual(K.MILESTONES.map((m) => m.year), [2028, 2031, 2035]);
assert.strictEqual(K.SUPPLIER_QUESTIONS.length, 6);
Object.values(K.EXAMPLES).forEach((list) => list.forEach((x) => assert.ok(K.USES[x.use] && K.SECRECY[x.secrecy] && K.CONTROL[x.control] && K.UPDATE[x.update] && x.name, JSON.stringify(x))));
Object.keys(K.EXAMPLES).forEach((n) => assert.ok(/made-up/.test(n), n));

// The four results, one case each.
assert.strictEqual(one("stored", "long", "us", "yes").level, "low");
assert.strictEqual(one("passwords", "unknown", "unknown", "unknown").level, "low");
assert.strictEqual(one("payments", "short", "supplier", "yes").level, "routine");
assert.strictEqual(one("web", "medium", "supplier", "yes").level, "early");
assert.strictEqual(one("email", "long", "supplier", "yes").level, "first");
// The three fixed rules.
assert.strictEqual(one("devices", "short", "supplier", "no").level, "early");
assert.strictEqual(one("web", "short", "unknown", "yes").level, "early");
assert.strictEqual(one("signing", "long", "us", "yes").level, "first");
assert.ok(one("devices", "long", "unknown", "no").rules.length === 3);
// Actions follow who looks after it and whether it can be updated.
assert.ok(/replace/i.test(one("devices", "short", "supplier", "no").action));
assert.ok(/Ask the supplier/.test(one("web", "medium", "supplier", "yes").action));
assert.ok(/Find out/.test(one("web", "medium", "unknown", "yes").action));
assert.ok(/quote/.test(one("bespoke", "medium", "us", "hard").action));

// Properties, checked on every combination of answers (11 x 4 x 3 x 4 = 528).
let combos = 0;
USES.forEach((use) => SEC.forEach((secrecy) => CON.forEach((control) => UPD.forEach((update) => {
  combos++;
  const x = one(use, secrecy, control, update), lock = K.USES[use].lock;
  // A shared-key lock is always "little affected"; a public-key lock never is.
  assert.strictEqual(x.level === "low", lock === "shared", `${use} ${secrecy}`);
  // The fixed rules can raise a result but never lower it.
  assert.ok(RANK[x.level] >= RANK[x.base], `${use} ${secrecy} ${control} ${update}`);
  if (lock === "public") {
    if (secrecy === "long") assert.strictEqual(x.level, "first");
    if (update === "no" || [secrecy, control, update].includes("unknown")) assert.ok(RANK[x.level] >= RANK.early);
    // Making the information last longer never lowers the priority.
    assert.ok(RANK[one(use, "long", control, update).level] >= RANK[x.level]);
    assert.ok(x.fixBy === 2031 || x.fixBy === 2035);
  } else assert.ok(x.fixBy === null && x.rules.length === 0);
  assert.ok(x.action.length > 20 && x.why.length > 20);
}))));
assert.strictEqual(combos, 528);

// Random lists: counts add up, the order is most urgent first, and every item that needs changing is in the plan once per step.
for (let n = 0; n < 300; n++) {
  const list = Array.from({ length: 1 + Math.floor(Math.random() * 12) }, (_, i) => ({ name: "Item " + i, use: pick(USES), secrecy: pick(SEC), control: pick(CON), update: pick(UPD) }));
  const r = A.assess(list), need = r.items.filter((x) => x.level !== "low");
  assert.strictEqual(r.counts.first + r.counts.early + r.counts.routine + r.counts.low, list.length);
  r.items.forEach((x, i) => { if (i) assert.ok(RANK[r.items[i - 1].level] >= RANK[x.level]); });
  assert.strictEqual(r.plan[0].items.length, need.length);
  assert.strictEqual(r.plan[1].items.length + r.plan[2].items.length, need.length);
  assert.strictEqual(r.plan[1].items.length, r.counts.first + r.counts.early);
  // Shuffling the list changes nothing about any item's result.
  const again = A.assess(list.slice().reverse());
  assert.deepStrictEqual(again.counts, r.counts);
}

// Awkward input: nothing, rubbish, too many items, long names and page code in a name.
assert.ok(A.assess([]).empty && A.assess(null).empty && A.assess("x").empty);
const odd = A.assess([null, 5, { name: "  <img src=x onerror=alert(1)>  ", use: "nonsense", secrecy: "forever", control: 3, update: undefined }, { use: "stored" }]);
assert.strictEqual(odd.items.length, 2);
assert.ok(odd.items.some((x) => x.use === "web" && x.level === "early") && odd.items.some((x) => /^Item \d$/.test(x.name)));
assert.strictEqual(A.assess(Array.from({ length: 100 }, () => ({ use: "web" }))).items.length, A.MAX_ITEMS);
assert.strictEqual(A.assess([{ name: "x".repeat(500), use: "web" }]).items[0].name.length, A.MAX_NAME);

// The three examples give the results described in the guide and the tour.
const gp = A.assess(K.EXAMPLES["GP practice (made-up)"]);
assert.deepStrictEqual(gp.counts, { first: 4, early: 2, routine: 1, low: 1 });
assert.strictEqual(gp.suppliers.length, 6);

// Wording: nothing promises safety, names a date for a quantum computer, or sells a product.
const words = JSON.stringify(K) + JSON.stringify(A.RULES) + fs.readFileSync(path.join(__dirname, "../js/app.js"), "utf8");
assert.ok(!/quantum[- ]safe|quantum[- ]proof|unbreakable|guarantee/i.test(words));
Object.values(K.PRIORITIES).forEach((p) => assert.ok(!/\b(safe|secure|certified|compliant)\b/i.test(p.label + p.says)));
assert.ok(/Nobody has built one that large yet/.test(words) && /Nobody knows when/.test(words));

// Privacy: the app's own code has no way to send data, and both pages carry the security policy.
fs.readdirSync(path.join(__dirname, "../js")).forEach((f) => assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/.test(fs.readFileSync(path.join(__dirname, "../js", f), "utf8")), f));
["index.html", "guide.html"].forEach((f) => assert.ok(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("Content-Security-Policy"), f));

// Both videos and their cover pictures are stored in the app.
const page = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const media = [...page.matchAll(/(?:<source src|poster)="([^"]+)"/g)].map((m) => m[1]);
assert.strictEqual(media.length, 4);
media.forEach((f) => assert.ok(fs.existsSync(path.join(__dirname, "..", f)), f));

// The version is the same everywhere it is written.
const v = /version: "([\d.]+)"/.exec(fs.readFileSync(path.join(__dirname, "../js/config.js"), "utf8"))[1];
assert.ok(fs.readFileSync(path.join(__dirname, "../CITATION.cff"), "utf8").includes("\nversion: " + v));
assert.ok(page.includes("v" + v));
assert.strictEqual(JSON.parse(fs.readFileSync(path.join(__dirname, "../.zenodo.json"), "utf8")).version, v);

console.log("All Quantum-Sentinel tests passed.");
