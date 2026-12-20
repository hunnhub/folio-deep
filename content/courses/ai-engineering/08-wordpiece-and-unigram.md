---
title: "How WordPiece and Unigram Choose Differently"
description: "Meet the two alternatives to BPE: one that merges by association rather than raw frequency, and one that starts with too large a vocabulary and deletes what it will not miss. Then watch all three segment the same words."
section: "Tokenizers"
order: 10
---

You have a prototype working on one model and a mandate to try a cheaper one. The prompt is unchanged. The text is unchanged. The token count is not, and neither is the place where a long document gets cut off. Somewhere in the switch, a word you depend on stopped being one token and became four.

The models are different, obviously. But the thing that moved the token count was not the model. It was the algorithm that built its vocabulary, and there are only three of those in wide use.

The previous lesson covered the first one in detail. Byte Pair Encoding merges the pair of pieces that occurs most often, over and over, and writes down the merges in order. The other two are not variations on that theme. They ask genuinely different questions:

- **BPE** asks: *which two pieces sit next to each other most often?*
- **WordPiece** asks: *which two pieces sit next to each other more often than their separate frequencies would predict?*
- **Unigram** asks: *if I deleted this piece from the vocabulary, how much worse would the whole corpus get?*

The first question is about volume. The second is about association. The third is not about pieces at all; it is about the vocabulary as a whole, judged against an actual objective function.

This lesson is those three sentences, unpacked, and then put to the test.

> WordPiece is BPE with one line changed: it ranks candidate merges by a likelihood score instead of a raw count. Unigram runs in the opposite direction entirely: it starts from a vocabulary that is far too large and repeatedly deletes the pieces it can most afford to lose.

By the end of this lesson, you should be able to:

- write down WordPiece's scoring rule and explain what the denominator is protecting against
- explain why WordPiece needs no merge table at inference time, and what it uses instead
- describe the one input that makes a WordPiece tokenizer fail outright, and why byte-level BPE cannot fail that way
- state the model behind Unigram, and describe its training loop as seeding, fitting, and pruning
- explain why Unigram can offer several segmentations with probabilities attached, and what that is useful for
- say what SentencePiece actually is, and why "a SentencePiece tokenizer" does not identify an algorithm
- read a three-way segmentation comparison and account for each difference

This lesson assumes [How Byte Pair Encoding Builds a Vocabulary](/learn/ai-engineering/07-byte-pair-encoding). The merge loop, the rank-order encoder, and the `Ġ` convention are all taken as read.

## One corpus, three tokenizers, one budget

Comparisons between tokenization algorithms are usually made with adjectives. This lesson makes them with numbers instead, so here is the setup, stated once and used for everything that follows.

All three algorithms were trained on the same corpus of eighteen words, weighted by frequency:

```text
play      9    work      8    happy      7    low     6    new     6
playing   6    working   5    unhappy    3    lower   3    newer   3
played    5    worked    4    happiness  4    lowest  2    newest  2
player    4    worker    3
players   2
```

Eighteen distinct words, eighty-two occurrences. All three were given the same budget: **56 vocabulary entries**, counting the single characters each of them has to keep.

Every count, score, probability, and split in this lesson came out of running the three algorithms on that corpus. Nothing is illustrative. If a number looks strange, it is strange because the algorithm did something strange, which is usually the interesting part.

## WordPiece changes one line of BPE

WordPiece predates the subword boom. Mike Schuster and Kaisuke Nakajima described it in 2012, in a paper about Google's voice search for Japanese and Korean, where the absence of spaces between words made a fixed word list hopeless. It became widely known six years later when BERT shipped with it, and it is still what BERT, DistilBERT, ELECTRA, and their descendants use.

Structurally, WordPiece training is BPE training. Split the corpus into characters. Count the adjacent pairs. Merge the best one. Repeat until the vocabulary is full.

The only thing that changed is what "best" means.

BPE takes the pair with the highest count. WordPiece takes the pair with the highest value of:

```text
score(A, B) = count(A followed by B) / (count(A) × count(B))
```

Divide the pair count by the product of the two individual counts. That denominator is doing all the work, and the intuition behind it is worth stating plainly.

A pair of two very common pieces will have a high raw count no matter what, simply because both halves are everywhere. Finding them adjacent tells you almost nothing. A pair whose two halves are rare, but which always appear together when they do appear, is a much stronger signal: those two pieces are behaving like one thing. The denominator asks whether the pair occurs more often than you would expect if the two halves were independent, which is the same instinct behind pointwise mutual information in corpus linguistics.

The original paper motivates this differently, as choosing the merge that most increases the likelihood of the training data under a language model over the pieces. The count ratio is the practical form of that idea, and it is what implementations compute.

Here is the difference, on the corpus above, at the first step of training.

```merge-scoring
{
  "label": "Interactive comparison",
  "title": "The same candidates, ranked by two different questions",
  "instruction": "One corpus, one moment in training, one set of candidate pairs. Switch the ranking rule and watch the winner change. That single difference is the whole of what separates WordPiece from BPE.",
  "formula": "score = count(A B) / (count(A) × count(B))",
  "note": "Both rankings run over the same candidate set, so the only thing changing between the two panels is the rule. In a real BPE run the pairs would carry a leading Ġ rather than a trailing ##, which changes how they are spelled but not the ranking logic being compared.",
  "views": [
    {
      "id": "count",
      "name": "Raw count, the way BPE ranks",
      "who": "BPE",
      "family": "bpe",
      "headline": "Which pair occurs most often?",
      "detail": "BPE reads only the middle column. It takes the pair that appears the most times in the corpus, and it does not care what the two halves get up to anywhere else.",
      "verdict": "Three pairs tie at 26 occurrences, and raw count cannot separate them, so the tie goes to whatever the implementation happens to do. Notice that a + y wins on volume while scoring near the bottom of the right-hand column: a and y are both everywhere in this corpus, so finding them next to each other is not news.",
      "rows": [
        {
          "pair": "##a + ##y",
          "count": 26,
          "left": 40,
          "right": 36,
          "score": "0.0181",
          "scoreShare": 25,
          "winner": true
        },
        {
          "pair": "##l + ##a",
          "count": 26,
          "left": 26,
          "right": 40,
          "score": "0.0250",
          "scoreShare": 35,
          "winner": true
        },
        {
          "pair": "p + ##l",
          "count": 26,
          "left": 26,
          "right": 26,
          "score": "0.0385",
          "scoreShare": 54,
          "winner": true
        },
        {
          "pair": "##o + ##r",
          "count": 20,
          "left": 31,
          "right": 35,
          "score": "0.0184",
          "scoreShare": 26
        },
        {
          "pair": "##r + ##k",
          "count": 20,
          "left": 35,
          "right": 20,
          "score": "0.0286",
          "scoreShare": 40
        },
        {
          "pair": "w + ##o",
          "count": 20,
          "left": 20,
          "right": 31,
          "score": "0.0323",
          "scoreShare": 45
        },
        {
          "pair": "##e + ##r",
          "count": 15,
          "left": 43,
          "right": 35,
          "score": "0.0100",
          "scoreShare": 14
        },
        {
          "pair": "##i + ##n",
          "count": 15,
          "left": 15,
          "right": 18,
          "score": "0.0556",
          "scoreShare": 78
        }
      ]
    },
    {
      "id": "score",
      "name": "Likelihood score, the way WordPiece ranks",
      "who": "WordPiece",
      "family": "wordpiece",
      "headline": "Which pair occurs more often than chance predicts?",
      "detail": "WordPiece divides the pair count by the product of the two individual counts. A pair of two very common pieces has to be enormously frequent to score well, while a pair whose halves appear almost nowhere else can win on a handful of occurrences.",
      "verdict": "The winner now occurs four times rather than twenty-six. s and t are rare here, and when they do appear they appear together, in lowest and newest, so the score treats them as a unit worth naming. That instinct is why WordPiece vocabularies end up looking more like prefixes and suffixes than BPE vocabularies do.",
      "rows": [
        {
          "pair": "##s + ##t",
          "count": 4,
          "left": 14,
          "right": 4,
          "score": "0.0714",
          "scoreShare": 100,
          "winner": true
        },
        {
          "pair": "##i + ##n",
          "count": 15,
          "left": 15,
          "right": 18,
          "score": "0.0556",
          "scoreShare": 78
        },
        {
          "pair": "##n + ##g",
          "count": 11,
          "left": 18,
          "right": 11,
          "score": "0.0556",
          "scoreShare": 78
        },
        {
          "pair": "##n + ##h",
          "count": 3,
          "left": 18,
          "right": 3,
          "score": "0.0556",
          "scoreShare": 78
        },
        {
          "pair": "u + ##n",
          "count": 3,
          "left": 3,
          "right": 18,
          "score": "0.0556",
          "scoreShare": 78
        },
        {
          "pair": "p + ##l",
          "count": 26,
          "left": 26,
          "right": 26,
          "score": "0.0385",
          "scoreShare": 54
        },
        {
          "pair": "l + ##o",
          "count": 11,
          "left": 11,
          "right": 31,
          "score": "0.0323",
          "scoreShare": 45
        },
        {
          "pair": "w + ##o",
          "count": 20,
          "left": 20,
          "right": 31,
          "score": "0.0323",
          "scoreShare": 45
        }
      ]
    }
  ]
}
```

That is the entire divergence between the two algorithms. Same corpus, same candidates, same moment, one arithmetic operation different, and a completely different winner.

Run it to the end and the vocabularies come out looking unalike in a way you can see at a glance. BPE spent its 56 slots on `play`, `work`, `Ġplaying`, `Ġworking`, `Ġplayed`: whole frequent words, memorized. WordPiece spent its 56 slots on `##ing`, `##est`, `##er`, `##ess`, `unh`: joins and fragments that recur. Neither is more correct. They are answers to different questions.

### The `##` marker is the mirror image of `Ġ`

Byte-level BPE marks where a word *starts*, by keeping the leading space attached: `Ġplay`. WordPiece marks where a word *continues*, with a two-character prefix: `play` at the start of a word, `##ing` in the middle of one.

Both conventions carry the same information, which is where the word boundaries were, and both cost the same thing: the vocabulary has to hold two entries for the same letters depending on position. BERT's vocabulary contains `play` and `##play` as separate rows, with separate embeddings, learned separately.

### Encoding throws the merge table away

This is the part that surprises people who learned BPE first.

A BPE encoder replays the merge table in rank order. A WordPiece encoder does not. It never looks at a merge table, and a BERT tokenizer directory does not contain one: there is a `vocab.txt` and nothing else. The merge history was scaffolding for training, and it was discarded when training finished.

WordPiece encodes with **longest match first, left to right**:

1. Find the longest prefix of the word that is in the vocabulary. Emit it.
2. Continue from where that prefix ended, now looking for pieces spelled with `##` in front.
3. Repeat to the end of the word.

For `workless`, with the vocabulary trained above, that produces `work`, then `##l`, then `##ess`. Note that this is a greedy left-to-right scan with no lookahead. It takes the longest piece available at each position and never reconsiders, even when a slightly shorter first piece would have led to a much better split of the rest.

And there is a failure mode with no equivalent in byte-level BPE:

> If any position in the word has no matching piece, the tokenizer does not emit an unknown token for that one position. It discards the entire word and emits a single `[UNK]`.

The word `ending` demonstrates it on this corpus. Every one of its letters is known, but no word in the training corpus begins with `e`, so no word-initial piece matches at position zero, and there is nowhere to start. `ending` becomes `[UNK]`. Six characters of real content, replaced by one token that means "something was here."

Real BERT vocabularies contain every single character as both a start and a continuation, so this is rare in practice. Rare is not never, and when it fires it is silent.

```lesson-check
{
  "id": "wordpiece-inference-input",
  "label": "Check what WordPiece needs",
  "question": "You are shipping a WordPiece tokenizer to a serving environment. Which artifact does the encoder actually require?",
  "options": [
    {
      "id": "a",
      "text": "The vocabulary alone, because encoding is longest-match against it",
      "feedback": "Correct. The merge order mattered while training decided what the vocabulary would contain, but the encoder never consults it. A BERT tokenizer ships a vocab file and no merges file."
    },
    {
      "id": "b",
      "text": "The vocabulary and the ordered merge table, as with BPE",
      "feedback": "That is BPE. A BPE encoder replays merges in rank order, so it needs the ranks. WordPiece scans for the longest matching prefix instead, which needs only membership."
    },
    {
      "id": "c",
      "text": "The vocabulary and the original training corpus, to recompute scores",
      "feedback": "Scores are a training-time concept. Nothing is counted or scored at encoding time by any of these algorithms."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. The merge table is scaffolding that WordPiece takes down when the building is finished.",
  "explanation": "This is also why WordPiece and BPE cannot be swapped by exchanging files. They consume different artifacts at inference."
}
```

## Unigram works backwards

Taku Kudo introduced the Unigram tokenizer in 2018, in a paper about subword regularization. It shares almost nothing with the other two beyond the goal.

Start with the model, because Unigram is the only one of the three that has one.

Assume every piece in the vocabulary has a probability. Assume the pieces in a segmentation are independent, so the probability of a whole segmentation is the product of its pieces' probabilities. That is a unigram language model over subwords, and it is where the name comes from. Under this model, a word does not have *a* segmentation. It has every segmentation the vocabulary permits, each with a probability, and the tokenizer's job is to find the most probable one.

Training then becomes a question you can actually answer with an objective function, rather than a heuristic loop.

1. **Seed.** Build a deliberately oversized vocabulary: every substring of the corpus up to some length that occurs often enough to be worth considering. On the corpus above this produced 215 candidate pieces.
2. **Fit.** Estimate each piece's probability with expectation-maximization, so that the corpus is as likely as the current vocabulary can make it.
3. **Score every piece for deletion.** For each candidate, compute the **loss**: how much total corpus likelihood would be given up if that piece were removed and every word using it had to be re-segmented without it.
4. **Prune.** Drop a fixed fraction of the pieces with the smallest loss. Never drop a single character.
5. **Repeat from step 2** until the vocabulary reaches the target size.

On this corpus, that sequence ran 215, 167, 130, 101, 78, 60, 56.

The pieces thrown out in the first round are instructive: they were pieces with a loss of exactly zero. Substrings like `pin` and `pine` were in the seed because they sit inside `happiness`, which occurs four times, but no word's best segmentation ever reached for them, so removing them cost nothing at all. Unigram's first act is to delete things that were never doing any work, which is not a move the other two algorithms can even express.

**Never dropping a single character** is the rule that guarantees coverage, and it plays exactly the role that the 256-byte base alphabet plays in byte-level BPE. Whatever else gets pruned, there is always a path made of characters.

Encoding runs the same model forwards. Given a word, find the segmentation with the highest probability. Doing that by listing candidates would be hopeless, so it is done with the Viterbi algorithm, which finds the best path through all of them in time linear in the length of the word.

Which means Unigram is the only one of the three that performs a search.

```segmentation-search
{
  "label": "Interactive search",
  "title": "Every way Unigram could cut a word, and what it thinks of each",
  "instruction": "Unigram never merges pieces together. It scores whole segmentations and keeps the most probable one. Pick a word to see the paths it weighed, ranked by probability.",
  "note": "A segmentation probability is the product of its pieces, so the numbers get very small very quickly and only the ratio between rows means anything. The real search uses the Viterbi algorithm rather than listing candidates, which is how it stays fast on words with thousands of legal cuts.",
  "words": [
    {
      "id": "players",
      "literal": "players",
      "title": "Whole word wins",
      "spoken": "the word players, which appears twice in the corpus",
      "total": 18,
      "verdict": "The whole word beats its own morphology",
      "lesson": "Both spellings are legal, and the model prefers the single piece by a factor of four hundred. A piece covering more characters usually wins, because every extra piece multiplies in another probability below one. That bias is why Unigram vocabularies drift toward whole words for anything frequent.",
      "candidates": [
        {
          "pieces": [
            "▁players"
          ],
          "probability": "2.3e-02",
          "relative": "the segmentation Unigram emits",
          "winner": true
        },
        {
          "pieces": [
            "▁player",
            "s"
          ],
          "probability": "5.4e-05",
          "relative": "430 times less likely"
        },
        {
          "pieces": [
            "▁play",
            "e",
            "r",
            "s"
          ],
          "probability": "1.6e-10",
          "relative": "141 million times less likely"
        },
        {
          "pieces": [
            "▁",
            "play",
            "e",
            "r",
            "s"
          ],
          "probability": "2.1e-15",
          "relative": "about 10 to the 13 times less likely"
        }
      ]
    },
    {
      "id": "workers",
      "literal": "workers",
      "title": "The whole word is missing",
      "spoken": "the word workers, which the corpus never contains",
      "total": 3,
      "verdict": "Second best is the only best there is",
      "lesson": "The single piece did not survive pruning, so the top-ranked path is worker plus s. Compare it with players above: the same morphology, a different answer, decided entirely by which long pieces happened to be worth keeping. Unigram is not being clever about suffixes, it is being arithmetic about probabilities.",
      "candidates": [
        {
          "pieces": [
            "▁worker",
            "s"
          ],
          "probability": "4.1e-05",
          "relative": "the segmentation Unigram emits",
          "winner": true
        },
        {
          "pieces": [
            "▁work",
            "e",
            "r",
            "s"
          ],
          "probability": "1.5e-10",
          "relative": "277 thousand times less likely"
        },
        {
          "pieces": [
            "▁",
            "w",
            "o",
            "r",
            "k",
            "e",
            "r",
            "s"
          ],
          "probability": "3.3e-24",
          "relative": "about 10 to the 19 times less likely"
        }
      ]
    },
    {
      "id": "happiness",
      "literal": "happiness",
      "title": "The likeliest path is not the tidiest",
      "spoken": "the word happiness, which appears four times",
      "total": 4,
      "verdict": "A strange split with the highest probability",
      "lesson": "The winner is a single letter followed by appiness, which nobody would draw by hand. It wins because appiness survived pruning as one long piece and nothing better covers what is left. A high-probability segmentation and a sensible one are different things, and Unigram optimizes only the first.",
      "candidates": [
        {
          "pieces": [
            "▁h",
            "appiness"
          ],
          "probability": "2.2e-03",
          "relative": "the segmentation Unigram emits",
          "winner": true
        },
        {
          "pieces": [
            "▁",
            "h",
            "appiness"
          ],
          "probability": "6.3e-08",
          "relative": "34 thousand times less likely"
        },
        {
          "pieces": [
            "▁h",
            "a",
            "p",
            "p",
            "i",
            "n",
            "e",
            "s",
            "s"
          ],
          "probability": "1.6e-25",
          "relative": "about 10 to the 22 times less likely"
        },
        {
          "pieces": [
            "▁",
            "h",
            "a",
            "p",
            "p",
            "i",
            "n",
            "e",
            "s",
            "s"
          ],
          "probability": "4.5e-30",
          "relative": "about 10 to the 27 times less likely"
        }
      ]
    },
    {
      "id": "replaying",
      "literal": "replaying",
      "title": "Unseen, and it shows",
      "spoken": "the word replaying, which shares a stem with a corpus word",
      "total": 18,
      "verdict": "Eighteen legal paths, none of them good",
      "lesson": "The stem playing is in the vocabulary but the prefix re is not, so the front of the word costs a token per letter. All eighteen candidates are legal, and the best of them is still ten orders of magnitude less probable than a word the corpus actually contained. Unseen material is expensive under all three algorithms.",
      "candidates": [
        {
          "pieces": [
            "▁",
            "r",
            "e",
            "playing"
          ],
          "probability": "1.8e-12",
          "relative": "the segmentation Unigram emits",
          "winner": true
        },
        {
          "pieces": [
            "▁",
            "r",
            "e",
            "p",
            "laying"
          ],
          "probability": "2.1e-15",
          "relative": "860 times less likely"
        },
        {
          "pieces": [
            "▁",
            "r",
            "e",
            "playin",
            "g"
          ],
          "probability": "2.1e-15",
          "relative": "860 times less likely"
        },
        {
          "pieces": [
            "▁",
            "r",
            "e",
            "p",
            "layin",
            "g"
          ],
          "probability": "2.5e-18",
          "relative": "740 thousand times less likely"
        }
      ]
    }
  ]
}
```

Two properties fall out of having a real probability model, and both are things BPE and WordPiece structurally cannot do.

### It can hand you alternatives, and say how good they are

The lab above lists runners-up because Unigram genuinely computes them. That was the point of Kudo's paper, and the technique is called **subword regularization**: during model training, instead of always taking the best segmentation, sample one from the distribution. The model then sees `players` sometimes as one piece and sometimes as `player` plus `s`, and learns not to depend on the tokenizer's arbitrary choices. It is data augmentation for text, and it measurably helps on low-resource translation.

BPE has a retrofit for this, BPE-dropout, which randomly skips merges during training to produce varied segmentations. It works, but it is a trick applied from outside. In Unigram the alternatives are not a trick; they are what the model already contains.

The second property is quieter and useful in production: because segmentations have probabilities, you can ask how confident the tokenizer is about a split. A BPE tokenizer has no answer to that question. There is only one thing it can produce and no notion of how good it is.

```lesson-check
{
  "id": "unigram-direction",
  "label": "Check the direction",
  "question": "Unigram training reports a vocabulary going 215, 167, 130, 101, 78, 60, 56. What is happening at each step?",
  "options": [
    {
      "id": "a",
      "text": "Pieces are being deleted, chosen by how little corpus likelihood their removal costs",
      "feedback": "Correct. Unigram is subtractive. It seeds an oversized vocabulary, then repeatedly removes the pieces it can most afford to lose, refitting probabilities between rounds."
    },
    {
      "id": "b",
      "text": "Pieces are being merged, so several entries collapse into one each round",
      "feedback": "Merging is what BPE and WordPiece do, and it makes vocabularies grow rather than shrink. Unigram never merges anything."
    },
    {
      "id": "c",
      "text": "The counts are being recomputed, so infrequent pieces fall below a threshold",
      "feedback": "There is no frequency threshold. The criterion is the loss in corpus likelihood if a piece were removed, which depends on what other pieces could cover the same text."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Seed too big, fit, delete the least useful, repeat.",
  "explanation": "The direction matters practically: a Unigram vocabulary is a set that survived an objective, while a BPE vocabulary is a list of decisions in the order they were made."
}
```

## SentencePiece is a library, not an algorithm

This confusion is common enough to be worth a section of its own.

SentencePiece, released by Taku Kudo and John Richardson in 2018, is an implementation. It ships **both** BPE and Unigram, and you choose between them with a flag. Llama 2's tokenizer is SentencePiece running BPE. T5's is SentencePiece running Unigram. Describing either as "a SentencePiece tokenizer" tells you which library produced the files and nothing whatsoever about how the vocabulary was built.

What SentencePiece actually contributes is orthogonal to the choice of algorithm, and it is the reason it took over:

**It does not pre-tokenize on whitespace.** Every algorithm discussed so far assumed someone had already split the text into words. That assumption is an English assumption. Japanese, Chinese, and Thai do not put spaces between words, so "split on whitespace first" either does nothing or requires a language-specific word segmenter before you start. SentencePiece treats the input as a raw stream of characters and lets the algorithm find the boundaries.

**It treats the space as an ordinary character.** Spaces are replaced with `▁` (U+2581, lower one eighth block) and then handled like any other symbol. This is why T5 and Llama vocabularies are full of `▁the` and `▁work`.

**Detokenization is exact and needs no rules.** Because the space survives as a visible character inside the tokens, turning tokens back into text is concatenation followed by replacing `▁` with a space. There is no list of exceptions about not putting a space before a comma, and no language-specific joining logic. This is the same lossless round trip that byte-level BPE achieves by a different route.

## The three, side by side

Everything above, tested on the same words.

```tokenizer-showdown
{
  "label": "Interactive comparison",
  "title": "One word, three algorithms, three answers",
  "instruction": "All three tokenizers below were trained on the same 18-word corpus with the same budget of 56 vocabulary entries. Only the training rule differs. Pick a word and read across.",
  "note": "Each algorithm keeps its own word-boundary convention: BPE holds the leading space as Ġ, WordPiece marks continuations with ##, and Unigram uses the SentencePiece marker ▁. Every split shown here came from running the three algorithms, not from writing them out by hand.",
  "words": [
    {
      "id": "playing",
      "literal": "playing",
      "title": "A frequent whole word",
      "spoken": "the word playing, which the corpus contains six times",
      "seen": "in the corpus, 6 times",
      "takeaway": "All three had the same corpus and the same budget of 56 entries. Two of them spent part of that budget memorizing this word outright, while WordPiece spent it on a reusable suffix instead. Neither choice is wrong, and the two disagree about what a token is for.",
      "results": [
        {
          "family": "bpe",
          "name": "BPE",
          "pieces": [
            "Ġplaying"
          ],
          "reason": "Four merges in a row built play, then the space joined it, then ing attached. The word was frequent enough to be memorized whole."
        },
        {
          "family": "wordpiece",
          "name": "WordPiece",
          "pieces": [
            "play",
            "##ing"
          ],
          "reason": "The score never favored gluing a whole word together, so play and the suffix ing stayed separate entries."
        },
        {
          "family": "unigram",
          "name": "Unigram",
          "pieces": [
            "▁playing"
          ],
          "reason": "The full word survived pruning because dropping it would have forced all six of its occurrences into a much worse segmentation."
        }
      ]
    },
    {
      "id": "lowering",
      "literal": "lowering",
      "title": "Unseen, seen parts",
      "spoken": "the word lowering, never seen but built from parts that were",
      "seen": "never seen",
      "takeaway": "This is the case that flatters WordPiece. Its rule prefers pieces whose halves do not wander off and turn up elsewhere, and that preference lines up with morphology often enough to look deliberate. Unigram does worse here only because ing did not survive its pruning.",
      "results": [
        {
          "family": "bpe",
          "name": "BPE",
          "pieces": [
            "Ġlower",
            "ing"
          ],
          "reason": "lower was learned as a unit and ing was learned as a unit, so an unseen word made of seen parts lands on two tokens."
        },
        {
          "family": "wordpiece",
          "name": "WordPiece",
          "pieces": [
            "low",
            "##er",
            "##ing"
          ],
          "reason": "Three clean pieces, and they happen to be the three morphemes. That is a side effect of the scoring rule, not an intention."
        },
        {
          "family": "unigram",
          "name": "Unigram",
          "pieces": [
            "▁lower",
            "i",
            "n",
            "g"
          ],
          "reason": "lower is in the vocabulary but ing is not, so the search falls back to single characters for the suffix."
        }
      ]
    },
    {
      "id": "unhappiness",
      "literal": "unhappiness",
      "title": "Unseen compound",
      "spoken": "the word unhappiness, never seen as a whole",
      "seen": "never seen",
      "takeaway": "Three algorithms, three token counts, and not one of them splits where a person would, which is un plus happiness. Statistical criteria and morphological ones agree by coincidence, never by design.",
      "results": [
        {
          "family": "bpe",
          "name": "BPE",
          "pieces": [
            "Ġ",
            "u",
            "n",
            "happ",
            "iness"
          ],
          "reason": "The prefix un was never merged, so it costs two tokens on its own before the stem even starts."
        },
        {
          "family": "wordpiece",
          "name": "WordPiece",
          "pieces": [
            "unhapp",
            "##in",
            "##ess"
          ],
          "reason": "The score rewarded un attaching early, because u appears in nothing else in this corpus, so unhapp exists as one piece."
        },
        {
          "family": "unigram",
          "name": "Unigram",
          "pieces": [
            "▁",
            "u",
            "n",
            "h",
            "appiness"
          ],
          "reason": "appiness survived pruning as one long piece, which leaves the letters before it stranded. The likeliest path is not the tidiest one."
        }
      ]
    },
    {
      "id": "ending",
      "literal": "ending",
      "title": "Unseen first letter",
      "spoken": "the word ending, which begins with a letter no corpus word begins with",
      "seen": "never seen",
      "takeaway": "The important column is the middle one. WordPiece is the only one of the three that can fail outright, and when it fails it discards the entire word rather than the one piece it could not match. A byte-level BPE cannot do this, by construction.",
      "results": [
        {
          "family": "bpe",
          "name": "BPE",
          "pieces": [
            "Ġ",
            "e",
            "n",
            "d",
            "ing"
          ],
          "reason": "Every character is in the base alphabet, so the word encodes without complaint, just expensively."
        },
        {
          "family": "wordpiece",
          "name": "WordPiece",
          "pieces": [
            "[UNK]"
          ],
          "lost": [
            "[UNK]"
          ],
          "reason": "No word in the corpus starts with e, so no word-initial piece matches, and the whole word is replaced by a single unknown token."
        },
        {
          "family": "unigram",
          "name": "Unigram",
          "pieces": [
            "▁",
            "e",
            "n",
            "d",
            "i",
            "n",
            "g"
          ],
          "reason": "The search finds a path made of single characters. It is a bad path, but a path."
        }
      ]
    },
    {
      "id": "workless",
      "literal": "workless",
      "title": "Unseen suffix",
      "spoken": "the word workless, an unseen suffix on a common stem",
      "seen": "never seen",
      "takeaway": "Two of the three land on the same three pieces by different routes, which is the common case. Most words are not interesting and the algorithms mostly agree. It is the tails where they part company, and the tails are where the bugs live.",
      "results": [
        {
          "family": "bpe",
          "name": "BPE",
          "pieces": [
            "Ġwork",
            "l",
            "ess"
          ],
          "reason": "work is one token, ess is one token, and the l between them has nothing to attach to."
        },
        {
          "family": "wordpiece",
          "name": "WordPiece",
          "pieces": [
            "work",
            "##l",
            "##ess"
          ],
          "reason": "The same three pieces as BPE, reached by a different route and marked with ## instead of a leading space."
        },
        {
          "family": "unigram",
          "name": "Unigram",
          "pieces": [
            "▁work",
            "l",
            "e",
            "s",
            "s"
          ],
          "reason": "work is a high-probability piece, and after it the search runs out of anything better than single letters."
        }
      ]
    }
  ]
}
```

And the same comparison in table form:

| | BPE | WordPiece | Unigram |
| --- | --- | --- | --- |
| Direction | grows from characters | grows from characters | shrinks from a large seed |
| Training rule | most frequent pair | highest count ratio | smallest loss when removed |
| Objective function | none | approximates one | yes, explicitly |
| Encoding | replay merges in rank order | longest match, left to right | Viterbi search over the word |
| Needs merges at inference | yes | no | no |
| Boundary convention | space kept on the front | `##` on continuations | `▁` on starts |
| Can emit an unknown token | not when byte-level | yes, for the whole word | yes, outside its character coverage |
| Alternative segmentations | only via BPE-dropout | no | native |
| Used by | GPT-2 onward, Llama, Mistral | BERT, DistilBERT, ELECTRA | T5, ALBERT, XLNet, mT5 |

Two rows in that table matter more than the rest in day-to-day work. The encoding row, because it determines what you have to ship and what you can swap. And the unknown-token row, because it is the only place where one of these algorithms can lose information that the others keep.

## Choosing between them

Start with the honest answer: you almost never choose. You pick a model, and the tokenizer arrives welded to it. The previous lesson's rule stands, and it is the most important sentence in this section: **pin the tokenizer to the model checkpoint and version them together.**

When you are genuinely training from scratch, or building a domain tokenizer, the differences narrow more than the theory suggests:

**At scale, the gap closes.** These distinctions are sharpest on the eighteen-word corpus above, where every slot is precious. Give all three a hundred billion words and fifty thousand slots and their vocabularies overlap heavily, because at that point most of the budget goes on things every algorithm agrees are worth keeping.

**Unigram is the better default when morphology matters.** Multilingual work, agglutinative languages, and anything where you want the vocabulary chosen against an objective rather than accumulated by a greedy loop. Subword regularization is a real advantage if you are training the model too.

**BPE is the better default when throughput matters.** It is the simplest to implement correctly, the fastest to train, and the fastest to encode, and byte-level BPE is the only one of the three with a coverage guarantee that requires no configuration.

**WordPiece is mostly a choice you inherit.** Its scoring rule produces good, morpheme-like vocabularies, and if you are extending or fine-tuning a BERT-family model you use it because the model does.

**Whichever you pick, measure it on your own traffic.** Tokens per character, on your real inputs, in every language you serve. That number is the one that shows up in your bill and your context budget, and it is not predictable from the algorithm name.

## What to carry forward

1. **The three algorithms differ in one question each.** Most frequent pair, strongest association, least missed if deleted. Everything else about them follows from that.
2. **Training direction is not a detail.** BPE and WordPiece grow a vocabulary and can never reconsider. Unigram prunes one and reconsiders on every round, which is why it is the only one with a real objective.
3. **Encoding differs as much as training does.** Rank-order replay, greedy longest match, and Viterbi search are three different algorithms that will disagree on the same word and the same vocabulary.
4. **WordPiece can throw away a whole word.** Byte-level BPE cannot. If silent information loss would be expensive for you, that row of the table is the one to read.
5. **SentencePiece names a library, not a method.** Ask which algorithm it was run with before drawing any conclusion.

Which brings back the prototype and the model swap. The word that went from one token to four did not get harder to understand. It got tokenized by a vocabulary built from a different corpus, by an algorithm answering a different question, and no amount of prompt engineering will put it back together. The fix is to measure the thing that changed.

## Next in this section

- [How to Choose and Evaluate a Tokenizer](/learn/ai-engineering/09-choosing-and-evaluating-a-tokenizer), the last lesson in this section: five shipped tokenizers measured on the same six inputs, what a bigger vocabulary really buys, and the four things you can do when the one you were given does not fit your text.
