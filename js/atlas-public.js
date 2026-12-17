// Offline access checks only. Never embed private credentials in this file.
window.atlas = {
  a: [["08c220f4bddcaa97a4b0871065e32f26aa930d5ecbbecda499cdf03f500e9bcb"]],
  b: "c9a69fbeb37437b795ee1439201e5268d5000e7c6d4ddd6f52152d7ffaba5f9d",
  c: [
    ["822b76159ffdf431d876505a7903c7cc89e3090743f2c401deb6cbbe285f46c4", 500000],
    ["d6f34133010a4f15caae27843594bb4264d8f8ff4e3492d82907061b9cb14aab", 1000000],
    ["f99c827cb7398517b69bd50c59a0bb6cc9f835d67ea282636a5323b95de1f7f6", 10000000],
    ["b31311de52407f562611b2ec3931f4c5c01d8ee25cc97d424d099a8908ef0a90", 5000000]
  ],
  d: "",
  e: ""
};

window.woomyTokenDigest = async function (token) {
  if (!token || !globalThis.crypto?.subtle) return "";
  try {
    const bytes = new TextEncoder().encode(token);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return "";
  }
};
