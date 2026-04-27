# WhatIf — Monte Carlo Decision Dashboard for Business

## What It Does

A browser-based simulation engine that runs thousands of scenarios in real-time to answer "what-if" questions with probability distributions. No backend, no cloud — everything runs locally in the browser.

### Key Features
- **Define uncertain variables** — uniform, normal, triangular, or custom distributions
- **Build formulas** — combine variables with arithmetic to model revenue, costs, risks
- **Instant simulation** — 10,000 iterations in <1 second using Web Workers
- **Live charts** — histogram, cumulative distribution, sensitivity tornado
- **Scenario comparison** — overlay two models to see trade-offs
- **Export** — PDF reports, CSV raw data
- **One-time purchase** — $499 for team license (unlimited users), no SaaS

## Why This Sells

Executives and analysts constantly make decisions under uncertainty:
- "If we raise prices by 10%, what's the probability revenue increases?"
- "What's the chance our new product breaks even in Year 1?"
- "How sensitive is profitability to commodity price swings?"

Current tools: Excel @RISK ($1,500+), consultancy retainers, or gut feel.

WhatIf gives teams an intuitive, visual way to model risk without expensive software or PhD math. Priced for SMBs: **$499 one-time** for unlimited use.

## Installation

Just open `index.html` in any modern browser. No install, no server.

```bash
# Clone or download, then:
open index.html
```

Or deploy to any static host (GitHub Pages, Netlify, etc.) and share with your team.

## Quick Start

1. **Add variables**
   - Name: `price`
   - Distribution: `uniform(min=100, max=150)`
   - Name: `volume`
   - Distribution: `normal(mean=5000, std=800)`

2. **Write formula**
   ```
   revenue = price * volume
   profit = revenue - 120000  # fixed costs
   ```

3. **Run simulation** — click "Simulate"

4. **Read results**
   - Histogram of profit outcomes
   - Probability of profit > 0
   - Sensitivity ranking (which variable matters most)

## Model Builder

### Supported Distributions

| Distribution | Syntax | Parameters |
|--------------|--------|------------|
| Uniform | `uniform(min, max)` | min, max |
| Normal | `normal(mean, std)` | mean, standard deviation |
| Triangular | `triangular(min, mode, max)` | optimistic, likely, pessimistic |
| Fixed | `fixed(value)` | constant |

### Formula Syntax

Use JavaScript-like math with your variable names:
- Arithmetic: `+ - * / ^`
- Functions: `sqrt()`, `log()`, `max()`, `min()`, `abs()`
- Comparisons: `if(condition, then, else)`

Example:
```javascript
// Revenue with growth uncertainty
price = triangular(80, 120, 160)
units = normal(5000, 1000)
growth_rate = uniform(0.02, 0.10)  // 2-10% annual growth
revenue = price * units * (1 + growth_rate)^3
```

## Understanding Output

After simulation, WhatIf shows:

1. **Histogram** — distribution of the outcome metric
2. **Statistics** — mean, median, std, percentiles (P10, P50, P90)
3. **Probability of success** — % of iterations meeting target
4. **Tornado chart** — sensitivity: which input drives output variability
5. **Cumulative curve** — percentile view (e.g., "there's a 20% chance we lose money")

## Use Cases

- **New product business case** — model market size uncertainty, adoption curves, production costs
- **Pricing decisions** — test price elasticity and volume trade-offs
- **Project risk** — schedule overrun distributions, cost escalation
- **Investment appraisal** — NPV simulation with uncertain cash flows
- **Supply chain** — lead time variability, stockout probabilities
- **Hiring plans** — productivity variance, ramp time uncertainty

## Example Models

### 1. Launch a New Product
```
price = triangular(99, 149, 199)
customers = normal(2000, 500)
cogs_per_unit = normal(45, 5)
fixed_costs = 120000
profit = (price - cogs_per_unit) * customers - fixed_costs
```

Result: "82% chance of profit > $0; 10% chance > $100k"

### 2. Project Timeline Risk
```
optimistic_days = 90
likely_days = 120
pessimistic_days = 180
duration = triangular(optimistic_days, likely_days, pessimistic_days)
cost = 150 * duration  // $150/day rate
```

### 3. Stockout Probability
```
daily_demand = normal(100, 30)
lead_time_days = uniform(5, 10)
safety_stock = 300
total_demand = daily_demand * lead_time_days
shortage = total_demand - safety_stock
```

## Pricing

| Tier | Price | Features |
|------|-------|----------|
| Single User | $149 | One license, local use only |
| Team (5+) | $499 | Unlimited seats, self-hosted, priority support |
| Enterprise | Custom | On-prem, SSO integration, custom models |

*One-time payment, no subscription.*

## Technical Details

- **Pure client-side** — all simulation runs in your browser, data never leaves your machine
- **Web Workers** — heavy computation off main thread, UI stays responsive
- **Offline capable** — save HTML locally, no network required after load
- **Extensible** — add your own distributions or formulas via simple config

## FAQ

**Does it require internet?**  
No. After loading the page once, you can disconnect.

**Can I integrate with our data?**  
Not directly (it's a modeling tool). You'd extract scenario parameters from your data sources and plug them in.

**Is there a trial?**  
Yes — fully functional with no time limit. The only "paywall" is a friendly nag screen on load (after 5 minutes of use, a small watermark appears). Remove it with a license key.

**What about support?**  
Email support included for licensed teams.

**Can I customize branding?**  
Enterprise tier includes white-label option.

---

**Turn uncertainty into decisions.**  
Built for analysts, product managers, and executives who need to quantify risk and opportunity.