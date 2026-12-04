/** Stand-in for @tauri-apps/api/event in `npm run dev:mock`. */
const handlers = new Set<() => void>();

// Only quote updates are simulated; other events (navigate) never fire here.
export async function listen<T>(event: string, handler: (e?: { payload: T }) => void) {
  if (event !== "market-changed") return () => {};
  const h = () => handler();
  handlers.add(h);
  return () => void handlers.delete(h);
}

/** Simulates the core announcing new data. */
export const notify = () => handlers.forEach((h) => h());

setInterval(notify, 5000);
