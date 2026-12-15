---
title: An 8x8 font in a kilobyte
date: 2026-11-24
summary: Each row fits in a byte. The fun part is figuring out which end of the byte is the left edge of the letter. A capital F makes a decent test.
---

Each row fits in a byte. The fun part is figuring out which end of the byte is the left edge of the letter. A capital F makes a decent test.

```
0x7e   .######.
0x40   .#......
0x40   .#......
0x7c   .#####..
0x40   .#......
0x40   .#......
0x40   .#......
0x00   ........
```

Reading the most significant bit first puts the vertical stroke on the left. Start with the least significant bit and you get a backwards F.

Eight rows times 128 characters gives you 1,024 bytes. That includes the space, which is eight bytes of absolutely nothing.
