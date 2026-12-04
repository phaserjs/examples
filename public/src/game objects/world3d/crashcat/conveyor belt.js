//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A 4-belt square factory conveyor loop powered by Crashcat contact callbacks
//  (onContactAdded and onContactPersisted). Whenever a crate touches a belt,
//  contactSettings.relativeLinearSurfaceVelocity is set to the belt's travel
//  velocity, pushing crates endlessly around the square loop while matching
//  World3D texture scrolling moves the belt surfaces visually in sync.
//
//  Drag to orbit, wheel to zoom. SPACE drops more crates, R resets the loop.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'industrial-floor.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', {
            font: '16px Courier',
            fill: '#ffffff'
        }).setDepth(1).setShadow(1, 1, '#000000', 2);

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

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x646c7c);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xffe4c4, 1.15);
        world.setFog(0x3a3244, 32, 110);
        world.setShadows(30, 1024);

        this.world = world;
        this.beltSpeed = 3.6;
        this.beltMeshes = [];
        this.beltVelocities = new Map();
        this.crates = [];
        this.maxCrates = 36;
        this.dropIndex = 0;

        //  Factory floor.
        world.addPlane(0, 0, 0, 120, 120, 'floor').setTextureRepeat(36);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 60, 0.5, 60 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ],
            friction: 0.6
        });

        //  Build the 4-belt square pinwheel conveyor loop (zero overlap, seamless corner handoff).
        const belts = [
            { x: -1.2, z: -4.6, yaw: 0, dir: [ 1, 0, 0 ], tex: 'hazard' },
            { x: 4.6, z: -1.2, yaw: -Math.PI / 2, dir: [ 0, 0, 1 ], tex: 'floor' },
            { x: 1.2, z: 4.6, yaw: Math.PI, dir: [ -1, 0, 0 ], tex: 'hazard' },
            { x: -4.6, z: 1.2, yaw: Math.PI / 2, dir: [ 0, 0, -1 ], tex: 'floor' }
        ];

        const beltLength = 9.2;
        const beltHeight = 0.7;
        const beltWidth = 2.4;

        belts.forEach(cfg =>
        {
            const quat = [ 0, Math.sin(cfg.yaw / 2), 0, Math.cos(cfg.yaw / 2) ];

            const mesh = world.addBox(cfg.x, beltHeight / 2, cfg.z, beltLength, beltHeight, beltWidth, cfg.tex)
                .setTextureRepeat(beltLength, 2);

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ beltLength / 2, beltHeight / 2, beltWidth / 2 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: [ cfg.x, beltHeight / 2, cfg.z ],
                quaternion: quat,
                friction: 0.9
            });

            mesh.setTransform(body.position, body.quaternion);

            this.beltMeshes.push(mesh);
            this.beltVelocities.set(body.id, [
                cfg.dir[0] * this.beltSpeed,
                0,
                cfg.dir[2] * this.beltSpeed
            ]);
        });

        //  Low-friction outer guard rails so crates glide cleanly around corners without falling off.
        this.addStaticBox(0, 0.78, -5.92, 12.08, 0.56, 0.24, 'girder', 12, 1, 0.05);
        this.addStaticBox(0, 0.78, 5.92, 12.08, 0.56, 0.24, 'girder', 12, 1, 0.05);
        this.addStaticBox(-5.92, 0.78, 0, 0.24, 0.56, 11.6, 'girder', 12, 1, 0.05);
        this.addStaticBox(5.92, 0.78, 0, 0.24, 0.56, 11.6, 'girder', 12, 1, 0.05);

        //  45-degree corner deflectors inside the outer corners to guide turns smoothly.
        const corners = [
            { x: 5.52, z: -5.52, yaw: Math.PI / 4 },
            { x: 5.52, z: 5.52, yaw: -Math.PI / 4 },
            { x: -5.52, z: 5.52, yaw: Math.PI / 4 },
            { x: -5.52, z: -5.52, yaw: -Math.PI / 4 }
        ];

        corners.forEach(c =>
        {
            const quat = [ 0, Math.sin(c.yaw / 2), 0, Math.cos(c.yaw / 2) ];
            const mesh = world.addBox(c.x, 0.85, c.z, 1.15, 0.52, 0.22, 'metal');

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.575, 0.26, 0.11 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: [ c.x, 0.85, c.z ],
                quaternion: quat,
                friction: 0.02
            });

            mesh.setTransform(body.position, body.quaternion);
        });

        //  Central factory island (also acts as the inner retaining wall for the conveyor loop).
        this.addStaticBox(0, 0.52, 0, 6.64, 1.04, 6.64, 'concrete', 4, 1, 0.05);
        world.addBox(0, 1.1, 0, 5.2, 0.16, 5.2, 'panel').setTextureRepeat(3, 3);
        world.addBox(0, 1.9, 0, 2.2, 1.5, 2.2, 'metal').setTextureRepeat(2, 1);
        world.addBox(0, 2.75, 0, 2.5, 0.22, 2.5, 'hazard').setTextureRepeat(3, 1);
        world.addCylinder(-2.0, 2.0, -2.0, 0.32, 1.8, 'girder', null, 12);
        world.addCylinder(2.0, 2.0, -2.0, 0.32, 1.8, 'girder', null, 12);
        world.addCylinder(-2.0, 2.0, 2.0, 0.32, 1.8, 'girder', null, 12);
        world.addCylinder(2.0, 2.0, 2.0, 0.32, 1.8, 'girder', null, 12);

        //  Contact listener that drives conveyor surface velocity on every touching crate.
        const applyBeltVelocity = (bodyA, bodyB, manifold, contactSettings) =>
        {
            const velA = this.beltVelocities.get(bodyA.id);
            const velB = this.beltVelocities.get(bodyB.id);

            if (velA)
            {
                contactSettings.relativeLinearSurfaceVelocity = [ -velA[0], -velA[1], -velA[2] ];
            }
            else if (velB)
            {
                contactSettings.relativeLinearSurfaceVelocity = [ velB[0], velB[1], velB[2] ];
            }
        };

        this.contactListener = {
            onContactAdded: applyBeltVelocity,
            onContactPersisted: applyBeltVelocity
        };

        this.spawnInitialCrates();

        world.camera.setPosition(11.5, 9.5, 13.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.0, z: 0 },
            minPitch: 0.1,
            minDistance: 6,
            maxDistance: 36,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.dropCratePair());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () => this.resetCrates());
    }

    addStaticBox (x, y, z, w, h, d, key, repX, repY, friction)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, key).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: friction
        });

        return mesh;
    }

    spawnCrate (x, y, z, size, tex, tint)
    {
        if (this.crates.length >= this.maxCrates)
        {
            const oldest = this.crates.shift();
            this.crashcat.rigidBody.remove(this.physicsWorld, oldest.body);
            oldest.destroy();
        }

        const mesh = this.world.addBox(x, y, z, size, size, size, tex).setTint(tint);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({
                halfExtents: [ size / 2, size / 2, size / 2 ],
                density: 600
            }),
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.85,
            restitution: 0.1,
            linearDamping: 0.04,
            angularDamping: 0.15
        });

        this.crates.push(mesh);

        return mesh;
    }

    spawnInitialCrates ()
    {
        const spots = [
            { x: -4.2, z: -4.6, size: 0.92, tex: 'crate', tint: 0xffffff },
            { x: -1.2, z: -4.6, size: 0.85, tex: 'wood', tint: 0xffe4b8 },
            { x: 1.8, z: -4.6, size: 0.95, tex: 'crate', tint: 0xd0f0ff },
            { x: 4.6, z: -3.2, size: 0.88, tex: 'wood', tint: 0xffffff },
            { x: 4.6, z: -0.2, size: 0.96, tex: 'crate', tint: 0xffe0a0 },
            { x: 4.6, z: 2.6, size: 0.84, tex: 'wood', tint: 0xf4d8c0 },
            { x: 2.8, z: 4.6, size: 0.92, tex: 'crate', tint: 0xffffff },
            { x: -0.2, z: 4.6, size: 0.86, tex: 'wood', tint: 0xffe8c0 },
            { x: -3.0, z: 4.6, size: 0.96, tex: 'crate', tint: 0xc8f4d8 },
            { x: -4.6, z: 2.8, size: 0.88, tex: 'wood', tint: 0xffffff },
            { x: -4.6, z: -0.2, size: 0.92, tex: 'crate', tint: 0xffd0c0 },
            { x: -4.6, z: -2.6, size: 0.85, tex: 'wood', tint: 0xffe0b0 }
        ];

        spots.forEach((s, i) =>
        {
            this.spawnCrate(s.x, 1.3 + (i % 3) * 0.25, s.z, s.size, s.tex, s.tint);
        });
    }

    dropCratePair ()
    {
        const dropZones = [
            [ -2.2, -4.6 ],
            [ 4.6, -1.8 ],
            [ 2.2, 4.6 ],
            [ -4.6, 1.8 ]
        ];
        const tints = [ 0xffffff, 0xc8f0ff, 0xffe0a0, 0xd4ffc8, 0xffd0c4 ];

        for (let k = 0; k < 2; k++)
        {
            const idx = (this.dropIndex + k * 2) % dropZones.length;
            const zone = dropZones[idx];
            const jitter = ((this.dropIndex + k) % 3 - 1) * 0.35;
            const size = 0.8 + ((this.dropIndex + k) % 3) * 0.1;
            const tex = ((this.dropIndex + k) % 2 === 0) ? 'crate' : 'wood';
            const tint = tints[(this.dropIndex + k) % tints.length];

            this.spawnCrate(zone[0] + jitter, 3.2 + k * 0.8, zone[1] - jitter, size, tex, tint);
        }

        this.dropIndex++;
    }

    resetCrates ()
    {
        this.crates.forEach(mesh =>
        {
            this.crashcat.rigidBody.remove(this.physicsWorld, mesh.body);
            mesh.destroy();
        });

        this.crates = [];
        this.spawnInitialCrates();
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, this.contactListener, dt);

        const physicsMs = performance.now() - start;

        //  Scroll each belt texture in sync with its physical surface velocity.
        const scroll = -(time / 1000) * this.beltSpeed;

        for (let i = 0; i < this.beltMeshes.length; i++)
        {
            this.beltMeshes[i].textureScrollX = scroll;
        }

        let awake = 0;

        for (let i = 0; i < this.crates.length; i++)
        {
            const mesh = this.crates[i];
            const body = mesh.body;

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
                awake++;
            }
        }

        this.label.setText([
            'Crashcat: Conveyor Belt Loop',
            `Crates: ${this.crates.length} (${awake} awake) | Belt speed: ${this.beltSpeed.toFixed(1)} m/s`,
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'SPACE: Drop more crates | R: Reset | Drag: Orbit'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
