// Piloto de Prontidão Pós-Quântica — oferta de entrada de preço fixo.
// O preço vive SÓ no servidor: PHOENIX_ZERO_PILOT_PQC_PRICE_USD (default
// US$ 4.900, dentro da faixa US$ 3k–8k aprovada pelo dono em 2026-12-28).
// O dono ajusta por env no dashboard, sem deploy de código. Nenhum valor
// vindo do cliente é aceito; desconto autônomo é 0% por construção.

export const PILOT_PQC_OPERATION = 'pqc_pilot';
export const PILOT_PQC_DEFAULT_PRICE_USD = 4900;

export function pilotPqcPriceUsd(): number {
  const raw = String(process.env.PHOENIX_ZERO_PILOT_PQC_PRICE_USD || '').trim();
  if (!raw) return PILOT_PQC_DEFAULT_PRICE_USD;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return PILOT_PQC_DEFAULT_PRICE_USD;
  // Clamp defensivo contra erro de digitação no dashboard.
  return Math.max(100, Math.min(100_000, Math.round(n)));
}

export function pilotPqcPriceCents(): number {
  return pilotPqcPriceUsd() * 100;
}

export function pilotPqcPriceLabel(): string {
  return `US$ ${pilotPqcPriceUsd().toLocaleString('en-US')}`;
}
