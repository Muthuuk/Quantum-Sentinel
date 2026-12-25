/* agents.js - the agents inside Quantum-Sentinel. No screens here, so every function can be tested by itself.
 *
 *   inventoryAgent  tidies the list of things the organisation uses encryption for
 *   lockAgent       works out which kind of lock each one relies on, and whether it could be copied now and opened later
 *   ruleGuard       three fixed rules. They can raise a priority but never lower it
 *   plannerAgent    puts every item on the official 2028 / 2031 / 2035 timeline with one action each
 *   coordinator     (assess) runs them in order
 *
 * The app judges each item from the kind of use and the answers given. It does not look at or test any system, so a
 * result is a starting point for a conversation with a supplier, not a finding about a particular product.
 */
(function (global) {
  "use strict";
  const K = global.QSKnowledge || require("./knowledge.js");
  const MAX_ITEMS = 40, MAX_NAME = 80;
  const P = K.PRIORITIES;
  const pick = (table, value, fallback) => (Object.prototype.hasOwnProperty.call(table, value) ? value : fallback);

  const RULES = {
    harvest: "Fixed rule: a public-key lock on something that must stay private or trusted for more than 10 years is always \"Act first\", because it can be copied now and opened later, or forged later.",
    stuck: "Fixed rule: a public-key lock in something that cannot be updated is never below \"Plan early\", because replacing it takes years.",
    unknown: "Fixed rule: a \"Don't know\" answer about a public-key lock is never below \"Plan early\", because finding out is the first job.",
  };

  /* ---------- inventory agent ---------- */
  /** Returns a clean list: known values only, names trimmed, at most 40 items. Unknown values become "Don't know". */
  function inventoryAgent(items) {
    return (Array.isArray(items) ? items : []).slice(0, MAX_ITEMS).filter((x) => x && typeof x === "object").map((x, i) => ({
      name: String(x.name == null ? "" : x.name).replace(/\s+/g, " ").trim().slice(0, MAX_NAME) || `Item ${i + 1}`,
      use: pick(K.USES, x.use, "web"), secrecy: pick(K.SECRECY, x.secrecy, "unknown"), control: pick(K.CONTROL, x.control, "unknown"), update: pick(K.UPDATE, x.update, "unknown"),
    }));
  }

  /* ---------- lock agent ---------- */
  /** The priority an item would have from its kind of lock and how long the information must stay private. */
  function lockAgent(item) {
    const use = K.USES[item.use];
    if (use.lock === "shared") return "low";
    // Public-key lock. Where traffic can be copied today, how long it must stay private decides the urgency.
    if (item.secrecy === "long") return "first";
    if (item.secrecy === "medium") return "early";
    return "routine";
  }

  /* ---------- rule guard ---------- */
  /** Applies the three fixed rules. Returns the final priority and the rules that changed or confirmed it. */
  function ruleGuard(item, base) {
    const use = K.USES[item.use], rules = [];
    let level = base;
    const raise = (to, why) => { rules.push(why); if (P[to].rank > P[level].rank) level = to; };
    if (use.lock !== "public") return { level, rules };
    if (item.secrecy === "long") raise("first", RULES.harvest);
    if (item.update === "no") raise("early", RULES.stuck);
    if (item.secrecy === "unknown" || item.control === "unknown" || item.update === "unknown") raise("early", RULES.unknown);
    return { level, rules };
  }

  /** One action for one item, chosen from who looks after it and whether it can be updated. */
  function actionFor(item, level) {
    if (level === "low") return K.USES[item.use].fix;
    if (item.update === "no") return "Plan and budget to replace it. Until then, keep it away from the internet where you can.";
    if (item.control === "unknown" || item.update === "unknown" || item.secrecy === "unknown") return "Find out who looks after it, whether it can be updated, and how long its information must stay private.";
    if (item.control === "supplier") return "Ask the supplier for the date it will support post-quantum cryptography, and get the answer in writing.";
    if (item.update === "hard") return "Get a quote from a specialist for changing it, and put the cost in a future budget.";
    return "Apply the update when your software offers post-quantum cryptography, after testing it.";
  }

  /* ---------- planner agent ---------- */
  /** Puts assessed items on the three-step timeline. Every item that needs changing appears exactly once per step it belongs to. */
  function plannerAgent(assessed) {
    const need = assessed.filter((x) => x.level !== "low");
    const by = (year) => need.filter((x) => x.fixBy === year).sort((a, b) => P[b.level].rank - P[a.level].rank);
    return [
      { year: 2028, title: K.MILESTONES[0].title, text: K.MILESTONES[0].text, general: ["Keep this list up to date and name one person who owns it."].concat(K.NO_REGRET),
        items: need.slice().sort((a, b) => P[b.level].rank - P[a.level].rank).map((x) => ({ name: x.name, label: x.label, colour: x.colour, action: x.action })) },
      { year: 2031, title: K.MILESTONES[1].title, text: K.MILESTONES[1].text, general: ["Budget for the changes that need new equipment or specialist help."],
        items: by(2031).map((x) => ({ name: x.name, label: x.label, colour: x.colour, action: x.update === "no" ? "Replace it." : "Change it to post-quantum cryptography, or confirm in writing that the supplier has." })) },
      { year: 2035, title: K.MILESTONES[2].title, text: K.MILESTONES[2].text, general: ["Check that nothing on the list still relies on the old public-key locks."],
        items: by(2035).map((x) => ({ name: x.name, label: x.label, colour: x.colour, action: "Confirm that the supplier's updates have made the change." })) },
    ];
  }

  /* ---------- coordinator ---------- */
  function assess(rawItems) {
    const items = inventoryAgent(rawItems);
    const assessed = items.map((item) => {
      const use = K.USES[item.use], base = lockAgent(item), guard = ruleGuard(item, base), pr = P[guard.level];
      return Object.assign({}, item, { useLabel: use.label, lock: use.lock, lockLabel: use.lock === "public" ? "Public-key lock" : "Shared-key lock", harvest: use.lock === "public" && use.harvest,
        why: use.why, base, level: pr.level, label: pr.label, colour: pr.colour, fixBy: pr.fixBy, says: pr.says, rules: guard.rules, action: actionFor(item, guard.level) });
    }).sort((a, b) => P[b.level].rank - P[a.level].rank);
    const counts = { first: 0, early: 0, routine: 0, low: 0 };
    assessed.forEach((x) => counts[x.level]++);
    const suppliers = assessed.filter((x) => x.level !== "low" && x.control === "supplier").map((x) => x.name);
    const unknowns = assessed.filter((x) => x.secrecy === "unknown" || x.control === "unknown" || x.update === "unknown").map((x) => x.name);
    const trace = [
      ["Perceive", `Inventory agent: read ${items.length} item(s).`],
      ["Act", `Lock agent: ${assessed.filter((x) => x.lock === "public").length} rely on a public-key lock and ${assessed.filter((x) => x.lock === "shared").length} on a shared-key lock.`],
      ["Check", `Rule guard: ${assessed.filter((x) => x.rules.length).length} item(s) had a fixed rule applied.`],
      ["Explain", `Planner agent: ${counts.first} to act on first, ${counts.early} to plan early, ${counts.routine} to follow suppliers, ${counts.low} little affected.`],
    ];
    return { items: assessed, counts, suppliers, unknowns, plan: plannerAgent(assessed), empty: items.length === 0, trace };
  }

  const A = { MAX_ITEMS, MAX_NAME, RULES, inventoryAgent, lockAgent, ruleGuard, actionFor, plannerAgent, assess };
  if (typeof module !== "undefined" && module.exports) module.exports = A;
  global.QSAgents = A;
})(typeof window !== "undefined" ? window : globalThis);
