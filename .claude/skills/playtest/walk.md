# playtest walk

Walk the running app twice, first as the **owner**, then as the **partner**, and
report what each one sees against the FRD screen states. This is a walkthrough,
not a test suite: the goal is a plain account of what a person would meet.

## Setup

1. **Target.** Use the URL from the arguments. Without one: if `package.json` has
   a `dev` script, start it (`pnpm dev`) and use its local URL; otherwise use the
   loop prototype at `docs/loop-prototype/index.html`, owner side only (it has no
   partner view).
2. **Browser.** Use the built-in browser pane (`mcp__Claude_Browser__*`). Set the
   viewport to 390 × 844 (the reference phone). Read pages with `read_page` /
   `get_page_text`; take a screenshot only where the state is visual (a plant
   stage, a skeleton, a banner).
3. **States list.** Open `research/frd/source/frd-source.md` §4.2 and list every
   `SC-##/<state>` row with its "Required content". The owner walks SC-01, SC-02
   and SC-03; the partner walks SC-04.

## The owner walk

Reach each owner state the build supports, in this order, using only what a
person can do (tap, type, open a sheet), plus these setup aids:

- a fresh profile or cleared site data for `SC-03/setup` and `SC-01/empty`;
- the browser's offline emulation for `SC-01/offline`;
- a dev-only control when the build has one (the prototype's `Dev` menu on
  localhost moves the clock).

Order: first run (`SC-03/setup`) → empty garden → first tap (`SC-01/tapped`, then
populated) → second tap on the same habit the same day (nothing changes, R-03) →
habit sheet (`SC-02/default`) → settings (`SC-03/default`, the viewer link) →
offline → wind-down, when the clock can reach it.

At each state, record: what is on screen, the accessible names of the tap
targets, and every visible string.

## The partner walk

Open the viewer link copied from the owner's settings (`/g/<token>`) in a fresh
tab with no owner storage. Walk `SC-04/loading` → `populated` or `empty` →
`install-prompt` → a broken link (change one character of the token) for
`SC-04/invalid-token`.

At each state, read the full accessibility tree and page text, and check the
network responses (`read_network_requests`) for `/api/garden`: the partner sees
plants, stages, season and variety names, and nothing that names or counts a habit.

## Done when

Every §4.2 state is either walked or listed as **not reachable** with the reason
(not built yet, needs a server failure, needs a real phone).

## Report

```
Target: <url>   Build: <git short sha>   Viewport: 390×844

OWNER
SC-01/empty      seen: <one line>   matches FRD: yes | no — <difference>
...
PARTNER
SC-04/populated  seen: <one line>   matches FRD: yes | no — <difference>
...
Not reachable: <state — reason>, ...

Findings (most severe first)
1. <state> — <what> — <rule or ID: FR-###, NFR-###, AGENTS.md #n, design §7.5>
```

The report names states and findings only; whether the garden feels good is the
person's call. Stop the dev server you started when the walk ends.
