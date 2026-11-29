import { useEffect, useState } from 'react';
import Icon from './Icons';

// La grande annonce de l'épisode du jour (calendrier « Les éclats de l'Étoile ») :
// tant que l'épisode n'a pas été vu, une fenêtre propose de le lancer
// (une fois par jour au plus : « Plus tard » la fait disparaître jusqu'au lendemain).
// promo : { eyebrow, title, text, length, poster }
export default function FilmPromo({ promo, watchLabel = 'Regarder l’épisode', onWatch, onLater }) {
    const [poster, setPoster] = useState(!!promo.poster);
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onLater();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);

    return (
        <div className="promo" role="dialog" aria-modal="true" aria-labelledby="promo-title" onWheel={(e) => e.stopPropagation()}>
            <div className="promo__card glass">
                <button type="button" className={`promo__poster${poster ? '' : ' promo__poster--plain'}`} onClick={onWatch} aria-label={watchLabel}>
                    {poster && <img src={promo.poster} alt="" onError={() => setPoster(false)} />}
                    <span className="promo__play"><Icon name="play" size={34} /></span>
                    {promo.length && <span className="promo__time">{promo.length}</span>}
                </button>
                <div className="promo__text">
                    <span className="eyebrow">{promo.eyebrow}</span>
                    <h2 id="promo-title" className="promo__title">{promo.title}</h2>
                    <p>{promo.text}</p>
                    <div className="promo__actions">
                        <button type="button" className="btn btn--primary btn--icon" onClick={onWatch}>
                            <Icon name="film" size={18} />
                            {watchLabel}
                        </button>
                        <button type="button" className="btn btn--ghost" onClick={onLater}>Plus tard</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
