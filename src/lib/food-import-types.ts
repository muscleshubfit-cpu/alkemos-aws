/**
 * FOOD-IMPORT TYPES — F5-д supporting shapes. Kept in its own tiny
 * module so the parser stays free of cross-module imports (the F5-а
 * pure-core law applied to the import half).
 */

/** The micronutrient record as the catalog stores it
 * (micronutrients_json — finite non-negative numbers, camelCase keys;
 * the runtime reader passes them through as-is). */
export type MicronutrientKey = Record<string, number>;
