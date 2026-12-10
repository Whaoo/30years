import { useEffect, useRef, useState } from 'react';
import { classement, moi } from '../utils/leaderboard';
import { formatScore } from '../games';
import { recapVu } from '../utils/recap';

// « Le point du jour » : une animation qui récapitule le classement de décembre, montrée une fois par jour (et par navigateur)
// au premier lancement d'un jeu de porte (demande du commanditaire, 10/12 : motiver les joueurs).
// Le podium du général (GET /api/quete), ta place et l'écart avec la place du dessus, puis le champion de chaque porte ouverte
// (classement « Officiel » de chaque jeu : le meilleur des N premiers essais), la porte du jour en tête.
// Données chargées à l'ouverture ; si l'API ne répond pas en 2,5 s ou si personne n'est encore classé, rien ne s'affiche.
// Fermer : « C'est parti ! », Échap ou un clic à côté ; le jeu attend derrière (son écran d'accueil, aucun essai consommé).
// Vu une fois par jour : `recapDu` / `recapVu` (src/utils/recap.js).
const rangTxt = (r) => (r === 1 ? '1er' : `${r}e`);
const pts = (n) => `${Math.round(n).toLocaleString('fr-FR')} pts`;

// un nombre qui monte de 0 à sa valeur (requestAnimationFrame, une seule fois)
function Compte({ to, delay = 0, dur = 900 }) {
    const [v, setV] = useState(0);
    useEffect(() => {
        let raf = 0;
        const t0 = performance.now() + delay;
        const tick = (t) => {
            const u = Math.min(1, Math.max(0, (t - t0) / dur));
            setV(to * (1 - (1 - u) ** 3));
            if (u < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [to, delay, dur]);
    return <>{pts(v)}</>;
}

async function charger(doors) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    try {
        const [q, ...boards] = await Promise.all([
            fetch('/api/quete', { cache: 'no-store', signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)),
            ...doors.map((g) => classement(g.id, 'officiel').catch(() => null)),
        ]);
        if (!q || !Array.isArray(q.joueurs) || !q.joueurs.length) return null;
        const joueurs = q.joueurs.map((j, i) => {
            const k = q.joueurs.findIndex((x) => x.points === j.points && x.eclats === j.eclats);
            return { ...j, rang: (k < 0 ? i : k) + 1 };
        });
        const portes = doors.map((g, i) => {
            const b = boards[i];
            const top = b && Array.isArray(b.top) ? b.top[0] : null;
            return { game: g, champion: top ? { pseudo: top.pseudo, score: top.score } : null, total: b?.total || 0 };
        });
        return { joueurs, portes };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export default function RecapDecembre({ now, doors, current, onDone }) {
    const [data, setData] = useState(null);
    const me = moi()?.pseudo || null;
    const btn = useRef(null);
    const done = useRef(onDone);
    done.current = onDone;

    useEffect(() => {
        let live = true;
        // la porte du jour (le jeu qu'on lance) en tête, puis les autres, de la plus récente à la plus ancienne
        const list = [...doors].sort((a, b) => (a.id === current ? -1 : b.id === current ? 1 : b.door - a.door));
        charger(list).then((d) => {
            if (!live) return;
            if (!d) { done.current(); return; }
            recapVu(now);
            setData(d);
        });
        return () => { live = false; };
        // une seule fois, à l'ouverture
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!data) return undefined;
        btn.current?.focus({ preventScroll: true });
        // Échap ferme le récapitulatif, pas le jeu qui attend derrière
        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done.current(); }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [data]);

    if (!data) return null;
    const { joueurs, portes } = data;
    const podium = [joueurs[1], joueurs[0], joueurs[2]];          // 2e, 1er, 3e
    const toi = me ? joueurs.find((j) => j.pseudo === me) : null;
    const devant = toi && toi.rang > 1 ? joueurs.filter((j) => j.points > toi.points).slice(-1)[0] : null;
    const mesPortes = me ? portes.filter((p) => p.champion?.pseudo === me).length : 0;
    let ligne;
    if (toi && toi.rang === 1) ligne = <>Tu mènes la danse avec <b>{pts(toi.points)}</b>. Garde ta place !</>;
    else if (toi) ligne = <>Toi : <b>{rangTxt(toi.rang)}</b> sur {joueurs.length}, {pts(toi.points)}{devant ? <> · encore <b>{pts(devant.points - toi.points + 1)}</b> pour passer {devant.rang === toi.rang - 1 ? rangTxt(devant.rang) : 'devant'}</> : null}.</>;
    else if (me) ligne = <>Pas encore au général : finis une partie de la porte du jour pour y entrer.</>;
    else ligne = <>Choisis un pseudo et finis une partie : chaque porte rapporte des points.</>;
    const jour = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });

    return (
        <div className="recap" role="dialog" aria-modal="true" aria-labelledby="recap-titre"
            onClick={(e) => { if (e.target === e.currentTarget) onDone(); }}>
            <div className="recap__carte">
                <p className="recap__sur">Le point du jour · {jour}</p>
                <h2 className="recap__titre" id="recap-titre">Où en est décembre ?</h2>

                <section className="recap__general" aria-label="Le classement général">
                    <h3 className="recap__h">Le classement général</h3>
                    <ol className="recap__podium">
                        {podium.map((j, k) => {
                            const place = [2, 1, 3][k];
                            return (
                                <li key={place} className={`recap__marche is-p${place}${j && j.pseudo === me ? ' is-moi' : ''}${j ? '' : ' is-vide'}`} style={{ '--d': `${[0.55, 0.85, 0.35][k]}s` }}>
                                    <span className="recap__nom" title={j?.pseudo}>{j ? j.pseudo : 'libre'}</span>
                                    <span className="recap__pts">{j ? <Compte to={j.points} delay={[550, 850, 350][k] + 250} /> : '—'}</span>
                                    <span className="recap__socle"><i>{j ? rangTxt(j.rang) : rangTxt(place)}</i></span>
                                </li>
                            );
                        })}
                    </ol>
                    <p className="recap__toi">{ligne}</p>
                </section>

                <section className="recap__portes" aria-label="Les champions des portes">
                    <h3 className="recap__h">Les champions des portes{mesPortes ? <span className="recap__badge">{mesPortes === 1 ? 'tu en tiens une !' : `tu en tiens ${mesPortes} !`}</span> : null}</h3>
                    <ul>
                        {portes.map((p, i) => (
                            <li key={p.game.id} className={`${p.game.id === current ? 'is-jour' : ''}${p.champion?.pseudo === me ? ' is-moi' : ''}`} style={{ '--d': `${1.5 + i * 0.09}s` }}>
                                <span className="recap__porte">{p.game.door}</span>
                                <span className="recap__jeu">{p.game.id === current ? <><em>Aujourd’hui</em> {p.game.short || p.game.title}</> : (p.game.short || p.game.title)}</span>
                                {p.champion
                                    ? <span className="recap__champ"><b>{p.champion.pseudo}</b> {formatScore(p.game, p.champion.score)}</span>
                                    : <span className="recap__champ is-libre">la place est libre</span>}
                            </li>
                        ))}
                    </ul>
                </section>

                <button type="button" className="recap__go" ref={btn} onClick={onDone}>C’est parti !</button>
            </div>
        </div>
    );
}
