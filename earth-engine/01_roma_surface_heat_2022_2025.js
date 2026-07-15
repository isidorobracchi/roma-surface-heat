// ============================================================
// ROMA SURFACE HEAT
// Summer median 2022-2025
// Landsat 8 and Landsat 9 Collection 2 Level 2
// ============================================================


// ------------------------------------------------------------
// 1. AREA DI STUDIO
// Confine amministrativo ufficiale di Roma Capitale
// ------------------------------------------------------------

var romaConfine = ee.FeatureCollection(
  'projects/gen-lang-client-0826804576/assets/roma_capitale'
);

var romaArea = romaConfine.geometry();

Map.centerObject(romaConfine, 10);

Map.addLayer(
  romaConfine,
  {
    color: 'red'
  },
  'Confine Roma Capitale',
  false
);

print(
  'Confine Roma Capitale:',
  romaConfine
);


// ------------------------------------------------------------
// 2. INTERVALLO TEMPORALE
// Estati 2022, 2023, 2024 e 2025
// Vengono mantenuti soltanto giugno, luglio e agosto
// ------------------------------------------------------------

var startDate = '2022-06-01';
var endDate = '2025-09-01';


// ------------------------------------------------------------
// 3. PARAMETRI GENERALI
// ------------------------------------------------------------

// Numero minimo di osservazioni valide richieste per ciascun pixel
var minimumObservations = 10;


// ------------------------------------------------------------
// 4. FUNZIONE DI PREPARAZIONE LANDSAT
// Collection 2 Level 2
// ------------------------------------------------------------

function prepareLandsat(image) {

  // QA_PIXEL:
  // bit 0 = fill
  // bit 1 = dilated cloud
  // bit 2 = cirrus
  // bit 3 = cloud
  // bit 4 = cloud shadow
  // bit 5 = snow

  var qaPixel = image.select('QA_PIXEL');

  var clearMask = qaPixel
    .bitwiseAnd(1 << 0)
    .eq(0)
    .and(
      qaPixel
        .bitwiseAnd(1 << 1)
        .eq(0)
    )
    .and(
      qaPixel
        .bitwiseAnd(1 << 2)
        .eq(0)
    )
    .and(
      qaPixel
        .bitwiseAnd(1 << 3)
        .eq(0)
    )
    .and(
      qaPixel
        .bitwiseAnd(1 << 4)
        .eq(0)
    )
    .and(
      qaPixel
        .bitwiseAnd(1 << 5)
        .eq(0)
    );

  // Rimozione dei pixel radiometricamente saturi
  var saturationMask = image
    .select('QA_RADSAT')
    .eq(0);

  // Applicazione dei fattori di scala alle bande ottiche
  var optical = image
    .select([
      'SR_B2',
      'SR_B3',
      'SR_B4',
      'SR_B5',
      'SR_B6',
      'SR_B7'
    ])
    .multiply(0.0000275)
    .add(-0.2)
    .rename([
      'blue',
      'green',
      'red',
      'nir',
      'swir1',
      'swir2'
    ]);

  // Temperatura superficiale:
  // ST_B10 × 0.00341802 + 149 = Kelvin
  // Kelvin − 273.15 = Celsius

  var lst = image
    .select('ST_B10')
    .multiply(0.00341802)
    .add(149.0)
    .subtract(273.15)
    .rename('lst');

  // NDVI: vegetazione
  var ndvi = optical
    .normalizedDifference([
      'nir',
      'red'
    ])
    .rename('ndvi');

  // NDBI: superfici costruite
  var ndbi = optical
    .normalizedDifference([
      'swir1',
      'nir'
    ])
    .rename('ndbi');

  // NDWI: acqua e superfici umide
  var ndwi = optical
    .normalizedDifference([
      'green',
      'nir'
    ])
    .rename('ndwi');

  // Banda costante utilizzata per contare
  // le osservazioni valide per ciascun pixel
  var validObservation = ee.Image
    .constant(1)
    .rename('valid_obs')
    .toByte();

  return optical
    .addBands(lst)
    .addBands(ndvi)
    .addBands(ndbi)
    .addBands(ndwi)
    .addBands(validObservation)
    .updateMask(clearMask)
    .updateMask(saturationMask)
    .copyProperties(
      image,
      [
        'system:time_start',
        'SPACECRAFT_ID',
        'CLOUD_COVER'
      ]
    );
}


// ------------------------------------------------------------
// 5. COLLEZIONE LANDSAT 8
// ------------------------------------------------------------

var landsat8 = ee.ImageCollection(
  'LANDSAT/LC08/C02/T1_L2'
)
  .filterBounds(romaArea)
  .filterDate(
    startDate,
    endDate
  )
  .filter(
    ee.Filter.calendarRange(
      6,
      8,
      'month'
    )
  )
  .filter(
    ee.Filter.lt(
      'CLOUD_COVER',
      60
    )
  )
  .map(prepareLandsat);


// ------------------------------------------------------------
// 6. COLLEZIONE LANDSAT 9
// ------------------------------------------------------------

var landsat9 = ee.ImageCollection(
  'LANDSAT/LC09/C02/T1_L2'
)
  .filterBounds(romaArea)
  .filterDate(
    startDate,
    endDate
  )
  .filter(
    ee.Filter.calendarRange(
      6,
      8,
      'month'
    )
  )
  .filter(
    ee.Filter.lt(
      'CLOUD_COVER',
      60
    )
  )
  .map(prepareLandsat);


// ------------------------------------------------------------
// 7. UNIONE DELLE COLLEZIONI
// ------------------------------------------------------------

var landsatSummer = landsat8
  .merge(landsat9)
  .sort('system:time_start');

print(
  'Numero di scene Landsat 8:',
  landsat8.size()
);

print(
  'Numero di scene Landsat 9:',
  landsat9.size()
);

print(
  'Numero totale di scene estive:',
  landsatSummer.size()
);

print(
  'Prima immagine preparata:',
  landsatSummer.first()
);


// ------------------------------------------------------------
// 8. COMPOSITO MEDIANO
// ------------------------------------------------------------

var medianComposite = landsatSummer
  .select([
    'lst',
    'ndvi',
    'ndbi',
    'ndwi'
  ])
  .median()
  .clip(romaArea);


// ------------------------------------------------------------
// 9. CONTEGGIO DELLE OSSERVAZIONI VALIDE
// ------------------------------------------------------------

var validObservationCount = landsatSummer
  .select('valid_obs')
  .count()
  .rename('valid_count')
  .clip(romaArea);


// ------------------------------------------------------------
// 10. MASCHERA PER NUMERO MINIMO DI OSSERVAZIONI
// ------------------------------------------------------------

var sufficientObservationsMask = validObservationCount
  .gte(minimumObservations);

var finalComposite = medianComposite
  .updateMask(sufficientObservationsMask);

var finalObservationCount = validObservationCount
  .updateMask(sufficientObservationsMask);


// ------------------------------------------------------------
// 11. VISUALIZZAZIONE
// ------------------------------------------------------------

var lstStyle = {
  min: 25,
  max: 45,
  palette: [
    '313695',
    '4575b4',
    '74add1',
    'abd9e9',
    'e0f3f8',
    'ffffbf',
    'fee090',
    'fdae61',
    'f46d43',
    'd73027',
    'a50026'
  ]
};

var ndviStyle = {
  min: 0,
  max: 0.8,
  palette: [
    'ffffff',
    'f7fcb9',
    'addd8e',
    '41ab5d',
    '006837'
  ]
};

var ndbiStyle = {
  min: -0.4,
  max: 0.4,
  palette: [
    '2166ac',
    'f7f7f7',
    'b2182b'
  ]
};

var ndwiStyle = {
  min: -0.5,
  max: 0.5,
  palette: [
    '8c510a',
    'f6e8c3',
    'f5f5f5',
    'c7eae5',
    '01665e'
  ]
};

var observationStyle = {
  min: minimumObservations,
  max: 30,
  palette: [
    'fff7fb',
    'ece7f2',
    'a6bddb',
    '2b8cbe',
    '045a8d'
  ]
};

Map.addLayer(
  finalComposite.select('lst'),
  lstStyle,
  'LST mediana estate 2022-2025'
);

Map.addLayer(
  finalComposite.select('ndvi'),
  ndviStyle,
  'NDVI mediano estate 2022-2025',
  false
);

Map.addLayer(
  finalComposite.select('ndbi'),
  ndbiStyle,
  'NDBI mediano estate 2022-2025',
  false
);

Map.addLayer(
  finalComposite.select('ndwi'),
  ndwiStyle,
  'NDWI mediano estate 2022-2025',
  false
);

Map.addLayer(
  finalObservationCount,
  observationStyle,
  'Numero osservazioni valide',
  false
);


// ------------------------------------------------------------
// 12. STATISTICHE DI CONTROLLO DELLA LST
// ------------------------------------------------------------

var lstStatistics = finalComposite
  .select('lst')
  .reduceRegion({
    reducer: ee.Reducer
      .minMax()
      .combine({
        reducer2: ee.Reducer.mean(),
        sharedInputs: true
      })
      .combine({
        reducer2: ee.Reducer.percentile([
          10,
          50,
          90
        ]),
        sharedInputs: true
      }),
    geometry: romaArea,
    scale: 30,
    maxPixels: 1e9,
    bestEffort: true
  });

print(
  'Statistiche LST Roma Capitale:',
  lstStatistics
);


// ------------------------------------------------------------
// 13. STATISTICHE SUL NUMERO DI OSSERVAZIONI
// ------------------------------------------------------------

var observationStatistics = validObservationCount
  .reduceRegion({
    reducer: ee.Reducer
      .minMax()
      .combine({
        reducer2: ee.Reducer.mean(),
        sharedInputs: true
      })
      .combine({
        reducer2: ee.Reducer.percentile([
          10,
          50,
          90
        ]),
        sharedInputs: true
      }),
    geometry: romaArea,
    scale: 30,
    maxPixels: 1e9,
    bestEffort: true
  });

print(
  'Statistiche osservazioni valide:',
  observationStatistics
);


// ------------------------------------------------------------
// 14. PREPARAZIONE RASTER PER L'ESPORTAZIONE
// ------------------------------------------------------------

var lstExport = finalComposite
  .select('lst')
  .rename('LST_C')
  .toFloat();

var ndviExport = finalComposite
  .select('ndvi')
  .rename('NDVI')
  .toFloat();

var ndbiExport = finalComposite
  .select('ndbi')
  .rename('NDBI')
  .toFloat();

var ndwiExport = finalComposite
  .select('ndwi')
  .rename('NDWI')
  .toFloat();

var observationsExport = finalObservationCount
  .rename('VALID_COUNT')
  .toInt16();


// ------------------------------------------------------------
// 15. ESPORTAZIONE SU GOOGLE DRIVE
// Sistema di riferimento: WGS 84 / UTM zone 33N
// ------------------------------------------------------------

Export.image.toDrive({
  image: lstExport,
  description: 'roma_lst_median_summer_2022_2025',
  folder: 'roma_surface_heat',
  fileNamePrefix: 'roma_lst_median_summer_2022_2025',
  region: romaArea,
  scale: 30,
  crs: 'EPSG:32633',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});

Export.image.toDrive({
  image: ndviExport,
  description: 'roma_ndvi_median_summer_2022_2025',
  folder: 'roma_surface_heat',
  fileNamePrefix: 'roma_ndvi_median_summer_2022_2025',
  region: romaArea,
  scale: 30,
  crs: 'EPSG:32633',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});

Export.image.toDrive({
  image: ndbiExport,
  description: 'roma_ndbi_median_summer_2022_2025',
  folder: 'roma_surface_heat',
  fileNamePrefix: 'roma_ndbi_median_summer_2022_2025',
  region: romaArea,
  scale: 30,
  crs: 'EPSG:32633',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});

Export.image.toDrive({
  image: ndwiExport,
  description: 'roma_ndwi_median_summer_2022_2025',
  folder: 'roma_surface_heat',
  fileNamePrefix: 'roma_ndwi_median_summer_2022_2025',
  region: romaArea,
  scale: 30,
  crs: 'EPSG:32633',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});

Export.image.toDrive({
  image: observationsExport,
  description: 'roma_valid_observations_summer_2022_2025',
  folder: 'roma_surface_heat',
  fileNamePrefix: 'roma_valid_observations_summer_2022_2025',
  region: romaArea,
  scale: 30,
  crs: 'EPSG:32633',
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    cloudOptimized: true
  }
});