import { useEffect } from 'react';
import Icon from './Icons';
import { TEASER } from './teaserWindow';

export default function TeaserPopup({ onWatch, onLater, now = new Date() }) {
    // Le 1er décembre avant 9 h, ce n'est plus « demain » mais « ce matin »
    const matin = now.getMonth() === 11;
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onLater();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);

    return (
        <div className="promo teaser" role="dialog" aria-modal="true" aria-labelledby="teaser-title" onWheel={(e) => e.stopPropagation()}>
            <div className="teaser__frame">
                <div className="promo__card teaser__card">
                    <button type="button" className="promo__poster" onClick={onWatch} aria-label="Regarder le teaser">
                        <img src={TEASER.poster} alt="" />
                        <span className="promo__play"><Icon name="play" size={34} /></span>
                    </button>
                    <div className="promo__text">
                        <span className="eyebrow teaser__eyebrow">
                            <Icon name="snow" size={16} />
                            {matin ? 'Ce matin, 9 h' : 'Demain, 1er décembre, 9 h'}
                        </span>
                        <h2 id="teaser-title" className="promo__title">Quelque chose arrive…</h2>
                        <p>Une drôle de froideur tombe sur le site. Un avant-goût : {matin ? 'ce matin à 9 h' : 'demain matin'}, le calendrier de l’Avent s’ouvre avec le premier épisode de l’histoire et son jeu.</p>
                        <div className="promo__actions">
                            <button type="button" className="btn btn--primary btn--icon" onClick={onWatch}>
                                <Icon name="film" size={18} />
                                Regarder le teaser
                            </button>
                            <button type="button" className="btn btn--ghost" onClick={onLater}>Plus tard</button>
                        </div>
                    </div>
                </div>
                <span className="teaser__frost" aria-hidden="true" />
            </div>
            <span className="teaser__flakes" aria-hidden="true">
                {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 5}s`, animationDuration: `${7 + (i % 5)}s` }} />)}
            </span>
        </div>
    );
}
