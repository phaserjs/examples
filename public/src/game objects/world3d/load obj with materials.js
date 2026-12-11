//  Phaser has no loader for 3D models, to keep it small. This shows how to
//  load Wavefront OBJ models with their materials: the MTL file which goes
//  with an OBJ file, and gives each part of the model a color and a texture.
//
//  loadOBJ loads both files as text. When the MTL file arrives, it adds the
//  textures it names to the same load, so they are ready by the time create
//  runs. buildModel then makes a mesh for each material of a model, and puts
//  them in a container, which moves, turns and scales the model as one.
//
//  World3D lights a surface by its color alone, so a material gives a mesh:
//
//  Kd       its color, as the tint of the mesh
//  map_Kd   its texture, which the tint colors
//  d or Tr  how solid it is, as the alpha of the mesh
//
//  The shine of a material (Ks and Ns) has nothing to set, and nor does Ka,
//  as the ambient color of the world does that job.
//
//  Drag to turn the camera around a model, and use the mouse wheel to zoom.
//  Click a model, or press LEFT and RIGHT, to look at another.
//
//  Copy parseOBJ, parseMTL, loadOBJ and buildModel into your own game.

//  Reads an OBJ file into one list of triangles for each material it uses.
//  A geometry holds up to 65535 vertices, and each material is one geometry.
function parseOBJ (text)
{
    const positions = [];
    const texCoords = [];
    const fileNormals = [];

    const groups = new Map();

    const min = [ Infinity, Infinity, Infinity ];
    const max = [ -Infinity, -Infinity, -Infinity ];

    let group;

    //  An index in an OBJ file starts at 1, or counts back from the end if it is negative.
    const resolve = (value, count) =>
    {
        const index = parseInt(value, 10);

        return (index < 0) ? count + index : index - 1;
    };

    //  Faces after 'usemtl name' are drawn with that material, until the next 'usemtl'.
    const useMaterial = (name) =>
    {
        group = groups.get(name);

        if (!group)
        {
            group = { vertices: [], uvs: [], normals: [], indices: [], corners: new Map(), hasNormals: true };

            groups.set(name, group);
        }
    };

    //  A corner of a face is "position/texture coordinate/normal". Each
    //  different one becomes a vertex of the geometry of its material.
    const getCorner = (corner) =>
    {
        let index = group.corners.get(corner);

        if (index === undefined)
        {
            const parts = corner.split('/');
            const p = resolve(parts[0], positions.length / 3) * 3;

            group.vertices.push(positions[p], positions[p + 1], positions[p + 2]);

            for (let i = 0; i < 3; i++)
            {
                min[i] = Math.min(min[i], positions[p + i]);
                max[i] = Math.max(max[i], positions[p + i]);
            }

            if (parts[1])
            {
                const t = resolve(parts[1], texCoords.length / 2) * 2;

                //  An OBJ file measures v up from the bottom of the texture.
                group.uvs.push(texCoords[t], 1 - texCoords[t + 1]);
            }
            else
            {
                group.uvs.push(0, 0);
            }

            if (parts[2])
            {
                const n = resolve(parts[2], fileNormals.length / 3) * 3;

                group.normals.push(fileNormals[n], fileNormals[n + 1], fileNormals[n + 2]);
            }
            else
            {
                group.hasNormals = false;
            }

            index = group.vertices.length / 3 - 1;

            group.corners.set(corner, index);
        }

        return index;
    };

    //  Faces before the first 'usemtl' have no material.
    useMaterial('');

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
        else if (parts[0] === 'usemtl')
        {
            useMaterial(parts.slice(1).join(' '));
        }
        else if (parts[0] === 'f')
        {
            //  A face with more than three corners is split into a fan of triangles.
            const first = getCorner(parts[1]);

            for (let i = 2; i < parts.length - 1; i++)
            {
                group.indices.push(first, getCorner(parts[i]), getCorner(parts[i + 1]));
            }
        }
    });

    //  Leave out materials with no faces, such as the empty one before the first 'usemtl'.
    groups.forEach((value, name) =>
    {
        if (value.indices.length === 0)
        {
            groups.delete(name);
        }
    });

    return { groups, min, max };
}

//  Reads an MTL file into a list of materials.
function parseMTL (text)
{
    const materials = [];

    let material = null;

    text.split('\n').forEach(line =>
    {
        const parts = line.trim().split(/\s+/);

        //  The keywords are often written in lower case, such as kd for Kd.
        const keyword = parts[0].toLowerCase();

        if (keyword === 'newmtl')
        {
            material = { name: parts.slice(1).join(' '), color: 0xffffff, alpha: 1, texture: null };

            materials.push(material);
        }
        else if (!material)
        {
            return;
        }
        else if (keyword === 'kd')
        {
            const r = parseFloat(parts[1]) * 255;
            const g = parseFloat(parts[2]) * 255;
            const b = parseFloat(parts[3]) * 255;

            material.color = Phaser.Display.Color.GetColor(r, g, b);
        }
        else if (keyword === 'd')
        {
            material.alpha = parseFloat(parts[1]);
        }
        else if (keyword === 'tr')
        {
            material.alpha = 1 - parseFloat(parts[1]);
        }
        else if (keyword === 'map_kd')
        {
            //  The file name is last, after any options. An MTL file made on
            //  another computer can name a texture by where it was kept there,
            //  so only the name is used, and it's loaded from the folder of the MTL file.
            material.texture = parts[parts.length - 1].split(/[\\/]/).pop();
        }
    });

    return materials;
}

//  Loads an OBJ file, its MTL file, and the textures the MTL file names.
function loadOBJ (loader, key, objURL, mtlURL)
{
    loader.text(key, objURL);
    loader.text(`${key}-mtl`, mtlURL);

    //  The textures are in the folder of the MTL file, which is worked out now,
    //  as the path of the Loader may be changed before the MTL file arrives.
    const folder = loader.path + mtlURL.substring(0, mtlURL.lastIndexOf('/') + 1);

    //  The Loader is still running when this file completes, so the
    //  textures it adds are loaded before the Loader finishes.
    loader.once(`filecomplete-text-${key}-mtl`, (fileKey, type, text) =>
    {
        const path = loader.path;

        loader.setPath('');

        parseMTL(text).forEach(material =>
        {
            //  An MTL file can name images a browser can't show, such as TGA or TIF.
            if (material.texture && (/\.(png|jpe?g|gif|webp)$/i).test(material.texture))
            {
                loader.image(`${key}-${material.texture}`, folder + material.texture);
            }
        });

        loader.setPath(path);
    });
}

//  Makes a mesh for each material of a model, in a container. The model is
//  centred on the container, as a physics body is on its position.
function buildModel (scene, world, key)
{
    const model = parseOBJ(scene.cache.text.get(key));
    const materials = parseMTL(scene.cache.text.get(`${key}-mtl`));

    const centerX = (model.min[0] + model.max[0]) / 2;
    const centerY = (model.min[1] + model.max[1]) / 2;
    const centerZ = (model.min[2] + model.max[2]) / 2;

    const container = world.addContainer(0, 0, 0);
    const parts = [];

    model.groups.forEach((group, name) =>
    {
        //  A face with a material the MTL file doesn't have is plain white.
        const material = materials.find(entry => entry.name === name) || { name, color: 0xffffff, alpha: 1, texture: null };

        const geometry = world.createGeometry(`${key}-${name}`, group.vertices, group.uvs, group.indices, (group.hasNormals) ? group.normals : undefined);

        const textureKey = `${key}-${material.texture}`;
        const texture = (material.texture && scene.textures.exists(textureKey)) ? textureKey : undefined;

        const mesh = world.addMesh(-centerX, -centerY, -centerZ, geometry, texture);

        mesh.setTint(material.color);

        if (material.alpha < 1)
        {
            mesh.setAlpha(material.alpha);
        }

        container.add(mesh);

        parts.push({ material, texture, vertices: geometry.vertexCount, triangles: geometry.indexCount / 3 });
    });

    const size = [ model.max[0] - model.min[0], model.max[1] - model.min[1], model.max[2] - model.min[2] ];

    return { container, parts, size };
}

class Example extends Phaser.Scene
{
    preload ()
    {
        loadOBJ(this.load, 'skull', 'assets/obj/skull.obj', 'assets/obj/skull.mtl');
        loadOBJ(this.load, 'gun', 'assets/obj/gun.obj', 'assets/obj/gun.mtl');
        loadOBJ(this.load, 'dice', 'assets/obj/dice/dice.obj', 'assets/obj/dice/dice.mtl');
        loadOBJ(this.load, 'elephant', 'assets/obj/elephant.obj', 'assets/obj/elephant.mtl');
        loadOBJ(this.load, 'battleship', 'assets/obj/battleship.obj', 'assets/obj/battleship.mtl');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'castle-flagstone.png', 'castle-flagstone-n.png' ]);
        this.load.image('wall', [ 'castle-wall.png', 'castle-wall-n.png' ]);
    }

    create ()
    {
        //  Twice the size, shown at half, for smooth edges.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x101218);
        world.setAmbientColor(0x383c48);
        world.setDirectionalLight(-0.4, -1, -0.6, 0xc0c8ff, 0.5);
        world.setFog(0x101218, 14, 30);
        world.setShadows(10, 2048);

        world.addPlane(0, 0, 0, 40, 20, 'floor').setTextureRepeat(20, 10);
        world.addWall(-20, -5, 20, -5, 8, 0, 'wall').setTextureRepeat(20, 4);

        //  A model can be any size, so each is scaled to the size it is shown
        //  at, measured along its longest side.
        const shown = [
            { key: 'skull', size: 2 },
            { key: 'gun', size: 2 },
            { key: 'dice', size: 1.5 },
            { key: 'elephant', size: 2.5 },
            { key: 'battleship', size: 4 }
        ];

        this.models = shown.map(({ key, size }, i) =>
        {
            const x = (i - 2) * 4;
            const model = buildModel(this, world, key);
            const scale = size / Math.max(...model.size);

            model.key = key;
            model.height = model.size[1] * scale;

            //  Stand it on its plinth, which is 1 unit high.
            model.container.setScale(scale).setPosition(x, 1 + model.height / 2, 0);

            //  Each stands on a plinth which fits it, under a spot light of its own.
            world.addBox(x, 0.5, 0, model.size[0] * scale + 0.6, 1, model.size[2] * scale + 0.6).setTint(0x34363e);
            world.addSpotLight(x, 6, 1.5, 10, 0xffe8c8, 2.5, 0.75, 0.5).lookAt(x, 1, 0);

            return model;
        });

        world.camera.setPosition(0, 4, 8);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.8, z: 0 },
            distance: 6,
            minDistance: 2.5,
            maxDistance: 12,
            minPitch: 0.05,
            maxPitch: 1.2,
            autoRotate: 0.15,
            lerp: 0.08
        });

        world.shadowTarget = this.control.target;

        this.world = world;
        this.panel = [];

        //  A click which doesn't drag the camera picks the model under the pointer.
        let downX = 0;
        let downY = 0;

        this.input.on('pointerdown', pointer =>
        {
            downX = pointer.x;
            downY = pointer.y;
        });

        this.input.on('pointerup', pointer =>
        {
            if (Math.hypot(pointer.x - downX, pointer.y - downY) > 5)
            {
                return;
            }

            const hit = world.hitTestPointer(pointer);
            const index = (hit) ? this.models.findIndex(model => model.container === hit.mesh.parent) : -1;

            if (index !== -1)
            {
                this.select(index);
            }
        });

        this.input.keyboard.on('keydown-LEFT', () => this.select((this.selected + this.models.length - 1) % this.models.length));
        this.input.keyboard.on('keydown-RIGHT', () => this.select((this.selected + 1) % this.models.length));

        this.select(2);
    }

    select (index)
    {
        const model = this.models[index];
        const position = model.container;

        this.selected = index;

        this.control.setTarget(position.x, position.y, position.z);

        //  List the materials of the model, with a swatch of each color.
        this.panel.forEach(item => item.destroy());

        const vertices = model.parts.reduce((total, part) => total + part.vertices, 0);
        const triangles = model.parts.reduce((total, part) => total + part.triangles, 0);

        const style = { font: '16px Courier', fill: '#ffffff' };

        this.panel = [
            this.add.text(10, 10, [
                `${model.key}.obj: ${vertices} vertices, ${triangles} triangles`,
                `${model.key}.mtl: ${model.parts.length} ${(model.parts.length === 1) ? 'material' : 'materials'} used, one mesh each`
            ], style).setShadow(1, 1, '#000000', 2)
        ];

        model.parts.forEach((part, i) =>
        {
            const y = 58 + i * 20;
            const color = `#${part.material.color.toString(16).padStart(6, '0')}`;
            const texture = (part.texture) ? `texture ${part.material.texture}` : 'no texture';

            this.panel.push(
                this.add.rectangle(18, y + 8, 14, 14, part.material.color).setStrokeStyle(1, 0xffffff),
                this.add.text(32, y, `${part.material.name}  ${color}  alpha ${part.material.alpha}  ${texture}`, style).setShadow(1, 1, '#000000', 2)
            );
        });

        this.panel.push(this.add.text(10, 572, 'Drag: turn  Wheel: zoom  Click or LEFT / RIGHT: another model', style).setShadow(1, 1, '#000000', 2));
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
