# Toguro Whitelist — vendas + whitelist para script SA-MP

Next.js 15 (App Router) + TypeScript + MySQL (`mysql2`) + Mercado Pago (Checkout Pro).

```
Cliente → página de compra → Mercado Pago → webhook → whitelist (MySQL)
Jogo (MoonLoader) → GET /api/check?nick=XXX → {"ok":true} ou {"ok":false}
```

## Estrutura

```
.env / .env.example          variáveis de ambiente
sql/schema.sql               referência das tabelas (já existem no seu banco)
lua/toguro_whitelist_example.lua   exemplo de checagem no MoonLoader
src/
  lib/
    db.ts                    pool MySQL
    auth.ts                  login do painel (cookie assinado)
    mp.ts                    Mercado Pago (preferência, buscar pagamento, assinatura)
    sales.ts                 processPayment(): grava venda + libera nick (reutilizável pelo bot)
    validate.ts              validação de nick / discord id
  app/
    page.tsx                 página pública de compra
    obrigado/page.tsx        retorno pós-pagamento
    api/check/route.ts       GET  /api/check?nick=...        (público, CORS)
    api/checkout/route.ts    POST /api/checkout              (cria o pagamento)
    api/webhook/mercadopago/route.ts   POST (webhook do MP)
    admin/                   painel: login, dashboard, whitelist, vendas
```

## 1. Rodar localmente

```bash
npm install
npm run dev
```
Acesse `http://localhost:3000` (compra) e `http://localhost:3000/admin` (painel).

## 2. Variáveis de ambiente

O arquivo `.env` já está preenchido com banco e senha do painel. Falta apenas:

| Variável | Descrição |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciais do MySQL |
| `ADMIN_PASSWORD` | Senha do painel `/admin` |
| `SESSION_SECRET` | (opcional) segredo para assinar o cookie; se vazio usa `ADMIN_PASSWORD` |
| `MP_ACCESS_TOKEN` | Access Token **de produção** do Mercado Pago (veja abaixo) |
| `MP_WEBHOOK_SECRET` | (opcional) assinatura secreta do webhook |
| `BASE_URL` | URL pública do site, sem `/` no final (ex.: `https://meu-projeto.vercel.app`) |
| `PRODUCT_PRICE` | Preço do produto (ex.: `50.00`) |

**Access Token:** https://www.mercadopago.com.br/developers/panel/app → sua aplicação → *Credenciais de produção* → copie o *Access Token* e cole em `MP_ACCESS_TOKEN`.

> O `.env` está no `.gitignore`. Ao subir para Vercel/Railway/Render, cadastre as mesmas variáveis no painel da plataforma (não suba o arquivo).
> O MySQL precisa aceitar conexões remotas (host `%` / liberar IPs) — em Vercel os IPs mudam.

## 3. Deploy (sem domínio próprio)

**Vercel:** envie o projeto para o GitHub → *Import Project* na Vercel → *Environment Variables* (todas acima, com `BASE_URL` = URL que a Vercel te der) → Deploy. Se a URL só for conhecida após o primeiro deploy, ajuste `BASE_URL` e faça *Redeploy*.

**Railway / Render:** build `npm run build`, start `npm start`, mesmas variáveis.

## 4. Testar a API

```bash
# liberado
curl "https://SEU-SITE/api/check?nick=NomeDoJogador"
# → {"ok":true,"nick":"NomeDoJogador"}

# não liberado
curl "https://SEU-SITE/api/check?nick=Qualquer"
# → {"ok":false}
```
A busca ignora maiúsculas/minúsculas, nicks com mais de 24 caracteres ou com caracteres inválidos retornam `{"ok":false}`, e a rota nunca lista os nicks.
Para um teste rápido, adicione um nick em `/admin/whitelist` e consulte a API.

## 5. Configurar o webhook no Mercado Pago

1. Painel de desenvolvedores → sua aplicação → **Webhooks** → *Configurar notificações*.
2. URL de produção: `https://SEU-SITE/api/webhook/mercadopago`
3. Evento: marque **Pagamentos** (`payment`). Salve.
4. (Opcional) copie a **assinatura secreta** para `MP_WEBHOOK_SECRET` — o webhook passa a validar o header `x-signature`.

Além disso, cada pagamento criado pelo site já envia `notification_url` automaticamente (quando `BASE_URL` é https).

**Como o nick chega ao webhook:** o site cria o pagamento com `external_reference = nick` (e `metadata`). O webhook busca o pagamento na API do MP, lê o nick, grava em `vendas` e, ao aprovar, faz `INSERT ... ON DUPLICATE KEY UPDATE ativo = 1` em `whitelist`.

Comportamentos:
- Webhook repetido não reativa um nick que você desativou manualmente (a liberação só ocorre na transição para `approved`).
- Pagamento `refunded` / `charged_back` desativa o nick.
- Para testar: pague com um usuário de teste do Mercado Pago ou um PIX real de valor baixo (`PRODUCT_PRICE=1.00` temporariamente).

## 6. Script do jogo

Veja `lua/toguro_whitelist_example.lua`: consulta `/api/check` ao spawnar; se `ok` não for `true`, o script encerra e o menu não carrega. Distinga erro de servidor (HTTP 503) de "não liberado" se quiser permitir modo offline.

## 7. Bot do Discord (futuro)

A tabela já tem `discord_id` (preenchido se o cliente informar na compra). A lógica de negócio está em `src/lib/sales.ts` e `src/lib/db.ts`, independente das rotas — um bot (discord.js) pode importar o mesmo pool/SQL ou chamar novas rotas em `src/app/api/bot/*` protegidas por um token.

## Segurança — resumo

- `/api/check` consulta 1 nick por vez, com query parametrizada.
- Painel com cookie `httpOnly` assinado; ações do painel revalidam a sessão.
- Webhook não confia no corpo: consulta o pagamento direto na API do Mercado Pago.
