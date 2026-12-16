// La dernière version d'Atreia Hub, lue sur GitHub (les releases de ce dépôt) : son numéro, sa taille, sa date et ses
// notes. Sans réponse de GitHub, la page garde son texte et son lien (« la dernière version », toujours bon).
(async () => {
  const REPO = 'drrakendu78/atreia-hub';
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return;
    const j = await r.json();
    const exe = (j.assets || []).find((a) => /setup\.exe$/i.test(a.name || ''));
    const v = String(j.tag_name || '').replace(/^v/i, '');
    const mo = exe ? (exe.size / 1048576).toFixed(1).replace('.', ',') + ' Mo' : '';
    const when = j.published_at ? new Date(j.published_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const txt = [v && `Version ${v}`, mo, when].filter(Boolean).join(' · ');
    if (txt) for (const e of document.querySelectorAll('[data-ver]')) e.textContent = txt;
    if (exe && /^https:\/\/github\.com\//.test(exe.browser_download_url)) for (const a of document.querySelectorAll('[data-dl]')) a.href = exe.browser_download_url;
    const box = document.querySelector('[data-notes]');
    const body = String(j.body || '').trim();
    if (box && body) {
      box.textContent = '';
      for (const line of body.split(/\n+/).slice(0, 12)) {
        const p = document.createElement('p');
        p.textContent = line.trim();
        if (p.textContent) box.appendChild(p);
      }
    }
  } catch {
    // (pas de réseau, ou GitHub qui limite : la page reste telle quelle)
  }
})();
