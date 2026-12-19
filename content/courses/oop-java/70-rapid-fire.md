---
title: "OOP and Java rapid fire"
description: "The 60 most-asked OOP and Java interview questions, grouped by part, each with a two-sentence answer to recall and a link to the lesson that explains it."
section: "Interview Sprint"
order: 70
---

Most Java interviews include a burst of short questions: what `==` compares, whether Java passes by reference, why String is immutable. Each one wants an answer of a sentence or two, given straight away, with the reason attached. Below are the 60 asked most often, grouped by the part of the guide that teaches them.

Read each question, say your answer out loud, then press Reveal and compare. When yours misses something, follow the link: the lesson builds the answer from the ground up, with the code that proves it. The questions are the test here, so there are no checks at the end.

> [!IDEA]
> Say your answer before you reveal the model one: what the thing is and why it works that way, in two sentences, is what an interviewer listens for.

## Objects and memory

**"What is object-oriented programming, and why use it?"** [OOP builds programs from objects that guard their own data, so each rule lives in one place. Polymorphism lets new kinds of object plug in without editing callers.](recall:what-is-oop) ([lesson 01](/learn/oop-java/01-why-objects))

**"What is the difference between a class and an object?"** [A class is code: a type declaring fields, constructors and methods, loaded once. An object is one instance of it on the heap, with its own values for those fields.](recall:class-vs-object) ([lesson 02](/learn/oop-java/02-classes-and-objects))

**"What happens when you assign one object variable to another?"** [Only the reference is copied, so both variables point at the same object and a change through one shows through the other. `b = a` creates no object; only `new` does.](recall:assigning-references) ([lesson 03](/learn/oop-java/03-references))

**"What is the difference between `==` and `equals()`?"** [For references, `==` is true only when both point at the same object. `equals` compares meaning, but only in classes that override it, since Object's default is `==`.](recall:double-equals-vs-equals) ([lesson 04](/learn/oop-java/04-identity-and-equality))

**"Why does `==` sometimes work for Strings?"** [Literals are interned, so every `"hi"` in the code is one pooled object. Strings built at run time are new objects, so always compare with `equals`.](recall:string-pool-equality) ([lesson 04](/learn/oop-java/04-identity-and-equality))

**"What is `this`, and where can't you use it?"** [`this` is a reference to the object the current instance method or constructor is running on. Static code runs without an object, so it has no `this`.](recall:this-reference) ([lesson 05](/learn/oop-java/05-methods-and-this))

**"Is Java pass-by-value or pass-by-reference?"** [Always by value, and for objects the value copied is the reference. The method can change the shared object, but it can never re-point the caller's variable.](recall:pass-by-value) ([lesson 06](/learn/oop-java/06-pass-by-value))

**"Can a constructor be private, final or static? Can it return a value?"** [Private, yes, so only code inside the class can call it. Final, static or abstract, no, and it has no return type: `new` returns the reference.](recall:constructor-modifiers) ([lesson 07](/learn/oop-java/07-constructors))

**"Why is `main` static?"** [The JVM calls `main` before any object of your program exists, and a static method needs only the class. Since Java 25 the launcher also accepts an instance `void main()`.](recall:static-main) ([lesson 08](/learn/oop-java/08-static))

**"Can Java have memory leaks?"** [Yes. The collector frees only objects no GC root reaches, so a static cache that only grows, or a listener never removed, keeps objects you no longer need alive.](recall:memory-leaks) ([lesson 09](/learn/oop-java/09-object-lifetime-and-gc))

## Encapsulation

**"What is the difference between default and protected access?"** [Default, or package-private, means visible inside the package only. Protected adds subclasses in other packages, which may use it only through their own type.](recall:default-vs-protected) ([lesson 10](/learn/oop-java/10-access-modifiers))

**"Is a class with private fields and public getters and setters encapsulated?"** [No: a plain setter for every field lets any caller write any value. Encapsulation means offering only operations that keep the invariants true, like a `withdraw` that checks the balance.](recall:getters-setters) ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants))

**"What is the difference between encapsulation and abstraction?"** [Abstraction decides what a type shows: the operations a caller needs, without the details. Encapsulation guards what it hides: private data that only its own methods change.](recall:encapsulation-vs-abstraction) ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants))

**"How do you make a class immutable?"** [Make the class final and every field private final, write no setters, and copy mutable data in and out. A method that would change it returns a new object instead.](recall:immutable-class) ([lesson 12](/learn/oop-java/12-immutability))

**"Why is String immutable?"** [So the pool can share one object per literal, and a path that security code checked can't change afterwards. Its hash can be cached, and threads share it without locks.](recall:string-immutable) ([lesson 12](/learn/oop-java/12-immutability))

## Inheritance

**"Why doesn't Java support multiple inheritance of classes?"** [The diamond problem: with two parents nothing decides which override runs, and a shared ancestor's fields would arrive along two paths. Interfaces give multiple inheritance of type, without instance state.](recall:no-multiple-inheritance) ([lesson 13](/learn/oop-java/13-inheritance))

**"What methods does the Object class have?"** [`toString`, `equals`, `hashCode`, `getClass`, `clone`, the deprecated `finalize`, and `wait`, `notify` and `notifyAll`. Their defaults are about identity, so `equals` means `==`.](recall:object-methods) ([lesson 13](/learn/oop-java/13-inheritance))

**"In what order do constructors and initializer blocks run?"** [Static initialization first, once per class, parent before child. Then for each `new`: the parent's field initializers and blocks, the parent's constructor body, then the same for the child.](recall:construction-order) ([lesson 14](/learn/oop-java/14-constructors-in-a-hierarchy))

**"What are the rules of method overriding?"** [Same signature, a return type that is the same or a subtype, access no narrower, and no new or broader checked exceptions. Static, private and final methods can't be overridden.](recall:overriding-rules) ([lesson 15](/learn/oop-java/15-overriding))

**"Can static methods be overridden?"** [No. A static method with the same signature in a subclass hides the parent's, so the declared type picks the version at compile time, not the object.](recall:static-hiding) ([lesson 16](/learn/oop-java/16-hiding-and-private-methods))

**"What is the difference between final, finally and finalize?"** [`final` stops a variable being reassigned, a method overridden or a class extended. `finally` runs however its `try` ends, and `finalize()` was an unreliable GC hook, now deprecated for removal.](recall:final-finally-finalize) ([lesson 17](/learn/oop-java/17-final))

## Polymorphism

**"What is polymorphism, and what are its types?"** [One call runs different code depending on the object it's made on. Run-time polymorphism is overriding; compile-time polymorphism is overloading, picked from the argument types.](recall:polymorphism-types) ([lesson 18](/learn/oop-java/18-polymorphism))

**"What is the difference between static and dynamic binding?"** [Static binding is decided by the compiler from declared types, dynamic binding by the JVM at run time from the object's class. Only overridable instance methods bind dynamically.](recall:static-vs-dynamic-binding) ([lesson 19](/learn/oop-java/19-static-and-dynamic-type))

**"What is the difference between overloading and overriding?"** [Overloading means same name, different parameters, chosen at compile time from the argument types. Overriding replaces an inherited method with the same signature, chosen at run time from the object.](recall:overloading-vs-overriding) ([lesson 20](/learn/oop-java/20-overloading))

**"Can you overload by return type? Can you overload `main`?"** [Not by return type alone, because a call doesn't say which return type it wants. `main` can be overloaded, but the JVM still starts at `main(String[] args)`.](recall:overload-return-type) ([lesson 20](/learn/oop-java/20-overloading))

**"What is the difference between upcasting and downcasting?"** [Upcasting to a supertype is implicit and can't fail. Downcasting must be written, as `(Dog) animal`, and the JVM checks it, throwing a ClassCastException if the object isn't a Dog.](recall:upcast-vs-downcast) ([lesson 21](/learn/oop-java/21-casting-and-pattern-matching))

## Abstraction

**"Can an abstract class have a constructor? Can you instantiate it? Can it be final?"** [A constructor, yes: it runs through `super(...)` whenever a subclass object is built. Instantiate it or make it final, no: `new Shape()` and `abstract final` don't compile.](recall:abstract-class-rules) ([lesson 22](/learn/oop-java/22-abstract-classes))

**"What can an interface contain since Java 8 and 9?"** [Abstract methods and constants as before, plus default and static methods since Java 8 and private methods since Java 9. It still has no instance fields or constructors.](recall:interface-contents) ([lesson 23](/learn/oop-java/23-interfaces))

**"Abstract class vs interface?"** [Shared state means an abstract class, which holds fields and constructors but uses up the one superclass. A capability for unrelated classes means an interface, and often you use both.](recall:abstract-vs-interface) ([lesson 24](/learn/oop-java/24-abstract-class-vs-interface))

**"How does Java handle the diamond problem?"** [With one superclass and no fields in interfaces, only default methods can clash. A class's method wins, then the most specific interface's default, and otherwise the class must override it.](recall:diamond-problem) ([lesson 24](/learn/oop-java/24-abstract-class-vs-interface))

## What every class must get right

**"What is the equals and hashCode contract? What happens if you override only one?"** [Equal objects must return equal hash codes, while unequal ones may collide. Override only one, and a `HashSet` treats equal objects as different and stores duplicates.](recall:equals-hashcode-contract) ([lesson 25](/learn/oop-java/25-equals-and-hashcode))

**"What is the difference between Comparable and Comparator?"** [Comparable lives in the class as `compareTo`, its one natural order. A Comparator is a separate object, so you can write many orders, even for classes you can't edit.](recall:comparable-vs-comparator) ([lesson 26](/learn/oop-java/26-comparable-and-comparator))

**"What is the difference between a shallow copy and a deep copy?"** [A shallow copy copies the fields, so it shares the objects they point to. A deep copy also copies what the object owns, so the two are independent.](recall:shallow-vs-deep) ([lesson 27](/learn/oop-java/27-shallow-and-deep-copy))

**"What is the difference between checked and unchecked exceptions?"** [The compiler makes you catch or declare checked ones, like `IOException`, but not `RuntimeException`, `Error` or their subclasses. Checked ones are for recoverable failures; unchecked ones usually mean a bug.](recall:checked-vs-unchecked) ([lesson 28](/learn/oop-java/28-exceptions))

**"Does finally always run?"** [It runs however control leaves the `try`: a normal end, a `return`, a `break` or an exception. It doesn't run if the JVM stops first, as with `System.exit`.](recall:finally-always-runs) ([lesson 28](/learn/oop-java/28-exceptions))

**"What is the difference between throw and throws?"** [`throw` is a statement that throws one exception object now. `throws` in a method signature lists the checked exceptions it may let escape, so callers must handle them.](recall:throw-vs-throws) ([lesson 28](/learn/oop-java/28-exceptions))

## Java's special class forms

**"What is a record?"** [A final class defined by its components: Java generates private final fields, the constructor, accessors, `equals`, `hashCode` and `toString`. Use it for values, not for entities with changing state.](recall:what-is-a-record) ([lesson 29](/learn/oop-java/29-records))

**"Can enums have constructors and methods? Can an enum extend a class?"** [Yes: each constant is an instance, so an enum can have fields, methods and an always-private constructor. It can't extend a class, because it already extends `java.lang.Enum`.](recall:enum-capabilities) ([lesson 30](/learn/oop-java/30-enums))

**"What is the difference between a static nested class and an inner class?"** [A static nested class has no outer object. An inner class belongs to one outer instance and reads its fields through a hidden reference, which keeps that outer object alive.](recall:nested-vs-inner) ([lesson 32](/learn/oop-java/32-nested-and-inner-classes))

**"What is a functional interface?"** [An interface with exactly one abstract method, like `Runnable` or `Comparator`, which is what a lambda implements. Default and static methods don't count, and `@FunctionalInterface` makes the compiler enforce it.](recall:functional-interface) ([lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces))

## Relationships and types

**"What is the difference between aggregation and composition?"** [In composition the whole creates its parts and never shares them, like an Order's lines. In aggregation the parts are shared and live on their own, like a Team's players.](recall:aggregation-vs-composition) ([lesson 34](/learn/oop-java/34-association-aggregation-composition))

**"Why favor composition over inheritance?"** [A subclass depends on its parent's internals, like `addAll` calling `add`, which a release can change. A wrapper that forwards calls depends only on the interface.](recall:composition-over-inheritance) ([lesson 35](/learn/oop-java/35-composition-over-inheritance))

**"Why is `List<String>` not a `List<Object>`?"** [Generics are invariant because otherwise an Integer could be added to a list of Strings through it. The list can't catch that at run time, since its type argument is erased.](recall:generics-invariance) ([lesson 36](/learn/oop-java/36-generics-and-invariance))

**"What is type erasure?"** [The compiler checks generic types, then erases them: each type parameter becomes its bound or `Object`, and casts are inserted. So you can't write `new T()` or make a generic array.](recall:type-erasure) ([lesson 37](/learn/oop-java/37-wildcards-and-erasure))

## Design principles

**"What are coupling and cohesion?"** [Coupling is how much one class relies on another's details; cohesion, how well a class's code belongs together. Low coupling and high cohesion keep each change in one place.](recall:coupling-and-cohesion) ([lesson 38](/learn/oop-java/38-coupling-and-cohesion))

**"Explain the Single Responsibility Principle with an example."** [A class should have one reason to change, meaning it answers to one group of people. An `Invoice` that prices, prints and saves itself splits into three classes.](recall:single-responsibility) ([lesson 39](/learn/oop-java/39-single-responsibility))

**"Explain the Open/Closed Principle."** [Add behaviour by writing new code, not by editing tested code. Put what varies behind an interface, so a new payment type is a new class and `Checkout` never changes.](recall:open-closed) ([lesson 40](/learn/oop-java/40-open-closed))

**"Explain the Liskov Substitution Principle. Is a Square a Rectangle?"** [A subtype must work anywhere its parent is expected. A Square can't if Rectangle promises that `setHeight` leaves the width alone, so make them siblings or make them immutable.](recall:liskov-square) ([lesson 41](/learn/oop-java/41-liskov-substitution))

**"Explain the Interface Segregation Principle with an example."** [No client should depend on methods it doesn't use. Split a fat `Machine` into `Printer`, `Scanner` and `Fax`, so a basic printer stops faking `scan` with an exception.](recall:interface-segregation) ([lesson 42](/learn/oop-java/42-interface-segregation))

**"What is the difference between DIP, DI and IoC?"** [DIP is a principle: policy and details both depend on an abstraction. DI hands an object its dependencies from outside, and IoC means a framework, like Spring, controls the flow.](recall:dip-di-ioc) ([lesson 43](/learn/oop-java/43-dependency-inversion))

## Design patterns

**"Implement a thread-safe singleton."** [The simplest is an enum with one constant, which the JVM creates once and guards against reflection and serialization. A lazy class version uses the holder idiom.](recall:thread-safe-singleton) ([lesson 45](/learn/oop-java/45-singleton))

**"What is the difference between a simple factory, Factory Method and Abstract Factory?"** [A simple factory is one method whose `switch` picks the class. In Factory Method, subclasses override a creation method; an Abstract Factory object creates a whole matching family.](recall:factory-kinds) ([lesson 46](/learn/oop-java/46-factory-method))

**"When would you use a Builder instead of a constructor?"** [When there are many parameters, mostly optional or of the same type, so `new Pizza(12, true, false, true, null)` can't be read. A builder names each choice and checks the whole object in `build()`.](recall:builder-vs-constructor) ([lesson 48](/learn/oop-java/48-builder))

**"Adapter vs Decorator vs Proxy vs Facade?"** [Adapter changes the interface, Decorator keeps it and adds behaviour, and Proxy keeps it and controls access. Facade puts one simpler interface in front of a whole subsystem.](recall:four-wrappers) ([lesson 52](/learn/oop-java/52-facade-and-the-wrappers))

**"State vs Strategy?"** [They share a class diagram but differ in who re-points the field. The client picks a Strategy, while each State object moves its context on to the next state.](recall:state-vs-strategy) ([lesson 57](/learn/oop-java/57-state))

**"Observer vs pub-sub?"** [An Observer subject holds its observers and calls them itself, in one program. In pub-sub, publishers and subscribers don't know each other: messages pass through a broker such as Kafka.](recall:observer-vs-pubsub) ([lesson 55](/learn/oop-java/55-observer))

**"How would you implement undo and redo?"** [Use Command objects with `execute()` and `undo()`, pushed on an undo stack. Undo moves the top one to a redo stack, and any new action clears redo.](recall:undo-redo) ([lesson 56](/learn/oop-java/56-command))

## LLD interviews

**"How do you approach a low-level design round?"** [Five phases, said out loud: clarify scope, model nouns as classes, give each rule an owner, code one core flow, then extend. Interviewers grade the reasoning they hear.](recall:lld-approach) ([lesson 61](/learn/oop-java/61-the-lld-interview))

**"Design an LRU cache with O(1) get and put."** [A `HashMap` finds each key's node, and a doubly linked list orders the nodes by use. `get` moves a node to the front, and a full cache evicts from the back.](recall:lru-cache) ([lesson 65](/learn/oop-java/65-lld-lru-cache))

**"Two users tap the same seat at the same moment. What stops a double booking?"** [Check that the seat is free and claim it in one step, under the show's lock. Every claim is a hold with a deadline, so an abandoned seat frees itself.](recall:seat-double-booking) ([lesson 69](/learn/oop-java/69-lld-bookmyshow))
