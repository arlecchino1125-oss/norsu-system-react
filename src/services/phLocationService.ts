/**
 * Philippine Location Service (Regions, Provinces, Cities/Municipalities, Barangays & Streets/Sitios)
 *
 * Combines free public location APIs:
 *   1. Philippine Standard Geographic Code (PSGC) API — https://psgc.gitlab.io/api
 *   2. OpenStreetMap Nominatim Geocoding API — https://nominatim.openstreetmap.org
 * with a comprehensive built-in dataset so that student profile completion and edits
 * work instantaneously, offline, and under strict network policies.
 */

export interface PhRegionEntry {
    label: string;
    value: string;
    psgcRegionCode?: string;
}

export interface PhProvinceEntry {
    name: string;
    region: string;
    altRegions?: string[];
    psgcCode?: string;
}

export interface PhCityEntry {
    name: string;
    province: string;
    psgcCode?: string;
    zipCode?: string;
}

const PSGC_BASE_URL = 'https://psgc.gitlab.io/api';
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

export const PH_REGIONS: PhRegionEntry[] = [
    { label: 'Region XVIII (NIR) — Negros Island Region', value: 'Region XVIII (NIR)', psgcRegionCode: '180000000' },
    { label: 'Region VII (Central Visayas)', value: 'Region VII (Central Visayas)', psgcRegionCode: '070000000' },
    { label: 'Region VI (Western Visayas)', value: 'Region VI (Western Visayas)', psgcRegionCode: '060000000' },
    { label: 'National Capital Region (NCR)', value: 'National Capital Region (NCR)', psgcRegionCode: '130000000' },
    { label: 'Cordillera Administrative Region (CAR)', value: 'Cordillera Administrative Region (CAR)', psgcRegionCode: '140000000' },
    { label: 'Region I (Ilocos Region)', value: 'Region I (Ilocos Region)', psgcRegionCode: '010000000' },
    { label: 'Region II (Cagayan Valley)', value: 'Region II (Cagayan Valley)', psgcRegionCode: '020000000' },
    { label: 'Region III (Central Luzon)', value: 'Region III (Central Luzon)', psgcRegionCode: '030000000' },
    { label: 'Region IV-A (CALABARZON)', value: 'Region IV-A (CALABARZON)', psgcRegionCode: '040000000' },
    { label: 'MIMAROPA Region', value: 'MIMAROPA Region', psgcRegionCode: '170000000' },
    { label: 'Region V (Bicol Region)', value: 'Region V (Bicol Region)', psgcRegionCode: '050000000' },
    { label: 'Region VIII (Eastern Visayas)', value: 'Region VIII (Eastern Visayas)', psgcRegionCode: '080000000' },
    { label: 'Region IX (Zamboanga Peninsula)', value: 'Region IX (Zamboanga Peninsula)', psgcRegionCode: '090000000' },
    { label: 'Region X (Northern Mindanao)', value: 'Region X (Northern Mindanao)', psgcRegionCode: '100000000' },
    { label: 'Region XI (Davao Region)', value: 'Region XI (Davao Region)', psgcRegionCode: '110000000' },
    { label: 'Region XII (SOCCSKSARGEN)', value: 'Region XII (SOCCSKSARGEN)', psgcRegionCode: '120000000' },
    { label: 'Region XIII (Caraga)', value: 'Region XIII (Caraga)', psgcRegionCode: '160000000' },
    { label: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', value: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcRegionCode: '150000000' },
    { label: 'Other', value: 'Other' },
];

export const PH_REGION_VALUES: string[] = PH_REGIONS.map((r) => r.value);

export const PH_PROVINCES: PhProvinceEntry[] = [
    // Region XVIII (NIR)
    { name: 'Negros Oriental', region: 'Region XVIII (NIR)', altRegions: ['Region VII (Central Visayas)'], psgcCode: '074600000' },
    { name: 'Negros Occidental', region: 'Region XVIII (NIR)', altRegions: ['Region VI (Western Visayas)'], psgcCode: '064500000' },
    { name: 'Siquijor', region: 'Region XVIII (NIR)', altRegions: ['Region VII (Central Visayas)'], psgcCode: '076100000' },

    // Region VII (Central Visayas)
    { name: 'Cebu', region: 'Region VII (Central Visayas)', psgcCode: '072200000' },
    { name: 'Bohol', region: 'Region VII (Central Visayas)', psgcCode: '071200000' },

    // Region VI (Western Visayas)
    { name: 'Iloilo', region: 'Region VI (Western Visayas)', psgcCode: '063000000' },
    { name: 'Capiz', region: 'Region VI (Western Visayas)', psgcCode: '061900000' },
    { name: 'Aklan', region: 'Region VI (Western Visayas)', psgcCode: '060400000' },
    { name: 'Antique', region: 'Region VI (Western Visayas)', psgcCode: '060600000' },
    { name: 'Guimaras', region: 'Region VI (Western Visayas)', psgcCode: '067900000' },

    // NCR
    { name: 'Metro Manila', region: 'National Capital Region (NCR)', psgcCode: '130000000' },

    // CAR
    { name: 'Abra', region: 'Cordillera Administrative Region (CAR)', psgcCode: '140100000' },
    { name: 'Apayao', region: 'Cordillera Administrative Region (CAR)', psgcCode: '148100000' },
    { name: 'Benguet', region: 'Cordillera Administrative Region (CAR)', psgcCode: '141100000' },
    { name: 'Ifugao', region: 'Cordillera Administrative Region (CAR)', psgcCode: '142700000' },
    { name: 'Kalinga', region: 'Cordillera Administrative Region (CAR)', psgcCode: '143200000' },
    { name: 'Mountain Province', region: 'Cordillera Administrative Region (CAR)', psgcCode: '144400000' },

    // Region I
    { name: 'Ilocos Norte', region: 'Region I (Ilocos Region)', psgcCode: '012800000' },
    { name: 'Ilocos Sur', region: 'Region I (Ilocos Region)', psgcCode: '012900000' },
    { name: 'La Union', region: 'Region I (Ilocos Region)', psgcCode: '013300000' },
    { name: 'Pangasinan', region: 'Region I (Ilocos Region)', psgcCode: '015500000' },

    // Region II
    { name: 'Batanes', region: 'Region II (Cagayan Valley)', psgcCode: '020900000' },
    { name: 'Cagayan', region: 'Region II (Cagayan Valley)', psgcCode: '021500000' },
    { name: 'Isabela', region: 'Region II (Cagayan Valley)', psgcCode: '023100000' },
    { name: 'Nueva Vizcaya', region: 'Region II (Cagayan Valley)', psgcCode: '025000000' },
    { name: 'Quirino', region: 'Region II (Cagayan Valley)', psgcCode: '025700000' },

    // Region III
    { name: 'Aurora', region: 'Region III (Central Luzon)', psgcCode: '037700000' },
    { name: 'Bataan', region: 'Region III (Central Luzon)', psgcCode: '030800000' },
    { name: 'Bulacan', region: 'Region III (Central Luzon)', psgcCode: '031400000' },
    { name: 'Nueva Ecija', region: 'Region III (Central Luzon)', psgcCode: '034900000' },
    { name: 'Pampanga', region: 'Region III (Central Luzon)', psgcCode: '035400000' },
    { name: 'Tarlac', region: 'Region III (Central Luzon)', psgcCode: '036900000' },
    { name: 'Zambales', region: 'Region III (Central Luzon)', psgcCode: '037100000' },

    // Region IV-A
    { name: 'Batangas', region: 'Region IV-A (CALABARZON)', psgcCode: '041000000' },
    { name: 'Cavite', region: 'Region IV-A (CALABARZON)', psgcCode: '042100000' },
    { name: 'Laguna', region: 'Region IV-A (CALABARZON)', psgcCode: '043400000' },
    { name: 'Quezon', region: 'Region IV-A (CALABARZON)', psgcCode: '045600000' },
    { name: 'Rizal', region: 'Region IV-A (CALABARZON)', psgcCode: '045800000' },

    // MIMAROPA
    { name: 'Marinduque', region: 'MIMAROPA Region', psgcCode: '174000000' },
    { name: 'Occidental Mindoro', region: 'MIMAROPA Region', psgcCode: '175100000' },
    { name: 'Oriental Mindoro', region: 'MIMAROPA Region', psgcCode: '175200000' },
    { name: 'Palawan', region: 'MIMAROPA Region', psgcCode: '175300000' },
    { name: 'Romblon', region: 'MIMAROPA Region', psgcCode: '175900000' },

    // Region V
    { name: 'Albay', region: 'Region V (Bicol Region)', psgcCode: '050500000' },
    { name: 'Camarines Norte', region: 'Region V (Bicol Region)', psgcCode: '051600000' },
    { name: 'Camarines Sur', region: 'Region V (Bicol Region)', psgcCode: '051700000' },
    { name: 'Catanduanes', region: 'Region V (Bicol Region)', psgcCode: '052000000' },
    { name: 'Masbate', region: 'Region V (Bicol Region)', psgcCode: '054100000' },
    { name: 'Sorsogon', region: 'Region V (Bicol Region)', psgcCode: '056200000' },

    // Region VIII
    { name: 'Biliran', region: 'Region VIII (Eastern Visayas)', psgcCode: '087800000' },
    { name: 'Eastern Samar', region: 'Region VIII (Eastern Visayas)', psgcCode: '082600000' },
    { name: 'Leyte', region: 'Region VIII (Eastern Visayas)', psgcCode: '083700000' },
    { name: 'Northern Samar', region: 'Region VIII (Eastern Visayas)', psgcCode: '084800000' },
    { name: 'Samar', region: 'Region VIII (Eastern Visayas)', psgcCode: '086000000' },
    { name: 'Southern Leyte', region: 'Region VIII (Eastern Visayas)', psgcCode: '086400000' },

    // Region IX
    { name: 'Zamboanga del Norte', region: 'Region IX (Zamboanga Peninsula)', psgcCode: '097200000' },
    { name: 'Zamboanga del Sur', region: 'Region IX (Zamboanga Peninsula)', psgcCode: '097300000' },
    { name: 'Zamboanga Sibugay', region: 'Region IX (Zamboanga Peninsula)', psgcCode: '098300000' },

    // Region X
    { name: 'Bukidnon', region: 'Region X (Northern Mindanao)', psgcCode: '101300000' },
    { name: 'Camiguin', region: 'Region X (Northern Mindanao)', psgcCode: '101800000' },
    { name: 'Lanao del Norte', region: 'Region X (Northern Mindanao)', psgcCode: '103500000' },
    { name: 'Misamis Occidental', region: 'Region X (Northern Mindanao)', psgcCode: '104200000' },
    { name: 'Misamis Oriental', region: 'Region X (Northern Mindanao)', psgcCode: '104300000' },

    // Region XI
    { name: 'Davao de Oro', region: 'Region XI (Davao Region)', psgcCode: '118200000' },
    { name: 'Davao del Norte', region: 'Region XI (Davao Region)', psgcCode: '112300000' },
    { name: 'Davao del Sur', region: 'Region XI (Davao Region)', psgcCode: '112400000' },
    { name: 'Davao Occidental', region: 'Region XI (Davao Region)', psgcCode: '118600000' },
    { name: 'Davao Oriental', region: 'Region XI (Davao Region)', psgcCode: '112500000' },

    // Region XII
    { name: 'Cotabato', region: 'Region XII (SOCCSKSARGEN)', psgcCode: '124700000' },
    { name: 'Sarangani', region: 'Region XII (SOCCSKSARGEN)', psgcCode: '128000000' },
    { name: 'South Cotabato', region: 'Region XII (SOCCSKSARGEN)', psgcCode: '126300000' },
    { name: 'Sultan Kudarat', region: 'Region XII (SOCCSKSARGEN)', psgcCode: '126500000' },

    // Region XIII
    { name: 'Agusan del Norte', region: 'Region XIII (Caraga)', psgcCode: '160200000' },
    { name: 'Agusan del Sur', region: 'Region XIII (Caraga)', psgcCode: '160300000' },
    { name: 'Dinagat Islands', region: 'Region XIII (Caraga)', psgcCode: '168500000' },
    { name: 'Surigao del Norte', region: 'Region XIII (Caraga)', psgcCode: '166700000' },
    { name: 'Surigao del Sur', region: 'Region XIII (Caraga)', psgcCode: '166800000' },

    // BARMM
    { name: 'Basilan', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '150700000' },
    { name: 'Lanao del Sur', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '153600000' },
    { name: 'Maguindanao del Norte', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '153800000' },
    { name: 'Maguindanao del Sur', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '153800000' },
    { name: 'Sulu', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '156600000' },
    { name: 'Tawi-Tawi', region: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', psgcCode: '157000000' },
];

export const BUILTIN_CITIES_BY_PROVINCE: Record<string, PhCityEntry[]> = {
    'Negros Oriental': [
        { name: 'Guihulngan City', province: 'Negros Oriental', psgcCode: '074611000', zipCode: '6214' },
        { name: 'La Libertad', province: 'Negros Oriental', psgcCode: '074613000', zipCode: '6213' },
        { name: 'Jimalalud', province: 'Negros Oriental', psgcCode: '074612000', zipCode: '6212' },
        { name: 'Tayasan', province: 'Negros Oriental', psgcCode: '074622000', zipCode: '6211' },
        { name: 'Ayungon', province: 'Negros Oriental', psgcCode: '074602000', zipCode: '6210' },
        { name: 'Bindoy', province: 'Negros Oriental', psgcCode: '074607000', zipCode: '6209' },
        { name: 'Manjuyod', province: 'Negros Oriental', psgcCode: '074615000', zipCode: '6208' },
        { name: 'Bais City', province: 'Negros Oriental', psgcCode: '074604000', zipCode: '6206' },
        { name: 'Tanjay City', province: 'Negros Oriental', psgcCode: '074621000', zipCode: '6204' },
        { name: 'Amlan', province: 'Negros Oriental', psgcCode: '074601000', zipCode: '6203' },
        { name: 'San Jose', province: 'Negros Oriental', psgcCode: '074617000', zipCode: '6202' },
        { name: 'Sibulan', province: 'Negros Oriental', psgcCode: '074620000', zipCode: '6201' },
        { name: 'Dumaguete City', province: 'Negros Oriental', psgcCode: '074610000', zipCode: '6200' },
        { name: 'Canlaon City', province: 'Negros Oriental', psgcCode: '074608000', zipCode: '6223' },
        { name: 'Vallehermoso', province: 'Negros Oriental', psgcCode: '074624000', zipCode: '6224' },
        { name: 'Mabinay', province: 'Negros Oriental', psgcCode: '074614000', zipCode: '6207' },
        { name: 'Pamplona', province: 'Negros Oriental', psgcCode: '074616000', zipCode: '6205' },
        { name: 'Valencia', province: 'Negros Oriental', psgcCode: '074623000', zipCode: '6215' },
        { name: 'Bacong', province: 'Negros Oriental', psgcCode: '074603000', zipCode: '6216' },
        { name: 'Dauin', province: 'Negros Oriental', psgcCode: '074609000', zipCode: '6217' },
        { name: 'Zamboanguita', province: 'Negros Oriental', psgcCode: '074625000', zipCode: '6218' },
        { name: 'Siaton', province: 'Negros Oriental', psgcCode: '074619000', zipCode: '6219' },
        { name: 'Santa Catalina', province: 'Negros Oriental', psgcCode: '074618000', zipCode: '6220' },
        { name: 'Bayawan City', province: 'Negros Oriental', psgcCode: '074606000', zipCode: '6221' },
        { name: 'Basay', province: 'Negros Oriental', psgcCode: '074605000', zipCode: '6222' },
    ],
    'Negros Occidental': [
        { name: 'San Carlos City', province: 'Negros Occidental', psgcCode: '064524000', zipCode: '6127' },
        { name: 'Moises Padilla', province: 'Negros Occidental', psgcCode: '064519000', zipCode: '6132' },
        { name: 'La Castellana', province: 'Negros Occidental', psgcCode: '064516000', zipCode: '6131' },
        { name: 'Isabela', province: 'Negros Occidental', psgcCode: '064512000', zipCode: '6128' },
        { name: 'Binalbagan', province: 'Negros Occidental', psgcCode: '064503000', zipCode: '6107' },
        { name: 'Himamaylan City', province: 'Negros Occidental', psgcCode: '064510000', zipCode: '6108' },
        { name: 'Kabankalan City', province: 'Negros Occidental', psgcCode: '064515000', zipCode: '6111' },
        { name: 'Bacolod City', province: 'Negros Occidental', psgcCode: '064501000', zipCode: '6100' },
        { name: 'Bago City', province: 'Negros Occidental', psgcCode: '064502000', zipCode: '6101' },
        { name: 'Cadiz City', province: 'Negros Occidental', psgcCode: '064504000', zipCode: '6121' },
        { name: 'Calatrava', province: 'Negros Occidental', psgcCode: '064505000', zipCode: '6126' },
        { name: 'Candoni', province: 'Negros Occidental', psgcCode: '064506000', zipCode: '6110' },
        { name: 'Cauayan', province: 'Negros Occidental', psgcCode: '064507000', zipCode: '6112' },
        { name: 'Don Salvador Benedicto', province: 'Negros Occidental', psgcCode: '064532000', zipCode: '6133' },
        { name: 'Enrique B. Magalona', province: 'Negros Occidental', psgcCode: '064508000', zipCode: '6118' },
        { name: 'Escalante City', province: 'Negros Occidental', psgcCode: '064509000', zipCode: '6124' },
        { name: 'Hinigaran', province: 'Negros Occidental', psgcCode: '064511000', zipCode: '6106' },
        { name: 'Hinoba-an', province: 'Negros Occidental', psgcCode: '064512000', zipCode: '6114' },
        { name: 'Ilog', province: 'Negros Occidental', psgcCode: '064513000', zipCode: '6109' },
        { name: 'La Carlota City', province: 'Negros Occidental', psgcCode: '064517000', zipCode: '6130' },
        { name: 'Manapla', province: 'Negros Occidental', psgcCode: '064518000', zipCode: '6120' },
        { name: 'Murcia', province: 'Negros Occidental', psgcCode: '064520000', zipCode: '6129' },
        { name: 'Pontevedra', province: 'Negros Occidental', psgcCode: '064521000', zipCode: '6105' },
        { name: 'Pulupandan', province: 'Negros Occidental', psgcCode: '064522000', zipCode: '6102' },
        { name: 'Sagay City', province: 'Negros Occidental', psgcCode: '064523000', zipCode: '6122' },
        { name: 'San Enrique', province: 'Negros Occidental', psgcCode: '064525000', zipCode: '6104' },
        { name: 'Silay City', province: 'Negros Occidental', psgcCode: '064526000', zipCode: '6116' },
        { name: 'Sipalay City', province: 'Negros Occidental', psgcCode: '064527000', zipCode: '6113' },
        { name: 'Talisay City', province: 'Negros Occidental', psgcCode: '064528000', zipCode: '6115' },
        { name: 'Toboso', province: 'Negros Occidental', psgcCode: '064529000', zipCode: '6125' },
        { name: 'Valladolid', province: 'Negros Occidental', psgcCode: '064530000', zipCode: '6103' },
        { name: 'Victorias City', province: 'Negros Occidental', psgcCode: '064531000', zipCode: '6119' },
    ],
    'Siquijor': [
        { name: 'Siquijor', province: 'Siquijor', psgcCode: '076106000', zipCode: '6225' },
        { name: 'Larena', province: 'Siquijor', psgcCode: '076102000', zipCode: '6226' },
        { name: 'Enrique Villanueva', province: 'Siquijor', psgcCode: '076101000', zipCode: '6230' },
        { name: 'Maria', province: 'Siquijor', psgcCode: '076104000', zipCode: '6229' },
        { name: 'Lazi', province: 'Siquijor', psgcCode: '076103000', zipCode: '6228' },
        { name: 'San Juan', province: 'Siquijor', psgcCode: '076105000', zipCode: '6227' },
    ],
    'Cebu': [
        { name: 'Cebu City', province: 'Cebu', psgcCode: '072217000', zipCode: '6000' },
        { name: 'Mandaue City', province: 'Cebu', psgcCode: '072230000', zipCode: '6014' },
        { name: 'Lapu-Lapu City', province: 'Cebu', psgcCode: '072226000', zipCode: '6015' },
        { name: 'Talisay City', province: 'Cebu', psgcCode: '072250000', zipCode: '6045' },
        { name: 'Toledo City', province: 'Cebu', psgcCode: '072251000', zipCode: '6038' },
        { name: 'Danao City', province: 'Cebu', psgcCode: '072223000', zipCode: '6004' },
        { name: 'Bogo City', province: 'Cebu', psgcCode: '072211000', zipCode: '6010' },
        { name: 'Carcar City', province: 'Cebu', psgcCode: '072214000', zipCode: '6019' },
        { name: 'Naga City', province: 'Cebu', psgcCode: '072234000', zipCode: '6037' },
        { name: 'Argao', province: 'Cebu', psgcCode: '072205000', zipCode: '6021' },
        { name: 'Asturias', province: 'Cebu', psgcCode: '072206000', zipCode: '6042' },
        { name: 'Badian', province: 'Cebu', psgcCode: '072207000', zipCode: '6031' },
        { name: 'Balamban', province: 'Cebu', psgcCode: '072208000', zipCode: '6041' },
        { name: 'Bantayan', province: 'Cebu', psgcCode: '072209000', zipCode: '6052' },
        { name: 'Barili', province: 'Cebu', psgcCode: '072210000', zipCode: '6036' },
        { name: 'Consolacion', province: 'Cebu', psgcCode: '072219000', zipCode: '6001' },
        { name: 'Cordova', province: 'Cebu', psgcCode: '072220000', zipCode: '6017' },
        { name: 'Daanbantayan', province: 'Cebu', psgcCode: '072221000', zipCode: '6013' },
        { name: 'Dalaguete', province: 'Cebu', psgcCode: '072222000', zipCode: '6022' },
        { name: 'Dumanjug', province: 'Cebu', psgcCode: '072224000', zipCode: '6035' },
        { name: 'Ginatilan', province: 'Cebu', psgcCode: '072225000', zipCode: '6028' },
        { name: 'Liloan', province: 'Cebu', psgcCode: '072227000', zipCode: '6002' },
        { name: 'Madridejos', province: 'Cebu', psgcCode: '072228000', zipCode: '6053' },
        { name: 'Malabuyoc', province: 'Cebu', psgcCode: '072229000', zipCode: '6029' },
        { name: 'Medellin', province: 'Cebu', psgcCode: '072231000', zipCode: '6012' },
        { name: 'Minglanilla', province: 'Cebu', psgcCode: '072232000', zipCode: '6046' },
        { name: 'Moalboal', province: 'Cebu', psgcCode: '072233000', zipCode: '6032' },
        { name: 'Oslob', province: 'Cebu', psgcCode: '072235000', zipCode: '6025' },
        { name: 'Pinamungajan', province: 'Cebu', psgcCode: '072237000', zipCode: '6039' },
        { name: 'Ronda', province: 'Cebu', psgcCode: '072239000', zipCode: '6034' },
        { name: 'Samboan', province: 'Cebu', psgcCode: '072240000', zipCode: '6027' },
        { name: 'San Fernando', province: 'Cebu', psgcCode: '072241000', zipCode: '6018' },
        { name: 'San Remigio', province: 'Cebu', psgcCode: '072243000', zipCode: '6011' },
        { name: 'Santa Fe', province: 'Cebu', psgcCode: '072244000', zipCode: '6047' },
        { name: 'Santander', province: 'Cebu', psgcCode: '072245000', zipCode: '6026' },
        { name: 'Sibonga', province: 'Cebu', psgcCode: '072246000', zipCode: '6020' },
        { name: 'Sogod', province: 'Cebu', psgcCode: '072247000', zipCode: '6007' },
        { name: 'Tabogon', province: 'Cebu', psgcCode: '072248000', zipCode: '6009' },
        { name: 'Tabuelan', province: 'Cebu', psgcCode: '072249000', zipCode: '6044' },
        { name: 'Tuburan', province: 'Cebu', psgcCode: '072252000', zipCode: '6043' },
    ],
    'Bohol': [
        { name: 'Tagbilaran City', province: 'Bohol', psgcCode: '071242000', zipCode: '6300' },
        { name: 'Panglao', province: 'Bohol', psgcCode: '071233000', zipCode: '6340' },
        { name: 'Dauis', province: 'Bohol', psgcCode: '071219000', zipCode: '6339' },
        { name: 'Tubigon', province: 'Bohol', psgcCode: '071246000', zipCode: '6329' },
        { name: 'Talibon', province: 'Bohol', psgcCode: '071243000', zipCode: '6325' },
        { name: 'Ubay', province: 'Bohol', psgcCode: '071247000', zipCode: '6315' },
        { name: 'Jagna', province: 'Bohol', psgcCode: '071225000', zipCode: '6308' },
        { name: 'Carmen', province: 'Bohol', psgcCode: '071212000', zipCode: '6319' },
        { name: 'Loon', province: 'Bohol', psgcCode: '071230000', zipCode: '6327' },
        { name: 'Inabanga', province: 'Bohol', psgcCode: '071224000', zipCode: '6332' },
    ],
    'Iloilo': [
        { name: 'Iloilo City', province: 'Iloilo', psgcCode: '063022000', zipCode: '5000' },
        { name: 'Passi City', province: 'Iloilo', psgcCode: '063035000', zipCode: '5037' },
        { name: 'Oton', province: 'Iloilo', psgcCode: '063034000', zipCode: '5020' },
        { name: 'Pavia', province: 'Iloilo', psgcCode: '063036000', zipCode: '5001' },
        { name: 'Miagao', province: 'Iloilo', psgcCode: '063031000', zipCode: '5023' },
        { name: 'Pototan', province: 'Iloilo', psgcCode: '063037000', zipCode: '5008' },
        { name: 'Santa Barbara', province: 'Iloilo', psgcCode: '063043000', zipCode: '5002' },
    ],
    'Capiz': [
        { name: 'Roxas City', province: 'Capiz', psgcCode: '061914000', zipCode: '5800' },
        { name: 'Panay', province: 'Capiz', psgcCode: '061910000', zipCode: '5801' },
        { name: 'Pontevedra', province: 'Capiz', psgcCode: '061912000', zipCode: '5802' },
    ],
    'Aklan': [
        { name: 'Kalibo', province: 'Aklan', psgcCode: '060407000', zipCode: '5600' },
        { name: 'Malay', province: 'Aklan', psgcCode: '060412000', zipCode: '5608' },
        { name: 'Ibajay', province: 'Aklan', psgcCode: '060406000', zipCode: '5613' },
    ],
    'Antique': [
        { name: 'San Jose de Buenavista', province: 'Antique', psgcCode: '060613000', zipCode: '5700' },
        { name: 'Sibalom', province: 'Antique', psgcCode: '060616000', zipCode: '5713' },
    ],
    'Guimaras': [
        { name: 'Jordan', province: 'Guimaras', psgcCode: '067902000', zipCode: '5045' },
        { name: 'Buenavista', province: 'Guimaras', psgcCode: '067901000', zipCode: '5044' },
        { name: 'Nueva Valencia', province: 'Guimaras', psgcCode: '067903000', zipCode: '5046' },
    ],
    'Metro Manila': [
        { name: 'City of Manila', province: 'Metro Manila', psgcCode: '133900000', zipCode: '1000' },
        { name: 'Quezon City', province: 'Metro Manila', psgcCode: '137404000', zipCode: '1100' },
        { name: 'Makati City', province: 'Metro Manila', psgcCode: '137602000', zipCode: '1200' },
        { name: 'Taguig City', province: 'Metro Manila', psgcCode: '137607000', zipCode: '1630' },
        { name: 'Pasig City', province: 'Metro Manila', psgcCode: '137403000', zipCode: '1600' },
        { name: 'Parañaque City', province: 'Metro Manila', psgcCode: '137604000', zipCode: '1700' },
        { name: 'Pasay City', province: 'Metro Manila', psgcCode: '137605000', zipCode: '1300' },
        { name: 'Mandaluyong City', province: 'Metro Manila', psgcCode: '137401000', zipCode: '1550' },
        { name: 'Marikina City', province: 'Metro Manila', psgcCode: '137402000', zipCode: '1800' },
        { name: 'Muntinlupa City', province: 'Metro Manila', psgcCode: '137603000', zipCode: '1770' },
        { name: 'Las Piñas City', province: 'Metro Manila', psgcCode: '137601000', zipCode: '1740' },
        { name: 'Caloocan City', province: 'Metro Manila', psgcCode: '137501000', zipCode: '1400' },
        { name: 'Valenzuela City', province: 'Metro Manila', psgcCode: '137504000', zipCode: '1440' },
        { name: 'Malabon City', province: 'Metro Manila', psgcCode: '137502000', zipCode: '1470' },
        { name: 'Navotas City', province: 'Metro Manila', psgcCode: '137503000', zipCode: '1485' },
        { name: 'San Juan City', province: 'Metro Manila', psgcCode: '137405000', zipCode: '1500' },
        { name: 'Pateros', province: 'Metro Manila', psgcCode: '137606000', zipCode: '1620' },
    ],
};

/**
 * Built-in Barangays for NORSU-Guihulngan & surrounding cities/municipalities
 * so students get instant results even offline.
 */
export const BUILTIN_BARANGAYS_BY_CITY: Record<string, string[]> = {
    'Guihulngan City': [
        'Poblacion', 'McKinley', 'Hibaiyo', 'Hilaitan', 'Trinidad',
        'Bakid', 'Balogo', 'Banwague', 'Basak', 'Binobohan',
        'Buenavista', 'Bulado', 'Calamba', 'Calupa-an', 'Guiob',
        'Humayhumay', 'Imelda', 'Kagawasan', 'Linantuyan', 'Luz',
        'Mabunga', 'Magsaysay', 'Malusay', 'Maniak', 'Nagsaha',
        'Padre Zamora', 'Plagatasanon', 'Planas', 'Sandayao', 'Tacpao',
        'Tinayunan Beach', 'Tinayunan Hill', 'Villegas',
    ],
    'La Libertad': [
        'Poblacion North', 'Poblacion South', 'Aniniaw', 'Aya', 'Bagtic',
        'Biga-a', 'Busilak', 'Cangabo', 'Cantupa', 'Eli',
        'Guihob', 'Kansumandig', 'Mambulod', 'Mandapaton', 'Manghulyawon',
        'Manluminsag', 'Mapalasan', 'Maragondong', 'Martilo', 'Nasunggan',
        'Pacuan', 'Pangca', 'Pisong', 'Pitogo', 'San Jose',
        'Solonggon', 'Tala-on', 'Talayong', 'Elecia',
    ],
    'Jimalalud': [
        'North Poblacion', 'South Poblacion', 'Aglahug', 'Agutayon', 'Apanangon',
        'Bae', 'Bala-as', 'Bangcal', 'Banog', 'Buto',
        'Cabang', 'Camandayon', 'Cangharay', 'Canlahao', 'Dayoyo',
        'Eli', 'Lacaon', 'Mahanlud', 'Malabago', 'Mambaid',
        'Mongpong', 'Owacan', 'Pacuan', 'Panglaya-an', 'Polopantao',
        'Sampiniton', 'Talamban', 'Tamao',
    ],
    'Tayasan': [
        'Poblacion', 'Bacong', 'Bago', 'Banga', 'Cabulotan',
        'Cambaye', 'Dalaupon', 'Guincalaban', 'Ilaya-Tayasan', 'Jilabangan',
        'Lag-it', 'Linao', 'Lutay', 'Maglihe', 'Matauta',
        'Magtuhao', 'Matuog', 'Numnum', 'Palaslan', 'Pinocawan',
        'Pindahan', 'Pinداhan', 'Ramayan', 'Saying', 'Suquib',
        'Tamao', 'Tambulan', 'Tanlad',
    ],
    'Ayungon': [
        'Poblacion', 'Amdus', 'Anibong', 'Atabay', 'Awa-an',
        'Ban-ban', 'Calagcalag', 'Candana-ay', 'Carol-an', 'Gomentoc',
        'Inaban', 'Inacban', 'Jandalamanon', 'Kilaban', 'Lamigan',
        'Maaslum', 'Mabato', 'Manogtong', 'Nabhang', 'Tambo',
        'Tampocon I', 'Tampocon II', 'Tiguib', 'Tomenjao',
    ],
    'Bindoy': [
        'Poblacion (Payabon)', 'Atotes', 'Batangan', 'Bulod', 'Cabcaban',
        'Cabugan', 'Camudlas', 'Canluto', 'Danao', 'Danawan',
        'Domolog', 'Malaga', 'Manseje', 'Matobato', 'Nagcasunog',
        'Nalundan', 'Pangalaycayan', 'Peñahan', 'Salong', 'Tagaytay',
        'Tinaogan', 'Tubod',
    ],
    'Manjuyod': [
        'Poblacion', 'Alikan', 'Balaas', 'Bantolinao', 'Bolisong',
        'Butong', 'Campuyo', 'Candabong', 'Concepcion', 'Dungo-an',
        'Kauswagan', 'Libjo', 'Lamogong', 'Maaslum', 'Mandalupang',
        'Panciao', 'Sac-sac', 'Salvacion', 'San Isidro', 'San Jose',
        'Santa Monica', 'Suba', 'Sundo-an', 'Tanglad', 'Tubod',
        'Tupas',
    ],
    'Canlaon City': [
        'Mabigo (Poblacion)', 'Panubigan', 'Masulog', 'Malaiba', 'Linothangan',
        'Lumapao', 'Pula', 'Budlasan', 'Bayog', 'Aquino',
        'Binalbagan', 'Ninoy Aquino',
    ],
    'Vallehermoso': [
        'Poblacion', 'Bagawines', 'Bairan', 'Cabulihan', 'Don Espiridion Villegas',
        'Guba', 'Macapso', 'Malangsa', 'Molobolo', 'Maglahos',
        'Pinocawan', 'Tabon', 'Tagbino', 'Tubod', 'Ulay',
    ],
    'Mabinay': [
        'Poblacion', 'Abis', 'Arebasore', 'Baganihan', 'Banban',
        'ibagang', 'Bato', 'Bugnay', 'Bulibulihan', 'Bulwang',
        'Campanun-an', 'Canggohob', 'Cansalig', 'Dagbasan', 'Dahile',
        'Himocdongon', 'Inapoy', 'Lamdas', 'Lumbangan', 'Luyang',
        'Manlingay', 'Mayaposi', 'Napasu-an', 'New Namangka', 'Old Namangka',
        'Pandanon', ' Paniabonan', 'Pantao', 'Samac', 'Tadlong',
        'Tara', 'Tubod',
    ],
    'Bais City': [
        'Barangay I (Poblacion)', 'Barangay II (Poblacion)', 'Cabanlutan', 'Calasga-an',
        'Cambagahan', 'Cambaguio', 'Cambanjao', 'Cambuilao', 'Canlargo',
        'Capiñahan', 'Consolacion', 'Dansulan', 'Hangyad', 'La Paz',
        'Lo-oc', 'Lonoy', 'Mabuhay', 'Manlipac', 'Mansangaban',
        'Okiot', 'Olympia', 'Panala-an', 'Panam-angan', 'Rosario',
        'Sab-ahan', 'San Isidro', 'Tagpo', 'Talungon', 'Tamisu',
        'Tamogong', 'Tangculogan', 'Valencia',
    ],
    'Tanjay City': [
        'Poblacion I', 'Poblacion II', 'Poblacion III', 'Poblacion IV', 'Poblacion V',
        'Poblacion VI', 'Poblacion VII', 'Poblacion VIII', 'Poblacion IX',
        'Azagra', 'Bahi-an', 'Luca', 'Manipis', 'Novallas',
        'Obogon', 'Pal-ew', 'Polo', 'San Isidro', 'San Jose',
        'San Miguel', 'Santa Cruz Nuevo', 'Santa Cruz Viejo', 'Santo Niño', 'Tugas',
    ],
    'Dumaguete City': [
        'Bagacay', 'Bajumpandan', 'Balugo', 'Banilad', 'Bantayan',
        'Batinguel', 'Buñao', 'Cadawinonan', 'Calindagan', 'Camanjac',
        'Candau-ay', 'Cantil-e', 'Daro', 'Junob', 'Looc',
        'Mangnao-Canal', 'Motong', 'Piapi', 'Poblacion 1', 'Poblacion 2',
        'Poblacion 3', 'Poblacion 4', 'Poblacion 5', 'Poblacion 6', 'Poblacion 7',
        'Poblacion 8', 'Pulantubig', 'Tabuctubig', 'Taclobo', 'Talay',
    ],
    'San Carlos City': [
        'Barangay I (Poblacion)', 'Barangay II (Poblacion)', 'Barangay III (Poblacion)',
        'Barangay IV (Poblacion)', 'Barangay V (Poblacion)', 'Barangay VI (Poblacion)',
        'Bagonbon', 'Buluangan', 'Codcod', 'Ermita', 'Guadalupe',
        'Nataban', 'Palampas', 'Prosperidad', 'Punao', 'Quezon',
        'Rizal', 'San Juan',
    ],
    'Moises Padilla': [
        'Barangay 1 (Poblacion)', 'Barangay 2 (Poblacion)', 'Barangay 3 (Poblacion)',
        'Barangay 4 (Poblacion)', 'Barangay 5 (Poblacion)', 'Barangay 6 (Poblacion)',
        'Barangay 7 (Poblacion)', 'Crossing Magallon', 'Guinpana-an', 'Inolingan',
        'Macagahay', 'Magallon Cadre', 'Montilla', 'Odiong', 'Quintin Remo',
    ],
};

const COMMON_STREET_SITIO_PREFIXES = [
    'Purok 1',
    'Purok 2',
    'Purok 3',
    'Purok 4',
    'Purok 5',
    'Purok 6',
    'Purok 7',
    'Sitio Proper',
    'Sitio Centro',
    'National Highway',
];

const cityCacheByProvince = new Map<string, PhCityEntry[]>();
const barangayCacheByCity = new Map<string, string[]>();
const nominatimCache = new Map<string, string[]>();

export function normalizeCityDisplayName(rawName: string): string {
    const trimmed = String(rawName || '').trim();
    if (!trimmed) return '';
    // Convert PSGC "City of Guihulngan" -> "Guihulngan City" (except "City of Manila")
    if (/^City of /i.test(trimmed) && !/^City of Manila$/i.test(trimmed)) {
        return `${trimmed.replace(/^City of /i, '').trim()} City`;
    }
    return trimmed;
}

function normalizeCityLookupKey(name: string): string {
    return normalizeCityDisplayName(name)
        .toLowerCase()
        .replace(/\bcity\b/g, '')
        .replace(/[^a-z0-9]/g, '');
}

/**
 * Returns ordered Province options, prioritizing provinces in the selected region first.
 */
export function getProvinceOptionsForRegion(region?: string): string[] {
    const normalizedRegion = String(region || '').trim();
    if (!normalizedRegion || normalizedRegion === 'Other') {
        return PH_PROVINCES.map((p) => p.name);
    }

    const matching: string[] = [];
    const others: string[] = [];
    for (const p of PH_PROVINCES) {
        if (
            p.region === normalizedRegion ||
            (p.altRegions && p.altRegions.includes(normalizedRegion))
        ) {
            matching.push(p.name);
        } else {
            others.push(p.name);
        }
    }
    return [...matching, ...others];
}

export function inferRegionFromProvince(province?: string): string | null {
    const target = String(province || '').trim().toLowerCase();
    if (!target) return null;
    const match = PH_PROVINCES.find((p) => p.name.toLowerCase() === target);
    return match ? match.region : null;
}

export function inferProvinceAndRegionFromCity(city?: string): { province?: string; region?: string; zipCode?: string } {
    const key = normalizeCityLookupKey(city || '');
    if (!key) return {};

    for (const [province, cities] of Object.entries(BUILTIN_CITIES_BY_PROVINCE)) {
        const found = cities.find((c) => normalizeCityLookupKey(c.name) === key);
        if (found) {
            return {
                province,
                region: inferRegionFromProvince(province) || undefined,
                zipCode: found.zipCode,
            };
        }
    }

    for (const [province, cities] of cityCacheByProvince.entries()) {
        const found = cities.find((c) => normalizeCityLookupKey(c.name) === key);
        if (found) {
            return {
                province,
                region: inferRegionFromProvince(province) || undefined,
                zipCode: found.zipCode,
            };
        }
    }

    return {};
}

/**
 * Returns immediate built-in Cities/Municipalities for a province (or all built-in cities if no province is selected).
 */
export function getImmediateCitiesForProvince(province?: string, region?: string): string[] {
    const normalizedProvince = String(province || '').trim();
    if (normalizedProvince) {
        const cached = cityCacheByProvince.get(normalizedProvince);
        if (cached && cached.length > 0) {
            return cached.map((c) => c.name);
        }
        const builtin = BUILTIN_CITIES_BY_PROVINCE[normalizedProvince];
        if (builtin && builtin.length > 0) {
            return builtin.map((c) => c.name);
        }
    }

    // If no province selected yet, prioritize cities in the selected region first
    const orderedProvinces = getProvinceOptionsForRegion(region);
    const seen = new Set<string>();
    const result: string[] = [];

    for (const prov of orderedProvinces) {
        const list = cityCacheByProvince.get(prov) || BUILTIN_CITIES_BY_PROVINCE[prov] || [];
        for (const item of list) {
            if (!seen.has(item.name)) {
                seen.add(item.name);
                result.push(item.name);
            }
        }
    }
    return result;
}

/**
 * Fetches live Cities/Municipalities for a given province from the free PSGC API,
 * merging with built-in city data (including zip codes).
 */
export async function fetchCitiesForProvince(province?: string): Promise<string[]> {
    const normalizedProvince = String(province || '').trim();
    if (!normalizedProvince) {
        return getImmediateCitiesForProvince();
    }

    const existingCached = cityCacheByProvince.get(normalizedProvince);
    if (existingCached && existingCached.length > 0) {
        return existingCached.map((c) => c.name);
    }

    const provinceMeta = PH_PROVINCES.find(
        (p) => p.name.toLowerCase() === normalizedProvince.toLowerCase()
    );
    const builtinList = BUILTIN_CITIES_BY_PROVINCE[normalizedProvince] || [];

    if (!provinceMeta?.psgcCode || typeof fetch !== 'function') {
        return builtinList.map((c) => c.name);
    }

    try {
        const endpoint =
            provinceMeta.name === 'Metro Manila'
                ? `${PSGC_BASE_URL}/regions/130000000/cities-municipalities/`
                : `${PSGC_BASE_URL}/provinces/${provinceMeta.psgcCode}/cities-municipalities/`;

        const response = await fetch(endpoint);
        if (!response.ok) {
            return builtinList.map((c) => c.name);
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
            return builtinList.map((c) => c.name);
        }

        const mergedMap = new Map<string, PhCityEntry>();
        for (const item of builtinList) {
            mergedMap.set(normalizeCityLookupKey(item.name), item);
        }

        for (const raw of data) {
            const displayName = normalizeCityDisplayName(raw?.name || '');
            if (!displayName) continue;
            const key = normalizeCityLookupKey(displayName);
            const existing = mergedMap.get(key);
            mergedMap.set(key, {
                name: existing?.name || displayName,
                province: normalizedProvince,
                psgcCode: String(raw?.code || existing?.psgcCode || ''),
                zipCode: existing?.zipCode,
            });
        }

        const merged = Array.from(mergedMap.values());
        cityCacheByProvince.set(normalizedProvince, merged);
        return merged.map((c) => c.name);
    } catch {
        return builtinList.map((c) => c.name);
    }
}

function findCityEntry(city?: string, province?: string): PhCityEntry | undefined {
    const key = normalizeCityLookupKey(city || '');
    if (!key) return undefined;

    if (province) {
        const list = cityCacheByProvince.get(province) || BUILTIN_CITIES_BY_PROVINCE[province] || [];
        const match = list.find((c) => normalizeCityLookupKey(c.name) === key);
        if (match) return match;
    }

    for (const list of Object.values(BUILTIN_CITIES_BY_PROVINCE)) {
        const match = list.find((c) => normalizeCityLookupKey(c.name) === key);
        if (match) return match;
    }
    for (const list of cityCacheByProvince.values()) {
        const match = list.find((c) => normalizeCityLookupKey(c.name) === key);
        if (match) return match;
    }
    return undefined;
}

export function getImmediateBarangaysForCity(city?: string): string[] {
    const rawCity = String(city || '').trim();
    if (!rawCity) {
        return BUILTIN_BARANGAYS_BY_CITY['Guihulngan City'] || [];
    }

    const targetKey = normalizeCityLookupKey(rawCity);
    for (const [cityName, brgys] of barangayCacheByCity.entries()) {
        if (normalizeCityLookupKey(cityName) === targetKey) {
            return brgys;
        }
    }
    for (const [cityName, brgys] of Object.entries(BUILTIN_BARANGAYS_BY_CITY)) {
        if (normalizeCityLookupKey(cityName) === targetKey) {
            return brgys;
        }
    }
    return [];
}

/**
 * Fetches official barangays for a Town/City/Municipality from the free PSGC API
 * with instant fallback to built-in barangay lists.
 */
export async function fetchBarangaysForCity(city?: string, province?: string): Promise<string[]> {
    const immediate = getImmediateBarangaysForCity(city);
    const cityEntry = findCityEntry(city, province);

    if (!cityEntry?.psgcCode || typeof fetch !== 'function') {
        return immediate;
    }

    const cacheKey = cityEntry.name;
    const cached = barangayCacheByCity.get(cacheKey);
    if (cached && cached.length > 0) {
        return cached;
    }

    try {
        const response = await fetch(`${PSGC_BASE_URL}/cities-municipalities/${cityEntry.psgcCode}/barangays/`);
        if (!response.ok) return immediate;
        const data = await response.json();
        if (!Array.isArray(data)) return immediate;

        const seen = new Set<string>();
        const result: string[] = [];
        for (const b of [...immediate, ...data.map((item: any) => String(item?.name || '').trim())]) {
            if (!b) continue;
            const lower = b.toLowerCase();
            if (!seen.has(lower)) {
                seen.add(lower);
                result.push(b);
            }
        }
        if (result.length > 0) {
            barangayCacheByCity.set(cacheKey, result);
        }
        return result;
    } catch {
        return immediate;
    }
}

/**
 * Queries OpenStreetMap Nominatim free geocoding API for streets, sitios, and barangays
 * matching the user's search term within the selected city/province.
 */
export async function searchStreetsAndBarangaysOnline(
    searchQuery: string,
    city?: string,
    province?: string
): Promise<string[]> {
    const trimmed = String(searchQuery || '').trim();
    if (trimmed.length < 3 || typeof fetch !== 'function') {
        return [];
    }

    const scopeParts = [trimmed, city, province, 'Philippines'].filter(Boolean);
    const fullQuery = scopeParts.join(', ');
    const cached = nominatimCache.get(fullQuery.toLowerCase());
    if (cached) return cached;

    try {
        const params = new URLSearchParams({
            q: fullQuery,
            format: 'jsonv2',
            addressdetails: '1',
            countrycodes: 'ph',
            limit: '8',
        });
        const response = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });
        if (!response.ok) return [];
        const data = await response.json();
        if (!Array.isArray(data)) return [];

        const suggestions: string[] = [];
        const seen = new Set<string>();

        for (const item of data) {
            const addr = item?.address || {};
            const road = addr.road || addr.pedestrian || addr.residential || addr.hamlet || addr.neighbourhood || '';
            const suburb = addr.suburb || addr.village || addr.quarter || '';
            const name = item?.name || '';

            let formatted = '';
            if (road && suburb) {
                formatted = `${road}, Brgy. ${suburb.replace(/^Brgy\.?\s*/i, '')}`;
            } else if (name && suburb && name.toLowerCase() !== suburb.toLowerCase()) {
                formatted = `${name}, Brgy. ${suburb.replace(/^Brgy\.?\s*/i, '')}`;
            } else if (suburb) {
                formatted = `Brgy. ${suburb.replace(/^Brgy\.?\s*/i, '')}`;
            } else if (road) {
                formatted = road;
            } else if (name) {
                formatted = name;
            }

            const cleaned = formatted.trim();
            if (cleaned && !seen.has(cleaned.toLowerCase())) {
                seen.add(cleaned.toLowerCase());
                suggestions.push(cleaned);
            }
        }

        nominatimCache.set(fullQuery.toLowerCase(), suggestions);
        return suggestions;
    } catch {
        return [];
    }
}

/**
 * Builds rich searchable choices for "Permanent Address - Street/Sitio & Barangay"
 * combining:
 *   - Dynamic "<Typed Street/Sitio>, Brgy. <Barangay>" options when typing in the search bar
 *   - Official Barangays ("Brgy. <Name>") for the selected Town/City/Municipality
 *   - Common Street / Sitio / Purok + Barangay combinations ("Purok 1, Brgy. <Name>", "Sitio Proper, Brgy. <Name>", etc.)
 *   - Live OpenStreetMap Nominatim results
 */
export function buildStreetBarangayOptions(
    barangays: string[],
    searchTerm: string = '',
    onlineSuggestions: string[] = [],
    currentValue: string = ''
): string[] {
    const activeBarangays =
        barangays.length > 0
            ? barangays
            : BUILTIN_BARANGAYS_BY_CITY['Guihulngan City'] || ['Poblacion'];

    const seen = new Set<string>();
    const result: string[] = [];

    const pushUnique = (val: string) => {
        const cleaned = String(val || '').trim();
        if (!cleaned) return;
        const key = cleaned.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            result.push(cleaned);
        }
    };

    if (currentValue) {
        pushUnique(currentValue);
    }

    const trimmedSearch = String(searchTerm || '').trim();
    if (trimmedSearch) {
        // If user typed a street/sitio/purok prefix (e.g. "Purok 2" or "Sitio Proper" or "Rizal St"),
        // offer combining their typed prefix with each barangay in the selected city
        const cleanPrefix = trimmedSearch.replace(/,\s*$/, '').trim();
        const alreadyHasBrgy = /\b(brgy|barangay)\b/i.test(cleanPrefix);
        if (cleanPrefix.length >= 2 && !alreadyHasBrgy) {
            for (const brgy of activeBarangays.slice(0, 15)) {
                if (!brgy.toLowerCase().includes(cleanPrefix.toLowerCase())) {
                    pushUnique(`${cleanPrefix}, Brgy. ${brgy}`);
                }
            }
        }
    }

    for (const suggestion of onlineSuggestions) {
        pushUnique(suggestion);
    }

    // Direct barangay choices
    for (const brgy of activeBarangays) {
        const formattedBrgy = /^barangay\b|^brgy\b/i.test(brgy) ? brgy : `Brgy. ${brgy}`;
        pushUnique(formattedBrgy);
    }

    // Common Purok / Sitio / Street + Barangay combinations
    for (const brgy of activeBarangays) {
        const formattedBrgy = /^barangay\b|^brgy\b/i.test(brgy) ? brgy : `Brgy. ${brgy}`;
        for (const prefix of COMMON_STREET_SITIO_PREFIXES) {
            pushUnique(`${prefix}, ${formattedBrgy}`);
        }
    }

    return result;
}

