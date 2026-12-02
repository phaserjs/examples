class FloatingGem extends Phaser.GameObjects.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'diamond');

        this.baseY = y;
        this.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
        this.bobSpeed = Phaser.Math.FloatBetween(2.2, 4.0);
        this.spinSpeed = Phaser.Math.FloatBetween(-1.8, 1.8);

        this.setScale(Phaser.Math.FloatBetween(1.1, 1.8));
        this.setTint(Phaser.Display.Color.HSVToRGB(Math.random(), 0.75, 1).color);
    }

    //  Called automatically every frame because the Group has runChildUpdate: true
    update (time, delta)
    {
        const t = time / 1000;
        this.y = this.baseY + Math.sin(t * this.bobSpeed + this.phase) * 26;
        this.rotation += this.spinSpeed * (delta / 1000);
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Group classType & runChildUpdate', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Configure the Group to instantiate FloatingGem and invoke each child's update()
        this.gems = this.add.group({
            classType: FloatingGem,
            runChildUpdate: true
        });

        for (let i = 0; i < 18; i++)
        {
            const x = 90 + (i % 6) * 124;
            const y = 175 + Math.floor(i / 6) * 140;
            this.gems.get(x, y);
        }

        this.add.text(400, 555, 'Click anywhere to spawn another FloatingGem — runChildUpdate drives all children', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);

        this.input.on('pointerdown', (pointer) =>
        {
            this.gems.get(pointer.x, pointer.y);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c0618',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
