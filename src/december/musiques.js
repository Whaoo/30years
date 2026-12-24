// « Beesong du jour » (demande du commanditaire, 23/12) : une ligne par jour de décembre, avec le numéro du morceau sur chaque service.
// Une ligne en moins : pas de carte ce jour-là. Un service en moins : pas de bouton pour lui (Deezer est nécessaire à l'extrait).
//   Deezer  : deezer.com/track/62710442                    → '62710442'
//   Spotify : open.spotify.com/track/0bYg9bo50gSsH3LtXe2SQn → '0bYg9bo50gSsH3LtXe2SQn'
//   YouTube : youtube.com/watch?v=yXQViqx6GMY              → 'yXQViqx6GMY'
//   format  : la forme du clip YouTube, 16 / 9 si rien n'est écrit (4 / 3 pour les vieux clips), pour ne pas avoir de bandes noires
export const MUSIQUES = {
    24: { titre: 'All I Want for Christmas Is You', artiste: 'Mariah Carey', deezer: '62710442', spotify: '0bYg9bo50gSsH3LtXe2SQn', youtube: 'yXQViqx6GMY', format: 4 / 3 }
};

export const lienMusique = {
    deezer: (id) => `https://www.deezer.com/track/${id}`,
    spotify: (id) => `https://open.spotify.com/track/${id}`,
    youtube: (id) => `https://www.youtube.com/watch?v=${id}`
};
export const lecteurMusique = {
    deezer: (id) => `https://widget.deezer.com/widget/dark/track/${id}?tracklist=false`,
    spotify: (id) => `https://open.spotify.com/embed/track/${id}?utm_source=generator&theme=0`,
    youtube: (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`
};
// l'image du clip, chez YouTube : demandée seulement quand on ouvre le clip
export const afficheClip = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
