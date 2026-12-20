---
title: "The Three Core Components of an AI Agent"
description: "Open the hood of an AI agent and see how the LLM, tools, and orchestration loop work together, one model call and tool result at a time."
section: "AI Agents"
order: 4
---

An agent can feel mysterious from the outside. You give it a goal, a few seconds pass, and somehow it searches, calculates, reads, writes, or updates something for you.

Under the hood, the basic shape is much less magical. Nearly every LLM-based agent is built from three parts:

1. an **LLM** that chooses a useful next move
2. **tools** that let the application read or change something outside the model
3. an **orchestration loop** that carries the task from one step to the next

People often call these the agent's **brain, hands, and nervous system**. That analogy is useful as long as we remember that all three are software. The model does not literally reach into a database, and the loop does not think. Each part has a different contract.

By the end of this lesson, you should be able to:

- explain the job of the LLM, tools, and orchestration loop without blending them together
- trace a tool call from the model's structured request to the returned observation
- explain why model selection is a tradeoff, not a leaderboard contest
- describe the state an orchestration loop must carry between model calls
- identify which component is responsible when a simple agent behaves incorrectly

We will stay with these three components. Reasoning patterns, long-term memory, evaluation, safety, and guardrails will get their own space later.

## First, see the whole machine

Here is the architecture we will keep returning to. Click each component and read its input, output, and boundary.

```agent-core-map
{
  "label": "Interactive agent anatomy",
  "title": "Three components, one running system",
  "instruction": "Select the LLM, tools, or loop. Notice that orchestration surrounds the exchange instead of sitting at the end of a pipeline.",
  "goal": "Plan a low-cost dinner using what is already in my kitchen, then add only the missing items to my shopping list.",
  "result": "A dinner plan, the chosen recipe, and a shopping list with the missing ingredients.",
  "state": "It keeps the goal, tool results, completed steps, and what should happen next.",
  "items": [
    {
      "kind": "llm",
      "title": "LLM",
      "metaphor": "Agent's brain",
      "job": "Interprets the goal and the latest observations, then proposes the next useful action or writes the final response.",
      "receives": "Instructions, the user's goal, available tool definitions, and the task state supplied by the application.",
      "produces": "Text or a structured request to call a specific tool with specific arguments.",
      "doesNot": "The model does not execute application code or preserve task state by itself between API calls.",
      "responsibilities": ["understand intent", "choose an action", "fill tool arguments", "interpret results", "compose the answer"]
    },
    {
      "kind": "tools",
      "title": "Tools",
      "metaphor": "Agent's hands",
      "job": "Provide narrow, real capabilities such as reading the pantry inventory, searching a recipe index, or updating a shopping list.",
      "receives": "A validated tool name and arguments from the agent runtime.",
      "produces": "A success result or error in a form the orchestration layer can return to the model.",
      "doesNot": "A tool does not decide when it should run. It performs the operation requested by the controller.",
      "responsibilities": ["read live data", "call APIs", "query storage", "run code", "perform actions"]
    },
    {
      "kind": "loop",
      "title": "Orchestration loop",
      "metaphor": "Agent's nervous system",
      "job": "Runs the process. It assembles context, calls the model, routes tool requests, records observations, handles control flow, and decides when another iteration is allowed.",
      "receives": "The user goal, application rules, model outputs, tool results, errors, and current task state.",
      "produces": "The next model call, an executed tool call, a request for user input, or a completed run.",
      "doesNot": "The loop does not replace the model's judgment or the tools' capabilities. It coordinates both.",
      "responsibilities": ["route calls", "carry state", "control the flow", "handle failures", "stop the run"]
    }
  ]
}
```

The most important detail in that picture is the shape of the loop. The components are not a simple assembly line that runs once:

**LLM → tools → loop → done**

The loop is the controller around a repeated exchange:

**state → LLM decision → optional tool execution → new observation → updated state → LLM decision again**

Sometimes the first model call produces the final answer and no tool is needed. Sometimes the agent calls one tool. Sometimes it takes several model calls and several tools. The route depends on what the latest result reveals.

## 1. The LLM is the decision engine

The LLM sits at the decision point. Give it the current picture of the task and it can answer one practical question:

> Given the goal, the available actions, and what has happened so far, what should happen next?

That next move usually has one of two shapes:

- **Respond:** produce text for the user because the task is complete or more information is needed.
- **Request a tool:** produce structured data naming a tool and the arguments to pass to it.

The word *request* matters. The LLM can ask for `pantry.get_items`, but the surrounding application is the part that runs it.

### What the model actually receives

On each iteration, the orchestration layer assembles a bundle of context. A simplified version might contain:

```text
Application instructions
User goal
Available tool names, descriptions, and input schemas
Relevant messages and task state
Results from tools already called
```

The model does not wake up with a hidden connection to your pantry service or a durable memory of the previous iteration. If a fact matters for the next choice, the application has to put that fact into the next model call.

In our dinner planner, the first call might include the user's goal and three tool definitions. After the pantry tool runs, the second call also includes this observation:

```json
{
  "items": ["rice", "chickpeas", "tomatoes", "onion", "yogurt"],
  "checkedAt": "2026-08-09T18:10:00+05:00"
}
```

Now the model can choose recipes that use those ingredients. The model did not learn this pantry inventory during training. It knows it because the loop supplied a fresh observation.

### What the LLM contributes

Inside an agent, the model is commonly responsible for:

- turning an informal request into a workable goal
- noticing constraints such as budget, time, or permission
- choosing which available tool best fits the next step
- filling the tool's arguments from the conversation
- reading a tool result and deciding whether it is enough
- translating raw results into a useful final response

One model can handle all of those jobs, but that is an architecture choice, not a law. A production system might use a small model to classify requests and a more capable model only for difficult decisions. It might also use a separate model to process images or audio.

### Choosing a model is a tradeoff

There is no universally best model for every agent. A model that is excellent at a difficult debugging task may be wasteful for tagging thousands of short messages. A tiny fast model may be perfect for routing but unreliable when a tool has a complicated schema.

Try the three jobs below. The bars are teaching aids, not benchmark claims. Their purpose is to show how the desired profile changes with the task.

```agent-model-lab
{
  "label": "Model selection playground",
  "title": "The useful model changes when the job changes",
  "instruction": "Choose a task. Compare task fit, speed, economy, and context needs instead of chasing one overall score.",
  "scenarios": [
    {
      "id": "triage",
      "title": "Route short messages",
      "task": "Classify a large stream of two-sentence customer messages into one of six support queues.",
      "priority": "low latency, predictable structure, and low cost per call",
      "profile": "A small, fast instruction-following model",
      "explanation": "The labels are known and the input is short. Paying for maximum capability on every message would add cost and delay without much benefit.",
      "metrics": [
        {"label": "Task complexity", "value": 2},
        {"label": "Speed need", "value": 5},
        {"label": "Economy need", "value": 5},
        {"label": "Context need", "value": 1}
      ]
    },
    {
      "id": "proposal",
      "title": "Compare long proposals",
      "task": "Read two lengthy vendor proposals, find conflicting claims, and build a cited comparison for a purchasing team.",
      "priority": "large context, careful extraction, and reliable citation to supplied pages",
      "profile": "A capable model with strong long-context performance",
      "explanation": "The model must keep details from distant sections in view. Context handling and extraction quality matter more than the lowest possible response time.",
      "metrics": [
        {"label": "Task complexity", "value": 4},
        {"label": "Speed need", "value": 2},
        {"label": "Economy need", "value": 3},
        {"label": "Context need", "value": 5}
      ]
    },
    {
      "id": "debug",
      "title": "Diagnose a tricky failure",
      "task": "Inspect logs and a small codebase to find why a background job sometimes records the same payment twice.",
      "priority": "careful multi-step problem solving and dependable tool decisions",
      "profile": "A stronger problem-solving model with reliable tool use",
      "explanation": "A wrong guess can send the agent through many useless tool calls. Better decisions may reduce the total number of iterations enough to justify a slower, costlier model call.",
      "metrics": [
        {"label": "Task complexity", "value": 5},
        {"label": "Speed need", "value": 2},
        {"label": "Economy need", "value": 2},
        {"label": "Context need", "value": 4}
      ]
    }
  ]
}
```

When comparing models for an agent, look at the whole run:

| Question | Why it matters |
| --- | --- |
| Does it follow structured instructions reliably? | Tool calls must match the expected shape. |
| Does it choose the right tool? | A valid call to the wrong tool is still a bad decision. |
| How much context can it use well? | The loop may need to supply documents, history, and observations. |
| How long does one call take? | Every extra loop iteration adds another model call. |
| What does one completed task cost? | A cheap call can become expensive if weak decisions create many retries. |
| Can it handle the input types you need? | Some agents need text only; others need images, audio, or files. |

The right unit is often **cost and latency per successful task**, not cost and latency per model call.

```lesson-check
{
  "id": "llm-boundary",
  "label": "Check the model boundary",
  "question": "The dinner agent returns a structured request for pantry.get_items. What happened?",
  "options": [
    {
      "id": "a",
      "text": "The LLM read the pantry database directly",
      "feedback": "The model produced a request. It does not have a direct database connection."
    },
    {
      "id": "b",
      "text": "The LLM proposed an action for the application to execute",
      "feedback": "Correct. A tool call from the model is structured output that the agent runtime must handle."
    },
    {
      "id": "c",
      "text": "The LLM permanently memorized the pantry contents",
      "feedback": "No pantry result exists yet, and task context is not permanent model training."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. The model chooses; the runtime executes.",
  "explanation": "Keep the decision boundary separate from the execution boundary. It will make agent code much easier to reason about."
}
```

## 2. Tools give the agent real capabilities

A standalone LLM can produce information. A tool-connected agent can also **inspect current systems and cause permitted changes**.

A tool can wrap almost any operation your application knows how to perform:

- search a product catalog
- read a sensor value
- query a database
- calculate a route
- run a test command
- create a draft document
- add an item to a shopping list

This is why tools are called the agent's hands. They turn a language model's proposed action into something that can affect the task.

### A tool has two halves

From the model's side, a tool is a **contract**:

- a name
- a description of when to use it
- a schema describing valid arguments

From the application's side, a tool is an **executor**:

- code that validates the arguments
- code that calls a service, database, or local function
- code that returns a useful result or error

Here is a simplified tool definition from the dinner agent:

```ts
const pantryTool = {
  name: "pantry.get_items",
  description:
    "Return the ingredients currently available in the user's pantry. " +
    "Use this before searching for recipes based on ingredients at home.",
  inputSchema: {
    type: "object",
    properties: {
      includeExpired: {
        type: "boolean",
        description: "Whether expired items should be included.",
      },
    },
    required: ["includeExpired"],
    additionalProperties: false,
  },
};
```

The description is not decoration. It helps the model decide when the tool is appropriate. The schema is not a suggestion. It gives the runtime a concrete shape to validate.

If two tools have vague, overlapping descriptions, the model has to guess. If one tool accepts a giant unstructured string, your application has to guess. Good tools remove guessing from both sides.

### Read tools and action tools

It helps to separate tools by what they do.

**Read tools observe the world.** They search, fetch, list, inspect, or calculate. `pantry.get_items` and `recipes.search` are read tools.

**Action tools change the world.** They create, update, send, buy, delete, publish, or schedule. `shopping_list.add_items` is an action tool.

The technical mechanism can look identical to the model, but the effect is different. Reading the shopping list returns information. Adding three items changes persistent data.

We will cover permissions and safeguards in a later lesson. For now, remember the engineering boundary: the model emits a request, and application code decides how that request is handled.

### What happens during a tool call

Suppose the model produces this structured output:

```json
{
  "tool": "recipes.search",
  "arguments": {
    "ingredients": ["rice", "chickpeas", "tomatoes", "onion", "yogurt"],
    "maxTotalMinutes": 35,
    "maxMissingIngredients": 2
  }
}
```

The model has not searched anything yet. The application now has work to do:

1. Find the registered tool named `recipes.search`.
2. Validate the arguments against its schema.
3. Execute the function or API call.
4. Convert the result into a compact, useful observation.
5. Append that observation to the task state for the next model call.

The result might look like this:

```json
{
  "matches": [
    {
      "id": "chickpea-tomato-pilaf",
      "totalMinutes": 30,
      "missing": ["lemon"],
      "estimatedExtraCost": 0.8
    },
    {
      "id": "spiced-rice-bowls",
      "totalMinutes": 25,
      "missing": ["cucumber", "mint"],
      "estimatedExtraCost": 2.4
    }
  ]
}
```

That observation gives the LLM something new to judge. Because the first recipe is cheaper and needs only one extra ingredient, it better fits the goal.

### A tool should be narrow enough to understand

Compare these designs:

```text
do_everything(request: string)
```

```text
pantry.get_items(includeExpired: boolean)
recipes.search(ingredients, maxTotalMinutes, maxMissingIngredients)
shopping_list.add_items(items, sourceRecipeId)
```

The first tool hides all of the important choices inside one vague operation. The second set exposes clear capabilities. The model can choose deliberately, the runtime can validate each request, and you can inspect which step failed.

More tools are not automatically better. A long menu of nearly identical tools can make selection harder and increase the context sent on every model call. Give the agent the smallest set of clear capabilities it needs for the job.

```lesson-check
{
  "id": "tool-result-flow",
  "label": "Follow the result",
  "question": "recipes.search returns two matches. How does the LLM learn about them?",
  "options": [
    {
      "id": "a",
      "text": "The tool changes the model's trained weights",
      "feedback": "A tool result is task context, not a training update."
    },
    {
      "id": "b",
      "text": "The orchestration layer adds the result to the next model call",
      "feedback": "Correct. The observation becomes part of the state the model receives next."
    },
    {
      "id": "c",
      "text": "The LLM watches the API call while it runs",
      "feedback": "The application runs the call. The model only sees the result that is returned to it."
    }
  ],
  "correctOptionId": "b",
  "success": "Right. The loop is the courier between the tool runtime and the model.",
  "explanation": "Tools and models do not share a hidden channel. The application explicitly carries results between them."
}
```

## 3. The orchestration loop runs the agent

The orchestration loop is ordinary application code with an unusually important job. It keeps asking:

> What did the model return, what should the application do with it, and should the run continue?

This layer is sometimes called the **agent runtime**, **controller**, **runner**, or **orchestrator**. Libraries can provide a starting point, but your application still owns the behavior.

### What the loop has to coordinate

A useful loop typically handles:

- **context assembly:** choose what instructions, history, tool definitions, and observations enter the next model call
- **model routing:** select which model or model configuration should handle this step
- **tool routing:** find the requested tool, pass arguments, and return the result
- **working state:** track the goal, completed actions, observations, errors, and current status
- **flow control:** continue, retry, ask the user, switch direction, or finish
- **stopping:** end when the task is complete or the run cannot usefully continue

This is why orchestration is where much of the real engineering complexity lives. Calling an LLM API once is straightforward. Keeping a multi-step task coherent when tools fail, results are partial, and the route changes is harder.

### A minimal loop in code

Real runtimes have more detail, but this skeleton shows the ownership clearly:

```ts
async function runAgent(goal: string) {
  const state = createTaskState(goal);

  while (!state.finished) {
    const context = buildContext(state, availableTools);
    const decision = await callModel(context);

    if (decision.type === "final") {
      state.finish(decision.answer);
      continue;
    }

    if (decision.type === "tool_call") {
      const result = await executeTool(
        decision.tool,
        decision.arguments
      );

      state.record(decision, result);
      continue;
    }

    state.pauseForUser(decision.question);
  }

  return state.answer;
}
```

Look at what the model does in that code: it returns a **decision**. Look at what the tools do: they perform named operations. Everything else belongs to orchestration.

The `while` statement is the easy part. The hard questions hide inside `buildContext`, `executeTool`, and `state.record`:

- Which old observations still matter?
- How should a tool error be represented?
- Does the same failed call deserve a retry?
- Has the requested outcome already been reached?
- Is the agent waiting for the user or truly finished?

Those are controller questions, even when the model helps answer some of them.

### Walk one complete run

Now step through the dinner planner. Pay attention to which component is active in each card.

```agent-loop
{
  "label": "Interactive execution trace",
  "title": "One dinner plan, three cooperating components",
  "goal": "Plan a low-cost dinner from ingredients at home and add only the missing items to my shopping list.",
  "steps": [
    {
      "phase": "perceive",
      "title": "The loop assembles the first model call",
      "body": "Orchestration packages the user's goal, the application instructions, and definitions for the pantry, recipe, and shopping-list tools.",
      "detail": "LOOP → context = goal + instructions + 3 tool definitions"
    },
    {
      "phase": "decide",
      "title": "The LLM asks to inspect the pantry",
      "body": "The model cannot choose a recipe from ingredients at home until it knows what is there. It emits a structured request instead of inventing an inventory.",
      "detail": "LLM → pantry.get_items({ includeExpired: false })"
    },
    {
      "phase": "act",
      "title": "The pantry tool reads current data",
      "body": "The runtime validates the arguments and executes the pantry integration. The tool returns rice, chickpeas, tomatoes, onion, and yogurt.",
      "detail": "TOOL → 5 usable pantry items"
    },
    {
      "phase": "observe",
      "title": "The loop records the observation",
      "body": "Orchestration appends the pantry result to working state and builds another model call. The model now receives information it did not have on the first iteration.",
      "detail": "LOOP → state.observations += pantry result"
    },
    {
      "phase": "decide",
      "title": "The LLM requests a constrained recipe search",
      "body": "Using the pantry result and the original low-cost constraint, the model asks for quick recipes that need no more than two missing ingredients.",
      "detail": "LLM → recipes.search({ maxTotalMinutes: 35, maxMissingIngredients: 2, ... })"
    },
    {
      "phase": "act",
      "title": "The tools search, then update the list",
      "body": "The recipe search returns two matches. On the following decision, the model selects the cheaper chickpea tomato pilaf and requests that lemon be added to the shopping list.",
      "detail": "TOOLS → 2 matches; shopping_list.add_items({ items: [\"lemon\"] })"
    },
    {
      "phase": "observe",
      "title": "The loop confirms the change",
      "body": "The shopping-list tool reports success. Orchestration records the chosen recipe and the confirmed list update, then asks the model what should happen next.",
      "detail": "LOOP → goal check with recipe selected + list update confirmed"
    },
    {
      "phase": "finish",
      "title": "The LLM writes the answer and the loop stops",
      "body": "The model explains the dinner choice, lists the pantry ingredients it will use, and confirms that lemon was added. The controller marks the task complete instead of calling another tool.",
      "detail": "FINAL → chickpea tomato pilaf; 30 minutes; one item added"
    }
  ]
}
```

The loop called the model more than once. Each call was a fresh inference over an updated context. The continuity came from the task state that orchestration carried forward.

### Working state is not the same as long-term memory

For this lesson, **state** means the live record of one run:

```text
goal
available tools
messages and observations
completed actions
current status
final answer, if finished
```

That is enough to keep the dinner task coherent. A system that remembers food preferences next month needs a longer-term memory design, which is a separate topic.

```lesson-check
{
  "id": "loop-ownership",
  "label": "Find the owner",
  "question": "The recipe tool times out. Which component should catch the error, record it, and decide whether the run gets another iteration?",
  "options": [
    {
      "id": "a",
      "text": "The orchestration loop",
      "feedback": "Correct. The controller owns execution flow and task state."
    },
    {
      "id": "b",
      "text": "The LLM's training process",
      "feedback": "Training is not part of this live agent run."
    },
    {
      "id": "c",
      "text": "The recipe database by itself",
      "feedback": "The service can return an error, but it does not control the agent's next iteration."
    }
  ],
  "correctOptionId": "a",
  "success": "Yes. Failures become state, and orchestration controls what happens next.",
  "explanation": "The model may suggest a recovery after it sees the error, but the runtime must catch, represent, and route that error first."
}
```

## What each component knows and owns

When an agent misbehaves, this table is a useful debugging map.

| Component | Knows about | Owns | Typical symptom when it is weak |
| --- | --- | --- | --- |
| LLM | The context supplied on this call | Interpreting the goal and proposing the next action | Chooses the wrong tool, fills poor arguments, or misunderstands the result |
| Tools | Their own operation and input contract | Reading or changing a specific external system | Returns stale, malformed, incomplete, or incorrect data |
| Orchestration loop | The run, its state, and registered components | Routing, context assembly, execution flow, and stopping | Loses observations, repeats calls, routes incorrectly, or never finishes |

Notice how this changes debugging. If `shopping_list.add_items` received the correct item but stored it twice, inspect the tool implementation. If the model requested the same valid update twice because the first success result disappeared, inspect state handling. If the state was correct but the model ignored the confirmation, inspect the model context and task instructions.

Calling every problem an “LLM problem” hides the architecture you need to fix.

## What happens when one piece is missing?

### LLM without tools

You have a language interface that can explain what someone could cook, but it cannot inspect the current pantry or update a real list. This can still be a useful chatbot.

### Tools without an LLM

You have regular software capabilities. A developer can connect them in a fixed sequence, which gives you a workflow or ordinary application. There is no model choosing among actions from natural-language context.

### LLM and tools without a continuing loop

The model might choose one tool and format one result. That can be a good tool-using assistant, but it cannot keep adapting across several observations unless application code carries the process forward.

### Loop without useful state

The controller can make repeated calls, but every iteration behaves as if the earlier steps never happened. The agent repeats itself or contradicts its own tool results.

The three components are necessary as a mental model, but quality depends on the interfaces between them.

## The interfaces matter more than the metaphors

“Brain, hands, nervous system” is easy to remember. When you start building, replace the metaphor with three concrete contracts.

### Model contract

```text
context in → final response or structured tool request out
```

### Tool contract

```text
validated arguments in → observation or error out
```

### Loop contract

```text
task state in → route one step, update state, continue or stop
```

If those boundaries are clear, you can swap a model, rewrite a tool, or change the loop without rebuilding the entire system. If those boundaries are blurry, every bug looks like it belongs everywhere.

## A practical first build

When you build your first small agent, keep the architecture deliberately boring:

1. Choose one narrow goal with a clear finish line.
2. Start with one model that follows structured tool instructions reliably.
3. Expose two or three tools with distinct names and strict schemas.
4. Store every decision and observation in one explicit task-state object.
5. Run a loop that handles only three outcomes: final response, tool request, or question for the user.
6. Log which component acted at every step so you can trace a failed run.

Do not begin with ten models, forty tools, and five layers of hidden state. Complexity is much easier to add than to understand.

## Put the machine back together

Read this from left to right, then fill the missing idea from memory:

1. The **loop** packages the goal, tool definitions, and current state.
2. The **LLM** returns either a response or a structured tool request.
3. The **runtime** validates the request and executes the selected tool.
4. The **tool** returns an observation or error.
5. The **loop** records the result and decides whether to call the model again.

An agent stays coherent because [the orchestration loop carries state and routes each new result into the next decision](recall:what-connects-one-agent-step-to-the-next).

```lesson-check
{
  "id": "three-components-final",
  "label": "Final assembly check",
  "question": "A model selects recipes correctly, and every tool works in isolation. During a run, the agent keeps adding the same lemon because it never remembers the successful update. Where should you look first?",
  "options": [
    {
      "id": "a",
      "text": "Model pretraining data",
      "feedback": "The model already made a valid choice. The live confirmation is being lost between iterations."
    },
    {
      "id": "b",
      "text": "Orchestration state and result handling",
      "feedback": "Correct. A successful tool result must be recorded and supplied to the next decision."
    },
    {
      "id": "c",
      "text": "The shopping-list button color",
      "feedback": "Presentation does not explain why the runtime lost a completed action."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. The model and tool can both be correct while the agent system is still broken.",
  "explanation": "Agents are systems. Debug the boundary that failed instead of blaming the most visible component."
}
```

The compact version is worth keeping:

> **LLM chooses. Tools do. The loop connects, remembers, and controls.**

That is the core machine. Everything we add later will make one of those responsibilities more capable, more reliable, or easier to operate.
