import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildPostSharePath,
  buildPostOgImagePath,
  formatAuthorForShare,
  sanitizePostTextForMeta,
  extractOgPreviewLines,
  getOgCloudinaryImageUrl,
} from "../post-share";

describe("buildPostSharePath", () => {
  it("returns thread path for OP", () => {
    assert.equal(
      buildPostSharePath({
        boardCode: "wibu",
        threadId: 42,
        postType: "thread",
        postNumber: 100,
      }),
      "/wibu/thread/42",
    );
  });

  it("returns query + hash path for reply", () => {
    assert.equal(
      buildPostSharePath({
        boardCode: "wibu",
        threadId: 42,
        postType: "reply",
        postNumber: 105,
      }),
      "/wibu/thread/42?post=105#p105",
    );
  });
});

describe("buildPostOgImagePath", () => {
  it("builds OG image URL without postNumber for OP", () => {
    assert.equal(
      buildPostOgImagePath({ boardCode: "a/b", threadId: 12 }),
      "/api/og/post?board=a%2Fb&thread=12",
    );
  });

  it("appends post query param when postNumber is provided", () => {
    assert.equal(
      buildPostOgImagePath({ boardCode: "tech", threadId: 12, postNumber: 99 }),
      "/api/og/post?board=tech&thread=12&post=99",
    );
  });
});

describe("formatAuthorForShare", () => {
  it("defaults empty author to Awanama", () => {
    assert.deepEqual(formatAuthorForShare(null), {
      name: "Awanama",
      trip: null,
      capcodeLabel: null,
    });
    assert.deepEqual(formatAuthorForShare("   "), {
      name: "Awanama",
      trip: null,
      capcodeLabel: null,
    });
  });

  it("extracts tripcode when present and no capcode", () => {
    assert.deepEqual(formatAuthorForShare("Budi !AbCd123456"), {
      name: "Budi",
      trip: "AbCd123456",
      capcodeLabel: null,
    });
  });

  it("hides tripcode and formats capcode label", () => {
    assert.deepEqual(formatAuthorForShare("Staff !secret123", "admin"), {
      name: "Staff",
      trip: null,
      capcodeLabel: "## Admin",
    });
    assert.deepEqual(formatAuthorForShare("ModKu", "moderator"), {
      name: "ModKu",
      trip: null,
      capcodeLabel: "## Mod",
    });
  });
});

describe("sanitizePostTextForMeta", () => {
  it("redacts spoilers, unwraps BBCode/redtext, strips quotes & emojis, and truncates", () => {
    const raw =
      ">>123 [b]Halo[/b] ==penting== ::pepe:: [spoiler]rahasia[/spoiler]\n>greentext line";
    assert.equal(
      sanitizePostTextForMeta(raw, 100),
      "Halo penting [spoiler] greentext line",
    );
  });

  it("truncates cleanly with ellipsis", () => {
    const out = sanitizePostTextForMeta("Satu dua tiga empat lima enam", 15);
    assert.equal(out, "Satu dua tiga…");
    assert.ok(out.length <= 15);
  });
});

describe("extractOgPreviewLines", () => {
  it("classifies quote, greentext, pinktext, and normal lines while redacting spoilers", () => {
    const lines = extractOgPreviewLines(
      ">>42\n>be me\n<pink line\n[b]normal[/b] [spoiler]secret[/spoiler] ::kekw::",
    );
    assert.deepEqual(lines, [
      { text: ">>42", kind: "quote" },
      { text: ">be me", kind: "greentext" },
      { text: "<pink line", kind: "pinktext" },
      { text: "normal [spoiler]", kind: "normal" },
    ]);
  });

  it("enforces maxLines and appends ellipsis to the last emitted line", () => {
    const lines = extractOgPreviewLines("a\nb\nc\nd", { maxLines: 2, maxChars: 100 });
    assert.deepEqual(lines, [
      { text: "a", kind: "normal" },
      { text: "b…", kind: "normal" },
    ]);
  });

  it("enforces maxChars budget mid-line", () => {
    const lines = extractOgPreviewLines("baris satu\nbaris dua panjang sekali", {
      maxLines: 6,
      maxChars: 16,
    });
    assert.deepEqual(lines, [
      { text: "baris satu", kind: "normal" },
      { text: "baris…", kind: "normal" },
    ]);
  });
});

describe("getOgCloudinaryImageUrl", () => {
  const cloud = "mycloud";

  it("transforms trusted Cloudinary URLs to JPEG pg_1 thumbnail", () => {
    assert.equal(
      getOgCloudinaryImageUrl(
        "https://res.cloudinary.com/mycloud/image/upload/v1712/folder/anim.gif",
        cloud,
      ),
      "https://res.cloudinary.com/mycloud/image/upload/c_fill,w_420,h_420,g_auto,q_85,f_jpg,pg_1/v1712/folder/anim.gif",
    );
  });

  it("returns null for untrusted or missing URLs", () => {
    assert.equal(getOgCloudinaryImageUrl("https://evil.com/img.jpg", cloud), null);
    assert.equal(getOgCloudinaryImageUrl(null, cloud), null);
    assert.equal(
      getOgCloudinaryImageUrl("https://res.cloudinary.com/other/image/upload/a.jpg", cloud),
      null,
    );
  });
});
