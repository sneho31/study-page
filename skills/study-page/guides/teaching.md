# Teaching one idea

A student opens a lesson on a phone, tired, a week before the exam. After ten minutes they should be able to do something they couldn't do before, and know that they can. Reading alone doesn't do that. Answering does. So nearly every step asks for something, and the feedback does most of the teaching.

## The moves

A big lesson uses all ten, roughly in this order. A small one uses `try`, `idea`, `check` and two or three more.

**1. `try`: a guess before any teaching.** One question on the core idea, set in a situation anyone can picture. Three options, each a sensible thing to believe. A wrong guess that gets explained makes the idea stick better than reading it first. It only helps with the thing you ask, so never open with a side detail.
- Good: “Four jobs are waiting. You want the average wait as low as possible. Who goes first?”
- Bad: “What does SJF stand for?” (nothing to think about)

**2. `problem`: what goes wrong without the idea.** Show it in numbers or on the picture. The student should want the idea before they get it.
- Good: the same export blocks the CPU for 60 seconds while you wait for one letter to appear.
- Bad: “Round robin is an important scheduling algorithm.”

**3. `idea`: one or two plain sentences,** then a question that uses it straight away. If it needs a formula, show the formula in words first and in symbols second.

**4. `work`: see it work on the real thing,** with real values, one state at a time. The student says what comes next before it's shown. Watching a run teaches little, predicting it teaches a lot. Pick values where the wrong idea gives a different answer from the right one.

**5. `words`: the exam's names** for what the student has just done: `pairs` with plain words on the left and exam words on the right. Then one question in exam words. Formal language comes after the understanding, not before.

**6. `solved`: a real exam question, half done.** Show the first row or line with its reason, let the student finish. Each line has a name that says what is done (“Find the change”), so it works for the next question too. Use the course's own example here.

**7. `alone`: one with no help.** New numbers, or a written answer. Add `make` where numbers can change, so there's always another one.

**8. `mistake`: the usual slip, taken apart.** Show a wrong solution that looks right and let the student find the line. Say why people do it, and what always works instead.

**9. `when`: when to use it and when not.** Compare it with the idea it gets confused with. Cases to sort, or a value to change until it breaks.

**10. `check`: two or three cards.** They ask for the core idea in a new situation, not for the sentence from step 3.

Leave out a move that has nothing to say. A definition has no `solved`. But `mistake` almost always exists.

## The order depends on the idea

A procedure or calculation: example first, rule after. A fact or definition: rule first, then examples and near misses. A theory topic (models, principles, history): start with a case where the choice matters, sort more cases, then write the exam answer. The written answer replaces `solved` and `alone`.

## Writing it

Write the way a good friend explains it across a table.

- **Short.** Under 45 words per step, sentences under 20 words on average, one thought each. What doesn't fit goes into the feedback, where the student has a reason to read it.
- **“You”**, not “the student” or “we”. Contractions are fine.
- **Plain words, exact meaning.** “Stopped halfway” before “preempted”. Introduce a course word once, with `[[ ]]`, then use the same word every time. Two words for one thing look like two things.
- **Real things.** Numbers, names, a phone, a print queue, taka. Not “various applications” or “many benefits”.
- **Because.** Join the steps with reasons. “P3 goes to the back, because its turn is over and it still needs 2.”
- **The first sentence carries the point.** No “In this step we will see”.
- **Titles say something:** “Run a little, then go to the back”, not “Round robin algorithm”. Capital letter on the first word only.
- One comparison with everyday life at most, and only if every part of it matches. The code, the table or the graph is the main picture.

Leave these out, the check stops on them: dashes that join two thoughts, exclamation marks, emoji, praise (“Great job”), “crucial”, “delve”, “it's important to note”, “not just X but Y”, “in today's world”. They fill space and make a page sound machine-made.

| Slide | Page |
|---|---|
| Convoy effect: short process behind long process | Short processes stuck behind a long one are a convoy, like cars behind a slow truck on a road with no overtaking. |
| SJF is optimal | Put a short job in front of a long one. The short one saves the whole long burst. The long one loses only the short burst. So every such swap lowers the total. |
| q large: FIFO. q small: overhead | “Raise the quantum until everyone runs in one piece.” The student finds it at 7, then reads why. |

## Pictures teach or they go

The picture is the thing itself: the array, the chart, the message, the curve. Labels sit on it, one thing is marked at a time, and it changes when the student does something. No icons, scenes, mascots or background art. Extras that don't teach were found to lower what people remember, even when they're nice to look at.

## Before you move on

Read the lesson with `check.py WORK --read id` and ask of each step: What does the student do here? Could they do it with what came before? What would they get wrong, and does the feedback speak to exactly that? If you cut this step, what would be missing?
