# Architettura — Pathfinder WebAPP

Documento canonico dell'architettura corrente. Per la storia legacy (Babylon.js) vedere `FIXES_APPLIED.md`.

## Stack

- **UI**: React 19 + TypeScript 5.8
- **Bundler**: Vite 6 + plugin SWC
- **3D**: Three.js 0.183 via `@react-three/fiber` (R3F) + `@react-three/drei`
- **State**: Zustand 5 (4 store ortogonali)
- **Eventi**: `eventemitter3` (wrapper typed in `src/Events/eventBus.ts`)
- **Tutorial**: react-joyride 2 (via `overrides` per React 19)
- **Deploy**: Cloudflare Workers (`wrangler.jsonc`)

## Struttura `src/`

```
src/
├── App.tsx                # Entry root, monta Canvas + UI
├── main.tsx               # Bootstrap React DOM
├── Components/
│   ├── Canvas/            # Layer R3F (R3FCanvas, EntityMesh, SpellAreaMesh,
│   │                      #  DrawingLayer, MeasurementLayer, FloatingTexts,
│   │                      #  CombatGrid, KeyboardControls, SceneLighting)
│   ├── Combat/            # UI combat (CombatUI, EntityCard, SaveLoadPanel,
│   │                      #  AddEntityForm, SpellAreaControlsModal, ...)
│   ├── RightMenu/         # Menu fluttuante, drawing toolbar, settings
│   ├── Tutorial/          # Joyride wrapper + settings
│   ├── UI/                # Provider dialog/toast, ConfirmDialog, PromptDialog
│   ├── Notes/             # Panel note DM
│   └── Distance/          # Display distanza misurata
├── Services/              # Layer di business logic (in refactor → Zustand)
│   ├── CombatService.ts           # Orchestrazione combat (target: rimozione)
│   ├── CombatActionsService.ts    # Dadi, attacchi, magie, danni
│   ├── SaveLoadService.ts         # Persistenza encounter su localStorage
│   ├── DrawingService.ts          # Facade sottile su drawingStore
│   ├── HealthStatusService.ts     # Solo costanti PRESET_STATUS_EFFECTS
│   └── MeasurementService.ts      # Toggle measurement mode
├── stores/                # Zustand stores
│   ├── combatStore.ts             # Entity, turni, spell areas (espansione in corso)
│   ├── drawingStore.ts            # Annotazioni e tool corrente
│   ├── measurementStore.ts        # Modalità misurazione, range indicators
│   └── sceneStore.ts              # Settings + keyboard mode + camera target
├── Hooks/
│   ├── useCombatState.ts          # Wrapper EventBus→state (target: eliminazione)
│   ├── useEntitySelection.ts      # Selezione + target acquisition
│   ├── useMeasurement.ts          # Subscription al measurementStore
│   ├── useDistance.ts             # Display distanza
│   └── useDrawingSettings.ts      # Subscription al drawingStore
├── Events/
│   └── eventBus.ts                # TypedEventEmitter con AppEventMap
├── Types/
│   ├── Combat.ts                  # CombatEntity, CombatState, SpellArea, ecc.
│   └── CombatActions.ts           # Enums azioni, danni, PRESET_WEAPONS/SPELLS
├── utils/
│   └── gridUtils.ts               # snapToGrid, worldToFeet, getSizeMultiplier
└── *.css                  # CSS plain con custom properties (in transizione a CSS Modules)
```

## Flusso dati attuale

```
User Input (Click / Drag / Key)
    │
    ▼
┌─────────────────────────────────────────────────────┐
│ Component Handler (Canvas/* o Components/*)         │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
   ┌───────────────────────────────────┐
   │ Service Method                    │
   │  - CombatService (singleton)      │
   │  - DrawingService                 │
   │  - ...                            │
   └───┬───────────────────────┬───────┘
       │                       │
       ▼                       ▼
   ┌─────────────────┐   ┌─────────────────┐
   │ _combatState    │   │ eventBus.emit() │
   │ (stato interno) │   │ (typed event)   │
   └────────┬────────┘   └────────┬────────┘
            │                     │
            │ syncFromService()   │ hook listener
            ▼                     ▼
        ┌─────────────────────────────┐
        │ Zustand store (replica)     │  ← anti-pattern in
        │  - combatStore              │     refactor (Fase 6)
        │  - drawingStore             │
        │  - measurementStore         │
        │  - sceneStore               │
        └──────────────┬──────────────┘
                       │ selector
                       ▼
            ┌──────────────────────┐
            │ React component      │
            │ re-render            │
            └──────────────────────┘
```

## Stato del refactor (rolling)

| Area | Stato | Note |
|------|-------|------|
| Cleanup stub Babylon | ✅ Completato | Eliminati 5 file legacy, snellito HealthStatus/Drawing |
| ESLint flat config | ✅ Completato | Migrazione a `eslint.config.js` v9 |
| README + docs storici | 🟡 In corso | README aggiornato; FIXES/GUIDE marcati legacy |
| Type safety (`any` → tipi reali) | ⏳ Pianificato (Fase 3) | 25 `any` rimanenti |
| Test suite (Vitest) | ⏳ Pianificato (Fase 4) | Coverage attuale 0 |
| Persistence centralizzata | ⏳ Pianificato (Fase 5) | localStorage keys hardcoded sparse |
| **Single source of truth state** | ⏳ Pianificato (Fase 6) | Zustand diventerà SSoT; CombatService da eliminare |
| CSS Modules + design tokens | ⏳ Pianificato (Fase 7) | CombatUI.css 1645 righe da splittare |
| ErrorBoundary / polish | ⏳ Pianificato (Fase 8) | |

## Convenzioni

- **EventBus** è solo per side-effects effimeri (animazioni, comandi UI imperativi). Lo state vive in Zustand.
- **Servizi** devono evolvere in moduli di funzioni pure o azioni Zustand, non classi singleton con stato.
- **Componenti R3F** vivono sotto `Components/Canvas/`; tutto il resto è DOM normale.
- **Persistence**: tutte le chiavi `localStorage` saranno centralizzate in `src/utils/persistence.ts` (Fase 5).

## Comandi

```bash
npm run dev      # Vite dev server (5173)
npm run build    # tsc -b && vite build
npm run lint     # ESLint flat config v9
npm run preview  # Preview del build
npm run deploy   # Alias build (output `dist/` per wrangler)
```
