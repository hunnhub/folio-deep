---
title: "Ordering: Comparable and Comparator"
description: "Comparable gives a class one natural order, and a Comparator sorts it any other way without touching the class. How a sort asks, how to build comparators from keys, and two traps."
section: "What Every Class Must Get Right"
order: 26
---

Sorting a list of names takes one line: `Collections.sort(names)`. Write the same line for a list of employees and the program doesn't even compile. Java knows how to put Strings in order, but nothing tells it whether one `Employee` comes before another.

And there is rarely only one right answer. HR wants employees by name, payroll by salary, the office manager by department. Java answers with two interfaces, `Comparable` and `Comparator`, and "what's the difference?" is one of the most asked Java interview questions.

> [!IDEA]
> Comparable gives a class its one natural order, written inside the class. A Comparator is a separate object that sorts the class any other way, without touching it.

## Sorting needs to know which comes first

Here is the program that fails. Read the compiler's message closely, because it lists the two ways out:

```java title="Sorting.java"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Sorting {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Ravi", "Meera", "Asha"));
        Collections.sort(names);
        System.out.println(names);

        List<Employee> staff = new ArrayList<>();
        staff.add(new Employee(104, "Ravi"));
        staff.add(new Employee(101, "Meera"));
        Collections.sort(staff);
    }
}

class Employee {
    private final int id;
    private final String name;

    Employee(int id, String name) {
        this.id = id;
        this.name = name;
    }
}
```

```text title="Output"
Sorting.java:14: error: no suitable method found for sort(List<Employee>)
        Collections.sort(staff);
                   ^
    method Collections.<T#1>sort(List<T#1>) is not applicable
      (inference variable T#1 has incompatible bounds
        equality constraints: Employee
        upper bounds: Comparable<? super T#1>)
    method Collections.<T#2>sort(List<T#2>,Comparator<? super T#2>) is not applicable
      (cannot infer type-variable(s) T#2
        (actual and formal argument lists differ in length))
  where T#1,T#2 are type-variables:
    T#1 extends Comparable<? super T#1> declared in method <T#1>sort(List<T#1>)
    T#2 extends Object declared in method <T#2>sort(List<T#2>,Comparator<? super T#2>)
1 error
error: compilation failed
```

The message is long, but what it says is simple. Line 8, which sorts Strings, is fine; line 14 is the problem. `Collections.sort` comes in two versions, and neither fits. The first takes only a list, and its `upper bounds: Comparable` line means the elements must be `Comparable`. The second takes a list and a `Comparator`, and this call passed none. So either `Employee` learns to order itself, or you hand the sort something that knows how. (`T#1` and `T#2` are just the compiler's names for "the element type".)

## The answer is negative, zero or positive

A sort never looks at the whole list at once. It picks two elements, asks which of them comes first, moves things, and repeats until the list is in order. Both ways out answer that question the same way, with one `int`. Strings already know how, and `Integer.compare` does the same for two ints:

```java title="Ask.java"
public class Ask {
    public static void main(String[] args) {
        System.out.println("Asha".compareTo("Ravi"));
        System.out.println("Ravi".compareTo("Asha"));
        System.out.println("Asha".compareTo("Asha"));
        System.out.println(Integer.compare(7, 3));
    }
}
```

```text title="Output"
-17
17
0
1
```

The rule is the same everywhere:

- **negative**: the first comes before the second, so Asha goes before Ravi;
- **zero**: the two tie;
- **positive**: the first comes after the second.

Only the sign is part of the rule. The -17 happens to be the distance from R to A in character codes, but another class may answer -1 or -500 for the same thing. So never test `compareTo(...) == -1`; test `< 0`.

## Comparable gives a class its natural order

The first way out is to let `Employee` answer the question itself. A class does that by implementing `Comparable<Employee>`, an interface ([lesson 23](/learn/oop-java/23-interfaces)) with one method, `compareTo(Employee other)`. It compares `this` employee with `other` and returns the sign. Here, ids decide. Switch to the `Company.java` tab to see the sort:

```java title="Employee.java"
public class Employee implements Comparable<Employee> {
    private final int id;
    private final String name;
    private final String dept;
    private final long salary;

    public Employee(int id, String name, String dept, long salary) {
        this.id = id;
        this.name = name;
        this.dept = dept;
        this.salary = salary;
    }

    public int id() { return id; }
    public String name() { return name; }
    public String dept() { return dept; }
    public long salary() { return salary; }

    @Override
    public int compareTo(Employee other) {
        return Integer.compare(id, other.id);
    }

    @Override
    public String toString() {
        // %-5s pads to 5 characters, so the columns line up
        return String.format("%d %-5s %-5s %d", id, name, dept, salary);
    }
}
```

```java title="Company.java"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Company {
    static List<Employee> staff() {
        List<Employee> staff = new ArrayList<>();
        staff.add(new Employee(104, "Ravi", "Ops", 90_000));
        staff.add(new Employee(101, "Meera", "Eng", 120_000));
        staff.add(new Employee(103, "Asha", "Eng", 90_000));
        staff.add(new Employee(102, "Kabir", "Sales", 75_000));
        staff.add(new Employee(105, "Zoya", "Ops", 120_000));
        return staff;
    }

    public static void main(String[] args) {
        List<Employee> staff = staff();
        Collections.sort(staff);
        for (Employee e : staff) {
            System.out.println(e);
        }
    }
}
```

```text title="Output"
101 Meera Eng   120000
102 Kabir Sales 75000
103 Asha  Eng   90000
104 Ravi  Ops   90000
105 Zoya  Ops   120000
```

Three things make this work:

1. `implements Comparable<Employee>` says what an Employee can be compared with, so `compareTo` takes an `Employee` and needs no cast.
2. `Integer.compare(id, other.id)` works out the sign for you. You will often see `return id - other.id;` instead. It works for small ids, but subtraction can overflow, as the first of the Common mistakes shows.
3. `Collections.sort(staff)` now compiles, because every Employee can answer "which comes first?" on its own.

The order a class defines for itself is called its natural order. String's is alphabetical, Integer's is numeric, and Employee's is by id. Anything that sorts without being told how uses it, such as `Collections.sort(list)` or a `TreeSet`, a set that keeps its elements sorted. But a class has only one `compareTo`, so it gets exactly one natural order. That is the limit of Comparable.

## A Comparator is an order outside the class

Now payroll wants the staff by salary. You could rewrite `compareTo`, but then every sort that relied on the id order silently changes, and HR still wants names. Sometimes you can't edit the class at all: `String` belongs to the JDK.

A Comparator solves this. `Comparator<Employee>` is an interface in `java.util` with one method to write, `compare(a, b)`, which takes two employees and answers with the same sign rule. The order lives in a class of its own. In these tabs, `BySalary` is new, the `main` in `Company` now passes one to `sort`, and `Employee.java` is the file from above, untouched:

```java title="BySalary.java"
import java.util.Comparator;

public class BySalary implements Comparator<Employee> {
    @Override
    public int compare(Employee a, Employee b) {
        return Long.compare(a.salary(), b.salary());
    }
}
```

```java title="Company.java"
import java.util.ArrayList;
import java.util.List;

public class Company {
    static List<Employee> staff() {
        List<Employee> staff = new ArrayList<>();
        staff.add(new Employee(104, "Ravi", "Ops", 90_000));
        staff.add(new Employee(101, "Meera", "Eng", 120_000));
        staff.add(new Employee(103, "Asha", "Eng", 90_000));
        staff.add(new Employee(102, "Kabir", "Sales", 75_000));
        staff.add(new Employee(105, "Zoya", "Ops", 120_000));
        return staff;
    }

    public static void main(String[] args) {
        List<Employee> staff = staff();
        staff.sort(new BySalary());
        for (Employee e : staff) {
            System.out.println(e);
        }
    }
}
```

```java title="Employee.java"
public class Employee implements Comparable<Employee> {
    private final int id;
    private final String name;
    private final String dept;
    private final long salary;

    public Employee(int id, String name, String dept, long salary) {
        this.id = id;
        this.name = name;
        this.dept = dept;
        this.salary = salary;
    }

    public int id() { return id; }
    public String name() { return name; }
    public String dept() { return dept; }
    public long salary() { return salary; }

    @Override
    public int compareTo(Employee other) {
        return Integer.compare(id, other.id);
    }

    @Override
    public String toString() {
        // %-5s pads to 5 characters, so the columns line up
        return String.format("%d %-5s %-5s %d", id, name, dept, salary);
    }
}
```

```text title="Output"
102 Kabir Sales 75000
104 Ravi  Ops   90000
103 Asha  Eng   90000
101 Meera Eng   120000
105 Zoya  Ops   120000
```

`staff.sort(new BySalary())` hands the sort an object to ask. For every pair, the sort calls that object's `compare` and never looks at `compareTo`. `Long.compare` does for a `long` what `Integer.compare` does for an `int`.

Step through the diagram to see where each order lives:

```class-diagram
{
  "title": "Where each order lives",
  "types": [
    { "name": "Comparable<Employee>", "kind": "interface", "at": [0, 0], "members": ["+ compareTo(Employee other) : int"] },
    { "name": "Comparator<Employee>", "kind": "interface", "at": [1, 0], "members": ["+ compare(Employee, Employee) : int"] },
    { "name": "Employee", "at": [0, 1], "members": ["- id : int", "- name : String", "- dept : String", "- salary : long", "+ compareTo(Employee other) : int"] },
    { "name": "BySalary", "at": [1, 1], "members": ["+ compare(Employee, Employee) : int"] }
  ],
  "relations": [
    { "from": "Employee", "to": "Comparable<Employee>", "type": "implements" },
    { "from": "BySalary", "to": "Comparator<Employee>", "type": "implements" },
    { "from": "BySalary", "to": "Employee", "type": "dependency", "label": "orders" }
  ],
  "steps": [
    {
      "show": ["Comparable<Employee>", "Employee"],
      "caption": "The natural order is a method inside Employee. One class has one compareTo, so it has one natural order."
    },
    {
      "show": ["Comparable<Employee>", "Employee", "Comparator<Employee>", "BySalary"],
      "focus": ["BySalary", "BySalary->Employee"],
      "caption": "BySalary is a class of its own that only uses Employee. Adding it changed no line of Employee."
    }
  ]
}
```

Because a Comparator is an object, you can make as many as you need, keep them in variables and pass them to methods. Passing in the piece of behaviour that varies, instead of building it in, is the Strategy pattern ([lesson 54](/learn/oop-java/54-strategy)).

## Comparators built from keys

Look at `BySalary` again. It pulls one value out of each employee, the salary, and compares the two values. Almost every comparator has that shape, so `Comparator` has static methods that build one for you:

```java
Comparator<Employee> bySalary = Comparator.comparing(Employee::salary);
```

`Employee::salary` is a method reference, which means "call `salary()` on each employee". `comparing` uses it to get both salaries, then compares them by their natural order. That one line does everything the `BySalary` class did. Method references get their own lesson ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces)); for now, read `Employee::salary` as "by salary".

Two more methods build bigger comparators out of small ones:

- `reversed()` returns a comparator with every answer flipped, so the highest salary comes first.
- `thenComparing(key)` breaks ties: when the comparator so far says 0, it compares by the next key.

So `Comparator.comparing(Employee::salary).reversed().thenComparing(Employee::name)` reads left to right: by salary, highest first, and equal salaries by name. Switch tabs to see one list, and one `Employee` class that never changes, in three orders:

```code-compare
{
  "title": "One list, three comparators",
  "panes": [
    {
      "label": "By name",
      "tone": "neutral",
      "code": [
        "List<Employee> staff = Company.staff();",
        "staff.sort(Comparator.comparing(Employee::name));",
        "for (Employee e : staff) {",
        "    System.out.println(e);",
        "}"
      ],
      "notes": [{ "line": 2, "text": "Names are Strings, so they compare alphabetically." }],
      "output": [
        "103 Asha  Eng   90000",
        "102 Kabir Sales 75000",
        "101 Meera Eng   120000",
        "104 Ravi  Ops   90000",
        "105 Zoya  Ops   120000"
      ]
    },
    {
      "label": "By salary, highest first",
      "tone": "neutral",
      "code": [
        "List<Employee> staff = Company.staff();",
        "staff.sort(Comparator.comparing(Employee::salary)",
        "        .reversed()",
        "        .thenComparing(Employee::name));",
        "for (Employee e : staff) {",
        "    System.out.println(e);",
        "}"
      ],
      "notes": [
        { "line": 3, "text": "Flips the salary order, so 120000 comes first." },
        { "line": 4, "text": "Only used on a tie: Meera before Zoya, Asha before Ravi." }
      ],
      "output": [
        "101 Meera Eng   120000",
        "105 Zoya  Ops   120000",
        "103 Asha  Eng   90000",
        "104 Ravi  Ops   90000",
        "102 Kabir Sales 75000"
      ]
    },
    {
      "label": "By department",
      "tone": "neutral",
      "code": [
        "List<Employee> staff = Company.staff();",
        "staff.sort(Comparator.comparing(Employee::dept));",
        "for (Employee e : staff) {",
        "    System.out.println(e);",
        "}"
      ],
      "notes": [{ "line": 2, "text": "No tie-breaker, so employees in one department keep the order they were added in." }],
      "output": [
        "101 Meera Eng   120000",
        "103 Asha  Eng   90000",
        "104 Ravi  Ops   90000",
        "105 Zoya  Ops   120000",
        "102 Kabir Sales 75000"
      ]
    }
  ],
  "verdict": "Employee was never edited. Each order is a separate Comparator, built from keys in one line."
}
```

Look at the department tab: Meera comes before Asha, even though A comes before M. That comparator only looks at departments, so the two tie, and Java's sort for objects is stable: elements that tie keep the order they had. Meera was added first, so she stays first. To sort names inside each department, say so with `.thenComparing(Employee::name)`.

> [!TIP]
> `reversed()` flips everything built before it. That is why it sits right after the salary in the chain: at the end, it would flip the names too.

## A TreeSet treats zero as "the same"

A `TreeSet` decides where each new element goes by comparing it with the elements already there. It never calls `equals` or `hashCode` ([lesson 25](/learn/oop-java/25-equals-and-hashcode)). So when `compare` returns 0, the set concludes the element is already in and leaves it out. There is no exception and no warning; `add` just returns false. Compare the two panes:

```code-compare
{
  "title": "A tie in a TreeSet drops an employee",
  "panes": [
    {
      "label": "Salary only",
      "tone": "bad",
      "code": [
        "Set<Employee> set = new TreeSet<>(",
        "        Comparator.comparing(Employee::salary));",
        "set.addAll(Company.staff());",
        "for (Employee e : set) {",
        "    System.out.println(e.name());",
        "}"
      ],
      "notes": [{ "line": 3, "text": "Asha earns what Ravi earns, so compare says 0 and she is left out. So is Zoya." }],
      "output": ["Kabir", "Ravi", "Meera"]
    },
    {
      "label": "Salary, then id",
      "tone": "good",
      "code": [
        "Set<Employee> set = new TreeSet<>(",
        "        Comparator.comparing(Employee::salary)",
        "                .thenComparing(Employee::id));",
        "set.addAll(Company.staff());",
        "for (Employee e : set) {",
        "    System.out.println(e.name());",
        "}"
      ],
      "notes": [{ "line": 3, "text": "Ids are unique, so compare returns 0 only for the same employee." }],
      "output": ["Kabir", "Asha", "Ravi", "Meera", "Zoya"]
    }
  ],
  "verdict": "A TreeSet finds duplicates with compare alone. End the order with a unique key and nobody is dropped."
}
```

Which employee survives a tie depends only on who was added first, which is rarely what anyone meant. Ending the chain with the id, which is unique, means two different employees never tie.

The rule behind this: an order should return 0 exactly when `equals` would return true. Java calls such an order consistent with equals. A `TreeMap` follows the same logic for its keys, so there a tie quietly replaces the value stored under the other key.

## Common mistakes

Three traps interviewers like. Try each one before you reveal the answer.

```predict-output
{
  "title": "Comparing by subtracting",
  "code": [
    "int a = 2_000_000_000;",
    "int b = -2_000_000_000;",
    "System.out.println(a - b);",
    "System.out.println(Integer.compare(a, b));"
  ],
  "options": ["4000000000, then 1", "-294967296, then 1", "Compile error: the result is too big"],
  "answer": 1,
  "output": ["-294967296", "1"],
  "why": "4,000,000,000 doesn't fit in an int, so the subtraction wraps around to a negative number. A compareTo returning a - b would put a first. Integer.compare never subtracts, so its sign is always right."
}
```

```predict-output
{
  "title": "reversed() at the end of the chain",
  "code": [
    "List<Employee> staff = Company.staff();",
    "staff.sort(Comparator.comparing(Employee::salary)",
    "        .thenComparing(Employee::name)",
    "        .reversed());",
    "System.out.println(staff.get(0).name() + \" \" + staff.get(1).name());"
  ],
  "options": ["Meera Zoya", "Zoya Meera", "Kabir Asha"],
  "answer": 1,
  "output": ["Zoya Meera"],
  "why": "reversed() flips the whole comparator built before it, the name tie-break included. The highest salaries still come first, but within a tie the names now run from Z to A."
}
```

```predict-output
{
  "title": "Equal, or the same?",
  "code": [
    "import java.math.BigDecimal;",
    "",
    "BigDecimal a = new BigDecimal(\"1.0\");",
    "BigDecimal b = new BigDecimal(\"1.00\");",
    "Set<BigDecimal> hash = new HashSet<>(List.of(a, b));",
    "Set<BigDecimal> tree = new TreeSet<>(List.of(a, b));",
    "System.out.println(hash.size() + \" \" + tree.size());"
  ],
  "options": ["2 2", "1 1", "2 1"],
  "answer": 2,
  "output": ["2 1"],
  "why": "BigDecimal's equals counts decimal places, so 1.0 and 1.00 are not equal and the HashSet keeps both. Its compareTo says they tie, and a TreeSet goes by compareTo alone."
}
```

## In the interview

### "What's the difference between Comparable and Comparator?"

Comparable is implemented by the class itself. Its one method, `compareTo(other)`, defines the class's natural order, which `Collections.sort(list)` and a plain `TreeSet` use, and a class can have only one. Comparator is a separate object with `compare(a, b)`, so you can write as many orders as you need without touching the class, even for classes you can't edit, like `String`. Both return negative, zero or positive. For example, `Employee` is naturally ordered by id, and a salary report sorts with `Comparator.comparing(Employee::salary).reversed().thenComparing(Employee::name)`.

| | Comparable | Comparator |
| --- | --- | --- |
| Package | `java.lang` | `java.util` |
| Method | `compareTo(T other)` | `compare(T a, T b)` |
| Lives | inside the class | in a separate object |
| How many | one per class | as many as you like |
| Used by | `Collections.sort(list)`, `new TreeSet<>()` | `list.sort(c)`, `new TreeSet<>(c)` |

**Next they ask:** "Why not return `a - b`?" Subtraction can overflow. With large or negative values the result wraps around and the sign flips, so elements sort the wrong way. `Integer.compare` and `Long.compare` never subtract.

**And then:** "What does consistent with equals mean?" `compareTo` returns 0 exactly when `equals` returns true. `TreeSet` and `TreeMap` use only the comparison, so an order that ties two unequal objects silently drops one. `BigDecimal` is the classic case: 1.0 and 1.00 compare as equal but are not `equals`.

> [!INTERVIEW]
> In a coding round, build comparators with `Comparator.comparing` chains instead of writing `compare` by hand. They are shorter, they can't overflow, and the chain reads like the requirement: by salary, highest first, then by name.

## Key takeaways

- A sort asks one question over and over: which of these two comes first? The answer is negative, zero or positive, and only the sign matters.
- Comparable puts one natural order inside the class itself, and `Collections.sort` and a plain `TreeSet` use it.
- A Comparator is a separate object that orders a class any other way, without editing it, and you can have as many as you need.
- Build comparators from keys: `Comparator.comparing(key)`, `reversed()` to flip everything built so far, and `thenComparing(key)` to break ties.
- Compare numbers with `Integer.compare` or `Long.compare`, never by subtracting, and end a `TreeSet`'s order with a unique key, because 0 means "duplicate".

## Test your knowledge

```lesson-check
{
  "id": "oop-26-cannot-edit",
  "label": "Quick check",
  "question": "You need to sort a List<String> by length. What do you use?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Change String's compareTo to compare lengths", "feedback": "No. String belongs to the JDK, so you can't edit it, and its natural order stays alphabetical." },
    { "id": "b", "text": "A Comparator, such as Comparator.comparing(String::length)", "feedback": "Correct. A Comparator orders a class from the outside, so it works even for classes you can't edit." },
    { "id": "c", "text": "A subclass of String that overrides compareTo", "feedback": "No. String is final, so it can't be extended, and a Comparator does the job without any subclass." }
  ]
}
```

```lesson-check
{
  "id": "oop-26-sign",
  "label": "Quick check",
  "question": "compare(a, b) returns 42. In an ascending sort, where does a go?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Before b", "feedback": "No. A negative answer puts a first. 42 is positive." },
    { "id": "b", "text": "42 places after b", "feedback": "No. Only the sign means anything. The size is whatever the method happened to compute." },
    { "id": "c", "text": "After b", "feedback": "Correct. A positive answer means a comes after b." }
  ]
}
```

```lesson-check
{
  "id": "oop-26-treeset-ties",
  "label": "Quick check",
  "question": "A TreeSet<Employee> ordered by salary keeps losing employees who earn the same. What fixes it?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "End the comparator with .thenComparing(Employee::id)", "feedback": "Correct. Ids are unique, so compare returns 0 only for the same employee." },
    { "id": "b", "text": "Override equals and hashCode in Employee", "feedback": "No. A TreeSet never calls them. It decides duplicates with compare alone." },
    { "id": "c", "text": "Add .reversed() to the comparator", "feedback": "No. Reversing flips the order, but a tie flipped is still 0, so the same employees are dropped." }
  ]
}
```
