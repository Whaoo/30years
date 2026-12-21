import Background from './Background';
import Penguin from './Penguin';
import Icon from './Icons';
import { Candle, Snow } from './NoelDecor';
import { SHORT_MONTHS, formatDay, joinNames } from '../utils/birthdayLogic';
import { teaserFor } from '../utils/advent';
import { themeStyle } from '../utils/theme';
import { episodeNumber, essaisTexte } from '../december/calendar';
import { decemberDays, decemberToday, lastOpenDoor } from '../december/pellicule';
import { FINAL_EP, episodePoster, posterAt } from '../december/episodes';
import { loadQuest, officialOf, shardCount, shardTotal } from '../december/quest';
import { getGame } from '../games';

// Vue compacte pour le Speed Dial de Vivaldi (petit carré) et le panneau web (fenêtre étroite).
// En décembre : la version Noël de l'accueil (DialNoel) ; sinon le prochain anniversaire. Tout est en vmin.
export default function Dial({ theme, sorted, advent, now = new Date(), news = false }) {
    if (advent.isDecember) return <DialNoel sorted={sorted} now={now} />;
    const first = sorted[0];
    const group = sorted.filter((p) => p.days === first.days);
    const next = sorted[group.length];
    const today = first.days === 0;
    const names = joinNames(group.map((p) => p.name));
    const door = advent.isDecember ? Math.min(25, advent.day) : 0;

    let footer = '';
    if (advent.isDecember) {
        if (today) footer = `Anniv : ${names} aujourd’hui !`;
        else footer = `Anniv : ${names} · ${first.days === 1 ? 'demain' : `J-${first.days}`}`;
    } else if (next) {
        footer = `Puis ${next.name} · ${next.nextBirthday.getDate()} ${SHORT_MONTHS[next.nextBirthday.getMonth()]}`;
    }

    let big = `J-${first.days}`;
    if (today) big = 'Aujourd’hui';
    else if (first.days === 1) big = 'Demain';

    return (
        <div className="dial" style={themeStyle(theme)}>
            <Background theme={theme} compact />
            <div className="dial__content">
                <div className="dial__top">
                    <span className="dial__logo">30years</span>
                    {news
                        ? <span className="dial__chip dial__chip--new">Nouveau !</span>
                        : <span className="dial__chip">{advent.isDecember ? 'Avent' : theme.label}</span>}
                </div>
                <div className="dial__card">
                    {advent.isDecember ? (
                        <>
                            <div className="dial__door" aria-hidden="true">{door}</div>
                            <div className="dial__text">
                                <span className="dial__label dial__label--gold">{teaserFor(door).kind || 'Avent'}</span>
                                <span className="dial__title">{teaserFor(door).title}</span>
                                <span className="dial__date">Porte {door} sur 25</span>
                            </div>
                        </>
                    ) : (
                        <>
                            <Penguin
                                hat={today ? 'party' : first.hat}
                                scarf={first.scarf}
                                hatColor={first.hatColor}
                                star={today}
                                size="38vmin"
                                shadow={false}
                            />
                            <div className="dial__text">
                                <span className="dial__label">{today ? 'C’est le jour !' : 'Prochain anniv'}</span>
                                <span className="dial__name">{names}</span>
                                <span className={`dial__big${first.days <= 1 ? ' dial__big--word' : ''}`}>{big}</span>
                                <span className="dial__date">{formatDay(first.nextBirthday)}</span>
                            </div>
                        </>
                    )}
                </div>
                {news ? (
                    <div className="dial__foot dial__foot--new">
                        <strong>Un secret t’attend sous la page</strong>
                        <span>À découvrir sur la grande version</span>
                    </div>
                ) : (
                    footer && <div className="dial__foot">{footer}</div>
                )}
            </div>
        </div>
    );
}

// Décembre, d'un coup d'œil : la porte du jour (affiche, titre), son épisode et son jeu, l'anniversaire du jour
// (ou le prochain) et les éclats de la quête. Rien ne défile ; l'affiche prend la place qui reste.
function DialNoel({ sorted, now }) {
    const q = loadQuest();
    const today = decemberToday(now);
    const days = decemberDays(now, q);
    const j = days[Math.max(1, today) - 1];
    const p = j.door || null;
    const shards = shardCount(q);
    let chip;
    let title;
    let poster;
    let lines;
    if (j.final) {
        const seen = !!q.eps[FINAL_EP];
        chip = j.out ? 'Noël · le film final' : 'Noël · à 9 h';
        title = 'L’Étoile sur le sapin';
        poster = posterAt(FINAL_EP, now);
        lines = [
            { icon: 'film', text: j.out ? `Le film final · ${seen ? 'vu' : 'à voir'}` : 'Le film final à 9 h', on: j.out && !seen },
            { icon: 'shard', text: `La quête : ${shards} / ${shardTotal} éclats rapportés` }
        ];
    } else if (p && j.state === 'ferme') {
        chip = `Porte ${p.d} · aujourd’hui à 9 h`;
        title = 'Prochainement';
        poster = posterAt(j.ep, now);
        lines = [
            { icon: 'film', text: `Épisode ${j.ep} à 9 h` },
            { icon: 'gamepad', text: `${p.kind} · ${essaisTexte(p)}` }
        ];
    } else if (p) {
        const g = getGame(p.game);
        const off = officialOf(p.game, q, g?.lowerIsBetter);
        const seen = !!q.eps[j.ep];
        chip = `Porte ${p.d} · aujourd’hui`;
        title = p.title;
        poster = posterAt(j.ep, now);
        lines = [
            { icon: 'film', text: `Épisode ${j.ep} · ${seen ? 'vu' : 'à voir'}`, on: !seen },
            { icon: 'gamepad', text: `${g ? g.title : p.kind} · ${j.done ? 'éclat rapporté' : off.max === 1 ? (off.used ? 'partie officielle jouée' : 'une seule partie') : `essais ${off.used}/${off.max}`}`, on: !j.done }
        ];
    } else {
        const last = lastOpenDoor(now);
        const n = last ? episodeNumber(last) : 0;
        const missed = days.filter((x) => x.state === 'rattraper').length;
        chip = j.weekend ? 'Week-end · relâche' : 'Relâche';
        title = 'Pas de porte aujourd’hui';
        poster = episodePoster(n || 1);
        lines = [
            n ? { icon: 'film', text: `Dernier épisode : le ${n} · ${q.eps[n] ? 'vu' : 'à voir'}`, on: !q.eps[n] } : null,
            { icon: 'gamepad', text: missed ? `${missed} porte${missed > 1 ? 's' : ''} à rattraper` : 'Toutes les portes sont jouées', on: missed > 0 }
        ].filter(Boolean);
    }
    const list = sorted.filter((b) => b.name !== 'Noël');
    const first = list[0];
    const group = list.filter((b) => b.days === first.days);
    const who = joinNames(group.map((b) => b.name));
    const anniv = first.days === 0 ? `Aujourd’hui : ${who} !` : `Anniv : ${who} · ${first.days === 1 ? 'demain' : `J-${first.days}`}`;
    const locked = (p && j.state === 'ferme') || (j.final && !j.out);
    return (
        <div className="dial dial--noel">
            <Snow count={18} />
            <div className="dialn">
                <div className="dialn__top">
                    <span className="dialn__marque">
                        <span className="dialn__logo"><Penguin hat="beanie" hatColor="#d63a3a" scarf="#ffd36e" size="9vmin" shadow={false} /></span>
                        30 ans
                    </span>
                    <span className="dialn__eclats"><Icon name="shard" size={14} />{shards} / {shardTotal}</span>
                </div>
                <div className={`dialn__affiche${locked ? ' is-ferme' : !p && !j.final ? ' is-vide' : ''}`}>
                    <img src={poster} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
                    <span className="dialn__chip">{chip}</span>
                    <strong className="dialn__titre">{title}</strong>
                </div>
                <ul className="dialn__infos">
                    {lines.map((l) => (
                        <li key={l.text} className={l.on ? 'is-on' : undefined}><Icon name={l.icon} size={15} />{l.text}</li>
                    ))}
                </ul>
                <div className={`dialn__anniv${first.days === 0 ? ' is-jour' : ''}`}><Candle />{anniv}</div>
            </div>
        </div>
    );
}
