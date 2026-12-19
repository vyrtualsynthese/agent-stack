# ComfyUI: portable technique

ComfyUI is the render box, not the design tool. The brief, the prompt, the palette and the
typography are decided in `SKILL.md`; this file covers only getting a graph to run and knowing why
it did not.

**What this file is not.** Paths, installed weights, licence registers and the exact graph each
script builds are project facts. They belong in that project's own render-box document, versioned
beside the code that enforces them. Read them there, per job, and do not copy them here: two copies
of a model register disagree within a month, and the copy with no test is the one that goes stale
quietly. If a sentence in this file would be false in another repository, it is in the wrong file.

Corollary for a skill: a standalone "ComfyUI expert" skill is a poor home for this knowledge, because
a skill is discovered by its description. An agent that loaded the art-direction skill to make a
thumbnail will not go looking for a second skill unless the first one sends it. Keep the technique
where the trigger is, in a reference file, and keep the facts in the repository.

## Contents

- [Five ways a graph is wrong](#five-ways-a-graph-is-wrong)
- [Validate in about a minute](#validate-in-about-a-minute)
- [The calls that matter](#the-calls-that-matter)
- [Reading a failure](#reading-a-failure)
- [Output types are the quiet trap](#output-types-are-the-quiet-trap)
- [Memory](#memory)
- [Comparing candidates honestly](#comparing-candidates-honestly)
- [Licence is per render, not per graph](#licence-is-per-render-not-per-graph)
- [Common mistakes](#common-mistakes)
- [Red flags](#red-flags)

## Five ways a graph is wrong

Check these before the run, not after it. They are ordered by how much time the mistake costs.

1. **A node that the install does not have.** Custom nodes are installed per machine. A graph from
   a tutorial, a template or another box may name a node nobody here installed.
2. **A model file that is not where the loader looks.** Model folders are configured outside the
   graph, often by a shared paths file. A correct graph with an unreachable folder fails the same
   way as a wrong graph.
3. **A required input the graph does not supply.** Usually added by a version bump: the node now
   wants a second argument.
4. **A link pointing at the wrong slot.** Outputs are positional, so the wrong slot is easy to pick.
   A *type* mismatch is caught for free: the submission is refused before anything runs, naming the
   input and both types (`received_type(MASK) mismatch input_type(IMAGE)`). What slips through is
   the link that is wrong but well typed, which runs and returns a plausible wrong result.
5. **A graph that fits in theory and not in memory.** Nothing complains until it runs, and then it
   complains slowly.

## Validate in about a minute

Cheapest first. Each row answers a different one of the five failures.

```bash
COMFY=${COMFY:-http://127.0.0.1:8188}   # the default port; use the one the install was started with

# 1. Is the box up, and what has it got in memory?
curl -s "$COMFY/system_stats" | head -c 400

# 2. Does every node in the graph exist here? Compare class_type names against the install.
curl -s "$COMFY/object_info" | python3 -c 'import json,sys; print("\n".join(sorted(json.load(sys.stdin))))' | grep -i your_node_name

# 3. What does one node actually accept, and which files can it see?
curl -s "$COMFY/object_info/LoadImage" | python3 -m json.tool | head -40
```

Then one run with the lowest step count the sampler accepts and a small resolution. If it survives
that, the graph is sound and any later failure is a memory problem, not a wiring problem.

**Dropdown inputs come back in two shapes from the same build.** The older shape is a bare list plus
a metadata dict, the newer one is `["COMBO", {"options": [...]}]`. Code written for one shape misreads
the other, so read both before parsing `object_info`:

```jsonc
"image":         [["a.jpg", "b.jpg"], {"image_upload": true}]            // older shape
"bg_removal_name": ["COMBO", {"options": ["some_model.safetensors"]}]      // newer shape
```

Code that assumes the older shape reads the string `COMBO` as if it were the list of options, and
then offers one option per character instead of failing loudly.

An empty dropdown is not an error, it is an answer: the loader reads its options from the folder it
was configured with, and an empty list means no file matched. That list is re-read per request, so
adding the file and reloading the page is enough; a restart is only needed when the configured path
itself changed. No graph edit either way.

## The calls that matter

Six HTTP calls cover everything a script needs. Graphs are JSON: node ids are strings, each node is
a `class_type` plus `inputs`, and a link is `[node_id, output_slot]`. There is no separate branch,
repeat or loop construct; a graph is a fixed shape and each run is one execution of it.

| Call | Purpose |
|---|---|
| `POST /prompt` with `{"prompt": <graph>}` | queue a run, returns `prompt_id` |
| `GET /history/<prompt_id>` | poll until the run appears; it carries `outputs` and a `status` block |
| `GET /view?filename=…&subfolder=…&type=output` | download what `outputs` names |
| `POST /upload/image` (multipart) | put an input image where `LoadImage` can see it |
| `GET /object_info` or `/object_info/<Node>` | the installed node set and one node's accepted inputs |
| `GET /queue` | what is running and what is waiting |

Two habits that save a night:

- **Check `/queue` before posting** when the box is shared with other work. ComfyUI runs one job at
  a time; a long render that lands behind someone else's looks like a hang.
- **Poll with a deadline and fail loudly.** A poll loop with no timeout turns "the graph is wrong"
  into "the session is stuck".

Newer builds also register these routes under an `/api` prefix. If a path answers 404, try the same
path under `/api` before assuming the server is broken.

## Reading a failure

| Signal | What it usually means |
|---|---|
| Connection refused or no answer | the server is down, or still starting. A cold start reads model folders and can take minutes |
| `400` with a body naming a node and an input | the graph does not match this install, or a link has the wrong type. The body names the input, and for a type error it names both types |
| An HTML page where JSON was expected | the port is serving something else, or a proxy sits in front of it |
| The run finishes but the file is wrong | the graph is right and the node semantics are not. Check output types next |
| Minutes of retries, then success | a tensor did not fit: attention emptied the cache and retried, or the decoder fell back to a tiled pass. Still a memory problem, and the retry is the symptom |

## Output types are the quiet trap

ComfyUI nodes are typed, and a graph links outputs by position, not by meaning. A background removal
node returns a `MASK`; a save node wants an `IMAGE`. Link the mask straight in and the submission is
refused with a `400` naming the input and both types. That one costs nothing.

The trap is the path that hides the type. Add one converter node, or feed any input typed `*` that
accepts everything, and the mask is written out as a greyscale picture with the file name of a
cutout. No error, no warning, and the file opens. The fix is a join node that recombines the source
image with the mask as alpha; the diagnosis is that a mask is never a picture of the cutout.

The general rule: after wiring an unfamiliar node, look at what the receiving input expects, not at
what the producing node is called.

## Memory

Budget against the smallest card the work has to run on, never the largest one available. A model
that peaks above it is not a candidate because it ranks better; that is a selection decision made on
evidence, not on hope.

- Resolution is the first lever, steps the second, batch size the third.
- Some paths retry instead of failing: attention empties the cache and tries again, and a video or
  audio decoder falls back to a tiled pass. Both are slow and leave the allocator thrashing, so ask
  for the cheap strategy up front when the job is known to be large. A node with no cheaper strategy
  fails the whole run instead, which is why the two outcomes look so different.
- Long single passes over audio or video are the usual cause. Slice the work and stitch in code.

## Comparing candidates honestly

The first render is always impressive and always the wrong one to judge. Fix the brief, fix the
model, vary the seed, strip the filenames, and judge the small view before the full size. Two or
three seeds per idea, and the winner has to survive the small view. The QA checklist in `SKILL.md` is
the rubric. Model selection is not decided here: it is a licence and evidence decision recorded in
the project's own register.

## Licence is per render, not per graph

The name of a checkpoint is not its licence. Record the weight actually loaded and the seed used
beside every output, then check that weight against the project's allow-list. Diffusion weights
range from permissive to research-only, and the difference costs a takedown, not an argument.

## Common mistakes

| Temptation | Reality |
|---|---|
| Hand-writing a graph when a script already builds it | The script encodes decisions you will forget; extend it |
| Running a long job before checking the nodes exist | The failure arrives after the sampling time is spent |
| Treating an empty dropdown as a bug | It is the loader reporting what it cannot see |
| Retrying the same graph with the same settings | If nothing changed, nothing will |
| Raising steps to fix a bad composition | Composition is the prompt and the brief, not the sampler |
| Judging the first render | It is the worst-informed judge of the set |
| Assuming the file on disk is the model's output | A converted mask saved as a PNG looks like a cutout |

## Red flags

- You started a long run without checking that every `class_type` exists on this install.
- You quoted a path, a weight name or a memory figure from this file rather than the project's own
  render-box document.
- You told someone a graph "should work" after a wiring change with no validation run.
- You diagnosed a memory failure as a graph failure, or the reverse.
- You compared candidates that were not the same size, or not stripped of their names.
- You named a model without naming its licence.
