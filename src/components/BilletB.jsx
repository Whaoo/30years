import { useEffect, useRef, useState } from 'react';
import '../styles/billet-b.css';

// Billet d'or, version B : « le grand livre ». La couverture du livre du film : feuille d'or gaufrée, dos en toile rouge,
// titre pressé à chaud, et le Père Noël de l'affiche découpé et collé sur l'or. La couverture s'ouvre quand on lance le film.
// Mêmes props que BilletDore.jsx. Transform et opacity seulement ; sans animation avec prefers-reduced-motion.

// Le contour du Père Noël, du fauteuil et du guéridon dans ep19.jpg (1280 × 720). À refaire si l'affiche change.
const CONTOUR = 'M358.8 177C358.8 177 358.9 171.6 360 165C361.1 158.4 362.4 147.9 365.5 137.5C368.6 127.1 373 113.1 378.8 102.5C384.5 91.9 392.5 82 400 73.8C407.5 65.5 416.7 57.6 423.8 53C430.8 48.4 436 48.1 442.5 46.2C449 44.4 455.8 42.3 462.5 41.8C469.2 41.2 476.2 42 482.5 43C488.8 44 493.5 45 500 48C506.5 51 515.6 56.1 521.2 61.2C526.9 66.4 530.1 72.3 533.8 78.8C537.4 85.2 540.6 92.7 543 100C545.4 107.3 546.9 114.8 548 122.5C549.1 130.2 549.5 146.2 549.5 146.2C549.5 146.2 555.7 149.4 558 152.5C560.3 155.6 562.7 161 563.2 165C563.8 169 562.8 173.1 561.2 176.2C559.7 179.4 556.5 182.1 553.8 183.8C551 185.4 547.8 186 545 186C542.2 186 536.8 183.8 536.8 183.8C536.8 183.8 537 188 536.5 190C536 192 533.5 195.8 533.5 195.8C533.5 195.8 539.9 204.3 542 210C544.1 215.7 545.5 223.8 546 230C546.5 236.2 546.1 242.1 545 247.5C543.9 252.9 541.1 258.2 539.5 262.5C537.9 266.8 535.5 273 535.5 273C535.5 273 544.9 279.8 550 282.5C555.1 285.2 561.8 286.9 566.2 289.5C570.8 292.1 577 298 577 298C577 298 567.5 302 567.5 302C567.5 302 580.3 313.7 586.2 320C592.2 326.3 603 339.8 603 339.8C603 339.8 609.9 340.1 612.5 342C615.1 343.9 618 348.6 618.8 351.2C619.5 353.9 618.5 356.1 617 358C615.5 359.9 613.3 361.3 610 362.5C606.7 363.7 597 365 597 365C597 365 599.8 376.8 601 382.5C602.2 388.2 604 399.5 604 399.5C604 399.5 615.7 405.8 622.5 410C629.3 414.2 638.8 420.3 645 425C651.2 429.7 655.8 434.5 660 438C664.2 441.5 665.8 442.7 670 445.8C674.2 448.8 681 452.6 685 456.2C689 459.9 691.8 463.5 693.8 467.5C695.7 471.5 696.5 474.9 696.8 480C697 485.1 695.2 498.2 695.2 498.2C695.2 498.2 711.9 489.9 720 485C728.1 480.1 737.1 473.2 743.8 469C750.4 464.8 754 463.3 760 460C766 456.7 774.6 451.5 780 449C785.4 446.5 788.1 445.5 792.5 445.2C796.9 445 802.1 445.7 806.2 447.5C810.4 449.3 814.7 452.5 817.5 456.2C820.3 460 822.2 465.6 823 470C823.8 474.4 822.9 479.2 822.2 482.5C821.6 485.8 819.8 482.1 819 490C818.2 497.9 817.8 517.2 817.5 530C817.2 542.8 817 567 817 567C817 567 825.7 571.5 830 571.5C834.3 571.5 842.8 567.2 842.8 567.2C842.8 567.2 842.3 557 842.5 552.5C842.7 548 842.8 543.5 844 540.5C845.2 537.5 846.2 535.8 850 534.2C853.8 532.8 867 531.5 867 531.5C867 531.5 864.1 523.9 862.5 520C860.9 516.1 858.5 511 857.5 508C856.5 505 856.2 502 856.2 502C856.2 502 861.2 507 863.8 509.5C866.3 512 871.8 517 871.8 517C871.8 517 875 511.2 876.2 507.5C877.5 503.8 879.1 498.8 879.5 495C879.9 491.2 879.2 488.5 878.5 485C877.8 481.5 877 477.3 875.5 473.8C874 470.2 869.5 463.8 869.5 463.8C869.5 463.8 876.3 470.2 879 473.8C881.7 477.3 883.9 481 885.5 485C887.1 489 888.6 493.3 888.5 497.5C888.4 501.7 886.6 506 885 510C883.4 514 880.3 517.7 878.8 521.2C877.2 524.8 875.5 531.2 875.5 531.2C875.5 531.2 885.6 533 889.5 534.5C893.4 536 896.8 537.8 898.8 540.5C900.7 543.2 901 551 901 551C901 551 909.7 549.7 912.5 550.2C915.3 550.8 918 554.5 918 554.5C918 554.5 929.5 553.3 935 554C940.5 554.7 947.2 556.2 951.2 558.8C955.3 561.3 959.2 569.5 959.2 569.5C959.2 569.5 969.9 574.7 973.8 577.5C977.6 580.3 980.7 583.3 982.5 586.2C984.3 589.2 985.1 592.1 984.8 595C984.4 597.9 983.8 600.8 980.5 603.8C977.2 606.8 970.9 610.5 965 613C959.1 615.5 952.9 617.1 945 618.5C937.1 619.9 924.7 621 917.5 621.5C910.3 622 902 621.5 902 621.5C902 621.5 900.7 637.8 900.5 647.5C900.3 657.2 900 671.9 901 680C902 688.1 906.2 696.2 906.2 696.2C906.2 696.2 922.7 699.6 930 703.8C937.3 707.9 950 721 950 721C950 721 825 721 825 721C825 721 828.8 707 832.5 702.5C836.2 698 841.3 695.8 847.5 694.2C853.7 692.7 869.5 693 869.5 693C869.5 693 875.7 685.1 877.5 677.5C879.3 669.9 879.9 656.8 880.5 647.5C881.1 638.2 881 621.5 881 621.5C881 621.5 867.2 619.4 860 617.5C852.8 615.6 845 613 837.5 610C830 607 815.2 599.2 815.2 599.2C815.2 599.2 798.4 617 790 625.5C781.6 634 774.2 641.9 765 650.5C755.8 659.1 744.2 668.7 735 677C725.8 685.3 717.2 693.2 710 700.5C702.8 707.8 692 721 692 721C692 721 301.2 721 301.2 721C301.2 721 289 714.8 282.5 710.5C276 706.2 267.3 700.5 262.5 695C257.7 689.5 256.7 686.2 253.8 677.5C250.8 668.8 247.4 653.8 245 642.5C242.6 631.2 241.2 621.7 239.5 610C237.8 598.3 236.5 588.3 235 572.5C233.5 556.7 231.6 532.9 230.5 515C229.4 497.1 228.6 482.5 228.5 465C228.4 447.5 229.2 423.1 230 410C230.8 396.9 231.4 392.1 233.2 386.2C235.1 380.4 237.8 378.2 241.2 375C244.7 371.8 249 369 253.8 367C258.5 365 262.3 364.1 270 363.2C277.7 362.4 293.7 362.1 300 361.8C306.3 361.4 308 361 308 361C308 361 300.2 358.4 297.5 356.5C294.8 354.6 292.5 351.6 291.5 349.5C290.5 347.4 289.7 345.3 291.5 343.8C293.3 342.2 302.5 340.2 302.5 340.2C302.5 340.2 305.6 337.5 310 332.5C314.4 327.5 329 310 329 310C329 310 329 306 329 306C329 306 334.5 299.7 340 296.2C345.5 292.8 362 285.5 362 285.5C362 285.5 358.3 275.5 356.2 270C354.2 264.5 351.1 258.8 349.5 252.5C347.9 246.2 346.8 239.2 346.5 232.5C346.2 225.8 346.9 217.8 347.8 212.5C348.6 207.2 351.5 200.5 351.5 200.5C351.5 200.5 348.7 195.3 348.5 192.5C348.3 189.7 348.5 186.3 350.2 183.8C352 181.2 358.8 177 358.8 177ZM484.5 102C484.5 102 491.4 97.7 495 97.8C498.6 97.8 502.5 99.8 506.2 102.5C510 105.2 514.2 109.6 517.5 113.8C520.8 117.9 524 122.7 526.2 127.5C528.5 132.3 530.2 138.9 531.2 142.5C532.3 146.1 532.8 149 532.8 149C532.8 149 526.8 152.3 525 155C523.2 157.7 522.2 165 522.2 165C522.2 165 518.7 158.8 516.2 155C513.8 151.2 510.6 145.6 507.5 142.5C504.4 139.4 500.4 138.5 497.5 136.2C494.6 134 492 131.9 490 128.8C488 125.6 486.6 120.8 485.2 117.5C483.9 114.2 481.9 111.8 481.8 109.2C481.6 106.7 484.5 102 484.5 102Z';

const etoile = (x, y, r, a = 0) => `M${Array.from({ length: 10 }, (_, i) => { const t = (i * Math.PI) / 5 - Math.PI / 2 + a, q = i % 2 ? r * 0.46 : r; return `${(x + q * Math.cos(t)).toFixed(1)} ${(y + q * Math.sin(t)).toFixed(1)}`; }).join('L')}Z`;

// les étoiles gaufrées, au-dessus du fauteuil : x, y, rayon, angle
const CIEL = [[232, 66, 30, 0.1], [160, 128, 13, -0.2], [264, 158, 17, 0.35], [196, 214, 22, -0.1], [270, 268, 11, 0.2], [150, 40, 9, 0.4], [226, 318, 14, 0.05]];

export default function BilletB({ gagne, poster, onWatch, onLater }) {
    const [image, setImage] = useState(!!poster);
    const [ouvert, setOuvert] = useState(false);
    const boite = useRef(null), minuterie = useRef(0);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); return () => clearTimeout(minuterie.current); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onLater(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);
    // la couverture s'ouvre sur l'affiche, puis le film se lance
    const lancer = () => {
        if (ouvert) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onWatch(); return; }
        setOuvert(true);
        minuterie.current = setTimeout(onWatch, 720);
    };

    return (
        <div className={`bib${ouvert ? ' is-ouvert' : ''}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bib-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="bib__lampe" aria-hidden="true" />
            <div className="bib__table" aria-hidden="true" />
            <div className="bib__livre">
                <div className="bib__tranche" aria-hidden="true"><svg viewBox="-20 -20 40 40"><path d={etoile(0, 0, 17)} /></svg></div>
                <div className="bib__pages" aria-hidden="true">{image && <img src={poster} alt="" />}</div>
                <div className="bib__plat">
                    <div className="bib__or" aria-hidden="true"><i className="bib__lueur" /></div>
                    <div className="bib__toile" aria-hidden="true" />
                    <div className="bib__cadre" aria-hidden="true" />
                    <svg className="bib__ciel" viewBox="0 0 300 380" aria-hidden="true">{CIEL.map((e, i) => <path key={i} d={etoile(...e)} />)}</svg>
                    {image && (
                        <svg className="bib__noel" viewBox="222 36 768 684" onClick={lancer} aria-hidden="true">
                            <defs><clipPath id="bib-contour"><path d={CONTOUR} clipRule="evenodd" /></clipPath></defs>
                            <path className="bib__noel-ombre" d={CONTOUR} fillRule="evenodd" transform="translate(-7 6)" />
                            <image href={poster} width="1280" height="720" preserveAspectRatio="none" clipPath="url(#bib-contour)" onError={() => setImage(false)} />
                        </svg>
                    )}
                    <div className="bib__texte">
                        <p className="bib__sur">{gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël'}</p>
                        <h2 id="bib-titre" className={gagne ? undefined : 'is-court'}><span>Le film final</span>{gagne && <> <em>est à toi</em></>}</h2>
                        <p className="bib__mot">Le Père Noël a ouvert le grand livre de décembre. C’est votre histoire qu’il raconte.</p>
                        <div className="bib__bas">
                            <button type="button" className="bib__signet" onClick={lancer}>
                                <span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                                    Regarder le film
                                </span>
                            </button>
                            <p className="bib__avec">La vidéo a du son : monte le volume.</p>
                            <button type="button" className="bib__tard" onClick={onLater}>Plus tard</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
