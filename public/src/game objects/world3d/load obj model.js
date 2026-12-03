//  Phaser has no loader for 3D models, to keep it small. This shows how to
//  load one yourself: the parseOBJ function below reads a Wavefront OBJ file,
//  which the Loader loads as text, into the arrays World3D.createGeometry takes.
//
//  The dice has texture coordinates, so it shows a texture. The deer and the
//  skull don't, so they are plain, and tinted.
//
//  Copy parseOBJ into your own game. It reads the positions, texture
//  coordinates, normals and faces of the file, as one geometry, and ignores
//  its materials and groups. A geometry holds up to 65535 vertices.

function parseOBJ (text)
{
    const positions = [];
    const texCoords = [];
    const fileNormals = [];

    const vertices = [];
    const uvs = [];
    const normals = [];
    const indices = [];

    const corners = new Map();

    let hasNormals = true;

    //  An index in an OBJ file starts at 1, or counts back from the end if it is negative.
    const resolve = (value, count) =>
    {
        const index = parseInt(value, 10);

        return (index < 0) ? count + index : index - 1;
    };

    //  A corner of a face is "position/texture coordinate/normal". Each
    //  different one becomes a vertex of the geometry.
    const getCorner = (corner) =>
    {
        let index = corners.get(corner);

        if (index === undefined)
        {
            const parts = corner.split('/');
            const p = resolve(parts[0], positions.length / 3) * 3;

            vertices.push(positions[p], positions[p + 1], positions[p + 2]);

            if (parts[1])
            {
                const t = resolve(parts[1], texCoords.length / 2) * 2;

                //  An OBJ file measures v up from the bottom of the texture.
                uvs.push(texCoords[t], 1 - texCoords[t + 1]);
            }
            else
            {
                uvs.push(0, 0);
            }

            if (parts[2])
            {
                const n = resolve(parts[2], fileNormals.length / 3) * 3;

                normals.push(fileNormals[n], fileNormals[n + 1], fileNormals[n + 2]);
            }
            else
            {
                hasNormals = false;
            }

            index = vertices.length / 3 - 1;

            corners.set(corner, index);
        }

        return index;
    };

    text.split('\n').forEach(line =>
    {
        const parts = line.trim().split(/\s+/);

        if (parts[0] === 'v')
        {
            positions.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
        }
        else if (parts[0] === 'vt')
        {
            texCoords.push(parseFloat(parts[1]), parseFloat(parts[2]));
        }
        else if (parts[0] === 'vn')
        {
            fileNormals.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
        }
        else if (parts[0] === 'f')
        {
            //  A face with more than three corners is split into a fan of triangles.
            const first = getCorner(parts[1]);

            for (let i = 2; i < parts.length - 1; i++)
            {
                indices.push(first, getCorner(parts[i]), getCorner(parts[i + 1]));
            }
        }
    });

    //  Without normals in the file, createGeometry works them out.
    return { vertices, uvs, indices, normals: (hasNormals) ? normals : undefined };
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.text('dice', 'assets/obj/dice/dice.obj');
        this.load.text('deer', 'assets/obj/deer.obj');
        this.load.text('skull', 'assets/obj/skull.obj');

        this.load.image('dice', 'assets/obj/dice/dice-albedo.png');
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x20242c);
        world.setAmbientColor(0x505868);
        world.setDirectionalLight(-0.5, -1, -0.6, 0xffffff, 0.9);

        world.addLight(0, 3, 3, 10, 0xffc080, 1);

        world.addPlane(0, 0, 0, 14, 14, 'retro', 'office-tiles').setTextureRepeat(7);

        const lines = [];

        this.models = [ 'deer', 'dice', 'skull' ].map((key, i) =>
        {
            const model = parseOBJ(this.cache.text.get(key));

            const geometry = world.createGeometry(key, model.vertices, model.uvs, model.indices, model.normals);

            const mesh = world.addMesh((i - 1) * 3.5, 0, 0, key, (key === 'dice') ? 'dice' : undefined);

            //  A model can be any size, so scale each to 2.5 units high, and stand it on the floor.
            const scale = 2.5 / (geometry.max[1] - geometry.min[1]);

            mesh.setScale(scale);

            mesh.y = -geometry.min[1] * scale;

            lines.push(`${key}: ${geometry.vertexCount} vertices, ${geometry.indexCount / 3} triangles`);

            return mesh;
        });

        this.models[0].setTint(0xc89060);
        this.models[2].setTint(0xe8e0d0);

        world.camera.setPosition(0, 3, 8).lookAt(0, 1.2, 0);

        this.add.text(10, 10, lines, { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        this.models.forEach((mesh, i) =>
        {
            mesh.rotationY = time / 1000 + i;
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
