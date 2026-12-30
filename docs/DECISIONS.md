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

## Decisions de l'usuari per a la fase 1 (2026-12-21)

| Data       | Decisió                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| 2026-12-21 | A la fase 2 es podran configurar tant les **categories** com les **unitats**.                         |
| 2026-12-21 | Fins a la fase 5, les receptes es guarden només al dispositiu.                                        |
| 2026-12-21 | Categories inicials: Carn, Peix, Sopa, Amanida, Pasta/Arròs, Verdura, Postres i Altres.               |
| 2026-12-21 | Unitats inicials: g, kg, ml, L, unitat, cullerada, culleradeta i pessic, i l'opció «sense quantitat». |
| 2026-12-21 | Els passos es reordenen amb botons ▲▼. Persones d'1 a 20 i dificultat d'1 a 5.                        |

## Decisions tècniques de la fase 1 (2026-12-21)

Preses per Claude durant la fase 1. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                              | Motiu                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| 2026-12-21 | Les pantalles només coneixen la interfície `Repositori`; la implementació actual és IndexedDB, sense llibreries.                     | A la fase 5 es podrà canviar per Supabase sense refer les pantalles. |
| 2026-12-21 | Categories i unitats es desen a la base de dades el primer cop que s'obre l'app. Les receptes en guarden l'identificador, no el nom. | A la fase 2 es podrà canviar un nom sense tocar les receptes.        |
| 2026-12-21 | Són obligatoris el títol, la categoria, les persones i la dificultat. Els ingredients i els passos poden quedar buits.               | Permet desar una recepta a mitges i acabar-la després.               |
| 2026-12-21 | Un ingredient ha de portar quantitat o tenir marcat «Sense quantitat». La unitat és opcional (3 ous).                                | Evita oblidar una quantitat sense adonar-se'n.                       |
| 2026-12-21 | «1,5» i «1.5» són u i mig; «1.500» són mil cinc-cents. Es guarden com a màxim 3 decimals. No s'admeten fraccions («1/2»).            | És la manera habitual d'escriure els nombres en català.              |
| 2026-12-21 | Es demana confirmació en sortir del formulari amb canvis sense desar.                                                                | Al mòbil és fàcil tocar «enrere» sense voler.                        |
| 2026-12-21 | Navegació pròpia amb adreces `#/...`, sense llibreria.                                                                               | Només hi ha quatre pantalles.                                        |
| 2026-12-21 | Llibreria nova només per a les proves: `fake-indexeddb` (simula la base de dades del navegador).                                     | No forma part de l'app publicada.                                    |

## Decisions de l'usuari per a la fase 2 (2026-12-21)

| Data       | Decisió                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | Una pantalla de Configuració amb dues llistes, categories i unitats, per afegir, canviar de nom i esborrar.         |
| 2026-12-21 | No es pot esborrar un element en ús. L'app diu quantes receptes el fan servir.                                      |
| 2026-12-21 | Un canvi de nom s'aplica a totes les receptes.                                                                      |
| 2026-12-21 | Les categories s'ordenen amb ▲▼.                                                                                    |
| 2026-12-21 | Les unitats noves s'escalaran per persones (fase 4), però no es convertiran mai. Només es converteixen g↔kg i ml↔L. |
| 2026-12-21 | De moment, qualsevol persona pot configurar. A la fase 5, només l'administrador.                                    |

## Decisions tècniques de la fase 2 (2026-12-21)

Preses per Claude durant la fase 2. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                                                  | Motiu                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-21 | Cada unitat convertible porta el camp `conversio`, amb la família (massa o volum) i el factor (g 1, kg 1000; ml 1, L 1000). Les altres no en porten.     | La fase 4 només haurà de mirar si dues unitats són de la mateixa família.                                                                                    |
| 2026-12-21 | La base de dades del dispositiu passa de la versió 1 a la 2 en obrir l'app. Només s'afegeix `conversio` a les quatre unitats; les receptes no es toquen. | Els dispositius que ja tenen l'app conserven les dades. Conseqüència: no es pot tornar a publicar la fase 1 tal com era, perquè no sabria obrir la versió 2. |
| 2026-12-21 | Canviar el nom d'una unitat convertible en conserva la conversió. Si s'esborra i es torna a afegir, ja no es converteix (l'app n'avisa).                 | La conversió va lligada a la unitat, no al nom.                                                                                                              |
| 2026-12-21 | Les unitats tenen un plural opcional (got / gots).                                                                                                       | Les unitats inicials ja en tenien; així es llegeix «2 gots».                                                                                                 |
| 2026-12-21 | No s'admeten noms buits ni repetits, sense distingir majúscules. Els accents sí que compten. En les unitats també es compara el plural.                  | Evita dues opcions que semblin la mateixa.                                                                                                                   |
| 2026-12-21 | No es pot esborrar l'última categoria.                                                                                                                   | La categoria és obligatòria: sense cap, no es podrien crear receptes.                                                                                        |
| 2026-12-21 | En desar una recepta es comprova que la categoria i les unitats encara existeixin.                                                                       | Evita receptes òrfenes si s'esborren des d'una altra finestra.                                                                                               |
| 2026-12-21 | Les unitats no es poden ordenar; les noves van al final.                                                                                                 | La proposta aprovada només preveu ordenar les categories.                                                                                                    |

## Actualització de l'app instal·lada (2026-12-21)

L'usuari va informar que l'app del mòbil no passava a la fase 2. Decisió tècnica de Claude.

| Data       | Decisió                                                                                                                                                                                                                 | Motiu                                                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | L'app busca versions noves en obrir-se, en tornar-hi i cada hora, i es recarrega sola quan es veu la llista de receptes (`src/actualitzacio.ts`). Substitueix la decisió de la fase 0 de tancar-la i tornar-la a obrir. | Abans, la versió nova només es veia a la segona obertura completa, i tornar a l'app sense tancar-la no la buscava. No es recarrega en altres pantalles per no perdre el que s'escriu. |

## Decisions de l'usuari per a la fase 3 (2026-12-21)

| Data       | Decisió                                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | Una sola foto del plat per recepta, feta amb la càmera o triada de la galeria. Es pot canviar o treure. L'app la redueix a uns 1200 píxels (unes 200 KB). |
| 2026-12-21 | Una foto opcional per pas, en baixa resolució: uns 600 píxels (unes 60 KB).                                                                               |
| 2026-12-21 | Les fotos es guarden al dispositiu fins a la fase 5.                                                                                                      |
| 2026-12-21 | A la llista es veu una miniatura del plat; a la fitxa, la foto gran i les dels passos.                                                                    |

## Decisions tècniques de la fase 3 (2026-12-21)

Preses per Claude durant la fase 3. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                                                                  | Motiu                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | La base de dades del dispositiu passa a la versió 3: s'hi afegeix un magatzem de fotos. Les receptes no es toquen.                                                       | Es conserven les dades. Conseqüència: no es pot tornar a publicar la fase 2 tal com era, perquè no sabria obrir la versió 3. |
| 2026-12-21 | La recepta només guarda l'identificador de cada foto. Les imatges van a part, darrere de `Repositori`.                                                                   | A la fase 5 es podran passar a Supabase Storage sense refer les pantalles.                                                   |
| 2026-12-21 | De la foto del plat també es desa una miniatura de 400 píxels (30 KB com a màxim aproximat).                                                                             | La llista no ha de llegir les fotos grans.                                                                                   |
| 2026-12-21 | Recepta i fotos es desen alhora: o tot o res. En canviar o treure una foto, o esborrar la recepta, la foto antiga s'esborra.                                             | No queden fotos perdudes ocupant espai.                                                                                      |
| 2026-12-21 | Totes les fotos es converteixen a JPEG al dispositiu, sense llibreries. La còpia no conserva la ubicació ni altres dades de l'original. L'original no es guarda a l'app. | Ocupa menys i protegeix la privacitat.                                                                                       |
| 2026-12-21 | Els pesos són objectius: s'abaixa la qualitat fins a un mínim i, si una foto amb molt de detall encara el supera, es desa igualment.                                     | Evita fotos massa degradades.                                                                                                |
| 2026-12-21 | Dos botons separats: «Fes una foto» i «Tria una foto». El primer només surt en pantalles tàctils.                                                                        | Alguns Android no ofereixen la càmera des del selector de fotos.                                                             |
| 2026-12-21 | Un pas pot tenir només foto, sense text.                                                                                                                                 | No es perd la foto si el text s'escriu més tard.                                                                             |
| 2026-12-21 | Les fotos es veuen senceres a la fitxa i retallades en quadrat a la miniatura.                                                                                           | No es talla cap part del plat a la fitxa.                                                                                    |

## Decisions de l'usuari per a la fase 4 (2026-12-21)

| Data       | Decisió                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-21 | El cercador busca al títol i als ingredients, sense distingir accents ni majúscules.                                                                                           |
| 2026-12-21 | Es poden marcar una o més categories, i el filtre es combina amb el text.                                                                                                      |
| 2026-12-21 | A la fitxa hi ha un selector de persones (−/+). Les quantitats es recalculen al moment, amb conversió g↔kg i ml↔L. La recepta desada no canvia.                                |
| 2026-12-21 | Arrodoniment: g i ml de 5 en 5 per sota de 100 i de 10 en 10 a partir de 100. La resta d'unitats, de mitja en mitja. Els ingredients sense quantitat no canvien.               |
| 2026-12-22 | Canvi de l'arrodoniment: per sota de 20 g o ml, d'1 en 1 (7,5 g surt 8, no 10). De 5 en 5, l'error arribava al 33 % en llevat, sal o gelatina. La resta de la regla no canvia. |

## Decisions tècniques de la fase 4 (2026-12-21)

Preses per Claude durant la fase 4. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                  | Motiu                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-21 | Per sota de 5 g o 5 ml, s'arrodoneix de mig en mig.                                                                      | D'1 en 1, l'error encara seria gran en quantitats tan petites (1,5 g sortirien com a 2).                                       |
| 2026-12-21 | Una quantitat recalculada no baixa mai de 0,5.                                                                           | Un ingredient no pot desaparèixer. Conseqüència: 1 ou per a 6 persones, recalculat per a 1, surt com a 0,5 (l'exacte és 0,17). |
| 2026-12-21 | Amb les persones originals, les quantitats es veuen tal com es van escriure, sense arrodonir ni convertir.               | La recepta escrita és la referència.                                                                                           |
| 2026-12-21 | Els kg i els L s'arrodoneixen com els g i els ml que representen (1,234 kg són 1,23 kg).                                 | És la mateixa quantitat, escrita amb una altra unitat.                                                                         |
| 2026-12-21 | Les persones triades no es desen: en tornar a obrir la recepta, surten les originals.                                    | La recepta desada no ha de canviar.                                                                                            |
| 2026-12-21 | En recalcular, un avís recorda que el text dels passos no canvia.                                                        | Els passos poden portar quantitats i temps escrits a mà.                                                                       |
| 2026-12-21 | La cerca compara el començament de les paraules: «all» troba «alls», però no «bacallà».                                  | Menys resultats que no toquen.                                                                                                 |
| 2026-12-21 | Si s'escriuen diverses paraules, hi han de ser totes, en qualsevol ordre.                                                | Permet buscar per dos ingredients alhora.                                                                                      |
| 2026-12-21 | La cerca es conserva en obrir una recepta i tornar. Es perd en tancar l'app o si l'app es recarrega amb una versió nova. | Es poden mirar uns quants resultats sense tornar a buscar.                                                                     |

## Canvi de la fase 3: sense fotos als passos (2026-12-22)

Decisió de l'usuari: «crec que les fotos en els passos serà massa i no ho faré servir». Només es
conserva la foto del plat. Substitueix les decisions del 2026-12-21 sobre la foto opcional per pas i
sobre els passos que només tenen foto.

Decisions tècniques de Claude. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                                                                                        | Motiu                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | La base de dades del dispositiu passa a la versió 4. En obrir la versió nova, s'esborren les fotos dels passos i els passos que només tenien foto. Els textos i la foto del plat no es toquen. | No queden fotos amagades ocupant espai ni passos en blanc. Conseqüència: no es pot desfer, ni tornar a publicar una versió anterior de l'app tal com era. |

## Decisions de l'usuari per a la fase 5 (2026-12-22)

Substitueixen les del 2026-12-21 sobre Supabase i sobre el rol de lector.

| Data       | Decisió                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-22 | No es fa servir Supabase. Les receptes compartides es guarden a Vercel, on ja es publica l'app, i la còpia de seguretat a OneDrive.        |
| 2026-12-22 | Les receptes se sincronitzen en obrir l'app.                                                                                               |
| 2026-12-22 | Només l'administrador pot esborrar receptes.                                                                                               |
| 2026-12-22 | Dos tipus d'usuari més: els que creen i corregeixen qualsevol recepta, i els que creen i només editen les seves. De moment, sense lectors. |

## Decisions tècniques de la fase 5 (2026-12-22)

Preses per Claude. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                                                                                                                 | Motiu                                                                                                   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 2026-12-22 | Els dos tipus d'usuari es diuen «Editor» (corregeix les de tothom) i «Autor» (només les seves).                                                                                                                         | Noms curts; es poden canviar.                                                                           |
| 2026-12-22 | Cada persona té un codi personal, sense correu ni contrasenya. El crea l'administrador, que el pot renovar o anul·lar. El servidor només en guarda una empremta: un codi perdut no es pot consultar, se'n fa un de nou. | Cal saber de qui és cada recepta, i un codi per persona es pot anul·lar sense afectar els altres.       |
| 2026-12-22 | El codi de l'administrador és una frase de 20 caràcters o més, guardada a Vercel (`CODI_ADMINISTRADOR`). Els altres codis en depenen: si es canvia, s'han de refer tots.                                                | Un codi inventat es rebutja sense llegir les dades. Així, ningú de fora no pot gastar el límit gratuït. |
| 2026-12-22 | Els permisos es comproven al servidor.                                                                                                                                                                                  | Amagar un botó no és cap protecció.                                                                     |
| 2026-12-22 | Totes les dades, tret de les fotos, van en un sol fitxer, que només s'escriu si ningú l'ha canviat mentrestant.                                                                                                         | Obrir l'app gasta una sola lectura i dues persones que desen alhora no es perden cap canvi.             |
| 2026-12-22 | Si dues persones editen la mateixa recepta, la segona rep un avís i conserva el text a la pantalla.                                                                                                                     | No es trepitja mai la feina d'un altre sense saber-ho.                                                  |
| 2026-12-22 | Se sincronitza en obrir l'app, en tornar-hi si han passat 10 minuts i amb un botó. Només es baixen les receptes noves o canviades.                                                                                      | Deu persones que obrin l'app 10 vegades al dia són unes 3.000 lectures al mes, de les 10.000 gratuïtes. |
| 2026-12-22 | Desar una recepta amb foto nova gasta 3 escriptures de les 2.000 gratuïtes al mes; sense foto, 1.                                                                                                                       | Permet unes 600 receptes amb foto al mes.                                                               |
| 2026-12-22 | Una recepta nova conserva el mateix identificador si s'ha de tornar a desar per un tall de connexió.                                                                                                                    | No es duplica.                                                                                          |
| 2026-12-22 | Les receptes d'abans continuen al dispositiu i es pugen només les triades. Si falta una categoria o una unitat, es crea si qui puja és l'administrador.                                                                 | Les de prova no arriben al receptari compartit, i no s'esborra res.                                     |
| 2026-12-22 | La còpia de seguretat és un fitxer ZIP amb les receptes i les fotos, sense codis. En recuperar-la, es tria quines receptes; mai no se n'esborra cap.                                                                    | Es pot obrir sense l'app, i recuperar una recepta no fa perdre les noves.                               |
| 2026-12-22 | Avís a l'administrador si no hi ha cap còpia o si fa més de 30 dies de l'última.                                                                                                                                        | La còpia depèn que algú se'n recordi.                                                                   |
| 2026-12-22 | A més, el servidor guarda una còpia interna de les dades, sense fotos, abans del primer canvi de cada dia (31 fitxers que es van reescrivint).                                                                          | Xarxa de seguretat davant d'un error de l'app. No substitueix la còpia a OneDrive: és al mateix lloc.   |
| 2026-12-22 | Si un codi deixa de valer, el dispositiu amaga les receptes però no les esborra. En sortir amb el botó, sí que les esborra.                                                                                             | Un error de configuració no ha de fer perdre les còpies de tothom.                                      |
| 2026-12-22 | Llibreria nova: `@vercel/blob`, l'oficial de Vercel, només al servidor.                                                                                                                                                 | És la manera d'accedir a l'espai de dades.                                                              |

## Marcar els passos fets (2026-12-28)

Decisió de l'usuari: en consultar una recepta, cada pas porta una casella per marcar-lo i
desmarcar-lo, i així se sap per quin pas es va.

Decisions tècniques de Claude. L'usuari les pot revisar.

| Data       | Decisió                                                                                           | Motiu                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 2026-12-28 | Les marques són de cada dispositiu: no es comparteixen ni canvien la recepta.                     | Dues persones poden cuinar el mateix alhora. No gasta gens del límit gratuït de Vercel i funciona sense internet. |
| 2026-12-28 | Es conserven en sortir de la recepta o tancar l'app, i caduquen un dia després de l'última marca. | El mòbil pot tancar l'app a mitja recepta. La propera vegada que es cuini, surt neta.                             |
| 2026-12-28 | Un botó, «Desmarca tots els passos», surt quan n'hi ha algun de marcat.                           | Tornar a començar sense esperar que caduquin.                                                                     |
| 2026-12-28 | Es pot tocar la casella o el text del pas.                                                        | Més fàcil d'encertar mentre es cuina.                                                                             |
| 2026-12-28 | Es guarden al `localStorage` del navegador i no a la base de dades del dispositiu.                | No cal canviar la versió de la base de dades.                                                                     |

## Tipus de recepta: Normal, Thermomix i Airfryer (2026-12-28)

Decisions de l'usuari:

- Hi ha tres tipus de recepta, separats de les categories: Normal, Thermomix i Airfryer. És el primer
  que es tria en editar, i s'hi pot buscar.
- Els passos de Thermomix poden portar velocitat (Cullera, 1, 2… 10), temps, temperatura i gir invers,
  amb una fletxa cap a l'esquerra com la de la Thermomix.
- Les receptes normals no porten res més. Els camps de l'Airfryer es van decidir el
  2026-12-30 (vegeu més avall).

Decisions tècniques de Claude. L'usuari les pot revisar.

| Data       | Decisió                                                                                              | Motiu                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-28 | Les receptes que ja hi havia són normals. Es poden canviar editant-les.                              | Cap no es perd ni s'ha de tocar.                                                                                                                                   |
| 2026-12-28 | En una recepta nova no hi ha cap tipus marcat, i sense triar-ne un no es pot desar.                  | Evita receptes desades com a normals per descuit.                                                                                                                  |
| 2026-12-28 | Temperatures: 37 °C, de 40 a 120 °C de 5 en 5, i Varoma. Temps: fins a 99 min 59 s.                  | La màquina de l'usuari arriba a 100 °C, però la TM5 arriba a 120 °C segons el manual, i l'usuari ha decidit deixar-hi les dues. Els salts de 5 en 5 són de Claude. |
| 2026-12-28 | Els quatre ajustos són opcionals, però el pas ha de tenir text.                                      | No tots els passos fan servir la màquina.                                                                                                                          |
| 2026-12-28 | Si una recepta deixa de ser de Thermomix, en desar es perden els ajustos. L'editor avisa abans.      | Una recepta normal no ha de portar dades amagades.                                                                                                                 |
| 2026-12-28 | Es poden marcar uns quants tipus alhora i combinar-los amb les categories i el text.                 | Com les categories.                                                                                                                                                |
| 2026-12-28 | A la llista i a la fitxa surt una etiqueta només si és Thermomix o Airfryer.                         | Les normals són la majoria.                                                                                                                                        |
| 2026-12-28 | Una app oberta amb la versió antiga no pot desar canvis en una recepta que ja té tipus: rep un avís. | N'esborraria el tipus i els ajustos sense dir res.                                                                                                                 |

## Camps de l'Airfryer (2026-12-30)

Decisió de l'usuari: cada pas d'una recepta d'Airfryer pot portar temperatura, temps, sacsejar o girar
a mitja cocció, preescalfar i programa, tots opcionals. L'accessori s'escriu al text del pas.

Decisions tècniques de Claude. L'usuari les pot revisar.

| Data       | Decisió                                                                                                                           | Motiu                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 2026-12-30 | Temperatura de 40 a 240 °C, de 5 en 5.                                                                                            | Cobreix els models que deshidraten i els que arriben més amunt. L'usuari no ha dit quin model té. |
| 2026-12-30 | Temps en minuts sencers, fins a 1.440 (24 hores).                                                                                 | Deshidratar pot durar moltes hores.                                                               |
| 2026-12-30 | Programes fixos: aire calent, grill, forn, rostir, escalfar i deshidratar.                                                        | Els noms canvien segons la marca. Són orientatius, no surten de cap manual.                       |
| 2026-12-30 | L'app envia quina versió de les receptes coneix. El servidor no deixa que una d'antiga canviï una recepta amb ajustos d'Airfryer. | Els esborraria sense dir res.                                                                     |
