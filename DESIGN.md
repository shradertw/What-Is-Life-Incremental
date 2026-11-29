# Life Incremental — Design Doc (working title)

Nov 23, 2026 · @Thomas Shrader

## Overview

A life sim presented as an incremental game. The surface is a money counter and buy buttons; underneath, a human life runs from childhood allowance through jobs, family and death. Income plateaus within every stage of life, so progress comes from choosing when and where to move on. Each move reshapes three meters (Health, Energy, Happiness), and personality traits chosen at the start tilt how much each action costs or pays.

Assumed scope for this draft: single-player, browser-based (JavaScript), grounded tone with light humor. All three are open to change (see Open questions).

### Design pillars

1. **Growth has a cost.** Every income multiplier draws from at least one meter. The optimal build is a balance point that shifts with age.
2. **Every stage stagnates.** Income in a stage approaches a ceiling, and meters drift while the player sits there. Moving on is the main progression lever.
3. **Moving on can mean moving down.** A lower-paying job, or walking away from job and home, is a valid transition when meters and traits favor it.
4. **Small differences compound.** Traits produce effects of a few percent per action. Over a full life those percentages diverge into visibly different outcomes.
5. **The life sim stays disguised.** The UI reads as a plain incremental: numbers, buttons, terse labels. Life-sim depth surfaces through consequences and is never explained.
6. **Systems reveal themselves.** Taxes, trait effects and stagnation start partly hidden and become legible through play and specific upgrades.
7. **Every ending feeds the next.** Failure states and death convert into carryover or Legacy, so a bad life still advances the account.

### Player arc

Most players start by maximizing money, the fast and visible game. Raising Happiness and Contentment is the slower, long-term game. The intended arc: over later runs, players shift toward Contentment because the system rewards it, never because text tells them to. Proposed levers: Contentment weighs heavily in rebirth carryover; money hits stage ceilings; the therapist reveal shows the gap between felt Happiness and actual Contentment. A pure money strategy remains a valid way to win. There are multiple win states: what a wealthy player does with their fortune shapes the society they leave behind, from a dystopia built on exploitation to a near-utopia funded by philanthropy. Happiness and Contentment likewise have many routes.

## Core loop

The player converts meters into money, spends money on upgrades that raise income or restore meters, and ages forward until a prestige event resets part of the run.

**Moment to moment (seconds)**

1. Income ticks in from active sources (job, chores, business).
2. Meters drift: Energy drains with work, Happiness drifts toward a trait-defined baseline, Health decays slowly with age and strain.
3. The player clicks for bonus work (costs Energy) or rests (restores Energy, pauses active income).

**Session (minutes)**

1. Buy upgrades: income producers, efficiency tools, wellbeing purchases, lifestyle items with upkeep.
2. Respond to events: job offers, illness, raises, relationship opportunities.
3. Watch meter trends and correct before a failure threshold.

**Run (hours)**

1. Advance through life stages, each unlocking new income sources and new costs.
2. Trigger prestige events (job change, marriage, child, office, death) for layer-specific currency.
3. Spend prestige currency on permanent bonuses and start the next segment stronger.

## Presentation and pacing

The screen grows as the life does: it opens as one number and one button, and each new kind of play adds a tab when reached.

| Stage | Kind of play | New tab or panel |
| --- | --- | --- |
| Child | Clicking | Allowance button, money counter |
| Teen | Scheduling | Routines |
| Young adult | Balancing | Classifieds, pay stub |
| Adult | Managing | Household, hired help |
| Late life | Shaping | Legacy and society influence |

References: Magic Research and Magic Research 2 (slow start, manual action alongside automators, tabs unlocking with progress); A Dark Room (gradual reveal). Open: text and buttons only, or added visuals such as a background street scene.

## Automation and choices

The game opens like a standard incremental: one number and a button that performs a job. Repetitive actions become automated; decisions never do.

### Automation as habit

- Allowance is passive from the start.
- Chores and jobs begin as clicks and become automatic through repetition or routine upgrades.
- When automation unlocks for each income source is undecided.

### Routines

Every automated chore and job is a routine with an on/off switch and a frequency (dishes weekly, vacuuming monthly; a job at 8 hours a day, 5 days a week). Each run costs Energy and applies trait-dependent effects that can diverge: a chore may lower Happiness in the moment yet raise Contentment for a player who values a clean home. A job's pay can lift immediate Happiness without raising Contentment. Switching a job off means quitting it (tentative).

Neglected chores grant no bonus; the player only avoids their Energy cost. Over time, a neglected home lowers Happiness for every build, with traits setting how quickly it bites (proposal).

Routines can be paid for in Energy or money. Early routines cost Energy and earn little or no money. With wealth, the player hires help (cleaning service, maid, workers) to run routines for money in place of Energy. Open: whether some traits lose Contentment from outsourcing work they value doing themselves.

#### Frequency and saturation

The more often an activity is done, the less Contentment each run gives and the more Energy or Happiness it costs (hedonic adaptation). Each activity carries a hidden saturation value that rises with every run and recovers between runs. There is no hard floor; a frequent activity settles at a low average gain, a rare one keeps a high gain per run. Outsourcing a loved activity (a cook hiring a chef) lowers Contentment for builds that value doing it.

```latex
g = g_0 \cdot (1 - s), \quad s \leftarrow s + \sigma (1 - s) \text{ per run}, \quad s \leftarrow s \cdot e^{-\lambda t} \text{ between runs}
```

g = Contentment gained per run; g\_0 = base gain set by traits; s = saturation (0–1); σ = saturation per run; λ = recovery rate. Daily dessert keeps s high and g near its low average; monthly dessert lets s recover, so each run gives a large gain.

### Choices

| Type | Behavior | Examples |
| --- | --- | --- |
| Offer | Waits as a card while the player is idle; some types may expire | Job offers, hiring an accountant |
| Forced decision | Time stops: no income, no meter change, until the player chooses | Major and catastrophic events, life events |

Choices are presented lightly, especially early: few at a time, short text, and forced decisions kept rare in the first stages.

### Classifieds

Player-driven choices live in a Classifieds menu that replaces a conventional upgrade shop. It lists jobs, classes (piano, acting), housing and services (accountant), each with a price and an apply or buy action.

- **Permanent listings:** always available at any age, such as music classes.
- **Society-dependent listings:** availability and prices shift with the hidden society meters. A struggling society lists illicit options such as pickpocketing classes; a thriving one lowers prices and may add exclusive listings (proposal: free community classes, arts grants, sabbaticals).
- **Rotation:** non-permanent listings change over time, so what is available varies.
- **Style:** short listings, no explanatory text.

### Skills and careers

Classes raise a hidden skill level and give immediate meter effects (piano lessons raise Happiness). Once a skill is high enough, related career listings appear in the Classifieds (piano teacher, session musician). Illicit classes such as pickpocketing build toward a criminal path the same way, available mainly in struggling societies.

### Career screen (optional, undecided)

A possible background screen offering templated career moves. The move types are the same for every skill; the active skill fills in their specifics.

| Move type | Piano | Acting |
| --- | --- | --- |
| Showcase | Play a recital | Audition for a play |
| Teach | Give lessons | Coach students |
| Advance | Join an orchestra | Land a lead role |
| Go independent | Release an album | Start a theater troupe |

Whether this screen ships, or careers live only in the Classifieds, is undecided.

## Household and Management

People in the player's life live in two tabs. **Household** holds home life: family (if any) and home hires such as a maid or cook. **Management** holds staff under the player at work. Every hire is a small relationship with its own terms, and how the player treats them decides whether they stay.

### Hire terms

- **Schedule:** how often or how many hours they work.
- **Pay:** what the player offers.
- **Asking:** what they want to be paid. Hidden early.
- **Quality:** how well they do the work. Hidden early. For staff at work this is an abstract productivity value with no real-world units.

### Behavior

- **Satisfaction:** a hidden value per hire. It rises when pay meets or beats asking and the schedule is fair, and falls when they are underpaid or overworked.
- **Leaving:** low satisfaction ends in a resignation. Losing a hire costs Happiness, and hiring a replacement costs Happiness again (the hassle).
- **Price and quality:** cheaper hires tend to do worse work. The link is loose, so a cheap, skilled hire is possible and rare.
- **Effect:** a maid's quality sets how much of the mess each visit clears; a worker's quality multiplies their output.

### Visibility progression

Hiring follows the same pattern as meter visibility: blind at first, then clearer through upgrades. Upgrade names are proposals.

| Phase | What the player sees | How hiring works |
| --- | --- | --- |
| Early | Name only | One button ("Hire a maid"); quality and asking are a random draw |
| Mid (references, agency) | Rough quality (low, mid, high) and asking price | Choose from 2–3 candidates in Classifieds |
| Late (staffing service, HR) | Exact quality and satisfaction trend | Post a listing and search; fire and replace freely |

### Tabs

| Tab | Unlocks (proposal) | Contains | Levers |
| --- | --- | --- | --- |
| Household | Moving out | Family members, home hires (maid, cook, gardener, nanny), the state of the home | Family: time together, the allowance paid to a child; hires: schedule, pay |
| Management | First staff member at work | Staff under the player | Hours, pay; abstract productivity |

Family members carry no hire terms: no asking price, quality or resignation. Their satisfaction shows only through events and Happiness. A player with no family still has a Household tab holding their home and any hires.

### Family and household life (potential)

Unsettled ideas, kept here as candidates.

- **Family routines:** time with each family member is a routine with a frequency, like a chore. It draws on the same Energy budget as work and chores, so a demanding job crowds out family on its own.
- **Hidden meters:** spouse and children each carry their own hidden Happiness and Energy.
- **Arguments:** part of the forced-events system. They can happen at any Happiness level; lower family Happiness raises both their frequency and their average intensity, and each argument lowers Happiness further.
- **Breaking points:** also forced events (a spouse leaving, a child running away). Always possible, increasingly likely as family Happiness falls.
- **Good family events:** the same system rolls positive events (counseling, a vacation, a good day together). These are the way out of a bad stretch.
- **Hired help:** home hires carry the same kinds of hidden meters, and close or long relationships can turn into unexpected romances with good or bad outcomes.

Decision (for now): good-event odds hold steady as family Happiness falls. Outcomes come from multipliers and luck; traits and other modifiers can tilt the odds.

### Doing it yourself

Any delegated task can still be done by hand, as in Magic Research, where manual clicking stays available after automators. Doing an enjoyed task yourself keeps its contentment; delegating it gives that contentment up.

### Open

- What family interactions does Household offer beyond time together and a child's allowance?
- Do hires age, improve with tenure, or get poached?

## Resources

Money is the score; the three meters are the constraints. Each meter runs 0–100 and operates on a different timescale, so neglect shows up at different speeds.

| Resource | Timescale | Drained by | Restored by | Effect on income | At zero |
| --- | --- | --- | --- | --- | --- |
| Money ($) | — | Purchases, upkeep, taxes, debt interest | Income sources | Score; funds upgrades | Debt state (see Failure states) |
| Energy | Minutes (short) | Active work, clicking, commuting, caregiving | Rest, sleep upgrades, vacations | Caps active work rate; below 20, active income ×0.5 | Burnout: forced rest |
| Happiness | Hours (medium) | Overwork, unfulfilling jobs, isolation, debt | Hobbies, relationships, purchases that match traits | Global efficiency multiplier ×0.6 to ×1.3 | Slump: upgrades go dormant |
| Health | Life (long) | Age, sustained low Energy, risky jobs, poor lifestyle | Healthcare, exercise, diet upgrades | Sets sick-day chance and remaining lifespan | Death (early prestige) |

### Energy as the cost of activity

Energy is the cost of jobs, chores, activities and hobbies, including automated ones. Each activity's Energy cost is fixed; what changes is available Energy. Capacity shifts with age, and standing commitments (job, commute, children) reserve part of it, so the same chore feels heavier in adulthood because less Energy is free.

### Meter visibility

Meters affect play from the start, but the player sees them only indirectly at first. Precision is bought through in-world purchases, so min-maxing is possible but its long-term consequences are learned through play.

| Meter | Start | Broad view | Precise view |
| --- | --- | --- | --- |
| Health | Indirect cues | Find a health provider | Smartwatch (frequent readings) |
| Money | Counter only | Bank account (tracks wealth) | Accountant |
| Energy | Indirect cues | Planner (proposal) | Sleep tracker (proposal) |
| Happiness | Indirect cues | Journal or diary | Counselor or therapist (also reveals traits) |

Early cue for Happiness (idea): a smiley face, green and smiling when high, yellow and flat in the middle, red and frowning when low. Early readings may show perceived happiness, not the true value.

### Contentment (tentative)

Happiness is the weather; Contentment is the climate. Contentment is a slow, hidden measure of how well the life as a whole fits the player's traits. It runs from birth and can diverge from Happiness: a player can feel happy while deeply discontent, or unhappy while content overall.

- **Visibility:** hidden until late game; a counselor or therapist reveals it and the gap between perceived and actual wellbeing.
- **Early hint (idea):** a subtle color tint on the Happiness display, unexplained, that the player may wonder about before learning what it means.
- **Rebirth (idea):** a candidate for scoring a life at rebirth.

### Candidate additional meters

- **Social**: relationship strength; gates marriage quality and some job referrals. Would absorb part of what Happiness does today.
- **Reputation**: unlocks at career mid-tier; required for the politician prestige.
- **Time**: hours per in-game day as an allocation budget. Overlaps heavily with Energy; adding both risks redundancy.

Recommendation: ship with three meters, add Reputation alongside politics. Social and Time stay on the open-questions list.

## Life stages and income progression

Each stage is an income source with its own ceiling and meter profile. There is no clock: age advances only when the player transitions or a life event fires (see Prestige layers). A player can stay in a stage indefinitely, at the cost of stagnation. Taxes begin at adulthood.

| Stage | Age | Income sources | Unlocks | New costs |
| --- | --- | --- | --- | --- |
| Child | 6–12 | Allowance, piggy-bank interest, selling crafts | Chore list, savings jar | None |
| Teen | 13–17 | Chores for neighbors, lawn care, babysitting, tutoring | First tools (mower, bike), skill seeds | Gear upkeep, school Energy drain |
| Young adult | 18–25 | Entry-level job, side gigs | Education branch, renting, first relationships | Rent, taxes, commuting |
| Adult | 26–45 | Career tiers, promotions, side business, investments | Marriage, child, home ownership | Mortgage, childcare, lifestyle upkeep |
| Midlife | 46–64 | Senior roles, business ownership, politics | Public office, mentoring | Health decay accelerates |
| Retirement | 65+ | Pension, investments, public benefits | Legacy actions | Healthcare costs, Energy ceiling drops |

### Stagnation

Stagnation is the pressure that replaces a clock. It pushes the player toward a transition without forcing one.

- **Income ceiling:** each stage's income approaches a cap as its upgrades are bought (diminishing returns).
- **Plateau drift:** once income stops growing meaningfully, meters drift according to traits. Organized and Cautious builds gain Happiness from stability; Bold and Creative builds lose it to restlessness. Energy can recover as the routine becomes familiar.
- **Health decline:** Health falls slowly in real time whether or not age advances. Age and strain raise the rate. A player who never transitions still dies eventually.
- **Forced events:** random events of every size keep a stalled life from staying still (see Forced events).
- **Signal:** the counter's growth slows visibly. No message announces the plateau.
- **Exit:** the only way forward is a transition: upward, sideways or downward.

## Taxes and society

Taxes are the system the game was built around. From adulthood, a share of income drains into a hidden **Taxes Paid** meter. What that meter does depends on the player's wealth, income and tax ratio: it shifts the player's own Happiness, and it builds a hidden **Society wellbeing** meter that feeds back into gameplay.

### Taxes Paid meter

Three derived values drive every tax effect:

- **Wealth (W)** and **income (I)**, each measured against the society's median.
- **Tax ratio (r)**: taxes paid divided by gross income over a rolling window.

Two effects follow from these, and they scale differently:

- **Personal effect** scales with the tax ratio, softened by wealth. A high ratio hurts most when there is little wealth to cushion it.
- **Society effect** scales with the absolute amount paid. A wealthy, high-income player paying a high ratio moves society far more than anyone else.

| Wealth | Income | Tax ratio | Personal effect | Society effect |
| --- | --- | --- | --- | --- |
| Low | Low | High | Average Happiness falls | Small |
| High | High | Low | Happiness rises, then fades as the player adapts | Little or none |
| High | High | High | Small Happiness cost (proposal) | Society wellbeing rises steadily |
| Low | Low | Low | Neutral (proposal) | Little; public goods still benefit the player |

```latex
\Delta H_{tax} = -a \cdot \frac{r}{1 + W/W_0} + b \cdot (1 - r) \cdot A(t)
```

```latex
\frac{dS}{dt} = \beta \cdot T_{rate} - \delta \cdot S
```

A(t) = adaptation factor, starting at 1 and decaying toward 0 while the low-tax state lasts; S = Society wellbeing; T\_rate = taxes paid per minute; δ = slow decay, so society needs ongoing revenue.

### How society wellbeing shows up

Wellbeing stays unlabeled and surfaces through gameplay. Candidates, with the first three recommended as the core:

1. **Event weighting:** good forced events become more common and catastrophic ones rarer (safer roads, better hospitals). This ties taxes directly into the forced-events system.
2. **Ambient scene:** a background street or town changes gradually: more trees, lights, people, open shops. No text explains it.
3. **Next life:** the next life (as heir or new person) starts in the society the previous one left.
4. **Public goods:** the bonuses in the table below grow with wellbeing.
5. **Prices and wages:** service costs fall and base wages rise across all jobs.

### Multiple hidden society meters

Society is tracked as several hidden values in place of one wellbeing number. Each affects the player in small, invisible ways. Every level of every meter has both upsides and downsides; a healthy society changes the nature of its problems without eliminating them.

| Meter (candidate) | Upside when high | Downside when high (proposal) |
| --- | --- | --- |
| Safety | Fewer accidents and crime events | Stricter rules; risky jobs and ventures pay less or are restricted |
| Healthcare | Slower Health decline, cheaper treatment | Longer lives stretch savings; waits for some care |
| Prosperity | Higher base wages | Higher prices and cost of living |
| Education | Cheaper skills | More competition for good jobs |
| Social safety net | Floor under Happiness and money | Smaller payoff from risk; complacency drags Happiness for Bold builds |

Downsides affect builds differently through traits, so the same society suits some players and frustrates others.

### Dependence and influence

The forces acting on the player act on society at large in the same way, invisibly. While the player depends on what society offers (wages, services, safety), their Happiness, options and risks track the average citizen's. Once the player's resources exceed what society can provide, the direction flips: their choices start to move society's meters. The shift is gradual, with no threshold. Wealth sets the magnitude of the player's influence; the share paid back in taxes sets its direction. High wealth with a high tax contribution raises society's meters; high wealth with a low contribution lowers them.

### Financial-help choices

Hiring an accountant (or a money manager) is an optional purchase or a random offer during a life. Its cost scales with society and wages. The accountant lowers the player's tax rate and raises Happiness, sends less to society, and adds a chance of getting caught and losing wealth.

### Society ruleset

Each run takes place in a society defined by data:

- **Brackets:** income thresholds and marginal rates.
- **Spending allocation:** shares of revenue going to each public good.
- **Efficiency:** fraction of revenue that reaches services (0.6–0.95), so high taxes in an inefficient society return less.

### Public goods (hidden effects)

| Public good | Effect |
| --- | --- |
| Healthcare | Slows Health decay; lowers medical bills from illness events |
| Transit | Lowers commuting Energy cost |
| Education | Discounts skill and degree upgrades |
| Safety net | Floors Happiness and money during job loss |
| Parks and culture | Raises Happiness baseline |
| Infrastructure | Small global income multiplier |

Public-good strength scales with Society wellbeing, so it lags behind the taxes paid. Early in adulthood taxes feel like pure loss; the benefit accrues later.

### Reveal sequence

1. **Hidden:** taxes appear as a deduction line only. Taxes Paid and Society wellbeing are invisible.
2. **Hinted:** after enough tax years, the ambient scene and event text start to change ("New clinic opened nearby.").
3. **Revealed:** a Civic Ledger upgrade (or public office) shows Taxes Paid, Society wellbeing, and each public good's current bonus.
4. **Controlled:** in office, the player edits brackets and allocation. Changes persist into later lives.

### Balance constraint

The core trade-off is personal against societal. Low taxes give a wealthy player a Happiness boost that fades; high taxes cost a little personally and build a society that pays back through events, public goods and the next life. Both paths need real payoffs. If one always wins, the system reads as a political message and stops being a decision.

## Upgrades

Upgrades fall into six categories. Each carries an up-front cost, an optional recurring upkeep, meter deltas, and tags that traits read.

| Category | Purpose | Example | Typical meter cost | Upkeep |
| --- | --- | --- | --- | --- |
| Income | Add or multiply a source | Second paper route; promotion | Energy | No |
| Efficiency | Same income for less meter cost | Bike for chores; laptop | None | Low |
| Skills | Unlock jobs and multipliers | Trade certificate; degree (costs years) | Energy, Happiness | No |
| Wellbeing | Restore or protect meters | Gym, therapy, hobby gear, vacation | Money only | Some |
| Lifestyle | Passive meter boosts, status | Apartment, car, house | Money | Yes |
| Automation | Manage meters without clicks | Routines: meal prep, sleep schedule, budgeting app | Small Energy | Low |

### Rules

- **Upkeep creates lifestyle creep.** Lifestyle upgrades are cheap to buy and costly to hold. Losing income can force downgrades, which cost Happiness.
- **Automation keeps it idle-friendly.** Routines hold meters near targets so the game stays playable with low attention. Better routines are a main mid-game goal.
- **Tags drive trait interaction.** Example tags: social, physical, creative, routine, risky, solitary, caregiving.

## Failure states

Failure escalates in three steps (warning, soft penalty, hard penalty) so the player always gets a chance to correct. Hard penalties feed prestige where possible.

| Trigger | Warning | Soft penalty | Hard penalty |
| --- | --- | --- | --- |
| Energy at 0 | Meter flashes below 20 | Active income ×0.5 | Burnout: forced rest for a set period, no active income |
| Happiness below 15, sustained | Event text, meter trend arrow | Efficiency multiplier at floor | Slump: random upgrades go dormant until Happiness recovers |
| Health below 20 | Doctor event | Sick days, medical bills | Death; triggers the death prestige with reduced Legacy |
| Money below 0 | Overdraft notice | Debt interest accrues | Repossession of lifestyle upgrades, newest first |
| Poor job performance | Manager event | Raises paused | Job loss: lose job tier, keep skills |

Performance is derived from average Energy and Happiness over a rolling window, so job loss follows from neglecting meters and cannot happen at random.

## Forced events

Random events range from trivial to life-altering. Each applies a timed modifier to one or more meters, sized to its severity, and the largest can force a transition.

| Severity | Example text | Effect | Duration | Frequency (guess) |
| --- | --- | --- | --- | --- |
| Trivial | "Stubbed your toe." | Happiness −1 | 10 s | Several per minute |
| Minor | "Caught a cold." | Energy −10 | 2 min | Every few minutes |
| Moderate | "Car broke down." | Money cost; Energy −5 | 5 min | A few per stage |
| Major | "Laid off." / "Diagnosed with an illness." | Forced job change or Health drop | Until resolved | One or two per life |
| Catastrophic | "Your spouse and child died in a car accident." | Happiness and Energy fall drastically | Decays over a long period | Rare; zero in most lives |

### Rules

- **Eligibility:** events need their subjects. Family-loss events exist only after marriage or a child.
- **Weighting:** probabilities shift with traits (Bold raises risky-event odds), lifestyle (insurance upgrades shrink money costs), Health, and society wellbeing (see Taxes and society).
- **Forced transitions:** when a modifier pushes Energy or Happiness below a job's minimum for long enough, the job becomes unworkable and a downward transition fires.
- **Recovery:** long modifiers decay over time. Traits set the decay rate; wellbeing upgrades (therapy, support groups, rest) speed it.
- **Text:** one terse line per event, matching the minimal UI. Catastrophic events get no humor.

## Prestige layers

Life moves forward through two kinds of events. **Transitions** are the prestiges: they end the current stage, advance age, and convert stage progress into carryover multipliers. **Life events** (marriage, child) advance age and apply lasting meter multipliers without resetting progress. Every move between income stages is a transition, starting with allowance to chores.

| Event | Kind | Resets | Carries over | Meter effect |
| --- | --- | --- | --- | --- |
| Growing up (allowance → chores → first job) | Transition | Stage producers | Progress → income multiplier | Set by the new stage |
| Job change, upward | Transition | Job upgrades, job tier | Experience multiplier | Income up; Energy cost up; Happiness by trait fit |
| Job change, sideways or down | Transition | Job upgrades, job tier | Experience multiplier (smaller) | Income down; Energy and Happiness can rise by trait fit |
| Walk away (job and home) | Transition | Job, housing, most lifestyle upgrades, most money | Skills, small multiplier | Wealth drops; Happiness rises or falls by trait; Health risk up |
| Public office | Transition | Career | Reputation → Influence | High Energy cost; unlocks editing society laws |
| Marriage | Life event | Nothing | Everything | Spouse traits become permanent meter multipliers; second income |
| Child | Life event | Nothing | Everything | Caregiving Energy cost; Happiness multiplier by trait; creates an heir |
| Death | Final transition | The whole life | Society changes, Legacy | — |

Failure states can force a transition: job loss triggers a downward job change, and repossession plus job loss together trigger a walk-away.

### Carryover

A transition converts stage progress into a multiplier on a logarithmic curve, so a long stay keeps paying off with diminishing returns. Upward transitions carry over mostly income multiplier. Downward transitions carry over less income multiplier and can carry meter bonuses instead (faster Energy recovery, higher Happiness baseline). Each transition and life event advances age by an amount set per event.

### Rebirth (ultimate prestige)

Rebirth restarts life from childhood. It triggers on death (old age, illness, accident) or by player choice at any time, typically after a life has fully stagnated. Details are deliberately loose for now.

- **Always carries over:** the society the player shaped (laws, Society wellbeing, public goods).
- **Partly carries over:** traits. The player re-picks which traits to focus on; the previous life's traits leave a partial lean that shapes the new run without fixing it.
- **Possibly carries over:** a bonus earned from the life just lived (proposal: a boost tied to the meter kept highest, or rebirth as the heir with partly inherited traits).
- **Guard:** bonuses weighted by years lived and average meters, so short lives are not farmed.

### Hard reset

A separate option wipes all progress, society included, and starts from zero.

## Traits and personality

At the start the player sets five trait axes. Traits modify how much each tagged action costs or pays in each meter. Per-action effects are small (roughly 3–15%); across a lifetime they compound into different careers, relationships and lifespans.

### Trait axes

Each axis is a slider from −2 to +2. The player gets a fixed number of points to spend away from the center, so a strongly defined personality has fewer neutral traits.

| Axis | Low end | High end |
| --- | --- | --- |
| Social energy | Introverted | Extroverted |
| Risk | Cautious | Bold |
| Structure | Spontaneous | Organized |
| Thinking | Practical | Creative |
| Orientation | Competitive | Cooperative |

### Example modifiers by tag

| Trait (at +2) | Social tasks | Routine tasks | Risky tasks | Creative tasks |
| --- | --- | --- | --- | --- |
| Extroverted | Energy cost −15%, Happiness +10% | Happiness −5% | — | — |
| Introverted (at −2) | Energy cost +15% | — | — | Happiness +10% |
| Organized | — | Energy cost −10%, income +5% | Happiness −5% | — |
| Bold | — | Happiness −10% | Income +15%, Health risk +10% | — |
| Creative | — | Happiness −10% | — | Income +10%, Happiness +10% |

### Gating vs modifying

Decision: soft gating. Every job, spouse and choice stays available, and traits change its cost enough that some become impractical. A bold extrovert can work as an archivist; it costs more Energy and returns less Happiness. Traits also set how each build reacts to a plateau (see Stagnation).

### Self-knowledge reveal

Exact trait modifiers start hidden. Upgrades such as journaling, therapy or a personality test reveal them axis by axis, which ties traits into the discovery pillar.

## System architecture

The game runs on one state store, a fixed-timestep tick, and JSON catalogs for upgrades, traits, jobs and societies. Each system reads the catalogs and writes only its own slice of state.

```mermaid
flowchart LR
  R["Modifier resolver<br/>traits × upgrade tags × prestige × public goods"]
  T["Tick engine<br/>real time, offline catch-up"] --> M["Meters<br/>drift, restore, thresholds"]
  M --> E["Economy<br/>gross income per source"]
  R --> M
  R --> E
  E --> X["Tax and society<br/>tax, public-good levels"]
  X --> V["Events and failure<br/>warnings, penalties, events"]
  M --> V
  V --> P["Transition manager<br/>transitions, carryover, age"]
  P --> S[("Game state and save")]
  V --> S
  S -->|next tick| T
```

Modifiers resolve first and are cached; meters update before income so a crash in Energy affects the same tick's earnings.

### Modules

| Module | Responsibility | Reads | Writes |
| --- | --- | --- | --- |
| Tick engine | 10 ticks/s; offline progress simulated in coarse steps | Clock | Time |
| Modifier resolver | Combines trait, upgrade, prestige and public-good modifiers per tag; recomputed only when a source changes | Catalogs, state | Modifier cache |
| Meters | Drift, restoration, threshold flags | Modifiers, player actions | Meter values |
| Economy | Gross income per source | Modifiers, meters | Gross income |
| Tax and society | Brackets, revenue pool, public-good levels | Gross income, society ruleset | Money, public goods |
| Events and failure | Warnings, penalties, life events (seeded RNG) | Meters, money, age | Flags, event queue |
| Transition manager | Transitions, life events, carryover, age | Whole state | State, prestige currencies |
| Discovery | Hint and reveal stage per hidden system | Flags, upgrades | Reveal state |
| Save | Versioned JSON with per-version migrations | State | localStorage |
| UI | Renders state, queues actions | State | Action queue |

### Data schemas

Upgrade:

```json
{
  "id": "bike_chores",
  "category": "efficiency",
  "stage": "teen",
  "cost": 120,
  "upkeep": 2,
  "yearsCost": 0,
  "tags": ["physical", "routine"],
  "effects": [{ "target": "source:chores", "stat": "energyCost", "mult": 0.8 }],
  "requires": ["chores_neighbors"]
}
```

Trait:

```json
{
  "axis": "social",
  "value": 2,
  "label": "Extroverted",
  "modifiers": [
    { "tag": "social", "stat": "energyCost", "mult": 0.85 },
    { "tag": "social", "stat": "happiness", "mult": 1.1 }
  ],
  "revealedBy": "journaling"
}
```

Society:

```json
{
  "id": "society_default",
  "brackets": [[0, 0], [12000, 0.1], [45000, 0.22], [120000, 0.35]],
  "allocation": { "healthcare": 0.3, "transit": 0.15, "education": 0.2, "safetyNet": 0.2, "parks": 0.05, "infrastructure": 0.1 },
  "efficiency": 0.8
}
```

## Balancing approach

All formulas below are starting points to be tuned with a headless simulation. Numbers are first guesses.

### Income per tick

```latex
I_{net} = \Big(\sum_s b_s \cdot u_s\Big) \cdot T \cdot M_E \cdot M_H \cdot P \cdot (1 - \tau(I_{gross})) + G
```

b\_s = base rate of source s; u\_s = its upgrade multiplier; T = combined trait modifier for the source's tags; M\_E = Energy factor (1.0, or 0.5 below 20); M\_H = Happiness factor (0.6–1.3); P = prestige multipliers; τ = effective tax rate; G = public-good income effects.

### Happiness factor

```latex
M_H = 0.6 + 0.7 \cdot \frac{H}{100}
```

### Stage income ceiling

```latex
I_{stage} = I_{cap} \cdot \left(1 - e^{-k p}\right)
```

p = stage progress (upgrade levels bought); k = stage steepness; I\_cap = the stage's ceiling before carryover.

### Carryover multiplier

```latex
C = 1 + \alpha \cdot \ln\left(1 + \frac{P}{P_0}\right)
```

P = lifetime earnings in the finished stage; P\_0 = a per-stage scale; α = per-transition weight (higher for upward moves).

### Plateau drift

When income growth falls below a threshold (for example, under 1% per minute), each meter drifts at a trait-defined rate, positive or negative, capped per stage.

### Progressive tax

```latex
\text{Tax} = \sum_k r_k \cdot \max\big(0, \min(I, c_{k+1}) - c_k\big)
```

r\_k = marginal rate of bracket k; c\_k = its lower threshold.

### Trait stacking

Trait modifiers multiply: two +10% modifiers produce ×1.21. Multiplicative stacking is what makes small differences diverge over a long life.

### Target pacing (first life)

| Stage | Real time (guess) |
| --- | --- |
| Child | 5 min |
| Teen | 15 min |
| Young adult | 30–45 min |
| Adult | 1–2 h |
| Midlife | 1–2 h |
| Retirement to death | 30 min |

### Simulation harness

A headless script plays thousands of lives with scripted strategies across trait builds. Target: best and worst builds land within 1.5–3× of each other in lifetime earnings at first death, and each build has at least one strategy that performs near the top.

## Risks and trade-offs

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Scope | Transitions, life events, four meters, traits, society: several games' worth of systems | MVP slice (below); add one system per milestone |
| Plateau reads as the game running out | Incremental players expect numbers to keep climbing; a deliberate ceiling can feel like the end of content | Carryover multiplier shown on every transition; Legacy and lifetime totals keep climbing across lives |
| Disguise never lands, or breaks too early | Too slow and players quit thinking it is a shallow clicker; too fast and the life sim is exposed | First transition (allowance → chores) within about 5 minutes shows that stages exist; deeper systems wait |
| Micromanagement | Three drifting meters can turn an idle game into constant babysitting | Automation routines as a core upgrade track; generous warning thresholds |
| Hidden systems feel unfair | Players who can't see why they failed blame the game | Hint stage before every reveal; post-life summary showing what each system did |
| Traits feel meaningless early | A 5% effect is invisible in the first ten minutes | Life-end comparison screen; trait-flavored event text early |
| Downward moves dominate | If walking away pays too well in Happiness, it becomes the default strategy | Sim checks per trait build; Health risk and lost carryover as costs |
| Tax system reads as political messaging | Some players will feel lectured if high taxes always win | Symmetric society design (see Taxes and society); sim checks that no configuration dominates |
| Heavy themes | Death, homelessness, illness and family can feel cold or mocking when treated as optimization | Restrained event text that treats every outcome with dignity; spouse and heir as characters with traits |
| Death farming | Players may tank Health to trigger early death | Legacy weighted by years lived and average meters |

### MVP slice

The first playable build: childhood through young adulthood, one full life, and one rebirth.

**In**

- Stages: Child, Teen, Young adult
- Presentation: tabs unfold by stage (main screen, Routines, Classifieds, Household on moving out)
- Meters: Energy, Happiness, Health, shown only as fuzzy cues (smiley face, tiredness); one visibility upgrade each (planner, journal, health provider)
- Contentment: tracked and hidden; color tint as the only cue
- Routines: chores and job with on/off and frequency; fixed Energy cost per run; neglected chores build mess; manual override
- Frequency saturation on enjoyed activities
- Classifieds: jobs, a few classes (music, trade) building hidden skills that unlock job listings, a few services; permanent and society-dependent listings
- Household: home state and one hire (maid) with random quality and asking price
- Choices: offers that wait, plus one time-stopping decision type
- Stagnation, carryover, Health decline
- Transitions: growing up, job change (up and down), death
- Rebirth: society carries over, traits partly carry over; hard reset
- Taxes from adulthood with the Taxes Paid meter and one society wellbeing meter; hidden and hinted stages only
- Forced events: trivial to major
- Traits: 3 axes

**Deferred**

- Adult, Midlife and Retirement stages
- Marriage, children, family routines and family events
- Management tab and staff productivity
- Career screen
- Accountant, politics and editing society laws
- Multiple society meters and their downsides
- Catastrophic events
- Contentment reveal through a therapist
- Stocks and investments

The slice tests three questions early: whether balancing meters against income is engaging moment to moment, whether hitting a plateau makes a transition feel like a decision, and whether fuzzy meters and routines keep the game reading as a plain incremental.

## Open questions

- [x] Traits: soft gating
- [x] Aging: no clock; age advances on transitions and life events
- [x] Marriage and child: life events with meter multipliers
- [x] Staying in one stage forever: Health declines in real time, and forced events keep a stalled life moving
- [ ] Tax levers: accountant upgrade (lower rate, more Happiness, less to society, risk of getting caught and losing wealth) and politics (rewrite laws for short-term, long-term or next-life gain). Still open: moving societies, charitable giving
- [ ] Is society wellbeing driven by the player alone, or by the player plus a simulated population?
- [ ] Which ways of showing society wellbeing make the cut (event weighting, ambient scene, next life, public goods, prices)?
- [ ] Can catastrophic events be turned off in settings?
- [ ] How much age does each transition add, and does the player choose it?
- [ ] What counts as stage progress for carryover: earnings, upgrades bought, or time spent?
- [ ] Can the player decline marriage and children entirely with no penalty?
- [ ] Name and framing for the walk-away transition
- [ ] Rebirth: what exactly carries over from traits and the previous life, and is rebirth as the heir an option?
- [ ] Extra meters: add Social, Reputation, Time, or none?
- [ ] Society: fixed per save, randomized per life, or shaped only by the player's past lives?
- [ ] Active vs idle balance: how much should clicking matter after automation unlocks?
  - [ ] Parked: stocks and investments as an optional side mini-game
  - [ ] Which society meters to keep, and their downsides; curve for how influence grows with wealth
- [ ] Tone: grounded, satirical, or cozy?
- [ ] Platform: browser JavaScript, or an engine such as Godot?
