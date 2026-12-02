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
- [ ] Da far vedere a Fra

## Decisioni aperte
- Testi = BOZZA mia, da rivedere con Fra (aggiunto capitolo "02 Il taglio").
- Nome dello stile per il portfolio: "immersive scroll-driven 3D flythrough, cinematic monochrome".
- Da fare: suono d'ambiente (spento di default), loader più curato, test prestazioni su telefono vero, push GitHub.
- Lenis 1.1.0 vuole `prevent: () => false` nelle opzioni, altrimenti la rotella dà errore.

## Come provarlo
`npx http-server -p 5175 -c-1` nella cartella, poi http://localhost:5175
Debug: http://localhost:5175/?p=0.5 salta a metà percorso (p da 0 a 1).
