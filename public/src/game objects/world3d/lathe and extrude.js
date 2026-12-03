//  Two ways to make a shape from an outline, with no list of triangles.
//
//  World3D.createLathe turns an outline around the y axis, as a potter's wheel
//  does. Each point of it is a distance from the axis, and a height. The back
//  row was made with it: a goblet, a vase, a column, a pawn and a bell.
//
//  World3D.createExtrude gives a flat shape a depth. The front row was made
//  with it: a star, an arrow, a gear with a hole through it, an arch and a
//  ramp.
//
//  Each geometry is kept under a key, and passed to addMesh. Meshes which
//  share one, and a texture, are still a single draw call.
//
//  F changes between smooth and flat shading. A flat geometry has a normal for
//  each face, so the light picks out every one, as on a low polygon model.
//  World3D.createFlatGeometry makes one from any geometry, and the built-in
//  shapes have one each: the shapes at the back are 'sphere10flat',
//  'cylinder8flat', 'cone8flat' and 'sphere6flat'.
//
//  Drag to turn the camera, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'office-marble.png');
        this.load.image('stone', 'castle-marble.png');
        this.load.image('wood', 'castle-wood.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x5a6478);
        world.setDirectionalLight(-0.5, -1, -0.4, 0xfff2dc, 1.1);
        world.setShadows(24, 2048);

        world.addPlane(0, 0, 0, 60, 60, 'floor').setTextureRepeat(20).setReflection(0.15);

        //  The outlines to turn: pairs of a distance from the axis, and a height.
        //  One which starts or ends on the axis, at 0, is closed at that end.
        const lathes = {
            goblet: [ 0, 0, 0.55, 0, 0.5, 0.08, 0.12, 0.16, 0.08, 0.9, 0.5, 1.3, 0.62, 1.9, 0.56, 1.9, 0.44, 1.35, 0, 1.0 ],
            vase: [ 0, 0, 0.4, 0, 0.75, 0.5, 0.8, 0.95, 0.5, 1.5, 0.3, 1.8, 0.42, 2.1, 0.36, 2.1, 0.24, 1.8, 0, 1.75 ],
            column: [ 0, 0, 0.7, 0, 0.7, 0.2, 0.5, 0.3, 0.42, 2.2, 0.5, 2.3, 0.7, 2.4, 0.7, 2.6, 0, 2.6 ],
            pawn: [ 0, 0, 0.6, 0, 0.62, 0.15, 0.36, 0.3, 0.2, 0.9, 0.36, 1.0, 0.2, 1.1, 0.33, 1.3, 0.38, 1.5, 0.3, 1.72, 0.14, 1.84, 0, 1.87 ],
            bell: [ 0.7, 0, 0.62, 0.2, 0.45, 0.7, 0.36, 1.1, 0.2, 1.35, 0, 1.42 ]
        };

        //  The shapes to give a depth: pairs of x and y, in either direction.
        const star = [];
        const gear = [];

        for (let i = 0; i < 10; i++)
        {
            const angle = i / 10 * Math.PI * 2 + Math.PI / 2;
            const radius = (i % 2) ? 0.42 : 1;

            star.push(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }

        for (let i = 0; i < 48; i++)
        {
            const angle = i / 48 * Math.PI * 2;
            const radius = (i % 4 < 2) ? 1 : 0.78;

            gear.push(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }

        const circle = (radius, x, y) =>
        {
            const points = [];

            for (let i = 0; i < 20; i++)
            {
                points.push(x + Math.cos(i / 20 * Math.PI * 2) * radius, y + Math.sin(i / 20 * Math.PI * 2) * radius);
            }

            return points;
        };

        const arch = [ -1.2, 0, -0.7, 0 ];

        for (let i = 0; i <= 12; i++)
        {
            const angle = Math.PI - i / 12 * Math.PI;

            arch.push(Math.cos(angle) * 0.7, 1 + Math.sin(angle) * 0.7);
        }

        arch.push(0.7, 0, 1.2, 0, 1.2, 2.2, -1.2, 2.2);

        const extrudes = {
            star: { points: star, depth: 0.4 },
            arrow: { points: [ -1, -0.3, 0.2, -0.3, 0.2, -0.7, 1, 0, 0.2, 0.7, 0.2, 0.3, -1, 0.3 ], depth: 0.4 },
            gear: { points: gear, depth: 0.5, holes: [ circle(0.32, 0, 0) ] },
            arch: { points: arch, depth: 0.8 },
            ramp: { points: [ -1.2, 0, 1.2, 0, 1.2, 1.2 ], depth: 1.6 }
        };

        this.meshes = [];

        Object.keys(lathes).forEach((key, i) =>
        {
            //  A smooth geometry, and a flat one, of each.
            world.createLathe(key, lathes[key], 24);
            world.createLathe(key + '-flat', lathes[key], 10, false);

            const mesh = world.addMesh(-6 + i * 3, 0, -2.5, key, 'stone');

            //  Every other one is polished brass: a tint, and a reflection of the sky.
            mesh.setReflection((i % 2) ? 0.1 : 0.5).setTint((i % 2) ? 0xffffff : 0xffc860).setDoubleSided(key === 'bell');

            this.meshes.push({ mesh: mesh, key: key, spin: 0 });
        });

        Object.keys(extrudes).forEach((key, i) =>
        {
            const shape = extrudes[key];

            world.createExtrude(key, shape.points, shape.depth, shape.holes);
            world.createExtrude(key + '-flat', shape.points, shape.depth, shape.holes, false);

            const standing = (key === 'arch' || key === 'ramp');
            const mesh = world.addMesh(-6 + i * 3, (standing) ? 0 : 1.2, 2.5, key, (key === 'ramp' || key === 'arch') ? 'stone' : 'wood');

            this.meshes.push({ mesh: mesh, key: key, spin: (standing) ? 0 : 0.0008 });
        });

        //  The built-in shapes, with flat faces.
        world.addMesh(-4.5, 1, -7, 'sphere10flat').setSize(2).setTint(0xff9a60);
        world.addMesh(-1.5, 1, -7, 'cylinder8flat').setSize(1.6, 2, 1.6).setTint(0x70e0a8);
        world.addMesh(1.5, 1, -7, 'cone8flat').setSize(1.8, 2, 1.8).setTint(0x70b0ff);
        world.addMesh(4.5, 1, -7, 'sphere6flat').setSize(2).setTint(0xe080e0);

        this.light = world.addLight(0, 3, 0, 14, 0xffd0a0, 1.6);

        world.camera.setPosition(5, 8, 12);

        this.control = world.createOrbitControl({ target: { x: 0, y: 1, z: -1 }, minPitch: 0.05, minDistance: 4, maxDistance: 30, lerp: 0.12 });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.flat = false;

        this.input.keyboard.on('keydown-F', () =>
        {
            this.flat = !this.flat;

            const geometries = this.meshes.map(entry => world.getGeometry(entry.key + ((this.flat) ? '-flat' : '')));

            //  A mesh keeps its geometry for life, so make each again with the other one.
            this.meshes.forEach((entry, i) =>
            {
                const old = entry.mesh;
                const mesh = world.addMesh(old.x, old.y, old.z, geometries[i], old.texture);

                mesh.setReflection(old.reflection).setTint(old.tint).setDoubleSided(old.doubleSided).setRotation(old.rotationX, old.rotationY, old.rotationZ);

                old.destroy();

                entry.mesh = mesh;
            });
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time, delta)
    {
        this.light.setPosition(Math.cos(time / 1500) * 6, 3, Math.sin(time / 1500) * 4);

        let vertices = 0;

        this.meshes.forEach(entry =>
        {
            entry.mesh.rotationY += entry.spin * delta;

            vertices += entry.mesh.geometry.vertexCount;
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Shading (F): ${(this.flat) ? 'flat' : 'smooth'}`,
            `Back row: createLathe. Front row: createExtrude. ${vertices} vertices in all`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
