---
name: "Orbit"
description: "Daily planner with tasks, habits and wellness check-ins."
colors:
  navy: "#121f39"
  cream: "#fff7ef"
  coral: "#ff8069"
  on-coral: "#201c2a"
  page: "#f7f7f5"
  surface: "#ffffff"
  inset: "#f2f3f6"
  ink: "#17243c"
  muted: "#606b7d"
  border: "#e4e6eb"
  work: "#3561af"
  study: "#8052b7"
  health: "#14765e"
  home: "#955318"
  check-outline: "#74849a"
  danger: "#bd392f"
  focus: "#508add"
typography:
  headline:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.04em"
  progress-value:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "27px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "-0.04em"
  progress-title:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "25px"
    fontWeight: 750
    lineHeight: 1.4
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.5
  task:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 675
    lineHeight: 1.5
  action:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 750
    lineHeight: 1.5
  group:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "0.01em"
  time:
    fontFamily: "Manrope, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 550
    lineHeight: 1.5
rounded:
  field: "8px"
  navigation: "9px"
  primary: "10px"
  panel: "16px"
  dialog: "18px"
spacing:
  small: "8px"
  field: "10px"
  row: "14px"
  stack: "20px"
  panel: "22px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
    typography: "{typography.action}"
    rounded: "{rounded.primary}"
    padding: "0 18px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "#ff927f"
  button-secondary:
    backgroundColor: "{colors.inset}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "38px"
  button-danger:
    textColor: "{colors.danger}"
    padding: "0"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0 10px"
    typography: "{typography.body}"
  navigation-active:
    backgroundColor: "#2b3b59"
    textColor: "#ffffff"
    rounded: "{rounded.navigation}"
    padding: "0 16px"
  filter-chip:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
    rounded: "{rounded.field}"
    height: "38px"
    padding: "0 12px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
  task-check:
    width: "21px"
    height: "21px"
    rounded: "50%"
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
  progress-dial:
    width: "110px"
    height: "110px"
    textColor: "#ffffff"
    typography: "{typography.progress-value}"
---

# Design System: Orbit

## Overview

**Creative North Star: "A day by the lake"**

The sun over the lake, the orbit mark and the progress ring share a circular shape. The scene sits behind the day's totals. Below it, thin lines separate the tasks so the eye can follow the times down the page.

Navy anchors navigation across both themes. Coral marks a choice or an action, from the date on the calendar to a completed task. The plan has the widest column, with shorter check-ins alongside it.

**Key characteristics**

- One panorama for the whole day.
- Manrope with aligned numerals for times and totals.
- Circular task and habit checks, with daily activity shown as dots.

## Colors

### Primary

The navigation rail stays navy in both themes. Coral fills the main action, selected calendar day, completed checks and progress arc. Use dark ink on filled coral controls. Cream appears on the dark sleep panel.

### Secondary

Work, Study, Health and Home use blue, violet, green and amber. The task tag carries the category name over an 11% mix of its color into the surface. Blue also marks links. The danger color identifies errors and destructive actions.

### Neutral

The tokens above describe the light theme. Load `orbit.css` after `base.css` and use the theme variables so that the same component also works at night.

| Role | CSS variable | Dark theme |
| --- | --- | --- |
| Page | `--bg` | #101829 |
| Surface | `--sf` | #192640 |
| Inset | `--sf2` | #243450 |
| Ink | `--tx` | #f5f6fc |
| Secondary text | `--mu` | #b4bfd4 |
| Divider | `--bd` | #30405c |
| Empty check | `--check-outline` | #a2adbc |
| Work, Study, Health, Home | `--k0` through `--k3` | #92bcfe, #d2adff, #6de0bd, #fac289 |
| Danger | `--c6` | #ffa492 |

## Typography

Manrope loads locally as a variable font. Segoe UI and the browser sans serif provide fallbacks. The date heading and progress figures use tight spacing. Task titles carry more weight than their times, and the tabular numerals keep time ranges aligned.

The desktop scale follows the role of each element. At 760px and below, the main heading drops to 28px, section titles to 18px and task names to 14px. Text inputs in dialogs grow to 16px.

## Layout

A sticky 236px rail borders a centered page up to 1300px wide. Horizontal padding follows `clamp(24px, 3.4vw, 62px)`. The plan fills the space beside a check-in column sized to `minmax(316px, 33%)`. Columns sit 22px apart with 20px between stacked panels.

| Maximum width | Change |
| --- | --- |
| 1160px | Narrow the rail to 210px, the check-in column to 300px and the gap to 16px. |
| 1000px | Move navigation to the bottom. Reserve 96px plus the safe area below the page. |
| 760px | Stack tasks, check-ins and notes. Give date controls a full row. |
| 400px | Reduce panel padding to 14px and keep the List and Timeline labels visible without their icons. |

## Elevation & Depth

Flat panels use a 1px border. The selected view in the List and Timeline switch casts a small shadow (`0 1px 3px #182a4320`). Dialogs use a broader shadow (`0 16px 48px #00000035`) against a translucent navy backdrop (`#07142f88`).

## Shapes

Fields, buttons and panels soften progressively as their footprint grows. The day panorama shares the dialog radius on desktop. Task checks are 21px circles. Habit checks are 18px circles. A coral ring marks today on the habit grid. Most control icons use 20px line drawings with rounded ends.

## Components

- **Navigation** pairs a line icon with a label. The current page uses a lighter navy background, white text and a coral icon. Hover brightens the label. The mini calendar fills the selected date and marks today with coral text when another date is selected.
- **Buttons** use a filled primary action and smaller bordered secondary controls. A press scales the control to 97%. Disabled buttons fade to 48% opacity. Keyboard focus draws a blue outline.
- **Choices** use a filled coral chip for a selected weekday or category in the editor. The task list names the active filter in a reset control.
- **Fields** have a minimum height of 43px in dialogs. Keep the label above the field and show error text in the danger color. The quick task field reveals Add when the form receives focus.
- **Task panels** group rows by time of day. A 60px minimum row leaves room for a title and time. Hover tints the row. Completing an item fills its check, adds a tick and strikes through the title.
- **Daily progress** uses a coral arc on a translucent track over four landscapes that follow the local clock. Divide completed tasks and scheduled habits by their combined total, round to a whole percentage and show zero for an empty day. The arc moves from the previous value over 450ms.
- **Daily check-in** pairs a row of labeled faces with an outline around the selected mood. Water uses individual glasses and two round controls. Sleep has its own edit action.

## Do's and Don'ts

### Do:

- **Do** show the percentage and separate task and habit counts together.
- **Do** preserve the 3px focus outline and its 2px offset.
- **Do** keep task names readable when they wrap.

### Don't:

- **Don't** count mood, water or sleep in daily progress.
- **Don't** rely on color alone to show completion.
- **Don't** animate the ring when reduced motion is enabled.

