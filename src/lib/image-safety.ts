/**
 * IMAGE SOURCE POLICY v3 — PEXELS-FIRST REAL PHOTOGRAPHY
 * ─────────────────────────────────────────────────────────────
 * OWNER DIRECTIVE (2026-08-28): «استبدل خطوه الصور تماما الى
 * PEXELS_API_KEY داخل GitHub Action ، الصور نستوردها ومع المتبع
 * تتحول الى حجم خفيف بنظام الموقع ، وغير نظام اختيار الصور بحيث
 * يكون فى اشخاص عادى لكن لا عرى»
 *
 * WHAT CHANGED vs v1/v2 (superseded):
 *   - Pollinations AI image GENERATION is RETIRED entirely. Every
 *     image is real stock photography imported from Pexels (primary),
 *     with Unsplash / Pixabay as failover sources.
 *   - NORMAL PEOPLE ARE ALLOWED in photos — fitness stock photography
 *     is exactly what the owner wants («اشخاص عادى»). The v1/v2
 *     people-free scene bank and semantic-attractor machinery are
 *     retired together with the AI generator.
 *   - NUDITY/immodesty is NOT allowed («لا عرى»): search queries AND
 *     result alt-texts are screened against NSFW vocabulary.
 *   - Negation constructions are stripped from queries (useless and
 *     harmful in keyword search).
 *   - Diversity comes from deterministic result-index rotation per
 *     (article, position) variationKey — same slot always renders the
 *     same photo, no two slots collide.
 *   - Lightweight delivery: Pexels `src.landscape` is a 1200×627
 *     auto=compress CDN URL; the site's next/image system then
 *     converts to WebP/responsive sizes at the edge.
 *
 * This module is the SINGLE choke point: every image search query and
 * every result alt-text anywhere in the platform passes through here.
 */

/** NSFW vocabulary — removed from queries, rejected in alt-texts. */
const NSFW_TOKENS_LATIN =
  /\b(nude|nudes|nudity|naked|topless|toplesss?|bra(?:s)?\b|lingerie|bikini|bikinis|cleavage|underwear|panties|sexy|sexiest|sexual(ly)?|erotic(a)?|porn\w*|nsfw|exposed|bare|barely|immodest|revealing|suggestive|midriff|thong|scantily)\b/gi;

/**
 * IMMODEST-SIGNAL vocabulary (v3.1, 2026-08-28 live catch): NOT pornographic,
 * but reliably predicts half-dressed body-shots on stock platforms
 * ("a man flexing his muscles" = shirtless back in practice). Stripped
 * from queries and rejected in result alt-texts. Deliberately NOT
 * including "muscular" or "tank top" — normal clothed athletes stay.
 */
const IMMODEST_TOKENS_LATIN =
  /\b(flexing|flexes|shirtless|topless|bodybuilder|bodybuilders|six.?pack|torso(?:es)?|abs\b|swimsuit|swimwear|stripp\w*|half.?naked|no shirt)\b/gi;

/** Arabic NSFW + immodesty words (prefix/suffix tolerant). */
const AR_NSFW_RE =
  /\S*(?:عارية|عاري|عاره|عري|إثارة|اثارة|مثيره?|مكشوف|مكشوفة|فضفاض|خليع)\S*/g;

/**
 * PHASE 173 OWNER LAW (2026-09-11) — NO WOMEN OR GIRLS IN NEW ARTICLE
 * IMAGES: «ممنوع تمامًا توليد أو اختيار أو استخدام صور تحتوي على نساء
 * أو فتيات في أي صور جديدة للمقالات». Female-subject vocabulary is
 * STRIPPED from search queries (bias killed at the source — e.g. an AR
 * title «كم ماء تحتاجه المرأة» no longer searches for women photos) and
 * REJECTED in result alt-texts (the final no-vision verification: a
 * Pexels/Unsplash/Pixabay photo whose alt text names a woman/girl is
 * never selected; adult men and non-human subjects stay allowed).
 * This is NOT a negative-prompt-only rule — it is an explicit condition
 * in query generation, in the generation prompts (P1 IMAGE LAW,
 * image_queries contract, image_prompt tool) and in this selection-time
 * screen. Published legacy images are untouched.
 *
 * 603-POST-AUDIT (2026-12-27) measured extensions — same couple/couples
 * precedent (a stock photo of this class carries a woman in virtually
 * every case):
 *   • massage/masseuse — the live sauna-article pick tagged "massage,
 *     shoulder, back, therapy, wellness, spa" showed a woman giving a
 *     back massage (VLM-verified). "massage gun" is lookahead-exempted
 *     (the recovery device, no person class).
 *   • group/team/class — the live zone-2 pick tagged "workout, man,
 *     training, sports, fitness, crossfit, cardio…" was an outdoor
 *     GROUP drill with a woman clearly visible (VLM-verified): mixed
 *     group workout stock virtually always includes women.
 */
const FEMALE_TOKENS_LATIN =
  /\b(?:women|woman|girls?|females?|lad(?:y|ies)|girlfriends?|mothers?|wife|wives|feminine|sportswom[ae]n|businesswom[ae]n|womens|couple|couple's|couples|couplehood|massage(?!\s*-?\s*gun)|massages|masseuse|group|groups|team|teams|class(?:es)?)\b/gi;

/** Arabic female-subject words (prefix/suffix tolerant; المرأة/امرأة/
 * مراه variants cover the definite article forms). 603-post-audit: مساج
 * joins the female screens with the same massage rationale. */
const AR_FEMALE_RE =
  /\S*(?:امرأة|امرا[هة]|مرأ[ةه]|مرا[هة]|نساء|نسايا|نسائي[ةه]?|نسوان|فتا[ةه]|فتيات|بنات|بنت|سيد[ةه]|ستات|أنثى|انثى|مساج|جماعي|فريق)\S*/g;

/**
 * 603-POST-AUDIT FAITH-IMAGERY SCREEN (2026-12-27): stock searches for
 * non-religious topics surfaced Lent/communion/cross photos whose tags
 * share ONE generic word with the query — the measured live failures:
 * a "fasting, lent, easter, religion, christianity, cross, bread" photo
 * on an intermittent-fasting article (query "intermittent fasting" →
 * token hit "fasting" = the 0.5 floor) and a "cross, three-cross,
 * silhouette, sunset" photo on a deload/rest article. Faith imagery is
 * never on-topic for THIS corpus — with the owner's Ramadan/nutrition
 * vocabulary (ramadan, iftar, suhoor, lantern, dates, crescent, mosque,
 * صيام، رمضان، فطور، سحور) deliberately NOT screened so Ramadan food
 * imagery stays legal. "cross" is exempted when it starts a compound
 * (crossfit is one word — never matched; cross-training/cross-country
 * keep their fitness meaning via lookahead).
 */
const RELIGIOUS_TOKENS_LATIN =
  /\b(?:crucifix\w*|church\w*|cathedral\w*|basilica\w*|bibles?|jesus|christ(?!mas)|christian\w*|communion|lent|easter|monks?|nuns?|priests?|pastors?|rabbi|imams?|monaster\w*|hajj|kaaba|quran|koran|torah|synagogue\w*|buddh\w+|shrine|altar|chapels?|orthodox|catholic\w*|protestant\w*|baptism|baptist|prayers?|praying|namaz|cross(?:es)?(?!\s*-?\s*(?:fit|training|train|country)))\b/gi;

/** Arabic faith-imagery words (same 603-post-audit screen). مسجد is
 * deliberately NOT screened — the owner's Ramadan/nutrition articles may
 * legitimately use mosque-skyline imagery (a content call, not a stock
 * false friend). صلاة/prayer IS screened: a prayer photo on a fitness
 * article is the same measured false-friend class (owner may override
 * via the editor flow). */
const AR_RELIGIOUS_RE =
  /\S*(?:كنيس[ةه]|كنائس|صليب|صلبان|صلب|يسوع|المسيح|مسيح|بوذا|بوذيه|دير|راهب|راهبه|قسيس|كاهن|انجيل|كتاب مقدس|توراه|حاخام|صلاه|صلاته|صلاه|الصلاه)\S*/g;

/**
 * 603-POST-AUDIT OFF-TOPIC SUBJECT SCREENS (first post-fix DRY-run
 * catches 2026-12-27): stock pools for fitness queries carry
 * child-subject and animal-subject stock matching one generic tag
 * ("beginner" — a SECOND skiing-children pick; "sleep" — a sleeping-cat
 * pick on a sleep-science article; "fasting" — a prayer-cap boy
 * snacking on an intermittent-fasting article). Children are never
 * on-topic for this adult-fitness corpus, and pet/wildlife subjects
 * likewise — food animals (chicken/fish/shrimp/beef…) are deliberately
 * NOT screened (they are this corpus's recipe imagery), and monkey is
 * NOT screened (monkey-bars is a legitimate calisthenics tag).
 * Result-side only (queries never ask for children/pets).
 */
const CHILD_TOKENS_LATIN =
  /\b(?:boys?|child(?:ren)?|kids?|babies|baby|infants?|toddlers?|schoolboys?|schoolgirls?|schoolchild(?:ren)?)\b/gi;
const AR_CHILD_RE = /\S*(?:طفل|طفلا|اطفال|أطفال|صبي|صبيه|وليد|رضيع|حضانه)\S*/g;
const ANIMAL_TOKENS_LATIN =
  /\b(?:cats?|kittens?|dogs?|puppies|puppy|pets?|birds?|gulls?|seabirds?|seagulls?|wildlife|zoo|horses?|ponies?|pony|lions?|tigers?|elephants?|apes?|bears?|frogs?|toads?|turtles?|rabbits?|hamsters?|parrots?|pigeons?|doves?|squirrels?|fox(?:es)?|wolves|owls?|butterfl(?:y|ies)|insects?|bees?)\b/gi;
/** Transport stock (603-post-audit DRY-run catch #2: a "muscle-car"
 * photo floor-passed a muscle query — the same transport false-friend
 * class as 601's "railway station in Split"). Bicycles are NOT screened
 * (cycling is core corpus content). */
const TRANSPORT_TOKENS_LATIN =
  /\b(?:cars?|automobiles?|vehicles?|motorcycles?|trucks?|buses?|bus|trains?|railways?|locomotives?|subway|metro|traffic|highways?|motorway)\b/gi;

/** Latin negation constructions — stripped (poison keyword search). */
const NEGATION_LATIN = [
  /\bno\s+[a-z][a-z\-]*(?:\s+[a-z][a-z\-]*){0,3}/gi, // "no nudity", ...
  /\bwithout\s+(?:[a-z][a-z\-]*\s+){0,3}[a-z][a-z\-]*/gi,
  /\bnot\s+(?:[a-z][a-z\-]*\s+){0,2}[a-z][a-z\-]*/gi,
  /\bdon'?t\s+(?:show|include|contain)[^,.]*/gi,
];

/** Arabic negation constructions. */
const AR_NEGATION_RE =
  /\s*(?:بدون|من دون|بلا|لا يحتوي على|لا يوجد)\s+\S+/g;

export type SanitizeQueryResult = {
  /** Sanitized search query (people words INTENTIONALLY preserved). */
  query: string;
  /** true when negation/NSFW content forced removal. */
  changed: boolean;
  /** true when at least one NSFW token was removed. */
  nsfwRemoved: boolean;
};

/**
 * Sanitize a stock-photo SEARCH QUERY: decode defensively, strip
 * negations + NSFW vocabulary (EN + AR), collapse whitespace. People
 * words survive untouched — normal people are allowed (v3 law).
 */
export function sanitizeImageQuery(raw: string): SanitizeQueryResult {
  let s = raw ?? "";
  let decoded = s;
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  const original = decoded.trim();

  for (const re of NEGATION_LATIN) decoded = decoded.replace(re, " ");
  decoded = decoded.replace(AR_NEGATION_RE, " ");

  let nsfwRemoved = false;
  for (let pass = 0; pass < 3; pass++) {
    const before = decoded;
    decoded = decoded.replace(NSFW_TOKENS_LATIN, " ");
    decoded = decoded.replace(AR_NSFW_RE, " ");
    decoded = decoded.replace(IMMODEST_TOKENS_LATIN, " ");
    // PHASE 173 OWNER LAW: female-subject words are stripped from queries
    // so no search biases toward women photos (men/non-human stay).
    decoded = decoded.replace(FEMALE_TOKENS_LATIN, " ");
    decoded = decoded.replace(AR_FEMALE_RE, " ");
    // 603-POST-AUDIT FAITH-IMAGERY SCREEN: same strip-from-the-source law
    // — a query like "cross silhouette sunset" never asks for faith
    // imagery in the first place (cross-training compounds survive the
    // lookahead).
    decoded = decoded.replace(RELIGIOUS_TOKENS_LATIN, " ");
    decoded = decoded.replace(AR_RELIGIOUS_RE, " ");
    if (decoded !== before) nsfwRemoved = true;
  }

  decoded = decoded
    .replace(/\s+/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/(,\s*){2,}/g, ", ")
    .replace(/^[\s,:\-–]+|[\s,:\-–]+$/g, "")
    // keyword search degrades on very long queries
    .slice(0, 120)
    .replace(/[\s,:\-–]+$/, "");

  return {
    query: decoded,
    changed: decoded !== original,
    nsfwRemoved,
  };
}

/** Defensive check (tests + result alt-text screening). Fresh NON-global
 *  regexes — /g lastIndex state is mutable. */
export function hasNsfwVocabulary(s: string): boolean {
  if (!s) return false;
  if (new RegExp(NSFW_TOKENS_LATIN.source, "i").test(s)) return true;
  if (new RegExp(AR_NSFW_RE.source, "i").test(s)) return true;
  return false;
}

/**
 * v3.1: true when an alt-text/query carries immodest-signal wording
 * (shirtless/flexing/bodybuilder/abs-shots…). Used ALONGSIDE
 * hasNsfwVocabulary for result screening — the practical no-vision
 * guard against half-dressed body photos on stock platforms.
 */
export function hasImmodestSignal(s: string): boolean {
  if (!s) return false;
  return new RegExp(IMMODEST_TOKENS_LATIN.source, "i").test(s);
}

/**
 * PHASE 173 OWNER LAW: true when a text (query or result alt-text)
 * names a female subject (woman/woman/girls/نساء/فتاة…) — the final
 * selection-time verification that no new article image contains
 * women or girls. Fresh NON-global regexes — /g lastIndex is mutable.
 */
export function hasFemaleSubjectSignal(s: string): boolean {
  if (!s) return false;
  if (new RegExp(FEMALE_TOKENS_LATIN.source, "i").test(s)) return true;
  if (new RegExp(AR_FEMALE_RE.source, "i").test(s)) return true;
  return false;
}

/**
 * 603-POST-AUDIT FAITH-IMAGERY SCREEN: true when a text (query or result
 * alt-text) carries faith/religious symbolism — the Lent/cross/communion
 * false-friend class measured live on the 2026-12-26 APPLY runs. Fresh
 * NON-global regexes — /g lastIndex state is mutable.
 */
export function hasReligiousSymbolSignal(s: string): boolean {
  if (!s) return false;
  if (new RegExp(RELIGIOUS_TOKENS_LATIN.source, "i").test(s)) return true;
  if (new RegExp(AR_RELIGIOUS_RE.source, "i").test(s)) return true;
  return false;
}

/** See the OFF-TOPIC SUBJECT SCREENS block above. */
export function hasChildOrAnimalSubjectSignal(s: string): boolean {
  if (!s) return false;
  if (new RegExp(CHILD_TOKENS_LATIN.source, "i").test(s)) return true;
  if (new RegExp(AR_CHILD_RE.source, "i").test(s)) return true;
  if (new RegExp(ANIMAL_TOKENS_LATIN.source, "i").test(s)) return true;
  return new RegExp(TRANSPORT_TOKENS_LATIN.source, "i").test(s);
}

/**
 * 603-POST-AUDIT DOMAIN-ANCHOR SIGNAL: does a candidate alt-text carry
 * at least ONE fitness/nutrition domain token? The measured false-friend
 * picks (skiing children, seagulls, Giza pyramids, a toy frog with
 * paperwork, a Hulk figurine, a motivational lightbox) all shared the
 * same root cause — their tags matched ONE generic query word ("beginner",
 * "better", "overload") while carrying ZERO domain content. Used by the
 * remediation channel's REPLACEMENT picks: a swap that lands outside
 * the domain is a regression, not a repair. Light plural stemming on
 * both sides (calories→calorie, classes→class) so plurals still anchor.
 */
const FITNESS_DOMAIN_TOKENS = new Set(
  [
    "gym", "fitness", "workout", "workouts", "train", "training", "trainer",
    "exercise", "exercises", "athlete", "athletic", "athletes", "sport",
    "sports", "sportsman", "runner", "runners", "running", "jogging",
    "cyclist", "cycling", "spin", "cardio", "crossfit", "hiit", "stretching",
    "stretch", "yoga", "pilates", "muscle", "muscles", "bodybuilding",
    "weightlifting", "lifting", "weights", "weight", "dumbbell",
    "dumbbells", "barbell", "kettlebell", "squat", "squats", "deadlift",
    "bench", "press", "pushup", "pushups", "plank", "lunges", "strength",
    "powerlifting", "calisthenics", "treadmill", "rowing", "boxing",
    "swimming", "hydration", "water", "protein", "whey", "creatine",
    "bcaa", "amino", "supplement", "supplements", "vitamin", "vitamins",
    "capsule", "capsules", "pill", "pills", "tablet", "tablets", "powder",
    "nutrition", "nutrient", "nutrients", "diet",
    "dieting", "macro", "carbohydrate", "carbs", "sugar", "calorie",
    "calories", "fat", "fats", "keto", "meal", "meals", "food", "foods",
    "eating", "recipe", "recipes", "cooking", "cook", "kitchen",
    "breakfast", "lunch", "dinner", "snack", "fruit", "vegetables",
    "salad", "chicken", "beef", "steak", "fish", "seafood", "eggs",
    "oats", "rice", "pasta", "bread", "milk", "dairy", "yogurt",
    "smoothie", "shake", "juice", "caffeine", "coffee", "sleep",
    "sleeping", "rest", "recovery", "sauna", "steam", "spa", "scale",
    "measuring", "tape", "wellness", "bmi", "metabolism", "fatloss",
    // hyphenated fitness compounds — with hyphens staying INSIDE tokens,
    // the corpus's own compound tags must anchor hyphen-for-hyphen
    "weight-loss", "fat-loss", "pre-workout", "post-workout", "meal-prep",
    "muscle-building", "strength-training", "home-workout", "resistance-training",
    "body-weight", "workout-plan", "training-plan", "full-body", "cross-training",
    "cardio-workout", "gym-workout", "weight-training", "bench-press",
    "push-up", "pull-up", "warm-up", "cool-down", "heart-rate", "body-building",
  ].map((w) => domainStem(w)),
);

/** Light plural stem used by BOTH the domain lexicon and candidate
 * tokens (classes→class, calories→calorie; ss-words like "fitness" are
 * stable under the same rule applied to both sides). */
function domainStem(w: string): string {
  if (w.length > 3 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** See FITNESS_DOMAIN_TOKENS — the domain-anchor screen. NOTE: hyphens
 * stay INSIDE tokens (muscle-car is ONE token and never satisfies a
 * "muscle" query — the DRY-run catch #2; legit compounds match
 * hyphen-for-hyphen: "pre-workout" == "pre-workout"). */
export function hasFitnessDomainSignal(s: string): boolean {
  if (!s) return false;
  const tokens = String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t && t !== "-");
  return tokens.some((t) => FITNESS_DOMAIN_TOKENS.has(domainStem(t)));
}

/** Deterministic string hash (djb2) → non-negative int. */
export function hashKey(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * SCENE DIVERSITY → RESULT ROTATION (v3 → v4, PHASE 62):
 * - No variationKey → first (most relevant) result (unchanged law).
 * - With a variationKey → RANDOM index inside the (now 15-result) pool.
 *   The old deterministic `hash % 6` kept landing on the SAME photos for
 *   similar topics — the exact owner complaint («الصور مكررة»). Session
 *   swap flows stay repeat-free via their excludeUrls reject list.
 */
export function pickResultIndex(total: number, variationKey?: string): number {
  if (total <= 0) return 0;
  if (!variationKey) return 0;
  return Math.floor(Math.random() * total);
}

/**
 * OWNER IMAGE-SWAP LAW (2026-08-28f, «خلال الانتظار محتاج اقدر اعدل الصور
 * للمقال… لان احيانا الصور بتكون غير مناسبة»): the editor's suggest/swap
 * flow passes every rejected URL back to the sourcing pipeline — the same
 * photo must never be suggested twice within one editing session.
 * Comparison is query-string-insensitive: Pexels/Unsplash CDN URLs differ
 * only in resize params, which must NOT defeat the exclusion.
 */
export function normalizeImageUrlForCompare(url: string): string {
  return String(url || "")
    .trim()
    .toLowerCase()
    .split("?")[0]
    .replace(/\.(jpg|jpeg|png|webp)$/, "");
}

export function isExcludedImageUrl(url: string, excludeUrls?: string[]): boolean {
  if (!excludeUrls || excludeUrls.length === 0 || !url) return false;
  const norm = normalizeImageUrlForCompare(url);
  if (!norm) return false;
  return excludeUrls.some((u) => normalizeImageUrlForCompare(u) === norm);
}
