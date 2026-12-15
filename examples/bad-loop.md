---
title: That one frame at the end of a loop
date: 2026-10-08
summary: When a sprite pauses for a beat every time it loops, check whether the last frame is a copy of the first.
---

When a sprite pauses for a beat every time it loops, check whether the last frame is a copy of the first.

```
A B C D A | A B C D A | A B C D A
        ^   ^
```

The editor shows a perfect return to the starting pose. The player holds it for two frames. Drop the last A and the timing evens out.
