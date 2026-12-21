# Proves pendents a mà

Coses que les proves automàtiques no poden comprovar i que l'usuari ha de provar en dispositius
reals. Quan una prova estigui feta, marca-la amb [x] i anota-hi la data i el resultat.

## Fase 0 – Base (validada per l'usuari el 2026-12-21)

- [x] **Ordinador (Chrome o Edge):** l'app arrenca amb `npm run dev` i es veu el títol
      «Receptari Vallès Gispert» i el text «Fase 0 – base preparada».
- [ ] **Ordinador, mida de finestra:** fent la finestra estreta i ampla, el text es veu sencer i
      centrat, sense barra de desplaçament horitzontal.
- [x] **Ordinador, instal·lació (Chrome o Edge):** amb `npm run build` i `npm run preview`, a la
      barra d'adreces apareix la icona d'«Instal·la» i l'app s'obre en una finestra pròpia amb la
      icona «RVG».
- [x] **Mòbil Android (Chrome):** la pàgina es veu bé i es pot afegir a la pantalla d'inici.
      Provat a l'app publicada a Vercel: s'instal·la i carrega en mode avió.
- [ ] **Tauleta:** la pàgina es veu bé en vertical i en horitzontal.

Resultat (2026-12-21, segons l'usuari):

- Mòbil: s'ha instal·lat com a aplicació i carrega encara que estigui en mode avió.
- Ordinador (Edge): es veu el títol i el text, i s'obre en una finestra pròpia amb la icona RVG.
- No s'ha informat explícitament de la prova de mida de finestra ni de la tauleta; queden sense
  marcar.

L'app publicada és a https://receptari-valles-gispert.vercel.app.

## Fase 1 – Crear, editar i veure receptes (validada per l'usuari el 2026-12-21)

Obre https://receptari-valles-gispert.vercel.app. Si encara surt «Fase 0 – base preparada», tanca
l'app del tot i torna-la a obrir (una o dues vegades). Fes les proves 1 a 7 al mòbil i repeteix
almenys la 1 i la 2 a l'ordinador.

- [x] **1. Crear:** toca «Nova recepta». Escriu un títol, tria categoria, persones i dificultat.
      Afegeix «Farina», 1,5, kg, i «Sal» amb «Sense quantitat» marcat. Escriu dos passos i toca
      «Desa la recepta». S'ha de veure la fitxa amb «1,5 kg» i la sal sense quantitat.
- [x] **2. Reordenar:** toca «Edita» i, al pas 2, toca ▲. Desa. Els passos han de sortir canviats
      d'ordre.
- [x] **3. Camps obligatoris:** toca «Nova recepta» i, sense escriure res, «Desa la recepta». No
      s'ha de desar i han de quedar en vermell el títol, la categoria i la dificultat.
- [x] **4. Sortir sense desar:** en una recepta nova, escriu un títol i toca el botó «enrere» del
      mòbil. Ha de preguntar si vols sortir. Tria «No, continua editant»: el títol hi ha de ser.
- [x] **5. Les dades es conserven:** tanca l'app del tot i torna-la a obrir. La recepta hi ha de
      ser. Repeteix-ho en mode avió.
- [x] **6. Esborrar:** obre la recepta i toca «Esborra». Amb «No, conserva-la» no ha de passar res;
      amb «Sí, esborra-la» ha de desaparèixer de la llista.
- [x] **7. Comoditat al mòbil:** comprova que els botons ▲▼ i els camps es toquen bé amb el dit i
      que el teclat no tapa el que escrius.
- [x] **8. Tauleta:** crea una recepta en vertical i mira-la en horitzontal.

És normal que les receptes creades al mòbil no es vegin a l'ordinador: fins a la fase 5 es guarden
per separat a cada dispositiu.

Resultat (2026-12-21, segons l'usuari): «He provat els 8 punts, cap error, tot bé.» No ha detallat amb
quins dispositius ho ha provat.
