# Practice storage on Cloudflare D1

Each saved plan keeps its stable practice ID. Magic links, subscriptions, Stripe test events and existing sessions continue to use that ID. Migration 0005 creates a separate identity and membership record for each founder, assigns the owner to existing sessions and creates a practice workspace. The original saved snapshot stays readable throughout the upgrade. The Worker projects existing snapshots into domain tables on the first verified read and refreshes those rows in the same D1 transaction as each subsequent saved revision.

Owners and collaborators can save operational decisions. Advisors can read. Checkout, account email and consent actions require the owner. Every session resolves both its actor and practice through membership. A revoked membership stops authorizing the session. Domain keys include the practice ID. Revision and write-token predicates protect concurrent saves. An immutable audit table holds actor, practice, record identifier, action and time for financial and safety changes. Receipt history survives removal of the source service. No invitation or paid review is created automatically.

The existing plan access table retains its email for backward compatibility with previously issued links. New operational tables carry no contact email. Saved snapshots follow the existing shareable-plan allowlist. Free-text private notes and order references stay on the device. D1 holds founder planning data. Patient data and clinical intake are outside this product and have no table, upload route or analytics event here. No advertising pixel is required. Any future clinical vault must have its own service, access controls, encryption and deployment review.

## Staging order

1. Make a D1 backup or verify an available restore point for the staging database. Run `wrangler d1 migrations list DB --remote --config wrangler.plan-staging.jsonc` and confirm the staging binding.
2. The release runner applies pending staging migrations before switching Worker traffic. For a separate manual schema check, apply migration 0005 using `wrangler d1 migrations apply DB --remote --config wrangler.plan-staging.jsonc`. It adds tables and nullable columns, backfills memberships and keeps existing owner access compatible.
3. Deploy the integrated test branch. Confirm the build stamp, reopen an existing verified plan and compare its revision and financial records. Exercise a new magic link, Blueprint attachment delivery and the existing Stripe test checkout in the configured test environment.
4. Production promotion follows the founder's existing release approval. The prior Worker remains compatible with the additive schema.

The engine stays in framework-independent modules under `engine/parts/`. The browser and Worker load the same compiled release. UI panes, their expanded rows and dismissal preferences are presentation state.
