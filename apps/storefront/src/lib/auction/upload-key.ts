/** An upload key that is not one file directly inside the folder it was issued for. */
export class UploadKeyError extends Error {
  constructor() {
    super("This upload does not belong here. Please upload the photo again.");
  }
}

/**
 * The upload steps issue keys as `<folder>/<uuid>.<type>`, and the browser
 * sends the key back to register the photo. Anything else could point a photo,
 * or its later deletion, at someone else's file. A second slash is refused too:
 * a browser reads `%2e%2e/` in a web address as a step up, like `../`.
 */
export function assertUploadKeyIn(folder: string, key: unknown): asserts key is string {
  const name = typeof key === "string" && key.startsWith(`${folder}/`) ? key.slice(folder.length + 1) : "";
  if (!name || /[/\\]|\.\./.test(name)) throw new UploadKeyError();
}
