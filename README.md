# Quantum-Sentinel

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25626250.svg)](https://doi.org/10.5281/zenodo.25626250)

**Live app:** https://quantum-sentinel-4ebc.onrender.com

**Find the encryption that quantum computers could break, and plan the change.**

Quantum-Sentinel is a free planning tool for small organisations in the UK. Encryption is the lock that keeps information private. One kind of lock in use today could be opened by a large quantum computer, and the UK's National Cyber Security Centre asks organisations to move to new locks by 2035. You list what you rely on, and the app shows what to change first.

> Research prototype for teaching and evaluation. It works only from the answers you give. It does not look at or test any system, and its results are not an audit, a certificate or professional advice.

## What it does

| Screen | What you get |
|---|---|
| 1. Your encryption list | Name each thing, choose what kind it is, answer three questions. Three made-up examples |
| 2. Priorities | Four groups, with the reason and the next step for each item |
| 3. Plan to 2035 | Your items on the UK dates of 2028, 2031 and 2035 |
| 4. Ask your suppliers | Six questions to send, and who to send them to |
| 5. Quantum explained | Six short steps in plain language |
| 6. Give feedback | The shared evaluation form |
| 7. About and sources | Limits, rules and privacy |

## How each result is worked out

| Result | When it appears |
|---|---|
| Act first | A public-key lock on information that must stay private for more than 10 years |
| Plan early | A public-key lock on information private for 2 to 10 years, or something that cannot be updated, or a "Don't know" answer |
| Follow your suppliers | A public-key lock on short-lived information, in something that gets updates |
| Little affected | A shared-key lock, such as an encrypted disk or a password |

Three fixed rules can raise a result but never lower it:

1. A public-key lock on something that must stay private or trusted for more than 10 years is always "Act first", because it can be copied now and opened later, or forged later.
2. A public-key lock in something that cannot be updated is never below "Plan early".
3. A "Don't know" answer about a public-key lock is never below "Plan early".

The groups were set by the author from the official guidance listed in the app. They have not yet been reviewed by an independent cryptography specialist. The app judges by the kind of thing, not the product, so each result is a question to check with the supplier.

## Privacy

The list stays in the browser tab and is not saved or sent. The only thing that leaves the device is an anonymous count of visits and button presses.

## Run it and test it

Open `index.html` in a browser. No installation is needed.

```
node tests/test_agents.js      # the four groups and the fixed rules, on every combination of answers
python tests/test_browser.py   # every screen, in a real browser, at desktop and phone sizes
```

## Based on

Ramachandran, M. (2026) *Guide to AI for Cybersecurity*, Volumes 1 and 2. Springer. The shared screen code comes from [Trust-Sentinel](https://github.com/Muthuuk/Trust-Sentinel).

MIT licence.
