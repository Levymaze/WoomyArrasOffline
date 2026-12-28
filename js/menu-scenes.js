(() => {
  const menu = document.getElementById("mainMenu");
  const backdrop = menu.querySelector(".panorama");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggle = document.getElementById("rotateScenes");
  const scenes = ["arena", "siege", "growth", "teams", "maze", "rush"];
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
      frame.classList.toggle("right", ["siege", "maze", "teams"].includes(scene));
      frame.src = "resources/scenes/" + scene + ".webp";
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
    const moving = visible && toggle.checked && !motion.matches;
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
