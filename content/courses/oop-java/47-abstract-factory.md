---
title: "Abstract Factory"
description: "One object that creates a whole family of matching objects. How it keeps a screen in one theme, why a new widget costs more than a new theme, and how it differs from Factory Method."
section: "Design Patterns"
order: 47
---

Your app has a dark theme and a light theme. Every widget comes in two classes, a dark one and a light one (`DarkButton` and `LightButton`, `DarkCheckbox` and `LightCheckbox`), and each screen picks the right ones when it builds itself. Then a user turns on dark mode, opens Settings, and finds one bright white checkbox in the middle of a black screen.

Nothing crashed, and every object works. They just don't match. Some objects only make sense together, and when each `new` chooses its class on its own, sooner or later one of them gets it wrong. The Abstract Factory pattern makes the whole set come from one object, so the objects can't drift apart.

> [!IDEA]
> An abstract factory is one object that creates a whole family of related objects, so everything it makes matches, and the code using them never names a concrete class.

## Choosing each class on its own lets a set mismatch

Here is the Settings screen, cut down to three widgets. In a real app `dark` would come from the user's settings. Look at how each widget's class gets chosen:

```java title="Settings.java"
public class Settings {
    public static void main(String[] args) {
        boolean dark = true;
        Button save = dark ? new DarkButton() : new LightButton();
        Checkbox sync = dark ? new DarkCheckbox() : new LightCheckbox();
        Checkbox beta = new LightCheckbox(); // added months later
        System.out.println(save.render("Save"));
        System.out.println(sync.render("Sync"));
        System.out.println(beta.render("Beta"));
    }
}

interface Button { String render(String label); }
interface Checkbox { String render(String label); }

class DarkButton implements Button {
    public String render(String label) { return "dark button: " + label; }
}
class LightButton implements Button {
    public String render(String label) { return "light button: " + label; }
}
class DarkCheckbox implements Checkbox {
    public String render(String label) { return "dark checkbox: " + label; }
}
class LightCheckbox implements Checkbox {
    public String render(String label) { return "light checkbox: " + label; }
}
```

```text title="Output"
dark button: Save
dark checkbox: Sync
light checkbox: Beta
```

The first two widgets check the theme before picking a class. The third was added by someone who didn't know the rule, and it compiles just as happily, because a `LightCheckbox` is a perfectly good `Checkbox`. Nothing in the code says these three objects belong together.

Objects that must be used together like this are called a family: the dark button and the dark checkbox are one family, the light ones another. Each kind of object in a family, a button or a checkbox, is called a product. The code above has two weaknesses: the theme check is copied into every line that creates a product, and nothing stops the copies from disagreeing.

[Lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table lists this problem as "objects come in families that must match", a creational problem, because it is about how objects get made.

## One factory object makes the whole family

[Lesson 46](/learn/oop-java/46-factory-method) moved the decision about which class to create out of the code that uses the object and into a factory. Here the decision covers several products that must agree, so you give the whole family to one object. The pattern has four parts:

- **An abstract factory**: an interface with one create method per product, here `UiFactory` with `createButton()` and `createCheckbox()`. Its methods return the product interfaces, never a concrete class.
- **A concrete factory per family**: `DarkFactory` returns only dark widgets, `LightFactory` only light ones.
- **The products**: an interface per kind of product, and one class per family that implements it.
- **The client**: the code that uses the products, here `SettingsScreen`. It is handed a factory and asks it for every widget.

Each family sits in one file, its factory first and its products after, so one tab shows a whole family. Click through:

```java title="UiFactory.java"
public interface UiFactory {
    Button createButton();
    Checkbox createCheckbox();
}

interface Button {
    String render(String label);
}

interface Checkbox {
    String render(String label);
}
```

```java title="DarkFactory.java"
public class DarkFactory implements UiFactory {
    public Button createButton() { return new DarkButton(); }
    public Checkbox createCheckbox() { return new DarkCheckbox(); }
}

class DarkButton implements Button {
    public String render(String label) {
        return "dark button: " + label;
    }
}

class DarkCheckbox implements Checkbox {
    public String render(String label) {
        return "dark checkbox: " + label;
    }
}
```

```java title="LightFactory.java"
public class LightFactory implements UiFactory {
    public Button createButton() { return new LightButton(); }
    public Checkbox createCheckbox() { return new LightCheckbox(); }
}

class LightButton implements Button {
    public String render(String label) {
        return "light button: " + label;
    }
}

class LightCheckbox implements Checkbox {
    public String render(String label) {
        return "light checkbox: " + label;
    }
}
```

```java title="SettingsScreen.java"
public class SettingsScreen {
    private final Button save;
    private final Checkbox sync;
    private final Checkbox beta;

    public SettingsScreen(UiFactory ui) {
        save = ui.createButton();
        sync = ui.createCheckbox();
        beta = ui.createCheckbox();
    }

    public void show() {
        System.out.println(save.render("Save"));
        System.out.println(sync.render("Sync"));
        System.out.println(beta.render("Beta"));
    }
}
```

```java title="App.java"
public class App {
    public static void main(String[] args) {
        for (String theme : new String[] {"dark", "light"}) {
            System.out.println(theme + " theme:");
            new SettingsScreen(factoryFor(theme)).show();
        }
    }

    static UiFactory factoryFor(String theme) {
        return switch (theme) {
            case "dark" -> new DarkFactory();
            case "light" -> new LightFactory();
            default -> throw new IllegalArgumentException(theme);
        };
    }
}
```

```text title="Output"
dark theme:
dark button: Save
dark checkbox: Sync
dark checkbox: Beta
light theme:
light button: Save
light checkbox: Sync
light checkbox: Beta
```

`SettingsScreen` has no `new` for any widget and no `if` on the theme. It asks its one factory for all three widgets, so all three come from the same family, and there is no line where a light checkbox could slip in. The same screen code drew both themes; only the factory handed to its constructor changed.

The choice of family now lives in one place, `factoryFor`, and in a real app it runs once, at startup. It is the one remaining `switch` from [lesson 40](/learn/oop-java/40-open-closed), except that it now picks a whole family instead of one object. Everything after it works through interfaces: `SettingsScreen` has never heard of `Dark` or `Light`.

## Two families side by side form a grid

Drawn as a class diagram, the design is a grid. Step through it and watch the columns first, then the rows:

```class-diagram
{
  "title": "One family per column, one product kind per row",
  "types": [
    { "name": "DarkButton", "at": [0, 0], "members": ["+ render(String label) : String"] },
    { "name": "Button", "kind": "interface", "at": [1, 0], "members": ["+ render(String label) : String"] },
    { "name": "LightButton", "at": [2, 0], "members": ["+ render(String label) : String"] },
    { "name": "DarkFactory", "at": [0, 1], "members": ["+ createButton() : Button", "+ createCheckbox() : Checkbox"] },
    { "name": "UiFactory", "kind": "interface", "at": [1, 1], "members": ["+ createButton() : Button", "+ createCheckbox() : Checkbox"] },
    { "name": "LightFactory", "at": [2, 1], "members": ["+ createButton() : Button", "+ createCheckbox() : Checkbox"] },
    { "name": "DarkCheckbox", "at": [0, 2], "members": ["+ render(String label) : String"] },
    { "name": "Checkbox", "kind": "interface", "at": [1, 2], "members": ["+ render(String label) : String"] },
    { "name": "LightCheckbox", "at": [2, 2], "members": ["+ render(String label) : String"] }
  ],
  "relations": [
    { "from": "UiFactory", "to": "Button", "type": "dependency", "label": "returns" },
    { "from": "UiFactory", "to": "Checkbox", "type": "dependency", "label": "returns" },
    { "from": "DarkButton", "to": "Button", "type": "implements" },
    { "from": "DarkFactory", "to": "UiFactory", "type": "implements" },
    { "from": "DarkCheckbox", "to": "Checkbox", "type": "implements" },
    { "from": "DarkFactory", "to": "DarkButton", "type": "dependency", "label": "creates" },
    { "from": "DarkFactory", "to": "DarkCheckbox", "type": "dependency", "label": "creates" },
    { "from": "LightButton", "to": "Button", "type": "implements" },
    { "from": "LightFactory", "to": "UiFactory", "type": "implements" },
    { "from": "LightCheckbox", "to": "Checkbox", "type": "implements" },
    { "from": "LightFactory", "to": "LightButton", "type": "dependency", "label": "creates" },
    { "from": "LightFactory", "to": "LightCheckbox", "type": "dependency", "label": "creates" }
  ],
  "steps": [
    {
      "show": ["Button", "UiFactory", "Checkbox"],
      "caption": "The client's whole world is this middle column: an interface per product, and a factory interface with one create method for each."
    },
    {
      "show": ["Button", "UiFactory", "Checkbox", "DarkButton", "DarkFactory", "DarkCheckbox"],
      "focus": ["DarkFactory", "DarkButton", "DarkCheckbox"],
      "caption": "DarkFactory fills in both create methods with dark classes. The left column is one family: a factory and everything it makes."
    },
    {
      "show": ["Button", "UiFactory", "Checkbox", "DarkButton", "DarkFactory", "DarkCheckbox", "LightButton", "LightFactory", "LightCheckbox"],
      "focus": ["LightFactory", "LightButton", "LightCheckbox"],
      "caption": "LightFactory repeats the shape on the right. Each factory names only its own family's classes, so the columns never mix."
    },
    {
      "focus": ["DarkButton", "Button", "LightButton"],
      "caption": "Now read across: each row is one product kind, its interface in the middle and one class for each family."
    }
  ]
}
```

A new family adds a column, and a new product kind adds a row that cuts through every column. Those two changes cost very different amounts.

## A new family is cheap, a new product is not

Say the designers add a high-contrast theme for users with low vision. That is a new column: one factory and one class per product. Here is all of it:

```java title="Good: The high-contrast family, with no other family touched"
public class HighContrastFactory implements UiFactory {
    public Button createButton() { return new HighContrastButton(); }
    public Checkbox createCheckbox() { return new HighContrastCheckbox(); }
}

class HighContrastButton implements Button {
    public String render(String label) {
        return "high-contrast button: " + label;
    }
}

class HighContrastCheckbox implements Checkbox {
    public String render(String label) {
        return "high-contrast checkbox: " + label;
    }
}
```

Add one `case` to `factoryFor`, and every screen in the app can be drawn in high contrast. `SettingsScreen`, `UiFactory` and the other two families were never opened, so apart from that one line, a new family is purely new code.

Now the designers want a slider on every screen. That is a new row, and a row runs through every column: `UiFactory` needs a `createSlider()`, and every factory must implement it. Here is the program halfway through that change. `UiFactory` and `LightFactory` have their slider, and `DarkFactory` is still the old file:

```java title="UiFactory.java"
public interface UiFactory {
    Button createButton();
    Checkbox createCheckbox();
    Slider createSlider(); // new
}

interface Button {
    String render(String label);
}

interface Checkbox {
    String render(String label);
}

interface Slider {
    String render(String label);
}
```

```java title="DarkFactory.java"
public class DarkFactory implements UiFactory {
    public Button createButton() { return new DarkButton(); }
    public Checkbox createCheckbox() { return new DarkCheckbox(); }
}

class DarkButton implements Button {
    public String render(String label) {
        return "dark button: " + label;
    }
}

class DarkCheckbox implements Checkbox {
    public String render(String label) {
        return "dark checkbox: " + label;
    }
}
```

```java title="LightFactory.java"
public class LightFactory implements UiFactory {
    public Button createButton() { return new LightButton(); }
    public Checkbox createCheckbox() { return new LightCheckbox(); }
    public Slider createSlider() { return new LightSlider(); }
}

class LightButton implements Button {
    public String render(String label) {
        return "light button: " + label;
    }
}

class LightCheckbox implements Checkbox {
    public String render(String label) {
        return "light checkbox: " + label;
    }
}

class LightSlider implements Slider {
    public String render(String label) {
        return "light slider: " + label;
    }
}
```

```java title="App.java"
public class App {
    public static void main(String[] args) {
        UiFactory ui = new LightFactory();
        System.out.println(ui.createSlider().render("Volume"));
    }
}
```

```text title="Output"
DarkFactory.java:1: error: DarkFactory is not abstract and does not override abstract method createSlider() in UiFactory
public class DarkFactory implements UiFactory {
       ^
1 error
```

A class that implements an interface must implement every one of its methods ([lesson 23](/learn/oop-java/23-interfaces)), so nothing runs until each factory can make a slider. With two families that is two edits; with ten, it is ten. The error is the good news, though: the compiler lists every factory still missing a slider, so no theme can ship half done.

| The change | New code | Existing code edited |
| --- | --- | --- |
| A new family (high contrast) | 1 factory, 1 class per product | 1 line, in `factoryFor` |
| A new product kind (slider) | 1 interface, 1 class per family | `UiFactory` and every concrete factory |

So reach for Abstract Factory when families get added more often than products: themes, operating systems, database vendors. If the list of products changes every month, the pattern makes every one of those changes touch every family. It is tempting to dodge the compile error with a default method on `UiFactory`; the first card in Common mistakes shows what that costs.

## Factory Method uses a subclass, Abstract Factory an object

Both patterns take the choice of class away from the code that uses the object, which is why interviewers like to ask how they differ. Here is a settings screen built each way. Look at where the word `Dark` appears:

```code-compare
{
  "title": "A subclass picks the classes, or an object handed in does",
  "panes": [
    {
      "label": "Factory Method",
      "tone": "neutral",
      "code": [
        "abstract class SettingsScreen {",
        "    abstract Button createButton();",
        "    abstract Checkbox createCheckbox();",
        "",
        "    void show() {",
        "        Button save = createButton();",
        "        Checkbox sync = createCheckbox();",
        "        System.out.println(save.render(\"Save\"));",
        "        System.out.println(sync.render(\"Sync\"));",
        "    }",
        "}",
        "",
        "class DarkSettingsScreen extends SettingsScreen {",
        "    Button createButton() {",
        "        return new DarkButton();",
        "    }",
        "",
        "    Checkbox createCheckbox() {",
        "        return new DarkCheckbox();",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 2, "text": "The screen declares what it needs and leaves the class to a subclass." },
        { "line": 13, "text": "The theme is baked into a subclass of this one screen. A ProfileScreen needs its own DarkProfileScreen too." }
      ]
    },
    {
      "label": "Abstract Factory",
      "tone": "neutral",
      "code": [
        "class SettingsScreen {",
        "    private final UiFactory ui;",
        "",
        "    SettingsScreen(UiFactory ui) {",
        "        this.ui = ui;",
        "    }",
        "",
        "    void show() {",
        "        Button save = ui.createButton();",
        "        Checkbox sync = ui.createCheckbox();",
        "        System.out.println(save.render(\"Save\"));",
        "        System.out.println(sync.render(\"Sync\"));",
        "    }",
        "}"
      ],
      "notes": [
        { "line": 4, "text": "The theme arrives as an object. One DarkFactory serves every screen in the app." },
        { "line": 9, "text": "Both widgets come from the same factory, so they match." }
      ]
    }
  ],
  "verdict": "Factory Method varies creation by subclassing the screen. Abstract Factory hands the screen an object, so one factory per family serves every screen."
}
```

With Factory Method, the screen declares abstract create methods and a subclass fills them in, so the choice is made by inheritance. That ties the theme to each screen: two screens in two themes need four subclasses, and a third theme adds two more. With Abstract Factory, the theme is an object passed in, a choice made by composition, so one factory per theme serves every screen.

Here is the full comparison, with lesson 46's simple factory included:

| | Simple factory | Factory Method | Abstract Factory |
| --- | --- | --- | --- |
| What it is | a static method with a `switch` | an abstract create method that subclasses override | an interface with one create method per product |
| What it makes | one product | one product | a family of products that match |
| How the class is chosen | by an argument | by which subclass you instantiate | by which factory object you pass in |
| Adding a variant costs | an edit to the `switch` | one new subclass | one new factory and its products |

The two patterns also fit together. Each create method in `UiFactory` is a factory method: an abstract creation method that each concrete factory overrides. An abstract factory is a family's factory methods gathered into one object you can pass around.

You have probably used one already. In JDBC, Java's database API, a `Connection` creates `Statement` and `PreparedStatement` objects through `createStatement()` and `prepareStatement(sql)`. Each database's driver supplies its own family of classes behind those interfaces. Your code names only the interfaces, so changing the driver swaps the whole family.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A default method instead of editing every factory",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        UiFactory ui = new DarkFactory();",
    "        System.out.println(ui.createButton().render(\"Save\"));",
    "        System.out.println(ui.createSlider().render(\"Volume\"));",
    "    }",
    "}",
    "",
    "interface UiFactory {",
    "    Button createButton();",
    "    // Added later, so the existing factories still compile:",
    "    default Slider createSlider() { return new LightSlider(); }",
    "}",
    "",
    "class DarkFactory implements UiFactory {",
    "    public Button createButton() { return new DarkButton(); }",
    "}"
  ],
  "options": [
    "dark button: Save, then dark slider: Volume",
    "dark button: Save, then light slider: Volume",
    "Compile error: DarkFactory does not override createSlider()"
  ],
  "answer": 1,
  "output": ["dark button: Save", "light slider: Volume"],
  "why": "DarkFactory inherits the default, which builds a light slider. It compiles and runs, and the dark screen is mismatched again: the exact bug the pattern exists to prevent."
}
```

```predict-output
{
  "title": "One widget still made with new",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        new ProfileScreen(new LightFactory()).show();",
    "    }",
    "}",
    "",
    "class ProfileScreen {",
    "    private final UiFactory ui;",
    "",
    "    ProfileScreen(UiFactory ui) { this.ui = ui; }",
    "",
    "    void show() {",
    "        Button edit = ui.createButton();",
    "        Checkbox hide = new DarkCheckbox();",
    "        System.out.println(edit.render(\"Edit\"));",
    "        System.out.println(hide.render(\"Hide email\"));",
    "    }",
    "}"
  ],
  "options": [
    "light button: Edit, then light checkbox: Hide email",
    "light button: Edit, then dark checkbox: Hide email",
    "Compile error: ProfileScreen must get every widget from ui"
  ],
  "answer": 1,
  "output": ["light button: Edit", "dark checkbox: Hide email"],
  "why": "A factory controls only what it creates. The checkbox came from new, so it ignores the theme. One concrete class named in a client reopens the mismatch bug."
}
```

```predict-output
{
  "title": "Expecting the concrete class back",
  "code": [
    "UiFactory ui = new LightFactory();",
    "LightButton save = ui.createButton();",
    "System.out.println(save.render(\"Save\"));"
  ],
  "options": ["light button: Save", "Compile error", "ClassCastException at run time"],
  "answer": 1,
  "error": "error: incompatible types: Button cannot be converted to LightButton",
  "why": "createButton() is declared to return Button, and the compiler goes only by declared types. The object really is a LightButton, but the client was never meant to depend on that."
}
```

## In the interview

### "Abstract Factory vs Factory Method?"

Both move the choice of concrete class out of the code that uses the object. Factory Method is one creation method that a subclass overrides, so the choice is made by inheritance, and it makes one product. Abstract Factory is an object with a creation method for each product in a family, handed to the client, so the choice is made by composition and everything it makes matches. In a themed UI, a `DarkFactory` makes a dark button and a dark checkbox, and passing a `LightFactory` instead swaps the whole family.

**Next they ask:** "What's the downside of Abstract Factory?" Adding a new kind of product, like a slider, means a new method on the factory interface and an edit to every concrete factory. Adding a new family is cheap, so it fits when families grow and products don't.

**And then:** "Where have you seen it?" In JDBC: a `Connection` creates `Statement` and `PreparedStatement` objects of its own driver's classes, and your code sees only the interfaces.

> [!INTERVIEW]
> The cue in a design round is the word "match". When objects must all come from the same theme, platform or vendor, say so out loud: "these form a family, so each family gets its own factory." Naming the family shows you chose the pattern for a reason.

## Key takeaways

- An abstract factory is an interface with one create method per product, and each concrete factory implements all of them for one family.
- The client is handed a factory and sees only interfaces, so everything it creates comes from one family and can't mismatch.
- Swapping the factory object swaps the whole family, and the only code that names a concrete factory runs once, at startup.
- A new family is one new factory and its products; a new kind of product changes the factory interface and every concrete factory.
- Factory Method picks one product's class through a subclass; Abstract Factory picks a whole family through an object passed in.

## Test your knowledge

```lesson-check
{
  "id": "oop-47-costly-change",
  "label": "Quick check",
  "question": "An app uses Abstract Factory with a DarkFactory and a LightFactory. Which change edits every existing factory?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Adding a high-contrast theme", "feedback": "No. A new family is a new factory and its products, and the existing factories never change." },
    { "id": "b", "text": "Changing how the dark button looks", "feedback": "No. That is one edit inside DarkButton, and no factory moves." },
    { "id": "c", "text": "Adding a slider to every screen", "feedback": "Correct. A new product kind adds a method to UiFactory, so every concrete factory must implement it." }
  ]
}
```

```lesson-check
{
  "id": "oop-47-vs-factory-method",
  "label": "Quick check",
  "question": "What is the main difference between Abstract Factory and Factory Method?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Abstract Factory is an object, passed in, that makes a family of matching products; Factory Method is one method a subclass overrides to make one product", "feedback": "Correct. Composition and a family on one side, inheritance and one product on the other." },
    { "id": "b", "text": "Abstract Factory must be an abstract class, while Factory Method uses an interface", "feedback": "No. Abstract means the factory type hides the concrete classes. UiFactory here is an interface, and either pattern can use either kind of type." },
    { "id": "c", "text": "Only Factory Method can return an interface type instead of a concrete class", "feedback": "No. UiFactory's methods return Button and Checkbox, which are interfaces. Hiding the concrete class is the point of both." }
  ]
}
```

```lesson-check
{
  "id": "oop-47-why-match",
  "label": "Quick check",
  "question": "Why can't SettingsScreen end up with a dark button and a light checkbox?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "The compiler checks that all widgets on a screen share a theme", "feedback": "No. Nothing in the types mentions themes. A stray new LightCheckbox() compiled without complaint." },
    { "id": "b", "text": "It gets every widget from the one factory it was given, and never names a concrete class", "feedback": "Correct. One factory means one family, and no new in the client means nothing can slip around it." },
    { "id": "c", "text": "Button and Checkbox inherit their theme from UiFactory", "feedback": "No. Products don't inherit from the factory. Each concrete factory simply creates only its own family's classes." }
  ]
}
```
