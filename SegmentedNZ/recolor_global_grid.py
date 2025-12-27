import collections
import math
import os
import zipfile

import geopandas as gpd
import numpy as np
from shapely.geometry import MultiPolygon, Polygon

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
OUTPUT_FILENAME = "Roadside_Rescue_Global_Goldberg_Level7_LandOnly.kmz"
SUBDIVISIONS = 7  # Level 7 = ~163842 tiles (~55km avg)
EARTH_RADIUS_KM = 6371.0
LAND_DATA_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson"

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
    """
    Detects if a polygon crosses the 180th meridian and adjusts longitudes
    to be continuous (e.g. 179, 180, 181) for rendering in KML.
    Returns the corrected list of (lat, lon) tuples.
    """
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


def generate_and_filter():
    print(f"Generating Global Goldberg Polyhedron (Subdivisions={SUBDIVISIONS})...")

    # 1. Geodesic Sphere Generation
    verts, faces = get_icosahedron()
    for i in range(SUBDIVISIONS):
        print(f"  - Level {i + 1} subdivision...")
        verts, faces = subdivide(verts, faces)

    verts = [normalize(v) * EARTH_RADIUS_KM for v in verts]
    print(f"  - Geodesic vertices (Tile Centers): {len(verts)}")

    # 2. Compute Dual (Goldberg) Topology
    vert_to_faces = collections.defaultdict(list)
    for f_idx, face in enumerate(faces):
        for v_idx in face:
            vert_to_faces[v_idx].append(f_idx)

    # 3. Build Data Structures for GeoPandas
    print("  - Building polygon geometry for spatial check...")

    # We will build a list of Shapely Polygons for intersection testing
    # And keep track of the rendering data separately to avoid converting back and forth
    poly_geoms = []
    ids = []
    render_data = {}  # Map ID -> { 'center': (lat,lon), 'vertices': [(lat,lon)...] }

    for v_idx, center_v in enumerate(verts):
        tile_id = f"G7-{v_idx + 1:06d}"

        # Construct Polygon Geometry
        adj_face_indices = vert_to_faces[v_idx]
        face_centroids = []
        for f_idx in adj_face_indices:
            f_verts = [verts[i] for i in faces[f_idx]]
            c = np.sum(f_verts, axis=0)
            c = normalize(c) * EARTH_RADIUS_KM
            face_centroids.append(c)

        # Sort centroids around center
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
        ordered_poly_cart = [face_centroids[i] for i in sorted_indices]
        ordered_poly_cart.append(ordered_poly_cart[0])  # Close loop

        # Convert to LatLon
        # For Shapely: (lon, lat) order
        shapely_coords = []
        kml_coords = []

        for v in ordered_poly_cart:
            lt, ln = cart_to_latlon(v)
            shapely_coords.append((ln, lt))
            kml_coords.append((lt, ln))  # Keep KML order for later

        # Handle Dateline Crossing for Shapely (Intersection Check)
        lons = [c[0] for c in shapely_coords]
        is_crossing = any(
            abs(lons[i] - lons[i + 1]) > 180 for i in range(len(lons) - 1)
        )

        if is_crossing:
            # Create two versions of the polygon to ensure overlap with Land data at +/- 180
            # Version A: Shift all negative lons to > 180 (e.g. -179 -> 181)
            coords_pos = []
            for ln, lt in shapely_coords:
                if ln < 0:
                    coords_pos.append((ln + 360, lt))
                else:
                    coords_pos.append((ln, lt))

            # Version B: Shift all positive lons to < -180 (e.g. 179 -> -181)
            coords_neg = []
            for ln, lt in shapely_coords:
                if ln > 0:
                    coords_neg.append((ln - 360, lt))
                else:
                    coords_neg.append((ln, lt))

            # Use MultiPolygon to check intersection against both sides of the dateline
            # This avoids the "world wrapping" artifact where a tile spans 360 degrees
            poly_geoms.append(MultiPolygon([Polygon(coords_pos), Polygon(coords_neg)]))
        else:
            poly_geoms.append(Polygon(shapely_coords))

        ids.append(tile_id)

        # Store render data (with dateline fix applied for KML)
        render_data[tile_id] = {
            "center": cart_to_latlon(center_v),
            "vertices": fix_dateline(kml_coords),
        }

    # 4. GeoPandas Spatial Join
    print("  - Loading Land Data (Natural Earth 50m)...")
    try:
        # Load 50m physical land data (better than admin boundaries for islands)
        land_gdf = gpd.read_file(LAND_DATA_URL)

        # Create Grid GeoDataFrame
        # We assume EPSG:4326 for simplicity
        grid_gdf = gpd.GeoDataFrame(
            {"id": ids, "geometry": poly_geoms}, crs="EPSG:4326"
        )

        print(f"  - Performing Spatial Join (Intersects) on {len(grid_gdf)} tiles...")
        # predicate='intersects': True if the boundary or interior of the object intersects in any way
        joined = gpd.sjoin(grid_gdf, land_gdf, how="inner", predicate="intersects")

        # Get unique IDs that touched land
        valid_ids = set(joined["id"].values)
        print(f"  - Tiles intersecting land: {len(valid_ids)}")

    except Exception as e:
        print(f"CRITICAL ERROR during spatial analysis: {e}")
        return

    # 5. Generate KML
    print(f"  - Writing KMZ to {OUTPUT_FILENAME}...")

    kml_header = """<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Global Goldberg Grid (Land Only)</name>
  <Style id="landPoly">
    <LineStyle><color>ff00ff00</color><width>1.5</width></LineStyle>
    <PolyStyle><color>3000ff00</color><fill>1</fill><outline>1</outline></PolyStyle>
  </Style>
  <Folder><name>Land Tiles</name>
"""
    kml_footer = """  </Folder>
</Document>
</kml>"""

    chunk_size = 5000
    body_chunks = []
    current_chunk = []

    # Iterate through original order but only keep valid ones
    for tile_id in ids:
        if tile_id in valid_ids:
            p = render_data[tile_id]
            lat, lon = p["center"]
            coords_str = " ".join([f"{ln:.5f},{lt:.5f},0" for lt, ln in p["vertices"]])

            placemark = f"""
    <Placemark>
      <name>{tile_id}</name>
      <styleUrl>#landPoly</styleUrl>
      <Polygon>
        <tessellate>1</tessellate>
        <outerBoundaryIs><LinearRing><coordinates>{coords_str}</coordinates></LinearRing></outerBoundaryIs>
      </Polygon>
    </Placemark>"""
            current_chunk.append(placemark)

            if len(current_chunk) >= chunk_size:
                body_chunks.append("".join(current_chunk))
                current_chunk = []

    if current_chunk:
        body_chunks.append("".join(current_chunk))

    full_kml = kml_header + "".join(body_chunks) + kml_footer

    with zipfile.ZipFile(OUTPUT_FILENAME, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("doc.kml", full_kml)

    print("Done.")


if __name__ == "__main__":
    generate_and_filter()
