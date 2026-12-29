# Title Graph

Open the [interactive graph](https://remiuko.github.io/Title-graph-/) or run `python -m http.server` locally. Search, hover, tap, drag, pinch and zoom. Select a connection to follow it. Clusters toggles weighted communities. The default view shows 1,236 manhwa and manga. Switch off Clusters for monochrome.

This standalone lab does not import tracker code or access library storage. Similarity and sourced relationships are displayed separately. No account or API key is needed.

## Explore

Select **3D** to orbit by dragging a blank area. Shift-drag or use two fingers to pan. Drag a dot to move it, tap to focus, and use the gear to change forces and dot size. Press **3D** again for the flat view. Motion settles when idle.

Search prioritises exact titles and aliases, then suggests approximate matches and tags. Select a title, choose **Find shortest path**, then search for or tap another title. Each step uses a link in the current view. The route measures hops, not historical influence or confidence.

## Reuse

Import `createEngine` and `communities` from network.js and the default catalogue from library.js. Call `createEngine(catalogue)(shelf, includeCatalogue)` for fresh mutable layout nodes and links. Pass false to hide outside titles. Shelf entries have title and genres, with optional good and bad tag arrays, score, and lowercase synopsis terms. The catalogue tuple is MAL ID, display name, alternate name, format, genres, themes, creators, keywords. Names and aliases are approximate matches. Different editions may collide. No library writes are performed. Run `node test.mjs` to verify.

Creator, same-sentiment tag, theme, keyword and genre weights are 10, 5, 4, 2 and 1. We multiply by an inverse frequency factor and normalise by combined feature count. Format and rating proximity can boost an existing connection. Each catalogue title proposes two neighbours, and each shelf title proposes five plus a shelf match when available. Reciprocal edges merge. The inverted index scores all shared features. Expand a score for evidence and use the scoring guide for the formula. Community colours show the 15 largest groups of at least three titles after greedy modularity merging. The renderer uses D3 force simulation and draws on demand after settling.

## Sources

build.py reads [Data/manga.csv](https://github.com/lengoctuong/Prj-Manga-Dataset_Programming4DS/tree/b09d5c315b5276341444ce29a0ac9b28ddf336ef/Data) from a historical MyAnimeList dataset. Run `python build.py /path/to/manga.csv`. The original sample uses membership rank within format, with 420 manhwa, 330 manga, 70 light novels and 40 manhua. Only selected metadata and shared terms from a fixed vocabulary are bundled. Keywords can be ambiguous and credits or titles may be incomplete. Original listings are linked from each node.

force.js bundles d3-force-3d 3.0.9 and Fuse.js 7.5.0 via esbuild 0.28.2 with the simulation, link, many-body, collision and positional forces. See NOTICE.txt for licences. The camera and shortest-path functions in explore.js work independently of the DOM and tracker.

For Chromium interaction checks, serve this directory on port 8000 and run `python test_ui.py` with Playwright and Chromium on your path. Supply a different base URL as the first argument to check a deployed build.

## Reading connections

Only history.js can supply a directed Influence record. The Dashboard filters those records separately from similarity scores. Its sources include interviews and secondary references. Earlier examples and commentary remain separate. The model follows the distinction between [influence](https://www.wikidata.org/wiki/Property:P737) and [genre](https://www.wikidata.org/wiki/Property:P136). [Literature-Map](https://www.literature-map.com/j.r.r.+tolkien) offers a related exploration interface based on reader preferences.

readings.js contains editorial comparisons for selected titles. mechanics.js tracks five premise features for Solo Leveling comparisons, each worth 17 points with up to 15 more from shared context. Automatic motifs require two sets of cues in both synopses. A lone genre or keyword cannot create a connection. No score establishes inspiration.

For a temporary comparison, choose My titles + links in the tracker’s Constellation guide. personal.js receives a one-time same-origin snapshot over BroadcastChannel. Refresh to clear it. The independent graph also works without the tracker.

## Catalogue extension

records.js contains a local snapshot of additional works, aliases, AniList matches, role-specific credits and typed relationships. The source keys are MAL person IDs from the original CSV and MangaDex UUIDs from [MangaDex](https://api.mangadex.org/docs/). A negative title key is a local identifier for a title without a recorded MAL ID. The graph links back to the source entries. The extension adds 100 manhwa and 386 manga, including related works outside the original membership cut. The snapshot has gaps and is not a live catalogue sync.

connections.js joins credits by source identifier and retains direct world, series, and side-story records independently of similarity. No transitive canon or influence is inferred. A catalogue order can describe a change of cast or continuity. A writer credit may include an adaptation or original-story credit. Source levels apply per claim. Official refers to publishers and creators, Catalogue includes secondary records, and Community covers fan notes. The Invincible Mumu timeline is a community note even though the author is confirmed.

Run `node export-tracker.mjs > ../tracker-focal/assets/title-links.json` for the read-only title-page index. Embedded mode uses a same-origin message port, accepts a snapshot only from its parent and can request navigation only by the supplied shelf position. The tracker owns navigation and storage. The standalone version also works without a parent.

## Curated overview and Notes

Manhwa + Manga, Manga, Manhwa and Personal + links start in Curated mode. Tap Curated in the footer to see the full selection. All formats, direct catalogue links, Personal titles and My backlog bypass curation. Personal + links trims only outside suggestions. When a shelf is connected, the catalogue protects matching titles using their AniList IDs, names and aliases. The filter runs after scoring and before layout, so the dashboard, paths and connection counts use visible links while each displayed similarity retains its original evidence and scoring pool.

The overview prioritises action, martial arts, progression, survival and intrigue. It keeps selected adjacent works such as Reborn Rich and Hajime no Ippo. Editorial comparisons, history and staff mentorship carry weight within that scope. It reduces companion editions, repetitive same-creator and universe clusters, a small editorial selection of older print titles and sparsely supported romance entries. Original catalogue order reflects historical readership. Relationship depth here describes the available evidence, not a review of story quality.

Select a title to open Notes for a split view of its connections, editable notes and expanded evidence. Adjust connection depth to broaden the map. Notes use this browser's local storage and are separate from the tracker and its backups. The spatial view adapts the [medium graph example](https://vasturiano.github.io/3d-force-graph/example/medium-graph/) to the existing D3 simulation and canvas projection. It batches straight links by colour, weight and light intensity and keeps title navigation inside the graph.
