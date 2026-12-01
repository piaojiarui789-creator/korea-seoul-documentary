"""Build the offline, Mercator-projected atlas from the official SGIS SHP and DEM tiles."""
from pathlib import Path
import json
import math
import random
import re
import sys
from zipfile import ZipFile

import geopandas as gpd
import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import Point, box
from shapely.ops import transform, unary_union
from shapely.prepared import prep

root = Path(__file__).resolve().parents[1]
geo = root / "data/geodata"
raw = root / "data/raw/sgis-2025-2Q"
raw.mkdir(exist_ok=True)
if len(sys.argv) > 1:
    with ZipFile(sys.argv[1]) as agency_archive:
        for name in agency_archive.namelist():
            basename = name.rsplit("/", 1)[-1]
            if re.fullmatch(r"bnd_sido_00_2025_2Q\.(shp|shx|prj|dbf|cpg)", basename):
                (raw / basename).write_bytes(agency_archive.read(name))

WIDTH, HEIGHT = 1000, 920
WEST, EAST, NORTH = 124.3, 132.55, 39.125
PXL_PER_DEG = WIDTH / (EAST - WEST)

def project(lon, lat, _z=None):
    mercator = np.degrees(np.arcsinh(np.tan(np.radians(lat))))
    north_mercator = math.degrees(math.asinh(math.tan(math.radians(NORTH))))
    return (np.asarray(lon) - WEST) * PXL_PER_DEG, (north_mercator - mercator) * PXL_PER_DEG

def parts(geometry):
    return geometry.geoms if geometry.geom_type == "MultiPolygon" else [geometry]

def path(geometry):
    def ring(coords):
        return "M" + " ".join(f"{x:.1f},{y:.1f}" for x, y in coords) + "Z"
    return "".join(ring(poly.exterior.coords) +
                   "".join(ring(hole.coords) for hole in poly.interiors)
                   for poly in parts(geometry))

names = {
    "서울": 9315, "부산": 3235, "대구": 2364, "인천": 3094,
    "광주": 1432, "대전": 1469, "울산": 1104, "세종": 392,
    "경기": 13968, "강원": 1519, "충북": 1657, "충남": 2249,
    "전북": 1752, "전남": 1779, "경북": 2568, "경남": 3253, "제주": 669,
}
full_names = {
    "충청북도": "충북", "충청남도": "충남", "전라남도": "전남",
    "경상북도": "경북", "경상남도": "경남",
}
capital = {"서울", "인천", "경기"}
census = json.loads((root / "data/verified/opening.json").read_text())["census"]
targets = dict(capital=round(census["capitalRounded"] / census["dotRepresentsApproxPeople"]))
targets["other"] = round(census["nationalRounded"] / census["dotRepresentsApproxPeople"]) - targets["capital"]

def allocate(group, target):
    """Largest remainder keeps both regional subtotals and the national dot count fixed."""
    sum_population = sum(names[region] for region in group)
    quota = {region: names[region] * target / sum_population for region in group}
    result = {region: math.floor(quota[region]) for region in group}
    rest = target - sum(result.values())
    order = sorted(group, key=lambda region: (-(quota[region] - result[region]), region))
    for region in order[:rest]:
        result[region] += 1
    return result

count = allocate(capital, targets["capital"]) | allocate(set(names) - capital, targets["other"])
gdf = gpd.read_file(raw / "bnd_sido_00_2025_2Q.shp", encoding="utf-8").to_crs(4326)
name_col = next(column for column in gdf.columns if column.upper() == "SIDO_NM")
regions = []
dots = []
rng = random.Random(1955)
geometry_by_name = {}
for row in gdf.sort_values(name_col).itertuples():
    full = getattr(row, name_col)
    name = full_names.get(full, full[:2])
    geom = transform(project, row.geometry)
    if not geom.is_valid:
        geom = geom.buffer(0)
    geometry_by_name[name] = geom
    regions.append({"name": full, "capital": name in capital, "path": path(geom.simplify(.32))})
    # Dot positions are seeded within the province and have no sub-provincial meaning.
    largest = max(parts(geom), key=lambda shape: shape.area)
    dot_polygon = largest.buffer(-.7)
    dot_geometry = prep(dot_polygon)
    x_min, y_min, x_max, y_max = dot_polygon.bounds
    placed = 0
    while placed < count[name]:
        x, y = rng.uniform(x_min, x_max), rng.uniform(y_min, y_max)
        if dot_geometry.contains(Point(x, y)):
            dots.append([round(x, 2), round(y, 2), int(name in capital), round(rng.random(), 4)])
            placed += 1
assert len(regions) == 17 and set(geometry_by_name) == set(names)
assert sum(dot[2] for dot in dots) == 1319 and len(dots) == 2591

# Dokdo point uses the center of the actual offshore SGIS geometry, after checking the MOFA position.
dokdo_x, dokdo_y = map(float, project(131.869, 37.241))
dokdo = geometry_by_name["경북"].intersection(box(dokdo_x-7, dokdo_y-7, dokdo_x+7, dokdo_y+7))
assert not dokdo.is_empty, "SGIS source must retain Dokdo."
ulleung_x, ulleung_y = map(float, project(130.874, 37.487))
assert geometry_by_name["경북"].distance(Point(ulleung_x, ulleung_y)) < 2
jeju_x, jeju_y = map(float, project(126.54, 33.39))
assert geometry_by_name["제주"].contains(Point(jeju_x, jeju_y))

land = unary_union(list(geometry_by_name.values()))
coast = land.simplify(.34)
labels = []
for name, lon, lat, dx, dy in [
    ("서울", 126.978, 37.5665, 13, -33),
    ("인천", 126.705, 37.456, -58, -4),
    ("경기", 127.45, 37.36, 13, -0),
    ("대전", 127.384, 36.351, 12, -28),
    ("광주", 126.852, 35.16, -60, 0),
    ("부산", 129.075, 35.180, 12, -7),
    ("제주도", 126.54, 33.39, 18, -10),
    ("울릉도", 130.874, 37.487, 11, -30),
    ("독도", 131.869, 37.241, -13, 10),
]:
    px, py = map(float, project(lon, lat))
    labels.append(dict(name=name, x=round(px, 1), y=round(py, 1), dx=dx, dy=dy))
grid = {
    "lon": [dict(at=round(float(project(value, NORTH)[0]), 1), text=f"{value}° E")
            for value in (125, 127, 129, 131)],
    "lat": [dict(at=round(float(project(WEST, value)[1]), 1), text=f"{value}° N")
            for value in (34, 36, 38)],
}
(geo / "opening-map.json").write_text(json.dumps({
    "width": WIDTH, "height": HEIGHT, "regions": regions, "coast": path(coast),
    "labels": labels, "dots": dots, "grid": grid,
}, ensure_ascii=False, separators=(",", ":")))
(root / "data/verified/census-2025-sido-thousands.json").write_text(json.dumps({
    "asOf":"2025-11-01","source":"data/raw/census-2025.pdf, printed page 16, table 5",
    "units":"thousands of people, officially rounded","byShortName":names,
}, ensure_ascii=False, indent=2)+"\n")

# Terrarium tiles and the administrative layer share the same Mercator coordinate system.
mosaic = Image.new("RGB", (1024, 1024))
for x in range(108, 112):
    for y in range(48, 52):
        with Image.open(geo / f"dem/7-{x}-{y}.png") as tile:
            mosaic.paste(tile.convert("RGB"), ((x-108)*256, (y-48)*256))

def dem_pixel(lon, lat):
    northing = math.asinh(math.tan(math.radians(lat)))
    return (((lon+180) / 360 * 128)-108)*256, (((1-northing/math.pi)/2*128)-48)*256

x0, y0 = dem_pixel(WEST, NORTH)
x1, _ = dem_pixel(EAST, NORTH)
y1 = y0 + (x1-x0) * HEIGHT / WIDTH
tile_rgb = np.asarray(mosaic.transform((WIDTH*2, HEIGHT*2), Image.Transform.EXTENT,
                                       (x0, y0, x1, y1), Image.Resampling.BILINEAR), dtype=float)
altitude = tile_rgb[:,:,0]*256 + tile_rgb[:,:,1] + tile_rgb[:,:,2]/256 - 32768
altitude = np.maximum(0, altitude)
dy, dx = np.gradient(altitude)
shade = (-dx-dy*.52)/np.sqrt(1+(dx*.12)**2+(dy*.12)**2)
shade = np.clip(shade*.21,-1,1)
base = np.clip(altitude / 1200, 0, 1)
color = np.stack([113+shade*48+base*29, 132+shade*47+base*27, 128+shade*40+base*26], axis=2)
minor_contour = (np.mod(altitude, 240)<7) & (altitude>125)
color -= minor_contour[:,:,None] * np.array([5,7,7])
mask = Image.new("L", (WIDTH*2, HEIGHT*2))
draw = ImageDraw.Draw(mask)
for poly in parts(land):
    draw.polygon([(x*2,y*2) for x,y in poly.exterior.coords], fill=255)
    for hole in poly.interiors:
        draw.polygon([(x*2,y*2) for x,y in hole.coords], fill=0)
terrain = Image.fromarray(np.clip(color,0,255).astype("uint8"), "RGB").convert("RGBA")
terrain.putalpha(mask)
terrain.save(root / "public/images/korea-relief.webp", lossless=True, method=5)
print(f"SGIS {len(regions)} regions, {len(dots)} display dots, including {sum(dot[2] for dot in dots)} capital dots")
print(f"Island coordinates checked in agency polygons: Jeju, Ulleungdo, Dokdo ({dokdo.area:.3f} display px²).")
