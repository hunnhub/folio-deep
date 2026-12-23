---
title: "The exam-day playbook"
description: "How to find the word that decides a question, how to spend the 90 minutes, what to do the day before and on the morning, and the check-in rules at a test center and online."
section: "Exam Sprint"
order: 39
---

Samira plans bus routes, and tonight she is annoyed. In her second mock exam she got 53 of 65 questions right. That is above her goal of 80 percent, but she wants to know about the other twelve. She sorts them into two piles.

The first pile has five questions. There she didn't know the service. The second pile has seven, and she can explain the right answer to every one of them. Four times she clicked the first option that would work and never read the better one below it. Three times a detail in the story pulled her the wrong way.

The day before an exam is a bad time for new services. It is a good time for the second pile, and for finding out what waits at the door. Samira has booked a test center. Her colleague Jonas will sit the same exam at home, online. Both start tomorrow at 7:45 in the morning.

> [!IDEA]
> Find the word that decides, remove every option that fails, give each question an answer, and keep to the clock. Everything else about exam day can be settled the evening before.

## Read the last sentence first

Most people read the story, then the question, then the options. Turn that around:

1. **Read the last sentence.** It says what is asked, and it usually holds the **requirement word**, such as LEAST, MOST or "highly available".
2. **Read the story and collect what must be true.** Every "must", every "can't" and every limit counts. The rest is scenery.
3. **Read all the options and remove those that break a demand.** Say the reason in your head. "It sounds wrong" is not a reason.
4. **If two are left, both would work.** Now the requirement word chooses.

![One exam question taken apart. A theater runs its MySQL database on one EC2 instance. That a former colleague set it up is scenery. The database must keep working if an Availability Zone fails. The word that decides is LEAST operational overhead. Four options are checked: MySQL on two EC2 instances survives but is much work, a larger instance does neither, Amazon RDS in one zone is little work but does not survive, and Amazon RDS with Multi-AZ does both.](/learn/clf-c02/39-question-taken-apart.svg)

Follow the picture from top to bottom. The last line asks for the least work for the theater's staff, week after week. The blue line is a demand. The sentence about the colleague explains how things came to be, but it makes no option better or worse.

Now each option gets two questions. B fails both: a larger server is still one server in one zone. C is little work, but it goes down with its zone. That leaves A and D, and both would keep the tickets selling. In A, the staff set up the copying between two servers and patch both. In D, AWS does that. So D is the answer, and A is the kind of option Samira used to click.

The same few requirement words come up again and again. Each asks for something precise.

| The question says | It really asks | What loses |
| --- | --- | --- |
| LEAST operational overhead | What leaves the staff the least to look after? | Anything that works but has servers to patch |
| MOST cost-effective | What is the cheapest option that still meets every demand? | The cheapest of all, if it breaks one demand |
| Highly available | Does it keep running when an Availability Zone fails? | A bigger server, more servers in the same zone, a backup |
| Without changing the application | Does the program keep the database and files it knows? | The modern service that needs new code |
| By Friday, as soon as possible | What can be ready in time? | The better solution that takes weeks to set up |
| MOST secure | Who gets the fewest permissions, for the shortest time? | A solution that works with permanent keys |

Try one with the four steps before you read on.

```exam-question
{
  "task": "3.6",
  "stem": "A lottery company sells tickets through an application on four Amazon EC2 instances in the Europe (Frankfurt) Region. If the whole Region fails, the application must be running in another Region within 30 minutes, with almost no data lost. Which solution is the MOST cost-effective?",
  "cues": ["the whole Region fails", "within 30 minutes", "almost no data lost", "MOST cost-effective"],
  "options": [
    { "text": "Copy a backup to another Region every night and rebuild the servers from it", "why": "This is the cheapest option, but everything since last night would be gone. It breaks the demand for almost no lost data." },
    { "text": "Run a complete second copy of the application in another Region at all times", "why": "This would work. But the company would pay for eight servers all year, and a cheaper option meets the same demands." },
    { "text": "Spread the instances across three Availability Zones in Frankfurt", "why": "That protects against the failure of a zone. If the whole Region fails, all three zones are gone." },
    { "text": "Use AWS Elastic Disaster Recovery to copy the servers to another Region and start them there when needed", "correct": true, "why": "It copies the servers all the time into a low-cost waiting area and starts them within minutes. The company pays for full servers only when it needs them." }
  ],
  "rule": "MOST cost-effective means the cheapest option that meets every demand, not the cheapest option on the list."
}
```

Samira's thinking went like this. "MOST cost-effective" warns her that more than one option will work. The story has two demands: another Region within 30 minutes, and almost no lost data. Three Availability Zones stay in Frankfurt, so they are out. The nightly backup is the bargain on the list, but it can lose a day of tickets, so it is out too. Two options are left, and now the price may decide.

**Multiple response questions** need one step more, because both picks must be right. Count the needs in the story. When there are two needs and two answers, each answer usually takes care of one.

```exam-question
{
  "task": "2.2",
  "stem": "A notary's office runs a document portal behind an Application Load Balancer. It needs HTTPS certificates that renew by themselves. It also needs encryption keys for the stored documents, with control over who may use each key. The office wants the LEAST operational overhead. Which AWS services should it use?",
  "cues": ["HTTPS certificates that renew by themselves", "encryption keys", "LEAST operational overhead"],
  "options": [
    { "text": "AWS CloudHSM", "why": "It could hold the keys, in hardware that no other customer uses. But the office would have to look after the cluster and its users, and nothing in the story asks for that." },
    { "text": "AWS Certificate Manager (ACM)", "correct": true, "why": "ACM provides certificates for the load balancer and renews them automatically." },
    { "text": "AWS Secrets Manager", "why": "It stores and changes secrets such as database passwords. The office has asked for certificates and encryption keys." },
    { "text": "AWS Key Management Service (AWS KMS)", "correct": true, "why": "KMS creates and controls encryption keys, key policies say who may use them, and AWS runs the hardware." },
    { "text": "AWS Shield", "why": "Shield protects against DDoS attacks. The story mentions no attack." }
  ],
  "rule": "Two needs, two answers: find the options for each need first, then let the requirement word choose."
}
```

There are two needs here, certificates and keys. For the certificates, only ACM is on the list. For the keys, KMS and CloudHSM would both work, and the requirement word chooses again: with KMS, AWS looks after the hardware.

Sometimes the options are whole statements instead of services. Then ask two things about each one: is it true, and does it answer this question? A true sentence about AWS can still be a wrong answer.

## Ninety minutes, three checkpoints

The exam screen shows the time that is left, at the top right. Watches aren't allowed, neither at a test center nor on the desk at home. So learn the checkpoints as minutes left, the way you will see them.

![The ninety minutes as a bar. With 60 minutes left on the clock, 26 questions are answered. With 30 minutes left, 52 are answered. With 15 minutes left, all 65 have an answer. The last 15 minutes are for the review: questions without an answer first, then flagged questions, then end the exam.](/learn/clf-c02/39-ninety-minutes.svg)

This plan gives each question about 70 seconds. [Lesson 00](/learn/clf-c02/00-the-exam-decoded) worked out that the full 90 minutes would allow 83. The difference adds up to the quarter of an hour at the end. If the clock says 60 and you have answered 22 instead of 26, you are still on time, only without a review. If you are further behind, stop reading things twice: one careful look, one answer, next.

Three habits keep you on the plan.

**Answer first, then flag.** When you aren't sure, pick the best option you have and select Flag for Review. If time runs out, a flagged question with an answer can still be right. An empty one can't.

**Go on after two minutes.** The third minute rarely brings a new idea, and it is taken from a question you could have answered in forty seconds.

**Flag only what you want to see again.** Ten flagged questions get a minute and a half each at the end. Thirty get thirty seconds, and that isn't a review.

After the last question, a review screen lets you open all questions, the incomplete ones or the flagged ones. Take the incomplete ones first, then the flagged ones. Don't read all 65 again.

You may have heard that your first answer is usually right. Researchers counted the changed answers in the exams of 1,561 students, and about twice as many went from wrong to right as from right to wrong. So you may change an answer, as long as you can say why.

| Change it when | Leave it when |
| --- | --- |
| You overlooked a "must" or the requirement word | It only feels wrong, and you can't say why |
| A later question reminded you of a fact | You are tired of looking at it |
| You can name the demand that your option breaks | You have picked C four times in a row |

The Comment button is for feedback to AWS. Writing a comment uses exam time, so leave it alone.

> [!TIP]
> The exam room of this guide has the same parts: a clock, a flag, a review screen and a whiteboard, in full screen. Use mock exam 3 to practice the three checkpoints, not only the questions. Switch the study aids off for it, because we can't confirm that the real exam lets you cross out options.

## The day before and the morning

Mock exam 3 comes first, in one go and without your phone. Then read why each miss was a miss. After that, the only things left to prepare are practical ones.

| The day before | Do | Leave |
| --- | --- | --- |
| 24 hours before the start | Last chance to move or cancel the exam. For Samira and Jonas that is 7:45 this morning | |
| Morning | Mock exam 3, then the explanations of your misses | A fourth mock from another source |
| Afternoon, test center | Look up the way, the entrance and the timetable for tomorrow | |
| Afternoon, online | Run Pearson VUE's system test on the same computer and network, and clear the room | A VPN or a company network, which the rules forbid |
| Evening | Lay out your ID, read the confirmation email once more, set two alarms | New topics, and studying after nine |
| About 22:00 | Go to bed | |

If your exam is on a holiday, or on a day such as New Year's Eve, buses and trains may run on a special timetable. Look up the date itself and not an ordinary weekday. If you want to see the real screen once, open the AWS Exam Demo on Pearson VUE's AWS page and click through it.

Sleep matters more than one more lesson. A tired reader skips things, and skipping cost Samira most of her second pile.

![The exam morning for an exam at 7:45. At a test center: breakfast at 5:45, a last look at the notes at 6:15, on the way at 6:45, arrive and sign in from 7:15, exam from 7:45 to 9:15. Online: breakfast at 5:45, last look at 6:15, clear the desk and test the system at 6:45, check in from 7:15, exam from 7:45 to 9:15. It is too late to start online after 8:00.](/learn/clf-c02/39-exam-morning.svg)

Eat what you always eat, and go easy on coffee and water. At a test center, a visit to the toilet uses your exam time. Online, you can't go at all.

**The last look** takes half an hour. Open three things: the mistake bank on the Review page of this guide, lesson 37 with the look-alike services, and lesson 38 with the keywords. Only read. A wrong answer at half past six teaches you little and makes you nervous. Do this at home, because studying inside a Pearson VUE test center is against the rules. Then close everything.

## Check-in, rules and the result

Pearson VUE runs the exams for AWS. A **proctor** is the person who watches over the exam, in the room or through your webcam. **OnVUE** is the program for the online exam. The rules differ a lot between the two, so read only your column.

| | At a test center | Online with OnVUE |
| --- | --- | --- |
| Identification | **Two IDs.** One from a government, with photo, date of birth and signature. A second one with your name and a signature or photo | **One ID** from a government, with photo and date of birth |
| When | Arrive 15 to 30 minutes early: 7:15 to 7:30 | Start the check-in at 7:15. If you are more than 15 minutes late, you can't start, and the fee is lost |
| Check-in | Show your IDs, sign the rules, perhaps have a photo taken, and store your things where the staff tell you | Take photos of yourself and your ID, and show the whole room with the camera |
| On the desk | Nothing of your own. If there is a board for notes, the staff hand it out | The computer with one screen, and a drink in a container without a label. No paper, pen, phone, watch or headphones |
| Notes | Only after the exam has started | Only on the whiteboard in the exam program, which is emptied if the connection drops |
| Breaks | Allowed, but the clock keeps running and you must stay in the building | None. Stay seated and in view of the camera |
| Other people | No talking to other candidates | Nobody else in the room, and no reading aloud |
| Help | Raise your hand | Write in the chat |

> [!WARNING]
> Your first name, last name and date of birth must be the same on your ID and in your AWS Certification account. The staff can't make an exception. [Lesson 00](/learn/clf-c02/00-the-exam-decoded) asked you to compare them on the first day, because a correction can take two business days. If something still differs, contact AWS Training and Certification support at once. Expired, damaged, copied and digital IDs are refused. If your ID isn't from the country you test in, bring your passport.

Before the first question, you get five minutes to read the code of conduct and agree to it. If the five minutes pass without an answer, the exam ends and the fee is lost. So deal with that page straight away.

**If something breaks** at a test center, raise your hand and ask the staff to log the incident. If Jonas's computer freezes or loses the connection, he closes OnVUE and starts it again from his downloads folder. The proctor can't pause the exam or repair his internet. If starting again doesn't help, Pearson VUE's customer service for AWS exams is the next stop, so he has saved that page beforehand.

**If you are ill**, contact Pearson VUE. With a document that proves the illness or emergency, the exam can be moved without a new fee, even on the last day. If you simply don't come, the fee is gone, but it doesn't count as a failed exam.

**When you are done**, a short survey appears, then an exit screen. Select End Exam there. Online, stay in view of the camera until the program is closed. Most AWS exams don't show whether you passed. The result arrives within five business days, by email and under Exam History in your AWS Certification account. Weekends and holidays don't count, so after an exam on New Year's Eve it can take until the end of the next week. The score report is a PDF in the same place.

**If it wasn't enough**, you can try again after 14 calendar days. There is no limit on attempts, and each one costs the full fee. The report can include a table of your strengths by domain, and that is where you would start.

## Key takeaways

- Read the last sentence first, collect every "must", remove what breaks one, and let the requirement word choose between the options that would work.
- MOST cost-effective means the cheapest option that meets every demand, and LEAST operational overhead means the least work for the staff.
- With 60 minutes left you have answered about 26 questions, with 30 left about 52, and with 15 left all of them.
- Answer before you flag, go on after two minutes, and change an answer only for a reason you can name.
- A test center wants two IDs and wants you there by 7:15 to 7:30; the online check-in opens at 7:15 and needs one ID.
- The name and date of birth on your ID must match your AWS Certification account, so check that days before the exam, not the evening before.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more, and each of them turns on a word.

```exam-question
{
  "stem": "The clock shows 45 minutes left, and you are on question 33 of 65. You have spent two minutes on it and can't decide between two options. What should you do?",
  "cues": ["45 minutes left", "two minutes on it"],
  "options": [
    { "text": "Leave it empty, so that the review screen lists it as incomplete.", "why": "The flag brings you back to it just as well. If time runs out, an empty question is wrong for certain." },
    { "text": "Pick the better of the two, flag the question and go on.", "correct": true, "why": "The question now has a fair chance even if you never come back. You are exactly at the pace for 90 minutes, so there is no time to spare." },
    { "text": "Stay with it until you are sure, because you are halfway through.", "why": "Half the time and half the questions means you have no reserve. Every further minute is missing for a question you could answer." },
    { "text": "Jump to question 65 and work backward from there.", "why": "You would still have the same 33 questions to answer in the same 45 minutes, and your checkpoints would no longer work." }
  ],
  "rule": "Answer, flag, go on. A flagged guess can still be right, an empty question can't."
}
```

```exam-question
{
  "task": "3.2",
  "stem": "A sailing magazine's website opens quickly for readers in Portugal, where its server runs, and slowly for readers in Chile and Japan. The server is never busy. Which property of Amazon CloudFront solves this problem?",
  "cues": ["readers in Chile and Japan", "The server is never busy"],
  "options": [
    { "text": "It answers many requests itself, so the web server has less to do.", "why": "This is true, but the server is never busy. Less work for it would not make the way to Japan any shorter." },
    { "text": "It can block visitors from countries that you choose.", "why": "This is true as well. But the magazine wants faster pages for these readers, not to keep them out." },
    { "text": "It delivers content from edge locations close to the readers.", "correct": true, "why": "The distance is the problem, and an edge location near the reader takes it away." },
    { "text": "It can deliver the pages over HTTPS under your own domain name.", "why": "Also true, and good for security. It has nothing to do with slow pages far away." }
  ],
  "rule": "All four sentences are true. Only one of them answers the question."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "A toy maker runs its web shop on 30 Amazon EC2 instances, keeps its orders in an encrypted Amazon Aurora database and protects the shop with AWS WAF. Next year it will sell a talking bear with an internet connection. All 50,000 bears must connect securely to AWS, report their battery level and receive new stories. Which AWS service is designed for this?",
  "cues": ["50,000 bears must connect securely", "report their battery level and receive"],
  "options": [
    { "text": "AWS IoT Core", "correct": true, "why": "It connects large numbers of devices securely and passes messages in both directions." },
    { "text": "Amazon Polly", "why": "\"Talking\" and \"stories\" point here, because Polly turns text into speech. But the question is how the bears connect, not how they speak." },
    { "text": "Amazon Connect", "why": "The name fits the word \"connect\", but this is a contact center for customer service teams." },
    { "text": "AWS Direct Connect", "why": "This is a private network line from a company's own site to AWS. It isn't made for toys in 50,000 homes." }
  ],
  "rule": "The first sentence is scenery. A name that repeats a word from the story is not a reason to pick it."
}
```
