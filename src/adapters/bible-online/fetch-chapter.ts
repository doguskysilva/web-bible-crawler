export class ChapterFetchError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ChapterFetchError";
  }
}

export type FetchImplementation = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

/**
 * Fetch the HTML for one Bible chapter.
 *
 * @param {string | URL} url - The chapter page URL.
 * @param {{ fetchImpl?: typeof fetch, signal?: AbortSignal }} options
 * @returns {Promise<string>} The non-empty chapter HTML.
 */
export interface FetchChapterOptions {
  fetchImpl?: FetchImplementation;
  signal?: AbortSignal;
}

export async function fetchChapter(
  url: string | URL,
  { fetchImpl = globalThis.fetch, signal }: FetchChapterOptions = {},
): Promise<string> {
  let parsedUrl;

  try {
    parsedUrl = url instanceof URL ? url : new URL(url);
  } catch {
    throw new TypeError("Chapter URL must be a valid HTTP or HTTPS URL.");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new TypeError("Chapter URL must be a valid HTTP or HTTPS URL.");
  }

  if (typeof fetchImpl !== "function") {
    throw new TypeError("A fetch implementation is required.");
  }

  const requestOptions: RequestInit = { headers: { accept: "text/html" } };
  if (signal) requestOptions.signal = signal;

  let response;
  try {
    response = await fetchImpl(url, requestOptions);
  } catch (cause) {
    throw new ChapterFetchError(
      `Could not fetch chapter from ${parsedUrl.href}.`,
      { cause },
    );
  }

  if (!response.ok) {
    throw new ChapterFetchError(
      `Chapter request failed with HTTP ${response.status}.`,
    );
  }

  let html;
  try {
    html = await response.text();
  } catch (cause) {
    throw new ChapterFetchError("Could not read the chapter response body.", {
      cause,
    });
  }

  if (html.trim() === "") {
    throw new ChapterFetchError("Chapter response contained empty HTML.");
  }

  return html;
}
