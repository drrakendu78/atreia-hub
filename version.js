// La version proposée au téléchargement, lue sur GitHub (la dernière release de ce dépôt) : son numéro, sa taille et ses
// nouveautés. Les boutons mènent toujours à …/releases/latest/download/AtreiaHub-setup.exe, donc à la dernière version,
// même sans ce script. Sans réponse de GitHub (pas de réseau, limite de 60 lectures par heure), la page garde son texte
// neutre : « dernière version » et le lien vers la liste des versions.
// Les notes de la release : 1re ligne = le titre, puis une ligne par nouveauté, « Étiquette : texte ». Tout est écrit
// en texte (jamais en HTML) et borné.
(() => {
  const API = 'https://api.github.com/repos/drrakendu78/atreia-hub/releases/latest';
  const EXE = 'AtreiaHub-setup.exe';
  /** Typographie française : espace insécable avant « : ; ! ? », après « « », et entre un mot et un nombre. */
  const fr = (t) => t.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ (\d+)(?=[\s,.;:!?)]|$)/g, '\u00a0$1');
  const maj = (t) => t.charAt(0).toLocaleUpperCase('fr') + t.slice(1);
  fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j) return;
      const v = String(j.tag_name || '').replace(/^v/, '');
      if (!/^\d{1,4}\.\d{1,4}\.\d{1,6}$/.test(v)) return;
      const exe = (j.assets || []).find((a) => a && a.name === EXE && Number.isFinite(a.size) && a.size > 0);
      const taille = exe ? (exe.size / 1048576).toFixed(1).replace('.', ',') + '\u00a0Mo · ' : '';
      for (const e of document.querySelectorAll('[data-ver]')) e.textContent = taille + 'version ' + v;

      const titre = document.getElementById('nouveautes-titre');
      const tete = document.querySelector('[data-notes]');
      const lignes = String(j.body || '').replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => l.slice(0, 1500));
      if (!titre || !tete || !lignes.length) return;
      titre.textContent = 'Nouveautés de la ' + v;
      tete.textContent = fr(lignes[0]);
      let dl = null;
      let apres = tete;
      for (const l of lignes.slice(1)) {
        const m = /^([^:,.;!?]{1,28}?)[ \u00a0]: (.+)$/.exec(l);
        if (m) {
          if (!dl) { dl = document.createElement('dl'); apres.after(dl); apres = dl; }
          const dt = document.createElement('dt');
          const dd = document.createElement('dd');
          dt.textContent = m[1].trim();
          dd.textContent = fr(maj(m[2].trim()));
          dl.append(dt, dd);
        } else {
          const p = document.createElement('p');
          p.className = 'notes-p';
          p.textContent = fr(l);
          apres.after(p);
          apres = p;
          dl = null;
        }
      }
    })
    .catch(() => {});
})();
