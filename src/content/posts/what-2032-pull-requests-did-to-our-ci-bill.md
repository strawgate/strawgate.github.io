---
title: "What 2,032 Pull Requests Did to Our CI Bill"
description: "In August we spent $18,200 on CI for Logfire. In September we ran 387,390 more minutes of CI and spent $5,700."
pubDate: 2026-10-16
tags: ["Engineering", "AI", "CI"]
draft: false
---

One of the nice things about having an agent write code for you is that you can ask it to do something else while you wait for CI.

Unfortunately, that also needs CI.

By August 30, the Logfire team at Pydantic had merged 2,032 pull requests that month. Over the same 30 days a year earlier, a team of the same size merged 365.

Before anyone puts a 5.6x productivity improvement in a slide deck, please consider that I can turn one pull request into five this afternoon and accomplish exactly the same amount of work. Bots accounted for a lot of the activity in our repository.

I can, however, tell you with a fair amount of precision what we paid to find out whether the code worked.

## The bill

We spent $3,990 on CI in June. In July we spent $10,778. In August we spent **$18,200**.

I wrote a while back about [what happens to the person reviewing all those pull requests](/writing/pull-requests-are-dead-long-live-context/). Your CI system has a similar problem, with the added convenience of being able to charge your credit card.

Through August 30, our main GitHub Actions workflow alone ran 20,659 times. That's about ten runs for every pull request we merged in that window. You pay for the pushes that go into a PR, including the ones on a branch you eventually close because the whole thing turned out to be a bad idea.

We were adding browser coverage, running more automated reviews and asking agents to iterate on their own work. I wanted to keep doing those things. How much were we paying for the machine that ran each job?

## What would you happily run twice?

On September 1 we moved to [RunsOn](https://runs-on.com/). GitHub Actions still scheduled our jobs. RunsOn started a fresh EC2 instance in our AWS account for each job and tore it down when the job finished.

AWS will give you a pretty good deal on a Spot instance if you're willing to let them take it back. How much does it cost you when they do?

Imagine a two-minute check on a branch I just pushed. At the one-minute mark the Spot instance goes away. I'm out a minute of compute, plus however long it takes to get another machine and start over. There's a perfectly good chance I've already pushed another commit.

Now imagine the exact same check running on the commit at the front of a busy merge queue. The cost of the machine is identical. The number of people who care about that extra minute has changed considerably.

We put merge queue validation, deployments and release publishing on On-Demand capacity. For jobs we could cheaply retry, we used Spot. We gave each runner size several EC2 instance families to choose from so availability in any one pool mattered less.

Then there's the extremely sophisticated optimization of giving a small job a small computer. Our runners ranged from a single ARM core to 16-core image builders. Most of the Python and TypeScript work ran on Graviton. We kept x64 where the builds or tests needed it, and kept expensive BuildKit caches on volumes we could reuse across jobs.

## The month we ran more CI

- **August** — 1,230,264 runner minutes for $18,200.
- **September** — 1,617,654 runner minutes for $5,700, including the RunsOn license, compute, storage, cache and data transfer.

That's 31% more runner minutes and a 69% smaller bill.

Divide the bill by the number of minutes and we went from **$14.79 to $3.52 per thousand runner minutes**. That's a blended rate across very different machines. A minute on a 16-core builder buys a considerably different amount of work than a minute on a single ARM core.

Suppose we'd tried to get back to June's $3,990 bill by cutting tests. At August's blended rate we could have afforded about 270,000 minutes.

We used 1.6 million the next month.

I'd have had a very long meeting about which tests to delete.

---

_The [original Pydantic post](https://pydantic.dev/articles/ai-oh-my-ci) has the weekly workflow counts and the details of our runner setup._
