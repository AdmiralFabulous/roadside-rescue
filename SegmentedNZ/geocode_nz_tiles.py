import collections
import csv
import io
import math
import zipfile

import geopandas as gpd
import numpy as np
import reverse_geocoder as rg
from shapely.geometry import MultiPolygon, Point, Polygon

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
SUBDIVISIONS = 7
EARTH_RADIUS_KM = 6371.0
LAND_DATA_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson"
OUTPUT_CSV = "Roadside_Rescue_NZ_Tiles.csv"
OUTPUT_KMZ = "Roadside_Rescue_NZ_Tiles_Named.kmz"

# -----------------------------------------------------------------------------
# Math / Tiling Logic
# -----------------------------------------------------------------------------


def normalize(v):
    norm = np.linalg.norm(v)
    if norm == 0:
        return v
    return v / norm


def cart_to_latlon(v):
    x, y, z = v
    r = math.sqrt(x * x + y * y + z * z)
    val = max(-1.0, min(1.0, z / r))
    lat = math.degrees(math.asin(val))
    lon = math.degrees(math.atan2(y, x))
    return lat, lon


def get_icosahedron():
    phi = (1 + math.sqrt(5)) / 2
    verts = [
        np.array([-1, phi, 0]),
        np.array([1, phi, 0]),
        np.array([-1, -phi, 0]),
        np.array([1, -phi, 0]),
        np.array([0, -1, phi]),
        np.array([0, 1, phi]),
        np.array([0, -1, -phi]),
        np.array([0, 1, -phi]),
        np.array([phi, 0, -1]),
        np.array([phi, 0, 1]),
        np.array([-phi, 0, -1]),
        np.array([-phi, 0, 1]),
    ]
    verts = [v / np.linalg.norm(v) for v in verts]
    faces = [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1],
    ]
    return verts, faces


def subdivide(verts, faces):
    mid_cache = {}
    new_verts = list(verts)
    new_faces = []

    def get_mid(v1_idx, v2_idx):
        key = tuple(sorted((v1_idx, v2_idx)))
        if key in mid_cache:
            return mid_cache[key]
        mid = (verts[v1_idx] + verts[v2_idx]) * 0.5
        mid = mid / np.linalg.norm(mid)
        new_idx = len(new_verts)
        new_verts.append(mid)
        mid_cache[key] = new_idx
        return new_idx

    for f in faces:
        v1, v2, v3 = f
        a = get_mid(v1, v2)
        b = get_mid(v2, v3)
        c = get_mid(v3, v1)
        new_faces.extend([[v1, a, c], [v2, b, a], [v3, c, b], [a, b, c]])

    return new_verts, new_faces


def fix_dateline(poly_latlons):
    lons = [ln for _, ln in poly_latlons]
    if any(abs(lons[i] - lons[i + 1]) > 180 for i in range(len(lons) - 1)):
        ref_lon = lons[0]
        fixed = []
        for lt, ln in poly_latlons:
            diff = ln - ref_lon
            if diff > 180:
                ln -= 360
            elif diff < -180:
                ln += 360
            fixed.append((lt, ln))
        return fixed
    return poly_latlons


# -----------------------------------------------------------------------------
# Main Logic
# -----------------------------------------------------------------------------


def process_nz_tiles():
    print(f"Generating Global Grid (Level {SUBDIVISIONS})...")
    verts, faces = get_icosahedron()
    for _ in range(SUBDIVISIONS):
        verts, faces = subdivide(verts, faces)

    verts = [normalize(v) * EARTH_RADIUS_KM for v in verts]

    # Dual Topology
    vert_to_faces = collections.defaultdict(list)
    for f_idx, face in enumerate(faces):
        for v_idx in face:
            vert_to_faces[v_idx].append(f_idx)

    print("Filtering for NZ Region candidates...")

    candidate_indices = []

    # NZ Bounding Box (Lat -24 to -56)
    # Lon 160 to 180 OR -180 to -170
    for v_idx, v in enumerate(verts):
        lat, lon = cart_to_latlon(v)
        if -56 <= lat <= -24:
            if (160 <= lon <= 180) or (-180 <= lon <= -170):
                candidate_indices.append(v_idx)

    print(f"  - Found {len(candidate_indices)} potential NZ tiles.")

    print("Building geometries for candidates...")
    poly_geoms = []
    ids = []
    metadata = {}  # v_idx -> {center: (lat, lon), kml_coords: ...}

    for v_idx in candidate_indices:
        center_v = verts[v_idx]
        lat, lon = cart_to_latlon(center_v)

        # Build Hexagon
        adj_face_indices = vert_to_faces[v_idx]
        face_centroids = []
        for f_idx in adj_face_indices:
            f_verts = [verts[i] for i in faces[f_idx]]
            c = np.sum(f_verts, axis=0)
            c = normalize(c) * EARTH_RADIUS_KM
            face_centroids.append(c)

        # Sort
        z_axis = normalize(center_v)
        aux = np.array([0, 0, 1]) if abs(z_axis[2]) < 0.9 else np.array([0, 1, 0])
        x_axis = normalize(np.cross(aux, z_axis))
        y_axis = np.cross(z_axis, x_axis)

        angles = []
        for c in face_centroids:
            vec = c - center_v
            x = np.dot(vec, x_axis)
            y = np.dot(vec, y_axis)
            angles.append(math.atan2(y, x))

        sorted_indices = np.argsort(angles)
        ordered_poly = [face_centroids[i] for i in sorted_indices]
        ordered_poly.append(ordered_poly[0])

        shapely_coords = []
        kml_coords = []
        for v in ordered_poly:
            lt, ln = cart_to_latlon(v)
            shapely_coords.append((ln, lt))
            kml_coords.append((lt, ln))

        # Dateline geometry fix for Shapely
        lons = [c[0] for c in shapely_coords]
        if any(abs(lons[i] - lons[i + 1]) > 180 for i in range(len(lons) - 1)):
            coords_pos = [
                (ln + 360, lt) if ln < 0 else (ln, lt) for ln, lt in shapely_coords
            ]
            coords_neg = [
                (ln - 360, lt) if ln > 0 else (ln, lt) for ln, lt in shapely_coords
            ]
            poly = MultiPolygon([Polygon(coords_pos), Polygon(coords_neg)])
        else:
            poly = Polygon(shapely_coords)

        poly_geoms.append(poly)
        ids.append(v_idx)
        metadata[v_idx] = {"center": (lat, lon), "kml_coords": fix_dateline(kml_coords)}

    print("Loading Land Data...")
    land_gdf = gpd.read_file(LAND_DATA_URL)
    grid_gdf = gpd.GeoDataFrame({"id": ids, "geometry": poly_geoms}, crs="EPSG:4326")

    print("Performing Spatial Join...")
    joined = gpd.sjoin(grid_gdf, land_gdf, how="inner", predicate="intersects")
    nz_land_indices = sorted(list(set(joined["id"].values)))

    print(f"  - Confirmed {len(nz_land_indices)} tiles on NZ Land.")

    print("Geocoding...")
    # Prepare coordinates for batch geocoding
    coords_to_query = [metadata[idx]["center"] for idx in nz_land_indices]
    results = rg.search(coords_to_query)

    # Process Results
    final_table = []

    for i, idx in enumerate(nz_land_indices):
        res = results[i]
        meta = metadata[idx]

        # Determine strict ID (NZ-XXXX)
        tile_id = f"NZ-{i + 1:04d}"

        record = {
            "Tile_ID": tile_id,
            "Global_ID": f"G7-{idx:06d}",
            "Lat": meta["center"][0],
            "Lon": meta["center"][1],
            "Name": res.get("name", ""),
            "Admin1": res.get("admin1", ""),
            "Admin2": res.get("admin2", ""),
            "CC": res.get("cc", ""),
        }
        final_table.append(record)

    print(f"Saving to {OUTPUT_CSV}...")
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "Tile_ID",
                "Global_ID",
                "Lat",
                "Lon",
                "Name",
                "Admin1",
                "Admin2",
                "CC",
            ],
        )
        writer.writeheader()
        writer.writerows(final_table)

    print(f"Generating KMZ visualization {OUTPUT_KMZ}...")
    kml_header = """<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>NZ Land Tiles Geocoded</name>
  <Style id="nzStyle">
    <LineStyle><color>ff00ff00</color><width>2</width></LineStyle>
    <PolyStyle><color>4000ff00</color><fill>1</fill><outline>1</outline></PolyStyle>
  </Style>
"""
    kml_footer = "</Document></kml>"

    placemarks = []
    for rec in final_table:
        idx = nz_land_indices[int(rec["Tile_ID"].split("-")[1]) - 1]
        coords = metadata[idx]["kml_coords"]
        coords_str = " ".join([f"{ln:.5f},{lt:.5f},0" for lt, ln in coords])

        desc = f"""
        <b>Location:</b> {rec["Name"]}<br/>
        <b>Region:</b> {rec["Admin1"]}, {rec["Admin2"]}<br/>
        <b>Country:</b> {rec["CC"]}
        """

        pm = f"""
  <Placemark>
    <name>{rec["Tile_ID"]}: {rec["Name"]}</name>
    <description><![CDATA[{desc}]]></description>
    <styleUrl>#nzStyle</styleUrl>
    <Polygon>
      <tessellate>1</tessellate>
      <outerBoundaryIs><LinearRing><coordinates>{coords_str}</coordinates></LinearRing></outerBoundaryIs>
    </Polygon>
  </Placemark>"""
        placemarks.append(pm)

    full_kml = kml_header + "".join(placemarks) + kml_footer

    with zipfile.ZipFile(OUTPUT_KMZ, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("doc.kml", full_kml)

    print("Done.")


if __name__ == "__main__":
    process_nz_tiles()
