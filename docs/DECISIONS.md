# Decisions de disseny

Cada decisió amb la seva data. Les decisions noves s'afegeixen a sota.

## Decisions de l'usuari (2026-12-21)

| Data       | Decisió                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | Tecnologia: React + Vite + TypeScript, en format PWA (instal·lable i, més endavant, amb mode sense connexió).    |
| 2026-12-21 | Backend previst: Supabase (base de dades, autenticació i fotos). No es connecta fins a la fase 5.                |
| 2026-12-21 | Rols: administrador (gestiona usuaris i rols), editor (crea i edita qualsevol recepta), lector (només consulta). |
| 2026-12-21 | L'administrador assigna els rols.                                                                                |
| 2026-12-21 | Idioma de la interfície: català.                                                                                 |
| 2026-12-21 | En recalcular per persones, les unitats es converteixen automàticament (1.500 g → 1,5 kg).                       |
| 2026-12-21 | Reconeixement de veu amb la Web Speech API del navegador, a la fase 7. L'iPhone no és prioritari.                |
| 2026-12-21 | Pla de fases 0 a 7 (vegeu `ESTAT_FASES.md`).                                                                     |

## Decisions tècniques de la fase 0 (2026-12-21)

Preses per Claude durant la fase 0. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                        | Motiu                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | PWA amb la llibreria `vite-plugin-pwa` (genera el manifest i el service worker amb Workbox).                                   | És l'eina estàndard per fer PWA amb Vite. Es fa servir també a la fase 6 (mode sense connexió).                                  |
| 2026-12-21 | El service worker s'actualitza sol (`registerType: 'autoUpdate'`).                                                             | L'usuari no ha de fer res quan hi ha una versió nova; n'hi ha prou de tancar i tornar a obrir l'app.                             |
| 2026-12-21 | Proves amb Vitest + Testing Library (`@testing-library/react`, `@testing-library/jest-dom`) i `jsdom` com a navegador simulat. | Són les eines habituals per provar components React amb Vitest.                                                                  |
| 2026-12-21 | TypeScript fixat a la versió 6.0 (no la 7, que és la que porta per defecte la plantilla de Vite).                              | `typescript-eslint` (necessari per revisar el codi TypeScript amb ESLint) només admet fins a la 6.0. Es pot pujar quan l'admeti. |
| 2026-12-21 | La plantilla de Vite porta `oxlint`; s'ha substituït per ESLint, tal com demanava l'especificació.                             | Requisit de l'especificació.                                                                                                     |
| 2026-12-21 | `npm run lint` revisa el codi (ESLint) i també el format (Prettier en mode comprovació). `npm run format` corregeix el format. | Així una sola ordre detecta tots dos tipus de problemes.                                                                         |
| 2026-12-21 | Icones provisionals: quadrat terracota (#b5462b) amb les lletres «RVG». Mides 192, 512, 512 «maskable» i 180 (iPhone).         | Provisionals; es poden canviar per un disseny definitiu.                                                                         |
| 2026-12-21 | Colors base: terracota (#b5462b) com a color principal i crema (#fff8ef) com a fons.                                           | Provisionals, pensats per a un receptari. Es poden canviar.                                                                      |
| 2026-12-21 | `.env.example` amb les variables `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`, buides.                                       | Deixa preparat on aniran les claus de la fase 5.                                                                                 |

## Publicació (2026-12-21)

| Data       | Decisió                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | L'app es publica a Vercel, a https://receptari-valles-gispert.vercel.app, amb publicació automàtica cada vegada que es puja un canvi a `main`. |
