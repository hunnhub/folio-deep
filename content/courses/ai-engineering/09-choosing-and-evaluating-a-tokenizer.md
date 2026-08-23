---
title: "How to Choose and Evaluate a Tokenizer"
description: "Five shipped tokenizers measured on the same six inputs, what a bigger vocabulary actually buys, and the four things you can do when the one you were given does not fit your text. Every figure here came out of running the code."
section: "Tokenizers"
order: 11
---

The assistant launched in English and the numbers were boring, which is the correct outcome for a launch. Six weeks later the same product opened in India. Same model, same prompt, same length of message on the screen. Cost per conversation went up by a factor of five, and long conversations started hitting the context limit a third of the way earlier than they used to.

Nothing about the model changed. What changed was how many tokens the same meaning costs.

The previous three lessons took a tokenizer apart. [What Is a Tokenizer?](/learn/ai-engineering/06-what-is-a-tokenizer) laid out the five stages, [How Byte Pair Encoding Builds a Vocabulary](/learn/ai-engineering/07-byte-pair-encoding) built one by hand, and [How WordPiece and Unigram Choose Differently](/learn/ai-engineering/08-wordpiece-and-unigram) compared the three algorithms that do the building. That is all mechanism. This lesson is about the only question that reaches production:

> A tokenizer is not good or bad. It is good or bad *for a corpus*. Nothing about the algorithm, the vocabulary size, or the release year will tell you which, so the only way to know is to measure the tokenizer you were handed against the text you actually have.

By the end of this lesson, you should be able to:

- define characters per token, and explain why it travels between languages when tokens per word does not
- measure the premium a second language pays, and say when that premium is a product problem
- explain why a low token count is sometimes a symptom rather than a win
- say what one doubling of the vocabulary buys, and what it costs, in compression and in parameters
- run a real measurement on your own traffic in a dozen lines of code
- choose between leaving a tokenizer alone, extending it, replacing it, and changing the text you send
- explain what continued pretraining has to do with adding a single token

Everything measured in this lesson was measured by running it. The five tokenizers are the real published artifacts, the vocabulary curve comes from training byte-level BPE eight times, and the repair routes at the end were each executed against a domain corpus. Where a number surprised me, it is called out.

## What good means, in numbers

Three numbers do almost all of the work.

**Token count** is the one you pay for. It is what the meter reads, what fills the context window, and what decides where a long document gets cut. It is also useless for comparison on its own, because it says as much about the length of the text as about the tokenizer.

**Characters per token** is the token count divided into the character count, and it is the number that travels. Higher is better. A modern tokenizer on English prose lands somewhere near four. Two is poor. One means the tokenizer is close to spelling your text out one character at a time, and you are paying by the letter.

**The premium** is the same meaning in two languages, one count divided by the other. This is the number that showed up in the bill in the opening paragraph, and it is the number to take to a product conversation, because it is the only one a person who does not work on tokenizers will immediately understand.

You will also meet **fertility**, which is tokens per word, and which is the metric most papers report. It is a fine measure and it has one structural flaw: it needs a definition of "word", and Chinese, Japanese, Thai and Khmer do not put spaces between words. Fertility on Chinese text is either undefined or quietly wrong depending on how the tool was written. Use characters per token for anything that crosses scripts, and keep fertility for comparing your results against published ones.

Newer work has been filling in what these numbers miss. Single-token retention rate, proposed in 2025, asks a different question: what fraction of ordinary words survive as exactly one token? Two tokenizers can post the same fertility while one keeps a language's common words intact and the other shreds all of them evenly. Multilingual evaluation toolkits now report five or six of these at once. You do not need all of them. You need to know that one number can hide a lot, which the benchmark below is about to demonstrate.

One warning before you look at any of this. **A low token count is not automatically a good token count.** The cheapest possible way to reduce token count is to throw text away, and one of the tokenizers below does exactly that.

## Five tokenizers on the bench

```tokenizer-bench
{
  "label": "Interactive benchmark",
  "title": "Five real tokenizers, six real inputs",
  "instruction": "Pick an input. Every number below was produced by running that exact string through the shipped tokenizer, with special tokens turned off. The first three inputs are the same sentence, so their counts are directly comparable.",
  "engines": [
    {
      "id": "bert",
      "name": "BERT",
      "year": "2018",
      "algorithm": "WordPiece",
      "vocab": "30,522",
      "note": "Lowercased English, built before anyone budgeted for other scripts."
    },
    {
      "id": "gpt2",
      "name": "GPT-2",
      "year": "2019",
      "algorithm": "byte BPE",
      "vocab": "50,257",
      "note": "The first byte-level vocabulary, trained on English web scrapes."
    },
    {
      "id": "xlmr",
      "name": "XLM-R",
      "year": "2019",
      "algorithm": "Unigram",
      "vocab": "250,002",
      "note": "Trained on a hundred languages at once, with no code in the mix."
    },
    {
      "id": "qwen",
      "name": "Qwen 2.5",
      "year": "2024",
      "algorithm": "byte BPE",
      "vocab": "151,665",
      "note": "A modern vocabulary with a large deliberate allocation to Chinese."
    },
    {
      "id": "gpt4o",
      "name": "GPT-4o",
      "year": "2024",
      "algorithm": "byte BPE",
      "vocab": "200,019",
      "note": "The widest general-purpose vocabulary OpenAI has shipped."
    }
  ],
  "samples": [
    {
      "id": "english",
      "caption": "English",
      "title": "A support message in English",
      "spoken": "A support message in English",
      "text": "My order has not arrived yet. Can you help me fix this today?",
      "facts": "61 characters, 13 whitespace-separated words",
      "rows": [
        {
          "engine": "bert",
          "tokens": "15",
          "perToken": "4.07",
          "premium": "1.00x",
          "lost": null,
          "share": 100,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "gpt2",
          "tokens": "15",
          "perToken": "4.07",
          "premium": "1.00x",
          "lost": null,
          "share": 100,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "xlmr",
          "tokens": "15",
          "perToken": "4.07",
          "premium": "1.00x",
          "lost": null,
          "share": 100,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "qwen",
          "tokens": "15",
          "perToken": "4.07",
          "premium": "1.00x",
          "lost": null,
          "share": 100,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "gpt4o",
          "tokens": "15",
          "perToken": "4.07",
          "premium": "1.00x",
          "lost": null,
          "share": 100,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        }
      ],
      "reading": "Five tokenizers, six years apart, thirty thousand slots to two hundred and fifty thousand. On this sentence they all return fifteen. GPT-2 and GPT-4o do not merely tie, they produce the same fifteen pieces."
    },
    {
      "id": "hindi",
      "caption": "Hindi",
      "title": "The same message in Hindi",
      "spoken": "The same message in Hindi",
      "text": "मेरा ऑर्डर अभी तक नहीं आया है। क्या आप आज इसे ठीक करने में मेरी मदद कर सकते हैं?",
      "facts": "80 characters, 19 whitespace-separated words",
      "rows": [
        {
          "engine": "bert",
          "tokens": "43",
          "perToken": "1.86",
          "premium": "2.87x",
          "lost": "3",
          "share": 36,
          "state": "lossy",
          "detail": "3 unknown tokens. The count is low because part of the input was thrown away, not because it was encoded well."
        },
        {
          "engine": "gpt2",
          "tokens": "120",
          "perToken": "0.67",
          "premium": "8.00x",
          "lost": null,
          "share": 100,
          "state": "heavy",
          "detail": "5.5 times the cheapest row. This vocabulary was not built with this kind of input in mind."
        },
        {
          "engine": "xlmr",
          "tokens": "22",
          "perToken": "3.64",
          "premium": "1.47x",
          "lost": null,
          "share": 18,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "qwen",
          "tokens": "73",
          "perToken": "1.10",
          "premium": "4.87x",
          "lost": null,
          "share": 61,
          "state": "heavy",
          "detail": "3.3 times the cheapest row. This vocabulary was not built with this kind of input in mind."
        },
        {
          "engine": "gpt4o",
          "tokens": "24",
          "perToken": "3.33",
          "premium": "1.60x",
          "lost": null,
          "share": 20,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        }
      ],
      "reading": "Same meaning, same length on the page. GPT-2 charges eight times what it charged for English, because Devanagari reaches it as raw UTF-8 bytes it never learned to merge. XLM-R charges 1.5 times."
    },
    {
      "id": "chinese",
      "caption": "Chinese",
      "title": "The same message in Chinese",
      "spoken": "The same message in Chinese",
      "text": "我的订单还没有送到。你今天能帮我解决这个问题吗？",
      "facts": "24 characters, 1 whitespace-separated words",
      "rows": [
        {
          "engine": "bert",
          "tokens": "24",
          "perToken": "1.00",
          "premium": "1.60x",
          "lost": "17",
          "share": 48,
          "state": "lossy",
          "detail": "17 unknown tokens. The count is low because part of the input was thrown away, not because it was encoded well."
        },
        {
          "engine": "gpt2",
          "tokens": "50",
          "perToken": "0.48",
          "premium": "3.33x",
          "lost": null,
          "share": 100,
          "state": "heavy",
          "detail": "3.8 times the cheapest row. This vocabulary was not built with this kind of input in mind."
        },
        {
          "engine": "xlmr",
          "tokens": "14",
          "perToken": "1.71",
          "premium": "0.93x",
          "lost": null,
          "share": 28,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "qwen",
          "tokens": "13",
          "perToken": "1.85",
          "premium": "0.87x",
          "lost": null,
          "share": 26,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "gpt4o",
          "tokens": "17",
          "perToken": "1.41",
          "premium": "1.13x",
          "lost": null,
          "share": 34,
          "state": "fair",
          "detail": "1.31 times the cheapest row."
        }
      ],
      "reading": "Qwen and XLM-R come in under their own English count: Chinese packs more meaning into fewer characters, and a vocabulary that budgeted for it collects the discount. BERT looks cheap only because it deleted seventeen characters."
    },
    {
      "id": "code",
      "caption": "TypeScript",
      "title": "A few lines of TypeScript",
      "spoken": "A few lines of TypeScript",
      "text": "export function toSlug(title: string): string {\n  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, \"-\");\n}",
      "facts": "114 characters",
      "rows": [
        {
          "engine": "bert",
          "tokens": "49",
          "perToken": "2.33",
          "premium": null,
          "lost": null,
          "share": 100,
          "state": "heavy",
          "detail": "1.5 times the cheapest row. This vocabulary was not built with this kind of input in mind."
        },
        {
          "engine": "gpt2",
          "tokens": "43",
          "perToken": "2.65",
          "premium": null,
          "lost": null,
          "share": 88,
          "state": "fair",
          "detail": "1.34 times the cheapest row."
        },
        {
          "engine": "xlmr",
          "tokens": "47",
          "perToken": "2.43",
          "premium": null,
          "lost": null,
          "share": 96,
          "state": "fair",
          "detail": "1.47 times the cheapest row."
        },
        {
          "engine": "qwen",
          "tokens": "32",
          "perToken": "3.56",
          "premium": null,
          "lost": null,
          "share": 65,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "gpt4o",
          "tokens": "34",
          "perToken": "3.35",
          "premium": null,
          "lost": null,
          "share": 69,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        }
      ],
      "reading": "Vocabularies trained after code became a first-class input handle indentation, camel case and punctuation runs as units. XLM-R, trained on a hundred natural languages and no code, does worse here than GPT-2."
    },
    {
      "id": "logs",
      "caption": "JSON log",
      "title": "One line from a service log",
      "spoken": "One line from a service log",
      "text": "{\"ts\":\"2026-03-14T08:21:57.412Z\",\"level\":\"error\",\"svc\":\"checkout-api\",\"trace\":\"b7f2c1d4-90ae-4c33-8f1b-2e5a7d0c9614\",\"msg\":\"upstream timeout\"}",
      "facts": "142 characters",
      "rows": [
        {
          "engine": "bert",
          "tokens": "94",
          "perToken": "1.51",
          "premium": null,
          "lost": null,
          "share": 100,
          "state": "fair",
          "detail": "1.38 times the cheapest row."
        },
        {
          "engine": "gpt2",
          "tokens": "71",
          "perToken": "2.00",
          "premium": null,
          "lost": null,
          "share": 76,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "xlmr",
          "tokens": "84",
          "perToken": "1.69",
          "premium": null,
          "lost": null,
          "share": 89,
          "state": "fair",
          "detail": "1.24 times the cheapest row."
        },
        {
          "engine": "qwen",
          "tokens": "81",
          "perToken": "1.75",
          "premium": null,
          "lost": null,
          "share": 86,
          "state": "fair",
          "detail": "1.19 times the cheapest row."
        },
        {
          "engine": "gpt4o",
          "tokens": "68",
          "perToken": "2.09",
          "premium": null,
          "lost": null,
          "share": 72,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        }
      ],
      "reading": "Every tokenizer does badly. Two characters per token is close to the floor, and the reason is a random UUID, which is incompressible by construction. No vocabulary can learn a string that never repeats."
    },
    {
      "id": "numbers",
      "caption": "Invoice",
      "title": "An invoice line with figures",
      "spoken": "An invoice line with figures",
      "text": "Invoice 88214 dated 2026-03-14: 1275 units at 4.65 each, subtotal 5928.75, tax 1067.18, total 6995.93.",
      "facts": "102 characters",
      "rows": [
        {
          "engine": "bert",
          "tokens": "44",
          "perToken": "2.32",
          "premium": null,
          "lost": null,
          "share": 69,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "gpt2",
          "tokens": "41",
          "perToken": "2.49",
          "premium": null,
          "lost": null,
          "share": 64,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "xlmr",
          "tokens": "42",
          "perToken": "2.43",
          "premium": null,
          "lost": null,
          "share": 66,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        },
        {
          "engine": "qwen",
          "tokens": "64",
          "perToken": "1.59",
          "premium": null,
          "lost": null,
          "share": 100,
          "state": "heavy",
          "detail": "1.6 times the cheapest row. This vocabulary was not built with this kind of input in mind."
        },
        {
          "engine": "gpt4o",
          "tokens": "45",
          "perToken": "2.27",
          "premium": null,
          "lost": null,
          "share": 70,
          "state": "lean",
          "detail": "At or near the cheapest encoding of this input."
        }
      ],
      "reading": "The newest vocabulary is the most expensive one here. Qwen splits every digit into its own token on purpose, trading a longer sequence for arithmetic the model can actually do."
    }
  ],
  "note": "Bar length compares token counts within one input only. Green is at or near the cheapest encoding, gold is expensive, and rust means the tokenizer emitted an unknown token and lost part of the input. Vocabulary sizes are the full sizes reported by each tokenizer."
}
```

## What the benchmark actually said

Five readings, in order of how much they should change what you do.

**On English, the last six years bought nothing.** Five tokenizers, three algorithms, vocabularies from 30,522 to 250,002, and every one of them returns fifteen tokens for that sentence. GPT-2 and GPT-4o do not merely tie, they emit the same fifteen pieces, despite GPT-4o having four times the vocabulary. If your traffic is English prose, tokenizer choice is a solved problem and you should spend your attention somewhere else.

**Everywhere else, the spread is enormous.** The same sentence in Hindi costs 22 tokens with XLM-R and 120 with GPT-2. That is a premium of 1.47 times against 8 times, on identical meaning. Note what does not explain it: GPT-2 has a *larger* vocabulary than BERT, which does better, and all three of the cheap results come from different algorithms. The thing that separates them is what was in the training corpus.

**A low count is sometimes deletion.** BERT reports 43 tokens for the Hindi sentence, well under GPT-2's 120, and three of those tokens are `[UNK]`. On the Chinese sentence it reports 24 tokens, of which 17 are `[UNK]`. It is not encoding the text efficiently. It is discarding most of it and billing you for the rubble. This is the WordPiece failure from the previous lesson, and the benchmark makes clear why it is dangerous in practice: it looks like a good result in every metric that only counts tokens.

**Newer is not automatically cheaper.** On the invoice line, the most expensive tokenizer is the newest one. Qwen 2.5 spends 64 tokens where GPT-2 spends 41, because Qwen splits every digit into its own token, always. That is not an oversight. It is the digit rule from [the pre-tokenizer lesson](/learn/ai-engineering/06-what-is-a-tokenizer), taken to its strictest setting, and it is a deliberate trade of sequence length for arithmetic the model can actually do. If you process invoices, this matters and the direction it matters in depends on whether you need the model to add up the numbers or just to read them.

**On logs, everybody loses.** All five tokenizers land near two characters per token on the JSON log line, which is roughly half what they manage on prose. No vocabulary rescues it. Hold that thought, because the last third of this lesson is about why, and what to do instead.

```lesson-check
{
  "id": "low-count-reading",
  "label": "Read a suspicious result",
  "question": "A tokenizer reports 43 tokens for a sentence where the next-cheapest reports 22, and a third reports 120. You are told the 43 is a reasonable middle result. What should you check first?",
  "options": [
    {
      "id": "a",
      "text": "Whether the 43 includes unknown tokens, by decoding the output and comparing it to the input",
      "feedback": "Correct. A round trip is the only cheap check that distinguishes efficient encoding from silent deletion. Encode, decode, and diff against the original. Byte-level BPE will always come back intact; a vocabulary with an unknown token may not."
    },
    {
      "id": "b",
      "text": "Whether the tokenizer has a large enough vocabulary to cover the script",
      "feedback": "Vocabulary size is the wrong variable. In the benchmark above, the tokenizer with 250,002 entries and the one with 30,522 both handle the sentence, and the one with 50,257 handles it worst of all. Coverage comes from the training corpus."
    },
    {
      "id": "c",
      "text": "Whether the count was measured with special tokens included",
      "feedback": "Worth controlling for, and it is why the benchmark disables them, but it accounts for two or three tokens at most. It cannot explain a gap of this size, and it will not tell you whether text was destroyed."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Cheap and lossy look identical from the outside until you decode.",
  "explanation": "This is the practical form of the unknown-token row from the previous lesson. Any evaluation that only counts tokens will rank a tokenizer that deletes your text above one that encodes it honestly."
}
```

## Vocabulary size is a budget, not a setting

The benchmark raises an obvious question. XLM-R carries 250,002 entries and BERT carries 30,522. What does the extra quarter of a million buy?

The trade has two sides and they pull in opposite directions. A larger vocabulary means shorter sequences, and shorter sequences are cheaper everywhere: less attention to compute, more of your document inside the context window, fewer forward passes to generate the same reply. But the embedding table and the output head both scale linearly with the vocabulary size, so every entry you add costs parameters twice, and those parameters come out of the same budget that would otherwise buy layers. Worse, every additional entry is a string the model sees less often during training.

The next lab isolates that trade by controlling for everything else. Byte-level BPE, trained from scratch eight times on the same corpus, measured on held-out text by a different author.

```vocab-curve
{
  "label": "Interactive measurement",
  "title": "What each doubling of the vocabulary actually buys",
  "instruction": "Step through eight vocabulary sizes. Byte-level BPE was trained from scratch at each size on 1.2 MB of English prose, then measured on 0.7 MB by a different author, so the compression figure is held out rather than memorized. The cost line assumes a 1.2B-parameter model with a width of 2,048.",
  "corpus": "Trained on Moby-Dick, measured on Pride and Prejudice. Same language, different author, no overlap.",
  "chart": {
    "width": 720,
    "height": 300,
    "gainPath": "M 54.0 235.2 L 146.0 181.2 L 238.0 142.9 L 330.0 109.5 L 422.0 80.4 L 514.0 57.2 L 606.0 39.4 L 698.0 38.8",
    "costPath": "M 54.0 252.6 L 146.0 249.3 L 238.0 242.6 L 330.0 229.3 L 422.0 203.3 L 514.0 153.4 L 606.0 61.0 L 698.0 56.7",
    "gainLabel": "Characters per token",
    "costLabel": "Share of the model spent on the vocabulary",
    "baseline": 256,
    "left": 54,
    "right": 698
  },
  "steps": [
    {
      "id": "v512",
      "caption": "512",
      "vocab": "512",
      "actual": null,
      "x": 54.0,
      "gainY": 235.2,
      "costY": 252.6,
      "charsPerToken": "2.004",
      "delta": "the starting point",
      "params": "2.1M",
      "share": "0.2%",
      "docTokens": "49,896",
      "marginal": null,
      "spoken": "Vocabulary of 512",
      "headline": "Barely above characters",
      "detail": "A vocabulary this small is not far from spelling the text out. Two characters per token means sequences roughly half the length of the raw string, and a model that has to spend attention on assembling words."
    },
    {
      "id": "v1024",
      "caption": "1k",
      "vocab": "1,024",
      "actual": null,
      "x": 146.0,
      "gainY": 181.2,
      "costY": 249.3,
      "charsPerToken": "2.536",
      "delta": "+0.532 characters per token over the last doubling",
      "params": "4.2M",
      "share": "0.3%",
      "docTokens": "39,437",
      "marginal": "0.4M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 1,024",
      "headline": "The cheapest doubling you will ever buy",
      "detail": "Doubling to a thousand slots costs two million parameters and returns more compression than any later doubling will. Early merges are the common ones, and the common ones are where the volume is."
    },
    {
      "id": "v2048",
      "caption": "2k",
      "vocab": "2,048",
      "actual": null,
      "x": 238.0,
      "gainY": 142.9,
      "costY": 242.6,
      "charsPerToken": "2.912",
      "delta": "+0.376 characters per token over the last doubling",
      "params": "8.4M",
      "share": "0.7%",
      "docTokens": "34,341",
      "marginal": "1.1M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 2,048",
      "headline": "Still paying for itself",
      "detail": "Another doubling, another clear gain, still under one percent of the model spent on the vocabulary. Nothing about the trade is difficult yet."
    },
    {
      "id": "v4096",
      "caption": "4k",
      "vocab": "4,096",
      "actual": null,
      "x": 330.0,
      "gainY": 109.5,
      "costY": 229.3,
      "charsPerToken": "3.240",
      "delta": "+0.328 characters per token over the last doubling",
      "params": "16.8M",
      "share": "1.4%",
      "docTokens": "30,864",
      "marginal": "2.6M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 4,096",
      "headline": "The gain starts to bend",
      "detail": "The curve is visibly flattening while the cost line is still climbing straight. This is the point where the two stop moving together."
    },
    {
      "id": "v8192",
      "caption": "8k",
      "vocab": "8,192",
      "actual": null,
      "x": 422.0,
      "gainY": 80.4,
      "costY": 203.3,
      "charsPerToken": "3.526",
      "delta": "+0.286 characters per token over the last doubling",
      "params": "33.6M",
      "share": "2.7%",
      "docTokens": "28,364",
      "marginal": "5.9M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 8,192",
      "headline": "Diminishing, clearly",
      "detail": "This doubling returns about half what the first one did, for sixteen times the parameters. The vocabulary is now buying longer and rarer strings."
    },
    {
      "id": "v16384",
      "caption": "16k",
      "vocab": "16,384",
      "actual": null,
      "x": 514.0,
      "gainY": 57.2,
      "costY": 153.4,
      "charsPerToken": "3.754",
      "delta": "+0.228 characters per token over the last doubling",
      "params": "67.1M",
      "share": "5.3%",
      "docTokens": "26,640",
      "marginal": "14.7M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 16,384",
      "headline": "Paying real money for small gains",
      "detail": "Sixty-seven million parameters sit in the embedding table and the output head. That is a fifth of a small model's budget, spent on a fifth of the compression the first doubling gave you."
    },
    {
      "id": "v32768",
      "caption": "32k",
      "vocab": "32,768",
      "actual": null,
      "x": 606.0,
      "gainY": 39.4,
      "costY": 61.0,
      "charsPerToken": "3.929",
      "delta": "+0.175 characters per token over the last doubling",
      "params": "134.2M",
      "share": "10.0%",
      "docTokens": "25,452",
      "marginal": "38.3M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 32,768",
      "headline": "A tenth of the model is now vocabulary",
      "detail": "The classic vocabulary size for a 2020-era model, and on this corpus it is the last doubling that returns anything at all."
    },
    {
      "id": "v65536",
      "caption": "64k",
      "vocab": "65,536",
      "actual": "33,571",
      "x": 698.0,
      "gainY": 38.8,
      "costY": 56.7,
      "charsPerToken": "3.935",
      "delta": "+0.006 characters per token over the last doubling",
      "params": "137.5M",
      "share": "10.2%",
      "docTokens": "25,411",
      "marginal": "52.0M parameters per 0.1 characters per token",
      "spoken": "Vocabulary of 65,536",
      "headline": "The corpus refused the budget",
      "detail": "Asked for 65,536 slots, the trainer produced 33,571 and stopped. It ran out of pairs worth merging. Vocabulary size is not a dial you can turn past what your text supports."
    }
  ],
  "note": "Green is what you gain, gold is what you pay, and the two lines are on their own scales because they are in different units. The shape is the point: compression is logarithmic in vocabulary size and cost is linear."
}
```

Three things fall out of it.

**The return is logarithmic and the cost is linear.** The first doubling, from 512 to 1,024, costs about 0.4M parameters for every extra 0.1 characters per token. The doubling from 16,384 to 32,768 costs 38.3M for the same increment. That is ninety-five times the price for the same benefit, and nothing pathological happened in between. This is just the shape of the curve.

**The corpus can refuse the budget.** Asked for 65,536 entries, the trainer produced 33,571 and stopped. It had run out of pairs worth merging. Vocabulary size is not a dial you can turn past what your text supports, and a tokenizer trained on too little data will quietly hand you a smaller vocabulary than you asked for. A 2025 paper on tokenization training data found the same effect from the other direction: past a certain volume, more training text stops improving the tokenizer at all.

**Nobody knows your right answer from theory, but the field has moved.** "Scaling Laws with Vocabulary" (2024) fit the relationship properly and concluded that most models are under-provisioned: the compute-optimal vocabulary for Llama-2-70B, it argued, was at least 216,000 rather than the 32,000 it shipped with. Shipped models have been moving that way ever since, from 32k in 2023 to 128k in Llama 3, 200k in GPT-4o, and past 256k in Gemma. If you are training from scratch, that literature is where to start. If you are not, this section is here so you can read a spec sheet without being impressed by a large number.

There is one cost that does not appear on the chart. A token that occurred four times in the tokenizer's training corpus still gets a full row in the embedding table, and that row is barely trained. Because the tokenizer corpus and the model corpus are usually not the same text, a vocabulary can contain entries the model has effectively never seen. These are the tokens that produce strange, brittle behavior when someone finally types one, and the larger the vocabulary, the more of them there are. A bigger vocabulary does not only cost parameters. It costs a longer tail of entries nobody has trained.

## Measuring on your own traffic

None of the above tells you what your application costs. Only your traffic does. The procedure is short.

**Sample real requests, not benchmarks.** A few thousand production inputs, drawn across a normal week. Benchmark corpora are clean and yours is not.

**Weight by volume, and split by language and by surface.** A mean over an unweighted pile of samples describes a user who does not exist.

**Report p50 and p95, not the mean.** Truncation is a tail event. The context window is not breached by the average request.

**Count the fixed overhead.** Your system prompt, your tool schemas, and your few-shot examples are paid on every single call, and in a short-turn assistant they are often most of the bill.

**Measure the output too.** Output tokens usually cost several times what input tokens cost, and a language with a high premium pays that premium in both directions.

**Re-run all of it whenever you change models.** This is the check that would have caught the opening scenario before the invoice did.

Here is the whole measurement, in the form I actually ran it:

```python
import statistics
import tiktoken
from tokenizers import Tokenizer

encoders = {
    "gpt-4o": tiktoken.get_encoding("o200k_base").encode,
    "qwen-2.5": lambda s: Tokenizer.from_pretrained("Qwen/Qwen2.5-7B")
    .encode(s, add_special_tokens=False)
    .ids,
}

def report(name, samples):
    """Characters per token, plus the tail that decides truncation."""
    for engine, encode in encoders.items():
        counts = [len(encode(s)) for s in samples]
        chars = sum(len(s) for s in samples)
        counts.sort()
        p95 = counts[int(0.95 * (len(counts) - 1))]
        print(
            f"{name:<12} {engine:<10} "
            f"{chars / sum(counts):5.2f} chars/token   "
            f"p50 {statistics.median(counts):>6.0f}   p95 {p95:>6}"
        )

# One call per language, per surface, weighted the way your traffic is.
report("support/en", english_requests)
report("support/hi", hindi_requests)
```

Two details worth copying. `add_special_tokens=False` is what makes counts comparable across libraries, because otherwise some tokenizers silently add two or three wrapper tokens and others add none. And sorting for p95 rather than reporting a mean is what turns this from a cost estimate into a truncation estimate.

```lesson-check
{
  "id": "vocab-budget-trade",
  "label": "Check the vocabulary trade",
  "question": "A colleague proposes doubling a model's vocabulary from 32,768 to 65,536 to shorten sequences. Which objection is the strongest one to raise first?",
  "options": [
    {
      "id": "a",
      "text": "The compression gain from that doubling is small, while the parameter cost is the largest of any doubling so far",
      "feedback": "Correct. Compression grows logarithmically and cost grows linearly, so late doublings buy the least for the most. In the lab above, the last real doubling cost roughly ninety-five times as much per unit of compression as the first one."
    },
    {
      "id": "b",
      "text": "Larger vocabularies always make the model worse at arithmetic",
      "feedback": "Not a rule. Digit handling is set by the pre-tokenizer's digit policy, which is an independent decision. A large vocabulary with a strict digit rule and a small one with a loose rule are both perfectly possible."
    },
    {
      "id": "c",
      "text": "Doubling the vocabulary would require doubling the training corpus",
      "feedback": "There is a real relationship here, and the lab shows the trainer running out of merges worth making, but there is no doubling rule. The size the corpus supports is something you find by measuring, not by scaling a ratio."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. The question is never whether a bigger vocabulary helps. It is what else those parameters could have bought.",
  "explanation": "Both other options describe real effects. The reason the first one wins is that it applies to every model, is quantifiable before you train anything, and puts the decision where it belongs: against the rest of the parameter budget."
}
```

## When the tokenizer does not fit your domain

Back to the log line, where all five tokenizers landed near two characters per token.

This is the case people reach for tokenizer surgery to fix. It is also the case where measuring first changes the answer completely, so the last lab runs all four options against a real corpus of 600 held-out log lines instead of arguing about them.

```vocab-surgery
{
  "label": "Interactive comparison",
  "title": "Four ways to fix a tokenizer that does not fit",
  "instruction": "600 held-out log lines in one service's format, encoded with Qwen 2.5. The baseline is 99.2 tokens per line. Each route below was actually run against that corpus, and the ranking is not the one most teams expect.",
  "breakdown": {
    "caption": "Where the tokens go in one line",
    "line": "{\"ts\":\"2026-06-05T12:41:03.074Z\",\"level\":\"info\",\"svc\":\"search-indexer\",\"route\":\"/v2/media/upload\",\"status\":200,\"dur_ms\":8314,\"trace\":\"612dd272-d137-41c1-9149-d439536b3216\",\"msg\":\"backlog drained\"}",
    "total": "101 tokens in this line",
    "fields": [
      {
        "name": "trace",
        "literal": "\"trace\":\"612dd272-d137-41c1-9149-d439536b3216\"",
        "gloss": "the request identifier",
        "tokens": "37",
        "share": 100,
        "state": "heavy"
      },
      {
        "name": "ts",
        "literal": "\"ts\":\"2026-06-05T12:41:03.074Z\"",
        "gloss": "the timestamp",
        "tokens": "28",
        "share": 76,
        "state": "heavy"
      },
      {
        "name": "route",
        "literal": "\"route\":\"/v2/media/upload\"",
        "gloss": "the path",
        "tokens": "8",
        "share": 22,
        "state": "fair"
      },
      {
        "name": "dur_ms",
        "literal": "\"dur_ms\":8314",
        "gloss": "the duration",
        "tokens": "8",
        "share": 22,
        "state": "fair"
      },
      {
        "name": "svc",
        "literal": "\"svc\":\"search-indexer\"",
        "gloss": "the service name",
        "tokens": "7",
        "share": 19,
        "state": "lean"
      },
      {
        "name": "msg",
        "literal": "\"msg\":\"backlog drained\"",
        "gloss": "the human-readable message",
        "tokens": "7",
        "share": 19,
        "state": "lean"
      },
      {
        "name": "status",
        "literal": "\"status\":200",
        "gloss": "the status code",
        "tokens": "6",
        "share": 16,
        "state": "lean"
      },
      {
        "name": "level",
        "literal": "\"level\":\"info\"",
        "gloss": "the severity",
        "tokens": "5",
        "share": 14,
        "state": "lean"
      }
    ]
  },
  "routes": [
    {
      "id": "leave",
      "name": "Leave it alone",
      "price": "Free",
      "spoken": "Route one, leave the tokenizer alone",
      "headline": "99.2 tokens per line",
      "result": "1.99 characters per token",
      "state": "fair",
      "get": [
        "Nothing changes, which is the correct outcome most of the time."
      ],
      "pay": [
        "The bill you already have."
      ],
      "breaks": [
        "Nothing."
      ],
      "when": "Almost always. A tokenizer is welded to a model checkpoint, and every other route on this list ends with you retraining something."
    },
    {
      "id": "words",
      "name": "Add your domain words",
      "price": "512 new tokens",
      "spoken": "Route two, add the vocabulary of your domain",
      "headline": "0.6 percent fewer tokens",
      "result": "59,139 tokens, down from 59,507",
      "state": "heavy",
      "get": [
        "The 512 most frequent domain strings the base vocabulary lacked, including service names such as indexer and transcoder.",
        "Almost nothing. The words you recognize were already cheap."
      ],
      "pay": [
        "2.1M new embedding parameters that start life uninitialized.",
        "A round of continued pretraining before the model can use them."
      ],
      "breaks": [
        "Your tokenizer no longer matches the published checkpoint, so every cached prompt, eval baseline and token estimate is now stale."
      ],
      "when": "When your domain really is made of rare words, which log lines and identifiers are not. Measure before you assume it is."
    },
    {
      "id": "compress",
      "name": "Add whatever compresses",
      "price": "512 new tokens",
      "spoken": "Route three, add whichever pieces compress best",
      "headline": "22 percent fewer tokens",
      "result": "77.5 tokens per line, down from 99.2",
      "state": "lossy",
      "get": [
        "A real reduction, because the pieces that compress best are two-digit numbers."
      ],
      "pay": [
        "2.1M new parameters, continued pretraining, and a fresh set of evals."
      ],
      "breaks": [
        "Qwen splits digits one at a time on purpose, because models do arithmetic better that way. Merging them back reverses a decision the model was trained under, and the damage will not appear in the token count."
      ],
      "when": "Rarely, and never without measuring the behavior you were protecting. A cheaper sequence that reasons worse is not a saving."
    },
    {
      "id": "text",
      "name": "Change the text instead",
      "price": "Free",
      "spoken": "Route four, change what you send",
      "headline": "35 percent fewer tokens",
      "result": "38,644 tokens, down from 59,507",
      "state": "lean",
      "get": [
        "The trace identifier costs 32 percent of every token in this corpus and no vocabulary can compress it, because it never repeats.",
        "Drop the field from the prompt, keep it in your logging backend, and the saving lands today."
      ],
      "pay": [
        "One change in a log formatter."
      ],
      "breaks": [
        "Nothing. The model was not reading the UUID anyway."
      ],
      "when": "First. Before any of the other three, on every project, because it is the only route that costs nothing and cannot regress the model."
    }
  ],
  "note": "Green is a route that gains more than it costs, gold is a real cost, and rust marks a change that buys tokens by breaking something the model was trained to rely on. A fifth route, training a purpose-built tokenizer on the domain corpus, saved 21.2 percent, no better than the 512-token patch, and asked for 32,768 slots but could only fill 7,651."
}
```

The ranking is worth stating plainly, because it inverts the usual advice.

Adding the vocabulary of your domain, which is the intuitive fix and the one most often recommended, **saved 0.6 percent**. The service names and error strings were already cheap; they are ordinary English words and every modern tokenizer already has them. Adding the 512 pieces that actually compress best saved 22 percent, but those pieces turn out to be two-digit numbers, so the saving comes from reversing a digit policy the model was trained under. Training a purpose-built tokenizer on the domain corpus asked for 32,768 entries, could only fill 7,651, and saved 21.2 percent, which is no better than the 512-token patch and costs you the entire model.

Deleting one field from the log line **saved 35 percent**, cost nothing, and broke nothing. The trace identifier is a random UUID. It accounts for 32 percent of every token in the corpus, and it is incompressible by construction: a string that never repeats cannot be learned by any vocabulary, at any size, by any algorithm. Keep it in your logging backend, where it is useful. It was never doing anything in the prompt.

That is the general shape of the result, not a quirk of this corpus. Before you change a tokenizer, find out what your tokens are being spent on. If the answer is UUIDs, hashes, base64 blobs, ISO timestamps or repeated JSON keys, the fix is in your serializer, not your vocabulary.

### What extending a vocabulary actually costs

When the measurement does justify it, here is the real bill.

Every token you add is a new row in the embedding matrix and a new column in the output head, and both start uninitialized. The cheap standard trick is to initialize the new row with the mean of the embeddings the *old* tokenizer produced for that same string, which works surprisingly well because it starts the new token roughly where the model already thought that text lived. A 2025 study of more than twenty initialization strategies found that subword-composition methods of this kind beat both plain vocabulary averaging and learned initializers.

Then you owe a phase of continued pretraining, because an initialized embedding is a guess and the model has never once predicted this token. Skipping that step is the most common way a vocabulary extension makes a model worse while the token counts look better.

If you need to move an entire tokenizer rather than a few entries, the state of the art has improved a lot. Training-free transplantation methods reconstruct a donor model's embeddings as sparse combinations of the embeddings the two models share, then apply the same coefficients in the target model's space. It works because pretrained embedding spaces turn out to be approximately alignable on shared tokens, which is a genuinely surprising empirical fact and worth knowing even if you never use it.

And underneath all of it, the operational cost that people forget. The moment you change a tokenizer, it no longer matches the published checkpoint. Every cached prompt, every stored token estimate, every eval baseline and every cost model you built is now stale. The rule from earlier in this section is doing real work here: **pin the tokenizer to the model checkpoint and version them together.**

## What is coming for all of this

There is a serious line of research trying to delete this entire lesson.

The Byte Latent Transformer, published by Meta at the end of 2024, has no tokenizer at all. It reads raw bytes and groups them into patches dynamically, using the entropy of the next byte to decide where a patch should end, so it spends more compute where the text is genuinely hard and less where it is predictable. It matches Llama 3 at scale while improving inference efficiency, and it is far more robust to the misspellings and odd characters that make fixed vocabularies fall over. H-Net, in 2025, went further and learned the chunking end to end rather than deriving it from entropy.

If that line wins, a fixed vocabulary becomes a historical artifact. It has not won yet, and in the meantime every model you can call today has a tokenizer, every bill you receive is denominated in tokens, and every failure in this section is one you can still hit this quarter. It is also worth noticing what those architectures do not remove. They still have to decide where one unit of text ends and the next begins, they still spend more on some scripts than others, and you will still need to know what a page of Hindi costs you. The mechanism changes. The measurement does not.

## A checklist you can run this week

1. Measure characters per token on a real sample of your traffic, split by language and by surface.
2. Compute the premium for every non-English language against your English baseline. Anything above two is a product decision, not a curiosity.
3. Round-trip a sample: encode, decode, diff against the input. This is the only check that catches silent deletion.
4. Look at p95, not the mean, because truncation is a tail event.
5. Price the fixed overhead you pay on every call: system prompt, tool schemas, few-shot examples.
6. Find out what fraction of your tokens go to strings no vocabulary can compress. Identifiers, hashes, timestamps, base64.
7. Check the digit policy if the model has to do arithmetic.
8. Pin the tokenizer to the model checkpoint, and version them together.
9. Re-run all of the above the next time you change models.

```lesson-check
{
  "id": "domain-fix-order",
  "label": "Order the repairs",
  "question": "Your prompts are structured log lines and you are paying about two characters per token. Where should you look first?",
  "options": [
    {
      "id": "a",
      "text": "At which fields the tokens are going, because random identifiers cannot be compressed by any vocabulary",
      "feedback": "Correct. In the lab, the trace UUID and the timestamp together took 65 of the 101 tokens in a single line, and dropping the UUID alone saved 35 percent for free. No tokenizer change came close to that."
    },
    {
      "id": "b",
      "text": "At adding your service names and error strings to the vocabulary",
      "feedback": "That is the intuitive move and it was measured: 512 added domain words saved 0.6 percent. Those words are ordinary English and the tokenizer already handled them cheaply."
    },
    {
      "id": "c",
      "text": "At training a purpose-built tokenizer on your own log corpus",
      "feedback": "Also measured. It saved 21.2 percent, no better than a 512-token patch, could only fill 7,651 of the 32,768 slots requested, and it costs you the ability to use any pretrained model without retraining."
    }
  ],
  "correctOptionId": "a",
  "success": "Right. Read the bill before you rebuild the machine that prints it.",
  "explanation": "The general principle: a tokenizer can only exploit repetition. When your tokens are going to strings that never repeat, the only real fix is to stop sending them."
}
```

## What to carry forward

1. **A tokenizer is good for a corpus, not good in general.** The same five tokenizers were indistinguishable on English and varied by a factor of five on Hindi. Neither result is a property of the tokenizer alone.
2. **Characters per token is the measure that travels.** Fertility needs a definition of a word, and half the world's writing systems do not supply one.
3. **A low token count can be a symptom.** Encode, decode, diff. It is two lines and it is the only check that separates efficiency from deletion.
4. **Vocabulary size is a budget with a linear cost and a logarithmic return.** Late doublings buy almost nothing for almost everything, and the corpus can refuse the budget entirely.
5. **The cheapest fix is usually not a tokenizer fix.** Find out what your tokens are being spent on before you change the thing that counts them.

## Where this section leaves you

The five-times cost increase in the first paragraph was measurable from the day the second language was switched on. It needed no new tooling, no vendor call and no experiment: one representative page of Hindi, one page of English, one token count each, and a division. The reason nobody ran it is that tokenization looks like an implementation detail, and it stops looking like one only after it shows up on an invoice.

That is what these four lessons were for. You now know what a tokenizer does to text, how the three algorithms build one, and how to find out what any of them will cost you on the text you actually have. The next time a token count moves and nothing else did, you will know both where to look and what number to bring back.
