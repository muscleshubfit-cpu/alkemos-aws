/**
 * IMAGE SOURCE POLICY v3 tests — PEXELS-FIRST REAL PHOTOGRAPHY.
 * Owner directive (2026-08-28): normal people ALLOWED in photos,
 * nudity/immodesty NEVER; Pollinations AI generation retired.
 * Guards the query sanitizer, alt-text screening, and rotation.
 */
import { describe, expect, it } from "vitest";
import {
  sanitizeImageQuery,
  hasNsfwVocabulary,
  hasImmodestSignal,
  hasFemaleSubjectSignal,
  hasReligiousSymbolSignal,
  hasChildOrAnimalSubjectSignal,
  hasFitnessDomainSignal,
  hashKey,
  pickResultIndex,
  isExcludedImageUrl,
} from "../image-safety";

describe("image-safety v3 — query sanitizer (people OK / NSFW never)", () => {
  // PHASE 173 OWNER LAW UPDATE (2026-09-11): the people-OK law (2026-08-28)
  // survives for MEN and non-human subjects, but female-subject wording is
  // now STRIPPED from queries — no women or girls in any new article image
  // (adult men only when people are needed, otherwise non-human subjects).
  it("KEEPS male-people fitness wording (people-OK law, men side)", () => {
    const { query, nsfwRemoved } = sanitizeImageQuery(
      "fit man doing pushups in gym",
    );
    expect(query).toMatch(/man/i);
    expect(query).toMatch(/pushups/i);
    expect(nsfwRemoved).toBe(false);
  });

  it("v→173: STRIPS female-subject wording from queries (owner law change 2026-09-11)", () => {
    const { query } = sanitizeImageQuery(
      "fit woman doing pushups in gym",
    );
    expect(query).not.toMatch(/wom/i);
    expect(query).toMatch(/pushups/i);
    expect(query).toMatch(/gym/i);
  });

  it("v→173 (2026-12-26): COUPLE wording is female-subject too — stripped from queries and rejected in alts", () => {
    // A stock "couple exercising" photo carries a woman in virtually
    // every case — the 173 screen closes the gap caught by the live
    // remediation DRY run (a "Happy couple exercising" candidate was
    // about to take a cover).
    const { query } = sanitizeImageQuery("happy couple exercising at home");
    expect(query).not.toMatch(/couple/i);
    expect(query).toMatch(/exercising/i);
    expect(hasFemaleSubjectSignal("Happy couple exercising at home with dumbbells")).toBe(true);
    expect(hasFemaleSubjectSignal("couple's home workout session")).toBe(true);
    expect(hasFemaleSubjectSignal("Adult male athlete training alone in a gym")).toBe(false);
  });

  it("strips NSFW vocabulary from queries", () => {
    const { query, nsfwRemoved, changed } = sanitizeImageQuery(
      "gym workout nude model sexy poses",
    );
    expect(nsfwRemoved).toBe(true);
    expect(changed).toBe(true);
    expect(query).not.toMatch(/nude|sexy/i);
    expect(query).toMatch(/gym workout/i);
  });

  it("strips negation constructions (poison for keyword search)", () => {
    const { query } = sanitizeImageQuery(
      "meal prep bowls no hands visible without faces",
    );
    expect(query).not.toMatch(/\bno\s+[a-z]|\bwithout\b/i);
    expect(query).toMatch(/meal prep bowls/i);
  });

  it("sanitizes the EXACT legacy incident prompt down to a safe query", () => {
    const live =
      "Supplement timing chart: creatine, protein powder, recovery aids, clean infographic style, modest athletic attire with full body coverage, no nudity, no revealing or suggestive clothing, family-friendly editorial photography";
    const { query } = sanitizeImageQuery(live);
    expect(hasNsfwVocabulary(query)).toBe(false);
    expect(/\bno\s+[a-z]|\bwithout\b/i.test(query)).toBe(false);
    expect(query).toMatch(/supplement|creatine|protein/i);
  });

  it("strips Arabic NSFW + negation words", () => {
    const { query } = sanitizeImageQuery("تمارين رياضية بدون معدات عاري");
    expect(hasNsfwVocabulary(query)).toBe(false);
    expect(query).not.toMatch(/بدون/);
    expect(query).toMatch(/تمارين رياضية/);
  });

  it("caps query length for keyword-search friendliness", () => {
    const long = "gym workout equipment ".repeat(30);
    const { query } = sanitizeImageQuery(long);
    expect(query.length).toBeLessThanOrEqual(120);
  });
});

describe("image-safety v3 — result screening", () => {
  it("flags NSFW alt-texts for rejection", () => {
    expect(hasNsfwVocabulary("sexy fitness model")).toBe(true);
    expect(hasNsfwVocabulary("امرأة عارية في الجيم")).toBe(true);
    expect(hasNsfwVocabulary("athletes training in modern gym")).toBe(false);
    expect(hasNsfwVocabulary("healthy meal prep bowls")).toBe(false);
  });

  it("v3.1: catches the LIVE immodest case that shipped to production", () => {
    // Pexels cover alt on /blog/4-day-upper-lower-hypertrophy-split —
    // the photo was a shirtless man's bare back (owner: «لا عرى»).
    const liveAlt =
      "Black and white image of a man flexing his muscles, showcasing strength and masculinity.";
    expect(hasImmodestSignal(liveAlt)).toBe(true);
    expect(hasNsfwVocabulary(liveAlt)).toBe(false); // NSFW list alone missed it
  });

  it("v3.1: keeps normal clothed-athlete wording (people OK law)", () => {
    expect(hasImmodestSignal("Adult male performing bench press in a gym")).toBe(false);
    expect(hasImmodestSignal("A muscular man in a tank top exercises with dumbbells")).toBe(false);
    expect(hasImmodestSignal("woman running on treadmill in sportswear")).toBe(false);
    expect(hasImmodestSignal("shirtless bodybuilder posing on stage")).toBe(true);
    expect(hasImmodestSignal("close-up of male torso and six pack")).toBe(true);
    expect(hasImmodestSignal("woman doing abs workout on a mat")).toBe(true);
  });

  it("v3.1: strips immodest tokens from search queries too", () => {
    const { query } = sanitizeImageQuery("bodybuilder six pack abs training");
    expect(hasImmodestSignal(query)).toBe(false);
    expect(query).toMatch(/training/i);
  });
});

describe("603-post-audit — female-subject screen extensions (2026-12-27)", () => {
  // Same couple/couples precedent: a stock photo of this class carries a
  // woman in virtually every case — VLM-verified live on the 2026-12-26
  // APPLY picks (the sauna "massage, shoulder, back, therapy, wellness,
  // spa" cover and the zone-2 outdoor GROUP drill both showed women).
  it("massage/masseuse class is female-subject (the live sauna-article catch)", () => {
    expect(hasFemaleSubjectSignal("massage, shoulder, back, therapy, wellness, spa, relaxation")).toBe(true);
    expect(hasFemaleSubjectSignal("masseuse massaging client on treatment table")).toBe(true);
  });

  it("massage GUN stays legal — the recovery device, no person class", () => {
    expect(hasFemaleSubjectSignal("massage gun on wooden bench, recovery device")).toBe(false);
    const { query } = sanitizeImageQuery("massage gun recovery muscles");
    expect(query).toMatch(/gun/i);
  });

  it("group/team/class workout stock is female-subject (the live zone-2 catch)", () => {
    expect(hasFemaleSubjectSignal("outdoor group fitness session with cones")).toBe(true);
    expect(hasFemaleSubjectSignal("team training drill on sports field")).toBe(true);
    expect(hasFemaleSubjectSignal("fitness class doing circuit workout")).toBe(true);
    const { query } = sanitizeImageQuery("group workout class training");
    expect(query).toMatch(/training/i);
  });

  it("AR مساج joins the female screens", () => {
    expect(hasFemaleSubjectSignal("جلسة مساج واسترخاء بعد التمرين")).toBe(true);
    const { query } = sanitizeImageQuery("تمرين جماعي في الصالة");
    expect(query).not.toMatch(/جماعي/);
  });
});

describe("603-post-audit — faith-imagery screen (2026-12-27)", () => {
  // The measured live false friends: a "fasting, lent, easter, religion,
  // christianity, cross, bread" photo on an intermittent-fasting article
  // and a "cross, three-cross, silhouette, sunset" photo on a deload/rest
  // article — both matched the query on ONE generic token and shipped.
  it("rejects Lent/communion/cross alt-texts (the two live catches)", () => {
    expect(hasReligiousSymbolSignal("fasting, lent, easter, religion, christianity, cross, bread")).toBe(true);
    expect(hasReligiousSymbolSignal("cross, three-cross, silhouette, sunset, dusk, sky, horizon")).toBe(true);
    expect(hasReligiousSymbolSignal("wooden cross on a bamboo plate with bread and water")).toBe(true);
  });

  it("strips faith imagery from queries too", () => {
    const { query } = sanitizeImageQuery("cross silhouette sunset sky");
    expect(query).not.toMatch(/cross/i);
    const q2 = sanitizeImageQuery("lent fasting bread water");
    expect(q2.query).not.toMatch(/lent/i);
  });

  it("cross-training / crossfit / cross-country / christmas stay legal", () => {
    expect(hasReligiousSymbolSignal("cross-training shoes beside dumbbells")).toBe(false);
    expect(hasReligiousSymbolSignal("crossfit athlete lifting barbell")).toBe(false);
    expect(hasReligiousSymbolSignal("cross country running in winter")).toBe(false);
    expect(hasReligiousSymbolSignal("christmas dinner table with family")).toBe(false);
  });

  it("Ramadan nutrition vocabulary stays legal (owner-content exception)", () => {
    expect(hasReligiousSymbolSignal("ramadan iftar dates lantern meal")).toBe(false);
    expect(hasReligiousSymbolSignal("مسجد رمضان فطور سحور")).toBe(false);
  });

  it("AR faith words are screened", () => {
    expect(hasReligiousSymbolSignal("كنيسة قديمة في المدينة")).toBe(true);
    expect(hasReligiousSymbolSignal("راهب يصلي في الدير")).toBe(true);
  });

  it("prayer/namaz are screened (the DRY-caught prayer-cap boy pick)", () => {
    expect(hasReligiousSymbolSignal("boy, child, cap, prayer-cap, portrait, eating, snack")).toBe(true);
    expect(hasReligiousSymbolSignal("man praying before meal at home")).toBe(true);
  });
});

describe("603-post-audit — child/pet off-topic subject screen (first post-fix DRY catches)", () => {
  it("child-subject stock is screened (the SECOND skiing-children catch)", () => {
    expect(hasChildOrAnimalSubjectSignal("child, ski, skiing, beginner, lesson, slope, snow, winter")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("boy eating healthy snack at table")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("kids playing football outdoors")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("طفل يمارس الرياضة")).toBe(true);
  });

  it("animal-subject stock is screened (the sleeping-cat and seagull classes)", () => {
    expect(hasChildOrAnimalSubjectSignal("cat, kitten, tabby, feline, pet, domestic, sleep, sleeping")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("gull, seabird, flock, bird, flight, sky, migration")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("frog, figurine, document, paperwork, calculator")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("wildlife photography safari")).toBe(true);
  });

  it("food animals and calisthenics monkey-bars stay legal (corpus exceptions)", () => {
    expect(hasChildOrAnimalSubjectSignal("chicken, egg, asparagus, dill, high-protein, meal")).toBe(false);
    expect(hasChildOrAnimalSubjectSignal("grilled salmon fillet with sesame seeds")).toBe(false);
    expect(hasChildOrAnimalSubjectSignal("beef steak raw marbled on stone counter")).toBe(false);
    expect(hasChildOrAnimalSubjectSignal("monkey bars calisthenics street workout upper body")).toBe(false);
    expect(hasChildOrAnimalSubjectSignal("lamb chops with rosemary dinner plate")).toBe(false);
  });

  it("empty / null-ish input is safe", () => {
    expect(hasChildOrAnimalSubjectSignal("")).toBe(false);
    expect(hasChildOrAnimalSubjectSignal("man doing deadlift with barbell")).toBe(false);
  });

  it("transport stock is screened (the DRY-run muscle-car catch — same class as 601's Split railway station)", () => {
    expect(hasChildOrAnimalSubjectSignal("red, car, sports-car, coupe, muscle-car, automobile")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("railway station platform with train")).toBe(true);
    expect(hasChildOrAnimalSubjectSignal("motorcycle parked on road at sunset")).toBe(true);
    // bicycles stay legal — cycling is core corpus content
    expect(hasChildOrAnimalSubjectSignal("fat-bike, snow, winter, mountain, trail, cycling, bicycle")).toBe(false);
  });

  it("hyphenated compounds never satisfy the domain anchor by their parts (muscle-car is not muscle)", () => {
    expect(hasFitnessDomainSignal("red, car, sports-car, coupe, muscle-car, automobile, vehicle")).toBe(false);
    expect(hasFitnessDomainSignal("fat-bike, snow, winter, mountain, trail, cycling, bicycle, riding")).toBe(true); // cycling anchors it — the image IS a bike
    expect(hasFitnessDomainSignal("pre-workout powder with caffeine and creatine")).toBe(true); // hyphen-for-hyphen + caffeine
  });
});

describe("603-post-audit — domain-anchor signal (2026-12-27)", () => {
  // The measured false-friend picks all matched ONE generic query word
  // ("beginner"/"better"/"overload") while carrying ZERO domain content.
  it("the live false friends carry NO domain signal", () => {
    expect(hasFitnessDomainSignal("child, ski, skiing, skilesson, beginner, slope, snow, winter")).toBe(false);
    expect(hasFitnessDomainSignal("gull, seabird, flock, bird, flight, sky, blue, wing, migration")).toBe(false);
    expect(hasFitnessDomainSignal("pyramid, giza, egypt, desert, sand, dune, ancient, historic")).toBe(false);
    expect(hasFitnessDomainSignal("frog, figurine, document, paperwork, file, stack, calculator")).toBe(false);
    expect(hasFitnessDomainSignal("toy, figurine, building-block, plastic, superhero, character")).toBe(false);
    expect(hasFitnessDomainSignal("make-this-world-better, lightbox, message, motivation, inspirational")).toBe(false);
    expect(hasFitnessDomainSignal("cross, three-cross, silhouette, sunset, dusk, sky, horizon")).toBe(false);
  });

  it("legitimate fitness/nutrition stock anchors DO carry the signal", () => {
    expect(hasFitnessDomainSignal("dumbbell, weightlifting, gym, fitness, exercise, workout")).toBe(true);
    expect(hasFitnessDomainSignal("chicken, egg, asparagus, dill, high-protein, protein, healthy")).toBe(true);
    expect(hasFitnessDomainSignal("sauna, steam, spa, wooden bench, heater, stones")).toBe(true);
    expect(hasFitnessDomainSignal("man sleeping in bedroom, rest, recovery")).toBe(true);
    expect(hasFitnessDomainSignal("milk, dairy, glass, pitcher, protein, fresh")).toBe(true);
    expect(hasFitnessDomainSignal("pasta, food, spaghetti, italian, meal, carbohydrates")).toBe(true);
  });

  it("plural stemming anchors (calories→calorie, classes→class)", () => {
    expect(hasFitnessDomainSignal("counting calories in food diary")).toBe(true);
    expect(hasFitnessDomainSignal("tablets and capsules on white background")).toBe(true);
    expect(hasFitnessDomainSignal("empty road toward cloudy sky")).toBe(false);
  });

  it("empty / null-ish input is safe", () => {
    expect(hasFitnessDomainSignal("")).toBe(false);
    expect(hasFitnessDomainSignal("   ")).toBe(false);
  });
});

describe("image-safety v4 — random result rotation (PHASE 62 variety)", () => {
  it("pickResultIndex stays in bounds for every key", () => {
    for (let i = 0; i < 40; i++) {
      const idx = pickResultIndex(6, `post-${i}`);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(6);
    }
  });

  it("rotation spreads across the result pool (diversity)", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) seen.add(pickResultIndex(6, `slot-${i}`));
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });

  it("no variationKey → first (most relevant) result", () => {
    expect(pickResultIndex(6)).toBe(0);
    expect(pickResultIndex(0, "any")).toBe(0);
  });

  it("hashKey is deterministic", () => {
    expect(hashKey("abc")).toBe(hashKey("abc"));
    expect(hashKey("abc")).not.toBe(hashKey("abd"));
  });
});

describe("isExcludedImageUrl — OWNER IMAGE-SWAP reject list (2026-08-28f)", () => {
  it("excludes the exact URL", () => {
    const url = "https://images.pexels.com/photos/123/pexels-photo-123.jpeg";
    expect(isExcludedImageUrl(url, [url])).toBe(true);
    expect(isExcludedImageUrl(url, ["https://other.example/x.jpg"])).toBe(false);
  });

  it("is query-string insensitive (CDN resize params must not defeat the reject list)", () => {
    const rejected = "https://images.pexels.com/photos/123/pexels-photo-123.jpeg?auto=compress&cs=tinysrgb&h=627";
    const candidate = "https://images.pexels.com/photos/123/pexels-photo-123.jpeg?w=1200";
    expect(isExcludedImageUrl(candidate, [rejected])).toBe(true);
  });

  it("is case-insensitive and ignores the extension", () => {
    const rejected = "https://CDN.example/Photos/123.JPG";
    const candidate = "https://cdn.example/photos/123.webp";
    expect(isExcludedImageUrl(candidate, [rejected])).toBe(true);
  });

  it("handles empty/missing reject lists safely", () => {
    expect(isExcludedImageUrl("https://x/y.jpg", [])).toBe(false);
    expect(isExcludedImageUrl("https://x/y.jpg", undefined)).toBe(false);
    expect(isExcludedImageUrl("", ["https://x/y.jpg"])).toBe(false);
  });
});
