/**
 * Everyday materials for the "does it conduct?" tester.
 * The resistances are rough, order-of-magnitude figures for a small piece
 * of each material. What matters for the lesson is the enormous gap between
 * the two groups, and that pencil lead sits in between.
 */
export interface Material {
  name: string;
  ohms: number;
  conducts: boolean;
  color: string;
}

export const MATERIALS: Record<string, Material> = {
  copper: { name: 'Copper wire', ohms: 0.02, conducts: true, color: '#c97b3d' },
  steel: { name: 'Steel paper clip', ohms: 0.1, conducts: true, color: '#9aa5b1' },
  foil: { name: 'Aluminum foil', ohms: 0.05, conducts: true, color: '#cfd6de' },
  coin: { name: 'Coin', ohms: 0.05, conducts: true, color: '#c9a227' },
  graphite: { name: 'Pencil lead', ohms: 15, conducts: true, color: '#3c3c3c' },
  plastic: { name: 'Plastic straw', ohms: 1e14, conducts: false, color: '#ef6f6c' },
  rubber: { name: 'Rubber band', ohms: 1e14, conducts: false, color: '#b98b5e' },
  glass: { name: 'Glass marble', ohms: 1e13, conducts: false, color: '#a8dadc' },
  wood: { name: 'Dry wooden stick', ohms: 1e11, conducts: false, color: '#d4a373' },
};
