# Mana Oori Sankranti engineering notes

## How the petals work

### Representing the board

The top petal is position zero. Positions advance clockwise, with the inner ring first. A bit set to one means its petal is lit. A stroke has a mask containing every petal it affects. Applying exclusive OR to the board and that mask flips just those bits.

In First Light, the six petals start dark. The top and bottom petals share a mask. Choosing either lights both. Choosing the same pair again restores the starting state. This is why an undo needs only the index of the last stroke.

### Deriving fair targets

Each board begins as a solved pattern with a fixed sequence of legal strokes applied. That construction guarantees a way back, but the sequence may include redundant moves. A breadth-first search from the solved pattern records the minimum distance for each reachable state. Every edge is reversible and every stroke costs one. The first visit to a state must therefore use a shortest path.

A hint checks the legal next states and picks the first one with distance exactly one smaller. This works after mistakes and when multiple solutions exist. An unreachable state keeps the sentinel value −1.

For a board with P petals and R reachable states the search examines R × P transitions. The distance table allocates one signed byte per possible state. At most 16 petals are used, so the largest table has 65,536 entries. The queue is temporary. The player can select a petal without rerunning the search.

### Verification

The Node suite checks **140,808 reachable states** across the nine boards. It verifies the distance decreases for each hint, every move is reversible, legal neighbours differ by at most one step in distance, and the initial targets match the expected results.

| Pattern | Target moves | Reachable states |
| --- | ---: | ---: |
| First Light | 3 | 8 |
| Marigold Chain | 4 | 128 |
| Dancing Embers | 4 | 128 |
| Kite Dance | 3 | 256 |
| Harvest Sun | 5 | 1,024 |
| Lotus Gate | 7 | 65,536 |
| Cattle Bells | 5 | 4,096 |
| Paddy Fields | 7 | 65,536 |
| Festival Bloom | 8 | 4,096 |

Browser checks covered a full nine-pattern playthrough, 27 stars, a drag, keyboard selection, undo, a hint, restart, refresh and resume, and placing a puzzle or freehand design in the courtyard. The studio exported a 1440 × 1440 PNG. Layouts were inspected in desktop Chromium and in 390 × 844, 320 × 568 and 610 × 350 browser frames. Physical phone testing and cross-browser testing remain separate checks.

### Adding a level

Add a definition in the designs array of src/puzzles.js. Keep the ring size even for the opposite-petal rule. Use a nonempty scramble that leaves at least one dark petal. The current gallery groups puzzles in threes. Update its chapter names, total stars, progress storage version and test expectations if changing the number of puzzles. Keep the 16-petal ceiling unless you replace the state search with a more compact solver.

## Village activity lifecycle

The village controller owns one stage. An activity mounts into that stage and returns a cleanup function. Leaving cancels its listeners, timers or animation frames. A session counter guards against delayed win callbacks from a previous activity. Scores are best-of-run values. Colour placement records only the selected template index and eight colour codes. The same vector renderer reconstructs it for the village and finale.

The kite uses continuous movement and wind with collision checks. Pongal separates ingredient selection from a timing meter. Kanuma rotates road pieces and walks the calf along the solved route. Harvest uses a clock that begins on the first ripe selection. Bhogi reuses map movement to collect items. The interactive art mode links multiple visual shapes to one colour index.

The village was played through to 18 stars in Chromium. Checks included all six completions, reloading the completed village, the interactive finale, and a 1600-pixel art download. A narrow phone layout, a compact layout and landscape were checked in browser frames.

## Shared play and the family photo

The invitation order stores one index per completed location. Even positions in that list belong to Player 1 and odd positions to Player 2. A replay updates only the best stars at its location. The order restores the next turn on reload. The solo loader accepts earlier village saves that lack the order and feast fields.

The meal has a separate progress loop. Each pair sees its two requested dishes before choosing from the tray. A reveal can count at most once for a given guest. Leaving before the celebration disposes the timer so the previous meal cannot award a score in a new round.

The photo is a single canvas drawing. Local files can have separate browser origins, so the file-based version loads an embedded copy of its illustrations on demand. The HTTP version tries relative assets first and falls back to the same bundle if artwork fails. The ten-person reunion includes Raghu, Siri and Balu. Before the reunion only Raghu is absent.

Editing the greeting restores the cached sky and schedules a fresh PNG without reloading the scene. Both links stay visible while the image updates. Only the latest request can publish a new image or enable saving. The preview and both links use one object URL, released when the image changes or the dialog closes. The game offers the system share sheet only if the browser accepts PNG files. A download request cannot tell the game whether the browser wrote a file, so the interface offers a full-size image for manual saving.

A Chromium playthrough finished a two-player village with 18 stars, checked that the separate solo village still had its earlier score, resumed after refresh, and served all six guests. The meal awarded three stars for a clean run and two after a wrong choice. The shortcut from the meal opened a 1920 × 1080 photo, and the PNG download was tested with a custom greeting.

## One line around every dot

A melika muggu is stored as a list of dots and the gates between neighbours. Each gate is either open, where two strands cross, or closed, where they turn back. The line is a cycle through the quarter arcs around the dots. `Melika.trace` follows each arc to the next until it returns, which gives the loops, and `Melika.count` is the number shown on the board. Changing one gate moves that number by at most one.

Mirrored gates in The Echo and the other symmetrical boards are treated as one stroke. The solver is a search over gate states, so the hint is a real step on a shortest solution and the three-star target is proven, not estimated.

The final scene depends on a property of the puzzle. The tests take all 64 cases of the last board and check that opening both of the ninth dot's gates breaks a finished line every time, and that a single line is always reachable afterwards. The story can therefore promise it.

The final board has two stages. Opening Raghu's gates sets an undo boundary and adds the new shortest path to the target. The score uses the combined stroke and hint counts. Restart restores the original locked gates, instructions and target. See [the round tests](../tests/muggu-round.test.js).

### Quick Play and the courtyard

In Room for Meera, a three-by-two grid has seven neighbouring pairs. Two gates at the sixth dot begin closed and locked. The first target is two loops in the model, one for the family of five and one for Meera. The counter shows only the family’s lines until she arrives.

The four possible connected layouts for those five people all take four strokes. Opening both of Meera’s gates and locking them in that position always leaves a one-stroke repair. The [solver test](../tests/story.test.js) enumerates the layouts and checks this condition. The round keeps the stroke and hint counts across the transition. Three stars require five strokes and no hints. The gold rings around available gates on the first move carry no scoring penalty.

[The courtyard renderer](../src/story/courtyard.js) traces the winning gate state, draws a flower at each dot and fits the path to an SVG. A [renderer test](../tests/courtyard.test.js) also checks the larger set of sixteen possible single loops on an unrestricted three-by-two grid. Each produces a distinct path. Only **Place my rangoli** converts the SVG to a transparent 960 × 960 PNG and stores it under `courtyard-art`. The title applies the floor perspective. The story and village have separate save keys, so a visitor can solve this puzzle without advancing anyone’s chapter.

## The story engine

`script.js` defines the chapters, tasks, conversations, choices and memories. `story.js` interprets it. A line can ask a question, and the answer is stored as a named flag. Later lines carry a condition on those flags. Tasks name the tasks they depend on, so the stream stays closed until the other Kanuma visits are over.

Saved stories are rebuilt from known task, flag and memory names. A damaged or edited save loses only the parts that make no sense. The six original activities run through the same functions in both modes. The story passes a campaign hook that decides what happens after a win. Those six activities can award solo village progress. Two-player turns have their own slot.

### Checkpoints and previews

A task writes its completion and a pending conversation in the same save. Finishing the conversation clears that marker and checks whether the day can advance. On reload, the loader also recognizes a missing choice from an older save. It can resume the relevant conversation or advance an already completed day. The opening puzzle, lamp walk and final puzzle have separate checkpoints. Individual strokes and unfinished activities are transient.

The first kite flight stores its current score in `kiteFlight`. A best score from an older playthrough cannot substitute for this checkpoint. After a reload, the player returns to the introduction across the stream. Choosing to cut or spare the White Kite clears the flight checkpoint, records the second score and schedules the closing conversation before the animation starts. The [checkpoint tests](../tests/checkpoints.test.js) exercise interruptions, repeated callbacks and a fresh story through the reunion with simulated activities.

A visit to a different day from the Notebook clones the story and solo village in memory. Every new preview uses the original saved choices, so visiting an earlier day cannot erase decisions from a later one. The preview supplies missing earlier choices and resets later decisions. Its write paths leave the real stories and scores alone. Returning to the title restores the original objects. [Story tests](../tests/story.test.js) cover the loader and preview copies.

## A living village

The world engine draws the painted map on a canvas with a camera, then the people sorted by depth. Tara follows a route found over a walk mask, so she stays on the paths. Buttons for people and tasks are real HTML elements placed over the canvas, which keeps them reachable by keyboard. Off-screen tasks appear as arrows at the edge.

One clock value sets the time of day. It controls the colour wash, the window glow, the fireflies and the ambience. Characters are SVG files drawn in slices and moved separately to breathe, blink, walk and talk. Reduced motion stops the wind streaks and other decoration.

In Carry the Light, a gust lasts 1.75 seconds after a warning of just over a second. Walking through it drains the flame, standing still protects it. Each kind act earlier in the story slows the drain slightly and widens the light. The Shield flame button and Space cancel the current walk. Tapping a destination sets a new path. The village clock advances in increments of at most 50 ms, with at most 350 ms of catch-up per frame. This keeps collisions reliable when frames are slow. [Lamp tests](../tests/lanterns.test.js) exercise two complete walks, including shielding, a lost flame and the return to a lit doorway.

## Conversations and festival scenes

Village characters have a map position at their centre. Tara’s position is at her feet. The route planner compares the two spots beside a host on a common baseline, penalising occupied space. On arrival, the camera frames the pair, labels disappear and the two sprites face each other. The active speaker animates as the text appears. Leaving the conversation restores map controls. Motion effects on pickups belong to the illustration inside the button, since the button’s transform carries its position in the world.

Bhogi Pallu tracks four distinct tray ingredients and a separate set of children. The controls pause while each shower plays and the lamp is available after both blessings. Only the preparation affects scoring. Family sweets shuffles the three requests once per batch. A circular pointer gesture and the keyboard-accessible rolling button share the same progress counter.

The Kanuma board uses a two-by-five grid with 13 gates. A half-turn pairs six sets of gates and fixes one central gate. That gives seven independent switches and 128 reachable states. The automated checks follow hints from every unsolved state. Three strokes suffice from the opening configuration.

The title Notebook mounts these activities without story awards. During a chapter, the same activity reports its score to the story controller. A saved conversation resumes before the chapter can advance. An existing save on a later day stays on that day. Players can try the additions in the Notebook without restarting.


## Festival Tour

[The tour controller](../src/story/tour.js) asks the story controller to mount one shared activity at a time. A result is accepted once, only while its original scene is active. Returning to the title tears down that scene and its event handlers. Only a completed tour activity writes stars to `rangoliverse-tour-v1`. The player can also save a colour choice there. The [tour tests](../tests/tour.test.js) cover malformed data, a failed write, sequential updates from two tabs and the separation between scorecards.

Each repeat of the SVG drawing uses a fixed 45-degree rotation. Each of the three scores controls the fill and extra flour marks in one repeat. The photo renderer uses the complete drawing in memory and projects it onto the ground. It never replaces the saved personal design. The only stored drawing inputs are three scores and a colour name from a fixed list.

[Chariot zoom](../src/story/muggu.js) projects the central 640 × 288 region of the original 1000-unit drawing into the available width. The cached frame, strokes, dot positions and interactive regions share this projection. Changing the scale leaves the puzzle state, hint count and move history intact. [The geometry tests](../tests/ratham.test.js) check the alignment and boundaries of all 13 diamonds.
