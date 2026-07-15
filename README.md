# Urban Surface Heat in Rome

Satellite-based analysis of summer land surface temperature, vegetation and thermal hotspots across the territory of Rome.

The project combines Google Earth Engine, Landsat 8–9 imagery, QGIS and spatial statistics to examine the relationship between urban surface heat and vegetation during the summers from 2022 to 2025.

---

## Research questions

- Where are the hottest surfaces in Rome?
- How are thermal hotspots distributed across the city?
- How strongly is vegetation associated with lower surface temperatures?
- Which urban zones show the highest average land surface temperature?

---

## Main results

The analysis identified a strong negative relationship between vegetation and land surface temperature across 5,147 valid 500 × 500 metre grid cells.

- Pearson correlation: **r = -0.8048**
- Linear model: **R² = 0.6478**
- RMSE: **1.93 °C**
- Estimated variation for a +0.1 increase in NDVI: **-2.14 °C**

The result indicates that cells with greater vegetation cover tend to have substantially lower summer surface temperatures.

This is an observational association and should not be interpreted as a causal estimate. Surface temperature is also influenced by land use, materials, soil moisture, urban morphology, elevation and proximity to the coast.

---

## Land surface temperature

![Land surface temperature](outputs/maps/01_lst_roma_2022_2025.png)

The map represents the median summer land surface temperature derived from cloud-free Landsat 8 and Landsat 9 observations collected between June and August from 2022 to 2025.

Land surface temperature measures the thermal response of roofs, roads, vegetation, soil and other surfaces. It is not equivalent to air temperature.

---

## Thermal hotspots

![Thermal hotspots](outputs/maps/02_hotspot_grid_500m.png)

Thermal hotspots were defined as pixels with a median surface temperature equal to or above the 90th percentile of the Rome-wide distribution.

The resulting threshold was:

**48.418 °C**

The binary hotspot raster was aggregated into a regular 500 × 500 metre grid. Each cell reports the percentage of valid surface classified as a thermal hotspot.

---

## Vegetation

![NDVI](outputs/maps/03_ndvi_roma_2022_2025.png)

Vegetation was measured using the Normalized Difference Vegetation Index:

```text
NDVI = (NIR - Red) / (NIR + Red)
```

Higher NDVI values generally indicate a greater presence and vigour of vegetation.

---

## Vegetation and surface temperature

![NDVI and LST](outputs/charts/scatter_ndvi_lst.png)

A strong negative relationship emerges between mean NDVI and mean land surface temperature.

The estimated linear model is:

```text
LST = 53.4274 - 21.3846 × NDVI
```

An increase of 0.1 in mean NDVI is associated with approximately 2.14 °C lower mean surface temperature.

---

## Built-up index and surface temperature

![NDBI and LST](outputs/charts/scatter_ndbi_lst.png)

The relationship between NDBI and surface temperature is not monotonic.

The highest temperatures are concentrated mainly at intermediate NDBI values, while very high values do not necessarily correspond to the hottest surfaces.

NDBI should not be interpreted as a direct measure of built-up density. High values may also identify bare soil, dry agricultural land and other surfaces with similar spectral characteristics.

---

## Urban zones

![Urban zones](outputs/maps/04_lst_zone_urbanistiche.png)

The raster indicators were also aggregated by the official urban zones of Rome to provide a more recognisable territorial interpretation.

![Hottest urban zones](outputs/charts/top10_zone_urbanistiche_lst.png)

The complete zonal statistics are available in:

```text
outputs/tables/zone_urbanistiche_heat_analysis.csv
```

---

## Data and methodology

### Satellite data

- Landsat 8 Collection 2 Level 2
- Landsat 9 Collection 2 Level 2
- Period: June–August, 2022–2025
- Source: USGS, accessed through Google Earth Engine

### Processing

The workflow included:

1. selection of summer Landsat observations;
2. removal of clouds, cirrus, cloud shadows, snow and saturated pixels;
3. application of Collection 2 scale factors;
4. conversion of the thermal band to degrees Celsius;
5. calculation of NDVI, NDBI and NDWI;
6. creation of multi-year median composites;
7. exclusion of pixels with fewer than 10 valid observations;
8. identification of thermal hotspots using the 90th percentile;
9. aggregation to a 500 × 500 metre grid;
10. zonal statistics for the urban zones of Rome;
11. correlation and linear regression between NDVI and surface temperature.

### Land surface temperature conversion

```text
LST °C = ST_B10 × 0.00341802 + 149 - 273.15
```

### Indices

```text
NDVI = (NIR - Red) / (NIR + Red)

NDBI = (SWIR1 - NIR) / (SWIR1 + NIR)

NDWI = (Green - NIR) / (Green + NIR)
```

---

## Tools

- Google Earth Engine
- Landsat 8–9 Collection 2 Level 2
- QGIS
- DataPlotly
- GeoPackage
- Python console within QGIS

---

## Repository contents

- `earth-engine/`: reproducible satellite-processing script
- `data/processed/`: spatial analysis datasets
- `qgis/`: QGIS project and styles
- `outputs/maps/`: final maps
- `outputs/charts/`: analytical charts
- `outputs/tables/`: statistical outputs

Large source raster files are not included in the repository. They can be regenerated using the Google Earth Engine script.

---

## Limitations

- Land surface temperature is not air temperature.
- Landsat observations refer to the satellite overpass time.
- The analysis uses a multi-year summer median rather than continuous daily monitoring.
- The thermal band has a coarser native resolution than the distributed 30 metre product grid.
- The regression is descriptive and does not establish a causal effect of vegetation.
- NDBI may also respond to bare and dry surfaces, not only built-up land.

---

## Author

**Isidoro Bracchi**

Data analysis, GIS, remote sensing and territorial analysis.