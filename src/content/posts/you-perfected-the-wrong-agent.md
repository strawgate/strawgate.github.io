---
title: "You Perfected the Wrong Agent"
description: "Give a developer a setup command and they might paste it straight back into the chat. What does your eval say the agent should do next?"
pubDate: 2026-07-13
tags: ["Product", "Agents", "Evals"]
draft: false
---

Suppose you're building an onboarding agent for an observability product. I happen to have one of those handy.

You put a command on the setup page. There's a little copy button next to it. Somewhere on the same page there's a chat box with a very helpful agent that knows everything there is to know about setting up your product.

Somebody clicks the copy button, pastes the command into the chat box and hits enter.

What's the right answer?

I'd like to know how many of us would have thought to put that in the eval suite.

## Look how helpful I've been

If I were writing the first version of that suite, I'd probably start with something like this.

> How do I instrument my FastAPI application with Logfire?

I've given the agent the language by implication, the framework, the product, the fact that I have an application, and a pretty good indication that I know what the word “instrument” means.

That's very generous of me.

Now I can write a bunch of useful checks. Does the package exist? Does the example import? Does the app start? If I make a request, do I get a trace? I can run the example against several versions of Python and tell you exactly which model generated working code most often and how much I paid per working example.

I'd be pretty happy with that eval.

Meanwhile, back in the chat box, we have a command.

## Where did you expect that to run?

Maybe the developer thinks the agent can run it. That's a fairly reasonable assumption if the last three agents they used could run shell commands.

Maybe they want to know what the command will change before they run it. I spent a good chunk of my career in security and I'd be delighted if more people asked that question.

Maybe they already ran it, nothing showed up, and they're starting the conversation by telling us what they tried.

I can spend quite a bit of money on a better model and it'll have exactly as much information as you and I have about which question this person is asking.

The product knows which page the developer is on. It put the command there. It may know that the developer just copied it. It can check whether the project has received a trace. The application hosting the agent certainly ought to know whether the agent has access to a terminal on the developer's machine.

How much of that did we bother to tell the agent?

## I have a much cheaper experiment

Change the copy button to say **Copy command**. Put “Run this in a terminal in your project directory” next to it. Give the developer a way to tell when the first trace has arrived.

If fewer people paste the command into chat, that's interesting. I could probably get that number down to zero by removing the chat box.

What I'd like to see is more projects receive their first trace. I'd also like to look at how long that took and what happened to the people who got stuck. The people who never opened chat are particularly inconvenient here. You can spend all day reading agent traces and never meet one of them.

## What I'd add to the eval suite

I'd keep the FastAPI test. I'd also add a few cases where the user message is *identical* and the state of the product changes.

- A new project, no data yet, and a chat agent with no access to the developer's machine.
- The same command, but the project received its first trace ten seconds ago.
- The same command in a coding agent that can inspect the project and has permission to run it.

In the second case I'd be pretty annoyed if the agent walked me through installing the product again. In the third I'd be annoyed if it made me do all the typing.

Having those cases next to one another forces a product decision. What do we expect the agent to know, what can it do, and where does the developer still have to take over? If the answers differ and the inputs to the model are identical, I think we've found some work for the people building the application.

## How to tank your agent's score

Say 100 people ask the agent for help. Ninety want to know where to paste the command. The agent gets all 90 through setup. Of the ten people with trickier problems, it gets five through. If we're scoring conversations on whether the user got a trace, that's a 95% success rate.

Now give the next 100 people the clearer setup page. Say the first 90 get through on their own. The ten with trickier problems still ask for help, and this time the agent gets six of them through.

We got one more person set up. We saved 90 people a conversation with a chatbot. We even did a little better on the hard cases.

The agent's success rate on live traffic just fell from 95% to 60%.

I'd take that deal.

---

_I first wrote about this problem in [You perfected the wrong agent](https://pydantic.dev/articles/agents-week) at Pydantic. The onboarding example here is illustrative._
