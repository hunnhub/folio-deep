---
title: "Elevator System"
description: "An elevator designed for an LLD round: hall and car calls, modes as State classes, a scheduler you can swap, time in explicit ticks, then more cars and a policy for the morning rush."
section: "LLD Interviews"
order: 67
---

"Design an elevator" sounds like a box that goes up and down. Then the interviewer starts asking. Someone inside wants floor 6 and someone on floor 2 wants to go down: who goes first? Should a car on its way up stop at 5 for a rider who pressed DOWN? What does the open button do between floors? And can the building run a different policy during the morning rush?

Those questions pull in two directions. What the car is doing (resting, moving, doors open) changes by itself as time passes. The order it serves requests in is a policy that someone chooses and may swap. That's the pressure this case study adds: scheduling policy and state over time, answered by State ([lesson 57](/learn/oop-java/57-state)) and Strategy ([lesson 54](/learn/oop-java/54-strategy)) in one design. You'll build it in the order [lesson 61](/learn/oop-java/61-the-lld-interview) lays out: requirements, model, key flow, code, then the follow-ups.

> [!IDEA]
> An elevator's mode changes by itself with every tick while its scheduling policy is chosen from outside, so give each its own interface: State for what the car is doing, Strategy for where it goes next.

## Requirements

The first five minutes go to questions, because "design an elevator system" could mean one car in a house or a bank of forty in a tower. These are the answers this design assumes:

| Question | Answer assumed here |
| --- | --- |
| How many cars? | One. More cars is the first follow-up. |
| What can riders press? | On a landing, UP or DOWN: a hall call. Inside the car, a floor: a car call. Inside, also a door-open button. |
| In what order are requests served? | By a policy the building can swap. Two to start: nearest first, and SCAN. |
| How does time pass? | In ticks. The car moves at most one floor per tick. |
| Does a car going up stop for a rider who pressed DOWN? | No. A hall call is served by a car leaving the way the rider asked. |
| Can the doors open between floors? | Never. |
| Capacity, fire mode, maintenance? | Out of scope. |

Three answers shape the design. Requests come in two kinds that hold different data and arrive in different places: a hall call has a floor and a direction and belongs to the building, since any car could answer it, while a car call has only a floor and belongs to the car it was pressed in. The serving order is named as a policy to swap, which is the signal for Strategy. And time comes in ticks, so the simulation is a `step()` method called once per tick, with no `Thread.sleep` and no threads. The same run prints the same lines every time, and that's what makes it testable.

- **In scope:** hall calls and car calls, one car moving a floor per tick, the doors and the open button, and two scheduling policies.
- **Out of scope for now:** more cars and a peak-hour policy (the follow-ups), capacity, emergencies, and the motor and door hardware.

## The model

Next, pull the nouns and verbs out of the requirements, as lesson 61 does. Nouns that hold data or rules become classes, and verbs become methods on the class that owns what they change.

| In the requirements | Becomes | Why |
| --- | --- | --- |
| the building's buttons and clock | `Controller` | hall calls belong to the building, not to a car |
| the car | `Elevator` | it holds its floor, its requests and its mode |
| a call from a landing | `HallCall`, a record | a floor, and the way the rider wants to go |
| a button inside the car | `CarCall`, a record | only a floor |
| up and down | `Direction`, an enum | two values, each with the sign of a move |
| resting, moving up, moving down, doors open | `ElevatorState` and three classes | the modes, as in lesson 57 |
| the order requests are served in | `Scheduler` and two classes | the policy the building can swap |
| call, tick | `call`, `tick` on the controller | the building's events |
| step, press open | `step`, `pressOpen` on the car | the car's events, passed to its current state |

Two choices are worth saying out loud. `HallCall` and `CarCall` both implement `Request`, a sealed interface, which means no other class may implement it ([lesson 31](/learn/oop-java/31-sealed-types)), so the car's code can count on exactly two kinds of request. Both are records, so two presses of the same button make two equal values and the car can drop the copy; the second card under Common mistakes shows what happens without that. And the car's two questions, "what am I doing?" and "where next?", get two separate interfaces, because they change for different reasons: the mode moves on every few ticks by itself, while the policy changes only when the building says so.

Step through the class diagram as it grows. `Request`, its two records and `Direction` are values the car holds, so they're left out to keep the picture readable:

```class-diagram
{
  "title": "The elevator, built up from its nouns",
  "types": [
    { "name": "Controller", "at": [0, 0], "members": ["- car : Elevator", "+ call(int floor, Direction d) : void", "+ tick() : void"] },
    { "name": "Elevator", "at": [1, 0], "members": ["- pending : List<Request>", "- floor : int", "- heading : Direction", "+ request(Request r) : void", "+ step() : void", "+ pressOpen() : void", "~ headForNextStop() : void"] },
    { "name": "Scheduler", "kind": "interface", "at": [2, 0], "members": ["+ next(...) : Optional<Request>"] },
    { "name": "ElevatorState", "kind": "interface", "at": [1, 1], "members": ["+ step(Elevator car) : void", "+ pressOpen(Elevator car) : void"] },
    { "name": "Scan", "at": [2, 1] },
    { "name": "NearestFirst", "at": [3, 1] },
    { "name": "Idle", "at": [0, 2] },
    { "name": "Moving", "kind": "record", "at": [1, 2], "members": ["- direction : Direction"] },
    { "name": "DoorsOpen", "at": [2, 2], "members": ["- held : boolean"] }
  ],
  "relations": [
    { "from": "Controller", "to": "Elevator", "type": "association", "label": "car" },
    { "from": "Elevator", "to": "ElevatorState", "type": "association", "label": "state" },
    { "from": "Elevator", "to": "Scheduler", "type": "association", "label": "scheduler" },
    { "from": "Idle", "to": "ElevatorState", "type": "implements" },
    { "from": "Moving", "to": "ElevatorState", "type": "implements" },
    { "from": "DoorsOpen", "to": "ElevatorState", "type": "implements" },
    { "from": "Scan", "to": "Scheduler", "type": "implements" },
    { "from": "NearestFirst", "to": "Scheduler", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Controller", "Elevator"],
      "caption": "Hall calls reach the building's Controller and car calls reach the car. Either way, they end up in the car's pending list."
    },
    {
      "show": ["Controller", "Elevator", "ElevatorState", "Idle", "Moving", "DoorsOpen"],
      "focus": ["ElevatorState", "Idle", "Moving", "DoorsOpen", "Elevator->ElevatorState"],
      "caption": "What the car is doing now: one class per mode, as in lesson 57. Moving holds its direction, so it covers up and down."
    },
    {
      "show": ["Controller", "Elevator", "ElevatorState", "Idle", "Moving", "DoorsOpen", "Scheduler", "Scan", "NearestFirst"],
      "focus": ["Scheduler", "Scan", "NearestFirst", "Elevator->Scheduler"],
      "caption": "Where it goes next: the policy sits behind Scheduler, so Scan and NearestFirst plug into the same field."
    },
    {
      "focus": ["Elevator->ElevatorState", "Elevator->Scheduler"],
      "caption": "Two fields with the same shape. The states re-point the first as ticks pass; only code outside the car sets the second."
    }
  ]
}
```

Read it from the controller inward. The controller only routes hall calls and drives the clock. The car does the work through its two fields, and neither interface knows the other exists.

## The key flow

The run below uses both policies, so meet them first.

**SCAN**, often called the elevator algorithm, keeps going one way while any request ahead wants that way, then turns around. Strictly, a car that turns at the last request rather than the top floor is running LOOK, but interviewers use the names loosely. **Nearest first** always heads for the closest request, whichever way it lies; disk schedulers call it shortest seek time first.

The scenario: the car rests at floor 3. Asha is inside and has pressed 6, and Ravi on floor 2 and Priya on floor 5 have pressed DOWN. Just before tick 2, Meera presses DOWN on floor 1, and just after it, Asha presses the open button. Step through the state machine for the run with SCAN. Each arrow is labelled with the event that causes it, `step` for a tick or `pressOpen` for the button. A condition in square brackets is a guard: the transition happens only when it's true, and `[above]`, `[below]` and `[here]` say where the next stop is.

```state-machine
{
  "title": "Four modes, moved on by ticks and the open button",
  "states": [
    { "id": "idle", "label": "Idle", "at": [0, 1] },
    { "id": "up", "label": "MovingUp", "at": [1, 0] },
    { "id": "down", "label": "MovingDown", "at": [1, 2] },
    { "id": "doors", "label": "DoorsOpen", "at": [2, 1] }
  ],
  "initial": "idle",
  "transitions": [
    { "from": "idle", "to": "idle", "label": "step [nothing pending]" },
    { "from": "idle", "to": "up", "label": "step [above]" },
    { "from": "idle", "to": "down", "label": "step [below]" },
    { "from": "idle", "to": "doors", "label": "step [here], pressOpen" },
    { "from": "up", "to": "up", "label": "step, pressOpen" },
    { "from": "down", "to": "down", "label": "step, pressOpen" },
    { "from": "up", "to": "doors", "label": "step [here]" },
    { "from": "down", "to": "doors", "label": "step [here]" },
    { "from": "doors", "to": "doors", "label": "step, pressOpen" },
    { "from": "doors", "to": "up", "label": "step [above]" },
    { "from": "doors", "to": "down", "label": "step [below]" },
    { "from": "doors", "to": "idle", "label": "step [nothing pending]" }
  ],
  "steps": [
    { "state": "idle", "caption": "The car rests at floor 3. Asha, inside, has pressed 6; Ravi on 2 and Priya on 5 want to go down." },
    { "state": "up", "via": "idle->up", "caption": "Tick 1: a new car counts as heading up, so Scan picks Asha's 6, which lies ahead. The car starts upward." },
    { "state": "up", "via": "up->up", "caption": "Ticks 2 and 3: a floor each. The car passes Priya on 5, who wants down. Asha's press of open is refused." },
    { "state": "doors", "via": "up->doors", "caption": "Tick 4: at 6 the next stop is here, so the doors open and Asha gets out." },
    { "state": "down", "via": "doors->down", "caption": "Tick 5: the doors close. Nothing above wants up, so Scan turns around and heads for Priya." },
    { "state": "doors", "via": "down->doors", "caption": "Tick 6: Priya boards at 5. The same close, move and open cycle then serves Ravi on 2 and Meera on 1." },
    { "state": "idle", "via": "doors->idle", "caption": "Tick 13: the doors close with nothing pending, and the car rests at floor 1." }
  ]
}
```

Nearest first uses the same arrows plus one more the diagram leaves out: a moving car can turn around between floors when a nearer call appears behind it. Now the same requests, tick by tick, under each policy. Read down a column to follow one car:

| Tick | SCAN | Nearest first |
| --- | --- | --- |
| 1 | 3, starts up toward Asha's 6 | 3, starts down toward Ravi, the nearest |
| 2 | 4; Asha's open press is refused | 2, doors open: Ravi in; Asha's press holds them |
| 3 | 5, passes Priya, who wants down | 2, doors stay open |
| 4 | 6, doors open: Asha out | 2, doors close, starts down |
| 5 | 6, doors close, starts down | 1, doors open: Meera in |
| 6 | 5, doors open: Priya in | 1, doors close, starts up |
| 7 | 5, doors close | 2 |
| 8 | 4 | 3 |
| 9 | 3 | 4 |
| 10 | 2, doors open: Ravi in | 5, doors open: Priya in |
| 11 | 2, doors close | 5, doors close, starts up |
| 12 | 1, doors open: Meera in | 6, doors open: Asha out |
| 13 | 1, resting | 6, resting |

SCAN serves in sweeps: Asha first, because she was already riding and her floor lay ahead, then everyone going down, in floor order. It passes Priya at tick 3 because she wants down, and collects her on the way back. Nearest first serves Ravi, then Meera, who pressed after Asha was already riding, and Asha gets out last, having ridden 7 floors for a 3-floor trip. Priya, who pressed DOWN, rides up to 6 first. Both runs finish at tick 12; what differs is who waits.

If new calls kept arriving near floors 1 and 2, nearest first would postpone Asha forever, which is called starvation. SCAN can't do that: a request ahead is always reached before the car turns, and a building has a top and a bottom, so every rider is reached within a couple of sweeps.

> [!INTERVIEW]
> Draw the state machine before writing a class. Its states become your State classes, and its guards, such as `[above]`, are exactly the questions the scheduler has to answer.

## The code

Here is the whole system, a file per type. Start with `Elevator`, click through its three states and two schedulers, then the requests. `Controller` is the building's side, and `Main` runs the scenario from the table once per scheduler.

```java title="Elevator.java"
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class Elevator {
    private final List<Request> pending = new ArrayList<>();
    private final Scheduler scheduler;
    private ElevatorState state = new Idle();
    private Direction heading = Direction.UP;
    private int floor;
    private int time;

    public Elevator(int floor, Scheduler scheduler) {
        this.floor = floor;
        this.scheduler = scheduler;
    }

    public void request(Request request) {
        if (!pending.contains(request)) {   // a button pressed twice is one request
            pending.add(request);
        }
    }

    public void step() {
        time++;
        state.step(this);
    }

    public void pressOpen() { state.pressOpen(this); }

    // Package-private from here on: for the states, not for riders.
    void setState(ElevatorState next) { state = next; }

    void moveOneFloor(Direction way) {
        floor += way.sign;
        heading = way;
    }

    void headForNextStop() {
        Optional<Request> next = scheduler.next(floor, heading, pending);
        if (next.isEmpty()) {
            setState(new Idle());
        } else if (next.get().floor() != floor) {
            setState(new Moving(Direction.toward(floor, next.get().floor())));
        } else {
            if (next.get() instanceof HallCall call) {
                heading = call.direction();   // leave the way the rider asked
            }
            List<Request> served = pending.stream()
                    .filter(r -> r.floor() == floor && r.wants(heading)).toList();
            pending.removeAll(served);
            log("doors open for " + served);
            setState(new DoorsOpen());
        }
    }

    void log(String event) {
        System.out.println("t" + time + " floor " + floor + ": " + event);
    }
}
```

```java title="ElevatorState.java"
public interface ElevatorState {
    void step(Elevator car);       // one tick of time passes
    void pressOpen(Elevator car);  // the door-open button inside the car
}
```

```java title="Idle.java"
public class Idle implements ElevatorState {
    public void step(Elevator car) {
        car.headForNextStop();
    }

    public void pressOpen(Elevator car) {
        car.log("doors open");
        car.setState(new DoorsOpen());
    }
}
```

```java title="Moving.java"
// One class for both MovingUp and MovingDown: they differ only in direction.
public record Moving(Direction direction) implements ElevatorState {
    public void step(Elevator car) {
        car.moveOneFloor(direction);
        car.headForNextStop();
    }

    public void pressOpen(Elevator car) {
        car.log("open refused, moving " + direction);
    }
}
```

```java title="DoorsOpen.java"
public class DoorsOpen implements ElevatorState {
    private boolean held;

    public void step(Elevator car) {
        if (held) {
            held = false;      // stay open for this tick
        } else {
            car.headForNextStop();
        }
    }

    public void pressOpen(Elevator car) {
        held = true;
        car.log("doors held");
    }
}
```

```java title="Scheduler.java"
import java.util.List;
import java.util.Optional;

public interface Scheduler {
    // The request to head for next, or empty when there is nothing to do.
    Optional<Request> next(int floor, Direction heading, List<Request> pending);
}
```

```java title="Scan.java"
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

// Keep going one way while anyone ahead wants it, then turn around.
public class Scan implements Scheduler {
    public Optional<Request> next(int floor, Direction heading,
                                  List<Request> pending) {
        Comparator<Request> distance =
                Comparator.comparingInt(r -> Math.abs(r.floor() - floor));
        for (Direction way : List.of(heading, heading.opposite())) {
            List<Request> ahead = pending.stream()
                    .filter(r -> (r.floor() - floor) * way.sign >= 0)
                    .toList();
            Optional<Request> onTheWay = ahead.stream()
                    .filter(r -> r.wants(way))
                    .min(distance);
            if (onTheWay.isPresent()) {
                return onTheWay;
            }
            Optional<Request> turnAt = ahead.stream().max(distance);
            if (turnAt.isPresent()) {
                return turnAt;
            }
        }
        return Optional.empty();
    }
}
```

```java title="NearestFirst.java"
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

// Always head for the closest request, whichever way it is.
public class NearestFirst implements Scheduler {
    public Optional<Request> next(int floor, Direction heading,
                                  List<Request> pending) {
        return pending.stream()
                .min(Comparator.comparingInt(r -> Math.abs(r.floor() - floor)));
    }
}
```

```java title="Request.java"
public sealed interface Request permits HallCall, CarCall {
    int floor();

    // Does a rider who made this request want a car leaving this way?
    boolean wants(Direction leaving);
}
```

```java title="HallCall.java"
// Pressed on a landing: the rider says where they are and which way.
public record HallCall(int floor, Direction direction) implements Request {
    public boolean wants(Direction leaving) {
        return leaving == direction;
    }

    @Override
    public String toString() {
        return "hall " + floor + " " + direction;
    }
}
```

```java title="CarCall.java"
// Pressed inside the car: the rider only says where to stop.
public record CarCall(int floor) implements Request {
    public boolean wants(Direction leaving) {
        return true;
    }

    @Override
    public String toString() {
        return "car " + floor;
    }
}
```

```java title="Direction.java"
public enum Direction {
    UP(1), DOWN(-1);

    public final int sign;

    Direction(int sign) {
        this.sign = sign;
    }

    public Direction opposite() {
        return this == UP ? DOWN : UP;
    }

    public static Direction toward(int from, int to) {
        return to > from ? UP : DOWN;
    }
}
```

```java title="Controller.java"
// The building's side: the hall buttons on every landing, and the clock.
public class Controller {
    private final Elevator car;

    public Controller(Elevator car) {
        this.car = car;
    }

    public void call(int floor, Direction direction) {
        car.request(new HallCall(floor, direction));
    }

    public void tick() {
        car.step();
    }
}
```

```java title="Main.java"
public class Main {
    public static void main(String[] args) {
        run("Scan", new Scan());
        run("NearestFirst", new NearestFirst());
    }

    static void run(String name, Scheduler scheduler) {
        System.out.println("-- " + name);
        Elevator car = new Elevator(3, scheduler);
        Controller building = new Controller(car);
        car.request(new CarCall(6));          // Asha, inside, pressed 6
        building.call(2, Direction.DOWN);     // Ravi waits on floor 2
        building.call(5, Direction.DOWN);     // Priya waits on floor 5
        for (int t = 1; t <= 13; t++) {
            if (t == 2) {
                building.call(1, Direction.DOWN);   // Meera arrives late
            }
            if (t == 3) {
                car.pressOpen();                    // Asha presses "open"
            }
            building.tick();
        }
    }
}
```

```text title="Output"
-- Scan
t2 floor 4: open refused, moving UP
t4 floor 6: doors open for [car 6]
t6 floor 5: doors open for [hall 5 DOWN]
t10 floor 2: doors open for [hall 2 DOWN]
t12 floor 1: doors open for [hall 1 DOWN]
-- NearestFirst
t2 floor 2: doors open for [hall 2 DOWN]
t2 floor 2: doors held
t5 floor 1: doors open for [hall 1 DOWN]
t10 floor 5: doors open for [hall 5 DOWN]
t12 floor 6: doors open for [car 6]
```

These are the table's door openings, plus the open button's two answers after tick 2: refused in SCAN's moving car, held in nearest first's open one. A few parts of the code are worth a closer look:

- **The car has no `switch`.** `step` and `pressOpen` forward to the current state, as in lesson 57. Below them sit package-private helpers (no access modifier, so only classes in the same package can call them) for the states to use. `headForNextStop` is where every mode ends: it asks the scheduler, then picks Idle, Moving or DoorsOpen.
- **The safety rule has one home.** `Moving.pressOpen` only refuses, and nothing else in `Moving` opens doors, so they can't open between floors. In `DoorsOpen` the same button sets `held`, and the next `step` keeps the doors open instead of closing them.
- **`Moving` is both MovingUp and MovingDown.** The two modes differ only in which way the car goes, so one record carries the direction ([lesson 29](/learn/oop-java/29-records)), the way `Dispensing` carried its product in [lesson 63](/learn/oop-java/63-lld-vending-machine).
- **A stop serves the riders going the car's way.** `wants` asks each request: a car call always wants the stop, since its rider gets out, and a hall call only when the car will leave the way its rider asked. When the car stops for a hall call, it takes that call's direction (`instanceof HallCall call` tests the type and names the result, as in [lesson 21](/learn/oop-java/21-casting-and-pattern-matching)). Nearest first reaches Priya moving up at tick 10; without that line, `wants(UP)` would serve nobody and the car would stop at 5 forever.
- **`Scan` makes two passes.** For the current way and then the other, it takes the nearest request ahead that wants this way, and failing that, the farthest one ahead: a rider going the other way, where the car turns around. `distance` is a `Comparator` ([lesson 26](/learn/oop-java/26-comparable-and-comparator)).
- **Time belongs to the caller.** Nothing sleeps. `Controller.tick` is the clock, and the car counts ticks only to label its log lines.

## Why the design holds up

**State answers "what is the car doing?"** Three state classes times two events is six cells of behaviour, and each class holds one row. The rule that matters most, no doors between floors, is a property of one class rather than an `if` that every method has to remember. A new mode, such as one for maintenance, is one new class; only a new event touches every state.

**Strategy answers "where next?"** `Scan` and `NearestFirst` plug into the same constructor parameter, and the run above swapped them without changing a line of the car or its states. The schedulers hold no data; the requests live in the car. So a policy can be replaced in the middle of a trip without losing anything pending, which the peak-hour follow-up relies on.

**The two never reach into each other.** A state never chooses a floor, and a scheduler never changes a mode. Put both in one class and every mode needs a branch for every policy, so each new policy edits every mode. As two interfaces, a new policy is one class and so is a new mode. As lesson 57 puts it, a strategy is chosen and a state is reached.

**Ticks make it testable.** Because time arrives through `step()`, a test can add requests, call `step` a fixed number of times and check exactly where the car is, in microseconds. It's the date parameter from lesson 61 again.

**The trade-offs you accept.** The scheduler re-reads the whole pending list on every tick. That's a few comparisons for the handful of requests one car holds; a car with hundreds would keep its stops in two sorted sets, one per direction. And the design assumes one thread. In a real building, buttons are pressed while the car moves, so presses arrive on other threads; the simplest safe version puts each press on a concurrent queue and lets `step` drain it, so the car's fields only change on one thread.

## What the interviewer asks next

### "The building has three elevators."

Now a hall call needs a choice the one-car design never made: which car answers it. That choice is a policy too, so it becomes a second Strategy, this time on the controller. A car call still goes straight to its own car, since the rider is already inside. `Elevator` gains one getter, `public int floor() { return floor; }`, and nothing else in the car, its states or its schedulers changes:

```java
// Dispatcher.java: which car answers a hall call
public interface Dispatcher {
    Elevator pick(HallCall call, List<Elevator> cars);
}

// NearestCar.java: the closest car, whatever it is doing
public class NearestCar implements Dispatcher {
    public Elevator pick(HallCall call, List<Elevator> cars) {
        Comparator<Elevator> distance = Comparator.comparingInt(
                car -> Math.abs(car.floor() - call.floor()));
        return cars.stream().min(distance).orElseThrow();
    }
}

// Controller.java: it holds List<Elevator> cars and a Dispatcher now
public void call(int floor, Direction direction) {
    HallCall call = new HallCall(floor, direction);
    dispatcher.pick(call, cars).request(call);
}

public void tick() {
    cars.forEach(Elevator::step);
}
```

`Elevator::step` is a method reference, short for `car -> car.step()` ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)). Every car steps once per tick, in list order, so a run is still deterministic. Raw distance is the simplest nearest-car rule, and it has a flaw: a car one floor away but moving off the other way beats an idle car three floors away. A better `NearestCar` scores the cars, preferring idle ones and ones already heading toward the floor in the call's direction, and it stays one class behind the same interface. Real controllers also re-assign a waiting hall call when another car becomes a better fit; for that, the controller keeps hall calls itself and asks the dispatcher again each tick.

### "Mornings are a rush from the lobby. Add a peak-hour policy."

From 8:00 to 10:00 nearly every trip starts at the lobby and goes up, so a car that runs out of work should go back down and wait there, not rest wherever it stopped. That's a new scheduling policy. The cleanest version wraps whichever scheduler is in use instead of copying it, which is the Decorator pattern ([lesson 50](/learn/oop-java/50-decorator)):

```java
// UpPeak.java: when a car runs out of work, send it back to the lobby
public class UpPeak implements Scheduler {
    private final Scheduler normal;

    public UpPeak(Scheduler normal) {
        this.normal = normal;
    }

    public Optional<Request> next(int floor, Direction heading,
                                  List<Request> pending) {
        Optional<Request> work = normal.next(floor, heading, pending);
        if (work.isPresent() || floor == 0) {
            return work;
        }
        return Optional.of(new CarCall(0));   // a trip nobody pressed
    }
}

// Elevator.java: the scheduler field loses its final
public void setScheduler(Scheduler next) { scheduler = next; }

// Controller.java: the building's clock decides, not the cars
public void useScheduler(Scheduler scheduler) {
    cars.forEach(car -> car.setScheduler(scheduler));
}
```

At 8:00 the building calls `useScheduler(new UpPeak(new Scan()))`, and at 10:00 `useScheduler(new Scan())`. The made-up `CarCall(0)` never enters the pending list, so it only steers: once the car reaches the lobby, `UpPeak` returns empty and the car rests there without opening its doors. No state class changed, and the cars never learn what time it is. This is the "chosen" half of lesson 54's table: the building re-points the scheduler field from outside, while the states keep re-pointing theirs from inside.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Nearest first, with calls that keep coming",
  "code": [
    "int floor = 3;",
    "int waiting = 9;                     // a rider pressed 9 long ago",
    "int[] newCalls = {2, 4, 2, 4, 2};    // a fresh call near the car each trip",
    "for (int call : newCalls) {",
    "    boolean nearer = Math.abs(call - floor) < Math.abs(waiting - floor);",
    "    floor = nearer ? call : waiting;",
    "}",
    "System.out.println(floor == 9 ? \"Reached 9\" : \"Still waiting, car at \" + floor);"
  ],
  "options": ["Reached 9", "Still waiting, car at 2", "Still waiting, car at 4"],
  "answer": 1,
  "output": ["Still waiting, car at 2"],
  "why": "Every new call is nearer than 9, so nearest first serves it first, and the rider bound for 9 waits as long as calls keep coming. SCAN would reach 9 on its current sweep."
}
```

```predict-output
{
  "title": "Three presses of the same button",
  "code": [
    "static class Call {",
    "    final int floor;",
    "",
    "    Call(int floor) {",
    "        this.floor = floor;",
    "    }",
    "}",
    "",
    "List<Call> pending = new ArrayList<>();",
    "for (int press = 1; press <= 3; press++) {",
    "    Call call = new Call(6);       // Asha presses 6, three times",
    "    if (!pending.contains(call)) {",
    "        pending.add(call);",
    "    }",
    "}",
    "System.out.println(\"Stops queued: \" + pending.size());"
  ],
  "options": ["Stops queued: 1", "Stops queued: 3", "Compile error"],
  "answer": 1,
  "output": ["Stops queued: 3"],
  "why": "contains calls equals, and Call inherits Object's, which compares identity. Each press builds a new object, so none matches. A record compares its fields, so CarCall keeps one."
}
```

## Key takeaways

- An elevator has two parts that change for different reasons: its mode, a State the car reaches by itself, and its scheduling policy, a Strategy the building chooses. Give each its own interface.
- Put each safety rule in the state it protects: `Moving` refuses to open the doors, so no other code has to remember to check.
- Model hall calls and car calls as different types: a hall call has a direction and belongs to the building, a car call has only a floor and belongs to its car.
- SCAN serves in sweeps and reaches every rider within a couple of them; nearest first can starve a far rider, because a fresh nearby call always wins.
- Drive time with an explicit `step()` per tick, never `Thread.sleep`, so every run and every test prints the same thing.
- Keep pending requests in the car and the schedulers stateless, so a policy can be swapped mid-trip, as the peak-hour policy is.

## Test your knowledge

```lesson-check
{
  "id": "oop-67-doors-moving",
  "label": "Quick check",
  "question": "Asha presses the open button between floors. In this design, what keeps the doors shut?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Elevator.pressOpen, which checks whether the state is Moving before opening", "feedback": "No. The car only forwards the press. Checking the mode in the car's methods is the switch design that State replaces." },
    { "id": "b", "text": "Moving.pressOpen, which only refuses", "feedback": "Correct. While the car is moving, the press reaches Moving, and nothing in Moving opens the doors." },
    { "id": "c", "text": "The scheduler, which never picks a stop between floors", "feedback": "No. Schedulers only pick the next request. They never see the open button, so they can't guard the doors." }
  ]
}
```

```lesson-check
{
  "id": "oop-67-peak-hour",
  "label": "Quick check",
  "question": "At 8:00 the building switches to a peak-hour policy. What changes in the code?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Each state class gets an if that checks the time of day", "feedback": "No. The states decide what the car does in a mode. Where it goes is the scheduler's job, so they stay as they are." },
    { "id": "b", "text": "Elevator.headForNextStop checks the clock and picks a different route", "feedback": "No. The car never learns the time. It asks whatever scheduler it holds." },
    { "id": "c", "text": "The controller hands every car a different Scheduler, an UpPeak that wraps Scan", "feedback": "Correct. A strategy is chosen from outside, and since the requests live in the car, the swap loses nothing pending." }
  ]
}
```

```lesson-check
{
  "id": "oop-67-passing-priya",
  "label": "Quick check",
  "question": "Under SCAN, the car carries Asha up from 3 to 6 and passes floor 5, where Priya pressed DOWN. Why doesn't it stop for her?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Her hall call wants a car leaving downward, so it isn't on the way up; the car collects her after it turns", "feedback": "Correct. wants(UP) is false for a DOWN call, so SCAN treats floor 5 as a stop only on the way back." },
    { "id": "b", "text": "SCAN only stops for car calls, never for hall calls", "feedback": "No. SCAN stops for Priya at tick 6, on its way down. It skips her only while going the other way." },
    { "id": "c", "text": "Asha's call was made first, so it must be served before any other", "feedback": "No. SCAN doesn't go by the order of presses. A hall call wanting up at 5 would have been served on the way." }
  ]
}
```
