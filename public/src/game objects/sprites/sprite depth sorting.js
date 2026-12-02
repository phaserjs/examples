class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        //  HUD text always stays on top with a high fixed depth
        this.add.text(400, 28, 'Top-Down Y-Depth Sorting (setDepth(sprite.y))', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(1000);

        //  Place rows of stationary monsters at various Y heights
        const propFrames = [ 'stonegolem', 'icegolem', 'troll', 'ogre', 'magmagolem', 'slime' ];
        const positions = [
            [ 180, 230 ], [ 400, 225 ], [ 620, 235 ],
            [ 270, 350 ], [ 530, 355 ],
            [ 190, 475 ], [ 410, 485 ], [ 630, 470 ]
        ];

        positions.forEach(([ x, y ], i) =>
        {
            const sprite = this.add.sprite(x, y, 'monsters', propFrames[i % propFrames.length])
                .setOrigin(0.5, 1)
                .setScale(0.62);

            //  Set depth equal to feet Y position
            sprite.setDepth(sprite.y);
        });

        //  Draggable/pointer-following hero whose depth updates continuously with Y
        this.hero = this.add.sprite(400, 360, 'monsters', 'hero-warrior')
            .setOrigin(0.5, 1)
            .setScale(0.85);
        this.hero.setDepth(this.hero.y);

        this.targetX = 400;
        this.targetY = 340;
        this.autoOrbit = true;

        this.input.on('pointermove', (pointer) =>
        {
            this.autoOrbit = false;
            this.targetX = Phaser.Math.Clamp(pointer.x, 80, 720);
            this.targetY = Phaser.Math.Clamp(pointer.y, 120, 540);
        });

        this.depthText = this.add.text(400, 565, 'Move pointer to walk hero in front of and behind monsters', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(1000);
    }

    update (time)
    {
        if (this.autoOrbit)
        {
            this.targetX = 400 + Math.cos(time * 0.0014) * 230;
            this.targetY = 330 + Math.sin(time * 0.002) * 145;
        }

        this.hero.x = Phaser.Math.Linear(this.hero.x, this.targetX, 0.12);
        this.hero.y = Phaser.Math.Linear(this.hero.y, this.targetY, 0.12);

        //  Update depth every frame so the hero naturally renders behind or in front
        this.hero.setDepth(this.hero.y);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d5a27',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
