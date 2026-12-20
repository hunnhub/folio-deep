---
title: "Generics: type parameters and invariance"
description: "Generics let one class work with any type while the compiler checks every use. Why a List<Dog> is not a List<Animal>, though every Dog is an Animal, and what arrays do instead."
section: "Relationships and Types"
order: 36
---

Every Dog is an Animal, so Java lets you use a Dog anywhere an Animal is expected. You'd expect a group of Dogs to count as a group of Animals, then. Arrays agree. Lists don't:

```java
Dog[] dogArray = new Dog[2];
Animal[] animalArray = dogArray;      // compiles
List<Dog> dogList = new ArrayList<>();
List<Animal> animalList = dogList;    // does not compile
```

This isn't an oversight. The array version compiles and then crashes the first time someone stores a Cat in it. The list version is stopped before the program can run. To see why Java treats them differently, you first need to know what the `<Dog>` in `List<Dog>` does, and that starts with the problem generics were added to solve.

> [!IDEA]
> Generics let one class work with any type while the compiler checks every use, and they are invariant: a `List<Dog>` is not a `List<Animal>`, even though a Dog is an Animal.

## Without generics, the compiler can't check what goes in

Say you want a box that holds one thing of any type: a name, an age, a Dog. Before Java 5 added generics in 2004, the only way to write one box for every type was to make the field an `Object`, since every class extends `Object`. Here is that box, used with a mistake in it:

```java title="Untyped.java"
public class Untyped {
    public static void main(String[] args) {
        ObjectBox box = new ObjectBox();
        box.put("Rex");                 // meant to store an age
        System.out.println("Stored: " + box.get());
        Integer age = (Integer) box.get();
        System.out.println(age + 1);
    }
}

class ObjectBox {
    private Object item;
    void put(Object item) { this.item = item; }
    Object get() { return item; }
}
```

```text title="Output"
Stored: Rex
Exception in thread "main" java.lang.ClassCastException: class java.lang.String cannot be cast to class java.lang.Integer (java.lang.String and java.lang.Integer are in module java.base of loader 'bootstrap')
	at Untyped.main(Untyped.java:6)
```

The box took the String `"Rex"` without complaint, because a String is an Object. Getting an Integer back out needed a cast, `(Integer)`, which is you telling the compiler "trust me, this is an Integer". The compiler trusted you, and the program crashed on line 6, two lines after the real mistake. In a real program the `put` and the `get` can sit in different files, written months apart.

Every collection in `java.util` worked this way before Java 5: a `List` held Objects, and every `get` needed a cast that might fail.

## A type parameter lets the compiler check every use

A generic class takes a type as a parameter, the way a method takes a value. You declare the parameter in angle brackets after the class name, then use it inside the class like any other type:

```java title="Boxes.java"
public class Boxes {
    public static void main(String[] args) {
        Box<Integer> age = new Box<>();
        age.put(3);
        int next = age.get() + 1;

        Box<String> name = new Box<>();
        name.put("Rex");
        String loud = name.get().toUpperCase();

        System.out.println(loud + " turns " + next);
    }
}

class Box<T> {
    private T item;
    void put(T item) { this.item = item; }
    T get() { return item; }
}
```

```text title="Output"
REX turns 4
```

`T` is a type parameter: a placeholder for a type that whoever uses the class fills in. `Box<Integer>` fills it with `Integer`, so on that box `put` takes an Integer and `get` returns one. The type in the brackets is called the type argument, and a class with a type parameter is a generic class. One class, written once, now works for every type, and nothing needs a cast: `name.get().toUpperCase()` compiles because the compiler knows this `get` returns a String.

A few details in that code:

- The empty brackets in `new Box<>()` are called the diamond. The compiler copies the type argument from the variable's type, so you don't write `Integer` twice.
- Type arguments must be reference types, not primitives, so a box of whole numbers is `Box<Integer>`, never `Box<int>`. Java converts between `int` and `Integer` for you, which is why `age.put(3)` works.
- The name `T` is a convention. Single capital letters are the norm: `T` for type, `E` for element, `K` and `V` for key and value.

Now make the mistake from the first section again, this time on a typed box:

```java title="Mixup.java"
public class Mixup {
    public static void main(String[] args) {
        Box<Integer> age = new Box<>();
        age.put("Rex");
        int next = age.get() + 1;
        System.out.println(next);
    }
}

class Box<T> {
    private T item;
    void put(T item) { this.item = item; }
    T get() { return item; }
}
```

```text title="Output"
Mixup.java:4: error: method put in class Box<T> cannot be applied to given types;
        age.put("Rex");
           ^
  required: Integer
  found:    String
  reason: argument mismatch; String cannot be converted to Integer
  where T is a type-variable:
    T extends Object declared in class Box
1 error
error: compilation failed
```

The same mistake is now a compile error, on the line that made it, and the message says exactly what is wrong: this `put` requires an Integer and was given a String. A crash at run time has become an error before the program runs, which is the whole point of generics.

## A method can declare its own type parameter

A single method can take a type parameter too, even in a class that isn't generic. You declare it in angle brackets just before the return type. Here is a first try at a method that returns the largest item of any list:

```java title="NoBound.java"
import java.util.List;

public class NoBound {
    static <T> T max(List<T> list) {
        T best = list.get(0);
        for (T item : list) {
            if (item.compareTo(best) > 0) best = item;
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(max(List.of(3, 9, 4)));
    }
}
```

```text title="Output"
NoBound.java:7: error: cannot find symbol
            if (item.compareTo(best) > 0) best = item;
                    ^
  symbol:   method compareTo(T)
  location: variable item of type T
  where T is a type-variable:
    T extends Object declared in method <T>max(List<T>)
1 error
error: compilation failed
```

The `<T>` says "this method works for some type T". The parameter `List<T>` and the return type `T` both use it, so whatever type the list holds is the type you get back. At each call the compiler works out T from the argument, which is called type inference: `max(List.of(3, 9, 4))` makes T `Integer`.

The method still doesn't compile, and the `where` clause at the end of the error says why: `T extends Object`. Inside the method, T could be whatever a caller picks (a String, a Dog, an Account), so the compiler can only assume it is some Object. Object has no `compareTo`, so the call is rejected.

## A bound says what T is allowed to be

The fix is to promise more about T. A bound limits which types callers may use for T, and in return lets the method use what those types have in common:

```java title="Max.java"
import java.util.List;

public class Max {
    static <T extends Comparable<T>> T max(List<T> list) {
        T best = list.get(0);
        for (T item : list) {
            if (item.compareTo(best) > 0) best = item;
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(max(List.of(3, 9, 4)));
        System.out.println(max(List.of("Bo", "Rex", "Max")));
    }
}
```

```text title="Output"
9
Rex
```

Read `<T extends Comparable<T>>` as "T must be a type whose objects can be compared with another T". `Integer` and `String` both implement `Comparable`, so both calls compile, and inside the method `item.compareTo(best)` is now allowed. In a bound, `extends` means "extends or implements", so you write `extends` even though `Comparable` is an interface.

A bound also checks every caller. A list of Dogs can't be passed to `max` unless Dog implements `Comparable`, and you'll meet that error in the mistakes below.

Classes take bounds the same way. A kennel that should only ever hold animals can say so, and then its code may call Animal's methods on every T:

```java
class Kennel<T extends Animal> {
    private final List<T> pets = new ArrayList<>();
    void add(T pet) { pets.add(pet); }
    void chorus() { for (T pet : pets) System.out.println(pet.speak()); }
}
```

`Kennel<Dog>` and `Kennel<Cat>` compile. `Kennel<String>` is rejected, because String is not an Animal, or as the compiler puts it, "type argument String is not within bounds of type-variable T".

## Arrays let a Dog[] stand in for an Animal[]

Back to the puzzle from the top, arrays first. One type is a subtype of another when its values can be used anywhere the other is expected, as Dog is a subtype of Animal. Java makes `Dog[]` a subtype of `Animal[]` too, so the arrays are related the same way their elements are. That is called covariance, from "varying together". Here is what it allows:

```java title="Kennels.java"
public class Kennels {
    public static void main(String[] args) {
        Dog[] dogs = new Dog[2];
        Animal[] animals = dogs;
        animals[0] = new Dog();
        System.out.println("Stored a Dog");
        animals[1] = new Cat();
        System.out.println("Stored a Cat");
    }
}

class Animal {}
class Dog extends Animal {}
class Cat extends Animal {}
```

```text title="Output"
Stored a Dog
Exception in thread "main" java.lang.ArrayStoreException: Cat
	at Kennels.main(Kennels.java:7)
```

Line 7 compiles. `animals` is an `Animal[]` variable, a Cat is an Animal, and that's all the compiler can see. But the array object was created by `new Dog[2]`, and an array remembers its element type while the program runs. Java checks every store against it, so storing the Cat throws an `ArrayStoreException` naming the class it refused.

Arrays have been covariant since Java 1.0, years before generics. Without generics, covariance was the only way one method written for `Object[]`, such as `Arrays.sort(Object[] a)`, could work on an array of any class. The price is a check on every store, and a crash when the types don't fit instead of a compile error.

## A `List<Dog>` is not a `List<Animal>`

Lists refuse the same move before the program runs. Here is the story with lists, and the error Java gives:

```java title="Pets.java"
import java.util.ArrayList;
import java.util.List;

public class Pets {
    public static void main(String[] args) {
        List<Dog> dogs = new ArrayList<>();
        dogs.add(new Dog());
        List<Animal> animals = dogs;    // suppose this compiled
        animals.add(new Cat());         // a Cat in the list of Dogs
        Dog dog = dogs.get(1);          // a Cat, in a Dog variable
    }
}

class Animal {}
class Dog extends Animal {}
class Cat extends Animal {}
```

```text title="Output"
Pets.java:8: error: incompatible types: List<Dog> cannot be converted to List<Animal>
        List<Animal> animals = dogs;    // suppose this compiled
                               ^
1 error
error: compilation failed
```

Follow what would happen if line 8 compiled. `animals` and `dogs` would be two references to one list ([lesson 03](/learn/oop-java/03-references)). Adding a Cat through `animals` is legal, since a `List<Animal>` takes any Animal. Then `dogs.get(1)` would hand that Cat to a variable of type Dog, and the program would crash on that line, not on the one that let the Cat in. Unlike an array, a list can't catch the Cat as it goes in, because it doesn't know its type argument while the program runs (that is type erasure, covered in lesson 37). So the compiler stops it at line 8, the only point where it can.

That makes the rule strict: `List<Dog>` and `List<Animal>` are unrelated types, even though Dog and Animal are related. This is called invariance: change the type argument and you get a different type, with no subtype arrow in either direction. Step through the map of which types are subtypes of which. A hollow arrow means "is a subtype of".

```class-diagram
{
  "title": "Which types are subtypes of which",
  "types": [
    { "name": "Animal", "at": [1, 0] },
    { "name": "Cat", "at": [0, 1] },
    { "name": "Dog", "at": [1, 1] },
    { "name": "Animal[]", "at": [2, 0] },
    { "name": "Dog[]", "at": [2, 1] },
    {
      "name": "List<Animal>",
      "kind": "interface",
      "at": [3, 0],
      "members": ["+ add(Animal a) : boolean", "+ get(int i) : Animal"]
    },
    {
      "name": "List<Dog>",
      "kind": "interface",
      "at": [3, 1],
      "members": ["+ add(Dog d) : boolean", "+ get(int i) : Dog"]
    },
    { "name": "ArrayList<Dog>", "at": [3, 2] }
  ],
  "relations": [
    { "from": "Cat", "to": "Animal", "type": "extends" },
    { "from": "Dog", "to": "Animal", "type": "extends" },
    { "from": "Dog[]", "to": "Animal[]", "type": "extends" },
    { "from": "ArrayList<Dog>", "to": "List<Dog>", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["Animal", "Cat", "Dog"],
      "focus": ["Cat->Animal", "Dog->Animal"],
      "caption": "A subtype can stand in for its parent: a Dog or a Cat goes anywhere an Animal is expected."
    },
    {
      "show": ["Animal", "Cat", "Dog", "Animal[]", "Dog[]"],
      "focus": ["Dog[]->Animal[]"],
      "caption": "Arrays copy the arrow: Dog[] is a subtype of Animal[]. That is covariance, and the check on every store is its price."
    },
    {
      "show": ["Animal", "Cat", "Dog", "Animal[]", "Dog[]", "List<Animal>", "List<Dog>"],
      "focus": ["List<Animal>"],
      "caption": "No arrow between the lists. List<Animal> promises that add takes any Animal, Cat included, and a List<Dog> can't keep that promise."
    },
    {
      "focus": ["List<Dog>"],
      "caption": "Nor the other way: List<Dog> promises that get returns a Dog, and a List<Animal> may hand back a Cat."
    },
    {
      "show": ["Animal", "Cat", "Dog", "Animal[]", "Dog[]", "List<Animal>", "List<Dog>", "ArrayList<Dog>"],
      "focus": ["ArrayList<Dog>->List<Dog>"],
      "caption": "Subtyping still works along the class itself: ArrayList<Dog> is a List<Dog>, because the type argument stayed the same."
    }
  ]
}
```

Invariance doesn't stop you mixing animals in one list: a `List<Animal>` takes Dogs and Cats. What it stops is passing a `List<Dog>` where a `List<Animal>` is expected. When a method only reads Animals and should accept a list of Dogs as well, the tool is a wildcard, `List<? extends Animal>`, which [lesson 37](/learn/oop-java/37-wildcards-and-erasure) explains.

> [!TIP]
> For objects, prefer a `List` to an array in new code. A list's type mistakes are caught when you compile, an array's only when the bad line runs.

## Common mistakes

```predict-output
{
  "title": "An Object[] that is really a String[]",
  "code": [
    "Object[] arr = new String[1];",
    "arr[0] = 1;",
    "System.out.println(\"stored\");"
  ],
  "options": ["stored", "Compile error", "ArrayStoreException"],
  "answer": 2,
  "error": "ArrayStoreException: java.lang.Integer",
  "why": "Arrays are covariant, so String[] is an Object[] and both lines compile. But the array object knows it is a String[], and refuses the Integer when the line runs."
}
```

```predict-output
{
  "title": "The same mistake with a list",
  "code": [
    "List<Object> list = new ArrayList<String>();",
    "list.add(1);",
    "System.out.println(list);"
  ],
  "options": ["[1]", "Compile error", "ClassCastException at run time"],
  "answer": 1,
  "error": "error: incompatible types: ArrayList<String> cannot be converted to List<Object>",
  "why": "Generics are invariant, so line 1 is rejected before anything runs. Written as List<Object> list = new ArrayList<>(); it compiles and prints [1]."
}
```

```predict-output
{
  "title": "Dogs and Cats in one list",
  "code": [
    "List<Animal> pets = new ArrayList<>();",
    "pets.add(new Dog());",
    "pets.add(new Cat());",
    "System.out.println(pets.size());"
  ],
  "options": ["2", "Compile error", "ClassCastException at run time"],
  "answer": 0,
  "output": ["2"],
  "why": "Invariance is about the list's type, not what goes in it. A List<Animal> takes any Animal. Only using a List<Dog> where a List<Animal> is expected is refused."
}
```

```predict-output
{
  "title": "The max of a list of Dogs",
  "code": [
    "List<Dog> dogs = List.of(new Dog(), new Dog());",
    "System.out.println(Max.max(dogs));"
  ],
  "options": ["One of the Dogs", "Compile error", "ClassCastException at run time"],
  "answer": 1,
  "error": "inference variable T has incompatible bounds",
  "why": "max needs T extends Comparable<T>, and Dog doesn't implement Comparable. The bound is checked at the call, so the mistake never gets as far as compareTo."
}
```

## In the interview

### "Why is `List<String>` not a `List<Object>`?"

Because generics are invariant: `List<A>` and `List<B>` are unrelated types whenever A and B differ, however A and B are related. If `List<String>` were a `List<Object>`, you could point a `List<Object>` variable at a list of Strings, add an Integer through it, and a later `get` would fail with a ClassCastException far from the bug. A list can't check that at run time, because its type argument is erased, so the compiler rejects the assignment. Arrays are covariant instead: `String[]` is an `Object[]`, and the same bad store throws ArrayStoreException at run time.

**Next they ask:** "Then how do you write a method that takes a list of any Animal?" With a wildcard: a `List<? extends Animal>` parameter accepts a `List<Dog>` or a `List<Cat>`, and in return the compiler won't let you add Animals to it, so no Cat can sneak in.

> [!INTERVIEW]
> Answer with the counterexample, not just the rule: alias the list, add the wrong type, read it back. Then contrast arrays, which allow the same assignment and pay with an ArrayStoreException.

### "What are bounded type parameters?"

A bound restricts which types a type parameter accepts, and in exchange lets the generic code use what those types share. In `<T extends Comparable<T>> T max(List<T> list)`, T must be comparable with itself, so the method may call `compareTo`. A plain T can't, because the compiler only knows it is an Object. Callers are checked too: `max` of a list of Dogs doesn't compile unless Dog implements `Comparable`. In a bound, `extends` covers interfaces as well, and classes take bounds the same way: `class Kennel<T extends Animal>`.

**Next they ask:** "Can a type parameter have more than one bound?" Yes, joined with `&`, as in `<T extends Animal & Comparable<T>>`. At most one bound may be a class, and it must come first; the rest are interfaces.

## Key takeaways

- A type parameter, like the `T` in `Box<T>`, is a placeholder that each user fills with a type argument, and the compiler then checks every use, so no casts are needed.
- A generic method declares its own type parameter before the return type, and the compiler infers it from the arguments at each call.
- A plain `T` is only known to be an Object. A bound such as `T extends Comparable<T>` limits which types callers may use and lets the code call the bound's methods.
- Generics are invariant: `List<Dog>` is not a `List<Animal>`, because otherwise you could add a Cat to a list of Dogs.
- Arrays are covariant: `Dog[]` is an `Animal[]`, so the same mistake compiles and then throws an ArrayStoreException at run time.

## Test your knowledge

```lesson-check
{
  "id": "oop-36-why-refused",
  "label": "Quick check",
  "question": "dogs is a List<Dog>. Why does List<Animal> animals = dogs; not compile?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Because Dog might not be a subclass of Animal.", "feedback": "No. Dog does extend Animal. The problem is the lists, not their elements." },
    { "id": "b", "text": "Because through animals you could add a Cat to the list of Dogs.", "feedback": "Correct. A List<Animal> must accept any Animal, and this list can only safely hold Dogs." },
    { "id": "c", "text": "Because lists check their element type at run time, like arrays.", "feedback": "No. It's the other way round: a list can't check at run time, which is why the compiler refuses up front." }
  ]
}
```

```lesson-check
{
  "id": "oop-36-plain-t",
  "label": "Quick check",
  "question": "Inside static <T> void show(T item), which call compiles?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "item.compareTo(item)", "feedback": "No. A plain T could be any type, and Object has no compareTo. That needs a bound like T extends Comparable<T>." },
    { "id": "b", "text": "item.speak()", "feedback": "No. Nothing says T is an Animal. That would need a bound like T extends Animal." },
    { "id": "c", "text": "item.toString()", "feedback": "Correct. All the compiler knows about a plain T is that it is an Object, and every Object has toString()." }
  ]
}
```

```lesson-check
{
  "id": "oop-36-assign-list",
  "label": "Quick check",
  "question": "Which of these can be assigned to a variable of type List<Dog>?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "new ArrayList<Dog>()", "feedback": "Correct. Subtyping works along the class when the type argument is the same: an ArrayList<Dog> is a List<Dog>." },
    { "id": "b", "text": "new ArrayList<Animal>()", "feedback": "No. The type argument must match exactly. That list could hold a Cat, and a List<Dog> promises only Dogs." },
    { "id": "c", "text": "A List<Animal> that happens to hold only Dogs", "feedback": "No. The compiler goes by the declared type, not the contents, and a List<Animal> could take a Cat at any time." }
  ]
}
```
