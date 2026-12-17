let partsData = [];
let filteredParts = [];
let currentPage = 1;
const PAGE_SIZE = 24;

const categoryLabels = {
  engine: "Engine & Turbo", used: "Used Parts", suspension: "Suspension", brakes: "Brakes",
  exterior: "Exterior", interior: "Interior", maintenance: "Maintenance", other: "Other Parts"
};

const controls = {
  search: document.getElementById("search"),
  category: document.getElementById("category"),
  price: document.getElementById("price-filter"),
  type: document.getElementById("type-filter"),
  vehicle: document.getElementById("vehicle-filter")
};

fetch("./data.json?updated=" + Date.now(), { cache: "no-store" })
  .then(res => { if (!res.ok) throw new Error("Could not load data.json"); return res.json(); })
  .then(data => { partsData = Array.isArray(data) ? data : []; renderBestSellers(); filterParts(); })
  .catch(error => {
    console.error("Fetch error:", error);
    document.getElementById("results-count").textContent = "CATALOG UNAVAILABLE";
    document.getElementById("products").innerHTML = '<div class="empty-state"><strong>Could not load the parts</strong>Please refresh the page in a moment.</div>';
  });

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function searchableText(part) {
  return [part.name, part.description, part.category].join(" ").toLowerCase();
}
function priceNumber(part) {
  const n = Number(String(part.price ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && String(part.price ?? "").trim() !== "" ? n : null;
}
function matchesVehicle(part, key) {
  if (key === "all") return true;
  const text = searchableText(part);
  const patterns = {
    golf: /\bgolf\b/, gti: /\bgti\b/, jetta: /\bjetta\b/,
    "18t": /\b1[.]?8\s*t\b|1\.8t/i, "20l": /\b2[.]?0\s*l\b|2\.0l/i,
    vr6: /\bvr6\b|\br32\b|\b3[.]?2\s*l\b/
  };
  return patterns[key] ? patterns[key].test(text) : false;
}
function matchesType(part, type) {
  if (type === "all") return true;
  const text = searchableText(part);
  if (type === "oem") return /\boem\b|genuine volkswagen|genuine vw|original equipment/i.test(text);
  if (type === "performance") return /performance|upgrade|racing|sport|coilover|turbo|intercooler|downpipe|intake kit/i.test(text);
  if (type === "replacement") return /replacement|repair|fits|fitment|oem style|standard|direct fit/i.test(text) &&
    !/performance|upgrade|racing/i.test(text);
  return true;
}
function formatPrice(part) {
  const raw = String(part.price ?? "").trim();
  const n = priceNumber(part);
  return n === null ? "Check listing" : "$" + n.toFixed(2);
}
function createProductCard(part, isPick = false) {
  const name = escapeHTML(part.name || "MK4 Golf part");
  const category = escapeHTML(categoryLabels[part.category] || "MK4 Part");
  const price = escapeHTML(formatPrice(part));
  const image = String(part.image || "").trim();
  const ebay = String(part.ebay || "").trim();
  const amazon = String(part.amazon || "").trim();
  const text = searchableText(part);
  const fitment = [];
  if (/\\bgolf\\b/i.test(text)) fitment.push("Golf");
  if (/\\bgti\\b/i.test(text)) fitment.push("GTI");
  if (/\\bjetta\\b/i.test(text)) fitment.push("Jetta");
  if (/\\b1[.]?8\\s*t\\b|1\\.8t/i.test(text)) fitment.push("1.8T");
  if (/\\b2[.]?0\\s*l\\b|2\\.0l/i.test(text)) fitment.push("2.0L");
  if (/\\bvr6\\b|\\br32\\b/i.test(text)) fitment.push("VR6/R32");
  const imageMarkup = image
    ? '<img src="' + escapeHTML(image) + '" alt="' + name + '" loading="lazy" onerror="this.style.display=\\'none\\';this.parentElement.innerHTML=\\'<div class=&quot;image-placeholder&quot;>MK4 PART</div>\\'">'
    : '<div class="image-placeholder">MK4 PART</div>';
  const amazonButton = /^https?:\\/\\//i.test(amazon) ? '<a href="' + escapeHTML(amazon) + '" target="_blank" rel="noopener noreferrer sponsored" class="btn amazon">AMAZON ↗</a>' : "";
  const ebayButton = /^https?:\\/\\//i.test(ebay) ? '<a href="' + escapeHTML(ebay) + '" target="_blank" rel="noopener noreferrer sponsored" class="btn ebay">VIEW ON EBAY ↗</a>' : "";
  const div = document.createElement("article");
  div.className = "card" + (isPick ? " pick-card" : "");
  div.innerHTML = '<div class="card-image">' + imageMarkup + '</div><div class="card-content">' +
    (isPick ? '<div class="pick-label">FEATURED PICK</div>' : '') +
    '<div class="card-category">' + category + '</div><h3>' + name + '</h3>' +
    (fitment.length ? '<p class="fitment-label">MENTIONS: ' + escapeHTML(fitment.join(" · ")) + '</p>' : '') +
    '<p class="price">' + price + '</p><div class="card-actions">' + amazonButton + ebayButton + '</div></div>';
  return div;
}
function renderBestSellers() {
  const container = document.getElementById("best-sellers");
  if (!container) return;
  const pickIds = ["featured-rev9-mk4-fwd-hyper-street-ii","v1|162415839734|0","v1|262606165647|0","v1|300368720479|0","v1|334912570008|0"];
  const picks = pickIds.map(id => partsData.find(part => part.id === id)).filter(Boolean);
  container.innerHTML = "";
  picks.forEach(part => container.appendChild(createProductCard(part, true)));
}
function displayParts(parts) {
  const container = document.getElementById("products");
  const totalPages = Math.max(1, Math.ceil(parts.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageParts = parts.slice(start, start + PAGE_SIZE);
  document.getElementById("results-count").textContent = parts.length + (parts.length === 1 ? " PART FOUND" : " PARTS FOUND") + (parts.length ? " · SHOWING " + (start + 1) + "–" + Math.min(start + PAGE_SIZE, parts.length) : "");
  container.innerHTML = "";
  renderPagination(totalPages);
  if (!parts.length) {
    container.innerHTML = '<div class="empty-state"><strong>No parts match those filters.</strong>Try widening your search or clearing the filters.</div>';
    return;
  }
  pageParts.forEach(part => container.appendChild(createProductCard(part)));
}
function renderPagination(totalPages) {
  const nav = document.getElementById("pagination");
  if (!nav) return;
  nav.innerHTML = "";
  if (totalPages <= 1) return;
  const addButton = (label, page, disabled, active = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.disabled = disabled;
    if (active) button.setAttribute("aria-current", "page");
    button.addEventListener("click", () => {
      currentPage = page;
      displayParts(filteredParts);
      document.getElementById("parts").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    nav.appendChild(button);
  };
  addButton("← PREVIOUS", currentPage - 1, currentPage === 1);
  const first = Math.max(1, currentPage - 2);
  const last = Math.min(totalPages, currentPage + 2);
  for (let page = first; page <= last; page++) addButton(String(page), page, false, page === currentPage);
  addButton("NEXT →", currentPage + 1, currentPage === totalPages);
}
function filterParts() {
  currentPage = 1;
  const search = controls.search.value.trim().toLowerCase();
  const category = controls.category.value;
  const priceRange = controls.price.value;
  const type = controls.type.value;
  const vehicle = controls.vehicle.value;
  const filtered = partsData.filter(part => {
    const text = searchableText(part);
    const p = priceNumber(part);
    const searchMatch = !search || text.includes(search);
    const isUsed = part.condition === "used" || /\b(used|pre-owned|salvage|for parts or not working)\b/i.test(String(part.name || ""));
    const categoryMatch = category === "used" ? isUsed : category === "all" ? !isUsed : part.category === category && !isUsed;
    const priceMatch = priceRange === "all" ||
      (p !== null && (priceRange === "0-25" ? p < 25 :
        priceRange === "25-50" ? p >= 25 && p <= 50 :
        priceRange === "50-100" ? p > 50 && p <= 100 : p > 100));
    return searchMatch && categoryMatch && priceMatch && matchesType(part, type) && matchesVehicle(part, vehicle);
  });
  filteredParts = filtered;
  displayParts(filteredParts);
}
Object.values(controls).forEach(control => {
  control.addEventListener(control.tagName === "INPUT" ? "input" : "change", filterParts);
});
const externalSearch = document.getElementById("search-ebay");
externalSearch.addEventListener("click", () => {
  const query = controls.search.value.trim() || "Volkswagen Mk4 Golf GTI parts";
  window.open("https://www.ebay.com/sch/i.html?_nkw=" + encodeURIComponent(query), "_blank", "noopener,noreferrer");
});
document.getElementById("search-amazon").addEventListener("click", () => {
  const query = controls.search.value.trim() || "Volkswagen Mk4 Golf GTI parts";
  window.open("https://www.amazon.com/s?k=" + encodeURIComponent(query), "_blank", "noopener,noreferrer");
});
document.querySelectorAll("[data-category]").forEach(button => button.addEventListener("click", () => {
  controls.category.value = button.dataset.category;
  document.getElementById("parts").scrollIntoView({behavior:"smooth"});
  filterParts();
}));
document.querySelectorAll("[data-guide]").forEach(button => button.addEventListener("click", () => {
  controls.category.value = button.dataset.guide;
  controls.search.value = "";
  controls.price.value = "all"; controls.type.value = "all"; controls.vehicle.value = "all";
  document.getElementById("parts").scrollIntoView({behavior:"smooth"});
  filterParts();
}));
document.getElementById("clear-filters").addEventListener("click", () => {
  controls.search.value = ""; controls.category.value = "all"; controls.price.value = "all";
  controls.type.value = "all"; controls.vehicle.value = "all"; filterParts();
});
const backToTop = document.getElementById("back-to-top");
window.addEventListener("scroll", () => backToTop.classList.toggle("visible", window.scrollY > 500));
backToTop.addEventListener("click", () => window.scrollTo({top:0,behavior:"smooth"}));
