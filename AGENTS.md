<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep store access and payment mutations in authenticated server functions; prices and ownership must be validated on the server.
- Keep Mercado Pago requests and confirmation in server-only modules; webhooks and buyer returns share one idempotent database confirmation function.
- Store roles separately from profiles and authorize admin actions with the authenticated role RPC; browser state never grants privileges.
- Hash the trusted Cloudflare client IP before recording trial claims; when it is absent fail closed rather than trusting forwarded browser headers.
- Use shared store and admin presentation components with distinct TanStack leaf routes and page metadata.

- Paginate administrative database reads through the shared readAll helper; complete history and revenue must not truncate at the Data API row limit.
- Keep player profile, access and order views in accessible tabs on the authenticated account page, using existing account data and auth metadata so presentation changes do not alter store rules.
