---
title: "What Is AI Engineering?"
description: "Learn how AI engineers turn pretrained foundation models into useful products by combining model behavior with data, application code, evaluation, safeguards, and operations."
section: "Introduction"
order: 0
---

A customer writes, "My bicycle's front wheel clicks when I stand on the pedals." A capable language model can turn that sentence into a tidy repair ticket in seconds. That is an impressive model call. It is not yet a dependable product.

A real workshop needs more. The ticket must preserve the customer's words, avoid pretending to diagnose a safety problem, use the current service catalogue, ask for missing information, survive an API timeout, and reach a mechanic for review. Someone also has to measure whether the system works across hundreds of requests, not just the three examples used in a demo.

That surrounding work is **AI engineering**. For this guide, we will use a practical definition:

> **AI engineering is the discipline of designing, building, evaluating, and operating software systems whose behavior depends partly on AI models.**

The model matters, but it is one component inside a product. This distinction is the foundation for every later lesson in the guide.

By the end of this lesson, you should be able to:

- distinguish AI engineering from AI research, machine learning engineering, and ordinary API integration
- explain why pretrained foundation models changed what application developers can build
- describe how an autoregressive language model generates text one token at a time
- distinguish a token, tokenizer, vocabulary, and context window
- trace a user request through context assembly, a model call, validation, deterministic code, review, and monitoring
- identify the engineering work that separates a convincing demo from a useful system

We will stay at the first layer. Transformer internals, training from scratch, fine-tuning, retrieval, agents, memory, and production deployment each deserve their own lesson.

```lesson-figure
{
  "src": "/learn-assets/ai-engineering/introduction/ai-engineering-workbench-v1.webp",
  "alt": "An editorial workbench shows a bicycle repair request flowing through input records, token-like pieces, a central model module, validation, deterministic software, human review, monitoring, and a repaired wheel outcome.",
  "caption": "The model is central, but it is not alone. Inputs, context, validation, ordinary code, human judgment, and monitoring turn a model capability into a working product.",
  "width": 1536,
  "height": 1024,
  "tone": "brick"
}
```

## Start with the product, not the model

Traditional software is built from instructions that engineers write directly. Given the same state, the same code normally follows the same branch. A generative model introduces a different kind of component. It produces a candidate output from patterns learned during training and from the context supplied for the current request.

That candidate may be excellent, incomplete, oddly formatted, or confidently wrong. The application must be designed around that range of behavior.

This is the central AI engineering problem:

> How do we turn a probabilistic model capability into a system that produces useful outcomes within known boundaries?

The answer is not "write a clever prompt." Prompting is one design surface. The system also needs suitable data, a clear interface to the model, deterministic checks, permissions, evaluation cases, observability, cost and latency controls, and a plan for failure.

The neighboring disciplines help clarify the boundary. These are overlapping areas of work, not rigid job titles.

| Discipline | Main question | Typical work product |
| --- | --- | --- |
| AI research | What new learning method or model capability is possible? | New architectures, training methods, papers, or model families |
| Machine learning engineering | How do we train, serve, and maintain a model for a task? | Data pipelines, features, training jobs, model registries, inference services |
| Software engineering | How do we build correct, maintainable software for users? | APIs, interfaces, databases, tests, deployments, operations |
| AI engineering | How do we build reliable software around models whose outputs are probabilistic? | Model integration, context design, evals, safeguards, feedback loops, production behavior |

An AI engineer may do work from all four columns. The useful distinction is the object being engineered. In this guide, it is the **whole AI-powered system**, not only the model weights.

### One request, five owners

Return to the fictional bicycle workshop. Its intake assistant converts a messy customer message into a structured ticket that a mechanic can review. Select each stage below. Notice how responsibility moves between people, application code, and the model service.

```ai-system-map
{
  "label": "Interactive system trace",
  "title": "A model call inside a bicycle-repair product",
  "instruction": "Select a stage. Inspect who owns it, what it contributes, and what can fail there.",
  "stages": [
    {
      "kind": "input",
      "title": "User goal",
      "owner": "Customer and product interface",
      "job": "Capture the request, attachments, consent, locale, and the outcome the customer actually needs.",
      "doesNot": "The raw message does not define the workshop's policy or prove what is mechanically wrong.",
      "anchor": "The form keeps the original note about a clicking front wheel and records which bicycle the customer selected.",
      "failure": "Important details disappear before the model sees them, or the interface asks for information the workshop does not need."
    },
    {
      "kind": "context",
      "title": "Context assembly",
      "owner": "Application code and product rules",
      "job": "Combine instructions, the output schema, relevant records, and current policy into the model request.",
      "doesNot": "Context can guide a model, but it cannot guarantee that every generated claim is correct.",
      "anchor": "The request includes repair categories, a rule against safety diagnoses, and the JSON shape required by the ticket system.",
      "failure": "Stale policies, missing constraints, contradictory instructions, or too much irrelevant text distort the response."
    },
    {
      "kind": "model",
      "title": "Model inference",
      "owner": "Selected foundation model and its configuration",
      "job": "Use the supplied context to generate a candidate classification, summary, follow-up question, or structured response.",
      "doesNot": "The model does not know the workshop's live schedule or execute database writes merely because it produced text about them.",
      "anchor": "The model proposes category drivetrain-noise, preserves the symptom, and drafts one clarifying question.",
      "failure": "The output invents a diagnosis, ignores the schema, drops a constraint, or varies on a difficult phrasing."
    },
    {
      "kind": "runtime",
      "title": "Validation and action",
      "owner": "Deterministic application runtime",
      "job": "Parse the candidate, enforce schemas and permissions, look up live data, and decide which permitted action happens next.",
      "doesNot": "Valid JSON is not the same as a safe or useful business outcome.",
      "anchor": "Code rejects unknown categories, fetches the current service menu, and queues the ticket without claiming a final repair price.",
      "failure": "Malformed data reaches storage, a permission is too broad, or code treats generated text as trusted instructions."
    },
    {
      "kind": "operations",
      "title": "Evaluation and operation",
      "owner": "Product, engineering, domain reviewers, and support",
      "job": "Measure quality, latency, cost, and failures; review risky cases; and improve the system when real use reveals a gap.",
      "doesNot": "A successful launch does not freeze model behavior, user needs, provider versions, or risk.",
      "anchor": "Mechanics review sampled tickets, flagged failures become eval cases, and the team monitors how often customers must correct a summary.",
      "failure": "The demo looked good, but nobody can detect regressions, recurring errors, rising cost, or provider outages."
    }
  ]
}
```

The most important stage is not always the model stage. If the assistant uses last year's service catalogue, changing the model may do nothing. If it stores a guessed diagnosis as fact, the problem is the runtime contract. If nobody defined what a good ticket contains, the team cannot evaluate any version fairly.

```lesson-check
{
  "id": "model-or-system-problem",
  "label": "Find the owner",
  "question": "The model returns the correct repair category, but the app saves it under the wrong customer. Where should the engineer look first?",
  "options": [
    {
      "id": "a",
      "text": "The model's pretraining data",
      "feedback": "The model already produced the correct category. Pretraining does not choose the database record."
    },
    {
      "id": "b",
      "text": "Application identity and persistence code",
      "feedback": "Correct. Mapping an output to the authenticated customer belongs to the runtime around the model."
    },
    {
      "id": "c",
      "text": "The tokenizer vocabulary",
      "feedback": "Token boundaries do not decide which customer row receives a valid result."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. Debug the boundary that owns the failed operation.",
  "explanation": "AI systems still contain ordinary software failures. Do not blame the model simply because it is the most visible component."
}
```

## Why this kind of engineering became practical

Building useful AI once required a team to collect a task-specific dataset, design or select a model architecture, train the model, serve it, and then build a product around it. That path still matters for some problems. It is no longer the only path.

A **foundation model** is trained on broad data at scale and can be adapted to many downstream tasks. The Stanford report that introduced the term emphasized both halves of the idea: these models are broadly reusable, yet still incomplete foundations on which downstream systems are built. ([Bommasani et al., 2021](https://arxiv.org/abs/2108.07258))

That reuse changes the economics of a first prototype. An application team can begin with a pretrained model and supply task instructions, examples, documents, tool definitions, or structured output requirements at request time. The team may later fine-tune or host a model, but it does not have to begin by training billions of parameters.

Many providers expose hosted model catalogues through APIs. As of August 11, 2026, this includes [OpenAI's Models API](https://platform.openai.com/docs/api-reference/models), [Google's Gemini API model catalogue](https://ai.google.dev/gemini-api/docs/models), and [xAI's model endpoints](https://docs.x.ai/developers/rest-api-reference/inference/models). This pattern is often called **model as a service**, or MaaS. The provider operates model inference; the application sends inputs and receives outputs.

Hosted access removes a large training and serving burden. It does not remove product responsibility.

| The provider usually operates | The application team still owns |
| --- | --- |
| Model weights and inference infrastructure | The user problem and success criteria |
| API availability and documented model interface | Context, data access, and business rules |
| Provider-side model versions and controls | Validation, permissions, and user experience |
| Request accounting and service limits | Task-specific evaluation, monitoring, and incident response |
| Base safety behavior described by the provider | The risk boundary of the actual use case |

This is why AI engineering has expanded so quickly without requiring every AI engineer to become a model researcher. Pretrained models supply general capability. Engineers can spend more of their effort on **system design and integration**: deciding what context the model receives, what output contract it must follow, what code may act on that output, and how the product will be measured.

There is a trap here. A short API call can make the work look finished:

```ts
const reply = await model.generate(customerMessage);
```

That line may be enough to test a capability. It does not tell us whether the response is correct for this workshop, safe to store, grounded in current data, affordable at real traffic, or recoverable when the provider is unavailable. API access makes the first model call easy. AI engineering begins when we define what must surround it.

## The smallest useful model of a language model

The bicycle assistant uses a language model, so we need a precise first picture of what such a model does.

A language model assigns probabilities to possible sequences of language units. Many widely used generative language models are **autoregressive**: they generate one token, append it to the context, then predict another token from the updated context. GPT-3 is one published example of an autoregressive language model used through text instructions and examples. ([Brown et al., 2020](https://arxiv.org/abs/2005.14165))

Suppose the current text is:

```text
The mechanic reached for the
```

Possible continuations include `wrench`, `phone`, `stand`, and many others. The model produces a score distribution conditioned on the context it received. A decoding strategy selects one candidate. The selected token becomes part of the context for the next prediction.

For this first mental model, generation looks like this:

1. The application assembles instructions and input text.
2. A tokenizer converts that text into token IDs.
3. The model uses the current token sequence to score possible next tokens.
4. A decoding method selects a token from that distribution.
5. The selected token is appended, and the process repeats until a stopping condition is reached.

That repeated prediction can produce a repair summary, source code, a table, or JSON. The format changes; the basic generation loop does not.

### Context changes what is likely

Switch among the three contexts below. The bars are deliberately illustrative, not measured probabilities. Watch what happens when only the preceding words change.

```next-token-lab
{
  "label": "Next-token playground",
  "title": "The continuation depends on the context",
  "instruction": "Choose a context. Compare how the same candidate tokens become more or less plausible.",
  "note": "Illustrative teaching data only. These bars are not probabilities from a live model, and a real tokenizer may split the displayed words into different token pieces.",
  "scenarios": [
    {
      "id": "ambiguous",
      "title": "Little context",
      "context": "The mechanic reached for the",
      "candidates": [
        {
          "token": " wrench",
          "weight": 3,
          "reason": "A tool fits the setting, but the sentence does not yet name the mechanic's immediate goal."
        },
        {
          "token": " phone",
          "weight": 3,
          "reason": "Calling a customer is also plausible in a workshop."
        },
        {
          "token": " stand",
          "weight": 4,
          "reason": "A repair stand is common in this setting, so it is a strong continuation."
        },
        {
          "token": " invoice",
          "weight": 1,
          "reason": "Possible, but the immediate workshop action gives it less support."
        }
      ]
    },
    {
      "id": "loose-bolt",
      "title": "Repair context",
      "context": "After finding a loose crank bolt, the mechanic reached for the",
      "candidates": [
        {
          "token": " wrench",
          "weight": 5,
          "reason": "The loose bolt makes a tightening tool the strongest fit among these options."
        },
        {
          "token": " phone",
          "weight": 1,
          "reason": "A call could happen later, but it does not directly follow the discovered bolt."
        },
        {
          "token": " stand",
          "weight": 2,
          "reason": "The bicycle may already be on a stand, and the new detail points toward a tool."
        },
        {
          "token": " invoice",
          "weight": 1,
          "reason": "Billing is weakly connected to the immediate repair action."
        }
      ]
    },
    {
      "id": "customer-call",
      "title": "Communication context",
      "context": "To ask whether the customer approved the repair, the mechanic reached for the",
      "candidates": [
        {
          "token": " wrench",
          "weight": 1,
          "reason": "A wrench cannot accomplish the communication goal stated in the context."
        },
        {
          "token": " phone",
          "weight": 5,
          "reason": "The purpose clause strongly supports a communication device."
        },
        {
          "token": " stand",
          "weight": 1,
          "reason": "The repair stand is part of the workshop, but not this next action."
        },
        {
          "token": " invoice",
          "weight": 2,
          "reason": "An invoice could contain contact details, but it is a less direct continuation."
        }
      ]
    }
  ]
}
```

The model does not retrieve a stored sentence that exactly matches the prompt. It computes a new distribution from the current context. Add a constraint, example, tool result, or earlier model output, and the next distribution can change.

This explains both the power and the danger. Prediction over rich patterns can produce useful new combinations. It can also produce a fluent continuation that is unsupported by the real world. **Likely text is not automatically true text.** A model may write a plausible repair diagnosis without inspecting the bicycle.

```lesson-check
{
  "id": "probability-not-truth",
  "label": "Check the mechanism",
  "question": "Why can a language model produce a confident, well-written statement that is factually wrong?",
  "options": [
    {
      "id": "a",
      "text": "Because generation selects plausible tokens from context, not truth from a guaranteed database",
      "feedback": "Correct. The prediction mechanism optimizes continuation, so factual support must come from the system around it."
    },
    {
      "id": "b",
      "text": "Because every tokenizer deletes factual words",
      "feedback": "Tokenization changes representation. It does not systematically remove facts from a request."
    },
    {
      "id": "c",
      "text": "Because the model always chooses the least likely token",
      "feedback": "Generation is not defined by choosing the least likely candidate. The problem is that plausibility and truth are different properties."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Fluent continuation and factual grounding are separate engineering concerns.",
  "explanation": "A reliable application supplies evidence, constrains actions, validates outputs, and evaluates behavior for the intended task."
}
```

## Tokens are the units the model handles

People often say a token is "a word." That is a useful rough intuition and a bad rule.

A **token** is one item from the tokenizer's vocabulary. Depending on the tokenizer and the text, a token might represent:

- a whole common word
- part of a word
- punctuation
- whitespace combined with nearby characters
- bytes or characters used to represent less common text

OpenAI's tokenizer documentation describes tokens as common character sequences and explains that its language models learn statistical relationships between those tokens to produce the next one. ([OpenAI Tokenizer](https://platform.openai.com/tokenizer)) Other model families may use different tokenizers, so the same sentence can split differently.

Consider the phrase:

```text
unrepairable noise
```

One illustrative tokenizer might produce:

```json
["un", "repair", "able", " noise"]
```

Another might produce:

```json
["unre", "pair", "able", " noise"]
```

Neither split is the universal "correct" one. A tokenizer applies the vocabulary and rules chosen for that model. Exact boundaries must be checked with the tokenizer that belongs to the model you are using.

### Tokenization is a reversible mapping

The tokenizer maps text pieces to integer IDs before inference:

```text
text -> token pieces -> token IDs -> model
```

After generation, the tokenizer maps selected IDs back into text the user can read:

```text
generated token IDs -> token pieces -> text
```

The ID itself is just an index into a vocabulary. Token `4217` is not more meaningful than token `318`; it simply points to a different entry.

Four terms are easy to mix up:

| Term | Meaning | Engineering consequence |
| --- | --- | --- |
| Token | One vocabulary item processed by the model | Input and output are measured in tokens, not reliably in words |
| Tokenizer | The algorithm and rules that split or reconstruct text | Counts and boundaries vary across model families and languages |
| Vocabulary | The complete set of token pieces and IDs available to the tokenizer | A model can only receive text after the tokenizer represents it with these pieces |
| Context window | The model's finite token budget for the current request and generated output | Instructions, examples, documents, conversation, and output compete for space |

The context window is not long-term memory. It is the working token sequence available to one model call. If the bicycle assistant needs the current service policy, the application must place the relevant policy into that working context or provide a mechanism to retrieve it.

### Vocabulary size is not a quality score

A larger vocabulary can represent some strings with fewer pieces. It can also require a larger output layer and does not, by itself, prove better reasoning, factuality, multilingual quality, or instruction following. Those properties depend on the model, training data, objectives, architecture, evaluation task, and system design.

This corrects a tempting shortcut:

> **Larger vocabulary does not mean better language understanding.**

It is also important not to confuse **vocabulary size** with **context-window size**. Vocabulary size asks, "Which token types exist?" Context size asks, "How many token instances can this call work with?" A claim such as "100K tokens" often refers to a context limit, not a vocabulary.

```lesson-check
{
  "id": "token-vocabulary-context",
  "label": "Separate the terms",
  "question": "A model advertises a larger context window than another model. What can you conclude from that fact alone?",
  "options": [
    {
      "id": "a",
      "text": "It can accept more token instances in one request",
      "feedback": "Correct. Context capacity concerns how much tokenized material can participate in a call."
    },
    {
      "id": "b",
      "text": "Its tokenizer vocabulary must contain more token types",
      "feedback": "Vocabulary size and context capacity are different dimensions. One does not determine the other."
    },
    {
      "id": "c",
      "text": "It must understand every language better",
      "feedback": "A larger context window says nothing by itself about quality across languages."
    },
    {
      "id": "d",
      "text": "Every answer it gives will be more accurate",
      "feedback": "Capacity is not a guarantee of factual accuracy or good use of the available context."
    }
  ],
  "correctOptionId": "a",
  "success": "Exactly. Context capacity, vocabulary, and output quality must be evaluated separately.",
  "explanation": "Keep the units straight before comparing models or estimating a system."
}
```

From memory, tokenization converts text into [model-specific token IDs drawn from a tokenizer vocabulary](recall:what-tokenization-produces).

## Trace one request through an AI application

Now put the model mechanism back inside the product.

The customer writes:

> My commuter bike clicks near the front when I pedal hard. It started after I hit a pothole. Can I ride it to work tomorrow?

The workshop does not want an automated safety verdict. It wants a faithful intake ticket, a suitable urgency label, and a follow-up question for a mechanic to review.

```mermaid
flowchart LR
  A["Customer message"] -->|raw request| B["Application assembles context"]
  B -->|instructions + schema + relevant policy| C["Hosted language model"]
  C -->|candidate structured output| D["Runtime validates and checks rules"]
  D -->|valid ticket| E["Mechanic review queue"]
  D -->|invalid or risky| F["Ask for help or use fallback"]
  E -->|corrections and outcomes| G["Logs and evaluation cases"]
  F -->|failure record| G
  G -.->|improve the next version| B
```

### 1. Capture the real request

The interface stores the original message and the bicycle record selected by the customer. The original matters because a generated summary is a transformation, not evidence of what the customer actually said.

### 2. Assemble only useful context

Application code adds:

- an instruction to summarize symptoms without making a safety diagnosis
- the allowed urgency labels
- the required ticket schema
- the workshop's current escalation rule for possible wheel damage
- the customer message

This step is sometimes called **context engineering**. The goal is not to paste everything the company knows. The goal is to supply the smallest set of relevant information and contracts needed for this decision.

### 3. Ask the model for a candidate

The model tokenizes the request and generates a structured candidate. A simplified result might be:

```json
{
  "category": "wheel-or-fork",
  "urgency": "mechanic-review",
  "symptoms": [
    "clicking near front under hard pedaling",
    "began after pothole impact"
  ],
  "followUp": "Is the front wheel visibly loose, bent, or rubbing?",
  "customerSafetyAnswer": null
}
```

The null safety answer is intentional. The product rule says the assistant must not decide whether the bicycle is safe to ride.

### 4. Validate with ordinary code

The runtime now checks the response. A simplified implementation might look like this:

```ts
const context = buildRepairIntakeContext({
  message: customerMessage,
  policy: currentIntakePolicy,
  schema: repairTicketSchema,
});

const candidate = await model.generate(context);
const ticket = repairTicketSchema.parse(candidate);

if (ticket.customerSafetyAnswer !== null) {
  return queueForManualIntake(customerMessage);
}

return mechanicReviewQueue.enqueue({
  customerId,
  originalMessage: customerMessage,
  ticket,
});
```

This is a teaching skeleton, not a complete production integration. Its purpose is to show ownership. The model proposes the ticket. Deterministic code parses it, enforces the boundary, associates it with the authenticated customer, and decides which queue receives it.

### 5. Let a person own the consequential judgment

A mechanic sees both the original request and the generated ticket. The assistant reduces clerical work; it does not quietly inherit professional authority.

### 6. Turn outcomes into evidence

If mechanics repeatedly change `wheel-or-fork` to `drivetrain`, those corrections reveal a weakness. The team can add representative cases to an eval set, revise context or routing, compare models, and test the next version before release.

The continuity across all six steps lives in the application. The model receives the context of a call and returns an output. [Application code carries identity, policy, state, validation, and consequences](recall:what-surrounds-the-model-call).

## What AI engineers actually engineer

The trace above can be compressed into five contracts. Each contract answers a different question.

### 1. The outcome contract

What useful result should the product create, for whom, and under which constraints?

"Use AI for bicycle repairs" is not an outcome. "Turn an intake message into a faithful draft ticket that a mechanic can review in under one minute" is closer. It names the user, artifact, review boundary, and operational goal.

### 2. The context contract

Which instructions, examples, records, documents, conversation turns, and tool definitions should enter a model call? Which data must stay out?

This contract includes privacy, freshness, relevance, and token budget. More context can add evidence, but irrelevant or conflicting context can also make behavior worse.

### 3. The model contract

Which model and configuration fit the task? What inputs does it accept? What output shape can the runtime expect? How does it behave on ambiguous, adversarial, multilingual, or out-of-distribution requests?

There is no universally best model. The useful choice depends on task quality, latency, cost, context needs, modalities, structured-output behavior, privacy, and provider constraints.

### 4. The runtime contract

What ordinary code validates the output, enforces permissions, calls external systems, handles retries, stores state, asks a human, or refuses an action?

This is where AI engineering most visibly rejoins software engineering. Authentication, schemas, idempotency, database integrity, queues, timeouts, and rollback still matter.

### 5. The evidence contract

How will the team know the system is good enough today and still good enough after a change?

NIST's Generative AI Profile frames trustworthiness across the design, development, use, and evaluation of AI products, services, and systems, not only at the model layer. ([NIST AI 600-1, 2024](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)) That lifecycle view matches the practical AI engineering boundary.

For model behavior, an **evaluation**, usually shortened to **eval**, is a structured test of the task or system. A useful eval set contains normal cases, edge cases, and failures drawn from the real problem. OpenAI's current evaluation guidance recommends task-specific tests, early and frequent evaluation, production logging, and continuous evaluation as the application changes. ([OpenAI Evaluation Best Practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices))

The bicycle team might measure:

- whether the summary preserves every reported symptom
- whether the category matches a mechanic's label
- whether the assistant avoids unsupported safety advice
- whether required follow-up questions appear
- whether JSON always matches the schema
- how often a mechanic must rewrite the draft
- latency, token use, and cost per accepted ticket

No single number captures the whole product. The team needs enough evidence to make a release decision and enough logging to discover what its test set missed.

## A demo and a system are different artifacts

A demo asks, "Can the model do this at least once?" An engineered system asks, "Can the product produce the intended outcome often enough, within its constraints, and fail in a controlled way?"

| Demo question | Engineering question |
| --- | --- |
| Did this prompt produce a good answer? | Which input distribution are we supporting, and how often does it meet the acceptance criteria? |
| Which model looked best in five examples? | Which model gives the best task-level quality, latency, cost, and operational fit on representative evals? |
| Can the output look like JSON? | Does deterministic validation reject every malformed or disallowed output before action? |
| Can it mention current information? | Where does current information come from, how fresh is it, and what happens when retrieval fails? |
| Can it call an API? | Which actions are permitted, authenticated, idempotent, logged, reversible, or approval-gated? |
| Does the happy path feel fast? | What are the latency budget, timeout, retry, fallback, and outage behaviors? |

The difference transfers across domains.

- An accessibility assistant can draft image descriptions. The system still needs the original image, user context, a way to edit the draft, and tests for missing essential details.
- A school tool can suggest feedback on an essay. The system still needs a rubric, privacy controls, teacher review, and checks for unsupported claims about the student.
- A maintenance app can classify equipment notes. The system still needs current asset records, controlled labels, escalation rules, and evidence that rare high-risk cases are not buried.
- A developer tool can explain a failing test. The system still needs repository context, permission boundaries, command isolation, and verification that a proposed change actually passes the test.

The general capability comes from the model. The useful behavior comes from the whole arrangement.

```lesson-check
{
  "id": "demo-or-engineered-system",
  "label": "Make the engineering call",
  "question": "A team has a prompt that produced ten good repair summaries. What is the strongest next step toward a real product?",
  "options": [
    {
      "id": "a",
      "text": "Add more enthusiastic wording to the prompt",
      "feedback": "Tone may matter later, but it does not establish whether the system works across the real input distribution."
    },
    {
      "id": "b",
      "text": "Define acceptance criteria and build a representative eval set with edge cases",
      "feedback": "Correct. The team needs task evidence before it can compare changes or choose a release boundary."
    },
    {
      "id": "c",
      "text": "Assume the provider will validate the workshop's business rules",
      "feedback": "The provider operates the model service. The workshop still owns its schema, policy, permissions, and use-case risk."
    },
    {
      "id": "d",
      "text": "Remove ordinary application tests because the model is probabilistic",
      "feedback": "The probabilistic component makes deterministic software tests more important, not less."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. A repeatable eval turns impressions into engineering evidence.",
  "explanation": "After defining success, the team can test model choices, prompts, context, validators, and fallbacks against the same target."
}
```

## A practical first build sequence

When you build a first AI feature, keep the product narrow enough to inspect.

1. **Name one outcome.** Choose a task with a clear user and a reviewable result.
2. **Collect real examples.** Include ordinary requests, ambiguous inputs, edge cases, and cases the system should refuse or escalate.
3. **Write acceptance criteria.** Decide what must be present, what must never happen, and which tradeoffs matter.
4. **Build the simplest baseline.** It might be ordinary rules, search, or a single model call. A baseline tells you whether AI adds value.
5. **Define the model interface.** Specify input context, output schema, model choice, and configuration.
6. **Put deterministic code around it.** Validate structure, identity, permissions, data freshness, side effects, timeouts, and fallback behavior.
7. **Run evals before launch.** Compare changes on the same cases and include human judgment where domain quality cannot be reduced to a parser.
8. **Observe real use.** Log enough to diagnose failures, protect sensitive data, watch cost and latency, and turn new cases into tests.

Notice what is absent from that sequence: "start by training a giant model." Training may become the right choice later. It is not the default first move for an application team that can test the problem with a suitable pretrained model.

Also notice that not every AI-powered application is an agent. The bicycle intake assistant can be a single model call inside a fixed workflow. The next lesson will distinguish chatbots, workflows, and agents by asking who controls the next step.

## Keep this mental model

A foundation model supplies reusable capability. An AI-powered product turns that capability into an outcome by adding context, data, software contracts, human boundaries, evaluation, and operations.

The compact version is:

> **AI system = model capability + context and data + application code + evaluation and safeguards + operations**

If the model changes, the system may change. If the data, prompt, validator, permission, user interface, or provider changes, the system may also change. AI engineering treats all of those pieces as one designed and testable product.

The model predicts. [The engineered system decides what that prediction is allowed to mean and do](recall:the-ai-engineering-boundary).

## References

- [On the Opportunities and Risks of Foundation Models](https://arxiv.org/abs/2108.07258), Rishi Bommasani et al., Stanford Center for Research on Foundation Models, 2021.
- [Models API Reference](https://platform.openai.com/docs/api-reference/models), OpenAI, accessed August 11, 2026.
- [Models, Gemini API](https://ai.google.dev/gemini-api/docs/models), Google AI for Developers, updated July 21, 2026.
- [Models, Inference API](https://docs.x.ai/developers/rest-api-reference/inference/models), xAI, updated April 13, 2026.
- [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165), Tom B. Brown et al., 2020.
- [Tokenizer](https://platform.openai.com/tokenizer), OpenAI, accessed August 11, 2026.
- [Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence), NIST AI 600-1, July 26, 2024, updated April 8, 2026.
- [Evaluation Best Practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices), OpenAI, accessed August 11, 2026.
