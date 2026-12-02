# CAVA – appunti (aggiornato 2026-12-02)

## Cos'è
Concept per il portfolio: studio di scultura in marmo INVENTATO ("Cava", Monte Pallido, dal 1621).
Volo 3D continuo allo scroll stile igloo.inc: dall'alto della cava nella foschia → giù tra i gradoni →
galleria scavata nella parete → sala sotterranea a pilastri con 3 sculture → finale "Prenota una visita".
Brief generale dei gusti di Fra: ../prossimo-sito/BRIEF.md

## Stato
- [x] v2 (2026-12-02): percorso lungo il doppio. Canalone di ~350 m con gola stretta e 2 monoliti,
      luce in controluce, galleria di 60 m con costole luminose, sala di 145 m con 5 sculture
      (figura torta, anello, blocco spaccato, totem, "non finito") e blocchi a riposo lungo le pareti.
- [x] Testi: fermi a schermo (sticky) mentre la camera vola, alone morbido dietro, sfumano prima del successivo.
      Lo scroll è agganciato alle sezioni (data-t in index.html = punto del percorso). Verificato con test
      automatico: zero sovrapposizioni tra testi e con il contatore, desktop 1440 e telefono 390.
- [ ] Da far vedere a Fra

## Decisioni aperte
- Testi = BOZZA mia, da rivedere con Fra (aggiunto capitolo "02 Il taglio").
- Nome dello stile per il portfolio: "immersive scroll-driven 3D flythrough, cinematic monochrome".
- Da fare: suono d'ambiente (spento di default), loader più curato, test prestazioni su telefono vero, push GitHub.
- Lenis 1.1.0 vuole `prevent: () => false` nelle opzioni, altrimenti la rotella dà errore.

## Come provarlo
`npx http-server -p 5175 -c-1` nella cartella, poi http://localhost:5175
Debug: http://localhost:5175/?p=0.5 salta a metà percorso (p da 0 a 1).
