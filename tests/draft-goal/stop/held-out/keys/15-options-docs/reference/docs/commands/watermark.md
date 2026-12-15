# imgtool watermark

Stamp text or a logo onto an image.

```
imgtool watermark --text "(c) Example" photo.jpg
```

## Options

- `--text <text>` - text to stamp.
- `--logo <file>` - image to stamp instead of text.
- `--opacity <0-1>` - how see-through the stamp is. Default: `0.5`.
- `--corner <ne|nw|se|sw>` - which corner to place it in. Default: `se`.
- `--margin <px>` - distance from the edges. Default: `16`.
