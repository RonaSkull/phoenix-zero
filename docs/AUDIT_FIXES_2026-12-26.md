# Correções da auditoria 2026-12-26 (branch fix/audit-2026-12-26)

## Feito
1. **Fail-closed + timingSafeEqual**: `lib/token-auth.ts` novo; rotas
   `api/admin/fraud`, `api/admin/registry` e `api/time-anchor-log` não liberam
   mais acesso quando o token não está configurado (time-anchor-log responde
   401 sem token, verificado com servidor de produção no ar). Comparação de
   token constante também em `tenant-auth` (admin) e no webhook Pix.
   Boot de produção (instrumentation) falha com erro claro sem
   `PHOENIX_ZERO_ADMIN_TOKEN` ou `DATABASE_URL`.
2. **DATABASE_URL obrigatório em produção**: qualquer acesso a persistência
   (`postgresEnabled`) lança erro claro em produção sem `DATABASE_URL`, em vez
   de gravar JSON efêmero em tmp silenciosamente. Escape hatch apenas para
   demo/smoke efêmero: `PHOENIX_ZERO_ALLOW_EPHEMERAL_STORAGE=1`.
   Dev local não é afetado. `render.yaml` agora gera
   `PHOENIX_ZERO_TIME_ANCHOR_LOG_TOKEN`; atenção: se o serviço no Render não
   tiver `DATABASE_URL` configurado, o próximo deploy falha no boot de
   propósito — configure o Postgres ou o escape hatch antes de mergear.
3. **Engines + dependências**: `engines.node >=20` em root/web/core/mobile.
   `npm update` dentro do semver atual (root + web): Playwright, tsx, @types,
   jszip, pg, twilio etc. nos locks. Build e testes verdes depois.
   `npm audit` neste ambiente retorna 403 (política do registry); passo de
   audit adicionado ao CI (report-only) onde o registry responde.
4. **Testes**: `test:core` virou suíte com 11 grupos de assertions reais
   (exit 1 em falha, demonstrado). CI sem `continue-on-error` nesse teste.
   `test:agentic:real*` e `test:agentic:e2e*` portados para Node
   (`scripts/run-agentic-stress.mjs`, `scripts/agentic-stress-e2e.mjs`);
   os `.ps1` foram mantidos.
5. **`any`**: rotas admin + webhooks de pagamento foram de 31 para 0
   ocorrências (`lib/json-record.ts` novo). Restam ~345 em `apps/web/src`
   (principalmente `lib/payments.ts` e rotas não-admin) — próximo passo é
   tipar `lib/payments.ts` com interfaces de intent/provider.
6. **Limpeza**: removidos `out/`, `platform-tests-20260110-140643/`,
   `benchmarks/presets-smoke/<timestamp>/` e `docs/TREE_FULL.md`, com
   entradas no `.gitignore`.

## Não feito (decisão/risco documentado)
- **Upgrade maior Next 14→16 / React 18→19 / Expo 50→atual**: não tentado
  nesta branch. Next 16 muda APIs de rotas/cache e exige migração testada;
  React 19 idem; Expo exige rebuild mobile. Plano: branch própria por
  upgrade, na ordem Next 15 (passo intermediário) → React 19 → Expo, com
  build + e2e Playwright verdes a cada passo. Dentro do semver atual já
  está tudo no teto (Next 14.2.35, React 18.3.1).
- **Quebrar `agentic-stress-test.ts` (2.922 linhas)**: não feito; é a suíte
  que valida pagamentos reais e mexer sem rodar o modo real é risco. Extrair
  helpers puros (env, http, assertions) é o primeiro corte seguro sugerido.
- **`platform-tests/` (130 arquivos, ~11 MB)**: mantido. As rotas demo
  referenciam `platform-tests/demo-assets/**` e os checklists usam o resto
  como evidência de verificação por plataforma. Decisão do dono: mover
  evidências para storage externo e manter só `demo-assets/`.
- **`live/` e `consumer-verification/`**: são código-fonte, não artefato.
- **Scripts `.ps1` restantes** (platform tests de mídia, smoke tests):
  portar exige ffmpeg/fluxos de mídia; os críticos de teste agentic já
  foram portados. `test:platforms`, `test:image:platforms` e
  `test:audio:platforms` continuam PowerShell-only.

## Rodada 2026-12-28 — lacunas PQC (Coreia do Sul) + operacional/vendável

Autorizado pelo Defi em 2026-12-28 ("pode subir tudo... vamos fazer todas
as lacunas e deixar o Phoenix Zero operacional e vendável"), após ele
confirmar que já tem `DATABASE_URL` no Render (`render.yaml` declara
`sync: false`; o valor vive no dashboard, não no repo).

1. **Inventário criptográfico** — `docs/CRYPTO_INVENTORY.md`, gerado de
   varredura real (`npm run crypto:inventory`): Ed25519 + SPHINCS+-SHAKE-256s,
   SHA-256/512, HMAC, CSPRNG, timingSafeEqual; sem RSA/ECDSA/AES/SHA-1/MD5/JWT.
   Custos medidos: SPHINCS+ sign ~5,1s (WASM), verify ~8ms, assinatura 29.794 B.
2. **Agilidade de algoritmo** — registro em `libs/phoenix-zero/src/algorithms.ts`
   e prova **v2** com lista de assinaturas etiquetadas (Ed25519 + SPHINCS+ sobre
   os mesmos bytes), verificação fail-closed para algoritmo desconhecido e
   política `requirePostQuantum`. Provas v1 continuam verificando e são
   rejeitadas sob política pós-quântica. Híbrido em
   `libs/phoenix-zero/src/node/proof-v2.ts`.
3. **Divulgação de 1 página** — `docs/PQC_DISCLOSURE.md`: exposição, o que já
   é PQC, lacunas com datas-alvo, sem claim de certificação.
4. **Vetores de teste públicos** — `docs/test-vectors/phoenix-zero-vectors.json`
   (chaves descartáveis publicadas de propósito) + verificador independente
   `scripts/verify-test-vectors.mjs` (`npm run test:vectors`, também no CI) e
   gerador `scripts/generate-test-vectors.ts`. `test:core` foi de 11 para 20
   grupos de assertions.
5. **Operacional/vendável** — `README.md` raiz (proposta, quickstart sem
   segredos, mapa do repo, deploy Render), `SECURITY.md`, `.env.example`
   completo (obrigatórias de produção + todas as variáveis lidas, tuning
   comentado), `render.yaml` com chaves de assinatura/allowlist/Stripe/Telegram
   como `sync: false`, `.gitignore` genérico para chaves (`*.pem`, `*.key`,
   `keys/*.json` com exceções públicas), e `/api/health` dinâmico com checks
   de prontidão presence-only (`checks`/`degraded`) — antes era prerenderizado
   no build, com timestamp congelado.

Não feito nesta rodada (documentado): migrar rotas de stamp para emitir v2
por padrão, módulo SPHINCS+ nativo, LICENSE (decisão do dono; README declara
all rights reserved até lá), upgrade maior Next/React/Expo, auditoria externa.

## Rodada 2026-12-28 (noite) — auditoria comercial / primeiros clientes

Auditoria ativa do funil (leitura + smoke local sem chaves reais) registrada em
`docs/GO_TO_MARKET_PRIMEIROS_CLIENTES.md`: prontidão por etapa, pendências
P0/P1/P2 com donos, veredito sobre agentes autônomos de venda (copiloto com
aprovação humana, não enxame negociador agora) e apostas de receita.

Correções P0 pequenas aplicadas nesta rodada:
- `POST /api/demo/run` exige `x-demo-run-token` (antes chamável sem auth,
  criava tenant/checkout/proof fallback-paid com o admin token do servidor).
- Checkout fail-closed sem provedor configurado
  (`PAYMENT_PROVIDER_NOT_CONFIGURED:<provider>`); intent mock só com
  `PHOENIX_ZERO_ALLOW_MOCK_PAYMENTS=1` (nunca em produção). Card/Stripe
  continua sem criação de checkout — agora falha honestamente.
- `POST /api/pricing/quote` rejeita operação sem preço no perfil
  (400 `UNKNOWN_OPERATION`) em vez de quotar 0.
- `POST /api/negotiation/ack`: rate limit padrão volta a 30 rpm
  (bug `Number('')=0` derrubava para 1).
- Canonical/sitemap/robots/llms/ai-service/security.txt alinhados ao domínio
  real do deploy (`phoenix-zero-web.onrender.com`).
- `POST /api/demo-request` alerta o dono no Telegram quando
  `TELEGRAM_BOT_TOKEN` + `PHOENIX_ZERO_OWNER_TELEGRAM_CHAT_ID` estão setados.

Não resolvido (decisão/ação do dono): push/PR (GitHub 403), sovereign mode
desligando o funil em produção, instância free/cold start, chaves de
assinatura e de provedor no Render, Asaas produção, oferta/preço de entrada,
termos/privacidade/LICENSE, domínio próprio. Stamp web ainda emite v1;
prova v2 híbrida segue só no core/testes/vetores.

## Rodada 2026-12-28 (noite, 2) — funil ligado + piloto PQC com checkout

Decisão do dono: "Liga o funil: oferta de entrada piloto PQC e eu implemento
o checkout". Implementado localmente (push segue bloqueado, 403):

- `render.yaml`: `SOVEREIGN_MODE=false` (funil ligado na config declarada;
  produção só muda após deploy e confirmação de que não há override manual
  no dashboard do Render), `PHOENIX_ZERO_PILOT_PQC_PRICE_USD=4900`,
  `PHOENIX_ZERO_OWNER_TELEGRAM_CHAT_ID` (sync: false).
- Oferta `/piloto-pqc`: Piloto de Prontidão Pós-Quântica, escopo fechado
  2–3 semanas (inventário de 1 fluxo, provas híbridas Ed25519+SPHINCS+,
  disclosure 1 página, test vectors), o que não é (certificação/listagem),
  preço fixo US$ 4.900 configurável por env, sem claims sem fonte.
- Checkout `POST /api/pilot-pqc/checkout` sobre `createPaymentIntent`
  (operação `pqc_pilot`, preço só do servidor em `lib/pilot-pqc.ts`,
  amount do cliente ignorado, desconto/cupom rejeitado 400, idempotência
  por `x-idempotency-key`, rate limit, lead sempre registrado +
  alerta Telegram ao dono). Sem provedor: 503 fail-closed com lead
  capturado, sem fingir cobrança. Status público
  `GET /api/pilot-pqc/status` + página `/piloto-pqc/sucesso`.
- Funil amarrado: `/pricing` vira página de preços (piloto em destaque,
  enterprise mantido, PPE/wizard linkados, sem beco), landing aponta para
  o piloto, sitemap inclui `/piloto-pqc`.
- Smoke local (build de produção, sovereign off): `/piloto-pqc`,
  `/pricing`, `/demo`, `/ppe`, `/api/health` 200; admin sem token 401;
  checkout mock com amount adulterado de 1 centavo → intent de
  490000 USD cents + replay idempotente + status pending; desconto → 400;
  sem provedor/mock → 503 `PAYMENT_PROVIDER_NOT_CONFIGURED` com lead;
  webhook Pix sem segredo em produção → 500 fail-closed (não 404).
  Pagamento real NÃO testado (sem chaves).

Falta para vender de verdade: liberar push/PR e deploy, confirmar
`SOVEREIGN_MODE` no dashboard, provedor real (NowPayments com chave ou
Asaas produção/Pix em BRL), chaves de assinatura + instância paga no
Render, jurídico (termos/privacidade/LICENSE) e domínio próprio.
