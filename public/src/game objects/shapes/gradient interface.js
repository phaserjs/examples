class Example extends Phaser.Scene
{
    create ()
    {
        //  Everything here is a Shape Game Object with a gradient. There are no textures.
        //  Click the buttons, and the stars.

        this.health = 0.72;
        this.energy = 0.4;
        this.power = 0.3;
        this.shown = { health: 0, energy: 0, power: 0 };

        //  The panel. Its line is a gradient as well as its fill.
        this.add.rectangle(400, 300, 720, 520)
            .setRounded(28)
            .setFillLinearGradient(0, 0, 0, 520, [ 0x1b2440, 0x0d1222 ])
            .setStrokeLinearGradient(3, 0, 0, 720, 520, [ 0x4cc9f0, 0x7209b7, 0xf72585 ]);

        this.add.text(80, 72, 'SHIP SYSTEMS', { font: 'bold 26px Courier', fill: '#ffffff' });
        this.add.text(80, 104, 'Every part of this is a Shape with a gradient', { font: '14px Courier', fill: '#8d99ae' });

        //  The bars. The gradient is as wide as a full bar, and stays where it is,
        //  so a bar which shrinks shows less of it: health goes from green to red.
        this.healthBar = this.addBar(80, 180, 'HEALTH', [ 0xd00000, 0xffba08, 0x38b000 ]);
        this.energyBar = this.addBar(80, 250, 'ENERGY', [ 0x3a0ca3, 0x4361ee, 0x4cc9f0 ]);

        //  The stars. Gold ones are filled from their middle, and the rest from top to bottom.
        this.add.text(80, 300, 'SHIELD LEVEL', { font: '14px Courier', fill: '#8d99ae' });

        this.stars = [];

        for (let i = 0; i < 5; i++)
        {
            const star = this.add.star(104 + i * 56, 350, 5, 11, 24).setInteractive({ useHandCursor: true });

            star.on('pointerdown', () => this.setLevel(i + 1));

            this.stars.push(star);
        }

        this.setLevel(3);

        //  The dial. A circle, two Arcs which aren't closed, and a ball in the middle.
        this.add.circle(590, 255, 104)
            .setFillRadialGradient(104, 104, 30, 104, [ 0x222c52, 0x0b0f1a ])
            .setStrokeLinearGradient(2, 0, 0, 0, 208, [ 0x4a5687, 0x161c33 ]);

        const track = this.add.arc(590, 255, 78, 135, 405);

        track.closePath = false;
        track.setStrokeStyle(16, 0x0b0f1a);

        this.dial = this.add.arc(590, 255, 78, 135, 136);

        this.dial.closePath = false;
        this.dial.setStrokeLinearGradient(16, 0, 0, 156, 0, [ 0x4cc9f0, 0x80ffdb, 0xffd60a, 0xf72585 ]);

        this.add.circle(590, 255, 50)
            .setFillRadialGradient(34, 30, 2, 80, [ 0xd9e2ff, { color: 0x4a5687, offset: 0.3 }, 0x10152b ])
            .setStrokeLinearGradient(2, 0, 0, 0, 100, [ 0x8d99ae, 0x10152b ]);

        this.powerText = this.add.text(590, 255, '', { font: 'bold 22px Courier', fill: '#ffffff' }).setOrigin(0.5);

        this.add.text(590, 340, 'POWER', { font: '14px Courier', fill: '#8d99ae' }).setOrigin(0.5);

        //  The buttons.
        this.addButton(170, 480, 'DAMAGE', 0xf72585, 0x7a0b3f, () =>
        {
            this.health = Math.max(0, this.health - 0.17);
        });

        this.addButton(400, 480, 'REPAIR', 0x38b000, 0x14520a, () =>
        {
            if (this.energy >= 0.2)
            {
                this.energy -= 0.2;
                this.health = Math.min(1, this.health + 0.25);
            }
        });

        this.addButton(630, 480, 'BOOST', 0x4cc9f0, 0x1b3a8f, () =>
        {
            this.power = 1;
        });
    }

    addBar (x, y, name, colors)
    {
        this.add.text(x, y - 30, name, { font: '14px Courier', fill: '#8d99ae' });

        //  The track the bar lies in is darker at the top, so it looks sunk into the panel.
        this.add.rectangle(x, y, 340, 26)
            .setOrigin(0, 0.5)
            .setRounded(13)
            .setFillLinearGradient(0, 0, 0, 26, [ 0x070a14, 0x161c33 ])
            .setStrokeLinearGradient(2, 0, 0, 0, 26, [ 0x070a14, 0x3a4470 ]);

        return this.add.rectangle(x + 4, y, 332, 18)
            .setOrigin(0, 0.5)
            .setRounded(9)
            .setFillLinearGradient(0, 0, 332, 0, colors);
    }

    addButton (x, y, name, light, dark, onClick)
    {
        const button = this.add.rectangle(x, y, 190, 60).setRounded(16).setInteractive({ useHandCursor: true });
        const label = this.add.text(x, y, name, { font: 'bold 20px Courier', fill: '#ffffff' }).setOrigin(0.5);

        //  A line which is bright at the top and fades away is the edge of the button catching the light.
        const up = () =>
        {
            button.setFillLinearGradient(0, 0, 0, 60, [ light, dark ]);
            button.setStrokeLinearGradient(2, 0, 0, 0, 60, [ { color: 0xffffff, alpha: 0.9 }, { color: 0xffffff, alpha: 0 } ]);
            label.y = y;
        };

        //  With the pointer over it, the light color reaches further down.
        const over = () =>
        {
            button.setFillLinearGradient(0, 0, 0, 60, [ 0xffffff, { color: light, offset: 0.3 }, dark ]);
        };

        //  Pressed, the gradient is the other way up.
        const down = () =>
        {
            button.setFillLinearGradient(0, 0, 0, 60, [ dark, light ]);
            button.setStrokeLinearGradient(2, 0, 0, 0, 60, [ { color: 0x000000, alpha: 0.6 }, { color: 0xffffff, alpha: 0.4 } ]);
            label.y = y + 2;

            onClick();
        };

        button.on('pointerover', over);
        button.on('pointerout', up);
        button.on('pointerdown', down);
        button.on('pointerup', () => { up(); over(); });

        up();
    }

    setLevel (level)
    {
        this.stars.forEach((star, i) =>
        {
            if (i < level)
            {
                star.setFillRadialGradient(24, 24, 0, 24, [ 0xffffff, { color: 0xffd60a, offset: 0.4 }, 0xff7b00 ]);
                star.setStrokeStyle();
            }
            else
            {
                star.setFillLinearGradient(0, 0, 0, 48, [ 0x3a4470, 0x161c33 ]);
                star.setStrokeLinearGradient(1.5, 0, 0, 0, 48, [ 0x4a5687, 0x242b45 ]);
            }
        });
    }

    update (time, delta)
    {
        const shown = this.shown;
        const rate = Math.min(1, delta / 150);

        //  Energy comes back slowly, and a boost wears off.
        this.energy = Math.min(1, this.energy + delta / 12000);
        this.power = Math.max(0.3, this.power - delta / 6000);

        shown.health += (this.health - shown.health) * rate;
        shown.energy += (this.energy - shown.energy) * rate;
        shown.power += (this.power + Math.sin(time / 300) * 0.02 - shown.power) * rate;

        this.healthBar.setSize(Math.max(1, 332 * shown.health), 18);
        this.energyBar.setSize(Math.max(1, 332 * shown.energy), 18);

        this.dial.setEndAngle(135 + 270 * Phaser.Math.Clamp(shown.power, 0.004, 1));
        this.powerText.setText(Math.round(shown.power * 100) + '%');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
