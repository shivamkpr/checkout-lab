# Does it work?

I don't know yet. Nobody has been counted, so there are no results here.

There are two questions I want answered. For each one, this page says who I'll count, how many, and what I'll do with the answer. I wrote it before counting anyone, so I can't move the bar once I've seen the numbers. If I change the plan, the [history of this file](https://github.com/shivamkpr/checkout-lab/commits/main/EVIDENCE.md) will show it.

## 1. Do people come back without being asked?

| | |
|---|---|
| **Who** | 15 people who run A/B tests at work, or are learning to. I'll ask them myself. |
| **How** | Each gets a link with their name in it. If they say yes, their own browser counts the days they come back over the next two weeks, the cases they finish and the tests they check. It sends nothing. At the end they send me one line, and they see it first. |
| **The bar** | At least 5 of the 15 come back on another day without a message from me, and at least 3 bring someone who finishes a case. |
| **If it passes** | I'll keep adding cases, and ask whether their teams would use it together. |
| **If it doesn't** | I'll stop adding cases and write up what didn't work. |

Opening the page isn't enough for a day to count. They have to tap, type or scroll. The first day never counts, and anyone who doesn't answer counts as not coming back.

**What it can't show:**

- **The true rate.** With 15 people, 5 coming back could mean anything from 12% to 62%.
- **What strangers would do.** These are people I know, and knowing you're counted can bring you back out of politeness.
- **Every visit.** Safari clears what a site has saved after a week without a visit, so a missing count means I'll ask them. It doesn't mean they stayed away.

**Result:** not started.

## 2. Is it better to start with the decision, or explain first?

The first case can open in two ways. One goes straight to the decision: "One-tap checkout won its test. Would you ship it?" The other says what the site is for, then gets to the same case. Everything after that is identical.

| | |
|---|---|
| **Who** | People opening the first case for the first time, split evenly at random. |
| **What I'll compare** | The share who finish the case within a day. Finishing means the ending has played. |
| **When it stops** | At 388 people in each group, or after 90 days. |
| **What I'll do** | Keep the opening that more people finished, even if the gap is small. Both are already built, so a wrong pick costs little. |
| **What I'll say** | That one is better, only if the gap is seven points or more. If the 90 days run out first, I'll publish the counts and claim nothing. |
| **When I'll throw it out** | If the two groups differ in size by more than chance explains (p < 0.001). That would mean the counting is broken. |

With 388 people in each group, a real move from 40% to 50% would show up four times in five. I won't compare the two before then. Stopping on the first day one looks ahead is how tests mislead people, and this site has [a page about that](https://shivamkpr.github.io/checkout-lab/#rule).

**Who's left out:** testers from the first question, people who arrive to vote or by a colleague's link, anyone whose browser has already saved something from this site, and any browser that asks not to be tracked. Ad blockers will probably stop some of the messages. That should hit both groups equally.

**Result:** not started.

| Opening | Opened it | Finished it | Share |
|---|---:|---:|---:|
| Starts with the decision | | | |
| Explains first | | | |

### What it sends

It's switched off. Nothing is sent until [measure.json](docs/measure.json) has a key in it, and copies of this project never send anything.

When it's on, each person sends two messages at most: one when the first case opens and one when its ending has played. Each holds the event, which opening they saw, this project's key and a random ID that PostHog, the analytics service, requires. The two IDs are different, so nobody can match them up. It doesn't use cookies. The browser keeps a note of which opening it showed, so a second visit looks the same.

The footer says all this is happening and has a "Don't count me" button. Someone who clicks it is still in the first count, because there's no way to find their message. Like any website, PostHog's server sees the address a message comes from, so the project has to be set to throw that away.

### How to switch it on

1. Create a PostHog project in the EU region. Check that **Discard client IP data** is on.
2. Check that a note in the footer and a way out are enough where your visitors are. Some places want a yes before a page saves anything it doesn't need.
3. Paste the project's key, which starts with `phc_`, into [docs/measure.json](docs/measure.json) and commit it.
4. Open the site in a private window and check that one `opened` message arrives. Until then this has only been tested against a stand-in.
5. In PostHog, chart `opened` and `finished`, each split by `version`. Start after your own visit, so it isn't counted.

To stop it, empty the key.
