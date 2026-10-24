---
title: "Command"
description: "Turn a request into an object, so it can be queued, logged and undone. How two stacks give a text editor undo and redo, what each command must remember, and Runnable as the JDK's command."
section: "Design Patterns"
order: 56
---

Every text editor has an undo key. Type "Hi", type " there", press Ctrl+Z, and " there" disappears. Press it again and "Hi" goes too. Press Ctrl+Y and it comes back. How does the editor know what to take back, and in which order?

If typing is only a method call, it can't. Once `append(" there")` returns, nothing is left of the call to reverse. The Command pattern turns each request into an object that remembers what it did and how to undo it, and the editor keeps those objects in a pile with the newest on top. It's also the design interviewers expect whenever a problem says undo, history or replay.

> [!IDEA]
> Command turns a request into an object. Once a request is something you can hold, you can store it, queue it, log it and undo it.

## A method call leaves nothing to undo

Here is a first attempt. The editor holds the text, and so that it can undo, it remembers its last action in two strings:

```java title="Bad: The editor remembers only its last action"
class Editor {
    private String text = "";
    private String lastAction = "";
    private String lastArg = "";

    void type(String s) {
        text = text + s;
        lastAction = "type";
        lastArg = s;
    }

    void deleteLast(int n) {
        lastArg = text.substring(text.length() - n);
        text = text.substring(0, text.length() - n);
        lastAction = "delete";
    }

    void undo() {
        if (lastAction.equals("type")) {
            text = text.substring(0, text.length() - lastArg.length());
        } else if (lastAction.equals("delete")) {
            text = text + lastArg;
        }
        lastAction = "";
    }
}
```

Type "Hi", then " there", and press undo twice. The first undo removes " there". The second does nothing, because typing " there" overwrote the record of typing "Hi", and the first undo cleared what was left. The design has three problems:

- **It remembers one step.** Two strings can describe one action, so only the newest edit can ever be taken back, and redo would need yet more fields.
- **Every action is split in two.** `type` does the work, while the code that reverses it sits in `undo`'s if/else. Adding paste or bold edits both methods, the growing if/else from [lesson 54](/learn/oop-java/54-strategy).
- **The request vanishes.** Once `type` returns, nothing records that it happened, so the editor can't keep a history, write a log or replay the session.

The missing piece is a record of each request that knows how to reverse itself. In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table this is "you want to queue, log or undo requests", a behavioral problem, because it is about which object does which part of the work.

## Each edit becomes an object that can undo itself

The fix gives every request an object of its own. An interface, `Command`, says what each one can do: carry itself out with `execute()`, and take itself back with `undo()`. `TypeCommand` is one kind of request: "type this text into this document". Click through the files, and notice what `TypeCommand` keeps in its fields:

```java title="Command.java"
public interface Command {
    void execute();
    void undo();
}
```

```java title="Document.java"
public class Document {
    private String text = "";

    public void append(String s) {
        text = text + s;
    }

    public String deleteLast(int n) {
        String removed = text.substring(text.length() - n);
        text = text.substring(0, text.length() - n);
        return removed;
    }

    @Override
    public String toString() {
        return text;
    }
}
```

```java title="TypeCommand.java"
public class TypeCommand implements Command {
    private final Document doc;
    private final String text;

    public TypeCommand(Document doc, String text) {
        this.doc = doc;
        this.text = text;
    }

    public void execute() {
        doc.append(text);
    }

    public void undo() {
        doc.deleteLast(text.length());
    }
}
```

```java title="Typing.java"
public class Typing {
    public static void main(String[] args) {
        Document doc = new Document();
        Command hi = new TypeCommand(doc, "Hi");
        Command there = new TypeCommand(doc, " there");
        System.out.println("Two commands built: [" + doc + "]");

        hi.execute();
        there.execute();
        System.out.println("Both executed: [" + doc + "]");

        there.undo();
        System.out.println("One undone: [" + doc + "]");
    }
}
```

```text title="Output"
Two commands built: []
Both executed: [Hi there]
One undone: [Hi]
```

Building the two commands changed nothing: the document stayed empty until `execute` ran. A command is a request written down, ready to be carried out whenever someone decides to. It also holds everything it needs, the document and the text, so `there.undo()` knows exactly which characters to remove without asking anyone.

The pattern has names for these parts. Each class behind the interface is a **concrete command**, here `TypeCommand`. The object that does the real work is the **receiver**, here `Document`: the command holds an arrow to it and calls its methods. `Document` has no idea undo exists; all of that knowledge lives in the commands.

## Two stacks give you undo and redo

Now the editor has to keep its commands in order. The right container is a stack: a pile where you add and remove only at the top, so the last thing in is the first thing out. That is exactly undo's order, newest edit first. Java's usual stack is an `ArrayDeque`, used through the `Deque` interface (a deque, short for double-ended queue, can be used from either end): `push` puts an element on top, and `pop` takes the top one off. The old `Stack` class still works, but its own documentation recommends `Deque` instead.

`Editor` keeps two stacks. `undoStack` holds the edits you can take back, and `redoStack` holds the ones you just took back, in case you want them again. Click through the tabs; only `Editor` and `Notepad` are new:

```java title="Editor.java"
import java.util.ArrayDeque;
import java.util.Deque;

public class Editor {
    private final Deque<Command> undoStack = new ArrayDeque<>();
    private final Deque<Command> redoStack = new ArrayDeque<>();

    public void perform(Command command) {
        command.execute();
        undoStack.push(command);
        redoStack.clear();
    }

    public void undo() {
        if (undoStack.isEmpty()) return;
        Command command = undoStack.pop();
        command.undo();
        redoStack.push(command);
    }

    public void redo() {
        if (redoStack.isEmpty()) return;
        Command command = redoStack.pop();
        command.execute();
        undoStack.push(command);
    }
}
```

```java title="Notepad.java"
public class Notepad {
    public static void main(String[] args) {
        Document doc = new Document();
        Editor editor = new Editor();

        editor.perform(new TypeCommand(doc, "Hi"));
        editor.perform(new TypeCommand(doc, " there"));
        editor.perform(new TypeCommand(doc, " Bo"));
        System.out.println(doc);

        editor.undo();
        editor.undo();
        System.out.println("Undo twice: " + doc);

        editor.redo();
        System.out.println("Redo once: " + doc);
    }
}
```

```java title="Command.java"
public interface Command {
    void execute();
    void undo();
}
```

```java title="Document.java"
public class Document {
    private String text = "";

    public void append(String s) {
        text = text + s;
    }

    public String deleteLast(int n) {
        String removed = text.substring(text.length() - n);
        text = text.substring(0, text.length() - n);
        return removed;
    }

    @Override
    public String toString() {
        return text;
    }
}
```

```java title="TypeCommand.java"
public class TypeCommand implements Command {
    private final Document doc;
    private final String text;

    public TypeCommand(Document doc, String text) {
        this.doc = doc;
        this.text = text;
    }

    public void execute() {
        doc.append(text);
    }

    public void undo() {
        doc.deleteLast(text.length());
    }
}
```

```text title="Output"
Hi there Bo
Undo twice: Hi
Redo once: Hi there
```

Each method in `Editor` does three things:

- **`perform`** executes the command, pushes it onto `undoStack`, and clears `redoStack`.
- **`undo`** pops the newest command, calls its `undo`, and pushes it onto `redoStack`.
- **`redo`** pops from `redoStack`, executes that command again, and pushes it back onto `undoStack`.

`Editor` is the **invoker**: the object that triggers commands without knowing what they do. It never mentions typing or text, and its empty-stack checks mean Ctrl+Z on a fresh document does nothing instead of throwing. Step through a shorter run and watch the commands move between the stacks:

```heap-view
{
  "title": "Two commands moving between the undo and redo stacks",
  "intro": "Each ArrayDeque is drawn top first, the order it prints in.",
  "code": [
    "Document doc = new Document();",
    "Editor editor = new Editor();",
    "editor.perform(new TypeCommand(doc, \"Hi\"));",
    "editor.perform(new TypeCommand(doc, \" there\"));",
    "editor.undo();",
    "System.out.println(doc);",
    "editor.redo();",
    "System.out.println(doc);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "An empty document, and an editor holding two empty stacks: undoStack for edits to take back, redoStack for edits to put back.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": [] },
        { "id": "r", "class": "ArrayDeque", "items": [] }
      ]
    },
    {
      "line": 3,
      "caption": "perform executes the command, which appends through its doc arrow, then pushes it onto undoStack. No variable in main holds it.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": [] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } }
      ]
    },
    {
      "line": 4,
      "caption": "The second command lands on top. The stack now records both edits, newest first, which is the order undo needs.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi there\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c2", "@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": [] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ]
    },
    {
      "line": 5,
      "caption": "undo pops the top command and calls its undo, which deletes its six characters. For a moment only a local variable holds it.",
      "stack": [
        { "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } },
        { "frame": "undo()", "vars": { "this": "@ed", "command": "@c2" } }
      ],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": [] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ]
    },
    {
      "line": 5,
      "caption": "The undone command is pushed onto redoStack instead of being thrown away, so it can be carried out again.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": ["@c2"] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ]
    },
    {
      "line": 6,
      "caption": "The document is back to Hi, and the edit that was taken back waits on redoStack.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": ["@c2"] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ],
      "out": ["Hi"]
    },
    {
      "line": 7,
      "caption": "redo pops it, calls execute again and pushes it back onto undoStack. The same object did the same edit twice.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi there\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c2", "@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": [] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ]
    },
    {
      "line": 8,
      "caption": "Undo then redo leaves the text exactly as it was, with both commands back on undoStack.",
      "stack": [{ "frame": "main", "vars": { "doc": "@doc", "editor": "@ed" } }],
      "heap": [
        { "id": "doc", "class": "Document", "fields": { "text": "\"Hi there\"" } },
        { "id": "ed", "class": "Editor", "fields": { "undoStack": "@u", "redoStack": "@r" } },
        { "id": "u", "class": "ArrayDeque", "items": ["@c2", "@c1"] },
        { "id": "r", "class": "ArrayDeque", "items": [] },
        { "id": "c1", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\"Hi\"" } },
        { "id": "c2", "class": "TypeCommand", "fields": { "doc": "@doc", "text": "\" there\"" } }
      ],
      "out": ["Hi there"]
    }
  ]
}
```

Since `main` never kept a variable for either command, the stacks are what keep them alive. When `perform` clears `redoStack`, the commands on it lose their last arrow, and the garbage collector may reclaim them. The same two stacks take back a move in the Tic-Tac-Toe case study ([lesson 64](/learn/oop-java/64-lld-tic-tac-toe)).

## A new kind of edit is one new class

Now add deleting. Typing knows from the start what it will add, but "delete the last three characters" can't know which three until it runs. So `DeleteCommand` saves them in `execute`, and its `undo` puts back exactly what was saved. Only the first two tabs are new:

```java title="DeleteCommand.java"
public class DeleteCommand implements Command {
    private final Document doc;
    private final int count;
    private String removed;

    public DeleteCommand(Document doc, int count) {
        this.doc = doc;
        this.count = count;
    }

    public void execute() {
        removed = doc.deleteLast(count);
    }

    public void undo() {
        doc.append(removed);
    }
}
```

```java title="Notepad.java"
public class Notepad {
    public static void main(String[] args) {
        Document doc = new Document();
        Editor editor = new Editor();

        editor.perform(new TypeCommand(doc, "Hi Bo"));
        editor.perform(new DeleteCommand(doc, 3));
        editor.perform(new TypeCommand(doc, " Max"));
        System.out.println(doc);

        editor.undo();
        System.out.println(doc);
        editor.undo();
        System.out.println(doc);
    }
}
```

```java title="Editor.java"
import java.util.ArrayDeque;
import java.util.Deque;

public class Editor {
    private final Deque<Command> undoStack = new ArrayDeque<>();
    private final Deque<Command> redoStack = new ArrayDeque<>();

    public void perform(Command command) {
        command.execute();
        undoStack.push(command);
        redoStack.clear();
    }

    public void undo() {
        if (undoStack.isEmpty()) return;
        Command command = undoStack.pop();
        command.undo();
        redoStack.push(command);
    }

    public void redo() {
        if (redoStack.isEmpty()) return;
        Command command = redoStack.pop();
        command.execute();
        undoStack.push(command);
    }
}
```

```java title="Command.java"
public interface Command {
    void execute();
    void undo();
}
```

```java title="Document.java"
public class Document {
    private String text = "";

    public void append(String s) {
        text = text + s;
    }

    public String deleteLast(int n) {
        String removed = text.substring(text.length() - n);
        text = text.substring(0, text.length() - n);
        return removed;
    }

    @Override
    public String toString() {
        return text;
    }
}
```

```java title="TypeCommand.java"
public class TypeCommand implements Command {
    private final Document doc;
    private final String text;

    public TypeCommand(Document doc, String text) {
        this.doc = doc;
        this.text = text;
    }

    public void execute() {
        doc.append(text);
    }

    public void undo() {
        doc.deleteLast(text.length());
    }
}
```

```text title="Output"
Hi Max
Hi
Hi Bo
```

The first undo removed " Max". The second put back " Bo", the three characters the delete had saved when it ran. That is the rule for every command: record what undo will need at the moment you execute, because that is the only moment you can see what is about to change.

Step through the roles, and watch what adding the delete touched:

```class-diagram
{
  "title": "The roles in Command, and what a new edit touches",
  "types": [
    { "name": "Notepad", "at": [0, 0], "members": ["+ static main(String[] args) : void"] },
    { "name": "Editor", "at": [1, 0], "members": ["- undoStack : Deque<Command>", "- redoStack : Deque<Command>", "+ perform(Command c) : void", "+ undo() : void", "+ redo() : void"] },
    { "name": "Command", "kind": "interface", "at": [2, 0], "members": ["+ execute() : void", "+ undo() : void"] },
    { "name": "TypeCommand", "at": [2, 1], "members": ["- doc : Document", "- text : String", "+ execute() : void", "+ undo() : void"] },
    { "name": "DeleteCommand", "at": [3, 1], "members": ["- doc : Document", "- count : int", "- removed : String", "+ execute() : void", "+ undo() : void"] },
    { "name": "Document", "at": [2, 2], "members": ["- text : String", "+ append(String s) : void", "+ deleteLast(int n) : String"] }
  ],
  "relations": [
    { "from": "Notepad", "to": "Editor", "type": "dependency", "label": "hands commands to" },
    { "from": "Editor", "to": "Command", "type": "association", "label": "two stacks", "ends": ["1", "*"] },
    { "from": "TypeCommand", "to": "Command", "type": "implements" },
    { "from": "DeleteCommand", "to": "Command", "type": "implements" },
    { "from": "TypeCommand", "to": "Document", "type": "association", "label": "doc" },
    { "from": "DeleteCommand", "to": "Document", "type": "association", "label": "doc" }
  ],
  "steps": [
    {
      "show": ["Editor", "Command"],
      "caption": "The invoker, Editor, keeps commands on its stacks and calls execute and undo. Its only arrow ends at the interface."
    },
    {
      "show": ["Editor", "Command", "TypeCommand", "Document"],
      "focus": ["TypeCommand", "Document"],
      "caption": "TypeCommand is a concrete command. Its doc arrow leads to the receiver, which only knows how to append and delete."
    },
    {
      "show": ["Editor", "Command", "TypeCommand", "DeleteCommand", "Document"],
      "focus": ["DeleteCommand", "DeleteCommand->Command", "DeleteCommand->Document"],
      "caption": "Deleting arrives as one new class, with a removed field filled in by execute. No arrow into Editor changed."
    },
    {
      "show": ["Notepad", "Editor", "Command", "TypeCommand", "DeleteCommand", "Document"],
      "focus": ["Notepad", "Notepad->Editor"],
      "caption": "The client, Notepad, is the only code that names concrete commands. Editor never learns which ones exist."
    }
  ]
}
```

`Editor`, `TypeCommand` and `Document` weren't opened, so deleting was an addition, the Open/Closed Principle from [lesson 40](/learn/oop-java/40-open-closed). The last role is the **client**, here `Notepad`: the code that builds each command with its receiver and hands it to the invoker. In a real editor, the client is the code that turns a key press or a menu click into the right command.

## Runnable is the JDK's command

You have used a command already. `Runnable`, from [lesson 33](/learn/oop-java/33-lambdas-and-functional-interfaces), has one method, `run()`, and a `Runnable` is a piece of work turned into an object. Here, jobs are made in one place and run later by a loop that has no idea what they do:

```java title="Jobs.java"
import java.util.ArrayDeque;
import java.util.Queue;

public class Jobs {
    public static void main(String[] args) {
        Queue<Runnable> jobs = new ArrayDeque<>();
        jobs.add(() -> System.out.println("Email receipt for order 17"));
        jobs.add(() -> System.out.println("Ship order 18"));
        System.out.println(jobs.size() + " jobs waiting");

        while (!jobs.isEmpty()) {
            Runnable job = jobs.poll();
            job.run();
        }
    }
}
```

```text title="Output"
2 jobs waiting
Email receipt for order 17
Ship order 18
```

A queue is first in, first out, the opposite of a stack, so the jobs ran in the order they were added. `new Thread(job)` and an `ExecutorService`, the JDK's thread pool, work the same way: they accept any `Runnable` and run it later, on another thread, without knowing what it does.

`Runnable` has no undo, so it suits work you never take back. For undo you need an interface like `Command`, with two abstract methods, and then each command has to be a class: a lambda supplies exactly one method, so it can't fill in both.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "A new edit after an undo",
  "code": [
    "Document doc = new Document();",
    "Editor editor = new Editor();",
    "editor.perform(new TypeCommand(doc, \"Hi\"));",
    "editor.perform(new TypeCommand(doc, \" there\"));",
    "editor.undo();",
    "editor.perform(new TypeCommand(doc, \" you\"));",
    "editor.redo();",
    "System.out.println(doc);"
  ],
  "options": ["Hi you there", "Hi you", "Hi there you"],
  "answer": 1,
  "output": ["Hi you"],
  "why": "perform clears redoStack. The \" there\" command was recorded when the text was Hi, and replaying it now would build a text the user never had, so redo finds nothing to do."
}
```

```predict-output
{
  "title": "One delete command, performed twice",
  "code": [
    "Document doc = new Document();",
    "Editor editor = new Editor();",
    "editor.perform(new TypeCommand(doc, \"Max\"));",
    "Command del = new DeleteCommand(doc, 1);",
    "editor.perform(del);",
    "editor.perform(del);",
    "editor.undo();",
    "editor.undo();",
    "System.out.println(doc);"
  ],
  "options": ["Max", "Maa", "M"],
  "answer": 1,
  "output": ["Maa"],
  "why": "The top two slots in undoStack point at one object, and its removed field keeps only the last deletion, \"a\". So each undo puts back \"a\". Build a fresh command for every request."
}
```

```predict-output
{
  "title": "A command written as a lambda",
  "code": [
    "Command shout = () -> System.out.println(\"HI\");",
    "shout.execute();"
  ],
  "options": ["HI", "Compile error", "An exception when undo is called"],
  "answer": 1,
  "error": "Command is not a functional interface",
  "why": "A lambda supplies one method body, and Command has two abstract methods, execute and undo, so the compiler can't tell which one the lambda is. A command with undo has to be a class."
}
```

```predict-output
{
  "title": "Undo on an empty stack, without the check",
  "code": [
    "Deque<Command> undoStack = new ArrayDeque<>();",
    "System.out.println(undoStack.poll());",
    "undoStack.pop().undo();"
  ],
  "options": ["null, then nothing happens", "null, then NoSuchElementException", "NullPointerException on line 2"],
  "answer": 1,
  "output": ["null"],
  "error": "java.util.NoSuchElementException",
  "why": "poll returns null when the deque is empty, but pop throws. That is why Editor checks isEmpty first: Ctrl+Z on a fresh document must do nothing, not crash."
}
```

## In the interview

### "How would you implement undo and redo?"

I'd use the Command pattern. Each user action is an object implementing `Command`, with `execute()` and `undo()`, and it stores what it needs to reverse itself: a type command knows its text, and a delete command saves the characters it removed when it ran. The editor keeps two stacks. `perform` executes a command, pushes it onto the undo stack and clears the redo stack. Undo pops the top command, calls `undo()` and pushes it onto redo; redo pops it, executes it again and pushes it back. A new kind of action is one new class.

**Next they ask:** "Why does a new action clear the redo stack?" The commands on it were recorded against a version of the document that no longer exists. Replaying them after a different edit would build a text the user never had.

**And then:** "What if an action is hard to reverse?" The command saves a snapshot of what it is about to change, and `undo` restores it. That snapshot is the Memento pattern ([lesson 60](/learn/oop-java/60-other-patterns)), and because it costs memory on every step, editors cap the history.

### "How is Command different from Strategy?"

Both put behaviour in an object behind an interface, but they answer different questions. A strategy is how something is done: `Checkout` holds one `Pricing` and calls it on every total, and the strategies are interchangeable. A command is one particular request, what to do and to which receiver, created in one place and run in another, and often kept afterwards for undo or a log. An object holds one strategy at a time, while an editor keeps a whole history of commands.

**Next they ask:** "Where is Command in the JDK?" `Runnable`: a `Thread` or an `ExecutorService` runs whatever `Runnable` you hand it without knowing what it does. Swing, Java's desktop UI library, has another in `Action`: a menu item and a toolbar button can share one, so both do the same thing.

> [!INTERVIEW]
> In design rounds, Command is the answer whenever the requirements say undo, history, replay or a queue of operations. Name the two stacks, and say out loud that a new action clears redo.

## Key takeaways

- Command turns a request into an object that holds its receiver and its details, so the request can be stored, queued, logged and undone.
- Undo and redo come from two stacks: perform pushes onto undo and clears redo, undo moves the top command to redo, and redo moves it back.
- A command records what undo will need at the moment it executes, because only then can it see what is about to change.
- The invoker knows only the `Command` interface, so a new kind of action is one new class.
- `Runnable` is the JDK's command without undo; a command with `execute` and `undo` has two abstract methods, so it can't be a lambda.
- Each request needs its own command object, because a stateful command reused twice remembers only its last run.

## Test your knowledge

```lesson-check
{
  "id": "oop-56-undo-order",
  "label": "Quick check",
  "question": "undoStack holds three commands: c3 on top, then c2, then c1. The user presses undo once. What happens?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "c1.undo() runs, because it was performed first", "feedback": "No. A stack gives back the newest element first, and undo must take back the latest edit." },
    { "id": "b", "text": "c3.undo() runs, and c3 moves onto redoStack", "feedback": "Correct. pop takes the top command, and keeping it on redoStack lets redo execute it again." },
    { "id": "c", "text": "c3.undo() runs, and c3 is discarded", "feedback": "No. Discarding it would make redo impossible. Only a new perform clears the redo stack." }
  ]
}
```

```lesson-check
{
  "id": "oop-56-capture",
  "label": "Quick check",
  "question": "Why does DeleteCommand save the removed text in execute rather than in its constructor?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "A constructor isn't allowed to call methods on another object", "feedback": "No. A constructor can call any method. The problem is when the call would happen." },
    { "id": "b", "text": "So that the removed field can be final", "feedback": "No. It is the other way round: removed is set in execute, so it can't be final." },
    { "id": "c", "text": "Until it runs, it can't know which characters will be at the end", "feedback": "Correct. A command may be built before other edits land, and undo must restore exactly what this execute removed." }
  ]
}
```

```lesson-check
{
  "id": "oop-56-which-pattern",
  "label": "Quick check",
  "question": "Which requirement calls most clearly for Command?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Players can take back their last ten moves", "feedback": "Correct. Each move becomes an object with undo, kept on a stack." },
    { "id": "b", "text": "The shipping cost depends on the method the customer picks", "feedback": "No. Choosing one interchangeable rule from outside is Strategy." },
    { "id": "c", "text": "Three screens refresh whenever a stock price changes", "feedback": "No. Telling a list of subscribers about a change is Observer." }
  ]
}
```
