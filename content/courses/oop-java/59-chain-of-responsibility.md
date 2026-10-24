---
title: "Chain of Responsibility"
description: "Pass a request along a line of handlers until one takes it, so the sender never needs to know which. Expense approvals, a request that falls off the end, log levels and servlet filters."
section: "Design Patterns"
order: 59
---

A company's expense tool sends every claim off for approval. A manager can approve up to $1,000, a director up to $10,000, and anything bigger needs the CFO. The code that receives a $45 taxi receipt shouldn't have to know any of that: someone presses Submit, and the right person approves it. And the ladder keeps changing. Next quarter a team lead will approve anything up to $100, and the small office has no director at all.

The first design most people write puts the whole ladder in one if/else. The Chain of Responsibility pattern gives each approver an object of its own and lines them up, so a claim goes to the first one and moves up until someone can take it. Web servers and logging libraries are built the same way, which is why interviewers ask where you've seen it.

> [!IDEA]
> Chain of Responsibility lines up handlers, each holding a link to the next. A request goes to the first one, and each either deals with it or passes it on, so the sender never needs to know which one will.

## One method that knows the whole ladder

Here is that first design. A desk takes each expense and checks its amount against every limit in turn. Amounts are a `long` of cents, so $1,000 is `100_000`:

```java title="Bad: The desk knows every approver, every limit and their order"
class ExpenseDesk {
    String approve(Expense expense) {
        if (expense.cents() <= 100_000) {
            return "approved by Manager";
        } else if (expense.cents() <= 1_000_000) {
            return "approved by Director";
        } else if (expense.cents() <= 10_000_000) {
            return "approved by CFO";
        }
        return "rejected, nobody can approve it";
    }
}
```

It's short, and it works. The trouble is how much it knows:

- **The receiver knows the whole ladder.** Every role, every limit and their order sit in the one method that receives the expense. A director's new limit or a team lead below the manager means editing it.
- **Every office gets the same ladder.** The office with no director needs a second copy of the method, or a flag that switches one branch off.
- **Real approvers do more than compare a number.** A manager checks the receipt and a director checks the department's budget. Here all of that piles into one method that every team has to edit.

Look at what actually varies: which approvers there are, and in what order. Each approver only has to answer one question: "can I take this, or should it go higher?" In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table that is "a request should pass along a line of handlers until one takes it", a behavioral problem, because it's about which object does the work.

## Each approver holds a link to the next

The fix gives each approver a class of its own and a field, `next`, that points at the approver above it. The part they all share, holding `next` and passing an expense along, sits in an abstract class, `Approver` ([lesson 22](/learn/oop-java/22-abstract-classes)). An expense is a small record ([lesson 29](/learn/oop-java/29-records)) whose `toString` shows dollars. Click through the files, and compare `Manager.approve` with `Approver.passOn`:

```java title="Expense.java"
public record Expense(String item, long cents) {
    public String toString() {
        return item + " $" + cents / 100;
    }
}
```

```java title="Approver.java"
public abstract class Approver {
    private Approver next;      // the link after this one; null at the end

    // Links next after this one and returns it, so calls can be chained.
    public Approver setNext(Approver next) {
        this.next = next;
        return next;
    }

    // Each approver decides: answer, or call passOn.
    public abstract String approve(Expense expense);

    // Hands the expense to the next link, or rejects it at the end.
    protected String passOn(Expense expense) {
        if (next == null) {
            return "rejected, nobody can approve it";
        }
        return next.approve(expense);
    }
}
```

```java title="Manager.java"
public class Manager extends Approver {
    private static final long LIMIT = 100_000;        // $1,000, in cents

    public String approve(Expense expense) {
        if (expense.cents() <= LIMIT) {
            return "approved by Manager";
        }
        return passOn(expense);
    }
}
```

```java title="Director.java"
public class Director extends Approver {
    private static final long LIMIT = 1_000_000;      // $10,000, in cents

    public String approve(Expense expense) {
        if (expense.cents() <= LIMIT) {
            return "approved by Director";
        }
        return passOn(expense);
    }
}
```

```java title="Cfo.java"
public class Cfo extends Approver {
    private static final long LIMIT = 10_000_000;     // $100,000, in cents

    public String approve(Expense expense) {
        if (expense.cents() <= LIMIT) {
            return "approved by CFO";
        }
        return passOn(expense);
    }
}
```

```java title="Expenses.java"
public class Expenses {
    public static void main(String[] args) {
        Approver chain = new Manager();
        chain.setNext(new Director()).setNext(new Cfo());

        Expense[] expenses = {
            new Expense("Taxi", 4_500),
            new Expense("Laptop", 250_000),
            new Expense("Servers", 4_000_000),
            new Expense("Warehouse", 50_000_000)
        };
        for (Expense expense : expenses) {
            System.out.println(expense + ": " + chain.approve(expense));
        }
    }
}
```

```text title="Output"
Taxi $45: approved by Manager
Laptop $2500: approved by Director
Servers $40000: approved by CFO
Warehouse $500000: rejected, nobody can approve it
```

`main` holds one `Approver`, the manager, and sends every expense to it, yet the laptop was approved by the director and the servers by the CFO. Each approver makes one decision. If the amount is inside its limit, it answers; if not, it calls `passOn`, which hands the same expense to `next`. No approver knows who comes after it. The warehouse went past the CFO, found `next` was null, and `passOn` rejected it.

`setNext` returns the approver it just linked, so the second call links the CFO after the director, not after the manager.

The pattern's parts have names. The **handler** is the type every link shares, here `Approver`, and each class behind it is a **concrete handler**. A handler's `next` is its **successor**, and the code that sends a request to the first link, here `main`, is the **client**. The three approvers differ only in a number, to keep the code short. In a real system each one's check is code of its own, like the receipt and budget checks, and that's where separate classes pay off.

## Each request stops at the first link that takes it

Step through three expenses of different sizes entering the same chain, and watch where each one stops:

```sequence-view
{
  "title": "Three expenses, one chain, three different stops",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "manager", "label": ":Manager" },
    { "id": "director", "label": ":Director" },
    { "id": "cfo", "label": ":Cfo" }
  ],
  "steps": [
    {
      "messages": [{ "from": "client", "to": "manager", "label": "approve(Taxi $45)" }],
      "caption": "The client only ever calls the first link. $45 is inside the Manager's $1,000 limit."
    },
    {
      "messages": [{ "from": "manager", "to": "client", "label": "approved by Manager", "return": true }],
      "caption": "The Manager answers, and the request stops here. The Director and the CFO never hear about the taxi."
    },
    {
      "messages": [
        { "from": "client", "to": "manager", "label": "approve(Laptop $2500)" },
        { "from": "manager", "to": "director", "label": "approve(Laptop $2500)" }
      ],
      "caption": "Same door, bigger amount. It is over the Manager's limit, so passOn hands the same expense to next."
    },
    {
      "messages": [
        { "from": "director", "to": "manager", "label": "approved by Director", "return": true },
        { "from": "manager", "to": "client", "label": "approved by Director", "return": true }
      ],
      "caption": "The answer comes back the way the request went, through the Manager. The client can't tell which link decided."
    },
    {
      "messages": [
        { "from": "client", "to": "manager", "label": "approve(Servers $40000)" },
        { "from": "manager", "to": "director", "label": "approve(Servers $40000)" },
        { "from": "director", "to": "cfo", "label": "approve(Servers $40000)" }
      ],
      "caption": "$40,000 is over two limits, so it makes two hops. Each link checked only its own limit."
    },
    {
      "messages": [
        { "from": "cfo", "to": "director", "label": "approved by CFO", "return": true },
        { "from": "director", "to": "manager", "label": "approved by CFO", "return": true },
        { "from": "manager", "to": "client", "label": "approved by CFO", "return": true }
      ],
      "caption": "The CFO takes it. Three requests went in through one door and stopped at three different links."
    }
  ]
}
```

This is what the pattern's name means: responsibility moves along the chain until one link accepts it, and the sender is never tied to whoever that turns out to be.

## The chain is objects joined by next fields

What does a chain look like in memory? Step through the setup, then one approval, and watch the `next` fields and the stack:

```heap-view
{
  "title": "Building the chain, then one request travelling up it",
  "code": [
    "Approver chain = new Manager();",
    "chain.setNext(new Director())",
    "     .setNext(new Cfo());",
    "Expense e = new Expense(\"Laptop\", 250_000);",
    "System.out.println(chain.approve(e));"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "One Manager. Its next field, declared in Approver, is null, so the chain is one link long.",
      "stack": [{ "frame": "main", "vars": { "chain": "@mgr" } }],
      "heap": [{ "id": "mgr", "class": "Manager", "fields": { "next": null } }]
    },
    {
      "line": 2,
      "caption": "setNext stores the new Director in the Manager's next field, then returns that same Director.",
      "stack": [{ "frame": "main", "vars": { "chain": "@mgr" } }],
      "heap": [
        { "id": "mgr", "class": "Manager", "fields": { "next": "@dir" } },
        { "id": "dir", "class": "Director", "fields": { "next": null } }
      ]
    },
    {
      "line": 3,
      "caption": "The second setNext runs on what the first returned, the Director, so the CFO goes after it. A null still ends the chain.",
      "stack": [{ "frame": "main", "vars": { "chain": "@mgr" } }],
      "heap": [
        { "id": "mgr", "class": "Manager", "fields": { "next": "@dir" } },
        { "id": "dir", "class": "Director", "fields": { "next": "@cfo" } },
        { "id": "cfo", "class": "Cfo", "fields": { "next": null } }
      ]
    },
    {
      "line": 4,
      "caption": "The client's only arrow into the chain leads to the Manager. It never names the Director or the CFO.",
      "stack": [{ "frame": "main", "vars": { "chain": "@mgr", "e": "@exp" } }],
      "heap": [
        { "id": "mgr", "class": "Manager", "fields": { "next": "@dir" } },
        { "id": "dir", "class": "Director", "fields": { "next": "@cfo" } },
        { "id": "cfo", "class": "Cfo", "fields": { "next": null } },
        { "id": "exp", "class": "Expense", "fields": { "item": "\"Laptop\"", "cents": 250000 } }
      ]
    },
    {
      "line": 5,
      "caption": "Each hop is a method call, so the request sits on the stack: the Manager's approve, its passOn, then the Director's approve.",
      "stack": [
        { "frame": "main", "vars": { "chain": "@mgr", "e": "@exp" } },
        { "frame": "approve(Expense expense)", "vars": { "this": "@mgr", "expense": "@exp" } },
        { "frame": "passOn(Expense expense)", "vars": { "this": "@mgr", "expense": "@exp" } },
        { "frame": "approve(Expense expense)", "vars": { "this": "@dir", "expense": "@exp" } }
      ],
      "heap": [
        { "id": "mgr", "class": "Manager", "fields": { "next": "@dir" } },
        { "id": "dir", "class": "Director", "fields": { "next": "@cfo" } },
        { "id": "cfo", "class": "Cfo", "fields": { "next": null } },
        { "id": "exp", "class": "Expense", "fields": { "item": "\"Laptop\"", "cents": 250000 } }
      ]
    },
    {
      "line": 5,
      "caption": "The Director's answer returns through every frame below it, and main prints it. The CFO was never called.",
      "stack": [{ "frame": "main", "vars": { "chain": "@mgr", "e": "@exp" } }],
      "heap": [
        { "id": "mgr", "class": "Manager", "fields": { "next": "@dir" } },
        { "id": "dir", "class": "Director", "fields": { "next": "@cfo" } },
        { "id": "cfo", "class": "Cfo", "fields": { "next": null } },
        { "id": "exp", "class": "Expense", "fields": { "item": "\"Laptop\"", "cents": 250000 } }
      ],
      "out": ["approved by Director"]
    }
  ]
}
```

A chain is just objects whose `next` fields point at each other, like a linked list, and the client holds the first one. Because every hop is a call, a long chain makes a deep stack.

## Changing the chain, and what it costs

The ladder was supposed to change, so test that. A team lead for small expenses is one new class, `TeamLead`, written like `Manager` with a limit of `10_000` cents, plus one changed line where the chain is built:

```java
Approver chain = new TeamLead();
chain.setNext(new Manager()).setNext(new Director()).setNext(new Cfo());
```

`Approver`, `Manager`, `Director` and `Cfo` are never reopened, which is the Open/Closed Principle from [lesson 40](/learn/oop-java/40-open-closed). The office with no director needs no new code at all: it links a `Cfo` straight after its `Manager`. The chain is put together while the program runs, so its order can even come from a configuration file.

That flexibility has costs:

- **A request can fall off the end.** Nothing guarantees that some link takes it. Decide on purpose what the end does: here `passOn` rejects, and other designs put a catch-all link last, or throw.
- **The order is behaviour.** The first link that says yes wins, and the order lives in the setup code, not in any one class.
- **The path is harder to see.** To find out who handles a request, you read the setup and then every link. Logging which link took it helps.
- **A loop never ends.** A link that points back at an earlier one sends a request nobody takes round and round until the stack runs out.

If the ladder is three fixed levels that never change, the if/else is shorter and easier to read. A chain pays off when the handlers change, differ from one setup to another, or each do real work.

## Some chains let every link act

The approval chain stops at the first link that says yes, as the Gang of Four described the pattern. Many real chains work a little differently: every link sees the request, acts on it if it cares, and passes it on anyway. A logger is the classic case. Each handler has a minimum level, and every message goes down the whole chain. These links differ only in data, so one class is enough, and each prints its name where a real one would write to a file or a pager:

```java title="Level.java"
public enum Level { DEBUG, INFO, WARN, ERROR }      // compared in this order
```

```java title="LogHandler.java"
public class LogHandler {
    private final String name;
    private final Level minimum;
    private LogHandler next;

    public LogHandler(String name, Level minimum) {
        this.name = name;
        this.minimum = minimum;
    }

    public LogHandler setNext(LogHandler next) {
        this.next = next;
        return next;
    }

    public void log(Level level, String message) {
        if (level.compareTo(minimum) >= 0) {          // at or above my level
            System.out.println(name + ": [" + level + "] " + message);
        }
        if (next != null) {
            next.log(level, message);                 // always pass it on
        }
    }
}
```

```java title="Logs.java"
public class Logs {
    public static void main(String[] args) {
        LogHandler chain = new LogHandler("console", Level.INFO);
        chain.setNext(new LogHandler("file", Level.WARN))
             .setNext(new LogHandler("pager", Level.ERROR));

        chain.log(Level.DEBUG, "cache miss");
        chain.log(Level.INFO, "server started");
        chain.log(Level.WARN, "disk 90% full");
        chain.log(Level.ERROR, "payment failed");
    }
}
```

```text title="Output"
console: [INFO] server started
console: [WARN] disk 90% full
file: [WARN] disk 90% full
console: [ERROR] payment failed
file: [ERROR] payment failed
pager: [ERROR] payment failed
```

The debug message passed all three handlers and none of them wrote it. The error reached every one, so it went to the console, the file and the on-call engineer's pager. Each handler checks only its own level, and `log` always calls `next`. [Lesson 66](/learn/oop-java/66-lld-logger) builds a full logger around this chain.

Java web servers use the same shape for every HTTP request. Before a request reaches your code, it passes through a chain of servlet filters, small classes the server runs first: one logs it, one checks the login, one compresses the response. Each filter's `doFilter` gets the request, the response and a `FilterChain`, and decides whether to pass it on:

```java
// Inside a login filter's doFilter(request, response, chain)
if (!isLoggedIn(request)) {
    response.sendError(401);              // handled: the chain stops here
    return;
}
chain.doFilter(request, response);        // not mine to stop: pass it on
```

A filter that doesn't call `chain.doFilter` stops the request, the way the manager stopped the taxi. Here the `next` link lives in the server's `FilterChain` object, which keeps the list of filters and knows which comes next, so filters can be added and reordered in configuration. Spring Security, the standard security library for Spring apps, is built as a chain of such filters.

## Common mistakes

Try each one before you reveal the answer. All three use the approval classes from above.

```predict-output
{
  "title": "Calling setNext twice on the first link",
  "code": [
    "Approver manager = new Manager();",
    "manager.setNext(new Director());",
    "manager.setNext(new Cfo());",
    "Expense e = new Expense(\"Laptop\", 250_000);",
    "System.out.println(manager.approve(e));"
  ],
  "options": ["approved by Director", "approved by CFO", "rejected, nobody can approve it"],
  "answer": 1,
  "output": ["approved by CFO"],
  "why": "setNext replaces the Manager's one next field, so the second call unlinks the Director. The chain is Manager, then CFO. Chain the calls, or call the second setNext on the Director."
}
```

```predict-output
{
  "title": "The links in the wrong order",
  "code": [
    "Approver chain = new Director();",
    "chain.setNext(new Manager()).setNext(new Cfo());",
    "Expense e = new Expense(\"Taxi\", 4_500);",
    "System.out.println(chain.approve(e));"
  ],
  "options": ["approved by Manager", "approved by Director", "approved by CFO"],
  "answer": 1,
  "output": ["approved by Director"],
  "why": "The first link that can take a request wins. The Director's limit covers $45, so it approves the taxi, and the Manager, now second, only ever sees expenses too big for it."
}
```

```predict-output
{
  "title": "A chain that links back to its start",
  "code": [
    "Approver manager = new Manager();",
    "Approver cfo = manager.setNext(new Director())",
    "                      .setNext(new Cfo());",
    "cfo.setNext(manager);",
    "Expense e = new Expense(\"Warehouse\", 50_000_000);",
    "System.out.println(manager.approve(e));"
  ],
  "options": ["rejected, nobody can approve it", "approved by CFO", "StackOverflowError"],
  "answer": 2,
  "error": "StackOverflowError",
  "why": "The CFO's next is the Manager again, so a request nobody can take goes round forever. Every hop adds calls to the stack until it runs out. Smaller expenses still work, which hides the bug."
}
```

## In the interview

### "Where have you seen Chain of Responsibility?"

Wherever a request goes through a line of handlers, each deciding to handle it or pass it on. Servlet filters are the classic case: every HTTP request passes filters for logging, login checks and compression, and each either calls `chain.doFilter` to continue or stops the request, say with a 401. Spring Security is a filter chain. Loggers are another: a message goes down a chain of handlers, and each writes it if the level is high enough. Approval flows work the same way, with a manager, director and CFO each approving up to a limit.

**Next they ask:** "What if no handler takes the request?" It falls off the end of the chain, so decide on purpose what happens there: the base class or a last catch-all link rejects it, logs it or throws. Silently returning nothing is the bug to avoid.

### "How is it different from Decorator?"

The two look alike: each object holds the next one of the same type and forwards calls to it. The difference is whether the call goes on. A decorator always forwards and adds its part, so every layer runs, as `Milk` adds 50 to whatever its coffee costs ([lesson 50](/learn/oop-java/50-decorator)). A chain link decides whether to forward at all: the manager approves the taxi, and the director never sees it. Decorator adds behaviour to one object; Chain of Responsibility picks which object handles a request.

**Next they ask:** "Why not keep the handlers in a list and loop?" That's a fine way to build it: a loop asks each handler in turn until one says yes, and the order sits in one place. Java web servers do this inside `FilterChain`, while each filter still decides whether to go on.

> [!INTERVIEW]
> In design rounds the pattern hides inside bigger systems: a Logger's handler chain, an ATM paying out $100, $50 and $20 notes in turn, or support tickets that escalate. Name the first link, and say what happens at the end.

## Key takeaways

- Chain of Responsibility links handlers through a `next` field; the sender calls the first one and never needs to know which one will handle the request.
- Each handler either deals with the request or passes it on, knowing only its own rule and its successor.
- A new handler is a new class plus one changed line where the chain is built, and different setups can build different chains from the same classes.
- The order of the links decides who handles a request, and a request can fall off the end, so the end of the chain needs a deliberate answer.
- In many real chains, like log handlers and servlet filters, every link does its part and passes the request on, and any link can stop it.

## Test your knowledge

```lesson-check
{
  "id": "oop-59-sender-knows",
  "label": "Quick check",
  "question": "In the approval chain, what does the code that submits an expense need to know?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Every approver and its limit, to pick the right one", "feedback": "No. That was the if/else desk. The limits now live inside the approvers themselves." },
    { "id": "b", "text": "Only the first link of the chain", "feedback": "Correct. It calls approve on the first link, and the chain moves the expense along to whoever can take it." },
    { "id": "c", "text": "Which approver will take this expense, so it can call that one", "feedback": "No. Not having to know that is the whole point: the sender is decoupled from whoever handles the request." }
  ]
}
```

```lesson-check
{
  "id": "oop-59-which-pattern",
  "label": "Quick check",
  "question": "Which of these is Chain of Responsibility?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "A BufferedReader wraps any Reader and adds buffering to every read", "feedback": "No. It always forwards and adds behaviour, which is Decorator." },
    { "id": "b", "text": "A checkout swaps its pricing rule for a festival sale while it runs", "feedback": "No. The client picks one algorithm from outside, which is Strategy." },
    { "id": "c", "text": "A login filter answers 401 and the later filters never see the request", "feedback": "Correct. Each filter decides whether to pass the request on, and this one stopped it." }
  ]
}
```

```lesson-check
{
  "id": "oop-59-end-of-chain",
  "label": "Quick check",
  "question": "A $500,000 expense reaches the CFO, whose limit is $100,000 and whose next is null. What does the lesson's code do?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "passOn returns \"rejected, nobody can approve it\"", "feedback": "Correct. passOn checks for the end of the chain, so falling off it is a deliberate answer." },
    { "id": "b", "text": "It throws a NullPointerException on next.approve", "feedback": "No. passOn checks next for null before calling it. Without that check, this is where the crash would be." },
    { "id": "c", "text": "The expense goes back to the Manager to try again", "feedback": "No. A chain only moves forward, and linking the end back to the start loops until the stack overflows." }
  ]
}
```
