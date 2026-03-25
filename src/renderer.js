// renderer.js - DOM orchestration for the main pet overlay window.
//
// Animations are applied to #sprite-wrapper (not #pet) so the hat overlay
// moves in sync with the pet during idle-bounce / eating-chomp / etc.
// (ref: R-003, DL-002)

const container = document.getElementById("pet-container");

let spriteWrapper;
let petEl;
let hatEl;
let streakEl;
let pointsEl;
let bubbleEl;
let bubbleTimer = null;

let activePetData = null;
let activeHatData = null;
let petRegistry   = null;
let hatRegistry   = null;

const ALREADY_FED_MSGS = [
  "Still full!!",
  "Come back tomorrow!",
  "I'm stuffed~",
  "Not hungry yet!",
  "One meal a day!",
  "Tummy full :3",
  "No more please!",
  "zzz...",
  "Already ate!!",
];

const WEEKEND_MSGS = [
  "No weekends!",
  "Day off >.<",
  "Resting...",
  "Back Monday!",
];

function buildUI() {
  spriteWrapper = document.createElement("div");
  spriteWrapper.id = "sprite-wrapper";

  petEl = document.createElement("img");
  petEl.id = "pet";
  petEl.draggable = false;

  hatEl = document.createElement("img");
  hatEl.id = "hat";
  hatEl.draggable = false;

  spriteWrapper.appendChild(petEl);
  spriteWrapper.appendChild(hatEl);

  streakEl = document.createElement("div");
  streakEl.id = "streak";

  pointsEl = document.createElement("div");
  pointsEl.id = "points";

  bubbleEl = document.createElement("div");
  bubbleEl.id = "speech-bubble";

  container.appendChild(bubbleEl);
  container.appendChild(spriteWrapper);
  container.appendChild(streakEl);
  container.appendChild(pointsEl);
}

// Converts a relative asset path to an absolute file:// URL using the
// document's base URL — avoids Windows same-origin file:// resolution issues.
function resolveAssetUrl(relativePath) {
  return new URL(relativePath, document.URL).href;
}

function getPetFrame(state) {
  if (!activePetData || !activePetData.frames) return "";
  const frame = activePetData.frames[state] || activePetData.frames.idle;
  return resolveAssetUrl(`assets/${frame}`);
}

// Shows a speech bubble above the pet with a random tilt angle.
function showBubble(msg) {
  const angle  = (Math.random() - 0.5) * 18;   // -9° to +9°
  const offX   = (Math.random() - 0.5) * 16;   // slight horizontal drift

  bubbleEl.textContent = msg;

  // Position above the sprite-wrapper dynamically
  const spriteRect    = spriteWrapper.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  const bottomOffset  = (containerRect.bottom - spriteRect.top) + 8;
  bubbleEl.style.bottom    = bottomOffset + "px";
  bubbleEl.style.left      = `calc(50% + ${offX}px)`;
  bubbleEl.style.transform = `translateX(-50%) rotate(${angle}deg)`;

  bubbleEl.classList.add("visible");
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubbleEl.classList.remove("visible"), 2200);
}

// Applies the typing-hop animation to the sprite-wrapper without disrupting
// the current state animation — saves the class, swaps in 'typing', restores.
function triggerTypingHop() {
  if (spriteWrapper.dataset.typing) return;
  spriteWrapper.dataset.typing = "1";
  const saved = spriteWrapper.className;
  spriteWrapper.className = "typing";
  spriteWrapper.addEventListener("animationend", () => {
    spriteWrapper.className = saved;
    delete spriteWrapper.dataset.typing;
  }, { once: true });
}

// Updates all visible elements from a state object returned by pet:getState.
function updateDisplay(state) {
  const petState = !state.canFeedToday ? "hungry"
                 : state.fedToday      ? "fed"
                 :                       "idle";

  spriteWrapper.className = petState;
  petEl.src = getPetFrame(petState);

  streakEl.textContent = state.currentStreak > 0
    ? `streak: ${state.currentStreak}d`
    : "no streak yet";

  if (state.points !== undefined) {
    pointsEl.textContent = `★ ${state.points} pts`;
  }

  if (activeHatData && activeHatData.sprite) {
    hatEl.src = resolveAssetUrl(`assets/${activeHatData.sprite}`);
    hatEl.style.display    = "block";
    hatEl.style.transform  = `translate(${activeHatData.offsetX || 0}px, ${activeHatData.offsetY || 0}px)`;
  } else {
    hatEl.style.display = "none";
  }
}

async function init() {
  buildUI();

  // Wire mouse-event toggle and interactive controls immediately so they
  // work even if the async data-loading below fails.
  document.addEventListener("mousemove", (e) => {
    const rect = container.getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right &&
                   e.clientY >= rect.top  && e.clientY <= rect.bottom;
    if (inside && !container.classList.contains("hovered")) {
      window.desktopBuddy.setIgnoreMouseEvents(false, {});
      container.classList.add("hovered");
    } else if (!inside && container.classList.contains("hovered")) {
      window.desktopBuddy.setIgnoreMouseEvents(true, { forward: true });
      container.classList.remove("hovered");
    }
  });

  if (window.desktopBuddy.onRefreshDisplay) {
    window.desktopBuddy.onRefreshDisplay(handleRefreshDisplay);
  }

  if (window.desktopBuddy.onTyping) {
    window.desktopBuddy.onTyping(triggerTypingHop);
  }

  // Load initial state
  const state  = await window.desktopBuddy.getState();
  const points = await window.desktopBuddy.getPoints();
  state.points = points;

  const [activePetId, activeHatId, shopItems] = await Promise.all([
    window.desktopBuddy.getActivePet(),
    window.desktopBuddy.getActiveHat(),
    window.desktopBuddy.getShopItems(),
  ]);

  if (!shopItems || !Array.isArray(shopItems.pets)) {
    pointsEl.textContent = "Error loading data";
    return;
  }

  petRegistry   = shopItems.pets;
  hatRegistry   = shopItems.hats;
  activePetData = petRegistry.find((p) => p.id === activePetId) || petRegistry[0];
  activeHatData = hatRegistry.find((h) => h.id === activeHatId) || { id: "none", sprite: null };

  updateDisplay(state);

  petEl.addEventListener("click", handleFeedClick);
  petEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    window.desktopBuddy.showContextMenu();
  });
}

async function handleFeedClick() {
  const result = await window.desktopBuddy.feed();

  if (!result.success && result.error === "feeding_weekend") {
    showBubble(WEEKEND_MSGS[Math.floor(Math.random() * WEEKEND_MSGS.length)]);
    return;
  }

  if (result.alreadyFed) {
    showBubble(ALREADY_FED_MSGS[Math.floor(Math.random() * ALREADY_FED_MSGS.length)]);
    return;
  }

  // Play eating animation then settle into fed state
  spriteWrapper.className = "eating";
  petEl.src = getPetFrame("eating");

  spriteWrapper.addEventListener("animationend", async () => {
    const pts = await window.desktopBuddy.getPoints();
    result.points = pts;
    updateDisplay(result);
  }, { once: true });
}

async function handleRefreshDisplay() {
  const [newActivePetId, newActiveHatId, newShopItems] = await Promise.all([
    window.desktopBuddy.getActivePet(),
    window.desktopBuddy.getActiveHat(),
    window.desktopBuddy.getShopItems(),
  ]);
  if (!newShopItems || !Array.isArray(newShopItems.pets)) return;
  petRegistry   = newShopItems.pets;
  hatRegistry   = newShopItems.hats;
  activePetData = petRegistry.find((p) => p.id === newActivePetId) || petRegistry[0];
  activeHatData = hatRegistry.find((h) => h.id === newActiveHatId) || { id: "none", sprite: null };
  const s   = await window.desktopBuddy.getState();
  const pts = await window.desktopBuddy.getPoints();
  s.points = pts;
  updateDisplay(s);
}

document.addEventListener("DOMContentLoaded", init);
