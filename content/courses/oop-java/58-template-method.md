---
title: "Template Method"
description: "A base class fixes an algorithm's steps in one final method, and subclasses fill in only the steps that differ. Hooks, how the call reaches the subclass, AbstractList, and Template Method vs Strategy."
section: "Design Patterns"
order: 58
---

A shop exports its orders every night, in two formats. Finance wants a CSV file and the mobile app wants JSON. Both exports do the same three things in the same order: fetch the orders, turn them into text, and save the file. Only the middle step differs, and the JSON export has one extra job at the end: telling the app that fresh data is waiting.

Write the two exporters separately and the shared steps get copied into both. The Template Method pattern writes those steps once, in a base class, and leaves a gap for each step that differs. You have seen its core already: in [lesson 22](/learn/oop-java/22-abstract-classes), `Shape.describe()` called the `area()` that each subclass filled in.

> [!IDEA]
> Template Method writes an algorithm's steps once, in a final method of a base class, and lets each subclass fill in only the steps that differ.

## Two exporters that copy the same steps

Here is the first version: two unrelated classes, each with its own `export()`. Read them side by side and find the lines that differ:

```java title="Bad: The shared steps are written twice"
import java.util.List;
import java.util.StringJoiner;

class CsvExporter {
    void export() {
        // 1. fetch
        List<Order> orders =
                List.of(new Order("A17", 2_500), new Order("B42", 990));
        // 2. format
        StringBuilder csv = new StringBuilder("id,cents");
        for (Order order : orders) {
            csv.append("\n").append(order.id()).append(",").append(order.cents());
        }
        // 3. save
        System.out.println("Saving orders.csv");
        System.out.println(csv);
    }
}

class JsonExporter {
    void export() {
        // 1. fetch
        List<Order> orders =
                List.of(new Order("A17", 2_500), new Order("B42", 990));
        // 2. format
        StringJoiner json = new StringJoiner(",", "[", "]");
        for (Order order : orders) {
            json.add("{\"id\":\"" + order.id() + "\","
                    + "\"cents\":" + order.cents() + "}");
        }
        // 3. save, then tell the app
        System.out.println("Saving orders.json");
        System.out.println(json);
        System.out.println("Told the app to refresh");
    }
}
```

Only step 2 really differs; fetching and saving are the same code in both. That copying costs you in three ways:

- **A fix to a shared step must be made twice.** Say finance asks that saving write to a temporary file first, so a crash can't leave half a file behind. Both classes need the change, and nothing warns you if one is missed.
- **Nothing keeps the steps in order.** Each class writes its own `export()`, so a third exporter could save before it formats, or forget to save at all, and it would still compile.
- **What makes each class different is buried.** The format is the only real difference, but you have to read every line of both methods to find that out.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table this is "several classes run the same steps, and only a step or two differ". It's a behavioral problem, because it's about which class does which part of the work.

## The base class owns the order of the steps

The fix moves everything the exporters share into an abstract class, `DataExporter`. Its `export()` runs the steps, and the step that differs, `format`, is an abstract method with no body. Click through the files, starting with `DataExporter.export()`:

```java title="DataExporter.java"
import java.util.List;

public abstract class DataExporter {
    private final String fileName;

    protected DataExporter(String fileName) {
        this.fileName = fileName;
    }

    public final void export() {
        List<Order> orders = fetch();
        String text = format(orders);
        save(text);
        afterSave();
    }

    private List<Order> fetch() {
        // a database query in real code
        return List.of(new Order("A17", 2_500), new Order("B42", 990));
    }

    protected abstract String format(List<Order> orders);

    private void save(String text) {
        System.out.println("Saving " + fileName);
        System.out.println(text);
    }

    protected void afterSave() {}
}
```

```java title="CsvExporter.java"
import java.util.List;

public class CsvExporter extends DataExporter {
    public CsvExporter() {
        super("orders.csv");
    }

    @Override
    protected String format(List<Order> orders) {
        StringBuilder csv = new StringBuilder("id,cents");
        for (Order order : orders) {
            csv.append("\n").append(order.id()).append(",").append(order.cents());
        }
        return csv.toString();
    }
}
```

```java title="JsonExporter.java"
import java.util.List;
import java.util.StringJoiner;

public class JsonExporter extends DataExporter {
    public JsonExporter() {
        super("orders.json");
    }

    @Override
    protected String format(List<Order> orders) {
        StringJoiner json = new StringJoiner(",", "[", "]");
        for (Order order : orders) {
            json.add("{\"id\":\"" + order.id() + "\","
                    + "\"cents\":" + order.cents() + "}");
        }
        return json.toString();
    }

    @Override
    protected void afterSave() {
        System.out.println("Told the app to refresh");
    }
}
```

```java title="Order.java"
public record Order(String id, long cents) {}
```

```java title="Exports.java"
public class Exports {
    public static void main(String[] args) {
        DataExporter[] exporters = { new CsvExporter(), new JsonExporter() };
        for (DataExporter exporter : exporters) {
            exporter.export();
        }
    }
}
```

```text title="Output"
Saving orders.csv
id,cents
A17,2500
B42,990
Saving orders.json
[{"id":"A17","cents":2500},{"id":"B42","cents":990}]
Told the app to refresh
```

`export()` names the steps once, in order: fetch, format, save, then `afterSave()`. Each subclass writes only what is its own: a file name, passed up with `super(...)` ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)), and a `format` method. The temporary-file fix is now one edit, in `DataExporter.save`, and both exporters get it.

The pattern has names for these parts. `export()` is the **template method**: it fixes the skeleton of the algorithm, meaning which steps run and in what order. The methods it calls are the steps, and they come in three kinds:

| Kind of step | In `DataExporter` | Declared as | A subclass |
| --- | --- | --- | --- |
| fixed step | `fetch()`, `save()` | `private` | can't change it |
| required step | `format()` | `protected abstract` | must write it, or it doesn't compile |
| hook | `afterSave()` | `protected`, with an empty body | may override it, or keep the default |

The Gang of Four call a required step a primitive operation. A **hook** is an optional step: a method the base class calls on purpose, with a default that does nothing. `CsvExporter` ignores `afterSave()` and gets the empty default, while `JsonExporter` overrides it to tell the app. That is how one exporter adds a step without being able to remove or reorder the others.

Two modifiers hold the design together. `export()` is `final` ([lesson 17](/learn/oop-java/17-final)), so no subclass can replace the skeleton and skip a step. And `format` and `afterSave` are `protected`, not `public`: they exist for `export()` to call, not for a client who might format the orders and never save them.

## The base class calls down into the subclass

`format` is written in `JsonExporter`, but it's called from code in `DataExporter`. How does that call find it? The same way `describe()` reached `Circle.area()` in lesson 22: each step is a call on `this`, and `this` is the subclass object. Step through `export()` on a `JsonExporter`, and watch which calls are searched for at run time and which the compiler fixes:

```dispatch-trace
{
  "title": "DataExporter exporter = new JsonExporter(); exporter.export()",
  "code": [
    "DataExporter exporter = new JsonExporter();",
    "exporter.export();",
    "",
    "// inside DataExporter's final export():",
    "List<Order> orders = fetch();",
    "String text = format(orders);",
    "save(text);",
    "afterSave();"
  ],
  "classes": [
    { "name": "DataExporter", "members": ["final export()", "private fetch()", "abstract format(orders)", "private save(text)", "afterSave()"] },
    { "name": "JsonExporter", "extends": "DataExporter", "members": ["format(orders)", "afterSave()"] }
  ],
  "declared": "DataExporter",
  "object": "JsonExporter",
  "steps": [
    {
      "call": "exporter.export()",
      "stage": "compile",
      "at": "DataExporter",
      "find": "export()",
      "result": "found",
      "caption": "The declared type is DataExporter, which declares export(), so the call compiles."
    },
    {
      "stage": "run",
      "at": "JsonExporter",
      "find": "export()",
      "result": "not-here",
      "caption": "The run-time search starts at the object's class. export() is final, so JsonExporter can't have one, and the search moves up."
    },
    {
      "stage": "run",
      "at": "DataExporter",
      "find": "export()",
      "result": "runs",
      "caption": "The template method runs, with this pointing at the JsonExporter. Every step it calls is a call on this."
    },
    {
      "call": "this.fetch()",
      "stage": "compile",
      "at": "DataExporter",
      "find": "fetch()",
      "result": "bound",
      "caption": "fetch() is private, so the compiler binds the call to DataExporter's own version. No subclass can change how orders are fetched."
    },
    {
      "call": "this.format(orders)",
      "stage": "run",
      "at": "JsonExporter",
      "find": "format(orders)",
      "result": "runs",
      "caption": "format() is abstract in DataExporter. The search starts at the object, so JsonExporter's format runs: the base class called down."
    },
    {
      "call": "this.save(text)",
      "stage": "compile",
      "at": "DataExporter",
      "find": "save(text)",
      "result": "bound",
      "caption": "save() is private too, so every exporter saves the same way."
    },
    {
      "call": "this.afterSave()",
      "stage": "run",
      "at": "JsonExporter",
      "find": "afterSave()",
      "result": "runs",
      "caption": "The hook. The search starts at the object again and finds JsonExporter's afterSave(), which tells the app. A CsvExporter would run the empty default."
    }
  ]
}
```

One method made two kinds of call: the compiler fixed the private steps, and the run-time search, which starts at the object's class ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)), took `format` and `afterSave` down into `JsonExporter`. Notice the direction: `JsonExporter` never calls `fetch` or `save`, and never decides when `format` runs. The base class calls it. This inverted control is often called the Hollywood Principle: "don't call us, we'll call you."

## The JDK uses it: AbstractList and HttpServlet

`java.util.AbstractList` is a template method class you can use today. Its documentation says that for a read-only list you extend it and write two methods, `get(int)` and `size()`. Every other `List` method is already written on top of those two. Here is a read-only list of the ids in an array of orders, with the new files first:

```java title="OrderIds.java"
import java.util.AbstractList;

public class OrderIds extends AbstractList<String> {
    private final Order[] orders;

    public OrderIds(Order[] orders) {
        this.orders = orders;
    }

    @Override
    public String get(int index) {
        return orders[index].id();
    }

    @Override
    public int size() {
        return orders.length;
    }
}
```

```java title="Shipping.java"
import java.util.List;

public class Shipping {
    public static void main(String[] args) {
        Order[] orders = { new Order("A17", 2_500), new Order("B42", 990) };
        List<String> ids = new OrderIds(orders);

        System.out.println(ids);
        System.out.println(ids.contains("B42") + ", " + ids.indexOf("B42"));
        for (String id : ids) {
            System.out.println("Shipping " + id);
        }
        System.out.println(ids.subList(1, 2));
    }
}
```

```java title="Order.java"
public record Order(String id, long cents) {}
```

```text title="Output"
[A17, B42]
true, 1
Shipping A17
Shipping B42
[B42]
```

`OrderIds` wrote two methods and got a whole `List`: printing, `contains`, `indexOf`, the for-each loop and `subList` all worked, because `AbstractList`'s code calls `get` and `size` on `this`, just as `export()` calls `format`. The list keeps no copy of the ids; every call reads the array.

Web servers use the pattern too. In the servlet API (part of Jakarta EE, Java's standard for server applications, not of the JDK itself), `HttpServlet.service()` is the template method: it reads the request's HTTP method and calls `doGet`, `doPost` or one of the others. Each of those is a hook whose default sends back an error saying the method isn't supported, so a servlet overrides only the requests it handles:

```java
public class OrdersServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        response.getWriter().println("2 orders");
    }
}
```

That is why `HttpServlet` is abstract with no abstract methods: every step has a default, and you are expected to subclass it.

## Template Method or Strategy: inheritance or composition

Strategy ([lesson 54](/learn/oop-java/54-strategy)) solves a close cousin of this problem: an algorithm with a part that varies. The difference is where the varying part lives. Step through both designs of the exporter:

```class-diagram
{
  "title": "The format as a subclass, or as an object in a field",
  "types": [
    { "name": "DataExporter", "kind": "abstract", "at": [0, 0], "members": ["+ final export() : void", "- fetch() : List<Order>", "# abstract format(orders) : String", "- save(String text) : void", "# afterSave() : void"] },
    { "name": "CsvExporter", "at": [0, 1], "members": ["# format(orders) : String"] },
    { "name": "JsonExporter", "at": [1, 1], "members": ["# format(orders) : String", "# afterSave() : void"] },
    { "name": "Exporter", "at": [2, 0], "members": ["- format : Format", "+ export() : void"] },
    { "name": "Format", "kind": "interface", "at": [3, 0], "members": ["+ format(orders) : String"] },
    { "name": "CsvFormat", "at": [2, 1], "members": ["+ format(orders) : String"] },
    { "name": "JsonFormat", "at": [3, 1], "members": ["+ format(orders) : String"] }
  ],
  "relations": [
    { "from": "CsvExporter", "to": "DataExporter", "type": "extends" },
    { "from": "JsonExporter", "to": "DataExporter", "type": "extends" },
    { "from": "Exporter", "to": "Format", "type": "association", "label": "format" },
    { "from": "CsvFormat", "to": "Format", "type": "implements" },
    { "from": "JsonFormat", "to": "Format", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["DataExporter", "CsvExporter", "JsonExporter"],
      "caption": "Template Method: the varying step is an abstract method, and each format is a subclass. Writing new CsvExporter() fixes the format for good."
    },
    {
      "show": ["DataExporter", "CsvExporter", "JsonExporter", "Exporter", "Format", "CsvFormat", "JsonFormat"],
      "focus": ["Exporter", "Format", "CsvFormat", "JsonFormat"],
      "caption": "Strategy: one Exporter class holds a Format in a field. Each format is a small object behind an interface, handed in from outside."
    },
    {
      "focus": ["Exporter->Format"],
      "caption": "The field can be re-pointed while the program runs, and a second field could hold a destination. An extends can never change."
    }
  ]
}
```

| | Template Method | Strategy |
| --- | --- | --- |
| The varying part is | a method that a subclass overrides | an object in a field, behind an interface |
| Built with | inheritance (`extends`) | composition (a field) |
| The choice is made | when you pick the class to create, and it is fixed for that object | when you pass the object in, and it can be swapped while the program runs |
| The varying code can use | the base class's protected fields and methods | of the context's data, only what its method is passed |
| Three formats and three destinations | nine subclasses, one per pair | six small classes, mixed freely |

Which to prefer? Start from Strategy, for the reasons in [lesson 35](/learn/oop-java/35-composition-over-inheritance): a subclass is tied to its base class's code, a class can extend only one class, and an object can never change its class. Template Method earns its place when the steps must always run in one fixed order, there are only a few variants, and the base class is built for extension, with its hooks documented. That is why frameworks like it: you fill in `doGet`, and the server decides when it runs.

The two often meet. A template whose only gap is one method can take that step as an object instead, and with a functional interface the step can be a lambda. Spring's `JdbcTemplate` works this way, despite its name: its `query` method fixes the steps (get a connection, run the SQL, close everything), and you pass in a `RowMapper` that turns each row into an object.

## Common mistakes

Each card is a subclass running into the rules of its template. Try each one before you reveal the answer.

```predict-output
{
  "title": "Overriding the template method",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new PreviewExporter().export();",
    "    }",
    "}",
    "",
    "class PreviewExporter extends CsvExporter {",
    "    @Override",
    "    public void export() {",
    "        System.out.println(\"Preview only, nothing saved\");",
    "    }",
    "}"
  ],
  "options": ["Preview only, nothing saved", "Saving orders.csv, then the CSV", "Compile error"],
  "answer": 2,
  "error": "error: export() in PreviewExporter cannot override export() in DataExporter",
  "why": "export() is final in DataExporter, so no subclass can replace the skeleton. That is the point: every exporter runs every step, in order. A preview needs a hook the base class offers."
}
```

```predict-output
{
  "title": "Replacing a private step",
  "code": [
    "import java.util.*;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new DryRunExporter().export();",
    "    }",
    "}",
    "",
    "class DryRunExporter extends CsvExporter {",
    "    void save(String text) {",
    "        System.out.println(\"Dry run, nothing saved\");",
    "    }",
    "}"
  ],
  "options": ["Dry run, nothing saved", "Saving orders.csv, then the CSV", "Compile error: save() is private"],
  "answer": 1,
  "output": ["Saving orders.csv", "id,cents", "A17,2500", "B42,990"],
  "why": "save() is private in DataExporter, so DryRunExporter's save() is a new method, not an override, and export() calls its own. With @Override, the mistake would not compile."
}
```

```predict-output
{
  "title": "Adding to a list built on AbstractList",
  "code": [
    "List<String> ids = new OrderIds(new Order[] { new Order(\"A17\", 2_500) });",
    "System.out.println(ids.size());",
    "ids.add(\"Z99\");",
    "System.out.println(ids);"
  ],
  "options": ["1, then [A17, Z99]", "1, then UnsupportedOperationException", "Compile error: OrderIds has no add"],
  "answer": 1,
  "output": ["1"],
  "error": "UnsupportedOperationException",
  "why": "AbstractList's add(e) is a template method too: it calls add(index, e), a hook whose default throws. OrderIds wrote only get and size, so it compiles but can't grow."
}
```

## In the interview

### "Explain the Template Method pattern."

Template Method puts the skeleton of an algorithm in one final method of an abstract base class, and lets subclasses fill in the steps that differ. In an exporter, `DataExporter.export()` calls `fetch()`, the abstract `format()` and `save()`, in that order, so `CsvExporter` and `JsonExporter` write only `format()`. Fixed steps are private, required steps are abstract, and optional steps are hooks with a default body. The base class calls down into the subclass: the Hollywood Principle. `AbstractList` is the JDK's example: write `get` and `size`, and the rest of `List` is built on them.

**Next they ask:** "Why make the template method final?" So no subclass can reorder or skip the steps. The order is what the base class guarantees, and `final` makes the compiler enforce it.

### "Template Method vs Strategy?"

Both fix an algorithm and let part of it vary. Template Method uses inheritance: the varying step is an abstract method, so the choice is made by picking the subclass and is fixed for that object. Strategy uses composition: the varying part is an object behind an interface, held in a field, so it can be swapped at run time and combined with other choices without a subclass per combination. I default to Strategy, because composition couples less. I pick Template Method when the steps must run in a fixed order and the variants are few.

**Next they ask:** "How would you turn one into the other?" Make the abstract step an interface, take an object of it in the constructor, and turn each subclass into a class that implements it. If the interface has one method, each step can be a lambda.

> [!INTERVIEW]
> In design rounds, Template Method fits any flow with fixed stages: importing a file (open, parse, validate, store) or playing a game turn. Name the template method, say that it's final, and say which steps are hooks.

## Key takeaways

- Template Method puts an algorithm's steps, in order, in one final method of a base class, and subclasses fill in only the steps that differ.
- Steps come in three kinds: fixed steps are private, required steps are abstract, and hooks are optional steps with a default body.
- The base class calls down into the subclass, because each step is a call on `this` and the run-time search starts at the object's class.
- A final template method can't be overridden, and neither can a private step: a subclass method with a private step's name is a new method that the template never calls.
- `AbstractList` and `HttpServlet` are template method classes: you write a few methods, and the base class's code decides when they run.
- Template Method fixes the choice by subclassing, while Strategy holds it in a field, so prefer Strategy when the choice changes at run time or several parts vary.

## Test your knowledge

```lesson-check
{
  "id": "oop-58-why-final",
  "label": "Quick check",
  "question": "Why is DataExporter.export() declared final?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Because a method that calls an abstract method must be final", "feedback": "No. Shape.describe() in lesson 22 calls the abstract area() and isn't final. final here is a design choice." },
    { "id": "b", "text": "So that no subclass can reorder or skip the steps", "feedback": "Correct. The order of the steps is what the base class guarantees, and final makes the compiler enforce it." },
    { "id": "c", "text": "So that subclasses can't override format()", "feedback": "No. final on export() says nothing about format(), which subclasses must override." }
  ]
}
```

```lesson-check
{
  "id": "oop-58-hook",
  "label": "Quick check",
  "question": "After saving, JsonExporter must tell the app, and CsvExporter must not. Where does that code go?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "In DataExporter.save(), behind an if that checks the object's class", "feedback": "No. That puts subclass knowledge in the base class, so every new exporter edits it." },
    { "id": "b", "text": "In a JsonExporter override of export()", "feedback": "No. export() is final, so that override doesn't compile." },
    { "id": "c", "text": "In JsonExporter's override of the afterSave() hook", "feedback": "Correct. The base class calls the hook after saving, and its empty default suits CsvExporter." }
  ]
}
```

```lesson-check
{
  "id": "oop-58-or-strategy",
  "label": "Quick check",
  "question": "Users pick the format in their settings while the app runs, and the destination (file or email) varies too. Which design fits better?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Strategy: an exporter holding a Format and a Destination in fields", "feedback": "Correct. Fields can be re-pointed at run time, and each format and destination is written once, not once per pair." },
    { "id": "b", "text": "Template Method, with one subclass per format and destination pair", "feedback": "No. That is a subclass per combination, and an object can't change its class when the setting changes." },
    { "id": "c", "text": "Either one, since they behave the same", "feedback": "No. Only Strategy lets the choice change after the object is created." }
  ]
}
```
