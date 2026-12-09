(() => {
    "use strict";

    const viewport = document.getElementById("content");
    const mainContainer = document.querySelector(".main-container");
    const aboutView = document.getElementById("about-view");
    const projectsView = document.getElementById("projects-view");
    const sectionLinks = document.querySelectorAll(".section-link");
    const scrollPositions = new Map();
    const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    const languageIcons = new Map([
        ["java", "java.svg"],
        ["c", "c.svg"],
        ["c#", "csharp.svg"],
        ["c++", "cplusplus.svg"],
        ["python", "python.svg"],
        ["html", "html.svg"],
        ["rust", "rust.svg"]
    ]);
    const dateFormatter = new Intl.DateTimeFormat("en-US", {
        year: "numeric", month: "short", day: "numeric", timeZone: "UTC"
    });
    let catalog = null;
    let controller = null;
    let revision = 0;
    let renderedKey = null;
    let pendingRestore = null;
    let markdown = null;

    history.scrollRestoration = "manual";

    class ContentError extends Error {}

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function heading(text) {
        const node = element("h1", "view-title", text);
        node.id = "view-heading";
        node.tabIndex = -1;
        return node;
    }

    function backLink(href, text) {
        const link = element("a", "back-link", text);
        link.href = href;
        return link;
    }

    function time(date) {
        const node = element("time", "", dateFormatter.format(new Date(`${date}T00:00:00Z`)));
        node.dateTime = date;
        return node;
    }

    function languages(project) {
        const group = element("span", "project-languages");
        group.setAttribute("aria-label", "Programming languages");
        project.languages.forEach(language => {
            const badge = element("span", "language");
            const icon = languageIcons.get(language.trim().toLowerCase());
            if (icon) {
                const image = element("img", "language-icon");
                image.src = `assets/vendor/devicon/${icon}`;
                image.alt = "";
                badge.append(image);
            }
            badge.append(document.createTextNode(language));
            group.append(badge);
        });
        return group;
    }

    function isText(value) {
        return typeof value === "string" && value.trim().length > 0;
    }

    function isDate(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const date = new Date(`${value}T00:00:00Z`);
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }

    function validateCatalog(data) {
        if (!Array.isArray(data)) throw new ContentError("The project catalog must be an array.");
        const projectSlugs = new Set();
        for (const project of data) {
            if (!project || !isText(project.slug) || !slugPattern.test(project.slug) ||
                projectSlugs.has(project.slug) || !isText(project.name) ||
                !isText(project.description) || !Array.isArray(project.languages) ||
                !project.languages.length || !project.languages.every(isText) ||
                !Array.isArray(project.posts)) {
                throw new ContentError("Invalid project metadata or duplicate project slug.");
            }
            projectSlugs.add(project.slug);
            const postSlugs = new Set();
            for (const post of project.posts) {
                if (!post || !isText(post.slug) || !slugPattern.test(post.slug) ||
                    postSlugs.has(post.slug) || !isText(post.title) ||
                    !isText(post.summary) || !isDate(post.date) ||
                    post.path !== `content/posts/${project.slug}/${post.slug}.md`) {
                    throw new ContentError(`Invalid post metadata in project "${project.slug}".`);
                }
                postSlugs.add(post.slug);
            }
            project.posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
        }
        return data.sort((a, b) => {
            const latestA = a.posts[0]?.date || "";
            const latestB = b.posts[0]?.date || "";
            return latestB.localeCompare(latestA) || a.name.localeCompare(b.name);
        });
    }

    async function fetchContent(path, signal) {
        const response = await fetch(path, { signal, cache: "no-cache" });
        if (!response.ok) throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
        return response;
    }

    async function loadCatalog(signal) {
        if (catalog) return catalog;
        const response = await fetchContent("content/projects.json", signal);
        const data = await response.json();
        signal.throwIfAborted();
        catalog = validateCatalog(data);
        return catalog;
    }

    function routeFromHash() {
        const hash = location.hash || "#about";
        if (hash === "#about") return { key: "#about", section: "about" };
        const parts = hash.slice(1).split("/");
        if (parts[0] !== "projects" || parts.length > 3 ||
            parts.slice(1).some(part => !slugPattern.test(part))) {
            return { key: hash, section: "projects", invalid: true };
        }
        return { key: hash, section: "projects", project: parts[1], post: parts[2] };
    }

    function showProjects(projects) {
        projectsView.append(heading("Projects"));
        if (!projects.length) {
            projectsView.append(element("p", "view-message", "No projects here yet. Check back soon."));
            return;
        }
        projectsView.append(element("p", "view-description", "Things I'm building, and notes along the way."));
        const list = element("ul", "project-list");
        for (const project of projects) {
            const item = element("li");
            const link = element("a", "project-card");
            link.href = `#projects/${project.slug}`;
            const title = element("h2", "", project.name);
            const arrow = element("span", "", "\u2192");
            arrow.setAttribute("aria-hidden", "true");
            title.append(arrow);
            const meta = element("div", "project-meta");
            meta.append(languages(project));
            const latest = element("span");
            if (project.posts.length) {
                latest.append("Last post: ", time(project.posts[0].date));
            } else {
                latest.textContent = "No posts yet";
            }
            meta.append(latest);
            link.append(title, element("p", "", project.description), meta);
            item.append(link);
            list.append(item);
        }
        projectsView.append(list);
    }

    function showPostList(project) {
        projectsView.append(
            backLink("#projects", "\u2190 Back to projects"),
            heading(project.name),
            element("p", "view-description", project.description)
        );
        const meta = element("div", "project-meta project-summary");
        const count = project.posts.length;
        meta.append(languages(project), element("span", "", `${count} ${count === 1 ? "post" : "posts"}`));
        projectsView.append(meta);
        if (!count) {
            projectsView.append(element("p", "view-message", "No posts yet. Check back soon."));
            return;
        }
        const list = element("ul", "post-list");
        for (const post of project.posts) {
            const item = element("li");
            const link = element("a", "post-link");
            link.href = `#projects/${project.slug}/${post.slug}`;
            link.append(time(post.date), element("h2", "", post.title), element("p", "", post.summary));
            item.append(link);
            list.append(item);
        }
        projectsView.append(list);
    }

    function videoMarkup(source, path) {
        const template = document.createElement("template");
        template.innerHTML = source;
        const nodes = [...template.content.childNodes];
        if (nodes.length !== 1 || nodes[0].nodeName !== "VIDEO") {
            throw new ContentError("A post contains invalid video markup.");
        }

        const input = nodes[0];
        const video = element("video");
        video.controls = true;
        for (const attribute of ["autoplay", "muted", "loop"]) {
            if (input.hasAttribute(attribute)) video.setAttribute(attribute, "");
        }

        const base = new URL(path, document.baseURI);
        const setSource = (target, value) => {
            if (!isText(value)) throw new ContentError("A video source is missing its URL.");
            let url;
            try {
                url = new URL(value, base);
            } catch (error) {
                throw new ContentError("A video contains an invalid URL.");
            }
            if (!["http:", "https:"].includes(url.protocol)) {
                throw new ContentError("A video contains an unsupported URL.");
            }
            target.setAttribute("src", url.href);
        };

        let hasSource = false;
        if (input.hasAttribute("src")) {
            setSource(video, input.getAttribute("src"));
            hasSource = true;
        }
        for (const child of input.childNodes) {
            if (child.nodeType === Node.TEXT_NODE) {
                video.append(document.createTextNode(child.textContent));
            } else if (child.nodeName === "SOURCE") {
                const sourceNode = element("source");
                setSource(sourceNode, child.getAttribute("src"));
                if (child.hasAttribute("type")) sourceNode.setAttribute("type", child.getAttribute("type"));
                video.append(sourceNode);
                hasSource = true;
            } else {
                throw new ContentError("A video contains unsupported markup.");
            }
        }
        if (!hasSource) throw new ContentError("A video is missing its source.");
        return video.outerHTML;
    }

    function videoEnd(source, start, limit) {
        if (source[start] !== "<") return -1;
        if (!/^<video(?:\s|>)/i.test(source.slice(start, limit))) return -1;
        const close = /<\/video\s*>/i.exec(source.slice(start, limit));
        return close ? start + close.index + close[0].length : -1;
    }

    function addVideoRules(renderer) {
        renderer.block.ruler.before("html_block", "video", (state, startLine, endLine, silent) => {
            if (state.sCount[startLine] - state.blkIndent >= 4) return false;
            const start = state.bMarks[startLine] + state.tShift[startLine];
            const limit = endLine < state.lineMax ? state.bMarks[endLine] : state.src.length;
            const end = videoEnd(state.src, start, limit);
            if (end < 0) return false;
            let lastLine = startLine;
            while (lastLine < endLine && state.eMarks[lastLine] < end) lastLine++;
            if (lastLine >= endLine || state.src.slice(end, state.eMarks[lastLine]).trim()) return false;
            if (silent) return true;
            const token = state.push("video", "", 0);
            token.block = true;
            token.content = state.src.slice(start, end);
            state.line = lastLine + 1;
            return true;
        }, { alt: ["paragraph", "reference", "blockquote", "list"] });

        renderer.inline.ruler.before("html_inline", "video", (state, silent) => {
            const end = videoEnd(state.src, state.pos, state.posMax);
            if (end < 0) return false;
            if (!silent) {
                const token = state.push("video", "", 0);
                token.content = state.src.slice(state.pos, end);
            }
            state.pos = end;
            return true;
        });
        renderer.renderer.rules.video = (tokens, index, options, env) =>
            videoMarkup(tokens[index].content, env.postPath);
    }

    function renderMarkdown(source, path) {
        if (!markdown) {
            if (typeof window.markdownit !== "function") {
                throw new Error("The Markdown renderer could not be loaded.");
            }
            markdown = window.markdownit("commonmark", { html: false });
            addVideoRules(markdown);
        }
        const body = element("div", "markdown-body");
        body.innerHTML = markdown.render(source, { postPath: path });
        for (const video of body.querySelectorAll("video[muted]")) video.muted = true;
        const base = new URL(path, document.baseURI);
        for (const node of body.querySelectorAll("a[href], img[src]")) {
            const attribute = node.tagName === "IMG" ? "src" : "href";
            const value = node.getAttribute(attribute);
            const url = new URL(value, value.startsWith("#") ? document.baseURI : base);
            const allowed = node.tagName === "IMG" ? ["http:", "https:"] : ["http:", "https:", "mailto:"];
            if (!allowed.includes(url.protocol)) {
                throw new ContentError("A post contains an unsupported link or image URL.");
            }
            node.setAttribute(attribute, url.href);
        }
        return body;
    }

    function showPost(project, post, source) {
        const body = renderMarkdown(source, post.path);
        const article = element("article", "post-article");
        const postHeading = element("header", "post-heading");
        const meta = element("div", "project-meta");
        const separator = element("span", "", "\u2022");
        separator.setAttribute("aria-hidden", "true");
        meta.append(element("span", "", project.name), separator, time(post.date));
        postHeading.append(heading(post.title), meta);
        article.append(postHeading, body);
        projectsView.append(
            backLink(`#projects/${project.slug}`, `\u2190 Back to ${project.name} posts`),
            article
        );
    }

    function showNotFound(project) {
        projectsView.append(
            backLink(project ? `#projects/${project.slug}` : "#projects",
                project ? `\u2190 Back to ${project.name} posts` : "\u2190 Back to projects"),
            heading("Not found"),
            element("p", "view-message", "That project or post doesn't exist. It may have moved.")
        );
        document.title = "Not found | ItsJustDando";
    }

    function showError(error, loadingPost, route) {
        console.error("Portfolio content error:", error);
        projectsView.replaceChildren(
            backLink(loadingPost ? `#projects/${route.project}` : "#about",
                loadingPost ? "\u2190 Back to posts" : "\u2190 Back to About me"),
            heading(error instanceof ContentError ? "Content needs attention" :
                `Couldn't load ${loadingPost ? "this post" : "projects"}`),
            element("p", "view-message", error instanceof ContentError ?
                "Some content isn't configured correctly. Please check back later." :
                "Something went wrong while loading this content. Please try again.")
        );
        const retry = element("button", "retry-button", "Try again");
        retry.type = "button";
        retry.addEventListener("click", () => renderRoute(true));
        projectsView.append(retry);
        document.title = "Content unavailable | ItsJustDando";
    }

    function finishRender(route, currentRevision, focus) {
        if (currentRevision !== revision) return;
        viewport.setAttribute("aria-busy", "false");
        const title = route.section === "about" ?
            document.getElementById("about-heading") : projectsView.querySelector("h1");
        if (focus) title.focus({ preventScroll: true });
        const target = scrollPositions.get(route.key) || 0;
        viewport.scrollTop = target;
        renderedKey = route.key;
        const transitions = mainContainer.getAnimations().filter(animation =>
            ["width", "max-width", "height"].includes(animation.transitionProperty));
        if (target > 0 && transitions.length) {
            const restore = { key: route.key, revision: currentRevision };
            pendingRestore = restore;
            Promise.allSettled(transitions.map(animation => animation.finished)).then(() => {
                if (pendingRestore !== restore || revision !== restore.revision) return;
                viewport.scrollTop = target;
                pendingRestore = null;
                scrollPositions.set(route.key, viewport.scrollTop);
            });
        }
    }

    async function renderRoute(focus = false) {
        if (renderedKey && !pendingRestore) scrollPositions.set(renderedKey, viewport.scrollTop);
        pendingRestore = null;
        renderedKey = null;
        controller?.abort();
        controller = new AbortController();
        const { signal } = controller;
        const currentRevision = ++revision;
        const route = routeFromHash();
        const isAbout = route.section === "about";
        mainContainer.classList.toggle("projects-active", !isAbout);
        aboutView.hidden = !isAbout;
        projectsView.hidden = isAbout;
        for (const video of projectsView.querySelectorAll("video")) video.pause();
        projectsView.replaceChildren();
        viewport.scrollTop = 0;
        viewport.setAttribute("aria-busy", "false");
        for (const link of sectionLinks) {
            if (link.hash === (isAbout ? "#about" : "#projects")) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        }
        if (isAbout) {
            document.title = "ItsJustDando";
            finishRender(route, currentRevision, focus);
            return;
        }
        if (route.invalid) {
            showNotFound();
            finishRender(route, currentRevision, focus);
            return;
        }
        const loading = element("p", "view-message", "Loading...");
        loading.setAttribute("role", "status");
        projectsView.append(loading);
        viewport.setAttribute("aria-busy", "true");
        document.title = "Projects | ItsJustDando";
        let loadingPost = false;
        try {
            const projects = await loadCatalog(signal);
            if (signal.aborted || currentRevision !== revision) return;
            projectsView.replaceChildren();
            if (!route.project) {
                showProjects(projects);
            } else {
                const project = projects.find(item => item.slug === route.project);
                if (!project) {
                    showNotFound();
                } else if (!route.post) {
                    showPostList(project);
                    document.title = `${project.name} | ItsJustDando`;
                } else {
                    const post = project.posts.find(item => item.slug === route.post);
                    if (!post) {
                        showNotFound(project);
                    } else {
                        loadingPost = true;
                        projectsView.append(loading);
                        const response = await fetchContent(post.path, signal);
                        const source = await response.text();
                        if (signal.aborted || currentRevision !== revision) return;
                        projectsView.replaceChildren();
                        showPost(project, post, source);
                        document.title = `${post.title} | ${project.name} | ItsJustDando`;
                    }
                }
            }
        } catch (error) {
            if (signal.aborted || currentRevision !== revision) return;
            showError(error, loadingPost, route);
        }
        finishRender(route, currentRevision, focus);
    }

    viewport.addEventListener("scroll", () => {
        if (renderedKey && !pendingRestore) scrollPositions.set(renderedKey, viewport.scrollTop);
    }, { passive: true });
    const cancelRestore = () => {
        if (!pendingRestore) return;
        pendingRestore = null;
        if (renderedKey) scrollPositions.set(renderedKey, viewport.scrollTop);
    };
    viewport.addEventListener("wheel", cancelRestore, { passive: true });
    viewport.addEventListener("touchstart", cancelRestore, { passive: true });
    viewport.addEventListener("pointerdown", cancelRestore, { passive: true });
    viewport.addEventListener("keydown", event => {
        if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
            cancelRestore();
        }
    });
    document.addEventListener("click", event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest("a");
        if (link && link.origin === location.origin && link.pathname === location.pathname &&
            link.search === location.search && link.hash && link.hash === location.hash) {
            event.preventDefault();
            renderRoute(true);
        }
    });
    window.addEventListener("hashchange", () => renderRoute(true));
    renderRoute();
})();
