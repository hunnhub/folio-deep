---
title: "Why Language Models Use Tokens Instead of Words or Characters"
description: "Compare character, word, byte, and subword representations, then see why many language models use variable-size token pieces as a practical engineering tradeoff."
section: "Introduction"
order: 2
---

The previous lesson followed text into a language model as token IDs. That description leaves an important design question unanswered. Why introduce tokens at all? A computer could assign an ID to every character. It could also assign an ID to every word.

Both choices work. Both also create a different problem.

A character vocabulary stays small, but ordinary sentences become long sequences. A whole-word sequence stays short, but the vocabulary grows without a clean boundary and still cannot contain every name, spelling, code identifier, or newly invented word. Many language models therefore use **variable-size pieces** that can be as small as a byte or character fragment and as large as a common word.

That choice is usually called **subword tokenization**. It is not magic, and it is not the one perfect solution. It is a practical compromise between two kinds of pressure:

> **Smaller units reduce vocabulary pressure. Larger units reduce sequence pressure. A useful tokenizer balances both for the model's actual data and tasks.**

By the end of this lesson, you should be able to:

- explain why model inputs must become integer IDs
- compare character, byte, whole-word, and subword representations
- describe the vocabulary-size versus sequence-length tradeoff
- trace a simplified Byte Pair Encoding, or BPE, training loop
- explain why a new word can be represented without claiming that the model understands it
- distinguish BPE and WordPiece from SentencePiece as a toolkit
- identify tokenization effects on context capacity, latency, cost, code, emoji, and multilingual text

We will not open the embedding matrix, attention heads, or full tokenizer-training pipeline yet. The goal is to understand the representation contract that sits between text and the model.

```lesson-figure
{
  "src": "/learn-assets/ai-engineering/tokenization/token-unit-packing-workshop-v1.webp",
  "alt": "Three hand-drawn courier mascots feed one machine in different ways: one sorts a very long trail of tiny pieces, one struggles with a few oversized rigid crates including a misshapen crate, and one assembles a compact train from reusable medium blocks.",
  "caption": "Three packing rules expose the tradeoff. Tiny pieces fit everything but make a long train. Whole-word crates make a short train until an unfamiliar crate does not fit. Reusable middle-sized blocks stay flexible without expanding every sentence into its smallest parts.",
  "width": 1536,
  "height": 1024,
  "tone": "ochre"
}
```

## Text must cross a numerical boundary

A user sees this:

```text
Mira is repainting the café sign.
```

The model receives a sequence of numbers. A tokenizer owns the reversible mapping between those two representations:

```text
text
  -> token pieces
  -> vocabulary IDs
  -> model vectors
```

For a deliberately fictional tokenizer, one part of the mapping might look like this:

```text
["Mira", " is", " repaint", "ing"]
      -> [7912, 374, 4821, 287]
```

Those numbers have no arithmetic meaning. ID `7912` is not greater, wiser, or more noun-like than ID `287`. Each ID is an address for one entry in a fixed vocabulary. The model looks up a learned vector for that entry and processes the resulting vector sequence.

Tokenization must therefore satisfy two basic requirements:

1. **Coverage:** it must represent the text the application sends.
2. **Efficiency:** it should avoid wasteful vocabulary and unnecessarily long sequences.

Coverage explains why strict whole-word vocabularies are fragile. Efficiency explains why using the smallest possible pieces is not automatically best.

## Put the three packing rules side by side

The lab below uses a toy vocabulary, not a real provider tokenizer. Its purpose is to make the tradeoff visible. `SPACE+` means the displayed piece begins with a space. In a production tokenizer, the exact boundaries, whitespace notation, normalization, and IDs will differ.

```token-unit-lab
{
  "label": "Interactive representation lab",
  "title": "Pack the same text three different ways",
  "instruction": "Choose a sample, then switch among characters, whole words, and subword tokens. Compare coverage, vocabulary pressure, and the number of model positions.",
  "note": "Illustrative teaching splits only. SPACE marks a literal space, SPACE+word marks a piece containing a leading space, and ZWJ marks Unicode's zero-width joiner. These are not outputs from a named model tokenizer.",
  "examples": [
    {
      "id": "familiar",
      "title": "Familiar sentence",
      "text": "Mira is repainting the café sign.",
      "note": "A familiar sentence makes whole words look attractive, but repeated endings and accents already hint at reusable smaller pieces.",
      "strategies": [
        {
          "kind": "characters",
          "title": "Characters",
          "verdict": "Tiny vocabulary, long road",
          "pieces": ["M", "i", "r", "a", "SPACE", "i", "s", "SPACE", "r", "e", "p", "a", "i", "n", "t", "i", "n", "g", "SPACE", "t", "h", "e", "SPACE", "c", "a", "f", "é", "SPACE", "s", "i", "g", "n", "."],
          "vocabulary": "Letters, punctuation, spaces, and other base symbols can fit in a relatively small inventory.",
          "newText": "New spellings remain representable because they can be assembled from small units.",
          "compute": "The model must process 33 positions and learn useful patterns across many small steps.",
          "takeaway": "Coverage is excellent, but the sequence spends one position on almost every visible character.",
          "lossy": false
        },
        {
          "kind": "words",
          "title": "Whole words",
          "verdict": "Short sequence, expensive dictionary",
          "pieces": ["Mira", "is", "repainting", "the", "café", "sign", "."],
          "vocabulary": "Every stored spelling and inflection needs its own entry, including repaint, repaints, repainted, and repainting.",
          "newText": "This sentence works only if all seven pieces already exist in the fixed vocabulary.",
          "compute": "The model sees only 7 positions, so relationships cross fewer sequence steps.",
          "takeaway": "Whole words compress this familiar example well, but they move complexity into a large and brittle vocabulary.",
          "lossy": false
        },
        {
          "kind": "subwords",
          "title": "Subword tokens",
          "verdict": "Reusable pieces, moderate sequence",
          "pieces": ["Mira", "SPACE+is", "SPACE+repaint", "ing", "SPACE+the", "SPACE+café", "SPACE+sign", "."],
          "vocabulary": "Frequent words can stay whole while recurring stems, endings, spaces, and punctuation can be reused.",
          "newText": "An unfamiliar inflection can often be assembled from pieces already present in the vocabulary.",
          "compute": "The model sees 8 positions, close to the word sequence without requiring every word form as one entry.",
          "takeaway": "This split gives up the shortest possible sequence to gain far better coverage with a finite vocabulary.",
          "lossy": false
        }
      ]
    },
    {
      "id": "invented",
      "title": "Invented compound",
      "text": "Mira sells glowfinchproof notebooks.",
      "note": "Glowfinchproof is invented. A representation should preserve it even though no training document had to contain that exact word.",
      "strategies": [
        {
          "kind": "characters",
          "title": "Characters",
          "verdict": "Nothing is unknown, but everything is granular",
          "pieces": ["M", "i", "r", "a", "SPACE", "s", "e", "l", "l", "s", "SPACE", "g", "l", "o", "w", "f", "i", "n", "c", "h", "p", "r", "o", "o", "f", "SPACE", "n", "o", "t", "e", "b", "o", "o", "k", "s", "."],
          "vocabulary": "The invented compound needs no special dictionary entry.",
          "newText": "Every letter is available, so the original spelling survives.",
          "compute": "The short sentence expands to 36 positions.",
          "takeaway": "Character coverage is dependable, but a new compound costs many autoregressive and attention positions.",
          "lossy": false
        },
        {
          "kind": "words",
          "title": "Whole words",
          "verdict": "One unknown word breaks the shortcut",
          "pieces": ["Mira", "sells", "[UNK]", "notebooks", "."],
          "vocabulary": "A strict word vocabulary needs glowfinchproof as its own entry or must replace it with an unknown symbol.",
          "newText": "The [UNK] placeholder loses the spelling and internal clues glow, finch, and proof.",
          "compute": "Five positions are compact, but one of them no longer represents the original text.",
          "takeaway": "A very short lossy sequence is not an efficient representation of the user's actual input.",
          "lossy": true
        },
        {
          "kind": "subwords",
          "title": "Subword tokens",
          "verdict": "The new word is built, not discarded",
          "pieces": ["Mira", "SPACE+sells", "SPACE+glow", "finch", "proof", "SPACE+note", "books", "."],
          "vocabulary": "The vocabulary reuses common pieces instead of reserving an entry for every possible compound.",
          "newText": "The exact spelling remains reconstructable from known pieces, even if the full compound is novel.",
          "compute": "Eight positions preserve the sentence with far fewer steps than the character sequence.",
          "takeaway": "Subword coverage does not prove semantic understanding, but it gives the model usable recurring patterns instead of [UNK].",
          "lossy": false
        }
      ]
    },
    {
      "id": "mixed",
      "title": "Urdu, code, and emoji",
      "text": "سلام coder_v2 👩🏽‍💻",
      "note": "The final emoji looks like one symbol, but this toy character view exposes four Unicode code points: woman, skin-tone modifier, zero-width joiner, and laptop.",
      "strategies": [
        {
          "kind": "characters",
          "title": "Characters",
          "verdict": "Small pieces reveal a hard question: what is a character?",
          "pieces": ["س", "ل", "ا", "م", "SPACE", "c", "o", "d", "e", "r", "_", "v", "2", "SPACE", "👩", "🏽", "ZWJ", "💻"],
          "vocabulary": "A Unicode code-point vocabulary is broader than an English alphabet, while a byte vocabulary can stay much smaller.",
          "newText": "The input remains representable, but a user-perceived symbol can span several code points or bytes.",
          "compute": "This short mixed string already occupies 18 code-point positions in the toy view.",
          "takeaway": "Character-level is not one universal definition. Bytes, code points, and grapheme clusters create different sequences.",
          "lossy": false
        },
        {
          "kind": "words",
          "title": "Whole words",
          "verdict": "Whitespace finds three chunks, not three known words",
          "pieces": ["[UNK]", "[UNK]", "[UNK]"],
          "vocabulary": "A word list must anticipate Urdu forms, code identifiers, emoji sequences, punctuation rules, and future conventions.",
          "newText": "Whitespace splitting is not a complete definition of words across scripts, code, or emoji.",
          "compute": "Three positions look efficient only because the original content has collapsed into unknown placeholders.",
          "takeaway": "Word boundaries are a language and data problem, not a free primitive supplied by the computer.",
          "lossy": true
        },
        {
          "kind": "subwords",
          "title": "Subword tokens",
          "verdict": "Fallback pieces preserve mixed input",
          "pieces": ["سلام", "SPACE+coder", "_", "v", "2", "SPACE", "👩", "🏽", "ZWJ", "💻"],
          "vocabulary": "Frequent script-specific pieces can coexist with smaller fallback units for identifiers and emoji sequences.",
          "newText": "A byte-backed design can represent any UTF-8 input without a universal unknown-text token.",
          "compute": "Ten toy positions keep the exact string while allowing common parts to compress when the training data supports them.",
          "takeaway": "The balance depends on the languages and symbols used to train the tokenizer, so efficiency is not equal across users.",
          "lossy": false
        }
      ]
    }
  ]
}
```

The lab reveals why a slogan such as "tokens are between characters and words" is useful but incomplete. A practical tokenizer does not promise that every token is a meaningful subword. It promises a finite mapping that covers input text with a sequence the model can afford to process.

```lesson-check
{
  "id": "unknown-compound-representation",
  "label": "Predict the representation",
  "question": "A strict whole-word tokenizer has never stored glowfinchproof. Why can a byte-backed subword tokenizer still preserve the spelling?",
  "options": [
    {
      "id": "a",
      "text": "It can compose the input from smaller vocabulary pieces",
      "feedback": "Correct. Coverage comes from a fallback inventory that can reconstruct the original byte sequence."
    },
    {
      "id": "b",
      "text": "The model silently adds a new vocabulary row during every request",
      "feedback": "Inference normally uses the tokenizer and model vocabulary fixed for that model. A new request does not retrain both components."
    },
    {
      "id": "c",
      "text": "Every invented English word already exists as one token",
      "feedback": "A finite vocabulary cannot reserve a whole token for every possible new word, name, identifier, or typo."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Open-text coverage comes from composition, not an infinite dictionary.",
  "explanation": "Representing a string is only the first step. Whether the model uses its parts well depends on training and context."
}
```

## Characters solve coverage by spending sequence length

A character-level design begins with a reassuring property: the vocabulary is manageable. If the base units are bytes, the ordinary byte inventory is tiny compared with a language vocabulary. Any UTF-8 text can be decomposed into bytes, so there is no need for a word-level `[UNK]` placeholder.

That makes character and byte models attractive for:

- misspellings and noisy text
- transliteration and pronunciation-sensitive tasks
- source code and identifiers
- languages that a word list represents poorly
- systems that want to remove a learned tokenizer as a separate component

The price is sequence length. A sentence containing six word-like chunks may require dozens of characters and still more UTF-8 bytes. During autoregressive generation, each additional output unit is another prediction step. During dense self-attention, a layer forms relationships across pairs of sequence positions, so its attention work grows quadratically with sequence length in the original Transformer formulation. ([Vaswani et al., 2017](https://papers.nips.cc/paper/2017/file/3f5ee243547dee91fbd053c1c4a845aa-Paper.pdf))

That does **not** mean character or byte models cannot work. ByT5 demonstrated competitive byte-level Transformer models and reported particular robustness to noisy text, spelling, and pronunciation tasks. The paper also describes the central tradeoff: byte sequences are longer, so architecture, parameter allocation, and inference speed must be designed around that fact. ([Xue et al., 2021](https://arxiv.org/abs/2105.13626))

The accurate conclusion is therefore:

> Characters are not too small to learn from. They often provide less compression per model position.

The model can learn that `c`, `a`, and `t` form `cat`. The engineering question is how much model capacity and sequence budget should be spent rebuilding recurring chunks that a tokenizer could have supplied directly.

## Whole words solve sequence length by spending vocabulary

Now move to the other extreme. A word tokenizer might map:

```text
Mira is repainting
```

to three positions. That is excellent compression when every word is already known.

The difficulty is defining a complete word vocabulary.

### Language keeps producing new forms

Names, compounds, inflections, borrowed terms, typos, hashtags, product codes, and versioned identifiers form an open-ended stream. A model that stores each spelling separately cannot stop at a natural final dictionary.

Even a shared stem creates many entries:

```text
repaint
repaints
repainted
repainting
repaintable
repaintability
```

Each whole-word entry needs its own vocabulary ID and learned representation. Rare entries receive fewer training examples, yet they still occupy vocabulary space.

### Whitespace is not a universal word detector

English often makes introductory word splitting look as easy as `text.split(" ")`. Real text includes punctuation attached to words, contractions, scripts without routine spaces between every word, mixed writing systems, emoji sequences, and source code where punctuation is structural.

Unicode defines **grapheme clusters** because one user-perceived character can contain several Unicode code points. It separately defines word-boundary rules, which is evidence that neither "character" nor "word" is a trivial cross-language unit. ([Unicode Standard Annex #29](https://unicode.org/reports/tr29/))

A strict word tokenizer must either:

1. grow a very large vocabulary,
2. replace unseen words with `[UNK]`, or
3. fall back to smaller units.

The third option has already crossed into a hybrid or subword design.

From memory, a whole-word vocabulary is fragile because [written language is open-ended while the model vocabulary is finite](recall:why-whole-words-break).

## Subwords spend a little on both sides

Subword tokenization keeps a fixed vocabulary of variable-length pieces. Frequent sequences can become one token. Less common text falls back to shorter pieces. A well-designed byte-backed scheme can eventually fall back to bytes, preserving arbitrary text.

That gives the tokenizer a compression ladder:

```text
common word       -> one piece when useful
common stem       -> reusable medium piece
common ending     -> reusable small piece
rare name or code -> several smaller pieces
unseen bytes      -> base fallback pieces
```

This idea became influential in neural machine translation because a fixed word vocabulary clashes with open-vocabulary language. Sennrich, Haddow, and Birch showed that rare and unknown words could be encoded as sequences of subword units instead of being discarded behind an unknown-word symbol. ([Sennrich et al., 2016](https://arxiv.org/abs/1508.07909))

Subword pieces can expose useful repetition:

```text
repaint + ing
repaint + ed
paint + er
paint + able
```

But treat those splits as teaching examples, not promises. A tokenizer learns useful string statistics for its objective and corpus. It does not run a linguistics exam before choosing a boundary. A real tokenizer might keep `repainting` whole, split it as `re` + `painting`, or use smaller byte fragments.

This corrects two tempting claims:

- A recurring piece such as `ing` **can** help the model reuse evidence across contexts, but no rule says every grammatical suffix becomes one token.
- Decomposing a new word makes it **representable**. It does not guarantee that the model understands the word's meaning.

OpenAI's `tiktoken` documentation summarizes four useful properties of its BPE design: it is reversible and lossless, works on arbitrary text, compresses byte sequences, and often exposes common subword patterns. ([OpenAI tiktoken](https://github.com/openai/tiktoken)) Those are properties of a particular byte-pair tokenizer family, not a definition that every token in every model must satisfy in the same way.

## How BPE learns a vocabulary

**Byte Pair Encoding**, usually shortened to **BPE**, learns longer pieces by repeatedly merging adjacent units that occur together often in training text.

For a tiny teaching corpus:

```text
paint paint painted painter repaint repaint
```

a simplified training run looks like this:

1. Begin with base units, such as bytes or characters.
2. Count adjacent pairs across the corpus.
3. Choose a frequent pair according to the tokenizer's merge rule.
4. Add the merged pair as a new vocabulary piece.
5. Replace matching pairs in the training representation.
6. Repeat until the chosen vocabulary budget or stopping rule is reached.

One toy path could be:

| Round | Frequent pair | New piece | One affected sequence |
| --- | --- | --- | --- |
| Start | none | base symbols only | `p a i n t` |
| 1 | `i` + `n` | `in` | `p a in t` |
| 2 | `p` + `a` | `pa` | `pa in t` |
| 3 | `in` + `t` | `int` | `pa int` |
| 4 | `pa` + `int` | `paint` | `paint` |
| Later | `paint` + `ed` | `painted` | `painted` |

The exact order depends on the corpus, base representation, pre-tokenization rules, and tie breaking. The table is a mechanism trace, not a claim about a production merge table.

```mermaid
flowchart LR
  A["Raw training text"] --> B["Base bytes or characters"]
  B --> C["Count adjacent pairs"]
  C --> D["Add one selected merged piece"]
  D --> E{"Vocabulary budget reached?"}
  E -->|No| C
  E -->|Yes| F["Freeze vocabulary and merge rules"]
  F --> G["Encode text as piece IDs"]
```

BPE does not keep changing the vocabulary during normal inference. The tokenizer training stage produces a fixed vocabulary and merge configuration. The language model is then trained on IDs from that tokenizer. Sending a new prompt applies the existing rules; it does not add `glowfinchproof` as a fresh model parameter.

```lesson-check
{
  "id": "bpe-merge-mechanism",
  "label": "Trace the training loop",
  "question": "In the simplified BPE loop, what causes a longer piece such as paint to enter the vocabulary?",
  "options": [
    {
      "id": "a",
      "text": "Adjacent smaller pieces are repeatedly selected and merged during tokenizer training",
      "feedback": "Correct. Longer pieces are built from recurring adjacent units under the learned merge procedure."
    },
    {
      "id": "b",
      "text": "A user types the word once during inference",
      "feedback": "Inference applies the frozen tokenizer. It does not normally expand the model vocabulary for each prompt."
    },
    {
      "id": "c",
      "text": "A dictionary declares that paint is semantically important",
      "feedback": "BPE is driven by string statistics and merge rules, not by a human semantic label for each piece."
    }
  ],
  "correctOptionId": "a",
  "success": "Exactly. BPE grows reusable strings before model training, then freezes the mapping.",
  "explanation": "A frequent string can become one token even when it is not a complete word or linguistic morpheme."
}
```

## BPE, WordPiece, Unigram, and SentencePiece are not synonyms

Tokenizer terminology is easy to flatten into one list. Keep the levels separate.

| Name | What it is | Useful first distinction |
| --- | --- | --- |
| BPE | A family of merge-based subword algorithms | Builds longer pieces by merging recurring adjacent units |
| Byte-level BPE | BPE with bytes available as the base alphabet | Can provide lossless fallback coverage for arbitrary UTF-8 text |
| WordPiece | A related learned subword-vocabulary method | Uses a different vocabulary-learning objective and selection rule from basic BPE |
| Unigram language-model tokenization | A probabilistic segmentation method | Starts from many candidate pieces and removes pieces while preserving likely segmentations |
| SentencePiece | A tokenizer toolkit and raw-text training approach | Implements methods including BPE and unigram; it is not merely a third merge algorithm |

The SentencePiece paper introduced a language-independent tokenizer that can train directly from raw sentences rather than requiring text to be split into words first. ([Kudo and Richardson, 2018](https://arxiv.org/abs/1808.06226)) The current SentencePiece project documents support for both BPE and unigram models and preserves whitespace through an explicit symbol in its reversible representation. ([SentencePiece project](https://github.com/google/sentencepiece))

The product name or algorithm label still does not tell you an exact split. The learned vocabulary, training corpus, normalization rules, special tokens, byte fallback, and vocabulary size all matter.

## Tokens are a model-specific contract

The tokenizer and model weights belong together. If model training treated ID `4821` as the piece ` repaint`, sending IDs from another tokenizer would point to unrelated learned vectors.

That leads to several practical rules.

### Never estimate exact usage from word count

Two paragraphs with the same number of visible words can produce different token counts because of language, punctuation, whitespace, code, numbers, emoji, and tokenizer vocabulary. Use the tokenizer associated with the selected model when enforcing context limits or estimating usage.

### Preserve the tokenizer configuration

A model artifact is incomplete without its vocabulary, normalization, special-token definitions, and segmentation rules. Training and inference must reproduce the same text-to-ID contract.

### Inspect the whole string, not one word in isolation

Some tokenizers include a leading space in a piece. Capitalization can change a split. The first word in a string may tokenize differently from the same word after whitespace. Code indentation and repeated punctuation can matter.

### Do not read too much meaning into an ID boundary

A token boundary reflects a learned representation decision. It is not a parse tree, a guarantee of meaning, or a window into a model's private reasoning.

The mapping you must reproduce is [text plus tokenizer configuration to the exact ID sequence expected by the model](recall:tokenizer-model-contract).

## The balance is not equally good for every language

A tokenizer learns from a corpus and a vocabulary budget. If its training data and merge inventory favor some languages, equivalent content in another language may fragment into more pieces. That affects more than a tokenizer screenshot.

More pieces can mean:

- less user content fitting inside a fixed context window
- more autoregressive decoding steps for generated text
- greater latency and usage when a service meters tokens
- longer paths between related parts of the same sentence

Petrov and colleagues measured tokenization-length disparities of up to 15 times for translated equivalent text in the tokenizers they studied, and connected those differences to cost, latency, and usable context. ([Petrov et al., 2023](https://arxiv.org/abs/2305.15425)) Treat that number as a result from their evaluated systems, not a universal multiplier for every model and language.

A broader 2024 study trained 24 monolingual and multilingual models at 2.6 billion parameters and found that tokenizer choice affected downstream quality and training cost. It also found that intrinsic tokenizer metrics such as fertility and parity did not always predict downstream model performance. ([Ali et al., 2024](https://aclanthology.org/2024.findings-naacl.247/))

The engineering lesson is not "choose the tokenizer with the fewest tokens on one sample." It is:

> Evaluate tokenization on the languages, scripts, code, noise, and tasks your users actually provide, then measure the downstream model behavior.

```lesson-check
{
  "id": "multilingual-token-budget",
  "label": "Find the product consequence",
  "question": "Two translations express the same message, but one becomes twice as many tokens under the deployed tokenizer. Which consequence follows most directly?",
  "options": [
    {
      "id": "a",
      "text": "The longer tokenization consumes more of the fixed context budget",
      "feedback": "Correct. Context windows count token positions, so greater fragmentation leaves less room for other content."
    },
    {
      "id": "b",
      "text": "The language with more tokens is automatically understood better",
      "feedback": "Token count alone does not establish downstream understanding or quality."
    },
    {
      "id": "c",
      "text": "The model silently doubles its vocabulary for that request",
      "feedback": "The vocabulary remains fixed. The same text is represented with more entries from that vocabulary."
    },
    {
      "id": "d",
      "text": "The two messages become factually different",
      "feedback": "A representation-length difference does not by itself change the intended facts in the translations."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Tokenizer efficiency becomes a context, latency, and access concern.",
  "explanation": "Quality still requires task evaluation; token count is one engineering signal, not the final score."
}
```

## Six claims worth refusing

### "A token is a word"

Sometimes. A token may also be part of a word, punctuation, whitespace plus text, an emoji fragment, a byte sequence, or a special control symbol.

### "Characters have no meaning, so character models cannot learn language"

False. Character and byte models can learn useful language behavior. They trade tokenizer complexity for longer, more granular sequences.

### "Subwords are always real linguistic units"

False. A learned piece may align with a stem or suffix, but frequency-based boundaries can also cut through units a linguist would keep together.

### "If a new word can be split, the model understands it"

False. Splitting preserves the input and exposes reusable patterns. Meaning still depends on what the model learned and the context supplied now.

### "A larger vocabulary is always better"

False. Larger vocabularies may shorten some sequences, but they consume parameters and can contain rare, poorly trained entries. Vocabulary size, compression, multilingual coverage, and downstream quality must be evaluated together.

### "Every modern language model uses SentencePiece"

False. BPE, byte-level BPE, WordPiece, unigram models, SentencePiece-based implementations, and byte-level model designs all exist. SentencePiece itself can implement more than one segmentation method.

## What an AI engineer should do with this knowledge

You usually do not train a tokenizer when building an application around a hosted model. You still design around its consequences.

1. **Use the matching counter.** Count with the tokenizer or official counting method for the exact model family.
2. **Budget input and output together.** Instructions, examples, retrieved documents, conversation, tool schemas, and generated output compete for token positions.
3. **Test real languages and formats.** Include the scripts, emoji, code, tables, OCR noise, and domain identifiers your product receives.
4. **Chunk on model units when limits matter.** Character or word counts are only rough proxies for a token limit.
5. **Keep original text.** A generated summary or decoded subset should not replace the user's source evidence.
6. **Measure downstream behavior.** A tokenizer with attractive compression can still pair poorly with a model or task.
7. **Treat tokenizer changes as model changes.** Replacing normalization, vocabulary, or merge rules changes every input ID sequence.

```lesson-check
{
  "id": "choose-tokenizer-tradeoff",
  "label": "Make the engineering judgment",
  "question": "A new tokenizer shortens English prompts by 12 percent but fragments the product's main Urdu inputs more heavily. What is the strongest next step?",
  "options": [
    {
      "id": "a",
      "text": "Adopt it because one aggregate token count improved",
      "feedback": "An English-only compression gain does not establish fit for the product's real input distribution."
    },
    {
      "id": "b",
      "text": "Evaluate both tokenizers on representative Urdu and English tasks, including cost, latency, context use, and downstream quality",
      "feedback": "Correct. The product needs evidence across its actual users and outcomes."
    },
    {
      "id": "c",
      "text": "Assume more Urdu tokens must produce better Urdu answers",
      "feedback": "Fragmentation and downstream quality are related through training, but more positions are not automatically better."
    },
    {
      "id": "d",
      "text": "Compare only the vocabulary sizes",
      "feedback": "Vocabulary size alone cannot reveal compression, coverage, fairness, or model quality."
    }
  ],
  "correctOptionId": "b",
  "success": "Exactly. Tokenizer choice is an empirical model-and-product decision.",
  "explanation": "Measure the representation and the behavior it produces across the inputs that matter."
}
```

## Keep the two-pressure model

Language models use numerical IDs because neural networks process vectors, not raw written symbols. The tokenizer decides which reusable text pieces receive those IDs.

Characters and bytes provide broad coverage with long sequences. Whole words provide compact familiar sequences with an open-ended vocabulary problem. Subword tokenizers use variable-size pieces to reduce both pressures without eliminating either one.

The compact model is:

> **Tokenizer design = coverage + sequence efficiency + vocabulary efficiency, evaluated on the model's real data and tasks**

Tokens are not necessarily words. They are not guaranteed meanings. They are the fixed interface through which text reaches a particular model.

The next lesson moves back outside the model call. It asks when an application that uses these token-by-token predictions is merely a chatbot or workflow, and when its control loop makes it an agent.

## References

- [Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909), Rico Sennrich, Barry Haddow, and Alexandra Birch, ACL 2016.
- [Attention Is All You Need](https://papers.nips.cc/paper/2017/file/3f5ee243547dee91fbd053c1c4a845aa-Paper.pdf), Ashish Vaswani et al., NeurIPS 2017.
- [SentencePiece: A Simple and Language Independent Subword Tokenizer and Detokenizer for Neural Text Processing](https://arxiv.org/abs/1808.06226), Taku Kudo and John Richardson, EMNLP 2018.
- [SentencePiece project](https://github.com/google/sentencepiece), Google, accessed August 11, 2026.
- [ByT5: Towards a Token-Free Future with Pre-trained Byte-to-Byte Models](https://arxiv.org/abs/2105.13626), Linting Xue et al., 2021; published in TACL 2022.
- [tiktoken](https://github.com/openai/tiktoken), OpenAI, accessed August 11, 2026.
- [Unicode Standard Annex #29: Unicode Text Segmentation](https://unicode.org/reports/tr29/), Unicode Consortium, accessed August 11, 2026.
- [Language Model Tokenizers Introduce Unfairness Between Languages](https://arxiv.org/abs/2305.15425), Aleksandar Petrov et al., 2023.
- [Tokenizer Choice For LLM Training: Negligible or Crucial?](https://aclanthology.org/2024.findings-naacl.247/), Mehdi Ali et al., Findings of NAACL 2024.
