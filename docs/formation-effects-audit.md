# Formation scoring audit

For each entry below, the linked test passed with the effect present, failed an assertion when I disabled that effect in a separate copy of the engine, and passed again after restoring it. Plain Stone and Uninscribed serve as controls. The six retired engravings marked with an asterisk still occur in older saves.

Run `npx vite-node scripts/check-formation-effects.ts` for 74,880 scoring cases. Each of the nine formations uses all 13 natures, 20 inscription choices and 32 engravings. The script compares the preview, committed score and receipt, then checks how often the selected stone scores, what it earns and how much Growth and Pearl add. It tests one board layout per formation. The individual tests below cover triggers such as a Phantom leaving a ghost or a stone sliding through a Wormhole that need a specific setup.

## What changed

- Coffer pays $2 per copy on every score, including Eternal repeats and each Ember burn.
- Discovery pays for each new line through a shared point after the first scoring action. An older line that only supplies supporting stones earns no cash.
- Infusion grows a shared stone once and passes growth to both partners of each rebuilt line, even if the shared stone scored on another arm.
- Empowered still awards a shared stone its bonus once. Its description now says so.

## Stone abilities

| Effect | Test that detected its absence |
| --- | --- |
| Gold | [pays gold when the stone scores and not when resonance reaches it](../tests/intrinsic.test.ts#L53) |
| Pearl | [grows a Pearl by 10 once at a shared corner after the action](../tests/intrinsic.test.ts#L74) |
| Ember | [scores ember three times and names it for removal without mutating the preview](../tests/intrinsic.test.ts#L115) |
| Trickster | [swaps with the stone on the neighboring end, as offered and previewed](../tests/audit-moves.test.ts#L139) |
| Mirror | [keeps Mirror on its original line and prevents recursive repeats](../tests/formation-stones.test.ts#L212) |
| Crown | [doubles each whole line a crown completes while it stands in another mill, and only once](../tests/intrinsic.test.ts#L130) |
| Void | [triples a lone void and withholds the multiplier when a second void joins](../tests/intrinsic.test.ts#L158) |
| Eternal | [counts eight ring stones and seven repeats, then sends one pulse from the closing line](../tests/formation-stones.test.ts#L73) |
| Phantom | [starts a Phantom follower's new ghost on its point as a plain slide would](../tests/audit-moves.test.ts#L78) |
| Moonstone | [scores a direct mill ×2 on one charge and ×4 on two, and spends them](../tests/newpieces.test.ts#L75) |
| Malachite | [previews and settles older stones, growth, money and investment exactly once](../tests/formation-stones.test.ts#L87) |
| Eclipse | [absorbs the rest of a mill it forms and gains three quarters of their base value, rounded down](../tests/newpieces.test.ts#L124) |

## Inscriptions

| Effect | Test that detected its absence |
| --- | --- |
| Gilded | [keeps a gilded inscription beside innate gold](../tests/intrinsic.test.ts#L274) |
| Growth | [raises ruby once when both mills share it](../tests/scoring.test.ts#L428) |
| Mercury | [pays mercury only when that stone moved into the mill](../tests/scoring.test.ts#L104) |
| Sovereign | [quadruples a Sovereign stone that sits in only one of the two mills](../tests/scoring.test.ts#L88) |
| Emerald | [pays emerald for each empty neighbor after the action](../tests/scoring.test.ts#L175) |
| Sapphire | [pays sapphire only the first time a line scores](../tests/scoring.test.ts#L186) |
| Tourmaline | [lets one wild finish a color and refuses three wilds](../tests/scoring.test.ts#L52) |
| Amethyst | [raises resonance retention for Amethyst and Conductor on that hop, and for The Painted Span by color](../tests/synergy.test.ts#L449) |
| Onyx | [grants The Anchorite's Cell, like Onyx, to a mill that shares no point with another completed mill](../tests/synergy.test.ts#L149) |
| Quartz | [uses Reflection mastery on Quartz without doubling the stone or granting Restoration](../tests/ninefold.test.ts#L526) |
| Opal | [stacks Onyx, Obsidian, Quartz, and Opal on the stone rather than the mill](../tests/synergy.test.ts#L383) |
| Amber | [grows Amber and Jasper after the action, once per allowed event](../tests/synergy.test.ts#L409) |
| Jasper | [grows Amber and Jasper after the action, once per allowed event](../tests/synergy.test.ts#L409) |
| Topaz | [pays Topaz once when a mill receives resonance and does not retrigger Gold](../tests/synergy.test.ts#L435) |
| Obsidian | [stacks Onyx, Obsidian, Quartz, and Opal on the stone rather than the mill](../tests/synergy.test.ts#L383) |
| Magnetic | [after a quiet slide, pulls a neighboring stone into the point it left, for no action](../tests/newpieces.test.ts#L236) |
| Unstable | [scores ×7 its own points, then shatters only itself](../tests/newpieces.test.ts#L293) |
| Chalcedony | [offers one free choice per identity even on a Double, retaining growth and the score](../tests/stone-and-resonance.test.ts#L147) |
| Lapis | [Lapis triples only the inscribed contribution to a Linked Mill, including its resonance basis](../tests/ninefold.test.ts#L1169) |

## Engravings

| Effect | Test that detected its absence |
| --- | --- |
| Empowered | [uses the ordinary Empowered bonus and no Sovereign multiplier on a ring corner](../tests/formation-stones.test.ts#L56) |
| Coffer | [pays Coffer for all three supporting Ember scores and the one Eternal repeat](../tests/formation-stones.test.ts#L349) |
| Royal | [Empowered rewards a Double and Royal triples a forged stone at 60](../tests/engraving-overhaul.test.ts#L190) |
| Prismatic | [treats a prismatic point as a temporary wild and keeps the stone color](../tests/engraving.test.ts#L173) |
| Infusion | [spreads Infusion to the partners on a rebuilt second arm without growing the corner twice](../tests/formation-stones.test.ts#L373) |
| Momentum | [builds the ruby-mercury example on momentum and royal](../tests/engraving.test.ts#L47) |
| Foundation\* | [pays foundation only for the placed stone and doubles the line on momentum only for the stone that arrived](../tests/engraving.test.ts#L65) |
| Discovery | [pays Discovery on both new lines through a shared stone but scores that stone once](../tests/formation-stones.test.ts#L358) |
| Conductor\* | [raises resonance retention for Amethyst and Conductor on that hop, and for The Painted Span by color](../tests/synergy.test.ts#L449) |
| Swell | [rounds each Swell copy down on the retained share before passing the pulse on](../tests/resonance.test.ts#L99) |
| Echo | [gives Echo one extra activation an action and Crucible one spark for each extra activation](../tests/synergy.test.ts#L642) |
| Sanctuary | [returns the first two real Embers and lets Sanctuary take priority](../tests/synergy.test.ts#L295) |
| Convergence\* | [adds Convergence to one scoring line at a shared corner](../tests/synergy.test.ts#L470) |
| Reservoir | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Anchor | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Lens\* | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Contrast\* | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Gathering | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Palimpsest | [scores the new position engravings from the board that is actually in play](../tests/synergy.test.ts#L477) |
| Crucible\* | [gives Echo one extra activation an action and Crucible one spark for each extra activation](../tests/synergy.test.ts#L642) |
| The Forge | [previews the actual Forge transfers and scores the old values, including on a Double with Echo](../tests/engraving-overhaul.test.ts#L26) |
| The Spring | [allows one free Spring return, blocks immediate replay and respects hand overflow](../tests/engraving-overhaul.test.ts#L84) |
| The Crossroads | [moves through Crossroads in both directions and honors closed and dormant points](../tests/engraving-overhaul.test.ts#L100) |
| The Bell | [rings once for each disconnected standing mill, even on a reformed line](../tests/engraving-overhaul.test.ts#L56) |
| The Doppelgänger | [copies before scoring, never transfers a borrowed value and restores the original on exit](../tests/engraving-overhaul.test.ts#L127) |
| The Reversal | [swaps at a distance for free, scores and waits for an ordinary action](../tests/engraving-overhaul.test.ts#L113) |
| Wormhole | [lets a stone slide from either end to the other, however far apart](../tests/newpieces.test.ts#L181) |
| Looking Glass | [reflects the stone opposite it, which forms a mill and scores](../tests/newpieces.test.ts#L205) |
| The Pyre | [lets Bloodline grow a held Prismatic and The Pyre accept it without recoloring it](../tests/color-builds.test.ts#L157) |
| The Whirlpool | [pulls from any distance after scoring without a swap, Trickster triggers or recursive pulls](../tests/color-builds.test.ts#L289) |
| The Orchard | [rewards green lines previously scored elsewhere and ignores other colors](../tests/color-builds.test.ts#L378) |
| The Aqueduct | [crosses colors in either direction, continues onward and creates no Linked Mill](../tests/stone-and-resonance.test.ts#L242) |
