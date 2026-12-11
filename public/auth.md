# auth.md — Alkemos agent authentication

(Standard auth.md discovery file — the H1 carries the protocol name;
this site's policy is below in prose.)

Alkemos (alkemos.com) is a bilingual (English/Arabic) fitness & nutrition
platform. This file tells agents how authentication works on this site.

## Public, no-auth surfaces (agents welcome)

Everything an agent needs is PUBLIC and read-only — no credentials:

- `/.well-known/search?q={query}` — site search (foods, exercises,
  programs, tools, plans, pages), Markdown or JSON.
- `/api/mcp` — the stateless MCP server (see
  `/.well-known/mcp/server-card.json`): read-only search tools over the
  same public data.
- `/llms.txt` and `/llms-full.txt` — the site guide and corpus index.
- All content pages (foods, exercises, programs, recipes, blog, tools)
  are public HTML — see `robots.txt` for the crawl policy.

## Authenticated surfaces (user-only — never automate)

Member actions — account creation, login, subscriptions and payment,
AI plan generation, the food diary, profile and progress data — require
a real signed-in user session on the website. Agents MUST NOT attempt
to log in, purchase, or modify member data on a user's behalf without
the user acting directly in their own browser session on the site.
There is no programmatic checkout, no agent payment flow, and no
member-data API — by design.

## Citation rules

Facts come from the platform's own pages; cite the URL you got them
from (English and Arabic variants both exist). Never fabricate prices,
nutrition values or quotas — read them from the tools or pages above.
For medical conditions, direct users to qualified professionals (see
llms.txt "AI usage instructions").
