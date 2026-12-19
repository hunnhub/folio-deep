---
title: "Splitwise"
description: "Splitting bills without losing a cent: money as long cents, a Split interface for equal, exact and percent shares, an Expense that refuses shares that don't add up, and simplified debts."
section: "LLD Interviews"
order: 68
---

"Design Splitwise" sounds like the friendliest question in the set. Friends share costs on a trip, and the app tells them who owes whom: no spots to race for, no machine with modes. The difficulty hides in the money. Bob pays 100.00 for a dinner for three, and 100.00 doesn't divide by three. Does each friend owe 33.33, so a cent disappears, or 33.333..., which nobody can pay? And what stops someone entering exact amounts that add up to 95.00 on a 100.00 bill?

This case study runs the five steps from [lesson 61](/learn/oop-java/61-the-lld-interview) again. The new pressure is domain correctness: the rules of the business, here the rules of money, must hold for every expense, to the cent, whatever anyone types in. That takes exact arithmetic, a rule for the cent that doesn't divide, and checks that live where no caller can skip them.

> [!IDEA]
> Keep money in whole cents, put each way of splitting a bill behind one interface, and make an Expense impossible to build unless its shares add up to its amount.

## Requirements

Spend the first five minutes asking questions. With money, each answer becomes a rule the code must keep on every expense, so say your assumption out loud whenever the interviewer leaves one to you.

| Ask | Assume | What it decides |
| --- | --- | --- |
| How can a bill be split? | Equally, by exact amounts, or by percentages | One class per split type, behind an interface |
| Must the payer share the bill? | No: you can pay for friends and owe nothing yourself | The payer and the sharers are separate |
| What is 100.00 split three ways? | Shares differ by at most a cent; leftover cents go to the first people in name order | A rounding rule, written once |
| One currency? | Yes, for now | Money is a `long` count of cents |
| What does the app show? | Who owes whom, each pair netted into one amount | A balance sheet of pairs |
| How do friends pay each other back? | As an expense the payer covers for one friend | No new class |

In scope:

- Add an expense to a group: who paid, how much, and how it is split, equally, exactly or by percentage.
- Refuse a bad expense before it changes anything: shares that don't add up to the amount, percentages that don't make 100, or a person outside the group.
- Show who owes whom.

Out of scope: several payers for one bill, editing or deleting expenses, notifications and saving to a database. Several currencies and simplifying debts are the follow-ups at the end.

> [!INTERVIEW]
> Ask the rounding question yourself. Interviewers often hold it back to see whether you notice that 100.00 doesn't split three ways.

## The model

The nouns in the requirements are user, group, expense, payer, amount, share, split, balance and debt; the verbs are add, split, check, owe and pay back. As in the [parking lot](/learn/oop-java/62-lld-parking-lot), choosing the kind of type for each noun is most of the modeling:

- **Facts are records** ([lesson 29](/learn/oop-java/29-records)). A `User` is a name. An `Expense` says who paid, how much, and each person's share; once it is in the group it is history, and nothing should change it. A `Debt` is one line of the answer: who owes whom, and how much.
- **Things whose state changes are classes.** A `Group` holds its members and its expenses. A `BalanceSheet` keeps a running total between each pair of people.
- **The rule that varies is an interface.** "How do we divide this bill?" has three answers today and more tomorrow (the real app also splits by shares and by adjustments). So `Split` asks one question, "given the total, what is each person's share?", and `EqualSplit`, `ExactSplit` and `PercentSplit` each answer it. That is the Strategy pattern ([lesson 54](/learn/oop-java/54-strategy)). Each class holds only the input it needs: an equal split needs the people, an exact split their amounts, a percent split their percentages.
- **Money is a `long` count of cents.** A `double` can't hold most decimal amounts exactly, so its errors pile up, as the first two cards in Common mistakes show. Cents in a `long` are exact, and they become "33.34" only when printed.

The decision interviewers probe hardest is where validation goes. Give each rule to the one object that has the data to check it, so no caller can skip it ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)):

| Rule | Checked by | Why there |
| --- | --- | --- |
| Percentages make 100 | `PercentSplit`'s constructor | only it has the percentages |
| The payer and the sharers are members | `Group.add` | only the group knows its members |
| Shares add up to the amount, and none is negative | `Expense`'s constructor | only it has both the amount and the shares |

The last row matters most. A rule that is true of every object of a class, for its whole life, is called an invariant. Checked once in `Expense`, it holds for every split type, including ones nobody has written yet: a buggy new split can't put an unbalanced expense into the books, because that `Expense` can't be constructed.

Step through the class diagram as it grows:

```class-diagram
{
  "title": "Splitwise: facts, running totals and one rule that varies",
  "types": [
    { "name": "Expense", "kind": "record", "at": [0, 0], "members": ["- title : String", "- payer : User", "- amount : long", "- shares : Map<User, Long>"] },
    { "name": "Group", "at": [1, 0], "members": ["- members : Set<User>", "- expenses : List<Expense>", "- balances : BalanceSheet", "+ add(String, User, long, Split)", "+ debts() : List<Debt>", "- requireMember(User) : void"] },
    { "name": "BalanceSheet", "at": [2, 0], "members": ["- owes : Map<User, Map<User, Long>>", "~ add(Expense) : void", "+ debts() : List<Debt>"] },
    { "name": "User", "kind": "record", "at": [0, 1], "members": ["- name : String", "+ compareTo(User) : int"] },
    { "name": "Split", "kind": "interface", "at": [1, 1], "members": ["+ shares(long total) : Map<User, Long>", "+ static spreadLeftover(floors, total)"] },
    { "name": "Debt", "kind": "record", "at": [2, 1], "members": ["- from : User", "- to : User", "- cents : long"] },
    { "name": "EqualSplit", "at": [0, 2], "members": ["- users : Set<User>"] },
    { "name": "ExactSplit", "at": [1, 2], "members": ["- amounts : Map<User, Long>"] },
    { "name": "PercentSplit", "at": [2, 2], "members": ["- percents : Map<User, Integer>"] }
  ],
  "relations": [
    { "from": "Group", "to": "Expense", "type": "composition", "label": "expenses", "ends": ["1", "*"] },
    { "from": "Group", "to": "User", "type": "aggregation", "label": "members", "ends": ["*", "*"] },
    { "from": "Expense", "to": "User", "type": "association", "label": "payer", "ends": ["*", "1"] },
    { "from": "Group", "to": "Split", "type": "dependency", "label": "uses" },
    { "from": "EqualSplit", "to": "Split", "type": "implements" },
    { "from": "ExactSplit", "to": "Split", "type": "implements" },
    { "from": "PercentSplit", "to": "Split", "type": "implements" },
    { "from": "Group", "to": "BalanceSheet", "type": "composition", "label": "balances", "ends": ["1", "1"] },
    { "from": "BalanceSheet", "to": "Debt", "type": "dependency", "label": "creates" }
  ],
  "steps": [
    {
      "show": ["Expense", "Group", "User"],
      "focus": ["Group->User", "Group->Expense"],
      "caption": "A group shares its members with other groups (hollow diamond) and owns its expenses (filled diamond)."
    },
    {
      "show": ["Expense", "Group", "User"],
      "focus": ["Expense", "Expense->User"],
      "caption": "An Expense records who paid, the amount and each share. Its constructor refuses shares that don't add up to the amount."
    },
    {
      "show": ["Expense", "Group", "User", "Split", "EqualSplit", "ExactSplit", "PercentSplit"],
      "focus": ["Split", "Group->Split", "EqualSplit->Split", "ExactSplit->Split", "PercentSplit->Split"],
      "caption": "Dividing the bill is the rule that varies, so Group.add takes any Split. Each split class holds only the input it needs."
    },
    {
      "show": ["Expense", "Group", "BalanceSheet", "User", "Split", "Debt", "EqualSplit", "ExactSplit", "PercentSplit"],
      "focus": ["BalanceSheet", "Debt", "Group->BalanceSheet", "BalanceSheet->Debt"],
      "caption": "The group owns one BalanceSheet of running totals between pairs. Asked who owes whom, it returns Debt records."
    }
  ]
}
```

The arrow from `Group` to `Split` is dashed because the group never keeps a split: it receives one as a parameter of `add`, uses it for that one call, and lets it go. Everything the group remembers is a field: its members, its expenses and its sheet.

## The key flow

The flow that matters is adding one expense. Step through Bob paying 100.00 for dinner, split equally among Alice, Bob and Carol, and watch for the moment the group's state first changes:

```sequence-view
{
  "title": "Bob pays 100.00 for dinner, split three ways",
  "participants": [
    { "id": "trip", "label": ":Trip" },
    { "id": "group", "label": ":Group" },
    { "id": "split", "label": ":EqualSplit" },
    { "id": "expense", "label": ":Expense" },
    { "id": "sheet", "label": ":BalanceSheet" }
  ],
  "steps": [
    { "messages": [{ "from": "trip", "to": "group", "label": "add(\"Dinner\", bob, 10000)" }], "caption": "Trip hands over the expense with an EqualSplit of Alice, Bob and Carol. Nothing in the group has changed yet." },
    {
      "messages": [
        { "from": "group", "to": "split", "label": "shares(10000)" },
        { "from": "split", "to": "group", "label": "3334, 3333, 3333", "return": true }
      ],
      "caption": "10000 / 3 rounds down to 3333, a cent short in total. The leftover cent goes to Alice, first in name order."
    },
    { "messages": [{ "from": "group", "to": "group", "label": "requireMember(each user)" }], "caption": "Only the group knows its members, so it checks the payer and everyone with a share." },
    { "messages": [{ "from": "group", "to": "expense", "label": "new Expense(..., shares)", "create": true }], "caption": "The constructor checks that the shares add up to 10000 and none is negative. An unbalanced Expense can't exist." },
    { "messages": [{ "from": "group", "to": "sheet", "label": "add(expense)" }], "caption": "Only now does anything change: the group keeps the expense in its history and hands it to the balance sheet." },
    {
      "messages": [
        { "from": "sheet", "to": "sheet", "label": "owe(alice, bob, 3334)" },
        { "from": "sheet", "to": "sheet", "label": "owe(carol, bob, 3333)" }
      ],
      "caption": "Bob's own share is no debt. Alice and Carol now owe Bob their shares, and a second owe call writes each mirror cell."
    },
    { "messages": [{ "from": "group", "to": "trip", "label": "expense", "return": true }], "caption": "The group returns the expense, and Trip prints the three shares." }
  ]
}
```

Every check comes before the first write. The split, the membership check and the `Expense` constructor can each refuse, and all three run before the group touches its expense list or its sheet. So a refused expense leaves no trace: there is never an expense whose debts were posted but which is missing from the history, or the other way round.

## The code

Here is the whole solution, one file per type. The tabs start with the small types, so each file uses only types you've already seen. Spend the most time in `Split.java`, which holds the rounding rule, and `Group.java`, which holds the order of checks and writes. `Trip` is the driver: it runs a scripted trip and prints what happens.

```java title="User.java"
public record User(String name) implements Comparable<User> {
    public int compareTo(User other) {
        return name.compareTo(other.name);
    }

    @Override
    public String toString() {
        return name;
    }
}
```

```java title="Debt.java"
public record Debt(User from, User to, long cents) {}
```

```java title="Expense.java"
import java.util.Collections;
import java.util.Map;
import java.util.TreeMap;

public record Expense(String title, User payer, long amount,
                      Map<User, Long> shares) {
    public Expense {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }
        long sum = 0;
        for (long share : shares.values()) {
            if (share < 0) {
                throw new IllegalArgumentException("a share is negative");
            }
            sum += share;
        }
        if (sum != amount) {
            throw new IllegalArgumentException(
                    "shares add up to " + sum + " cents, not " + amount);
        }
        shares = Collections.unmodifiableMap(new TreeMap<>(shares));
    }
}
```

```java title="Split.java"
import java.util.Map;
import java.util.TreeMap;

public interface Split {
    // Each user's share of total, in cents.
    Map<User, Long> shares(long total);

    // Shares rounded down can fall a few cents short of total. Hand the
    // missing cents out one each, in name order, so they add up exactly.
    static Map<User, Long> spreadLeftover(Map<User, Long> floors, long total) {
        Map<User, Long> shares = new TreeMap<>(floors);
        long left = total;
        for (long share : shares.values()) {
            left -= share;
        }
        for (Map.Entry<User, Long> entry : shares.entrySet()) {
            if (left == 0) {
                break;
            }
            entry.setValue(entry.getValue() + 1);
            left--;
        }
        return shares;
    }
}
```

```java title="EqualSplit.java"
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

public class EqualSplit implements Split {
    private final Set<User> users;

    public EqualSplit(User... users) {
        this.users = Set.of(users); // refuses the same user twice
    }

    public Map<User, Long> shares(long total) {
        Map<User, Long> floors = new TreeMap<>();
        for (User user : users) {
            floors.put(user, total / users.size()); // rounds down
        }
        return Split.spreadLeftover(floors, total);
    }
}
```

```java title="ExactSplit.java"
import java.util.Map;
import java.util.TreeMap;

public class ExactSplit implements Split {
    private final Map<User, Long> amounts;

    public ExactSplit(Map<User, Long> amounts) {
        this.amounts = new TreeMap<>(amounts);
    }

    // total goes unused: Expense checks that the amounts add up to it.
    public Map<User, Long> shares(long total) {
        return new TreeMap<>(amounts);
    }
}
```

```java title="PercentSplit.java"
import java.util.Map;
import java.util.TreeMap;

public class PercentSplit implements Split {
    private final Map<User, Integer> percents;

    public PercentSplit(Map<User, Integer> percents) {
        int sum = 0;
        for (int percent : percents.values()) {
            sum += percent;
        }
        if (sum != 100) {
            throw new IllegalArgumentException(
                    "percents add up to " + sum + ", not 100");
        }
        this.percents = new TreeMap<>(percents);
    }

    public Map<User, Long> shares(long total) {
        Map<User, Long> floors = new TreeMap<>();
        percents.forEach((user, percent) ->
                floors.put(user, total * percent / 100)); // rounds down
        return Split.spreadLeftover(floors, total);
    }
}
```

```java title="BalanceSheet.java"
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class BalanceSheet {
    // owes.get(a).get(b) is what a owes b, in cents; minus means b owes a.
    private final Map<User, Map<User, Long>> owes = new TreeMap<>();

    void add(Expense expense) {
        User payer = expense.payer();
        expense.shares().forEach((user, share) -> {
            if (!user.equals(payer)) {
                owe(user, payer, share);  // user owes the payer their share
                owe(payer, user, -share); // the mirror cell says the opposite
            }
        });
    }

    private void owe(User from, User to, long cents) {
        owes.computeIfAbsent(from, u -> new TreeMap<>())
                .merge(to, cents, Long::sum);
    }

    public List<Debt> debts() {
        List<Debt> debts = new ArrayList<>();
        owes.forEach((from, row) -> row.forEach((to, cents) -> {
            if (cents > 0) {
                debts.add(new Debt(from, to, cents));
            }
        }));
        return debts;
    }
}
```

```java title="Group.java"
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class Group {
    private final String name;
    private final Set<User> members;
    private final List<Expense> expenses = new ArrayList<>();
    private final BalanceSheet balances = new BalanceSheet();

    public Group(String name, User... members) {
        this.name = name;
        this.members = Set.of(members);
    }

    // Every check runs before the first write, so a refused expense
    // leaves the group exactly as it was.
    public Expense add(String title, User payer, long amount, Split split) {
        Map<User, Long> shares = split.shares(amount);
        requireMember(payer);
        shares.keySet().forEach(this::requireMember);
        Expense expense = new Expense(title, payer, amount, shares);
        expenses.add(expense);
        balances.add(expense);
        return expense;
    }

    public List<Expense> expenses() {
        return List.copyOf(expenses);
    }

    public List<Debt> debts() {
        return balances.debts();
    }

    private void requireMember(User user) {
        if (!members.contains(user)) {
            throw new IllegalArgumentException(user + " is not in " + name);
        }
    }
}
```

```java title="Trip.java"
import java.util.Map;
import java.util.StringJoiner;
import java.util.function.Supplier;

public class Trip {
    static String money(long cents) {
        return String.format("%d.%02d", cents / 100, cents % 100);
    }

    // The whole call, split included, runs inside the try.
    static void tryAdd(Supplier<Expense> add) {
        try {
            Expense e = add.get();
            StringJoiner shares = new StringJoiner(", ");
            e.shares().forEach((user, cents) ->
                    shares.add(user + " " + money(cents)));
            System.out.println(e.title() + ": " + e.payer() + " paid "
                    + money(e.amount()) + ", shares " + shares);
        } catch (IllegalArgumentException ex) {
            System.out.println("refused: " + ex.getMessage());
        }
    }

    public static void main(String[] args) {
        User alice = new User("Alice");
        User bob = new User("Bob");
        User carol = new User("Carol");
        User dan = new User("Dan");
        Group goa = new Group("Goa trip", alice, bob, carol);

        tryAdd(() -> goa.add("Dinner", bob, 10_000,
                new EqualSplit(alice, bob, carol)));
        tryAdd(() -> goa.add("Hotel", alice, 24_000,
                new PercentSplit(Map.of(alice, 50, bob, 25, carol, 25))));
        tryAdd(() -> goa.add("Groceries", carol, 4_500,
                new ExactSplit(Map.of(alice, 1_000L, bob, 2_000L, carol, 1_500L))));
        tryAdd(() -> goa.add("Museum", alice, 6_000,
                new ExactSplit(Map.of(alice, 2_000L, bob, 2_000L, carol, 1_500L))));
        tryAdd(() -> goa.add("Boat", bob, 9_000,
                new PercentSplit(Map.of(alice, 50, bob, 30, carol, 30))));
        tryAdd(() -> goa.add("Taxi", dan, 1_200, new EqualSplit(alice, dan)));
        tryAdd(() -> goa.add("Paid back", carol, 2_000,
                new ExactSplit(Map.of(alice, 2_000L))));

        for (Debt debt : goa.debts()) {
            System.out.println(debt.from() + " owes " + debt.to() + " "
                    + money(debt.cents()));
        }
    }
}
```

```text title="Output"
Dinner: Bob paid 100.00, shares Alice 33.34, Bob 33.33, Carol 33.33
Hotel: Alice paid 240.00, shares Alice 120.00, Bob 60.00, Carol 60.00
Groceries: Carol paid 45.00, shares Alice 10.00, Bob 20.00, Carol 15.00
refused: shares add up to 5500 cents, not 6000
refused: percents add up to 110, not 100
refused: Dan is not in Goa trip
Paid back: Carol paid 20.00, shares Alice 20.00
Bob owes Alice 26.66
Carol owes Alice 30.00
Carol owes Bob 13.33
```

Trace the output back to the code:

- **Dinner**: `EqualSplit` gives each person `10000 / 3`, which rounds down to 3333 and leaves the total a cent short. `spreadLeftover` hands that cent to the first person in name order, so Alice pays 33.34 and the three shares add up to exactly 100.00. No cent is lost and none is invented. The rule is a static method on `Split`, so both splits that round down share one copy of it.
- **Museum**: the exact amounts add up to 55.00 on a 60.00 bill. `ExactSplit` passes them through untouched, and the `Expense` constructor refuses them. Nothing had been written yet, so the museum leaves no trace in the debts.
- **Boat**: 50 + 30 + 30 is 110, so `PercentSplit`'s constructor refuses before the group even sees the expense. That is why `tryAdd` takes a lambda: the whole call, `new PercentSplit(...)` included, runs inside its `try`.
- **Taxi**: Dan isn't a member, so `requireMember` refuses him before any `Expense` is built.
- **Paid back**: paying a friend back needs no new class. It is a 20.00 expense that Carol paid and that is all Alice's share, so Alice now owes Carol 20.00, which cancels 20.00 of Carol's debt to Alice.
- **The debts**: Alice owed Bob 33.34 for dinner, then Bob owed Alice 60.00 for the hotel. The sheet nets the pair into one line: Bob owes Alice 26.66.

That netting comes from how the sheet stores a pair: twice, as plus in one cell and minus in its mirror. When Bob owes Alice 60.00, `owes[Bob][Alice]` grows by 6000 and `owes[Alice][Bob]` shrinks by 6000. It costs a second write, but netting then needs no special case: the hotel took Alice's cell from 33.34 straight to minus 26.66, and `debts()` prints only the positive cells. In `owe`, `computeIfAbsent` creates a user's row the first time they appear, and `merge` adds the cents to whatever the cell already held.

Three smaller choices keep the money safe. `BalanceSheet.add` has no access modifier, so only code in the same package can call it; in a real project the group and its sheet share a package and the screens live elsewhere, so balances change only through `Group.add`, after every check. `Expense` checks its data in a compact constructor, the record's constructor that runs before its fields are set, and stores its own unmodifiable copy of the shares, so nobody can change one after the check. And every map is a `TreeMap` keyed by `User`, which compares by name, so "the first person" and the order of the debts are the same on every run. That matters more than it looks: `Map.of` and `Set.of`, which `Trip` and `EqualSplit` use, can hand back their entries in a different order on every run, so without the `TreeMap` the odd cent could land on a different friend each time.

> [!NOTE]
> Cents turn into "33.34" only in `Trip.money`, at the edge where text is printed. Inside the model every amount is a `long`, and every sum is exact.

## Why the design holds up

Each choice answers a pressure the requirements named:

| Pressure | Answer | Idea |
| --- | --- | --- |
| New ways to split keep arriving | `Group.add` takes a `Split` and never names a split class | Strategy |
| Every expense must add up, to the cent | `Expense`'s constructor checks it once, for every split type | An invariant |
| Rounding must give the same answer every time | One rule in `Split.spreadLeftover`, over a map in name order | One rule, one place |
| A refused expense must leave no trace | `Group.add` runs every check before its first write | Validate, then change |
| Amounts must be exact | `long` cents everywhere, formatted only when printed | No `double` for money |

And the trade-offs you accepted, worth saying before the interviewer asks:

- **Alice always gets the odd cent.** Name order is simple and repeatable, but over many dinners the same friend pays a few extra cents. Giving the cent to the payer, or rotating it, is a product decision, and it would change one method.
- **Percentages are whole numbers.** A three-way 33.33% split needs hundredths of a percent: the same code, with 10,000 in place of 100.
- **Balances are running totals.** Reading them is instant, but editing an expense means adding its reverse and then the new version. Because the group keeps every `Expense`, the sheet could also be rebuilt from the history.
- **One phone at a time.** Two friends adding expenses at once would race on the sheet's maps, like the parking lot's gates. Making `Group`'s public methods synchronized is the same fix.

## What the interviewer asks next

### "Bob owes Alice and Carol owes Bob. Can the app suggest fewer payments?"

The trip ended with three debts, but money only has to flow from people who owe overall to people who are owed overall. So start from each person's net: what they are owed minus what they owe. Alice is owed 26.66 + 30.00, a net of plus 56.66. Bob owes 26.66 and is owed 13.33, so minus 13.33. Carol owes 30.00 + 13.33, so minus 43.33. The nets always add up to zero, because every cent someone owes, someone else is owed.

Then settle greedily: pair the person owed the most with the person who owes the most, have one pay the other the smaller of their two amounts, and repeat. Two `PriorityQueue`s do the picking; a priority queue always hands back the element its comparator puts first, which here is the biggest amount. Run it on the trip's nets:

```java title="Simplify.java"
import java.util.Comparator;
import java.util.PriorityQueue;

public class Simplify {
    record Balance(String name, long cents) {}

    // Biggest first; equal amounts in name order, so every run agrees.
    static final Comparator<Balance> BIGGEST = Comparator
            .comparingLong(Balance::cents).reversed().thenComparing(Balance::name);

    public static void main(String[] args) {
        PriorityQueue<Balance> owed = new PriorityQueue<>(BIGGEST);
        PriorityQueue<Balance> owing = new PriorityQueue<>(BIGGEST);
        owed.add(new Balance("Alice", 5_666)); // the nets from the trip
        owing.add(new Balance("Bob", 1_333));
        owing.add(new Balance("Carol", 4_333));
        while (!owed.isEmpty()) {
            Balance to = owed.poll(), from = owing.poll();
            long pay = Math.min(to.cents(), from.cents());
            System.out.printf("%s pays %s %d.%02d%n",
                    from.name(), to.name(), pay / 100, pay % 100);
            if (to.cents() > pay) {
                owed.add(new Balance(to.name(), to.cents() - pay));
            }
            if (from.cents() > pay) {
                owing.add(new Balance(from.name(), from.cents() - pay));
            }
        }
    }
}
```

```text title="Output"
Carol pays Alice 43.33
Bob pays Alice 13.33
```

Three payments became two: Carol pays Alice directly instead of sending 13.33 through Bob. Each payment settles at least one person in full, so `n` people never need more than `n - 1` payments.

Ties are where determinism breaks. If two people are owed the same amount and the loop takes whichever a `HashMap` returns first, the choice rests on an order Java never promised, and two phones can suggest different payments for the same balances. The comparator breaks ties by name, so the order the balances were added in doesn't matter. Greedy is not always the fewest payments possible: the true minimum means finding subgroups whose balances cancel exactly, a search that grows exponentially with the group (the problem is NP-hard), so interviewers expect greedy and the `n - 1` bound.

In the design, `BalanceSheet` gains `net(User)`, minus the sum of that user's row, and the loop becomes a `simplify()` method that returns `List<Debt>` instead of printing. Nothing that records expenses changes: simplifying is a second way to read the same balances, which is why the real app offers it as a group setting.

### "Some friends paid in rupees, some in dollars."

Now a bare `long` is dangerous, because 500 rupees and 500 dollars are both `500_00`, and nothing stops code from adding them. The amount becomes a small record that carries its currency and refuses to add a different one:

```java title="Currencies.java"
import java.util.Currency;

public class Currencies {
    // An amount in the currency's smallest unit: cents, paise, or whole yen.
    record Money(long minor, Currency currency) {
        Money plus(Money other) {
            if (!currency.equals(other.currency)) {
                throw new IllegalArgumentException(
                        "can't add " + other.currency + " to " + currency);
            }
            return new Money(minor + other.minor, currency);
        }
    }

    public static void main(String[] args) {
        Currency inr = Currency.getInstance("INR");
        Currency jpy = Currency.getInstance("JPY");
        System.out.println("INR decimals: " + inr.getDefaultFractionDigits());
        System.out.println("JPY decimals: " + jpy.getDefaultFractionDigits());
        Money hotel = new Money(1_200_000, inr); // Rs 12,000.00
        System.out.println(hotel.plus(new Money(45_000, inr)));
        hotel.plus(new Money(3_000, Currency.getInstance("USD")));
    }
}
```

```text title="Output"
INR decimals: 2
JPY decimals: 0
Money[minor=1245000, currency=INR]
Exception in thread "main" java.lang.IllegalArgumentException: can't add USD to INR
```

The yen has no smaller unit, so "divide by 100 to print" is itself a currency rule: read the number of decimals from `Currency`, never hard-code it. In the design, `Expense` gets a currency and `Group` keeps one `BalanceSheet` per currency, so Bob can owe Alice 26.66 dollars and 500.00 rupees at once. Converting happens only when someone settles, at that day's rate, rounded once. Converting each expense as it was entered would bake in old rates and add a rounding error per expense.

## Common mistakes

The first two are the `double` trap, once in a balance and once in validation. The third shows that a `long` alone isn't enough.

```predict-output
{
  "title": "Settled up, but not zero",
  "code": [
    "double owes = 0; // what Bob owes Alice",
    "owes += 10.10;   // his share of lunch",
    "owes += 20.20;   // his share of the taxi",
    "owes -= 30.30;   // he pays her back in full",
    "System.out.println(owes);",
    "System.out.println(owes == 0);"
  ],
  "options": ["0.0, then true", "-3.552713678800501E-15, then false", "0.00, then true"],
  "answer": 1,
  "output": ["-3.552713678800501E-15", "false"],
  "why": "10.10 and 20.20 have no exact double, so their sum is a hair under 30.30. Bob paid in full, yet his balance isn't zero, so the app never shows him settled."
}
```

```predict-output
{
  "title": "Percentages that make 100",
  "code": [
    "double[] parts = {0.7, 0.2, 0.1}; // 70%, 20% and 10%",
    "double sum = 0;",
    "for (double part : parts) {",
    "    sum += part;",
    "}",
    "System.out.println(sum == 1.0 ? \"accepted\" : \"refused: \" + sum);"
  ],
  "options": ["accepted", "refused: 0.9999999999999999", "refused: 1.0"],
  "answer": 1,
  "output": ["refused: 0.9999999999999999"],
  "why": "Each part is stored slightly off and the errors don't cancel, so a valid split fails validation. Added as 0.1, 0.2, 0.7 the sum happens to be 1.0. Whole-number percents are exact."
}
```

```predict-output
{
  "title": "Dividing 100.00 three ways, in cents",
  "code": [
    "long total = 10_000; // cents",
    "long share = total / 3;",
    "System.out.println(share + \" each\");",
    "System.out.println(3 * share + \" collected\");"
  ],
  "options": ["3333 each, then 9999 collected", "3334 each, then 10002 collected", "3333 each, then 10000 collected"],
  "answer": 0,
  "output": ["3333 each", "9999 collected"],
  "why": "A long is exact, but integer division drops the remainder, so one cent of the bill is never charged. That is why spreadLeftover hands the 10000 % 3 = 1 leftover cent to Alice."
}
```

## Key takeaways

- Ask how the odd cent is shared before you model: with money, every answer is a rule the code keeps on every expense.
- Hold money as a `long` count of the smallest unit and format it only when printing; a `double` drifts, so settled balances aren't zero and valid percentages fail.
- Round each share down, then hand out the leftover cents by one fixed rule, so the shares always add up to the total and every run gives the same answer.
- Put each split type behind one `Split` interface, so a new way to split is a new class and `Group` never changes.
- Give each rule to the object that has its data, and check "shares add up to the amount" in `Expense`'s constructor, so it holds for every split type.
- Simplify debts from each person's net balance, greedily, with ties broken by name, in at most `n - 1` payments.

## Test your knowledge

```lesson-check
{
  "id": "oop-68-sum-check",
  "label": "Quick check",
  "question": "Why does Expense's constructor, rather than each Split class, check that the shares add up to the amount?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Because a Split class isn't allowed to throw exceptions", "feedback": "No. PercentSplit throws when its percentages don't make 100. The sum check sits in Expense for coverage, not because of a ban." },
    { "id": "b", "text": "So one check covers every split type, including ones added later", "feedback": "Correct. No Expense can be built with unbalanced shares, whichever Split produced them." },
    { "id": "c", "text": "Because only exact splits can produce shares that don't add up", "feedback": "No. A buggy new split, or an equal split with nobody in it, produces wrong shares too, and the same check catches them." }
  ]
}
```

```lesson-check
{
  "id": "oop-68-odd-cent",
  "label": "Quick check",
  "question": "Bob pays 100.00 for dinner, split equally among Alice, Bob and Carol. What shares does the design record?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "33.33 each, and the missing cent is written off", "feedback": "No. Those shares add up to 99.99, so Expense refuses them. The leftover cent has to go to someone." },
    { "id": "b", "text": "33.333... each, kept in a double for accuracy", "feedback": "No. A double can't hold a third exactly, and its errors leave balances that never reach zero." },
    { "id": "c", "text": "Alice 33.34, Bob 33.33 and Carol 33.33", "feedback": "Correct. Each share rounds down to 3333 cents, and the leftover cent goes to the first person in name order." }
  ]
}
```

```lesson-check
{
  "id": "oop-68-simplify",
  "label": "Quick check",
  "question": "The app should suggest fewer payments. Which approach fits the design?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Read each user's net balance, then repeatedly pair the biggest creditor with the biggest debtor, ties broken by name", "feedback": "Correct. It is a second way to read the same balances, so nothing that records expenses changes, and every run agrees." },
    { "id": "b", "text": "Teach every Split class to produce simplified shares", "feedback": "No. A split divides one bill; simplifying works on the totals across every bill." },
    { "id": "c", "text": "Run the greedy loop over a HashMap of balances, in whatever order it returns them", "feedback": "No. A HashMap promises no order, so equal balances could be paired differently on two phones. Break ties by a fixed rule." }
  ]
}
```
