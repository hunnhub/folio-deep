---
title: "Vending Machine"
description: "A full vending machine design: stock, coins, change and four states. How the State pattern absorbs behaviour that depends on a mode, and how the design takes refunds, cards and restocking."
section: "LLD Interviews"
order: 63
---

A vending machine sounds like the easy question in a design round: take money, drop a snack. Then the interviewer starts asking. What happens when someone pays ₹20 for ₹15 chips and the machine holds no ₹5 coin? What if the chips sold out a second ago? What if everything is sold out and a coin goes in anyway? Each answer depends on what the machine is doing at that moment, and that is the pressure this case study adds: behaviour that depends on a mode.

[Lesson 57](/learn/oop-java/57-state) built the heart of this machine with the State pattern: Idle, HasMoney and Dispensing, each a class, with one button that means something different in each. Here you finish it, with real stock, real coins, change and a fourth state, OutOfStock. You'll build it in the order [lesson 61](/learn/oop-java/61-the-lld-interview) lays out for a machine-coding round: requirements, model, key flow, code, then the follow-ups.

> [!IDEA]
> A vending machine is a state machine that holds money: let each state decide what an event means, and check everything before changing anything, so a refused action never costs the customer a coin.

## Requirements

The first five minutes go to questions, because "design a vending machine" hides choices that change the classes. Ask them, and write the answers where the interviewer can see them. These are the answers this design assumes:

| Question | Answer assumed here |
| --- | --- |
| How does a customer pick a product? | Each slot has a code, such as A1, holding one product at one price, and a count. |
| Which money does it take? | ₹1, ₹5, ₹10 and ₹20 coins. No notes, no cards yet. |
| Does it give change? | Yes, from the coins it holds. If it can't, it refuses the sale and keeps the credit, the money inserted so far. |
| How many items per sale? | One. Whatever credit is left over comes back as change. |
| What if the chosen product is sold out? | It says so, and the customer picks another. |
| What if everything is sold out? | It refuses coins until someone restocks it. |
| Can the customer cancel? Pay by card? Who restocks? | Not now. These are the follow-ups. |
| How many customers at once? | One: there is one keypad. |

Three of these answers shape the design more than the rest. A sale can be refused after the money is in, when there's no change, so the machine has to check everything before it changes anything. "Sold out" means two different things: one empty slot is a check inside a sale, but an empty machine is a mode of its own, because then every event behaves differently. And the list of coins matters more than it looks, for a reason the change code will show.

- **In scope:** inserting coins, picking a product by code, dropping it, paying change from the machine's own coins, sold-out slots, and a machine with nothing left.
- **Out of scope for now:** refunds, card payment and restocking (the follow-ups), notes, the display hardware, and more than one customer at a time.

## The model

Next, turn the requirements into classes. Lesson 61's method is to read them again and pull out the nouns and the verbs. Nouns that hold data or rules become classes, and verbs become methods on the class that owns the data they change.

| In the requirements | Becomes | Why |
| --- | --- | --- |
| the machine | `VendingMachine` | the one object the customer talks to |
| a product and its price | `Product`, a record | a value that never changes once made |
| slots and their counts | `Inventory` | it alone changes counts, so none goes below zero |
| a coin | `Coin`, an enum | only four coins exist, so no other value can go in |
| the coins inside, change | `CoinBox` | it pays change all or nothing |
| the credit so far | a `long` field on the machine | a number with no rules of its own |
| waiting, paid, dropping, sold out | `State` and four classes | the modes, as in lesson 57 |
| insert, select, take | `insertCoin`, `select`, `takeItem` | customer events, passed to the current state |

Two choices in that table are worth saying out loud. `Inventory` and `CoinBox` are classes rather than maps inside the machine, because each one guards a rule: a count can't go negative, and coins can't leave the box unless the whole change is paid. One rule per small class is the single responsibility principle ([lesson 39](/learn/oop-java/39-single-responsibility)) at work. And money is a `long` count of paise, so ₹15 is exactly 1500 and sums never drift; the first card under Common mistakes shows what `double` does instead.

Step through the class diagram as it grows. Each step adds one group of classes:

```class-diagram
{
  "title": "The vending machine, built up from its nouns",
  "types": [
    { "name": "Inventory", "at": [0, 0], "members": ["+ find(String code) : Optional", "+ inStock(String code) : boolean", "+ take(String code) : void", "+ isEmpty() : boolean"] },
    { "name": "VendingMachine", "at": [1, 0], "members": ["- state : State", "- credit : long", "+ insertCoin(Coin coin) : void", "+ select(String code) : void", "+ takeItem() : void", "~ setState(State next) : void"] },
    { "name": "CoinBox", "at": [2, 0], "members": ["+ add(Coin coin, int count) : void", "+ change(long amount) : Optional"] },
    { "name": "Coin", "kind": "enum", "at": [3, 0], "members": ["TWENTY, TEN, FIVE, ONE", "+ paise : long"] },
    { "name": "State", "kind": "interface", "at": [1, 1], "members": ["+ insertCoin(m, coin) : void", "+ select(m, code) : void", "+ takeItem(m) : void"] },
    { "name": "Idle", "at": [0, 2] },
    { "name": "HasMoney", "at": [1, 2] },
    { "name": "Dispensing", "kind": "record", "at": [2, 2], "members": ["- product : Product"] },
    { "name": "OutOfStock", "at": [3, 2] }
  ],
  "relations": [
    { "from": "VendingMachine", "to": "Inventory", "type": "aggregation", "label": "stock" },
    { "from": "VendingMachine", "to": "CoinBox", "type": "aggregation", "label": "coins" },
    { "from": "CoinBox", "to": "Coin", "type": "association", "label": "counts" },
    { "from": "VendingMachine", "to": "State", "type": "association", "label": "state" },
    { "from": "Idle", "to": "State", "type": "implements" },
    { "from": "HasMoney", "to": "State", "type": "implements" },
    { "from": "Dispensing", "to": "State", "type": "implements" },
    { "from": "OutOfStock", "to": "State", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["VendingMachine", "Inventory", "CoinBox", "Coin"],
      "caption": "The data first. The machine is handed its stock and its coins (hollow diamonds: parts passed in), and each part guards its own rule."
    },
    {
      "show": ["VendingMachine", "Inventory", "CoinBox", "Coin", "State"],
      "focus": ["State", "VendingMachine->State"],
      "caption": "The modes go behind one interface, with a method per customer event. The machine keeps its current State in a field."
    },
    {
      "show": ["VendingMachine", "Inventory", "CoinBox", "Coin", "State", "Idle", "HasMoney", "Dispensing"],
      "focus": ["Idle", "HasMoney", "Dispensing"],
      "caption": "Lesson 57's three states, now with a coin and a product code in their events. Dispensing remembers the product it drops."
    },
    {
      "show": ["VendingMachine", "Inventory", "CoinBox", "Coin", "State", "Idle", "HasMoney", "Dispensing", "OutOfStock"],
      "focus": ["OutOfStock", "OutOfStock->State"],
      "caption": "OutOfStock is the one new state. Once nothing is left to sell, it hands back every coin."
    }
  ]
}
```

Read it from the machine outward. The machine holds three things, its stock, its coins and its current state, and does all its work through them. It names concrete states only in its constructor, to pick the first one; after that, the states pick each other.

## The key flow

The modes and the events between them are the core of this design, so the key flow is a state machine. Each arrow is a transition, labelled with the event that causes it. A condition in square brackets, such as `[stock left]`, is a guard: the transition happens only when it is true. Step through the scenario the code below runs, one customer and then the last sale:

```state-machine
{
  "title": "Four states, and the events that move between them",
  "states": [
    { "id": "idle", "label": "Idle", "at": [0, 0] },
    { "id": "hasMoney", "label": "HasMoney", "at": [1, 0] },
    { "id": "outOfStock", "label": "OutOfStock", "at": [0, 1] },
    { "id": "dispensing", "label": "Dispensing", "at": [1, 1] }
  ],
  "initial": "idle",
  "transitions": [
    { "from": "idle", "to": "idle", "label": "select()" },
    { "from": "idle", "to": "hasMoney", "label": "insertCoin()" },
    { "from": "hasMoney", "to": "hasMoney", "label": "insertCoin()" },
    { "from": "hasMoney", "to": "dispensing", "label": "select() [checks pass]" },
    { "from": "dispensing", "to": "dispensing", "label": "insertCoin()" },
    { "from": "dispensing", "to": "idle", "label": "takeItem() [stock left]", "labelAt": 0.32 },
    { "from": "dispensing", "to": "outOfStock", "label": "takeItem() [none left]" },
    { "from": "outOfStock", "to": "outOfStock", "label": "insertCoin()" }
  ],
  "steps": [
    { "state": "idle", "via": "idle->idle", "caption": "The machine starts Idle. A press with no money only asks for coins, and nothing changes." },
    { "state": "hasMoney", "via": "idle->hasMoney", "caption": "The first coin goes into the coin box, the credit becomes ₹10, and Idle moves the machine to HasMoney." },
    { "state": "hasMoney", "via": "hasMoney->hasMoney", "caption": "More coins add credit. A press that is short of money, sold out or lacking change is refused here, and changes nothing." },
    { "state": "dispensing", "via": "hasMoney->dispensing", "caption": "A press that passes every check drops the item, pays the change and moves the machine on." },
    { "state": "dispensing", "via": "dispensing->dispensing", "caption": "While the item waits in the tray, a coin comes straight back. One sale at a time." },
    { "state": "idle", "via": "dispensing->idle", "caption": "Taking the item with stock left returns the machine to Idle for the next customer." },
    { "state": "outOfStock", "via": "dispensing->outOfStock", "caption": "Later, the last cola is taken. Dispensing sees an empty inventory and picks OutOfStock instead of Idle." },
    { "state": "outOfStock", "via": "outOfStock->outOfStock", "caption": "Every coin now comes straight back. The machine never takes money it can't turn into a snack." }
  ]
}
```

Every refusal leaves the machine exactly where it was. Only two things ever move money or stock: a coin accepted in Idle or HasMoney, and a `select` that passes every check in HasMoney. That second one is the move to get right, so here it is as a sequence of calls. Step through the press of A1 with ₹20 of credit for ₹15 chips:

```sequence-view
{
  "title": "select(\"A1\") in HasMoney: every check before the first change",
  "participants": [
    { "id": "shop", "label": ":SnackShop" },
    { "id": "vm", "label": ":VendingMachine" },
    { "id": "hm", "label": ":HasMoney" },
    { "id": "inv", "label": ":Inventory" },
    { "id": "box", "label": ":CoinBox" }
  ],
  "steps": [
    {
      "messages": [
        { "from": "shop", "to": "vm", "label": "select(\"A1\")" },
        { "from": "vm", "to": "hm", "label": "select(m, \"A1\")" }
      ],
      "caption": "The machine forwards the press to its current state, HasMoney, exactly as in lesson 57."
    },
    {
      "messages": [
        { "from": "hm", "to": "inv", "label": "find(\"A1\")" },
        { "from": "inv", "to": "hm", "label": "Product(Chips, 1500)", "return": true },
        { "from": "hm", "to": "inv", "label": "inStock(\"A1\")" },
        { "from": "inv", "to": "hm", "label": "true", "return": true }
      ],
      "caption": "HasMoney checks that the code is real and the slot isn't empty. A failure would print why and return."
    },
    {
      "messages": [
        { "from": "hm", "to": "vm", "label": "credit()" },
        { "from": "vm", "to": "hm", "label": "2000", "return": true }
      ],
      "caption": "2000 paise of credit covers the 1500 price, so 500 paise must come back as change."
    },
    {
      "messages": [
        { "from": "hm", "to": "box", "label": "change(500)" },
        { "from": "box", "to": "hm", "label": "[FIVE]", "return": true }
      ],
      "caption": "The last check and the first change in one call: the box takes coins out only if it can pay all 500."
    },
    {
      "messages": [
        { "from": "hm", "to": "inv", "label": "take(\"A1\")" },
        { "from": "hm", "to": "vm", "label": "clearCredit()" }
      ],
      "caption": "With the change secured, the chips leave the slot and the credit is spent."
    },
    {
      "messages": [{ "from": "hm", "to": "vm", "label": "setState(new Dispensing(p))" }],
      "caption": "HasMoney picks the next state, so the next coin or press meets Dispensing."
    }
  ]
}
```

The order is the design: every check comes before the first change. `CoinBox.change` sits on the line between them because it is both. It either finds the full change and takes those coins out, or takes nothing and says so. If the chips dropped first and the change failed after, the customer would be ₹5 short with no way to get it back.

> [!INTERVIEW]
> Say the order out loud while you write `select`: stock, then credit, then change, and only then take anything. The no-change question exists to see whether a failure halfway through can cost the customer money.

## The code

Here is the whole machine, a file per type. Start with `VendingMachine`, click through the four states, then the classes that hold the stock and the coins. `SnackShop` runs the scenario from the state machine above.

```java title="VendingMachine.java"
public class VendingMachine {
    private final Inventory inventory;
    private final CoinBox coins;
    private State state;
    private long credit;

    public VendingMachine(Inventory inventory, CoinBox coins) {
        this.inventory = inventory;
        this.coins = coins;
        this.state = inventory.isEmpty() ? new OutOfStock() : new Idle();
    }

    public void insertCoin(Coin coin) {
        state.insertCoin(this, coin);
    }

    public void select(String code) {
        state.select(this, code);
    }

    public void takeItem() {
        state.takeItem(this);
    }

    // Package-private from here on: for the states, not for customers.
    void setState(State next) {
        state = next;
    }

    Inventory inventory() {
        return inventory;
    }

    CoinBox coins() {
        return coins;
    }

    long credit() {
        return credit;
    }

    void addCredit(Coin coin) {
        coins.add(coin, 1);
        credit += coin.paise;
        System.out.println("Credit " + Money.rs(credit));
    }

    void clearCredit() {
        credit = 0;
    }
}
```

```java title="State.java"
public interface State {
    void insertCoin(VendingMachine m, Coin coin);
    void select(VendingMachine m, String code);
    void takeItem(VendingMachine m);
}
```

```java title="Idle.java"
public class Idle implements State {
    public void insertCoin(VendingMachine m, Coin coin) {
        m.addCredit(coin);
        m.setState(new HasMoney());
    }

    public void select(VendingMachine m, String code) {
        System.out.println("Insert coins first");
    }

    public void takeItem(VendingMachine m) {
        System.out.println("The tray is empty");
    }
}
```

```java title="HasMoney.java"
import java.util.List;
import java.util.Optional;

public class HasMoney implements State {
    public void insertCoin(VendingMachine m, Coin coin) {
        m.addCredit(coin);
    }

    public void select(VendingMachine m, String code) {
        Optional<Product> found = m.inventory().find(code);
        if (found.isEmpty()) {
            System.out.println("No product at " + code);
            return;
        }
        Product product = found.get();
        if (!m.inventory().inStock(code)) {
            System.out.println(product.name() + " is sold out, pick another");
        } else if (m.credit() < product.price()) {
            long missing = product.price() - m.credit();
            System.out.println("Insert " + Money.rs(missing) + " more");
        } else {
            sell(m, code, product);
        }
    }

    private void sell(VendingMachine m, String code, Product product) {
        long due = m.credit() - product.price();
        Optional<List<Coin>> change = m.coins().change(due);
        if (change.isEmpty()) {
            System.out.println("Cannot give " + Money.rs(due) + " change");
            return;
        }
        m.inventory().take(code);
        m.clearCredit();
        System.out.println("Dropping " + product.name()
                + ", change " + change.get());
        m.setState(new Dispensing(product));
    }

    public void takeItem(VendingMachine m) {
        System.out.println("Pick a product first");
    }
}
```

```java title="Dispensing.java"
public record Dispensing(Product product) implements State {
    public void insertCoin(VendingMachine m, Coin coin) {
        System.out.println("Busy, returning " + coin);
    }

    public void select(VendingMachine m, String code) {
        System.out.println("Busy, take your " + product.name() + " first");
    }

    public void takeItem(VendingMachine m) {
        System.out.println("Enjoy your " + product.name());
        m.setState(m.inventory().isEmpty() ? new OutOfStock() : new Idle());
    }
}
```

```java title="OutOfStock.java"
public class OutOfStock implements State {
    public void insertCoin(VendingMachine m, Coin coin) {
        System.out.println("Sold out, returning " + coin);
    }

    public void select(VendingMachine m, String code) {
        System.out.println("Sold out");
    }

    public void takeItem(VendingMachine m) {
        System.out.println("The tray is empty");
    }
}
```

```java title="Inventory.java"
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class Inventory {
    private final Map<String, Product> products = new HashMap<>();
    private final Map<String, Integer> counts = new HashMap<>();

    public void add(String code, Product product, int count) {
        products.put(code, product);
        counts.merge(code, count, Integer::sum);
    }

    public Optional<Product> find(String code) {
        return Optional.ofNullable(products.get(code));
    }

    public boolean inStock(String code) {
        return counts.getOrDefault(code, 0) > 0;
    }

    public void take(String code) {
        if (!inStock(code)) {
            throw new IllegalStateException(code + " is sold out");
        }
        counts.merge(code, -1, Integer::sum);
    }

    public boolean isEmpty() {
        return counts.values().stream().allMatch(n -> n == 0);
    }
}
```

```java title="CoinBox.java"
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class CoinBox {
    private final Map<Coin, Integer> counts = new EnumMap<>(Coin.class);

    public void add(Coin coin, int count) {
        counts.merge(coin, count, Integer::sum);
    }

    // Largest coin first. Coins leave the box only if all of amount is paid.
    public Optional<List<Coin>> change(long amount) {
        List<Coin> picked = new ArrayList<>();
        for (Coin coin : Coin.values()) {
            int left = counts.getOrDefault(coin, 0);
            while (left > 0 && amount >= coin.paise) {
                picked.add(coin);
                amount -= coin.paise;
                left--;
            }
        }
        if (amount > 0) {
            return Optional.empty();
        }
        picked.forEach(coin -> counts.merge(coin, -1, Integer::sum));
        return Optional.of(picked);
    }
}
```

```java title="Coin.java"
public enum Coin {
    TWENTY(2_000), TEN(1_000), FIVE(500), ONE(100);

    public final long paise;

    Coin(long paise) {
        this.paise = paise;
    }
}
```

```java title="Product.java"
public record Product(String name, long price) {}
```

```java title="Money.java"
public final class Money {
    private Money() {}

    public static String rs(long paise) {
        return String.format("Rs %d.%02d", paise / 100, paise % 100);
    }
}
```

```java title="SnackShop.java"
public class SnackShop {
    public static void main(String[] args) {
        Inventory stock = new Inventory();
        stock.add("A1", new Product("Chips", 1_500), 1);
        stock.add("B1", new Product("Cola", 2_500), 1);
        CoinBox coins = new CoinBox();
        coins.add(Coin.FIVE, 1);
        VendingMachine machine = new VendingMachine(stock, coins);

        machine.select("A1");
        machine.insertCoin(Coin.TEN);
        machine.select("A1");
        machine.insertCoin(Coin.TEN);
        machine.select("A1");
        machine.insertCoin(Coin.ONE);
        machine.takeItem();

        machine.insertCoin(Coin.TWENTY);
        machine.insertCoin(Coin.TEN);
        machine.select("A1");
        machine.select("B1");
        machine.insertCoin(Coin.FIVE);
        machine.select("B1");
        machine.takeItem();
        machine.insertCoin(Coin.TEN);
    }
}
```

```text title="Output"
Insert coins first
Credit Rs 10.00
Insert Rs 5.00 more
Credit Rs 20.00
Dropping Chips, change [FIVE]
Busy, returning ONE
Enjoy your Chips
Credit Rs 20.00
Credit Rs 30.00
Chips is sold out, pick another
Cannot give Rs 5.00 change
Credit Rs 35.00
Dropping Cola, change [TEN]
Enjoy your Cola
Sold out, returning TEN
```

The first customer gets change from the one ₹5 coin the box started with. The second pays ₹30 for ₹25 cola when the box holds no ₹5 and no ₹1, so the sale is refused and nothing moves. Adding a ₹5 makes the change ₹10, which the box can pay from coins earlier customers put in. A few parts of the code are worth a closer look:

- **The machine still has no `switch`.** Its three public methods forward to the current state, as in lesson 57. Below them sit package-private helpers (no access modifier, so only classes in the same package can call them) that the states use to read the stock, take coins and move the machine on. A customer's code in another package can only insert, select and take.
- **`HasMoney.select` refuses early and sells last.** Each `if` catches one way the press can fail and prints why. Only `sell` changes anything, and only after `change` has succeeded: the sequence view, line for line.
- **`Dispensing` carries the product.** A state can hold data that only exists in its mode, and since that data never changes, `Dispensing` is a record ([lesson 29](/learn/oop-java/29-records)), which can implement an interface like any class. Its `takeItem` makes the one choice lesson 57 predicted for OutOfStock: with nothing left, it moves there instead of to Idle.
- **The small types say what can be missing.** `find` and `change` return an `Optional`, a box that is either empty or holds one value, so the caller has to handle "no such product" and "no change" before it can use the result. `merge(key, n, Integer::sum)` adds `n` to a count, or starts the count at `n` for a new key, and an `EnumMap` is a map whose keys are one enum's constants.
- **`OutOfStock` never touches the coin.** It doesn't call `addCredit`, so the coin never enters the box, and the customer gets it back.
- **`Coin` lists its constants largest first.** `values()` returns enum constants in the order they are declared ([lesson 30](/learn/oop-java/30-enums)), so `CoinBox.change` tries ₹20 before ₹10 without sorting anything.

## Why the design holds up

**State answers the pressure.** Four modes times three events is twelve cells of behaviour, the grid from lesson 57, and each state class holds one row. OutOfStock, the mode lesson 57 left out, cost one new class, one changed line in `Dispensing`, and a choice of starting state in the constructor. `Idle`, `HasMoney` and the machine's three event methods didn't change.

**Each rule has one home.** A count changes only through `Inventory.take`, which refuses to go below zero. Coins leave only through `CoinBox.change`, which pays all or nothing. Credit changes only through the machine's two helpers, and only the states call them. When a number comes out wrong, you know which class to read.

**Greedy change is exact because of the coins.** `CoinBox` pays the largest coin that fits, then the next, and never goes back on a choice; that's called a greedy algorithm. With ₹20, ₹10, ₹5 and ₹1 it always finds change when any combination of the coins in the box could pay it, because each coin is a whole multiple of the next smaller one. Add a ₹2 coin and that stops being true, as the second card below shows. If the interviewer adds one, replace the loop with a small search over combinations; nothing outside `CoinBox` changes.

**The trade-offs you accept.** A new event costs a method in every state, the price lesson 57 warned about; the follow-ups below soften it with default methods. And the design assumes one thread, because there is one keypad. If a phone app could also buy from the machine, two events could interleave halfway through `sell`, so you would mark the machine's public methods `synchronized`, which makes each event finish before the next one starts.

## What the interviewer asks next

### "Add a refund button."

A refund is a new event, so it's a new column: `State` gets a method, and the machine gets one line that forwards it, `public void refund() { state.refund(this); }`. Only HasMoney holds a customer's money, so instead of writing the same refusal in four classes, give the interface a default method, one with a body that every state inherits unless it overrides it. The default refuses, and the one state that acts overrides it:

```java
// State.java: a new event, refused unless a state says otherwise
default void refund(VendingMachine m) {
    System.out.println("Nothing to refund");
}

// HasMoney.java: the only state holding the customer's money
public void refund(VendingMachine m) {
    List<Coin> back = m.coins().change(m.credit()).orElseThrow();
    m.clearCredit();
    System.out.println("Returning " + back);
    m.setState(new Idle());
}
```

`orElseThrow()` returns the coins, or throws if the `Optional` is empty, and here it can't be. The customer's own coins are in the box, so change for the full credit always exists, and with these coins the greedy loop finds it. The refund also gives the "Cannot give change" refusal a way out: that customer can now take their money back. They may get one ₹20 for two ₹10s; if the interviewer wants the very same coins back, hold inserted coins in a separate tray until the sale, and return the tray on a refund.

The price of the default method is the safety lesson 57 pointed out. A state that should handle refunds but forgets still compiles and quietly refuses, just like a forgotten `case`. Use a default for an event most states ignore, and a plain abstract method for an event every state must think about.

### "Let customers pay by card."

A card changes the order of the flow, not just the money: the customer picks first, then pays the exact price, and no change comes back. Two pieces absorb it. The bank sits behind an interface, `CardReader`, passed into the machine's constructor like the inventory, so the machine never depends on a real terminal and a test can pass a fake that approves or declines ([lesson 43](/learn/oop-java/43-dependency-inversion)). And `payByCard(code)` is a new event that only Idle accepts; every other state keeps a default refusal.

```java
public interface CardReader {
    boolean charge(long paise);   // true if the bank approved it
}

// Idle.java: pick first, then pay the exact price
public void payByCard(VendingMachine m, String code) {
    Optional<Product> found = m.inventory().find(code);
    if (found.isEmpty() || !m.inventory().inStock(code)) {
        System.out.println("Pick a product in stock");
        return;
    }
    Product product = found.get();
    if (m.cardReader().charge(product.price())) {
        m.inventory().take(code);
        System.out.println("Dropping " + product.name());
        m.setState(new Dispensing(product));
    } else {
        System.out.println("Card declined");
    }
}
```

The checks still come first, and the stock moves only after the bank says yes. `payByCard` does repeat HasMoney's stock checks, though, and two copies of a rule drift apart. Once the second payment path exists, move the lookup and the release of the item into one helper on the machine that both states call.

### "How does the operator restock it?"

Restocking is the operator's action, not the customer's, so it shouldn't sit on the same interface as the keypad. Give the machine two small interfaces, say `Keypad` with the three customer events and `ServicePanel` with `restock`, and hand each caller only the one it needs, so keypad code can't restock by accident ([lesson 42](/learn/oop-java/42-interface-segregation)). Inside, the stock goes into `Inventory`, and the current state hears about it through one more default event. Only OutOfStock cares:

```java
// VendingMachine.java: an operator action, not a customer event
public void restock(String code, Product product, int count) {
    inventory.add(code, product, count);
    state.restocked(this);
}

// State.java: most states have nothing to do
default void restocked(VendingMachine m) {}

// OutOfStock.java: stock is back, so customers are welcome again
public void restocked(VendingMachine m) {
    m.setState(new Idle());
}
```

A restock in the middle of a sale only adds stock, and the sale carries on. If the interviewer wants customers refused while the operator works, that's a Maintenance state, entered when the door opens and left when it closes: one more class and two more events.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Money in a double",
  "code": [
    "double price = 0.80;",
    "double credit = 0.70;",
    "credit += 0.10;",
    "System.out.println(credit >= price ? \"Dropping\" : \"Insert more\");",
    "System.out.println(credit);"
  ],
  "options": ["Dropping, then 0.8", "Insert more, then 0.7999999999999999", "Dropping, then 0.80"],
  "answer": 1,
  "output": ["Insert more", "0.7999999999999999"],
  "why": "Neither 0.70 nor 0.10 is stored exactly as a double, so the sum lands just under 0.80 and a customer who paid is refused. As long paise, 70 + 10 is exactly 80."
}
```

```predict-output
{
  "title": "Greedy change with a ₹2 coin",
  "code": [
    "long[] box = {500, 200, 200, 200}; // paise, largest first",
    "long due = 600;",
    "for (long coin : box) {",
    "    if (coin <= due) {",
    "        due -= coin;",
    "    }",
    "}",
    "System.out.println(due == 0 ? \"Paid\" : \"Short by \" + due);"
  ],
  "options": ["Paid", "Short by 100", "Short by 600"],
  "answer": 1,
  "output": ["Short by 100"],
  "why": "Greedy takes the ₹5 first, and no ₹2 fits the ₹1 left, though three ₹2 coins make ₹6 exactly. Because 5 is not a multiple of 2, the biggest coin can be the wrong first pick."
}
```

## Key takeaways

- A vending machine is a state machine that holds money: give each mode a class, and the same button does the right thing in each.
- Check everything before changing anything, so a refused sale leaves the stock, the coins and the credit exactly as they were.
- Give each rule one home: `Inventory` keeps counts from going negative, `CoinBox` pays change all or nothing, and the states own the transitions.
- Keep money in `long` paise and coins in an enum, so amounts never drift and no invalid coin can go in.
- Greedy change, largest coin first, is exact only when each coin is a whole multiple of the next smaller one, so check the coins before you trust it.
- A new state is one new class; a new event touches every state, unless a default method gives the others a refusal to fall back on.

## Test your knowledge

```lesson-check
{
  "id": "oop-63-no-change",
  "label": "Quick check",
  "question": "In HasMoney, a customer has ₹20 of credit for ₹15 chips, and the coin box can't make ₹5. What should the machine do?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Drop the chips, then say that no change could be given", "feedback": "No. The item left before the change was secured, so the customer is ₹5 short with no way back." },
    { "id": "b", "text": "Refuse the sale and keep the credit, with the stock and the coins unchanged", "feedback": "Correct. Every check comes before the first change, so a refusal costs nothing, and the customer can add coins or, once refunds exist, take the money back." },
    { "id": "c", "text": "Go back to Idle and keep the ₹20", "feedback": "No. That takes the customer's money for nothing. A refused sale must leave the credit where it was." }
  ]
}
```

```lesson-check
{
  "id": "oop-63-out-of-stock",
  "label": "Quick check",
  "question": "In this design, what moves the machine into OutOfStock?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "VendingMachine, which checks the stock before every event", "feedback": "No. The machine only forwards events. Checking a mode in every method is the switch design that State replaces." },
    { "id": "b", "text": "Inventory, which sets the state when a count reaches zero", "feedback": "No. Inventory knows nothing about states. It only keeps counts and refuses to go below zero." },
    { "id": "c", "text": "Dispensing's takeItem, which picks OutOfStock when nothing is left", "feedback": "Correct. The state being left picks the next one, so the change lesson 57 predicted lives in Dispensing." }
  ]
}
```

```lesson-check
{
  "id": "oop-63-greedy",
  "label": "Quick check",
  "question": "Why can CoinBox pay change largest coin first without missing an answer?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Each of ₹20, ₹10, ₹5 and ₹1 is a whole multiple of the next smaller coin", "feedback": "Correct. With coins like these, taking the biggest coin that fits never blocks a combination that would have worked." },
    { "id": "b", "text": "Greedy finds change whenever the box can pay it, whatever the coins are", "feedback": "No. With a ₹2 coin, greedy takes ₹5 for ₹6 and is stuck, though three ₹2 coins would pay it." },
    { "id": "c", "text": "The box always holds plenty of every coin", "feedback": "No. Boxes run low; in the scenario the box held no ₹5 at all. The coins themselves are what make greedy safe." }
  ]
}
```
