# CLAUDE.md – Receptari Vallès Gispert

## Què és aquest projecte

App web familiar per crear i consultar receptes de cuina. La fan servir diverses persones des del
mòbil, la tauleta i l'ordinador. És una PWA (app web instal·lable). La interfície és en català.

L'usuari responsable és enginyer de Qualitat amb poca experiència programant: explica-li les coses
en català senzill i, quan hagi de fer alguna cosa, dona-li passos concrets.

## Decisions preses (no es canvien sense que ho decideixi l'usuari)

- Tecnologia: React + Vite + TypeScript, en format PWA (instal·lable; mode sense connexió a la
  fase 6).
- Dades compartides: Vercel Blob (privat), amb un servidor propi a `api/` i `servidor/`. Supabase i
  OneDrive com a magatzem es van descartar el 2026-12-22. OneDrive només serveix per guardar-hi, a
  mà, el fitxer de la còpia de seguretat.
- Accés amb un codi personal. Rols: **administrador** (ho pot fer tot i és l'únic que esborra),
  **editor** (crea i corregeix qualsevol recepta), **autor** (crea i només corregeix les seves). De
  moment no hi ha lectors.
- Cada recepta té un tipus fix, a part de la categoria: Normal, Thermomix o Airfryer (`tipologia`). És
  el primer que es tria. Els passos de Thermomix porten velocitat, temps, temperatura i gir invers,
  tots opcionals. Els d'Airfryer, temperatura, temps, sacsejar o girar a mitja cocció, preescalfar i
  programa, també opcionals.
- Si s'afegeix un camp a les receptes, s'ha d'augmentar `FORMAT_RECEPTES` i fer que el servidor
  rebutgi les apps antigues que l'esborrarien (`desaRecepta`).
- Una sola foto per recepta, la del plat.
- Se sincronitza en obrir l'app i amb un botó. Cada dispositiu té una còpia per consultar sense
  internet; per crear i editar cal connexió fins a la fase 6.
- Idioma de la interfície: català.
- En recalcular quantitats segons el nombre de persones, les unitats es converteixen
  automàticament (per exemple, 1.500 g passa a 1,5 kg).
- Les categories i les unitats són dades desades, no valors fixats al codi. Es configuren a
  la pantalla de Configuració. Només ho pot fer l'administrador.
- Només es converteixen g↔kg i ml↔L (camp `conversio` de la unitat). Les unitats que afegeix
  l'usuari no es converteixen mai.
- Les pantalles només accedeixen a les dades a través de la interfície `src/dades/repositori.ts`
  (la implementació és `src/dades/repositoriNuvol.ts`).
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
| 5    | Codis d'accés, rols i receptes compartides                                                                                                                    |
| 6    | Editar sense connexió                                                                                                                                         |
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
3. **Mai secrets al repositori.** Les claus i contrasenyes van a Vercel (Environment Variables) o,
   en local, al fitxer `.env`, que és al `.gitignore`. Al repositori només hi ha
   `.env.example`, amb els noms de les variables i sense valors.
4. **Mantén al dia la carpeta `docs/`:**
   - `docs/DECISIONS.md`: cada decisió de disseny nova, amb la data.
   - `docs/ESTAT_FASES.md`: estat de cada fase (pendent, en curs, pendent de validació, validada).
     Una fase només passa a «validada» quan l'usuari ho confirma.
   - `docs/PROVES_PENDENTS.md`: què ha de provar l'usuari a mà en dispositius reals.

## Servidor (fase 5)

- `servidor/servidor.ts` atén totes les peticions i `servidor/operacions.ts` té els permisos i les
  regles. **Els permisos es comproven sempre al servidor**; la pantalla només amaga botons.
- Totes les dades, tret de les fotos, van en un sol fitxer. Cada canvi el llegeix, el modifica i
  l'escriu només si ningú l'ha canviat mentrestant.
- Els `import` del codi que s'executa a Vercel (`api/`, `servidor/` i el que importen de `src/`) han
  de portar l'extensió `.js`. Sense, falla només a l'app publicada.
- Límits del pla gratuït de Vercel Blob, al mes: 1 GB, 10.000 lectures, 2.000 escriptures i 10 GB de
  baixada. Si se'n supera un, l'accés es bloqueja 30 dies. Cada canvi nou ha de tenir-ho en compte.
- Producció i les versions de prova fan servir carpetes separades (`produccio` i `prova`).
- En local, `npm run dev` guarda les dades a `.dades-locals`; el codi d'administrador és
  `administrador-de-prova-local`.

## Altres criteris

- Textos de la interfície en català. Noms de components i variables, preferiblement en català
  quan sigui natural.
- Disseny responsive: comprova com a mínim 375 px (mòbil), 768 px (tauleta) i 1280 px
  (ordinador).
- Abans d'afegir una llibreria important nova, demana-ho a l'usuari.
- TypeScript està fixat a la versió 6.0 perquè `typescript-eslint` encara no admet la 7 (vegeu
  `docs/DECISIONS.md`).
