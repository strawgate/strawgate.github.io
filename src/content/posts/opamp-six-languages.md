---
title: "One Protocol, Six Languages, and a WebSocket That Wouldn’t Reconnect"
description: "The Java client recovered when we dropped its TCP connection. When we closed the WebSocket politely, it got stuck. Both seemed like reasonable ways to test reconnects."
pubDate: 2026-11-11
tags: ["OpenTelemetry", "Rust", "Testing"]
draft: false
---

If you wanted to disconnect an OpenTelemetry client to see if it would reconnect, how would you go about it?

I think calling `Disconnect()` on the server is a pretty reasonable answer.

It also happens to be a great way to miss [a bug I reported in the Java OpAMP client](https://github.com/open-telemetry/opentelemetry-java-contrib/issues/3182).

The Go server's `Disconnect()` dropped the underlying TCP connection. The Java client handled the failure and reconnected. If the server took the time to send a perfectly ordinary WebSocket close frame, the client got stuck. In the original test I waited 70 seconds. No reconnect attempt. No further callback.

I particularly like this bug because you can write a real integration test, using an actual implementation of the protocol on both ends, pull the plug on one end, verify that everything recovers, and go home feeling pretty good about your test coverage.

## How I ended up testing somebody else's Java client

At Pydantic we built Fleet Management into Logfire. Say you accidentally enabled debug logging on a thousand instances of a service. You'd probably like to turn it back off. Ideally sometime before the next deploy.

[OpAMP](https://opentelemetry.io/docs/specs/opamp/) is the OpenTelemetry protocol we use to do that. An agent reports its state to a server, the server can offer it a new configuration, and the agent reports what happened when it tried to apply it.

Imagine rolling out a routine update to your management server. As each old server shuts down, it politely closes its connections. A portion of the fleet stops checking in. How do you tell those machines to turn off debug logging now?

Logfire has to work with the clients our customers already run. We put a reference server on one end of our conformance tests so we could swap out the client on the other end. We ran the same scenarios against our clients and the upstream OpenTelemetry implementations.

## The missing half of the handshake

OkHttp calls `onClosing` when the other end tells you it's closing the WebSocket. You still owe it a reply.

The Java adapter moved its state to `CLOSING` and notified the service. The service did nothing. The retry logic was waiting for `onClosed` or `onFailure`. Everybody had a perfectly reasonable idea of whose turn it was.

Even calling the adapter's own `close()` at that point wouldn't have helped. It only accepted calls while the connection was in the `RUNNING` state.

[The fix](https://github.com/open-telemetry/opentelemetry-java-contrib/pull/3192) was one line in the adapter's `onClosing` callback, on the underlying OkHttp socket.

```java
webSocket.close(1000, null);
```

The interesting part of the PR is the test. Have the server initiate the close. Wait for the reply. Wait for a second connection. Send an OpAMP message over it and decode it on the server. Then do the equally important thing and make sure that when the *application* tells the client to stop, it stays stopped.

## Which parts belong in Rust?

Take a different bug. Queue two status reports before the first one gets sent. If you stamp the sequence number on each report when you queue it, but increment the counter when you send it, both reports go out with the same number. And what if the server assigned you a new identity while the second report was sitting in the queue?

[That one was in Python](https://github.com/open-telemetry/opentelemetry-python-contrib/pull/5107). The fix was to assign the identity and sequence number just before the first send, then keep the same bytes for retries.

I'd like to make that decision exactly once.

Our OpAMP core is a state machine written in Rust. Give it an incoming message, a timer firing, or a change in local state and it tells you what to do next. We pass in time and randomness. You can give it a fairly miserable afternoon's worth of network problems without waiting until dinner to see what happens.

Rust uses the core directly. Go, Java and Node.js run it as WebAssembly. Python and .NET load a native library. We check that the native library and the WebAssembly module give us the same replies, byte for byte. [Here's how the clients fit together.](https://github.com/pydantic/opamp-clients/blob/main/docs/how-it-works.md)

## Six clients can agree on the wrong answer

Sharing the core means I can also ship the exact same bug to everybody.

We went through the OpAMP specification and gave each of roughly 300 requirements an ID. For any given MUST, we wanted to be able to point at the thing that checks it.

We modeled the protocol in TLA+ and checked it with TLC. My favorite part of that work is that we ran it in both directions. We took recorded runs of the implementation and checked whether the model allowed them. Then we had TLC generate sequences of events and asked the implementation to follow along. Kani checked properties of the individual Rust functions.

There's still a particularly annoying hole in all of this. Suppose I can show that, given a disconnect event, a running client will schedule a reconnect. What happens if the WebSocket library is still waiting for me to finish the handshake and the disconnect event never makes it to the core?

Which brings us back to that one line of Java.

When somebody tells me they have a test for reconnects, I have a follow-up question now.

*How did you hang up?*

---

_I wrote about the shared core, the formal verification work, and the rest of the bugs we found in [What we found testing OpAMP clients against the spec](https://pydantic.dev/articles/fleet-opamp-core) at Pydantic._
