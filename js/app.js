(function () {
  "use strict";

  const STORAGE_KEYS = {
    providers: "bc_providers_v1",
    accounts: "bc_accounts_v1",
    session: "bc_session_v1"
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

  // --- Estado ---
  let providers = loadStorage(STORAGE_KEYS.providers, window.BASURA_CERO_SEED.providers);
  let accounts = loadStorage(STORAGE_KEYS.accounts, window.BASURA_CERO_SEED.demoAccounts);
  let sessionEmail = loadStorage(STORAGE_KEYS.session, null);
  let userLocation = null; // { lat, lng, label }

  // --- Referencias DOM ---
  const el = {
    metricProviders: document.getElementById("metricProviders"),
    filterQuery: document.getElementById("filterQuery"),
    filterMaterial: document.getElementById("filterMaterial"),
    filterZone: document.getElementById("filterZone"),
    filterFormat: document.getElementById("filterFormat"),
    filterType: document.getElementById("filterType"),
    btnResetFilters: document.getElementById("btnResetFilters"),
    btnEmptyReset: document.getElementById("btnEmptyReset"),
    btnGeoSort: document.getElementById("btnGeoSort"),
    geoBtnText: document.getElementById("geoBtnText"),
    geoStatusBadge: document.getElementById("geoStatusBadge"),
    resultsCount: document.getElementById("resultsCount"),
    providersGrid: document.getElementById("providersGrid"),
    emptyState: document.getElementById("emptyState"),

    // Modales
    providerModal: document.getElementById("providerModal"),
    providerModalBody: document.getElementById("providerModalBody"),
    closeProviderModal: document.getElementById("closeProviderModal"),

    portalModal: document.getElementById("portalModal"),
    portalModalBody: document.getElementById("portalModalBody"),
    closePortalModal: document.getElementById("closePortalModal"),
    btnOpenPortal: document.getElementById("btnOpenPortal"),
    portalBtnLabel: document.getElementById("portalBtnLabel"),
    portalStatusDot: document.getElementById("portalStatusDot"),

    // Afiliación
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
      // Ignorar si el almacenamiento está restringido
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

  // --- Filtrado y Renderizado del Buscador ---
  function getFilteredProviders() {
    const q = el.filterQuery.value.trim().toLowerCase();
    const mat = el.filterMaterial.value;
    const zone = el.filterZone.value;
    const format = el.filterFormat.value;
    const type = el.filterType.value;

    let list = providers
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

        if (mat !== "all" && !p.materials.some((m) => m.category === mat)) {
          return false;
        }
        if (format !== "all" && !p.materials.some((m) => m.format === format)) {
          return false;
        }
        if (q) {
          const haystack = [
            p.name,
            p.city,
            p.zone,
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
    const list = getFilteredProviders();
    el.metricProviders.textContent = String(providers.length);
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
                ${p.verified ? `<span class="tag tag-neutral">Afiliado Basura Cero</span>` : ""}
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
                <span>${escapeHtml(p.minVolume || "Consultar volumen")}</span>
                <span>${escapeHtml(p.materials[0]?.monthlyCapacity || "")}</span>
              </div>
              <div class="provider-actions" style="margin-top:12px;">
                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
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

  function resetFilters() {
    el.filterQuery.value = "";
    el.filterMaterial.value = "all";
    el.filterZone.value = "all";
    el.filterFormat.value = "all";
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
      () => {
        applyFallbackLocation("Centro CABA (ubicación aproximada)");
      },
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

    const materialsRows = p.materials
      .map(
        (m) => `
        <div class="portal-material-item">
          <div>
            <strong>${escapeHtml(m.name)}</strong>
            <div style="font-size:0.82rem;color:var(--ink-muted);">
              ${escapeHtml(m.category)} · Formato: ${escapeHtml(m.format)} · Capacidad: ${escapeHtml(m.monthlyCapacity || "A consultar")}
            </div>
          </div>
          <a href="${buildWhatsAppUrl(p, m.name)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
            Consultar
          </a>
        </div>
      `
      )
      .join("");

    el.providerModalBody.innerHTML = `
      <div class="provider-top" style="margin-bottom:8px;">
        <span class="tag tag-green">${escapeHtml(p.type)}</span>
        <span class="tag tag-neutral">Plan ${escapeHtml(p.plan || "Activo")}</span>
      </div>
      <h2 id="modalProviderName" style="margin:0 0 6px;font-size:1.45rem;">${escapeHtml(p.name)}</h2>
      <p style="margin:0 0 14px;font-size:0.9rem;color:var(--ink-muted);">
        ${escapeHtml(p.address || "")} · ${escapeHtml(p.city)} (${escapeHtml(p.zone)})
      </p>
      <p style="margin:0 0 18px;font-size:0.95rem;">${escapeHtml(p.description)}</p>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 14px;background:var(--surface-soft);border-radius:10px;margin-bottom:18px;font-size:0.84rem;">
        <div><strong>Horarios de retiro:</strong><br/>${escapeHtml(p.schedule || "A coordinar")}</div>
        <div><strong>Volumen mínimo:</strong><br/>${escapeHtml(p.minVolume || "A convenir")}</div>
      </div>

      <h3 style="margin:0 0 10px;font-size:1rem;">Materiales disponibles</h3>
      <div style="margin-bottom:18px;">${materialsRows}</div>

      <a href="${buildWhatsAppUrl(p)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-block">
        Coordinar compra directa por WhatsApp
      </a>
    `;

    el.providerModal.classList.remove("hidden");
  }

  // --- Afiliación (Wizard de 3 pasos: Cuenta -> Empresa -> Materiales) ---
  let wizardStep = 1;
  let draftMaterials = [];
  let authProvider = "email"; // "email" | "google"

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
              ${escapeHtml(m.category)} · ${escapeHtml(m.format)} · ${escapeHtml(m.monthlyCapacity)}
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

  function handleAffiliationSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("affName").value.trim();
    const type = document.getElementById("affType").value;
    const zone = document.getElementById("affZone").value;
    const city = document.getElementById("affCity").value.trim();
    const whatsapp = document.getElementById("affWhatsapp").value.trim();
    const email = document.getElementById("affEmail").value.trim().toLowerCase();
    const plan = el.affPlan.value;
    const password = document.getElementById("affPassword").value;

    const pendingMatName = document.getElementById("affMaterialsDesc").value.trim();
    if (pendingMatName) {
      draftMaterials.push({
        category: document.getElementById("affMaterialCat").value,
        format: document.getElementById("affFormat").value,
        name: pendingMatName,
        monthlyCapacity: document.getElementById("affMaterialCap").value.trim() || "Consultar stock"
      });
      document.getElementById("affMaterialsDesc").value = "";
      document.getElementById("affMaterialCap").value = "";
    }

    if (draftMaterials.length === 0) {
      showFeedback("Agregá al menos un material que venda tu empresa o cooperativa.", "error");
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
      authProvider,
      plan,
      verified: true,
      schedule: "Lun a Vie (a coordinar por WhatsApp)",
      minVolume: "Consultar por lote",
      description: `Organización afiliada en ${city}. Comercialización directa de ${matSummary}.`,
      materials: [...draftMaterials]
    };

    providers.unshift(newProvider);
    accounts.push({ email, password: password || "google-oauth", providerId: newId, authProvider });
    sessionEmail = email;

    saveStorage(STORAGE_KEYS.providers, providers);
    saveStorage(STORAGE_KEYS.accounts, accounts);
    saveStorage(STORAGE_KEYS.session, sessionEmail);

    draftMaterials = [];
    authProvider = "email";
    el.affiliationForm.reset();
    renderDraftMaterials();
    setWizardStep(1);
    syncPlanPills();
    updateHeaderSession();
    renderProviders();

    showFeedback(
      `¡Registro completado para ${name}! Tus materiales ya están publicados en el buscador y tu sesión quedó abierta en 'Mi Cuenta' (Plan ${plan}).`,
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
        <h2 id="portalModalTitle" style="margin:0 0 8px;">Ingresar a mi cuenta</h2>
        <p style="margin:0 0 18px;font-size:0.9rem;color:var(--ink-muted);">
          Gestioná tus materiales publicados y consultá el estado de tu membresía en Basura Cero Argentina.
        </p>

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
          <p style="margin:0 0 10px;font-size:0.82rem;color:var(--ink-muted);">¿Querés probar cómo administra su vidriera una cooperativa?</p>
          <button type="button" class="btn btn-outline btn-sm" id="btnDemoLogin">
            Probar con Cooperativa EcoSur (Demo)
          </button>
        </div>
      `;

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
          <span class="tag tag-green">Membresía ${escapeHtml(prov.plan || "Activa")}</span>
          <h2 id="portalModalTitle" style="margin:6px 0 2px;font-size:1.35rem;">${escapeHtml(prov.name)}</h2>
          <span style="font-size:0.83rem;color:var(--ink-muted);">${escapeHtml(prov.city)} · ${escapeHtml(prov.email)}</span>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btnLogout">Cerrar sesión</button>
      </div>

      <div style="padding:12px 14px;background:var(--green-50);border:1px solid var(--green-100);border-radius:10px;font-size:0.84rem;margin-bottom:18px;">
        Tu perfil está visible en el buscador público. Cualquier material que agregues o quites aquí se actualiza al instante.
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

    document.getElementById("addMaterialForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("newMatName").value.trim();
      if (!name) return;
      prov.materials.push({
        category: document.getElementById("newMatCat").value,
        format: document.getElementById("newMatFormat").value,
        name,
        monthlyCapacity: document.getElementById("newMatCap").value.trim() || "A consultar"
      });
      saveStorage(STORAGE_KEYS.providers, providers);
      renderProviders();
      renderPortalContent();
    });
  }

  // --- Eventos ---
  function initEvents() {
    [el.filterQuery, el.filterMaterial, el.filterZone, el.filterFormat, el.filterType].forEach((input) => {
      input.addEventListener("input", renderProviders);
      input.addEventListener("change", renderProviders);
    });

    el.btnResetFilters.addEventListener("click", resetFilters);
    el.btnEmptyReset.addEventListener("click", resetFilters);
    el.btnGeoSort.addEventListener("click", handleGeoSort);

    el.providersGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view-provider]");
      if (btn) openProviderModal(btn.getAttribute("data-view-provider"));
    });

    el.closeProviderModal.addEventListener("click", () => el.providerModal.classList.add("hidden"));
    el.providerModal.addEventListener("click", (e) => {
      if (e.target === el.providerModal) el.providerModal.classList.add("hidden");
    });

    el.btnOpenPortal.addEventListener("click", openPortalModal);
    el.closePortalModal.addEventListener("click", () => el.portalModal.classList.add("hidden"));
    el.portalModal.addEventListener("click", (e) => {
      if (e.target === el.portalModal) el.portalModal.classList.add("hidden");
    });

    el.plansPreview.addEventListener("click", (e) => {
      const pill = e.target.closest(".plan-pill");
      if (!pill) return;
      el.affPlan.value = pill.dataset.plan;
      syncPlanPills();
    });
    el.affPlan.addEventListener("change", syncPlanPills);
    el.affiliationForm.addEventListener("submit", handleAffiliationSubmit);

    // Eventos del wizard de 3 pasos
    document.getElementById("btnGoogleSignup").addEventListener("click", () => {
      authProvider = "google";
      const emailInput = document.getElementById("affEmail");
      if (!emailInput.value.trim()) {
        emailInput.value = `empresa.${Date.now().toString().slice(-4)}@gmail.com`;
      }
      document.getElementById("affPassword").value = "google-oauth";
      setWizardStep(2);
      showFeedback(
        "Modo demo Google: continuá completando los datos de tu empresa. (Luego conectaremos el Client ID real de Google OAuth).",
        "success"
      );
    });

    document.getElementById("btnStep1Next").addEventListener("click", () => {
      const email = document.getElementById("affEmail").value.trim().toLowerCase();
      const pass = document.getElementById("affPassword").value;
      if (!email || !email.includes("@") || pass.length < 6) {
        showFeedback("Ingresá un correo válido y una contraseña de al menos 6 caracteres.", "error");
        return;
      }
      if (accounts.some((acc) => acc.email === email)) {
        showFeedback("Ese correo ya está registrado. Ingresá desde 'Mi Cuenta'.", "error");
        return;
      }
      authProvider = "email";
      setWizardStep(2);
    });

    document.getElementById("btnStep2Back").addEventListener("click", () => setWizardStep(1));

    document.getElementById("btnStep2Next").addEventListener("click", () => {
      const name = document.getElementById("affName").value.trim();
      const city = document.getElementById("affCity").value.trim();
      const whatsapp = document.getElementById("affWhatsapp").value.trim();
      if (!name || !city || !whatsapp) {
        showFeedback("Completá el nombre de la empresa/cooperativa, localidad y WhatsApp.", "error");
        return;
      }
      setWizardStep(3);
      renderDraftMaterials();
    });

    document.getElementById("btnStep3Back").addEventListener("click", () => setWizardStep(2));

    document.getElementById("btnAddDraftMaterial").addEventListener("click", () => {
      const name = document.getElementById("affMaterialsDesc").value.trim();
      if (!name) {
        showFeedback("Escribí el nombre del material antes de agregarlo a la lista.", "error");
        return;
      }
      draftMaterials.push({
        category: document.getElementById("affMaterialCat").value,
        format: document.getElementById("affFormat").value,
        name,
        monthlyCapacity: document.getElementById("affMaterialCap").value.trim() || "Consultar stock"
      });
      document.getElementById("affMaterialsDesc").value = "";
      document.getElementById("affMaterialCap").value = "";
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
      }
    });
  }

  // --- Inicialización ---
  initEvents();
  syncPlanPills();
  updateHeaderSession();
  renderProviders();
})();
