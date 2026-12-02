class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('saw', 'assets/sprites/saw.png');
        this.load.image('spikedball', 'assets/sprites/spikedball.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Offset Origin Pendulum & Orbit Swing (setOrigin Outside 0..1)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left: Pendulum swinging via setOrigin(0.5, -1.8) — no trig needed!
        this.add.circle(235, 160, 10, 0xffee55).setDepth(5);
        this.pendulum = this.add.sprite(235, 160, 'spikedball')
            .setScale(0.85)
            .setOrigin(0.5, -1.8);

        this.add.text(235, 490, 'setOrigin(0.5, -1.8)\nSwinging Pendulum Trap', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee99',
            align: 'center'
        }).setOrigin(0.5);

        //  Right: Orbiting saw blades using setOrigin(0.5, 2.0) spinning 360 degrees
        this.add.circle(565, 310, 12, 0x66ccff).setDepth(5);
        this.blades = [];

        for (let i = 0; i < 3; i++)
        {
            const blade = this.add.sprite(565, 310, 'saw')
                .setScale(0.65)
                .setOrigin(0.5, 2.1)
                .setAngle(i * 120);
            this.blades.push(blade);
        }

        this.add.text(565, 490, 'setOrigin(0.5, 2.1)\n3-Blade Orbiting Hazard', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff',
            align: 'center'
        }).setOrigin(0.5);

        this.armGfx = this.add.graphics();
    }

    update (time, delta)
    {
        //  Simple sine rotation creates a pendulum automatically!
        this.pendulum.rotation = Math.sin(time * 0.0028) * 0.95;

        for (const b of this.blades)
        {
            b.rotation += 0.002 * delta;
        }

        //  Draw faint connecting arms from pivot centers to visually highlight the offset origins
        this.armGfx.clear();
        this.armGfx.lineStyle(3, 0xaaaaaa, 0.7);
        const pc = this.pendulum.getCenter();
        this.armGfx.lineBetween(235, 160, pc.x, pc.y);

        for (const b of this.blades)
        {
            const bc = b.getCenter();
            this.armGfx.lineBetween(565, 310, bc.x, bc.y);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
