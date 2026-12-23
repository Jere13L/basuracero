/**
 * Catálogo inicial de cooperativas, empresas afiliadas y demandas industriales.
 * Se persiste en localStorage (modo demo) y replica la estructura de supabase/schema.sql.
 */
window.BASURA_CERO_SEED = {
  adminPin: "basuracero2026",
  providers: [
    {
      id: "coop-ecosur",
      name: "Cooperativa EcoSur Recuperadores",
      type: "Cooperativa",
      zone: "GBA Sur",
      city: "Avellaneda, Buenos Aires",
      address: "Polo Industrial Avellaneda, Nave 4",
      lat: -34.662,
      lng: -58.364,
      whatsapp: "5491155550101",
      email: "ecosur@basuracero-demo.org.ar",
      logistics: "Con flete propio",
      billing: "Factura A / C + Certificado",
      plan: "Semestral",
      status: "active",
      expiresAt: "2027-06-20",
      verified: true,
      viewsCount: 42,
      whatsappClicks: 14,
      schedule: "Lun a Vie 8:00 a 16:30 hs",
      minVolume: "Desde 500 kg por retiro",
      description:
        "Cooperativa de trabajo con planta de clasificación propia. Entregamos fardos prensados de alta pureza listos para industria.",
      materials: [
        { category: "Plásticos", name: "PET Cristal y Verde", format: "Enfardado", monthlyCapacity: "18 tn/mes", photos: [] },
        { category: "Cartón y Papel", name: "Cartón Corrugado OCC", format: "Enfardado", monthlyCapacity: "25 tn/mes", photos: [] },
        { category: "Plásticos", name: "PEAD Soplado natural/color", format: "Clasificado", monthlyCapacity: "6 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-ribera-norte",
      name: "Cooperativa Ribera Verde",
      type: "Cooperativa",
      zone: "GBA Norte",
      city: "San Fernando, Buenos Aires",
      address: "Ruta 202 y Acceso Norte",
      lat: -34.448,
      lng: -58.562,
      whatsapp: "5491155550102",
      email: "riberaverde@basuracero-demo.org.ar",
      logistics: "Retiro en planta",
      billing: "Factura C",
      plan: "Anual",
      status: "active",
      expiresAt: "2027-11-15",
      verified: true,
      viewsCount: 31,
      whatsappClicks: 9,
      schedule: "Lun a Sáb 7:30 a 15:00 hs",
      minVolume: "Desde 300 kg",
      description:
        "Recuperación urbana en Zona Norte. Especializados en vidrio separado por color y latas de aluminio compactadas.",
      materials: [
        { category: "Vidrio", name: "Vidrio ámbar, verde y cristal", format: "A granel", monthlyCapacity: "22 tn/mes", photos: [] },
        { category: "Metales", name: "Aluminio (latas compactadas)", format: "Enfardado", monthlyCapacity: "4 tn/mes", photos: [] }
      ]
    },
    {
      id: "emp-polimeros-oeste",
      name: "Polímeros Circulares SRL",
      type: "Empresa",
      zone: "GBA Oeste",
      city: "Morón, Buenos Aires",
      address: "Parque Industrial La Cantábrica",
      lat: -34.651,
      lng: -58.622,
      whatsapp: "5491155550103",
      email: "ventas@polimeroscirculares.com.ar",
      logistics: "Con flete propio",
      billing: "Factura A / C + Certificado",
      plan: "Anual",
      status: "active",
      expiresAt: "2027-12-01",
      verified: true,
      viewsCount: 58,
      whatsappClicks: 21,
      schedule: "Lun a Vie 8:00 a 17:00 hs",
      minVolume: "Desde 1.000 kg",
      description:
        "Planta de molienda, lavado en caliente y peletizado de plásticos post-consumo e industriales con trazabilidad.",
      materials: [
        { category: "Plásticos", name: "PP Recuperado (inyectado)", format: "Peletizado", monthlyCapacity: "30 tn/mes", photos: [] },
        { category: "Plásticos", name: "PEBD Film transparente", format: "Molido", monthlyCapacity: "15 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-barracas",
      name: "Cooperativa Nuevo Ciclo CABA",
      type: "Cooperativa",
      zone: "CABA",
      city: "Barracas, CABA",
      address: "Centro Verde Sur, Av. Vélez Sarsfield",
      lat: -34.648,
      lng: -58.385,
      whatsapp: "5491155550104",
      email: "nuevociclo@basuracero-demo.org.ar",
      logistics: "Retiro en planta",
      billing: "Factura C",
      plan: "Trimestral",
      status: "active",
      expiresAt: "2027-03-30",
      verified: true,
      viewsCount: 27,
      whatsappClicks: 8,
      schedule: "Lun a Vie 9:00 a 17:00 hs",
      minVolume: "Desde 200 kg",
      description:
        "Recuperación de papel blanco de oficina, archivo y cartón limpio proveniente de grandes generadores de CABA.",
      materials: [
        { category: "Cartón y Papel", name: "Papel blanco de primera", format: "Enfardado", monthlyCapacity: "14 tn/mes", photos: [] },
        { category: "RAEE", name: "Placas y rezagos electrónicos", format: "Clasificado", monthlyCapacity: "2.5 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-sierras-cba",
      name: "Cooperativa Sierras Limpias",
      type: "Cooperativa",
      zone: "Córdoba",
      city: "Córdoba Capital",
      address: "Av. Circunvalación Sur Km 12",
      lat: -31.462,
      lng: -64.178,
      whatsapp: "5493515550105",
      email: "sierraslimpias@basuracero-demo.org.ar",
      logistics: "Con flete propio",
      billing: "Factura A / C + Certificado",
      plan: "Semestral",
      status: "active",
      expiresAt: "2027-06-10",
      verified: true,
      viewsCount: 19,
      whatsappClicks: 6,
      schedule: "Lun a Vie 8:00 a 16:00 hs",
      minVolume: "Desde 400 kg",
      description:
        "Planta social de separación en Córdoba Capital. Abastecemos a industrias locales de cartón, plástico y madera recuperada.",
      materials: [
        { category: "Madera", name: "Pallets recuperados y madera", format: "Clasificado", monthlyCapacity: "350 u/mes", photos: [] },
        { category: "Plásticos", name: "PET Cristal lavado", format: "Molido", monthlyCapacity: "9 tn/mes", photos: [] }
      ]
    },
    {
      id: "emp-parana-metal",
      name: "Recuperadora del Paraná SA",
      type: "Empresa",
      zone: "Santa Fe",
      city: "Rosario, Santa Fe",
      address: "Zona Industrial Oeste, Rosario",
      lat: -32.952,
      lng: -60.695,
      whatsapp: "5493415550106",
      email: "comercial@recparana.com.ar",
      logistics: "Con flete propio",
      billing: "Factura A / C + Certificado",
      plan: "Anual",
      status: "active",
      expiresAt: "2027-10-20",
      verified: true,
      viewsCount: 36,
      whatsappClicks: 11,
      schedule: "Lun a Vie 7:30 a 16:30 hs",
      minVolume: "Desde 1.500 kg",
      description:
        "Acopio y clasificación de chatarra ferrosa, cobre, bronce y aluminio industrial para fundiciones del cordón industrial.",
      materials: [
        { category: "Metales", name: "Chatarra ferrosa y acero", format: "A granel", monthlyCapacity: "60 tn/mes", photos: [] },
        { category: "Metales", name: "Cobre y aluminio limpio", format: "Clasificado", monthlyCapacity: "8 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-andes-mza",
      name: "Cooperativa Andes Circulares",
      type: "Cooperativa",
      zone: "Mendoza",
      city: "Godoy Cruz, Mendoza",
      address: "Carril Rodríguez Peña 2100",
      lat: -32.927,
      lng: -68.828,
      whatsapp: "5492615550107",
      email: "andes@basuracero-demo.org.ar",
      logistics: "Retiro en planta",
      billing: "Sin facturación",
      plan: "Mensual",
      status: "active",
      expiresAt: "2027-01-23",
      verified: true,
      viewsCount: 15,
      whatsappClicks: 5,
      schedule: "Lun a Vie 8:30 a 16:00 hs",
      minVolume: "Desde 300 kg",
      description:
        "Recuperación vitivinícola y urbana en el Gran Mendoza: vidrio de botellas, cartón de bodega y compost orgánico estabilizado.",
      materials: [
        { category: "Vidrio", name: "Vidrio de botella separado", format: "A granel", monthlyCapacity: "28 tn/mes", photos: [] },
        { category: "Orgánico", name: "Compost maduro tamizado", format: "A granel", monthlyCapacity: "12 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-austral",
      name: "Red Textil Austral",
      type: "Cooperativa",
      zone: "Patagonia",
      city: "Neuquén Capital",
      address: "Parque Industrial Este, Neuquén",
      lat: -38.918,
      lng: -68.046,
      whatsapp: "5492995550108",
      email: "textilaustral@basuracero-demo.org.ar",
      logistics: "Retiro en planta",
      billing: "Factura C",
      plan: "Trimestral",
      status: "active",
      expiresAt: "2027-03-15",
      verified: true,
      viewsCount: 12,
      whatsappClicks: 4,
      schedule: "Lun a Vie 9:00 a 17:00 hs",
      minVolume: "Desde 150 kg",
      description:
        "Clasificación de retazos textiles industriales, algodón y fibra sintética para relleno, trapos industriales e hilandería.",
      materials: [
        { category: "Textil", name: "Retazos de algodón y denim", format: "Enfardado", monthlyCapacity: "5 tn/mes", photos: [] },
        { category: "Plásticos", name: "Bidones PEAD industriales", format: "Clasificado", monthlyCapacity: "4 tn/mes", photos: [] }
      ]
    },
    {
      id: "coop-pendiente-demo",
      name: "Cooperativa Horizonte Verde (Solicitud)",
      type: "Cooperativa",
      zone: "GBA Oeste",
      city: "La Matanza, Buenos Aires",
      address: "La Matanza, Buenos Aires",
      lat: -34.701,
      lng: -58.584,
      whatsapp: "5491155550199",
      email: "horizonte@basuracero-demo.org.ar",
      logistics: "Retiro en planta",
      billing: "Factura C",
      plan: "Semestral",
      status: "pending",
      expiresAt: null,
      verified: false,
      viewsCount: 0,
      whatsappClicks: 0,
      schedule: "Lun a Vie 8:00 a 16:00 hs",
      minVolume: "Desde 400 kg",
      description: "Solicitud pendiente de aprobación administrativa para activar membresía semestral.",
      materials: [
        { category: "Cartón y Papel", name: "Cartón prensado limpio", format: "Enfardado", monthlyCapacity: "10 tn/mes", photos: [] }
      ]
    }
  ],
  demands: [
    {
      id: "dem-1",
      companyName: "Envases del Sur SA",
      category: "Plásticos",
      materialNeeded: "PET Cristal enfardado o molido (sin PVC)",
      monthlyVolume: "25 tn/mes",
      zone: "GBA Sur",
      whatsapp: "5491155550201",
      notes: "Retiramos con camión propio en GBA Sur y CABA. Pago contra entrega.",
      createdAt: "2026-12-20"
    },
    {
      id: "dem-2",
      companyName: "Papelera Litoral SRL",
      category: "Cartón y Papel",
      materialNeeded: "Cartón corrugado OCC y papel blanco",
      monthlyVolume: "40 tn/mes",
      zone: "Santa Fe",
      whatsapp: "5493415550202",
      notes: "Recepción permanente en planta Rosario. Requerimos fardos secos.",
      createdAt: "2026-12-18"
    },
    {
      id: "dem-3",
      companyName: "Fundición Andina",
      category: "Metales",
      materialNeeded: "Aluminio limpio y latas compactadas",
      monthlyVolume: "10 tn/mes",
      zone: "Mendoza",
      whatsapp: "5492615550203",
      notes: "Cotización semanal por tonelada puesta en Godoy Cruz.",
      createdAt: "2026-12-22"
    }
  ],
  demoAccounts: [
    {
      email: "ecosur@basuracero-demo.org.ar",
      password: "basuracero",
      providerId: "coop-ecosur"
    }
  ]
};
