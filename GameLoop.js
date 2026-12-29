export class GameLoop {
  #frame = 0;
  #running = false;
  #update;

  constructor(update) {
    this.#update = update;
  }

  start() {
    if (this.#running) return;
    this.#running = true;
    const tick = (time) => {
      if (!this.#running) return;
      this.#update(time);
      this.#frame = requestAnimationFrame(tick);
    };
    this.#frame = requestAnimationFrame(tick);
  }

  stop() {
    this.#running = false;
    cancelAnimationFrame(this.#frame);
  }
}
