---
title: "Reasoning Patterns in AI Agents"
description: "Learn how Chain-of-Thought, ReAct, and Tree-of-Thoughts shape an agent's next decision, then choose the smallest pattern that fits the task."
section: "AI Agents"
order: 3
---

The previous lesson opened the agent and separated three responsibilities: the LLM chooses, tools act, and the orchestration loop carries state from one step to the next. That tells us **which component owns a decision**, but it does not tell us **how the decision should be made**.

Suppose an agent must design a 90-minute workshop. It could commit to the first plausible schedule, check live room and inventory data as it works, or compare several schedules before choosing one. The same model, tools, and loop can support all three approaches. What changes is the **reasoning pattern**, the control strategy used to turn the current task state into a next move.

By the end of this lesson, you should be able to:

- distinguish a reasoning pattern from the components that run an agent
- trace Chain-of-Thought, ReAct, and Tree-of-Thoughts from input to output
- choose a pattern from the shape of the task instead of its fashionable name
- explain why a visible rationale is not the same as a faithful audit log
- record the decisions and evidence that make an agent run debuggable

We will stay with these three foundational patterns. Self-consistency, reflection, plan-and-execute, formal search algorithms, and multi-agent debate are useful extensions, but they belong after this mental model is firm.

## One decision problem, three shapes

A reasoning pattern answers a practical controller question:

> Given the goal, constraints, and current evidence, how many candidate next steps should the system consider, and what information should affect the choice?

The three patterns give different answers. The structural difference is the state that stays alive:

| Pattern | State kept active | What changes the next step | Natural fit |
| --- | --- | --- | --- |
| Chain-of-Thought (CoT) | One developing line of reasoning | The intermediate work already generated | A problem whose needed facts are present and whose route can be decomposed |
| ReAct | One task state plus action results | A fresh observation from a tool or environment | A task whose next move depends on what actually happens |
| Tree-of-Thoughts (ToT) | Several partial solutions | An evaluator and a search controller | A problem where early choices create meaningfully different futures |

These are not three levels on a ladder. A longer name does not mean a better design. Each pattern buys a different capability and creates a different cost.

## Chain-of-Thought: develop one line of reasoning

Chain-of-Thought prompting asks a model to produce useful intermediate reasoning before the final answer. The original paper studied few-shot prompts containing worked reasoning examples, not merely final answers, and described a chain of thought as a series of intermediate reasoning steps. [Wei and colleagues introduced and evaluated that prompting method in 2022](https://arxiv.org/abs/2201.11903).

The smallest useful model is:

```text
problem + known facts
    -> intermediate representation
    -> another justified step
    -> final answer
```

The intermediate representation might be an equation, a list of constraints, a decomposition into subproblems, or a short plan. The point is not to make the answer longer. The point is to give the generation somewhere to place information that must be combined before answering.

### Use it when the evidence is already present

Consider a fictional community makerspace. It has already supplied every fact needed for this scheduling question:

```text
Goal: Build a 90-minute beginner workshop for 18 learners.

Known constraints:
- 15 minutes for welcome and safety
- 10 minutes for wrap-up
- two hands-on rounds of equal length
- a 5-minute reset between rounds
- 6 workbenches
```

A concise reasoning trace can make the arithmetic and grouping inspectable:

```text
1. Activity time = 90 - 15 - 10 - 5 = 60 minutes.
2. Two equal rounds therefore receive 30 minutes each.
3. Eighteen learners across six benches gives three learners per bench.
4. Plan: welcome 15, round one 30, reset 5, round two 30, wrap-up 10.
```

Nothing in that problem requires a live lookup. The route is mostly linear, and each intermediate result supports the next one. A deterministic function could do the arithmetic even more reliably, but CoT is useful when the decomposition is expressed in ordinary language or varies from request to request.

CoT can be elicited with worked examples, as in the original few-shot method. A later paper showed that a short instruction to reason step by step could also improve zero-shot performance on the models and benchmarks it tested. [Kojima and colleagues called this Zero-shot-CoT](https://arxiv.org/abs/2205.11916). Treat that phrase as a historical prompting result, not as a universal incantation. Model behavior changes, and a worked example or a structured decomposition may be clearer than a generic request to think longer.

### What CoT does not add

CoT does not supply missing evidence. If the workshop planner does not know whether a room is free, another paragraph of reasoning cannot reveal the calendar. If the inventory count is stale, a beautifully organized schedule can still be wrong.

CoT also follows one developing route. An early assumption can shape every later step, even when another starting point would have produced a better solution. Asking for several independent candidates is not yet Tree-of-Thoughts unless the system keeps, evaluates, and expands partial states deliberately.

Most importantly, visible reasoning text is not a guaranteed transcript of the model's internal computation. Research on chain-of-thought faithfulness has found cases where stated reasoning omitted factors that influenced the answer. [Anthropic's 2025 study explains both the result and its experimental limits](https://www.anthropic.com/research/reasoning-models-dont-say-think). A rationale can still be useful, but it should be treated as a generated artifact to check, not privileged truth.

For an engineered system, ask for what you actually need:

- a concise justification that a reviewer can verify
- explicit constraints and calculations
- citations to evidence
- structured actions and observations
- a final answer separated from the working notes

Do not make access to a raw private chain of thought a requirement for correctness or observability.

```lesson-check
{
  "id": "cot-missing-evidence",
  "label": "Find the boundary",
  "question": "The workshop plan is internally consistent, but it assumes six soldering kits are available. The inventory has not been checked. What is the next useful move?",
  "options": [
    {
      "id": "a",
      "text": "Generate a longer Chain-of-Thought about the kits",
      "feedback": "More internal reasoning cannot establish a live inventory fact."
    },
    {
      "id": "b",
      "text": "Read the inventory through an approved tool",
      "feedback": "Correct. The missing item is evidence from outside the model, not another inference from the prompt."
    },
    {
      "id": "c",
      "text": "Treat six benches as proof that six kits exist",
      "feedback": "A bench count and a kit count are different facts. The inference is unsupported."
    }
  ],
  "correctOptionId": "b",
  "success": "Right. Reasoning combines evidence; it does not manufacture evidence.",
  "explanation": "When the next decision depends on current external state, the agent needs an observation."
}
```

## ReAct: let action results revise the reasoning

ReAct joins **reasoning** and **acting** in an interleaved trajectory. In the original formulation, the model produced task-specific actions, the environment returned observations, and later reasoning could update the plan from those observations. [The ReAct paper introduced this thought-action-observation pattern](https://arxiv.org/abs/2210.03629).

A simplified cycle looks like this:

```text
current state
    -> short decision or plan update
    -> structured action request
    -> runtime executes the action
    -> observation enters task state
    -> choose again or finish
```

The word *structured* matters. A production system does not need to print the literal labels `Thought`, `Action`, and `Observation` in one block of prose. It can store a short decision summary, emit a typed tool request, execute that request in ordinary code, and append the result as a typed observation. The control relationship is ReAct even when the wire format looks different from the research prompt.

### Follow the workshop planner into the world

Now the makerspace request includes facts the prompt cannot provide:

> Design the workshop for next Saturday afternoon. Use an accessible room with six benches, adapt the plan to current kit inventory, and propose the schedule without reserving anything.

Step through the run. Notice that the observation does not merely confirm the plan. It changes it.

```agent-loop
{
  "label": "Interactive ReAct trace",
  "title": "A workshop plan grounded in live observations",
  "goal": "Propose a 90-minute beginner workshop next Saturday afternoon for 18 learners. Use an accessible room with six benches, adapt to current inventory, and do not reserve anything.",
  "steps": [
    {
      "phase": "perceive",
      "title": "The loop assembles the task state",
      "body": "The state contains the goal, the 90-minute time budget, the accessibility and bench constraints, the available room and inventory tools, and the instruction not to reserve.",
      "detail": "KNOWN: 18 learners, 90 minutes, 6 benches, proposal only"
    },
    {
      "phase": "decide",
      "title": "The model identifies the first missing fact",
      "body": "A schedule is useless without a suitable time and room. The next useful move is to search the live room calendar before refining activities.",
      "detail": "DECISION SUMMARY: find a feasible room before committing to a plan"
    },
    {
      "phase": "act",
      "title": "The runtime searches the room calendar",
      "body": "The model emits a structured request. Application code validates and executes it. No reservation is made because the user requested a proposal only.",
      "detail": "rooms.search({ date: nextSaturday, period: afternoon, accessible: true, minBenches: 6 })"
    },
    {
      "phase": "observe",
      "title": "A feasible room enters the state",
      "body": "The tool returns Cedar Room from 14:00 to 16:00, with step-free access and six benches. The agent now has a valid 90-minute window but still lacks the kit count.",
      "detail": "OBSERVATION: Cedar Room available; 6 benches; accessible; not reserved"
    },
    {
      "phase": "decide",
      "title": "The model requests the next needed observation",
      "body": "Room capacity is settled. The design now depends on how many safe practice kits and boards are actually available.",
      "detail": "DECISION SUMMARY: inspect inventory before choosing group size"
    },
    {
      "phase": "act",
      "title": "The runtime reads current inventory",
      "body": "The inventory tool checks the makerspace record and returns the usable counts with a timestamp.",
      "detail": "inventory.get({ items: [safetyKit, practiceBoard] })"
    },
    {
      "phase": "observe",
      "title": "The first plan no longer fits",
      "body": "The tool reports six safety kits and twelve practice boards. One kit and one board per learner is impossible, so the task state now records a resource constraint instead of hiding it.",
      "detail": "OBSERVATION: 6 kits; 12 boards; individual setup is infeasible"
    },
    {
      "phase": "decide",
      "title": "The model adapts the plan",
      "body": "The agent proposes six groups of three at the six benches. Each group shares a safety kit and uses two practice boards across two rounds, while members rotate through hands-on and inspection roles.",
      "detail": "PLAN UPDATE: 6 groups of 3; shared kit; 2 boards per group"
    },
    {
      "phase": "finish",
      "title": "The agent returns a grounded proposal",
      "body": "The final response names Cedar Room, presents the 90-minute schedule, explains the group rotation, cites the observed inventory counts, and states clearly that no reservation was made.",
      "detail": "STOP REASON: all proposal constraints addressed; no authorized action remains"
    }
  ]
}
```

ReAct is useful because the world gets a vote. The room calendar can reject an assumed time. Inventory can invalidate an individual setup. A test runner can reveal that a code change failed. Each observation updates the state that shapes the next decision.

That grounding does not guarantee a correct run. The model can choose the wrong tool, misread a valid result, repeat an action, or stop too early. ReAct adds a feedback channel, not infallibility.

### What to make visible

For a ReAct-style agent, the dependable trace is the process boundary:

1. What goal and constraints were active?
2. What action did the model request?
3. What arguments did the runtime validate?
4. What result or error did the tool return?
5. What task state changed?
6. Why did the controller continue, pause, or stop?

A short decision summary can help a human follow the run. The tool request and observation provide stronger operational evidence because they record what crossed the software boundary.

```lesson-check
{
  "id": "react-next-observation",
  "label": "Predict the next move",
  "question": "The room search returns no accessible room next Saturday afternoon. The user has not allowed a different day or an inaccessible room. What should the agent do next?",
  "options": [
    {
      "id": "a",
      "text": "Invent a room so the schedule can continue",
      "feedback": "That discards the observation and fabricates the missing resource."
    },
    {
      "id": "b",
      "text": "Reserve the closest room anyway",
      "feedback": "The room would violate a constraint, and reservation is outside the user's permission."
    },
    {
      "id": "c",
      "text": "Report the conflict and ask which constraint may change",
      "feedback": "Correct. The observation blocks the current route, and only the user can relax the date or room requirement."
    }
  ],
  "correctOptionId": "c",
  "success": "Exactly. A good ReAct loop lets evidence change the route, including handing the decision back to the user.",
  "explanation": "Acting on observations does not grant permission to rewrite the goal."
}
```

## Tree-of-Thoughts: keep several partial solutions alive

Chain-of-Thought develops one route. ReAct revises one running route as evidence arrives. Some problems fail earlier than that: the first plausible choice sends the rest of the solution into a weak part of the search space.

Tree-of-Thoughts treats reasoning as search over several partial solutions. A *thought* in this framework is not a token or a mystical mental event. It is a coherent problem-solving unit, such as an equation, a proposed activity sequence, or a partial writing plan. The controller generates candidate thoughts, evaluates them, keeps promising states, and can backtrack when a branch becomes infeasible. [Yao and colleagues formalized this framework and combined language-model generation and evaluation with search procedures](https://arxiv.org/abs/2305.10601).

A practical ToT design needs four things:

1. **State representation.** What information defines a partial solution?
2. **Candidate generator.** How are several useful next thoughts proposed?
3. **Evaluator.** What evidence or rubric makes one partial state more promising than another?
4. **Search controller.** How many states stay alive, when are branches expanded, and when does the system backtrack or stop?

Without those pieces, "give me three ideas and pick the best" is just a brainstorm inside one prompt. It may be useful, but it is not yet a controlled tree search.

### Search the workshop plan instead of accepting the first draft

After the ReAct trace, the planner knows the room and inventory facts. It still has several ways to organize 18 learners around six benches and six kits. Early layout choices affect hands-on time, staffing, and safety.

```mermaid
flowchart TB
    Root["Known state<br/>18 learners, 90 minutes<br/>6 benches, 6 kits, 2 facilitators"]

    Root --> A["A: one shared lab<br/>Prune nine pairs: needs 9 benches<br/>Keep six groups of three"]
    Root --> B["B: rotating stations<br/>Prune three staffed: needs 3 facilitators<br/>Keep two staffed and one self-guided"]
    Root --> C["C: two short cohorts<br/>Prune: safety and practice do not fit"]

    A -->|viable| E["Evaluate hands-on time<br/>supervision, transitions, and safety"]
    B -->|viable| E
    C -->|reject| X["Infeasible"]
    E --> S["Select rotating stations<br/>then validate the detailed timetable"]
```

The tree makes rejected alternatives useful. Each prune records a reason tied to a constraint. The evaluator can compare the two feasible candidates on explicit criteria instead of relying on which one the model happened to mention first.

The evaluator is also the fragile part. A model's self-score is still a model output. Whenever possible, connect evaluation to checks the runtime can verify:

- arithmetic totals for the 90-minute schedule
- bench, kit, and facilitator counts
- required accessibility and safety constraints
- a human rubric for qualities that are genuinely subjective

ToT costs more than following one route. It generates and evaluates multiple states, and a wider or deeper search can multiply model calls. It earns that cost only when alternative branches are both meaningful and hard to recover after an early commitment.

```lesson-check
{
  "id": "tot-or-brainstorm",
  "label": "Name the search mechanism",
  "question": "A model writes eight complete workshop plans in one response and then names its favorite. What is still missing for a controlled Tree-of-Thoughts process?",
  "options": [
    {
      "id": "a",
      "text": "More descriptive names for the plans",
      "feedback": "Labels do not create a search procedure."
    },
    {
      "id": "b",
      "text": "Maintained partial states, evaluation, and branch control",
      "feedback": "Correct. ToT manages a search over partial solutions instead of sampling a flat list once."
    },
    {
      "id": "c",
      "text": "A tool call after every sentence",
      "feedback": "Tools may supply evidence, but they are not what makes the reasoning tree-shaped."
    }
  ],
  "correctOptionId": "b",
  "success": "Right. Several answers are not automatically a search tree.",
  "explanation": "The defining mechanism is stateful branching with an evaluator and a controller."
}
```

## Choose by task shape, not by prestige

The simplest adequate pattern is usually the easiest to test and operate. Anthropic's engineering guidance makes the same broader point for agentic systems: increase complexity only when it buys something the task needs, because extra agentic control trades cost and latency for flexibility. [See Building effective agents](https://www.anthropic.com/engineering/building-effective-agents).

Use these questions in order.

### 1. Are all required facts already present?

If yes, and one reasonable decomposition leads to the answer, use a single model call with a concise CoT-style plan or rationale. If a normal algorithm can solve the problem exactly, use the algorithm and let the model explain or translate the result.

If no, reasoning cannot fill the gap. The system needs retrieval, a tool, a user answer, or another source of evidence.

### 2. Does an external result determine the next move?

If yes, use a ReAct-style loop. Execute an approved action, record the observation, update state, and choose again. The number of iterations should emerge from the evidence, within the controller's limits.

If no, a fixed workflow or one model call may be enough.

### 3. Are several early choices worth exploring before commitment?

If yes, and a useful evaluator can distinguish partial solutions, ToT may earn its cost. Keep a bounded set of candidates, prune with explicit reasons, and validate the selected branch.

If no, branching adds work without adding useful information.

| Task shape | First pattern to consider | Main engineering risk |
| --- | --- | --- |
| Known facts, decomposable route | CoT or deterministic code | A plausible early mistake flows through the only path |
| Unknown external state, adaptive next step | ReAct | Bad observations, repeated actions, or weak stopping logic |
| Multiple consequential paths, useful evaluation | ToT | Search cost and an unreliable evaluator |

The patterns can compose. A planning system might use a small ToT search to compare workshop structures, then use ReAct to verify the chosen plan against calendars and inventory. A model call inside either controller may use a CoT-style decomposition. Composition is useful only when each layer has a distinct job.

```lesson-check
{
  "id": "choose-reasoning-pattern",
  "label": "Choose the smallest fit",
  "question": "A maintenance agent must diagnose a failed service. It can inspect logs, run one safe health check, and decide what to inspect next from each result. Which pattern best describes the core control flow?",
  "options": [
    {
      "id": "a",
      "text": "Chain-of-Thought only",
      "feedback": "A private line of reasoning cannot supply the live logs or health-check result."
    },
    {
      "id": "b",
      "text": "ReAct",
      "feedback": "Correct. Each external observation changes the next diagnostic action."
    },
    {
      "id": "c",
      "text": "Tree-of-Thoughts by definition",
      "feedback": "Branch search might help later, but the described requirement is an action-observation loop, not simultaneous exploration of several partial diagnoses."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. The environment supplies the evidence that controls the next step.",
  "explanation": "Start from the required control relationship. Add branch search only if competing diagnoses truly need to stay alive."
}
```

## Build an operational trace, not a thought transcript

Reasoning patterns become engineering only when the runtime can show what happened. The trace should record facts at the system boundaries, not pretend to expose a perfect inner monologue.

A compact step record might look like this:

```json
{
  "step": 7,
  "pattern": "react",
  "decisionSummary": "Individual setups are infeasible; group learners by bench.",
  "evidence": ["room-search-18", "inventory-read-42"],
  "action": null,
  "stateChange": {
    "groupCount": 6,
    "learnersPerGroup": 3,
    "boardsPerGroup": 2
  },
  "stopReason": null
}
```

That record does not reveal raw model internals. It gives an operator something better suited to debugging:

- the decision the application relied on
- the observations that supported it
- the exact state transition
- the action, if one crossed a tool boundary
- the reason the run continued or stopped

For ToT, add candidate identifiers, evaluator criteria, scores or labels, prune reasons, and the search budget consumed. For CoT, preserve checkable intermediate outputs such as equations, constraints, citations, or subproblem answers when they matter to review.

This creates a useful diagnostic map:

| Symptom | First place to inspect |
| --- | --- |
| The only reasoning path contains bad arithmetic | Replace the calculation with code or validate the intermediate result |
| The agent repeats the same valid tool call | ReAct state, observation handling, and stopping logic |
| A tool result is correct but the next decision ignores it | Context assembly and the state passed to the model |
| The best plan disappeared early | ToT evaluator, prune rule, and search width |
| The selected branch violates a hard constraint | Deterministic validation after search |
| The rationale sounds convincing but conflicts with the evidence | Trust the recorded evidence and re-evaluate the decision |

The trace does not make a weak decision correct. It makes the failure locatable.

## Common reasoning-pattern mistakes

### "More reasoning text means better reasoning"

Length is not a quality metric. Ask for the smallest representation that exposes the constraints and decisions you need to verify.

### "CoT turns a model into an agent"

CoT can happen inside one model call. An agent still needs the application architecture that carries state, executes tools, and controls another iteration.

### "ReAct means printing private thoughts"

No. The durable pattern is decision, structured action, observation, updated state. A short decision summary is enough when it tells operators why the action was chosen.

### "ToT is a larger brainstorm"

No. ToT keeps partial states, evaluates them, controls expansion, and can backtrack. A flat list of completed answers has no search state to revisit.

### "The most advanced pattern should handle every task"

Extra loops and branches consume time, money, and attention. Use fixed code for fixed logic, CoT for a useful decomposition, ReAct for environmental feedback, and ToT for consequential search.

## Reconstruct the three patterns

You can now rebuild the lesson from three questions.

1. **Is one path through known information enough?** Use CoT or deterministic code.
2. **Must the world answer before the next step is known?** Use ReAct so [observations update the task state before the model chooses again](recall:what-makes-react-adaptive).
3. **Must several partial solutions compete before commitment?** Use ToT so [generation, evaluation, and search operate over multiple live states](recall:what-makes-tot-a-search-process).

Keep the sharpest distinction in memory: Chain-of-Thought develops a path, ReAct grounds a path, and Tree-of-Thoughts searches among paths.

## References

- Jason Wei, Xuezhi Wang, Dale Schuurmans, et al. [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903). arXiv, first submitted January 28, 2022.
- Takeshi Kojima, Shixiang Shane Gu, Machel Reid, Yutaka Matsuo, and Yusuke Iwasawa. [Large Language Models are Zero-Shot Reasoners](https://arxiv.org/abs/2205.11916). arXiv, first submitted May 24, 2022; accepted at NeurIPS 2022.
- Shunyu Yao, Jeffrey Zhao, Dian Yu, et al. [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629). arXiv, first submitted October 6, 2022; published at ICLR 2023.
- Shunyu Yao, Dian Yu, Jeffrey Zhao, et al. [Tree of Thoughts: Deliberate Problem Solving with Large Language Models](https://arxiv.org/abs/2305.10601). arXiv, first submitted May 17, 2023.
- Anthropic. [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents). December 19, 2024.
- Anthropic Alignment Science Team. [Reasoning models don't always say what they think](https://www.anthropic.com/research/reasoning-models-dont-say-think). April 3, 2025.
