# 15. Light design with layered surfaces, no dark mode

- Status: Accepted
- Date: 2026-12-13

## Context

I redesigned Jobtrail. The old look had a black hero stage, flat grey cards and a dark mode toggle. The new look builds pages from light layers: a soft gradient page head, grey and lilac surfaces, and white cards on top. I tried two dark versions of these layers, one black and one graphite. In both the layers lost their contrast and the pages looked muddy.

## Decision

Jobtrail has one light design and no dark mode. I removed the theme toggle, the theme service and the dark palette. All colors come from one palette in `_variables.scss`.

## Consequences

- One palette to maintain, and every page only has to look right once.
- Surfaces, cards and status colors keep their contrast without a second set of values.
- People who prefer dark mode don't get it in Jobtrail.
- The theme choice is no longer stored in localStorage, so the privacy policy needs an update.
