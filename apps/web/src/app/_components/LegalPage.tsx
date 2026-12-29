import Link from 'next/link';

import { TERMS_VERSION, withLang, type Lang } from '../../lib/i18n';
import { LanguageToggle, SiteFooter } from './SiteChrome';

// Rascunho jurídico mínimo — NÃO é aconselhamento jurídico.
// Placeholders [PREENCHER: ...] só o responsável (Defi) completa,
// com revisão de advogado antes de valer como documento final.

type Section = { title: string; body: string[] };

const DRAFT = {
  pt: 'RASCUNHO — pendente de revisão do responsável e de advogado. Não é aconselhamento jurídico. Itens marcados [PREENCHER: ...] só o responsável completa.',
  en: 'DRAFT — pending review by the owner and a lawyer. This is not legal advice. Items marked [TO FILL IN: ...] are completed by the owner only.'
};

const TERMS: Record<Lang, { title: string; intro: string; sections: Section[] }> = {
  pt: {
    title: 'Termos de Uso',
    intro: `Versão ${TERMS_VERSION}. Ao usar o Phoenix Zero ou contratar o Piloto de Prontidão Pós-Quântica, você concorda com estes termos.`,
    sections: [
      {
        title: '1. O que o serviço é — e o que não é',
        body: [
          'O Phoenix Zero emite e verifica provas criptográficas de execução e de proveniência de mídia (assinaturas Ed25519 e, no fluxo híbrido, SPHINCS+ pós-quântico), com verificação pública por URL/JSON e test vectors públicos.',
          'O Piloto de Prontidão Pós-Quântica é um serviço fechado de 2–3 semanas: inventário criptográfico de um fluxo, provas híbridas nesse fluxo, documento de disclosure de uma página e test vectors. Ele NÃO é certificação, auditoria regulatória, garantia de listagem em exchange, garantia de conformidade com qualquer regulador, nem substitui revisão jurídica ou de segurança do cliente.'
        ]
      },
      {
        title: '2. Preço, pagamento e reembolso do piloto',
        body: [
          'O preço do piloto é fixo e exibido na página da oferta antes da contratação (valor definido no servidor; desconto não é aplicado neste checkout). O pagamento é processado pelo provedor indicado no checkout (ex.: crypto/USD ou Pix, conforme disponibilidade na instância).',
          'O prazo de 2–3 semanas conta a partir do acesso ao fluxo escolhido e das informações necessárias do cliente. Atrasos de acesso prorrogam o prazo proporcionalmente.',
          'Reembolso: [PREENCHER: política de reembolso/cancelamento — ex.: reembolso integral antes do início, proporcional após o início, sem reembolso após a entrega]. Taxas de rede/provedor de pagamento podem não ser reembolsáveis.'
        ]
      },
      {
        title: '3. Responsabilidades do cliente',
        body: [
          'Fornecer informações verdadeiras, acesso legítimo ao fluxo analisado e um contato técnico. O cliente é responsável pela guarda das suas chaves e credenciais e pelo uso que fizer das provas emitidas.',
          'É proibido usar o serviço para fraude, personificação, violação de direitos de terceiros ou qualquer finalidade ilícita.'
        ]
      },
      {
        title: '4. Provas públicas',
        body: [
          'Provas marcadas como públicas são públicas: qualquer pessoa com o link pode verificá-las. Não inclua segredos, dados pessoais sensíveis ou conteúdo confidencial em campos que virem prova pública.'
        ]
      },
      {
        title: '5. Disponibilidade e limitação de responsabilidade',
        body: [
          'O serviço é fornecido "como está", sem garantia de disponibilidade ininterrupta, salvo SLA expresso em contrato separado.',
          'Na máxima extensão permitida pela lei aplicável, a responsabilidade total do Phoenix Zero por danos relacionados ao piloto fica limitada ao valor efetivamente pago pelo piloto. Não respondemos por danos indiretos, lucros cessantes ou decisões regulatórias/de listagem de terceiros. [PREENCHER: revisão desta cláusula por advogado.]'
        ]
      },
      {
        title: '6. Propriedade intelectual',
        body: [
          'Os entregáveis do piloto (inventário, disclosure e provas do fluxo do cliente) podem ser usados internamente pelo cliente e compartilhados com auditores/reguladores. A plataforma, o código e as marcas do Phoenix Zero permanecem do seu titular. A licença do código-fonte, quando aplicável, é a indicada no repositório. [PREENCHER: titular/razão social e CNPJ, se houver.]'
        ]
      },
      {
        title: '7. Lei aplicável e contato',
        body: [
          'Lei aplicável e foro: [PREENCHER: ex.: leis do Brasil, foro da comarca de ____].',
          'Contato: [PREENCHER: e-mail comercial]. Identificação do responsável: [PREENCHER: nome/razão social, CNPJ/CPF conforme o caso, endereço].'
        ]
      }
    ]
  },
  en: {
    title: 'Terms of Use',
    intro: `Version ${TERMS_VERSION}. By using Phoenix Zero or purchasing the Post-Quantum Readiness Pilot, you agree to these terms.`,
    sections: [
      {
        title: '1. What the service is — and is not',
        body: [
          'Phoenix Zero issues and verifies cryptographic proofs of execution and media provenance (Ed25519 signatures and, in the hybrid flow, post-quantum SPHINCS+), with public verification by URL/JSON and public test vectors.',
          'The Post-Quantum Readiness Pilot is a fixed-scope 2–3 week service: cryptographic inventory of one flow, hybrid proofs in that flow, a one-page disclosure document and test vectors. It is NOT a certification, a regulatory audit, a guarantee of exchange listing, a guarantee of compliance with any regulator, and does not replace the customer’s own legal or security review.'
        ]
      },
      {
        title: '2. Pilot price, payment and refunds',
        body: [
          'The pilot price is fixed and shown on the offer page before purchase (server-defined amount; no discount is applied in this checkout). Payment is processed by the provider shown at checkout (e.g. crypto/USD or Pix, depending on instance availability).',
          'The 2–3 week timeline starts once access to the chosen flow and the necessary customer information are provided. Access delays extend the timeline proportionally.',
          'Refunds: [TO FILL IN: refund/cancellation policy — e.g. full refund before start, pro-rata after start, no refund after delivery]. Network/payment-provider fees may be non-refundable.'
        ]
      },
      {
        title: '3. Customer responsibilities',
        body: [
          'Provide truthful information, lawful access to the analysed flow and a technical contact. The customer is responsible for safeguarding its keys and credentials and for how it uses issued proofs.',
          'Using the service for fraud, impersonation, infringement of third-party rights or any unlawful purpose is prohibited.'
        ]
      },
      {
        title: '4. Public proofs',
        body: [
          'Proofs marked public are public: anyone with the link can verify them. Do not include secrets, sensitive personal data or confidential content in fields that become public proofs.'
        ]
      },
      {
        title: '5. Availability and limitation of liability',
        body: [
          'The service is provided "as is", with no guarantee of uninterrupted availability, unless an SLA is expressly agreed in a separate contract.',
          'To the maximum extent permitted by applicable law, Phoenix Zero’s total liability for damages related to the pilot is limited to the amount actually paid for the pilot. We are not liable for indirect damages, lost profits, or third-party regulatory/listing decisions. [TO FILL IN: lawyer review of this clause.]'
        ]
      },
      {
        title: '6. Intellectual property',
        body: [
          'Pilot deliverables (inventory, disclosure and proofs of the customer’s flow) may be used internally by the customer and shared with auditors/regulators. The Phoenix Zero platform, code and trademarks remain with their owner. The source-code licence, where applicable, is the one stated in the repository. [TO FILL IN: owner/legal entity and tax ID, if any.]'
        ]
      },
      {
        title: '7. Governing law and contact',
        body: [
          'Governing law and venue: [TO FILL IN: e.g. laws of Brazil, courts of ____].',
          'Contact: [TO FILL IN: business e-mail]. Owner identification: [TO FILL IN: name/legal entity, tax ID as applicable, address].'
        ]
      }
    ]
  }
};

const PRIVACY: Record<Lang, { title: string; intro: string; sections: Section[] }> = {
  pt: {
    title: 'Política de Privacidade',
    intro: `Versão ${TERMS_VERSION}. Esta página explica, em linguagem direta, quais dados o Phoenix Zero coleta e para quê.`,
    sections: [
      {
        title: '1. Dados coletados',
        body: [
          'Checkout do piloto e pedidos de demo: nome, empresa e e-mail corporativo informados por você; país, volume mensal e mensagem apenas se você preencher.',
          'Cadastro de agente (API): nome, e-mail e dados de uso pretendido informados no cadastro.',
          'Dados técnicos e de segurança: logs de acesso, endereço IP, registros de pagamento (identificadores e status; dados de cartão/cripto ficam com o provedor de pagamento), e provas emitidas.',
          'Provas públicas são públicas por desenho: o conteúdo de uma prova pública pode ser visto e verificado por qualquer pessoa com o link.'
        ]
      },
      {
        title: '2. Para que usamos (base legal — LGPD)',
        body: [
          'Executar o contrato e o piloto contratado, processar pagamento, emitir e verificar provas e dar suporte (execução de contrato).',
          'Prevenir fraude e abuso, manter segurança e registros de auditoria (legítimo interesse e cumprimento de obrigação legal, quando aplicável).',
          'Responder a pedidos de demo/contato (procedimentos preliminares a contrato). Não vendemos dados pessoais.'
        ]
      },
      {
        title: '3. Compartilhamento',
        body: [
          'Com provedores necessários à operação: hospedagem, provedor de pagamento indicado no checkout e, quando configurado, serviço de alerta interno ao responsável. Cada provedor trata os dados conforme sua própria política. [PREENCHER: listar provedores efetivamente usados em produção.]'
        ]
      },
      {
        title: '4. Retenção e segurança',
        body: [
          'Mantemos os dados pelo tempo necessário ao contrato, às provas emitidas e a obrigações legais/contábeis. Provas públicas podem permanecer verificáveis por tempo indeterminado — não coloque dado pessoal desnecessário nelas. [PREENCHER: prazos de retenção por categoria.]',
          'Aplicamos controles como autenticação por token nas rotas administrativas, comparação em tempo constante e falha fechada sem configuração. Nenhum sistema é 100% seguro.'
        ]
      },
      {
        title: '5. Seus direitos (LGPD)',
        body: [
          'Você pode pedir confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação de dados desnecessários e informação sobre compartilhamento, nos termos da LGPD (Lei nº 13.709/2018). Alguns registros podem ser mantidos por obrigação legal ou para exercício de direitos.',
          'Para exercer direitos ou tirar dúvidas: [PREENCHER: e-mail de contato/encarregado (DPO), se houver]. Responsável pelo tratamento: [PREENCHER: nome/razão social e CNPJ/CPF conforme o caso].'
        ]
      },
      {
        title: '6. Cookies',
        body: [
          'Usamos cookies técnicos essenciais (ex.: preferência de idioma e identificador antifraude). Não usamos cookies de publicidade nesta instância. [PREENCHER: confirmar se analytics for ativado.]'
        ]
      }
    ]
  },
  en: {
    title: 'Privacy Policy',
    intro: `Version ${TERMS_VERSION}. This page explains, in plain language, what data Phoenix Zero collects and why.`,
    sections: [
      {
        title: '1. Data we collect',
        body: [
          'Pilot checkout and demo requests: name, company and business e-mail you provide; country, monthly volume and message only if you fill them in.',
          'Agent signup (API): name, e-mail and intended-use data provided at signup.',
          'Technical and security data: access logs, IP address, payment records (identifiers and status; card/crypto details stay with the payment provider), and issued proofs.',
          'Public proofs are public by design: the content of a public proof can be seen and verified by anyone with the link.'
        ]
      },
      {
        title: '2. Why we use it (legal basis — LGPD)',
        body: [
          'Perform the contract and the purchased pilot, process payment, issue and verify proofs and provide support (contract performance).',
          'Prevent fraud and abuse, maintain security and audit records (legitimate interest and legal obligations, where applicable).',
          'Respond to demo/contact requests (pre-contractual steps). We do not sell personal data.'
        ]
      },
      {
        title: '3. Sharing',
        body: [
          'With providers necessary to operate: hosting, the payment provider shown at checkout and, when configured, an internal owner-alert service. Each provider processes data under its own policy. [TO FILL IN: list providers actually used in production.]'
        ]
      },
      {
        title: '4. Retention and security',
        body: [
          'We keep data for as long as needed for the contract, issued proofs and legal/accounting obligations. Public proofs may remain verifiable indefinitely — do not put unnecessary personal data in them. [TO FILL IN: retention periods by category.]',
          'We apply controls such as token authentication on admin routes, constant-time comparison and fail-closed behaviour without configuration. No system is 100% secure.'
        ]
      },
      {
        title: '5. Your rights (LGPD)',
        body: [
          'You may request confirmation of processing, access, correction, anonymisation, portability, deletion of unnecessary data and information about sharing, under Brazil’s LGPD (Law No. 13,709/2018). Some records may be kept due to legal obligations or to exercise rights.',
          'To exercise rights or ask questions: [TO FILL IN: contact/DPO e-mail, if any]. Data controller: [TO FILL IN: name/legal entity and tax ID as applicable].'
        ]
      },
      {
        title: '6. Cookies',
        body: [
          'We use essential technical cookies (e.g. language preference and an anti-fraud identifier). We do not use advertising cookies on this instance. [TO FILL IN: confirm if analytics is enabled.]'
        ]
      }
    ]
  }
};

export default function LegalPage({ kind, lang }: { kind: 'terms' | 'privacy'; lang: Lang }) {
  const doc = (kind === 'terms' ? TERMS : PRIVACY)[lang];
  const path = kind === 'terms' ? (lang === 'en' ? '/terms' : '/termos') : lang === 'en' ? '/privacy' : '/privacidade';
  const other =
    kind === 'terms'
      ? { href: withLang(lang === 'en' ? '/privacy' : '/privacidade', lang), label: lang === 'en' ? 'Privacy Policy' : 'Política de Privacidade' }
      : { href: withLang(lang === 'en' ? '/terms' : '/termos', lang), label: lang === 'en' ? 'Terms of Use' : 'Termos de Uso' };
  return (
    <main className="pz-shell pz-shell--mono pz-shell--scroll">
      <div className="pz-grid" />
      <div className="pz-glow" />
      <div className="pz-container">
        <section className="pz-card-flat" style={{ maxWidth: 860, width: '100%', margin: '14px auto 0 auto', display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ opacity: 0.75, fontSize: 13, letterSpacing: 0.4 }}>PHOENIX ZERO</div>
            <LanguageToggle lang={lang} path={path} />
          </div>
          <h1 style={{ margin: 0, fontSize: 'clamp(24px, 3.4vw, 36px)' }}>{doc.title}</h1>
          <p style={{ margin: 0, padding: 12, borderRadius: 12, border: '1px solid rgba(245,158,11,0.5)', background: 'rgba(245,158,11,0.10)', lineHeight: 1.6 }}>
            {DRAFT[lang]}
          </p>
          <p style={{ margin: 0, lineHeight: 1.65, color: 'rgba(255,255,255,0.82)' }}>{doc.intro}</p>
          {doc.sections.map((s) => (
            <section key={s.title} style={{ display: 'grid', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>{s.title}</h2>
              {s.body.map((p, i) => (
                <p key={i} style={{ margin: 0, lineHeight: 1.65, color: 'rgba(255,255,255,0.82)' }}>
                  {p}
                </p>
              ))}
            </section>
          ))}
          <p style={{ margin: 0 }}>
            <Link href={other.href}>{other.label} →</Link>
          </p>
          <SiteFooter lang={lang} />
        </section>
      </div>
    </main>
  );
}
