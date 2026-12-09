import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icons';
import { birthdays, MONTHS, WEEKDAYS } from '../utils/birthdayLogic';

// « Les anniversaires de l'année » : le calendrier des 12 mois, chaque jour d'anniversaire marqué, les prénoms sous chaque mois.
// Ouvert par « Toute l'année » (carte des anniversaires de l'accueil de décembre, liste « Ensuite » le reste de l'année),
// le menu « Plus » du téléphone, ou l'adresse /annee (à partager). Flèches ‹ › pour l'année d'avant ou d'après.
// Jours passés en gris, aujourd'hui entouré, le prochain anniversaire en doré. « Noël » (le 25-12 de la liste) n'y figure pas.

const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const PEOPLE = birthdays
    .filter((b) => b.name !== 'Noël')
    .map((b) => { const [d, m] = b.date.split('-').map(Number); return { name: b.name, d, m }; });
const names = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0]);
const key = (y, m, d) => y * 10000 + m * 100 + d;

export default function AnneeModal({ now, onClose }) {
    const [year, setYear] = useState(now.getFullYear());
    const grille = useRef(null);
    const t = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
    const todayK = key(t.y, t.m, t.d);

    // les anniversaires par mois puis par jour : { 1: [[30, ['Clément']], …], … }
    const byMonth = useMemo(() => {
        const out = {};
        for (let m = 1; m <= 12; m++) {
            const days = {};
            for (const p of PEOPLE) if (p.m === m) (days[p.d] = days[p.d] || []).push(p.name);
            out[m] = Object.keys(days).map(Number).sort((a, b) => a - b).map((d) => [d, days[d].sort((a, b) => a.localeCompare(b, 'fr'))]);
        }
        return out;
    }, []);

    // le prochain anniversaire à partir d'aujourd'hui (ou aujourd'hui même)
    const next = useMemo(() => {
        let best = null;
        for (const p of PEOPLE) {
            let k = key(t.y, p.m, p.d);
            if (k < todayK) k = key(t.y + 1, p.m, p.d);
            if (!best || k < best.k) best = { k, list: [p.name] };
            else if (k === best.k) best.list.push(p.name);
        }
        return best;
    }, [todayK]);
    const nextDate = next && new Date(Math.floor(next.k / 10000), Math.floor(next.k / 100) % 100 - 1, next.k % 100);
    const nextWhen = next && (next.k === todayK ? 'aujourd’hui' : `le ${WEEKDAYS[nextDate.getDay()]} ${nextDate.getDate() === 1 ? '1er' : nextDate.getDate()} ${MONTHS[nextDate.getMonth()]}`);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowLeft') setYear((y) => y - 1);
            else if (e.key === 'ArrowRight') setYear((y) => y + 1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    // sur un petit écran, on ouvre sur le mois en cours (les mois défilent dans la fenêtre)
    useEffect(() => {
        const el = grille.current && grille.current.querySelector('.annee__mois.is-now');
        if (el && grille.current.scrollHeight > grille.current.clientHeight + 4) grille.current.scrollTop = el.offsetTop - grille.current.offsetTop - 4;
    }, [year]);

    return (
        <div className="game-modal board-modal" role="dialog" aria-modal="true" aria-labelledby="annee-titre" onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="glist annee">
                <div className="glist__head">
                    <h3 className="glist__title" id="annee-titre"><Icon name="calendar" size={18} /> Les anniversaires de {year}</h3>
                    <div className="annee__nav">
                        <button type="button" onClick={() => setYear((y) => y - 1)} aria-label="Année précédente">‹</button>
                        {year !== t.y && <button type="button" className="annee__auj" onClick={() => setYear(t.y)}>{t.y}</button>}
                        <button type="button" onClick={() => setYear((y) => y + 1)} aria-label="Année suivante">›</button>
                    </div>
                    <button type="button" className="lb__close" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
                </div>
                <p className="annee__intro">
                    {PEOPLE.length} anniversaires dans l’équipe
                    {next && <> · prochain : <b>{names(next.list)}</b>, {nextWhen}</>}
                </p>
                <div className="annee__grille" ref={grille}>
                    {MONTHS.map((nom, i) => {
                        const m = i + 1;
                        const first = (new Date(year, i, 1).getDay() + 6) % 7; // lundi = 0
                        const len = new Date(year, m, 0).getDate();
                        const fetes = byMonth[m];
                        const parJour = Object.fromEntries(fetes);
                        const cells = [];
                        for (let k = 0; k < first; k++) cells.push(<span key={`v${k}`} aria-hidden="true" />);
                        for (let d = 1; d <= len; d++) {
                            const k = key(year, m, d);
                            const who = parJour[d];
                            const we = (first + d - 1) % 7 >= 5;
                            const cls = [we && 'is-we', who && 'is-anniv', k < todayK && 'is-passe', k === todayK && 'is-auj', who && next && k === next.k && 'is-next'].filter(Boolean).join(' ');
                            cells.push(
                                <span key={d} className={cls || undefined} title={who ? names(who) : undefined}
                                    aria-label={who ? `${d === 1 ? '1er' : d} ${nom} : ${names(who)}` : undefined}>{d}</span>
                            );
                        }
                        const now_ = year === t.y && m === t.m;
                        return (
                            <section key={nom} className={`annee__mois${now_ ? ' is-now' : ''}`} aria-label={`${nom} ${year}`}>
                                <h4>{nom}</h4>
                                <div className="annee__jours">
                                    {JOURS.map((j, k) => <span key={`h${k}`} className="h" aria-hidden="true">{j}</span>)}
                                    {cells}
                                </div>
                                {fetes.length ? (
                                    <ul className="annee__noms">
                                        {fetes.map(([d, who]) => {
                                            const k = key(year, m, d);
                                            return (
                                                <li key={d} className={next && k === next.k ? 'is-next' : k < todayK ? 'is-passe' : undefined}>
                                                    <b>{d === 1 ? '1er' : d}</b> {names(who)}{next && k === next.k && <i className="annee__tag">{k === todayK ? 'aujourd’hui' : 'prochain'}</i>}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <p className="annee__vide">Pas d’anniversaire ce mois-ci</p>
                                )}
                            </section>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
