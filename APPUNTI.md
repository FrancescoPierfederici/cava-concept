# CAVA – appunti (aggiornato 2026-12-02)

## Cos'è
Concept per il portfolio: studio di scultura in marmo INVENTATO ("Cava", Monte Pallido, dal 1621).
Volo 3D continuo allo scroll stile igloo.inc: dall'alto della cava nella foschia → giù tra i gradoni →
galleria scavata nella parete → sala sotterranea a pilastri con 3 sculture → finale "Prenota una visita".
Brief generale dei gusti di Fra: ../prossimo-sito/BRIEF.md

## Stato
- [x] Prima prova funzionante: index.html, css/style.css, js/main.js, js/world.js, js/marble.js
      Three.js 0.187 + GSAP 3.12.5 + Lenis 1.1.0 da CDN (unpkg/esm.sh). Tutto generato dal codice, zero immagini.
      Marmo procedurale (venature calcolate nel mondo), nebbia chiara fuori → buio dentro, testi che cambiano colore,
      contatore "Quota" / "Roccia sopra di te", capitoli, polvere, bloom + grana + vignetta.
- [ ] Da far vedere a Fra

## Decisioni aperte / da migliorare
- Testi = BOZZA mia, da rivedere con Fra.
- Esterno ancora un po' piatto e "a mattoncini": servono pareti più irregolari, luce più drammatica.
- Sculture semplici (forme astratte generate): valutare modelli più ricchi.
- Mobile: i testi in basso toccano il contatore.
- Da fare: suono d'ambiente (spento di default), loader più curato, transizione d'ingresso, test prestazioni.
- Lenis 1.1.0 vuole `prevent: () => false` nelle opzioni, altrimenti la rotella dà errore.

## Come provarlo
`npx http-server -p 5175 -c-1` nella cartella, poi http://localhost:5175
Debug: http://localhost:5175/?p=0.5 salta a metà percorso (p da 0 a 1).
