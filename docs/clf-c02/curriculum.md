# CLF-C02 guide: curriculum

The guide is `content/courses/clf-c02`, titled "AWS Cloud Practitioner (CLF-C02), From Zero". It teaches the AWS Certified Cloud Practitioner exam to someone who has never used AWS, in 12 days, and is measured against the official exam guide.

## Source of truth

Everything here follows the official exam guide, read on 2026-12-19:

- Exam guide CLF-C02, version 1.3, published 2026-10-29: https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html
- Revisions page (1.0 on 2026-06-24, 1.1 on 2026-08-28, 1.2 on 2026-09-24, 1.3 on 2026-10-29). AWS publishes guide updates about one month before the exam reflects them, so a sitting in late December 2026 tests version 1.3.
- In-scope and out-of-scope service lists: the `clf-02-in-scope-services` and `clf-02-out-of-scope-services` pages of the same guide.

The exam: 65 questions (50 scored, 15 unscored and unmarked), 90 minutes, multiple choice (1 of 4) and multiple response (2 or more of 5 or more, all needed for credit), scaled score 100 to 1,000, pass at 700, compensatory scoring, no penalty for guessing. 100 USD. Domains: Cloud Concepts 24%, Security and Compliance 30%, Cloud Technology and Services 34%, Billing, Pricing, and Support 12%.

### What changed in 2026 (older prep material gets these wrong)

- **Support plans:** the guide names Basic Support, AWS Business Support+, AWS Enterprise Support and AWS Unified Operations (announced December 2025). Developer Support, classic Business Support and Enterprise On-Ramp are being retired around 2027-01-01. Teach the new names, mention the old ones once.
- **Amazon Quick** is the analytics name in the guide (QuickSight became Amazon Quick Suite in October 2025, then Amazon Quick; its BI part is Quick Sight; a November 2026 rename to "AWS Quick" is reported but the exam guide still says Amazon Quick).
- **Amazon SageMaker AI** (not "SageMaker"), **Amazon WorkSpaces Secure Browser** (was WorkSpaces Web), **Amazon Q** in scope.
- **Out of scope now:** CodeDeploy, CloudShell, CodeArtifact, CodeGuru, Device Farm, MSK, Personalize, Fraud Detector, Network Firewall, Transfer Family, Keyspaces, MemoryDB, FSx for Lustre, Wavelength, IoT Greengrass, the Elemental media services. Name them only to say "you will not be tested on this".
- Amazon Bedrock is in neither list. Mention it in the AI lesson as context, never as a tested answer.
