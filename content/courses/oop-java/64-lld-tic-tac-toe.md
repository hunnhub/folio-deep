---
title: "Tic-Tac-Toe"
description: "Design Tic-Tac-Toe the way an LLD round expects: an N×N board, people and bots behind one strategy, a win check that never scans the grid, then more players and undo."
section: "LLD Interviews"
order: 64
---

"Design Tic-Tac-Toe" sounds like a warm-up, and that is the trap. A 3×3 grid and a method that checks its eight lines works for the game you played at school. Then the interviewer asks for a 5×5 board, a computer opponent, a third player and an undo button, and that design has nowhere to put any of them.

What's really being tested is a game loop whose rules can grow: who moves next, how a move is chosen, and how a winner is found. This case study runs the process from [lesson 61](/learn/oop-java/61-the-lld-interview) on it: requirements, model, key flow, code, then the follow-ups.

> [!IDEA]
> The game loop only asks, checks and places: how a player picks a move hides behind a strategy, and per-line counters let the board spot a win without scanning the grid.

## Requirements

Before you draw anything, ask the questions whose answers change the design. The middle column is what you'd assume if the interviewer says "your call", and the last one is why the question was worth asking.

| Ask | Assume | Why it matters |
| --- | --- | --- |
| How big is the board? | N×N, chosen when the game starts | rules out hard-coding the eight lines of a 3×3 grid |
| What counts as a win? | a full row, column or diagonal of one mark | "four in a row on a 10×10" needs a different check |
| Who plays? | two players, each a person or the computer | players must be interchangeable |
| What if a move is illegal? | a taken or off-board cell is refused, and the same player tries again | the board has to protect itself |
| Undo? More players? | not yet | they are the likely follow-ups, so leave room for them |

**In scope:** a board of any size, taking turns, human and bot players, refusing bad moves, and spotting a win or a draw. **Out of scope:** graphics, networking, saving games, timers, and a bot that never loses. Saying the out-of-scope list out loud matters as much as the in-scope one, because it shows you know where the edges are and it keeps a 45-minute round from turning into a UI project.

> [!INTERVIEW]
> The questions are graded too. Asking "what counts as a win?" before you code tells the interviewer you already suspect the 3×3 shortcut won't survive the follow-ups.

## The model

Now pull the nouns and verbs out of the requirements. A noun that holds state or rules becomes a class, and a verb becomes a method on the class that owns the data it changes.

| From the requirements | Becomes | Because |
| --- | --- | --- |
| game, take turns | `Game` | it runs the loop and knows whose turn it is |
| board, cell, place a mark | `Board` | it owns the grid, so it is the only code that changes it |
| player, mark | `Player`, a record | a name, a mark and a way to choose, none of which change mid-game |
| move | `Move`, a record | a row, a column and a mark: a value with no behaviour |
| a person or the computer chooses | `MoveStrategy`, `HumanStrategy`, `BotStrategy` | it's the part that varies, so it goes behind an interface |
| check for a win | `LineCounts` | counters per player, explained below |

Two nouns don't become classes. A cell is one `char` in a 2D array, and a mark is a `char` too. Neither has rules of its own, so a `Cell` class would add an object per square and nothing to protect. `Move` and `Player` never change once built, which is exactly what records ([lesson 29](/learn/oop-java/29-records)) are for: you get the constructor, the accessors and `equals` without writing them.

Step through the design as it grows, and notice which arrows end at an interface:

```class-diagram
{
  "title": "Tic-Tac-Toe: who owns what, and what varies",
  "types": [
    { "name": "Player", "kind": "record", "at": [0, 0], "members": ["+ name() : String", "+ mark() : char", "+ strategy() : MoveStrategy", "+ nextMove(board) : Move"] },
    { "name": "Game", "at": [1, 0], "members": ["- board : Board", "- players : List<Player>", "- turn : int", "+ play() : void"] },
    { "name": "Move", "kind": "record", "at": [2, 0], "members": ["+ row() : int", "+ col() : int", "+ mark() : char"] },
    { "name": "MoveStrategy", "kind": "interface", "at": [0, 1], "members": ["+ nextMove(board, mark) : Move"] },
    { "name": "Board", "at": [1, 1], "members": ["- cells : char[][]", "- counts : Map<Character, LineCounts>", "+ isFree(r, c) : boolean", "+ isFull() : boolean", "+ place(move) : boolean", "+ completesLine(r, c, mark) : boolean", "+ blocksLine(r, c, mark) : boolean"] },
    { "name": "LineCounts", "at": [2, 1], "members": ["- rows : int[]", "- cols : int[]", "- diagonal : int", "- antiDiagonal : int", "+ add(r, c, delta) : void", "+ hasLine(r, c, count) : boolean"] },
    { "name": "HumanStrategy", "at": [0, 2], "members": ["- input : Scanner", "+ nextMove(board, mark) : Move"] },
    { "name": "BotStrategy", "at": [1, 2], "members": ["+ nextMove(board, mark) : Move"] }
  ],
  "relations": [
    { "from": "Game", "to": "Player", "type": "aggregation", "label": "players", "ends": ["1", "*"] },
    { "from": "Game", "to": "Board", "type": "composition", "label": "board" },
    { "from": "Board", "to": "Move", "type": "dependency", "label": "places" },
    { "from": "Player", "to": "MoveStrategy", "type": "association", "label": "strategy" },
    { "from": "MoveStrategy", "to": "Board", "type": "dependency", "label": "reads" },
    { "from": "HumanStrategy", "to": "MoveStrategy", "type": "implements" },
    { "from": "BotStrategy", "to": "MoveStrategy", "type": "implements" },
    { "from": "Board", "to": "LineCounts", "type": "composition", "label": "one per mark", "ends": ["1", "*"] }
  ],
  "steps": [
    {
      "show": ["Player", "Game", "Move", "Board"],
      "caption": "The nouns become classes. Game owns its board and gathers the players handed to it. A Move is a plain value, so it's a record."
    },
    {
      "show": ["Player", "Game", "Move", "Board", "MoveStrategy", "HumanStrategy", "BotStrategy"],
      "focus": ["MoveStrategy", "Player->MoveStrategy", "HumanStrategy", "BotStrategy"],
      "caption": "Choosing a move is what varies, so it sits behind MoveStrategy: one class for a person, one for a bot."
    },
    {
      "show": ["Player", "Game", "Move", "Board", "MoveStrategy", "HumanStrategy", "BotStrategy", "LineCounts"],
      "focus": ["LineCounts", "Board->LineCounts"],
      "caption": "Board keeps one LineCounts per mark, so checking for a win reads a few counters instead of scanning the grid."
    }
  ]
}
```

The diagram shows two kinds of has-a from [lesson 34](/learn/oop-java/34-association-aggregation-composition). `Game` builds its `Board` in its constructor and nobody else holds it, so that's composition: the board lives and dies with the game. The players are made outside and handed in, so the same two can start a fresh game; that's aggregation.

**Finding a winner without scanning.** The obvious check looks at every row, column and diagonal after each move, about N² cells for an N×N board. Better: a new line can only pass through the cell just played, so check that cell's row, column and diagonals, about 4N cells. Best, and what interviewers hope to hear: keep counts as you go. Each player gets a `LineCounts` holding how many of its marks sit in each row, each column and the two diagonals. A cell is on the main diagonal when its row equals its column, and on the anti-diagonal (top right to bottom left) when row + column is N - 1. Placing a mark adds one to at most four counters, and the player has won when one of them reaches N. That is a fixed amount of work per move, whatever the board size.

Why one `LineCounts` per player rather than one shared? A row holding two X's and an O isn't three of anything. You may also meet a popular shortcut: one shared counter per line, +1 for X and -1 for O, with a win at +N or -N. It saves memory, but it only works for exactly two players, which happens to be the first follow-up.

## The key flow

The heart of the program is the game loop. Each pass through it is one turn:

1. Ask the current player for a move.
2. If the cell isn't free, say so and ask the same player again.
3. Place the mark. The board updates the counters and reports whether this move completed a line.
4. If it did, that player wins. If not, and the board is full, it's a draw. The win comes first, because the last empty cell can also complete a line.
5. Otherwise, pass the turn to the next player in the list.

Here is one turn from the game you'll run below: the bot's winning move. Step through it and watch how little each object knows about the others:

```sequence-view
{
  "title": "One turn: the bot finds its winning cell",
  "participants": [
    { "id": "game", "label": ":Game" },
    { "id": "player", "label": "bot:Player" },
    { "id": "strategy", "label": ":BotStrategy" },
    { "id": "board", "label": ":Board" },
    { "id": "counts", "label": "o:LineCounts" }
  ],
  "steps": [
    {
      "messages": [{ "from": "game", "to": "player", "label": "nextMove(board)" }],
      "caption": "Game asks the player whose turn it is for a move. It can't tell whether a person or a program will answer."
    },
    {
      "messages": [{ "from": "player", "to": "strategy", "label": "nextMove(board, 'O')" }],
      "caption": "Player hands the question to its strategy, adding its own mark. That one hop is the Strategy pattern."
    },
    {
      "messages": [
        { "from": "strategy", "to": "board", "label": "completesLine(2, 0, 'O')" },
        { "from": "board", "to": "counts", "label": "hasLine(2, 0, 2)" },
        { "from": "counts", "to": "board", "label": "true", "return": true },
        { "from": "board", "to": "strategy", "label": "true", "return": true }
      ],
      "caption": "The bot tries its win rule on each free cell in turn. At 2,0, O's counters say a line through it is one mark short."
    },
    {
      "messages": [
        { "from": "strategy", "to": "player", "label": "O at 2,0", "return": true },
        { "from": "player", "to": "game", "label": "O at 2,0", "return": true }
      ],
      "caption": "A rule matched, so the bot answers with that cell. Game gets a Move back and never learns how it was chosen."
    },
    {
      "messages": [
        { "from": "game", "to": "board", "label": "isFree(2, 0)" },
        { "from": "board", "to": "game", "label": "true", "return": true }
      ],
      "caption": "Game checks every move before using it. The same check sent Asha back when she picked a taken cell."
    },
    {
      "messages": [
        { "from": "game", "to": "board", "label": "place(move)" },
        { "from": "board", "to": "counts", "label": "add(2, 0, 1)" }
      ],
      "caption": "Placing the mark bumps O's counters for row 2, column 0 and the anti-diagonal. No other cell is read."
    },
    {
      "messages": [
        { "from": "board", "to": "counts", "label": "hasLine(2, 0, 3)" },
        { "from": "counts", "to": "board", "label": "true", "return": true },
        { "from": "board", "to": "game", "label": "true", "return": true }
      ],
      "caption": "A new line must run through the cell just played, so a few comparisons settle it: the anti-diagonal now holds three O's."
    },
    {
      "messages": [{ "from": "game", "to": "game", "label": "print board, Bot wins" }],
      "caption": "place returned true, so the loop ends. Had it been false, Game would check isFull, then pass the turn on."
    }
  ]
}
```

So each object keeps to its own job. `Game` runs turns, the strategy only asks the board questions, and the one call that changes the board, `place`, always comes from `Game`.

## The code

Here is the whole solution, one file per type. `TicTacToe` scripts a short game: Asha plays X, the bot plays O, and Asha once picks a cell that's already taken. Click through the tabs, starting with the scenario:

```java title="TicTacToe.java"
import java.util.List;
import java.util.Scanner;

public class TicTacToe {
    public static void main(String[] args) {
        // A real game reads the keyboard: new Scanner(System.in)
        Scanner keys = new Scanner("0 0   1 1   0 1   2 2");
        Player asha = new Player("Asha", 'X', new HumanStrategy(keys));
        Player bot = new Player("Bot", 'O', new BotStrategy());
        new Game(3, List.of(asha, bot)).play();
    }
}
```

```java title="Game.java"
import java.util.List;

public class Game {
    private final Board board;
    private final List<Player> players;
    private int turn;

    public Game(int size, List<Player> players) {
        this.board = new Board(size);
        this.players = List.copyOf(players);
    }

    public void play() {
        while (true) {
            Player player = players.get(turn);
            Move move = player.nextMove(board);
            if (!board.isFree(move.row(), move.col())) {
                System.out.println(move + " is not free, try again");
                continue;
            }
            boolean won = board.place(move);
            System.out.println(player.name() + " plays " + move);
            if (won || board.isFull()) {
                System.out.println(board);
                System.out.println(won ? player.name() + " wins" : "Draw");
                return;
            }
            turn = (turn + 1) % players.size();
        }
    }
}
```

```java title="Board.java"
import java.util.HashMap;
import java.util.Map;

public class Board {
    private static final char EMPTY = '\0'; // what a new char array holds
    private final int size;
    private final char[][] cells;
    private final Map<Character, LineCounts> counts = new HashMap<>();
    private int filled;

    public Board(int size) {
        this.size = size;
        this.cells = new char[size][size];
    }

    public int size() {
        return size;
    }

    public boolean isFree(int row, int col) {
        boolean inside = row >= 0 && col >= 0 && row < size && col < size;
        return inside && cells[row][col] == EMPTY;
    }

    public boolean isFull() {
        return filled == size * size;
    }

    public boolean place(Move move) {
        if (!isFree(move.row(), move.col())) {
            throw new IllegalArgumentException("not free: " + move);
        }
        cells[move.row()][move.col()] = move.mark();
        filled++;
        countsOf(move.mark()).add(move.row(), move.col(), 1);
        return countsOf(move.mark()).hasLine(move.row(), move.col(), size);
    }

    public boolean completesLine(int row, int col, char mark) {
        return countsOf(mark).hasLine(row, col, size - 1);
    }

    public boolean blocksLine(int row, int col, char mark) {
        return counts.keySet().stream()
            .anyMatch(other -> other != mark && completesLine(row, col, other));
    }

    private LineCounts countsOf(char mark) {
        return counts.computeIfAbsent(mark, m -> new LineCounts(size));
    }

    @Override
    public String toString() {
        StringBuilder text = new StringBuilder();
        for (char[] row : cells) {
            text.append(new String(row).replace(EMPTY, '.')).append('\n');
        }
        return text.toString().strip();
    }
}
```

```java title="LineCounts.java"
public class LineCounts {
    private final int size;
    private final int[] rows;
    private final int[] cols;
    private int diagonal;
    private int antiDiagonal;

    public LineCounts(int size) {
        this.size = size;
        this.rows = new int[size];
        this.cols = new int[size];
    }

    // One more mark (or, with -1, one fewer) on every line through the cell.
    public void add(int row, int col, int delta) {
        rows[row] += delta;
        cols[col] += delta;
        if (row == col) {
            diagonal += delta;
        }
        if (row + col == size - 1) {
            antiDiagonal += delta;
        }
    }

    // Does a line through this cell hold exactly `count` of these marks?
    public boolean hasLine(int row, int col, int count) {
        return rows[row] == count
            || cols[col] == count
            || (row == col && diagonal == count)
            || (row + col == size - 1 && antiDiagonal == count);
    }
}
```

```java title="Player.java"
public record Player(String name, char mark, MoveStrategy strategy) {
    public Move nextMove(Board board) {
        return strategy.nextMove(board, mark);
    }
}
```

```java title="MoveStrategy.java"
public interface MoveStrategy {
    Move nextMove(Board board, char mark);
}
```

```java title="HumanStrategy.java"
import java.util.Scanner;

public class HumanStrategy implements MoveStrategy {
    private final Scanner input;

    public HumanStrategy(Scanner input) {
        this.input = input;
    }

    @Override
    public Move nextMove(Board board, char mark) {
        return new Move(input.nextInt(), input.nextInt(), mark);
    }
}
```

```java title="BotStrategy.java"
import java.util.List;

public class BotStrategy implements MoveStrategy {
    private interface Rule {
        boolean matches(int row, int col);
    }

    @Override
    public Move nextMove(Board board, char mark) {
        int mid = board.size() / 2;
        List<Rule> rules = List.of(
            (row, col) -> board.completesLine(row, col, mark), // win now
            (row, col) -> board.blocksLine(row, col, mark),    // stop a win
            (row, col) -> row == mid && col == mid,            // take the centre
            (row, col) -> true);                               // any free cell
        for (Rule rule : rules) {
            for (int row = 0; row < board.size(); row++) {
                for (int col = 0; col < board.size(); col++) {
                    if (board.isFree(row, col) && rule.matches(row, col)) {
                        return new Move(row, col, mark);
                    }
                }
            }
        }
        throw new IllegalStateException("no free cell");
    }
}
```

```java title="Move.java"
public record Move(int row, int col, char mark) {
    @Override
    public String toString() {
        return mark + " at " + row + "," + col;
    }
}
```

```text title="Output"
Asha plays X at 0,0
Bot plays O at 1,1
X at 1,1 is not free, try again
Asha plays X at 0,1
Bot plays O at 0,2
Asha plays X at 2,2
Bot plays O at 2,0
XXO
.O.
O.X
Bot wins
```

The bot took the centre, blocked Asha's top row at 0,2, and won on the anti-diagonal when she didn't block back. The parts worth noticing:

- **A string stands in for the keyboard.** `HumanStrategy` reads two numbers from a `Scanner`. In a real game it gets `new Scanner(System.in)`; here a string supplies Asha's moves, so the output is always the same. No other class can tell the difference.
- **The free-cell check happens twice, on purpose.** `Game` calls `isFree` first, so a person who picks a taken cell gets another go. `Board.place` checks again and throws, because the counters assume every mark lands on an empty cell, and the board can't trust every caller to have checked. An object that guards its own rules is [lesson 11](/learn/oop-java/11-encapsulation-and-invariants)'s invariant at work.
- **An empty cell is `'\0'`.** A new `char` array starts filled with `'\0'`, the zero character, so the board uses that as "empty" and prints it as a dot.
- **The bot's rules are a list in priority order.** Win if you can, otherwise block, otherwise take the centre, otherwise take any free cell. Each rule is a lambda, and the first rule that matches a free cell decides. There is no randomness and the cells are scanned in a fixed order, so the same board always gets the same reply. To block, `blocksLine` asks whether any other mark could complete a line on that cell (`anyMatch` is true if any key passes the test), which is why it keeps working with three players.
- **`Player` is the context from [lesson 54](/learn/oop-java/54-strategy).** It holds a strategy in a field and passes the question along, adding its own mark.

## Why the design holds up

Each choice answers a pressure from the requirements:

| Pressure | Answer | What it buys |
| --- | --- | --- |
| people and bots must be interchangeable, and new bots will come | Strategy: a `MoveStrategy` inside each `Player` | `Game` never branches on the kind of player, and a new bot is one new class |
| any board size, and a fast win check | a `LineCounts` per player | a fixed amount of work per move, whatever N is |
| the grid and the counters must always agree | only `Board.place` changes either, and it refuses a taken cell | no caller can make them disagree |
| more players later | a `List<Player>`, and counts keyed by mark | no X or O is written anywhere in `Game` or `Board` |

Here is the design Strategy replaces. It's easy to write under time pressure:

```java title="Bad: The game asks what kind of player it has"
Move move;
if (player.isBot()) {
    move = bestMoveFor(board, player.mark());
} else {
    move = new Move(keys.nextInt(), keys.nextInt(), player.mark());
}
```

Every new kind of player, a harder bot or an opponent over the network, would edit this `if` in the middle of the loop, the growing branch [lesson 40](/learn/oop-java/40-open-closed) warns about. With a strategy, `Game` has one line, `player.nextMove(board)`, and it never changes.

These are the trade-offs you accepted, and you should name them before the interviewer does:

- **Counters only fit lines that span the board.** If the rule becomes "four in a row on a 10×10", a counter per row can't tell four marks together from four spread out. You'd walk outward from the last move in each direction instead, and the win rule would earn an interface of its own.
- **Strategies get the whole board.** A buggy bot could call `place` itself. Handing strategies a read-only interface with only `size`, `isFree`, `completesLine` and `blocksLine` closes that hole, the idea behind [lesson 42](/learn/oop-java/42-interface-segregation).
- **`Game` prints to the console.** That's fine for a machine-coding round. An app with a screen would have `Game` announce "move made" and "game won" to listeners instead, which is Observer ([lesson 55](/learn/oop-java/55-observer)).

## What the interviewer asks next

### "Can three people play?"

Almost nothing changes, because nothing was written for exactly two. `Game` takes a list and passes the turn with `(turn + 1) % players.size()`, and `Board` creates a `LineCounts` the first time each mark is placed. A third player is a third entry in the list:

```java
Player ravi = new Player("Ravi", 'Z', new BotStrategy());
new Game(4, List.of(asha, bot, ravi)).play();
```

Two things are worth saying as you write it. Three players on a 3×3 board get only three marks each, so wins are rare; give them 4×4 or more. And this is where the +1/-1 shortcut breaks, because one shared counter can't say whose marks it counted. The bot still blocks correctly, since `blocksLine` checks every mark except its own.

### "How would you add undo?"

Undo is the Command pattern from [lesson 56](/learn/oop-java/56-command). Each placement becomes a `PlaceCommand` that can reverse itself, using that lesson's `Command` interface, and `Game` keeps the commands on an undo stack. The counters make reversing cheap. `Board` gains a `remove` that clears the cell and adds -1 to the same counters `place` added 1 to:

```java
// In Board: the exact reverse of place
public void remove(Move move) {
    if (cells[move.row()][move.col()] != move.mark()) {
        throw new IllegalArgumentException("not on the board: " + move);
    }
    cells[move.row()][move.col()] = EMPTY;
    filled--;
    countsOf(move.mark()).add(move.row(), move.col(), -1);
}
```

The command holds the board and the move, and remembers whether its move won, since `Command.execute()` returns nothing:

```java
public class PlaceCommand implements Command {
    private final Board board;
    private final Move move;
    private boolean won;

    public PlaceCommand(Board board, Move move) {
        this.board = board;
        this.move = move;
    }

    public void execute() {
        won = board.place(move);
    }

    public void undo() {
        board.remove(move);
    }

    public boolean won() {
        return won;
    }
}
```

`Game` gets an undo stack. In `play`, the line `boolean won = board.place(move);` becomes three: build a `PlaceCommand`, call `execute()`, and push it onto `undoStack`; `won` then comes from `command.won()`. Undo pops the newest command, reverses it and hands the turn back:

```java
// In Game
private final Deque<Command> undoStack = new ArrayDeque<>();

public void undo() {
    if (undoStack.isEmpty()) return;
    undoStack.pop().undo();
    turn = (turn + players.size() - 1) % players.size();
}
```

Against a bot, one press of undo should take back two moves, the bot's reply and yours. Undo only the bot's, and the bot, which has no randomness, gets the turn back and plays the same move again. To let a person ask for undo at all, split `play()` into a `playTurn()` that the screen calls once per turn, so it can call `undo()` in between. Redo is the second stack from lesson 56, cleared by every new move.

## Common mistakes

Two bugs show up in almost every first attempt. Try each one before you reveal it.

```predict-output
{
  "title": "Checking for a draw before a win",
  "code": [
    "Board board = new Board(3);",
    "int[][] cells = {{0, 0}, {0, 1}, {0, 2}, {1, 0}, {1, 1},",
    "    {1, 2}, {2, 1}, {2, 0}, {2, 2}};",
    "boolean won = false;",
    "for (int i = 0; i < cells.length; i++) {",
    "    char mark = i % 2 == 0 ? 'X' : 'O';",
    "    won = board.place(new Move(cells[i][0], cells[i][1], mark));",
    "}",
    "System.out.println(board);",
    "if (board.isFull()) {",
    "    System.out.println(\"Draw\");",
    "} else if (won) {",
    "    System.out.println(\"X wins\");",
    "}"
  ],
  "question": "X's last move fills the board. What is the last line printed?",
  "options": ["X wins", "Draw", "Draw, then X wins"],
  "answer": 1,
  "output": ["XOX", "OXO", "OXX", "Draw"],
  "why": "X's last move filled the board and completed the diagonal, so both checks are true. Asking isFull first calls it a draw. Check for a win first, as Game does."
}
```

```predict-output
{
  "title": "Counting the same cell three times",
  "code": [
    "LineCounts x = new LineCounts(3);",
    "x.add(1, 1, 1);",
    "x.add(1, 1, 1);",
    "x.add(1, 1, 1);",
    "System.out.println(x.hasLine(1, 1, 3));"
  ],
  "question": "With no free-cell check, a bot sends the centre three times. What prints?",
  "options": ["false", "true", "IllegalArgumentException"],
  "answer": 1,
  "output": ["true"],
  "why": "LineCounts never looks at the grid; it trusts that every add is a new cell. Three adds on one cell fill row 1 by themselves. That trust is why place refuses a taken cell."
}
```

## Key takeaways

- Ask the questions that change the design first (board size, the win rule, who plays, what happens on a bad move), then say what is out of scope.
- The game loop asks the current player for a move, checks it, places it, checks for a win before a draw, and passes the turn.
- Choosing a move sits behind `MoveStrategy`, so people and bots are interchangeable and `Game` never asks which one it has.
- A counter per row, column and diagonal for each player makes the win check a fixed amount of work per move, for any board size and any number of players.
- `Board` is the only code that changes the grid and the counters, and it refuses a taken cell, so the two can never disagree.
- Undo is Command: each placement is an object that can reverse itself, and the counters reverse by subtracting one.

## Test your knowledge

```lesson-check
{
  "id": "oop-64-win-check",
  "label": "Quick check",
  "question": "After a move, what does the board look at to decide whether that move won?",
  "correctOptionId": "b",
  "options": [
    { "id": "a", "text": "Every row, column and diagonal on the board", "feedback": "No. That works but costs about N² per move, and a new line must pass through the cell just played anyway." },
    { "id": "b", "text": "The mover's counters for the row, column and diagonals through the cell just played", "feedback": "Correct. A win must include the last move, so a few counters decide it, whatever the board size." },
    { "id": "c", "text": "Whether the board is full", "feedback": "No. That is the draw check, and it comes after the win check, because the last cell can also complete a line." }
  ]
}
```

```lesson-check
{
  "id": "oop-64-new-bot",
  "label": "Quick check",
  "question": "You add a bot that prefers corners. What has to change?",
  "correctOptionId": "a",
  "options": [
    { "id": "a", "text": "One new class implementing MoveStrategy, and the line that picks it when the game is set up", "feedback": "Correct. Game calls player.nextMove(board) and never learns which strategy answered." },
    { "id": "b", "text": "Game's loop, which needs a branch for the new kind of bot", "feedback": "No. The loop has no branches on player kind; that is the point of the strategy." },
    { "id": "c", "text": "Board, which needs a method for each kind of bot", "feedback": "No. The board answers general questions like isFree and completesLine; any bot can build its rules from those." }
  ]
}
```

```lesson-check
{
  "id": "oop-64-shared-counter",
  "label": "Quick check",
  "question": "Why keep a LineCounts per mark instead of one counter per line that adds 1 for X and subtracts 1 for O?",
  "correctOptionId": "c",
  "options": [
    { "id": "a", "text": "The shared counter can't detect a win on boards bigger than 3×3", "feedback": "No. A win at +N or -N works for any size. The number of players is what breaks it." },
    { "id": "b", "text": "The shared counter can't be undone", "feedback": "No. Undo would subtract what the move added, just as easily." },
    { "id": "c", "text": "With three or more players, one number can't say whose marks it counted", "feedback": "Correct. Separate counters per mark keep working for any number of players." }
  ]
}
```
