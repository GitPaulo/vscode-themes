---
title: Inventory
draft: false
---

# Heading 1
## Heading 2 ##
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

Setext heading 1
================

Setext heading 2
----------------

Text with *emphasis*, _emphasis_, **strong**, __strong__, ***both***, ~~struck~~, `code` and ``code with ` tick``.
A hard break ends with two spaces  
or a backslash\
and characters are escaped: \* \# \_ &copy; &#169; &#xA9;

[Inline link](https://example.com "Title"), [reference link][docs], [collapsed][], [shortcut], <https://example.com>, <me@example.com>,
https://example.com, ![Image](box.png 'A box'), ![Reference image][box], [![Linked image](box.png)](https://example.com) and a footnote[^1].

[docs]: https://example.com/docs "Title"
[collapsed]: <https://example.com> 'Title'
[shortcut]: https://example.com (Title)
[box]: box.png
[^1]: The footnote.

- Bullet
  * Nested bullet
    + Deeper bullet
- [ ] Open task
- [x] Done task

1. Ordered
2) Other style
   Continued paragraph.

> Quote with **strong** text
>> Nested quote
> - List in a quote

> [!NOTE]
> An alert.

| Left | Center | Right |
| :--- | :----: | ----: |
| `a`  | **b**  | [c](d) |

---
***
___

    Indented code block

```js {1} title="total.js"
const total = 1 + 2; // Embedded JavaScript
```

~~~python
print(f"{total}")
~~~

```diff
- removed
+ added
```

```cpp
int total = 1;
```

```unknown
Unknown language
```

```
No language
```

<details open>
<summary>HTML with <b>markup</b></summary>

<!-- A comment -->
Markdown *inside* HTML, with a <kbd title="key">Ctrl</kbd> tag.
<br/>

</details>

Inline math $x^2$ and a block:

$$
\sum_{i=1}^{n} x_i
$$
