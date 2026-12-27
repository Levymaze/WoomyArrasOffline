// Offline access checks only. Never embed private credentials in this file.
window.atlas = {
  a: [["1f8a9dd4de0279bce8aa1862dbc837c994d69a81ce295e3693d6660e4ed26982"]],
  b: "7ab866f5c07c9a2bebc3439ee22c19241a93b35e8c271dd8ffd6f1bc9fc218ff",
  c: [
    ["f0721c763baa58b67ec7994e21355a7735b97bf3f580cae3e0d91a5036c0d264", 500000],
    ["738ac14bca40aea8ec5ca89e63d2f04e2e85529ba5302ed13859be91ec9287a1", 1000000],
    ["72e10abb770b06dbf399820b502c3aca51d4ca9fcc1ee65a989a664eab9f505b", 10000000],
    ["61afa6512b528bca4089bcdb49ecebf4611d006f6238ff35721ce2bd21aaf095", 5000000]
  ],
  d: "",
  e: "eb94659ebfd0c209a3162c6084675e158d5f7b329fbddf3729a03536bb24a81a"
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
