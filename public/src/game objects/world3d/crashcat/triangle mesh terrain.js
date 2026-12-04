//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Builds a procedural heightmap World3D terrain and feeds its exact
//  terrain.geometry.vertices (scaled to world dimensions) and
//  terrain.geometry.indices directly into crashcat.triangleMesh.create as a
//  static BVH collider. Boulders and crates tumble down the valleys.
//
//  Drag to orbit, wheel to zoom, SPACE to drop more boulders & crates, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('rock', 'castle-rock.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('crate', 'tech-crate.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' })
            .setDepth(1)
            .setShadow(1, 1, '#000000', 2);

        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    buildHeightGrid (size)
    {
        const grid = [];

        for (let r = 0; r < size; r++)
        {
            const row = new Float32Array(size);
            const nz = (r / (size - 1)) * 2 - 1;

            for (let c = 0; c < size; c++)
            {
                const nx = (c / (size - 1)) * 2 - 1;
                const dist = Math.sqrt(nx * nx + nz * nz);

                //  Bowl-shaped outer rim with winding valleys and central twin ridges.
                const rim = Math.pow(Math.min(1.2, dist), 2.1) * 0.52;
                const hills = Math.sin(nx * 3.8) * Math.cos(nz * 3.4) * 0.22;
                const channel = Math.cos((nx - nz) * 4.5) * 0.11;
                const detail = Math.sin(nx * 7.5 + nz * 6.2) * 0.04;

                row[c] = Phaser.Math.Clamp(0.32 + rim + hills + channel + detail, 0.02, 1.0);
            }

            grid.push(row);
        }

        return grid;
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
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6c7a8e);
        world.setDirectionalLight(-0.55, -1, -0.35, 0xfff5e0, 1.1);
        world.setFog(0x9ec0e0, 48, 120);
        world.setShadows(44, 1024);

        world.camera.setPosition(22, 19, 26);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 3.5, z: 0 },
            minPitch: 0.12,
            maxPitch: 1.35,
            minDistance: 12,
            maxDistance: 56,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        //  Generate procedural heightmap terrain (41x41 vertices = 3200 triangles).
        const terrainWidth = 48;
        const terrainHeight = 12;
        const terrainDepth = 48;
        const heightGrid = this.buildHeightGrid(41);

        const terrain = world.addTerrain(0, 0, 0, terrainWidth, terrainHeight, terrainDepth, heightGrid, 'grass');

        terrain.setTextureRepeat(14);
        this.terrain = terrain;

        //  Feed World3D's exact terrain geometry vertices & indices straight into Crashcat triangleMesh.
        const rawVerts = terrain.geometry.vertices;
        const positions = new Array(rawVerts.length);

        for (let i = 0; i < rawVerts.length; i += 3)
        {
            positions[i] = rawVerts[i] * terrain.width;
            positions[i + 1] = rawVerts[i + 1] * terrain.height;
            positions[i + 2] = rawVerts[i + 2] * terrain.depth;
        }

        const indices = Array.from(terrain.geometry.indices);

        this.triangleCount = indices.length / 3;

        const terrainShape = crashcat.triangleMesh.create({
            positions,
            indices
        });

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: terrainShape,
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, 0, 0 ],
            friction: 0.55,
            restitution: 0.22
        });

        this.moving = [];
        this.maxBodies = 75;

        //  Spawn 35 initial boulders and crates across the ridges so they immediately tumble downhill.
        this.spawnWave(35, true);

        //  Pre-step briefly so bodies are already colliding and rolling down slopes at startup.
        for (let i = 0; i < 18; i++)
        {
            crashcat.updateWorld(this.physicsWorld, undefined, 1 / 60);
        }

        this.syncBodies();

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.spawnWave(8, false);
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetBodies();
        });
    }

    spawnDynamicBody (isInitial, index)
    {
        const crashcat = this.crashcat;
        const angle = (isInitial) ? (index / 35) * Math.PI * 2 + (index % 3) * 0.2 : Math.random() * Math.PI * 2;
        const dist = (isInitial) ? 6 + (index % 5) * 3.1 : 3 + Math.random() * 14;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const groundY = this.terrain.getHeightAt(x, z);
        const y = groundY + ((isInitial) ? 2.2 + (index % 4) * 1.4 : 6 + Math.random() * 5);

        const isBoulder = (index % 2 === 0);
        let mesh;
        let shape;

        if (isBoulder)
        {
            const radius = 0.52 + (index % 4) * 0.11;
            const tints = [ 0xd8d2c8, 0xb8b0a4, 0xc9b79c, 0xa8b2ba ];

            mesh = this.world.addSphere(x, y, z, radius, 'rock', null, 12).setTint(tints[index % tints.length]);
            shape = crashcat.sphere.create({ radius, density: 1400 });
        }
        else
        {
            const size = 0.85 + (index % 3) * 0.22;
            const tex = (index % 3 === 1) ? 'crate' : 'wood';

            mesh = this.world.addBox(x, y, z, size, size, size, tex);
            shape = crashcat.box.create({ halfExtents: [ size / 2, size / 2, size / 2 ], density: 850 });
        }

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape,
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: (isBoulder) ? 0.45 : 0.6,
            restitution: (isBoulder) ? 0.35 : 0.18,
            linearDamping: 0.04,
            angularDamping: 0.04
        });

        //  Nudge slightly inward so boulders roll toward the central valleys.
        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [
            -x * 0.12 + (Math.random() - 0.5) * 1.5,
            -1.5,
            -z * 0.12 + (Math.random() - 0.5) * 1.5
        ]);

        mesh.setTransform(body.position, body.quaternion);
        mesh.body = body;
        mesh.isBoulder = isBoulder;

        return mesh;
    }

    spawnWave (count, isInitial)
    {
        for (let i = 0; i < count; i++)
        {
            if (this.moving.length >= this.maxBodies)
            {
                const oldest = this.moving.shift();

                this.crashcat.rigidBody.remove(this.physicsWorld, oldest.body);
                oldest.destroy();
            }

            const mesh = this.spawnDynamicBody(isInitial, this.moving.length + i);

            this.moving.push(mesh);
        }
    }

    resetBodies ()
    {
        for (let i = 0; i < this.moving.length; i++)
        {
            this.crashcat.rigidBody.remove(this.physicsWorld, this.moving[i].body);
            this.moving[i].destroy();
        }

        this.moving.length = 0;
        this.spawnWave(35, true);
    }

    syncBodies ()
    {
        let awake = 0;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            //  Recycle any body that rolls beyond the terrain edges.
            if (body.position[1] < -8 || Math.abs(body.position[0]) > 24 || Math.abs(body.position[2]) > 24)
            {
                const angle = Math.random() * Math.PI * 2;
                const dist = 10 + Math.random() * 8;
                const rx = Math.cos(angle) * dist;
                const rz = Math.sin(angle) * dist;
                const ry = this.terrain.getHeightAt(rx, rz) + 6;

                this.crashcat.rigidBody.setPosition(this.physicsWorld, body, [ rx, ry, rz ], true);
                this.crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ -rx * 0.15, -1, -rz * 0.15 ]);
                this.crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            }

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
                awake++;
            }
        }

        return awake;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const stepMs = performance.now() - start;
        const awake = this.syncBodies();

        this.label.setText([
            'Crashcat: Triangle Mesh Heightmap Terrain',
            `Terrain collider: ${this.triangleCount} triangles | Bodies: ${this.moving.length} (${awake} awake)`,
            `Physics step: ${stepMs.toFixed(2)} ms`,
            'Drag: orbit | SPACE: drop boulders & crates | R: reset'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
