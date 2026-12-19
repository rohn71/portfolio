# Ridge

*The algorithmic philosophy behind the print on the back of the portfolio card.*

A business card says who you are in words. Ridge prints the other version: a mark that belongs to one person and no one else. The back of the card carries a fingerprint, grown by an algorithm instead of pressed in ink. It is personal in the most literal way, and it quietly nods to the work behind the card, which is identity. It is not a pattern laid over the card. It is the card's owner, drawn as a field of lines.

The method is a single scalar field: the distance from a core, stretched into an oval and leaned a few degrees off upright, the way a thumb never lands straight. Two layers of seeded value noise bend that distance. A slow, broad layer gives the whorl its drift, and a quick, shallow layer gives each ridge the tremor of skin. The ridges are simply the contour lines of that field at an even spacing, traced cell by cell with marching squares. One equation and one spacing produce the whole print. It has to be a meticulously tuned algorithm: half a ridge-width more bend and the whorl collapses into scribble, half a width less and it becomes a target. The values that sit between those failures were found through patient iteration.

Real prints are never unbroken, and the breaks are what make them believable. Ridge reads its gaps from a third noise layer sampled along each ridge on its own row, so a ridge ends, pauses and resumes, and neighbouring ridges never break in the same place. Those minutiae are the detail a careful eye finds last, and the master-level part of the implementation: short, staggered, and too irregular to look designed.

The print fades. Ink is strongest a little way out from the core, thins in the very centre where a real impression is lightest, and dissolves well before the edge of the card, so it reads as a mark made on the card stock, never as wallpaper. There is one ink, the card's own off-white, at a tenth of its strength. No gold and no second colour. Text set over it reads first. Restraint is the craft: the print should be found, not announced.

Randomness is seeded and sparse. One integer decides the lean, the drift of the core and every bend and break, so each seed is a different person and the same seed is always the same person. Nothing animates. The print is made once when the page is idle and travels with the card through every flip, tilt and slide. The seed is 71, the number in the handle the work is published under: the owner's mark, signed in the owner's number.
