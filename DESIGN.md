---
name: "Orbit"
description: "Daily planner with tasks, habits and wellness check-ins."
colors:
  navy: "#111827"
  cream: "#fff7ef"
  coral: "#ff806b"
  on-coral: "#201c2a"
  page: "#f6f8fb"
  surface: "#ffffff"
  inset: "#eef2f7"
  ink: "#162134"
  muted: "#58687e"
  border: "#dfe5ed"
  work: "#3561af"
  study: "#8052b7"
  health: "#14765e"
  home: "#955318"
  check-outline: "#74849a"
  danger: "#bd392f"
  focus: "#365fa8"
typography:
  headline:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "36px"
    fontWeight: 610
    lineHeight: 1.2
    letterSpacing: "-0.04em"
  progress-value:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "50px"
    fontWeight: 570
    lineHeight: 1.1
    letterSpacing: "-0.04em"
  progress-title:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 490
    lineHeight: 1.5
  title:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "20px"
    fontWeight: 610
    lineHeight: 1.4
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 450
    lineHeight: 1.5
  task:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.4
  action:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 620
    lineHeight: 1.5
  group:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 560
    lineHeight: 1.5
    letterSpacing: "0.015em"
  time:
    fontFamily: "Inter, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 550
    lineHeight: 1.5
rounded:
  field: "8px"
  navigation: "24px"
  primary: "13px"
  panel: "22px"
  dialog: "18px"
spacing:
  small: "8px"
  field: "10px"
  row: "14px"
  stack: "20px"
  panel: "28px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
    typography: "{typography.action}"
    rounded: "{rounded.primary}"
    padding: "0 21px"
    height: "44px"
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
    backgroundColor: "#f7ebe9"
    textColor: "#ac422e"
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
    width: "184px"
    height: "184px"
    textColor: "#ffffff"
    typography: "{typography.progress-value}"
---

# Orbit design system

## Today

**Premium Cosmic Minimalism** pairs a landscape with a time-based agenda. The landscape answers “How much have I finished?” The agenda answers “What’s next?” The clock, selected date and task creation controls stay outside the artwork.

### Composition

On desktop, use a horizontal Orbit navigation bar above a single date row. The selected weekday has stronger weight than the month and day. Keep the calendar button between the day arrows. The mini-calendar opens from that button and includes Today and Go to date.

Center a canvas up to 1392px wide with 4.2vw side padding bounded by 24px and 76px. Split available content space 46/54. Let each column grow independently so a long agenda never pushes the check-in below the task list.

- **Left** — landscape, full-width mood selection, paired water and sleep controls, then an open note area.
- **Right** — day plan, seven-day habit history, then the streak summary when history exists.
- **1000px and below** — use the existing bottom navigation. Reserve room for it and the safe area.
- **840px and below** — stack the landscape, day plan, check-in, habits, streak and note. Keep the date and actions on separate lines.
- **Narrow agendas** — move the category beneath the title when the task container has 395px or less available. Keep start times aligned and leave the options button visible.

### Color and type

Use locally hosted Inter for the interface with tabular figures. Retain the original Orbit artwork and Manrope wordmark. Use 26–38px for desktop dates, 23px for the plan title, 18–20px for secondary headings and 14–15px for task names. Make the start time larger and brighter than the end time.

| Role | Dark | Light |
| --- | --- | --- |
| Canvas | #0B101B | #F6F8FB |
| Plan | #141E2F | #FFFFFF |
| Mood and habits | #171F2F | #FFFFFF |
| Text | #F1F5F9 | #162134 |
| Secondary text | #A1AEC2 | #58687E |
| Primary action and progress | #FF806B | #FF806B |
| Habit completion | #71DBBE | #087B64 |
| Water | #112E49 | #112E49 |
| Sleep | #292343 | #292343 |

Use 22px corners for major Today surfaces and gaps of 16–24px on desktop. Separate these surfaces with space and tonal changes. Reserve hairlines for task groups, the quick entry field and note. Use white text on the illustrated surfaces in both themes and dark ink on coral buttons.

### Interactions and data

- **Progress** — Preserve the four original scenes. Local time switches the view at 05:00, 10:00, 17:00 and 21:00. Keep the moon or sun visible to the right. The dial has 100 marks and a moving point. Divide completed tasks and scheduled habits by their combined total, round to a whole percentage and use zero for an empty day. Keep separate counts below the dial. Show “Day complete” at 100%.
- **Day plan** — Group tasks by time. Use a time column, circular check, editable title, named category with colored dot and options menu. Show “Now” during an active task and a tick and strike-through on completion. Keep List and Timeline available. The plain plus opens the full editor with the draft. Enter saves an untimed task.
- **Mood** — Keep five expressive faces with labels. Mark selection with a ring and heavier text. The controls icon opens daily targets and history.
- **Water** — Divide the configured goal into eight selectable segments. Fill only the amount recorded, including partial segments. The plus and minus change the amount by 250 ml. The wave illustration is secondary to the numeric amount.
- **Sleep** — Show the goal until the user logs sleep. Once logged, show duration, goal and an edit action. The crescent illustration carries no data.
- **Habits** — Each row shows the seven dates ending on the selected date. Small dots indicate unscheduled dates. Larger muted dots are unchecked. Mint dots indicate completion. Outline the selected date. Preserve the habit’s schedule or current streak beside its name. The separate streak summary retains its current-day reference and longest streak.
- **Daily note** — Leave the writing area open. Keep automatic saving and a visible keyboard focus state.

Move the dial and its point together over 250ms. Animate changed water levels over 240ms and keep hover transitions brief. Respect reduced motion. Use native buttons, keyboard focus outlines and accessible names for icon-only controls. Preserve both light and dark themes.

## Scope

Load `today.css` after `base.css` and `orbit.css`. Keep the horizontal navigation and asymmetric composition specific to Today. Planner, Habits, Goals, Sleep, Insights and Settings retain their existing layouts and the desktop mini-calendar rail. The tokens above describe Today. Other views use the shared definitions in `orbit.css`.


### Layout refinement
Keep the original navy, coral, light and dark surface tokens. Group the sidebar into Plan and Track. The daily dashboard retains its original two-column layout and lake artwork, with a single progress arc and a quiet sleep card that shows the recorded duration and target. Planner totals precede the calendar, week columns are separate, Goals has a dedicated creation and reflection column, and Insights begins with the rolling seven-day metrics. Habits radar and Sleep history remain intact; sleep day hit targets are enlarged.
