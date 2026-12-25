/* app.js - the screens of Quantum-Sentinel.
 *   1 Your encryption list   2 Priorities   3 Plan to 2035   4 Ask your suppliers
 *   5 Quantum explained      6 Give feedback   7 About and sources
 * All judging happens in agents.js. This file only draws screens and collects answers.
 */
(function () {
  "use strict";
  const { h, $, esc } = Core;
  const K = window.QSKnowledge, A = window.QSAgents, CFG = window.APP_CONFIG;
  const state = { items: [], org: "Your organisation" };

  const pill = (x) => `<span class="pill ${x.colour}">${esc(x.label)}</span>`;
  const wrap = (html) => h("div", { class: "scroll", html });
  const go = (id) => { Core.open(id); window.scrollTo({ top: $("#panel").offsetTop - 10, behavior: "smooth" }); };
  const result = () => A.assess(state.items);
  const select = (id, table, labelOf) => h("select", { id }, ...Object.entries(table).map(([v, x]) => h("option", { value: v }, labelOf ? labelOf(x) : x)));
  function loadExample(name) { state.items = K.EXAMPLES[name].map((x) => Object.assign({}, x)); state.org = name; Core.trace("Plan", `Loaded the example list: ${name}.`); }
  const needList = (title) => h("div", { class: "card" }, h("h2", {}, title), h("p", {}, "Make your list first, or load an example."),
    h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", onclick: () => go("list") }, "Go to the list"),
      h("button", { class: "btn3d light", type: "button", id: "btnExampleHere", onclick: () => { loadExample(Object.keys(K.EXAMPLES)[0]); Core.open(Core.current); } }, "Load an example")));

  /* ---------- 1. Your encryption list ---------- */
  function renderList(p) {
    const name = h("input", { type: "text", id: "qs_name", maxlength: String(A.MAX_NAME), placeholder: "For example: Client portal", autocomplete: "off" });
    const use = select("qs_use", K.USES, (x) => x.label), secrecy = select("qs_secrecy", K.SECRECY), control = select("qs_control", K.CONTROL), update = select("qs_update", K.UPDATE);
    const note = h("p", { class: "hint", id: "qs_note", "aria-live": "polite" });
    const add = () => {
      if (state.items.length >= A.MAX_ITEMS) { note.textContent = `The list can hold ${A.MAX_ITEMS} items. Remove one to add another.`; return; }
      state.items.push({ name: name.value, use: use.value, secrecy: secrecy.value, control: control.value, update: update.value });
      Core.trace("Perceive", `Inventory agent: added "${A.inventoryAgent([state.items[state.items.length - 1]])[0].name}".`);
      Core.open("list");
    };
    p.append(h("div", { class: "card" }, h("h2", {}, "Where do you use encryption?"),
      h("p", {}, "Encryption is the lock that keeps information private as it travels and while it is stored. Future quantum computers could open one kind of lock used today. List the things your organisation relies on, and the app shows which need attention first."),
      h("p", { class: "hint" }, "You do not need technical knowledge. Choose the closest description and answer three questions. \"Don't know\" is a useful answer."),
      h("div", { class: "add-grid" },
        h("label", { class: "wide", for: "qs_name" }, "What do you call it?", name),
        h("label", { class: "wide", for: "qs_use" }, "What kind of thing is it?", use),
        h("label", { for: "qs_secrecy" }, "How long must its information stay private?", secrecy),
        h("label", { for: "qs_control" }, "Who looks after it?", control),
        h("label", { for: "qs_update" }, "Can it be updated?", update)),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "btnAdd", "data-count": "add-item", onclick: add }, "Add to the list")), note,
      h("h3", {}, "Or try a made-up example"),
      h("div", { class: "row" }, ...Object.keys(K.EXAMPLES).map((n) => h("button", { class: "btn3d small light", type: "button", "data-example": n, "data-count": "load-example", onclick: () => { loadExample(n); Core.open("list"); } }, n)))));

    const list = h("div", { class: "card" }, h("h2", {}, `Your list (${state.items.length})`));
    if (!state.items.length) list.append(h("p", {}, "Nothing on the list yet."));
    else {
      const clean = A.inventoryAgent(state.items), table = h("table", { class: "data stack" }, h("tr", {}, ...["Name", "Kind", "Private for", "Looked after by", "Updates", ""].map((t) => h("th", {}, t))));
      clean.forEach((x, i) => table.append(h("tr", {}, h("td", {}, h("b", {}, x.name)), h("td", {}, K.USES[x.use].label), h("td", {}, K.SECRECY[x.secrecy]), h("td", {}, K.CONTROL[x.control]), h("td", {}, K.UPDATE[x.update]),
        h("td", {}, h("button", { class: "btn3d small light", type: "button", "aria-label": "Remove " + x.name, "data-count": "remove-item", onclick: () => { state.items.splice(i, 1); Core.open("list"); } }, "Remove")))));
      list.append(h("div", { class: "scroll" }, table), h("div", { class: "row" },
        h("button", { class: "btn3d gold", type: "button", id: "btnAssess", "data-count": "see-priorities", onclick: () => go("priorities") }, "See the priorities"),
        h("button", { class: "btn3d small light", type: "button", id: "btnClearList", "data-count": "clear-list", onclick: () => { state.items = []; state.org = "Your organisation"; Core.open("list"); } }, "Clear the list")));
    }
    p.append(list);
  }

  /* ---------- 2. Priorities ---------- */
  function renderPriorities(p) {
    if (!state.items.length) { p.append(needList("Priorities")); return; }
    const r = result(), top = r.counts.first ? K.PRIORITIES.first : r.counts.early ? K.PRIORITIES.early : r.counts.routine ? K.PRIORITIES.routine : K.PRIORITIES.low;
    const headline = r.counts.first ? `${r.counts.first} item(s) to act on first.` : r.counts.early ? `Nothing in the most urgent group. ${r.counts.early} item(s) to plan early.` : r.counts.routine ? "Nothing urgent. Follow your suppliers' updates." : "Nothing on this list relies on the kind of lock that quantum computers threaten.";
    p.append(h("div", { class: "card" }, h("h2", {}, "Priorities: " + state.org),
      h("div", { class: "result " + top.colour, role: "status" }, h("p", { class: "says" }, h("b", {}, headline)),
        h("p", {}, `${r.items.length} item(s) checked. ${r.counts.low} use a kind of lock that is little affected.`),
        r.unknowns.length ? h("p", {}, `"Don't know" was answered for ${r.unknowns.length} item(s). Finding out is the first job.`) : null),
      Charts.bars({ title: "How many items are in each group", series: [{ name: "Items" }], format: (n) => String(n),
        rows: ["first", "early", "routine", "low"].map((k) => ({ label: K.PRIORITIES[k].label, values: [r.counts[k]] })) }),
      h("p", { class: "hint" }, "The app judges each item from your answers. It has not looked at or tested any system, so treat each result as a question to check with the supplier.")));
    p.append(h("div", { class: "card" }, h("h2", {}, "Item by item"),
      wrap(`<table class="data stack"><tr><th>Item</th><th>Result</th><th>Why</th><th>What to do next</th></tr>${r.items.map((x) =>
        `<tr><td><b>${esc(x.name)}</b><br><span class="hint">${esc(x.useLabel)}</span></td><td>${pill(x)}<br><span class="hint">${esc(x.lockLabel)}</span></td><td>${esc(x.why)}${x.rules.map((t) => `<br><span class="hint">${esc(t)}</span>`).join("")}</td><td>${esc(x.action)}</td></tr>`).join("")}</table>`),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "next-plan", onclick: () => go("plan") }, "See the plan to 2035"),
        h("button", { class: "btn3d", type: "button", "data-count": "report-priorities", onclick: () => Core.exportReport() }, "Download report"))));
    r.trace.forEach(([step, text]) => Core.trace(step, text, step === "Check" ? "check" : ""));
    Core.addReport("Priorities: " + state.org, `<p><b>${esc(headline)}</b> ${r.items.length} item(s) checked.</p>
      <table><tr><th>Item</th><th>Kind</th><th>Result</th><th>Why</th><th>What to do next</th></tr>${r.items.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.useLabel)}</td><td>${esc(x.label)} (${esc(x.lockLabel.toLowerCase())})</td><td>${esc(x.why)} ${x.rules.map(esc).join(" ")}</td><td>${esc(x.action)}</td></tr>`).join("")}</table>`);
  }

  /* ---------- 3. Plan to 2035 ---------- */
  function renderPlan(p) {
    if (!state.items.length) { p.append(needList("Plan to 2035")); return; }
    const r = result(), card = h("div", { class: "card" }, h("h2", {}, "Plan to 2035: " + state.org),
      h("p", {}, "The UK's National Cyber Security Centre has set three dates for moving to the new locks. Your items are placed on them below."));
    let html = "";
    r.plan.forEach((m) => {
      const rows = m.items.map((x) => `<tr><td><b>${esc(x.name)}</b><br><span class="pill ${x.colour}">${esc(x.label)}</span></td><td>${esc(x.action)}</td></tr>`).join("");
      const table = m.items.length ? `<table class="data stack"><tr><th>Item</th><th>What to do</th></tr>${rows}</table>` : "<p>None of your items fall in this step.</p>";
      const general = `<ul>${m.general.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>`;
      card.append(h("div", { class: "milestone" }, h("div", { class: "year" }, "By " + m.year), h("h3", {}, m.title), h("p", {}, m.text), h("div", { html: general }), wrap(table)));
      html += `<h3>By ${m.year}: ${esc(m.title)}</h3><p>${esc(m.text)}</p>${general}${table.replace(/ class="[^"]*"/g, "")}`;
    });
    card.append(h("p", { class: "hint" }, `The dates are from guidance published on 20 March 2025 and confirmed as unchanged in December 2026. Last checked on ${K.LAST_CHECKED}. Give each line an owner.`),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "next-suppliers", onclick: () => go("suppliers") }, "Questions for your suppliers"),
        h("button", { class: "btn3d", type: "button", "data-count": "report-plan", onclick: () => Core.exportReport() }, "Download report")));
    p.append(card);
    Core.addReport("Plan to 2035", html);
    Core.trace("Explain", `Planner agent: placed ${r.items.length - r.counts.low} item(s) on the 2028, 2031 and 2035 steps.`, "check");
  }

  /* ---------- 4. Ask your suppliers ---------- */
  function renderSuppliers(p) {
    const r = result(), qs = `<ol class="steps">${K.SUPPLIER_QUESTIONS.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>`;
    const card = h("div", { class: "card" }, h("h2", {}, "Ask your suppliers"),
      h("p", {}, "For most small organisations the new locks will arrive through suppliers. Asking for dates now is the most useful thing you can do. Send these six questions to each supplier and keep the answers."),
      h("div", { html: qs }));
    let html = qs;
    if (r.suppliers.length) { const list = `<ul>${r.suppliers.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`; card.append(h("h3", {}, "From your list, ask the suppliers of:"), h("div", { html: list })); html += "<h3>Ask the suppliers of:</h3>" + list; }
    else card.append(h("p", { class: "hint" }, state.items.length ? "None of the items on your list that need changing are looked after by a supplier." : "Make a list to see which suppliers to ask."));
    card.append(h("p", { class: "hint" }, "An answer of \"it is on our roadmap\" is not a date. Ask again in six months."),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", "data-count": "report-suppliers", onclick: () => Core.exportReport() }, "Download report"),
        h("button", { class: "btn3d light", type: "button", "data-count": "print-suppliers", onclick: () => window.print() }, "Print this page")));
    p.append(card);
    Core.addReport("Questions for suppliers", html);
    Core.trace("Explain", `Planner agent: listed six questions${r.suppliers.length ? ` for ${r.suppliers.length} supplier-run item(s)` : ""}.`, "check");
  }

  /* ---------- 5. Quantum explained ---------- */
  function renderExplain(p) {
    p.append(h("div", { class: "card" }, h("h2", {}, "Quantum explained in six short steps"),
      ...K.EXPLAIN.map((e, i) => h("div", { class: "explain" }, h("h3", {}, `${i + 1}. ${e.title}`), h("p", {}, e.text))),
      h("h3", {}, "Three things worth doing whatever happens"), h("ul", {}, ...K.NO_REGRET.map((x) => h("li", {}, x))),
      h("p", { class: "hint" }, `Checked against the National Cyber Security Centre's guidance on ${K.LAST_CHECKED}. Sources are listed under "About and sources".`)));
  }

  /* ---------- 6. Give feedback ---------- */
  function renderFeedback(p) {
    p.append(h("div", { class: "card" }, h("h2", {}, "Help to improve Quantum-Sentinel"),
      h("p", {}, "The short form opens in a new tab. It is anonymous unless you choose to leave an email address. Please do not name your systems or suppliers in the form."),
      h("div", { class: "row" }, h("a", { class: "btn3d gold", href: CFG.msFormsUrl, target: "_blank", rel: "noopener", "data-count": "feedback-form" }, "Open the feedback form"))));
  }

  /* ---------- 7. About ---------- */
  function renderAbout(p) {
    p.append(h("div", { class: "card" }, h("h2", {}, "About Quantum-Sentinel"),
      h("p", {}, "Quantum-Sentinel helps a small organisation find where it relies on encryption that future quantum computers could break, and plan the move to the new kind in the order that matters. It was made by Prof Muthu Ramachandran to accompany his Springer books on AI for cybersecurity."),
      h("h3", {}, "What it cannot do"),
      h("ul", {}, h("li", {}, "It does not look at, scan or connect to any of your systems. It works only from your answers."),
        h("li", {}, "It judges by the kind of thing, not the product. A particular product may already use the new locks, or may be worse than the typical case. Only the supplier can tell you."),
        h("li", {}, "Nobody knows when a quantum computer able to break today's locks will exist. The dates are the UK's planning dates, not a forecast."),
        h("li", {}, "It is written for the UK. Other countries set their own dates."), h("li", {}, "It is not an audit, a certificate or professional advice.")),
      h("h3", {}, "How each result is worked out"),
      wrap(`<table class="data stack"><tr><th>Result</th><th>When it appears</th></tr>
        <tr><td><span class="pill red">Act first</span></td><td>A public-key lock on information that must stay private for more than 10 years</td></tr>
        <tr><td><span class="pill amber">Plan early</span></td><td>A public-key lock on information private for 2 to 10 years, or something that cannot be updated, or a "Don't know" answer</td></tr>
        <tr><td><span class="pill grey">Follow your suppliers</span></td><td>A public-key lock on short-lived information, in something that gets updates</td></tr>
        <tr><td><span class="pill green">Little affected</span></td><td>A shared-key lock, such as an encrypted disk or a password</td></tr></table>`),
      h("p", {}, "Three fixed rules can raise a result but never lower it:"),
      h("ol", {}, ...Object.values(A.RULES).map((t) => h("li", {}, t.replace("Fixed rule: ", "").replace(/^./, (x) => x.toUpperCase())))),
      h("p", { class: "hint" }, "The groups were set by the author from the official guidance listed below. They have not yet been reviewed by an independent cryptography specialist.")));
    p.append(h("div", { class: "card" }, h("h2", {}, "Your privacy"),
      h("p", {}, "Your list stays in this browser tab and disappears when you close or refresh it. The app sends only an anonymous count of visits and button presses. Reports are made on your own device."),
      h("h3", {}, "Sources"), wrap(`<table class="data stack"><tr><th>Source</th><th>Used for</th></tr>${K.SOURCES.map(([n, u, w]) => `<tr><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></td><td>${esc(w)}</td></tr>`).join("")}</table>`),
      h("p", { class: "hint" }, `Guidance last checked on ${K.LAST_CHECKED}. Version ${CFG.version}.`)));
  }

  /* ---------- start ---------- */
  const first = Object.keys(K.EXAMPLES)[0];
  const tour = [
    { module: "explain", title: "Start with the idea", text: "Six short steps explain the lock, what a quantum computer changes, and what the UK asks organisations to do." },
    { module: "list", title: "List what you use", text: "Name each thing, choose what kind it is, and answer three questions. Or load a made-up example.", action: () => { state.items = []; Core.open("list"); } },
    { module: "list", title: "An example list", text: "This is a made-up GP practice with eight things that use encryption.", action: () => { loadExample(first); Core.open("list"); } },
    { module: "priorities", title: "Priorities", text: "Each item is placed in one of four groups, with the reason and the next step.", action: () => { loadExample(first); Core.open("priorities"); } },
    { module: "plan", title: "Plan to 2035", text: "Your items are placed on the UK's three dates: 2028, 2031 and 2035.", action: () => { loadExample(first); Core.open("plan"); } },
    { module: "suppliers", title: "Ask your suppliers", text: "Six questions to send, and which of your suppliers to send them to.", action: () => { loadExample(first); Core.open("suppliers"); } },
    { module: "about", title: "Limits and sources", text: "The app works from your answers only. It does not test any system." },
  ];
  Core.init({ tour, modules: [
    { id: "list", icon: "🔐", label: "1. Your encryption list", desc: "What you rely on, in plain words", render: renderList, color: "#1F2A44" },
    { id: "priorities", icon: "🚦", label: "2. Priorities", desc: "What needs attention first, and why", render: renderPriorities, color: "#A93226" },
    { id: "plan", icon: "🗓️", label: "3. Plan to 2035", desc: "Your items on the UK's three dates", render: renderPlan, color: "#1E6B3A" },
    { id: "suppliers", icon: "✉️", label: "4. Ask your suppliers", desc: "Six questions to send", render: renderSuppliers, color: "#1B6F7A" },
    { id: "explain", icon: "⚛️", label: "5. Quantum explained", desc: "Six short steps, no maths", render: renderExplain, color: "#2C5282" },
    { id: "feedback", icon: "💬", label: "6. Give feedback", desc: "Help to improve the app", render: renderFeedback, color: "#8A5A00" },
    { id: "about", icon: "ℹ️", label: "7. About and sources", desc: "Limits, rules and privacy", render: renderAbout, color: "#475569" },
  ] });
})();
