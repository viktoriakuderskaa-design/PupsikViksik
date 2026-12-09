// Monthly netto from brutto for Polish contracts, 2026 rules (approximate, one source of income).
// Self-contained on purpose: index.ts injects netto.toString() into the cabinet page.
// - ZUS employee: emerytalna 9.76%, rentowa 1.5%, chorobowa 2.45% (UoP obligatory; on zlecenie voluntary, counted).
// - Health 9% of (brutto - ZUS). PIT 12% up to 120k/yr, 32% above, minus 3,600/yr reduction (PIT-2).
// - KUP: UoP 250/month; zlecenie 20% of (brutto - ZUS).
// - Under 26: ulga dla młodych, no PIT on revenue up to 85,528/yr (UoP and zlecenie).
// - Student under 26 on zlecenie: no ZUS and no health contribution either, so netto = brutto under the limit.
// - B2B: ryczałt 12% + flat monthly ZUS and health estimate (1,900).
export function netto(brutto: number, contract: 'uop' | 'zlecenie' | 'b2b', under26: boolean, student: boolean) {
  const r = (x: number) => Math.round(x * 100) / 100;
  if (contract === 'b2b') {
    const tax = r(brutto * 0.12);
    return { netto: r(brutto - tax - 1900), zus: 1900, health: 0, pit: tax };
  }
  const studentFree = contract === 'zlecenie' && student && under26;
  const zus = studentFree ? 0 : r(brutto * (0.0976 + 0.015 + 0.0245));
  const health = studentFree ? 0 : r((brutto - zus) * 0.09);
  const kup = contract === 'uop' ? 250 : (brutto - zus) * 0.2;
  const yearBrutto = brutto * 12;
  const exemptShare = under26 ? Math.min(1, 85528 / yearBrutto) : 0;
  const taxable = Math.max(0, (brutto - zus - kup) * 12 * (1 - exemptShare));
  const yearTax = taxable <= 0 ? 0 : taxable <= 120000 ? Math.max(0, taxable * 0.12 - 3600) : 10800 + (taxable - 120000) * 0.32;
  const pit = r(yearTax / 12);
  return { netto: r(brutto - zus - health - pit), zus, health, pit };
}
