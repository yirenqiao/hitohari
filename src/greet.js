// A private line on the first page. It is stored encrypted, and only a link with the right word opens it.
const NOTE = "EKmJ4Mhy0qaSHGpkFwttNMs8+1SwfMrjiKs1rbHQDpkfJduX9npgcyVgmw==";
export async function greet(word) {
  if (!word || !NOTE || !globalThis.crypto?.subtle) return;
  try {
    const raw = Uint8Array.from(atob(NOTE), (c) => c.charCodeAt(0)), enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc.encode("hitohari:" + word)), "AES-GCM", false, ["decrypt"]);
    const text = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12)));
    const e = document.getElementById("for"); e.textContent = text; e.hidden = false;
  } catch { /* wrong word: the page simply stays as it is */ }
}
