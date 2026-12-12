/**
 * Swiped card pages fill column by column (CSS grid column flow), so without
 * help a 2 × 2 page reads 1 3 / 2 4. Each card carries its place in that flow
 * for 2-column pages (phones) and 3-column pages (tablets); `.pages` in
 * layout.css uses it as `order`, and the page reads in rows. DOM and tab order
 * stay 1, 2, 3.
 */
export function pageOrder(i: number): string {
  const at = (cols: number) => {
    const per = cols * 2;
    const k = i % per;
    return Math.floor(i / per) * per + (k % cols) * 2 + Math.floor(k / cols);
  };
  return `--o2: ${at(2)}; --o3: ${at(3)}`;
}
