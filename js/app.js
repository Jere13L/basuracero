(function () {
  "use strict";

  const STORAGE_KEYS = {
    providers: "bc_providers_v2",
    demands: "bc_demands_v2",
    accounts: "bc_accounts_v2",
    session: "bc_session_v2",
    adminUnlocked: "bc_admin_v2"
  };

  const ZONE_COORDS = {
    "CABA": { lat: -34.6037, lng: -58.3816 },
    "GBA Norte": { lat: -34.471, lng: -58.528 },
    "GBA Sur": { lat: -34.662, lng: -58.364 },
    "GBA Oeste": { lat: -34.651, lng: -58.622 },
    "Córdoba": { lat: -31.4201, lng: -64.1888 },
    "Santa Fe": { lat: -32.9442, lng: -60.6505 },
    "Mendoza": { lat: -32.8895, lng: -68.8458 },
    "Patagonia": { lat: -38.9516, lng: -68.0591 }
  };

  const PLAN_MONTHS = {
    Mensual: 1,
    Trimestral: 3,
    Semestral: 6,
    Anual: 12
  };

  // --- Estado ---
  let providers = loadStorage(STORAGE_KEYS.providers, window.BASURA_CERO_SEED.providers);
  let demands = loadStorage(STORAGE_KEYS.demands, window.BASURA_CERO_SEED.demands);
  let accounts = loadStorage(STORAGE_KEYS.accounts, window.BASURA_CERO_SEED.demoAccounts);
  let sessionEmail = loadStorage(STORAGE_KEYS.session, null);
  let adminUnlocked = loadStorage(STORAGE_KEYS.adminUnlocked, false);
  let userLocation = null;
  let activeMarketTab = "supply";

  // --- Referencias DOM ---
  const el = {
    metricProviders: document.getElementById("metricProviders"),
    supplyTabCount: document.getElementById("supplyTabCount"),
    demandTabCount: document.getElementById("demandTabCount"),
    supplyView: document.getElementById("supplyView"),
    demandView: document.getElementById("demandView"),
    btnOpenDemandModal: document.getElementById("btnOpenDemandModal"),
    demandsGrid: document.getElementById("demandsGrid"),

    filterQuery: document.getElementById("filterQuery"),
    filterMaterial: document.getElementById("filterMaterial"),
    filterZone: document.getElementById("filterZone"),
    filterFormat: document.getElementById("filterFormat"),
    filterLogistics: document.getElementById("filterLogistics"),
    filterType: document.getElementById("filterType"),
    btnResetFilters: document.getElementById("btnResetFilters"),
    btnEmptyReset: document.getElementById("btnEmptyReset"),
    btnGeoSort: document.getElementById("btnGeoSort"),
    geoBtnText: document.getElementById("geoBtnText"),
    geoStatusBadge: document.getElementById("geoStatusBadge"),
    resultsCount: document.getElementById("resultsCount"),
    providersGrid: document.getElementById("providersGrid"),
    emptyState: document.getElementById("emptyState"),

    providerModal: document.getElementById("providerModal"),
    providerModalBody: document.getElementById("providerModalBody"),
    closeProviderModal: document.getElementById("closeProviderModal"),

    portalModal: document.getElementById("portalModal"),
    portalModalBody: document.getElementById("portalModalBody"),
    closePortalModal: document.getElementById("closePortalModal"),
    btnOpenPortal: document.getElementById("btnOpenPortal"),
    portalBtnLabel: document.getElementById("portalBtnLabel"),
    portalStatusDot: document.getElementById("portalStatusDot"),

    demandModal: document.getElementById("demandModal"),
    closeDemandModal: document.getElementById("closeDemandModal"),
    demandForm: document.getElementById("demandForm"),

    affiliatesMarqueeTrack: document.getElementById("affiliatesMarqueeTrack"),
    btnMobileMenu: document.getElementById("btnMobileMenu"),
    mobileNav: document.getElementById("mobileNav"),

    adminModal: document.getElementById("adminModal"),
    adminModalBody: document.getElementById("adminModalBody"),
    closeAdminModal: document.getElementById("closeAdminModal"),
    btnOpenAdmin: document.getElementById("btnOpenAdmin"),

    affiliationForm: document.getElementById("affiliationForm"),
    affPlan: document.getElementById("affPlan"),
    affFeedback: document.getElementById("affFeedback"),
    plansPreview: document.getElementById("plansPreview")
  };

  // --- Utilidades ---
  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignorar si excede cuota local
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizePhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "5491100000000";
    return digits.startsWith("54") ? digits : `549${digits}`;
  }

  function buildWhatsAppUrl(provider, materialName) {
    const phone = sanitizePhone(provider.whatsapp);
    const matText = materialName ? ` sobre *${materialName}*` : " sobre sus materiales reciclados";
    const msg = `Hola ${provider.name}, los contacto desde la red de *Basura Cero Argentina* para coordinar una compra${matText}. ¿Podrían indicarme disponibilidad y condiciones de retiro?`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function buildDemandWhatsAppUrl(demand) {
    const phone = sanitizePhone(demand.whatsapp);
    const msg = `Hola ${demand.companyName}, vi su búsqueda en *Basura Cero Argentina* por *${demand.materialNeeded}* (${demand.monthlyVolume}). Podemos abastecerlos, ¿coordinamos?`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function addMonthsToDate(months) {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  async function readCompressedPhotos(fileList, maxCount = 3) {
    const files = Array.from(fileList || []).slice(0, maxCount);
    const results = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      const compressed = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onerror = () => resolve(null);
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => resolve(reader.result);
          img.onload = () => {
            const maxW = 900;
            const scale = img.width > maxW ? maxW / img.width : 1;
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return resolve(reader.result);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.78));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      if (compressed) results.push(compressed);
    }
    return results;
  }

  function trackWhatsAppClick(providerId) {
    const p = providers.find((item) => item.id === providerId);
    if (!p) return;
    p.whatsappClicks = (p.whatsappClicks || 0) + 1;
    saveStorage(STORAGE_KEYS.providers, providers);
  }

  // --- Tabs Oferta vs Demanda ---
  function switchMarketTab(tab) {
    activeMarketTab = tab;
    document.querySelectorAll(".market-tab").forEach((btn) => {
      const isActive = btn.dataset.marketTab === tab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    el.supplyView.classList.toggle("hidden", tab !== "supply");
    el.demandView.classList.toggle("hidden", tab !== "demand");
    el.btnOpenDemandModal.classList.toggle("hidden", tab !== "demand");
    el.btnGeoSort.classList.toggle("hidden", tab !== "supply");
  }

  function getInitials(name) {
    return String(name || "BC")
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "BC";
  }

  function renderMarquee() {
    if (!el.affiliatesMarqueeTrack) return;
    const active = providers.filter((p) => p.status === "active");
    if (active.length === 0) {
      el.affiliatesMarqueeTrack.innerHTML = "";
      return;
    }

    const buildItems = () =>
      active
        .map((p) => {
          const logoHtml = p.logoUrl
            ? `<img src="${escapeHtml(p.logoUrl)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" />`
            : escapeHtml(getInitials(p.name));

          return `
            <button type="button" class="affiliate-logo-card" data-view-provider="${escapeHtml(p.id)}" title="Ver ficha de ${escapeHtml(p.name)}">
              <span class="affiliate-logo-mark">${logoHtml}</span>
              <span class="affiliate-logo-info">
                <strong>${escapeHtml(p.name)}</strong>
                <span>${escapeHtml(p.type)} · ${escapeHtml(p.zone)}</span>
              </span>
            </button>
          `;
        })
        .join("");

    // Duplicar pista para loop infinito continuo de izquierda a derecha
    el.affiliatesMarqueeTrack.innerHTML = buildItems() + buildItems();
  }

  // --- Filtrado y Renderizado de Oferta ---
  function getFilteredProviders() {
    const q = el.filterQuery.value.trim().toLowerCase();
    const mat = el.filterMaterial.value;
    const zone = el.filterZone.value;
    const format = el.filterFormat.value;
    const logistics = el.filterLogistics.value;
    const type = el.filterType.value;

    let list = providers
      .filter((p) => p.status === "active")
      .map((p) => {
        const distanceKm =
          userLocation && typeof p.lat === "number" && typeof p.lng === "number"
            ? haversineKm(userLocation.lat, userLocation.lng, p.lat, p.lng)
            : null;
        return { ...p, distanceKm };
      })
      .filter((p) => {
        if (zone !== "all" && p.zone !== zone) return false;
        if (type !== "all" && p.type !== type) return false;
        if (logistics !== "all" && p.logistics !== logistics) return false;

        if (mat !== "all" && !p.materials.some((m) => m.category === mat)) return false;
        if (format !== "all" && !p.materials.some((m) => m.format === format)) return false;

        if (q) {
          const haystack = [
            p.name,
            p.city,
            p.zone,
            p.logistics,
            p.billing,
            p.description,
            ...p.materials.map((m) => `${m.category} ${m.name} ${m.format}`)
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });

    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list;
  }

  function renderProviders() {
    const activeTotal = providers.filter((p) => p.status === "active").length;
    const list = getFilteredProviders();
    el.metricProviders.textContent = String(activeTotal);
    el.supplyTabCount.textContent = String(activeTotal);
    el.resultsCount.textContent =
      list.length === 1
        ? "Mostrando 1 proveedor disponible"
        : `Mostrando ${list.length} proveedores disponibles`;

    if (list.length === 0) {
      el.providersGrid.innerHTML = "";
      el.emptyState.classList.remove("hidden");
      return;
    }

    el.emptyState.classList.add("hidden");
    el.providersGrid.innerHTML = list
      .map((p) => {
        const firstMat = p.materials[0]?.name || "";
        const waUrl = buildWhatsAppUrl(p, firstMat);
        const distanceHtml =
          p.distanceKm !== null
            ? `<span class="distance-pill">a ~${p.distanceKm} km</span>`
            : "";

        const tagsHtml = p.materials
          .slice(0, 3)
          .map(
            (m) =>
              `<span class="tag tag-neutral">${escapeHtml(m.name)} · ${escapeHtml(m.format)}</span>`
          )
          .join("");

        return `
          <article class="provider-card">
            <div>
              <div class="provider-top">
                <span class="tag tag-green">${escapeHtml(p.type)}</span>
                <span class="tag tag-neutral">${escapeHtml(p.logistics || "Retiro en planta")}</span>
              </div>
              <h3 class="provider-name">${escapeHtml(p.name)}</h3>
              <div class="provider-location">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>${escapeHtml(p.city)} (${escapeHtml(p.zone)})</span>
                ${distanceHtml}
              </div>
              <p class="provider-desc">${escapeHtml(p.description)}</p>
              <div class="materials-tags">${tagsHtml}</div>
            </div>

            <div>
              <div class="provider-meta-row">
                <span>${escapeHtml(p.billing || "Consultar facturación")}</span>
                <span>${escapeHtml(p.materials[0]?.monthlyCapacity || "")}</span>
              </div>
              <div class="provider-actions" style="margin-top:12px;">
                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" data-wa-provider="${escapeHtml(p.id)}">
                  Coordinar por WhatsApp
                </a>
                <button type="button" class="btn btn-outline btn-sm" data-view-provider="${escapeHtml(p.id)}">
                  Ver ficha
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderDemands() {
    el.demandTabCount.textContent = String(demands.length);
    el.demandsGrid.innerHTML = demands
      .map(
        (d) => `
        <article class="provider-card">
          <div>
            <div class="provider-top">
              <span class="tag tag-green">Busca comprar · ${escapeHtml(d.category)}</span>
              <span class="tag tag-neutral">${escapeHtml(d.zone)}</span>
            </div>
            <h3 class="provider-name">${escapeHtml(d.materialNeeded)}</h3>
            <div class="provider-location">
              <span>Empresa: <strong>${escapeHtml(d.companyName)}</strong></span>
            </div>
            <p class="provider-desc">${escapeHtml(d.notes || "Coordinación directa con compras.")}</p>
          </div>
          <div>
            <div class="provider-meta-row">
              <span>Volumen: <strong>${escapeHtml(d.monthlyVolume)}</strong></span>
              <span>Publicado: ${escapeHtml(d.createdAt || "")}</span>
            </div>
            <div class="provider-actions" style="margin-top:12px;">
              <a href="${buildDemandWhatsAppUrl(d)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
                Ofrecer material por WhatsApp
              </a>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  function resetFilters() {
    el.filterQuery.value = "";
    el.filterMaterial.value = "all";
    el.filterZone.value = "all";
    el.filterFormat.value = "all";
    el.filterLogistics.value = "all";
    el.filterType.value = "all";
    renderProviders();
  }

  // --- Geolocalización / Cercanía ---
  function handleGeoSort() {
    if (userLocation) {
      userLocation = null;
      el.geoBtnText.textContent = "Ordenar por cercanía";
      el.geoStatusBadge.classList.add("hidden");
      renderProviders();
      return;
    }

    if (!navigator.geolocation) {
      applyFallbackLocation("CABA (referencia)");
      return;
    }

    el.geoBtnText.textContent = "Ubicando...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Tu ubicación actual"
        };
        el.geoBtnText.textContent = "Quitar orden por cercanía";
        el.geoStatusBadge.textContent = `Ordenado desde: ${userLocation.label}`;
        el.geoStatusBadge.classList.remove("hidden");
        renderProviders();
      },
      () => applyFallbackLocation("Centro CABA (ubicación aproximada)"),
      { timeout: 6000 }
    );
  }

  function applyFallbackLocation(label) {
    userLocation = { lat: -34.6037, lng: -58.3816, label };
    el.geoBtnText.textContent = "Quitar orden por cercanía";
    el.geoStatusBadge.textContent = `Ordenado desde: ${label}`;
    el.geoStatusBadge.classList.remove("hidden");
    renderProviders();
  }

  // --- Modal Ficha de Proveedor ---
  function openProviderModal(providerId) {
    const p = providers.find((item) => item.id === providerId);
    if (!p) return;

    p.viewsCount = (p.viewsCount || 0) + 1;
    saveStorage(STORAGE_KEYS.providers, providers);

    const materialsRows = p.materials
      .map((m) => {
        const photosHtml =
          m.photos && m.photos.length
            ? `<div class="material-photos-row">${m.photos
                .map((src) => `<img src="${src}" alt="${escapeHtml(m.name)}" class="material-thumb" loading="lazy" decoding="async" />`)
                .join("")}</div>`
            : "";

        return `
          <div class="portal-material-item" style="flex-direction:column;align-items:stretch;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div>
                <strong>${escapeHtml(m.name)}</strong>
                <div style="font-size:0.82rem;color:var(--ink-muted);">
                  ${escapeHtml(m.category)} · Formato: ${escapeHtml(m.format)} · Capacidad: ${escapeHtml(m.monthlyCapacity || "A consultar")}
                </div>
              </div>
              <a href="${buildWhatsAppUrl(p, m.name)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" data-wa-provider="${escapeHtml(p.id)}">
                Consultar
              </a>
            </div>
            ${photosHtml}
          </div>
        `;
      })
      .join("");

    el.providerModalBody.innerHTML = `
      <div class="provider-top" style="margin-bottom:8px;">
        <span class="tag tag-green">${escapeHtml(p.type)}</span>
        <span class="tag tag-neutral">${escapeHtml(p.logistics || "Retiro en planta")}</span>
      </div>
      <h2 id="modalProviderName" style="margin:0 0 6px;font-size:1.45rem;">${escapeHtml(p.name)}</h2>
      <p style="margin:0 0 14px;font-size:0.9rem;color:var(--ink-muted);">
        ${escapeHtml(p.address || "")} · ${escapeHtml(p.city)} (${escapeHtml(p.zone)})
      </p>
      <p style="margin:0 0 18px;font-size:0.95rem;">${escapeHtml(p.description)}</p>

      <div class="provider-specs-grid">
        <div><strong>Horarios de retiro:</strong><br/>${escapeHtml(p.schedule || "A coordinar")}</div>
        <div><strong>Facturación / Trazabilidad:</strong><br/>${escapeHtml(p.billing || "A consultar")}</div>
        <div><strong>Volumen mínimo:</strong><br/>${escapeHtml(p.minVolume || "A convenir")}</div>
        <div><strong>Logística:</strong><br/>${escapeHtml(p.logistics || "Retiro en planta")}</div>
      </div>

      <h3 style="margin:0 0 10px;font-size:1rem;">Materiales disponibles</h3>
      <div style="margin-bottom:18px;">${materialsRows}</div>

      <a href="${buildWhatsAppUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block" data-wa-provider="${escapeHtml(p.id)}">
        Coordinar compra directa por WhatsApp
      </a>
    `;

    el.providerModal.classList.remove("hidden");
  }

  // --- Afiliación (2 pasos sin login en la landing: 1. Empresa -> 2. Materiales) ---
  let wizardStep = 1;
  let draftMaterials = [];

  function setWizardStep(step) {
    wizardStep = step;
    el.affFeedback.classList.add("hidden");
    el.affiliationForm.querySelectorAll(".wizard-pane").forEach((pane) => {
      pane.classList.toggle("hidden", Number(pane.dataset.step) !== step);
    });
    el.affiliationForm.querySelectorAll(".wizard-step").forEach((ind) => {
      const n = Number(ind.dataset.stepIndicator);
      ind.classList.toggle("active", n === step);
      ind.classList.toggle("done", n < step);
    });
  }

  function renderDraftMaterials() {
    const container = document.getElementById("draftMaterialsList");
    if (!container) return;
    if (draftMaterials.length === 0) {
      container.innerHTML =
        '<p style="margin:0;font-size:0.82rem;color:var(--ink-soft);">Todavía no agregaste materiales a la lista (o completá los campos arriba y finalizá directo).</p>';
      return;
    }
    container.innerHTML = draftMaterials
      .map(
        (m, idx) => `
        <div class="portal-material-item">
          <div>
            <strong>${escapeHtml(m.name)}</strong>
            <div style="font-size:0.78rem;color:var(--ink-muted);">
              ${escapeHtml(m.category)} · ${escapeHtml(m.format)} · ${escapeHtml(m.monthlyCapacity)} · ${m.photos?.length || 0} foto(s)
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-remove-draft="${idx}" style="color:#991B1B;">Quitar</button>
        </div>
      `
      )
      .join("");
  }

  function syncPlanPills() {
    const selected = el.affPlan.value;
    el.plansPreview.querySelectorAll(".plan-pill").forEach((pill) => {
      pill.classList.toggle("selected", pill.dataset.plan === selected);
    });
  }

  async function handleAffiliationSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("affName").value.trim();
    const type = document.getElementById("affType").value;
    const zone = document.getElementById("affZone").value;
    const city = document.getElementById("affCity").value.trim();
    const whatsapp = document.getElementById("affWhatsapp").value.trim();
    const email = document.getElementById("affEmail").value.trim().toLowerCase();
    const logistics = document.getElementById("affLogistics").value;
    const billing = document.getElementById("affBilling").value;
    const plan = el.affPlan.value;

    const pendingMatName = document.getElementById("affMaterialsDesc").value.trim();
    if (pendingMatName) {
      const photos = await readCompressedPhotos(document.getElementById("affMaterialPhotos").files);
      draftMaterials.push({
        category: document.getElementById("affMaterialCat").value,
        format: document.getElementById("affFormat").value,
        name: pendingMatName,
        monthlyCapacity: document.getElementById("affMaterialCap").value.trim() || "Consultar stock",
        photos
      });
      document.getElementById("affMaterialsDesc").value = "";
      document.getElementById("affMaterialCap").value = "";
      document.getElementById("affMaterialPhotos").value = "";
    }

    if (draftMaterials.length === 0) {
      showFeedback("Agregá al menos un material que venda o busque tu empresa.", "error");
      return;
    }

    if (accounts.some((acc) => acc.email === email)) {
      showFeedback("Ese correo ya está registrado. Ingresá desde 'Mi Cuenta' arriba a la derecha.", "error");
      return;
    }

    const baseCoord = ZONE_COORDS[zone] || ZONE_COORDS["CABA"];
    const newId = `prov-${Date.now()}`;
    const matSummary = draftMaterials.map((m) => m.name).join(", ");

    const newProvider = {
      id: newId,
      name,
      type,
      zone,
      city,
      address: city,
      lat: baseCoord.lat + (Math.random() - 0.5) * 0.03,
      lng: baseCoord.lng + (Math.random() - 0.5) * 0.03,
      whatsapp,
      email,
      logistics,
      billing,
      plan,
      status: "pending",
      expiresAt: null,
      verified: false,
      viewsCount: 0,
      whatsappClicks: 0,
      schedule: "Lun a Vie (a coordinar por WhatsApp)",
      minVolume: "Consultar por lote",
      description: `Organización afiliada en ${city}. Comercialización directa de ${matSummary}.`,
      materials: [...draftMaterials]
    };

    providers.unshift(newProvider);
    accounts.push({ email, password: "google-oauth", providerId: newId });

    saveStorage(STORAGE_KEYS.providers, providers);
    saveStorage(STORAGE_KEYS.accounts, accounts);

    draftMaterials = [];
    el.affiliationForm.reset();
    renderDraftMaterials();
    setWizardStep(1);
    syncPlanPills();
    renderProviders();

    showFeedback(
      `¡Solicitud enviada para ${name}! Nuestro equipo revisará tu alta (Plan ${plan}) y te contactará por WhatsApp. Cuando esté activa, podrás ingresar desde 'Mi Cuenta'.`,
      "success"
    );
  }

  function showFeedback(message, type) {
    el.affFeedback.textContent = message;
    el.affFeedback.className = `form-feedback ${type}`;
    el.affFeedback.classList.remove("hidden");
  }

  // --- Portal de Cuenta de Empresa ---
  function updateHeaderSession() {
    if (sessionEmail) {
      const acc = accounts.find((a) => a.email === sessionEmail);
      const prov = acc ? providers.find((p) => p.id === acc.providerId) : null;
      el.portalBtnLabel.textContent = prov ? prov.name.split(" ").slice(0, 2).join(" ") : "Mi Cuenta";
      el.portalStatusDot.classList.add("active");
    } else {
      el.portalBtnLabel.textContent = "Mi Cuenta";
      el.portalStatusDot.classList.remove("active");
    }
  }

  function openPortalModal() {
    renderPortalContent();
    el.portalModal.classList.remove("hidden");
  }

  function renderPortalContent() {
    if (!sessionEmail) {
      el.portalModalBody.innerHTML = `
        <span class="section-kicker">Portal de Afiliados</span>
        <h2 id="portalModalTitle" style="margin:0 0 8px;">Ingresar a Mi Cuenta</h2>
        <p style="margin:0 0 18px;font-size:0.9rem;color:var(--ink-muted);">
          Consultá tus estadísticas de visitas y clics a WhatsApp, y administrá tus publicaciones.
        </p>

        <button type="button" class="btn-google" id="btnPortalGoogleLogin">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
          </svg>
          <span>Continuar con Google</span>
        </button>

        <div class="wizard-divider"><span>o ingresá con tu correo</span></div>

        <form id="portalLoginForm">
          <div class="form-group">
            <label for="loginEmail">Correo electrónico</label>
            <input type="email" id="loginEmail" required placeholder="tu@cooperativa.org.ar" />
          </div>
          <div class="form-group">
            <label for="loginPass">Contraseña</label>
            <input type="password" id="loginPass" required placeholder="••••••" />
          </div>
          <div id="loginError" class="form-feedback error hidden" style="margin-bottom:12px;"></div>
          <button type="submit" class="btn btn-primary btn-block">Ingresar</button>
        </form>

        <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);text-align:center;">
          <p style="margin:0 0 10px;font-size:0.82rem;color:var(--ink-muted);">¿Querés probar cómo ve sus métricas una cooperativa?</p>
          <button type="button" class="btn btn-outline btn-sm" id="btnDemoLogin">
            Probar con Cooperativa EcoSur (Demo)
          </button>
        </div>
      `;

      document.getElementById("btnPortalGoogleLogin").addEventListener("click", () => {
        sessionEmail = "ecosur@basuracero-demo.org.ar";
        saveStorage(STORAGE_KEYS.session, sessionEmail);
        updateHeaderSession();
        renderPortalContent();
      });

      document.getElementById("portalLoginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const pass = document.getElementById("loginPass").value;
        const match = accounts.find((a) => a.email === email && a.password === pass);
        if (!match) {
          const err = document.getElementById("loginError");
          err.textContent = "Correo o contraseña incorrectos.";
          err.classList.remove("hidden");
          return;
        }
        sessionEmail = match.email;
        saveStorage(STORAGE_KEYS.session, sessionEmail);
        updateHeaderSession();
        renderPortalContent();
      });

      document.getElementById("btnDemoLogin").addEventListener("click", () => {
        sessionEmail = "ecosur@basuracero-demo.org.ar";
        saveStorage(STORAGE_KEYS.session, sessionEmail);
        updateHeaderSession();
        renderPortalContent();
      });
      return;
    }

    const acc = accounts.find((a) => a.email === sessionEmail);
    const prov = acc ? providers.find((p) => p.id === acc.providerId) : null;

    if (!prov) {
      sessionEmail = null;
      saveStorage(STORAGE_KEYS.session, null);
      renderPortalContent();
      return;
    }

    const statusLabels = {
      active: `Membresía ${prov.plan} Activa${prov.expiresAt ? ` (vence ${prov.expiresAt})` : ""}`,
      pending: `Pendiente de activación (Plan ${prov.plan})`,
      paused: `Perfil pausado (Plan ${prov.plan})`
    };

    const matListHtml = prov.materials
      .map(
        (m, idx) => `
        <div class="portal-material-item">
          <div>
            <strong>${escapeHtml(m.name)}</strong>
            <div style="font-size:0.8rem;color:var(--ink-muted);">
              ${escapeHtml(m.category)} · ${escapeHtml(m.format)} · ${escapeHtml(m.monthlyCapacity || "Stock a consultar")}
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-remove-mat="${idx}" style="color:#991B1B;">
            Quitar
          </button>
        </div>
      `
      )
      .join("");

    el.portalModalBody.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
        <div>
          <span class="tag tag-green">${escapeHtml(statusLabels[prov.status] || prov.plan)}</span>
          <h2 id="portalModalTitle" style="margin:6px 0 2px;font-size:1.35rem;">${escapeHtml(prov.name)}</h2>
          <span style="font-size:0.83rem;color:var(--ink-muted);">${escapeHtml(prov.city)} · ${escapeHtml(prov.logistics)} · ${escapeHtml(prov.billing)}</span>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btnLogout">Cerrar sesión</button>
      </div>

      <div class="portal-metrics-grid">
        <div class="portal-metric-card">
          <strong>${prov.viewsCount || 0}</strong>
          <span>Vistas a tu ficha</span>
        </div>
        <div class="portal-metric-card">
          <strong>${prov.whatsappClicks || 0}</strong>
          <span>Clics a tu WhatsApp</span>
        </div>
      </div>

      <h3 style="margin:0 0 10px;font-size:1rem;">Tus materiales publicados (${prov.materials.length})</h3>
      <div style="margin-bottom:18px;">${matListHtml || '<p style="font-size:0.86rem;color:var(--ink-muted);">Aún no tenés materiales publicados.</p>'}</div>

      <form id="addMaterialForm" style="padding-top:16px;border-top:1px solid var(--border);">
        <h4 style="margin:0 0 10px;font-size:0.95rem;">Publicar nuevo material</h4>
        <div class="form-row">
          <div class="form-group">
            <label for="newMatCat">Categoría</label>
            <select id="newMatCat">
              <option value="Plásticos">Plásticos</option>
              <option value="Cartón y Papel">Cartón y Papel</option>
              <option value="Vidrio">Vidrio</option>
              <option value="Metales">Metales</option>
              <option value="RAEE">RAEE</option>
              <option value="Textil">Textil</option>
              <option value="Madera">Madera</option>
              <option value="Orgánico">Orgánico</option>
            </select>
          </div>
          <div class="form-group">
            <label for="newMatFormat">Formato</label>
            <select id="newMatFormat">
              <option value="Enfardado">Enfardado</option>
              <option value="Molido">Molido</option>
              <option value="Peletizado">Peletizado</option>
              <option value="A granel">A granel</option>
              <option value="Clasificado">Clasificado</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="newMatName">Nombre del material *</label>
            <input type="text" id="newMatName" required placeholder="Ej. Film stretch recuperado" />
          </div>
          <div class="form-group">
            <label for="newMatCap">Capacidad estimada</label>
            <input type="text" id="newMatCap" placeholder="Ej. 8 tn/mes" />
          </div>
        </div>
        <div class="form-group">
          <label for="newMatPhotos">Fotos del lote (opcional, hasta 3)</label>
          <input type="file" id="newMatPhotos" accept="image/*" multiple />
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Agregar material al buscador</button>
      </form>
    `;

    document.getElementById("btnLogout").addEventListener("click", () => {
      sessionEmail = null;
      saveStorage(STORAGE_KEYS.session, null);
      updateHeaderSession();
      renderPortalContent();
    });

    el.portalModalBody.querySelectorAll("[data-remove-mat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-remove-mat"));
        prov.materials.splice(idx, 1);
        saveStorage(STORAGE_KEYS.providers, providers);
        renderProviders();
        renderPortalContent();
      });
    });

    document.getElementById("addMaterialForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("newMatName").value.trim();
      if (!name) return;
      const photos = await readCompressedPhotos(document.getElementById("newMatPhotos").files);
      prov.materials.push({
        category: document.getElementById("newMatCat").value,
        format: document.getElementById("newMatFormat").value,
        name,
        monthlyCapacity: document.getElementById("newMatCap").value.trim() || "A consultar",
        photos
      });
      saveStorage(STORAGE_KEYS.providers, providers);
      renderProviders();
      renderPortalContent();
    });
  }

  // --- Panel de Administración y Moderación ---
  function openAdminModal() {
    renderAdminContent();
    el.adminModal.classList.remove("hidden");
  }

  function renderAdminContent() {
    if (!adminUnlocked) {
      el.adminModalBody.innerHTML = `
        <span class="section-kicker">Moderación Basura Cero</span>
        <h2 id="adminModalTitle" style="margin:0 0 8px;">Acceso Administrador</h2>
        <p style="margin:0 0 16px;font-size:0.88rem;color:var(--ink-muted);">
          Ingresá la clave de administración para aprobar solicitudes, gestionar membresías y revisar métricas. (Clave demo: <code>basuracero2026</code>)
        </p>
        <form id="adminLoginForm">
          <div class="form-group">
            <label for="adminPinInput">Clave de administrador</label>
            <input type="password" id="adminPinInput" required placeholder="••••••••" />
          </div>
          <div id="adminLoginErr" class="form-feedback error hidden" style="margin-bottom:12px;"></div>
          <button type="submit" class="btn btn-primary btn-block">Ingresar al panel</button>
        </form>
      `;

      document.getElementById("adminLoginForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const pin = document.getElementById("adminPinInput").value;
        if (pin !== window.BASURA_CERO_SEED.adminPin) {
          const err = document.getElementById("adminLoginErr");
          err.textContent = "Clave incorrecta.";
          err.classList.remove("hidden");
          return;
        }
        adminUnlocked = true;
        saveStorage(STORAGE_KEYS.adminUnlocked, true);
        renderAdminContent();
      });
      return;
    }

    const pendingCount = providers.filter((p) => p.status === "pending").length;
    const activeCount = providers.filter((p) => p.status === "active").length;

    const rowsHtml = providers
      .map((p) => {
        const badgeClass = p.status === "active" ? "tag-green" : "tag-neutral";
        const statusText =
          p.status === "active" ? "Activa" : p.status === "pending" ? "Pendiente" : "Pausada";
        const waContact = `https://wa.me/${sanitizePhone(p.whatsapp)}?text=${encodeURIComponent(
          `Hola ${p.name}, te escribimos desde Basura Cero Argentina por tu solicitud de afiliación (Plan ${p.plan}).`
        )}`;

        return `
          <div class="admin-row">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                <div style="font-size:0.8rem;color:var(--ink-muted);">
                  ${escapeHtml(p.city)} · Plan ${escapeHtml(p.plan)} · Vence: ${escapeHtml(p.expiresAt || "Sin definir")}
                </div>
                <div style="font-size:0.78rem;color:var(--ink-soft);">
                  Vistas: ${p.viewsCount || 0} · Clics WhatsApp: ${p.whatsappClicks || 0}
                </div>
              </div>
              <span class="tag ${badgeClass}">${statusText}</span>
            </div>
            <div class="admin-row-actions">
              ${
                p.status !== "active"
                  ? `<button type="button" class="btn btn-primary btn-sm" data-admin-action="approve" data-id="${escapeHtml(p.id)}">Aprobar y Activar</button>`
                  : `<button type="button" class="btn btn-outline btn-sm" data-admin-action="pause" data-id="${escapeHtml(p.id)}">Pausar</button>`
              }
              <button type="button" class="btn btn-outline btn-sm" data-admin-action="renew" data-id="${escapeHtml(p.id)}">
                Renovar (+${PLAN_MONTHS[p.plan] || 1}m)
              </button>
              <a href="${waContact}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
                Enviar cotización WhatsApp
              </a>
            </div>
          </div>
        `;
      })
      .join("");

    el.adminModalBody.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
        <div>
          <span class="section-kicker">Panel de Moderación</span>
          <h2 id="adminModalTitle" style="margin:0;font-size:1.35rem;">Gestión de Membresías</h2>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btnAdminLock">Salir</button>
      </div>

      <div class="portal-metrics-grid">
        <div class="portal-metric-card">
          <strong>${pendingCount}</strong>
          <span>Solicitudes pendientes</span>
        </div>
        <div class="portal-metric-card">
          <strong>${activeCount}</strong>
          <span>Membresías activas</span>
        </div>
      </div>

      <div>${rowsHtml}</div>
    `;

    document.getElementById("btnAdminLock").addEventListener("click", () => {
      adminUnlocked = false;
      saveStorage(STORAGE_KEYS.adminUnlocked, false);
      renderAdminContent();
    });

    el.adminModalBody.querySelectorAll("[data-admin-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.adminAction;
        const id = btn.dataset.id;
        const prov = providers.find((item) => item.id === id);
        if (!prov) return;

        if (action === "approve") {
          prov.status = "active";
          prov.verified = true;
          if (!prov.expiresAt) prov.expiresAt = addMonthsToDate(PLAN_MONTHS[prov.plan] || 1);
        } else if (action === "pause") {
          prov.status = "paused";
        } else if (action === "renew") {
          prov.status = "active";
          prov.expiresAt = addMonthsToDate(PLAN_MONTHS[prov.plan] || 1);
        }

        saveStorage(STORAGE_KEYS.providers, providers);
        renderProviders();
        renderMarquee();
        renderAdminContent();
      });
    });
  }

  // --- Eventos ---
  function initEvents() {
    [
      el.filterQuery,
      el.filterMaterial,
      el.filterZone,
      el.filterFormat,
      el.filterLogistics,
      el.filterType
    ].forEach((input) => {
      input.addEventListener("input", renderProviders);
      input.addEventListener("change", renderProviders);
    });

    document.querySelectorAll(".market-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchMarketTab(btn.dataset.marketTab));
    });

    el.btnResetFilters.addEventListener("click", resetFilters);
    el.btnEmptyReset.addEventListener("click", resetFilters);
    el.btnGeoSort.addEventListener("click", handleGeoSort);

    document.addEventListener("click", (e) => {
      const waBtn = e.target.closest("[data-wa-provider]");
      if (waBtn) trackWhatsAppClick(waBtn.getAttribute("data-wa-provider"));
    });

    el.providersGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view-provider]");
      if (btn) openProviderModal(btn.getAttribute("data-view-provider"));
    });

    if (el.affiliatesMarqueeTrack) {
      el.affiliatesMarqueeTrack.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-view-provider]");
        if (btn) openProviderModal(btn.getAttribute("data-view-provider"));
      });
    }

    el.closeProviderModal.addEventListener("click", () => el.providerModal.classList.add("hidden"));
    el.providerModal.addEventListener("click", (e) => {
      if (e.target === el.providerModal) el.providerModal.classList.add("hidden");
    });

    el.btnOpenPortal.addEventListener("click", openPortalModal);
    el.closePortalModal.addEventListener("click", () => el.portalModal.classList.add("hidden"));
    el.portalModal.addEventListener("click", (e) => {
      if (e.target === el.portalModal) el.portalModal.classList.add("hidden");
    });

    el.btnOpenDemandModal.addEventListener("click", () => {
      const acc = sessionEmail ? accounts.find((a) => a.email === sessionEmail) : null;
      const prov = acc ? providers.find((p) => p.id === acc.providerId) : null;

      if (!prov || prov.status !== "active") {
        el.portalModalBody.innerHTML = `
          <span class="section-kicker">Exclusivo para Afiliados</span>
          <h2 id="portalModalTitle" style="margin:0 0 8px;">Necesitás estar afiliado para publicar</h2>
          <p style="margin:0 0 18px;font-size:0.92rem;color:var(--ink-muted);">
            Tanto para publicar materiales en venta como para publicar búsquedas de compra en <strong>Demanda Industrial</strong>, tu empresa o cooperativa debe contar con una membresía activa en Basura Cero.
          </p>
          <div style="display:grid;gap:10px;">
            <button type="button" class="btn btn-primary btn-block" id="btnDemandGoLogin">Ya tengo cuenta · Ingresar</button>
            <a href="#afiliacion" class="btn btn-outline btn-block" id="btnDemandGoAffiliate">Afiliar mi empresa ahora</a>
          </div>
        `;
        el.portalModal.classList.remove("hidden");
        document.getElementById("btnDemandGoLogin").addEventListener("click", () => renderPortalContent());
        document.getElementById("btnDemandGoAffiliate").addEventListener("click", () => {
          el.portalModal.classList.add("hidden");
        });
        return;
      }

      document.getElementById("demCompany").value = prov.name;
      document.getElementById("demZone").value = prov.zone;
      document.getElementById("demWhatsapp").value = prov.whatsapp;
      el.demandModal.classList.remove("hidden");
    });
    el.closeDemandModal.addEventListener("click", () => el.demandModal.classList.add("hidden"));
    el.demandModal.addEventListener("click", (e) => {
      if (e.target === el.demandModal) el.demandModal.classList.add("hidden");
    });

    el.demandForm.addEventListener("submit", (e) => {
      e.preventDefault();
      demands.unshift({
        id: `dem-${Date.now()}`,
        companyName: document.getElementById("demCompany").value.trim(),
        zone: document.getElementById("demZone").value,
        category: document.getElementById("demCategory").value,
        monthlyVolume: document.getElementById("demVolume").value.trim(),
        materialNeeded: document.getElementById("demMaterial").value.trim(),
        whatsapp: document.getElementById("demWhatsapp").value.trim(),
        notes: document.getElementById("demNotes").value.trim(),
        createdAt: new Date().toISOString().slice(0, 10)
      });
      saveStorage(STORAGE_KEYS.demands, demands);
      el.demandForm.reset();
      el.demandModal.classList.add("hidden");
      renderDemands();
    });

    el.btnOpenAdmin.addEventListener("click", openAdminModal);
    el.closeAdminModal.addEventListener("click", () => el.adminModal.classList.add("hidden"));
    el.adminModal.addEventListener("click", (e) => {
      if (e.target === el.adminModal) el.adminModal.classList.add("hidden");
    });

    el.plansPreview.addEventListener("click", (e) => {
      const pill = e.target.closest(".plan-pill");
      if (!pill) return;
      el.affPlan.value = pill.dataset.plan;
      syncPlanPills();
    });
    el.affPlan.addEventListener("change", syncPlanPills);
    el.affiliationForm.addEventListener("submit", handleAffiliationSubmit);

    if (el.btnMobileMenu && el.mobileNav) {
      el.btnMobileMenu.addEventListener("click", () => {
        const isHidden = el.mobileNav.classList.toggle("hidden");
        el.btnMobileMenu.setAttribute("aria-expanded", String(!isHidden));
      });
      el.mobileNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          el.mobileNav.classList.add("hidden");
          el.btnMobileMenu.setAttribute("aria-expanded", "false");
        });
      });
    }

    document.getElementById("btnStep1Next").addEventListener("click", () => {
      const name = document.getElementById("affName").value.trim();
      const city = document.getElementById("affCity").value.trim();
      const whatsapp = document.getElementById("affWhatsapp").value.trim();
      const email = document.getElementById("affEmail").value.trim().toLowerCase();
      if (!name || !city || !whatsapp || !email || !email.includes("@")) {
        showFeedback("Completá el nombre de la empresa, localidad, WhatsApp y un correo válido.", "error");
        return;
      }
      setWizardStep(2);
      renderDraftMaterials();
    });

    document.getElementById("btnStep2Back").addEventListener("click", () => setWizardStep(1));

    document.getElementById("btnAddDraftMaterial").addEventListener("click", async () => {
      const name = document.getElementById("affMaterialsDesc").value.trim();
      if (!name) {
        showFeedback("Escribí el nombre del material antes de agregarlo a la lista.", "error");
        return;
      }
      const photos = await readCompressedPhotos(document.getElementById("affMaterialPhotos").files);
      draftMaterials.push({
        category: document.getElementById("affMaterialCat").value,
        format: document.getElementById("affFormat").value,
        name,
        monthlyCapacity: document.getElementById("affMaterialCap").value.trim() || "Consultar stock",
        photos
      });
      document.getElementById("affMaterialsDesc").value = "";
      document.getElementById("affMaterialCap").value = "";
      document.getElementById("affMaterialPhotos").value = "";
      el.affFeedback.classList.add("hidden");
      renderDraftMaterials();
    });

    document.getElementById("draftMaterialsList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-draft]");
      if (!btn) return;
      draftMaterials.splice(Number(btn.getAttribute("data-remove-draft")), 1);
      renderDraftMaterials();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        el.providerModal.classList.add("hidden");
        el.portalModal.classList.add("hidden");
        el.demandModal.classList.add("hidden");
        el.adminModal.classList.add("hidden");
      }
    });
  }

  // --- Inicialización ---
  initEvents();
  syncPlanPills();
  updateHeaderSession();
  renderMarquee();
  renderProviders();
  renderDemands();
})();
