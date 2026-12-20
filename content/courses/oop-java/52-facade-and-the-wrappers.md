---
title: "Facade, and the four wrappers compared"
description: "Give a tangle of classes one simple front door. How a facade takes the order of calls off every caller, then Adapter, Decorator, Proxy and Facade side by side, the way interviewers ask."
section: "Design Patterns"
order: 52
---

A home theater app controls five devices: the lights, a pull-down screen, a projector, an amplifier and a streaming player. Classes that work together on one job like this are called a subsystem. Starting a movie takes eight calls to them, in an order that matters, because the projector accepts an input only once it is switched on. The Movie button on the remote needs those eight calls. So do the voice assistant and the Friday-night timer.

Every caller has to know all five classes and the right order, and when a device changes, every caller changes with it. The Facade pattern puts the sequence in one class, so each caller makes one call. Facade is also the fourth pattern here that wraps other objects, after Adapter, Decorator and Proxy, so the end of the page sets all four side by side, the way interviewers ask about them.

> [!IDEA]
> A facade gives a messy subsystem one simple front door: callers ask it for what they want, and it makes the many calls, in the right order, for them.

## Starting a movie takes eight calls in the right order

Here is the app without a facade. The tabs open on `MovieNight.java`, the caller. Each device is a small class in its own tab, and `Projector.java` holds the one rule about order:

```java title="MovieNight.java"
public class MovieNight {
    public static void main(String[] args) {
        Lights lights = new Lights();
        Screen screen = new Screen();
        Projector projector = new Projector();
        Amplifier amp = new Amplifier();
        Player player = new Player();

        lights.dim(10);
        screen.down();
        projector.on();
        projector.input("player");
        amp.on();
        amp.volume(5);
        player.on();
        player.play("Inception");
    }
}
```

```java title="Lights.java"
public class Lights {
    public void dim(int percent) {
        System.out.println("lights: dimmed to " + percent + "%");
    }

    public void on() {
        System.out.println("lights: on");
    }
}
```

```java title="Screen.java"
public class Screen {
    public void down() {
        System.out.println("screen: down");
    }

    public void up() {
        System.out.println("screen: up");
    }
}
```

```java title="Projector.java"
public class Projector {
    private boolean powered;

    public void on() {
        powered = true;
        System.out.println("projector: on");
    }

    // The projector accepts an input only once it is switched on.
    public void input(String source) {
        if (!powered) {
            throw new IllegalStateException("projector is off");
        }
        System.out.println("projector: input " + source);
    }

    public void off() {
        powered = false;
        System.out.println("projector: off");
    }
}
```

```java title="Amplifier.java"
public class Amplifier {
    public void on() {
        System.out.println("amp: on");
    }

    public void volume(int level) {
        System.out.println("amp: volume " + level);
    }

    public void off() {
        System.out.println("amp: off");
    }
}
```

```java title="Player.java"
public class Player {
    public void on() {
        System.out.println("player: on");
    }

    public void play(String movie) {
        System.out.println("player: playing " + movie);
    }

    public void off() {
        System.out.println("player: off");
    }
}
```

```text title="Output"
lights: dimmed to 10%
screen: down
projector: on
projector: input player
amp: on
amp: volume 5
player: on
player: playing Inception
```

It works, but look at what `main` has to know: five classes, eight of their thirteen public methods, and the order to call them in. Nothing in the code writes that order down. It lives in this method, and in the head of whoever wrote it.

Months later, someone else writes the Friday-night timer. They copy the steps, but pick the input before switching the projector on:

```predict-output
{
  "title": "The timer swaps two lines",
  "code": [
    "Lights lights = new Lights();",
    "Screen screen = new Screen();",
    "Projector projector = new Projector();",
    "",
    "lights.dim(10);",
    "screen.down();",
    "projector.input(\"player\");",
    "projector.on();"
  ],
  "options": [
    "All four calls print; the order doesn't matter",
    "Two lines print, then IllegalStateException",
    "Compile error: input() is called before on()"
  ],
  "answer": 1,
  "output": ["lights: dimmed to 10%", "screen: down"],
  "error": "IllegalStateException: projector is off",
  "why": "Each call is legal on its own, so the compiler has nothing to object to. The rule is about order, and it only shows when the code runs, on Friday night."
}
```

That one bug points at three costs of letting every caller drive the devices:

- **The sequence is copied into every caller.** The button, the voice assistant and the timer each hold the eight lines, plus the five more that end a movie.
- **Every caller depends on five classes.** That is high coupling ([lesson 38](/learn/oop-java/38-coupling-and-cohesion)): a change to any device can reach every caller.
- **A change ripples.** If a new projector also needs `wideMode()` after its input is set, every copy has to be found and edited, and a missed one fails only when it runs.

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table, this is "callers want one simple front door to a tangle of classes": a structural problem, because the answer is about how objects are put together.

## A facade makes the calls for you

Put the sequence in one class, and give callers a method named after what they want, not after the devices. Look at `watchMovie` in the first tab, then at how short `main` has become:

```java title="HomeTheaterFacade.java"
public class HomeTheaterFacade {
    private final Lights lights;
    private final Screen screen;
    private final Projector projector;
    private final Amplifier amp;
    private final Player player;

    public HomeTheaterFacade(Lights lights, Screen screen, Projector projector,
                             Amplifier amp, Player player) {
        this.lights = lights;
        this.screen = screen;
        this.projector = projector;
        this.amp = amp;
        this.player = player;
    }

    public void watchMovie(String movie) {
        lights.dim(10);
        screen.down();
        projector.on();
        projector.input("player");    // only works once the projector is on
        amp.on();
        amp.volume(5);
        player.on();
        player.play(movie);
    }
}
```

```java title="MovieNight.java"
public class MovieNight {
    public static void main(String[] args) {
        Amplifier amp = new Amplifier();
        HomeTheaterFacade theater = new HomeTheaterFacade(
                new Lights(), new Screen(), new Projector(), amp, new Player());

        theater.watchMovie("Inception");    // the Movie button

        amp.volume(8);                      // a viewer turns it up
    }
}
```

```java title="Lights.java"
public class Lights {
    public void dim(int percent) {
        System.out.println("lights: dimmed to " + percent + "%");
    }

    public void on() {
        System.out.println("lights: on");
    }
}
```

```java title="Screen.java"
public class Screen {
    public void down() {
        System.out.println("screen: down");
    }

    public void up() {
        System.out.println("screen: up");
    }
}
```

```java title="Projector.java"
public class Projector {
    private boolean powered;

    public void on() {
        powered = true;
        System.out.println("projector: on");
    }

    // The projector accepts an input only once it is switched on.
    public void input(String source) {
        if (!powered) {
            throw new IllegalStateException("projector is off");
        }
        System.out.println("projector: input " + source);
    }

    public void off() {
        powered = false;
        System.out.println("projector: off");
    }
}
```

```java title="Amplifier.java"
public class Amplifier {
    public void on() {
        System.out.println("amp: on");
    }

    public void volume(int level) {
        System.out.println("amp: volume " + level);
    }

    public void off() {
        System.out.println("amp: off");
    }
}
```

```java title="Player.java"
public class Player {
    public void on() {
        System.out.println("player: on");
    }

    public void play(String movie) {
        System.out.println("player: playing " + movie);
    }

    public void off() {
        System.out.println("player: off");
    }
}
```

```text title="Output"
lights: dimmed to 10%
screen: down
projector: on
projector: input player
amp: on
amp: volume 5
player: on
player: playing Inception
amp: volume 8
```

`HomeTheaterFacade` holds the five devices in fields, handed to it through its constructor as in [lesson 43](/learn/oop-java/43-dependency-inversion), and `watchMovie` makes the eight calls in the order that works. A class like this is called a facade, after the front of a building: passers-by see one simple face, and the rooms behind it stay as they are. Not one device class changed.

The button, the voice assistant and the timer now each make one call, `theater.watchMovie(...)`. The order is written once, so it is tested once, and the wide-mode change is one new line in `watchMovie`. An `endMovie()` would hold the shut-down calls the same way: a facade usually has a few methods, one for each thing callers want done.

## Callers see one class instead of five

Step through the design as a class diagram. Watch which boxes `MovieNight` has arrows to, and how many of the thirteen device methods it still needs to know:

```class-diagram
{
  "title": "Callers talk to one class; the facade talks to five",
  "types": [
    { "name": "MovieNight", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "HomeTheaterFacade", "at": [0, 1], "members": ["+ watchMovie(String movie) : void"] },
    { "name": "Amplifier", "at": [1, 1], "members": ["+ on() : void", "+ volume(int level) : void", "+ off() : void"] },
    { "name": "Lights", "at": [0, 2], "members": ["+ dim(int percent) : void", "+ on() : void"] },
    { "name": "Screen", "at": [1, 2], "members": ["+ down() : void", "+ up() : void"] },
    { "name": "Projector", "at": [2, 2], "members": ["- powered : boolean", "+ on() : void", "+ input(String source) : void", "+ off() : void"] },
    { "name": "Player", "at": [3, 2], "members": ["+ on() : void", "+ play(String movie) : void", "+ off() : void"] }
  ],
  "relations": [
    { "from": "MovieNight", "to": "HomeTheaterFacade", "type": "dependency", "label": "uses" },
    { "from": "MovieNight", "to": "Amplifier", "type": "dependency", "label": "volume(8)" },
    { "from": "HomeTheaterFacade", "to": "Amplifier", "type": "association" },
    { "from": "HomeTheaterFacade", "to": "Lights", "type": "association" },
    { "from": "HomeTheaterFacade", "to": "Screen", "type": "association" },
    { "from": "HomeTheaterFacade", "to": "Projector", "type": "association" },
    { "from": "HomeTheaterFacade", "to": "Player", "type": "association" }
  ],
  "steps": [
    {
      "show": ["Amplifier", "Lights", "Screen", "Projector", "Player"],
      "caption": "The subsystem: five classes, thirteen public methods. Nothing here says which ones start a movie, or in what order."
    },
    {
      "show": ["HomeTheaterFacade", "Amplifier", "Lights", "Screen", "Projector", "Player"],
      "focus": ["HomeTheaterFacade", "HomeTheaterFacade->Amplifier", "HomeTheaterFacade->Lights", "HomeTheaterFacade->Screen", "HomeTheaterFacade->Projector", "HomeTheaterFacade->Player"],
      "caption": "The facade holds all five devices, and watchMovie() calls them in the order that works. The order now lives in one method."
    },
    {
      "show": ["MovieNight", "HomeTheaterFacade", "Amplifier", "Lights", "Screen", "Projector", "Player"],
      "focus": ["MovieNight", "MovieNight->HomeTheaterFacade"],
      "caption": "To start a movie, MovieNight needs one class and one method. It no longer knows the order, or that Screen and Projector exist."
    },
    {
      "focus": ["MovieNight->Amplifier"],
      "caption": "The devices are still public, so the louder volume goes straight to the Amplifier. A facade is a shortcut, not a wall."
    }
  ]
}
```

The arrow straight to the Amplifier is there by design. A facade serves the common case, and the full subsystem stays public for the rare one.

> [!NOTE]
> To force every caller through the front door, put the facade and the devices in one package, let the facade create the devices, and make only the facade `public`. Code outside the package then can't name a device at all ([lesson 10](/learn/oop-java/10-access-modifiers)).

A facade's methods should mostly call other objects. If `watchMovie` starts choosing the volume by genre, checking the viewer's subscription and logging what they watched, the facade has become a god class: one class that knows and does too much, the kind [lesson 39](/learn/oop-java/39-single-responsibility) splits apart. Each rule belongs in the class that owns its data, and a facade that grows a method for every kind of caller should become several smaller facades.

## Java's file API hides lesson 50's chain behind one call

You have used facades already. In [lesson 50](/learn/oop-java/50-decorator), reading a text file took three objects nested by hand: a decorator around an adapter around a file stream. `java.nio.file.Files` puts that work behind one static method. Compare the two ways, and look at what the last line prints:

```java title="ReadMenu.java"
import java.io.*;
import java.nio.file.*;
import java.util.List;

public class ReadMenu {
    public static void main(String[] args) throws IOException {
        Path path = Files.createTempFile("menu", ".txt");
        Files.writeString(path, "Espresso 200\nMilk 50\n");

        // Lesson 50's way: build the chain of wrappers yourself.
        try (BufferedReader in = new BufferedReader(
                new InputStreamReader(new FileInputStream(path.toFile())))) {
            System.out.println("chain:  " + in.readLine() + ", " + in.readLine());
        }

        // The facade: one call opens, decodes, reads every line and closes.
        List<String> lines = Files.readAllLines(path);
        System.out.println("facade: " + String.join(", ", lines));

        try (BufferedReader in = Files.newBufferedReader(path)) {
            System.out.println("inside: " + in.getClass().getName());
        }
        Files.delete(path);
    }
}
```

```text title="Output"
chain:  Espresso 200, Milk 50
facade: Espresso 200, Milk 50
inside: java.io.BufferedReader
```

One call to `Files.readAllLines` did the work of the whole chain and its `try`. The last line shows the wrappers are still there: `Files.newBufferedReader` hands back a `BufferedReader`, the same decorator you built by hand. A facade doesn't replace the subsystem's objects; it builds and drives them so callers don't have to.

Frameworks do the same: one call to Spring's `JdbcTemplate.query` gets a database connection, runs the query, walks the results and closes everything.

## The four wrappers, side by side

Adapter ([lesson 49](/learn/oop-java/49-adapter)), Decorator ([lesson 50](/learn/oop-java/50-decorator)), Proxy ([lesson 51](/learn/oop-java/51-proxy)) and Facade all put one object in front of others, so every call reaches the front object first. Their class diagrams look alike, and interviewers ask you to tell them apart. Read each class's header and fields below, and ask two things: how many objects does it wrap, and is it the same type as what it wraps?

```java
class StripeAdapter implements PaymentProcessor {   // Adapter, from lesson 49
    private final StripeClient stripe;              // one object, another type
}

class Milk implements Coffee {                      // Decorator, from lesson 50
    private final Coffee inner;                     // one object, the same type
}

class ImageProxy implements Image {                 // Proxy, from lesson 51
    private HighResImage real;                      // one object, also an Image,
}                                                   // made only when first needed

class HomeTheaterFacade {                           // Facade, from this page
    private final Lights lights;                    // many objects, and it is
    private final Screen screen;                    // none of their types
    // ... three more devices
}
```

The table gives the rest. Interviewers care most about its third row: what each wrapper is for.

| | Adapter | Decorator | Proxy | Facade |
| --- | --- | --- | --- | --- |
| Wraps | one object | one object | one object | a subsystem of many |
| Offers | a different interface, the one the client expects | the same interface | the same interface | a new, simpler interface |
| Its job | translate each call so the object fits | add behaviour around each call | control access: create late, check rights, log | make common jobs one call |
| Can stand in for what it wraps | no | yes | yes | no |
| Several stacked | rarely | often, by design | sometimes | no |
| The inner object comes from | the client | the client | often the proxy itself | the client, or the facade builds it |
| In the JDK | `InputStreamReader`, `Arrays.asList` | `BufferedReader`, `BufferedInputStream` | `java.lang.reflect.Proxy` | `Files.readAllLines` |

To name a wrapper you meet in code, ask in this order:

1. Does it wrap several objects so they are easy to use together? It's a **facade**.
2. Does it wrap one object and offer a different interface? It's an **adapter**.
3. Same interface, and it adds work before or after each call it passes on? It's a **decorator**.
4. Same interface, and it decides whether, when or how the call reaches the real object? It's a **proxy**.

Two pairs cause most of the mix-ups. **Decorator and Proxy** have the same structure, the trap [lesson 44](/learn/oop-java/44-thinking-in-patterns) pointed at: each is the interface and holds one. The difference is intent. A decorator always passes the call on and adds something, and callers stack several on purpose. A proxy may not pass it on at all: it creates the real object late, turns a caller away, or answers from a cache, and the caller usually doesn't know it is there.

**Adapter and Facade** both offer an interface the wrapped code doesn't have. An adapter converts to an interface that already exists, the one the client was written against, and without it the code doesn't compile. A facade invents a new, simpler interface for convenience, and callers can still go around it, as the volume call did.

> [!INTERVIEW]
> Lead with intent, then structure: "Decorator adds behaviour and Proxy controls access, and their class diagrams are the same." Interviewers ask about this pair because the picture alone can't answer it.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A device fails halfway through watchMovie()",
  "code": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        HomeTheaterFacade theater = new HomeTheaterFacade(new Lights(),",
    "                new Screen(), new BrokenProjector(), new Amplifier(), new Player());",
    "        theater.watchMovie(\"Up\");",
    "    }",
    "}",
    "",
    "class BrokenProjector extends Projector {",
    "    @Override",
    "    public void on() {",
    "        throw new IllegalStateException(\"lamp is broken\");",
    "    }",
    "}"
  ],
  "options": [
    "Only IllegalStateException: the call fails as a whole",
    "Two lines print, then IllegalStateException",
    "Nothing: the facade catches what its devices throw"
  ],
  "answer": 1,
  "output": ["lights: dimmed to 10%", "screen: down"],
  "error": "IllegalStateException: lamp is broken",
  "why": "A facade is an ordinary method making calls in order. The first two ran before the projector failed, so the room is left dim with the screen down. Undoing them is the facade's job, if you need that."
}
```

```predict-output
{
  "title": "Passing the facade where a device is expected",
  "code": [
    "static void warmUp(Projector projector) {",
    "    projector.on();",
    "}",
    "",
    "public static void main(String[] args) {",
    "    HomeTheaterFacade theater = new HomeTheaterFacade(new Lights(),",
    "            new Screen(), new Projector(), new Amplifier(), new Player());",
    "    warmUp(theater);",
    "}"
  ],
  "options": ["Compile error", "projector: on", "ClassCastException at run time"],
  "answer": 0,
  "error": "error: incompatible types: HomeTheaterFacade cannot be converted to Projector",
  "why": "A facade holds the devices but is none of them; it offers an interface of its own. Only a decorator or a proxy, which share the wrapped object's type, can stand in for it."
}
```

```predict-output
{
  "title": "Is the wrapper the type it wraps?",
  "code": [
    "import java.io.*;",
    "",
    "InputStream bytes = new ByteArrayInputStream(new byte[0]);",
    "Object adapter = new InputStreamReader(bytes);",
    "Object decorator = new BufferedReader(new StringReader(\"Rex\"));",
    "System.out.println(adapter instanceof InputStream);",
    "System.out.println(decorator instanceof Reader);"
  ],
  "options": ["true, true", "true, false", "false, true"],
  "answer": 2,
  "output": ["false", "true"],
  "why": "InputStreamReader wraps an InputStream but is a Reader: an adapter changes the type. BufferedReader wraps a Reader and is one, so a decorator can go anywhere the object it wraps can."
}
```

## In the interview

### "Adapter vs Decorator vs Proxy vs Facade?"

All four wrap other objects; they differ in purpose and in the interface they offer. An adapter wraps one object and offers a different interface, the one the client expects, as `InputStreamReader` turns an `InputStream` into a `Reader`. A decorator keeps the wrapped object's interface and adds behaviour, and decorators stack, like `BufferedReader`. A proxy also keeps the interface but controls access: it creates the real object late, checks rights or logs calls. A facade wraps a whole subsystem and offers a new, simpler interface, like `watchMovie()` over five devices.

**Next they ask:** "Decorator and Proxy look identical. How do you tell them apart?" By intent. A decorator always passes the call on and adds something, and the client stacks them on purpose; a proxy decides whether and when the call reaches the real object, often creates that object itself, and the client usually doesn't know it is there.

### "What is the Facade pattern, and where have you seen it?"

A facade is one class that gives a subsystem a simple front door. In a home theater, `HomeTheaterFacade.watchMovie()` makes eight calls to five devices in the order they need, so callers make one call instead of copying eight. Callers depend on one class, the order is written and tested once, and the devices can change behind it. The devices stay usable for callers that need finer control. In the JDK, `Files.readAllLines` hides opening, decoding, reading and closing a file, and Spring's `JdbcTemplate` does the same for database queries.

**Next they ask:** "Isn't a facade just a god class?" Not if it only coordinates: its methods call the subsystem, and each rule stays in the class that owns it. When it starts doing the work itself or grows a method for every caller, split it into smaller facades.

## Key takeaways

- A facade is one class that gives a subsystem a simple interface: callers ask for what they want, and it makes the many calls in the right order.
- Without one, every caller copies the sequence and depends on every class in the subsystem, so one change to a device reaches all of them.
- A facade is a front door, not a wall: the subsystem's classes stay usable for callers that need more control.
- Adapter wraps one object and changes its interface, Decorator keeps the interface and adds behaviour, Proxy keeps it and controls access, and Facade puts a new, simpler interface over many objects.
- Decorator and Proxy share one structure and differ in intent, so name the intent when you compare them.

## Test your knowledge

```lesson-check
{
  "id": "oop-52-facade-problem",
  "label": "Quick check",
  "question": "Which problem is a facade the answer to?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "One library class has the wrong method names for the interface your code calls", "feedback": "No. That is Adapter: one object, converted to an interface that already exists." },
    { "id": "b", "text": "Many callers repeat the same sequence of calls across several classes, and depend on all of them", "feedback": "Correct. The facade writes the sequence once and gives callers one class to depend on." },
    { "id": "c", "text": "You need to add extras to an object at run time, in any mix", "feedback": "No. That is Decorator: one object, the same interface, behaviour stacked on top." }
  ]
}
```

```lesson-check
{
  "id": "oop-52-name-the-wrapper",
  "label": "Quick check",
  "question": "A class implements Image, holds a HighResImage, and creates it only on the first call to display(). Which pattern is it?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Decorator, because it has the same interface as what it wraps", "feedback": "No. The same interface fits both Decorator and Proxy. Deciding when the real object exists is controlling access, not adding behaviour." },
    { "id": "b", "text": "Adapter, because it wraps another class", "feedback": "No. An adapter offers a different interface from the object it wraps. This one offers the same Image interface." },
    { "id": "c", "text": "Proxy, because it decides when the real object is created and reached", "feedback": "Correct. Same interface, and the wrapper controls access to the real image, here by creating it late." }
  ]
}
```

```lesson-check
{
  "id": "oop-52-facade-vs-adapter",
  "label": "Quick check",
  "question": "Both an adapter and a facade offer an interface the wrapped code doesn't have. What is the difference?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "An adapter converts one object to an interface the client already expects; a facade defines a new, simpler interface over many objects", "feedback": "Correct. An adapter makes the code work at all; a facade makes common jobs easier." },
    { "id": "b", "text": "A facade must hide the subsystem completely, and an adapter doesn't", "feedback": "No. A facade usually leaves the subsystem public, so callers that need more control can still use it." },
    { "id": "c", "text": "An adapter keeps the wrapped object's interface, and a facade changes it", "feedback": "No. Keeping the interface is what Decorator and Proxy do. An adapter exists because the interfaces differ." }
  ]
}
```
