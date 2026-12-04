//  Billboards are flat sprites which turn to face the camera of a World3D.
//
//  The trees and the knights are upright billboards: they stand on the ground,
//  and only turn around their y axis. The knights play Phaser animations, from
//  an atlas with trimmed frames, as a Sprite does. The orbs face the camera
//  fully, aren't lit, and are drawn with the ADD blend mode.
//
//  All the trees are one draw call, and so are all the knights.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.image('tree', 'assets/sprites/tree-european.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x8ecae6);
        world.setAmbientColor(0x8090a0);
        world.setDirectionalLight(-0.4, -1, -0.6, 0xfff0d0, 0.9);
        world.setFog(0x8ecae6, 15, 45);

        world.addPlane(0, 0, 0, 80, 80, 'retro', 'castle-grass').setTextureRepeat(40);

        //  A ring of knights, each playing a different animation.
        const animations = [ 'idle', 'run', 'attack_A', 'guard', 'attack_B', 'jump_loop', 'attack_C', 'get_hit' ];

        animations.forEach((key, i) =>
        {
            this.anims.create({
                key,
                frames: this.anims.generateFrameNames('knight', { prefix: key + '/frame', start: 0, end: 30, zeroPad: 4 }).filter(frame => this.textures.get('knight').has(frame.frame)),
                frameRate: 12,
                repeat: -1
            });

            const angle = (i / animations.length) * Math.PI * 2;

            //  The frames are 63 pixels high, so this makes a knight about 1.6 units high.
            const knight = world.addBillboard(Math.cos(angle) * 3, 0, Math.sin(angle) * 3, 'knight', 'idle/frame0000').setSizeToFrame(1 / 40);

            knight.play(key);

            //  Face the middle of the ring.
            knight.flipX = Math.cos(angle) > 0;
        });

        //  A forest around them.
        const random = new Phaser.Math.RandomDataGenerator([ 'forest' ]);

        this.trees = 0;

        for (let i = 0; i < 600; i++)
        {
            const x = random.realInRange(-38, 38);
            const z = random.realInRange(-38, 38);

            if (x * x + z * z > 36)
            {
                world.addBillboard(x, 0, z, 'tree').setSizeToFrame(random.realInRange(2.5, 4.5) / 124).setTint(random.pick([ 0xffffff, 0xd0ffd0, 0xffe0c0 ]));

                this.trees++;
            }
        }

        //  The orbs. Their origin is their middle, rather than their feet.
        this.orbs = [];

        for (let i = 0; i < 24; i++)
        {
            const orb = world.addBillboard(0, 0, 0, 'orb')
                .setUpright(false)
                .setOrigin(0.5, 0.5)
                .setSize(0.4, 0.4)
                .setLighting(false)
                .setBlendMode(Phaser.BlendModes.ADD);

            this.orbs.push(orb);
        }

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#000000' });
    }

    update (time)
    {
        const t = time / 1000;

        this.orbs.forEach((orb, i) =>
        {
            const angle = t * 0.8 + i * 0.26;

            orb.setPosition(Math.cos(angle) * 1.5, 1.2 + Math.sin(t * 2 + i) * 0.6, Math.sin(angle) * 1.5);
        });

        this.world.camera.setPosition(Math.cos(t * 0.2) * 7, 2.2 + Math.sin(t * 0.3), Math.sin(t * 0.2) * 7).lookAt(0, 0.8, 0);

        this.label.setText([
            `Billboards: ${this.trees} trees, 8 knights, ${this.orbs.length} orbs`,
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
