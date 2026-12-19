---
title: "Ways to use AWS: console, CLI, SDKs and code"
description: "The console, the AWS CLI, the SDKs and the API underneath them all, infrastructure as code with AWS CloudFormation, and how to tell a one-time task from one worth automating."
section: "How AWS Is Built"
order: 9
---

Remember the bakery chain from [lesson 02](/learn/clf-c02/02-service-and-deployment-models), with forty shops and two developers. Customers can now attach a photo of the cake they want, so the ordering site needs somewhere to keep the photos. On Monday one of the developers signs in to AWS in her browser, fills in a form and creates a storage bucket. It takes two minutes.

On Tuesday the upload feature goes live, and from then on the site's own code puts every customer's photo into that bucket, hundreds of times a day, with no person involved. In March the bakery wants a test copy of the whole ordering site, with a bucket set up exactly like the real one, and later a copy in a second Region. Nobody remembers which boxes were ticked on Monday.

Three jobs, three different tools, and the exam asks you to pick the right one for each. The trick is that underneath, all of them do the same thing.

> [!IDEA]
> Every tool for using AWS ends in the same API call. What differs is who makes the call (a person, a script, your application or a template) and how easily the work can be repeated.

## One API underneath everything

An **API** (application programming interface) is the list of operations a program can ask a service to perform. Every AWS service has one. Amazon S3's API has an operation called CreateBucket, Amazon EC2's has RunInstances, and every other service has its own list. A call is an HTTPS request to the service, signed with credentials that prove who is asking. AWS checks that the caller is allowed to do it, then does it.

Every way of using AWS is a different way of making those calls. Here is Monday's bucket, made four ways.

![One task done four ways: creating a bucket for the bakery's order photos. A person clicks Create bucket in the console, a person or a script runs aws s3 mb in the AWS CLI, the application calls create_bucket through an SDK, and a CloudFormation template declares a resource of type AWS::S3::Bucket. All four arrows meet at the same API call, CreateBucket, and every way produces the same bucket.](/learn/clf-c02/09-four-ways.svg)

Read the picture from left to right: four tools, four kinds of caller, and every arrow lands on the same operation. The bucket is the same whichever way it was made. AWS also treats every request the same way: it checks the caller's permissions (lesson 11 explains how) and records the call in AWS CloudTrail, which lesson 15 covers. CloudTrail's documentation lists actions from the console, the CLI, the SDKs and the APIs side by side, because to AWS they are all API calls.

For a developer, the frame is familiar: the console is a user interface over the API, the CLI is a command-line client for it, and an SDK is a client library for it.

One practical difference follows. The console signs you in through a login page in the browser. The CLI and the SDKs run without one, on a laptop, a server or inside an application, so they need credentials stored where they run. Lesson 12 covers access keys and where credentials belong.
