---
title: "BookMyShow"
description: "A cinema booking system solved in full: seats held for ten minutes, a lock per show so no seat sells twice, payment outside the lock, and how the design takes rollbacks and notifications."
section: "LLD Interviews"
order: 69
---

Friday, 8 PM: bookings open for the first show of a film everyone has waited for. Thousands of people open the seat map at once, and two of them, Asha and Ravi, tap seat A2 in the same millisecond. Each tap is a request, each request runs on its own thread on the same server, and both threads look at A2 before either has claimed it. Who gets the seat? And what happens to A2 if Asha picks it and then walks away without paying?

This is the guide's last case study, and it runs the same five steps as [lesson 61](/learn/oop-java/61-the-lld-interview): requirements, model, key flow, code, follow-ups. The new pressure is concurrency: shared state that many threads change at once. The [parking lot](/learn/oop-java/62-lld-parking-lot) met it as a follow-up, when four gates raced for one spot. Here it is the heart of the problem, so the design starts from it.

> [!IDEA]
> Check a seat and claim it in one step under the show's lock, keep that step short, and make every claim a hold with a deadline.

## Requirements

Spend the first five minutes on questions. Each answer below decides a piece of code, and when the interviewer leaves one to you, say what you will assume.

| Ask | Assume | What it decides |
| --- | --- | --- |
| Can a user book several seats at once? | Yes, and they come together or not at all | A hold covers a list of seats, checked as one |
| How long are seats kept while the user pays? | 10 minutes, then they go back on sale | A hold with a deadline, and a clock |
| Do two people ever want one seat at once? | All the time, on opening nights | A lock, the core of the design |
| How is the price set? | One price per seat for each show, in paise | A `long` on the show |
| Do we take the payment? | No, a payment gateway charges the card; it is slow and can say no | An interface, called outside the lock |
| One server or many? | One for now | Java's own lock is enough |

In scope:

- Hold one or more seats of a show for a user, all or nothing, for 10 minutes.
- Check out a hold: charge the user and turn the hold into a booking, unless the hold has run out.
- Never sell a seat twice, however many users tap it at once.

Out of scope: searching for films and cities, accounts, seat categories and offers, cancelling a booking, and storage. Undoing a failed payment and sending notifications are the follow-ups at the end.

> [!INTERVIEW]
> Name the race while you clarify: "two users can pick the same seat at the same moment, so claiming a seat needs a lock." Interviewers ask this question to hear that sentence, and it counts for more before they prompt you.

## The model

The nouns are movie, theatre, screen, seat, show, user, hold, booking and payment; the verbs are hold, pay, confirm and expire. Most of the modeling is deciding which of those can change:

- **The catalog never changes during a sale, so its types are records** ([lesson 29](/learn/oop-java/29-records)). A `Theatre` has screens, a `Screen` has seats, a `Seat` is an id such as A1, and a `Movie` is a title and a length.
- **A `Show` is one movie on one screen at one time, and it owns the seat state**: which seats are held, and which are sold. This is the decision interviewers watch for. Seat A1 exists once in Audi 2, but it can be sold for the 18:00 show and free for 21:00, so its status belongs to the pair of show and seat, not to the seat. It is the same split as `Book` and `Copy` in lesson 61.
- **A hold is a noun too.** "Asha has A1 and A2 until 17:10" has data of its own, so `SeatHold` is a record, the way a borrowing became a `Loan` in lesson 61.
- **A booking and a payment are facts.** Nobody edits them once they exist, so both are records.
- **The outside world goes behind interfaces.** The bank is a `PaymentGateway`. The time comes from `InstantSource`, the JDK's interface for "what time is it now?", whose one method to implement is `instant()`. Both are passed in, so a test can use a fake bank and a clock it moves by hand.
- **`BookingService` runs the flow**: hold, then check out. The user is just a name, since accounts are out of scope.

Step through the class diagram as it grows:

```class-diagram
{
  "title": "BookMyShow: a fixed catalog, one class that changes, and the flow",
  "types": [
    { "name": "Theatre", "kind": "record", "at": [0, 0], "members": ["- name : String", "- city : String", "- screens : List<Screen>"] },
    { "name": "Screen", "kind": "record", "at": [1, 0], "members": ["- name : String", "- seats : List<Seat>", "+ static of(String, int, int) : Screen", "+ find(String...) : List<Seat>"] },
    { "name": "Seat", "kind": "record", "at": [2, 0], "members": ["- id : String"] },
    { "name": "Movie", "kind": "record", "at": [0, 1], "members": ["- title : String", "- minutes : int"] },
    { "name": "Show", "at": [1, 1], "members": ["- start : LocalDateTime", "- price : long", "- held : Map<Seat, SeatHold>", "- soldTo : Map<Seat, String>", "+ place(SeatHold, Instant) : void", "+ checkLive(SeatHold, Instant) : void", "+ confirm(SeatHold, Instant) : void"] },
    { "name": "SeatHold", "kind": "record", "at": [2, 1], "members": ["- user : String", "- seats : List<Seat>", "- until : Instant", "+ expiredAt(Instant) : boolean", "+ amount() : long"] },
    { "name": "PaymentGateway", "kind": "interface", "at": [0, 2], "members": ["+ charge(String, long) : Payment"] },
    { "name": "BookingService", "at": [1, 2], "members": ["- clock : InstantSource", "- gateway : PaymentGateway", "+ hold(show, user, seatIds) : SeatHold", "+ checkout(SeatHold) : Booking"] },
    { "name": "Booking", "kind": "record", "at": [2, 2], "members": ["- user : String", "- show : Show", "- seats : List<Seat>", "- payment : Payment"] }
  ],
  "relations": [
    { "from": "Theatre", "to": "Screen", "type": "composition", "ends": ["1", "1..*"] },
    { "from": "Screen", "to": "Seat", "type": "composition", "ends": ["1", "1..*"] },
    { "from": "Show", "to": "Movie", "type": "association", "label": "movie" },
    { "from": "Show", "to": "Screen", "type": "association", "label": "screen" },
    { "from": "Show", "to": "SeatHold", "type": "association", "label": "held", "ends": ["1", "*"] },
    { "from": "SeatHold", "to": "Show", "type": "association", "label": "show" },
    { "from": "SeatHold", "to": "Seat", "type": "association", "label": "seats", "ends": ["*", "1..*"] },
    { "from": "BookingService", "to": "Show", "type": "dependency", "label": "holds, confirms" },
    { "from": "BookingService", "to": "PaymentGateway", "type": "association", "label": "gateway" },
    { "from": "BookingService", "to": "Booking", "type": "dependency", "label": "creates" }
  ],
  "steps": [
    {
      "show": ["Theatre", "Screen", "Seat", "Movie"],
      "caption": "The catalog first: a theatre owns screens, a screen owns seats. None of it changes during a sale, so all four are records."
    },
    {
      "show": ["Theatre", "Screen", "Seat", "Movie", "Show"],
      "focus": ["Show", "Show->Movie", "Show->Screen"],
      "caption": "A Show is one movie on one screen at one time. It owns the seat state: A1 sold at 18:00 is free at 21:00."
    },
    {
      "show": ["Theatre", "Screen", "Seat", "Movie", "Show", "SeatHold"],
      "focus": ["SeatHold", "Show->SeatHold", "SeatHold->Show", "SeatHold->Seat"],
      "caption": "A hold keeps seats for one user until a deadline. The show maps each held seat to its hold, and the hold knows its show."
    },
    {
      "show": ["Theatre", "Screen", "Seat", "Movie", "Show", "SeatHold", "Booking"],
      "focus": ["Booking"],
      "caption": "Paying turns a hold into a Booking: a record of who sits where and what they paid, which never changes."
    },
    {
      "show": ["Theatre", "Screen", "Seat", "Movie", "Show", "SeatHold", "PaymentGateway", "BookingService", "Booking"],
      "focus": ["BookingService", "BookingService->Show", "BookingService->PaymentGateway", "BookingService->Booking"],
      "caption": "BookingService runs the flow: hold, charge, confirm. It reaches the bank only through PaymentGateway, and reads the time from an injected clock."
    }
  ]
}
```

Count the boxes that can change: one. Everything except `Show` is immutable, and an immutable object can be shared between threads with no lock at all ([lesson 12](/learn/oop-java/12-immutability)). So the one lock in this design has exactly one thing to guard, a show's two maps.

## The key flow

Booking a seat takes two requests, minutes apart: hold the seats, then check out. Step through Asha's booking, and watch which calls happen inside the show's lock and which don't:

```sequence-view
{
  "title": "Asha holds A1 and A2 at 17:00 and pays at 17:03",
  "participants": [
    { "id": "office", "label": ":BoxOffice" },
    { "id": "service", "label": ":BookingService" },
    { "id": "show", "label": ":Show" },
    { "id": "bank", "label": ":PaymentGateway" }
  ],
  "steps": [
    { "messages": [{ "from": "office", "to": "service", "label": "hold(show, Asha, A1, A2)" }], "caption": "Asha taps two seats. The service builds a SeatHold that ends ten minutes from now, at 17:10." },
    {
      "messages": [
        { "from": "service", "to": "show", "label": "place(hold, 17:00)" },
        { "from": "show", "to": "service", "label": "ok", "return": true }
      ],
      "caption": "Inside the show's lock, both seats are checked, then both are held. The lock is held for microseconds."
    },
    { "messages": [{ "from": "service", "to": "office", "label": "hold until 17:10", "return": true }], "caption": "Asha's app starts a ten-minute timer. Nothing is locked while she types her card number." },
    {
      "messages": [
        { "from": "office", "to": "service", "label": "checkout(hold)" },
        { "from": "service", "to": "show", "label": "checkLive(hold, 17:03)" }
      ],
      "caption": "At 17:03 she pays. Locked again, briefly: is the hold unexpired and still hers? This is checked before any money moves."
    },
    {
      "messages": [
        { "from": "service", "to": "bank", "label": "charge(Asha, 50000)" },
        { "from": "bank", "to": "service", "label": "payment", "return": true }
      ],
      "caption": "The slow step, seconds over the network, runs with no lock held, so everyone else keeps booking this show."
    },
    { "messages": [{ "from": "service", "to": "show", "label": "confirm(hold, 17:03)" }], "caption": "Locked once more: check again, because the hold could have run out during the payment, then mark A1 and A2 sold." },
    { "messages": [{ "from": "service", "to": "office", "label": "booking", "return": true }], "caption": "Asha gets her Booking." }
  ]
}
```

The show's lock is taken three times, for microseconds each, and never while the bank works. If `checkout` kept the lock through `charge`, everyone booking the 18:00 show would wait on Asha's bank.

Now the race. `place` checks every seat, then writes, which is two steps. Here is what happens when `place` has no lock and Asha and Ravi both want A2:

```thread-timeline
{
  "title": "Without a lock: two users are promised seat A2",
  "threads": ["Asha's request", "Ravi's request"],
  "shared": "held.get(A2)",
  "steps": [
    { "thread": 0, "action": "isFree(A2)", "note": "true", "shared": "null", "caption": "Asha's thread checks A2. Nobody holds it." },
    { "thread": 1, "action": "isFree(A2)", "note": "true as well", "mark": "bad", "caption": "Before Asha's thread writes anything, Ravi's thread checks the same seat. Both have now decided A2 is free." },
    { "thread": 0, "action": "held.put(A2, ashasHold)", "shared": "Asha's hold", "caption": "Asha's thread writes her hold." },
    { "thread": 1, "action": "held.put(A2, ravisHold)", "note": "replaces Asha's", "shared": "Ravi's hold", "mark": "bad", "caption": "Ravi's thread writes over it. Nothing complains, because put simply replaces the old value." },
    { "thread": 0, "action": "return", "note": "A2 is Asha's", "caption": "Asha's app says A2 is hers and opens the payment page." },
    { "thread": 1, "action": "return", "note": "A2 is Ravi's", "mark": "bad", "caption": "Ravi's app says the same. Two people were promised one seat, and the map now remembers only Ravi." }
  ]
}
```

A check followed by a write, with room for another thread in between, is the check-then-act race from lesson 61. It can be worse than a lost hold, too: a `HashMap` written by two threads at once can corrupt its own internal table.

The fix is the keyword `synchronized` on `place`. Every Java object has a built-in lock. A `synchronized` method takes the lock of the object it was called on, here the `Show`, and any other thread that calls a synchronized method of the same show waits until it is released. Step through the race again with the lock. This time Asha asks for A1 and A2, and Ravi for A2 and A3, as they will in the code below:

```thread-timeline
{
  "title": "With the show's lock: one user holds A2, the other is told at once",
  "threads": ["Asha's request", "Ravi's request"],
  "shared": "held.get(A2)",
  "steps": [
    { "thread": 0, "action": "synchronized place(...)", "note": "takes the lock", "shared": "null", "mark": "ok", "caption": "Asha's thread enters place and takes the show's lock." },
    { "thread": 1, "action": "synchronized place(...)", "note": "lock taken: waits", "mark": "wait", "caption": "Ravi's thread calls place on the same show and blocks until the lock is free." },
    { "thread": 0, "action": "isFree(A1), isFree(A2)", "note": "both true", "caption": "Asha's thread checks every seat before writing anything. No other thread can run between the check and the write now." },
    { "thread": 0, "action": "held.put(seat, hold) for A1, A2", "shared": "Asha's hold", "caption": "Then it holds both seats." },
    { "thread": 0, "action": "return", "note": "releases the lock", "mark": "ok", "caption": "Leaving place releases the lock. Asha's thread was inside for microseconds." },
    { "thread": 1, "action": "isFree(A2)", "note": "false", "mark": "ok", "caption": "Ravi's thread takes the lock and checks. Now it sees Asha's hold." },
    { "thread": 1, "action": "throw: A2 is not available", "note": "A3 untouched", "mark": "ok", "caption": "It throws before writing, so A3 stays free. Ravi is told straight away and picks other seats." }
  ]
}
```

The lock belongs to one `Show` object, so people booking the 21:00 show, or another film, never wait for Asha. That is the lock per item that lesson 61 promised instead of one lock for everything.

## The code

Here is the whole solution, one file per type: the catalog records first, then the hold and the show, the payment types, the clock and the service, and last the `BoxOffice` that prints and the `Main` that runs a scripted evening. Spend the most time in `Show.java` and `BookingService.java`:

```java title="Movie.java"
public record Movie(String title, int minutes) {}
```

```java title="Seat.java"
public record Seat(String id) {
    @Override
    public String toString() {
        return id;
    }
}
```

```java title="Screen.java"
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public record Screen(String name, List<Seat> seats) {
    public Screen {
        seats = List.copyOf(seats);
    }

    // Screen.of("Audi 2", 2, 4) has rows A and B, seats 1 to 4 in each.
    public static Screen of(String name, int rows, int perRow) {
        List<Seat> seats = new ArrayList<>();
        for (char row = 'A'; row < 'A' + rows; row++) {
            for (int n = 1; n <= perRow; n++) {
                seats.add(new Seat("" + row + n));
            }
        }
        return new Screen(name, seats);
    }

    public List<Seat> find(String... ids) {
        List<Seat> found = Arrays.stream(ids).distinct().map(Seat::new).toList();
        if (!seats.containsAll(found)) { // records are equal by value
            throw new IllegalArgumentException("unknown seat in " + found);
        }
        return found;
    }
}
```

```java title="Theatre.java"
import java.util.List;

public record Theatre(String name, String city, List<Screen> screens) {
    public Theatre {
        screens = List.copyOf(screens);
    }
}
```

```java title="SeatHold.java"
import java.time.Instant;
import java.util.List;

public record SeatHold(String user, Show show, List<Seat> seats, Instant until) {
    public SeatHold {
        seats = List.copyOf(seats);
    }

    public boolean expiredAt(Instant now) {
        return !now.isBefore(until);
    }

    public long amount() {
        return seats.size() * show.price();
    }
}
```

```java title="Show.java"
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

public class Show {
    private final Movie movie;
    private final Screen screen;
    private final LocalDateTime start;
    private final long price; // paise per seat
    private final Map<Seat, SeatHold> held = new HashMap<>();
    private final Map<Seat, String> soldTo = new HashMap<>();

    public Show(Movie movie, Screen screen, LocalDateTime start, long price) {
        this.movie = movie;
        this.screen = screen;
        this.start = start;
        this.price = price;
    }

    public Screen screen() { return screen; }

    public long price() { return price; }

    // All or nothing: check every seat first, and only then hold them all.
    public synchronized void place(SeatHold hold, Instant now) {
        for (Seat seat : hold.seats()) {
            if (!isFree(seat, now)) {
                throw new IllegalStateException(seat + " is not available");
            }
        }
        for (Seat seat : hold.seats()) {
            held.put(seat, hold);
        }
    }

    public synchronized void checkLive(SeatHold hold, Instant now) {
        if (hold.expiredAt(now)) {
            throw new IllegalStateException("the hold has expired");
        }
        if (!hold.seats().stream().allMatch(seat -> held.get(seat) == hold)) {
            throw new IllegalStateException("the hold is no longer active");
        }
    }

    public synchronized void confirm(SeatHold hold, Instant now) {
        checkLive(hold, now);
        for (Seat seat : hold.seats()) {
            held.remove(seat);
            soldTo.put(seat, hold.user());
        }
    }

    private boolean isFree(Seat seat, Instant now) { // callers hold the lock
        SeatHold hold = held.get(seat);
        return !soldTo.containsKey(seat) && (hold == null || hold.expiredAt(now));
    }
}
```

```java title="Payment.java"
public record Payment(String id, String user, long paise) {}
```

```java title="PaymentGateway.java"
public interface PaymentGateway {
    Payment charge(String user, long paise); // throws if the card is declined
}
```

```java title="Booking.java"
import java.util.List;

public record Booking(String user, Show show, List<Seat> seats, Payment payment) {
    public Booking {
        seats = List.copyOf(seats);
    }
}
```

```java title="ManualClock.java"
import java.time.Duration;
import java.time.Instant;
import java.time.InstantSource;

// A clock for tests: time moves only when the test says so.
public class ManualClock implements InstantSource {
    private Instant now;

    public ManualClock(Instant start) {
        this.now = start;
    }

    @Override
    public Instant instant() {
        return now;
    }

    public void advance(Duration by) {
        now = now.plus(by);
    }
}
```

```java title="BookingService.java"
import java.time.Duration;
import java.time.Instant;
import java.time.InstantSource;

public class BookingService {
    public static final Duration HOLD_TIME = Duration.ofMinutes(10);

    private final InstantSource clock;
    private final PaymentGateway gateway;

    public BookingService(InstantSource clock, PaymentGateway gateway) {
        this.clock = clock;
        this.gateway = gateway;
    }

    public SeatHold hold(Show show, String user, String... seatIds) {
        Instant now = clock.instant();
        SeatHold hold = new SeatHold(user, show, show.screen().find(seatIds),
                now.plus(HOLD_TIME));
        show.place(hold, now);
        return hold;
    }

    public Booking checkout(SeatHold hold) {
        Show show = hold.show();
        show.checkLive(hold, clock.instant()); // locked, microseconds
        Payment paid = gateway.charge(hold.user(), hold.amount()); // no lock
        show.confirm(hold, clock.instant()); // locked, checks again
        return new Booking(hold.user(), show, hold.seats(), paid);
    }
}
```

```java title="BoxOffice.java"
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneOffset;

public class BoxOffice {
    private final BookingService service;
    private final ManualClock clock;

    public BoxOffice(BookingService service, ManualClock clock) {
        this.service = service;
        this.clock = clock;
    }

    private static LocalTime time(Instant instant) {
        return LocalTime.ofInstant(instant, ZoneOffset.UTC);
    }

    private void say(String line) {
        System.out.println(time(clock.instant()) + " " + line);
    }

    public SeatHold hold(Show show, String user, String... seats) {
        try {
            SeatHold hold = service.hold(show, user, seats);
            say(user + " holds " + hold.seats() + " until " + time(hold.until()));
            return hold;
        } catch (IllegalStateException e) {
            say(user + " is refused: " + e.getMessage());
            return null;
        }
    }

    public void checkout(SeatHold hold) {
        try {
            Payment paid = service.checkout(hold).payment();
            say(String.format("%s pays Rs %d.%02d for %s", hold.user(),
                    paid.paise() / 100, paid.paise() % 100, hold.seats()));
        } catch (IllegalStateException e) {
            say(hold.user() + " is refused: " + e.getMessage());
        }
    }
}
```

```java title="Main.java"
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        ManualClock clock = new ManualClock(Instant.parse("2026-12-05T17:00:00Z"));
        PaymentGateway bank =
                (user, paise) -> new Payment("pay-" + user, user, paise);
        BoxOffice office = new BoxOffice(new BookingService(clock, bank), clock);
        Theatre forum = new Theatre("PVR Forum", "Bengaluru",
                List.of(Screen.of("Audi 2", 2, 4)));
        Show show = new Show(new Movie("Dune", 166), forum.screens().get(0),
                LocalDateTime.of(2026, 12, 5, 18, 0), 25_000);

        SeatHold asha = office.hold(show, "Asha", "A1", "A2");
        office.hold(show, "Ravi", "A2", "A3");
        SeatHold ravi = office.hold(show, "Ravi", "A3", "A4");
        clock.advance(Duration.ofMinutes(3));
        office.checkout(asha);
        office.checkout(asha);
        clock.advance(Duration.ofMinutes(8));
        office.hold(show, "Meera", "A3", "A4");
        office.checkout(ravi);
    }
}
```

```text title="Output"
17:00 Asha holds [A1, A2] until 17:10
17:00 Ravi is refused: A2 is not available
17:00 Ravi holds [A3, A4] until 17:10
17:03 Asha pays Rs 500.00 for [A1, A2]
17:03 Asha is refused: the hold is no longer active
17:11 Meera holds [A3, A4] until 17:21
17:11 Ravi is refused: the hold has expired
```

The screen has two rows of four seats, a seat costs Rs 250, and the bank in `Main` is a lambda that always says yes. Trace the output back to the code:

- **17:00, Ravi's first try.** A2 was held, so `place` threw from its first loop, before the second loop wrote anything. A3 stayed free, which is why Ravi's next try gets it. Checking every seat first and writing only after is what makes a hold all or nothing.
- **17:03, Asha pays twice.** A double tap is common on a slow phone. `confirm` moved A1 and A2 from `held` to `soldTo`, so the second `checkLive` finds the seats no longer pointing at her hold and refuses before charging. It compares with `==`, which asks whether each seat points at this very hold object, not merely an equal one.
- **17:11, Meera.** Nobody released Ravi's hold, and no timer fired. `isFree` treats a hold whose deadline has passed as if it weren't there, so his seats went back on sale the moment the clock passed 17:10, and Meera's hold replaced his in the map. This is lazy expiry: no background thread, nothing to schedule, and since the map keeps at most one hold per seat, old holds can't pile up.
- **17:11, Ravi.** `checkLive` refuses an expired hold before any money moves.

The clock is why this output is the same on every run. `BookingService` asks `clock.instant()` and never calls `Instant.now()`. In production it gets `Clock.systemUTC()`, which implements `InstantSource`. The scenario passes a `ManualClock` that moves only when `advance` is called, so testing a ten-minute timeout takes no waiting.

`checkout` checks the hold twice, once before the charge and again inside `confirm`, because a payment takes seconds and a hold can run out in that gap. When it does, `confirm` throws after the card was charged: the user has paid for nothing. That hole is the first follow-up.

> [!NOTE]
> Money is a `long` count of paise everywhere, and only `BoxOffice` turns it into rupees for printing. A `double` can't even hold 0.10 exactly, as the parking lot's second card showed.

## Why the design holds up

Each choice answers a pressure from the requirements:

| Pressure | Answer | Idea |
| --- | --- | --- |
| Many threads change one show's seats | `place`, `checkLive` and `confirm` are `synchronized`, so the check and the write are one step | A lock per show |
| Every other object is shared between threads too | Every other domain type is a record, and lists are copied on the way in | Immutability |
| Users walk away mid-booking | A hold carries a deadline, and an expired hold counts as free | Lazy expiry |
| The bank is slow, outside and replaceable | `PaymentGateway`, called with no lock held | Dependency inversion ([lesson 43](/learn/oop-java/43-dependency-inversion)) |
| A ten-minute timeout must be testable | The clock is passed in | An injected `InstantSource` |

And the trade-offs you accepted, worth saying before the interviewer asks:

- **One lock per show, not per seat.** Two users holding different seats of one show still queue for each other, for microseconds. A lock per seat would let them run side by side, but a hold of A1 and A2 would then take two locks, and if Asha's thread takes A1 then A2 while Ravi's takes A2 then A1, each can wait for the other forever. That is a deadlock, and avoiding it means always taking locks in one fixed order. One lock per show is simpler and fast enough.
- **One server.** `synchronized` locks only inside one JVM. With several servers the database must do the check and the claim in one statement, such as an update of the seat's row that succeeds only while the seat is free. The `Show` methods keep their names; their bodies become SQL.
- **A charge can't be undone yet.** That is next.

## What the interviewer asks next

### "The payment fails after the seats are held. What happens?"

Two things can go wrong, and each leaves an earlier step to undo. If the bank declines, the core design lets the exception through and the seats stay held until the deadline: the user may retry, but if they give up, nobody can buy those seats for up to ten minutes. And if the bank says yes but `confirm` then refuses, the user has paid for seats they don't have. Neither can be rolled back like a database transaction, so each gets a compensating action, a new step that reverses an earlier one:

```java
public Booking checkout(SeatHold hold) {
    Show show = hold.show();
    show.checkLive(hold, clock.instant());
    Payment paid;
    try {
        paid = gateway.charge(hold.user(), hold.amount());
    } catch (IllegalStateException declined) {
        show.release(hold); // undo the hold: the seats go back on sale now
        throw declined;
    }
    try {
        show.confirm(hold, clock.instant());
    } catch (IllegalStateException lost) {
        gateway.refund(paid); // undo the charge: the money goes back
        throw lost;
    }
    return new Booking(hold.user(), show, hold.seats(), paid);
}
```

`PaymentGateway` gains `void refund(Payment payment)`, and `Show` gains one more synchronized method:

```java
public synchronized void release(SeatHold hold) {
    for (Seat seat : hold.seats()) {
        held.remove(seat, hold); // only if the seat is still this hold's
    }
}
```

The two-argument `remove` deletes the entry only while it still holds this hold, so a release can never free a seat someone else has taken since. Whether a decline releases the seats at once or lets the user retry until the deadline is a product decision; ask. The hardest case is a bank that never answers, when you can't tell whether money moved. Real systems send the bank a unique key per hold, called an idempotency key, so a retried charge can't charge twice, and a reconciliation job later refunds any charge that has no booking.

### "Text and email the user when a booking goes through."

A booking now has to tell an SMS sender, an email sender and, next month, something else. That is Observer ([lesson 55](/learn/oop-java/55-observer)): the service keeps a list of listeners behind one interface and calls each one, without knowing who they are:

```java
public interface BookingListener {
    void booked(Booking booking);
}
```

The service holds the list, lets anyone subscribe, and calls every listener once a booking is confirmed:

```java
// in BookingService
private final List<BookingListener> listeners = new CopyOnWriteArrayList<>();

public void subscribe(BookingListener listener) {
    listeners.add(listener);
}

// the end of checkout, after confirm has released the show's lock
Booking booking = new Booking(hold.user(), show, hold.seats(), paid);
listeners.forEach(listener -> listener.booked(booking));
return booking;
```

Four details matter here. The listeners run after the show's lock is released, so a slow SMS service never holds up anyone's seats. `Booking` is an immutable record, so a listener can hand it to a background thread to send the email, and nothing can change it on the way. And `CopyOnWriteArrayList` copies its array on every `subscribe`, so a loop running on one thread never sees the list change under it; subscribing is rare and booking is constant, which is the trade it suits. Last, the booking is already paid for, so a listener that fails must catch its own error: a lost SMS never cancels a seat.

## Common mistakes

The first card is the modeling mistake from the class diagram, made in code; the other two are about holds and locks:

```predict-output
{
  "title": "The seat remembers being booked",
  "code": [
    "import java.util.List;",
    "",
    "public class TwoShows {",
    "    public static void main(String[] args) {",
    "        List<Seat> audi2 = List.of(new Seat(\"A1\"), new Seat(\"A2\"));",
    "        Show evening = new Show(\"18:00\", audi2);",
    "        Show night = new Show(\"21:00\", audi2);",
    "        evening.seats().get(0).booked = true; // Asha books A1 at 18:00",
    "        System.out.println(night.seats().get(0).booked);",
    "    }",
    "}",
    "",
    "class Seat {",
    "    final String id;",
    "    boolean booked; // a flag on the seat itself",
    "    Seat(String id) { this.id = id; }",
    "}",
    "",
    "record Show(String time, List<Seat> seats) {}"
  ],
  "options": ["false", "true", "Compile error"],
  "answer": 1,
  "output": ["true"],
  "why": "Both shows use the screen's same Seat objects, so a flag on the seat is one flag for every show. Status belongs to the pair of show and seat: a map inside Show."
}
```

```predict-output
{
  "title": "Holding seats one at a time",
  "code": [
    "import java.util.Map;",
    "import java.util.TreeMap;",
    "",
    "public class OneByOne {",
    "    static Map<String, String> held = new TreeMap<>(); // seat to user",
    "    static void hold(String user, String... seats) {",
    "        for (String seat : seats) {",
    "            if (held.containsKey(seat)) {",
    "                throw new IllegalStateException(seat + \" is taken\");",
    "            }",
    "            held.put(seat, user);",
    "        }",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        hold(\"Asha\", \"A2\");",
    "        try { hold(\"Ravi\", \"A3\", \"A2\"); } catch (IllegalStateException e) {}",
    "        System.out.println(held);",
    "    }",
    "}"
  ],
  "options": ["{A2=Asha}", "{A2=Asha, A3=Ravi}", "{A2=Ravi, A3=Ravi}"],
  "answer": 1,
  "output": ["{A2=Asha, A3=Ravi}"],
  "why": "The loop held A3 before it reached A2, and the exception left A3 behind. Ravi got no seats, yet A3 is blocked for ten minutes. Check every seat first, then write."
}
```

```predict-output
{
  "title": "One synchronized method calls another",
  "code": [
    "public class Show {",
    "    synchronized void confirm() {",
    "        System.out.println(\"confirm has the lock\");",
    "        checkLive();",
    "        System.out.println(\"confirm finishes\");",
    "    }",
    "",
    "    synchronized void checkLive() {",
    "        System.out.println(\"checkLive runs\");",
    "    }",
    "",
    "    public static void main(String[] args) {",
    "        new Show().confirm();",
    "    }",
    "}"
  ],
  "options": ["All three lines", "The first line, then it waits forever", "IllegalMonitorStateException"],
  "answer": 0,
  "output": ["confirm has the lock", "checkLive runs", "confirm finishes"],
  "why": "Java's locks are reentrant: a thread that already holds the show's lock may take it again, and the JVM counts how many times. Only other threads wait. That is why confirm can call checkLive."
}
```

## Key takeaways

- Put state where it varies: a seat's status differs per show, so `Show` keeps it in a map and `Seat` stays an immutable record.
- Checking a seat and claiming it must be one step: a `synchronized` method checks every seat first and writes only after, so a hold is all or nothing.
- Lock per item and keep the locked step short: one lock per show, held for microseconds, and never across a slow call such as a payment.
- A hold is a deadline, not a timer: an expired hold counts as free the next time anyone looks, and an injected clock makes that testable.
- Make everything else immutable, so the only state threads compete for is the state the lock guards.
- When a later step fails, undo the earlier ones: release the hold on a decline, and refund a charge that can't be confirmed.

## Test your knowledge

```lesson-check
{
  "id": "oop-69-status-on-show",
  "label": "Quick check",
  "question": "Seat A1 is sold for the 18:00 show. Where does the design record that, and why?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "In a booked flag on Seat, since the seat is what was sold", "feedback": "No. Every show on that screen shares the Seat objects, so one flag would sell A1 for 21:00 too." },
    { "id": "b", "text": "In the 18:00 Show's own map, since a seat's status differs from show to show", "feedback": "Correct. Status belongs to the pair of show and seat, so the Show keeps it and Seat stays a value." },
    { "id": "c", "text": "In a static map on Seat, keyed by the seat's id", "feedback": "No. That is still one entry per seat for every show, and static state is shared by every theatre and every test." }
  ]
}
```

```lesson-check
{
  "id": "oop-69-charge-outside-lock",
  "label": "Quick check",
  "question": "Why does checkout charge the card between two short locked calls, instead of inside one synchronized method?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "So nobody else booking the show waits for the seconds the bank takes", "feedback": "Correct. The lock is held only for the quick checks and writes, never across the slow network call." },
    { "id": "b", "text": "Because a synchronized method may not call a method of an interface", "feedback": "No. A synchronized method can call anything. The problem is how long the lock would be held." },
    { "id": "c", "text": "Because the payment gateway already locks the show itself", "feedback": "No. The gateway knows nothing about shows. Only Show's own synchronized methods take its lock." }
  ]
}
```

```lesson-check
{
  "id": "oop-69-lazy-expiry",
  "label": "Quick check",
  "question": "Ravi's hold on A3 ran out at 17:10, and no code has released it. At 17:11 Meera asks for A3. What happens?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "She is refused until a cleanup job removes Ravi's hold", "feedback": "No. There is no cleanup job. isFree ignores a hold whose deadline has passed." },
    { "id": "b", "text": "Ravi's thread gets an exception telling him his hold expired", "feedback": "No. Nothing happens to Ravi until he tries to check out; then checkLive refuses his expired hold." },
    { "id": "c", "text": "She gets A3: an expired hold counts as free, and her hold replaces his in the map", "feedback": "Correct. Expiry is lazy: the deadline is checked whenever someone looks, so no timer is needed." }
  ]
}
```
