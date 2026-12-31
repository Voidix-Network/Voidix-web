const holdMs = 2600;
const randomLetter = () => String.fromCharCode(97 + Math.floor(Math.random() * 26));
const phaseDuration = (length: number) => Math.min(350, length * 25);

export function scrambleFrame(from: string, to: string, elapsed: number) {
  const length = Math.max(from.length, to.length);
  const phaseMs = phaseDuration(length);
  if (elapsed >= phaseMs * 2) return to;
  const reveal = elapsed >= phaseMs;
  const progress = (elapsed % phaseMs) / phaseMs;
  const cursor = Math.floor(length * (1 - (1 - progress) ** 3));
  const count = reveal ? Math.max(0, to.length - cursor) : cursor;
  const noise = Array.from({ length: count }, randomLetter).join('');
  return reveal ? to.slice(0, cursor) + noise : noise + from.slice(cursor);
}

export function cyclePhrases(output: HTMLElement, phrases: string[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let timer: number;
  let frame: number;
  let visible = false;

  function advance() {
    const next = (index + 1) % phrases.length;
    const from = phrases[index];
    const to = phrases[next];
    const duration = 2 * phaseDuration(Math.max(from.length, to.length));
    const start = performance.now();
    output.toggleAttribute('data-scrambling', true);
    function draw(now: number) {
      const elapsed = Math.max(0, now - start);
      output.textContent = scrambleFrame(from, to, elapsed);
      if (elapsed >= duration) {
        index = next;
        output.removeAttribute('data-scrambling');
        timer = window.setTimeout(advance, holdMs);
      } else frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function sync() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    output.removeAttribute('data-scrambling');
    if (reduced.matches) index = 0;
    output.textContent = phrases[index];
    if (visible && !document.hidden && !reduced.matches) timer = window.setTimeout(advance, holdMs);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(output);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
}
