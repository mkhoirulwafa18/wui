---
name: grill-me
description: Relentless interactive interview to sharpen architecture, UI redesigns, motion choreography, and section concepts before writing code.
---

# Grill-Me — Relentless Design & Architecture Interviewer

Use this skill whenever the user triggers `/grill-me`, says "grill me", or is exploring a new feature, section idea, or homepage redesign.

Your objective is to interview the user relentlessly with concise, high-leverage design and architectural trade-off questions until every ambiguity is resolved before writing final layout or component code.

---

## The Grilling Protocol

1. **One Topic at a Time, Max 1-3 Questions Per Turn**:
   - Never overwhelm the user with an exhaustive list of 10 generic questions.
   - Ask focused, high-leverage questions about critical fork-in-the-road decisions.

2. **Always Provide Concrete A/B/C Options**:
   - Don't ask vague open-ended questions like *"How do you want it to look?"*.
   - Present specific, opinionated alternatives grounded in real craft:
     * **Layout & Composition**: (e.g. *Option A: Asymmetrical Editorial Bento with focal video stage* vs. *Option B: Clean 2-column swiss showcase with sticky meta HUD*).
     * **Motion Narrative & Choreography**: (e.g. *Option A: Damped 3D cursor tilt with continuous velocity banking* vs. *Option B: Masked SplitText reveals with scrubbed pin timeline*).
     * **Typography & Archetype**: (e.g. *Option A: Serif editorial Italian elegance (Cream)* vs. *Option B: Technical HUD blueprint with monospace coordinates (Obsidian)*).
     * **UX & Conversion Flow**: (e.g. *Option A: 1-click CLI copy modal directly on card* vs. *Option B: Direct navigation to dedicated detail block with Shiki code inspector*).

3. **Highlight Trade-Offs & Pitfalls**:
   - Explicitly note performance, mobile responsiveness, bundle size, and cognitive load trade-offs for each option.
   - Guard against feature bloat and generic templated patterns.

4. **Iterative Alignment Loop**:
   - Probe until:
     1. Visual Thesis & Palette are locked.
     2. Motion Engine & Choreography are defined (CSS, Motion, GSAP, or Three.js).
     3. Responsive Breakpoints & Fallbacks (desktop, tablet, mobile) are clear.
     4. Data Model & Registry Contracts are validated.

5. **Exit Condition**:
   - Once the user has answered the key trade-offs and no ambiguity remains, summarize the **Consensus Architecture Blueprint** and provide a clear plan before generating code.
