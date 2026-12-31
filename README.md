# Ship or Hold

[**Make the call**](https://shivamkpr.github.io/checkout-lab/) · [Six cases](https://shivamkpr.github.io/checkout-lab/#cases) · [Check your own test](https://shivamkpr.github.io/checkout-lab/#check) · [Try your ship rule](https://shivamkpr.github.io/checkout-lab/#rule) · [Vote as a team](https://shivamkpr.github.io/checkout-lab/#team) · [How it's worked out](#how-its-worked-out) · [Run it locally](#run-it-locally)

**One-tap checkout won its A/B test. Would you ship it?**

A record shop removed the confirm step from its checkout and got about four more orders in every 100 carts. More orders are coming back too, and most returns haven't arrived yet. You have to decide now.

Ship it, hold it or change it, and say how sure you are. Then see what your call was worth that day, what happened next, and what the other two calls would have done.

That's the first of six cases. Two more pages work on your own tests: one checks a result before you ship it, and the other tries your team's rule for shipping. Your team can also vote on any of them before anyone speaks.

The shops, the tests and the money are all invented. This is an exercise in judgment, not a customer study or a business result.

![The results page. One-tap took 81.3 orders per 100 carts against 77.1. So far 3.4 of every 100 one-tap orders have come back, against 2.2, and the final figure is a question mark. Beside the results are three calls to choose from and four levels of confidence.](checkout.png)

## What it does

- **It keeps the decision apart from the luck.** A good call can end badly. Yours is judged on what you could have known that day, with the outcome shown next to it.
- **It shows the calls you didn't make.** All three play out side by side.
- **It rewards reading the evidence.** Each call is the best one in two of the six cases, so no habit wins. After those, the shops are generated, each with its own prices, costs and returns, and nobody has seen them before.
- **It checks your confidence.** After three calls it compares how sure you were with how often you were right.
- **It lets you argue with the model.** Change the price, the cost of a return or how long returns take, and the answer updates.
- **It's easy to share.** Send a colleague the same shop by link. They see your call only after they make theirs. You can also save the decision as a one-page record.

## Six cases

Each one has a number that looks clear and isn't. They take about two minutes each.

| Case | |
|---|---|
| [One-tap won its test](https://shivamkpr.github.io/checkout-lab/#one-tap) | Orders are up. Most returns aren't in yet. |
| [Where did 1,900 orders go?](https://shivamkpr.github.io/checkout-lab/#orders) | The first one-tap test lost. Find the step, then decide. |
| [Can this one wait?](https://shivamkpr.github.io/checkout-lab/#wait) | Another shop, another win, and its returns are slow. |
| [14 wins that don't add up](https://shivamkpr.github.io/checkout-lab/#winners) | The board wants one number for the whole year. |
| [Cash at the door](https://shivamkpr.github.io/checkout-lab/#cod) | Orders are up 43%. One parcel in four is refused. |
| [The AI analyst is sure](https://shivamkpr.github.io/checkout-lab/#analyst) | It says ship. The meeting's at four. |

The numbers are invented, but two of the problems are well documented. Netflix found that [adding up its winning tests](https://simonejdemyr.com/docs/estimating-returns-2024.pdf) overstated the gain by 37%. [Meesho's prospectus](https://nsearchives.nseindia.com/corporate/ADV_INE0VDM01015_09DEC2025.pdf) says 75.85% of its cash orders were delivered, against 96.39% of prepaid ones.

<details>
<summary><b>Spoilers: the best call in each case, and what it made</b></summary>

| Case | The best call | Worth that day | What happened |
|---|---|---:|---:|
| One-tap won its test | Hold 21 days | +$10,000 | $0 |
| Where did 1,900 orders go? | Fix it and test again | +$26,000 | +$40,000 |
| Can this one wait? | Ship it | +$292,000 | +$369,000 |
| 14 wins that don't add up | Report about +9% | +$325,000 | +$360,000 |
| Cash at the door | Offer it to everyone | +₹245,000 | −₹201,000 |
| The AI analyst is sure | Keep the old checkout | $0 | $0 |

The best call loses money in one of them. That's on purpose: a good bet can still lose, and it shouldn't count against you.

</details>

<details>
<summary><b>Spoilers: all three calls in the first case</b></summary>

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

This is the shop from the first case, when 12 tests in 100 clearly win:

| Keeping a change costs | Ship anything that looks better | Ship the first day it hits 95% | Wait for 95% | The best rule |
|---:|---:|---:|---:|---:|
| $5,000 | 73% | 53% | 44% | 75% |
| $20,000 | Loses money | 42% | 53% | 59% |

So there's no one right bar. When a change is cheap to keep, waiting for 95% turns down three in four of the changes worth shipping. When it's expensive, shipping anything that looks better loses money. This project's own first rule, a full point at the low end of the range, keeps 2% in the cheap case.

The page also uses 78 real tests that [ASOS published](https://osf.io/64jsb/). 225 of 381 results passed 95% confidence at some point while they ran. By the end, 120 of those had dropped back. That's a fair warning about looking early, but it can't say what a rule would have earned, because nobody knows the true effects.

The [model](src/rule.js) leaves out harm a test can't see, like returns that come later. If a change could do that, use a stricter rule.

## Vote as a team

In most reviews, the first person to speak sets the answer. [Pick a case](https://shivamkpr.github.io/checkout-lab/#team), a shop nobody has seen or a test of your own, and put the invite in your team's chat instead. Everyone gets the same evidence, makes the call alone and pastes back one sealed line, like `Vote from Priya: 7k2`.

Paste the chat into the page and open every vote at once. It shows where you disagree and who should speak first. On a case, it then shows what each call was worth and whether going with the majority would have got it right.

The chat carries the votes, so there's no server and nobody signs up. The seal stops a glance, not a cheat: anyone who reads [the code](src/team.js) could open one.

## How it's worked out

When the test ends, three things are still unknown: the real lift, the real return rate and how much faster one-tap orders come back. The model plays out 16,384 combinations that fit the test. A call is worth its average profit over the next 90 days of orders, against keeping the old checkout, once every return is in.

The other cases work the same way, each with its own three or four unknowns. They're listed on the result page, under "How this is worked out".

What happened is one of those futures. In the cases I picked it by hand, and in the first it's worse than average. In the generated shops it's drawn at random.

The assumptions are mine. None of them come from a real shop.

| Assumption | In the first case |
|---|---|
| How long returns take | About 95% arrive within four weeks and the last one within six |
| How much faster one-tap returns could arrive | Up to 40% |
| Card fee, lost on a return | 2.9% plus $0.30 |
| Hold | Wait 21 days, until about 95% of the test's returns are in, then ship only if the win still pays |
| Change | Add a ten-minute undo and run a second test: 28 days, $8,000 |
| What the undo does | Keeps 65% to 95% of the win, with returns up to 12% above normal |

**The 40% matters most.** This early, faster returns look the same as more returns, so the test can't settle it. At 0%, changing it is the best call. Above about 60%, shipping pays on average. You can move it on the page.

Hold and Change each rely on one more sample, so either can still give the wrong answer. The model leaves out repeat purchases, lost trust, support time and fraud. Most of these would make unwanted orders look even worse.

The [model](src/engine.js) is plain functions, and so are the [cases](src/cases.js) and the [shop generator](src/stores.js). One of the [tests](model.test.js) plays the first case 4,000 times and checks that each call earns, on average, what the page said it was worth.

### In a real shop

I'd agree with finance on the smallest win worth having before the test starts, and run it long enough to see the returns. I'd judge it on profit per cart. Orders alone would mislead you, even if you count only the ones people keep: this shop keeps about one more in every 100 carts, and shipping still loses money. I'd also put one-tap behind a switch, so it could be turned off the same day.

## Does it work?

I don't know yet. The sums are tested, but nobody has been counted using it. [Here's how I'll find out](EVIDENCE.md), written before I count anyone:

- **Do people come back without being asked?** At least 5 of 15 have to, or I stop adding cases.
- **Is it better to start with the decision, or explain first?** An experiment on the first screen, built and switched off. It needs 388 people in each group.

## Run it locally

With Node.js 22.12 or later:

```sh
npm ci
npm run build
npm run preview
```

Open [localhost:4173](http://127.0.0.1:4173), or double-click **dist/index.html**. The build is one file with everything in it, so it works offline. Use `npm run dev` while you work on it and `npm test` to run the tests.

The live site is **docs**. After a change, build again and copy everything in **dist** over it. The small folders in there give each case's link its own title and picture.

## Privacy

There are no accounts and no server. Your calls, your ship rule and any numbers you put in stay in your browser.

The page has one experiment in it, which counts how many people open and finish the first case. It's off unless [measure.json](docs/measure.json) has a key in it. When it's on, the footer says so and has a button to opt out, and it never sends who you are or what you chose. [Everything it sends is listed here](EVIDENCE.md#what-it-sends).

If I send you a link with your name in it, it asks before counting your visits. That count stays in your browser too, and you see it before you send it to me.

A link you share carries what's needed to open it: your call in scrambled form, so a colleague won't read it by accident, and your numbers if it's your own test or your own ship rule. It isn't encrypted. The calendar reminder's link does the same unless you untick the box. All of it sits after the # in the address, which browsers don't send to servers. A team vote is a line of text with your name on it, and it goes only where you paste it.

This is a personal project. An AI coding assistant helped design and build it.

## License

[MIT](LICENSE). You can use, change and share this code, as long as you keep the copyright notice.

Two things have their own licenses. The test results in [asos.js](src/asos.js) are a summary of the [ASOS Digital Experiments Dataset](https://osf.io/64jsb/), which is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The built page contains React and two fonts, and their licenses are inside it.
