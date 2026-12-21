import { useEffect, useRef } from 'react';
import Icon from './Icons';
import { TEASER } from './teaserWindow';
import { allEpisodes, episodeAltPoster, episodePoster, FINAL_EP, hasAlt } from '../december/episodes';
import { loadQuest } from '../december/quest';

// « Les épisodes » : toutes les vidéos de l'histoire, à revoir quand on veut.
// Un épisode n'apparaît qu'à partir de son jour (9 h, heure de Paris) ; avant, juste son titre et sa date.
// Le teaser du 30 novembre est en tête. La liste s'ouvre sur le dernier épisode sorti.
const quand = (d, opts) => d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...opts }).replace(/(^|\s)1(\s)/, '$11er$2');
const jour = (d) => quand(d, { weekday: 'short', day: 'numeric', month: 'short' });

export default function EpisodesList({ now, onWatch, onTeaser, onClose }) {
    const list = useRef(null);
    const q = loadQuest();
    const eps = allEpisodes(now);
    const last = eps.filter((e) => e.out).pop();
    const teaser = now >= TEASER.from;

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    // le dernier épisode sorti, bien en vue
    useEffect(() => {
        const el = list.current?.querySelector('.is-last');
        if (el && list.current.scrollHeight > list.current.clientHeight) list.current.scrollTop = Math.max(0, el.offsetTop - list.current.offsetTop - 80);
    }, []);

    return (
        <div className="game-modal board-modal" role="dialog" aria-modal="true" aria-label="Les épisodes" onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="glist eplist">
                <div className="glist__head">
                    <h3 className="glist__title"><Icon name="film" size={18} /> Les épisodes</h3>
                    <button type="button" className="lb__close" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
                </div>
                <p className="glist__pied">Un épisode par porte, le jour même à 9 h. À revoir ici quand tu veux.</p>
                <ul className="glist__list" ref={list}>
                    {teaser && (
                        <li>
                            <button type="button" className="glist__item eplist__item" onClick={onTeaser}>
                                <span className="eplist__thumb"><img src={TEASER.poster} alt="" loading="lazy" /><Icon name="play" size={18} /></span>
                                <span className="glist__txt">
                                    <b>Le teaser<i>{jour(TEASER.from)}</i></b>
                                    <span>Quelque chose arrive…</span>
                                </span>
                            </button>
                        </li>
                    )}
                    {eps.map((e) => {
                        const vu = !!q.eps[e.n];
                        const label = e.n === FINAL_EP ? 'Le film final' : `Épisode ${e.n}`;
                        if (!e.out) {
                            return (
                                <li key={e.n}>
                                    <div className="glist__item eplist__item is-locked" aria-label={`${label}, ${e.title} : ${quand(e.date, { weekday: 'long', day: 'numeric', month: 'long' })} à 9 h`}>
                                        <span className="eplist__thumb"><Icon name="lock" size={16} /></span>
                                        <span className="glist__txt">
                                            <b>{label}<i>{jour(e.date)}</i></b>
                                            <span>{e.title}</span>
                                        </span>
                                    </div>
                                </li>
                            );
                        }
                        return (
                            <li key={e.n} className={e === last ? 'is-last' : undefined}>
                                <button type="button" className="glist__item eplist__item" onClick={() => onWatch(e.n)} aria-label={`${vu ? 'Revoir' : 'Regarder'} : ${label}, ${e.title}`}>
                                    <span className="eplist__thumb">
                                        <img src={episodePoster(e.n)} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />
                                        <Icon name="play" size={18} />
                                    </span>
                                    <span className="glist__txt">
                                        <b>{label}<i>{jour(e.date)}</i>{e === last && !vu && <em>Nouveau</em>}</b>
                                        <span>{e.title}</span>
                                    </span>
                                    <span className="glist__rec">{e.video ? 'vidéo' : 'en 3D'}{vu && <small className="eplist__vu"><Icon name="check" size={12} /> vu</small>}</span>
                                </button>
                                {hasAlt(e.n) && (
                                    <button type="button" className="glist__item eplist__item" onClick={() => onWatch(e.n, true)} aria-label={`Regarder : ${label}, l’autre version, le livre animé`}>
                                        <span className="eplist__thumb">
                                            <img src={episodeAltPoster(e.n)} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />
                                            <Icon name="play" size={18} />
                                        </span>
                                        <span className="glist__txt">
                                            <b>{label}<i>l’autre version</i></b>
                                            <span>Le livre animé</span>
                                        </span>
                                        <span className="glist__rec">vidéo</span>
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}
