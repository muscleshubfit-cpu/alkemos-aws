/**
 * NEAR-DUP-FLUX root-cause probe (2026-12-28) — proves, with the repo's
 * own engine, the mechanism behind the two measured defects:
 *   (a) near-dup=1: g969bd9e (how-to-read cover, run 24) vs gb7874437
 *       (fiber cover, live since 12:36) — byte-identical photos under
 *       two different Pixabay /get/ signed URLs.
 *   (b) the Phase-C fluctuation: each run's pick landed INSIDE a visual
 *       family with a live keeper — the near-dup/family check could not
 *       fire because a null signature short-circuits it structurally.
 * Read-only evidence gathering — zero writes.
 */
import { signatureImageUrl } from "../../src/lib/blog-image-discovery";
import { classifyVisualRelation, signatureHamming } from "../../src/lib/visual-diversity";
import * as crypto from "node:crypto";

const urls: Record<string, string> = {
  howToRead_run24_pick: "https://pixabay.com/get/g969bd9ed9c2db25ec63eef3edc5c06cbc64545a52599a62397755aff2da5a15c3fdb465d3cd7dfdefc2616c069e1fdafe81f00f02386a0728e54cee77994de28_1280.jpg",
  fiber_live_since_1236: "https://pixabay.com/get/gb7874437c585da0da49ed21fffcdf96f3247ce6b6a8823cac413183966da906481526ee139bb99f6a6adb6d03d0ec52c66af7c00b9190758309471cd63d17a31_1280.jpg",
  increaseMuscle_keeper_run24: "https://pixabay.com/get/gce99f0225cfa85cd3e3d81261562734702ceff9a0efd2b1b000415cc101e0559bcd3520cb9923ca11d38f95b8db25b0cea42b17a1df99121eecccd1b119ac129ccdd5b8c1d6e7f4b4a_1280.jpg",
};

async function md5Of(u: string): Promise<string> {
  const res = await fetch(u, { signal: AbortSignal.timeout(30_000) });
  const buf = new Uint8Array(await res.arrayBuffer());
  return `${buf.byteLength}B md5=${crypto.createHash("md5").update(buf).digest("hex")}`;
}

async function main() {
  const sigs: Record<string, Awaited<ReturnType<typeof signatureImageUrl>>> = {};
  for (const [k, u] of Object.entries(urls)) {
    sigs[k] = await signatureImageUrl(u);
    console.log(`sig[${k}] = ${sigs[k] ? "OK" : "NULL"}`);
  }
  const names = Object.keys(urls);
  console.log("\n— pairwise relations (the repo's own classifier) —");
  for (let i = 0; i < names.length; i += 1) {
    for (let j = i + 1; j < names.length; j += 1) {
      const a = sigs[names[i]];
      const b = sigs[names[j]];
      console.log(
        `${names[i]} ~ ${names[j]}: relation=${classifyVisualRelation(a, b)} ` +
          `dHash hamming=${a && b ? signatureHamming(a.dhash, b.dhash) : "n/a (null sig)"}`,
      );
    }
  }
  console.log("\n— byte-level identity of the near-dup pair —");
  console.log("howToRead_run24_pick   :", await md5Of(urls.howToRead_run24_pick));
  console.log("fiber_live_since_1236 :", await md5Of(urls.fiber_live_since_1236));
}
main().catch((e) => {
  console.error("probe fatal:", e);
  process.exit(1);
});
