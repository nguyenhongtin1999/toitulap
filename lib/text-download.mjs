// Keep the anchor attached while dispatching the download. A browser accepting
// the request is not proof that it has saved the file to the user's device.
export function downloadText(name, text, type = 'text/plain;charset=utf-8', runtime = globalThis) {
 const url = runtime.URL.createObjectURL(new runtime.Blob([text], {type}));
 const anchor = runtime.document.createElement('a');
 try {
  anchor.href = url;
  anchor.download = name;
  anchor.hidden = true;
  runtime.document.body.appendChild(anchor);
  anchor.click();
 } finally {
  anchor.remove();
  // Leave the URL available long enough for slower/mobile browsers to consume it.
  runtime.setTimeout(() => runtime.URL.revokeObjectURL(url), 60000);
 }
}
