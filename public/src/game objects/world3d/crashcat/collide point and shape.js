//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Spatial overlap queries without creating physics contact responses:
//  - crashcat.collideShape sweeps an orbiting translucent scanner sphere through
//    40 dynamic boxes and spheres, tinting overlapping bodies bright cyan.
//  - crashcat.collidePoint probes a moving central point sensor, tinting any
//    body containing that exact point bright lime (yellow when both overlap).
//
//  Press SPACE to toss all bodies, P to pause the scanners, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('wall', 'industrial-concrete.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('marble', 'office-marble.png');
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

        //  Filter spatial queries so only MOVING bodies are highlighted (ignoring floor and walls).
        this.queryFilter = crashcat.filter.create(settings.layers);
        crashcat.filter.disableObjectLayer(this.queryFilter, settings.layers, this.STATIC);

        this.pointSettings = crashcat.createDefaultCollidePointSettings();
        this.shapeSettings = crashcat.createDefaultCollideShapeSettings();

        const world = this.add.world3D(400, 300, 800, 600);

        world.setSky('sky');
        world.setAmbientColor(0x5a647a);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xffe8d0, 1.0);
        world.setShadows(36, 1024);
        world.setGlow(2.2, 1.2, 0.25);

        world.camera.setPosition(0, 11, 14.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.3, z: 0 },
            minPitch: 0.1,
            minDistance: 6,
            maxDistance: 32,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.dynamicBodies = [];
        this.bodyMap = new Map();

        //  Arena floor and low perimeter walls to keep the 40 bodies inside the scan zone.
        this.addStaticBox(0, -0.5, 0, 22, 1, 22, 'floor', 11, 11);
        this.addStaticBox(0, 0.8, -6.8, 14, 1.6, 0.5, 'wall', 7, 1);
        this.addStaticBox(0, 0.8, 6.8, 14, 1.6, 0.5, 'wall', 7, 1);
        this.addStaticBox(-6.8, 0.8, 0, 0.5, 1.6, 13.2, 'wall', 7, 1);
        this.addStaticBox(6.8, 0.8, 0, 0.5, 1.6, 13.2, 'wall', 7, 1);

        //  Spawn 40 dynamic boxes and spheres spread across the arena.
        const boxTextures = [ 'crate', 'panel', 'wood' ];
        const sphereTextures = [ 'metal', 'marble', 'wall' ];

        for (let i = 0; i < 40; i++)
        {
            const angle = i * 2.39996;
            const ring = 0.6 + Math.sqrt(i / 40) * 5.0;
            const x = Math.cos(angle) * ring;
            const z = Math.sin(angle) * ring;
            const y = 0.9 + (i % 5) * 0.95;

            if (i % 2 === 0)
            {
                const size = 0.85 + (i % 3) * 0.18;
                this.addDynamicBox(x, y, z, size, boxTextures[(i / 2) % boxTextures.length]);
            }
            else
            {
                const radius = 0.45 + (i % 3) * 0.1;
                this.addDynamicSphere(x, y, z, radius, sphereTextures[Math.floor(i / 2) % sphereTextures.length]);
            }
        }

        //  Orbiting translucent scanner sphere for collideShape.
        this.scannerRadius = 2.35;
        this.scannerShape = crashcat.sphere.create({ radius: this.scannerRadius });

        this.scannerMesh = world.addSphere(0, 2, 0, this.scannerRadius, null, null, 20)
            .setTint(0x20e8ff)
            .setAlpha(0.26)
            .setLighting(false)
            .setGlow(0.7);

        this.scannerCore = world.addSphere(0, 2, 0, 0.22, null, null, 12)
            .setTint(0x80ffff)
            .setLighting(false)
            .setGlow(1.2);

        this.scannerLight = world.addLight(0, 2, 0, 9, 0x20e8ff, 2.0).startFollow(this.scannerMesh);

        //  Central moving point sensor for collidePoint.
        this.pointBeacon = world.addSphere(0, 1.0, 0, 0.3, null, null, 14)
            .setTint(0x50ff30)
            .setLighting(false)
            .setGlow(1.3);

        this.pointNeedle = world.addCylinder(0, 1.0, 0, 0.045, 3.6, null, null, 8)
            .setTint(0x70ff60)
            .setAlpha(0.75)
            .setLighting(false)
            .setGlow(0.95);

        this.pointRingX = world.addBox(0, 1.0, 0, 1.1, 0.06, 0.06)
            .setTint(0x70ff60)
            .setLighting(false)
            .setGlow(0.95);

        this.pointRingZ = world.addBox(0, 1.0, 0, 0.06, 0.06, 1.1)
            .setTint(0x70ff60)
            .setLighting(false)
            .setGlow(0.95);

        this.pointLight = world.addLight(0, 1.2, 0, 7, 0x50ff40, 2.0).startFollow(this.pointBeacon);

        this.paused = false;
        this.scanTime = 0.25;

        //  Controls.
        this.input.keyboard.addKey('SPACE').on('down', () => this.tossBodies());
        this.input.keyboard.addKey('P').on('down', () =>
        {
            this.paused = !this.paused;
        });
        this.input.keyboard.addKey('R').on('down', () => this.resetBodies());
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.55
        });

        return mesh;
    }

    addDynamicBox (x, y, z, size, texture)
    {
        const mesh = this.world.addBox(x, y, z, size, size, size, texture);

        const body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ size / 2, size / 2, size / 2 ], density: 900 }),
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.5,
            restitution: 0.3
        });

        const entry = { mesh, body, home: [ x, y, z ] };
        this.dynamicBodies.push(entry);
        this.bodyMap.set(body.id, entry);
    }

    addDynamicSphere (x, y, z, radius, texture)
    {
        const mesh = this.world.addSphere(x, y, z, radius, texture, null, 14);

        const body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.sphere.create({ radius, density: 1000 }),
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.4,
            restitution: 0.45
        });

        const entry = { mesh, body, home: [ x, y, z ] };
        this.dynamicBodies.push(entry);
        this.bodyMap.set(body.id, entry);
    }

    tossBodies ()
    {
        const crashcat = this.crashcat;

        this.dynamicBodies.forEach(entry =>
        {
            const p = entry.body.position;
            const inwardX = -p[0] * 0.45 + (Math.random() - 0.5) * 3.5;
            const inwardZ = -p[2] * 0.45 + (Math.random() - 0.5) * 3.5;
            const upY = 4.5 + Math.random() * 4.5;

            crashcat.rigidBody.wake(this.physicsWorld, entry.body);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ inwardX, upY, inwardZ ]);
        });
    }

    resetBodies ()
    {
        const crashcat = this.crashcat;

        this.dynamicBodies.forEach(entry =>
        {
            crashcat.rigidBody.setPosition(this.physicsWorld, entry.body, entry.home, true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
        });
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const crashcat = this.crashcat;

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        if (!this.paused)
        {
            this.scanTime += dt;
        }

        //  Sync all 40 physics bodies to World3D meshes and clear tint.
        for (let i = 0; i < this.dynamicBodies.length; i++)
        {
            const entry = this.dynamicBodies[i];

            entry.mesh.setTransform(entry.body.position, entry.body.quaternion);
            entry.mesh.setTint(0xffffff);
        }

        //  Move the orbiting scanner sphere and central point sensor on opposite phases.
        const t = this.scanTime;
        const scanPos = [
            Math.cos(t * 0.75) * 4.0,
            1.4 + Math.sin(t * 1.5) * 0.6,
            Math.sin(t * 0.75) * 4.0
        ];

        const pointPos = [
            -Math.cos(t * 0.95) * 2.0,
            0.55 + Math.abs(Math.sin(t * 1.6)) * 0.6,
            -Math.sin(t * 1.15) * 1.8
        ];

        this.scannerMesh.setPosition(scanPos[0], scanPos[1], scanPos[2]);
        this.scannerCore.setPosition(scanPos[0], scanPos[1], scanPos[2]);

        this.pointBeacon.setPosition(pointPos[0], pointPos[1], pointPos[2]);
        this.pointNeedle.setPosition(pointPos[0], pointPos[1], pointPos[2]);
        this.pointRingX.setPosition(pointPos[0], pointPos[1], pointPos[2]);
        this.pointRingZ.setPosition(pointPos[0], pointPos[1], pointPos[2]);

        //  1. collideShape query for the orbiting translucent scanner sphere.
        const shapeCollector = crashcat.createAllCollideShapeCollector();

        crashcat.collideShape(
            this.physicsWorld,
            shapeCollector,
            this.shapeSettings,
            this.scannerShape,
            scanPos,
            [ 0, 0, 0, 1 ],
            [ 1, 1, 1 ],
            this.queryFilter
        );

        const shapeHitIds = new Set();

        for (let i = 0; i < shapeCollector.hits.length; i++)
        {
            const bodyId = shapeCollector.hits[i].bodyIdB;

            if (this.bodyMap.has(bodyId))
            {
                shapeHitIds.add(bodyId);
                this.bodyMap.get(bodyId).mesh.setTint(0x30f4ff);
            }
        }

        //  2. collidePoint query for the central point sensor.
        const pointCollector = crashcat.createAllCollidePointCollector();

        crashcat.collidePoint(
            this.physicsWorld,
            pointCollector,
            this.pointSettings,
            pointPos,
            this.queryFilter
        );

        const pointHitIds = new Set();

        for (let i = 0; i < pointCollector.hits.length; i++)
        {
            const bodyId = pointCollector.hits[i].bodyIdB;

            if (this.bodyMap.has(bodyId))
            {
                pointHitIds.add(bodyId);
                //  Highlight bright yellow if hit by both queries, bright lime if point-only.
                const tint = (shapeHitIds.has(bodyId)) ? 0xffff40 : 0x50ff30;
                this.bodyMap.get(bodyId).mesh.setTint(tint);
            }
        }

        //  Pulse scanner alpha gently when overlapping bodies.
        this.scannerMesh.setAlpha((shapeHitIds.size > 0) ? 0.34 : 0.2);
        this.pointBeacon.setTint((pointHitIds.size > 0) ? 0xd8ff40 : 0x50ff40);

        this.label.setText([
            'Crashcat: Collide Point & Collide Shape',
            `Bodies: ${this.dynamicBodies.length} | Shape Overlaps (cyan): ${shapeHitIds.size} | Point Hits (lime): ${pointHitIds.size}`,
            'SPACE: Toss bodies | P: Pause scanners | R: Reset | Drag: Orbit'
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
