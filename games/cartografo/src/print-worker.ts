import { FogArt } from "./draw-fog.ts";
import { paintWorld } from "./draw-map.ts";
import { Fog } from "./fog.ts";
import type { PrintJob } from "./print.ts";
import { World } from "./world.ts";

self.onmessage = ({ data: { seed, kind, scale, fog } }: MessageEvent<PrintJob>) => {
  const canvas = paintWorld(new World(seed, kind), scale);
  if (fog !== undefined) {
    const c = canvas.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(new FogArt(Fog.fromText(fog), scale).canvas, 0, 0);
  }
  const image = canvas.transferToImageBitmap();
  self.postMessage(image, { transfer: [image] });
};
