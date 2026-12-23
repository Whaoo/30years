// GET /api/musique?id=<numéro Deezer> → { titre, artiste, pochette, extrait } : l'extrait officiel de 30 secondes.
// L'adresse de l'extrait expire au bout de 15 minutes : le navigateur la redemande au moment d'appuyer sur lecture.
export async function musique(url) {
    const id = url.searchParams.get('id') || '';
    const rep = (corps, status, cache) => new Response(JSON.stringify(corps), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });
    if (!/^\d{1,12}$/.test(id)) return rep({ erreur: 'Morceau inconnu.' }, 400, 'no-store');
    try {
        const r = await fetch(`https://api.deezer.com/track/${id}`);
        const t = await r.json();
        if (!r.ok || t.error) return rep({ erreur: 'Morceau introuvable.' }, 404, 'no-store');
        return rep({ titre: t.title, artiste: t.artist?.name || '', pochette: t.album?.cover_medium || '', extrait: t.preview || '' }, 200, 'public, max-age=300');
    } catch {
        return rep({ erreur: 'Deezer ne répond pas.' }, 502, 'no-store');
    }
}
