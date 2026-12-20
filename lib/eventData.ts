// lib/eventData.ts — Single source of truth for all 154 AllSport events.

export type InputMode =
  | 'strength'
  | 'reps'
  | 'time'
  | 'hold'
  | 'difficulty+time'
  | 'difficulty+reps'
  | 'difficulty+distance'
  // Weight then longest hold: heavier always wins, time breaks the tie.
  // Leg Ext Hold only — a loaded hold with no ladder (difficulty review, Sept 2026).
  | 'weight+time'
  // Any load and reps: heavier always wins, reps break the tie. Tibialis Curl
  // only, since its fixed loads were removed (5 Oct 2026).
  | 'weight+reps'
  // An open distance and time, ranked on the time the effort predicts over the
  // event's `referenceMetres` (Riegel). Optionally tiered (Animal Crawl's crawl
  // styles), with the tier band on top as everywhere else. 5 Oct 2026.
  | 'distance+time'
  // An open load, distance and time: heaviest, then furthest, then fastest.
  // The carries, since their bodyweight-fraction ladders were removed.
  | 'weight+distance+time'
  | 'distance'
  | 'sport'
  | 'sprint'
  | 'score'

export type DifficultyTier = {
  level: number
  name: string
  // Judge criteria that used to bloat the name — shown in HOW TO and on
  // /events/[slug], never on the compact tier chips.
  detail?: string
  // A tier that is scored differently from the rest of its ladder.
  //   'weight' — the top rung of a rep ladder, where you load the movement
  //              instead of adding reps (Weighted Chinup, Weighted RTO Dip).
  //   'sport'  — a `Game` rung: the drill ladder tops out in the real contest,
  //              so the rung records a win, draw or loss.
  // Declared HERE, on the tier, and never matched by event name in scoring.ts.
  // Name matching is what silently dropped the weight input across the
  // 'Pause Chin Up' → 'Pause Chinup' rename (see CLAUDE.md); with 37 Game rungs
  // on the roster that failure mode would be everywhere.
  scoring?: 'weight' | 'sport'
  // A second number captured alongside the score but not used to rank within
  // the tier: reps on a weighted rung, strokes on a golf Game rung.
  records?: 'reps' | 'strokes'
  // A rep level counting seconds instead: the assisted holds under Nordic Curl
  // and Wrestler Pullover (Tāne, 3 Nov 2026). The score packs the same way.
  unit?: 'secs'
  // A weight rung that ranks on the estimated 1RM of its load and reps, not the
  // load alone (GHD Situp, Wrestler Pullover).
  estimate?: boolean
}

export type EventData = {
  slug: string
  name: string
  domain: string
  domainNumber: number
  inputMode: InputMode
  hasDifficultyTiers: boolean
  difficultyTiers?: DifficultyTier[]
  variations?: string[]
  weightVariations?: string[]
  howToPerform: string
  rules: string
  videoPlaceholder: boolean
  emoji: string
  // 'distance+time' only: the distance every effort is compared over, in
  // metres. It is also the shortest distance accepted, because Riegel predicts
  // a SHORTER distance well and a longer one badly (a 250m sprint would
  // "predict" an elite 1000m).
  referenceMetres?: number
  // 'distance+time' and 'weight+distance+time': the distances a player keeps a
  // record at (lib/prBoard.ts), shortest first. Above the last one is an open
  // "and longer" record. Records only: colours and game places still rank on
  // referenceMetres (or, for a carry, on load then distance then time).
  recordDistances?: readonly number[]
  // 'sport' only: a raced contest where a time may be recorded alongside the
  // win, draw or loss. It is kept for the record and never ranks.
  recordsTime?: boolean
}

export type BonusTarget = {
  tier: 1 | 2 | 3
  label: string
  detail: string
  points: 5
  inputMode: string
}

const PLACEHOLDER_CONTENT = 'Content coming soon.'

// Records per distance (8 Oct 2026, Tāne): the runs, rides and ergs keep a
// best at 250m to 5km, the crawls, carries and the swim at 25m to 500m, each
// with an open record above the top distance.
export const LONG_RECORD_DISTANCES: readonly number[] = [250, 500, 1000, 2000, 5000]
export const SHORT_RECORD_DISTANCES: readonly number[] = [25, 50, 100, 200, 500]

export const EVENTS: EventData[] = [
  // ─── Domain 1: Strength (Strength until Dec 2026) ───
  {
    slug: 'one-arm-press',
    name: '1A Press',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Stand tall with a dumbbell or kettlebell racked at one shoulder, feet shoulder-width apart. Brace your core, squeeze your glutes, and press the weight straight overhead until your arm is fully locked out with your biceps beside your ear. Lower under control back to the shoulder.",
    rules: "Strict press only — no dip, bounce, or leg drive. Full lockout required at the top with a stable, motionless finish. Either arm allowed; the free hand may rest on your hip but not touch the working arm or the weight. Dumbbell or kettlebell allowed. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'deadlift',
    name: 'Deadlift',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: 'Stand with feet hip-width apart, barbell over mid-foot. Hinge at the hips, grip the bar just outside your legs. Brace your core, take a breath, and drive through the floor to stand tall. Lock out at the top with hips and knees fully extended. Lower under control.',
    rules: 'Starting position must be a dead stop on the floor. Full lockout required at the top — hips and knees fully extended, standing tall. No hitching (using thighs as a ramp). Standard or sumo stance allowed. Any grip allowed. Belt and straps permitted. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.',
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'pause-dips',
    name: 'Pause Dips',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted · 2 Feet', detail: 'Dips with both feet assisting on the ground or a box' },
      { level: 2, name: 'Dip Top Hold' },
      { level: 3, name: 'Dip Negatives' },
      { level: 4, name: 'Straight Bar Dips' },
      { level: 5, name: 'Rings Turned Out Dip' },
      { level: 6, name: 'Weighted RTO Dip', scoring: 'weight', records: 'reps' },
    ],
    howToPerform: "Choose your tier, then support yourself on the bars or rings. Lower under control until your shoulders sit below your elbows, hold a dead pause at the bottom, then press back to full lockout. Repeat for max reps.",
    rules: "One-second dead pause at the bottom of every rep — no bounce. Full elbow lockout at the top. Depth standard: shoulder below elbow. Declare your tier before starting; most reps at your tier wins, and a higher tier always outranks a lower one. The top rung (Weighted RTO Dip) is scored by added weight, with reps recorded alongside it.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'pause-squat',
    name: 'Pause Back Squat',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Set the barbell across your upper back. Stand, brace, and squat down until your hip crease is below your knee. Hold a dead pause in the bottom, then drive up to a full stand without bouncing.",
    rules: "One-second dead pause at the bottom — no bounce out of the hole. Depth standard: hip crease below the top of the knee. Full lockout at the top, hips and knees extended. High-bar or low-bar allowed. Belt allowed. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'zercher-deadlift',
    name: 'Zercher Dead',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Start with the barbell resting on the floor. Squat down, thread your arms under the bar, and cradle it in the crooks of your elbows with hands clasped. Brace hard, keep your chest up, and stand to full extension. Lower under control.",
    rules: "The bar starts at a dead stop on the floor and must be held in the crooks of the elbows — no hands under the bar. Full lockout at the top, hips and knees extended, standing tall. A bar pad or towel is permitted. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'pause-bench',
    name: 'Pause Bench',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Lie on the bench with your feet flat on the floor and eyes under the bar. Unrack, lower the bar to your chest under control, hold a dead pause, then press to full lockout.",
    rules: "One-second visible pause with the bar motionless on the chest — no sinking or bouncing. Full lockout at the top. Butt stays on the bench and feet stay on the floor throughout. Any grip width. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'turkish-get-up',
    name: 'Turkish Getup',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Lie on your back with a kettlebell or dumbbell locked out above one shoulder. Keeping the weight locked out and your eyes on it, work through the sequence — roll to the elbow, to the hand, sweep the leg, lunge — until you are standing tall with the weight overhead.",
    rules: "The arm stays locked out and the weight under control for the entire movement — a bent elbow or dropped weight is a failed attempt. Finish standing fully upright, feet together or in a stable stance. Either arm allowed. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'arthur-lift',
    name: 'Arthur Lift',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "The mirror of the clean and jerk, with the bar finishing overhead behind the body rather than in front. Clean the barbell to rest across the back of your shoulders, behind the neck, then dip and drive to jerk it overhead to full lockout.",
    rules: "The bar is received and driven from behind the neck and finishes locked out overhead with the head through and feet in line. Press-outs or a soft, unstable lockout are failed attempts. Split or power jerk both allowed. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'pause-row',
    // Pause Row until 18 Nov 2026: the pause on the body was dropped, so the
    // name went with it. The slug stays 'pause-row' (results, entries, plans,
    // awards and aliases are all keyed on it).
    name: 'Bent Row',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Hinge over with a flat back and the barbell hanging at arms length. Row the bar to touch your lower chest, then lower under control to a full stretch.",
    rules: "The bar touches the torso every rep, then lowers under control to full arm extension. No pause is needed. Torso angle stays fixed; no jerking or standing up to move the weight. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'pause-front-squat',
    name: 'Pause Front Squat',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Rack the barbell across the front of your shoulders with elbows high. Squat down until your hip crease is below the knee, hold a dead pause at the bottom, then drive back to standing.",
    rules: "One-second visible pause at the bottom with the hips below parallel; no bouncing out of the hole. Elbows stay up and the bar stays racked. Full extension at the top. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    // The LOADED lunge, ranked on the estimated one-rep max. The bodyweight
    // Lunges ladder it sat beside was removed from Stamina in Sept 2026.
    slug: 'loaded-lunge',
    name: 'Loaded Lunge',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Take the load on your back, in the front rack, or in each hand. Step forward into a lunge until the back knee touches or nearly touches the floor and the front thigh is at least parallel. Drive back to standing under control, then change legs.",
    rules: "Both legs must be lunged for the lift to count — one rep each side. The back knee comes to within a fist of the floor and the front shin stays roughly vertical. Barbell, dumbbells or kettlebells allowed; declare which before you lift, and with two implements score their combined weight. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'steinborn',
    name: 'Steinborn Lift',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Stand the loaded barbell upright on one plate. Squat down beside it, tip it across your upper back as it falls, and settle into the bottom of a full squat with the bar on your back. Drive up to standing, then return the bar to the floor under control.",
    rules: "No rack: the bar starts standing on its end and comes onto the back from there. Stand to full extension with hips and knees locked and the bar steady on your back. The bar is lowered under control, never dropped from the back. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'glute-thrust',
    name: 'Glute Thrust',
    domain: 'Strength',
    domainNumber: 1,
    // A weighted hold (Tāne, 6 Oct 2026): heavier wins, the longest hold breaks
    // the tie, the same scoring as Leg Ext Hold. Not the Glute Thrust level of
    // Hamstring Curl, which stays a rep level on that ladder.
    inputMode: 'weight+time',
    hasDifficultyTiers: false,
    howToPerform: "Sit with your upper back against a bench and the load across your hips. Drive through your heels to lift your hips until your shoulders, hips and knees are in a straight line, then hold that top position for as long as you can.",
    rules: "Record the load you used. The timer starts when the hips reach full extension and stops the moment they drop out of line. Feet stay planted and the upper back stays on the bench. Heaviest load wins; within a load, the longest hold wins.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'overhead-press',
    name: 'Overhead Press',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Press a barbell from the front of the shoulders to straight arms overhead, standing.",
    rules: "No leg drive, no jerk, no leaning back past upright hips. Bar locked out and still overhead to count. Reps past 10 count as 10 in the estimate.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'wrestler-pullover',
    name: 'Wrestler Pullover',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Assisted Neck Bridge', detail: 'Head on a pad, feet on the floor, hands on the wall for support', unit: 'secs' },
      { level: 2, name: 'Elevated Assisted Wrestler Bridge', detail: 'Hands on a raised surface, weight on the head and feet', unit: 'secs' },
      { level: 3, name: 'Assisted Wrestler Bridge', detail: 'On the floor, hands helping, weight on the head and feet', unit: 'secs' },
      { level: 4, name: 'Wrestler Pullover', detail: 'Barbell pulled over the face to the chest; weight and reps give an estimated one-rep max', scoring: 'weight', records: 'reps', estimate: true },
    ],
    howToPerform: "Build up through the wrestler bridge levels, holding each as long as you can. At the top level, lie on your back with a barbell on the floor behind your head, elbows bent and grip about shoulder width. Keeping the elbows bent and the bar close to your face, pull it over until it touches your chest, then lower it back under control.",
    rules: "On the bridge levels the timer stops when the position breaks. On Wrestler Pullover, shoulders and head stay on the floor, the bar must touch the chest and there is no press. Enter the load and reps: you rank on your estimated one-rep max, measured against your bodyweight.",
    videoPlaceholder: true,
    emoji: '🤼',
  },
  {
    slug: 'plate-hold',
    name: 'Plate Hold',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'weight+time',
    hasDifficultyTiers: false,
    howToPerform: "Pinch weight plates together in one hand, smooth sides out, fingers on one side and thumb on the other. Lift them off the floor to your side, arm straight, and hold for 30 seconds.",
    rules: "One hand. Fingers and thumb only: the palm may not wrap the rim. Chalk is allowed, straps are not. The load is the total weight of the plates in that hand. Time stops when the plates touch anything. A colour needs the load for 30 seconds.",
    videoPlaceholder: true,
    emoji: '🥏',
  },
  {
    slug: 'weighted-tuck',
    name: 'Toes 2 Bar',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Hanging Tuck', detail: 'Hang with straight arms, knees to the chest' },
      { level: 2, name: 'Weighted Tuck', detail: 'As D1 with a dumbbell between the feet', scoring: 'weight', records: 'reps', estimate: true },
      { level: 3, name: 'Toes 2 Bar', detail: 'Hang with straight arms, toes touch the bar' },
      { level: 4, name: 'Weighted Toes 2 Bar', detail: 'As D3 with a dumbbell between the feet', scoring: 'weight', records: 'reps', estimate: true },
    ],
    howToPerform: "Choose your level. Hang from a bar with straight arms and bring your knees to your chest (the tuck levels) or your toes to the bar (the Toes 2 Bar levels), then lower until your legs are straight again. That is one rep. On a weighted level, hold a dumbbell between your feet.",
    rules: "Declare your level before starting. Start and finish every rep from a still, straight-legged hang. On a tuck level the knees touch the chest; on a Toes 2 Bar level the toes touch the bar. No swinging or kipping. On a weighted level the load is the dumbbell only, not your bodyweight, and weight and reps give an estimated one-rep max (reps past 10 count as 10). A dropped weight ends the set. A higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    slug: 'weighted-chinup',
    name: 'Weighted Chinup',
    domain: 'Strength',
    domainNumber: 1,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Ring Row' },
      { level: 2, name: 'Elevated Ring Row', detail: 'Feet raised on a box' },
      { level: 3, name: 'Banded Chinup' },
      { level: 4, name: 'Chinup' },
      { level: 5, name: 'Weighted Chinup', detail: 'Load on a belt or vest, or a dumbbell between the feet', scoring: 'weight', records: 'reps', estimate: true },
    ],
    howToPerform: "Choose your level, from ring rows up to the weighted chinup. Start each rep with straight arms and pull until your chin clears the bar (your chest reaches the rings on a row), then lower back to straight arms. On the weighted level, add load on a belt or vest, or hold a dumbbell between your feet.",
    rules: "Declare your level before starting. Palms facing you on the chinup levels. Straight arms at the bottom of every rep, chin over the bar at the top. No kipping or leg swing. The bodyweight levels count the most reps in one set. On the weighted level, weight and reps give an estimated one-rep max of the added load (reps past 10 count as 10). A higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  // ─── Domain 2: Calisthenics ───
  {
    slug: '1-leg-squat',
    name: 'Dragon Squat',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Lunge' },
      { level: 2, name: 'Lunge' },
      { level: 3, name: 'Bulgarian Split Squat' },
      { level: 4, name: 'Shrimp Squat' },
      { level: 5, name: 'Pistol Squat' },
      { level: 6, name: 'Dragon Squat' },
    ],
    howToPerform: "Choose your tier — the progressions run from assisted lunges through to the dragon squat. Squat on one leg through the full range for your tier, keeping your heel down and knee tracking over your toes. Stand fully between reps. Repeat for max reps.",
    rules: "Declare your tier before starting. All reps on the same leg. Full depth for your tier and a full stand between reps. The free leg must not touch the ground mid-rep (where the tier requires it). Most reps at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    slug: 'flag',
    name: 'Human Flag',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Elevated Side Plank' },
      { level: 2, name: 'Side Plank' },
      { level: 3, name: '1 Leg Side Plank' },
      { level: 4, name: 'Supported Flag' },
      { level: 5, name: 'Tuck Flag' },
      { level: 6, name: 'Full Flag' },
    ],
    howToPerform: "Grip a vertical pole or upright with one hand high and one low, arms locked. Press hard with the bottom arm and pull with the top as you lift your body toward horizontal — or hold the plank variation for your tier. Hold the position as long as you can.",
    rules: "Declare your tier before starting. The timer starts when the declared position is reached and stops the moment it breaks. Body straight and aligned for flag tiers — hips level, legs together. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🚩',
  },
  {
    slug: 'planche',
    name: 'Planche',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Pseudo Planche Lean' },
      { level: 2, name: 'Elevated Planche Lean' },
      { level: 3, name: 'Paralette Hold' },
      { level: 4, name: 'Tuck Planche' },
      { level: 5, name: 'Banded Planche' },
      { level: 6, name: 'Straddle Planche' },
      { level: 7, name: 'Planche' },
    ],
    howToPerform: "Set your hands on the floor (or parallettes), lean your shoulders forward past your wrists, and take your feet off the ground into the planche position for your tier — from a pseudo lean up to the full planche. Hold as long as you can.",
    rules: "Declare your tier before starting. Timer starts when your feet leave the floor (or the lean position is set) and stops when the position breaks. Arms straight for planche tiers; banded means heavy band. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'back-lever',
    name: 'Back Lever',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Hang' },
      { level: 2, name: 'Hang' },
      { level: 3, name: 'Inverted Hang' },
      { level: 4, name: 'German Hang' },
      { level: 5, name: 'Tuck Back Lever' },
      { level: 6, name: 'Back Lever' },
    ],
    howToPerform: "Hang from a bar or rings, pull your legs through into an inverted position, and lower your body backward toward horizontal, face down, at the tier you have chosen. Keep your arms straight and your body tight. Hold as long as you can.",
    rules: "Declare your tier before starting. Timer starts when the declared position is reached and stops the moment it breaks. Body straight and horizontal for the full back lever; banded means heavy band. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'iron-cross',
    name: 'Iron Cross',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '2 Feet Top Hold' },
      { level: 2, name: 'Straight Bar Top Hold' },
      { level: 3, name: 'Ring Top Hold', detail: 'Support hold in the top position on rings' },
      { level: 4, name: 'Elbow Iron Cross' },
      { level: 5, name: 'Forearm Iron Cross' },
      { level: 6, name: 'Banded Iron Cross' },
      { level: 7, name: 'Iron Cross' },
    ],
    howToPerform: "On rings, lower from a support position until your arms are straight out to your sides and your body hangs vertically between them — the iron cross. Lower tiers use foot assistance, top-position holds, or a heavy band. Hold as long as you can.",
    rules: "Declare your tier before starting. Arms straight and in line with the shoulders — bent elbows end the attempt. Timer starts when the position is set and stops when it breaks. Banded means heavy band. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '✚',
  },
  {
    slug: 'front-lever',
    name: 'Front Lever',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Hang' },
      { level: 2, name: 'Hang' },
      { level: 3, name: 'Inverted Hang' },
      { level: 4, name: 'Tuck Lever Negative' },
      { level: 5, name: 'Tuck Front Lever' },
      { level: 6, name: 'Banded Front Lever' },
      { level: 7, name: 'Front Lever' },
    ],
    howToPerform: "Hang from a bar or rings with straight arms and pull your body up to horizontal, face up, at the tier you have chosen — from a basic hang through tuck and one-leg variations to the full front lever. Hold as long as you can.",
    rules: "Declare your tier before starting. Timer starts when the declared position is reached and stops the moment it breaks. Hips level with shoulders for lever tiers; banded means heavy band. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'chin-hang',
    name: 'Chin Hang',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Feet Assisted', detail: 'Chin hang with both feet assisting on the ground or a box' },
      { level: 2, name: 'Banded Hang', detail: 'Chin hang with heavy band assistance, hands on the bar' },
      { level: 3, name: 'Two-Hand Chin Hang', detail: 'Chin over the bar, both hands gripping' },
      { level: 4, name: 'One-Hand Banded Chin Hang', detail: 'Chin over the bar, one hand gripping, with band assistance' },
      { level: 5, name: 'One-Hand Chin Hang', detail: 'Chin over the bar, one hand gripping' },
      { level: 6, name: 'Banded Hands-Free', detail: 'Hands-free chin hang with heavy band assistance' },
      { level: 7, name: 'Chin Hang', detail: 'Chin over the bar with no hands on it' },
    ],
    howToPerform: "Pull to the top of a chin-up and hold with your chin over the bar, using the grip or assistance your tier allows. Stay tight and keep breathing. Hold as long as you can.",
    rules: "Declare your tier before starting. Chin clearly over the bar for the whole hold — the timer stops when your eyes drop below it. No resting your chin on the bar. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🧗',
  },
  {
    // Renamed Handbalance -> Handstand, moved Power -> Calisthenics;
    // slug stays 'hand-walk' so historical results remain linked
    slug: 'hand-walk',
    name: 'Handstand',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Pushup Hold' },
      { level: 2, name: 'Elevated Pushup Hold' },
      { level: 3, name: 'Wall Handstand' },
      { level: 4, name: 'Freestanding', detail: 'Freestanding handstand, no wall' },
      { level: 5, name: '1 Arm Handstand' },
    ],
    howToPerform: "Choose your tier and set the hold: push-up hold, elevated push-up hold, wall handstand, or freestanding handstand. Lock your arms, squeeze your body tight, and hold the position as long as you can.",
    rules: "Declare your tier before starting. Timer starts when the position is set and stops when it breaks — for handstands, when your feet return to the floor or you walk more than a step out of position. Arms straight throughout. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'headstand',
    name: 'Headstand',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Head Plank' },
      { level: 2, name: 'Feet-Supported Tripod' },
      { level: 3, name: 'Tripod Headstand' },
      { level: 4, name: 'Forearm Headstand' },
      { level: 5, name: 'Wall Assisted', detail: 'Headstand with no hands, wall support allowed' },
      { level: 6, name: 'Freestanding', detail: 'Freestanding headstand, no wall or hands' },
    ],
    howToPerform: "Choose your tier and set your base — head and hands in a stable tripod, or forearms for that tier. Walk your feet in, lift into the headstand for your tier, and hold as long as you can. Come down under control.",
    rules: "Declare your tier before starting. Timer starts when your feet are up in the declared position and stops when they come down or the wall/support rules for your tier are broken. Use a mat. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🙃',
  },
  {
    // Renamed from L-Sit Hold (Sept 2026). Slug stays 'l-sit-hold' so its history stays attached.
    slug: 'l-sit-hold',
    name: 'L-Sit',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Curl Up', detail: 'Lying on the back, head and shoulders curled off the floor, hands reaching past the knees' },
      { level: 2, name: 'V Up', detail: 'Seated on the floor, straight legs and torso lifted into a V, hands off the floor' },
      { level: 3, name: 'Tuck Hold', detail: 'Supported on straight arms, hips off the floor, both knees pulled to the chest' },
      { level: 4, name: 'L Sit', detail: 'Supported on straight arms, legs straight and level with the hips' },
      { level: 5, name: 'V Sit', detail: 'Supported on straight arms, straight legs raised above level' },
    ],
    howToPerform: 'Get into the position for your level, from a curl up on the floor to a V sit on straight arms, and hold it as long as you can. From Tuck Hold up, support yourself on parallettes, a bench or the floor with straight arms and your hips off the ground.',
    rules: 'Declare your level before starting. The timer starts when the position is set and stops when it breaks: the shoulders touch down on Curl Up, a hand or foot touches down on V Up, and on the supported levels the hips or feet touch down or the legs drop below the level\'s standard. Knees locked on L Sit and V Sit. Longest hold at your level wins; a higher level always outranks a lower one.',
    videoPlaceholder: true,
    emoji: '🪑',
  },
  {
    // Added Sept 2026 (Tāne). A hold on the rings: longest wins.
    // The level descriptions were drafted by Claude and are unreviewed.
    slug: 'reverse-maltese',
    name: 'Reverse Maltese',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'High Ring Lean' },
      { level: 2, name: '45° Lean' },
      { level: 3, name: 'Low Lean' },
      { level: 4, name: 'Feet Raised' },
      { level: 5, name: 'Tuck R Maltese' },
    ],
    howToPerform: 'On the rings with straight arms, set the lean or position for your level, from a high ring lean up to the tuck reverse maltese, and hold it as long as you can.',
    rules: 'Declare your level before starting. Arms stay straight throughout. The timer starts when the position is set and stops when it breaks or the arms bend. Longest hold at your level wins; a higher level always outranks a lower one.',
    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    // Added Sept 2026 (Tāne). A hold: longest wins.
    slug: 'hollow-hold',
    name: 'Dragon Flag',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Knee Plank', detail: 'Forearm plank on the knees, body straight from knees to shoulders' },
      { level: 2, name: 'Plank', detail: 'Forearm plank on the toes, body in one straight line' },
      { level: 3, name: 'Tuck Hollow', detail: 'On the back, lower back pressed to the floor, shoulders lifted, knees tucked to the chest' },
      { level: 4, name: 'Hollow Hold', detail: 'Lower back pressed to the floor, arms overhead and straight legs, both held just off the floor' },
      { level: 5, name: 'Tuck Dragon', detail: 'Lying on a bench gripping behind the head, hips and knees lifted off the bench in a tuck, weight on the shoulders' },
      { level: 6, name: 'Dragon Flag', detail: 'The body held straight and rigid from the shoulders, off the bench' },
    ],
    howToPerform: "Get into the position for your level, from a plank up to a full dragon flag, and hold it as long as you can. On the hollow levels press your lower back into the floor; on the dragon levels grip the bench behind your head and hold your body off it from the shoulders.",
    rules: 'Declare your level before starting. The timer starts when the position is set and stops when it breaks: the hips sag or pike on the plank levels, the lower back lifts or the arms or feet touch down on the hollow levels, and the hips touch the bench on the dragon levels. Longest hold at your level wins; a higher level always outranks a lower one.',
    videoPlaceholder: true,
    emoji: '🍌',
  },
  {
    slug: 'nordic-curl',
    name: 'Nordic Curl',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Band Assisted', detail: 'Seconds held. A band from above under the chest takes some of your weight', unit: 'secs' },
      { level: 2, name: 'Isometric Hold', detail: 'Seconds held, leaning forward from the knees with the hips straight', unit: 'secs' },
      { level: 3, name: 'Half Nordic', detail: 'Lower to halfway and curl back up without the hands' },
      { level: 4, name: 'Full Nordic', detail: 'Lower until the chest nearly touches the floor and curl back up without the hands' },
      { level: 5, name: 'Arms Overhead', detail: 'A full Nordic with the arms straight overhead' },
    ],
    howToPerform: "Kneel on a pad with your ankles held down by a partner or a fixed bar. Keep a straight line from knees to head. On the hold levels, take the position and hold. On the rep levels, lower yourself forward under control, then pull yourself back up with your hamstrings.",
    rules: "Hips stay straight throughout: no bending at the waist. A rep counts only at your level's depth and back to upright. A hold stops when the line breaks.",
    videoPlaceholder: true,
    emoji: '🧎',
  },
  {
    slug: '1-arm-chinup',
    name: '1 Arm Chinup',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Ring Row' },
      { level: 2, name: 'Elevated Ring Row', detail: 'Feet raised on a box' },
      { level: 3, name: 'Banded Chinup' },
      { level: 4, name: 'Chinup' },
      { level: 5, name: 'Archer Chinup', detail: 'Pull up to one hand with the other arm straight along the bar; one each side is a rep' },
      { level: 6, name: '1 Arm Negative', detail: 'Start with the chin over the bar on one hand and lower as slowly as you can, at least 3 seconds' },
      { level: 7, name: '1 Arm Chinup', detail: 'One hand on the bar, the free hand does not touch the working arm' },
    ],
    howToPerform: "Choose your level, from ring rows up to the one arm chinup. Start each rep with straight arms, pull until your chin clears the bar (your chest reaches the rings on a row), then lower back to straight arms. Do as many as you can in one unbroken set.",
    rules: "Declare your level before starting. Straight arms at the bottom of every rep, chin over the bar at the top. No kipping or leg swing. Archer Chinup: pull up to one hand with the other arm straight along the bar; one each side is a rep. 1 Arm Negative: start with your chin over the bar on one hand and lower as slowly as you can, taking at least 3 seconds. 1 Arm Chinup: the free hand does not touch the working arm. One unbroken set: letting go or touching the floor ends it. Most reps at your level wins; a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'handstand-pushup',
    name: 'Handstand Pushup',
    domain: 'Calisthenics',
    domainNumber: 2,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Elevated Knee Pushup', detail: 'On the knees, hands raised on a box or bench' },
      { level: 2, name: 'Knee Pushup' },
      { level: 3, name: 'Elevated Pushup', detail: 'Full pushup with the hands raised on a box or bench' },
      { level: 4, name: 'Pushup' },
      { level: 5, name: 'Wall Handstand Pushup', detail: 'Back to the wall, lower until the head touches a pad, press to straight arms' },
      { level: 6, name: 'Freestanding Handstand Pushup' },
    ],
    howToPerform: "Choose your level, from pushups on the knees up to the freestanding handstand pushup. Lower under control until your chest touches the floor (or the box), or your head touches the pad on a handstand level, then press back to straight arms. Do as many as you can in one unbroken set.",
    rules: "Declare your level before starting. Full range every rep: chest to the floor or box on a pushup level, head to the pad on a handstand level, and straight arms at the top. Body in one straight line, no sagging or piking. Wall Handstand Pushup: back to the wall. One unbroken set: resting on the floor or coming down from the handstand ends it. Most reps at your level wins; a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🤸',
  },
  // ─── Domain 3: Power ───
  {
    slug: 'kelly-snatch',
    name: 'Kelly Snatch',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "A barbell snatch done behind your back. Stand in front of the bar with it on the floor behind your heels and take an overhand grip behind you. Drive it off the floor and pull it up the back of your legs until it is past your hips. Then keep your hips high, drop your head and chest low, and straighten your arms to catch the bar above your back.",
    rules: "Floor to catch in one continuous movement, with the bar behind the body the whole way. The catch counts when your arms are straight and locked and the bar is still and under control, hips high and head low. Bending the arms to press it up, or resting the bar on your back, is a failed attempt. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '💥',
  },
  {
    slug: 'one-arm-snatch',
    name: '1A Snatch',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Set a dumbbell or kettlebell on the floor between your feet. Hinge, grip, and in one explosive pull drive the weight all the way overhead, punching through to a locked-out catch. Stand tall to finish.",
    rules: "Floor to overhead in one continuous motion — a pause at the shoulder or a press-out is a failed attempt. Full lockout with the weight under control to finish. Either arm allowed. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '💥',
  },
  {
    slug: 'javelin-throw',
    name: 'Javelin',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "Grip the javelin at the cord, draw it back over your shoulder, and throw it one-handed with an over-shoulder action after a short run-up. Follow through without crossing the throwing line.",
    rules: "One-handed over-the-shoulder throw only — no slinging or spinning. Use the full javelin. Release behind the line; crossing it is a foul. The javelin must land within the marked sector. Distance measured from the line to the first point of contact. Best attempt scores; the furthest throw wins.",

    videoPlaceholder: true,
    emoji: '🏹',
  },
  {
    slug: 'shot-put',
    name: 'Shotput',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "Tuck the shot against your neck under your jaw. From behind the line, drive through your legs and hips and punch the shot forward in one putting action. Glide or standing put both allowed.",
    rules: "The shot must be putt from the neck with one hand — no throwing from behind the shoulder line. Use the full-weight shot. Release from behind the line and stay behind it until the shot lands. Distance measured from the line to first contact. Best attempt scores; the furthest put wins.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'vertical-jump',
    name: 'Vertical Jump',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "Stand side-on to a wall and mark your standing reach with your arm fully extended. Then, from a stationary two-foot stance, jump as high as you can and touch the wall at the top. Your score is the difference between the two marks.",
    rules: "Two-foot take-off from a standing start — no steps or run-up. Arm fully extended for both the standing reach and the jump touch. Score is jump mark minus standing reach, measured in centimetres. Best attempt scores.",

    videoPlaceholder: true,
    emoji: '⬆️',
  },
  {
    slug: 'clean-and-jerk',
    name: 'Clean & Jerk',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Clean the barbell from the floor to your shoulders, standing tall in the front rack. Then dip and drive, jerking the bar overhead and catching it with locked arms — split or power jerk both allowed. Recover to standing with the bar overhead.",
    rules: "Two parts: a clean to the shoulders, then a jerk to full overhead lockout. Press-outs are failed attempts. Finish standing tall, feet in line, bar stable overhead. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'snatch',
    name: 'Snatch',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "Take a wide grip on the barbell. In one explosive pull, drive the bar from the floor to overhead, catching it with locked arms — power or squat receive both allowed — and stand to finish.",
    rules: "Floor to overhead in one continuous motion. No press-out — arms must lock as the bar is received. Finish standing tall with the bar stable overhead. Score is your estimated one-rep max: more reps at a weight score higher, counted up to 10 reps.",

    videoPlaceholder: true,
    emoji: '🏋️',
  },
  {
    slug: 'standing-broad-jump',
    name: 'Standing Broad Jump',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "From a standing start behind the line, swing your arms and jump forward for maximum distance, landing on both feet. Distance is measured from the line to the nearest heel on landing.",
    rules: "Both feet start behind and stay behind the line until take-off (no run-up or step). You must land and hold your feet without falling backward or touching down with a hand. Measured to the nearest point of contact. Furthest jump wins.",
    videoPlaceholder: true,
    emoji: '🦘',
  },
  {
    slug: 'high-jump',
    name: 'High Jump',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "Set a bar or rope at a height and jump over it, one foot or two. Raise the bar and go again. Your score is the highest height you clear.",
    rules: "A jump counts only if the bar stays on its supports and you land on your feet. Knocking the bar is a miss, not the end of the attempt. Three misses in a row at a height end your turn. Height is measured from the floor to the top of the bar.",
    videoPlaceholder: true,
    emoji: '🏃',
  },
  {
    slug: 'arm-wrestling',
    name: 'Arm Wrestling',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Face your opponent across the table, plant your elbow on the pad, and lock hands with your free hand gripping the peg. On the referee's go, drive your opponent's hand down to the pad.",
    rules: "Elbow stays on the pad for the whole match — lifting it is a foul. Shoulders square to the table and the free hand stays on the peg. A pin is the back of the hand touching the pad. Two fouls lose the match. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'tug-of-war',
    name: 'Tug of War',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Take your place on the rope with the centre marker over the middle line. On the referee's go, drive through your legs and pull the marker past your side's line.",
    rules: "Feet only — no sitting, no wrapping the rope around any part of your body. The pull is won when the centre marker crosses your line. Teams are set by the Kaiārahi and matched for size where possible. Log your result as a win, draw or loss with the opposing side named.",
    videoPlaceholder: true,
    emoji: '🪢',
  },
  {
    slug: 'wrestling',
    name: 'Wrestling',
    domain: 'Power',
    domainNumber: 3,
    // Moved from Body Awareness 6 Oct 2026 (Tāne). The slug is unchanged, so its
    // results come with it; the grading engine reads an event's domain from
    // this roster, so they now count toward Power.
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Wrestle a short match on mats. Score with takedowns, reversals, and control positions — win by points or by pin, as set on the day.",
    rules: "Match length and scoring set by the Kaiārahi. No strikes, no submissions, no slams — takedowns must be controlled to the mat. Log your result as a win, draw, or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🤼',
  },
  {
    slug: 'clap-pushups',
    name: 'Clap Pushups',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Elevated Knee Clap' },
      { level: 2, name: 'Knee Clap' },
      { level: 3, name: 'Elevated Clap' },
      { level: 4, name: 'Clap Pushups' },
      { level: 5, name: 'Chest Slap' },
      { level: 6, name: 'Double Clap' },
      { level: 7, name: 'Behind-Back Clap' },
    ],
    howToPerform: "Choose your tier. From the top of a pushup (or on your knees for the first tier), lower your chest to the floor, then push up explosively so your hands leave the ground, clap or slap as your tier asks, and land back in position. Repeat for max reps.",
    rules: "Declare your tier before starting. Chest to a fist height from the floor every rep, and the body stays in a straight line. The hands must leave the floor and complete the tier's clap before landing; a missed clap or a collapse ends the set. Most reps at your tier wins, and a higher tier always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'triple-jump',
    name: 'Triple Jump',
    domain: 'Power',
    domainNumber: 3,
    // Back on the roster 6 Oct 2026 with its old slug, so its seven results
    // from May to July 2026 (distance in cm) count again.
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "From the take-off line, perform the hop, step, and jump sequence: land the hop on your take-off foot, the step on the other foot, then jump and land with both feet in the pit or landing zone. Run-up allowed.",
    rules: "The sequence must be hop (same foot), step (other foot), jump. Take off behind the line; crossing it is a foul. Distance is measured from the take-off line to the closest mark made on landing. Furthest jump wins.",
    videoPlaceholder: true,
    emoji: '🦘',
  },
  {
    slug: 'mas-wrestling',
    name: 'Mas Wrestling',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Sit facing your opponent with the soles of your feet pressed against theirs (or against a board between you), knees bent. Both of you grip a stick held level between you. On the signal, pull the stick toward you and lift your opponent off the ground or rip the stick from their hands.",
    rules: "Grip and foot position are set before the start signal. A bout is won by pulling the opponent over or taking the stick from both their hands. No jerking before the signal, no letting go to unbalance the opponent. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🤼',
  },
  {
    slug: 'discus',
    name: 'Discus',
    domain: 'Power',
    domainNumber: 3,
    inputMode: 'distance',
    hasDifficultyTiers: false,
    howToPerform: "From standing or a spin inside a 2.5m circle, throw the discus as far as you can into the sector.",
    rules: "Stay in the circle until the discus lands, then leave from the back half. It must land inside the sector. Measured from the front of the circle to the nearest mark. Best of three throws. 2kg for men, 1kg for women and juniors.",
    videoPlaceholder: true,
    emoji: '🥏',
  },
  // ─── Domain 4: Speed ───
  {
    slug: 'tag',
    name: 'Tag',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "One-on-one tag duel inside a marked grid. One player chases, one evades, for a set time — then roles swap. Use fakes, cuts, and acceleration to win your role.",
    rules: "Grid size, round length, and rounds per match are set by the Kaiārahi and kept the same for all matches. Tags must be a clear touch — no pushing or grabbing. Log your result as a win, draw, or loss with your opponent's name; a time can be recorded alongside it but does not decide the result.",

    videoPlaceholder: true,
    emoji: '🏷️',
    recordsTime: true,
  },
  {
    slug: 't-race',
    name: 'T-Race',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Two identical T-shaped cone courses are set side by side. On the signal, sprint forward to the top of the T, shuffle side to side across it, and backpedal home. First player back wins the race.",
    rules: "Run head-to-head on matching courses. Touch each cone as set by the Kaiārahi; a missed cone means going back to it. No crossing into the other lane. Log your result as a win, draw or loss with your opponent's name; your time can be recorded alongside it but does not decide the result.",

    videoPlaceholder: true,
    emoji: '⚡',
    recordsTime: true,
  },
  {
    slug: 'beach-flags',
    name: 'Beach Flags',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Players lie face down in a line, feet toward the flags, hands stacked under the chin. On the signal, spring up, turn, and sprint to grab a flag — there is always one fewer flag than players.",
    rules: "Start prone, facing away, motionless until the signal. False starts restart the heat; a second false start eliminates. No holding or blocking other players — grab the flag cleanly. Log each duel as a win, draw or loss with your opponent's name; a time can be recorded alongside it but does not decide the result.",

    videoPlaceholder: true,
    emoji: '🚩',
    recordsTime: true,
  },
  {
    slug: 'touch-rugby',
    name: 'Touch Rugby',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format game of touch rugby. Move the ball with passes, run into space, and make touches on defence — a touch counts as a tackle and play restarts with a rollball.",
    rules: "Format (team size, touches per set, game length) is set by the Kaiārahi and kept the same for all matches. Standard touch rules: six touches, no kicking, forward passes are turnovers. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🏉',
  },
  {
    slug: 'rats-and-rabbits',
    name: 'Rats & Rabbits',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: 'Face your opponent in a line, back to back. A judge calls either "Rats!" or "Rabbits!". If your team is called, you chase — if your team is not called, you run to your safe zone. First to tag the opponent\'s back scores the point. Play to first to 3 points, win by 2.',
    rules: "Players stand back to back in the centre. Judge calls \"Rats!\" or \"Rabbits!\" — named team chases, other team runs to their safe zone. A point is scored if the chaser tags the runner before they reach the safe zone. First to 3 points wins (must win by 2). Log your result as a win, draw or loss; a time can be recorded alongside it but does not decide the result. Match must be witnessed by the judge.",
    videoPlaceholder: true,
    emoji: '🐀',
    recordsTime: true,
  },
  {
    slug: 'speed-chess',
    name: 'Speed Chess',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: 'Play a game of chess against your opponent using only half the pieces (remove one side\'s pieces as agreed before the match). Each player has 3 minutes on the clock. Move fast — if your clock runs out, you lose.',
    rules: "Half pieces only — remove one colour's pieces symmetrically as agreed before the match. Each player has 3 minutes. Standard chess rules apply. Losing on time counts as a loss. Checkmate or resignation also ends the game. Trial format — time control and piece count subject to change after trialling. Record as win, draw, or loss.",
    videoPlaceholder: true,
    emoji: '♟️',
  },
  {
    slug: 'american-football',
    name: 'American Football',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a game of American football against your opponent or opposing team under the format set for the session. Advance the ball by running and passing and score in the end zone.",
    rules: "Format, field size and down rules are set by the Kaiārahi and matched for all players. Log your result as a win, draw or loss with your opponent's name. Must be witnessed by a judge.",
    videoPlaceholder: true,
    emoji: '🏈',
  },
  {
    slug: 'capture-the-flag',
    name: 'Capture the Flag',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Defend the flag in your own half while trying to take the opposing flag and carry it back across the halfway line. Tagged players in enemy territory go to jail until a teammate frees them.",
    rules: "A tag in the opponent's half sends you to jail; you are safe in your own half. A jailed player is freed by a teammate's touch. The round is won by carrying the enemy flag over the halfway line. Field size, team size and round length are set by the Kaiārahi and matched for all players. Log your result as a win, draw or loss; a time can be recorded alongside it but does not decide the result.",
    videoPlaceholder: true,
    emoji: '🚩',
    recordsTime: true,
  },
  {
    slug: 'kabaddi',
    name: 'Kabaddi',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Take turns raiding the opposing half. As the raider, cross the line, tag as many defenders as you can, and get back to your own half in a single breath while chanting. As a defender, hold the raider until the breath breaks.",
    rules: "The raider must keep the chant going for the whole raid — breaking it ends the raid with no points. A raid scores one point per defender tagged, and only if the raider returns across the halfway line. Defenders score by holding the raider until the chant breaks. Match length and team size are set by the Kaiārahi and matched for all players. Log your result as a win, draw or loss; a time can be recorded alongside it but does not decide the result.",
    videoPlaceholder: true,
    emoji: '🤼',
    recordsTime: true,
  },
  {
    slug: 'australian-football',
    name: 'Australian Football',
    domain: 'Speed',
    domainNumber: 4,
    // Moved from Power 6 Oct 2026 (Tāne). Same slug, so its history moves with it.
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format game built on Australian Football skills — kicking, marking, and handballing. The Kaiārahi sets the format on the day to suit numbers and space (kick-to-kick marking contests, or a small-sided game).",
    rules: "Format and scoring set by the Kaiārahi before play and kept the same for all matches. Log your result as a win, draw, or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🏉',
  },
  {
    slug: 'hurdles',
    name: 'Hurdles',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Race the other players over 60m and five hurdles, at the height the Kaiārahi sets on the day.",
    rules: "Knocking a hurdle over is allowed. Going round one, or trailing a leg beside it, is not. First across the line wins. Log your result as a win, draw or loss; a time may be recorded alongside.",
    videoPlaceholder: true,
    emoji: '🏃',
    recordsTime: true,
  },
  {
    slug: '50m-sprint',
    name: '50m Sprint',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '50m' },
    ],
    howToPerform: "Sprint 50m from a standing start, on your own or in a race, as fast as you can.",
    rules: "Standing start, no blocks. Timed from your first movement to your chest crossing the line, by a Kaiārahi with a stopwatch or from phone video, to a tenth of a second. Stay in your lane or your line. Everyone in a race logs their own time. Fastest time wins.",
    videoPlaceholder: true,
    emoji: '🏃',
  },
  {
    slug: '100m-sprint',
    name: '100m Sprint',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '100m' },
    ],
    howToPerform: "Sprint 100m from a standing start, on your own or in a race, as fast as you can.",
    rules: "Standing start, no blocks. Timed from your first movement to your chest crossing the line, by a Kaiārahi with a stopwatch or from phone video, to a tenth of a second. Stay in your lane or your line. Everyone in a race logs their own time. Fastest time wins.",
    videoPlaceholder: true,
    emoji: '🏃',
  },
  {
    slug: '200m-sprint',
    name: '200m Sprint',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '200m' },
    ],
    howToPerform: "Sprint 200m from a standing start, on your own or in a race, as fast as you can.",
    rules: "Standing start, no blocks. Timed from your first movement to your chest crossing the line, by a Kaiārahi with a stopwatch or from phone video, to a tenth of a second. Stay in your lane or your line. Everyone in a race logs their own time. Fastest time wins.",
    videoPlaceholder: true,
    emoji: '🏃',
  },
  {
    slug: 'sport-stacking',
    name: 'Sport Stacking',
    domain: 'Speed',
    domainNumber: 4,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '3-3-3', detail: 'Three pyramids of three' },
      { level: 2, name: '3-6-3', detail: 'Pyramids of three, six and three' },
      { level: 3, name: 'Cycle', detail: '3-6-3, then 6-6, then 1-10-1, finishing back in 3-6-3' },
    ],
    howToPerform: "Choose your level and set out twelve stacking cups. Build the level's pattern up into pyramids and back down into stacks, left to right, as fast as you can. 3-3-3 is three pyramids of three; 3-6-3 is pyramids of three, six and three; the Cycle is 3-6-3, then 6-6, then 1-10-1, finishing back in 3-6-3.",
    rules: "Declare your level before starting. Timed from your first touch to the last cup down. Build and take down left to right. A pyramid that falls must be fixed before you move on. Fastest time at your level wins; a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🥤',
  },
  // ─── Domain 5: Stamina (Anaerobic Endurance until Sept 2026) ───
  {
    slug: 'windshield-wipers',
    name: 'Windshield Wipers',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Tuck Floor Wiper' },
      { level: 2, name: 'Floor Wipers' },
      { level: 3, name: 'Hanging Tuck Circles' },
      { level: 4, name: 'Hanging Circles' },
      { level: 5, name: 'Windshield Wipers' },
    ],
    howToPerform: "Hang from a pull-up bar and raise your legs to vertical (or set up on the floor for the lower tiers). Keeping your legs together, sweep them side to side in a controlled arc like a windshield wiper. Repeat for max reps.",
    rules: "Declare your tier before starting. One rep = a full sweep from one side to the other, under control, legs together. No swinging or using momentum. You have 2 minutes. Most reps at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🌀',
  },
  {
    slug: 'tibialis-curl',
    name: 'Tibialis Curl',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "Choose any load — tib bar, plate, or nothing — then sit or stand with your heels planted and the load over your forefoot. Keeping your legs straight and heels down, pull your toes up toward your shins as high as possible, then lower under control. Keep going for 2 minutes.",
    rules: "Declare your load before you start and stay on it for the whole set; enter the load (0 for bodyweight) and your reps. Heels stay planted throughout. Full range every rep: toes fully lifted at the top, controlled on the way down, or it does not count. You have 2 minutes. A heavier load always outranks a lighter one, and at the same load the most reps wins.",

    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    slug: 'finger-push-up',
    name: 'Finger Pushup',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Elevated Knee', detail: 'Knee finger pushups with hands elevated' },
      { level: 2, name: 'Knee Finger Pushup' },
      { level: 3, name: 'Finger Pushup' },
      { level: 4, name: '1 Arm Finger Pushup' },
    ],
    howToPerform: "Choose your tier and set up in a push-up position on your fingertips — the tiers reduce the number of fingers as they climb. Lower until your chest reaches the floor, then press back to full lockout. Repeat for max reps.",
    rules: "Declare your tier before starting. Fingertips only — palms never touch the floor. Chest to floor and full lockout every rep, body in one straight line. Only the fingers your tier allows. You have 2 minutes: most reps at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '👆',
  },
  {
    slug: 'ghd-situp',
    name: 'GHD Situp',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Crunch' },
      { level: 2, name: 'Sit Up' },
      { level: 3, name: 'GHD Situp' },
      { level: 4, name: 'Weighted GHD Situp', detail: 'Weight and reps give an estimated one-rep max', scoring: 'weight', records: 'reps', estimate: true },
    ],
    howToPerform: "Choose your level, from crunches up to the weighted GHD sit-up. Move through the full range for your level under control. Repeat for max reps.",
    rules: "Declare your level before starting. Full range every rep. You have 2 minutes: most reps at your level wins; a higher level always outranks a lower one. The top level, Weighted GHD Situp, is scored by weight and reps as an estimated one-rep max, measured against your bodyweight.",

    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    slug: 'leg-extension',
    name: 'Leg Extension Hold',
    domain: 'Stamina',
    domainNumber: 5,
    // Ladder removed Sept 2026 (difficulty review): the load IS the difficulty,
    // so it is entered rather than picked off a ladder. Heavier wins, longest
    // hold breaks the tie.
    inputMode: 'weight+time',
    hasDifficultyTiers: false,
    howToPerform: "Sit tall on a bench or box with your knees in line with the edge and your chosen load set across your ankles. Extend both legs until your knees are fully locked and level, then hold that position for as long as you can.",
    rules: "Record the load you used. The timer starts when both knees reach full lockout and stops the moment either leg drops below level. Hips stay on the bench and hands off the thighs. Heaviest load wins; within a load, the longest hold wins.",

    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    slug: 'sandbag-to-shoulder',
    name: 'Sandbag to Shoulder',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'strength',
    hasDifficultyTiers: false,
    howToPerform: "A bar is set at shoulder height. Starting with the sandbag on the ground, lift it over the bar so it fully clears and lands on the other side. Move around the bar and repeat. Each time the sandbag fully clears the bar counts as one rep.",
    rules: "Bar must be set to the individual player's shoulder height. The sandbag must fully clear the bar and land on the other side to count as a rep. Any lifting technique is fine. Enter the sandbag's load and your reps: you rank on your estimated one-rep max, and reps past 10 count as 10.",
    videoPlaceholder: true,
    emoji: '💼',
  },
  {
    slug: 'wall-sit',
    name: 'Wall Sit',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'hold',
    hasDifficultyTiers: false,
    howToPerform: "Set your back flat against a wall and slide down until your thighs are parallel to the ground, knees over ankles. Hold the position for as long as you can.",
    rules: "Thighs stay at or below parallel with knees at roughly 90 degrees; the hold ends when your hips rise above the line or you push off the wall with your hands. Longest hold wins.",
    videoPlaceholder: true,
    emoji: '🪑',
  },
  {
    slug: 'toe-lift',
    name: 'Toe Lift',
    domain: 'Stamina',
    domainNumber: 5,
    // Changed Sept 2026 (Tāne): a hold, like Leg Ext Hold. The load is entered,
    // heavier wins, the longest hold breaks the tie. Bodyweight is 0kg.
    inputMode: 'weight+time',
    hasDifficultyTiers: false,
    howToPerform: "Stand tall with your heels planted and your chosen load set across your forefoot, or no load at all. Keeping your legs straight and heels glued to the floor, lift your toes and forefoot as high as you can toward your shins and hold them there for as long as you can.",
    rules: "Record the load you used (0 for none). The timer starts when the toes reach the top and stops the moment they drop or a heel lifts. No rocking back. Heaviest load wins; within a load, the longest hold wins.",

    videoPlaceholder: true,
    emoji: '🦶',
  },
  {
    slug: 'calf-raises',
    name: 'Calf Raises',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Calf Raise' },
      { level: 2, name: 'Deficit Calf Raise', detail: 'Balls of both feet on a step, heels dropping below the step each rep' },
      { level: 3, name: 'Single Leg Calf Raise' },
      { level: 4, name: 'Toe Calf Raise', detail: 'On the step with a full deficit, rising until only the tips of the toes touch, like en pointe' },
      { level: 5, name: 'SL Toe Calf Raise', detail: 'The toe calf raise on one leg, the other held clear' },
    ],
    howToPerform: 'Stand tall with the balls of your feet loaded, on the floor or on the edge of a step as your level calls for. Drive up as high as your level asks, pause at the top, then lower all the way down under control. Keep the knee straight throughout.',
    rules: 'Declare your level before starting. Every rep reaches the full height of your level at the top (only the tips of the toes touching on Toe Calf Raise and above) and, on a deficit level, a full stretch at the bottom. A part rep does not count. Knees stay straight; bending them to bounce ends the set. One hand may rest on a wall for balance but must not take weight. You have 2 minutes: most reps at your level wins; a higher level always outranks a lower one.',
    videoPlaceholder: true,
    emoji: '🦵',
  },
  {
    // Added Sept 2026 (Tāne). A hold: longest wins.
    slug: 'back-extension',
    name: 'Back Extension',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Bird Dog', detail: 'On hands and knees, one arm and the opposite leg held out straight and level' },
      { level: 2, name: 'Superman', detail: 'Face down on the floor, arms, chest and legs lifted off the floor' },
      { level: 3, name: 'Back Ext', detail: 'Hips on a back extension bench or GHD pad, body held straight and level, hands at the chest' },
      { level: 4, name: 'Straight Arm Ext', detail: 'The back extension with the arms held straight overhead' },
    ],
    howToPerform: 'Get into the position for your level, from a bird dog on hands and knees up to a straight-arm hold on a back extension bench, and hold it as long as you can with your body in one straight line.',
    rules: 'Declare your level before starting. The timer starts when the position is set and stops when it breaks: a hand or knee lifts or the raised limbs drop on Bird Dog, the chest or legs touch down on Superman, and the body drops below level on the bench levels. Longest hold at your level wins; a higher level always outranks a lower one.',
    videoPlaceholder: true,
    emoji: '🦸',
  },
  {
    slug: 'wrist-extension',
    name: 'Wrist Extension',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "Rest your forearm on a bench or your thigh, palm down, with the load in your hand and your wrist just past the edge. Lift the back of your hand up as far as it goes, then lower under control. Keep going for 2 minutes.",
    rules: "Declare your load before you start and stay on it for the whole set; enter the load (0 for bodyweight) and your reps. The forearm stays on its support and only the wrist moves. Full range every rep, or it does not count. Either arm. You have 2 minutes. A heavier load always outranks a lighter one, and at the same load the most reps wins.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  // Added 15 Oct 2026 (Tāne): four arm events, all load then reps in 2 minutes,
  // like Reverse Wrist Ext. Any kit (dumbbells, bar, cable); the load is the total lifted.
  {
    slug: 'skullcrusher',
    name: 'Skullcrusher',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "Lie on your back on a bench or the floor, holding the load above your chest with straight arms. Keeping your upper arms still, bend only at the elbows to lower the load to your forehead, then straighten your arms again. Keep going for 2 minutes.",
    rules: "Declare your load before you start and stay on it for the whole set; enter the total load lifted (any kit: dumbbells, bar or cable) and your reps. The upper arms stay still and only the elbows move. Full range every rep: load to the forehead, arms locked out at the top, or it does not count. You have 2 minutes. A heavier load always outranks a lighter one, and at the same load the most reps wins.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'strict-curl',
    name: 'Strict Curl',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "Stand tall with your back against a wall, holding the load at arm's length, palms forward. Curl it up to your shoulders by bending only at the elbows, then lower it all the way. Keep going for 2 minutes.",
    rules: "Declare your load before you start and stay on it for the whole set; enter the total load lifted (any kit: dumbbells, bar or cable) and your reps. Back and head stay on the wall, elbows at your sides, no swing or lean. Full range every rep: arms straight at the bottom, load to the shoulders at the top, or it does not count. You have 2 minutes. A heavier load always outranks a lighter one, and at the same load the most reps wins.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'overhead-tricep-extension',
    name: 'OH Extension',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "Sit or stand tall holding the load overhead with straight arms. Keeping your upper arms beside your ears, bend at the elbows to lower the load behind your head, then press it back up to straight arms. Keep going for 2 minutes.",
    rules: "Declare your load before you start and stay on it for the whole set; enter the total load lifted (any kit: dumbbells, bar or cable) and your reps. Upper arms stay up beside the head and only the elbows move. Full range every rep: elbows fully bent at the bottom, arms locked out overhead at the top, or it does not count. You have 2 minutes. A heavier load always outranks a lighter one, and at the same load the most reps wins.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'hang',
    name: 'Hang',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Feet Assisted Hang', detail: 'Feet on the floor or a box, taking light support' },
      { level: 2, name: 'Two-Hand Hang', detail: 'Both hands on the bar, feet off the floor' },
      { level: 3, name: 'One-Arm Hang', detail: 'One hand on the bar, feet off the floor' },
    ],
    howToPerform: "Hang from a bar with straight arms and hold as long as you can.",
    rules: "Overhand grip. Chalk is fine, straps are not. The timer stops when a hand leaves the bar or the feet take more than light support. Longest hold at your level wins; a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🙌',
  },
  {
    slug: 'chin-up-contest',
    name: 'Muscle Ups',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Ring Row' },
      { level: 2, name: 'Elevated Ring Row', detail: 'Feet raised on a box' },
      { level: 3, name: 'Banded Chinup' },
      { level: 4, name: 'Chinup' },
      { level: 5, name: 'Muscle Up' },
    ],
    howToPerform: "Choose your level, from ring rows up to the muscle up. Start each rep from a straight-arm hang (or straight arms under the rings on a row), pull until your chin clears the bar (your chest reaches the rings on a row, or you press out over the bar on a muscle up), then lower back to straight arms. Keep going for 2 minutes.",
    rules: "Declare your level before starting. Palms facing you on the chinup levels. Straight arms at the bottom of every rep; chin over the bar at the top (chest to the rings on a row, arms locked out over the bar on a muscle up). No kipping or leg swing below the muscle up. You have 2 minutes: most reps at your level inside 2 minutes wins, and a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '💪',
  },
  {
    slug: 'crucifix-hold',
    name: 'Crucifix Hold',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'weight+time',
    hasDifficultyTiers: false,
    howToPerform: "Stand tall with a dumbbell or plate in each hand. Raise your arms straight out to the sides to shoulder height, palms down, and hold.",
    rules: "Record the TOTAL load in both hands. The timer starts when both arms reach shoulder height and stops the moment either hand drops below the shoulder or an elbow bends. No leaning back. Heaviest load wins; within a load, the longest hold wins.",
    videoPlaceholder: true,
    emoji: '✝️',
  },
  {
    slug: 'horse-stance',
    name: 'Horse Stance',
    domain: 'Stamina',
    domainNumber: 5,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '3 Step', detail: 'Feet three foot-lengths apart: lay a foot sideways across the gap three times' },
      { level: 2, name: '5 Step', detail: 'Feet five foot-lengths apart' },
      { level: 3, name: '7 Step', detail: 'Feet seven foot-lengths apart' },
    ],
    howToPerform: "Choose your level and set your feet that many steps apart (a step is one foot turned sideways across the gap). Toes forward, sink until your thighs are level with the floor, back upright, and hold.",
    rules: "Declare your level and measure the gap before starting: lay a foot sideways across it, heel to toe, that many times. The timer starts when the thighs reach level and stops when the hips rise above it. Back upright, hands off the legs. Longest hold at your level wins; a higher level always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🐎',
  },
  // ─── Domain 6: Endurance ───
  {
    slug: 'burpee-broad-jump',
    name: 'Burpee Broad Jump',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Perform a burpee, chest to the floor and back to your feet, then a two-foot broad jump forward. Repeat the burpee and jump down the course for any distance. Your time is compared over 100m.",
    rules: "Every rep is a full burpee (chest touches the floor) followed by a two-foot broad jump, with no running or walking forward. Timed from the start signal to crossing the line. Short distances earn the low colours; the timed colours need the full 100m.",
    videoPlaceholder: true,
    emoji: '💨',
    referenceMetres: 100,
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'running',
    name: 'Running',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Run any distance of 1000m or more on a measured course or a GPS watch, as hard as you can hold. Pace yourself to finish strong.",
    rules: "Timed from the start signal to the end of your distance. Enter the distance you covered and your time. Any distance of at least 1000m counts. Your effort is ranked on the 1000m time it predicts (Riegel's formula, the standard endurance prediction), so a faster pace over a longer distance is a better effort: a 4:00 km beats a 15:00 3km, which predicts about 4:41.",
    videoPlaceholder: true,
    emoji: '🏃',
    referenceMetres: 1000,
    recordDistances: LONG_RECORD_DISTANCES,
  },
  {
    slug: 'cycling',
    name: 'Cycling',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Ride any distance of 1000m or more, on the bike erg or a measured course set up on the day, as hard as you can hold.",
    rules: "Timed from a stationary start to the end of your distance. Same bike setup available to all players; seat height adjustment allowed. Enter the distance you covered and your time. Any distance of at least 1000m counts. Your effort is ranked on the 1000m time it predicts (Riegel's formula, the standard endurance prediction), so a faster pace over a longer distance is a better effort: a 4:00 km beats a 15:00 3km, which predicts about 4:41.",
    videoPlaceholder: true,
    emoji: '🚴',
    referenceMetres: 1000,
    recordDistances: LONG_RECORD_DISTANCES,
  },
  {
    slug: 'ski-erg',
    name: 'Ski Erg',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Set the monitor, then drive the handles down with your whole body, hinging hard at the hips and finishing each pull past your thighs. Cover any distance of 1000m or more and empty the tank.",
    rules: "Distance and time are read from the erg monitor from a dead start. Any damper setting. Enter the distance you covered and your time. Any distance of at least 1000m counts. Your effort is ranked on the 1000m time it predicts (Riegel's formula, the standard endurance prediction), so a faster pace over a longer distance is a better effort: a 4:00 km beats a 15:00 3km, which predicts about 4:41.",
    videoPlaceholder: true,
    emoji: '⛷️',
    referenceMetres: 1000,
    recordDistances: LONG_RECORD_DISTANCES,
  },
  {
    slug: 'row-erg',
    name: 'Row Erg',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Strap in, and row with the sequence legs-body-arms on the drive, arms-body-legs on the recovery. Cover any distance of 1000m or more, keeping the handle moving and driving hard through the finish.",
    rules: "Distance and time are read from the erg monitor from a dead start. Any damper setting. Enter the distance you covered and your time. Any distance of at least 1000m counts. Your effort is ranked on the 1000m time it predicts (Riegel's formula, the standard endurance prediction), so a faster pace over a longer distance is a better effort: a 4:00 km beats a 15:00 3km, which predicts about 4:41.",
    videoPlaceholder: true,
    emoji: '🚣',
    referenceMetres: 1000,
    recordDistances: LONG_RECORD_DISTANCES,
  },
  {
    slug: 'sandbag-carry',
    name: 'Sandbag Carry',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'weight+distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Pick the sandbag up off the floor and carry it as far and as fast as you can. Bear hug it to the chest or take it on one shoulder, whichever you can hold. You may set it down to regrip; the clock keeps running.",
    rules: "The bag is carried against the body — no handles, straps or barrow. Timed from the start signal to the end of your distance. Enter the combined load, the distance you covered, and your time. Heavier always wins; at the same load the longer distance wins, and at the same load and distance the faster time wins. Setting the load down is allowed, but the clock never stops. The official distance is 200m: a colour needs the full 200m, carrying a load of at least the colour's share of your bodyweight, inside its time.",
    videoPlaceholder: true,
    emoji: '📦',
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    // REPLACES Duck Walk (Sept 2026). Not a rename: a bear crawl is not a duck
    // walk, so `duck-walk` history is deliberately NOT swept onto this slug.
    // Duck Walk survives as two rungs of this ladder, not as an event.
    slug: 'animal-crawl',
    name: 'Animal Crawl',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Crawl', detail: 'Hands and knees' },
      { level: 2, name: 'Bear Crawl', detail: 'Hands and feet, hips high, opposite hand and foot together' },
      { level: 3, name: 'Lizard Crawl', detail: 'Chest low, elbows bent, hips down' },
      { level: 4, name: 'Duck Walk', detail: 'Deep squat, hips below knees, stepping without standing up' },
    ],
    howToPerform: "Choose your crawl, then cover any distance in it without breaking position. 100m or more counts for colours.",
    rules: "Declare your crawl before starting. Hold the position for the whole distance — standing up or dropping the knees stops the clock until you are back in position. A harder crawl always outranks an easier one. Within a crawl, enter the distance you covered and your time. Any distance of at least 100m counts for colours and game places. Your effort is ranked on the 100m time it predicts (Riegel's formula, the standard endurance prediction), so a faster pace over a longer distance is a better effort: a 1-minute 100m beats a 3-minute 200m. In training, a shorter effort still sets your record at 25m or 50m.",
    videoPlaceholder: true,
    emoji: '🦆',
    referenceMetres: 100,
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'bronco',
    name: 'Bronco Shuttle Test',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '1 Lap' },
      { level: 2, name: '2 Laps' },
      { level: 3, name: '3 Laps' },
      { level: 4, name: '4 Laps' },
      { level: 5, name: '5 Laps' },
    ],
    howToPerform: "Choose your lap tier. One lap is the rugby bronco shuttle: run 20m and back, 40m and back, then 60m and back, touching each line. Complete your tier's laps as fast as you can.",
    rules: "Declare your tier before starting. Touch every line with your foot on each shuttle — a missed line means returning to it. Timed from the start signal to the final line. Fastest time at your tier wins; a higher tier always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🏃',
  },
  {
    slug: 'farmer-carry',
    name: 'Farmer Carry',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'weight+distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Take a matched weight in each hand — farmer handles, dumbbells or kettlebells — stand tall, and walk it as far and as fast as you can. Shoulders back, arms hanging straight. You may set the weights down to regrip; the clock keeps running.",
    rules: "The two loads must match, and the load entered is their COMBINED weight. Both stay in your hands while you are moving — resting them on the body or a shoulder voids the attempt. Timed from the start signal to the end of your distance. Enter the combined load, the distance you covered, and your time. Heavier always wins; at the same load the longer distance wins, and at the same load and distance the faster time wins. Setting the load down is allowed, but the clock never stops. The official distance is 200m: a colour needs the full 200m, carrying a load of at least the colour's share of your bodyweight, inside its time.",
    videoPlaceholder: true,
    emoji: '🧳',
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'weighted-drag',
    name: 'Sled Pull',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'weight+distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Load the sled, take the strap or harness, and pull it 200m as fast as you can. Face forward and walk it out, or face the sled and pull hand over hand: either is allowed. You may stop to regrip; the clock keeps running.",
    rules: "The sled is DRAGGED on the ground for the whole distance: lifting or carrying any part of it voids the attempt. The load is the weight ADDED to the sled (0 for the empty sled), not the sled itself, so use the same sled each time. Timed from the start signal to the end of your distance. Enter the added load, the distance you covered, and your time. Heavier always wins; at the same load the longer distance wins, and at the same load and distance the faster time wins. Stopping is allowed, but the clock never stops. The official distance is 200m: a colour needs the full 200m, with at least the colour's share of your bodyweight added, inside its time.",
    videoPlaceholder: true,
    emoji: '🛷',
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'swim',
    name: 'Swim',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Swim 200m, the official distance, in a pool or on a measured open-water course, any stroke, as hard as you can hold. Pace yourself to finish strong.",
    rules: "Timed from the start signal to the touch at the end of your distance. Enter the distance you covered and your time. Any stroke; no fins, paddles or pull buoys. Your effort is ranked on the 200m time it predicts (Riegel's formula), so a faster pace over a longer distance is a better effort. A swim from 50m up to 200m ranks on its estimate, below any full 200m; a colour needs the full 200m.",
    videoPlaceholder: true,
    emoji: '🏊',
    // 200m since 12 Oct 2026 (was 100m). No swim had been scored, so nothing
    // is re-encoded.
    referenceMetres: 400,
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'skipping-rope',
    name: 'Skipping Rope',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Two-Foot Skip', detail: 'One jump for each turn of the rope' },
      { level: 2, name: 'Double Unders', detail: 'The rope passes twice under each jump' },
    ],
    howToPerform: "Skip without stopping on your level for as long as you can.",
    rules: "The timer stops at the first miss. Jump Rope in Control keeps the tricks and the Game; this is continuous skipping only.",
    videoPlaceholder: true,
    emoji: '🪢',
  },
  {
    slug: 'breath-hold',
    name: 'Breath Hold',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'hold',
    hasDifficultyTiers: false,
    howToPerform: "Sit or lie down on land, with a partner beside you. Breathe normally, then take one full breath in and hold it for as long as you can.",
    rules: "NEVER in or near water. Seated or lying down only. No fast or forced breathing before the hold. A partner stays beside you for the whole hold. Timed from the last breath in to the next breath out or in. Longest hold wins.",
    videoPlaceholder: true,
    emoji: '🫁',
  },
  {
    slug: 'sled-push',
    name: 'Sled Push',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'weight+distance+time',
    hasDifficultyTiers: false,
    howToPerform: "Load the sled, hands on the posts, and push it 200m as fast as you can. Arms straight or bent. You may stop; the clock keeps running.",
    rules: "The sled stays on the ground for the whole distance. The load is the weight ADDED to the sled (0 for the empty sled), not the sled itself, so use the same sled each time. Timed from the start signal to the end of your distance. Enter the added load, the distance you covered, and your time. Heavier always wins; at the same load the longer distance wins, and at the same load and distance the faster time wins. The official distance is 200m: a colour needs the full 200m, with at least the colour's share of your bodyweight added, inside its time.",
    videoPlaceholder: true,
    emoji: '🛷',
    recordDistances: SHORT_RECORD_DISTANCES,
  },
  {
    slug: 'kettlebell-snatch',
    name: 'Kettlebell Snatch',
    domain: 'Endurance',
    domainNumber: 6,
    inputMode: 'weight+reps',
    hasDifficultyTiers: false,
    howToPerform: "One kettlebell, 5 minutes. Swing it from between your legs to straight arm overhead in one movement and lock it out: that is a rep. Switch hands as often as you like.",
    rules: "Declare your bell before you start and stay on it; enter its weight and your reps. Every rep finishes with the arm straight and still overhead. The bell may rest overhead or in the rack, never on the floor: setting it down ends the set. You have 5 minutes. A heavier bell always outranks a lighter one, and with the same bell the most reps wins.",
    videoPlaceholder: true,
    emoji: '🏋️',
  },
  // ─── Domain 7: Flexibility ───
  {
    slug: 'rear-hand-clasp',
    name: 'Rear Hand Clasp',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Rear Clasp' },
      { level: 2, name: 'Finger Tips Touch' },
      { level: 3, name: 'Finger Clasp' },
      { level: 4, name: 'Palm Clasp' },
      { level: 5, name: 'Butterfly Clasp' },
    ],
    howToPerform: "Reach one arm over your shoulder and the other up your back behind you, working your hands toward each other — with the towel or blocks your tier allows. Clasp (or bridge the gap) and hold.",
    rules: "Declare your tier before starting. The timer starts when the position is set and stops when the grip or contact breaks. Stand or kneel tall — no hunching to cheat the distance. Either arm on top. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🙏',
  },
  {
    slug: 'bridge',
    name: 'Bridge',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Assisted Bridge' },
      { level: 2, name: 'Headstand Bridge' },
      { level: 3, name: 'Bridge' },
      { level: 4, name: 'Straight Arm Bridge' },
      { level: 5, name: 'Rainbow Bridge' },
    ],
    howToPerform: "Lie on your back with your hands planted beside your ears, fingers pointing toward your feet (or set up for your tier's variation). Press through hands and feet, lifting your hips and chest toward the ceiling into the bridge for your tier. Hold, and keep breathing.",
    rules: "Declare your tier before starting. The timer starts when the declared position is reached and stops when any part of it breaks. Arms straight where the tier requires it. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🌉',
  },
  {
    slug: 'forward-fold',
    name: 'Forward Fold',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Bent Leg Fold' },
      { level: 2, name: 'Straight Leg' },
      { level: 3, name: 'Hands to Knees' },
      { level: 4, name: 'Hands to Feet' },
      { level: 5, name: 'Fingertips to Floor', detail: 'Straight legs, fingertips reach the floor' },
      { level: 6, name: 'Palms to Floor', detail: 'Straight legs, palms flat on the floor' },
      { level: 7, name: 'Elbows to Toes', detail: 'Straight legs, elbows reach the toes' },
      { level: 8, name: 'Head to Legs', detail: 'Full fold — head touching the legs' },
    ],
    howToPerform: "Stand (or sit, for the elevated tier) with your legs together and fold forward from the hips, reaching toward the floor. Work to the depth your tier requires — fingertips, palms, elbows, or head to legs — and hold.",
    rules: "Declare your tier before starting. Legs straight where the tier requires it — no bent knees to cheat depth. Timer starts when the position is reached and stops when it breaks. No bouncing. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'needle-pose',
    name: 'Needle Pose',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Seated Quad Stretch' },
      { level: 2, name: 'Standing Quad Stretch' },
      { level: 3, name: 'Warrior Pose' },
      { level: 4, name: 'Wall Rear Split' },
      { level: 5, name: 'Band Assisted Needle' },
      { level: 6, name: 'Needle Pose' },
    ],
    howToPerform: "Standing on one leg, lift the other leg behind you and raise it toward the height your tier requires, folding your torso forward as the leg climbs — all the way to leg-to-head for the top tier. Use the wall only if your tier allows it. Hold.",
    rules: "Declare your tier before starting. The lifted leg must reach and hold the height your tier states. Timer starts when the position is set and stops when the leg drops or balance is lost. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🪡',
  },
  {
    slug: 'front-split',
    name: 'Forward Split',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '2 Blocks', detail: 'Front split supported on 2 blocks under the front hip' },
      { level: 2, name: '1.5 Blocks', detail: 'Front split supported on 1.5 blocks' },
      { level: 3, name: '1 Block', detail: 'Front split supported on 1 block' },
      { level: 4, name: '0.5 Blocks', detail: 'Front split supported on half a block' },
      { level: 5, name: 'Front Split' },
    ],
    howToPerform: "Slide one leg forward and one back into a front split, using the block height your tier allows under your front hip. Keep your hips square and both legs straight. Settle into the position and hold.",
    rules: "Declare your tier before starting. Hips square to the front leg, both legs straight, and resting on the stated block height (or the floor, for the full split). Timer starts when the position is set and stops when it lifts or breaks. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'middle-split',
    name: 'Middle Split',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '3 Blocks', detail: 'Middle split supported on 3 blocks' },
      { level: 2, name: '2 Blocks', detail: 'Middle split supported on 2 blocks' },
      { level: 3, name: '1.5 Blocks', detail: 'Middle split supported on 1.5 blocks' },
      { level: 4, name: '1 Block', detail: 'Middle split supported on 1 block' },
      { level: 5, name: '0.5 Blocks', detail: 'Middle split supported on half a block' },
      { level: 6, name: 'Middle Split' },
    ],
    howToPerform: "Slide your legs out to the sides into a middle split, resting at the block height your tier allows. Keep your knees pointing up or forward and your torso tall. Settle in and hold.",
    rules: "Declare your tier before starting. Legs straight, resting at the stated block height (or flat on the floor for the full split). Timer starts when the position is set and stops when it lifts or breaks. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'standing-split',
    name: 'Standing Split',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Ankle Height', detail: 'Standing leg lift to ankle height' },
      { level: 2, name: 'Knee Height', detail: 'Standing leg lift to knee height' },
      { level: 3, name: 'Hip Height', detail: 'Standing leg lift to hip height' },
      { level: 4, name: 'Rib Height' },
      { level: 5, name: 'Shoulder Height' },
      { level: 6, name: 'Head Height' },
      { level: 7, name: 'Standing Split' },
    ],
    howToPerform: "Standing on one leg, raise the other leg in front or to the side to the height your tier requires — ankle, knee, hip, or all the way to head height — with hand assistance only where your tier allows. Lock the knee where stated and hold.",
    rules: "Declare your tier before starting. The lifted leg holds the stated height with the knee locked where required; hand assistance only at the tiers that allow it. Timer starts when the position is set and stops when the leg drops. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'foot-behind-head',
    name: 'Foot Behind Head Pose',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Assisted Pidgeon Pose' },
      { level: 2, name: '90/90 Pose' },
      { level: 3, name: 'Pidgeon Pose' },
      { level: 4, name: 'Elevated Pidgeon Pose' },
      { level: 5, name: 'Foot to Head Pose' },
      { level: 6, name: 'Foot Behind Head Pose' },
      { level: 7, name: 'Both Feet Behind Head' },
    ],
    howToPerform: "Sit tall and work your leg up your body according to your tier — from assisted pigeon pose through to foot behind the head. Move in slowly, keep your spine as tall as you can, and hold the position.",
    rules: "Declare your tier before starting. The timer starts when the declared position is reached and stops when the leg slips or the position breaks. No forcing the leg with jerky movements. Either leg. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🦶',
  },
  {
    slug: 'pancake',
    name: 'Pancake',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '3 Blocks', detail: 'Seated elevated on 3 blocks' },
      { level: 2, name: '2 Blocks', detail: 'Seated elevated on 2 blocks' },
      { level: 3, name: '1.5 Blocks', detail: 'Seated elevated on 1.5 blocks' },
      { level: 4, name: '1 Block', detail: 'Seated elevated on 1 block' },
      { level: 5, name: '0.5 Blocks', detail: 'Seated elevated on half a block' },
      { level: 6, name: 'Elbows to Floor', detail: 'Fold forward until the elbows rest flat on the floor' },
      { level: 7, name: 'Head to Floor', detail: 'Fold forward until the head touches the floor' },
    ],
    howToPerform: "Sit with your legs wide and fold your torso forward between them, resting at the block height your tier allows — down to hands, then head, on the floor for the top tiers. Keep your back long and legs straight. Hold.",
    rules: "Declare your tier before starting. Legs straight and knees pointing up; torso resting at the stated depth. Timer starts when the position is set and stops when it lifts. No bouncing. Longest hold at your tier wins; a higher tier always outranks a lower one.",

    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'side-bend',
    name: 'Side Bend',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Standing Bend', detail: 'Feet planted, one arm overhead, bend directly to the side' },
      { level: 2, name: 'Gate Pose', detail: 'Parighasana — kneel on one knee, opposite leg extended to the side, bend over it' },
      { level: 3, name: 'Seated Bend', detail: 'Parsva Upavistha — seated wide-legged, torso laid along one leg reaching the foot' },
      { level: 4, name: 'Half Straddle Side Bend' },
      { level: 5, name: 'Pancake Side Bend' },
    ],
    howToPerform: "Declare your tier, then bend laterally into the position and hold it still. Keep both hips grounded and the movement purely side-on, not rotating or leaning forward.",
    rules: "Declare your tier before starting. Hips stay square and grounded; leaning forward or twisting voids the hold. Longest hold at your tier wins, and a higher tier always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'full-bound-twist',
    name: 'Full Bound Twist',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Seated Twist', detail: 'Sit tall, rotate the torso and hold with one hand behind' },
      { level: 2, name: 'Half Lord', detail: 'Ardha Matsyendrasana — knee crossed over, elbow outside it, rotate toward the knee' },
      { level: 3, name: 'Semi Bound Twist' },
      { level: 4, name: 'Full Bound Twist', detail: 'Marichyasana D — deepest bound spinal rotation' },
    ],
    howToPerform: "Declare your tier, then rotate the spine into the position and hold it still, keeping your hips settled and the turn coming from the torso.",
    rules: "Declare your tier before starting. Hips stay grounded and the rotation comes from the spine, not from lifting off the seat. Longest hold at your tier wins, and a higher tier always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'seiza',
    name: 'Seiza',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Supported Kneel', detail: 'A block or cushion between the hips and the heels' },
      { level: 2, name: 'Seiza', detail: 'Hips resting fully on the heels, no support, tops of the feet flat' },
      { level: 3, name: 'Reclined Seiza', detail: 'Sitting on the heels and leaning back, shoulders toward the floor' },
      { level: 4, name: 'Backbend Seiza' },
      { level: 5, name: 'Seiza Bridge' },
      { level: 6, name: 'Rainbow Seiza' },
    ],
    howToPerform: "Kneel with your shins on the floor and your feet as your tier calls for, then sit your hips back onto your heels. Sit tall, breathe, and hold.",
    rules: "Declare your tier before starting. Hips stay in contact with the heels for the whole hold — lifting away ends it. Hands rest on the thighs and may not take weight, except on Reclined Kneel where they may brace behind you. Longest hold at your tier wins; a higher tier always outranks a lower one.",
    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'cobra-pose',
    name: 'Cobra Pose',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Sphinx Pose', detail: 'Lying face down, propped on the forearms, hips on the floor' },
      { level: 2, name: 'Cobra Pose', detail: 'Arms straight, hips on the floor' },
      { level: 3, name: 'Partial King Cobra Pose', detail: 'Cobra with the knees bent, feet reaching toward the head' },
      { level: 4, name: 'King Cobra Pose', detail: 'Cobra with the head touching the feet' },
    ],
    howToPerform: "Lie face down and press up into your level's position. Hold it as long as you can.",
    rules: "Hips stay on the floor at every level. Time stops when you leave the position.",
    videoPlaceholder: true,
    emoji: '🐍',
  },
  {
    slug: 'butterfly-pose',
    name: 'Butterfly Pose',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'High Butterfly', detail: 'Soles together, heels a forearm\'s length from the hips, back straight' },
      { level: 2, name: 'Low Butterfly', detail: 'Heels pulled in to touch the groin, back straight' },
      { level: 3, name: 'Elbows to Floor', detail: 'Folding forward until both elbows touch the floor' },
      { level: 4, name: 'Head to Feet', detail: 'Folding forward until the forehead touches the feet' },
      { level: 5, name: 'Chest to Floor', detail: 'Chest flat on the floor, knees down' },
    ],
    howToPerform: "Sit with the soles of your feet together and your knees out to the sides. Take your level's position and hold.",
    rules: "Soles stay together. Hands may hold the feet. Time stops when you leave the position.",
    videoPlaceholder: true,
    emoji: '🦋',
  },
  {
    slug: 'deep-squat',
    name: 'Deep Squat',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Supported', detail: 'Holding a post, or heels raised on a plate' },
      { level: 2, name: 'Heels Down', detail: 'Heels flat, hips below the knees, hands free' },
      { level: 3, name: 'Feet Together', detail: 'Feet touching, heels flat, hips below the knees' },
      { level: 4, name: 'Overhead', detail: 'Heels flat, feet hip width, a stick held overhead on straight arms' },
      { level: 5, name: 'Feet Together Overhead', detail: 'Feet touching, heels flat, stick overhead' },
    ],
    howToPerform: "Squat as low as you can into your level's position and hold.",
    rules: "Hips must stay below the knees. Heels stay flat from D2 up. Time stops when you leave the position.",
    videoPlaceholder: true,
    emoji: '🧘',
  },
  {
    slug: 'bent-wrist-stretch',
    name: 'Bent Wrist Stretch',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Hand Assisted', detail: 'The other hand eases the back of the hand toward the forearm' },
      { level: 2, name: 'Seated', detail: 'Sitting back on the heels, backs of the hands on the floor beside the knees, fingers pointing back, elbows bent' },
      { level: 3, name: 'Kneeling, Arms Straight', detail: 'Backs of the hands flat in front of the knees, fingers pointing back, arms straight' },
      { level: 4, name: 'Knee Plank', detail: 'On the knees with the hips straight, weight forward over the backs of the hands' },
      { level: 5, name: 'Full Plank', detail: 'A full plank on the backs of the hands, fingers pointing back to the feet' },
      { level: 6, name: '1 Arm Plank', detail: 'A full plank on the back of one hand' },
    ],
    howToPerform: "Place the backs of your hands on the floor, fingernails down, fingers pointing back toward you. Take your level's position and hold.",
    rules: "The backs of the hands stay flat from D2 up, with the knuckles and fingernails on the floor. Arms straight from D3 up. Time stops when a hand lifts or turns.",
    videoPlaceholder: true,
    emoji: '✋',
  },
  {
    slug: 'shoulder-dislocate',
    name: 'Shoulder Dislocate',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Band', detail: 'A resistance band or towel, any width' },
      { level: 2, name: 'Stick, Very Wide (2× shoulder width)' },
      { level: 3, name: 'Stick, Wide (1.75×)' },
      { level: 4, name: 'Stick, Medium (1.5×)' },
      { level: 5, name: 'Stick, Narrow (1.25×)' },
    ],
    howToPerform: "Hold the band or stick in front of your hips with both hands at your level's width. With straight arms, take it over your head and down behind your back, then bring it back to the front. That is one rep.",
    rules: "Arms stay straight the whole way. Hands may not slide wider during the set. Shoulder width is measured across the outside of the shoulders.",
    videoPlaceholder: true,
    emoji: '🔄',
  },
  {
    slug: 'cheststand',
    name: 'Cheststand',
    domain: 'Flexibility',
    domainNumber: 7,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Puppy Pose', detail: 'On the knees, arms forward, chest and chin lowered to the floor' },
      { level: 2, name: 'Puppy Pose, One Leg Up', detail: 'Puppy pose with one straight leg lifted behind' },
      { level: 3, name: 'Wall Supported Cheststand', detail: 'Chest and chin down, legs lifted with the feet on a wall' },
      { level: 4, name: 'Block Supported Cheststand', detail: 'Chest and chin down, legs lifted with a block under the hips' },
      { level: 5, name: 'Cheststand', detail: 'Chest and chin down, legs lifted free' },
    ],
    howToPerform: "Lower the chest and chin to the floor with the hips above them, then lift the legs for your level and hold.",
    rules: "Build up on a mat. No kicking up with force. Chest and chin stay on the floor, hands flat. The timer stops when the shape breaks.",
    videoPlaceholder: true,
    emoji: '🤸',
  },
  // ─── Domain 8: Control (Body Awareness until Nov 2026) ───
  {
    // Moved Calisthenics -> Body Awareness (Sept 2026); slug stays 'rope-climb'
    // so its history stays attached. Topped with a Game rung: the drill ladder
    // is a timed effort, and the Game term is NOT inverted (see encodeDiffTime),
    // or a loss would outrank a win.
    slug: 'rope-climb',
    name: 'Climbing',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Climb Time Trial', detail: 'Climb the marked route, timed from the start signal to the top touch' },
      { level: 2, name: 'Game', detail: 'Like HORSE: players take turns to nominate a climb, the fastest up it takes the point, first to 3 points wins', scoring: 'sport' },
    ],
    howToPerform: "Climb the marked route from a standing start as fast as you can, touch the top, then come down under control. At the Game level, race other players head to head.",
    rules: "The route and its height are set and marked by the Kaiārahi and must be the same for all players. Timed from the start signal to the top touch; fastest wins. No jumping start. Descend under control. Game: first to the top wins.",

    videoPlaceholder: true,
    emoji: '🪢',
  },
  {
    slug: 'tae-kwon-do',
    name: 'Tae Kwon Do',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Spar a light-contact, points-based taekwondo match. Score with controlled kicks and punches to the scoring zones — head contact only where protective gear and both players' experience allow.",
    rules: "Light contact only — control is the standard, and the Kaiārahi stops the match at any excessive contact. Round length and scoring zones set on the day. Protective gear worn where available. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🥋',
  },
  {
    slug: 'breakdancing',
    name: 'Breakdancing',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Top Rock + Footwork + Freeze' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Perform top rock and footwork finished with a freeze, continuously, for as long as you can, staying clean and in control. At the Game level, battle other players.",
    rules: "The timer runs while the sequence is performed to a recognisable standard. A stumble, extra support, or loss of the pattern stops the clock. Longest time wins. Game: format and judging are set by the Kaiārahi.",

    videoPlaceholder: true,
    emoji: '💃',
  },
  {
    slug: 'trampolining',
    name: 'Trampolining',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Bounce to Butt' },
      { level: 2, name: 'Bounce to Back' },
      { level: 3, name: 'Forward Flip' },
      { level: 4, name: 'Back Flip' },
      { level: 5, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier, from basic bounces to spins and flips. Perform your tier's skill on the trampoline for consecutive clean reps — land balanced in the centre and go straight into the next rep.",
    rules: "Declare your tier before starting. A rep counts when the skill is completed and landed under control on the feet. The set ends when you stop, land off-balance, or break the sequence. Flips only with Kaiārahi approval and supervision. Most consecutive reps at your tier wins; a higher tier always outranks a lower one. Game: skill for skill. Land a skill and your opponent must match it; miss and take a letter. Five letters loses.",

    videoPlaceholder: true,
    emoji: '🎪',
  },
  {
    slug: 'jump-rope',
    name: 'Jump Rope',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Single Dutch' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Single dutch: two people turn a long rope and you jump in it. Skip continuously, counting every clean jump, until you trip or stop. At the Game level, compete head to head.",
    rules: "Only clean jumps count. The set ends when the rope stops or catches. Most consecutive jumps wins. Game: side by side, thirty seconds, most jumps wins.",

    videoPlaceholder: true,
    emoji: '🪢',
  },
  {
    slug: 'gymnastics',
    name: 'Floor Gymnastics',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Forward Roll' },
      { level: 2, name: 'Back Roll' },
      { level: 3, name: 'Cartwheel' },
      { level: 4, name: 'Handspring', detail: 'Front or back handspring' },
      { level: 5, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier, from forward rolls up to back handsprings. Perform your tier's skill for clean, consecutive reps on the mats — finish each rep in control before starting the next.",
    rules: "Declare your tier before starting. A rep counts when the skill is completed to a clean standard and finished under control. Mats required; handsprings only with Kaiārahi approval. Most reps at your tier wins; a higher tier always outranks a lower one. Game: skill for skill on floor skills. Land a skill and your opponent must match it; miss and take a letter. Five letters loses.",

    videoPlaceholder: true,
    emoji: '🤸',
  },
  {
    slug: 'balance-ball',
    name: 'Balance Ball',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Seated' },
      { level: 2, name: 'Kneeling' },
      { level: 3, name: 'Kneeling · No Hands', detail: 'Kneeling on the ball with no hands touching it' },
      { level: 4, name: 'Standing · With Hands' },
      { level: 5, name: 'Standing' },
      { level: 6, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier and mount the balance ball — seated, kneeling, or standing as your tier requires. Find your balance point and hold it as long as you can, using your hands only where the tier allows.",
    rules: "Declare your tier before starting. Timer starts when you are balanced in the declared position with no outside support and stops when any body part touches the floor or you leave the position. Spot the ball on soft ground or mats. Longest hold at your tier wins; a higher tier always outranks a lower one. Game: side by side on two balls in the same position; the last player still balanced wins.",

    videoPlaceholder: true,
    emoji: '⚖️',
  },
  {
    slug: 'skate',
    name: 'SKATE',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Board Tilts' },
      { level: 2, name: '360 Spin' },
      { level: 3, name: 'Ollie' },
      { level: 4, name: 'Pop Shove It' },
      { level: 5, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your trick tier — from board tilts up to the pop shove it. Attempt the trick and land it rolling away clean. Every clean landing counts one rep.",
    rules: "Declare your tier before starting. A rep counts only when the trick is landed with both feet on the board, rolling away in control. Attempts are unlimited within the time the Kaiārahi sets. Most landed reps at your tier wins; a higher tier always outranks a lower one. Helmet required. Game: S.K.A.T.E. Land a trick and your opponent must match it; miss and take a letter. Spell SKATE and you lose.",

    videoPlaceholder: true,
    emoji: '🛹',
  },
  {
    slug: 'fencing',
    name: 'Fencing',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'sport',
    hasDifficultyTiers: false,
    howToPerform: "Fence a short bout — first to the target number of touches. Score by landing the blade on your opponent's scoring zone while defending your own with footwork and parries.",
    rules: "Bout format and target touches set by the Kaiārahi. Masks and chest protection required; only the equipment provided may be used. Clean, controlled touches only. Log your result as a win, draw or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🤺',
  },
  {
    slug: 'juggling',
    name: 'Juggling',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '2 Ball (both hands)' },
      { level: 2, name: '2 Ball (one hand)' },
      { level: 3, name: '3 Ball' },
      { level: 4, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier — two balls in both hands, two in one hand, three, or four. Start the pattern and keep it running as long as you can. The attempt ends when a ball drops or the pattern breaks.",
    rules: "Declare your tier before starting. Timer starts with the first throw and stops when a ball is dropped or caught against the body, or the pattern stops. Any props (balls, beanbags, clubs). Longest continuous juggle at your tier wins; a higher tier always outranks a lower one. Game: side by side, same pattern; the last one still juggling wins.",

    videoPlaceholder: true,
    emoji: '🤹',
  },
  {
    slug: 'foot-juggling',
    name: 'Foot Juggling',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: '2 Bounce' },
      { level: 2, name: '1 Bounce' },
      { level: 3, name: 'No Bounce' },
      { level: 4, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: 'Keep a football (soccer ball) in the air using only your feet, knees, and legs. Each tier allows fewer bounces between touches, from two down to none. Count how many consecutive touches you complete before the ball hits the ground.',
    rules: 'Use a standard soccer ball. Touches must be below the waist — no hands or arms. Your tier sets how many ground bounces are allowed between touches. Count consecutive touches. Submit your best total from one continuous attempt. Must be witnessed by a judge or filmed. Game: side-by-side keepy-uppies; the last ball up wins.',
    videoPlaceholder: true,
    emoji: '⚽',
  },
  {
    slug: 'slackline',
    name: 'Slackline',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Single Leg Balance' },
      { level: 2, name: 'Beam' },
      { level: 3, name: 'Slackline' },
      { level: 4, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier, then hold the balance for as long as you can. Use your arms and gaze to stay centred.",
    rules: "Declare your tier before starting. The clock starts once you are balanced unassisted and stops the moment a foot touches the ground or a support. Longest time at your tier wins; a higher tier always outranks a lower one. Game: side by side on two lines; the last one on wins.",
    videoPlaceholder: true,
    emoji: '🎪',
  },
  {
    slug: 'diving',
    name: 'Diving',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Dive' },
      { level: 2, name: '1m Dive' },
      { level: 3, name: '2m Dive' },
      { level: 4, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier and dive from the pool edge or a low board into water deep enough for it: from sitting, from kneeling, standing, or a forward somersault entry. Count your clean dives.",
    rules: "Only in water of a safe depth for the dive, with a Kaiārahi watching. A clean dive enters hands first (feet first after a somersault) with the body straight and no belly or back flop. Declare your tier before starting; most clean dives at your tier wins, and a higher tier always outranks a lower one. Game: dive head to head, judged on entry and form. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🤿',
  },
  {
    slug: 'poi',
    name: 'Poi',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Single Poi Spin' },
      { level: 2, name: 'Two Poi Same Way' },
      { level: 3, name: 'Weave' },
      { level: 4, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Choose your tier and keep the pattern going as long as you can: one poi spinning, two poi spinning together in the same direction, or the weave. The attempt ends when a poi tangles, stops or hits you.",
    rules: "Declare your tier before starting. Timer starts with the first full circle and stops when the pattern breaks. Longest continuous spin at your tier wins; a higher tier always outranks a lower one. Game: side by side, same pattern; the last one still spinning wins.",
    videoPlaceholder: true,
    emoji: '🪢',
  },
  {
    slug: 'ti-rakau',
    name: 'Tī Rākau',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Solo Pattern', detail: 'One pair of sticks: tap, flip and catch in rhythm, alone' },
      { level: 2, name: 'Partner Toss', detail: 'With a partner, one stick each, tossed across at the same time' },
      { level: 3, name: 'Partner Two Sticks', detail: 'With a partner, both sticks each, tossed across together' },
      { level: 4, name: 'Four Square', detail: 'Four players in a square, sticks passed around in rhythm' },
      { level: 5, name: 'Song Pattern', detail: 'The full pattern kept in time with a waiata' },
    ],
    howToPerform: "Kneel facing your partner or group with your rākau. Run your level's pattern in time and count the clean rounds before a stick drops or the rhythm breaks.",
    rules: "A round counts only if every stick is caught and the rhythm holds. At D2 and up the score is shared by the partners or the group.",
    videoPlaceholder: true,
    emoji: '🥢',
  },
  {
    slug: 'hula-hoop',
    name: 'Hula Hoop',
    domain: 'Control',
    domainNumber: 8,
    inputMode: 'difficulty+time',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wrist Spin' },
      { level: 2, name: 'Wrist to Wrist' },
      { level: 3, name: 'Behind the Back Wrist to Wrist' },
      { level: 4, name: 'Game', detail: 'Side by side, same pattern; the last hoop still going wins', scoring: 'sport' },
    ],
    howToPerform: "Choose your level and keep the hoop going as long as you can: spinning on one wrist, passed from wrist to wrist, or passed wrist to wrist behind your back. The attempt ends when the hoop drops or stops.",
    rules: "Declare your level before starting. Timer starts with the first full turn and stops when the pattern breaks. Longest continuous spin at your level wins; a higher level always outranks a lower one. Game: side by side, same pattern; the last hoop still going wins.",
    videoPlaceholder: true,
    emoji: '⭕',
  },
  // ─── Domain 9: Coordination ───
  {
    slug: 'volleyball',
    name: 'Volleyball',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: 'Play a standard game of volleyball against your opponent. One-on-one or two-a-side over a net; first to 11 points (win by 2) takes the match. Use standard volleyball rules. A judge or agreed witness must observe the match.',
    rules: 'Standard volleyball rules apply. One-on-one or two-a-side; first to 11 points wins (must win by 2). If no court is available, a modified court may be used with judge approval. Record win, draw (if agreed), or loss and the final score.',
    videoPlaceholder: true,
    emoji: '🏐',
  },
  {
    slug: 'baseball',
    name: 'Baseball',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Bat and Catch Drill', detail: 'Hit or throw and catch with a partner; a drop ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format baseball contest — batting, pitching, and fielding, scaled to numbers and space. The Kaiārahi sets the format on the day (hitting duels, over-the-line, or a quick innings game).",
    rules: "Format and scoring set by the Kaiārahi before play and kept the same for all matches. Log your result as a win, draw, or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '⚾',
  },
  {
    slug: 'teqball',
    name: 'Teqball',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play teqball over the curved table (or a bench substitute) — football tennis, no hands. Return the ball over the table using any part of your body except arms and hands, within the touch limit.",
    rules: "First to the target points, set by the Kaiārahi. No hands or arms; maximum three touches per side and no consecutive touches with the same body part. Log your result as a win or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '⚽',
  },
  {
    slug: 'tennis',
    name: 'Tennis',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Drill', detail: 'Consecutive hits against a wall; a miss ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format tennis match — full court or short court to suit space. Serve diagonally, rally, and take your chances at the net.",
    rules: "Format (games or first-to points, serve rules) set by the Kaiārahi and kept the same for all matches. Log your result as a win, draw, or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🎾',
  },
  {
    slug: 'cricket',
    name: 'Cricket',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Bat and Catch Drill', detail: 'Hit or throw and catch with a partner; a drop ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a quick-format cricket contest — batting, bowling, and fielding in a compressed game (pairs cricket or a set number of overs each).",
    rules: "Format set by the Kaiārahi: overs per side, runs and dismissal rules, kept the same for all matches. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🏏',
  },
  {
    slug: 'badminton',
    name: 'Badminton',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short badminton match. Serve underarm and diagonal, then rally — use clears, drops, and smashes to move your opponent around the court.",
    rules: "First to the target points (rally scoring), set by the Kaiārahi. Standard badminton faults apply: shuttle must cross the net and land in, no double hits. Log your result as a win or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🏸',
  },
  {
    slug: 'basketball',
    name: 'Basketball',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Dribbling Drill', detail: 'Keep the ball bouncing under control; count until you lose it' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format basketball game — 1v1 or small-sided halfcourt, first to the target score. Check the ball at the top, and clear it behind the arc on each change of possession in halfcourt play.",
    rules: "Format (target score, 1s-and-2s scoring, game length) set by the Kaiārahi and kept the same for all matches. Standard violations apply — travels, double dribble, and fouls called honestly. Log your result as a win or loss.",

    videoPlaceholder: true,
    emoji: '🏀',
  },
  {
    slug: 'football',
    name: 'Football',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a small-sided football game — small goals, tight space, first to the target score or best score within the time. Keep the ball moving and press hard when you lose it.",
    rules: "Format (team size, goal size, game length) set by the Kaiārahi and kept the same for all matches. No slide tackles. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '⚽',
  },
  {
    slug: 'hockey',
    name: 'Hockey',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a small-sided hockey game with sticks and a ball — small goals, no keepers unless numbers allow. Keep the ball on the flat side of the stick and pass early.",
    rules: "Format set by the Kaiārahi and kept the same for all matches. Sticks below shoulder height at all times; no lifting the ball dangerously. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🏑',
  },
  {
    slug: 'squash',
    name: 'Squash',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Drill', detail: 'Consecutive hits against a wall; a miss ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short squash match. Serve from the service box, then rally off the front wall — take the T, and move your opponent into the corners.",
    rules: "First to the target points, set by the Kaiārahi. Standard squash rules: ball above the tin and below the out line, one bounce. Play lets and strokes honestly. Log your result as a win or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🎾',
  },
  {
    slug: 'lacrosse',
    name: 'Lacrosse',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a game of lacrosse against your opponent or opposing team. Carry and pass the ball with your stick and score by shooting into the goal, under the format set for the session.",
    rules: "Format, field size and rules are set by the Kaiārahi and matched for all players. Log your result as a win, draw or loss with your opponent's name. Must be witnessed by a judge.",
    videoPlaceholder: true,
    emoji: '🥍',
  },
  {
    slug: 'ultimate-frisbee',
    name: 'Ultimate Frisbee',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: 'Play a game of Ultimate Frisbee against your opponent or opposing team. Move the disc down the field by passing — no running with the disc. Score by catching the disc in the opposing end zone. Standard Ultimate Frisbee rules apply.',
    rules: 'Standard Ultimate Frisbee rules apply. No running with the disc — pivot and pass only. Disc changes possession on incomplete passes, interceptions, or out-of-bounds. Score by catching in the end zone. Small-sided: first to three points, or the most points when the set time runs out. Record as a win, draw, or loss. Must be witnessed by a judge.',
    videoPlaceholder: true,
    emoji: '🥏',
  },
  {
    slug: 'water-polo',
    name: 'Water Polo',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Passing Drill', detail: 'Count clean passes with a partner; a dropped pass ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Treading water, pass the ball back and forth with a partner one-handed, catching it cleanly without touching the bottom. At the Game level, play a game of water polo.",
    rules: "Declare your tier before starting. One-handed passes and catches only, no standing on the bottom. A dropped or two-handed catch ends the count. Most clean passes at your tier wins; a higher tier always outranks a lower one. Game: format and pool size set by the Kaiārahi. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🤽',
  },
  {
    slug: 'table-tennis',
    name: 'Table Tennis',
    domain: 'Coordination',
    domainNumber: 9,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Wall Drill', detail: 'Consecutive hits against a wall; a miss ends the count' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a table tennis match against your opponent, best of the number of games set on the day. Serve, rally and score to the target points per game.",
    rules: "Game and match format (points per game, best-of) set by the Kaiārahi and matched for all players. Standard service and let rules apply. Log your result as a win or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🏓',
  },
  // ─── Domain 10: Aim (Aim & Precision until Nov 2026) ───
  {
    slug: 'netball',
    name: 'Netball',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a short-format netball contest — a shooting duel or small-sided game, as set on the day. In game play, pass quickly and hold your space; no stepping with the ball.",
    rules: "Format set by the Kaiārahi (shooting rounds or a timed small-sided game) and kept the same for all matches. Standard netball rules where playing a game: no stepping, no contact, obstruction at arm's length. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🏀',
  },
  {
    slug: 'bocce',
    name: 'Bocce',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Take turns throwing your bocce balls toward the jack. Get closer than your opponent — knock their balls away or reposition the jack with a well-weighted throw.",
    rules: "Points per end go to the balls closer to the jack than the opponent's best ball; first to the target score set by the Kaiārahi. Throw from behind the line. Log your result as a win or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🎯',
  },
  {
    slug: 'dodgeball',
    name: 'Dodgeball',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Throw Ball' },
      { level: 2, name: 'Throw & Catch (1m)', detail: 'With a partner' },
      { level: 3, name: 'Throw & Catch (5m)' },
      { level: 4, name: 'Throw & Catch (10m)' },
      { level: 5, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a dodgeball match. Throw to hit opponents below the shoulders, dodge what comes back, and catch a live ball to bring a teammate back in — last team (or player) standing wins the set.",
    rules: "Format (team size, sets, court size) set by the Kaiārahi. Hits above the shoulders don't count and headhunting is a foul. A caught ball puts the thrower out. Honesty rule: call yourself out. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🎯',
  },
  {
    slug: 'carrom',
    name: 'Carrom',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a game of carrom. Flick the striker from your baseline to pocket your colour's pieces into the corner pockets, finishing with the red queen covered by one of your own.",
    rules: "Standard carrom rules: strike from your own baseline, pocket your pieces, and the queen must be covered to count. Fouls return a pocketed piece to the board. First to clear their pieces (with the queen resolved) wins. Log your result as a win or loss.",

    videoPlaceholder: true,
    emoji: '🎱',
  },
  {
    slug: 'archery',
    name: 'Archery',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Shoot a set number of arrows per end at the target from the marked distance. Draw smoothly, anchor consistently, and score where each arrow lands.",
    rules: "Distance, arrows per end, and total ends are set by the Kaiārahi and matched for both players. All safety commands are absolute — arrows are only nocked on the shooting line and collected together. Highest total wins the match. Log your result as a win, draw, or loss.",

    videoPlaceholder: true,
    emoji: '🏹',
  },
  {
    slug: 'bowling',
    name: 'Bowling',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Bowl head-to-head against an opponent over a set number of frames. Roll at the pins from behind the line — most pins across your frames takes the match.",
    rules: "Frame count and lane setup are set by the Kaiārahi on the day and matched for all players. Release the ball behind the line; foot faults score zero for that roll. Most total pins wins the match; equal pins is a draw. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🎳',
  },
  {
    slug: 'darts',
    name: 'Darts',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a darts match from the oche — 301 or 501, as set on the day. Score with each three-dart visit and work your way down to a finish.",
    rules: "Game format (301/501, straight or double finish) set by the Kaiārahi and matched for all players. Both feet behind the oche when throwing. Log your result as a win or loss with your opponent's name.",

    videoPlaceholder: true,
    emoji: '🎯',
  },
  {
    slug: 'disc-golf',
    name: 'Disc Golf',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport', records: 'strokes' },
    ],
    howToPerform: "Play a round of disc golf. Tee off from the marked tee, throw from where the disc lands, and finish each hole by hitting the basket or target. Count every throw.",
    rules: "Play the holes set out by the Kaiārahi, from the tees and to the targets marked. Every throw counts one stroke; play the disc where it lies, with course penalty rules as set on the day. Lowest total strokes wins. In a game, fewer strokes than your opponent is a win and equal strokes is a draw.",
    videoPlaceholder: true,
    emoji: '🥏',
  },
  {
    slug: 'golf',
    name: 'Golf',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport', records: 'strokes' },
    ],
    howToPerform: "Play a round of golf on the course set out for the session. Tee off, play the ball as it lies, and hole out on each green. Count every stroke.",
    rules: "Play the holes set out by the Kaiārahi from the marked tees. Every stroke counts, penalties as set on the day, and the ball is holed when it is in the cup (or hits the marked target). Lowest total strokes wins. In a game, fewer strokes than your opponent is a win and equal strokes is a draw.",
    videoPlaceholder: true,
    emoji: '⛳',
  },
  {
    slug: 'handball',
    name: 'Handball',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Play a game of handball against your opponent or opposing team. Pass and dribble by hand and throw to score past the goalkeeper, under the format set for the session.",
    rules: "Format and court are set by the Kaiārahi and matched for all players. No travelling with the ball beyond the allowed steps. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🤾',
  },
  {
    slug: 'kubb',
    name: 'Kubb',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "From your baseline, throw batons underarm to knock over your opponent's field kubbs, then their baseline kubbs — and finally the king. Knock the king over early and you lose instantly.",
    rules: "Underarm, end-over-end baton throws only — no helicopter throws. Standard kubb sequence: field kubbs must fall before baseline kubbs, king last. Toppling the king before clearing everything else is an instant loss. Log your result as a win or loss.",
    videoPlaceholder: true,
    emoji: '🪵',
  },
  {
    slug: 'cornhole',
    name: 'Cornhole',
    domain: 'Aim',
    domainNumber: 10,
    // Back on the roster 6 Oct 2026 with its old slug. Its four old results
    // were plain win/draw/loss games, so the roster migration moves them onto
    // the Game rung.
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Throw beanbags underarm at the cornhole board from a set distance. Land them on the board or sink them through the hole. At the Game level, play a game of cornhole.",
    rules: "Declare your tier before starting. Underarm throws from behind the line. A bag counts on the board if it stays on it, and in the hole if it drops through. Most bags landed at your tier wins; a higher tier always outranks a lower one. Game: 3 points in the hole, 1 on the board, cancelling scoring, first to 21. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🎯',
  },
  {
    slug: 'airsoft',
    name: 'Airsoft/Nerf',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "With eye protection on, shoot at a target from a set distance and count your hits. At the Game level, play an airsoft or Nerf game.",
    rules: "Full-seal eye protection for everyone in range, at all times. Declare your tier before starting. Hits on the target face count. Most hits at your tier wins; a higher tier always outranks a lower one. Game: format, field and safety rules set by the Kaiārahi; hits are called honestly. Log your result as a win, draw or loss with your opponent's name.",
    videoPlaceholder: true,
    emoji: '🎯',
  },
  {
    slug: 'goal-kicking',
    name: 'Goal Kicking',
    domain: 'Aim',
    domainNumber: 10,
    inputMode: 'difficulty+reps',
    hasDifficultyTiers: true,
    difficultyTiers: [
      { level: 1, name: 'Shooting Drill', detail: 'Shots at the target from a set distance; count the ones that land' },
      { level: 2, name: 'Game', scoring: 'sport' },
    ],
    howToPerform: "Take place kicks or drop kicks at the posts from a set spot and count the goals. At the Game level, compete head to head.",
    rules: "The ball must pass between the posts and over the crossbar. A tee is allowed. Same spot for every kick in a set.",
    videoPlaceholder: true,
    emoji: '🏉',
  },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getEventBySlug(slug: string): EventData | undefined {
  return EVENTS.find(e => e.slug === slug)
}

export function getEventByName(name: string): EventData | undefined {
  return EVENTS.find(e => e.name === name)
}

// ─── difficulty+time encoding ────────────────────────────────────────────────
// raw_score is encoded as: tierIdx * DT_CAP + within-tier term (0-based tierIdx).
// Two semantics share this mode:
//   • HOLDS (longer wins)   → within-tier term = seconds            (more = better)
//   • TIMED EFFORTS (faster wins) → within-tier term = DT_CAP - seconds (faster = better)
// Either way a higher tier always outranks a lower one, and a higher raw_score is
// always better — so every ranker (client + SQL trigger) can sort raw_score DESC.
export const DT_CAP = 10000

// Events where finishing FASTER is better (timed efforts), not holding LONGER.
// Duck Walk joined July 2026 when its tiers became all-walk (holds removed).
export const TIMED_EFFORT_SLUGS = new Set<string>([
  // repeat-high-jump (Leapfrog) left the roster 21 Dec 2026; it stays so its
  // 11 stored times still read back the right way round.
  'bronco', 'rope-climb', 'repeat-high-jump',
  '50m-sprint', '100m-sprint', '200m-sprint', 'sport-stacking',
  'duck-walk', 'backwards-walk',
])
// NOTE: 'backwards-walk' and 'duck-walk' are retired events (removed from
// EVENTS by the Aug 2026 and Sept 2026 roster updates) but stay in this set
// on purpose — their historical raw_scores are inverted-encoded, so
// decodeDiffTime must keep reading them as timed efforts wherever old sessions
// are rendered.
//
// 'walking' LEFT THE SET 6 Oct 2026, when Walking came back as an open
// distance + time on its old slug. Checked against production that day: the
// old Walking left four empty draws and no result or workout entry, so no
// stored row was ever encoded inverted under it.
//
// 'burpee-broad-jump' LEFT THE SET 3 Nov 2026, when it became an open distance on
// 100m. 20261102211504 re-encodes its three results.
//
// LEFT THE SET 5 Oct 2026, because they are no longer 'difficulty+time': the
// distance efforts (running, cycling, ski-erg, row-erg, scooting, animal-crawl)
// are 'distance+time', which is faster-wins by construction; the carries
// (sandbag-carry, farmer-carry, weighted-drag) are 'weight+distance+time'; and
// the raced contests (100m-sprint, 200m-sprint, t-race, tag, rats-and-rabbits,
// capture-the-flag, beach-flags, tug-of-war) are plain win/draw/loss. Their
// history was re-encoded by 20261005012108, so no stored row needs the
// inverted decode any more.
//
// 'climbing' was a BUG, fixed Sept 2026: the event's slug is 'rope-climb', so the
// entry matched nothing. isTimedEffort gates BOTH encode and decode, so Climbing's
// rows were written un-inverted and read back un-inverted — self-consistent, but
// ranked longest-wins on an event that is raced. Adding 'rope-climb' flips the
// decode, which is exactly why 20260908221459 re-encodes Climbing from
// time_seconds rather than leaving the old rows alone.
// Every entry here is asserted against the roster by a test in eventData.test.ts.
// NO APOSTROPHES in comments inside the set above: several scripts read it by
// pulling out quoted names, and a stray one misreads every slug after it.

export function isTimedEffort(slug?: string | null): boolean {
  return !!slug && TIMED_EFFORT_SLUGS.has(slug)
}

export function encodeDiffTime(tierIdx: number, secs: number, fasterWins: boolean): number {
  return tierIdx * DT_CAP + (fasterWins ? DT_CAP - secs : secs)
}

// ─── Open distance + time (5 Oct 2026) ──────────────────────────────────────
// Tāne: "what wins is the best effort — a 4 min kilometre is much harder than
// a 15 min three k." Every effort is converted to the time it predicts over the
// event's referenceMetres with Riegel, T2 = T1 × (D2/D1)^1.06, the same formula
// lib/naturalFormats.ts already uses for logged runs, and that time ranks.
//
// Since 9 Oct 2026 it also ESTIMATES UP from a shorter effort (Tāne: "a 1km
// time should be estimated from scores less than 1km, but any 1km time is
// better than an estimated 1km time"). A 500m row predicts its 1km, and that
// estimate ranks, but always BELOW every effort that covered the reference:
// inside a level's band a covered effort scores DT_CAP − secs and an estimate
// ESTIMATE_BAND − secs, so the two never overlap. An estimate never earns a
// colour (lib/playerGrades.ts); the entry sheet only notes the colour it
// points to. Below a quarter of the reference (250m of a 1km, 25m of 100m)
// nothing is predicted: Riegel from a sprint says nothing about a kilometre,
// and such an effort is kept as training (shortDistanceEffort).
//
// Going long still never games it: from a long effort the formula predicts a
// conservative short time (a 3:30 marathon predicts a 4:00 km).
//
// The SQL in the 5 Oct 2026 roster migration re-encoded history with the same
// formula and rounding (round half up on a positive number).
export const RIEGEL_EXPONENT = 1.06

/**
 * The top of the estimate half of a level's band, and the ceiling on any
 * predicted time: 4,999s (83 minutes) over the reference, far past any real
 * kilometre or 100m. A covered effort scores above it, an estimate below it.
 */
export const ESTIMATE_BAND = 5000

/** The shortest effort that predicts the reference time: a quarter of it. */
export function minEstimateMetres(referenceMetres: number): number {
  return referenceMetres / 4
}

/** Whole seconds an effort predicts over the reference, or null if it cannot be ranked. */
export function predictedEffortSecs(referenceMetres: number, metres: number, secs: number): number | null {
  if (!(referenceMetres > 0) || !(metres > 0) || !(secs > 0)) return null
  if (metres < minEstimateMetres(referenceMetres)) return null
  const p = metres === referenceMetres
    ? Math.round(secs)
    : Math.round(secs * Math.pow(referenceMetres / metres, RIEGEL_EXPONENT))
  return p >= 1 && p < ESTIMATE_BAND ? p : null
}

/**
 * A 'distance+time' raw_score: the level's band, then a covered effort above
 * every estimate. `estimated` is true when the effort fell short of the
 * reference distance. Null when the predicted time is out of range.
 */
export function encodeDistanceEffort(tierIdx: number, predictedSecs: number, estimated: boolean): number | null {
  if (!(predictedSecs >= 1 && predictedSecs < ESTIMATE_BAND) || tierIdx < 0) return null
  return tierIdx * DT_CAP + (estimated ? ESTIMATE_BAND : DT_CAP) - predictedSecs
}

/** The inverse of encodeDistanceEffort. */
export function decodeDistanceEffort(raw: number): { tierIdx: number; secs: number; estimated: boolean } {
  const tierIdx = Math.floor(raw / DT_CAP)
  const term = raw - tierIdx * DT_CAP
  const estimated = term < ESTIMATE_BAND
  return { tierIdx, secs: (estimated ? ESTIMATE_BAND : DT_CAP) - term, estimated }
}

export function decodeDiffTime(rawScore: number, fasterWins: boolean): { tierIdx: number; secs: number } {
  const tierIdx = Math.floor(rawScore / DT_CAP)
  const rem = rawScore % DT_CAP
  // To the hundredth: a timed tenth (10000 − 8.7 = 9991.3) comes back as
  // 8.699999… in floating point, and would print that way.
  const secs = fasterWins ? DT_CAP - rem : rem
  return { tierIdx, secs: Math.round(secs * 100) / 100 }
}

export function getEventsByDomain(): Record<string, EventData[]> {
  const map: Record<string, EventData[]> = {}
  for (const event of EVENTS) {
    if (!map[event.domain]) map[event.domain] = []
    map[event.domain].push(event)
  }
  return map
}

// ─── getBonusTargets ─────────────────────────────────────────────────────────
// Returns 3 effort-level bonus targets for a given event and season PR.
// seasonPR is always numeric raw_score from get_player_season_pr:
//   - strength      → best estimated 1RM (raw_score)
//   - time/sprint   → best raw_score (negative seconds; more negative = faster)
//   - distance      → best distance in metres
//   - difficulty+time  → tierIdx * 10000 + seconds  (0-based tierIdx)
//   - difficulty+reps  → tierIdx * 10000 + reps      (0-based tierIdx)
//   - sport         → null (targets always shown regardless)

function fmtSecs(totalSecs: number): string {
  const abs = Math.abs(totalSecs)
  const m = Math.floor(abs / 60)
  const s = Math.round(abs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function getBonusTargets(
  event: EventData,
  seasonPR: number | string | null
): BonusTarget[] {
  const mode = event.inputMode

  // Sport events: always show one repeatable target
  if (mode === 'sport') {
    return [{
      tier: 1 as const,
      label: 'Play a game vs a new opponent',
      detail: 'Each extra game vs any opponent = +1 effort level',
      points: 5 as const,
      inputMode: 'sport',
    }]
  }

  // Score events (Golf, Disc Golf): any additional 4-hole round counts
  if (mode === 'score') {
    return [{
      tier: 1 as const,
      label: 'Complete an additional 4 holes',
      detail: 'Any additional 4-hole round = +1 effort level',
      points: 5 as const,
      inputMode: 'score',
    }]
  }

  if (seasonPR === null) return []
  const rawScore = typeof seasonPR === 'number' ? seasonPR : parseFloat(String(seasonPR))
  if (isNaN(rawScore)) return []

  // Strength: 5 reps at 80% PR weight
  if (mode === 'strength') {
    if (rawScore <= 0) return []
    const kg = Math.round(rawScore * 0.8)
    return [{ tier: 1 as const, label: `${kg}kg × 5 reps`, detail: `5 reps at 80% of PR weight (${kg}kg)`, points: 5 as const, inputMode: 'strength' }]
  }

  // Sprint: qualify at 80% of PR pace (raw is negative centiseconds)
  if (mode === 'sprint') {
    const threshold = Math.round(rawScore / 0.8)
    const thresholdSecs = Math.abs(threshold) / 100
    const s = Math.floor(thresholdSecs)
    const cs = Math.round((thresholdSecs - s) * 100)
    const timeStr = `${s}.${cs.toString().padStart(2, '0')}s`
    return [{ tier: 1 as const, label: `Sprint in ${timeStr} or faster`, detail: `Each effort within 80% of PR pace`, points: 5 as const, inputMode: 'sprint' }]
  }

  // Time (Breath Hold etc.): hold for 80% of PR time
  if (mode === 'time') {
    if (rawScore <= 0) return []
    const targetSecs = Math.round(rawScore * 0.8)
    return [{ tier: 1 as const, label: `Hold for ${fmtSecs(targetSecs)} or longer`, detail: `Each effort at ≥80% of PR time`, points: 5 as const, inputMode: 'time' }]
  }

  // Distance: each attempt ≥80% of PR distance
  if (mode === 'distance') {
    if (rawScore <= 0) return []
    const targetCm = Math.round(rawScore * 0.8)
    const targetStr = targetCm >= 100 ? `${(targetCm / 100).toFixed(2)}m` : `${targetCm}cm`
    return [{ tier: 1 as const, label: `Throw/jump ≥ ${targetStr}`, detail: `Each attempt at ≥80% of PR distance`, points: 5 as const, inputMode: 'distance' }]
  }

  // difficulty+time
  if (mode === 'difficulty+time' && event.hasDifficultyTiers) {
    if (rawScore < 0) return []
    const tierIdx = Math.floor(rawScore / 10000)
    const prTimeSecs = rawScore % 10000
    const tiers = event.difficultyTiers ?? []
    const tierLevel = tierIdx + 1

    // Domain 6: race/endurance events — distance-scaled effort
    if (event.domainNumber === 6) {
      if (tierIdx === 0) {
        const tierName = tiers[0]?.name ?? 'D1'
        const targetSecs = Math.round(prTimeSecs * 1.2)
        return [{ tier: 1 as const, label: `Complete ${tierName} in ${fmtSecs(targetSecs)} or faster`, detail: `Same distance at 80% of PR pace`, points: 5 as const, inputMode: 'difficulty+time' }]
      } else {
        const belowName = tiers[tierIdx - 1]?.name ?? `D${tierIdx}`
        const targetSecs = Math.round(prTimeSecs * 0.6)
        return [{ tier: 1 as const, label: `Complete ${belowName} in ${fmtSecs(targetSecs)} or faster`, detail: `Half distance at 80% of PR pace`, points: 5 as const, inputMode: 'difficulty+time' }]
      }
    }

    // Non-D6: hold events — hold tier below for 2 minutes
    if (tierLevel > 1) {
      const belowName = tiers.find(t => t.level === tierLevel - 1)?.name ?? `D${tierLevel - 1}`
      return [{ tier: 1 as const, label: `Hold ${belowName} for 2 min`, detail: `Hold D${tierLevel - 1} tier for at least 2 minutes`, points: 5 as const, inputMode: 'difficulty+time' }]
    } else {
      const currentName = tiers.find(t => t.level === 1)?.name ?? 'D1'
      return [{ tier: 1 as const, label: `Hold ${currentName} for 2 min`, detail: `Hold D1 tier for at least 2 minutes`, points: 5 as const, inputMode: 'difficulty+time' }]
    }
  }

  // difficulty+distance: same implement, 80% of the PR throw
  if (mode === 'difficulty+distance' && event.hasDifficultyTiers) {
    const tiers = event.difficultyTiers ?? []
    const pr = typeof seasonPR === 'string' ? parseFloat(seasonPR) : seasonPR
    if (pr === null || !Number.isFinite(pr) || pr <= 0) return []
    const tierIdx = Math.floor(pr / 10000)
    const metres = (pr % 10000) / 10
    const target = Math.round(metres * 0.8 * 10) / 10
    if (target <= 0) return []
    const tierName = tiers[tierIdx]?.name ?? `D${tierIdx + 1}`
    return [{ tier: 1 as const, label: `Throw ${target}m or further with the ${tierName}`, detail: `80% of your PR throw at the same tier`, points: 5 as const, inputMode: 'difficulty+distance' }]
  }

  // difficulty+reps: one set at 80% PR reps, same tier
  if (mode === 'difficulty+reps' && event.hasDifficultyTiers) {
    if (rawScore <= 0) return []
    const tierIdx = Math.floor(rawScore / 10000)
    const tierLevel = tierIdx + 1
    const tiers = event.difficultyTiers ?? []
    const rung = tiers[tierIdx]
    const tierName = rung?.name ?? `D${tierLevel}`

    // The within-tier term is only a rep count on an ordinary rung. On a weight
    // rung it is centi-kilograms and on a Game rung it is a win/draw/loss code,
    // so reading it as reps produced "1600 reps at Weighted RTO Dip".
    if (rung?.scoring === 'sport') {
      return [{ tier: 1 as const, label: `Play ${tierName} against a new opponent`, detail: `Any result counts`, points: 5 as const, inputMode: 'sport' }]
    }
    if (rung?.scoring === 'weight') {
      const prKg = (rawScore % 10000) / 100
      if (prKg <= 0) return []
      const targetKg = Math.round(prKg * 0.8 * 10) / 10
      return [{ tier: 1 as const, label: `${targetKg}kg at ${tierName}`, detail: `80% of your PR load on the same rung`, points: 5 as const, inputMode: 'difficulty+reps' }]
    }

    const prReps = rawScore % 10000
    if (prReps <= 0) return []
    const targetReps = Math.max(1, Math.round(prReps * 0.8))
    return [{ tier: 1 as const, label: `${targetReps} reps at ${tierName}`, detail: `A qualifying set of ${targetReps} reps at D${tierLevel} (80% of PR)`, points: 5 as const, inputMode: 'difficulty+reps' }]
  }

  // weight+time: 80% of the PR load, held for 80% of the PR time.
  if (mode === 'weight+time') {
    const pr = typeof seasonPR === 'string' ? parseFloat(seasonPR) : seasonPR
    if (pr === null || !Number.isFinite(pr) || pr <= 0) return []
    const kg = Math.floor(pr / 10000) / 100
    const secs = pr % 10000
    if (secs <= 0) return []
    const targetKg = Math.round(kg * 0.8 * 10) / 10
    const targetSecs = Math.round(secs * 0.8)
    const load = targetKg > 0 ? `${targetKg}kg` : 'Bodyweight'
    return [{ tier: 1 as const, label: `Hold ${load} for ${fmtSecs(targetSecs)}`, detail: `80% of your PR load and time`, points: 5 as const, inputMode: 'weight+time' }]
  }

  return []
}

// Ordered domain list for consistent display
export const DOMAIN_ORDER = [
  'Strength',
  'Calisthenics',
  'Power',
  'Speed',
  'Stamina',
  'Endurance',
  'Flexibility',
  'Control',
  'Coordination',
  'Aim',
]
