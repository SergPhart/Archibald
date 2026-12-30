# Замок Арчибальда / Archibald's Castle

Приключенческая 2D-игра: Мария и котёнок Арчи исследуют замок, решают загадки и избегают призраков. Текущая тестовая сборка содержит девять сцен, включая мост, экскурсию, подземелье и проклятую галерею.

**[Играть в браузере](https://sergphart.github.io/Archibald/)**

Игра рассчитана на компьютер с клавиатурой. Откройте ссылку в актуальном Chrome или Edge с включённым аппаратным ускорением. При первом запуске загрузка может занять больше времени; заставка остаётся на экране до готовности первой сцены.

## Управление

- A / D или ← / → — движение
- Shift — бег
- Пробел — прыжок
- C / ↓ — присесть
- E — взаимодействие (если доступно)
- R — выпустить или вернуть Арчи в рюкзак
- Tab — переключить управление между героями
- Esc — меню и выбор сцены

Для локального запуска скачайте ZIP текущей ветки main, распакуйте всю папку и откройте index.html. Все ресурсы должны оставаться на своих местах.

## Ветка

main — текущая игровая сборка для GitHub Pages. Предыдущий прототип сохранён в истории Git.

## 2026-12-28 — 11 levels and optimized sprites

The full campaign now includes the wine cellar and forgotten prison. Sprite atlases are WebP with preserved alpha, logical frame coordinates and original gameplay timings. The loading screen displays progress; Escape opens the 11-level menu.

## 2026-12-29 – 15 levels

Updated all campaign levels through the reading hall. The dining hall uses individually resized WebP animation frames with preserved logical dimensions, anchors and frame timing. Escape opens the 15-level menu.

## Campaign background preparation

Desktop campaign uses a persistent shell. Only the next scene is prepared, with gameplay and audio paused, and later stages use progression milestones. The bridge opens after Inga and one more visitor, Maria appears at 6 s. Castle gallery loads separately from its embedded shaft/dungeon. Low-memory devices use a bounded browser cache; ?ram=0 forces this fallback. Update the campaign cache version whenever shipping a new build.


## 2026-12-29 - 20 levels

The campaign expands through the laundry, living armor hall, observatory, gallery of whispers, and chimney passages. Forgotten dungeon, enchanted library shelves and reading hall are rebuilt. Scene 16 includes the washerwoman, airborne soap bubbles, a one-way copper laundry chute with a playable basket, and a water-driven counterweight puzzle. Escape opens the 20-level selector. All new scene artwork and animation atlases use optimized WebP; shared sprites remain reused. The default persistent launcher and low-memory launcher support all 20 levels.

Direct desktop level test: https://sergphart.github.io/Archibald/game/MEMORY.html?level=16

Post-release sprite density audit: 422 frames across 21 animation atlases and 13 oversized static sprites were reduced to display-appropriate dimensions; logical frame dimensions, anchors, timing, alpha and gameplay remain unchanged. The updated prefetch list uses exact published Git blob sizes.

## 2026-12-30 - 22 levels

Two shared-asset minecart bonus routes, each about three minutes. Hold Down to avoid beams, signs, and stalactites; a hit restarts the ride. Select levels 21 and 22 in the Escape menu.
