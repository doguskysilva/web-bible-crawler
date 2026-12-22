import { describe, expect, it, vi } from "bun:test";
import { fetchChapter } from "../../src/adapters/bible-online/fetch-chapter";

describe("fetchChapter", () => {
  it("returns HTML for a successful response", async () => {
    const responseHtml = "<html><body>Chapter markup</body></html>";
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(responseHtml, { status: 200 }));

    await expect(
      fetchChapter("https://www.bibliaonline.com.br/acf/lv/1", { fetchImpl }),
    ).resolves.toBe(responseHtml);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://www.bibliaonline.com.br/acf/lv/1",
      {
        headers: { accept: "text/html" },
      },
    );
  });

  it("rejects HTTP error responses", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("Not found", { status: 404 }));

    await expect(
      fetchChapter("https://www.bibliaonline.com.br/acf/lv/99", { fetchImpl }),
    ).rejects.toThrow("HTTP 404");
  });

  it("wraps network errors and preserves their cause", async () => {
    const networkError = new Error("connection reset");
    const fetchImpl = vi.fn().mockRejectedValue(networkError);

    await expect(
      fetchChapter("https://www.bibliaonline.com.br/acf/lv/1", { fetchImpl }),
    ).rejects.toMatchObject({ name: "ChapterFetchError", cause: networkError });
  });

  it("rejects empty response bodies", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("  ", { status: 200 }));

    await expect(
      fetchChapter("https://www.bibliaonline.com.br/acf/lv/1", { fetchImpl }),
    ).rejects.toThrow("empty HTML");
  });

  it("forwards an AbortSignal so callers can cancel the request", async () => {
    const controller = new AbortController();
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("<html>Chapter</html>", { status: 200 }));

    await fetchChapter("https://www.bibliaonline.com.br/acf/lv/1", {
      fetchImpl,
      signal: controller.signal,
    });

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://www.bibliaonline.com.br/acf/lv/1",
      {
        headers: { accept: "text/html" },
        signal: controller.signal,
      },
    );
  });

  it("rejects non-HTTP URL schemes before making a request", async () => {
    const fetchImpl = vi.fn();

    await expect(
      fetchChapter("file:///tmp/chapter.html", { fetchImpl }),
    ).rejects.toThrow("HTTP or HTTPS URL");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
