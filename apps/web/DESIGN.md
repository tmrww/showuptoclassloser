This design doc is meant for AI agents to review and follow when implementing.

# Overview

The frontend will be hosted on GitHub pages in a SSG setup. all API calls should be to a domain specified by the

# / - Homepage

Hidden scrollbar. background image of bg.webp in src/assets/
on the left, clearing the image of the cat, with a drop down ish animation (not a full dropdown from the top, just a fading in drop down) - showuptoclassloser (project name)
Underneath, I want two lines of fade in text that play after the title text, one after the other. i'll decide what it says.
^^All this text should be white, in a font you pick. thicker for the title, thinner for both subtexts

Underneath, add a

Add a feature that, when scrolling, the page doesn't actually scroll (it stays on the background, etc) but if you scroll enough (set a scroll threshhold) a little footer section appears that is black and has a text box (saying like "there's nothing down here" or something i can set). Afterwards, scrolling back up and down is responsive (no threshhold or slowdown)
