# CLAUDE.md – Receptari Vallès Gispert

## Què és aquest projecte

App web familiar per crear i consultar receptes de cuina. La fan servir diverses persones des del
mòbil, la tauleta i l'ordinador. És una PWA (app web instal·lable). La interfície és en català.

L'usuari responsable és enginyer de Qualitat amb poca experiència programant: explica-li les coses
en català senzill i, quan hagi de fer alguna cosa, dona-li passos concrets.

## Decisions preses (no es canvien sense que ho decideixi l'usuari)

- Tecnologia: React + Vite + TypeScript, en format PWA (instal·lable; mode sense connexió a la
  fase 6).
- Backend previst: Supabase (base de dades, autenticació i emmagatzematge de fotos). Es connecta a
  la fase 5. Abans, res de Supabase.
- Rols: **administrador** (gestiona usuaris i rols), **editor** (crea i edita qualsevol recepta),
  **lector** (només consulta). L'administrador assigna els rols.
- Idioma de la interfície: català.
- En recalcular quantitats segons el nombre de persones, les unitats es converteixen
  automàticament (per exemple, 1.500 g passa a 1,5 kg).
- Les categories i les unitats són dades desades, no valors fixats al codi. Es configuren a
  la pantalla de Configuració (fase 2). A la fase 5, només ho podrà fer l'administrador.
- Només es converteixen g↔kg i ml↔L (camp `conversio` de la unitat). Les unitats que afegeix
  l'usuari no es converteixen mai.
- Les pantalles només accedeixen a les dades a través de la interfície `src/dades/repositori.ts`
  (ara IndexedDB; Supabase a la fase 5).
- Reconeixement de veu: Web Speech API del navegador (fase 7). L'iPhone no és prioritari.

El detall i la data de cada decisió és a `docs/DECISIONS.md`.

## Pla de fases

| Fase | Contingut                                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | Base del projecte                                                                                                                                             |
| 1    | Crear, editar i veure receptes (títol, categoria, persones, dificultat de 1 a 5, ingredients amb quantitat i unitat opcionals, passos que es poden reordenar) |
| 2    | Categories i unitats configurables                                                                                                                            |
| 3    | Foto del plat (les dels passos es van treure el 2026-12-22)                                                                                                   |
| 4    | Cerca per text i per categoria, i recàlcul per persones                                                                                                       |
| 5    | Comptes, rols i sincronització amb Supabase                                                                                                                   |
| 6    | Mode sense connexió                                                                                                                                           |
| 7    | Entrada per veu                                                                                                                                               |

L'estat de cada fase és a `docs/ESTAT_FASES.md`.

## Ordres principals

| Ordre             | Què fa                                                            |
| ----------------- | ----------------------------------------------------------------- |
| `npm install`     | Instal·la les dependències (només el primer cop o si canvien)     |
| `npm run dev`     | Arrenca l'app en local per desenvolupar (http://localhost:5173)   |
| `npm test`        | Passa les proves automàtiques (Vitest)                            |
| `npm run lint`    | Revisa el codi (ESLint) i el format (Prettier)                    |
| `npm run format`  | Corregeix el format automàticament (Prettier)                     |
| `npm run build`   | Comprova els tipus (TypeScript) i genera la versió final a `dist` |
| `npm run preview` | Serveix la versió final en local (per provar la PWA)              |

## Regles de treball

1. **Una fase cada vegada.** No comencis una fase nova fins que l'anterior estigui com a
   «validada» a `docs/ESTAT_FASES.md`, llevat que l'usuari ho demani explícitament.
2. **Proves abans de dir «fet».** Després de l'últim canvi, i abans de dir que una cosa està
   feta, passa tota la bateria: `npm run lint`, `npm test` i `npm run build`. Les tres han de
   passar. A l'informe, digues si s'han executat després de l'últim canvi.
3. **Mai secrets al repositori.** Les claus i contrasenyes van al fitxer `.env`, que és al
   `.gitignore`. Al repositori només hi ha `.env.example`, amb els noms de les variables i sense
   valors.
4. **Mantén al dia la carpeta `docs/`:**
   - `docs/DECISIONS.md`: cada decisió de disseny nova, amb la data.
   - `docs/ESTAT_FASES.md`: estat de cada fase (pendent, en curs, pendent de validació, validada).
     Una fase només passa a «validada» quan l'usuari ho confirma.
   - `docs/PROVES_PENDENTS.md`: què ha de provar l'usuari a mà en dispositius reals.

## Altres criteris

- Textos de la interfície en català. Noms de components i variables, preferiblement en català
  quan sigui natural.
- Disseny responsive: comprova com a mínim 375 px (mòbil), 768 px (tauleta) i 1280 px
  (ordinador).
- Abans d'afegir una llibreria important nova, demana-ho a l'usuari.
- TypeScript està fixat a la versió 6.0 perquè `typescript-eslint` encara no admet la 7 (vegeu
  `docs/DECISIONS.md`).
