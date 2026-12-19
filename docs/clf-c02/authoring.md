# CLF-C02 guide: how to write a lesson

The contract for every lesson after the pilot. Lessons 00 and 01 are the standard: read both in full before writing, and match their voice, depth and shape. The plan and each lesson's brief are in `curriculum.md`.

## Who reads it

Deepak, a software engineer who has never used AWS, studying for the exam on 31 December 2026 with about two hours a day. He wants to understand, not memorize: every fact comes with the reason behind it, every term is defined before it is used, and every section leaves him able to answer the questions the exam asks about it. He reads the lesson once, then sits its practice set in the exam room.

## Voice

- Teach in friendly, plain sentences, like a good senior colleague explaining at a whiteboard. Open sections with a concrete situation (a shop, a startup, a bank), then name the idea it shows.
- Short paragraphs, one idea each. Bold a term where it is defined, and nowhere else.
- Use AWS's exact wording for anything the exam quotes by name: the six advantages, the six pillars, the CAF perspectives, the 7 Rs, service names as they appear in exam guide v1.3.
- Never write an em dash or an en dash. Use a comma, a colon, parentheses or a new sentence. Ranges are "2 to 4".
- No exclamation marks, no hype, no filler: never "in this lesson", "let's dive in", "it's worth noting", "seamless", "robust", "leverage". The checker refuses them.
- Say why each wrong answer is wrong. That is where most of the exam's points are.

## Facts

- The exam guide v1.3 (link in `curriculum.md`) decides what is in scope. Teach the task statements your brief names, and the services listed for them.
- Read the "What changed in 2026" list in `curriculum.md`. Older prep material is wrong about support plans, Amazon Quick, SageMaker AI and a dozen services that left the exam.
- Check any fact that could have changed in 2025 or 2026 (names, plan tiers, free tier, limits, prices) against AWS's own pages (aws.amazon.com, docs.aws.amazon.com) with a web search, and list the pages you used in the practice set's `sourceBasis`. If AWS's pages and your memory disagree, AWS wins. If you cannot confirm something, leave it out.
- Prices are examples only, and say so ("about", "at the time of writing"). The exam never asks for a number.
