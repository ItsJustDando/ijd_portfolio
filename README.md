# ItsJustDando portfolio

Static HTML, CSS, and JavaScript for itsjustdando.com. No build step or backend
is required. About me is the default view; Projects starts empty.

## Preview locally

Serve the repository root with a static HTTP server, such as VS Code's Live
Server. Open the HTTP address rather than opening `index.html` as a file:
projects and posts use `fetch`, which requires HTTP.

If Python is installed, an alternative from the repository root is:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8000/`. Publish files using the site's existing
hosting workflow; there are no new server routes or hosting settings.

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

## Add a Markdown post

1. Create `content/posts/<project-slug>/<post-slug>.md`.
2. Add its metadata to that project's `posts` array.
3. Preview the post and publish the Markdown, catalog change, and any images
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
````

Put that example image at
`content/posts/my-game/images/prototype.png`. Relative image and link paths
resolve from the Markdown file's directory. Root-relative paths such as
`/assets/numero_logo.png` also work on the current custom domain. Use hash links
for project/post navigation, not links directly to `.md` files.

Supported formatting is CommonMark: headings, paragraphs, ordered/unordered
lists, emphasis, links, images, blockquotes, inline code, fenced code blocks,
and horizontal rules. Code is not syntax-highlighted. Raw HTML is displayed
as text rather than executed; embedded HTML/video, data URLs, and unsafe URL
schemes are not supported. Use HTTP(S) image URLs and HTTP(S), `mailto:`, or
relative links. Give images descriptive alt text.

An empty catalog is valid. Invalid or missing metadata produces an explicit
error instead of silently omitting projects. Failed loads offer a retry;
unknown URLs show a not-found view.

## Navigation

| URL fragment | View |
| --- | --- |
| No fragment or `#about` | About me |
| `#projects` | All projects |
| `#projects/my-game` | A project's posts |
| `#projects/my-game/first-update` | A full post |

Share these URLs normally. Refresh and browser Back/Forward work without
server rewrites. The header and exterior footer stay stationary, while the
inner content scrolls. Parent lists and About retain their scroll positions
during navigation.

## Browser checks

With the repository served locally, open `/tests/portfolio.html`. The browser
checks exercise the real page in an iframe, substituting test-only responses
in memory for populated projects and Markdown. They never write the catalog
or publish sample projects. Run them locally, not against the production
domain, to avoid sending test page views to production analytics.

## Markdown dependency

`assets/vendor/markdown-it-15.0.3.min.js` is the standalone browser bundle from
the published `markdown-it@15.0.3` npm package
(`dist/browser/markdown-it.umd.min.js`). Its MIT license is included as
`assets/vendor/markdown-it-LICENSE.txt`.

The renderer is hosted locally, so readers do not depend on a third-party
CDN. Raw HTML is disabled; rendered URLs are restricted to supported schemes,
and catalog text is inserted as text, not HTML. To update the dependency,
replace the pinned browser bundle and license, update the script reference
in `index.html`, and rerun the browser checks.
