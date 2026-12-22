# Receptari Vallès Gispert

App web familiar (PWA) per crear i consultar receptes de cuina. Estat actual: **fase 5 pendent de validació** (receptes compartides amb la família). Vegeu `docs/ESTAT_FASES.md`.

## Què cal tenir instal·lat

- [Node.js](https://nodejs.org) versió 22.13 o superior (recomanat: la darrera versió LTS).

## Arrencar l'app en local

1. Obre un terminal a la carpeta del projecte.
2. Instal·la les dependències (només el primer cop): `npm install`
3. Arrenca l'app: `npm run dev`
4. Obre al navegador l'adreça que surt al terminal (normalment http://localhost:5173).
5. Entra amb el codi `administrador-de-prova-local`. Les dades de prova es guarden a la carpeta
   `.dades-locals` i no tenen res a veure amb les de la família.
6. Per aturar-la, prem `Ctrl + C` al terminal.

## Provar la versió instal·lable (PWA)

1. `npm run build`
2. `npm run preview`
3. Obre http://localhost:4173 amb Chrome o Edge i fes clic a la icona d'«Instal·la» de la barra
   d'adreces.

## Configuració a Vercel

L'app publicada necessita dues coses al projecte de Vercel:

- Un espai **Blob** amb accés **Private**, connectat al projecte (apartat Storage).
- La variable `CODI_ADMINISTRADOR` (apartat Environment Variables): una frase de 20 caràcters o més,
  que és el codi de l'administrador. Mai no s'ha d'escriure al repositori. **Si es canvia, els codis
  de tota la família deixen de funcionar** i se n'han de crear de nous; les receptes no es perden.

Després de canviar-ne alguna, cal tornar a publicar l'app.

## Altres ordres

- `npm test`: proves automàtiques.
- `npm run lint`: revisió del codi i del format.
- `npm run format`: corregeix el format automàticament.

App publicada: https://receptari-valles-gispert.vercel.app (es publica sola des de `main`).

Més informació per a qui desenvolupi: `CLAUDE.md` i la carpeta `docs/`.
