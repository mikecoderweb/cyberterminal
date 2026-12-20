// Anonim voronka: har qadam shu brauzerdan umrida bir marta yuboriladi. Shaxsiy ma'lumot yuborilmaydi.
export type Step = 'visit' | 'command' | 'task';

const VISITOR = 'ct-visitor'; // presence.ts bilan bir xil tasodifiy belgi

export function track(step: Step) {
  try {
    const flag = `ct-fn-${step}`;
    if (localStorage.getItem(flag)) return;
    let id = localStorage.getItem(VISITOR);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem(VISITOR, id);
    }
    localStorage.setItem(flag, '1');
    void fetch('/api/funnel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, step }), keepalive: true }).catch(() => localStorage.removeItem(flag));
  } catch {
    // Saqlash yopiq bo'lsa sanalmaydi: sayt baribir ishlaydi
  }
}
