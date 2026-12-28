# Silpika portfolio: Antigravity prompts

Put this file in the project root. Run one section at a time. In each chat, type:
"Read silpika-portfolio-prompts.md. Follow MASTER RULES and do only SECTION X."

## MASTER RULES (apply to every section)

Theme: "A signal from the seven hills". One night in Tirupati. The visitor starts
in the town and travels upward to space. The whole page is one continuous world,
not separate blocks.

Look: cinematic hand-printed Indian poster. Fine hatched engraving, flat spot
colors, paper grain. No cartoon stickers, emoji, gradient blobs, glass cards or
template hero.
Colors: night #0E0F1A, parchment #EFE6D2, saffron #E8862E, teal #3E8C84.
Fonts: "Rozha One" headings, "Karla" body, "Caveat" tiny handwritten notes.

Involvement: every section has ONE thing the visitor can do, and the scene
visibly answers. Show a short handwritten hint. If they do nothing, it plays
itself. Never block normal scrolling.

Writing: first person, short, specific, a little witty. All text lives in
src/content.ts. Never invent facts, numbers or projects; write TODO and ask me.

Art: original layered SVG with real detail. Do not copy any other portfolio's
art, text or code.

Quality: GSAP ScrollTrigger + Lenis for scroll, Framer Motion for clicks.
Works at 375px, by keyboard and with reduced motion. No console errors.

After each section: screenshot desktop and mobile, list 3 weakest points,
fix them, then STOP.

## VISUAL RULES (learned from the attached reference screenshots)
Match this level of craft. Do not copy the art, layout or text.
- Warm near-black backgrounds, cream line art, only red-saffron, sun yellow and
  teal as accents. Every drawing uses the same line weight and colors.
- Hero: my name huge, centered over one big printed disc (moon), with rays,
  halftone dots, a slight color misprint on the letters, and layered hills.
- Section headings: very large serif, left aligned, lots of empty space, with a
  small altitude marker (0 km, 2 km ... 400 km) as the chapter number.
- One recurring companion: the small satellite moves along the bottom edge on
  every section as the progress marker.
- Every card contains its own small illustrated scene about that project or
  hobby. No plain text cards and no empty boxes.
- Notes on torn cream paper slips tell the visitor what to try.
- The ending is the most detailed illustration on the site.

## SECTION 1: Whole-site restyle
Remove the old childish style from EVERY section. Apply the colors, fonts and
grain. Add the shared parts: intro counter (under 2s, skippable), custom cursor
that shows a word over clickable things (desktop only), and a progress marker:
a small satellite climbing a line, with clickable chapter names.

## SECTION 2: Hero
Layers: stars and engraved moon, seven hills, temple gopuram with lamp light,
lit rooftops, foreground trees, moving mist. My name very large with one line
below. Scroll: the camera rises, layers move at different speeds, name letters
drift apart, the sky deepens into the next section.
Action: moving the pointer works like a lamp that reveals hidden details.

## SECTION 3: About ("First signal")
A desk by a window with the hills outside, a laptop, a steel tumbler.
Action: visitor types on a real or on-screen keyboard and presses Run. The room
lights up and my story appears as paper notes pinned around the desk.

## SECTION 4: Projects
Desktop: pinned horizontal gallery of printed cards hanging from a cable between
towers, swaying with scroll speed. Mobile: vertical stack.
Action: click a card; it grows into a full case study (problem, solution,
features, stack, links) with Next and Close. For my 2 best projects add a small
playable simulation of the real idea, labelled as a simulation.

## SECTION 5: Journey
A large chalk board. A path draws itself as I scroll and the camera follows it
from stop to stop. Each stop has a rough hand sketch and two lines.
Action: tapping a stop circles it in chalk and shows the detail.

## SECTION 6: Skills
A work bench with skills as paper tags.
Action: drag or tap tags onto the bench; show which of my projects used them.
If none match, offer "Pitch me an idea", which fills the contact subject.

## SECTION 7: Off duty
Three printed cards for my real hobbies (ask me first). Each card is a tiny toy
made for that hobby, not a generic click effect.

## SECTION 8: Contact and ending
A postcard-style form using Netlify Forms, with validation and a honeypot.
Action: on real success the card is stamped and a satellite carries it away.
Ending: view from orbit looking down at India, lights on, "Back to the hills".

## SECTION 9: Final check
Scroll the whole site top to bottom. Fix jumps, overlaps, slow frames and style
mismatches between sections. Run the production build.
