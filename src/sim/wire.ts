/**
 * The resistance of a length of wire.
 *
 * Longer wire: more resistance. Thicker wire: less. And the metal matters.
 * The figures per metre are real ones, rounded so the lesson's numbers stay tidy
 * (copper is really about 0.017, iron about 0.10, nichrome about 1.1).
 */

export interface WireMetal {
  name: string;
  /** Resistance in ohms of a piece 1 m long and 1 mm² in cross-section. */
  ohmsPerMetre: number;
  color: string;
}

export const WIRE_METALS: Record<string, WireMetal> = {
  copper: { name: 'Copper', ohmsPerMetre: 0.02, color: '#c97b3d' },
  iron: { name: 'Iron', ohmsPerMetre: 0.1, color: '#8d99ae' },
  nichrome: { name: 'Nichrome', ohmsPerMetre: 1, color: '#b7a99a' },
};

/** Cross-section of each thickness, in mm². Each step doubles the one before. */
export const WIRE_THICKNESS: Record<string, { name: string; area: number }> = {
  thin: { name: 'Thin', area: 0.1 },
  medium: { name: 'Medium', area: 0.2 },
  thick: { name: 'Thick', area: 0.4 },
};

export interface WireSpec {
  /** Length in metres. */
  length: number;
  thickness: string;
  metal: string;
}

export function wireOhms(wire: WireSpec): number {
  const metal = WIRE_METALS[wire.metal];
  const thickness = WIRE_THICKNESS[wire.thickness];
  if (!metal) throw new Error(`Unknown metal "${wire.metal}".`);
  if (!thickness) throw new Error(`Unknown thickness "${wire.thickness}".`);
  return Number(((metal.ohmsPerMetre * wire.length) / thickness.area).toPrecision(6));
}

/** "0.05 Ω", "2.5 Ω", "40 Ω": small values keep two decimals so they do not all read as zero. */
export function formatWireOhms(ohms: number): string {
  if (ohms < 1) return `${ohms.toFixed(2)} Ω`;
  return `${String(Number(ohms.toFixed(1)))} Ω`;
}
