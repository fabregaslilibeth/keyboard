/** How far apart a keyboard's layers are, 0 to 1. Changing it redraws the scene without re-rendering React. */
export function createApart() {
  const listeners = new Set<() => void>();
  const apart = {
    current: 0,
    set(value: number) {
      if (value === apart.current) return;
      apart.current = value;
      listeners.forEach((redraw) => redraw());
    },
    subscribe(redraw: () => void) {
      listeners.add(redraw);
      return () => { listeners.delete(redraw); };
    },
  };
  return apart;
}
export type Apart = ReturnType<typeof createApart>;
