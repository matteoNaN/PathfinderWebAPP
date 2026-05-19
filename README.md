# Simulatore di Combattimento D&D

Un simulatore di combattimento 3D interattivo per Dungeons & Dragons, costruito con React, TypeScript, Three.js e React Three Fiber.

![React](https://img.shields.io/badge/React-19.1.0-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue) ![Three.js](https://img.shields.io/badge/Three.js-0.183-orange) ![R3F](https://img.shields.io/badge/React%20Three%20Fiber-9.5-purple) ![Vite](https://img.shields.io/badge/Vite-6.3-yellow)

## Caratteristiche Principali

- **Griglia 3D Interattiva**: 40x40 quadrati (200x200 piedi D&D standard)
- **Gestione Combattimento Completa**: Iniziativa, turni, HP, condizioni, statistiche
- **Aree Incantesimo**: Cerchi, coni, quadrati, linee con visualizzazione 3D
- **Strumenti di Misurazione**: Distanze precise per movimento e gittata
- **Dadi Integrati**: d20, d6, d8, d10 con risultati istantanei
- **Disegno su Griglia**: Penna, evidenziatore, gomma per annotazioni tattiche
- **Salvataggio/Caricamento**: Encounters persistiti in localStorage
- **Tutorial Interattivo**: Guida completa via React Joyride
- **Completamente in Italiano**: UI e tutorial localizzati

## Quick Start

```bash
# Installazione (React 19 + react-joyride richiede legacy peer deps)
npm install --legacy-peer-deps

# Sviluppo locale
npm run dev

# Build produzione
npm run build

# Lint
npm run lint
```

Apri [http://localhost:5173](http://localhost:5173).

## Documentazione

- **[Architettura](docs/ARCHITECTURE.md)** — flusso R3F + Zustand + EventBus (canonico)
- **[Guida Completa](docs/COMPREHENSIVE_GUIDE.md)** — documentazione tecnica estesa *(in revisione: contiene riferimenti a Babylon.js da aggiornare)*
- **[Diagrammi Visivi](docs/VISUAL_DIAGRAMS.md)** — architettura e flussi *(in revisione)*
- **[Quick Reference](docs/QUICK_REFERENCE.md)** — API reference rapida *(in revisione)*

## Come Usare

### Primo Avvio
1. **Tutorial Automatico**: il sistema guida attraverso le funzionalità principali.
2. **Skip e Reset**: si può saltare e ripetere il tutorial da Settings → Tutorial.

### Gestione Combattimento
1. Aggiungi entità (PG, Mostri, PNG) dal menu combattimento.
2. Roll iniziativa → Start Combat → l'ordine turni è calcolato automaticamente.
3. Avanza i turni e traccia HP/condizioni.
4. Crea aree di effetto incantesimo con forme personalizzate.

### Controlli Principali

#### Tastiera
- **WASD / Frecce**: movimento camera
- **Q / E**: zoom in/out
- **R**: reset camera alla posizione tattica
- **M**: attiva/disattiva misurazione distanze
- **ESC**: esci dalla modalità corrente

#### Mouse
- **Click sinistro**: selezione entità / UI
- **Click destro**: menu contestuale / ridimensiona aree
- **Drag**: ruota camera / muovi entità
- **Scroll**: zoom camera

## Architettura Tecnica

```
React App (TypeScript)
├── Three.js + React Three Fiber (3D Engine)
├── @react-three/drei (OrbitControls, helpers)
├── Zustand (State Management)
├── EventEmitter3 (typed event bus per side-effects)
├── React Joyride (Tutorial)
└── Localizzazione italiana
```

Vedi [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) per il flusso dei dati e la struttura dei moduli.

### Stack Tecnologico
- **Frontend**: React 19, TypeScript 5.8, Vite 6 (SWC)
- **3D Engine**: Three.js + React Three Fiber + Drei
- **State**: Zustand
- **Eventi**: EventEmitter3 (wrapper typed)
- **Tutorial**: React Joyride
- **Styling**: CSS plain + custom properties (in transizione verso CSS Modules)
- **Deploy**: Cloudflare Workers (`wrangler.jsonc`)

## Sviluppo

### Comandi
```bash
npm run dev      # Server sviluppo (http://localhost:5173)
npm run build    # Build produzione (tsc -b && vite build)
npm run preview  # Preview build locale
npm run lint     # ESLint flat config (v9)
npm run deploy   # Alias di npm run build (asset per wrangler)
```

### Requisiti
- **Node.js**: >= 18.0.0
- **NPM**: >= 9.0.0
- **Browser**: Chrome / Firefox / Safari con WebGL 2.0

### Note sulle dipendenze
- `react-joyride@2.x` dichiara peer dep `react@15–18`, ma funziona con React 19 grazie agli `overrides` in `package.json` e all'installazione con `--legacy-peer-deps`. Verifica la presenza di una release `3.x` compatibile prima di rimuovere il workaround.

## Performance

- Modelli e mesh gestiti via R3F dichiarativo (memoization implicita dei componenti).
- Limiti raccomandati: ~20 entità simultanee, ~10 aree incantesimo contemporanee.
- Il bundle attuale è ~1.3 MB (gzip ~370 KB); ottimizzazione via code-splitting `React.lazy` è pianificata.

## Troubleshooting

**WebGL non si avvia / canvas bianco**
- Verificare WebGL 2.0 nel browser (chrome://gpu).
- Disabilitare estensioni che injectano nel DOM (Dark Reader, Google Translate) — possono rompere R3F.

**Tutorial non appare**
- Reset da Settings → Tutorial Settings, oppure rimuovere `dnd-combat-tutorial-disabled` da localStorage.

**Performance lenta**
- Ridurre numero entità simultanee.
- Disattivare FPS counter se non necessario (Advanced Settings).

### Debug
```javascript
// Console browser — sono esposti per debug:
useCombatStore.getState()    // stato combattimento corrente
```

---

*Che i vostri tiri siano sempre naturali 20.*
