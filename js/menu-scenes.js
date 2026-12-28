(async () => {
  const menu = document.getElementById("mainMenu");
  const backdrop = menu.querySelector(".panorama");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggle = document.getElementById("rotateScenes");
  const folder = "resources/scenes/";
  let scenes;
  try {
    const response = await fetch(folder + "playlist.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(response.statusText);
    const entries = await response.json();
    scenes = entries.filter(scene => typeof scene?.file === "string" &&
      /^[^/\\?#]+\.(webp|png|jpe?g|avif)$/i.test(scene.file));
    if (!scenes.length) throw new Error("No image entries");
  } catch (error) {
    console.warn("Cannot load the menu playlist", error);
    scenes = [{ file: "arena.webp" }];
  }
  let next = 0;
  let timer;
  let generation = 0;

  toggle.checked = localStorage.getItem("rotateScenes") !== "off";

  async function advance(run) {
    // Leave the current frame visible until its replacement is decoded.
    for (let tries = 0; tries < scenes.length; tries++) {
      const frame = new Image();
      frame.alt = "";
      const scene = scenes[next];
      if (Number.isFinite(scene.focus)) {
        frame.style.setProperty("--focus", Math.max(0, Math.min(100, scene.focus)) + "%");
      }
      frame.src = folder + encodeURIComponent(scene.file);
      next = (next + 1) % scenes.length;
      try {
        await frame.decode();
      } catch {
        if (run !== generation) return;
        continue;
      }
      if (run !== generation) return;
      if (backdrop.childElementCount === 2) backdrop.firstElementChild.remove();
      if (backdrop.childElementCount) frame.classList.add("incoming");
      backdrop.append(frame);
      if (backdrop.classList.contains("moving")) schedule(run);
      return;
    }
  }

  function schedule(run) {
    timer = setTimeout(() => advance(run), 15000);
  }

  function refresh() {
    clearTimeout(timer);
    const run = ++generation;
    const visible = !document.hidden && menu.style.display !== "none";
    const moving = scenes.length > 1 && visible && toggle.checked && !motion.matches;
    if (!moving && backdrop.childElementCount === 2) backdrop.firstElementChild.remove();
    if (!moving) backdrop.lastElementChild?.classList.remove("incoming");
    backdrop.classList.toggle("moving", moving);
    if (!visible) return;
    if (!backdrop.childElementCount) advance(run);
    else if (moving) schedule(run);
  }

  toggle.addEventListener("change", () => {
    localStorage.setItem("rotateScenes", toggle.checked ? "on" : "off");
    refresh();
  });
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  new MutationObserver(refresh).observe(menu, { attributeFilter: ["style"] });
  refresh();
})();
