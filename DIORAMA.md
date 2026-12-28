You are a senior creative developer. Turn my portfolio into a scrollytelling journey through 3D miniature dioramas with graphic-novel panels.

SAFETY Create branch "diorama" from "redesign". Never touch main or redesign. First save this prompt as DIORAMA.md. Build in phases and STOP after each. Facts come only from my resume, src/content.ts and my repos (github.com/Silpika29). Never invent. If they conflict, ask. Keep the NARL wording I approved; call anomaly detection rule-based.

STACK React, TypeScript, Vite, three, @react-three/fiber, @react-three/drei, GSAP ScrollTrigger (scrub), Lenis, Framer Motion for panels. Use versions compatible with this project.

WORLD One continuous miniature world, one WebGL canvas. The camera follows a single smooth spline (CatmullRom) driven by scroll, with damping; it never cuts, never clips through objects, and reverses on scroll up. Each chapter is a diorama island built from low-poly geometry made in code, hand-painted look, toon shading, ink outlines, warm night lighting. Colors: #15110F, #EFE6D2, #E8862E, #F7C843, #E0452F, #3E8C84. No downloaded or copyrighted models, logos or anime characters.

CHAPTERS 0 Intro: keep my existing sword, smoke and fire intro; its cut opens into the world. 1 Home: seven hills, gopuram, town with lit windows, huge sun, my name large. Lamps light as we arrive. 2 NARL: radar station room, rotating dish, sensor screens. Activity: tap anomalies. 3 British Airways virtual program: small runway and data desk. Activity: remove bad rows. 4 Projects, side by side: Mine Minds (mine cutaway, drive rover), RythuVani (field, route questions), NomadCare (travel room, get help), Education Support (village, connect threads), Saree Try-On (boutique, drag sarees; read its code first). 5 About: my desk; type and press Run. 6 Journey: graphic-novel panels that ink themselves in, one per milestone. 7 Skills: workshop with 5 toolboxes that open. 8 Off duty: moonlit bike ride; hold to accelerate. 9 Contact: ground station, form, then pull back to orbit.

EACH CHAPTER Arrival animation, one huge HTML heading (100px desktop), one line, one activity, a "Read more" panel. The camera rests for a comfortable scroll distance while the visitor reads or plays. Scrolling is never blocked. Text is real HTML, never inside WebGL.

RECRUITER MODE Always visible: Projects, Resume, Contact, Skip intro, and "Quick view" (plain fast page with internships, projects, skills, links). Nav jumps fly the camera in under 1.2s.

SMOOTHNESS Target 60fps desktop, 30+ on mid phones. Lazy-load chapters, keep only neighbours mounted, instancing, under 150 draw calls, pixel ratio max 1.5, baked or fake shadows, no React state updates per frame, pause when tab hidden. Phones: simpler scenes. No WebGL or reduced motion: show Quick view.

PHASES A: camera path, chapters as grey blocks, nav, Quick view. STOP so I can feel the scroll. B: Home and NARL fully finished. STOP. This sets the quality bar. C onward: one chapter per "next".

AFTER EVERY PHASE Scroll fully down and up, screenshot each chapter at 1280px and 375px, report fps, draw calls, bundle size and console errors, list what still looks weak, fix, commit, push to origin diorama, STOP. Never claim a pass without evidence.
