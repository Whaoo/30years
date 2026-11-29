import ChoeurGame from './ChoeurGame';

// Mission du 23 décembre · « L'air de Papi » : le chœur du réveillon, édition finale (son propre classement)
export default function PapiGame(props) {
    return <ChoeurGame {...props} edition={2} />;
}
