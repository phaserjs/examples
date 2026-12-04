//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Five side-by-side vertical test bays showing crates and balls simulated
//  simultaneously under five different per-body gravityFactor values:
//    0.0  (Zero-G)  |  0.16 (Moon)  |  1.0 (Earth)  |  2.5 (Jupiter)  |  -0.4 (Anti-G)
//
//  Drag to orbit, wheel to zoom. Press SPACE to impulse all bodies, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('marble', 'office-marble.png');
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
        world.setAmbientColor(0x6e788e);
        world.setDirectionalLight(-0.35, -1, -0.5, 0xfff2e0, 1.15);
        world.setFog(0x3a344c, 38, 125);
        world.setShadows(34, 1024);

        this.world = world;

        //  Surrounding floor deck.
        world.addPlane(0, -0.02, 0, 120, 120, 'floor').setTextureRepeat(40);

        this.bays = [
            { name: 'Zero-G', factor: 0.0, tint: 0x58dcff },
            { name: 'Moon', factor: 0.16, tint: 0xc8d8f0 },
            { name: 'Earth', factor: 1.0, tint: 0x6ae088 },
            { name: 'Jupiter', factor: 2.5, tint: 0xffa450 },
            { name: 'Anti-G', factor: -0.4, tint: 0xe270ff }
        ];

        const bayWidth = 4.2;
        const bayHeight = 8.4;
        const bayDepth = 4.2;
        const totalWidth = bayWidth * this.bays.length;

        //  Shared floor and ceiling slabs enclosing all 5 bays.
        this.addStaticBox(0, -0.25, 0, totalWidth + 0.6, 0.5, bayDepth + 0.6, 'metal', 10, 2);
        this.addStaticBox(0, bayHeight + 0.25, 0, totalWidth + 0.6, 0.5, bayDepth + 0.6, 'metal', 10, 2);

        //  Invisible front containment glass (physics-only so camera has an unobstructed view).
        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ totalWidth / 2 + 0.3, bayHeight / 2 + 0.5, 0.15 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, bayHeight / 2, bayDepth / 2 + 0.15 ],
            friction: 0.1,
            restitution: 0.7
        });

        //  Build each bay's tinted back wall, floor pad, ceiling pad, and framing girders.
        for (let i = 0; i < this.bays.length; i++)
        {
            const bay = this.bays[i];
            const cx = (i - 2) * bayWidth;

            bay.cx = cx;

            //  Back wall (physics + tinted visual panel).
            const backMesh = this.addStaticBox(cx, bayHeight / 2, -bayDepth / 2 - 0.15, bayWidth - 0.08, bayHeight, 0.3, 'panel', 2, 4);
            backMesh.setTint(bay.tint);

            //  Color-coded floor and ceiling trim pads inside the bay.
            world.addBox(cx, 0.03, 0, bayWidth - 0.35, 0.06, bayDepth - 0.35, 'panel').setTint(bay.tint).setTextureRepeat(2, 2);
            world.addBox(cx, bayHeight - 0.03, 0, bayWidth - 0.35, 0.06, bayDepth - 0.35, 'panel').setTint(bay.tint).setTextureRepeat(2, 2);

            //  Top hazard fascia header bar.
            world.addBox(cx, bayHeight + 0.28, bayDepth / 2 + 0.12, bayWidth - 0.16, 0.36, 0.16, 'hazard').setTint(bay.tint).setTextureRepeat(3, 1);
        }

        //  Vertical divider walls between bays (6 walls for 5 bays).
        for (let i = 0; i <= this.bays.length; i++)
        {
            const wx = -totalWidth / 2 + i * bayWidth;

            //  Physics divider spans full depth; visual uses clean front + back girders so interior stays bright.
            crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.12, bayHeight / 2, bayDepth / 2 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: this.STATIC,
                position: [ wx, bayHeight / 2, 0 ],
                friction: 0.15,
                restitution: 0.7
            });

            world.addBox(wx, bayHeight / 2, -bayDepth / 2, 0.24, bayHeight, 0.28, 'girder').setTextureRepeat(1, 8);
            world.addBox(wx, bayHeight / 2, bayDepth / 2, 0.22, bayHeight, 0.22, 'girder').setTextureRepeat(1, 8);
            world.addBox(wx, 0.35, 0, 0.18, 0.7, bayDepth, 'metal').setTextureRepeat(3, 1);
            world.addBox(wx, bayHeight - 0.35, 0, 0.18, 0.7, bayDepth, 'metal').setTextureRepeat(3, 1);
        }

        this.items = [];
        this.spawnBayBodies();

        world.camera.setPosition(0, 5.2, 18.8);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 4.2, z: 0 },
            minPitch: -0.2,
            minDistance: 8,
            maxDistance: 42,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.impulseAll());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () => this.resetAll());
    }

    addStaticBox (x, y, z, w, h, d, key, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, key).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.3,
            restitution: 0.7
        });

        return mesh;
    }

    spawnBayBodies ()
    {
        const crashcat = this.crashcat;

        this.bays.forEach((bay, bi) =>
        {
            const cx = bay.cx;

            const specs = [
                { type: 'box', dx: -0.9, y: 5.4, dz: -0.5, size: 0.88, tex: 'crate', tint: 0xffffff, v: [ 0.9, 1.4, 0.6 ] },
                { type: 'box', dx: 0.85, y: 3.6, dz: 0.55, size: 0.82, tex: 'wood', tint: bay.tint, v: [ -0.8, 1.8, -0.5 ] },
                { type: 'sphere', dx: 0.8, y: 5.8, dz: -0.45, radius: 0.46, tex: 'hazard', tint: 0xffffff, v: [ -1.1, 1.0, 0.8 ] },
                { type: 'sphere', dx: -0.85, y: 3.2, dz: 0.6, radius: 0.44, tex: 'marble', tint: bay.tint, v: [ 1.0, 2.2, -0.7 ] }
            ];

            specs.forEach((sp, si) =>
            {
                const px = cx + sp.dx;
                const py = sp.y;
                const pz = sp.dz;
                let mesh;
                let shape;

                if (sp.type === 'box')
                {
                    mesh = this.world.addBox(px, py, pz, sp.size, sp.size, sp.size, sp.tex).setTint(sp.tint);
                    shape = crashcat.box.create({
                        halfExtents: [ sp.size / 2, sp.size / 2, sp.size / 2 ],
                        density: 500
                    });
                }
                else
                {
                    mesh = this.world.addSphere(px, py, pz, sp.radius, sp.tex, null, 16).setTint(sp.tint);
                    shape = crashcat.sphere.create({ radius: sp.radius, density: 500 });
                }

                const body = crashcat.rigidBody.create(this.physicsWorld, {
                    shape,
                    motionType: crashcat.MotionType.DYNAMIC,
                    objectLayer: this.MOVING,
                    position: [ px, py, pz ],
                    gravityFactor: bay.factor,
                    restitution: (sp.type === 'sphere') ? 0.84 : 0.72,
                    friction: 0.25,
                    linearDamping: 0.01,
                    angularDamping: 0.04
                });

                //  Give each body a lively starting drift/hop appropriate for its gravity bay.
                const initVy = (bay.factor < 0) ? 1.5 : (bay.factor === 0) ? ((si % 2 === 0) ? 1.6 : -1.5) : sp.v[1];

                crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ sp.v[0], initVy, sp.v[2] ]);
                crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 1.2 - si * 0.5, 1.5, -1.0 + bi * 0.3 ]);

                mesh.body = body;
                this.items.push({ mesh, body, bay, startPos: [ px, py, pz ], startVel: [ sp.v[0], initVy, sp.v[2] ] });
            });
        });
    }

    impulseAll ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        for (let i = 0; i < this.items.length; i++)
        {
            const item = this.items[i];
            const f = item.bay.factor;
            const mass = 1 / item.body.motionProperties.invMass;

            //  Launch upward in positive/zero gravity, or pull downward off the ceiling in anti-gravity.
            const vy = (f < 0) ? -6.5 : (f === 0) ? ((i % 2 === 0) ? 4.2 : -4.2) : 6.5 + f * 1.4;
            const vx = Math.cos(i * 1.7) * 3.0;
            const vz = Math.sin(i * 2.3) * 2.5;

            rb.wake(pw, item.body);
            rb.addImpulse(pw, item.body, [ vx * mass, vy * mass, vz * mass ]);
            rb.setAngularVelocity(pw, item.body, [ vx * 1.2, 2.5, vz * 1.2 ]);
        }
    }

    resetAll ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        for (let i = 0; i < this.items.length; i++)
        {
            const item = this.items[i];

            rb.setPosition(pw, item.body, item.startPos, true);
            rb.setQuaternion(pw, item.body, [ 0, 0, 0, 1 ], true);
            rb.setLinearVelocity(pw, item.body, item.startVel);
            rb.setAngularVelocity(pw, item.body, [ 1.0, 1.4, -0.8 ]);
            rb.wake(pw, item.body);
            item.mesh.setTransform(item.body.position, item.body.quaternion);
        }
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

        for (let i = 0; i < this.items.length; i++)
        {
            const item = this.items[i];

            if (!item.body.sleeping)
            {
                item.mesh.setTransform(item.body.position, item.body.quaternion);
                awake++;
            }
        }

        this.label.setText([
            'Crashcat: Gravity Factor (5 Test Bays)',
            '0.0 Zero-G | 0.16 Moon | 1.0 Earth | 2.5 Jupiter | -0.4 Anti-G',
            `Bodies: ${this.items.length} (${awake} awake) | Physics: ${physicsMs.toFixed(2)} ms`,
            'SPACE: Impulse all | R: Reset | Drag: Orbit'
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
