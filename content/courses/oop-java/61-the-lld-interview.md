---
title: "The LLD interview, step by step"
description: "Machine-coding rounds reward a process the interviewer can see: clarify, model, design, code the core, extend. One small library that lends books, taken through all five phases."
section: "LLD Interviews"
order: 61
---

The interviewer says: "Design a library management system. You have 45 minutes." No spec, no starter code, no single right answer. Candidates who know every pattern in Part 10 still fail here, because they start coding in minute two and finish with half a class nobody asked for.

This is a low-level design (LLD) round, also called machine coding: a vague prompt turned into classes and working Java. The grade covers how you got there as much as the code: what you asked, where each rule lives, and how your design takes the next twist.

> [!IDEA]
> Machine-coding rounds reward a process the interviewer can see: clarify, model, design, code the core, then extend.

## Five phases in 45 minutes

The minutes bend with the problem, but the order doesn't, because each phase produces what the next one needs.

| Minutes | Phase | What you have at the end |
| --- | --- | --- |
| 0 to 5 | Clarify | requirements, and what is out of scope |
| 5 to 15 | Model and design | a class diagram |
| 15 to 35 | Code the core | the main flow, running |
| 35 to 45 | Extend and test | edge cases run, follow-ups answered |

Below, a library that lends books goes through all five. Lessons 62 to 69 run the same phases on eight classic problems, starting with the [parking lot](/learn/oop-java/62-lld-parking-lot).

## Phase 1, clarify: turn the prompt into a list you can finish

"Design a library" could mean a catalog search, a billing system or a reader's app, and nobody builds all that in 45 minutes. So ask the few questions whose answers change your classes, and write the answers down as the contract for the round.

| You ask | They answer | What it decides |
| --- | --- | --- |
| Who uses it? | desk staff, for members | the API: borrow and return |
| Several copies of a book? | yes, each lent alone | a book is not a copy |
| How many books, how long? | 2 at a time, 14 days | a limit, and a due date |
| Late returns? | 50 cents per day late | days late, and money |
| Several desks at once? | assume one for now | concurrency is a follow-up |

Then say what you are leaving out:

- **In scope:** adding copies, borrowing, returning, late fines.
- **Out of scope:** catalog search, reservations, paying fines, storage, any UI.

> [!TIP]
> Write the requirements as a numbered list the interviewer can see, so "this handles requirement 3" is something they can tick.

## Phase 2, model: nouns become classes, verbs become methods

Write the requirements as a sentence or two and mark the nouns and verbs:

> A **member** **borrows** a **copy** of a **book** for 14 days and **returns** it. A late return costs a **fine** for each day late.

Nouns are candidate classes and verbs are candidate methods, but not every noun earns a class:

| Word | Becomes | Why |
| --- | --- | --- |
| book | `Book` record | ISBN and title, the same for every copy |
| copy | `Copy` class | the object on the shelf, in or out |
| member | `Member` class | a name, and how many books they hold |
| borrows | `Loan` class | a borrowing has its own data: a due date |
| fine | a `long` of cents | exact, and worked out at return |
| title, due date | fields | they only describe something else |
| borrows, returns | methods | placed in phase 3 |

So a noun with data and rules of its own becomes a class, and a noun that only describes another becomes a field. A verb that leaves a record behind, like a borrowing with a due date, becomes a class too.

Step through the model. Each arrow is an association, a field pointing at another object ([lesson 34](/learn/oop-java/34-association-aggregation-composition)):

```class-diagram
{
  "title": "The nouns become classes",
  "types": [
    { "name": "Copy", "at": [1, 0], "members": ["- id : String", "- onLoan : boolean"] },
    { "name": "Book", "kind": "record", "at": [2, 0], "members": ["- isbn : String", "- title : String"] },
    { "name": "Loan", "at": [1, 1], "members": ["- due : LocalDate"] },
    { "name": "Member", "at": [2, 1], "members": ["- name : String", "- books : int"] }
  ],
  "relations": [
    { "from": "Copy", "to": "Book", "type": "association", "label": "copy of", "ends": ["*", "1"] },
    { "from": "Loan", "to": "Copy", "type": "association", "ends": ["*", "1"] },
    { "from": "Loan", "to": "Member", "type": "association", "ends": ["*", "1"] }
  ],
  "steps": [
    {
      "show": ["Copy", "Book"],
      "focus": ["Copy->Book"],
      "caption": "In everyday English \"book\" means two things: the title in the catalog and the object on the shelf. Each gets a class."
    },
    {
      "show": ["Copy", "Book", "Member"],
      "focus": ["Member"],
      "caption": "A member holds a name and a count of books on loan, the data the 2-book rule needs."
    },
    {
      "show": ["Copy", "Book", "Member", "Loan"],
      "focus": ["Loan", "Loan->Copy", "Loan->Member"],
      "caption": "The borrowing has a due date, so it becomes a class. A Loan joins one member to one copy."
    }
  ]
}
```

Splitting `Book` from `Copy` is the decision interviewers watch for here, because only a copy can be out on loan.

## Phase 3, design: give every rule an owner, and plan for change

Designing decides who does what. Three questions do most of the work.

**Who owns each rule?** The class whose data the rule protects. `Copy` refuses a second checkout, and `Member` refuses a third book. Their data is private, so no other code can skip the rule ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)), and each class has one reason to change ([lesson 39](/learn/oop-java/39-single-responsibility)).

**Who coordinates?** Borrowing touches a copy, a member and a new loan in a set order. `Library`, the one class the desk talks to, runs that order and lets each object check its own rule.

**Where will change come from?** The fine rule is the likeliest to change: discounts, caps, holidays. So `Library` gets a `FinePolicy` interface through its constructor. That is the Strategy pattern ([lesson 54](/learn/oop-java/54-strategy)), handed in by dependency injection ([lesson 43](/learn/oop-java/43-dependency-inversion)). Step through it:

```class-diagram
{
  "title": "The design: an owner for every rule",
  "types": [
    { "name": "Library", "at": [0, 0], "members": ["+ add(Copy... more) : void", "+ borrow(member, book, today) : Loan", "+ giveBack(loan, today) : long"] },
    { "name": "Copy", "at": [1, 0], "members": ["- onLoan : boolean", "+ isAvailable() : boolean", "~ checkOut() : void", "~ checkIn() : void"] },
    { "name": "Book", "kind": "record", "at": [2, 0], "members": ["- isbn : String", "- title : String"] },
    { "name": "FinePolicy", "kind": "interface", "at": [0, 1], "members": ["+ fine(long daysLate) : long"] },
    { "name": "Loan", "at": [1, 1], "members": ["- due : LocalDate", "~ daysLate(LocalDate day) : long"] },
    { "name": "Member", "at": [2, 1], "members": ["- books : int", "~ startLoan() : void", "~ endLoan() : void"] },
    { "name": "PerDayFine", "at": [0, 2], "members": ["- centsPerDay : long", "+ fine(long daysLate) : long"] }
  ],
  "relations": [
    { "from": "Library", "to": "Copy", "type": "aggregation", "label": "copies", "ends": ["1", "*"] },
    { "from": "Copy", "to": "Book", "type": "association", "ends": ["*", "1"] },
    { "from": "Library", "to": "Loan", "type": "dependency", "label": "creates" },
    { "from": "Loan", "to": "Copy", "type": "association", "ends": ["*", "1"] },
    { "from": "Loan", "to": "Member", "type": "association", "ends": ["*", "1"] },
    { "from": "Library", "to": "FinePolicy", "type": "association", "label": "fines" },
    { "from": "PerDayFine", "to": "FinePolicy", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Copy", "Book", "Loan", "Member"],
      "focus": ["Copy", "Member"],
      "caption": "The model gains its rules. Copy refuses a second checkOut, and Member refuses a third book."
    },
    {
      "show": ["Library", "Copy", "Book", "Loan", "Member"],
      "focus": ["Library", "Library->Copy", "Library->Loan"],
      "caption": "Library is the front door. It holds the copies and creates loans, and asks each object to check its own rule."
    },
    {
      "show": ["Library", "Copy", "Book", "FinePolicy", "Loan", "Member", "PerDayFine"],
      "focus": ["FinePolicy", "PerDayFine", "Library->FinePolicy", "PerDayFine->FinePolicy"],
      "caption": "The fine rule will change, so Library knows only the FinePolicy interface. PerDayFine is today's rule."
    }
  ]
}
```

`Book`, `Copy` and `Member` get no interface, because nothing in the requirements varies there. Put an interface only where you can name the change it absorbs.

## Phase 4, code the core: one flow that runs end to end

With about 20 minutes, code the main flow: lend, refuse, return, fine. Write each class after the ones it uses: `Book`, `Copy`, `Member`, `Loan`, the fine policy, then `Library`. The last two tabs are the test: `Desk` stands in for the counter and prints what happens, and `Main` runs the cases from phase 1.

```java title="Book.java"
public record Book(String isbn, String title) {}
```

```java title="Copy.java"
public class Copy {
    private final String id;
    private final Book book;
    private boolean onLoan;

    public Copy(String id, Book book) {
        this.id = id;
        this.book = book;
    }

    public String id() { return id; }

    public Book book() { return book; }

    public boolean isAvailable() { return !onLoan; }

    void checkOut() {
        if (onLoan) {
            throw new IllegalStateException(id + " is already out");
        }
        onLoan = true;
    }

    void checkIn() {
        onLoan = false;
    }
}
```

```java title="Member.java"
public class Member {
    private static final int MAX_BOOKS = 2;
    private final String name;
    private int books;

    public Member(String name) {
        this.name = name;
    }

    public String name() { return name; }

    void startLoan() {
        if (books == MAX_BOOKS) {
            throw new IllegalStateException("limit of " + MAX_BOOKS + " books");
        }
        books++;
    }

    void endLoan() {
        books--;
    }
}
```

```java title="Loan.java"
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public class Loan {
    private static final int DAYS = 14;
    private final Copy copy;
    private final Member member;
    private final LocalDate due;

    Loan(Copy copy, Member member, LocalDate start) {
        this.copy = copy;
        this.member = member;
        this.due = start.plusDays(DAYS);
    }

    public Copy copy() { return copy; }

    public Member member() { return member; }

    long daysLate(LocalDate returned) {
        return Math.max(0, ChronoUnit.DAYS.between(due, returned));
    }

    @Override
    public String toString() {
        return copy.id() + " (due " + due + ")";
    }
}
```

```java title="FinePolicy.java"
public interface FinePolicy {
    long fine(long daysLate);
}
```

```java title="PerDayFine.java"
public class PerDayFine implements FinePolicy {
    private final long centsPerDay;

    public PerDayFine(long centsPerDay) {
        this.centsPerDay = centsPerDay;
    }

    public long fine(long daysLate) {
        return daysLate * centsPerDay;
    }
}
```

```java title="Library.java"
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class Library {
    private final List<Copy> copies = new ArrayList<>();
    private final FinePolicy fines;

    public Library(FinePolicy fines) { this.fines = fines; }

    public void add(Copy... more) { copies.addAll(List.of(more)); }

    public Loan borrow(Member member, Book book, LocalDate today) {
        for (Copy copy : copies) {
            if (copy.book().equals(book) && copy.isAvailable()) {
                member.startLoan();
                copy.checkOut();
                return new Loan(copy, member, today);
            }
        }
        throw new IllegalStateException("no free copy of " + book.title());
    }

    public long giveBack(Loan loan, LocalDate today) {
        loan.copy().checkIn();
        loan.member().endLoan();
        return fines.fine(loan.daysLate(today));
    }
}
```

```java title="Desk.java"
import java.time.LocalDate;

public class Desk {
    private final Library library;

    public Desk(Library library) {
        this.library = library;
    }

    public Loan borrow(Member who, Book book, LocalDate day) {
        try {
            Loan loan = library.borrow(who, book, day);
            System.out.println(who.name() + " gets " + loan);
            return loan;
        } catch (IllegalStateException e) {
            System.out.println(who.name() + " is refused: " + e.getMessage());
            return null;
        }
    }

    public void giveBack(Loan loan, LocalDate day) {
        long fine = library.giveBack(loan, day);
        String who = loan.member().name();
        System.out.println(who + " returns " + loan + ": fine " + fine + " cents");
    }
}
```

```java title="Main.java"
import java.time.LocalDate;

public class Main {
    public static void main(String[] args) {
        Book dune = new Book("9780441013593", "Dune");
        Book emma = new Book("9780141439587", "Emma");
        Library library = new Library(new PerDayFine(50));
        library.add(new Copy("dune-1", dune), new Copy("dune-2", dune));
        library.add(new Copy("emma-1", emma));
        Member asha = new Member("Asha");
        Member ravi = new Member("Ravi");
        Desk desk = new Desk(library);
        LocalDate march1 = LocalDate.of(2026, 3, 1);
        LocalDate march18 = LocalDate.of(2026, 3, 18);

        Loan ashasDune = desk.borrow(asha, dune, march1);
        desk.borrow(asha, emma, march1);
        desk.borrow(asha, dune, march1);
        desk.borrow(ravi, dune, march1);
        desk.borrow(ravi, dune, march1);
        desk.giveBack(ashasDune, march18);
        desk.borrow(ravi, dune, march18);
    }
}
```

```text title="Output"
Asha gets dune-1 (due 2026-03-15)
Asha gets emma-1 (due 2026-03-15)
Asha is refused: limit of 2 books
Ravi gets dune-2 (due 2026-03-15)
Ravi is refused: no free copy of Dune
Asha returns dune-1 (due 2026-03-15): fine 150 cents
Ravi gets dune-1 (due 2026-04-01)
```

Three things are worth saying as you write them:

1. **The refusals are the tests.** Asha's third book and Ravi's second Dune are phase 1's edge cases. Asha's refusal left `dune-2` free for Ravi on the next line, because `borrow` calls `startLoan()`, which can refuse, before it touches the copy.
2. **`Library` never prints.** It returns a loan or throws, and `Desk` decides what to show, so a web page could replace `Desk`.
3. **The date is a parameter.** Nothing calls `LocalDate.now()`, so every run prints the same thing.

> [!TIP]
> Short on time? Finish one flow and name what's missing: "returning one loan twice isn't guarded yet." An honest gap beats code that doesn't run.

## Phase 5, extend: the follow-ups land where you planned

In the last ten minutes the interviewer changes a requirement and watches how much of your design moves. Three likely ones:

### "Fines should stop growing at 500 cents."

Phase 3 planned for this, so it is one new class:

```java title="Good: A capped fine is one new class"
public class CappedFine implements FinePolicy {
    private final long centsPerDay;
    private final long capCents;

    public CappedFine(long centsPerDay, long capCents) {
        this.centsPerDay = centsPerDay;
        this.capCents = capCents;
    }

    public long fine(long daysLate) {
        return Math.min(daysLate * centsPerDay, capCents);
    }
}
```

`Main` builds the library with `new Library(new CappedFine(50, 500))`, and a book 20 days late now costs 500 cents instead of 1,000. `Library`, `Loan` and `PerDayFine` stay closed, as the Open/Closed Principle asks ([lesson 40](/learn/oop-java/40-open-closed)). Step through the change:

```class-diagram
{
  "title": "The new fine rule is one more box",
  "types": [
    { "name": "Library", "at": [0, 0], "members": ["+ borrow(member, book, today) : Loan", "+ giveBack(loan, today) : long"] },
    { "name": "Copy", "at": [1, 0] },
    { "name": "Book", "kind": "record", "at": [2, 0] },
    { "name": "FinePolicy", "kind": "interface", "at": [0, 1], "members": ["+ fine(long daysLate) : long"] },
    { "name": "Loan", "at": [1, 1] },
    { "name": "Member", "at": [2, 1] },
    { "name": "PerDayFine", "at": [0, 2], "members": ["+ fine(long daysLate) : long"] },
    { "name": "CappedFine", "at": [1, 2], "members": ["+ fine(long daysLate) : long"] }
  ],
  "relations": [
    { "from": "Library", "to": "Copy", "type": "aggregation", "ends": ["1", "*"] },
    { "from": "Copy", "to": "Book", "type": "association", "ends": ["*", "1"] },
    { "from": "Library", "to": "Loan", "type": "dependency", "label": "creates" },
    { "from": "Loan", "to": "Copy", "type": "association", "ends": ["*", "1"] },
    { "from": "Loan", "to": "Member", "type": "association", "ends": ["*", "1"] },
    { "from": "Library", "to": "FinePolicy", "type": "association", "label": "fines" },
    { "from": "PerDayFine", "to": "FinePolicy", "type": "implements" },
    { "from": "CappedFine", "to": "FinePolicy", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Library", "Copy", "Book", "FinePolicy", "Loan", "Member", "PerDayFine"],
      "caption": "The design as you coded it, with Library depending on FinePolicy and never on PerDayFine."
    },
    {
      "show": ["Library", "Copy", "Book", "FinePolicy", "Loan", "Member", "PerDayFine", "CappedFine"],
      "focus": ["CappedFine", "CappedFine->FinePolicy"],
      "caption": "CappedFine arrives under FinePolicy. No arrow into Library changed, so Library is not reopened."
    }
  ]
}
```

### "Members want to reserve a book when every copy is out."

This one edits `Library`, but the change has an obvious home. `Library` keeps a queue of waiting members per book. When a copy comes back, `giveBack` holds it for the first member waiting and tells them through a `Notifier` interface, the Observer pattern ([lesson 55](/learn/oop-java/55-observer)). `Copy`, `Member` and `Loan` don't change.

### "Two desks lend at the same time."

Now the one-desk assumption from phase 1 comes due. Two threads in `borrow` can both pass the check inside `checkOut()` before either marks the copy. Step through it:

```thread-timeline
{
  "title": "Two desks lend the last copy of Dune",
  "threads": ["Desk A, for Asha", "Desk B, for Ravi"],
  "shared": "dune-2 onLoan",
  "steps": [
    { "thread": 0, "action": "if (onLoan)", "note": "false", "shared": "false", "caption": "Desk A checks dune-2 for Asha. It is free." },
    { "thread": 1, "action": "if (onLoan)", "note": "still false", "mark": "bad", "caption": "Before A writes anything, Desk B checks the same copy for Ravi. Both desks have now decided to lend it." },
    { "thread": 0, "action": "onLoan = true", "shared": "true", "caption": "A marks the copy as out and builds Asha's loan." },
    { "thread": 1, "action": "onLoan = true", "note": "no error", "shared": "true", "mark": "bad", "caption": "B writes true over true. Nothing complains, and Ravi gets a loan for a copy Asha already holds." }
  ]
}
```

A check followed by an action, with room for another thread in between, is called a check-then-act race. The simplest fix makes `borrow` and `giveBack` synchronized: a thread then needs the `Library` object's lock to run either one, so one desk's whole borrow finishes before the next starts:

```java
public synchronized Loan borrow(Member member, Book book, LocalDate today) {
```

The cost is that every desk waits on one lock, even for different books. A lock per book removes that wait, and [lesson 69](/learn/oop-java/69-lld-bookmyshow) builds one for cinema seats.

## What interviewers grade

Interviewers usually score five things, and pattern count isn't one:

| They grade | What it looked like in the library |
| --- | --- |
| Naming | `Copy`, `Loan` and `giveBack` read like the requirements |
| Separation | each rule lives with its data; `Library` coordinates, never prints |
| Extensibility | a new fine rule is one new class |
| Correctness | refusals leave nothing half done; money is a `long`, never a `double` |
| Concurrency awareness | you raised the two-desk race and its fix yourself |

> [!INTERVIEW]
> Narrate as you go: "the limit goes in Member, because that's where the count lives." Nobody can grade reasoning they don't hear.

## Common mistakes

These mistakes sink more rounds than any missing pattern. The first is one class for a word that means two things:

```java title="Bad: One Book class for the title and the copy on the shelf"
class Book {
    String isbn;
    String title;
    boolean onLoan;
}
```

Two copies of Dune become two `Book` objects repeating one title, and "is Dune free?" turns into a search by ISBN. Give the title one home, and each copy its own in-or-out state:

```java title="Good: The title lives once, and each copy points at it"
record Book(String isbn, String title) {}

class Copy {
    private final String id;
    private final Book book;
    private boolean onLoan;

    Copy(String id, Book book) {
        this.id = id;
        this.book = book;
    }
}
```

The second is a god class with no interface where change is coming: all the data in maps of strings, every rule inline:

```java title="Bad: One class holds every rule, and the fine is an if"
import java.util.HashMap;
import java.util.Map;

class Library {
    Map<String, Boolean> copyOut = new HashMap<>();
    Map<String, Integer> booksHeld = new HashMap<>();

    long giveBack(String copyId, String member, long daysLate, boolean student) {
        copyOut.put(copyId, false);
        booksHeld.merge(member, -1, Integer::sum);
        return student ? daysLate * 25 : daysLate * 50;
    }
}
```

Any code can write to those maps and skip the rules, a mistyped copy id quietly adds an entry, and every new fine rule edits this method. In the design, the same method only asks:

```java title="Good: Library asks objects that guard their own rules"
public long giveBack(Loan loan, LocalDate today) {
    loan.copy().checkIn();
    loan.member().endLoan();
    return fines.fine(loan.daysLate(today));
}
```

Two more leave no code behind. Coding before modeling means restructuring while the clock runs, and ignoring concurrency lets the interviewer raise it for you, as a gap.

## In the interview

### "Design a library management system."

First I'd pin down scope: members borrow and return copies, a book can have several copies, 2 books for 14 days, and a per-day late fine; reservations and payments wait. The nouns give me `Book`, `Copy`, `Member` and `Loan`, and each guards its own rule: a copy can't be lent twice, and a member can't pass the limit. `Library` coordinates `borrow` and `giveBack`. Fines will change, so they sit behind a `FinePolicy` interface passed into `Library`. Then I'd code borrow and return, and run the edge cases.

**Next they ask:** "How would you add reservations?" A queue of waiting members per book in `Library`; `giveBack` holds the returned copy for the first one and notifies them through an interface.

**And then:** "Two desks lend the last copy at once?" Both can pass the availability check first. Synchronizing `borrow` and `giveBack` fixes it, at the cost of one lock for every desk.

### "How do you approach a low-level design round?"

In five phases, said out loud. Five minutes to clarify requirements and what's out of scope. Ten to model nouns as classes and design: who owns each rule, and what changes, so it goes behind an interface. Twenty to code the core flow with a driver that runs the edge cases. Ten for follow-ups, showing where each change lands.

## Key takeaways

- Run every machine-coding round in five visible phases: clarify, model, design, code the core, extend.
- Ask the questions whose answers change your classes, and say what is out of scope.
- Nouns with data and rules become classes, describing nouns become fields, and a verb that leaves a record, like a loan, becomes a class.
- Put each rule in the class whose data it protects, and an interface only where you can name the change it absorbs.
- Finish one flow that runs before adding more, then let the follow-ups show where each change lands.

## Test your knowledge

```lesson-check
{
  "id": "oop-61-first-step",
  "label": "Quick check",
  "question": "The interviewer says \"Design a library.\" What do you do in the first five minutes?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Start writing the Library class, since coding time is short", "feedback": "No. Without agreed requirements you'll rename and restructure while the clock runs." },
    { "id": "b", "text": "Ask the questions whose answers change the classes, and write down what is in and out of scope", "feedback": "Correct. That list is the contract for the round, and it keeps the scope finishable." },
    { "id": "c", "text": "Draw a class diagram that covers search, reservations, payments and storage", "feedback": "No. A design for everything can't be coded in 45 minutes. Agree on a small scope first." }
  ]
}
```

```lesson-check
{
  "id": "oop-61-loan-class",
  "label": "Quick check",
  "question": "In \"a member borrows a copy for 14 days\", why does \"borrows\" become a Loan class instead of only a method?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Because every verb in the requirements becomes a class", "feedback": "No. Most verbs become methods. This one is special because of what it leaves behind." },
    { "id": "b", "text": "Because Library is not allowed to have methods", "feedback": "No. Library has borrow and giveBack. The Loan is what borrow creates." },
    { "id": "c", "text": "Because a borrowing has data of its own, a due date, that outlives the call", "feedback": "Correct. Something that must be remembered and asked about later is a thing, so it gets a class." }
  ]
}
```

```lesson-check
{
  "id": "oop-61-capped-fine",
  "label": "Quick check",
  "question": "With FinePolicy in the design, the library adds a rule: fines stop at 500 cents. What changes?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One new class, plus the line that builds the Library", "feedback": "Correct. CappedFine implements FinePolicy, and Library, Loan and PerDayFine stay closed." },
    { "id": "b", "text": "Library.giveBack, to add an if for the cap", "feedback": "No. Library only calls fines.fine(...), so it never needs to know which rule is in use." },
    { "id": "c", "text": "Loan.daysLate, so it never counts more than ten days", "feedback": "No. That would hide the real lateness from every other use, and the cap is a fine rule, not a date rule." }
  ]
}
```
