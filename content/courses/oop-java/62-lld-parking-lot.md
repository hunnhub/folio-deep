---
title: "Parking Lot"
description: "The classic first machine-coding question, solved in full: levels and sized spots, tickets, a fee rule behind an interface, and how the design takes extra gates, EV chargers and flat pricing."
section: "LLD Interviews"
order: 62
---

"Design a parking lot" is the question many companies open a machine-coding round with: an hour or less to design and code a small system. It sounds easy, and that is the trap: there is no clever algorithm to hide behind, so the interviewer watches one thing, how you turn a loose description into classes. A lot has levels, levels have spots, vehicles come and go, and somebody has to be charged. Where does each of those live, and which of them will change next month?

This case study runs the five steps from [lesson 61](/learn/oop-java/61-the-lld-interview): clarify the requirements, model the nouns and verbs, design the key flow, code the core, then extend it when the interviewer pushes. The new pressure here is modeling: deciding which nouns become classes, which become enums or records, and which rule deserves an interface of its own.

> [!IDEA]
> Give each noun a small type that guards its own data, and put the rule most likely to change, the price, behind an interface.

## Requirements

Spend the first five minutes asking questions, not drawing. Each answer below decides a piece of code, which is why it is worth asking. When the interviewer leaves a question to you, say the answer you will assume out loud.

| Ask | Assume | What it decides |
| --- | --- | --- |
| Which vehicles, and which spot sizes? | Bikes, cars and trucks; small, medium and large spots | Two enums |
| May a vehicle use a bigger spot? | Yes, when its own size is full; never a smaller one | The search moves up through sizes |
| How is the fee worked out? | A rate per vehicle type for every started hour | The fee rule and its data |
| Does a bike in a car spot pay the car rate? | No, the vehicle's type sets the rate | The fee reads the vehicle, not the spot |
| How many levels and gates? | Several levels; one entry and one exit for now | No locking yet |
| Do we collect the payment? | No: leaving returns the amount due, and a payment service collects it | No payment classes |

In scope:

- Park a vehicle in the smallest free spot that fits, on any level, and issue a ticket. Tell the driver when nothing fits.
- Leave with a ticket: work out the fee, free the spot, and refuse a ticket that has already left.

Out of scope: payment processing, reservations, display boards, lost tickets and saving anything to a database. Several gates at once, EV charging and other pricing schemes are the follow-ups at the end, so the design should leave room for them without building them now.

> [!INTERVIEW]
> Write the in-scope list where the interviewer can see it. When time runs short later, it is your agreed definition of done.

## The model

Now pull the nouns and verbs out of the requirements. The nouns are lot, level, spot, size, vehicle, vehicle type, ticket and fee; the verbs are park, fit, leave and charge. Every noun becomes a type, but not every type should be a class, and choosing the right kind of type is most of the modeling:

- **Things whose state changes are classes.** A `Spot` is free, then taken, then free again, and it guards two rules: one vehicle at a time, and only a vehicle that fits. A `Level` holds its spots, and the `ParkingLot` holds the levels and the tickets still open.
- **A fixed list of values is an enum** ([lesson 30](/learn/oop-java/30-enums)). `Size` is small, medium or large. `VehicleType` is bike, car or truck, and each constant carries its size, so "a car needs a medium spot" is written once, in the enum.
- **A fact that never changes is a record** ([lesson 29](/learn/oop-java/29-records)). A `Vehicle` is a plate and a type. A `Ticket` says who parked, where and when, and nothing should rewrite that afterwards.
- **A rule that varies is an interface.** The price is what every lot does differently, so `FeeStrategy` declares `fee(ticket, exit)`, and `HourlyFee` is one rule behind it.

Why not `Car extends Vehicle`, the answer many candidates draw first? A subclass earns its place when it behaves differently. Bikes, cars and trucks differ in one piece of data, their size, and an enum holds that in a line per type. The verbs then go to the type that owns the data they need: "fits" becomes `Size.holds`, `park` and `free` go on `Spot`, and the search across levels goes on `ParkingLot`, the only object that can see every level.

Step through the class diagram as it grows:

```class-diagram
{
  "title": "Parking lot: places, facts and one rule that varies",
  "types": [
    { "name": "Gate", "at": [1, 0], "members": ["- lot : ParkingLot", "+ enter(Vehicle, String) : void", "+ exit(int, String) : void"] },
    { "name": "FeeStrategy", "kind": "interface", "at": [0, 1], "members": ["+ fee(Ticket, LocalDateTime) : long"] },
    { "name": "ParkingLot", "at": [1, 1], "members": ["- levels : List<Level>", "- fees : FeeStrategy", "- open : Map<Integer, Ticket>", "+ park(Vehicle, LocalDateTime)", "+ leave(int, LocalDateTime) : long", "- findSpot(Size) : Optional<Spot>"] },
    { "name": "Level", "at": [2, 1], "members": ["- spots : List<Spot>", "+ static of(int, String) : Level", "+ freeSpot(Size) : Optional<Spot>"] },
    { "name": "HourlyFee", "at": [0, 2], "members": ["- ratePerHour : Map<VehicleType, Long>", "+ fee(Ticket, LocalDateTime) : long"] },
    { "name": "Ticket", "kind": "record", "at": [1, 2], "members": ["- id : int", "- vehicle : Vehicle", "- spot : Spot", "- entry : LocalDateTime"] },
    { "name": "Spot", "at": [2, 2], "members": ["- id : String", "- size : Size", "- vehicle : Vehicle", "+ isFree() : boolean", "+ park(Vehicle) : void", "+ free() : void"] },
    { "name": "VehicleType", "kind": "enum", "at": [0, 3], "members": ["BIKE, CAR, TRUCK", "- size : Size", "+ size() : Size"] },
    { "name": "Vehicle", "kind": "record", "at": [1, 3], "members": ["- plate : String", "- type : VehicleType"] }
  ],
  "relations": [
    { "from": "Gate", "to": "ParkingLot", "type": "association", "label": "lot" },
    { "from": "ParkingLot", "to": "FeeStrategy", "type": "association", "label": "fees" },
    { "from": "HourlyFee", "to": "FeeStrategy", "type": "implements" },
    { "from": "ParkingLot", "to": "Level", "type": "composition", "ends": ["1", "1..*"] },
    { "from": "Level", "to": "Spot", "type": "composition", "ends": ["1", "1..*"] },
    { "from": "ParkingLot", "to": "Ticket", "type": "association", "label": "open", "ends": ["1", "*"] },
    { "from": "Ticket", "to": "Spot", "type": "association", "label": "spot" },
    { "from": "Ticket", "to": "Vehicle", "type": "association", "label": "vehicle" },
    { "from": "Spot", "to": "Vehicle", "type": "association", "label": "vehicle", "ends": ["0..1", "0..1"] },
    { "from": "Vehicle", "to": "VehicleType", "type": "association", "label": "type" },
    { "from": "HourlyFee", "to": "VehicleType", "type": "dependency", "label": "rate per type" }
  ],
  "steps": [
    {
      "show": ["ParkingLot", "Level", "Spot"],
      "caption": "Places first. A lot owns its levels and a level owns its spots: filled diamonds, because a spot never exists outside its level."
    },
    {
      "show": ["ParkingLot", "Level", "Spot", "Vehicle", "VehicleType"],
      "focus": ["Spot->Vehicle", "VehicleType"],
      "caption": "A spot holds at most one vehicle. VehicleType is an enum whose constants carry their size, so bike, car and truck need no subclasses."
    },
    {
      "show": ["ParkingLot", "Level", "Spot", "Vehicle", "VehicleType", "Ticket"],
      "focus": ["Ticket", "ParkingLot->Ticket"],
      "caption": "Parking produces a Ticket: which vehicle, which spot, and when. The lot keeps the open ones, so a ticket can leave only once."
    },
    {
      "show": ["ParkingLot", "Level", "Spot", "Vehicle", "VehicleType", "Ticket", "FeeStrategy", "HourlyFee"],
      "focus": ["FeeStrategy", "ParkingLot->FeeStrategy", "HourlyFee->FeeStrategy"],
      "caption": "The price is the rule most likely to change, so the lot holds a FeeStrategy and never names HourlyFee."
    },
    {
      "show": ["Gate", "ParkingLot", "Level", "Spot", "Vehicle", "VehicleType", "Ticket", "FeeStrategy", "HourlyFee"],
      "focus": ["Gate", "Gate->ParkingLot"],
      "caption": "The Gate is the client. It passes in vehicles and times, and prints whatever the lot answers."
    }
  ]
}
```

Notice what the diagram doesn't have: a class per vehicle type, or a "manager" class that knows everything. Each box is small enough to describe in one sentence, which is the quickest test of a model you can run in an interview.

## The key flow

The flow that matters is one car's visit: it parks, then leaves and pays. Step through the calls, and watch the order in which the lot does things:

```sequence-view
{
  "title": "One car parks at 09:00 and leaves at 11:10",
  "participants": [
    { "id": "gate", "label": ":Gate" },
    { "id": "lot", "label": ":ParkingLot" },
    { "id": "level", "label": ":Level" },
    { "id": "spot", "label": ":Spot" },
    { "id": "fees", "label": ":HourlyFee" }
  ],
  "steps": [
    { "messages": [{ "from": "gate", "to": "lot", "label": "park(car, 09:00)" }], "caption": "The gate hands over the car and the time. Where the car goes is the lot's decision, not the gate's." },
    {
      "messages": [
        { "from": "lot", "to": "level", "label": "freeSpot(MEDIUM)" },
        { "from": "level", "to": "lot", "label": "spot 1-2", "return": true }
      ],
      "caption": "findSpot skips SMALL, which a car can't use, then asks each level for a free MEDIUM spot. Level 1 has 1-2."
    },
    { "messages": [{ "from": "lot", "to": "spot", "label": "park(car)" }], "caption": "The spot checks that it is free and that the car fits, then takes the car." },
    {
      "messages": [
        { "from": "lot", "to": "lot", "label": "new Ticket(1, car, 1-2)" },
        { "from": "lot", "to": "gate", "label": "ticket 1", "return": true }
      ],
      "caption": "Now the lot issues ticket 1, keeps it in its map of open tickets, and hands it back."
    },
    { "messages": [{ "from": "gate", "to": "lot", "label": "leave(1, 11:10)" }], "caption": "At 11:10 the driver hands back ticket 1, and the lot finds it among the open tickets." },
    {
      "messages": [
        { "from": "lot", "to": "fees", "label": "fee(ticket, 11:10)" },
        { "from": "fees", "to": "lot", "label": "12000", "return": true }
      ],
      "caption": "The lot asks its fee strategy for the price. 130 minutes starts three hours, at 4,000 paise each."
    },
    { "messages": [{ "from": "lot", "to": "spot", "label": "free()" }], "caption": "Only now does the lot remove ticket 1 from the open map and free spot 1-2." },
    { "messages": [{ "from": "lot", "to": "gate", "label": "12000", "return": true }], "caption": "The gate shows Rs 120.00. A second leave(1) finds no open ticket and is refused." }
  ]
}
```

Two of those orderings are deliberate, and both keep the lot consistent when something fails halfway. The spot is taken before the ticket exists, so a ticket always names a spot that really holds its vehicle. And the fee is worked out before the ticket closes, so if the fee rule throws, the ticket is still open and the spot still taken, and the driver can simply try again.

## The code

Here is the whole solution, one file per type. The tabs start with the small types and end with `ParkingLot` and the `Gate` that drives a scripted morning, so each file only uses types you have already seen. Spend the most time in `ParkingLot.java`:

```java title="Size.java"
public enum Size {
    SMALL, MEDIUM, LARGE; // smallest first, so compareTo orders by size

    public boolean holds(Size other) {
        return compareTo(other) >= 0;
    }
}
```

```java title="VehicleType.java"
public enum VehicleType {
    BIKE(Size.SMALL),
    CAR(Size.MEDIUM),
    TRUCK(Size.LARGE);

    private final Size size;

    VehicleType(Size size) {
        this.size = size;
    }

    public Size size() {
        return size;
    }
}
```

```java title="Vehicle.java"
public record Vehicle(String plate, VehicleType type) {
    @Override
    public String toString() {
        return type + " " + plate;
    }
}
```

```java title="Spot.java"
public class Spot {
    private final String id;
    private final Size size;
    private Vehicle vehicle; // null while the spot is free

    public Spot(String id, Size size) {
        this.id = id;
        this.size = size;
    }

    public String id() {
        return id;
    }

    public Size size() {
        return size;
    }

    public boolean isFree() {
        return vehicle == null;
    }

    public void park(Vehicle vehicle) {
        if (!isFree()) {
            throw new IllegalStateException(id + " is taken");
        }
        if (!size.holds(vehicle.type().size())) {
            throw new IllegalArgumentException(vehicle + " does not fit " + id);
        }
        this.vehicle = vehicle;
    }

    public void free() {
        vehicle = null;
    }
}
```

```java title="Level.java"
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class Level {
    private final List<Spot> spots;

    private Level(List<Spot> spots) {
        this.spots = List.copyOf(spots);
    }

    // Level.of(2, "ML") builds spot 2-1 (MEDIUM) and spot 2-2 (LARGE).
    public static Level of(int number, String layout) {
        List<Spot> spots = new ArrayList<>();
        for (int i = 0; i < layout.length(); i++) {
            String id = number + "-" + (i + 1);
            Spot spot = switch (layout.charAt(i)) {
                case 'S' -> new Spot(id, Size.SMALL);
                case 'M' -> new Spot(id, Size.MEDIUM);
                case 'L' -> new Spot(id, Size.LARGE);
                default -> throw new IllegalArgumentException(
                        "unknown spot letter in " + layout);
            };
            spots.add(spot);
        }
        return new Level(spots);
    }

    public Optional<Spot> freeSpot(Size size) {
        for (Spot spot : spots) {
            if (spot.size() == size && spot.isFree()) {
                return Optional.of(spot);
            }
        }
        return Optional.empty();
    }
}
```

```java title="Ticket.java"
import java.time.LocalDateTime;

public record Ticket(int id, Vehicle vehicle, Spot spot, LocalDateTime entry) {}
```

```java title="FeeStrategy.java"
import java.time.LocalDateTime;

public interface FeeStrategy {
    long fee(Ticket ticket, LocalDateTime exit); // in paise
}
```

```java title="HourlyFee.java"
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.Map;

public class HourlyFee implements FeeStrategy {
    private final Map<VehicleType, Long> ratePerHour; // paise

    public HourlyFee(Map<VehicleType, Long> ratePerHour) {
        if (ratePerHour.size() != VehicleType.values().length) {
            throw new IllegalArgumentException("every vehicle type needs a rate");
        }
        this.ratePerHour = new EnumMap<>(ratePerHour);
    }

    public long fee(Ticket ticket, LocalDateTime exit) {
        long minutes = Duration.between(ticket.entry(), exit).toMinutes();
        long hours = Math.max(1, (minutes + 59) / 60); // every started hour
        return hours * ratePerHour.get(ticket.vehicle().type());
    }
}
```

```java title="ParkingLot.java"
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class ParkingLot {
    private final List<Level> levels;
    private final FeeStrategy fees;
    private final Map<Integer, Ticket> open = new HashMap<>();
    private int nextId = 1;

    public ParkingLot(List<Level> levels, FeeStrategy fees) {
        this.levels = List.copyOf(levels);
        this.fees = fees;
    }

    public Optional<Ticket> park(Vehicle vehicle, LocalDateTime at) {
        Optional<Spot> spot = findSpot(vehicle.type().size());
        if (spot.isEmpty()) {
            return Optional.empty();
        }
        spot.get().park(vehicle);
        Ticket ticket = new Ticket(nextId++, vehicle, spot.get(), at);
        open.put(ticket.id(), ticket);
        return Optional.of(ticket);
    }

    public long leave(int ticketId, LocalDateTime at) {
        Ticket ticket = open.get(ticketId);
        if (ticket == null) {
            throw new IllegalArgumentException("no open ticket " + ticketId);
        }
        long fee = fees.fee(ticket, at);
        open.remove(ticketId);
        ticket.spot().free();
        return fee;
    }

    // The smallest size that fits, on any level, before a bigger size.
    private Optional<Spot> findSpot(Size needed) {
        for (Size size : Size.values()) {
            if (!size.holds(needed)) {
                continue;
            }
            for (Level level : levels) {
                Optional<Spot> spot = level.freeSpot(size);
                if (spot.isPresent()) {
                    return spot;
                }
            }
        }
        return Optional.empty();
    }
}
```

```java title="Gate.java"
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

public class Gate {
    private static final LocalDate TODAY = LocalDate.of(2026, 10, 23);

    private final ParkingLot lot;

    public Gate(ParkingLot lot) {
        this.lot = lot;
    }

    public void enter(Vehicle vehicle, String time) {
        LocalDateTime at = TODAY.atTime(LocalTime.parse(time));
        lot.park(vehicle, at).ifPresentOrElse(
                t -> System.out.println(time + " ticket " + t.id() + ": "
                        + vehicle + " at spot " + t.spot().id()),
                () -> System.out.println(time + " no spot for " + vehicle));
    }

    public void exit(int ticketId, String time) {
        LocalDateTime at = TODAY.atTime(LocalTime.parse(time));
        try {
            long paise = lot.leave(ticketId, at);
            System.out.printf("%s ticket %d pays Rs %d.%02d%n",
                    time, ticketId, paise / 100, paise % 100);
        } catch (IllegalArgumentException e) {
            System.out.println(time + " refused: " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        FeeStrategy hourly = new HourlyFee(Map.of(
                VehicleType.BIKE, 2_000L,
                VehicleType.CAR, 4_000L,
                VehicleType.TRUCK, 10_000L));
        Gate gate = new Gate(new ParkingLot(
                List.of(Level.of(1, "SM"), Level.of(2, "ML")), hourly));

        Vehicle late = new Vehicle("KA-05-5555", VehicleType.CAR);
        gate.enter(new Vehicle("KA-01-1111", VehicleType.CAR), "09:00");
        gate.enter(new Vehicle("KA-02-2222", VehicleType.BIKE), "09:05");
        gate.enter(new Vehicle("KA-03-3333", VehicleType.BIKE), "09:10");
        gate.enter(new Vehicle("KA-04-4444", VehicleType.TRUCK), "09:15");
        gate.enter(late, "09:20");
        gate.exit(3, "09:50");
        gate.exit(1, "11:10");
        gate.enter(late, "11:15");
        gate.exit(1, "11:20");
    }
}
```

```text title="Output"
09:00 ticket 1: CAR KA-01-1111 at spot 1-2
09:05 ticket 2: BIKE KA-02-2222 at spot 1-1
09:10 ticket 3: BIKE KA-03-3333 at spot 2-1
09:15 ticket 4: TRUCK KA-04-4444 at spot 2-2
09:20 no spot for CAR KA-05-5555
09:50 ticket 3 pays Rs 20.00
11:10 ticket 1 pays Rs 120.00
11:15 ticket 5: CAR KA-05-5555 at spot 1-2
11:20 refused: no open ticket 1
```

The lot has two levels: level 1 is a small and a medium spot, level 2 a medium and a large one. Trace a few output lines back to the code:

- **09:10**: the second bike found no small spot free, so `findSpot` moved up to `MEDIUM` and took 2-1. Its outer loop is the size and its inner loop the level, so every level is tried for the smallest size before a bigger one is used. That keeps big spots for big vehicles: a bike never takes a car spot on level 1 while a bike spot sits empty on level 2.
- **09:20**: no spot fits the car, and `park` returns an empty `Optional`, Java's box for "a value or nothing", instead of throwing. A full lot is a normal answer, not a bug, and the return type makes the gate deal with it: there is no ticket to read until it opens the box, and `ifPresentOrElse` runs one lambda for a ticket and the other for an empty box.
- **09:50 and 11:10**: the bike in a car spot paid the bike rate, Rs 20, since `HourlyFee` looks up the vehicle's type, not the spot's size. The car stayed 130 minutes, and `(130 + 59) / 60` is 3 started hours.
- **11:20**: ticket 1 already left, so it is not in `open`, and `leave` refuses it before changing anything.

Two smaller choices are worth a sentence each in the interview. `HourlyFee` checks in its constructor that every vehicle type has a rate, so a missing truck rate fails when the lot starts, not when the first truck leaves, and it keeps its own copy of the rates, so nobody outside can change a price later. And nothing in the lot reads the clock: the time is passed in, so the output is the same on every run, and a test can park a car at 09:00 and leave at 11:10 without waiting two hours.

> [!NOTE]
> Money is a `long` count of paise everywhere, and it turns into rupees only when the gate prints it. A `double` can't even hold 0.10 exactly, as the second card in Common mistakes shows.

## Why the design holds up

Each pattern here answers a pressure the requirements named; none was added for its own sake ([lesson 44](/learn/oop-java/44-thinking-in-patterns)).

| Pressure | Answer | Idea |
| --- | --- | --- |
| Prices differ from lot to lot and change over time | `ParkingLot` holds a `FeeStrategy` and never names `HourlyFee` | Strategy ([lesson 54](/learn/oop-java/54-strategy)) |
| The layout comes from configuration, and new kinds of spot will appear | `Level.of(1, "SM")` is the one place that turns letters into numbered `Spot` objects | A simple factory ([lesson 46](/learn/oop-java/46-factory-method)) |
| A rule must hold whoever calls | `Spot.park` checks free and fits itself; the lot's search is a convenience, not the guard | Encapsulation ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)) |
| Vehicle types differ only in data | `VehicleType` is an enum that carries a size | An enum, not a hierarchy |

And the trade-offs you accepted, which are worth saying before the interviewer asks:

- **Allocation is a private method, not a strategy.** Only one rule was asked for. When a second one arrives, such as "nearest the lift", `findSpot` moves behind an interface, and that change stays inside `ParkingLot`.
- **`ParkingLot` is not a Singleton.** Many answers make it one because "there is only one lot". Here the gate receives its lot through its constructor, so each test builds a fresh lot, and a company with two lots builds two. A singleton would make both hard ([lesson 45](/learn/oop-java/45-singleton)).
- **Open tickets live in memory.** A restart loses them. A real system keeps them in a database behind the same `park` and `leave` methods, which is why nothing outside `ParkingLot` touches the map.
- **It is not thread-safe.** With one gate, that is fine. The first follow-up changes it.

## What the interviewer asks next

### "There are four entry gates. What breaks?"

Each gate runs on its own thread, and all four call `park` on the same lot. `park` reads shared state (which spots are free) and then writes it, and nothing stops two gates from running between each other's read and write. Step through two gates and one free car spot:

```thread-timeline
{
  "title": "Two gates park two cars in one free spot",
  "threads": ["Gate 1", "Gate 2"],
  "shared": "spot 1-2",
  "steps": [
    { "thread": 0, "action": "findSpot(MEDIUM)", "note": "1-2", "shared": "free", "caption": "Gate 1 searches for a car spot. Spot 1-2 is the only free one." },
    { "thread": 1, "action": "findSpot(MEDIUM)", "note": "1-2 as well", "mark": "bad", "caption": "Gate 1 hasn't parked yet, so gate 2's search finds the same spot." },
    { "thread": 0, "action": "spot.park(carA): isFree()", "note": "true", "caption": "Inside Spot.park, gate 1's guard passes: the spot is still free." },
    { "thread": 1, "action": "spot.park(carB): isFree()", "note": "still true", "mark": "bad", "caption": "Gate 2's guard runs before gate 1 writes anything, so it passes too. A check followed by a write is two steps, not one." },
    { "thread": 0, "action": "this.vehicle = carA", "shared": "car A", "caption": "Gate 1 parks car A." },
    { "thread": 1, "action": "this.vehicle = carB", "note": "overwrites car A", "shared": "car B", "mark": "bad", "caption": "Gate 2 writes car B over car A. The spot no longer knows car A is there." },
    { "thread": 0, "action": "new Ticket(1, carA, 1-2)", "caption": "Gate 1 prints a ticket for 1-2." },
    { "thread": 1, "action": "new Ticket(2, carB, 1-2)", "note": "two tickets, one spot", "mark": "bad", "caption": "Two drivers hold tickets for one spot. When car A leaves, free() empties 1-2 while car B is still parked in it." }
  ]
}
```

`nextId++` has the same problem, since it reads, adds and writes in three steps, so two gates can print the same ticket number. And `HashMap` can be corrupted by two threads writing at once.

The fix that suits a parking lot is one lock around each whole operation, so the search, the claim and the ticket happen as one step:

```java
public synchronized Optional<Ticket> park(Vehicle vehicle, LocalDateTime at) {
    // body unchanged
}

public synchronized long leave(int ticketId, LocalDateTime at) {
    // body unchanged
}
```

`synchronized` makes a thread wait at the door while another thread is inside any synchronized method of the same lot object. Gate 2 waits a few microseconds while gate 1 parks, then searches and finds 1-2 taken. Cars arrive seconds apart, so nobody ever notices the wait.

Locking only `Spot.park` would not be enough. Gate 2 would still pick 1-2 in its search and then fail on it, turning a driver away while 2-1 sits empty, so the search and the claim must be one step. If the interviewer asks for more throughput, each spot can claim itself with `compareAndSet` on an `AtomicReference`, which stores the vehicle only if the spot is still empty, as one indivisible step; a gate that loses simply searches again. A `ConcurrentHashMap` then holds the tickets and an `AtomicInteger` hands out ids. If the gates run on separate servers, the database makes the claim instead. Both mean more moving parts than one lot needs.

### "Some spots have EV chargers."

An EV spot is a medium spot with a charger. That changes who may park there and what the visit costs, but not how a spot behaves, so it is a field, not a subclass:

- `Spot` gets a `boolean charger`, and `park` refuses a vehicle that isn't electric at a charger, the same way it refuses one that doesn't fit.
- `Vehicle` gets a `boolean electric`, and the layout gets a new letter, one new case in the one place spots are made: `case 'E' -> new Spot(id, Size.MEDIUM, true);`.
- `findSpot` tries charger spots first for electric vehicles and skips them for everyone else.

Charging is billed on top of whatever parking costs, hourly or not, so it wraps the existing rule instead of editing it. That is Decorator ([lesson 50](/learn/oop-java/50-decorator)):

```java
public class ChargingFee implements FeeStrategy {
    private final FeeStrategy parking;
    private final long charge; // paise per session

    public ChargingFee(FeeStrategy parking, long charge) {
        this.parking = parking;
        this.charge = charge;
    }

    public long fee(Ticket ticket, LocalDateTime exit) {
        long fee = parking.fee(ticket, exit);
        return ticket.spot().charger() ? fee + charge : fee;
    }
}
```

The lot is built with `new ChargingFee(hourly, 15_000)`, and `ParkingLot`, `Ticket`, `HourlyFee` and `Gate` don't change. Here passing the whole `Ticket` to `fee` pays off: the rule can see the spot.

### "This lot charges by the hour, the mall next door a flat fee."

That is exactly the change `FeeStrategy` was built for. A flat fee is one new class, and the mall's lot is built with it:

```java
public class FlatFee implements FeeStrategy {
    private final long paise;

    public FlatFee(long paise) {
        this.paise = paise;
    }

    public long fee(Ticket ticket, LocalDateTime exit) {
        return paise;
    }
}
```

Nothing else changes. If each lot reads its scheme from a configuration file, a simple factory turns the word `"flat"` into a `FlatFee`, the same job `Level.of` does for spots. A mixed rule, such as flat at weekends and hourly on weekdays, is one more strategy that checks `ticket.entry()` and hands the ticket to one of the other two.

## Common mistakes

Both of these are bugs in the fee, the one number every driver checks.

```predict-output
{
  "title": "Counting the hours",
  "code": [
    "long minutes = 130; // 09:00 to 11:10",
    "long ratePerHour = 4_000; // paise",
    "long hours = minutes / 60;",
    "System.out.println(hours * ratePerHour);"
  ],
  "options": ["12000", "8000", "8666"],
  "answer": 1,
  "output": ["8000"],
  "why": "Integer division drops the remainder: 130 / 60 is 2, so the last 10 minutes are free. (minutes + 59) / 60 rounds up to every started hour."
}
```

```predict-output
{
  "title": "Money in a double",
  "code": [
    "double rupees = 0;",
    "for (int i = 0; i < 3; i++) {",
    "    rupees += 0.10;",
    "}",
    "System.out.println(rupees);",
    "System.out.println(rupees == 0.30);"
  ],
  "options": ["0.3, then true", "0.30000000000000004, then false", "0.30, then true"],
  "answer": 1,
  "output": ["0.30000000000000004", "false"],
  "why": "0.10 has no exact binary double, so every addition rounds a little and the errors add up. Paise in a long are exact: 10 + 10 + 10 is always 30."
}
```

## Key takeaways

- Clarify before you model: whether a bike may take a car spot, and whether it then pays the car rate, each decide a piece of code.
- Choose the kind of type per noun: a class for something whose state changes, an enum for a fixed list, a record for a fact, and an interface for the rule that varies.
- Keep each rule next to the data it protects: a `Spot` refuses a second vehicle, or one that doesn't fit, whoever calls it.
- The fee is a Strategy, so a new pricing scheme is a new class and `ParkingLot` is never edited; a simple factory builds spots from a layout in one place.
- Several gates turn search-and-claim into a race. One lock around each whole lot operation fixes it; locking only the spot does not.
- Hold money as `long` paise, and round time up to every started hour.

## Test your knowledge

```lesson-check
{
  "id": "oop-62-enum-not-subclass",
  "label": "Quick check",
  "question": "Why are bike, car and truck constants of a VehicleType enum rather than subclasses of Vehicle?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "So that each vehicle class can compute its own fee", "feedback": "No. Prices change per lot, so they belong in a FeeStrategy, not in the vehicles." },
    { "id": "b", "text": "They differ only in data, their size, not in behaviour", "feedback": "Correct. A subclass earns its place by behaving differently; a size is one field on an enum constant." },
    { "id": "c", "text": "Because enums use less memory than objects", "feedback": "No. Enum constants are objects too. The reason is that the types differ only in data." }
  ]
}
```

```lesson-check
{
  "id": "oop-62-lock-scope",
  "label": "Quick check",
  "question": "Four gates call park at once. Why isn't making Spot.park synchronized enough?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Two gates can still pick the same spot in their search, and one then fails while another spot is free", "feedback": "Correct. The search and the claim must be one step, so the lock goes around the whole park method." },
    { "id": "b", "text": "synchronized only works on static methods", "feedback": "No. On an instance method it locks that object, which is exactly what the lot uses." },
    { "id": "c", "text": "It is enough: once the spot is locked, nothing else can go wrong", "feedback": "No. The search still races, and nextId++ and the HashMap of open tickets are shared too." }
  ]
}
```

```lesson-check
{
  "id": "oop-62-flat-fee",
  "label": "Quick check",
  "question": "The mall's lot wants a flat fee instead of hourly pricing. What changes?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "A new branch in ParkingLot.leave that checks which kind of lot it is", "feedback": "No. That reopens tested code for every new scheme, which is what the interface avoids." },
    { "id": "b", "text": "A flat-fee field on each VehicleType constant", "feedback": "No. Prices differ per lot, so they can't live on the vehicle types every lot shares." },
    { "id": "c", "text": "One new FlatFee class, and the mall's lot is built with it", "feedback": "Correct. ParkingLot only knows FeeStrategy, so a new scheme is a new class and nothing is edited." }
  ]
}
```
