//  A World3D has no physics of its own. This shows how to join it to a 3D
//  physics library: here Crashcat, a rigid body engine written in JavaScript
//  by Isaac Mason, which is loaded from the libs folder of the examples.
//
//  The physics library owns the bodies, and moves them. Each frame, the
//  position and rotation of each body is copied to its mesh, with
//  Mesh3D.setTransform, which takes them as arrays or as objects. A mesh has a
//  body property to keep its body in, which Phaser itself never reads.
//
//  Click to throw a ball at the crates.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat', { font: '16px Courier', fill: '#ffffff' }).setDepth(1);

        //  Crashcat is an ES module, so import it, then build the world.
        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    createWorld (crashcat)
    {
        //  The physics world. Bodies which move collide with each other, and with those which don't.

        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.MOVING);
        crashcat.enableCollision(settings, this.MOVING, this.STATIC);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.physicsWorld = crashcat.createWorld(settings);

        //  The World3D, which draws it.

        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x263238);
        world.setAmbientColor(0x707884);
        world.setDirectionalLight(-0.5, -1, -0.4, 0xffffff, 0.8);

        world.camera.setPosition(0, 5, 13).lookAt(0, 2, 0);

        this.world = world;

        //  The meshes which have a body that moves.
        this.moving = [];

        //  The floor, and a wall behind, which don't move.
        this.addBox(0, -0.5, 0, 24, 1, 24, 'tech-floor', false).setTextureRepeat(24);
        this.addBox(0, 3, -8, 24, 6, 1, 'industrial-concrete', false).setTextureRepeat(12, 3);

        //  A wall of crates.
        for (let y = 0; y < 7; y++)
        {
            for (let x = -4; x <= 4; x++)
            {
                this.addBox(x * 1.02 + ((y % 2) ? 0.5 : 0), 0.5 + y * 1.001, 0, 1, 1, 1, (y % 2) ? 'tech-crate' : 'castle-wood', true);
            }
        }

        this.input.on('pointerdown', pointer =>
        {
            //  A ray from the camera through the pointer. Throw the ball along it.
            const ray = world.getPointerRay(pointer);
            const origin = ray.origin;
            const direction = ray.direction;

            const ball = this.addBall(origin.x, origin.y, origin.z, 0.4);

            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, ball.body, [ direction.x * 35, direction.y * 35, direction.z * 35 ]);
        });
    }

    //  Adds a box to the World3D, with a body in the physics world.
    addBox (x, y, z, width, height, depth, frame, moves)
    {
        const crashcat = this.crashcat;

        const mesh = this.world.addBox(x, y, z, width, height, depth, 'retro', frame);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ width / 2, height / 2, depth / 2 ] }),
            motionType: (moves) ? crashcat.MotionType.DYNAMIC : crashcat.MotionType.STATIC,
            objectLayer: (moves) ? this.MOVING : this.STATIC,
            position: [ x, y, z ],
            friction: 0.6
        });

        if (moves)
        {
            this.moving.push(mesh);
        }

        return mesh;
    }

    //  Adds a ball to the World3D, with a body in the physics world.
    addBall (x, y, z, radius)
    {
        const crashcat = this.crashcat;

        const mesh = this.world.addSphere(x, y, z, radius, 'retro', 'industrial-hazard', 12);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius, density: 4000 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            restitution: 0.3
        });

        this.moving.push(mesh);

        return mesh;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, Math.min(delta, 33) / 1000);

        const physicsTime = performance.now() - start;

        //  Copy each body which is awake to its mesh. A mesh which doesn't
        //  change costs nothing to draw again.
        let awake = 0;

        this.moving.forEach(mesh =>
        {
            const body = mesh.body;

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);

                awake++;
            }
        });

        this.label.setText([
            `Bodies: ${this.moving.length}, of which ${awake} are awake`,
            `Physics step: ${physicsTime.toFixed(2)} ms`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
