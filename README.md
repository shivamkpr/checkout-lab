# Checkout Lab

[**Try the demo**](https://shivamkpr.github.io/checkout-lab/) · [The decision](#the-decision) · [Run locally](#run-locally)

**The bank approved 95% of payment attempts in both groups. The new checkout still had 1,900 fewer orders.** A shopper who never sees Pay never reaches the bank.

I built a short, interactive experiment for a fictional record store. You can try the broken cart, decide whether to roll out one-tap checkout and compare your call with a rule set before the test. All counts are invented. This is a product decision exercise, not a live store, customer study or sales claim.

![Checkout Lab: compare the two funnels, try each checkout and choose a rollout action.](checkout.png)

## Try it

1. Choose **Mobile**, then **Rates**. Select a funnel row to see which carts stopped there. Try paying in the replay, then switch it to **Variant**.
2. Check **Desktop** before choosing **Hold**, **Fix & retest** or **Expand gradually**. Changing the filter never changes the release rule.
3. Open **After the repair**. Try the fallback and make a second call. Download both cohorts as a CSV or save your decision and the evidence as Markdown.

The replay illustrates one cart. Your clicks do not change the counts. Decisions stay in memory until you reload. No accounts, analytics or payments.

### Run locally

With Node.js 22.12+ and npm:

```sh
npm ci
npm run build
npm run preview
```

Open [localhost:4173](http://127.0.0.1:4173), or double-click the built **dist/index.html**. That single file includes all styles, scripts, artwork and dependency notices and works offline. For development use `npm run dev`; for the model and export tests use `npm test`.

The demo is a copy of that built file at **docs/index.html**. After a change, build again and replace it.

## The decision

The store wants more returning shoppers to finish an order. Removing the last confirmation might save a tap. It might also create duplicate or unintended purchases. I would start with in-stock carts that already have a valid address and saved card. Otherwise a missing address could look like a checkout failure.

| Each test has its own control | Control | Variant | Change | My call |
|---|---:|---:|---:|---|
| One-tap: orders / 25,000 eligible carts | 19,380 (77.52%) | 17,480 (69.92%) | -7.60 pp | Stop. Keep the original checkout. |
| With a fallback: orders / 25,000 eligible carts | 19,285 (77.14%) | 20,330 (81.32%) | +4.18 pp | Expand in stages, with a rollback switch. |

**Why I stopped the first test.** On mobile, 3,600 variant carts never saw Pay, compared with 60 in control. That is 3,540 more carts without the option to pay, not 3,540 lost sales. Mobile orders were down 2,280. Desktop gained 380. The store ended up with 1,900 fewer orders across equally sized groups.

**What I would change.** Serve the original Pay button if one-tap fails to initialize. Make sure only one handler can submit the payment. Verify the missing action by reproducing the failure and checking the event stream against the order ledger. Missing tracking and a missing button can look the same in a funnel.

**Why I would expand the repair.** In a new, independent test, 99.7% of carts in each arm saw Pay on each device. Completion rose on both devices. The variant had 1,045 more orders than its own control. These are not recovered orders from test one. The test compares the whole repaired flow with the original checkout, not the fallback in isolation.

## Measurement contract

The [eight input rows and decision logic](src/experiment.js) are the source for the chart, raw table and downloads. Each test mimics a 50/50 split **before** checkout renders: 15,000 mobile and 10,000 desktop carts per arm. Counts are nested, with at most one attempt and one order per cart. An approved attempt always creates an order in this example.

| Event | When to count it | Why |
|---|---|---|
| Eligible | The server assigns a qualifying cart, even if rendering fails | Stable denominator |
| Pay shown | An enabled payment action becomes visible | Detect an unreachable checkout |
| Attempt | The payment provider receives the request | Separate a rendering failure from a decline |
| Order | A confirmed order exists in the ledger | Measure the shopper's outcome |

In a real experiment, use a stable assignment, deduplicate by cart and reconcile client events with server orders. Track repeated attempts separately. Do not drop carts that never render.

- **Primary:** orders / eligible carts. Weight by cart counts, not by averaging device percentages.
- **Diagnostic:** orders / attempts. Attempting is itself affected by checkout design. The approval measure cannot tell us what happened to all assigned carts.
- **Rule:** advance only if the lower end of the approximate 95% interval for overall completion lift is at least +1 percentage point (pp). On **each** device, visibility may fall by at most 0.5 pp and approval by at most 1 pp. Missing rates block expansion.
- **Why these cutoffs:** for this exercise, one additional order per 100 carts is worth the change. Even a small loss of access matters, so visibility has a tighter limit. These are illustrative choices, not industry standards.

For independent control and variant proportions `a` and `b`, the interval in pp is `100 * ((b - a) +/- 1.96 * sqrt(a*(1-a)/na + b*(1-b)/nb))`. It runs from -8.37 to -6.83 pp in the first test and +3.47 to +4.89 pp in the second. The device checks use point estimates. These fixed counts illustrate a rule, not a statistical finding about real people.

## What would change my mind

Before a real launch I would agree on the minimum worthwhile improvement with finance, size the test, choose a fixed readout window, and check assignment balance and logging. I would compare completed, non-refunded orders per eligible shopper after the return window, not just initial orders. A rise in duplicate charges, refunds or support contacts would pause expansion even if the lab's rule passed.

To test the lab itself, give a reviewer the assignment **"Decide what ships and tell me who could still be harmed."** Without prompting, record whether they check both devices, name the missing denominator and compare the repair with its own control. Report completions over attempts and the mistakes, not just positive feedback. No usability results are claimed here.

This is a personal portfolio prototype. An AI coding assistant helped design and implement it.
