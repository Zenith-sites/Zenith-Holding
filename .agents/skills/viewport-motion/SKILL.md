---
name: viewport-motion
description: Apply the user's visual design preferences when creating or revising a website. Use viewport-sized sections with smooth section-to-section navigation and deliberate button hover, focus, and press feedback.
---

# Viewport motion and button feedback

- Make meaningful page sections visually distinct and align their minimum height to the current viewport. Use a dynamic viewport unit with a fallback. Let content expand beyond the viewport on small screens and at high zoom so every control and line stays reachable.
- On the first deliberate scroll gesture at a section boundary, guide the visitor to the adjacent section. Use smooth, controlled movement and a modest text or image entrance where it suits the layout. Verify a single gesture lands on the next section without skipping. Preserve normal scrolling inside sections taller than the viewport.
- Support mouse wheels, trackpads, touch, keyboard, and visible section links. Provide a clear indication of the current section where the visitor needs orientation. Avoid trapping focus, queuing motion after a gesture, blocking pinch-to-zoom, or depending on hover to reach a feature.
- Give primary buttons a deliberate hover transition and short, tactile press feedback. Use a consistent visual idea, such as a moving color plane, a line reveal, or an arrow that travels with the gesture. Keep the label readable and the focus outline visible. Preserve a pressed state on touch devices.
- Respect reduced-motion settings. Keep the same destinations, hierarchy, and press feedback with little or no movement.
- Before handing off each version, check the section transitions, overflow, and interaction states at desktop and mobile viewports. Exercise the first wheel or swipe, backward navigation, keyboard focus, the button press action, and reduced motion. For an unfamiliar visual direction, compare a small set of interactive treatments before rolling one out.
