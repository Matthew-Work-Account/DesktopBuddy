// pets.js - Pet and hat registry loader.
//
// Reads src/assets/pets.json and src/assets/hats.json and resolves
// relative sprite paths to asset-relative URLs. Adding a new pet or hat
// requires only a new PNG in src/assets/ and a new entry in the JSON file;
// no code changes needed. (ref: DL-008)
const petsData = require("./assets/pets.json");
const hatsData = require("./assets/hats.json");

// Returns all pets from the registry with idleSprite resolved to an
// asset-relative path suitable for use in img.src.
function getPetRegistry() {
  return petsData.map((pet) => ({
    ...pet,
    idleSprite: `assets/${pet.frames.idle}`,
  }));
}

// Returns all hats from the registry with spriteUrl resolved.
// spriteUrl is null for the "none" (no hat) entry.
function getHatRegistry() {
  return hatsData.map((hat) => ({
    ...hat,
    spriteUrl: hat.sprite ? `assets/${hat.sprite}` : null,
  }));
}

function getAvailablePets(unlockedIds) {
  return getPetRegistry().filter(p => p.cost === 0 || unlockedIds.includes(p.id));
}

module.exports = { getPetRegistry, getHatRegistry, getAvailablePets };
