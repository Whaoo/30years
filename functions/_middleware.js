// Passe avant les adresses de public/_routes.json : cache les pages et les films avant leur heure (classement/verrou.js)
import { verrou } from '../classement/verrou.js';

export const onRequest = (context) => verrou(new URL(context.request.url)) || context.next();
