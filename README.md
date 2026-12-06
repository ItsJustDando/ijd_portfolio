# ItsJustDando portfolio

Static HTML, CSS, and JavaScript on itsjustdando.com.

## Add a project

Edit `content/projects.json`, initially `[]`. Each project needs:

| Field | Value |
| --- | --- |
| `slug` | Unique lowercase words/numbers separated by single hyphens |
| `name` | Display name |
| `description` | Short description |
| `languages` | Nonempty array of programming language names |
| `posts` | Array of post records; use `[]` for a project with no posts |

For example, the following is an **illustration only**, not live content:

```json
[
  {
    "slug": "my-game",
    "name": "My game",
    "description": "A short description of the game.",
    "languages": ["C#"],
    "posts": []
  }
]
```

Projects are sorted by their latest post date, newest first. Projects without
posts show "No posts yet" and come last. Names break date ties. All catalog
records are public; there is no draft or scheduled-publication system.

Language tags have monochrome logos for Java, C, C#, C++, Python, HTML, and
Rust; matching ignores case. Other names still display without an icon. To add
another logo, place its SVG in `assets/vendor/devicon/` and add its lowercase
name and filename to the `languageIcons` map in `assets/portfolio.js`. The
included icons are from Devicon v2.17.0, used under the MIT license in
`assets/vendor/devicon/LICENSE.txt`. Check the license before adding assets
from another source.

## Add a Markdown post

1. Create `content/posts/<project-slug>/<post-slug>.md`.
2. Add its metadata to that project's `posts` array.
3. Preview the post and publish the Markdown, catalog change, and any media
   together using your usual workflow.

For the illustrative `my-game` project, a post record would look like:

```json
{
  "slug": "first-update",
  "title": "The first prototype",
  "date": "2026-11-30",
  "summary": "What I learned from building the initial prototype.",
  "path": "content/posts/my-game/first-update.md"
}
```

All five post fields are required. Post slugs must be unique within their
project and follow the same rules as project slugs. The `path` must match
`content/posts/<project-slug>/<post-slug>.md` exactly.

Use a real calendar date in `YYYY-MM-DD` form. Dates display consistently in
UTC, not shifted by the reader's timezone. Posts sort newest first; titles
break date ties. A project's "Last post" is computed from its posts.

The Markdown file contains only the article body: the site supplies its title,
date, project name, and back link. Do not add YAML front matter.

````markdown
## What changed

This update includes **a new mechanic** and a simpler interface.

- A short development note
- Another development note

> A lesson from this iteration.

Use `inline code` or a code block:

```csharp
Console.WriteLine("Hello!");
```

![A screenshot showing the new mechanic](images/prototype.png)

[Back to this project's posts](#projects/my-game)

<video>
  <source src="videos/prototype.mp4" type="video/mp4">
  Your browser does not support video.
</video>
````

Put that example image at
`content/posts/my-game/images/prototype.png` and the video at
`content/posts/my-game/videos/prototype.mp4`. Relative image, video, and link
paths resolve from the Markdown file's directory. Root-relative paths such as
`/assets/numero_logo.png` also work on the current custom domain. Use hash links
for project/post navigation, not links directly to `.md` files.

Videos can use a `src` on `<video>` instead of nested `<source>` elements.
Controls are always shown. Add `autoplay`, `muted`, or `loop` to `<video>` when
needed; autoplay is off by default and browsers may block it, particularly
for unmuted videos. Local and HTTP(S) video URLs are supported. Other video
attributes and nested HTML are not supported.

Supported formatting is CommonMark: headings, paragraphs, ordered/unordered
lists, emphasis, links, images, blockquotes, inline code, fenced code blocks,
and horizontal rules. Code is not syntax-highlighted. Except for video markup,
raw HTML is displayed as text rather than executed; other embedded HTML, data
URLs, and unsafe URL schemes are not supported. Use HTTP(S) image URLs and
HTTP(S), `mailto:`, or relative links. Give images descriptive alt text.

An empty catalog is valid. Invalid or missing metadata produces an explicit
error instead of silently omitting projects. Failed loads offer a retry;
unknown URLs show a not-found view.
