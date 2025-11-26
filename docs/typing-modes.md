# Touch-Typing Übungs-Modi (10-Finger Fokus)

Ziel: Eine wiederverwendbare Trainings-Shell mit drei Rendering-Modi (Block, Fokus, Vanishing) und einer überall einblendbaren virtuellen Tastatur mit Finger-Highlight. Übungstypen werden über Daten beschrieben; je nach Übung wird die passende Oberfläche geladen.

## Bausteine (ohne Code-Duplizierung)

- `PracticeShell`
  - Rahmen/HUD: Timer, WPM, Fehler, Fortschritt, Pausen/Restart, Settings-Drawer.
  - Hostet den jeweils aktiven View + VirtualKeyboard (optional).
- `TextEngine`
  - State: `tokens` (Array von Wörtern/Chars), `cursorIndex`, `mistakes`, `elapsedMs`, `modeState` (z.B. aktuelles Wort bei Vanish).
  - API: `loadText(source)`, `acceptInput(char)`, `rewind/reset`, `metrics()`.
  - Gibt ein View-Model an die UI zurück (kein DOM), z.B. `Projection { pre, current, post }`.
- `InputController`
  - Keyboard-Events → `TextEngine.acceptInput`.
  - Handles Pausen, BlindMode (keine Live-Fehlerfarben), optional Key-Remaps.
- `VirtualKeyboard`
  - Props: `layout` (ISO/ANSI), `highlightKey`, `highlightFinger`, `visible`.
  - Finger-Mapping zentral gehalten (z.B. `fingerMap['f'] = 'LIndex'`).
  - Kann in jedem Modus eingeblendet werden (global toggle oder per Übungsvorgabe).

## Rendering-Modi (nur Präsentation)

1) **BlockView** (Klassiker)
   - Zeigt den ganzen Absatz; Cursor läuft durch den Text.
   - Nutzt `tokens` linear, hebt `cursorIndex` + Fehler inline hervor.
   - Einsatz: lange Zitate, Code.

2) **FocusView** (Schreibmaschinen-Stil)
   - Cursor bleibt mittig, Text wandert/scrollt nach links.
   - Benötigt Sliding-Window-Projection aus `TextEngine` (z.B. 12–20 Zeichen).
   - Einsatz: N-Gramm-Drills, High-Speed (>80 WPM).

3) **VanishingWordView**
   - Zeigt genau ein Wort; nächstes erscheint erst nach korrekter Eingabe.
   - Nutzt `modeState.currentWord`, blendet Rest aus.
   - Einsatz: Vokabeln, Wortbild-Erkennung, Steno-Kürzel.

## Übungs-Definition (datengetrieben)

Beispiel (TypeScript-ähnlich):
```ts
type Mode = "block" | "focus" | "vanish";

type Exercise = {
  id: string;
  title: string;
  mode: Mode;
  text: string | string[]; // Quelle oder Token-Liste
  settings?: {
    showKeyboard?: boolean;
    highlightFingers?: boolean;
    blindMode?: boolean;
    targetWPM?: number;
    nGramSize?: number;
  };
};
```

`loadExercise(ex)`: initialisiert `TextEngine` mit `ex.text`, wählt View nach `ex.mode`, wendet Settings an und rendert via `PracticeShell`.

## Beispielhafter Komponenten-Zuschnitt (React-Skizze)

```tsx
<PracticeShell
  engine={engine}
  view={views[exercise.mode]}
  showKeyboard={exercise.settings.showKeyboard ?? true}
  renderKeyboard={(hint) => (
    <VirtualKeyboard
      layout="ISO"
      highlightKey={hint.key}
      highlightFinger={hint.finger}
    />
  )}
/>
```

Views erwarten ein neutrales Projection-Objekt:
```ts
type Projection = {
  pre: Token[];
  current: Token;
  post: Token[];
  errors: number;
};
```

`TextEngine` liefert je Modus passende Projektionen:
- Block: gesamte Token-Liste mit Markern.
- Focus: nur Window (`preTail`, `current`, `postHead`).
- Vanish: `current` = aktuelles Wort, `post` leer.

## Finger-Highlight (zentral)

```ts
const fingerMap: Record<string, Finger> = {
  f: "LIndex",
  j: "RIndex",
  // ...
};
```
`VirtualKeyboard` bekommt vom Controller `highlightKey` + `fingerMap[key]` und färbt Taste und Finger-Silhouette.

## Iterationsplan

1) Modell & Interfaces fixieren (`Exercise`, `Projection`, `TextEngine`-API, `fingerMap`).
2) `PracticeShell` + `VirtualKeyboard` bauen.
3) BlockView implementieren und mit Engine verdrahten.
4) FocusView + VanishWordView auf derselben Engine aufsetzen (nur Rendering unterscheidet sich).
5) Settings/Übungen: JSON/YAML/TS-Liste, `loadExercise` orchestriert alles.

Dieses Dokument kann direkt von einer LLM-CLI genutzt werden, um die passenden Dateien und Komponenten zu erzeugen, ohne Code zu duplizieren.
