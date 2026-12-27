/** Un bit por cada palabra de `all`, en su orden, en base64: qué palabras son del libro actual sin repetirlas. */
export function encodeMarks(all: Iterable<string>, marked: ReadonlySet<string>): string {
  const bytes: number[] = [];
  let i = 0;
  for (const word of all) {
    if (i % 8 === 0) bytes.push(0);
    if (marked.has(word)) bytes[bytes.length - 1]! |= 1 << (i % 8);
    i++;
  }
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function decodeMarks(marks: string, all: string[]): Set<string> {
  const binary = atob(marks);
  if (binary.length !== Math.ceil(all.length / 8)) throw new Error("Las marcas del libro no corresponden a la colección");
  return new Set(all.filter((_, i) => binary.charCodeAt(i >> 3) & (1 << (i % 8))));
}
