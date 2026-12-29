# Decisão de licença do código — pendente do dono

> Documento de decisão, não é aconselhamento jurídico. Nenhum arquivo
> `LICENSE` foi criado: a escolha é do Defi (dono do projeto), idealmente
> com revisão de advogado. Sem LICENSE, vale o padrão do direito autoral:
> ninguém tem permissão de copiar/distribuir o código, mesmo com o
> repositório visível.

## Opções

| Opção | Efeito prático | Quando faz sentido |
|---|---|---|
| **Proprietária / sem licença aberta** (arquivo `LICENSE` curto reservando direitos, ou nenhum) | Clientes usam o serviço/piloto; código não pode ser reutilizado por terceiros | Modelo atual: vender piloto/serviço, não o código. Protege o ativo enquanto não há estratégia open source |
| **Apache-2.0** | Uso comercial livre, com concessão de patentes e obrigação de manter avisos | Se a estratégia virar adoção/ecossistema (SDK, verificador, test vectors) e receita em serviço hospedado |
| **MIT** | Uso livre quase sem condições, sem concessão de patentes | Máxima adoção de peças pequenas (ex.: verificador independente) |
| **AGPL-3.0** | Quem oferece o código como serviço em rede deve abrir as modificações | Forçar reciprocidade de concorrentes SaaS; pode afastar clientes enterprise |
| **Dual / open-core** | Núcleo aberto (verificador/vetores), plataforma proprietária | Combinar confiança pública com receita; exige separar repositórios/pastas com licenças distintas |

## Recomendação (para o dono decidir)

1. **Agora:** proprietária/sem licença aberta para a plataforma. O produto
   vendido é o piloto e o serviço; abrir o código não destrava o primeiro
   cliente e é irreversível para as versões publicadas.
2. **Considerar abrir só a peça de verificação** (test vectors + verificador
   independente) sob MIT/Apache-2.0 quando houver cliente/auditor pedindo —
   é a parte cuja abertura aumenta confiança sem entregar a plataforma.
3. Revisitar se surgir estratégia de ecossistema/parceiros.

## Pendências do dono

- [ ] Escolher a opção acima (ou outra) e autorizar a criação do `LICENSE`
- [ ] Confirmar titular do código (pessoa física/empresa) para o aviso de copyright
- [ ] Revisão de advogado junto com termos/privacidade
