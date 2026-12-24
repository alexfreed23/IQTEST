/* Збереження результатів лише на цьому пристрої (localStorage). Нічого не надсилається в інтернет. */
(function (root) {
  const U = root.LAB_LANG.ui;
  const KEY = 'lab-results-v1';

  function read() {
    try {
      const v = JSON.parse(root.localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  function write(list) {
    root.localStorage.setItem(KEY, JSON.stringify(list));
  }

  const LabStore = {
    KEY,
    all() {
      return read().sort((a, b) => (a.date < b.date ? 1 : -1));
    },
    /** rec: {test, value, label, level, details}; lang — мова підпису (label), щоб показати його іншою мовою */
    add(rec) {
      const list = read();
      const item = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: new Date().toISOString(), lang: U.lang }, rec);
      list.push(item);
      write(list.slice(-500));
      return item;
    },
    remove(id) {
      write(read().filter((r) => r.id !== id));
    },
    clear() {
      root.localStorage.removeItem(KEY);
      root.localStorage.removeItem('iqlab-history');
    },
    exportJson() {
      return JSON.stringify({ app: U.store.app, version: 1, exported: new Date().toISOString(), results: read() }, null, 2);
    },
    /** повертає кількість доданих записів */
    importJson(text) {
      const data = JSON.parse(text);
      const incoming = Array.isArray(data) ? data : data.results;
      if (!Array.isArray(incoming)) throw new Error(U.store.empty);
      const list = read();
      const ids = new Set(list.map((r) => r.id));
      let n = 0;
      for (const r of incoming) {
        if (r && r.test && r.date && !ids.has(r.id)) {
          list.push(r);
          n++;
        }
      }
      write(list);
      return n;
    },
  };

  root.LabStore = LabStore;
})(typeof window !== 'undefined' ? window : globalThis);
