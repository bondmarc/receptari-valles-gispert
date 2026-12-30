# Proves pendents a mà

Coses que les proves automàtiques no poden comprovar i que l'usuari ha de provar en dispositius
reals. Quan una prova estigui feta, marca-la amb [x] i anota-hi la data i el resultat.

## Camps de l'Airfryer (pendent de validació)

Abans de publicar, fes les proves 1 a 3 a la versió de prova.

- [ ] **1. Crear:** crea una recepta d'Airfryer. A un pas, posa 200 °C, 20 min, «Sacsejar» a mitja
      cocció, un programa i «Preescalfar». Desa-la: a la fitxa s'ha de veure tot a sota del text.
- [ ] **2. Valors:** comprova que hi ha les temperatures i els programes que fas servir al teu aparell.
- [ ] **3. Editar:** canvia els minuts, deixa el programa en blanc («—») i torna-la a desar.
- [ ] **4. Cuinar:** segueix una recepta d'Airfryer amb el mòbil, amb l'app publicada.

## Tipus de recepta: Normal, Thermomix i Airfryer (pendent de validació)

Abans de publicar, fes les proves 2 a 5 a la versió de prova. La 1 i la 6, amb l'app publicada.

- [ ] **1. Les receptes hi són:** obre dues o tres receptes que ja tenies. Han de sortir igual que
      abans. En editar-ne una, ha de sortir marcat «Normal».
- [ ] **2. Tipus obligatori:** toca «Nova recepta» i, sense triar tipus, «Desa la recepta». Ha de
      demanar el tipus.
- [ ] **3. Thermomix:** crea una recepta de Thermomix. A un pas, posa velocitat «Cullera», 100 °C,
      5 min i gir invers. A la fitxa s'ha de veure tot a sota del text. Compara la fletxa amb la de la
      teva màquina.
- [ ] **4. Temperatures i velocitats:** comprova que hi ha totes les que fas servir a la teva màquina.
- [ ] **5. Buscar:** a la llista, toca «Thermomix»: només n'han de sortir les de Thermomix. Marca-hi
      també una categoria.
- [ ] **6. Cuinar:** segueix una recepta de Thermomix amb el mòbil i jutja si els ajustos es llegeixen
      bé.

Resultat a la versió de prova (2026-12-28, segons l'usuari): «Està bé», tret de les temperatures: la
seva Thermomix arriba a 100 °C i després ve Varoma. S'han deixat fins a 120 °C pels models que hi
arriben, i ha demanat publicar-ho. No ha detallat els punts un per un ni el dispositiu.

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

## Fase 2 – Configurar categories i unitats (validada per l'usuari el 2026-12-21)

Fes-les al mòbil quan la fase 2 estigui publicada, i repeteix almenys la 2 i la 4 a l'ordinador. Si
a la llista de receptes no surt el botó «Configuració», tanca l'app del tot i torna-la a obrir (una
o dues vegades).

- [x] **1. Les receptes hi són:** abans de res, obre dues o tres receptes que ja tenies. Han de
      sortir senceres, amb la categoria, les quantitats i les unitats de sempre.
- [x] **2. Afegir:** toca «Configuració». A «Categoria nova» escriu «Pa» i toca «Afegeix la
      categoria». A «Unitat nova» escriu «got», al plural «gots», i toca «Afegeix la unitat». Crea
      una recepta de categoria «Pa» amb 2 gots de farina: a la fitxa hi ha de dir «2 gots».
- [x] **3. Noms repetits i buits:** afegeix la categoria «CARN»: ha de dir que ja hi ha «Carn».
      Deixa la casella buida i toca «Afegeix la categoria»: t'ha de demanar el nom.
- [x] **4. Canviar de nom:** toca ✎ al costat de «Pa», escriu «Pa i coques» i toca «Desa». A la
      llista de receptes, la recepta ha de sortir amb el nom nou.
- [x] **5. Esborrar un element en ús:** a Configuració, toca ✕ al costat de «Pa i coques». Ha de dir
      que no es pot esborrar i quantes receptes la fan servir.
- [x] **6. Esborrar un element lliure:** afegeix una categoria «Prova» i toca ✕. Amb «No,
      conserva-la» no ha de passar res; amb «Sí, esborra-la» ha de desaparèixer.
- [x] **7. Ordenar:** puja una categoria amb ▲. Toca «Nova recepta» i obre el desplegable de
      categories: ha de seguir el mateix ordre.
- [x] **8. Es conserva:** tanca l'app del tot i torna-la a obrir. Els canvis hi han de ser.
- [x] **9. Comoditat:** comprova que els botons ▲ ▼ ✎ ✕ es toquen bé amb el dit, al mòbil i a la
      tauleta.

La configuració, com les receptes, es guarda per separat a cada dispositiu fins a la fase 5.

Resultat (2026-12-21, segons l'usuari): «Ja he provat els 9 punts, funciona correctament.» No ha
detallat amb quins dispositius ho ha provat.

## Fase 3 – Fotos (validada per l'usuari el 2026-12-21)

Fes-les al mòbil quan la fase 3 estigui publicada. Comença per la 1, abans de tancar l'app.

- [x] **1. La versió nova arriba sola** (pendent des de la fase 2): sense tancar l'app del tot, torna
      a la llista de receptes amb internet. En uns segons, el text del final ha de passar a dir «les
      receptes i les fotos es guarden…». Si no canvia en un minut, apunta-ho com a error, tanca
      l'app, torna-la a obrir i continua.
- [x] **2. Les receptes hi són:** obre dues o tres receptes que ja tenies. Han de sortir senceres.
- [x] **3. Foto amb la càmera:** obre una recepta, toca «Edita» i, a «Foto del plat», «Fes una foto».
      S'ha d'obrir la càmera. Fes-la en vertical i accepta-la: ha de sortir dreta. Toca «Desa la
      recepta»: s'ha de veure gran a la fitxa i petita a la llista.
- [x] **4. Foto de la galeria:** en una altra recepta, toca «Tria una foto» i tria'n una de la
      galeria. Desa.
- [x] **5. Fotos dels passos:** afegeix una foto al pas 1, toca ▼ i desa. La foto ha d'haver baixat
      amb el seu text.
- [x] **6. Canviar i treure:** edita la recepta, toca «Tria una altra foto» i desa: s'ha de veure la
      nova. Torna a editar, toca «Treu la foto» i desa: no n'hi ha d'haver cap.
- [x] **7. Sortir sense desar:** edita una recepta amb foto, toca «Treu la foto» i després
      «Cancel·la». Tria «Sí, descarta'ls»: la foto hi ha de continuar sent.
- [x] **8. Es conserva:** tanca l'app del tot, posa el mode avió i torna-la a obrir. Les fotos s'hi
      han de veure.
- [x] **9. Recepta nova amb càmera:** crea una recepta, escriu el títol i dos passos i, sense desar,
      fes la foto amb la càmera. En tornar, el text hi ha de ser. En mòbils amb poca memòria,
      Android pot tancar l'app mentre la càmera és oberta; si et passa, apunta-ho.
- [ ] **10. Ordinador:** només hi ha d'haver «Tria una foto». Tria un fitxer i desa.
- [ ] **11. Tauleta:** mira una recepta amb fotos en vertical i en horitzontal.

Resultat (2026-12-21, segons l'usuari): «He fet les 11 proves amb el mobil i funciona be. Donc per
suposat que també funcionen a l'ordinador.»

- **Ordinador (prova 10): no provada a mà.** L'usuari suposa que funciona. Claude ho ha comprovat
  només en un navegador automatitzat (Chromium), no en un ordinador real.
- **Tauleta (prova 11): sense confirmar.** L'usuari només ha esmentat el mòbil.

## Fase 4 – Cerca i recàlcul per persones (validada per l'usuari el 2026-12-22)

Fes-les al mòbil quan la fase 4 estigui publicada, i repeteix almenys la 2 i la 5 a l'ordinador. Si a
la llista no surt la casella de cerca, espera uns segons amb internet; si no apareix, tanca l'app del
tot i torna-la a obrir.

- [x] **1. Les receptes hi són:** obre dues o tres receptes que ja tenies. Han de sortir senceres, amb
      les mateixes quantitats i fotos.
- [x] **2. Cercar:** a la casella de cerca, escriu un ingredient que tinguis en alguna recepta, sense
      accents i en majúscules (per exemple «BACALLA»). Han de sortir totes les que en porten. Prova-ho
      també amb una paraula d'un títol.
- [x] **3. Categories:** toca «Treu els filtres». Marca una categoria: només n'han de sortir les
      receptes. Marca'n una segona: han de sortir les de totes dues. Escriu ara un ingredient: només
      han de quedar les d'aquestes categories que en porten.
- [x] **4. Tornar a la llista:** amb una cerca feta, obre una recepta i toca «Totes les receptes». La
      cerca hi ha de continuar sent. «Treu els filtres» les ha de tornar a ensenyar totes.
- [x] **5. Recalcular:** crea una recepta per a 4 persones amb Farina 500 g, Llet 250 ml, Ous 3 (sense
      unitat) i Sal «Sense quantitat». A la fitxa, toca + fins a 12: hi ha de dir 1,5 kg, 750 ml i 9.
      Toca − fins a 2: 250 g, 130 ml i 1,5. La sal no ha de canviar mai.
- [x] **6. Límits:** toca − fins a 1 persona i + fins a 20. El botó s'ha de desactivar a cada extrem.
- [x] **7. No es desa:** amb les quantitats recalculades, toca «Torna a 4»: han de sortir les
      originals. Recalcula un altre cop, surt de la recepta i torna-hi a entrar: també.
- [x] **8. Arrodoniment en una recepta teva:** recalcula una recepta que coneguis bé i jutja si les
      quantitats són raonables, sobretot les petites (llevat, sal, gelatina).
- [x] **9. Comoditat al mòbil:** els botons de categoria i −/+ es toquen bé, i la tecla de cerca del
      teclat l'amaga i deixa veure els resultats.
- [x] **10. Tauleta:** mira la llista i una fitxa recalculada en vertical i en horitzontal.

Resultat (2026-12-22, segons l'usuari): «he provat els 10 punts i tot bé». No ha detallat amb quins
dispositius ho ha provat.

## Canvi de la fase 3 – Sense fotos als passos (validat per l'usuari el 2026-12-22)

Fes-les al mòbil quan el canvi estigui publicat.

- [ ] **1. Les receptes hi són:** obre una recepta que tingués fotos als passos. Hi han de ser els
      textos i la foto del plat, i cap foto als passos. Un pas que només tenia foto ha d'haver
      desaparegut.
- [ ] **2. Edició:** toca «Edita». Sota els passos no hi ha d'haver cap botó de foto. Canvia el text
      d'un pas i desa.
- [ ] **3. Foto del plat:** canvia la foto del plat i desa. S'ha de veure la nova a la fitxa i a la
      llista.

Resultat (2026-12-22, segons l'usuari): «He comprovat que ja no hi ha fotos als passos.» No ha detallat
amb quin dispositiu ni ha esmentat les proves 2 i 3 (editar un pas i canviar la foto del plat).

## Fase 5 – Receptes compartides (validada per l'usuari el 2026-12-22)

Necessites dos dispositius, per exemple el mòbil i l'ordinador. Vercel ja està configurat, segons
l'usuari (2026-12-22).

Abans de publicar, fes les proves 1, 4 i 10 a la versió de prova, amb una recepta nova amb foto. La
versió de prova té dades separades i no hi surten les receptes que ja tenies: la prova 2 només es pot
fer un cop publicada.

Resultat a la versió de prova (2026-12-22, segons l'usuari): «Ja he fet les proves. funciona bé tot.»
Eren cinc: entrar, crear una recepta amb foto, veure-la des d'una altra finestra, els permisos d'un
autor, i baixar una còpia i recuperar-ne una recepta. Les caselles de sota queden per marcar amb l'app
publicada, sobretot al mòbil.

- [ ] **1. Entrar:** obre l'app. Ha de demanar un codi. Escriu-ne un d'inventat: no t'ha de deixar
      entrar. Escriu la teva frase d'administrador: has de veure la llista, buida.
- [ ] **2. Pujar receptes:** al mòbil, «Opcions» → «Receptes d'aquest dispositiu». Marca les bones i
      puja-les. Les de prova no han de sortir a la llista general. Obre'n un parell: ingredients,
      unitats i foto han de ser els de sempre.
- [ ] **3. L'altre dispositiu:** entra a l'ordinador amb la mateixa frase. Hi has de veure les
      receptes amb les fotos.
- [ ] **4. Crear usuaris:** «Opcions» → «Usuaris». Crea un editor i un autor de prova i apunta't els
      codis.
- [ ] **5. Autor:** surt en un dispositiu i entra amb el codi de l'autor. Pot crear una recepta i
      editar-la, però a les teves no hi ha d'haver «Edita», i enlloc «Esborra».
- [ ] **6. Editor:** el mateix amb el codi de l'editor. Pot editar les teves, però no esborrar-les.
- [ ] **7. Sincronitzar:** canvia un títol a l'ordinador. Al mòbil, toca «Sincronitza»: ha de sortir
      el títol nou.
- [ ] **8. Dues persones alhora:** obre la mateixa recepta per editar als dos dispositius. Desa'n una
      i després l'altra: la segona ha d'avisar i no s'ha de desar.
- [ ] **9. Sense internet:** posa el mòbil en mode avió, tanca l'app i torna-la a obrir. Has de poder
      veure receptes i fotos. En desar-ne una, ha de dir que no hi ha connexió i conservar el text.
- [ ] **10. Còpia de seguretat:** a l'ordinador, «Opcions» → «Còpia de seguretat» → «Baixa la còpia».
      Copia el fitxer a OneDrive.
- [ ] **11. Recuperar:** esborra una recepta de prova amb foto. A «Còpia de seguretat», tria el
      fitxer: l'esborrada ha de sortir marcada. Recupera-la i comprova que torna amb la foto.
- [ ] **12. Treure l'accés:** treu l'accés a l'usuari de prova. Al seu dispositiu, en sincronitzar,
      ha de tornar a demanar el codi.

Resultat amb l'app publicada (2026-12-22, segons l'usuari): «Al mòbil ha anat bé.» Se li havia demanat
entrar, pujar les receptes del mòbil i consultar-les en mode avió. No ha detallat els punts un per un i
per això les caselles queden sense marcar.

Més proves (2026-12-22, segons l'usuari), amb una familiar que té un Android:

- Editor: «He provat amb una familiar Editor, funciona.»
- Sincronització: ella ha creat una recepta i l'usuari la veu al seu dispositiu.
- Còpia de seguretat: «He fet la còpia de seguretat i funciona bé.» No ha dit si l'ha guardada a
  OneDrive ni si n'ha recuperat cap recepta amb l'app publicada (a la versió de prova, sí).

No consta que s'hagin provat a mà la 8 (dues persones alhora), la 12 (treure l'accés) ni cap iPhone.
Claude només ha comprovat la 8 i la 12 amb proves automàtiques o en un navegador automatitzat.

## Marcar els passos fets (pendent de validació)

Fes-les al mòbil quan el canvi estigui publicat.

- [ ] **1. Marcar i desmarcar:** obre una recepta amb passos i toca la casella del pas 1. Ha de sortir
      el tic i el text més clar. Torna-la a tocar: s'ha de desmarcar.
- [ ] **2. Es conserva:** marca dos passos, tanca l'app del tot i torna a obrir la recepta. Hi han de
      continuar marcats.
- [ ] **3. Desmarcar-ho tot:** toca «Desmarca tots els passos», a sota de l'últim pas.
- [ ] **4. Comoditat:** comprova que la casella es toca bé amb el dit i que, en desplaçar la pantalla,
      no es marca cap pas sense voler.
- [ ] **5. L'endemà:** passat un dia de l'última marca, la recepta ha de sortir sense marcar.
