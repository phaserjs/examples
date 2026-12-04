//  World3D.addTerrain makes hills and valleys from a heightmap: an image in
//  which the brighter a pixel is, the higher the ground is. It is one mesh,
//  and one draw call. You can give it rows of numbers instead of an image.
//
//  Terrain3D.getHeightAt gives the height of the ground at any position. Here
//  it stands the buggy on the hills, and plants each tree. Reading it under
//  the front, back and sides of the buggy tips it to lie on the slope.
//
//  The camera is moved by a FollowControl3D, from World3D.createFollowControl.
//  It stays behind the buggy, turns as it turns, and never goes under the
//  ground, because its minY is set from the terrain each frame.
//
//  The buggy drives by itself until you press a key.
//  Up and down drive, left and right steer.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');
        this.load.image('heightmap', 'assets/textures/heightmap-hills.png');
        this.load.image('tree', 'assets/sprites/tree-european.png');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('tyre', 'industrial-grate.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6a7488);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xfff4dc, 1.1);
        world.setFog(0xa8c4e0, 60, 190);
        world.setShadows(30, 2048);

        //  200 by 200, and 22 high where the heightmap is white. 96 squares along each side.
        const terrain = world.addTerrain(0, 0, 0, 200, 22, 200, 'heightmap', 'grass', null, 96);

        terrain.setTextureRepeat(40);

        //  Trees, each stood on the ground.
        const random = new Phaser.Math.RandomDataGenerator([ 'terrain' ]);

        for (let i = 0; i < 260; i++)
        {
            const x = random.realInRange(-95, 95);
            const z = random.realInRange(-95, 95);
            const size = random.realInRange(5, 9);

            //  Not in the basin, where the buggy starts.
            if (x * x + z * z > 400)
            {
                //  A billboard stands on its position: its origin is the middle of its bottom edge.
                world.addBillboard(x, terrain.getHeightAt(x, z) - 0.2, z, 'tree').setSize(size * 0.8, size);
            }
        }

        //  The buggy: a container, with a body, a cab and four wheels.
        const buggy = world.addContainer(0, 0, 0);

        buggy.add(world.addBox(0, 0.75, 0, 1.6, 0.5, 3, 'panel').setTint(0xff7040));
        buggy.add(world.addBox(0, 1.25, 0.3, 1.3, 0.6, 1.3, 'panel').setTint(0xffc0a0));

        this.wheels = [];

        [ [ -0.95, -1 ], [ 0.95, -1 ], [ -0.95, 1 ], [ 0.95, 1 ] ].forEach(position =>
        {
            //  A cylinder stands upright, so each wheel is turned on to its side, inside a container which rolls.
            const wheel = world.addContainer(position[0], 0.5, position[1]);

            wheel.add(world.addCylinder(0, 0, 0, 0.5, 0.4, 'tyre', null, 12).setRotation(0, 0, Math.PI / 2));

            buggy.add(wheel);

            this.wheels.push(wheel);
        });

        this.follow = world.createFollowControl({ target: buggy, distance: 9, height: 4, lookHeight: 1.5, lerp: 0.08 });

        world.shadowTarget = buggy;

        this.cursors = this.input.keyboard.createCursorKeys();

        this.world = world;
        this.terrain = terrain;
        this.buggy = buggy;
        this.heading = 0.6;
        this.speed = 0;
        this.driven = false;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time, delta)
    {
        const seconds = Math.min(delta, 50) / 1000;
        const cursors = this.cursors;
        const buggy = this.buggy;
        const terrain = this.terrain;

        if (cursors.up.isDown || cursors.down.isDown || cursors.left.isDown || cursors.right.isDown)
        {
            this.driven = true;
        }

        let drive = 0.7;
        let steer = Math.sin(time / 2600) * 0.5;

        if (this.driven)
        {
            drive = (cursors.up.isDown) ? 1 : ((cursors.down.isDown) ? -0.5 : 0);
            steer = (cursors.left.isDown) ? 1 : ((cursors.right.isDown) ? -1 : 0);
        }

        this.speed += (drive * 16 - this.speed) * Math.min(1, seconds * 2);
        this.heading += steer * seconds * 1.6 * Phaser.Math.Clamp(this.speed / 6, -1, 1);

        //  A mesh faces along the negative z axis, so that is forward.
        const forwardX = -Math.sin(this.heading);
        const forwardZ = -Math.cos(this.heading);

        buggy.x = Phaser.Math.Clamp(buggy.x + forwardX * this.speed * seconds, -96, 96);
        buggy.z = Phaser.Math.Clamp(buggy.z + forwardZ * this.speed * seconds, -96, 96);
        buggy.y = terrain.getHeightAt(buggy.x, buggy.z);

        //  The height of the ground ahead, behind and to each side tips the buggy.
        const ahead = terrain.getHeightAt(buggy.x + forwardX * 1.5, buggy.z + forwardZ * 1.5);
        const behind = terrain.getHeightAt(buggy.x - forwardX * 1.5, buggy.z - forwardZ * 1.5);
        const left = terrain.getHeightAt(buggy.x + forwardZ, buggy.z - forwardX);
        const right = terrain.getHeightAt(buggy.x - forwardZ, buggy.z + forwardX);

        buggy.setRotation(Math.atan2(ahead - behind, 3), this.heading, Math.atan2(right - left, 2));

        this.wheels.forEach(wheel =>
        {
            wheel.rotationX -= this.speed * seconds * 2;
        });

        //  Keep the camera above the ground it is over.
        const camera = this.world.camera;

        this.follow.minY = terrain.getHeightAt(camera.x, camera.z) + 1;

        this.label.setText([
            'Up and down drive, left and right steer',
            `Height of the ground under the buggy: ${buggy.y.toFixed(2)}`,
            `Terrain: ${terrain.columns} by ${terrain.rows} heights, ${terrain.geometry.indexCount / 3} triangles, 1 draw call`,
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
