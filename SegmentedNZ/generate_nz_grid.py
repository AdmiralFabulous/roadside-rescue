import math
import os
import zipfile

import numpy as np


def generate_nz_grid_kmz():
    # Constants
    R = 6371.0  # Earth Radius in km
    SUBDIVISIONS = 6  # Level 6 gives ~110km edge length tiles
    OUTPUT_FILENAME = "Roadside_Rescue_NZ_Goldberg.kmz"

    print("Generating base Icosahedron...")
    verts, faces = get_icosahedron()

    print(f"Subdividing {SUBDIVISIONS} times to generate Geodesic Sphere...")
    for i in range(SUBDIVISIONS):
        print(f"  Level {i + 1}...")
        verts, faces = subdivide(verts, faces)

    # Project all vertices to sphere of radius R
    # These vertices will be the CENTERS of our Goldberg tiles (Hexagons/Pentagons)
    verts = [normalize(v) * R for v in verts]

    print(f"Generated {len(verts)} geodesic vertices (tile centers).")
    print("Computing dual (Goldberg) polygons...")

    # Map vertex index to list of face indices that use it
    # The faces of the geodesic mesh become the vertices of the Goldberg tiles
    vert_to_faces = [[] for _ in range(len(verts))]
    for f_idx, face in enumerate(faces):
        for v_idx in face:
            vert_to_faces[v_idx].append(f_idx)

    # NZ Bounding Box Approx (Generous to include territorial waters and EEZ)
    # Lat: -56 to -24
    # Lon: 158 to 180 AND -180 to -168 (Chatham Is is -176)

    print("Filtering and building polygons for NZ region...")

    nz_polys = []

    for v_idx, center_v in enumerate(verts):
        # Convert center to lat/lon to check if we should bother building the polygon
        lat, lon = cart_to_latlon(center_v)

        if is_near_nz(lat, lon):
            # Build the polygon (Hexagon/Pentagon)
            # The vertices of this polygon are the centroids of the adjacent geodesic faces
            adj_face_indices = vert_to_faces[v_idx]

            # We need to order these face centroids to form a valid polygon
            # 1. Calculate centroids of the adjacent triangles
            face_centroids = []
            for f_idx in adj_face_indices:
                f_verts = [verts[i] for i in faces[f_idx]]
                # Centroid of spherical triangle is vector sum normalized
                c = np.sum(f_verts, axis=0)
                c = normalize(c) * R
                face_centroids.append(c)

            # 2. Sort them around the center_v (angular sort)
            # Create a local coordinate system where center_v is Z
            z_axis = normalize(center_v)

            # Arbitrary aux vector to generate basis
            aux = np.array([0, 0, 1])
            if abs(np.dot(z_axis, aux)) > 0.99:
                aux = np.array([0, 1, 0])

            x_axis = np.cross(aux, z_axis)
            x_axis = normalize(x_axis)
            y_axis = np.cross(z_axis, x_axis)

            angles = []
            for c in face_centroids:
                # Vector from center to centroid (approximate in tangent plane)
                # Or just project the centroid vector onto the local basis
                x = np.dot(c, x_axis)
                y = np.dot(c, y_axis)
                angle = math.atan2(y, x)
                angles.append(angle)

            # Sort centroids by angle
            sorted_indices = np.argsort(angles)
            ordered_poly = [face_centroids[i] for i in sorted_indices]

            # Close the polygon loop
            ordered_poly.append(ordered_poly[0])

            poly_latlons = [cart_to_latlon(v) for v in ordered_poly]

            # Fix Date Line crossing artifacts
            # If adjacent vertices span > 180 degrees longitude, adjust to make them continuous
            lons = [ln for _, ln in poly_latlons]
            if any(abs(lons[i] - lons[i + 1]) > 180 for i in range(len(lons) - 1)):
                ref_lon = lons[0]
                fixed_latlons = []
                for lt, ln in poly_latlons:
                    diff = ln - ref_lon
                    if diff > 180:
                        ln -= 360
                    elif diff < -180:
                        ln += 360
                    fixed_latlons.append((lt, ln))
                poly_latlons = fixed_latlons

            nz_polys.append(
                {
                    "center": (lat, lon),
                    "vertices": poly_latlons,
                    "id": f"NZ-Hex-{len(nz_polys) + 1}",
                }
            )

    print(f"Found {len(nz_polys)} tiles covering NZ area.")

    # Generate KML content
    kml_content = generate_kml_string(nz_polys)

    # Write KMZ
    print(f"Writing {OUTPUT_FILENAME}...")
    with zipfile.ZipFile(OUTPUT_FILENAME, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("doc.kml", kml_content)

    print("Done.")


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

    # Normalize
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
    # Dict to store middle points of edges to avoid duplicates
    # Key: tuple(sorted(v1_idx, v2_idx)), Value: new_v_idx
    mid_cache = {}
    new_verts = list(verts)
    new_faces = []

    def get_mid(v1_idx, v2_idx):
        key = tuple(sorted((v1_idx, v2_idx)))
        if key in mid_cache:
            return mid_cache[key]

        v1 = verts[v1_idx]
        v2 = verts[v2_idx]
        mid = (v1 + v2) * 0.5
        # Normalize to keep on sphere
        mid = mid / np.linalg.norm(mid)

        new_idx = len(new_verts)
        new_verts.append(mid)
        mid_cache[key] = new_idx
        return new_idx

    for f in faces:
        v1, v2, v3 = f[0], f[1], f[2]

        a = get_mid(v1, v2)
        b = get_mid(v2, v3)
        c = get_mid(v3, v1)

        new_faces.append([v1, a, c])
        new_faces.append([v2, b, a])
        new_faces.append([v3, c, b])
        new_faces.append([a, b, c])

    return new_verts, new_faces


def normalize(v):
    norm = np.linalg.norm(v)
    if norm == 0:
        return v
    return v / norm


def cart_to_latlon(v):
    x, y, z = v[0], v[1], v[2]
    r = math.sqrt(x * x + y * y + z * z)
    # Clamp z/r to [-1, 1] to avoid domain errors
    val = max(-1.0, min(1.0, z / r))
    lat = math.degrees(math.asin(val))
    lon = math.degrees(math.atan2(y, x))
    return lat, lon


def is_near_nz(lat, lon):
    # Generous box
    if lat > -24 or lat < -56:
        return False

    # Lon: 158 to 180 OR -180 to -168
    if (lon >= 158 and lon <= 180) or (lon >= -180 and lon <= -168):
        return True

    return False


def generate_kml_string(polygons):
    header = """<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>NZ Goldberg Grid (100km)</name>
    <description>Goldberg Polyhedron tessellation covering New Zealand and territorial waters.</description>
    <Style id="polyStyle">
      <LineStyle>
        <color>ff00aaff</color>
        <width>2</width>
      </LineStyle>
      <PolyStyle>
        <color>40ffffff</color>
        <fill>1</fill>
        <outline>1</outline>
      </PolyStyle>
    </Style>
"""
    footer = """  </Document>
</kml>"""

    body = []
    for p in polygons:
        coords_str = " ".join([f"{lon:.6f},{lat:.6f},0" for lat, lon in p["vertices"]])
        body.append(f"""
    <Placemark>
      <name>{p["id"]}</name>
      <styleUrl>#polyStyle</styleUrl>
      <Polygon>
        <tessellate>1</tessellate>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>{coords_str}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>""")

    return header + "".join(body) + footer


if __name__ == "__main__":
    generate_nz_grid_kmz()
