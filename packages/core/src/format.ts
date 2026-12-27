import Decimal from "break_infinity.js";
import type { DecimalSource } from "break_infinity.js";

const SUFFIXES = ["", "K", "M", "B", "T"];

/** 1200 -> "1,2 K". Redondea hacia abajo: nunca muestra más de lo que hay. */
export function formatNumber(value: DecimalSource): string {
  const n = new Decimal(value);
  if (n.lt(1000)) return String(Math.floor(n.toNumber() + 1e-9));
  const group = Math.floor(n.exponent / 3);
  const suffix = SUFFIXES[group];
  const scaled = suffix ? n.mantissa * 10 ** (n.exponent - group * 3) : n.mantissa;
  const text = (Math.floor(scaled * 10 + 1e-9) / 10).toString().replace(".", ",");
  return suffix ? `${text} ${suffix}` : `${text}e${n.exponent}`;
}
