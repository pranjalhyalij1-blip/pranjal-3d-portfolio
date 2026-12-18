# ✏️ Make This 3D Portfolio Yours

Shared by **[@sl.devspace](https://instagram.com/sl.devspace)**
Repo: **https://github.com/lohithadamisetti123/Lohitha-sketchbook**

---

## Step 1: Turn your photo into pencil art
Upload a **full-body photo** of yourself to **ChatGPT** or **Gemini** and paste this prompt:

```
Convert this photo into a clean hand-drawn ink illustration of the same person: full body from head to shoes, standing straight and facing the camera, same face, hairstyle and outfit. Use bold black outlines with white fill, solid black for dark areas like hair and dark clothes, simple pencil-style detail lines and very light hatching for shadows. No colour, no text, no frame, no background objects. The background must be pure white or transparent, with the person centred and filling about 90% of the image height, in a tall portrait image (2:3). The style should look like a neat cartoon sketch in a hand-drawn notebook.
```

Save the image.

## Step 2: Download the code
Open **https://github.com/lohithadamisetti123/Lohitha-sketchbook**, then click **Code → Download ZIP**.

## Step 3: Let AI make it yours
Upload these 3 things to an AI agent (**Claude, Cursor, Codex, Gemini CLI or Antigravity** work best):
1. The ZIP folder
2. Your résumé (PDF)
3. Your pencil-art picture

Then paste this master prompt:

```
You are personalising a 3D portfolio website. I have attached three things: the project ZIP, my résumé, and my pencil-art picture. The site currently belongs to someone else (Lohitha). Your job is to completely remove every trace of her and rebuild it for me, using ONLY the information in my résumé. Never invent facts, numbers, links, companies or achievements, and never keep any of hers. First read PERSONALIZE.md in the project. It lists every file and image that holds personal content, so follow it item by item. In src/config/portfolio.js (the main file), contentData.js, index.html, useDocumentMeta.js, ScreenReaderOverlay.jsx, CorridorDecorations.jsx and the LICENSE content line, replace her name, role, tagline, motto, email, links, projects, certifications, achievements, stats, education, experience and skills with mine. Leave a link empty ('') if my résumé doesn't have it. Adapt the structure to my résumé: if I don't have something she has (for example coding stats or certifications) or I have different sections (for example publications, case studies, design work, research, volunteering, clients or awards), rename the rooms in ROOM_NAMES, the award cards, the studio screens and the journey islands to fit my role and content, and add or remove items to match. Don't leave empty or irrelevant sections. Then redraw every personal image listed in PERSONALIZE.md with my content, at the same file names and pixel sizes, in the same style (a black pencil-sketch version and a "_painted" coloured-pencil version): use my pencil-art picture for the 9 corridor avatar frames (transparent background, centred, full height), the window avatar, the cloud avatar, the favicon and the share image; draw my project screens on the project cards; redraw the TV, monitor and phone screens, the a4 award images, the tech logos, the skill balloons, the island block letters (short words from my education or work) and the stickers on the second room's door. If you can't generate images directly, create them with code (HTML/CSS screenshots, canvas or Python Pillow) and composite them into the blank frames using the screen rectangles given in PERSONALIZE.md. Keep ITom's MIT licence credit. Finally, search the whole project for every word in the "Check before you publish" list in PERSONALIZE.md and fix anything that is still hers until zero results remain. Run npm install and npm run build to confirm it works, then give me the complete updated project as a ZIP plus a short list of anything I should check.
```

## Step 4: Run it
Unzip the project the AI gives you, open a terminal in that folder, and run:

```bash
npm install
npm run dev
```

Open the link it shows (usually http://localhost:5173). 🎉

## Step 5: Put it online (free)
Push your project to GitHub, then import it on **Vercel** or **Netlify**. Use the build command `npm run build` and the output folder `dist`.

---

⭐ If this helped, star the repo and follow **[@sl.devspace](https://instagram.com/sl.devspace)** for more!

Credits: 3D engine and original artwork by **ITom** ([portfolio-itom](https://github.com/ITomPoland/portfolio-itom), MIT). Please keep this credit.
