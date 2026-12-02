// Les solutions des niveaux : des ordres datés [tic, manchot, rôle] (tic = 1/20 s depuis le début du niveau ;
// manchot = rang de sortie de la trappe, 0 pour le premier). Les mêmes ordres valent pour le niveau en miroir
// et pour tous les nombres de manchots du niveau : node tools/mings/verifier.mjs les rejoue toutes.
export const SOLUTIONS = {
    'pas-a': [[79, 0, 'pelle']],
    'pas-b': [[46, 0, 'pelle'], [133, 0, 'pelle']],
    'chenal-a': [[124, 0, 'escalier'], [127, 1, 'halte'], [230, 1, 'halte']],
    'chenal-b': [[118, 0, 'escalier'], [121, 1, 'halte'], [214, 0, 'escalier'], [320, 1, 'halte']],
    'roche-a': [[102, 0, 'pioche'], [222, 1, 'toboggan']],
    'roche-b': [[98, 0, 'toboggan'], [327, 1, 'pioche']],
    'fine-a': [[30, 0, 'planeur'], [155, 1, 'halte'], [342, 0, 'escalier'], [448, 1, 'halte']],
    'fine-b': [[30, 0, 'planeur'], [111, 1, 'halte'], [315, 0, 'escalier'], [421, 1, 'halte']],
    'sens-a': [[30, 0, 'crampons'], [376, 0, 'pioche'], [516, 5, 'pelle']],
    'sens-b': [[30, 0, 'crampons'], [455, 0, 'pioche'], [613, 9, 'toboggan']],
    'coeur-a': [[94, 1, 'halte'], [94, 0, 'escalier'], [195, 1, 'halte'], [258, 0, 'pioche'], [378, 0, 'toboggan']],
    'coeur-b': [[78, 1, 'halte'], [118, 0, 'toboggan'], [335, 0, 'escalier'], [435, 1, 'halte']],
};
