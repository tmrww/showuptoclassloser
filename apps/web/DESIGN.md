This design doc is meant for AI agents

# Overview

The project is made using Vite, with React and TailwindCSS plugins.
An MCP server for shadcn should be set up.
Never make assumptions about types or functionality, and always refer to latest documentation and best practice.

Design style:

- ./ui-mockups/
- contains PDFs of hand-drawn mockups of how I want UI to be stylized. I will detail the contents of each pdf below
- for unmarked text/img (e.g. text 1, text 2, img 1, sso options), leave them with placeholder text (the quick brown fox...) - if i provide text to put there, or an image, put that instead. For images, I will give a file name that will exist in src/assets/
- pull good looking components from shadcn. try not to be generic
- This stage is for building, not yet for hooking up to the backend. Don't worry about fetching data or anything yet.

# ui-1.pdf

## / | homepage

- Hidden scrollbar. background image of bg.webp
- On the right, img 1 (cat_laugh.webp) should sit flush with the bottom.
- On the left, clearing the image of the cat, text 1 will have a drop down ish animation (not a full dropdown from the top, just a fading in drop down)
- Underneath, text 2 will fade in after a short delay after text 1 is stationary.
  text 1 should be a light blue, and text 2 should be white, in a font you pick. thicker for the text 1, thinner for text 2

- Underneath, btn 1 (Log in) and btn 2 (Have a code?) will fade in, starting the same time text 1 drops down, before text 2 fades in. btn 1 should be a sage color, btn 2 should be white. btn text should be black for both. both buttons should have rounded edges (and correct shadows)
- Text 3 is in gray and says "Create an account"

- Add a feature that, when scrolling, the page doesn't actually scroll (it stays on the background, etc) but if you scroll enough (set a scroll threshhold) a little footer section appears (Not actually a footer that blocks the original screen, the whole viewport moves down as if you scrolled down. It's just another part of the site that's always just there) that is a solid black background, which houses text 4 (design shown right of the first drawing for /) and img 2 (cat_laugh.webp), slightly smaller underneath. Afterwards, scrolling back up and down is responsive (no threshhold or slowdown)

## /login & /signup

- both routes should point to this one design, just /login starts in state 1 and /signup starts in state 2. when going between states, the url doesn't actually change, so you can technically perform login or signup on either route. State 1 means the drawn image on the left, and stage 2, right.
- Hidden scrollbar. background image of bg.webp
- The large box and top area of the box drawn should all fade in, with an animation of it sliding upwards from the bottom (in that direction, it shouldn't actually start all the way at the bottom).
- img 1 (doge.webp) will slide in from whichever side it's on, fading in as well. should be centered vertically with the screen (and the big part of the box)
- The large box should be a light grey, with very slightly rounded edges and shadow.

### Switching between states

- At the top of the box, there's a tab for switching from login to sign up. In one state, the "/" edge will shift to reveal the current state and hide part of the other. The current state's box bg color should match the big box, whereas the other should be darker. When hovered, it should slide a little to the center. When pressed, the "/" finishes / fully slides over, and the colors swap.
- The text above inputs should crossfade. I know the pdf gives them actual text, but for now change them to "login text" and "signup text" respectively. "or" should stay or
- sso options should be implemented as circles for now.
- An animation plays when switching between modes. The box and img swap places by crossing over each other, box on top. In state 1, img 1 is as is. In state 2, img 2 is just a mirrored version of img 1. This flipping should only happen when the img is no longer visible, behind the box. (doesn't have to "flip" per se, just appear to. i dont know optimal implementation)

- The second input box in state 2 (for password) has another box on top of it - that will be a password strength indicator. Ignore the pdf, that box will now be a little grey dot that turns either red or green as the user types a password to show if it's valid. Also, make state 1's first two texts and boxes a little smaller, so there's more space. That lets state 2 have an extra confirm password box (also with a red/green dot)

## /join

- Hidden scrollbar. background image of bg.webp
- text 1 should be "You've been invited to:" in bold light blue text, with shadow

- the hexagon is a hexagon. light gray fill
- img 1 will be placeholder_profile_image.webp
- text 2 and 3 should be white/light gray ("NAME PLACEHOLDER" and "MEMBERCOUNT PLACEHOLDER")

- text 4 should actually be a btn, the sage from the homepage, and should say "Accept Invite"
