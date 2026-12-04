//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A walled 3D arena populated with five Crashcat rigid body shape types:
//  boxes, spheres, cylinders, capsules (built as World3D containers with a
//  cylinder and two end-cap spheres), and convex-hull pyramids backed by a
//  custom World3D geometry.
//
//  Drag to orbit, wheel to zoom, SPACE to drop a fresh wave, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('stone', 'castle-stone.png');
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
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        //  The World3D scene with skybox and real-time shadows.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6b778d);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xfff5e4, 1.15);
        world.setFog(0x9bc4e2, 45, 130);
        world.setShadows(34, 1024);

        world.camera.setPosition(12, 11, 15);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2, z: 0 },
            minPitch: 0.08,
            maxPitch: 1.45,
            minDistance: 8,
            maxDistance: 36,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.moving = [];
        this.maxBodies = 85;
        this.shapeIndex = 0;

        this.createPyramidGeometry();
        this.createArena();
        this.spawnWave(35, 1.8);

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-SPACE', () =>
        {
            this.spawnWave(15, 7.5);
        });

        keyboard.on('keydown-R', () =>
        {
            this.resetShapes();
        });
    }

    createPyramidGeometry ()
    {
        //  Square pyramid centered on its center of mass (base at y = -0.3, apex at y = +0.9).
        const s = 0.6;
        const by = -0.3;
        const ay = 0.9;

        this.pyramidHullPositions = [
            0, ay, 0,
            -s, by, s,
            s, by, s,
            s, by, -s,
            -s, by, -s
        ];

        const verts = [
            //  Front (+Z)
            0, ay, 0, -s, by, s, s, by, s,
            //  Right (+X)
            0, ay, 0, s, by, s, s, by, -s,
            //  Back (-Z)
            0, ay, 0, s, by, -s, -s, by, -s,
            //  Left (-X)
            0, ay, 0, -s, by, -s, -s, by, s,
            //  Base (-Y)
            -s, by, s, -s, by, -s, s, by, -s,
            -s, by, s, s, by, -s, s, by, s
        ];

        const uvs = [
            0.5, 0, 0, 1, 1, 1,
            0.5, 0, 0, 1, 1, 1,
            0.5, 0, 0, 1, 1, 1,
            0.5, 0, 0, 1, 1, 1,
            0, 1, 0, 0, 1, 0,
            0, 1, 1, 0, 1, 1
        ];

        this.world.createGeometry('pyramid', verts, uvs);
    }

    createArena ()
    {
        //  Main arena floor.
        this.addStaticBox(0, -0.5, 0, 18, 1, 18, 'floor').setTextureRepeat(9, 9);

        //  Four containment walls with hazard trim rails.
        const wallH = 2.6;
        const wallT = 0.8;
        const half = 9;

        this.addStaticBox(0, wallH / 2, -half, 18.8, wallH, wallT, 'concrete').setTextureRepeat(9, 1);
        this.addStaticBox(0, wallH / 2, half, 18.8, wallH, wallT, 'concrete').setTextureRepeat(9, 1);
        this.addStaticBox(-half, wallH / 2, 0, wallT, wallH, 17.2, 'concrete').setTextureRepeat(9, 1);
        this.addStaticBox(half, wallH / 2, 0, wallT, wallH, 17.2, 'concrete').setTextureRepeat(9, 1);

        //  Decorative top trim along the perimeter walls.
        this.world.addBox(0, wallH + 0.12, -half, 18.9, 0.24, wallT + 0.1, 'hazard').setTextureRepeat(12, 1);
        this.world.addBox(0, wallH + 0.12, half, 18.9, 0.24, wallT + 0.1, 'hazard').setTextureRepeat(12, 1);
        this.world.addBox(-half, wallH + 0.12, 0, wallT + 0.1, 0.24, 17.2, 'hazard').setTextureRepeat(12, 1);
        this.world.addBox(half, wallH + 0.12, 0, wallT + 0.1, 0.24, 17.2, 'hazard').setTextureRepeat(12, 1);
    }

    addStaticBox (x, y, z, w, h, d, texture)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addBox(x, y, z, w, h, d, texture);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.6,
            restitution: 0.2
        });

        return mesh;
    }

    randomQuaternion ()
    {
        //  Uniform-ish random orientation from axis-angle.
        const ax = Phaser.Math.FloatBetween(-1, 1);
        const ay = Phaser.Math.FloatBetween(-1, 1);
        const az = Phaser.Math.FloatBetween(-1, 1);
        const len = Math.hypot(ax, ay, az) || 1;
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const s = Math.sin(angle / 2) / len;

        return [ ax * s, ay * s, az * s, Math.cos(angle / 2) ];
    }

    spawnShape (type, x, y, z)
    {
        const crashcat = this.crashcat;
        const quat = this.randomQuaternion();

        let mesh;
        let shape;

        if (type === 0)
        {
            //  Box
            const w = Phaser.Math.FloatBetween(0.9, 1.3);
            const h = Phaser.Math.FloatBetween(0.8, 1.2);
            const d = Phaser.Math.FloatBetween(0.9, 1.3);

            mesh = this.world.addBox(x, y, z, w, h, d, 'crate');
            shape = crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ], density: 1000 });
        }
        else if (type === 1)
        {
            //  Sphere
            const r = Phaser.Math.FloatBetween(0.48, 0.65);

            mesh = this.world.addSphere(x, y, z, r, 'panel', null, 16).setTint(0x6ad4ff);
            shape = crashcat.sphere.create({ radius: r, density: 1000 });
        }
        else if (type === 2)
        {
            //  Cylinder
            const r = Phaser.Math.FloatBetween(0.4, 0.52);
            const h = Phaser.Math.FloatBetween(1.0, 1.35);

            mesh = this.world.addCylinder(x, y, z, r, h, 'metal', null, 16).setTint(0xffcc5c);
            shape = crashcat.cylinder.create({ halfHeight: h / 2, radius: r, density: 1000 });
        }
        else if (type === 3)
        {
            //  Capsule: World3D container holding a central cylinder and two hemisphere caps.
            const r = 0.38;
            const cylH = 0.84;

            mesh = this.world.addContainer(x, y, z);

            const bodyMesh = this.world.addCylinder(0, 0, 0, r, cylH, 'hazard', null, 14).setTint(0xff786b);
            const topCap = this.world.addSphere(0, cylH / 2, 0, r, 'metal', null, 14).setTint(0xff786b);
            const botCap = this.world.addSphere(0, -cylH / 2, 0, r, 'metal', null, 14).setTint(0xff786b);

            mesh.add([ bodyMesh, topCap, botCap ]);

            shape = crashcat.capsule.create({ halfHeightOfCylinder: cylH / 2, radius: r, density: 1000 });
        }
        else
        {
            //  Convex-hull pyramid
            mesh = this.world.addMesh(x, y, z, 'pyramid', 'stone').setTint(0x6ee7a0);
            shape = crashcat.convexHull.create({ positions: this.pyramidHullPositions, density: 1000 });
        }

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape,
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            quaternion: quat,
            friction: 0.5,
            restitution: 0.3,
            linearDamping: 0.04,
            angularDamping: 0.04
        });

        mesh.setTransform(mesh.body.position, mesh.body.quaternion);

        this.moving.push(mesh);
    }

    spawnWave (count, startY)
    {
        //  Recycle oldest bodies when capping total count to keep 60 fps.
        while (this.moving.length + count > this.maxBodies && this.moving.length > 0)
        {
            const oldest = this.moving.shift();

            this.crashcat.rigidBody.remove(this.physicsWorld, oldest.body);
            oldest.destroy();
        }

        for (let i = 0; i < count; i++)
        {
            const type = this.shapeIndex % 5;

            this.shapeIndex++;

            const angle = i * 2.39996;
            const radius = Phaser.Math.FloatBetween(0.6, 6.2);
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const y = startY + (i * 0.32);

            this.spawnShape(type, x, y, z);
        }
    }

    resetShapes ()
    {
        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];

            this.crashcat.rigidBody.remove(this.physicsWorld, mesh.body);
            mesh.destroy();
        }

        this.moving.length = 0;
        this.shapeIndex = 0;

        this.spawnWave(35, 1.8);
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

        const physicsMs = performance.now() - start;

        let awake = 0;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
                awake++;
            }
        }

        this.label.setText([
            'Crashcat Shapes (Box, Sphere, Cylinder, Capsule, Convex Hull)',
            `Bodies: ${this.moving.length} (awake: ${awake}, sleeping: ${this.moving.length - awake})`,
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'Drag: orbit | Wheel: zoom | SPACE: drop wave | R: reset'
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
