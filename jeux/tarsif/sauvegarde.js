/* les étoiles gagnées dans la version d'essai, quand le jeu s'appelait Dezz */ try {
  Object.keys(localStorage)
    .filter((k) => /^dezz[:-]/.test(k))
    .forEach((k) => {
      const n = k.replace("dezz", "tarsif");
      if (localStorage.getItem(n) == null)
        localStorage.setItem(n, localStorage.getItem(k));
    });
} catch (e) {}
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};
