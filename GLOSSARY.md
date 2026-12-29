# Cat Feeding

Setting how much pellets and wet food each cat gets per day, counted in calories, with Royal Canin's feeding guides suggesting a calorie target.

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
One animal being fed, with its own **Calorie target** and **Morning share**, eating any number of kinds of **Pellets** and any number of kinds of **Wet food**. A **Cat** may eat no **Pellets** at all (wet food only, after a dental surgery for example).

**New Cat**:
A **Cat** added in a **Try-out** and not yet in the saved **Settings file**. Until its first Save, its **Calorie target** follows the **Suggested calorie target**: each change that moves the suggestion moves the target, and a target typed by hand stays until the suggestion changes again.

**Pellets**:
Dry food, measured in grams. Each pellet food a **Cat** eats has its own daily grams, set by the **Owner**.
_Avoid_: Dry food, kibble, croquettes

**Wet food**:
Canned food, served only in **Can** fractions. Each **Wet food** a **Cat** eats has its own daily number of **Cans** and its own **Serving time**.
_Avoid_: Mou, loaf, pâté

**Can**:
One tin of a **Wet food**, of the size set for that food (85 g for both foods in use today). A **Cat**'s daily amount of each **Wet food** is counted in quarter-can steps, with no upper limit (none, a quarter, a half, three quarters, one, one and a quarter...).

**Serving time**:
When one **Wet food** or one pellet food is served: at both **Meals**, at the morning **Meal** only, or at the evening **Meal** only. A **Wet food** at both **Meals** is split by the **Morning share** to the nearest quarter-**Can**, a half going to the morning; the pellet foods at both **Meals** make up each **Meal**'s part of the **Morning share**. A pellet food starts at both **Meals**, a **Wet food** at the evening **Meal** only.

**Can step**:
One quarter-**Can** more or less of one **Wet food** a day, never below none. It moves the **Pellets** to keep the **Day's calories** as they were just before it, each pellet food in proportion to its own calories, never below 0 g.

**Activity level**:
Royal Canin's classification of a cat as low, normal or high activity: the columns of a **Feeding guide** organised by activity. "Medium" in Royal Canin's product book means normal.

**Measured weight**:
What the animal weighs on a scale, optionally recorded for a **Cat** as a single latest value. It never changes a ration; it only feeds the **Guide calories**. Never say "weight" alone.
_Avoid_: Actual weight, real weight

**Feeding guide**:
Royal Canin's published table for one food, giving the grams per day when that food is the only one fed. Its rows are weights; its columns are either **Activity levels** or something else the guide names (a weight-loss phase, for example). Each food of a **Cat** is read in one of them, its **Guide column**. A food may have none: its **Calorie figure** is then all the page knows of it.
_Avoid_: Stats, program table

**Guide column**:
The column of a food's **Feeding guide** chosen for one **Cat**: an **Activity level**, or another column the guide names. Each food of a **Cat** has its own; it only feeds that food's **Guide calories**.

**Food catalog**:
The set of foods the page knows, each with its **Calorie figure**, its full **Feeding guide** when it has one, and its **Can** size for a **Wet food**. A **Cat** can only eat foods from it.
_Avoid_: Stats, food list

**Calorie figure**:
The energy of one food as Royal Canin publishes it, in whole kcal ME per kg as fed. Where its sources disagree, the figure from the same source as its **Feeding guide**.

**Settings**:
Everything chosen for a **Cat**: its **Measured weight** (if recorded), the **Guide column** of each food, **Morning share**, its **Calorie target** (if set), its foods, with the daily grams and the **Serving time** of each **Pellets**, and for each **Wet food** its daily number of **Cans** and its **Serving time**. Kept apart from the **Food catalog**.

**Settings file**:
The file named `Matagot settings.json` in the **Owner**'s Google Drive that holds the **Settings** of every **Cat**, in the order the **Cats** are shown, with the version of its format. Kept as readable text, so it outlives the page. When several exist, the most recently modified one is used and the **Owner** is told. Older formats held, for each **Cat**, a Reference weight (a row of its foods' **Feeding guides**); the oldest also held a Portion size (a whole percent of the guides' grams at that row for the whole day) and a Share for each **Pellets** (whole percents adding up to 100), and are read as the **Former Cat** and converted to daily grams of each **Pellets**. Older formats also held each **Wet food**'s **Cans** at each **Meal**, with a **Morning share** of the **Pellets** only, and are read as the **Cat with Meal Cans**: they open with each **Wet food**'s daily **Cans** and **Serving time**, and the **Morning share** of the whole day their **Meals** gave. Older formats also held one **Activity level** per **Cat** for all its foods: each food whose guide is by activity opens with that level as its **Guide column** when its guide gives it on every row, else the first column its guide gives on every row; a food whose guide names its columns keeps the column it had when its guide gives it on every row, else takes the first column its guide gives on every row; they are read as the **Cat with Activity level**. Older formats held no **Serving time** for a pellet food: they open with every pellet food at both **Meals**, so every **Cat**'s **Meals** are as before. An older file opens without its Reference weights and is written in the current format at the next Save.
_Avoid_: Config, save file

**Former Cat**:
A **Cat** as a **Settings file** of a format before daily grams holds it (for example a Portion size and Shares for Cat A's **Pellets**), its **Wet foods** held as in a **Cat with Meal Cans**. It is only read, to be converted into a **Cat**; it is never written back.

**Cat with Meal Cans**:
A **Cat** as a **Settings file** of a format before **Serving times** holds it, after daily grams: each **Wet food** has its **Cans** at each **Meal**, and the **Morning share** splits only the **Pellets**. It is only read, to be converted into a **Cat with Activity level** first, then into a **Cat**; it is never written back.

**Cat with Activity level**:
A **Cat** as a **Settings file** of a format before each food's **Guide column** holds it: one **Activity level** for all its foods whose guide is by activity, and its **Pellets** are read with no **Guide column**. It is only read, to be converted into a **Cat**; it is never written back.

**Try-out**:
**Settings** shown on the page that differ from the saved ones: the tiles follow them at once, the **Settings file** only at Save. Cancel or a reload brings back the saved **Settings**.

**Revision**:
The store's mark of one saved state of the **Settings file**. A save carries the **Revision** it opened, and is refused when the file is no longer at it.
_Avoid_: Version (that is the format version of the **Settings file**)

**Ration**:
What a **Cat** is served in a day, from its **Settings** and the **Food catalog**: the grams of each **Pellets** at each **Meal**, and the **Cans** of each **Wet food** at each **Meal**.

**Day's calories**:
The calories of everything a **Cat** is served in a day: each food's grams times its **Calorie figure**, added up, in whole kcal.

**Food's calories**:
The calories of one food a **Cat** is served in a day, in whole kcal: its grams times its **Calorie figure**. Each is rounded on its own, so their sum may differ from the **Day's calories** by up to half a kcal per food.

**Calorie target**:
The daily calories a **Cat** is meant to eat, in whole kcal, set by the **Owner** and saved in its **Settings**: the baseline its **Day's calories** are compared with. "x% of target" is a food's calories, or the **Day's calories**, over it, in whole percent. It never changes an amount. A **Cat** may have none.

**Guide calories**:
The daily calories one food's **Feeding guide** gives a **Cat** fed that food alone, read at its **Measured weight** on the straight line between the guide's rows, and beyond them on the line through the two nearest rows, marked as an estimate.

**Suggested calorie target**:
The **Calorie target** at which a **Cat**'s day would be exactly Royal Canin's recommendation for its **Measured weight**, each food keeping its share of the **Day's calories**. Advice only: it becomes the **Calorie target** only if the **Owner** accepts it, except for a **New Cat**, which takes it until its first Save. Marked as an estimate when one of its foods' **Guide calories** is.

**Ration notice**:
The one line under a **Cat**'s **Meal** tiles, when there is something to say: no food chosen, or the error of a food that has left the **Food catalog**.

**Meal**:
One of the two feedings of the day: morning or evening.

**Morning share**:
The part of a **Cat**'s **Day's calories** given at the morning **Meal**, as a whole percentage; the evening **Meal** gets the rest. Every food whose **Meal** is fixed is placed first (each **Wet food**, and each pellet food at one **Meal** only), and the pellet foods at both **Meals** make up the difference; when the foods whose **Meal** is fixed outweigh one **Meal**'s part, the pellet foods at both **Meals** all go to the other **Meal** and the split is as near as it can be. When no food is served at both **Meals**, the **Serving times** alone set the split: the **Morning share** keeps its value and is saved as it is.
_Avoid_: Split ratio, morning ratio
