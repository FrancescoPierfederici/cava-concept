# CAVA – appunti (aggiornato 2026-12-02)

## Cos'è
Concept per il portfolio: studio di scultura in marmo INVENTATO ("Cava", Monte Pallido, dal 1621).
Volo 3D continuo allo scroll stile igloo.inc: dall'alto della cava nella foschia → giù tra i gradoni →
galleria scavata nella parete → sala sotterranea a pilastri con 3 sculture → finale "Prenota una visita".
Brief generale dei gusti di Fra: ../prossimo-sito/BRIEF.md

## Stato
- [x] v2: percorso lungo (canalone ~350 m, gola, monoliti, galleria 60 m, sala 145 m).
- [x] v3 (2026-12-02, richieste di Fra): pietra realistica con texture fotografiche Poly Haven CC0
      (marble_rock_01 sui blocchi, marble_cliff_05 a terra) proiettate in triplanar (js/stone.js) +
      blocchi deformati per togliere l'effetto "Blender". Statue vere scansionate (statua gotica,
      testa di leone, cavallo rampante, busto finale che emerge dal blocco grezzo) vestite di marmo.
      Licenze in assets/LICENZE.md.
- [x] Testi: visibili SOLO mentre sono fermi (sticky), legati allo scroll in entrambi i sensi.
      Contatore in alto al centro. Test automatico severo (ogni parola visibile contro ogni altra, logo e
      contatore inclusi) su 1920x1080, 1440x900, 1280x650, 390x844, in giù e in su, anche veloce: 0 sovrapposizioni.
- [x] Refresh: riparte sempre dall'alto; la scritta del caricamento è allineata a quella vera (niente salto).
- [x] v4 (2026-12-02): suono d'ambiente generato dal browser (js/sound.js, nessun file audio): vento fuori,
      rombo + gocce con eco dentro. Spento di default, pulsante "Suono" in alto a destra.
- [x] Loader nuovo: "Cava" sale da sotto (stessa posizione della scritta vera), barra sottile + contatore.
- [x] Qualità adattiva: se fa meno di 45 fps per due misure di fila abbassa la risoluzione (fino a 0.7, poi
      spegne il bloom). ?fps nell'indirizzo mostra il contatore.
- [x] Vento iniziale rifatto: rumore rosa, raffiche lente, fischio lieve, entrata morbida.
- [x] Frecce ↑ ↓ in basso a destra (capitolo precedente/successivo), nascoste nel finale.
- [x] Telefono orizzontale sistemato (contatore in basso, testi compatti, finale a due colonne).
      Test automatico su 9 schermi (telefoni, orizzontale, iPad, desktop): 0 problemi, 0 errori.
- [x] README con "tutti i diritti riservati" + crediti. Pubblicato su GitHub Pages.
- [ ] Prova su telefono vero (Fra)

## Decisioni aperte
- Testi = BOZZA mia, da rivedere con Fra (aggiunto capitolo "02 Il taglio").
- Nome dello stile per il portfolio: "immersive scroll-driven 3D flythrough, cinematic monochrome".
- Lenis 1.1.0 vuole `prevent: () => false` nelle opzioni, altrimenti la rotella dà errore.

## Come provarlo
`npx http-server -p 5175 -c-1` nella cartella, poi http://localhost:5175
Debug: http://localhost:5175/?p=0.5 salta a metà percorso (p da 0 a 1). ?fps = contatore prestazioni.
Dal telefono (stessa wifi): http://<IP del PC>:5175/?fps
