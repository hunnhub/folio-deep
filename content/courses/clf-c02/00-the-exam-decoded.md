---
title: "The exam, decoded, and your 12-day plan"
description: "What CLF-C02 actually tests, how it is scored, how AWS writes its questions, what changed in 2026, and a day-by-day plan from zero to exam day."
section: "Start Here"
order: 0
---

The AWS Certified Cloud Practitioner exam does not test whether you can build things on AWS. It tests whether you can explain what the cloud is, who is responsible for what, which AWS service solves which problem, and how AWS charges for it. Nothing on it asks you to write code or design an architecture, which is good news if you are starting from zero.

It is broad, though. The exam guide names more than a hundred services, and most questions are short business stories where two of the four answers sound reasonable. Passing comes down to two skills: recognizing what a scenario is really asking for, and knowing why the other answers are wrong. Every lesson in this guide trains both.

> [!IDEA]
> You pass by spotting which idea or service a short scenario points at, and by being able to say why each of the other answers is wrong.

## What the exam looks like

Here is the whole exam in one picture. Each square is a question. Look at the lighter ones first.

```exam-blueprint
{
  "title": "CLF-C02 at a glance",
  "questions": 65,
  "unscored": 15,
  "minutes": 90,
  "pass": 700,
  "scale": [100, 1000],
  "domains": [
    { "name": "Cloud Concepts", "weight": 24 },
    { "name": "Security and Compliance", "weight": 30 },
    { "name": "Cloud Technology and Services", "weight": 34 },
    { "name": "Billing, Pricing, and Support", "weight": 12 }
  ]
}
```

Fifteen of the 65 questions don't count. AWS is trying out questions for future exams on you, and they look exactly like the real ones, with no marker. Since you can't tell which they are, the only sensible strategy is to treat every question as if it counts.

There are only two kinds of question. **Multiple choice** has one correct answer out of four. **Multiple response** says "(Select TWO.)" and gives five or more options. You get the point only if every option you pick is correct: one right and one wrong earns nothing. There is no partial credit.

Ninety minutes for 65 questions is about 83 seconds each. That is comfortable, because most questions are three or four sentences long. If one stumps you, pick your best guess, flag it, and move on. The exam lets you come back to flagged questions before you submit.

## How the score works

Your result is a **scaled score** between 100 and 1,000, and 700 passes. Scaled means AWS converts your raw result so that every version of the exam is equally hard to pass. Because of that conversion, 700 is not exactly 70% correct, and AWS does not publish the formula. The practical target in this guide is **80% or more on the mock exams**, which leaves you a safe margin.

The scoring is **compensatory**: there is no minimum per domain, only one overall score. A weak spot in billing can be paid for with strength in security. Look at the domain split in the picture again, though. Security and Technology together are 64% of the scored questions, so that is where an hour of study buys the most points.

A wrong answer and a blank one score the same: zero. There is no penalty for guessing, so never leave a question unanswered, even with ten seconds left.
