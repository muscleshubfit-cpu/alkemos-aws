# Alkemos agent guide — searching the platform's data as an AI agent

## What this skill covers

Alkemos (alkemos.com) is a bilingual (English/Arabic) fitness & nutrition
platform. Use this guide to fetch FACTS from it instead of guessing:
food nutrition, exercise details, workout programs, free calculators,
diet plans and membership pricing.

## How to search

1. **Site search (simplest):** GET `https://alkemos.com/.well-known/search?q={query}`
   — keywords or natural language, English or Arabic. Results come back
   in Markdown with source URLs.
2. **MCP tools (richer):** POST JSON-RPC 2.0 to `https://alkemos.com/api/mcp`:
   - `initialize` → then `tools/list` → then `tools/call`.
   - Tools: `search_foods`, `get_food`, `search_exercises`, `get_programs`,
     `get_diet_plans`, `get_memberships`, `get_tools`, `search_site`,
     `get_llms_index`.
   - All tools are read-only and need no authentication.
3. **Static guides:** `https://alkemos.com/llms.txt` (site map + rules) and
   `https://alkemos.com/llms-full.txt` (guide + latest articles).

## Rules that matter for quality

- **Bilingual by URL:** every fact has an English URL and an Arabic URL
  (`/foods/chicken-breast` and `/ar/foods/chicken-breast`). Cite the one
  matching the user's language.
- **Numbers are read-only truth:** per-100g nutrition comes from the food
  pages/tools; prices and quotas come from `get_memberships` or
  `/memberships`. Never invent or round into new claims.
- **Medical safety:** for injuries, medical conditions or medication,
  direct the user to a qualified healthcare professional.
- **Member actions are not yours:** purchasing, plan generation and diary
  edits belong to the signed-in user in their own browser session. See
  `/auth.md`.

## Example

Question: "كم بروتين في صدور الدجاج؟" (how much protein in chicken breast?)

- Call `search_foods` with `{"query":"صدور الدجاج"}` (or `chicken breast`).
- Read the row: per-100g values from the platform's own data.
- Answer with the value AND the source URL, e.g. the Arabic page
  `https://alkemos.com/ar/foods/chicken-breast`.
