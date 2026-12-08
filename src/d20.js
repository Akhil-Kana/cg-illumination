import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';

const TEXTURE_SIZE = 1024;

const FACE_PIXELS = [
    [[750, 759], [888, 520], [612, 520]],
    [[750, 759], [612, 520], [474, 759]],
    [[750, 759], [474, 759], [612, 998]],
    [[750, 759], [612, 998], [888, 998]],
    [[20, 22], [158, 261], [296, 22]],
    [[474, 759], [612, 520], [336, 520]],
    [[612, 520], [888, 520], [750, 281]],
    [[296, 22], [158, 261], [434, 261]],
    [[158, 261], [20, 500], [296, 500]],
    [[612, 998], [474, 759], [336, 998]],
    [[612, 42], [474, 281], [750, 281]],
    [[612, 42], [750, 281], [888, 42]],
    [[572, 500], [434, 261], [296, 500]],
    [[434, 739], [296, 500], [158, 739]],
    [[60, 998], [336, 998], [198, 759]],
    [[750, 281], [474, 281], [612, 520]],
    [[434, 261], [572, 22], [296, 22]],
    [[296, 500], [434, 261], [158, 261]],
    [[158, 739], [296, 500], [20, 500]],
    [[198, 759], [336, 998], [474, 759]]
];

export function createD20(name, scene, radius = 1) {
    const t = (1 + Math.sqrt(5)) / 2;

    const base = [
        [-1,  t,  0], [ 1,  t,  0], [-1, -t,  0], [ 1, -t,  0],
        [ 0, -1,  t], [ 0,  1,  t], [ 0, -1, -t], [ 0,  1, -t],
        [ t,  0, -1], [ t,  0,  1], [-t,  0, -1], [-t,  0,  1]
    ].map(([x, y, z]) => {
        const len = Math.sqrt(x * x + y * y + z * z);
        return [x / len * radius, y / len * radius, z / len * radius];
    });

    const faces = [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    const positions = [];
    const normals = [];
    const indices = [];
    const uvs = [];

    faces.forEach((face, i) => {
        const pts = face.map(idx => base[idx]);
        positions.push(...pts[0], ...pts[1], ...pts[2]);

        let nx = pts[0][0] + pts[1][0] + pts[2][0];
        let ny = pts[0][1] + pts[1][1] + pts[2][1];
        let nz = pts[0][2] + pts[1][2] + pts[2][2];
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx /= len;
        ny /= len; 
        nz /= len;
        normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);

        const v = i * 3;
        indices.push(v, v + 1, v + 2);

        FACE_PIXELS[i].forEach(([x, y]) => {
            uvs.push(x / TEXTURE_SIZE, 1 - y / TEXTURE_SIZE);
        });
    });

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;
    vertexData.uvs = uvs;

    const mesh = new Mesh(name, scene);
    vertexData.applyToMesh(mesh);
    return mesh;
}