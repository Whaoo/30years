import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icons';
import { DOORS, MALUS_JOUR, MALUS_TXT, day, episodeNumber } from '../december/calendar';
import { episodeOut } from '../december/episodes';
import { doorState, loadQuest, officialOf, redeemCode, shardCount, shardTotal } from '../december/quest';
import { formatScore, getGame } from '../games';
import { moi } from '../utils/leaderboard';

// La quête « Les éclats de l'Étoile » : à gauche l'archipel en 3D et ses 24 éclats (archipel.html?quete=…,
// gris : à venir, doré : à rapporter, bleu glacier : rapporté), à droite les 18 portes (épisode, jeu, essais officiels),
// le classement de la quête (points de place cumulés, /api/quete) et le code de passage pour un autre navigateur.

const label = (d) => day(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });

// L'état des 24 éclats, dans l'ordre des portes : 0 à venir, 1 à rapporter, 2 rapporté
export function questString(now, q = loadQuest()) {
    return DOORS.map((p) => {
        const s = doorState(p, now, q);
        const c = s === 'done' ? '2' : s === 'locked' ? '0' : '1';
        return c.repeat(p.shards);
    }).join('');
}

function useQuestBoard() {
    const [rows, setRows] = useState(null);
    useEffect(() => {
        let live = true;
        fetch('/api/quete')
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => { if (live && d && Array.isArray(d.joueurs)) setRows(d.joueurs); })
            .catch(() => {});
        return () => { live = false; };
    }, []);
    return rows && rows.length ? rows : null;
}

const QuestBoard = forwardRef(function QuestBoard({ rows }, ref) {
    if (!rows) return null;
    const me = moi()?.pseudo;
    return (
        <section className="qmap__board" aria-label="Classement de la quête" ref={ref}>
            <h4><Icon name="trophy" size={16} /> Classement de la quête</h4>
            <p className="qmap__note">Chaque porte rapporte des points selon ta place (meilleur des essais officiels) : 100 pour le premier, un peu moins pour chaque suivant.{MALUS_TXT && ` À partir du ${MALUS_JOUR} décembre, une partie officielle rapporte ${MALUS_TXT} des points de sa place.`}</p>
            <ol>
                {rows.slice(0, 10).map((r, i) => (
                    <li key={r.pseudo} className={r.pseudo === me ? 'is-me' : ''}>
                        <span className="qmap__rank">{i + 1}</span>
                        <b>{r.pseudo}</b>
                        <span>{r.eclats} <Icon name="shard" size={12} /></span>
                        <span className="qmap__pts">{r.points} pts</span>
                    </li>
                ))}
            </ol>
        </section>
    );
});

export default function QuestModal({ now, onPlay, onEpisode, onClose }) {
    const [q, setQ] = useState(() => loadQuest());
    const [code, setCode] = useState('');
    const [msg, setMsg] = useState('');
    const shards = shardCount(q);
    const quete = useMemo(() => questString(now, q), [now, q]);
    const rows = useQuestBoard();
    const board = useRef(null);

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const submit = (e) => {
        e.preventDefault();
        const p = redeemCode(code);
        if (!p) {
            setMsg('Code inconnu. Il est donné à la fin d’une partie, en bas de l’écran des scores.');
            return;
        }
        setQ(loadQuest());
        setCode('');
        setMsg(p.shards ? `Porte ${p.d} validée : ${p.shards} éclat${p.shards > 1 ? 's' : ''} rapporté${p.shards > 1 ? 's' : ''}.` : `Porte ${p.d} validée.`);
    };

    const finalOpen = episodeOut(19, now);   // le 25, ou dès la victoire du grand final
    return (
        <div className="game-modal qmap-modal" role="dialog" aria-modal="true" aria-label="La quête des éclats" onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="qmap">
                <div className="qmap__head">
                    <h3><Icon name="map" size={18} /> Les éclats de l’Étoile</h3>
                    <span className="qmap__count"><Icon name="shard" size={15} /> {shards}/{shardTotal} éclats<span className="hide-xs">&nbsp;rapportés</span></span>
                    <button type="button" className="lb__close" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
                </div>
                <div className="qmap__body">
                    <div className="qmap__world">
                        <iframe className="qmap__frame" src={`/jeux/archipel.html?quete=${quete}`} title="L’archipel et ses 24 éclats" />
                        <p className="qmap__legend">
                            <span><i className="is-done" /> rapporté</span>
                            <span><i className="is-open" /> à rapporter</span>
                            <span><i /> à venir</span>
                            <span className="qmap__hint">Glisser pour tourner, molette pour zoomer</span>
                        </p>
                    </div>
                    <div className="qmap__side">
                        {rows && (
                            <button type="button" className="qmap__jump" onClick={() => board.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                                <Icon name="trophy" size={15} /> Voir le classement de la quête <span aria-hidden="true">↓</span>
                            </button>
                        )}
                        <ol className="qmap__doors">
                            {DOORS.map((p) => {
                                const s = doorState(p, now, q);
                                const ep = episodeNumber(p);
                                const off = s !== 'locked' ? officialOf(p.game, q) : null;
                                return (
                                    <li key={p.d} className={`qdoor is-${s}`}>
                                        <span className="qdoor__d"><small>{label(p.d).split(' ')[0]}</small>{p.d}</span>
                                        <span className="qdoor__txt">
                                            <b>{p.title}</b>
                                            <span>
                                                {s === 'locked' ? `${p.kind} · ouverture à 9 h` : off.max === 1 ? `${p.kind} · ${off.used ? 'partie officielle jouée' : 'une seule partie officielle'}` : `${p.kind} · essais officiels ${off.used}/${off.max}`}
                                                {off && off.score != null && getGame(p.game) && ` · ${formatScore(getGame(p.game), off.score)}`}
                                            </span>
                                        </span>
                                        <span className="qdoor__shards" title={p.shards ? `${p.shards} éclat${p.shards > 1 ? 's' : ''}` : 'Jeu bonus'}>
                                            {Array.from({ length: p.shards }, (_, i) => <Icon key={i} name="shard" size={13} />)}
                                        </span>
                                        {s !== 'locked' && (
                                            <span className="qdoor__acts">
                                                <button type="button" className="qdoor__btn" onClick={() => onEpisode(ep)} aria-label={`Épisode ${ep}`}><Icon name="film" size={15} /></button>
                                                <button type="button" className="qdoor__btn qdoor__btn--go" onClick={() => onPlay(p.game)} aria-label={`Jouer à ${p.title}`}><Icon name="play" size={15} /></button>
                                            </span>
                                        )}
                                    </li>
                                );
                            })}
                            <li className={`qdoor qdoor--final${finalOpen ? ' is-open' : ' is-locked'}`}>
                                <span className="qdoor__d"><small>ven.</small>25</span>
                                <span className="qdoor__txt"><b>L’Étoile sur le sapin</b><span>{finalOpen ? 'Le film final' : 'Le film final, le 25 à 9 h'}</span></span>
                                {finalOpen && <span className="qdoor__acts"><button type="button" className="qdoor__btn qdoor__btn--go" onClick={() => onEpisode(19)} aria-label="Le film final"><Icon name="film" size={15} /></button></span>}
                            </li>
                        </ol>
                        <QuestBoard rows={rows} ref={board} />
                        <form className="qmap__code" onSubmit={submit}>
                            <label htmlFor="qcode">Une porte finie sur un autre navigateur ? Son code de passage :</label>
                            <div>
                                <input id="qcode" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))} placeholder="ABCD" autoComplete="off" spellCheck="false" />
                                <button type="submit" className="btn btn--primary" disabled={code.length < 4}>Valider</button>
                            </div>
                            {msg && <p role="status">{msg}</p>}
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
