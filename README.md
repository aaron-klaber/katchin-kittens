# Katchin' Kittens!

Rascal the raccoon keeps tossing kittens out of his tower. Michael and Isabelle bounce them across the yard on a giant
marshmallow, into the golden funnel on Mama's house. A browser game for computers and phones: one player, two on one
screen, or two online. Inspired by the "Puppy Love" rounds of Earthworm Jim 2; every character, picture, tune and line of
code here is new.

## Play it

**https://aaron-klaber.github.io/katchin-kittens/**

Or run it yourself.

Any web server will do; there is no build step.

    node tools/serve.mjs 8123

Then open http://localhost:8123/ . The tool also prints an address for phones on the same WiFi. Online play works by itself
when these files are on any normal web host (it links the two browsers directly, introduced by the free PeerJS service).

## Controls

| | Player 1 | Player 2 | Gamepad | Phone |
|---|---|---|---|---|
| Run | A D | arrows | stick | left thumb |
| Jump | W, Space | up | A | JUMP |
| Dash | S, left Shift | down, Enter | X | DASH |

Alone, both sets of keys work. Two on one phone or tablet: each slides on their half and flicks up to jump.

## What is where

| File | Job |
|---|---|
| src/data.js | Every number worth tuning: kittens, worlds, rounds, power-ups, hats, album |
| src/sim.js | The rules, at a fixed 60 steps a second. Draws nothing, so tests can run it |
| src/view.js, world.js, art.js, fx.js | Camera and score display, scenery, characters, particles (all drawn by code) |
| src/audio.js | Sound effects, meows and music (all made by code) |
| src/net.js | Online play |
| src/input.js, main.js | Keys, pads, touch; menus, saving, the loop |

See docs/DESIGN.md for the reasons behind it.

## Tests

    node test/balance.mjs        bots play every world and report wins, drops and stars
    node test/online.mjs         an online game with fake delay and lost messages

test/two.html?net=local&lag=60 shows both ends of an online game side by side (`await go(0)` in the console);
test/two.html?real uses the real connection. test/sheet.html shows all the art on one page.
