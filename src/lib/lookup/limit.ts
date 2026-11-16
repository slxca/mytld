/** Tiny FIFO semaphore — bounds concurrency per upstream without blocking the event loop. */
export class Semaphore {
  private active = 0;
  private queue: (() => void)[] = [];
  constructor(private readonly max: number) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.max) await new Promise<void>((r) => this.queue.push(r));
    this.active++;
    try {
      return await fn();
    } finally {
      this.active--;
      this.queue.shift()?.();
    }
  }
}

/** Lazily creates one semaphore per key (e.g. per RDAP/WHOIS host). */
export function keyedSemaphore(max: number) {
  const map = new Map<string, Semaphore>();
  return (key: string) => {
    let s = map.get(key);
    if (!s) map.set(key, (s = new Semaphore(max)));
    return s;
  };
}
