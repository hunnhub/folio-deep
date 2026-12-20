---
title: "Single Responsibility"
description: "A class should have one reason to change: one group of people whose requests change it. How to find those groups, split a class by them, and stop before the pieces get too small."
section: "Design Principles"
order: 39
---

Picture an `Invoice` class that works. It adds up the prices, charges 18% GST (goods and services tax), prints itself for the customer and saves itself to the database. Then, in a single week, three requests arrive. Finance wants GST cut to 12%. The design team wants the ₹ sign instead of "Rs" on every amount. The database administrator (the DBA) is renaming the column `total` to `total_paise`.

Three teams who never talk to each other, and all three requests open the same file. Every change to `Invoice.java` now waits on the other two, collides with them, or can break them. The Single Responsibility Principle is about arranging code so that each of those requests lands somewhere different. It is the S in SOLID, a set of five design principles that lessons 39 to 43 take one at a time.

> [!IDEA]
> A class should have one reason to change: one group of people whose requests change it.

## One class, three jobs

Here is that `Invoice`. Read it as three groups of methods, and for each group ask who would ever want it changed. To keep the example runnable, `save()` prints the SQL it would send instead of opening a database connection:

```java title="Bad: One class decides the price, the layout and the storage"
import java.util.ArrayList;
import java.util.List;

class Invoice {
    private final String number;
    private final List<Long> prices = new ArrayList<>();

    Invoice(String number) { this.number = number; }

    void add(long price) { prices.add(price); }

    long subtotal() {
        long sum = 0;
        for (long price : prices) sum += price;
        return sum;
    }

    long tax() { return subtotal() * 18 / 100; }

    long total() { return subtotal() + tax(); }

    String print() {
        return "Invoice " + number + "\n"
            + "Subtotal: " + rupees(subtotal()) + "\n"
            + "GST:      " + rupees(tax()) + "\n"
            + "Total:    " + rupees(total());
    }

    private String rupees(long paise) {
        return String.format("Rs %d.%02d", paise / 100, paise % 100);
    }

    void save() {
        System.out.println("SQL: INSERT INTO invoices (number, total) VALUES (?, ?)"
            + " with " + number + ", " + total());
    }
}
```

The first group, `subtotal()`, `tax()` and `total()`, decides how much is owed. The second, `print()` and `rupees()`, decides how an invoice looks. The third, `save()`, decides how it is stored. Now match the week's requests to the code:

| Request | Who asks | What it edits |
| --- | --- | --- |
| cut GST to 12% | finance | `tax()` |
| ₹ instead of "Rs" on every amount | design | `rupees()` |
| rename the column `total` to `total_paise` | the DBA | `save()` |

Three unrelated requests, and every one of them opens `Invoice.java`. None of these teams will ever stop asking for changes, so this file will keep collecting them.

## A reason to change is a group of people

The principle comes from Robert C. Martin, who put it in the early 2000s as "a class should have only one reason to change". People kept reading "reason" loosely, so in his 2017 book Clean Architecture he made it concrete: a reason to change is a group of people who ask for changes, which he calls an actor. Finance is one actor, design is another, the DBA is a third. A class with a single responsibility answers to one of them.

Why does it matter who asks? A class that answers to several groups costs you in three ways:

- **Their changes collide.** Three people edit one file in the same week, so they get merge conflicts, and each change is reviewed by people who don't know the other two jobs.
- **One group's change can break another group's feature.** Methods in one class share fields and private helpers. If design edits a helper that the tax code also calls, a layout request changes what customers pay. The first card under Common mistakes shows exactly that.
- **Everything is retested together.** Shipping a new layout means rerunning the tax tests too, because the layout and the tax code share one class.

This is cohesion from [lesson 38](/learn/oop-java/38-coupling-and-cohesion), turned into a test you can apply: for each method, ask who would request a change to it. If the answers name different groups, the class has more than one responsibility.

> [!TIP]
> The groups don't have to be separate departments. In a startup one person may decide prices, layout and storage. Then ask what kind of request it is: a pricing rule, a layout, a storage detail. Those change at different times for different reasons.

## Split the class by who asks

Give each group its own class. `Invoice` keeps the pricing rules, `InvoicePrinter` turns an invoice into text, and `InvoiceRepository` stores it. A class whose only job is saving and loading one kind of object is called a repository. Click through the files:

```java title="Invoice.java"
import java.util.ArrayList;
import java.util.List;

public class Invoice {
    private final String number;
    private final List<Long> prices = new ArrayList<>();

    public Invoice(String number) { this.number = number; }

    public void add(long price) { prices.add(price); }

    public String number() { return number; }

    public long subtotal() {
        long sum = 0;
        for (long price : prices) sum += price;
        return sum;
    }

    public long tax() { return subtotal() * 18 / 100; }

    public long total() { return subtotal() + tax(); }
}
```

```java title="InvoicePrinter.java"
public class InvoicePrinter {
    public String print(Invoice invoice) {
        return "Invoice " + invoice.number() + "\n"
            + "Subtotal: " + rupees(invoice.subtotal()) + "\n"
            + "GST:      " + rupees(invoice.tax()) + "\n"
            + "Total:    " + rupees(invoice.total());
    }

    private String rupees(long paise) {
        return String.format("Rs %d.%02d", paise / 100, paise % 100);
    }
}
```

```java title="InvoiceRepository.java"
public class InvoiceRepository {
    public void save(Invoice invoice) {
        System.out.println("SQL: INSERT INTO invoices (number, total) VALUES (?, ?)"
            + " with " + invoice.number() + ", " + invoice.total());
    }
}
```

```java title="Billing.java"
public class Billing {
    public static void main(String[] args) {
        Invoice invoice = new Invoice("INV-7");
        invoice.add(70_000);
        invoice.add(30_000);
        System.out.println(new InvoicePrinter().print(invoice));
        new InvoiceRepository().save(invoice);
    }
}
```

```text title="Output"
Invoice INV-7
Subtotal: Rs 1000.00
GST:      Rs 180.00
Total:    Rs 1180.00
SQL: INSERT INTO invoices (number, total) VALUES (?, ?) with INV-7, 118000
```

The program prints what the one-class version would, line for line. What moved is where each job lives: `Invoice` has no idea that printing or databases exist, and the other two classes only call its public methods. You can now test the tax rule by creating an `Invoice` and calling `tax()`, with no layout or SQL anywhere near it.

Step through the same three requests on the new design, and watch how many classes light up for each:

```class-diagram
{
  "title": "Each request lands in one class",
  "types": [
    { "name": "InvoicePrinter", "at": [0, 0], "members": ["+ print(Invoice invoice) : String", "- rupees(long paise) : String"] },
    { "name": "Invoice", "at": [1, 0], "members": ["- number : String", "- prices : List<Long>", "+ add(long price) : void", "+ number() : String", "+ subtotal() : long", "+ tax() : long", "+ total() : long"] },
    { "name": "InvoiceRepository", "at": [2, 0], "members": ["+ save(Invoice invoice) : void"] }
  ],
  "relations": [
    { "from": "InvoicePrinter", "to": "Invoice", "type": "dependency", "label": "reads" },
    { "from": "InvoiceRepository", "to": "Invoice", "type": "dependency", "label": "stores" }
  ],
  "steps": [
    {
      "caption": "Three classes, one group each: InvoicePrinter answers to design, Invoice to finance, InvoiceRepository to the DBA."
    },
    {
      "focus": ["Invoice"],
      "caption": "Finance cuts GST to 12%: one edit in tax(). The printer and the repository read the new numbers without being opened."
    },
    {
      "focus": ["InvoicePrinter"],
      "caption": "Design adds the rupee sign inside rupees(). Invoice is never opened, so no layout change can alter a total."
    },
    {
      "focus": ["InvoiceRepository"],
      "caption": "The DBA renames total to total_paise: one string in InvoiceRepository. Pricing and printing are untouched."
    }
  ]
}
```

Look at which way the arrows point: into `Invoice`, never out of it. The pricing rules depend on nothing about screens or databases, so a change to either can't reach them. [Lesson 43](/learn/oop-java/43-dependency-inversion) builds a whole principle on keeping arrows pointed that way.

## Splitting too far creates coupling

SRP is often misread as "one method per class". Here is what that reading does to the pricing code. Compare the two panes, and look at what the right one has to give up:

```code-compare
{
  "title": "Split by who asks, or split by method",
  "panes": [
    {
      "label": "Pricing in one class",
      "tone": "good",
      "code": [
        "import java.util.*;",
        "",
        "class Invoice {",
        "    private final List<Long> prices =",
        "        new ArrayList<>();",
        "",
        "    void add(long price) { prices.add(price); }",
        "",
        "    long subtotal() {",
        "        long sum = 0;",
        "        for (long p : prices) sum += p;",
        "        return sum;",
        "    }",
        "",
        "    long tax() { return subtotal() * 18 / 100; }",
        "",
        "    long total() { return subtotal() + tax(); }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "The list stays private, so only Invoice's own methods can touch it." },
        { "line": 17, "text": "Callers ask one question. A finance request, such as a discount before tax, edits this one class." }
      ]
    },
    {
      "label": "One method per class",
      "tone": "bad",
      "code": [
        "import java.util.*;",
        "",
        "class Invoice {",
        "    private final List<Long> prices =",
        "        new ArrayList<>();",
        "",
        "    void add(long price) { prices.add(price); }",
        "",
        "    List<Long> prices() { return prices; }",
        "}",
        "",
        "class SubtotalCalculator {",
        "    long subtotal(Invoice invoice) {",
        "        long sum = 0;",
        "        for (long p : invoice.prices()) sum += p;",
        "        return sum;",
        "    }",
        "}",
        "",
        "class TaxCalculator {",
        "    long tax(long subtotal) {",
        "        return subtotal * 18 / 100;",
        "    }",
        "}",
        "",
        "class TotalCalculator {",
        "    long total(long subtotal, long tax) {",
        "        return subtotal + tax;",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 9, "text": "Invoice must hand out its list so another class can add it up. Now any class can change it." },
        { "line": 12, "text": "Pricing, one responsibility, is now spread over four classes." },
        { "line": 27, "text": "Every caller must run three classes in the right order and pass the results along." }
      ]
    }
  ],
  "verdict": "Same arithmetic. Split by who asks, and pricing is one class with private data. Split by method, and four classes must agree."
}
```

Splitting by method didn't remove a single reason to change; it spread one of them out. A finance request such as "apply the discount before tax" now edits several of them, plus every caller that wires them up. Classes that can't change without each other are tightly coupled, the very problem SRP was meant to fix.

The rule works in both directions: code that changes for the same reason stays together, and code that changes for different reasons goes apart. `InvoicePrinter` could grow separate methods for the header, the lines and the footer and still have one responsibility, because only design ever asks for them.

> [!NOTE]
> Martin has written that SRP may be the least understood of the five principles. "A function should do one thing" is a real rule too, but it is a different one, about functions. SRP is about who a class answers to.

## Signs that a class has more than one job

Nobody hands you the list of groups, so look for these clues in the code itself:

| You see | What it suggests |
| --- | --- |
| a name like `InvoiceManager`, `OrderUtils` or `ReportAndEmail` | no single job, so every new job lands here |
| imports from unrelated areas, such as `java.sql` (database access) next to text formatting | storage and presentation share a file |
| fields that only some of the methods use | two classes living in one |
| you can't say what the class does without "and" | as many responsibilities as there are "and"s |

> [!TIP]
> Before you split, name the second group. If nobody but finance will ever ask for changes to a class, leave it whole: an extra class that no request needs is just one more connection to follow.

## Common mistakes

Here are two ways a class ends up answering to two groups without anyone noticing. Try each one before you reveal the answer.

```predict-output
{
  "title": "A helper shared by two groups",
  "question": "Design wanted delivery in the subtotal line, so it went into subtotal(). What prints?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Invoice invoice = new Invoice(100_000, 5_000);",
    "        System.out.println(invoice.print());",
    "    }",
    "}",
    "",
    "class Invoice {",
    "    private final long items, delivery;",
    "    Invoice(long items, long delivery) {",
    "        this.items = items;",
    "        this.delivery = delivery;",
    "    }",
    "",
    "    long subtotal() { return items + delivery; } // was: return items;",
    "    long total() { return subtotal() + subtotal() * 18 / 100 + delivery; }",
    "",
    "    String print() { return \"Subtotal \" + subtotal() + \", total \" + total(); }",
    "}"
  ],
  "options": ["Subtotal 105000, total 123000", "Subtotal 105000, total 128900", "Subtotal 100000, total 123000"],
  "answer": 1,
  "output": ["Subtotal 105000, total 128900"],
  "why": "subtotal() served design's printed line and finance's total. The layout change also taxed delivery and added it twice, so the customer is charged 5,900 paise more."
}
```

```predict-output
{
  "title": "toString() used for storage",
  "question": "The store saves toString(). Then design put \"Rs\" in front of totals. What happens?",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Invoice invoice = new Invoice(118_000);",
    "        String row = InvoiceStore.save(invoice);",
    "        System.out.println(InvoiceStore.load(row));",
    "    }",
    "}",
    "",
    "class Invoice {",
    "    private final long total;",
    "    Invoice(long total) { this.total = total; }",
    "    @Override",
    "    public String toString() { return \"Rs \" + total; } // was: \"\" + total",
    "}",
    "",
    "class InvoiceStore {",
    "    static String save(Invoice invoice) { return invoice.toString(); }",
    "    static long load(String row) { return Long.parseLong(row); }",
    "}"
  ],
  "options": ["118000", "Rs 118000", "NumberFormatException"],
  "answer": 2,
  "error": "NumberFormatException: For input string: \"Rs 118000\"",
  "why": "toString() answered to design and to storage at once, so a display change broke loading. Storage should write the number it needs, not borrow text made for people to read."
}
```

## In the interview

### "Explain the Single Responsibility Principle with an example."

A class should have one reason to change, meaning it answers to one group of people. Take an `Invoice` that calculates tax, formats itself for printing and saves itself to the database. Finance, the design team and the DBA all edit that one file, and a layout change can break the tax code. I'd split it into `Invoice` for the pricing rules, `InvoicePrinter` for the layout and `InvoiceRepository` for storage. Now each request lands in one class and can't break the others, and I can test the tax rule without any SQL or formatting.

**Next they ask:** "Doesn't SRP lead to hundreds of tiny classes?" Only if you split by method instead of by reason to change. Cutting pricing into `SubtotalCalculator`, `TaxCalculator` and `TotalCalculator` spreads one responsibility over four classes, so one finance request edits several of them.

**And then:** "How do you spot a class with too many responsibilities?" List who would ask for changes to it. Unrelated groups, a name like `Manager`, or `java.sql` imports next to formatting code all mean it is doing more than one job.

> [!INTERVIEW]
> Interviewers listen for the word "who". Saying "finance changes this part and the DBA changes that part" shows you understand SRP. "A class should do one thing" sounds like a memorized acronym.

## Key takeaways

- The Single Responsibility Principle says a class should have one reason to change, meaning one group of people whose requests change it.
- A class that answers to several groups makes their changes collide, and a change for one group can quietly break another group's feature.
- Split by who asks: pricing rules in `Invoice`, layout in `InvoicePrinter`, storage in `InvoiceRepository`.
- A responsibility is not a method. Cutting one job into one-method classes spreads it out and couples the pieces.
- SRP is cohesion with a practical test: for each likely change, ask who wants it and count the classes it touches.

## Test your knowledge

```lesson-check
{
  "id": "oop-39-reason",
  "label": "Quick check",
  "question": "In the Single Responsibility Principle, what is a \"reason to change\"?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Each public method of the class", "feedback": "No. A class with five methods that all serve one group still has one reason to change." },
    { "id": "b", "text": "Any line of code that might be edited one day", "feedback": "No. Every line might change. SRP asks who would ask for the change." },
    { "id": "c", "text": "A group of people whose requests would change the class", "feedback": "Correct. Finance, design and the DBA are three reasons, so they get three classes." }
  ]
}
```

```lesson-check
{
  "id": "oop-39-report",
  "label": "Quick check",
  "question": "A SalesReport class computes monthly revenue and also lays it out as a PDF. Finance and marketing both ask for changes to it. What does SRP suggest?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Split it into a class for the numbers and a class for the PDF layout", "feedback": "Correct. Each group's requests then land in one class, and a layout change can't alter the revenue." },
    { "id": "b", "text": "Make one class per method, such as RevenueSummer and HeaderDrawer", "feedback": "No. That cuts each job into pieces that must be wired together, which adds coupling." },
    { "id": "c", "text": "Keep it whole, since it is all about one report", "feedback": "No. One topic isn't one responsibility. Two groups ask for changes, so there are two reasons to change." }
  ]
}
```

```lesson-check
{
  "id": "oop-39-over-split",
  "label": "Quick check",
  "question": "Pricing is split into SubtotalCalculator, TaxCalculator and TotalCalculator. Finance asks for a discount before tax. What usually happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Only one class changes, because each class does one thing", "feedback": "No. A discount before tax touches the subtotal, the tax and every caller that wires them together." },
    { "id": "b", "text": "Several classes and their callers change, because one responsibility was cut into pieces", "feedback": "Correct. Pricing answers to one group, so it belonged in one class." },
    { "id": "c", "text": "Nothing changes, because small classes never need editing", "feedback": "No. Requests keep coming. Small classes only change where they land." }
  ]
}
```
