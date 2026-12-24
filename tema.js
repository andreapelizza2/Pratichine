// Tema scelto su questo dispositivo. Sta a parte e si carica per primo, così la pagina non lampeggia.
self.pratichineTema = v => {
  const r = document.documentElement;
  try { if (v !== undefined) v ? localStorage.setItem('pr-tema', v) : localStorage.removeItem('pr-tema'); else v = localStorage.getItem('pr-tema'); } catch { /* memoria non disponibile */ }
  if (v === 'light' || v === 'dark') r.dataset.theme = v; else delete r.dataset.theme;
  return r.dataset.theme || '';
};
self.pratichineTema();
