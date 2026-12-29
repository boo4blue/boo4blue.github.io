// Keeps your characters on this device. If the browser won't store anything the game still runs, it just forgets.
const KEY = 'godroom.v1';
export const store = { data: null,
  load() { try { this.data = JSON.parse(localStorage.getItem(KEY)); } catch { this.data = null; } this.data ??= { slots: [null, null, null], last: 0, options: { sound: true } }; return this.data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); return true; } catch { return false; } } };
