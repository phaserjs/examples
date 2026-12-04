class Example extends Phaser.Scene
{
    shadows = [];
    sunX = 400;
    sunY = 180;
    autoOrbit = true;
    sunGfx;
    statusText;

    preload ()
    {
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        //  Subtle light stone floor so drop shadows read dramatically.
        const floor = this.add.graphics();
        floor.fillStyle(0xdbe4ee, 1);
        floor.fillRect(0, 72, 800, 466);
        floor.lineStyle(1, 0xc0cedc, 0.7);
        for (let x = 0; x <= 800; x += 40) floor.lineBetween(x, 72, x, 538);
        for (let y = 72; y <= 538; y += 40) floor.lineBetween(0, y, 800, y);

        this.add.text(400, 20, 'Shadow Filter: Dynamic Orbiting Sun Drop Shadows', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 46, 'Shadow offsets update continuously opposite the light source via filters.internal.addShadow()', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const sprites = [
            this.add.image(190, 325, 'star').setScale(1.2),
            this.add.image(400, 325, 'contra').setScale(0.95),
            this.add.image(620, 325, 'dude').setScale(2.8)
        ];

        for (const s of sprites)
        {
            s.enableFilters();
            const shadow = s.filters.internal.addShadow(0, 0, 0.08, 1.2, 0x0f172a, 8, 0.9);
            this.shadows.push({ sprite: s, shadow });
        }

        this.sunGfx = this.add.graphics();

        this.statusText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.y > 72 && pointer.y < 538)
            {
                this.autoOrbit = false;
                this.sunX = pointer.x;
                this.sunY = pointer.y;
            }
        });

        this.input.on('pointerdown', () => { this.autoOrbit = true; });
        this.input.keyboard.on('keydown-R', () => { this.autoOrbit = true; });
    }

    update (time)
    {
        if (this.autoOrbit)
        {
            const t = time * 0.0014;
            this.sunX = 400 + Math.cos(t) * 280;
            this.sunY = 310 + Math.sin(t) * 165;
        }

        for (const entry of this.shadows)
        {
            const dx = (entry.sprite.x - this.sunX) * 0.015;
            const dy = (entry.sprite.y - this.sunY) * 0.015;
            entry.shadow.x = Phaser.Math.Clamp(dx, -6, 6);
            entry.shadow.y = Phaser.Math.Clamp(dy, -6, 6);
        }

        //  Draw glowing sun orb.
        const g = this.sunGfx;
        g.clear();
        g.fillStyle(0xfbbf24, 0.22);
        g.fillCircle(this.sunX, this.sunY, 34);
        g.fillStyle(0xfde047, 0.55);
        g.fillCircle(this.sunX, this.sunY, 18);
        g.fillStyle(0xffffff, 0.95);
        g.fillCircle(this.sunX, this.sunY, 9);

        this.statusText.setText(
            `Sun: (${Math.round(this.sunX)}, ${Math.round(this.sunY)})  |  Move pointer: move sun  |  Click / R: auto-orbit`
        );
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
