# Ninefold rules wording audit

The scoring rules reviewed here are those on [main after PR #20](https://github.com/DJMbenga1/Nine/commit/db2a1d5dafcb8e3e3f0d79d13c9990660ceec9b6). This follow-up changes explanations and labels while preserving saved Codex notes. Point values, multiplier timing and progression stay the same.

## How to read a score

A direct mill has a line total. Add its stones and applicable bonuses, then apply the mill multipliers. The game accounts for a board award separately. The highest qualifying board formation replaces the line formation bonuses for that action. Other line effects can still apply.

| What scored | What a multiplier affects | Example |
| --- | --- | --- |
| Stone | That stone’s points | Three 10-point stones with one doubled stone give 20 + 10 + 10 = 40. |
| Direct mill | The line total, including its line formation bonus | A mastery II Simple Mill with three 10-point stones and The Ninth Bell on the last action gives (30 + 30) × 4 = 240. |
| Board formation | One award for the winning pattern | A mastery I Reflection with six 10-point stones and the Bell gives 60 × 4 + 300 = 540. |
| Whole action | The action total, including board awards | If Equilibrium was already active, the same 540 becomes 1,620. |

The six line formations are Simple Mill, Linked Mill, Double Mill, Restoration, Exchange and Bridge. A Double Mill gets a bonus on each line and normally earns one practice. The three board formations in priority order are Perfect Ring, Spectrum and Reflection. A Breakthrough multiplies each awarded line for a line formation, or the single award for a board formation.

## Ambiguities corrected

| Terms | Where players encounter them | Rule |
| --- | --- | --- |
| Last action and scoring action | Ninth Bell, rack, Codex | The Bell applies to direct mills on the action that spends the last action. A quiet finish does not change an earlier score. |
| Mill replay and Restoration | Altar, Tablet, Omens, glossary | Replaying an unbroken mill earns no Restoration, practice or resonance. The Tablet scores standing mills directly. Only newly formed mills qualify for a board award. |
| Stone repeat, mill replay and copied points | Codex, relics and scoring history | Repeating one stone and replaying a mill resolve abilities again. Sundial copies a number. |
| Reflection and Looking Glass reflection | Both editions of the Codex | One is a formation of opposite mills. The other is an image on an engraved point. |
| Base value and points | Stone and engraving descriptions, discard preview, scoring notices | Base value belongs to the stone. Points describe what it scores on a particular occasion. |
| Retention and board awards | Workshop and Formation Ledger | Mastery can improve standard retention for all nine formations. The award stays outside resonance. An increase from 50% to 55% is 5 percentage points. |
| Discard and sacrifice | Altar, discard pile, action history | Giving up a stone at the Altar puts it in the discard pile without triggering discard effects. |

## Coverage and limits

The [language checks](../tests/language.test.ts) scan the rule definitions and the glossary. The catalog includes 253 relic definitions, nine formations, seven boards, seven devices, 15 natures, 21 inscriptions, 32 engravings, six Auspices, five services, 32 Omens, 12 Afflictions and eight Seals. These are definition counts, including older content that can appear in saves. The checks also cover Degrees, unlocks, achievements, room descriptions, Keeper advice, contextual Omen rules and instructions in both Codex editions.

An additional one-time comparison found matching text for all 83 glossary entries and all nine formation requirements in both Codex editions. The vocabulary checks also passed for 759 rendered relic descriptions (one, two and four copies of each relic) and 672 contextual Omen descriptions (32 Omens, seven devices and three relic loadouts).

Saved notes use the chapter and original entry name. The [Codex note regression](../tests/three-copyists.test.ts) checks that an old note at `terms/Reflection` stays with the Looking Glass image. A note on the new Reflection glossary entry and a note in the Formations chapter each have their own address.

The [scoring regressions](../tests/mill-scoring-regressions.test.ts) check the scorer. The [wording tests](../tests/fix-text.test.ts) compare a worked Reflection example to a played action and compare stacked Bell descriptions across the case and rack. The [Workshop tests](../tests/audit-ws-ui.test.ts) check the retention gain and Breakthrough description for every formation.

These checks cover vocabulary and selected examples of meaning. They cannot prove that every sentence, generated combination or screen layout is correct. Flavor text and dialogue retain their own voice. Historical playtest reports describe their original versions.

## Maintaining these rules

Use the [glossary and shared explanations](../src/terms.ts) for both Codex editions. When writing a multiplier, name what it multiplies. For an effect that happens again, specify whether it repeats a stone, replays a mill or copies a score. Check the corresponding preview, receipt and counter with a worked example.
