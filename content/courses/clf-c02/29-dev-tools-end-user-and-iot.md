---
title: "Tools for developers, desktops and devices"
description: "What CodeBuild, CodePipeline and X-Ray do for developers, how WorkSpaces and AppStream 2.0 bring a computer to any screen, and what Amplify and IoT Core are for."
section: "Data, AI and More Services"
order: 29
---

A small company sells smart watering for farms. Sensors in the fields measure how dry the soil is, and an app on the farmer's phone shows when to open the valves. Twelve developers work on the app. An office of thirty handles orders, and every spring twenty temporary helpers join them.

This one company has four very different needs. The developers want to send out a change without holding their breath. When the app is slow, they want to know where. The helpers need a Windows program that runs badly on the old laptops they bring along. And 9,000 sensors must be able to talk to the cloud from the middle of a field.

AWS has a small family of services for each of these. The exam asks about them lightly: you need to know what each one is for, and hardly anything about how it works.

> [!IDEA]
> Sort these services by who is asking. Developers get CodeBuild, CodePipeline and X-Ray. Office workers get WorkSpaces and AppStream 2.0. App builders get Amplify, and devices get IoT Core.

## From a code change to a running app

A developer changes ten lines. Before farmers see the change, somebody has to turn the code into a program, test it and put it on the servers. By hand, that is slow, and one day somebody forgets the tests. So teams let machines do it on every change. This practice is called **continuous integration and continuous delivery**, or **CI/CD**.

![The path of a code change. AWS CodePipeline is the conveyor belt around the whole release: the source stage takes the changed code, the build stage uses AWS CodeBuild to compile and test it, and the deploy stage puts it on the servers. Behind the pipeline is the running app, where AWS X-Ray follows single requests and shows which part is slow.](/learn/clf-c02/29-from-code-to-app.svg)

**AWS CodeBuild** does one step: it takes the source code, **compiles** it, which means turning it into something a computer can run, runs the tests, and hands over a finished package. You don't keep a build server for it. You pay for the minutes it works.

**AWS CodePipeline** is the conveyor belt around it. It watches for a change in the code and then runs all the stages in order: fetch the source, build, test, deploy. CodeBuild is often one station on that belt.

**AWS X-Ray** helps when the app is live. A single tap in the farmer's app may travel through a load balancer, two Lambda functions and a database. X-Ray follows such requests on their way, which is called **tracing**, and draws a map of the parts with their times and errors. If the tap takes four seconds, the map shows that 3.8 of them were spent waiting for the database.

One tool you know already: the **AWS CLI** from [lesson 09](/learn/clf-c02/09-ways-to-use-aws), for typing commands to AWS and putting them into scripts. The exam guide counts it as a developer tool too.

> [!TIP]
> CloudWatch and X-Ray are often offered together. CloudWatch says **that** something is wrong: errors are up, the processor is at 95%. X-Ray says **where** along the path of a request it goes wrong.

## A computer on any screen

Now the helpers and their old laptops. The idea is to run the computer in an AWS data center and send only the picture to the person's screen, while mouse and keyboard travel back. The laptop at home does almost nothing, and no company data is stored on it.

AWS offers three sizes of this.

![Three ways to see a computer that runs in AWS on your own screen. Amazon WorkSpaces shows a whole desktop with all its programs. Amazon AppStream 2.0 shows a single program in a window. Amazon WorkSpaces Secure Browser shows only a web browser for internal websites.](/learn/clf-c02/29-three-screens.svg)

- **Amazon WorkSpaces** gives a person a whole **virtual desktop**, with Windows or Linux and all their programs. It fits employees who work on it every day, from home or from the office.
- **Amazon AppStream 2.0** streams **single applications**. The helpers open the order program in a browser window, and that is all they see. The program stays in one place, so it is updated once for everybody.
- **Amazon WorkSpaces Secure Browser** streams only a **web browser**. People can reach the company's internal websites with it, and nothing of those pages is left behind on their own computer.

> [!NOTE]
> Two of these names are changing. AWS now calls AppStream 2.0 **Amazon WorkSpaces Applications**, and WorkSpaces Secure Browser has been closed to new customers since 29 October 2026. Exam guide v1.3 still lists both under the names used here.

## Apps on the phone, sensors in the field

**AWS Amplify** is for people who build the part of an app that users see, the **frontend**, for the web or for phones. It publishes the website from the team's code and helps add common pieces such as user sign-in and a place to store data, without setting up each AWS service by hand. When a question says "frontend developers" and "web and mobile apps", Amplify is meant.

**AWS IoT Core** connects devices. **IoT** stands for Internet of Things: sensors, machines, lamps and cars that are online. IoT Core lets millions of them connect securely, receives their messages, passes those on to other AWS services, and can send commands back, such as "open valve 12". It also keeps a register of all devices.

Kinesis from [lesson 26](/learn/clf-c02/26-analytics-services) handles sensor data as well, so look at what the question stresses. Connecting and managing the devices is IoT Core. Processing a fast stream of data is Kinesis.

```concept-cards
{
  "title": "Eight services, sorted by who needs them",
  "cards": [
    {
      "tag": "Developer: one step",
      "name": "AWS CodeBuild",
      "body": "Compiles source code, runs tests and produces a package that is ready to deploy. No build server to manage.",
      "cues": ["compile", "run tests", "build"],
      "not": "AWS CodePipeline, which runs the whole chain."
    },
    {
      "tag": "Developer: whole chain",
      "name": "AWS CodePipeline",
      "body": "Automates every stage of a release, from the changed code to the running application.",
      "cues": ["continuous delivery", "release process", "automate the stages"],
      "not": "AWS Step Functions, for workflows inside an application."
    },
    {
      "tag": "Developer: find faults",
      "name": "AWS X-Ray",
      "body": "Follows requests through all parts of an application and shows where time is lost or errors happen.",
      "cues": ["trace requests", "analyze and debug", "bottleneck"],
      "not": "Amazon CloudWatch, for metrics, logs and alarms."
    },
    {
      "tag": "Office: whole desktop",
      "name": "Amazon WorkSpaces",
      "body": "A virtual Windows or Linux desktop for each person, reached from almost any device.",
      "cues": ["virtual desktops", "remote employees"],
      "not": "Amazon EC2, where you would build the desktops yourself."
    },
    {
      "tag": "Office: one program",
      "name": "Amazon AppStream 2.0",
      "body": "Streams a desktop application to a browser, so users need not install it.",
      "cues": ["stream applications", "without installing"],
      "not": "Amazon WorkSpaces, if users need a full desktop."
    },
    {
      "tag": "Office: one browser",
      "name": "WorkSpaces Secure Browser",
      "body": "Gives people safe access to internal websites through a browser that runs in AWS.",
      "cues": ["internal websites", "secure browser access"],
      "not": "AWS Client VPN, which connects the whole computer to a network."
    },
    {
      "tag": "App builders",
      "name": "AWS Amplify",
      "body": "Build, publish and host web and mobile apps, with ready pieces for sign-in and data.",
      "cues": ["frontend", "web and mobile apps"],
      "not": "AWS Elastic Beanstalk, for running server-side applications."
    },
    {
      "tag": "Devices",
      "name": "AWS IoT Core",
      "body": "Connects devices to AWS securely, takes in their messages and sends commands back.",
      "cues": ["connected devices", "sensors", "IoT"],
      "not": "Amazon Kinesis, when the point is the stream and not the devices."
    }
  ]
}
```

## How the exam asks it

| The question says | The answer is | The trap |
| --- | --- | --- |
| "compile source code and run tests" | AWS CodeBuild | AWS CodePipeline |
| "automate the release process from end to end" | AWS CodePipeline | AWS CodeBuild |
| "find the bottleneck in a distributed application" | AWS X-Ray | Amazon CloudWatch |
| "virtual desktops for remote employees" | Amazon WorkSpaces | Amazon AppStream 2.0 |
| "stream a desktop application to a browser" | Amazon AppStream 2.0 | Amazon WorkSpaces |
| "build and host web and mobile apps" | AWS Amplify | AWS Elastic Beanstalk |
| "connect and manage devices" | AWS IoT Core | Amazon Kinesis |

The desktop questions depend on one detail: does the person need everything, or a single program?

```exam-question
{
  "task": "3.8",
  "stem": "A university wants its students to use an expensive engineering program on their own laptops. The program should not be installed on the laptops, and the students need nothing else from the university's computers. Which AWS service fits BEST?",
  "cues": ["should not be installed", "need nothing else"],
  "options": [
    { "text": "Amazon WorkSpaces", "why": "This would work, but it gives every student a whole desktop, which is more than one program needs." },
    { "text": "AWS CodeBuild", "why": "CodeBuild compiles and tests source code. It shows nothing on a student's screen." },
    { "text": "Amazon AppStream 2.0", "correct": true, "why": "AppStream 2.0 runs the program in AWS and streams it to the student's browser, one application and not a desktop." },
    { "text": "AWS Amplify", "why": "Amplify is for building web and mobile apps. The university wants to use a finished program." }
  ],
  "rule": "One application on the user's screen: AppStream 2.0. A whole desktop: WorkSpaces."
}
```

The second one sits on the border between two tools that watch an application.

```exam-question
{
  "task": "3.8",
  "stem": "A web shop is made of eleven small services that call each other. Some customer requests take six seconds. The developers want to follow single requests through all the services to see which one causes the delay. Which AWS service should they use?",
  "cues": ["follow single requests through all the services", "which one causes the delay"],
  "options": [
    { "text": "AWS X-Ray", "correct": true, "why": "X-Ray traces requests across all the parts of an application and shows how long each part took." },
    { "text": "AWS CloudTrail", "why": "CloudTrail records calls to AWS APIs, for example who deleted a bucket. It doesn't follow customer requests." },
    { "text": "AWS CodePipeline", "why": "CodePipeline releases new versions. The shop is already running." },
    { "text": "AWS Config", "why": "Config records how resources are set up. It can't measure how long a request takes." }
  ],
  "rule": "Follow a request through an application to find the slow part: AWS X-Ray."
}
```

## Key takeaways

- CodeBuild compiles and tests, and CodePipeline runs the whole release from start to finish.
- X-Ray follows requests to find the slow or broken part of an application.
- WorkSpaces is a whole virtual desktop, AppStream 2.0 is a single streamed application, and WorkSpaces Secure Browser is only a browser.
- Amplify is for building and hosting web and mobile frontends.
- IoT Core connects devices to AWS and manages them.

## Check yourself

Three questions, one at a time. The exam simulation under this lesson has twelve more.

```exam-question
{
  "task": "3.8",
  "stem": "A development team wants every change to its code to pass through the source, build, test and deploy stages automatically. Which AWS service models and automates this whole process?",
  "cues": ["source, build, test and deploy stages", "whole process"],
  "options": [
    { "text": "AWS CodeBuild", "why": "CodeBuild does the build stage and can run the tests. It doesn't manage the whole chain." },
    { "text": "AWS CodePipeline", "correct": true, "why": "CodePipeline is the continuous delivery service that moves a change through all the stages." },
    { "text": "AWS X-Ray", "why": "X-Ray looks at requests in an application that is already running." },
    { "text": "AWS IoT Core", "why": "IoT Core connects devices to the cloud." }
  ],
  "rule": "One step is CodeBuild. The whole release is CodePipeline."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "A company hires 200 remote employees. Each one needs a personal Windows desktop with office programs, reachable from home, and the company doesn't want to buy or ship computers. Which AWS service should it use?",
  "cues": ["personal Windows desktop", "reachable from home"],
  "options": [
    { "text": "Amazon Connect", "why": "Connect is a contact center for customer calls." },
    { "text": "Amazon AppStream 2.0", "why": "AppStream 2.0 streams single applications. These employees need a whole desktop of their own." },
    { "text": "AWS Direct Connect", "why": "Direct Connect is a network line between a building and AWS." },
    { "text": "Amazon WorkSpaces", "correct": true, "why": "WorkSpaces provides virtual desktops that people open from the devices they already have." }
  ],
  "rule": "A whole desktop for each person: Amazon WorkSpaces."
}
```

```exam-question
{
  "task": "3.8",
  "stem": "A maker of coffee machines wants its 400,000 machines in people's kitchens to connect securely to AWS, report their condition and receive commands. Which AWS service is designed for this?",
  "cues": ["machines in people's kitchens", "connect securely", "receive commands"],
  "options": [
    { "text": "AWS IoT Core", "correct": true, "why": "IoT Core connects devices securely, takes in their messages and sends commands back to them." },
    { "text": "AWS Amplify", "why": "Amplify could help to build the phone app for the machine, but it doesn't connect the machines." },
    { "text": "Amazon WorkSpaces", "why": "WorkSpaces gives desktops to people, not connections to machines." },
    { "text": "AWS Storage Gateway", "why": "Storage Gateway links a company's own storage with AWS." }
  ],
  "rule": "Devices that talk to the cloud and take commands: AWS IoT Core."
}
```
