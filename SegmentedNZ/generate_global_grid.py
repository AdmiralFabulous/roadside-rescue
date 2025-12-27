import collections
import math
import zipfile

import numpy as np

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
OUTPUT_FILENAME = "Roadside_Rescue_Global_Goldberg_Level7.kmz"
SUBDIVISIONS = (
    7  # Level 6 = ~40962 tiles (~110km avg). Level 7 = ~163842 tiles (~55km avg).
)
EARTH_RADIUS_KM = 6371.0

# -----------------------------------------------------------------------------
# Geography / Metadata Helpers
# -----------------------------------------------------------------------------


def get_geo_metadata(lat, lon):
    """
    Returns a dictionary with region name and approximate land/water status.
    Note: accurate land masking requires a shapefile or raster dataset.
    This function uses coarse bounding boxes for major landmasses.
    """

    region = "Unknown Region"
    is_land = False

    # 1. Determine Major Ocean/Continent Region (Rough)
    if lat > 60:
        region = "Arctic Region"
    elif lat < -60:
        region = "Antarctic Region"
        is_land = True
    else:
        # Atlantic
        if -80 <= lon <= 20:
            if lat > 0:
                region = "North Atlantic"
            else:
                region = "South Atlantic"
        # Europe / Africa
        if -20 < lon <= 50:
            if lat > 35:
                region = "Europe"
            elif lat > 0:
                region = "North Africa"
            else:
                region = "South Africa/Indian Ocean"
        # Asia / Indian Ocean
        if 50 < lon <= 100:
            if lat > 0:
                region = "Asia"
            else:
                region = "Indian Ocean"
        # East Asia / Australia / West Pacific
        if 100 < lon <= 160:
            if lat > 15:
                region = "East Asia"
            elif lat > -10:
                region = "Maritime Southeast Asia"
            elif lat > -50:
                region = "Oceania/Australia"
            else:
                region = "Southern Ocean"
        # Pacific
        if (160 < lon <= 180) or (-180 <= lon < -100):
            if lat > 0:
                region = "North Pacific"
            else:
                region = "South Pacific"
        # Americas
        if -100 <= lon < -30:
            if lat > 15:
                region = "North America"
            elif lat > -60:
                region = "South America"

    # 2. Coarse Land Check (Bounding Box Approximation)
    # This is NOT perfect but provides the metadata field structure requested.

    # North America
    if (15 < lat < 72) and (-168 < lon < -50):
        is_land = True
    # South America
    if (-56 < lat < 13) and (-82 < lon < -34):
        is_land = True
    # Europe
    if (36 < lat < 72) and (-10 < lon < 40):
        is_land = True
    # Asia
    if (10 < lat < 75) and (40 < lon < 180):
        is_land = True
    # Africa
    if (-35 < lat < 38) and (-18 < lon < 52):
        is_land = True
    # Australia
    if (-40 < lat < -10) and (112 < lon < 154):
        is_land = True
    # NZ (Specific override for user context)
    if (-48 < lat < -33) and (165 < lon < 180):
        is_land = True

    # Refine Ocean overrides (rough cutouts)
    if region == "North Atlantic" and (-40 < lon < 0) and (lat < 50):
        is_land = False

    description = f"{region} ({'Landmass' if is_land else 'Water Body'})"

    return {"region": region, "is_land": is_land, "description": description}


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
    to be continuous (e.g. 179, 180, 181) for rendering.
    """
    lons = [ln for _, ln in poly_latlons]
    # Check for large jumps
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
# Main Generation
# -----------------------------------------------------------------------------


def generate_global_grid():
    print(f"Generating Global Goldberg Polyhedron (Subdivisions={SUBDIVISIONS})...")

    # 1. Geodesic Sphere
    verts, faces = get_icosahedron()
    for i in range(SUBDIVISIONS):
        print(f"  - Level {i + 1} subdivision...")
        verts, faces = subdivide(verts, faces)

    # Project to Radius
    verts = [normalize(v) * EARTH_RADIUS_KM for v in verts]
    print(f"  - Geodesic vertices (Tile Centers): {len(verts)}")

    # 2. Compute Dual (Goldberg)
    # Map vertex -> adjacent faces
    vert_to_faces = collections.defaultdict(list)
    for f_idx, face in enumerate(faces):
        for v_idx in face:
            vert_to_faces[v_idx].append(f_idx)

    polygons = []

    print("  - Constructing tiles and metadata...")
    for v_idx, center_v in enumerate(verts):
        lat, lon = cart_to_latlon(center_v)

        # Determine Metadata
        meta = get_geo_metadata(lat, lon)
        tile_id = f"G-{v_idx + 1:05d}"

        # Build Polygon Geometry
        adj_face_indices = vert_to_faces[v_idx]

        # Calculate centroids of adjacent faces (vertices of the new hexagon)
        face_centroids = []
        for f_idx in adj_face_indices:
            f_verts = [verts[i] for i in faces[f_idx]]
            c = np.sum(f_verts, axis=0)
            c = normalize(c) * EARTH_RADIUS_KM
            face_centroids.append(c)

        # Sort centroids around center to form valid loop
        # Basis construction
        z_axis = normalize(center_v)
        aux = np.array([0, 0, 1]) if abs(z_axis[2]) < 0.9 else np.array([0, 1, 0])
        x_axis = normalize(np.cross(aux, z_axis))
        y_axis = np.cross(z_axis, x_axis)

        angles = []
        for c in face_centroids:
            # Project vector (centroid - center) onto tangent plane basis
            vec = c - center_v
            x = np.dot(vec, x_axis)
            y = np.dot(vec, y_axis)
            angles.append(math.atan2(y, x))

        sorted_indices = np.argsort(angles)
        ordered_poly_cart = [face_centroids[i] for i in sorted_indices]
        ordered_poly_cart.append(ordered_poly_cart[0])  # Close loop

        # Convert to LatLon
        raw_latlons = [cart_to_latlon(v) for v in ordered_poly_cart]
        final_latlons = fix_dateline(raw_latlons)

        polygons.append(
            {
                "id": tile_id,
                "center": (lat, lon),
                "vertices": final_latlons,
                "meta": meta,
            }
        )

    # 3. Generate KML
    print(f"  - Writing {len(polygons)} tiles to KMZ...")

    kml_header = """<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Global Goldberg Grid</name>
  <Style id="landPoly">
    <LineStyle><color>ff00ffff</color><width>1</width></LineStyle>
    <PolyStyle><color>2000ff00</color><fill>1</fill><outline>1</outline></PolyStyle>
  </Style>
  <Style id="waterPoly">
    <LineStyle><color>ffffaa00</color><width>1</width></LineStyle>
    <PolyStyle><color>20ff0000</color><fill>1</fill><outline>1</outline></PolyStyle>
  </Style>
  <Folder><name>Tiles</name>
"""
    kml_footer = """  </Folder>
</Document>
</kml>"""

    chunk_size = 5000  # To avoid massive string concats
    body_chunks = []
    current_chunk = []

    for p in polygons:
        lat, lon = p["center"]
        style = "#landPoly" if p["meta"]["is_land"] else "#waterPoly"
        coords_str = " ".join([f"{ln:.5f},{lt:.5f},0" for lt, ln in p["vertices"]])

        # Extended Data Block
        extended_data = f"""
        <ExtendedData>
          <Data name="Tile ID"><value>{p["id"]}</value></Data>
          <Data name="Region"><value>{p["meta"]["region"]}</value></Data>
          <Data name="Type"><value>{"Land" if p["meta"]["is_land"] else "Water"}</value></Data>
          <Data name="Center Lat"><value>{lat:.5f}</value></Data>
          <Data name="Center Lon"><value>{lon:.5f}</value></Data>
        </ExtendedData>
        """

        placemark = f"""
    <Placemark>
      <name>{p["id"]}</name>
      <description><![CDATA[
        <b>ID:</b> {p["id"]}<br/>
        <b>Region:</b> {p["meta"]["description"]}<br/>
        <b>Center:</b> {lat:.4f}, {lon:.4f}
      ]]></description>
      <styleUrl>{style}</styleUrl>
      {extended_data}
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

    print(f"Done. Saved to {OUTPUT_FILENAME}")


if __name__ == "__main__":
    generate_global_grid()
