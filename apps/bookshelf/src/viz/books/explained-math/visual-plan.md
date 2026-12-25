# The Math: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, one big thing centred and filling most of the frame. Few labels, each at least as tall as a caption. Sky blue means 'the thing being built', amber means 'the thing doing the looking'. Motion is slow and steady; the picture never stands still for more than a line. Numbers appear only when spoken, large, and never overlap another label.

- **the arrow**: a bold line with a round tip dot, always starting at the tip of the previous arrow; thick enough to see on a phone (#38bdf8)
- **the plane**: a large square grid with bright axes; it is the one thing that gets pushed, stretched and re-measured (#94a3b8)
- **the stretch directions**: two long glowing lines through the origin, the first (×3) in amber and the second (×2) in green (#f59e0b / #22c55e)
- **the window**: a 3×3 square frame with a thick amber outline that slides over the image; its weights are printed inside its cells (#f59e0b)
- **the number**: a big white result number with a short name beside it, the same type size every time it appears (#ffffff)

## 1. Fourier Series: circles that draw anything

One huge chain of nested circles fills the left half and a wave grows out of its tip to the right. It starts as a single circle with a single arrow. More arrows are attached tip to tail, the wave squares off, the chain reaches 13 arrows, and in the last lines it becomes a different chain whose tip draws a five-pointed star.

0. “Meet a spinning arrow: constant speed, fixed length. Keep your eye on its height.”
   One big circle with a single arrow from its centre to its rim. The arrow [spinning] at a steady speed; a dotted horizontal line runs from the tip to the right edge of the circle. A bracket beside the circle marks the tip's [height] as it rises and falls.
1. “Unrolled over time, that height is a pure sine wave. One frequency, one circle.”
   The tip's height is [unrolled] to the right: a glowing trace leaves the dotted line and draws itself as a smooth [sine wave] one lap per period. A tag on the wave reads one circle, one frequency.
2. “Now bolt on harmonics, faster arrows numbered 3, 5, 7 — each 1/n as long, spinning n times as fast.”
   Three smaller circles rise above the big one like parts in a row, each with its own arrow: [harmonics] 3, 5 and 7. Each is tagged with its length ([1/n] of the first) and its speed ([n times as fast]); the 7 spins visibly fastest.
3. “Tip to tail, circle on circle — and the wave starts squaring off.”
   The three small circles slide down and attach [tip to tail], each one centred on the tip of the arrow before it, so it becomes one chain. The tip of the last arrow now draws the wave, and the wave that began as a sine goes flat on top and bottom, [squaring off].
4. “Second view, same recipe: the spectrum. One bar per arrow — frequency n, height 1/n.”
   A second panel beneath the wave: a bar chart called [spectrum] grows. [One bar per arrow], placed along the bottom by its frequency n; each bar's [height 1/n], same colour as its arrow. Bars at 1, 3, 5, 7 stand like a descending staircase.
5. “Crank it up to the twenty-fifth harmonic. Every new arrow is smaller — a nudge, not a shove.”
   A slider sweeps up to the [twenty-fifth harmonic]. New arrows are added one by one to the end of the chain; each is a tiny wiggle on the tip. The wave gets squarer and the spectrum fills with bars that [nudge] the shape a little each. The last arrow is barely visible.
6. “The corners sharpen, but the overshoot at each jump refuses to die. That's the Gibbs overshoot: about nine percent of the jump.”
   Zoom into one jump of the wave. The [corners sharpen] as more arrows are added, but a bump just above the top plateau keeps the same height: a dashed line shows the plateau and a bracket measures the [overshoot]. The bump squeezes closer to the jump but never shrinks. Label it [Gibbs].
7. “Last trick: retune the arrows to the Fourier coefficients of a drawing.”
   The wave and the spectrum slide off the stage and the chain of circles moves to the centre. The arrows [retune]: they swap to a new list of lengths and speeds, sorted biggest first, a much longer chain of 128 arrows. The tip begins to trace a [drawing] as one glowing line.
8. “Any drawing is just circles on circles — enough of them, at the right sizes and speeds.”
   The full star is drawn in one bright outline, the huge chain of [circles on circles] faint behind it, still turning. A frame appears around the star with the words that sum it up: the [right sizes and speeds].

## 2. Eigenvectors: the directions that survive

One huge flat grid, the plane itself, centred on the stage. It gets pushed by the matrix A = [[3, 1], [0, 2]], rewound, tested with scattered vectors, shows two glowing lines that never turn, has its unit square measured, and is redrawn in the coordinates of those two lines until the matrix is just two stretches.

0. “A matrix is a machine: it picks up every point in space and puts it somewhere new.”
   A large square grid with bright x and y axes fills the stage. A small dark box labelled A sits in a corner. The grid [picks up] every point and [puts it somewhere new]: the lines lean and stretch, but stay straight and evenly spaced. Show A as a two-by-two bracket.
1. “The whole grid hangs on two arrows: î and ĵ.”
   Back at rest, two arrows start at the origin: [î] pointing right, [ĵ] pointing up, both length 1 in different colours. The whole grid fades in behind as a set of multiples of the two arrows, so we see it [hangs] on them.
2. “Apply A: every point moves at once — and î and ĵ land exactly on the columns of A.”
   [Apply A]: every point of the grid moves at once. î swings to the right and lengthens, ĵ leans over; both land exactly on two columns of the matrix, which light up in the matrix bracket as [the columns of A].
3. “Rewind — every point remembers exactly where it came from.”
   The motion runs backwards, a [Rewind]: the stretched grid flows back to the square one. A few dots on the grid are followed with fading trails to show that each one [remembers exactly where it came from].
4. “Now scatter a few vectors, each pinned to its own line through the origin.”
   Back on the flat grid, eight arrows [scatter] out from the origin in different directions. A thin dotted line extends through each one in both directions, its own line through the origin.
5. “Apply A again. Almost every vector gets pushed right off its line.”
   [Apply A] again, and the arrows swing: all but two of them end up well away from their dotted lines. Their old lines stay behind as thin ghosts so we see each arrow [pushed right off its line].
6. “But two directions survive: one along the x-axis, one along [1, −1].”
   Everything else fades, leaving two arrows that stayed on their lines. The one [along the x-axis] pulses amber; the one along [1, −1] pulses green. Their full lines through the origin glow and extend to the edges. The word [survive] pops beside them.
7. “Apply A slowly. They never leave their lines. They only stretch, by three and by two. Those stretch factors are the eigenvalues.”
   [Apply A slowly]: the grid morphs in slow motion. The amber arrow slides out along its line until it is [three] times as long; the green one stays on its line and ends [two] times as long. Both arrows [never leave their lines]. Big labels on each line: ×3 and ×2.
8. “These are the eigenvectors — the directions the matrix cannot turn, only stretch.”
   The word [eigenvectors] appears on both glowing lines, with two short tags: the stretch factor beside each, named eigenvalue. A little ring circles the grid to say [cannot turn, only stretch]; nothing else is on the stage.
9. “One more read on A: shade the unit square and watch its area.”
   Rewind to the plain grid. A bright unit square with corners (0,0), (1,0), (1,1), (0,1) is filled in, a [shade] of sky blue, and a big number beside it lets us [watch its area]: 1.
10. “The area grows six times. That's the determinant. No accident: it is three times two, the eigenvalues multiplied.”
   The unit square leans into a parallelogram with corners (0,0), (3,0), (4,2), (1,2). Its area [grows six times], counting up from 1 to 6. A big label says [determinant] = 6, then splits under it into [three times two] with the amber 3 and the green 2 pulled out of the two glowing lines.
11. “Change the grid itself: draw the coordinate lines the eigenvectors carve out.”
   The standard grid fades out and is replaced by a new grid whose lines run parallel to the amber and green lines. The new grid is [the coordinate lines the eigenvectors carve out]: skewed little parallelograms, still evenly spaced. Label: the grid [itself] has changed.
12. “Apply A one last time — nothing shears. On this grid, a matrix whose eigenvectors span the plane is just numbers on a diagonal: three and two.”
   [Apply A one last time] on the new grid: the amber lines stretch three times and the green lines two times, the little cells just get longer and wider, [nothing shears]. Beside the grid, the matrix reads 3, 0 over 0, 2 with its off-diagonal zeros dimmed, labelled [numbers on a diagonal]. A small footnote says: needs enough eigenvectors.

## 3. Convolution: slide, multiply, sum

One large 8 by 8 image made of big numbers, on the left of the stage, with a 3 by 3 amber window sliding across it and writing a smaller 6 by 6 image on the right. First the window averages, then the same window with different weights finds the edge, and finally one window becomes many.

0. “To a computer, an image is just a grid of numbers — each one a brightness between 0 and 1.”
   A large 8 by 8 grid of grey squares builds up cell by cell, and each square prints its number. The word [grid of numbers] stands over it, and a thin ruler beside it runs from 0 (black) to 1 (white), marking each [brightness]. A small note says many real files store 0 to 255.
1. “This one is half bright, half dark — an edge runs down the middle.”
   The grid settles on its final look: the left four columns are bright ([half bright]) and print 0.9, the right four are dark ([half dark]) and print 0.1. A glowing vertical line down the middle is labelled [an edge].
2. “Meet the kernel: a three by three window of weights. This one is all one ninth, so it takes an average.”
   A small 3 by 3 amber [window] rises above the image with nine cells, each printing 1/9. The word [kernel] sits above it. A tag says [one ninth] in every cell, and a second tag says [average].
3. “Lay the window on the image: multiply each overlapping pair, add the nine products — that is one output pixel.”
   The window drops onto the top-left corner of the image. Each of the nine cells shows a [pair]: the pixel 0.9 and the weight 1/9, joined by a small ×, then a product 0.1 under each. All nine products [add] into a big result 0.9 which lands in the first cell of an empty 6 by 6 grid on the right.
4. “Multiply, add, move on. Each stop writes one pixel of a new, smaller image.”
   The window will [move on] one cell to the right and does it again; the next output cell fills. It repeats along the row and down. An arithmetic tag beside the output grid shows how the size comes out: the window can stand in 6 places per row and 6 rows, so [each stop writes one pixel] of a [smaller image].
5. “Here the window straddles the edge — bright numbers on the left, dark on the right — and the average lands in between.”
   The window parks on the edge, columns 2 to 4: the left two columns are bright and the right one is dark. The nine pairs show six products of 0.1 [bright numbers on the left] and three tiny ones of 0.011 [dark on the right]. Their sum lands in the output as [in between], 0.63.
6. “Deep in the dark half, every product is tiny — so the sum is, too.”
   The window parks on the far right, all dark. All nine products are tiny ones, 0.011, drawn as faint, small numbers. They add up [so the sum is, too], a faint 0.1 in the output cell.
7. “Thirty-six stops later: a blur. Averaging smears the hard edge into a soft ramp.”
   The window runs through every remaining position quickly and the whole 6 by 6 output fills in: a sharp bright-to-dark edge on the left becomes a [blur], a soft ramp of values. Print one row beside it: 0.9, 0.9, 0.63, 0.37, 0.1, 0.1. The label [Averaging smears] the hard edge appears over the ramp. Count the stops: [thirty-six].
8. “Now keep the machine and swap only the weights — a different window on the same image. Strictly, with no flip, this is correlation.”
   The amber window stays where it is, but its nine weights [swap] and flicker into a new set while the image stays untouched. The output grid is cleared. The sliding machine is the same, only the [weights] differ.
9. “This Sobel kernel subtracts right from left: silent where neighbors agree, loud where they differ. It sees the edge.”
   The new window prints the Sobel weights: left column positive, middle zeros, right column negative. It slides again and the output fills with an almost black grid, except two columns that flare bright just where the edge is. Beside it, a subtraction on one stop: [subtracts right from left]; [silent] 0 where [neighbors agree], 3.2 where they [differ]. Label: it [sees the edge].
10. “Training tunes thousands of these windows by gradient descent: edge-finders early, texture-finders later, eye-finders built from them deeper. Each one still just slides, multiplies, adds.”
   The single window multiplies into a wall of many small windows, tiles of different weights, drawn on top of the image. A few are lit and named as [edge-finders], [texture-finders], and [eye-finders]. One caption ties them together: slide, multiply, add.
