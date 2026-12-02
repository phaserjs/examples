class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Actions Orbiting Energy Shield (RotateAroundDistance)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.player = this.add.sprite(400, 310, 'ship').setScale(2.2);

        //  Create 8 shield orbs placed evenly around the ship
        this.shields = this.add.group({
            key: 'orb',
            repeat: 7
        });

        this.shieldRadius = 110;
        Phaser.Actions.PlaceOnCircle(
            this.shields.getChildren(),
            new Phaser.Geom.Circle(this.player.x, this.player.y, this.shieldRadius)
        );

        this.shields.children.forEach((orb) => orb.setScale(1.6).setBlendMode(Phaser.BlendModes.ADD));

        this.ringGfx = this.add.graphics();
        this.target = new Phaser.Math.Vector2(400, 310);
        this.manual = false;

        this.input.on('pointermove', (pointer) =>
        {
            this.manual = true;
            this.target.set(pointer.x, pointer.y);
        });

        this.input.on('pointerdown', () =>
        {
            //  Add another orb to the shield ring on click (up to 16)
            if (this.shields.getLength() < 16)
            {
                const orb = this.add.sprite(this.player.x, this.player.y, 'orb')
                    .setScale(1.6)
                    .setBlendMode(Phaser.BlendModes.ADD);
                this.shields.add(orb);
                Phaser.Actions.PlaceOnCircle(
                    this.shields.getChildren(),
                    new Phaser.Geom.Circle(this.player.x, this.player.y, this.shieldRadius)
                );
            }
        });

        this.add.text(400, 560, 'Move pointer to steer ship — click to add more orbs to the RotateAroundDistance shield!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#99ddff'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.target.x = 400 + Math.cos(time * 0.0014) * 210;
            this.target.y = 310 + Math.sin(time * 0.0022) * 130;
        }

        const prevX = this.player.x;
        const prevY = this.player.y;
        this.player.x = Phaser.Math.Linear(this.player.x, this.target.x, 0.1);
        this.player.y = Phaser.Math.Linear(this.player.y, this.target.y, 0.1);

        //  Shift all shield orbs by the ship's movement delta, then orbit at fixed distance!
        Phaser.Actions.IncXY(this.shields.getChildren(), this.player.x - prevX, this.player.y - prevY);
        const radius = 100 + Math.sin(time * 0.004) * 18;
        Phaser.Actions.RotateAroundDistance(this.shields.getChildren(), this.player, 0.0028 * delta, radius);

        this.ringGfx.clear();
        this.ringGfx.lineStyle(2, 0x44ccff, 0.35);
        this.ringGfx.strokeCircle(this.player.x, this.player.y, radius);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090414',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
