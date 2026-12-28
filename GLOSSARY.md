# Cat Feeding

Working out how much pellets and wet food each cat gets per day, using Royal Canin's feeding guides as the reference.

## Language

**Owner**:
The one person who feeds the **Cats** and uses the page. Only the **Owner** sees anything past **Sign-in**.
_Avoid_: User, admin

**Sign-in**:
The **Owner** proving who they are with their Google account before the page shows anything about the **Cats**.
_Avoid_: Login, log in

**Date to sign in by**:
Six months after the latest **Sign-in**, shown on the home screen. Google deletes the page's client (its registration with Google) when it goes six months unused, that is without a **Sign-in**.
_Avoid_: Expiry date

**Cat**:
One animal being fed, with its own **Reference weight**, **Activity level**, **Portion size** and **Morning share**, eating any number of kinds of **Pellets** and any number of kinds of **Wet food**. A **Cat** may eat no **Pellets** at all (wet food only, after a dental surgery for example).

**New Cat**:
A **Cat** added in a **Try-out** and not yet in the saved **Settings file**. Until its first Save, each change of its **Measured weight**, **Activity level** or foods moves it to the **Reference weight** nearest its **Measured weight** and to the **Suggested portion size**, or to 100% when there is none, and its **Calorie target** follows the **Suggested calorie target**. A **Reference weight** or **Portion size** set by hand stays until one of those changes again.

**Pellets**:
Dry food, measured in grams.
_Avoid_: Dry food, kibble, croquettes

**Wet food**:
Canned food, served only in **Can** fractions. Each **Wet food** a **Cat** eats has its own number of **Cans** at each **Meal**, so it can be served in the morning, in the evening, or both.
_Avoid_: Mou, loaf, pâté

**Can**:
One tin of a **Wet food**, of the size set for that food (85 g for both foods in use today). A **Cat**'s amount at each **Meal** is counted in quarter-can steps, with no upper limit (none, a quarter, a half, three quarters, one, one and a quarter...).

**Can step**:
One quarter-**Can** more or less of one **Wet food** at one **Meal**, never below none.

**Activity level**:
Royal Canin's classification of a **Cat** as low, normal or high activity, which selects a column of a **Feeding guide** that is organised by activity. "Medium" in Royal Canin's product book means normal.

**Reference weight**:
The weight row of the **Feeding guide** a **Cat** is assigned: a chosen row that every one of its foods publishes, not the animal's measured weight. Never say "weight" alone: say **Reference weight** or **Measured weight**.
_Avoid_: Real weight

**Measured weight**:
What the animal weighs on a scale, optionally recorded for a **Cat** as a single latest value. It never changes a ration; it only feeds the **Suggested portion size** and the **Guide calories**. Not to be confused with **Reference weight**.
_Avoid_: Actual weight, real weight

**Feeding guide**:
Royal Canin's published table for one food, giving the grams per day when that food is the only one fed. Its rows are weights; its columns are either **Activity levels** or something else the guide names (a weight-loss phase, for example), in which case the column is chosen when the food is given to the **Cat**.
_Avoid_: Stats, program table

**Food catalog**:
The set of foods the page knows, each with its **Calorie figure**, its full **Feeding guide** (and its **Can** size for a **Wet food**). A **Cat** can only eat foods from it.
_Avoid_: Stats, food list

**Calorie figure**:
The energy of one food as Royal Canin publishes it, in kcal ME per kg as fed. Where its sources disagree, the figure from the same source as its **Feeding guide**.

**Settings**:
Everything chosen for a **Cat**: its **Reference weight**, **Measured weight** (if recorded), **Activity level**, **Portion size**, **Morning share**, its **Calorie target** (if set), its foods with their **Shares**, and for each **Wet food** the number of **Cans** at each **Meal**. Kept apart from the **Food catalog**.

**Settings file**:
The file named `Matagot settings.json` in the **Owner**'s Google Drive that holds the **Settings** of every **Cat**, in the order the **Cats** are shown, with the version of its format. Kept as readable text, so it outlives the page. When several exist, the most recently modified one is used and the **Owner** is told.
_Avoid_: Config, save file

**Try-out**:
**Settings** shown on the page that differ from the saved ones: the tiles follow them at once, the **Settings file** only at Save. Cancel or a reload brings back the saved **Settings**.

**Revision**:
The store's mark of one saved state of the **Settings file**. A save carries the **Revision** it opened, and is refused when the file is no longer at it.
_Avoid_: Version (that is the format version of the **Settings file**)

**Ration**:
What a **Cat** is served in a day, worked out from its **Settings** and the **Food catalog**: the grams of each **Pellets** at each **Meal**, and the **Cans** of each **Wet food** at each **Meal**.

**Day's calories**:
The calories of everything a **Cat** is served in a day: each food's grams times its **Calorie figure**, added up, in whole kcal.

**Calorie target**:
The daily calories a **Cat** is meant to eat, in whole kcal, set by the **Owner** and saved in its **Settings**: the baseline its **Day's calories** are compared with. It never changes an amount. A **Cat** may have none.

**Guide calories**:
The daily calories one food's **Feeding guide** gives a **Cat** fed that food alone, read at its **Measured weight** on the straight line between the guide's rows, and beyond them on the line through the two nearest rows, marked as an estimate.

**Suggested calorie target**:
The **Calorie target** at which a **Cat**'s day would be exactly Royal Canin's recommendation for its **Measured weight**, each food keeping its share of the **Day's calories**. Advice only: it becomes the **Calorie target** only if the **Owner** accepts it, except for a **New Cat**, which takes it until its first Save.

**Day's percentage**:
How much of its **Programs** a **Cat**'s day makes, as a whole percentage, set against its **Portion size**: the **Wet food**'s part plus what is left for **Pellets**, or the **Wet food**'s part alone for a **Cat** with no **Pellets**.

**Over target**:
A day whose **Wet food** alone makes more than the **Portion size**. The **Pellets** fall to 0 g and the page warns with the **Day's percentage**; nothing is blocked.

**Nearest Can count**:
For a **Cat** with no **Pellets** and exactly one **Wet food**, the number of quarter-**Cans** a day whose **Day's percentage** is nearest its **Portion size**. A hint only.

**Ration notice**:
The one line under a **Cat**'s **Meal** tiles, when there is something to say: **Over target**, no **Pellets** (with the **Nearest Can count** when there is one), no food chosen, or the error of a food with no **Program**.

**Program**:
The daily amount one food's **Feeding guide** prescribes for one **Cat**: the reference every ration is expressed against. A **Cat** has one **Program** per food it eats.

**Portion size**:
The share of its **Program** a **Cat** is actually fed, as a whole percentage, covering the whole day (each food counted against its own **Program**, then added up) and tuned to keep its weight stable. 100% is exactly Royal Canin's recommendation for the **Cat**'s **Reference weight**.
_Avoid_: Ratio (the word used in tickets written before "Page layout"), distribution, diet percentage

**Suggested portion size**:
The **Portion size** that would match Royal Canin's recommendation for a **Cat**'s **Measured weight**, when that weight lies within the rows of its **Feeding guides**. Advice only: it becomes the **Portion size** only if the owner accepts it, except for a **New Cat**, which takes it until its first Save.
_Avoid_: Proposed ratio, computed ratio

**Meal**:
One of the two feedings of the day: morning or evening.

**Morning share**:
The part of a **Cat**'s daily **Pellets** given at the morning **Meal**, as a whole percentage; the evening **Meal** gets the rest. It concerns **Pellets** only, never **Wet food**. Not to be confused with **Share**.
_Avoid_: Split ratio, morning ratio

**Share**:
The part of a **Cat**'s daily **Pellets** that comes from one pellet food, when it eats several. A **Cat**'s shares add up to 100%.
_Avoid_: Distribution, mix
