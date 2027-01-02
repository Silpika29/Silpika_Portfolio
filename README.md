# Silpika Jattimyni — 3D Diorama Portfolio

An interactive scrollytelling portfolio travelling through miniature 3D dioramas — from Tirupati's seven hills past Experience (`NARL, ISRO` & `British Airways`), Project City (`Mine Minds`, `RythuVani`, `NomadCare`, `Education Support`, `Saree Try-On`), the Skill Reactor, About gallery room, Journey pop-up book, Off duty garage & night ride, and the Chai stall contact stop.

Includes a fast **Quick view** summary mode and automatic fallback for devices without WebGL or with reduced motion enabled.

**Live site:** https://silpika-portfolio.netlify.app

## Tech Stack

- **UI & Build:** React 19, TypeScript, Vite 6, Tailwind CSS 4
- **3D World:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **Motion & Scroll:** GSAP ScrollTrigger, Lenis, Framer Motion

## Run Locally

```bash
npm install
npm run dev
```

Additional commands:

```bash
npm run typecheck   # TypeScript check
npm run build       # Type-check and build production bundle into dist/
npm run preview     # Preview the production build locally
```

## 3D Model Credits

- **Sport Motorcycle (`public/models/bike.glb`):** "Sport Motorcycle" by vinish.dev (https://vinish.dev/free-3d-models/), **CC BY 4.0**
- **Low-poly environment, furniture, palm, and station props (`public/models/about/`, `public/models/ba/`, `public/models/home/`, `public/models/narl/`):** Kenney assets, **CC0**
- **All other islands, textures, characters, animations, and procedural Web Audio sounds:** built in code for this portfolio.

## Contact

- GitHub: https://github.com/Silpika29
- Email: silpikajattimyni@gmail.com
