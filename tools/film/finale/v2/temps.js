// v2 du film du 25 : « le livre animé du Père Noël ». Toute l'animation dépend de ce tableau et de lui seul.
// Quand les vraies voix arrivent : remplacer `duree` (en secondes) par la durée du MP3 (+ la respiration voulue), puis relancer le rendu.
//   node v2.cjs film        (voir v2.cjs)
const TEMPS = [
  { duree: 6.125, texte: 'Ho, ho, ho… Approchez. Il fait meilleur près du feu.', scene: 'Le feu, le fauteuil, le gros livre sur les genoux' },
  { duree: 1.8333, texte: 'Je vais vous faire un aveu.', scene: 'La couverture de près : « Décembre », lettres dorées' },
  { duree: 5.3333, texte: 'Le premier décembre, quand l’Étoile s’est brisée, je me suis dit : C’est fichu.', scene: 'Le grand sapin se dresse ; l’Étoile éclate en 24 éclats de papier doré' },
  { duree: 2.8333, texte: 'Vingt-quatre éclats, tout un archipel…', scene: 'La carte de l’archipel ; 24 points dorés s’allument' },
  { duree: 4.1667, texte: '…et pour les chercher, un manchot haut comme trois pommes.', scene: 'Flocon se lève de la page, à côté de trois pommes empilées' },
  { duree: 6.4583, texte: 'J’avais oublié un détail. Derrière ce manchot… il y avait vous.', scene: 'Des dizaines de manchots se dressent derrière lui, rang après rang' },
  { duree: 6.5, texte: 'Chaque matin, à neuf heures, une porte s’ouvrait. Et chaque matin, vous étiez là.', scene: 'Le calendrier de l’Avent : 18 portes, une horloge sur 9 h' },
  { duree: 3.5417, texte: 'Vous avez dévalé le lac gelé, le bec dans le vent.', scene: 'Le bobsleigh sur un lac de papier glacé' },
  { duree: 4.125, texte: 'Tenu tête au Yéti, qui grognait surtout parce qu’on ne l’invitait jamais.', scene: 'Le Yéti bougon ; une invitation vide tombe à ses pieds' },
  { duree: 2.4167, texte: 'Livré tout un village avant minuit,', scene: 'Les maisons se déplient, minuit moins une, le traîneau passe' },
  { duree: 2.75, texte: 'empilé des bonshommes jusqu’à l’aurore,', scene: 'Une tour de bonshommes monte jusqu’à l’aurore en papier' },
  { duree: 3.5, texte: 'et défendu le sapin comme si c’était le vôtre.', scene: 'Flocon devant un sapin, des yeux rouges dans les bois' },
  { duree: 5.5, texte: 'Au port, vous avez endormi les grincheux, sauvé les colis, et mené la farandole…', scene: 'Le port : grincheux et « Z », colis, la farandole démarre' },
  { duree: 6.5, texte: 'cinquante fois de suite, pour certains. Oui, oui. Je vois tout. C’est mon métier.', scene: 'La farandole tourne encore et encore ; les lunettes passent, clin d’œil' },
  { duree: 11.3333, texte: 'Et un éclat après l’autre, sans vous en rendre compte, vous avez remonté tout l’archipel. Jusqu’au nord. Jusqu’au fort. Jusqu’à lui.', scene: 'La carte : un chemin doré vers le nord, trois arrêts, puis une ombre immense' },
  { duree: 4.0833, texte: 'Le Golem. Celui qui avait soufflé l’Étoile.', scene: 'Le Golem se dresse, plus haut que le livre' },
  { duree: 3.7917, texte: 'Vous savez pourquoi ? Parce qu’il était seul.', scene: 'Le Golem seul sur une page vide, la neige, il baisse la tête' },
  { duree: 5.6667, texte: 'Et vous, au lieu de le battre… vous lui avez gardé une place à table.', scene: 'La longue table, une grande chaise vide au bout ; le Golem s’y assoit' },
  { duree: 6.6667, texte: 'Regardez-la, maintenant. Elle brille. C’est vous qui avez fait ça.', scene: 'L’Étoile recollée s’élève hors du livre et inonde la pièce' },
  { duree: 6.1667, texte: 'Allez… let’s cook 2027 ! Ho, ho, ho !', scene: 'Le livre se referme d’un coup, le feu s’emballe, le noir' },
];
{ let t = 0; for (const b of TEMPS) { b.debut = t; t += b.duree; b.fin = t; } }
const DUREE = TEMPS[TEMPS.length - 1].fin;
