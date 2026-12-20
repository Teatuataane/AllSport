import { describe, it, expect } from 'vitest'
import {
  EVENTS,
  DOMAIN_ORDER,
  getEventBySlug,
  getEventByName,
  getEventsByDomain,
  getBonusTargets,
  isTimedEffort,
  TIMED_EFFORT_SLUGS,
  encodeDiffTime,
  decodeDiffTime,
} from '@/lib/eventData'

// ─── EVENTS array integrity ───────────────────────────────────────────────────

describe('EVENTS array', () => {
  it('contains exactly 159 events', () => {
    expect(EVENTS).toHaveLength(159)
  })

  it('every event has a unique slug', () => {
    const slugs = EVENTS.map(e => e.slug)
    const unique = new Set(slugs)
    expect(unique.size).toBe(EVENTS.length)
  })

  it('every event has a non-empty name', () => {
    for (const e of EVENTS) {
      expect(e.name.length).toBeGreaterThan(0)
    }
  })

  it('every event has a domainNumber between 1 and 10', () => {
    for (const e of EVENTS) {
      expect(e.domainNumber).toBeGreaterThanOrEqual(1)
      expect(e.domainNumber).toBeLessThanOrEqual(10)
    }
  })

  it('every event with hasDifficultyTiers=true has a non-empty difficultyTiers array', () => {
    const tiered = EVENTS.filter(e => e.hasDifficultyTiers)
    for (const e of tiered) {
      expect(e.difficultyTiers).toBeDefined()
      expect(e.difficultyTiers!.length).toBeGreaterThan(0)
    }
  })

  it('every event with hasDifficultyTiers=false has no difficultyTiers', () => {
    const flat = EVENTS.filter(e => !e.hasDifficultyTiers)
    for (const e of flat) {
      expect(e.difficultyTiers).toBeUndefined()
    }
  })
})

// ─── DOMAIN_ORDER ─────────────────────────────────────────────────────────────

describe('DOMAIN_ORDER', () => {
  it('contains exactly 10 domains', () => {
    expect(DOMAIN_ORDER).toHaveLength(10)
  })

  it('first domain is Strength', () => {
    expect(DOMAIN_ORDER[0]).toBe('Strength')
  })

  it('last domain is Aim', () => {
    expect(DOMAIN_ORDER[9]).toBe('Aim')
  })

  it('matches the domain names present in EVENTS', () => {
    const domainsInEvents = new Set(EVENTS.map(e => e.domain))
    for (const d of DOMAIN_ORDER) {
      expect(domainsInEvents.has(d)).toBe(true)
    }
  })
})

// ─── getEventBySlug ───────────────────────────────────────────────────────────

describe('getEventBySlug', () => {
  it('finds deadlift by slug', () => {
    const e = getEventBySlug('deadlift')
    expect(e).toBeDefined()
    expect(e!.name).toBe('Deadlift')
  })

  it('finds 1-leg-squat by slug', () => {
    const e = getEventBySlug('1-leg-squat')
    expect(e).toBeDefined()
    expect(e!.domainNumber).toBe(2)
  })

  it('finds new domain 6 events by slug', () => {
    expect(getEventBySlug('running')).toBeDefined()
    expect(getEventBySlug('animal-crawl')).toBeDefined()
    // Duck Walk was REPLACED, not renamed — its slug must not resolve.
    expect(getEventBySlug('duck-walk')).toBeUndefined()
    expect(getEventBySlug('skipping-rope')).toBeDefined()
    expect(getEventBySlug('bronco')).toBeDefined()
  })

  it('returns undefined for old domain 6 slugs (replaced)', () => {
    expect(getEventBySlug('1k-run')).toBeUndefined()
    expect(getEventBySlug('sprint-repeats')).toBeUndefined()
    expect(getEventBySlug('30-15-test')).toBeUndefined()
  })

  it('returns undefined for unknown slug', () => {
    expect(getEventBySlug('not-a-real-event')).toBeUndefined()
  })

  it('returns undefined for empty string', () => {
    expect(getEventBySlug('')).toBeUndefined()
  })
})

// ─── getEventByName ───────────────────────────────────────────────────────────

describe('getEventByName', () => {
  it('finds Deadlift by name', () => {
    const e = getEventByName('Deadlift')
    expect(e).toBeDefined()
    expect(e!.slug).toBe('deadlift')
  })

  it('finds 1A Press by exact name', () => {
    const e = getEventByName('1A Press')
    expect(e).toBeDefined()
    expect(e!.domainNumber).toBe(1)
  })

  it('finds Handstand (slug still hand-walk after rename from Handbalance)', () => {
    const e = getEventByName('Handstand')
    expect(e).toBeDefined()
    expect(e!.slug).toBe('hand-walk')
    expect(e!.domain).toBe('Calisthenics')
  })

  it('returns undefined for unknown name', () => {
    expect(getEventByName('Completely Made Up Event')).toBeUndefined()
  })

  // ─── Aug 2026 roster update (120 events) ───────────────────────────────────
  // Renames keep their slug so historical results stay linked.
  it.each([
    ['Pause Back Squat', 'pause-squat'],
    ['Turkish Getup', 'turkish-get-up'],
    ['Human Flag', 'flag'],
    ['Finger Pushup', 'finger-push-up'],
    ['Foot Behind Head Pose', 'foot-behind-head'],
    ['Leg Extension Hold', 'leg-extension'],
    ['Steinborn Lift', 'steinborn'],
    ['Dragon Flag', 'hollow-hold'],
    ['Wrist Extension', 'wrist-extension'],
    // Roster 159, 21 Dec 2026: renamed with their slugs and history kept.
    ['Toes 2 Bar', 'weighted-tuck'],
    ['Dragon Squat', '1-leg-squat'],
    ['OH Extension', 'overhead-tricep-extension'],
    ['Sled Pull', 'weighted-drag'],
    ['Bronco Shuttle Test', 'bronco'],
    ['Floor Gymnastics', 'gymnastics'],
    ['Muscle Ups', 'chin-up-contest'],
    ['Airsoft/Nerf', 'airsoft'],
  ])('renamed %s keeps slug %s', (name, slug) => {
    const e = getEventByName(name)
    expect(e).toBeDefined()
    expect(e!.slug).toBe(slug)
  })

  it.each([
    ['Headstand', 'Calisthenics', 2],
    ['L-Sit', 'Calisthenics', 2],
    ['Toe Lift', 'Stamina', 5],
    ['American Football', 'Speed', 4],
    // Moved 6 Oct 2026, slugs kept so their results move with them.
    ['Wrestling', 'Power', 3],
    ['Australian Football', 'Speed', 4],
    // Moved 21 Dec 2026, tested as most reps in two minutes.
    ['Muscle Ups', 'Stamina', 5],
  ])('moved %s now sits in %s', (name, domain, domainNumber) => {
    const e = getEventByName(name)
    expect(e).toBeDefined()
    expect(e!.domain).toBe(domain)
    expect(e!.domainNumber).toBe(domainNumber)
  })

  it.each([
    'Arm Wrestling', 'Tug of War', 'Capture the Flag', 'Kabaddi',
    'Farmer Carry', 'Sled Pull', 'Kubb',
    // Added Sept 2026
    'Loaded Lunge', 'Calf Raises',
    'Seiza',
    'Back Extension', 'Dragon Flag', 'Reverse Maltese',
    // Added 6 Oct 2026
    'Steinborn Lift', 'Glute Thrust', 'Wrist Extension', 'Clap Pushups', 'Triple Jump',
    'Mas Wrestling', 'Swim',
    'Diving', 'Poi', 'Water Polo', 'Cornhole', 'Airsoft/Nerf',
    // Added 3 Nov 2026
    'Overhead Press', 'Wrestler Pullover', 'Plate Hold', 'Toes 2 Bar', 'Nordic Curl', 'Discus',
    'Hurdles', 'Hang', 'Skipping Rope', 'Cobra Pose', 'Butterfly Pose', 'Deep Squat',
    'Bent Wrist Stretch', 'Shoulder Dislocate', 'Cheststand', 'Tī Rākau', 'Goal Kicking',
    // Added 21 Dec 2026 (roster 159). The sprints and Breath Hold came back on
    // their old slugs.
    'Weighted Chinup', '1 Arm Chinup', 'Handstand Pushup', '50m Sprint', '100m Sprint', '200m Sprint',
    'Sport Stacking', 'Crucifix Hold', 'Horse Stance', 'Breath Hold', 'Sled Push', 'Kettlebell Snatch', 'Hula Hoop',
  ])('new event %s is defined with real content', (name) => {
    const e = getEventByName(name)
    expect(e).toBeDefined()
    expect(e!.howToPerform).not.toContain('coming soon')
    expect(e!.rules).not.toContain('coming soon')
  })

  it.each([
    // Triple Jump, Walking and Airsoft were here until they came back, 6 Oct 2026.
    'Reverse Hyper', '400m Race',
    'Football Dribble', 'Hockey Dribble', 'Backwards Walk',
    // Replaced by Lunges, August 2026. A different movement, so its history is
    // deliberately NOT swept onto the new slug — see the Lunges test below.
    'Toe Squat',
    // Removed 30 Sept 2026. Their scores stay as orphan name strings.
    'Lunges', 'Ab Rollout',
    // Removed 3 Nov 2026. Their scores and colours stay.
    'Clean & Press', 'Pause Chinup', 'Pullover & Press', 'Skull Hang', 'Hamstring Curl', 'Plie Squat',
    'Internal Wrist Stretch', 'External Wrist Stretch', '400m Sprint', '800m Sprint',
    // Removed 21 Dec 2026 (roster 159). Their scores stay; new ones are refused.
    'Pushups', 'Overhead Raise', 'Leapfrog', 'Sprint Race', 'Scooting', 'Walking', 'Obstacle Course', 'Underwater Swim',
    // Renamed 21 Dec 2026; the slugs live on under the new names.
    'Weighted Tuck', '1 Leg Squat', 'OH Tricep Extension', 'Weighted Drag', 'Bronco', 'Gymnastics', 'Chinups',
  ])('removed event %s is gone from the roster', (name) => {
    expect(getEventByName(name)).toBeUndefined()
  })

  // Renamed 30 Sept 2026 with their slugs kept, so their history stays attached
  // once the migration repoints session_events.event_name.
  it.each([
    // L-Sit Hold -> Compression (30 Sept) -> L-Sit (5 Oct 2026), one slug throughout.
    ['L-Sit', 'l-sit-hold', 'Compression'],
    // Chinups was renamed again 21 Dec 2026 (Muscle Ups, in Stamina).
    ['Muscle Ups', 'chin-up-contest', 'Chinup Contest'],
  ])('%s keeps the slug %s, and %s is gone', (name, slug, old) => {
    expect(getEventByName(name)!.slug).toBe(slug)
    expect(getEventByName(old)).toBeUndefined()
  })

  it('Leg Extension Hold is a loaded hold with no ladder', () => {
    // The Sept 2026 difficulty review removed the load ladder: the weight IS the
    // difficulty, so it is entered rather than picked. Heavier wins, hold time
    // breaks the tie.
    const e = getEventByName('Leg Extension Hold')!
    expect(e.inputMode).toBe('weight+time')
    expect(e.hasDifficultyTiers).toBe(false)
    expect(e.difficultyTiers).toBeUndefined()
    expect(isTimedEffort(e.slug)).toBe(false)
  })

  // The Sept 2026 additions are HOLDS: longer wins. A hold wrongly listed in
  // TIMED_EFFORT_SLUGS would be encoded inverted and rank the shortest hold
  // first, which is the Climbing bug of June 2026 in the other direction.
  it.each(['hang', 'cheststand', 'seiza', 'bent-wrist-stretch'])(
    '%s is a hold, not a timed effort', (slug) => {
      const faster = isTimedEffort(slug)
      expect(faster).toBe(false)
      // Longer holds encode higher inside a tier, and any hold on a harder tier
      // outranks the longest hold on the one below.
      expect(encodeDiffTime(0, 60, faster)).toBeGreaterThan(encodeDiffTime(0, 30, faster))
      expect(encodeDiffTime(1, 1, faster)).toBeGreaterThan(encodeDiffTime(0, 600, faster))
    })

  it('the three carries are an open load, distance and time', () => {
    // 5 Oct 2026: the bodyweight-fraction ladders went, and the load, distance
    // and time are entered as done. Heaviest wins, then furthest, then fastest.
    // Sled Pull (Weighted Drag until 21 Dec 2026) and Sled Push share the shape.
    for (const name of ['Sandbag Carry', 'Farmer Carry', 'Sled Pull', 'Sled Push']) {
      const e = getEventByName(name)!
      expect(e.inputMode).toBe('weight+distance+time')
      expect(e.hasDifficultyTiers).toBe(false)
      expect(e.difficultyTiers).toBeUndefined()
    }
  })

  it('is case-sensitive (wrong case returns undefined)', () => {
    expect(getEventByName('deadlift')).toBeUndefined()
  })
})

// ─── getEventsByDomain ────────────────────────────────────────────────────────

describe('getEventsByDomain', () => {
  it('returns a record with all 10 domains as keys', () => {
    const map = getEventsByDomain()
    expect(Object.keys(map)).toHaveLength(10)
  })

  it('Strength has 18 events', () => {
    const map = getEventsByDomain()
    expect(map['Strength']).toHaveLength(18)
  })

  it('every event appears in exactly one domain bucket', () => {
    const map = getEventsByDomain()
    const total = Object.values(map).reduce((sum, arr) => sum + arr.length, 0)
    expect(total).toBe(EVENTS.length)
  })

  // Domains stopped being even in Sept 2026, when Tāne took Flexibility to
  // sixteen rather than trim four of his own additions. What still has to hold
  // is that no domain is thinner than twelve: a domain colour averages its best
  // six events (DOMAIN_TOP_EVENTS), and a thin domain would leave a player few
  // ways to fill those six.
  it('holds at least 12 events in every domain, and the expected count in each', () => {
    const map = getEventsByDomain()
    const expected: Record<string, number> = {
      'Strength': 18, 'Calisthenics': 15, 'Power': 16, 'Speed': 15,
      'Stamina': 18, 'Endurance': 15, 'Flexibility': 18,
      'Control': 16, 'Coordination': 14, 'Aim': 14,
    }
    for (const [domain, events] of Object.entries(map)) {
      expect(events.length, `${domain} should hold at least 12 events`).toBeGreaterThanOrEqual(12)
      expect(events.length, `${domain}`).toBe(expected[domain])
    }
  })

  it('domain buckets contain the correct event objects (spot-check Deadlift)', () => {
    const map = getEventsByDomain()
    const maxStr = map['Strength']
    expect(maxStr.some(e => e.slug === 'deadlift')).toBe(true)
  })

  // Renamed from Aerobic Endurance, 5 Oct 2026.
  it('Endurance contains the domain 6 events', () => {
    const map = getEventsByDomain()
    expect(map['Aerobic Endurance']).toBeUndefined()
    const aerobic = map['Endurance']
    const slugs = aerobic.map(e => e.slug)
    expect(slugs).toContain('running')
    expect(slugs).toContain('animal-crawl')
    expect(slugs).not.toContain('duck-walk')
    expect(slugs).toContain('skipping-rope')
    expect(slugs).toContain('bronco')
    expect(slugs).toContain('farmer-carry')
    expect(slugs).toContain('weighted-drag')
    expect(slugs).toContain('sandbag-carry')
    // Renamed Sept 2026. The slugs moved with the names because production held
    // ZERO result rows for all three, so there was no history to strand.
    expect(slugs).not.toContain('wheelbarrow-push')
    expect(slugs).not.toContain('wheelbarrow-pull')
    expect(slugs).not.toContain('weighted-carry')
    expect(slugs).not.toContain('1k-run')
    expect(slugs).not.toContain('sprint-repeats')
    expect(slugs).not.toContain('30-15-test')
    // Retired Aug 2026 — still in TIMED_EFFORT_SLUGS for historical decode
    expect(slugs).not.toContain('backwards-walk')
    // Walking left again 21 Dec 2026; Breath Hold came back on its old slug.
    expect(slugs).not.toContain('walking')
    expect(slugs).toContain('breath-hold')
    expect(slugs).toContain('sled-push')
    expect(slugs).toContain('kettlebell-snatch')
    expect(slugs).toContain('swim')
  })

  // Guards a deliberate decision that reads like dead config: 'backwards-walk'
  // is a retired event kept in TIMED_EFFORT_SLUGS on purpose. Its historical
  // raw_scores are inverted-encoded, so dropping it would make every archived
  // row decode backwards (a 4:00 reading as 2:40) wherever a past session is
  // rendered.
  it.each(['backwards-walk'])(
    'retired event %s still decodes as a timed effort',
    (slug) => {
      expect(getEventBySlug(slug)).toBeUndefined() // gone from the roster
      expect(isTimedEffort(slug)).toBe(true)       // but still decodes correctly

      const raw = encodeDiffTime(1, 240, true)
      expect(decodeDiffTime(raw, isTimedEffort(slug)).secs).toBe(240)
    }
  )

  // 21 Dec 2026: the sprints and Sport Stacking are timed levels (faster
  // wins), to a tenth. Walking left the roster again and was never a timed
  // effort under its slug, so it is not in the set.
  it('the sprints and Sport Stacking are timed levels, to a tenth', () => {
    for (const slug of ['50m-sprint', '100m-sprint', '200m-sprint', 'sport-stacking']) {
      expect(getEventBySlug(slug)!.inputMode, slug).toBe('difficulty+time')
      expect(isTimedEffort(slug), slug).toBe(true)
    }
    const raw = encodeDiffTime(0, 12.4, true)
    expect(decodeDiffTime(raw, true)).toEqual({ tierIdx: 0, secs: 12.4 })
    expect(isTimedEffort('walking')).toBe(false)
    // 200m, the official race, since 12 Oct 2026.
    expect(getEventBySlug('swim')!.referenceMetres).toBe(400)
  })
})

// ─── effectiveScore helper (pure logic) ──────────────────────────────────────

describe('effectiveScore logic', () => {
  function effectiveScore(r: { raw_score: number; adjusted_score?: number | null }): number {
    return r.adjusted_score != null ? r.adjusted_score : r.raw_score
  }

  it('returns adjusted_score when set', () => {
    expect(effectiveScore({ raw_score: 1.0, adjusted_score: 1.2 })).toBe(1.2)
  })

  it('returns raw_score when adjusted_score is null', () => {
    expect(effectiveScore({ raw_score: 0.8, adjusted_score: null })).toBe(0.8)
  })

  it('returns raw_score when adjusted_score is undefined', () => {
    expect(effectiveScore({ raw_score: 0.5 })).toBe(0.5)
  })

  it('returns adjusted_score of 0 when explicitly set to 0', () => {
    expect(effectiveScore({ raw_score: 1.0, adjusted_score: 0 })).toBe(0)
  })
})

// ─── getBonusTargets ──────────────────────────────────────────────────────────

describe('getBonusTargets', () => {
  const deadlift = EVENTS.find(e => e.slug === 'deadlift')!
  const sprint100 = EVENTS.find(e => e.slug === '100m-sprint')!
  const lSitHold = EVENTS.find(e => e.slug === 'l-sit-hold')!
  const tennis = EVENTS.find(e => e.slug === 'tennis')!
  const chinupContest = EVENTS.find(e => e.slug === 'chin-up-contest')!
  const golf = EVENTS.find(e => e.slug === 'golf')!
  const running = EVENTS.find(e => e.slug === 'running')!

  it('sport events → 1 target regardless of PR', () => {
    // Tennis became difficulty+reps in the Sept 2026 review (drill ladder topped
    // by a Game rung), and the grading rebuild gave the other pure contests a
    // drill too. Wrestling is the one left on plain win/draw/loss: no fair solo
    // drill exists, so every colour in it comes from the rating.
    // 5 Oct 2026: thirteen contests lost their drills again and joined it.
    const wrestling = EVENTS.find(e => e.slug === 'wrestling')!
    expect(wrestling.inputMode).toBe('sport')
    expect(EVENTS.filter(e => e.inputMode === 'sport').map(e => e.slug).sort()).toEqual([
      'arm-wrestling', 'beach-flags', 'capture-the-flag', 'fencing', 'hurdles', 'kabaddi', 'mas-wrestling',
      'rats-and-rabbits', 'speed-chess', 't-race', 'tae-kwon-do', 'tag',
      'tug-of-war', 'wrestling',
    ])
    const targets = getBonusTargets(wrestling, null)
    expect(targets).toHaveLength(1)
    expect(targets[0].inputMode).toBe('sport')
    expect(targets[0].points).toBe(5)
  })

  it('the score and sprint branches still work, though no event uses them now', () => {
    // The Sept 2026 review moved Golf and Disc Golf onto a putt ladder and both
    // sprints onto a distance ladder, so nothing on the roster is `score` or
    // `sprint` any more. The branches stay because historical sessions still
    // render rows written under those modes.
    expect(EVENTS.filter(e => e.inputMode === 'score')).toHaveLength(0)
    expect(EVENTS.filter(e => e.inputMode === 'sprint')).toHaveLength(0)

    const asScore = { ...golf, inputMode: 'score' as const }
    const scoreTargets = getBonusTargets(asScore, null)
    expect(scoreTargets).toHaveLength(1)
    expect(scoreTargets[0].label).toBe('Complete an additional 4 holes')

    const asSprint = { ...sprint100, inputMode: 'sprint' as const }
    const sprintTargets = getBonusTargets(asSprint, -6000)
    expect(sprintTargets).toHaveLength(1)
    expect(sprintTargets[0].inputMode).toBe('sprint')
  })

  it('non-sport/non-score event with null PR → []', () => {
    expect(getBonusTargets(deadlift, null)).toEqual([])
    expect(getBonusTargets(lSitHold, null)).toEqual([])
  })

  it('strength event with valid PR → 1 weight target at 80%×5', () => {
    const targets = getBonusTargets(deadlift, 100)
    expect(targets).toHaveLength(1)
    expect(targets[0].label).toBe('80kg × 5 reps')
    expect(targets[0].points).toBe(5)
    expect(targets[0].inputMode).toBe('strength')
  })

  it('strength event with zero PR → []', () => {
    expect(getBonusTargets(deadlift, 0)).toEqual([])
  })

  it('100m Sprint is one timed level, faster wins (Sprint Race left 21 Dec 2026)', () => {
    expect(sprint100.inputMode).toBe('difficulty+time')
    expect(sprint100.difficultyTiers!.map(t => t.name)).toEqual(['100m'])
    expect(getEventBySlug('sprint-race')).toBeUndefined()
  })

  it('difficulty+time event at D5 (raw_score=40060) → 1 hold target at D4', () => {
    // D5 = tierIdx 4 (0-based); L-Sit Hold is non-D6
    const targets = getBonusTargets(lSitHold, 40060)
    expect(targets).toHaveLength(1)
    expect(targets[0].inputMode).toBe('difficulty+time')
    expect(targets[0].points).toBe(5)
  })

  it('difficulty+time event at D1 (raw_score=30) → 1 hold target at D1', () => {
    const targets = getBonusTargets(lSitHold, 30)
    expect(targets).toHaveLength(1)
    expect(targets[0].label).toContain('2 min')
    expect(targets[0].points).toBe(5)
  })

  it('difficulty+reps event (chin-up-contest) with PR raw_score 20 → 1 rep target', () => {
    // D1, 20 reps → 80% = 16 reps
    const targets = getBonusTargets(chinupContest, 20)
    expect(targets).toHaveLength(1)
    expect(targets[0].label).toBe('16 reps at Ring Row')
    expect(targets[0].points).toBe(5)
  })

  it('an open distance effort has no effort target (effort tasks are retired)', () => {
    // Running became an open distance + time on 5 Oct 2026, ranked on its
    // predicted 1000m time; getBonusTargets predates it and offers nothing.
    expect(running.inputMode).toBe('distance+time')
    expect(getBonusTargets(running, 9760)).toEqual([])
  })
})

// ─── tier-based score formula ─────────────────────────────────────────────────

describe('tier-based score formula', () => {
  function tierScore(tierIdx: number, value: number): number {
    return tierIdx * 10000 + value
  }

  it('tier 0 with no value = 0', () => {
    expect(tierScore(0, 0)).toBe(0)
  })

  it('tier 1 with no value = 10000', () => {
    expect(tierScore(1, 0)).toBe(10000)
  })

  it('tier 0 with 30 beats zero but loses to tier 1 at 0', () => {
    expect(tierScore(0, 30)).toBe(30)
    expect(tierScore(0, 30)).toBeLessThan(tierScore(1, 0))
  })

  it('higher tier always beats lower tier regardless of value (within 10000)', () => {
    expect(tierScore(1, 0)).toBeGreaterThan(tierScore(0, 9999))
  })

  it('within same tier, higher value = higher score', () => {
    expect(tierScore(2, 60)).toBeGreaterThan(tierScore(2, 30))
  })
})

// ─── TIMED_EFFORT_SLUGS integrity ─────────────────────────────────────────────
// The set is keyed on SLUG, and an entry matching no event does nothing at all:
// no error, no warning. That is how 'climbing' sat there for three months while
// the event's slug was 'rope-climb', ranking a race as a hold. This is the test
// that would have caught it.

describe('TIMED_EFFORT_SLUGS', () => {
  // Retired events kept on purpose: their historical raw_scores are
  // inverted-encoded, so decodeDiffTime must keep reading them as timed efforts
  // wherever an old session is rendered.
  // Leapfrog (repeat-high-jump) left 21 Dec 2026 with 11 timed results.
  const RETIRED = new Set(['backwards-walk', 'duck-walk', 'repeat-high-jump'])

  it('every entry either names a real event or is a declared retired slug', () => {
    for (const slug of TIMED_EFFORT_SLUGS) {
      if (RETIRED.has(slug)) {
        expect(getEventBySlug(slug), `${slug} is on the retired list but still on the roster`).toBeUndefined()
        continue
      }
      expect(getEventBySlug(slug), `TIMED_EFFORT_SLUGS has "${slug}", which matches no event`).toBeDefined()
    }
  })

  it('every live entry is a difficulty+time event', () => {
    for (const slug of TIMED_EFFORT_SLUGS) {
      const e = getEventBySlug(slug)
      if (!e) continue
      expect(e.inputMode, `${slug} is a timed effort but scored as ${e.inputMode}`).toBe('difficulty+time')
    }
  })

  it('Climbing is a timed effort under its real slug', () => {
    const climbing = getEventByName('Climbing')!
    expect(climbing.slug).toBe('rope-climb')
    expect(isTimedEffort(climbing.slug)).toBe(true)
    expect(isTimedEffort('climbing')).toBe(false)
  })
})

// ─── Judge prose must not name a level that does not exist ────────────────────
describe('howToPerform / rules stay in step with the ladder', () => {
  it('never names a level that disagrees with the ladder at that position', () => {
    // Catches the drift a range check misses: "D4 (GHD Situp) is scored by added
    // weight" stayed put while the review moved the weighted rung to D5, so a
    // judge following the rules would score the wrong movement.
    const bad: string[] = []
    for (const e of EVENTS) {
      const tiers = e.difficultyTiers ?? []
      for (const field of ['howToPerform', 'rules'] as const) {
        for (const m of (e[field] ?? '').matchAll(/\bD(\d+) \(([^)]+)\)/g)) {
          const at = tiers[Number(m[1]) - 1]
          if (at && at.name !== m[2]) bad.push(`${e.name}.${field}: "D${m[1]} (${m[2]})" but D${m[1]} is "${at.name}"`)
        }
      }
    }
    expect(bad, bad.join('\n')).toEqual([])
  })

  it('never references a D-number past the end of its own ladder', () => {
    const bad: string[] = []
    for (const e of EVENTS) {
      const highest = e.difficultyTiers?.length ?? 0
      for (const field of ['howToPerform', 'rules'] as const) {
        for (const m of (e[field] ?? '').matchAll(/\bD(\d+)\b/g)) {
          const n = Number(m[1])
          if (n < 1 || n > highest) bad.push(`${e.name}.${field} names D${n} (ladder has ${highest})`)
        }
      }
    }
    expect(bad, bad.join('\n')).toEqual([])
  })
})

// ─── getBonusTargets on the rungs that are not scored by reps ─────────────────
// The within-tier term is only a rep count on an ordinary rung. Reading it as
// reps on a weight rung produced "1600 reps at Weighted RTO Dip".

describe('getBonusTargets: rungs with their own scoring', () => {
  it('a weight-rung PR becomes a load target, not a rep target', () => {
    const ev = getEventBySlug('pause-dips')!
    const idx = ev.difficultyTiers!.findIndex(t => t.scoring === 'weight')
    const targets = getBonusTargets(ev, idx * 10000 + 2000) // 20kg
    expect(targets).toHaveLength(1)
    expect(targets[0].label).toBe(`16kg at ${ev.difficultyTiers![idx].name}`)
    expect(targets[0].label).not.toMatch(/reps/)
  })

  it('a Game-rung PR becomes a play-again target, not a 2-rep target', () => {
    const ev = getEventBySlug('volleyball')!
    const idx = ev.difficultyTiers!.findIndex(t => t.scoring === 'sport')
    const targets = getBonusTargets(ev, idx * 10000 + 2) // a win
    expect(targets).toHaveLength(1)
    expect(targets[0].inputMode).toBe('sport')
    expect(targets[0].label).not.toBe('2 reps at Game')
  })

  it('difficulty+distance targets 80% of the PR throw on the same implement', () => {
    // No event is on difficulty+distance since 5 Oct 2026 (Javelin and Shotput
    // lost their implements); the branch stays for historical rows, so it is
    // exercised on the ladder Javelin used to have.
    const ev = {
      ...getEventBySlug('javelin-throw')!, inputMode: 'difficulty+distance' as const, hasDifficultyTiers: true,
      difficultyTiers: [{ level: 1, name: 'Stick' }, { level: 2, name: 'Short Javelin' }, { level: 3, name: 'Long Javelin' }],
    }
    const targets = getBonusTargets(ev, 2 * 10000 + 314) // D3, 31.4m
    expect(targets).toHaveLength(1)
    expect(targets[0].inputMode).toBe('difficulty+distance')
    expect(targets[0].label).toContain('25.1m')
    expect(targets[0].label).toContain(ev.difficultyTiers![2].name)
    expect(getBonusTargets(ev, 0)).toEqual([])
    expect(getBonusTargets(ev, null)).toEqual([])
  })

  it('weight+time targets 80% of both the load and the hold', () => {
    const ev = getEventBySlug('leg-extension')!
    const targets = getBonusTargets(ev, 1200 * 10000 + 100) // 12kg, 100s
    expect(targets).toHaveLength(1)
    expect(targets[0].inputMode).toBe('weight+time')
    expect(targets[0].label).toContain('9.6kg')
    expect(getBonusTargets(ev, null)).toEqual([])
  })
})
