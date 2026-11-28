// Price and cost-per-wear text. Prices are stored in dollars on a piece's tags.

/** "$40" or "$39.99" */
export function money(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

/** What each wear has cost so far, or null if the piece has no price or hasn't been worn. */
export function costPerWear(price: number | undefined, worn: number): number | null {
  return price != null && worn > 0 ? price / worn : null;
}

/** "$2.00/wear", or null when there's nothing to show. */
export function costPerWearText(price: number | undefined, worn: number): string | null {
  const cpw = costPerWear(price, worn);
  return cpw == null ? null : `${money(Math.round(cpw * 100) / 100)}/wear`;
}
