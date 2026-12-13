(() => {
  "use strict";
  const sections = [...document.querySelectorAll(".lm-main > section[id]")];
  const links = [...document.querySelectorAll("[data-lm-room]")];
  const byId = new Map(sections.map(section => [section.id, section]));

  function showRoom(id, moveFocus) {
    const selected = byId.get(id) ?? sections[0];
    for (const section of sections) section.hidden = section !== selected;
    for (const link of links) {
      if (link.dataset.lmRoom === selected.id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    window.dispatchEvent(new CustomEvent("lm:navigate", {detail: {id: selected.id}}));
    if (moveFocus) {
      const heading = selected.querySelector("h2") ?? selected;
      heading.tabIndex = -1;
      heading.focus();
    }
  }

  function roomFromLocation() {
    return location.hash.slice(1);
  }

  for (const link of [...links, ...document.querySelectorAll("[data-lm-destination]")]) {
    link.addEventListener("click", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      const id = link.dataset.lmRoom ?? link.dataset.lmDestination;
      if (roomFromLocation() !== id) history.pushState(null, "", "#" + id);
      showRoom(id, true);
    });
  }
  window.addEventListener("popstate", () => showRoom(roomFromLocation(), false));
  window.addEventListener("hashchange", () => {
    if (byId.has(roomFromLocation())) showRoom(roomFromLocation(), false);
  });
  showRoom(roomFromLocation(), false);
})();

