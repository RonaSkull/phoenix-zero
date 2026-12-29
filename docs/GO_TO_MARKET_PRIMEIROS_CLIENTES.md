# Phoenix Zero — Go-to-market: primeiros clientes

Auditoria comercial ativa de 2026-12-28 (branch `fix/audit-2026-12-26`).
Método: leitura do repo + smoke local do build de produção (sem chaves reais;
pagamento real/sandbox externo **não** foi testado — não há chaves aqui).
Este documento é o kit de venda e a lista de pendências. Preços marcados
**(hipótese)** são decisão do dono, não fato.

## Veredito em 5 linhas

1. O phoenix-zero já é uma **máquina de cobrar e provar** (signup de agente,
   preço fixo, checkout idempotente, gate 402, prova híbrida
   Ed25519+SPHINCS+ com test vectors públicos). Não é ainda uma máquina de
   **vender**: não há caminho de compra self-serve, prospecção nem follow-up.
2. Na configuração de produção declarada (`SOVEREIGN_MODE=true` no
   `render.yaml`), o funil comercial está **desligado**: `/demo`, `/pricing`,
   `/ppe` e o webhook Pix retornam 404.
3. O preço publicado (US$ 12k de ativação + US$ 15k/mês) termina num
   `mailto:` — ticket enterprise sem case, sem termos e em free tier com
   cold start de ~50s não fecha primeiro cliente.
4. Agentes negociadores autônomos **não** são o próximo passo. O próximo
   passo é: oferta de entrada com preço fechado, instância que não dorme,
   vigia de sinais e copiloto que rascunha com aprovação humana.
5. O primeiro cliente — mesmo piloto pequeno — vale mais que qualquer swarm:
   ele transforma claim em case.

## Prontidão comercial (evidência resumida)

| Etapa | Status | Evidência |
|---|---|---|
| Landing/verticais | 🟡 | Preço enterprise publicado (`/api/packaging`), CTA termina em `/enterprise-demo` = só `mailto:`; claims hard-coded sem fonte (90%, 15K+, 48h) |
| `/pricing` wizard | 🔴 beco | Preço dinâmico via `/api/pricing/preview`, fim sem checkout/contato; sovereign → 404 |
| Demo | 🟡 | `/demo` 200; `POST /api/demo/run` funcionava **sem auth** (corrigido nesta rodada); sovereign → 404 |
| Lead (`/api/demo-request`) | 🟡 | Gravava e só logava — lead invisível. Alerta Telegram ao dono adicionado nesta rodada (precisa env) |
| Signup de agente | 🟢 | `POST /api/public/agent-signup` cria tenant+API key prepaid; limites retornados **não são enforced**; aceite de termos sem página de termos |
| Quote | 🟡 | `protect_video` → 120 centavos; operação fora da tabela quotava **0** (corrigido: fail-closed) |
| Negotiation | 🟡 canned | `ack` responde tabela fixa sem desconto — correto como anti-loop; bug de rpm=1 corrigido nesta rodada |
| Checkout | 🟡 | Idempotente e defendido; sem chave de provedor fingia cobrança pending (corrigido: fail-closed, mock só com opt-in) |
| Pix/Asaas | 🟡 código real | Sandbox no `render.yaml` — **não recebe dinheiro real hoje**; webhook morto em sovereign mode |
| Stripe | 🔴 só webhook | Nenhuma criação de checkout/sessão; `card` era intent fake |
| NowPayments | 🟡 código real | Invoice + IPN HMAC-SHA512; não testado sem chave |
| Pagamento → ativação → proof | 🟢 mock | Webhook mock → billing `paid`, proof `ppo_*` criada |
| Stamp/prova | 🟡 v1 | Rotas web emitem **v1 Ed25519**; v2 híbrido existe no core/testes/vetores, nenhuma rota web emite. Sem chave de assinatura no Render → 400 |
| Verificação pública | 🟡 | Guarantee proof pública sem assinatura do emissor; verify de arquivo exige tenant pago |
| Deploy | 🔴 | Render `plan: free`, cold start ~50s, domínio `onrender.com`; canonical apontava domínio divergente (corrigido nesta rodada) |
| Legal | 🔴 | Sem LICENSE (README admite), sem termos, privacidade/LGPD, DPA, status page |
| Analytics | 🔴 | Nenhum — funil cego |
| PQC/confiança | 🟢 | `PQC_DISCLOSURE.md`, `CRYPTO_INVENTORY.md`, `SECURITY.md`, test vectors — honestos e verificáveis |

Três modelos de preço coexistem sem reconciliação pública: enterprise
(US$ 12k + US$ 15k/mês), PPE unitário (US$ 0,05–0,20/op) e mídia contextual
(preview). Unit economics/margem: nenhum custo documentado — indemonstrável.

## Pendências priorizadas

### P0 — bloqueia a primeira venda
| # | Ação | Dono | Esforço | Pronto quando |
|---|---|---|---|---|
| 1 | Liberar escrita do app GitHub no repo (push/PR bloqueados, 403) | Defi | minutos | Branch sobe e PR abre |
| 2 | ~~Decidir sovereign vs funil~~ **DECIDIDO 2026-12-28 (funil) e implementado localmente**: `render.yaml` com `SOVEREIGN_MODE=false`; produção só muda após deploy (push bloqueado 403) e confirmar que não há override manual no dashboard do Render | Defi decidiu; Xará implementou | feito local | `/demo`, `/pricing`, `/ppe`, `/piloto-pqc` 200 no smoke local; falta deploy |
| 3 | ~~Chaves no Render~~ **CORREÇÃO 2026-12-28 (Defi)**: as chaves já estão colocadas e testadas no Render segundo o Defi — não listar como faltante (o Xará não vê o dashboard; o repo só declara `sync: false`). Resta confirmar instância paga/sem spin-down se ainda for free tier | Defi confirmou chaves | feito segundo Defi | `/api/health` sem `degraded` em produção após deploy |
| 4 | ~~Oferta de entrada com preço fechado e checkout~~ **IMPLEMENTADO localmente 2026-12-28**: `/piloto-pqc`, Piloto de Prontidão Pós-Quântica, **US$ 4.900 fixo** (`PHOENIX_ZERO_PILOT_PQC_PRICE_USD`, ajustável por env sem deploy), checkout `POST /api/pilot-pqc/checkout` sobre o trilho existente, preço só do servidor, desconto rejeitado, fail-closed sem provedor com captura de lead. Falta provedor real + deploy para um cliente pagar de verdade | Xará implementou; Defi ajusta preço por env se quiser | feito local | Smoke local mock: checkout 490000 USD cents + status; sem provedor: 503 + lead |
| 5 | Trilho de recebimento real coerente com o ICP: Asaas produção (Pix) ou assumir crypto-only na landing | Defi | conta + config | Pagamento real de teste confirmado ponta a ponta |
| 6 | Jurídico mínimo: **rascunhado 2026-12-28** — `/termos` + `/privacidade` (aliases `/terms`/`/privacy`) PT-BR/EN, linkados no footer, aceite explícito no checkout do piloto e no agent-signup; decisão de LICENSE em `docs/LICENSE_DECISION.md` (nenhum LICENSE criado). Pendente: Defi preencher placeholders (e-mail/CNPJ/reembolso/foro) + revisão de advogado | Xará rascunhou; Defi/advogado revisam | feito local | Páginas 200 no smoke; placeholders preenchidos e revisão feita |
| 7 | ~~Domínio próprio~~ **CORREÇÃO 2026-12-28 (Defi)**: ele usa o domínio do Render (`phoenix-zero-web.onrender.com`) por ora — aceito, não é bloqueante. Domínio próprio + e-mail comercial ficam como melhoria P1 | Defi | — | Canonical já alinhado ao domínio Render |

### P1 — acelera conversão e credibilidade
| # | Ação | Dono | Esforço |
|---|---|---|---|
| 8 | Vigia de sinais: alerta ao Defi em signup/demo/checkout/402 repetido | Xará | 1–2 dias |
| 9 | Reconciliar os 3 preços numa página única (self-serve × mídia × enterprise) | Defi+Xará | 1,5 dia |
| 10 | Remover/rotular claims hard-coded; aposentar docs de fev/2026 antes de mandar a cliente | Xará | horas |
| 11 | Analytics de funil + página de status + canal de suporte com SLA de resposta | Xará | 1 dia |
| 12 | Stamp web emitir prova v2 híbrida (argumento PQC no caminho do cliente) | Xará | dias |
| 13 | Enforce dos limites do agent-signup; assinar guarantee proof ou parar de anunciar | Xará | 1 dia |
| 14 | Fila de aprovação do copiloto outbound + log de ações + suppression list | Xará | 3–5 dias |

### P2 — depois dos primeiros clientes
Negociação autônoma limitada (faixa pré-aprovada, piso no servidor), Stripe
de verdade ou sair do discurso, SPHINCS+ nativo, DPA enterprise, programa de
parceiros com as comissões já previstas (10/15/20%).

### Já resolvido nesta rodada (commits locais)
- `demo/run` exige `x-demo-run-token` (antes: qualquer um criava tenant,
  checkout e proof "paga" com o admin token do servidor).
- Checkout **fail-closed** sem provedor configurado
  (`PAYMENT_PROVIDER_NOT_CONFIGURED`); mock só com
  `PHOENIX_ZERO_ALLOW_MOCK_PAYMENTS=1` (nunca em produção).
- Quote de operação sem preço → 400 `UNKNOWN_OPERATION` (antes: 0, grátis).
- Negotiation ack: rate limit volta a 30 rpm (bug `Number('')=0`).
- Canonical/sitemap/robots/llms/ai-service/security.txt alinhados ao domínio
  real do deploy (`phoenix-zero-web.onrender.com`).
- Demo-request alerta o dono no Telegram (env
  `PHOENIX_ZERO_OWNER_TELEGRAM_CHAT_ID` + `TELEGRAM_BOT_TOKEN`).

## Agentes autônomos de venda/negociação — veredito

**Não estruturar enxame negociador agora.** Automatize o inbound
determinístico e use copiloto outbound com aprovação humana. Negociação
autônoma só depois de clientes pagantes, quando houver objeção e preço reais
para otimizar — antes disso o agente só otimiza desconto contra você.

Regra-mãe: **inbound, determinístico e reversível = autônomo. Outbound,
discricionário ou irreversível = aprovação do Defi.**

Automatizar já: descoberta (`ai-service.json`), signup prepaid, cotação só
via `/api/pricing/quote` (LLM nunca inventa preço), checkout→webhook→gate→
prova→notificação, qualificação inbound estruturada, alertas internos,
lembrete transacional de checkout abandonado (máx. 2, canal fornecido pelo
cliente), rascunho de tudo outbound em fila de aprovação.

Não autônomo agora: prospecção fria em nome do Defi, desconto/prazo fora da
tabela, contrato/SLA/DPA/RFP, claims regulatórios ("conforme FSC/BCB",
"à prova de quantum"), gasto, publicação, promessa de suporte.

Guardrails: desconto autônomo = **0%** (piso = tabela, no servidor, não no
prompt); teto financeiro do signup (US$ 50/tenant novo); fila única de
aprovação com texto e preço exatos + quote id, expira sem envio; log
append-only de toda ação; LGPD/anti-spam (base legal, minimização, origem
registrada, opt-out ≤48h, suppression list consultada antes de enviar, nada
de lista comprada/WhatsApp frio; UE = GDPR/ePrivacy, revisão específica);
agente se apresenta como agente, nunca como o Defi.

Arquitetura mínima: (A) inbound autônomo que já existe + vigia de sinais;
(B) copiloto outbound (pesquisa → rascunho com preço via quote → aprovação
→ envio verbatim → log). ~2–3 semanas até copiloto funcional; itens que
destravam receita (operação, vigia, preço reconciliado, oferta de entrada)
cabem em menos de uma semana.

## Apostas disruptivas (preço = hipótese)

### 1. Prontidão pós-quântica auditável (janela Coreia)
- **Alvo:** exchanges/fintechs médias BR/LatAm; CTO/CISO/compliance.
- **Oferta:** piloto de 2–3 semanas — inventário criptográfico de um fluxo,
  provas híbridas Ed25519+SPHINCS+ nesse fluxo, disclosure de 1 página +
  test vectors que o auditor verifica sozinho. Não é certificação nem
  garantia de listagem: é evidência de migração (FSC: avaliação de
  vulnerabilidade quântica em revisão de listagem a partir do 2º sem/2027).
- **Preço (hipótese):** piloto US$ 3k–8k por fluxo, depois PPE por prova.
- **Canal:** 20–30 abordagens nomeadas aprovadas pelo Defi, gancho factual
  FSC com fonte; comunidades de compliance cripto BR.
- **Experimento 2 semanas:** sucesso = ≥5 reuniões e ≥1 piloto pago/LOI;
  fracasso = <2 reuniões → pivotar sem insistir.

### 2. Proof-of-execution para marketplaces/plataformas de agentes (PPE)
- **Alvo:** plataformas de agentes, automações que cobram por tarefa.
- **Oferta:** a camada "pagou → executou → provou" embutível que o repo já
  implementa (signup, preço fixo, checkout prepaid, gate 402, prova).
- **Preço (hipótese):** unitário atual US$ 0,05–0,20/op, pacote prepaid
  mínimo US$ 20–50.
- **Canal:** descoberta por agentes, guia de integração de 15 min, exemplo
  executável, comunidades de devs de agentes.
- **Experimento 2 semanas:** sucesso = ≥3 integrações com checkout pago;
  fracasso = cadastros sem checkout → corrigir fricção antes de prospectar.

### 3. Cartório leve de mídia anti-deepfake
- **Alvo:** agências, produtoras, marcas com UGC/influenciadores.
- **Oferta:** stamp + watermark + verificação pública antes/depois de
  publicar; vende o momento da disputa, não a criptografia.
- **Preço (hipótese):** R$ 49–199/mês prepaid com franquia (exige Pix
  produção) ou pacote por campanha.
- **Canal:** demonstração pública verificável (adulteração falhando ao
  vivo), parceria com agências (referral 10% já previsto).
- **Experimento 2 semanas:** sucesso = ≥3 pagantes ou ≥10 trials com stamp
  real; fracasso = interesse sem pagamento → dor teórica, reposicionar.

Bônus: evidência digital com carimbo PQ para jurídico/perícia/family office,
R$ 500–2.500 por lote **(hipótese)**, 10 conversas, sucesso = 1 caso pago —
sem prometer valor jurídico garantido.

Rodar **1 e 3 (PPE) em paralelo**; mídia como teste rápido se Pix produção
sair. Corte em 2 semanas: reunião e dinheiro são o sinal; elogio não é.

## Kit de venda

### ICP de entrada
Exchange/fintech média ou plataforma de agentes com dor de prova/auditoria e
decisor técnico acessível. Não é enterprise de US$ 15k/mês no dia um.

### Pitch 30s
"Quando uma exchange ou plataforma de agentes precisa provar que uma
execução, um settlement ou um conteúdo é autêntico — inclusive daqui a dez
anos, no mundo pós-quântico — o phoenix-zero emite uma prova assinada
Ed25519+SPHINCS+ que qualquer auditor verifica sozinho, sem confiar na
gente. E cobra por execução, com gate: só executa depois de pago. A Coreia
do Sul acabou de colocar vulnerabilidade quântica como critério de listagem
a partir de 2027; quem tiver evidência pronta chega na frente."

### Pitch 2min
Problema (disputa/auditoria lenta, prova que depende da plataforma, risco
quântico virando critério com data) → solução (stamp/prova híbrida +
verificação pública + test vectors) → como cobra (PPE prepaid, Pix/crypto,
gate 402) → prova ao vivo (demo script abaixo) → oferta de piloto fechado
com escopo, prazo e preço → próximo passo (reunião técnica de 20 min).

### Demo script (passo a passo)
1. Abrir `/api/health` — mostrar checks honestos.
2. `POST /api/public/agent-signup` — criar tenant/API key ao vivo.
3. `POST /api/pricing/quote` com a key — preço determinístico da tabela.
4. `POST /api/checkout/create` (sandbox) → pagar → status `paid`.
5. Emitir stamp/prova e abrir `/verify/<proofId>` sem login.
6. Adulterar o arquivo e verificar de novo — **falha**, ao vivo.
7. Rodar `npm run test:vectors` — verificação independente das assinaturas
   SPHINCS+ sem confiar no phoenix-zero.
8. Fechar com a oferta de piloto e o próximo passo datado.

### Objeções
- "Vocês têm clientes?" → "Estamos abrindo os primeiros pilotos pagos com
  escopo fechado; por isso o preço de entrada. O que você pode verificar
  hoje, sem confiar em mim, são os test vectors e a prova ao vivo."
- "É certificado/conforme regulação?" → "Não afirmamos certificação. O
  disclosure diz exatamente o que já é PQC, o que falta e as datas."
- "Por que não espero a regulação?" → "Porque inventário e migração levam
  meses; a revisão de 2027 vai pedir evidência, não intenção."
- "US$ 15k/mês é caro." → "Esse é o tier enterprise. O piloto de entrada é
  fechado e menor; enterprise só depois de provar valor num fluxo."
- "E se vocês sumirem?" → "A prova verifica sem a gente: assinatura híbrida
  e vetores públicos. Você não fica refém da plataforma."

### Outreach (rascunho — Defi aprova antes de enviar, um a um)
PT: "Olá, [nome]. A FSC da Coreia do Sul anunciou em 28/12 que avaliação de
vulnerabilidade quântica vai pesar na revisão de listagem de exchanges a
partir do 2º semestre de 2027. Trabalho com provas verificáveis híbridas
Ed25519+SPHINCS+ (pós-quânticas) e test vectors que seu auditor confere
sozinho. Posso te mostrar em 20 minutos um piloto fechado num fluxo seu —
inventário, prova híbrida e disclosure de 1 página? Sem compromisso além da
conversa. Se não fizer sentido, me diz e não insisto."

EN: "Hi [name]. South Korea's FSC announced on Dec 28 that quantum
vulnerability assessment will weigh on exchange listing reviews from H2
2027. I build hybrid Ed25519+SPHINCS+ verifiable proofs with public test
vectors your auditor can check independently. Open to a 20-minute look at a
fixed-scope pilot on one of your flows — inventory, hybrid proof, one-page
disclosure? If it's not relevant, say the word and I won't follow up."

### Checklist de go-live comercial
- [ ] Push/PR liberado e branch na main
- [ ] Sovereign mode decidido; funil respondendo em produção
- [ ] Instância paga (se ainda free), health sem `degraded` — domínio Render aceito por ora (Defi, 2026-12-28)
- [x] Chaves no Render colocadas e testadas segundo o Defi (2026-12-28; dashboard não verificado pelo Xará)
- [ ] Pagamento real testado ponta a ponta (Pix produção ou crypto)
- [x] Oferta de entrada com preço e checkout implementada localmente (`/piloto-pqc`, US$ 4.900 via env) — publicação depende de deploy + provedor real
- [x] Termos + privacidade/LGPD rascunhados PT/EN e linkados (footer/checkout/signup) — pendente placeholders do Defi + revisão de advogado; LICENSE: decisão documentada em `docs/LICENSE_DECISION.md`, escolha do dono pendente
- [ ] Alerta de lead/signup chegando no Telegram do Defi
- [ ] Analytics de funil medindo landing → demo → checkout
- [ ] Claims das landings revisados (sem número sem fonte)


## Atualização 2026-12-28 (noite) — correções do Defi, jurídico e idioma

- **Chaves/Render:** o Defi corrigiu que as chaves já estão colocadas e
  testadas no Render e que usa o domínio do Render
  (`phoenix-zero-web.onrender.com`). Registro corrigido acima: não listar
  chaves/domínio como faltantes. O Xará não tem acesso ao dashboard do
  Render; o repo declara as variáveis com `sync: false`.
- **Jurídico mínimo:** rascunho honesto publicado localmente em `/termos` e
  `/privacidade` (aliases `/terms` e `/privacy`), PT-BR e EN, com aviso de
  rascunho e placeholders `[PREENCHER: ...]` (e-mail/CNPJ, reembolso, foro,
  retenção, provedores). Não é aconselhamento jurídico; revisão do
  Defi/advogado pendente. LICENSE não foi criada: opções e recomendação em
  `docs/LICENSE_DECISION.md`.
- **Idioma:** o site estava em inglês na home/layout e PT nas páginas novas.
  Agora o funil é bilíngue: PT-BR padrão, EN via `?lang=en` (cookie
  `pz_lang` persiste a escolha), `html lang` dinâmico, canonical/hreflang
  básicos. Escopo traduzido: home, `/pricing`, `/piloto-pqc`, `/demo`,
  `/verify`, termos/privacidade, navegação e footer dessas páginas.
  Fora do escopo (continuam como estão): páginas internas/admin, verticais
  legadas (`for-*`), FAQ e demais rotas das 43 `page.tsx`.
