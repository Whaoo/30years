import { useEffect, useRef, useState } from 'react';
import Penguin from './Penguin';
import Icon from './Icons';
import { DOOR_ORDER, adventState, teaserFor } from '../utils/advent';
import { formatScore, getGame } from '../games';
import { episodeNumber } from '../december/calendar';
import { doorState, loadQuest, officialOf } from '../december/quest';

const GUARD_LINES = [
    'Joyeux Avent !',
    'Chaque porte a son éclat.',
    'Tu veux voir mon écharpe ?',
    'Ne dis rien au père Noël.',
    'Cinq clics : te voilà ami officiel.'
];

// Le calendrier de l'Avent « Les éclats de l'Étoile » : à gauche la porte choisie (son épisode et son jeu),
// à droite la grille des 25 portes. Une porte de jour ouvré a un épisode et un jeu ; finir une partie rend ses éclats.
// Sur téléphone, la porte choisie passe au-dessus de la grille, dans une carte qui défile (voir app.css).
export default function AdventCalendar({ now, bests = {}, onPlay, onEpisode, onEpisodes }) {
    const { openCount, todayDoor } = adventState(now);
    const [selected, setSelected] = useState(null);
    const [guard, setGuard] = useState(null);
    const [cheat, setCheat] = useState(0);
    const [waving, setWaving] = useState(false);
    const guardClicks = useRef(0);
    const waveTimer = useRef();
    const card = useRef(null);
    const q = loadQuest();

    useEffect(() => () => clearTimeout(waveTimer.current), []);

    const current = selected || todayDoor || 25;
    const teaser = teaserFor(current);
    const unlocked = current <= openCount;
    const wait = current - (todayDoor || openCount); // 0 : c'est la porte d'aujourd'hui, pas encore 9 h
    const game = teaser.game ? getGame(teaser.game) : null;
    const p = teaser.door || null;
    const state = p ? doorState(p, now, q) : null;
    const off = game ? officialOf(game.id, q) : null;
    const seen = p ? !!q.eps[episodeNumber(p)] : false;

    const cheer = () => {
        setWaving(true);
        clearTimeout(waveTimer.current);
        waveTimer.current = setTimeout(() => setWaving(false), 1900);
    };

    const pick = (n) => {
        setSelected(n);
        setGuard(null);
        // téléphone : la grille est sous la porte choisie, on remonte pour la montrer
        const c = card.current;
        if (c && c.scrollTop > 0 && c.scrollHeight > c.clientHeight + 1) c.scrollTo({ top: 0, behavior: 'smooth' });
        if (n > openCount) setCheat((c) => c + 1);
        else cheer();
    };

    const talk = () => {
        guardClicks.current += 1;
        setGuard(GUARD_LINES[(guardClicks.current - 1) % GUARD_LINES.length]);
        cheer();
    };

    let bubble = guard;
    if (!bubble) {
        if (unlocked) bubble = state === 'done' ? 'Éclat rapporté, bravo !' : 'Joyeux Avent !';
        else bubble = cheat >= 3 ? 'Je t’ai vu cliquer partout.' : 'Chut… pas avant 9 h, le jour J.';
    }

    let kindClass = 'chip-tag chip-tag--kind';
    if (!unlocked) kindClass = 'chip-tag chip-tag--locked';
    else if (current >= 24) kindClass = 'chip-tag chip-tag--gold';

    return (
        <article className="advent glass" aria-label="Calendrier de l'Avent" ref={card}>
            <section className="advent__feature" aria-label="Porte sélectionnée">
                <div className="chips">
                    {(!unlocked || teaser.kind) && <span className={kindClass}>{unlocked ? teaser.kind : 'Fermée'}</span>}
                    <span className="chip-tag">{p ? `Porte ${current} · épisode ${episodeNumber(p)}` : `Porte ${current}`}</span>
                    {p && unlocked && (
                        <span className={`chip-tag chip-tag--shard${state === 'done' ? ' is-won' : ''}`}>
                            <Icon name="shard" size={13} />
                            {state === 'done' ? `${p.shards} éclat${p.shards > 1 ? 's' : ''} rapporté${p.shards > 1 ? 's' : ''}` : `${p.shards} éclat${p.shards > 1 ? 's' : ''} à rapporter`}
                        </span>
                    )}
                </div>
                <h2 className="advent__title">{unlocked ? teaser.title : 'Patience…'}</h2>
                <p className="advent__text">
                    {unlocked
                        ? teaser.text
                        : 'Cette porte est verrouillée. Le pingouin garde la clé et ne se laisse pas amadouer.'}
                </p>
                {((unlocked && (p || teaser.final) && onEpisode) || onEpisodes) && (
                    <div className="advent__eps">
                        {unlocked && (p || teaser.final) && onEpisode && (
                            <button type="button" className="advent__quest advent__episode" onClick={() => onEpisode(p ? episodeNumber(p) : 19)}>
                                <Icon name="film" size={16} />
                                <span>{teaser.final ? 'Le film final' : `${seen ? 'Revoir' : 'Regarder'} l’épisode ${episodeNumber(p)}`}</span>
                                <span aria-hidden="true">›</span>
                            </button>
                        )}
                        {onEpisodes && (
                            <button type="button" className="advent__all" onClick={onEpisodes}>Tous les épisodes</button>
                        )}
                    </div>
                )}
                {unlocked && game && onPlay && (
                    <div className="advent__play">
                        <button type="button" className="btn btn--primary btn--icon" onClick={() => onPlay(game.id)}>
                            <Icon name="play" size={18} />
                            {game.title}
                        </button>
                        <span className="advent__best">
                            <Icon name="trophy" size={16} />
                            {off && off.used < off.max
                                ? `Essais officiels : ${off.used}/${off.max}${off.score != null ? ` · ${formatScore(game, off.score)}` : ''}`
                                : `Officiel : ${formatScore(game, off?.score)} · record : ${formatScore(game, bests[game.id])}`}
                        </span>
                    </div>
                )}
                <div className="guard-zone">
                    <div className="bubble" key={bubble}>{bubble}</div>
                    <button
                        type="button"
                        className="pbtn"
                        onClick={talk}
                        aria-label="Le pingouin gardien, cliquer pour lui parler"
                    >
                        <Penguin
                            hat={unlocked ? 'beanie' : 'shades'}
                            scarf="#ffd36e"
                            hatColor="#d63a3a"
                            mood={waving && unlocked ? 'happy' : 'normal'}
                            wave={waving}
                            size="clamp(56px, min(18vh, 100cqh - 56px), 200px)"
                        />
                    </button>
                </div>
                {!unlocked && (
                    <p className="advent__wait">{wait <= 0 ? 'Ouverture aujourd’hui à 9 h' : wait === 1 ? 'Ouverture demain à 9 h' : `Ouverture dans ${wait} jours`}</p>
                )}
                <div className="advent__nav">
                    <button type="button" className="btn btn--ghost" disabled={current <= 1} onClick={() => pick(current - 1)}>
                        ← Précédente
                    </button>
                    <button type="button" className="btn btn--primary" disabled={current >= 25} onClick={() => pick(current + 1)}>
                        Suivante →
                    </button>
                </div>
            </section>

            <div className="doors" role="group" aria-label="Les 25 portes">
                {DOOR_ORDER.map((n) => {
                    const open = n <= openCount;
                    const t = teaserFor(n);
                    const done = t.door && open && doorState(t.door, now, q) === 'done';
                    const cls = [
                        'door',
                        open ? 'door--open' : '',
                        t.game ? 'door--game' : '',
                        t.weekend ? 'door--weekend' : '',
                        done ? 'door--done' : '',
                        n >= 24 ? 'door--special' : '',
                        n === todayDoor ? 'door--today' : ''
                    ].filter(Boolean).join(' ');
                    return (
                        <button
                            key={n}
                            type="button"
                            className={cls}
                            aria-pressed={n === current}
                            aria-label={`Porte ${n}, ${open ? 'ouverte' : 'fermée'}${done ? ', éclat rapporté' : ''}`}
                            onClick={() => pick(n)}
                        >
                            <span className="door__n">{n}</span>
                            {open
                                ? (done ? <Icon name="shard" size={14} /> : t.kind && <span className="door__kind">{t.weekend ? 'repos' : t.kind}</span>)
                                : <Icon name="lock" size={14} />}
                        </button>
                    );
                })}
            </div>
        </article>
    );
}
