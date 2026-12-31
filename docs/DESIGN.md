# Design notes

## What we kept from Puppy Love
- The villain throws from windows at different heights on the left; home is on the right.
- You do not catch: you carry a cushion, and each pup needs about three bounces to get home.
- Several are in the air at once, so the game is choosing which one to save next.
- Enough saves and a bomb comes out. Bounce it home, it gets thrown back, round over. Four rounds a level.
- Four drops are forgiven. After that the parent loses their temper and the round starts again.

## What we added
- Jumping into a kitten for a super bounce, dashing, and jumping off your sibling's cushion.
- Kinds of kitten that fly differently (chonky, zoomies, astronaut, ninja, golden, unicorn), a rubber duck, a cactus.
- Five worlds with one twist each: plain yard, gumdrop bumpers, lights out, ice and wind, low gravity and a robot boss.
- Purr power: good bounces fill a meter that makes both cushions huge rainbows for nine seconds.
- 24 kittens to collect, cushions and hats to unlock with stars, an endless mode and a 90 second showdown.

## Rules we hold ourselves to
- **Always fair.** The round director only throws something when every landing already on its way can still be reached.
- **Failing is funny.** Kittens never get hurt: they land grumpy and walk off. Mega Mama is the joke, not the punishment.
- **Readable.** Paw prints show where things land; arrows point at what is off screen.
- **Showdown** splits a kitten's points by who bounced it, so standing next to the funnel is not a winning plan.

## Online
One browser (the host) runs the real game. The other sees its own moves and bounces at once and tells the host, who accepts
them if they are possible. Every message is a full picture of the game in about 1 KB, so a lost one does no harm. A kitten
landing near the far player waits a moment before it counts as dropped, in case their bounce is still on its way.

## Performance
Scenery is drawn once into layers. If a device cannot hold 44 frames a second, the picture gets softer; the game never
gets slower.
