//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Zero-gravity arena where 75 dynamic boxes, spheres, and cylinders are
//  continuously pulled by radial rigidBody.addForce toward a glowing central
//  core sphere. Press SPACE to unleash an outward shockwave burst.
//
//  Drag to orbit, wheel to zoom, SPACE for shockwave, R to re-scatter.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-night.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grid', 'neon-grid.png');
        this.load.image('tiles', 'office-tiles.png');
        this.load.image('marble', 'office-marble.png');
        this.load.image('wood', 'office-wood.png');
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

        //  Zero-gravity world: radial attraction is applied manually each step.
        settings.gravity = [ 0, 0, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x5c6b94);
        world.setDirectionalLight(-0.4, -0.8, -0.5, 0xdceeff, 1.15);
        world.setGlow(3.0, 1.5, 0.25);

        world.camera.setPosition(0, 5.5, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 0, z: 0 },
            minPitch: -1.35,
            maxPitch: 1.35,
            minDistance: 7,
            maxDistance: 36,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.moving = [];
        this.shockFlash = 0;
        this.burstCount = 0;

        //  Subtle distant grid plane for spatial orientation in zero-G.
        world.addPlane(0, -10.5, 0, 36, 36, 'grid').setTextureRepeat(12, 12).setTint(0x284066);

        //  Glowing central core sphere (static collider so bodies pack around it).
        const coreRadius = 1.75;

        this.coreMesh = world.addSphere(0, 0, 0, coreRadius, 'grid', null, 24).setLighting(false).setTint(0x40e8ff).setGlow(1.0);
        this.coreLight = world.addLight(0, 0, 0, 30, 0x40e0ff, 4.5);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius: coreRadius }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, 0, 0 ],
            friction: 0.35,
            restitution: 0.4
        });

        this.spawnCluster(75);

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-SPACE', () =>
        {
            this.triggerShockwave();
        });

        keyboard.on('keydown-R', () =>
        {
            this.resetCluster();
        });
    }

    spawnCluster (count)
    {
        const crashcat = this.crashcat;
        const boxTints = [ 0x38bdf8, 0x2dd4bf, 0x818cf8 ];
        const sphereTints = [ 0xf472b6, 0xc084fc, 0xfb7185 ];
        const cylTints = [ 0xfacc15, 0xfb923c, 0x4ade80 ];

        for (let i = 0; i < count; i++)
        {
            //  Fibonacci sphere distribution with shell radius between 3.6 and 8.4.
            const t = (i + 0.5) / count;
            const phi = Math.acos(1 - 2 * t);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;
            const rShell = 3.6 + ((i * 37) % 100) / 100 * 4.8;

            const x = Math.sin(phi) * Math.cos(theta) * rShell;
            const y = Math.cos(phi) * rShell;
            const z = Math.sin(phi) * Math.sin(theta) * rShell;

            const kind = i % 3;
            let mesh;
            let shape;

            if (kind === 0)
            {
                const s = Phaser.Math.FloatBetween(0.75, 1.15);

                mesh = this.world.addBox(x, y, z, s, s, s, 'tiles').setTint(boxTints[i % boxTints.length]);
                shape = crashcat.box.create({ halfExtents: [ s / 2, s / 2, s / 2 ], density: 1000 });
            }
            else if (kind === 1)
            {
                const r = Phaser.Math.FloatBetween(0.42, 0.62);

                mesh = this.world.addSphere(x, y, z, r, 'marble', null, 14).setTint(sphereTints[i % sphereTints.length]);
                shape = crashcat.sphere.create({ radius: r, density: 1000 });
            }
            else
            {
                const r = Phaser.Math.FloatBetween(0.36, 0.48);
                const h = Phaser.Math.FloatBetween(0.95, 1.3);

                mesh = this.world.addCylinder(x, y, z, r, h, 'wood', null, 14).setTint(cylTints[i % cylTints.length]);
                shape = crashcat.cylinder.create({ halfHeight: h / 2, radius: r, density: 1000 });
            }

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape,
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ x, y, z ],
                friction: 0.4,
                restitution: 0.35,
                linearDamping: 0.28,
                angularDamping: 0.18
            });

            //  Give each body a gentle tangential swirl so the cluster orbits as it pulls in.
            const swirl = 1.6;
            const horiz = Math.hypot(x, z) || 1;

            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [
                (-z / horiz) * swirl,
                Phaser.Math.FloatBetween(-0.6, 0.6),
                (x / horiz) * swirl
            ]);

            this.moving.push(mesh);
        }
    }

    triggerShockwave ()
    {
        const crashcat = this.crashcat;

        for (let i = 0; i < this.moving.length; i++)
        {
            const body = this.moving[i].body;
            const pos = body.position;
            const dist = Math.hypot(pos[0], pos[1], pos[2]) || 0.001;
            const invMass = body.motionProperties.invMass;
            const mass = (invMass > 0) ? (1 / invMass) : 1;

            //  Stronger outward kick for bodies closer to the core.
            const strength = (12 + 10 / Math.max(dist * 0.4, 1)) * mass;

            crashcat.rigidBody.addImpulse(this.physicsWorld, body, [
                (pos[0] / dist) * strength,
                (pos[1] / dist) * strength,
                (pos[2] / dist) * strength
            ]);

            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [
                Phaser.Math.FloatBetween(-4, 4),
                Phaser.Math.FloatBetween(-4, 4),
                Phaser.Math.FloatBetween(-4, 4)
            ]);
        }

        this.shockFlash = 1.0;
        this.burstCount++;
    }

    resetCluster ()
    {
        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];

            this.crashcat.rigidBody.remove(this.physicsWorld, mesh.body);
            mesh.destroy();
        }

        this.moving.length = 0;
        this.shockFlash = 0;

        this.spawnCluster(75);
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const crashcat = this.crashcat;

        //  Apply continuous radial pull toward the central core at (0, 0, 0).
        const pullAccel = 14.5;

        for (let i = 0; i < this.moving.length; i++)
        {
            const body = this.moving[i].body;
            const pos = body.position;
            const dist = Math.hypot(pos[0], pos[1], pos[2]);

            if (dist > 0.05)
            {
                const invMass = body.motionProperties.invMass;
                const mass = (invMass > 0) ? (1 / invMass) : 1;
                const forceMag = pullAccel * mass;

                crashcat.rigidBody.addForce(this.physicsWorld, body, [
                    (-pos[0] / dist) * forceMag,
                    (-pos[1] / dist) * forceMag,
                    (-pos[2] / dist) * forceMag
                ], true);
            }
        }

        const start = performance.now();

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsMs = performance.now() - start;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            mesh.setTransform(body.position, body.quaternion);
        }

        //  Animate the glowing central core and shockwave flash.
        this.coreMesh.rotationY = time * 0.0005;
        this.coreMesh.rotationX = time * 0.0003;

        if (this.shockFlash > 0)
        {
            this.shockFlash = Math.max(0, this.shockFlash - dt * 2.4);
        }

        const pulse = 0.85 + Math.sin(time * 0.004) * 0.15;

        if (this.shockFlash > 0.01)
        {
            this.coreMesh.setTint(0xffaa40).setGlow(1.0 + this.shockFlash * 0.8);
            this.coreLight.setColor(0xffaa40).setIntensity(4.5 + this.shockFlash * 4.0);
        }
        else
        {
            this.coreMesh.setTint(0x40e8ff).setGlow(pulse);
            this.coreLight.setColor(0x40e0ff).setIntensity(3.8 + pulse * 0.9);
        }

        this.label.setText([
            'Crashcat Zero-Gravity Cluster (75 Shapes)',
            `Radial pull: ${pullAccel.toFixed(1)} m/s^2 | Shockwaves: ${this.burstCount}`,
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'SPACE: shockwave burst | Drag: orbit | Wheel: zoom | R: reset'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
