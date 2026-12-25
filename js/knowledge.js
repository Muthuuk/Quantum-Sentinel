/* knowledge.js - everything Quantum-Sentinel "knows". No logic here: only lists that a person can read and correct.
 *
 *   USES        the kinds of thing an organisation uses encryption for, and which kind of lock each one relies on
 *   SECRECY     how long the information must stay private
 *   CONTROL     who looks after it
 *   UPDATE      whether it can be updated
 *   PRIORITIES  the four results
 *   MILESTONES  the three dates in the UK's official timeline
 *   EXAMPLES    three made-up organisations for trying the app
 *   SUPPLIER_QUESTIONS, EXPLAIN, SOURCES
 *
 * "Encryption" is called a lock throughout. There are two kinds:
 *   - shared-key locks (the technical name is symmetric cryptography, for example AES), which future quantum computers
 *     do not significantly weaken;
 *   - public-key locks (for example RSA and elliptic-curve cryptography), which a large enough quantum computer could open.
 * The replacement for public-key locks is called post-quantum cryptography (PQC).
 */
(function (global) {
  "use strict";
  const K = {};
  K.LAST_CHECKED = "25 December 2026";

  /* ---------- what encryption is used for ---------- */
  /* lock:    "public" = relies on a public-key lock, so it will need replacing; "shared" = shared-key lock, little affected.
   * harvest: true if what travels over the internet could be copied today and opened years later.
   * fix:     how the new lock usually arrives. */
  K.USES = {
    web: { label: "Website or online service that people sign in to", lock: "public", harvest: true, fix: "It usually arrives through updates from whoever hosts the service.",
      why: "The padlock in the browser is set up with a public-key lock. Anything sent through it could be recorded now and opened later." },
    remote: { label: "Remote access for staff working away from the office (VPN)", lock: "public", harvest: true, fix: "It needs an update or a new setting from the maker of the remote-access product.",
      why: "The connection is set up with a public-key lock, and everything staff do passes through it." },
    email: { label: "Email", lock: "public", harvest: true, fix: "It arrives through your email provider.",
      why: "Email is protected by public-key locks as it travels between providers, and messages are often kept for years." },
    cloud: { label: "Cloud storage and office apps (files, documents, video calls)", lock: "public", harvest: true, fix: "It arrives through the cloud provider. Your part is to keep apps and browsers up to date.",
      why: "Files travel to and from the provider under a public-key lock." },
    messaging: { label: "Messaging apps on phones", lock: "public", harvest: true, fix: "It arrives through app updates. Some messaging apps have already added the new locks.",
      why: "Messages are protected with public-key locks while they travel." },
    signing: { label: "Digital signatures: signed documents, software updates, staff smart cards", lock: "public", harvest: false, fix: "It needs new certificates and updated software from the supplier.",
      why: "A signature made with a public-key lock could be forged once quantum computers arrive, so a signed document or update could no longer be trusted." },
    payments: { label: "Card payments and links to the bank", lock: "public", harvest: true, fix: "It arrives through your bank and payment provider.",
      why: "Payment systems use public-key locks to prove who is who and to protect details in transit." },
    devices: { label: "Built-in or specialist devices: medical equipment, door entry, building controls", lock: "public", harvest: true, fix: "Many cannot be updated and will have to be replaced, which takes years to plan and pay for.",
      why: "These devices often stay in use for ten years or more, with locks chosen when they were made." },
    bespoke: { label: "Software written specially for you", lock: "public", harvest: true, fix: "Nobody else will fix this for you. Whoever maintains the software has to change it.",
      why: "Custom software uses whatever locks its developers chose, and no supplier will update it automatically." },
    stored: { label: "Encrypted laptops, disks and backups", lock: "shared", harvest: false, fix: "Usually nothing to change. Check that the setting is AES with keys of 128 bits or more.",
      why: "Stored data is normally protected with a shared-key lock, which quantum computers do not significantly weaken." },
    passwords: { label: "Passwords and sign-in codes", lock: "shared", harvest: false, fix: "Nothing to change for quantum computers. Two-step sign-in matters far more.",
      why: "Passwords are protected with methods that quantum computers do not significantly weaken." },
  };

  K.SECRECY = { short: "Less than 2 years", medium: "2 to 10 years", long: "More than 10 years (for example health, legal or children's records)", unknown: "Don't know" };
  K.CONTROL = { us: "We do", supplier: "A supplier does", unknown: "Don't know" };
  K.UPDATE = { yes: "Yes, it gets updates", hard: "Only with specialist help", no: "No, it is too old or built-in", unknown: "Don't know" };

  /* ---------- the four results ---------- */
  K.PRIORITIES = {
    first: { level: "first", rank: 3, label: "Act first", colour: "red", fixBy: 2031, says: "Plan this before anything else and aim to have it changed by 2031." },
    early: { level: "early", rank: 2, label: "Plan early", colour: "amber", fixBy: 2031, says: "Find out the facts now and put it in the first wave of changes." },
    routine: { level: "routine", rank: 1, label: "Follow your suppliers", colour: "grey", fixBy: 2035, says: "This should change through normal updates. Keep it on the list and check progress each year." },
    low: { level: "low", rank: 0, label: "Little affected", colour: "green", fixBy: null, says: "Quantum computers do not significantly weaken this kind of lock." },
  };

  /* ---------- the official UK timeline (National Cyber Security Centre, 20 March 2025) ---------- */
  K.MILESTONES = [
    { year: 2028, title: "Find and plan", text: "Know where you use encryption, decide what matters most, and have a first plan." },
    { year: 2031, title: "Change the most important first", text: "Carry out the highest-priority changes and turn the plan into a full roadmap." },
    { year: 2035, title: "Finish", text: "Complete the move to the new locks for all systems, services and products." },
  ];
  // Things worth doing whatever happens, from the Centre's blog of 16 December 2026.
  K.NO_REGRET = ["Keep a record of your technology suppliers, so that you can ask each one when its products will support the new locks.",
    "Keep devices and software up to date. For most small organisations the new locks will arrive through ordinary updates.",
    "Where you run your own web servers, use the current version of the web security standard (TLS 1.3), which is the version the new locks are being added to."];

  /* ---------- questions to put to a supplier ---------- */
  K.SUPPLIER_QUESTIONS = [
    "Which of your products or services that we use rely on public-key cryptography?",
    "When will each one support post-quantum cryptography? Please give a date, not \"on our roadmap\".",
    "Which algorithms will you use? (The standards are called ML-KEM for setting up a connection and ML-DSA for signatures.)",
    "Will the change arrive as a normal update, or will we need new equipment or a new contract?",
    "What will it cost us, and what do we need to do on our side?",
    "Which of our equipment or software can never be updated, and when should we replace it?",
  ];

  /* ---------- three made-up organisations ---------- */
  K.EXAMPLES = {
    "GP practice (made-up)": [
      { name: "Patient record system", use: "cloud", secrecy: "long", control: "supplier", update: "yes" },
      { name: "Online appointment booking", use: "web", secrecy: "medium", control: "supplier", update: "yes" },
      { name: "Remote access for doctors working from home", use: "remote", secrecy: "long", control: "supplier", update: "unknown" },
      { name: "Practice email", use: "email", secrecy: "long", control: "supplier", update: "yes" },
      { name: "Blood pressure monitors that send readings", use: "devices", secrecy: "long", control: "unknown", update: "no" },
      { name: "Staff smart cards", use: "signing", secrecy: "medium", control: "supplier", update: "hard" },
      { name: "Encrypted laptops", use: "stored", secrecy: "long", control: "us", update: "yes" },
      { name: "Card machine at reception", use: "payments", secrecy: "short", control: "supplier", update: "yes" },
    ],
    "Small accountancy firm (made-up)": [
      { name: "Client portal", use: "web", secrecy: "medium", control: "supplier", update: "yes" },
      { name: "Shared client files", use: "cloud", secrecy: "medium", control: "supplier", update: "yes" },
      { name: "Email", use: "email", secrecy: "medium", control: "supplier", update: "yes" },
      { name: "Signed accounts and tax returns", use: "signing", secrecy: "medium", control: "supplier", update: "yes" },
      { name: "Old practice-management program written for the firm", use: "bespoke", secrecy: "medium", control: "us", update: "hard" },
      { name: "Bank payments link", use: "payments", secrecy: "short", control: "supplier", update: "yes" },
      { name: "Backups", use: "stored", secrecy: "medium", control: "us", update: "yes" },
      { name: "Staff passwords", use: "passwords", secrecy: "short", control: "us", update: "yes" },
    ],
    "Borough council (made-up)": [
      { name: "Resident online accounts", use: "web", secrecy: "medium", control: "us", update: "yes" },
      { name: "Social care case system", use: "cloud", secrecy: "long", control: "supplier", update: "yes" },
      { name: "Benefits system written in 2009", use: "bespoke", secrecy: "long", control: "us", update: "hard" },
      { name: "Remote access for home workers", use: "remote", secrecy: "long", control: "us", update: "yes" },
      { name: "Email", use: "email", secrecy: "long", control: "supplier", update: "yes" },
      { name: "Traffic signals and building controls", use: "devices", secrecy: "short", control: "supplier", update: "no" },
      { name: "Signed planning decisions", use: "signing", secrecy: "long", control: "us", update: "hard" },
      { name: "Council tax card payments", use: "payments", secrecy: "short", control: "supplier", update: "yes" },
      { name: "Encrypted backups", use: "stored", secrecy: "long", control: "us", update: "yes" },
    ],
  };

  /* ---------- "Quantum explained" ---------- */
  K.EXPLAIN = [
    { title: "Encryption is a lock", text: "Whenever you see a padlock in your browser, send an email or pay by card, a mathematical lock keeps other people out. There are two kinds. A shared-key lock uses one secret key that both sides already hold. A public-key lock lets two computers that have never met agree on a key over the internet, and lets one prove who it is to the other." },
    { title: "What a quantum computer changes", text: "A quantum computer is a new kind of computer that is very good at a few particular sums. One of those sums is exactly the one that keeps public-key locks shut. A large, reliable quantum computer could open them. Nobody has built one that large yet, and nobody knows when someone will. Shared-key locks are not significantly weakened." },
    { title: "Harvest now, decrypt later", text: "An attacker can copy locked information as it crosses the internet today, keep it, and open it years later when a quantum computer exists. So the risk is not only in the future. It matters most for information that must stay private for a long time, such as health records." },
    { title: "The new locks", text: "New public-key locks have been designed that quantum computers are not expected to open. This is called post-quantum cryptography. International standards were published in 2024, and the UK's National Cyber Security Centre recommends them. They are ordinary software, so they arrive as updates. You do not need to buy a quantum product." },
    { title: "What the UK asks organisations to do", text: "The National Cyber Security Centre has set three dates: find your locks and plan by 2028, change the most important by 2031, and finish by 2035. In December 2026 it said its advice was unchanged after new research, and asked organisations to focus on completing the highest-priority changes by 1 January 2031." },
    { title: "What this means for a small organisation", text: "Most small organisations use standard products, so most of the change will arrive through suppliers' updates. Your jobs are to know what you use, ask your suppliers for dates, keep everything updated, and plan to replace what can never be updated. Software written specially for you is your own responsibility." },
  ];

  K.SOURCES = [
    ["Ramachandran, M. (2026) Guide to AI for Cybersecurity, Volume 2, Chapter 3; Volume 1, Chapter 18. Springer", "https://link.springer.com/", "The idea behind the app"],
    ["National Cyber Security Centre: Timelines for migration to post-quantum cryptography (20 March 2025)", "https://www.ncsc.gov.uk/guidance/pqc-migration-timelines", "The 2028, 2031 and 2035 dates, and the advice for small organisations"],
    ["National Cyber Security Centre: Next steps in preparing for post-quantum cryptography", "https://www.ncsc.gov.uk/whitepaper/next-steps-preparing-for-post-quantum-cryptography", "Which locks are affected, and which are not"],
    ["National Cyber Security Centre: Supporting the UK through the migration to post-quantum cryptography (16 December 2026)", "https://www.ncsc.gov.uk/blogs/supporting-the-uk-through-the-migration-to-post-quantum-cryptography", "The December 2026 position and the actions worth taking now"],
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = K;
  global.QSKnowledge = K;
})(typeof window !== "undefined" ? window : globalThis);
