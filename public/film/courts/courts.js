// Les courts métrages de /budgetanimation : la liste des films et leur lecteur. Chargé par cette seule page.
(() => {
  'use strict';

  // ---------- LES FILMS : pour en ajouter un, une entrée de plus ici et son dossier dans public/film/courts/ ----------
  // liste : la liste HLS, avec ses morceaux à côté ; format : largeur / hauteur de l'image, sans les bandes noires du fichier
  const FILMS = [
    { titre: 'L\'Écho', accroche: 'Il jouait pour l\'écho. Un jour, l\'écho a commencé le premier.',
      liste: '/film/courts/echo/echo.m3u8', affiche: '/film/courts/echo/affiche.jpg', format: 16 / 9 },
    { titre: 'Là où vont les lanternes', accroche: 'Chaque étoile est une lanterne.',
      liste: '/film/courts/lanternes/lanternes.m3u8', affiche: '/film/courts/lanternes/affiche.jpg', format: 1920 / 800 },
  ];

  // ---------- le lecteur ----------
  // Cloudflare Pages refuse les fichiers de plus de 25 Mio : chaque film est servi en morceaux, avec une liste (HLS).
  // Safari et l'iPhone lisent cette liste tout seuls. Ailleurs, on va chercher les morceaux un par un et on les donne
  // à la vidéo (Media Source Extensions). Rien d'un film n'est téléchargé avant l'appel à lire().
  const AVANCE = 32, ARRIERE = 20; // secondes gardées devant et derrière le point de lecture
  const mse = !!window.MediaSource && MediaSource.isTypeSupported('video/mp4; codecs="avc1.640032, mp4a.40.2"');
  const attendre = (ms) => new Promise((r) => { setTimeout(r, ms); });

  // le profil de l'image (avc1.XXXXXX) est écrit dans l'en-tête du film
  function type(entete) {
    const o = new Uint8Array(entete);
    for (let i = 0; i < o.length - 8; i++) {
      if (o[i] === 97 && o[i + 1] === 118 && o[i + 2] === 99 && o[i + 3] === 67) { // « avcC »
        return `video/mp4; codecs="avc1.${[5, 6, 7].map((k) => o[i + k].toString(16).padStart(2, '0')).join('')}, mp4a.40.2"`;
      }
    }
    throw new Error('en-tête illisible');
  }

  // branche la liste sur la vidéo v ; panne() est appelée si le film n'arrive pas ; rend la fonction qui arrête tout
  function brancher(v, liste, panne) {
    const natif = !!v.canPlayType('application/vnd.apple.mpegurl') && (!mse || 'GestureEvent' in window); // GestureEvent : seulement Safari
    if (natif || !mse) { v.src = liste; return () => {}; }

    const ms = new MediaSource();
    const url = URL.createObjectURL(ms);
    const morceaux = [];
    let sb = null, cale = false, occupe = false, coupe = null, voulu = null, avance = AVANCE, mort = false;

    const operation = (faire) => new Promise((ok, non) => {
      const oublier = () => { sb.removeEventListener('updateend', fin); sb.removeEventListener('error', fin); };
      function fin(e) { oublier(); if (e.type === 'error') non(new Error('morceau illisible')); else ok(); }
      sb.addEventListener('updateend', fin); sb.addEventListener('error', fin);
      try { faire(); } catch (e) { oublier(); non(e); }
    });
    const oter = async (a, b) => { if (b - a > 0.01) await operation(() => sb.remove(a, b)); };
    const ajouter = async (donnees) => {
      for (let essai = 0; ; essai++) {
        try { await operation(() => sb.appendBuffer(donnees)); return; } catch (e) {
          // mémoire de la vidéo pleine (téléphone) : on garde moins d'avance et on libère le reste
          if (e.name !== 'QuotaExceededError' || essai > 3 || mort) throw e;
          avance = Math.max(8, avance / 2);
          await oter(0, Math.max(0, v.currentTime - 2));
          await oter(v.currentTime + avance, ms.duration);
        }
      }
    };
    const chercher = async (adresse, signal) => {
      for (let essai = 0; ; essai++) {
        try {
          const r = await fetch(adresse, { signal });
          if (!r.ok) throw new Error(`${r.status} ${adresse}`);
          return await r.arrayBuffer();
        } catch (e) {
          if (mort || e.name === 'AbortError' || essai >= 4) throw e;
          await attendre(400 * 2 ** essai);
          if (mort || (signal && signal.aborted)) throw new DOMException('coupé', 'AbortError');
        }
      }
    };
    const present = (m) => {
      const b = sb.buffered;
      for (let i = 0; i < b.length; i++) if (b.start(i) <= m.debut + 0.12 && b.end(i) >= m.fin - 0.12) return true;
      return false;
    };
    const suivant = () => {
      const t = v.currentTime;
      return morceaux.find((m) => m.fin > t + 0.01 && m.debut < t + avance && !present(m));
    };
    async function remplir() {
      if (occupe || !sb || mort) return;
      occupe = true;
      try {
        for (let m = suivant(); m && !mort; m = suivant()) {
          voulu = m; coupe = new AbortController();
          let d;
          try { d = await chercher(m.url, coupe.signal); } catch (e) { if (e.name === 'AbortError' && !mort) continue; throw e; }
          if (mort) return;
          await ajouter(d);
          if (mort) return;
          if (!cale) { // la première image du fichier n'est pas exactement à 0 : on recale tout le film dessus
            cale = true;
            const ecart = sb.buffered.length ? sb.buffered.start(0) - m.debut : 0;
            if (ecart > 0.005 && ecart < 1) { await oter(0, ms.duration); sb.timestampOffset = -ecart; await ajouter(d); }
            if (mort) return;
          }
          await oter(0, Math.max(0, v.currentTime - ARRIERE));
        }
        voulu = null;
        const dernier = morceaux[morceaux.length - 1];
        if (!mort && ms.readyState === 'open' && v.currentTime + avance >= dernier.debut && present(dernier)) ms.endOfStream();
      } catch (e) { if (!mort) { console.error('film :', e); panne(); } } finally { occupe = false; }
    }
    // avancer ou reculer : le morceau en route ne sert plus, on va chercher le bon tout de suite
    const saut = () => {
      const s = sb && !mort && suivant();
      if (occupe && s && voulu && s !== voulu && coupe) coupe.abort();
      remplir();
    };
    ms.addEventListener('sourceopen', async () => {
      if (mort) return;
      try {
        const base = new URL(liste, window.location.href);
        const texte = new TextDecoder().decode(await chercher(base));
        let t = 0, duree = 0;
        texte.split(/\r?\n/).forEach((l) => {
          const m = /^#EXTINF:([\d.]+)/.exec(l);
          if (m) duree = +m[1];
          else if (l && l[0] !== '#') { morceaux.push({ url: new URL(l, base), debut: t, fin: t + duree }); t += duree; }
        });
        const entete = await chercher(new URL(/#EXT-X-MAP:URI="([^"]+)"/.exec(texte)[1], base));
        if (mort) return;
        sb = ms.addSourceBuffer(type(entete));
        ms.duration = t;
        await ajouter(entete);
        remplir();
      } catch (e) { if (!mort) { console.error('film :', e); panne(); } }
    }, { once: true });
    const ecoutes = [['timeupdate', remplir], ['waiting', remplir], ['playing', remplir], ['seeking', saut]];
    ecoutes.forEach(([n, f]) => v.addEventListener(n, f));
    v.src = url;
    return () => {
      mort = true;
      if (coupe) coupe.abort();
      ecoutes.forEach(([n, f]) => v.removeEventListener(n, f));
      URL.revokeObjectURL(url);
    };
  }

  // plein écran : la vidéo seule ; sur téléphone, on tente de passer en paysage (Android ; l'iPhone le fait tout seul)
  function pleinEcran(v) {
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
    else if (v.webkitEnterFullscreen) { // iPhone : possible une fois le film ouvert
      if (v.readyState >= 1) v.webkitEnterFullscreen();
      else v.addEventListener('loadedmetadata', () => { try { v.webkitEnterFullscreen(); } catch { /* geste trop ancien */ } }, { once: true });
    }
  }
  function sortirPleinEcran(v) {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen();
  }
  document.addEventListener('fullscreenchange', () => {
    const o = window.screen && window.screen.orientation;
    if (!o) return;
    try {
      if (document.fullscreenElement) { const r = o.lock && o.lock('landscape'); if (r && r.catch) r.catch(() => {}); } else if (o.unlock) o.unlock();
    } catch { /* verrouillage non permis : tant pis */ }
  });

  window.Courts = { FILMS, brancher, pleinEcran, sortirPleinEcran };
})();
