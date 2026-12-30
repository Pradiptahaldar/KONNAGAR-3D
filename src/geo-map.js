import * as THREE from 'three';

const MAP_URL = new URL('../assets/map/konnagar_base.geojson', import.meta.url);

// Initial geographical area around Konnagar.
// These are data-rendering bounds, not an official municipal boundary.
const BOUNDS = {
    west: 88.315,
    south: 22.675,
    east: 88.385,
    north: 22.735
};

// Local projection reference, near Konnagar Railway Station.
const ORIGIN = {
    longitude: 88.3425107,
    latitude: 22.70126
};

// 1 metre on the ground = 0.025 Three.js units.
const SCALE = 0.025;
const EARTH_RADIUS = 6371000;
const LAT_FACTOR = Math.cos(ORIGIN.latitude * Math.PI / 180);

function projectCoordinate(coordinate) {
    const [longitude, latitude] = coordinate;

    const x =
        (longitude - ORIGIN.longitude) *
        Math.PI / 180 *
        EARTH_RADIUS *
        LAT_FACTOR *
        SCALE;

    const z =
        -(latitude - ORIGIN.latitude) *
        Math.PI / 180 *
        EARTH_RADIUS *
        SCALE;

    return new THREE.Vector3(x, 0.04, z);
}

function insideBounds(coordinate) {
    const [lon, lat] = coordinate;

    return (
        lon >= BOUNDS.west &&
        lon <= BOUNDS.east &&
        lat >= BOUNDS.south &&
        lat <= BOUNDS.north
    );
}

function roadWidth(highway) {
    const widths = {
        motorway: 12,
        trunk: 10,
        primary: 9,
        secondary: 7,
        tertiary: 6,
        residential: 5,
        unclassified: 4,
        living_street: 4,
        service: 3,
        track: 3,
        footway: 1.8,
        pedestrian: 2,
        path: 1.5,
        cycleway: 1.5
    };

    // Slight visual exaggeration for better visibility
    return (widths[highway] || 3) * SCALE * 2;
}

function createRoadMesh(coordinates, width, material) {
    // Keep only consecutive points inside the selected map area.
    const runs = [];
    let currentRun = [];

    for (const coordinate of coordinates) {
        if (insideBounds(coordinate)) {
            currentRun.push(projectCoordinate(coordinate));
        } else {
            if (currentRun.length >= 2) runs.push(currentRun);
            currentRun = [];
        }
    }

    if (currentRun.length >= 2) runs.push(currentRun);

    const group = new THREE.Group();

    for (const points of runs) {
        const vertices = [];
        const indices = [];

        for (let i = 0; i < points.length; i++) {
            const previous = points[Math.max(0, i - 1)];
            const next = points[Math.min(points.length - 1, i + 1)];

            const direction = new THREE.Vector2(
                next.x - previous.x,
                next.z - previous.z
            ).normalize();

            const perpendicular = new THREE.Vector2(
                -direction.y,
                direction.x
            );

            const halfWidth = width / 2;

            vertices.push(
                points[i].x + perpendicular.x * halfWidth,
                0.045,
                points[i].z + perpendicular.y * halfWidth,

                points[i].x - perpendicular.x * halfWidth,
                0.045,
                points[i].z - perpendicular.y * halfWidth
            );

            if (i < points.length - 1) {
                const a = i * 2;
                const b = a + 1;
                const c = a + 2;
                const d = a + 3;

                indices.push(a, c, b, b, c, d);
            }
        }

        const geometry = new THREE.BufferGeometry();

        geometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(vertices, 3)
        );

        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;

        group.add(mesh);
    }

    return group;
}
function createRailwayTrack(coordinates, railMaterial, sleeperMaterial) {
    const points = coordinates
        .filter(insideBounds)
        .map(projectCoordinate);

    if (points.length < 2) return null;

    const group = new THREE.Group();

    const railGauge = 0.12;
    const railWidth = 0.025;

    const leftPoints = [];
    const rightPoints = [];

    for (let i = 0; i < points.length; i++) {
        const previous = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];

        const direction = new THREE.Vector2(
            next.x - previous.x,
            next.z - previous.z
        ).normalize();

        const perpendicular = new THREE.Vector2(
            -direction.y,
            direction.x
        );

        leftPoints.push(new THREE.Vector3(
            points[i].x + perpendicular.x * railGauge / 2,
            0.07,
            points[i].z + perpendicular.y * railGauge / 2
        ));

        rightPoints.push(new THREE.Vector3(
            points[i].x - perpendicular.x * railGauge / 2,
            0.07,
            points[i].z - perpendicular.y * railGauge / 2
        ));
    }

    function createRail(points) {
        const vertices = [];
        const indices = [];

        for (let i = 0; i < points.length; i++) {
            const previous = points[Math.max(0, i - 1)];
            const next = points[Math.min(points.length - 1, i + 1)];

            const direction = new THREE.Vector2(
                next.x - previous.x,
                next.z - previous.z
            ).normalize();

            const perpendicular = new THREE.Vector2(
                -direction.y,
                direction.x
            );

            vertices.push(
                points[i].x + perpendicular.x * railWidth / 2,
                points[i].y,
                points[i].z + perpendicular.y * railWidth / 2,

                points[i].x - perpendicular.x * railWidth / 2,
                points[i].y,
                points[i].z - perpendicular.y * railWidth / 2
            );

            if (i < points.length - 1) {
                const a = i * 2;

                indices.push(
                    a, a + 2, a + 1,
                    a + 1, a + 2, a + 3
                );
            }
        }

        const geometry = new THREE.BufferGeometry();

        geometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(vertices, 3)
        );

        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        return new THREE.Mesh(geometry, railMaterial);
    }

    group.add(createRail(leftPoints));
    group.add(createRail(rightPoints));

    // Railway sleepers
    const sleeperGeometry = new THREE.BoxGeometry(
        0.28,
        0.025,
        0.09
    );

    for (let i = 0; i < points.length - 1; i++) {
        const distance = points[i].distanceTo(points[i + 1]);

        const sleeperCount = Math.max(1, Math.floor(distance / 0.18));

        for (let j = 0; j < sleeperCount; j++) {
            const t = j / sleeperCount;

            const position = new THREE.Vector3().lerpVectors(
                points[i],
                points[i + 1],
                t
            );

            const sleeper = new THREE.Mesh(
                sleeperGeometry,
                sleeperMaterial
            );

            sleeper.position.set(position.x, 0.045, position.z);

            const angle = Math.atan2(
                points[i + 1].x - points[i].x,
                points[i + 1].z - points[i].z
            );

            sleeper.rotation.y = angle;

            group.add(sleeper);
        }
    }

    return group;
}
function createWaterPolygon(rings, material) {
    if (!rings || !rings.length) return null;

    const outerRing = rings[0].filter(insideBounds);

    if (outerRing.length < 3) return null;

    const shape = new THREE.Shape();

    const first = projectCoordinate(outerRing[0]);
    shape.moveTo(first.x, -first.z);

    for (let i = 1; i < outerRing.length; i++) {
        const point = projectCoordinate(outerRing[i]);
        shape.lineTo(point.x, -point.z);
    }

    shape.closePath();

    // Add holes, where present.
    for (let r = 1; r < rings.length; r++) {
        const holeCoordinates = rings[r].filter(insideBounds);

        if (holeCoordinates.length < 3) continue;

        const hole = new THREE.Path();
        const start = projectCoordinate(holeCoordinates[0]);

        hole.moveTo(start.x, -start.z);

        for (let i = 1; i < holeCoordinates.length; i++) {
            const point = projectCoordinate(holeCoordinates[i]);
            hole.lineTo(point.x, -point.z);
        }

        hole.closePath();
        shape.holes.push(hole);
    }

    const geometry = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geometry, material);

    // ShapeGeometry uses XY coordinates; rotate it onto the ground.
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.025;
    mesh.receiveShadow = true;

    return mesh;
}

export async function addGeoMap(scene) {
    console.log('Loading Konnagar geographical data...');

    const response = await fetch(MAP_URL);

    if (!response.ok) {
        throw new Error(`Could not load map data: ${response.status}`);
    }

    const geojson = await response.json();

    const mapGroup = new THREE.Group();
    mapGroup.name = 'KonnagarGeographicalMap';

    const roadMaterials = {
    primary: new THREE.MeshStandardMaterial({
        color: 0x454545,
        roughness: 1,
        side: THREE.DoubleSide
    }),

    secondary: new THREE.MeshStandardMaterial({
        color: 0x555555,
        roughness: 1,
        side: THREE.DoubleSide
    }),

    local: new THREE.MeshStandardMaterial({
        color: 0x686868,
        roughness: 1,
        side: THREE.DoubleSide
    })
};

    const railwayMaterial = new THREE.MeshStandardMaterial({
    color: 0x777777,
    metalness: 0.8,
    roughness: 0.35
});

const sleeperMaterial = new THREE.MeshStandardMaterial({
    color: 0x55483a,
    roughness: 1
});

const platformMaterial = new THREE.MeshStandardMaterial({
    color: 0xb8b1a2,
    roughness: 1,
    side: THREE.DoubleSide
});

    const waterMaterial = new THREE.MeshStandardMaterial({
        color: 0x287eae,
        roughness: 0.35,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
    });

    let roadsRendered = 0;
    let railwaysRendered = 0;
    let waterRendered = 0;

    for (const feature of geojson.features) {
        const properties = feature.properties || {};
        const geometry = feature.geometry;

        if (!geometry) continue;

        // Roads
        if (
            geometry.type === 'LineString' &&
            properties.highway
        ) {
            const highway = properties.highway;

            const material =
                highway === 'primary' || highway === 'secondary'
                    ? roadMaterials.primary
                    : highway === 'tertiary'
                        ? roadMaterials.secondary
                        : roadMaterials.local;

            const road = createRoadMesh(
                geometry.coordinates,
                roadWidth(highway),
                material
            );

            if (road.children.length > 0) {
                mapGroup.add(road);
                roadsRendered++;
            }
        }

        // Railway tracks
        if (
            geometry.type === 'LineString' &&
            properties.railway === 'rail'
        ) {
            const railway = createRailwayTrack(
                geometry.coordinates,
                railwayMaterial,
                sleeperMaterial
            );

            if (railway) {
                mapGroup.add(railway);
                railwaysRendered++;
            }
        }

        // Railway platforms - polygon footprints
        if (
            geometry.type === 'Polygon' &&
            properties.railway === 'platform'
        ) {
            const platform = createWaterPolygon(
                geometry.coordinates,
                platformMaterial
            );

            if (platform) {
                platform.position.y = 0.055;
                mapGroup.add(platform);
            }
        }

        // Railway platforms - line features
        if (
            geometry.type === 'LineString' &&
            properties.railway === 'platform'
        ) {
            const platform = createRoadMesh(
                geometry.coordinates,
                0.16,
                platformMaterial
            );

            if (platform.children.length > 0) {
                platform.position.y = 0.055;
                mapGroup.add(platform);
            }
        }

        // Water bodies
        if (geometry.type === 'Polygon' && properties.natural === 'water') {
            const water = createWaterPolygon(
                geometry.coordinates,
                waterMaterial
            );

            if (water) {
                mapGroup.add(water);
                waterRendered++;
            }
        }
    }
    createStationBuilding(mapGroup);
    scene.add(mapGroup);

    console.log('Konnagar geographical map loaded.');
    console.log(`Road features rendered: ${roadsRendered}`);
    console.log(`Railway features rendered: ${railwaysRendered}`);
    console.log(`Water features rendered: ${waterRendered}`);

    return mapGroup;
    // ------------------------------------
    // KONNAGAR RAILWAY STATION BUILDING
    // ------------------------------------

    function createStationBuilding(sceneGroup) {

        const stationGroup = new THREE.Group();
        stationGroup.name = 'KonnagarStationBuilding';

        // Materials
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0xe8dfc9,
            roughness: 0.9
        });

        const roofMaterial = new THREE.MeshStandardMaterial({
            color: 0x8b5140,
            roughness: 0.85
        });

        const darkMaterial = new THREE.MeshStandardMaterial({
            color: 0x383838
        });

        const glassMaterial = new THREE.MeshStandardMaterial({
            color: 0x83b9ca,
            metalness: 0.2,
            roughness: 0.25
        });

        const signMaterial = new THREE.MeshStandardMaterial({
            color: 0x173d2c
        });

        // Main building dimensions
        const buildingWidth = 1.15;
        const buildingHeight = 0.42;
        const buildingDepth = 0.55;

        // Main walls
        const building = new THREE.Mesh(
            new THREE.BoxGeometry(
                buildingWidth,
                buildingHeight,
                buildingDepth
            ),
            wallMaterial
        );

        building.position.y = buildingHeight / 2;
        stationGroup.add(building);

        // Roof
        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(
                buildingWidth + 0.12,
                0.09,
                buildingDepth + 0.12
            ),
            roofMaterial
        );

        roof.position.y = buildingHeight + 0.045;
        stationGroup.add(roof);

        // Front entrance facing the railway
        const entrance = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.30, 0.025),
            darkMaterial
        );

        entrance.position.set(
            buildingWidth / 2 + 0.014,
            0.15,
            0
        );

        entrance.rotation.y = Math.PI / 2;
        stationGroup.add(entrance);

        // Front windows
        for (const z of [-0.18, 0.18]) {

            const windowMesh = new THREE.Mesh(
                new THREE.BoxGeometry(0.025, 0.17, 0.12),
                glassMaterial
            );

            windowMesh.position.set(
                buildingWidth / 2 + 0.015,
                0.25,
                z
            );

            stationGroup.add(windowMesh);
        }

        // Station nameboard
        const signCanvas = document.createElement('canvas');
        signCanvas.width = 1024;
        signCanvas.height = 256;

        const context = signCanvas.getContext('2d');

        context.fillStyle = '#173d2c';
        context.fillRect(0, 0, 1024, 256);

        context.fillStyle = '#ffffff';
        context.textAlign = 'center';
        context.font = 'bold 75px Arial';
        context.fillText('KONNAGAR', 512, 105);

        context.font = 'bold 48px Arial';
        context.fillText('কোন্নগর', 512, 190);

        const signTexture = new THREE.CanvasTexture(signCanvas);

        const sign = new THREE.Mesh(
            new THREE.BoxGeometry(0.85, 0.19, 0.025),
            [
                signMaterial,
                signMaterial,
                signMaterial,
                signMaterial,
                signMaterial,
                signMaterial
            ]
        );

        sign.position.set(
            buildingWidth / 2 + 0.035,
            buildingHeight + 0.20,
            0
        );

        sign.rotation.y = Math.PI / 2;

        stationGroup.add(sign);

        // Apply the actual station position.
        // Initial offset: west of the railway.
        const stationPosition = projectCoordinate([
            88.3425107,
            22.70126
        ]);

        stationGroup.position.set(
            stationPosition.x - 1.0,
            0.08,
            stationPosition.z
        );

        sceneGroup.add(stationGroup);

        return stationGroup;
    }
}