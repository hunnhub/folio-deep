---
title: "How Byte Pair Encoding Builds a Vocabulary"
description: "Follow the merge-counting algorithm that produces most modern tokenizers, trained by hand on a corpus small enough to check with a pencil, then replayed over words it has never seen."
section: "Tokenizers"
order: 9
---

In February 1994, a programmer named Philip Gage published a short article in *The C Users Journal* titled "A New Algorithm for Data Compression." The idea fit in a paragraph. Find the pair of adjacent bytes that occurs most often in a file. Replace every occurrence with some byte value the file does not currently use. Write down what you replaced. Repeat until no pair repeats twice or you run out of spare byte values. To decompress, run the list of substitutions backwards.

It was a reasonable algorithm and it did not change anything. It compressed worse than the methods already in use. Its main virtue was that you could implement it in an afternoon.

Twenty-one years later, three researchers at the University of Edinburgh went looking for exactly that algorithm, because it solved a problem that had nothing to do with making files smaller.

The previous lesson took the vocabulary as given: a table of strings with an integer next to each, produced by "an algorithm that counted patterns in a training corpus." This lesson is that algorithm.

> Byte Pair Encoding is a training procedure that repeatedly merges the most frequent adjacent pair of symbols in a corpus. Each merge is written down in order. The finished, ordered list of merges is the vocabulary, and replaying that list over new text is how the text gets tokenized.

By the end of this lesson, you should be able to:

- explain the open-vocabulary problem BPE was invented to solve, and why the two obvious alternatives fail
- run BPE training on a small corpus and get the right merges, by hand
- describe the two artifacts training produces, and why one of them is ordered
- explain why encoding applies merges in rank order and why a single pass is enough
- read vocabulary size as a budget with diminishing returns on one side and a cost per generated token on the other
- say what byte-level BPE adds, and reproduce the arithmetic behind GPT-2's 50,257 entries
- predict the specific inputs BPE handles badly, and name the cause in each case

This lesson assumes the previous one. If the words normalization, pre-tokenization, and `Ġ` do not mean anything yet, read [What Is a Tokenizer?](/learn/ai-engineering/06-what-is-a-tokenizer) first.

## The problem BPE was hired to solve

A neural translation system in 2015 had a fixed word list, typically thirty to eighty thousand entries. Anything outside that list became a single placeholder token, conventionally written `<UNK>`.

That is fatal for translation specifically, because the words that fall outside a fixed list are never the boring ones. They are names, place names, product codes, numbers, technical terms, compounds, and inflected forms. Those carry the information in the sentence. A system that can translate everything except the words that matter is not much of a system.

Two escapes are obvious, and [Why Language Models Use Tokens](/learn/ai-engineering/01-why-language-models-use-tokens) already worked through why both of them fail:

**Make the word list bigger.** This does not converge. Names do not run out. German and Finnish and Turkish generate word forms by composition, so the set of legal words in those languages is effectively unbounded. You can always add another ten thousand entries and you will always still have unknowns.

**Drop down to characters.** Now nothing is unknown, because every text is a sequence of characters from a small set. But sequences get four or five times longer, attention cost grows with the square of sequence length, and the model has to learn spelling before it can learn anything else.

Rico Sennrich, Barry Haddow, and Alexandra Birch made the observation that unlocked it, in a 2015 paper called "Neural Machine Translation of Rare Words with Subword Units." The open-vocabulary problem is a compression problem wearing a linguistics costume. What you want is a fixed-size symbol table that can represent any input at all, where frequent things get short representations and rare things get longer ones. That is the job description of a compression scheme, and one had been sitting in a 1994 back issue for two decades.

They changed one thing about it.

Gage's algorithm produces two outputs: a compressed file, and the substitution table you need to expand it again. Compression cares about the file and treats the table as overhead. Sennrich and colleagues threw the file away and kept the table.

> Run the compression algorithm over a training corpus. Stop early, after a fixed number of substitutions. The compressed corpus is discarded. The ordered list of substitutions is the tokenizer.

Everything in this lesson follows from that sentence.

## The whole algorithm

Training is four steps.

1. **Split the corpus into words, and each word into single symbols.** This is not part of BPE. Pre-tokenization already happened, in stage 2 of the previous lesson, and BPE is forbidden from merging across the cuts it made.
2. **Count every adjacent pair of symbols**, weighted by how often each word occurs.
3. **Merge the most frequent pair, everywhere it appears.** Record it as rule number *k*.
4. **Return to step 2.** Stop when the number of rules reaches your vocabulary budget.

There is no objective function beyond "merge the most common thing." There are no gradients, no held-out set, and no notion of a word, a syllable, or a morpheme. BPE cannot tell you that `walked` is `walk` plus a past tense marker. It can only tell you that some pair of characters showed up a lot.

Which makes it worth being precise about what "trained" means here, because the word does a lot of misleading work. A model is trained by gradient descent against a loss. A BPE tokenizer is trained by counting. The two operations share a verb and nothing else.

One convention to settle before the lab. Sennrich's original marked word ends with a `</w>` symbol. Modern byte-level tokenizers do the opposite and mark word starts, by keeping the leading space attached to the word that follows it. The previous lesson used that convention and so does this one, with `Ġ` standing in for a space. It is worth watching for, because it means the very common tokens in a real vocabulary are not `the` and `and` but `Ġthe` and `Ġand`.

## Training: five merges you can check with a pencil

Real BPE runs over hundreds of gigabytes and produces fifty thousand rules. Neither of those is something you can follow, so here is a corpus of seven words.

Every number in the lab below is a real count from this corpus. You can recompute any of them on paper, and if you do, you will get the same answers.

```bpe-trainer
{
  "label": "Interactive trainer",
  "title": "Watch a vocabulary get built, one merge at a time",
  "instruction": "Seven words, weighted by how often they appear. Each step shows the corpus as it currently stands, the count of every adjacent pair in it, and the pair that will be merged next. Use the rail or the arrow keys to move.",
  "note": "The Ġ stands for the space in front of a word, following the convention from the previous lesson. Counts are weighted by word frequency, so a pair inside a word that appears twelve times contributes twelve. Every figure here was produced by running the algorithm, not by estimating it.",
  "steps": [
    {
      "id": "start",
      "headline": "Seven words, each one cut into single characters",
      "detail": "Before any merging, the vocabulary is just the set of distinct characters in the corpus: ten of them, counting the space marker. Every word is spelled out one symbol at a time, which is the most expensive possible representation and also the only one guaranteed to work. The counting column adds up every adjacent pair across all seven words, weighted by frequency, so the pair inside a word appearing twelve times is counted twelve times.",
      "pairsLabel": "Adjacent pairs, counted",
      "verdict": "The pair h + e appears 33 times, more than any other. It wins the first round, and it is not close.",
      "stats": [
        { "term": "Vocabulary", "value": "10 symbols" },
        { "term": "Corpus size", "value": "166 tokens" },
        { "term": "Merge rules", "value": "none yet" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġ", "t", "h", "e"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġ", "t", "h", "e", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġ", "t", "h", "e", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġ", "o", "t", "h", "e", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġ", "h", "e", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġ", "h", "e", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġ", "o", "n"] }
      ],
      "pairs": [
        { "left": "h", "right": "e", "count": 33, "winner": true },
        { "left": "t", "right": "h", "count": 26 },
        { "left": "Ġ", "right": "t", "count": 20 },
        { "left": "e", "right": "r", "count": 11 },
        { "left": "Ġ", "right": "o", "count": 10 },
        { "left": "Ġ", "right": "h", "count": 7 },
        { "left": "o", "right": "t", "count": 6 },
        { "left": "e", "right": "n", "count": 5 },
        { "left": "o", "right": "n", "count": 4 },
        { "left": "e", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "e", "right": "a", "count": 2 }
      ]
    },
    {
      "id": "merge-1",
      "rule": { "left": "h", "right": "e", "result": "he", "count": 33 },
      "fresh": "he",
      "headline": "A two-character symbol appears, and it is not a word",
      "detail": "Every h followed by an e collapses into a single symbol. Six of the seven words shrink by one piece. Notice what the new symbol is: he is a fragment, not a unit of meaning, and the algorithm has no opinion about that either way. It merged the pair because the pair was frequent. This is the first place where the difference between a statistical artifact and a linguistic unit becomes visible, and it is worth getting comfortable with it now, because the vocabulary of a real model is full of exactly this kind of thing.",
      "pairsLabel": "Recounted after the merge",
      "verdict": "The counts changed, because the symbols changed. Now t + he leads with 26.",
      "stats": [
        { "term": "Vocabulary", "value": "11 symbols" },
        { "term": "Corpus size", "value": "133 tokens" },
        { "term": "Merge rules", "value": "1 rule" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġ", "t", "he"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġ", "t", "he", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġ", "t", "he", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġ", "o", "t", "he", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġ", "he", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġ", "he", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġ", "o", "n"] }
      ],
      "pairs": [
        { "left": "t", "right": "he", "count": 26, "winner": true },
        { "left": "Ġ", "right": "t", "count": 20 },
        { "left": "he", "right": "r", "count": 11 },
        { "left": "Ġ", "right": "o", "count": 10 },
        { "left": "Ġ", "right": "he", "count": 7 },
        { "left": "o", "right": "t", "count": 6 },
        { "left": "he", "right": "n", "count": 5 },
        { "left": "o", "right": "n", "count": 4 },
        { "left": "he", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "he", "right": "a", "count": 2 }
      ]
    },
    {
      "id": "merge-2",
      "rule": { "left": "t", "right": "he", "result": "the", "count": 26 },
      "fresh": "the",
      "headline": "Rule 2 merges a symbol that rule 1 created",
      "detail": "The pair being merged here is t followed by he, and he did not exist one step ago. This is the property that makes the merge list an ordered recipe rather than an unordered set. Rule 2 is meaningless without rule 1, because the symbol it consumes is rule 1's output. Every later rule in a real fifty-thousand-entry table sits on top of a tower of earlier ones in exactly this way.",
      "pairsLabel": "Recounted after the merge",
      "verdict": "Now the space itself is the most promising thing to merge. Ġ + the leads with 20.",
      "stats": [
        { "term": "Vocabulary", "value": "12 symbols" },
        { "term": "Corpus size", "value": "107 tokens" },
        { "term": "Merge rules", "value": "2 rules" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġ", "the"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġ", "the", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġ", "the", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġ", "o", "the", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġ", "he", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġ", "he", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġ", "o", "n"] }
      ],
      "pairs": [
        { "left": "Ġ", "right": "the", "count": 20, "winner": true },
        { "left": "Ġ", "right": "o", "count": 10 },
        { "left": "Ġ", "right": "he", "count": 7 },
        { "left": "o", "right": "the", "count": 6 },
        { "left": "the", "right": "r", "count": 6 },
        { "left": "he", "right": "r", "count": 5 },
        { "left": "the", "right": "n", "count": 5 },
        { "left": "o", "right": "n", "count": 4 },
        { "left": "the", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "he", "right": "a", "count": 2 }
      ]
    },
    {
      "id": "merge-3",
      "rule": { "left": "Ġ", "right": "the", "result": "Ġthe", "count": 20 },
      "fresh": "Ġthe",
      "headline": "The space gets swallowed, and a whole word becomes one token",
      "detail": "This is where the token Ġthe is born, and it is worth pausing on. Nothing told the algorithm that the is a word. It merged a space with a three-character fragment because that combination occurred twenty times, and the result happens to line up with a word boundary. In a real corpus this happens constantly for common words, which is why a fifty-thousand-entry vocabulary contains thousands of entries that look like ordinary words with a space glued to the front. Ġthe is now a single row of the embedding matrix.",
      "pairsLabel": "Recounted after the merge",
      "verdict": "The most common word in the corpus now costs one token. Next up is Ġ + o at 10.",
      "stats": [
        { "term": "Vocabulary", "value": "13 symbols" },
        { "term": "Corpus size", "value": "87 tokens" },
        { "term": "Merge rules", "value": "3 rules" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġthe"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġthe", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġthe", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġ", "o", "the", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġ", "he", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġ", "he", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġ", "o", "n"] }
      ],
      "pairs": [
        { "left": "Ġ", "right": "o", "count": 10, "winner": true },
        { "left": "Ġ", "right": "he", "count": 7 },
        { "left": "o", "right": "the", "count": 6 },
        { "left": "the", "right": "r", "count": 6 },
        { "left": "he", "right": "r", "count": 5 },
        { "left": "Ġthe", "right": "n", "count": 5 },
        { "left": "o", "right": "n", "count": 4 },
        { "left": "Ġthe", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "he", "right": "a", "count": 2 }
      ]
    },
    {
      "id": "merge-4",
      "rule": { "left": "Ġ", "right": "o", "result": "Ġo", "count": 10 },
      "fresh": "Ġo",
      "headline": "A single letter earns a slot, because it follows a space often enough",
      "detail": "Ġo is a space and one letter. As a piece of language it is nothing. As a piece of compression it saves ten tokens, which is more than any alternative on this step, so it gets a slot. Real vocabularies are full of these: a space plus one or two letters, sitting there because the arithmetic worked out. They are the reason a token count and a word count are unrelated numbers.",
      "pairsLabel": "Recounted after the merge",
      "verdict": "Ġ + he takes the next round with 7, and after that the counts get thin.",
      "stats": [
        { "term": "Vocabulary", "value": "14 symbols" },
        { "term": "Corpus size", "value": "77 tokens" },
        { "term": "Merge rules", "value": "4 rules" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġthe"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġthe", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġthe", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġo", "the", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġ", "he", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġ", "he", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġo", "n"] }
      ],
      "pairs": [
        { "left": "Ġ", "right": "he", "count": 7, "winner": true },
        { "left": "the", "right": "r", "count": 6 },
        { "left": "Ġo", "right": "the", "count": 6 },
        { "left": "he", "right": "r", "count": 5 },
        { "left": "Ġthe", "right": "n", "count": 5 },
        { "left": "Ġo", "right": "n", "count": 4 },
        { "left": "Ġthe", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "he", "right": "a", "count": 2 }
      ]
    },
    {
      "id": "merge-5",
      "rule": { "left": "Ġ", "right": "he", "result": "Ġhe", "count": 7 },
      "fresh": "Ġhe",
      "headline": "Five merges in, and the counts have run out of anything decisive",
      "detail": "Compare this panel with the first one. The corpus started at 166 tokens and is now 70, a reduction of 58 percent, bought with five vocabulary slots. But look at the shape of the counting column: the tallest bar used to be 33 and is now 6. The merges are still legal and still profitable, they are just worth much less than the early ones were. Every corpus does this, at every scale. It is the reason vocabulary size is a budget question rather than a correctness question.",
      "pairsLabel": "Recounted after the merge",
      "verdict": "Two pairs are level at six, and nothing in the algorithm breaks the tie. Implementations settle it deterministically, usually in favor of whichever pair was encountered first, so the same corpus always produces the same table.",
      "stats": [
        { "term": "Vocabulary", "value": "15 symbols" },
        { "term": "Corpus size", "value": "70 tokens" },
        { "term": "Merge rules", "value": "5 rules" }
      ],
      "splits": [
        { "word": "Ġthe", "count": 12, "pieces": ["Ġthe"] },
        { "word": "Ġthem", "count": 3, "pieces": ["Ġthe", "m"] },
        { "word": "Ġthen", "count": 5, "pieces": ["Ġthe", "n"] },
        { "word": "Ġother", "count": 6, "pieces": ["Ġo", "the", "r"] },
        { "word": "Ġher", "count": 5, "pieces": ["Ġhe", "r"] },
        { "word": "Ġhead", "count": 2, "pieces": ["Ġhe", "a", "d"] },
        { "word": "Ġon", "count": 4, "pieces": ["Ġo", "n"] }
      ],
      "pairs": [
        { "left": "the", "right": "r", "count": 6, "winner": true },
        { "left": "Ġo", "right": "the", "count": 6, "winner": true },
        { "left": "Ġhe", "right": "r", "count": 5 },
        { "left": "Ġthe", "right": "n", "count": 5 },
        { "left": "Ġo", "right": "n", "count": 4 },
        { "left": "Ġthe", "right": "m", "count": 3 },
        { "left": "a", "right": "d", "count": 2 },
        { "left": "Ġhe", "right": "a", "count": 2 }
      ]
    }
  ]
}
```

## What the training produced

Two artifacts came out of those five steps, and they are not the same thing.

The **merge table** is the ordered list of decisions:

| Rank | Merge | Occurrences | New symbol |
| --- | --- | --- | --- |
| 1 | `h` + `e` | 33 | `he` |
| 2 | `t` + `he` | 26 | `the` |
| 3 | `Ġ` + `the` | 20 | `Ġthe` |
| 4 | `Ġ` + `o` | 10 | `Ġo` |
| 5 | `Ġ` + `he` | 7 | `Ġhe` |

The **vocabulary** is the set of strings you can now emit: the ten original characters (`Ġ a d e h m n o r t`) plus the five merged symbols (`he the Ġthe Ġo Ġhe`). Fifteen entries, each of which will get a row in an embedding matrix.

Both files ship with the model. If you have ever looked inside a Hugging Face tokenizer directory and found a `vocab.json` next to a `merges.txt`, that is these two artifacts, at production scale.

**The order in the merge table is not metadata. It is the algorithm.** Rule 3 merges `Ġ` with `the`, and `the` is a string that only exists because rules 1 and 2 ran, in that order, first. Sort the merge table alphabetically to make it easier to read and you have not produced a slightly different tokenizer. You have produced a broken one.

### Every merge buys less than the one before it

Watch what the five merges actually purchased:

| After | Vocabulary | Corpus tokens | Tokens saved by this merge |
| --- | --- | --- | --- |
| 0 merges | 10 | 166 | |
| 1 merge | 11 | 133 | 33 |
| 2 merges | 12 | 107 | 26 |
| 3 merges | 13 | 87 | 20 |
| 4 merges | 14 | 77 | 10 |
| 5 merges | 15 | 70 | 7 |

Each merge costs exactly one vocabulary slot. Each one returns less than its predecessor, because the algorithm spends the most frequent pattern first and can never spend it twice. The fifth merge bought a fifth of what the first one did.

That is the whole economics of vocabulary size, and it does not change when you scale up. The shape is the same at fifty thousand merges as at five: enormous early returns, a long flattening tail. Meanwhile the cost side runs in the opposite direction, and the previous lesson already priced it. Every entry adds a row to the embedding matrix, and every entry widens the softmax the model computes for every single token it generates.

So the choice of vocabulary size is a negotiation between a curve that flattens and a cost that does not. There is no correct answer, only a defensible one for a given model size, corpus, and language mix.

```lesson-check
{
  "id": "merge-order-matters",
  "label": "Check the artifact",
  "question": "A colleague wants to store the merge table as an unordered set of pairs, arguing that a set is cleaner than a list and the ranks can always be recomputed. What happens?",
  "options": [
    {
      "id": "a",
      "text": "The tokenizer breaks, because later rules consume symbols that earlier rules created",
      "feedback": "Correct. Rule 3 merges Ġ with the, and the is only a symbol at all because rules 1 and 2 already ran. Without the ordering there is no way to reconstruct which merges are even reachable."
    },
    {
      "id": "b",
      "text": "Nothing changes, because merging is commutative and any order gives the same result",
      "feedback": "Merging is not commutative. Applying Ġ + o before h + e would change which pairs are adjacent afterwards, and therefore change every later decision."
    },
    {
      "id": "c",
      "text": "The ranks can be recovered by sorting the pairs by their frequency in the corpus",
      "feedback": "The counts that decided each merge were measured on the corpus as it stood at that moment, not on the original text. They cannot be recovered from the pairs alone, and the original counts are not stored."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. The merge table is a recipe, and the steps are numbered for a reason.",
  "explanation": "Treat merges.txt as an ordered file. Its line numbers are ranks, and rank is what the encoder consults."
}
```

## Encoding: replaying the table on text it has never seen

Training runs once, on someone else's machine, before the model exists. Encoding runs on every request you ever make. They are different operations that share a data structure.

Encoding takes a word and does this:

1. Split it into single symbols.
2. Walk the merge table from rank 1 downward. Apply each rule everywhere it fits in the word.
3. Whatever symbols remain are the tokens.

No counting happens. Nothing is learned. The encoder is a lookup loop.

There is one thing about that loop worth stating explicitly, because it is not obvious and it is the reason the loop is fast. You might expect that after applying rule 40, you would have to start over from rule 1, in case the merge you just made created an opportunity that an earlier rule could have taken. You do not. Merging replaces two adjacent symbols with one new symbol, so the only pairs that can newly appear are pairs containing that new symbol, and that symbol did not exist when any earlier rule was written. No earlier rule can ever become applicable because of a later merge. **One pass in rank order is complete.**

Note also what the encoder is not doing. It is not scanning for the longest string in the vocabulary that matches the start of the word. That is a different algorithm, it belongs to WordPiece, and it gives different answers. BPE follows rank, not length. The next lesson takes that comparison apart properly.

Here is the five-rule table from the lab, running on five words.

```bpe-encoder
{
  "label": "Interactive trace",
  "title": "Run the finished merge table over a word",
  "instruction": "The same five rules from the trainer, applied in rank order to one word at a time. Rules that find nothing to merge are still shown, because the fact that a rule did not fire is usually the interesting part.",
  "note": "Two of these words were in the training corpus and three were not. A tokenizer never refuses an input it has not seen before, it just spends more tokens on it. The last word contains a character outside the training alphabet, which is the failure that byte-level BPE exists to prevent.",
  "rulesLabel": "The merge table, in rank order",
  "rules": [
    { "rank": 1, "left": "h", "right": "e", "result": "he" },
    { "rank": 2, "left": "t", "right": "he", "result": "the" },
    { "rank": 3, "left": "Ġ", "right": "the", "result": "Ġthe" },
    { "rank": 4, "left": "Ġ", "right": "o", "result": "Ġo" },
    { "rank": 5, "left": "Ġ", "right": "he", "result": "Ġhe" }
  ],
  "words": [
    {
      "id": "the",
      "literal": "Ġthe",
      "title": "In the corpus",
      "spoken": "the word the, with its leading space",
      "seen": "12 times in training",
      "start": ["Ġ", "t", "h", "e"],
      "result": ["Ġthe"],
      "verdict": "One token",
      "lesson": "Three rules fire in sequence and the word collapses to a single symbol. This is the payoff the whole procedure is chasing: the most frequent word in the corpus costs one row of the embedding matrix and one position in the sequence. Note that the token includes the space. There is no separate token for the gap between words, and there never was one.",
      "trace": [
        { "rank": 1, "fired": true, "pieces": ["Ġ", "t", "he"] },
        { "rank": 2, "fired": true, "pieces": ["Ġ", "the"] },
        { "rank": 3, "fired": true, "pieces": ["Ġthe"] },
        { "rank": 4, "fired": false, "note": "one symbol left, so there are no pairs at all" },
        { "rank": 5, "fired": false, "note": "one symbol left, so there are no pairs at all" }
      ]
    },
    {
      "id": "these",
      "literal": "Ġthese",
      "title": "Never seen in training",
      "spoken": "the word these, which the corpus never contained",
      "seen": "0 times in training",
      "start": ["Ġ", "t", "h", "e", "s", "e"],
      "result": ["Ġthe", "s", "e"],
      "verdict": "Three tokens",
      "lesson": "The encoder has never met this word and handles it without complaint, because every character in it was already in the base alphabet. But look at where it cut: Ġthe, then s, then e. That is not a morpheme boundary, it is not a syllable boundary, and no linguist would defend it. It is simply the longest prefix the merge table happened to reach. The model will learn to work with this split, but it starts out with these sharing a token with the.",
      "trace": [
        { "rank": 1, "fired": true, "pieces": ["Ġ", "t", "he", "s", "e"] },
        { "rank": 2, "fired": true, "pieces": ["Ġ", "the", "s", "e"] },
        { "rank": 3, "fired": true, "pieces": ["Ġthe", "s", "e"] },
        { "rank": 4, "fired": false, "note": "no Ġ remains on its own" },
        { "rank": 5, "fired": false, "note": "no Ġ remains on its own" }
      ]
    },
    {
      "id": "other",
      "literal": "Ġother",
      "title": "In the corpus",
      "spoken": "the word other, which appeared six times",
      "seen": "6 times in training",
      "start": ["Ġ", "o", "t", "h", "e", "r"],
      "result": ["Ġo", "the", "r"],
      "verdict": "Three tokens",
      "lesson": "Rule 3 is the interesting one here. Both Ġ and the are present in the word after rule 2, and the rule still does not fire, because they are not next to each other. A merge rule matches adjacency, not membership. Rule 4 then picks up the Ġ and the o, and the word ends as three tokens. Hold on to that number and try the next word.",
      "trace": [
        { "rank": 1, "fired": true, "pieces": ["Ġ", "o", "t", "he", "r"] },
        { "rank": 2, "fired": true, "pieces": ["Ġ", "o", "the", "r"] },
        { "rank": 3, "fired": false, "note": "the space is followed by o here, not by the" },
        { "rank": 4, "fired": true, "pieces": ["Ġo", "the", "r"] },
        { "rank": 5, "fired": false, "note": "no Ġ remains on its own" }
      ]
    },
    {
      "id": "mother",
      "literal": "Ġmother",
      "title": "One letter longer",
      "spoken": "the word mother, which is other with an m in front",
      "seen": "0 times in training",
      "start": ["Ġ", "m", "o", "t", "h", "e", "r"],
      "result": ["Ġ", "m", "o", "the", "r"],
      "verdict": "Five tokens",
      "lesson": "One extra letter, and the cost jumps from three tokens to five. The reason is entirely mechanical: rule 4 merges a space with an o, and in this word the o is preceded by an m. The Ġ is stranded, the m is stranded, and both are billed as separate tokens. Nothing here is about meaning, morphology, or how common the word mother is in English. It is about which pairs happened to be adjacent in a corpus you did not choose.",
      "trace": [
        { "rank": 1, "fired": true, "pieces": ["Ġ", "m", "o", "t", "he", "r"] },
        { "rank": 2, "fired": true, "pieces": ["Ġ", "m", "o", "the", "r"] },
        { "rank": 3, "fired": false, "note": "the space is followed by m" },
        { "rank": 4, "fired": false, "note": "the o is preceded by m, so there is no Ġ + o pair" },
        { "rank": 5, "fired": false, "note": "no he symbol was ever formed next to the space" }
      ]
    },
    {
      "id": "the-accent",
      "literal": "Ġthé",
      "title": "A character outside the alphabet",
      "spoken": "the word the with an accented final e",
      "seen": "0 times in training",
      "start": ["Ġ", "t", "h", "é"],
      "lost": ["é", "<unk>"],
      "result": ["Ġ", "t", "h", "<unk>"],
      "verdict": "Four tokens, one of them a hole",
      "lesson": "Not a single rule fires. Rule 1 wants an h followed by an e, and this is an é, which is a different character that the training corpus never contained. Worse, é has no row in the vocabulary at all, so a character-level tokenizer has nothing to emit but an unknown token, and the accent is gone for good. This is the open-vocabulary problem coming back through a side door, and it is the exact failure the next section closes.",
      "trace": [
        { "rank": 1, "fired": false, "note": "h is followed by é, not by e" },
        { "rank": 2, "fired": false, "note": "no he symbol was ever formed" },
        { "rank": 3, "fired": false, "note": "no the symbol was ever formed" },
        { "rank": 4, "fired": false, "note": "the space is followed by t" },
        { "rank": 5, "fired": false, "note": "no he symbol was ever formed" }
      ]
    }
  ]
}
```

The `other` and `mother` pair is the one to remember. Three tokens against five, for two words of nearly identical shape, decided by an accident of adjacency in a corpus nobody looked at. Scale that up and it explains a great deal of otherwise baffling behavior: why one product name in your prompt costs four tokens and a similar one costs nine, why a rename can change your bill, and why token counts have to be measured rather than reasoned about.

```lesson-check
{
  "id": "encode-is-not-training",
  "label": "Check the two phases",
  "question": "You encode a long document with a trained BPE tokenizer. Which of these happens during encoding?",
  "options": [
    {
      "id": "a",
      "text": "Nothing is counted and nothing is added; the merge table is read, in rank order, and applied",
      "feedback": "Correct. Counting belongs to training, which happened once, before the model was pretrained. Encoding is a deterministic replay of a frozen list."
    },
    {
      "id": "b",
      "text": "Pairs in the document are counted, and frequent ones are merged into new tokens",
      "feedback": "That is training. If encoding invented tokens, the model would receive IDs that point at rows nobody trained, and the vocabulary would differ between two documents."
    },
    {
      "id": "c",
      "text": "Sequences not covered by the merge table are added to the vocabulary as new entries",
      "feedback": "The vocabulary is fixed at training time and shipped with the model. Uncovered sequences are not added, they are simply spelled out with more tokens."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Train once by counting, encode forever by replaying.",
  "explanation": "This is why a tokenizer is deterministic and cheap, and why the same text always produces the same IDs for a given model."
}
```

## Byte-level BPE removed the last unknown token

The `Ġthé` trace exposes the hole. BPE can only build symbols out of the alphabet it starts with, so every character missing from that base alphabet is permanently unrepresentable. Feed it an accent, an emoji, a Cyrillic letter, or a mathematical symbol that the corpus never contained and there is nothing to emit but `<unk>`.

The obvious repair is to put every Unicode character in the base alphabet. It does not survive contact with the numbers. Unicode has more than 150,000 assigned code points. Reserving a slot for each would consume three times a GPT-2-sized vocabulary before a single merge was learned, and most of those slots would sit unused forever.

GPT-2 took the other route, described in the 2019 paper that introduced it: **run BPE over bytes instead of characters.**

Every possible input, in every script, is a sequence of bytes. There are exactly 256 byte values. Use those as the base alphabet and the alphabet is complete, permanently, by construction. No input can contain a byte that is not in it, so no input can produce an unknown token. The open-vocabulary problem is not mitigated, it is closed.

One wrinkle had to be handled. BPE implementations, and the humans debugging them, work with strings, and 68 of the 256 byte values are control characters or whitespace with no printable form. So GPT-2 maps each byte to a printable stand-in character. Bytes that already have a visible Latin-1 character keep it. The other 68 are moved into an unused block starting at `U+0100`.

That mapping is the source of every strange-looking token you have ever seen in a tokenizer viewer.

```bpe-bytes
{
  "label": "Interactive breakdown",
  "title": "What byte-level BPE is actually merging",
  "instruction": "Four layers, for one input at a time: the characters you typed, their Unicode code points, the UTF-8 bytes they encode to, and the printable stand-in symbol assigned to each byte. The merge table sees only the bottom layer. A character is drawn as wide as it is expensive.",
  "note": "Every value here is computed, not illustrative: the code points are Unicode, the bytes are UTF-8, and the symbols come from GPT-2's byte-to-unicode table, which maps the 188 printable bytes to themselves and moves the other 68 into the block beginning at U+0100.",
  "samples": [
    {
      "id": "ascii",
      "literal": "a",
      "title": "Plain ASCII",
      "spoken": "a single lowercase letter",
      "verdict": "One character, one byte, one symbol",
      "merged": "a",
      "cost": "For ASCII the mapping is the identity: the byte is printable, so it stands for itself and nothing changes. This is why the whole byte-level layer is invisible to anyone working in English. It only shows itself at the edges, and the next four inputs are the edges.",
      "chars": [
        { "glyph": "a", "code": "U+0061", "bytes": ["61"], "symbols": ["a"] }
      ]
    },
    {
      "id": "the",
      "literal": "·the",
      "title": "A space and a word",
      "spoken": "a space followed by the word the",
      "verdict": "This is where Ġ comes from",
      "merged": "Ġthe",
      "cost": "Byte 0x20 is the space. It is one of the 68 bytes with no printable form of its own, so the table moves it to U+0120, which renders as Ġ. That is the entire mystery. Ġ is not a special marker, not an escape sequence, and not a design decision about language. It is byte thirty-two wearing a costume so that a string library can hold it.",
      "chars": [
        { "glyph": " ", "shown": "·", "code": "U+0020", "bytes": ["20"], "symbols": ["Ġ"] },
        { "glyph": "t", "code": "U+0074", "bytes": ["74"], "symbols": ["t"] },
        { "glyph": "h", "code": "U+0068", "bytes": ["68"], "symbols": ["h"] },
        { "glyph": "e", "code": "U+0065", "bytes": ["65"], "symbols": ["e"] }
      ]
    },
    {
      "id": "cafe",
      "literal": "café",
      "title": "One accented letter",
      "spoken": "the word cafe with an acute accent",
      "verdict": "Four characters, five bytes",
      "merged": "cafÃ©",
      "cost": "The é is a single code point but two UTF-8 bytes, and those bytes map to Ã and ©. BPE now has to spend a merge just to put the letter back together, and it will only do so if that byte pair was frequent enough in the training corpus to earn one. This is also why é shows up as Ã© in tokenizer viewers and in badly decoded text: what you are seeing is the byte layer leaking through.",
      "chars": [
        { "glyph": "c", "code": "U+0063", "bytes": ["63"], "symbols": ["c"] },
        { "glyph": "a", "code": "U+0061", "bytes": ["61"], "symbols": ["a"] },
        { "glyph": "f", "code": "U+0066", "bytes": ["66"], "symbols": ["f"] },
        { "glyph": "é", "code": "U+00E9", "bytes": ["C3", "A9"], "symbols": ["Ã", "©"] }
      ]
    },
    {
      "id": "cjk",
      "literal": "世界",
      "title": "Three bytes per character",
      "spoken": "two Chinese characters meaning world",
      "verdict": "Two characters, six bytes",
      "merged": "ä¸ĸçķĮ",
      "cost": "Two characters enter the merge table as six symbols. To bring the cost back down to two tokens, the tokenizer needs merges it can only have learned if this script was well represented in its training corpus. When it was not, the same sentence costs several times more tokens in one language than in another. That is a real bill, a real slice of context window, and a real fairness problem, and it originates here rather than in the model.",
      "chars": [
        { "glyph": "世", "code": "U+4E16", "bytes": ["E4", "B8", "96"], "symbols": ["ä", "¸", "ĸ"] },
        { "glyph": "界", "code": "U+754C", "bytes": ["E7", "95", "8C"], "symbols": ["ç", "ķ", "Į"] }
      ]
    },
    {
      "id": "emoji",
      "literal": "🚚",
      "title": "The maximum",
      "spoken": "a delivery truck emoji",
      "verdict": "One character, four bytes",
      "merged": "ðŁļļ",
      "cost": "Four bytes, and the first two of them are the ðŁ prefix shared by most emoji, which is why that pair earns an early merge and why you see it everywhere. The practical consequence is on the way back out: a single token here can carry an incomplete piece of this character, so a streaming decoder that prints token by token will emit a replacement character mid-emoji. Buffer the bytes and flush only complete characters.",
      "chars": [
        { "glyph": "🚚", "code": "U+1F69A", "bytes": ["F0", "9F", "9A", "9A"], "symbols": ["ð", "Ł", "ļ", "ļ"] }
      ]
    }
  ]
}
```

Now GPT-2's vocabulary size stops looking arbitrary:

```text
   256   byte values, the complete base alphabet
+ 50000   learned merges
+     1   the <|endoftext|> special token
= 50257   entries
```

That is the number from the previous lesson's table, and it is not a round figure someone chose. It is 256 plus a budget plus one.

Two things follow that people routinely get wrong.

**Byte-level means no unknown token. It does not mean equal cost.** Every script is representable. Not every script is cheap. Representability is guaranteed by the 256-byte alphabet; cost is decided by how many merges the training corpus bought for your particular language, and that is a property of the corpus, not of the algorithm.

**The pieces are not always characters.** A token in a byte-level vocabulary is a sequence of bytes, and there is no rule saying it must end on a character boundary. That is precisely why decoding is a byte-level operation and why the streaming rule from the previous lesson exists.

```lesson-check
{
  "id": "byte-level-guarantee",
  "label": "Check the guarantee",
  "question": "A team switches from a character-level BPE tokenizer to a byte-level one, keeping the same vocabulary size. What have they actually gained?",
  "options": [
    {
      "id": "a",
      "text": "No input can produce an unknown token any more, though rare scripts may cost more tokens than before",
      "feedback": "Correct. The 256-byte base alphabet covers every possible input by construction. Cost still depends on which merges the corpus paid for."
    },
    {
      "id": "b",
      "text": "Every language now costs the same number of tokens per character",
      "feedback": "Nothing equalizes cost. Merges are allocated by frequency in the training corpus, so an under-represented script starts as more symbols and gets fewer merges to fix it."
    },
    {
      "id": "c",
      "text": "The vocabulary no longer needs a base alphabet, since bytes are not stored as entries",
      "feedback": "The 256 byte values are ordinary vocabulary entries and occupy 256 slots. That is exactly why GPT-2's total is 50,257 rather than 50,001."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Coverage is guaranteed, cost is not.",
  "explanation": "If a language matters to your product, measure its tokens-per-character against the model you plan to use, rather than assuming byte-level coverage made it cheap."
}
```

## Where BPE goes wrong

Every failure below has the same root: the only thing the algorithm optimizes is the frequency of adjacent pairs in one particular corpus.

**Frequency is not meaning.** `these` came out as `Ġthe` plus `s` plus `e`. The vocabulary contains fragments that align with morphemes and fragments that cut straight through them, in roughly the proportion you would expect from something that has never heard of a morpheme.

**Similar words cost wildly different amounts.** Three tokens for `other`, five for `mother`. At production scale this is why prompt cost is not proportional to prompt length in any stable way.

**Numbers are a known weak spot, and it was partly fixed upstream.** GPT-2's pre-tokenizer let a run of digits be arbitrarily long, so BPE merged whatever digit sequences happened to be frequent. Years that appear constantly in text became single tokens; arbitrary numbers of the same length did not. The result was that a model's arithmetic quietly depended on how its operands were spelled. The tokenizers behind GPT-4 and Llama 3 cut digit runs at three, which makes number tokenization regular and predictable. Notice where that fix landed: in the pre-tokenizer, stage 2, constraining what BPE is ever allowed to see. When a segmentation algorithm has a bad habit, the usual cure is to take away the opportunity.

**Glitch tokens, when the two corpora do not match.** The tokenizer is trained on one body of text and the model on another, and nothing enforces that they are the same. If a string is frequent enough in the tokenizer's corpus to earn a merge but is then filtered out of the model's training data, the model ends up with an embedding row it has barely ever updated. In early 2023, researchers probing GPT-2 and GPT-3 vocabularies found a cluster of these, several of which turned out to be forum handles and scraping artifacts that had survived into the tokenizer and not into the training set. Prompting a model with them produced evasion, substitution, and other behavior that looked like a model fault and was actually a pipeline fault. The structural lesson is short: **train the tokenizer on the data the model will be trained on.**

**Greedy, local, and never revisited.** BPE merges the most frequent pair available right now. It never asks whether a different merge would have produced a better vocabulary overall, and it cannot undo a decision. There is no global objective anywhere in the procedure. Unigram, in the next lesson, does have one, and comparing the two is the clearest way to see what BPE gave up in exchange for being simple enough to implement in an afternoon.

## What to carry forward

1. **The merge table is ordered, and the order is the algorithm.** Ranks are not annotations. Encoding walks the list from the top, and later rules consume symbols that earlier rules built.
2. **Training counts, encoding replays.** Once the tokenizer ships, no request ever changes it. Every surprise in production comes from the frozen table, not from something the tokenizer decided that day.
3. **Vocabulary size is a budget, not a setting.** Returns per merge fall off steeply while the cost per entry stays flat, and the balance point depends on your model size, your corpus, and your languages.
4. **Train the tokenizer on the data the model will see.** Mismatch between the two corpora produces embedding rows nobody trained, and the resulting behavior is not debuggable from the model side.

Which brings us back to Gage. The algorithm that decides how a frontier model reads your text is the one from that 1994 article, applied to a problem its author was not thinking about, with the compressed output thrown away and the substitution table kept. It counts pairs. That is all it does. Everything the vocabulary appears to know about language is a side effect of counting pairs in text that people wrote, which is either reassuring or unsettling depending on the day.

## Next in this section

- **WordPiece and Unigram**, the two alternatives to BPE. One scores merges by likelihood instead of raw frequency, the other starts with a large vocabulary and prunes it against a real objective, and both encode with a different algorithm from the rank-order walk above.
- **Choosing, extending, and evaluating a tokenizer** for a real application, including domain vocabularies, measuring tokens per character across your actual traffic, and what it costs to add tokens to a model that has already been trained.
