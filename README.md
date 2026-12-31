# Ship or Hold

[**Make the call**](https://shivamkpr.github.io/checkout-lab/) · [Check your own test](https://shivamkpr.github.io/checkout-lab/#check) · [Try your ship rule](https://shivamkpr.github.io/checkout-lab/#rule) · [How it's worked out](#how-its-worked-out) · [The shop's first test](#the-shops-first-test) · [Run it locally](#run-it-locally)

**One-tap checkout won its A/B test. Would you ship it?**

A record shop removed the confirm step from its checkout and got about four more orders in every 100 carts. More orders are coming back too, and most returns haven't arrived yet. You have to decide now.

Ship it, hold it or change it, and say how sure you are. Then see what your call was worth that day, what happened next, and what the other two calls would have done.

The shop, the test and the money are all invented. This is an exercise in judgment, not a customer study or a business result.

![The results page. One-tap took 81.3 orders per 100 carts against 77.1. So far 3.4 of every 100 one-tap orders have come back, against 2.2, and the final figure is a question mark. Beside the results are three calls to choose from and four levels of confidence.](checkout.png)

## What it does

- **It keeps the decision apart from the luck.** A good call can end badly. Yours is judged on what you could have known that day, with the outcome shown next to it.
- **It shows the calls you didn't make.** All three play out side by side over the same 90 days of orders.
- **It rewards reading the evidence.** After the first shop, the rest are generated, each with its own prices, costs and returns. Every call is the best one about a third of the time, so no habit wins.
- **It checks your confidence.** After three shops it compares how sure you were with how often you were right.
- **It lets you argue with the model.** Change the price, the cost of a return or how long returns take, and the answer updates.
- **It's easy to share.** Send a colleague the same shop by link. They see your call only after they make theirs. You can also save the decision as a one-page record.

<details>
<summary><b>Spoilers: what each call was worth in the first shop, and what happened</b></summary>

| Call | Worth that day | Nine in ten futures | What happened |
|---|---:|---:|---:|
| Ship it | −$48,000 | −$198,000 to +$72,000 | −$163,000 |
| Hold 21 days | +$10,000 | $0 to +$55,000 | $0 |
| Change it | +$3,300 | −$11,000 to +$24,000 | +$2,200 |

All of this is profit against keeping the old checkout. A kept order earns $6.39 and a returned one costs $18.61, so the win can afford 8.9% of one-tap orders coming back. The usual rate is 8%. In the end 11.4% came back.

Shipping looks right at first. Extra sales count on the day and returns arrive late, so the shop is ahead for the first two weeks. Then it falls behind and stays there.

</details>

## Check your own test

[Put in the counts from an A/B test](https://shivamkpr.github.io/checkout-lab/#check) and what an order earns. It checks that the split was even, then tells you how high returns, refunds, cancellations or chargebacks can go before the win stops paying.

Make the call there and say how sure you are that the win will hold. You get a one-page record, a link that asks a colleague for their call before showing yours, and a calendar reminder for the day the late orders are in. Enter the final rate that day and it scores your forecast. After about 20, it can tell you whether you're as good a judge as you feel.

The [sums](src/check.js) are short: a normal approximation for the difference in conversion, and one break-even rate. The limit is the rate at which the new version earns no more than the old one, if the old version stays at your normal rate.

## Try your ship rule

Most teams wait for 95% confidence. [Put in your rule](https://shivamkpr.github.io/checkout-lab/#rule), how often your tests clearly win and what a shipped change costs to keep. The page tries that rule on 200,000 simulated tests and shows how much of the profit on offer it keeps.

This is the first shop, when 12 tests in 100 clearly win:

| Keeping a change costs | Ship anything that looks better | Ship the first day it hits 95% | Wait for 95% | The best rule |
|---:|---:|---:|---:|---:|
| $5,000 | 73% | 53% | 44% | 75% |
| $20,000 | Loses money | 42% | 53% | 59% |

So there's no one right bar. When a change is cheap to keep, waiting for 95% turns down three in four of the changes worth shipping. When it's expensive, shipping anything that looks better loses money. This project's own first rule, a full point at the low end of the range, keeps 2% in the cheap case.

The page also uses 78 real tests that [ASOS published](https://osf.io/64jsb/). 225 of 381 results passed 95% confidence at some point while they ran. By the end, 120 of those had dropped back. That's a fair warning about looking early, but it can't say what a rule would have earned, because nobody knows the true effects.

The [model](src/rule.js) leaves out harm a test can't see, like returns that come later. If a change could do that, use a stricter rule.

## How it's worked out

When the test ends, three things are still unknown: the real lift, the real return rate and how much faster one-tap orders come back. The model plays out 16,384 combinations that fit the test. A call is worth its average profit over the next 90 days of orders, against keeping the old checkout, once every return is in.

What happened is one of those futures. I picked the first shop's by hand, and it's worse than average. Every other shop's is drawn at random.

The assumptions are mine. None of them come from a real shop.

| Assumption | In the first shop |
|---|---|
| How long returns take | About 95% arrive within four weeks and the last one within six |
| How much faster one-tap returns could arrive | Up to 40% |
| Card fee, lost on a return | 2.9% plus $0.30 |
| Hold | Wait 21 days, until about 95% of the test's returns are in, then ship only if the win still pays |
| Change | Add a ten-minute undo and run a second test: 28 days, $8,000 |
| What the undo does | Keeps 65% to 95% of the win, with returns up to 12% above normal |

**The 40% matters most.** This early, faster returns look the same as more returns, so the test can't settle it. At 0%, changing it is the best call. Above about 60%, shipping pays on average. You can move it on the page.

Hold and Change each rely on one more sample, so either can still give the wrong answer. The model leaves out repeat purchases, lost trust, support time and fraud. Most of these would make unwanted orders look even worse.

The [model](src/engine.js) is plain functions, and so is the [shop generator](src/stores.js). One of the [tests](model.test.js) plays the first shop 4,000 times and checks that each call earns, on average, what the page said it was worth.

### In a real shop

I'd agree with finance on the smallest win worth having before the test starts, and run it long enough to see the returns. I'd judge it on profit per cart. Orders alone would mislead you, even if you count only the ones people keep: this shop keeps about one more in every 100 carts, and shipping still loses money. I'd also put one-tap behind a switch, so it could be turned off the same day.

## The shop's first test

Before one-tap won, it lost. Banks approved 95% of payments in both groups, yet the new checkout took 1,900 fewer orders. [Find where they went.](https://shivamkpr.github.io/checkout-lab/#first-test)

| Each test has its own control | Control | Variant | Change |
|---|---:|---:|---:|
| One-tap: orders from 25,000 carts | 19,380 (77.52%) | 17,480 (69.92%) | −7.60 points |
| With a fallback Pay button: orders from 25,000 carts | 19,285 (77.14%) | 20,330 (81.32%) | +4.18 points |

This project used to end there, with the repaired version winning and a recommendation to expand it in stages. Returns were only a note about what to check later. Ship or Hold picks up at that win and puts the returns into the decision.

<details>
<summary><b>How the first test is measured</b></summary>

The [eight rows of counts and the release rule](src/experiment.js) feed the chart, the table and the download. Each test mimics a 50/50 split before checkout loads: 15,000 mobile and 10,000 desktop carts per group, with at most one attempt and one order per cart.

| Event | When to count it | Why |
|---|---|---|
| Eligible | The server assigns a qualifying cart, even if the page fails to load | Keeps the denominator stable |
| Pay shown | A working Pay button becomes visible | Catches a checkout nobody can use |
| Attempt | The payment provider receives the request | Separates a page failure from a declined card |
| Order | A confirmed order exists in the ledger | Measures what the shopper got |

- **Main measure:** orders from eligible carts, weighted by cart counts.
- **Diagnostic:** orders from attempts. Checkout design changes who gets to attempt, so approval alone can't describe every cart.
- **Release rule:** advance only if the lower end of the 95% interval for overall lift is at least +1 point. On each device, visibility can fall by at most 0.5 points and approval by at most 1.
- **Intervals:** a normal approximation for independent proportions. The first test runs from −8.37 to −6.83 points and the second from +3.47 to +4.89. The device checks use point estimates.

The cutoffs are choices I made for this exercise, not industry standards.

</details>

## Run it locally

With Node.js 22.12 or later:

```sh
npm ci
npm run build
npm run preview
```

Open [localhost:4173](http://127.0.0.1:4173), or double-click **dist/index.html**. The build is one file with everything in it, so it works offline. Use `npm run dev` while you work on it and `npm test` to run the tests.

The live page is a copy of that file at **docs/index.html**. After a change, build again and replace it.

## Privacy

There are no accounts, analytics or server. Your calls, your ship rule and any numbers you put in stay in your browser.

A link you share carries what's needed to open it: your call in scrambled form, so a colleague won't read it by accident, and your numbers if it's your own test or your own ship rule. It isn't encrypted. The calendar reminder's link does the same unless you untick the box. All of it sits after the # in the address, which browsers don't send to servers.

This is a personal project. An AI coding assistant helped design and build it.
