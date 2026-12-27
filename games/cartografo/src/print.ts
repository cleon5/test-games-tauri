import type { KindId } from "./world.ts";

export interface PrintJob {
  seed: number;
  kind: KindId;
  scale: number;
  /** La niebla guardada, si el mapa va con ella. */
  fog?: string;
}

/**
 * Pinta un mundo en un hilo que se cierra al acabar. Tarda casi medio segundo, y así ni congela el juego
 * ni deja en memoria los lienzos de trabajo.
 */
export function printWorld(job: PrintJob): Promise<ImageBitmap> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./print-worker.ts", import.meta.url), { type: "module" });
    const end = (finish: () => void) => {
      worker.terminate();
      finish();
    };
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => end(() => resolve(data));
    worker.onerror = (e) => end(() => reject(new Error(`No se pudo pintar el mapa: ${e.message}`)));
    worker.postMessage(job);
  });
}
