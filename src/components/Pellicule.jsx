import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icons';
import MusiqueDuJour from './MusiqueDuJour';
import { MUSIQUES } from '../december/musiques';
import Penguin from './Penguin';
import { GamesMenu } from './Header';
import { Candle, Garland, Snow } from './NoelDecor';
import PixelBande from './PixelBande';
import { DOORS, FINAL_DOOR, MALUS_JOUR, MALUS_TXT, day, essaisTexte, malusActif } from '../december/calendar';
import { ISLANDS, decemberDays, decemberToday, lastOpenDoor, longDate } from '../december/pellicule';
import { FINAL_EP, episodePoster, posterAt } from '../december/episodes';
import { loadQuest, officialOf, shardCount, shardTotal } from '../december/quest';
import { ABYSSES, formatScore, getGame } from '../games';
import { usePodium } from '../hooks/usePodium';
import { MONTHS, WEEKDAYS, formatDay } from '../utils/birthdayLogic';
import { getWeatherDescription, getWeatherIcon } from '../utils/weather';

// « La Pellicule, version Noël » : l'accueil de décembre (vue « Calendrier de l'Avent »).
// En grand, l'affiche de l'épisode du jour, le titre de la porte et son résumé ; trois étiquettes : le film (regarder,
// revoir), le jeu (jouer, essais officiels), le classement (podium officiel de la porte et ta place, vraie API) ;
// à droite la carte des anniversaires ; en bas la pellicule des 31 jours de décembre sous une guirlande.
// Choisir un jour sur la pellicule montre ce jour-là (passé : revoir, rattraper ; à venir : verrouillé, sans titre ni résumé).
// Téléphone (≤ 900 px de large) : la page défile, la pellicule reste en haut (voir noel.css).

const ord = (n) => (n === 1 ? '1er' : `${n}e`);
const names = (list) => list.join(' et ');
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const shardsTxt = (n) => (n > 1 ? `${n} éclats` : 'un éclat');

const FINAL_TEXT = 'Les 24 éclats sont réunis : l’Étoile se reconstitue au sommet du grand sapin. Le film final, puis, pour qui a rapporté ses 24 éclats, une plongée sous la banquise.';

// l'affiche du jour choisi : son épisode, sinon (jour sans porte) celle de la dernière porte ouverte
function posterOf(j, now) {
    if (j.final) return posterAt(FINAL_EP, now);
    if (j.door) return posterAt(j.ep, now);
    const p = lastOpenDoor(now);
    return episodePoster(p ? DOORS.indexOf(p) + 1 : 1);
}

export default function Pellicule({ now, sorted, weather = null, night = false, play, paused = false, disco = false, shake = false, onPlay, onEpisode, onEpisodes, onFilmSansJouer, onPlonger, onQuest, onHistory, onBoards, onLogo, onAgenda, onAnnee, agendaNew = 0, onWish, menu = [] }) {
    const q = loadQuest();
    const days = decemberDays(now, q);
    const today = decemberToday(now);
    const [sel, setSel] = useState(() => today || (now < day(1, 0) ? 1 : 31));
    const rail = useRef(null);
    const center = useRef('auto');
    const j = days[sel - 1];

    // à minuit, la page suit le nouveau jour si l'on regardait la veille
    const lastToday = useRef(today);
    useEffect(() => {
        if (today && lastToday.current !== today) {
            setSel((s) => (s === lastToday.current ? today : s));
            lastToday.current = today;
        }
    }, [today]);

    // le jour choisi reste au milieu de la pellicule (au chargement et au clavier)
    useLayoutEffect(() => {
        const r = rail.current;
        const how = center.current;
        center.current = null;
        if (!r || !how) return;
        const e = r.querySelector('.is-sel');
        if (e) r.scrollTo({ left: e.offsetLeft - r.clientWidth / 2 + e.offsetWidth / 2, behavior: how });
    }, [sel]);

    // flèches gauche / droite : le jour d'avant, le jour d'après (pas pendant un jeu ni dans un champ)
    useEffect(() => {
        if (paused) return undefined;
        const onKey = (e) => {
            if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!step) return;
            center.current = 'smooth';
            setSel((s) => Math.min(31, Math.max(1, s + step)));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [paused]);

    // le podium du jour choisi : le classement officiel de sa porte ; le 25, celui de la quête
    const podiumKey = j.door && j.state !== 'ferme' ? j.door.game : j.final && j.out ? 'quete' : null;
    const podium = usePodium(podiumKey, paused);
    // le classement général de décembre (la quête, /api/quete) : ta place, en haut et sous le jour choisi
    const general = usePodium(lastOpenDoor(now) ? 'quete' : null, paused);
    const onGeneral = onBoards ? () => onBoards('general') : null;

    const poster = posterOf(j, now);
    const screen = (j.door && j.state === 'ferme') || (j.final && !j.out) ? ' is-ferme' : !j.door && !j.final ? ' is-vide' : '';
    const shards = shardCount(q);
    const phoneMenu = menu;

    return (
        <div className={`noel${disco ? ' is-disco' : ''}${shake ? ' is-shaking' : ''}`}>
            <div className={`noel-ecran${screen}`} aria-hidden="true">
                <img key={poster} src={poster} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
            </div>
            <Snow />

            <header className="noel-haut">
                <button type="button" className="noel-marque" onClick={onLogo} aria-label="30 ans, Les éclats de l’Étoile">
                    <span className="noel-logo"><Penguin hat="beanie" hatColor="#d63a3a" scarf="#ffd36e" size="40px" shadow={false} /></span>
                    <span className="noel-marque__nom">30 ans</span>
                    <em>Les éclats de l’Étoile</em>
                </button>
                <Meteo weather={weather} night={night} />
                <span className="noel-sous">Un épisode et un jeu, chaque matin à 9 h</span>
                <nav className="noel-nav" aria-label="Menu">
                    {onEpisodes && <button type="button" className="noel-nav__lien" onClick={onEpisodes}>Épisodes</button>}
                    {onBoards && <button type="button" className="noel-nav__lien" onClick={() => onBoards(null)}>Classements</button>}
                    {onHistory && <button type="button" className="noel-nav__lien" onClick={onHistory} title="Les jeux de novembre et les bonus, hors quête">Novembre</button>}
                    {onGeneral && general.etat === 'pret' && general.moi && (
                        <button type="button" className="noel-nav__lien noel-general" onClick={onGeneral} title="Le classement général de décembre : toutes les portes">
                            <Icon name="trophy" size={14} /> {ord(general.moi.rang)} au général
                        </button>
                    )}
                    <button type="button" className="noel-eclats" onClick={onQuest || undefined} disabled={!onQuest} title="La quête : la carte, tes portes, le classement général">
                        <Icon name="shard" size={15} />
                        {shards} / {shardTotal} éclats
                    </button>
                </nav>
                <div className="noel-menu">
                    <GamesMenu games={phoneMenu} />
                </div>
            </header>

            <main className="noel-scene">
                <section className="noel-une" aria-live="polite">
                    <Une paused={paused} j={j} now={now} q={q} today={today} days={days} podium={podium} shards={shards} general={general} onGeneral={onGeneral}
                        onPlay={onPlay} onEpisode={onEpisode} onFilmSansJouer={onFilmSansJouer} onQuest={onQuest} onBoards={onBoards} onPick={(d) => { center.current = 'smooth'; setSel(d); }} />
                </section>
                <Carton onPlonger={onPlonger} j={j} today={today} sorted={sorted} play={play} onWish={onWish} onAgenda={onAgenda} onAnnee={onAnnee} agendaNew={agendaNew} />
            </main>

            <footer className="noel-bande">
                <div className="noel-fil"><Garland /></div>
                <Rail days={days} sel={sel} railRef={rail} onPick={setSel} />
                <p className="noel-legende">
                    <span>Chiffre doré : éclat rapporté</span>
                    <span>Pointillé rouge : porte à rattraper (jusqu’au 8 janvier)</span>
                    <span>Petite case : pas de porte le week-end</span>
                    <span>Paquet rouge : un anniversaire</span>
                </p>
            </footer>
        </div>
    );
}

// ------------------------------------------------------------------ la pellicule des 31 jours
function Rail({ days, sel, railRef, onPick }) {
    // la molette fait défiler la pellicule de côté (et ne déclenche pas les gags des pingouins)
    const onWheel = (e) => {
        e.stopPropagation();
        const r = e.currentTarget;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) r.scrollLeft += e.deltaY;
    };
    return (
        <div className="noel-rail" ref={railRef} onWheel={onWheel} role="group" aria-label="Les jours de décembre">
            {days.map((j) => {
                // le 24 et le 25 (demande du commanditaire, 23/12) : une seule case « 24 & 25 », puisque le film final se voit dès le 24.
                // Elle ouvre la porte 24, puis la page du film à partir du 25 ; chaque page a un lien vers l'autre.
                if (j.final && days[j.d - 2]?.door === FINAL_DOOR) return null;
                const noel = j.door === FINAL_DOOR && days[j.d]?.final ? days[j.d] : null;
                if (noel) {
                    const le25 = noel.time !== 'avenir';
                    const jour = j.time === 'jour' || noel.time === 'jour';
                    const poster = le25 && noel.out ? episodePoster(FINAL_EP) : j.state !== 'ferme' ? episodePoster(j.ep) : null;
                    const mot = jour ? (j.state === 'ferme' ? 'Aujourd’hui à 9 h' : 'Aujourd’hui') : j.state === 'rattraper' ? 'À rattraper' : j.done ? 'Joué' : 'Le grand final';
                    const c = ['noel-img', 'is-duo', jour ? 'is-jour' : `is-${noel.time}`, `is-${j.state}`, j.done ? 'is-done' : '', sel === j.d || sel === noel.d ? 'is-sel' : ''];
                    return (
                        <button key="noel" type="button" className={c.filter(Boolean).join(' ')} aria-pressed={sel === j.d || sel === noel.d} aria-label={`24 et 25 décembre : ${mot}, La nuit de Noël et Noël`} onClick={() => onPick(le25 ? noel.d : j.d)}>
                            {poster && <img key={poster} src={poster} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                            <span className="noel-img__n">{j.d} & {noel.d}</span>
                            <span className="noel-img__j">{j.abbr} {noel.abbr}</span>
                            <span className="noel-img__t"><b>{mot}</b>La nuit de Noël et Noël</span>
                        </button>
                    );
                }
                const cls = ['noel-img', `is-${j.time}`];
                let img = null;
                let tag = null;
                let text = null;
                if (j.final) {
                    cls.push(j.out ? 'is-ouvert' : 'is-ferme');
                    img = j.out ? episodePoster(FINAL_EP) : null;
                    tag = 'Le film final';
                    text = 'Noël';
                } else if (j.door) {
                    cls.push(`is-${j.state}`);
                    if (j.done && j.door.shards) cls.push('is-done');
                    img = j.state === 'ferme' ? null : episodePoster(j.ep);
                    tag = { fait: 'Joué', rattraper: 'À rattraper', bonus: 'Jeu bonus', jour: 'Aujourd’hui', ferme: j.time === 'jour' ? 'Aujourd’hui à 9 h' : `Épisode ${j.ep}` }[j.state];
                    text = j.state === 'ferme' ? j.door.kind : j.door.title;
                } else cls.push(j.births.length ? 'is-paquet' : 'is-vide');
                if (j.d === sel) cls.push('is-sel');
                const label = `${longDate(j.d)}${tag ? ` : ${tag}${j.state === 'ferme' || j.final ? '' : `, ${text}`}` : j.births.length ? '' : ', pas de porte'}${j.births.length ? `, anniversaire de ${names(j.births)}` : ''}`;
                return (
                    <button key={j.d} type="button" className={cls.join(' ')} aria-pressed={j.d === sel} aria-label={label} onClick={() => onPick(j.d)}>
                        {img && <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                        {!img && j.births.length ? (
                            <>
                                <span className="noel-img__n">{j.abbr} {j.d}</span>
                                <span className="noel-img__t"><b>Anniversaire</b>{names(j.births)}</span>
                            </>
                        ) : (
                            <>
                                <span className="noel-img__n">{j.d}</span>
                                {!j.births.length && <span className="noel-img__j">{j.abbr}</span>}
                                {j.births.length > 0 && <span className="noel-bougie"><Candle /><span>{names(j.births)}</span></span>}
                                {tag && <span className="noel-img__t"><b>{tag}</b>{text}</span>}
                            </>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

// ------------------------------------------------------------------ le jour choisi : affiche, titre, étiquettes
function Kicker({ children }) {
    return <div className="noel-kicker">{children}</div>;
}

// une ligne vers le classement général (ta place, sinon qui mène) ; rien tant qu'il est vide ou sans API
function GeneralLink({ general, onOpen }) {
    if (!onOpen || general.etat !== 'pret' || !general.top.length) return null;
    const txt = general.moi
        ? `Classement général : tu es ${ord(general.moi.rang)} sur ${general.total} (${general.moi.score} pts)`
        : `Classement général : ${general.top[0].pseudo} en tête, ${plural(general.total, 'joueur')}`;
    return <button type="button" className="noel-lien noel-general-lien" onClick={onOpen}><Icon name="trophy" size={13} /> {txt} ›</button>;
}

function Une({ paused, j, now, q, today, days, podium, shards, general, onGeneral, onPlay, onEpisode, onFilmSansJouer, onQuest, onBoards, onPick }) {
    const date = longDate(j.d);

    // le 25 : le film final
    if (j.final) {
        const seen = !!q.eps[FINAL_EP];
        return (
            <>
                <Kicker>{j.out && j.time === 'jour' && <span className="is-live">À l’affiche aujourd’hui</span>}{j.tot && <span className="is-live">Débloqué par ta victoire</span>}<span>{date}</span><span>Épisode {FINAL_EP} · le film final</span></Kicker>
                <h1 className="noel-titre">{j.out ? 'L’Étoile sur le sapin' : 'Le film final'}</h1>
                <p className="noel-pitch">{FINAL_TEXT}</p>
                {j.out ? (
                    <>
                    <div className="noel-billet a-porte">
                        <button type="button" className="noel-talon is-principal" onClick={() => onEpisode(FINAL_EP)}>
                            <span className="noel-talon__cap">Le film</span>
                            <strong>Le film final <HautParleur /></strong>
                            <small>{seen ? 'Déjà vu : à revoir quand tu veux.' : 'Toute l’histoire se termine ici.'}</small>
                            <span className="noel-talon__go"><Icon name="play" size={13} /> {seen ? 'Revoir' : 'Regarder'}</span>
                        </button>
                        {/* le cadeau des 24 éclats : la plongée sous la banquise (sinon, ce qui manque, et la carte pour les rattraper) */}
                        {shards >= shardTotal ? (
                            <Talon className="is-jeu" onClick={() => onPlay(ABYSSES.id)} cap="Le cadeau des 24 éclats">
                                <Manette />
                                <strong>{ABYSSES.title}</strong>
                                <small>Une plongée en sous-marin, de la banquise aux abysses.</small>
                                <span className="noel-talon__go"><Icon name="fish" size={13} /> Plonger</span>
                            </Talon>
                        ) : (
                            <Talon className="is-jeu" onClick={onQuest} cap="Le cadeau des 24 éclats">
                                <strong>{shards} / {shardTotal} éclats</strong>
                                <small>Il t’en manque {shardTotal - shards} pour plonger sous la banquise. Les portes restent ouvertes jusqu’au 8 janvier.</small>
                                <span className="noel-talon__go"><Icon name="map" size={13} /> Voir la carte</span>
                            </Talon>
                        )}
                        <PodiumTalon podium={podium} cap="Le classement de la quête" fmt={(s) => `${s} pts`} onOpen={onQuest} />
                    </div>
                    {days[j.d - 2]?.door === FINAL_DOOR && <p className="noel-note"><button type="button" className="noel-lien" onClick={() => onPick(j.d - 1)}>{days[j.d - 2].done ? 'Revoir la porte du 24' : 'Faire le dernier jeu : la porte du 24'} ›</button></p>}
                    </>
                ) : (
                    <>
                    {onFilmSansJouer && <button type="button" className="noel-avant" onClick={onFilmSansJouer}>
                    <Icon name="film" size={18} />
                    <span><b>Voir le film final</b> sans avoir joué<small>Attention, spoilers !</small></span>
                </button>}
                    <p className="noel-note">Le 25 décembre à 9 h. {shards < shardTotal ? `Il te reste ${plural(shardTotal - shards, 'éclat')} à rapporter : avec les 24, une surprise t’attend.` : 'Tous tes éclats sont rapportés : une surprise t’attend.'}</p>
                    </>
                )}
            </>
        );
    }

    // pas de porte : le week-end, ou après Noël
    if (!j.door) {
        const missed = days.filter((x) => x.state === 'rattraper');
        // après le 31, la dernière case parle du jour qu'il est
        const apres = !today && j.d === 31;
        let title = j.d === today || apres ? 'Pas de porte aujourd’hui' : 'Pas de porte ce jour-là';
        if (j.births.length) title = `${j.d === today ? 'Aujourd’hui' : 'Ce jour-là'}, on fête ${names(j.births)}`;
        return (
            <>
                <Kicker><span>{apres ? formatDay(now).replace(' 1 ', ' 1er ') : date}</span><span>Relâche</span></Kicker>
                <h1 className="noel-titre">{title}</h1>
                <p className="noel-pitch">
                    {j.d > 25
                        ? 'Les portes sont toutes ouvertes : c’est le moment de rattraper celles qui manquent, jusqu’au 8 janvier.' + (malusActif(now) ? ` Une partie officielle rapporte maintenant ${MALUS_TXT} des points au classement général.` : '')
                        : 'Le week-end, l’archipel se repose. Les éclats tombés pendant ces deux jours seront à rapporter lundi.'}
                </p>
                {missed.length > 0 && j.time !== 'avenir' && (
                    <p className="noel-note">
                        {plural(missed.length, 'porte')} à rattraper, en pointillé rouge sur la pellicule.{' '}
                        <button type="button" className="noel-lien" onClick={() => onPick(missed[0].d)}>Voir la porte du {missed[0].d === 1 ? '1er' : missed[0].d} ›</button>
                    </p>
                )}
                {general.etat === 'pret' && general.top.length > 0 && onGeneral && <p className="noel-note"><GeneralLink general={general} onOpen={onGeneral} /></p>}
            </>
        );
    }

    const p = j.door;
    const island = ISLANDS[p.island] || '';

    // porte pas encore ouverte : ni titre ni résumé
    if (j.state === 'ferme') {
        return (
            <>
                <Kicker><span>{date}</span>{p === FINAL_DOOR ? <span>Épisodes {j.ep} et {FINAL_EP} finaux</span> : <><span>Épisode {j.ep}</span><span>{p.kind}</span></>}</Kicker>
                <h1 className="noel-titre">Prochainement</h1>
                <p className="noel-pitch">Le titre et l’épisode se dévoilent {j.time === 'jour' ? 'aujourd’hui' : date} à 9 h, heure de Paris. {!p.shards ? 'Un jeu bonus, hors classement général.' : p.shards > 1 ? `${p.shards} éclats à rapporter.` : 'Un éclat à rapporter.'}</p>
                <p className="noel-note">{p.kind} · {essaisTexte(p)} · {island}</p>
                {general.etat === 'pret' && general.top.length > 0 && onGeneral && <p className="noel-note"><GeneralLink general={general} onOpen={onGeneral} /></p>}
            </>
        );
    }

    // porte ouverte : aujourd'hui, déjà jouée ou à rattraper
    const live = j.state === 'jour';
    const beesong = MUSIQUES[j.d] || null;
    const filmFinal = p !== FINAL_DOOR ? null : onFilmSansJouer || (days.some((x) => x.final && x.out) ? () => onEpisode(FINAL_EP) : null);
    const game = getGame(p.game);
    const off = officialOf(p.game, q, game?.lowerIsBetter);
    const seen = !!q.eps[j.ep];
    const fmt = (s) => (game ? formatScore(game, s) : String(s));
    let gameTxt = p.shards ? `Finir une partie : ${shardsTxt(p.shards)} à rapporter.` : 'Pour le plaisir : hors classement général, aucun éclat à rapporter.';
    const abandons = off.abandons ? ` (${off.abandons} abandonné${off.abandons > 1 ? 's' : ''})` : '';
    if (off.used > 0 && off.used < off.max) gameTxt = `Essais officiels utilisés : ${off.used}/${off.max}${abandons}` + (off.score != null ? ` · meilleur : ${fmt(off.score)}.` : '.');
    else if (off.used >= off.max) gameTxt = off.score != null ? `Score officiel : ${fmt(off.score)}. Tu peux rejouer pour ton record.` : `Essais officiels utilisés${abandons}, sans score. Tu peux rejouer pour ton record.`;
    else if (j.done) gameTxt = p.shards > 1 ? 'Éclats rapportés.' : p.shards ? 'Éclat rapporté.' : 'Déjà joué.';
    // bien en vue : seuls les N premiers essais comptent pour le classement, et toute partie commencée en est un (même quittée)
    const fini = off.used >= off.max;
    // le malus d'après Noël, annoncé tant qu'il reste une partie officielle à jouer sur cette porte
    const malus = fini || !p.shards || !MALUS_TXT ? '' : ` ${malusActif(now) ? 'Depuis le' : 'À partir du'} ${MALUS_JOUR} décembre, une partie officielle rapporte ${MALUS_TXT} des points au classement général.`;
    // en bref (demande du commanditaire, 23/12 : « les gens ont compris maintenant ») ; le détail est rappelé dans la fenêtre du jeu
    const essais = off.max === 1 ? (fini ? 'Partie officielle jouée' : '1 partie officielle')
        : fini ? `${off.max} parties officielles jouées`
        : off.decale ? `${off.bonus} parties officielles bonus` : `${off.max} parties officielles`;
    return (
        <>
            <Kicker>
                {live ? <span className="is-live">À l’affiche aujourd’hui</span> : j.state === 'rattraper' ? <span className="is-rat">À rattraper</span> : <span>{!p.shards ? 'Jeu bonus' : p.shards > 1 ? 'Éclats rapportés' : 'Éclat rapporté'}</span>}
                <span>{date}</span>
                <span>{p === FINAL_DOOR ? `Épisodes ${j.ep} et ${FINAL_EP} finaux` : `Épisode ${j.ep} sur ${FINAL_EP}`}</span>
                {island && <span>{island}</span>}
            </Kicker>
            <h1 className="noel-titre">{p.title}</h1>
            <p className="noel-pitch">{p.pitch}</p>
            <div className={`noel-billet${beesong ? ' a-beesong' : ''}${filmFinal ? ' a-final' : ''}${beesong || filmFinal ? '' : ' a-porte'}`}>
                <button type="button" className="noel-talon is-principal" onClick={() => onEpisode(j.ep)}>
                    <span className="noel-talon__cap">Le film</span>
                    <strong>Épisode {j.ep}</strong>
                    {filmFinal ? !seen && <small>À voir avant de jouer.</small> : <small>{live && !seen ? 'Le feuilleton du jour, à voir avant de jouer.' : seen ? 'Déjà vu : à revoir quand tu veux.' : 'À voir avant de jouer.'}</small>}
                    <span className="noel-talon__go"><Icon name="play" size={13} /> {seen ? 'Revoir' : 'Regarder'}</span>
                </button>
                <Talon className="is-jeu" onClick={game ? () => onPlay(game.id) : null} cap={`${live ? 'Le jeu du jour' : 'Le jeu'} · ${p.kind}`}>
                    <strong>{game ? game.title : p.title}</strong>
                    <Manette />
                    <span className={`noel-essais${fini ? ' is-fini' : ''}`}>{essais}</span>
                    {(!filmFinal || off.used > 0) && <small>{gameTxt}</small>}
                    <span className="noel-talon__go"><Icon name="play" size={13} /> {off.used > 0 ? 'Rejouer' : 'Jouer'}</span>
                </Talon>
                {/* le film final, parmi les étiquettes de la porte 24 : récompense de la victoire, ou à voir sans avoir joué (avec le billet étoilé) */}
                {filmFinal && (
                    <Talon className="is-final" onClick={filmFinal} cap="Le film final">
                        <strong>L’Étoile sur le sapin</strong>
                        <svg className="noel-sapin" viewBox="0 0 104 130" aria-hidden="true"><path fill="#1f7a57" d="M52 26c4 0 7 4 10 9l12 20c3 5 0 8-4 8h-2l16 25c3 5 0 9-5 9h-3l15 22c4 6 0 11-6 11H19c-6 0-10-5-6-11l15-22h-3c-5 0-8-4-5-9l16-25h-2c-4 0-7-3-4-8l12-20c3-5 6-9 10-9Z" /><path fill="#ffd36e" d="m52 3 5.500 11.500L70 16l-9.200 8.700L63.200 37 52 30.900 40.800 37l2.400-12.300L34 16l12.500-1.500Z" /><circle cx="42" cy="58" r="4.500" fill="#c2343d" /><circle cx="63" cy="80" r="4.500" fill="#ffd36e" /><circle cx="38" cy="98" r="5" fill="#ffd36e" /><circle cx="66" cy="112" r="5" fill="#c2343d" /></svg>
                        {onFilmSansJouer
                            ? <><span className="noel-spoiler">Attention, spoilers !</span><small>Pas le temps pour le jeu ? Alors clique pour quand même voir la vidéo.</small></>
                            : <small>{q.eps[FINAL_EP] ? 'Déjà vu : à revoir quand tu veux.' : j.done ? 'Débloqué par ta victoire.' : 'Toute l’histoire se termine ici.'}</small>}
                        <span className="noel-talon__go"><Icon name="play" size={13} /> {q.eps[FINAL_EP] ? 'Revoir' : 'Regarder'} <HautParleur /></span>
                    </Talon>
                )}
                {beesong && <MusiqueDuJour key={j.d} m={beesong} paused={paused} />}
                <PodiumTalon podium={podium} cap={live ? 'Le classement du jour' : 'Le classement'} fmt={fmt} onOpen={onBoards ? () => onBoards(p.game) : null} />
            </div>
            <p className="noel-note">
                {live ? (p.shards ? `Regarde l’épisode, puis à toi de jouer : finir une partie rend ${p.shards > 1 ? 'les éclats' : 'l’éclat'}.` : 'Regarde l’épisode, puis à toi de jouer, juste pour le plaisir.') : `Tout reste jouable jusqu’au 8 janvier.${malus}`}{' '}
                {p === FINAL_DOOR && days[j.d]?.final && days[j.d].out && <><button type="button" className="noel-lien" onClick={() => onPick(j.d + 1)}>La page du film final ›</button>{' '}</>}
                <GeneralLink general={general} onOpen={onGeneral} />
            </p>
        </>
    );
}

// le film final se regarde avec le son (demande du commanditaire, 24/12)
const HautParleur = () => (
    <svg className="noel-hp" viewBox="0 0 24 24" role="img" aria-label="avec le son"><path fill="currentColor" d="M11.200 4.600v14.800c0 .9-1 1.300-1.600.8L5.200 16.300H3.500c-.8 0-1.500-.7-1.500-1.500V9.200c0-.8.7-1.500 1.500-1.500h1.700l4.400-3.900c.6-.5 1.600-.1 1.600.8Z" /><path fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" d="M15 8.800a4.500 4.500 0 0 1 0 6.400M18.200 5.800a8.800 8.800 0 0 1 0 12.400" /></svg>
);

const Manette = () => (
    <svg className="noel-manette" viewBox="0 0 48 32" aria-hidden="true"><path fillRule="evenodd" d="M14 2h20c8 0 12 7 13 17 .6 7-2 11-6 11-5 0-6-7-11-7H18c-5 0-6 7-11 7-4 0-6.600-4-6-11C2 9 6 2 14 2Zm-1.500 5.500v3.500H9v4h3.500v3.500h4V15H20v-4h-3.500V7.500ZM32 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Zm5 6a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z" /></svg>
);

function Talon({ onClick, cap, className = '', children }) {
    const Tag = onClick ? 'button' : 'div';
    return (
        <Tag type={onClick ? 'button' : undefined} className={`noel-talon${onClick ? '' : ' is-inerte'}${className ? ` ${className}` : ''}`} onClick={onClick || undefined}>
            <span className="noel-talon__cap">{cap}</span>
            {children}
        </Tag>
    );
}

// le podium officiel (les 3 premiers) et ta place ; sans API, un état vide
function PodiumTalon({ podium, cap, fmt, onOpen }) {
    let body;
    if (podium.etat === 'pret' && podium.top.length) {
        body = (
            <ol className="noel-podium">
                {podium.top.map((r) => (
                    <li key={`${r.rang}-${r.pseudo}`} className={r.moi ? 'is-moi' : undefined}>
                        <span>{r.rang}</span><span>{r.pseudo}</span><span>{fmt(r.score)}</span>
                    </li>
                ))}
            </ol>
        );
    } else if (podium.etat === 'pret') body = <small>Personne n’a encore de score officiel : à toi l’honneur !</small>;
    else if (podium.etat === 'chargement') body = <small>Chargement du podium…</small>;
    else body = <small>Le classement ne répond pas pour le moment.</small>;
    const go = podium.moi ? `Tu es ${ord(podium.moi.rang)} sur ${podium.total} · tout voir` : 'Voir le classement';
    return (
        <Talon className="is-classement" onClick={onOpen} cap={cap}>
            {body}
            {onOpen && <span className="noel-talon__go">{go}</span>}
        </Talon>
    );
}

// ------------------------------------------------------------------ la carte des anniversaires
function shortDate(p) {
    const b = p.nextBirthday;
    return b.getMonth() === 11 ? `${WEEKDAYS[b.getDay()]} ${b.getDate()}` : `${b.getDate() === 1 ? '1er' : b.getDate()} ${MONTHS[b.getMonth()]}`;
}

function Carton({ onPlonger, j, today, sorted, play, onWish, onAgenda, onAnnee, agendaNew }) {
    const list = sorted.filter((p) => p.name !== 'Noël');
    const next = list[0];
    let cap;
    let who;
    let sub = null;
    let wish = false;
    if (j.births.length) {
        who = j.births;
        wish = j.d === today;
        if (wish) cap = 'Aujourd’hui, on fête';
        else if (j.time === 'passe') cap = `On a fêté le ${j.d === 1 ? '1er' : j.d} décembre`;
        else cap = `On fêtera ${longDate(j.d)}`;
    } else {
        const group = list.filter((p) => p.days === next.days);
        who = group.map((p) => p.name);
        wish = next.days === 0;
        cap = wish ? 'Aujourd’hui, on fête' : 'Prochain anniversaire';
        if (!wish) sub = next.days === 1 ? `demain, ${formatDay(next.nextBirthday)}` : `dans ${next.days} jours, ${formatDay(next.nextBirthday)}`;
    }
    const suite = list.filter((p) => p.days > 0 && !who.includes(p.name)).slice(0, 4);
    const ps = play.stateFor('noel');
    return (
        <aside className="noel-carton" aria-label="Anniversaires">
            <PixelBande />
            {/* les 24 éclats réunis : le pingouin met son masque et son tuba, un clic ouvre la plongée (demande du commanditaire, 24/12) */}
            <button type="button" className={`noel-carton__ping${onPlonger ? ' is-plongeur' : ''}`} onClick={onPlonger || (() => play.click('noel'))} aria-label={onPlonger ? `Plonger : ${ABYSSES.title}` : 'Le pingouin de Noël, cliquer pour le saluer'}>
                {onPlonger && <span className="noel-carton__plonger">Plonger</span>}
                {ps.bubble && <span className="bubble noel-carton__bulle" key={ps.bubble}>{ps.bubble}</span>}
                <span className={ps.spinning ? 'spin' : 'pwrap'}>
                    <Penguin hat={onPlonger ? 'plongeur' : wish || ps.party ? 'party' : 'beanie'} hatColor="#d63a3a" scarf="#ffd36e" mood={ps.mood || 'normal'} wave={ps.waving} star={wish} size="clamp(64px, 11vh, 104px)" />
                </span>
            </button>
            <div className="noel-carton__cap">{cap}</div>
            <div className={`noel-carton__nom${who.join('').length > 14 ? ' is-long' : ''}`}>
                {names(who)}
                {sub && <small>{sub}</small>}
            </div>
            {j.births.length > 0 || wish ? (
                <button type="button" className="noel-voeux" onClick={onWish} disabled={!wish} title={wish ? undefined : 'Le bouton s’allume le jour J'}>
                    Souhaiter un joyeux anniversaire
                </button>
            ) : null}
            <hr className="noel-carton__hr" />
            <ul className="noel-suite">
                {suite.map((p, i) => (
                    <li key={p.id} className={i === 0 ? 'is-next' : undefined}>
                        {p.name} <span>{shortDate(p)}</span>
                        <em>{p.days === 1 ? 'Demain' : `J-${p.days}`}</em>
                    </li>
                ))}
            </ul>
            {onAnnee && (
                <button type="button" className="noel-annee" onClick={onAnnee}>
                    Les anniversaires de toute l’année
                </button>
            )}
            {onAgenda && (
                <button type="button" className="noel-lien noel-carton__agenda" onClick={onAgenda}>
                    {agendaNew ? `${agendaNew > 1 ? `${agendaNew} nouveaux anniversaires` : 'Un nouvel anniversaire'} à ajouter à ton agenda` : 'Ajouter les anniversaires à mon agenda'}
                </button>
            )}
        </aside>
    );
}

// la météo de Paris en direct (Open-Meteo, même source que l'en-tête des autres pages) : une icône et la température
function Meteo({ weather, night }) {
    const hourly = weather?.hourlyData?.hourly;
    if (!hourly) return null;
    const h = new Date().getHours();
    const temp = Math.round(hourly.temperature_2m[h]);
    const code = hourly.weathercode[h];
    const desc = getWeatherDescription(code);
    return (
        <span className="noel-meteo" title={`Paris · ${temp} °C · ${desc}`} aria-label={`Météo à Paris : ${temp} °C, ${desc}`}>
            <Icon name={getWeatherIcon(code, night)} size={18} />
            <span>{temp} °C</span>
        </span>
    );
}
