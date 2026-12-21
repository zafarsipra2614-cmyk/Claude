#!/usr/bin/env python3
"""seo_check.py - lint a The Rebuild SEO pack (seo.json) before it is pasted into YouTube Studio.

    python3 scripts/seo_check.py episodes/ep01-procrastination/seo.json
    python3 scripts/seo_check.py seo.json --json

FAIL means YouTube will reject or silently drop something, or it breaks a channel rule.
WARN means look again. Exit code 1 if anything FAILs.

The banned words come from references/channel.md (the "Words and moves we do not use" line), so the
bible stays the single source of truth.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CHANNEL = os.path.join(HERE, "..", "references", "channel.md")

TITLE_HARD, TITLE_DESKTOP, TITLE_MOBILE = 100, 60, 40
DESC_HARD = 5000
TAGS_HARD = 500
PINNED_SOFT = 300
STOP = {"the", "a", "an", "of", "for", "to", "in", "on", "and", "or", "is", "are", "with", "your",
        "you", "my", "i", "this", "that", "it", "how", "what", "why", "do", "does", "can", "can't",
        "cant", "when", "me", "be", "at", "so"}


def banned_words():
    try:
        text = open(CHANNEL, encoding="utf-8").read()
    except OSError:
        return []
    m = re.search(r"Words and moves we do not use:(.*)", text)
    return [w.lower() for w in re.findall(r'"([^"]+)"', m.group(1))] if m else []


def words(t):
    return re.findall(r"[a-z0-9']+", t.lower())


def keywords(q):
    return [w for w in words(q) if w not in STOP]


def stem(w):
    for suf in ("ing", "ed", "es", "s"):
        if w.endswith(suf) and len(w) - len(suf) >= 4:
            return w[: -len(suf)]
    return w


def covers(text, query):
    """True if every keyword of the query (stemmed) appears in text."""
    have = {stem(w) for w in words(text)}
    kws = keywords(query)
    return bool(kws) and all(stem(k) in have for k in kws)


def secs(ts):
    parts = [int(p) for p in ts.split(":")]
    s = 0
    for p in parts:
        s = s * 60 + p
    return s


def tag_chars(tags):
    # YouTube counts the commas between tags, and wraps tags with spaces in quotes.
    return sum(len(t) + (2 if " " in t else 0) for t in tags) + max(len(tags) - 1, 0)


def check(pack):
    out = []
    add = lambda lvl, where, msg: out.append((lvl, where, msg))
    banned = banned_words()

    def scan_banned(where, text):
        low = text.lower()
        for b in banned:
            if re.search(r"(?<![a-z])" + re.escape(b) + r"(?![a-z])", low):
                add("FAIL", where, f'uses "{b}", which channel.md rules out')

    def angle(where, text):
        if "<" in text or ">" in text:
            add("FAIL", where, "contains < or >, which YouTube rejects in titles and descriptions")

    queries = pack.get("queries") or []
    if len(queries) < 3:
        add("WARN", "queries", f"{len(queries)} search queries; the brief should name three")

    # Titles
    titles = pack.get("titles") or []
    thumb = (pack.get("thumbnail") or {}).get("text", "")
    if not titles:
        add("FAIL", "titles", "no titles")
    for i, t in enumerate(titles):
        w = f"title {i + 1}"
        n = len(t)
        if n > TITLE_HARD:
            add("FAIL", w, f"{n} characters; YouTube's limit is {TITLE_HARD}")
        elif n > TITLE_DESKTOP:
            add("WARN", w, f"{n} characters; desktop search cuts near {TITLE_DESKTOP}")
        angle(w, t)
        scan_banned(w, t)
        if re.search(r"\bep\.?\s*\d|episode\s*\d", t, re.I):
            add("WARN", w, "episode number in the title; it belongs in the description")
        caps = [x for x in re.findall(r"[A-Za-z']+", t) if len(x) > 1 and x.isupper()]
        if len(caps) > 1:
            add("WARN", w, f"{len(caps)} all-caps words; one at most")
        if thumb and set(keywords(thumb)) and set(keywords(thumb)) <= set(keywords(t)):
            add("WARN", w, "repeats the thumbnail text; say the same promise in other words")
    if titles and queries and not any(covers(t, q) for t in titles[:3] for q in queries):
        add("WARN", "titles", "none of the top three titles contains a search query's words")

    # Thumbnail
    if not thumb:
        add("WARN", "thumbnail", "no thumbnail text")
    elif len(thumb.split()) > 3:
        add("FAIL", "thumbnail", f"{len(thumb.split())} words; three at most")

    # Description
    desc = pack.get("description", "")
    if not desc:
        add("FAIL", "description", "empty")
    else:
        if len(desc) > DESC_HARD:
            add("FAIL", "description", f"{len(desc)} characters; YouTube's limit is {DESC_HARD}")
        angle("description", desc)
        scan_banned("description", desc)
        top = " ".join([l for l in desc.split("\n") if l.strip()][:2])
        if queries and not any(covers(top, q) for q in queries):
            add("WARN", "description", "the first two lines contain no search query's words")
        if re.search(r"in this video", top, re.I):
            add("WARN", "description", 'opens with "In this video"; say what it gives instead')
        if "one day, one brick" not in desc.lower():
            add("WARN", "description", 'missing the sign-off "One day, one brick."')

    # Chapters
    ch = pack.get("chapters") or []
    if not ch:
        add("WARN", "chapters", "none yet; add them after the render")
    else:
        try:
            ts = [secs(c[0]) for c in ch]
        except (ValueError, IndexError, AttributeError):
            add("FAIL", "chapters", "times must be written as mm:ss or h:mm:ss")
            ts = []
        if ts:
            if ts[0] != 0:
                add("FAIL", "chapters", "the first chapter must start at 00:00")
            if len(ts) < 3:
                add("FAIL", "chapters", "YouTube needs at least three chapters")
            for a, b, c in zip(ts, ts[1:], ch):
                if b - a < 10:
                    add("FAIL", "chapters", f'"{c[1]}" is {b - a} s; each must be at least 10 s')
            if any(b <= a for a, b in zip(ts, ts[1:])):
                add("FAIL", "chapters", "times must go up")
            if desc and not all(c[0] in desc for c in ch):
                add("WARN", "chapters", "not all chapter times appear in the description")

    # Tags
    tags = pack.get("tags") or []
    tc = tag_chars(tags)
    if tc > TAGS_HARD:
        add("FAIL", "tags", f"{tc} characters counted the way YouTube counts them; limit {TAGS_HARD}")
    if tags and not 8 <= len(tags) <= 15:
        add("WARN", "tags", f"{len(tags)} tags; 8 to 15 is plenty")
    if tags and "the rebuild" not in [t.lower() for t in tags]:
        add("WARN", "tags", 'missing "the rebuild"')
    if len({t.lower() for t in tags}) < len(tags):
        add("WARN", "tags", "duplicates")

    # Hashtags
    hs = pack.get("hashtags") or []
    for h in hs:
        if not re.fullmatch(r"#[A-Za-z0-9_]+", h):
            add("FAIL", "hashtags", f'"{h}" is not a valid hashtag (no spaces or punctuation)')
    if hs and hs[0].lower() != "#therebuild":
        add("WARN", "hashtags", "#TheRebuild should come first")
    if len(hs) > 60:
        add("FAIL", "hashtags", "over 60 hashtags makes YouTube ignore all of them")
    elif len(hs) > 3:
        add("WARN", "hashtags", f"{len(hs)} hashtags; only the first three show above the title")
    if desc and hs and not all(h in desc for h in hs):
        add("WARN", "hashtags", "not all hashtags are in the description")

    # Pinned comment
    pc = pack.get("pinned_comment", "")
    if not pc:
        add("WARN", "pinned comment", "missing")
    else:
        if len(pc) > PINNED_SOFT:
            add("WARN", "pinned comment", f"{len(pc)} characters; keep it under {PINNED_SOFT}")
        if "?" not in pc:
            add("WARN", "pinned comment", "asks no question, so it starts no conversation")
        if re.search(r"subscribe|hit the bell|like (this|the) video", pc, re.I):
            add("WARN", "pinned comment", "asks for likes or subscriptions; ask about their life instead")
        scan_banned("pinned comment", pc)

    # Placeholders left in
    blob = json.dumps(pack)
    for ph in sorted(set(re.findall(r"\[link[^\]]*\]", blob, re.I))):
        add("WARN", "placeholder", f"{ph} still needs filling in before posting")

    # Shorts
    shorts = pack.get("shorts") or []
    if not 2 <= len(shorts) <= 3:
        add("WARN", "shorts", f"{len(shorts)} Shorts; the channel plan is 2 or 3 per long video")
    for i, s in enumerate(shorts):
        w = f"short {i + 1}"
        t = s.get("title", "")
        if not t:
            add("FAIL", w, "no title")
        elif len(t) > TITLE_HARD:
            add("FAIL", w, f"title is {len(t)} characters; limit {TITLE_HARD}")
        elif len(t) > TITLE_DESKTOP:
            add("WARN", w, f"title is {len(t)} characters")
        angle(w, t + s.get("description", ""))
        scan_banned(w, t + " " + s.get("description", ""))
        if "full film" not in s.get("description", "").lower():
            add("WARN", w, 'description should point to the full film ("Full film: [link]")')
        if "#shorts" not in [h.lower() for h in s.get("hashtags", [])]:
            add("WARN", w, "no #Shorts hashtag")

    return out, {"title_chars": [len(t) for t in titles], "description_chars": len(desc),
                 "tag_chars": tc, "tags": len(tags), "hashtags": len(hs)}


def main(argv):
    as_json = "--json" in argv
    paths = [a for a in argv if not a.startswith("--")]
    if len(paths) != 1:
        print(__doc__)
        return 2
    pack = json.load(open(paths[0], encoding="utf-8"))
    issues, stats = check(pack)
    if as_json:
        print(json.dumps({"issues": [dict(level=l, where=w, msg=m) for l, w, m in issues],
                          "stats": stats}, indent=1))
    else:
        print(f"titles {stats['title_chars']} chars · description {stats['description_chars']} chars · "
              f"{stats['tags']} tags ({stats['tag_chars']}/{TAGS_HARD}) · {stats['hashtags']} hashtags")
        for l, w, m in sorted(issues, key=lambda x: x[0] != "FAIL"):
            print(f"  {l:4}  {w}: {m}")
        fails = sum(1 for i in issues if i[0] == "FAIL")
        warns = len(issues) - fails
        print(f"{fails} FAIL, {warns} WARN" if issues else "clean")
    return 1 if any(i[0] == "FAIL" for i in issues) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
