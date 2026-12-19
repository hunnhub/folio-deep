---
title: "LRU Cache"
description: "A cache that evicts the least recently used entry, built from a HashMap and a doubly linked list that must always agree: O(1) get and put, generic keys and values, and thread safety."
section: "LLD Interviews"
order: 65
---

Your service asks a slow database the same questions again and again, so you keep recent answers in memory: a cache. Memory is limited, so once the cache is full, every new entry pushes an old one out, which is called evicting it. Which one? The usual answer is the entry nobody has used for the longest time, because what was used recently tends to be used again soon. That rule is LRU, least recently used, and "design an LRU cache where get and put take O(1) time" is one of the most common machine-coding questions. O(1), or constant time, means the cost stays the same however many entries the cache holds.

No single basic structure can do it. A `HashMap` finds a key in O(1) but has no idea which key was used last. A linked list keeps entries in order of use, but finding a key in it means walking the list, which takes longer the more entries there are. So the answer uses both, and that brings this case study's new pressure: two data structures that describe the same entries and must never disagree. The cache is also generic, `LRUCache<K, V>`, so it has to work for key and value types it has never seen.

The steps are the five from [lesson 61](/learn/oop-java/61-the-lld-interview): clarify, model, design the key flow, code the core, then extend it when the interviewer pushes.

> [!IDEA]
> A HashMap finds each entry's node in O(1), a doubly linked list keeps those nodes in order of use, and every method that changes one changes the other, so they always hold the same keys.

## Requirements

Ask first. Each answer below decides a line of code, which is why the question is worth the time.

| Ask | Assume | What it decides |
| --- | --- | --- |
| What are the keys and values? | Any types the caller picks | A generic `LRUCache<K, V>` |
| Does reading a key count as using it? | Yes: `get` and `put` both make a key the most recent | `get` reorders the entries, so even a read writes |
| What does a miss return? | Nothing; the caller loads the value and puts it | `get` returns `Optional<V>` |
| How fast must get and put be? | O(1) each | A map plus a linked list, never a search |
| Is the capacity fixed? | Yes, set once, at least 1 | A check in the constructor |
| Null keys or values? | Refused | A miss is never confused with a stored null |
| Several threads? | One for now | No locking yet |

In scope:

- `get(key)`: return the value and make the key the most recently used, or report a miss.
- `put(key, value)`: add the key or update its value, and make it the most recently used. When a new key arrives and the cache is full, evict the least recently used key first.

Out of scope: entries that expire after a time limit, loading values on a miss, limits in bytes instead of entries, and hit statistics. Thread safety and the library shortcut are the follow-ups at the end.

> [!INTERVIEW]
> Ask whether a read counts as a use, even though the answer is nearly always yes. It shows you have noticed that `get` must change the order, and the thread-safety follow-up turns on exactly that.

## The model

The nouns are cache, key, value, entry, capacity and order of use; the verbs are get, put, use and evict. Four pieces come out of them:

- **`Node<K, V>`** is one entry: a key, a value, and links to the entries used just before and just after it. A list whose nodes link to both neighbours is called doubly linked.
- **`RecencyList<K, V>`** keeps the nodes in order of use, most recent at the front, and makes every link change.
- **A `HashMap<K, Node<K, V>>`** finds a key's node. It is a field, not a type of our own.
- **`LRUCache<K, V>`** owns the map and the list, and its `get` and `put` keep the two in step.

Three choices in that model are the heart of the question. Say each one and its reason out loud:

1. **The map stores nodes, not values.** With only the value, `get` would still have to find the key's place in the list before moving it, and that is a search. With the node in hand, moving it is a few link changes.
2. **The list is doubly linked.** To take a node out of the middle, the node before it must be pointed past it. A `prev` link means the node knows that neighbour; a singly linked list would walk from the front to find it.
3. **Each node keeps its key.** Eviction starts at the back of the list, and removing that entry from the map takes its key. Without it, the cache would know which node to drop but not which map entry.

Why not use `java.util.LinkedList`? It is doubly linked, but it hides its nodes: you can't keep a reference to one and unlink it later, and `remove(object)` walks the list to find the element first. Writing the small list yourself is what makes O(1) possible.

The list also has two sentinels, `head` and `tail`: placeholder nodes that hold no entry and never move. Every real node then has a node on both sides, so adding and unlinking never need an "is this the first node?" branch, which is where most linked-list bugs hide.

`K` and `V` are type parameters ([lesson 36](/learn/oop-java/36-generics-and-invariance)), so the one class serves an `LRUCache<String, Integer>` and an `LRUCache<Long, Account>` alike, and the compiler checks every call with no casts. `Node` and `RecencyList` carry the same two parameters, so a node can only hold the cache's own key and value types. Step through the class diagram as it grows:

```class-diagram
{
  "title": "LRU cache: one owner for two structures",
  "types": [
    { "name": "CacheDemo", "at": [0, 0], "members": ["- cache : LRUCache<String, Integer>", "+ main(String[] args) : void"] },
    { "name": "LRUCache<K, V>", "at": [1, 0], "members": ["- capacity : int", "- map : Map<K, Node<K, V>>", "- order : RecencyList<K, V>", "+ get(K key) : Optional<V>", "+ put(K key, V value) : void", "+ size() : int"] },
    { "name": "RecencyList<K, V>", "at": [1, 1], "members": ["- head : Node<K, V>", "- tail : Node<K, V>", "~ addFirst(Node<K, V> n) : void", "~ moveToFront(Node<K, V> n) : void", "~ removeLast() : Node<K, V>", "- unlink(Node<K, V> n) : void"] },
    { "name": "Node<K, V>", "at": [2, 1], "members": ["~ key : K", "~ value : V", "~ prev : Node<K, V>", "~ next : Node<K, V>"] }
  ],
  "relations": [
    { "from": "CacheDemo", "to": "LRUCache<K, V>", "type": "association", "label": "cache" },
    { "from": "LRUCache<K, V>", "to": "RecencyList<K, V>", "type": "composition", "label": "order", "ends": ["1", "1"] },
    { "from": "LRUCache<K, V>", "to": "Node<K, V>", "type": "association", "label": "map", "ends": ["1", "*"] },
    { "from": "RecencyList<K, V>", "to": "Node<K, V>", "type": "association", "label": "links", "ends": ["1", "*"] }
  ],
  "steps": [
    {
      "show": ["LRUCache<K, V>", "Node<K, V>"],
      "focus": ["LRUCache<K, V>->Node<K, V>"],
      "caption": "Lookup first. The cache's map takes a key to its Node, which holds the key, the value and two links."
    },
    {
      "show": ["LRUCache<K, V>", "Node<K, V>", "RecencyList<K, V>"],
      "focus": ["RecencyList<K, V>", "RecencyList<K, V>->Node<K, V>"],
      "caption": "Order next. RecencyList links the same nodes from most to least recent, between two sentinel nodes that never move."
    },
    {
      "show": ["LRUCache<K, V>", "Node<K, V>", "RecencyList<K, V>"],
      "focus": ["LRUCache<K, V>->RecencyList<K, V>"],
      "caption": "LRUCache owns the list and the map, and is the only class that sees both, so only its methods keep them in agreement."
    },
    {
      "show": ["CacheDemo", "LRUCache<K, V>", "Node<K, V>", "RecencyList<K, V>"],
      "focus": ["CacheDemo", "CacheDemo->LRUCache<K, V>"],
      "caption": "The caller sees get, put and size, typed for its own keys and values. It never sees a Node."
    }
  ]
}
```

Only `LRUCache` is public. `Node` and `RecencyList` have no access modifier, which makes them package-private: only code in their own package can use them ([lesson 10](/learn/oop-java/10-access-modifiers)), and no caller can rewire a link behind the cache's back.

## The key flow

Every operation is a lookup in the map plus a move in the list. Step through a cache of capacity 3 as it fills, serves a read and evicts, and check both structures at each step: every key in the map points at a node in the list, and every node in the list is the one the map holds for its key. That rule is the cache's invariant, a fact that must be true after every public call.

```heap-view
{
  "title": "get moves a node to the front; a full put evicts from the back",
  "intro": "The HashMap is drawn as its keys, each pointing at its node. head and tail are the sentinels; follow next from head to read the order.",
  "code": [
    "LRUCache<String, Integer> cache =",
    "        new LRUCache<>(3);",
    "cache.put(\"A\", 1);",
    "cache.put(\"B\", 2);",
    "cache.put(\"C\", 3);",
    "cache.get(\"A\");",
    "cache.put(\"D\", 4);",
    "System.out.println(cache);"
  ],
  "steps": [
    {
      "line": 2,
      "caption": "An empty cache. The two sentinels point at each other, so every real node will always have a neighbour on both sides.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": {} },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@tail" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@head", "next": null } }
      ]
    },
    {
      "line": 3,
      "caption": "put A: one new node goes in after head, and the map files A under that node. One call changes both structures.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nA" } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@head", "next": "@tail" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nA", "next": null } }
      ]
    },
    {
      "line": 4,
      "caption": "put B: new keys always go in right after head, so the front of the list is the most recently used end.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA", "B": "@nB" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nB" } },
        { "id": "nB", "class": "Node", "fields": { "key": "\"B\"", "value": 2, "prev": "@head", "next": "@nA" } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@nB", "next": "@tail" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nA", "next": null } }
      ]
    },
    {
      "line": 5,
      "caption": "put C fills the cache. From head the order is C, B, A, so A, just before tail, is the least recently used.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA", "B": "@nB", "C": "@nC" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nC" } },
        { "id": "nC", "class": "Node", "fields": { "key": "\"C\"", "value": 3, "prev": "@head", "next": "@nB" } },
        { "id": "nB", "class": "Node", "fields": { "key": "\"B\"", "value": 2, "prev": "@nC", "next": "@nA" } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@nB", "next": "@tail" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nA", "next": null } }
      ]
    },
    {
      "line": 6,
      "caption": "get A: the map hands over A's node, and the list moves it to just after head. No search, but a read changed the list.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA", "B": "@nB", "C": "@nC" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nA" } },
        { "id": "nC", "class": "Node", "fields": { "key": "\"C\"", "value": 3, "prev": "@nA", "next": "@nB" } },
        { "id": "nB", "class": "Node", "fields": { "key": "\"B\"", "value": 2, "prev": "@nC", "next": "@tail" } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@head", "next": "@nC" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nB", "next": null } }
      ]
    },
    {
      "line": 7,
      "caption": "put D on a full cache: B, before tail, leaves the list and the map, and D goes in after head. Nothing reaches B now.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA", "C": "@nC", "D": "@nD" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nD" } },
        { "id": "nC", "class": "Node", "fields": { "key": "\"C\"", "value": 3, "prev": "@nA", "next": "@tail" } },
        { "id": "nB", "class": "Node", "fields": { "key": "\"B\"", "value": 2, "prev": null, "next": null } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@nD", "next": "@nC" } },
        { "id": "nD", "class": "Node", "fields": { "key": "\"D\"", "value": 4, "prev": "@head", "next": "@nA" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nC", "next": null } }
      ]
    },
    {
      "line": 8,
      "caption": "toString follows next from head to tail. The list holds D, A, C, the same three keys as the map: the invariant holds.",
      "stack": [{ "frame": "main", "vars": { "cache": "@cache" } }],
      "heap": [
        { "id": "cache", "class": "LRUCache", "fields": { "capacity": 3, "map": "@map", "order": "@order" } },
        { "id": "map", "class": "HashMap", "fields": { "A": "@nA", "C": "@nC", "D": "@nD" } },
        { "id": "order", "class": "RecencyList", "fields": { "head": "@head", "tail": "@tail" } },
        { "id": "head", "class": "Node", "fields": { "key": null, "value": null, "prev": null, "next": "@nD" } },
        { "id": "nC", "class": "Node", "fields": { "key": "\"C\"", "value": 3, "prev": "@nA", "next": "@tail" } },
        { "id": "nB", "class": "Node", "fields": { "key": "\"B\"", "value": 2, "prev": null, "next": null } },
        { "id": "nA", "class": "Node", "fields": { "key": "\"A\"", "value": 1, "prev": "@nD", "next": "@nC" } },
        { "id": "nD", "class": "Node", "fields": { "key": "\"D\"", "value": 4, "prev": "@head", "next": "@nA" } },
        { "id": "tail", "class": "Node", "fields": { "key": null, "value": null, "prev": "@nC", "next": null } }
      ],
      "out": ["[D, A, C]"]
    }
  ]
}
```

Step 5 is the one to say out loud in an interview: `get` changed the list, so in an LRU cache a read is a write. Step 6 is eviction as two changes, one per structure, and the two still agree afterwards.

The map's part of each step is a bucket lookup, which [lesson 25](/learn/oop-java/25-equals-and-hashcode) explains in full. Step through the same keys in the map's bucket array:

```hash-buckets
{
  "title": "Inside the map: one bucket per lookup",
  "intro": "The cache's map has 4 buckets. HashMap folds a key's hashCode onto itself and keeps the last two bits, a number from 0 to 3.",
  "buckets": 4,
  "steps": [
    {
      "op": "map.put(\"A\", nodeA)",
      "hash": "\"A\".hashCode() = 65 → bucket 1",
      "entries": { "1": ["A → nodeA"] },
      "probe": { "bucket": 1, "result": "added" },
      "caption": "A's hash picks bucket 1. What the map files there is A's node, not its value."
    },
    {
      "op": "map.put(\"B\", nodeB)",
      "hash": "\"B\".hashCode() = 66 → bucket 2",
      "entries": { "1": ["A → nodeA"], "2": ["B → nodeB"] },
      "probe": { "bucket": 2, "result": "added" },
      "caption": "B's hash ends differently, so B gets a bucket of its own. Few keys per bucket keeps lookups O(1)."
    },
    {
      "op": "map.put(\"C\", nodeC)",
      "hash": "\"C\".hashCode() = 67 → bucket 3",
      "entries": { "1": ["A → nodeA"], "2": ["B → nodeB"], "3": ["C → nodeC"] },
      "probe": { "bucket": 3, "result": "added" },
      "caption": "Three keys in four buckets. The map was sized for the cache's capacity, so it never has to grow."
    },
    {
      "op": "map.get(\"A\")",
      "hash": "\"A\".hashCode() = 65 → bucket 1",
      "entries": { "1": ["A → nodeA"], "2": ["B → nodeB"], "3": ["C → nodeC"] },
      "probe": { "bucket": 1, "compare": ["A → nodeA"], "result": "found" },
      "caption": "One bucket, one equals call, and get has A's node: exactly what the list needs to move A to the front."
    },
    {
      "op": "map.remove(\"B\")",
      "hash": "\"B\".hashCode() = 66 → bucket 2",
      "entries": { "1": ["A → nodeA"], "3": ["C → nodeC"] },
      "caption": "Eviction: the cache takes B's key from the list's last node and removes it here too, so both structures drop B."
    },
    {
      "op": "map.put(\"D\", nodeD)",
      "hash": "\"D\".hashCode() = 68 → bucket 0",
      "entries": { "0": ["D → nodeD"], "1": ["A → nodeA"], "3": ["C → nodeC"] },
      "probe": { "bucket": 0, "result": "added" },
      "caption": "D takes the room B left. The map is back to three keys, the same three as the list."
    },
    {
      "op": "map.get(\"E\")",
      "hash": "\"E\".hashCode() = 69 → bucket 1",
      "entries": { "0": ["D → nodeD"], "1": ["A → nodeA"], "3": ["C → nodeC"] },
      "probe": { "bucket": 1, "compare": ["A → nodeA"], "result": "missing" },
      "caption": "E shares A's bucket. equals says E is not A, so it's a miss: the hash picks the bucket, equals decides."
    }
  ]
}
```

So `get` is O(1) because the hash picks one bucket and `equals` runs only against the few keys in it. That puts a duty on `K`: its `equals` and `hashCode` must agree, and neither may change while the key is in the cache. The last card in Common mistakes shows what happens when one does.

## The code

Here is the whole solution, one file per type, smallest first. `RecencyList` makes every link change, `LRUCache` keeps the map and the list in step, and `CacheDemo` runs a scripted session and prints the order after each call, most recent first. Spend the most time in `LRUCache.java`:

```java title="Node.java"
// One entry: its key and value, and its neighbours in order of use.
class Node<K, V> {
    final K key; // kept so eviction can find the map entry too
    V value;
    Node<K, V> prev;
    Node<K, V> next;

    Node(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
```

```java title="RecencyList.java"
import java.util.StringJoiner;

// Most recently used just after head, least recently used just before tail.
class RecencyList<K, V> {
    private final Node<K, V> head = new Node<>(null, null); // sentinel
    private final Node<K, V> tail = new Node<>(null, null); // sentinel

    RecencyList() {
        head.next = tail;
        tail.prev = head;
    }

    void addFirst(Node<K, V> node) {
        node.prev = head;
        node.next = head.next;
        head.next.prev = node;
        head.next = node;
    }

    void moveToFront(Node<K, V> node) {
        unlink(node);
        addFirst(node);
    }

    Node<K, V> removeLast() {
        Node<K, V> last = tail.prev;
        if (last == head) {
            throw new IllegalStateException("the list is empty");
        }
        unlink(last);
        return last;
    }

    private void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
        node.prev = null; // a stale node now fails fast instead of
        node.next = null; // quietly relinking the list
    }

    @Override
    public String toString() {
        StringJoiner keys = new StringJoiner(", ", "[", "]");
        for (Node<K, V> n = head.next; n != tail; n = n.next) {
            keys.add(String.valueOf(n.key));
        }
        return keys.toString();
    }
}
```

```java title="LRUCache.java"
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

public class LRUCache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> map;
    private final RecencyList<K, V> order = new RecencyList<>();

    public LRUCache(int capacity) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.map = HashMap.newHashMap(capacity); // sized once, never grows
    }

    public Optional<V> get(K key) {
        Node<K, V> node = map.get(key);
        if (node == null) {
            return Optional.empty();
        }
        order.moveToFront(node); // a read is a use
        return Optional.of(node.value);
    }

    public void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        Node<K, V> node = map.get(key);
        if (node != null) { // a known key: new value, same node
            node.value = value;
            order.moveToFront(node);
            return;
        }
        if (map.size() == capacity) { // full: make room first
            Node<K, V> lru = order.removeLast();
            map.remove(lru.key);
        }
        node = new Node<>(key, value);
        order.addFirst(node);
        map.put(key, node);
    }

    public int size() {
        return map.size();
    }

    @Override
    public String toString() {
        return order.toString(); // most recent first
    }
}
```

```java title="CacheDemo.java"
public class CacheDemo {
    private final LRUCache<String, Integer> cache = new LRUCache<>(3);

    private void put(String key, int value) {
        cache.put(key, value);
        show("put " + key + "=" + value);
    }

    private void get(String key) {
        String found = cache.get(key).map(String::valueOf).orElse("miss");
        show("get " + key + " -> " + found);
    }

    private void show(String op) {
        System.out.printf("%-14s%s%n", op, cache);
    }

    public static void main(String[] args) {
        CacheDemo demo = new CacheDemo();
        demo.put("A", 1);
        demo.put("B", 2);
        demo.put("C", 3);
        demo.get("A");
        demo.put("D", 4);
        demo.get("B");
        demo.put("A", 10);
        demo.put("E", 5);
        demo.get("A");
    }
}
```

```text title="Output"
put A=1       [A]
put B=2       [B, A]
put C=3       [C, B, A]
get A -> 1    [A, C, B]
put D=4       [D, A, C]
get B -> miss [D, A, C]
put A=10      [A, D, C]
put E=5       [E, A, D]
get A -> 10   [A, E, D]
```

Trace a few lines back to the code:

- **get A**: A moved from the back to the front, so B became the least recently used.
- **put D**: the cache was full, so `put` took B off the back of the list and removed `lru.key` from the map before adding D. That `lru.key` is why every node keeps its key.
- **get B**: B is gone from both structures, so it's a miss, and a miss leaves the order alone.
- **put A=10**: A was already cached, so `put` stored the new value in A's node and moved it to the front, and nothing was evicted. The "known key?" check comes before the "full?" check on purpose. In the other order, `put` would have evicted C to make room that A didn't need.

Three smaller choices are worth a sentence each. `get` returns `Optional<V>`, as `park` did in the [Parking Lot](/learn/oop-java/62-lld-parking-lot): a miss is a normal answer, and the caller can't reach a value without deciding what a miss means. `put` refuses null keys and values before it changes anything, which also keeps `Optional.of` in `get` safe, since it throws on null. And `HashMap.newHashMap(capacity)`, added in Java 19, sizes the table for `capacity` entries up front; the cache never holds more, so the map never resizes, and for capacity 3 that means the 4 buckets you stepped through.

> [!NOTE]
> `unlink` clears the node's links. A node that has left the list but is still reached by mistake then fails fast with a NullPointerException instead of quietly relinking the list. The Bad block in Common mistakes shows how that can happen.

## Why the design holds up

Each choice answers a pressure the requirements named; nothing is there for its own sake.

| Pressure | Answer | Idea |
| --- | --- | --- |
| Two structures must always agree | Only `LRUCache` holds both, and every method that changes which keys are cached changes both | One owner per invariant ([lesson 11](/learn/oop-java/11-encapsulation-and-invariants)) |
| Link code is easy to get wrong | `RecencyList` keeps all of it in a few short methods, and the sentinels remove every special case | Single responsibility ([lesson 39](/learn/oop-java/39-single-responsibility)) |
| Any key and value types | `LRUCache<K, V>`, with `Node` and the list sharing its parameters | Generics |
| Callers must not touch the insides | `Node` and `RecencyList` are package-private | Encapsulation |

And the trade-offs you accepted, worth saying before the interviewer asks:

- **Capacity counts entries, not bytes.** A tiny string and a large image each take one slot. A cache that limits memory needs a weight for each entry, usually from a function passed to the constructor.
- **Each entry costs more than a plain map entry.** On top of the map's own entry, every key has a node with two links. That memory buys O(1) reordering.
- **The order is exact.** Every read moves a node, and that write on every read is what makes threads hard.
- **It is not thread-safe.** For one thread that is fine. The first follow-up changes it.

## What the interviewer asks next

### "Make it thread-safe."

The tempting answer is to lock `put` and leave `get` alone, since `get` only reads. But `get` moves a node, so two threads calling `get` at once both rewrite the list. Step through two threads reading different keys from a cache whose list is A, B, C:

```thread-timeline
{
  "title": "Two reads at once lose a node",
  "intro": "Each get unlinks its node, then addFirst links it in after head. The prev writes are left out; the next links alone show the damage.",
  "threads": ["Thread 1: get(B)", "Thread 2: get(C)"],
  "shared": "list from head",
  "steps": [
    { "thread": 0, "action": "unlink(B)", "shared": "A, C", "caption": "Thread 1 reads B, so B leaves its place on its way to the front. A get writes to the list." },
    { "thread": 1, "action": "unlink(C)", "shared": "A", "caption": "Thread 2 reads C at the same time and unlinks it too. Nothing is lost yet." },
    { "thread": 0, "action": "B.next = head.next", "note": "A", "caption": "Thread 1 starts addFirst(B): B will point at the current first node, A." },
    { "thread": 1, "action": "C.next = head.next", "note": "A as well", "mark": "bad", "caption": "Thread 1 hasn't moved head yet, so thread 2 also links its node to A." },
    { "thread": 0, "action": "head.next = B", "shared": "B, A", "caption": "Thread 1 finishes its links. The list reads B, A." },
    { "thread": 1, "action": "head.next = C", "note": "overwrites B", "shared": "C, A", "mark": "bad", "caption": "Thread 2 overwrites head's link. Nothing on the way from head points at B any more." },
    { "thread": 0, "action": "return Optional.of(node.value)", "note": "B: in map, not in list", "mark": "bad", "caption": "Thread 1 returns B's value as if all went well. The map and the list no longer agree." }
  ]
}
```

Nothing threw, but the cache is now wrong without knowing it: the map still holds B, yet following the list from head never reaches it. Every later call works from those broken links, and nothing in the cache can notice.

The fix that suits most caches is one lock around each whole public method, so a lookup and its list change happen as one step:

```java
public synchronized Optional<V> get(K key) { /* body unchanged */ }

public synchronized void put(K key, V value) { /* body unchanged */ }

public synchronized int size() { /* body unchanged */ }

@Override
public synchronized String toString() { /* body unchanged */ }
```

`synchronized` makes a thread wait while another thread is inside any synchronized method of the same cache. `toString` needs it too, since it walks the list. Here are the alternatives an interviewer may raise, and what each one costs:

- **A read-write lock** lets many readers in together and writers one at a time. It doesn't help here: `get` is a writer, so every call would need the write lock anyway.
- **A `ConcurrentHashMap`** makes the map safe for many threads, but the list is still shared, and the invariant spans both structures: one thread can find a node in the map while another is halfway through evicting it. You still need a lock around each map-and-list change, and then the concurrent map adds little.
- **Shards** split the cache into, say, 16 small LRU caches, each with its own lock, and pick one by the key's hash. Threads that use different shards never wait for each other. The price is that each shard evicts its own least recent key, which isn't always the least recent key overall.

In production you'd use a library. Caffeine, a widely used Java cache, keeps entries in a `ConcurrentHashMap` and records reads in buffers that it applies to the eviction order in batches, so a read rarely waits for a lock.

### "Why not just use LinkedHashMap?"

Because it is this design, already built: a `HashMap` whose entries also form a doubly linked list. Pass `true` as its third constructor argument and `get` moves an entry to the end of that list; override `removeEldestEntry` and `put` evicts the entry at the front:

```java title="LinkedLru.java"
import java.util.LinkedHashMap;
import java.util.Map;

public class LinkedLru {
    public static void main(String[] args) {
        Map<String, Integer> cache = new LruMap<>(3);
        cache.put("A", 1);
        cache.put("B", 2);
        cache.put("C", 3);
        cache.get("A");
        cache.put("D", 4);
        System.out.println(cache.keySet()); // least recent first
    }
}

class LruMap<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LruMap(int capacity) {
        super(16, 0.75f, true); // true: keep entries in order of access
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity; // called after every put
    }
}
```

```text title="Output"
[C, A, D]
```

It made the same choices as `LRUCache` in the heap view: B was evicted, and A survived because it had been read. Only the printed order runs the other way, least recent first.

Interviewers usually rule it out, because the question is there to watch you build two structures and keep them consistent, and extending `LinkedHashMap` skips exactly that. Mention it anyway, in a sentence: "In production I'd use `LinkedHashMap` with access order, or a cache library; here is what it does inside." Then build it by hand, which shows you both know the library and understand it. It isn't thread-safe either: with access order on, `get` changes a `LinkedHashMap` too, as the first card below shows.

## Common mistakes

All three come from losing track of the two structures: a read that changes one, an eviction that changes only one, and a key that makes them disagree.

```predict-output
{
  "title": "A read that changes the map",
  "code": [
    "Map<String, Integer> cache =",
    "        new LinkedHashMap<>(16, 0.75f, true);",
    "cache.put(\"A\", 1);",
    "cache.put(\"B\", 2);",
    "for (String key : cache.keySet()) {",
    "    System.out.println(key + \"=\" + cache.get(key));",
    "}"
  ],
  "options": ["A=1, then B=2", "A=1, then ConcurrentModificationException", "B=2, then A=1"],
  "answer": 1,
  "output": ["A=1"],
  "error": "java.util.ConcurrentModificationException",
  "why": "The true turns on access order, so get(\"A\") moved A to the end: a change to the map's structure. The iterator notices on its next step. In an LRU, reads write."
}
```

The next mistake is easy to make under time pressure: eviction that updates only one of the two structures.

```java title="Bad: Eviction forgets the map"
if (map.size() == capacity) {
    order.removeLast();
}
```

The evicted node leaves the list, but its key stays in the map. The map now holds one key more than the capacity, so `map.size() == capacity` is never true again and the cache stops evicting at all. And a later `get` of the evicted key finds its old node and tries to move it, and `unlink` throws a NullPointerException, because that node's links were cleared. The fix is one line, and it needs the key the node carries:

```java title="Good: Eviction changes both structures"
if (map.size() == capacity) {
    Node<K, V> lru = order.removeLast();
    map.remove(lru.key); // the node carries its key for this line
}
```

The last mistake is in the caller's key, not in the cache: a key that changes after it goes in.

```predict-output
{
  "title": "A key that changes after it's cached",
  "code": [
    "LRUCache<List<String>, Integer> cache =",
    "        new LRUCache<>(2);",
    "List<String> key = new ArrayList<>(List.of(\"A\"));",
    "cache.put(key, 1);",
    "key.add(\"B\");",
    "System.out.println(cache.get(key));",
    "System.out.println(cache.size());"
  ],
  "options": ["Optional[1], then 1", "Optional.empty, then 1", "Optional.empty, then 0"],
  "answer": 1,
  "output": ["Optional.empty", "1"],
  "why": "The map filed the node under the hash of [A]. After add, the same list hashes differently, so get misses, yet the entry still counts. Eviction will miss it too, leaving the map and list disagreeing."
}
```

## Key takeaways

- An LRU cache pairs a HashMap from key to node, for O(1) lookup, with a doubly linked list of the same nodes, for O(1) reordering and eviction.
- The map stores nodes, the list links both ways, and each node keeps its key: each choice either removes a search or gives eviction what it needs.
- Name the invariant, that the map and the list hold exactly the same keys, and make every method that adds or removes a key change both structures.
- In an LRU cache a read is a write, so thread safety needs one lock around `get` as well as `put`; a `ConcurrentHashMap` or a read-write lock alone doesn't fix it.
- Keys need `equals` and `hashCode` that agree and never change while the key is cached.
- Mention `LinkedHashMap` with access order as the production shortcut, then build the structure by hand, since building it is what the question tests.

## Test your knowledge

```lesson-check
{
  "id": "oop-65-map-holds-nodes",
  "label": "Quick check",
  "question": "Why does the cache's HashMap map each key to its Node rather than to its value?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "So the map uses less memory", "feedback": "No. A node costs more memory than a bare value; the node is there for speed." },
    { "id": "b", "text": "So get can move the entry to the front without searching the list", "feedback": "Correct. The node is the entry's place in the list, so moving it is a few link changes." },
    { "id": "c", "text": "Because a HashMap can't hold generic values", "feedback": "No. A HashMap<K, V> holds any value type. The node is there so the list can be reordered in O(1)." }
  ]
}
```

```lesson-check
{
  "id": "oop-65-node-keeps-key",
  "label": "Quick check",
  "question": "Why does every Node store its key, when the map already has it?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "Eviction starts from the list's last node, and removing its map entry needs that key", "feedback": "Correct. The list says which node to drop; only the key it carries says which map entry to remove." },
    { "id": "b", "text": "So toString can print the keys in order", "feedback": "No. Printing is a bonus. Without the key, eviction couldn't remove the map entry, and the two structures would drift apart." },
    { "id": "c", "text": "Java requires a linked-list node to hold its key", "feedback": "No. Java has no such rule. The design needs the key so eviction can clean up the map." }
  ]
}
```

```lesson-check
{
  "id": "oop-65-concurrent-map",
  "label": "Quick check",
  "question": "A teammate swaps the HashMap for a ConcurrentHashMap and calls the cache thread-safe. What is wrong?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "Nothing: a ConcurrentHashMap makes the class that holds it thread-safe", "feedback": "No. It protects its own buckets only, not the list beside it or the rule that the two agree." },
    { "id": "b", "text": "Only put still needs a lock, since get only reads", "feedback": "No. get moves a node to the front, so two gets at once can corrupt the list." },
    { "id": "c", "text": "The list is still unprotected, and get rewrites it, so the two structures can drift apart", "feedback": "Correct. The invariant spans the map and the list, so one lock must cover both, in get as well as put." }
  ]
}
```
