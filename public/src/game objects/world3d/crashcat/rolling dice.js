//  Rolls dice in a tray, with Crashcat (https://crashcat.dev) by Isaac Mason
//  moving them, then reads the number on top of each one.
//
//  The dice is a Wavefront OBJ model, with an MTL file which gives it its
//  texture. parseOBJ, parseMTL, loadOBJ and buildModel are the same as in the
//  'load obj with materials' example, which says more about them. buildModel
//  centres the model on a container, as Crashcat centres a box on its
//  position, so the container takes the position and rotation of the body.
//
//  The face of the model which points up is the number rolled. Which face
//  shows which number comes from the texture coordinates of the model: the
//  face which points along its x axis shows a 1, and so on.
//
//  Click, or press SPACE, to roll. Drag to turn the camera, and use the mouse wheel to zoom.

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

//  The way each face of the dice model points, and the number it shows.
const FACES = [
    { x: 1, y: 0, z: 0, value: 1 },
    { x: 0, y: 1, z: 0, value: 2 },
    { x: 0, y: 0, z: -1, value: 3 },
    { x: 0, y: 0, z: 1, value: 4 },
    { x: 0, y: -1, z: 0, value: 5 },
    { x: -1, y: 0, z: 0, value: 6 }
];

const DICE = 5;
const SIZE = 1;

class Example extends Phaser.Scene
{
    preload ()
    {
        loadOBJ(this.load, 'dice', 'assets/obj/dice/dice.obj', 'assets/obj/dice/dice.mtl');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('felt', 'office-carpet.png');
        this.load.image('wood', [ 'castle-wood.png', 'castle-wood-n.png' ]);
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' }).setDepth(1).setShadow(1, 1, '#000000', 2);

        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    createWorld (crashcat)
    {
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.MOVING);
        crashcat.enableCollision(settings, this.MOVING, this.STATIC);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.physicsWorld = crashcat.createWorld(settings);

        //  Twice the size, shown at half, for smooth edges.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x141018);
        world.setAmbientColor(0x484050);
        world.setDirectionalLight(-0.3, -1, -0.5, 0xfff0e0, 0.9);
        world.setShadows(16, 2048);

        world.addLight(0, 5, 0, 14, 0xffd8a0, 1.2);

        this.world = world;

        //  The tray: a floor of felt, and four wooden walls for the dice to hit.
        this.addBody(0, -0.5, 0, 14, 1, 9);

        world.addBox(0, -0.5, 0, 14, 1, 9, 'felt').setTint(0x2a8040).setTextureRepeat(7, 4.5);

        this.addWall(0, -4.75, 15, 0.5);
        this.addWall(0, 4.75, 15, 0.5);
        this.addWall(-7.25, 0, 0.5, 9);
        this.addWall(7.25, 0, 0.5, 9);

        //  Build the dice model once, then copy it. The copies share its
        //  geometry and texture, so all the dice are drawn in one draw call.
        const model = buildModel(this, world, 'dice');

        model.container.setScale(SIZE / Math.max(...model.size));

        this.dice = [];

        for (let i = 0; i < DICE; i++)
        {
            const mesh = (i === 0) ? model.container : model.container.clone();

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ SIZE / 2, SIZE / 2, SIZE / 2 ], convexRadius: 0.05, density: 1200 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ (i - (DICE - 1) / 2) * 1.5, SIZE / 2, 0 ],
                friction: 0.5,
                restitution: 0.3,
                angularDamping: 0.1,
                motionQuality: crashcat.MotionQuality.LINEAR_CAST
            });

            mesh.setTransform(mesh.body.position, mesh.body.quaternion);

            //  A number to show over the dice once it has stopped.
            mesh.data = this.add.text(0, 0, '', { font: 'bold 28px Arial', fill: '#ffffff' }).setOrigin(0.5).setShadow(2, 2, '#000000', 3);

            this.dice.push(mesh);
        }

        world.camera.setPosition(0, 10, 9);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 0, z: 0.5 },
            minPitch: 0.3,
            maxPitch: 1.5,
            minDistance: 6,
            maxDistance: 20,
            lerp: 0.15
        });

        this.quaternion = new Phaser.Math.Quaternion();
        this.normal = new Phaser.Math.Vector3();
        this.point = new Phaser.Math.Vector3();

        //  A click which doesn't drag the camera rolls the dice.
        let downX = 0;
        let downY = 0;

        this.input.on('pointerdown', pointer =>
        {
            downX = pointer.x;
            downY = pointer.y;
        });

        this.input.on('pointerup', pointer =>
        {
            if (Math.hypot(pointer.x - downX, pointer.y - downY) < 6)
            {
                this.roll();
            }
        });

        this.input.keyboard.on('keydown-SPACE', () => this.roll());

        this.rolls = 0;

        this.roll();
    }

    addBody (x, y, z, width, height, depth)
    {
        const crashcat = this.crashcat;

        return crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ width / 2, height / 2, depth / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.6,
            restitution: 0.4
        });
    }

    //  The body of a wall is far taller than the wall looks, so a dice which bounces high stays in the tray.
    addWall (x, z, width, depth)
    {
        this.addBody(x, 4, z, width, 8, depth);

        return this.world.addBox(x, 0.6, z, width, 1.2, depth, 'wood').setTextureRepeat(Math.max(width, depth), 1);
    }

    //  Throws the dice in from the near side of the tray, each turned and spun at random.
    roll ()
    {
        const crashcat = this.crashcat;
        const physicsWorld = this.physicsWorld;
        const quaternion = this.quaternion;

        this.dice.forEach((mesh, i) =>
        {
            const body = mesh.body;

            quaternion.setFromEuler(new Phaser.Math.Euler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2));

            crashcat.rigidBody.setPosition(physicsWorld, body, [ (i - (DICE - 1) / 2) * 1.3, 2 + Math.random(), 3.5 ], false);
            crashcat.rigidBody.setQuaternion(physicsWorld, body, [ quaternion.x, quaternion.y, quaternion.z, quaternion.w ], false);
            crashcat.rigidBody.wake(physicsWorld, body);

            crashcat.rigidBody.setLinearVelocity(physicsWorld, body, [
                Phaser.Math.FloatBetween(-2, 2),
                Phaser.Math.FloatBetween(0, 1),
                Phaser.Math.FloatBetween(-6, -3.5)
            ]);

            crashcat.rigidBody.setAngularVelocity(physicsWorld, body, [
                Phaser.Math.FloatBetween(-15, 15),
                Phaser.Math.FloatBetween(-15, 15),
                Phaser.Math.FloatBetween(-15, 15)
            ]);

            mesh.data.setVisible(false);
        });

        this.rolls++;
        this.rolling = true;
    }

    //  Turns the way each face of the model points by the rotation of the body,
    //  and returns the number on the face which points most nearly up.
    readDice (body)
    {
        const [ x, y, z, w ] = body.quaternion;

        this.quaternion.set(x, y, z, w);

        let top = FACES[0];
        let highest = -Infinity;

        FACES.forEach(face =>
        {
            const normal = this.normal.set(face.x, face.y, face.z).transformQuat(this.quaternion);

            if (normal.y > highest)
            {
                highest = normal.y;
                top = face;
            }
        });

        return top.value;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        this.crashcat.updateWorld(this.physicsWorld, undefined, Math.min(delta, 33) / 1000);

        let moving = 0;

        this.dice.forEach(mesh =>
        {
            mesh.setTransform(mesh.body.position, mesh.body.quaternion);

            if (!mesh.body.sleeping)
            {
                moving++;
            }
        });

        //  Crashcat puts a body to sleep once it has stopped moving, so the
        //  dice have landed when every one of them is asleep.
        if (this.rolling && moving === 0)
        {
            this.rolling = false;

            const values = this.dice.map(mesh =>
            {
                const value = this.readDice(mesh.body);

                mesh.data.setText(value).setVisible(true);

                return value;
            });

            this.result = `Roll ${this.rolls}: ${values.join(' + ')} = ${values.reduce((total, value) => total + value, 0)}`;
        }

        //  Keep each number over its dice as the camera turns. The world fills the screen at half its size.
        this.dice.forEach(mesh =>
        {
            const point = this.world.camera.project(mesh.x, mesh.y + SIZE * 1.2, mesh.z, this.point);

            mesh.data.setPosition(point.x * 0.5, point.y * 0.5);
        });

        this.label.setText([
            (this.rolling) ? `Rolling... ${moving} of ${DICE} dice still moving` : this.result,
            'Click or SPACE: roll  Drag: turn  Wheel: zoom'
        ]);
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
