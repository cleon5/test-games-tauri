import type { View } from "./layout.ts";
import type { Line } from "./line.ts";
import type { World } from "./world.ts";

/** Los plátanos se explican cuando ya sabe rellenar frases, y no antes de un minuto. */
const FRUIT_AT = 60;
/** Si no hace caso, la lora no insiste. */
const PATIENCE = 25;

/** Lo que la lora enseña a quien empieza su primera partida: la frase y, luego, los plátanos. */
export class Lesson {
  private readonly world: World;
  private readonly line: Line;
  /** Lo que falta por aprender; `null` si ya nada. */
  private topic: "phrase" | "fruit" | null;
  private clock = 0;
  private told = 0;

  constructor(world: World, line: Line, isNew: boolean) {
    this.world = world;
    this.line = line;
    this.topic = isNew ? "phrase" : null;
  }

  /** `asked`: la lora ya ha venido con un encargo, y eso es lo que tiene que decir. */
  step(dt: number, view: View, asked = false): void {
    if (this.topic === null || view.ducked) return;
    this.clock += dt;
    if (asked) {
      this.topic = null;
      if (this.world.parrot) this.world.parrot.say = "";
      return;
    }
    if (this.topic === "phrase") return this.tell(view, this.next());
    if (this.clock < FRUIT_AT || this.world.parrot?.state === "goes") return;
    this.tell(view, "Lánzales un plátano del racimo");
    if (view.awake && (this.told += dt) > PATIENCE) this.finish("Otro día será.");
  }

  /** Ya oyó su primera frase. */
  heard(): void {
    if (this.topic !== "phrase") return;
    this.topic = "fruit";
    this.world.dismissParrot("¡Eso es! Con la tinta, contrata más", 5);
  }

  /** Un mono se comió un plátano: eso ya lo sabe. */
  ate(): void {
    if (this.topic === "fruit") this.finish("¡Ñam! Así teclean el triple");
  }

  private finish(say: string): void {
    this.topic = null;
    this.world.dismissParrot(say, 3);
  }

  private next(): string {
    const { line } = this;
    if (line.ready) return "Ahora toca la campanilla";
    if (line.phase === "read") return "¡Chsss!";
    return line.hung.some(Boolean) ? "Ahora otra con pinza" : "Caza una palabra con pinza";
  }

  private tell(view: View, say: string): void {
    if (!this.world.parrot) this.world.callParrot(view);
    if (this.world.parrot) this.world.parrot.say = say;
  }
}
