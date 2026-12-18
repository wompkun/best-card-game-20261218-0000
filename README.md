# ARUS REMPAH — 44 spice cards, 5 ports, 3 rival nakhoda, 4 suits, monsoon weather, 12 feats + Endless

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/wompkun/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/wompkun/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**ARUS REMPAH (Spice-Route Card Duel)** adalah duel kartu nakhoda di jalur rempah
Nusantara. Kamu berlayar dengan pinisi dari Banda Neira ke Malaka, merebut lima
pelabuhan dari tiga rival nakhoda, mengumpulkan peti rempah, dan membuka Endless
Monsoon setelah campaign selesai. Game browser statis, offline penuh, tanpa network
request — semua yang dimuat ada di bawah `game/`.

## Kedalaman

- **44 kartu unik bernama**, 11 per suit: serangan, perisai, layar/angin, awak
  penyembuh, dan pusaka. Nilai dan biaya angin terbaca besar di tiap kartu.
- **4 suit warna + bentuk**: Cengkih ▲ merah, Pala ● emas, Lada ◆ hijau,
  Kayu Manis ■ ungu — masing-masing dengan trait combo sendiri.
- **5 pelabuhan campaign** — Banda Neira, Ternate, Makassar, Batavia, Malaka —
  tiap pelabuhan dengan cuaca/musim angin yang mengubah aturan duel (abu gunung
  api, angin silang, monsun barat yang liar, suit unggulan berganti di selat berkabut).
- **3 rival nakhoda dengan AI berbeda**: Kapten Rara Api (agresif, hampir tak
  pernah bertahan), Nakhoda Bimo Karang (tembok perisai + combo suit rapi), dan
  Syahbandar Laras yang **membaca suit yang paling sering kamu mainkan** lalu
  memasang counter-nya — tangan lawan selalu terbaca di meja, jadi kamu bisa
  mengantisipasi.
- **Combo tiga sumbu**: rantai suit sama beruntun, pasang naik (nilai menaik),
  dan pasangan badai (layar lalu serangan dalam satu giliran).
- **Ekonomi angin** per giliran, nyawa + perisai kedua pihak, draft
  **boon/pusaka pelabuhan** antar pelabuhan (6 pilihan), **petunjuk pencarian**
  yang mengevaluasi seluruh tanganmu dan menjelaskan kartu terbaik, **12 feats**,
  dan mode **Endless Monsoon** bergelombang setelah campaign.
- Suara WebAudio sintetis (tanpa file audio), keyboard + mouse penuh.

## Cara main

- Klik kartu di tanganmu, atau tekan **1–7**, untuk memainkannya (bayar biaya angin 💨).
- **Enter / Space** — akhiri giliran; rival lalu memainkan kartunya satu per satu.
- **H** — petunjuk nakhoda (hint search atas tanganmu).
- **R** — ulang campaign · **E** — Endless Monsoon di layar kemenangan · **Esc** — judul.
- Menang duel untuk merebut pelabuhan dan peti rempahnya, pilih pusaka, lalu
  berlayar ke pelabuhan berikutnya. Kalah = kapal karam (layar kekalahan), bisa
  langsung berlayar lagi.

## Cara menjalankan

```sh
python3 -m http.server -d game 8080
# buka alamat lokal yang tercetak, lalu klik "Berlayar!"
```

Tes aturan/AI/determinisme:

```sh
node --test tests/game.test.mjs
```

Screenshot deterministik (`?shot=title|play|deep|win&seed=7`) diambil ulang dengan:

```sh
node tools/shots.mjs
```

Hand-in make.fun (menyalin `game/` + `screenshots/` dan menulis `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Struktur

Satu tugas tiap file: `game/src/config.js` (suit/kartu/pelabuhan/rival/boon/feat),
`rng.js` (seeded), `state.js`, `rules.js` (combo/damage/cuaca), `ai.js` (3 rival +
hint search), `audio.js`, `input.js`, `render.js` (kartu DOM besar), `shots.js`
(state screenshot deterministik), `main.js` (wiring). `main.ts` di root adalah
program hand-in; `vendor/makefun-game.ts` adalah library make.fun yang di-vendor.

<sub>Entered on [make.fun](https://make.fun/?ref=jk303ka9&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
