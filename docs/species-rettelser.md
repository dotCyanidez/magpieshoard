# Rettelser til Character Creation – Species

**Kilde:** [FigJam – rettelser og krav til indhold (node `133-935`)](https://www.figma.com/board/obbeChisutZN3Er2ejxxhy/rettelser-og-krav-til-indhold?node-id=133-935)

---

## Generelle rettelser (Character Creation & alle Species)

1. **Fjern `"Adventurer - Enter your name"` fra alle sider undtagen `Background`:**
   - Skal **fjernes** fra alle andre sider i Character Creation end `Background`, da man ikke ser det undervejs gennem character creation, hvilket gør det redundant.
2. **Homebrew-kompatibilitet med subspecies:**
   - Alle species skal være kompatible med homebrew i tilfælde af, at man skaber subspecies – både for homebrew-racer og officielle racer (subspecies er varianter af en species, fx Elf med Drow, High Elf og Wood Elf).
3. **Scrollbare bokse på Species-siden:**
   - Alle bokse til Species (`Species features` og `Your choices`) skal være **scrollable**, så hele siden ikke forlænges, hver gang man åbner en eller flere dropdowns.
4. **Påkrævede felter (`*`):**
   - Der skal være en lille `*` ved alle punkter, man **SKAL** udfylde for at kunne klikke `"Continue to Class"` (eksempelvis `*` ved `Skillful` og `Versatile` for Human).
5. **Manglende species feature: `Language` (gælder alle 9 species):**
   - Alle characters kan `"Common"` som default.
   - Man kan vælge **2 ekstra sprog** fra denne liste:
     - `Common Sign Language`
     - `Draconic`
     - `Dwarvish`
     - `Elvish`
     - `Giant`
     - `Gnomish`
     - `Goblin`
     - `Halfling`
     - `Orc`
   - Alle sprog skal være inkluderet i listen, **inklusiv homebrew-sprog**.
   - *(Note fra FigJam: Teksten er copy-pastet under hver enkelt race og skriver "Humans kan vælge 2 ekstra sprog...", men optræder under samtlige 9 species: Human, Elf, Orc, Dwarf, Tiefling, Dragonborn, Gnome, Goliath og Halfling.)*

---

## Species – Human

1. **Navneændringer:**
   - `"Skillful proficiency"` skal ændres til `"Skillful"`.
   - `"Versatile Origin Feat"` skal ændres til `"Versatile"`.
2. **Påkrævet markering (`*`):**
   - Der skal være en lille `*` ved alle punkter, man skal udfylde for at klikke `"Continue to Class"` — dvs. `*` ved `Skillful` og `Versatile`.
3. **`Skillful` – valgmuligheder & scroll:**
   - Man skal kunne vælge mellem **ALLE** skills (lige nu kan man kun vælge mellem 4).
   - Der mangler: `Acrobatics`, `Animal Handling`, `Arcana`, `Athletics`, `Deception`, `History`, `Intimidation`, `Investigation`, `Medicine`, `Nature`, `Performance`, `Religion`, `Sleight of Hand` og `Survival`.
   - Boksen skal være **scrollable**.
4. **`Versatile` – valgmuligheder, beskrivelse & `Skilled`-feat:**
   - Under `Versatile` (tidl. *"Versatile origin feat"*) mangler valgmuligheder: **Alle feats undtagen `"Ability Score Improvement"`** skal være tilgængelige, **inklusiv homebrew feats**.
   - Hvis man vælger `"Skilled"` som origin feat (hvor man kan vælge 3 skills eller tools), skal man kunne vælge sine proficiencies **med det samme** *(se "Feat Descriptions" for opsætning)*.
   - Når man vælger sin `Versatile` origin feat, skal der vises en beskrivelse af, hvad den feat gør — ikke kun ved hover under valg, men også når man har valgt den. Beskrivelsen skal dukke op **under boksen som en collapsible**.
5. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Elf

1. **Navneændring:**
   - `"Keen senses skill"` skal rettes til `"Keen senses"`.
2. **Manglende species feature: `Elven Lineage Spells`:**
   - Brugeren skal vælge, hvilken **Stat** (spellcasting ability) de vil bruge til de spells, de får gennem deres lineage (fx hvis man spiller en class uden spells, men stadig får spells gennem sin race).
3. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Orc

1. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Dwarf

1. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Tiefling

1. **`Fiendish Legacy` – ændrede hover-tekster i infoboksene:**
   - **Abyssal:** `You are resistant to poison damage, and you gain the cantrip Poison Spray.`
   - **Chthonic** *(stavet `Chtonic` i FigJam)*: `You are resistant to necrotic damage, and you gain the cantrip Chill Touch.`
   - **Infernal:** `You are resistant to fire damage, and you gain the cantrip Fire Bolt.`
2. **`Fiendish Legacy` – collapsible/dropdown under boksen efter valg:**
   - **Abyssal:**
     - Oversigt: `You are resistant to poison damage, and you gain the cantrip Poison Spray. Gain higher level spells at lv 3 and 5`
     - Dropdown-tekst:
       - `Level 3: You gain the spell Ray of Sickness`
       - `Level 5: You gain the spell Hold person`
   - **Chthonic** *(stavet `Chtonic` i FigJam)*:
     - Oversigt: `You are resistant to necrotic damage, and you gain the cantrip Chill Touch. Gain higher level spells at lv 3 and 5`
     - Dropdown-tekst:
       - `Level 3: You gain the spell False Life.`
       - `Level 5: You gain the spell Ray of Enfeeblement`
   - **Infernal:**
     - Oversigt: `You are resistant to fire damage, and you gain the cantrip Fire Bolt. Gain higher level spells at lv 3 and 5`
     - Dropdown-tekst:
       - `Level 3: You gain the spell Hellish Rebuke.`
       - `Level 5: You gain the spell Darkness`
3. **Manglende species feature: `Fiendish Legacy Spells`:**
   - Brugeren skal vælge, hvilken **Stat** de vil bruge til de spells, de får gennem deres lineage (fx hvis man spiller en class uden spells, men stadig får spells gennem sin race).
4. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog). *(Note: står opført to gange under Tiefling i FigJam.)*

---

## Species – Dragonborn

1. **Manglende `Draconic Ancestry`-valgmuligheder:**
   - Der mangler:
     - `Black (acid)`
     - `Brass (fire)`
     - `Bronze (lightning)`
     - `Copper (acid)`
     - `Red (fire)`
     - `White (cold)`
2. **Ændret beskrivelse for `Breath Weapon`:**
   - Oversigt: `Use an action to exhale a destructive energy`
   - Dropdown-tekst:
     > When you use an attack action, you can replace your attack with an exhalation of magical energy in either a 15-foot cone or a line that is 30 feet long and 5 feet wide.
     >
     > (you can choose the shape each time you use it)
     >
     > Each creature in the area must make a Dexterity saving throw (DC 8 + your CON modifier + your proficiency bonus). On a failed save, each creature affected takes 1d10 elemental damage based on your lineage. On a succesful save, each creature affected takes half damage.
     >
     > You can use your breath weapon a number of times equal to your proficiency bonus, and you regain all uses when you finish a longrest.
     >
     > Damage for your breathweapon increases at level 5 to 2d10, at level 11 to 3d10 and at lv 17 to 4d10
3. **Ændret beskrivelse for `Draconic Flight`:**
   - Oversigt: `At level 5 sprout spectral wings for 10 minutes - Once pr. long rest.`
   - Dropdown-tekst:
     > At level 5 you can use a bonus action to conjure spectral wings that temporarily give you flight for 10 minutes, until you retract the wings (no action required) or if you are incapacitated. You can use this trait once pr. long rest, and regain it after finishing a longrest.
     >
     > Your wings seem to be made of the same elemental energy as your breathweapon
     >
     > Your fly speed is equal to your walking speed.
4. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Gnome

1. **Ændret hover-beskrivelse for `Rock Gnome`:**
   - `Know Mending and Prestidigitation. You can create a tiny clockwork device with Prestidigitation`
2. **Dropdown under boksen efter valg af lineage:**
   - **Forest Gnome:**
     - Oversigt: `You know the cantrip Minor illusion. You know the spell Speak with Animals`
     - Dropdown-tekst:
       > You always have Speak with Animals prepared. You can cast the spell without using a spell slot up to a number of times equal to your proficiency bonus, and you regain all uses after you finish a long rest.
   - **Rock Gnome:**
     - Oversigt: `You know the cantrips Mending and Prestidigitation. You can spend 10 minutes casting Prestidigitation to create a Tiny Clockwork Device (AC 5, 1 HP).`
     - Dropdown-tekst:
       > When you create a device, you have to determine it’s function by choosing one effect from Prestidigitation. The device produces the effect whenever you or another creature use a bonus action to activate it through touch.
       >
       > You can have 3 creations in existance at a time. They fall apart either after 8 hours after their creation, or if you dismantle them.
3. **Manglende species feature: `Gnomish Lineage Spells`:**
   - Brugeren skal vælge, hvilken **Stat** de vil bruge til de spells, de får gennem deres lineage (fx hvis man spiller en class uden spells, men stadig får spells gennem sin race).
4. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Goliath

1. **Manglende `Giant Ancestry`-valgmuligheder:**
   - Der mangler: `Fire’s Burn`, `Hill’s Tumble` og `Storm’s Thunder`.
2. **Info under boksen efter valg af ancestry:**
   - **Cloud’s Jaunt (Cloud Giant):**
     > As a bonus action, you can magically teleport up to 30 feet to an unoccupied space that you can see.
     >
     > you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest
   - **Fire’s Burn (Fire Giant):**
     > When you hit a target with an attack and deal damage to it, you can also deal 1d10 fire damage to the target.
     >
     > you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest
   - **Frost’s Chill (Frost Giant):**
     > When you hit a target with an attack and deal damage to it, you can also deal 1d6 cold damage to the target. Frost’s Chill also reduces the creatures movement by 10 feet until the start of your next turn
     >
     > you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest
   - **Hill’s Tumble (Hill Giant):**
     > When you hit *(stavet `git` i FigJam)* a large or smaller creature with an attack, and deal damage to it, you can make your target prone
     >
     > you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest
   - **Stone’s Endurance (Stone Giant):**
     > When you take damage, you can use your reaction to negate the damage taken. Roll 1d12 + your Con modifier, and reduce the damage by that total.
     >
     > you can use the chosen benefit a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest
   - **Storm’s Thunder (Storm Giant):**
     - *(Aftalt: Bruger officiel 2024 SRD 5.2-beskrivelse — reaction når en skabning inden for 60 ft giver dig skade: 1d8 thunder damage, antal gange = Proficiency Bonus pr. Long Rest.)*
3. **Ændret dropdown-tekst for `Large Form`:**
   > At character lv 5 you can use a bonus action to change your size to large, if you are in a big enough space. The transformation lasts for 10 minutes, or until you end it (no action required).
   >
   > For the duration of the effect you gain advantage on any checks using Strength, and your speed increases by 10 feet. You can only use this 1 time pr. long rest, you regain it after you finish a long rest.
4. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Species – Halfling

1. **Manglende species feature: `Naturally Stealthy`:**
   > You can take the Hide action even when you are obscured only by a creature that is at least one size larger than you.
2. **Manglende species feature: `Language`** (Common som default + 2 ekstra sprog fra listen, inkl. homebrew-sprog).

---

## Tilføjet fra FigJam (`134:944` – Feat Descriptions til `Versatile`)

Disse beskrivelser og valg skal understøttes, når man vælger en feat under Human `Versatile` (og i feat-oversigterne):

1. **`Skilled`:**
   - Beskrivelse: `You gain proficiency in 3 skills or tools of your choice.` + `Repeatable: You can take this feat more than once.`
   - **UI-opsætning:**
     - **3 bokse** med default-tekst `"Choose a skill or tool"`.
     - Klik åbner en **scrollable dropdown** med alle skills og tools.
     - **Duplikat-filtrering:** Hvis brugeren allerede har proficiency i en skill/tool (fx `Perception` fra `Skillful` eller fra en af de andre `Skilled`-bokse), må den **ikke** optræde som valgmulighed igen.
2. **`Alert`:**
   - *Initiative Proficiency:* Add proficiency bonus to initiative.
   - *Initiative Swap:* Swap initiative with one willing ally immediately after rolling initiative (unless either is incapacitated).
3. **`Magic Initiate` (Cleric / Druid / Wizard):**
   - *Two Cantrips:* Vælg 2 cantrips fra den valgte klasses spell list + vælg spellcasting modifier (`Intelligence`, `Wisdom` eller `Charisma`) med hjælpeteksten til nybegyndere.
   - *Lv 1 Spell:* Vælg 1 level 1 spell fra samme liste (altid prepared, 1x gratis pr. long rest, kan også bruge spell slots).
   - *Spell Change* (kan udskiftes ved level up) + *Repeatable* (skal vælge en anden spell list).
4. **`Savage Attacker`:**
   - Once per turn when you hit a target with a weapon, reroll the weapon's damage and choose either roll.
5. **`Grappler`** *(Prerequisite: Character lv 4+, Strength or Dexterity 13+)*:
   - *Ability Score Increase:* Boks med default `"Choose DEX or STR"` og mulighederne `"+1 STR"` og `"+1 DEX"` (max 20).
   - *Punch and Grab*, *Attack Advantage*, *Fast Wrestler*.
6. **`Epic Boons`** (`134:946`, Prerequisite: Character lv 19):
   - *Boon of Combat Prowess*, *Boon of Dimensional Travel*, *Boon of Fate*, *Boon of Irresistible Offense*, *Boon of Spell Recall*, *Boon of Truesight*, *Boon of the Night Spirit* (alle +1 ability score op til max 30 + deres respektive boon-tekst).

*(Note: FigJam-noden indeholder nu også `Origins` (`134:948`) med Acolyte, Criminal, Folk Hero, Noble, Sage og Soldier — disse hører til Step 3 Background, ikke Step 1 Species.)*

