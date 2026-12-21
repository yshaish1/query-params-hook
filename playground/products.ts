export const swatches = { blue: "#2f5d9f", green: "#3e6b4f", clay: "#b9623f", sand: "#d9c9ae" };
export type Color = keyof typeof swatches;

type Row = [name: string, color: Color, price: number, stock: boolean];

// Newest first.
const rows: Row[] = [
  ["Speckled mug", "blue", 28, true],
  ["Ribbed planter", "clay", 42, true],
  ["Tall pour-over mug", "blue", 36, false],
  ["Matte espresso mug", "sand", 24, true],
  ["Hanging planter", "green", 48, true],
  ["Camping mug", "green", 22, true],
  ["Seedling pot", "clay", 14, false],
  ["Wide soup mug", "sand", 34, true],
  ["Footed planter", "blue", 56, true],
  ["Two-tone mug", "clay", 30, true],
  ["Cactus pot", "sand", 18, true],
  ["Stacking mug", "green", 26, false],
];

export const products = rows.map(([name, color, price, stock]) => ({ name, color, price, stock }));
