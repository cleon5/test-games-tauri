import { CELLS, COLS, eachCell } from "./grid.ts";

/** La niebla: qué casillas del mundo se han visto ya. */
export class Fog {
  readonly seen = new Uint8Array(CELLS);
  count = 0;

  get share(): number {
    return this.count / CELLS;
  }

  /** Aclara un círculo y devuelve las casillas nuevas. */
  clear(x: number, y: number, radius: number): number[] {
    const fresh: number[] = [];
    eachCell(x, y, radius, (cell) => {
      if (this.seen[cell]) return;
      this.seen[cell] = 1;
      fresh.push(cell);
    });
    this.count += fresh.length;
    return fresh;
  }

  /** Aclara estas casillas y devuelve las nuevas, en el mismo orden. Pueden venir repetidas. */
  reveal(cells: readonly number[]): number[] {
    const fresh = cells.filter((cell) => !this.seen[cell] && (this.seen[cell] = 1));
    this.count += fresh.length;
    return fresh;
  }

  /** Aclara los huecos sueltos de `size` casillas o menos: nadie manda un barco a por una nube perdida. */
  clearPockets(size: number): number[] {
    const visited = new Uint8Array(CELLS), out: number[] = [];
    for (let start = 0; start < CELLS; start++) {
      if (this.seen[start] || visited[start]) continue;
      const pocket = [start];
      visited[start] = 1;
      for (let i = 0; i < pocket.length; i++) {
        const cell = pocket[i]!, column = cell % COLS;
        for (const next of [cell - column + ((column + 1) % COLS), cell - column + ((column + COLS - 1) % COLS), cell - COLS, cell + COLS]) {
          if (next < 0 || next >= CELLS || visited[next] || this.seen[next]) continue;
          visited[next] = 1;
          pocket.push(next);
        }
      }
      if (pocket.length <= size) out.push(...pocket);
    }
    return this.reveal(out);
  }

  toText(): string {
    const bytes = new Uint8Array(Math.ceil(CELLS / 8));
    for (let i = 0; i < CELLS; i++) if (this.seen[i]) bytes[i >> 3]! |= 1 << (i & 7);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  static fromText(text: string): Fog {
    const binary = atob(text);
    if (binary.length !== Math.ceil(CELLS / 8)) throw new Error("La niebla guardada no mide lo que este mundo");
    const fog = new Fog();
    for (let i = 0; i < CELLS; i++) {
      if (!(binary.charCodeAt(i >> 3) & (1 << (i & 7)))) continue;
      fog.seen[i] = 1;
      fog.count++;
    }
    return fog;
  }
}
