# PERSONALIZE.md: every place that holds personal content

This file is the map for the person (or AI agent) making this portfolio their own.
**Every item below currently shows the original owner (Lohitha). All of it must be replaced.**

## 1. Text and links (code)

| File | What to change |
|---|---|
| `src/config/portfolio.js` | **The main file.** Name, tagline, motto, email, GitHub, LinkedIn, coding profiles, door-sign words, projects, award cards, journey, skills, contact barrels |
| `src/components/canvas/rooms/Studio/contentData.js` | Screens in the 2nd room (TVs, monitors, phones): titles, descriptions, links, image names |
| `index.html` | `<title>`, meta description, author, keywords, Open Graph/Twitter tags, and the hidden `#seo-content` block (about, skills, experience, projects, achievements, contact) |
| `src/hooks/useDocumentMeta.js` | Page title and description per room |
| `src/components/ui/ScreenReaderOverlay.jsx` | Accessibility text: heading and room descriptions |
| `src/components/canvas/corridor/CorridorDecorations.jsx` | Signatures on the two empty picture frames (search "Empty canvas") |
| `LICENSE` | Replace the "Portfolio content … Copyright (c) Lohitha" line with your name. **Keep ITom's MIT notice.** |

Room ids `gallery`, `studio`, `about` and `contact` are internal and must not change. To rename a room (for example "Achievements" → "Case Studies"), edit `ROOM_NAMES` in `portfolio.js`.

## 2. Images with personal content (`public/`)

Each texture usually has two versions: a **pencil-sketch** version (`name.webp`, black lines on white paper) and a **painted** version (`name_painted.webp`, coloured pencil), which is revealed on hover. Keep the same file names and pixel sizes, or update the paths in the config.

| Image | Size | What it is |
|---|---|---|
| `textures/corridor/avatar_anim/1.webp` … `9.webp` | 1024×1024, transparent | Owner's full-body ink avatar in the corridor (9 frames, played as a loop). Figure is centred and fills the full height. |
| `textures/entrance/avatar_window.webp` | 1024×1024, transparent | Upper body peeking into the entrance window from the bottom-right, slightly tilted |
| `textures/about/awatarnachmurce.webp` | 1781×890, transparent | Avatar (head to waist) standing behind a cloud, About room intro |
| `favico.png` | 256×256 | Round face icon |
| `og-image.webp` | 1200×630 | Link-preview image: name, role, avatar |
| `textures/gallery/<project>przod.webp` + `_painted` | 1024×2048 | Project cards. Paper frame with a project screenshot drawn in the window area `x=56, y=614, w=912, h=1290` |
| `textures/gallery/<tech>logo.webp` + `_painted` | 256×256, transparent | Tech logos on the back of the project cards (4 per project) |
| `textures/studio/tvfront_*.webp` + `_painted` | 2048×1024 / 1720×860 | TV screens. Blank frames: `tv_front.webp` (screen rect 215,123,1280,666) and `tv_front_painted.webp` (172,103,1100,576) |
| `textures/studio/monitorfront_cert*.webp` + `_painted` | 1024×512 / 2048×1024 | Monitor screens. Blank frames: `monitor_front.webp` (44,39,936,414) and `monitor_front_painted.webp` (72,67,1833,773) |
| `textures/studio/phonefront_prof*.webp` + `_painted` | 1024×2048 / 512×1024 | Phone screens. Blank frames: `phone_front.webp` (53,198,914,1651) and `phone_front_painted.webp` (20,92,449,824) |
| `textures/about/a4_*.webp` | 600×848 | Images that open when an award card is clicked (certificates, wins, coding stats) |
| `textures/about/uowyspa.webp`, `freelancewyspa.webp` | 1372×686, 1351×675, transparent | Floating islands with big white 3D block letters ("ACET", "INTERN") standing on grass. Replace the letters with your own short words (school, company, etc.). |
| `textures/about/<skill>{duzy,sredni,maly}balon.webp` + `_painted` | large 512×1024 · medium/small vary | Skill balloons with a logo printed on them. Copy the existing shape for each size. |
| `textures/corridor/doors/drzwisocial.webp` + `_painted` | 1024×2048 | Door of the 2nd room with stickers (code, "450+", "CERTS ×8") |

Generic art can stay: corridor, doors, signs, clouds, beach, barrels, map, sounds and fonts.

## 3. Check before you publish

Search the whole project (case-insensitive) for each of these. **Zero results should remain** except in this file and ITom's credit:
`Lohitha`, `Damisetti`, `Shamya`, `damisettilohitha`, `lohithadamisetti123`, `lohitha-damisetti`, `ACET`, `Aditya College`, `Technical Hub`, `PolicyGuard`, `Heatmap`, `StarCloset`, `Myntra`, `HackerRamp`, `Kakinada`, `CGPA 9.07`, `450+`, `500+`, `280+`.

Then run `npm run build`, and run `npm run dev` to check every room.
