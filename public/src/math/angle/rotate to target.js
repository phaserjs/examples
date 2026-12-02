class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('arrow', 'assets/sprites/arrow.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser.Math.Angle: Between, RotateTo & ShortestBetween', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Three turrets comparing instant snap vs fast smooth turn vs heavy slow turn
        this.turrets = [
            { x: 200, y: 300, speed: 99, label: 'Instant\nAngle.Between()', tint: 0x66ffaa },
            { x: 400, y: 300, speed: 0.005, label: 'Fast Smooth\nRotateTo(0.005)', tint: 0x55ccff },
            { x: 600, y: 300, speed: 0.0016, label: 'Heavy Turret\nRotateTo(0.0016)', tint: 0xffaa44 }
        ];

        for (const t of this.turrets)
        {
            this.add.circle(t.x, t.y, 54, 0x101c30, 0.7).setStrokeStyle(2, t.tint);
            t.sprite = this.add.sprite(t.x, t.y, 'arrow').setScale(1.25).setTint(t.tint);
            t.degText = this.add.text(t.x, t.y + 84, '', {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#ddeeff',
                align: 'center'
            }).setOrigin(0.5);
        }

        this.target = new Phaser.Math.Vector2(560, 180);
        this.targetMarker = this.add.circle(560, 180, 12, 0xff4466).setStrokeStyle(3, 0xffffff);
        this.gfx = this.add.graphics();
        this.manual = false;

        this.input.on('pointermove', (p) =>
        {
            this.manual = true;
            this.target.set(p.x, p.y);
        });

        this.add.text(400, 560, 'Move pointer around the turrets — ShortestBetween computes signed shortest delta (-180°..+180°)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.target.x = 400 + Math.cos(time * 0.0018) * 300;
            this.target.y = 260 + Math.sin(time * 0.0024) * 165;
        }

        this.targetMarker.setPosition(this.target.x, this.target.y);
        this.gfx.clear();

        for (const t of this.turrets)
        {
            const desired = Phaser.Math.Angle.Between(t.x, t.y, this.target.x, this.target.y);

            if (t.speed > 1)
            {
                t.sprite.rotation = desired;
            }
            else
            {
                t.sprite.rotation = Phaser.Math.Angle.RotateTo(t.sprite.rotation, desired, t.speed * delta);
            }

            const deltaDeg = Math.round(Phaser.Math.Angle.ShortestBetween(
                Phaser.Math.RadToDeg(t.sprite.rotation),
                Phaser.Math.RadToDeg(desired)
            ));

            t.degText.setText(`${t.label}\nΔ = ${deltaDeg >= 0 ? '+' : ''}${deltaDeg}°`);

            this.gfx.lineStyle(1, t.tint, 0.35);
            this.gfx.lineBetween(t.x, t.y, this.target.x, this.target.y);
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
