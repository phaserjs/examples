---
name: "examples-tutorial"
description: "Write Phaser website tutorials based on Phaser 4 examples. Adapts the Changelog Voice for intermediate-level technical tutorials: warm, direct, specific, instructional headings, zero Phaser boilerplate, and strict anti-slop rules."
---

# Examples Tutorial

Write focused, readable technical tutorials for the Phaser website, built directly around an existing Phaser 4 example.

**In one line:** a friendly, experienced Phaser developer explaining a single mechanic to a peer — warm and occasionally playful, grounded in real numbers and exact code, and completely free of filler or AI-style hype.

---

## Audience and scope

- **Intermediate developer.** Assume the reader already knows JavaScript, `delta`, and core Phaser concepts (Scenes, Arcade/Matter Physics, input events, tweens). Never stop to explain basic syntax or Phaser fundamentals.
- **Explain mechanic-specific terms only.** Define jargon tied to the topic itself (for example, *coyote time*, *input buffering*, *grace window*, *hitstop*, *steering force*) on first mention, and skip generic definitions.
- **No Phaser scaffolding.** Do NOT walk through project setup, `new Phaser.Game(config)`, `preload`/`create`/`update` lifecycles, asset loading, or decorative extras (HUD styling, background images, particle configs) unless they are directly part of the mechanic.
- **Use the example code verbatim.** Every code excerpt must come straight from the example file. Do not invent new variable names, helper functions, or rewritten structures that diverge from the file the reader will open.
- **Audit the example for idiomatic Phaser 4 first.** Before writing, check that the example avoids global runtime calls (`Phaser.Input.Keyboard.JustDown`, `Phaser.Input.Keyboard.KeyCodes.*`, `Phaser.Physics.Matter.Matter.*`) and deep property checks where Phaser offers a direct method (`body.onFloor()`, `body.onCeiling()`, `body.onWall()`, `sprite.play()`, `sprite.setBodySize()`, `sprite.disableBody()`). Fix the example first if needed so the tutorial teaches the right API.

---

## Structure and formatting

- **Title and subtitle (required).** Give every tutorial a clear, concise H1 title and a separate subtitle directly underneath it. Never cram both into a single colon-separated H1.
  ```markdown
  # Coyote Time & Input Buffering

  *Teaching your platformer to forgive human thumbs*
  ```
- **Opening (2–3 short paragraphs).** Start with the concrete problem the reader has actually felt, name the mechanic(s) that solve it, and link straight to the example. No throat-clearing.
- **Instructional headings.** Every `##` and `###` heading must clearly state what the section explains or builds. Skimming the headings alone should read like a clean outline of the implementation.
  - **Good:** `## The two grace windows`, `## Setting up the timers`, `## Capturing jump input`, `## Updating both timers each frame`, `## Combining both timers into one check`, `## Resetting both timers on jump`, `## Tuning the windows`
  - **Bad:** `## The two grace windows, in plain English`, `## The magic one-liner that unites both mechanics`, `## Where the magic happens`, `## Putting it all together`
- **Purposeful screenshots.** Capture screenshots directly from the live example at the exact frames that illustrate the prose (for example, a timer mid-drain, a collision edge case, or an active state transition). Place each screenshot right where that moment is discussed, with descriptive alt text.
- **Real numbers and edge cases.** Quote exact values from the example (`160ms`, `255` px/s, `40.8` pixels, `-545` velocity) rather than vague qualifiers ("a short moment", "slightly faster"). Call out the real bugs developers hit when implementing the mechanic (such as forgetting to reset timers or refresh-rate assumptions) and include concrete tuning guidance at the end when parameters vary by genre.

---

## Voice and tone (adapted from Changelog Voice)

Keep the volume dial at **Normal** — approachable and human, never frantic or goofy.

1. **Information first, personality second.** Delete every light touch and the technical explanation must remain 100% complete and accurate.
2. **Talk to one person.** Use "you" and "we". Never "users", "the user", or "developers may wish to".
3. **Be honest about why naive code fails.** Short, candid admissions ("Technically accurate, miserable to play") beat dry theory.
4. **Be specific.** Use exact figures from the code and, once per tutorial at most, one concrete game example (like a ledge jump in *Lava Cavern 4-2*) instead of generic placeholders.
5. **One smile per section, not five.** A dry aside, a crisp contrast, or a short follow-up sentence ("Yep, really.") goes a long way. Never stack gags.
6. **Pick spoken words over press-release words.** Natural contractions ("you'll", "doesn't", "it's") keep the prose moving. Use spoken spellings (`'em`, `wanna`, `gonna`) sparingly — at most one or two per tutorial.
7. **Consistent UK English in prose.** Use UK spelling (`favour`, `behaviour`, `colour`, `visualise`, `dialling`, `cosy`) while keeping exact API identifiers (`color`, `center`) inside code spans and code blocks.
8. **Ration emphasis.** At most one stretched word, one emphasis CAPS word, and zero or one emoji across an entire tutorial. Keep exclamation marks rare (never in headings or ordinary statements).

---

## Anti-slop rules (strict)

Do NOT write meta-commentary announcing how simple, clever, clean, or magical a piece of code is. Show the code, explain what it does, and let the reader decide.

### Never use condescending or filler framing
- **No "in plain English" / "simply put" / "demystified" / "made easy".** Of course a tutorial is written in plain English. Saying so talks down to the reader.
- **No hyping the next code block.** Cut any lead-in sentence that adds zero technical facts — if removing it leaves the explanation stronger, delete it.

### Banned phrases
Never use these (or close variations):
- "in plain English"
- "the magic one-liner" / "where the magic happens" / "the magic behind..."
- "here's the cleanest part of the whole pattern" / "here's the beauty of..." / "the real beauty is..."
- "here's the secret sauce" / "that's the secret sauce" / "here's the neat trick"
- "pause and admire..." / "take a moment to appreciate..."
- "here's the [awkward / uncomfortable / simple / hard] truth:"
- "let's dive in" / "let's unpack" / "without further ado" / "at the end of the day" / "the key takeaway" / "game-changer" / "under the hood" (as filler)
- Corporate buzzwords: `utilise`, `leverage`, `robust`, `seamless`, `enhanced functionality`, `various improvements`, `users`, `end-users`, `going forward`, `in order to`, `please be advised`

### Before and after (slop cleanup)
- Bad: `## The two grace windows, in plain English` -> Good: `## The two grace windows`
- Bad: `## The magic one-liner that unites both mechanics` -> Good: `## Combining both timers into one check`
- Bad: `Here's the cleanest part of the whole pattern. Pause and admire how much work this does without a single branch of spaghetti:` -> Good: `Once both timers have ticked, the jump decision reduces to a single condition:`
- Bad: `Notice we never check whether you're grounded here. That's the secret sauce.` -> Good: `Notice there is no grounded check here — pressing jump only records intent, regardless of where the player is.`
- Bad: `Here's the slightly awkward truth: the controller was fine.` -> Good: `The controller was fine, and the code was doing exactly what it was told.`

---

## Pre-delivery checklist

Before handing a tutorial over, check every line against this list:
- Has both a crisp H1 title and a separate subtitle underneath
- Every heading is clear and instructional (zero cute/slop headings)
- Zero Phaser boilerplate or unrelated Scene setup
- Every code excerpt matches the source example verbatim and uses idiomatic Phaser 4 APIs (no `Phaser.Input.Keyboard.*` or deep `body.blocked.down` checks)
- Every banned slop phrase and corporate buzzword is absent
- Every lead-in sentence before a code block carries concrete information, not hype
- Screenshots capture exact illustrative moments from the live example
- Numbers are exact and checked against the example code
- Consistent UK English in prose; reads naturally aloud
