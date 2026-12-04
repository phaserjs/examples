//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Demonstrates mass properties and offsetCenterOfMass:
//  Back row: 5 bottom-weighted roly-poly (weeble) pillars built with
//  offsetCenterOfMass.create — flying spheres knock them sideways, yet their
//  low center of mass always rocks them smoothly back upright.
//  Front lane: heavy (8000 kg/m^3 steel) vs light (150 kg/m^3 wood) crates
//  colliding head-on in two parallel lanes.
//
//  Drag to orbit, wheel to zoom. SPACE nudges pillars & fires spheres, R resets.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('floor', 'tech-floor.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('panel', 'tech-panel.png');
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
        world.setAmbientColor(0x707a8a);
        world.setDirectionalLight(-0.45, -1, -0.35, 0xfff5e4, 1.15);
        world.setFog(0xa8cce6, 40, 128);
        world.setShadows(34, 1024);

        this.world = world;
        this.moving = [];
        this.weebles = [];
        this.spheres = [];
        this.laneCrates = [];
        this.maxSpheres = 14;
        this.volleyTimer = 0;

        //  Ground plane.
        world.addPlane(0, 0, 0, 140, 140, 'concrete').setTextureRepeat(44);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 70, 0.5, 70 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ],
            friction: 0.45,
            restitution: 0.25
        });

        //  Backstage platform pad for the 5 bottom-weighted roly-poly weeble pillars.
        world.addBox(0, 0.02, -2.6, 15.0, 0.04, 5.2, 'floor').setTextureRepeat(8, 3);
        this.addStaticBox(0, 0.45, -5.4, 15.4, 0.9, 0.4, 'girder', 12, 1);

        //  5 bottom-weighted roly-poly pillars built with offsetCenterOfMass.create.
        const capTints = [ 0x58e4ff, 0x6ef09a, 0xffe060, 0xff9450, 0xf072ff ];

        for (let i = 0; i < 5; i++)
        {
            const x = -5.6 + i * 2.8;
            const z = -2.4;
            const r = 0.55;
            const cylH = 1.8;

            //  Matching World3D capsule container (heavy dark metal base, hazard body, colored cap).
            const container = world.addContainer(x, 1.45, z);
            const bottomCap = world.addSphere(0, -cylH / 2, 0, r, 'metal', null, 16).setTint(0x3a4252);
            const bodyCyl = world.addCylinder(0, 0, 0, r, cylH, 'hazard', null, 18).setTint(capTints[i]);
            const topCap = world.addSphere(0, cylH / 2, 0, r, 'panel', null, 16).setTint(capTints[i]);

            container.add([ bottomCap, bodyCyl, topCap ]);

            //  Shift center of mass deep into the bottom hemisphere so it always tips back upright!
            const capsuleShape = crashcat.capsule.create({
                halfHeightOfCylinder: cylH / 2,
                radius: r,
                density: 1100
            });

            const offsetShape = crashcat.offsetCenterOfMass.create({
                shape: capsuleShape,
                offset: [ 0, -1.08, 0 ]
            });

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: offsetShape,
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ x, 1.45, z ],
                friction: 0.7,
                restitution: 0.25,
                linearDamping: 0.12,
                angularDamping: 0.28
            });

            container.body = body;
            this.moving.push(container);
            this.weebles.push({ mesh: container, body, startPos: [ x, 1.45, z ] });
        }

        //  Front Heavy-vs-Light crate collision lanes (z = +2.4 and z = +4.8).
        world.addBox(0, 0.02, 3.6, 15.6, 0.04, 4.6, 'floor').setTextureRepeat(10, 3);
        this.addStaticBox(0, 0.35, 1.2, 15.8, 0.7, 0.24, 'girder', 14, 1);
        this.addStaticBox(0, 0.35, 3.6, 15.8, 0.7, 0.24, 'girder', 14, 1);
        this.addStaticBox(0, 0.35, 6.0, 15.8, 0.7, 0.24, 'girder', 14, 1);
        this.addStaticBox(-7.8, 0.5, 3.6, 0.35, 1.0, 5.0, 'metal', 4, 1);
        this.addStaticBox(7.8, 0.5, 3.6, 0.35, 1.0, 5.0, 'metal', 4, 1);

        //  Lane A (z = 2.4): Heavy steel crate (8000 kg/m^3) plows into Light wood crate (150 kg/m^3).
        this.createLaneCrate(-5.2, 2.4, 8000, 'metal', 0x566a82, [ 8.2, 0, 0 ]);
        this.createLaneCrate(0.8, 2.4, 150, 'wood', 0xffe4b8, [ 0, 0, 0 ]);

        //  Lane B (z = 4.8): Light wood crate (150 kg/m^3) slams into Heavy steel crate (8000 kg/m^3).
        this.createLaneCrate(-5.2, 4.8, 150, 'wood', 0xffe4b8, [ 9.5, 0, 0 ]);
        this.createLaneCrate(0.8, 4.8, 8000, 'metal', 0x566a82, [ 0, 0, 0 ]);

        //  Launch initial spheres right away so the weebles wobble immediately on startup!
        this.fireSphereVolley();
        this.launchCollisionLanes();

        world.camera.setPosition(0.5, 9.2, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.4, z: 0.6 },
            minPitch: 0.1,
            minDistance: 7,
            maxDistance: 38,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.nudgeAndFire());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () => this.resetScene());
    }

    addStaticBox (x, y, z, w, h, d, key, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, key).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.15,
            restitution: 0.4
        });

        return mesh;
    }

    createLaneCrate (x, z, density, tex, tint, launchVel)
    {
        const size = 1.1;
        const mesh = this.world.addBox(x, size / 2 + 0.04, z, size, size, size, tex).setTint(tint);

        const body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ size / 2, size / 2, size / 2 ], density }),
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, size / 2 + 0.04, z ],
            friction: 0.08,
            restitution: 0.72,
            linearDamping: 0.12,
            angularDamping: 0.35
        });

        mesh.body = body;
        this.moving.push(mesh);
        this.laneCrates.push({ mesh, body, startPos: [ x, size / 2 + 0.04, z ], launchVel });
    }

    fireSphereVolley ()
    {
        const crashcat = this.crashcat;
        const targets = [ -5.6, -2.8, 0.0, 2.8, 5.6 ];

        for (let k = 0; k < 3; k++)
        {
            if (this.spheres.length >= this.maxSpheres)
            {
                const old = this.spheres.shift();
                const idx = this.moving.indexOf(old);

                if (idx !== -1)
                {
                    this.moving.splice(idx, 1);
                }

                crashcat.rigidBody.remove(this.physicsWorld, old.body);
                old.destroy();
            }

            const targetX = targets[(this.spheres.length + k * 2) % targets.length];
            const spawnX = targetX + (k - 1) * 0.25;
            const spawnY = 2.15 + (k % 2) * 0.22;
            const spawnZ = 0.6;
            const r = 0.36;

            const mesh = this.world.addSphere(spawnX, spawnY, spawnZ, r, 'crate', null, 14).setTint(0xff6840);
            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.sphere.create({ radius: r, density: 2600 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ spawnX, spawnY, spawnZ ],
                restitution: 0.55,
                friction: 0.35
            });

            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ (targetX - spawnX) * 2.5, 0.8, -11.5 ]);

            mesh.body = body;
            this.moving.push(mesh);
            this.spheres.push(mesh);
        }
    }

    launchCollisionLanes ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        for (let i = 0; i < this.laneCrates.length; i++)
        {
            const c = this.laneCrates[i];

            rb.setPosition(pw, c.body, c.startPos, true);
            rb.setQuaternion(pw, c.body, [ 0, 0, 0, 1 ], true);
            rb.setLinearVelocity(pw, c.body, c.launchVel);
            rb.setAngularVelocity(pw, c.body, [ 0, 0, 0 ]);
            rb.wake(pw, c.body);
            c.mesh.setTransform(c.body.position, c.body.quaternion);
        }
    }

    nudgeAndFire ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        //  Apply a top-heavy lateral impulse to every weeble pillar so they all rock dramatically.
        for (let i = 0; i < this.weebles.length; i++)
        {
            const w = this.weebles[i];
            const dir = (i % 2 === 0) ? 1 : -1;
            const pos = w.body.position;

            rb.wake(pw, w.body);
            rb.addImpulseAtPosition(pw, w.body, [ dir * 1900, 0, -900 ], [ pos[0], pos[1] + 0.9, pos[2] ]);
        }

        this.fireSphereVolley();
        this.launchCollisionLanes();
    }

    resetScene ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        for (let i = 0; i < this.weebles.length; i++)
        {
            const w = this.weebles[i];

            rb.setPosition(pw, w.body, w.startPos, true);
            rb.setQuaternion(pw, w.body, [ 0, 0, 0, 1 ], true);
            rb.setLinearVelocity(pw, w.body, [ 0, 0, 0 ]);
            rb.setAngularVelocity(pw, w.body, [ 0, 0, 0 ]);
            rb.wake(pw, w.body);
            w.mesh.setTransform(w.body.position, w.body.quaternion);
        }

        while (this.spheres.length > 0)
        {
            const s = this.spheres.pop();
            const idx = this.moving.indexOf(s);

            if (idx !== -1)
            {
                this.moving.splice(idx, 1);
            }

            rb.remove(pw, s.body);
            s.destroy();
        }

        this.fireSphereVolley();
        this.launchCollisionLanes();
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;

        //  Periodically lob a fresh pair of spheres to keep the roly-poly pillars lively.
        this.volleyTimer += dt;

        if (this.volleyTimer >= 4.2)
        {
            this.volleyTimer = 0;
            this.fireSphereVolley();
        }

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
            'Crashcat: Mass Properties & Offset Center of Mass',
            'Back: Roly-poly pillars (COM y=-1.08) | Front: 8000 vs 150 kg/m^3',
            `Bodies: ${this.moving.length} (${awake} awake) | Physics: ${physicsMs.toFixed(2)} ms`,
            'SPACE: Nudge & relaunch lanes | R: Reset | Drag: Orbit'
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
