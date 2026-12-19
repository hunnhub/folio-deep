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
