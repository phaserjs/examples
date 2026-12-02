class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Matter.js Collision Categories & Filter Masks', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Allocate distinct bitmask categories via nextCategory()
        const catFloor = this.matter.world.nextCategory();
        const catBlue = this.matter.world.nextCategory();
        const catRed = this.matter.world.nextCategory();

        //  Bottom floor collides with everything
        const floorRect = this.add.rectangle(400, 560, 760, 26, 0x64748b).setStrokeStyle(2, 0xffffff);
        this.matter.add.gameObject(floorRect, { isStatic: true })
            .setCollisionCategory(catFloor);

        //  Blue shelf ONLY stops Blue balls (Red balls fall straight through!)
        const blueShelf = this.add.rectangle(260, 290, 300, 20, 0x2563eb).setStrokeStyle(2, 0x93c5fd);
        this.matter.add.gameObject(blueShelf, { isStatic: true, angle: 0.14 })
            .setCollisionCategory(catBlue)
            .setCollidesWith([ catBlue ]);

        //  Red shelf ONLY stops Red balls (Blue balls fall straight through!)
        const redShelf = this.add.rectangle(540, 390, 300, 20, 0xdc2626).setStrokeStyle(2, 0xfca5a5);
        this.matter.add.gameObject(redShelf, { isStatic: true, angle: -0.14 })
            .setCollisionCategory(catRed)
            .setCollidesWith([ catRed ]);

        this.catFloor = catFloor;
        this.catBlue = catBlue;
        this.catRed = catRed;

        //  Drop an alternating stream of Blue and Red orbs
        for (let i = 0; i < 10; i++)
        {
            this.dropBall(220 + (i % 5) * 90, 95 + Math.floor(i / 5) * 45, i % 2 === 0);
        }

        this.input.on('pointerdown', (pointer) =>
        {
            this.dropBall(pointer.x, 90, Math.random() < 0.5);
        });

        this.add.text(400, 586, 'Blue orbs collide with Blue shelf; Red orbs pass through Blue & land on Red shelf — click to drop more', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#ddeeff'
        }).setOrigin(0.5);
    }

    dropBall (x, y, isBlue)
    {
        const color = isBlue ? 0x38bdf8 : 0xf87171;
        const circle = this.add.circle(x, y, 16, color).setStrokeStyle(2, 0xffffff);
        const body = this.matter.add.gameObject(circle, {
            shape: { type: 'circle', radius: 16 },
            restitution: 0.65
        });

        const myCat = isBlue ? this.catBlue : this.catRed;
        body.setCollisionCategory(myCat);
        body.setCollidesWith([ this.catFloor, myCat ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 0.85 },
            setBounds: true
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
