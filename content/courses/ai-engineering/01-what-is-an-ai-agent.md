---
title: "What Is an AI Agent?"
description: "Learn the difference between a chatbot, a fixed workflow, and an AI agent, then walk through an agent loop one decision at a time."
section: "AI Agents"
order: 1
---

A chatbot writes a polite reply. A workflow moves an invoice through five known steps. An agent looks at a goal, checks what happened, and chooses what to do next.

Those systems can all use the same language model. The difference is not how clever the text sounds. The difference is **who controls the next step**.

By the end of this lesson, you should be able to:

- explain the older, classical meaning of an agent
- recognize what people usually mean by an LLM-based agent
- separate a chatbot, a fixed workflow, and an agent by looking at their control flow
- trace a small agent from request to tool result to final answer
- spot systems that are marketed as agents but do not actually make dynamic decisions

We are staying at the boundary of the idea here. The machinery inside an agent, different reasoning patterns, memory design, safety, and guardrails each deserve their own lesson.

## Start with the three-way split

The cleanest way to understand an agent is to put it next to the two things it is most often confused with.

**A chatbot answers what you ask.** You send a message; it produces a response. The conversation may have many turns, but each turn still has the same basic shape: message in, message out.

**A workflow follows a route that somebody designed in advance.** Step A always leads to step B. It might contain an LLM in one of those steps, but the workflow itself does not reconsider the route.

**An agent chooses the route while it is working.** It has a goal, sees the current situation, and decides whether the next useful move is to call a tool, ask a question, try another approach, or stop.

```agent-system-map
{
  "label": "The important boundary",
  "title": "Same model, three different control flows",
  "instruction": "Choose a system and follow who controls its next move.",
  "items": [
    {
      "kind": "chatbot",
      "title": "Chatbot",
      "summary": "Answers what you ask",
      "description": "The application gives the model a message and returns the model's response. It may remember the conversation, but it is not working through an open-ended task loop.",
      "signal": "the next move is always to generate an answer.",
      "route": ["Question", "Generate answer", "Done"]
    },
    {
      "kind": "workflow",
      "title": "Workflow",
      "summary": "Runs a fixed sequence",
      "description": "A developer decides the route ahead of time. The steps can be powerful and can even call models, but the path is still encoded in ordinary software.",
      "signal": "the route is known before the run begins.",
      "route": ["Trigger", "Step A", "Step B", "Step C", "Done"]
    },
    {
      "kind": "agent",
      "title": "AI agent",
      "summary": "Chooses the next step",
      "description": "The surrounding program lets the model choose among available actions. Each result changes the situation, so the agent can continue, change direction, ask for missing information, or finish.",
      "signal": "the route is discovered from observations while the task is running.",
      "route": ["Goal", "Choose action", "Observe result", "Choose again ↺", "Finish"]
    }
  ]
}
```

This gives us a useful first test:

> If the path is written before the run, you are probably looking at a workflow. If the system chooses the path from what it observes during the run, you are probably looking at an agent.

```lesson-check
{
  "id": "invoice-workflow-or-agent",
  "label": "Try the boundary",
  "question": "An invoice app always extracts fields, checks the total, asks a manager for approval, and saves the result in that exact order. One step uses an LLM. What is the overall system?",
  "options": [
    {
      "id": "a",
      "text": "A chatbot",
      "feedback": "It does more than return a conversational answer. There is a multi-step process."
    },
    {
      "id": "b",
      "text": "A workflow",
      "feedback": "Correct. The presence of an LLM does not change the fixed control flow."
    },
    {
      "id": "c",
      "text": "An agent",
      "feedback": "Nothing in the description chooses a new route from the latest result. Every step is already prescribed."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. A workflow can contain AI without becoming an agent.",
  "explanation": "Classify the control flow, not the technology used inside one step."
}
```

## The older definition still matters

Long before language models, AI textbooks used a broad definition:

> An agent is a system that perceives an environment and acts in that environment.

That definition has three parts:

1. There is an **environment** outside the agent.
2. The agent can **perceive** some part of it.
3. The agent can **act**, which changes the environment or its own position in it.

A thermostat fits. It reads the room temperature, compares it with a target, and turns the heating on or off. A game character that sees nearby obstacles and moves toward a target fits too. Neither needs an LLM. Neither needs to speak.

This matters because **agent does not mean chatbot**, and it certainly does not mean conscious machine. It is a description of a system interacting with an environment.

Modern LLM discussions use the word more narrowly. Usually, they mean a software system in which a language model helps choose the next action while working toward a goal. The classical definition is still underneath it: perceive, choose, act, observe.

## What people mean by an LLM-based agent

For a first mental model, this equation is good enough:

> **LLM-based agent = model + tools + a control loop**

The **model** understands the request and helps choose a useful next move. The **tools** give the surrounding program ways to affect or inspect the outside world. The **loop** carries each result back into the task so another decision can be made.

That equation is a teaching shortcut, not a full production architecture. Regular software still has to execute tool calls, carry task state, enforce limits, and decide what information is passed into each model call. We will open those boxes in later lessons.

The analogy I keep in my head is a very smart person sitting in a closed room.

A standalone LLM has the knowledge it learned during training, the instructions you slide under the door, and a blank page for its reply. It can explain how to check tomorrow's weather, but it cannot see tomorrow's forecast unless somebody brings that information in.

An agent is the room turned into a small workstation. There are a few labelled phone lines to real services, a notebook that carries the task from one step to the next, and a runner who brings back the result of each call. The person is still the model. The workstation and the operating routine are the agent system.

### Four properties worth remembering

An LLM-based agent is usually:

- **Goal-directed.** It is trying to reach an outcome, not merely complete a sentence.
- **Autonomous within a boundary.** It can choose the next step without a human spelling out every step. This does not mean unlimited independence.
- **Able to act.** It can use the actions exposed by its application, such as searching, reading a file, running code, querying a database, or calling an API.
- **Iterative.** It can use what happened on one step to decide what to do on the next.

Tool use alone is not enough. A chatbot that always calls the weather API once and then formats the result may simply be a small workflow. The agent-like part appears when the result can change what the system chooses to do next.

## A model is not an agent

This distinction gets blurred because the model is the most visible part. It is the part that writes the answer, so it is tempting to call the model itself an agent. That is like calling an engine a car.

| Question | Standalone LLM call | LLM-based agent system |
| --- | --- | --- |
| What is it? | A model producing one completion | An application architecture wrapped around one or more model calls |
| What can it know right now? | Training plus the context supplied in the request | The same, plus fresh observations returned by permitted tools |
| What can it do? | Produce text or a structured request for an action | Have the runtime execute actions and return their results |
| Who controls the path? | The caller decides what happens before and after the model call | The agent can choose among available next actions during the run |
| Where does state live? | Not inherently in the model; the application supplies conversation context | The application carries task state from one loop step to the next |
| What happens after an error? | Nothing unless the caller sends the error back | The loop can observe the error and choose another move |
| When does it finish? | When the completion ends | When the goal is met, the agent needs help, or the run reaches a stopping condition |

There is one especially useful detail in that table: **models do not personally execute API calls**. A model can produce a structured request such as “call `flights.search` with these arguments.” Ordinary application code validates and executes that request, then puts the result into the next model context.

So when somebody says “the LLM searched the web,” the more accurate version is: the model chose a search action, the application performed it, and the result came back into the loop.

## The loop is where the agent appears

The loop is often drawn like this:

**Perceive → Decide → Act → Observe → Decide again**

You will also see **reason** instead of **decide**. I prefer *decide* in an introductory diagram because it names the thing the system must produce: a next action. A diagram can show a short decision summary without pretending to expose every internal model thought. We will deal with reasoning techniques separately.

Here is a small flight-search agent. Click through it slowly. The interesting part is not the tool call; it is how each new observation changes what should happen next.

```agent-loop
{
  "label": "Interactive execution trace",
  "title": "A flight search, one step at a time",
  "goal": "Find three nonstop flights from Austin to Zurich next Friday under $900. Do not book anything.",
  "steps": [
    {
      "phase": "perceive",
      "title": "Read the request as a goal",
      "body": "The agent identifies the origin, destination, date, price ceiling, nonstop requirement, and the instruction to search without booking.",
      "detail": "Known: AUS → ZRH · next Friday · nonstop · price ≤ $900 · search only"
    },
    {
      "phase": "decide",
      "title": "Choose the next useful action",
      "body": "The model's training data cannot provide live seat availability. The next useful move is to ask the flight-search tool for current options.",
      "detail": "Next action: search live inventory"
    },
    {
      "phase": "act",
      "title": "Ask the runtime to call the tool",
      "body": "The model produces a structured tool request. The application executes it against the flight service; the model itself does not open a browser or contact the airline.",
      "detail": "flights.search({ from: \"AUS\", to: \"ZRH\", date: \"next Friday\", stops: 0, maxPrice: 900 })"
    },
    {
      "phase": "observe",
      "title": "Bring the result back into the task",
      "body": "The tool returns three matching options priced at $620, $740, and $890, including departure times and durations. This result is new information the model did not have before the call.",
      "detail": "Observation: 3 matches · all nonstop · all within budget"
    },
    {
      "phase": "decide",
      "title": "Re-evaluate the goal",
      "body": "The requested options have been found. No second search or booking action is needed, so the useful next move is to organize the results for the user.",
      "detail": "Goal check: enough valid options found → prepare answer"
    },
    {
      "phase": "finish",
      "title": "Return the result and stop",
      "body": "The agent presents the three flights clearly, mentions that prices can change, and stops. It does not book because booking was outside the requested goal.",
      "detail": "Final output: a concise comparison of the 3 matching flights"
    }
  ]
}
```

Notice two things.

First, the path was not a memorized six-step flight workflow. If the tool had returned no results, the next decision might have been to broaden the search, ask whether one stop is acceptable, or report that the constraints could not be met. The observation changes the route.

Second, a useful loop must know when to stop. A run can finish because the goal is met, pause because it needs information from the user, or end because it reached a limit or an unrecoverable error. That is enough about stopping for now; later lessons can treat limits and guardrails properly.

```lesson-check
{
  "id": "why-observe-matters",
  "label": "Check the loop",
  "question": "Why does the tool result need to come back into the agent loop?",
  "options": [
    {
      "id": "a",
      "text": "So the next decision can use what actually happened",
      "feedback": "Correct. An observation turns an attempted action into information for the next choice."
    },
    {
      "id": "b",
      "text": "Because every agent must call the same tool twice",
      "feedback": "There is no rule that a tool must be called twice. The result may be enough to finish."
    },
    {
      "id": "c",
      "text": "So the model can permanently retrain itself",
      "feedback": "A tool result can enter the current task context without changing the model's trained weights."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Observe is the feedback that makes the next step responsive instead of fixed.",
  "explanation": "Without the observation, the system cannot tell whether the action worked or what should happen next."
}
```

## The same model can power all three

Imagine a coding assistant built with the same underlying model.

### As a chatbot

You paste an error message. It explains likely causes and suggests a fix. That can be extremely useful, but the system only returns an answer.

### Inside a workflow

Every pull request triggers the same route: summarize the diff, run a fixed linter command, and post a report. The model may write the summary, yet ordinary code controls the sequence.

### As an agent

You give it the goal “make this failing test pass.” It reads the failure, chooses which file to inspect, edits that file, runs the test, observes the new failure, and decides what to inspect next. The exact route depends on what each action reveals.

The model did not become a different species between those examples. The architecture around it changed.

## Useful examples and honest non-examples

| System | Best label | Why |
| --- | --- | --- |
| A support bot that answers from a supplied FAQ | Chatbot | Message in, answer out |
| A document pipeline that always OCRs, extracts, validates, then stores | Workflow | The route is fixed before execution |
| A research assistant that chooses searches, reads results, and changes its next query | LLM-based agent | Results influence the next action |
| A thermostat | Classical agent | It perceives temperature and acts on the environment, without an LLM |
| A model that recommends products from one input | Model call | It predicts an output but does not run an action loop |
| A calendar assistant that checks several calendars, proposes times, and asks before scheduling | Agent inside a larger workflow | Dynamic search is wrapped by predictable application steps |

Real products often mix these patterns. An agent may live inside a workflow: deterministic code collects approval, an agent handles the messy search in the middle, and deterministic code records the final result. That is normal. “Agent” does not have to describe the entire product.

There is also a grey area. A system that chooses one tool and then immediately answers is sometimes called an agent and sometimes called a tool-using assistant. Do not waste energy policing the label. Ask the more useful engineering question: **how much of the control flow is fixed, and how much is chosen at runtime?**

## Common beginner traps

### “It uses an LLM, so it is an agent”

No. An LLM can sit inside a completely fixed workflow. Look at who selects the next step.

### “It called a tool, so it is an agent”

Not necessarily. A fixed weather lookup is still a fixed path. Tool use makes action possible; the feedback loop makes the path agentic.

### “An agent is a special new model”

An agent is usually an architecture around a model. You can often use the same model in a chatbot, a workflow, or an agent.

### “Autonomous means nobody is involved”

Autonomy is bounded. A useful agent chooses among the actions its application exposes and can hand control back when it needs a human decision.

### “Agents replace workflows”

Usually they complement them. Use fixed code when the route is known. Use agentic control where the route genuinely depends on what the system discovers.

## A practical test for agent-ness

When you meet a system labelled “AI agent,” ask three questions:

1. **What goal is it working toward?** “Produce one response” is usually chatbot territory. A task whose path is not yet known is more agent-like.
2. **Can it choose among different next actions?** If normal code has already chosen every step, it is a workflow.
3. **Does the result of an action affect the next choice?** That feedback loop is the strongest signal.

Try the test without looking back. In an agent, the next step is [chosen from the latest state of the task](recall:what-makes-the-next-step-dynamic), not copied from one fixed route.

```lesson-check
{
  "id": "research-assistant-agent",
  "label": "Final classification",
  "question": "A research assistant searches for a source, reads the result, notices a missing date, changes its query, and searches again. What makes it agent-like?",
  "options": [
    {
      "id": "a",
      "text": "It produces fluent text",
      "feedback": "Fluent text can come from a normal chatbot too."
    },
    {
      "id": "b",
      "text": "It uses more than one search query",
      "feedback": "A fixed workflow can also run several searches. The number alone is not the key."
    },
    {
      "id": "c",
      "text": "It changes its next action because of what it observed",
      "feedback": "Correct. The observation changes the route while the task is running."
    }
  ],
  "correctOptionId": "c",
  "success": "Exactly. Dynamic next-step selection is the heart of the distinction.",
  "explanation": "Ignore the marketing label and inspect how control moves through the system."
}
```

## Keep this mental picture

The classical definition is broad: an agent **perceives an environment and acts in it**.

The modern LLM version is more specific: a model sits inside a system that can **choose actions, receive observations, and continue until it has reached a stopping point**.

A chatbot answers. A workflow follows. An agent decides what comes next.

That sentence is deliberately simple. Hold onto it; the later lessons will add the machinery without changing the basic picture.
