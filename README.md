# Pat Plushies :3

A minimal web page to pat and rub Blue Archive & Sensei plushies.

## Routes

- `/0` (and `/`) — Niyaniya
- `/1` — Koharu
- `/2` — Shiroko
- `/3` — Kuroko
- `/4` — Koyuki
- `/5` — vindvdv
- `/6` — miya
- `/7` — Hina
- `/8` — Seia
- `/9` — Aoba
- `/10` — Hikari
- `/11` — Natsu
- `/12` — Nozomi

## Features

- Follows your system light/dark theme automatically (`#ffffff` / `#000000`)
- Click, tap, or press `Space` / `Enter` for a normal pat with the classic 5-frame petpet hand sprite and plushie squeeze sound (`assets/plush-squeak-*.mp3`)
- Press and drag back and forth across her head to rub/pet continuously with the PatPat "pat" voice clips (`assets/rub-pat-*.mp3`)
- Probabilistic JP student voice lines (`assets/voices/<student>/*.mp3`) for all 10 Blue Archive students (excluded on Niyaniya, vindvdv, and miya) with non-overlapping playback
- Independent pat counter per plushie persisted in `localStorage`

## Run locally

```bash
python3 -m http.server 8000
```
