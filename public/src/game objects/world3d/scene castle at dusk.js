//  A castle courtyard at dusk, built in code from the shapes of a World3D,
//  in the style of the first person games of the late 1990s.
//
//  It uses most of what a World3D can do:
//
//  - The walls, towers and flagstones have normal maps, so the firelight
//    picks out each stone.
//  - The towers have eight flat sides: they are the 'cylinder8flat' geometry.
//  - The gate is an arch, made with createExtrude, and the braziers were
//    turned with createLathe.
//  - Each fire is an emitter which glows, a point light which flickers, and
//    a corona: a billboard which glows, and grows and shrinks with the flame.
//  - The windows of the keep glow, and so does the crystal of the staff.
//  - The setting sun casts shadows across the yard, and the sky is a panorama.
//  - The staff you carry is a container which is moved with the camera, and
//    its light follows the crystal, with Light3D.startFollow.
//
//  The camera walks the yard by itself until you press a key.
//  W, A, S and D to walk, drag to look around.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('brick', [ 'castle-brick.png', 'castle-brick-n.png' ]);
        this.load.image('stone', [ 'castle-stone.png', 'castle-stone-n.png' ]);
        this.load.image('flagstone', [ 'castle-flagstone.png', 'castle-flagstone-n.png' ]);
        this.load.image('rock', [ 'castle-rock.png', 'castle-rock-n.png' ]);
        this.load.image('wood', [ 'castle-wood.png', 'castle-wood-n.png' ]);
        this.load.image('grass', 'castle-grass.png');
        this.load.image('gate', 'castle-gate.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x3a3058);
        world.setDirectionalLight(0.75, -0.5, 0.45, 0xff9060, 0.9);
        world.setFog(0x4a3660, 30, 150);
        world.setShadows(46, 2048, 0.7);
        world.setGlow(2.6, 1.5);

        this.world = world;

        //  The ground: grass outside, and flagstones in the yard.
        world.addPlane(0, 0, 0, 400, 400, 'grass').setTextureRepeat(100);
        world.addPlane(0, 0.02, 0, 40, 40, 'flagstone').setTextureRepeat(10);

        //  The curtain walls. The front one is in two parts, with the gate between them.
        world.addBox(0, 4, -21, 44, 8, 2, 'brick').setTextureRepeat(11, 2);
        world.addBox(-21, 4, 0, 2, 8, 40, 'brick').setTextureRepeat(10, 2);
        world.addBox(21, 4, 0, 2, 8, 40, 'brick').setTextureRepeat(10, 2);
        world.addBox(-12.5, 4, 21, 19, 8, 2, 'brick').setTextureRepeat(5, 2);
        world.addBox(12.5, 4, 21, 19, 8, 2, 'brick').setTextureRepeat(5, 2);

        //  The gate: an arch, as an outline given a depth. It is 6 wide, and the wall is 2 thick.
        const arch = [ -3, 0, -2, 0 ];

        for (let i = 0; i <= 10; i++)
        {
            const angle = Math.PI - i / 10 * Math.PI;

            arch.push(Math.cos(angle) * 2, 3.4 + Math.sin(angle) * 2);
        }

        arch.push(2, 0, 3, 0, 3, 8, -3, 8);

        world.createExtrude('arch', arch, 2);

        world.addMesh(0, 0, 21, 'arch', 'stone').setTextureRepeat(2, 3);

        //  The battlements: a merlon every 2 units along the top of each wall. They are one draw call.
        for (let i = -10; i <= 10; i++)
        {
            world.addBox(i * 2, 8.6, -21.5, 1, 1.2, 1, 'brick');
            world.addBox(i * 2, 8.6, 21.5, 1, 1.2, 1, 'brick');
            world.addBox(-21.5, 8.6, i * 2, 1, 1.2, 1, 'brick');
            world.addBox(21.5, 8.6, i * 2, 1, 1.2, 1, 'brick');
        }

        //  The corner towers, which have eight flat sides, a roof and a flag.
        this.flags = [];

        [ [ -21, -21 ], [ 21, -21 ], [ -21, 21 ], [ 21, 21 ] ].forEach((corner, i) =>
        {
            this.createTower(corner[0], corner[1], 3.6, 13, [ 0xc03030, 0x3050c0, 0xc0a020, 0x309050 ][i]);
        });

        //  The keep, at the back of the yard, with windows which glow.
        //  It is turned by half a side, so that one of its sides faces the yard.
        this.createTower(0, -15, 5.5, 22, 0x8030a0, Math.PI / 8);

        for (let i = 0; i < 6; i++)
        {
            const angle = -Math.PI / 2 + (i % 3 - 1) * 0.785;
            const y = 8 + Math.floor(i / 3) * 6;

            //  Each window is a quad which isn't lit, just off the side of the keep, turned to face out from it.
            world.addQuad(-Math.cos(angle) * 5.15, y, -15 - Math.sin(angle) * 5.15, 0.9, 1.8)
                .setRotation(0, Math.PI / 2 - angle + Math.PI, 0)
                .setLighting(false).setTint(0xffc050).setGlow(0.9);
        }

        //  The door of the keep, and some things in the yard.
        world.addBox(0, 2, -9.75, 3, 4, 0.3, 'gate');
        world.addBox(-13, 0.75, 9, 1.5, 1.5, 1.5, 'wood').setRotation(0, 0.3, 0);
        world.addBox(-11.2, 0.6, 10, 1.2, 1.2, 1.2, 'wood').setRotation(0, -0.5, 0);
        world.addBox(-12.6, 2, 9.2, 1, 1, 1, 'wood').setRotation(0, 0.9, 0);
        world.addCylinder(13, 0.6, 11, 1.6, 1.2, 'rock', null, 12).setTextureRepeat(4, 1);

        //  The braziers: a bowl turned on a lathe, on a column, with a fire.
        world.createLathe('bowl', [ 0, 0, 0.35, 0, 0.3, 0.15, 0.9, 0.6, 1, 0.75, 0.85, 0.75, 0.3, 0.3, 0, 0.3 ], 12);

        this.fires = [ [ -8, 8 ], [ 8, 8 ], [ -8, -4 ], [ 8, -4 ], [ -3.6, 17 ], [ 3.6, 17 ] ].map((position, i) =>
        {
            const x = position[0];
            const z = position[1];

            world.addCylinder(x, 0.9, z, 0.3, 1.8, 'rock', null, 8).setTextureRepeat(2, 2);
            world.addMesh(x, 1.8, z, 'bowl', 'rock').setTextureRepeat(3, 1);

            world.addParticles(x, 2.5, z, 'flares', {
                frame: 'yellow',
                lifespan: { min: 450, max: 900 },
                frequency: 22,
                speed: { min: 1.2, max: 2.8 },
                spread: 18,
                zone: { x: 0.9, y: 0, z: 0.9 },
                size: { start: 1.2, end: 0.15 },
                alpha: { start: 0.9, end: 0 },
                tint: { start: 0xfff0b0, end: 0xff2000 },
                blendMode: 'ADD',
                glow: 0.7,
                maxParticles: 60
            });

            //  The corona: a flare which always faces the camera.
            const corona = world.addBillboard(x, 3, z, 'flares', 'white').setOrigin(0.5, 0.5).setLighting(false).setBlendMode('ADD').setTint(0xffa040).setGlow(0.5);

            return { light: world.addLight(x, 3.2, z, 16, 0xff7a28, 2.6), corona: corona, phase: i * 1.7 };
        });

        //  The staff you carry: a container, with a crystal which glows. Its light follows the crystal.
        this.staff = world.addContainer(0, 0, 0);

        this.staff.add(world.addCylinder(0.42, -0.5, -0.9, 0.03, 1.1, 'wood', null, 8).setRotation(-0.25, 0, 0.12));

        this.crystal = world.addMesh(0.36, 0.1, -1.05, 'sphere4flat').setSize(0.12, 0.2, 0.12).setLighting(false).setTint(0x60c8ff).setGlow(1);

        this.staff.add(this.crystal);

        world.addLight(0, 0, 0, 9, 0x60b0ff, 1.3).startFollow(this.crystal);

        world.camera.setPosition(0, 1.8, 30);
        world.camera.fov = 70;

        this.control = world.createFreeControl({ speed: 6, fly: false, active: false });

        //  Shadows around the middle of the yard, wherever the camera is.
        world.shadowTarget = { x: 0, y: 0, z: 0 };

        this.touring = true;

        this.input.keyboard.once('keydown', () =>
        {
            this.touring = false;
            this.control.active = true;
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    createTower (x, z, radius, height, color, turn = 0)
    {
        const world = this.world;

        world.addMesh(x, height / 2, z, 'cylinder8flat', 'stone').setSize(radius * 2, height, radius * 2).setTextureRepeat(8, Math.round(height / 3)).setRotation(0, turn, 0);
        world.addMesh(x, height + 0.4, z, 'cylinder8flat', 'brick').setSize(radius * 2.3, 0.8, radius * 2.3).setTextureRepeat(8, 1).setRotation(0, turn, 0);
        world.addMesh(x, height + 0.8 + radius * 0.7, z, 'cone8flat', 'wood').setSize(radius * 2.5, radius * 1.4, radius * 2.5).setTint(0x905050).setTextureRepeat(6, 2).setRotation(0, turn, 0);

        //  The flag: a pole, and a container at the top of it, which turns in the wind, with the cloth as its child.
        const top = height + 0.8 + radius * 1.4;

        world.addCylinder(x, top + 1.5, z, 0.05, 3, 'wood', null, 6);

        const flag = world.addContainer(x, top + 2.4, z);

        flag.add(world.addQuad(1, 0, 0, 2, 1.1).setTint(color).setDoubleSided(true));

        this.flags.push(flag);
    }

    update (time)
    {
        const world = this.world;
        const camera = world.camera;

        if (this.touring)
        {
            //  A slow walk around the yard, looking across it.
            const t = time / 9000;

            camera.setPosition(Math.sin(t) * 13, 1.8, 6 + Math.cos(t) * 9);
            camera.lookAt(Math.sin(t + 2.4) * 6, 4.2, -6 + Math.cos(t + 2.4) * 5);
        }

        //  The staff is where the camera is, and turned as it is, so it stays in the corner of the view.
        this.staff.setPosition(camera.x, camera.y, camera.z);
        this.staff.setRotation(camera.rotationX, camera.rotationY, 0);
        this.staff.children[0].y = -0.5 + Math.sin(time / 600) * 0.012;

        this.crystal.rotationY = time / 500;
        this.crystal.setGlow(0.8 + Math.sin(time / 300) * 0.2);

        this.fires.forEach(fire =>
        {
            //  Two sine waves which don't line up make a flicker.
            const flicker = 0.8 + Math.sin(time / 53 + fire.phase) * 0.12 + Math.sin(time / 131 + fire.phase * 3) * 0.1;

            fire.light.setIntensity(2.6 * flicker);
            fire.corona.setSize(2.6 * flicker, 2.6 * flicker);
        });

        this.flags.forEach((flag, i) =>
        {
            flag.rotationY = 0.6 + Math.sin(time / 700 + i) * 0.25 + Math.sin(time / 230 + i * 2) * 0.08;
        });

        this.label.setText([
            (this.touring) ? 'Press a key to walk: W, A, S, D. Drag to look' : 'W, A, S and D to walk, drag to look',
            `Meshes: ${world.meshes.length}  Lights: ${world.lights.length}  Draw calls: ${world.drawCalls}`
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
