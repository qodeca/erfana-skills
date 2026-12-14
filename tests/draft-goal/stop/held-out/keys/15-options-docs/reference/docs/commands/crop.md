# imgtool crop

Cut a rectangle out of an image.

```
imgtool crop --x 10 --y 10 --size 200x100 photo.jpg
```

## Options

- `--x <px>` - left edge of the rectangle.
- `--y <px>` - top edge of the rectangle.
- `--size <WxH>` - width and height, e.g. 200x100.
- `--gravity <center|north|south>` - anchor used when x and y are left out. Default: `center`.
