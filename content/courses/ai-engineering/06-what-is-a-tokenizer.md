---
title: "What Is a Tokenizer?"
description: "Open the small program that sits between your text and the model, and follow one string through normalization, pre-tokenization, segmentation, special tokens, and decoding."
section: "Tokenizers"
order: 8
---

Two people report the same bug on the same afternoon.

The first types `café` into a product search and gets the right results. The second types `café` and gets nothing. On screen the two queries are identical. In the screenshots they are identical. Read aloud they are identical.

To a computer they are not. The first person's browser sent the accented letter as one code point, `U+00E9`. The second person's keyboard layout sent two, a plain `e` followed by a combining acute accent at `U+0301`. Everything downstream that compares bytes rather than meaning will treat those as different words, and one of the things downstream is the piece of software that decides which numbers reach the language model.

That piece of software is the **tokenizer**, and it is the subject of this section. It is not part of the neural network. It has no weights, it does no learning at inference time, and it makes decisions the model can never undo. Most of the surprising behavior people attribute to language models is decided here, before the model runs at all.

> A tokenizer is a small, deterministic program that turns text into a sequence of integer IDs the model can look up, and turns those IDs back into text. It is trained once, frozen, and shipped with the model as a single unit.

By the end of this lesson, you should be able to:

- explain why a model cannot accept text and must accept integers instead
- name the five stages a tokenizer runs, in order, and say what each one owns
- describe what normalization changes, and what it destroys
- explain why a leading space is part of a token, and why that causes real bugs
- read a vocabulary as a fixed table with a parameter cost attached to it
- say when `decode(encode(text))` returns the original string and when it does not
- point at the tokenizer, rather than the model, when a specific class of failure appears

This lesson is the anatomy. It covers what a tokenizer is and what each part of it does. The algorithms that build the vocabulary in the first place, Byte Pair Encoding and its relatives, get their own lessons after this one. You do not need them yet.

## The model never sees your text

A transformer is arithmetic. It multiplies matrices, adds vectors, and normalizes the results. There is no branch anywhere inside it that asks whether a character is a letter, and no string comparison it can perform.

The only door into the model is a table called the **embedding matrix**. It has one row per vocabulary entry, and each row is a learned vector. To use a table, you need a row number. That row number is what a token ID is:

```text
"Mira is repainting the sign."
   -> tokenizer
   -> [7912, 374, 4821, 287, 262, 1051, 13]
   -> seven rows of the embedding matrix
   -> seven vectors, which is the only thing the model can process
```

The reverse trip is just as mechanical. The model's last layer produces one score per vocabulary entry, the largest score picks an entry, and the tokenizer turns that entry back into characters. So the tokenizer owns both ends:

```text
encode(text)  -> list of integer IDs
decode(ids)   -> text
```

Two things follow from this, and both matter more than they look.

**The tokenizer is not learned by the model.** Gradient descent updates the embedding rows, but it never updates the vocabulary those rows are indexed by. The vocabulary is built once, before pretraining starts, and then it is frozen. Everything the model knows about the word `repainting` is attached to whichever IDs the tokenizer chose to represent it with, on day one.

**The tokenizer and the model are one artifact.** ID `4821` means something only because a specific model spent its training run learning what row `4821` of its embedding matrix should contain. Load a model with the wrong tokenizer and every ID points at the wrong row. The model does not crash and it does not warn you. It produces fluent, confident, completely unrelated text. If you have ever seen a self-hosted model emit convincing nonsense from the very first token, a mismatched tokenizer is the first thing to check.

```lesson-check
{
  "id": "tokenizer-not-in-the-model",
  "label": "Check the boundary",
  "question": "A team fine-tunes a model, then swaps in a different tokenizer with the same vocabulary size before serving it. What happens?",
  "options": [
    {
      "id": "a",
      "text": "The model produces fluent text that has nothing to do with the input",
      "feedback": "Correct. The shapes still line up, so nothing errors. Every ID now selects a row that was trained for a different string."
    },
    {
      "id": "b",
      "text": "The model raises an error because the tokenizers do not match",
      "feedback": "Nothing checks this. A tokenizer is a separate file, and a matching vocabulary size is all the loading code usually verifies."
    },
    {
      "id": "c",
      "text": "The model adapts after a few requests because it sees the new tokens",
      "feedback": "Inference does not update weights. The embedding rows are fixed, and nothing about serving a request changes what row 4821 contains."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Silent, fluent nonsense is the signature of a tokenizer mismatch.",
  "explanation": "A tokenizer is a contract, not a preference. Pin it to the model checkpoint and version them together."
}
```

## Five stages run in a fixed order

Open any modern tokenizer and you will find the same five stages, in the same sequence. Each one has a narrow job, and each one hands its output to the next.

1. **Normalization.** Rewrite the raw string into one canonical form. This is the only stage allowed to change what the text says.
2. **Pre-tokenization.** Cut the string into chunks and mark where the whitespace went. No later stage may merge across these cuts.
3. **Segmentation.** Look each chunk up in the vocabulary, splitting it into smaller stored pieces when the whole chunk is not there. This is the stage with the famous algorithm behind it.
4. **Post-processing.** Add the special tokens the model's format requires, and build the attention mask.
5. **Decoding.** Run the whole thing backwards, from IDs to a string.

Stages 1 and 5 hold a plain string. Stages 2 and 3 cut text into pieces. Stage 4 frames those pieces for the model. The lab below colors the stages by those three jobs, so the shape of the pipeline stays visible while you walk it.

```tokenizer-pipeline
{
  "label": "Interactive pipeline",
  "title": "Walk one string through all five stages",
  "instruction": "Choose an input, then step through the stages with the rail or the arrows below. Each panel shows what the stage received, what it handed on, and exactly what changed. Blue stages hold a string, green stages cut it into pieces, and the gold stage frames those pieces for the model.",
  "note": "The tokenizer modeled here is a byte-level BPE with Unicode NFC normalization, the family current chat models use. Splits are representative of that family. Token IDs come from a small teaching vocabulary written for this lesson, not from any provider, so treat the numbers as addresses rather than facts.",
  "samples": [
    {
      "id": "prose",
      "title": "Everyday English",
      "input": "Mira repainted the cafe\u0301 sign.",
      "codes": "30 code points. The accented letter is two of them: e (U+0065) followed by a combining acute accent (U+0301).",
      "summary": "A short sentence, typed on a keyboard layout that enters the accent as a separate combining mark. It looks completely ordinary, and it is not.",
      "stages": [
        {
          "kind": "normalize",
          "title": "Normalization",
          "job": "Rewrite the raw string into one canonical form, so two identical-looking inputs stop being two different inputs.",
          "output": {
            "mode": "text",
            "value": "Mira repainted the café sign.",
            "codes": "29 code points. The e and the combining accent were composed into é (U+00E9), a single code point."
          },
          "changed": "One code point disappeared. NFC composed e plus U+0301 into the precomposed é at U+00E9. Everything else is untouched, including the capital M and the full stop.",
          "detail": "This is the only stage allowed to change what the text says, and NFC is a deliberately narrow choice: it applies only Unicode's canonical equivalences, the pairs the standard already declares to be the same character written two ways. Tokenizers from 2018 did far more here. Stage 5 will show what even this restrained version costs."
        },
        {
          "kind": "pretokenize",
          "title": "Pre-tokenization",
          "job": "Cut the string into chunks and record where the spaces went, so no later stage can merge two words into one token.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "Mira", "kind": "chunk" },
              { "label": "Ġrepainted", "kind": "chunk", "leading": true },
              { "label": "Ġthe", "kind": "chunk", "leading": true },
              { "label": "Ġcafé", "kind": "chunk", "leading": true },
              { "label": "Ġsign", "kind": "chunk", "leading": true },
              { "label": ".", "kind": "chunk" }
            ]
          },
          "changed": "One string became six chunks. Each space folded into the chunk that follows it and is drawn as Ġ, the printable stand-in a byte-level tokenizer uses for the space character. The full stop is its own chunk, because punctuation never joins a word here.",
          "detail": "These boundaries are hard walls. Segmentation may split a chunk into smaller pieces, but it may never merge across one, which is what stops the vocabulary from learning a single entry for the phrase the sign. Nothing was thrown away: every space is still in the data, carried by the chunk that follows it, and that is what makes stage 5 possible."
        },
        {
          "kind": "segment",
          "title": "Segmentation",
          "job": "Look each chunk up in the vocabulary, and split it into the largest stored pieces when the whole chunk is not stored.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "M", "kind": "token", "id": "45" },
              { "label": "ira", "kind": "token", "id": "1204" },
              { "label": "Ġrep", "kind": "token", "id": "3318", "leading": true },
              { "label": "aint", "kind": "token", "id": "2071" },
              { "label": "ed", "kind": "token", "id": "276" },
              { "label": "Ġthe", "kind": "token", "id": "262", "leading": true },
              { "label": "Ġcaf", "kind": "token", "id": "7742", "leading": true },
              { "label": "é", "kind": "token", "id": "174" },
              { "label": "Ġsign", "kind": "token", "id": "4136", "leading": true },
              { "label": ".", "kind": "token", "id": "13" }
            ]
          },
          "changed": "Six chunks became ten tokens. Ġthe and Ġsign were stored whole. Mira was not, so it broke into M plus ira. Ġrepainted took three pieces, and Ġcafé split right at the accent, because Ġcaf is in the vocabulary and Ġcafé is not.",
          "detail": "This is the stage people mean when they say tokenization, and it is the one with a real algorithm behind it: BPE, WordPiece, or Unigram, each covered in a later lesson. What matters here is the shape of the result. Every piece is now an integer, and that integer is an address into a fixed table, not a quantity. Token 7742 is not larger, later, or more important than token 45."
        },
        {
          "kind": "postprocess",
          "title": "Post-processing",
          "job": "Add the tokens the model's format requires, and build the mask that says which positions are real.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "<|bos|>", "kind": "special", "id": "1" },
              { "label": "M", "kind": "token", "id": "45" },
              { "label": "ira", "kind": "token", "id": "1204" },
              { "label": "Ġrep", "kind": "token", "id": "3318", "leading": true },
              { "label": "aint", "kind": "token", "id": "2071" },
              { "label": "ed", "kind": "token", "id": "276" },
              { "label": "Ġthe", "kind": "token", "id": "262", "leading": true },
              { "label": "Ġcaf", "kind": "token", "id": "7742", "leading": true },
              { "label": "é", "kind": "token", "id": "174" },
              { "label": "Ġsign", "kind": "token", "id": "4136", "leading": true },
              { "label": ".", "kind": "token", "id": "13" }
            ]
          },
          "changed": "One token nobody typed was added at the front to mark the start of a sequence. The tokenizer also emits an attention mask, one entry per position, all ones here because none of these positions are padding.",
          "detail": "Post-processing is where a tokenizer stops being a text utility and becomes part of a model's interface. For a chat model this stage also inserts the role markers that separate the system prompt from the user turn. Those markers are ordinary rows in the vocabulary carrying extraordinary authority, which is exactly why user text must never be allowed to produce them."
        },
        {
          "kind": "decode",
          "title": "Decoding",
          "job": "Turn a sequence of IDs back into a string, undoing stages 4, 3, and 2 in reverse.",
          "output": {
            "mode": "text",
            "value": "Mira repainted the café sign.",
            "codes": "29 code points. é is U+00E9, not the e plus U+0301 that was actually typed."
          },
          "changed": "The special token was dropped, the ten IDs became their token strings, the strings were concatenated, and every Ġ became a space again. The sentence renders identically to the original. It is not the same byte sequence.",
          "detail": "Stages 2 through 4 are exactly reversible by construction, which is the entire point of the byte-level trick. Stage 1 is not. NFC discarded a code point no reader will miss, but any system that compares the returned string to the original byte for byte will see a mismatch. That is worth knowing before you write that comparison."
        }
      ]
    },
    {
      "id": "code",
      "title": "Indented Python",
      "input": "    return total * 1.08",
      "codes": "23 code points, starting with four spaces (U+0020). The indentation is not decoration; in Python it is syntax.",
      "summary": "One line from inside a function body. Almost everything that makes it valid Python is invisible on screen.",
      "stages": [
        {
          "kind": "normalize",
          "title": "Normalization",
          "job": "Rewrite the raw string into one canonical form, so two identical-looking inputs stop being two different inputs.",
          "output": {
            "mode": "text",
            "value": "    return total * 1.08",
            "codes": "23 code points. Unchanged."
          },
          "changed": "Nothing. NFC has no canonical composition to perform on ASCII, so the line passes through byte for byte.",
          "detail": "The absence of a change is the feature. A normalizer that collapsed runs of whitespace, which several 2018-era tokenizers did, would turn this line into a syntax error before the model ever saw it. Tokenizers built for code and chat are deliberately conservative here, and they give up the ability to unify near-duplicate spellings in exchange."
        },
        {
          "kind": "pretokenize",
          "title": "Pre-tokenization",
          "job": "Cut the string into chunks and record where the spaces went, so no later stage can merge two words into one token.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "ĠĠĠ", "kind": "chunk" },
              { "label": "Ġreturn", "kind": "chunk", "leading": true },
              { "label": "Ġtotal", "kind": "chunk", "leading": true },
              { "label": "Ġ*", "kind": "chunk", "leading": true },
              { "label": "Ġ1", "kind": "chunk", "leading": true },
              { "label": ".", "kind": "chunk" },
              { "label": "08", "kind": "chunk" }
            ]
          },
          "changed": "Seven chunks. Three of the four leading spaces became a whitespace chunk of their own, and the fourth attached to return, because a run of spaces always gives its last space to the word that follows. The number split at the decimal point.",
          "detail": "Two rules are doing quiet work here. The whitespace rule keeps indentation representable while still letting return look like the same word it is everywhere else in the corpus. The digit rule stops the vocabulary from spending thousands of entries on arbitrary numbers, and the price of that saving is that arithmetic gets harder for the model."
        },
        {
          "kind": "segment",
          "title": "Segmentation",
          "job": "Look each chunk up in the vocabulary, and split it into the largest stored pieces when the whole chunk is not stored.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "ĠĠĠ", "kind": "token", "id": "1881" },
              { "label": "Ġreturn", "kind": "token", "id": "471", "leading": true },
              { "label": "Ġtotal", "kind": "token", "id": "2472", "leading": true },
              { "label": "Ġ*", "kind": "token", "id": "1635", "leading": true },
              { "label": "Ġ1", "kind": "token", "id": "220", "leading": true },
              { "label": ".", "kind": "token", "id": "13" },
              { "label": "08", "kind": "token", "id": "2318" }
            ]
          },
          "changed": "Nothing split. All seven chunks were already single vocabulary entries, including the run of three spaces, so the token count equals the chunk count.",
          "detail": "A vocabulary trained on a corpus with a lot of source code learns entries for runs of two, three, four, eight, and sixteen spaces. That one decision is most of the reason current models are dramatically cheaper on Python than models from 2020, whose vocabularies spent a token per space and turned a deeply nested function into a wall of identical IDs."
        },
        {
          "kind": "postprocess",
          "title": "Post-processing",
          "job": "Add the tokens the model's format requires, and build the mask that says which positions are real.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "<|bos|>", "kind": "special", "id": "1" },
              { "label": "ĠĠĠ", "kind": "token", "id": "1881" },
              { "label": "Ġreturn", "kind": "token", "id": "471", "leading": true },
              { "label": "Ġtotal", "kind": "token", "id": "2472", "leading": true },
              { "label": "Ġ*", "kind": "token", "id": "1635", "leading": true },
              { "label": "Ġ1", "kind": "token", "id": "220", "leading": true },
              { "label": ".", "kind": "token", "id": "13" },
              { "label": "08", "kind": "token", "id": "2318" }
            ]
          },
          "changed": "One start token at the front. Eight positions in total for a line of twenty-three characters.",
          "detail": "This is a good moment to notice the ratio. Roughly three characters per token is a typical figure for English prose and for code the vocabulary knows well. That ratio is why token counts are the useful currency: they track the model's actual work, its cost, and its context consumption far better than character counts do."
        },
        {
          "kind": "decode",
          "title": "Decoding",
          "job": "Turn a sequence of IDs back into a string, undoing stages 4, 3, and 2 in reverse.",
          "output": {
            "mode": "text",
            "value": "    return total * 1.08",
            "codes": "23 code points. Identical to the input, byte for byte."
          },
          "changed": "Everything came back exactly: all four leading spaces, the single spaces around the operator, and the decimal point, all in their original positions.",
          "detail": "This round trip is lossless precisely because stage 1 did nothing. That is the bargain a byte-level tokenizer offers. Give up normalization, and you get a guarantee that decoding an encoding returns the original text unchanged for any input at all, including byte sequences that are not valid UTF-8. For anything that generates code or edits files, that guarantee is not a nicety."
        }
      ]
    },
    {
      "id": "order",
      "title": "An order confirmation",
      "input": "Order #A7X-9931 shipped 🚚",
      "codes": "25 code points and 28 UTF-8 bytes. The truck is a single code point (U+1F69A) that costs four bytes on its own.",
      "summary": "Ordinary product text: a capital, a symbol, an identifier that mixes letters with digits, and an emoji. None of it is unusual, and all of it is expensive.",
      "stages": [
        {
          "kind": "normalize",
          "title": "Normalization",
          "job": "Rewrite the raw string into one canonical form, so two identical-looking inputs stop being two different inputs.",
          "output": {
            "mode": "text",
            "value": "Order #A7X-9931 shipped 🚚",
            "codes": "25 code points. Unchanged."
          },
          "changed": "Nothing. There is no canonical composition to apply here. Notice what also did not happen: Order was not lowercased, the # was not stripped, and the emoji was not replaced by a placeholder.",
          "detail": "Every one of those non-events is a normalization decision that some tokenizer somewhere makes differently. The next lab puts four normalizers side by side on inputs like this one, so you can see which choices are free and which are permanent."
        },
        {
          "kind": "pretokenize",
          "title": "Pre-tokenization",
          "job": "Cut the string into chunks and record where the spaces went, so no later stage can merge two words into one token.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "Order", "kind": "chunk" },
              { "label": "Ġ#", "kind": "chunk", "leading": true },
              { "label": "A", "kind": "chunk" },
              { "label": "7", "kind": "chunk" },
              { "label": "X", "kind": "chunk" },
              { "label": "-", "kind": "chunk" },
              { "label": "993", "kind": "chunk" },
              { "label": "1", "kind": "chunk" },
              { "label": "Ġshipped", "kind": "chunk", "leading": true },
              { "label": "Ġ🚚", "kind": "chunk", "leading": true }
            ]
          },
          "changed": "Ten chunks from what a human reads as four words. The order number alone produced five of them, because the pre-tokenizer breaks the run every time it crosses between letters, digits, and punctuation.",
          "detail": "This is the mechanism behind a complaint you will hear often: identifiers, SKUs, hashes, and UUIDs are expensive. They are expensive because they are exactly the strings a pre-tokenizer is designed to shatter. A UUID is not a word, and no amount of vocabulary training will make it one."
        },
        {
          "kind": "segment",
          "title": "Segmentation",
          "job": "Look each chunk up in the vocabulary, and split it into the largest stored pieces when the whole chunk is not stored.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "Order", "kind": "token", "id": "6208" },
              { "label": "Ġ#", "kind": "token", "id": "1303", "leading": true },
              { "label": "A", "kind": "token", "id": "32" },
              { "label": "7", "kind": "token", "id": "22" },
              { "label": "X", "kind": "token", "id": "55" },
              { "label": "-", "kind": "token", "id": "12" },
              { "label": "993", "kind": "token", "id": "8395" },
              { "label": "1", "kind": "token", "id": "16" },
              { "label": "Ġshipped", "kind": "token", "id": "21112", "leading": true },
              { "label": "Ġ", "kind": "token", "id": "220", "leading": true },
              { "label": "ðŁ", "kind": "token", "id": "9364" },
              { "label": "ļ", "kind": "token", "id": "248" },
              { "label": "ļ", "kind": "token", "id": "248" }
            ]
          },
          "changed": "Thirteen tokens. Nine of them cover the twenty-four ASCII characters. The other four cover the single emoji, because the vocabulary has no entry for it and the tokenizer fell back to the four UTF-8 bytes that spell it.",
          "detail": "Those last four tiles are the byte fallback, and the strange characters are not corruption. A byte-level tokenizer maps each of the 256 possible byte values onto one printable stand-in character, so every byte has a vocabulary entry: F0 becomes ð, 9F becomes Ł, 9A becomes ļ. Any byte sequence at all can therefore be represented, which is why this family of tokenizers never needs an unknown-token placeholder."
        },
        {
          "kind": "postprocess",
          "title": "Post-processing",
          "job": "Add the tokens the model's format requires, and build the mask that says which positions are real.",
          "output": {
            "mode": "pieces",
            "pieces": [
              { "label": "<|bos|>", "kind": "special", "id": "1" },
              { "label": "Order", "kind": "token", "id": "6208" },
              { "label": "Ġ#", "kind": "token", "id": "1303", "leading": true },
              { "label": "A", "kind": "token", "id": "32" },
              { "label": "7", "kind": "token", "id": "22" },
              { "label": "X", "kind": "token", "id": "55" },
              { "label": "-", "kind": "token", "id": "12" },
              { "label": "993", "kind": "token", "id": "8395" },
              { "label": "1", "kind": "token", "id": "16" },
              { "label": "Ġshipped", "kind": "token", "id": "21112", "leading": true },
              { "label": "Ġ", "kind": "token", "id": "220", "leading": true },
              { "label": "ðŁ", "kind": "token", "id": "9364" },
              { "label": "ļ", "kind": "token", "id": "248" },
              { "label": "ļ", "kind": "token", "id": "248" }
            ]
          },
          "changed": "Fourteen positions for a twenty-five character string. Compare that with the eight positions the twenty-three character Python line needed.",
          "detail": "Token counts do not track length, they track familiarity. Text the vocabulary knows well compresses to roughly a quarter of its character count. Text it does not know, which includes identifiers, unusual names, emoji, and most non-English scripts, compresses much less or not at all. The same context window holds very different amounts of meaning depending on what you put in it."
        },
        {
          "kind": "decode",
          "title": "Decoding",
          "job": "Turn a sequence of IDs back into a string, undoing stages 4, 3, and 2 in reverse.",
          "output": {
            "mode": "text",
            "value": "Order #A7X-9931 shipped 🚚",
            "codes": "25 code points. Identical to the input, byte for byte, emoji included."
          },
          "changed": "The four stand-in characters mapped back to the bytes F0 9F 9A 9A, and UTF-8 decoded those as U+1F69A. Everything else concatenated straight back into place.",
          "detail": "One warning that only appears in production. None of those four emoji tokens decodes to valid text on its own, because each carries an incomplete piece of a multi-byte character. Decode a stream token by token and print as you go, and you will print a replacement character in the middle of every emoji. A correct streaming decoder buffers bytes until they form a complete character."
        }
      ]
    }
  ]
}
```

Read the three samples against each other and a pattern appears. The pipeline never gets more complicated, but the *cost* changes enormously depending on how familiar the input is. Familiar English prose compresses well. Code the vocabulary was trained on compresses well. An order number does not compress at all, and an emoji costs four positions to say one thing.

## Stage 1: normalization decides which differences survive

Normalization is the only stage that changes what the text says, so it is the only stage that can be *wrong* in a way you cannot recover from. Four operations show up again and again:

**Unicode normalization.** Unicode allows some characters to be written more than one way. `é` can be one code point or two. NFC picks the composed form, NFD picks the decomposed form, and NFKC and NFKD go further by also unifying *compatibility* variants such as fullwidth digits and the `ﬁ` ligature. This is the operation almost every tokenizer should apply in some form, because the differences it removes are ones no reader can see.

**Case folding.** Lowercasing everything. Halves the number of spellings the vocabulary has to store, and permanently deletes the difference between `US` and `us`, `Polish` and `polish`, `iPhone` and `iphone`.

**Accent stripping.** Removing diacritics after decomposition. Makes `resume` and `résumé` the same word, along with a great deal of French, Spanish, Vietnamese, and Turkish that stops being those languages when you do it.

**Whitespace cleanup.** Turning tabs and newlines into plain spaces, deleting control characters, trimming edges.

The first is nearly free. The other three are not, and the reason modern tokenizers avoid them is worth stating plainly: **BERT-era models classified text, and current models reproduce it.** A classifier that lowercases its input loses a little signal and gains a smaller vocabulary. A generative model that lowercases its input can never write `iPhone` again, because the string was destroyed before it ever reached the training data.

The lab below runs four normalizer configurations over the same four inputs. Watch the reversibility line at the top of each panel as much as the rows.

```normalization-lab
{
  "label": "Interactive comparison",
  "title": "The same four inputs, four different normalizers",
  "instruction": "Switch normalizers and watch what happens to each input. Green means two spellings that meant the same thing were unified. Rust means a distinction a reader would care about is gone and cannot be recovered.",
  "note": "Presets are simplified but faithful to the real configurations they name. The BERT preset is the normalizer half of bert-base-uncased: clean text, handle CJK characters, strip accents, lowercase. Its whitespace pre-tokenizer, which runs later, discards more.",
  "cases": [
    {
      "id": "cafe",
      "title": "Two ways to type the same word",
      "input": "cafe\u0301",
      "codes": "c a f e U+0301 (five code points, accent written separately)",
      "detail": "A combining accent instead of a precomposed letter."
    },
    {
      "id": "iphone",
      "title": "A brand with a capital in the middle",
      "input": "iPhone",
      "codes": "U+0069 U+0050 U+0068 U+006F U+006E U+0065",
      "detail": "Case is content, not formatting."
    },
    {
      "id": "fullwidth",
      "title": "Fullwidth digits from a Japanese form",
      "input": "１２３",
      "codes": "U+FF11 U+FF12 U+FF13 (fullwidth, not ASCII)",
      "detail": "Compatibility variants of 1, 2, and 3."
    },
    {
      "id": "tab",
      "title": "A line indented with a tab",
      "input": "if\tx:",
      "codes": "i f U+0009 x : (the third code point is a tab)",
      "detail": "Layout that a compiler and a diff tool both care about."
    }
  ],
  "presets": [
    {
      "id": "none",
      "title": "No normalization",
      "steps": "Identity. The string is passed through untouched.",
      "used": "GPT-2, GPT-4, Llama 3",
      "summary": "The tokenizer refuses to have an opinion. Whatever bytes arrive are the bytes that get split.",
      "reversible": true,
      "reversibleNote": "Decoding an encoding returns the original string byte for byte, for every possible input.",
      "takeaway": "Doing nothing is a real design choice, and it is the modern default for models that must reproduce their input. The cost is that the tokenizer cannot tell that two identical-looking strings are the same string, so the model has to learn that from data instead, which it does imperfectly.",
      "results": [
        {
          "caseId": "cafe",
          "output": "cafe\u0301",
          "codes": "c a f e U+0301 (still five code points)",
          "verdict": "kept",
          "note": "Both code points survive, so this spelling will produce a different ID sequence than the precomposed one. The two search queries from the top of this lesson stay different all the way to the model."
        },
        {
          "caseId": "iphone",
          "output": "iPhone",
          "codes": "U+0069 U+0050 U+0068 U+006F U+006E U+0065",
          "verdict": "kept",
          "note": "Case is preserved, which is the only way the model can ever write the brand back correctly."
        },
        {
          "caseId": "fullwidth",
          "output": "１２３",
          "codes": "U+FF11 U+FF12 U+FF13",
          "verdict": "kept",
          "note": "The fullwidth digits stay fullwidth. They will not share tokens with 123, so as far as the model is concerned they are a different kind of number."
        },
        {
          "caseId": "tab",
          "output": "if\tx:",
          "codes": "i f U+0009 x :",
          "verdict": "kept",
          "note": "The tab survives as a tab. Any model that has to write code, edit files, or produce a diff needs exactly this."
        }
      ]
    },
    {
      "id": "nfc",
      "title": "Unicode NFC",
      "steps": "Canonical decomposition, then canonical composition.",
      "used": "Many SentencePiece and multilingual setups",
      "summary": "Applies only the equivalences Unicode itself declares canonical: the same character written two ways becomes one way.",
      "reversible": false,
      "reversibleNote": "The exact original code points cannot be recovered, though nothing a reader can see was changed. Byte-exact round trips are already gone at this point.",
      "takeaway": "NFC is the cheapest useful normalization. It removes a class of invisible duplicates without touching anything a human would call meaningful. If you control the tokenizer and your data comes from many different keyboards, this is usually the right floor.",
      "results": [
        {
          "caseId": "cafe",
          "output": "café",
          "codes": "c a f U+00E9 (four code points)",
          "verdict": "unified",
          "note": "The plain e and the combining accent composed into a single é. Both ways of typing the word now produce identical tokens, which is almost always what you want."
        },
        {
          "caseId": "iphone",
          "output": "iPhone",
          "codes": "U+0069 U+0050 U+0068 U+006F U+006E U+0065",
          "verdict": "kept",
          "note": "NFC has no opinion about case. Canonical equivalence is about how a character is encoded, not about which character it is."
        },
        {
          "caseId": "fullwidth",
          "output": "１２３",
          "codes": "U+FF11 U+FF12 U+FF13",
          "verdict": "kept",
          "note": "Fullwidth digits are compatibility variants, not canonical ones. NFC deliberately leaves them alone. NFKC does not, which is the whole difference between the two."
        },
        {
          "caseId": "tab",
          "output": "if\tx:",
          "codes": "i f U+0009 x :",
          "verdict": "kept",
          "note": "Unicode normalization has no whitespace rules at all, so code passes through untouched."
        }
      ]
    },
    {
      "id": "nfkc",
      "title": "Unicode NFKC",
      "steps": "Compatibility decomposition, then canonical composition.",
      "used": "Search pipelines, older SentencePiece configurations",
      "summary": "Everything NFC does, plus the compatibility equivalences: fullwidth forms, ligatures, superscripts, and other typographic variants collapse into their plain counterparts.",
      "reversible": false,
      "reversibleNote": "Compatibility folding is one-way and it changes characters a reader can see, not just how they were encoded.",
      "takeaway": "NFKC unifies aggressively, including differences some applications treat as content. Reach for it when you are matching or searching, and be careful with it when the model has to reproduce its input exactly.",
      "results": [
        {
          "caseId": "cafe",
          "output": "café",
          "codes": "c a f U+00E9 (four code points)",
          "verdict": "unified",
          "note": "Identical to NFC for this input. Compatibility folding is a superset, not a replacement."
        },
        {
          "caseId": "iphone",
          "output": "iPhone",
          "codes": "U+0069 U+0050 U+0068 U+006F U+006E U+0065",
          "verdict": "kept",
          "note": "NFKC does not fold case either. Case folding is a separate operation that people often assume Unicode normalization includes."
        },
        {
          "caseId": "fullwidth",
          "output": "123",
          "codes": "U+0031 U+0032 U+0033 (plain ASCII)",
          "verdict": "unified",
          "note": "The fullwidth digits became ASCII. For a form parser that is a fix. For a model that has to echo a Japanese address back exactly as written, it is a corruption, and the judgement call is yours, not Unicode's."
        },
        {
          "caseId": "tab",
          "output": "if\tx:",
          "codes": "i f U+0009 x :",
          "verdict": "kept",
          "note": "Still no whitespace rules. Note how often the aggressive option leaves the thing you assumed it would break."
        }
      ]
    },
    {
      "id": "bert",
      "title": "BERT uncased",
      "steps": "Clean text, handle CJK, strip accents, lowercase.",
      "used": "bert-base-uncased and its 2018 contemporaries",
      "summary": "The classic aggressive stack. It was designed for a model that reads text to classify it, and never has to write the text back.",
      "reversible": false,
      "reversibleNote": "Case and accents are gone permanently. There is no way to recover iPhone from iphone, or résumé from resume.",
      "takeaway": "This stack made sense for its job and makes no sense for a generative one. It also shows that aggressive is not the same as complete: it destroys case and accents while passing fullwidth digits straight through. Never assume a normalizer covers a category just because it is heavy-handed elsewhere.",
      "results": [
        {
          "caseId": "cafe",
          "output": "cafe",
          "codes": "c a f e (four ASCII code points, accent deleted)",
          "verdict": "destroyed",
          "note": "The accent is gone, and with it the difference between résumé and resume, and between a great deal of French and a garbled version of it."
        },
        {
          "caseId": "iphone",
          "output": "iphone",
          "codes": "U+0069 U+0070 U+0068 U+006F U+006E U+0065",
          "verdict": "destroyed",
          "note": "The model can no longer tell the brand from the common noun, and it can never write the capital P back. This is the concrete reason bert-base-cased exists alongside the uncased version."
        },
        {
          "caseId": "fullwidth",
          "output": "１２３",
          "codes": "U+FF11 U+FF12 U+FF13",
          "verdict": "kept",
          "note": "Unchanged, which surprises most people. BERT's normalizer strips accents and lowercases, but it has no compatibility rules, so fullwidth digits pass right through the most destructive preset here."
        },
        {
          "caseId": "tab",
          "output": "if x:",
          "codes": "i f U+0020 x : (tab replaced with a plain space)",
          "verdict": "destroyed",
          "note": "Clean text replaced the tab with an ordinary space, and BERT's whitespace pre-tokenizer will discard that space in the next stage. Two layers, and the layout is gone before segmentation even starts."
        }
      ]
    }
  ]
}
```

The reversibility line is the one to internalize. Once a normalizer changes a character, no later stage can put it back, and neither can the model. When you are choosing or configuring a tokenizer, the question is not *how much can I unify*. It is **which differences does this application ever need to reproduce**, and everything else is negotiable.

```lesson-check
{
  "id": "normalization-choice",
  "label": "Pick the normalizer",
  "question": "You are building a model that writes commit messages and patches for a code repository. Which normalization setting is safe?",
  "options": [
    {
      "id": "a",
      "text": "None, or at most NFC",
      "feedback": "Correct. The output has to be applied to real files, so every byte of whitespace, case, and punctuation has to survive the round trip."
    },
    {
      "id": "b",
      "text": "NFKC, so that typographic variants stop fragmenting the vocabulary",
      "feedback": "NFKC rewrites characters a reader can see. A patch that changes a fullwidth character to ASCII is a patch that corrupts the file it touches."
    },
    {
      "id": "c",
      "text": "Lowercasing, because identifiers are usually lowercase anyway",
      "feedback": "Usually is not always. A model that cannot emit getUserById or MAX_RETRIES cannot write code in most languages."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Generation work sets the floor at reversible.",
  "explanation": "Reading tasks can afford lossy normalization. Writing tasks cannot, because the output has to be usable as-is."
}
```

## Stage 2: pre-tokenization decides what counts as a word

A merge-based segmenter has no idea what a word is. Given the whole string and no restrictions, it would happily learn a single token for `of the`, then one for `one of the`, and the vocabulary would quietly fill with memorized phrases instead of reusable pieces.

Pre-tokenization prevents that by drawing walls first. Whatever chunks it produces are the largest units segmentation is allowed to consider. Three families cover almost everything in use:

**Whitespace and punctuation splitting.** BERT's approach. Split on whitespace, then peel punctuation off the ends. Simple, and it throws the whitespace away, which is fine for classification and fatal for generation.

**Byte-level regex splitting.** The GPT family's approach. A single regular expression cuts runs of letters, runs of digits, runs of punctuation, and runs of whitespace apart, then every byte is mapped to a printable stand-in character. Nothing is discarded, so the original bytes can always be rebuilt.

**Metaspace.** SentencePiece's approach. Replace every space with the visible character `▁` and then treat the whole input as one unbroken stream. This is the family you want for Japanese, Chinese, and Thai, where there are no spaces to split on in the first place.

The GPT and SentencePiece families share one rule that causes more confusion than any other detail in this lesson: **the space belongs to the word after it.** ` hello` is one chunk, not a space chunk followed by a word chunk. There is a good reason for it. If spaces were separate tokens, half of every sequence would be spaces. Attaching each space to the following word costs nothing extra and keeps the string perfectly recoverable.

It also means the string you type and the string one character to the left of it are different tokens, with different IDs and different learned vectors.

```token-boundary-lab
{
  "label": "Interactive comparison",
  "title": "Five ways to write hello, and what each one costs",
  "instruction": "The middle dot marks a literal space character. Choose a variant and read how the tokenizer splits it, how often the model saw that form during training, and what it means for your prompt.",
  "note": "Splits are representative of a byte-level BPE vocabulary. The middle dot is a reading aid; the actual character in every case is an ordinary space, U+0020.",
  "variants": [
    {
      "id": "bare",
      "title": "No space, lowercase",
      "literal": "hello",
      "spoken": "hello with no leading space",
      "verdict": "One token, but not the usual one",
      "frequency": "uncommon",
      "frequencyNote": "Common enough to earn its own vocabulary entry, and far rarer than the spaced form. In ordinary prose a word almost never appears without a space in front of it.",
      "where": "At the very start of a document, immediately after a newline, or straight after an opening quote or bracket.",
      "consequence": "Fine on its own. It becomes a problem when you assemble a prompt by concatenating strings and accidentally produce this form in the middle of a sentence.",
      "tokens": [{ "label": "hello", "kind": "token", "id": "31373" }]
    },
    {
      "id": "spaced",
      "title": "Leading space, lowercase",
      "literal": "·hello",
      "spoken": "hello with a leading space",
      "verdict": "One token, and the one the model knows best",
      "frequency": "common",
      "frequencyNote": "By a wide margin the most frequent of the five. Nearly every occurrence of the word inside a sentence takes this shape.",
      "where": "Everywhere in running text. This is the default form of any English word that is not starting a line.",
      "consequence": "Nothing to watch out for. When a model writes this word, this is the token it emits, and the space arrives as part of it.",
      "tokens": [{ "label": "Ġhello", "kind": "token", "id": "23748", "leading": true }]
    },
    {
      "id": "capital",
      "title": "Leading space, capitalised",
      "literal": "·Hello",
      "spoken": "Hello with a leading space and a capital H",
      "verdict": "One token, entirely separate from the lowercase one",
      "frequency": "common",
      "frequencyNote": "Frequent enough for its own entry, because greetings and sentence starts are everywhere. Its vector is learned independently of the lowercase form.",
      "where": "Sentence starts, greetings, dialogue, and headings.",
      "consequence": "The model does not get capitalisation for free. It learned that Ġhello and ĠHello behave similarly by seeing both used the same way, not because the tokenizer told it they were related.",
      "tokens": [{ "label": "ĠHello", "kind": "token", "id": "18435", "leading": true }]
    },
    {
      "id": "shouting",
      "title": "Leading space, all caps",
      "literal": "·HELLO",
      "spoken": "HELLO in all capitals with a leading space",
      "verdict": "Two tokens, because shouting is rare",
      "frequency": "uncommon",
      "frequencyNote": "Rare enough that the vocabulary does not spend a whole entry on it, so the word breaks into pieces that the model then has to reassemble.",
      "where": "Headings, log levels, constants, acronyms, and angry reviews.",
      "consequence": "All-caps text costs noticeably more tokens than the same words in lower case. If you shout at a model in a long prompt, you are paying for it twice: once in money and once in context.",
      "tokens": [
        { "label": "ĠHE", "kind": "token", "id": "31300", "leading": true },
        { "label": "LLO", "kind": "token", "id": "3069" }
      ]
    },
    {
      "id": "trailing",
      "title": "Trailing space at the end",
      "literal": "hello·",
      "spoken": "hello followed by a trailing space",
      "verdict": "Two tokens, and the second one is trouble",
      "frequency": "rare",
      "frequencyNote": "A word followed by a bare space token is unusual in training text, because a space is normally absorbed by whatever word comes next. This sequence mostly appears at the ragged end of a truncated document.",
      "where": "Almost always accidental: a prompt template, a join, or an f-string that left a space on the end.",
      "consequence": "The model now has to continue from a position it barely saw during training, and the natural next tokens all begin with a space themselves, so it has to choose between a double space and an unusual continuation. Quality drops for reasons nothing in the prompt text explains.",
      "tokens": [
        { "label": "hello", "kind": "token", "id": "31373" },
        { "label": "Ġ", "kind": "token", "id": "220" }
      ]
    }
  ],
  "scenario": {
    "title": "The prompt that ends with a space",
    "body": "A template builds each request as \"Q: {question}\\nA: \" and the trailing space after the colon looks like tidy formatting. It is not. The model is now being asked to continue after a lone space token, a position that is rare in its training data, while every reasonable continuation is a token that already carries its own leading space. Answers get shorter, occasionally start with a double space, and degrade in a way that leaves no trace in the prompt, because a trailing space is invisible on screen and survives copy and paste.",
    "fix": "End the prompt at the colon and let the model produce the space itself as the first character of its first token. When you genuinely have to complete a partial word, look up token healing, which re-tokenizes across the boundary instead of trusting a split the tokenizer never intended."
  }
}
```

The same rule explains a whole family of small mysteries. Why a model sometimes repeats a space. Why a few-shot prompt behaves differently after you reformat it. Why stripping whitespace from user input before building a prompt is worth doing deliberately rather than by accident.

## Stage 3: the vocabulary is a table someone trained

The vocabulary is a fixed list of strings with an integer assigned to each. It was not written by a linguist. It was produced by an algorithm that counted patterns in a training corpus and kept the ones that paid for themselves.

Real vocabularies are in the tens to hundreds of thousands of entries:

| Tokenizer | Vocabulary size |
| --- | --- |
| BERT base | 30,522 |
| Llama 2 | 32,000 |
| GPT-2 | 50,257 |
| Llama 3 | 128,256 |
| GPT-4o (`o200k_base`) | about 200,000 |

The size is not an aesthetic choice. It is a budget, and it comes with two bills.

The first is the embedding matrix, which holds one vector per entry. Its size is the vocabulary multiplied by the model's hidden dimension:

| Model | Vocabulary | Hidden size | Embedding parameters | Share of the model |
| --- | --- | --- | --- | --- |
| GPT-2 small | 50,257 | 768 | 38.6M | about 31% of 124M |
| Llama 3 8B | 128,256 | 4,096 | 525M | about 6.5% of 8B |

That table explains a decade of tokenizer design in two rows. In 2019, a 128,000-entry vocabulary would have consumed most of a small model's parameter budget on a lookup table. In 2026, half a billion parameters is a rounding error inside an 8-billion-parameter model, and spending them to make every sequence shorter is an obvious trade. Vocabularies grew because models grew.

The second bill is paid at every generation step. The output layer produces one score per vocabulary entry, then a softmax turns those scores into probabilities. A larger vocabulary means a wider final matrix multiplication and a wider softmax, on every single token the model emits.

Two things about IDs are worth being blunt about, because both are common misconceptions:

**An ID is an address, not a quantity.** Token 50,000 is not larger, later, rarer, or more advanced than token 12. The number is a row index. Nothing about the arithmetic of the number carries meaning.

**A token is not a unit of meaning.** `ira` is a token because the pattern paid for itself statistically, not because it means anything. Some tokens line up neatly with morphemes and many do not. The vocabulary is a compression scheme that turned out to be a useful interface, not a theory of language.

## Stage 4: post-processing adds the tokens nobody typed

By the end of stage 3 every ID in the sequence came from something a person wrote. Stage 4 adds the ones that did not, and three things happen here.

**Special tokens go in.** A sequence-start marker at the front, often an end marker at the back. For a chat model, this stage also wraps each turn in the role markers the model was trained to expect: one pair around the system prompt, one around the user turn, and one that opens the assistant turn so the model knows the next thing written is its own.

**The attention mask is built.** One entry per position, marking which positions hold real content and which are padding added to make a batch rectangular. The model reads the mask and skips the padding.

**Segments are joined.** For models that take two pieces of text at once, a question and a passage for example, this stage inserts the separator between them and labels which segment each position belongs to.

Nothing here is clever. It is bookkeeping, and it is the part of the tokenizer that is specific to one model's format rather than to text in general. It is also where the security problem lives.

### Special tokens are ordinary rows with extraordinary authority

Those role markers are how a model knows which instructions carry authority. They are also just strings in a table, sitting in the same vocabulary as `the` and `ing`. If user-supplied text can be tokenized *as* one of those markers, a user can forge a role boundary and write their own system prompt inside your message field.

This is why serious tokenizer libraries refuse by default. In `tiktoken`, encoding text that contains a special-token string raises an error unless you explicitly pass `allowed_special`. The safe rule for application code is short:

> Tokenize user content with special-token parsing disabled. Add the role markers yourself, in your own code, after the user's text has already become ordinary tokens.

## Stage 5: decoding is not quite the inverse of encoding

Two round trips look symmetrical and are not.

`decode(encode(text))` returns the original text exactly, provided normalization did nothing and the tokenizer is byte-level. That is a real guarantee, and it covers every character, in every script, that a user can type. The byte-level design can even carry byte sequences that are not valid UTF-8, though getting those back out means decoding to bytes rather than to a string.

`encode(decode(ids))` does **not** reliably return the original IDs. Many different token sequences spell the same string. `hello` could be one token, or `hel` plus `lo`, or five single-character tokens. All of them decode to the same five characters, but only one is the sequence the encoder would have produced. The mapping from text to IDs is a function; the mapping from IDs back is many-to-one.

That asymmetry has practical teeth:

**Streaming needs a buffer.** A single token can carry an incomplete piece of a multi-byte character, as the emoji in the pipeline lab did. Decode and print one token at a time and you will emit replacement characters mid-word. Accumulate bytes and flush only complete characters.

**Truncation must happen in token space.** Cutting a prompt at a character count can slice a multi-byte character in half and can also produce a token boundary the tokenizer would never have chosen. Count and cut with the model's own tokenizer.

**Do not estimate token counts from characters.** The rule of thumb that four characters make a token holds for English prose and falls apart everywhere else. If a number is going into a budget, a rate limit, or a context check, get it from the tokenizer.

```lesson-check
{
  "id": "round-trip-direction",
  "label": "Check the round trip",
  "question": "Which statement is true for a byte-level tokenizer with no lossy normalization?",
  "options": [
    {
      "id": "a",
      "text": "decode(encode(text)) always returns text, but encode(decode(ids)) may return different ids",
      "feedback": "Correct. Text has one canonical encoding, while a given string can be spelled by many different valid token sequences."
    },
    {
      "id": "b",
      "text": "Both round trips are exact, because the mapping is a bijection",
      "feedback": "It is not a bijection. Several token sequences decode to the same string, and the encoder only ever produces one of them."
    },
    {
      "id": "c",
      "text": "Neither round trip is reliable, because tokenization is lossy by nature",
      "feedback": "Byte-level tokenization is lossless in the text-to-IDs-to-text direction. That is precisely why the byte-level trick exists."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. The guarantee runs in one direction only.",
  "explanation": "Keep the text as your source of truth and re-encode when you need IDs, rather than treating a token sequence as canonical."
}
```

## Where the abstraction leaks

Every one of these is a tokenizer effect, not a reasoning failure. Recognizing them saves a lot of time that would otherwise go into prompt engineering against the wrong problem.

**Counting letters.** Ask how many `r`s are in `strawberry` and the model is working from three or four tokens, not ten letters. It never saw the word spelled out. It has to recall the spelling from context, which is a genuinely harder task than the question sounds.

**Arithmetic on long numbers.** `1.08` arrived as three tokens, and a nine-digit figure arrives in groups. Digit grouping is a large part of why multi-digit arithmetic is unreliable and why the same model is inconsistent across numbers of different lengths.

**Rhyme, anagrams, and wordplay.** Same mechanism. The model is manipulating pieces whose internal letters it can only infer.

**Cost and context in other languages.** The same sentence in a language under-represented in the tokenizer's training corpus takes noticeably more tokens than its English equivalent. That is more money, more latency, and less content fitting into the same context window, for the same meaning. It is a fairness problem, not only a billing one.

**Prompt drift from invisible characters.** Trailing spaces, non-breaking spaces pasted from a document, and smart quotes substituted by an editor all change the token sequence without changing anything on screen.

**Silent truncation damage.** Cutting at a character boundary can produce a token split the model has effectively never seen at the seam.

None of these are fixed by asking the model to try harder. They are fixed by changing what reaches the tokenizer, or by doing the work outside the model.

## What to carry forward

The tokenizer is the layer everybody skips and then debugs later. Four rules cover most of the trouble:

1. **Pin the tokenizer to the model.** Same version, same file, deployed together. A mismatch produces fluent nonsense, not an error.
2. **Count tokens with the real tokenizer.** Never with a character heuristic, and never with a different model's tokenizer.
3. **Never let user text be parsed as special tokens.** Add role markers in your own code, after the user's text is already tokenized.
4. **When output breaks in a way the model should not get wrong, check stage 1 and stage 2 first.** Case, accents, whitespace, and boundaries are decided before the model runs.

Which brings back the two search queries from the beginning. The fix was not a better model and not a better prompt. It was one line of Unicode normalization applied to the query before it reached the tokenizer, so that both spellings of `café` became the same four code points and therefore the same token IDs. The second user's search had been failing not because anything misunderstood them, but because nothing in the pipeline had ever been told those two strings were the same word.

That is what a tokenizer is: a short, unglamorous program that decides what the model is even able to see.

## Next in this section

The next lessons open stage 3, the one this lesson deliberately treated as a lookup:

- **Byte Pair Encoding**, the merge-counting algorithm that builds most modern vocabularies, trained step by step on a small corpus you can follow by hand.
- **WordPiece and Unigram**, the two alternatives, and what each one optimizes that BPE does not.
- **Choosing, extending, and evaluating a tokenizer** for a real application, including domain vocabularies and the cost of adding tokens to a trained model.
