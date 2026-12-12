# Testing a skill that has no rule to break

Part of `skill-authoring`. `writing-skills` owns the pressure-scenario campaign for a rule an agent
wants to skip. This page covers the other three kinds — a technique, a reference table, and any
skill's `description` — where nothing is being violated and a pressure test proves the wrong thing.

## Contents

- What a pass means
- Trigger evals: does the description fire
- Task evals: does the skill change the work
- Retrieval evals: can the answer be found
- Cost, and when not to test

## What a pass means

A test is a comparison, and the comparison is the point. Run the task **without** the skill first and
record what the agent did: that baseline is what the skill has to beat. A skill that documents
imagined problems passes every test written from the same imagination.

Every run is nondeterministic. One run is an anecdote; three is a rate; a published figure names the
number of runs beside it.

## Trigger evals: does the description fire

The `description` is the only text a client reads before deciding to load the skill. It carries the
entire burden of triggering, so it is measured, not admired.

1. **Write about 20 realistic prompts**: 8–10 that should load the skill, 8–10 that should not.
2. **Make the negatives near-misses.** A prompt sharing the vocabulary but needing something else is
   the test; an obviously irrelevant prompt tests nothing. For a CSV-analysis skill, "update the
   formulas in my Excel budget" is a good negative.
3. **Vary the positives** in phrasing (casual, typo, abbreviation), explicitness (names the domain or
   only the need), detail (terse or full of paths and column names), and length.
4. **Run each prompt 3 times** and compute the trigger rate: the share of runs that loaded the skill.
   A should-trigger prompt passes above 0.5; a should-not-trigger prompt passes below it.
5. **Split the set** about 60 % train, 40 % validation, both holding the same mix. Guide changes from
   the train failures only, and pick the version with the best validation score — five iterations is
   usually enough. Optimizing against every prompt overfits the wording to those prompts.

When a should-trigger prompt fails, the description is too narrow: broaden the scope or name the need
the user has rather than the tool. When a should-not-trigger prompt fires, the description is too
broad: say what the skill does **not** do, or draw the boundary with the neighbouring skill.

## Task evals: does the skill change the work

For a technique or a pattern. Three scenarios are the minimum, drawn from real work, each with the
same three parts:

```json
{
  "skills": ["my-skill"],
  "query": "Extract every table from report.pdf and save them as CSV",
  "files": ["test-files/report.pdf"],
  "expected_behavior": [
    "Reads all pages, not only the first",
    "Writes one CSV per table, named after the table",
    "Leaves the source PDF unmodified"
  ]
}
```

`expected_behavior` is a checklist a reader or a check can score, not a paragraph. Run it once with
the skill absent and once with it present, and compare. A skill that changes nothing measurable is a
skill that should not ship.

On this machine, task evals run in the instance's eval harness, which pins a task to a repository and
a commit and records cost and outcome: `python3 -m evals.harness run --task <id> --config <name>`,
described in the instance's `docs/agent/eval-harness.md`. That page is the authority; this one only
names the lane.

## Retrieval evals: can the answer be found

For a reference skill — an API guide, a schema, a table of current fact. There is no behaviour to
change, only a question whose answer is in the file.

1. Write the questions a reader would actually arrive with, in their words.
2. Run each with the skill installed and observe whether the agent opened the right file and used the
   right row.
3. Failures point at one of three things: the fact is in the wrong file (reorganize), the main body
   never says when to read the file (add the trigger), or the answer is not there (the skill is
   incomplete).

## Cost, and when not to test

Twenty prompts at three runs is 60 invocations for the description alone, and the task lane is dearer
than that. Spend it where a claim is being made:

- **Test** a new skill, a changed `description`, a changed routing key, or a skill whose subject
  changed under it.
- **Do not test** a copy edit, a typo, or a reordering that changes no sentence's meaning. Say which
  of the two this was, rather than leaving a green run to imply a test that never happened.

A test that was not run is not a failure; an unlabelled green is.
