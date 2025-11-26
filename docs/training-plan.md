# Trainingsprogramm – Welt/Level-Konzept (Typing/Vim/Steno)

Metapher ähnlich Angry Birds: **Welten = Lektionen**, **Level = Übungen**. Jede Übung vergibt Sterne, mindestens 1 Stern pro Übung schaltet die nächste Übung frei; wenn alle Übungen einer Welt ≥1 Stern haben, öffnet sich die nächste Welt. Sterne gehen nie verloren, können nur verbessert werden.

## Leitlinien
- Minimaler Flow: Start/Weiter per Enter; kleines Play für Audio.
- Transparenz: Sterne (0–3) + sichtbare Freischaltbedingungen (Schloss-Kacheln).
- Modular: Capabilities, Welten, Übungen und Regeln sind datengetrieben.
- Motivation: Streaks/Badges + Roadmap mit gesperrten Welten.

## Capabilities (erweiterbar, Level 0–5)
- `touch_typing`: wpm, acc, variance, stamina
- `vim_nav`: motions_known, combos_rate, acc
- `steno`: chords_acc, syllables_per_min, stamina
- Profil: { level, metrics, evidence[] }; Goals: numerische Targets pro Capability.

## Sterne-System
- 0: Ziel verfehlt (z.B. ACC < 88%)
- 1: Mindestziel (ACC ≥ 90%, Basis-WPM erreicht)
- 2: Gut (ACC ≥ 92%, Ziel-WPM erreicht)
- 3: Exzellent (ACC ≥ 95%, Ziel-WPM + X, geringe Varianz)
- Weiterkommen: jede Übung der aktuellen Welt ≥ 1 Stern; Sterne bleiben bestehen und können hochgespielt werden.

## Welten (Lektionen)
- Inhalt: (1) Explain-Komponente (eigene UI, flexibel für Text/Animation) + (2) Übungs-Set (Level).
- Freischaltung: Nächste Welt erst sichtbar/spielbar, wenn alle Level der aktuellen Welt ≥1 Stern.
- Replay: Alle abgeschlossenen Welten/Level jederzeit wiederholbar; Sterne nur aufwärts.
- Roadmap: Schloss-Kacheln für gesperrte Welten; Fortschrittsbalken/Sternensumme pro Welt.

## Übungen (Level-Typen)
- `dictation_sentence` (Audio→Text)
- `prompt_copy` (Text→Text)
- `error_focus` (bis ACC-Schwelle)
- `tempo_push` (Ziel-WPM, schnelleres TTS)
- `endurance_block` (n Sätze)
- `vim_drill`, `steno_chords`
- Exercise-Def: { capability, type, difficulty 0–5, focus (tempo/accuracy/endurance), content-tag }

## Plan-Phasen (Beispiel Typing)
1. Fundament (kurz, ACC, langsames TTS)
2. Tempo (länger, schneller)
3. Ausdauer (Serien)
4. Transfer/Mix (Audio+Text/Vim/Steno)
5. Challenge (hohes Tempo, Fehlergrenze)

Session: Warm-up (2–3) → Kern (3–5) → Cool-down (1–2) → Review.

## Progression & Regeln
- Welt-Aufstieg: alle Level ≥1 Stern + Stabilität ok (Varianz niedrig).
- Wiederholung: nur Level mit 0 Stern; freiwillig grinden für 2–3 Sterne.
- Kein Auto-Ende: Satzabschluss nur per Enter.
- Optional: Schnellaufstieg bei mehrfach 2–3 Sternen.

## Anpassungslogik (v1, hart codierbar)
- Startprofil: Typing L1 (30 WPM/90% ACC), Vim L0, Steno L0.
- Level-Auswahl: ACC < 90 → error_focus + kurze Sätze; WPM < 40 → langsames TTS; WPM > 60 & ACC > 92 → tempo_push; geringe Ausdauer → kürzere Blöcke.
- Tagesplan: Warm-up → Kern-Level pro aktiver Capability → Cool-down.

## Belohnungen
- Streaks pro Capability + global.
- Badges: WPM-/ACC-Meilensteine, Streaks, Zero-Error, 3-Sterne-Runs.
- Session-Score: gewichtetes Mittel (ACC, WPM, Stabilität, Ausdauer) + Sterne.

## Daten-Skizze
- profile: { capabilities: { name, level, metrics, evidence[] }, goals, streaks, badges }
- world (lesson): { id, capability, explain_component_id, levels[] }
- level (exercise instance): { exercise_def_id, target, stars }
- session: { capability, levels[], metrics, time, score, stars, deltas }
- exercise-def: { capability, type, difficulty, focus, content-tag }
- content-pools: Sätze/Drills mit Tags (length/difficulty/focus)

## Nächste Schritte
1) Stern-Schwellen je Capability finalisieren.
2) Welt-/Level-Liste anlegen (Explain + Level-Set) pro Capability/Level-Stufe.
3) Regel-Engine v1: Auswahl der nächsten Welt/Level aus Profil (hart codiert) + Tagesplan.
4) UI: Roadmap mit Schlössern, Sterne-Anzeige, Replay abgeschlossener Levels.
5) Settings: Profil-Presets + Zielwahl; Audio-Sprache fix Deutsch (Stand jetzt).
6) Persistenz: Streaks, Badges, Sterne, Welt-/Level-Status in lokaler DB.
