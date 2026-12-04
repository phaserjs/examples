//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Click any point on the tall stacked monoliths or hanging crates to cast a
//  Crashcat ray and apply rigidBody.addImpulseAtPosition right at the exact
//  hit corner, spinning and toppling the target with realistic torque.
//
//  Auto-fires off-center demo kicks until you click. Drag to orbit, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'industrial-floor.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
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

    quatFromUpToDir (dx, dy, dz)
    {
        if (dy > 0.9999)
        {
            return [ 0, 0, 0, 1 ];
        }

        if (dy < -0.9999)
        {
            return [ 1, 0, 0, 0 ];
        }

        const ax = dz;
        const az = -dx;
        const w = 1 + dy;
        const invLen = 1 / Math.hypot(ax, az, w);

        return [ ax * invLen, 0, az * invLen, w * invLen ];
    }

    transformLocalPoint (body, lx, ly, lz)
    {
        const q = body.quaternion;
        const x = q[0];
        const y = q[1];
        const z = q[2];
        const w = q[3];
        const tx = 2 * (y * lz - z * ly);
        const ty = 2 * (z * lx - x * lz);
        const tz = 2 * (x * ly - y * lx);

        return [
            body.position[0] + lx + w * tx + (y * tz - z * ty),
            body.position[1] + ly + w * ty + (z * tx - x * tz),
            body.position[2] + lz + w * tz + (x * ty - y * tx)
        ];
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
        this.queryFilter = crashcat.filter.create(settings.layers);
        this.raySettings = crashcat.createDefaultCastRaySettings();

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6c768a);
        world.setDirectionalLight(-0.5, -1, -0.45, 0xfff4e0, 1.05);
        world.setShadows(40, 1024);
        world.setGlow(2.6, 1.5, 0.25);

        world.camera.setPosition(0, 6.2, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 3.4, z: 0 },
            minPitch: 0.05,
            maxPitch: 1.35,
            minDistance: 7,
            maxDistance: 34,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        //  Floor and overhead steel gantry beam for hanging crates.
        this.addStaticBox(0, -0.5, 0, 34, 1, 34, 'floor', 16, 16);
        const gantry = this.addStaticBox(0, 9.2, 0, 13.6, 0.55, 0.7, 'girder', 6, 1);

        this.addStaticBox(-6.5, 4.6, 0, 0.65, 9.2, 0.7, 'girder', 1, 5);
        this.addStaticBox(6.5, 4.6, 0, 0.65, 9.2, 0.7, 'girder', 1, 5);

        this.moving = [];
        this.ropes = [];
        this.bodyMap = new Map();

        //  Three hanging crates suspended from the overhead gantry via distanceConstraint.
        const crateXs = [ -3.6, 0, 3.6 ];
        const crateTints = [ 0xffb347, 0x70d6ff, 0xa8e6cf ];

        for (let i = 0; i < crateXs.length; i++)
        {
            const cx = crateXs[i];
            const cy = 5.3;
            const size = 1.35;
            const mesh = this.addDynamicBox(cx, cy, 0, size, size, size, 'crate', 650, crateTints[i], `Hanging Crate ${i + 1}`);

            const anchorPoint = [ cx, 8.92, 0 ];
            const attachOffsetY = size * 0.5;
            const ropeLength = anchorPoint[1] - (cy + attachOffsetY);

            crashcat.distanceConstraint.create(this.physicsWorld, {
                bodyIdA: gantry.body.id,
                bodyIdB: mesh.body.id,
                pointA: anchorPoint,
                pointB: [ cx, cy + attachOffsetY, 0 ],
                minDistance: 0,
                maxDistance: ropeLength
            });

            const ropeMesh = world.addCylinder(cx, 7.4, 0, 0.045, ropeLength, 'metal', null, 8).setTint(0xd8e0ec);

            this.ropes.push({
                mesh: ropeMesh,
                anchor: anchorPoint,
                body: mesh.body,
                localY: attachOffsetY
            });
        }

        //  Tall stacked monoliths placed around the floor in front and behind the gantry.
        const monolithConfigs = [
            { x: -4.2, z: 3.4, tiers: 3, w: 1.0, h: 1.85, d: 0.9, tex: 'stone', tint: 0xd8dce4, name: 'Left Monolith' },
            { x: 0, z: 3.8, tiers: 4, w: 1.15, h: 1.55, d: 1.0, tex: 'wood', tint: 0xe6c8a0, name: 'Center Tower' },
            { x: 4.2, z: 3.4, tiers: 3, w: 1.0, h: 1.85, d: 0.9, tex: 'stone', tint: 0xd0d8e8, name: 'Right Monolith' },
            { x: -2.4, z: -3.2, tiers: 3, w: 1.1, h: 1.9, d: 0.9, tex: 'stone', tint: 0xc2ccd8, name: 'Rear Left Pillar' },
            { x: 2.4, z: -3.2, tiers: 3, w: 1.1, h: 1.9, d: 0.9, tex: 'stone', tint: 0xc2ccd8, name: 'Rear Right Pillar' }
        ];

        for (let m = 0; m < monolithConfigs.length; m++)
        {
            const cfg = monolithConfigs[m];

            for (let t = 0; t < cfg.tiers; t++)
            {
                const y = cfg.h * 0.5 + t * (cfg.h + 0.004);

                this.addDynamicBox(cfg.x, y, cfg.z, cfg.w, cfg.h, cfg.d, cfg.tex, 700, cfg.tint, `${cfg.name} #${t + 1}`);
            }
        }

        //  Glowing impact marker sphere + point light showing exact hit position.
        this.impactMarker = world.addSphere(0, -10, 0, 0.24, null, null, 12)
            .setLighting(false)
            .setTint(0xff6b35)
            .setGlow(1)
            .setVisible(false);

        this.impactLight = world.addLight(0, -10, 0, 8, 0xff8030, 0);
        this.impactFade = 0;
        this.lastHitInfo = 'Auto-demo active (click any body to take over)';
        this.hitsCount = 0;
        this.userClicked = false;

        //  Auto-demo kicks start quickly at 0.45s so action is visible right away.
        this.demoTimer = 0.45;
        this.demoIndex = 0;

        //  Distinguish quick clicks from orbit drags by tracking pointerdown position.
        this.pointerDownPos = { x: 0, y: 0 };

        this.input.on('pointerdown', pointer =>
        {
            this.pointerDownPos.x = pointer.x;
            this.pointerDownPos.y = pointer.y;
        });

        this.input.on('pointerup', pointer =>
        {
            if (pointer.rightButtonReleased())
            {
                return;
            }

            const dist = Math.hypot(pointer.x - this.pointerDownPos.x, pointer.y - this.pointerDownPos.y);

            if (dist < 6)
            {
                this.userClicked = true;
                this.firePointerImpulse(pointer);
            }
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.fireDemoImpulse();
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetBodies();
        });
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.7,
            restitution: 0.15
        });

        return mesh;
    }

    addDynamicBox (x, y, z, w, h, d, texture, density, tint, label)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTint(tint);

        const body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ], density }),
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.55,
            restitution: 0.2,
            linearDamping: 0.05,
            angularDamping: 0.05
        });

        mesh.body = body;
        mesh.label = label;
        mesh.halfExtents = [ w / 2, h / 2, d / 2 ];
        mesh.startPos = [ x, y, z ];
        mesh.setTransform(body.position, body.quaternion);

        this.moving.push(mesh);
        this.bodyMap.set(body.id, mesh);

        return mesh;
    }

    applyCornerImpulse (body, mesh, hitPoint, dirX, dirY, dirZ)
    {
        const invMass = (body.motionProperties) ? body.motionProperties.invMass : 0;
        const mass = (invMass > 0) ? (1 / invMass) : 500;
        const speedKick = 11.5;

        const impulse = [
            dirX * mass * speedKick,
            dirY * mass * speedKick + mass * 2.2,
            dirZ * mass * speedKick
        ];

        this.crashcat.rigidBody.addImpulseAtPosition(this.physicsWorld, body, impulse, hitPoint);

        this.impactMarker.setPosition(hitPoint[0], hitPoint[1], hitPoint[2]).setVisible(true).setScale(1.3);
        this.impactLight.setPosition(hitPoint[0], hitPoint[1], hitPoint[2]);
        this.impactFade = 1.0;

        this.hitsCount++;

        const name = (mesh) ? mesh.label : 'Body';

        this.lastHitInfo = `Hit ${name} at (${hitPoint[0].toFixed(1)}, ${hitPoint[1].toFixed(1)}, ${hitPoint[2].toFixed(1)})`;
    }

    firePointerImpulse (pointer)
    {
        const ray = this.world.getPointerRay(pointer);
        const origin = [ ray.origin.x, ray.origin.y, ray.origin.z ];
        const dir = [ ray.direction.x, ray.direction.y, ray.direction.z ];
        const maxDist = 80;

        const collector = this.crashcat.createClosestCastRayCollector();

        this.crashcat.castRay(this.physicsWorld, collector, this.raySettings, origin, dir, maxDist, this.queryFilter);

        if (collector.hit.status === this.crashcat.CastRayStatus.COLLIDING)
        {
            const hitBody = this.crashcat.rigidBody.get(this.physicsWorld, collector.hit.bodyIdB);

            if (hitBody && hitBody.motionType === this.crashcat.MotionType.DYNAMIC)
            {
                const dist = collector.hit.fraction * maxDist;
                const hitPoint = [
                    origin[0] + dir[0] * dist,
                    origin[1] + dir[1] * dist,
                    origin[2] + dir[2] * dist
                ];

                this.applyCornerImpulse(hitBody, this.bodyMap.get(hitBody.id), hitPoint, dir[0], dir[1], dir[2]);
            }
        }
    }

    fireDemoImpulse ()
    {
        //  Cycle through hanging crates and upper monolith corners for lively demo spins.
        const demoTargets = [ 1, 0, 2, 6, 9, 12 ];
        const targetIndex = demoTargets[this.demoIndex % demoTargets.length];
        const mesh = this.moving[targetIndex % this.moving.length];

        this.demoIndex++;

        if (!mesh)
        {
            return;
        }

        const body = mesh.body;
        const he = mesh.halfExtents;
        const side = (this.demoIndex % 2 === 0) ? 0.85 : -0.85;
        const hitPoint = this.transformLocalPoint(body, he[0] * side, he[1] * 0.72, he[2] * 0.9);

        const cam = this.world.camera;
        const dx = hitPoint[0] - cam.x;
        const dy = hitPoint[1] - cam.y;
        const dz = hitPoint[2] - cam.z;
        const len = Math.hypot(dx, dy, dz) || 1;

        this.applyCornerImpulse(body, mesh, hitPoint, dx / len, dy / len, dz / len);
    }

    resetBodies ()
    {
        const crashcat = this.crashcat;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            crashcat.rigidBody.setTransform(this.physicsWorld, body, mesh.startPos, [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            mesh.setTransform(body.position, body.quaternion);
        }

        this.impactMarker.setVisible(false);
        this.impactFade = 0;
        this.demoTimer = 0.7;
    }

    updateRopes ()
    {
        for (let i = 0; i < this.ropes.length; i++)
        {
            const rope = this.ropes[i];
            const top = this.transformLocalPoint(rope.body, 0, rope.localY, 0);
            const ax = rope.anchor[0];
            const ay = rope.anchor[1];
            const az = rope.anchor[2];
            const dx = top[0] - ax;
            const dy = top[1] - ay;
            const dz = top[2] - az;
            const len = Math.hypot(dx, dy, dz) || 0.01;

            const quat = this.quatFromUpToDir(dx / len, dy / len, dz / len);

            rope.mesh.setSize(0.09, len, 0.09);
            rope.mesh.setTransform([ (ax + top[0]) * 0.5, (ay + top[1]) * 0.5, (az + top[2]) * 0.5 ], quat);
        }
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;

        if (!this.userClicked)
        {
            this.demoTimer -= dt;

            if (this.demoTimer <= 0)
            {
                this.fireDemoImpulse();
                this.demoTimer = 1.65;
            }
        }

        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const stepMs = performance.now() - start;

        let awake = 0;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];

            if (!mesh.body.sleeping)
            {
                mesh.setTransform(mesh.body.position, mesh.body.quaternion);
                awake++;
            }
        }

        this.updateRopes();

        //  Pulse and fade the glowing impact marker after each strike.
        if (this.impactFade > 0)
        {
            this.impactFade = Math.max(0, this.impactFade - dt * 1.15);

            const scale = 0.6 + this.impactFade * 0.85;

            this.impactMarker.setScale(scale).setGlow(this.impactFade * 1.1);
            this.impactLight.intensity = this.impactFade * 2.6;

            if (this.impactFade <= 0.01)
            {
                this.impactMarker.setVisible(false);
            }
        }

        this.label.setText([
            'Crashcat: Add Impulse at Position',
            `Bodies: ${this.moving.length} (${awake} awake) | Hits: ${this.hitsCount} | Step: ${stepMs.toFixed(2)} ms`,
            this.lastHitInfo,
            'Click any corner: apply impulse | Drag: orbit | SPACE: demo hit | R: reset'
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
