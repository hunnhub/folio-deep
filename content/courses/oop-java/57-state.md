---
title: "State"
description: "When an object's behaviour depends on its mode, give each mode its own class. Why a switch in every method keeps growing, who owns the transitions, and how State differs from Strategy."
section: "Design Patterns"
order: 57
---

A snack machine has one button. Press it before paying and it asks for a coin. Press it after paying and it drops a snack. Press it again while the snack is still in the tray and it refuses. It's the same button and the same method call, `pressButton()`, but what it does depends on what happened before.

Code like this usually starts as a field holding the current mode, with a `switch` on that field inside every method. That works for three modes, and then each new mode means reopening every method. The State pattern gives each mode a class of its own instead. [Lesson 44](/learn/oop-java/44-thinking-in-patterns) showed that its class diagram matches Strategy's; by the end you'll know exactly what tells them apart.

> [!IDEA]
> When an object's behaviour depends on its mode, give each mode its own class behind one interface. The object hands every call to its current state, and the state decides which state comes next.

## A machine whose button depends on its mode

Before any code, pin down what the machine does. At any moment it is in one of three modes: Idle (waiting for a coin), HasMoney (paid, waiting for the button) or Dispensing (a snack is in the tray, waiting to be taken). Each mode is called a **state**. Something that happens to the machine, such as a coin or a button press, is an **event**, and a move from one state to another is a **transition**.

A drawing of the states joined by their transitions, each arrow labelled with its event, is a **state machine**. Step through this one and watch what `pressButton()` does each time:

```state-machine
{
  "title": "One button, three behaviours",
  "states": [
    { "id": "idle", "label": "Idle", "at": [0, 0] },
    { "id": "hasMoney", "label": "HasMoney", "at": [1, 1] },
    { "id": "dispensing", "label": "Dispensing", "at": [2, 0] }
  ],
  "initial": "idle",
  "transitions": [
    { "from": "idle", "to": "idle", "label": "pressButton()" },
    { "from": "idle", "to": "hasMoney", "label": "insertCoin()" },
    { "from": "hasMoney", "to": "dispensing", "label": "pressButton()" },
    { "from": "dispensing", "to": "dispensing", "label": "pressButton()" },
    { "from": "dispensing", "to": "idle", "label": "takeSnack()" }
  ],
  "steps": [
    { "state": "idle", "caption": "The machine starts Idle, with no coin and an empty tray." },
    { "state": "idle", "via": "idle->idle", "caption": "pressButton() in Idle only asks for a coin. The machine stays where it is." },
    { "state": "hasMoney", "via": "idle->hasMoney", "caption": "A coin moves it to HasMoney. It is the same object, but the button now means something else." },
    { "state": "dispensing", "via": "hasMoney->dispensing", "caption": "The same pressButton() now drops a snack and moves the machine to Dispensing." },
    { "state": "dispensing", "via": "dispensing->dispensing", "caption": "Pressed again while the snack waits in the tray, it refuses. One coin buys one snack." },
    { "state": "idle", "via": "dispensing->idle", "caption": "takeSnack() empties the tray, and the machine is Idle again, ready for the next coin." }
  ]
}
```

Three presses of one button had three outcomes, and only the press in HasMoney moved the machine on. That is the behaviour the code has to produce.

## A switch on the mode in every method

The first design most people write keeps the state in an enum field and checks it at the top of every method:

```java title="Bad: Every method switches on the mode"
enum Mode { IDLE, HAS_MONEY, DISPENSING }

class VendingMachine {
    private Mode mode = Mode.IDLE;

    void insertCoin() {
        switch (mode) {
            case IDLE -> { say("Coin accepted"); mode = Mode.HAS_MONEY; }
            case HAS_MONEY -> say("Coin returned: you have paid");
            case DISPENSING -> say("Coin returned: please wait");
        }
    }

    void pressButton() {
        switch (mode) {
            case IDLE -> say("Insert a coin first");
            case HAS_MONEY -> { say("Dropping a snack"); mode = Mode.DISPENSING; }
            case DISPENSING -> say("Already dropping one");
        }
    }

    void takeSnack() {
        switch (mode) {
            case IDLE -> say("The tray is empty");
            case HAS_MONEY -> say("Press the button first");
            case DISPENSING -> { say("Enjoy your snack"); mode = Mode.IDLE; }
        }
    }

    private void say(String text) {
        System.out.println(text);
    }
}
```

Each method is a `switch` with a case per state, and the transitions hide inside the cases as `mode = ...` assignments. Laid out as a grid, the machine is three states times three events, nine cells of behaviour:

| | `insertCoin()` | `pressButton()` | `takeSnack()` |
| --- | --- | --- | --- |
| Idle | accept, go to HasMoney | ask for a coin | say the tray is empty |
| HasMoney | return the coin | drop a snack, go to Dispensing | ask for the button |
| Dispensing | return the coin | refuse | hand it over, go to Idle |

The switch version cuts this grid into columns, one method per event. That is why it grows badly:

- **A new state edits every method.** An OutOfStock state means a new constant and a new case in all three switches, each in a method that already works and is tested.
- **A forgotten case fails silently.** A `switch` statement on an enum doesn't have to list every constant, so a missed one compiles and does nothing. The first card under Common mistakes shows it.
- **No one place describes a state.** To learn what HasMoney does, you read three methods and pick one case out of each.

Add OutOfStock and a refund button, and it's four states times four events: sixteen cells, in four ever longer methods.

## Each state becomes a class

The State pattern cuts the grid into rows instead. An interface, `State`, has one method per event. Each state becomes a class that implements all of them, and the machine keeps its current state in a field and forwards every call to it. Click through the files, and look closely at `VendingMachine`:

```java title="State.java"
public interface State {
    void insertCoin(VendingMachine m);
    void pressButton(VendingMachine m);
    void takeSnack(VendingMachine m);
}
```

```java title="Idle.java"
public class Idle implements State {
    public void insertCoin(VendingMachine m) {
        System.out.println("Coin accepted");
        m.setState(new HasMoney());
    }

    public void pressButton(VendingMachine m) {
        System.out.println("Insert a coin first");
    }

    public void takeSnack(VendingMachine m) {
        System.out.println("The tray is empty");
    }
}
```

```java title="HasMoney.java"
public class HasMoney implements State {
    public void insertCoin(VendingMachine m) {
        System.out.println("Coin returned: you have paid");
    }

    public void pressButton(VendingMachine m) {
        System.out.println("Dropping a snack");
        m.setState(new Dispensing());
    }

    public void takeSnack(VendingMachine m) {
        System.out.println("Press the button first");
    }
}
```

```java title="Dispensing.java"
public class Dispensing implements State {
    public void insertCoin(VendingMachine m) {
        System.out.println("Coin returned: please wait");
    }

    public void pressButton(VendingMachine m) {
        System.out.println("Already dropping one");
    }

    public void takeSnack(VendingMachine m) {
        System.out.println("Enjoy your snack");
        m.setState(new Idle());
    }
}
```

```java title="VendingMachine.java"
public class VendingMachine {
    private State state = new Idle();

    void setState(State next) {
        state = next;
    }

    public void insertCoin() {
        state.insertCoin(this);
    }

    public void pressButton() {
        state.pressButton(this);
    }

    public void takeSnack() {
        state.takeSnack(this);
    }
}
```

```java title="SnackShop.java"
public class SnackShop {
    public static void main(String[] args) {
        VendingMachine machine = new VendingMachine();
        machine.pressButton();
        machine.insertCoin();
        machine.pressButton();
        machine.pressButton();
        machine.takeSnack();
        machine.pressButton();
    }
}
```

```text title="Output"
Insert a coin first
Coin accepted
Dropping a snack
Already dropping one
Enjoy your snack
Insert a coin first
```

`VendingMachine` has no `switch` at all. Each method passes the call to whatever `state` points at, along with `this`, the machine itself. Java runs the method of that object's class ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)), which is how four calls to `pressButton()` printed three different things. Each state receives the machine so it can call `setState` with the state that comes next: only `Idle` knows that a coin leads to `HasMoney`.

`setState` has no access modifier, so it is package-private ([lesson 10](/learn/oop-java/10-access-modifiers)). In a real project the machine and its states share a package, so code outside it can press buttons but can't jump the machine into another state.

Now each class holds one row of the grid, so everything HasMoney does is in one file. An OutOfStock state would be a new class plus an edit to `Dispensing`, the state that hands over to it once the last snack goes, and the machine's three event methods would stay as they are. [Lesson 63](/learn/oop-java/63-lld-vending-machine) builds that full machine, with stock, change and OutOfStock.

The grid also shows the price. A new event, such as a refund button, is a new column: one more method on the interface and in every state class. New states are cheap and new events are dear, the same trade-off as new types and new operations in [lesson 40](/learn/oop-java/40-open-closed). State pays off when states are added more often than events.

## The roles, and what the client never sees

The pattern has names for these parts. The object whose behaviour changes is the **context**, here `VendingMachine`. The interface is the **state**, and each class behind it is a **concrete state**. Step through the design, and notice the arrows that are missing at the end:

```class-diagram
{
  "title": "The roles in State, and what the client knows",
  "types": [
    { "name": "SnackShop", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "VendingMachine", "at": [1, 0], "members": ["- state : State", "~ setState(State next) : void", "+ insertCoin() : void", "+ pressButton() : void", "+ takeSnack() : void"] },
    { "name": "State", "kind": "interface", "at": [2, 0], "members": ["+ insertCoin(VendingMachine m) : void", "+ pressButton(VendingMachine m) : void", "+ takeSnack(VendingMachine m) : void"] },
    { "name": "Idle", "at": [1, 1], "members": ["+ insertCoin(VendingMachine m) : void", "+ pressButton(VendingMachine m) : void", "+ takeSnack(VendingMachine m) : void"] },
    { "name": "HasMoney", "at": [2, 1], "members": ["+ insertCoin(VendingMachine m) : void", "+ pressButton(VendingMachine m) : void", "+ takeSnack(VendingMachine m) : void"] },
    { "name": "Dispensing", "at": [3, 1], "members": ["+ insertCoin(VendingMachine m) : void", "+ pressButton(VendingMachine m) : void", "+ takeSnack(VendingMachine m) : void"] }
  ],
  "relations": [
    { "from": "SnackShop", "to": "VendingMachine", "type": "dependency", "label": "sends events" },
    { "from": "VendingMachine", "to": "State", "type": "association", "label": "state" },
    { "from": "Idle", "to": "State", "type": "implements" },
    { "from": "HasMoney", "to": "State", "type": "implements" },
    { "from": "Dispensing", "to": "State", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["VendingMachine", "State"],
      "caption": "The context, VendingMachine, keeps its current State in a field and forwards each event to it. Its only arrow ends at the interface."
    },
    {
      "show": ["VendingMachine", "State", "Idle", "HasMoney", "Dispensing"],
      "focus": ["Idle", "HasMoney", "Dispensing"],
      "caption": "Each concrete state is one row of the grid: it answers all three events, for its own mode only."
    },
    {
      "show": ["SnackShop", "VendingMachine", "State", "Idle", "HasMoney", "Dispensing"],
      "focus": ["SnackShop", "SnackShop->VendingMachine"],
      "caption": "The client only sends events. No arrow leads from SnackShop to any state, because it never picks one."
    }
  ]
}
```

Compare the last step with [lesson 54](/learn/oop-java/54-strategy), where the client was the one place that named the concrete strategies. Here the client doesn't know the states exist.

## Who owns the transitions

So far every transition lives in the state it leaves. That is the usual choice, but the Gang of Four, who catalogued the patterns, leave it open: the context may own the transitions instead. Compare the two ways to move from Idle to HasMoney:

```code-compare
{
  "title": "Who moves the machine from Idle to HasMoney",
  "panes": [
    {
      "label": "The state picks",
      "tone": "neutral",
      "code": [
        "// Idle.java",
        "public void insertCoin(VendingMachine m) {",
        "    System.out.println(\"Coin accepted\");",
        "    m.setState(new HasMoney());",
        "}"
      ],
      "notes": [{ "line": 4, "text": "Idle knows what follows it. The machine's insertCoin only forwards the call." }]
    },
    {
      "label": "The machine picks",
      "tone": "neutral",
      "code": [
        "// VendingMachine.java",
        "public void insertCoin() {",
        "    state.insertCoin(this);",
        "    if (state instanceof Idle) {",
        "        setState(new HasMoney());",
        "    }",
        "}"
      ],
      "notes": [{ "line": 4, "text": "Here Idle only prints. The machine holds the whole map and checks which state it is in." }]
    }
  ],
  "verdict": "Both are State. The same transition lives either in the state it leaves or in one map inside the machine."
}
```

When the states own the transitions, a new state touches only the states that lead to it, but the map of the whole machine is spread across files and the states know each other. When the context owns them, the map sits in one place, but every new state edits the context again: the `switch` you started with, only smaller. The context suits a small machine whose transitions are fixed; the states suit one that will keep growing, which is why they are the common choice.

Either way, each transition needs exactly one owner. If code outside the machine calls `setState`, it can skip the coin, and if a state and the context both set the next state, they can disagree. The last two cards below show both bugs.

## State or Strategy: who re-points the field

Lesson 54 started a table comparing the two patterns that share one class diagram. Here it is, finished:

| | Strategy | State |
| --- | --- | --- |
| Who changes the field | the client, from outside | the object itself, usually its current state |
| Do the variants know each other | no: `FestivalPricing` never mentions `MemberPricing` | usually: `Idle` creates the `HasMoney` that follows it |
| Does the client name the variants | yes, it picks one | no, it only sends events |
| How many methods the interface has | often one, so a lambda fits | one per event, and every state answers all of them |
| When the behaviour changes | only when someone swaps the rule | after almost any call, as the object is used |
| The question it answers | how should this be done? | which mode am I in, and what comes after it? |

A short way to hold it: a strategy is chosen, a state is reached. The checkout's pricing stays the same until marketing swaps it, while the machine reaches a new state through ordinary calls, and no caller ever asks for one.

> [!INTERVIEW]
> In design rounds, reach for State when a requirement lists modes with different rules: an order that is placed, paid and shipped, an elevator, a traffic light. Draw the state machine first; its states become the classes.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A new mode that one switch forgot",
  "code": [
    "public class Main {",
    "    enum Mode { IDLE, HAS_MONEY, OUT_OF_STOCK }",
    "",
    "    static Mode mode = Mode.OUT_OF_STOCK;",
    "",
    "    static void pressButton() {",
    "        switch (mode) {",
    "            case IDLE -> System.out.println(\"Insert a coin first\");",
    "            case HAS_MONEY -> System.out.println(\"Dropping a snack\");",
    "        }",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        pressButton();",
    "        System.out.println(\"Done\");",
    "    }",
    "}"
  ],
  "options": ["Compile error: OUT_OF_STOCK has no case", "Done", "Insert a coin first, then Done"],
  "answer": 1,
  "output": ["Done"],
  "why": "A switch statement on an enum need not cover every constant, so the new mode matches no case and the press does nothing. A state class that left out pressButton would not compile."
}
```

```predict-output
{
  "title": "The client sets the state",
  "code": [
    "VendingMachine machine = new VendingMachine();",
    "machine.setState(new Dispensing());",
    "machine.takeSnack();"
  ],
  "options": ["The tray is empty", "Enjoy your snack", "Compile error: setState is private"],
  "answer": 1,
  "output": ["Enjoy your snack"],
  "why": "setState is package-private, and this code shares the machine's package, so it jumped straight to Dispensing: a free snack. Only the machine and its states should change the state, so keep clients in another package."
}
```

```predict-output
{
  "title": "Two owners for one transition",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        VendingMachine m = new VendingMachine();",
    "        m.insertCoin();",
    "        m.pressButton();",
    "        m.insertCoin();",
    "        m.pressButton();",
    "    }",
    "}",
    "",
    "class VendingMachine {",
    "    private State state = new Idle();",
    "    void setState(State next) { state = next; }",
    "    void pressButton() { state.pressButton(this); }",
    "",
    "    void insertCoin() {",
    "        state.insertCoin(this);",
    "        state = new HasMoney();",
    "    }",
    "}"
  ],
  "options": [
    "The last press prints Already dropping one",
    "The last press prints Dropping a snack",
    "Compile error"
  ],
  "answer": 1,
  "output": ["Coin accepted", "Dropping a snack", "Coin returned: please wait", "Dropping a snack"],
  "why": "Dispensing returned the second coin and stayed put, then insertCoin overrode it with HasMoney. Two owners disagreed, and one coin bought two snacks. Give each transition one owner."
}
```

## In the interview

### "Explain the State pattern."

When an object's behaviour depends on its mode, State gives each mode its own class behind one interface. The object, called the context, holds its current state in a field and forwards every call to it. A vending machine has Idle, HasMoney and Dispensing, and `pressButton()` asks for a coin in Idle, drops a snack in HasMoney and refuses in Dispensing. Each state also picks the next one: Idle's `insertCoin` sets the machine to HasMoney. That replaces a `switch` on the mode in every method, so a new mode is a new class.

**Next they ask:** "Who should own the transitions?" Either the states or the context, but exactly one of them, and never the client. States owning them keeps a new state local; the context owning them keeps the whole map in one place.

### "State vs Strategy?"

They share a class diagram: a context with a field of an interface type, and a class per variant. The difference is who re-points the field. With Strategy the client picks an algorithm from outside, like a checkout's pricing rule, and the strategies never know each other. With State the object moves itself on as it is used: Idle hands over to HasMoney, and the client never names a state. A strategy interface often has one method and can be a lambda; a state interface has a method for every event.

**Next they ask:** "When would you skip State?" When there are two modes and a couple of events, a boolean or one small `switch` is simpler. State pays off when modes multiply or each mode's rules grow.

## Key takeaways

- State gives each mode of an object its own class behind one interface, and the object forwards every call to its current state.
- The same call does different work in each state, because a different object answers it.
- A `switch` per method groups behaviour by event, so a new state edits every method; state classes group it by state, so a new state is a new class and a new event edits every class.
- Each transition needs exactly one owner, the states (the usual choice) or the context, and never the client.
- State and Strategy share a class diagram, but the client picks a strategy, while the object reaches each state as it is used.

## Test your knowledge

```lesson-check
{
  "id": "oop-57-who-moves",
  "label": "Quick check",
  "question": "In the machine built from state classes, what moves it from Idle to HasMoney?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "SnackShop calls machine.setState(new HasMoney())", "feedback": "No. A client choosing the variant from outside is Strategy, and it lets callers skip the coin." },
    { "id": "b", "text": "A switch on the mode inside VendingMachine.insertCoin", "feedback": "No. That is the design the pattern replaces; this VendingMachine only forwards the call." },
    { "id": "c", "text": "Idle's insertCoin, which calls m.setState(new HasMoney())", "feedback": "Correct. The state being left picks the next state, so only Idle knows a coin leads to HasMoney." }
  ]
}
```

```lesson-check
{
  "id": "oop-57-new-event",
  "label": "Quick check",
  "question": "The state-class machine gets a refund() button. What has to change?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "The State interface and every state class, plus one forwarding method in VendingMachine", "feedback": "Correct. A new event is a new column of the grid, so every state must answer it." },
    { "id": "b", "text": "Only one new class, Refunding", "feedback": "No. That is what a new state costs. A new event touches every state." },
    { "id": "c", "text": "Nothing: the states already handle unknown events", "feedback": "No. Each state implements only the methods State declares, so refund() must be added to all of them." }
  ]
}
```

```lesson-check
{
  "id": "oop-57-tell-apart",
  "label": "Quick check",
  "question": "Which detail tells you a design is State rather than Strategy?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "There is an interface with one class per variant", "feedback": "No. Both patterns have exactly that shape." },
    { "id": "b", "text": "The variants re-point the context's field themselves as calls arrive", "feedback": "Correct. A state picks the next state; a strategy is picked by the client." },
    { "id": "c", "text": "The context holds the interface in a field", "feedback": "No. A Checkout holds its Pricing in a field too. The field is shared; who changes it differs." }
  ]
}
```
