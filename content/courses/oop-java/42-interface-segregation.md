---
title: "Interface Segregation"
description: "Why a basic printer forced to implement scan() and fax() crashes someone else's code, how to split a fat interface by who calls it, and how far to split."
section: "Design Principles"
order: 42
---

An office system has one interface for its machines, `Machine`, with three methods: `print`, `scan` and `fax`. It was written back when the office owned a single all-in-one machine that does all three. Then the office buys a cheap printer that can only print. To plug it into the system, its class has to implement `Machine`, and the compiler insists on all three methods. What do you write inside `scan()` for a machine with no scanner?

Whatever you write will be a lie, and it will surface later as a crash in some other part of the code. The Interface Segregation Principle, the I in SOLID, says the printer should never have been asked. The interface is the wrong shape, and the fix is to change its shape.

> [!IDEA]
> No code should be forced to depend on methods it doesn't use, so split a fat interface into small ones, each shaped by the code that calls it.

## A fat interface forces fake methods

Here is the system with the new printer plugged in. `ScanToEmail` is a feature that scans a document and emails it, and `Office` runs the day's work. Click through the files and look at the two methods in `BasicPrinter` that can't do their job:

```java title="Machine.java"
public interface Machine {
    void print(String doc);
    void scan(String doc);
    void fax(String doc, String to);
}
```

```java title="BasicPrinter.java"
public class BasicPrinter implements Machine {
    public void print(String doc) {
        System.out.println("Basic printer prints " + doc);
    }

    public void scan(String doc) {
        throw new UnsupportedOperationException("cannot scan");
    }

    public void fax(String doc, String to) {
        throw new UnsupportedOperationException("cannot fax");
    }
}
```

```java title="ScanToEmail.java"
public class ScanToEmail {
    public void send(Machine machine, String doc) {
        machine.scan(doc);
        System.out.println("Emailed " + doc);
    }
}
```

```java title="Office.java"
public class Office {
    public static void main(String[] args) {
        Machine printer = new BasicPrinter();
        printer.print("report.pdf");
        new ScanToEmail().send(printer, "invoice.pdf");
    }
}
```

```text title="Output"
Basic printer prints report.pdf
Exception in thread "main" java.lang.UnsupportedOperationException: cannot scan
	at BasicPrinter.scan(BasicPrinter.java:7)
```

Implementing an interface means writing every one of its abstract methods ([lesson 23](/learn/oop-java/23-interfaces)), so `BasicPrinter` can't leave `scan` and `fax` out. Its author made them throw `UnsupportedOperationException`, the JDK's standard exception for "this object can't do that", which at least fails loudly instead of pretending. It is an unchecked exception ([lesson 28](/learn/oop-java/28-exceptions)), so the compiler never warns the code that calls `scan`.

Now look at how the program failed. `ScanToEmail.send` asks for a `Machine`, and a `BasicPrinter` is a `Machine`, so the compiler accepted the call. The mistake showed up only at run time, and the stack trace points into `BasicPrinter`, even though the real error is in `Office`, which passed in a machine that can't scan. An interface with more methods than some of its implementers can honour, or than its callers need, is called a fat interface.

## Who pays for a fat interface

Robert C. Martin named this principle in the 1990s, while consulting on printer software at Xerox, which is why the classic example is a printer. His version reads: clients should not be forced to depend upon interfaces that they do not use. Two words in it need unpacking.

- A **client** of an interface is code that calls its methods. `ScanToEmail` is a client of `Machine`.
- To **depend on** a type is to name it in your code, as the type of a parameter, field or variable. You then rely on everything it promises, and when it changes, you may have to change too.

Step through the diagram to see who is tied to what. It adds two more clients the office has, `PrintQueue` and `FaxSender`, which also use one method each. Watch where every arrow lands:

```class-diagram
{
  "title": "Before: every client and every machine meets one fat interface",
  "types": [
    { "name": "PrintQueue", "at": [0, 0], "members": ["+ submit(Machine m, String doc) : void"] },
    { "name": "ScanToEmail", "at": [1, 0], "members": ["+ send(Machine m, String doc) : void"] },
    { "name": "FaxSender", "at": [2, 0], "members": ["+ send(Machine m, String doc) : void"] },
    { "name": "Machine", "kind": "interface", "at": [1, 1], "members": ["+ print(String doc) : void", "+ scan(String doc) : void", "+ fax(String doc, String to) : void"] },
    { "name": "OfficeMachine", "at": [0, 2], "members": ["+ print(String doc) : void", "+ scan(String doc) : void", "+ fax(String doc, String to) : void"] },
    { "name": "BasicPrinter", "at": [2, 2], "members": ["+ print(String doc) : void", "+ scan(String doc) : void", "+ fax(String doc, String to) : void"] }
  ],
  "relations": [
    { "from": "PrintQueue", "to": "Machine", "type": "dependency", "label": "uses" },
    { "from": "ScanToEmail", "to": "Machine", "type": "dependency", "label": "uses" },
    { "from": "FaxSender", "to": "Machine", "type": "dependency", "label": "uses" },
    { "from": "OfficeMachine", "to": "Machine", "type": "implements" },
    { "from": "BasicPrinter", "to": "Machine", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Machine", "OfficeMachine"],
      "caption": "Machine was written for the all-in-one office machine, which really can print, scan and fax. So far it fits."
    },
    {
      "show": ["Machine", "OfficeMachine", "BasicPrinter"],
      "focus": ["BasicPrinter", "BasicPrinter->Machine"],
      "caption": "BasicPrinter must supply all three methods to compile. Two of them can only throw."
    },
    {
      "show": ["PrintQueue", "ScanToEmail", "FaxSender", "Machine", "OfficeMachine", "BasicPrinter"],
      "focus": ["PrintQueue->Machine", "ScanToEmail->Machine", "FaxSender->Machine"],
      "caption": "Each client calls one method but asks for a whole Machine. Its parameter type promises two methods it never uses."
    }
  ]
}
```

Because one interface sits in the middle, every client and every machine is tied to all three methods. That costs you in three concrete ways:

- **The type stops telling the truth.** A parameter of type `Machine` says "this object can scan", and a `BasicPrinter` can't. The compiler trusts the type, so the misuse compiles and fails at run time, as you just saw.
- **Changes reach classes that don't care.** If `fax` gains a parameter for a cover page, every class that implements `Machine` has to be edited, including `BasicPrinter`, which has never sent a fax.
- **Small jobs get big.** To test `PrintQueue` with a stand-in machine, you have to write stand-in `scan` and `fax` methods too, though `PrintQueue` never calls them.

## Split the interface by who calls it

The fix starts from the callers, not from the machines. Write down each client and the methods it calls:

| Client | `print` | `scan` | `fax` |
| --- | --- | --- | --- |
| `PrintQueue` | yes | | |
| `ScanToEmail` | | yes | |
| `FaxSender` | | | yes |

Methods called by the same clients belong in the same interface. Here no two methods share a client, so `Machine` splits into three: `Printer`, `Scanner` and `Fax`. Each machine then implements the interfaces for the jobs it can really do. (This `Scanner` is our own interface. It has nothing to do with `java.util.Scanner`, which reads input and only comes into play when you import it.)

Click through the new version. `BasicPrinter` is down to its one real method, and `copy` in `Office` shows what small interfaces make easy:

```java title="Printer.java"
public interface Printer {
    void print(String doc);
}
```

```java title="Scanner.java"
public interface Scanner {
    void scan(String doc);
}
```

```java title="Fax.java"
public interface Fax {
    void fax(String doc, String to);
}
```

```java title="BasicPrinter.java"
public class BasicPrinter implements Printer {
    public void print(String doc) {
        System.out.println("Basic printer prints " + doc);
    }
}
```

```java title="OfficeMachine.java"
public class OfficeMachine implements Printer, Scanner, Fax {
    public void print(String doc) {
        System.out.println("Office machine prints " + doc);
    }

    public void scan(String doc) {
        System.out.println("Office machine scans " + doc);
    }

    public void fax(String doc, String to) {
        System.out.println("Office machine faxes " + doc + " to " + to);
    }
}
```

```java title="ScanToEmail.java"
public class ScanToEmail {
    public void send(Scanner scanner, String doc) {
        scanner.scan(doc);
        System.out.println("Emailed " + doc);
    }
}
```

```java title="Office.java"
public class Office {
    static void copy(Scanner from, Printer to, String doc) {
        from.scan(doc);
        to.print(doc);
    }

    public static void main(String[] args) {
        OfficeMachine office = new OfficeMachine();
        new ScanToEmail().send(office, "contract.pdf");
        copy(office, new BasicPrinter(), "memo.pdf");

        Printer preview = doc -> System.out.println("Preview of " + doc);
        copy(office, preview, "memo.pdf");
    }
}
```

```text title="Output"
Office machine scans contract.pdf
Emailed contract.pdf
Office machine scans memo.pdf
Basic printer prints memo.pdf
Office machine scans memo.pdf
Preview of memo.pdf
```

`ScanToEmail.send` now asks for a `Scanner`, the one thing it uses. `OfficeMachine` implements all three interfaces, so the same object goes in as a `Scanner` in one place and as a `Printer` in another. `copy` scans on one machine and prints on a different one, because each parameter asks only for the role it needs.

The last two lines solve the testing problem from before. `Printer` has a single abstract method, so it is a functional interface ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)), and a stand-in printer is one lambda.

Now step through the new shape and compare where the arrows land:

```class-diagram
{
  "title": "After: each client depends on the one interface it calls",
  "types": [
    { "name": "PrintQueue", "at": [0, 0], "members": ["+ submit(Printer p, String doc) : void"] },
    { "name": "ScanToEmail", "at": [1, 0], "members": ["+ send(Scanner s, String doc) : void"] },
    { "name": "FaxSender", "at": [2, 0], "members": ["+ send(Fax f, String doc) : void"] },
    { "name": "Printer", "kind": "interface", "at": [0, 1], "members": ["+ print(String doc) : void"] },
    { "name": "Scanner", "kind": "interface", "at": [1, 1], "members": ["+ scan(String doc) : void"] },
    { "name": "Fax", "kind": "interface", "at": [2, 1], "members": ["+ fax(String doc, String to) : void"] },
    { "name": "BasicPrinter", "at": [0, 2], "members": ["+ print(String doc) : void"] },
    { "name": "OfficeMachine", "at": [1, 2], "members": ["+ print(String doc) : void", "+ scan(String doc) : void", "+ fax(String doc, String to) : void"] }
  ],
  "relations": [
    { "from": "PrintQueue", "to": "Printer", "type": "dependency", "label": "uses" },
    { "from": "ScanToEmail", "to": "Scanner", "type": "dependency", "label": "uses" },
    { "from": "FaxSender", "to": "Fax", "type": "dependency", "label": "uses" },
    { "from": "BasicPrinter", "to": "Printer", "type": "implements" },
    { "from": "OfficeMachine", "to": "Printer", "type": "implements" },
    { "from": "OfficeMachine", "to": "Scanner", "type": "implements" },
    { "from": "OfficeMachine", "to": "Fax", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Printer", "Scanner", "Fax"],
      "caption": "Machine becomes three interfaces, one per job. Each holds only what one kind of caller uses."
    },
    {
      "show": ["Printer", "Scanner", "Fax", "BasicPrinter", "OfficeMachine"],
      "focus": ["BasicPrinter->Printer", "OfficeMachine->Printer", "OfficeMachine->Scanner", "OfficeMachine->Fax"],
      "caption": "BasicPrinter implements only Printer, so it has no fake methods. OfficeMachine implements all three, because it can do all three."
    },
    {
      "show": ["PrintQueue", "ScanToEmail", "FaxSender", "Printer", "Scanner", "Fax", "BasicPrinter", "OfficeMachine"],
      "focus": ["PrintQueue->Printer", "ScanToEmail->Scanner", "FaxSender->Fax"],
      "caption": "Each client depends on exactly the interface it calls. A change to Fax now reaches only FaxSender and OfficeMachine."
    }
  ]
}
```

Interfaces this small are sometimes called role interfaces, because each one names a role that very different classes can play. Many of the JDK's best-known interfaces are this size: `Runnable`, `Comparable` and `AutoCloseable` each have one abstract method.

## The compiler now catches the mistake

Go back to the bug from the start, handing the basic printer to `ScanToEmail`. Here is that same call against the split interfaces:

```java title="Desk.java"
public class Desk {
    public static void main(String[] args) {
        new ScanToEmail().send(new BasicPrinter(), "invoice.pdf");
    }
}

interface Printer {
    void print(String doc);
}

interface Scanner {
    void scan(String doc);
}

class BasicPrinter implements Printer {
    public void print(String doc) {
        System.out.println("Basic printer prints " + doc);
    }
}

class ScanToEmail {
    void send(Scanner scanner, String doc) {
        scanner.scan(doc);
        System.out.println("Emailed " + doc);
    }
}
```

```text title="Output"
Desk.java:3: error: method send in class ScanToEmail cannot be applied to given types;
        new ScanToEmail().send(new BasicPrinter(), "invoice.pdf");
                         ^
  required: Scanner,String
  found:    BasicPrinter,String
  reason: argument mismatch; BasicPrinter cannot be converted to Scanner
1 error
error: compilation failed
```

The call no longer compiles, because `BasicPrinter` never claimed to be a `Scanner`. The bug that used to crash at run time, inside a class that wasn't at fault, is now a compile error on the exact line that is wrong. That is the real payoff: the types say what each object can do, so the compiler can check every call.

## Fake methods are the smell

You rarely spot a fat interface by reading the interface itself. You spot it in the classes that implement it, as methods that pretend. These are the signs to look for:

| You see | It means |
| --- | --- |
| a method whose whole body is `throw new UnsupportedOperationException()` | the class signed a contract it can't keep |
| an empty method, or one that returns `null` or `false` to mean "can't" | the same lie, told quietly, so nothing even crashes |
| a `default` method in the interface that only throws | the fake method moved into the interface, and still fails at run time |
| callers checking `canScan()` or `instanceof` before each call | the type promises more than its objects deliver |
| a caller that uses two methods of a ten-method interface | the interface was shaped around one implementer, not around its callers |

A throwing `scan` also breaks a promise: code written for any `Machine` fails when it gets a `BasicPrinter`. That is the Liskov problem from [lesson 41](/learn/oop-java/41-liskov-substitution). Interface Segregation fixes it from the other side. Instead of a subtype breaking the promise, the promise is never made.

## Split by client, not by method

Splitting can go too far. One interface per method, everywhere, leaves classes implementing a dozen interfaces and callers juggling three parameters to do one job. Use the table from before: methods that the same clients always call together stay in one interface. If every caller of `print` also calls `cancel`, then `Printer` holds both.

The JDK shows the trade-off made the other way, on purpose. `List` declares `add` and `remove`, but its documentation marks them as optional operations, which an implementation may refuse: the list returned by `List.of(...)` throws `UnsupportedOperationException` from both. The collection designers chose one wide interface because separate modifiable, unmodifiable and fixed-size versions of every collection type would have multiplied the number of interfaces. Interface Segregation is a force you weigh against having too many types, not a law.

## Common mistakes

Each card is one way the fake-method smell shows up in real code.

```predict-output
{
  "title": "An empty method",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Machine machine = new BasicPrinter();",
    "        machine.fax(\"invoice.pdf\", \"555-0100\");",
    "        System.out.println(\"Fax sent\");",
    "    }",
    "}",
    "",
    "interface Machine {",
    "    void print(String doc);",
    "    void fax(String doc, String to);",
    "}",
    "",
    "class BasicPrinter implements Machine {",
    "    public void print(String doc) {",
    "        System.out.println(\"Printing \" + doc);",
    "    }",
    "",
    "    public void fax(String doc, String to) {}",
    "}"
  ],
  "options": ["Fax sent", "UnsupportedOperationException", "Compile error: fax has no body"],
  "answer": 0,
  "output": ["Fax sent"],
  "why": "An empty body is a valid method, so it compiles and returns normally. The program reports a fax that was never sent. A silent fake is worse than one that throws."
}
```

```predict-output
{
  "title": "A default method that throws",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        Machine machine = new BasicPrinter();",
    "        machine.print(\"report.pdf\");",
    "        machine.scan(\"contract.pdf\");",
    "    }",
    "}",
    "",
    "interface Machine {",
    "    void print(String doc);",
    "    default void scan(String doc) {",
    "        throw new UnsupportedOperationException(\"cannot scan\");",
    "    }",
    "}",
    "",
    "class BasicPrinter implements Machine {",
    "    public void print(String doc) {",
    "        System.out.println(\"Printing \" + doc);",
    "    }",
    "}"
  ],
  "options": ["Compile error: BasicPrinter must implement scan", "Printing report.pdf, then UnsupportedOperationException", "Printing report.pdf only"],
  "answer": 1,
  "output": ["Printing report.pdf"],
  "error": "UnsupportedOperationException: cannot scan",
  "why": "The default lets BasicPrinter compile without writing scan, but the default still throws. The fake method moved into the interface; the run-time crash stayed."
}
```

```predict-output
{
  "title": "The JDK's own fat interface",
  "code": [
    "import java.util.List;",
    "",
    "public class Main {",
    "    public static void main(String[] args) {",
    "        List<String> names = List.of(\"Ann\");",
    "        names.add(\"Bob\");",
    "        System.out.println(names);",
    "    }",
    "}"
  ],
  "options": ["[Ann, Bob]", "Compile error", "UnsupportedOperationException"],
  "answer": 2,
  "error": "UnsupportedOperationException",
  "why": "List declares add, so the call compiles. The list from List.of can't change, so its add throws. The JDK accepted this optional operation to keep the collection interfaces few."
}
```

## In the interview

### "Explain the Interface Segregation Principle with an example."

No client should be forced to depend on methods it doesn't use. Take a `Machine` interface with `print`, `scan` and `fax`. A basic printer that implements it has to fake `scan` and `fax`, usually by throwing `UnsupportedOperationException`, and code holding a `Machine` can call `scan` on it and crash at run time. The fix is to split `Machine` by who calls it, into `Printer`, `Scanner` and `Fax`. The basic printer implements only `Printer`, an office machine implements all three, and each caller asks for just the interface it uses, so a misuse becomes a compile error.

**Next they ask:** "How do you spot a fat interface?" In its implementations: methods that throw `UnsupportedOperationException`, do nothing or return a dummy value, and callers that use a small slice of a big interface.

**And then:** "Doesn't that lead to lots of tiny interfaces?" Not if you split by client rather than by method. Methods that the same callers use together stay together, and sometimes a wide interface is the right call, as the JDK decided for `List`.

> [!INTERVIEW]
> In a design round, if you catch yourself writing `throw new UnsupportedOperationException()` in a class you just designed, say so and split the interface on the spot. Noticing your own fake method is exactly what the interviewer is checking for.

## Key takeaways

- Interface Segregation means no client depends on methods it doesn't use: give each kind of caller an interface with just the methods it calls.
- A fat interface forces implementers to write fake methods, and those fail at run time, far from the code that made the mistake.
- Methods that throw `UnsupportedOperationException`, do nothing, or are hidden behind a throwing `default` are the smell to look for.
- After the split, a class implements every interface it can honour, and passing an object that can't do the job becomes a compile error.
- Split by client, not by method: methods the same callers use together stay in one interface.

## Test your knowledge

```lesson-check
{
  "id": "oop-42-meaning",
  "label": "Quick check",
  "question": "The Interface Segregation Principle says:",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "every interface should have exactly one method", "feedback": "No. You split by client, so methods the same callers use together stay in one interface." },
    { "id": "b", "text": "a class should implement only one interface", "feedback": "No. OfficeMachine implements three, and that is the fix, not the problem." },
    { "id": "c", "text": "no client should be forced to depend on methods it doesn't use", "feedback": "Correct. Each caller gets an interface holding only what it calls." }
  ]
}
```

```lesson-check
{
  "id": "oop-42-smell",
  "label": "Quick check",
  "question": "Which of these is the clearest sign of a fat interface?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "A class that implements three interfaces", "feedback": "No. Implementing several small interfaces is what a good split looks like." },
    { "id": "b", "text": "An implementation whose fax() only throws UnsupportedOperationException", "feedback": "Correct. A fake method means the class signed a contract it can't keep." },
    { "id": "c", "text": "An interface with a default method", "feedback": "No. A default that does real work is fine. Only a default that throws hides the smell." }
  ]
}
```

```lesson-check
{
  "id": "oop-42-compile",
  "label": "Quick check",
  "question": "After the split, BasicPrinter implements only Printer. What happens when you pass one to send(Scanner scanner, String doc)?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "A compile error: BasicPrinter cannot be converted to Scanner", "feedback": "Correct. The type now says what the object can do, so the compiler rejects the call." },
    { "id": "b", "text": "UnsupportedOperationException at run time", "feedback": "No. That was the fat-interface version, where the call compiled because BasicPrinter was a Machine." },
    { "id": "c", "text": "It runs and scans nothing", "feedback": "No. BasicPrinter has no scan method at all, so the call can't be written." }
  ]
}
```
