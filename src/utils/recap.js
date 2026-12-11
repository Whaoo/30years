// « Le point du jour » (RecapDecembre.jsx) : vu une fois par jour et par navigateur.
// `30years:recap` = le jour de Paris (AAAA-MM-JJ) où le récapitulatif a été montré.
const KEY = '30years:recap';
const parisDate = (now) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(now);
export function recapDu(now) {
    try { return localStorage.getItem(KEY) !== parisDate(now); } catch { return false; }
}
export function recapVu(now) {
    try { localStorage.setItem(KEY, parisDate(now)); } catch { /* navigation privée */ }
}
