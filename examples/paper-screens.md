---
title: Drawing a waveform in 128 pixels
date: 2026-12-13
summary: A second of audio at 44.1 kHz gives you 44,100 samples. Pick one per column and a whole drum hit can disappear between two pixels.
---

A second of audio at 44.1 kHz gives you 44,100 samples. Pick one per column and a whole drum hit can disappear between two pixels.

Try it with a single click. These eight samples all land in the same column.

```
sample   0   1   2   3   4   5   6   7
value    0   0   0  96 -64   0   0   0
```

The first sample is zero. The average is 4. Neither tells you much about the click.

## Keep both ends

Take the lowest and highest samples in each column and draw a line between them. For the click above that line runs from -64 to 96.

```js
for (let x = 0; x < width; x++) {
  const start = Math.floor(x * samples.length / width)
  const end = Math.floor((x + 1) * samples.length / width)
  let low = samples[start], high = low
  for (let i = start + 1; i < end; i++) {
    low = Math.min(low, samples[i])
    high = Math.max(high, samples[i])
  }
  drawColumn(x, low, high)
}
```

Taking the floor of each boundary lets the columns alternate between 344 and 345 samples. The last one ends exactly where the audio does.
