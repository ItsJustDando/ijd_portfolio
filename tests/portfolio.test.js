"use strict";

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function waitFor(predicate, message = "View did not settle") {
    const deadline = performance.now() + 5000;
    while (performance.now() < deadline) {
        if (predicate()) return;
        await delay(20);
    }
    throw new Error(message);
}

function fixture() {
    const posts = Array.from({ length: 16 }, (_, index) => ({
        slug: `update-${index + 1}`,
        title: `Update ${index + 1}`,
        date: `2026-02-${String(index + 1).padStart(2, "0")}`,
        summary: "A test-only development update.",
        path: `content/posts/test-game/update-${index + 1}.md`
    }));
    posts.push({
        slug: "latest", title: "Latest update", date: "2026-03-01",
        summary: "The latest test-only update.", path: "content/posts/test-game/latest.md"
    });
    const projects = [
        { slug: "empty", name: "Empty project", description: "Not started yet.", languages: ["HTML"], posts: [] },
        { slug: "test-game", name: "Test <em>game</em>", description: "A test-only game.", languages: ["C#", "GLSL"], posts },
        ...Array.from({ length: 8 }, (_, index) => ({
            slug: `extra-${index}`, name: `Extra ${index}`, description: "An empty test-only project.",
            languages: ["JavaScript"], posts: []
        }))
    ];
    const source = [
        "## Build notes", "An **important** update with *emphasis* and `inline code`.",
        "- First item\n- Second item", "> A development note.",
        "```text\n" + "long-code-".repeat(100) + "\n```",
        "![Numero test image](../../../assets/numero_logo.png)",
        "[Project posts](#projects/test-game)",
        "<script>window.unsafePost = true;</script>",
        "[Unsafe link](javascript:alert(1))",
        ...Array.from({ length: 24 }, () => "A longer paragraph to exercise article scrolling.")
    ].join("\n\n");
    return { projects, source, failCatalog: false, failPost: false, slowPost: false, postRequests: 0 };
}

async function mount({ data = null, hash = "", width = 1100 } = {}) {
    const frame = document.createElement("iframe");
    frame.title = "Portfolio under test";
    frame.width = width;
    frame.height = 820;
    document.getElementById("preview").replaceChildren(frame);
    const loaded = new Promise(resolve => frame.addEventListener("load", resolve, { once: true }));
    frame.src = `../index.html${hash}`;
    await loaded;
    const win = frame.contentWindow;
    const doc = win.document;
    if (data) {
        const realFetch = win.fetch.bind(win);
        win.fetch = async (input, options) => {
            const url = new URL(input, win.location.href);
            if (url.pathname.endsWith("/content/projects.json")) {
                return new win.Response(JSON.stringify(data.projects), { status: data.failCatalog ? 503 : 200 });
            }
            if (url.pathname.endsWith(".md")) {
                data.postRequests++;
                if (data.slowPost) await delay(250);
                return new win.Response(data.source, { status: data.failPost ? 503 : 200 });
            }
            return realFetch(input, options);
        };
    }
    const viewport = doc.getElementById("content");
    const title = () => doc.querySelector("#about-view:not([hidden]) h1, #projects-view:not([hidden]) h1")?.textContent;
    const settled = async expected => {
        await waitFor(() => viewport.getAttribute("aria-busy") === "false" && title() === expected,
            `Expected "${expected}", received "${title()}"`);
        await delay(40);
    };
    const route = async (value, expected) => {
        win.location.hash = value;
        await settled(expected);
    };
    return { frame, win, doc, viewport, title, settled, route };
}

const checks = [
    ["Existing About, stationary shell, empty Projects, and restored scroll", async () => {
        const data = fixture();
        data.projects = [];
        const site = await mount({ data });
        await site.settled("Hey there!");
        await waitFor(() => [...site.doc.images].every(image => image.complete));
        assert([...site.doc.images].every(image => image.naturalWidth > 0), "An existing image failed to load");
        assert(site.doc.querySelectorAll("#about-view .image-section img").length === 6, "About gallery changed");
        const header = site.doc.querySelector("header").getBoundingClientRect();
        const footer = site.doc.querySelector(".bottom-info").getBoundingClientRect();
        site.viewport.scrollTop = 240;
        const scroll = site.viewport.scrollTop;
        assert(scroll > 0, "About should scroll independently");
        assert(site.doc.querySelector("header").getBoundingClientRect().top === header.top, "Header moved");
        assert(site.doc.querySelector(".bottom-info").getBoundingClientRect().top === footer.top, "Footer moved");
        site.doc.querySelector('[href="#projects"]').click();
        await site.settled("Projects");
        assert(site.doc.getElementById("projects-view").textContent.includes("No projects here yet."), "Empty state missing");
        assert(site.doc.querySelectorAll(".project-card").length === 0, "Live sample projects were published");
        assert(site.doc.querySelector("header").getBoundingClientRect().height === header.height, "Header resized");
        site.win.history.back();
        await site.settled("Hey there!");
        assert(Math.abs(site.viewport.scrollTop - scroll) < 2, "About scroll was not restored");
        assert(site.doc.activeElement.id === "about-heading", "Navigation did not focus the heading");
        site.win.history.forward();
        await site.settled("Projects");
    }],
    ["Repository catalog and all published posts load", async () => {
        const response = await fetch("../content/projects.json", { cache: "no-cache" });
        assert(response.ok, "Could not load repository project catalog");
        const projects = await response.json();
        const site = await mount();
        await site.route("#projects", "Projects");
        assert(site.doc.querySelectorAll(".project-card").length === projects.length,
            "The project list does not match the repository catalog");
        for (const project of projects) {
            await site.route(`#projects/${project.slug}`, project.name);
            assert(site.doc.querySelectorAll(".post-link").length === project.posts.length,
                `Post list does not match the catalog for ${project.slug}`);
            for (const post of project.posts) {
                await site.route(`#projects/${project.slug}/${post.slug}`, post.title);
                assert(site.doc.querySelector(".markdown-body"),
                    `Post body did not load for ${project.slug}/${post.slug}`);
            }
        }
    }],
    ["Project metadata, latest dates, safe text, sorting, and projects without posts", async () => {
        const site = await mount({ data: fixture() });
        await site.route("#projects", "Projects");
        const cards = [...site.doc.querySelectorAll(".project-card")];
        assert(cards[0].getAttribute("href") === "#projects/test-game", "Latest project should come first");
        assert(cards[0].querySelector("time").dateTime === "2026-03-01", "Latest post date is incorrect");
        assert(cards[0].querySelector("time").textContent === "Mar 1, 2026", "Calendar date formatting changed");
        assert(cards[0].querySelectorAll(".language").length === 2, "Language badges missing");
        assert(!cards[0].querySelector("em"), "Metadata was interpreted as HTML");
        assert(cards[0].textContent.includes("<em>game</em>"), "Metadata text was lost");
        const empty = site.doc.querySelector('.project-card[href="#projects/empty"]');
        assert(empty.textContent.includes("No posts yet") && !empty.querySelector("time"), "Invented date for empty project");
        empty.click();
        await site.settled("Empty project");
        assert(site.doc.getElementById("projects-view").textContent.includes("No posts yet. Check back soon."), "No-post state missing");
    }],
    ["Language logos work on project cards and post lists, with a text-only fallback", async () => {
        const data = fixture();
        const expected = ["java", "C", "c#", "C++", "PYTHON", "html", "Rust"];
        data.projects[1].languages = [...expected, "Unknown language"];
        const site = await mount({ data });
        await site.route("#projects", "Projects");
        const verifyBadges = async scope => {
            const badges = [...scope.querySelectorAll(".language")];
            assert(badges.length === expected.length + 1, "Language badges are missing");
            for (let index = 0; index < expected.length; index++) {
                const image = badges[index].querySelector(".language-icon");
                assert(image && image.alt === "", `Decorative logo missing for ${expected[index]}`);
                await waitFor(() => image.complete, `Logo did not finish loading for ${expected[index]}`);
                assert(image.naturalWidth > 0, `Logo failed to load for ${expected[index]}`);
                assert(badges[index].textContent === expected[index], "Language name changed");
            }
            assert(!badges[expected.length].querySelector("img"), "Unknown language must remain text-only");
            assert(badges[expected.length].textContent === "Unknown language", "Unknown language name missing");
        };
        await verifyBadges(site.doc.querySelector('.project-card[href="#projects/test-game"]'));
        await site.route("#projects/test-game", "Test <em>game</em>");
        await verifyBadges(site.doc.querySelector(".project-summary"));
    }],
    ["Post heading is grouped and centered; Markdown uses the available width", async () => {
        const site = await mount({ data: fixture(), width: 1600 });
        await site.route("#projects/test-game/latest", "Latest update");
        await delay(800);
        const article = site.doc.querySelector(".post-article");
        const panel = article.querySelector(".post-heading");
        const title = panel?.querySelector("h1");
        const meta = panel?.querySelector(".project-meta");
        const body = article.querySelector(".markdown-body");
        assert(title?.textContent === "Latest update" && meta?.querySelector("time"), "Post heading is incomplete");
        assert(meta.textContent.includes("\u2022"), "Metadata separator is missing");
        assert(meta.querySelector('[aria-hidden="true"]')?.textContent === "\u2022", "Separator should be decorative");
        assert(site.win.getComputedStyle(panel).textAlign === "center", "Post heading should be centered");
        assert(site.win.getComputedStyle(meta).justifyContent === "center", "Metadata should be centered");
        assert(site.win.getComputedStyle(body).textAlign !== "center", "Markdown body should remain left-aligned");
        assert(Math.abs(article.getBoundingClientRect().width - site.viewport.clientWidth) < 2,
            "Post article should use the full content width");
        assert(site.doc.querySelector(".back-link").parentElement !== panel, "Back link belongs outside the heading");
    }],
    ["Projects window resizes across sections and restores About dimensions", async () => {
        const site = await mount({ data: fixture(), width: 1600 });
        await site.settled("Hey there!");
        const box = site.doc.querySelector(".main-container");
        const about = box.getBoundingClientRect();
        assert(Math.abs(about.width - 1000) < 2, "About window width changed");
        await site.route("#projects", "Projects");
        await delay(800);
        const projects = box.getBoundingClientRect();
        assert(Math.abs(projects.width - 1150) < 2, "Projects window maximum width is incorrect");
        assert(Math.abs(projects.height - about.height * 1.1) < 2, "Projects window height is not 10% larger");
        const timing = site.win.getComputedStyle(box).transitionTimingFunction;
        if (!site.win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            assert(timing.includes("cubic-bezier(0.16, 1, 0.3, 1)"), "Expo easing is missing");
        }
        await site.route("#projects/test-game", "Test <em>game</em>");
        assert(Math.abs(box.getBoundingClientRect().width - projects.width) < 2, "Nested view resized the window");
        await site.route("#about", "Hey there!");
        await delay(800);
        const restored = box.getBoundingClientRect();
        assert(Math.abs(restored.width - about.width) < 2 && Math.abs(restored.height - about.height) < 2,
            "About dimensions were not restored");
        const reducedMotionRule = [...site.doc.styleSheets].flatMap(sheet => [...sheet.cssRules])
            .find(rule => rule instanceof site.win.CSSMediaRule && rule.conditionText.includes("prefers-reduced-motion: reduce"));
        assert(reducedMotionRule && [...reducedMotionRule.cssRules].some(rule =>
            rule.selectorText === ".main-container" && rule.style.transition === "none"),
        "Reduced motion must disable the resize transition");
    }],
    ["About scroll restoration survives window resizing without overriding user input", async () => {
        const site = await mount({ data: fixture() });
        await site.settled("Hey there!");
        await waitFor(() => [...site.doc.querySelectorAll("#about-view img")].every(image => image.complete));
        site.viewport.scrollTop = site.viewport.scrollHeight;
        const bottom = site.viewport.scrollTop;
        assert(bottom > 100, "About must have enough content to scroll");
        await site.route("#projects", "Projects");
        await delay(800);
        await site.route("#about", "Hey there!");
        await delay(800);
        assert(Math.abs(site.viewport.scrollTop - bottom) < 2, "Window resize lost the restored About scroll");
        await site.route("#projects", "Projects");
        await delay(800);
        await site.route("#about", "Hey there!");
        site.viewport.dispatchEvent(new site.win.WheelEvent("wheel", { deltaY: -10 }));
        site.viewport.scrollTop = 50;
        await delay(800);
        assert(Math.abs(site.viewport.scrollTop - 50) < 2, "Delayed restoration overrode user scrolling");
    }],
    ["Markdown article, nested back links, history, focus, and parent scroll restoration", async () => {
        const site = await mount({ data: fixture() });
        await site.route("#projects", "Projects");
        site.viewport.scrollTop = 350;
        const listScroll = site.viewport.scrollTop;
        site.doc.querySelector('.project-card[href="#projects/test-game"]').click();
        await site.settled("Test <em>game</em>");
        const posts = [...site.doc.querySelectorAll(".post-link")];
        assert(posts[0].querySelector("time").dateTime === "2026-03-01", "Posts are not newest first");
        site.viewport.scrollTop = 250;
        const postScroll = site.viewport.scrollTop;
        posts[0].click();
        await site.settled("Latest update");
        const article = site.doc.querySelector(".markdown-body");
        for (const selector of ["h2", "strong", "em", "code", "ul", "blockquote", "pre", "img"]) {
            assert(article.querySelector(selector), `Markdown ${selector} missing`);
        }
        assert(!article.querySelector("script") && !site.win.unsafePost, "Raw post HTML executed");
        assert(!article.querySelector('a[href^="javascript:"]'), "Unsafe Markdown link rendered");
        assert(article.querySelector("img").src.endsWith("/assets/numero_logo.png"), "Relative image URL resolved incorrectly");
        assert(article.querySelector("a").hash === "#projects/test-game", "Internal Markdown link resolved incorrectly");
        assert(site.doc.activeElement.id === "view-heading", "Post heading did not receive focus");
        assert(site.doc.title.includes("Latest update | Test <em>game</em>"), "Post document title missing");
        assert(site.viewport.scrollTop === 0, "New article did not start at the top");
        site.viewport.scrollTop = 280;
        site.win.history.back();
        await site.settled("Test <em>game</em>");
        assert(Math.abs(site.viewport.scrollTop - postScroll) < 2, "Post list scroll not restored");
        site.win.history.forward();
        await site.settled("Latest update");
        assert(Math.abs(site.viewport.scrollTop - 280) < 2, "Article history scroll not restored");
        site.doc.querySelector(".back-link").click();
        await site.settled("Test <em>game</em>");
        site.doc.querySelector(".back-link").click();
        await site.settled("Projects");
        assert(Math.abs(site.viewport.scrollTop - listScroll) < 2, "Project list scroll not restored");
    }],
    ["Video markup resolves sources, preserves placement, and keeps other HTML safe", async () => {
        const data = fixture();
        data.source = [
            "Before video.",
            '<video src="clips/first.mp4" autoplay muted loop onplay="window.unsafeVideo = true"></video>',
            "Between videos.",
            '<video>\n  <source src="https://example.com/movie.webm" type="video/webm" onerror="window.unsafeVideo = true">\n  Video unavailable.\n</video>',
            "Inline <video src=\"clips/inline.mp4\"></video> video.",
            "After video.",
            "`<video src=\"example.mp4\"></video>`",
            "```html\n<video src=\"example.mp4\"></video>\n```",
            "\\<video src=\"example.mp4\"></video>",
            "<script>window.unsafePost = true;</script>"
        ].join("\n\n");
        const site = await mount({ data });
        await site.route("#projects/test-game/latest", "Latest update");
        const body = site.doc.querySelector(".markdown-body");
        const videos = [...body.querySelectorAll("video")];
        assert(videos.length === 3, "Video markup or code examples rendered incorrectly");
        assert(videos[0].src.endsWith("/content/posts/test-game/clips/first.mp4"), "Relative video URL is incorrect");
        assert(videos[0].controls && videos[0].autoplay && videos[0].muted && videos[0].loop,
            "Video controls or explicit playback attributes are missing");
        assert(!videos[1].autoplay && videos[1].controls, "Autoplay must be opt-in and controls always present");
        assert(videos[1].querySelector("source").src === "https://example.com/movie.webm", "External source URL is incorrect");
        assert(videos[1].querySelector("source").type === "video/webm", "Video source type is missing");
        assert(videos[1].textContent.includes("Video unavailable."), "Video fallback text is missing");
        assert(videos[2].parentElement.textContent.includes("Inline") &&
            videos[2].parentElement.textContent.includes("video."), "Inline video placement changed");
        assert(videos[0].previousElementSibling.textContent === "Before video." &&
            videos[0].nextElementSibling.textContent === "Between videos.", "Block video placement changed");
        assert(!body.querySelector("[onplay], [onerror], script") && !site.win.unsafeVideo && !site.win.unsafePost,
            "Unsafe HTML or event handlers were retained");
        assert(body.querySelectorAll("code").length === 2, "Video code examples were not preserved");
        for (const width of [320, 390]) {
            site.frame.width = width;
            await delay(60);
            assert(site.viewport.scrollWidth <= site.viewport.clientWidth, "Video overflows the viewport");
            assert(videos[0].getBoundingClientRect().width <= body.getBoundingClientRect().width,
                "Video exceeds the available width");
        }
    }],
    ["Invalid video sources and nested markup fail safely", async () => {
        for (const source of [
            '<video src="javascript:alert(1)"></video>',
            '<video><source src="data:video/mp4;base64,AAAA"></video>',
            '<video src=""></video>',
            '<video src="movie.mp4"><img src="x" onerror="window.unsafeVideo = true"></video>'
        ]) {
            const data = fixture();
            data.source = source;
            const site = await mount({ data });
            await site.route("#projects/test-game/latest", "Content needs attention");
            assert(!site.doc.querySelector("video") && !site.win.unsafeVideo, "Unsafe video was rendered");
        }
    }],
    ["The existing Ping Paddle video renders", async () => {
        const site = await mount();
        await site.route("#projects/ping-paddle/initial", "Take 1");
        const video = site.doc.querySelector(".markdown-body video");
        assert(video && video.controls, "Existing post video or controls are missing");
        assert(video.autoplay && video.loop, "Existing post video playback attributes are missing");
        assert(video.querySelector("source")?.src.endsWith("/content/posts/ping-paddle/attachments/oldPuzzleMode.mp4"),
            "Existing post video path is incorrect");
    }],
    ["Leaving a post pauses all its videos", async () => {
        const data = fixture();
        data.source = [
            '<video src="../ping-paddle/attachments/oldPuzzleMode.mp4" muted loop></video>',
            '<video><source src="../ping-paddle/attachments/oldPuzzleMode.mp4" type="video/mp4"></video>'
        ].join("\n\n");
        const site = await mount({ data });
        for (const [destination, title] of [
            ["#projects/test-game", "Test <em>game</em>"],
            ["#about", "Hey there!"],
            ["#projects/test-game/update-1", "Update 1"]
        ]) {
            await site.route("#projects/test-game/latest", "Latest update");
            const videos = [...site.doc.querySelectorAll(".markdown-body video")];
            assert(videos.length === 2, "Expected both video formats");
            const pausedBeforeRemoval = new Set();
            for (const video of videos) {
                video.muted = true;
                await video.play();
                assert(!video.paused, "Video did not start playing");
                const pause = video.pause.bind(video);
                video.pause = () => {
                    if (video.isConnected) pausedBeforeRemoval.add(video);
                    pause();
                };
            }
            await site.route(destination, title);
            assert(pausedBeforeRemoval.size === videos.length, "Videos were not paused before removal");
            assert(videos.every(video => video.paused && !video.isConnected),
                "A video continued playing after leaving the post");
        }
    }],
    ["Failed catalog and post loads retry; stale responses cannot replace About", async () => {
        const data = fixture();
        data.failCatalog = true;
        const site = await mount({ data });
        await site.route("#projects", "Couldn't load projects");
        data.failCatalog = false;
        site.doc.querySelector(".retry-button").click();
        await site.settled("Projects");
        data.failPost = true;
        await site.route("#projects/test-game/latest", "Couldn't load this post");
        data.failPost = false;
        site.doc.querySelector(".retry-button").click();
        await site.settled("Latest update");
        await site.route("#projects", "Projects");
        data.slowPost = true;
        const previousRequests = data.postRequests;
        site.win.location.hash = "#projects/test-game/latest";
        await waitFor(() => data.postRequests > previousRequests, "Slow request did not start");
        await site.route("#about", "Hey there!");
        await delay(350);
        assert(site.title() === "Hey there!" && site.doc.title === "ItsJustDando", "Stale response replaced the active view");
    }],
    ["Invalid metadata fails explicitly, including invalid dates and escaping paths", async () => {
        for (const corrupt of [
            data => { data.projects[1].posts[0].date = "2026-02-30"; },
            data => { data.projects[1].posts[0].path = "content/posts/../private.md"; },
            data => { data.projects.push(data.projects[0]); }
        ]) {
            const data = fixture();
            corrupt(data);
            const site = await mount({ data });
            await site.route("#projects", "Content needs attention");
            assert(!site.doc.querySelector(".project-card"), "Invalid catalog was partially displayed");
        }
    }],
    ["Direct links, refresh, and missing project/post routes", async () => {
        let site = await mount({ hash: "#projects" });
        await site.settled("Projects");
        const reloaded = new Promise(resolve => site.frame.addEventListener("load", resolve, { once: true }));
        site.win.location.reload();
        await reloaded;
        await waitFor(() => site.frame.contentDocument.querySelector("#projects-view h1")?.textContent === "Projects");
        site = await mount({ hash: "#projects/missing/post" });
        await site.settled("Not found");
        assert(site.doc.querySelector(".back-link").hash === "#projects", "Missing project has no way back");
        site = await mount({ data: fixture() });
        await site.route("#projects/test-game/missing", "Not found");
        assert(site.doc.querySelector(".back-link").hash === "#projects/test-game", "Missing post back link incorrect");
        await site.route("#projects/../escape", "Not found");
    }],
    ["Mobile shell, one-column About, long article/code, and selected-section state", async () => {
        const site = await mount({ data: fixture(), width: 390 });
        await site.settled("Hey there!");
        for (const width of [320, 390]) {
            site.frame.width = width;
            await delay(60);
            assert(site.doc.documentElement.scrollWidth <= width, `Page overflows at ${width}px`);
            const columns = site.win.getComputedStyle(site.doc.querySelector(".image-section")).gridTemplateColumns.split(" ");
            assert(columns.length === 1, "About gallery should be one column on mobile");
            const header = site.doc.querySelector("header").getBoundingClientRect();
            await site.route("#projects/test-game/latest", "Latest update");
            assert(site.doc.querySelector("header").getBoundingClientRect().height === header.height, "Mobile header resized between views");
            const selected = site.doc.querySelector('.section-link[aria-current="page"]');
            assert(selected.hash === "#projects", "Nested post lost selected Projects state");
            const code = site.doc.querySelector(".markdown-body pre");
            assert(code.scrollWidth > code.clientWidth, "Long code should scroll inside its own block");
            assert(site.viewport.scrollWidth <= site.viewport.clientWidth, "Article overflowed the content viewport");
            assert(site.doc.documentElement.scrollWidth <= width, "Article overflowed the page");
            assert(site.doc.querySelector(".bottom-info").getBoundingClientRect().top >
                site.doc.querySelector(".main-container").getBoundingClientRect().bottom, "Footer overlaps mobile window");
            await site.route("#about", "Hey there!");
        }
    }]
];

document.getElementById("run").addEventListener("click", async () => {
    const run = document.getElementById("run");
    const status = document.getElementById("status");
    const results = document.getElementById("results");
    run.disabled = true;
    delete status.dataset.complete;
    results.replaceChildren();
    let failed = 0;
    for (const [name, check] of checks) {
        status.textContent = `Running: ${name}`;
        const result = document.createElement("li");
        results.append(result);
        try {
            await check();
            result.className = "pass";
            result.textContent = `PASS: ${name}`;
        } catch (error) {
            failed++;
            result.className = "fail";
            result.textContent = `FAIL: ${name}\n${error.stack}`;
        }
    }
    status.textContent = `${checks.length - failed}/${checks.length} passed; ${failed} failed`;
    status.dataset.complete = "true";
    run.disabled = false;
});
