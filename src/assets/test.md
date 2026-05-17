# Test Document

A sample Markdown file that exercises every feature the viewer supports.

## Paragraphs and inline formatting

This is a paragraph with **strong text**, *emphasized text*, ***both***, ~~strikethrough wasn't asked for so it's omitted~~, an [external link](https://example.com), and some `inline code`. You can press <kbd>Ctrl</kbd>+<kbd>S</kbd> to save.

Markdown-it has typographer enabled, so "smart quotes" and dashes -- like this -- look right.

## Headings

### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

## Lists

Unordered:

- First item
- Second item
  - Nested item
  - Another nested item
    - Even deeper
- Third item

Ordered:

1. Step one
2. Step two
3. Step three

Task list:

- [x] Set up the project
- [x] Style the headings
- [ ] Ship a Windows build
- [ ] Pass code review

## Code

Inline: use `Array.prototype.map()` to transform.

```javascript
// JavaScript
function fizzbuzz(n) {
  for (let i = 1; i <= n; i++) {
    const out =
      (i % 3 === 0 ? "Fizz" : "") +
      (i % 5 === 0 ? "Buzz" : "");
    console.log(out || i);
  }
}
fizzbuzz(15);
```

```python
# Python
def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        yield a
        a, b = b, a + b

print(list(fibonacci(10)))
```

```rust
// Rust
fn main() {
    let words = vec!["serif", "coral", "cream"];
    let joined: String = words.join(" · ");
    println!("{}", joined);
}
```

## Blockquotes

> The best way to predict the future is to invent it.
>
> — Alan Kay

> A nested quote:
>
> > Like this.

## Tables

| Property      | Value       | Notes                    |
| ------------- | ----------- | ------------------------ |
| Background    | `#faf9f5`   | Cream canvas             |
| Accent        | `#c6613f`   | Coral, used for links    |
| Body text     | `#3d3d3a`   | Inter 400 / 16px         |
| Headings      | `#141413`   | EB Garamond 400          |

## Horizontal rule

Above the line.

---

Below the line.

## Images

![A tiny SVG dot](data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><circle cx='40' cy='40' r='28' fill='%23c6613f'/></svg>)

## Footnotes

Markdown-it footnote plugin is enabled[^1]. You can have multiple[^longer-note].

[^1]: Like this.
[^longer-note]: Footnotes can contain **formatting**, `code`, and multiple sentences. They render at the bottom of the document.

## Links

- Inline: [Anthropic](https://www.anthropic.com)
- Autolink: https://example.com
- Reference style: [click here][ref]

[ref]: https://example.com "Reference link"
