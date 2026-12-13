# Control-flow patterns

Load this only when a procedure's order needs a shape its body does not already cover: a step that
waits on a condition, a step that repeats, several steps running at once, or a step that must hold
back until an earlier one is confirmed. The order itself stays in the procedure skill; this file only
names the shapes and the failure each one prevents.

## Sequence

Steps run one after another, and each step's artefact is the next step's input. The failure it
prevents is a step starting on nothing — a review of a plan that was never written, a test of code
that does not exist. Most procedures are this shape and need nothing here; reach for another pattern
only when one step genuinely cannot start before another finishes.

## Branch

One step's result chooses which of several steps run next, and the path not taken is not run at all.
The failure it prevents is a procedure that spends its tokens on work the result made pointless — the
candidate arm when no candidate was found, the page when the four-part test failed. A branch wants a
written condition at the fork: what was read, and which way it sent the run.

## Loop

One step repeats until a condition holds: the pressure scenario that keeps finding the same loophole,
the review that returns a blocking finding. The failure it prevents is stopping at the first result
that looks finished. A loop wants a stopping rule that is not "it feels done" — a count, a named
condition, or the operator's word — and it wants a reason to stop early, so a run that never
converges fails visibly instead of burning its budget.

## Fan-out and fan-in

Several steps run over the same input at once, and one later step combines their results. The failure
it prevents is a serial run whose first finding biases every later one — a security read that only
looks where the previous reader looked. A fan-out wants each branch given a disjoint slice and the
same instructions, and the fan-in wants the slices named, so a missing result shows as a missing
slice rather than as a quiet "nothing found".

## Pipeline versus barrier

A pipeline lets each result flow to its own consumer as it finishes; a barrier waits for the whole
batch before the next step starts. The failure a barrier prevents is a decision made on a partial
set — filing cards before the last lens reported, handing over before every review returned. The
failure a pipeline prevents is waiting on the slowest item when the others could have moved. Choose
the barrier when a later step reads the whole set, and the pipeline when each item stands alone.

## Adversarial verify

A step produces a claim and a second step is told to break it, in a session that did not write it.
The failure it prevents is a claim confirmed by the context that made it: "no blocking finding" from
the reviewer who wrote the change, "no cross-tenant read" from the reader who assumed the boundary
held. A procedure wants this whenever a false claim is worse than a slow run, and it wants the
verifier told what would count as refutation, not just what to check.

## The script form

Anthropic's `workflow-authoring` reference covers the other way to write an order: a script that
calls the model, with a pipeline, parallel branches, a budget and resume-after-failure built in.
That form is for a run whose control flow has to be enforced by code. A procedure written as prose
does not need it, and this repository does not depend on it; it is named here so an author knows
where to look when prose stops being enough.
