class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Phaser 4 Group.children Native Set Iteration', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Create a Group of 24 orbs
        this.orbs = this.add.group({
            key: 'orb',
            repeat: 23
        });

        Phaser.Actions.PlaceOnCircle(this.orbs.getChildren(), new Phaser.Geom.Circle(400, 310, 175));

        //  In Phaser 4, group.children is a standard JavaScript Set (not Phaser.Structs.Set)
        //  Use .size, .forEach(), or `for (const child of group.children)` directly!
        let idx = 0;
        const colors = [ 0x44ccff, 0x66ffaa, 0xffee55, 0xff66aa ];

        for (const orb of this.orbs.children)
        {
            orb.setScale(1.8);
            orb.setTint(colors[idx % colors.length]);
            orb.setData('index', idx);
            idx++;
        }

        this.countText = this.add.text(400, 310, `group.children.size\n${this.orbs.children.size}`, {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#ffffff',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(400, 555, 'Click anywhere to remove a random orb via group.children (native JS Set)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);

        this.input.on('pointerdown', () =>
        {
            const first = this.orbs.children.values().next().value;
            if (first)
            {
                this.orbs.remove(first, true, true);
                this.countText.setText(`group.children.size\n${this.orbs.children.size}`);
            }
        });
    }

    update (time)
    {
        //  Iterate directly with Set.prototype.forEach()
        this.orbs.children.forEach((orb) =>
        {
            const i = orb.getData('index');
            const wave = Math.sin(time * 0.004 + i * 0.45);
            orb.setScale(1.6 + wave * 0.45);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
