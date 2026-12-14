---
title: "Predict the output: the gauntlet"
description: "Thirty trick snippets from across the guide, three per rule, from the String pool to ConcurrentModificationException. Commit to an answer, then read the rule behind it."
section: "Interview Sprint"
order: 71
---

An interviewer puts eight lines of Java on the screen and asks one question: what does this print? The code is short on purpose. Each snippet hides a single rule, so a candidate who knows the rule answers in seconds, and one who reads the code the way it looks gets it wrong.

Here are 30 of those snippets, three for each rule interviewers lean on most, in the order the guide teaches them. Every rule comes from an earlier lesson, and each card's reason names it, so a miss tells you exactly what to reread. Pick an answer before you open a card: a guess you never committed to teaches you nothing.

> [!IDEA]
> Name the rule a snippet is testing before you predict its output, because the answer follows from the rule, not from what the code looks like it does.

> [!NOTE]
> A card that shows bare statements runs them inside `main`, with `java.util` imported. Lines that start with `static` are members of that same class, so `static class Dog` is a nested class and `static void swap` is a method `main` can call.

## Two equal Strings are one object only sometimes

`==` on two Strings asks whether they are one object, and that depends on where each came from: literals and compile-time constants share one copy in the String pool, and anything built while the program runs is new ([lesson 04](/learn/oop-java/04-identity-and-equality)).

```predict-output
{
  "title": "A literal, a joined literal, a new String",
  "code": [
    "String a = \"Java\";",
    "String b = \"Ja\" + \"va\";",
    "String c = new String(\"Java\");",
    "System.out.println(a == b);",
    "System.out.println(a == c);",
    "System.out.println(a == c.intern());"
  ],
  "options": ["true, false, true", "false, false, true", "true, false, false", "false, false, false"],
  "answer": 0,
  "output": ["true", "false", "true"],
  "why": "The compiler joins \"Ja\" + \"va\" itself, so b is the pooled literal. new always builds a fresh object, and intern() returns the pooled one (lesson 04)."
}
```

```predict-output
{
  "title": "The same characters, made by a method",
  "code": [
    "String name = \"rex\";",
    "String loud = name.toUpperCase();",
    "System.out.println(loud.equals(\"REX\"));",
    "System.out.println(loud == \"REX\");"
  ],
  "options": ["true, true", "false, false", "true, false"],
  "answer": 2,
  "output": ["true", "false"],
  "why": "toUpperCase builds its result while the program runs, so it is a new String outside the pool. equals compares characters, == compares arrows (lesson 04)."
}
```

```predict-output
{
  "title": "Two builders with the same text",
  "code": [
    "StringBuilder a = new StringBuilder(\"pen\");",
    "StringBuilder b = new StringBuilder(\"pen\");",
    "System.out.println(a.equals(b));",
    "System.out.println(a.toString().equals(b.toString()));"
  ],
  "options": ["true, true", "false, true", "Compile error"],
  "answer": 1,
  "output": ["false", "true"],
  "why": "StringBuilder never overrides equals, so it keeps Object's identity check, and these are two objects. Compare their toString() results instead (lesson 04)."
}
```

## Boxed numbers: the cache, and when unboxing happens

Autoboxing calls `Integer.valueOf`, which hands out one cached object for each value from -128 to 127 and a new one for anything else, and taking the number back out of a null Integer throws ([lesson 03](/learn/oop-java/03-references)).

```predict-output
{
  "title": "Scores out of a list",
  "code": [
    "List<Integer> scores = List.of(100, 100, 1000, 1000);",
    "System.out.println(scores.get(0) == scores.get(1));",
    "System.out.println(scores.get(2) == scores.get(3));"
  ],
  "options": ["true, true", "true, false", "false, false"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "Each int is boxed with Integer.valueOf on its way into the list: both 100s get the one cached object, each 1000 a new one, and == compares arrows (lesson 04)."
}
```

```predict-output
{
  "title": "At most, at least, but not equal",
  "code": [
    "Integer a = 500, b = 500;",
    "System.out.println(a <= b);",
    "System.out.println(a >= b);",
    "System.out.println(a == b);"
  ],
  "options": ["true, true, false", "true, true, true", "false, false, false"],
  "answer": 0,
  "output": ["true", "true", "false"],
  "why": "<= and >= work only on numbers, so both Integers are unboxed to 500. == also works on references, so it compares two different objects (lesson 04)."
}
```

```predict-output
{
  "title": "Reading a missing key into an int",
  "code": [
    "Map<String, Integer> stock = new HashMap<>();",
    "stock.put(\"pen\", 12);",
    "int ink = stock.get(\"ink\");",
    "System.out.println(ink);"
  ],
  "options": ["0", "null", "NullPointerException"],
  "answer": 2,
  "error": "NullPointerException: Cannot invoke \"java.lang.Integer.intValue()\" because the return value of \"java.util.Map.get(Object)\" is null",
  "why": "get returns null for a missing key, and storing null in an int means calling intValue() on it. getOrDefault(\"ink\", 0) avoids it (lesson 03)."
}
```

## Arguments are copies, arrows included

Java passes a copy of every argument, and for an object that copy is an arrow: a method can change the object the arrow leads to, but never the caller's variable ([lesson 06](/learn/oop-java/06-pass-by-value)).

```predict-output
{
  "title": "A swap method",
  "code": [
    "static class Dog {",
    "    String name;",
    "    Dog(String name) { this.name = name; }",
    "}",
    "",
    "static void swap(Dog a, Dog b) {",
    "    Dog t = a;",
    "    a = b;",
    "    b = t;",
    "}",
    "",
    "Dog rex = new Dog(\"Rex\"), bo = new Dog(\"Bo\");",
    "swap(rex, bo);",
    "System.out.println(rex.name + \" \" + bo.name);"
  ],
  "options": ["Rex Bo", "Bo Rex", "Compile error"],
  "answer": 0,
  "output": ["Rex Bo"],
  "why": "swap receives copies of the two arrows and exchanges only those copies. rex and bo in main still point where they did (lesson 06)."
}
```

```predict-output
{
  "title": "An element, then the whole array",
  "code": [
    "static void bumpValue(int n) {",
    "    n++;",
    "}",
    "",
    "static void bumpFirst(int[] arr) {",
    "    arr[0]++;",
    "}",
    "",
    "int[] counts = {5};",
    "bumpValue(counts[0]);",
    "bumpFirst(counts);",
    "System.out.println(counts[0]);"
  ],
  "options": ["5", "6", "7"],
  "answer": 1,
  "output": ["6"],
  "why": "counts[0] passes the number 5, so bumpValue changes its own copy. counts passes a copy of the arrow, which still leads to the one array (lesson 06)."
}
```

```predict-output
{
  "title": "Add, then start a new list",
  "code": [
    "static void restock(List<String> items) {",
    "    items.add(\"ink\");",
    "    items = new ArrayList<>();",
    "    items.add(\"cap\");",
    "}",
    "",
    "List<String> cart = new ArrayList<>(List.of(\"pen\"));",
    "restock(cart);",
    "System.out.println(cart);"
  ],
  "options": ["[pen]", "[cap]", "[pen, ink]", "[pen, ink, cap]"],
  "answer": 2,
  "output": ["[pen, ink]"],
  "why": "add follows the copied arrow to the caller's list. Then items is pointed at a new list, so cap lands in a list nothing outside restock can see (lesson 06)."
}
```

## Construction runs in a fixed order

Static setup runs once per class, parent first and top to bottom ([lesson 08](/learn/oop-java/08-static)); then each `new` fills the object one layer at a time from the top of the hierarchy down, each layer running its initializers and then its constructor body ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy)).

```predict-output
{
  "title": "Static blocks, an instance block, two constructors",
  "code": [
    "static class Animal {",
    "    static { System.out.print(\"Animal-static \"); }",
    "    Animal() { System.out.print(\"Animal() \"); }",
    "}",
    "",
    "static class Dog extends Animal {",
    "    static { System.out.print(\"Dog-static \"); }",
    "    { System.out.print(\"Dog-block \"); }",
    "    Dog() { System.out.print(\"Dog()\"); }",
    "}",
    "",
    "new Dog();"
  ],
  "options": [
    "Animal-static Dog-static Dog-block Animal() Dog()",
    "Animal-static Dog-static Animal() Dog-block Dog()",
    "Animal-static Animal() Dog-static Dog-block Dog()"
  ],
  "answer": 1,
  "output": ["Animal-static Dog-static Animal() Dog-block Dog()"],
  "why": "Both classes are set up before the Dog exists, parent first. Then Animal's layer finishes completely before Dog's block and constructor body run (lesson 14)."
}
```

```predict-output
{
  "title": "A static instance declared above its counter",
  "code": [
    "static class Counter {",
    "    static Counter INSTANCE = new Counter();",
    "    static int count = 0;",
    "",
    "    Counter() {",
    "        count++;",
    "    }",
    "}",
    "",
    "System.out.println(Counter.count);"
  ],
  "options": ["0", "1", "Compile error"],
  "answer": 0,
  "output": ["0"],
  "why": "Static initializers run top to bottom. Building INSTANCE raises count to 1, then the next line, count = 0, sets it back. Without the = 0 it prints 1 (lesson 08)."
}
```

```predict-output
{
  "title": "A constructor that asks for the limit",
  "code": [
    "static class Account {",
    "    Account() {",
    "        System.out.println(\"limit \" + limit());",
    "    }",
    "    long limit() { return 0; }",
    "}",
    "",
    "static class Savings extends Account {",
    "    long max = 500;",
    "    @Override",
    "    long limit() { return max; }",
    "}",
    "",
    "Savings s = new Savings();",
    "System.out.println(\"later \" + s.limit());"
  ],
  "options": ["limit 500, later 500", "limit 0, later 0", "limit 0, later 500"],
  "answer": 2,
  "output": ["limit 0", "later 500"],
  "why": "Account's constructor already dispatches to Savings's limit(), but max = 500 runs only after Account's constructor returns, so max is still its default, 0 (lesson 14)."
}
```

## Fields and static methods follow the declared type

Only instance methods are chosen by the object at run time; fields and static methods are picked from the declared type when the code compiles, and a subclass that redeclares one hides it instead of replacing it ([lesson 16](/learn/oop-java/16-hiding-and-private-methods)).

```predict-output
{
  "title": "One Dog, read through three references",
  "code": [
    "static class Animal { String name = \"animal\"; }",
    "static class Dog extends Animal { String name = \"dog\"; }",
    "",
    "Dog d = new Dog();",
    "Animal a = d;",
    "System.out.println(a.name + \" \" + d.name + \" \" + ((Animal) d).name);"
  ],
  "options": ["animal dog dog", "dog dog dog", "animal dog animal"],
  "answer": 2,
  "output": ["animal dog animal"],
  "why": "A Dog holds two name fields. The compiler picks one from the reference's declared type, and a cast only changes that type (lesson 16)."
}
```

```predict-output
{
  "title": "A parent method that reads name",
  "code": [
    "static class Animal {",
    "    String name = \"animal\";",
    "    String hello() { return \"I am \" + name; }",
    "}",
    "",
    "static class Dog extends Animal {",
    "    String name = \"dog\";",
    "}",
    "",
    "System.out.println(new Dog().hello());"
  ],
  "options": ["I am animal", "I am dog", "I am null"],
  "answer": 0,
  "output": ["I am animal"],
  "why": "Inside Animal, name was bound to Animal's field when the code compiled. Dog's name is a second field that Animal's code never sees (lesson 16)."
}
```

```predict-output
{
  "title": "Static methods through an Animal and a null Dog",
  "code": [
    "static class Animal {",
    "    static String kind() { return \"animal\"; }",
    "}",
    "",
    "static class Dog extends Animal {",
    "    static String kind() { return \"dog\"; }",
    "}",
    "",
    "Animal a = new Dog();",
    "Dog d = null;",
    "System.out.println(a.kind() + \" \" + d.kind());"
  ],
  "options": ["dog dog", "animal dog", "NullPointerException"],
  "answer": 1,
  "output": ["animal dog"],
  "why": "a.kind() compiles to Animal.kind() and d.kind() to Dog.kind(), from the declared types alone. No object is consulted, so the null is never touched (lessons 08 and 16)."
}
```

## Overloads are chosen at compile time

The compiler picks an overload from the declared types of the arguments before the program runs: the most specific method that fits wins, and when two fit equally well the call doesn't compile ([lesson 20](/learn/oop-java/20-overloading)).

```predict-output
{
  "title": "Feeding null",
  "code": [
    "static class Animal {}",
    "static class Dog extends Animal {}",
    "",
    "static void feed(Animal a) { System.out.println(\"animal food\"); }",
    "static void feed(Dog d) { System.out.println(\"dog food\"); }",
    "",
    "feed(null);"
  ],
  "options": ["animal food", "dog food", "Compile error: ambiguous", "NullPointerException"],
  "answer": 1,
  "output": ["dog food"],
  "why": "null fits both methods. Every Dog is an Animal, so feed(Dog) is the more specific one, and the compiler picks it (lesson 20)."
}
```

```predict-output
{
  "title": "Printing null, typed and untyped",
  "code": [
    "String name = null;",
    "System.out.println(name);",
    "System.out.println(null);"
  ],
  "options": ["null, then null", "null, then NullPointerException", "Compile error"],
  "answer": 2,
  "error": "error: reference to println is ambiguous",
  "why": "name is a String, so it picks println(String). Bare null fits println(String) and println(char[]), and neither is more specific, so nothing compiles (lesson 20)."
}
```

```predict-output
{
  "title": "A String declared as an Object",
  "code": [
    "static void show(Object o) { System.out.println(\"Object\"); }",
    "static void show(String s) { System.out.println(\"String\"); }",
    "",
    "Object text = \"hello\";",
    "show(text);",
    "show((String) text);"
  ],
  "options": ["Object, then String", "String, then String", "Object, then Object"],
  "answer": 0,
  "output": ["Object", "String"],
  "why": "The overload is chosen from the declared type, not the object. text is declared Object, so show(Object) runs; the cast makes the declared type String (lesson 20)."
}
```

## equals and hashCode must agree, and stay put

A `HashSet` looks an element up by its `hashCode` first and calls `equals(Object)` only on entries with the same hash, so the two methods must agree, and neither answer may change while the element is in the set ([lesson 25](/learn/oop-java/25-equals-and-hashcode)).

```predict-output
{
  "title": "equals written, hashCode forgotten",
  "code": [
    "static class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    @Override",
    "    public boolean equals(Object o) {",
    "        return o instanceof Point p && p.x == x && p.y == y;",
    "    }",
    "}",
    "",
    "List<Point> list = List.of(new Point(1, 2));",
    "Set<Point> set = new HashSet<>(list);",
    "System.out.println(list.contains(new Point(1, 2)));",
    "System.out.println(set.contains(new Point(1, 2)));"
  ],
  "options": ["true, true", "true, false", "false, false"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "A list calls equals alone. The set first matches hashCode, still Object's, which differs per object, so it never calls equals on the stored Point (lesson 25)."
}
```

```predict-output
{
  "title": "Moving a Point that is in a set",
  "code": [
    "static class Point {",
    "    int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    @Override",
    "    public boolean equals(Object o) {",
    "        return o instanceof Point p && p.x == x && p.y == y;",
    "    }",
    "    @Override",
    "    public int hashCode() { return Objects.hash(x, y); }",
    "}",
    "",
    "Point p = new Point(1, 2);",
    "Set<Point> set = new HashSet<>(List.of(p));",
    "p.x = 5;",
    "System.out.println(set.contains(p) + \" \" + set.size());"
  ],
  "options": ["true 1", "false 0", "false 1"],
  "answer": 2,
  "output": ["false 1"],
  "why": "The set filed p under the hash of (1, 2). Now p hashes differently, so contains searches another bucket, and p sits stranded under its old hash (lesson 25)."
}
```

```predict-output
{
  "title": "hashCode written, equals overloaded",
  "code": [
    "static class Point {",
    "    final int x, y;",
    "    Point(int x, int y) { this.x = x; this.y = y; }",
    "    public boolean equals(Point o) { return o.x == x && o.y == y; }",
    "    @Override",
    "    public int hashCode() { return Objects.hash(x, y); }",
    "}",
    "",
    "Point a = new Point(1, 2), b = new Point(1, 2);",
    "Set<Point> set = new HashSet<>(List.of(a));",
    "System.out.println(a.equals(b) + \" \" + set.contains(b));"
  ],
  "options": ["true false", "true true", "false false"],
  "answer": 0,
  "output": ["true false"],
  "why": "The hash finds a's bucket, but HashSet calls equals(Object), and equals(Point) is only an overload beside it, so Object's identity check runs (lesson 25)."
}
```

## A sorted set's duplicates are whatever compares as 0

A `TreeSet` or `TreeMap` never calls `equals` or `hashCode`: when its comparator returns 0, the two are the same element, whatever `equals` would say ([lesson 26](/learn/oop-java/26-comparable-and-comparator)).

```predict-output
{
  "title": "A set of names that ignores case",
  "code": [
    "Set<String> names = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);",
    "names.add(\"Rex\");",
    "names.add(\"rex\");",
    "names.add(\"Bo\");",
    "names.add(\"REX\");",
    "System.out.println(names);"
  ],
  "options": ["[Bo, REX, Rex, rex]", "[Bo, Rex]", "[Bo, REX]"],
  "answer": 1,
  "output": ["[Bo, Rex]"],
  "why": "The order says rex and REX tie with Rex. A tie means the element is already in, so add returns false and the first spelling stays (lesson 26)."
}
```

```predict-output
{
  "title": "A map keyed by word length",
  "code": [
    "Map<String, Integer> byLength =",
    "        new TreeMap<>(Comparator.comparing(String::length));",
    "byLength.put(\"pen\", 1);",
    "byLength.put(\"ink\", 2);",
    "byLength.put(\"eraser\", 3);",
    "System.out.println(byLength);"
  ],
  "options": ["{pen=1, ink=2, eraser=3}", "{ink=2, eraser=3}", "{pen=1, eraser=3}", "{pen=2, eraser=3}"],
  "answer": 3,
  "output": ["{pen=2, eraser=3}"],
  "why": "pen and ink both have length 3, so the comparator calls them the same key. put keeps the key already stored and replaces its value (lesson 26)."
}
```

```predict-output
{
  "title": "A comparator that never says equal",
  "code": [
    "Comparator<String> keepTies = (a, b) -> {",
    "    int c = a.compareTo(b);",
    "    return c == 0 ? 1 : c;",
    "};",
    "Set<String> tags = new TreeSet<>(keepTies);",
    "tags.add(\"sale\");",
    "tags.add(\"sale\");",
    "System.out.println(tags.size() + \" \" + tags.contains(\"sale\"));"
  ],
  "options": ["1 true", "2 true", "2 false", "1 false"],
  "answer": 2,
  "output": ["2 false"],
  "why": "The comparator never returns 0, so the second add finds no duplicate and both stay. contains looks for a comparison of 0 too, so it finds nothing (lesson 26)."
}
```

## finally runs after the return value is decided

`finally` runs however the try block ends, by finishing, returning or throwing ([lesson 28](/learn/oop-java/28-exceptions)), and a `return` inside `try` works out its value before `finally` runs ([lesson 17](/learn/oop-java/17-final)).

```predict-output
{
  "title": "finally changes the returned variable",
  "code": [
    "static int count() {",
    "    int n = 1;",
    "    try {",
    "        return n;",
    "    } finally {",
    "        n = 2;",
    "    }",
    "}",
    "",
    "System.out.println(count());"
  ],
  "options": ["1", "2", "Compile error"],
  "answer": 0,
  "output": ["1"],
  "why": "return n copied 1 out as the result before finally ran. Setting n to 2 changes the variable, not the value already on its way back (lesson 17)."
}
```

```predict-output
{
  "title": "finally changes the returned builder",
  "code": [
    "static StringBuilder note() {",
    "    StringBuilder sb = new StringBuilder(\"pen\");",
    "    try {",
    "        return sb;",
    "    } finally {",
    "        sb.append(\" and ink\");",
    "    }",
    "}",
    "",
    "System.out.println(note());"
  ],
  "options": ["pen", "pen and ink", "Compile error"],
  "answer": 1,
  "output": ["pen and ink"],
  "why": "The value on its way back is an arrow to the builder, and finally appends through that same arrow before the caller prints (lesson 06)."
}
```

```predict-output
{
  "title": "A return in try and another in finally",
  "code": [
    "static String status() {",
    "    try {",
    "        System.out.println(\"charging\");",
    "        return \"paid\";",
    "    } finally {",
    "        return \"pending\";",
    "    }",
    "}",
    "",
    "System.out.println(status());"
  ],
  "options": ["charging, then paid", "charging, then pending", "pending"],
  "answer": 1,
  "output": ["charging", "pending"],
  "why": "return \"paid\" is worked out, then finally runs, and its own return replaces that value. It would swallow an exception the same way (lesson 28)."
}
```

## Changing a collection while you loop over it

A for-each loop walks a collection with a hidden iterator: `ArrayList` and `TreeMap` count every add and remove, and the iterator compares that count with its own each time `next()` hands over an element ([lesson 60](/learn/oop-java/60-other-patterns)).

```predict-output
{
  "title": "Adding to the cart mid-loop",
  "code": [
    "List<String> cart = new ArrayList<>(List.of(\"pen\", \"ink\"));",
    "for (String item : cart) {",
    "    System.out.println(item);",
    "    if (item.equals(\"pen\")) cart.add(\"refill\");",
    "}"
  ],
  "options": ["pen, ink, refill", "pen, ink", "pen, then ConcurrentModificationException"],
  "answer": 2,
  "output": ["pen"],
  "error": "java.util.ConcurrentModificationException",
  "why": "add changed the list's count of modifications. On the second pass, next() finds the count no longer matches the iterator's and throws (lesson 60)."
}
```

```predict-output
{
  "title": "Removing every void order",
  "code": [
    "List<String> orders = new ArrayList<>(List.of(\"paid\", \"void\", \"void\"));",
    "for (String order : orders) {",
    "    if (order.equals(\"void\")) orders.remove(order);",
    "}",
    "System.out.println(orders);"
  ],
  "options": ["[paid]", "[paid, void]", "ConcurrentModificationException"],
  "answer": 1,
  "output": ["[paid, void]"],
  "why": "After the remove, the list has 2 elements and the iterator stands at position 2, so hasNext() says false: no exception, and the last void is never checked (lesson 60)."
}
```

```predict-output
{
  "title": "Updating every value in a TreeMap",
  "code": [
    "Map<String, Integer> stock = new TreeMap<>();",
    "stock.put(\"ink\", 2);",
    "stock.put(\"pen\", 5);",
    "for (String item : stock.keySet()) {",
    "    stock.put(item, stock.get(item) + 1);",
    "}",
    "System.out.println(stock);"
  ],
  "options": ["{ink=3, pen=6}", "{ink=2, pen=5}", "ConcurrentModificationException"],
  "answer": 0,
  "output": ["{ink=3, pen=6}"],
  "why": "put on a key that is already there only replaces its value. No entry is added or removed, so the count the iterator checks never moves (lesson 60)."
}
```

## Key takeaways

- `==` compares arrows. Two equal Strings or Integers are one object only when they come from the String pool or the -128 to 127 cache, so compare values with `equals`.
- Java passes copies: a method can change the object an argument's arrow leads to, never the caller's variable.
- Static setup runs once per class, parent first and top to bottom; each object is then built from the parent's layer down, so a constructor that calls an override sees the subclass's fields still at their defaults.
- Only instance methods are chosen by the object at run time. Fields, static methods and overloads are chosen from declared types when the code compiles.
- Hash collections need `equals` and `hashCode` to agree and to stay unchanged while an element is inside, and sorted collections treat a comparison of 0 as a duplicate.
- `finally` runs after the return value is decided and can replace it, and changing a list's size inside a for-each throws or silently skips elements.
