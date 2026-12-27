/**
 * Post-APPLY probe (2026-12-28): measure the exact relation the audit
 * clustered as family(en/protein-needs-ozempic, en/best-protein-
 * supplement-ramadan-guide) and confirm the near-dup pair state, using
 * the repo's own engine. Read-only.
 */
import { signatureImageUrl } from "../../src/lib/blog-image-discovery";
import { classifyVisualRelation, signatureHamming, paletteIntersection } from "../../src/lib/visual-diversity";

const urls: Record<string, string> = {
  ozempic_cover: "https://images.pexels.com/photos/8669986/pexels-photo-8669986.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  spirulina_pick: "https://pixabay.com/get/g2bf11ab37ee18dd3933fdc31ec515a699cf944941cad0fde7d7166ca275f9b4825a678c1f2c49cf9c94880c155bc191edf9fabbde5e3ce360786eea6a23637f2_1280.jpg",
  fiber_cover: "https://pixabay.com/get/gb7874437c585da0da49ed21fffcdf96f3247ce6b6a8823cac413183966da906481526ee139bb99f6a6adb6d03d0ec52c66af7c00b9190758309471cd63d17a31_1280.jpg",
  howToRead_cover: "https://pixabay.com/get/g969bd9ed9c2db25ec63eef3edc5c06cbc64545a52599a62397755aff2da5a15c3fdb465d3cd7dfdefc2616c069e1fdafe81f00f02386a0728e54cee77994de28_1280.jpg",
  proteinShake_pick_ar: "https://pixabay.com/get/g17ab576295363e2a446e0492b4c7aab746f9da8318fe49e159b7d71001c6ca37cfa88db6c667fd2952f17b65bd396ed95b9c308d47f974618512d712987d1a09_1280.jpg",
};

async function main() {
  const sigs: Record<string, Awaited<ReturnType<typeof signatureImageUrl>>> = {};
  for (const [k, u] of Object.entries(urls)) {
    sigs[k] = await signatureImageUrl(u);
    console.log(`${k}: ${sigs[k] ? "OK" : "NULL"}`);
  }
  const pairs: Array<[string, string]> = [
    ["ozempic_cover", "spirulina_pick"],
    ["ozempic_cover", "proteinShake_pick_ar"],
    ["spirulina_pick", "proteinShake_pick_ar"],
    ["fiber_cover", "howToRead_cover"],
    ["fiber_cover", "spirulina_pick"],
  ];
  console.log("\n— relations —");
  for (const [a, b] of pairs) {
    const sa = sigs[a];
    const sb = sigs[b];
    console.log(
      `${a} ~ ${b}: ${classifyVisualRelation(sa, sb)} | dHash=${sa && sb ? signatureHamming(sa.dhash, sb.dhash) : "n/a"} | palette=${sa && sb ? paletteIntersection(sa.colorSig, sb.colorSig).toFixed(3) : "n/a"}`,
    );
  }
}
main().catch((e) => {
  console.error("fatal:", e);
  process.exit(1);
});
