// A uri another app asked us to open, held between `+native-intent` and the /open screen.
// It is not passed as a route param, because content:// uris contain escaped characters
// that must reach Android exactly as they came.
let pending: string | null = null;

export function setIncomingFile(uri: string) {
  pending = uri;
}

export function takeIncomingFile() {
  const uri = pending;
  pending = null;
  return uri;
}
