---
title: "Visual kit showcase"
description: "Every visual the OOP guide is allowed to use, each with a working example. Private, like the rest of this guide until it is released."
section: "Visual Kit"
order: 999
---

This page renders every block in the visual kit with real data. Lessons may only use these. The data format for each block is documented in `docs/oop-java/visual-kit.md`.

## Heap view

References: two variables, one object, and what `null` really means.

```heap-view
{
  "title": "Two variables, one Dog",
  "code": [
    "Dog a = new Dog(\"Rex\", 3);",
    "Dog b = a;",
    "b.name = \"Max\";",
    "System.out.println(a.name);",
    "b = null;",
    "b.bark();"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "new builds one Dog on the heap. The variable a holds an arrow to it, not the Dog itself.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 2,
      "caption": "Assignment copies the arrow. There is still exactly one Dog.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 3,
      "caption": "Renaming through b changes the only Dog there is, so a sees the new name too.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }]
    },
    {
      "line": 4,
      "caption": "Nobody renamed a, yet a.name prints Max.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": "@rex" } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }],
      "out": ["Max"]
    },
    {
      "line": 5,
      "caption": "b now points nowhere. The Dog lives on because a still points at it.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": null } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }]
    },
    {
      "line": 6,
      "caption": "A method call needs an object to run on. Through null there is none, so Java throws.",
      "stack": [{ "frame": "main", "vars": { "a": "@rex", "b": null } }],
      "heap": [{ "id": "rex", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }],
      "error": "NullPointerException: Cannot invoke \"Dog.bark()\" because \"b\" is null"
    }
  ]
}
```

Pass-by-value: a second frame, a copied arrow, and an object nothing can reach.

```heap-view
{
  "title": "rename works, replace does nothing",
  "code": [
    "static void rename(Dog d) {",
    "    d.name = \"Max\";",
    "}",
    "",
    "static void replace(Dog d) {",
    "    d = new Dog(\"Fifi\", 1);",
    "}",
    "",
    "public static void main(String[] args) {",
    "    Dog rex = new Dog(\"Rex\", 3);",
    "    rename(rex);",
    "    replace(rex);",
    "    System.out.println(rex.name);",
    "}"
  ],
  "steps": [
    {
      "line": 10,
      "caption": "main holds one arrow, rex, to one Dog.",
      "stack": [{ "frame": "main", "vars": { "rex": "@d1" } }],
      "heap": [{ "id": "d1", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 1,
      "caption": "Calling rename copies the arrow into a new frame. d and rex point at the same Dog.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@d1" } },
        { "frame": "rename(Dog d)", "vars": { "d": "@d1" } }
      ],
      "heap": [{ "id": "d1", "class": "Dog", "fields": { "name": "\"Rex\"", "age": 3 } }]
    },
    {
      "line": 2,
      "caption": "Following the copied arrow reaches the shared Dog, so the rename sticks.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@d1" } },
        { "frame": "rename(Dog d)", "vars": { "d": "@d1" } }
      ],
      "heap": [{ "id": "d1", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }]
    },
    {
      "line": 5,
      "caption": "rename returned and its frame is gone. replace gets its own copy of the arrow.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@d1" } },
        { "frame": "replace(Dog d)", "vars": { "d": "@d1" } }
      ],
      "heap": [{ "id": "d1", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } }]
    },
    {
      "line": 6,
      "caption": "Re-pointing d moves only replace's copy. rex still points at the first Dog.",
      "stack": [
        { "frame": "main", "vars": { "rex": "@d1" } },
        { "frame": "replace(Dog d)", "vars": { "d": "@d2" } }
      ],
      "heap": [
        { "id": "d1", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } },
        { "id": "d2", "class": "Dog", "fields": { "name": "\"Fifi\"", "age": 1 } }
      ]
    },
    {
      "line": 13,
      "caption": "replace returned, so nothing reaches Fifi any more. rex was never re-pointed.",
      "stack": [{ "frame": "main", "vars": { "rex": "@d1" } }],
      "heap": [
        { "id": "d1", "class": "Dog", "fields": { "name": "\"Max\"", "age": 3 } },
        { "id": "d2", "class": "Dog", "fields": { "name": "\"Fifi\"", "age": 1 } }
      ],
      "out": ["Max"]
    }
  ]
}
```

Statics, the String pool, and objects that point at objects.

```heap-view
{
  "title": "Literals share one String, new makes another",
  "code": [
    "String s1 = \"hi\";",
    "String s2 = \"hi\";",
    "String s3 = new String(\"hi\");",
    "System.out.println(s1 == s2);",
    "System.out.println(s1 == s3);"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "A string literal lives in the String pool. s1 points at the pooled object.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit" } }],
      "heap": [{ "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true }]
    },
    {
      "line": 2,
      "caption": "The same literal again reuses the pooled object.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit" } }],
      "heap": [{ "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true }]
    },
    {
      "line": 3,
      "caption": "new always builds a fresh object outside the pool, even with the same characters.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ]
    },
    {
      "line": 5,
      "caption": "== compares arrows: s1 and s2 share a target, s1 and s3 do not.",
      "stack": [{ "frame": "main", "vars": { "s1": "@lit", "s2": "@lit", "s3": "@copy" } }],
      "heap": [
        { "id": "lit", "class": "String", "fields": { "value": "\"hi\"" }, "pool": true },
        { "id": "copy", "class": "String", "fields": { "value": "\"hi\"" } }
      ],
      "out": ["true", "false"]
    }
  ]
}
```

```heap-view
{
  "title": "One counter on the class, one balance per object",
  "code": [
    "Account a = new Account(100);",
    "Account b = new Account(50);",
    "a.owner = new Person(\"Asha\");",
    "b.owner = a.owner;"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "The static count lives once, on the class. The balance lives in each object.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1" } }],
      "statics": [{ "class": "Account", "fields": { "count": 1 } }],
      "heap": [{ "id": "acc1", "class": "Account", "fields": { "balance": 100, "owner": null } }]
    },
    {
      "line": 2,
      "caption": "A second Account bumps the one shared counter and gets its own balance.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } }],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 100, "owner": null } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50, "owner": null } }
      ]
    },
    {
      "line": 3,
      "caption": "A field can hold a reference too. Now an object points at an object.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } }],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 100, "owner": "@asha" } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50, "owner": null } },
        { "id": "asha", "class": "Person", "fields": { "name": "\"Asha\"" } }
      ]
    },
    {
      "line": 4,
      "caption": "Copying the field copies the arrow. Both accounts now share one Person.",
      "stack": [{ "frame": "main", "vars": { "a": "@acc1", "b": "@acc2" } }],
      "statics": [{ "class": "Account", "fields": { "count": 2 } }],
      "heap": [
        { "id": "acc1", "class": "Account", "fields": { "balance": 100, "owner": "@asha" } },
        { "id": "acc2", "class": "Account", "fields": { "balance": 50, "owner": "@asha" } },
        { "id": "asha", "class": "Person", "fields": { "name": "\"Asha\"" } }
      ]
    }
  ]
}
```

## Dispatch trace

One reference, four calls: what compiles, what runs, and what never gets looked up at run time.

```dispatch-trace
{
  "title": "Animal a = new Dog(): four calls, four answers",
  "code": [
    "Animal a = new Dog();",
    "a.speak();     // Woof",
    "a.fetch();     // does not compile",
    "a.describe();  // static: Animal's version",
    "a.name;        // field: Animal's field"
  ],
  "classes": [
    { "name": "Object", "members": ["toString()", "equals(Object)"] },
    { "name": "Animal", "extends": "Object", "members": ["field name", "speak()", "static describe()"] },
    { "name": "Dog", "extends": "Animal", "members": ["field name", "speak()", "fetch()", "static describe()"] }
  ],
  "declared": "Animal",
  "object": "Dog",
  "steps": [
    {
      "call": "a.speak()",
      "stage": "compile",
      "at": "Animal",
      "find": "speak()",
      "result": "found",
      "caption": "The compiler only knows a is an Animal. Animal declares speak(), so the call compiles."
    },
    {
      "stage": "run",
      "at": "Dog",
      "find": "speak()",
      "result": "runs",
      "caption": "At run time the search starts at the object's own class. Dog overrides speak(), so Dog's version runs."
    },
    {
      "call": "a.fetch()",
      "stage": "compile",
      "at": "Animal",
      "find": "fetch()",
      "result": "missing",
      "caption": "Animal has no fetch(). The object really is a Dog, but the compiler never looks at the object."
    },
    {
      "call": "a.describe()",
      "stage": "compile",
      "at": "Animal",
      "find": "describe()",
      "result": "bound",
      "caption": "Static methods are chosen from the declared type, right now. Dog's describe() is hidden, not overridden."
    },
    {
      "call": "a.name",
      "stage": "compile",
      "at": "Animal",
      "find": "name",
      "result": "bound",
      "caption": "Fields are never dispatched. a.name reads Animal's field even though the object has its own."
    }
  ]
}
```

Overload resolution uses the same picture, with the candidates marked.

```dispatch-trace
{
  "title": "print(null): the most specific overload wins",
  "classes": [
    { "name": "Printer", "members": ["print(Object o)", "print(String s)"] }
  ],
  "declared": "Printer",
  "object": "Printer",
  "steps": [
    {
      "call": "printer.print(null)",
      "stage": "compile",
      "at": "Printer",
      "candidates": ["print(Object o)", "print(String s)"],
      "result": "found",
      "caption": "null fits both parameter types, so both overloads apply."
    },
    {
      "stage": "compile",
      "at": "Printer",
      "find": "print(String s)",
      "result": "bound",
      "caption": "Every String is an Object, so the String version is more specific. The choice is fixed at compile time."
    }
  ]
}
```

## Class diagram

All six UML relationships, revealed a few at a time.

```class-diagram
{
  "title": "An order, its parts, and how it pays",
  "types": [
    { "name": "Customer", "at": [0, 0], "members": ["- name : String"] },
    { "name": "Order", "at": [1, 0], "members": ["- id : long", "+ total() : Money", "+ pay(Payment p) : Receipt"] },
    { "name": "Payment", "kind": "interface", "at": [2, 0], "members": ["+ pay(Money amount) : Receipt"] },
    { "name": "Address", "at": [0, 1], "members": ["- city : String"] },
    { "name": "OrderLine", "at": [1, 1], "members": ["- qty : int", "- price : Money"] },
    { "name": "AbstractPayment", "kind": "abstract", "at": [2, 1], "members": ["# log(String event) : void"] },
    { "name": "CardPayment", "at": [2, 2], "members": ["+ pay(Money amount) : Receipt"] },
    { "name": "UpiPayment", "at": [3, 2], "members": ["+ pay(Money amount) : Receipt"] }
  ],
  "relations": [
    { "from": "Order", "to": "Customer", "type": "association", "label": "placedBy", "ends": ["*", "1"] },
    { "from": "Customer", "to": "Address", "type": "aggregation" },
    { "from": "Order", "to": "OrderLine", "type": "composition", "ends": ["1", "1..*"] },
    { "from": "Order", "to": "Payment", "type": "dependency", "label": "uses" },
    { "from": "AbstractPayment", "to": "Payment", "type": "implements" },
    { "from": "CardPayment", "to": "AbstractPayment", "type": "extends" },
    { "from": "UpiPayment", "to": "AbstractPayment", "type": "extends" }
  ],
  "steps": [
    {
      "show": ["Customer", "Order", "Address", "OrderLine"],
      "focus": ["Order->OrderLine"],
      "caption": "An Order owns its lines: a filled diamond. Delete the order and the lines go with it."
    },
    {
      "focus": ["Customer->Address"],
      "caption": "A Customer has an Address but does not own it: a hollow diamond. Another object may share it."
    },
    {
      "focus": ["Order->Customer"],
      "caption": "Order keeps a field pointing at its Customer: a plain association arrow, with how many on each end."
    },
    {
      "show": ["Customer", "Order", "Address", "OrderLine", "Payment", "AbstractPayment", "CardPayment", "UpiPayment"],
      "focus": ["Order->Payment", "Payment"],
      "caption": "Order only uses a Payment inside one method, so the arrow is a dashed dependency."
    },
    {
      "focus": ["AbstractPayment->Payment", "CardPayment->AbstractPayment", "UpiPayment->AbstractPayment"],
      "caption": "Hollow triangles mean is-a. Dashed implements an interface, solid extends a class."
    }
  ]
}
```

A type that both implements an interface and holds one, as in Composite, Decorator and Chain of Responsibility, gets two arrows to it. In one column they run side by side, and `"From->To:type"` lights just one of them.

```class-diagram
{
  "title": "A folder is an entry and holds entries",
  "types": [
    { "name": "Entry", "kind": "interface", "at": [1, 0], "members": ["+ size() : long"] },
    { "name": "File", "at": [0, 1], "members": ["- bytes : long", "+ size() : long"] },
    { "name": "Folder", "at": [1, 1], "members": ["- children : List<Entry>", "+ add(Entry e) : void", "+ size() : long"] }
  ],
  "relations": [
    { "from": "File", "to": "Entry", "type": "implements" },
    { "from": "Folder", "to": "Entry", "type": "implements" },
    { "from": "Folder", "to": "Entry", "type": "aggregation", "label": "children", "ends": ["0..1", "*"] }
  ],
  "steps": [
    {
      "show": ["Entry", "File"],
      "caption": "A File is an Entry: a dashed arrow with a hollow triangle."
    },
    {
      "show": ["Entry", "File", "Folder"],
      "focus": ["Folder->Entry:implements"],
      "caption": "A Folder is an Entry too, so a folder can go anywhere a file can, even inside another folder."
    },
    {
      "focus": ["Folder->Entry:aggregation"],
      "caption": "It also holds Entries, its children. The second relation gets its own arrow beside the first."
    }
  ]
}
```

When the two boxes sit diagonally, the second arrow goes around the outside and enters the interface from the side.

```class-diagram
{
  "title": "Each handler is a Handler and holds the next one",
  "types": [
    { "name": "Handler", "kind": "interface", "at": [1, 0], "members": ["+ handle(Request r) : Response"] },
    { "name": "Auth", "at": [0, 1], "members": ["- next : Handler", "+ handle(Request r) : Response"] },
    { "name": "Router", "at": [1, 1], "members": ["+ handle(Request r) : Response"] },
    { "name": "Throttle", "at": [2, 1], "members": ["- next : Handler", "+ handle(Request r) : Response"] }
  ],
  "relations": [
    { "from": "Auth", "to": "Handler", "type": "implements" },
    { "from": "Router", "to": "Handler", "type": "implements" },
    { "from": "Throttle", "to": "Handler", "type": "implements" },
    { "from": "Auth", "to": "Handler", "type": "association", "label": "next" },
    { "from": "Throttle", "to": "Handler", "type": "association", "label": "next" }
  ]
}
```

## Code compare

```code-compare
{
  "title": "Adding a payment type: edit, or extend",
  "panes": [
    {
      "label": "Switch on type",
      "tone": "bad",
      "code": [
        "class Checkout {",
        "    double fee(String type, double amount) {",
        "        switch (type) {",
        "            case \"CARD\":   return amount * 0.02;",
        "            case \"UPI\":    return 0;",
        "            case \"WALLET\": return amount * 0.01;",
        "            default: throw new IllegalArgumentException(type);",
        "        }",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 3, "text": "Every new payment type means editing this method and retesting the others." },
        { "line": 7, "text": "A typo in the type string is found at run time, not by the compiler." }
      ]
    },
    {
      "label": "One class per type",
      "tone": "good",
      "code": [
        "interface Payment {",
        "    double fee(double amount);",
        "}",
        "",
        "class CardPayment implements Payment {",
        "    public double fee(double amount) { return amount * 0.02; }",
        "}",
        "",
        "class Checkout {",
        "    double fee(Payment payment, double amount) {",
        "        return payment.fee(amount);",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "Each payment type answers for its own fee." },
        { "line": 11, "text": "Adding crypto is one new class. This line never changes." }
      ]
    }
  ],
  "verdict": "Same behaviour. The second version is closed for modification and open for extension."
}
```

## Predict the output

```predict-output
{
  "code": [
    "Integer a = 127, b = 127;",
    "Integer c = 128, d = 128;",
    "System.out.println(a == b);",
    "System.out.println(c == d);"
  ],
  "options": ["true, then true", "true, then false", "false, then false", "false, then true"],
  "answer": 1,
  "output": ["true", "false"],
  "why": "Boxing reuses cached Integer objects from -128 to 127. 128 boxes into two separate objects, and == compares references."
}
```

```predict-output
{
  "code": [
    "static void print(Object o) { System.out.println(\"Object\"); }",
    "static void print(String s) { System.out.println(\"String\"); }",
    "",
    "public static void main(String[] args) {",
    "    print(null);",
    "}"
  ],
  "output": ["String"],
  "why": "Both overloads accept null. The compiler picks the most specific one, and String is more specific than Object."
}
```

## Sequence

```sequence-view
{
  "title": "new Milk(new Sugar(new Espresso())).cost()",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "milk", "label": ":Milk" },
    { "id": "sugar", "label": ":Sugar" },
    { "id": "espresso", "label": ":Espresso" }
  ],
  "steps": [
    { "messages": [{ "from": "client", "to": "milk", "label": "cost()" }], "caption": "The client only knows it holds a Coffee. The outermost wrapper gets the call." },
    { "messages": [{ "from": "milk", "to": "sugar", "label": "cost()" }], "caption": "Milk does not know the price yet, so it asks the coffee it wraps." },
    { "messages": [{ "from": "sugar", "to": "espresso", "label": "cost()" }], "caption": "Each layer passes the call inward until it reaches the real object." },
    { "messages": [{ "from": "espresso", "to": "sugar", "label": "2.00", "return": true }], "caption": "The espresso answers with its own price." },
    { "messages": [{ "from": "sugar", "to": "milk", "label": "2.25", "return": true }], "caption": "On the way out, each layer adds its own cost." },
    { "messages": [{ "from": "milk", "to": "client", "label": "2.75", "return": true }], "caption": "The client gets the total without knowing how many layers there were." }
  ]
}
```

```sequence-view
{
  "title": "A virtual proxy creates the real image on first use",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "proxy", "label": ":ImageProxy" },
    { "id": "real", "label": ":HighResImage" }
  ],
  "steps": [
    { "messages": [{ "from": "client", "to": "proxy", "label": "display()" }], "caption": "The client calls the proxy exactly as it would call the real image." },
    { "messages": [{ "from": "proxy", "to": "real", "label": "new", "create": true }], "caption": "Only now, on first use, does the proxy pay for loading the real image." },
    { "messages": [{ "from": "proxy", "to": "real", "label": "display()" }, { "from": "proxy", "to": "proxy", "label": "cache it" }], "caption": "It forwards the call and keeps the image for next time." }
  ]
}
```

## State machine

```state-machine
{
  "title": "A vending machine's states",
  "states": [
    { "id": "idle", "label": "Idle", "at": [0, 0] },
    { "id": "hasMoney", "label": "HasMoney", "at": [1, 0] },
    { "id": "soldOut", "label": "SoldOut", "at": [0, 1] },
    { "id": "dispensing", "label": "Dispensing", "at": [1, 1] }
  ],
  "initial": "idle",
  "transitions": [
    { "from": "idle", "to": "hasMoney", "label": "insertCoin()" },
    { "from": "hasMoney", "to": "idle", "label": "refund()" },
    { "from": "hasMoney", "to": "hasMoney", "label": "insertCoin()" },
    { "from": "hasMoney", "to": "dispensing", "label": "pressButton()" },
    { "from": "dispensing", "to": "idle", "label": "itemTaken()", "labelAt": 0.32 },
    { "from": "dispensing", "to": "soldOut", "label": "lastItem()" },
    { "from": "soldOut", "to": "idle", "label": "restock()" }
  ],
  "steps": [
    { "state": "idle", "caption": "The machine starts Idle. Only a coin does anything useful here." },
    { "state": "hasMoney", "via": "idle->hasMoney", "caption": "A coin moves it to HasMoney. Same object, different behaviour from now on." },
    { "state": "hasMoney", "via": "hasMoney->hasMoney", "caption": "Another coin keeps it in HasMoney and adds to the credit." },
    { "state": "dispensing", "via": "hasMoney->dispensing", "caption": "pressButton() dispenses only from HasMoney. In Idle the same call does nothing." },
    { "state": "idle", "via": "dispensing->idle", "caption": "Once the item is taken, the machine is back to Idle." }
  ]
}
```

## Hash buckets

```hash-buckets
{
  "title": "equals without hashCode loses the object",
  "buckets": 8,
  "steps": [
    {
      "op": "set.add(new Point(1, 2))",
      "hash": "identity hash → bucket 4",
      "entries": { "4": ["Point(1,2)"] },
      "probe": { "bucket": 4, "result": "added" },
      "caption": "Point overrides equals but not hashCode, so its hash comes from the object's identity."
    },
    {
      "op": "set.contains(new Point(1, 2))",
      "hash": "identity hash → bucket 2",
      "entries": { "4": ["Point(1,2)"] },
      "probe": { "bucket": 2, "result": "missing" },
      "caption": "An equal Point hashes somewhere else. Bucket 2 is empty, so equals is never even called."
    },
    {
      "op": "set.add(new Point(1, 2))",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": ["Point(1,2)"] },
      "probe": { "bucket": 2, "result": "added" },
      "caption": "A fresh set, now with hashCode built from x and y. Equal points always pick the same bucket."
    },
    {
      "op": "set.contains(new Point(1, 2))",
      "hash": "Objects.hash(1, 2) = 994 → bucket 2",
      "entries": { "2": ["Point(1,2)"] },
      "probe": { "bucket": 2, "compare": ["Point(1,2)"], "result": "found" },
      "caption": "Same bucket, then equals confirms the match. The hash narrows the search, equals decides."
    }
  ]
}
```

## Thread timeline

```thread-timeline
{
  "title": "Two threads, two singletons",
  "threads": ["Thread A", "Thread B"],
  "shared": "instance",
  "steps": [
    { "thread": 0, "action": "if (instance == null)", "note": "true", "shared": "null", "caption": "Thread A checks: no instance yet." },
    { "thread": 1, "action": "if (instance == null)", "note": "still true", "mark": "bad", "caption": "Before A creates anything, B checks too. Both have now decided to create." },
    { "thread": 0, "action": "instance = new Singleton()", "shared": "Singleton #1", "caption": "A creates the first instance." },
    { "thread": 1, "action": "instance = new Singleton()", "note": "overwrites #1", "shared": "Singleton #2", "mark": "bad", "caption": "B creates a second one and overwrites the first. Two callers can now hold different objects." },
    { "thread": 0, "action": "return instance", "note": "returns #2, built #1", "mark": "bad", "caption": "A built #1 but returns #2. The check and the write were never one atomic step." }
  ]
}
```
