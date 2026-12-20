---
title: "Java is always pass-by-value"
description: "Java copies every argument into the method. For an object the copy is the arrow, so a method can change the object but can never re-point the caller's variable."
section: "Objects and Memory"
order: 6
---

Here are two small methods. Each one gets a Dog and tries to change it:

```java
static void replace(Dog d) { d = new Dog("Bo"); }
static void rename(Dog d)  { d.name = "Max"; }

Dog rex = new Dog("Rex");
replace(rex);
System.out.println(rex.name);   // Rex: replace changed nothing
rename(rex);
System.out.println(rex.name);   // Max: rename worked
```

Many people say Java passes objects by reference, meaning the method works on the caller's variable itself. If that were true, `replace` would have worked. If Java passed a copy of the whole object, `rename` would have failed. Neither is what happens. Once you know exactly what Java copies when you call a method, both results are obvious, and so is the answer to one of the most-asked questions in Java interviews.

> [!IDEA]
> Java copies every argument into the method. For an object, the copy is the arrow, so a method can change the object but can never make the caller's variable point somewhere else.

## Calling a method copies each argument

Start with a plain number, where nothing is hidden behind an arrow. Watch what `count` holds after the call:

```java title="Increment.java"
public class Increment {
    static void addOne(int n) {
        n = n + 1;
        System.out.println("inside addOne, n = " + n);
    }

    public static void main(String[] args) {
        int count = 5;
        addOne(count);
        System.out.println("back in main, count = " + count);
    }
}
```

```text title="Output"
inside addOne, n = 6
back in main, count = 5
```

`addOne` added one, and `main` never saw it. Two words help explain why. The **parameter** is the variable in the method's declaration, here `n`. The **argument** is the value you pass in the call, here the value of `count`.

Every call to a method gets its own **frame**: a small block of memory that holds that call's parameters and local variables. Frames sit on the stack, one on top of another, while their calls are running. Calling `addOne(count)` creates a frame with a brand-new variable `n`, and Java copies the value of `count`, the number 5, into it. `n = n + 1` changes that copy. When `addOne` returns, its frame is thrown away, and `n` goes with it.

Copying the argument's value into a new parameter variable is called **pass-by-value**. Java does it for every argument of every type, with no exceptions.

## For an object, the copy is an arrow

A variable of a class type doesn't hold an object. It holds a reference, an arrow to an object on the heap, the area of memory where objects live ([lesson 03](/learn/oop-java/03-references)). So when you pass `rex`, the value Java copies is the arrow. The parameter gets its own arrow to the very same Dog, and with it a choice of two things to do: follow the arrow to the object, or point the arrow somewhere else.

Step through the puzzle from the top and watch the stack. A second frame appears for each call and disappears when the call returns.

```heap-view
{
  "title": "replace moves its own arrow, rename reaches the Dog",
  "code": [
    "static void replace(Dog d) {",
    "    d = new Dog(\"Bo\");",
    "}",
    "",
    "static void rename(Dog d) {",
    "    d.name = \"Max\";",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Dog rex = new Dog(\"Rex\");",
    "    replace(rex);",
    "    System.out.println(rex.name);",
    "    rename(rex);",
    "    System.out.println(rex.name);",
    "}"
  ],
  "steps": [
    {
      "line": 10,
      "caption": "main's variable rex holds an arrow to the one Dog.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 1,
      "caption": "Calling replace creates a new frame and copies rex's arrow into d. Two arrows, still one Dog.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex" } },
        { "frame": "replace(Dog d)", "vars": { "d": "@rex" } }
      ],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } }]
    },
    {
      "line": 2,
      "caption": "new builds a second Dog and d is re-pointed at it. Only replace's copy moved. rex still points at Rex.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex" } },
        { "frame": "replace(Dog d)", "vars": { "d": "@bo" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 12,
      "caption": "replace returned and its frame is gone, so nothing points at Bo. rex was never touched, so this prints Rex.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ],
      "out": ["Rex"]
    },
    {
      "line": 5,
      "caption": "rename gets a fresh copy of the same arrow, in a frame of its own.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex" } },
        { "frame": "rename(Dog d)", "vars": { "d": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 6,
      "caption": "d.name follows the copied arrow to the shared Dog and changes it. No arrow moved this time.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@rex" } },
        { "frame": "rename(Dog d)", "vars": { "d": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 14,
      "caption": "rename returned. The Dog it changed is the one rex points at, so this prints Max.",
      "stack": [{ "frame": "main", "vars": { "rex": "@rex" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ],
      "out": ["Max"]
    }
  ]
}
```

The two methods look alike and do opposite things. `d.name = "Max"` follows the arrow, so it changes the object, and the object is shared with `main`. `d = new Dog("Bo")` changes the variable, and the variable belongs to `replace`'s frame. Bo is left behind with nothing pointing at it, so the garbage collector may reclaim it ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc)).

> [!TIP]
> To predict what a method does to your object, look at how each line uses the parameter. `d.name = ...`, or any method called on `d`, goes through the arrow to the caller's object. `d = ...` only moves the method's own copy of the arrow.

## The swap that swaps nothing

Interviewers settle the question with one small method. If Java passed objects by reference, this `swap` would exchange the caller's two Dogs. Step through it and keep an eye on `a` and `b` in `main`'s frame:

```heap-view
{
  "title": "swap exchanges its copies, and main never notices",
  "code": [
    "static void swap(Dog x, Dog y) {",
    "    Dog tmp = x;",
    "    x = y;",
    "    y = tmp;",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Dog a = new Dog(\"Rex\");",
    "    Dog b = new Dog(\"Bo\");",
    "    swap(a, b);",
    "    System.out.println(a.name + \" \" + b.name);",
    "}"
  ],
  "steps": [
    {
      "line": 9,
      "caption": "main has two variables, a and b, pointing at two different Dogs.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 1,
      "caption": "The call copies a's arrow into x and b's arrow into y. Four arrows now, still two Dogs.",
      "stack": [
        { "frame": "main", "vars": { "a": "@rex", "b": "@bo" } },
        { "frame": "swap(Dog x, Dog y)", "vars": { "x": "@rex", "y": "@bo" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 2,
      "caption": "tmp is a local variable in swap's frame. It takes a copy of x's arrow.",
      "stack": [
        { "frame": "main", "vars": { "a": "@rex", "b": "@bo" } },
        { "frame": "swap(Dog x, Dog y)", "vars": { "x": "@rex", "y": "@bo", "tmp": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 3,
      "caption": "x now points at Bo. Look at a in main's frame: it hasn't moved.",
      "stack": [
        { "frame": "main", "vars": { "a": "@rex", "b": "@bo" } },
        { "frame": "swap(Dog x, Dog y)", "vars": { "x": "@bo", "y": "@bo", "tmp": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 4,
      "caption": "y now points at Rex. Inside swap, the two arrows really are swapped.",
      "stack": [
        { "frame": "main", "vars": { "a": "@rex", "b": "@bo" } },
        { "frame": "swap(Dog x, Dog y)", "vars": { "x": "@bo", "y": "@rex", "tmp": "@rex" } }
      ],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ]
    },
    {
      "line": 11,
      "caption": "swap returned, and its frame went with all three copies. a and b never moved, so this prints Rex Bo.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@bo" } }],
      "heap": [
        { "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"" } },
        { "id": "bo", "class": "Dog", "fields": { "name": "\"Bo\"" } }
      ],
      "out": ["Rex Bo"]
    }
  ]
}
```

The swap did happen, but only to `x` and `y`, copies of `main`'s arrows in `swap`'s own frame, and that frame was thrown away when the method returned. Naming the parameters `a` and `b` would not help: they would still be new variables in `swap`'s frame that happen to share a name with `main`'s.

## Pass-by-reference would mean something else

The confusion comes from a word. Java calls its arrows references, so "objects are passed by reference" sounds right. But pass-by-reference is an older term with a precise meaning: the parameter is not a new variable at all, but a second name for the caller's variable. Assign to the parameter and you have assigned to the caller's variable.

Some languages have this. In C++, a parameter declared as `int& x` is a second name for the caller's variable, and C# has `ref` parameters that work the same way. With either, a `swap` method really does swap the caller's two variables. Java has no way to declare a parameter like that.

| | What the method receives | Can it change the caller's object? | Can it re-point the caller's variable? |
| --- | --- | --- | --- |
| Java, primitive argument | a copy of the value | there is no object | no |
| Java, object argument | a copy of the arrow | yes, by following the arrow | no |
| Pass-by-reference (C++ `&`, C# `ref`) | the caller's variable itself | yes | yes |

The last column is the test, and in Java the answer is no for every type. The Java Language Specification says the same thing: when a method is called, the argument values initialize newly created parameter variables. So the precise answer is that Java passes references by value.

## Strings and Integers follow the same rule

People often try the rule with a String, see that the caller's String never changes, and decide that Strings are passed differently from other objects:

```java
static void shout(String s) {
    s = s.toUpperCase();   // only shout's copy of the arrow moves
}
```

They aren't. A String is immutable: once it exists, nothing can change its characters, so `toUpperCase()` hands back its result as a String instead of changing `s`. Assigning that result to `s` re-points `shout`'s own copy of the arrow, exactly as `replace` did. `Integer`, `Long` and the other wrapper classes (the object versions of `int`, `long` and the rest) are immutable too, so they behave the same way. Why Java makes these types immutable is [lesson 12](/learn/oop-java/12-immutability).

## To hand back a result, return it or change a shared object

A method can't re-point its caller's variables, so there are two honest ways to get a result out of it. Return the new value and let the caller assign it, or change an object that the caller can also reach. This program does one of each:

```java title="Fixes.java"
public class Fixes {
    static int addOne(int n) {
        return n + 1;
    }

    static void swap(Dog[] dogs, int i, int j) {
        Dog tmp = dogs[i];
        dogs[i] = dogs[j];
        dogs[j] = tmp;
    }

    public static void main(String[] args) {
        int count = 5;
        count = addOne(count);
        System.out.println(count);

        Dog[] pair = { new Dog("Rex"), new Dog("Bo") };
        swap(pair, 0, 1);
        System.out.println(pair[0].name + " " + pair[1].name);
    }
}

class Dog {
    String name;
    Dog(String name) { this.name = name; }
}
```

```text title="Output"
6
Bo Rex
```

`count = addOne(count)` works because the caller does the assigning, in its own frame. The array version of `swap` works because an array is an object: `swap` gets a copy of the arrow to the same array, follows it, and exchanges two of its slots. `pair` itself never moved; the array it points at changed. The JDK's `Collections.swap(list, i, j)` does the same for a list.

## Common mistakes

Each of these looks as if it breaks the rule. Work out what really gets copied before you reveal the answer.

```predict-output
{
  "title": "Change, then re-point",
  "code": [
    "static void edit(Dog d) {",
    "    d.name = \"Max\";",
    "    d = new Dog(\"Bo\");",
    "    d.name = \"Fifi\";",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Dog rex = new Dog(\"Rex\");",
    "    edit(rex);",
    "    System.out.println(rex.name);",
    "}"
  ],
  "options": ["Rex", "Max", "Bo", "Fifi"],
  "answer": 1,
  "output": ["Max"],
  "why": "The first line follows the copied arrow and renames the caller's Dog. Then d is re-pointed at a new Dog, so the last line renames Bo, which nothing outside edit can see."
}
```

```predict-output
{
  "title": "A String and a StringBuilder",
  "code": [
    "static void add(String s) {",
    "    s = s + \" world\";",
    "}",
    "",
    "static void add(StringBuilder sb) {",
    "    sb.append(\" world\");",
    "}",
    "",
    "public static void main(String[] args) {",
    "    String s = \"hello\";",
    "    StringBuilder sb = new StringBuilder(\"hello\");",
    "    add(s);",
    "    add(sb);",
    "    System.out.println(s + \" | \" + sb);",
    "}"
  ],
  "options": ["hello | hello", "hello world | hello world", "hello | hello world", "hello world | hello"],
  "answer": 2,
  "output": ["hello | hello world"],
  "why": "s + \" world\" builds a new String and re-points add's copy of the arrow. append changes the one StringBuilder that both arrows reach. Both were passed the same way."
}
```

```predict-output
{
  "title": "Incrementing an Integer",
  "code": [
    "static void bump(Integer n) {",
    "    n++;",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Integer count = 5;",
    "    bump(count);",
    "    System.out.println(count);",
    "}"
  ],
  "options": ["5", "6", "Compile error"],
  "answer": 0,
  "output": ["5"],
  "why": "Integer is immutable. n++ takes the 5 out, adds one, and points bump's copy of the arrow at a different Integer holding 6. count still points at the Integer 5."
}
```

## In the interview

### "Is Java pass-by-value or pass-by-reference?"

Java is always pass-by-value. When you call a method, each argument's value is copied into a new parameter variable in the method's own frame. For a primitive that is the number. For an object it is the reference, so the method gets a copy of the arrow to the same object. By following it, the method can change the object, and the caller sees that. But assigning to the parameter only re-points the copy, so a method can never make the caller's variable point at another object. That's why no `swap(a, b)` method can exchange the caller's variables.

**Next they ask:** "Then why does a change made inside the method show up in the caller?" Because both arrows lead to one object. The method changed that object, not the caller's variable.

**And then:** "So how do you swap two objects?" You can't swap the caller's variables. Return the result and let the caller assign it, or keep the values in an array or list and swap its slots, as `Collections.swap` does.

> [!INTERVIEW]
> The phrase that scores is "Java passes references by value". Back it with the swap that does nothing, and sketch the two frames with two arrows to one object: that picture answers the follow-ups before they're asked.

## Key takeaways

- Java copies every argument into a new parameter variable in the method's own frame, for every type, with no exceptions.
- For a primitive the copy is the value. For an object the copy is the reference, an arrow to the same object.
- By following the copied arrow, a method can change the caller's object, and the caller sees the change.
- Assigning to a parameter only re-points the method's copy, so `swap(a, b)` can't swap the caller's variables.
- Strings and Integers follow the same rule. They are immutable, so all a method can do is re-point its copy.
- To get a new value out of a method, return it, or change an object both sides can reach.

## Test your knowledge

```lesson-check
{
  "id": "oop-06-what-is-copied",
  "label": "Quick check",
  "question": "You call rename(rex), where rex is a Dog variable. What does Java copy into the parameter?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "The Dog object, so the method works on its own Dog", "feedback": "No. A call never copies an object. Only new creates a Dog." },
    { "id": "b", "text": "The arrow in rex, so both point at the same Dog", "feedback": "Correct. The parameter is a new variable holding a copy of rex's reference, and both lead to one Dog." },
    { "id": "c", "text": "Nothing. The parameter becomes another name for rex itself.", "feedback": "No. That would be pass-by-reference, which Java doesn't have. The parameter is a new variable in the method's frame." }
  ]
}
```

```lesson-check
{
  "id": "oop-06-reassign",
  "label": "Quick check",
  "question": "A method runs d = new Dog(\"Bo\"); on its parameter d. After it returns, what does the caller's variable point at?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "The new Dog, Bo", "feedback": "No. The assignment moved only the method's copy of the arrow, and that copy vanished with its frame." },
    { "id": "b", "text": "null, because the method's frame is gone", "feedback": "No. The caller's variable lives in the caller's frame, which the method never touched." },
    { "id": "c", "text": "The same Dog as before the call", "feedback": "Correct. A method can re-point its own copy of the arrow, never the caller's variable." }
  ]
}
```

```lesson-check
{
  "id": "oop-06-visible-change",
  "label": "Quick check",
  "question": "After which of these methods returns can the caller see that something changed?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "void m(Dog d) { d.name = \"Max\"; }", "feedback": "Correct. d's arrow leads to the caller's Dog, so the new name is on the object the caller sees." },
    { "id": "b", "text": "void m(Dog d) { d = null; }", "feedback": "No. That clears only m's copy of the arrow. The caller's variable still points at its Dog." },
    { "id": "c", "text": "void m(int n) { n = 0; }", "feedback": "No. n holds a copy of the number, and the copy disappears when m returns." }
  ]
}
```
