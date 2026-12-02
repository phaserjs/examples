class Example extends Phaser.Scene
{
    graphics;
    toggles = [];
    volume = 0.65;
    choice = 1;
    zoomed = false;

    create ()
    {
        //  Everything here is one Graphics object, drawn again every frame.
        //  Every shape in it is a rounded rectangle, a circle or a line, so each is a single quad.
        this.graphics = this.add.graphics();

        const style = { font: '18px Arial', fill: '#d7dce6' };

        this.add.text(96, 76, 'Settings', { font: 'bold 26px Arial', fill: '#ffffff' });

        [ 'Music', 'Sound effects', 'Vibration' ].forEach((label, i) =>
        {
            this.add.text(96, 150 + i * 56, label, style);

            this.toggles.push({ on: (i !== 2), value: (i !== 2) ? 1 : 0, x: 330, y: 162 + i * 56 });
        });

        this.add.text(96, 330, 'Volume', style);
        this.add.text(96, 398, 'Loading', style);

        [ 'Easy', 'Normal', 'Hard' ].forEach((label, i) =>
        {
            this.add.text(516, 150 + i * 56, label, style);
        });

        this.add.text(532, 462, 'Play', { font: 'bold 22px Arial', fill: '#10231a' }).setOrigin(0.5);
        this.add.text(662, 462, 'Quit', { font: 'bold 22px Arial', fill: '#d7dce6' }).setOrigin(0.5);

        this.add.text(96, 500, 'Click the switches, the slider and the options. Press Z to zoom.', { font: '14px Arial', fill: '#8f98aa' });

        this.input.on('pointerdown', pointer =>
        {
            const x = pointer.worldX;
            const y = pointer.worldY;

            this.toggles.forEach(toggle =>
            {
                if (Math.abs(x - toggle.x) < 40 && Math.abs(y - toggle.y) < 22)
                {
                    toggle.on = !toggle.on;

                    this.tweens.add({ targets: toggle, value: (toggle.on) ? 1 : 0, duration: 180, ease: 'Sine.easeInOut' });
                }
            });

            for (let i = 0; i < 3; i++)
            {
                if (x > 470 && x < 620 && Math.abs(y - (162 + i * 56)) < 22)
                {
                    this.choice = i;
                }
            }
        });

        this.input.keyboard.on('keydown-Z', () =>
        {
            const pointer = this.input.activePointer;
            const camera = this.cameras.main;

            this.zoomed = !this.zoomed;

            if (this.zoomed)
            {
                camera.pan(pointer.worldX, pointer.worldY, 300, 'Sine.easeInOut');
                camera.zoomTo(5, 300, 'Sine.easeInOut');
            }
            else
            {
                camera.pan(400, 300, 300, 'Sine.easeInOut');
                camera.zoomTo(1, 300, 'Sine.easeInOut');
            }
        });
    }

    update (time)
    {
        const graphics = this.graphics;
        const pointer = this.input.activePointer;

        if (pointer.isDown && Math.abs(pointer.worldY - 342) < 24 && pointer.worldX > 180 && pointer.worldX < 400)
        {
            this.volume = Phaser.Math.Clamp((pointer.worldX - 200) / 180, 0, 1);
        }

        graphics.clear();

        //  The panel, with a soft shadow made of see-through rounded rectangles
        for (let i = 0; i < 8; i++)
        {
            graphics.fillStyle(0x000000, 0.035);
            graphics.fillRoundedRect(60 - i * 2, 50 - i * 2 + 10, 680 + i * 4, 500 + i * 4, 28 + i * 2);
        }

        graphics.fillGradientStyle(0x283044, 0x283044, 0x1c2231, 0x1c2231, 1);
        graphics.fillRoundedRect(60, 50, 680, 500, 28);
        graphics.lineStyle(2, 0x3a4560, 1);
        graphics.strokeRoundedRect(60, 50, 680, 500, 28);

        graphics.lineStyle(1, 0x3a4560, 1);
        graphics.lineBetween(96, 122, 704, 122);
        graphics.lineBetween(440, 144, 440, 300);

        //  Switches: a pill, and a knob which slides across it
        this.toggles.forEach(toggle =>
        {
            const color = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.ValueToColor(0x4a5368),
                Phaser.Display.Color.ValueToColor(0x3ddc84),
                1, toggle.value
            );

            graphics.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1);
            graphics.fillRoundedRect(toggle.x - 30, toggle.y - 16, 60, 32, 16);

            graphics.fillStyle(0x000000, 0.2);
            graphics.fillCircle(toggle.x - 14 + toggle.value * 28, toggle.y + 2, 13);
            graphics.fillStyle(0xffffff, 1);
            graphics.fillCircle(toggle.x - 14 + toggle.value * 28, toggle.y, 12);
        });

        //  The slider
        graphics.fillStyle(0x4a5368, 1);
        graphics.fillRoundedRect(200, 339, 180, 6, 3);
        graphics.fillGradientStyle(0x33ccff, 0x3ddc84, 0x33ccff, 0x3ddc84, 1);
        graphics.fillRoundedRect(200, 339, Math.max(6, 180 * this.volume), 6, 3);
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(200 + 180 * this.volume, 342, 11);
        graphics.lineStyle(3, 0x33ccff, 1);
        graphics.strokeCircle(200 + 180 * this.volume, 342, 11);

        //  A progress bar
        const progress = (time % 4000) / 4000;

        graphics.fillStyle(0x151a26, 1);
        graphics.fillRoundedRect(200, 400, 500, 20, 10);
        graphics.fillGradientStyle(0xff0066, 0xffcc00, 0xff0066, 0xffcc00, 1);
        graphics.fillRoundedRect(203, 403, Math.max(14, 494 * progress), 14, 7);

        //  Radio buttons: a ring, and a dot in the one which is chosen
        for (let i = 0; i < 3; i++)
        {
            const chosen = (i === this.choice);

            graphics.lineStyle(2.5, (chosen) ? 0x3ddc84 : 0x6b7690, 1);
            graphics.strokeCircle(490, 162 + i * 56, 11);

            if (chosen)
            {
                graphics.fillStyle(0x3ddc84, 1);
                graphics.fillCircle(490, 162 + i * 56, 5.5);
            }
        }

        //  A badge
        graphics.fillStyle(0xe63946, 1);
        graphics.fillCircle(700, 88, 9);
        graphics.lineStyle(2, 0x283044, 1);
        graphics.strokeCircle(700, 88, 10);

        //  Buttons
        graphics.fillGradientStyle(0x5cf0a0, 0x5cf0a0, 0x2fbf71, 0x2fbf71, 1);
        graphics.fillRoundedRect(472, 438, 120, 48, 24);

        graphics.lineStyle(2, 0x6b7690, 1);
        graphics.strokeRoundedRect(602, 438, 120, 48, 24);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#12151f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
