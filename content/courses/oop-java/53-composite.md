---
title: "Composite"
description: "Treat one object and a group of objects through the same interface, so a tree can be handled with one call. How a folder adds up its size by asking its children, and where the recursion stops."
section: "Design Patterns"
order: 53
---

A disk-usage tool shows how much space each folder takes. A folder holds files, and it can also hold other folders, which hold more files and folders, as deep as the user likes. The size of a folder is the size of everything inside it, at every level. How do you write that method when you can't know how deep the folders go?

The first design most people write treats files and folders as two unrelated classes, and then every piece of code that walks the folders has to ask which of the two it is holding. The Composite pattern removes that question. It comes up wherever data forms a tree: folders, screens built from panels and buttons, menus, org charts.

> [!IDEA]
> Composite gives a single object and a group of objects the same interface, so a group can hold other groups, and one call on the top of a tree works its way through every level.

## Two unrelated classes mean two of everything

Here is the first design. A `File` knows its size, and a `Folder` keeps its files in one list and its subfolders in another:

```java title="Bad: Files and folders are unrelated, so every caller asks which it has"
import java.util.ArrayList;
import java.util.List;

class File {
    final String name;
    final long size;

    File(String name, long size) {
        this.name = name;
        this.size = size;
    }
}

class Folder {
    final String name;
    final List<File> files = new ArrayList<>();
    final List<Folder> folders = new ArrayList<>();

    Folder(String name) {
        this.name = name;
    }

    long size() {
        long total = 0;
        for (File file : files) total += file.size;
        for (Folder folder : folders) total += folder.size();
        return total;
    }
}

class Disk {
    // The user clicked on something. Which kind is it?
    static long sizeOf(Object item) {
        if (item instanceof File file) return file.size;
        if (item instanceof Folder folder) return folder.size();
        throw new IllegalArgumentException("unknown item: " + item);
    }
}
```

It works, but look at what it costs:

- **Every operation is written twice.** `size()` loops over two lists, and so will counting files, printing the tree and searching for a name.
- **Callers have no common type.** Code that holds "something on the disk", like whatever the user clicked, can only use `Object`, so it needs an `instanceof` chain to find out what it has.
- **A new kind of item touches everything.** A zip archive that also holds files means a third list in `Folder` and a new branch in every chain. Miss one and the code still compiles; the zip reaches the `throw` at run time, the trap from [lesson 40](/learn/oop-java/40-open-closed).

In [lesson 44](/learn/oop-java/44-thinking-in-patterns)'s table, this is "you want to treat one item and a group of items alike, as in a tree": a structural problem, because the answer is about how objects are put together.

## One interface for a file and a folder

Start from what the two have in common. Both are things on the disk that have a size and can be printed, so that becomes an interface, and both classes implement it. Then a folder needs only one list, of that interface type. Switch to `Directory.java` and look at its list and its `size()`:

```java title="FileSystemNode.java"
public interface FileSystemNode {
    long size();                  // in KB
    void print(String indent);
}
```

```java title="File.java"
public class File implements FileSystemNode {
    private final String name;
    private final long size;

    public File(String name, long size) {
        this.name = name;
        this.size = size;
    }

    public long size() {
        return size;                  // a leaf answers from its own field
    }

    public void print(String indent) {
        System.out.println(indent + name + " (" + size + " KB)");
    }
}
```

```java title="Directory.java"
import java.util.ArrayList;
import java.util.List;

public class Directory implements FileSystemNode {
    private final String name;
    private final List<FileSystemNode> children = new ArrayList<>();

    public Directory(String name) {
        this.name = name;
    }

    public void add(FileSystemNode child) {
        children.add(child);
    }

    public long size() {
        long total = 0;
        for (FileSystemNode child : children) {
            total += child.size();        // a File or a Directory: it never asks
        }
        return total;
    }

    public void print(String indent) {
        System.out.println(indent + name + "/ (" + size() + " KB)");
        for (FileSystemNode child : children) {
            child.print(indent + "  ");
        }
    }
}
```

```java title="Disk.java"
public class Disk {
    public static void main(String[] args) {
        Directory root = new Directory("root");
        Directory docs = new Directory("docs");
        docs.add(new File("cv.pdf", 300));
        root.add(docs);
        root.add(new File("notes.txt", 20));

        root.print("");
        report(docs);
        report(new File("todo.txt", 4));
    }

    // Any node will do: one file, or a folder of a thousand.
    static void report(FileSystemNode node) {
        System.out.println("Size: " + node.size() + " KB");
    }
}
```

```text title="Output"
root/ (320 KB)
  docs/ (300 KB)
    cv.pdf (300 KB)
  notes.txt (20 KB)
Size: 300 KB
Size: 4 KB
```

The two classes now do the two halves of the job:

1. **`File` answers from its own fields.** It holds no other nodes, so `size()` returns its field. A node with no children is called a leaf.
2. **`Directory` is a `FileSystemNode` and holds `FileSystemNode`s.** Its `size()` asks every child for its size and adds the answers up, without asking what kind each child is. A node that holds other nodes is called a composite, and it gives the pattern its name.

Now look at `report`. It takes any `FileSystemNode`, and it printed a folder's size and a file's size with the same call. Code that uses the tree treats one file and a folder of a thousand files alike, and there is no `instanceof` anywhere. (This `File` is our own class, not `java.io.File`; nothing here imports `java.io`.)

Here is how the types depend on each other. Step through it:

```class-diagram
{
  "title": "A Directory is a FileSystemNode and holds FileSystemNodes",
  "types": [
    { "name": "Disk", "at": [0, 0], "members": ["+ static report(FileSystemNode) : void"] },
    { "name": "FileSystemNode", "kind": "interface", "at": [1, 0], "members": ["+ size() : long", "+ print(String indent) : void"] },
    { "name": "File", "at": [1, 1], "members": ["- name : String", "- size : long", "+ size() : long", "+ print(String indent) : void"] },
    { "name": "Directory", "at": [2, 1], "members": ["- name : String", "- children : List<FileSystemNode>", "+ add(FileSystemNode child) : void", "+ size() : long", "+ print(String indent) : void"] }
  ],
  "relations": [
    { "from": "Disk", "to": "FileSystemNode", "type": "dependency", "label": "uses" },
    { "from": "File", "to": "FileSystemNode", "type": "implements" },
    { "from": "Directory", "to": "FileSystemNode", "type": "implements" }
  ],
  "steps": [
    {
      "show": ["FileSystemNode", "File"],
      "caption": "Every node in the tree is a FileSystemNode, the one type that code reading the tree needs. File implements it."
    },
    {
      "show": ["FileSystemNode", "File", "Directory"],
      "focus": ["Directory"],
      "caption": "Directory implements the same interface, so it can be anyone's child. Its list holds FileSystemNode, so each child can be a File or another Directory."
    },
    {
      "show": ["Disk", "FileSystemNode", "File", "Directory"],
      "focus": ["Disk", "Disk->FileSystemNode"],
      "caption": "report() depends on the interface alone. It never names File or Directory, so a new kind of node will not touch it."
    }
  ]
}
```

There is no arrow between `File` and `Directory`. Neither class knows the other exists: `Directory` only ever talks to the interface, so it holds files and folders without knowing which is which.

The Gang of Four gave the parts names that interviewers use:

| Role | In the file system | Its job |
| --- | --- | --- |
| Component | `FileSystemNode` | the interface every node shares, and the type clients use |
| Leaf | `File` | a node with no children, which answers by itself |
| Composite | `Directory` | implements the component, holds components, and passes each call on to them |

## The tree is lists holding nodes

`main` built a small tree. Here are the same lines with one more that prints the root's size. Step through and watch the two lists fill up:

```heap-view
{
  "title": "Building a tree, one node at a time",
  "code": [
    "Directory root = new Directory(\"root\");",
    "Directory docs = new Directory(\"docs\");",
    "docs.add(new File(\"cv.pdf\", 300));",
    "root.add(docs);",
    "root.add(new File(\"notes.txt\", 20));",
    "System.out.println(root.size());"
  ],
  "steps": [
    {
      "line": 1,
      "caption": "A Directory starts with an empty list of its own. The list's type is List<FileSystemNode>.",
      "stack": [{ "frame": "main", "vars": { "root": "@root" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": [] }
      ]
    },
    {
      "line": 2,
      "caption": "A second Directory, with a second empty list. Nothing connects the two yet.",
      "stack": [{ "frame": "main", "vars": { "root": "@root", "docs": "@docs" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": [] },
        { "id": "docs", "class": "Directory", "fields": { "name": "\"docs\"", "children": "@docsList" } },
        { "id": "docsList", "class": "ArrayList", "items": [] }
      ]
    },
    {
      "line": 3,
      "caption": "The new File goes into docs's list. A File is a FileSystemNode, so the list takes it.",
      "stack": [{ "frame": "main", "vars": { "root": "@root", "docs": "@docs" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": [] },
        { "id": "docs", "class": "Directory", "fields": { "name": "\"docs\"", "children": "@docsList" } },
        { "id": "docsList", "class": "ArrayList", "items": ["@cv"] },
        { "id": "cv", "class": "File", "fields": { "name": "\"cv.pdf\"", "size": 300 } }
      ]
    },
    {
      "line": 4,
      "caption": "A Directory goes into root's list the same way. The list can't tell a folder from a file, and it doesn't need to.",
      "stack": [{ "frame": "main", "vars": { "root": "@root", "docs": "@docs" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": ["@docs"] },
        { "id": "docs", "class": "Directory", "fields": { "name": "\"docs\"", "children": "@docsList" } },
        { "id": "docsList", "class": "ArrayList", "items": ["@cv"] },
        { "id": "cv", "class": "File", "fields": { "name": "\"cv.pdf\"", "size": 300 } }
      ]
    },
    {
      "line": 5,
      "caption": "root's list holds a Directory and a File side by side. Lists holding nodes that hold lists: that nesting is the tree.",
      "stack": [{ "frame": "main", "vars": { "root": "@root", "docs": "@docs" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": ["@docs", "@notes"] },
        { "id": "docs", "class": "Directory", "fields": { "name": "\"docs\"", "children": "@docsList" } },
        { "id": "docsList", "class": "ArrayList", "items": ["@cv"] },
        { "id": "cv", "class": "File", "fields": { "name": "\"cv.pdf\"", "size": 300 } },
        { "id": "notes", "class": "File", "fields": { "name": "\"notes.txt\"", "size": 20 } }
      ]
    },
    {
      "line": 6,
      "caption": "One call on root reaches every File through the chain of lists. The next picture follows that call.",
      "stack": [{ "frame": "main", "vars": { "root": "@root", "docs": "@docs" } }],
      "heap": [
        { "id": "root", "class": "Directory", "fields": { "name": "\"root\"", "children": "@rootList" } },
        { "id": "rootList", "class": "ArrayList", "items": ["@docs", "@notes"] },
        { "id": "docs", "class": "Directory", "fields": { "name": "\"docs\"", "children": "@docsList" } },
        { "id": "docsList", "class": "ArrayList", "items": ["@cv"] },
        { "id": "cv", "class": "File", "fields": { "name": "\"cv.pdf\"", "size": 300 } },
        { "id": "notes", "class": "File", "fields": { "name": "\"notes.txt\"", "size": 20 } }
      ],
      "out": ["320"]
    }
  ]
}
```

No class says how deep the tree may go. Each `Directory` knows only its own list, and a list only holds arrows to nodes, so a folder ten levels down is built with the same `add` as one at the top.

## One call walks the whole tree

Now follow `root.size()` through that tree. Each `size()` arrow is a separate call; watch where the calls stop going deeper:

```sequence-view
{
  "title": "root.size() recurses into the tree",
  "participants": [
    { "id": "client", "label": ":Client" },
    { "id": "root", "label": "root:Directory" },
    { "id": "docs", "label": "docs:Directory" },
    { "id": "cv", "label": "cv:File" },
    { "id": "notes", "label": "notes:File" }
  ],
  "steps": [
    { "messages": [{ "from": "client", "to": "root", "label": "size()" }], "caption": "The client calls size() on the root. It holds a FileSystemNode and doesn't know, or need to know, that it is a directory." },
    { "messages": [{ "from": "root", "to": "docs", "label": "size()" }], "caption": "root has no size of its own, so it asks its first child. That child is a directory, so Directory.size() runs again, one level down." },
    { "messages": [{ "from": "docs", "to": "cv", "label": "size()" }, { "from": "cv", "to": "docs", "label": "300", "return": true }], "caption": "docs asks its only child, a file. A file answers from its own field and calls nothing, so the calls stop going deeper here." },
    { "messages": [{ "from": "docs", "to": "root", "label": "300", "return": true }], "caption": "docs has no more children, so it returns its total. The inner call is finished, and root carries on where it left off." },
    { "messages": [{ "from": "root", "to": "notes", "label": "size()" }, { "from": "notes", "to": "root", "label": "20", "return": true }], "caption": "root asks its second child, a file, which answers 20 at once. root never asked which kind either child was." },
    { "messages": [{ "from": "root", "to": "client", "label": "320", "return": true }], "caption": "root returns 300 + 20. One call on the top node visited every node below it." }
  ]
}
```

A method that ends up calling itself is called recursive. `Directory.size()` calls `child.size()`, and when the child is a directory, Java picks the object's own method at run time ([lesson 19](/learn/oop-java/19-static-and-dynamic-type)), so `Directory.size()` runs again on a smaller part of the tree. Each call gets its own stack frame with its own `total`, so docs's sum and root's sum never mix.

Recursion needs a place to stop, called the base case. Here there are two: a `File` returns its field and calls nothing, and an empty directory's loop runs zero times and returns 0. Every path down a tree ends at one or the other, so every call returns. `print` works the same way, passing two more spaces of indent to each level, which is how the output drew the tree.

## Where add() belongs: safety or transparency

`add` is declared on `Directory` only. That was a choice, and interviewers like to ask about it, because the pattern allows two answers.

- **Safe:** keep `add` on the composite. A file can never be given a child, because `file.add(...)` doesn't compile. The cost is that code which builds the tree must hold a `Directory`, as `main` did.
- **Transparent:** declare `add` in the interface, so every node looks the same to every client, even code that changes the tree. A file still can't hold children, so it has to refuse at run time.

The transparent version of our interface would look like this, with `Directory` overriding `add` and `File` keeping the default:

```java
public interface FileSystemNode {
    long size();
    void print(String indent);

    default void add(FileSystemNode child) {
        throw new UnsupportedOperationException("a file has no children");
    }
}
```

The JDK has both. In AWT, Java's original UI library, `Container` extends `Component`, and only `Container` has `add(Component)`: the safe choice. The DOM in `org.w3c.dom`, the JDK's API for an XML document as a tree of nodes, is transparent: `appendChild` is declared on every `Node`, text nodes included. Watch the second call:

```java title="Dom.java"
import javax.xml.parsers.DocumentBuilderFactory;
import org.w3c.dom.DOMException;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Text;

public class Dom {
    public static void main(String[] args) throws Exception {
        Document doc = DocumentBuilderFactory.newInstance()
                .newDocumentBuilder().newDocument();
        Element menu = doc.createElement("menu");
        Text label = doc.createTextNode("Coffee");
        menu.appendChild(label);                      // an element takes children
        System.out.println(menu.getTextContent());
        try {
            label.appendChild(doc.createElement("item"));  // compiles, then fails
        } catch (DOMException e) {
            System.out.println(e.getMessage());
        }
    }
}
```

```text title="Output"
Coffee
HIERARCHY_REQUEST_ERR: An attempt was made to insert a node where it is not permitted.
```

Both calls compile, because `Text` is a `Node`. Only running the code shows that a text node can't hold children, and it says so with a `DOMException`.

A mistake that fails to compile is cheaper than one that fails in production, so prefer the safe version unless clients really must change a tree without knowing what each node is. Either way, a new kind of node, such as a `Zip` that holds files and reports them compressed, is one new class, and `Directory`, `File` and `Disk` stay as they are.

## Trees like this are everywhere

Once you know the shape, you'll see it wherever something can contain more of itself:

| Tree | Component | Leaf | Composite |
| --- | --- | --- | --- |
| Folders on a disk | `FileSystemNode` | `File` | `Directory` |
| An AWT window | `Component` | `Button` | `Container`, such as `Panel` |
| An XML document | `Node` | `Text` | `Element` |
| A shop that sells bundles | `Item` | `Product` | `Bundle`, priced from its items |
| An arithmetic expression | `Expr` | `Num` | `Add`, `Multiply` |

Each row works like the file system. A container works out how much room it needs by asking its children, a bundle's price is the sum of its items' prices, and `(2 + 3) * 4` is a `Multiply` holding an `Add` and a `Num`, whose `evaluate()` recurses down to the numbers.

## Common mistakes

Try each one before you reveal the answer.

```predict-output
{
  "title": "Adding a child through the interface",
  "code": [
    "FileSystemNode docs = new Directory(\"docs\");",
    "docs.add(new File(\"cv.pdf\", 300));",
    "System.out.println(docs.size());"
  ],
  "options": ["300", "0", "Compile error"],
  "answer": 2,
  "error": "error: cannot find symbol",
  "why": "The compiler checks a call against the variable's declared type, and FileSystemNode has no add(). The object is a Directory, but where you build a tree, the variable must say so too."
}
```

```predict-output
{
  "title": "One file in two folders",
  "code": [
    "File logo = new File(\"logo.png\", 100);",
    "Directory site = new Directory(\"site\");",
    "Directory backup = new Directory(\"backup\");",
    "site.add(logo);",
    "backup.add(logo);",
    "",
    "Directory root = new Directory(\"root\");",
    "root.add(site);",
    "root.add(backup);",
    "System.out.println(root.size());"
  ],
  "options": ["100", "200", "Compile error"],
  "answer": 1,
  "output": ["200"],
  "why": "add() stores an arrow, not a copy, so both lists point at the one File, and size() reaches it once along each path. A tree assumes every node has one parent, and nothing here checks."
}
```

```predict-output
{
  "title": "A folder inside itself",
  "code": [
    "Directory loop = new Directory(\"loop\");",
    "loop.add(loop);",
    "System.out.println(loop.size());"
  ],
  "options": ["StackOverflowError", "0", "Compile error"],
  "answer": 0,
  "error": "StackOverflowError",
  "why": "loop's only child is loop, so size() calls size() on the same directory forever and never reaches a file. Each call adds a stack frame until the stack runs out. add() should refuse such a child."
}
```

## In the interview

### "Explain Composite with a real example."

Composite lets you treat a single object and a group of objects through one interface, so you can build trees and handle them with one call. In a file system, a `FileSystemNode` interface declares `size()`. A `File` is a leaf and returns its own size. A `Directory` is the composite: it implements the same interface, holds a `List<FileSystemNode>`, and its `size()` adds up its children's sizes. A child can be another directory, so the call recurses down the tree and stops at the files. The client calls `root.size()` and never asks which kind of node it has.

**Next they ask:** "Where do `add` and `remove` go?" Either on the component interface, so every node looks alike but a file must throw at run time, or only on the composite, so the compiler rejects `file.add(...)` but code that builds the tree needs the `Directory` type. I'd pick the second, safe option unless clients must change trees without knowing what each node is.

**And then:** "Composite vs Decorator?" Both implement the interface they hold. A decorator wraps exactly one object to add behaviour ([lesson 50](/learn/oop-java/50-decorator)), while a composite holds any number of children and combines their results.

> [!INTERVIEW]
> Whichever example you pick, say where the recursion stops: at the leaves, which answer by themselves. That one sentence shows you understand why one call can walk a tree of any depth.

## Key takeaways

- Composite gives a leaf and a group of nodes one interface, so clients treat a single object and a whole tree the same way.
- The composite implements the interface and holds children of that interface type, which is what lets groups contain groups to any depth.
- An operation on a composite calls the same operation on each child and combines the answers; the recursion stops at leaves, which answer from their own fields.
- Declaring `add()` only on the composite keeps mistakes at compile time; declaring it on the interface makes every node uniform, but leaves must throw at run time.
- The structure must really be a tree: a node with two parents is counted twice, and a node inside itself recurses until `StackOverflowError`.

## Test your knowledge

```lesson-check
{
  "id": "oop-53-two-halves",
  "label": "Quick check",
  "question": "What makes Directory a composite, rather than just a class that has a list?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "It holds a list of File objects", "feedback": "No. A list of files can't hold folders, and a Directory that isn't a node can't be anyone's child." },
    { "id": "b", "text": "It extends File and adds a list of children", "feedback": "No. A folder isn't a kind of file, and it would inherit a size field it has no use for. It shares an interface with File instead." },
    { "id": "c", "text": "It implements FileSystemNode and holds children typed as FileSystemNode", "feedback": "Correct. It is a node and holds nodes, so folders can hold folders to any depth." }
  ]
}
```

```lesson-check
{
  "id": "oop-53-base-case",
  "label": "Quick check",
  "question": "Why does root.size() finish instead of calling itself forever?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Every path down the tree ends at a File or an empty Directory, and neither makes another size() call", "feedback": "Correct. Those are the base cases, so every call eventually returns." },
    { "id": "b", "text": "Directory.size() checks instanceof File before it recurses", "feedback": "No. It never asks a child's type. Each child's own size() decides whether the calls go deeper." },
    { "id": "c", "text": "Java stops a recursive method after a fixed number of levels", "feedback": "No. Java has no such limit. A loop in the tree recurses until StackOverflowError." }
  ]
}
```

```lesson-check
{
  "id": "oop-53-transparent-add",
  "label": "Quick check",
  "question": "You declare add() on the FileSystemNode interface so every node can be given children. What happens when code calls add() on a File?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "It fails to compile", "feedback": "No. That is the safe design, with add() on Directory only. Once the interface declares add(), the call compiles." },
    { "id": "b", "text": "It compiles, and the File has to refuse at run time, usually with UnsupportedOperationException", "feedback": "Correct. Transparency makes every node look alike, at the cost of errors that only show up when the code runs." },
    { "id": "c", "text": "The child is stored, and the File's size grows", "feedback": "No. A File has no list to keep children in, so there is nothing sensible it can do but refuse." }
  ]
}
```
