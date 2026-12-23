---
title: "AI and machine learning services"
description: "Which AWS service turns speech into text, reads a scanned form, spots what is in a photo or runs a chatbot, and when you train your own model with SageMaker AI."
section: "Data, AI and More Services"
order: 27
---

A city museum has a cellar full of treasure that nobody can use. There are 600 hours of taped interviews with people who worked in the old steelworks. There are boxes of handwritten index cards, and 80,000 photographs with nothing on the back. Upstairs, visitors from forty countries ask the same five questions at the desk, and the guest book fills up with comments that nobody has time to read.

One person could spend a whole career typing all of that up. A computer can do most of it in a few days, because each of these tasks has been solved many times before. Speech to text is a finished product. So is reading a form, and so is describing a photo.

That is the main idea behind AI on AWS. For common tasks you don't build anything intelligent yourself. You send your data to a service that somebody else trained, and you get the answer back.

> [!IDEA]
> Ask two things: what goes in, and what should come out? Speech in and text out is Transcribe. Text in and speech out is Polly. Each AI service on the exam is one such pair, and only SageMaker AI is for building a model of your own.

## What goes in and what comes out

**Machine learning (ML)** means that a program learns a pattern from examples instead of following rules a person wrote. The result of that learning is called a **model**. The services in this section come with their models already trained, so the museum needs no ML knowledge to use them.

![A map of seven AI services by input and output. Speech goes into Amazon Transcribe and comes out as text. Text goes into Amazon Polly and comes out as speech. Text goes into Amazon Translate and comes out in another language. Text goes into Amazon Comprehend and comes out as mood, topics and names. Photos and videos go into Amazon Rekognition and come out as a list of what they show. Scanned documents go into Amazon Textract and come out as text, form fields and tables. A question goes into Amazon Lex and comes out as a chatbot's reply.](/learn/clf-c02/27-input-to-output.svg)

Walk through the museum with that map in your hand:

- The taped interviews go to **Amazon Transcribe**, which turns speech into text.
- The new audio guide is written as text, and **Amazon Polly** reads it aloud in a natural voice.
- **Amazon Translate** turns that text into the languages of the visitors.
- The guest book, once typed up, goes to **Amazon Comprehend**. It reads text for meaning: is this comment happy or angry, which topics come up, which people and places are named?
- The photographs go to **Amazon Rekognition**, which says what a picture or video shows: a chimney, a crane, a group of people, a sign with words on it.
- The index cards are scanned and go to **Amazon Textract**. It reads printed and handwritten text, and it also understands the layout, so that "Name" and "Year" stay with the right values.
- The five questions at the desk go to a chatbot on the website, built with **Amazon Lex**. It understands what a person means, in writing or speech, and keeps the conversation going.

Two pairs in this list are easy to swap. Transcribe and Polly run in opposite directions: think of a **transcript**, which is written, and of Polly the parrot, which talks. Rekognition and Textract both look at images, but Rekognition cares about the scene and Textract about the document.

> [!TIP]
> If the picture is a photo, think Rekognition. If the picture is a page, such as an invoice, a form or an ID card, think Textract.

## Ready-made, or your own model

Sometimes no finished service fits. The museum would like to predict how many visitors will come next Saturday, using its own ticket sales, the weather and the school holidays. No outside company has a model for that. It has to be trained on the museum's own data.

**Amazon SageMaker AI** is the service for this. It gives data scientists and developers the tools to **build, train and deploy** their own ML models, while AWS looks after the servers underneath. Deploying means putting the finished model to work, so that programs can ask it questions.

![Three steps from least to most work. The lowest step is to use a finished service, such as Amazon Rekognition, Amazon Polly or Amazon Lex, with no ML knowledge. The middle step is to build on a ready foundation model with Amazon Bedrock. The highest step is to train your own model with Amazon SageMaker AI, which needs data scientists and your own data.](/learn/clf-c02/27-how-much-you-build.svg)

The middle step has the most famous name today. **Amazon Bedrock** gives you access to large ready-made models, called foundation models, from several AI companies, so you can build your own applications that write, summarize or answer questions. The exam guide lists Bedrock neither as in scope nor as out of scope, so know what it is and don't spend time on it. AWS has a separate AI certification for that.

The exam does list **Amazon Q**, an assistant with **generative AI**, which is AI that writes new text or code instead of only sorting or labeling. It comes in two forms. For business users it answers questions from the company's own documents. For developers it explains and writes code and helps with questions about AWS.

> [!NOTE]
> AWS is moving Amazon Q's jobs to other names. Q for business no longer accepts new customers and points them to Amazon Quick, and the helper in the AWS console is now called the AWS assistant. Exam guide v1.3 still says Amazon Q, so that is the name to pick.

```concept-cards
{
  "title": "Nine names and the words that give them away",
  "cards": [
    {
      "tag": "Speech to text",
      "name": "Amazon Transcribe",
      "body": "Listens to audio and writes down what was said. Used for subtitles, call recordings and meeting notes.",
      "cues": ["speech to text", "subtitles", "call recordings"],
      "not": "Amazon Polly, which speaks."
    },
    {
      "tag": "Text to speech",
      "name": "Amazon Polly",
      "body": "Reads text aloud in a lifelike voice. Used for audio versions of articles and for spoken announcements.",
      "cues": ["text to speech", "lifelike voice", "read aloud"],
      "not": "Amazon Transcribe, which listens."
    },
    {
      "tag": "Language to language",
      "name": "Amazon Translate",
      "body": "Translates text from one language to another.",
      "cues": ["translate", "multiple languages"],
      "not": "Amazon Comprehend, which can name the language but doesn't translate."
    },
    {
      "tag": "Meaning of text",
      "name": "Amazon Comprehend",
      "body": "Finds the mood, key phrases, topics, people and places in text. This field is called natural language processing (NLP).",
      "cues": ["sentiment", "NLP", "insights from text"],
      "not": "Amazon Textract, which gets the text out of a document first."
    },
    {
      "tag": "Photos and video",
      "name": "Amazon Rekognition",
      "body": "Detects objects, scenes, faces, text and unsafe content in images and videos.",
      "cues": ["images", "video analysis", "detect objects", "content moderation"],
      "not": "Amazon Textract, for forms and documents."
    },
    {
      "tag": "Documents",
      "name": "Amazon Textract",
      "body": "Takes text, handwriting, form fields and tables out of scanned documents.",
      "cues": ["scanned documents", "forms and tables", "invoices"],
      "not": "Amazon Rekognition, for photos of the world."
    },
    {
      "tag": "Conversation",
      "name": "Amazon Lex",
      "body": "Builds chatbots and voice bots that understand what a person wants.",
      "cues": ["chatbot", "conversational interface", "voice and text"],
      "not": "Amazon Polly, which can speak but understands nothing."
    },
    {
      "tag": "Assistant",
      "name": "Amazon Q",
      "body": "A generative AI assistant that answers questions from company data and helps developers with code and AWS.",
      "cues": ["generative AI assistant", "company data", "help with code"],
      "not": "Amazon Lex, with which you design a bot for your customers."
    },
    {
      "tag": "Your own model",
      "name": "Amazon SageMaker AI",
      "body": "Build, train and deploy your own machine learning models on infrastructure that AWS manages.",
      "cues": ["build, train, and deploy", "data scientists", "custom model"],
      "not": "The ready-made services, when one of them already does the job."
    }
  ]
}
```

## How the exam asks it

These questions are short. One sentence describes an input and an output, and the four options are four names from the cards above.

| The question says | The answer is | The trap |
| --- | --- | --- |
| "convert recorded calls to text" | Amazon Transcribe | Amazon Polly |
| "lifelike speech from written articles" | Amazon Polly | Amazon Transcribe |
| "find out whether reviews are positive or negative" | Amazon Comprehend | Amazon Translate |
| "extract data from scanned forms" | Amazon Textract | Amazon Rekognition |
| "detect objects in images", "moderate uploaded photos" | Amazon Rekognition | Amazon Textract |
| "chatbot", "conversational interface" | Amazon Lex | Amazon Connect, which is a whole contact center |
| "build, train, and deploy ML models" | Amazon SageMaker AI | A ready-made service |

When a finished service and SageMaker AI could both do the job, "no machine learning experience" or "least effort" decides for the finished one.

```exam-question
{
  "task": "3.7",
  "stem": "An insurance company receives thousands of paper claim forms as scanned images. It wants to pull the text, the form fields and the tables out of the scans automatically. Which AWS service should it use?",
  "cues": ["scanned images", "the text, the form fields and the tables"],
  "options": [
    { "text": "Amazon Rekognition", "why": "Rekognition can find words in a photo, but it doesn't understand which value belongs to which field of a form." },
    { "text": "Amazon Comprehend", "why": "Comprehend looks for meaning in text. First somebody has to get the text out of the scans." },
    { "text": "Amazon Textract", "correct": true, "why": "Textract reads scanned documents and keeps form fields and tables together with their values." },
    { "text": "Amazon Transcribe", "why": "Transcribe works on sound. It writes down what people say." }
  ],
  "rule": "Text, fields and tables out of a scanned document: Amazon Textract."
}
```

The second one asks about effort, not only about the task.

```exam-question
{
  "task": "3.7",
  "stem": "A photo-sharing startup must find unsafe content in the pictures its users upload. Nobody on the team has machine learning experience. Which solution needs the LEAST effort?",
  "cues": ["unsafe content in the pictures", "Nobody on the team has machine learning experience", "LEAST effort"],
  "options": [
    { "text": "Send each picture to Amazon Rekognition.", "correct": true, "why": "Detecting unsafe content in images is a ready-made feature of Rekognition. The team only has to call it." },
    { "text": "Train an image model with Amazon SageMaker AI.", "why": "This could work, but it needs labeled example pictures and people who know machine learning." },
    { "text": "Read each picture with Amazon Polly.", "why": "Polly turns text into speech. It can't look at a picture." },
    { "text": "Install an open source model on Amazon EC2 instances.", "why": "The team would have to choose, run and maintain the model and the servers." }
  ],
  "rule": "A common task and no ML knowledge: take the finished service, not SageMaker AI."
}
```

## Key takeaways

- Ask what goes in and what should come out, and the service follows from that pair.
- Transcribe writes down speech, Polly speaks text, and Translate changes the language.
- Comprehend finds meaning in text, Textract reads documents, and Rekognition looks at photos and videos.
- Lex builds chatbots, and Amazon Q is a generative AI assistant for company data and code.
- SageMaker AI is for building, training and deploying your own models, when nothing finished fits.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.7",
  "stem": "An online shop wants to know automatically whether the reviews its customers write are positive, neutral or negative. Which AWS service should it use?",
  "cues": ["positive, neutral or negative"],
  "options": [
    { "text": "Amazon Lex", "why": "Lex holds a conversation with a customer. It isn't made for judging thousands of finished texts." },
    { "text": "Amazon Comprehend", "correct": true, "why": "Finding the mood of a text is called sentiment analysis, and it is a ready-made feature of Comprehend." },
    { "text": "Amazon Translate", "why": "Translate would give the reviews in another language, with the mood still unknown." },
    { "text": "Amazon Kinesis", "why": "Kinesis moves streams of data. It doesn't understand text." }
  ],
  "rule": "Mood, topics and names in text: Amazon Comprehend."
}
```

```exam-question
{
  "task": "3.7",
  "stem": "A bank has ten years of data about its own loans. Its data scientists want to build and train a model on this data and then put it to work in an application, without managing the training servers. Which AWS service fits BEST?",
  "cues": ["build and train a model on this data", "put it to work"],
  "options": [
    { "text": "Amazon Q", "why": "Q is a finished assistant that answers questions. It isn't a workshop for training a loan model." },
    { "text": "Amazon Rekognition", "why": "Rekognition works on images and videos, not on loan data." },
    { "text": "AWS Glue", "why": "Glue could prepare the data, but it isn't the service for training and running the model." },
    { "text": "Amazon SageMaker AI", "correct": true, "why": "Build, train and deploy your own model on managed infrastructure: that is the description of SageMaker AI." }
  ],
  "rule": "Your own data and your own model: Amazon SageMaker AI."
}
```

```exam-question
{
  "task": "3.7",
  "stem": "A news website wants to offer every article as audio, so that people can listen while they drive. Which AWS service creates the audio from the written articles?",
  "cues": ["audio from the written articles"],
  "options": [
    { "text": "Amazon Polly", "correct": true, "why": "Polly turns written text into lifelike speech." },
    { "text": "Amazon Transcribe", "why": "Transcribe goes the other way: it turns speech into text." },
    { "text": "Amazon Lex", "why": "Lex builds bots that hold a conversation. Reading an article aloud needs no conversation." },
    { "text": "Amazon Textract", "why": "Textract takes text out of scanned documents. The articles are text already." }
  ],
  "rule": "Text in, speech out: Amazon Polly."
}
```
